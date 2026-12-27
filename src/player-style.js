/* ===== Player-Leiste gestalten =====
   Einstellungen > Player-Leiste. Alles, was man an der Leiste unten und an
   der Fortschrittslinie einstellen kann, an einem Ort:

   - Fortschrittslinie: Stil (Klassisch, Verlauf, Neon, Perlen, Welle,
     Wellenform), Farbe, Dicke, Regler-Knopf, Zeitanzeige.
   - Leiste: Form (Standard, Schwebend, Kompakt, Minimal), Hintergrund
     (Theme, Cover-Verlauf, Polarlicht, Im Takt), Cover-Form (bis zur
     drehenden Schallplatte).
   - Animationen: frei an/aus (Titelwechsel, federnde Knoepfe, Play pulsiert,
     Cover im Takt, Lauftext, Leuchtkante).
   - Welche Knoepfe ueberhaupt zu sehen sind.

   Umgesetzt fast nur ueber Klassen an <html> (pbl-*, pbc-*, ...) und CSS
   (player-style.css). Pro Bild schreibt player.js ueber frame() nur zwei
   Variablen auf die Leiste (Takt) und zeichnet - nur im Stil "Welle" - die
   Wellenlinie. Eine Vorschau in den Einstellungen zeigt alles live. */
(function () {
  "use strict";
  const KEY = "playerStyle";
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  const CHOICES = {
    line: ["classic", "gradient", "neon", "beads", "squiggle", "wave"],
    color: ["theme", "accent", "cover", "rainbow"],
    thick: ["thin", "normal", "thick"],
    knob: ["dot", "ring", "glow", "none"],
    time: ["normal", "remaining", "hidden"],
    bar: ["standard", "floating", "compact", "minimal"],
    bg: ["theme", "cover", "aurora", "beat"],
    cover: ["rounded", "square", "circle", "vinyl"],
  };
  const ANIMS = ["titles", "springs", "playPulse", "coverBeat", "marquee", "edgeGlow"];
  const ELEMENTS = ["shuffle", "repeat", "like", "lyrics", "queue", "tools", "eq", "volume"];
  const DEFAULTS = {
    line: "classic", color: "cover", thick: "normal", knob: "dot", time: "normal",
    bar: "standard", bg: "theme", cover: "rounded",
    anim: { titles: true, springs: true, playPulse: false, coverBeat: false, marquee: true, edgeGlow: false },
    show: Object.fromEntries(ELEMENTS.map((e) => [e, true])),
  };

  const cfg = (() => {
    const c = JSON.parse(JSON.stringify(DEFAULTS));
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || "{}");
      for (const k of Object.keys(CHOICES)) if (CHOICES[k].includes(s[k])) c[k] = s[k];
      if (s.anim) for (const a of ANIMS) if (typeof s.anim[a] === "boolean") c.anim[a] = s.anim[a];
      if (s.show) for (const e of ELEMENTS) if (typeof s.show[e] === "boolean") c.show[e] = s.show[e];
    } catch (_) { /* kaputter Eintrag: Standard */ }
    // Der fruehere Schalter "Wellenform (alt)" lebt hier als Linienstil weiter.
    if (typeof progressStyle !== "undefined" && progressStyle === "wave" && !localStorage.getItem(KEY)) c.line = "wave";
    return c;
  })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (_) {} };

  const anchor = document.querySelector(".player-bar-anchor");
  // Hoehe der Player-Leiste (inkl. Abstand nach unten) fuer die
  // Songtext-Ansicht: die endet so genau an der Leiste.
  if (anchor) {
    const measureBar = () => {
      const r = anchor.getBoundingClientRect();
      const h = r.height ? Math.max(0, Math.round(innerHeight - r.top)) : 0;
      if (h) root.style.setProperty("--player-bar-h", `${h}px`);
    };
    new ResizeObserver(measureBar).observe(anchor);
    window.addEventListener("resize", measureBar);
    // Zusaetzlich beim Oeffnen des Songtexts - dann steht die Leiste sicher.
    const lyr = document.getElementById("lyricsOverlay");
    if (lyr) new MutationObserver(measureBar).observe(lyr, { attributes: true, attributeFilter: ["class"] });
    measureBar();
  }
  const previewEl = document.getElementById("pbsPreview");
  const tilesEl = document.querySelector("#pbsSettings .pbs-tiles");
  // Ebenen fuer Hintergrund (Cover/Polarlicht/Takt) und Leuchtkante.
  for (const host of [document.querySelector(".player-bar:not(.party-guest-bar)"), previewEl]) {
    if (host) host.insertAdjacentHTML("afterbegin", '<span class="pbs-bg" aria-hidden="true"><i></i><i></i></span><span class="pbs-edge" aria-hidden="true"></span>');
  }
  const wrap = document.getElementById("pbProgressWrap");
  // Nur die Teile, die wirklich mitgehen. Auf der ganzen Leiste gesetzt, erben
  // rund 100 Elemente die Werte und werden bei jedem Bild neu berechnet.
  // Nur Teile, die den Takt gerade wirklich zeigen: jeder Wert kostet Zeichnen.
  const barPart = (sel) => document.querySelector(`.player-bar:not(.party-guest-bar) ${sel}`);
  const beatParts = [[barPart(".pbs-bg"), () => cfg.bg === "beat"], [barPart(".pbs-edge"), () => cfg.anim.edgeGlow], [barPart(".pb-cover"), () => cfg.anim.coverBeat], [barPart(".pb-play"), () => cfg.anim.playPulse], [wrap, () => true]].filter((x) => x[0]);
  let beatEls = [];
  const track = wrap && wrap.querySelector(".pb-progress-track");

  /* ---------- Welle (SVG) in der echten Leiste ---------- */
  const SVGNS = "http://www.w3.org/2000/svg";
  function makeSquiggle(parent) {
    const svg = document.createElementNS(SVGNS, "svg");
    svg.setAttribute("class", "pbs-squiggle");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(SVGNS, "path");
    svg.appendChild(path);
    parent.appendChild(svg);
    const s = { svg, path, w: 0, h: 0 };
    // Masse gemerkt statt pro Bild gelesen: clientWidth direkt nach dem
    // Schreiben der Takt-Variablen erzwang jedes Mal ein neues Layout.
    new ResizeObserver(([e]) => {
      s.w = Math.round(e.contentRect.width);
      s.h = Math.round(e.contentRect.height);
      if (s.w && s.h) svg.setAttribute("viewBox", `0 0 ${s.w} ${s.h}`);
      drawSquiggles();
    }).observe(svg);
    return s;
  }
  const squigs = [];
  if (track) squigs.push(makeSquiggle(track));

  /* ---------- Anwenden ---------- */
  function apply() {
    for (const k of Object.keys(CHOICES)) {
      for (const v of CHOICES[k]) root.classList.toggle(`pb-${k}-${v}`, cfg[k] === v);
    }
    for (const a of ANIMS) root.classList.toggle(`pb-anim-${a}`, !!cfg.anim[a]);
    for (const e of ELEMENTS) root.classList.toggle(`pb-hide-${e}`, !cfg.show[e]);
    // Wellenform ist der fruehere Canvas-Stil in player.js.
    if (window.ResonProgress) {
      const want = cfg.line === "wave" ? "wave" : "line";
      if (window.ResonProgress.style !== want) window.ResonProgress.setStyle(want);
    }
    if ((cfg.color === "cover" || cfg.bg === "cover") && typeof updateAmbientGlow === "function" && typeof lastCoverSrc !== "undefined") {
      updateAmbientGlow(lastCoverSrc);
    }
    const next = beatParts.filter((x) => x[1]()).map((x) => x[0]);
    for (const el of beatEls) if (!next.includes(el)) { setOn(el, "--pb-beat", "0"); setOn(el, "--pb-hit", "0"); }
    beatEls = next;
    if (typeof lastProgressPct !== "undefined") onProgress(lastProgressPct);
    syncTimes();
    marqueeCheck();
    if (needsLoop() && typeof startSmoothProgress === "function") startSmoothProgress();
    settle();
  }
  const needsBeat = () =>
    cfg.knob === "glow" || cfg.line === "neon" || cfg.line === "squiggle" || cfg.bg === "beat" ||
    cfg.anim.playPulse || cfg.anim.coverBeat || cfg.anim.edgeGlow;
  const needsLoop = () => needsBeat() || cfg.color === "rainbow";

  /* ---------- Fortschritt (aus paintProgress in player.js) ---------- */
  let pct = 0;
  function onProgress(p) {
    pct = Math.max(0, Math.min(1, p || 0));
    if (cfg.line === "classic" || cfg.line === "wave") return;
    if (wrap) wrap.style.setProperty("--pct", pct.toFixed(4));
    if (cfg.line === "squiggle" && !looping) drawSquiggles(0);
  }

  /* ---------- Pro Bild (von player.js, solange Musik laeuft) ---------- */
  let level = 0, hit = 0, phase = 0, amp = 0, lastT = 0, looping = false;
  const written = new WeakMap();
  function setOn(el, name, v) {
    let m = written.get(el);
    if (!m) written.set(el, (m = {}));
    if (m[name] === v) return;
    m[name] = v;
    el.style.setProperty(name, v);
  }
  function writeBeat() {
    const b = (Math.round(level * 25) / 25).toFixed(2);
    const h = (Math.round(hit * 25) / 25).toFixed(2);
    for (const el of previewShown ? beatEls.concat(previewEl, tilesEl) : beatEls) {
      setOn(el, "--pb-beat", b);
      setOn(el, "--pb-hit", h);
    }
    for (const el of previewShown ? [wrap, previewEl, tilesEl] : [wrap]) {
      if (!el) continue;
      // Regenbogen per JS statt Endlos-Animation: die liefe mit Monitorrate.
      // Gleiche Farbe wie das Musiklicht, sonst eine Runde pro Minute.
      if (cfg.color === "rainbow") setOn(el, "--pb-hue", String(window.ResonMusicLight?.hue ?? Math.round(performance.now() / 60000 * 360) % 360));
    }
  }
  function frame(beat) {
    const now = performance.now();
    const dt = lastT ? Math.min(4, (now - lastT) / 16.667) : 1;
    lastT = now;
    looping = true;
    if (beat) {
      level += ((beat.level || 0) - level) * (beat.level > level ? 0.5 : 0.12) * dt;
      if (beat.hit) hit = Math.max(hit, beat.hitLevel || 0.8);
    }
    hit *= Math.pow(0.85, dt);
    if (reduced.matches) { level *= 0.4; hit = 0; }
    writeBeat();
    if (cfg.line === "squiggle") {
      // Wellen laufen, Ausschlag waechst mit der Musik.
      const target = 1 + level * 1.6 + hit * 0.8;
      amp += (target - amp) * 0.15 * dt;
      phase += (0.09 + level * 0.05) * dt;
      drawSquiggles(dt);
    }
  }

  /* Pause: Welle sinkt weich in eine gerade Linie, Takt klingt aus. */
  let settleRaf = 0;
  function settle() {
    cancelAnimationFrame(settleRaf);
    const playing = typeof audioEl !== "undefined" && audioEl && !audioEl.paused;
    if (playing) return;
    lastT = 0;
    looping = false;
    const step = () => {
      level *= 0.85;
      hit *= 0.8;
      amp *= 0.86;
      writeBeat();
      drawSquiggles(1);
      if (amp > 0.02 || level > 0.01) settleRaf = requestAnimationFrame(step);
      else { amp = 0; level = 0; hit = 0; writeBeat(); drawSquiggles(0); }
    };
    settleRaf = requestAnimationFrame(step);
  }
  if (typeof audioEl !== "undefined" && audioEl) {
    ["pause", "ended", "emptied"].forEach((ev) => audioEl.addEventListener(ev, settle));
  }

  function squigglePath(s, played, a) {
    if (!s.w || !s.h) {
      // Noch keine Meldung vom ResizeObserver: selbst messen - aber hoechstens
      // zweimal pro Sekunde, sonst erzwingt eine versteckte Leiste pro Bild
      // ein Layout.
      const now = performance.now();
      if (now - (s.measuredAt || 0) < 500) return "";
      s.measuredAt = now;
      s.w = s.svg.clientWidth;
      s.h = s.svg.clientHeight;
      if (s.w && s.h) s.svg.setAttribute("viewBox", `0 0 ${s.w} ${s.h}`);
    }
    const w = s.w, h = s.h;
    if (!w || !h) return "";
    const mid = h / 2;
    const end = Math.max(0, played * w);
    if (end < 1) return "";
    const lambda = 22;
    // Zum Punkt hin flacht die Welle ab, damit sie sauber in ihn laeuft.
    let d = `M0 ${mid.toFixed(1)}`;
    for (let x = 2; x <= end; x += 2) {
      const fade = Math.min(1, (end - x) / 10) * Math.min(1, x / 8);
      const y = mid + Math.sin((x / lambda) * Math.PI * 2 - phase) * a * fade;
      d += `L${x} ${y.toFixed(1)}`;
    }
    d += `L${end.toFixed(1)} ${mid.toFixed(1)}`;
    return d;
  }
  function drawSquiggles() {
    if (cfg.line !== "squiggle") return;
    const a = Math.max(0, amp) * 2.6;
    for (const s of squigs) {
      if (s.preview && !previewShown) continue;
      const p = s.preview ? previewPct : pct;
      s.path.setAttribute("d", squigglePath(s, p, a));
    }
  }

  /* ---------- Restzeit ---------- */
  const tCur = document.getElementById("pbTimeCurrent");
  const tTot = document.getElementById("pbTimeTotal");
  function syncTimes() {
    if (!tTot || typeof audioEl === "undefined" || !audioEl || typeof fmtTime !== "function") return;
    const d = audioEl.duration;
    if (!isFinite(d) || d <= 0) return;
    tTot.textContent = cfg.time === "remaining" ? `-${fmtTime(Math.max(0, d - (audioEl.currentTime || 0)))}` : fmtTime(d);
  }
  if (tCur) new MutationObserver(() => { if (cfg.time === "remaining") syncTimes(); })
    .observe(tCur, { childList: true, characterData: true, subtree: true });
  if (tTot) tTot.addEventListener("click", () => {
    // Klick auf die Gesamtzeit schaltet zwischen Gesamt- und Restzeit.
    cfg.time = cfg.time === "remaining" ? "normal" : "remaining";
    save();
    apply();
    render();
  });

  /* ---------- Lauftext fuer lange Titel ---------- */
  const titleEl = document.getElementById("pbTitle");
  function marqueeCheck() {
    if (!titleEl) return;
    titleEl.classList.remove("pb-marquee");
    titleEl.style.removeProperty("--pb-marquee-shift");
    if (!cfg.anim.marquee || reduced.matches) return;
    requestAnimationFrame(() => {
      const over = titleEl.scrollWidth - titleEl.clientWidth;
      if (over > 4) {
        titleEl.style.setProperty("--pb-marquee-shift", `${-over - 16}px`);
        titleEl.style.setProperty("--pb-marquee-dur", `${Math.max(6, (over + 16) / 28)}s`);
        titleEl.classList.add("pb-marquee");
      }
    });
  }
  if (titleEl) new MutationObserver(marqueeCheck).observe(titleEl, { childList: true, characterData: true, subtree: true });
  window.addEventListener("resize", () => { clearTimeout(marqueeCheck.t); marqueeCheck.t = setTimeout(marqueeCheck, 200); });

  /* ---------- Vorschau in den Einstellungen ---------- */
  let previewPct = 0.38;
  let previewShown = false;
  if (previewEl) {
    const pTrack = previewEl.querySelector(".pb-progress-track");
    const pWrap = previewEl.querySelector(".pb-progress-wrap");
    const pKnob = previewEl.querySelector(".pb-progress-handle");
    const pBar = previewEl.querySelector(".pb-progress-bar");
    const pCover = previewEl.querySelector(".pbs-prev-cover");
    const pTitle = previewEl.querySelector(".pbs-prev-title");
    const pArtist = previewEl.querySelector(".pbs-prev-artist");
    const pTimes = previewEl.querySelectorAll(".pbs-prev-time");
    let shownSec = -1, shownTime = "";
    if (pTrack) {
      const s = makeSquiggle(pTrack);
      s.preview = true;
      squigs.push(s);
    }
    previewEl.querySelectorAll("[data-pbs-icon]").forEach((b) => {
      if (window.icon) b.innerHTML = window.icon(b.dataset.pbsIcon);
    });
    // Eigener kleiner Takt fuer die Vorschau (120 BPM), solange sie zu sehen ist
    // und keine echte Musik laeuft - mit Musik zeigt sie den echten Takt.
    let raf = 0, t0 = 0, nextBeat = 0;
    const visible = () => previewEl.offsetParent !== null && !document.hidden;
    const tick = (now) => {
      raf = 0;
      previewShown = visible();
      if (!previewShown) return;
      const playing = typeof audioEl !== "undefined" && audioEl && !audioEl.paused;
      if (!t0) t0 = now;
      const t = now - t0;
      // Echter Stand des laufenden Songs, sonst ein Beispiel.
      const real = typeof audioEl !== "undefined" && audioEl && audioEl.duration > 0 && isFinite(audioEl.duration);
      previewPct = real ? audioEl.currentTime / audioEl.duration : 0.2 + ((t / 22000) % 0.6);
      const sec = Math.floor(real ? audioEl.currentTime : 101);
      if (sec !== shownSec || cfg.time !== shownTime) {
        shownSec = sec;
        shownTime = cfg.time;
        const total = real ? audioEl.duration : 278;
        pTimes[0].textContent = fmtTime(sec);
        pTimes[1].textContent = cfg.time === "remaining" ? "-" + fmtTime(total - sec) : fmtTime(total);
      }
      const w = pTrack ? pTrack.clientWidth : 0;
      if (pKnob) pKnob.style.transform = `translate(-50%, -50%) translateX(${(previewPct * w).toFixed(1)}px)`;
      if (pBar) pBar.style.transform = cfg.line === "classic" ? `scaleX(${previewPct.toFixed(4)})` : "";
      if (pWrap) pWrap.style.setProperty("--pct", previewPct.toFixed(4));
      if (!playing) {
        const isHit = t >= nextBeat;
        if (isHit) nextBeat = t + 500;
        const env = Math.max(0, 1 - ((t - (nextBeat - 500)) / 380));
        level = 0.3 + env * 0.55;
        hit = isHit ? 0.9 : hit * 0.86;
        if (cfg.line === "squiggle") {
          amp += (1 + level * 1.6 + hit * 0.8 - amp) * 0.15;
          phase += 0.09 + level * 0.05;
        }
        writeBeat();
      }
      drawSquiggles();
      raf = 1;
      pacer.next(tick);
    };
    const pacer = fpsPacer();
    const kick = () => { if (!raf && visible()) { raf = 1; pacer.next(tick); } };
    // Aktuellen Titel in der Vorschau zeigen
    const fillMeta = () => {
      const m = typeof nowPlayingMeta !== "undefined" ? nowPlayingMeta : null;
      if (pTitle) pTitle.textContent = (m && m.title) || (window.t ? window.t("Dein Lieblingssong") : "Dein Lieblingssong");
      if (pArtist) pArtist.textContent = (m && m.artist) || "Reson";
      if (pCover && m && m.cover) pCover.style.backgroundImage = `url("${m.cover}")`;
    };
    new MutationObserver(() => { fillMeta(); kick(); }).observe(document.getElementById("settingsModal") || document.body, { attributes: true, attributeFilter: ["class"], subtree: true });
    fillMeta();
    kick();
  }

  /* ---------- Einstellungen ---------- */
  const panel = document.getElementById("pbsSettings");
  function render() {
    if (!panel) return;
    panel.querySelectorAll("[data-pbs]").forEach((b) => {
      const [k, v] = b.dataset.pbs.split(":");
      const on = cfg[k] === v;
      b.classList.toggle("active", on);
      b.setAttribute("aria-checked", String(on));
    });
    panel.querySelectorAll("[data-pbs-anim]").forEach((b) => {
      const on = !!cfg.anim[b.dataset.pbsAnim];
      b.classList.toggle("active", on);
      b.setAttribute("aria-checked", String(on));
    });
    panel.querySelectorAll("[data-pbs-show]").forEach((b) => {
      b.setAttribute("aria-pressed", String(!!cfg.show[b.dataset.pbsShow]));
    });
  }
  if (panel) panel.addEventListener("click", (e) => {
    const choice = e.target.closest("[data-pbs]");
    const anim = e.target.closest("[data-pbs-anim]");
    const show = e.target.closest("[data-pbs-show]");
    const reset = e.target.closest("#pbsReset");
    if (choice) {
      const [k, v] = choice.dataset.pbs.split(":");
      cfg[k] = v;
      // Eine Farbe fuer Linie und Licht.
      if (k === "color") window.ResonMusicLight?.setSettings({ color: v === "theme" ? "accent" : v });
    } else if (anim) {
      cfg.anim[anim.dataset.pbsAnim] = !cfg.anim[anim.dataset.pbsAnim];
    } else if (show) {
      cfg.show[show.dataset.pbsShow] = !cfg.show[show.dataset.pbsShow];
    } else if (reset) {
      Object.assign(cfg, JSON.parse(JSON.stringify(DEFAULTS)));
    } else {
      return;
    }
    save();
    apply();
    render();
  });

  apply();
  render();

  window.ResonPlayerStyle = {
    get settings() { return { ...cfg, anim: { ...cfg.anim }, show: { ...cfg.show } }; },
    options: { choices: CHOICES, anim: ANIMS, show: ELEMENTS },
    setSettings(next) {
      Object.assign(cfg, next);
      save();
      apply();
      render();
    },
    frame,
    onProgress,
    get needsBeat() { return needsBeat(); },
    // Linie versteckt und Punkt mit eigenem Schein: "Leuchten im Takt" saehe niemand.
    get hidesLineGlow() { return cfg.line === "squiggle" && ["glow", "ring", "none"].includes(cfg.knob); },
    get needsLoop() { return needsLoop(); },
    get wantsCover() { return cfg.color === "cover" || cfg.bg === "cover"; },
    get titleAnim() { return !!cfg.anim.titles; },
  };
})();
