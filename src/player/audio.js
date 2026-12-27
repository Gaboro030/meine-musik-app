/* ===== Web Audio graph: Equalizer + soft fade in/out =====
   createMediaElementSource() can only ever be called once per <audio>
   element (it throws on a second call) and, once called, ALL of that
   element's audio only reaches the speakers through whatever this graph
   connects to - so the chain below must end at audioContext.destination or
   playback goes silent. Built lazily on first user-gesture play, since
   AudioContext starts suspended until a real click/tap resumes it. */
let audioCtx = null;
let masterGain, normalizerCompressor;
/* Zehnband-Equalizer. eqInput/eqOutput sind feste Anschlusspunkte, zwischen
   denen die Filterkette ein- oder ausgehängt wird - so kann "aus" ein
   ECHTES Überbrücken sein (Signal läuft an den Filtern vorbei und die
   Knoten werden freigegeben) statt bloss alle Verstärkungen auf 0 dB zu
   stellen, was den Klang zwar unverändert liesse, aber weiterhin durch
   zehn Filter rechnen würde. */
let eqInput = null, eqOutput = null, eqPreampNode = null, eqLimiter = null;
let eqFilters = [];
let visualizerAnalyser = null;
let gainA = null, gainB = null; // ein Gain pro <audio>-Element - die beiden Crossfade-Rampen
let rgA = null, rgB = null; // ReplayGain pro Element, VOR den Crossfade-Rampen (siehe applyReplayGainFor)
let audioGraphReady = false;
let deckA = null, deckB = null; // DJ-Kanalzuege, siehe makeDjDeck()
let fxInput = null, fxOutput = null; // Effekt-Einschub, siehe features.js
function makeDjDeck() {
  const low = audioCtx.createBiquadFilter();
  low.type = "lowshelf";
  low.frequency.value = 220;
  low.gain.value = 0;
  const mid = audioCtx.createBiquadFilter();
  mid.type = "peaking";
  mid.frequency.value = 1200;
  mid.Q.value = 0.8;
  mid.gain.value = 0;
  const hp = audioCtx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 10;
  hp.Q.value = 0.9;
  const lp = audioCtx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 22000;
  lp.Q.value = 0.9;
  low.connect(mid).connect(hp).connect(lp);
  const echoSend = audioCtx.createGain();
  echoSend.gain.value = 0;
  const delay = audioCtx.createDelay(4);
  delay.delayTime.value = 0.375;
  const fb = audioCtx.createGain();
  fb.gain.value = 0;
  const echoTone = audioCtx.createBiquadFilter();
  echoTone.type = "highpass";
  echoTone.frequency.value = 350;
  lp.connect(echoSend).connect(delay);
  delay.connect(fb).connect(delay);
  delay.connect(echoTone);
  return { input: low, output: lp, low, mid, hp, lp, echoSend, delay, fb, echoOut: echoTone };
}
const activeDeck = () => (audioEl === audioElA ? deckA : deckB);
const otherDeck = () => (audioEl === audioElA ? deckB : deckA);
/* Wurde bisher bei jedem Start auf 0 zurueckgesetzt - eine einmal
   eingestellte Klangfarbe war nach dem naechsten Oeffnen der App weg.
   initAudioGraph() liest diese Werte beim Aufbau des Graphen aus, das
   Laden muss also vor dem ersten Abspielen passieren (hier oben, nicht
   erst bei der UI-Verdrahtung weiter unten). */
const EQ_STORAGE_KEY = "eqSettings";

/* Die zehn Bänder folgen der ISO-Oktavreihe, wie sie jeder Equalizer
   verwendet - jedes Band deckt die doppelte Frequenz des vorherigen ab.
   Aussen Kuhschwanz-Filter (alles darunter bzw. darüber wird mitgenommen),
   dazwischen Glocken mit Q ≈ 1.41: das ist genau eine Oktave Breite, also
   lückenlos aneinander anschliessend, ohne sich gegenseitig aufzuschaukeln. */
const EQ_BAND_DEFS = [
  { hz: 31, type: "lowshelf", label: "31" },
  { hz: 62, type: "peaking", label: "62" },
  { hz: 125, type: "peaking", label: "125" },
  { hz: 250, type: "peaking", label: "250" },
  { hz: 500, type: "peaking", label: "500" },
  { hz: 1000, type: "peaking", label: "1k" },
  { hz: 2000, type: "peaking", label: "2k" },
  { hz: 4000, type: "peaking", label: "4k" },
  { hz: 8000, type: "peaking", label: "8k" },
  { hz: 16000, type: "highshelf", label: "16k" },
];
const EQ_BAND_Q = 1.41;
const EQ_GAIN_LIMIT = 12;
const EQ_GAIN_STEP = 0.5;
const EQ_PREAMP_MIN = -20;
const EQ_PREAMP_MAX = 6;

const clampEqGain = (v) =>
  Number.isFinite(v) ? Math.max(-EQ_GAIN_LIMIT, Math.min(EQ_GAIN_LIMIT, Math.round(v / EQ_GAIN_STEP) * EQ_GAIN_STEP)) : 0;

function loadEqSettings() {
  const fallback = { enabled: true, preamp: 0, gains: EQ_BAND_DEFS.map(() => 0) };
  try {
    const raw = JSON.parse(localStorage.getItem(EQ_STORAGE_KEY) || "null");
    if (!raw || typeof raw !== "object") return fallback;

    // Fremde/kaputte Werte nie ungeprueft in einen Filter schreiben - ein
    // NaN im gain wuerde den ganzen Audio-Graphen verstummen lassen.
    if (Array.isArray(raw.gains)) {
      return {
        enabled: raw.enabled !== false,
        preamp: Number.isFinite(raw.preamp)
          ? Math.max(EQ_PREAMP_MIN, Math.min(EQ_PREAMP_MAX, raw.preamp))
          : 0,
        gains: EQ_BAND_DEFS.map((_, i) => clampEqGain(raw.gains[i])),
      };
    }

    // Alter Dreiband-Stand (bass/mid/treble) - die Einstellung des Nutzers
    // sinngemäss auf die neuen Bänder verteilen statt sie wegzuwerfen.
    const gains = EQ_BAND_DEFS.map(() => 0);
    const bass = clampEqGain(raw.bass);
    const mid = clampEqGain(raw.mid);
    const treble = clampEqGain(raw.treble);
    [0, 1, 2].forEach((i) => (gains[i] = bass));
    [4, 5, 6].forEach((i) => (gains[i] = mid));
    [7, 8, 9].forEach((i) => (gains[i] = treble));
    return { enabled: true, preamp: 0, gains };
  } catch (_) {
    return fallback;
  }
}
const eqSettings = loadEqSettings();

const activeGain = () => (audioEl === audioElA ? gainA : gainB);
const otherGain = () => (audioEl === audioElA ? gainB : gainA);

/* ===== Lautstärke-Normalisierung =====
   Zwei Stufen, die sich gegenseitig ablösen:

   1. ReplayGain (bevorzugt): health.rs hat den Track per ffmpeg-loudnorm
      einmal vermessen und daraus EINEN Korrekturwert in dB abgeleitet.
      Der landet auf einem eigenen GainNode pro <audio>-Element - exakt,
      und die Dynamik im Song bleibt komplett unangetastet.
   2. Kompressor (Notnagel): für alles, was noch nicht vermessen wurde.
      Broadcast-artiges Echtzeit-Leveling, braucht keine Vorab-Analyse,
      zieht aber leise Stellen innerhalb eines Songs mit hoch.

   Für einen vermessenen Track wird der Kompressor bewusst überbrückt: er
   würde die gerade sauber berechnete Korrektur sonst gleich wieder
   zusammendrücken. Beides gemeinsam ergäbe kein besseres, nur ein
   plattgedrücktes Ergebnis. */
const NORMALIZE_ENABLED_KEY = "loudnessNormalize";
let normalizeEnabled = localStorage.getItem(NORMALIZE_ENABLED_KEY) !== "0";
/* "<Playlist>/<Datei>" -> { gain_db, lufs, peak_db }, gemessen von
   health::scan_loudness und dort persistiert. Bleibt leer, solange der
   Nutzer den Scan nie gestartet hat - dann greift überall Stufe 2. */
let loudnessGains = {};
/* Ob der GERADE laufende Track einen gemessenen Wert hat - entscheidet, ob
   der Kompressor mitläuft (siehe oben). */
let currentTrackHasReplayGain = false;

function applyNormalizerSettings() {
  if (!normalizerCompressor) return;
  if (normalizeEnabled && !currentTrackHasReplayGain) {
    normalizerCompressor.threshold.value = -24;
    normalizerCompressor.knee.value = 30;
    normalizerCompressor.ratio.value = 12;
  } else {
    normalizerCompressor.threshold.value = 0;
    normalizerCompressor.knee.value = 0;
    normalizerCompressor.ratio.value = 1;
  }
}
function setNormalizeEnabled(enabled) {
  normalizeEnabled = enabled;
  localStorage.setItem(NORMALIZE_ENABLED_KEY, enabled ? "1" : "0");
  // Beide Elemente nachziehen, nicht nur das aktive: während eines
  // Crossfades läuft der Ghost bereits hörbar mit, seine Korrektur bliebe
  // sonst stehen, bis er selbst zum aktiven Element wird.
  applyReplayGainFor(rgA, audioElA.getAttribute("src") || "");
  applyReplayGainFor(rgB, audioElB.getAttribute("src") || "");
  // Setzt zusätzlich currentTrackHasReplayGain und damit den Kompressor.
  applyReplayGainForActiveTrack(audioEl.getAttribute("src") || "");
}

/* stream_url ist "http://stream.localhost/<Playlist>/<Datei>" (bzw.
   stream://... außerhalb von Windows/Android), beide Segmente
   percent-encoded - siehe stream_url_for() in commands.rs. Daraus lässt
   sich der loudness.json-Schlüssel zurückgewinnen, ohne die ganze
   Bibliothek nach der URL durchsuchen zu müssen. Wichtig für den
   Crossfade-Ghost: der kennt nur seine streamUrl, nicht Playlist+Datei. */
function loudnessKeyFromStreamUrl(url) {
  const parts = String(url || "").split("/");
  if (parts.length < 2) return "";
  try {
    return `${decodeURIComponent(parts[parts.length - 2])}/${decodeURIComponent(parts[parts.length - 1])}`;
  } catch (_) {
    return "";
  }
}

function replayGainFactorFor(streamUrl) {
  if (!normalizeEnabled) return { factor: 1, measured: false };
  const entry = loudnessGains[loudnessKeyFromStreamUrl(streamUrl)];
  if (!entry || typeof entry.gain_db !== "number") return { factor: 1, measured: false };
  // dB -> linearer Amplitudenfaktor.
  return { factor: Math.pow(10, entry.gain_db / 20), measured: true };
}

/* Setzt den ReplayGain-Faktor auf dem Gain-Node, der zu genau diesem
   <audio>-Element gehört. Bewusst PRO ELEMENT und vor den Crossfade-Gains
   im Graphen: während einer Überblendung laufen zwei Songs mit
   unterschiedlichen Korrekturwerten gleichzeitig, ein gemeinsamer Node
   hinter der Mischung könnte nur einen von beiden bedienen. */
function applyReplayGainFor(node, streamUrl) {
  if (!node) return;
  const { factor } = replayGainFactorFor(streamUrl);
  node.gain.value = factor;
}

/* Für den Track, der jetzt aktiv wird: Gain setzen UND den Kompressor
   entsprechend an-/abschalten. */
function applyReplayGainForActiveTrack(streamUrl) {
  const { factor, measured } = replayGainFactorFor(streamUrl);
  const node = audioEl === audioElA ? rgA : rgB;
  if (node) node.gain.value = factor;
  currentTrackHasReplayGain = measured;
  applyNormalizerSettings();
}

async function loadLoudnessGains() {
  try {
    const res = await fetch("/api/health-check/loudness");
    const data = await res.json();
    if (res.ok && data.gains) loudnessGains = data.gains;
  } catch (_) {
    // Kein Backend (Browser-Preview) oder noch nie gescannt - Stufe 2 reicht.
  }
}

/* ===== Skip-Silence =====
   Leise Anfänge/Enden bei jedem Song automatisch überspringen.

   Anfang: EIN sauberer Sprung statt laufendem Stottern. Die alte Version
   pollte live und rückte bei anhaltender Stille alle ~400ms um 1s vor -
   hörte sich wie ein hakender Plattenspieler an ("skippt immer nur so 2
   Sekunden"). Jetzt wird beim Songstart einmalig ein kleines Stück vom
   Dateianfang geholt (Byte-Range, Datei liegt eh lokal), offline decodiert
   und die erste nicht-stille Stelle direkt angesprungen - ein Sprung,
   fertig, bevor man's überhaupt hört.

   Ende: laufende RMS-Prüfung bleibt nötig (wo der Song endet, weiß man erst
   während der Wiedergabe), springt aber ebenfalls in einem Schritt an den
   Rand des Crossfade-/Gapless-Übernahmefensters statt schrittweise. */
const SKIP_SILENCE_KEY = "skipSilenceEnabled";
let skipSilenceEnabled = localStorage.getItem(SKIP_SILENCE_KEY) === "1";
function setSkipSilenceEnabled(enabled) {
  skipSilenceEnabled = enabled;
  localStorage.setItem(SKIP_SILENCE_KEY, enabled ? "1" : "0");
}

const SILENCE_RMS_THRESHOLD = 0.02;
const SILENCE_END_LOOKAHEAD_SECONDS = 40; // vor Songende geprüftes Fenster
let silenceEndStreak = 0;
let silenceCheckBuf = null;
let silenceStartSkipToken = 0;

function currentSignalRms() {
  if (!visualizerAnalyser) return 1; // kein Audio-Graph (uralter Browser) - lieber normal abspielen
  if (!silenceCheckBuf) silenceCheckBuf = new Uint8Array(visualizerAnalyser.fftSize);
  visualizerAnalyser.getByteTimeDomainData(silenceCheckBuf);
  let sumSq = 0;
  for (let i = 0; i < silenceCheckBuf.length; i++) {
    const v = (silenceCheckBuf[i] - 128) / 128;
    sumSq += v * v;
  }
  return Math.sqrt(sumSq / silenceCheckBuf.length);
}

function resetSilenceSkipState() {
  silenceEndStreak = 0;
}

/* Holt nur die ersten ~1MB der Datei (reicht für mehrere Sekunden Audio in
   jeder gängigen Bitrate) und decodiert sie in einem eigenen, kurzlebigen
   OfflineAudioContext - berührt die eigentliche Wiedergabe nicht, liefert
   nur die Startzeit des ersten echten Tons. */
async function findAudioStartOffset(streamUrl) {
  try {
    const res = await fetch(streamUrl, { headers: { Range: "bytes=0-1048575" } });
    const buf = await res.arrayBuffer();
    const Ctx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!Ctx) return 0;
    const scratchCtx = new Ctx(2, 44100 * 30, 44100);
    const decoded = await scratchCtx.decodeAudioData(buf);
    const data = decoded.getChannelData(0);
    const sr = decoded.sampleRate;
    const windowSize = Math.max(1, Math.floor(sr * 0.05)); // 50ms-Fenster
    for (let i = 0; i < data.length - windowSize; i += windowSize) {
      let sumSq = 0;
      for (let j = 0; j < windowSize; j++) sumSq += data[i + j] * data[i + j];
      if (Math.sqrt(sumSq / windowSize) > SILENCE_RMS_THRESHOLD) {
        const t = i / sr;
        return t > 0.4 ? Math.max(0, t - 0.2) : 0; // kleiner Puffer vor dem Einsatz
      }
    }
    return 0; // ganzes Prefix still (oder Decode fehlgeschlagen) - lieber nichts tun
  } catch (_) {
    return 0;
  }
}

async function applySkipSilenceStart(streamUrl) {
  if (!skipSilenceEnabled) return;
  const token = ++silenceStartSkipToken;
  const offset = await findAudioStartOffset(streamUrl);
  // Falls der Track inzwischen gewechselt hat (Token) oder schon weiter
  // ist (z.B. "Weiter hören" sprang schon auf eine spätere Position) -
  // nicht rückwärts springen, nur vorwärts über echte Stille hinweg.
  if (token !== silenceStartSkipToken || offset <= 0) return;
  if (audioEl.src === streamUrl && audioEl.currentTime < offset) {
    audioEl.currentTime = offset;
  }
}

setInterval(() => {
  if (!skipSilenceEnabled || audioEl.paused || crossfadeOverlapActive) return;
  const dur = audioEl.duration;
  if (!isFinite(dur) || dur <= 0) return;
  const t = audioEl.currentTime;

  // Nur außerhalb des Crossfade-/Gapless-Übernahmefensters aktiv - das
  // kümmert sich ab da schon selbst um den nahtlosen Wechsel. Bei
  // anhaltender Stille direkt an den Rand dieses Fensters springen, statt
  // tote Luft abzuspielen; Crossfade/Gapless übernimmt den Rest wie gewohnt.
  const handoffPoint = crossfadeSeconds + GAPLESS_PRELOAD_SECONDS + 0.5;
  const remaining = dur - t;
  if (remaining > handoffPoint && remaining <= SILENCE_END_LOOKAHEAD_SECONDS) {
    if (currentSignalRms() < SILENCE_RMS_THRESHOLD) {
      silenceEndStreak++;
      if (silenceEndStreak >= 7) { // ~1.4s durchgehend still
        audioEl.currentTime = dur - handoffPoint;
        silenceEndStreak = 0;
      }
    } else {
      silenceEndStreak = 0;
    }
  } else {
    silenceEndStreak = 0;
  }
}, 200);

function initAudioGraph() {
  if (audioGraphReady) return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return; // very old browser - playback still works, just no EQ/fade
  audioCtx = new Ctx();
  const sourceA = audioCtx.createMediaElementSource(audioElA);
  const sourceB = audioCtx.createMediaElementSource(audioElB);
  gainA = audioCtx.createGain();
  gainA.gain.value = 1;
  gainB = audioCtx.createGain();
  gainB.gain.value = 0; // B startet stumm - wird erst als Crossfade-Partner hochgerampt

  // ReplayGain-Korrektur pro Element. Sitzt VOR gainA/gainB, damit die
  // Crossfade-Rampen weiterhin sauber zwischen 0 und 1 fahren können,
  // ohne den Korrekturwert einrechnen zu müssen. 1 = keine Korrektur
  // (Track nicht vermessen oder Normalisierung aus).
  rgA = audioCtx.createGain();
  rgA.gain.value = 1;
  rgB = audioCtx.createGain();
  rgB.gain.value = 1;

  // Feste Anschlusspunkte des Equalizers. Was dazwischen liegt, hängt
  // rebuildEqChain() ein bzw. aus - die Quellen und alles danach bleiben
  // dabei unangetastet, es wird also nie am laufenden Signalweg
  // herumgesteckt.
  eqInput = audioCtx.createGain();
  eqOutput = audioCtx.createGain();

  // Begrenzer als letzte Instanz vor dem Ausgang. Zehn Bänder mit je bis
  // zu +12 dB können ein sowieso schon lautes Master mühelos über 0 dBFS
  // treiben - das klingt nicht "lauter", sondern verzerrt. Ratio 12 mit
  // hartem Knie direkt unter der Vollaussteuerung fängt genau diese
  // Spitzen ab und lässt alles darunter unberührt. Bewusst ohne
  // Bedienelement: das ist ein Schutz, keine Klangeinstellung.
  eqLimiter = audioCtx.createDynamicsCompressor();
  eqLimiter.threshold.value = -1;
  eqLimiter.knee.value = 0;
  eqLimiter.ratio.value = 12;
  eqLimiter.attack.value = 0.003;
  eqLimiter.release.value = 0.1;

  // Audio-Normalisierung: downloads from all over YouTube swing wildly in
  // loudness (a quiet acoustic rip next to a hot-mastered pop track). A
  // compressor evens that out automatically instead of everyone having to
  // ride the volume knob per song - fairly aggressive "broadcast leveling"
  // settings so quiet tracks get pulled up close to loud ones.
  normalizerCompressor = audioCtx.createDynamicsCompressor();
  normalizerCompressor.attack.value = 0.003;
  normalizerCompressor.release.value = 0.25;
  applyNormalizerSettings();

  masterGain = audioCtx.createGain();
  masterGain.gain.value = 1;

  // Analyser NACH masterGain abgegriffen: erfasst so das kombinierte
  // Signal beider Crossfade-Elemente (egal welches gerade aktiv ist oder
  // ob gerade überblendet wird), nicht nur eines davon einzeln.
  visualizerAnalyser = audioCtx.createAnalyser();
  visualizerAnalyser.fftSize = 128;
  visualizerAnalyser.smoothingTimeConstant = 0.8;

  // Eigener, feiner Analyser fuer Beat-Leuchten und -Spitzen: 1024er FFT
  // (~43 Hz pro Band, also echter Bass in den untersten Baendern) und
  // KEINE Glaettung - der Visualizer-Analyser oben buegelte Schlaege weg,
  // deshalb sprang das Leuchten vorher fast nie an. Haengt nur lauschend
  // am masterGain, nicht im Signalweg.
  beatAnalyser = audioCtx.createAnalyser();
  beatAnalyser.fftSize = 1024;
  beatAnalyser.smoothingTimeConstant = 0;
  masterGain.connect(beatAnalyser);

  // Eigene Lautstärke als ALLERLETZTES Glied - siehe "Lautstärke" bei
  // applyVolume(). Hinter dem Analyser, damit Visualizer und
  // Stille-Erkennung den Pegel unabhängig von der Lautstärke sehen.
  userVolumeGain = audioCtx.createGain();
  userVolumeGain.gain.value = volumeToGain(volumePos);

  // DJ-Kanalzug pro Deck (Bass-Regler, Hochpass, Echo-Send) zwischen
  // ReplayGain und Crossfade-Gain. In Ruhestellung klanglich neutral; nur
  // die DJ-Uebergaenge (dj-mix.js) fahren ihn. Das Echo haengt HINTER
  // dem Hochpass, aber VOR dem Deck-Gain, damit die Echo-Fahne nach dem
  // Ausblenden des Decks weiterklingt.
  deckA = makeDjDeck();
  deckB = makeDjDeck();
  sourceA.connect(rgA).connect(deckA.input);
  deckA.output.connect(gainA).connect(eqInput);
  deckA.echoOut.connect(eqInput);
  sourceB.connect(rgB).connect(deckB.input);
  deckB.output.connect(gainB).connect(eqInput);
  deckB.echoOut.connect(eqInput);
  // Effekt-Einschub (features.js: Karaoke, Tonhoehe, Hall) zwischen EQ und
  // Normalisierung. Ohne Effekte ist fxInput direkt mit fxOutput verbunden.
  fxInput = audioCtx.createGain();
  fxOutput = audioCtx.createGain();
  eqOutput.connect(fxInput);
  fxInput.connect(fxOutput);
  fxOutput.connect(normalizerCompressor).connect(eqLimiter).connect(masterGain);
  masterGain.connect(visualizerAnalyser).connect(userVolumeGain).connect(audioCtx.destination);
  rebuildEqChain();
  // Klang-Effekte (features.js) einhaengen, sobald der Graph steht
  setTimeout(() => { if (window.ResonFx) window.ResonFx.graphReady(); }, 0);
  audioGraphReady = true;
  // Ab jetzt gilt der End-Gain: Elemente auf 1, sonst wäre doppelt gedämpft.
  pushVolumeGain();
}

/* Hängt die Filterkette zwischen eqInput und eqOutput ein - oder, wenn der
   Equalizer aus ist, verbindet beide direkt und gibt die Filter frei.
   Wird bei jedem Ein-/Ausschalten aufgerufen. */
function rebuildEqChain() {
  if (!audioCtx || !eqInput || !eqOutput) return;
  eqInput.disconnect();
  eqFilters.forEach((f) => f.disconnect());
  if (eqPreampNode) eqPreampNode.disconnect();
  eqFilters = [];
  eqPreampNode = null;

  if (!eqSettings.enabled) {
    eqInput.connect(eqOutput); // echtes Überbrücken
    return;
  }

  eqPreampNode = audioCtx.createGain();
  eqPreampNode.gain.value = dbToGain(eqSettings.preamp);
  eqFilters = EQ_BAND_DEFS.map((def, i) => {
    const filter = audioCtx.createBiquadFilter();
    filter.type = def.type;
    filter.frequency.value = def.hz;
    // Kuhschwanz-Filter ignorieren Q (Web Audio rechnet dort fest mit
    // Steilheit 1) - setzen schadet nicht, wirkt aber nur bei "peaking".
    filter.Q.value = EQ_BAND_Q;
    filter.gain.value = eqSettings.gains[i];
    return filter;
  });

  let node = eqInput.connect(eqPreampNode);
  eqFilters.forEach((f) => {
    node = node.connect(f);
  });
  node.connect(eqOutput);
}

function dbToGain(db) {
  return Math.pow(10, db / 20);
}

/* Alle Werte weich nachziehen statt hart setzen: ein Sprung im
   Filter-Gain knackst hörbar, gerade wenn man einen Regler zieht oder
   einen Modus wechselt. ~30ms Zeitkonstante ist schnell genug, um sich
   unmittelbar anzufühlen, und langsam genug, um nicht zu klicken. */
const EQ_RAMP_SECONDS = 0.03;
function applyEqToGraph() {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  if (eqPreampNode) eqPreampNode.gain.setTargetAtTime(dbToGain(eqSettings.preamp), now, EQ_RAMP_SECONDS);
  eqFilters.forEach((filter, i) => {
    filter.gain.setTargetAtTime(eqSettings.gains[i], now, EQ_RAMP_SECONDS);
  });
}

/* ===== Equalizer =====
   Zehn Bänder auf der ISO-Oktavreihe (siehe EQ_BAND_DEFS weiter oben),
   ±12 dB in 0,5-dB-Schritten, dazu eine Vorverstärkung und ein
   Ein/Aus-Schalter, der die Filter wirklich aus dem Signalweg nimmt.

   "Flach" steht bewusst als Modus in derselben Reihe und nicht nur als
   Zurücksetzen-Knopf: es ist die Neutralstellung, die man genauso
   auswählt wie jede andere.

   Bewusst NICHT eingebaut: eine Automatik, die selbst am Klang dreht. Ein
   Equalizer, der sich hinter dem Rücken des Nutzers ändert, macht jede
   eigene Einstellung unerklärlich. */
const EQ_PRESETS = [
  { id: "flat", label: "Flach", gains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { id: "acoustic", label: "Akustik", gains: [4, 4, 3, 1, 1.5, 1.5, 3, 3.5, 3, 2] },
  { id: "bassboost", label: "Bass-Boost", gains: [7, 6, 5, 3, 1, 0, 0, 0, 0, 0] },
  { id: "basscut", label: "Bass-Absenkung", gains: [-7, -6, -5, -3, -1, 0, 0, 0, 0, 0] },
  { id: "classic", label: "Klassik", gains: [4, 3.5, 3, 2.5, -1.5, -1.5, 0, 2, 3, 3.5] },
  { id: "dance", label: "Dance", gains: [6, 5, 3, 0, 2, 3, 4, 3.5, 2, 0] },
  { id: "electro", label: "Elektro", gains: [5, 4, 1, 0, -2, 2, 1, 1, 4, 5] },
  { id: "hiphop", label: "Hip-Hop", gains: [6, 5.5, 3, 1.5, -1, -1, 1.5, 2, 3, 3.5] },
  { id: "jazz", label: "Jazz", gains: [4, 3, 1.5, 2, -1.5, -1.5, 0, 1.5, 3, 4] },
  { id: "latin", label: "Latin", gains: [5, 4, 0, 0, -1.5, -1.5, -1.5, 0, 3.5, 5] },
  { id: "metal", label: "Metal", gains: [5, 4, 1.5, 3, -1, -1.5, 0, 2.5, 4, 3] },
  { id: "pop", label: "Pop", gains: [-1.5, -1, 0, 2, 4, 4, 2, 0, -1, -1.5] },
  { id: "rock", label: "Rock", gains: [5, 4, 3, 1.5, -0.5, -1, 0.5, 3, 4, 4.5] },
  { id: "vocal", label: "Stimme", gains: [-3, -3, -1.5, 1.5, 4, 5, 4.5, 3, 1, 0] },
  // Leise hören: Bass runter (dröhnt nachts durch die Wand), Mitten hoch,
  // damit Stimmen trotz geringer Lautstärke verständlich bleiben.
  { id: "night", label: "Nachtmodus", gains: [-6, -5, -3, 0, 2, 3, 3, 1.5, 0, -1] },
];

/* Eigene Modi des Nutzers. Gleiche Form wie oben, plus `custom: true` als
   Unterscheidungsmerkmal - nur die dürfen umbenannt und gelöscht werden. */
const EQ_USER_PRESETS_KEY = "eqUserPresets";
function loadEqUserPresets() {
  try {
    const raw = JSON.parse(localStorage.getItem(EQ_USER_PRESETS_KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((p) => p && typeof p.id === "string" && typeof p.name === "string" && Array.isArray(p.gains))
      .map((p) => ({
        id: p.id,
        label: p.name,
        custom: true,
        preamp: Number.isFinite(p.preamp) ? Math.max(EQ_PREAMP_MIN, Math.min(EQ_PREAMP_MAX, p.preamp)) : 0,
        gains: EQ_BAND_DEFS.map((_, i) => clampEqGain(p.gains[i])),
      }));
  } catch (_) {
    return [];
  }
}
let eqUserPresets = loadEqUserPresets();
function saveEqUserPresets() {
  localStorage.setItem(
    EQ_USER_PRESETS_KEY,
    JSON.stringify(eqUserPresets.map((p) => ({ id: p.id, name: p.label, gains: p.gains, preamp: p.preamp })))
  );
}

const eqModal = document.getElementById("eqModal");
const eqPresetRow = document.getElementById("eqPresetRow");
const eqSlidersRow = document.getElementById("eqSliders");
const eqCurveCanvas = document.getElementById("eqCurve");
const eqCurveCtx = eqCurveCanvas.getContext("2d");
const eqPowerBtn = document.getElementById("eqPowerBtn");
const eqPowerLabel = document.getElementById("eqPowerLabel");
const eqPreampWrap = document.getElementById("eqPreampWrap");
const eqPreampTrack = eqPreampWrap.querySelector(".eq-preamp-track");
const eqPreampFill = document.getElementById("eqPreampFill");
const eqPreampHandle = document.getElementById("eqPreampHandle");
const eqPreampValue = document.getElementById("eqPreampValue");
const eqPresetActions = document.getElementById("eqPresetActions");
const eqSaveRow = document.getElementById("eqSaveRow");
const eqPresetNameInput = document.getElementById("eqPresetNameInput");
const eqDockBtn = document.getElementById("eqDockBtn");

function saveEqSettings() {
  localStorage.setItem(EQ_STORAGE_KEY, JSON.stringify(eqSettings));
}

/* ===== Frequenzgang =====
   Die Kurve wird gerechnet, nicht am Graphen gemessen: getFrequencyResponse()
   gibt es nur an echten Filterknoten, und die existieren weder vor der
   ersten Wiedergabe (der AudioContext darf ohne Nutzergeste nicht starten)
   noch im überbrückten Zustand. Die Formeln sind dieselben, aus denen Web
   Audio seine Biquads baut (Audio-EQ-Cookbook), das Bild stimmt also mit
   dem überein, was man hört. Kuhschwanz-Filter rechnet Web Audio fest mit
   Steilheit S = 1, deshalb taucht Q dort nicht auf. */
/* Die Koeffizienten haengen NUR vom Band ab (Typ, Frequenz, Q, Verstaerkung),
   nicht von der Stelle, an der man den Frequenzgang abliest. Frueher wurden
   sie fuer jeden der 160 Kurvenpunkte neu gerechnet - also 160-mal dieselbe
   Wurzel- und Winkelrechnerei pro Band, 1600-mal pro Bild waehrend man an
   einem Regler zieht. Jetzt einmal pro Band, dann nur noch auswerten. */
function biquadCoefficients(type, f0, q, gainDb, fs) {
  if (gainDb === 0) return null; // neutrales Band: exakt 0 dB, nichts zu rechnen
  const A = Math.pow(10, gainDb / 40);
  const w0 = (2 * Math.PI * f0) / fs;
  const cosW0 = Math.cos(w0);
  const sinW0 = Math.sin(w0);
  let b0, b1, b2, a0, a1, a2;
  if (type === "peaking") {
    const alpha = sinW0 / (2 * q);
    b0 = 1 + alpha * A;
    b1 = -2 * cosW0;
    b2 = 1 - alpha * A;
    a0 = 1 + alpha / A;
    a1 = -2 * cosW0;
    a2 = 1 - alpha / A;
  } else {
    // S = 1  =>  2*sqrt(A)*alpha vereinfacht sich zu sin(w0)*sqrt(2A)
    const twoSqrtAAlpha = sinW0 * Math.sqrt(2 * A);
    if (type === "lowshelf") {
      b0 = A * (A + 1 - (A - 1) * cosW0 + twoSqrtAAlpha);
      b1 = 2 * A * (A - 1 - (A + 1) * cosW0);
      b2 = A * (A + 1 - (A - 1) * cosW0 - twoSqrtAAlpha);
      a0 = A + 1 + (A - 1) * cosW0 + twoSqrtAAlpha;
      a1 = -2 * (A - 1 + (A + 1) * cosW0);
      a2 = A + 1 + (A - 1) * cosW0 - twoSqrtAAlpha;
    } else {
      b0 = A * (A + 1 + (A - 1) * cosW0 + twoSqrtAAlpha);
      b1 = -2 * A * (A - 1 + (A + 1) * cosW0);
      b2 = A * (A + 1 + (A - 1) * cosW0 - twoSqrtAAlpha);
      a0 = A + 1 - (A - 1) * cosW0 + twoSqrtAAlpha;
      a1 = 2 * (A - 1 - (A + 1) * cosW0);
      a2 = A + 1 - (A - 1) * cosW0 - twoSqrtAAlpha;
    }
  }
  return { b0, b1, b2, a0, a1, a2 };
}

/* |H(e^jw)| eines Biquads an der Stelle f, in dB. */
function biquadMagnitudeDbAt(c, f, fs) {
  const w = (2 * Math.PI * f) / fs;
  const cosW = Math.cos(w);
  const sinW = Math.sin(w);
  // cos(2w)/sin(2w) aus cos(w)/sin(w) statt zwei weiterer Winkelfunktionen
  const cos2W = 2 * cosW * cosW - 1;
  const sin2W = 2 * sinW * cosW;
  const numRe = c.b0 + c.b1 * cosW + c.b2 * cos2W;
  const numIm = -(c.b1 * sinW + c.b2 * sin2W);
  const denRe = c.a0 + c.a1 * cosW + c.a2 * cos2W;
  const denIm = -(c.a1 * sinW + c.a2 * sin2W);
  const den = Math.hypot(denRe, denIm);
  if (den === 0) return 0;
  return 20 * Math.log10(Math.hypot(numRe, numIm) / den);
}

/* Beträge in dB an einer Stelle, gegeben die schon berechneten
   Koeffizienten aller Bänder. Hintereinandergeschaltete Filter
   multiplizieren ihre Beträge - in dB heisst das schlicht addieren. */
function eqMagnitudeDbFrom(coeffs, f, fs) {
  let db = eqSettings.preamp;
  for (let i = 0; i < coeffs.length; i++) {
    if (coeffs[i]) db += biquadMagnitudeDbAt(coeffs[i], f, fs);
  }
  return db;
}

/* Bequemer Einzelaufruf (Tests, Einzelabfragen) - die Kurve selbst nutzt
   den Weg oben und rechnet die Koeffizienten nur einmal pro Band. */
function eqMagnitudeDbAt(f) {
  const fs = audioCtx ? audioCtx.sampleRate : 48000;
  return eqMagnitudeDbFrom(currentEqCoefficients(fs), f, fs);
}

function currentEqCoefficients(fs) {
  return EQ_BAND_DEFS.map((def, i) => biquadCoefficients(def.type, def.hz, EQ_BAND_Q, eqSettings.gains[i], fs));
}

const EQ_CURVE_MIN_HZ = 20;
const EQ_CURVE_MAX_HZ = 20000;
const EQ_CURVE_RANGE_DB = 15; // etwas mehr als ±12, damit Spitzen nicht anstossen

/* Farben einmal lesen und merken - beim Ziehen an einem Regler wird die
   Kurve pro Bild neu gezeichnet, getComputedStyle erzwingt aber jedes Mal
   eine Stilberechnung. Der Beobachter weiter oben (Wellenform) verwirft
   auch diesen Speicher beim Themenwechsel. */
let eqCurveColors = null;
function eqCurvePalette() {
  if (eqCurveColors) return eqCurveColors;
  const style = getComputedStyle(document.documentElement);
  eqCurveColors = {
    grid: style.getPropertyValue("--sp-border").trim() || "rgba(255,255,255,0.2)",
    accent: style.getPropertyValue("--sp-green").trim() || "#1db954",
    muted: style.getPropertyValue("--sp-muted").trim() || "#a0a0a0",
  };
  return eqCurveColors;
}

function drawEqCurve() {
  const rect = eqCurveCanvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return; // Modal noch zu
  const dpr = window.devicePixelRatio || 1;
  const w = Math.round(rect.width * dpr);
  const h = Math.round(rect.height * dpr);
  if (eqCurveCanvas.width !== w || eqCurveCanvas.height !== h) {
    eqCurveCanvas.width = w;
    eqCurveCanvas.height = h;
  }
  const ctx = eqCurveCtx;
  ctx.clearRect(0, 0, w, h);

  const { grid: gridColor, accent, muted } = eqCurvePalette();

  const logMin = Math.log10(EQ_CURVE_MIN_HZ);
  const logMax = Math.log10(EQ_CURVE_MAX_HZ);
  const xOf = (f) => ((Math.log10(f) - logMin) / (logMax - logMin)) * w;
  const yOf = (db) => h / 2 - (db / EQ_CURVE_RANGE_DB) * (h / 2);

  ctx.lineWidth = dpr;
  ctx.strokeStyle = gridColor;
  [-12, -6, 6, 12].forEach((db) => {
    ctx.beginPath();
    ctx.moveTo(0, yOf(db));
    ctx.lineTo(w, yOf(db));
    ctx.stroke();
  });
  EQ_BAND_DEFS.forEach((def) => {
    ctx.beginPath();
    ctx.moveTo(xOf(def.hz), 0);
    ctx.lineTo(xOf(def.hz), h);
    ctx.stroke();
  });
  ctx.strokeStyle = muted;
  ctx.beginPath();
  ctx.moveTo(0, yOf(0));
  ctx.lineTo(w, yOf(0));
  ctx.stroke();

  // Im überbrückten Zustand die tatsächliche Wirkung zeigen: eine gerade
  // Linie auf 0 dB. Sonst behauptete das Bild eine Klangformung, die
  // gerade gar nicht im Signalweg hängt.
  ctx.lineWidth = 2 * dpr;
  ctx.strokeStyle = eqSettings.enabled ? accent : muted;
  ctx.beginPath();
  const steps = 160;
  // Koeffizienten EINMAL pro Band, nicht pro Kurvenpunkt.
  const fs = audioCtx ? audioCtx.sampleRate : 48000;
  const coeffs = eqSettings.enabled ? currentEqCoefficients(fs) : null;
  for (let i = 0; i <= steps; i++) {
    const f = Math.pow(10, logMin + ((logMax - logMin) * i) / steps);
    const db = coeffs ? eqMagnitudeDbFrom(coeffs, f, fs) : 0;
    const y = Math.max(0, Math.min(h, yOf(db)));
    if (i === 0) ctx.moveTo(0, y);
    else ctx.lineTo(xOf(f), y);
  }
  ctx.stroke();
}

/* Welcher Modus entspricht der aktuellen Einstellung? Leerer Name, sobald
   von Hand nachgeregelt wurde - dann ist "Benutzerdefiniert" markiert. */
function activeEqPresetId() {
  const hit = EQ_PRESETS.concat(eqUserPresets).find(
    (p) =>
      (p.preamp || 0) === eqSettings.preamp &&
      p.gains.every((g, i) => Math.abs(g - eqSettings.gains[i]) < 0.001)
  );
  return hit ? hit.id : "";
}

/* ===== Regler-Reihe =====
   Bahnmasse gemessen halten statt bei jeder Bewegung neu abzufragen -
   gleiche Begründung wie bei den Reglern in der Player-Leiste. */
const eqFaderEls = []; // pro Band { fader, fill, knob, value }
let eqFaderHeight = 0;
let eqPreampTrackWidth = 0;
function measureEqTracks() {
  eqFaderHeight = eqFaderEls.length ? eqFaderEls[0].fader.clientHeight : 0;
  eqPreampTrackWidth = eqPreampTrack.clientWidth;
}

function renderEqBand(i) {
  const el = eqFaderEls[i];
  if (!el) return;
  const val = eqSettings.gains[i];
  const pct = (val + EQ_GAIN_LIMIT) / (2 * EQ_GAIN_LIMIT); // 0 = ganz unten, 1 = ganz oben
  el.knob.style.transform = `translate(-50%, 50%) translateY(${-pct * eqFaderHeight}px)`;
  // Füllung wächst aus der Mitte (0 dB) nach oben oder unten. Zwei halbe
  // Bahnen statt einer ganzen, weil scaleY um die Mitte sonst in BEIDE
  // Richtungen wachsen würde.
  const frac = Math.abs(val) / EQ_GAIN_LIMIT;
  if (val >= 0) {
    el.fill.style.top = "0";
    el.fill.style.bottom = "50%";
    el.fill.style.transformOrigin = "center bottom";
  } else {
    el.fill.style.top = "50%";
    el.fill.style.bottom = "0";
    el.fill.style.transformOrigin = "center top";
  }
  el.fill.style.transform = `scaleY(${frac})`;
  el.value.textContent = `${val > 0 ? "+" : ""}${val.toFixed(1)}`;
  el.fader.setAttribute("aria-valuenow", String(val));
  el.fader.setAttribute("aria-valuetext", `${val > 0 ? "+" : ""}${val.toFixed(1)} dB`);
}

function setEqBandGain(i, val, opts) {
  const clamped = clampEqGain(val);
  if (clamped === eqSettings.gains[i]) {
    if (opts && opts.force) renderEqBand(i);
    return;
  }
  eqSettings.gains[i] = clamped;
  if (eqFilters[i] && audioCtx) {
    eqFilters[i].gain.setTargetAtTime(clamped, audioCtx.currentTime, EQ_RAMP_SECONDS);
  }
  saveEqSettings();
  renderEqBand(i);
  drawEqCurve();
  renderEqPresetRow();
  updateEqTriggerState();
}

const pctToDb = (pct) => pct * 2 * EQ_GAIN_LIMIT - EQ_GAIN_LIMIT;

function buildEqSliders() {
  EQ_BAND_DEFS.forEach((def, i) => {
    const band = document.createElement("div");
    band.className = "eq-band";

    const fader = document.createElement("div");
    fader.className = "eq-fader";
    fader.tabIndex = 0;
    fader.setAttribute("role", "slider");
    fader.setAttribute("aria-valuemin", String(-EQ_GAIN_LIMIT));
    fader.setAttribute("aria-valuemax", String(EQ_GAIN_LIMIT));
    fader.setAttribute("aria-label", `${def.hz} Hz`);

    const track = document.createElement("div");
    track.className = "eq-fader-track";
    const fill = document.createElement("div");
    fill.className = "eq-fader-fill";
    const knob = document.createElement("div");
    knob.className = "eq-fader-knob";
    track.append(fill, knob);
    fader.appendChild(track);

    const value = document.createElement("span");
    value.className = "eq-band-value";
    const label = document.createElement("span");
    label.className = "eq-band-label";
    label.textContent = def.label;

    band.append(fader, value, label);
    eqSlidersRow.appendChild(band);
    eqFaderEls[i] = { fader, fill, knob, value };

    let gainBeforeDrag = 0;
    attachDragSlider({
      wrap: fader,
      track: fader,
      axis: "y",
      onStart: () => {
        measureEqTracks();
        gainBeforeDrag = eqSettings.gains[i];
      },
      onPreview: (pct) => setEqBandGain(i, pctToDb(pct)),
      onCommit: (pct) => {
        // pct === null heisst abgebrochen. Der häufigste Fall dafür ist auf
        // dem Handy KEIN Systemereignis, sondern ein waagerechtes Wischen
        // zum Scrollen der Bandreihe, das auf einem Regler beginnt: der
        // Browser übernimmt die Geste und schickt pointercancel. Ohne das
        // Zurücksetzen bliebe das Band auf dem Wert stehen, den der Finger
        // beim Aufsetzen zufällig getroffen hat.
        if (pct !== null) setEqBandGain(i, pctToDb(pct));
        else setEqBandGain(i, gainBeforeDrag, { force: true });
      },
      // Doppeltipp stellt genau dieses Band wieder auf neutral - exakt
      // 0,0 dB per Hand zu treffen ist auf einem Handy praktisch unmöglich.
      onDoubleTap: () => setEqBandGain(i, 0, { force: true }),
    });

    fader.addEventListener("keydown", (e) => {
      const step = e.shiftKey ? 1 : EQ_GAIN_STEP;
      if (e.key === "ArrowUp" || e.key === "ArrowRight") setEqBandGain(i, eqSettings.gains[i] + step);
      else if (e.key === "ArrowDown" || e.key === "ArrowLeft") setEqBandGain(i, eqSettings.gains[i] - step);
      else if (e.key === "Home") setEqBandGain(i, 0, { force: true });
      else return;
      e.preventDefault();
    });
  });
}

/* ===== Vorverstärkung =====
   Wer mehrere Bänder anhebt, macht damit alles lauter und riskiert, dass
   der Begrenzer dauernd arbeitet. Mit der Vorverstärkung nimmt man das
   pauschal wieder zurück, ohne die Form der Kurve zu verändern. */
function renderEqPreamp() {
  const pct = (eqSettings.preamp - EQ_PREAMP_MIN) / (EQ_PREAMP_MAX - EQ_PREAMP_MIN);
  eqPreampFill.style.transform = `scaleX(${pct})`;
  eqPreampHandle.style.transform = `translate(-50%, -50%) translateX(${pct * eqPreampTrackWidth}px)`;
  eqPreampValue.textContent = `${eqSettings.preamp > 0 ? "+" : ""}${eqSettings.preamp.toFixed(1)} dB`;
}

function setEqPreamp(db) {
  const clamped = Math.max(
    EQ_PREAMP_MIN,
    Math.min(EQ_PREAMP_MAX, Math.round(db / EQ_GAIN_STEP) * EQ_GAIN_STEP)
  );
  if (clamped === eqSettings.preamp) return;
  eqSettings.preamp = clamped;
  if (eqPreampNode && audioCtx) {
    eqPreampNode.gain.setTargetAtTime(dbToGain(clamped), audioCtx.currentTime, EQ_RAMP_SECONDS);
  }
  saveEqSettings();
  renderEqPreamp();
  drawEqCurve();
  renderEqPresetRow();
  updateEqTriggerState();
}

const pctToPreampDb = (pct) => EQ_PREAMP_MIN + pct * (EQ_PREAMP_MAX - EQ_PREAMP_MIN);

let preampBeforeDrag = 0;
attachDragSlider({
  wrap: eqPreampWrap,
  track: eqPreampTrack,
  onStart: () => {
    measureEqTracks();
    preampBeforeDrag = eqSettings.preamp;
  },
  onPreview: (pct) => setEqPreamp(pctToPreampDb(pct)),
  onCommit: (pct) => {
    if (pct !== null) setEqPreamp(pctToPreampDb(pct));
    else setEqPreamp(preampBeforeDrag); // abgebrochene Geste ändert nichts
  },
  onDoubleTap: () => setEqPreamp(0),
});

/* ===== Modus-Reihe ===== */
/* Beim Moduswechsel bewusst langsamer als beim Ziehen an einem Regler:
   zehn Bänder springen sonst gleichzeitig, was als harter Klangbruch
   auffällt. Eine Zeitkonstante von 0,08s ist nach rund 250ms am Ziel -
   dieselbe Dauer, in der auch die Regler sichtbar hinüberfahren. */
const EQ_PRESET_RAMP_SECONDS = 0.08;
const EQ_PRESET_ANIM_MS = 260;
let eqPresetAnimTimer = null;

function applyEqPreset(preset) {
  eqSettings.gains = preset.gains.slice();
  eqSettings.preamp = preset.preamp || 0;
  saveEqSettings();
  if (audioCtx) {
    const now = audioCtx.currentTime;
    if (eqPreampNode) eqPreampNode.gain.setTargetAtTime(dbToGain(eqSettings.preamp), now, EQ_PRESET_RAMP_SECONDS);
    eqFilters.forEach((filter, i) => {
      filter.gain.setTargetAtTime(eqSettings.gains[i], now, EQ_PRESET_RAMP_SECONDS);
    });
  }
  eqSlidersRow.classList.add("eq-animating");
  eqPreampWrap.classList.add("eq-animating");
  clearTimeout(eqPresetAnimTimer);
  eqPresetAnimTimer = setTimeout(() => {
    eqSlidersRow.classList.remove("eq-animating");
    eqPreampWrap.classList.remove("eq-animating");
  }, EQ_PRESET_ANIM_MS);
  renderEqAll();
}

function renderEqPresetRow() {
  const activeId = activeEqPresetId();
  eqPresetRow.querySelectorAll(".eq-preset-btn").forEach((btn) => {
    const on = btn.dataset.preset === activeId;
    btn.classList.toggle("active", on);
    btn.setAttribute("aria-pressed", String(on));
  });
  // Umbenennen/Löschen nur bei einem selbst gespeicherten Modus anbieten.
  eqPresetActions.classList.toggle("hidden", !eqUserPresets.some((p) => p.id === activeId));
}

function buildEqPresetRow() {
  eqPresetRow.textContent = "";

  // "Benutzerdefiniert" ist kein anwählbarer Modus, sondern die Anzeige
  // dafür, dass die aktuelle Einstellung zu keinem gespeicherten passt -
  // deshalb ohne Klickwirkung, aber in derselben Reihe, damit sichtbar
  // ist, WO man gerade steht.
  const customChip = document.createElement("span");
  customChip.className = "eq-preset-btn eq-preset-custom";
  customChip.dataset.preset = "";
  customChip.dataset.i18n = "Benutzerdefiniert";
  customChip.textContent = t("Benutzerdefiniert");
  eqPresetRow.appendChild(customChip);

  EQ_PRESETS.concat(eqUserPresets).forEach((preset) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "eq-preset-btn";
    if (preset.custom) btn.classList.add("eq-preset-own");
    btn.dataset.preset = preset.id;
    if (!preset.custom) {
      // data-i18n zusätzlich zum sofortigen t(): die Knöpfe entstehen erst
      // nach dem ersten applyStaticI18n(), ohne das Attribut bliebe ihre
      // Beschriftung beim späteren Sprachwechsel stehen. Eigene Modi
      // tragen einen selbst gewählten Namen und werden nie übersetzt.
      btn.dataset.i18n = preset.label;
    }
    btn.textContent = preset.custom ? preset.label : t(preset.label);
    btn.addEventListener("click", () => applyEqPreset(preset));
    eqPresetRow.appendChild(btn);
  });
}

/* ===== Ein/Aus ===== */
function setEqEnabled(enabled) {
  if (eqSettings.enabled === enabled) return;
  eqSettings.enabled = enabled;
  saveEqSettings();
  if (audioCtx && eqOutput) {
    // Kurz absenken, umstecken, wieder aufblenden: das Umhängen der Kette
    // ist ein Sprung im Signal und würde sonst knacksen.
    eqOutput.gain.setTargetAtTime(0, audioCtx.currentTime, 0.008);
    setTimeout(() => {
      rebuildEqChain();
      if (audioCtx && eqOutput) eqOutput.gain.setTargetAtTime(1, audioCtx.currentTime, 0.008);
    }, 40);
  }
  renderEqAll();
}

function renderEqPower() {
  eqPowerBtn.classList.toggle("on", eqSettings.enabled);
  eqPowerBtn.setAttribute("aria-pressed", String(eqSettings.enabled));
  const key = eqSettings.enabled ? "Equalizer an" : "Equalizer aus";
  eqPowerLabel.dataset.i18n = key;
  eqPowerLabel.textContent = t(key);
  // Regler UND Vorverstärkung stillegen, solange überbrückt wird: ein
  // Regler, der sich bewegen lässt, ohne dass sich etwas ändert, ist
  // schlimmer als einer, der sichtbar gesperrt ist.
  eqSlidersRow.classList.toggle("eq-bypassed", !eqSettings.enabled);
  eqPreampWrap.classList.toggle("eq-bypassed", !eqSettings.enabled);
}

/* Auslöser leuchten, solange der Klang nicht neutral ist - sonst merkt man
   einen vergessenen Bass-Boost nie. Im überbrückten Zustand nie. */
function updateEqTriggerState() {
  const shaped =
    eqSettings.enabled && (eqSettings.preamp !== 0 || eqSettings.gains.some((g) => g !== 0));
  eqDockBtn.classList.toggle("active", shaped);
}

function renderEqAll() {
  measureEqTracks();
  EQ_BAND_DEFS.forEach((_, i) => renderEqBand(i));
  renderEqPreamp();
  renderEqPresetRow();
  renderEqPower();
  updateEqTriggerState();
  drawEqCurve();
}

/* ===== Eigene Modi speichern / umbenennen / löschen ===== */
let eqSaveMode = null; // "new" | "rename"

function openEqSaveRow(mode) {
  eqSaveMode = mode;
  eqSaveRow.classList.remove("hidden");
  const current = eqUserPresets.find((p) => p.id === activeEqPresetId());
  eqPresetNameInput.value = mode === "rename" && current ? current.label : "";
  eqPresetNameInput.focus();
}
function closeEqSaveRow() {
  eqSaveMode = null;
  eqSaveRow.classList.add("hidden");
}
function confirmEqSave() {
  const name = eqPresetNameInput.value.trim().slice(0, 24);
  if (!name) {
    showToast(t("Bitte einen Namen eingeben."));
    return;
  }
  if (eqSaveMode === "rename") {
    const current = eqUserPresets.find((p) => p.id === activeEqPresetId());
    if (current) current.label = name;
  } else {
    eqUserPresets.push({
      id: `own-${Date.now()}`,
      label: name,
      custom: true,
      preamp: eqSettings.preamp,
      gains: eqSettings.gains.slice(),
    });
  }
  saveEqUserPresets();
  buildEqPresetRow();
  renderEqPresetRow();
  closeEqSaveRow();
  showToast(t("Modus gespeichert."));
}
function deleteActiveEqPreset() {
  const idx = eqUserPresets.findIndex((p) => p.id === activeEqPresetId());
  if (idx < 0) return;
  const removed = eqUserPresets.splice(idx, 1)[0];
  saveEqUserPresets();
  buildEqPresetRow();
  renderEqPresetRow();
  showToast(t("„{name}“ gelöscht.", { name: removed.label }));
}

/* ===== Modal ===== */
function openEqModal() {
  eqModal.classList.remove("hidden");
  // Hintergrund festhalten: ohne das scrollt auf dem Handy beim Ziehen an
  // einem Regler die Seite DAHINTER weiter und der Overlay federt beim
  // Loslassen zurück.
  document.body.classList.add("modal-scroll-lock");
  // Erst jetzt haben Regler und Kurve überhaupt eine Grösse (vorher stand
  // das ganze Modal auf display:none, alle Masse waren 0).
  renderEqAll();
}
function closeEqModal() {
  eqModal.classList.add("hidden");
  document.body.classList.remove("modal-scroll-lock");
  closeEqSaveRow();
  // Nicht die Markierung mit zurücksetzen: die zeigt weiterhin an, ob der
  // Klang gerade verbogen ist (siehe updateEqTriggerState).
  updateEqTriggerState();
}

eqDockBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  openEqModal();
});
eqPowerBtn.addEventListener("click", () => setEqEnabled(!eqSettings.enabled));
document.getElementById("eqModalClose").addEventListener("click", closeEqModal);
document.getElementById("eqDoneBtn").addEventListener("click", closeEqModal);
document.getElementById("eqResetBtn").addEventListener("click", () => {
  applyEqPreset(EQ_PRESETS[0]); // "Flach"
});
document.getElementById("eqSavePresetBtn").addEventListener("click", () => openEqSaveRow("new"));
document.getElementById("eqRenamePresetBtn").addEventListener("click", () => openEqSaveRow("rename"));
document.getElementById("eqDeletePresetBtn").addEventListener("click", deleteActiveEqPreset);
document.getElementById("eqSaveConfirmBtn").addEventListener("click", confirmEqSave);
document.getElementById("eqSaveCancelBtn").addEventListener("click", closeEqSaveRow);
eqPresetNameInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") confirmEqSave();
  else if (e.key === "Escape") {
    e.preventDefault(); // nur die Namenszeile schliessen, nicht den ganzen Equalizer
    closeEqSaveRow();
  }
});
eqModal.addEventListener("click", (e) => {
  if (e.target === eqModal) closeEqModal();
});
window.addEventListener("resize", () => {
  if (!eqModal.classList.contains("hidden")) renderEqAll();
});

buildEqPresetRow();
buildEqSliders();
// Gespeicherte Einstellung sofort auf die Auslöser durchschlagen lassen
// (der Graph zieht sie sich beim ersten Abspielen selbst aus eqSettings).
updateEqTriggerState();

/* ===== Ton-Verarbeitung in der Pause schlafen legen =====
   Equalizer, Begrenzer und Analyse rechnen sonst auch in der Pause Stille
   durch, stundenlang. Aufgeweckt wird beim Abspielen (hier und in playback.js).
   Nicht, solange noch anderes darueber laeuft: Sprachchat, Zuhoerer, Mithoeren. */
let audioSleepTimer = 0;
[audioElA, audioElB].forEach((el) => {
  el.addEventListener("pause", () => {
    clearTimeout(audioSleepTimer);
    audioSleepTimer = setTimeout(() => {
      if (!audioCtx || audioCtx.state !== "running" || !audioElA.paused || !audioElB.paused) return;
      if (window.ResonPartyRtc?.guests || guestMusicPlaying() || window.ResonPartyGuest?.active || window.ResonVoiceBusy?.()) return;
      audioCtx.suspend().catch(() => {});
    }, 4000);
  });
  el.addEventListener("play", () => {
    clearTimeout(audioSleepTimer);
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
  });
});
