/* ===== Glas-Themes: "Liquid Glass Clear" und "Frosted Glass" =====
   Kein CSS-Weichzeichner. Hinter der ganzen App liegt ein WebGL-Bild: der
   Hintergrund (Cover des laufenden Songs + langsam wandernde Lichter in
   seinen Farben). Jede Glasflaeche der Oberflaeche (Seitenleiste, Inhalt,
   Player-Leiste, Tab-Leiste, Suchfeld) wird im Shader als echter
   Glaskoerper gerechnet:

   - Form: abgerundetes Rechteck (Signed-Distance-Field) mit gewoelbter
     Kante. Aus dem Kantenprofil entsteht pro Pixel eine Oberflaechen-
     Normale - wie bei einer Linse.
   - Lichtbrechung: der Sehstrahl wird mit refract() (Snellius, n = 1.45 -
     1.56) durch die Oberflaeche gelenkt; die Strecke durchs Glas verschiebt
     den Punkt, an dem der Hintergrund gesehen wird. An den Kanten biegt
     sich das Bild sichtbar, in der Mitte bleibt es ruhig.
   - Dispersion: Rot, Gruen und Blau haben je eigenen Brechungsindex ->
     feine Farbsaeume an den Kanten, wie bei echtem Glas.
   - Fresnel: flache Blickwinkel (Kanten) spiegeln mehr Licht.
   - Glanzlicht: eine Lichtquelle folgt der Maus bzw. am Handy der Neigung.
   - Frosted: die raue Oberflaeche streut das Licht - mehrere gestreute
     Strahlen pro Pixel, dazu mattere Mip-Stufen der Textur und ein Hauch
     Milchglas. Kein Blur-Filter, sondern Streuung im selben Strahlengang.
   - Schatten: jede Scheibe wirft einen weichen Schatten auf den Hintergrund.

   Die DOM-Flaechen selbst sind in diesen Themes durchsichtig; das Glas
   sieht man, weil das WebGL-Bild genau darunter rechnet (Positionen werden
   pro Bild aus dem Layout gelesen). Spart Strom: Fenster versteckt oder
   Vollbild-Ansicht offen -> es wird nichts gerechnet. */
(function () {
  "use strict";
  const root = document.documentElement;
  const MAXP = 24;
  const LS_STRENGTH = "glassStrength";
  const LS_MOTION = "glassMotion";

  let mode = null; // "clear" | "frost" | null
  let canvas = null, gl = null, prog = null, tex = null, U = {};
  let raf = 0, running = false;
  let tintColor = [0.05, 0.06, 0.09];
  let tintScale = 1;
  let blob = [[0.9, 0.55, 0.3], [0.3, 0.45, 0.95], [0.85, 0.3, 0.6]];
  let light = { x: 0.25, y: 0.1, tx: 0.25, ty: 0.1 };
  let lastRects = "";
  let lastDraw = 0;
  let strength = Number(localStorage.getItem(LS_STRENGTH)) || 1;
  let motion = localStorage.getItem(LS_MOTION) !== "0";

  /* Glasflaechen: Selektor, Kantenbreite (px), Toenung 0..1, Staerke */
  const PANELS = [
    // Wie bei Apple: nur die schwebende Navigationsebene ist Glas. Der
    // Inhalt (Listen, Kacheln, Knoepfe darin) liegt auf schlichtem Grund.
    { sel: ".sidebar", bevel: 18, tint: 0.0, lens: 1 },
    { sel: ".player-bar:not(.party-guest-bar)", bevel: 20, tint: 0.0, lens: 1.1 },
    { sel: ".mobile-tabbar", bevel: 16, tint: 0.0, lens: 1 },
    // Handy: Glaslinse unter dem aktiven Reiter (gleitet beim Wechsel),
    // runde Suchtaste neben der Tab-Pille und das Profilbild oben
    { sel: ".mobile-tabbar .tab-lens", bevel: 14, tint: 0.0, lens: 1.7, pill: true, checkOpacity: true },
    { sel: ".mobile-tabbar .tabbar-search", bevel: 16, tint: 0.0, lens: 1.2, pill: true },
    { sel: ".profile-btn", bevel: 12, tint: 0.0, lens: 1.3, pill: true },
    { sel: ".main-header .search-bar", bevel: 14, tint: 0.0, lens: 1.3, pill: true },
    // Steuerung selbst als Glas: Markierung in der Navigation, die
    // Knopfgruppe als Kapsel, der Abspielknopf als dicke Linse, Fortschritt
    // und Lautstaerke als Glasstaebe, der Punkt als wandernder Tropfen.
    { sel: ".nav-main .nav-ind", bevel: 12, tint: 0, lens: 1.4, checkOpacity: true },
    { sel: ".player-bar:not(.party-guest-bar) .pb-controls", bevel: 14, tint: 0, lens: 1.1, pill: true },
    { sel: "#pbPlay", bevel: 20, tint: 0, lens: 1.9, pill: true },
    { sel: "#pbProgressWrap .pb-progress-track", bevel: 6, tint: 0, lens: 1.6, band: 12, pill: true, lineOnly: true },
    { sel: ".pb-volume-track", bevel: 6, tint: 0, lens: 1.6, band: 12, pill: true },
    { sel: "#pbProgressWrap .pb-progress-handle", bevel: 9, tint: 0, lens: 2.2, band: 18, pill: true, lineOnly: true },
  ];
  const radiusCache = new WeakMap();

  /* ---------- Shader ---------- */
  const VS = `attribute vec2 aPos; void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }`;
  let lightMode = false;
  const FS = `
precision highp float;
#define MAXP ${MAXP}
uniform sampler2D uBg;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uLight;
uniform int uCount;
uniform vec4 uRect[MAXP];
uniform vec4 uP[MAXP];
uniform vec4 uTC[MAXP];
uniform vec3 uTint;
uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uC3;
uniform float uFrost;
uniform float uDpr;
uniform float uStrength;
uniform float uLightMode;

/* Abgerundetes Rechteck mit KONTINUIERLICHEN Ecken wie bei Apple: statt
   eines Kreisbogens eine Superellipse (Exponent 3.4) - die Kruemmung setzt
   frueher ein und laeuft weich aus. Kapseln (Radius = halbe Hoehe) behalten
   runde Enden (Exponent 2). */
float sdRR(vec2 p, vec2 b, float r) {
  float capsule = step(min(b.x, b.y) - 0.75, r);
  float n = mix(3.4, 2.0, capsule);
  float rr = r * mix(1.22, 1.0, capsule);
  rr = min(rr, min(b.x, b.y));
  vec2 q = abs(p) - b + vec2(rr);
  vec2 m = max(q, 0.0) / max(rr, 1e-3);
  float corner = pow(pow(m.x, n) + pow(m.y, n), 1.0 / n) * rr;
  return min(max(q.x, q.y), 0.0) + corner - rr;
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

/* Hintergrund: reines Schwarz bzw. Weiss, mit kaum sichtbarem Verlauf. */
vec3 scene(vec2 px, float bias) {
  vec2 uv = clamp(px / uRes, 0.001, 0.999);
  vec3 c = texture2D(uBg, uv, bias).rgb;
  float asp = uRes.x / uRes.y;
  vec2 q = vec2(uv.x * asp, uv.y);
  float t = uTime;
  vec2 b1 = vec2(asp * (0.28 + 0.16 * sin(t * 0.13)), 0.30 + 0.20 * cos(t * 0.11));
  vec2 b2 = vec2(asp * (0.74 + 0.14 * cos(t * 0.09 + 1.7)), 0.62 + 0.22 * sin(t * 0.12 + 0.4));
  float sgn = uLightMode > 0.5 ? -1.0 : 1.0;
  c += sgn * uC1 * exp(-dot(q - b1, q - b1) * 5.0);
  c += sgn * uC2 * exp(-dot(q - b2, q - b2) * 4.0);
  return clamp(c, 0.0, 1.0);
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  int hit = -1;
  float sd = 1e5;
  vec4 R = vec4(0.0);
  vec4 P = vec4(0.0);
  vec4 TC = vec4(0.0);
  float shadow = 0.0;
  for (int i = 0; i < MAXP; i++) {
    if (i >= uCount) break;
    vec4 r = uRect[i];
    vec4 pp = uP[i];
    vec2 c = r.xy + r.zw * 0.5;
    float d = sdRR(px - c, r.zw * 0.5, pp.x);
    // weicher, heller Schatten (Apple: kaum sichtbar, eher ein Abheben)
    float sOff = min(pp.y * 0.5, 8.0 * uDpr);
    float ds = sdRR(px - c - vec2(0.0, sOff), r.zw * 0.5, pp.x);
    shadow = max(shadow, (1.0 - smoothstep(-sOff, sOff * 4.0, ds)) * 0.16);
    if (d < 0.0) { hit = i; sd = d; R = r; P = pp; TC = uTC[i]; }
  }
  vec3 outside = scene(px, 0.0) * (1.0 - shadow * (uLightMode > 0.5 ? 1.0 : 0.6));
  if (hit < 0) { gl_FragColor = vec4(outside, 1.0); return; }

  vec2 c = R.xy + R.zw * 0.5;
  vec2 hb = R.zw * 0.5;
  float radius = P.x;
  float bevel = max(P.y, 1.0);
  float lens = P.w * uStrength;
  float inside = -sd;

  // Normale des Randes (2D, nach aussen)
  vec2 g = vec2(
    sdRR(px + vec2(1.0, 0.0) - c, hb, radius) - sdRR(px - vec2(1.0, 0.0) - c, hb, radius),
    sdRR(px + vec2(0.0, 1.0) - c, hb, radius) - sdRR(px - vec2(0.0, 1.0) - c, hb, radius));
  g = g / max(length(g), 1e-4);

  // LENSING: zur Kante hin wird das Bild zusammengezogen und gebogen
  // (konvexe Linse) - das ist bei Apple das Hauptmerkmal, nicht Glanz.
  float t = clamp(inside / bevel, 0.0, 1.0);
  float e = 1.0 - t;
  float bend = e * e * (3.0 - 2.0 * e);            // weich, stark nur am Rand
  vec2 off = g * bend * bevel * 1.75 * lens;         // Probe weiter aussen -> Bild biegt sich zur Kante
  // Farbsaum nur haarfein ganz aussen (wie bei Apple kaum sichtbar)
  vec2 ca = g * bend * bend * 1.8 * uDpr * lens;

  vec3 col;
  if (uFrost > 0.01) {
    // "Regular": leichte Mattierung (kleiner Radius), Lensing bleibt
    float ang = hash(px) * 6.2831;
    vec3 acc = vec3(0.0);
    float bias = 2.2 * uFrost;
    for (int k = 0; k < 6; k++) {
      float a = ang + float(k) * 2.39996;
      float rad = sqrt((float(k) + 0.5) / 6.0) * uFrost * 12.0 * uDpr;
      acc += scene(px + off + vec2(cos(a), sin(a)) * rad, bias);
    }
    col = acc / 6.0;
  } else {
    col = vec3(scene(px + off + ca, 0.0).r, scene(px + off, 0.0).g, scene(px + off - ca, 0.0).b);
  }

  // Anpassung an den Grund: ueber Schwarz leicht aufgehellt (sonst waere
  // Glas auf Schwarz unsichtbar), ueber Weiss leicht milchig.
  vec3 adapt = uLightMode > 0.5 ? vec3(1.0) : vec3(0.16, 0.16, 0.17);
  float lift = uLightMode > 0.5 ? 0.35 : 0.22;
  if (uFrost > 0.01) lift += 0.12;
  // Anpassung an den Untergrund: liegt Helles darunter, dunkelt das Glas
  // ab, damit Symbole darauf lesbar bleiben (Apple: adaptive Toenung).
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(col, adapt, lift);
  if (uLightMode < 0.5) col = mix(col, vec3(0.08), smoothstep(0.45, 0.85, lum) * 0.35);
  // optionale Toenung (z. B. Akzent bei Haupt-Knoepfen, Lesbarkeit im Inhalt)
  if (TC.a > 0.0) col = mix(col, TC.rgb, TC.a);
  else col = mix(col, uTint, P.z);

  // SPECULAR: haarfeine Lichtkante - hell auf der Seite zum Licht, schwach
  // auf der Gegenseite (Licht, das innen reflektiert wieder austritt).
  // Folgt Maus bzw. Neigung.
  vec2 toL = normalize(uLight - c + vec2(1e-3));
  float toward = max(dot(g, toL), 0.0);
  float away = max(-dot(g, toL), 0.0);
  float facing = max(toward, away);
  float rimW = 1.2 * uDpr;
  float rim = 1.0 - smoothstep(0.0, rimW, inside);
  float rimSoft = (1.0 - smoothstep(0.0, rimW * 4.0, inside)) * 0.3;
  float spec = (rim + rimSoft) * (0.12 + 0.88 * pow(toward, 2.2) + 0.4 * pow(away, 2.2));
  col += spec * (uLightMode > 0.5 ? 0.5 : 0.55);
  // Dicke des Glases: knapp innerhalb der Lichtkante ein Hauch dunkler
  float depth = smoothstep(rimW, rimW * 3.0, inside) * (1.0 - smoothstep(rimW * 3.0, rimW * 10.0, inside));
  col -= depth * (uLightMode > 0.5 ? 0.025 : 0.05);
  // Weicher innerer Lichtfang auf der lichtabgewandten Seite
  float caustic = smoothstep(0.3, 0.75, e) * (1.0 - smoothstep(0.8, 1.0, e)) * away;
  col += caustic * (uLightMode > 0.5 ? 0.035 : 0.06) * uStrength;

  // Auf Weiss braucht es zusaetzlich eine zarte dunkle Haarlinie
  if (uLightMode > 0.5) col -= (1.0 - smoothstep(0.0, rimW * 1.6, inside)) * (1.0 - facing) * 0.10;

  float aa = smoothstep(0.0, 1.2 * uDpr, inside);
  gl_FragColor = vec4(mix(outside, clamp(col, 0.0, 1.0), aa), 1.0);
}`;

  function compile(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn("Glas-Shader:", gl.getShaderInfoLog(sh));
      return null;
    }
    return sh;
  }

  function initGL() {
    if (gl) return true;
    canvas = document.createElement("canvas");
    canvas.id = "glassCanvas";
    canvas.setAttribute("aria-hidden", "true");
    document.body.prepend(canvas);
    gl = canvas.getContext("webgl", { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: "low-power" });
    if (!gl) return false;
    const vs = compile(gl.VERTEX_SHADER, VS);
    const fs = compile(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) { gl = null; return false; }
    prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { gl = null; return false; }
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    ["uBg", "uRes", "uTime", "uLight", "uCount", "uRect", "uP", "uTC", "uTint", "uC1", "uC2", "uC3", "uFrost", "uDpr", "uStrength", "uLightMode"].forEach((n) => {
      U[n] = gl.getUniformLocation(prog, n);
    });
    tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); stop(); });
    canvas.addEventListener("webglcontextrestored", () => { gl = null; canvas.remove(); if (mode) { initGL(); refreshBackground(); start(); } });
    return true;
  }

  /* ---------- Hintergrund (Cover + Farben) ---------- */
  const TEX = 1024;
  const bgCanvas = document.createElement("canvas");
  bgCanvas.width = bgCanvas.height = TEX;
  let lastCover = null;

  function parseRgbVar(name, fallback) {
    const v = getComputedStyle(root).getPropertyValue(name).trim();
    const m = v.match(/(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
    return m ? [m[1] / 255, m[2] / 255, m[3] / 255] : fallback;
  }
  function hexToRgb01(hex) {
    const h = (hex || "").trim().replace("#", "");
    if (!/^[0-9a-f]{6}$/i.test(h)) return null;
    return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
  }

  function drawFallback(ctx) {
    const accent = hexToRgb01(getComputedStyle(root).getPropertyValue("--sp-green")) || [0.55, 0.8, 1];
    const g = ctx.createLinearGradient(0, 0, TEX, TEX);
    g.addColorStop(0, "#0b1022");
    g.addColorStop(0.5, `rgb(${accent.map((v) => Math.round(v * 90 + 20)).join(",")})`);
    g.addColorStop(1, "#140a1f");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, TEX, TEX);
  }

  /* Hintergrund: schlichtes Schwarz bzw. Weiss mit einem Hauch Verlauf.
     Bewegung und Struktur kommen aus den grauen Lichtfeldern im Shader. */
  function refreshBackground() {
    if (!gl) return;
    const ctx = bgCanvas.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, TEX * 0.3, TEX);
    if (lightMode) {
      g.addColorStop(0, "#ffffff");
      g.addColorStop(1, "#ececef");
    } else {
      g.addColorStop(0, "#0d0d0f");
      g.addColorStop(1, "#000000");
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, TEX, TEX);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, bgCanvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    // Kaum sichtbare graue Lichtfelder - nur damit die Linsenkanten etwas
    // zum Biegen haben. Der Eindruck bleibt: schwarz bzw. weiss.
    blob = lightMode
      ? [[0.08, 0.08, 0.085], [0.055, 0.055, 0.06], [0, 0, 0]]
      : [[0.15, 0.15, 0.165], [0.1, 0.1, 0.11], [0, 0, 0]];
    lastRects = "";
  }

  /* ---------- Flaechen lesen ---------- */
  function radiusOf(el) {
    let r = radiusCache.get(el);
    if (r == null) {
      r = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
      radiusCache.set(el, r);
    }
    return r;
  }
  function accentRgb() {
    return hexToRgb01(getComputedStyle(root).getPropertyValue("--sp-green")) || [0.04, 0.52, 1];
  }
  function collect(scale) {
    const rects = [];
    const params = [];
    const tints = [];
    const acc = accentRgb();
    for (const p of PANELS) {
      const els = document.querySelectorAll(p.sel);
      for (const el of els) {
        if (rects.length >= MAXP * 4) break;
        if (p.lineOnly && root.classList.contains("progress-wave")) continue;
        // Nur den Standardpunkt durch Glas ersetzen. Ring, Leuchten und
        // ausgeblendete Regler bleiben unter Kontrolle von player-style.css.
        if (p.lineOnly && p.sel.includes("handle") && !root.classList.contains("pb-knob-dot")) continue;
        // Keine gerade Glasroehre unter der Welle.
        if (p.lineOnly && root.classList.contains("pb-line-squiggle") && !p.sel.includes("handle")) continue;
        let r = el.getBoundingClientRect();
        if (p.band && r.height > p.band) {
          // Duenne Leiste in einem hoeheren Klickbereich: nur ein mittiges Band ist Glas
          const top = r.top + (r.height - p.band) / 2;
          r = { left: r.left, top, width: r.width, height: p.band, bottom: top + p.band };
        } else if (p.band && r.height < p.band) {
          const top = r.top + r.height / 2 - p.band / 2;
          r = { left: r.left, top, width: r.width, height: p.band, bottom: top + p.band };
        }
        if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > innerHeight) continue;
        if (el.closest(".hidden")) continue;
        if (p.checkOpacity && parseFloat(getComputedStyle(el).opacity) < 0.2) continue;
        if (p.notIn && el.closest(p.notIn)) continue;
        const rad = p.pill ? Math.min(r.width, r.height) / 2 : Math.min(radiusOf(el), r.width / 2, r.height / 2);
        rects.push(r.left * scale, r.top * scale, r.width * scale, r.height * scale);
        params.push(rad * scale, Math.min(p.bevel, rad + 6, r.height / 2) * scale, Math.min(0.95, p.tint * tintScale), p.lens);
        if (p.accent) tints.push(acc[0], acc[1], acc[2], p.accent);
        else tints.push(0, 0, 0, 0);
      }
    }
    return { rects, params, tints, count: rects.length / 4 };
  }

  /* Inhalt soll nicht unter durchsichtigen Leisten weiterlaufen (am Handy
     liegen Player- und Tab-Leiste ueber der Liste): dort weich ausblenden. */
  function updateContentMask() {
    const main = document.querySelector(".main-content");
    if (!main) return;
    const r = main.getBoundingClientRect();
    let top = Infinity;
    document.querySelectorAll(".player-bar:not(.party-guest-bar), .mobile-tabbar").forEach((el) => {
      if (main.contains(el)) return;
      const b = el.getBoundingClientRect();
      if (b.height > 0 && b.top > r.top + 40 && b.top < Math.min(r.bottom, innerHeight) && b.right > r.left && b.left < r.right) top = Math.min(top, b.top);
    });
    // Stelle innerhalb von .main-content, ab der der Inhalt verschwindet
    const stop = top === Infinity ? 1e6 : Math.max(0, top - r.top - 6);
    root.style.setProperty("--glass-mask-stop", stop + "px");
  }

  /* ---------- Zeichnen ---------- */
  function frame(now) {
    raf = 0;
    if (!running) return;
    if (document.hidden || document.body.classList.contains("np-full-open")) {
      raf = requestAnimationFrame(frame);
      return;
    }
    const mobile = root.classList.contains("os-android") || matchMedia("(pointer: coarse)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const scale = dpr * (mobile ? 0.62 : 0.85);
    const w = Math.max(1, Math.round(innerWidth * scale));
    const h = Math.max(1, Math.round(innerHeight * scale));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
      lastRects = "";
    }
    // Licht gleitet weich zur Zielposition
    light.x += (light.tx - light.x) * 0.12;
    light.y += (light.ty - light.y) * 0.12;
    const lightMoving = Math.abs(light.tx - light.x) + Math.abs(light.ty - light.y) > 0.0005;

    const { rects, params, tints, count } = collect(scale);
    const key = rects.map((v) => v | 0).join(",") + tints.join(",");
    const changed = key !== lastRects;
    if (changed) { lastRects = key; updateContentMask(); }
    // Ruhende Szene ohne Bewegung: nicht neu zeichnen. Mit Bewegung reichen
    // ~30 Bilder pro Sekunde (die Lichter wandern langsam).
    const minGap = motion ? (mobile ? 40 : 33) : 1e9;
    if (!changed && !lightMoving && now - lastDraw < minGap) {
      raf = requestAnimationFrame(frame);
      return;
    }
    lastDraw = now;

    const padR = new Float32Array(MAXP * 4);
    const padP = new Float32Array(MAXP * 4);
    padR.set(rects.slice(0, MAXP * 4));
    padP.set(params.slice(0, MAXP * 4));
    const padT = new Float32Array(MAXP * 4);
    padT.set(tints.slice(0, MAXP * 4));
    gl.uniform1i(U.uBg, 0);
    gl.uniform2f(U.uRes, w, h);
    gl.uniform1f(U.uTime, motion ? now / 1000 : 0);
    gl.uniform2f(U.uLight, light.x * w, light.y * h);
    gl.uniform1i(U.uCount, Math.min(MAXP, count));
    gl.uniform4fv(U.uRect, padR);
    gl.uniform4fv(U.uP, padP);
    gl.uniform4fv(U.uTC, padT);
    gl.uniform3fv(U.uTint, tintColor);
    gl.uniform3fv(U.uC1, blob[0]);
    gl.uniform3fv(U.uC2, blob[1]);
    gl.uniform3fv(U.uC3, blob[2]);
    gl.uniform1f(U.uFrost, mode === "frost" ? 1 : 0);
    gl.uniform1f(U.uDpr, scale);
    gl.uniform1f(U.uStrength, strength);
    gl.uniform1f(U.uLightMode, lightMode ? 1 : 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    raf = requestAnimationFrame(frame);
  }

  function start() {
    if (running) return;
    running = true;
    raf = requestAnimationFrame(frame);
  }
  function stop() {
    running = false;
    cancelAnimationFrame(raf);
    raf = 0;
  }

  /* ---------- Licht folgt Maus / Neigung ---------- */
  addEventListener("pointermove", (e) => {
    if (!mode || e.pointerType === "touch") return;
    light.tx = e.clientX / innerWidth;
    light.ty = e.clientY / innerHeight;
  }, { passive: true });
  addEventListener("deviceorientation", (e) => {
    if (!mode || e.gamma == null) return;
    light.tx = 0.5 + Math.max(-1, Math.min(1, e.gamma / 35)) * 0.45;
    light.ty = 0.3 + Math.max(-1, Math.min(1, (e.beta - 45) / 40)) * 0.35;
  }, { passive: true });
  addEventListener("resize", () => { lastRects = ""; });

  // Cover-Wechsel -> neuer Hintergrund
  const coverEl = document.getElementById("pbCover");
  void coverEl; // Hintergrund ist bewusst schwarz/weiss, nicht vom Cover abhaengig

  /* ---------- Oeffentliche Schnittstelle (themes.js) ---------- */
  function enable(kind, opts) {
    mode = kind === "frost" ? "frost" : "clear";
    lightMode = !!(opts && opts.light);
    root.classList.toggle("glass-light", lightMode);
    if (opts && opts.tint) tintColor = opts.tint;
    else if (lightMode) tintColor = mode === "frost" ? [0.96, 0.96, 0.97] : [0.99, 0.99, 1.0];
    else tintColor = mode === "frost" ? [0.11, 0.11, 0.12] : [0.04, 0.04, 0.05];
    tintScale = opts && opts.tintAmount != null ? opts.tintAmount / 0.4 : 1;
    lastRects = "";
    root.classList.add("glass-on");
    root.classList.toggle("glass-frost", mode === "frost");
    root.classList.toggle("glass-clear", mode === "clear");
    if (!initGL()) {
      // Kein WebGL: einfache durchscheinende Flaechen statt nichts
      root.classList.add("glass-nogl");
      return;
    }
    lastCover = null;
    refreshBackground();
    start();
  }
  function disable() {
    mode = null;
    stop();
    root.classList.remove("glass-on", "glass-frost", "glass-clear", "glass-nogl", "glass-light");
    root.style.removeProperty("--glass-mask-stop");
    if (canvas) canvas.style.display = "none";
  }
  function setEnabledCanvas() { if (canvas) canvas.style.display = mode ? "" : "none"; }

  /* Einstellungen > Darstellung > Glas (nur sichtbar, wenn Glas aktiv) */
  (function wireSettings() {
    const sl = document.getElementById("glassStrengthSlider");
    const out = document.getElementById("glassStrengthReadout");
    const mot = document.getElementById("glassMotionToggle");
    const show = () => {
      if (sl) sl.value = String(Math.round(strength * 100));
      if (out) out.textContent = `${Math.round(strength * 100)}%`;
      if (mot) { mot.classList.toggle("active", motion); mot.setAttribute("aria-checked", String(motion)); }
    };
    if (sl) sl.addEventListener("input", () => { window.ResonGlass.setStrength(Number(sl.value) / 100); show(); });
    if (mot) mot.addEventListener("click", () => { window.ResonGlass.setMotion(!motion); show(); });
    queueMicrotask(show);
  })();

  window.ResonGlass = {
    enable: (k, o) => { enable(k, o); setEnabledCanvas(); },
    disable,
    get active() { return mode; },
    setStrength(v) { strength = Math.max(0, Math.min(2, v)); localStorage.setItem(LS_STRENGTH, String(strength)); lastRects = ""; },
    get strength() { return strength; },
    setMotion(on) { motion = !!on; localStorage.setItem(LS_MOTION, motion ? "1" : "0"); lastRects = ""; },
    get motion() { return motion; },
    refresh() { lastCover = null; refreshBackground(); },
  };
})();
