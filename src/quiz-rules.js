/* ===== Musik-Quiz: Regeln =====
   Reine Logik ohne Oberflaeche (scripts/quiz.test.mjs): wann ein Tipp stimmt,
   wie Titel bereinigt werden, Schwierigkeit, Punkte, Fragen. */
(function () {
  "use strict";
  /* Gross/Klein, Akzente, Apostrophe und Satzzeichen zaehlen nicht. Alle
     Schriften bleiben erhalten: nur a-z zu behalten machte koreanische und
     japanische Titel unerratbar. */
  function norm(s) {
    const raw = String(s || "").toLowerCase().trim();
    const n = raw.normalize("NFKD").replace(/\p{M}+/gu, "").replace(/ß/g, "ss").replace(/\$/g, "s").replace(/['’‘`´]/g, "")
      .replace(/[&+]/g, " and ").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    return n || raw; // Titel nur aus Zeichen ("÷")
  }
  const tight = (s) => norm(s).replace(/^(the|a|der|die|das) (?=.)/, "").replace(/ /g, "");

  const EXTRA = "remaster(?:ed)?|version|mix|edit|live|mono|stereo|bonus|deluxe|remix|instrumental|anniversary|edition|single|explicit|radio|album|acoustic|extended|original|soundtrack|motion picture|from|theme|official|offizielles?|video|visuali[sz]er|audio|lyrics?|hd|hq|4k|prod|feat|ft|with|featuring";
  const EXTRA_WORD = new RegExp(`\\b(?:${EXTRA})\\b`, "i");
  /* "Artist - Song (Official Video)" -> "Song". Wortgrenzen sind wichtig:
     ohne sie steckt "live" auch in "Alive" und "Oliver". */
  function cleanTitle(title, artist) {
    let s = String(title || "").replace(/[([{][^()[\]{}]*[)\]}]/g, (m) => (EXTRA_WORD.test(m) ? " " : m)).replace(/\s\|\s.*$/, "");
    const parts = s.split(/\s+[-–—]\s+/).map((x) => x.trim()).filter(Boolean);
    const names = [artist, ...artistParts(artist)].map(tight).filter(Boolean);
    const isName = (x) => names.includes(tight(x)) || names.includes(tight(x.replace(/\s(?:feat|ft)\b.*$/i, "")));
    // Nur einmal abziehen: manche Songs heissen wie ihr Interpret.
    if (parts.length > 1 && isName(parts[0])) parts.shift();
    else if (parts.length > 1 && isName(parts[parts.length - 1])) parts.pop();
    while (parts.length > 1 && EXTRA_WORD.test(parts[parts.length - 1])) parts.pop();
    s = parts.join(" - ").replace(/\s(?:feat|ft|featuring)\b\.?\s.*$/i, "").replace(/\s+/g, " ").trim();
    return s || String(title || "");
  }
  /* "Bausa & Apache 207": jeder Einzelne zaehlt. Bewusst nicht an "and"
     trennen, sonst zerfaellt "Simon and Garfunkel". */
  const artistParts = (a) => String(a || "").split(/,|;|&|\bfeat\b\.?|\bft\b\.?|\s+x\s+|\bvs\b\.?/i).map((x) => x.trim()).filter((x) => x.length > 1);

  function distance(a, b) {
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[b.length];
  }
  const digits = (s) => s.replace(/[^\p{N}]/gu, "");
  /* Tippfehler verzeihen, aber nie eine andere Zahl ("1989" ist nicht "1999")
     und nie einen anderen Titel, den es wirklich gibt (known). */
  function close(guess, target, tol, known) {
    const g = tight(guess), t = tight(target);
    if (!g || !t) return false;
    if (g === t) return true;
    if (digits(g) !== digits(t) || (known && known.has(g))) return false;
    const a = [...g], b = [...t], allow = Math.floor(Math.max(a.length, b.length) * tol);
    return allow > 0 && Math.min(a.length, b.length) > 3 && distance(a, b) <= allow;
  }
  const isArtist = (guess, artist, tol) => [artist, ...artistParts(artist)].some((p) => close(guess, p, tol));
  const sameArtist = (a, b) => [a, ...artistParts(a)].some((p) => isArtist(p, b, 0));

  /* guess = { text, by }. by steht nur bei einem angetippten Vorschlag: dann
     muss auch der Interpret stimmen, sonst zaehlte "Hello" von Lionel Richie
     fuer "Hello" von Adele. */
  function judge(guess, song, { ask = "title", tol = 0.18, known } = {}) {
    if (ask === "artist") return isArtist(guess.text, song.artist, tol) ? "right" : "wrong";
    const near = isArtist(guess.text, song.artist, 0.1) || (guess.by && sameArtist(guess.by, song.artist));
    // "Adele Hello" oder "Hello - Adele" mitgetippt: Namen abziehen.
    const text = norm(guess.text);
    const tries = [guess.text, cleanTitle(guess.text, song.artist)];
    for (const p of artistParts(song.artist).map(norm)) {
      if (text.startsWith(p + " ")) tries.push(text.slice(p.length));
      if (text.endsWith(" " + p)) tries.push(text.slice(0, -p.length));
    }
    // "YE - KING": steht der Interpret anders im Titel als im Feld, reicht der hintere Teil.
    const want = [song.clean, song.title, song.clean.split(" - ").pop()];
    const hit = tries.some((x) => want.some((w) => close(x, w, tol, known)));
    if (hit && (!guess.by || sameArtist(guess.by, song.artist))) return "right";
    return near ? "near" : "wrong";
  }

  /* ---------- Schwierigkeit ---------- */
  const LEVELS = {
    chill: { label: "Einfach", lengths: [3, 5, 8, 12, 20, 30], hints: "full", suggest: true, depth: 12, tol: 0.26 },
    normal: { label: "Normal", lengths: [1, 2, 4, 7, 11, 16], hints: "some", suggest: true, depth: 25, tol: 0.18 },
    hard: { label: "Schwierig", lengths: [1, 2, 4, 8], random: true, hints: "", suggest: true, depth: 50, tol: 0.12 },
    extreme: { label: "Extrem", lengths: [0.4, 1, 2.5], random: true, hints: "", suggest: false, depth: 100, tol: 0.1 },
  };
  function level(cfg) {
    if (LEVELS[cfg.level]) return LEVELS[cfg.level];
    const c = cfg.custom, lengths = [];
    for (let i = 0, v = c.first; i < c.tries; i++, v *= c.grow) lengths.push(Math.round(Math.min(30, v) * 10) / 10);
    return { label: "Eigene", lengths, random: c.random, hints: c.hints ? "full" : "", suggest: c.suggest, depth: 30, tol: 0.18 };
  }

  /* Hinweise in fester Reihenfolge, nur was es zu diesem Song gibt - und nie
     das, was erraten werden soll. */
  function hints(song, stage, lv, ask) {
    if (!lv.hints || !stage) return [];
    const other = ask === "artist" ? ["title", song.clean] : ["artist", song.artist];
    const target = ask === "artist" ? song.artist : song.clean;
    const album = song.album && !norm(song.album).includes(norm(target)) && !/\bsingle\b/i.test(song.album) ? song.album : "";
    const facts = [["year", song.year], ["genre", song.genre], ["album", album]].filter((x) => x[1]);
    if (lv.hints === "some") return [...(stage >= 2 ? facts.slice(0, 1) : []), ...(stage >= 4 && other[1] ? [other] : [])];
    const all = [...facts.slice(0, 2), ["cover", song.cover], other, ["letters", [...target].map((c, i, a) => (/[\p{L}\p{N}]/u.test(c) && i && /[\p{L}\p{N}'’]/u.test(a[i - 1]) ? "_" : c)).join("")]];
    return all.filter((x) => x[1]).slice(0, stage);
  }

  /* ---------- Punkte und Fragen ---------- */
  const stagePoints = (stage, stages) => Math.round((100 * (stages - stage)) / stages) * 10;
  const points = (ms, limitMs) => 500 + Math.round((1 - Math.min(Math.max(ms / limitMs, 0), 1)) * 50) * 10;
  const ranking = (players) => players.slice().sort((a, b) => b.score - a.score || a.n - b.n);
  function shuffled(list, rnd = Math.random) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  /* Derselbe Song in zwei Playlists oder Fassungen zaehlt einmal. Der
     Interpret gehoert dazu: "Hello" gibt es von mehreren. */
  function unique(songs) {
    const seen = new Set();
    return songs.filter((x) => {
      const k = tight(x.clean) + "|" + tight(artistParts(x.artist)[0] || x.artist);
      if (!x.clean || seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }
  const labelOf = (x) => (x.artist ? `${x.clean} – ${x.artist}` : x.clean);
  function options(song, all, rnd = Math.random) {
    const others = [], used = new Set([tight(song.clean)]);
    for (const x of shuffled(all, rnd)) {
      if (others.length === 3) break;
      if (!used.has(tight(x.clean))) { used.add(tight(x.clean)); others.push(x); }
    }
    if (others.length < 3) return null;
    const list = shuffled([song, ...others], rnd);
    return { options: list.map(labelOf), answer: list.indexOf(song) };
  }

  window.ResonQuizRules = { norm, tight, cleanTitle, artistParts, close, judge, LEVELS, level, hints, stagePoints, points, ranking, shuffled, unique, options };
})();
