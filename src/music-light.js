/* ===== Musiklicht =====
   Die App leuchtet mit der Musik. Einstellungen > Darstellung > Musiklicht.

   Gestaltung: Licht wie in einem Raum, nicht wie ein Effekt. Eine Farb-
   familie, feste Lichtquellen, alles atmet weich mit der Musik.

   Wo es leuchtet (frei kombinierbar, Schluessel bleiben fuer Look-Codes):
   - field "Raumlicht": Licht steigt hinter der Leiste auf (Bass), schwaches
     Gegenlicht von oben (Mitten), feiner Dunst (Hoehen).
   - sky "Himmel": ruhiges Polarlicht am oberen Rand.
   - edges "Raender": Licht faellt von links, rechts und unten ein.
   - mouse "Maus" (nur mit Maus): weiches Licht am Zeiger, feiner Ring im Takt.
   - frame "Rahmen": feine Lichtkante am Fensterrand, unten am hellsten.
   - spectrum "Spektrum": eine weiche Klangwelle ueber der Player-Leiste.
   - sparks "Glimmer": wenige kleine Lichtpunkte steigen langsam auf.
   Dazu optional: die aktuelle Songtext-Zeile leuchtet in der Lichtfarbe mit.

   Farbe: Akzent, Cover oder Farbwandel (Schluessel "rainbow": eine Farbe,
   die langsam durch den Farbkreis wandert; bei "Gesang" folgt sie der
   Tonhoehe). Reagiert auf: Takt oder Gesang.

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
  // Nur am Ende erweitern: Look-Codes (looks.js) speichern die Bereiche als Bits.
  const PLACES = ["field", "sky", "edges", "frame", "spectrum", "sparks", "mouse", "glow", "pulse", "cover", "accent"];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const hasMouse = matchMedia("(hover: hover) and (pointer: fine)");

  const cfg = (() => {
    const d = { on: false, places: ["glow", "accent", "cover", "spectrum"], color: "cover", source: "beat", strength: 70, lyrics: true };
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || "{}");
      if (typeof s.on === "boolean") d.on = s.on;
      if (Array.isArray(s.places)) {
        // Leer ist erlaubt: dann leuchtet eben nichts (ausser evtl. dem Songtext).
        d.places = s.places.filter((x) => PLACES.includes(x));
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
  const has = (p) => {
    if (stage) {
      if (p === "spectrum") return stage.spectrum;
      if (!stage.light) return false;
      if (p === "field" || p === "sky") return true;
      if (!cfg.on) return false;
    }
    return cfg.places.includes(p) && (p !== "mouse" || hasMouse.matches);
  };
  const anyPlace = () => PLACES.some(has);
  const enabled = () => stage ? stage.light || stage.spectrum : cfg.on && (anyPlace() || cfg.lyrics);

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
    '<div class="ml-mouse"><i class="ml-ring"></i><i class="ml-ring"></i><i class="ml-ring"></i><i class="ml-ring"></i><i class="ml-halo"></i></div>' +
    '<div class="ml-pulse"><i></i></div>' +
    '<div class="ml-panels"><i class="ml-panel" data-for="sidebar"></i><i class="ml-panel" data-for="main"></i><i class="ml-panel" data-for="bar"></i><i class="ml-cover-halo"></i></div>';
  document.body.appendChild(el);
  const halo = el.querySelector(".ml-halo");
  const rings = [...el.querySelectorAll(".ml-ring")];

  // Nur schreiben, wenn sich der Wert sichtbar aendert.
  const written = {};
  const studio = document.getElementById("musicLightStudio");
  let studioShown = false; // Einstellungen offen: Vorschau und Kacheln leuchten mit
  function setVar(name, value) {
    if (written[name] === value) return;
    written[name] = value;
    el.style.setProperty(name, value);
    if (studioShown) studio.style.setProperty(name, value);
  }
  const q = (v) => (Math.round(v * 50) / 50).toFixed(2);
  // Staerke als Multiplikator aller Ebenen. In der Pause 0: dann blendet
  // wirklich alles aus, auch das Grundleuchten und die Maus.
  const strengthVar = () => setVar("--ml-s", el.classList.contains("idle") ? "0" : (cfg.strength / 100).toFixed(2));

  /* ---------- Zustand ---------- */
  let level = 0;      // weicher Gesamtpegel 0..1
  let hit = 0;        // Schlag-Blitz 0..1, klingt schnell ab
  let hue = 0;        // Farbwandel: Farbdrehung in Grad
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
    const s = 0.85 + level * 0.25 + hit * 0.12;
    halo.style.transform = `translate3d(${haloX.toFixed(1)}px, ${haloY.toFixed(1)}px, 0) translate(-50%, -50%) scale(${s.toFixed(3)})`;
    setVar("--ml-mouse", mouseInside ? "1" : "0");
    // Lichtring bei einem deutlichen Schlag
    const now = performance.now();
    if (strike > 0.7 && mouseInside && !reduced.matches && now - lastRingAt > 420) {
      lastRingAt = now;
      const ring = rings[ringNext++ % rings.length];
      const pos = `translate3d(${haloX.toFixed(1)}px, ${haloY.toFixed(1)}px, 0) translate(-50%, -50%)`;
      const peak = Math.min(0.5, 0.2 + strike * 0.3) * (cfg.strength / 100);
      ring.animate(
        [
          { transform: `${pos} scale(0.3)`, opacity: peak },
          { transform: `${pos} scale(${(1 + strike * 0.4).toFixed(2)})`, opacity: 0 },
        ],
        { duration: 900, easing: "cubic-bezier(0.16, 1, 0.3, 1)" }
      );
    }
  }

  /* ---------- Spektrum + Glimmer (ein Canvas) ----------
     Ein Canvas nur so gross wie der Streifen ueber der Leiste (fensterweit
     kostete er rund 300 MB Grafikspeicher), gezeichnet nur, solange einer der
     beiden Bereiche an ist. Farben kommen aus denselben CSS-Variablen wie
     der Rest (ueber kleine Mess-Elemente, damit color-mix/var() aufgeloest
     sind); den Farbwandel dreht der hue-rotate-Filter der Ebene mit. */
  const canvas = el.querySelector(".ml-canvas");
  const ctx = canvas.getContext("2d");
  const probes = [...el.querySelectorAll(".ml-probe")];
  let colors = ["#ff3d8b", "#8a5cff", "#1fd2ff"];
  let colorsAt = 0;
  function readColors() {
    colors = probes.map((p) => getComputedStyle(p).color);
    colorsAt = performance.now();
  }
  // Glimmer steigt hoechstens ~260px auf, die Welle ist hoechstens 820px breit.
  const FX_W = 920, FX_H = 290;
  let cw = 0, ch = 0, dpr = 1, barTop = 0, fxX = 0, fxY = 0;
  const anchorEl = document.querySelector(".player-bar-anchor");
  function measureBase() {
    const r = !stage && anchorEl?.getBoundingClientRect();
    barTop = r && r.height ? r.top : ch;
    fxX = Math.max(0, Math.round((cw - FX_W) / 2));
    fxY = Math.max(0, Math.round(barTop - FX_H));
    canvas.style.transform = `translate(${fxX}px, ${fxY}px)`;
  }
  function measureFx() {
    dpr = Math.min(1.5, window.devicePixelRatio || 1);
    cw = innerWidth;
    ch = innerHeight;
    const w = Math.min(cw, FX_W), h = Math.min(ch, FX_H);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    measureBase();
  }
  // Der Canvas belegt erst Speicher, wenn Spektrum oder Glimmer an sind.
  const fxOn = () => has("spectrum") || has("sparks");
  window.addEventListener("resize", () => { if (fxOn()) measureFx(); });
  if (anchorEl) new ResizeObserver(() => { if (fxOn()) measureFx(); }).observe(anchorEl);

  /* Spektrum: eine weiche, gespiegelte Klangwelle ueber der Leiste. Mitte =
     Bass, nach aussen bis in die Hoehen (logarithmisch). Pro Punkt eigener
     Boden/Spitzenwert: ein Dauerton steht nicht als Wand da. */
  const SPEC_N = 48;
  const spec = new Float32Array(SPEC_N);
  const specFloor = new Float32Array(SPEC_N);
  const specTop = new Float32Array(SPEC_N).fill(0.3);
  // Zu den Enden hin weich auf null, damit die Welle sanft in die Leiste laeuft.
  const specWin = Float32Array.from({ length: SPEC_N }, (_, k) => Math.pow(Math.sin(Math.PI * 0.5 * (1 - k / (SPEC_N - 1))), 0.6));
  const specPts = new Float32Array(SPEC_N * 4);
  function drawSpectrum(buf, dt, binHz) {
    const s = cfg.strength / 100;
    const fLo = 40, fHi = 9000;
    let moving = false;
    for (let k = 0; k < SPEC_N; k++) {
      let target = 0;
      if (buf) {
        const f0 = fLo * Math.pow(fHi / fLo, k / SPEC_N), f1 = fLo * Math.pow(fHi / fLo, (k + 1) / SPEC_N);
        const i0 = Math.max(1, Math.floor(f0 / binHz)), i1 = Math.max(i0, Math.min(buf.length - 1, Math.ceil(f1 / binHz)));
        let m = 0;
        for (let i = i0; i <= i1; i++) m = Math.max(m, buf[i]);
        const v = m / 255;
        specFloor[k] += (v - specFloor[k]) * Math.min(1, (v < specFloor[k] ? 0.25 : 0.006) * dt);
        specTop[k] = Math.max(v, specTop[k] * Math.pow(0.996, dt), specFloor[k] + 0.12);
        target = Math.min(1, Math.pow(Math.max(0, (v - specFloor[k]) / (specTop[k] - specFloor[k])), 1.3));
      }
      spec[k] += (target - spec[k]) * Math.min(1, (target > spec[k] ? 0.5 : 0.12) * dt);
      if (spec[k] > 0.004) moving = true;
    }
    if (!moving) return false;
    const cx = cw / 2;
    const half = Math.min(cw * 0.62, 820) / 2;
    const base = barTop - 2;
    const maxH = Math.min(96, ch * 0.13) * (0.6 + s * 0.5);
    // Punkte von links aussen ueber die Mitte nach rechts aussen
    const n = SPEC_N * 2;
    for (let j = 0; j < n; j++) {
      const k = j < SPEC_N ? SPEC_N - 1 - j : j - SPEC_N;
      const side = j < SPEC_N ? -1 : 1;
      specPts[j * 2] = cx + side * (k + 0.5) / SPEC_N * half;
      specPts[j * 2 + 1] = base - spec[k] * specWin[k] * maxH;
    }
    const curve = () => {
      ctx.moveTo(cx - half, base);
      for (let j = 0; j < n - 1; j++) {
        const x = specPts[j * 2], y = specPts[j * 2 + 1];
        ctx.quadraticCurveTo(x, y, (x + specPts[j * 2 + 2]) / 2, (y + specPts[j * 2 + 3]) / 2);
      }
      ctx.quadraticCurveTo(specPts[n * 2 - 2], specPts[n * 2 - 1], cx + half, base);
    };
    // Flaeche: Licht, das nach oben ausduennt
    const grad = ctx.createLinearGradient(0, base, 0, base - maxH);
    grad.addColorStop(0, colors[0]);
    grad.addColorStop(1, "transparent");
    ctx.beginPath(); curve(); ctx.closePath();
    ctx.globalAlpha = 0.12 + s * 0.42;
    ctx.fillStyle = grad;
    ctx.fill();
    // Oberkante: weicher Schein, darauf eine feine Linie
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    ctx.strokeStyle = colors[1];
    ctx.beginPath(); curve();
    ctx.globalAlpha = 0.12 * s; ctx.lineWidth = 6; ctx.stroke();
    ctx.globalAlpha = 0.55 + s * 0.35; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.globalAlpha = 1;
    return true;
  }

  // Glimmer: wenige kleine Lichtpunkte steigen langsam von der Leiste auf.
  const sparks = [];
  const MAX_SPARKS = 36;
  function spawnSparks(n, power) {
    for (let i = 0; i < n && sparks.length < MAX_SPARKS; i++) {
      sparks.push({
        x: cw / 2 + (Math.random() - 0.5) * Math.min(cw * 0.6, 760),
        y: barTop - 4,
        vx: (Math.random() - 0.5) * 0.25,
        vy: -(0.35 + Math.random() * 0.55) * (0.8 + power * 0.4),
        life: 0,
        max: 140 + Math.random() * 100,
        r: 0.8 + Math.random() * 1.2,
        sway: Math.random() * Math.PI * 2,
      });
    }
  }
  function drawSparks(dt) {
    const s = cfg.strength / 100;
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = colors[1];
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.life += dt;
      if (p.life >= p.max || p.y < -20) { sparks.splice(i, 1); continue; }
      p.sway += 0.02 * dt;
      p.x += (p.vx + Math.sin(p.sway) * 0.25) * dt;
      p.y += p.vy * dt;
      const fadeOut = Math.min(1, (p.max - p.life) / (p.max * 0.4));
      const a = Math.min(1, p.life / 20) * fadeOut * (0.35 + s * 0.5);
      ctx.globalAlpha = a * 0.12;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 4, 0, Math.PI * 2); ctx.fill();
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
    ctx.setTransform(dpr, 0, 0, dpr, -fxX * dpr, -fxY * dpr);
    ctx.clearRect(fxX, fxY, cw, ch);
    let alive = false;
    if (wantSparks) {
      if (buf && !reduced.matches) {
        if (strike > 0.6) spawnSparks(1 + Math.round(strike * 2), strike);
        if (Math.random() < level * 0.05 * dt) spawnSparks(1, level);
      }
      alive = drawSparks(dt) || alive;
    }
    if (wantSpec) alive = drawSpectrum(buf, dt, binHz || 46.875) || alive;
    fxDirty = alive;
    return alive;
  }
  // Pause: Welle sinkt, Glimmer verlischt - dann ist der Canvas leer.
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
  let lyricLine = null, lyricStand = "";
  function lyricColor() {
    if (cfg.color === "rainbow") return `hsl(${Math.round(((hue % 360) + 360) % 360) + 348} 90% 68%)`;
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
    // Grobe Stufen: jede Aenderung zeichnet den Schein um die Zeile neu.
    const stand = `${(Math.round(level * 8) / 8).toFixed(3)}|${(Math.round(hit * 4) / 4).toFixed(2)}|${lyricColor()}`;
    if (stand === lyricStand && line.style.getPropertyValue("--ml-l")) return;
    lyricStand = stand;
    const [l, lh, lc] = stand.split("|");
    line.style.setProperty("--ml-l", l);
    line.style.setProperty("--ml-lh", lh);
    line.style.setProperty("--ml-lc", lc);
  }
  function lyricsOff() {
    if (lyricLine) {
      lyricLine.classList.remove("ml-lyric");
      lyricLine = null;
    }
  }

  /* ---------- Die App selbst leuchtet: Flaechen, Cover, Akzent ----------
     Flaechen und Lichthof sind eigene Elemente in dieser Ebene, ueber die
     echten Flaechen gelegt (deren Lage wird gemessen) - so faesst das Licht
     kein fremdes CSS an. Cover und Akzent bekommen pro Bild nur eine
     Variable bzw. "scale" direkt am Element. */
  const panelDivs = [...el.querySelectorAll(".ml-panel")];
  const coverHalo = el.querySelector(".ml-cover-halo");
  const PANEL_SEL = { sidebar: ".sidebar", main: ".main-content", bar: ".player-bar-anchor > .player-bar" };
  const visibleEl = (sel) => [...document.querySelectorAll(sel)].find((x) => {
    const r = x.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  });
  // Was liegt in der Mitte einer Flaeche obenauf, wenn nicht sie selbst?
  function coveredBy(t) {
    const r = t.getBoundingClientRect();
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return top && !t.contains(top) ? top : null;
  }
  let laidOutAt = 0, coverNow = null;
  function layoutPanels() {
    laidOutAt = performance.now();
    const glow = has("glow") && !stage;
    for (const d of panelDivs) {
      let t = glow && visibleEl(PANEL_SEL[d.dataset.for]);
      const over = t && coveredBy(t);
      if (over) {
        // Songtext oder Dialog davor: dann leuchtet dessen Rand statt der
        // verdeckten Flaechen - sonst liefen die Kanten quer durch den Text.
        const box = d.dataset.for === "main" && over.closest(".lyrics-overlay, .modal-overlay");
        t = box && box.matches(".modal-overlay") ? box.firstElementChild : box;
      }
      if (!t) { d.style.display = "none"; continue; }
      const r = t.getBoundingClientRect();
      d.style.cssText = `display:block;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${getComputedStyle(t).borderRadius}`;
    }
    coverNow = (has("cover") && !stage && (visibleEl("#partyGuestBar:not(.hidden) #pgCover") || visibleEl("#pbCover"))) || null;
    const c = coverNow && !coveredBy(coverNow) ? coverNow : null;
    if (c) {
      const r = c.getBoundingClientRect();
      const size = Math.max(r.width, r.height) * 3.2;
      coverHalo.style.cssText = `display:block;left:${r.left + r.width / 2 - size / 2}px;top:${r.top + r.height / 2 - size / 2}px;width:${size}px;height:${size}px`;
    } else coverHalo.style.display = "none";
  }
  window.addEventListener("resize", () => { if (has("glow") || has("cover")) layoutPanels(); });

  let pulsedCover = null;
  function coverFrame() {
    const c = has("cover") && !stage && !reduced.matches ? coverNow : null;
    if (pulsedCover && pulsedCover !== c) pulsedCover.style.scale = "";
    pulsedCover = c;
    if (c) c.style.scale = (1 + hit * 0.045 + level * 0.02).toFixed(3);
  }
  const ACCENT_SEL = ["#pbPlay", ".player-bar:not(.party-guest-bar) .pb-progress-bar", ".nav-item.active", "#pgSync.is-live", ".pg-progress-fill"];
  let accentEls = [], accentAt = 0, accentColor = "";
  function accentFrame() {
    const on = has("accent") && !stage;
    const now = performance.now();
    if (!on) { if (accentEls.length) accentOff(); return; }
    if (now - accentAt > 1500) {
      // Knoepfe kommen und gehen (Ansicht, Party) - regelmaessig neu suchen.
      accentAt = now;
      const next = ACCENT_SEL.flatMap((s) => [...document.querySelectorAll(s)]);
      accentEls.filter((x) => !next.includes(x)).forEach((x) => { x.classList.remove("ml-accent"); x.style.removeProperty("--mla"); });
      next.forEach((x) => x.classList.add("ml-accent"));
      accentEls = next;
      accentColor = "";
    }
    const color = lyricColor();
    const v = q(Math.min(1, level * 0.7 + hit * 0.6));
    for (const x of accentEls) {
      x.style.setProperty("--mla", v);
      if (color !== accentColor) x.style.setProperty("--mlc", color);
    }
    accentColor = color;
  }
  function accentOff() {
    accentEls.forEach((x) => { x.classList.remove("ml-accent"); x.style.removeProperty("--mla"); x.style.removeProperty("--mlc"); });
    accentEls = [];
    accentAt = 0;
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
      // Langsam: ein Umlauf dauert etwa eine Minute, ein Schlag schiebt nur
      // ein kleines Stueck weiter. Kein Springen.
      if (cfg.source === "voice") hue += (pitchHue + now * 0.006 - hue) * 0.02 * dt;
      else hue += (0.1 + 2.5 * strike) * dt;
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
    if (has("sky")) setVar("--ml-d", Math.sin(now / 9000).toFixed(3));
    drawMouse(dt, strike);
    drawFx(buf, dt, strike, binHz);
    lyricsFrame();
    if ((has("glow") || has("cover")) && now - laidOutAt > 250) layoutPanels();
    coverFrame();
    accentFrame();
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
    if (pulsedCover) { pulsedCover.style.scale = ""; pulsedCover = null; }
    accentEls.forEach((x) => x.style.setProperty("--mla", "0"));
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
    layoutPanels();
    if (!enabled() || !has("accent") || stage) accentOff();
    if (!enabled() || !has("cover") || stage) { if (pulsedCover) pulsedCover.style.scale = ""; pulsedCover = null; }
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
  const preview = document.getElementById("musicLightPreview");
  const caption = document.getElementById("musicLightCaption");
  const tr = (s) => (window.t ? window.t(s) : s);

  /* Kleine Reson-App aus ein paar Kaesten. Die grosse Vorschau und jede Kachel
     benutzen dieselbe Szene, data-on sagt, welche Lichter an sind. */
  const SCENE = '<span class="mls-ui"><i class="mls-side"></i><i class="mls-main"><b></b><b></b><b></b><b></b></i><i class="mls-bar"><b class="mls-cover"></b><b class="mls-play"></b><b class="mls-line"></b></i></span>' +
    ["field", "sky", "edges", "frame", "pulse", "mouse"].map((x) => `<i class="mls-l mls-${x}"></i>`).join("") +
    '<svg class="mls-l mls-spectrum" viewBox="0 0 100 40" preserveAspectRatio="none"><path d="M0 40C18 40 24 30 31 25S40 15 44 12 48 4 50 4 53 8 56 12 62 20 69 25 82 40 100 40Z"/></svg>' +
    `<i class="mls-l mls-sparks">${"<b></b>".repeat(9)}</i>`;
  document.querySelectorAll(".ml-scene").forEach((x) => { x.innerHTML = SCENE; });
  const HELP = {
    glow: "Die Ränder von Seitenleiste, Inhalt und Player leuchten.", pulse: "Die ganze App hellt im Takt kurz auf.",
    cover: "Das Cover atmet und bekommt einen Lichthof.", accent: "Play-Knopf und Fortschritt glühen.",
    spectrum: "Eine Klangwelle steigt über der Player-Leiste auf.", field: "Licht steigt von unten auf, stärker beim Bass.",
    sky: "Ruhiges Polarlicht am oberen Rand.", frame: "Eine feine Lichtkante läuft um das Fenster.",
    edges: "Licht fällt von den Seiten herein.", sparks: "Kleine Funken steigen bei jedem Schlag auf.", mouse: "Ein weiches Licht folgt dem Mauszeiger.",
  };
  const MOODS = {
    soft: { places: ["glow", "accent"], strength: 45 },
    cinema: { places: ["field", "sky", "cover"], strength: 70 },
    concert: { places: ["field", "spectrum", "sparks", "glow", "cover", "accent"], strength: 100 },
    none: { places: [] },
  };
  const sameMood = (m) => m.places.length === cfg.places.length && m.places.every((x) => cfg.places.includes(x)) && (!m.strength || m.strength === cfg.strength);
  function setCaption(place) {
    if (!caption) return;
    const name = place && studio.querySelector(`[data-ml-place="${place}"] [data-i18n]`)?.textContent;
    caption.textContent = place ? `${name}: ${tr(HELP[place])}`
      : cfg.places.length ? tr(hasMouse.matches ? "So leuchtet deine App gerade. Fahr über eine Kachel, um mehr zu erfahren." : "So leuchtet deine App gerade.") : tr("Kein Bereich gewählt – die App leuchtet gerade nicht.");
  }

  /* Solange die Einstellungen offen sind: mit Musik kommen die Werte aus
     frame(), in der Pause aus einem ruhigen Ersatz-Takt. */
  let studioTimer = 0;
  function studioTick() {
    studioTimer = 0;
    studioShown = !!studio && studio.offsetParent !== null && !document.hidden;
    if (!studioShown) return;
    const live = enabled() && !el.classList.contains("idle");
    if (!live) {
      const now = performance.now(), beat = reduced.matches ? 0.4 : Math.pow(1 - (now % 600) / 600, 2);
      const v = { "--ml": 0.35 + beat * 0.4, "--ml-hit": beat * 0.7, "--ml-b": 0.3 + beat * 0.6, "--ml-m": 0.4, "--ml-t": 0.3, "--ml-d": Math.sin(now / 2600), "--ml-h": cfg.color === "rainbow" ? (now / 60) % 360 : 0 };
      for (const k in v) studio.style.setProperty(k, v[k].toFixed(2));
    } else for (const k in written) if (k !== "--ml-s" && k !== "--ml-mouse") studio.style.setProperty(k, written[k]);
    studio.style.setProperty("--ml-s", (cfg.strength / 100).toFixed(2));
    studioTimer = setTimeout(studioTick, live ? 500 : 1000 / fpsTarget());
  }
  if (studio) {
    new IntersectionObserver(() => { clearTimeout(studioTimer); studioTick(); }).observe(studio);
    studio.addEventListener("pointerover", (e) => setCaption(e.target.closest("[data-ml-place]")?.dataset.mlPlace));
    studio.addEventListener("pointerleave", () => setCaption(null));
    studio.addEventListener("focusin", (e) => setCaption(e.target.closest("[data-ml-place]")?.dataset.mlPlace));
    studio.addEventListener("click", (e) => {
      const b = e.target.closest("[data-ml-mood]");
      if (b) change(() => Object.assign(cfg, MOODS[b.dataset.mlMood], { places: PLACES.filter((x) => MOODS[b.dataset.mlMood].places.includes(x)) }));
    });
    document.addEventListener("i18n-changed", () => setCaption(null));
  }

  function render() {
    if (toggle) {
      toggle.classList.toggle("active", cfg.on);
      toggle.setAttribute("aria-checked", String(cfg.on));
    }
    if (studio) {
      studio.dataset.color = cfg.color;
      preview.dataset.on = cfg.places.filter((x) => x !== "mouse" || hasMouse.matches).join(" ");
      studio.querySelectorAll("[data-ml-mood]").forEach((b) => b.setAttribute("aria-pressed", String(sameMood(MOODS[b.dataset.mlMood]))));
      if (!studio.matches(":hover")) setCaption(null);
    }
    if (placesBox) {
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
    // Auch der letzte darf aus - dann leuchtet eben nichts (Hinweis darunter).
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
