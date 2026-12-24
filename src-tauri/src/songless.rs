//! Songs fuer das Musik-Quiz, die nicht in der eigenen Bibliothek liegen:
//! Titel und 30-Sekunden-Hoerproben von Deezer (ohne Anmeldung). Laeuft ueber
//! Rust, weil Deezer keine CORS-Freigabe gibt. Es gehen nur die paar Abfragen
//! durch, die das Quiz braucht - kein offener Weg ins Netz.

use std::sync::OnceLock;
use std::time::Duration;

fn client() -> &'static reqwest::Client {
    static CLIENT: OnceLock<reqwest::Client> = OnceLock::new();
    CLIENT.get_or_init(|| reqwest::Client::builder().timeout(Duration::from_secs(12)).build().unwrap_or_default())
}

fn path_allowed(path: &str) -> bool {
    let number = |s: &str| !s.is_empty() && s.len() < 16 && s.bytes().all(|b| b.is_ascii_digit());
    match path.split('/').collect::<Vec<_>>()[..] {
        ["search", "artist"] => true,
        ["artist", id, "top"] | ["track", id] => number(id),
        _ => false,
    }
}

fn preview_allowed(url: &str) -> bool {
    url::Url::parse(url).is_ok_and(|u| u.scheme() == "https" && u.host_str().is_some_and(|h| h.ends_with(".dzcdn.net")))
}

#[tauri::command]
pub async fn quiz_catalog(path: String, q: Option<String>, limit: Option<u32>) -> Result<serde_json::Value, String> {
    if !path_allowed(&path) {
        return Err("Unbekannte Abfrage.".into());
    }
    let mut query = vec![("limit", limit.unwrap_or(25).min(100).to_string())];
    if let Some(q) = q {
        query.push(("q", q));
    }
    for attempt in 0..3 {
        let data: serde_json::Value = client()
            .get(format!("https://api.deezer.com/{path}"))
            .query(&query)
            .send()
            .await
            .map_err(|_| "Keine Verbindung zu Deezer.".to_string())?
            .json()
            .await
            .map_err(|e| e.to_string())?;
        // Deezer meldet Fehler mit Status 200. Code 4 = zu viele Anfragen.
        match data["error"]["code"].as_i64() {
            None => return Ok(data),
            Some(4) if attempt < 2 => tokio::time::sleep(Duration::from_millis(1500)).await,
            Some(_) => break,
        }
    }
    Err("Deezer antwortet gerade nicht.".into())
}

#[tauri::command]
pub async fn quiz_preview(url: String) -> Result<tauri::ipc::Response, String> {
    if !preview_allowed(&url) {
        return Err("Unbekannte Adresse.".into());
    }
    let r = client().get(url).send().await.and_then(|r| r.error_for_status()).map_err(|e| e.to_string())?;
    Ok(tauri::ipc::Response::new(r.bytes().await.map_err(|e| e.to_string())?.to_vec()))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn nur_die_abfragen_des_quiz() {
        for ok in ["search/artist", "artist/92/top", "track/676183"] {
            assert!(path_allowed(ok), "{ok}");
        }
        for no in ["", "user/1", "track/", "track/1/../x", "artist/9a/top", "search", "track/1?x=1"] {
            assert!(!path_allowed(no), "{no}");
        }
        assert!(preview_allowed("https://cdnt-preview.dzcdn.net/a.mp3?x=1"));
        assert!(!preview_allowed("http://cdnt-preview.dzcdn.net/a.mp3"));
        assert!(!preview_allowed("https://evil.net/.dzcdn.net"));
        assert!(!preview_allowed("https://dzcdn.net.evil.net/a.mp3"));
    }
}
