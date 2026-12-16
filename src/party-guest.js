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
  /* Die Musik des Gastgebers laeuft durch den Audio-Graphen der App
     (player.js), damit Musiklicht, Im-Takt-Leuchten und Spitzen auch beim
     Mithoeren reagieren. Dafuer muss der Stream per CORS geladen werden -
     sonst liefert Web Audio nur Stille. Ein aelterer Gastgeber ohne
     CORS-Freigabe: dann ein schlichtes Element ohne Graph (Musik ja,
     Licht nein). */
  let audio = null;
  let routed = false;
  let guestGain = null;
  function makeAudio(withGraph) {
    const a = new Audio();
    a.preload = "auto";
    routed = false;
    if (withGraph && typeof initAudioGraph === "function") {
      try {
        initAudioGraph();
        if (typeof audioCtx !== "undefined" && audioCtx && typeof beatAnalyser !== "undefined" && beatAnalyser) {
          a.crossOrigin = "anonymous";
          const src = audioCtx.createMediaElementSource(a);
          guestGain = audioCtx.createGain();
          src.connect(guestGain);
          guestGain.connect(audioCtx.destination);
          src.connect(beatAnalyser); // nur lauschend, wie beim eigenen Player
          routed = true;
        }
      } catch (_) { routed = false; }
    }
    // Eigener Titel zu Ende, der Gastgeber hat aber evtl. noch nicht gemeldet:
    // sofort nachfragen statt bis zu zwei Sekunden still zu sein.
    a.addEventListener("ended", () => { if (session && a === audio) refresh(); });
    // Licht/Takt-Schleife in player.js anwerfen.
    a.addEventListener("playing", () => {
      if (a !== audio || !session) return;
      if (typeof startSmoothProgress === "function") startSmoothProgress();
      sync();
    });
    a.addEventListener("error", () => {
      // CORS abgelehnt (aelterer Gastgeber): ohne Graph neu laden.
      if (a !== audio || !routed || !session || !currentUrl) return;
      if (pendingMeta) a.removeEventListener("loadedmetadata", pendingMeta);
      pendingMeta = null;
      audio.pause();
      if (guestGain) guestGain.disconnect();
      guestGain = null;
      audio = makeAudio(false);
      applyVolume();
      currentUrl = ""; // sync() laedt den aktuellen Titel neu
      sync();
    });
    return a;
  }
  audio = makeAudio(false);
  let state = null;
  let stateAt = 0;
  // Selbst gemerkt statt audio.src zu vergleichen: der Browser kann die
  // Adresse umformatieren, dann hielte er jeden Abgleich fuer einen neuen
  // Titel (oder umgekehrt).
  let currentUrl = "";
  let blocked = false; // Wiedergabe vom System blockiert -> Tippen noetig
  let lastEventAt = 0;
  let pendingMeta = null;

  function applyVolume() {
    const v = Number(ui.volume.value) / 100;
    // Im Graphen regelt ein eigener Gain (das Element bleibt auf voll),
    // sonst das Element selbst. Leiser Bereich fein einstellbar.
    if (routed && guestGain) {
      audio.volume = 1;
      guestGain.gain.value = v * v;
    } else {
      audio.volume = v * v;
    }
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

  function tryPlay() {
    const mine = session, element = audio;
    element.play().then(() => {
      if (session !== mine || audio !== element) return;
      blocked = false;
      ui.sync.classList.remove("needs-tap");
    }).catch((err) => {
      // Ohne Fingertipp blockiert (aeltere Android-WebView): einmal tippen
      // reicht, danach laeuft es wieder von selbst.
      if (session === mine && audio === element && err && err.name === "NotAllowedError") {
        blocked = true;
        ui.sync.classList.add("needs-tap");
        ui.syncText.textContent = tr("Tippen zum Weiterhören");
      }
    });
  }

  function sync() {
    if (!session || !state || !state.active) return;
    if (!state.stream_url) {
      if (currentUrl) clearTrack();
      ui.sync.classList.remove("is-live");
      ui.syncText.textContent = tr("Warte auf den ersten Titel …");
      return;
    }
    const url = session.base + state.stream_url;
    if (url !== currentUrl) {
      // Neuer Titel beim Gastgeber: laden und erst NACH dem Laden an die
      // richtige Stelle springen - davor wird currentTime oft verworfen.
      currentUrl = url;
      // Alten, noch wartenden Horcher wegnehmen (schnelles Weiterschalten
      // beim Gastgeber haette sonst mehrere gestapelt).
      if (pendingMeta) audio.removeEventListener("loadedmetadata", pendingMeta);
      pendingMeta = () => {
        pendingMeta = null;
        audio.currentTime = Math.min(expectedPos(), Math.max(0, (audio.duration || 1) - 0.5));
        if (state?.playing && audio.paused && !blocked) tryPlay();
      };
      audio.addEventListener("loadedmetadata", pendingMeta, { once: true });
      audio.src = url;
    } else if (audio.readyState >= 1 && Math.abs(audio.currentTime - expectedPos()) > 1.5 && expectedPos() < (audio.duration || Infinity)) {
      audio.currentTime = expectedPos();
    }
    // Eigener Titel schon zu Ende, der Gastgeber aber noch nicht: auf seinen
    // naechsten Titel warten. play() auf einem beendeten Element finge den
    // alten Song von vorne an.
    if (state.playing && audio.paused && !blocked && !audio.ended) tryPlay();
    if (!state.playing && !audio.paused) audio.pause();
    if (blocked) return;
    const synced = audio.readyState >= 2 && !audio.paused && Math.abs(audio.currentTime - expectedPos()) < 1.5;
    ui.sync.classList.toggle("is-live", state.playing && synced);
    ui.syncText.textContent = state.playing
      ? (synced ? tr("Synchron mit {name}", { name: session.host }) : tr("Verbinde …"))
      : tr("{name} hat pausiert", { name: session.host });
  }

  function applyState(s) {
    if (!s || typeof s.active !== "boolean") return;
    // Die HTTP-Antwort kann erst nach einem neueren SSE-Ereignis eintreffen.
    if (state && s.updated && state.updated && s.updated < state.updated) return;
    state = s;
    stateAt = Date.now();
    lastEventAt = Date.now();
    if (!s.active) {
      if (session) {
        toast(tr("Die Party von {name} ist vorbei.", { name: session.host }));
        leave(true);
      }
      return;
    }
    ui.title.textContent = s.title || "—";
    ui.artist.textContent = s.artist || "";
    if (s.cover) {
      if (ui.cover.getAttribute("src") !== s.cover) ui.cover.src = s.cover;
    } else if (ui.cover.getAttribute("src") !== "icon.svg") ui.cover.src = "icon.svg";
    sync();
  }

  function progressTick() {
    if (!session) return;
    const d = audio.duration;
    if (isFinite(d) && d > 0) ui.fill.style.transform = `scaleX(${Math.min(1, audio.currentTime / d)})`;
  }

  async function request(mine, path, body, timeout = 6000) {
    const controller = new AbortController();
    mine.requests.add(controller);
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const res = await fetch(mine.base + path, {
        signal: controller.signal,
        ...(body && { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
      });
      if (!res.ok) throw new Error(String(res.status));
      return await res.json();
    } finally {
      clearTimeout(timer);
      mine.requests.delete(controller);
    }
  }

  function connectEvents() {
    if (!session) return;
    if (session.events) session.events.close();
    const ev = new EventSource(session.base + "/api/events");
    session.events = ev;
    ev.addEventListener("party_sync", (e) => {
      if (session?.events !== ev) return;
      try { applyState(JSON.parse(e.data)); } catch (_) {}
    });
    ev.addEventListener("open", () => {
      if (session?.events !== ev) return;
      session.retry = 1000;
      refresh();
    });
    ev.addEventListener("error", () => {
      if (session?.events !== ev || ev.readyState !== EventSource.CLOSED) return;
      clearTimeout(session.reconnect);
      session.reconnect = setTimeout(connectEvents, session.retry);
      session.retry = Math.min((session.retry || 1000) * 2, 15000);
    });
  }

  async function refresh() {
    const mine = session;
    if (!mine || mine.refreshing || !mine.events) return;
    mine.refreshing = true;
    try {
      const snapshot = await request(mine, "/api/party/state");
      if (session === mine) applyState(snapshot);
    } catch (_) { /* Verbindung kommt ueber den Ereignisstrom zurueck */ }
    finally { mine.refreshing = false; }
  }

  function acceptJoin(mine, data) {
    if (mine !== session) return false;
    if (data?.kicked) {
      toast(tr("{name} hat dich aus der Party entfernt.", { name: mine.host }));
      leave(true);
      return false;
    }
    if (!data?.id || !data.ok) return false;
    mine.id = data.id;
    try { localStorage.setItem("partyGuestId", data.id); } catch (_) {}
    return true;
  }

  async function join(guestUrl, hostName, myName) {
    const localTest = window.__resonDevMock && window.__resonTestParty && location.origin === "http://localhost:1420"
      && guestUrl === "http://127.0.0.1:8799/guest";
    if (!localTest && !GUEST_URL_RE.test(guestUrl || "")) {
      toast(tr("Dieser Party-Link ist ungültig."));
      return;
    }
    if (session) leave(true);
    // Beim ersten Mithoeren (Klick = Nutzergeste) in den Audio-Graphen haengen.
    if (!routed) {
      audio = makeAudio(true);
      applyVolume();
    }
    if (typeof audioCtx !== "undefined" && audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    session = {
      base: guestUrl.replace(/\/guest$/, ""),
      host: hostName || tr("Freund"),
      id: localStorage.getItem("partyGuestId") || "",
      timers: [],
      requests: new Set(),
      retry: 1000,
    };
    // Eigene Musik anhalten - jetzt laeuft die des Gastgebers.
    if (typeof audioEl !== "undefined" && audioEl && !audioEl.paused) audioEl.pause();
    document.body.classList.add("party-guest");
    if (anchor) anchor.classList.remove("player-hidden");
    bar.classList.remove("hidden");
    ui.syncText.textContent = tr("Verbinde mit {name} …", { name: session.host });
    // Ein frischer Cloudflare-Link ist erst nach 10-30 s weltweit erreichbar.
    // Wer die Einladung sofort annimmt, bekam vorher "nicht erreichbar" und
    // flog raus. Jetzt: bis zu ~50 s geduldig weiter versuchen.
    const mine = session;
    const deadline = Date.now() + 50000;
    const register = (timeout) => request(mine, "/api/party/join", { name: myName || tr("Gast"), id: mine.id }, timeout);
    const waits = [0, 2000, 3000, 4000, 5000, 6000, 8000, 10000, 12000];
    let data = null;
    for (let i = 0; i < waits.length && !data; i++) {
      if (session !== mine) return;
      if (waits[i]) {
        ui.syncText.textContent = tr("Party startet noch … ({n})", { n: i + 1 });
        await new Promise((r) => setTimeout(r, Math.min(waits[i], Math.max(0, deadline - Date.now() - 1500))));
      }
      if (session !== mine) return; // inzwischen verlassen
      try {
        const remaining = deadline - Date.now();
        if (remaining <= 0) break;
        const result = await register(Math.min(remaining, 6000));
        if (result?.kicked || (result?.ok && result.id)) data = result;
      } catch (_) { data = null; }
    }
    if (session !== mine) return;
    if (!data) {
      toast(tr("Die Party von {name} ist nicht erreichbar.", { name: session.host }));
      leave(true);
      return;
    }
    if (!acceptJoin(mine, data)) return;
    connectEvents();
    refresh();
    session.timers.push(setInterval(() => {
      // Kein Ereignis seit 6 s (Verbindung haengt, z. B. Netzwechsel):
      // Zustand selbst holen, sonst bliebe der Empfaenger stehen.
      if (Date.now() - lastEventAt > 6000) refresh();
      else sync();
    }, 2000));
    session.timers.push(setInterval(progressTick, 1000));
    session.timers.push(setInterval(async () => {
      try {
        const r = await request(mine, "/api/party/heartbeat", { id: mine.id });
        if (session !== mine) return;
        if (r?.kicked) acceptJoin(mine, r);
        else if (r?.ok === false) acceptJoin(mine, await register());
      } catch (_) {}
    }, 20000));
  }

  function clearTrack() {
    currentUrl = "";
    blocked = false;
    if (pendingMeta) audio.removeEventListener("loadedmetadata", pendingMeta);
    pendingMeta = null;
    ui.sync.classList.remove("needs-tap", "is-live");
    ui.fill.style.transform = "scaleX(0)";
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  }

  function leave(silent) {
    if (!session) return;
    if (session.events) session.events.close();
    clearTimeout(session.reconnect);
    session.timers.forEach(clearInterval);
    session.requests.forEach((request) => request.abort());
    session = null;
    state = null;
    clearTrack();
    ui.cover.removeAttribute("src");
    ui.title.textContent = ui.artist.textContent = "";
    bar.classList.add("hidden");
    document.body.classList.remove("party-guest");
    if (anchor && (typeof nowPlayingMeta === "undefined" || !nowPlayingMeta)) anchor.classList.add("player-hidden");
    if (!silent) toast(tr("Party verlassen"));
  }

  ui.leave.addEventListener("click", () => leave());
  // Blockiert? Ein Tipp auf die Sync-Anzeige startet die Wiedergabe.
  ui.sync.addEventListener("click", () => { if (blocked) { blocked = false; tryPlay(); } });
  // Wer selbst etwas abspielt, verlaesst die Party (zwei Musiken gleichzeitig
  // waeren nie gewollt).
  // Beide Player-Elemente: beim Ueberblenden tauschen sie die Rollen.
  [typeof audioElA !== "undefined" ? audioElA : null, typeof audioElB !== "undefined" ? audioElB : null]
    .filter(Boolean)
    .forEach((el) => el.addEventListener("play", () => { if (session) leave(); }));
  document.addEventListener("visibilitychange", () => { if (!document.hidden && session) refresh(); });

  window.ResonPartyGuest = {
    join,
    leave,
    get track() { return state; },
    get position() { return audio.currentTime; },
    get duration() { return audio.duration; },
    get active() { return !!session; },
    // Fuer die Licht/Takt-Schleife in player.js: laeuft gerade Gast-Musik?
    get playing() { return !!(session && audio && !audio.paused && !audio.ended); },
  };
})();
