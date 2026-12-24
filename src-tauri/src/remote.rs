//! Fernbedienung: Handy-Deck im Browser, Stream-Deck-Plugin und einfache
//! Web-Adressen fuer jedes andere Deck. Laeuft auf dem LAN-Server der Party
//! (party.rs), aber mit eigenem Schluessel und eigenem Ereigniskanal: Party-
//! Gaeste sehen und steuern hierueber nichts.
//!
//! Die Oberflaeche (remote.js) bleibt die einzige Wahrheit. Sie schickt nur
//! geaenderte Felder (remote_push); hier werden sie zusammengefuehrt und an
//! alle Decks verteilt. Befehle gehen als "remote-command" zurueck.

use axum::{
    extract::{Path as AxPath, Query, Request, State},
    http::{header, StatusCode},
    middleware::Next,
    response::sse::{Event, KeepAlive, Sse},
    response::{Html, IntoResponse, Response},
    routing::{get, post},
    Json, Router,
};
use futures_util::{Stream, StreamExt};
use serde_json::{json, Map, Value};
use std::convert::Infallible;
use std::path::PathBuf;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::{Arc, Mutex, OnceLock};
use std::time::Instant;
use tokio::sync::broadcast;

const DECK_HTML: &str = include_str!("../deck.html");

/// Meldet ein Ereignis an die eigene Oberflaeche. Als Funktion statt als
/// AppHandle, damit die Tests ohne Fenster laufen.
pub type Notify = Box<dyn Fn(&str, Value) + Send + Sync>;

struct Config {
    enabled: bool,
    key: String,
    port: u16,
}

pub struct RemoteInner {
    file: PathBuf,
    config: Mutex<Config>,
    /// Letzter Stand der Oberflaeche + wann er kam (fuer die Laufzeit).
    state: Mutex<(Map<String, Value>, Instant)>,
    /// Geaenderte Felder als JSON. Leerer Text = Verbindung beenden
    /// (abgeschaltet oder neuer Schluessel).
    tx: broadcast::Sender<String>,
    clients: AtomicUsize,
    notify: OnceLock<Notify>,
}

#[derive(Clone)]
pub struct Remote(pub Arc<RemoteInner>);

fn new_key() -> String {
    uuid::Uuid::new_v4().simple().to_string()
}

impl Remote {
    pub fn new(file: PathBuf) -> Self {
        let saved: Value = std::fs::read_to_string(&file)
            .ok()
            .and_then(|s| serde_json::from_str(&s).ok())
            .unwrap_or(Value::Null);
        let key = saved["key"].as_str().filter(|k| k.len() == 32).map(str::to_string);
        Remote(Arc::new(RemoteInner {
            file,
            config: Mutex::new(Config {
                enabled: key.is_some() && saved["enabled"].as_bool().unwrap_or(false),
                key: key.unwrap_or_else(new_key),
                port: 0,
            }),
            state: Mutex::new((Map::new(), Instant::now())),
            tx: broadcast::channel(64).0,
            clients: AtomicUsize::new(0),
            notify: OnceLock::new(),
        }))
    }

    pub fn set_notify(&self, f: Notify) {
        let _ = self.0.notify.set(f);
    }

    fn notify(&self, event: &str, payload: Value) {
        if let Some(f) = self.0.notify.get() {
            f(event, payload);
        }
    }

    /// Das Stream-Deck-Plugin auf demselben Rechner liest Schluessel und Port
    /// aus dieser Datei - so ist dort nichts einzurichten.
    fn save(&self) -> Result<(), String> {
        let body = {
            let c = self.0.config.lock().unwrap();
            json!({ "enabled": c.enabled, "key": c.key, "port": c.port }).to_string()
        };
        std::fs::write(&self.0.file, body).map_err(|e| e.to_string())?;
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            let _ = std::fs::set_permissions(&self.0.file, std::fs::Permissions::from_mode(0o600));
        }
        Ok(())
    }

    /// Vom Server gemeldet, sobald er wirklich lauscht (der Port kann abweichen).
    pub fn set_port(&self, port: u16) {
        let enabled = {
            let mut c = self.0.config.lock().unwrap();
            c.port = port;
            c.enabled
        };
        if enabled {
            let _ = self.save();
        }
    }

    fn set(&self, enabled: Option<bool>, renew: bool) -> Result<(), String> {
        let hang_up = {
            let mut c = self.0.config.lock().unwrap();
            if let Some(e) = enabled {
                c.enabled = e;
            }
            if renew {
                c.key = new_key();
            }
            renew || !c.enabled
        };
        if hang_up {
            let _ = self.0.tx.send(String::new());
        }
        self.save()
    }

    fn allowed(&self, key: &str) -> bool {
        let c = self.0.config.lock().unwrap();
        c.enabled && c.key == key
    }

    fn push(&self, patch: Map<String, Value>) {
        let text = Value::Object(patch.clone()).to_string();
        let mut s = self.0.state.lock().unwrap();
        // Laufzeit weiterrechnen, falls dieser Stand keine neue mitbringt.
        let pos = position(&s.0, s.1);
        s.0.extend(patch.clone());
        if !patch.contains_key("pos") {
            s.0.insert("pos".into(), json!(pos));
        }
        s.1 = Instant::now();
        drop(s);
        let _ = self.0.tx.send(text);
    }

    fn snapshot(&self) -> String {
        let s = self.0.state.lock().unwrap();
        let mut full = s.0.clone();
        full.insert("pos".into(), json!(position(&s.0, s.1)));
        Value::Object(full).to_string()
    }
}

fn position(state: &Map<String, Value>, since: Instant) -> f64 {
    let pos = state.get("pos").and_then(Value::as_f64).unwrap_or(0.0);
    if state.get("playing").and_then(Value::as_bool) != Some(true) {
        return pos;
    }
    let dur = state.get("dur").and_then(Value::as_f64).unwrap_or(f64::MAX);
    (pos + since.elapsed().as_secs_f64()).min(dur)
}

// --- Befehle der eigenen Oberflaeche ----------------------------------------

#[tauri::command]
pub fn remote_info(remote: tauri::State<Remote>) -> Result<Value, String> {
    let (enabled, key, port) = {
        let c = remote.0.config.lock().unwrap();
        (c.enabled, c.key.clone(), c.port)
    };
    let base = format!("http://{}:{port}", crate::party::lan_ip());
    // Hinter # steht der Schluessel, damit er nie in einem Server-Protokoll
    // oder als Referrer auftaucht.
    let url = format!("{base}/deck#{key}");
    Ok(json!({
        "enabled": enabled,
        "url": url,
        "qr": crate::party::qr_data_uri(&url)?,
        "do": format!("{base}/api/remote/do/{{action}}?key={key}"),
        "clients": remote.0.clients.load(Ordering::Relaxed),
        "streamdeck": streamdeck_dir().is_some(),
    }))
}

#[tauri::command]
pub fn remote_set(remote: tauri::State<Remote>, enabled: Option<bool>, renew: Option<bool>) -> Result<Value, String> {
    remote.set(enabled, renew.unwrap_or(false))?;
    remote_info(remote)
}

#[tauri::command]
pub fn remote_push(remote: tauri::State<Remote>, patch: Map<String, Value>) {
    remote.push(patch);
}

/// Ordner der Stream-Deck-Software von Elgato, wenn sie installiert ist.
fn streamdeck_dir() -> Option<PathBuf> {
    #[cfg(windows)]
    let base = std::env::var_os("APPDATA").map(|d| PathBuf::from(d).join("Elgato/StreamDeck"));
    #[cfg(target_os = "macos")]
    let base = std::env::var_os("HOME").map(|d| PathBuf::from(d).join("Library/Application Support/com.elgato.StreamDeck"));
    #[cfg(not(any(windows, target_os = "macos")))]
    let base: Option<PathBuf> = None;
    base.filter(|d| d.is_dir())
}

macro_rules! plugin_files {
    ($($name:literal),* $(,)?) => {
        [$(($name, include_bytes!(concat!("../../streamdeck/com.reson.app.sdPlugin/", $name)) as &[u8])),*]
    };
}

/// Das Plugin als Installationsdatei (ZIP mit dem .sdPlugin-Ordner).
fn streamdeck_package() -> Result<Vec<u8>, String> {
    use std::io::Write;
    let files = plugin_files!(
        "manifest.json", "plugin.mjs", "playlist.html",
        "img/plugin.png", "img/plugin@2x.png", "img/category.svg", "img/cover.svg",
        "img/playpause.svg", "img/next.svg", "img/prev.svg", "img/like.svg",
        "img/mute.svg", "img/volup.svg", "img/voldown.svg", "img/volume.svg",
        "img/shuffle.svg", "img/radio.svg", "img/stage.svg", "img/playlist.svg",
    );
    let mut zip = zip::ZipWriter::new(std::io::Cursor::new(Vec::new()));
    let opt = zip::write::SimpleFileOptions::default().compression_method(zip::CompressionMethod::Deflated);
    for (name, bytes) in files {
        zip.start_file(format!("com.reson.app.sdPlugin/{name}"), opt).map_err(|e| e.to_string())?;
        zip.write_all(bytes).map_err(|e| e.to_string())?;
    }
    Ok(zip.finish().map_err(|e| e.to_string())?.into_inner())
}

/// Oeffnet die Installationsdatei; die Stream-Deck-Software fragt dann selbst.
#[tauri::command]
pub async fn streamdeck_install(app: tauri::AppHandle) -> Result<(), String> {
    if streamdeck_dir().is_none() {
        return Err("Die Stream-Deck-Software von Elgato ist nicht installiert.".into());
    }
    let file = std::env::temp_dir().join("Reson.streamDeckPlugin");
    std::fs::write(&file, streamdeck_package()?).map_err(|e| e.to_string())?;
    #[cfg(windows)]
    let run = std::process::Command::new("explorer").arg(&file).spawn();
    #[cfg(not(windows))]
    let run = std::process::Command::new("open").arg(&file).spawn();
    let _ = app;
    run.map(|_| ()).map_err(|e| e.to_string())
}

// --- LAN-Seite --------------------------------------------------------------

pub fn router(remote: Remote) -> Router {
    let api = Router::new()
        .route("/api/remote/events", get(api_events))
        .route("/api/remote/cmd", post(api_cmd))
        .route("/api/remote/do/:action", get(api_do).post(api_do))
        .layer(axum::middleware::from_fn_with_state(remote.clone(), guard));
    Router::new().route("/deck", get(deck_page)).merge(api).with_state(remote)
}

async fn deck_page() -> impl IntoResponse {
    ([(header::REFERRER_POLICY, "no-referrer"), (header::X_FRAME_OPTIONS, "DENY")], Html(DECK_HTML))
}

#[derive(serde::Deserialize)]
struct KeyQuery {
    key: Option<String>,
}

/// Nur mit Schluessel. Nie ueber den Internet-Tunnel der Party: cloudflared
/// setzt diese Kopfzeile bei jeder Anfrage von aussen.
async fn guard(State(remote): State<Remote>, Query(q): Query<KeyQuery>, req: Request, next: Next) -> Response {
    let header_key = req.headers().get("x-reson-key").and_then(|v| v.to_str().ok());
    let key = header_key.or(q.key.as_deref()).unwrap_or("");
    if req.headers().contains_key("cf-connecting-ip") || !remote.allowed(key) {
        return (StatusCode::FORBIDDEN, Json(json!({ "error": "Fernbedienung aus oder Schlüssel falsch." }))).into_response();
    }
    next.run(req).await
}

/// Zaehlt offene Decks: ohne eines muss die Oberflaeche nichts melden.
struct Client(Remote);
impl Client {
    fn new(r: &Remote) -> Self {
        let n = r.0.clients.fetch_add(1, Ordering::Relaxed) + 1;
        r.notify("remote-clients", json!(n));
        Client(r.clone())
    }
}
impl Drop for Client {
    fn drop(&mut self) {
        let n = self.0 .0.clients.fetch_sub(1, Ordering::Relaxed) - 1;
        self.0.notify("remote-clients", json!(n));
    }
}

async fn api_events(State(remote): State<Remote>) -> Sse<impl Stream<Item = Result<Event, Infallible>>> {
    // Erst abonnieren, dann den Stand lesen - sonst ginge eine Aenderung
    // genau dazwischen verloren.
    let rx = remote.0.tx.subscribe();
    let first = remote.snapshot();
    let client = Client::new(&remote);
    let changes = tokio_stream::wrappers::BroadcastStream::new(rx)
        // Deck hat zu lange geschlafen: gleich den ganzen Stand schicken.
        .map(move |m| m.unwrap_or_else(|_| client.0.snapshot()))
        .take_while(|m| std::future::ready(!m.is_empty()));
    let stream = futures_util::stream::once(std::future::ready(first)).chain(changes);
    Sse::new(stream.map(|d| Ok(Event::default().data(d))))
        .keep_alive(KeepAlive::new().interval(std::time::Duration::from_secs(15)))
}

fn command(remote: &Remote, action: &str, value: Value) -> Response {
    if action.is_empty() || action.len() > 300 {
        return StatusCode::BAD_REQUEST.into_response();
    }
    remote.notify("remote-command", json!({ "action": action, "value": value }));
    Json(json!({ "ok": true })).into_response()
}

async fn api_cmd(State(remote): State<Remote>, Json(body): Json<Value>) -> Response {
    command(&remote, body["action"].as_str().unwrap_or(""), body["value"].clone())
}

/// Einfache Adresse fuer Decks, die nur eine Webseite aufrufen koennen.
async fn api_do(State(remote): State<Remote>, AxPath(action): AxPath<String>) -> Response {
    command(&remote, &action, Value::Null)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn remote(name: &str) -> Remote {
        let f = std::env::temp_dir().join(format!("reson-remote-{name}-{}.json", std::process::id()));
        let _ = std::fs::remove_file(&f);
        Remote::new(f)
    }

    #[test]
    fn schluessel_gilt_nur_eingeschaltet_und_bis_zum_wechsel() {
        let r = remote("key");
        let key = r.0.config.lock().unwrap().key.clone();
        assert!(!r.allowed(&key), "ab Werk aus");
        r.set(Some(true), false).unwrap();
        assert!(r.allowed(&key));
        assert!(!r.allowed(""));
        // bleibt nach einem Neustart
        assert!(Remote::new(r.0.file.clone()).allowed(&key));
        r.set(None, true).unwrap();
        assert!(!r.allowed(&key), "alter Schluessel gesperrt");
        let _ = std::fs::remove_file(&r.0.file);
    }

    #[test]
    fn aenderungen_werden_zusammengefuehrt() {
        let r = remote("push");
        r.push(json!({ "title": "A", "pos": 10.0, "dur": 10.0, "playing": true }).as_object().unwrap().clone());
        r.push(json!({ "vol": 0.5 }).as_object().unwrap().clone());
        let s: Value = serde_json::from_str(&r.snapshot()).unwrap();
        assert_eq!(s["title"], "A");
        assert_eq!(s["vol"], 0.5);
        assert_eq!(s["pos"], 10.0, "nie ueber das Songende hinaus");
    }

    #[test]
    fn plugin_paket_ist_vollstaendig() {
        let mut z = zip::ZipArchive::new(std::io::Cursor::new(streamdeck_package().unwrap())).unwrap();
        let mut text = String::new();
        std::io::Read::read_to_string(&mut z.by_name("com.reson.app.sdPlugin/manifest.json").unwrap(), &mut text).unwrap();
        let m: Value = serde_json::from_str(&text).unwrap();
        // Jedes Bild, das das Manifest nennt, muss im Paket liegen.
        for a in m["Actions"].as_array().unwrap() {
            let icon = a["Icon"].as_str().unwrap();
            assert!(z.by_name(&format!("com.reson.app.sdPlugin/{icon}.svg")).is_ok(), "{icon} fehlt");
        }
    }
}
