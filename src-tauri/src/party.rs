//! Party mode: embedded LAN HTTP server replacing the Flask server the
//! original guest page talked to. Guests on the same WiFi scan the QR code
//! (or open http://<lan-ip>:8765/guest), see the host's currently playing
//! track live, can listen along in sync, and can add library songs to the
//! host's collaborative queue - exactly the feature set of the old Flask
//! /guest + /api/queue + /api/party/state + /api/events routes.
//!
//! The host app itself never talks HTTP to this server: its frontend goes
//! through tauri-shim.js -> the #[tauri::command]s below, which mutate the
//! same shared Hub. Events flow both ways: everything broadcast to guests
//! over SSE is also re-emitted on Tauri's event bus (`party-<name>`) so the
//! host UI sees guest queue adds instantly.

use axum::{
    extract::{Path as AxPath, State},
    http::{header, HeaderMap, StatusCode},
    response::sse::{Event, KeepAlive, Sse},
    response::{Html, IntoResponse, Response},
    routing::{delete, get, post},
    Json, Router,
};
use futures_util::StreamExt;
use serde_json::json;
use std::path::PathBuf;
use std::collections::{HashMap, HashSet};
use std::sync::atomic::{AtomicU16, Ordering};
use std::sync::{Arc, Mutex, OnceLock};
use tokio::sync::broadcast;

const GUEST_HTML: &str = include_str!("../guest.html");
const GUEST_CSS: &str = include_str!("../../src/styles.css");
const DEFAULT_PORT: u16 = 8765;

#[derive(Clone)]
pub struct Hub(pub Arc<HubInner>);

pub struct HubInner {
    pub music_root: PathBuf,
    queue: Mutex<Vec<serde_json::Value>>,
    party: Mutex<serde_json::Value>,
    tx: broadcast::Sender<(String, String)>,
    port: AtomicU16,
    app: OnceLock<tauri::AppHandle>,
    // Internet mode: cloudflared quick tunnel (free, no account) exposing
    // the LAN server at a public https://*.trycloudflare.com URL so guests
    // outside the WiFi can join too.
    public_url: Mutex<Option<String>>,
    tunnel: Mutex<Option<tauri_plugin_shell::process::CommandChild>>,
    // Aktive Party-Teilnehmer: Gast-Seiten melden sich per POST
    // /api/party/join an und halten sich mit /api/party/heartbeat am
    // Leben; ohne Lebenszeichen fliegt ein Eintrag nach 45s raus. Jede
    // Änderung wird als "participants"-Event gebroadcastet (Gäste über
    // SSE, Host-UI über den Tauri-Event-Bus).
    participants: Mutex<Vec<serde_json::Value>>,
    // Vom Host entfernte Teilnehmer-ids - blockt den Heartbeat, damit ein
    // gekickter Gast sich nicht durch sein eigenes naechstes Lebenszeichen
    // sofort wieder selbst einlaedt (siehe api_party_heartbeat).
    kicked: Mutex<HashSet<String>>,
    // Skip-Abstimmung: Teilnehmer-ids, die fuer den GERADE laufenden Track
    // (identifiziert ueber file+title, siehe apply_party_state) skippen
    // wollen. Wird bei jedem Trackwechsel geleert.
    skip_votes: Mutex<HashSet<String>>,
    skip_votes_for: Mutex<(String, String)>, // (file, title) - gegen dieses Paar zaehlen skip_votes
    // Party-Chat: kurze Textnachrichten waehrend der Session, auf die
    // letzten 100 begrenzt (kein Verlauf ueber Neustarts hinweg noetig -
    // reiner Session-Chat, kein Anspruch auf Persistenz).
    chat: Mutex<Vec<serde_json::Value>>,
    // Songwuensche der Gaeste: warten, bis der Gastgeber annimmt oder ablehnt.
    wishes: Mutex<Vec<serde_json::Value>>,
    // Gast-id -> Zeitpunkt der letzten Reaktion (gegen Dauerfeuer).
    reaction_at: Mutex<HashMap<String, f64>>,
}

fn default_party_state() -> serde_json::Value {
    json!({
        "active": false, "playlist": null, "file": null, "title": null,
        "artist": null, "cover": null, "stream_url": null,
        "position": 0, "playing": false, "updated": 0,
    })
}

impl Hub {
    pub fn new(music_root: PathBuf) -> Self {
        let (tx, _) = broadcast::channel(64);
        Hub(Arc::new(HubInner {
            music_root,
            queue: Mutex::new(Vec::new()),
            party: Mutex::new(default_party_state()),
            tx,
            port: AtomicU16::new(DEFAULT_PORT),
            app: OnceLock::new(),
            public_url: Mutex::new(None),
            tunnel: Mutex::new(None),
            participants: Mutex::new(Vec::new()),
            kicked: Mutex::new(HashSet::new()),
            skip_votes: Mutex::new(HashSet::new()),
            skip_votes_for: Mutex::new((String::new(), String::new())),
            chat: Mutex::new(Vec::new()),
            wishes: Mutex::new(Vec::new()),
            reaction_at: Mutex::new(HashMap::new()),
        }))
    }

    pub fn set_app(&self, app: tauri::AppHandle) {
        let _ = self.0.app.set(app);
    }

    /// The LAN port this server actually bound to (sync.rs's discovery
    /// beacon advertises it so peers know where to POST files).
    pub fn port(&self) -> u16 {
        self.0.port.load(Ordering::Relaxed)
    }

    /// Plain one-off Tauri event to this device's own UI - used by sync.rs
    /// after writing a received file, so the player notices new library
    /// content without a manual restart. Deliberately not routed through
    /// `broadcast()` above: that also fans out to guest phones over SSE,
    /// which makes no sense for a local library-changed notification.
    pub fn notify_app(&self, event: &str) {
        if let Some(app) = self.0.app.get() {
            use tauri::Emitter;
            let _ = app.emit(event, ());
        }
    }

    /// Kills the cloudflared tunnel child, if any - called on app exit so
    /// the sidecar process can't outlive the app.
    pub fn shutdown(&self) {
        if let Some(child) = self.0.tunnel.lock().unwrap().take() {
            let _ = child.kill();
        }
        *self.0.public_url.lock().unwrap() = None;
    }

    /// Fan-out: SSE to every guest phone AND the Tauri event bus for the
    /// host UI (tauri-shim.js maps EventSource("/api/events") listeners
    /// onto `party-<name>` Tauri events).
    fn broadcast(&self, event: &str, payload: &serde_json::Value) {
        let _ = self.0.tx.send((event.to_string(), payload.to_string()));
        if let Some(app) = self.0.app.get() {
            use tauri::Emitter;
            let _ = app.emit(&format!("party-{event}"), payload.clone());
        }
    }
}

fn now_secs() -> f64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs_f64())
        .unwrap_or(0.0)
}

const PARTICIPANT_TIMEOUT_SECS: f64 = 45.0;

/// Abgelaufene Teilnehmer entfernen; gibt (aktuelle Liste, ob sich etwas
/// geändert hat) zurück.
fn prune_participants(hub: &Hub) -> (Vec<serde_json::Value>, bool) {
    let mut list = hub.0.participants.lock().unwrap();
    let before = list.len();
    let cutoff = now_secs() - PARTICIPANT_TIMEOUT_SECS;
    list.retain(|p| p.get("last_seen").and_then(|x| x.as_f64()).unwrap_or(0.0) >= cutoff);
    (list.clone(), list.len() != before)
}

fn broadcast_participants(hub: &Hub, list: &[serde_json::Value]) {
    hub.broadcast("participants", &json!({ "participants": list }));
}

fn truncated(v: &serde_json::Value, key: &str, max: usize) -> serde_json::Value {
    match v.get(key).and_then(|x| x.as_str()) {
        Some(s) => json!(s.chars().take(max).collect::<String>()),
        None => serde_json::Value::Null,
    }
}

fn enc(s: &str) -> String {
    percent_encoding::utf8_percent_encode(s, percent_encoding::NON_ALPHANUMERIC).to_string()
}

/// "http://stream.localhost/Mix%20A/song.mp3" -> ("Mix A", "song.mp3").
fn split_stream_url(url: &str) -> Option<(String, String)> {
    let path = url.split(['?', '#']).next()?.trim_end_matches('/');
    let mut it = path.rsplit('/');
    let file = it.next()?;
    let playlist = it.next()?;
    let dec = |s: &str| percent_encoding::percent_decode_str(s).decode_utf8().ok().map(|c| c.into_owned());
    let (playlist, file) = (dec(playlist)?, dec(file)?);
    if playlist.is_empty() || file.is_empty() || playlist.contains(':') || playlist == ".." || file == ".." {
        return None;
    }
    Some((playlist, file))
}

/// Sanitize + store a host playback snapshot, then relay it to everyone.
/// Guests can't reach the host-internal stream protocol
/// (http://stream.localhost/...), so their stream_url is rewritten to this
/// server's own /stream route - relative, so it resolves against whatever
/// LAN address the guest loaded the page from.
fn apply_party_state(hub: &Hub, data: &serde_json::Value) -> serde_json::Value {
    let mut playlist = data.get("playlist").and_then(|x| x.as_str()).unwrap_or("").to_string();
    let mut file = data.get("file").and_then(|x| x.as_str()).unwrap_or("").to_string();
    // Titel aus der Warteschlange (z. B. ein angenommener Wunsch) kamen ohne
    // playlist/file an - die Gaeste bekamen dann keine Stream-Adresse und
    // warteten fuer immer. Die Host-Adresse endet aber immer auf
    // /<playlist>/<datei>.
    if playlist.is_empty() || file.is_empty() {
        if let Some((pl, f)) = data.get("stream_url").and_then(|x| x.as_str()).and_then(split_stream_url) {
            playlist = pl;
            file = f;
        }
    }
    let (playlist, file) = (playlist.as_str(), file.as_str());
    let guest_stream = if !playlist.is_empty() && !file.is_empty() {
        json!(format!("/stream/{}/{}", enc(playlist), enc(file)))
    } else {
        serde_json::Value::Null
    };
    // Das Cover (bis zu einige hundert KB) schickt der Gastgeber nur noch
    // beim Titelwechsel. Fehlt es, gilt das bisherige weiter - vorher ging
    // es alle 2 Sekunden mit, ueber den Tunnel fuer jeden Gast.
    let cover = match data.get("cover").and_then(|x| x.as_str()) {
        Some(c) => json!(c.chars().take(2_000_000).collect::<String>()),
        None => {
            let prev = hub.0.party.lock().unwrap();
            if prev.get("file").and_then(|x| x.as_str()) == Some(file) {
                prev.get("cover").cloned().unwrap_or(serde_json::Value::Null)
            } else {
                serde_json::Value::Null
            }
        }
    };
    let snapshot = json!({
        "active": data.get("active").and_then(|x| x.as_bool()).unwrap_or(false),
        "playlist": truncated(data, "playlist", 180),
        "file": truncated(data, "file", 255),
        "title": truncated(data, "title", 300),
        "artist": truncated(data, "artist", 300),
        // Covers are base64 data: URIs from embedded ID3 art - can be a few
        // hundred KB, cap well above that (same guard the Flask route had).
        "cover": cover,
        "stream_url": guest_stream,
        "position": data.get("position").and_then(|x| x.as_f64()).unwrap_or(0.0),
        "playing": data.get("playing").and_then(|x| x.as_bool()).unwrap_or(false),
        "updated": std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_secs_f64())
            .unwrap_or(0.0),
    });
    *hub.0.party.lock().unwrap() = snapshot.clone();
    hub.broadcast("party_sync", &snapshot);
    // Party vorbei: offene Wuensche gehoeren nicht in die naechste.
    if snapshot["active"] != json!(true) {
        let had = {
            let mut w = hub.0.wishes.lock().unwrap();
            let had = !w.is_empty();
            w.clear();
            had
        };
        if had {
            broadcast_wishes(hub);
        }
    }

    // Neuer Track (file+title geaendert) - alte Skip-Stimmen sind
    // gegenstandslos, sonst wuerde ein Vote fuer Song A den nagelneuen
    // Song B sofort mitreissen.
    let file = data.get("file").and_then(|x| x.as_str()).unwrap_or("").to_string();
    let title = data.get("title").and_then(|x| x.as_str()).unwrap_or("").to_string();
    let track_changed = {
        let mut sv_for = hub.0.skip_votes_for.lock().unwrap();
        if *sv_for != (file.clone(), title.clone()) {
            *sv_for = (file, title);
            true
        } else {
            false
        }
    };
    if track_changed {
        hub.0.skip_votes.lock().unwrap().clear();
        broadcast_skip_votes(hub);
    }

    snapshot
}

fn broadcast_skip_votes(hub: &Hub) {
    let count = hub.0.skip_votes.lock().unwrap().len();
    let participants = prune_participants(hub).0.len();
    let needed = participants.div_ceil(2).max(1);
    hub.broadcast("skip_votes", &json!({ "count": count, "needed": needed, "participants": participants }));
}

/// Look the track up in the real library instead of trusting client-sent
/// metadata - a guest can only queue something that genuinely exists
/// (mirrors Flask's _find_track_in_library).
fn queue_add_inner(hub: &Hub, playlist: &str, file: &str) -> Result<serde_json::Value, String> {
    let dir = crate::commands::safe_join(&hub.0.music_root, &crate::commands::safe_filename(playlist))?;
    let path = crate::commands::safe_join(&dir, file)?;
    if !path.is_file() {
        return Err("Titel nicht gefunden.".into());
    }
    let meta = crate::commands::read_track_meta(&path);
    let entry = json!({
        "id": uuid::Uuid::new_v4().to_string(),
        "title": meta.title,
        "artist": meta.artist,
        "cover": meta.cover,
        // Host-internal URL - the HOST plays queued entries, guests only
        // see title/artist/cover in their queue list.
        "stream_url": crate::commands::stream_url_for(playlist, &meta.file),
        "playlist": playlist,
        "file": meta.file,
        "added": std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_secs_f64())
            .unwrap_or(0.0),
    });
    let snapshot = {
        let mut q = hub.0.queue.lock().unwrap();
        // Die Warteschlange war nach oben offen. Jeder im selben Netz kann
        // /api/queue/add aufrufen, ohne sich irgendwo anzumelden - ein
        // Skript haette den Speicher vollaufen lassen und die Liste beim
        // Gastgeber unbedienbar gemacht. 200 ist mehr, als eine Feier je
        // braucht.
        if q.len() >= QUEUE_LIMIT {
            return Err("Warteschlange ist voll.".into());
        }
        q.push(entry.clone());
        q.clone()
    };
    hub.broadcast("queue_update", &json!({ "queue": snapshot }));
    Ok(entry)
}

fn queue_remove_inner(hub: &Hub, entry_id: &str) -> bool {
    let (removed, snapshot) = {
        let mut q = hub.0.queue.lock().unwrap();
        let before = q.len();
        q.retain(|e| e.get("id").and_then(|x| x.as_str()) != Some(entry_id));
        (q.len() != before, q.clone())
    };
    if removed {
        hub.broadcast("queue_update", &json!({ "queue": snapshot }));
    }
    removed
}

const CHAT_HISTORY_LIMIT: usize = 100;
/// Obergrenzen fuer alles, was von aussen (LAN, ohne Anmeldung) waechst.
const QUEUE_LIMIT: usize = 200;
const PARTICIPANT_LIMIT: usize = 60;
const WISH_LIMIT: usize = 50;
const WISHES_PER_GUEST: usize = 3;
const REACTION_KINDS: [&str; 4] = ["heart", "fire", "up", "wow"];
/// Mindestabstand zwischen zwei Reaktionen desselben Gastes (Sekunden).
const REACTION_GAP: f64 = 0.6;

/// Name eines gerade angemeldeten (nicht entfernten) Gastes. Wuensche und
/// Reaktionen gibt es nur von echten Teilnehmern, nicht von beliebigen
/// Aufrufen aus dem Netz.
fn participant_name(hub: &Hub, id: &str) -> Option<String> {
    if id.is_empty() || hub.0.kicked.lock().unwrap().contains(id) {
        return None;
    }
    hub.0.participants.lock().unwrap().iter()
        .find(|p| p.get("id").and_then(|x| x.as_str()) == Some(id))
        .map(|p| p.get("name").and_then(|x| x.as_str()).unwrap_or("Gast").to_string())
}

fn broadcast_wishes(hub: &Hub) {
    let list = hub.0.wishes.lock().unwrap().clone();
    hub.broadcast("wishes", &json!({ "wishes": list }));
}

/// Gast wuenscht sich einen Titel aus der Bibliothek des Gastgebers
/// (playlist + file) oder schreibt frei, was er hoeren will (text).
fn wish_add_inner(hub: &Hub, guest_id: &str, body: &serde_json::Value) -> Result<serde_json::Value, String> {
    let name = participant_name(hub, guest_id).ok_or("Nicht in der Party.")?;
    let playlist = body.get("playlist").and_then(|x| x.as_str()).unwrap_or("").trim();
    let file = body.get("file").and_then(|x| x.as_str()).unwrap_or("").trim();
    let entry = if !playlist.is_empty() && !file.is_empty() {
        let dir = crate::commands::safe_join(&hub.0.music_root, &crate::commands::safe_filename(playlist))?;
        let path = crate::commands::safe_join(&dir, file)?;
        if !path.is_file() {
            return Err("Titel nicht gefunden.".into());
        }
        let meta = crate::commands::read_track_meta(&path);
        json!({ "title": meta.title, "artist": meta.artist, "cover": meta.cover,
                "playlist": playlist, "file": meta.file, "text": false })
    } else {
        let text: String = body.get("text").and_then(|x| x.as_str()).unwrap_or("").trim().chars().take(120).collect();
        if text.is_empty() {
            return Err("Wunsch ist leer.".into());
        }
        json!({ "title": text, "artist": "", "cover": null, "playlist": null, "file": null, "text": true })
    };
    let mut list = hub.0.wishes.lock().unwrap();
    let mine = || list.iter().filter(|w| w.get("guest_id").and_then(|x| x.as_str()) == Some(guest_id));
    let same = |w: &serde_json::Value| {
        if entry["text"] == json!(true) {
            w["text"] == json!(true)
                && w["title"].as_str().unwrap_or("").to_lowercase() == entry["title"].as_str().unwrap_or("").to_lowercase()
        } else {
            w["playlist"] == entry["playlist"] && w["file"] == entry["file"]
        }
    };
    if mine().any(|w| same(w)) {
        return Err("Diesen Wunsch gibt es schon.".into());
    }
    if mine().count() >= WISHES_PER_GUEST {
        return Err("Du hast schon 3 offene Wünsche.".into());
    }
    if list.len() >= WISH_LIMIT {
        return Err("Zu viele Wünsche.".into());
    }
    let mut entry = entry;
    entry["id"] = json!(uuid::Uuid::new_v4().to_string());
    entry["guest_id"] = json!(guest_id);
    entry["name"] = json!(name);
    entry["at"] = json!(now_secs());
    list.push(entry.clone());
    drop(list);
    broadcast_wishes(hub);
    Ok(entry)
}

/// Gastgeber nimmt an (Bibliothekstitel landet in der Warteschlange) oder
/// lehnt ab. Der Gast erfaehrt es ueber "wish_answer".
fn wish_answer_inner(hub: &Hub, wish_id: &str, accept: bool) -> Result<serde_json::Value, String> {
    let wish = {
        let mut list = hub.0.wishes.lock().unwrap();
        let pos = list.iter().position(|w| w.get("id").and_then(|x| x.as_str()) == Some(wish_id))
            .ok_or("Wunsch nicht gefunden.")?;
        list.remove(pos)
    };
    let mut error = serde_json::Value::Null;
    if accept {
        if let (Some(pl), Some(f)) = (wish["playlist"].as_str(), wish["file"].as_str()) {
            if let Err(e) = queue_add_inner(hub, pl, f) {
                error = json!(e);
            }
        }
    }
    broadcast_wishes(hub);
    let answer = json!({
        "id": wish["id"], "guest_id": wish["guest_id"], "title": wish["title"],
        "accepted": accept && error.is_null(), "text": wish["text"], "error": error,
    });
    hub.broadcast("wish_answer", &answer);
    Ok(answer)
}

fn reaction_inner(hub: &Hub, key: &str, name: &str, kind: &str) -> Result<(), String> {
    if !REACTION_KINDS.contains(&kind) {
        return Err("Unbekannte Reaktion.".into());
    }
    let now = now_secs();
    {
        let mut at = hub.0.reaction_at.lock().unwrap();
        if at.get(key).is_some_and(|last| now - last < REACTION_GAP) {
            return Err("Zu schnell.".into());
        }
        if at.len() > 200 {
            at.clear();
        }
        at.insert(key.to_string(), now);
    }
    hub.broadcast("reaction", &json!({ "kind": kind, "name": name, "id": uuid::Uuid::new_v4().to_string() }));
    Ok(())
}

/// Sanitize + append a chat message, broadcast just the new message (not
/// the whole history - guests append locally, only a fresh page load needs
/// the full list via GET /api/party/chat).
fn add_chat_message(hub: &Hub, sender_name: &str, text: &str) -> serde_json::Value {
    let name: String = sender_name.trim().chars().take(40).collect();
    let name = if name.is_empty() { "Gast".to_string() } else { name };
    let text: String = text.trim().chars().take(200).collect();
    let msg = json!({
        "id": uuid::Uuid::new_v4().to_string(),
        "name": name,
        "text": text,
        "sent_at": now_secs(),
    });
    {
        let mut chat = hub.0.chat.lock().unwrap();
        chat.push(msg.clone());
        let len = chat.len();
        if len > CHAT_HISTORY_LIMIT {
            chat.drain(0..len - CHAT_HISTORY_LIMIT);
        }
    }
    hub.broadcast("chat_message", &msg);
    msg
}

/// Best-effort LAN IP for the guest QR code. Doesn't send any traffic -
/// just asks the OS which local interface it would route an external
/// address through (same trick as the Flask get_lan_ip()).
pub(crate) fn lan_ip() -> String {
    std::net::UdpSocket::bind("0.0.0.0:0")
        .and_then(|s| {
            s.connect("8.8.8.8:80")?;
            s.local_addr()
        })
        .map(|a| a.ip().to_string())
        .unwrap_or_else(|_| "127.0.0.1".to_string())
}

// --- Tauri commands (host side, via tauri-shim.js) --------------------------

pub(crate) fn qr_data_uri(url: &str) -> Result<String, String> {
    let code = qrcode::QrCode::new(url.as_bytes()).map_err(|e| e.to_string())?;
    let svg = code
        .render::<qrcode::render::svg::Color>()
        .min_dimensions(200, 200)
        .build();
    Ok(format!(
        "data:image/svg+xml;utf8,{}",
        percent_encoding::utf8_percent_encode(&svg, percent_encoding::NON_ALPHANUMERIC)
    ))
}

/// Guest URL + SVG QR code (as data: URI) for the sidebar popover. When the
/// internet tunnel is up, the QR points at the public URL instead of the
/// LAN one - the LAN address keeps working either way.
#[tauri::command]
pub fn party_info(hub: tauri::State<Hub>) -> Result<serde_json::Value, String> {
    let public = hub.0.public_url.lock().unwrap().clone();
    let url = public
        .as_ref()
        .map(|origin| format!("{origin}/guest"))
        .unwrap_or_else(|| format!("http://{}:{}/guest", lan_ip(), hub.0.port.load(Ordering::Relaxed)));
    Ok(json!({ "url": url, "qr": qr_data_uri(&url)?, "internet": public.is_some() }))
}

/// Sorgt dafuer, dass ein cloudflared-Tunnel laeuft, und liefert dessen
/// oeffentliche Adresse (nur die Herkunft, ohne Pfad - wer /guest oder
/// /sync/pair braucht, haengt das selbst an).
///
/// Ausgelagert, weil inzwischen zwei Dinge denselben Tunnel brauchen: der
/// Party-Gastlink und der Geraete-Sync (sync.rs). Beide teilen sich EINEN
/// Tunnel - cloudflared zweimal zu starten waere nicht nur verschwenderisch,
/// die zweite Adresse wuerde auch anders lauten und den jeweils anderen
/// Link nicht ersetzen.
pub(crate) async fn ensure_tunnel(app: &tauri::AppHandle, hub: &Hub) -> Result<String, String> {
    if let Some(existing) = hub.0.public_url.lock().unwrap().clone() {
        return Ok(existing);
    }
    // Cloudflare vergibt manchmal Adressen, die nie im DNS landen (Dezember
    // 2026: cloudflared-Issue #1835) - der Gast bekam dann einen toten Link
    // und "nicht erreichbar". Erst wenn die Adresse von aussen wirklich
    // antwortet, gilt der Tunnel; sonst ein neuer Versuch.
    let mut last_err = String::new();
    for attempt in 0..3 {
        let origin = match spawn_tunnel(app, hub).await {
            Ok(o) => o,
            Err(e) => {
                last_err = e;
                continue;
            }
        };
        if tunnel_reachable(&origin).await {
            *hub.0.public_url.lock().unwrap() = Some(origin.clone());
            return Ok(origin);
        }
        eprintln!("[party] Tunnel {origin} nicht erreichbar (Versuch {}), neuer Tunnel", attempt + 1);
        if let Some(child) = hub.0.tunnel.lock().unwrap().take() {
            let _ = child.kill();
        }
        *hub.0.public_url.lock().unwrap() = None;
        last_err = "Cloudflare stellt gerade keine erreichbaren Party-Links bereit. Bitte in ein paar Minuten nochmal versuchen.".into();
    }
    Err(last_err)
}

/// Fragt ueber DNS-over-HTTPS nach (nicht ueber das System: eine zu frueh
/// gestellte Frage bliebe dort als "gibt es nicht" im Zwischenspeicher
/// haengen) und ruft dann den Party-Zustand ueber genau diese Adresse ab.
async fn tunnel_reachable(origin: &str) -> bool {
    let Some(host) = origin.strip_prefix("https://") else { return false };
    let Ok(doh) = reqwest::Client::builder().timeout(std::time::Duration::from_secs(5)).build() else { return false };
    let deadline = std::time::Instant::now() + std::time::Duration::from_secs(40);
    // Ein frischer Tunnel braucht ein paar Sekunden, bis er im DNS steht.
    tokio::time::sleep(std::time::Duration::from_secs(3)).await;
    while std::time::Instant::now() < deadline {
        let ip = async {
            let res = doh
                .get("https://cloudflare-dns.com/dns-query")
                .query(&[("name", host), ("type", "A")])
                .header("accept", "application/dns-json")
                .send()
                .await
                .ok()?;
            let body: serde_json::Value = res.json().await.ok()?;
            body.get("Answer")?.as_array()?.iter()
                .filter(|a| a.get("type").and_then(|t| t.as_u64()) == Some(1))
                .find_map(|a| a.get("data")?.as_str()?.parse::<std::net::IpAddr>().ok())
        }
        .await;
        if let Some(ip) = ip {
            let check = reqwest::Client::builder()
                .timeout(std::time::Duration::from_secs(8))
                .resolve(host, std::net::SocketAddr::new(ip, 443))
                .build();
            if let Ok(client) = check {
                if let Ok(res) = client.get(format!("{origin}/api/party/state")).send().await {
                    if res.status().is_success() {
                        return true;
                    }
                }
            }
        }
        tokio::time::sleep(std::time::Duration::from_secs(3)).await;
    }
    false
}

/// Startet cloudflared und liefert die zugewiesene Adresse (noch ungeprueft).
async fn spawn_tunnel(app: &tauri::AppHandle, hub: &Hub) -> Result<String, String> {
    use tauri_plugin_shell::process::CommandEvent;
    use tauri_plugin_shell::ShellExt;

    let port = hub.0.port.load(Ordering::Relaxed);
    let spawned = app
        .shell()
        .sidecar("cloudflared")
        .map_err(|_| "Internet-Verbindung ist nur in der Desktop-App verfügbar.".to_string())?
        .args([
            "tunnel",
            "--no-autoupdate",
            "--url",
            &format!("http://127.0.0.1:{port}"),
        ])
        .spawn()
        .map_err(|e| format!("cloudflared konnte nicht starten: {e}"))?;
    let (rx, child) = spawned;
    *hub.0.tunnel.lock().unwrap() = Some(child);

    // cloudflared prints the assigned URL to stderr within a few seconds -
    // scan its output until it shows up (or give up after 45s).
    let url_re = regex::Regex::new(r"https://[a-z0-9-]+\.trycloudflare\.com").unwrap();
    // In Fehler- und Wiederholungszeilen steht die Adresse der Cloudflare-
    // Schnittstelle selbst - die ist kein Gastlink.
    let is_guest_link = |u: &str| u != "https://api.trycloudflare.com";
    let mut rx_opt = Some(rx);
    let deadline = std::time::Instant::now() + std::time::Duration::from_secs(45);
    while std::time::Instant::now() < deadline {
        let rx_ref = rx_opt.as_mut().unwrap();
        match tokio::time::timeout(std::time::Duration::from_secs(5), rx_ref.recv()).await {
            Ok(Some(CommandEvent::Stdout(bytes))) | Ok(Some(CommandEvent::Stderr(bytes))) => {
                let line = String::from_utf8_lossy(&bytes);
                if let Some(m) = url_re.find_iter(&line).find(|m| is_guest_link(m.as_str())) {
                    let origin = m.as_str().to_string();
                    // Keep draining cloudflared's output so its pipe never
                    // fills up and blocks the tunnel process.
                    let mut rx_bg = rx_opt.take().unwrap();
                    let hub_bg = hub.clone();
                    let mine = origin.clone();
                    tauri::async_runtime::spawn(async move {
                        while let Some(ev) = rx_bg.recv().await {
                            if matches!(ev, CommandEvent::Terminated(_)) {
                                break;
                            }
                        }
                        // cloudflared ist beendet (Absturz, Standby, Netz weg):
                        // den toten Link vergessen, sonst bekaeme jede neue
                        // Einladung ihn mit. Der naechste Aufruf startet neu.
                        let mut url = hub_bg.0.public_url.lock().unwrap();
                        if url.as_deref() == Some(mine.as_str()) {
                            *url = None;
                            drop(url);
                            hub_bg.0.tunnel.lock().unwrap().take();
                        }
                    });
                    return Ok(origin);
                }
            }
            Ok(Some(_)) => {}
            Ok(None) => break, // tunnel process exited
            Err(_) => {}       // 5s poll tick, keep waiting
        }
    }

    if let Some(child) = hub.0.tunnel.lock().unwrap().take() {
        let _ = child.kill();
    }
    Err("Internet-Verbindung konnte nicht aufgebaut werden (Internetverbindung prüfen).".into())
}

/// Toggle the internet guest link: spawns a cloudflared "quick tunnel"
/// (free, anonymous, no Cloudflare account needed) that forwards a public
/// https://<random>.trycloudflare.com address to the embedded LAN server.
/// Guests anywhere on the internet can then use the exact same guest page,
/// SSE sync and audio streaming - the tunnel is outbound-only, so it works
/// through NAT/firewalls without any port forwarding.
#[tauri::command]
pub async fn party_internet(
    app: tauri::AppHandle,
    hub: tauri::State<'_, Hub>,
    enable: bool,
) -> Result<serde_json::Value, String> {
    if !enable {
        // Wichtig: der Tunnel gehoert inzwischen nicht mehr allein der
        // Party - laeuft gerade eine Sync-Einladung darueber, wuerde sie
        // hier mit abgerissen. Deshalb erst nachfragen.
        if crate::sync::has_active_invite() {
            return Err("Der Internet-Zugang wird gerade von einer Sync-Einladung genutzt. Erst dort beenden.".into());
        }
        if let Some(child) = hub.0.tunnel.lock().unwrap().take() {
            let _ = child.kill();
        }
        *hub.0.public_url.lock().unwrap() = None;
        return Ok(json!({ "ok": true, "public_url": serde_json::Value::Null }));
    }

    let origin = ensure_tunnel(&app, &hub).await?;
    Ok(json!({ "ok": true, "public_url": format!("{origin}/guest") }))
}

#[tauri::command]
pub fn party_get_state(hub: tauri::State<Hub>) -> serde_json::Value {
    hub.0.party.lock().unwrap().clone()
}

#[tauri::command]
pub fn party_set_state(hub: tauri::State<Hub>, state: serde_json::Value) -> serde_json::Value {
    apply_party_state(&hub, &state)
}

/// Aktuelle Party-Teilnehmer fürs Host-UI (Freunde-Popover). Räumt dabei
/// gleich Abgelaufene auf.
#[tauri::command]
pub fn party_participants(hub: tauri::State<Hub>) -> Vec<serde_json::Value> {
    let (list, changed) = prune_participants(&hub);
    if changed {
        broadcast_participants(&hub, &list);
    }
    list
}

/// Host entfernt einen Teilnehmer aus dem Freunde-Popover. Landet zusaetzlich
/// im kicked-Set (siehe api_party_join/api_party_heartbeat), damit der
/// naechste automatische Reconnect der Gast-Seite ihn nicht sofort wieder
/// reinholt.
#[tauri::command]
pub fn party_remove_participant(hub: tauri::State<Hub>, id: String) -> Vec<serde_json::Value> {
    hub.0
        .participants
        .lock()
        .unwrap()
        .retain(|p| p.get("id").and_then(|x| x.as_str()) != Some(id.as_str()));
    hub.0.kicked.lock().unwrap().insert(id);
    let (list, _) = prune_participants(&hub);
    broadcast_participants(&hub, &list);
    list
}

#[tauri::command]
pub fn queue_list(hub: tauri::State<Hub>) -> Vec<serde_json::Value> {
    hub.0.queue.lock().unwrap().clone()
}

#[tauri::command]
pub fn queue_remove(hub: tauri::State<Hub>, entry_id: String) -> bool {
    queue_remove_inner(&hub, &entry_id)
}

#[tauri::command]
pub fn party_chat_list(hub: tauri::State<Hub>) -> Vec<serde_json::Value> {
    hub.0.chat.lock().unwrap().clone()
}

#[tauri::command]
pub fn party_wishes(hub: tauri::State<Hub>) -> Vec<serde_json::Value> {
    hub.0.wishes.lock().unwrap().clone()
}

#[tauri::command]
pub fn party_wish_answer(hub: tauri::State<Hub>, id: String, accept: bool) -> Result<serde_json::Value, String> {
    wish_answer_inner(&hub, &id, accept)
}

#[tauri::command]
pub fn party_react(hub: tauri::State<Hub>, kind: String) -> Result<(), String> {
    reaction_inner(&hub, "__host", "Gastgeber", &kind)
}

#[tauri::command]
pub fn party_chat_send(hub: tauri::State<Hub>, text: String) -> serde_json::Value {
    add_chat_message(&hub, "Host", &text)
}

// --- LAN HTTP server (guest side) -------------------------------------------

/// Reson selbst als Gast (Freunde-Party in der App statt im Browser): die
/// App laeuft unter einer eigenen Herkunft (tauri.localhost) und darf die
/// Gast-Schnittstellen eines anderen Reson nur mit CORS-Freigabe lesen.
/// Freigegeben wird bewusst NUR fuer Reson-Apps und NUR fuer das, was ein
/// Gast ohnehin darf (Zustand, Ereignisse, Stream, Beitreten, Chat) - eine
/// beliebige Webseite im Browser bekommt keine Freigabe, und Sync/Queue-
/// Aenderungen bleiben aussen vor.
async fn app_guest_cors(req: axum::extract::Request, next: axum::middleware::Next) -> axum::response::Response {
    use axum::http::{header, HeaderValue, Method, StatusCode};
    // localhost:1420 = Test-Modus (npm run dev / Meine-Musik-Testen.bat):
    // ohne den Eintrag konnte man dort nie mithoeren.
    const APP_ORIGINS: [&str; 4] = ["http://tauri.localhost", "https://tauri.localhost", "tauri://localhost", "http://localhost:1420"];
    let path = req.uri().path().to_string();
    let guest_path = path == "/api/events"
        || path.starts_with("/stream/")
        || matches!(
            path.as_str(),
            "/api/party/state" | "/api/party/join" | "/api/party/heartbeat" | "/api/party/chat" | "/api/party/skip-vote"
                | "/api/party/wish" | "/api/party/react" | "/api/library"
        );
    let origin = req
        .headers()
        .get(header::ORIGIN)
        .and_then(|o| o.to_str().ok())
        .filter(|o| APP_ORIGINS.contains(o))
        .map(str::to_string);
    let allowed = guest_path && origin.is_some();
    // Der Gast darf den Party-Zustand nur LESEN - schreiben (POST) darf nur
    // der Gastgeber selbst, der nie ueber CORS kommt.
    let write_state = path == "/api/party/state" && req.method() == Method::POST;

    if req.method() == Method::OPTIONS && allowed && !write_state {
        let mut res = axum::response::Response::new(axum::body::Body::empty());
        *res.status_mut() = StatusCode::NO_CONTENT;
        let h = res.headers_mut();
        h.insert(header::ACCESS_CONTROL_ALLOW_ORIGIN, HeaderValue::from_str(origin.as_deref().unwrap_or("")).unwrap_or(HeaderValue::from_static("null")));
        h.insert(header::ACCESS_CONTROL_ALLOW_METHODS, HeaderValue::from_static("GET, POST"));
        h.insert(header::ACCESS_CONTROL_ALLOW_HEADERS, HeaderValue::from_static("content-type, range"));
        h.insert(header::ACCESS_CONTROL_MAX_AGE, HeaderValue::from_static("600"));
        h.insert(header::VARY, HeaderValue::from_static("Origin"));
        return res;
    }
    let mut res = next.run(req).await;
    if allowed && !write_state {
        if let Some(o) = origin.and_then(|o| HeaderValue::from_str(&o).ok()) {
            let h = res.headers_mut();
            h.insert(header::ACCESS_CONTROL_ALLOW_ORIGIN, o);
            h.insert(header::ACCESS_CONTROL_EXPOSE_HEADERS, HeaderValue::from_static("content-range, accept-ranges, content-length"));
            h.append(header::VARY, HeaderValue::from_static("Origin"));
        }
    }
    res
}

pub async fn run_server(hub: Hub, remote: crate::remote::Remote, quiz: crate::quiz::Quiz) {
    let router = Router::new()
        .route("/", get(guest_page))
        .route("/guest", get(guest_page))
        .route("/static/player.css", get(guest_css))
        .route("/api/library", get(api_library))
        .route("/api/queue", get(api_queue_list))
        .route("/api/queue/add", post(api_queue_add))
        .route("/api/queue/:id", delete(api_queue_delete))
        .route("/api/party/state", get(api_party_get).post(api_party_post))
        .route("/api/party/join", post(api_party_join))
        .route("/api/party/heartbeat", post(api_party_heartbeat))
        .route("/api/party/participants", get(api_party_participants))
        .route("/api/party/skip-vote", post(api_party_skip_vote))
        .route("/api/party/chat", get(api_party_chat_list).post(api_party_chat_send))
        .route("/api/party/wish", get(api_party_wish_list).post(api_party_wish_add))
        .route("/api/party/react", post(api_party_react))
        .route("/api/events", get(api_events))
        .route("/stream/:playlist/:file", get(api_stream))
        // Handy-Sync (sync.rs): peer devices POST files straight into this
        // server's music_root - same always-on server, one extra route.
        // axum's default body-size limit is 2MB (meant for JSON APIs) -
        // every single audio file blew straight through that as a uniform
        // 413 on every transfer. 1GB comfortably covers even an mp4 video
        // download, the largest file this route ever sees.
        .route(
            "/sync/receive",
            post(crate::sync::api_sync_receive)
                .layer(axum::extract::DefaultBodyLimit::max(1024 * 1024 * 1024)),
        )
        // Einloesen eines Einladungscodes (sync.rs) - anders als
        // /sync/receive nur ein winziges JSON, hier ist die 2MB-Vorgabe
        // von axum genau richtig.
        .route("/sync/pair", post(crate::sync::api_sync_pair))
        // Was liegt drueben schon? Der Sender ueberspringt damit alles,
        // was er nicht noch einmal schicken muss - nach einem Abbruch der
        // Unterschied zwischen "macht da weiter" und "faengt von vorn an".
        .route("/sync/manifest", get(crate::sync::api_sync_manifest))
        .route("/sync/done", post(crate::sync::api_sync_done))
        .layer(axum::middleware::from_fn(app_guest_cors))
        .with_state(hub.clone())
        .merge(crate::remote::router(remote.clone()))
        .merge(crate::quiz::router(quiz));

    let listener = match tokio::net::TcpListener::bind(("0.0.0.0", DEFAULT_PORT)).await {
        Ok(l) => l,
        // Port taken (e.g. two app instances) - grab any free one; the QR
        // code reads the real port from the Hub, so it stays correct.
        Err(_) => match tokio::net::TcpListener::bind(("0.0.0.0", 0)).await {
            Ok(l) => l,
            Err(e) => {
                eprintln!("Party-Server konnte nicht starten: {e}");
                return;
            }
        },
    };
    if let Ok(addr) = listener.local_addr() {
        hub.0.port.store(addr.port(), Ordering::Relaxed);
        remote.set_port(addr.port());
    }

    // Ohne diesen Ticker würde ein verschwundener Gast (Handy aus, Browser
    // zu) erst beim nächsten Join/Heartbeat IRGENDEINES Gastes aus der
    // Teilnehmerliste fallen - wenn niemand mehr da ist, also nie.
    {
        let hub_prune = hub.clone();
        tokio::spawn(async move {
            let mut tick = tokio::time::interval(std::time::Duration::from_secs(30));
            loop {
                tick.tick().await;
                let (list, changed) = prune_participants(&hub_prune);
                if changed {
                    broadcast_participants(&hub_prune, &list);
                }
            }
        });
    }

    if let Err(e) = axum::serve(listener, router).await {
        eprintln!("Party-Server beendet: {e}");
    }
}

async fn guest_page() -> Html<&'static str> {
    Html(GUEST_HTML)
}

async fn guest_css() -> impl IntoResponse {
    ([(header::CONTENT_TYPE, "text/css")], GUEST_CSS)
}

/// Same JSON shape as the host's /api/library, but with every stream_url
/// rewritten to this server's own /stream route so guest devices can
/// actually reach the audio.
async fn api_library(State(hub): State<Hub>) -> Json<serde_json::Value> {
    let mut playlists = crate::commands::list_playlists_inner(&hub.0.music_root);
    for pl in &mut playlists {
        for t in &mut pl.tracks {
            t.stream_url = format!("/stream/{}/{}", enc(&pl.name), enc(&t.file));
        }
    }
    Json(json!({ "playlists": playlists }))
}

async fn api_queue_list(State(hub): State<Hub>) -> Json<serde_json::Value> {
    Json(json!({ "queue": hub.0.queue.lock().unwrap().clone() }))
}

async fn api_queue_add(
    State(hub): State<Hub>,
    Json(body): Json<serde_json::Value>,
) -> Response {
    let playlist = body.get("playlist").and_then(|x| x.as_str()).unwrap_or("").trim();
    let file = body.get("file").and_then(|x| x.as_str()).unwrap_or("").trim();
    if playlist.is_empty() || file.is_empty() {
        return (StatusCode::BAD_REQUEST, Json(json!({ "error": "Playlist/Datei fehlt." }))).into_response();
    }
    match queue_add_inner(&hub, playlist, file) {
        Ok(entry) => Json(json!({ "ok": true, "entry": entry })).into_response(),
        Err(e) => (StatusCode::NOT_FOUND, Json(json!({ "error": e }))).into_response(),
    }
}

async fn api_queue_delete(State(hub): State<Hub>, AxPath(id): AxPath<String>) -> Json<serde_json::Value> {
    Json(json!({ "ok": queue_remove_inner(&hub, &id) }))
}

async fn api_party_get(State(hub): State<Hub>) -> Json<serde_json::Value> {
    Json(hub.0.party.lock().unwrap().clone())
}

/// Gast meldet sich (wieder) an. Mit bekannter id wird der bestehende
/// Eintrag aufgefrischt statt dupliziert - die Gast-Seite schickt ihre id
/// nach jedem Reconnect erneut mit.
async fn api_party_join(
    State(hub): State<Hub>,
    Json(body): Json<serde_json::Value>,
) -> Json<serde_json::Value> {
    let name_raw = body.get("name").and_then(|x| x.as_str()).unwrap_or("Gast").trim().to_string();
    let name: String = if name_raw.is_empty() {
        "Gast".to_string()
    } else {
        name_raw.chars().take(40).collect()
    };
    let existing_id = body.get("id").and_then(|x| x.as_str()).map(str::to_string);
    // Gekickter Gast reconnectet (WLAN-Wechsel, Tab-Wechsel) mit seiner
    // alten localStorage-id: nicht wieder aufnehmen, sondern klar sagen
    // dass er entfernt wurde - sonst wuerde jeder automatische Reconnect
    // (guest.html) das Kicken sofort rueckgaengig machen.
    if let Some(eid) = &existing_id {
        if hub.0.kicked.lock().unwrap().contains(eid) {
            return Json(json!({ "ok": true, "kicked": true }));
        }
    }
    let id = {
        let mut list = hub.0.participants.lock().unwrap();
        let now = now_secs();
        let reused = existing_id.as_deref().and_then(|eid| {
            list.iter_mut()
                .find(|p| p.get("id").and_then(|x| x.as_str()) == Some(eid))
        });
        match reused {
            Some(p) => {
                p["name"] = json!(name);
                p["last_seen"] = json!(now);
                existing_id.clone().unwrap()
            }
            None => {
                // Ohne Obergrenze legt jeder Aufruf ohne bekannte id einen
                // NEUEN Eintrag an - ein Skript im selben Netz konnte die
                // Liste beliebig lang machen (der Aufraeumer greift erst
                // nach Ablauf der Zeit). Ist es voll, faellt der aelteste
                // Eintrag raus; echte Gaeste melden sich per Herzschlag
                // ohnehin staendig neu.
                if list.len() >= PARTICIPANT_LIMIT {
                    let oldest = list
                        .iter()
                        .enumerate()
                        .min_by(|a, b| {
                            let sa = a.1.get("last_seen").and_then(|x| x.as_f64()).unwrap_or(0.0);
                            let sb = b.1.get("last_seen").and_then(|x| x.as_f64()).unwrap_or(0.0);
                            sa.total_cmp(&sb)
                        })
                        .map(|(i, _)| i);
                    if let Some(i) = oldest {
                        list.remove(i);
                    }
                }
                let new_id = uuid::Uuid::new_v4().to_string();
                list.push(json!({ "id": new_id, "name": name, "last_seen": now }));
                new_id
            }
        }
    };
    let (list, _) = prune_participants(&hub);
    broadcast_participants(&hub, &list);
    Json(json!({ "ok": true, "id": id }))
}

async fn api_party_heartbeat(
    State(hub): State<Hub>,
    Json(body): Json<serde_json::Value>,
) -> Json<serde_json::Value> {
    let id = body.get("id").and_then(|x| x.as_str()).unwrap_or("");
    if hub.0.kicked.lock().unwrap().contains(id) {
        return Json(json!({ "ok": false, "kicked": true }));
    }
    let known = {
        let mut list = hub.0.participants.lock().unwrap();
        match list
            .iter_mut()
            .find(|p| p.get("id").and_then(|x| x.as_str()) == Some(id))
        {
            Some(p) => {
                p["last_seen"] = json!(now_secs());
                true
            }
            None => false,
        }
    };
    let (list, changed) = prune_participants(&hub);
    if changed {
        broadcast_participants(&hub, &list);
    }
    // known=false heißt: Server wurde neu gestartet o.ä. - Gast soll neu
    // joinen (macht die Gast-Seite von selbst, sobald sie das sieht).
    Json(json!({ "ok": known }))
}

/// Toggle: stimmt der Gast schon fuer Skip, hebt der zweite Aufruf die
/// eigene Stimme wieder auf. Ueberquert die Stimmenzahl dabei die
/// Mehrheitsschwelle, geht zusaetzlich ein "skip_now" raus, auf das nur
/// der Host reagiert (echter nextTrack()).
async fn api_party_skip_vote(
    State(hub): State<Hub>,
    Json(body): Json<serde_json::Value>,
) -> Json<serde_json::Value> {
    let id = body.get("id").and_then(|x| x.as_str()).unwrap_or("").to_string();
    if id.is_empty() {
        return Json(json!({ "ok": false }));
    }
    let participants = prune_participants(&hub).0.len().max(1);
    let needed = participants.div_ceil(2).max(1);
    let (voted, count, crossed) = {
        let mut votes = hub.0.skip_votes.lock().unwrap();
        let before = votes.len();
        let now_voted = if votes.contains(&id) {
            votes.remove(&id);
            false
        } else {
            votes.insert(id);
            true
        };
        let after = votes.len();
        (now_voted, after, before < needed && after >= needed)
    };
    hub.broadcast("skip_votes", &json!({ "count": count, "needed": needed, "participants": participants }));
    if crossed {
        hub.broadcast("skip_now", &json!({}));
    }
    Json(json!({ "ok": true, "voted": voted, "count": count, "needed": needed }))
}

async fn api_party_participants(State(hub): State<Hub>) -> Json<serde_json::Value> {
    let (list, changed) = prune_participants(&hub);
    if changed {
        broadcast_participants(&hub, &list);
    }
    Json(json!({ "participants": list }))
}

async fn api_party_chat_list(State(hub): State<Hub>) -> Json<serde_json::Value> {
    Json(json!({ "messages": hub.0.chat.lock().unwrap().clone() }))
}

async fn api_party_chat_send(
    State(hub): State<Hub>,
    Json(body): Json<serde_json::Value>,
) -> Response {
    let name = body.get("name").and_then(|x| x.as_str()).unwrap_or("Gast");
    let text = body.get("text").and_then(|x| x.as_str()).unwrap_or("").trim();
    if text.is_empty() {
        return (StatusCode::BAD_REQUEST, Json(json!({ "error": "Leere Nachricht." }))).into_response();
    }
    Json(json!({ "ok": true, "message": add_chat_message(&hub, name, text) })).into_response()
}

async fn api_party_wish_list(State(hub): State<Hub>) -> Json<serde_json::Value> {
    Json(json!({ "wishes": hub.0.wishes.lock().unwrap().clone() }))
}

async fn api_party_wish_add(State(hub): State<Hub>, Json(body): Json<serde_json::Value>) -> Response {
    let id = body.get("id").and_then(|x| x.as_str()).unwrap_or("");
    match wish_add_inner(&hub, id, &body) {
        Ok(wish) => Json(json!({ "ok": true, "wish": wish })).into_response(),
        Err(e) => (StatusCode::BAD_REQUEST, Json(json!({ "error": e }))).into_response(),
    }
}

async fn api_party_react(State(hub): State<Hub>, Json(body): Json<serde_json::Value>) -> Response {
    let id = body.get("id").and_then(|x| x.as_str()).unwrap_or("");
    let kind = body.get("kind").and_then(|x| x.as_str()).unwrap_or("");
    let Some(name) = participant_name(&hub, id) else {
        return (StatusCode::BAD_REQUEST, Json(json!({ "error": "Nicht in der Party." }))).into_response();
    };
    match reaction_inner(&hub, id, &name, kind) {
        Ok(()) => Json(json!({ "ok": true })).into_response(),
        Err(e) => {
            let code = if e == "Zu schnell." { StatusCode::TOO_MANY_REQUESTS } else { StatusCode::BAD_REQUEST };
            (code, Json(json!({ "error": e }))).into_response()
        }
    }
}

async fn api_party_post(
    State(hub): State<Hub>,
    Json(body): Json<serde_json::Value>,
) -> Json<serde_json::Value> {
    apply_party_state(&hub, &body);
    Json(json!({ "ok": true }))
}

async fn api_events(
    State(hub): State<Hub>,
) -> Sse<impl futures_util::Stream<Item = Result<Event, std::convert::Infallible>>> {
    let rx = hub.0.tx.subscribe();
    let stream = tokio_stream::wrappers::BroadcastStream::new(rx).filter_map(|msg| async move {
        match msg {
            Ok((event, data)) => Some(Ok(Event::default().event(event).data(data))),
            // Lagged receiver (guest phone slept through >64 events) - just
            // skip the missed ones, the next party_sync heartbeat catches up.
            Err(_) => None,
        }
    });
    Sse::new(stream).keep_alive(
        KeepAlive::new()
            .interval(std::time::Duration::from_secs(15))
            .text("heartbeat"),
    )
}

/// MP3 streaming with byte-range support for guest devices - reuses the
/// exact same stream_file() the host's stream:// protocol uses (tauri and
/// axum share the same `http` crate types, so the response converts 1:1).
async fn api_stream(
    State(hub): State<Hub>,
    AxPath((playlist, file)): AxPath<(String, String)>,
    headers: HeaderMap,
) -> Response {
    let range = headers
        .get(header::RANGE)
        .and_then(|v| v.to_str().ok())
        .map(str::to_string);
    // AxPath already percent-decoded the segments; stream_file decodes once
    // more, so re-encode here to keep names with %/# intact.
    let rel = format!("{}/{}", enc(&playlist), enc(&file));
    let resp = crate::commands::stream_file(&hub.0.music_root, &rel, range).await;
    let (parts, body) = resp.into_parts();
    Response::from_parts(parts, axum::body::Body::from(body))
}

// Nur unter Linux: ein Hub zieht Tauris Fenster-Code mit, dessen Test-
// Programm unter Windows ohne App-Manifest gar nicht startet
// (STATUS_ENTRYPOINT_NOT_FOUND). Die CI testet auch unter Ubuntu.
#[cfg(all(test, not(windows)))]
mod tests {
    use super::*;

    fn hub_with_guest() -> (Hub, String) {
        let hub = Hub::new(std::env::temp_dir().join("reson-party-test"));
        let id = "gast-1".to_string();
        hub.0.participants.lock().unwrap().push(json!({ "id": id, "name": "Lea", "last_seen": now_secs() }));
        (hub, id)
    }

    #[test]
    fn wuensche_nur_von_gaesten_und_begrenzt() {
        let (hub, id) = hub_with_guest();
        assert!(wish_add_inner(&hub, "fremd", &json!({ "text": "Song" })).is_err());
        assert!(wish_add_inner(&hub, &id, &json!({ "text": "   " })).is_err());
        let w = wish_add_inner(&hub, &id, &json!({ "text": "Around the World" })).unwrap();
        assert_eq!(w["name"], "Lea");
        assert_eq!(w["text"], true);
        // gleicher Wunsch (Gross/Klein egal) nicht doppelt
        assert!(wish_add_inner(&hub, &id, &json!({ "text": "around the world" })).is_err());
        wish_add_inner(&hub, &id, &json!({ "text": "B" })).unwrap();
        wish_add_inner(&hub, &id, &json!({ "text": "C" })).unwrap();
        assert!(wish_add_inner(&hub, &id, &json!({ "text": "D" })).is_err(), "max. 3 offene Wuensche");
        // Ablehnen entfernt den Wunsch, danach ist wieder Platz
        let a = wish_answer_inner(&hub, w["id"].as_str().unwrap(), false).unwrap();
        assert_eq!(a["accepted"], false);
        assert!(wish_answer_inner(&hub, w["id"].as_str().unwrap(), false).is_err());
        assert!(wish_add_inner(&hub, &id, &json!({ "text": "D" })).is_ok());
        // Bibliothekstitel, den es nicht gibt
        assert!(wish_add_inner(&hub, &id, &json!({ "playlist": "X", "file": "y.mp3" })).is_err());
    }

    #[test]
    fn reaktionen_gebremst_und_geprueft() {
        let (hub, id) = hub_with_guest();
        assert!(reaction_inner(&hub, &id, "Lea", "kotzen").is_err());
        assert!(reaction_inner(&hub, &id, "Lea", "heart").is_ok());
        assert_eq!(reaction_inner(&hub, &id, "Lea", "fire"), Err("Zu schnell.".to_string()));
        assert!(reaction_inner(&hub, "__host", "Gastgeber", "fire").is_ok());
    }

    #[test]
    fn party_ende_loescht_wuensche() {
        let (hub, id) = hub_with_guest();
        wish_add_inner(&hub, &id, &json!({ "text": "A" })).unwrap();
        apply_party_state(&hub, &json!({ "active": false }));
        assert!(hub.0.wishes.lock().unwrap().is_empty());
    }
}

#[cfg(test)]
mod stream_url_tests {
    use super::split_stream_url;

    #[test]
    fn playlist_und_datei_aus_host_adresse() {
        assert_eq!(
            split_stream_url("http://stream.localhost/Mix%20A/S%C3%BC%C3%9F%20%231.mp3"),
            Some(("Mix A".into(), "Süß #1.mp3".into()))
        );
        assert_eq!(split_stream_url("stream://localhost/Rock/a.mp3?x=1"), Some(("Rock".into(), "a.mp3".into())));
        assert_eq!(split_stream_url("http://127.0.0.1:5123/Rock/a.mp3"), Some(("Rock".into(), "a.mp3".into())));
        assert_eq!(split_stream_url(""), None);
        assert_eq!(split_stream_url("a.mp3"), None);
        assert_eq!(split_stream_url("http://stream.localhost/../a.mp3"), None);
    }
}
