//! Mini-Player: ein eigenes kleines Fenster ohne Rahmen, immer im
//! Vordergrund, unten rechts auf dem Bildschirm.
//!
//! Frueher lief das ueber die Browser-API "Document Picture-in-Picture".
//! Die verlangt aber einen Klick des Nutzers im selben Moment - beim
//! Minimieren gibt es den nicht, das Fenster ging also nie auf. Ein echtes
//! Tauri-Fenster braucht das nicht und funktioniert unter Windows und Linux
//! gleich.
//!
//! Die Oberflaeche liegt in src/mini.html. Hauptfenster und Mini-Player
//! reden ueber Ereignisse: "mini-state" (Titel, Cover, Position ...) vom
//! Haupt- zum Mini-Fenster, "mini-cmd" (play, next, ...) zurueck.

use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindowBuilder};

const LABEL: &str = "mini";
const W: f64 = 380.0;
const H: f64 = 120.0;

// async ist Pflicht: ein zweites Fenster aus einem synchronen Befehl zu
// oeffnen blockiert unter Windows die ganze App (Tauri-Doku, WebView2).
#[tauri::command]
pub async fn mini_player_open(app: AppHandle) -> Result<(), String> {
    if let Some(w) = app.get_webview_window(LABEL) {
        let _ = w.show();
        let _ = w.set_always_on_top(true);
        return Ok(());
    }
    // Beide Fenster teilen sich einen WebView2-Browser - Windows verlangt
    // dafuer exakt dieselben Startargumente, sonst oeffnet das zweite nicht.
    let args = app
        .config()
        .app
        .windows
        .first()
        .and_then(|w| w.additional_browser_args.clone())
        .unwrap_or_default();
    let win = WebviewWindowBuilder::new(&app, LABEL, WebviewUrl::App("mini.html".into()))
        .additional_browser_args(&args)
        .title("Reson Mini-Player")
        .inner_size(W, H)
        .min_inner_size(300.0, 96.0)
        .max_inner_size(640.0, 220.0)
        .resizable(true)
        .decorations(false)
        .always_on_top(true)
        .skip_taskbar(true)
        .shadow(true)
        .focused(false)
        .visible(false)
        .build()
        .map_err(|e| e.to_string())?;

    // Unten rechts im Arbeitsbereich des Bildschirms, auf dem das
    // Hauptfenster zuletzt war (sonst der primaere).
    let monitor = app
        .get_webview_window("main")
        .and_then(|m| m.current_monitor().ok().flatten())
        .or_else(|| win.primary_monitor().ok().flatten());
    if let Some(m) = monitor {
        let scale = m.scale_factor();
        let size = m.size().to_logical::<f64>(scale);
        let pos = m.position().to_logical::<f64>(scale);
        let margin = 24.0;
        // Platz fuer die Taskleiste lassen (Windows ~48, Linux-Panels aehnlich).
        let x = pos.x + size.width - W - margin;
        let y = pos.y + size.height - H - margin - 48.0;
        let _ = win.set_position(tauri::LogicalPosition::new(x, y));
    }
    let _ = win.show();
    Ok(())
}

#[tauri::command]
pub fn mini_player_close(app: AppHandle) {
    if let Some(w) = app.get_webview_window(LABEL) {
        let _ = w.close();
    }
}

/// Vom Mini-Player aus: grosses Fenster zurueckholen.
#[tauri::command]
pub fn mini_player_restore(app: AppHandle) {
    crate::desktop::show_main(&app);
    mini_player_close(app);
}
