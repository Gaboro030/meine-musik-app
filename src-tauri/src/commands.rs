use base64::{engine::general_purpose::STANDARD as BASE64, Engine};
use id3::TagLike;
use serde::Serialize;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use tauri::http::{header, Response, StatusCode};
use tokio::fs::File;
use tokio::io::{AsyncReadExt, AsyncSeekExt, SeekFrom};

pub struct AppState {
    pub music_root: PathBuf,
    pub trash_dir: PathBuf,
    pub trash_index_file: PathBuf,
    // App-Datenverzeichnis (nicht die Bibliothek) fuer kleine Zustands-
    // dateien, die keinem einzelnen Track gehoeren - z.B. die gemessenen
    // ReplayGain-Werte (health.rs). Bewusst NICHT in music_root: das dort
    // liegende Dateisystem IST die Bibliothek (siehe LIBRARY_LOCK unten),
    // eine fremde JSON-Datei mittendrin waere sonst ein "verwaister
    // Sidecar" fuer den Health-Check selbst.
    pub data_dir: PathBuf,
}

/// music_root/<playlist>/*.mp3 on disk IS the library - no separate JSON
/// index to fall out of sync with reality, same model the old Flask
/// backend used (scan_library() walked LIBRARY_DIR fresh on every call).
static LIBRARY_LOCK: Mutex<()> = Mutex::new(());

#[derive(Serialize, Clone, Default)]
pub struct TrackMeta {
    pub file: String,
    pub title: String,
    pub artist: String,
    pub album: String,
    pub duration: Option<f64>,
    pub cover: Option<String>,
    // player.js is the verbatim Flask frontend and reads these two straight
    // off each track object: stream_url feeds <audio>.src, added drives the
    // Home screen's "Zuletzt hinzugefügt" sort.
    pub stream_url: String,
    pub added: f64,
    /// Format/Qualitaet fuer die Anzeige ("FLAC · 24 bit · 96 kHz", "Lossless").
    #[serde(skip_serializing_if = "Option::is_none")]
    pub quality: Option<crate::audioinfo::Quality>,
}

/// Platform-correct URL for the custom "stream" protocol registered in
/// lib.rs. Tauri serves custom protocols as `<scheme>://localhost/` on
/// macOS/Linux but as `http://<scheme>.localhost/` on Windows and Android
/// (WebView2/Android WebView don't allow arbitrary schemes in http
/// contexts) - hardcoding one form breaks playback on the other platforms.
pub(crate) fn stream_url_for(playlist: &str, file: &str) -> String {
    let enc =
        |s: &str| percent_encoding::utf8_percent_encode(s, percent_encoding::NON_ALPHANUMERIC).to_string();
    #[cfg(target_os = "linux")]
    if let Some(base) = LOOPBACK_STREAM_BASE.get() {
        return format!("{base}/{}/{}", enc(playlist), enc(file));
    }
    if cfg!(any(windows, target_os = "android")) {
        format!("http://stream.localhost/{}/{}", enc(playlist), enc(file))
    } else {
        format!("stream://localhost/{}/{}", enc(playlist), enc(file))
    }
}

/// Linux: WebKitGTK reicht <audio>-Quellen aus eigenen URI-Schemes
/// (stream://) nicht an GStreamer durch - jeder Titel endet sofort mit
/// MEDIA_ERR_SRC_NOT_SUPPORTED, und der Player springt Song fuer Song
/// weiter. Ueber echtes HTTP spielt dieselbe Datei. Deshalb liefert hier
/// ein kleiner Server NUR auf 127.0.0.1 dieselben Antworten wie das
/// stream://-Protokoll. Der zufaellige Pfad-Schluessel pro Start haelt
/// andere Programme und Webseiten auf diesem Rechner von der Bibliothek
/// fern (der Port allein waere leicht zu erraten).
#[cfg(target_os = "linux")]
static LOOPBACK_STREAM_BASE: std::sync::OnceLock<String> = std::sync::OnceLock::new();

#[cfg(target_os = "linux")]
pub fn start_loopback_stream_server(root: PathBuf) {
    use axum::response::IntoResponse;
    // Synchron binden: list_playlists darf nie eine URL ohne Server bauen.
    let Ok(listener) = std::net::TcpListener::bind(("127.0.0.1", 0)) else { return };
    let Ok(addr) = listener.local_addr() else { return };
    if listener.set_nonblocking(true).is_err() {
        return;
    }
    let token = uuid::Uuid::new_v4().simple().to_string();
    let prefix = format!("/{token}/");
    let _ = LOOPBACK_STREAM_BASE.set(format!("http://127.0.0.1:{}/{token}", addr.port()));
    tauri::async_runtime::spawn(async move {
        let Ok(listener) = tokio::net::TcpListener::from_std(listener) else { return };
        let router = axum::Router::new().fallback(
            move |uri: axum::http::Uri, headers: axum::http::HeaderMap| {
                let root = root.clone();
                let prefix = prefix.clone();
                async move {
                    // Roher (noch percent-kodierter) Pfad - stream_file dekodiert selbst.
                    let Some(rel) = uri.path().strip_prefix(prefix.as_str()) else {
                        return StatusCode::NOT_FOUND.into_response();
                    };
                    let range = headers
                        .get(header::RANGE)
                        .and_then(|v| v.to_str().ok())
                        .map(str::to_string);
                    let (parts, body) = stream_file(&root, rel, range).await.into_parts();
                    axum::response::Response::from_parts(parts, axum::body::Body::from(body))
                }
            },
        );
        let _ = axum::serve(listener, router).await;
    });
}

#[derive(Serialize, Clone, Default)]
pub struct PlaylistOut {
    pub name: String,
    pub tracks: Vec<TrackMeta>,
    pub cover: Option<String>,
}

/// Path Traversal guard used by every filesystem command: canonicalize the
/// candidate's PARENT dir (the file itself may not exist yet, e.g. a new
/// download target) and verify it is still inside `root` afterward. A
/// "../../" anywhere in `rel` canonicalizes outside `root` and is rejected
/// here, before any read/write ever touches disk - mirrors the
/// realpath()+commonpath() check the previous Flask backend used.
///
/// Die rein RECHNERISCHE Pruefung davor ist kein Gueretel-und-Hosentraeger,
/// sondern der eigentliche Fix eines echten Lochs: frueher stand
/// create_dir_all() VOR der Pruefung. Ein Pfad wie "../../../Autostart/x"
/// wurde also erst angelegt und danach abgelehnt - Anlegen beliebiger
/// Ordner ausserhalb des Musikordners, ohne dass irgendeine Anfrage
/// erfolgreich aussah. Erreichbar war das unter anderem ueber
/// /sync/receive, also aus dem lokalen Netz. Jetzt entscheidet zuerst die
/// Zeichenkette allein, und erst ein sauberer Pfad darf ueberhaupt etwas
/// auf der Platte anfassen.
pub(crate) fn safe_join(root: &Path, rel: &str) -> Result<PathBuf, String> {
    if rel.is_empty() {
        return Err("Leerer Pfad".into());
    }
    let as_path = Path::new(rel);
    if as_path.is_absolute() {
        return Err("Ungueltiger Pfad (absolut)".into());
    }
    for part in as_path.components() {
        match part {
            std::path::Component::Normal(_) => {}
            // ".." raus, ebenso Windows-Praefixe wie "C:" oder "\\\\server\\share"
            // und fuehrende Wurzeln - alles, was aus einem relativen Pfad
            // wieder einen absoluten machen kann.
            _ => return Err("Ungueltiger Pfad (Path Traversal geblockt)".into()),
        }
    }

    let candidate = root.join(rel);
    let parent = candidate.parent().unwrap_or(root);
    std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;

    let canon_root = root
        .canonicalize()
        .map_err(|e| format!("Musik-Ordner nicht lesbar: {e}"))?;
    let canon_parent = parent
        .canonicalize()
        .map_err(|_| "Ungueltiger Pfad".to_string())?;

    // Bleibt trotzdem stehen: gegen Symlinks/Verzweigungen INNERHALB des
    // Musikordners hilft die reine Zeichenketten-Pruefung oben nicht.
    if !canon_parent.starts_with(&canon_root) {
        return Err("Ungueltiger Pfad (Path Traversal geblockt)".into());
    }
    Ok(canon_parent.join(candidate.file_name().ok_or("Ungueltiger Dateiname")?))
}

/// Turn an arbitrary playlist/track name into a filesystem-safe path
/// component - mirrors the old Flask safe_filename(): strips path
/// separators and other characters that could otherwise be combined with
/// safe_join()'s checks in surprising ways, caps length.
pub(crate) fn safe_filename(name: &str) -> String {
    let cleaned: String = name
        .chars()
        .map(|c| if r#"\/:*?"<>|"#.contains(c) { '_' } else { c })
        .collect();
    let trimmed = cleaned.trim();
    let capped: String = trimmed.chars().take(180).collect();
    if capped.is_empty() {
        "track".to_string()
    } else {
        capped
    }
}

/// Rechnet Cover-Art auf max. 320px herunter und cached das Ergebnis als
/// JPEG-Sidecar neben dem Track (`<file>.cover_cache.jpg`) - eingebettete
/// ID3-Bilder/YouTube-Thumbnails sind oft 500px-1000px+ und wurden vorher
/// roh (Original-Groesse) bei JEDEM list_playlists-Aufruf per Base64 durch
/// die IPC-Bruecke geschickt. Re-Encoding passiert nur beim ersten Scan
/// eines Tracks, danach liest es den Cache direkt von der Platte.
fn compressed_cover(path: &Path, raw: &[u8], fallback_mime: &str) -> Option<String> {
    let cache_path = path.with_extension("cover_cache.jpg");
    if let Ok(cached) = std::fs::read(&cache_path) {
        return Some(format!("data:image/jpeg;base64,{}", BASE64.encode(&cached)));
    }
    let Ok(img) = image::load_from_memory(raw) else {
        // Unbekanntes/nicht dekodierbares Format - lieber das Original
        // durchreichen als das Cover komplett zu verlieren.
        return Some(format!("data:{};base64,{}", fallback_mime, BASE64.encode(raw)));
    };
    // 16:9-YouTube-Thumbnails mittig quadratisch zuschneiden, wie es der
    // Downloader beim Einbetten tut (COVER_CROP_ARGS) - sonst Balken im Cover.
    let side = img.width().min(img.height());
    let img = img.crop_imm((img.width() - side) / 2, (img.height() - side) / 2, side, side);
    let resized = img.thumbnail(320, 320);
    let mut cursor = std::io::Cursor::new(Vec::new());
    if resized.write_to(&mut cursor, image::ImageFormat::Jpeg).is_ok() {
        let bytes = cursor.into_inner();
        let _ = std::fs::write(&cache_path, &bytes);
        Some(format!("data:image/jpeg;base64,{}", BASE64.encode(&bytes)))
    } else {
        Some(format!("data:{};base64,{}", fallback_mime, BASE64.encode(raw)))
    }
}

pub(crate) fn read_track_meta(path: &Path) -> TrackMeta {
    let file_name = path
        .file_name()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or_default();
    let fallback_title = path
        .file_stem()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or_else(|| file_name.clone());

    let mut meta = TrackMeta {
        file: file_name,
        title: fallback_title,
        ..Default::default()
    };

    // Best-effort: a track with no/corrupt ID3 tags still shows up with its
    // filename as the title, same as the old Flask _read_track_tags().
    if let Ok(tag) = id3::Tag::read_from_path(path) {
        if let Some(title) = tag.title() {
            meta.title = title.to_string();
        }
        if let Some(artist) = tag.artist() {
            // YouTube-Music-Kanaele heissen "Interpret - Topic".
            meta.artist = artist.trim_end_matches(" - Topic").to_string();
        }
        if let Some(album) = tag.album() {
            meta.album = album.to_string();
        }
        if let Some(pic) = tag.pictures().next() {
            meta.cover = compressed_cover(path, &pic.data, &pic.mime_type);
        }
    }
    // FLAC/Ogg/Opus/WAV: eigene Kopfdaten statt ID3 (audioinfo.rs)
    let ext_info = crate::audioinfo::read_extended(path);
    if let Some(info) = &ext_info {
        if let Some(t) = &info.title {
            meta.title = t.clone();
        }
        if let Some(a) = &info.artist {
            meta.artist = a.trim_end_matches(" - Topic").to_string();
        }
        if let Some(a) = &info.album {
            meta.album = a.clone();
        }
        if meta.cover.is_none() {
            if let Some((data, mime)) = &info.picture {
                meta.cover = compressed_cover(path, data, mime);
            }
        }
    }
    // m4a-Dateien (Android-Downloads) haben keine ID3-Frames fürs Cover -
    // der Downloader legt stattdessen ein "<name>.jpg" daneben. Scheitert
    // yt-dlps --embed-thumbnail, bleibt das Thumbnail als .webp liegen.
    if meta.cover.is_none() {
        // cover_cache.jpg zuletzt: nach dem Handy-Sync kann er das einzige
        // Bild sein, wenn der Absender eine aeltere Version ohne .webp hatte.
        for (ext, mime) in [("jpg", "image/jpeg"), ("webp", "image/webp"), ("png", "image/png"), ("cover_cache.jpg", "image/jpeg")] {
            if let Ok(bytes) = std::fs::read(path.with_extension(ext)) {
                meta.cover = compressed_cover(path, &bytes, mime);
                break;
            }
        }
    }
    // Same story for the artist - m4a downloads (Android) have no ID3 frame
    // to read one from, so the downloader wrote a plain-text sidecar.
    if meta.artist.is_empty() {
        let sidecar = path.with_extension("artist.txt");
        if let Ok(text) = std::fs::read_to_string(&sidecar) {
            let trimmed = text.trim();
            if !trimmed.is_empty() {
                meta.artist = trimmed.to_string();
            }
        }
    }
    // Titel aus dem Tag-Editor (Formate ohne beschreibbaren Tag)
    if let Ok(text) = std::fs::read_to_string(path.with_extension("title.txt")) {
        let trimmed = text.trim();
        if !trimmed.is_empty() {
            meta.title = trimmed.to_string();
        }
    }
    if let Ok(text) = std::fs::read_to_string(path.with_extension("artistedit.txt")) {
        let trimmed = text.trim();
        if !trimmed.is_empty() {
            meta.artist = trimmed.to_string();
        }
    }
    // Album hat fuer m4a/mp4 gar keinen Tag-Container (id3 kann die Datei
    // nicht schreiben) - Bulk-Edit legt dafuer denselben Sidecar-Ansatz wie
    // artist.txt an.
    if meta.album.is_empty() {
        let sidecar = path.with_extension("album.txt");
        if let Ok(text) = std::fs::read_to_string(&sidecar) {
            let trimmed = text.trim();
            if !trimmed.is_empty() {
                meta.album = trimmed.to_string();
            }
        }
    }
    // id3 only reads tags, not audio structure - mp3-duration walks the
    // actual MP3 frames for the real playing time (what mutagen's
    // audio.info.length did in the Flask backend).
    // m4a/mp4 (Android-Downloads, Videos) haben keine MP3-Frames - dort
    // suchte mp3_duration vergeblich die ganze Datei ab und lieferte nichts.
    // Die Laenge steht im 'mvhd'-Kopf des Containers.
    let is_mp3 = path
        .extension()
        .and_then(|e| e.to_str())
        .map(|e| e.eq_ignore_ascii_case("mp3"))
        .unwrap_or(false);
    meta.duration = if is_mp3 {
        mp3_duration::from_path(path).ok().map(|d| d.as_secs_f64())
    } else if let Some(d) = ext_info.as_ref().and_then(|i| i.duration) {
        Some(d)
    } else {
        mp4_duration(path)
    };
    meta.quality = match ext_info.and_then(|i| i.quality) {
        Some(q) => Some(q),
        None => crate::audioinfo::quality_for(path, meta.duration),
    };
    meta.added = std::fs::metadata(path)
        .and_then(|m| m.modified())
        .ok()
        .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
        .map(|d| d.as_secs_f64())
        .unwrap_or(0.0);
    meta
}

/// Spieldauer einer MP4/M4A-Datei aus ihrem 'moov/mvhd'-Kopf (Zeitbasis +
/// Dauer). Liest nur ein paar Box-Koepfe, nie die Mediendaten - auch bei
/// einem Video mit 'moov' am Dateiende sind das nur ein paar Sprünge.
fn mp4_duration(path: &Path) -> Option<f64> {
    use std::io::{Read, Seek, SeekFrom};
    let mut f = std::fs::File::open(path).ok()?;
    let len = f.metadata().ok()?.len();
    let (moov_start, moov_end) = mp4_find_box(&mut f, 0, len, b"moov")?;
    let (mvhd_start, _) = mp4_find_box(&mut f, moov_start, moov_end, b"mvhd")?;
    f.seek(SeekFrom::Start(mvhd_start)).ok()?;
    let mut version = [0u8; 4]; // Version (1 Byte) + Flags (3 Byte)
    f.read_exact(&mut version).ok()?;
    let (timescale, duration) = if version[0] == 1 {
        // Erstellt (8), Geaendert (8), Zeitbasis (4), Dauer (8)
        let mut b = [0u8; 28];
        f.read_exact(&mut b).ok()?;
        (
            u32::from_be_bytes([b[16], b[17], b[18], b[19]]) as f64,
            u64::from_be_bytes([b[20], b[21], b[22], b[23], b[24], b[25], b[26], b[27]]) as f64,
        )
    } else {
        // Erstellt (4), Geaendert (4), Zeitbasis (4), Dauer (4)
        let mut b = [0u8; 16];
        f.read_exact(&mut b).ok()?;
        (
            u32::from_be_bytes([b[8], b[9], b[10], b[11]]) as f64,
            u32::from_be_bytes([b[12], b[13], b[14], b[15]]) as f64,
        )
    };
    if timescale <= 0.0 || duration <= 0.0 {
        return None;
    }
    Some(duration / timescale)
}

/// Sucht zwischen `start` und `end` die erste Box vom Typ `kind` und
/// liefert (Anfang der Nutzdaten, Ende der Box).
fn mp4_find_box(f: &mut std::fs::File, start: u64, end: u64, kind: &[u8; 4]) -> Option<(u64, u64)> {
    use std::io::{Read, Seek, SeekFrom};
    let mut pos = start;
    while pos + 8 <= end {
        f.seek(SeekFrom::Start(pos)).ok()?;
        let mut hdr = [0u8; 8];
        f.read_exact(&mut hdr).ok()?;
        let mut size = u32::from_be_bytes([hdr[0], hdr[1], hdr[2], hdr[3]]) as u64;
        let mut header = 8u64;
        if size == 1 {
            // 64-Bit-Groesse direkt hinter dem Kopf (grosse Videos)
            let mut big = [0u8; 8];
            f.read_exact(&mut big).ok()?;
            size = u64::from_be_bytes(big);
            header = 16;
        } else if size == 0 {
            size = end - pos; // "bis zum Ende"
        }
        if size < header {
            return None; // kaputte Datei - lieber keine Dauer als Endlosschleife
        }
        if &hdr[4..8] == kind {
            return Some((pos + header, pos + size));
        }
        pos += size;
    }
    None
}

/// Gelesene Metadaten pro Datei, gültig solange sich weder die Datei noch
/// einer ihrer Sidecars (Cover, Interpret, Album) geändert hat.
///
/// Ohne diesen Speicher las JEDER list_playlists-Aufruf jede Datei der
/// Bibliothek neu: ID3-Tags, Cover-Cache samt Base64, und mp3_duration läuft
/// dafür über sämtliche MP3-Frames (bei .m4a/.mp4 sucht es sogar die ganze
/// Datei vergeblich nach MP3-Frames ab). Die App lädt die Bibliothek nach
/// jedem Download, Löschen, Cover-Fund und Sync neu, Entdecken/Empfehlungen
/// und Duplikat-Suche scannen sie zusätzlich - bei ein paar hundert Titeln
/// also jedes Mal Gigabytes von der Platte, während LIBRARY_LOCK alles
/// andere blockiert hielt.
static META_CACHE: Mutex<Option<std::collections::HashMap<PathBuf, (u64, TrackMeta)>>> = Mutex::new(None);
const META_CACHE_MAX: usize = 50_000;

/// Fingerabdruck aus Größe + Änderungszeit der Datei und ihrer Sidecars -
/// ein paar stat()-Aufrufe statt die Datei zu lesen.
fn meta_fingerprint(path: &Path) -> Option<u64> {
    use std::hash::{Hash, Hasher};
    let mut h = std::collections::hash_map::DefaultHasher::new();
    let m = std::fs::metadata(path).ok()?;
    m.len().hash(&mut h);
    m.modified().ok().hash(&mut h);
    for ext in ["jpg", "webp", "png", "artist.txt", "album.txt", "title.txt", "artistedit.txt", "cover_cache.jpg"] {
        match std::fs::metadata(path.with_extension(ext)) {
            Ok(s) => {
                s.len().hash(&mut h);
                s.modified().ok().hash(&mut h);
            }
            Err(_) => 0u8.hash(&mut h),
        }
    }
    Some(h.finish())
}

/// Wie meta_fingerprint, aber aus einer schon gelesenen Ordnerliste statt
/// mit eigenen stat()-Aufrufen. Beim Scannen einer Playlist wurden pro Titel
/// bis zu sieben Dateien einzeln beim Dateisystem abgefragt (Titel + sechs
/// moegliche Beidateien) - bei 1000 Titeln 7000 Systemaufrufe pro
/// Bibliotheks-Refresh. Ein einziges read_dir liefert dieselben Angaben.
type DirIndex = std::collections::HashMap<std::ffi::OsString, (u64, Option<std::time::SystemTime>)>;

fn index_dir(dir: &Path) -> DirIndex {
    let mut map = DirIndex::new();
    if let Ok(rd) = std::fs::read_dir(dir) {
        for e in rd.flatten() {
            // DirEntry::metadata kommt unter Windows ohne extra Aufruf aus
            // dem Verzeichnis-Listing selbst.
            if let Ok(m) = e.metadata() {
                if m.is_file() {
                    map.insert(e.file_name(), (m.len(), m.modified().ok()));
                }
            }
        }
    }
    map
}

fn meta_fingerprint_indexed(path: &Path, idx: &DirIndex) -> Option<u64> {
    use std::hash::{Hash, Hasher};
    let mut h = std::collections::hash_map::DefaultHasher::new();
    let own = idx.get(path.file_name()?)?;
    own.0.hash(&mut h);
    own.1.hash(&mut h);
    for ext in ["jpg", "webp", "png", "artist.txt", "album.txt", "title.txt", "artistedit.txt", "cover_cache.jpg"] {
        let side = path.with_extension(ext);
        match side.file_name().and_then(|n| idx.get(n)) {
            Some((len, modified)) => {
                len.hash(&mut h);
                modified.hash(&mut h);
            }
            None => 0u8.hash(&mut h),
        }
    }
    Some(h.finish())
}

fn cached_meta_for(path: &Path, fp: Option<u64>) -> Option<TrackMeta> {
    let fp = fp?;
    let cache = META_CACHE.lock().ok()?;
    let (cached_fp, meta) = cache.as_ref()?.get(path)?;
    (*cached_fp == fp).then(|| meta.clone())
}

/// Scan-Variante mit Ordner-Index (siehe index_dir). Nur bei einem Treffer
/// im Speicher reicht der Index; sonst wird wie gewohnt gelesen.
fn read_track_meta_indexed(path: &Path, idx: &DirIndex) -> TrackMeta {
    if let Some(meta) = cached_meta_for(path, meta_fingerprint_indexed(path, idx)) {
        return meta;
    }
    read_track_meta_cached(path)
}

pub(crate) fn read_track_meta_cached(path: &Path) -> TrackMeta {
    if let Some(fp) = meta_fingerprint(path) {
        if let Ok(cache) = META_CACHE.lock() {
            if let Some((cached_fp, meta)) = cache.as_ref().and_then(|c| c.get(path)) {
                if *cached_fp == fp {
                    return meta.clone();
                }
            }
        }
    }
    let meta = read_track_meta(path);
    // Fingerabdruck ERST JETZT: read_track_meta legt beim ersten Lesen den
    // cover_cache.jpg an - davor genommen, wäre der Eintrag sofort veraltet.
    if let Some(fp) = meta_fingerprint(path) {
        if let Ok(mut cache) = META_CACHE.lock() {
            let map = cache.get_or_insert_with(std::collections::HashMap::new);
            if map.len() >= META_CACHE_MAX {
                map.clear(); // Notbremse gegen Altlasten gelöschter Dateien
            }
            map.insert(path.to_path_buf(), (fp, meta.clone()));
        }
    }
    meta
}

pub(crate) fn scan_playlist_dir(dir: &Path, name: &str) -> Option<PlaylistOut> {
    if !dir.is_dir() {
        return None;
    }
    let idx = index_dir(dir);
    let mut tracks: Vec<TrackMeta> = idx
        .keys()
        .map(|n| dir.join(n))
        .filter(|p| {
            p.extension()
                .and_then(|e| e.to_str())
                // .m4a: Android-Downloads (Innertube, kein ffmpeg zum
                // MP3-Konvertieren) - WebView spielt AAC nativ. .mp4: der
                // "Video"-Downloadformat landet im selben Playlist-Ordner
                // (download_progress in innertube.rs) - fehlte hier in der
                // Whitelist, war dadurch weder lokal noch nach Handy-Sync
                // in der Bibliothek sichtbar, obwohl die Datei physisch da
                // war (Sync überträgt jede Datei im Ordner, unabhängig von
                // der Endung).
                // FLAC/WAV/Opus/Ogg seit 0.5.4 (Lossless) - siehe audioinfo.rs
                .map(crate::audioinfo::is_audio_ext)
                .unwrap_or(false)
        })
        .map(|p| {
            let mut meta = read_track_meta_indexed(&p, &idx);
            meta.stream_url = stream_url_for(name, &meta.file);
            meta
        })
        .collect();
    tracks.sort_by(|a, b| a.file.to_lowercase().cmp(&b.file.to_lowercase()));
    if tracks.is_empty() {
        return None;
    }
    let cover = tracks.iter().find_map(|t| t.cover.clone());
    Some(PlaylistOut {
        name: name.to_string(),
        tracks,
        cover,
    })
}

pub(crate) fn list_playlists_inner(root: &Path) -> Vec<PlaylistOut> {
    if !root.is_dir() {
        return vec![];
    }
    let mut out = Vec::new();
    let Ok(entries) = std::fs::read_dir(root) else { return vec![]; };
    for entry in entries.flatten() {
        let path = entry.path();
        if !path.is_dir() {
            continue;
        }
        let name = entry.file_name().to_string_lossy().to_string();
        if let Some(pl) = scan_playlist_dir(&path, &name) {
            out.push(pl);
        }
    }
    out.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));
    out
}

#[tauri::command]
pub async fn list_playlists(state: tauri::State<'_, AppState>) -> Result<Vec<PlaylistOut>, String> {
    let _lock = LIBRARY_LOCK.lock().unwrap();
    Ok(list_playlists_inner(&state.music_root))
}

#[tauri::command]
pub fn create_playlist(state: tauri::State<AppState>, name: String) -> Result<(), String> {
    let clean = safe_filename(&name);
    let _lock = LIBRARY_LOCK.lock().unwrap();
    let dir = safe_join(&state.music_root, &clean)?;
    std::fs::create_dir_all(dir.parent().unwrap_or(&state.music_root).join(&clean))
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn rename_playlist(
    app: tauri::AppHandle,
    state: tauri::State<AppState>,
    old_name: String,
    new_name: String,
) -> Result<String, String> {
    let new_clean = safe_filename(&new_name);
    if new_clean.is_empty() {
        return Err("Neuer Name fehlt.".into());
    }
    let _lock = LIBRARY_LOCK.lock().unwrap();
    let old_dir = safe_join(&state.music_root, &old_name)?;
    let new_dir = safe_join(&state.music_root, &new_clean)?;
    if !old_dir.is_dir() {
        return Err("Playlist nicht gefunden.".into());
    }
    if new_dir.exists() {
        return Err("Es gibt schon eine Playlist mit diesem Namen.".into());
    }
    std::fs::rename(&old_dir, &new_dir).map_err(|e| e.to_string())?;
    crate::syncplan::zustand_umziehen(&app, &old_name, Some(&new_clean));
    crate::trash::playlist_umbenennen(&state, &old_name, &new_clean);
    Ok(new_clean)
}

#[tauri::command]
pub async fn delete_playlist(
    app: tauri::AppHandle,
    state: tauri::State<'_, AppState>,
    name: String,
) -> Result<(), String> {
    let _lock = LIBRARY_LOCK.lock().unwrap();
    let dir = safe_join(&state.music_root, &name)?;
    if !dir.is_dir() {
        return Err("Playlist nicht gefunden.".into());
    }
    std::fs::remove_dir_all(&dir).map_err(|e| e.to_string())?;
    crate::syncplan::zustand_umziehen(&app, &name, None);
    Ok(())
}

/// Moves the track to the trash instead of unlinking it outright - same
/// "soft delete, undoable" behavior the old Flask backend had (Papierkorb
/// tab lists these, restore/delete-forever are separate commands in
/// trash.rs).
#[tauri::command]
pub fn remove_track_from_playlist(
    state: tauri::State<AppState>,
    playlist_name: String,
    filename: String,
) -> Result<String, String> {
    let _lock = LIBRARY_LOCK.lock().unwrap();
    let playlist_dir = safe_join(&state.music_root, &playlist_name)?
        .parent()
        .unwrap()
        .join(safe_filename(&playlist_name));
    let path = safe_join(&playlist_dir, &filename)?;
    if !path.is_file() {
        return Err("Datei nicht gefunden.".into());
    }
    let trash_id = crate::trash::move_to_trash(&state, &playlist_name, &filename, &path)?;
    if std::fs::read_dir(&playlist_dir)
        .map(|mut d| d.next().is_none())
        .unwrap_or(false)
    {
        let _ = std::fs::remove_dir(&playlist_dir);
    }
    Ok(trash_id)
}

#[derive(Serialize)]
pub struct BulkUpdateResult {
    pub updated: usize,
    pub failed: usize,
}

/// Setzt Album und/oder Cover fuer mehrere ausgewaehlte Tracks auf einmal
/// (Bulk-Edit). mp3 bekommt das direkt in den ID3-Tag geschrieben; m4a/mp4
/// haben keinen von id3 beschreibbaren Tag-Container, deshalb dort dieselben
/// Sidecar-Dateien wie beim Android-Downloader (artist.txt/<name>.jpg,
/// siehe read_track_meta) - jetzt zusaetzlich album.txt fuers Album.
#[tauri::command]
pub async fn bulk_update_tracks(
    state: tauri::State<'_, AppState>,
    playlist_name: String,
    filenames: Vec<String>,
    album: Option<String>,
    cover_data: Option<Vec<u8>>,
    cover_mime: Option<String>,
) -> Result<BulkUpdateResult, String> {
    let _lock = LIBRARY_LOCK.lock().unwrap();
    let dir = safe_join(&state.music_root, &safe_filename(&playlist_name))?;
    if !dir.is_dir() {
        return Err("Playlist nicht gefunden.".into());
    }
    let mime = cover_mime.unwrap_or_else(|| "image/jpeg".to_string());

    let mut updated = 0usize;
    let mut failed = 0usize;
    for filename in &filenames {
        let path = match safe_join(&dir, filename) {
            Ok(p) if p.is_file() => p,
            _ => {
                failed += 1;
                continue;
            }
        };
        let is_mp3 = path
            .extension()
            .and_then(|e| e.to_str())
            .map(|e| e.eq_ignore_ascii_case("mp3"))
            .unwrap_or(false);
        let ok = if is_mp3 {
            apply_mp3_tags(&path, album.as_deref(), cover_data.as_deref(), &mime)
        } else {
            apply_sidecar_tags(&path, album.as_deref(), cover_data.as_deref())
        };
        if ok {
            if cover_data.is_some() {
                // Cache invalidieren, sonst zeigt list_playlists weiter das alte
                // (schon skalierte) Cover, bis der Prozess neu startet.
                let _ = std::fs::remove_file(path.with_extension("cover_cache.jpg"));
            }
            updated += 1;
        } else {
            failed += 1;
        }
    }
    Ok(BulkUpdateResult { updated, failed })
}

pub(crate) fn apply_mp3_tags(path: &Path, album: Option<&str>, cover_data: Option<&[u8]>, mime: &str) -> bool {
    let mut tag = id3::Tag::read_from_path(path).unwrap_or_default();
    if let Some(a) = album {
        tag.set_album(a);
    }
    if let Some(data) = cover_data {
        tag.remove_picture_by_type(id3::frame::PictureType::CoverFront);
        tag.add_frame(id3::frame::Picture {
            mime_type: mime.to_string(),
            picture_type: id3::frame::PictureType::CoverFront,
            description: String::new(),
            data: data.to_vec(),
        });
    }
    tag.write_to_path(path, id3::Version::Id3v24).is_ok()
}

/// Tag-Editor: Titel, Interpret, Album und Cover eines einzelnen Titels.
/// MP3 bekommt alles in den ID3-Tag; andere Formate (FLAC/Opus/M4A/WAV)
/// Beidateien neben der Datei - die Originaldatei bleibt unangetastet.
#[tauri::command]
pub async fn update_track_tags(
    state: tauri::State<'_, AppState>,
    playlist_name: String,
    filename: String,
    title: Option<String>,
    artist: Option<String>,
    album: Option<String>,
    cover_data: Option<Vec<u8>>,
    cover_mime: Option<String>,
) -> Result<(), String> {
    let _lock = LIBRARY_LOCK.lock().unwrap();
    let dir = safe_join(&state.music_root, &safe_filename(&playlist_name))?;
    let path = safe_join(&dir, &filename)?;
    if !path.is_file() {
        return Err("Titel nicht gefunden.".into());
    }
    let clean = |v: &Option<String>| v.as_ref().map(|s| s.trim().chars().take(300).collect::<String>());
    let (title, artist, album) = (clean(&title), clean(&artist), clean(&album));
    if cover_data.as_ref().map(|d| d.len() > 20_000_000).unwrap_or(false) {
        return Err("Bild zu gross.".into());
    }
    let mime = cover_mime.unwrap_or_else(|| "image/jpeg".to_string());
    let is_mp3 = path.extension().and_then(|e| e.to_str()).map(|e| e.eq_ignore_ascii_case("mp3")).unwrap_or(false);
    if is_mp3 {
        let mut tag = id3::Tag::read_from_path(&path).unwrap_or_default();
        if let Some(t) = &title { tag.set_title(t.as_str()); }
        if let Some(a) = &artist { tag.set_artist(a.as_str()); }
        if let Some(a) = &album { tag.set_album(a.as_str()); }
        if let Some(data) = &cover_data {
            tag.remove_picture_by_type(id3::frame::PictureType::CoverFront);
            tag.add_frame(id3::frame::Picture {
                mime_type: mime.clone(),
                picture_type: id3::frame::PictureType::CoverFront,
                description: String::new(),
                data: data.clone(),
            });
        }
        tag.write_to_path(&path, id3::Version::Id3v24).map_err(|e| e.to_string())?;
    } else {
        let write = |ext: &str, v: &Option<String>| -> Result<(), String> {
            if let Some(v) = v {
                std::fs::write(path.with_extension(ext), v).map_err(|e| e.to_string())?;
            }
            Ok(())
        };
        write("title.txt", &title)?;
        write("artistedit.txt", &artist)?;
        write("album.txt", &album)?;
        if let Some(data) = &cover_data {
            std::fs::write(path.with_extension("jpg"), data).map_err(|e| e.to_string())?;
        }
    }
    if cover_data.is_some() {
        let _ = std::fs::remove_file(path.with_extension("cover_cache.jpg"));
    }
    Ok(())
}

pub(crate) fn apply_sidecar_tags(path: &Path, album: Option<&str>, cover_data: Option<&[u8]>) -> bool {
    let mut ok = true;
    if let Some(a) = album {
        ok &= std::fs::write(path.with_extension("album.txt"), a).is_ok();
    }
    if let Some(data) = cover_data {
        ok &= std::fs::write(path.with_extension("jpg"), data).is_ok();
    }
    ok
}

/// Add one track to a (new or existing) playlist. Two modes, same as the
/// old Flask /api/playlists/add-track route:
/// - already local (source_playlist + filename): copies the file, no
///   re-download needed.
/// - not yet downloaded (video_id + title): caller downloads first via
///   download_track(), then calls this to also register it - kept as two
///   separate commands here since Tauri commands are simple RPCs, easier
///   to reason about than one command branching on optional fields.
#[tauri::command]
pub async fn add_track_to_playlist(
    state: tauri::State<'_, AppState>,
    source_playlist: String,
    filename: String,
    target_playlist: String,
) -> Result<(), String> {
    let target_clean = safe_filename(&target_playlist);
    if target_clean.is_empty() {
        return Err("Ziel-Playlist fehlt.".into());
    }
    let _lock = LIBRARY_LOCK.lock().unwrap();

    let source_dir = safe_join(&state.music_root, &safe_filename(&source_playlist))?;
    let src_path = safe_join(&source_dir, &filename)?;
    if !src_path.is_file() {
        return Err("Titel nicht gefunden.".into());
    }

    let target_dir = safe_join(&state.music_root, &target_clean)?;
    std::fs::create_dir_all(&target_dir).map_err(|e| e.to_string())?;

    let base = safe_filename(
        &src_path
            .file_stem()
            .map(|s| s.to_string_lossy().to_string())
            .unwrap_or_default(),
    );
    // Endung der Quelle behalten (FLAC/Opus/M4A sind keine MP3s)
    let src_ext = src_path.extension().and_then(|e| e.to_str()).unwrap_or("mp3").to_ascii_lowercase();
    let mut dest = target_dir.join(format!("{base}.{src_ext}"));
    let mut n = 2;
    while dest.exists() {
        if dest.canonicalize().ok() == src_path.canonicalize().ok() {
            return Err("Titel ist schon in dieser Playlist.".into());
        }
        dest = target_dir.join(format!("{base} ({n}).{src_ext}"));
        n += 1;
    }
    std::fs::copy(&src_path, &dest).map_err(|e| e.to_string())?;
    Ok(())
}

/// Writes raw bytes (from a browser <input type=file> drag/drop, read
/// client-side via File.arrayBuffer()) straight into a playlist folder -
/// the "add local MP3s" flow, since there's no separate Downloader page in
/// this rewrite yet.
#[tauri::command]
pub async fn upload_track(
    state: tauri::State<'_, AppState>,
    playlist_name: String,
    filename: String,
    data: Vec<u8>,
) -> Result<(), String> {
    if !filename.to_lowercase().ends_with(".mp3") {
        return Err("Nur MP3-Dateien werden unterstuetzt.".into());
    }
    let _lock = LIBRARY_LOCK.lock().unwrap();
    let clean_playlist = safe_filename(&playlist_name);
    let dir = state.music_root.join(&clean_playlist);
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;

    let base = safe_filename(
        &Path::new(&filename)
            .file_stem()
            .map(|s| s.to_string_lossy().to_string())
            .unwrap_or_default(),
    );
    let mut dest = safe_join(&state.music_root, &format!("{clean_playlist}/{base}.mp3"))?;
    let mut n = 2;
    while dest.exists() {
        dest = safe_join(
            &state.music_root,
            &format!("{clean_playlist}/{base} ({n}).mp3"),
        )?;
        n += 1;
    }
    std::fs::write(&dest, data).map_err(|e| e.to_string())
}

// --- SSRF guard: thumbnail fetch ------------------------------------------
// Same allowlist the Flask backend used (_is_safe_thumbnail_url /
// _ALLOWED_THUMBNAIL_HOST_SUFFIXES) - only real YouTube/Google/Spotify CDN
// hosts may be fetched. Anything else (internal IPs, cloud metadata
// endpoints, arbitrary attacker hosts) is rejected before reqwest ever
// makes the request.
const ALLOWED_THUMBNAIL_SUFFIXES: &[&str] = &[
    "ytimg.com",
    "googleusercontent.com",
    "ggpht.com",
    "scdn.co",
];

fn is_safe_thumbnail_url(raw: &str) -> bool {
    let Ok(parsed) = url::Url::parse(raw) else {
        return false;
    };
    if parsed.scheme() != "http" && parsed.scheme() != "https" {
        return false;
    }
    let Some(host) = parsed.host_str() else {
        return false;
    };
    let host = host.to_lowercase();
    ALLOWED_THUMBNAIL_SUFFIXES
        .iter()
        .any(|suf| host == *suf || host.ends_with(&format!(".{suf}")))
}

#[tauri::command]
pub async fn fetch_thumbnail(url: String) -> Result<Vec<u8>, String> {
    if !is_safe_thumbnail_url(&url) {
        return Err("Thumbnail-Host nicht erlaubt (SSRF-Schutz).".into());
    }
    let resp = reqwest::get(&url).await.map_err(|e| e.to_string())?;
    if !resp.status().is_success() {
        return Err(format!("Thumbnail-Download fehlgeschlagen: {}", resp.status()));
    }
    resp.bytes()
        .await
        .map(|b| b.to_vec())
        .map_err(|e| e.to_string())
}

/// Löst eine YouTube-Video-ID zu einer temporären, direkt abspielbaren
/// Stream-URL auf (yt-dlp `-g`, druckt nur die URL statt herunterzuladen) -
/// fürs "Video direkt aus der Suche ansehen" ohne vorherigen Download über
/// den separaten Downloader. Die URL ist von YouTube signiert und läuft
/// nach einer Weile ab, wird hier also bewusst nicht gespeichert.
#[tauri::command]
pub async fn get_stream_url(app: tauri::AppHandle, video_id: String) -> Result<String, String> {
    use tauri_plugin_shell::ShellExt;

    if !video_id.chars().all(|c| c.is_alphanumeric() || c == '_' || c == '-')
        || video_id.len() < 6
        || video_id.len() > 20
    {
        return Err("Ungueltige Video-ID.".into());
    }
    if cfg!(target_os = "android") {
        return Err("Video-Vorschau ist auf Android noch nicht verfügbar - bitte über den Downloader herunterladen.".into());
    }

    let output = app
        .shell()
        .sidecar("yt-dlp")
        .map_err(|e| e.to_string())?
        .args([
            "-f",
            "best[ext=mp4]/best",
            "-g",
            &format!("https://www.youtube.com/watch?v={video_id}"),
        ])
        .output()
        .await
        .map_err(|e| e.to_string())?;

    if !output.status.success() {
        return Err(friendly_download_error(&String::from_utf8_lossy(&output.stderr)));
    }
    let url = String::from_utf8_lossy(&output.stdout)
        .lines()
        .next()
        .unwrap_or("")
        .trim()
        .to_string();
    if url.is_empty() {
        return Err("Kein Video-Stream gefunden.".into());
    }
    Ok(url)
}

// --- YouTube download: shell out to yt-dlp --------------------------------
// No mature Rust equivalent of yt-dlp/ytmusicapi exists - re-implementing a
// YouTube extractor in Rust is its own multi-year project. The pragmatic,
// still-fully-native-app choice is to bundle the yt-dlp + ffmpeg binaries
// as Tauri sidecars and drive them from Rust via tauri-plugin-shell, same
// division of labor the old Flask backend had (Python called out to the
// yt-dlp *library*, this calls the yt-dlp *binary* - same underlying tool).
// Desktop only - see README, yt-dlp has no official Android/ARM builds.
#[tauri::command]
pub async fn download_track(
    app: tauri::AppHandle,
    state: tauri::State<'_, AppState>,
    video_id: String,
    playlist_name: String,
    title: String,
    uploader: Option<String>,
    format: Option<String>,
    bitrate: Option<String>,
    quality: Option<String>,
) -> Result<(), String> {
    use tauri_plugin_shell::ShellExt;

    if !video_id.chars().all(|c| c.is_alphanumeric() || c == '_' || c == '-')
        || video_id.len() < 6
        || video_id.len() > 20
    {
        return Err("Ungueltige Video-ID.".into());
    }

    // Diese Route war lange fest auf MP3 verdrahtet, unabhaengig vom
    // format-Parameter - Discover-Schnell-Download und "Zu Playlist
    // hinzufuegen" aus der Suche konnten dadurch NIE ein Video liefern,
    // selbst wenn der Nutzer eigentlich MP4 wollte (nur die separate
    // Downloader-Seite mit ihrem eigenen Format-Umschalter konnte das).
    // Jetzt nutzt auch dieser Pfad die gleiche Qualitaets-Kaskade
    // (build_attempts/build_ytdlp_args) wie download_track_progress unten.
    let format = format.unwrap_or_else(|| "mp3".to_string());
    let bitrate = bitrate.unwrap_or_else(|| "320".to_string());
    let quality = quality.unwrap_or_else(|| "best".to_string());

    // Android: kein yt-dlp-Binary - native Innertube-Implementierung.
    if cfg!(target_os = "android") {
        return crate::innertube::download_progress(
            &app,
            &state.music_root,
            "simple",
            &video_id,
            &title,
            uploader.as_deref().unwrap_or(""),
            &format,
            &playlist_name,
        )
        .await;
    }

    let clean_playlist = safe_filename(&playlist_name);
    let dest_dir = state.music_root.join(&clean_playlist);
    std::fs::create_dir_all(&dest_dir).map_err(|e| e.to_string())?;
    let safe_title = safe_filename(&title);
    let out_template = dest_dir.join(format!("{safe_title}.%(ext)s"));
    let ext = out_ext(&format);
    let out_path = dest_dir.join(format!("{safe_title}.{ext}"));

    let ffmpeg_dir = crate::ffmpeg::ensure(&app, |_| {}).await?;
    let shell = app.shell();
    let attempts = build_attempts(&format, &bitrate, &quality);
    let mut last_err = String::new();

    for attempt in &attempts {
        let args = with_ffmpeg(build_ytdlp_args(&out_template, &video_id, &format, attempt), ffmpeg_dir.as_deref());
        let output = match shell.sidecar("yt-dlp") {
            Ok(cmd) => cmd.args(args).output().await.map_err(|e| e.to_string()),
            Err(e) => Err(e.to_string()),
        };
        // Wie in download_track_progress: liegt die Datei da, ging hoechstens
        // Cover oder Tag schief - deswegen nicht alles noch einmal laden.
        if out_path.is_file() {
            return Ok(());
        }
        match output {
            Ok(o) => last_err = String::from_utf8_lossy(&o.stderr).to_string(),
            Err(e) => last_err = e,
        }
    }

    Err(friendly_download_error(&last_err))
}

/// Dateiendung je Download-Format: mp3, mp4 (Video), opus (Original), flac.
pub(crate) fn out_ext(format: &str) -> &'static str {
    match format {
        "mp4" => "mp4",
        "opus" => "opus",
        "flac" => "flac",
        _ => "mp3",
    }
}

/// One try in the download cascade below: which bitrate/resolution to ask
/// for, and whether this is the last-resort attempt (loosest possible
/// format selector, alternate extractor client, no thumbnail embed - in
/// case any of those were themselves what broke the earlier tries).
pub(crate) struct DlAttempt {
    bitrate: &'static str,
    quality: &'static str,
    fallback: bool,
}

const BITRATE_LEVELS: [&str; 4] = ["320", "256", "192", "128"];
const QUALITY_LEVELS: [&str; 4] = ["best", "1080", "720", "480"];

/// Requested quality first, then step down through the remaining levels
/// (a bitrate/resolution genuinely unavailable for this video is the most
/// common failure), and finally one maximally permissive attempt.
pub(crate) fn build_attempts(format: &str, bitrate: &str, quality: &str) -> Vec<DlAttempt> {
    let mut out = Vec::new();
    if format == "mp4" {
        let start = QUALITY_LEVELS.iter().position(|q| *q == quality).unwrap_or(0);
        for q in &QUALITY_LEVELS[start..] {
            out.push(DlAttempt { bitrate: "192", quality: q, fallback: false });
        }
        out.push(DlAttempt { bitrate: "192", quality: "best", fallback: true });
    } else {
        let start = BITRATE_LEVELS.iter().position(|b| *b == bitrate).unwrap_or(1);
        for b in &BITRATE_LEVELS[start..] {
            out.push(DlAttempt { bitrate: b, quality: "best", fallback: false });
        }
        out.push(DlAttempt { bitrate: "128", quality: "best", fallback: true });
    }
    out
}

pub(crate) fn build_ytdlp_args(out_template: &Path, video_id: &str, format: &str, a: &DlAttempt) -> Vec<String> {
    let mut args: Vec<String> = vec![
        "--newline".into(),
        "--no-mtime".into(),
        "--concurrent-fragments".into(),
        "4".into(),
        "--retries".into(),
        "3".into(),
        "--fragment-retries".into(),
        "3".into(),
        "-o".into(),
        out_template.to_string_lossy().to_string(),
    ];
    if a.fallback {
        // Bypasses most "Sign in to confirm you're not a bot" blocks -
        // last resort since it's occasionally a bit slower.
        args.push("--extractor-args".into());
        args.push("youtube:player_client=android".into());
    }
    if format == "mp4" {
        let cap = if a.quality != "best" { format!("[height<=?{}]", a.quality) } else { String::new() };
        args.push("-f".into());
        args.push(if a.fallback { "best".into() } else { format!("bv*{cap}+ba/b{cap}") });
        args.push("--merge-output-format".into());
        args.push("mp4".into());
        // --merge-output-format greift nur beim Muxen zweier Streams - ein
        // Single-File-"best" kann als .webm landen und der .mp4-Check am
        // Ende schlüge fehl. Remux erzwingt mp4 in jedem Fall (kein
        // Re-Encode, nur Container-Wechsel via gebundeltem ffmpeg).
        args.push("--remux-video".into());
        args.push("mp4".into());
    } else {
        args.push("-f".into());
        args.push("bestaudio/best".into());
        args.push("-x".into());
        args.push("--audio-format".into());
        match format {
            // Original: YouTubes Opus-Spur unveraendert uebernehmen (nur neu
            // verpackt, kein zweites verlustbehaftetes Kodieren).
            "opus" => args.push("opus".into()),
            // FLAC: die beste Spur verlustfrei festhalten - kein weiterer
            // Qualitaetsverlust, egal wie oft die Datei spaeter kopiert wird.
            "flac" => args.push("flac".into()),
            _ => {
                args.push("mp3".into());
                args.push("--audio-quality".into());
                args.push(format!("{}K", a.bitrate));
            }
        }
        if format == "opus" {
            args.push("--audio-quality".into());
            args.push("0".into());
        }
        if !a.fallback {
            // Embeds the video thumbnail as the MP3's cover art (id3 APIC
            // frame, via the bundled ffmpeg) - skipped on the fallback try
            // in case a broken/missing thumbnail is itself the failure.
            args.push("--embed-thumbnail".into());
            args.push("--add-metadata".into());
            // Wie in Ytms-to-mp3: YouTube-Music-Cover stecken mit Balken in
            // einem 16:9-Bild - vor dem Einbetten als JPG quadratisch
            // zuschneiden, damit das Cover im Player nicht verzerrt.
            args.push("--convert-thumbnails".into());
            args.push("jpg".into());
            args.push("--ppa".into());
            args.push(format!("ThumbnailsConvertor+ffmpeg_o:{COVER_CROP_ARGS}"));
            // Lange Video-Beschreibungen gehoeren nicht in die ID3-Tags.
            args.push("--parse-metadata".into());
            args.push(":(?P<meta_description>)".into());
            args.push("--parse-metadata".into());
            args.push(":(?P<meta_synopsis>)".into());
        }
    }
    // YouTube verlangt fuer viele Formate eine JS-Runtime (Player-
    // Challenges). deno ist yt-dlps Standard; node/bun/quickjs werden
    // zusaetzlich genommen, falls installiert - fehlende ueberspringt
    // yt-dlp still.
    for rt in ["node", "bun", "quickjs"] {
        args.push("--js-runtimes".into());
        args.push(rt.into());
    }
    args.push(format!("https://www.youtube.com/watch?v={video_id}"));
    args
}

/// ffmpeg-Ausgabeargumente fuer das Cover: JPG in hoher Qualitaet, auf die
/// kuerzere Seite quadratisch zugeschnitten (aus Ytms-to-mp3 uebernommen).
/// Die doppelten Anfuehrungszeichen sind Pflicht: yt-dlp zerlegt das wie eine
/// Shell und nimmt die einfachen sonst weg. Die Kommas zerreissen dann den
/// Filter ("Filter not found") - kein Cover in der MP3, und der Versuch galt
/// als gescheitert, also lief die ganze Kaskade noch einmal durch.
/// Haengt `--ffmpeg-location` vorn an, wenn ffmpeg im App-Ordner liegt.
pub(crate) fn with_ffmpeg(mut args: Vec<String>, dir: Option<&Path>) -> Vec<String> {
    if let Some(d) = dir {
        args.splice(0..0, ["--ffmpeg-location".to_string(), d.to_string_lossy().to_string()]);
    }
    args
}

const COVER_CROP_ARGS: &str = "-c:v mjpeg -qmin 1 -qscale:v 3 -vf \"crop='if(gt(ih,iw),iw,ih)':'if(gt(iw,ih),ih,iw)'\"";

/// Laufende Downloads, damit "Abbrechen" den yt-dlp-Prozess beenden kann,
/// und abgebrochene Auftraege, damit kein weiterer Versuch mehr startet.
static RUNNING: Mutex<std::collections::BTreeMap<String, tauri_plugin_shell::process::CommandChild>> =
    Mutex::new(std::collections::BTreeMap::new());
static CANCELLED: Mutex<std::collections::BTreeSet<String>> = Mutex::new(std::collections::BTreeSet::new());

pub(crate) fn is_cancelled(task_id: &str) -> bool {
    CANCELLED.lock().map(|c| c.contains(task_id)).unwrap_or(false)
}

/// Raeumt beim Verlassen von download_track_progress (Erfolg, Fehler oder
/// Abbruch) den Eintrag des Auftrags wieder weg.
struct TaskGuard(String);
impl Drop for TaskGuard {
    fn drop(&mut self) {
        if let Ok(mut r) = RUNNING.lock() {
            r.remove(&self.0);
        }
        if let Ok(mut c) = CANCELLED.lock() {
            c.remove(&self.0);
        }
    }
}

/// Bricht Downloads ab: beendet laufende yt-dlp-Prozesse (Desktop) bzw.
/// laesst die Innertube-Schleife beim naechsten Block aussteigen (Android).
#[tauri::command]
pub fn cancel_downloads(task_ids: Vec<String>) {
    if let Ok(mut c) = CANCELLED.lock() {
        c.extend(task_ids.iter().cloned());
    }
    if let Ok(mut r) = RUNNING.lock() {
        for id in &task_ids {
            if let Some(child) = r.remove(id) {
                let _ = child.kill();
            }
        }
    }
}

fn eta_re() -> &'static regex::Regex {
    static CELL: std::sync::OnceLock<regex::Regex> = std::sync::OnceLock::new();
    CELL.get_or_init(|| regex::Regex::new(r"ETA\s+([\d:]+)").unwrap())
}
fn speed_re() -> &'static regex::Regex {
    static CELL: std::sync::OnceLock<regex::Regex> = std::sync::OnceLock::new();
    CELL.get_or_init(|| regex::Regex::new(r"at\s+([\d.]+\w+/s)").unwrap())
}

pub(crate) fn friendly_download_error(stderr: &str) -> String {
    if stderr.contains("Sign in to confirm") || stderr.contains("not a bot") {
        return "YouTube blockiert die Anfrage (Bot-Schutz). Später erneut versuchen.".into();
    }
    if stderr.contains("Video unavailable") {
        return "Video nicht verfügbar (gelöscht, privat oder regional gesperrt).".into();
    }
    let lower = stderr.to_lowercase();
    if lower.contains("age") && lower.contains("restrict") {
        return "Altersbeschränktes Video - lässt sich ohne YouTube-Anmeldung nicht laden.".into();
    }
    if lower.contains("ffmpeg") && (lower.contains("not found") || lower.contains("not installed")) {
        return "ffmpeg fehlt - ohne ffmpeg kann keine MP3 erzeugt werden.".into();
    }
    // Die letzte ERROR-Zeile ist die aussagekraeftigste; yt-dlps Vorsatz
    // "ERROR: [youtube] abc123:" sagt dem Nutzer nichts.
    let line = stderr
        .lines()
        .rev()
        .find(|l| l.contains("ERROR"))
        .or_else(|| stderr.lines().rev().find(|l| !l.trim().is_empty()))
        .unwrap_or("Download fehlgeschlagen.");
    let cleaned = error_prefix_re().replace(line.trim(), "").to_string();
    let cleaned = if cleaned.is_empty() { "Download fehlgeschlagen.".to_string() } else { cleaned };
    cleaned.chars().take(300).collect()
}

fn error_prefix_re() -> &'static regex::Regex {
    static CELL: std::sync::OnceLock<regex::Regex> = std::sync::OnceLock::new();
    CELL.get_or_init(|| regex::Regex::new(r"^ERROR:\s*(\[[^\]]+\]\s*[\w-]*:?\s*)?").unwrap())
}

/// Same download as above, but streams live percentage back to the
/// frontend as Tauri events (`dl-progress-<task_id>`) instead of just
/// resolving at the end - the downloader UI's per-track/batch progress
/// bars are wired to this. There's no server here to hold an SSE
/// connection open like the old Flask /api/download-progress route did,
/// so Tauri's own event bus does the same job: this parses yt-dlp's own
/// `--newline` progress output (e.g. "[download]  45.2% of ... at 1.2MiB/s
/// ETA 00:12") line by line as it downloads and re-emits percent/eta/speed.
///
/// If a try fails, it's retried at a lower bitrate/resolution (the most
/// common cause is that quality simply isn't available for this video),
/// then a final maximally-permissive attempt - so a download only truly
/// fails once every reasonable option has been exhausted.
#[tauri::command]
pub async fn download_track_progress(
    app: tauri::AppHandle,
    state: tauri::State<'_, AppState>,
    task_id: String,
    video_id: String,
    title: String,
    uploader: String,
    _duration: Option<f64>,
    _thumbnail: Option<String>,
    bitrate: String,
    format: String,
    quality: String,
    prefer_audio: bool,
    playlist_name: String,
) -> Result<(), String> {
    use tauri::Emitter;
    use tauri_plugin_shell::process::CommandEvent;
    use tauri_plugin_shell::ShellExt;

    if !video_id.chars().all(|c| c.is_alphanumeric() || c == '_' || c == '-')
        || video_id.len() < 6
        || video_id.len() > 20
    {
        return Err("Ungueltige Video-ID.".into());
    }
    let _guard = TaskGuard(task_id.clone());

    // "Original-Studio-Audio bevorzugen": swap to a plain/"Topic" audio
    // upload of the same song when one exists, instead of ripping the
    // audio out of a music video. No hit just means we keep the video.
    // Also matters on Android: "Official Video" uploads are exactly the
    // ones YouTube's bot-check gates hardest, so this doubles as a first
    // line of defense against that (see innertube.rs for the rest).
    let mut video_id = video_id;
    // Ohne Interpret (viele YouTube-/Playlist-Eintraege liefern keinen)
    // lief die Suche vorher gar nicht - Studio-Audio war dann wirkungslos.
    // Jetzt wird "Interpret - Titel" aus dem Titel gelesen.
    let (search_title, search_artist) = crate::discovery::split_artist_title(&title, &uploader);
    if format != "mp4" && prefer_audio && !search_artist.is_empty() {
        if let Some(alt) = crate::discovery::find_audio_alternative(&app, &search_title, &search_artist, &video_id).await {
            video_id = alt;
        }
    }

    // Android: kein yt-dlp/ffmpeg - native Innertube-Downloads (m4a/mp4),
    // gleiche Progress-Events, gleiche Ordnerstruktur.
    if cfg!(target_os = "android") {
        return crate::innertube::download_progress(
            &app, &state.music_root, &task_id, &video_id, &title, &uploader, &format, &playlist_name,
        )
        .await;
    }

    let clean_playlist = safe_filename(&playlist_name);
    let dest_dir = state.music_root.join(&clean_playlist);
    std::fs::create_dir_all(&dest_dir).map_err(|e| e.to_string())?;
    let safe_title = safe_filename(&title);
    let out_template = dest_dir.join(format!("{safe_title}.%(ext)s"));

    let event_name = format!("dl-progress-{task_id}");

    // Nur der gewuenschte Versuch und der letzte, einfache: die Zwischenstufen
    // (320 -> 256 -> 192 ...) sind nur Encoder-Einstellungen bzw. mit `?`
    // ohnehin tolerante Filter, scheitern also nie wegen der Stufe - sie
    // kosteten bei jedem echten Fehler drei volle yt-dlp-Laeufe.
    let mut attempts = build_attempts(&format, &bitrate, &quality);
    if attempts.len() > 2 {
        attempts.drain(1..attempts.len() - 1);
    }
    let progress_re = regex::Regex::new(r"([\d.]+)%").unwrap();

    // ffmpeg ist Pflicht fuer die Umwandlung. Fehlt es, wird es hier einmalig
    // eingerichtet - der Titel zeigt solange "ffmpeg wird eingerichtet".
    let ffmpeg_dir = {
        let ev = event_name.clone();
        let app2 = app.clone();
        crate::ffmpeg::ensure(&app, move |pct| {
            let _ = app2.emit(&ev, serde_json::json!({
                "percent": pct, "phase": "preparing",
                "note": format!("ffmpeg wird einmalig eingerichtet … {pct:.0} %"),
            }));
        })
        .await?
    };
    let ext = out_ext(&format);
    let out_path = dest_dir.join(format!("{safe_title}.{ext}"));
    let mut last_err = String::new();

    for (i, attempt) in attempts.iter().enumerate() {
        if is_cancelled(&task_id) {
            break;
        }
        if i > 0 {
            let note = if attempt.fallback {
                "Letzter Versuch mit einfacheren Einstellungen …".to_string()
            } else if format == "mp4" {
                format!("Erneuter Versuch mit {}p …", attempt.quality)
            } else {
                format!("Erneuter Versuch mit {} kbps …", attempt.bitrate)
            };
            let _ = app.emit(&event_name, serde_json::json!({ "percent": 0.0, "phase": "retrying", "attempt": i + 1, "note": note }));
        }

        let args = with_ffmpeg(build_ytdlp_args(&out_template, &video_id, &format, attempt), ffmpeg_dir.as_deref());
        let spawned = app.shell().sidecar("yt-dlp").map_err(|e| e.to_string()).and_then(|c| c.args(args).spawn().map_err(|e| e.to_string()));
        let (mut rx, child) = match spawned {
            Ok(v) => v,
            Err(e) => {
                last_err = e;
                continue;
            }
        };
        if let Ok(mut r) = RUNNING.lock() {
            r.insert(task_id.clone(), child);
        }

        let mut attempt_err: Option<String> = None;
        // yt-dlps eigene Meldungen sammeln - vorher ging die echte Ursache
        // verloren und der Nutzer sah nur "beendet mit Code Some(1)".
        let mut log_tail: std::collections::VecDeque<String> = std::collections::VecDeque::new();
        while let Some(event) = rx.recv().await {
            match event {
                CommandEvent::Stdout(bytes) | CommandEvent::Stderr(bytes) => {
                    let line = String::from_utf8_lossy(&bytes);
                    if !line.starts_with("[download]") {
                        log_tail.push_back(line.trim_end().to_string());
                        if log_tail.len() > 40 {
                            log_tail.pop_front();
                        }
                    }
                    if let Some(caps) = progress_re.captures(&line) {
                        if let Ok(pct) = caps[1].parse::<f64>() {
                            let phase = if line.contains("ExtractAudio") || line.contains("Merger") || line.contains("VideoConvertor") {
                                "converting"
                            } else {
                                "downloading"
                            };
                            let eta = eta_re().captures(&line).map(|c| c[1].to_string());
                            let speed = speed_re().captures(&line).map(|c| c[1].to_string());
                            let _ = app.emit(&event_name, serde_json::json!({ "percent": pct, "phase": phase, "eta": eta, "speed": speed, "attempt": i + 1 }));
                        }
                    }
                }
                CommandEvent::Error(e) => attempt_err = Some(e),
                CommandEvent::Terminated(status) => {
                    if status.code != Some(0) {
                        let log = log_tail.iter().cloned().collect::<Vec<_>>().join("\n");
                        attempt_err.get_or_insert_with(|| {
                            if log.contains("ERROR") {
                                log
                            } else {
                                format!("yt-dlp beendet mit Code {}", status.code.unwrap_or(-1))
                            }
                        });
                    }
                }
                _ => {}
            }
        }

        if let Ok(mut r) = RUNNING.lock() {
            r.remove(&task_id);
        }
        if is_cancelled(&task_id) {
            break;
        }
        // Die fertige Datei entsteht erst nach der Umwandlung. Liegt sie da,
        // ist hoechstens Cover/Tags schiefgegangen - wie Ytms-to-mp3 dann
        // die Datei behalten statt alles neu zu laden.
        if out_path.is_file() {
            return Ok(());
        }
        last_err = attempt_err.unwrap_or_else(|| "Download fehlgeschlagen (Datei nicht gefunden).".to_string());
    }

    if is_cancelled(&task_id) {
        // Halbe Reste von yt-dlp wegraeumen - nur dessen eigene
        // Zwischendateien, nie eine fertige Datei gleichen Namens.
        if let Ok(rd) = std::fs::read_dir(&dest_dir) {
            let prefix = format!("{safe_title}.");
            for entry in rd.flatten() {
                let name = entry.file_name().to_string_lossy().to_string();
                let rohdatei = !out_path.is_file() && (name.ends_with(".webm") || name.ends_with(".webp"));
                if name.starts_with(&prefix) && (name.contains(".part") || name.ends_with(".ytdl") || name.contains(".temp.") || rohdatei) {
                    let _ = std::fs::remove_file(entry.path());
                }
            }
        }
        return Err("Abgebrochen.".into());
    }
    Err(friendly_download_error(&last_err))
}

// --- Local streaming with byte-range support ------------------------------
// Registered as the "stream://" custom protocol in main.rs. Handles
// `Range: bytes=start-end` for scrubbing and returns 206 Partial Content,
// same contract the old Flask send_file(..., conditional=True) had.
const STREAM_CHUNK: u64 = 2 * 1024 * 1024;

pub async fn stream_file(
    root: &Path,
    rel_path: &str,
    range_header: Option<String>,
) -> Response<Vec<u8>> {
    let decoded = percent_encoding::percent_decode_str(rel_path)
        .decode_utf8_lossy()
        .to_string();

    let path = match safe_join(root, &decoded) {
        Ok(p) => p,
        Err(e) => return error_response(StatusCode::FORBIDDEN, &e),
    };

    let mut file = match File::open(&path).await {
        Ok(f) => f,
        Err(_) => return error_response(StatusCode::NOT_FOUND, "Datei nicht gefunden."),
    };
    let len = match file.metadata().await {
        Ok(m) => m.len(),
        Err(e) => return error_response(StatusCode::INTERNAL_SERVER_ERROR, &e.to_string()),
    };

    let mime = mime_guess::from_path(&path).first_or_octet_stream();

    // Ein <audio>-Element fragt "bytes=0-" (bzw. "bytes=N-" beim Spulen) an,
    // also "alles ab hier". Das wurde komplett in den Speicher gelesen, bevor
    // der erste Ton kam - bei jedem Start und jedem Sprung, bei einem Video
    // hunderte MB (auf dem Handy der sichere Absturz). Range-Antworten
    // duerfen kuerzer sein als erbeten; der Player holt sich den Rest selbst.
    let (start, end) = match range_header.as_deref().and_then(parse_range) {
        Some((s, e)) => (s, e.min(len.saturating_sub(1)).min(s.saturating_add(STREAM_CHUNK - 1))),
        None => (0, len.saturating_sub(1)),
    };
    if start >= len || start > end {
        return Response::builder()
            .status(StatusCode::RANGE_NOT_SATISFIABLE)
            .header(header::CONTENT_RANGE, format!("bytes */{len}"))
            .body(Vec::new())
            .unwrap();
    }

    let chunk_len = (end - start + 1) as usize;
    let mut buf = vec![0u8; chunk_len];
    if file.seek(SeekFrom::Start(start)).await.is_err()
        || file.read_exact(&mut buf).await.is_err()
    {
        return error_response(StatusCode::INTERNAL_SERVER_ERROR, "Lesefehler.");
    }

    let is_partial = range_header.is_some();
    // ACAO is required: on Windows/Android the webview page lives on
    // http://tauri.localhost while streams come from http://stream.localhost
    // - cross-origin. player.js pipes the <audio> element through a Web
    // Audio graph (equalizer/fade via createMediaElementSource), and
    // cross-origin media WITHOUT CORS approval gets tainted there, which
    // plays back as pure silence. The <audio> tag carries
    // crossorigin="anonymous" to match.
    let mut builder = Response::builder()
        .status(if is_partial { StatusCode::PARTIAL_CONTENT } else { StatusCode::OK })
        .header(header::CONTENT_TYPE, mime.as_ref())
        .header(header::ACCESS_CONTROL_ALLOW_ORIGIN, "*")
        .header(header::ACCEPT_RANGES, "bytes")
        .header(header::CONTENT_LENGTH, chunk_len.to_string());
    if is_partial {
        // EXPOSE: ohne das darf die Seite (andere Origin) Content-Range nicht
        // lesen - player.js fragt damit die Dateigroesse ab, bevor es laedt.
        builder = builder
            .header(header::CONTENT_RANGE, format!("bytes {start}-{end}/{len}"))
            .header(header::ACCESS_CONTROL_EXPOSE_HEADERS, "Content-Range");
    }
    builder.body(buf).unwrap()
}

fn parse_range(header: &str) -> Option<(u64, u64)> {
    let spec = header.strip_prefix("bytes=")?;
    let (start_s, end_s) = spec.split_once('-')?;
    let start: u64 = start_s.parse().ok()?;
    let end: u64 = if end_s.is_empty() {
        u64::MAX
    } else {
        end_s.parse().ok()?
    };
    Some((start, end))
}

fn error_response(status: StatusCode, msg: &str) -> Response<Vec<u8>> {
    Response::builder()
        .status(status)
        .header(header::CONTENT_TYPE, "text/plain")
        .body(msg.as_bytes().to_vec())
        .unwrap()
}

/// Deletes every cached `.lyrics.json` sidecar under music_root (Settings
/// -> "Songtext-Cache leeren") - get_lyrics_cached (lyrics.rs) just
/// re-fetches from the API next time a song is opened, same as if it had
/// never been cached.
#[tauri::command]
pub async fn clear_lyrics_cache(state: tauri::State<'_, AppState>) -> Result<u32, String> {
    let mut removed = 0u32;
    let Ok(playlists) = std::fs::read_dir(&state.music_root) else {
        return Ok(0);
    };
    for playlist_dir in playlists.flatten() {
        let Ok(files) = std::fs::read_dir(playlist_dir.path()) else { continue };
        for entry in files.flatten() {
            let path = entry.path();
            if path.to_string_lossy().ends_with(".lyrics.json") {
                if std::fs::remove_file(&path).is_ok() {
                    removed += 1;
                }
            }
        }
    }
    Ok(removed)
}

#[tauri::command]
pub fn get_app_version() -> String {
    // Nachbesserungen wie 0.6.1.1 heissen technisch "0.6.1+1" (SemVer kennt
    // nur drei Stellen).
    env!("CARGO_PKG_VERSION").replace('+', ".")
}

/// Standard-M3U mit absoluten Dateipfaden (nicht dem app-internen
/// stream://-Schema) - der Sinn eines Exports ist, die Playlist in einem
/// ANDEREN Player zu oeffnen, der von unserem Streaming-Protokoll nichts
/// weiss. Gleiche Reihenfolge/Endungs-Filter wie die eigentliche
/// Bibliotheksansicht (scan_playlist_dir), damit Export und App-Ansicht
/// nie auseinanderlaufen. Ein Zip-Backup wurde bewusst nicht gebaut - die
/// Dateien liegen bereits als ganz normaler Ordner auf der Platte, ein
/// Export bringt nur bei der M3U-Referenz auf andere Player echten
/// Mehrwert.
#[tauri::command]
pub async fn export_playlist_m3u(state: tauri::State<'_, AppState>, playlist_name: String) -> Result<String, String> {
    let dir = safe_join(&state.music_root, &safe_filename(&playlist_name))?;
    let pl = scan_playlist_dir(&dir, &playlist_name).ok_or("Playlist leer oder nicht gefunden.")?;
    let mut out = String::from("#EXTM3U\n");
    for t in &pl.tracks {
        let abs = dir.join(&t.file);
        let artist = if t.artist.trim().is_empty() { "Unbekannt" } else { &t.artist };
        let seconds = t.duration.map(|d| d.round() as i64).unwrap_or(-1);
        out.push_str(&format!("#EXTINF:{seconds},{artist} - {}\n", t.title));
        out.push_str(&format!("{}\n", abs.display()));
    }
    Ok(out)
}

fn csv_escape(field: &str) -> String {
    if field.contains(',') || field.contains('"') || field.contains('\n') {
        format!("\"{}\"", field.replace('"', "\"\""))
    } else {
        field.to_string()
    }
}

/// CSV-Export (Title,Artist,Album) statt M3U - laesst sich in Tools wie
/// SoundIiiz/TuneMyMusic/FreeYourMusic importieren, die damit Playlists
/// nach Spotify/YouTube Music uebertragen. Ein direkter Push in deren APIs
/// ist bewusst nicht gebaut - beide bräuchten eine eigene registrierte/
/// genehmigte OAuth-App, die dieses Projekt nicht hat.
#[tauri::command]
pub async fn export_playlist_csv(state: tauri::State<'_, AppState>, playlist_name: String) -> Result<String, String> {
    let dir = safe_join(&state.music_root, &safe_filename(&playlist_name))?;
    let pl = scan_playlist_dir(&dir, &playlist_name).ok_or("Playlist leer oder nicht gefunden.")?;
    let mut out = String::from("Title,Artist,Album\n");
    for t in &pl.tracks {
        let artist = if t.artist.trim().is_empty() { "Unbekannter Interpret" } else { &t.artist };
        let album = if t.album.trim().is_empty() { &pl.name } else { &t.album };
        out.push_str(&format!(
            "{},{},{}\n",
            csv_escape(&t.title),
            csv_escape(artist),
            csv_escape(album)
        ));
    }
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Eigenes, garantiert eindeutiges Verzeichnis pro Test statt einer
    /// tempfile-Abhaengigkeit - uuid ist ohnehin schon Crate-Dependency.
    /// Tests laufen standardmaessig parallel, ein gemeinsamer fester Pfad
    /// wuerde sich gegenseitig in die Quere kommen.
    fn temp_root() -> PathBuf {
        let dir = std::env::temp_dir().join(format!("mm_test_{}", uuid::Uuid::new_v4()));
        std::fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn indexed_fingerprint_matches_stat_fingerprint() {
        let root = temp_root();
        let track = root.join("song.mp3");
        std::fs::write(&track, b"abc").unwrap();
        std::fs::write(root.join("song.jpg"), b"cover").unwrap();
        let idx = index_dir(&root);
        assert_eq!(meta_fingerprint(&track), meta_fingerprint_indexed(&track, &idx));
        std::fs::remove_dir_all(&root).ok();
    }

    #[test]
    fn safe_filename_replaces_path_separators_and_special_chars() {
        assert_eq!(safe_filename(r#"a/b\c:d*e?f"g<h>i|j"#), "a_b_c_d_e_f_g_h_i_j");
    }

    #[test]
    fn safe_filename_empty_or_whitespace_falls_back_to_track() {
        assert_eq!(safe_filename("   "), "track");
        assert_eq!(safe_filename(""), "track");
    }

    #[test]
    fn safe_filename_caps_length_at_180_chars() {
        let long = "a".repeat(300);
        assert_eq!(safe_filename(&long).len(), 180);
    }

    #[test]
    fn safe_join_allows_normal_relative_path_inside_root() {
        let root = temp_root();
        assert!(safe_join(&root, "Playlist/song.mp3").is_ok());
        std::fs::remove_dir_all(&root).ok();
    }

    #[test]
    fn safe_join_blocks_path_traversal_out_of_root() {
        let root = temp_root();
        assert!(safe_join(&root, "../outside.mp3").is_err());
        std::fs::remove_dir_all(&root).ok();
    }

    /// Der eigentliche Punkt am Traversal-Schutz: es darf dabei auch
    /// NICHTS entstehen. Vorher lief create_dir_all vor der Pruefung, der
    /// Ordner ausserhalb war also schon angelegt, wenn die Anfrage
    /// abgelehnt wurde.
    #[test]
    fn safe_join_creates_nothing_outside_root_when_rejecting() {
        let root = temp_root();
        let outside = root.parent().unwrap().join("darf-nicht-entstehen");
        std::fs::remove_dir_all(&outside).ok();

        let rel = format!("../{}/tief/tiefer/x.mp3", outside.file_name().unwrap().to_string_lossy());
        assert!(safe_join(&root, &rel).is_err());
        assert!(!outside.exists(), "Traversal-Versuch hat einen Ordner ausserhalb angelegt");

        std::fs::remove_dir_all(&root).ok();
    }

    #[test]
    fn safe_join_blocks_absolute_paths() {
        let root = temp_root();
        #[cfg(windows)]
        let absolut = "C:/Windows/Temp/x.mp3";
        #[cfg(not(windows))]
        let absolut = "/tmp/x.mp3";
        assert!(safe_join(&root, absolut).is_err());
        std::fs::remove_dir_all(&root).ok();
    }

    #[test]
    fn safe_join_blocks_traversal_in_the_middle() {
        let root = temp_root();
        assert!(safe_join(&root, "Playlist/../../weg.mp3").is_err());
        std::fs::remove_dir_all(&root).ok();
    }

    #[test]
    fn safe_join_blocks_empty_path() {
        let root = temp_root();
        assert!(safe_join(&root, "").is_err());
        std::fs::remove_dir_all(&root).ok();
    }

    #[test]
    fn apply_sidecar_tags_writes_album_and_cover_files() {
        let root = temp_root();
        let track = root.join("song.m4a");
        std::fs::write(&track, b"fake-audio").unwrap();

        let ok = apply_sidecar_tags(&track, Some("Test Album"), Some(b"fake-jpeg-bytes"));

        assert!(ok);
        assert_eq!(
            std::fs::read_to_string(track.with_extension("album.txt")).unwrap(),
            "Test Album"
        );
        assert_eq!(
            std::fs::read(track.with_extension("jpg")).unwrap(),
            b"fake-jpeg-bytes"
        );
        std::fs::remove_dir_all(&root).ok();
    }

    #[test]
    fn apply_mp3_tags_writes_album_into_id3_tag() {
        let root = temp_root();
        let track = root.join("song.mp3");
        std::fs::write(&track, b"").unwrap();

        let ok = apply_mp3_tags(&track, Some("Test Album"), None, "image/jpeg");

        assert!(ok);
        let tag = id3::Tag::read_from_path(&track).unwrap();
        assert_eq!(tag.album(), Some("Test Album"));
        std::fs::remove_dir_all(&root).ok();
    }

    /// Minimaler M4A-Aufbau: ftyp, dann moov mit mvhd (Version 0,
    /// Zeitbasis 1000, Dauer 5000 = 5 s) - davor noch ein grosses mdat,
    /// wie bei echten Dateien, das uebersprungen werden muss.
    #[test]
    fn mp4_duration_reads_mvhd() {
        let root = temp_root();
        let track = root.join("song.m4a");
        let mut bytes = Vec::new();
        let boxed = |kind: &[u8; 4], body: &[u8]| {
            let mut b = ((body.len() + 8) as u32).to_be_bytes().to_vec();
            b.extend_from_slice(kind);
            b.extend_from_slice(body);
            b
        };
        bytes.extend(boxed(b"ftyp", b"M4A \0\0\0\0"));
        bytes.extend(boxed(b"mdat", &vec![0u8; 4096]));
        let mut mvhd = vec![0u8; 4]; // Version 0 + Flags
        mvhd.extend_from_slice(&[0u8; 8]); // Erstellt + Geaendert
        mvhd.extend_from_slice(&1000u32.to_be_bytes());
        mvhd.extend_from_slice(&5000u32.to_be_bytes());
        mvhd.extend_from_slice(&[0u8; 80]); // Rest des Kopfes
        let moov = boxed(b"moov", &boxed(b"mvhd", &mvhd));
        bytes.extend(moov);
        std::fs::write(&track, &bytes).unwrap();

        assert_eq!(mp4_duration(&track), Some(5.0));
        assert_eq!(read_track_meta(&track).duration, Some(5.0));
        std::fs::remove_dir_all(&root).ok();
    }

    /// Linux-Loopback-Server: liefert Bereiche mit CORS, aber nur mit dem
    /// Schluessel aus stream_url_for - ohne ihn gibt es nichts.
    #[cfg(target_os = "linux")]
    #[tokio::test]
    async fn loopback_stream_server_needs_token() {
        let root = temp_root();
        std::fs::create_dir_all(root.join("P")).unwrap();
        std::fs::write(root.join("P/a b.mp3"), b"0123456789").unwrap();
        start_loopback_stream_server(root);
        let url = stream_url_for("P", "a b.mp3");
        assert!(url.starts_with("http://127.0.0.1:"));
        let client = reqwest::Client::new();
        let r = client.get(&url).header("range", "bytes=2-4").send().await.unwrap();
        assert_eq!(r.status(), 206);
        assert_eq!(r.headers()["access-control-allow-origin"], "*");
        assert_eq!(r.bytes().await.unwrap().as_ref(), b"234");
        let base = url.split('/').take(3).collect::<Vec<_>>().join("/");
        let r = client.get(format!("{base}/P/a%20b.mp3")).send().await.unwrap();
        assert_eq!(r.status(), 404);
    }

    /// Liegengebliebenes 16:9-.webp-Thumbnail wird zum quadratischen Cover.
    #[test]
    fn webp_sidecar_becomes_square_cover() {
        let root = temp_root();
        let track = root.join("a.mp3");
        std::fs::write(&track, b"kein id3").unwrap();
        let img = image::RgbImage::from_pixel(64, 36, image::Rgb([200, 30, 30]));
        img.save_with_format(root.join("a.webp"), image::ImageFormat::WebP).unwrap();
        let meta = read_track_meta(&track);
        assert!(meta.cover.unwrap().starts_with("data:image/jpeg;base64,"));
        let cached = image::open(root.join("a.cover_cache.jpg")).unwrap();
        assert_eq!(cached.width(), cached.height());
    }

    /// Offener Bereich wird gestueckelt, kleiner Bereich bleibt exakt,
    /// ohne Range kommt die ganze Datei.
    #[tokio::test]
    async fn stream_file_caps_open_ranges() {
        let root = temp_root();
        std::fs::create_dir_all(root.join("P")).unwrap();
        let size = STREAM_CHUNK as usize + 1000;
        std::fs::write(root.join("P/a.mp3"), vec![7u8; size]).unwrap();

        let r = stream_file(&root, "P/a.mp3", Some("bytes=0-".into())).await;
        assert_eq!(r.status(), StatusCode::PARTIAL_CONTENT);
        assert_eq!(r.body().len(), STREAM_CHUNK as usize);
        assert_eq!(
            r.headers()[header::CONTENT_RANGE],
            format!("bytes 0-{}/{size}", STREAM_CHUNK - 1).as_str()
        );

        let r = stream_file(&root, "P/a.mp3", Some(format!("bytes={}-", STREAM_CHUNK))).await;
        assert_eq!(r.body().len(), 1000);

        let r = stream_file(&root, "P/a.mp3", Some("bytes=10-19".into())).await;
        assert_eq!(r.body().len(), 10);

        // Groessenabfrage der Seite: ein Byte, Gesamtgroesse lesbar
        let r = stream_file(&root, "P/a.mp3", Some("bytes=0-0".into())).await;
        assert_eq!(r.body().len(), 1);
        assert_eq!(r.headers()[header::CONTENT_RANGE], format!("bytes 0-0/{size}").as_str());
        assert_eq!(r.headers()[header::ACCESS_CONTROL_EXPOSE_HEADERS], "Content-Range");

        let r = stream_file(&root, "P/a.mp3", None).await;
        assert_eq!(r.status(), StatusCode::OK);
        assert_eq!(r.body().len(), size);
        std::fs::remove_dir_all(&root).ok();
    }

    #[test]
    fn mp4_duration_rejects_garbage() {
        let root = temp_root();
        let track = root.join("kaputt.m4a");
        std::fs::write(&track, b"\0\0\0\x02xxxxkein mp4").unwrap();
        assert_eq!(mp4_duration(&track), None);
        std::fs::remove_dir_all(&root).ok();
    }

    /// Cache greift, solange nichts geaendert wurde - und merkt es, sobald
    /// ein Sidecar (hier das Album) dazukommt.
    #[test]
    fn meta_cache_invalidates_on_sidecar_change() {
        let root = temp_root();
        let track = root.join("song.m4a");
        std::fs::write(&track, b"fake-audio").unwrap();
        assert_eq!(read_track_meta_cached(&track).album, "");
        std::fs::write(track.with_extension("album.txt"), "Neu").unwrap();
        assert_eq!(read_track_meta_cached(&track).album, "Neu");
        std::fs::remove_dir_all(&root).ok();
    }

    #[test]
    fn friendly_download_error_strips_ytdlp_prefix() {
        let err = "[download] 10%\nERROR: [youtube] abc123def: Requested format is not available";
        assert_eq!(friendly_download_error(err), "Requested format is not available");
    }

    #[test]
    fn friendly_download_error_explains_known_failures() {
        assert!(friendly_download_error("ERROR: Sign in to confirm you're not a bot").contains("Bot-Schutz"));
        assert!(friendly_download_error("ERROR: [youtube] x: Video unavailable").contains("nicht verfügbar"));
        assert!(friendly_download_error("ERROR: This video is age-restricted").contains("Altersbeschränkt"));
        assert_eq!(friendly_download_error(""), "Download fehlgeschlagen.");
    }

    #[test]
    fn mp3_args_crop_cover_and_drop_description() {
        let a = &build_attempts("mp3", "320", "best")[0];
        let args = build_ytdlp_args(Path::new("/tmp/x.%(ext)s"), "abc123def", "mp3", a);
        assert!(args.iter().any(|x| x.starts_with("ThumbnailsConvertor+ffmpeg_o:") && x.contains("\"crop='")));
        assert!(args.iter().any(|x| x == ":(?P<meta_description>)"));
        assert_eq!(args.last().unwrap(), "https://www.youtube.com/watch?v=abc123def");
    }

    #[test]
    fn csv_escape_leaves_plain_field_untouched() {
        assert_eq!(csv_escape("Blinding Lights"), "Blinding Lights");
    }

    #[test]
    fn csv_escape_quotes_field_with_comma() {
        assert_eq!(csv_escape("Song, Pt. 2"), "\"Song, Pt. 2\"");
    }

    #[test]
    fn csv_escape_doubles_inner_quotes() {
        assert_eq!(csv_escape("The \"Best\" Song"), "\"The \"\"Best\"\" Song\"");
    }
}
