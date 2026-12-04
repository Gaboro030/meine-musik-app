use crate::commands::AppState;
use serde::{Deserialize, Serialize};
use std::path::Path;
use std::sync::Mutex;
use std::time::{SystemTime, UNIX_EPOCH};

#[derive(Serialize, Deserialize, Clone)]
pub struct TrashEntry {
    pub id: String,
    pub filename: String,
    pub playlist: String,
    pub trashed_at: f64,
}

static TRASH_LOCK: Mutex<()> = Mutex::new(());

/// Was neben einem Track liegt und zu ihm gehoert (Cover, Interpret, Album,
/// Songtext). cover_cache.jpg fehlt bewusst: der wird neu erzeugt.
const BEIDATEIEN: &[&str] = &["webp", "jpg", "png", "artist.txt", "album.txt", "lyrics.json"];

/// Beidateien mit in den Papierkorb. Im Ordner waeren sie Waisen, die der
/// Health-Check wegraeumt - danach fehlten beim Wiederherstellen Cover,
/// Interpret und Songtext.
fn beidateien_einpacken(track: &Path, trash_dir: &Path, id: &str) {
    for endung in BEIDATEIEN {
        let quelle = track.with_extension(endung);
        if quelle.is_file() {
            let _ = move_file(&quelle, &trash_dir.join(format!("{id}.{endung}")));
        }
    }
}

/// Gegenstueck: neben den wiederhergestellten Track (der evtl. " (2)" im
/// Namen traegt). Liegt dort schon eine, gewinnt die vorhandene.
fn beidateien_auspacken(trash_dir: &Path, id: &str, track: &Path) {
    for endung in BEIDATEIEN {
        let quelle = trash_dir.join(format!("{id}.{endung}"));
        if !quelle.is_file() {
            continue;
        }
        let ziel = track.with_extension(endung);
        if ziel.exists() || move_file(&quelle, &ziel).is_err() {
            let _ = std::fs::remove_file(&quelle);
        }
    }
}

/// Verschieben, notfalls kopieren + loeschen. Auf Android liegen Musik
/// (gemeinsamer Speicher) und Papierkorb (App-Daten) auf verschiedenen
/// Dateisystemen - rename scheitert dort mit "cross-device link", und
/// Loeschen/Wiederherstellen ging gar nicht.
pub(crate) fn move_file(src: &Path, dest: &Path) -> Result<(), String> {
    if std::fs::rename(src, dest).is_ok() {
        return Ok(());
    }
    std::fs::copy(src, dest).map_err(|e| e.to_string())?;
    if let Err(e) = std::fs::remove_file(src) {
        let _ = std::fs::remove_file(dest); // lieber nichts tun als die Datei doppelt
        return Err(e.to_string());
    }
    Ok(())
}

pub(crate) fn load_index(file: &Path) -> Vec<TrashEntry> {
    std::fs::read_to_string(file)
        .ok()
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or_default()
}
pub(crate) fn save_index(file: &Path, entries: &[TrashEntry]) {
    if let Ok(s) = serde_json::to_string_pretty(entries) {
        let _ = std::fs::write(file, s);
    }
}

/// Moves a track out of its playlist folder into the trash dir (renamed to
/// <uuid>.mp3 so trashed files from different playlists can never collide)
/// and records enough metadata in trash_index.json to restore it later.
/// Called from commands::remove_track_from_playlist, not exposed directly
/// as a command. Returns the generated trash id so the caller can offer an
/// immediate "Rueckgaengig" undo without the user having to dig through the
/// Papierkorb view.
pub fn move_to_trash(
    state: &AppState,
    playlist: &str,
    filename: &str,
    src_path: &Path,
) -> Result<String, String> {
    let _lock = TRASH_LOCK.lock().unwrap();
    std::fs::create_dir_all(&state.trash_dir).map_err(|e| e.to_string())?;
    let id = uuid::Uuid::new_v4().to_string();
    let dest = state.trash_dir.join(format!("{id}.mp3"));
    move_file(src_path, &dest)?;
    // Verwaisten Cover-Cache-Sidecar mit aufraeumen - sonst wuerde ein
    // spaeter neu hinzugefuegter Track mit demselben Dateinamen (gleiche
    // Playlist) faelschlich das alte, alte Cover serviert bekommen
    // (compressed_cover in commands.rs liest den Cache rein dateinamen-
    // basiert, ohne den Inhalt zu kennen).
    let _ = std::fs::remove_file(src_path.with_extension("cover_cache.jpg"));
    beidateien_einpacken(src_path, &state.trash_dir, &id);

    let mut entries = load_index(&state.trash_index_file);
    let trashed_at = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs_f64())
        .unwrap_or(0.0);
    entries.push(TrashEntry {
        id: id.clone(),
        filename: filename.to_string(),
        playlist: playlist.to_string(),
        trashed_at,
    });
    save_index(&state.trash_index_file, &entries);
    Ok(id)
}

/// Playlist umbenannt: Wiederherstellen soll in die umbenannte Playlist
/// fuehren, nicht den alten Namen als leere Playlist neu anlegen.
pub fn playlist_umbenennen(state: &AppState, alt: &str, neu: &str) {
    let _lock = TRASH_LOCK.lock().unwrap();
    let mut entries = load_index(&state.trash_index_file);
    let mut geaendert = false;
    for e in entries.iter_mut().filter(|e| e.playlist == alt) {
        e.playlist = neu.to_string();
        geaendert = true;
    }
    if geaendert {
        save_index(&state.trash_index_file, &entries);
    }
}

#[tauri::command]
pub fn list_trash(state: tauri::State<AppState>) -> Result<Vec<TrashEntry>, String> {
    let _lock = TRASH_LOCK.lock().unwrap();
    Ok(load_index(&state.trash_index_file))
}

#[tauri::command]
pub fn restore_trash(state: tauri::State<AppState>, trash_id: String) -> Result<(), String> {
    let _lock = TRASH_LOCK.lock().unwrap();
    let mut entries = load_index(&state.trash_index_file);
    let idx = entries
        .iter()
        .position(|e| e.id == trash_id)
        .ok_or_else(|| "Eintrag nicht gefunden.".to_string())?;
    let entry = entries[idx].clone();

    let src = state.trash_dir.join(format!("{}.mp3", entry.id));
    if !src.is_file() {
        return Err("Datei fehlt im Papierkorb.".into());
    }

    let clean_playlist = crate::commands::safe_filename(&entry.playlist);
    let playlist_dir = state.music_root.join(&clean_playlist);
    std::fs::create_dir_all(&playlist_dir).map_err(|e| e.to_string())?;

    let stem = Path::new(&entry.filename)
        .file_stem()
        .map(|s| s.to_string_lossy().to_string())
        .unwrap_or_else(|| entry.filename.clone());
    // Echte Endung behalten - eine m4a/mp4 hiess bei Namensgleichheit sonst
    // ploetzlich ".mp3" und spielte nicht mehr.
    let ext = Path::new(&entry.filename)
        .extension()
        .map(|e| e.to_string_lossy().to_string())
        .unwrap_or_else(|| "mp3".to_string());
    let mut dest = playlist_dir.join(&entry.filename);
    let mut n = 2;
    while dest.exists() {
        dest = playlist_dir.join(format!("{stem} ({n}).{ext}"));
        n += 1;
    }

    move_file(&src, &dest)?;
    beidateien_auspacken(&state.trash_dir, &entry.id, &dest);
    entries.remove(idx);
    save_index(&state.trash_index_file, &entries);
    Ok(())
}

#[tauri::command]
pub fn delete_trash_forever(state: tauri::State<AppState>, trash_id: String) -> Result<(), String> {
    let _lock = TRASH_LOCK.lock().unwrap();
    let mut entries = load_index(&state.trash_index_file);
    let idx = entries
        .iter()
        .position(|e| e.id == trash_id)
        .ok_or_else(|| "Eintrag nicht gefunden.".to_string())?;
    let entry = entries[idx].clone();
    let path = state.trash_dir.join(format!("{}.mp3", entry.id));
    if path.is_file() {
        std::fs::remove_file(&path).map_err(|e| e.to_string())?;
    }
    for endung in BEIDATEIEN {
        let _ = std::fs::remove_file(state.trash_dir.join(format!("{}.{endung}", entry.id)));
    }
    entries.remove(idx);
    save_index(&state.trash_index_file, &entries);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn move_file_moves_and_leaves_no_source() {
        let dir = std::env::temp_dir().join(format!("mm_trash_{}", uuid::Uuid::new_v4()));
        std::fs::create_dir_all(&dir).unwrap();
        let (a, b) = (dir.join("a.m4a"), dir.join("b.m4a"));
        std::fs::write(&a, b"x").unwrap();
        move_file(&a, &b).unwrap();
        assert!(!a.exists());
        assert_eq!(std::fs::read(&b).unwrap(), b"x");
        std::fs::remove_dir_all(&dir).ok();
    }

    #[test]
    fn beidateien_gehen_mit_und_kommen_zurueck() {
        let dir = std::env::temp_dir().join(format!("mm_beidatei_{}", uuid::Uuid::new_v4()));
        let (pl, papierkorb) = (dir.join("pl"), dir.join("trash"));
        std::fs::create_dir_all(&pl).unwrap();
        std::fs::create_dir_all(&papierkorb).unwrap();
        for name in ["Song.webp", "Song.lyrics.json", "Song.artist.txt", "Song Zwei.webp"] {
            std::fs::write(pl.join(name), b"x").unwrap();
        }
        beidateien_einpacken(&pl.join("Song.mp3"), &papierkorb, "id1");
        assert!(!pl.join("Song.webp").exists() && !pl.join("Song.lyrics.json").exists());
        assert!(pl.join("Song Zwei.webp").exists(), "fremde Beidatei bleibt");
        assert!(papierkorb.join("id1.webp").is_file() && papierkorb.join("id1.artist.txt").is_file());

        // Wiederhergestellt als "Song (2)": Beidateien folgen dem neuen Namen.
        std::fs::write(pl.join("Song (2).webp"), b"alt").unwrap();
        beidateien_auspacken(&papierkorb, "id1", &pl.join("Song (2).mp3"));
        assert_eq!(std::fs::read(pl.join("Song (2).webp")).unwrap(), b"alt", "vorhandene gewinnt");
        assert!(pl.join("Song (2).lyrics.json").is_file());
        assert_eq!(std::fs::read_dir(&papierkorb).unwrap().count(), 0, "nichts bleibt im Papierkorb liegen");
        std::fs::remove_dir_all(&dir).ok();
    }
}
