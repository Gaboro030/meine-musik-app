/* ===== Freunde + Party-Einladungen (weltweit) =====
   Jede Installation hat ein eigenes "Postfach" und einen Freundescode. Wer
   den Code eines anderen einträgt, schickt ihm automatisch eine
   Freundschaftsanfrage; nimmt er an, kennen sich beide und können sich
   gegenseitig zu Partys einladen - egal, wo auf der Welt sie gerade sind.

   Wie die Nachrichten ankommen, ohne eigenen Server und ohne offene Ports:
   Das Postfach ist ein Thema auf ntfy.sh (kostenloser, offener
   Benachrichtigungsdienst, kein Konto). Jede Nachricht wird vorher mit
   AES-GCM (WebCrypto) für den Empfänger verschlüsselt - der Schlüssel steht
   nur im Freundescode. ntfy.sh sieht also nur Zufallsnamen und
   unlesbaren Text, nie Namen oder Party-Links.

   Die Musik selbst läuft NICHT über ntfy.sh: über das Postfach handeln die
   beiden Apps nur eine Direktverbindung aus (party-rtc.js, WebRTC), der Ton
   geht dann direkt vom Gastgeber zum Freund. Der Cloudflare-Tunnel
   (party.rs) ist nur noch Notweg, falls die Direktverbindung im Netz des
   Freundes nicht zustande kommt. Gastgeber kann nur die Desktop-App sein,
   mitmachen kann jeder. */
(function () {
  "use strict";
  if (window.__resonTestParty) return; // Die lokale Test-Party braucht kein ntfy-Postfach.
  if (!window.crypto || !crypto.subtle) return;

  const RELAY = "https://ntfy.sh";
  const ID_KEY = "friendsIdentity";
  const LIST_KEY = "friendsList";
  const PENDING_KEY = "friendsPending";
  const SEEN_KEY = "friendsLastMsgId";
  const CODE_PREFIX = "RESON:";
  // Ein Tunnel-Link lebt nur, solange der Gastgeber die App offen hat -
  // ältere Einladungen sind fast sicher tot und werden nicht mehr gezeigt.
  const INVITE_MAX_AGE_MS = 6 * 60 * 60 * 1000;
  const GUEST_URL_RE = /^https:\/\/[a-z0-9-]+\.trycloudflare\.com\/guest$/;
  const TOPIC_RE = /^[-_A-Za-z0-9]{8,64}$/;

  const tr = (text, vars) => (window.t ? window.t(text, vars) : text);
  // Knopf mit Icon + Text. Text kommt als Textknoten dazu, nie als HTML.
  const iconLabel = (btn, iconName, text) => {
    btn.innerHTML = window.icon ? window.icon(iconName) : "";
    btn.append(document.createTextNode(" " + text));
  };
  const toast = (msg) => {
    if (typeof showToast === "function") showToast(msg);
  };

  /* --- Speicher -------------------------------------------------------- */
  function load(key, fallback) {
    try {
      const v = JSON.parse(localStorage.getItem(key) || "null");
      return v == null ? fallback : v;
    } catch (_) {
      return fallback;
    }
  }
  function save(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) { /* Speicher voll - Freundesliste ist dann nur bis zum Neustart da */ }
  }

  /* --- base64url + Zufall ----------------------------------------------- */
  const b64u = (bytes) =>
    btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const unb64u = (s) =>
    Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) =>
      c.charCodeAt(0)
    );
  const random = (n) => crypto.getRandomValues(new Uint8Array(n));

  /* --- Eigene Identität --------------------------------------------------- */
  function identity() {
    let me = load(ID_KEY, null);
    if (!me || !TOPIC_RE.test(me.topic || "") || !me.key) {
      me = {
        // Kein "Ich": den Namen lesen die ANDEREN ("Ich lädt dich ein").
        name: `Reson-${100 + Math.floor(Math.random() * 900)}`,
        topic: "reson-" + b64u(random(18)),
        key: b64u(random(32)),
      };
      save(ID_KEY, me);
    }
    return me;
  }

  function myCode() {
    const me = identity();
    const json = JSON.stringify({ v: 1, n: me.name, t: me.topic, k: me.key });
    return CODE_PREFIX + b64u(new TextEncoder().encode(json));
  }

  /* Freundescode -> {name, topic, key} oder null. Alles prüfen: der Code
     kommt aus einem Chat, also von außen. */
  function parseCode(raw) {
    const s = String(raw || "").trim().replace(/\s+/g, "");
    if (!s.toUpperCase().startsWith(CODE_PREFIX)) return null;
    try {
      const d = JSON.parse(new TextDecoder().decode(unb64u(s.slice(CODE_PREFIX.length))));
      if (!d || !TOPIC_RE.test(d.t || "") || typeof d.k !== "string" || unb64u(d.k).length !== 32) return null;
      return { name: String(d.n || tr("Freund")).trim().slice(0, 40) || tr("Freund"), topic: d.t, key: d.k };
    } catch (_) {
      return null;
    }
  }

  /* --- Verschlüsselung ---------------------------------------------------- */
  const keyCache = new Map();
  function aesKey(keyB64) {
    if (!keyCache.has(keyB64)) {
      keyCache.set(keyB64, crypto.subtle.importKey("raw", unb64u(keyB64), "AES-GCM", false, ["encrypt", "decrypt"]));
    }
    return keyCache.get(keyB64);
  }
  async function encrypt(keyB64, obj) {
    const iv = random(12);
    const data = new TextEncoder().encode(JSON.stringify(obj));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aesKey(keyB64), data));
    return `${b64u(iv)}.${b64u(ct)}`;
  }
  async function decrypt(keyB64, text) {
    const [iv, ct] = String(text || "").split(".");
    if (!iv || !ct) throw new Error("kaputt");
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64u(iv) }, await aesKey(keyB64), unb64u(ct));
    return JSON.parse(new TextDecoder().decode(plain));
  }

  /* --- Senden --------------------------------------------------------------- */
  async function sendTo(friend, payload) {
    const me = identity();
    const body = await encrypt(friend.key, { ...payload, from: { name: me.name, code: myCode() }, ts: Date.now() });
    const res = await fetch(`${RELAY}/${friend.topic}`, { method: "POST", body });
    if (!res.ok) throw new Error(tr("Nachricht konnte nicht zugestellt werden."));
  }

  /* --- Freundesliste -------------------------------------------------------- */
  const friends = () => load(LIST_KEY, []);
  let upsertFriend = function (f) {
    const list = friends().filter((x) => x.topic !== f.topic);
    list.push({ name: f.name, topic: f.topic, key: f.key });
    list.sort((a, b) => a.name.localeCompare(b.name));
    save(LIST_KEY, list);
  };
  function removeFriend(topic) {
    save(LIST_KEY, friends().filter((f) => f.topic !== topic));
    render();
  }

  async function addFriendFromCode(raw) {
    const f = parseCode(raw);
    if (!f) {
      toast(tr("Das ist kein gültiger Freundescode."));
      return false;
    }
    if (f.topic === identity().topic) {
      toast(tr("Das ist dein eigener Code."));
      return false;
    }
    upsertFriend(f);
    render();
    try {
      await sendTo(f, { type: "friend-request" });
      toast(tr("{name} hinzugefügt – Anfrage ist unterwegs.", { name: f.name }));
    } catch (err) {
      toast(String(err.message || err));
    }
    return true;
  }

  /* --- Einladen (nur Desktop: braucht den Tunnel) --------------------------- */
  async function inviteFriend(friend, btn) {
    const core = window.__TAURI__ && window.__TAURI__.core;
    if (!core) return;
    btn.disabled = true;
    btn.innerHTML = window.icon ? window.icon("refresh", "ic-spin") : "…";
    try {
      // Party läuft noch nicht? Dann gleich starten - eine Einladung zu
      // einer Party, die es nicht gibt, wäre sinnlos.
      if (typeof partyModeActive !== "undefined" && !partyModeActive && typeof setPartyMode === "function") {
        setPartyMode(true);
      }
      // Mithoeren laeuft direkt (party-rtc.js). Den Tunnel-Link nur
      // mitschicken, wenn er schon steht (siehe party-rtc-failed unten).
      const info = await core.invoke("party_info").catch(() => null);
      const url = info && info.internet && GUEST_URL_RE.test(info.url || "") ? info.url : undefined;
      await sendTo(friend, { type: "invite", rtc: true, url });
      toast(tr("{name} ist eingeladen!", { name: friend.name }));
    } catch (err) {
      toast(String((err && err.message) || err));
    } finally {
      btn.disabled = false;
      iconLabel(btn, "users", tr("Zur Party einladen"));
    }
  }

  // Mithoeren bleibt in der App (party-guest.js) - kein Browser mehr.
  function joinParty(friend, url, hostName) {
    if (!window.ResonPartyGuest) return;
    // Direkt, wenn der Gastgeber es kann; sonst nur der Tunnel-Link.
    const known = friend && friends().find((f) => f.topic === friend.topic);
    window.ResonPartyGuest.join({ friend: known || null, url: url || null }, hostName, identity().name);
  }

  /* --- Eingehende Nachrichten --------------------------------------------- */
  const pending = () => load(PENDING_KEY, []);
  function addPending(req) {
    save(PENDING_KEY, pending().filter((p) => p.topic !== req.topic).concat(req));
  }
  function dropPending(topic) {
    save(PENDING_KEY, pending().filter((p) => p.topic !== topic));
  }

  async function acceptRequest(req) {
    upsertFriend(req);
    dropPending(req.topic);
    render();
    try {
      await sendTo(req, { type: "friend-accept" });
    } catch (_) { /* er sieht uns dann eben beim ersten Einladen */ }
    toast(tr("{name} ist jetzt dein Freund.", { name: req.name }));
  }

  async function handleMessage(text) {
    let msg;
    try {
      msg = await decrypt(identity().key, text);
    } catch (_) {
      return; // nicht für uns oder manipuliert - stillschweigend verwerfen
    }
    const sender = msg && msg.from && parseCode(msg.from.code);
    // Eigene Nachricht (z.B. von einer zweiten Installation mit kopiertem
    // Profil) - sonst stuende man als eigene Freundschaftsanfrage da.
    if (!sender || sender.topic === identity().topic) return;
    // Der Name in der Nachricht ist aktueller als der im (evtl. alten) Code.
    sender.name = String(msg.from.name || sender.name).trim().slice(0, 40) || sender.name;
    const known = friends().some((f) => f.topic === sender.topic);

    if (msg.type === "friend-request") {
      if (known) {
        upsertFriend(sender); // Namen auffrischen, keine erneute Nachfrage
        render();
        return;
      }
      addPending(sender);
      render();
      banner(tr("{name} möchte dich als Freund hinzufügen.", { name: sender.name }), [
        [tr("Annehmen"), () => acceptRequest(sender)],
        [tr("Ablehnen"), () => { dropPending(sender.topic); render(); }],
      ]);
    } else if (msg.type === "friend-accept") {
      upsertFriend(sender);
      dropPending(sender.topic);
      render();
      toast(tr("{name} hat deine Freundschaftsanfrage angenommen.", { name: sender.name }));
    } else if (typeof msg.type === "string" && msg.type.startsWith("shared-")) {
      // Gemeinsame Playlists (shared.js) - nur unter echten Freunden
      if (known && window.ResonShared) window.ResonShared.receive(msg, sender);
    } else if (typeof msg.type === "string" && msg.type.startsWith("rtc-")) {
      // Direktverbindung (party-rtc.js) - nur unter echten Freunden.
      const friend = known && friends().find((f) => f.topic === sender.topic);
      if (friend && window.ResonPartyRtc) window.ResonPartyRtc.onSignal(msg, friend);
    } else if (msg.type === "invite") {
      // Nur von echten Freunden. Direkt (rtc) oder auf einen echten Tunnel-
      // Gastlink - eine Einladung darf nie eine beliebige Adresse öffnen.
      const url = GUEST_URL_RE.test(msg.url || "") ? msg.url : null;
      if (!known || (!url && msg.rtc !== true)) return;
      if (!(Date.now() - Number(msg.ts) < INVITE_MAX_AGE_MS)) return;
      banner(tr("{name} lädt dich zur Party ein!", { name: sender.name }), [
        [tr("Beitreten"), () => joinParty(msg.rtc === true ? sender : null, url, sender.name)],
        [tr("Später"), () => {}],
      ]);
    }
  }

  // Fuer gemeinsame Playlists (shared.js)
  window.ResonFriends = {
    list: () => friends(),
    send: (friend, payload) => sendTo(friend, payload),
    me: () => ({ name: identity().name, topic: identity().topic }),
  };

  /* Postfach abonnieren. ntfy.sh hält Nachrichten 12 Stunden vor - wer die
     App erst später öffnet, bekommt Anfragen und Einladungen trotzdem.
     "since" ist die zuletzt verarbeitete Nachricht, damit nach einem
     Neustart nichts doppelt aufpoppt. Eigenes Neuverbinden statt dem von
     EventSource: das würde mit der ALTEN since-Angabe alles wiederholen. */
  let source = null;
  let retryDelay = 3000;
  function subscribe() {
    if (source) source.close();
    const since = localStorage.getItem(SEEN_KEY) || "12h";
    source = new EventSource(`${RELAY}/${identity().topic}/sse?since=${encodeURIComponent(since)}`);
    source.onopen = () => {
      retryDelay = 3000;
    };
    source.onmessage = (e) => {
      let d;
      try {
        d = JSON.parse(e.data);
      } catch (_) {
        return;
      }
      if (!d || d.event !== "message" || !d.id) return;
      try {
        localStorage.setItem(SEEN_KEY, d.id);
      } catch (_) { /* egal */ }
      handleMessage(d.message);
    };
    source.onerror = () => {
      source.close();
      source = null;
      setTimeout(subscribe, retryDelay);
      retryDelay = Math.min(retryDelay * 2, 60000);
    };
  }

  /* --- Hinweis-Leiste für Anfragen/Einladungen ---------------------------- */
  function banner(text, actions) {
    let stack = document.getElementById("friendBannerStack");
    if (!stack) {
      stack = document.createElement("div");
      stack.id = "friendBannerStack";
      stack.className = "friend-banner-stack";
      document.body.appendChild(stack);
    }
    const el = document.createElement("div");
    el.className = "friend-banner";
    const label = document.createElement("div");
    label.className = "friend-banner-text";
    label.textContent = text;
    const row = document.createElement("div");
    row.className = "friend-banner-actions";
    actions.forEach(([caption, fn], i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = i === 0 ? "friend-banner-btn primary" : "friend-banner-btn";
      b.textContent = caption;
      b.addEventListener("click", () => {
        el.remove();
        fn();
      });
      row.appendChild(b);
    });
    el.append(label, row);
    stack.appendChild(el);
  }

  /* --- Status: online / hoert gerade -----------------------------------
     Jede Installation veroeffentlicht verschluesselte Statusnachrichten auf
     ihrem eigenen Status-Thema (<topic>-s). Freunde kennen den Schluessel
     (er steht im Freundescode) und lesen mit - eine Nachricht reicht fuer
     alle Freunde.
     - Online-Status (Standard an): Lebenszeichen hoechstens alle 5 Minuten,
       nur solange Reson sichtbar ist oder Musik spielt. Beim Schliessen
       ein "offline". Wer 7 Minuten nichts sendet, gilt als offline.
     - "Zeigen, was ich hoere" (Standard aus): zusaetzlich Titel/Interpret,
       beim Songwechsel (hoechstens alle 30 s).
     So bleiben es wenige Nachrichten am Tag - ntfy.sh drosselt sonst. */
  const SHARE_KEY = "friendsShareActivity";
  const PRESENCE_KEY = "friendsShowOnline";
  const STATUS_KEY = "friendsStatus";
  const ACTIVE_MS = 12 * 60 * 1000;   // so lange gilt ein Song als "hoert gerade"
  const ONLINE_MS = 7 * 60 * 1000;    // so lange gilt jemand ohne Nachricht als online
  const HEARTBEAT_MS = 5 * 60 * 1000;
  const statusTopic = (topic) => `${topic}-s`;
  const shareOn = () => localStorage.getItem(SHARE_KEY) === "1";
  const presenceOn = () => localStorage.getItem(PRESENCE_KEY) !== "0";
  const statuses = () => load(STATUS_KEY, {});

  function isPlaying() {
    return typeof audioEl !== "undefined" && audioEl && !audioEl.paused;
  }

  let lastSig = "";
  let lastSentAt = 0;
  async function buildStatus(online) {
    const me = identity();
    const meta = typeof nowPlayingMeta !== "undefined" ? nowPlayingMeta : null;
    const song = online && shareOn() && isPlaying() && meta && meta.title;
    let party = null;
    if (online) {
      try {
        const info = window.__TAURI__ && typeof partyModeActive !== "undefined" && partyModeActive
          ? await window.__TAURI__.core.invoke("party_info") : null;
        if (info && info.internet && GUEST_URL_RE.test(info.url || "")) party = info.url;
      } catch (_) { /* kein Party-Link */ }
    }
    // Direkt mithoeren geht, sobald hier (Computer) eine Party laeuft.
    const rtc = !!(online && canHost() && window.ResonPartyRtc && typeof partyModeActive !== "undefined" && partyModeActive);
    return {
      type: "status",
      online,
      title: song ? String(meta.title).slice(0, 120) : "",
      artist: song ? String(meta.artist || "").slice(0, 120) : "",
      party,
      rtc,
      name: me.name,
      ts: Date.now(),
    };
  }
  async function sendStatus(payload, keepalive) {
    const me = identity();
    try {
      const body = await encrypt(me.key, payload);
      await fetch(`${RELAY}/${statusTopic(me.topic)}`, { method: "POST", body, keepalive: !!keepalive });
    } catch (_) { /* offline - naechster Anlauf versucht es wieder */ }
  }

  async function publishStatus(force) {
    if (!presenceOn() && !shareOn()) return;
    if (!friends().length) return; // niemand liest mit
    // Offene Party ("jederzeit beitreten"): auch im Infobereich ohne Musik
    // weiter melden, sonst verschwaende der Gastgeber nach 7 Minuten.
    const active = !document.hidden || isPlaying() || (typeof openOn === "function" && openOn());
    if (!active && !force) return;
    const payload = await buildStatus(true);
    const sig = `${payload.title}::${payload.artist}::${payload.party || ""}::${payload.rtc}::${payload.name}`;
    const now = Date.now();
    const changed = sig !== lastSig;
    if (!force) {
      if (changed && now - lastSentAt < 30 * 1000) return;
      if (!changed && now - lastSentAt < HEARTBEAT_MS) return;
    }
    lastSig = sig;
    lastSentAt = now;
    await sendStatus(payload);
  }
  setInterval(() => publishStatus(false), 20000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) publishStatus(false); });
  setTimeout(() => publishStatus(true), 4000); // beim Start: "bin da"
  // Beim Schliessen Bescheid geben (best effort - kann der Browser abbrechen).
  window.addEventListener("pagehide", () => {
    if (!presenceOn() || !friends().length) return;
    const me = identity();
    encrypt(me.key, { type: "status", online: false, title: "", artist: "", party: null, name: me.name, ts: Date.now() })
      .then((body) => fetch(`${RELAY}/${statusTopic(me.topic)}`, { method: "POST", body, keepalive: true }))
      .catch(() => {});
  });

  /* Was weiss ich ueber einen Freund? "listening" | "online" | "offline" */
  function friendState(topic) {
    const s = statuses()[topic];
    if (!s) return { kind: "offline", s: null };
    const age = Date.now() - s.ts;
    // Nachrichten aus 0.5.0 kennen "online" noch nicht: ein geteilter Song
    // heisst dort ebenfalls "ist da".
    const online = s.online !== false && age < ONLINE_MS;
    if (online && s.title && age < ACTIVE_MS) return { kind: "listening", s };
    if (online) return { kind: "online", s };
    return { kind: "offline", s };
  }

  let statusSource = null;
  function subscribeStatuses() {
    if (statusSource) statusSource.close();
    statusSource = null;
    const list = friends();
    if (!list.length) return;
    const byTopic = new Map(list.map((f) => [statusTopic(f.topic), f]));
    statusSource = new EventSource(`${RELAY}/${[...byTopic.keys()].join(",")}/sse?since=20m`);
    statusSource.onmessage = async (e) => {
      let d;
      try { d = JSON.parse(e.data); } catch (_) { return; }
      if (!d || d.event !== "message") return;
      const f = byTopic.get(d.topic);
      if (!f) return;
      let msg;
      try { msg = await decrypt(f.key, d.message); } catch (_) { return; }
      if (!msg || msg.type !== "status") return;
      const ts = Number(msg.ts) || 0;
      const all = statuses();
      if (all[f.topic] && all[f.topic].ts >= ts) return;
      all[f.topic] = {
        title: String(msg.title || "").slice(0, 120),
        artist: String(msg.artist || "").slice(0, 120),
        party: GUEST_URL_RE.test(msg.party || "") ? msg.party : null,
        rtc: msg.rtc === true,
        online: msg.online !== false,
        ts,
      };
      save(STATUS_KEY, all);
      renderList();
    };
    statusSource.onerror = () => {
      if (statusSource) statusSource.close();
      statusSource = null;
      setTimeout(subscribeStatuses, 30000);
    };
  }

  /* --- Seite "Freunde" ---------------------------------------------------- */
  const profileCard = document.getElementById("friendsProfileCard");
  const addCard = document.getElementById("friendsAddCard");
  const listCard = document.getElementById("friendsListCard");
  const navBadge = document.getElementById("friendsNavBadge");
  if (!profileCard || !addCard || !listCard) return;

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function avatar(name) {
    const a = el("span", "friend-avatar");
    const initials = String(name || "?").trim().split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
    a.textContent = initials || "?";
    // Feste Farbe je Name - erkennbar, ohne Bilder hochzuladen.
    let h = 0;
    for (const c of String(name)) h = (h * 31 + c.charCodeAt(0)) % 360;
    a.style.setProperty("--avatar-h", String(h));
    a.setAttribute("aria-hidden", "true");
    return a;
  }
  function ago(ts) {
    const min = Math.round((Date.now() - ts) / 60000);
    if (min < 1) return tr("gerade eben");
    if (min < 60) return tr("vor {n} Min.", { n: min });
    const h = Math.round(min / 60);
    if (h < 24) return tr("vor {n} Std.", { n: h });
    return tr("vor {n} Tagen", { n: Math.round(h / 24) });
  }
  function title(id, text) {
    const h = el("h2", "friends-card-title", text);
    h.id = id;
    return h;
  }
  function toggle(on, label) {
    const b = el("button", "toggle-switch" + (on ? " active" : ""));
    b.type = "button";
    b.setAttribute("role", "switch");
    b.setAttribute("aria-checked", String(on));
    b.setAttribute("aria-label", label);
    return b;
  }

  function renderProfile() {
    profileCard.textContent = "";
    const me = identity();
    profileCard.append(title("friendsProfileTitle", tr("Dein Profil")));

    const head = el("div", "friends-profile-head");
    head.appendChild(avatar(me.name));
    const nameWrap = el("label", "friends-name-wrap");
    nameWrap.appendChild(el("span", "friends-field-label", tr("Dein Name")));
    const nameInput = el("input", "friends-input");
    nameInput.type = "text";
    nameInput.maxLength = 40;
    nameInput.value = me.name;
    nameInput.autocomplete = "nickname";
    nameInput.addEventListener("change", () => {
      const v = nameInput.value.trim().slice(0, 40);
      if (!v) { nameInput.value = identity().name; return; }
      save(ID_KEY, { ...identity(), name: v });
      renderProfile();
      publishStatus(true);
    });
    nameWrap.appendChild(nameInput);
    head.appendChild(nameWrap);
    profileCard.appendChild(head);

    const codeBox = el("div", "friends-code");
    const code = myCode();
    const codeText = el("code", "friends-code-text", code.slice(0, 18) + "…" + code.slice(-6));
    codeText.title = tr("Dein Freundescode");
    codeBox.appendChild(codeText);
    const copyBtn = el("button", "btn-primary friends-copy-btn");
    copyBtn.type = "button";
    iconLabel(copyBtn, "copy", tr("Code kopieren"));
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(code);
        iconLabel(copyBtn, "checkmark", tr("Kopiert"));
        setTimeout(() => iconLabel(copyBtn, "copy", tr("Code kopieren")), 1600);
      } catch (_) { toast(tr("Kopieren nicht möglich.")); }
    });
    codeBox.appendChild(copyBtn);
    const shareBtn = el("button", "btn-secondary friends-copy-btn");
    shareBtn.type = "button";
    iconLabel(shareBtn, "share", tr("Einladung kopieren"));
    shareBtn.title = tr("Kopiert eine fertige Nachricht mit deinem Code zum Weiterschicken");
    shareBtn.addEventListener("click", async () => {
      const text = tr("Lass uns zusammen Musik hören! Öffne Reson, geh auf „Freunde“ und füge meinen Code ein: {code}", { code });
      try {
        await navigator.clipboard.writeText(text);
        toast(tr("Einladung kopiert – füg sie in einen Chat ein."));
      } catch (_) { toast(tr("Kopieren nicht möglich.")); }
    });
    codeBox.appendChild(shareBtn);
    profileCard.appendChild(codeBox);

    const settingRow = (label, desc, isOn, onToggle) => {
      const row = el("div", "friends-setting");
      const txt = el("div");
      txt.appendChild(el("div", "settings-row-label", label));
      txt.appendChild(el("div", "settings-row-desc", desc));
      const sw = toggle(isOn(), label);
      sw.addEventListener("click", () => {
        const on = !isOn();
        onToggle(on);
        sw.classList.toggle("active", on);
        sw.setAttribute("aria-checked", String(on));
      });
      row.append(txt, sw);
      return row;
    };
    if (canHost()) {
      profileCard.appendChild(settingRow(
        tr("Freunde dürfen jederzeit beitreten"),
        tr("Deine Party bleibt offen, solange Reson läuft. Freunde tippen auf „Mithören“ und hören sofort mit, ohne Einladung."),
        openOn,
        (on) => {
          localStorage.setItem(OPEN_KEY, on ? "1" : "0");
          applyOpenParty(on);
        }
      ));
    }
    profileCard.appendChild(settingRow(
      tr("Online-Status zeigen"),
      tr("Freunde sehen, ob du gerade Reson offen hast."),
      presenceOn,
      (on) => {
        localStorage.setItem(PRESENCE_KEY, on ? "1" : "0");
        if (on) publishStatus(true);
        else {
          const me = identity();
          sendStatus({ type: "status", online: false, title: "", artist: "", party: null, name: me.name, ts: Date.now() });
        }
      }
    ));
    profileCard.appendChild(settingRow(
      tr("Zeigen, was ich höre"),
      tr("Deine Freunde sehen Titel und Interpret deines aktuellen Songs. Nichts anderes wird geteilt."),
      shareOn,
      (on) => {
        localStorage.setItem(SHARE_KEY, on ? "1" : "0");
        publishStatus(true);
      }
    ));
  }

  function renderAdd() {
    addCard.textContent = "";
    addCard.append(title("friendsAddTitle", tr("Freund hinzufügen")));
    addCard.appendChild(el("p", "friends-card-desc", tr("Füge den Code ein, den dir dein Freund geschickt hat. Dann geht eine Anfrage raus.")));
    const form = el("form", "friends-add-form");
    const input = el("input", "friends-input");
    input.type = "text";
    input.placeholder = "RESON:…";
    input.spellcheck = false;
    input.setAttribute("aria-label", tr("Freundescode"));
    const btn = el("button", "btn-primary");
    btn.type = "submit";
    iconLabel(btn, "plus", tr("Hinzufügen"));
    const err = el("p", "friends-error hidden");
    err.setAttribute("role", "alert");
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const v = input.value.trim();
      if (!v) { err.textContent = tr("Füge zuerst einen Code ein."); err.classList.remove("hidden"); return; }
      const parsed = parseCode(v);
      if (!parsed) { err.textContent = tr("Das ist kein gültiger Freundescode."); err.classList.remove("hidden"); return; }
      err.classList.add("hidden");
      btn.disabled = true;
      if (await addFriendFromCode(v)) input.value = "";
      btn.disabled = false;
    });
    input.addEventListener("input", () => err.classList.add("hidden"));
    form.append(input, btn);
    addCard.append(form, err);

    const reqs = pending();
    if (navBadge) {
      navBadge.textContent = String(reqs.length);
      navBadge.classList.toggle("hidden", !reqs.length);
    }
    if (reqs.length) {
      addCard.appendChild(el("h3", "friends-sub", tr("Anfragen ({n})", { n: reqs.length })));
      reqs.forEach((r) => {
        const row = el("div", "friend-row");
        row.appendChild(avatar(r.name));
        const info = el("div", "friend-info");
        info.appendChild(el("div", "friend-name", r.name));
        info.appendChild(el("div", "friend-meta", tr("möchte dein Freund sein")));
        row.appendChild(info);
        const ok = el("button", "btn-primary friend-action");
        ok.type = "button";
        iconLabel(ok, "checkmark", tr("Annehmen"));
        ok.addEventListener("click", () => acceptRequest(r));
        const no = el("button", "icon-btn friend-remove");
        no.type = "button";
        no.innerHTML = window.icon ? window.icon("x") : "x";
        no.title = tr("Ablehnen");
        no.setAttribute("aria-label", tr("Ablehnen"));
        no.addEventListener("click", () => { dropPending(r.topic); render(); });
        row.append(ok, no);
        addCard.appendChild(row);
      });
    }
  }

  function friendRow(f) {
    const { kind, s: st } = friendState(f.topic);
    const row = el("div", `friend-row is-${kind}`);
    const av = avatar(f.name);
    av.appendChild(el("span", "friend-presence"));
    row.appendChild(av);
    const info = el("div", "friend-info");
    info.appendChild(el("div", "friend-name", f.name));
    const meta = el("div", "friend-meta");
    if (kind === "listening") {
      meta.appendChild(el("span", "friend-live-dot"));
      const song = `${st.title}${st.artist ? " – " + st.artist : ""}`;
      meta.appendChild(document.createTextNode(song));
      meta.title = song;
    } else if (kind === "online") {
      meta.textContent = st && (st.party || st.rtc) ? tr("Online · Party läuft") : tr("Online");
    } else {
      meta.textContent = st ? tr("Zuletzt online {when}", { when: ago(st.ts) }) : tr("Offline");
    }
    info.appendChild(meta);
    row.appendChild(info);

    if (st && (st.party || st.rtc) && kind !== "offline") {
      const join = el("button", "btn-primary friend-action");
      join.type = "button";
      iconLabel(join, "headphones", tr("Mithören"));
      join.addEventListener("click", () => joinParty(st.rtc ? f : null, st.party, f.name));
      row.appendChild(join);
    }
    const isDesktop = !!(window.__TAURI__ && !document.documentElement.classList.contains("os-android"));
    if (isDesktop) {
      const inv = el("button", "btn-secondary friend-action");
      inv.type = "button";
      iconLabel(inv, "users", tr("Einladen"));
      inv.title = tr("Zur Party einladen");
      inv.addEventListener("click", () => inviteFriend(f, inv));
      row.appendChild(inv);
    }
    const del = el("button", "icon-btn friend-remove");
    del.type = "button";
    del.innerHTML = window.icon ? window.icon("x") : "x";
    del.title = tr("Freund entfernen");
    del.setAttribute("aria-label", tr("{name} entfernen", { name: f.name }));
    del.addEventListener("click", () => {
      if (del.dataset.armed) { removeFriend(f.topic); subscribeStatuses(); return; }
      // Zweiter Klick bestaetigt - kein Versehen per Einzelklick.
      del.dataset.armed = "1";
      del.classList.add("armed");
      del.title = tr("Nochmal klicken zum Entfernen");
      setTimeout(() => { delete del.dataset.armed; del.classList.remove("armed"); del.title = tr("Freund entfernen"); }, 2500);
    });
    row.appendChild(del);
    return row;
  }

  function renderList() {
    listCard.textContent = "";
    const all = friends();
    const rank = { listening: 0, online: 1, offline: 2 };
    const withState = all.map((f) => ({ f, ...friendState(f.topic) }));
    const onlineCount = withState.filter((x) => x.kind !== "offline").length;
    updateNavPresence(onlineCount);

    const head = el("div", "friends-list-head");
    head.append(title("friendsListTitle", tr("Deine Freunde")));
    if (all.length) head.appendChild(el("span", "friends-count", tr("{on} von {n} online", { on: onlineCount, n: all.length })));
    listCard.appendChild(head);

    if (!all.length) {
      const empty = el("div", "friends-empty");
      empty.appendChild(el("p", "friends-empty-title", tr("Noch niemand hier")));
      empty.appendChild(el("p", "friends-card-desc", tr("Kopiere deinen Code oben und schick ihn einem Freund. Sobald der Code eingefügt ist, erscheint dein Freund hier.")));
      listCard.appendChild(empty);
      return;
    }
    withState.sort((a, b) => rank[a.kind] - rank[b.kind]
      || (b.s ? b.s.ts : 0) - (a.s ? a.s.ts : 0)
      || a.f.name.localeCompare(b.f.name));
    const online = withState.filter((x) => x.kind !== "offline");
    const offline = withState.filter((x) => x.kind === "offline");
    if (online.length) {
      listCard.appendChild(el("h3", "friends-sub", tr("Online ({n})", { n: online.length })));
      online.forEach((x) => listCard.appendChild(friendRow(x.f)));
    }
    if (offline.length) {
      listCard.appendChild(el("h3", "friends-sub", tr("Offline ({n})", { n: offline.length })));
      offline.forEach((x) => listCard.appendChild(friendRow(x.f)));
    }
  }

  // Gruener Punkt am Navigationseintrag "Freunde", sobald jemand online ist.
  function updateNavPresence(count) {
    document.querySelectorAll('#qrToggleBtn, .nav-item[data-view="friends"]').forEach((n) => {
      n.classList.toggle("has-online", count > 0);
      n.title = count ? tr("Freunde · {n} online", { n: count }) : tr("Freunde");
    });
  }

  function render() {
    renderProfile();
    renderAdd();
    renderList();
  }

  // Freundesliste geaendert (hinzugefuegt/angenommen): Status-Abo neu.
  const origUpsert = upsertFriend;
  upsertFriend = function (f) {
    origUpsert(f);
    subscribeStatuses();
    // Neuer Freund: sofort "bin da" senden, nicht erst beim naechsten Takt -
    // sonst stand er bis zu 20 Sekunden faelschlich als offline da.
    lastSig = "";
    setTimeout(() => publishStatus(true), 500);
  };

  /* --- "Freunde duerfen jederzeit beitreten" (nur Computer) -------------
     Haelt die Party samt Internet-Link offen, solange Reson laeuft. Der
     Link steht im (verschluesselten) Status - Freunde sehen "Mithoeren" und
     kommen ohne Einladung rein. Beim Ausschalten wird nur beendet, was der
     Schalter selbst gestartet hat. */
  const OPEN_KEY = "friendsOpenParty";
  const openOn = () => localStorage.getItem(OPEN_KEY) === "1";
  let openStartedParty = false;
  let openStartedLink = false;
  function canHost() {
    return !!(window.__TAURI__ && !document.documentElement.classList.contains("os-android"));
  }
  async function applyOpenParty(on) {
    if (!canHost()) return;
    const core = window.__TAURI__.core;
    try {
      if (on) {
        if (typeof partyModeActive !== "undefined" && !partyModeActive && typeof setPartyMode === "function") {
          setPartyMode(true);
          openStartedParty = true;
        }
      } else {
        // Nur zuruecknehmen, was dieser Schalter selbst gestartet hat.
        if (openStartedLink) await core.invoke("party_internet", { enable: false }).catch(() => {});
        if (openStartedParty && typeof setPartyMode === "function") setPartyMode(false);
        openStartedParty = false;
        openStartedLink = false;
      }
    } catch (err) {
      toast(String((err && err.message) || err));
    }
    lastSig = "";
    publishStatus(true);
  }
  if (openOn()) setTimeout(() => applyOpenParty(true), 3000);

  /* Notweg: der Cloudflare-Tunnel (eigener Prozess, ~70 MB) startet erst,
     wenn bei einem Freund die Direktverbindung gescheitert ist. Sein Link
     geht mit dem naechsten Status raus, der zweite Versuch nutzt ihn. */
  document.addEventListener("party-rtc-failed", async () => {
    if (!canHost() || typeof partyModeActive === "undefined" || !partyModeActive) return;
    const core = window.__TAURI__.core;
    const info = await core.invoke("party_info").catch(() => null);
    if (info && info.internet) return;
    try {
      await core.invoke("party_internet", { enable: true });
      openStartedLink = true;
      document.dispatchEvent(new CustomEvent("party-internet-changed"));
      publishStatus(true);
    } catch (_) { /* Cloudflare gestoert - dann bleibt nur die Direktverbindung */ }
  });

  // "hoert gerade"/"vor x Min." aktuell halten.
  setInterval(() => { if (!document.hidden) renderList(); }, 30000);

  document.addEventListener("i18n-changed", render);
  render();
  subscribe();
  subscribeStatuses();
})();
