/* ===== Musiklicht =====
   Die App leuchtet mit der Musik. Einstellungen > Darstellung > Musiklicht.

   Wo es leuchtet (frei kombinierbar):
   - Ueberall: eine Lichtorgel ueber die ganze App. Drei grosse Lichtfelder
     reagieren je auf einen Teil der Musik - unten links der Bass, rechts die
     Mitten (Stimme, Gitarre), oben die Hoehen (Hi-Hats, Becken). Dazu ein
     weicher Schimmer ueber alles.
   - Himmel: drei langsam treibende Lichtwolken oben.
   - Raender: Licht von links, rechts und unten.
   - Maus (nur mit Maus): ein Leuchten folgt dem Zeiger, pulsiert mit und
     schickt bei jedem Schlag einen Lichtring los.
   - LED-Rahmen: ein schmaler Lichtstreifen um das ganze Fenster, durch den
     das Licht laeuft, mit weichem Schein nach innen; blitzt im Takt.
   - Spektrum: leuchtende Balken direkt ueber der Player-Leiste, aus der
     Mitte nach aussen von tief nach hoch, mit fallenden Spitzen.
   - Funken: bei jedem Schlag steigen Lichtpunkte von unten auf.
   Dazu optional: die aktuelle Songtext-Zeile leuchtet in der Lichtfarbe mit.

   Farbe: Akzent, Cover oder Regenbogen (springt bei jedem Schlag weiter, bei
   "Gesang" folgt sie der Tonhoehe). Reagiert auf: Takt oder Gesang.

   Kein eigener Analyser und keine eigene Schleife: player.js ruft frame()
   aus seiner Fortschritts-Schleife (max. 60 fps) mit dem schon gelesenen
   Spektrum auf. Pro Bild werden nur CSS-Variablen auf DIESEM Element und
   die Position des Maus-Leuchtens geschrieben - die Ebenen aendern davon nur
   opacity/transform/filter, das erledigt die Grafikkarte ohne neues
   Zeichnen. */
(function () {
  "use strict";
  const KEY = "musicLight";
  const COLORS = ["accent", "cover", "rainbow"];
  const SOURCES = ["beat", "voice"];
  const PLACES = ["field", "sky", "edges", "frame", "spectrum", "sparks", "mouse"];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const hasMouse = matchMedia("(hover: hover) and (pointer: fine)");

  const cfg = (() => {
    const d = { on: false, places: ["frame", "spectrum"], color: "rainbow", source: "beat", strength: 70, lyrics: true };
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || "{}");
      if (typeof s.on === "boolean") d.on = s.on;
      if (Array.isArray(s.places)) {
        const p = s.places.filter((x) => PLACES.includes(x));
        if (p.length) d.places = p;
      }
      if (COLORS.includes(s.color)) d.color = s.color;
      if (SOURCES.includes(s.source)) d.source = s.source;
      if (Number.isFinite(s.strength)) d.strength = Math.min(100, Math.max(10, s.strength));
      if (typeof s.lyrics === "boolean") d.lyrics = s.lyrics;
    } catch (_) { /* kaputter Eintrag: Standard */ }
    return d;
  })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (_) {} };
  // Die Bühne leiht sich dieselben Ebenen. Die persönliche Auswahl bleibt erhalten.
  let stage = null;
  const enabled = () => stage ? stage.light || stage.spectrum : cfg.on;
  const has = (p) => {
    if (stage) {
      if (p === "spectrum") return stage.spectrum;
      if (!stage.light) return false;
      if (p === "field" || p === "sky") return true;
      if (!cfg.on) return false;
    }
    return cfg.places.includes(p) && (p !== "mouse" || hasMouse.matches);
  };

  /* ---------- Ebene ---------- */
  const el = document.createElement("div");
  el.className = "music-light idle";
  el.setAttribute("aria-hidden", "true");
  el.innerHTML =
    '<div class="ml-field"><i class="ml-f ml-f-wash"></i><i class="ml-f ml-f-bass"></i><i class="ml-f ml-f-mid"></i><i class="ml-f ml-f-high"></i></div>' +
    '<div class="ml-sky"><i class="ml-blob ml-b1"></i><i class="ml-blob ml-b2"></i><i class="ml-blob ml-b3"></i></div>' +
    '<div class="ml-edges"><i class="ml-edge ml-edge-l"></i><i class="ml-edge ml-edge-r"></i><i class="ml-edge ml-edge-b"></i></div>' +
    '<div class="ml-frame"><i class="ml-frame-glow"><b></b></i><i class="ml-frame-line"><b></b></i></div>' +
    '<div class="ml-fx"><canvas class="ml-canvas"></canvas><i class="ml-probe ml-probe-1"></i><i class="ml-probe ml-probe-2"></i><i class="ml-probe ml-probe-3"></i></div>' +
    '<div class="ml-mouse"><i class="ml-ring"></i><i class="ml-ring"></i><i class="ml-ring"></i><i class="ml-ring"></i><i class="ml-halo"></i></div>';
  document.body.appendChild(el);
  const halo = el.querySelector(".ml-halo");
  const rings = [...el.querySelectorAll(".ml-ring")];

  // Nur schreiben, wenn sich der Wert sichtbar aendert.
  const written = {};
  function setVar(name, value) {
    if (written[name] === value) return;
    written[name] = value;
    el.style.setProperty(name, value);
  }
  const q = (v) => (Math.round(v * 50) / 50).toFixed(2);
  // Staerke als Multiplikator aller Ebenen. In der Pause 0: dann blendet
  // wirklich alles aus, auch das Grundleuchten und die Maus.
  const strengthVar = () => setVar("--ml-s", el.classList.contains("idle") ? "0" : (cfg.strength / 100).toFixed(2));

  /* ---------- Zustand ---------- */
  let level = 0;      // weicher Gesamtpegel 0..1
  let hit = 0;        // Schlag-Blitz 0..1, klingt schnell ab
  let hue = 0;        // Regenbogen: Farbdrehung in Grad
  let lastT = 0;
  let pitchHue = 0;

  /* Ein Frequenzband, gegen einen langsam folgenden Boden und einen langsam
     fallenden Spitzenwert normiert: so leuchtet eine leise Ballade genauso
     wie ein lauter Club-Track, und ein Dauerton leuchtet nicht dauerhaft. */
  function makeBand(loHz, hiHz, attack, release) {
    return { loHz, hiHz, attack, release, floor: 0, peak: 0.2, out: 0, prev: 0 };
  }
  const bands = {
    bass: makeBand(35, 180, 0.55, 0.1),
    mid: makeBand(250, 2000, 0.4, 0.08),
    high: makeBand(2500, 9000, 0.6, 0.14),
    voice: makeBand(250, 3400, 0.4, 0.08),
  };
  function readBand(b, buf, binHz, dt) {
    const from = Math.max(1, Math.round(b.loHz / binHz));
    const to = Math.max(from, Math.min(buf.length - 1, Math.round(b.hiHz / binHz)));
    let sum = 0;
    for (let i = from; i <= to; i++) sum += buf[i];
    const e = sum / (to - from + 1) / 255;
    // Boden: faellt schnell mit, steigt nur langsam.
    b.floor += (e - b.floor) * (e < b.floor ? 0.2 : 0.005) * dt;
    b.peak = Math.max(e, b.peak * Math.pow(0.997, dt));
    const v = Math.max(0, Math.min(1, (e - b.floor) / Math.max(0.05, b.peak - b.floor)));
    const onset = v - b.prev > 0.18 ? v : 0;
    b.prev = v;
    b.out += (v - b.out) * (v > b.out ? b.attack : b.release) * dt;
    return onset;
  }
  // Tonhoehe grob: Schwerpunkt des Spektrums im Stimmbereich.
  function readPitch(buf, binHz, dt) {
    const from = Math.max(1, Math.round(250 / binHz));
    const to = Math.min(buf.length - 1, Math.round(3400 / binHz));
    let wSum = 0, fSum = 0;
    for (let i = from; i <= to; i++) {
      const w = (buf[i] / 255) ** 2;
      wSum += w;
      fSum += w * i * binHz;
    }
    if (wSum < 0.02) return;
    const t = Math.max(0, Math.min(1, Math.log2(fSum / wSum / 250) / Math.log2(3400 / 250)));
    pitchHue += (t * 300 - pitchHue) * 0.08 * dt;
  }

  /* Ist da gerade Gesang - oder nur Schlagzeug? Eine Stimme hat klare
     Obertoene (wenige starke Spitzen im Spektrum), Hi-Hats und Becken sind
     Rauschen (alles gleich stark). Spektrale Flachheit im Stimmbereich:
     geometrisches / arithmetisches Mittel, 0 = tonal, 1 = Rauschen. */
  let tonality = 1;
  function readTonality(buf, binHz, dt) {
    const from = Math.max(1, Math.round(250 / binHz));
    const to = Math.min(buf.length - 1, Math.round(3400 / binHz));
    let logSum = 0, sum = 0;
    const n = to - from + 1;
    for (let i = from; i <= to; i++) {
      const v = buf[i] / 255 + 0.002;
      logSum += Math.log(v);
      sum += v;
    }
    const flatness = Math.exp(logSum / n) / (sum / n);
    // Gemessen: mit Stimme meist 0.1-0.4, nur Schlagzeug 0.9-1.0. Schnell
    // hoch, langsam runter - Atempausen im Gesang loeschen das Licht nicht.
    const target = Math.max(0, Math.min(1, (0.88 - flatness) / 0.45));
    tonality += (target - tonality) * (target > tonality ? 0.25 : 0.05) * dt;
  }

  /* ---------- Maus ---------- */
  let mouseX = -1, mouseY = -1;   // Zeiger
  let haloX = -1, haloY = -1;     // Leuchten (folgt weich)
  let mouseInside = false;
  let ringNext = 0, lastRingAt = 0;
  document.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    mouseX = e.clientX;
    mouseY = e.clientY;
    mouseInside = true;
    if (haloX < 0) { haloX = mouseX; haloY = mouseY; }
  }, { passive: true });
  document.documentElement.addEventListener("mouseleave", () => { mouseInside = false; });
  window.addEventListener("blur", () => { mouseInside = false; });

  function drawMouse(dt, strike) {
    if (!has("mouse") || haloX < 0) return;
    // Weich hinterher - ohne Ruckeln und ohne spuerbare Verzoegerung.
    const k = 1 - Math.pow(0.6, dt);
    haloX += (mouseX - haloX) * k;
    haloY += (mouseY - haloY) * k;
    const s = 0.7 + level * 0.45 + hit * 0.35;
    halo.style.transform = `translate3d(${haloX.toFixed(1)}px, ${haloY.toFixed(1)}px, 0) translate(-50%, -50%) scale(${s.toFixed(3)})`;
    setVar("--ml-mouse", mouseInside ? "1" : "0");
    // Lichtring bei einem deutlichen Schlag
    const now = performance.now();
    if (strike > 0.5 && mouseInside && !reduced.matches && now - lastRingAt > 240) {
      lastRingAt = now;
      const ring = rings[ringNext++ % rings.length];
      const pos = `translate3d(${haloX.toFixed(1)}px, ${haloY.toFixed(1)}px, 0) translate(-50%, -50%)`;
      const peak = Math.min(1, 0.55 + strike * 0.45) * (cfg.strength / 100);
      ring.animate(
        [
          { transform: `${pos} scale(0.25)`, opacity: peak },
          { transform: `${pos} scale(${(1.5 + strike * 0.9).toFixed(2)})`, opacity: 0 },
        ],
        { duration: 820, easing: "cubic-bezier(0.16, 1, 0.3, 1)" }
      );
    }
  }

  /* ---------- Spektrum + Funken (ein Canvas) ----------
     Ein Canvas ueber dem ganzen Fenster, gezeichnet nur, solange einer der
     beiden Bereiche an ist. Farben kommen aus denselben CSS-Variablen wie
     der Rest (ueber kleine Mess-Elemente, damit color-mix/var() aufgeloest
     sind); den Regenbogen dreht der hue-rotate-Filter der Ebene mit. */
  const canvas = el.querySelector(".ml-canvas");
  const ctx = canvas.getContext("2d");
  // Aeltere WebKitGTK (Linux) kennt roundRect nicht: dann eckige Balken.
  if (!ctx.roundRect) ctx.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };
  const probes = [...el.querySelectorAll(".ml-probe")];
  let colors = ["#ff3d8b", "#8a5cff", "#1fd2ff"];
  let colorsAt = 0;
  function readColors() {
    colors = probes.map((p) => getComputedStyle(p).color);
    colorsAt = performance.now();
  }
  let cw = 0, ch = 0, dpr = 1, barTop = 0;
  const anchorEl = document.querySelector(".player-bar-anchor");
  function measureBase() {
    if (stage) { barTop = ch; return; }
    const r = anchorEl?.getBoundingClientRect();
    barTop = r?.height ? r.top : ch;
  }
  function measureFx() {
    dpr = Math.min(1.5, window.devicePixelRatio || 1);
    cw = innerWidth;
    ch = innerHeight;
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    measureBase();
  }
  // Der Canvas belegt erst Speicher, wenn Spektrum oder Funken an sind.
  const fxOn = () => has("spectrum") || has("sparks");
  window.addEventListener("resize", () => { if (fxOn()) measureFx(); });
  if (anchorEl) new ResizeObserver(() => { if (fxOn()) measureFx(); }).observe(anchorEl);

  // Spektrum: Balken aus der Mitte nach aussen, tief -> hoch (logarithmisch).
  let spec = new Float32Array(0), peaks = new Float32Array(0), peakVel = new Float32Array(0);
  // Pro Balken eigener Boden/Spitzenwert: ein Dauerton steht nicht als Wand
  // da, jeder Balken nutzt seinen ganzen Hub.
  let specFloor = new Float32Array(0), specTop = new Float32Array(0);
  function drawSpectrum(buf, dt, binHz) {
    const s = cfg.strength / 100;
    const barW = 4, gap = 5, step = barW + gap;
    const half = Math.max(8, Math.floor(Math.min(cw * 0.3, 380) / step));
    if (spec.length !== half) {
      spec = new Float32Array(half); peaks = new Float32Array(half); peakVel = new Float32Array(half);
      specFloor = new Float32Array(half); specTop = new Float32Array(half).fill(0.3);
    }
    const maxH = Math.min(84, ch * 0.11);
    const base = barTop - 6;
    const cx = cw / 2;
    const fLo = 40, fHi = 9000;
    let moving = false;
    for (let k = 0; k < half; k++) {
      let target = 0;
      if (buf) {
        const f0 = fLo * Math.pow(fHi / fLo, k / half), f1 = fLo * Math.pow(fHi / fLo, (k + 1) / half);
        const i0 = Math.max(1, Math.floor(f0 / binHz)), i1 = Math.max(i0, Math.min(buf.length - 1, Math.ceil(f1 / binHz)));
        let m = 0;
        for (let i = i0; i <= i1; i++) m = Math.max(m, buf[i]);
        const v = m / 255;
        specFloor[k] += (v - specFloor[k]) * (v < specFloor[k] ? 0.25 : 0.006) * dt;
        specTop[k] = Math.max(v, specTop[k] * Math.pow(0.996, dt), specFloor[k] + 0.12);
        target = Math.max(0, (v - specFloor[k]) / (specTop[k] - specFloor[k]));
        // Zur Mitte (Bass) hin hoeher, nach aussen sanft auslaufend.
        target = Math.min(1, Math.pow(target, 1.4) * (1 - (k / half) * 0.45));
      }
      spec[k] += (target - spec[k]) * Math.min(1, (target > spec[k] ? 0.55 : 0.14) * dt);
      if (spec[k] >= peaks[k]) { peaks[k] = spec[k]; peakVel[k] = 0; }
      else { peakVel[k] += 0.0016 * dt; peaks[k] = Math.max(0, peaks[k] - peakVel[k] * dt); }
      if (spec[k] > 0.005 || peaks[k] > 0.005) moving = true;
    }
    if (!moving) return false;
    const grad = ctx.createLinearGradient(0, base, 0, base - maxH);
    grad.addColorStop(0, colors[0]);
    grad.addColorStop(0.55, colors[1]);
    grad.addColorStop(1, colors[2]);
    for (const side of [-1, 1]) {
      for (let k = 0; k < half; k++) {
        const h = Math.max(2, spec[k] * maxH * (0.55 + s * 0.6));
        const x = side < 0 ? cx - (k + 1) * step + gap / 2 : cx + k * step + gap / 2;
        // weicher Schein (breiter, blass) und darauf der Balken selbst
        ctx.globalAlpha = 0.16 * s;
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.roundRect(x - 3, base - h - 3, barW + 6, h + 6, 5); ctx.fill();
        ctx.globalAlpha = Math.min(1, 0.45 + s * 0.6);
        ctx.beginPath(); ctx.roundRect(x, base - h, barW, h, barW / 2); ctx.fill();
        // fallende Spitze
        const py = base - peaks[k] * maxH * (0.55 + s * 0.6) - 6;
        ctx.globalAlpha = Math.min(0.7, 0.2 + s * 0.4) * Math.min(1, peaks[k] * 3) * (1 - k / half * 0.6);
        ctx.fillStyle = colors[2];
        ctx.beginPath(); ctx.roundRect(x, py, barW, 2.5, 1.25); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    return true;
  }

  // Funken: steigen bei Schlaegen von der Leiste auf.
  const sparks = [];
  const MAX_SPARKS = 90;
  function spawnSparks(n, power) {
    for (let i = 0; i < n && sparks.length < MAX_SPARKS; i++) {
      sparks.push({
        // aus der Mitte der Leiste, nicht ueber die ganze Breite
        x: cw / 2 + (Math.random() - 0.5) * Math.min(cw * 0.7, 900) * (0.4 + Math.random() * 0.6),
        y: barTop - 2,
        vx: (Math.random() - 0.5) * 0.8,
        vy: -(1.4 + Math.random() * 2.6) * (0.7 + power * 0.6),
        life: 0,
        max: 45 + Math.random() * 55,
        r: 1 + Math.random() * 1.8,
        c: (Math.random() * 3) | 0,
        sway: Math.random() * Math.PI * 2,
      });
    }
  }
  function drawSparks(dt) {
    const s = cfg.strength / 100;
    ctx.globalCompositeOperation = "lighter";
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.life += dt;
      if (p.life >= p.max || p.y < -20) { sparks.splice(i, 1); continue; }
      p.sway += 0.05 * dt;
      p.x += (p.vx + Math.sin(p.sway) * 0.35) * dt;
      p.y += p.vy * dt;
      p.vy *= Math.pow(0.992, dt);
      const a = (1 - p.life / p.max) * Math.min(1, p.life / 6) * (0.4 + s * 0.6);
      ctx.fillStyle = colors[p.c];
      ctx.globalAlpha = a * 0.16;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = a;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    return sparks.length > 0;
  }

  let fxDirty = false;
  // Gibt zurueck, ob noch etwas zu sehen ist (fuer das Ausklingen in der Pause).
  function drawFx(buf, dt, strike, binHz) {
    const wantSpec = has("spectrum"), wantSparks = has("sparks");
    if (!wantSpec && !wantSparks) {
      if (fxDirty) { ctx.clearRect(0, 0, canvas.width, canvas.height); fxDirty = false; }
      return false;
    }
    if (!canvas.width) measureFx();
    if (performance.now() - colorsAt > 1000) {
      // Einmal pro Sekunde: Cover-Farben wechseln mit dem Titel, und die
      // Leiste kann aufgetaucht sein oder ihre Form gewechselt haben.
      readColors();
      measureBase();
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    let alive = false;
    if (wantSparks) {
      if (buf && !reduced.matches) {
        if (strike > 0.45) spawnSparks(Math.round(3 + strike * 7), strike);
        if (Math.random() < level * 0.15 * dt) spawnSparks(1, level);
      }
      alive = drawSparks(dt) || alive;
    }
    if (wantSpec) alive = drawSpectrum(buf, dt, binHz || 46.875) || alive;
    fxDirty = alive;
    return alive;
  }
  // Pause: Balken sinken, Funken verglimmen - dann ist der Canvas leer.
  let settleRaf = 0, settleT = 0;
  function fxSettle() {
    cancelAnimationFrame(settleRaf);
    if (!fxDirty) return;
    settleT = 0;
    const step = (now) => {
      const dt = settleT ? Math.min(4, (now - settleT) / 16.667) : 1;
      settleT = now;
      if (!el.classList.contains("idle")) return; // Musik laeuft wieder
      if (drawFx(null, dt, 0)) settleRaf = requestAnimationFrame(step);
      else { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); fxDirty = false; }
    };
    settleRaf = requestAnimationFrame(step);
  }

  /* ---------- Songtext leuchtet mit ----------
     Nur die gerade gesungene Zeile: Glanz in der Lichtfarbe, staerker mit
     der Musik, beim Schlag kurz groesser. Variablen direkt auf dieser einen
     Zeile, damit nicht der ganze Songtext pro Bild neu berechnet wird. */
  let lyricLine = null;
  function lyricColor() {
    if (cfg.color === "rainbow") return `hsl(${Math.round(((hue % 360) + 360) % 360) + 330} 95% 66%)`;
    if (cfg.color === "cover") return "rgb(var(--dyn-c1, 120, 140, 255))";
    return "var(--sp-green)";
  }
  function lyricsFrame() {
    const on = cfg.lyrics && (stage ? stage.light && stage.lyrics : cfg.on);
    const selector = stage ? "#stageVerse .current"
      : "#lyricsOverlay:not(.hidden) .lyrics-line.active, #npFull:not(.hidden) .lyrics-line.active";
    const line = on ? document.querySelector(selector) : null;
    if (line !== lyricLine) {
      if (lyricLine) lyricLine.classList.remove("ml-lyric");
      lyricLine = line;
      if (line) line.classList.add("ml-lyric");
    }
    if (!line) return;
    line.style.setProperty("--ml-l", q(level));
    line.style.setProperty("--ml-lh", q(hit));
    line.style.setProperty("--ml-lc", lyricColor());
  }
  function lyricsOff() {
    if (lyricLine) {
      lyricLine.classList.remove("ml-lyric");
      lyricLine = null;
    }
  }

  /* ---------- Pro Bild (von player.js, solange Musik laeuft) ---------- */
  function frame(buf, beat) {
    if (!enabled()) return;
    const now = performance.now();
    const dt = lastT ? Math.min(4, (now - lastT) / 16.667) : 1;
    lastT = now;
    if (el.classList.contains("idle")) {
      el.classList.remove("idle");
      strengthVar();
    }

    const sampleRate = typeof audioCtx !== "undefined" && audioCtx ? audioCtx.sampleRate : 48000;
    const binHz = sampleRate / (buf.length * 2);
    readBand(bands.bass, buf, binHz, dt);
    readBand(bands.mid, buf, binHz, dt);
    readBand(bands.high, buf, binHz, dt);

    let target, strike = 0;
    if (cfg.source === "voice") {
      const onset = readBand(bands.voice, buf, binHz, dt) * tonality;
      readPitch(buf, binHz, dt);
      readTonality(buf, binHz, dt);
      const v = bands.voice.out * tonality;
      target = Math.min(1, (v * v * 0.85 + v * 0.15) * 1.35);
      strike = onset * 0.75;
    } else {
      target = beat.level;
      if (beat.hit) strike = beat.hitLevel;
    }
    if (reduced.matches) {
      // Weniger Bewegung: kein Aufblitzen, nur ein langsames Mitatmen.
      strike = 0;
      level += (target * 0.6 - level) * 0.03 * dt;
    } else {
      level += (target - level) * (target > level ? 0.45 : 0.09) * dt;
    }
    if (strike > hit) hit = strike;
    else hit *= Math.pow(0.86, dt);

    if (cfg.color === "rainbow") {
      if (cfg.source === "voice") hue = pitchHue + now * 0.004;
      else hue += (0.1 + 32 * strike) * dt;
      setVar("--ml-h", String(Math.round(((hue % 360) + 360) % 360)));
    }
    setVar("--ml", q(level));
    setVar("--ml-hit", q(hit));
    if (has("field")) {
      // Bei "Gesang" fuehrt die Stimme das mittlere Feld, bei "Takt" der Beat das Bass-Feld.
      const calm = reduced.matches ? 0.5 : 1;
      setVar("--ml-b", q(Math.max(bands.bass.out * calm, cfg.source === "beat" ? level : 0)));
      setVar("--ml-m", q(Math.max(bands.mid.out * calm, cfg.source === "voice" ? level : 0)));
      setVar("--ml-t", q(bands.high.out * calm));
    }
    drawMouse(dt, strike);
    drawFx(buf, dt, strike, binHz);
    lyricsFrame();
  }

  /* Pause/Ende: Licht weich ausblenden (CSS-Uebergang an .idle). */
  function idle() {
    if (el.classList.contains("idle")) return;
    el.classList.add("idle");
    level = 0;
    hit = 0;
    lastT = 0;
    for (const k of ["--ml", "--ml-hit", "--ml-b", "--ml-m", "--ml-t"]) setVar(k, "0");
    strengthVar();
    lyricsOff();
    fxSettle();
  }

  /* Vorschau: beim Umstellen ohne laufende Musik zwei Takte zeigen, damit
     man sieht, was man gewaehlt hat. Erfundenes Spektrum: Bass auf jedem
     Schlag, Mitten wie eine Melodie, Hoehen als Hi-Hat dazwischen. */
  let demoRaf = 0;
  const demoBuf = new Uint8Array(512);
  function demo() {
    if (!enabled() || reduced.matches) return;
    if (typeof audioEl !== "undefined" && audioEl && !audioEl.paused) return;
    if (window.ResonPartyGuest && window.ResonPartyGuest.playing) return;
    cancelAnimationFrame(demoRaf);
    const t0 = performance.now();
    let nextBeat = 0;
    const step = (now) => {
      if (!audioEl.paused || window.ResonPartyGuest?.playing) return;
      const t = now - t0;
      if (t > 2300) { idle(); return; }
      const isHit = t >= nextBeat;
      if (isHit) nextBeat += 500; // 120 BPM
      const kick = Math.max(0, 1 - (t % 500) / 220);
      const hat = Math.max(0, 1 - ((t + 250) % 500) / 120);
      const melody = 0.5 + 0.5 * Math.sin(t / 260);
      for (let i = 0; i < demoBuf.length; i++) {
        const v = i < 4 ? 40 + kick * 200 : i < 45 ? 40 + melody * 150 * (1 - i / 60) : i < 200 ? 20 + hat * 150 : 0;
        demoBuf[i] = Math.min(255, Math.round(v));
      }
      frame(demoBuf, { level: 0.25 + kick * 0.65, hit: isHit, hitLevel: 0.9 });
      demoRaf = requestAnimationFrame(step);
    };
    demoRaf = requestAnimationFrame(step);
  }

  /* ---------- Anwenden ---------- */
  function apply() {
    el.classList.toggle("on", enabled());
    COLORS.forEach((c) => el.classList.toggle(`mode-${c}`, cfg.color === c));
    PLACES.forEach((p) => el.classList.toggle(`show-${p}`, has(p)));
    el.classList.toggle("show-fx", fxOn());
    if (!fxOn()) { canvas.width = 0; canvas.height = 0; fxDirty = false; sparks.length = 0; }
    strengthVar();
    readColors();
    if (stage || !cfg.on || !cfg.lyrics) lyricsOff();
    if (!enabled()) idle();
    // Cover-Farben werden in player.js nur bei eingeschaltetem Dynamic Glow
    // ermittelt - fuer das Licht hier jetzt nachholen.
    if (enabled() && cfg.color === "cover" && typeof updateAmbientGlow === "function" && typeof lastCoverSrc !== "undefined") {
      updateAmbientGlow(lastCoverSrc);
    }
    // Laeuft schon Musik, die Schleife (falls sie stand) anwerfen.
    if (enabled() && typeof startSmoothProgress === "function") startSmoothProgress();
  }
  hasMouse.addEventListener("change", () => { apply(); render(); });

  /* ---------- Einstellungen ---------- */
  const toggle = document.getElementById("musicLightToggle");
  const placesBox = document.getElementById("musicLightPlaces");
  const colorSw = document.getElementById("musicLightColor");
  const sourceSw = document.getElementById("musicLightSource");
  const strength = document.getElementById("musicLightStrength");
  const strengthOut = document.getElementById("musicLightStrengthReadout");
  const lyricsToggle = document.getElementById("musicLightLyrics");

  function render() {
    if (toggle) {
      toggle.classList.toggle("active", cfg.on);
      toggle.setAttribute("aria-checked", String(cfg.on));
    }
    if (placesBox) {
      placesBox.dataset.color = cfg.color;
      placesBox.querySelectorAll("[data-ml-place]").forEach((b) => {
        b.setAttribute("aria-pressed", String(cfg.places.includes(b.dataset.mlPlace)));
      });
    }
    const mark = (sw, attr, val) => sw && sw.querySelectorAll(`[${attr}]`).forEach((b) => {
      const on = b.getAttribute(attr) === val;
      b.classList.toggle("active", on);
      b.setAttribute("aria-checked", String(on));
    });
    mark(colorSw, "data-ml-color", cfg.color);
    mark(sourceSw, "data-ml-source", cfg.source);
    if (lyricsToggle) {
      lyricsToggle.classList.toggle("active", cfg.lyrics);
      lyricsToggle.setAttribute("aria-checked", String(cfg.lyrics));
    }
    if (strength) strength.value = String(cfg.strength);
    if (strengthOut) strengthOut.textContent = `${cfg.strength}%`;
  }

  function change(fn) {
    fn();
    save();
    apply();
    render();
    demo();
  }
  if (toggle) toggle.addEventListener("click", () => change(() => { cfg.on = !cfg.on; }));
  if (placesBox) placesBox.addEventListener("click", (e) => {
    const b = e.target.closest("[data-ml-place]");
    if (!b) return;
    const p = b.dataset.mlPlace;
    const visible = cfg.places.filter((x) => has(x));
    if (visible.length === 1 && visible[0] === p) {
      // Der letzte Bereich bleibt an - sonst leuchtet nichts. Kurz wackeln.
      if (!reduced.matches) b.animate(
        [{ transform: "translateX(0)" }, { transform: "translateX(-4px)" }, { transform: "translateX(4px)" }, { transform: "translateX(0)" }],
        { duration: 280, easing: "ease-in-out" }
      );
      return;
    }
    change(() => {
      cfg.places = cfg.places.includes(p) ? cfg.places.filter((x) => x !== p) : PLACES.filter((x) => x === p || cfg.places.includes(x));
    });
  });
  if (lyricsToggle) lyricsToggle.addEventListener("click", () => change(() => { cfg.lyrics = !cfg.lyrics; if (!cfg.lyrics) lyricsOff(); }));
  if (colorSw) colorSw.addEventListener("click", (e) => {
    const b = e.target.closest("[data-ml-color]");
    if (b) change(() => { cfg.color = b.dataset.mlColor; });
  });
  if (sourceSw) sourceSw.addEventListener("click", (e) => {
    const b = e.target.closest("[data-ml-source]");
    if (b) change(() => { cfg.source = b.dataset.mlSource; });
  });
  if (strength) {
    strength.addEventListener("input", () => {
      cfg.strength = Number(strength.value);
      save();
      strengthVar();
      render();
    });
    strength.addEventListener("change", demo);
  }

  if (typeof audioEl !== "undefined" && audioEl) ["pause", "ended", "emptied"].forEach((ev) => audioEl.addEventListener(ev, idle));
  document.addEventListener("visibilitychange", () => { if (document.hidden) idle(); });

  apply();
  render();

  window.ResonMusicLight = {
    get on() { return enabled(); },
    get wantsCover() { return enabled() && cfg.color === "cover"; },
    get settings() { return { ...cfg, places: [...cfg.places] }; },
    options: { places: PLACES, color: COLORS, source: SOURCES },
    setSettings(next) { change(() => Object.assign(cfg, next)); },
    setStage(container, options) {
      cancelAnimationFrame(demoRaf);
      stage = options;
      (container || document.body).appendChild(el);
      apply();
      if (fxOn()) measureFx();
      if (!stage && audioEl.paused && !window.ResonPartyGuest?.playing) idle();
    },
    demo,
    frame,
    idle,
  };
})();
