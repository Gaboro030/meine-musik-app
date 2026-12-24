//! Musik-Quiz: der Raum, in dem Freunde mit dem Handy mitraten. Fragen,
//! Punkte und Ablauf macht die Oberflaeche (quiz.js); hier liegen nur die
//! Mitspieler und die Verteilung an ihre Handys. Ohne offenes Quiz gibt es
//! den Raum nicht.

use crate::remote::Notify;
use axum::{
    extract::State,
    http::StatusCode,
    response::sse::{Event, KeepAlive, Sse},
    response::{Html, IntoResponse, Response},
    routing::{get, post},
    Json, Router,
};
use futures_util::{Stream, StreamExt};
use serde_json::{json, Value};
use std::convert::Infallible;
use std::sync::{Arc, Mutex, OnceLock};
use tokio::sync::broadcast;

const QUIZ_HTML: &str = include_str!("../quiz.html");
const MAX_PLAYERS: usize = 30;

struct Player {
    /// Geheim, nur dieses Handy kennt es. Alle anderen sehen nur `n`.
    id: String,
    n: usize,
    name: String,
}

#[derive(Default)]
struct Room {
    open: bool,
    state: Value,
    /// Vorschlaege beim Tippen. Eigene Abfrage, weil die Liste gross ist und
    /// sich waehrend des Spiels kaum aendert.
    titles: Value,
    players: Vec<Player>,
}

pub struct QuizInner {
    room: Mutex<Room>,
    tx: broadcast::Sender<String>,
    notify: OnceLock<Notify>,
}

#[derive(Clone)]
pub struct Quiz(pub Arc<QuizInner>);

impl Quiz {
    pub fn new() -> Self {
        Quiz(Arc::new(QuizInner { room: Mutex::new(Room::default()), tx: broadcast::channel(32).0, notify: OnceLock::new() }))
    }

    pub fn set_notify(&self, f: Notify) {
        let _ = self.0.notify.set(f);
    }

    fn notify(&self, event: &str, payload: Value) {
        if let Some(f) = self.0.notify.get() {
            f(event, payload);
        }
    }

    fn set_open(&self, open: bool) {
        *self.0.room.lock().unwrap() = Room { open, state: json!({ "phase": if open { "lobby" } else { "closed" } }), ..Room::default() };
        let _ = self.0.tx.send(self.state());
    }

    fn state(&self) -> String {
        let room = self.0.room.lock().unwrap();
        if room.state.is_null() { json!({ "phase": "closed" }).to_string() } else { room.state.to_string() }
    }

    /// Neu dabei - oder dasselbe Handy nach einem Neuladen.
    fn join(&self, id: &str, name: &str) -> Result<(String, usize), &'static str> {
        let (id, n, name) = {
            let mut room = self.0.room.lock().unwrap();
            if !room.open {
                return Err("Gerade läuft kein Quiz.");
            }
            if let Some(p) = room.players.iter().find(|p| p.id == id) {
                return Ok((p.id.clone(), p.n));
            }
            let base: String = name.split_whitespace().collect::<Vec<_>>().join(" ").chars().filter(|c| !c.is_control()).take(16).collect();
            if base.is_empty() {
                return Err("Bitte gib einen Namen ein.");
            }
            if room.players.len() >= MAX_PLAYERS {
                return Err("Das Quiz ist voll.");
            }
            let taken = |x: &str| room.players.iter().any(|p| p.name.to_lowercase() == x.to_lowercase());
            let name = (1..).map(|i| if i == 1 { base.clone() } else { format!("{base} {i}") }).find(|x| !taken(x)).unwrap();
            let p = Player { id: uuid::Uuid::new_v4().simple().to_string(), n: room.players.len() + 1, name };
            let out = (p.id.clone(), p.n, p.name.clone());
            room.players.push(p);
            out
        };
        self.notify("quiz-join", json!({ "n": n, "name": name }));
        Ok((id, n))
    }

    /// `answer` ist entweder { choice } (vier Antworten) oder
    /// { stage, guess, by } (Songless; ohne guess = uebersprungen).
    fn answer(&self, id: &str, round: u64, answer: &Value) -> Result<(), &'static str> {
        let short = |k: &str| answer[k].as_str().map(|s| s.chars().take(120).collect::<String>());
        let mut out: (usize, Value) = {
            let room = self.0.room.lock().unwrap();
            let p = room.players.iter().find(|p| p.id == id).ok_or("Du bist nicht im Quiz.")?;
            let answer = if room.state["phase"] == "question" {
                answer["choice"].as_u64().filter(|c| *c < 4).map(|c| json!({ "choice": c }))
            } else if room.state["phase"] == "guess" && answer["stage"] == room.state["stage"] {
                Some(json!({ "stage": answer["stage"], "guess": short("guess"), "by": short("by") }))
            } else {
                None
            };
            let answer = answer.filter(|_| room.state["round"].as_u64() == Some(round)).ok_or("Zu spät.")?;
            (p.n, answer)
        };
        out.1["n"] = json!(out.0);
        out.1["round"] = json!(round);
        self.notify("quiz-answer", out.1);
        Ok(())
    }
}

#[tauri::command]
pub fn quiz_open(quiz: tauri::State<Quiz>, hub: tauri::State<crate::party::Hub>) -> Result<Value, String> {
    quiz.set_open(true);
    let url = format!("http://{}:{}/quiz", crate::party::lan_ip(), hub.port());
    Ok(json!({ "qr": crate::party::qr_data_uri(&url)?, "url": url }))
}

#[tauri::command]
pub fn quiz_state(quiz: tauri::State<Quiz>, state: Value) {
    quiz.0.room.lock().unwrap().state = state;
    let _ = quiz.0.tx.send(quiz.state());
}

#[tauri::command]
pub fn quiz_titles(quiz: tauri::State<Quiz>, titles: Value) {
    quiz.0.room.lock().unwrap().titles = titles;
}

#[tauri::command]
pub fn quiz_close(quiz: tauri::State<Quiz>) {
    quiz.set_open(false);
}

pub fn router(quiz: Quiz) -> Router {
    Router::new()
        .route("/quiz", get(|| async { Html(QUIZ_HTML) }))
        .route("/api/quiz/events", get(api_events))
        .route("/api/quiz/titles", get(api_titles))
        .route("/api/quiz/join", post(api_join))
        .route("/api/quiz/answer", post(api_answer))
        .with_state(quiz)
}

async fn api_events(State(quiz): State<Quiz>) -> Sse<impl Stream<Item = Result<Event, Infallible>>> {
    let rx = quiz.0.tx.subscribe();
    let first = quiz.state();
    let changes = tokio_stream::wrappers::BroadcastStream::new(rx).map(move |m| m.unwrap_or_else(|_| quiz.state()));
    let stream = futures_util::stream::once(std::future::ready(first)).chain(changes);
    Sse::new(stream.map(|d| Ok(Event::default().data(d))))
        .keep_alive(KeepAlive::new().interval(std::time::Duration::from_secs(15)))
}

fn fail(e: &str) -> Response {
    (StatusCode::CONFLICT, Json(json!({ "error": e }))).into_response()
}

async fn api_titles(State(quiz): State<Quiz>) -> Json<Value> {
    Json(quiz.0.room.lock().unwrap().titles.clone())
}

async fn api_join(State(quiz): State<Quiz>, Json(b): Json<Value>) -> Response {
    match quiz.join(b["id"].as_str().unwrap_or(""), b["name"].as_str().unwrap_or("")) {
        Ok((id, n)) => Json(json!({ "id": id, "n": n })).into_response(),
        Err(e) => fail(e),
    }
}

async fn api_answer(State(quiz): State<Quiz>, Json(b): Json<Value>) -> Response {
    match quiz.answer(b["id"].as_str().unwrap_or(""), b["round"].as_u64().unwrap_or(0), &b) {
        Ok(()) => Json(json!({ "ok": true })).into_response(),
        Err(e) => fail(e),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn raum_nur_solange_das_quiz_offen_ist() {
        let q = Quiz::new();
        assert!(q.join("", "Lea").is_err());
        q.set_open(true);
        let (id, n) = q.join("", "  Lea  ").unwrap();
        assert_eq!(n, 1);
        assert_eq!(q.join(&id, "egal").unwrap(), (id.clone(), 1), "Neuladen: selber Platz");
        assert_eq!(q.join("", "lea").unwrap().1, 2);
        assert_eq!(q.0.room.lock().unwrap().players[1].name, "lea 2");
        assert!(q.join("", " \n ").is_err());
        // Antworten nur in der laufenden Runde
        let c = |n: u64| json!({ "choice": n });
        assert!(q.answer(&id, 1, &c(0)).is_err());
        q.0.room.lock().unwrap().state = json!({ "phase": "question", "round": 1 });
        assert!(q.answer(&id, 1, &c(0)).is_ok());
        assert!(q.answer(&id, 2, &c(0)).is_err());
        assert!(q.answer(&id, 1, &c(4)).is_err());
        assert!(q.answer("fremd", 1, &c(0)).is_err());
        // Songless: nur zum gerade gespielten Schnipsel
        q.0.room.lock().unwrap().state = json!({ "phase": "guess", "round": 1, "stage": 2 });
        assert!(q.answer(&id, 1, &c(0)).is_err());
        assert!(q.answer(&id, 1, &json!({ "stage": 1, "guess": "Halo" })).is_err());
        assert!(q.answer(&id, 1, &json!({ "stage": 2, "guess": "Halo" })).is_ok());
        q.set_open(false);
        assert!(q.answer(&id, 1, &c(0)).is_err());
    }
}
