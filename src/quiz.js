/* ===== Musik-Quiz: Ablauf und Oberflaeche =====
   Zwei Spielarten: "Songless" (ein kurzer Schnipsel, Titel eintippen, mit
   jedem Fehlversuch laenger) und "Vier Antworten". Allein endlos oder mit
   Freunden, die per QR-Code am eigenen Handy mitraten (quiz.rs, quiz.html).
   Regeln: quiz-rules.js, Songs und Ton: quiz-songs.js. */
(function () {
  "use strict";
  const R = window.ResonQuizRules, Songs = window.ResonQuizSongs;
  const tr = (s, v) => window.t(s, v);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const T = window.__TAURI__;
  const invoke = (cmd, args) => (T ? T.core.invoke(cmd, args) : Promise.reject(new Error("offline")));
  const CFG_KEY = "quizSettings", STATS_KEY = "songlessStats";
  const load = (k, d) => { try { return Object.assign(d, JSON.parse(localStorage.getItem(k) || "{}")); } catch (_) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
  const sec = (n) => `${(Math.round(n * 10) / 10).toLocaleString(window.getLanguage())}\u00a0s`;
  const GUESS_SECS = 25; // Bedenkzeit je Schnipsel, nur mit Freunden
  const FULL = 30;

  const cfg = load(CFG_KEY, { mode: "songless", from: "mine", source: "", genres: ["pop", "rock", "hiphop", "electro"], artists: [], decades: [], noExplicit: false, ask: "title", level: "normal", rounds: 10, secs: 15 });
  cfg.custom = Object.assign({ tries: 6, first: 1, grow: 1.8, random: false, suggest: true, hints: true }, cfg.custom);
  cfg.genres = cfg.genres.filter((g) => window.ResonGenres[g]); // Liste kann sich aendern
  let stats = load(STATS_KEY, { played: 0, won: 0, streak: 0, best: 0, dist: [] });
  const saveCfg = () => save(CFG_KEY, cfg);
  let game = null; // solange das Fenster offen ist

  /* ---------- Fenster ---------- */
  function open() {
    if (game) return;
    const resume = !audioEl.paused;
    if (resume) audioEl.pause();
    const root = document.createElement("div");
    root.className = "reson-sheet quiz";
    root.innerHTML = `<div class="quiz-stage" role="dialog" aria-modal="true" aria-label="${esc(tr("Musik-Quiz"))}">
      <button type="button" class="rs-close quiz-x" data-icon="x" aria-label="${esc(tr("Schließen"))}"></button><div class="quiz-body"></div></div>`;
    document.body.append(root);
    window.hydrateIcons(root);
    const g = game = { root, body: root.querySelector(".quiz-body"), players: [], me: { n: 0, name: tr("Du"), score: 0 }, phase: "setup", timers: [], pacer: fpsPacer(), run: 0 };
    g.player = Songs.createPlayer(() => paintPlay(g));
    g.close = (keepSilent) => {
      if (game !== g) return;
      dropStreak(g);
      game = null;
      stopRound(g);
      g.player.close();
      document.removeEventListener("keydown", onKey, true);
      invoke("quiz_close").catch(() => {});
      root.classList.add("closing");
      setTimeout(() => root.remove(), 220);
      if (resume && !keepSilent && audioEl.paused) togglePlayPause();
    };
    const onKey = (e) => keydown(g, e);
    root.__close = () => g.close();
    root.addEventListener("keydown", (e) => e.stopPropagation()); // keine Hotkeys der App dahinter
    document.addEventListener("keydown", onKey, true);
    root.querySelector(".quiz-x").addEventListener("click", () => g.close());
    g.body.addEventListener("click", (e) => click(g, e));
    g.body.addEventListener("change", (e) => change(g, e.target));
    g.body.addEventListener("input", (e) => input(g, e.target));
    g.body.addEventListener("submit", (e) => { e.preventDefault(); typed(g); });
    // Vor dem blur des Eingabefelds, sonst ist die Liste am Handy schon zu.
    g.body.addEventListener("pointerdown", (e) => { const li = e.target.closest(".sl-list li"); if (li) { e.preventDefault(); choose(g, li); } });
    setup(g);
    invoke("quiz_open").then((room) => { if (game === g && room) { g.room = room; if (g.phase === "setup") setup(g); } }).catch(() => {});
  }
  function stopRound(g) {
    g.run++; // laufendes Laden gilt nicht mehr
    g.timers.forEach(clearTimeout);
    g.timers = [];
    g.pacer.cancel();
    g.player.stop();
  }
  const later = (g, ms, fn) => g.timers.push(setTimeout(fn, ms));
  const everyone = (g) => [g.me, ...g.players];
  const $ = (g, sel) => g.body.querySelector(sel);
  const share = (g, state) => invoke("quiz_state", { state: {
    lang: window.getLanguage(), ...state,
    players: R.ranking(g.players).map((p) => ({ n: p.n, name: p.name, score: p.score, last: p.last || 0, st: p.st || "", out: !!p.out })),
  } }).catch(() => {});

  function keydown(g, e) {
    const el = e.target, field = el.matches("input:not([type=range]), select");
    const listOpen = $(g, ".sl-list:not([hidden])");
    if (e.key === "Escape") {
      if (listOpen) closeList(g);
      else if (g.phase === "setup") g.close();
      else setup(g);
    } else if (el.id === "slGuess" && listOpen && (e.key === "ArrowDown" || e.key === "ArrowUp")) move(g, e.key === "ArrowDown" ? 1 : -1);
    else if (el.id === "slGuess" && listOpen && e.key === "Enter" && $(g, ".sl-list .on")) choose(g, $(g, ".sl-list .on"));
    else if (e.code === "Space" && g.phase === "guess" && (!field || !el.value)) replay(g);
    else if (g.phase === "question" && /^[1-4]$/.test(e.key)) answer(g, 0, Number(e.key) - 1);
    else if (e.key === "Enter" && g.phase === "reveal" && !el.closest(".quiz-btns")) next(g);
    else { if (!el.closest(".quiz")) e.stopPropagation(); return; }
    e.preventDefault();
    e.stopPropagation();
  }

  function click(g, e) {
    const b = e.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    if (d.opt) return answer(g, 0, Number(d.opt));
    if (d.set) {
      cfg[d.set] = /^\d+$/.test(d.val) ? Number(d.val) : d.val;
      saveCfg();
      setup(g);
      return $(g, `[data-set="${d.set}"][data-val="${d.val}"]`).focus({ preventScroll: true });
    }
    if (d.toggle) { // Genre oder Jahrzehnt an/aus
      const list = cfg[d.toggle], v = /^\d+$/.test(d.val) ? Number(d.val) : d.val, i = list.indexOf(v);
      if (i < 0) list.push(v); else list.splice(i, 1);
      saveCfg();
      b.classList.toggle("active", i < 0);
      b.setAttribute("aria-pressed", i < 0);
      return;
    }
    if (d.artist !== undefined) { cfg.artists.splice(Number(d.artist), 1); saveCfg(); return setup(g); }
    if (d.pick !== undefined) {
      const a = g.found[Number(d.pick)];
      if (a && !cfg.artists.some((x) => x.id === a.id)) cfg.artists.push({ id: a.id, name: a.name });
      saveCfg();
      setup(g);
      return $(g, "#slArtist").focus();
    }
    if (d.do && DO[d.do]) DO[d.do](g);
  }
  const DO = {
    start: (g) => { if (g.phase !== "setup") setup(g); start(g); },
    next: (g) => next(g),
    setup: (g) => setup(g),
    play: (g) => replay(g),
    skip: (g) => tryGuess(g, 0, null),
    giveup: (g) => reveal(g, false),
    copy: (g) => copyResult(g),
    genresAll: (g) => { cfg.genres = cfg.genres.length ? [] : Object.keys(window.ResonGenres); saveCfg(); setup(g); },
    resetStats: (g) => { stats = { played: 0, won: 0, streak: 0, best: 0, dist: [] }; save(STATS_KEY, stats); setup(g); },
    // Song in Reson weiterhoeren bzw. suchen, um ihn herunterzuladen.
    listen: (g) => {
      const s = g.song;
      g.close(true);
      if (s.url) {
        const pl = library.find((p) => p.name === s.playlist), i = pl ? pl.tracks.findIndex((x) => x.file === s.file) : -1;
        if (i < 0) return;
        if (nowPlayingMeta && nowPlayingMeta.stream_url === s.url) { audioEl.currentTime = 0; audioEl.play().catch(() => {}); } else playInPlaylist(pl, i);
        return;
      }
      searchInput.value = `${s.artist} ${s.clean}`;
      searchInput.dispatchEvent(new Event("input", { bubbles: true }));
    },
  };
  function change(g, el) {
    if (el.matches("[data-source]")) cfg.source = el.value;
    else if (el.dataset.check) cfg[el.dataset.check] = el.checked;
    else if (el.dataset.custom) cfg.custom[el.dataset.custom] = el.type === "checkbox" ? el.checked : Number(el.value);
    else return;
    saveCfg();
  }
  function input(g, el) {
    if (el.id === "slGuess") return suggest(g, el);
    if (el.id === "slArtist") return searchArtists(g, el);
    if (el.matches("[data-volume]")) { applyVolume(el.value / 100); g.player.volume(); return; }
    if (el.dataset.custom && el.type === "range") {
      cfg.custom[el.dataset.custom] = Number(el.value);
      $(g, "[data-lengths]").textContent = R.level(cfg).lengths.map(sec).join(" → ");
      el.nextElementSibling.textContent = customLabel(el.dataset.custom);
    }
  }

  /* ---------- Einstellungen ---------- */
  const customLabel = (k) => (k === "tries" ? String(cfg.custom.tries) : k === "first" ? sec(cfg.custom.first) : `× ${cfg.custom.grow.toLocaleString(window.getLanguage())}`);
  function setup(g) {
    dropStreak(g);
    stopRound(g);
    g.phase = "setup";
    g.busy = false;
    everyone(g).forEach((p) => { p.score = 0; p.last = 0; p.right = 0; p.st = ""; p.out = false; });
    if (!library.some((p) => p.name === cfg.source)) cfg.source = "";
    const on = (x) => `class="${x ? "active" : ""}" aria-pressed="${!!x}"`;
    const seg = (key, vals) => `<div class="quiz-seg">${vals.map(([v, l]) => `<button type="button" data-set="${key}" data-val="${v}" ${on(cfg[key] === v)}>${esc(l)}</button>`).join("")}</div>`;
    const chips = (key, vals) => `<div class="sl-chips">${vals.map(([v, l]) => `<button type="button" data-toggle="${key}" data-val="${v}" ${on(cfg[key].includes(v))}>${esc(l)}</button>`).join("")}</div>`;
    const songless = cfg.mode === "songless", online = cfg.from !== "mine";
    const friends = g.players.length > 0;
    const range = (k, label, min, max, step) => `<label class="sl-range"><span>${esc(tr(label))}</span><input type="range" min="${min}" max="${max}" step="${step}" value="${cfg.custom[k]}" data-custom="${k}"><b>${esc(customLabel(k))}</b></label>`;
    const check = (k, label) => `<label class="sl-check"><input type="checkbox" data-custom="${k}"${cfg.custom[k] ? " checked" : ""}><span>${esc(tr(label))}</span></label>`;
    g.body.innerHTML = `<div class="quiz-setup">
      <header><h2>${esc(tr("Musik-Quiz"))}</h2><p>${esc(songless ? tr("Hör einen winzigen Schnipsel und errate den Song. Mit jedem Fehlversuch hörst du mehr.") : tr("Welcher Song läuft? Schnell und richtig gibt am meisten Punkte."))}</p></header>
      <div class="quiz-opts">
        ${seg("mode", [["songless", "Songless"], ["four", tr("Vier Antworten")]])}
        <div><span>${esc(tr("Songs aus"))}</span>${seg("from", [["mine", tr("Meine Musik")], ["genres", tr("Genres")], ["artists", tr("Interpreten")]])}
          ${cfg.from === "mine" ? `<select data-source aria-label="${esc(tr("Songs aus"))}"><option value="">${esc(tr("Ganze Bibliothek"))}</option>${library.map((p) => `<option${p.name === cfg.source ? " selected" : ""}>${esc(p.name)}</option>`).join("")}</select>` : ""}
          ${cfg.from === "genres" ? `${chips("genres", Object.entries(window.ResonGenres).map(([k, v]) => [k, tr(v[0])]))}<button type="button" class="sl-link" data-do="genresAll">${esc(cfg.genres.length ? tr("Alle abwählen") : tr("Alle auswählen"))}</button>` : ""}
          ${cfg.from === "artists" ? `<div class="sl-search"><input id="slArtist" type="search" autocomplete="off" spellcheck="false" placeholder="${esc(tr("Interpret suchen …"))}" aria-label="${esc(tr("Interpret suchen …"))}"><div class="sl-found"></div></div>
            <div class="sl-chips">${cfg.artists.map((a, i) => `<button type="button" class="active" data-artist="${i}" data-icon="x" aria-label="${esc(tr("{name} entfernen", { name: a.name }))}"><span>${esc(a.name)}</span></button>`).join("")}</div>` : ""}</div>
        ${songless ? `<div><span>${esc(tr("Schwierigkeit"))}</span>${seg("level", [...Object.entries(R.LEVELS).map(([k, l]) => [k, tr(l.label)]), ["custom", tr("Eigene")]])}
          <p class="sl-note"><span data-lengths>${esc(R.level(cfg).lengths.map(sec).join(" → "))}</span>${R.level(cfg).random && cfg.level !== "custom" ? ` · ${esc(tr("irgendwo im Song"))}` : ""}${!R.level(cfg).suggest && cfg.level !== "custom" ? ` · ${esc(tr("ohne Vorschläge"))}` : ""}</p>
          ${cfg.level === "custom" ? `<div class="sl-custom">${range("tries", "Versuche", 1, 8, 1)}${range("first", "Erster Schnipsel", 0.2, 10, 0.1)}${range("grow", "Wird länger", 1.1, 3, 0.1)}${check("random", "Irgendwo im Song statt am Anfang")}${check("suggest", "Vorschläge beim Tippen")}${check("hints", "Hinweise")}</div>` : ""}</div>
          <div><span>${esc(tr("Erraten"))}</span>${seg("ask", [["title", tr("Titel")], ["artist", tr("Interpret")]])}</div>` : `<div><span>${esc(tr("Zeit pro Frage"))}</span>${seg("secs", [[8, "8 s"], [15, "15 s"], [25, "25 s"]])}</div>`}
        ${songless && !friends ? "" : `<div><span>${esc(tr("Fragen"))}</span>${seg("rounds", [[5, "5"], [10, "10"], [20, "20"]])}</div>`}
        ${online ? `<details class="sl-more"${cfg.decades.length || cfg.noExplicit ? " open" : ""}><summary>${esc(tr("Mehr Filter"))}</summary>
          ${chips("decades", [1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020].map((y) => [y, tr("{y}er", { y: y < 2000 ? y - 1900 : y })]))}
          <label class="sl-check"><input type="checkbox" data-check="noExplicit"${cfg.noExplicit ? " checked" : ""}><span>${esc(tr("Songs mit anstößigen Texten weglassen"))}</span></label></details>` : ""}
        <button type="button" class="btn-primary quiz-go" data-do="start">${esc(friends ? tr("Mit {n} Freunden starten", { n: g.players.length }) : tr("Spielen"))}</button>
      </div>
      <aside class="quiz-side">${songless && stats.played ? statsHtml() : ""}
      ${g.room ? `<details class="quiz-room"${friends ? " open" : ""}><summary class="btn-secondary">${esc(tr("Mit Freunden spielen"))}</summary><img src="${esc(g.room.qr)}" width="180" height="180" alt="${esc(tr("QR-Code zum Mitraten"))}">
        <p>${esc(tr("Code im selben WLAN scannen, Namen eingeben, fertig. Ohne Mitspieler rätst du allein."))}</p><ul class="quiz-names">${g.players.map((p) => `<li>${esc(p.name)}</li>`).join("")}</ul></details>` : ""}</aside>
    </div>`;
    window.hydrateIcons(g.body);
    share(g, { phase: "lobby" });
  }
  function statsHtml() {
    const max = Math.max(1, ...stats.dist.map((x) => x || 0));
    const cell = (v, l) => `<div><b>${v}</b><span>${esc(tr(l))}</span></div>`;
    return `<div class="sl-stats"><div class="sl-nums">${cell(stats.played, "Songs")}${cell(Math.round((stats.won / stats.played) * 100) + " %", "erraten")}${cell(stats.streak, "Serie")}${cell(stats.best, "Rekord")}</div>
      <ol aria-label="${esc(tr("Erraten im Versuch"))}">${Array.from({ length: Math.max(stats.dist.length, 3) }, (_, i) => `<li><i style="--w:${(stats.dist[i] || 0) / max}"></i><b>${stats.dist[i] || 0}</b></li>`).join("")}</ol>
      <button type="button" class="sl-link" data-do="resetStats">${esc(tr("Statistik zurücksetzen"))}</button></div>`;
  }
  let searchTimer = 0;
  function searchArtists(g, el) {
    clearTimeout(searchTimer);
    const q = el.value.trim(), box = $(g, ".sl-found");
    if (q.length < 2) { box.textContent = ""; return; }
    searchTimer = setTimeout(async () => {
      let html;
      try {
        const found = await Songs.findArtists(q);
        if (!el.isConnected || el.value.trim() !== q) return; // inzwischen weitergetippt
        g.found = found;
        html = found.map((a, i) => `<button type="button" data-pick="${i}"><img src="${esc(a.picture)}" alt="" width="36" height="36"><span>${esc(a.name)}</span><small>${esc(tr("{n} Fans", { n: a.fans.toLocaleString(window.getLanguage()) }))}</small></button>`).join("") || `<p>${esc(tr("Niemanden gefunden."))}</p>`;
      } catch (err) { html = `<p>${esc(tr(String(err.message || err)))}</p>`; }
      if (box.isConnected) box.innerHTML = html;
    }, 300);
  }

  /* ---------- Runden (beide Spielarten) ---------- */
  async function start(g) {
    if (g.busy) return;
    if (cfg.from === "genres" && !cfg.genres.length) return showToast(tr("Wähle mindestens ein Genre."));
    if (cfg.from === "artists" && !cfg.artists.length) return showToast(tr("Füge mindestens einen Interpreten hinzu."));
    g.busy = true;
    g.four = cfg.mode === "four";
    g.lv = g.four ? { ...R.LEVELS.normal, random: true } : R.level(cfg);
    g.match = g.four || g.players.length > 0; // sonst endlos
    g.stages = g.lv.lengths.length;
    g.round = 0;
    const btn = $(g, ".quiz-go"), run = g.run;
    btn.disabled = true;
    btn.textContent = tr("Songs werden geladen …");
    try {
      g.pool = Songs.createPool(cfg, g.lv.depth);
      await g.pool.ready();
      if (game !== g || g.run !== run) return;
      g.coming = null;
      prepare(g);
      next(g);
    } catch (err) {
      if (game !== g || g.run !== run) return;
      showToast(tr(String(err.message || err)));
      setup(g);
    }
  }
  // Der naechste Song laedt schon waehrend der Runde: kein Warten danach.
  function prepare(g) {
    g.coming = g.pool.next(g.four ? cfg.secs + 8 : FULL, g.lv.random);
    g.coming.catch(() => {});
  }

  async function next(g) {
    if (g.phase !== "setup" && g.phase !== "reveal") return;
    stopRound(g);
    // Freunde sind mitten im endlosen Spiel dazugekommen: ab jetzt um Punkte.
    if (!g.match && g.players.length) { g.match = true; g.round = 0; everyone(g).forEach((p) => { p.score = 0; p.right = 0; }); }
    if (g.match && g.round >= cfg.rounds) return finish(g);
    const run = g.run;
    g.phase = "loading";
    let got;
    g.body.classList.add("quiz-wait");
    try { got = await g.coming; } catch (err) {
      if (game !== g || g.run !== run) return;
      showToast(tr(String(err.message || err)));
      return setup(g);
    } finally { g.body.classList.remove("quiz-wait"); }
    if (game !== g || g.run !== run) return;
    prepare(g);
    g.round++;
    g.song = got.song;
    g.player.clip = got.clip;
    g.stage = 0;
    g.marks = [];
    everyone(g).forEach((p) => { p.last = 0; p.st = ""; p.out = false; p.choice = null; });
    if (g.four) question(g); else guessRound(g);
  }

  const topBar = (g) => `<div class="quiz-top"><button type="button" class="sl-link" data-do="setup" data-icon="chevron-left"><span>${esc(tr("Einstellungen"))}</span></button>
    <span>${esc(g.match ? tr("Frage {a} von {b}", { a: g.round, b: cfg.rounds }) : tr("Song {n}", { n: g.round }))}</span>${g.match ? "" : `<span class="sl-streak">${esc(tr("Serie {n}", { n: stats.streak }))}</span>`}<span class="quiz-count" aria-live="polite"></span>
    <label class="sl-vol" data-icon="volume-2"><input type="range" min="0" max="100" value="${Math.round(volumePos * 100)}" data-volume aria-label="${esc(tr("Lautstärke"))}"></label></div>`;

  /* Ring: ein Bogen je Versuch. Offene Boegen sind hell, darueber laeuft der
     Fortschritt. Gleich grosse Boegen, sonst waere "0,4 s" unsichtbar. */
  function ring(g, n) {
    const arc = (cls, i) => `<circle class="${cls}" cx="60" cy="60" r="54" pathLength="${n}" stroke-dasharray="0 ${n}" stroke-dashoffset="${-(i + 0.04)}"/>`;
    return `<svg viewBox="0 0 120 120" aria-hidden="true">${Array.from({ length: n }, (_, i) => arc("arc", i) + arc("run", i)).join("")}</svg>`;
  }
  function paintArcs(g) {
    const len = g.lv.lengths, t = g.player.time, n = len.length;
    g.body.querySelectorAll(".run").forEach((c, i) => {
      const from = i ? len[i - 1] : 0, part = Math.min(Math.max((t - from) / ((len[i] - from) || 1), 0), 1);
      const dash = `${(part * 0.92).toFixed(3)} ${n}`;
      if (c.getAttribute("stroke-dasharray") !== dash) c.setAttribute("stroke-dasharray", dash);
    });
  }
  function paintPlay(g) {
    if (g.four || !$(g, ".sl")) return;
    const b = $(g, "[data-do=play]"), on = g.player.playing;
    $(g, ".sl").classList.toggle("playing", on);
    b.setAttribute("aria-label", on ? tr("Stopp") : tr("Abspielen"));
    b.querySelector(".sl-ic").innerHTML = icon(on ? "pause" : "play");
    const draw = () => { if (game !== g) return; paintArcs(g); if (g.player.playing) g.pacer.next(draw); };
    draw();
  }

  /* ---------- Songless ---------- */
  function guessRound(g) {
    g.phase = "guess";
    g.tried = new Set();
    g.picked = null;
    const n = g.stages;
    g.body.innerHTML = `<div class="quiz-round sl">${topBar(g)}
      <div class="quiz-dial">${ring(g, n)}<button type="button" class="sl-play" data-do="play"><span class="sl-ic"></span><b></b></button><img alt=""></div>
      <p class="quiz-ask" aria-live="polite"></p>
      <div class="sl-hints"></div>
      <form class="sl-form"><div class="sl-field"><input id="slGuess" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="slList" placeholder="${esc(cfg.ask === "artist" ? tr("Von wem ist das?") : tr("Wie heißt der Song?"))}" aria-label="${esc(cfg.ask === "artist" ? tr("Von wem ist das?") : tr("Wie heißt der Song?"))}"><ul id="slList" class="sl-list" role="listbox" hidden></ul></div>
        <div class="quiz-btns"><button type="button" class="btn-secondary" data-do="skip"></button><button type="submit" class="btn-primary">${esc(tr("Raten"))}</button></div></form>
      <ol class="sl-tries"></ol><div class="quiz-after"></div></div>`;
    window.hydrateIcons(g.body);
    if (g.players.length) invoke("quiz_titles", { titles: titles(g).slice(0, 800) }).catch(() => {});
    paintPlay(g);
    stage(g);
    if (matchMedia("(pointer: fine)").matches) $(g, "#slGuess").focus();
  }
  // Neuer, laengerer Schnipsel
  function stage(g) {
    g.timers.forEach(clearTimeout);
    g.timers = [];
    everyone(g).forEach((p) => { if (!p.out) p.st = ""; });
    paintGuess(g);
    g.player.play(g.lv.lengths[g.stage]);
    if (g.players.length) later(g, (GUESS_SECS + g.lv.lengths[g.stage]) * 1000, () => advance(g));
    shareGuess(g);
  }
  const shareGuess = (g) => share(g, { phase: "guess", round: g.round, total: cfg.rounds, stage: g.stage, stages: g.stages, secs: GUESS_SECS + g.lv.lengths[g.stage], ask: cfg.ask, suggest: g.lv.suggest });
  function replay(g) {
    if (g.phase !== "guess" && g.phase !== "reveal") return;
    if (g.player.playing) g.player.stop();
    else g.player.play(g.phase === "reveal" ? FULL : g.lv.lengths[g.stage]);
  }

  const HINT = { year: "Jahr", genre: "Genre", album: "Album", artist: "Interpret", title: "Titel", letters: "Buchstaben" };
  function paintGuess(g) {
    const len = g.lv.lengths, me = g.me, waiting = me.out || me.st;
    g.body.querySelectorAll(".arc").forEach((c, i) => {
      c.setAttribute("stroke-dasharray", `0.92 ${len.length}`);
      c.classList.toggle("open", i <= g.stage);
    });
    $(g, ".sl-play b").textContent = sec(len[g.stage]);
    $(g, ".sl-hints").innerHTML = R.hints(g.song, g.stage, g.lv, cfg.ask).map(([k, v]) => (k === "cover" ? `<img src="${esc(v)}" alt="${esc(tr("Unscharfes Cover"))}">` : `<span${k === "letters" ? ' class="sl-letters"' : ""}><small>${esc(tr(HINT[k]))}</small>${esc(v)}</span>`)).join("");
    const last = g.stage === len.length - 1;
    $(g, "[data-do=skip]").textContent = last ? tr("Auflösen") : tr("Überspringen (+{s})", { s: sec(len[g.stage + 1] - len[g.stage]) });
    $(g, ".sl-form").classList.toggle("off", !!waiting);
    g.body.querySelectorAll(".sl-form input, .sl-form button").forEach((x) => { x.disabled = !!waiting; });
    // Mit Freunden am Bildschirm nichts verraten, was andere abschreiben koennten.
    $(g, ".sl-tries").innerHTML = len.map((s, i) => {
      const m = g.marks[i], text = !m ? "" : m.st === "skip" ? tr("Übersprungen") : g.players.length ? (m.st === "right" ? tr("Richtig") : tr("Falsch")) : m.text;
      return `<li class="${m ? m.st : i === g.stage ? "now" : ""}"><span>${esc(text)}</span>${m && m.st === "near" && !g.players.length ? `<em>${esc(tr("Interpret stimmt"))}</em>` : ""}<small>${sec(s)}</small></li>`;
    }).join("");
    if (g.players.length) {
      const open = everyone(g).filter((p) => !p.out && !p.st).length;
      $(g, ".quiz-count").textContent = open ? tr("Noch {n} am Raten", { n: open }) : "";
      $(g, ".quiz-ask").textContent = me.out && me.last ? tr("Richtig! +{n} Punkte", { n: me.last }) : me.st ? tr("Warte auf die anderen …") : "";
    }
  }

  /* Vorschlaege: alle bekannten Songs, nicht nur die, die drankommen. */
  function titles(g) {
    if (cfg.ask === "artist") {
      const seen = new Set();
      return g.pool.known.filter((x) => x.artist && !seen.has(R.tight(x.artist)) && seen.add(R.tight(x.artist))).map((x) => [x.artist, ""]);
    }
    return g.pool.known.map((x) => [x.clean, x.artist]);
  }
  function suggest(g, el) {
    g.picked = null;
    const q = R.norm(el.value), box = $(g, ".sl-list");
    if (!g.lv.suggest || !el.value.trim()) return closeList(g);
    const hits = [];
    for (const [a, b] of titles(g)) {
      const x = R.norm(a), y = R.norm(b);
      const w = x.startsWith(q) ? 0 : x.includes(" " + q) ? 1 : x.includes(q) ? 2 : y.includes(q) || `${y} ${x}`.includes(q) ? 3 : 9;
      if (w < 9) hits.push([w, a, b]);
    }
    hits.sort((m, n) => m[0] - n[0] || m[1].length - n[1].length);
    box.innerHTML = hits.slice(0, 7).map(([, a, b], i) => `<li id="slOpt${i}" role="option" aria-selected="false" data-a="${esc(a)}" data-b="${esc(b)}"><b>${esc(a)}</b><small>${esc(b)}</small></li>`).join("");
    box.hidden = !hits.length;
    el.setAttribute("aria-expanded", String(!!hits.length));
    el.removeAttribute("aria-activedescendant");
  }
  function closeList(g) {
    const box = $(g, ".sl-list");
    if (!box) return;
    box.hidden = true;
    $(g, "#slGuess").setAttribute("aria-expanded", "false");
  }
  function move(g, step) {
    const all = [...g.body.querySelectorAll(".sl-list li")], i = all.findIndex((x) => x.classList.contains("on"));
    const to = (i + step + (i < 0 && step < 0 ? 1 : 0) + all.length) % all.length;
    all.forEach((x, j) => { x.classList.toggle("on", j === to); x.setAttribute("aria-selected", String(j === to)); });
    $(g, "#slGuess").setAttribute("aria-activedescendant", all[to].id);
    all[to].scrollIntoView({ block: "nearest" });
  }
  function choose(g, li) {
    const el = $(g, "#slGuess");
    el.value = li.dataset.a;
    g.picked = { text: li.dataset.a, by: li.dataset.b };
    closeList(g);
    el.focus();
  }
  function typed(g) {
    const el = $(g, "#slGuess"), text = el ? el.value.trim() : "";
    if (g.phase !== "guess") return;
    if (!text) return el.focus();
    const guess = g.picked && g.picked.text === text ? g.picked : { text };
    const key = R.tight(text) + "|" + R.tight(guess.by);
    if (g.tried.has(key)) { showToast(tr("Das hast du schon probiert.")); return el.select(); } // kostet keinen Versuch
    g.tried.add(key);
    closeList(g);
    el.value = "";
    g.picked = null;
    tryGuess(g, 0, guess);
  }

  // guess = null heisst uebersprungen
  function tryGuess(g, n, guess) {
    const p = everyone(g).find((x) => x.n === n);
    if (g.phase !== "guess" || !p || p.out || p.st) return;
    const known = new Set(titles(g).map((x) => R.tight(x[0])));
    p.st = guess ? R.judge(guess, g.song, { ask: cfg.ask, tol: g.lv.tol, known }) : "skip";
    if (p === g.me) g.marks[g.stage] = { st: p.st, text: guess ? (guess.by ? `${guess.text} – ${guess.by}` : guess.text) : "" };
    if (p.st === "right") {
      p.out = true;
      p.right++;
      p.last = R.stagePoints(g.stage, g.stages);
      p.score += p.last;
    }
    if (!g.players.length) {
      if (p.st === "right") return reveal(g, true);
      return advance(g);
    }
    paintGuess(g);
    shareGuess(g);
    if (everyone(g).every((x) => x.out || x.st)) later(g, 700, () => advance(g));
  }
  function advance(g) {
    if (g.phase !== "guess") return;
    if (!g.me.out && !g.marks[g.stage]) g.marks[g.stage] = { st: "skip", text: "" };
    if (g.stage >= g.stages - 1 || everyone(g).every((p) => p.out)) return reveal(g, g.me.last > 0);
    g.stage++;
    stage(g);
    const el = $(g, "#slGuess");
    if (!el.disabled && matchMedia("(pointer: fine)").matches) el.focus();
  }

  function count(g, won) {
    stats.played++;
    if (won) {
      stats.won++;
      stats.streak++;
      stats.best = Math.max(stats.best, stats.streak);
      stats.dist[g.stage] = (stats.dist[g.stage] || 0) + 1;
    } else stats.streak = 0;
    save(STATS_KEY, stats);
  }
  // Mitten im Song gehen, nachdem schon geraten wurde, rettet die Serie nicht.
  function dropStreak(g) { if (g.phase === "guess" && !g.players.length && g.stage > 0) count(g, false); }

  const board = (g, max) => R.ranking(everyone(g)).slice(0, max).map((p, i) => `<li${p === g.me ? ' class="me"' : ""} style="--i:${i}"><b>${i + 1}</b><span>${esc(p.name)}</span>${p.last ? `<em>+${p.last}</em>` : ""}<strong>${p.score}</strong></li>`).join("");
  const shareReveal = (g, extra) => share(g, { phase: "reveal", round: g.round, total: cfg.rounds, title: g.song.clean, artist: g.song.artist, cover: g.song.cover, ...extra });

  function reveal(g, won) {
    if (g.phase !== "guess") return;
    g.timers.forEach(clearTimeout);
    g.timers = [];
    if (!g.players.length) {
      count(g, won);
      $(g, ".sl-streak").textContent = tr("Serie {n}", { n: stats.streak });
    }
    g.phase = "reveal";
    const s = g.song, box = $(g, ".sl"), last = g.match && g.round >= cfg.rounds;
    box.classList.add("revealed", won ? "won" : "lost");
    $(g, ".quiz-dial img").src = s.cover || coverFor(null);
    $(g, ".quiz-ask").textContent = won ? (g.players.length ? tr("Richtig! +{n} Punkte", { n: g.me.last }) : [tr("Sofort erkannt!"), tr("Stark!"), tr("Richtig!")][Math.min(g.stage, 2)]) : tr("Das war:");
    $(g, ".sl-hints").innerHTML = `<div class="sl-song"><b>${esc(s.clean)}</b><span>${esc([s.artist, s.album, s.year].filter(Boolean).join(" · "))}</span></div>`;
    $(g, ".sl-form").remove();
    $(g, ".quiz-count").textContent = "";
    if (g.players.length) $(g, ".sl-tries").outerHTML = `<ol class="quiz-board">${board(g, 5)}</ol>`;
    else paintTries(g);
    $(g, ".quiz-after").innerHTML = `<div class="quiz-btns">${g.players.length ? "" : `<button type="button" class="btn-secondary" data-do="listen">${esc(s.url ? tr("Ganz anhören") : tr("In Reson suchen"))}</button><button type="button" class="btn-secondary" data-do="copy">${esc(tr("Ergebnis kopieren"))}</button>`}<button type="button" class="btn-primary" data-do="next">${esc(last ? tr("Ergebnis") : tr("Nächster Song"))}</button></div>`;
    g.player.play(FULL);
    shareReveal(g);
    if (g.players.length) later(g, 12000, () => next(g));
    else $(g, "[data-do=next]").focus({ preventScroll: true });
  }
  const squares = (g) => g.lv.lengths.map((_, i) => (g.marks[i] ? g.marks[i].st : ""));
  function paintTries(g) { $(g, ".sl-tries").outerHTML = `<div class="sl-squares" role="img" aria-label="${esc(tr("{a} von {b} Versuchen", { a: g.marks.length, b: g.stages }))}">${squares(g).map((x) => `<i class="${x}"></i>`).join("")}</div>`; }
  async function copyResult(g) {
    const mark = { right: "🟩", near: "🟨", wrong: "🟥", skip: "⬛", "": "⬜" };
    const won = g.marks.some((m) => m && m.st === "right");
    const text = `Reson Songless · ${tr(g.lv.label)}\n${squares(g).map((x) => mark[x]).join("")} ${won ? g.stage + 1 : "X"}/${g.stages}\n${g.song.artist} – ${g.song.clean}`;
    try { await navigator.clipboard.writeText(text); showToast(tr("Kopiert")); } catch (_) { showToast(tr("Kopieren hat nicht geklappt.")); }
  }

  /* ---------- Vier Antworten ---------- */
  function question(g) {
    const q = g.q = R.options(g.song, g.pool.known);
    if (!q) { showToast(tr("Dafür braucht es mindestens 4 verschiedene Songs.")); return setup(g); }
    g.phase = "question";
    g.startedAt = performance.now();
    g.body.innerHTML = `<div class="quiz-round running">${topBar(g)}
      <div class="quiz-dial" style="--secs:${cfg.secs}s"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54"/><circle class="t" cx="60" cy="60" r="54" pathLength="1"/></svg>
        <div class="quiz-eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div><img alt=""></div>
      <p class="quiz-ask" aria-live="polite">${esc(tr("Welcher Song ist das?"))}</p>
      <div class="quiz-answers">${q.options.map((o, i) => `<button type="button" data-opt="${i}"><kbd>${i + 1}</kbd><span>${esc(o)}</span></button>`).join("")}</div>
      <div class="quiz-after"></div></div>`;
    window.hydrateIcons(g.body);
    g.player.play(cfg.secs + 8);
    share(g, { phase: "question", round: g.round, total: cfg.rounds, secs: cfg.secs, options: q.options });
    later(g, cfg.secs * 1000, () => revealFour(g));
  }
  function answer(g, n, choice) {
    const p = everyone(g).find((x) => x.n === n);
    if (g.phase !== "question" || !p || p.out || p.choice !== null || !(choice >= 0 && choice < 4)) return;
    p.choice = choice;
    if (choice === g.q.answer) { p.last = R.points(performance.now() - g.startedAt, cfg.secs * 1000); p.score += p.last; p.right++; }
    if (!n) g.body.querySelectorAll("[data-opt]").forEach((b, i) => { b.disabled = true; b.classList.toggle("mine", i === choice); });
    const open = everyone(g).filter((x) => !x.out && x.choice === null).length;
    if (g.players.length) $(g, ".quiz-count").textContent = open ? tr("Noch {n} am Raten", { n: open }) : "";
    if (!open) revealFour(g);
  }
  function revealFour(g) {
    if (g.phase !== "question") return;
    g.timers.forEach(clearTimeout);
    g.timers = [];
    g.phase = "reveal";
    const box = $(g, ".quiz-round");
    box.classList.remove("running");
    box.classList.add("revealed");
    $(g, ".quiz-dial img").src = g.song.cover || coverFor(null);
    box.querySelectorAll("[data-opt]").forEach((b, i) => { b.disabled = true; b.classList.add(i === g.q.answer ? "right" : "wrong"); });
    $(g, ".quiz-ask").textContent = g.me.choice === null ? tr("Zeit um!") : g.me.last ? tr("Richtig! +{n} Punkte", { n: g.me.last }) : tr("Leider falsch");
    $(g, ".quiz-after").innerHTML = `${g.players.length ? `<ol class="quiz-board">${board(g, 5)}</ol>` : `<p class="quiz-score">${esc(tr("{n} Punkte", { n: g.me.score }))}</p>`}
      <button type="button" class="btn-primary" data-do="next">${esc(g.round >= cfg.rounds ? tr("Ergebnis") : tr("Weiter"))}</button>`;
    shareReveal(g, { options: g.q.options, answer: g.q.answer });
    later(g, 7000, () => next(g));
  }

  /* ---------- Endstand ---------- */
  function finish(g) {
    g.phase = "end";
    const all = R.ranking(everyone(g));
    all.forEach((p) => { p.last = 0; });
    g.body.innerHTML = `<div class="quiz-end"><h2>${esc(!g.players.length ? tr("{n} Punkte", { n: g.me.score }) : all[0] === g.me ? tr("Du gewinnst!") : tr("{name} gewinnt!", { name: all[0].name }))}</h2>
      <p>${esc(tr("Du hattest {a} von {b} richtig.", { a: g.me.right, b: cfg.rounds }))}</p>
      ${g.players.length ? `<ol class="quiz-board">${board(g, 10)}</ol>` : ""}
      <div class="quiz-btns"><button type="button" class="btn-secondary" data-do="setup">${esc(tr("Einstellungen"))}</button><button type="button" class="btn-primary" data-do="start">${esc(tr("Nochmal"))}</button></div></div>`;
    share(g, { phase: "end" });
  }

  if (T) {
    T.event.listen("quiz-join", ({ payload }) => {
      const g = game;
      if (!g || g.players.some((p) => p.n === payload.n)) return;
      // Mitten in einem Song: erst ab dem naechsten dabei.
      g.players.push({ n: payload.n, name: payload.name, score: 0, right: 0, last: 0, choice: null, st: "", out: g.phase !== "setup" });
      if (g.phase === "setup") setup(g);
    });
    T.event.listen("quiz-answer", ({ payload: a }) => {
      if (!game || game.round !== a.round) return;
      if (a.choice !== undefined) answer(game, a.n, a.choice);
      else if (a.stage === game.stage) tryGuess(game, a.n, a.guess && a.guess.trim() ? { text: a.guess, by: a.by || "" } : null);
    });
  }

  window.ResonQuiz = { open };
})();
