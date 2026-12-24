/* ===== Reson 0.5.4: neue Funktionen =====
   - Qualitaet (ResonQuality): "Lossless", "Hi-Res Lossless", "MP3 · 320 kbps"
   - Einschlaf-Timer + Wecker (ResonSleep)
   - Smart-Playlists (ResonSmart): Regeln statt Handarbeit, immer aktuell
   - Endlos-Radio (ResonRadio): fuellt die Warteschlange mit aehnlichen Songs
   - Klang (ResonSound / ResonFx): Tempo, Tonhoehe, Hall, Karaoke, Presets
   - Tag-Editor (ResonTagEditor): Titel, Interpret, Album, Cover
   Laeuft nach player.js und nutzt dessen globale Funktionen/Zustaende. */
(function () {
  "use strict";
  const tr = (s, v) => (window.t ? window.t(s, v) : s);
  const T = () => window.__TAURI__ && window.__TAURI__.core;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (_) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
  const toast = (m) => { if (typeof showToast === "function") showToast(m); };
  const keyOf = (pl, file) => `${pl || ""}::${file || ""}`;
  const norm = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").replace(/[’`´]/g, "'");

  /* ---------- Blatt (gemeinsame Huelle, Stil in extras.css) ---------- */
  function sheet({ title, html, wide, onClose }) {
    const el = document.createElement("div");
    el.className = "reson-sheet";
    el.innerHTML = `<div class="reson-sheet-card${wide ? " rs-wide" : ""}" role="dialog" aria-modal="true">
      <div class="rs-head"><h3>${esc(title)}</h3><button type="button" class="rs-close" data-icon="x" aria-label="${esc(tr("Schließen"))}"></button></div>
      <div class="rs-body">${html}</div></div>`;
    document.body.appendChild(el);
    const card = el.querySelector(".reson-sheet-card");
    const close = () => {
      if (!el.isConnected || el.classList.contains("closing")) return;
      document.removeEventListener("keydown", onKey, true);
      el.classList.add("closing");
      setTimeout(() => el.remove(), 220);
      if (onClose) onClose();
    };
    const onKey = (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); } };
    document.addEventListener("keydown", onKey, true);
    el.__close = close;
    el.addEventListener("mousedown", (e) => { if (e.target === el) close(); });
    el.querySelector(".rs-close").addEventListener("click", close);
    if (window.hydrateIcons) window.hydrateIcons(el);
    return { el, card, body: el.querySelector(".rs-body"), close };
  }
  window.ResonSheet = sheet;

  /* ---------- Bibliothek ---------- */
  function allTracks() {
    const out = [];
    if (typeof library === "undefined" || !Array.isArray(library)) return out;
    library.forEach((pl, plIdx) => (pl.tracks || []).forEach((track, trackIdx) => out.push({ track, plIdx, trackIdx, pl: pl.name, key: keyOf(pl.name, track.file) })));
    return out;
  }
  function findTrack(meta) {
    if (!meta) return null;
    const pl = library.find((p) => p.name === meta.playlist);
    return pl ? (pl.tracks || []).find((t) => t.file === meta.file) || null : null;
  }
  /* Liste abspielen: erster Titel sofort, Rest in die Warteschlange */
  function playList(entries, shuffle) {
    if (!entries.length) return toast(tr("Keine passenden Titel."));
    if (shuffle) return playMoodPlaylist(entries);
    const [first, ...rest] = entries;
    playInPlaylist(library[first.plIdx], first.trackIdx);
    userQueue = rest.map((e) => queueEntryForTrack(e.track, library[e.plIdx].name));
    renderQueuePanel();
  }

  /* Zuletzt gehoert je Titel (fuer Smart-Playlists und Radio) */
  const LAST_KEY = "lastPlayedAt";
  let lastPlayed = load(LAST_KEY, {});
  document.addEventListener("reson-played", (e) => {
    const m = e.detail || {};
    if (!m.file) return;
    lastPlayed[keyOf(m.playlist, m.file)] = Date.now();
    const keys = Object.keys(lastPlayed);
    if (keys.length > 6000) keys.sort((a, b) => lastPlayed[a] - lastPlayed[b]).slice(0, 1000).forEach((k) => delete lastPlayed[k]);
    save(LAST_KEY, lastPlayed);
  });

  /* =====================================================================
     QUALITAET
     ===================================================================== */
  const ResonQuality = {
    labelFor(meta) {
      const t = findTrack(meta);
      const q = t && t.quality;
      if (!q) return null;
      if (q.lossless) {
        const hires = (q.bits && q.bits > 16) || (q.khz && q.khz > 48);
        const detail = q.bits && q.khz ? ` · ${q.bits}/${String(q.khz).replace(/\.0$/, "")}` : "";
        return { text: `${hires ? "Hi-Res Lossless" : "Lossless"} · ${q.codec}${detail}`, short: hires ? "Hi-Res" : "Lossless", lossless: true };
      }
      return { text: `${q.codec}${q.kbps ? ` · ${q.kbps} kbps` : ""}`, short: q.codec, lossless: false };
    },
  };
  window.ResonQuality = ResonQuality;
  // Kleines Abzeichen in der Player-Leiste
  const pbArtistEl = document.getElementById("pbArtist");
  const qBadge = document.createElement("span");
  qBadge.id = "pbQuality";
  qBadge.className = "pb-quality hidden";
  if (pbArtistEl && pbArtistEl.parentElement) pbArtistEl.parentElement.appendChild(qBadge);
  function renderQuality() {
    const q = typeof nowPlayingMeta !== "undefined" ? ResonQuality.labelFor(nowPlayingMeta) : null;
    qBadge.classList.toggle("hidden", !q);
    if (!q) return;
    qBadge.textContent = q.lossless ? q.short : q.text;
    qBadge.title = q.text;
    qBadge.classList.toggle("lossless", q.lossless);
    document.dispatchEvent(new CustomEvent("reson-quality"));
  }
  const pbTitleEl = document.getElementById("pbTitle");
  if (pbTitleEl) new MutationObserver(renderQuality).observe(pbTitleEl, { childList: true, characterData: true, subtree: true });
  document.addEventListener("reson-library-changed", renderQuality);

  /* =====================================================================
     EINSCHLAF-TIMER + WECKER
     ===================================================================== */
  const ALARM_KEY = "resonAlarm";
  let sleep = null; // {mode:"time"|"track", endsAt}
  let sleepTimer = 0;
  let fading = false;
  function sleepRemaining() {
    if (!sleep) return 0;
    if (sleep.mode === "track") {
      const d = audioEl.duration;
      return isFinite(d) ? Math.max(0, (d - audioEl.currentTime) / (audioEl.playbackRate || 1)) : 0;
    }
    return Math.max(0, (sleep.endsAt - Date.now()) / 1000);
  }
  function sleepLabel() {
    if (!sleep) return "";
    if (sleep.mode === "track") return tr("Titel");
    const m = Math.ceil(sleepRemaining() / 60);
    return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}` : `${m}′`;
  }
  function emitSleep() {
    document.dispatchEvent(new CustomEvent("reson-sleep", { detail: { label: sleepLabel(), on: !!sleep } }));
    const b = document.getElementById("pbSleep");
    if (b) {
      b.classList.toggle("active", !!sleep);
      b.dataset.badge = sleepLabel();
    }
  }
  function setSleep(mode, minutes) {
    clearInterval(sleepTimer);
    restoreVolume();
    sleep = mode ? { mode, endsAt: Date.now() + (minutes || 0) * 60000 } : null;
    if (sleep) {
      sleepTimer = setInterval(sleepTick, 1000);
      toast(mode === "track" ? tr("Musik stoppt am Ende dieses Titels") : tr("Musik stoppt in {n} Minuten", { n: minutes }));
    }
    emitSleep();
  }
  function restoreVolume() {
    if (!fading) return;
    fading = false;
    if (typeof pushVolumeGain === "function") pushVolumeGain();
  }
  function sleepTick() {
    if (!sleep) return;
    const left = sleepRemaining();
    const fadeLen = sleep.mode === "track" ? 6 : 30;
    if (left <= fadeLen && !fading && typeof userVolumeGain !== "undefined" && userVolumeGain && audioGraphReady) {
      fading = true;
      const g = userVolumeGain.gain;
      const now = audioCtx.currentTime;
      g.cancelScheduledValues(now);
      g.setValueAtTime(g.value, now);
      g.linearRampToValueAtTime(0.0001, now + Math.max(0.5, left));
    }
    if (left <= 0.4) {
      if (!audioEl.paused) togglePlayPause();
      clearInterval(sleepTimer);
      sleep = null;
      setTimeout(restoreVolume, 400);
      toast(tr("Gute Nacht 🌙"));
    }
    emitSleep();
  }
  // Handy schuetteln = 10 Minuten mehr
  let lastShake = 0;
  addEventListener("devicemotion", (e) => {
    if (!sleep || sleep.mode !== "time") return;
    const a = e.accelerationIncludingGravity;
    if (!a) return;
    const mag = Math.sqrt((a.x || 0) ** 2 + (a.y || 0) ** 2 + (a.z || 0) ** 2);
    if (mag > 24 && Date.now() - lastShake > 1500) {
      lastShake = Date.now();
      sleep.endsAt += 10 * 60000;
      restoreVolume();
      if (navigator.vibrate) navigator.vibrate(30);
      toast(tr("+10 Minuten"));
      emitSleep();
    }
  });

  /* Wecker: laeuft, solange Reson laeuft (PC auch im Infobereich). */
  let alarm = load(ALARM_KEY, { on: false, time: "07:00", days: [1, 2, 3, 4, 5], source: "liked", fade: 2 });
  let alarmFiredOn = "";
  function alarmCheck() {
    if (!alarm.on) return;
    const now = new Date();
    const hm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const day = now.getDay();
    const stamp = now.toDateString() + hm;
    if (hm !== alarm.time || !alarm.days.includes(day) || alarmFiredOn === stamp) return;
    alarmFiredOn = stamp;
    fireAlarm();
  }
  setInterval(alarmCheck, 15000);
  function fireAlarm() {
    let entries = [];
    const all = allTracks();
    if (alarm.source === "liked") entries = all.filter((e) => likedTracks.has(e.key));
    else if (alarm.source === "radio") entries = all;
    else entries = all.filter((e) => e.pl === alarm.source);
    if (!entries.length) entries = all;
    if (!entries.length) return;
    const target = typeof volumePos === "number" && volumePos > 0.05 ? volumePos : 0.7;
    applyVolume(0.02, { save: false, remember: false });
    playList(entries, true);
    if (alarm.source === "radio") ResonRadio.set(true);
    const steps = Math.max(10, (alarm.fade || 2) * 60);
    let i = 0;
    const iv = setInterval(() => {
      i++;
      applyVolume(0.02 + (target - 0.02) * Math.min(1, i / steps), { save: i >= steps, remember: false });
      if (i >= steps) clearInterval(iv);
    }, 1000);
    const s = sheet({
      title: tr("Guten Morgen ☀️"),
      html: `<p class="rs-desc">${esc(tr("Dein Wecker klingelt."))}</p>
        <div class="rs-foot" style="border:0;padding:0"><button type="button" class="btn-secondary" data-snooze>${esc(tr("Schlummern (10 Min.)"))}</button>
        <button type="button" class="btn-primary" data-stop>${esc(tr("Aufstehen"))}</button></div>`,
    });
    s.body.querySelector("[data-snooze]").addEventListener("click", () => {
      clearInterval(iv);
      if (!audioEl.paused) togglePlayPause();
      applyVolume(target);
      setTimeout(fireAlarm, 10 * 60000);
      s.close();
    });
    s.body.querySelector("[data-stop]").addEventListener("click", () => { clearInterval(iv); applyVolume(target); s.close(); });
  }

  const ResonSleep = {
    set: (minutes) => setSleep(minutes ? "time" : null, minutes),
    open(tab) {
      let cur = tab || "timer";
      const s = sheet({ title: tr("Einschlaf-Timer & Wecker"), html: "" });
      const render = () => {
        const pls = library.map((p) => p.name);
        s.body.innerHTML = `
          <div class="lang-switch segmented rs-tabs" role="tablist">
            <button type="button" class="lang-switch-btn${cur === "timer" ? " active" : ""}" data-tab="timer">${esc(tr("Einschlaf-Timer"))}</button>
            <button type="button" class="lang-switch-btn${cur === "alarm" ? " active" : ""}" data-tab="alarm">${esc(tr("Wecker"))}</button>
          </div>
          ${cur === "timer" ? `
            <p class="rs-desc">${esc(sleep ? tr("Läuft – noch {t}", { t: sleepLabel() }) : tr("Die Musik wird leiser und stoppt dann. Am Handy: schütteln = 10 Minuten mehr."))}</p>
            <div class="rs-grid">
              ${[5, 10, 15, 30, 45, 60, 90].map((m) => `<button type="button" class="rs-chip" data-min="${m}">${m} ${esc(tr("Min."))}</button>`).join("")}
              <button type="button" class="rs-chip" data-track>${esc(tr("Ende des Titels"))}</button>
            </div>
            ${sleep ? `<button type="button" class="btn-secondary rs-wide-btn" data-off>${esc(tr("Timer aus"))}</button>` : ""}`
          : `
            <div class="settings-row"><div><div class="settings-row-label">${esc(tr("Wecker an"))}</div>
              <div class="settings-row-desc">${esc(tr("Weckt mit Musik, die langsam lauter wird. Reson muss dafür laufen (am PC reicht der Infobereich)."))}</div></div>
              <button type="button" class="toggle-switch${alarm.on ? " active" : ""}" role="switch" aria-checked="${alarm.on}" data-alarm-on></button></div>
            <div class="settings-row"><div class="settings-row-label">${esc(tr("Uhrzeit"))}</div><input type="time" class="settings-text-input" value="${esc(alarm.time)}" data-alarm-time></div>
            <div class="rs-days">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<button type="button" class="rs-day${alarm.days.includes(d) ? " active" : ""}" data-day="${d}">${esc(new Date(2024, 0, 7 + d).toLocaleDateString(window.getLanguage ? getLanguage() : "de", { weekday: "short" }))}</button>`).join("")}</div>
            <div class="settings-row"><div class="settings-row-label">${esc(tr("Musik"))}</div>
              <select class="settings-select" data-alarm-src>
                <option value="liked"${alarm.source === "liked" ? " selected" : ""}>${esc(tr("Lieblingssongs"))}</option>
                <option value="radio"${alarm.source === "radio" ? " selected" : ""}>${esc(tr("Endlos-Radio"))}</option>
                ${pls.map((n) => `<option value="${esc(n)}"${alarm.source === n ? " selected" : ""}>${esc(n)}</option>`).join("")}
              </select></div>
            <div class="settings-row"><div class="settings-row-label">${esc(tr("Lauter werden über"))}</div>
              <select class="settings-select" data-alarm-fade>${[1, 2, 5, 10].map((m) => `<option value="${m}"${alarm.fade === m ? " selected" : ""}>${m} ${esc(tr("Min."))}</option>`).join("")}</select></div>
            <button type="button" class="btn-secondary rs-wide-btn" data-alarm-test>${esc(tr("Jetzt testen"))}</button>`}`;
        if (window.hydrateIcons) window.hydrateIcons(s.body);
      };
      s.body.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        if (b.dataset.tab) { cur = b.dataset.tab; return render(); }
        if (b.dataset.min) { setSleep("time", Number(b.dataset.min)); return s.close(); }
        if (b.hasAttribute("data-track")) { setSleep("track"); return s.close(); }
        if (b.hasAttribute("data-off")) { setSleep(null); return render(); }
        if (b.hasAttribute("data-alarm-on")) { alarm.on = !alarm.on; save(ALARM_KEY, alarm); return render(); }
        if (b.dataset.day) {
          const d = Number(b.dataset.day);
          alarm.days = alarm.days.includes(d) ? alarm.days.filter((x) => x !== d) : alarm.days.concat(d);
          save(ALARM_KEY, alarm);
          return render();
        }
        if (b.hasAttribute("data-alarm-test")) { s.close(); fireAlarm(); }
      });
      s.body.addEventListener("change", (e) => {
        const el = e.target;
        if (el.matches("[data-alarm-time]")) alarm.time = el.value || "07:00";
        if (el.matches("[data-alarm-src]")) alarm.source = el.value;
        if (el.matches("[data-alarm-fade]")) alarm.fade = Number(el.value) || 2;
        save(ALARM_KEY, alarm);
      });
      render();
    },
    get active() { return !!sleep; },
  };
  window.ResonSleep = ResonSleep;

  /* =====================================================================
     SMART-PLAYLISTS
     ===================================================================== */
  const SMART_KEY = "smartPlaylists";
  const FIELDS = [
    ["title", "Titel", "text"], ["artist", "Interpret", "text"], ["album", "Album", "text"], ["any", "Titel oder Interpret", "text"], ["playlist", "Playlist", "text"],
    ["plays", "Wiedergaben", "num"], ["lastDays", "Nicht gehört seit (Tagen)", "num"], ["addedDays", "Hinzugefügt vor (Tagen)", "num"],
    ["minutes", "Länge (Minuten)", "num"], ["bpm", "Tempo (BPM)", "num"], ["energy", "Energie (0–100)", "num"], ["liked", "Gemerkt", "bool"], ["lossless", "Verlustfrei", "bool"],
  ];
  const OPS = { text: [["has", "enthält"], ["is", "ist"], ["not", "enthält nicht"]], num: [["gte", "mindestens"], ["lte", "höchstens"]], bool: [["yes", "ja"], ["no", "nein"]] };
  const SORTS = [["random", "Zufällig"], ["plays", "Meist gehört"], ["added", "Neueste zuerst"], ["oldest", "Am längsten nicht gehört"], ["title", "Titel A–Z"]];
  const PRESETS = [
    { name: "Lange nicht gehört", match: "all", rules: [{ f: "plays", op: "gte", v: 3 }, { f: "lastDays", op: "gte", v: 60 }], sort: "oldest", limit: 50 },
    { name: "Neu dazu", match: "all", rules: [{ f: "addedDays", op: "lte", v: 30 }], sort: "added", limit: 100 },
    { name: "Meine Top 50", match: "all", rules: [{ f: "plays", op: "gte", v: 1 }], sort: "plays", limit: 50 },
    { name: "Tanzbar", match: "all", rules: [{ f: "bpm", op: "gte", v: 115 }, { f: "bpm", op: "lte", v: 132 }], sort: "random", limit: 100 },
    { name: "Verlustfrei", match: "all", rules: [{ f: "lossless", op: "yes", v: "" }], sort: "title", limit: 500 },
  ];
  let smart = load(SMART_KEY, null);
  if (!Array.isArray(smart)) {
    smart = PRESETS.slice(0, 4).map((p, i) => Object.assign({ id: "s" + (Date.now() + i) }, p, { name: tr(p.name) }));
    save(SMART_KEY, smart);
  }
  function fieldValue(e, f, counts) {
    const t = e.track;
    switch (f) {
      case "title": return t.title || "";
      case "artist": return t.artist || "";
      case "album": return t.album || "";
      case "any": return `${t.title || ""} ${t.artist || ""}`;
      case "playlist": return e.pl;
      case "plays": return counts[e.key] || 0;
      case "lastDays": return lastPlayed[e.key] ? (Date.now() - lastPlayed[e.key]) / 86400000 : Infinity;
      case "addedDays": return t.added ? (Date.now() / 1000 - t.added) / 86400 : Infinity;
      case "minutes": return (t.duration || 0) / 60;
      case "bpm": return window.ResonDJ ? window.ResonDJ.bpmFor(t.stream_url) : null;
      case "energy": return window.ResonDJ ? window.ResonDJ.energyFor(t.stream_url) : null;
      case "liked": return likedTracks.has(e.key);
      case "lossless": return !!(t.quality && t.quality.lossless);
    }
    return null;
  }
  function ruleOk(e, r, counts) {
    const v = fieldValue(e, r.f, counts);
    const kind = (FIELDS.find((x) => x[0] === r.f) || [])[2];
    if (kind === "text") {
      const a = norm(v), b = norm(r.v);
      if (r.op === "is") return a === b;
      // "drake|sza" = einer von beiden (kommt von "Playlist per Satz").
      // Ganze Woerter: "ye" soll nicht in "yesterday" stecken.
      const drin = b.split("|").some((w) => r.f === "any" ? new RegExp(`(?<![\\p{L}\\p{N}])${w.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "u").test(a) : a.includes(w));
      return r.op === "not" ? !drin : drin;
    }
    if (kind === "num") {
      if (v == null || Number.isNaN(v)) return false;
      const n = Number(r.v);
      return r.op === "lte" ? v <= n : v >= n;
    }
    if (kind === "bool") return r.op === "no" ? !v : !!v;
    return true;
  }
  function evaluate(sp) {
    const counts = typeof loadPlayCounts === "function" ? loadPlayCounts() : {};
    let list = allTracks().filter((e) => {
      if (!sp.rules.length) return true;
      return sp.match === "any" ? sp.rules.some((r) => ruleOk(e, r, counts)) : sp.rules.every((r) => ruleOk(e, r, counts));
    });
    const by = {
      plays: (a, b) => (counts[b.key] || 0) - (counts[a.key] || 0),
      added: (a, b) => (b.track.added || 0) - (a.track.added || 0),
      oldest: (a, b) => (lastPlayed[a.key] || 0) - (lastPlayed[b.key] || 0),
      title: (a, b) => String(a.track.title).localeCompare(String(b.track.title)),
    }[sp.sort];
    if (by) list.sort(by);
    else list = list.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    if (sp.unique) { // derselbe Song in zwei Playlists zaehlt einmal
      const da = new Set();
      list = list.filter((e) => { const k = norm(e.track.title + "|" + e.track.artist); return !da.has(k) && da.add(k); });
    }
    return list.slice(0, Math.max(1, Number(sp.limit) || 100));
  }

  function smartEditor(sp) {
    const isNew = !sp;
    const d = sp ? JSON.parse(JSON.stringify(sp)) : { id: "s" + Date.now(), name: tr("Neue Smart-Playlist"), match: "all", rules: [{ f: "plays", op: "gte", v: 1 }], sort: "random", limit: 50 };
    const s = sheet({ title: isNew ? tr("Neue Smart-Playlist") : tr("Smart-Playlist bearbeiten"), html: "", wide: true });
    const render = () => {
      const n = evaluate(d).length;
      s.body.innerHTML = `
        <div class="sp-presets">${PRESETS.map((p, i) => `<button type="button" class="te-chip" data-preset="${i}">${esc(tr(p.name))}</button>`).join("")}</div>
        <label class="sp-row"><span>${esc(tr("Name"))}</span><input type="text" class="te-text" data-k="name" value="${esc(d.name)}" maxlength="60"></label>
        <div class="sp-row"><span>${esc(tr("Passend zu"))}</span>
          <div class="lang-switch segmented"><button type="button" class="lang-switch-btn${d.match === "all" ? " active" : ""}" data-match="all">${esc(tr("allen Regeln"))}</button><button type="button" class="lang-switch-btn${d.match === "any" ? " active" : ""}" data-match="any">${esc(tr("einer Regel"))}</button></div></div>
        <div class="sp-rules">${d.rules.map((r, i) => {
          const kind = (FIELDS.find((x) => x[0] === r.f) || FIELDS[0])[2];
          return `<div class="sp-rule" data-i="${i}">
            <select class="te-select" data-r="f">${FIELDS.map(([v, l]) => `<option value="${v}"${r.f === v ? " selected" : ""}>${esc(tr(l))}</option>`).join("")}</select>
            <select class="te-select" data-r="op">${OPS[kind].map(([v, l]) => `<option value="${v}"${r.op === v ? " selected" : ""}>${esc(tr(l))}</option>`).join("")}</select>
            ${kind === "bool" ? "" : `<input class="te-text" data-r="v" type="${kind === "num" ? "number" : "text"}" inputmode="${kind === "num" ? "decimal" : "text"}" value="${esc(r.v)}">`}
            <button type="button" class="rs-close" data-del="${i}" data-icon="x" aria-label="${esc(tr("Regel entfernen"))}"></button></div>`;
        }).join("")}</div>
        <button type="button" class="btn-secondary" data-add data-icon="plus"><span>${esc(tr("Regel hinzufügen"))}</span></button>
        <div class="sp-row"><span>${esc(tr("Sortierung"))}</span><select class="te-select" data-k="sort">${SORTS.map(([v, l]) => `<option value="${v}"${d.sort === v ? " selected" : ""}>${esc(tr(l))}</option>`).join("")}</select></div>
        <label class="sp-row"><span>${esc(tr("Höchstens"))}</span><input type="number" class="te-text" data-k="limit" value="${d.limit}" min="1" max="2000"></label>
        <p class="rs-desc sp-count">${esc(tr("{n} Titel passen gerade", { n }))}</p>
        <div class="rs-foot" style="padding:12px 0 0">${isNew ? "" : `<button type="button" class="btn-secondary" data-remove>${esc(tr("Löschen"))}</button>`}<button type="button" class="btn-primary" data-save>${esc(tr("Speichern"))}</button></div>`;
      if (window.hydrateIcons) window.hydrateIcons(s.body);
    };
    s.body.addEventListener("change", (e) => {
      const el = e.target;
      const row = el.closest(".sp-rule");
      if (row) {
        const r = d.rules[Number(row.dataset.i)];
        r[el.dataset.r] = el.type === "number" ? Number(el.value) : el.value;
        if (el.dataset.r === "f") { const k = FIELDS.find((x) => x[0] === r.f)[2]; r.op = OPS[k][0][0]; r.v = k === "num" ? 1 : ""; }
        return render();
      }
      if (el.dataset.k) { d[el.dataset.k] = el.dataset.k === "limit" ? Number(el.value) || 50 : el.value; render(); }
    });
    s.body.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.preset) { Object.assign(d, JSON.parse(JSON.stringify(PRESETS[Number(b.dataset.preset)])), { name: tr(PRESETS[Number(b.dataset.preset)].name) }); return render(); }
      if (b.dataset.match) { d.match = b.dataset.match; return render(); }
      if (b.dataset.del) { d.rules.splice(Number(b.dataset.del), 1); return render(); }
      if (b.hasAttribute("data-add")) { d.rules.push({ f: "artist", op: "has", v: "" }); return render(); }
      if (b.hasAttribute("data-remove")) { smart = smart.filter((x) => x.id !== d.id); save(SMART_KEY, smart); renderSmartSection(); return s.close(); }
      if (b.hasAttribute("data-save")) {
        const nameIn = s.body.querySelector('[data-k="name"]');
        d.name = (nameIn && nameIn.value.trim()) || tr("Smart-Playlist");
        const i = smart.findIndex((x) => x.id === d.id);
        if (i >= 0) smart[i] = d; else smart.push(d);
        save(SMART_KEY, smart);
        renderSmartSection();
        document.dispatchEvent(new CustomEvent("reson-smart-changed"));
        s.close();
      }
    });
    render();
  }

  function smartView(sp) {
    const list = evaluate(sp);
    const s = sheet({
      title: sp.name,
      wide: true,
      html: `<div class="sp-actions">
          <button type="button" class="btn-primary" data-play data-icon="play"><span>${esc(tr("Abspielen"))}</span></button>
          <button type="button" class="btn-secondary" data-shuffle data-icon="shuffle"><span>${esc(tr("Zufällig"))}</span></button>
          <button type="button" class="btn-secondary" data-edit data-icon="pencil"><span>${esc(tr("Bearbeiten"))}</span></button></div>
        <p class="rs-desc">${esc(tr("{n} Titel · aktualisiert sich von selbst", { n: list.length }))}</p>
        <ol class="sp-list">${list.slice(0, 300).map((e, i) => `<li data-i="${i}"><img src="${esc(e.track.cover || "")}" alt="" loading="lazy"><span><b>${esc(e.track.title)}</b><small>${esc(e.track.artist || e.pl)}</small></span></li>`).join("")}</ol>`,
    });
    s.body.addEventListener("click", (e) => {
      if (e.target.closest("[data-play]")) { playList(list, false); s.close(); }
      else if (e.target.closest("[data-shuffle]")) { playList(list, true); s.close(); }
      else if (e.target.closest("[data-edit]")) { s.close(); smartEditor(sp); }
      else {
        const li = e.target.closest("li[data-i]");
        if (li) { const i = Number(li.dataset.i); playList(list.slice(i).concat(list.slice(0, i)), false); }
      }
    });
  }

  /* Startseite: "Für dich" (Radio, Timer, Rückblick, Gemeinsam) + Smart-Playlists */
  function renderSmartSection() {
    const home = document.getElementById("homeView");
    if (!home) return;
    let sec = document.getElementById("smartSection");
    if (!sec) {
      sec = document.createElement("section");
      sec.className = "home-section";
      sec.id = "smartSection";
      const after = document.getElementById("dailyMixSection");
      if (after) after.before(sec); else home.appendChild(sec);
    }
    const tiles = [
      ["radio", "radio", tr("Endlos-Radio"), ResonRadio.on ? tr("Läuft") : tr("Ähnliche Songs ohne Ende")],
      ["sleep", "moon", tr("Einschlaf-Timer"), sleep ? tr("Noch {t}", { t: sleepLabel() }) : tr("Timer & Wecker")],
      ["wrapped", "sparkles", tr("Dein Rückblick"), tr("Reson Wrapped")],
      ["shared", "users", tr("Gemeinsame Playlists"), tr("Mit Freunden füllen")],
      ["quiz", "star", tr("Musik-Quiz"), tr("Allein oder mit Freunden")],
      // Fernbedient wird der Computer, das Handy ist das Deck.
      ...(/Android/i.test(navigator.userAgent) ? [] : [["remote", "phone", tr("Fernbedienung"), tr("Handy & Stream Deck")]]),
    ];
    sec.innerHTML = `<h2 class="home-section-title">${esc(tr("Für dich"))}</h2>
      <div class="fy-grid">${tiles.map(([id, ic, t1, t2]) => `<button type="button" class="fy-tile${id === "radio" && ResonRadio.on ? " active" : ""}" data-fy="${id}"><span class="fy-ic" data-icon="${ic}"></span><span class="fy-txt"><b>${esc(t1)}</b><small>${esc(t2)}</small></span></button>`).join("")}</div>
      <div class="recs-header"><h2 class="home-section-title">${esc(tr("Smart-Playlists"))}</h2>
        <button type="button" class="recs-refresh-btn" data-smart-new data-icon="plus" title="${esc(tr("Neue Smart-Playlist"))}" aria-label="${esc(tr("Neue Smart-Playlist"))}"></button></div>
      <button type="button" class="satz-start" data-satz-open><span data-icon="sparkles"></span><span>${esc(tr("Beschreib deine Playlist"))}</span></button>
      <div class="sp-cards">${smart.map((sp, i) => `<button type="button" class="sp-card" data-sp="${esc(sp.id)}" style="--h:${(i * 67 + 200) % 360}"><span class="sp-card-ic" data-icon="wand"></span><b>${esc(sp.name)}</b><small>${esc(((n) => n ? tr("{n} Titel", { n }) : tr("Füllt sich beim Hören"))(evaluate(sp).length))}</small></button>`).join("")}</div>`;
    if (window.hydrateIcons) window.hydrateIcons(sec);
  }
  document.addEventListener("click", (e) => {
    const fy = e.target.closest("[data-fy]");
    if (fy) {
      const id = fy.dataset.fy;
      if (id === "radio") ResonRadio.toggle();
      else if (id === "sleep") ResonSleep.open();
      else if (id === "wrapped" && window.ResonWrapped) window.ResonWrapped.open();
      else if (id === "shared" && window.ResonShared) window.ResonShared.open();
      else if (id === "quiz" && window.ResonQuiz) window.ResonQuiz.open();
      else if (id === "remote" && window.ResonRemote) window.ResonRemote.open();
      return;
    }
    const sp = e.target.closest("[data-sp]");
    if (sp) { const x = smart.find((s) => s.id === sp.dataset.sp); if (x) smartView(x); return; }
    if (e.target.closest("[data-smart-new]")) smartEditor(null);
  });
  document.addEventListener("reson-library-changed", renderSmartSection);
  document.addEventListener("i18n-changed", renderSmartSection);
  document.addEventListener("reson-sleep", () => { const t = document.querySelector('[data-fy="sleep"] small'); if (t) t.textContent = sleep ? tr("Noch {t}", { t: sleepLabel() }) : tr("Timer & Wecker"); });

  const ResonSmart = {
    list: () => smart.slice(),
    evaluate: (id) => { const sp = smart.find((s) => s.id === id || s.name === id); return sp ? evaluate(sp) : []; },
    play(nameOrId, shuffle) { playList(this.evaluate(nameOrId), shuffle !== false); },
    openEditor: smartEditor,
    evaluateRules: evaluate,
    playEntries: (list) => playList(list, false),
    add(sp) {
      smart.push(sp);
      save(SMART_KEY, smart);
      renderSmartSection();
      document.dispatchEvent(new CustomEvent("reson-smart-changed"));
    },
  };
  window.ResonSmart = ResonSmart;

  /* =====================================================================
     ENDLOS-RADIO
     ===================================================================== */
  const RADIO_KEY = "radioOn";
  let radioOn = localStorage.getItem(RADIO_KEY) === "1";
  const artistsOf = (s) => String(s || "").toLowerCase().split(/\s*(?:,|&|feat\.?|ft\.?|x|und|and)\s+/).map((x) => x.trim()).filter(Boolean);
  function radioPick(seedMeta, n) {
    const all = allTracks();
    if (!all.length) return [];
    const counts = typeof loadPlayCounts === "function" ? loadPlayCounts() : {};
    const hist = (typeof loadPlayHistory === "function" ? loadPlayHistory() : []).slice(0, 40).map((h) => keyOf(h.playlist, h.file));
    const taken = new Set(hist.concat(userQueue.map((q) => keyOf(q.playlist, q.file))));
    if (seedMeta) taken.add(keyOf(seedMeta.playlist, seedMeta.file));
    const seedT = findTrack(seedMeta);
    const seedArtists = new Set(artistsOf(seedMeta && seedMeta.artist));
    const seedBpm = seedT && window.ResonDJ ? window.ResonDJ.bpmFor(seedT.stream_url) : null;
    const scored = all.filter((e) => !taken.has(e.key)).map((e) => {
      let sc = Math.random() * 1.5;
      if (artistsOf(e.track.artist).some((a) => seedArtists.has(a))) sc += 4;
      if (seedMeta && e.pl === seedMeta.playlist) sc += 1.5;
      if (seedBpm && window.ResonDJ) {
        const b = window.ResonDJ.bpmFor(e.track.stream_url);
        if (b) sc += 2 * Math.max(0, 1 - Math.abs(b - seedBpm) / 10);
      }
      if (likedTracks.has(e.key)) sc += 1;
      sc += Math.log2(1 + (counts[e.key] || 0)) * 0.5;
      return [sc, e];
    }).sort((a, b) => b[0] - a[0]);
    const pool = scored.slice(0, 24);
    const out = [];
    const seen = new Set();
    while (out.length < n && pool.length) {
      const i = Math.floor(Math.pow(Math.random(), 1.6) * pool.length);
      const [, e] = pool.splice(i, 1)[0];
      // nicht drei Mal hintereinander derselbe Interpret
      const a = artistsOf(e.track.artist)[0] || "";
      if (seen.has(a) && pool.length > n) continue;
      seen.add(a);
      out.push(e);
    }
    return out;
  }
  function radioTopUp() {
    if (!radioOn) return;
    if (userQueue.length >= 3) return;
    const seed = typeof nowPlayingMeta !== "undefined" ? nowPlayingMeta : null;
    const picks = radioPick(seed, 5 - userQueue.length);
    picks.forEach((e) => userQueue.push(Object.assign(queueEntryForTrack(e.track, library[e.plIdx].name), { radio: true })));
    if (picks.length) renderQueuePanel();
  }
  function setRadio(on) {
    radioOn = !!on;
    localStorage.setItem(RADIO_KEY, radioOn ? "1" : "0");
    if (radioOn) {
      const playing = typeof nowPlayingMeta !== "undefined" && nowPlayingMeta;
      if (!playing) {
        const liked = allTracks().filter((e) => likedTracks.has(e.key));
        const seedPool = liked.length ? liked : allTracks();
        if (seedPool.length) {
          const s = seedPool[Math.floor(Math.random() * seedPool.length)];
          playInPlaylist(library[s.plIdx], s.trackIdx);
        }
      }
      radioTopUp();
      toast(tr("Endlos-Radio an – ähnliche Songs folgen automatisch"));
    } else {
      // Nur die vom Radio eingereihten Titel wieder entfernen
      userQueue = userQueue.filter((q) => !q.radio);
      renderQueuePanel();
      toast(tr("Endlos-Radio aus"));
    }
    document.dispatchEvent(new CustomEvent("reson-radio", { detail: { on: radioOn } }));
    renderSmartSection();
  }
  audioEl.addEventListener("play", () => setTimeout(radioTopUp, 300));
  document.addEventListener("reson-played", radioTopUp);
  const ResonRadio = {
    get on() { return radioOn; },
    set: setRadio,
    toggle() { setRadio(!radioOn); },
    start() { setRadio(true); },
    pick: radioPick,
  };
  window.ResonRadio = ResonRadio;

  /* =====================================================================
     KLANG: Tempo, Tonhoehe, Hall, Karaoke
     ===================================================================== */
  const SOUND_KEY = "soundFx";
  const SONG_SOUND_KEY = "soundFxPerSong";
  const DEFAULT_SOUND = { rate: 1, follow: false, semis: 0, reverb: 0, karaoke: 0 };
  let sound = Object.assign({}, DEFAULT_SOUND, load(SOUND_KEY, {}));
  // Wer vorher schon ein Tempo eingestellt hatte (alter Regler), behaelt es
  if (!localStorage.getItem(SOUND_KEY) && typeof playbackRate === "number") sound.rate = playbackRate;
  let perSong = load(SONG_SOUND_KEY, {});
  let songApplied = false;
  const fx = { ready: false, worklet: false };

  function makeImpulse(ctx, seconds, decay) {
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const buf = ctx.createBuffer(2, len, rate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  async function graphReady() {
    if (fx.ready || typeof audioCtx === "undefined" || !audioCtx || !fxInput) return;
    const ctx = audioCtx;
    // Karaoke: Mitte (Gesang) ausloeschen ueber L-R, Bass bleibt stereo
    fx.kIn = ctx.createGain();
    fx.kDry = ctx.createGain();
    fx.kWet = ctx.createGain();
    fx.kOut = ctx.createGain();
    const split = ctx.createChannelSplitter(2);
    const l = ctx.createGain(); l.gain.value = 1;
    const r = ctx.createGain(); r.gain.value = -1;
    const side = ctx.createGain();
    const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 140;
    const merge = ctx.createChannelMerger(2);
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 140;
    fx.kIn.connect(fx.kDry).connect(fx.kOut);
    fx.kIn.connect(split);
    split.connect(l, 0);
    split.connect(r, 1);
    l.connect(side);
    r.connect(side);
    side.connect(hp);
    hp.connect(merge, 0, 0);
    hp.connect(merge, 0, 1);
    merge.connect(fx.kWet);
    fx.kIn.connect(lp).connect(fx.kWet);
    fx.kWet.connect(fx.kOut);
    // Hall
    fx.rIn = ctx.createGain();
    fx.rDry = ctx.createGain();
    fx.rWet = ctx.createGain();
    fx.rOut = ctx.createGain();
    fx.conv = ctx.createConvolver();
    fx.conv.buffer = makeImpulse(ctx, 2.8, 2.6);
    fx.rIn.connect(fx.rDry).connect(fx.rOut);
    fx.rIn.connect(fx.conv).connect(fx.rWet).connect(fx.rOut);
    // Tonhoehe (AudioWorklet)
    try {
      await ctx.audioWorklet.addModule("pitch-worklet.js");
      fx.pitch = new AudioWorkletNode(ctx, "reson-pitch", { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2] });
      fx.worklet = true;
    } catch (_) {
      fx.worklet = false;
    }
    fx.ready = true;
    rewire();
    applySound(false);
  }
  /* Nur einschalten, was gebraucht wird - jeder Effekt kostet Rechenzeit. */
  let wired = "";
  function rewire() {
    if (!fx.ready) return;
    const useK = sound.karaoke > 0.01, useP = fx.worklet && Math.abs(sound.semis) > 0.01, useR = sound.reverb > 0.01;
    const sig = `${useK}${useP}${useR}`;
    if (sig === wired) return;
    wired = sig;
    try { fxInput.disconnect(); } catch (_) {}
    [fx.kOut, fx.rOut, fx.pitch].forEach((n) => { if (n) try { n.disconnect(); } catch (_) {} });
    let node = fxInput;
    if (useK) { node.connect(fx.kIn); node = fx.kOut; }
    if (useP) { node.connect(fx.pitch); node = fx.pitch; }
    if (useR) { node.connect(fx.rIn); node = fx.rOut; }
    node.connect(fxOutput);
  }
  function applySound(persist) {
    if (typeof setPlaybackRate === "function" && Math.abs((typeof playbackRate === "number" ? playbackRate : 1) - sound.rate) > 0.001) setPlaybackRate(sound.rate);
    [audioElA, audioElB].forEach((el) => { el.preservesPitch = !sound.follow; el.mozPreservesPitch = !sound.follow; el.webkitPreservesPitch = !sound.follow; });
    if (fx.ready) {
      const now = audioCtx.currentTime;
      fx.kDry.gain.setTargetAtTime(1 - sound.karaoke, now, 0.05);
      fx.kWet.gain.setTargetAtTime(sound.karaoke * 1.15, now, 0.05);
      fx.rDry.gain.setTargetAtTime(1 - sound.reverb * 0.35, now, 0.05);
      fx.rWet.gain.setTargetAtTime(sound.reverb * 0.9, now, 0.05);
      if (fx.pitch) fx.pitch.parameters.get("ratio").setValueAtTime(Math.pow(2, sound.semis / 12), now);
      rewire();
    }
    if (persist) save(SOUND_KEY, sound);
    document.dispatchEvent(new CustomEvent("reson-sound", { detail: Object.assign({}, sound) }));
  }
  const soundKeyNow = () => (typeof nowPlayingMeta !== "undefined" && nowPlayingMeta ? keyOf(nowPlayingMeta.playlist, nowPlayingMeta.file) : "");
  // Songwechsel: gemerkten Klang fuer diesen Song anwenden bzw. zurueck
  if (pbTitleEl) new MutationObserver(() => {
    const k = soundKeyNow();
    if (perSong[k]) {
      sound = Object.assign({}, DEFAULT_SOUND, perSong[k]);
      songApplied = true;
      applySound(false);
    } else if (songApplied) {
      songApplied = false;
      sound = Object.assign({}, DEFAULT_SOUND, load(SOUND_KEY, {}));
      applySound(false);
    }
  }).observe(pbTitleEl, { childList: true, characterData: true, subtree: true });

  const SOUND_PRESETS = [
    ["normal", "Normal", { rate: 1, follow: false, semis: 0, reverb: 0, karaoke: 0 }],
    ["slowed", "Slowed + Reverb", { rate: 0.85, follow: true, semis: 0, reverb: 0.4, karaoke: 0 }],
    ["nightcore", "Nightcore", { rate: 1.22, follow: true, semis: 0, reverb: 0, karaoke: 0 }],
    ["karaoke", "Karaoke", { rate: 1, follow: false, semis: 0, reverb: 0.12, karaoke: 0.9 }],
    ["podcast", "Schneller (1,5×)", { rate: 1.5, follow: false, semis: 0, reverb: 0, karaoke: 0 }],
  ];
  const ResonSound = {
    open() {
      if (typeof initAudioGraph === "function") initAudioGraph();
      const s = sheet({ title: tr("Tempo, Tonhöhe & Karaoke"), html: "" });
      const k = soundKeyNow();
      const render = () => {
        s.body.innerHTML = `
          <div class="sp-presets">${SOUND_PRESETS.map(([id, l]) => `<button type="button" class="te-chip" data-sp-preset="${id}">${esc(tr(l))}</button>`).join("")}</div>
          ${slider("rate", "Tempo", 50, 150, 1, Math.round(sound.rate * 100), `${sound.rate.toFixed(2)}×`)}
          <div class="settings-row"><div><div class="settings-row-label">${esc(tr("Tonhöhe folgt dem Tempo"))}</div>
            <div class="settings-row-desc">${esc(tr("Wie eine Schallplatte: langsamer klingt tiefer (Slowed), schneller höher (Nightcore)"))}</div></div>
            <button type="button" class="toggle-switch${sound.follow ? " active" : ""}" role="switch" aria-checked="${sound.follow}" data-follow></button></div>
          ${fx.worklet || !fx.ready ? slider("semis", "Tonhöhe (Halbtöne)", -6, 6, 1, sound.semis, `${sound.semis > 0 ? "+" : ""}${sound.semis}`) : `<p class="rs-desc">${esc(tr("Tonhöhe allein ist auf diesem System nicht verfügbar."))}</p>`}
          ${slider("reverb", "Hall", 0, 100, 1, Math.round(sound.reverb * 100), `${Math.round(sound.reverb * 100)}%`)}
          ${slider("karaoke", "Stimme ausblenden (Karaoke)", 0, 100, 1, Math.round(sound.karaoke * 100), `${Math.round(sound.karaoke * 100)}%`)}
          <p class="rs-desc">${esc(tr("Karaoke löscht, was in der Mitte gemischt ist – meist der Gesang. Klappt bei den meisten Studio-Aufnahmen, bei Live- und Mono-Aufnahmen kaum."))}</p>
          <label class="sp-check"><input type="checkbox" data-persong${perSong[k] ? " checked" : ""}${k ? "" : " disabled"}> ${esc(tr("Für diesen Song merken"))}</label>
          <div class="rs-foot" style="padding:12px 0 0"><button type="button" class="btn-secondary" data-reset>${esc(tr("Zurücksetzen"))}</button></div>`;
      };
      const slider = (key, label, min, max, step, val, out) => `
        <div class="settings-row"><div class="settings-row-label">${esc(tr(label))}</div></div>
        <div class="settings-slider-row"><input type="range" min="${min}" max="${max}" step="${step}" value="${val}" data-s="${key}" aria-label="${esc(tr(label))}"><span class="pbtools-readout">${esc(out)}</span></div>`;
      const commit = () => {
        applySound(true);
        const cb = s.body.querySelector("[data-persong]");
        if (cb && cb.checked && k) { perSong[k] = Object.assign({}, sound); save(SONG_SOUND_KEY, perSong); songApplied = true; }
      };
      s.body.addEventListener("input", (e) => {
        const el = e.target;
        if (!el.dataset.s) return;
        const v = Number(el.value);
        if (el.dataset.s === "rate") sound.rate = v / 100;
        else if (el.dataset.s === "semis") sound.semis = v;
        else sound[el.dataset.s] = v / 100;
        const out = el.nextElementSibling;
        if (out) out.textContent = el.dataset.s === "rate" ? `${sound.rate.toFixed(2)}×` : el.dataset.s === "semis" ? `${v > 0 ? "+" : ""}${v}` : `${v}%`;
        commit();
      });
      s.body.addEventListener("click", (e) => {
        const b = e.target.closest("button, input[type=checkbox]");
        if (!b) return;
        if (b.dataset.spPreset) { sound = Object.assign({}, DEFAULT_SOUND, SOUND_PRESETS.find((p) => p[0] === b.dataset.spPreset)[2]); commit(); return render(); }
        if (b.hasAttribute("data-follow")) { sound.follow = !sound.follow; commit(); return render(); }
        if (b.hasAttribute("data-reset")) { sound = Object.assign({}, DEFAULT_SOUND); if (k) { delete perSong[k]; save(SONG_SOUND_KEY, perSong); } commit(); return render(); }
        if (b.hasAttribute("data-persong")) {
          if (b.checked) { perSong[k] = Object.assign({}, sound); songApplied = true; }
          else delete perSong[k];
          save(SONG_SOUND_KEY, perSong);
        }
      });
      render();
    },
    get state() { return Object.assign({}, sound); },
  };
  window.ResonSound = ResonSound;
  window.ResonFx = { graphReady };
  // Gespeichertes Tempo/Vinyl-Verhalten schon vor dem ersten Abspielen
  queueMicrotask(() => applySound(false));

  /* =====================================================================
     TAG-EDITOR
     ===================================================================== */
  function readFileAsBytes(file) {
    return new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(new Uint8Array(r.result));
      r.onerror = rej;
      r.readAsArrayBuffer(file);
    });
  }
  async function shrinkImage(file) {
    // Grosse Fotos vorher auf 1000 px JPEG verkleinern - Tags bleiben schlank
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      const c = document.createElement("canvas");
      c.width = c.height = Math.min(1000, side);
      c.getContext("2d").drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, c.width, c.height);
      const blob = await new Promise((res) => c.toBlob(res, "image/jpeg", 0.9));
      return { bytes: new Uint8Array(await blob.arrayBuffer()), mime: "image/jpeg", preview: c.toDataURL("image/jpeg", 0.8) };
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  const ResonTagEditor = {
    open(meta) {
      const t = findTrack(meta);
      if (!t) return toast(tr("Diesen Titel gibt es nicht in der Bibliothek."));
      let cover = null;
      const s = sheet({
        title: tr("Infos & Cover bearbeiten"),
        html: `<div class="tag-ed">
          <label class="tag-cover"><img src="${esc(t.cover || "")}" alt=""><span data-icon="pencil">${esc(tr("Cover ändern"))}</span><input type="file" accept="image/*" hidden></label>
          <div class="tag-fields">
            <label><span>${esc(tr("Titel"))}</span><input type="text" class="te-text" data-k="title" value="${esc(t.title)}" maxlength="300"></label>
            <label><span>${esc(tr("Interpret"))}</span><input type="text" class="te-text" data-k="artist" value="${esc(t.artist)}" maxlength="300"></label>
            <label><span>${esc(tr("Album"))}</span><input type="text" class="te-text" data-k="album" value="${esc(t.album)}" maxlength="300"></label>
          </div></div>
          <p class="rs-desc">${esc(tr("MP3s bekommen die Infos direkt in die Datei, andere Formate eine kleine Beidatei daneben – das Original bleibt unverändert."))}</p>
          <div class="rs-foot" style="padding:12px 0 0">
            <button type="button" class="btn-secondary" data-find data-icon="search"><span>${esc(tr("Cover im Netz suchen"))}</span></button>
            <button type="button" class="btn-primary" data-save>${esc(tr("Speichern"))}</button></div>`,
      });
      const fileIn = s.body.querySelector("input[type=file]");
      fileIn.addEventListener("change", async () => {
        const f = fileIn.files && fileIn.files[0];
        if (!f) return;
        cover = await shrinkImage(f).catch(() => null);
        if (cover) s.body.querySelector(".tag-cover img").src = cover.preview;
      });
      const core = T();
      s.body.querySelector("[data-find]").addEventListener("click", async (e) => {
        if (!core) return;
        const btn = e.currentTarget;
        btn.disabled = true;
        try {
          const ok = await core.invoke("fetch_missing_cover", { playlistName: meta.playlist, filename: meta.file, title: t.title, artist: t.artist || "" });
          toast(ok ? tr("Cover gefunden") : tr("Kein Cover gefunden"));
          if (ok && typeof refreshLibrary === "function") { await refreshLibrary(); s.close(); }
        } catch (err) { toast(String(err)); } finally { btn.disabled = false; }
      });
      s.body.querySelector("[data-save]").addEventListener("click", async (e) => {
        if (!core) return toast(tr("Nur in der App verfügbar."));
        const val = (k) => s.body.querySelector(`[data-k="${k}"]`).value.trim();
        const btn = e.currentTarget;
        btn.disabled = true;
        try {
          await core.invoke("update_track_tags", {
            playlistName: meta.playlist, filename: meta.file,
            title: val("title") || null, artist: val("artist"), album: val("album"),
            coverData: cover ? Array.from(cover.bytes) : null, coverMime: cover ? cover.mime : null,
          });
          if (typeof nowPlayingMeta !== "undefined" && nowPlayingMeta && nowPlayingMeta.file === meta.file && nowPlayingMeta.playlist === meta.playlist) {
            pbTitle.textContent = val("title") || pbTitle.textContent;
            pbArtist.textContent = val("artist") || pbArtist.textContent;
            if (cover) pbCover.src = cover.preview;
          }
          if (typeof refreshLibrary === "function") await refreshLibrary();
          toast(tr("Gespeichert"));
          s.close();
        } catch (err) {
          toast(String(err));
        } finally {
          btn.disabled = false;
        }
      });
    },
    openCurrent() {
      if (typeof nowPlayingMeta === "undefined" || !nowPlayingMeta || !nowPlayingMeta.file) return toast(tr("Gerade läuft nichts."));
      this.open(nowPlayingMeta);
    },
  };
  window.ResonTagEditor = ResonTagEditor;

  /* ---------- Knoepfe in der Player-Leiste (PC): Timer + Klang ---------- */
  const right = document.querySelector(".player-bar:not(.party-guest-bar) .player-bar-right");
  if (right) {
    const mk = (id, ic, label, fn) => {
      const b = document.createElement("button");
      b.type = "button";
      b.id = id;
      b.className = "pb-extra-btn";
      b.dataset.icon = ic;
      b.title = tr(label);
      b.setAttribute("aria-label", tr(label));
      b.addEventListener("click", fn);
      right.insertBefore(b, right.firstChild);
      return b;
    };
    mk("pbSound", "speed", "Tempo, Tonhöhe & Karaoke", () => ResonSound.open());
    mk("pbSleep", "moon", "Einschlaf-Timer & Wecker", () => ResonSleep.open());
    // Schmalere Fenster: Timer und Klang hinter einem "Mehr"-Knopf,
    // sonst draengt sich die rechte Seite in die Steuerung (CSS blendet um).
    const more = mk("pbMoreTools", "more", "Mehr", () => {
      const s = sheet({
        title: tr("Mehr"),
        html: `<div class="pb-more-list">
          <button type="button" class="np-menu-item" data-x="sleep" data-icon="moon"><span>${esc(tr("Einschlaf-Timer & Wecker"))}</span></button>
          <button type="button" class="np-menu-item" data-x="sound" data-icon="speed"><span>${esc(tr("Tempo, Tonhöhe & Karaoke"))}</span></button>
          <button type="button" class="np-menu-item" data-x="tags" data-icon="tag"><span>${esc(tr("Infos & Cover bearbeiten"))}</span></button>
        </div>`,
      });
      s.body.addEventListener("click", (e) => {
        const b = e.target.closest("[data-x]");
        if (!b) return;
        s.close();
        if (b.dataset.x === "sleep") ResonSleep.open();
        else if (b.dataset.x === "sound") ResonSound.open();
        else if (b.dataset.x === "tags") ResonTagEditor.openCurrent();
      });
    });
    right.appendChild(more);
    if (window.hydrateIcons) window.hydrateIcons(right);
  }

  queueMicrotask(() => { renderSmartSection(); renderQuality(); emitSleep(); });
})();
