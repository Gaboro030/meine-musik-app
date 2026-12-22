/* ===== Party mode (synced playback across devices) =====
   This device is always the *source* while party mode is on - it POSTs
   its own playback snapshot on an interval (and immediately after any
   play/pause/track-change), the server just relays it to every guest
   device over SSE. The host never listens for party_sync itself, so
   there's no feedback loop to worry about. */
/* Teilnehmerliste im Freunde-Popover: Gast-Seiten melden sich beim
   Party-Server an (join/heartbeat, party.rs) - jede Änderung kommt als
   "participants"-Event über den SSE/Event-Bus rein, initial einmal per
   Fetch. */
const qrParticipantsTitle = document.getElementById("qrParticipantsTitle");
const qrParticipantList = document.getElementById("qrParticipantList");

function renderParticipants(list) {
  if (!qrParticipantList) return;
  qrParticipantsTitle.classList.toggle("hidden", !list.length);
  qrParticipantList.innerHTML = "";
  list.forEach((p) => {
    const row = document.createElement("div");
    row.className = "qr-participant";
    const dot = document.createElement("span");
    dot.className = "qr-participant-dot";
    const name = document.createElement("span");
    name.className = "qr-participant-name";
    name.textContent = p.name || t("Gast");
    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "qr-participant-remove";
    removeBtn.innerHTML = icon("x");
    removeBtn.title = t("Aus der Party entfernen");
    removeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      fetch(`/api/party/participants/${encodeURIComponent(p.id)}`, { method: "DELETE" })
        .then((r) => r.json())
        .then((d) => renderParticipants(d.participants || []))
        .catch(() => {});
    });
    row.append(dot, name, removeBtn);
    qrParticipantList.appendChild(row);
  });
}

fetch("/api/party/participants")
  .then((r) => r.json())
  .then((d) => renderParticipants(d.participants || []))
  .catch(() => {});

/* Skip-Abstimmung: Gäste stimmen auf ihrer Seite ab (party.rs zählt und
   entscheidet die Mehrheit), der Host bekommt hier nur den Stand zum
   Anzeigen und - sobald die Schwelle erreicht ist - das Signal zum echten
   Skip. */
const partySkipStatus = document.getElementById("partySkipStatus");
function renderSkipVotes({ count, needed }) {
  if (!partySkipStatus) return;
  partySkipStatus.classList.toggle("hidden", !count);
  if (count) partySkipStatus.textContent = t("Skip-Wunsch: {count}/{needed}", { count, needed });
}

let partyModeActive = false;
let partyHeartbeatTimer = null;

// Party-Verlauf: welche Titel liefen waehrend dieser Session - rein
// clientseitig (der Host ist ohnehin die einzige Quelle von Trackwechseln),
// Grundlage fuer "Verlauf als Playlist speichern" weiter unten.
let partyHistory = [];
function trackPartyHistory() {
  if (!partyModeActive || !nowPlayingMeta || !nowPlayingMeta.file) return;
  const last = partyHistory[partyHistory.length - 1];
  if (last && last.playlist === nowPlayingMeta.playlist && last.file === nowPlayingMeta.file) return;
  partyHistory.push({
    playlist: nowPlayingMeta.playlist,
    file: nowPlayingMeta.file,
    title: nowPlayingMeta.title,
    artist: nowPlayingMeta.artist,
  });
}

let partyCoverSentFor = "";
let partyCoverSentAt = 0;
let hostEndedAt = 0;
[audioElA, audioElB].forEach((el) => el.addEventListener("ended", () => { if (el === audioEl) hostEndedAt = Date.now(); }));
function sendPartyHeartbeat() {
  if (!partyModeActive) return;
  trackPartyHistory();
  // Cover nur bei Aenderung mitschicken (party.rs behaelt es sonst) - und
  // zur Sicherheit alle 30 s erneut: ging der erste Versand verloren oder
  // kam das Cover erst spaeter dazu, haetten Gaeste sonst keins.
  const cover = nowPlayingMeta?.cover || null;
  const trackKey = `${nowPlayingMeta?.playlist || ""}::${nowPlayingMeta?.file || ""}::${cover ? cover.length : 0}`;
  const sendCover = trackKey !== partyCoverSentFor || Date.now() - partyCoverSentAt > 30000;
  if (sendCover) {
    partyCoverSentFor = trackKey;
    partyCoverSentAt = Date.now();
  }
  // Titelende: kurz noch als "laeuft" melden, bis der naechste Titel
  // startet. Bleibt es laenger beendet, ist die Wiedergabe wirklich aus.
  const justEnded = audioEl.ended && Date.now() - hostEndedAt < 5000;
  fetch("/api/party/state", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      active: true,
      playlist: nowPlayingMeta?.playlist || "",
      file: nowPlayingMeta?.file || "",
      title: nowPlayingMeta?.title || "",
      artist: nowPlayingMeta?.artist || "",
      ...(sendCover ? { cover } : {}),
      stream_url: nowPlayingMeta?.stream_url || "",
      position: audioEl.currentTime || 0,
      // Am Titelende ist das Element kurz "pausiert", bis der naechste Titel
      // geladen ist - das ist kein Anhalten, der Empfaenger soll weiterlaufen.
      playing: !audioEl.paused || justEnded,
    }),
  }).catch(() => {});
}

function setPartyMode(active) {
  partyModeActive = active;
  partyModeBtn.classList.toggle("active", active);
  partyModeBtn.textContent = active ? t("Party beenden") : t("Party starten");
  partyStatusText.textContent = active
    ? t("Aktiv – alle Geräte im WLAN hören jetzt synchron mit.")
    : t("Spielt auf allen Geräten im WLAN exakt denselben Song synchron ab.");
  partyChatSection.classList.toggle("hidden", !active);

  clearInterval(partyHeartbeatTimer);
  if (active) {
    partyHistory = [];
    partyCoverSentFor = ""; // neue Party: Cover beim ersten Takt mitschicken
    loadPartyChat();
    sendPartyHeartbeat();
    partyHeartbeatTimer = setInterval(sendPartyHeartbeat, 2000);
    showToast(t("Party-Modus gestartet"));
  } else {
    fetch("/api/party/state", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: false }),
    }).catch(() => {});
    showToast(t("Party-Modus beendet"));
  }
}

/* ===== Party-Chat ===== */
const partyChatSection = document.getElementById("partyChatSection");
const partyChatMessages = document.getElementById("partyChatMessages");
const partyChatInput = document.getElementById("partyChatInput");
const partyChatSendBtn = document.getElementById("partyChatSendBtn");
const partySaveHistoryBtn = document.getElementById("partySaveHistoryBtn");

function appendChatMessage(msg) {
  const row = document.createElement("div");
  row.className = "party-chat-msg";
  const name = document.createElement("span");
  name.className = "party-chat-msg-name";
  name.textContent = msg.name || t("Gast");
  const text = document.createElement("span");
  text.className = "party-chat-msg-text";
  text.textContent = msg.text || "";
  row.append(name, text);
  partyChatMessages.appendChild(row);
  partyChatMessages.scrollTop = partyChatMessages.scrollHeight;
}

async function loadPartyChat() {
  partyChatMessages.innerHTML = "";
  try {
    const res = await fetch("/api/party/chat");
    const data = await res.json();
    (data.messages || []).forEach(appendChatMessage);
  } catch (_) {}
}

async function sendPartyChatMessage() {
  const text = partyChatInput.value.trim();
  if (!text) return;
  partyChatInput.value = "";
  try {
    await fetch("/api/party/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
  } catch (_) {}
}
partyChatSendBtn.addEventListener("click", sendPartyChatMessage);
partyChatInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") sendPartyChatMessage();
});

/* ===== Party-Verlauf als Playlist speichern =====
   Kopiert jeden in dieser Session gespielten Track (add_track_to_playlist,
   dieselbe Kopier-Logik wie beim manuellen "Zu Playlist hinzufügen") in
   eine neue Playlist - die Originaldateien bleiben unangetastet. */
function savePartyHistoryAsPlaylist() {
  if (!partyHistory.length) {
    showToast(t("In dieser Party wurde noch nichts gespielt."));
    return;
  }
  const defaultName = t("Party vom {date}", { date: new Date().toLocaleDateString(getLanguage() === "en" ? "en-US" : "de-DE") });
  showRenameModal(defaultName, (name) => writePartyHistoryPlaylist(name), "Name der neuen Playlist:");
}

async function writePartyHistoryPlaylist(name) {
  const cleanName = (name || "").trim();
  if (!cleanName) return;

  const seen = new Set();
  const unique = partyHistory.filter((e) => {
    const key = `${e.playlist}::${e.file}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  let ok = 0;
  for (const entry of unique) {
    try {
      const res = await fetch("/api/playlists/add-track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target_playlist: cleanName,
          source_playlist: entry.playlist,
          filename: entry.file,
        }),
      });
      if (res.ok) ok++;
    } catch (_) {}
  }
  await refreshLibrary();
  showToast(t('{ok} von {total} Songs in „{name}" gespeichert', { ok, total: unique.length, name: cleanName }));
}
partySaveHistoryBtn.addEventListener("click", savePartyHistoryAsPlaylist);

partyModeBtn.addEventListener("click", () => setPartyMode(!partyModeActive));
// Track changes and pause/play should reach guests immediately, not just
// on the next 2s tick.
// Beide Player-Elemente: beim Ueberblenden tauschen sie die Rollen, vorher
// hoerte nur das erste mit. "playing" statt nur "play": erst dann laeuft der
// neue Titel wirklich, und der Empfaenger soll genau dann wechseln.
[audioElA, audioElB].forEach((el) => {
  ["play", "playing", "pause", "seeked", "loadedmetadata"].forEach((ev) =>
    el.addEventListener(ev, () => { if (el === audioEl) sendPartyHeartbeat(); })
  );
});

/* ===== Realtime bus: collaborative queue + remote hotkeys =====
   Single shared SSE connection - /guest also listens on the same
   endpoint for queue_update, so adding a song there shows up here (and
   vice versa) without polling. */
async function loadQueueOnce() {
  try {
    const res = await fetch("/api/queue");
    const data = await res.json();
    liveQueue = data.queue || [];
  } catch (_) {
    liveQueue = [];
  }
}

function handleRemoteCommand(action) {
  switch (action) {
    case "next":
      nextTrack();
      break;
    case "prev":
      prevTrack();
      break;
    case "toggle_play":
      togglePlayPause();
      break;
    case "toggle_like":
      toggleLike();
      break;
  }
}

if ("EventSource" in window) {
  const hostEvents = new EventSource("/api/events");
  hostEvents.addEventListener("queue_update", (e) => {
    try {
      liveQueue = JSON.parse(e.data).queue || [];
      renderQueuePanel();
    } catch (_) {
      // keep whatever we had
    }
  });
  hostEvents.addEventListener("participants", (e) => {
    try {
      renderParticipants(JSON.parse(e.data).participants || []);
    } catch (_) {}
  });
  hostEvents.addEventListener("remote_command", (e) => {
    try {
      handleRemoteCommand(JSON.parse(e.data).action);
    } catch (_) {
      // ignore malformed event
    }
  });
  hostEvents.addEventListener("skip_votes", (e) => {
    try {
      renderSkipVotes(JSON.parse(e.data));
    } catch (_) {}
  });
  // Mehrheit erreicht (party.rs zählt) - echter Skip auf dem Host. Kein
  // Toast/Bestätigung noetig, das war ja bereits der demokratische Wille
  // der Gaeste.
  hostEvents.addEventListener("skip_now", () => {
    if (partyModeActive) nextTrack();
  });
  hostEvents.addEventListener("chat_message", (e) => {
    try {
      appendChatMessage(JSON.parse(e.data));
    } catch (_) {}
  });
}

/* ===== Hotkeys =====
   Works whenever this browser tab is focused - a plain web page can never
   see keystrokes while unfocused/backgrounded (browser sandbox limit).
   True system-wide hotkeys (works even minimized) come from desktop.py's
   separate OS-level keyboard hook, which relays here as "remote_command"
   SSE events above - both paths end up calling the exact same functions,
   so behaviour is identical either way. Every combo is user-configurable
   (see HOTKEY_ACTIONS above) - this listener just looks up whichever
   action currently owns the pressed combo and runs it. */
document.addEventListener("keydown", (e) => {
  if (recordingActionId) return; // settings modal is capturing this keystroke instead
  // Don't hijack any combo while the user is typing in a text field.
  // `select` gehört mit dazu: ein aufgeklapptes Auswahlfeld (Sortierung,
  // Qualität, Design) wird mit den Pfeiltasten bedient - die landeten
  // vorher als Wiedergabe-Hotkey samt preventDefault, das Feld ließ sich
  // per Tastatur also gar nicht bedienen.
  const tag = (e.target.tagName || "").toLowerCase();
  if (tag === "input" || tag === "textarea" || tag === "select") return;
  if (e.target.isContentEditable) return;

  const action = HOTKEY_ACTIONS.find((a) => matchesHotkey(e, hotkeyBindings[a.id]));
  if (!action) return;
  e.preventDefault();
  action.fn();
});

