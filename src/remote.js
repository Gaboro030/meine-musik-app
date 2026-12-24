/* ===== Fernbedienung =====
   Handy-Deck (Browser), Stream-Deck-Plugin und einfache Web-Adressen. Der
   Server dazu steht in remote.rs. Hier: welche Aktionen es gibt, was sie tun
   und was an die Decks gemeldet wird. Gemeldet werden nur geaenderte Felder
   und nur, solange ein Deck verbunden ist - sonst kostet das nichts. */
(function () {
  "use strict";
  if (!window.__TAURI__) return;
  const { invoke } = window.__TAURI__.core;
  const { listen } = window.__TAURI__.event;
  const tr = (s, v) => window.t(s, v);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const visible = (id) => !document.getElementById(id).classList.contains("hidden");
  const click = (sel) => document.querySelector(sel).click();
  const seekBy = (d) => { if (audioEl.duration) audioEl.currentTime = Math.min(Math.max(audioEl.currentTime + d, 0), audioEl.duration); };

  // [Kennung, Beschriftung, Symbol, Aktion, an?]
  const ACTIONS = [
    ["playpause", "Wiedergabe / Pause", "play", () => togglePlayPause(), () => !audioEl.paused],
    ["prev", "Vorheriger Song", "prev", () => prevTrack()],
    ["next", "Nächster Song", "next", () => nextTrack()],
    ["like", "Song merken", "heart", () => toggleLike(), () => isLiked],
    ["shuffle", "Zufallswiedergabe", "shuffle", () => toggleShuffle(), () => isShuffle],
    ["repeat", "Titel wiederholen", "repeat-one", () => pbRepeat.click(), () => repeatMode === "one"],
    ["mute", "Stumm", "volume-x", () => toggleMute(), () => volumePos === 0],
    ["volup", "Lauter", "volume-2", () => nudgeVolume(0.05)],
    ["voldown", "Leiser", "volume-1", () => nudgeVolume(-0.05)],
    ["back10", "10 s zurück", "seek-prev", () => seekBy(-10)],
    ["fwd10", "10 s vor", "seek-next", () => seekBy(10)],
    ["radio", "Endlos-Radio", "radio", () => window.ResonRadio.toggle(), () => !!window.ResonRadio.on],
    ["mix", "Alles mischen", "sparkles", () => shuffleWholeLibrary()],
    ["stage", "Bühne", "expand", () => (window.ResonStage.active ? window.ResonStage.close() : click("[data-stage-open]")), () => window.ResonStage.active],
    ["lyrics", "Songtext am PC", "lyrics", () => (visible("lyricsOverlay") ? closeLyrics() : openLyrics()), () => visible("lyricsOverlay")],
    ["light", "Musiklicht", "flame", () => window.ResonMusicLight.setSettings({ on: !window.ResonMusicLight.settings.on }), () => window.ResonMusicLight.settings.on],
    ["sleep", "Einschlafen (30 min)", "moon", () => window.ResonSleep.set(window.ResonSleep.active ? null : 30), () => window.ResonSleep.active],
    ["party", "Party", "users", () => setPartyMode(!partyModeActive), () => partyModeActive],
  ];
  const byId = Object.fromEntries(ACTIONS.map((a) => [a[0], a]));

  function run({ action, value }) {
    if (action === "volume") { if (Number.isFinite(value)) applyVolume(value); }
    else if (action === "seek") { if (Number.isFinite(value) && audioEl.duration) audioEl.currentTime = Math.min(Math.max(value, 0), audioEl.duration); }
    else if (action === "queue") jump(value);
    else if (action.startsWith("pl:")) {
      const pl = library.find((p) => p.name === action.slice(3));
      if (!pl || !pl.tracks.length) return;
      if (isShuffle) startShuffledPlayback(pl);
      else playInPlaylist(pl, 0);
    }
    else if (byId[action]) byId[action][3]();
    else return;
    // Gleich melden und noch einmal, wenn Uebergaenge durch sind.
    push();
    setTimeout(push, 250);
  }

  /* Tipp in der Warteschlange. Titel mitpruefen: die Liste am Handy kann
     einen Wimpernschlag alt sein, dann lieber nichts tun als falsch springen. */
  function jump(v) {
    const e = v && upcomingEntries(20)[v.i];
    if (!e || e.title !== v.title) return;
    if (e.queued !== undefined) { userQueue.splice(0, e.queued); nextTrack(); }
    else playInPlaylist(playingPlaylist, e.index);
  }

  /* ---------- Melden ---------- */
  let clients = 0;
  let sent = {};
  let lyricsFor = "", lyrics = [];
  let posSent = 0, posSentAt = 0;

  function loadLyricsFor(meta) {
    const key = meta ? `${meta.playlist}::${meta.file}::${meta.title}` : "";
    if (key === lyricsFor) return;
    lyricsFor = key;
    lyrics = [];
    if (!meta) return;
    fetchLyricsData(meta.playlist, meta.file, meta.title, meta.artist, meta.duration).then((d) => {
      if (lyricsFor !== key || !d) return;
      const offset = loadLyricsSyncOffsetFor(meta.title, meta.artist);
      lyrics = d.synced ? parseLrc(d.synced).map((l) => [Math.max(0, l.t - offset), l.text])
        : d.found ? String(d.lyrics).split("\n").map((l) => [null, l]) : [];
      push();
    }).catch(() => {});
  }

  function snapshot() {
    const m = nowPlayingMeta;
    loadLyricsFor(m);
    return {
      lang: window.getLanguage(),
      accent: accentHex(),
      title: m ? m.title : "", artist: m ? m.artist || "" : "", cover: m ? coverFor(m) : "",
      playing: !audioEl.paused,
      dur: Number.isFinite(audioEl.duration) ? audioEl.duration : 0,
      vol: Math.round(volumePos * 100) / 100,
      on: Object.fromEntries(ACTIONS.filter((a) => a[4]).map((a) => [a[0], !!a[4]()])),
      queue: upcomingEntries(20).map((q) => [q.title, q.artist]),
      lyrics,
      playlists: library.map((p) => p.name),
      actions: ACTIONS.map(([id, label, ic]) => [id, tr(label), icon(id === "playpause" && !audioEl.paused ? "pause" : ic)]),
    };
  }
  // Theme-Farbe als #rrggbb: das Stream Deck versteht weder var() noch oklch().
  const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  let accentRaw = "", accent = "";
  function accentHex() {
    const raw = getComputedStyle(document.documentElement).getPropertyValue("--sp-green").trim() || "#f2a93b";
    if (raw !== accentRaw) {
      accentRaw = raw;
      probe.fillStyle = "#f2a93b";
      probe.fillStyle = raw;
      probe.fillRect(0, 0, 1, 1);
      accent = "#" + [...probe.getImageData(0, 0, 1, 1).data].slice(0, 3).map((x) => x.toString(16).padStart(2, "0")).join("");
    }
    return accent;
  }

  function push() {
    if (!clients) return;
    const now = snapshot(), patch = {};
    for (const k in now) {
      const j = JSON.stringify(now[k]);
      if (sent[k] !== j) { sent[k] = j; patch[k] = now[k]; }
    }
    // Die Laufzeit rechnen die Decks selbst weiter; nur Spruenge melden.
    const pos = audioEl.currentTime || 0;
    const expected = posSent + (now.playing ? (performance.now() - posSentAt) / 1000 : 0);
    if (patch.title !== undefined || patch.playing !== undefined || Math.abs(pos - expected) > 0.7) patch.pos = pos;
    if (!Object.keys(patch).length) return;
    if (patch.pos !== undefined) { posSent = pos; posSentAt = performance.now(); }
    invoke("remote_push", { patch }).catch(() => { sent = {}; });
  }

  let timer = 0;
  function setClients(n) {
    if (n > clients) sent = {}; // neues Deck: vollen, frischen Stand
    clients = n;
    clearInterval(timer);
    if (n) { push(); timer = setInterval(push, 1000); }
    document.dispatchEvent(new CustomEvent("reson-remote", { detail: n }));
  }
  [audioElA, audioElB].forEach((el) => ["play", "pause", "seeked", "loadedmetadata"].forEach((ev) => el.addEventListener(ev, push)));

  listen("remote-command", (e) => run(e.payload));
  listen("remote-clients", (e) => setClients(e.payload));
  // Nach einem Neuladen der Oberflaeche sind Decks womoeglich noch verbunden.
  invoke("remote_info").then((i) => { if (i && i.clients) setClients(i.clients); }).catch(() => {});

  /* ---------- Fenster ---------- */
  async function open() {
    let info;
    try { info = await invoke("remote_info"); } catch (err) { return showToast(String(err)); }
    const s = window.ResonSheet({ title: tr("Fernbedienung"), html: "", wide: true, onClose: () => document.removeEventListener("reson-remote", status) });
    const status = () => {
      const el = s.body.querySelector("[data-status]");
      if (el) el.textContent = clients ? (clients === 1 ? tr("Ein Deck verbunden") : tr("{n} Decks verbunden", { n: clients })) : tr("Noch kein Deck verbunden");
    };
    const set = async (args) => {
      try { info = await invoke("remote_set", args); render(); } catch (err) { showToast(String(err)); }
    };
    function render() {
      s.body.innerHTML = `
        <div class="settings-row"><div><div class="settings-row-label">${esc(tr("Fernbedienung erlauben"))}</div>
          <div class="settings-row-desc">${esc(tr("Steuere Reson vom Handy oder Stream Deck. Nur im eigenen WLAN und nur mit deinem Code."))}</div></div>
          <button type="button" class="toggle-switch${info.enabled ? " active" : ""}" role="switch" aria-checked="${info.enabled}" aria-label="${esc(tr("Fernbedienung erlauben"))}" data-toggle></button></div>
        ${info.enabled ? `
        <div class="remote-cols">
          <section class="remote-phone">
            <img src="${esc(info.qr)}" alt="${esc(tr("QR-Code für das Handy"))}" width="200" height="200">
            <div><h4>${esc(tr("Handy oder Tablet"))}</h4>
              <p>${esc(tr("Scanne den Code mit der Kamera. Das Handy muss im selben WLAN sein."))}</p>
              <p class="remote-status" data-status></p>
              <div class="remote-btns"><button type="button" class="btn-secondary" data-copy="url" data-icon="copy"><span>${esc(tr("Link kopieren"))}</span></button>
              <button type="button" class="btn-secondary" data-renew data-icon="refresh"><span>${esc(tr("Neuer Code"))}</span></button></div></div>
          </section>
          <section><h4>Stream Deck</h4>
            <p>${esc(info.streamdeck ? tr("Installiert die Reson-Tasten in deiner Stream-Deck-Software. Danach verbinden sie sich von selbst.")
              : tr("Sobald die Stream-Deck-Software von Elgato auf diesem PC ist, installierst du hier die Reson-Tasten."))}</p>
            <button type="button" class="btn-primary" data-install data-icon="download"${info.streamdeck ? "" : " disabled"}><span>${esc(tr("Reson-Tasten installieren"))}</span></button></section>
          <section><h4>${esc(tr("Andere Decks"))}</h4>
            <p>${esc(tr("Alles, was eine Web-Adresse aufrufen kann, steuert Reson. Aktion wählen und Adresse kopieren:"))}</p>
            <div class="remote-btns"><select data-action aria-label="${esc(tr("Aktion"))}">${ACTIONS.map(([id, l]) => `<option value="${id}">${esc(tr(l))}</option>`).join("")}
              ${library.map((p) => `<option value="${esc("pl:" + p.name)}">${esc(p.name)}</option>`).join("")}</select>
            <button type="button" class="btn-secondary" data-copy="do" data-icon="copy"><span>${esc(tr("Adresse kopieren"))}</span></button></div></section>
        </div>` : ""}`;
      window.hydrateIcons(s.body);
      status();
    }
    s.body.addEventListener("click", async (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.hasAttribute("data-toggle")) return set({ enabled: !info.enabled });
      if (b.hasAttribute("data-renew")) { await set({ renew: true }); return showToast(tr("Neuer Code – alle bisherigen Geräte sind abgemeldet")); }
      if (b.hasAttribute("data-install")) return invoke("streamdeck_install").catch((err) => showToast(tr(String(err))));
      if (b.dataset.copy) {
        const url = b.dataset.copy === "url" ? info.url : info.do.replace("{action}", encodeURIComponent(s.body.querySelector("[data-action]").value));
        try { await navigator.clipboard.writeText(url); showToast(tr("Kopiert")); } catch (_) { showToast(url); }
      }
    });
    document.addEventListener("reson-remote", status);
    render();
  }

  window.ResonRemote = { open, run, snapshot };
})();
