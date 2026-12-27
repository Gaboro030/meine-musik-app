/* ===== Waveform-Scrubber =====
   Ersetzt den fruehen schlichten Balken durch eine echte Wellenform (wie
   SoundCloud/moderne Player) - lokale Dateien, also kostet das komplette
   Herunterladen+Decodieren fuer die Anzeige praktisch nichts (kein echtes
   Netzwerk, nur Disk-IO). Peak-Werte pro Bucket statt RMS, damit auch
   kurze, laute Schlaege sichtbar bleiben statt im Mittelwert unterzugehen. */
const WAVEFORM_BUCKETS = 100;
// Dekodiert braucht Audio ~21 MB pro Minute. 16 MB MP3 sind ~7 min bei
// 320 kbps / ~17 min bei 128 kbps; auf dem Handy ist der Speicher knapper.
const ANALYZE_ANDROID = /android/i.test(navigator.userAgent);
const WAVEFORM_MAX_BYTES = (ANALYZE_ANDROID ? 8 : 16) * 1024 * 1024;
const WAVEFORM_PLACEHOLDER_PEAKS = new Float32Array(WAVEFORM_BUCKETS).fill(0.14);
let waveformPeaks = null; // Float32Array[0..1] pro Bucket, oder null solange nicht geladen/fehlgeschlagen
let waveformToken = 0;
const waveformCtx = pbWaveformCanvas.getContext("2d");

// BPM-/Beatraster-Erkennung fuer DJ-Beat-Uebergaenge (siehe maybeStartFadeOut
// weiter unten) - {bpm, beatIntervalSec, firstBeatSec} des GERADE laufenden
// Tracks, oder null (Analyse noch nicht fertig/fehlgeschlagen -> normales
// Crossfade-Verhalten). beatInfoCache verhindert erneutes Decodieren, wenn
// derselbe Track spaeter nochmal gespielt wird.
let currentTrackBeatInfo = null;
const beatInfoCache = new Map();
const waveformCache = new Map(); // streamUrl -> Peaks (100 Zahlen), spart erneutes Dekodieren

/* Ganze Datei laden, aber erst nach der Groesse fragen: der stream://-Handler
   liest eine Anfrage ohne Range komplett ein, BEVOR die Kopfzeilen hier
   ankommen - bei einem langen Mix oder Video sprengt das auf dem Handy den
   Speicher. null = zu gross oder nicht erreichbar. */
async function fetchForDecode(streamUrl) {
  const probe = await fetch(streamUrl, { headers: { Range: "bytes=0-0" } });
  if (!probe.ok) return null;
  const total = Number((probe.headers.get("content-range") || "").split("/")[1]) || 0;
  if (total > WAVEFORM_MAX_BYTES) return null;
  const resp = await fetch(streamUrl);
  if (!resp.ok || Number(resp.headers.get("content-length")) > WAVEFORM_MAX_BYTES) return null;
  const buf = await resp.arrayBuffer();
  return buf.byteLength > WAVEFORM_MAX_BYTES ? null : buf;
}

function resizeWaveformCanvas() {
  const rect = pbWaveformCanvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const dpr = window.devicePixelRatio || 1;
  const w = Math.max(1, Math.round(rect.width * dpr));
  const h = Math.max(1, Math.round(rect.height * dpr));
  if (pbWaveformCanvas.width === w && pbWaveformCanvas.height === h) return;
  pbWaveformCanvas.width = w;
  pbWaveformCanvas.height = h;
  // Ein Groessenwechsel leert das Canvas - der naechste Zeichenvorgang darf
  // also nicht wegen "gleicher Stand wie zuletzt" uebersprungen werden.
  waveformLastPlayedBars = -1;
}

/* Farben einmal auslesen und merken. getComputedStyle() erzwingt eine
   Stilberechnung; das viermal pro Sekunde (timeupdate) und zusaetzlich bei
   jedem Bild waehrend des Ziehens zu tun, ist reine Verschwendung - die
   Werte aendern sich nur beim Themenwechsel. */
let waveformColors = null;
function waveformPalette() {
  if (waveformColors) return waveformColors;
  const style = getComputedStyle(document.documentElement);
  const bright = style.getPropertyValue("--sp-text").trim() || "#fff";
  // Canvas versteht color-mix() nicht ueberall - die Grundfarbe darum
  // selbst abschwaechen statt --sp-border zu nehmen.
  const dimBase = bright.startsWith("#") && bright.length === 7 ? bright : "#ffffff";
  const rgb = [1, 3, 5].map((i) => parseInt(dimBase.slice(i, i + 2), 16));
  waveformColors = {
    dim: `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.22)`,
    played: style.getPropertyValue("--sp-green").trim() || bright,
  };
  return waveformColors;
}
// Das Thema setzt data-theme am <html>; danach sind die Farben hinfaellig.
if (window.MutationObserver) {
  new MutationObserver(() => {
    waveformColors = null;
    eqCurveColors = null;
    drawWaveform(true);
    if (typeof drawEqCurve === "function") drawEqCurve();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });
}

/* Letzter gezeichneter Stand. Die Wellenform besteht aus 100 Balken - erst
   wenn sich die Anzahl der "gespielten" Balken aendert, sieht man
   ueberhaupt einen Unterschied. Bei einem vierminuetigen Titel ist das
   etwa alle 2,4 Sekunden der Fall statt viermal pro Sekunde. */
let waveformLastPlayedBars = -1;
let waveformLastPeaks = null;

function drawWaveform(force) {
  // Linien-Stil: die Wellenform ist ausgeblendet, also nicht zeichnen.
  if (progressStyle === "line") return;
  if (!pbWaveformCanvas.width || !pbWaveformCanvas.height) resizeWaveformCanvas();
  const w = pbWaveformCanvas.width;
  const h = pbWaveformCanvas.height;
  if (!w || !h) return;

  const { dim: dimColor, played: playedColor } = waveformPalette();

  // Vor dem Laden (oder wenn Decodieren fehlschlaegt): flache Platzhalter-
  // Balken statt eines leeren Canvas - sieht wie ein "Lade..."-Zustand aus,
  // keine Schwarze/weisse Luecke.
  // Feste Instanz statt jedes Mal ein neues Array: der Vergleich unten
  // laeuft ueber die Identitaet, ein frisches Array waere immer "anders".
  const peaks = waveformPeaks || WAVEFORM_PLACEHOLDER_PEAKS;
  const barCount = peaks.length;
  const gap = Math.max(1, (w / barCount) * 0.3);
  const barWidth = Math.max(1, (w - gap * (barCount - 1)) / barCount);
  // Beim Ziehen zeigt die Wellenform die Position unter dem Finger, nicht
  // die (noch unveränderte) Abspielposition - sonst gäbe es keine
  // Rückmeldung, wohin man gerade zielt.
  const playedPct =
    seekPreviewPct != null ? seekPreviewPct : audioEl.duration ? audioEl.currentTime / audioEl.duration : 0;
  const playedBars = Math.round(playedPct * barCount);

  // Nichts zu tun, wenn dasselbe Bild herauskaeme.
  if (!force && playedBars === waveformLastPlayedBars && peaks === waveformLastPeaks) return;
  waveformLastPlayedBars = playedBars;
  waveformLastPeaks = peaks;

  waveformCtx.clearRect(0, 0, w, h);
  for (let i = 0; i < barCount; i++) {
    const amp = Math.max(peaks[i], 0.05);
    const barH = Math.max(2, amp * h);
    const x = i * (barWidth + gap);
    const y = (h - barH) / 2;
    waveformCtx.fillStyle = i < playedBars ? playedColor : dimColor;
    if (waveformCtx.roundRect) {
      waveformCtx.beginPath();
      waveformCtx.roundRect(x, y, barWidth, barH, Math.min(barWidth / 2, 2));
      waveformCtx.fill();
    } else {
      waveformCtx.fillRect(x, y, barWidth, barH);
    }
  }
}

/* Einfache Onset-basierte BPM-/Beatraster-Schaetzung fuer die DJ-Beat-
   Uebergaenge (siehe maybeStartFadeOut): Energie in 10ms-Fenstern, lokalen
   gleitenden Schnitt abziehen (sonst dominieren nur laute Songabschnitte
   statt echter Schlaege), Peaks picken, dann ueber alle Peak-Paare ein BPM-
   Histogramm bilden (robuster als nur benachbarte Peaks). Kein Anspruch auf
   professionelle Beat-Detection - reicht aber, um einen Uebergang auf einen
   ungefaehren Beat statt einen beliebigen Zeitpunkt zu legen. */
function detectBeatInfo(channelData, sampleRate) {
  const hop = Math.floor(sampleRate * 0.01);
  const numWindows = Math.floor(channelData.length / hop);
  if (numWindows < 100) return null;

  const energy = new Float32Array(numWindows);
  for (let i = 0; i < numWindows; i++) {
    let sum = 0;
    const start = i * hop;
    const end = Math.min(start + hop, channelData.length);
    for (let j = start; j < end; j++) sum += channelData[j] * channelData[j];
    energy[i] = sum;
  }

  const smoothWindow = 43; // ~430ms
  const onset = new Float32Array(numWindows);
  for (let i = 0; i < numWindows; i++) {
    let localSum = 0;
    let count = 0;
    for (let k = Math.max(0, i - smoothWindow); k < Math.min(numWindows, i + smoothWindow); k++) {
      localSum += energy[k];
      count++;
    }
    onset[i] = Math.max(0, energy[i] - localSum / count);
  }

  let onsetAvg = 0;
  for (let i = 0; i < numWindows; i++) onsetAvg += onset[i];
  onsetAvg /= numWindows;
  const threshold = onsetAvg * 1.5;

  const minGapWindows = Math.floor(0.25 / 0.01); // min. 250ms zwischen Schlaegen (~max 240 BPM)
  const peaks = [];
  let lastPeak = -minGapWindows;
  for (let i = 1; i < numWindows - 1; i++) {
    if (onset[i] > threshold && onset[i] >= onset[i - 1] && onset[i] >= onset[i + 1] && i - lastPeak >= minGapWindows) {
      peaks.push(i);
      lastPeak = i;
    }
  }
  if (peaks.length < 6) return null; // zu wenig erkannte Schlaege fuer eine verlaessliche Schaetzung

  const bpmVotes = new Map();
  for (let i = 0; i < peaks.length - 1; i++) {
    for (let j = i + 1; j < Math.min(i + 9, peaks.length); j++) {
      const intervalSec = ((peaks[j] - peaks[i]) * hop) / sampleRate;
      if (intervalSec <= 0) continue;
      let bpm = 60 / intervalSec;
      // Halbes/doppeltes Tempo ist eine bekannte Mehrdeutigkeit dieses simplen
      // Verfahrens - in den ueblichen Musik-Bereich falten statt z.B. 70 BPM
      // als "140" zu werten.
      while (bpm < 70) bpm *= 2;
      while (bpm > 180) bpm /= 2;
      const bucket = Math.round(bpm);
      bpmVotes.set(bucket, (bpmVotes.get(bucket) || 0) + 1);
    }
  }
  let bestBpm = null;
  let bestVotes = 0;
  for (const [bpm, votes] of bpmVotes) {
    if (votes > bestVotes) {
      bestVotes = votes;
      bestBpm = bpm;
    }
  }
  if (!bestBpm) return null;

  return {
    bpm: bestBpm,
    beatIntervalSec: 60 / bestBpm,
    firstBeatSec: (peaks[0] * hop) / sampleRate,
  };
}

/* Naechster Beat-Zeitpunkt zum gegebenen Ziel, ausgehend vom erkannten
   Beat-Raster (firstBeatSec + n*beatIntervalSec). Ohne Beat-Info (Analyse
   noch nicht fertig/fehlgeschlagen) einfach das Ziel selbst - identisch zum
   bisherigen Verhalten. */
function nearestBeatTime(beatInfo, targetSec) {
  if (!beatInfo) return targetSec;
  const beatsFromFirst = Math.round((targetSec - beatInfo.firstBeatSec) / beatInfo.beatIntervalSec);
  return beatInfo.firstBeatSec + beatsFromFirst * beatInfo.beatIntervalSec;
}

/* Laedt+decodiert den KOMPLETTEN Track (nicht nur ein Prefix wie Skip-
   Silence) fuer eine akkurate Wellenform ueber die gesamte Laenge UND (bei
   aktivierten DJ-Beat-Uebergaengen) die BPM-/Beatraster-Schaetzung - beides
   aus demselben Decode, um den Track nicht zweimal laden+decodieren zu
   muessen. Ein Token-Guard verhindert, dass ein spaeter abgeschlossener
   Decode-Vorgang eines VORHERIGEN Tracks die Anzeige des inzwischen neuen
   Tracks ueberschreibt (gleiche Idee wie bei den Lyrics). */
async function analyzeCurrentTrackAudio(streamUrl) {
  const token = ++waveformToken;
  waveformPeaks = waveformCache.get(streamUrl) || null;
  currentTrackBeatInfo = beatInfoCache.has(streamUrl)
    ? beatInfoCache.get(streamUrl)
    : (typeof djInfoFor === "function" ? djInfoFor(streamUrl) : null);
  drawWaveform();
  // Nur dekodieren, wenn es jemand braucht. Frueher lief das bei JEDEM Titel
  // (~85 MB fuer 4 Minuten) - auf dem Handy hat Android dafuer die WebView
  // und damit die App beendet. Das volle Beatraster braucht nur der DJ-Modus;
  // fuer das Tempo (Smart-Playlists, Radio) reicht ein kurzes Stueck.
  const needPeaks = progressStyle === "wave" && !waveformPeaks;
  const needBeat = djBeatmatchEnabled && !currentTrackBeatInfo && !beatInfoCache.has(streamUrl);
  if (!needPeaks && !needBeat) {
    if (djBeatmatchEnabled) setTimeout(djPrefetchNext, 4000);
    else setTimeout(() => { if (token === waveformToken) djQuickBpm(streamUrl); }, 8000);
    return;
  }
  try {
    // Schnelles Weiterschalten soll nicht jeden Titel dekodieren.
    await new Promise((r) => setTimeout(r, needPeaks ? 600 : 3000));
    if (token !== waveformToken) return;
    const buf = await fetchForDecode(streamUrl);
    if (!buf || token !== waveformToken) return;
    const OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OfflineCtx) return;
    const decoded = await new OfflineCtx(1, 1, 44100).decodeAudioData(buf);
    if (token !== waveformToken) return;
    const data = decoded.getChannelData(0);

    const bucketSize = Math.max(1, Math.floor(data.length / WAVEFORM_BUCKETS));
    const peaks = new Float32Array(WAVEFORM_BUCKETS);
    for (let i = 0; i < WAVEFORM_BUCKETS; i++) {
      const start = i * bucketSize;
      const end = Math.min(start + bucketSize, data.length);
      let max = 0;
      for (let j = start; j < end; j++) {
        const v = Math.abs(data[j]);
        if (v > max) max = v;
      }
      peaks[i] = max;
    }
    let loudest = 0.01;
    for (let i = 0; i < peaks.length; i++) if (peaks[i] > loudest) loudest = peaks[i];
    for (let i = 0; i < peaks.length; i++) peaks[i] = peaks[i] / loudest;
    waveformCache.set(streamUrl, peaks);
    if (token === waveformToken) {
      waveformPeaks = peaks;
      drawWaveform();
    }

    if (!beatInfoCache.has(streamUrl)) {
      // Schon dauerhaft analysiert? Dann nicht nochmal rechnen.
      let info = typeof djInfoFor === "function" ? djInfoFor(streamUrl) : null;
      if (!info) {
        info = typeof djAnalyze === "function" ? djAnalyze(data, decoded.sampleRate) : detectBeatInfo(data, decoded.sampleRate);
        if (info && typeof djRemember === "function") djRemember(streamUrl, info);
      }
      beatInfoCache.set(streamUrl, info);
      if (token === waveformToken) currentTrackBeatInfo = info;
    }
    // Den nächsten Song gleich mit analysieren, damit der DJ-Übergang
    // rechtzeitig beide Beatraster kennt.
    if (token === waveformToken && typeof djPrefetchNext === "function") setTimeout(djPrefetchNext, 4000);
  } catch (_) {
    // Bleibt beim Flach-Platzhalter/ohne Beat-Info - rein kosmetisch bzw.
    // faellt auf normalen Crossfade zurueck, kein Fehler-Toast noetig.
  }
}

window.addEventListener("resize", () => {
  resizeWaveformCanvas();
  drawWaveform();
});

/* ===== Fortschritts- und Lautstärkeregler (Zeigereingabe) =====
   Beide Regler sind selbstgebaute <div>s. Vorher hingen sie ausschließlich
   an mousedown/mousemove/mouseup. Ein Touchscreen liefert Maus-Events aber
   erst NACH dem Loslassen (und nur, wenn der Browser die Geste nicht schon
   vorher als Scrollen für sich beansprucht hat) - Ziehen war auf dem Handy
   damit schlicht unmöglich, ein Tippen sprang bestenfalls verzögert.

   Pointer-Events bedienen Maus, Finger und Stift mit einem Satz Handler.
   setPointerCapture hält das Ziehen beim Regler, auch wenn der Zeiger ihn
   verlässt - das ersetzt die fensterweiten mousemove/mouseup-Listener, die
   sonst bei JEDER Mausbewegung in der App mitliefen.

   Dazu gehört zwingend touch-action: none im CSS: ohne das reißt der
   Browser die Geste nach wenigen Pixeln als Scrollen an sich und schickt
   pointercancel mitten im Ziehen. */

function pctFromPointer(track, e, axis) {
  const rect = track.getBoundingClientRect();
  if (axis === "y") {
    // Senkrechte Regler (die Equalizer-Bänder): oben ist der HÖCHSTE Wert,
    // Bildschirmkoordinaten wachsen aber nach unten - deshalb gespiegelt.
    const y = Math.min(Math.max(e.clientY - rect.top, 0), rect.height);
    return rect.height ? 1 - y / rect.height : 0;
  }
  const x = Math.min(Math.max(e.clientX - rect.left, 0), rect.width);
  return rect.width ? x / rect.width : 0;
}

/* Griffe werden per transform statt per left gesetzt: eine Transformation
   braucht kein neues Layout, ein left-Wechsel schon - und der Griff bewegt
   sich bei jedem timeupdate bzw. bei jedem Zeigerpunkt.
   translateX braucht dafür Pixel (Prozente würden sich auf die Breite des
   Griffs selbst beziehen, nicht auf die Bahn), deshalb die gemessenen
   Bahnbreiten unten. */
function placeHandle(handle, trackWidth, pct) {
  handle.style.transform = `translate(-50%, -50%) translateX(${pct * trackWidth}px)`;
}

/* Bahnbreiten gemessen halten statt bei jeder Bewegung neu abzufragen: ein
   Lesen von clientWidth direkt nach dem Schreiben eines Stils erzwingt ein
   Zwischen-Layout. Der ResizeObserver meldet sich nach dem Layout von
   selbst - auch wenn die Player-Leiste aus display:none auftaucht
   (Block 1) oder das Fenster die Rasterspalten neu verteilt. */
let progressTrackWidth = 0;
let volumeTrackWidth = 0;
let lastProgressPct = 0;
let lastVolumePct = 1;

function measureSliderTracks() {
  progressTrackWidth = pbProgressTrack.clientWidth;
  volumeTrackWidth = pbVolumeTrack.clientWidth;
}

/* Flüssige Fortschrittslinie: waehrend der Wiedergabe pro Bild die echte
   Position lesen statt nur bei timeupdate (4x pro Sekunde) zu springen.
   Laeuft nur, solange gespielt wird UND das Fenster sichtbar ist. Dieselbe
   Schleife treibt das optionale Beat-Leuchten (tiefe Frequenzen aus dem
   Analyser, der ohnehin im Audio-Graphen haengt). */
let smoothRafId = 0;
let beatLevel = 0;
let beatBuf = null;
let beatHistory = [];
let lastBeatAt = 0;
let lastGlowT = 0;
var beatAnalyser = null; // entsteht in initAudioGraph()

/* Beat-Erkennung pro Bild, deutlich empfindlicher als frueher:
   - Spektraler Fluss statt reiner Energie: nur der ANSTIEG gegenueber dem
     letzten Bild zaehlt. So loest auch ein leiser Kick in einem lauten Mix
     aus, und ein Dauerbass leuchtet nicht dauerhaft.
   - Zwei Baender: Bass (Kick, ca. 40-240 Hz) und Tiefmitten (Snare/Clap,
     ca. 240 Hz-1 kHz, schwaecher gewichtet). Songs ohne harten Kick
     (Pop, HipHop mit 808, Akustik) leuchten so trotzdem mit.
   - Adaptive Schwelle: Mittelwert + k * Streuung des Flusses der letzten
     ~1,2 s. k haengt an der Empfindlichkeit (Einstellungen).
   - Dazu ein weicher Dauerpegel aus der Bass-Huelle, damit die Linie
     zwischen den Schlaegen mit der Musik "atmet" statt tot zu sein. */
const BEAT_SENS_KEY = "beatSensitivity";
let beatSensitivity = (() => {
  const v = Number(localStorage.getItem(BEAT_SENS_KEY));
  return isFinite(v) && v > 0 ? Math.min(1, v) : 0.75;
})();
let beatPrevBands = null;
let beatFluxHist = [];
let beatEnvPeak = 0.2;
let beatEnvFloor = 0;
function detectBeatFrame(buf) {
  const now = performance.now();
  const dt = lastGlowT ? Math.min(4, (now - lastGlowT) / 16.667) : 1;
  lastGlowT = now;
  const binHz = (audioCtx ? audioCtx.sampleRate : 48000) / (beatAnalyser ? beatAnalyser.fftSize : 1024);
  const bassTo = Math.max(2, Math.round(240 / binHz));
  const midTo = Math.max(bassTo + 2, Math.round(1000 / binHz));
  if (!beatPrevBands || beatPrevBands.length !== midTo + 1) beatPrevBands = new Float32Array(midTo + 1);
  let bassFlux = 0, midFlux = 0, bassEnv = 0;
  for (let i = 1; i <= midTo; i++) {
    const v = buf[i] / 255;
    const d = v - beatPrevBands[i];
    beatPrevBands[i] = v;
    if (i <= bassTo) {
      bassEnv += v;
      if (d > 0) bassFlux += d;
    } else if (d > 0) {
      midFlux += d;
    }
  }
  bassEnv /= bassTo;
  const flux = bassFlux / bassTo + 0.45 * (midFlux / Math.max(1, midTo - bassTo));

  beatFluxHist.push([now, flux]);
  while (beatFluxHist.length && now - beatFluxHist[0][0] > 1200) beatFluxHist.shift();
  let mean = 0;
  for (const x of beatFluxHist) mean += x[1];
  mean /= beatFluxHist.length;
  let varSum = 0;
  for (const x of beatFluxHist) varSum += (x[1] - mean) * (x[1] - mean);
  const std = Math.sqrt(varSum / beatFluxHist.length);

  // Empfindlichkeit 0..1 -> k 2,2 (traege) .. 0,55 (sehr empfindlich)
  const k = 2.2 - beatSensitivity * 1.65;
  const minFlux = 0.012 - beatSensitivity * 0.008;
  const minGap = 210 - beatSensitivity * 70; // ms, schnelle Hi-Hat-Raster nicht als Kick
  let hit = false;
  let hitLevel = 0;
  if (flux > mean + k * std && flux > minFlux && bassEnv > 0.04 && now - lastBeatAt > minGap) {
    hit = true;
    hitLevel = Math.min(1, 0.55 + (flux - mean) / (std * 4 + 0.02));
    beatLevel = Math.max(beatLevel, hitLevel);
    lastBeatAt = now;
  } else {
    beatLevel *= Math.pow(0.9, dt);
  }

  // Huelle: langsam fallender Spitzenwert und langsam folgender Boden.
  beatEnvPeak = Math.max(bassEnv, beatEnvPeak * Math.pow(0.996, dt));
  beatEnvFloor += (bassEnv - beatEnvFloor) * 0.01 * dt;
  const span = Math.max(0.05, beatEnvPeak - beatEnvFloor * 0.85);
  const breath = Math.max(0, Math.min(1, (bassEnv - beatEnvFloor * 0.85) / span));
  const level = Math.max(beatLevel, breath * breath * (0.2 + beatSensitivity * 0.3));
  return { hit, hitLevel, level };
}
function setBeatSensitivity(v) {
  beatSensitivity = Math.min(1, Math.max(0.05, v));
  localStorage.setItem(BEAT_SENS_KEY, String(beatSensitivity));
}
let inSmoothFrame = false; // waehrend eines Animationsbilds: paintProgress zeichnet die Striche nicht selbst
// Takt nach der eingestellten Bildrate (fps.js). Alles darin ist nach Zeit
// gerechnet, die Bewegung bleibt bei jeder Zahl gleich schnell.
// Volle Bildrate nur, solange Woerter mitlaufen oder die Maus ein Licht zieht.
const smoothPacer = fpsPacer(() =>
  (window.ResonStage?.active || !lyricsOverlay.classList.contains("hidden") || window.ResonMusicLight?.mouseMoving ? fpsTarget() : fpsLights()));
let lightsAt = 0, lastProgressPx = -1;
function nextSmoothFrame() {
  smoothRafId = 1;
  smoothPacer.next(smoothProgressFrame);
}
function smoothProgressFrame() {
  smoothRafId = 0;
  inSmoothFrame = true;
  try {
    smoothProgressFrameBody();
  } finally {
    inSmoothFrame = false;
  }
  // Songtext im selben Bild mitzeichnen statt in einem eigenen, versetzten.
  if (lyricsRafId === 0) {
    clearTimeout(lyricsTimer);
    lyricsFrameLoop();
  }
}
let lastBeatWritten = -1;
function smoothProgressFrameBody() {
  if ((audioEl.paused && !guestMusicPlaying()) || document.hidden) {
    if (lastBeatWritten !== 0) { lastBeatWritten = 0; pbProgressWrap.style.setProperty("--beat", "0"); }
    if (window.ResonMusicLight) window.ResonMusicLight.idle();
    if (window.ResonStage?.active) window.ResonStage.frame(null);
    // Striche sinken weich in die Linie zurueck, statt zu verschwinden.
    if (beatSpikesEnabled && !document.hidden && drawBeatSpikes(null)) {
      nextSmoothFrame();
    } else {
      clearBeatSpikes();
    }
    return;
  }
  const stage = window.ResonStage?.active ? window.ResonStage : null;
  const now = performance.now();
  const step = 1000 / (stage ? Math.min(fpsTarget(), 60) : fpsLights());
  if (now - lightsAt < step * 0.8) {
    // Zwischenbild: nur Woerter und Mauslicht.
    if (window.ResonMusicLight) window.ResonMusicLight.mouse();
    if (stage) stage.words();
    nextSmoothFrame();
    return;
  }
  lightsAt = now; if (isSeeking) lastProgressPx = -1;
  if (!isSeeking && audioEl.duration && isFinite(audioEl.duration)) {
    // Die Linie waechst nur ein, zwei Pixel pro Sekunde: weniger als ein
    // Viertelpixel neu zu malen sieht niemand.
    const pct = audioEl.currentTime / audioEl.duration, px = pct * (progressTrackWidth || 1000);
    if (Math.abs(px - lastProgressPx) >= 0.25) { lastProgressPx = px; renderProgress(pct, true); }
    else lastProgressPct = pct;
  }
  // Musiklicht (music-light.js) haengt am selben Spektrum und Beat.
  const musicLight = window.ResonMusicLight && window.ResonMusicLight.on ? window.ResonMusicLight : null;
  // Player-Leiste (player-style.js): Takt fuer Knopf, Cover, Leuchtkante ...
  const barStyle = window.ResonPlayerStyle || null;
  let beatResult = null;
  if ((beatGlowEnabled || beatSpikesEnabled || musicLight || stage || (barStyle && barStyle.needsBeat)) && beatAnalyser) {
    if (!beatBuf || beatBuf.length !== beatAnalyser.frequencyBinCount) {
      beatBuf = new Uint8Array(beatAnalyser.frequencyBinCount);
    }
    beatAnalyser.getByteFrequencyData(beatBuf);
    {
      const r = detectBeatFrame(beatBuf);
      beatResult = r;
      if (r.hit && beatSpikesEnabled) {
        spikeBeat = r.hitLevel;
        spikesOnBeat(r.hitLevel);
      }
      // Nur schreiben, wenn sich der Wert sichtbar aendert - jede Aenderung
      // zieht eine Neuberechnung von Stil und Leuchten nach sich.
      const lvl = Math.round(r.level * 25) / 25;
      if (lvl !== lastBeatWritten && beatGlowEnabled && !barStyle?.hidesLineGlow) {
        lastBeatWritten = lvl;
        pbProgressWrap.style.setProperty("--beat", lvl.toFixed(2));
      }
      window.__resonBeat = r.level; // Vollbild-Player am Handy liest das im eigenen Bild-Takt
      if (musicLight) musicLight.frame(beatBuf, r);
    }
    if (beatSpikesEnabled && progressStyle !== "wave") drawBeatSpikes(beatBuf);
  }
  if (barStyle && barStyle.needsLoop && !stage) barStyle.frame(beatResult);
  if (stage) stage.frame(beatResult);
  if (stage) stage.words();
  nextSmoothFrame();
}
/* "Spitzen im Takt"
   - EIN Umriss: der gespielte Teil der Linie und alle Striche sind ein
     einziger SVG-Pfad. Die Striche wachsen mit weichen Rundungen aus der
     Linie heraus - keine Kanten, keine sichtbaren Fuesse. Die normale
     gespielte Linie (CSS) ist dann ausgeblendet, der Rest der Linie bleibt.
   - Nur nach oben, nur auf dem schon gespielten Teil (links bis zum Punkt).
   - Feder: jeder Strich hat Position und Geschwindigkeit und schwingt
     leicht nach, statt starr dem Spektrum zu folgen.
   - Beat-Welle: bei jedem Schlag laeuft ein Impuls von links bis zum Punkt.
   - Leuchten: Spitzen faerben sich im Takt in die Akzentfarbe, dazu ein
     Schein (--spike-beat, styles.css).
   Alles nach Zeit gerechnet, nicht pro Bild (144/240-Hz-Bildschirme). */
var pbSpikesSvg = document.getElementById("pbSpikesCanvas");
var pbSpikesPath = document.getElementById("pbSpikesPath");
var pbSpikesGrad = document.getElementById("pbSpikesGrad");
let spikesPos = null;
let spikesVel = null;
let spikesLastT = 0;
let spikesBox = "";
let spikesWaveAt = -1e9; // Zeitpunkt des letzten Schlags (Welle)
let spikesWaveAmp = 0;
let spikeBeat = 0;       // 0..1, fuers Leuchten der Striche

// Feste "Persoenlichkeit" je Strich: manche schlagen immer laenger aus.
const spikeWeight = (i) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return 0.45 + (x - Math.floor(x)) * 0.55;
};
const r1 = (n) => Math.round(n * 10) / 10;

function ensureSpikeArrays(n) {
  if (spikesPos && spikesPos.length >= n) return;
  const size = Math.max(n, 16);
  const p = new Float32Array(size);
  const v = new Float32Array(size);
  if (spikesPos) {
    p.set(spikesPos.subarray(0, Math.min(spikesPos.length, size)));
    v.set(spikesVel.subarray(0, Math.min(spikesVel.length, size)));
  }
  spikesPos = p;
  spikesVel = v;
}

/* Vom Beat-Erkenner aufgerufen: Welle starten. */
function spikesOnBeat(strength) {
  spikesWaveAt = performance.now();
  spikesWaveAmp = Math.min(0.55, 0.25 + strength * 0.4);
}

/* freq = null: keine Musik (Pause) - alles federt in die Linie zurueck.
   Rueckgabe: ob noch etwas in Bewegung bzw. zu sehen ist. */
function drawBeatSpikes(freq) {
  if (!pbSpikesSvg || !pbSpikesPath) return false;
  const w = pbSpikesSvg.clientWidth;
  const h = pbSpikesSvg.clientHeight;
  if (!w || !h) return false;
  const box = `0 0 ${w} ${h}`;
  if (box !== spikesBox) {
    pbSpikesSvg.setAttribute("viewBox", box);
    spikesBox = box;
  }
  const now = performance.now();
  const dt = spikesLastT ? Math.min(4, (now - spikesLastT) / 16.667) : 1; // in 60-Hz-Bildern
  spikesLastT = now;

  // Geometrie (CSS-Pixel). Das SVG ragt oben 14px und unten 9px ueber die
  // 18px-Leiste: Linienmitte = 18px ueber der Unterkante.
  const mid = h - 18;
  const top = mid - 2, bot = mid + 2, cap = 2;
  const pitch = 8, halfBase = 2.6, halfTip = 1, fillet = 1.4;
  const maxLen = top - 1;
  const playedX = Math.max(0, lastProgressPct * w);
  if (pbSpikesGrad) {
    pbSpikesGrad.setAttribute("y1", String(bot));
    pbSpikesGrad.setAttribute("y2", String(Math.max(0, top - maxLen)));
  }

  const first = cap + halfBase + fillet + 1;
  const bars = Math.max(0, Math.floor((playedX - first - cap - halfBase - fillet) / pitch) + 1);
  ensureSpikeArrays(bars);
  const usable = freq ? Math.floor(freq.length * 0.55) : 0;
  // Beat-Welle: Impuls wandert in ~380 ms von links bis zum Punkt.
  const waveAge = now - spikesWaveAt;
  const waveX = (waveAge / 380) * Math.max(playedX, 1);
  const waveFade = Math.max(0, 1 - waveAge / 650);
  // Feder: Steifigkeit/Daempfung pro 60-Hz-Bild, in kleine Schritte geteilt.
  const k = 0.16, damp = 0.72;
  const steps = Math.max(1, Math.ceil(dt));
  const sdt = dt / steps;
  // Schein im Takt klingt nach Zeit ab.
  spikeBeat *= Math.pow(0.9, dt);

  let d = "";
  let moving = false;
  // Linker Linienanfang mit runder Kappe.
  if (playedX > cap * 2) {
    d += `M${r1(cap)} ${r1(bot)}A${cap} ${cap} 0 0 1 ${r1(cap)} ${r1(top)}`;
  }
  for (let i = 0; i < bars; i++) {
    let target = 0;
    const cx = first + i * pitch;
    if (freq) {
      const idx = Math.min(usable - 1, Math.floor(Math.pow(i / Math.max(bars, 1), 1.7) * usable) + 1);
      target = (Math.max(0, freq[idx] / 255 - 0.18) / 0.82) * spikeWeight(i);
      // Welle obendrauf (Gauss-Buckel um waveX)
      if (waveFade > 0) {
        const dx = (cx - waveX) / 26;
        target += spikesWaveAmp * waveFade * Math.exp(-dx * dx);
      }
      target = Math.min(1, target);
    }
    let p = spikesPos[i], v = spikesVel[i];
    for (let sI = 0; sI < steps; sI++) {
      v = (v + (target - p) * k * sdt) * Math.pow(damp, sdt);
      p += v * sdt;
    }
    if (p < 0) { p = 0; v = Math.max(0, v); }
    spikesPos[i] = p;
    spikesVel[i] = v;
    if (p > 0.004 || Math.abs(v) > 0.002) moving = true;
    const len = p * maxLen;
    if (len < 0.8 || playedX <= cap * 2) continue;
    // Strich: Hohlkehle aus der Linie, Flanke nach oben, runde Kuppe, zurueck.
    const tipY = top - len + halfTip;
    const sideY = top - Math.min(len * 0.35, 3);
    d += `L${r1(cx - halfBase - fillet)} ${r1(top)}`
      + `Q${r1(cx - halfBase)} ${r1(top)} ${r1(cx - halfBase)} ${r1(sideY)}`
      + `Q${r1(cx - halfBase * 0.9)} ${r1(top - len * 0.7)} ${r1(cx - halfTip)} ${r1(tipY)}`
      + `A${halfTip} ${halfTip} 0 0 1 ${r1(cx + halfTip)} ${r1(tipY)}`
      + `Q${r1(cx + halfBase * 0.9)} ${r1(top - len * 0.7)} ${r1(cx + halfBase)} ${r1(sideY)}`
      + `Q${r1(cx + halfBase)} ${r1(top)} ${r1(cx + halfBase + fillet)} ${r1(top)}`;
  }
  // Rechtes Ende der gespielten Linie (unter dem Punkt) und zurueck.
  if (playedX > cap * 2) {
    const end = Math.max(cap, playedX);
    d += `L${r1(end - cap)} ${r1(top)}A${cap} ${cap} 0 0 1 ${r1(end - cap)} ${r1(bot)}Z`;
  }
  pbSpikesPath.setAttribute("d", d);
  pbProgressWrap.style.setProperty("--spike-beat", spikeBeat.toFixed(3));
  return moving || spikeBeat > 0.01;
}
function clearBeatSpikes() {
  if (spikesPos) { spikesPos.fill(0); spikesVel.fill(0); }
  spikesLastT = 0;
  spikeBeat = 0;
  // Gespielte Linie trotzdem zeigen (sie ist Teil des SVG-Umrisses).
  if (beatSpikesEnabled && progressStyle !== "wave") drawBeatSpikes(null);
  else if (pbSpikesPath) pbSpikesPath.setAttribute("d", "");
}

// Beim Mithoeren (party-guest.js) spielt ein eigenes Element - Licht und
// Takt sollen trotzdem laufen.
const guestMusicPlaying = () => !!(window.ResonPartyGuest && window.ResonPartyGuest.playing);
function startSmoothProgress() {
  if (!smoothRafId && (!audioEl.paused || guestMusicPlaying()) && !document.hidden) smoothRafId = requestAnimationFrame(smoothProgressFrame);
}
["play", "playing", "seeked", "loadedmetadata"].forEach((ev) => audioEl.addEventListener(ev, startSmoothProgress));
// Pause: die Schleife noch laufen lassen, bis die Striche zurueckgesunken sind.
audioEl.addEventListener("pause", () => {
  if (beatSpikesEnabled && !smoothRafId && !document.hidden) smoothRafId = requestAnimationFrame(smoothProgressFrame);
});
document.addEventListener("visibilitychange", startSmoothProgress);

function setProgressStyle(style) {
  progressStyle = style === "wave" ? "wave" : "line";
  localStorage.setItem(PROGRESS_STYLE_KEY, progressStyle);
  document.documentElement.classList.toggle("progress-wave", progressStyle === "wave");
  if (progressStyle === "wave") {
    resizeWaveformCanvas();
    drawWaveform(true);
    if (nowPlayingMeta) analyzeCurrentTrackAudio(nowPlayingMeta.stream_url);
  }
  paintProgress(lastProgressPct);
}
function setBeatSpikesEnabled(on) {
  beatSpikesEnabled = !!on;
  localStorage.setItem(BEAT_SPIKES_KEY, on ? "1" : "0");
  document.documentElement.classList.toggle("beat-spikes", beatSpikesEnabled);
  if (!on) clearBeatSpikes();
  startSmoothProgress();
  // Beim Pausieren gestartet: Schleife trotzdem anwerfen, damit Ein-/
  // Ausblenden weich laeuft.
  if (!smoothRafId && on && !document.hidden) smoothRafId = requestAnimationFrame(smoothProgressFrame);
}
function setBeatGlowEnabled(on) {
  beatGlowEnabled = !!on;
  localStorage.setItem(BEAT_GLOW_KEY, on ? "1" : "0");
  document.documentElement.classList.toggle("beat-glow", beatGlowEnabled);
  if (!on) pbProgressWrap.style.setProperty("--beat", "0");
}
// Einstellungen > Wiedergabe > Fortschrittsanzeige
(function wireProgressSettings() {
  const sw = document.getElementById("progressStyleSwitch");
  const glow = document.getElementById("beatGlowToggle");
  const spikes = document.getElementById("beatSpikesToggle");
  const render = () => {
    if (sw) sw.querySelectorAll("[data-style]").forEach((b) => {
      const on = b.dataset.style === progressStyle;
      b.classList.toggle("active", on);
      b.setAttribute("aria-checked", String(on));
    });
    if (glow) {
      glow.classList.toggle("active", beatGlowEnabled);
      glow.setAttribute("aria-checked", String(beatGlowEnabled));
    }
    if (spikes) {
      spikes.classList.toggle("active", beatSpikesEnabled);
      spikes.setAttribute("aria-checked", String(beatSpikesEnabled));
    }
  };
  if (sw) sw.addEventListener("click", (e) => {
    const b = e.target.closest("[data-style]");
    if (!b) return;
    setProgressStyle(b.dataset.style);
    render();
  });
  if (spikes) spikes.addEventListener("click", () => {
    setBeatSpikesEnabled(!beatSpikesEnabled);
    render();
  });
  if (glow) glow.addEventListener("click", () => {
    setBeatGlowEnabled(!beatGlowEnabled);
    startSmoothProgress();
    render();
  });
  const sens = document.getElementById("beatSensitivitySlider");
  const sensOut = document.getElementById("beatSensitivityReadout");
  if (sens) {
    const show = () => { if (sensOut) sensOut.textContent = `${Math.round(beatSensitivity * 100)}%`; };
    sens.value = String(Math.round(beatSensitivity * 100));
    show();
    sens.addEventListener("input", () => { setBeatSensitivity(Number(sens.value) / 100); show(); });
  }
  // Erst nach dem Durchlauf des Skripts: progressStyle wird weiter unten
  // gesetzt (paintProgress), hier waere es noch undefined.
  queueMicrotask(render);
})();
window.ResonProgress = { setStyle: setProgressStyle, setBeatGlow: setBeatGlowEnabled, get style() { return progressStyle; }, get beatGlow() { return beatGlowEnabled; } };

/* Anzeige des Fortschritts: die eigentliche Arbeit laeuft gebuendelt in
   requestAnimationFrame. timeupdate, Zeigerbewegungen und ein Sprung nach
   dem Loslassen koennen im selben Bild zusammenfallen - gezeichnet wird
   trotzdem nur einmal, und nur die beiden betroffenen Elemente (Griff und
   Wellenform-Canvas) werden angefasst. */
let progressPendingPct = null;
let progressRafId = 0;
let lastAriaProgress = -1;
/* Fortschritts-Stil (Einstellungen > Wiedergabe): "line" = gerade Linie
   mit Punkt (Standard), "wave" = die fruehere Wellenform. */
const PROGRESS_STYLE_KEY = "progressStyle";
const BEAT_GLOW_KEY = "progressBeatGlow";
var progressStyle = localStorage.getItem(PROGRESS_STYLE_KEY) === "wave" ? "wave" : "line";
var beatGlowEnabled = localStorage.getItem(BEAT_GLOW_KEY) === "1";
const BEAT_SPIKES_KEY = "progressBeatSpikes";
var beatSpikesEnabled = localStorage.getItem(BEAT_SPIKES_KEY) === "1";
document.documentElement.classList.toggle("progress-wave", progressStyle === "wave");
document.documentElement.classList.toggle("beat-glow", beatGlowEnabled);
document.documentElement.classList.toggle("beat-spikes", beatSpikesEnabled);

function paintProgress(pct) {
  placeHandle(pbProgressHandle, progressTrackWidth, pct);
  if (window.ResonPlayerStyle) window.ResonPlayerStyle.onProgress(pct);
  if (progressStyle === "wave") drawWaveform();
  else pbProgressBar.style.transform = `scaleX(${pct})`;
  // Striche an, aber gerade keine Animation (Pause, Ziehen): die gespielte
  // Linie ist Teil des SVG-Umrisses und muss trotzdem mitwandern.
  if (beatSpikesEnabled && progressStyle !== "wave" && !smoothRafId && !inSmoothFrame && pbSpikesPath) drawBeatSpikes(null);
  // Nur bei Änderung schreiben - paintProgress läuft beim Ziehen pro Bild.
  const aria = Math.round(pct * 100);
  if (aria !== lastAriaProgress) {
    lastAriaProgress = aria;
    pbProgressWrap.setAttribute("aria-valuenow", String(aria));
  }
}
function flushProgress() {
  progressRafId = 0;
  if (progressPendingPct === null) return;
  const pct = progressPendingPct;
  progressPendingPct = null;
  paintProgress(pct);
}
/* immediate: fuer das Ziehen am Regler. Das laeuft selbst schon gebuendelt
   in einem requestAnimationFrame - noch ein Bild Verzoegerung obendrauf
   wuerde den Griff sichtbar hinter dem Finger herhinken lassen. */
function renderProgress(pct, immediate) {
  lastProgressPct = pct;
  if (immediate) {
    progressPendingPct = null;
    paintProgress(pct);
    return;
  }
  progressPendingPct = pct;
  if (!progressRafId) progressRafId = requestAnimationFrame(flushProgress);
}

/* pct = Reglerstellung (0..1), nicht der Pegel - siehe "Lautstärke" bei
   applyVolume(). Die Prozentzahl wird nur noch hier gesetzt; vorher schrieb
   tauri-shim.js sie aus audioEl.volume, das jetzt dauerhaft auf 1 steht. */
function renderVolume(pct) {
  lastVolumePct = pct;
  // scaleX statt width: gleiche Optik, aber ohne Layout pro Bild.
  pbVolumeBar.style.transform = `scaleX(${pct})`;
  placeHandle(pbVolumeHandle, volumeTrackWidth, pct);
  const volIconName = pct === 0 ? "volume-x" : pct < 0.5 ? "volume-1" : "volume-2";
  if (pbVolIcon.dataset.icon !== volIconName) {
    pbVolIcon.dataset.icon = volIconName;
    pbVolIcon.innerHTML = icon(volIconName);
  }
  const percent = Math.round(pct * 100);
  if (pbVolumePercent) pbVolumePercent.textContent = `${percent}%`;
  pbVolumeWrap.setAttribute("aria-valuenow", String(percent));
  pbVolumeWrap.setAttribute("aria-valuetext", `${percent}%`);
}

if (window.ResizeObserver) {
  const trackObserver = new ResizeObserver(() => {
    measureSliderTracks();
    placeHandle(pbProgressHandle, progressTrackWidth, lastProgressPct);
    placeHandle(pbVolumeHandle, volumeTrackWidth, lastVolumePct);
  });
  trackObserver.observe(pbProgressTrack);
  trackObserver.observe(pbVolumeTrack);
} else {
  window.addEventListener("resize", () => {
    measureSliderTracks();
    placeHandle(pbProgressHandle, progressTrackWidth, lastProgressPct);
    placeHandle(pbVolumeHandle, volumeTrackWidth, lastVolumePct);
  });
}

/* Gemeinsames Ziehverhalten aller selbstgebauten Regler (Fortschritt,
   Lautstärke, Equalizer-Bänder, Vorverstärkung).
   onPreview läuft über requestAnimationFrame: ein Finger erzeugt auf
   modernen Bildschirmen bis zu 120 Zeigerpunkte pro Sekunde, die Wellenform
   muss aber höchstens einmal pro Bild neu gezeichnet werden. (Hier ist rAF
   unbedenklich - anders als bei der Einblend-Animation der Player-Leiste
   wird währenddessen garantiert gezeichnet, der Nutzer schaut ja hin.)

   axis: "x" (Vorgabe) oder "y" für senkrechte Regler.
   onDoubleTap: zweimal schnell auf dieselbe Stelle - bei den
   Equalizer-Bändern das Zurücksetzen auf 0 dB. */
function attachDragSlider({ wrap, track, axis, onStart, onPreview, onCommit, onDoubleTap }) {
  let activePointerId = null;
  let pendingPct = null;
  let rafId = 0;
  let lastTapAt = 0;
  let lastTapX = 0;
  let lastTapY = 0;
  let downX = 0;
  let downY = 0;

  /* EINE Stelle, an der die Achse einfliesst. Vorher stand
     pctFromPointer(track, e, axis) an drei Stellen einzeln da - und beim
     pointermove, also waehrend des GANZEN Ziehens, fehlte das dritte
     Argument. Der Helfer fiel dort auf die waagerechte Achse zurueck.
     Fuer Fortschritt und Lautstaerke fiel das nicht auf (die sind
     waagerecht), aber die Equalizer-Baender sind die einzigen
     senkrechten Regler: hoch/runter ziehen hat dort gar nichts bewirkt,
     stattdessen aenderte seitliches Wackeln um wenige Pixel den Wert,
     und erst beim Loslassen sprang das Band auf die richtige Hoehe.
     Genau das war "der Equalizer laesst sich nicht richtig ziehen". */
  const pctVon = (e) => pctFromPointer(track, e, axis);

  const flush = () => {
    rafId = 0;
    if (pendingPct === null) return;
    const pct = pendingPct;
    pendingPct = null;
    onPreview(pct);
  };

  wrap.addEventListener("pointerdown", (e) => {
    if (activePointerId !== null) return; // zweiter Finger wird ignoriert
    if (e.pointerType === "mouse" && e.button !== 0) return;

    activePointerId = e.pointerId;
    downX = e.clientX;
    downY = e.clientY;
    try {
      wrap.setPointerCapture(e.pointerId);
    } catch (_) {
      // Ohne Zeiger-Fang endet das Ziehen, sobald der Zeiger den Regler
      // verlaesst - besser als ein geworfener Fehler, der den Rest des
      // Handlers verschluckt.
    }
    wrap.classList.add("dragging");
    if (onStart) onStart();
    onPreview(pctVon(e)); // sofort, ohne ein Bild Verzögerung
    e.preventDefault(); // kein Text-Markieren, kein synthetischer Maus-Klick
  });

  wrap.addEventListener("pointermove", (e) => {
    if (e.pointerId !== activePointerId) return;
    pendingPct = pctVon(e);
    if (!rafId) rafId = requestAnimationFrame(flush);
  });

  const finish = (e, keep) => {
    if (e.pointerId !== activePointerId) return;
    activePointerId = null;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    // Maßgeblich ist immer die Stelle, an der losgelassen wurde: ein noch
    // auf sein Bild wartender Zwischenwert ist damit veraltet. (Gilt auch
    // fürs reine Tippen - da gab es nie ein pointermove.)
    pendingPct = null;
    wrap.classList.remove("dragging");
    if (wrap.hasPointerCapture(e.pointerId)) wrap.releasePointerCapture(e.pointerId);
    onCommit(keep ? pctVon(e) : null);

    /* Doppeltipp wird erst BEIM LOSLASSEN entschieden, nie beim Aufsetzen.
       Vorher wurde ein zweites Aufsetzen in der Nähe sofort als Doppeltipp
       gewertet und das Ziehen gar nicht erst gestartet - wer einen Regler
       antippte und dann sofort ziehen wollte (also praktisch jeder), setzte
       damit nur das Band auf 0 zurück und konnte anschliessend nichts
       bewegen. Jetzt startet jeder Druck ganz normal ein Ziehen; ob es ein
       Doppeltipp war, stellt sich am Ende heraus.

       Als Tippen zählt nur eine Geste fast ohne Bewegung - ein Ziehen darf
       nie die Hälfte eines Doppeltipps sein. */
    const wasTap = keep && Math.abs(e.clientX - downX) < 10 && Math.abs(e.clientY - downY) < 10;
    if (!onDoubleTap || !wasTap) {
      lastTapAt = 0;
      return;
    }
    const near = Math.abs(e.clientX - lastTapX) < 24 && Math.abs(e.clientY - lastTapY) < 24;
    if (performance.now() - lastTapAt < 320 && near) {
      lastTapAt = 0;
      onDoubleTap();
      return;
    }
    lastTapAt = performance.now();
    lastTapX = e.clientX;
    lastTapY = e.clientY;
  };

  wrap.addEventListener("pointerup", (e) => finish(e, true));
  // pointercancel kommt vom System (eingehender Anruf, Geste vom Rand) -
  // dann NICHT springen, sondern den alten Stand wiederherstellen.
  wrap.addEventListener("pointercancel", (e) => finish(e, false));
}

attachDragSlider({
  wrap: pbProgressWrap,
  track: pbProgressTrack,
  onStart: () => {
    isSeeking = true;
    measureSliderTracks();
  },
  onPreview: (pct) => {
    seekPreviewPct = pct;
    renderProgress(pct, true);
    if (audioEl.duration) pbTimeCurrent.textContent = fmtTime(pct * audioEl.duration);
  },
  onCommit: (pct) => {
    isSeeking = false;
    seekPreviewPct = null;
    if (pct !== null && audioEl.duration) audioEl.currentTime = pct * audioEl.duration;
    // Anzeige sofort auf den echten Stand ziehen: das nächste timeupdate
    // kann bis zu 250ms auf sich warten lassen - im pausierten Zustand
    // sogar für immer.
    renderProgress(audioEl.duration ? audioEl.currentTime / audioEl.duration : 0, true);
    pbTimeCurrent.textContent = fmtTime(audioEl.currentTime || 0);
  },
});

/* Fortschritt per Tastatur, wenn die Leiste den Fokus hat: Pfeile ±5 s
   (mit Umschalt ±15 s), Pos1/Ende = Anfang/Ende. Bewusst KEIN Mausrad: wer
   mit der Maus über der Leiste die Seite scrollt, würde sonst spulen. */
pbProgressWrap.addEventListener("keydown", (e) => {
  const dur = audioEl.duration;
  if (!isFinite(dur) || dur <= 0) return;
  const step = e.shiftKey ? 15 : 5;
  let t = audioEl.currentTime;
  if (e.key === "ArrowRight" || e.key === "ArrowUp") t += step;
  else if (e.key === "ArrowLeft" || e.key === "ArrowDown") t -= step;
  else if (e.key === "Home") t = 0;
  else if (e.key === "End") t = Math.max(0, dur - 1);
  else return;
  e.preventDefault();
  e.stopPropagation();
  audioEl.currentTime = Math.min(Math.max(t, 0), dur);
  renderProgress(audioEl.currentTime / dur, true);
  pbTimeCurrent.textContent = fmtTime(audioEl.currentTime);
});

/* ===== Lautstärke =====
   Der Regler steht für eine STELLUNG 0..1, nicht direkt für den Pegel. Vorher
   steckten zwei Fehler drin, zusammen genau "1 % ist so laut wie 10 %, 80 %
   wie 100 %":

   1. Die Lautstärke wirkte über audioEl.volume, also VOR dem
      Normalisierungs-Kompressor (-24 dB, Ratio 12, automatische
      Aufholverstärkung). Der hob leise Signale an und drückte laute
      zusammen - er hat die eigene Lautstärke-Einstellung wieder
      ausgeglichen. Jetzt sitzt sie als userVolumeGain ganz am Ende der
      Kette, hinter Kompressor, Begrenzer und Analyser. Nebeneffekte, die
      damit ebenfalls behoben sind: Visualizer und "Stille überspringen"
      messen unabhängig von der Lautstärke (vorher hielt die
      Stille-Erkennung bei leiser Einstellung echte Musik für Stille), und
      die Musik im Sprachchat (zapft masterGain an) ist jetzt wirklich
      unabhängig von der eigenen Lautstärke, wie die Einstellung verspricht.

   2. Linear: 80 % waren nur -1,9 dB unter 100 %. Das Gehör arbeitet
      logarithmisch. VOLUME_CURVE 1,67 folgt Stevens' Lautheitsgesetz
      (empfundene Lautheit ~ Amplitude^0,6): jeder Prozentpunkt ist etwa
      gleich viel lauter, 50 % klingt halb so laut wie 100 % (-10 dB),
      80 % = -3,2 dB, 1 % = -66 dB (wirklich leise, aber nicht stumm). */
const VOLUME_KEY = "playerVolume";
const VOLUME_DEFAULT = 0.8;
let volumePos = VOLUME_DEFAULT;
let volumeBeforeMute = VOLUME_DEFAULT;
let userVolumeGain = null; // entsteht in initAudioGraph()
let volumeSaveTimer = 0;

/* Lautstaerke-Kurve (Regler 0..1 -> Pegel), in Dezibel gedacht:
   - 10..100 %: jeder Prozentpunkt gleich viel leiser (0 bis -30 dB),
     50 % = -16,7 dB (klingt etwa "halb so laut")
   - 0..10 %: weich linear bis zur Stille. Kein harter Schnitt beim
     letzten Schritt, und jeder Prozentpunkt unten ist hoerbar leiser
     als der davor - vorher lagen die untersten Prozente fast gleich auf. */
const VOLUME_RANGE_DB = 30;
const VOLUME_KNEE = 0.1;
const volumeDb = (pos) => (-VOLUME_RANGE_DB * (1 - pos)) / (1 - VOLUME_KNEE);
const volumeToGain = (pos) => {
  if (pos <= 0) return 0;
  if (pos >= VOLUME_KNEE) return Math.min(1, Math.pow(10, volumeDb(pos) / 20));
  return Math.pow(10, volumeDb(VOLUME_KNEE) / 20) * (pos / VOLUME_KNEE);
};
// Ganze Prozent: Anzeige und Wert stimmen immer überein, 0 % und 1 % sind exakt treffbar.
const clampVolume = (pos) => Math.round(Math.min(1, Math.max(0, Number(pos) || 0)) * 100) / 100;

function loadSavedVolume() {
  const raw = parseFloat(localStorage.getItem(VOLUME_KEY));
  return Number.isFinite(raw) ? clampVolume(raw) : VOLUME_DEFAULT;
}

/* Pegel an die richtige Stelle schreiben. Mit Audio-Graph an den End-Gain
   (die <audio>-Elemente stehen dann fest auf 1, sonst würde doppelt
   gedämpft), ohne Graph - vor dem ersten Abspielen oder in einem Browser
   ohne Web Audio - direkt an die Elemente. Immer an BEIDE Elemente: nach
   einem Crossfade-Rollentausch soll nichts auf einem alten Wert stehen. */
function pushVolumeGain() {
  const g = volumeToGain(volumePos);
  // Die Video-Ansicht spielt an Web Audio vorbei über ein eigenes Element -
  // ohne das lief sie immer mit 100 %, egal wo der Regler stand.
  videoPlayerEl.volume = g;
  if (userVolumeGain && audioCtx) {
    audioElA.volume = 1;
    audioElB.volume = 1;
    // Kurz geglättet: ein harter Sprung pro Zeigerpunkt knackt hörbar.
    userVolumeGain.gain.setTargetAtTime(g, audioCtx.currentTime, 0.015);
  } else {
    audioElA.volume = g;
    audioElB.volume = g;
  }
}

/* save/remember sind beim Ziehen aus: gespeichert wird erst beim Loslassen,
   und "Ton an" soll später den Wert vor dem Stummschalten zurückholen,
   nicht irgendeinen Zwischenstand, über den der Finger gerade gewischt ist. */
function applyVolume(pos, { save = true, remember = true } = {}) {
  volumePos = clampVolume(pos);
  if (remember && volumePos > 0) volumeBeforeMute = volumePos;
  pushVolumeGain();
  renderVolume(volumePos);
  if (save) {
    clearTimeout(volumeSaveTimer);
    volumeSaveTimer = setTimeout(() => localStorage.setItem(VOLUME_KEY, String(volumePos)), 300);
  }
}

function nudgeVolume(delta) {
  applyVolume(volumePos + delta);
}

function toggleMute() {
  if (volumePos > 0) applyVolume(0, { remember: false });
  else applyVolume(volumeBeforeMute > 0 ? volumeBeforeMute : VOLUME_DEFAULT);
}

let volumeBeforeDrag = VOLUME_DEFAULT;
attachDragSlider({
  wrap: pbVolumeWrap,
  track: pbVolumeTrack,
  onStart: () => {
    measureSliderTracks();
    volumeBeforeDrag = volumePos;
  },
  // Lautstärke wirkt sofort, nicht erst beim Loslassen - alles andere
  // fühlte sich wie ein kaputter Regler an.
  onPreview: (pct) => applyVolume(pct, { save: false, remember: false }),
  // Beim Loslassen trotzdem noch einmal: die letzte Bewegung wartet u.U.
  // noch auf ihr Bild und ginge sonst verloren - ein schnelles Ziehen bis
  // ganz nach links hätte dann nicht stummgeschaltet.
  // Abgebrochen (pct === null): auf den Stand vor der Geste zurück, sonst
  // bliebe die Lautstärke dort stehen, wo der Finger zufällig aufsetzte.
  onCommit: (pct) => {
    applyVolume(pct !== null ? pct : volumeBeforeDrag);
  },
});

/* Feinsteuerung. Der Regler ist nur gut 100 px breit - per Ziehen ist 1 %
   damit kaum zu treffen. Mausrad: 1 % pro Raste, mit Umschalt 5 %. Eine
   Mausraste meldet ~100 px auf einmal (= genau ein Schritt), ein Touchpad
   viele kleine Deltas - die werden gesammelt, sonst rast der Regler.
   Umschalt+Rad liefert unter Windows deltaX statt deltaY. */
let volumeWheelAcc = 0;
function onVolumeWheel(e) {
  e.preventDefault();
  const unit = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 400 : 1;
  const d = (e.deltaY || e.deltaX) * unit;
  let dir;
  if (Math.abs(d) >= 50) {
    dir = -Math.sign(d);
    volumeWheelAcc = 0;
  } else {
    volumeWheelAcc += d;
    if (Math.abs(volumeWheelAcc) < 50) return;
    dir = -Math.sign(volumeWheelAcc);
    volumeWheelAcc = 0;
  }
  nudgeVolume(dir * (e.shiftKey ? 0.05 : 0.01));
}
[pbVolumeWrap, pbVolIcon, pbVolumePercent].forEach((el) => {
  if (el) el.addEventListener("wheel", onVolumeWheel, { passive: false });
});

// Tastatur, wenn der Regler den Fokus hat (Tab oder Klick).
pbVolumeWrap.addEventListener("keydown", (e) => {
  const step = e.shiftKey ? 0.05 : 0.01;
  if (e.key === "ArrowUp" || e.key === "ArrowRight") nudgeVolume(step);
  else if (e.key === "ArrowDown" || e.key === "ArrowLeft") nudgeVolume(-step);
  else if (e.key === "PageUp") nudgeVolume(0.1);
  else if (e.key === "PageDown") nudgeVolume(-0.1);
  else if (e.key === "Home") applyVolume(0, { remember: false });
  else if (e.key === "End") applyVolume(1);
  else if (e.key === "m" || e.key === "M") toggleMute();
  else return;
  e.preventDefault();
  e.stopPropagation();
});

// Lautsprecher-Symbol = Stummschalten / Ton an (vorher ohne Funktion).
pbVolIcon.addEventListener("click", toggleMute);

measureSliderTracks();
renderVolume(volumePos);

/* ===== Player-Leiste: Songtext/Warteschlange/Video am PC rechts =====
   Am PC gehoeren sie zu den Werkzeugen rechts (neben der Lautstaerke),
   links steht nur der Song mit Herz. Am Handy ist die rechte Spalte
   ausgeblendet - dort bleiben sie links. Nur verschoben, IDs bleiben. */
(function arrangePlayerBar() {
  const left = document.querySelector(".player-bar-left");
  const right = document.querySelector(".player-bar-right");
  const btns = ["pbLyrics", "pbQueue", "pbVideo"].map((id) => document.getElementById(id)).filter(Boolean);
  if (!left || !right || !btns.length) return;
  const mq = window.matchMedia("(max-width: 900px) and (pointer: coarse), (max-height: 500px) and (pointer: coarse)");
  const apply = () => {
    if (mq.matches) btns.forEach((b) => left.appendChild(b));
    else right.prepend(...btns);
  };
  apply();
  mq.addEventListener("change", apply);
})();

