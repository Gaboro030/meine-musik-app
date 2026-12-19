/* ===== Mithoeren per Direktverbindung (WebRTC) =====
   Vorher lief Mithoeren ueber einen Cloudflare-Schnelltunnel. Wenn Cloudflare
   keine erreichbaren Adressen vergibt (Dezember 2026, cloudflared-Issue
   #1835), bekam der Freund einen toten Link. Jetzt verbinden sich die beiden
   Apps direkt:

   - Signalisierung: Angebot und Antwort gehen als verschluesselte Nachricht
     ueber das Freundes-Postfach (friends.js, ntfy.sh) - dieselbe Strecke wie
     Einladungen. Ein Fremder kann also nicht verbinden.
   - Ton: der Gastgeber zweigt sein Signal hinter Equalizer/Effekten, aber
     VOR der eigenen Lautstaerke ab (masterGain) und schickt es als Opus-
     Stereo an jeden Gast. Live - der Gast ist automatisch synchron.
   - Daten: ein Datenkanal pro Gast. Der Gastgeber schickt Titel, Cover,
     Position; der Gast schickt seine Anfragen (Beitreten, Herzschlag,
     Wuensche, Reaktionen, Chat), die der Gastgeber an seinen eigenen
     Party-Server weiterreicht - so gelten dieselben Regeln wie beim Tunnel
     (party.rs: nur Teilnehmer, Obergrenzen, Bremsen).

   Gast-Seite: party-guest.js (nutzt die Helfer hier). Direkt geht es fast
   immer; hinter manchen Mobilfunk-NATs nicht - dann faellt der Gast auf den
   Tunnel-Link zurueck, falls die Einladung einen hatte. */
(function () {
  "use strict";
  if (!("RTCPeerConnection" in window)) return;
  const tr = (s, v) => (window.t ? window.t(s, v) : s);

  const ICE = [
    { urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] },
    { urls: "stun:stun.cloudflare.com:3478" },
  ];
  const MAX_GUESTS = 8;
  const SIGNAL_MAX_AGE_MS = 90 * 1000;

  /* ---------- Helfer (auch fuer party-guest.js) ---------- */
  const b64 = (bytes) => {
    let s = "";
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(s);
  };
  const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  // ntfy.sh nimmt Nachrichten bis 4 KB; ein SDP ist roh 3-6 KB. Gepackt ~1,5 KB.
  async function packOnce(sdp) {
    if (!("CompressionStream" in window)) return "r:" + sdp;
    const stream = new Blob([sdp]).stream().pipeThrough(new CompressionStream("deflate-raw"));
    return "z:" + b64(new Uint8Array(await new Response(stream).arrayBuffer()));
  }
  // Viele Netzwerke (VPN, IPv6) = viele Kandidaten. Wird es zu gross, erst
  // lokale IPv6-, dann alle lokalen Kandidaten weglassen - fuers Internet
  // zaehlen die "srflx"-Kandidaten (oeffentliche Adresse ueber STUN).
  async function pack(sdp) {
    const lines = sdp.split("\r\n");
    const isHost = (l) => l.startsWith("a=candidate:") && / typ host/.test(l);
    const isV6 = (l) => / [0-9a-f]*:[0-9a-f:]+ \d+ typ /i.test(l);
    const variants = [
      sdp,
      lines.filter((l) => !(isHost(l) && isV6(l))).join("\r\n"),
      lines.filter((l) => !isHost(l)).join("\r\n"),
    ];
    let out = "";
    for (const v of variants) {
      out = await packOnce(v);
      if (out.length <= 2400) return out;
    }
    return out;
  }
  async function unpack(p) {
    const s = String(p || "");
    if (s.startsWith("r:")) return s.slice(2);
    if (!s.startsWith("z:")) throw new Error("SDP");
    const stream = new Blob([unb64(s.slice(2))]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new Response(stream).text();
  }
  // Musik statt Sprache: Stereo und hohe Bitrate fuer Opus.
  function tuneOpus(sdp) {
    const m = /a=rtpmap:(\d+) opus\/48000\/2/i.exec(sdp);
    if (!m) return sdp;
    const pt = m[1];
    const extra = "stereo=1;sprop-stereo=1;maxaveragebitrate=256000;useinbandfec=1";
    const re = new RegExp("a=fmtp:" + pt + " ([^\\r\\n]*)");
    if (re.test(sdp)) {
      return sdp.replace(re, (line, params) => {
        const kept = params.split(";").filter((p) => p && !/^(stereo|sprop-stereo|maxaveragebitrate|useinbandfec)=/.test(p.trim()));
        return "a=fmtp:" + pt + " " + kept.concat(extra).join(";");
      });
    }
    return sdp.replace(m[0], m[0] + "\r\na=fmtp:" + pt + " " + extra);
  }
  // Ohne "Trickle": eine Nachricht pro Richtung, mit allen Kandidaten.
  function iceDone(pc, ms = 4000) {
    if (pc.iceGatheringState === "complete") return Promise.resolve();
    return new Promise((resolve) => {
      const done = () => { clearTimeout(timer); pc.removeEventListener("icegatheringstatechange", check); resolve(); };
      const check = () => { if (pc.iceGatheringState === "complete") done(); };
      const timer = setTimeout(done, ms);
      pc.addEventListener("icegatheringstatechange", check);
    });
  }
  // Test-Haken (zwei Tabs ohne ntfy): window.__resonRtcSignal(friend, payload)
  function signal(friend, payload) {
    if (typeof window.__resonRtcSignal === "function") return window.__resonRtcSignal(friend, payload);
    if (!window.ResonFriends) throw new Error(tr("Freunde sind nicht verfügbar."));
    return window.ResonFriends.send(friend, payload);
  }

  /* ---------- Antworten fuer den Gast ---------- */
  const waiting = new Map(); // sid -> {resolve, reject, timer}
  function expect(sid, ms) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        waiting.delete(sid);
        reject(new Error("timeout"));
      }, ms);
      waiting.set(sid, { resolve, reject, timer });
    });
  }
  function settle(sid, fn) {
    const w = waiting.get(sid);
    if (!w) return;
    waiting.delete(sid);
    clearTimeout(w.timer);
    fn(w);
  }

  /* ---------- Gastgeber ---------- */
  const peers = new Map(); // sid -> {pc, dc, friend, coverSent}
  let dest = null;
  function hostStream() {
    if (typeof initAudioGraph === "function") initAudioGraph();
    if (typeof audioCtx === "undefined" || !audioCtx || typeof masterGain === "undefined" || !masterGain) return null;
    if (!dest) {
      dest = audioCtx.createMediaStreamDestination();
      masterGain.connect(dest);
    }
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    return dest.stream;
  }
  const hosting = () => typeof partyModeActive !== "undefined" && partyModeActive;

  let proxyBase = null;
  async function getProxyBase() {
    if (window.__resonRtcProxyBase) return window.__resonRtcProxyBase;
    if (proxyBase) return proxyBase;
    const info = await window.__TAURI__.core.invoke("party_info");
    const port = new URL(info.url).port || "8765";
    proxyBase = "http://127.0.0.1:" + port;
    return proxyBase;
  }
  // Nur, was ein Gast beim Tunnel auch duerfte.
  const ALLOWED = {
    GET: new Set(["/api/party/state", "/api/party/wish", "/api/library", "/api/party/chat"]),
    POST: new Set(["/api/party/join", "/api/party/heartbeat", "/api/party/wish", "/api/party/react", "/api/party/chat", "/api/party/skip-vote"]),
  };
  async function proxy(peer, req) {
    const method = req.method === "POST" ? "POST" : "GET";
    const path = String(req.path || "").split("?")[0];
    let status = 403, data = { error: "Nicht erlaubt." };
    if (ALLOWED[method].has(path)) {
      try {
        const res = await fetch((await getProxyBase()) + path, {
          method,
          ...(method === "POST" && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(req.body || {}) }),
        });
        status = res.status;
        data = await res.json().catch(() => ({}));
      } catch (err) {
        status = 502;
        data = { error: String(err.message || err) };
      }
    }
    sendTo(peer, { t: "res", id: req.id, status, data });
  }
  function sendTo(peer, obj) {
    if (peer.dc && peer.dc.readyState === "open") {
      try { peer.dc.send(JSON.stringify(obj)); } catch (_) { /* Kanal gerade zu */ }
    }
  }
  const broadcast = (obj) => peers.forEach((p) => sendTo(p, obj));

  // Cover verkleinert (Datenkanal-Nachrichten bleiben so klein).
  const thumbCache = new Map();
  function thumb(src) {
    if (!src) return Promise.resolve(null);
    if (thumbCache.has(src)) return thumbCache.get(src);
    const p = new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        try {
          const c = document.createElement("canvas");
          c.width = c.height = 240;
          const s = Math.min(img.naturalWidth, img.naturalHeight);
          c.getContext("2d").drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, 240, 240);
          resolve(c.toDataURL("image/jpeg", 0.82));
        } catch (_) { resolve(null); }
      };
      img.onerror = () => resolve(null);
      img.src = src;
    });
    if (thumbCache.size > 20) thumbCache.clear();
    thumbCache.set(src, p);
    return p;
  }

  async function stateFor(peer) {
    const meta = typeof nowPlayingMeta !== "undefined" ? nowPlayingMeta : null;
    const el = typeof audioEl !== "undefined" ? audioEl : null;
    const st = {
      t: "state",
      active: hosting(),
      title: meta?.title || "",
      artist: meta?.artist || "",
      playing: !!(el && !el.paused),
      position: el?.currentTime || 0,
      duration: (el && isFinite(el.duration) && el.duration) || meta?.duration || 0,
      updated: Date.now() / 1000,
      has_track: !!meta,
      // Schluessel fuer "neuer Titel?" (stage.js vergleicht stream_url)
      stream_url: meta ? "rtc:" + (meta.playlist || "") + "/" + (meta.file || meta.title || "") : null,
    };
    const coverKey = meta?.cover || "";
    if (peer.coverSent !== coverKey) {
      st.cover = await thumb(coverKey);
      peer.coverSent = coverKey;
    }
    return st;
  }
  async function pushState() {
    for (const peer of peers.values()) sendTo(peer, await stateFor(peer));
    if (!hosting() && peers.size) setTimeout(() => peers.forEach((_, sid) => drop(sid)), 1500);
  }
  setInterval(() => { if (peers.size) pushState(); }, 1000);
  if (typeof audioElA !== "undefined") {
    [audioElA, audioElB].forEach((el) => ["play", "pause", "seeked", "loadedmetadata"].forEach((ev) =>
      el.addEventListener(ev, () => { if (peers.size && el === audioEl) pushState(); })));
  }

  // Ereignisse des eigenen Party-Servers an die Direkt-Gaeste weiterreichen.
  let bus = null;
  function ensureBus() {
    if (bus || !("EventSource" in window)) return;
    bus = new EventSource("/api/events");
    for (const name of ["wishes", "wish_answer", "reaction", "chat_message", "skip_votes"]) {
      bus.addEventListener(name, (e) => {
        if (!peers.size) return;
        let data;
        try { data = JSON.parse(e.data); } catch (_) { return; }
        broadcast({ t: "ev", name, data });
      });
    }
  }

  function drop(sid) {
    const peer = peers.get(sid);
    if (!peer) return;
    peers.delete(sid);
    try { peer.dc && peer.dc.close(); } catch (_) {}
    try { peer.pc.close(); } catch (_) {}
  }

  async function onOffer(msg, friend) {
    const reject = (reason) => signal(friend, { type: "rtc-reject", sid: msg.sid, reason }).catch(() => {});
    if (!hosting()) return reject(tr("Die Party ist gerade nicht aktiv."));
    if (peers.size >= MAX_GUESTS && !peers.has(msg.sid)) return reject(tr("Die Party ist voll."));
    const stream = hostStream();
    if (!stream) return reject(tr("Der Gastgeber kann gerade keinen Ton senden."));
    drop(msg.sid);
    ensureBus();
    const pc = new RTCPeerConnection({ iceServers: ICE });
    const peer = { pc, dc: null, friend, coverSent: null };
    peers.set(msg.sid, peer);
    stream.getAudioTracks().forEach((t) => pc.addTrack(t, stream));
    pc.ondatachannel = (e) => {
      peer.dc = e.channel;
      peer.dc.onopen = async () => sendTo(peer, await stateFor(peer));
      peer.dc.onmessage = (ev) => {
        let req;
        try { req = JSON.parse(ev.data); } catch (_) { return; }
        if (req && req.t === "req") proxy(peer, req);
      };
      peer.dc.onclose = () => drop(msg.sid);
    };
    let lostTimer = 0;
    pc.onconnectionstatechange = () => {
      const s = pc.connectionState;
      clearTimeout(lostTimer);
      if (s === "failed" || s === "closed") drop(msg.sid);
      else if (s === "disconnected") lostTimer = setTimeout(() => drop(msg.sid), 20000);
    };
    // Kommt nie eine Verbindung zustande: aufraeumen und den Tunnel als
    // Notweg anfordern (friends.js) - fuer den naechsten Versuch des Gastes.
    setTimeout(() => {
      if (peers.get(msg.sid) !== peer || pc.connectionState === "connected") return;
      drop(msg.sid);
      document.dispatchEvent(new CustomEvent("party-rtc-failed"));
    }, 20000);
    try {
      await pc.setRemoteDescription({ type: "offer", sdp: await unpack(msg.sdp) });
      const answer = await pc.createAnswer();
      answer.sdp = tuneOpus(answer.sdp);
      await pc.setLocalDescription(answer);
      await iceDone(pc);
      await signal(friend, { type: "rtc-answer", sid: msg.sid, sdp: await pack(pc.localDescription.sdp) });
    } catch (err) {
      drop(msg.sid);
      reject(tr("Verbindung konnte nicht aufgebaut werden."));
    }
  }

  /* ---------- Eingang (friends.js ruft das fuer rtc-*-Nachrichten) ---------- */
  function onSignal(msg, friend) {
    if (!msg || typeof msg.sid !== "string" || msg.sid.length > 64) return;
    if (msg.ts && !(Date.now() - Number(msg.ts) < SIGNAL_MAX_AGE_MS)) return; // alte Nachricht aus dem Postfach
    if (msg.type === "rtc-offer") onOffer(msg, friend);
    else if (msg.type === "rtc-answer") settle(msg.sid, (w) => w.resolve(msg));
    else if (msg.type === "rtc-reject") settle(msg.sid, (w) => w.reject(new Error(String(msg.reason || tr("abgelehnt")).slice(0, 160))));
  }

  window.ResonPartyRtc = {
    ICE, pack, unpack, tuneOpus, iceDone, signal, expect, onSignal,
    get guests() { return peers.size; },
  };
})();
