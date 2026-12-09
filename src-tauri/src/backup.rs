use crate::commands::AppState;
use std::io::{Read, Write};
use std::path::{Path, PathBuf};

/// Obergrenze je entpacktem Eintrag (siehe import_library_zip). 4 GB liegt
/// weit ueber jeder echten Musik-/Videodatei und weit unter dem, was einer
/// praeparierten Datei den Speicher sprengen liesse.
const MAX_ENTRY_BYTES: u64 = 4 * 1024 * 1024 * 1024;

/// Recursively adds every file under `dir` to `zip`, with paths relative to
/// `root` (so the archive, unpacked anywhere, reproduces the same
/// Playlist/Datei-Struktur as music_root itself).
fn add_dir_to_zip<W: Write + std::io::Seek>(
    zip: &mut zip::ZipWriter<W>,
    root: &Path,
    dir: &Path,
    options: zip::write::SimpleFileOptions,
) -> Result<(), String> {
    let entries = std::fs::read_dir(dir).map_err(|e| e.to_string())?;
    for entry in entries {
        let entry = entry.map_err(|e| e.to_string())?;
        let path = entry.path();
        if path.is_dir() {
            add_dir_to_zip(zip, root, &path, options)?;
        } else {
            let rel = path.strip_prefix(root).map_err(|e| e.to_string())?;
            // ZIP-Pfade sind immer "/"-getrennt, unabhaengig vom OS.
            let rel_str = rel.to_string_lossy().replace('\\', "/");
            zip.start_file(rel_str, options).map_err(|e| e.to_string())?;
            let mut f = std::fs::File::open(&path).map_err(|e| e.to_string())?;
            std::io::copy(&mut f, zip).map_err(|e| e.to_string())?;
        }
    }
    Ok(())
}

/// Zippt die komplette Bibliothek (alle Playlist-Ordner samt Audiodateien
/// und Cover-Sidecars) an den vom Nutzer per Speichern-Dialog gewaehlten
/// Pfad - laeuft in einem Blocking-Thread, weil ZipWriter synchron ist und
/// eine grosse Bibliothek durchaus laenger dauert.
#[tauri::command]
pub async fn export_library_zip(state: tauri::State<'_, AppState>, dest_path: String) -> Result<(), String> {
    let root = state.music_root.clone();
    tokio::task::spawn_blocking(move || {
        let file = std::fs::File::create(&dest_path).map_err(|e| e.to_string())?;
        let mut zip = zip::ZipWriter::new(file);
        let options = zip::write::SimpleFileOptions::default()
            .compression_method(zip::CompressionMethod::Deflated);
        add_dir_to_zip(&mut zip, &root, &root, options)?;
        zip.finish().map_err(|e| e.to_string())?;
        Ok(())
    })
    .await
    .map_err(|e| e.to_string())?
}

/// Ergebnis eines Imports (ZIP oder Ordner), damit die Oberflaeche ehrlich
/// sagen kann, was passiert ist - vorher kam nur eine Zahl zurueck, und
/// uebersprungene oder unbekannte Dateien verschwanden wortlos.
#[derive(serde::Serialize, Default)]
pub struct ImportSummary {
    pub imported: u32,
    pub existing: u32,
    pub unsupported: u32,
    pub playlists: Vec<String>,
}

/// Abspielbare Formate (wie scan_playlist_dir in commands.rs).
const AUDIO_EXTS: &[&str] = &["mp3", "m4a", "mp4"];
/// Beidateien, die neben einem Titel liegen duerfen (Cover, Interpret/Album).
const SIDE_EXTS: &[&str] = &["jpg", "jpeg", "png", "webp", "txt", "lrc"];
/// Bekannte Audioformate, die Reson (noch) nicht abspielt - werden gezaehlt
/// statt still verschluckt.
const OTHER_AUDIO: &[&str] = &["flac", "wav", "ogg", "opus", "aac", "wma", "aiff", "alac", "webm"];

enum Kind {
    Audio,
    Side,
    Unsupported,
    Ignore,
}

fn kind_of(name: &str) -> Kind {
    let lower = name.to_lowercase();
    let ext = lower.rsplit('.').next().unwrap_or("");
    if AUDIO_EXTS.contains(&ext) {
        Kind::Audio
    } else if SIDE_EXTS.contains(&ext) {
        Kind::Side
    } else if OTHER_AUDIO.contains(&ext) {
        Kind::Unsupported
    } else {
        Kind::Ignore
    }
}

/// Wohin eine Datei aus einem Import gehoert. Die Bibliothek kennt genau
/// eine Ebene: music_root/<Playlist>/<Datei>. Der alte ZIP-Import schrieb
/// den Archivpfad 1:1 hin - Dateien direkt im ZIP landeten so im
/// Bibliotheks-Hauptordner (keine Playlist, also unsichtbar), und ein ZIP
/// mit Huellordner ("Musik/Rock/x.mp3") ergab eine Playlist "Musik", deren
/// Titel in einem Unterordner lagen, den niemand liest.
/// Jetzt: der direkte Elternordner ist die Playlist; Dateien ohne Ordner
/// kommen in `fallback` (Name des ZIPs bzw. des gewaehlten Ordners).
fn import_dest(root: &Path, parts: &[String], fallback: &str) -> Option<PathBuf> {
    if parts.is_empty() || parts.iter().any(|p| p.starts_with('.') || p.eq_ignore_ascii_case("__MACOSX")) {
        return None;
    }
    let file = crate::commands::safe_filename(parts.last()?);
    let playlist = if parts.len() >= 2 {
        crate::commands::safe_filename(&parts[parts.len() - 2])
    } else {
        crate::commands::safe_filename(fallback)
    };
    Some(root.join(playlist).join(file))
}

fn note_playlist(sum: &mut ImportSummary, dest: &Path) {
    if let Some(name) = dest.parent().and_then(|p| p.file_name()).map(|n| n.to_string_lossy().to_string()) {
        if !sum.playlists.contains(&name) {
            sum.playlists.push(name);
        }
    }
}

fn stem_of(p: &Path) -> String {
    p.file_stem().map(|s| s.to_string_lossy().to_string()).unwrap_or_else(|| "Import".into())
}

/// Entpackt ein ZIP in die Bibliothek - ein mit export_library_zip
/// erstelltes Backup genauso wie ein selbst gepacktes Archiv mit Songs.
/// Ueberschreibt NIE eine bestehende Datei; die werden gezaehlt.
#[tauri::command]
pub async fn import_library_zip(state: tauri::State<'_, AppState>, src_path: String) -> Result<ImportSummary, String> {
    let root = state.music_root.clone();
    tokio::task::spawn_blocking(move || {
        let fallback = stem_of(Path::new(&src_path));
        let file = std::fs::File::open(&src_path).map_err(|e| format!("ZIP konnte nicht geöffnet werden: {e}"))?;
        let mut archive = zip::ZipArchive::new(file).map_err(|_| "Das ist kein gültiges ZIP-Archiv.".to_string())?;
        let mut sum = ImportSummary::default();
        for i in 0..archive.len() {
            let mut entry = archive.by_index(i).map_err(|e| e.to_string())?;
            if entry.is_dir() {
                continue;
            }
            let rel: PathBuf = match entry.enclosed_name() {
                Some(p) => p,
                None => continue, // Path-Traversal-Eintrag (zip slip) - ueberspringen
            };
            let parts: Vec<String> = rel.components().map(|c| c.as_os_str().to_string_lossy().to_string()).collect();
            let name = parts.last().cloned().unwrap_or_default();
            match kind_of(&name) {
                Kind::Unsupported => { sum.unsupported += 1; continue; }
                Kind::Ignore => continue,
                _ => {}
            }
            let is_audio = matches!(kind_of(&name), Kind::Audio);
            let Some(dest) = import_dest(&root, &parts, &fallback) else { continue };
            if dest.exists() {
                if is_audio { sum.existing += 1; }
                continue;
            }
            if let Some(parent) = dest.parent() {
                std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
            }
            // Direkt auf die Platte streamen, mit Obergrenze gegen Zip-Bomben.
            let mut out = std::fs::File::create(&dest).map_err(|e| e.to_string())?;
            let mut begrenzt = entry.by_ref().take(MAX_ENTRY_BYTES);
            let geschrieben = std::io::copy(&mut begrenzt, &mut out).map_err(|e| e.to_string())?;
            if geschrieben >= MAX_ENTRY_BYTES {
                drop(out);
                std::fs::remove_file(&dest).ok();
                return Err(format!(
                    "Eintrag im Backup ist größer als {} GB - abgebrochen.",
                    MAX_ENTRY_BYTES / (1024 * 1024 * 1024)
                ));
            }
            if is_audio {
                sum.imported += 1;
                note_playlist(&mut sum, &dest);
            }
        }
        Ok(sum)
    })
    .await
    .map_err(|e| e.to_string())?
}

fn walk_folder(base: &Path, dir: &Path, depth: u32, out: &mut Vec<(Vec<String>, PathBuf)>) {
    // Tiefe begrenzt: ein versehentlich gewaehltes Laufwerk soll nicht
    // minutenlang durchsucht werden, und Verknuepfungs-Schleifen enden.
    if depth > 8 {
        return;
    }
    let Ok(entries) = std::fs::read_dir(dir) else { return };
    for entry in entries.flatten() {
        let path = entry.path();
        let Ok(ft) = entry.file_type() else { continue };
        if ft.is_symlink() {
            continue;
        }
        if ft.is_dir() {
            walk_folder(base, &path, depth + 1, out);
        } else if ft.is_file() {
            if let Ok(rel) = path.strip_prefix(base) {
                let parts = rel.components().map(|c| c.as_os_str().to_string_lossy().to_string()).collect();
                out.push((parts, path));
            }
        }
    }
}

/// Importiert einen ganzen Ordner (statt nur ZIPs). Unterordner werden zu
/// Playlists, lose Dateien kommen in eine Playlist mit dem Ordnernamen.
/// Kopiert (nicht verschieben): das Original des Nutzers bleibt unberuehrt.
#[tauri::command]
pub async fn import_music_folder(state: tauri::State<'_, AppState>, src_path: String) -> Result<ImportSummary, String> {
    let root = state.music_root.clone();
    tokio::task::spawn_blocking(move || {
        let base = PathBuf::from(&src_path);
        if !base.is_dir() {
            return Err("Ordner nicht gefunden.".to_string());
        }
        // Wer den Bibliotheksordner selbst (oder einen Teil davon) waehlt,
        // wuerde alles in sich selbst kopieren.
        if let (Ok(a), Ok(b)) = (base.canonicalize(), root.canonicalize()) {
            if a.starts_with(&b) || b.starts_with(&a) {
                return Err("Das ist der Bibliotheksordner selbst - bitte einen anderen Ordner wählen.".to_string());
            }
        }
        let fallback = base.file_name().map(|n| n.to_string_lossy().to_string()).unwrap_or_else(|| "Import".into());
        let mut files = Vec::new();
        walk_folder(&base, &base, 0, &mut files);
        let mut sum = ImportSummary::default();
        for (parts, path) in files {
            let name = parts.last().cloned().unwrap_or_default();
            let is_audio = match kind_of(&name) {
                Kind::Audio => true,
                Kind::Side => false,
                Kind::Unsupported => { sum.unsupported += 1; continue; }
                Kind::Ignore => continue,
            };
            let Some(dest) = import_dest(&root, &parts, &fallback) else { continue };
            if dest.exists() {
                if is_audio { sum.existing += 1; }
                continue;
            }
            if let Some(parent) = dest.parent() {
                std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
            }
            std::fs::copy(&path, &dest).map_err(|e| format!("{name}: {e}"))?;
            if is_audio {
                sum.imported += 1;
                note_playlist(&mut sum, &dest);
            }
        }
        Ok(sum)
    })
    .await
    .map_err(|e| e.to_string())?
}

/// Einstellungs-Backup lesen. Ueber Rust statt das fs-Plugin: das darf nur
/// die App-Ordner, eine Datei aus "Downloads" oder einem Cloud-Ordner
/// scheiterte deshalb mit "forbidden path" - der Import war kaputt.
/// Nur .json und hoechstens 20 MB, damit hier nichts anderes gelesen wird.
#[tauri::command]
pub fn read_settings_backup(path: String) -> Result<String, String> {
    let p = Path::new(&path);
    if !p.extension().map(|e| e.eq_ignore_ascii_case("json")).unwrap_or(false) {
        return Err("Bitte eine .json-Datei wählen.".into());
    }
    let meta = std::fs::metadata(p).map_err(|e| e.to_string())?;
    if meta.len() > 20 * 1024 * 1024 {
        return Err("Die Datei ist zu groß für ein Einstellungs-Backup.".into());
    }
    std::fs::read_to_string(p).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn write_settings_backup(path: String, contents: String) -> Result<(), String> {
    let p = Path::new(&path);
    if !p.extension().map(|e| e.eq_ignore_ascii_case("json")).unwrap_or(false) {
        return Err("Das Backup muss als .json gespeichert werden.".into());
    }
    std::fs::write(p, contents).map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn parts(s: &str) -> Vec<String> {
        s.split('/').map(String::from).collect()
    }

    #[test]
    fn loose_files_go_into_fallback_playlist() {
        let root = Path::new("/lib");
        assert_eq!(import_dest(root, &parts("song.mp3"), "Mein Zip").unwrap(), root.join("Mein Zip").join("song.mp3"));
    }

    #[test]
    fn wrapper_folder_is_flattened_to_direct_parent() {
        let root = Path::new("/lib");
        assert_eq!(import_dest(root, &parts("MeineMusik/Rock/a.mp3"), "x").unwrap(), root.join("Rock").join("a.mp3"));
    }

    #[test]
    fn junk_entries_are_skipped() {
        let root = Path::new("/lib");
        assert!(import_dest(root, &parts("__MACOSX/Rock/a.mp3"), "x").is_none());
        assert!(import_dest(root, &parts("Rock/.DS_Store"), "x").is_none());
    }
}
