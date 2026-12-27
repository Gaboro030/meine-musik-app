//! Desktop-Verhalten wie bei grossen Musik-Playern:
//! - Symbol im Infobereich (Tray) mit Wiedergabe-Knoepfen
//! - "Beim Schliessen im Infobereich weiterlaufen": das X versteckt nur das
//!   Fenster, die Musik spielt weiter
//! - "Mit dem System starten" (Autostart), optional direkt im Infobereich
//!
//! Die Einstellungen liegen als kleine JSON-Datei im App-Datenordner, weil
//! sie schon beim Start gebraucht werden - bevor die Oberflaeche (und damit
//! localStorage) geladen ist.

use std::sync::atomic::{AtomicBool, Ordering};
use tauri::{AppHandle, Emitter, Manager};
use tauri_plugin_autostart::ManagerExt;

static CLOSE_TO_TRAY: AtomicBool = AtomicBool::new(true);
static START_HIDDEN: AtomicBool = AtomicBool::new(false);
/// Gesetzt, wenn "Beenden" im Tray-Menue gewaehlt wurde: dann darf das
/// Schliessen wirklich schliessen.
static QUITTING: AtomicBool = AtomicBool::new(false);

/// Kennzeichen im Autostart-Eintrag, damit die App weiss, dass das System
/// sie gestartet hat (und nicht der Nutzer per Doppelklick).
pub const AUTOSTART_FLAG: &str = "--autostart";

#[derive(serde::Serialize, serde::Deserialize, Clone)]
pub struct DesktopSettings {
    pub close_to_tray: bool,
    pub start_hidden: bool,
    pub autostart: bool,
}

fn settings_path(app: &AppHandle) -> Option<std::path::PathBuf> {
    app.path().app_data_dir().ok().map(|d| d.join("desktop.json"))
}

fn load(app: &AppHandle) {
    let Some(p) = settings_path(app) else { return };
    let Ok(text) = std::fs::read_to_string(p) else { return };
    let Ok(v) = serde_json::from_str::<serde_json::Value>(&text) else { return };
    if let Some(b) = v.get("close_to_tray").and_then(|b| b.as_bool()) {
        CLOSE_TO_TRAY.store(b, Ordering::Relaxed);
    }
    if let Some(b) = v.get("start_hidden").and_then(|b| b.as_bool()) {
        START_HIDDEN.store(b, Ordering::Relaxed);
    }
}

fn save(app: &AppHandle) {
    let Some(p) = settings_path(app) else { return };
    let v = serde_json::json!({
        "close_to_tray": CLOSE_TO_TRAY.load(Ordering::Relaxed),
        "start_hidden": START_HIDDEN.load(Ordering::Relaxed),
    });
    if let Some(dir) = p.parent() {
        std::fs::create_dir_all(dir).ok();
    }
    std::fs::write(p, v.to_string()).ok();
}

/// Fenster nicht zu sehen (Infobereich, minimiert): der WebView Bescheid
/// geben. Von selbst merkt sie das nicht - document.hidden blieb immer false,
/// die Oberflaeche zeichnete unsichtbar mit voller Last weiter. Dazu soll sie
/// Speicher freigeben. Musik und Skripte laufen weiter.
pub fn save_memory(app: &AppHandle, hidden: bool) {
    if HIDDEN.swap(hidden, Ordering::Relaxed) != hidden {
        webview_state(app, !hidden, hidden);
    }
}

/// Anderes Programm im Vordergrund, Fenster aber noch sichtbar: einmal
/// aufraeumen lassen und nach drei Sekunden zurueck in den Normalbetrieb.
pub fn trim_memory(app: &AppHandle) {
    if HIDDEN.load(Ordering::Relaxed) {
        return;
    }
    webview_state(app, true, true);
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        tokio::time::sleep(std::time::Duration::from_secs(3)).await;
        let hidden = HIDDEN.load(Ordering::Relaxed);
        webview_state(&app, !hidden, hidden);
    });
}

/// Auch bei sichtbarem Fenster gelegentlich aufraeumen: allein vom Start bleiben
/// rund 50 MB liegen, die Edge sonst erst bei Speichermangel freigibt. Die
/// Oberflaeche bleibt dabei sichtbar und laeuft weiter (anders als trim_memory).
#[cfg(target_os = "windows")]
fn trim_regularly(app: &AppHandle) {
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        let secs = std::time::Duration::from_secs;
        tokio::time::sleep(secs(15)).await;
        loop {
            if !HIDDEN.load(Ordering::Relaxed) {
                webview_state(&app, true, true);
                tokio::time::sleep(secs(3)).await;
                let hidden = HIDDEN.load(Ordering::Relaxed);
                webview_state(&app, !hidden, hidden);
            }
            tokio::time::sleep(secs(300)).await;
        }
    });
}

static HIDDEN: AtomicBool = AtomicBool::new(false);

fn webview_state(app: &AppHandle, visible: bool, low: bool) {
    #[cfg(target_os = "windows")]
    {
        if let Some(w) = app.get_webview_window("main") {
            let _ = w.with_webview(move |wv| {
                use webview2_com::Microsoft::Web::WebView2::Win32::{
                    ICoreWebView2_19, COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_LOW,
                    COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_NORMAL,
                };
                use windows_core::Interface;
                let level = if low { COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_LOW } else { COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_NORMAL };
                // Aeltere WebView2-Laufzeit kennt _19 nicht: dann bleibt es beim Alten.
                unsafe {
                    let _ = wv.controller().SetIsVisible(visible);
                    if let Ok(core) = wv.controller().CoreWebView2().and_then(|c| c.cast::<ICoreWebView2_19>()) {
                        let _ = core.SetMemoryUsageTargetLevel(level);
                    }
                }
            });
        }
    }
    #[cfg(not(target_os = "windows"))]
    let _ = (app, visible, low);
}

pub fn show_main(app: &AppHandle) {
    save_memory(app, false);
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.show();
        let _ = w.unminimize();
        let _ = w.set_focus();
    }
}

fn toggle_main(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        if w.is_visible().unwrap_or(false) && !w.is_minimized().unwrap_or(false) {
            let _ = w.hide();
            save_memory(app, true);
        } else {
            show_main(app);
        }
    }
}

/// Wird in lib.rs im setup() aufgerufen.
pub fn setup(app: &tauri::App) -> tauri::Result<()> {
    #[cfg(target_os = "windows")]
    trim_regularly(app.handle());
    use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
    use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};

    let handle = app.handle().clone();
    load(&handle);

    let open = MenuItem::with_id(app, "open", "Reson öffnen", true, None::<&str>)?;
    let play = MenuItem::with_id(app, "playpause", "Wiedergabe / Pause", true, None::<&str>)?;
    let next = MenuItem::with_id(app, "next", "Nächster Titel", true, None::<&str>)?;
    let prev = MenuItem::with_id(app, "prev", "Vorheriger Titel", true, None::<&str>)?;
    let sep1 = PredefinedMenuItem::separator(app)?;
    let sep2 = PredefinedMenuItem::separator(app)?;
    let quit = MenuItem::with_id(app, "quit", "Beenden", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&open, &sep1, &play, &prev, &next, &sep2, &quit])?;

    let mut tray = TrayIconBuilder::with_id("main")
        .tooltip("Reson")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "open" => show_main(app),
            "quit" => {
                QUITTING.store(true, Ordering::Relaxed);
                app.exit(0);
            }
            // Dieselben Aktionen wie die globalen Hotkeys - die Oberflaeche
            // hoert schon darauf (hotkeys-native.js).
            id @ ("playpause" | "next" | "prev") => {
                let _ = app.emit("global-hotkey", id.to_string());
            }
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = event {
                toggle_main(tray.app_handle());
            }
        });
    if let Some(icon) = app.default_window_icon() {
        tray = tray.icon(icon.clone());
    }
    tray.build(app)?;

    // Vom System gestartet und "im Infobereich starten" gewuenscht: Fenster
    // gar nicht erst zeigen.
    let by_system = std::env::args().any(|a| a == AUTOSTART_FLAG);
    if by_system && START_HIDDEN.load(Ordering::Relaxed) {
        if let Some(w) = app.get_webview_window("main") {
            let _ = w.hide();
            save_memory(&handle, true);
        }
    }
    Ok(())
}

/// Fenster-Ereignis aus lib.rs: X gedrueckt.
pub fn on_close_requested(window: &tauri::Window, api: &tauri::CloseRequestApi) {
    if window.label() != "main" || QUITTING.load(Ordering::Relaxed) {
        return;
    }
    if CLOSE_TO_TRAY.load(Ordering::Relaxed) {
        api.prevent_close();
        let _ = window.hide();
        save_memory(window.app_handle(), true);
    }
}

#[tauri::command]
pub fn desktop_settings(app: AppHandle) -> DesktopSettings {
    DesktopSettings {
        close_to_tray: CLOSE_TO_TRAY.load(Ordering::Relaxed),
        start_hidden: START_HIDDEN.load(Ordering::Relaxed),
        autostart: app.autolaunch().is_enabled().unwrap_or(false),
    }
}

#[tauri::command]
pub fn set_desktop_settings(app: AppHandle, close_to_tray: Option<bool>, start_hidden: Option<bool>, autostart: Option<bool>) -> Result<DesktopSettings, String> {
    if let Some(b) = close_to_tray {
        CLOSE_TO_TRAY.store(b, Ordering::Relaxed);
    }
    if let Some(b) = start_hidden {
        START_HIDDEN.store(b, Ordering::Relaxed);
    }
    if let Some(b) = autostart {
        let al = app.autolaunch();
        let res = if b { al.enable() } else { al.disable() };
        res.map_err(|e| format!("Autostart konnte nicht geändert werden: {e}"))?;
    }
    save(&app);
    Ok(desktop_settings(app))
}

/// Komplett beenden (aus der Oberflaeche, z.B. Menue "Beenden").
#[tauri::command]
pub fn quit_app(app: AppHandle) {
    QUITTING.store(true, Ordering::Relaxed);
    app.exit(0);
}

/// Bildrate des Monitors, auf dem das Hauptfenster gerade steht (0 = unbekannt).
/// Die WebView zeichnet sonst auf einem 60-Hz-Schirm mit der Rate des
/// schnellsten Monitors, also zwei von drei Bildern umsonst.
#[tauri::command]
pub fn monitor_hz(window: tauri::WebviewWindow) -> u32 {
    #[cfg(target_os = "windows")]
    {
        use windows::core::PCWSTR;
        use windows::Win32::Foundation::HWND;
        use windows::Win32::Graphics::Gdi::{
            EnumDisplaySettingsW, GetMonitorInfoW, MonitorFromWindow, DEVMODEW, ENUM_CURRENT_SETTINGS, MONITORINFO,
            MONITORINFOEXW, MONITOR_DEFAULTTONEAREST,
        };
        let Ok(hwnd) = window.hwnd() else { return 0 };
        let mut info = MONITORINFOEXW::default();
        info.monitorInfo.cbSize = std::mem::size_of::<MONITORINFOEXW>() as u32;
        let mut mode = DEVMODEW { dmSize: std::mem::size_of::<DEVMODEW>() as u16, ..Default::default() };
        unsafe {
            let monitor = MonitorFromWindow(HWND(hwnd.0 as _), MONITOR_DEFAULTTONEAREST);
            let ptr = &mut info as *mut MONITORINFOEXW as *mut MONITORINFO;
            if GetMonitorInfoW(monitor, ptr).as_bool()
                && EnumDisplaySettingsW(PCWSTR(info.szDevice.as_ptr()), ENUM_CURRENT_SETTINGS, &mut mode).as_bool()
            {
                // 59 meldet Windows fuer 59,94 Hz.
                return if mode.dmDisplayFrequency == 59 { 60 } else { mode.dmDisplayFrequency };
            }
        }
    }
    let _ = window;
    0
}
