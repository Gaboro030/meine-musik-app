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
    const rtc = session && session.rtc;
    if (rtc && (rtc.gain || rtc.el)) {
      if (rtc.gain) rtc.gain.gain.value = v * v;
      else rtc.el.volume = v * v;
      ui.volume.style.setProperty("--fill", `${Math.round(v * 100)}%`);
      return;
    }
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

  // Direktverbindung: der Ton kommt live, kein Laden/Springen noetig.
  function rtcSync() {
    if (!state) return;
    if (!state.has_track) {
      ui.sync.classList.remove("is-live");
      ui.syncText.textContent = tr("Warte auf den ersten Titel …");
      return;
    }
    if (blocked) return;
    const r = session.rtc;
    const live = r.open && r.pc && r.pc.connectionState === "connected";
    ui.sync.classList.toggle("is-live", state.playing && live);
    ui.syncText.textContent = !live ? tr("Verbinde …")
      : state.playing ? tr("Direkt verbunden mit {name}", { name: session.host })
      : tr("{name} hat pausiert", { name: session.host });
  }

  function sync() {
    if (!session || !state || !state.active) return;
    if (session.rtc) { rtcSync(); return; }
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
    // Direktverbindung: das Cover kommt nur beim Titelwechsel mit.
    if (session && session.rtc && s.cover === undefined) s.cover = state ? state.cover : null;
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
    if (session.rtc) {
      const d = state && state.duration;
      if (d > 0) ui.fill.style.transform = `scaleX(${Math.min(1, expectedPos() / d)})`;
      return;
    }
    const d = audio.duration;
    if (isFinite(d) && d > 0) ui.fill.style.transform = `scaleX(${Math.min(1, audio.currentTime / d)})`;
  }

  async function request(mine, path, body, timeout = 6000) {
    if (mine.rtc) return rtcRequest(mine, path, body, timeout);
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

  // Weitere Ereignisse des Gastgebers (Wuensche, Reaktionen) fuer party-social.js.
  const extraEvents = new Map(); // name -> Set(fn)
  function connectEvents() {
    if (!session || session.rtc) return;
    if (session.events) session.events.close();
    const ev = new EventSource(session.base + "/api/events");
    session.events = ev;
    for (const [name, fns] of extraEvents) {
      ev.addEventListener(name, (e) => {
        if (session?.events !== ev) return;
        let data;
        try { data = JSON.parse(e.data); } catch (_) { return; }
        fns.forEach((fn) => { try { fn(data); } catch (_) {} });
      });
    }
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
    if (!mine || mine.rtc || mine.refreshing || !mine.events) return;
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

  /* ---------- Direktverbindung (WebRTC, siehe party-rtc.js) ---------- */
  function rtcRequest(mine, path, body, timeout) {
    const dc = mine.rtc.dc;
    if (!dc || dc.readyState !== "open") return Promise.reject(new Error(tr("Keine Verbindung.")));
    const id = ++mine.rtc.seq;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        mine.rtc.reqs.delete(id);
        reject(new Error("timeout"));
      }, timeout);
      mine.rtc.reqs.set(id, {
        timer,
        done: (m) => (m.status >= 200 && m.status < 300 ? resolve(m.data) : reject(new Error((m.data && m.data.error) || String(m.status)))),
      });
      dc.send(JSON.stringify({ t: "req", id, method: body ? "POST" : "GET", path, body }));
    });
  }

  function onRtcMessage(mine, raw) {
    if (session !== mine) return;
    let m;
    try { m = JSON.parse(raw); } catch (_) { return; }
    if (m.t === "state") {
      mine.rtc.lastStateAt = Date.now();
      lastEventAt = Date.now();
      const { t, ...st } = m;
      applyState(st);
    } else if (m.t === "res") {
      const p = mine.rtc.reqs.get(m.id);
      if (!p) return;
      mine.rtc.reqs.delete(m.id);
      clearTimeout(p.timer);
      p.done(m);
    } else if (m.t === "ev" && typeof m.name === "string") {
      const fns = extraEvents.get(m.name);
      if (fns) fns.forEach((fn) => { try { fn(m.data); } catch (_) {} });
    }
  }

  // Den Live-Ton durch den Audio-Graphen der App (Musiklicht, Takt).
  // Chrome spielt einen fremden Strom in Web Audio nur, wenn auch ein
  // Element ihn haelt - das bleibt stumm, hoerbar ist der Graph.
  function attachStream(mine, stream) {
    if (session !== mine) return;
    const r = mine.rtc;
    if (!r.el) r.el = new Audio();
    r.el.srcObject = stream;
    if (r.src) try { r.src.disconnect(); } catch (_) {}
    if (r.gain) try { r.gain.disconnect(); } catch (_) {}
    r.src = r.gain = null;
    try {
      if (typeof initAudioGraph === "function") initAudioGraph();
      if (typeof audioCtx !== "undefined" && audioCtx) {
        if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
        r.src = audioCtx.createMediaStreamSource(stream);
        r.gain = audioCtx.createGain();
        r.src.connect(r.gain);
        r.gain.connect(audioCtx.destination);
        if (typeof beatAnalyser !== "undefined" && beatAnalyser) r.src.connect(beatAnalyser);
      }
    } catch (_) { r.src = r.gain = null; }
    r.el.muted = !!r.gain;
    applyVolume();
    r.el.play().then(() => {
      if (typeof startSmoothProgress === "function") startSmoothProgress();
    }).catch(() => {
      if (r.gain || session !== mine) return;
      blocked = true;
      ui.sync.classList.add("needs-tap");
      ui.syncText.textContent = tr("Tippen zum Weiterhören");
    });
  }

  async function connectRtc(mine, friend) {
    const R = window.ResonPartyRtc;
    const pc = new RTCPeerConnection({ iceServers: R.ICE });
    mine.rtc.pc = pc;
    const dc = pc.createDataChannel("party");
    mine.rtc.dc = dc;
    pc.addTransceiver("audio", { direction: "recvonly" });
    pc.ontrack = (e) => attachStream(mine, (e.streams && e.streams[0]) || new MediaStream([e.track]));
    dc.onmessage = (e) => onRtcMessage(mine, e.data);
    pc.onconnectionstatechange = () => {
      if (session !== mine || !mine.rtc.open) return;
      if (pc.connectionState === "failed") {
        toast(tr("Verbindung zu {name} verloren.", { name: mine.host }));
        leave(true);
      } else sync();
    };
    dc.onclose = () => {
      if (session === mine && mine.rtc.open) {
        toast(tr("Die Party von {name} ist vorbei.", { name: mine.host }));
        leave(true);
      }
    };
    const offer = await pc.createOffer();
    offer.sdp = R.tuneOpus(offer.sdp);
    await pc.setLocalDescription(offer);
    await R.iceDone(pc);
    const sid = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");
    const answerP = R.expect(sid, 25000);
    await R.signal(friend, { type: "rtc-offer", sid, sdp: await R.pack(pc.localDescription.sdp) });
    if (session !== mine) throw new Error("left");
    ui.syncText.textContent = tr("Warte auf {name} …", { name: mine.host });
    let answer;
    try { answer = await answerP; }
    catch (err) {
      throw new Error(err.message === "timeout" ? tr("{name} antwortet nicht – läuft die Party noch?", { name: mine.host }) : err.message);
    }
    if (session !== mine) throw new Error("left");
    await pc.setRemoteDescription({ type: "answer", sdp: await R.unpack(answer.sdp) });
    await new Promise((resolve, reject) => {
      if (dc.readyState === "open") return resolve();
      const t = setTimeout(() => reject(new Error(tr("Keine direkte Verbindung möglich – das Netzwerk blockiert sie. Versuch es in einer Minute nochmal."))), 15000);
      dc.onopen = () => { clearTimeout(t); resolve(); };
    });
    mine.rtc.open = true;
  }

  async function joinRtc(friend, fallbackUrl, hostName, myName) {
    if (session) leave(true);
    session = {
      base: null,
      host: hostName || tr("Freund"),
      id: localStorage.getItem("partyGuestId") || "",
      timers: [],
      requests: new Set(),
      retry: 1000,
      rtc: { reqs: new Map(), seq: 0, lastStateAt: 0, open: false },
    };
    const mine = session;
    if (typeof audioEl !== "undefined" && audioEl && !audioEl.paused) audioEl.pause();
    document.body.classList.add("party-guest");
    if (anchor) anchor.classList.remove("player-hidden");
    bar.classList.remove("hidden");
    ui.syncText.textContent = tr("Verbinde mit {name} …", { name: mine.host });
    // Klick = Nutzergeste: jetzt den Audio-Kontext wecken.
    if (typeof initAudioGraph === "function") try { initAudioGraph(); } catch (_) {}
    if (typeof audioCtx !== "undefined" && audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    try {
      await connectRtc(mine, friend);
      const data = await request(mine, "/api/party/join", { name: myName || tr("Gast"), id: mine.id }, 8000).catch(() => null);
      if (session !== mine) return;
      if (!acceptJoin(mine, data)) {
        if (session === mine) throw new Error(tr("Die Party von {name} ist nicht erreichbar.", { name: mine.host }));
        return;
      }
    } catch (err) {
      if (session !== mine) return;
      leave(true);
      if (err.message === "left") return;
      if (fallbackUrl) {
        toast(tr("Direktverbindung klappt nicht – versuche den Party-Link …"));
        join(fallbackUrl, hostName, myName);
      } else {
        toast(err.message);
      }
      return;
    }
    sync();
    mine.timers.push(setInterval(() => {
      // Seit 6 s kein Stand vom Gastgeber: Verbindung haengt.
      if (Date.now() - mine.rtc.lastStateAt > 6000) {
        ui.sync.classList.remove("is-live");
        ui.syncText.textContent = tr("Verbinde …");
      }
    }, 2000));
    mine.timers.push(setInterval(progressTick, 1000));
    mine.timers.push(setInterval(async () => {
      try {
        const res = await request(mine, "/api/party/heartbeat", { id: mine.id });
        if (session !== mine) return;
        if (res?.kicked) acceptJoin(mine, res);
        else if (res?.ok === false) acceptJoin(mine, await request(mine, "/api/party/join", { name: myName || tr("Gast"), id: mine.id }));
      } catch (_) {}
    }, 20000));
  }

  async function join(target, hostName, myName) {
    // Aus friends.js kommt {friend, url}: erst direkt, der Tunnel-Link ist Notweg.
    if (target && typeof target === "object") {
      const url = GUEST_URL_RE.test(target.url || "") ? target.url : null;
      if (target.friend && window.ResonPartyRtc) return joinRtc(target.friend, url, hostName, myName);
      if (!url) {
        toast(tr("Dieser Party-Link ist ungültig."));
        return;
      }
      target = url;
    }
    const guestUrl = target;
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
    if (session.rtc) {
      const r = session.rtc;
      try { r.dc && r.dc.close(); } catch (_) {}
      try { r.pc && r.pc.close(); } catch (_) {}
      if (r.src) try { r.src.disconnect(); } catch (_) {}
      if (r.gain) try { r.gain.disconnect(); } catch (_) {}
      if (r.el) { r.el.pause(); r.el.srcObject = null; }
      r.reqs.forEach((p) => clearTimeout(p.timer));
      r.open = false;
    }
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
  ui.sync.addEventListener("click", () => {
    if (!blocked) return;
    blocked = false;
    if (session && session.rtc && session.rtc.el) session.rtc.el.play().catch(() => {});
    else tryPlay();
  });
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
    /* Fuer party-social.js. on() vor dem Beitreten registrieren - die
       Horcher haengen am Ereignisstrom, der beim Beitreten aufgebaut wird. */
    on(name, fn) {
      if (!extraEvents.has(name)) extraEvents.set(name, new Set());
      extraEvents.get(name).add(fn);
    },
    // POST (mit eigener Gast-id) bzw. GET beim Gastgeber. Wirft bei Fehler
    // ein Error mit der Meldung des Servers.
    async send(path, body) {
      const mine = session;
      if (!mine?.id) throw new Error(tr("Nicht in der Party."));
      if (mine.rtc) return request(mine, path, { ...body, id: mine.id });
      const res = await fetch(mine.base + path, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, id: mine.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || String(res.status));
      return data;
    },
    async get(path) {
      const mine = session;
      if (!mine) throw new Error(tr("Nicht in der Party."));
      return request(mine, path);
    },
    get id() { return session?.id || ""; },
    get host() { return session?.host || ""; },
    get track() { return state; },
    get position() { return session && session.rtc ? expectedPos() : audio.currentTime; },
    get duration() { return session && session.rtc ? (state && state.duration) || NaN : audio.duration; },
    get active() { return !!session; },
    // Fuer die Licht/Takt-Schleife in player.js: laeuft gerade Gast-Musik?
    get playing() {
      if (session && session.rtc) return !!(session.rtc.open && state && state.playing);
      return !!(session && audio && !audio.paused && !audio.ended);
    },
    get direct() { return !!(session && session.rtc); },
  };
})();
