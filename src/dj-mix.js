/* ===== DJ-Übergänge =====
   Mischt zwei Songs wie ein DJ statt sie nur ineinander zu blenden:

   1. Analyse (djAnalyze): Tempo per Autokorrelation des Onset-Signals,
      dann Feinabgleich von Tempo und Phase über einen Kamm-Filter
      (Beatraster auf Bruchteile eines Frames genau), Takt-Eins über die
      Bass-Schläge, erster/letzter hörbarer Moment. Ergebnisse landen
      dauerhaft im localStorage, damit ein Song nur einmal analysiert wird.
   2. Planung (plan): Der Übergang beginnt auf einer Takt-Eins des
      laufenden Songs, möglichst an einer Phrasengrenze (16 Schläge), und
      endet, bevor dessen Ton ausgeht. Der nächste Song steigt auf SEINER
      ersten Takt-Eins ein (Stille am Anfang wird übersprungen).
   3. Tempo: der nächste Song läuft während des Übergangs im Tempo des
      laufenden (Tonhöhe bleibt), danach gleitet er unhörbar zurück.
   4. Phase: eine Regelschleife hält die Schläge beider Songs auf wenige
      Millisekunden übereinander (Rate nachführen, notfalls nachsetzen).
   5. Mischen: alle Kurven (Lautstärke, Bass-Tausch, Filter, Echo) laufen
      auf der Zeitachse des AudioContext. Damit sind sie sample-genau und
      laufen auch dann sauber, wenn das Fenster versteckt ist und
      JavaScript-Timer gedrosselt werden.
   6. Kürzen: leise Outros von A und lange Intros von B dürfen gekürzt
      werden (A bis 45 s, B bis 30 s, immer auf Takt-Einsen), damit nicht
      zwei energiearme Teile gemischt werden. B's Hauptteil setzt genau
      auf dem Bass-Tausch ein.

   Stile: Bass-Tausch (klassisch), Filter-Sweep, Echo-Out. "Auto" nimmt
   Bass-Tausch, wenn die Tempi zusammenpassen, sonst Echo-Out (das klingt
   auch bei völlig verschiedenen Tempi sauber).

   Braucht player.js (audioEl, Decks, Gains, peekNextEntry, ...). */
(function () {
  "use strict";

  /* ---------- Einstellungen ---------- */
  const STYLE_KEY = "djStyle";
  const LEN_KEY = "djLengthBeats";
  let djStyle = localStorage.getItem(STYLE_KEY) || "auto";
  let djLength = Number(localStorage.getItem(LEN_KEY)) || 16;

  /* ---------- Dauerhafter Analyse-Speicher ---------- */
  const STORE_KEY = "djAnalysisV2";
  let store = {};
  try { store = JSON.parse(localStorage.getItem(STORE_KEY) || "{}") || {}; } catch (_) { store = {}; }
  let saveTimer = 0;
  let rang = null; // Energie-Rangliste, bei jeder neuen Messung verworfen
  function persist() {
    rang = null;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      const keys = Object.keys(store);
      if (keys.length > 4000) {
        keys.sort((a, b) => (store[a].t || 0) - (store[b].t || 0));
        for (const k of keys.slice(0, keys.length - 3500)) delete store[k];
      }
      try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (_) {}
    }, 800);
  }
  // Schlüssel: "Playlist/Datei" - die Adresse selbst wechselt je nach
  // System (stream.localhost, 127.0.0.1:Port, ...).
  function keyOf(url) {
    if (!url) return "";
    try {
      const parts = new URL(url).pathname.split("/").filter(Boolean);
      return decodeURIComponent(parts.slice(-2).join("/"));
    } catch (_) {
      return String(url);
    }
  }
  function pack(info) {
    const r = (v, n) => Math.round(v * n) / n;
    return {
      b: r(info.bpm, 1000), i: r(info.beatIntervalSec, 1e6), f: r(info.firstBeatSec, 1e4),
      d: info.downbeat, s: r(info.firstSound, 100), e: r(info.lastSound, 100),
      c: r(info.confidence, 100), L: r(info.duration, 10), t: Date.now(),
      n: info.introEnd != null ? r(info.introEnd, 100) : undefined,
      o: info.outroStart != null ? r(info.outroStart, 100) : undefined,
    };
  }
  function unpack(p) {
    if (!p) return null;
    return {
      bpm: p.b, beatIntervalSec: p.i, firstBeatSec: p.f, downbeat: p.d || 0,
      firstSound: p.s || 0, lastSound: p.e || p.L, confidence: p.c || 0, duration: p.L,
      introEnd: p.n != null ? p.n : null, outroStart: p.o != null ? p.o : null,
    };
  }
  function djInfoFor(url) {
    const p = store[keyOf(url)];
    return p && !p.q ? unpack(p) : null;
  }
  /* Nur das Tempo, aus den ersten ~1,2 MB (rund eine Minute): fuer Smart-
     Playlists und Radio. Den ganzen Song zu dekodieren kostet ~85 MB. q = 1
     markiert den Teil-Eintrag - fuer Uebergaenge zaehlt er nicht. */
  async function djQuickBpm(url) {
    if (!url || store[keyOf(url)]) return;
    let info = null;
    try {
      const resp = await fetch(url, { headers: { Range: "bytes=0-1199999" } });
      if (!resp.ok) return;
      const buf = await resp.arrayBuffer();
      // m4a ohne Index am Anfang laesst sich nicht anschneiden: dann ohne Tempo
      const decoded = await new OfflineAudioContext(1, 1, 22050).decodeAudioData(buf);
      info = djAnalyze(decoded.getChannelData(0), decoded.sampleRate);
    } catch (_) { /* bleibt ohne Tempo */ }
    store[keyOf(url)] = info ? { b: Math.round(info.bpm * 1000) / 1000, c: Math.round(info.confidence * 100) / 100, t: Date.now(), q: 1 } : { b: 0, c: 0, t: Date.now(), q: 1 };
    persist();
  }
  /* Wie viel passiert in einem Song: r = Lautheit (dB), h = Helligkeit (Anteil
     hoher Toene, dB), p = Schlagdichte (mittlerer Anstieg der Energie). Einzeln
     sagen sie wenig, zusammen und im Vergleich zur eigenen Bibliothek trennen
     sie ruhig von energiegeladen. Eine Schaetzung, einzelne Ausreisser bleiben. */
  function djEnergie(x) {
    const hop = 512, n = Math.floor(x.length / hop);
    if (n < 100) return null;
    let summe = 0, fluss = 0, vorher = 0, hoch = 0, davor = 0;
    for (let i = 0; i < n; i++) {
      let e = 0;
      for (let j = i * hop, end = j + hop; j < end; j++) {
        e += x[j] * x[j];
        hoch += (x[j] - davor) ** 2;
        davor = x[j];
      }
      e /= hop;
      summe += e;
      const l = Math.log(1 + 1000 * e);
      if (i && l > vorher) fluss += l - vorher;
      vorher = l;
    }
    const db = (v) => Math.round(100 * Math.log10(v + 1e-9)) / 10;
    return { r: db(summe / n), h: db(hoch / hop / (summe || 1)), p: Math.round((1000 * fluss) / n) / 1000 };
  }
  const needsMeasure = (url) => { const p = store[keyOf(url)]; return !p || p.r === undefined; };
  /* Fuer "Playlist per Satz": Tempo und Energie aus rund einer Minute. Bei MP3
     aus der Songmitte (laesst sich ueberall anschneiden) - am Anfang zaehlte ein
     leises Intro, "Thriller" galt als ruhig. Andere Formate nur vom Anfang. Ein
     vollstaendiger Eintrag (Uebergaenge) bleibt erhalten und wird ergaenzt. */
  async function measure(url) {
    if (!url || !needsMeasure(url)) return;
    const k = keyOf(url);
    let info = null, en = null, bytes = null;
    try {
      const teil = (von) => fetch(url, { headers: { Range: `bytes=${von}-${von + 1199999}` } });
      let von = 0;
      if (/\.mp3$/i.test(k)) {
        const kopf = await fetch(url, { headers: { Range: "bytes=0-1" } });
        const groesse = Number((kopf.headers.get("content-range") || "").split("/")[1]) || 0;
        von = Math.max(0, Math.floor(groesse / 2) - 600000);
      }
      const resp = await teil(von);
      if (resp.ok) bytes = await resp.arrayBuffer();
    } catch (_) { /* gerade nicht erreichbar */ }
    if (!bytes) return; // beim naechsten Mal neu versuchen
    try {
      const decoded = await new OfflineAudioContext(1, 1, 22050).decodeAudioData(bytes);
      const x = decoded.getChannelData(0);
      en = djEnergie(x);
      if (!store[k]) info = djAnalyze(x, decoded.sampleRate);
    } catch (_) { /* nicht lesbar: als gemessen merken, sonst jedes Mal neu */ }
    const r3 = (v) => Math.round(v * 1000) / 1000;
    store[k] = Object.assign(store[k] || { b: info ? r3(info.bpm) : 0, c: info ? r3(info.confidence) : 0, t: Date.now(), q: 1 }, en || { r: null, h: null, p: null });
    persist();
  }
  /* 0 = ruhigster, 100 = energischster Song der gemessenen Bibliothek */
  function energyFor(url) {
    if (!rang) {
      const l = Object.entries(store).filter(([, p]) => p.r != null);
      const z = (f) => {
        const m = l.reduce((a, [, p]) => a + p[f], 0) / l.length;
        const sd = Math.sqrt(l.reduce((a, [, p]) => a + (p[f] - m) ** 2, 0) / l.length) || 1;
        return (p) => (p[f] - m) / sd;
      };
      const zr = z("r"), zh = z("h"), zp = z("p");
      const werte = l.map(([k, p]) => [k, zr(p) + zh(p) + zp(p) / 2]).sort((a, b) => a[1] - b[1]);
      rang = new Map(werte.map(([k], i) => [k, werte.length > 1 ? (100 * i) / (werte.length - 1) : 50]));
    }
    return rang.get(keyOf(url)) ?? null;
  }
  function djRemember(url, info) {
    if (!url || !info) return;
    const alt = store[keyOf(url)];
    store[keyOf(url)] = Object.assign(pack(info), alt && alt.r !== undefined ? { r: alt.r, h: alt.h, p: alt.p } : null);
    persist();
  }

  /* ---------- Analyse ---------- */
  function djAnalyze(x, sr) {
    const hop = 512;
    const n = Math.floor(x.length / hop);
    if (n < 400) return null;
    const fs = hop / sr;

    // Energie gesamt + Bass (einpoliger Tiefpass ~150 Hz) pro Frame
    const a = Math.exp((-2 * Math.PI * 150) / sr);
    let y = 0;
    const bass = new Float32Array(n);
    const full = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let sb = 0, sf = 0;
      const o = i * hop;
      for (let j = 0; j < hop; j++) {
        const v = x[o + j];
        y = (1 - a) * v + a * y;
        sb += y * y;
        sf += v * v;
      }
      bass[i] = sb / hop;
      full[i] = sf / hop;
    }

    // Onset: positiver Anstieg der log. Energie, Bass stärker gewichtet
    const onB = new Float32Array(n);
    const raw = new Float32Array(n);
    for (let i = 1; i < n; i++) {
      const lb = Math.log(1 + 1000 * bass[i]) - Math.log(1 + 1000 * bass[i - 1]);
      const lf = Math.log(1 + 1000 * full[i]) - Math.log(1 + 1000 * full[i - 1]);
      onB[i] = lb > 0 ? lb : 0;
      raw[i] = onB[i] + 0.6 * (lf > 0 ? lf : 0);
    }
    // Lokalen Mittelwert abziehen (±8 Frames) -> nur echte Spitzen bleiben
    const on = new Float32Array(n);
    const W = 8;
    let run = 0;
    for (let i = 0; i < Math.min(n, W); i++) run += raw[i];
    for (let i = 0; i < n; i++) {
      if (i + W < n) run += raw[i + W];
      if (i - W - 1 >= 0) run -= raw[i - W - 1];
      const cnt = Math.min(n - 1, i + W) - Math.max(0, i - W) + 1;
      const v = raw[i] - run / cnt;
      on[i] = v > 0 ? v : 0;
    }

    // Grobes Tempo: gewichtete Autokorrelation (60-190 BPM)
    const minL = Math.max(2, Math.floor(60 / 190 / fs));
    const maxL = Math.ceil(60 / 60 / fs);
    const ac = new Float32Array(maxL * 2 + 3);
    for (let L = minL; L <= Math.min(maxL * 2 + 2, n - 1); L++) {
      let s = 0;
      for (let i = 0; i + L < n; i++) s += on[i] * on[i + L];
      ac[L] = s / (n - L);
    }
    const score = new Float32Array(maxL + 2);
    let bestL = -1, bestS = 0;
    for (let L = minL; L <= maxL; L++) {
      const bpm = 60 / (L * fs);
      const w = Math.exp(-0.5 * Math.pow(Math.log2(bpm / 122) / 0.85, 2));
      score[L] = w * (ac[L] + 0.5 * (ac[2 * L] || 0));
      if (score[L] > bestS) { bestS = score[L]; bestL = L; }
    }
    if (bestL < 0 || bestS <= 0) return null;
    let P0 = bestL;
    if (bestL > minL && bestL < maxL) {
      const s0 = score[bestL - 1], s1 = score[bestL], s2 = score[bestL + 1];
      const den = s0 - 2 * s1 + s2;
      if (den < 0) P0 = bestL + (0.5 * (s0 - s2)) / den;
    }

    // Feinabgleich: Kamm über Periode + Phase (Faltung in 96 Phasen-Fächer)
    const BINS = 96;
    const hist = new Float32Array(BINS);
    let best = { sharp: 0, P: P0, bin: 0 };
    const step = P0 * 0.0004;
    for (let P = P0 * 0.985; P <= P0 * 1.015; P += step) {
      hist.fill(0);
      for (let i = 0; i < n; i++) {
        const v = on[i];
        if (v === 0) continue;
        hist[Math.floor(((i % P) / P) * BINS) % BINS] += v;
      }
      let mean = 0, mx = 0, mb = 0;
      for (let b = 0; b < BINS; b++) {
        // leicht geglättet (3 Fächer), damit Bruchteil-Phasen nicht zerfallen
        const v = hist[b] + 0.5 * (hist[(b + 1) % BINS] + hist[(b + BINS - 1) % BINS]);
        mean += hist[b];
        if (v > mx) { mx = v; mb = b; }
      }
      mean /= BINS;
      const sharp = mean > 0 ? mx / (2 * mean) : 0;
      if (sharp > best.sharp) best = { sharp, P, bin: mb };
    }
    const P = best.P;
    const intervalSec = P * fs;
    let firstBeat = ((best.bin + 0.5) / BINS) * P * fs + 0.3 * fs;
    firstBeat = firstBeat % intervalSec;

    // Takt-Eins: welche der 4 Positionen trägt die kräftigsten Bass-Schläge
    const beatCount = Math.floor((n * fs - firstBeat) / intervalSec);
    const dScore = [0, 0, 0, 0];
    for (let k = 0; k < beatCount; k++) {
      const c = Math.round((firstBeat + k * intervalSec) / fs);
      let m = 0;
      for (let j = Math.max(0, c - 2); j <= Math.min(n - 1, c + 2); j++) if (onB[j] > m) m = onB[j];
      dScore[k % 4] += m + 0.15 * Math.log(1 + 1000 * bass[Math.min(n - 1, c)]);
    }
    let downbeat = 0;
    for (let b = 1; b < 4; b++) if (dScore[b] > dScore[downbeat]) downbeat = b;

    // Erster/letzter hörbarer Moment (-42 dB unter dem lautesten Frame)
    let mxE = 0;
    for (let i = 0; i < n; i++) if (full[i] > mxE) mxE = full[i];
    const th = mxE * Math.pow(10, -4.2);
    let fsI = 0, lsI = n - 1;
    while (fsI < n - 1 && full[fsI] < th) fsI++;
    while (lsI > 0 && full[lsI] < th) lsI--;

    // Hauptteil: wo die Lautheit (2 s geglaettet) das typische Niveau des
    // Songs erreicht. Davor = Intro, danach = Outro. Damit darf der
    // Uebergang leise Intros/Outros kuerzen statt zwei leise Teile zu mischen.
    const SW = Math.max(8, Math.round(2 / fs));
    const db = new Float32Array(n);
    let acc = 0;
    for (let i = 0; i < n; i++) {
      acc += full[i];
      if (i >= SW) acc -= full[i - SW];
      db[i] = 10 * Math.log10(1e-10 + acc / Math.min(i + 1, SW));
    }
    const sorted = Array.from(db.subarray(fsI, Math.max(fsI + 1, lsI))).sort((p, q) => p - q);
    const main = sorted[Math.floor(sorted.length * 0.7)] || 0;
    const gate = main - 6;
    let inI = fsI;
    while (inI < lsI && db[inI] < gate) inI++;
    let outI = lsI;
    while (outI > inI && db[outI] < gate) outI--;
    // Glaettungsfenster liegt hinter dem Frame: halbe Breite zurueckrechnen
    const introEnd = Math.max(fsI, inI - SW / 2) * fs;
    const outroStart = Math.max(introEnd, outI - SW / 2) * fs;

    return {
      introEnd,
      outroStart,
      bpm: 60 / intervalSec,
      beatIntervalSec: intervalSec,
      firstBeatSec: firstBeat,
      downbeat,
      firstSound: fsI * fs,
      lastSound: (lsI + 1) * fs,
      confidence: best.sharp,
      duration: x.length / sr,
    };
  }

  /* ---------- Nächsten Song vorab analysieren ---------- */
  let prefetching = null;
  async function djPrefetchNext() {
    if (!djBeatmatchEnabled || prefetching) return;
    const next = typeof peekNextEntry === "function" ? peekNextEntry() : null;
    if (!next || !next.streamUrl || djInfoFor(next.streamUrl)) return;
    const url = next.streamUrl;
    prefetching = url;
    try {
      const buf = await fetchForDecode(url);
      if (!buf) return;
      const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      if (!Off) return;
      const decoded = await new Off(1, 1, 44100).decodeAudioData(buf);
      const info = djAnalyze(decoded.getChannelData(0), decoded.sampleRate);
      if (info) djRemember(url, info);
    } catch (_) {
      // ohne Analyse: normaler Crossfade
    } finally {
      prefetching = null;
    }
  }

  /* ---------- Übergang ---------- */
  const NEUTRAL = { low: 0, mid: 0, hp: 10, lp: 22000, echo: 0, fb: 0 };
  let st = { phase: "idle" };
  let timer = 0;

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  const sinIn = (u) => Math.sin(clamp01(u) * Math.PI / 2);
  const cosOut = (u) => Math.cos(clamp01(u) * Math.PI / 2);
  const expSweep = (from, to, u) => from * Math.pow(to / from, clamp01(u));

  /* Kurven pro Stil als Funktion der Schlag-Position x des laufenden Songs
     (0 = Beginn des Übergangs). A = laufend, B = neu. */
  function curves(style, L) {
    const h = L / 2;
    if (style === "echo") {
      return {
        gA: (x) => (x < 2 ? 1 : x < 2.25 ? 1 - (x - 2) / 0.25 : 0),
        gB: (x) => (x < 2 ? 0 : sinIn((x - 2) / 1.5)),
        aHp: (x) => expSweep(10, 700, x / 2),
        aEcho: (x) => (x < 0 ? 0 : x < 1 ? 0.7 * x : x < 2.2 ? 0.7 : 0),
        aFb: (x) => (x < 0 ? 0 : x < 9 ? 0.55 : 0.55 * Math.max(0, 1 - (x - 9) / 4)),
        bLow: () => 0,
        bHp: () => 10,
        aLow: () => 0,
        end: 3.6,
      };
    }
    if (style === "filter") {
      return {
        gA: (x) => (x < 0.55 * L ? 1 : cosOut((x - 0.55 * L) / (0.45 * L))),
        gB: (x) => sinIn(x / (0.5 * L)),
        aHp: (x) => (x < 0 ? 10 : expSweep(10, 2000, x / L)),
        aLow: (x) => (x < h ? 0 : x < h + 1 ? -26 * (x - h) : -26),
        bLow: (x) => (x < h ? -20 : x < h + 1 ? -20 + 20 * (x - h) : 0),
        bHp: (x) => (x < 0 ? 1400 : expSweep(1400, 10, x / (0.75 * L))),
        aEcho: () => 0,
        aFb: () => 0,
        end: L,
      };
    }
    // Bass-Tausch: B kommt ohne Bass und duenn (Hochpass) herein, auf der
    // Takt-Eins in der Mitte tauschen die Baesse in einem Schlag, A macht
    // in den Mitten Platz und blendet dann aus. Kein Moment, in dem beide
    // Songs voll uebereinander liegen.
    return {
      gA: (x) => (x < h ? 1 : cosOut((x - h) / (L - h))),
      gB: (x) => (x < h ? 0.85 * sinIn(x / (h * 0.75)) : 0.85 + 0.15 * sinIn((x - h) / 2)),
      aLow: (x) => (x < h - 0.25 ? 0 : x < h ? -28 * ((x - h + 0.25) / 0.25) : -28),
      bLow: (x) => (x < h - 0.25 ? -28 : x < h ? -28 + 28 * ((x - h + 0.25) / 0.25) : 0),
      aMid: (x) => (x < h ? -3 * clamp01(x / h) : -3 - 5 * clamp01((x - h) / (L - h))),
      aHp: (x) => (x < h ? 10 : expSweep(10, 380, (x - h) / (L - h))),
      bHp: (x) => (x < 0 ? 300 : x < h ? expSweep(300, 10, x / h) : 10),
      aEcho: () => 0,
      aFb: () => 0,
      end: L,
    };
  }

  /* Alle Kurven ab der aktuellen Position auf die AudioContext-Zeitachse
     legen. Wird beim Start, nach Pause/Play und nach Sprüngen neu gelegt. */
  function schedule() {
    if (st.phase !== "running" || !audioGraphReady) return;
    const now = audioCtx.currentTime;
    const p = st.elA.playbackRate || 1;
    const x0 = (st.elA.currentTime - st.TA) / st.IA;
    const xEnd = st.c.end + 0.5;
    const span = xEnd - x0;
    if (span <= 0.05) return;
    const dur = (span * st.IA) / p;
    const N = 160;
    const put = (param, fn, min) => {
      const arr = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        const v = fn(x0 + (span * i) / (N - 1));
        arr[i] = min != null ? Math.max(min, v) : v;
      }
      try {
        param.cancelScheduledValues(now);
        param.setValueAtTime(arr[0], now);
        param.setValueCurveAtTime(arr, now + 0.005, dur);
      } catch (_) {
        param.setValueAtTime(arr[arr.length - 1], now);
      }
    };
    put(st.gA.gain, st.c.gA, 0);
    put(st.gB.gain, st.c.gB, 0);
    put(st.dA.low.gain, st.c.aLow);
    put(st.dA.mid.gain, st.c.aMid || (() => 0));
    put(st.dA.hp.frequency, st.c.aHp, 10);
    put(st.dA.echoSend.gain, st.c.aEcho, 0);
    put(st.dA.fb.gain, st.c.aFb, 0);
    put(st.dB.low.gain, st.c.bLow);
    put(st.dB.hp.frequency, st.c.bHp, 10);
  }

  function freeze() {
    if (!audioGraphReady || st.phase !== "running") return;
    const now = audioCtx.currentTime;
    [st.gA.gain, st.gB.gain, st.dA.low.gain, st.dA.mid.gain, st.dA.hp.frequency, st.dA.echoSend.gain, st.dB.low.gain, st.dB.hp.frequency].forEach((pa) => {
      const v = pa.value;
      pa.cancelScheduledValues(now);
      pa.setValueAtTime(v, now);
    });
  }

  function neutralize(deck, keepEchoTail) {
    if (!deck || !audioGraphReady) return;
    const now = audioCtx.currentTime;
    const set = (pa, v) => { pa.cancelScheduledValues(now); pa.setTargetAtTime(v, now, 0.04); };
    set(deck.low.gain, NEUTRAL.low);
    set(deck.mid.gain, NEUTRAL.mid);
    set(deck.hp.frequency, NEUTRAL.hp);
    set(deck.lp.frequency, NEUTRAL.lp);
    set(deck.echoSend.gain, 0);
    deck.fb.gain.cancelScheduledValues(now);
    if (keepEchoTail) {
      deck.fb.gain.setValueAtTime(deck.fb.gain.value, now);
      deck.fb.gain.setTargetAtTime(0, now + 1.5, 0.6);
    } else {
      deck.fb.gain.setTargetAtTime(0, now, 0.05);
    }
  }

  /* Erwartete Position des neuen Songs für eine Position des laufenden. */
  const expB = (tA) => st.cueB + (tA - st.TB0) * st.kB;

  function plan() {
    const infoA = currentTrackBeatInfo;
    if (!infoA || !infoA.lastSound || !(infoA.confidence > 0)) return null;
    const next = peekNextEntry();
    if (!next || !next.streamUrl) return null;
    const infoB = djInfoFor(next.streamUrl);
    if (!infoB) {
      djPrefetchNext();
      return null;
    }
    const elA = audioEl;
    // Grundtempo der App, nicht die momentane Rate: die gleitet nach einem
    // Uebergang noch ein paar Sekunden zurueck.
    const p = typeof playbackRate === "number" && playbackRate > 0 ? playbackRate : elA.playbackRate || 1;
    const IA = infoA.beatIntervalSec;

    // Tempo-Verhältnis inkl. halbem/doppeltem Tempo
    let m = 1, r = infoA.bpm / infoB.bpm;
    for (const mm of [2, 0.5]) {
      const rr = infoA.bpm / (infoB.bpm * mm);
      if (Math.abs(rr - 1) < Math.abs(r - 1)) { r = rr; m = mm; }
    }
    const confident = infoA.confidence >= 2.6 && infoB.confidence >= 2.6;
    // bis 10 % Tempo-Angleich (Tonhoehe bleibt) klingt noch natuerlich
    const beatmatch = confident && Math.abs(r - 1) <= 0.10;
    let style = djStyle;
    if (style === "auto") style = beatmatch ? "bass" : "echo";
    if (!beatmatch && style !== "echo") style = "echo";
    const L = style === "echo" ? 4 : djLength;
    const c = curves(style, L);

    // Einstieg in A: letzte Takt-Eins, nach der der Übergang noch vor dem
    // Ende des hörbaren Tons fertig wird. Phrasengrenze bevorzugt.
    const endLimit = Math.min(infoA.lastSound, elA.duration || infoA.duration) - 0.05;
    let latestStart = endLimit - c.end * IA;
    // Leises Outro kuerzen: Der Uebergang beginnt, sobald A abbaut, nicht
    // erst kurz vor Schluss. Hoechstens 45 s von A werden ausgelassen.
    const MAX_CUT_A = 45;
    if (infoA.outroStart != null && infoA.outroStart + 4 * IA < latestStart) {
      latestStart = Math.max(infoA.outroStart, latestStart - MAX_CUT_A);
    }
    const f = infoA.firstBeatSec, d = infoA.downbeat || 0;
    let k = Math.floor((latestStart - f) / IA);
    while (k > 0 && ((k - d) % 4 + 4) % 4 !== 0) k--;
    for (let back = 0; back <= 12; back += 4) {
      if ((((k - back - d) % 16) + 16) % 16 === 0) { k -= back; break; }
    }
    const TA = f + k * IA;
    if (!(TA > elA.currentTime + 1.5)) return null; // schon zu spät für einen sauberen Plan

    // Einstieg in B: erste Takt-Eins ab dem ersten hörbaren Ton
    const IB = infoB.beatIntervalSec;
    const fB = infoB.firstBeatSec, dB = infoB.downbeat || 0;
    let kB = Math.max(0, Math.ceil((infoB.firstSound - 0.05 - fB) / IB));
    while (((kB - dB) % 4 + 4) % 4 !== 0) kB++;
    let cueB = fB + kB * IB;
    if (cueB > 30) cueB = Math.max(0, infoB.firstSound - 0.05); // Analyse unplausibel
    // Langes, leises Intro: so weit hineinspringen, dass B's Hauptteil
    // genau auf dem Bass-Tausch (Mitte des Uebergangs) einsetzt. Sprung
    // immer auf eine Takt-Eins, hoechstens 30 s.
    const MAX_CUT_B = 30;
    if (beatmatch && style !== "echo" && infoB.introEnd != null) {
      const swapBeats = style === "filter" ? L / 2 : L / 2;
      const want = infoB.introEnd - swapBeats * IB;
      if (want > cueB + 4 * IB) {
        let kk = Math.floor((Math.min(want, cueB + MAX_CUT_B) - fB) / IB);
        while (kk > kB && ((kk - dB) % 4 + 4) % 4 !== 0) kk--;
        if (kk > kB) cueB = fB + kk * IB;
      }
    }

    const kBrate = beatmatch ? r : 1; // Medienzeit B pro Medienzeit A
    return {
      next, elA, elB: otherAudioEl(), TA, IA, L, c, style, beatmatch,
      cueB, kB: kBrate, rateB: p * kBrate,
      TB0: style === "echo" ? TA + 2 * IA : TA,
      bpmA: infoA.bpm, bpmB: infoB.bpm,
    };
  }

  function startTimer() {
    if (!timer) timer = setInterval(tick, 30);
  }
  function stopTimer() {
    clearInterval(timer);
    timer = 0;
  }

  function loadB() {
    const o = st.elB;
    o.pause();
    o.src = st.next.streamUrl;
    o.preservesPitch = true;
    o.load();
    applyReplayGainFor(o === audioElA ? rgA : rgB, st.next.streamUrl);
    const g = st.gB.gain;
    g.cancelScheduledValues(audioCtx.currentTime);
    g.setValueAtTime(0, audioCtx.currentTime);
    crossfadePrepared = st.next;
  }

  function startB() {
    const o = st.elB;
    const tA = st.elA.currentTime;
    const pos = Math.max(0, expB(tA));
    st.phase = "starting";
    try { o.currentTime = pos; } catch (_) {}
    o.playbackRate = st.rateB;
    o.play()
      .then(() => {
        if (st.phase !== "starting") return;
        crossfadeOverlapActive = true;
        st.phase = "running";
        st.lastSeekAt = performance.now();
        st.err = 0;
        schedule();
        if (window.showToast) {
          const label = st.style === "bass" ? t("Bass-Tausch") : st.style === "filter" ? t("Filter") : t("Echo");
          showToast(`${t("DJ-Übergang")} · ${Math.round(st.bpmA)} → ${Math.round(st.bpmB)} BPM · ${label}`);
        }
      })
      .catch(() => {
        // B startet nicht: normaler Weg über ended -> nextTrack
        djCancel();
      });
  }

  /* Phasenregelung: B auf das Raster von A ziehen. */
  function lock() {
    if (!st.beatmatch) return;
    const o = st.elB;
    if (o.paused || o.seeking || o.readyState < 3) return;
    const errMedia = o.currentTime - expB(st.elA.currentTime);
    const err = errMedia / st.rateB; // Sekunden echte Zeit, + = B zu früh
    st.err = st.err * 0.6 + err * 0.4;
    const now = performance.now();
    // Nachsetzen nur, solange B noch leise ist - danach nur noch per Rate,
    // sonst hoert man einen Sprung.
    const quiet = st.gB.gain.value < 0.3;
    if (quiet && Math.abs(err) > 0.07 && now - st.lastSeekAt > 600) {
      st.lastSeekAt = now;
      try { o.currentTime = Math.max(0, expB(st.elA.currentTime) + 0.012 * st.rateB); } catch (_) {}
      st.err = 0;
      return;
    }
    const lim = quiet ? 0.035 : 0.05;
    const corr = Math.max(-lim, Math.min(lim, st.err * 1.2));
    const target = st.rateB * (1 - corr);
    if (Math.abs(o.playbackRate - target) > 0.0008) o.playbackRate = target;
  }

  function tick() {
    if (st.phase === "idle") return stopTimer();
    if (audioEl !== st.elA) return djCancel();
    const tA = st.elA.currentTime;
    if (st.phase === "planned") {
      if (st.elB.readyState < 2) return; // lädt noch
      const startAt = Math.max(st.TB0 - 2.5, st.TB0 - st.cueB / st.kB);
      if (tA >= startAt && !st.elA.paused) startB();
      return;
    }
    if (st.phase !== "running") return;
    // Weit zurückgesprungen: Plan verwerfen, später neu planen
    if (tA < st.TB0 - 8) return djCancel();
    lock();
    const x = (tA - st.TA) / st.IA;
    if (x >= st.c.end) finish();
  }

  function finish() {
    st.phase = "finishing";
    stopTimer();
    completeCrossfadeHandoff();
  }

  /* Wird von completeCrossfadeHandoff() aufgerufen - egal ob wir den
     Wechsel ausgelöst haben oder das ended-Event des alten Songs. */
  function djOnHandoff() {
    if (st.phase === "idle") return;
    const dA = st.dA, dB = st.dB, elB = st.elB;
    st = { phase: "idle" };
    stopTimer();
    neutralize(dA, true);
    neutralize(dB, false);
    glideRate(elB);
  }

  /* Neues Lied gleitet unhörbar vom angepassten ins eigene Tempo zurück. */
  function glideRate(el) {
    const target = typeof playbackRate === "number" ? playbackRate : 1;
    const from = el.playbackRate;
    if (Math.abs(from - target) < 0.001) { el.playbackRate = target; return; }
    const t0 = performance.now();
    const DUR = 9000;
    const step = () => {
      if (audioEl !== el) return;
      const u = Math.min(1, (performance.now() - t0) / DUR);
      el.playbackRate = from + (target - from) * (u * u * (3 - 2 * u));
      if (u < 1) setTimeout(step, 120);
    };
    step();
  }

  function djCancel() {
    if (st.phase === "idle") return;
    const s = st;
    st = { phase: "idle" };
    stopTimer();
    if (s.elB) {
      s.elB.pause();
      s.elB.playbackRate = typeof playbackRate === "number" ? playbackRate : 1;
    }
    if (audioGraphReady) {
      const now = audioCtx.currentTime;
      if (s.gB) { s.gB.gain.cancelScheduledValues(now); s.gB.gain.setValueAtTime(0, now); }
      if (s.gA && audioEl === s.elA) {
        s.gA.gain.cancelScheduledValues(now);
        s.gA.gain.setTargetAtTime(1, now, 0.03);
      }
      neutralize(s.dA, false);
      neutralize(s.dB, false);
    }
    if (s.elA === audioEl) {
      crossfadeOverlapActive = false;
      if (crossfadePrepared && s.next && crossfadePrepared.streamUrl === s.next.streamUrl) crossfadePrepared = null;
    }
  }

  /* Aus maybeStartFadeOut(): true = der DJ-Übergang kümmert sich (normaler
     Crossfade/Gapless bleibt aus), false = normaler Weg. */
  function djMaybeTransition() {
    if (!djBeatmatchEnabled || !audioGraphReady) return false;
    if (st.phase !== "idle") {
      tick();
      return true;
    }
    const remaining = audioEl.duration - audioEl.currentTime;
    const info = currentTrackBeatInfo;
    if (!info || !info.lastSound) return false;
    // + 45 s Vorlauf, weil ein leises Outro gekuerzt werden darf (plan())
    const lead = Math.max(20, djLength * info.beatIntervalSec + 15 + (info.outroStart != null ? 45 : 0));
    if (remaining > lead + 40) {
      if (remaining < lead + 120) djPrefetchNext();
      return true;
    }
    const pl = plan();
    if (!pl) return false;
    st = Object.assign(pl, {
      phase: "planned",
      gA: pl.elA === audioElA ? gainA : gainB,
      gB: pl.elB === audioElA ? gainA : gainB,
      dA: pl.elA === audioElA ? deckA : deckB,
      dB: pl.elB === audioElA ? deckA : deckB,
    });
    // Echo im Takt: punktierte Achtel (3/4 Schlag) des laufenden Songs
    const realBeat = st.IA / (st.elA.playbackRate || 1);
    st.dA.delay.delayTime.setValueAtTime(Math.min(3.9, realBeat * 0.75), audioCtx.currentTime);
    loadB();
    startTimer();
    return true;
  }

  // Pause/Play/Sprünge des laufenden Songs während des Übergangs
  audioEl.addEventListener("pause", () => { if (st.phase === "running") freeze(); });
  audioEl.addEventListener("play", () => { if (st.phase === "running") { schedule(); startTimer(); } });
  audioEl.addEventListener("seeked", () => {
    if (st.phase === "idle") return;
    if (st.elA.currentTime < st.TB0 - 8) return djCancel();
    if (st.phase === "running") {
      st.lastSeekAt = 0;
      schedule();
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && st.phase === "running") schedule();
  });

  /* ---------- Einstellungen verdrahten ---------- */
  function wireSeg(id, attr, get, set) {
    const wrap = document.getElementById(id);
    if (!wrap) return;
    const render = () => wrap.querySelectorAll(`[${attr}]`).forEach((b) => {
      const on = b.getAttribute(attr) === String(get());
      b.classList.toggle("active", on);
      b.setAttribute("aria-checked", String(on));
    });
    wrap.addEventListener("click", (e) => {
      const b = e.target.closest(`[${attr}]`);
      if (!b) return;
      set(b.getAttribute(attr));
      render();
    });
    render();
  }
  wireSeg("djStyleSwitch", "data-dj-style", () => djStyle, (v) => { djStyle = v; localStorage.setItem(STYLE_KEY, v); });
  wireSeg("djLengthSwitch", "data-dj-len", () => djLength, (v) => { djLength = Number(v) || 16; localStorage.setItem(LEN_KEY, String(djLength)); });

  window.djAnalyze = djAnalyze;
  window.djInfoFor = djInfoFor;
  window.djQuickBpm = djQuickBpm;
  window.djRemember = djRemember;
  window.djPrefetchNext = djPrefetchNext;
  window.djMaybeTransition = djMaybeTransition;
  window.djCancel = djCancel;
  // Zum Nachsehen in den Entwicklerwerkzeugen: aktueller Uebergang
  window.djDebug = () => ({ phase: st.phase, style: st.style, beatmatch: st.beatmatch, TA: st.TA, cueB: st.cueB, rateB: st.rateB, err: st.err });
  window.djOnHandoff = djOnHandoff;
  window.ResonDJ = {
    infoFor: djInfoFor,
    bpmFor: (url) => { const p = store[keyOf(url)]; return p && p.c >= 2.6 ? p.b : null; },
    energyFor, measure, needsMeasure,
    allKeys: () => Object.keys(store),
    bpmByKey: (k) => (store[k] && store[k].c >= 2.6 ? store[k].b : null),
    keyOf,
  };
})();
