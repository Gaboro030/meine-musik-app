//! ffmpeg finden oder einmalig einrichten.
//!
//! yt-dlp braucht ffmpeg fuer MP3/FLAC/Opus, das Cover und das Zusammenfuegen
//! von Video und Ton. Bisher wurde es nirgends mitgeliefert: ohne ein
//! installiertes ffmpeg lud yt-dlp zwar die Rohdatei, scheiterte dann aber
//! an der Umwandlung ("yt-dlp beendet mit Code Some(1)").
//!
//! Reihenfolge: 1. bereits eingerichtetes ffmpeg im App-Datenordner,
//! 2. ffmpeg auf dem System-PATH, 3. (nur Windows) einmaliger Download der
//! offiziellen yt-dlp-FFmpeg-Builds (gpl-shared, ca. 90 MB) in den
//! App-Datenordner. Linux/macOS: Paketverwaltung, klare Fehlermeldung.

use std::path::{Path, PathBuf};
use tauri::Manager;

#[cfg(target_os = "windows")]
const FFMPEG_ZIP_URL: &str =
    "https://github.com/yt-dlp/FFmpeg-Builds/releases/download/latest/ffmpeg-master-latest-win64-gpl-shared.zip";

const EXE: &str = if cfg!(target_os = "windows") { "ffmpeg.exe" } else { "ffmpeg" };

/// Nur ein Download gleichzeitig - starten zehn Titel auf einmal, laedt der
/// erste ffmpeg, die anderen warten und nehmen danach dasselbe.
static SETUP_LOCK: tokio::sync::Mutex<()> = tokio::sync::Mutex::const_new(());

fn local_dir(app: &tauri::AppHandle) -> Option<PathBuf> {
    app.path().app_local_data_dir().ok().map(|d| d.join("ffmpeg"))
}

fn local_ready(dir: &Path) -> bool {
    dir.join(EXE).is_file()
}

/// Ordner mit einem bereits eingerichteten ffmpeg (App-Datenordner), ohne
/// etwas herunterzuladen. Fuer Funktionen, die nur nutzen, nicht einrichten.
pub fn installed_dir(app: &tauri::AppHandle) -> Option<PathBuf> {
    local_dir(app).filter(|d| local_ready(d))
}

fn on_system_path() -> bool {
    let mut cmd = std::process::Command::new("ffmpeg");
    cmd.arg("-version").stdout(std::process::Stdio::null()).stderr(std::process::Stdio::null());
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
    }
    cmd.status().map(|s| s.success()).unwrap_or(false)
}

/// PATH fuer Kindprozesse, der den App-eigenen ffmpeg-Ordner zuerst enthaelt.
/// So finden auch die `ffmpeg`-Aufrufe in health.rs das eingerichtete ffmpeg.
pub fn path_env(app: &tauri::AppHandle) -> Option<String> {
    let dir = installed_dir(app)?;
    let sep = if cfg!(target_os = "windows") { ";" } else { ":" };
    let old = std::env::var("PATH").unwrap_or_default();
    Some(format!("{}{sep}{old}", dir.to_string_lossy()))
}

/// Liefert den Ordner fuer `--ffmpeg-location` (None = System-ffmpeg nehmen).
/// `progress(prozent)` meldet den Fortschritt eines eventuellen Downloads.
pub async fn ensure<F: Fn(f64) + Send>(app: &tauri::AppHandle, progress: F) -> Result<Option<PathBuf>, String> {
    let dir = local_dir(app).ok_or("App-Datenordner nicht gefunden.")?;
    if local_ready(&dir) {
        return Ok(Some(dir));
    }
    if tokio::task::spawn_blocking(on_system_path).await.unwrap_or(false) {
        return Ok(None);
    }
    let _lock = SETUP_LOCK.lock().await;
    if local_ready(&dir) {
        return Ok(Some(dir));
    }
    install(&dir, progress).await?;
    Ok(Some(dir))
}

#[cfg(not(target_os = "windows"))]
async fn install<F: Fn(f64) + Send>(_dir: &Path, _progress: F) -> Result<(), String> {
    Err("ffmpeg fehlt. Bitte über die Paketverwaltung installieren (z. B. \"sudo apt install ffmpeg\").".into())
}

#[cfg(target_os = "windows")]
async fn install<F: Fn(f64) + Send>(dir: &Path, progress: F) -> Result<(), String> {
    use futures_util::StreamExt;
    use std::io::Write;

    let parent = dir.parent().ok_or("Ungültiger Ordner.")?;
    std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    let zip_path = parent.join("ffmpeg-download.zip.part");

    let fail = |e: String| format!("ffmpeg konnte nicht eingerichtet werden: {e}");
    let client = reqwest::Client::builder()
        .user_agent("Reson")
        .build()
        .map_err(|e| fail(e.to_string()))?;
    let resp = client.get(FFMPEG_ZIP_URL).send().await.map_err(|e| fail(e.to_string()))?;
    if !resp.status().is_success() {
        return Err(fail(format!("Server antwortete mit {}", resp.status())));
    }
    let total = resp.content_length().unwrap_or(0) as f64;
    let mut file = std::fs::File::create(&zip_path).map_err(|e| fail(e.to_string()))?;
    let mut done = 0f64;
    let mut last_pct = -1f64;
    let mut stream = resp.bytes_stream();
    while let Some(chunk) = stream.next().await {
        let chunk = chunk.map_err(|e| fail(e.to_string()))?;
        file.write_all(&chunk).map_err(|e| fail(e.to_string()))?;
        done += chunk.len() as f64;
        if total > 0.0 {
            let pct = (done / total * 100.0).floor();
            if pct != last_pct {
                last_pct = pct;
                progress(pct);
            }
        }
    }
    drop(file);

    let target = dir.to_path_buf();
    let zp = zip_path.clone();
    let res = tokio::task::spawn_blocking(move || extract_bin(&zp, &target))
        .await
        .map_err(|e| fail(e.to_string()))?;
    let _ = std::fs::remove_file(&zip_path);
    res.map_err(fail)
}

/// Nimmt nur den bin/-Ordner aus dem Archiv (ffmpeg, ffprobe und die DLLs),
/// ohne ffplay. Erst in einen Zwischenordner, dann umbenennen - ein
/// abgebrochenes Entpacken hinterlaesst nie ein halbes "fertiges" ffmpeg.
#[cfg(target_os = "windows")]
fn extract_bin(zip_path: &Path, target: &Path) -> Result<(), String> {
    let staging = target.with_extension("staging");
    let _ = std::fs::remove_dir_all(&staging);
    std::fs::create_dir_all(&staging).map_err(|e| e.to_string())?;
    let f = std::fs::File::open(zip_path).map_err(|e| e.to_string())?;
    let mut zip = zip::ZipArchive::new(f).map_err(|e| e.to_string())?;
    for i in 0..zip.len() {
        let mut entry = zip.by_index(i).map_err(|e| e.to_string())?;
        let Some(name) = entry.enclosed_name() else { continue };
        let parts: Vec<_> = name.components().collect();
        // <wurzel>/bin/<datei>
        if parts.len() != 3 || parts[1].as_os_str() != "bin" || entry.is_dir() {
            continue;
        }
        let fname = parts[2].as_os_str().to_string_lossy().to_string();
        if fname.starts_with("ffplay") {
            continue;
        }
        let mut out = std::fs::File::create(staging.join(&fname)).map_err(|e| e.to_string())?;
        std::io::copy(&mut entry, &mut out).map_err(|e| e.to_string())?;
    }
    if !staging.join(EXE).is_file() {
        let _ = std::fs::remove_dir_all(&staging);
        return Err("ffmpeg.exe fehlt im Archiv.".into());
    }
    let _ = std::fs::remove_dir_all(target);
    std::fs::rename(&staging, target).map_err(|e| e.to_string())
}

/// Fuer die Einstellungen/Diagnose: ist ffmpeg nutzbar, ohne etwas zu laden?
#[tauri::command]
pub async fn ffmpeg_status(app: tauri::AppHandle) -> serde_json::Value {
    if cfg!(target_os = "android") {
        return serde_json::json!({ "available": false, "source": "android" });
    }
    if installed_dir(&app).is_some() {
        return serde_json::json!({ "available": true, "source": "app" });
    }
    let sys = tokio::task::spawn_blocking(on_system_path).await.unwrap_or(false);
    serde_json::json!({ "available": sys, "source": if sys { "system" } else { "none" } })
}

/// `ffmpeg`-Shell-Befehl, der auch das App-eigene ffmpeg findet.
pub fn shell_cmd(app: &tauri::AppHandle) -> tauri_plugin_shell::process::Command {
    use tauri_plugin_shell::ShellExt;
    let cmd = app.shell().command("ffmpeg");
    match path_env(app) {
        Some(p) => cmd.env("PATH", p),
        None => cmd,
    }
}

/// Richtet ffmpeg sofort ein (Einrichtung beim ersten Start), statt erst
/// beim ersten Download. Fortschritt kommt als Event "ffmpeg-setup".
#[tauri::command]
pub async fn ffmpeg_prepare(app: tauri::AppHandle) -> Result<String, String> {
    use tauri::Emitter;
    if cfg!(target_os = "android") {
        return Ok("android".into());
    }
    let app2 = app.clone();
    let dir = ensure(&app, move |pct| {
        let _ = app2.emit("ffmpeg-setup", serde_json::json!({ "percent": pct }));
    })
    .await?;
    Ok(if dir.is_some() { "app".into() } else { "system".into() })
}

/// Echter Ende-zu-Ende-Test des Download-Wegs (nicht im normalen Lauf):
/// entpackt das ffmpeg-Archiv mit extract_bin und laedt einen Song mit genau
/// den Argumenten, die die App erzeugt (build_ytdlp_args + with_ffmpeg).
///   RESON_FF_ZIP=<zip> RESON_YTDLP=<yt-dlp.exe> RESON_TEST_DIR=<ordner>
///   cargo test real_download -- --ignored --nocapture
#[cfg(all(test, target_os = "windows"))]
mod real_tests {
    #[test]
    #[ignore]
    fn real_download() {
        let zip = std::env::var("RESON_FF_ZIP").expect("RESON_FF_ZIP");
        let ytdlp = std::env::var("RESON_YTDLP").expect("RESON_YTDLP");
        let base = std::path::PathBuf::from(std::env::var("RESON_TEST_DIR").expect("RESON_TEST_DIR"));
        let ff_dir = base.join("ffmpeg");
        let _ = std::fs::remove_dir_all(&ff_dir);
        super::extract_bin(std::path::Path::new(&zip), &ff_dir).expect("entpacken");
        assert!(ff_dir.join("ffmpeg.exe").is_file(), "ffmpeg.exe fehlt");
        assert!(ff_dir.join("ffprobe.exe").is_file(), "ffprobe.exe fehlt");
        assert!(!ff_dir.join("ffplay.exe").exists(), "ffplay sollte fehlen");

        let out_dir = base.join("music");
        let _ = std::fs::remove_dir_all(&out_dir);
        std::fs::create_dir_all(&out_dir).unwrap();
        let template = out_dir.join("Test.%(ext)s");
        let attempt = &crate::commands::build_attempts("mp3", "320", "best")[0];
        let args = crate::commands::with_ffmpeg(
            crate::commands::build_ytdlp_args(&template, "Zi_XLOBDo_Y", "mp3", attempt),
            Some(&ff_dir),
        );
        let out = std::process::Command::new(&ytdlp).args(&args).output().expect("yt-dlp starten");
        let log = String::from_utf8_lossy(&out.stderr).to_string() + &String::from_utf8_lossy(&out.stdout);
        let mp3 = out_dir.join("Test.mp3");
        assert!(mp3.is_file(), "keine MP3. Exit {:?}\n{}", out.status.code(), log.lines().filter(|l| !l.starts_with("[download]")).collect::<Vec<_>>().join("\n"));
        let size = std::fs::metadata(&mp3).unwrap().len();
        assert!(size > 1_000_000, "MP3 zu klein: {size}");
        // Cover eingebettet?
        use id3::TagLike;
        let tag = id3::Tag::read_from_path(&mp3).expect("ID3");
        assert!(tag.pictures().next().is_some(), "kein Cover in der MP3");
        println!("OK: {} Bytes, Exit {:?}, Titel {:?}", size, out.status.code(), tag.title());
    }
}
