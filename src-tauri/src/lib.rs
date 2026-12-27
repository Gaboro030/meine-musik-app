mod appicon;
mod audioinfo;
mod backup;
mod cloudauth;
mod commands;
mod cover;
#[cfg(desktop)]
mod desktop;
/// Handy: kein Tray, kein Autostart - dieselben Befehle als leere Huellen,
/// damit die Befehlsliste unten fuer alle Plattformen gleich bleibt.
#[cfg(mobile)]
mod desktop {
    #[derive(serde::Serialize)]
    pub struct DesktopSettings {
        pub close_to_tray: bool,
        pub start_hidden: bool,
        pub autostart: bool,
    }
    #[tauri::command]
    pub fn desktop_settings() -> DesktopSettings {
        DesktopSettings { close_to_tray: false, start_hidden: false, autostart: false }
    }
    #[tauri::command]
    pub fn set_desktop_settings(
        _close_to_tray: Option<bool>,
        _start_hidden: Option<bool>,
        _autostart: Option<bool>,
    ) -> Result<DesktopSettings, String> {
        Err("Nur auf dem Computer verfügbar.".into())
    }
    #[tauri::command]
    pub fn quit_app() {}
    #[tauri::command]
    pub fn monitor_hz() -> u32 {
        0
    }
}
#[cfg(desktop)]
mod mini;
/// Handy: kein schwebendes Fenster (dort gibt es die Medien-Benachrichtigung
/// und den Bild-im-Bild-Modus der Activity) - leere Huellen.
#[cfg(mobile)]
mod mini {
    #[tauri::command]
    pub fn mini_player_open() -> Result<(), String> {
        Ok(())
    }
    #[tauri::command]
    pub fn mini_player_close() {}
    #[tauri::command]
    pub fn mini_player_restore() {}
}
mod discord;
mod discovery;
mod ffmpeg;
mod duplicates;
mod health;
mod hotkeys;
mod innertube;
mod lyrics;
mod nowplaying;
mod party;
mod playlist;
mod quiz;
mod remote;
mod songless;
mod spotifysync;
mod sync;
mod syncplan;
#[cfg(target_os = "windows")]
mod taskbar;
mod trash;
mod youtubesync;

use std::fs;
use tauri::Manager;

/// WebKitGTK mit dem proprietaeren NVIDIA-Treiber: der DMABUF-Renderer
/// (Standard seit WebKitGTK 2.42) laeuft dort extrem zaeh oder zeigt ein
/// leeres Fenster, und Wayland-Explicit-Sync flackert. Beides abschalten,
/// bevor GTK/WebKit starten - nur bei NVIDIA, damit Intel/AMD den
/// schnelleren Weg behalten. Wer die Variable selbst setzt, gewinnt.
#[cfg(target_os = "linux")]
fn nvidia_webkit_workaround() {
    if !std::path::Path::new("/proc/driver/nvidia/version").exists() {
        return;
    }
    for (key, val) in [("WEBKIT_DISABLE_DMABUF_RENDERER", "1"), ("__NV_DISABLE_EXPLICIT_SYNC", "1")] {
        if std::env::var_os(key).is_none() {
            std::env::set_var(key, val);
        }
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    #[cfg(target_os = "linux")]
    nvidia_webkit_workaround();

    #[allow(unused_mut)]
    let mut builder = tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_dialog::init());

    // Global (system-wide) hotkeys - desktop only, see hotkeys.rs. One
    // shared handler for every registered shortcut: looks up which
    // action it maps to via hotkeys::ACTIVE and relays that to the
    // frontend as a "global-hotkey" event.
    #[cfg(desktop)]
    {
        use tauri::Emitter;
        builder = builder.plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, shortcut, event| {
                    match event.state() {
                        tauri_plugin_global_shortcut::ShortcutState::Pressed => {
                            if let Ok(table) = hotkeys::ACTIVE.lock() {
                                if let Some((_, id)) = table.iter().find(|(s, _)| s == shortcut) {
                                    let _ = app.emit("global-hotkey", id.clone());
                                }
                            }
                        }
                        _ => {}
                    }
                })
                .build(),
        );
    }

    // In-App-Updates (Desktop): sucht/laedt/installiert signierte Releases
    // von GitHub, process startet die App danach neu. Android hat eigenen
    // Weg (nowplaying::android_update), das Plugin gibt es dort nicht.
    #[cfg(desktop)]
    {
        builder = builder
            .plugin(tauri_plugin_updater::Builder::new().build())
            .plugin(tauri_plugin_process::init())
            // Muss als erstes Plugin-Verhalten greifen: ein zweiter Start
            // zeigt nur das laufende Fenster (das evtl. im Tray steckt).
            .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
                desktop::show_main(app);
            }))
            .plugin(tauri_plugin_autostart::init(
                tauri_plugin_autostart::MacosLauncher::LaunchAgent,
                Some(vec![desktop::AUTOSTART_FLAG]),
            ));
    }

    // Spotify/YT-Music-Style Wiedergabe-Notification - Android-only, siehe
    // nowplaying.rs. Startet den PlaybackService-Foreground-Service, der
    // die Android-WebView sonst beim Minimieren stummschaltende
    // Hintergrund-Pausierung umgeht.
    #[cfg(target_os = "android")]
    {
        builder = builder.plugin(nowplaying::android::init());
    }

    builder
        .setup(|app| {
            let handle = app.handle();

            let root = handle
                .path()
                .audio_dir()
                .unwrap_or_else(|_| handle.path().app_data_dir().unwrap())
                .join("MeineMusik");
            fs::create_dir_all(&root).ok();

            let data_dir = handle.path().app_data_dir().unwrap();
            let trash_dir = data_dir.join("trash");
            fs::create_dir_all(&trash_dir).ok();

            #[cfg(target_os = "linux")]
            commands::start_loopback_stream_server(root.clone());

            app.manage(commands::AppState {
                music_root: root.clone(),
                trash_dir,
                trash_index_file: data_dir.join("trash_index.json"),
                data_dir,
            });

            // Party mode: shared hub (queue + party state + event bus) and
            // the embedded LAN server guests connect to via the QR code.
            let hub = party::Hub::new(root);
            hub.set_app(handle.clone());
            app.manage(hub.clone());
            // Fernbedienung und Musik-Quiz laufen auf demselben Server.
            let remote = remote::Remote::new(app.state::<commands::AppState>().data_dir.join("remote.json"));
            let quiz = quiz::Quiz::new();
            let emitter = |h: tauri::AppHandle| -> remote::Notify {
                Box::new(move |event, payload| {
                    use tauri::Emitter;
                    let _ = h.emit(event, payload);
                })
            };
            remote.set_notify(emitter(handle.clone()));
            quiz.set_notify(emitter(handle.clone()));
            app.manage(remote.clone());
            app.manage(quiz.clone());
            tauri::async_runtime::spawn(party::run_server(hub, remote, quiz));

            // Handy-Sync: discovery/transfer state, off until the user opens
            // the Sync panel and starts it.
            app.manage(sync::SyncState::new());

            // Knoepfe in der Taskleisten-Vorschau (Zurueck/Pause/Weiter).
            // Braucht das echte Fensterhandle, das es erst hier gibt.
            #[cfg(target_os = "windows")]
            {
                if let Some(win) = app.get_webview_window("main") {
                    if let Ok(hwnd) = win.hwnd() {
                        taskbar::einrichten(&handle, hwnd.0 as isize);
                    }
                }
            }

            // Tray-Symbol, Schliessen-in-den-Tray, Autostart (desktop.rs).
            #[cfg(desktop)]
            desktop::setup(app)?;
            Ok(())
        })
        .on_window_event(|_window, _event| {
            #[cfg(desktop)]
            match _event {
                tauri::WindowEvent::CloseRequested { api, .. } => desktop::on_close_requested(_window, api),
                // Minimieren und Zurueckholen kommen als Groessenaenderung an.
                tauri::WindowEvent::Resized(_) if _window.label() == "main" => {
                    desktop::save_memory(_window.app_handle(), _window.is_minimized().unwrap_or(false));
                }
                tauri::WindowEvent::Focused(false) if _window.label() == "main" => desktop::trim_memory(_window.app_handle()),
                _ => {}
            }
        })
        .register_asynchronous_uri_scheme_protocol("stream", |ctx, request, responder| {
            let state = ctx.app_handle().state::<commands::AppState>();
            let root = state.music_root.clone();
            let range_header = request
                .headers()
                .get("range")
                .and_then(|v| v.to_str().ok())
                .map(str::to_string);
            let rel = request.uri().path().trim_start_matches('/').to_string();
            tauri::async_runtime::spawn(async move {
                let resp = commands::stream_file(&root, &rel, range_header).await;
                responder.respond(resp);
            });
        })
        .invoke_handler(tauri::generate_handler![
            cloudauth::cloud_login,
            cloudauth::cloud_status,
            cloudauth::cloud_logout,
            spotifysync::spotify_playlists,
            spotifysync::spotify_playlist_tracks,
            spotifysync::spotify_playlist_erstellen,
            spotifysync::spotify_suche,
            spotifysync::spotify_tracks_hinzufuegen,
            spotifysync::spotify_tracks_entfernen,
            youtubesync::youtube_kontingent,
            youtubesync::youtube_playlists,
            youtubesync::youtube_playlist_tracks,
            youtubesync::youtube_dauern,
            youtubesync::youtube_suche,
            youtubesync::youtube_playlist_erstellen,
            youtubesync::youtube_track_hinzufuegen,
            youtubesync::youtube_track_entfernen,
            youtubesync::youtube_abgleich,
            syncplan::sync_plan,
            syncplan::sync_zustand,
            syncplan::sync_zustand_setzen,
            syncplan::sync_zustand_loeschen,
            syncplan::sync_abgleich_abschliessen,
            commands::list_playlists,
            commands::create_playlist,
            commands::rename_playlist,
            commands::delete_playlist,
            commands::add_track_to_playlist,
            commands::remove_track_from_playlist,
            commands::bulk_update_tracks,
            commands::update_track_tags,
            commands::upload_track,
            commands::fetch_thumbnail,
            commands::download_track,
            commands::download_track_progress,
            ffmpeg::ffmpeg_status,
            ffmpeg::ffmpeg_prepare,
            commands::cancel_downloads,
            commands::get_stream_url,
            commands::clear_lyrics_cache,
            cover::fetch_missing_cover,
            health::health_check,
            health::health_check_cleanup,
            health::scan_silence,
            health::trim_silence,
            health::undo_trim_silence,
            health::scan_loudness,
            health::get_loudness,
            health::scan_bitrates,
            health::upgrade_track,
            health::undo_upgrade_track,
            commands::get_app_version,
            playlist::resolve_playlist,
            trash::list_trash,
            trash::restore_trash,
            trash::delete_trash_forever,
            lyrics::fetch_lyrics,
            lyrics::get_lyrics_cached,
            discovery::discover_tracks,
            discovery::recommend_for_playlist,
            discovery::search_online,
            discovery::audio_alternative,
            party::party_info,
            party::party_internet,
            party::party_get_state,
            party::party_set_state,
            party::party_participants,
            party::party_remove_participant,
            commands::export_playlist_m3u,
            commands::export_playlist_csv,
            duplicates::find_duplicates,
            backup::export_library_zip,
            backup::import_library_zip,
            backup::import_music_folder,
            backup::read_settings_backup,
            backup::write_settings_backup,
            desktop::desktop_settings,
            desktop::set_desktop_settings,
            desktop::quit_app,
            desktop::monitor_hz,
            party::queue_list,
            party::queue_remove,
            party::party_chat_list,
            party::party_chat_send,
            party::party_wishes,
            party::party_wish_answer,
            party::party_react,
            remote::remote_info,
            remote::remote_set,
            remote::remote_push,
            remote::streamdeck_install,
            quiz::quiz_open,
            quiz::quiz_state,
            quiz::quiz_close,
            quiz::quiz_titles,
            songless::quiz_catalog,
            songless::quiz_preview,
            innertube::set_po_token,
            innertube::set_po_token_error,
            innertube::bg_fetch,
            sync::sync_start,
            sync::sync_stop,
            sync::sync_list_peers,
            sync::sync_send_playlists,
            sync::sync_create_invite,
            sync::sync_revoke_invite,
            sync::sync_pair_with_code,
            sync::sync_unpair,
            sync::sync_paired_senders,
            hotkeys::set_global_hotkeys,
            nowplaying::update_now_playing,
            nowplaying::clear_now_playing,
            nowplaying::android_update,
            discord::discord_update,
            discord::discord_clear,
            appicon::set_app_icon,
            appicon::set_app_icon_png,
            mini::mini_player_open,
            mini::mini_player_close,
            mini::mini_player_restore,
        ])
        .build(tauri::generate_context!())
        .expect("error while running tauri application")
        .run(|app_handle, event| {
            // cloudflared läuft als eigener Prozess - ohne expliziten Kill
            // würde der Tunnel das App-Ende überleben.
            if let tauri::RunEvent::Exit = event {
                if let Some(hub) = app_handle.try_state::<party::Hub>() {
                    hub.shutdown();
                }
            }
        });
}
