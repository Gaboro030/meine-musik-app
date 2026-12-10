/* ===== Freundes-Party in der App mithoeren =====
   Vorher oeffnete "Beitreten" die Gast-Webseite des Freundes im Browser.
   Jetzt bleibt alles in Reson: die App verbindet sich direkt mit dem
   Party-Server des Gastgebers (ueber dessen Internet-Link), spielt dessen
   Musik synchron in einem eigenen Audio-Element ab und zeigt unten statt
   der normalen Leiste eine Party-Leiste mit Sync-Anzeige und eigener
   Lautstaerke. Die eigene Wiedergabe pausiert solange.

   Gleiche Synchronisierung wie die Gast-Seite (src-tauri/guest.html):
   Ereignisstrom /api/events (party_sync), Position = gemeldete Position +
   seit Empfang vergangene Zeit, nachziehen ab 1,5 s Abweichung. */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const bar = $("partyGuestBar");
  if (!bar) return;
  const anchor = bar.closest(".player-bar-anchor");
  const ui = {
    cover: $("pgCover"), title: $("pgTitle"), artist: $("pgArtist"), sync: $("pgSync"),
    syncText: $("pgSyncText"), fill: $("pgFill"), volume: $("pgVolume"), leave: $("pgLeave"),
  };
  const tr = (s, v) => (window.t ? window.t(s, v) : s);
  const toast = (m) => { if (typeof showToast === "function") showToast(m); };
  const VOL_KEY = "partyGuestVolume";
  const GUEST_URL_RE = /^https:\/\/[a-z0-9-]+\.trycloudflare\.com\/guest$/;

  let session = null; // { base, host, id, events, timers }
  const audio = new Audio();
  audio.preload = "auto";
  let state = null;
  let stateAt = 0;

  function applyVolume() {
    const v = Number(ui.volume.value) / 100;
    audio.volume = v * v; // leiser Bereich fein einstellbar
    ui.volume.style.setProperty("--fill", `${Math.round(v * 100)}%`);
  }
  ui.volume.value = localStorage.getItem(VOL_KEY) || "80";
  applyVolume();
  ui.volume.addEventListener("input", () => {
    applyVolume();
    try { localStorage.setItem(VOL_KEY, ui.volume.value); } catch (_) {}
  });

  function expectedPos() {
    if (!state) return 0;
    const base = state.position || 0;
    return state.playing ? base + (Date.now() - stateAt) / 1000 : base;
  }

  function sync() {
    if (!session || !state || !state.active || !state.stream_url) return;
    const url = session.base + state.stream_url;
    if (audio.src !== url) {
      audio.src = url;
      audio.currentTime = expectedPos();
    } else if (Math.abs(audio.currentTime - expectedPos()) > 1.5) {
      audio.currentTime = expectedPos();
    }
    if (state.playing && audio.paused) audio.play().catch(() => {});
    if (!state.playing && !audio.paused) audio.pause();
    const synced = Math.abs(audio.currentTime - expectedPos()) < 1.5;
    ui.sync.classList.toggle("is-live", state.playing && synced);
    ui.syncText.textContent = state.playing
      ? tr("Synchron mit {name}", { name: session.host })
      : tr("{name} hat pausiert", { name: session.host });
  }

  function applyState(s) {
    state = s;
    stateAt = Date.now();
    if (!s || !s.active) {
      if (session) {
        toast(tr("Die Party von {name} ist vorbei.", { name: session.host }));
        leave();
      }
      return;
    }
    ui.title.textContent = s.title || "—";
    ui.artist.textContent = s.artist || "";
    if (s.cover) ui.cover.src = s.cover;
    sync();
  }

  function progressTick() {
    if (!session) return;
    const d = audio.duration;
    if (isFinite(d) && d > 0) ui.fill.style.transform = `scaleX(${Math.min(1, audio.currentTime / d)})`;
  }

  async function post(path, body) {
    const res = await fetch(session.base + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return res.json();
  }

  function connectEvents() {
    if (!session) return;
    if (session.events) session.events.close();
    const ev = new EventSource(session.base + "/api/events");
    session.events = ev;
    ev.addEventListener("party_sync", (e) => {
      try { applyState(JSON.parse(e.data)); } catch (_) {}
    });
    ev.addEventListener("open", () => {
      session.retry = 1000;
      refresh();
    });
    ev.addEventListener("error", () => {
      if (!session || ev.readyState !== EventSource.CLOSED) return;
      clearTimeout(session.reconnect);
      session.reconnect = setTimeout(connectEvents, session.retry);
      session.retry = Math.min((session.retry || 1000) * 2, 15000);
    });
  }

  async function refresh() {
    if (!session) return;
    try {
      const res = await fetch(session.base + "/api/party/state");
      applyState(await res.json());
    } catch (_) { /* Verbindung kommt ueber den Ereignisstrom zurueck */ }
  }

  async function join(guestUrl, hostName, myName) {
    if (!GUEST_URL_RE.test(guestUrl || "")) {
      toast(tr("Dieser Party-Link ist ungültig."));
      return;
    }
    if (session) leave(true);
    session = {
      base: guestUrl.replace(/\/guest$/, ""),
      host: hostName || tr("Freund"),
      id: localStorage.getItem("partyGuestId") || "",
      timers: [],
      retry: 1000,
    };
    // Eigene Musik anhalten - jetzt laeuft die des Gastgebers.
    if (typeof audioEl !== "undefined" && audioEl && !audioEl.paused) audioEl.pause();
    document.body.classList.add("party-guest");
    if (anchor) anchor.classList.remove("player-hidden");
    bar.classList.remove("hidden");
    ui.syncText.textContent = tr("Verbinde mit {name} …", { name: session.host });
    try {
      const data = await post("/api/party/join", { name: myName || tr("Gast"), id: session.id });
      if (data && data.id) {
        session.id = data.id;
        try { localStorage.setItem("partyGuestId", data.id); } catch (_) {}
      }
    } catch (_) {
      toast(tr("Die Party von {name} ist nicht erreichbar.", { name: session.host }));
      leave(true);
      return;
    }
    connectEvents();
    refresh();
    session.timers.push(setInterval(() => { if (!document.hidden) sync(); }, 2000));
    session.timers.push(setInterval(progressTick, 1000));
    session.timers.push(setInterval(async () => {
      try {
        const r = await post("/api/party/heartbeat", { id: session.id });
        if (r && r.ok === false) await post("/api/party/join", { name: myName || tr("Gast"), id: session.id });
      } catch (_) {}
    }, 20000));
  }

  function leave(silent) {
    if (!session) return;
    if (session.events) session.events.close();
    clearTimeout(session.reconnect);
    session.timers.forEach(clearInterval);
    session = null;
    state = null;
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    bar.classList.add("hidden");
    document.body.classList.remove("party-guest");
    if (anchor && (typeof nowPlayingMeta === "undefined" || !nowPlayingMeta)) anchor.classList.add("player-hidden");
    if (!silent) toast(tr("Party verlassen"));
  }

  ui.leave.addEventListener("click", () => leave());
  // Wer selbst etwas abspielt, verlaesst die Party (zwei Musiken gleichzeitig
  // waeren nie gewollt).
  // Beide Player-Elemente: beim Ueberblenden tauschen sie die Rollen.
  [typeof audioElA !== "undefined" ? audioElA : null, typeof audioElB !== "undefined" ? audioElB : null]
    .filter(Boolean)
    .forEach((el) => el.addEventListener("play", () => { if (session) leave(); }));
  document.addEventListener("visibilitychange", () => { if (!document.hidden && session) refresh(); });

  window.ResonPartyGuest = { join, leave, get active() { return !!session; } };
})();
