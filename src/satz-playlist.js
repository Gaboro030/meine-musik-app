/* ===== Playlist per Satz =====
   "30 ruhige Songs für nachts, nichts von Kanye" -> Regeln einer
   Smart-Playlist (features.js). Alles auf dem Geraet, ohne KI-Dienst:
   parse() sucht bekannte Wendungen (Deutsch + Englisch) und die Namen aus der
   eigenen Bibliothek. Was es nicht versteht, sagt es dazu, statt zu raten.
   parse() ist rein und wird in scripts/satz.test.mjs geprueft. */
(function () {
  "use strict";
  const tr = (s, v) => (window.t ? window.t(s, v) : s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").replace(/[’`´]/g, "'").replace(/\s+/g, " ");
  const rx = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  const NEIN = "ohne|nichts?(?: von| mit| aus)?|kein(?:e[nrs]?)?|nicht|ausser|without|except|not?";
  const ZAHL = { ein: 1, eine: 1, einer: 1, one: 1, an: 1, a: 1, zwei: 2, two: 2, drei: 3, three: 3, vier: 4, four: 4, funf: 5, five: 5 };
  const TAGE = { tag: 1, day: 1, woche: 7, week: 7, monat: 30, month: 30, jahr: 365, year: 365 };
  const RUHIG = "ruhig\\w*|entspannt\\w*|chill\\w*|sanft\\w*|leise\\w*|langsam\\w*|traurig\\w*|melanchol\\w*|gemutlich\\w*|einschlaf\\w*|schlaf\\w*|nachts?|abends?|lernen|calm|relax\\w*|slow|sad|quiet|soft|mellow|sleep\\w*|study\\w*";
  const WILD = "energi\\w*|energetic|schnell\\w*|hart\\w*|laut\\w*|wild\\w*|aggressiv\\w*|motivier\\w*|workout|training|sport|gym|fitness|joggen|laufen|fast|hard|loud|running|hype";
  const TANZ = "party\\w*|tanz\\w*|feier\\w*|club|dance\\w*|disco";
  const FUELL = new Set(("ich will mochte brauche hatte gerne gern bitte mir mich mal was etwas paar einige viele alle alles der die das den dem des ein eine einen einem einer " +
    "und oder aber auch nur noch so fur zum zur zu am im in an auf aus von vom mit bei bis wie ist sind sein soll sollen kann musik songs song lieder lied titel tracks track stucke " +
    "playlist liste mach mache machen erstell erstelle spiel spiele gib zeig dabei drin sachen zeug richtig sehr eher ganz bisschen nichts kein keine keinen nicht ohne ausser schone schoner schon gute gut guten coole cool " +
    "i want need some please give me my the a an of for to from with by and or but only make create play music something good nice no not without except that are is in at on lang lange stunde stunden minuten uber unter").split(" "));

  function parse(text, lib) {
    let s = " " + norm(text) + " ";
    const rules = [], chips = [];
    let sort = "random", limit = 0, energie = false;
    const add = (f, op, v, chip) => { rules.push({ f, op, v }); chips.push(chip); };
    // Treffer auswerten und aus dem Satz streichen, damit nichts doppelt zaehlt.
    const take = (re, fn) => {
      const m = new RegExp(re, "").exec(s);
      if (!m || fn(m) === false) return false;
      s = s.slice(0, m.index) + " " + " ".repeat(m[0].length) + s.slice(m.index + m[0].length);
      return true;
    };
    const B = "(?<![a-z0-9])", E = "(?![a-z0-9])";
    const names = { ja: [], nein: [] };

    // "In Anfuehrungszeichen" = genau dieser Text in Titel oder Interpret
    take(/[„“”"«»]([^„“”"«»]{2,60})[„“”"«»]/, (m) => { names.ja.push(m[1].trim()); });

    // --- Gehoert / hinzugefuegt ---
    const alt = (n) => add("lastDays", "gte", n, tr("Seit {n} Tagen nicht gehört", { n }));
    if (take(`${B}(?:noch )?(?:nie|never) (?:gehort\\w*|gespielt\\w*|heard|played)${E}`, () => add("plays", "lte", 0, tr("Noch nie gehört")))) { /* fertig */ }
    else if (take(`${B}seit (\\d+|eine[mr]?|zwei|drei) (tag|woche|monat|jahr)\\w* nicht(?: mehr)?(?: gehort\\w*| gespielt\\w*)?${E}`, (m) => alt((Number(m[1]) || ZAHL[m[1]] || 1) * TAGE[m[2]]))
      || take(`${B}(?:schon )?(?:lange|ewig)(?: schon)? nicht(?: mehr)? (?:gehort\\w*|gespielt\\w*)${E}|haven't (?:heard|played)[a-z ]*?(?:while|long|ages)|not (?:heard|played) in a while`, () => alt(60))) sort = "oldest";
    if (take(`${B}(?:aus |von |in )?(?:den |der |dem |dies\\w+ |the )?(?:letzte[nrms]?|vergangene[nrms]?|last|past)(?: (\\d+))? (tag|day|woche|week|monat|month|jahr|year)\\w*(?: hinzugefugt\\w*)?${E}`, (m) => {
      const n = (Number(m[1]) || 1) * TAGE[m[2]];
      add("addedDays", "lte", n, tr("In den letzten {n} Tagen hinzugefügt", { n }));
    }) || take(`${B}(?:neu hinzugefugt\\w*|zuletzt hinzugefugt\\w*|recently added|neueste[nrs]?|neue[nrs]?|neu|newest|new)${E}`, () => add("addedDays", "lte", 30, tr("Neu dazugekommen")))) sort = "added";
    take(`${B}top (\\d{1,3})${E}`, (m) => { limit = Number(m[1]); add("plays", "gte", 1, tr("Meist gehört")); sort = "plays"; })
      || take(`${B}(?:am )?(?:meist(?:en)? ?gehort\\w*|meistgespielt\\w*|most played|top)${E}`, () => { add("plays", "gte", 1, tr("Meist gehört")); sort = "plays"; });
    take(`${B}(?:lieblings\\w*|gemerkte?\\w*|favorit\\w*|gelikte?\\w*|liked|favou?rites?)${E}`, () => add("liked", "yes", "", tr("Gemerkt")));
    take(`${B}(?:verlustfrei\\w*|lossless|flac|hi-?res)${E}`, () => add("lossless", "yes", "", tr("Verlustfrei")));

    // --- Tempo in BPM ---
    const GR = "(?:uber|mehr als|ab|mindestens|over|above|at least)", KL = "(?:unter|weniger als|bis|hochstens|maximal|max|under|below|at most)";
    take(`${B}(\\d{2,3}) ?(?:-|bis|to) ?(\\d{2,3}) ?bpm${E}`, (m) => { rules.push({ f: "bpm", op: "gte", v: +m[1] }); add("bpm", "lte", +m[2], `${m[1]}–${m[2]} BPM`); })
      || take(`${B}${GR} (\\d{2,3}) ?bpm${E}`, (m) => add("bpm", "gte", +m[1], `≥ ${m[1]} BPM`))
      || take(`${B}${KL} (\\d{2,3}) ?bpm${E}`, (m) => add("bpm", "lte", +m[1], `≤ ${m[1]} BPM`))
      || take(`${B}(\\d{2,3}) ?bpm${E}`, (m) => { rules.push({ f: "bpm", op: "gte", v: +m[1] - 5 }); add("bpm", "lte", +m[1] + 5, `~ ${m[1]} BPM`); });

    // --- Laenge der einzelnen Songs ---
    take(`${B}(?:kurzer als|unter|hochstens|shorter than|under) (\\d{1,2}) ?min\\w*${E}`, (m) => add("minutes", "lte", +m[1], tr("Höchstens {n} Minuten lang", { n: m[1] })))
      || take(`${B}kurze[nrs]? (?=songs?|lieder|titel|tracks?)|${B}short (?=songs?|tracks?)`, () => add("minutes", "lte", 3, tr("Höchstens {n} Minuten lang", { n: 3 })));
    take(`${B}(?:langer als|uber|mindestens|longer than|over) (\\d{1,2}) ?min\\w*${E}`, (m) => add("minutes", "gte", +m[1], tr("Mindestens {n} Minuten lang", { n: m[1] })))
      || take(`${B}lange[nrs]? (?=songs?|lieder|titel|tracks?)|${B}long (?=songs?|tracks?)`, () => add("minutes", "gte", 5, tr("Mindestens {n} Minuten lang", { n: 5 })));

    // --- Umfang: "30 Songs", "eine Stunde", "90 Minuten" ---
    const dauer = (min) => { limit = Math.max(1, Math.round(min / (lib.avgMin || 3.6))); chips.push(tr("Etwa {n} Minuten Musik", { n: Math.round(min) })); };
    take(`${B}(?:eine? )?(?:halbe|half an?) (?:stunde|hour)${E}`, () => dauer(30))
      || take(`${B}(\\d+(?:[.,]\\d)?|eine?r?|zwei|drei|vier|funf|an?|one|two|three|four|five) ?(?:stunden?|std|hours?|h)${E}`, (m) => dauer((parseFloat(m[1].replace(",", ".")) || ZAHL[m[1]] || 1) * 60))
      || take(`${B}(\\d{2,3}) ?min\\w*${E}`, (m) => dauer(+m[1]));
    take(`${B}(\\d{1,3})(?=(?: [a-z]+){0,3} (?:songs?|lieder|titel|tracks?|stucke?)${E})`, (m) => { if (!+m[1]) return false; limit = +m[1]; chips.push(tr("{n} Titel", { n: +m[1] })); });

    // --- Namen aus der Bibliothek. Verneinung gilt bis zum naechsten Komma/"aber"/"nur" ---
    const verneint = (i) => {
      const vor = s.slice(0, i).split(/[,.;!?]| (?:aber|sondern|dafur|nur|mit|but|only|with) /).pop();
      return new RegExp(`${B}(?:${NEIN})${E}`).test(vor) || new RegExp(`${B}(?:nichts?|not) (?:mit|with) [^,.;!?]*$`).test(s.slice(0, i));
    };
    for (const p of [...lib.playlists].sort((a, b) => b.length - a.length)) {
      const n = norm(p).trim();
      if (n.length < 2) continue;
      take(`${B}(?:(?:aus|in|von|from) )?(?:(?:meiner|der|my|the) )?playlist ${rx(n)}${E}`, (m) => {
        const nein = verneint(m.index);
        add("playlist", nein ? "not" : "is", p, nein ? tr("Ohne Playlist {x}", { x: p }) : tr("Playlist {x}", { x: p }));
      });
    }
    for (const a of [...lib.albums].sort((x, y) => y.length - x.length)) {
      const n = norm(a).trim();
      if (n.length < 2) continue;
      take(`${B}album ${rx(n)}${E}`, (m) => {
        const nein = verneint(m.index);
        add("album", nein ? "not" : "has", n, nein ? tr("Ohne Album {x}", { x: a }) : tr("Album {x}", { x: a }));
      });
    }
    const stimmung = new RegExp(`^(?:${RUHIG}|${WILD}|${TANZ})$`);
    const ganz = new Map(), teil = new Map();
    for (const roh of lib.artists) {
      for (const a of String(roh || "").split(/\s*(?:,|&|\bfeat\.?|\bft\.?)\s*/i)) {
        const n = norm(a).trim();
        if (n.length < 2 || FUELL.has(n) || stimmung.test(n)) continue;
        ganz.set(n, a.trim());
        n.split(/[^a-z0-9']+/).forEach((w) => { if (w.length >= 4 && !FUELL.has(w) && !stimmung.test(w)) teil.set(w, w[0].toUpperCase() + w.slice(1)); });
      }
    }
    const zeigen = { ja: [], nein: [] };
    for (const map of [ganz, teil]) {
      for (const [n, label] of [...map].sort((a, b) => b[0].length - a[0].length)) {
        while (take(`${B}${rx(n)}(?:'?s)?${E}`, (m) => {
          const k = verneint(m.index) ? "nein" : "ja";
          names[k].push(n); zeigen[k].push(label);
        })) { /* auch mehrfach genannte Namen streichen */ }
      }
    }
    const uniq = (l) => [...new Set(l)];
    if (names.ja.length) add("any", "has", uniq(names.ja).join("|"), tr("Von/mit {x}", { x: uniq(zeigen.ja.length ? zeigen.ja : names.ja).join(", ") }));
    if (names.nein.length) add("any", "not", uniq(names.nein).join("|"), tr("Ohne {x}", { x: uniq(zeigen.nein).join(", ") }));

    // --- Stimmung: verneint nur, wenn das Nein direkt davor steht ("nicht so ruhig") ---
    const laune = (wort, ja, nein) => {
      let hit = false;
      while (take(`${B}(?:(${NEIN})(?: so| zu)? )?(?:${wort})${E}`, (m) => { if (!hit) (m[1] ? nein : ja)(); hit = true; energie = true; })) { /* Synonyme streichen */ }
    };
    const ruhig = () => add("energy", "lte", 35, tr("Ruhig")), wild = () => add("energy", "gte", 65, tr("Energiegeladen"));
    laune(TANZ, () => { add("energy", "gte", 45, tr("Tanzbar")); rules.push({ f: "bpm", op: "gte", v: 95 }, { f: "bpm", op: "lte", v: 140 }); }, ruhig);
    laune(RUHIG, ruhig, wild);
    laune(WILD, wild, ruhig);

    const offen = uniq(s.split(/[^a-z0-9']+/).filter((w) => w.length > 2 && !FUELL.has(w) && !/^\d+$/.test(w)));
    return { rules, chips: uniq(chips), sort, limit: limit || 50, energie: energie || rules.some((r) => r.f === "bpm"), offen, leer: !rules.length && !limit };
  }

  function libInfo() {
    const artists = new Set(), albums = new Set(), playlists = [];
    let sec = 0, n = 0;
    (typeof library !== "undefined" && Array.isArray(library) ? library : []).forEach((pl) => {
      playlists.push(pl.name);
      pl.tracks.forEach((x) => { if (x.artist) artists.add(x.artist); if (x.album) albums.add(x.album); if (x.duration) { sec += x.duration; n++; } });
    });
    return { artists: [...artists], albums: [...albums], playlists, avgMin: n ? sec / n / 60 : 3.6 };
  }

  const BEISPIELE = ["Ruhige Songs für nachts", "Eine Stunde Workout", "Lange nicht gehörte Lieblingssongs", "Neue Songs zum Tanzen"];

  function open(start) {
    const smart = window.ResonSmart;
    if (!window.ResonSheet || !smart) return;
    let offen = true, lauf = 0, plan = null, liste = [];
    const info = libInfo();
    const s = window.ResonSheet({
      title: tr("Playlist per Satz"),
      wide: true,
      onClose: () => { offen = false; },
      html: `<label class="satz-feld"><span data-icon="sparkles"></span><input type="text" maxlength="200" autocomplete="off" aria-label="${esc(tr("Beschreib deine Playlist"))}" placeholder="${esc(tr("z. B. 30 ruhige Songs für nachts, nichts von …"))}"></label>
        <div class="satz-chips" data-bsp>${BEISPIELE.map((b) => `<button type="button" class="te-chip">${esc(tr(b))}</button>`).join("")}</div>
        <div class="satz-chips satz-verstanden" data-chips aria-live="polite"></div>
        <p class="rs-desc satz-status" data-status role="status"></p>
        <div class="sp-actions" data-act hidden>
          <button type="button" class="btn-primary" data-play data-icon="play"><span>${esc(tr("Abspielen"))}</span></button>
          <button type="button" class="btn-secondary" data-neu data-icon="shuffle"><span>${esc(tr("Neu mischen"))}</span></button>
          <button type="button" class="btn-secondary" data-save data-icon="plus"><span>${esc(tr("Als Smart-Playlist speichern"))}</span></button></div>
        <ol class="sp-list" data-list></ol>`,
    });
    const $ = (sel) => s.body.querySelector(sel);
    const input = $("input");

    const alsPlaylist = () => {
      const name = input.value.trim().slice(0, 60);
      return { id: "s" + Date.now(), name: name[0].toUpperCase() + name.slice(1), match: "all", rules: plan.rules, sort: plan.sort, limit: plan.limit, unique: true };
    };
    function zeigen(status) {
      liste = smart.evaluateRules(alsPlaylist());
      $("[data-act]").hidden = !liste.length;
      $("[data-status]").textContent = status || (liste.length ? tr("{n} Titel gefunden", { n: liste.length }) : tr("Dazu passt gerade kein Titel in deiner Bibliothek."));
      $("[data-list]").innerHTML = liste.slice(0, 100).map((e, i) => `<li data-i="${i}"><img src="${esc(e.track.cover || "")}" alt="" loading="lazy"><span><b>${esc(e.track.title)}</b><small>${esc(e.track.artist || e.pl)}</small></span></li>`).join("");
    }
    async function bauen() {
      const meins = ++lauf;
      const text = input.value.trim();
      $("[data-bsp]").hidden = !!text;
      plan = text ? parse(text, info) : null;
      $("[data-chips]").innerHTML = plan ? plan.chips.map((c) => `<span class="satz-chip">${esc(c)}</span>`).join("")
        + (plan.offen.length ? `<span class="satz-chip satz-offen">${esc(tr("Nicht verstanden: {x}", { x: plan.offen.join(", ") }))}</span>` : "") : "";
      if (!plan || plan.leer) {
        $("[data-act]").hidden = true;
        $("[data-list]").innerHTML = "";
        $("[data-status]").textContent = plan ? tr("Nenn mir Stimmung, Interpret, Anzahl oder wie lange du den Song nicht gehört hast.") : "";
        return;
      }
      zeigen();
      // Fuer Stimmung/Tempo einmalig in jeden noch unbekannten Titel hineinhoeren.
      if (!plan.energie || !window.ResonDJ?.measure) return;
      const urls = library.flatMap((pl) => pl.tracks.map((x) => x.stream_url)).filter((u) => u && window.ResonDJ.needsMeasure(u));
      for (let i = 0; i < urls.length; i++) {
        if (!offen || meins !== lauf) return;
        if (i % 5 === 0) $("[data-status]").textContent = tr("Reson hört einmal kurz in deine Songs: {i} von {n}", { i: i + 1, n: urls.length });
        await window.ResonDJ.measure(urls[i]);
        await new Promise((r) => setTimeout(r, 0)); // Oberflaeche bleibt bedienbar
      }
      if (urls.length && offen && meins === lauf) zeigen();
    }
    let warte = 0;
    input.addEventListener("input", () => { lauf++; clearTimeout(warte); warte = setTimeout(bauen, 300); });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); clearTimeout(warte); bauen(); }
      if (e.key !== "Escape") e.stopPropagation(); // keine Wiedergabe-Hotkeys beim Tippen
    });
    s.body.addEventListener("click", (e) => {
      const chip = e.target.closest("[data-bsp] button");
      if (chip) { input.value = chip.textContent; bauen(); return; }
      if (e.target.closest("[data-play]")) { smart.playEntries(liste); s.close(); return; }
      if (e.target.closest("[data-neu]")) return zeigen();
      if (e.target.closest("[data-save]")) {
        const sp = alsPlaylist();
        smart.add(sp);
        if (typeof showToast === "function") showToast(tr("„{name}“ gespeichert", { name: sp.name }));
        s.close();
        return;
      }
      const li = e.target.closest("li[data-i]");
      if (li) { const i = Number(li.dataset.i); smart.playEntries(liste.slice(i).concat(liste.slice(0, i))); }
    });
    if (start) { input.value = start; bauen(); }
    setTimeout(() => input.focus({ preventScroll: true }), 60);
  }

  document.addEventListener("click", (e) => { if (e.target.closest("[data-satz-open]")) open(); });
  window.ResonSatz = { parse, open };
})();
