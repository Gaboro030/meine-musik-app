/* ===== Lyrics cache & prefetch =====
   get_lyrics_cached (Rust, via /api/lyrics in tauri-shim.js) reads a
   <file>.lyrics.json sidecar next to the actual track first - a song
   whose lyrics were ever looked up before opens with zero network
   requests, on any device, even after a reinstall (it's a real file next
   to the track, not browser storage). Prefetching the current + upcoming
   track's lyrics in the background as soon as playback starts (plus again
   once a track is 80% through, in case shuffle/queue changed what's
   actually next) means even a first-time view is usually already cached
   by the time someone taps the lyrics button. */
/* In-Memory-Cache vor dem Rust-Datei-Cache: der Datei-Cache macht das
   zweite Öffnen netzwerkfrei, aber immer noch einen IPC-Roundtrip + Datei-
   Lesen. Diese Map hält das fertige Ergebnis (als Promise, damit parallele
   Anfragen für denselben Song dedupliziert werden) direkt im JS-Heap -
   Mikro-Klick zeigt dann ohne jede messbare Verzögerung an. Gefüllt wird
   sie vom Playlist-weiten Prefetch unten, sobald eine Playlist geöffnet
   oder die Bibliothek geladen wird. */
const lyricsMemCache = new Map();
function lyricsCacheKey(playlist, file, title, artist) {
  return file ? `${playlist}\u0000${file}` : `${title}\u0000${artist}`;
}

async function fetchLyricsData(playlist, file, title, artist, duration, force = false) {
  const key = lyricsCacheKey(playlist, file, title, artist);
  // force=true (Retry-Button) ignoriert einen im-Memory gecachten
  // "nicht gefunden"-Treffer bewusst und fragt garantiert frisch an -
  // sonst wuerde dieselbe alte Antwort einfach nochmal zurueckgegeben.
  if (!force && lyricsMemCache.has(key)) return lyricsMemCache.get(key);
  const promise = (async () => {
    const params = new URLSearchParams({
      playlist: playlist || "",
      file: file || "",
      title: title || "",
      artist: artist || "",
    });
    if (duration && isFinite(duration) && duration > 0) params.set("duration", Math.round(duration));
    if (force) params.set("force", "1");
    const res = await fetch(`/api/lyrics?${params.toString()}`);
    return res.json();
  })();
  lyricsMemCache.set(key, promise);
  // Nur die letzten 150 behalten - der Rest liegt im Datei-Cache (Rust).
  if (lyricsMemCache.size > 150) lyricsMemCache.delete(lyricsMemCache.keys().next().value);
  try {
    const data = await promise;
    // Ein "nicht gefunden" NICHT behalten. Die Rust-Seite schreibt so ein
    // Ergebnis bewusst nicht auf die Platte, damit ein späterer Versuch
    // klappen darf (lrclib kurz nicht erreichbar, Titel noch ohne saubere
    // Schreibweise) - dieser Speicher hier hat genau das ausgehebelt und
    // den Song für die ganze Sitzung auf "kein Songtext" festgenagelt.
    // Ohne Zeitstempel ebenso nicht: das kann ein Ersatztext aus einem Moment
    // sein, in dem lrclib ueberlastet war - beim naechsten Oeffnen neu fragen
    // (Songs, die wirklich keine Zeiten haben, liefert dann der Datei-Cache).
    if (!data || !data.found || !data.synced) lyricsMemCache.delete(key);
    return data;
  } catch (err) {
    lyricsMemCache.delete(key); // Fehlschläge nicht einfrieren - nächster Versuch darf neu laden
    throw err;
  }
}

function prefetchLyrics(track) {
  if (!track || !track.title || !playingPlaylist) return;
  fetchLyricsData(playingPlaylist.name, track.file, track.title, track.artist, track.duration).catch(() => {});
}

/* Playlist-weiter Hintergrund-Prefetch: sobald eine Playlist geöffnet (oder
   die Bibliothek geladen) wird, werden ALLE Songtexte vorgeladen - erst in
   den Rust-Datei-Cache (einmalig übers Netz, danach nie wieder), dann in
   die Memory-Map oben. 2 Worker parallel, damit weder lrclib gehämmert
   noch der Main-Thread blockiert wird. Ein neuer Aufruf bricht den alten
   Durchlauf über das Token ab (Playlist-Wechsel). */
let playlistPrefetchToken = 0;
function prefetchPlaylistLyrics(pl) {
  if (!pl || !Array.isArray(pl.tracks) || !pl.tracks.length) return;
  const token = ++playlistPrefetchToken;
  const queue = pl.tracks.slice();
  const worker = async () => {
    while (queue.length && token === playlistPrefetchToken) {
      const t = queue.shift();
      if (!t || !t.title) continue;
      try {
        await fetchLyricsData(pl.name, t.file, t.title, t.artist, t.duration);
      } catch (_) { /* einzelner Fehlschlag stoppt den Rest nicht */ }
    }
  };
  for (let i = 0; i < 2; i++) worker();
}

/* Automatisches Cover-Nachladen: Tracks ohne eigenes Cover (weder ID3-Bild
   noch .jpg-Sidecar - z.B. ein Upload ohne Tags oder ein per Handy-Sync
   uebertragener Track) bekommen im Hintergrund eins von Deezer/MusicBrainz
   spendiert (siehe cover.rs). coverFetchAttempted verhindert, dass beim
   erneuten Oeffnen derselben Playlist in dieser Session staendig aufs Neue
   nach demselben (evtl. einfach nicht auffindbaren) Cover gefragt wird. */
let coverFetchAttempted = new Set();
let coverPrefetchToken = 0;
function prefetchMissingCovers(pl) {
  if (!pl || !Array.isArray(pl.tracks) || !pl.tracks.length) return;
  const token = ++coverPrefetchToken;
  const queue = pl.tracks.filter(
    (t) => t && t.title && !t.cover && !coverFetchAttempted.has(`${pl.name}::${t.file}`)
  );
  if (!queue.length) return;
  let anyFound = false;
  const worker = async () => {
    while (queue.length && token === coverPrefetchToken) {
      const t = queue.shift();
      coverFetchAttempted.add(`${pl.name}::${t.file}`);
      try {
        const res = await fetch("/api/library/fetch-cover", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ playlist: pl.name, file: t.file, title: t.title, artist: t.artist || "" }),
        });
        const data = await res.json();
        if (data.found) anyFound = true;
      } catch (_) { /* einzelner Fehlschlag stoppt den Rest nicht */ }
    }
  };
  Promise.all([worker(), worker()]).then(() => {
    // Neu gefundene Cover erst nach Abschluss EINMAL nachladen, statt bei
    // jedem einzelnen Treffer die ganze Bibliothek neu zu holen.
    if (anyFound && token === coverPrefetchToken) refreshLibrary();
  });
}

/* Mirrors nextTrack()'s index selection (shuffle order / repeat mode)
   without touching playback - used purely to figure out which track to
   prefetch lyrics for. Guest-queue entries aren't playlist tracks with
   stable metadata to prefetch against, so those are skipped. */
/* Am Ende einer Playlist geht es immer wieder von vorne los (Wunsch seit
   0.5.2) - "Wiederholen: aus" stoppt nicht mehr nach dem letzten Titel.
   "Einen wiederholen" bleibt wie gehabt. */
function playlistLoops() {
  return true;
}

function peekNextTrack() {
  if (userQueue.length || liveQueue.length || !playingPlaylist || !playingPlaylist.tracks.length) return null;
  const fromIndex = currentTrackIndex === -1 && queueResumeIndex >= 0 ? queueResumeIndex : currentTrackIndex;
  if (isShuffle && shuffleOrder.length) {
    const pos = shuffleOrder.indexOf(fromIndex);
    const nextPos = (pos + 1) % shuffleOrder.length;
    if (nextPos === 0 && !playlistLoops() && pos !== -1) return null;
    return playingPlaylist.tracks[shuffleOrder[nextPos]] || null;
  }
  const next = neighbourTrackIndex(fromIndex, 1);
  if (next === -1) return null;
  return playingPlaylist.tracks[next] || null;
}

// Re-check once a track is most of the way through - covers shuffle/repeat
// getting toggled mid-song, which changes what peekNextTrack() returns
// compared to when playTrack() first fired its prefetch.
audioEl.addEventListener("timeupdate", () => {
  if (!audioEl.duration || !isFinite(audioEl.duration)) return;
  if (currentTrackIndex === prefetchedNextForTrack) return;
  if (audioEl.currentTime / audioEl.duration >= 0.8) {
    prefetchedNextForTrack = currentTrackIndex;
    prefetchLyrics(peekNextTrack());
  }
});

/* ===== Lyrics Overlay (karaoke-style synced highlighting) =====
   /api/lyrics returns `synced` (an LRC string with [mm:ss.xx] timestamps
   per line) when lrclib has the song, else just plain text. With synced
   lyrics every line becomes its own div and a timeupdate listener lights
   up whatever is being sung right now, keeps it vertically centered, and
   dims lines differently before/after. All text lands via textContent -
   lyrics come from external APIs and could contain arbitrary markup. */
let lyricsSyncLines = null; // [{t, el, words:[{start,end,el}]}] sorted by t, or null when unsynced
let lyricsActiveIdx = -1;
let lyricsRequestToken = 0; // drops stale responses after a quick track change
let lyricsShownForKey = null; // playlist::file, das das offene Overlay gerade zeigt

/* ===== Manuelle Sync-Justierung =====
   lrclib-Zeitstempel sind community-eingereicht und nicht immer exakt auf
   JEDE Version/jeden Rip abgestimmt - eine kleine, pro Song gemerkte
   Korrektur (+/- Sekunden) gleicht das aus, wenn der Songtext trotz der
   Silben-/Lücken-Verbesserung oben noch spürbar vor- oder nacheilt. */
const LYRICS_SYNC_KEY = "lyricsSyncOffsets";
let lyricsSyncOffset = 0;

function lyricsSyncStorageKey(title, artist) {
  return `${(artist || "").trim().toLowerCase()}::${(title || "").trim().toLowerCase()}`;
}

function loadLyricsSyncOffsets() {
  try {
    return JSON.parse(localStorage.getItem(LYRICS_SYNC_KEY) || "{}");
  } catch (_) {
    return {};
  }
}

function loadLyricsSyncOffsetFor(title, artist) {
  const all = loadLyricsSyncOffsets();
  return all[lyricsSyncStorageKey(title, artist)] || 0;
}

function saveLyricsSyncOffsetFor(title, artist, value) {
  const all = loadLyricsSyncOffsets();
  const key = lyricsSyncStorageKey(title, artist);
  if (Math.abs(value) < 0.05) delete all[key];
  else all[key] = value;
  localStorage.setItem(LYRICS_SYNC_KEY, JSON.stringify(all));
}

function updateLyricsSyncReadout() {
  if (!lyricsSyncReadout) return;
  const sign = lyricsSyncOffset > 0 ? "+" : "";
  lyricsSyncReadout.textContent = `${sign}${lyricsSyncOffset.toFixed(1)}s`;
}

function adjustLyricsSyncOffset(delta) {
  lyricsSyncOffset = Math.max(-10, Math.min(10, lyricsSyncOffset + delta));
  updateLyricsSyncReadout();
  if (nowPlayingMeta) saveLyricsSyncOffsetFor(nowPlayingMeta.title, nowPlayingMeta.artist, lyricsSyncOffset);
  updateLyricsHighlight();
}

function parseLrc(lrc) {
  const out = [];
  lrc.split("\n").forEach((raw) => {
    const times = [...raw.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];
    if (!times.length) return;
    const text = raw.replace(/\[\d+:\d+(?:\.\d+)?\]/g, "").trim();
    times.forEach((m) => out.push({ t: Number(m[1]) * 60 + Number(m[2]), text }));
  });
  out.sort((a, b) => a.t - b.t);
  // Langes Intro: als Pause zeigen, damit man sieht, wann es losgeht.
  if (out.length && out[0].t > 5) out.unshift({ t: 0, text: "" });
  return out;
}

/* Grobe Silbenschätzung (Vokalgruppen zählen) statt reiner Zeichenlänge -
   "geschätzten" ist besser als "genau falsch": kurze Wörter mit vielen
   Vokalen ("eau") bekommen realistischer Gewicht als bei purer
   Zeichenzählung, und umgekehrt lange konsonantenlastige Wörter nicht
   übermäßig viel Zeit. */
function estimateSyllables(word) {
  const w = word.toLowerCase().replace(/[^a-zäöüß]/g, "");
  if (!w) return 1;
  const groups = w.match(/[aeiouyäöü]+/g);
  return Math.max(1, groups ? groups.length : 1);
}

function textWeight(text) {
  return (
    text
      .split(/\s+/)
      .filter(Boolean)
      .reduce((sum, w) => sum + estimateSyllables(w) + 0.4, 0) || 1
  );
}

/* lrclib only ever gives one timestamp per LINE, never per word - true
   "wort für wort" sync data doesn't exist here to read (kein kostenloser
   Anbieter liefert das; Musixmatch RichSync o.ä. wäre kostenpflichtig).
   Das hier ist die bestmögliche Annäherung ohne solche Daten: Zeitfenster
   pro Wort, proportional zur geschätzten Silbenzahl verteilt.

   Wichtige Korrektur ("kommt manchmal nicht richtig hinterher"): bei einer
   grossen Lücke zwischen zwei Zeilen (Instrumental-Teil) wurde das LETZTE
   Wort früher auf die GESAMTE Lücke gestreckt und "kroch" quälend langsam
   bis zur nächsten Zeile. Jetzt wird eine plausible Sprechdauer aus der
   Silbenzahl geschätzt (~0.32s/Silbe) - ist die tatsächliche Lücke deutlich
   größer, endet das letzte Wort dort statt erst an der nächsten Zeile.

   "wenn er ein Wort lang zieht, soll's auch im Text lang gezogen werden":
   gehaltene Töne liegen musikalisch so gut wie immer auf dem LETZTEN Wort
   einer Zeile - bleibt nach der geschätzten Sprechdauer noch Luft bis zur
   nächsten Zeile, bekommt genau dieses letzte Wort einen begrenzten Bonus
   (max. 60% seiner Zeile bzw. 2.5s), statt die Lücke entweder zu ignorieren
   oder (der alte Bug) komplett draufzuschlagen. */
const SECONDS_PER_SYLLABLE_WEIGHT = 0.32;
const HELD_WORD_MAX_BONUS_SECONDS = 2.5;
/* Mindestfenster für eine Ad-Lib-Zeile (siehe renderSyncedLyrics). Ein
   einsilbiges "(yeah)" käme rechnerisch auf 0,45s - so kurz ganz am Ende
   der Zeile sieht man das Aufleuchten kaum. */
const MIN_ADLIB_SECONDS = 0.7;

/* Gesungen wird langsamer als gesprochen. Bisher lief eine Zeile immer mit
   reiner Sprechgeschwindigkeit los: bei einer 4s-Zeile war die
   Hervorhebung nach ~2s schon durch und stand still, während noch gesungen
   wurde - der Text lief also sichtbar voraus. Ist bis zur nächsten Zeile
   mehr Platz, wird die geschätzte Sprechdauer jetzt bis zu diesem Faktor
   gedehnt (und nur was DANN noch übrig ist, gilt als echte Instrumental-
   Lücke und geht als Bonus auf das letzte, gehaltene Wort). */
const SLOW_SING_STRETCH = 1.6;

/* Der Wisch eines Wortes ist schon vor dem Ende seines Fensters fertig.
   Der Blick soll auf dem Wort liegen, WÄHREND es gesungen wird, und nicht
   erst fertig leuchten, wenn der Sänger längst weiter ist. */
const WORD_WIPE_LEAD = 0.8;

/* Satzzeichen sind Pausen - danach geht es nicht sofort weiter. Ohne das
   fingen alle folgenden Wörter zu früh an, weil die Pause als Sprechzeit
   auf sie verteilt wurde. Der Wert zählt als Extra-Gewicht des Wortes VOR
   der Pause, sein Fenster wird also entsprechend länger. */
function pauseWeight(word) {
  if (/[.!?…]["'')\]]*$/.test(word)) return 1.1;
  if (/[,;:—–]["'')\]]*$/.test(word)) return 0.6;
  return 0;
}

function wordTimeWindows(text, lineStart, lineEnd) {
  const words = text.split(/(\s+)/).filter((w) => w !== "");
  const weights = words.map((w) => (/\s/.test(w) ? 0 : estimateSyllables(w) + 0.4 + pauseWeight(w)));
  const totalWeight = weights.reduce((a, b) => a + b, 0) || 1;
  const rawSpan = Math.max(lineEnd - lineStart, 0.3);
  const naturalSpan = totalWeight * SECONDS_PER_SYLLABLE_WEIGHT;
  const duration = Math.min(rawSpan, Math.max(naturalSpan * SLOW_SING_STRETCH, 0.3));
  const slack = rawSpan - duration;
  const heldWordBonus = Math.max(0, Math.min(slack, duration * 0.6, HELD_WORD_MAX_BONUS_SECONDS));

  let acc = 0;
  const windows = words.map((w, i) => {
    const start = lineStart + (acc / totalWeight) * duration;
    acc += weights[i];
    const end = lineStart + (acc / totalWeight) * duration;
    return { text: w, isSpace: /\s/.test(w), start, end };
  });
  for (let i = windows.length - 1; i >= 0; i--) {
    if (!windows[i].isSpace) {
      windows[i].end += heldWordBonus;
      break;
    }
  }
  return windows;
}

/* Klammer-Ad-Libs ("(hold my hand)") nicht mehr inline in Klammern zeigen,
   sondern als eigene kleinere Zeile darunter (siehe renderSyncedLyrics) -
   extrahiert den/die Klammerinhalt(e) und liefert den Rest als Haupttext.
   Ist die KOMPLETTE Zeile nur eine Klammer, bleibt sie unangetastet (sonst
   verschwindet der einzige Text der Zeile aus der "Haupt"-Reihe).

   `startFraction` sagt, WO in der Zeile die erste Klammer stand - als
   Anteil am geschätzten Sprechgewicht des Gesamttexts (0 = ganz am Anfang,
   1 = ganz am Ende). Daraus leitet renderSyncedLyrics den Einsatzzeitpunkt
   des Ad-Libs ab. */
function splitAdlib(text) {
  const matches = [...text.matchAll(/\(([^()]+)\)/g)];
  if (!matches.length) return { main: text, adlib: "", startFraction: 0 };
  const main = text.replace(/\s*\([^()]+\)\s*/g, " ").replace(/\s+/g, " ").trim();
  if (!main) return { main: text, adlib: "", startFraction: 0 };
  const adlib = matches.map((m) => m[1].trim()).filter(Boolean).join(" ");

  // Gewicht des Haupttexts VOR der ersten Klammer im Verhältnis zum
  // Gewicht des gesamten Haupttexts. Bewusst nur der Haupttext: die Zeile
  // wird zeitlich so verteilt, als gäbe es die Klammern nicht (der
  // Hauptgesang macht ja keine Pause, während im Hintergrund jemand
  // dazwischenruft).
  const beforeFirst = text
    .slice(0, matches[0].index)
    .replace(/\s*\([^()]+\)\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  // textWeight() gibt für leeren Text 1 zurück (Schutz gegen Division
  // durch 0) - hier wäre das falsch: steht die Klammer ganz am Anfang,
  // ist das Gewicht davor wirklich 0.
  const totalWeight = textWeight(main);
  const beforeWeight = beforeFirst ? textWeight(beforeFirst) : 0;
  const startFraction = Math.max(0, Math.min(1, beforeWeight / totalWeight));
  return { main, adlib, startFraction };
}

/* Baut die Wort-Spans (Klick-zum-Springen + Wisch-Glow) in `container` und
   gibt die {start,end,el}-Liste für updateLyricsHighlight() zurück. Von
   Haupt- UND Ad-Lib-Zeile gleichermaßen genutzt. */
function appendWordsToContainer(container, words, clickable = true) {
  const wordEls = [];
  words.forEach(({ text: w, isSpace, start, end }) => {
    if (isSpace) {
      container.appendChild(document.createTextNode(w));
      return;
    }
    // Two stacked copies of the same word (both via textContent - never
    // innerHTML, lyrics come from an external API): .lyrics-word-base is
    // the plain dim layer that always shows, .lyrics-word-fill is an
    // absolutely-positioned bright+glow duplicate that CSS clips down to
    // just the sung portion of THIS word via --wipe.
    const span = document.createElement("span");
    span.className = "lyrics-word";
    const base = document.createElement("span");
    base.className = "lyrics-word-base";
    base.textContent = w;
    const fill = document.createElement("span");
    fill.className = "lyrics-word-fill";
    fill.textContent = w;
    span.append(base, fill);
    // Klick auf ein Wort (egal ob vergangen oder zukünftig, egal ob
    // Haupt- oder Ad-Lib-Zeile) springt direkt an dessen Startzeit.
    if (clickable) span.addEventListener("click", (e) => {
      e.stopPropagation(); // sonst schließt der Overlay-Klick-außerhalb-Handler das Overlay
      lyricsLetzteNutzerBewegung = 0; // gefunden: wieder mitlaufen
      if (isFinite(start)) {
        // t_lyrics = t_audio + Offset (siehe updateLyricsHighlight) - umgekehrt
        // aufgelöst, damit ein Klick auf ein Wort wirklich an den Moment
        // springt, an dem es tatsächlich gesungen wird.
        audioEl.currentTime = Math.max(0, start - lyricsSyncOffset);
        updateLyricsHighlight();
      }
    });
    container.appendChild(span);
    wordEls.push({ start, end, el: span });
  });
  return wordEls;
}

/* Eine Zeile mit ihren Wörtern in `div` bauen. Auch die Bühne (stage.js)
   nutzt das, dort ohne Klick auf einzelne Wörter. */
function buildLyricsLine(div, lines, i, clickable = true) {
  const { t, text } = lines[i];
  // Bis zur nächsten Zeile mit einem SPÄTEREN Zeitstempel, nicht einfach
  // bis zur nächsten Zeile: viele LRC-Dateien geben zwei gleichzeitig
  // gesungenen Stimmen denselben Zeitstempel. Die Differenz wäre dann 0
  // und die Zeile hätte nur den Mindestwert von 0,3s zum Leuchten -
  // sie blitzte kurz auf und war sofort wieder dunkel.
  let next = i + 1;
  while (next < lines.length && lines[next].t <= t) next++;
  const lineEnd = next < lines.length ? lines[next].t : t + 6;
  // Instrumental: drei Punkte, die sich bis zum nächsten Einsatz füllen.
  if (/^[♪♫\s]*$/.test(text)) {
    div.classList.add("lyrics-pause");
    const step = (lineEnd - t) / 3;
    return [0, 1, 2].map((n) => {
      const dot = document.createElement("i");
      div.appendChild(dot);
      return { start: t + n * step, end: t + (n + 1) * step, el: dot };
    });
  }
  const { main, adlib, startFraction } = splitAdlib(text);

  let words = [];
  if (adlib) {
    // Der Haupttext bekommt die GANZE Zeile - so, als stünde die Klammer
    // gar nicht da. Das Ad-Lib ist eine zweite Stimme im Hintergrund und
    // setzt dort ein, wo die Klammer im Originaltext stand; beide dürfen
    // sich dabei überlappen und gleichzeitig leuchten.
    //
    // Vorher wurde die Zeile zwischen Haupttext und Ad-Lib AUFGETEILT:
    // der Haupttext war damit in einen Bruchteil seiner echten Zeit
    // gequetscht und lief dem Gesang sichtbar davon, das Ad-Lib leuchtete
    // erst danach - obwohl es in Wahrheit mitten hinein gerufen wird.
    words = appendWordsToContainer(div, wordTimeWindows(main, t, lineEnd), clickable);

    // Das Ad-Lib braucht ein Zeitfenster, das WIRKLICH noch in die Zeile
    // passt. Stand die Klammer am Zeilenende ("Hold me down (down)") - und
    // das ist der mit Abstand häufigste Fall -, ist startFraction 1, der
    // Einsatz läge also exakt auf dem Zeilenende: das Fenster liegt dann
    // komplett hinter der aktiven Zeile und das Ad-Lib leuchtete nie auf.
    // Deshalb wird eine eigene Sprechdauer geschätzt (wie bei den Wörtern
    // aus der Silbenzahl) und der Einsatz so weit nach vorn gezogen, dass
    // diese Dauer vor dem Zeilenende noch Platz hat.
    const lineSpan = Math.max(lineEnd - t, 0.3);
    const adlibSpan = Math.min(
      lineSpan,
      Math.max(textWeight(adlib) * SECONDS_PER_SYLLABLE_WEIGHT, MIN_ADLIB_SECONDS)
    );
    const adlibStart = Math.max(t, Math.min(t + lineSpan * startFraction, lineEnd - adlibSpan));
    const adlibDiv = document.createElement("div");
    adlibDiv.className = "lyrics-line-adlib";
    const adlibWords = appendWordsToContainer(adlibDiv, wordTimeWindows(adlib, adlibStart, lineEnd), clickable);
    div.appendChild(adlibDiv);
    words = words.concat(adlibWords);
  } else {
    words = appendWordsToContainer(div, wordTimeWindows(main, t, lineEnd), clickable);
  }
  return words;
}

/* Wort für Wort füllen. Nur schreiben, wenn sich etwas ändert: jede
   Zuweisung zeichnet das Wort neu, und höchstens eines ist gerade dran. */
function wipeLyricsWords(words, t) {
  for (const w of words) {
    const span = Math.max((w.end - w.start) * WORD_WIPE_LEAD, 0.05);
    const value = `${(Math.min(Math.max((t - w.start) / span, 0), 1) * 100).toFixed(1)}%`;
    if (w.lastWipe === value) continue;
    w.lastWipe = value;
    w.el.style.setProperty("--wipe", value);
  }
}
function clearLyricsWipe(words) {
  for (const w of words) {
    if (w.lastWipe === undefined) continue;
    w.lastWipe = undefined;
    w.el.style.removeProperty("--wipe");
  }
}

/* Zeilen gleiten nacheinander nach statt als starrer Block. Der Inhalt steht
   schon am Ziel, jede Zeile startet um `delta` versetzt - nur translate, das
   erledigt die Grafikkarte ohne Neuzeichnen. */
const lyricsReduced = matchMedia("(prefers-reduced-motion: reduce)");
function glideLyricsLines(els, active, delta) {
  if (!delta || lyricsReduced.matches || !fensterHatFokus) return;
  for (let i = Math.max(0, active - 6); i <= Math.min(els.length - 1, active + 9); i++) {
    els[i].animate(
      { translate: [`0 ${delta}px`, "0 0"] },
      { duration: 640, delay: Math.max(0, i - active + 1) * 26, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "backwards" }
    );
  }
}

/* Aktive Zeile etwas über die Mitte holen. Wer gerade selbst scrollt, wird
   nicht zurückgerissen; dann sind alle Zeilen gut lesbar. */
function centerLyricsLine(idx) {
  const browsing = Date.now() - lyricsLetzteNutzerBewegung < 4000;
  lyricsBody.classList.toggle("browsing", browsing);
  if (browsing) return;
  const el = lyricsSyncLines[idx].el;
  const from = lyricsBody.scrollTop;
  lyricsBody.scrollTo({ top: el.offsetTop + el.offsetHeight / 2 - lyricsBody.clientHeight * 0.42, behavior: "instant" });
  const delta = lyricsBody.scrollTop - from;
  if (Math.abs(delta) < lyricsBody.clientHeight) glideLyricsLines(lyricsSyncLines.map((l) => l.el), idx, delta);
}

function renderSyncedLyrics(lines) {
  lyricsBody.textContent = "";
  lyricsBody.classList.remove("static");
  lyricsBodyWrap.classList.remove("static"); // Kantenblende sitzt am Wrapper
  lyricsSyncLines = [];
  lyricsActiveIdx = -2;
  lyricsLetzteNutzerBewegung = 0;
  lines.forEach(({ t }, i) => {
    const div = document.createElement("div");
    div.className = "lyrics-line";
    const words = buildLyricsLine(div, lines, i);
    lyricsBody.appendChild(div);
    lyricsSyncLines.push({ t, el: div, words });
  });
  updateLyricsHighlight();
}

function renderStaticLyrics(text, onRetry) {
  lyricsSyncLines = null;
  lyricsActiveIdx = -1;
  lyricsBody.classList.add("static");
  lyricsBodyWrap.classList.add("static");
  lyricsBody.textContent = "";
  const textEl = document.createElement("div");
  textEl.textContent = text;
  lyricsBody.appendChild(textEl);
  if (onRetry) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "lyrics-retry-btn";
    btn.textContent = t("Erneut versuchen");
    btn.addEventListener("click", onRetry);
    lyricsBody.appendChild(btn);
  }
}

/* Karaoke wipe: the active line's text fill sweeps left-to-right in real
   time between its own timestamp and the next line's, via a --wipe custom
   property driving a two-tone background-clip:text gradient (see CSS).
   Driven by requestAnimationFrame (not the `timeupdate` event, which
   browsers only fire a few times a second - visibly stepping instead of
   flowing) and reads audioEl.currentTime directly each frame, so it can
   never drift and self-corrects instantly on seek/pause/resume. */
let lyricsRafId = null;

function updateLyricsHighlight() {
  if (!lyricsSyncLines) return;
  // t_lyrics = t_audio + Offset: positiver Offset holt die Hervorhebung
  // nach vorn (korrigiert "Songtext eilt hinterher"), negativer schiebt sie
  // zurück ("Songtext eilt voraus").
  const t = audioEl.currentTime + lyricsSyncOffset;
  let idx = -1;
  for (let i = 0; i < lyricsSyncLines.length; i++) {
    if (lyricsSyncLines[i].t <= t) idx = i;
    else break;
  }

  /* Mehrere Zeilen mit demselben Zeitstempel gehören zusammen (zwei
     gleichzeitig gesungene Stimmen) und sind ALLE gleichzeitig aktiv.
     Vorher gewann davon nur die letzte, alle vorherigen galten sofort als
     "schon gesungen" und blieben dunkel. */
  let groupStart = idx;
  if (idx >= 0) {
    const ts = lyricsSyncLines[idx].t;
    while (groupStart > 0 && lyricsSyncLines[groupStart - 1].t === ts) groupStart--;
  }

  if (idx !== lyricsActiveIdx) {
    lyricsSyncLines.forEach(({ el, words }, i) => {
      const inGroup = i >= groupStart && i <= idx;
      el.classList.toggle("active", inGroup);
      el.classList.toggle("sung", i < groupStart); // seek-safe: recomputed every change
      el.classList.toggle("leaving", i === groupStart - 1); // klingt von Weiss aus
      // Je weiter weg, desto ruhiger (styles.css)
      el.style.setProperty("--fern", Math.min(5, i < groupStart ? groupStart - i : i - idx));
      if (!inGroup) clearLyricsWipe(words);
    });
    lyricsActiveIdx = idx;
    if (idx >= 0) centerLyricsLine(groupStart);
  }

  // Wort für Wort statt eines gleichmäßigen Wischs über die ganze Zeile:
  // jedes Wort hat sein eigenes geschätztes Zeitfenster (wordTimeWindows).
  for (let i = groupStart; i <= idx && idx >= 0; i++) wipeLyricsWords(lyricsSyncLines[i].words, t);
}

/* Hat das Reson-Fenster gerade den Tastaturfokus? Für den Songtext auf
   einem zweiten Bildschirm ist das die entscheidende Frage: sichtbar ist
   er dann zwar, aber bedient wird ein Spiel auf dem Hauptbildschirm - und
   das braucht jede Bildwiederholung der Grafikkarte, die es kriegen kann.

   document.visibilityState hilft hier NICHT: ein Fenster auf dem zweiten
   Monitor gilt als sichtbar, egal was auf dem ersten passiert. Nur der
   Fokus unterscheidet "ich schaue gerade auf den Songtext" von "der
   Songtext läuft nebenher mit". */
let fensterHatFokus = typeof document !== "undefined" ? document.hasFocus() : true;
window.addEventListener("focus", () => {
  fensterHatFokus = true;
});
window.addEventListener("blur", () => {
  fensterHatFokus = false;
});

let lyricsTimer = 0;

/* Die Schleife läuft NUR, solange auch wirklich etwas läuft. Vorher lief
   sie mit voller Bildrate weiter, während der Titel pausiert war - da
   ändert sich nichts, es wurde also 60-mal pro Sekunde für nichts
   gerechnet und gezeichnet. Wieder angeworfen wird sie unten bei play,
   nach einem Sprung und bei Tempowechsel.

   Gedrosselt wird auf die eingestellte Bildrate (fps.js), und zwar mit einer
   Pause per setTimeout: schon ein leeres requestAnimationFrame lässt den
   Browser mit voller Monitorrate (144-240 Hz) weiterarbeiten. */
function lyricsFrameLoop() {
  updateLyricsHighlight();
  if (lyricsOverlay.classList.contains("hidden") || audioEl.paused) {
    lyricsRafId = null;
    return;
  }
  lyricsRafId = 0; // läuft, wartet auf das nächste Bild
  lyricsTimer = setTimeout(() => {
    lyricsRafId = requestAnimationFrame(lyricsFrameLoop);
    // Laeuft die Fortschritts-Schleife, ruft sie den Songtext selbst auf
    // (smoothProgressFrame); der Timer ist dann nur das Sicherheitsnetz.
  }, smoothRafId ? 200 : Math.max(0, 1000 / fpsTarget() - 6));
}

function startLyricsLoop() {
  if (lyricsRafId === null) lyricsRafId = requestAnimationFrame(lyricsFrameLoop);
}

// Nach dem Pausieren steht die Anzeige still; sobald wieder etwas
// passiert, muss sie weiterlaufen bzw. einmal nachziehen.
["play", "seeked", "ratechange"].forEach((ev) => {
  audioEl.addEventListener(ev, () => {
    if (!lyricsOverlay.classList.contains("hidden")) startLyricsLoop();
  });
});

function stopLyricsLoop() {
  if (lyricsRafId !== null) {
    clearTimeout(lyricsTimer);
    cancelAnimationFrame(lyricsRafId);
    lyricsRafId = null;
  }
}

/* ===== Wächter über der laufenden Anzeige =====

   Die Hervorhebung wird pro Bild aus audioEl.currentTime neu berechnet und
   kann deshalb nicht davonlaufen - solange die Schleife läuft. Genau da
   liegt die Schwachstelle: lyricsFrameLoop beendet sich selbst, sobald das
   Overlay zu ist ODER der Titel pausiert, und wird nur von play/seeked/
   ratechange wieder angeworfen. Fällt so ein Ereignis aus - ein Aussetzer
   beim Nachladen, eine Übergabe zwischen den beiden Audio-Elementen des
   Crossfades, ein Wechsel, den kein Ereignis begleitet -, steht die
   Anzeige still, während die Musik weiterläuft. Von außen sieht das aus,
   als würde "der Songtext nicht mitkommen".

   Deshalb dieser Wächter: alle fünf Sekunden nachsehen, ob das, was
   leuchtet, noch zur Abspielzeit passt, und stillschweigend geraderücken.
   Er läuft dauerhaft mit, springt aber sofort wieder raus, solange das
   Overlay zu ist - das kostet nichts. */
const LYRICS_WACHT_MS = 5000;

/* Wann hat der Nutzer zuletzt selbst im Text gescrollt? Wer hochscrollt,
   um eine Stelle nachzulesen, soll nicht nach zwei Sekunden vom Wächter
   zurückgerissen werden. Bewusst wheel/touchmove/keydown statt "scroll":
   scrollIntoView löst selbst scroll-Ereignisse aus, die dann als
   Nutzerabsicht durchgingen. */
let lyricsLetzteNutzerBewegung = 0;
if (lyricsOverlay) {
  ["wheel", "touchmove", "keydown"].forEach((ev) => {
    lyricsOverlay.addEventListener(
      ev,
      () => {
        lyricsLetzteNutzerBewegung = Date.now();
      },
      { passive: true }
    );
  });
}
const LYRICS_NUTZER_RUHE_MS = 8000;

/* Welche Zeile MÜSSTE gerade leuchten? Dieselbe Rechnung wie in
   updateLyricsHighlight - bewusst hier noch einmal, weil der Wächter das
   Soll unabhängig vom Ist bestimmen muss, um beides vergleichen zu können. */
function erwarteterLyricsIndex() {
  if (!lyricsSyncLines) return -1;
  const t = audioEl.currentTime + lyricsSyncOffset;
  let idx = -1;
  for (let i = 0; i < lyricsSyncLines.length; i++) {
    if (lyricsSyncLines[i].t <= t) idx = i;
    else break;
  }
  return idx;
}

function lyricsWacht() {
  if (!lyricsOverlay || lyricsOverlay.classList.contains("hidden")) return;

  // 1. Zeigt das Overlay überhaupt noch den Titel, der gerade läuft?
  //    Deckt den Fall ab, dass ein Trackwechsel ohne das übliche Ereignis
  //    durchgerutscht ist.
  refreshLyricsIfOpen();

  // Ohne Zeitstempel gibt es nichts auszurichten - ein unsynchronisierter
  // Text hat keine "richtige" Zeile.
  if (!lyricsSyncLines) return;

  // 2. Läuft Musik, aber die Schleife ist stehengeblieben? Dann wieder an.
  if (!audioEl.paused && lyricsRafId === null) startLyricsLoop();

  // 3. Passt das Leuchtende zur Abspielzeit? Wenn nicht, Hervorhebung
  //    komplett neu setzen. lyricsActiveIdx auf einen Wert, den kein
  //    echter Index annehmen kann, erzwingt in updateLyricsHighlight den
  //    vollen Durchlauf inklusive Zurückscrollen - ein simples Aufrufen
  //    würde am "idx !== lyricsActiveIdx"-Vergleich abprallen.
  const soll = erwarteterLyricsIndex();
  if (soll !== lyricsActiveIdx) {
    lyricsActiveIdx = -2;
    updateLyricsHighlight();
    return; // das Zurückscrollen hat updateLyricsHighlight schon erledigt
  }

  // 4. Stimmt die Zeile, ist sie aber aus dem Blick gerutscht (eigenes
  //    Scrollen, Fenstergröße geändert, Überblendung), wieder zentrieren -
  //    außer der Nutzer hat gerade selbst gescrollt.
  if (soll < 0) return;
  if (Date.now() - lyricsLetzteNutzerBewegung < LYRICS_NUTZER_RUHE_MS) return;
  const zeile = lyricsSyncLines[soll] && lyricsSyncLines[soll].el;
  if (!zeile) return;
  const z = zeile.getBoundingClientRect();
  const o = lyricsOverlay.getBoundingClientRect();
  const sichtbar = z.bottom > o.top && z.top < o.bottom;
  if (!sichtbar) {
    centerLyricsLine(lyricsActiveIdx);
  }
}

setInterval(lyricsWacht, LYRICS_WACHT_MS);

/* Hintergrund aus dem Cover selbst: winzig verkleinert und weich
   hochgezogen. Einmal gemalt statt eines großen CSS-Weichzeichners.
   Songtext und Bühne (stage.js) nutzen dieselbe Fläche. */
function paintCoverSky(sky, cover) {
  const old = [...sky.children];
  const fade = (el) => el.animate({ opacity: [1, 0] }, { duration: 900, fill: "forwards" }).finished.finally(() => el.remove());
  if (!cover || !cover.naturalWidth) { old.forEach(fade); return; }
  const tiny = document.createElement("canvas"), art = document.createElement("canvas");
  tiny.width = 12; tiny.height = 8;
  tiny.getContext("2d").drawImage(cover, 0, 0, 12, 8);
  art.width = 240; art.height = 160;
  const g = art.getContext("2d");
  g.imageSmoothingQuality = "high";
  if ("filter" in g) g.filter = "blur(16px) saturate(1.5)";
  g.drawImage(tiny, -24, -16, 288, 192);
  sky.append(art);
  art.animate({ opacity: [0, 1] }, { duration: 900, easing: "ease-out" }).finished.finally(() => old.forEach((el) => el.remove()));
}
const lyricsSky = document.getElementById("lyricsSky");
{
  const art = document.getElementById("lyricsArt");
  art.addEventListener("load", () => { if (!lyricsOverlay.classList.contains("hidden")) paintCoverSky(lyricsSky, art); });
  art.addEventListener("error", () => paintCoverSky(lyricsSky, null));
}

async function openLyrics(force = false) {
  if (!nowPlayingMeta) {
    showToast(t("Gerade wird kein Titel abgespielt."));
    return;
  }
  const meta = nowPlayingMeta;
  lyricsShownForKey = `${meta.playlist || ""}::${meta.file || ""}`;
  const token = ++lyricsRequestToken;
  const opening = lyricsOverlay.classList.contains("hidden");
  lyricsOverlay.classList.remove("hidden");
  pbLyrics.classList.add("active");
  pbLyrics.setAttribute("aria-pressed", "true");
  startLyricsLoop();
  const art = document.getElementById("lyricsArt");
  art.src = coverFor(meta);
  if (!lyricsReduced.matches) {
    art.animate(
      { opacity: [0, 1], translate: [opening ? "-28px 0" : "0 18px", "0 0"], scale: [0.94, 1] },
      { duration: 620, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
    );
  }
  lyricsTitle.textContent = meta.title;
  lyricsArtist.textContent = meta.artist || t("Unbekannter Interpret");
  lyricsSyncOffset = loadLyricsSyncOffsetFor(meta.title, meta.artist);
  updateLyricsSyncReadout();
  renderStaticLyrics(t(force ? "Suche erneut …" : "Lade Songtext …"));
  try {
    // Laufzeit aus der Bibliothek bevorzugen: audioEl.duration ist direkt
    // nach einem Trackwechsel noch NaN, und ohne Laufzeit kann die Suche
    // nicht zwischen den Fassungen eines Songs unterscheiden - ein einmal
    // so danebengegriffener Text landet dann als Datei neben dem Titel und
    // bleibt für immer der falsche.
    const trackDuration =
      Number.isFinite(meta.duration) && meta.duration > 0 ? meta.duration : audioEl.duration;
    const data = await fetchLyricsData(meta.playlist, meta.file, meta.title, meta.artist, trackDuration, force);
    if (token !== lyricsRequestToken) return; // a newer track's request superseded this one
    if (data.synced) {
      const lines = parseLrc(data.synced);
      if (lines.length) {
        renderSyncedLyrics(lines);
        return;
      }
    }
    if (data.found) {
      renderStaticLyrics(data.lyrics);
    } else {
      renderStaticLyrics(`${meta.title}\n\n${t("Kein Songtext gefunden.")}`, () => openLyrics(true));
    }
  } catch (err) {
    if (token === lyricsRequestToken) renderStaticLyrics(t("Songtext konnte nicht geladen werden."), () => openLyrics(true));
  }
}

function closeLyrics() {
  lyricsOverlay.classList.add("hidden");
  pbLyrics.classList.remove("active");
  pbLyrics.setAttribute("aria-pressed", "false");
  stopLyricsLoop();
  lyricsSky.replaceChildren();
  lyricsSyncLines = null;
  lyricsActiveIdx = -1;
  lyricsShownForKey = null;
}

