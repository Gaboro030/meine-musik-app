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
  const PLACES = ["field", "sky", "edges", "mouse"];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const hasMouse = matchMedia("(hover: hover) and (pointer: fine)");

  const cfg = (() => {
    const d = { on: false, places: ["field", "mouse"], color: "rainbow", source: "beat", strength: 70 };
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
    } catch (_) { /* kaputter Eintrag: Standard */ }
    return d;
  })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (_) {} };
  const has = (p) => cfg.places.includes(p) && (p !== "mouse" || hasMouse.matches);

  /* ---------- Ebene ---------- */
  const el = document.createElement("div");
  el.className = "music-light idle";
  el.setAttribute("aria-hidden", "true");
  el.innerHTML =
    '<div class="ml-field"><i class="ml-f ml-f-wash"></i><i class="ml-f ml-f-bass"></i><i class="ml-f ml-f-mid"></i><i class="ml-f ml-f-high"></i></div>' +
    '<div class="ml-sky"><i class="ml-blob ml-b1"></i><i class="ml-blob ml-b2"></i><i class="ml-blob ml-b3"></i></div>' +
    '<div class="ml-edges"><i class="ml-edge ml-edge-l"></i><i class="ml-edge ml-edge-r"></i><i class="ml-edge ml-edge-b"></i></div>' +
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

  /* ---------- Pro Bild (von player.js, solange Musik laeuft) ---------- */
  function frame(buf, beat) {
    if (!cfg.on) return;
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
  }

  /* Vorschau: beim Umstellen ohne laufende Musik zwei Takte zeigen, damit
     man sieht, was man gewaehlt hat. Erfundenes Spektrum: Bass auf jedem
     Schlag, Mitten wie eine Melodie, Hoehen als Hi-Hat dazwischen. */
  let demoRaf = 0;
  const demoBuf = new Uint8Array(512);
  function demo() {
    if (!cfg.on || reduced.matches) return;
    if (typeof audioEl !== "undefined" && audioEl && !audioEl.paused) return;
    if (window.ResonPartyGuest && window.ResonPartyGuest.playing) return;
    cancelAnimationFrame(demoRaf);
    const t0 = performance.now();
    let nextBeat = 0;
    const step = (now) => {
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
    el.classList.toggle("on", cfg.on);
    COLORS.forEach((c) => el.classList.toggle(`mode-${c}`, cfg.color === c));
    PLACES.forEach((p) => el.classList.toggle(`show-${p}`, has(p)));
    strengthVar();
    if (!cfg.on) idle();
    // Cover-Farben werden in player.js nur bei eingeschaltetem Dynamic Glow
    // ermittelt - fuer das Licht hier jetzt nachholen.
    if (cfg.on && cfg.color === "cover" && typeof updateAmbientGlow === "function" && typeof lastCoverSrc !== "undefined") {
      updateAmbientGlow(lastCoverSrc);
    }
    // Laeuft schon Musik, die Schleife (falls sie stand) anwerfen.
    if (cfg.on && typeof startSmoothProgress === "function") startSmoothProgress();
  }
  hasMouse.addEventListener("change", () => { apply(); render(); });

  /* ---------- Einstellungen ---------- */
  const toggle = document.getElementById("musicLightToggle");
  const placesBox = document.getElementById("musicLightPlaces");
  const colorSw = document.getElementById("musicLightColor");
  const sourceSw = document.getElementById("musicLightSource");
  const strength = document.getElementById("musicLightStrength");
  const strengthOut = document.getElementById("musicLightStrengthReadout");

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
    get on() { return cfg.on; },
    get wantsCover() { return cfg.on && cfg.color === "cover"; },
    frame,
    idle,
  };
})();
