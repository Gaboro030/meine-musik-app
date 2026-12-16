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
    a.addEventListener("ended", () => { if (session) refresh(); });
    // Licht/Takt-Schleife in player.js anwerfen.
    a.addEventListener("playing", () => { if (typeof startSmoothProgress === "function") startSmoothProgress(); });
    a.addEventListener("error", () => {
      // CORS abgelehnt (aelterer Gastgeber): ohne Graph neu laden.
      if (a !== audio || !routed || !session || !currentUrl) return;
      audio.pause();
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
    audio.play().then(() => {
      if (blocked) {
        blocked = false;
        ui.sync.classList.remove("needs-tap");
      }
    }).catch((err) => {
      // Ohne Fingertipp blockiert (aeltere Android-WebView): einmal tippen
      // reicht, danach laeuft es wieder von selbst.
      if (err && err.name === "NotAllowedError") {
        blocked = true;
        ui.sync.classList.add("needs-tap");
        ui.syncText.textContent = tr("Tippen zum Weiterhören");
      }
    });
  }

  function sync() {
    if (!session || !state || !state.active || !state.stream_url) return;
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
        if (state && state.playing) tryPlay();
      };
      audio.addEventListener("loadedmetadata", pendingMeta, { once: true });
      audio.src = url;
      if (state.playing) tryPlay();
    } else if (audio.readyState >= 1 && Math.abs(audio.currentTime - expectedPos()) > 1.5 && expectedPos() < (audio.duration || Infinity)) {
      audio.currentTime = expectedPos();
    }
    // Eigener Titel schon zu Ende, der Gastgeber aber noch nicht: auf seinen
    // naechsten Titel warten. play() auf einem beendeten Element finge den
    // alten Song von vorne an.
    if (state.playing && audio.paused && !blocked && !audio.ended) tryPlay();
    if (!state.playing && !audio.paused) audio.pause();
    if (blocked) return;
    const synced = Math.abs(audio.currentTime - expectedPos()) < 1.5;
    ui.sync.classList.toggle("is-live", state.playing && synced);
    ui.syncText.textContent = state.playing
      ? tr("Synchron mit {name}", { name: session.host })
      : tr("{name} hat pausiert", { name: session.host });
  }

  function applyState(s) {
    state = s;
    stateAt = Date.now();
    lastEventAt = Date.now();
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
    const waits = [0, 2000, 3000, 4000, 5000, 6000, 8000, 10000, 12000];
    let data = null;
    for (let i = 0; i < waits.length && !data; i++) {
      if (waits[i]) {
        ui.syncText.textContent = tr("Party startet noch … ({n})", { n: i + 1 });
        await new Promise((r) => setTimeout(r, waits[i]));
      }
      if (session !== mine) return; // inzwischen verlassen
      try {
        data = await post("/api/party/join", { name: myName || tr("Gast"), id: session.id });
      } catch (_) { data = null; }
    }
    if (session !== mine) return;
    if (!data) {
      toast(tr("Die Party von {name} ist nicht erreichbar.", { name: session.host }));
      leave(true);
      return;
    }
    if (data.kicked) {
      toast(tr("{name} hat dich aus der Party entfernt.", { name: session.host }));
      leave(true);
      return;
    }
    if (data.id) {
      session.id = data.id;
      try { localStorage.setItem("partyGuestId", data.id); } catch (_) {}
    }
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
    currentUrl = "";
    blocked = false;
    if (pendingMeta) audio.removeEventListener("loadedmetadata", pendingMeta);
    pendingMeta = null;
    ui.sync.classList.remove("needs-tap");
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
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
    get active() { return !!session; },
    // Fuer die Licht/Takt-Schleife in player.js: laeuft gerade Gast-Musik?
    get playing() { return !!(session && audio && !audio.paused && !audio.ended); },
  };
})();
