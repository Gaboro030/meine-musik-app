/* ===== Vollbild-Player (Handy) =====
   Tippen auf die Player-Leiste oeffnet eine ganze Seite: das Cover randlos
   oben, das nach unten weich in einen Hintergrund aus seinen eigenen
   (weichgezeichneten) Farben auslaeuft. Darunter Titel, "Als Naechstes",
   Fortschritt mit Qualitaetsangabe, grosse Steuerung, Lautstaerke und eine
   Leiste mit Songtext / Einschlaf-Timer / Warteschlange. Seltenes steckt im
   "Mehr"-Blatt.

   Uebergang: das Cover der Player-Leiste waechst an seinen Platz oben
   (FLIP: Start- und Zielrechteck messen, dann nur transform animieren -
   laeuft auch auf schwachen Handys fluessig). Beim Schliessen schrumpft es
   zurueck in die Leiste. Nach unten ziehen schiebt die Seite mit dem
   Finger mit.

   Bewusst keine eigene Wiedergabelogik: jeder Knopf klickt den passenden
   Knopf der Leiste, der Zustand wird von dort gespiegelt. */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const sheet = $("npFull");
  const bar = document.querySelector(".player-bar");
  if (!sheet || !bar) return;

  const mobile = window.matchMedia("(max-width: 900px) and (pointer: coarse), (max-height: 500px) and (pointer: coarse)");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const src = {
    title: $("pbTitle"), artist: $("pbArtist"), cover: $("pbCover"), play: $("pbPlay"),
    prev: $("pbPrev"), next: $("pbNext"), shuffle: $("pbShuffle"), repeat: $("pbRepeat"),
    like: $("pbLike"), lyrics: $("pbLyrics"), video: $("pbVideo"), queue: $("pbQueue"),
  };
  const ui = {
    title: $("npFullTitle"), artist: $("npFullArtist"), cover: $("npFullCover"), backdrop: $("npFullBackdrop"),
    art: $("npFullArt"), uiWrap: $("npFullUi"), play: $("npFullPlay"),
    shuffle: $("npFullShuffle"), repeat: $("npFullRepeat"), like: $("npFullLike"), video: $("npFullVideo"),
    context: $("npFullContext"), upNext: $("npFullUpNextText"), quality: $("npFullQuality"),
    wrap: $("npFullProgress"), track: $("npFullTrack"), fill: $("npFullFill"), dot: $("npFullDot"),
    cur: $("npFullCur"), dur: $("npFullDur"),
    volWrap: $("npFullVolWrap"), volTrack: $("npFullVolTrack"), volFill: $("npFullVolFill"),
    menu: $("npFullMenu"), sleepBadge: $("npFullSleepBadge"),
    mini: $("npFullMini"), miniCover: $("npFullMiniCover"), miniTitle: $("npFullMiniTitle"), miniArtist: $("npFullMiniArtist"),
    lyricsSlot: $("npFullLyricsSlot"), lyricsBtn: $("npFullLyrics"),
  };
  const tr = (s, v) => (window.t ? window.t(s, v) : s);
  const fmt = (sec) => {
    if (!isFinite(sec) || sec < 0) sec = 0;
    return `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
  };
  const audio = () => (typeof audioEl !== "undefined" ? audioEl : null);
  const isOpen = () => !sheet.classList.contains("hidden");

  /* --- Zustand spiegeln --- */
  function setIcon(btn, name) {
    if (!btn || btn.dataset.icon === name) return;
    btn.dataset.icon = name;
    const first = btn.firstElementChild;
    if (first && first.classList.contains("ic")) first.remove();
    if (window.hydrateIcons) window.hydrateIcons(btn.parentElement);
  }
  function mirror() {
    ui.title.textContent = src.title.textContent;
    ui.artist.textContent = src.artist.textContent;
    ui.miniTitle.textContent = src.title.textContent;
    ui.miniArtist.textContent = src.artist.textContent;
    if (src.cover.src && ui.cover.src !== src.cover.src) {
      ui.cover.src = src.cover.src;
      ui.backdrop.src = src.cover.src;
      ui.miniCover.src = src.cover.src;
    }
    const playing = src.play.dataset.state === "pause";
    setIcon(ui.play, playing ? "pause" : "play");
    ui.play.setAttribute("aria-label", playing ? tr("Pausieren") : tr("Abspielen"));
    sheet.classList.toggle("is-paused", !playing);
    ui.shuffle.classList.toggle("active", src.shuffle.classList.contains("active"));
    const mode = src.repeat.dataset.mode || "off";
    ui.repeat.classList.toggle("active", mode !== "off");
    setIcon(ui.repeat, mode === "one" ? "repeat-one" : "repeat");
    ui.like.classList.toggle("active", src.like.classList.contains("active"));
    setIcon(ui.like, src.like.classList.contains("active") ? "heart-fill" : "heart");
    // Zusatztasten der Themes (Herz neben dem Titel, Zufall/Wiederholen in der Steuerreihe)
    const fav = $("npFullFav"), shuf2 = $("npFullShuf2"), rep2 = $("npFullRep2");
    if (fav) { fav.classList.toggle("active", src.like.classList.contains("active")); setIcon(fav, src.like.classList.contains("active") ? "heart-fill" : "heart"); }
    if (shuf2) shuf2.classList.toggle("active", src.shuffle.classList.contains("active"));
    if (rep2) { rep2.classList.toggle("active", mode !== "off"); setIcon(rep2, mode === "one" ? "repeat-one" : "repeat"); }
    ui.video.classList.toggle("hidden", src.video.classList.contains("hidden"));
    const pl = typeof nowPlayingMeta !== "undefined" && nowPlayingMeta ? nowPlayingMeta.playlist : "";
    ui.context.textContent = pl ? tr("Aus „{name}“", { name: pl }) : tr("Wird gespielt");
    const nextUp = $("pbNextUp");
    ui.upNext.textContent = nextUp && nextUp.textContent ? nextUp.textContent : tr("Als Nächstes");
    if (window.ResonQuality && typeof nowPlayingMeta !== "undefined") {
      const q = window.ResonQuality.labelFor(nowPlayingMeta);
      // Schmale Handys: nur "Hi-Res"/"Lossless" statt der ganzen Angabe
      ui.quality.textContent = q ? (innerWidth < 400 && q.lossless ? q.short : q.text) : "";
      ui.quality.title = q ? q.text : "";
      ui.quality.classList.toggle("lossless", !!(q && q.lossless));
    }
    paintVolume();
    if (playing) startLoop();
  }
  const mo = new MutationObserver(() => { if (isOpen()) mirror(); });
  [src.title, src.artist, src.cover, src.play, src.shuffle, src.repeat, src.like, src.video].forEach((el) =>
    el && mo.observe(el, { attributes: true, childList: true, characterData: true, subtree: true })
  );
  document.addEventListener("reson-quality", () => { if (isOpen()) mirror(); });

  /* --- Fortschritt (+ Leuchten im Takt) --- */
  let dragging = false;
  let previewPct = null;
  function paint(pct) {
    pct = Math.max(0, Math.min(1, pct || 0));
    ui.fill.style.transform = `scaleX(${pct})`;
    ui.wrap.style.setProperty("--np-played", (pct * 100).toFixed(2) + "%");
    ui.dot.style.transform = `translate(-50%, -50%) translateX(${pct * ui.track.clientWidth}px)`;
    ui.wrap.setAttribute("aria-valuenow", String(Math.round(pct * 100)));
  }
  let raf = 0;
  let lastBeat = -1;

  /* Spitzen im Takt auch im Vollbild: dieselben Takt-Daten wie die Leiste
     (player.js: beatBuf, spikesWaveAt, spikeBeat), eigene Feder je Strich,
     weil die Linie hier breiter ist. Nur auf dem gespielten Teil. */
  const fsSvg = $("npFullSpikes");
  const fsPath = $("npFullSpikesPath");
  let fsPos = new Float32Array(0), fsVel = new Float32Array(0), fsLast = 0;
  function spikesOn() {
    return typeof beatSpikesEnabled !== "undefined" && beatSpikesEnabled && !(typeof progressStyle !== "undefined" && progressStyle === "wave");
  }
  function drawFsSpikes(freq, pct) {
    if (!fsSvg || !fsPath) return false;
    const w = fsSvg.clientWidth, h = fsSvg.clientHeight;
    if (!w || !h) return false;
    fsSvg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    const now = performance.now();
    const dt = fsLast ? Math.min(4, (now - fsLast) / 16.667) : 1;
    fsLast = now;
    const pitch = 9, half = 2.2, maxLen = h - 2;
    const played = Math.max(0, Math.min(1, pct || 0)) * w;
    const bars = Math.max(0, Math.floor((played - 6) / pitch));
    if (fsPos.length < bars) {
      const p = new Float32Array(bars + 16), v = new Float32Array(bars + 16);
      p.set(fsPos); v.set(fsVel); fsPos = p; fsVel = v;
    }
    const usable = freq ? Math.floor(freq.length * 0.55) : 0;
    const waveAt = typeof spikesWaveAt !== "undefined" ? spikesWaveAt : -1e9;
    const waveAmp = typeof spikesWaveAmp !== "undefined" ? spikesWaveAmp : 0;
    const age = now - waveAt;
    const waveX = (age / 380) * Math.max(played, 1);
    const waveFade = Math.max(0, 1 - age / 650);
    const k = 0.16, damp = 0.72, steps = Math.max(1, Math.ceil(dt)), sdt = dt / steps;
    let d = "", moving = false;
    for (let i = 0; i < bars; i++) {
      const cx = 6 + i * pitch;
      let target = 0;
      if (freq && usable) {
        const idx = Math.min(usable - 1, Math.floor(Math.pow(i / Math.max(bars, 1), 1.7) * usable) + 1);
        const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
        const weight = 0.45 + (x - Math.floor(x)) * 0.55;
        target = (Math.max(0, freq[idx] / 255 - 0.18) / 0.82) * weight;
        if (waveFade > 0) { const dx = (cx - waveX) / 30; target += waveAmp * waveFade * Math.exp(-dx * dx); }
        target = Math.min(1, target);
      }
      let p = fsPos[i], v = fsVel[i];
      for (let s2 = 0; s2 < steps; s2++) { v = (v + (target - p) * k * sdt) * Math.pow(damp, sdt); p += v * sdt; }
      if (p < 0) { p = 0; v = Math.max(0, v); }
      fsPos[i] = p; fsVel[i] = v;
      if (p > 0.004 || Math.abs(v) > 0.002) moving = true;
      const len = p * maxLen;
      if (len < 1) continue;
      // Kapsel von der Linie nach oben
      const top = h - len;
      d += `M${(cx - half).toFixed(1)} ${h}V${(top + half).toFixed(1)}A${half} ${half} 0 0 1 ${(cx + half).toFixed(1)} ${(top + half).toFixed(1)}V${h}Z`;
    }
    fsPath.setAttribute("d", d);
    const glowBeat = typeof spikeBeat !== "undefined" ? spikeBeat : 0;
    ui.wrap.style.setProperty("--spike-beat", glowBeat.toFixed(3));
    return moving;
  }

  function frame() {
    raf = 0;
    const a = audio();
    if (!a || !isOpen() || document.hidden) return;
    const d = a.duration;
    if (isFinite(d) && d > 0) {
      const pct = previewPct != null ? previewPct : a.currentTime / d;
      paint(pct);
      ui.cur.textContent = fmt(pct * d);
      ui.dur.textContent = `-${fmt(d - pct * d)}`;
    }
    const glowOn = document.documentElement.classList.contains("beat-glow");
    const beat = glowOn && !a.paused ? window.__resonBeat || 0 : 0;
    const b = Math.round(beat * 100) / 100;
    if (b !== lastBeat) {
      lastBeat = b;
      ui.wrap.style.setProperty("--beat", String(b));
    }
    let spikesMoving = false;
    const showSpikes = spikesOn();
    sheet.classList.toggle("np-has-spikes", showSpikes);
    if (showSpikes) {
      const buf = typeof beatBuf !== "undefined" ? beatBuf : null;
      const pct = d > 0 ? (previewPct != null ? previewPct : a.currentTime / d) : 0;
      spikesMoving = drawFsSpikes(a.paused ? null : buf, pct);
    } else if (fsPath && fsPath.getAttribute("d")) {
      fsPath.setAttribute("d", "");
    }
    // Weiterlaufen, solange Musik spielt, gezogen wird oder Striche noch zuruecksinken
    if (!a.paused || dragging || spikesMoving) { raf = 1; pacer.next(frame); }
  }
  const pacer = fpsPacer();
  function startLoop() {
    if (!raf && isOpen()) { raf = 1; pacer.next(frame); }
  }
  if (typeof attachDragSlider === "function") {
    attachDragSlider({
      wrap: ui.wrap,
      track: ui.track,
      onStart: () => { dragging = true; ui.wrap.classList.add("dragging"); startLoop(); },
      onPreview: (pct) => { previewPct = pct; startLoop(); },
      onCommit: (pct) => {
        dragging = false;
        ui.wrap.classList.remove("dragging");
        const a = audio();
        if (pct !== null && a && a.duration) a.currentTime = pct * a.duration;
        previewPct = null;
        startLoop();
      },
    });
    attachDragSlider({
      wrap: ui.volWrap,
      track: ui.volTrack,
      onStart: () => ui.volWrap.classList.add("dragging"),
      onPreview: (pct) => { if (typeof applyVolume === "function") applyVolume(pct, { save: false, remember: false }); paintVolume(); },
      onCommit: (pct) => {
        ui.volWrap.classList.remove("dragging");
        if (pct !== null && typeof applyVolume === "function") applyVolume(pct);
        paintVolume();
      },
    });
  }
  function paintVolume() {
    const v = typeof volumePos === "number" ? volumePos : 1;
    ui.volFill.style.transform = `scaleX(${v})`;
    ui.volWrap.setAttribute("aria-valuenow", String(Math.round(v * 100)));
  }
  ui.wrap.addEventListener("keydown", (e) => {
    const a = audio();
    if (!a || !a.duration) return;
    if (e.key === "ArrowRight") a.currentTime = Math.min(a.duration, a.currentTime + 5);
    else if (e.key === "ArrowLeft") a.currentTime = Math.max(0, a.currentTime - 5);
    else return;
    e.preventDefault();
    startLoop();
  });
  ui.volWrap.addEventListener("keydown", (e) => {
    if (typeof applyVolume !== "function") return;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") applyVolume((volumePos || 0) + 0.05);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") applyVolume((volumePos || 0) - 0.05);
    else return;
    e.preventDefault();
    paintVolume();
  });

  /* --- Uebergang mit dem Cover (FLIP) --- */
  const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";
  function coverFlip(fromRect, toRect) {
    const sx = fromRect.width / toRect.width;
    const sy = fromRect.height / toRect.height;
    const s = Math.min(sx, sy);
    const dx = fromRect.left + fromRect.width / 2 - (toRect.left + toRect.width / 2);
    const dy = fromRect.top + fromRect.height / 2 - (toRect.top + toRect.height / 2);
    return `translate(${dx}px, ${dy}px) scale(${s})`;
  }
  let anim = null;
  function barCoverRect() {
    const r = src.cover.getBoundingClientRect();
    return r.width > 0 ? r : null;
  }

  function open() {
    if (isOpen()) return;
    mirror();
    if (anim) anim.forEach((a) => a.cancel());
    sheet.classList.remove("hidden", "closing");
    sheet.classList.add("opening");
    sheet.style.transform = "";
    document.body.classList.add("np-full-open");
    startLoop();
    const from = barCoverRect();
    if (reduced.matches || !from || !sheet.animate) {
      sheet.classList.remove("opening");
      return;
    }
    const to = ui.cover.getBoundingClientRect();
    const radius = 10 / Math.max(0.05, from.width / to.width);
    anim = [
      ui.cover.animate(
        [{ transform: coverFlip(from, to), borderRadius: `${radius}px` }, { transform: "none", borderRadius: "0px" }],
        { duration: 520, easing: EASE }
      ),
      sheet.animate([{ backgroundColor: "rgba(0,0,0,0)" }, { backgroundColor: "rgba(0,0,0,1)" }], { duration: 300, easing: "ease-out" }),
      $("npFullBackdrop").parentElement.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: "ease-out" }),
    ];
    sheet.querySelectorAll(".np-stagger, .np-full-head").forEach((el, i) => {
      anim.push(el.animate(
        [{ opacity: 0, transform: "translateY(26px)" }, { opacity: 1, transform: "none" }],
        { duration: 420, delay: 90 + i * 35, easing: EASE, fill: "backwards" }
      ));
    });
    anim[0].onfinish = () => sheet.classList.remove("opening");
  }

  function close() {
    if (!isOpen() || sheet.classList.contains("closing")) return;
    closeMenu();
    if (lyricsMode) exitLyrics(false, true);
    const finish = () => {
      sheet.classList.add("hidden");
      sheet.classList.remove("closing");
      sheet.style.transform = "";
      document.body.classList.remove("np-full-open");
      anim = null;
    };
    const to = barCoverRect();
    if (reduced.matches || !to || !sheet.animate) return finish();
    if (anim) anim.forEach((a) => a.cancel());
    sheet.classList.add("closing");
    const from = ui.cover.getBoundingClientRect();
    const dragY = dragOffset;
    const coverTo = coverFlip(to, { left: from.left, top: from.top - dragY, width: from.width, height: from.height });
    const radius = 10 / Math.max(0.05, to.width / from.width);
    anim = [
      ui.cover.animate(
        [{ transform: "none", borderRadius: "0px" }, { transform: coverTo, borderRadius: `${radius}px` }],
        { duration: 420, easing: EASE, fill: "forwards" }
      ),
      ui.uiWrap.animate([{ opacity: 1 }, { opacity: 0, transform: "translateY(40px)" }], { duration: 220, easing: "ease-in", fill: "forwards" }),
      $("npFullBackdrop").parentElement.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: "ease-in", fill: "forwards" }),
      sheet.animate([{ backgroundColor: "rgba(0,0,0,1)" }, { backgroundColor: "rgba(0,0,0,0)" }], { duration: 380, easing: "ease-in", fill: "forwards" }),
    ];
    anim[0].onfinish = () => {
      anim.forEach((a) => a.cancel());
      finish();
    };
  }
  /* --- Songtext im Vollbild ---
     Der vorhandene Songtext (player.js: Laden, Wort-fuer-Wort-Leuchten,
     Sync-Feinjustierung, Tippen springt zur Stelle) wird nicht nachgebaut,
     sondern sein Textbereich zieht fuer die Dauer hierher um. Das Overlay
     selbst bleibt "offen", aber unsichtbar - so laufen Schleife und
     Waechter in player.js unveraendert weiter. */
  const lyricsOverlayEl = $("lyricsOverlay");
  const lyricsWrapEl = $("lyricsBodyWrap");
  const lyricsHome = lyricsWrapEl ? lyricsWrapEl.parentElement : null;
  let lyricsMode = false;
  function recenterLyrics() {
    if (typeof lyricsActiveIdx !== "undefined" && typeof updateLyricsHighlight === "function") {
      lyricsActiveIdx = -2;
      updateLyricsHighlight();
    }
  }
  function enterLyrics() {
    if (lyricsMode || !lyricsWrapEl) return;
    if (typeof nowPlayingMeta === "undefined" || !nowPlayingMeta) return;
    lyricsMode = true;
    const from = ui.cover.getBoundingClientRect();
    ui.lyricsSlot.appendChild(lyricsWrapEl);
    lyricsOverlayEl.classList.add("embedded");
    sheet.classList.add("lyrics-mode");
    ui.lyricsBtn.classList.add("active");
    if (lyricsOverlayEl.classList.contains("hidden") && typeof openLyrics === "function") openLyrics();
    if (!reduced.matches && sheet.animate) {
      const to = ui.miniCover.getBoundingClientRect();
      if (to.width && from.width) {
        ui.miniCover.animate(
          [{ transform: coverFlip(from, to), borderRadius: `${8 / Math.max(0.05, from.width / to.width)}px`, opacity: 1 }, { transform: "none", opacity: 1 }],
          { duration: 520, easing: EASE }
        );
      }
      ui.art.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: "ease-out" });
      ui.lyricsSlot.animate([{ opacity: 0, transform: "translateY(30px)" }, { opacity: 1, transform: "none" }], { duration: 480, delay: 80, easing: EASE, fill: "backwards" });
      ui.mini.querySelectorAll(".np-full-mini-text, .np-round-btn").forEach((el) =>
        el.animate([{ opacity: 0, transform: "translateX(-12px)" }, { opacity: 1, transform: "none" }], { duration: 400, delay: 120, easing: EASE, fill: "backwards" })
      );
    }
    setTimeout(recenterLyrics, 60);
    setTimeout(recenterLyrics, 520);
  }
  function exitLyrics(fromOverlay, instant) {
    if (!lyricsMode) return;
    lyricsMode = false;
    const from = ui.miniCover.getBoundingClientRect();
    sheet.classList.remove("lyrics-mode");
    ui.lyricsBtn.classList.remove("active");
    if (lyricsHome) lyricsHome.appendChild(lyricsWrapEl);
    lyricsOverlayEl.classList.remove("embedded");
    if (!fromOverlay && typeof closeLyrics === "function") closeLyrics();
    if (!instant && !reduced.matches && sheet.animate) {
      const to = ui.cover.getBoundingClientRect();
      if (to.width && from.width) {
        ui.cover.animate([{ transform: coverFlip(from, to), borderRadius: `${8 / Math.max(0.05, from.width / to.width)}px` }, { transform: "none", borderRadius: "0px" }], { duration: 520, easing: EASE });
      }
      sheet.querySelectorAll(".np-full-meta, .np-full-upnext").forEach((el) =>
        el.animate([{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }], { duration: 380, delay: 120, easing: EASE, fill: "backwards" })
      );
    }
  }
  // Songtext anderswo geschlossen (Zurueck-Geste, Escape, Titelwechsel ohne Text)
  if (lyricsOverlayEl) new MutationObserver(() => {
    if (lyricsMode && lyricsOverlayEl.classList.contains("hidden")) exitLyrics(true);
  }).observe(lyricsOverlayEl, { attributes: true, attributeFilter: ["class"] });
  addEventListener("resize", () => { if (lyricsMode) setTimeout(recenterLyrics, 100); });

  window.ResonFullPlayer = { open, close, lyrics: (on) => (on ? enterLyrics() : exitLyrics(false)) };

  // Tippen auf Cover/Titel der Leiste (Handy). Capture-Phase, damit das
  // Cover nicht zusaetzlich den Visualizer oeffnet.
  bar.addEventListener("click", (e) => {
    if (!mobile.matches) return;
    if (e.target.closest("button, a, input, .pb-progress-wrap, .pb-volume-wrap")) return;
    if (!e.target.closest(".player-bar-left")) return;
    e.preventDefault();
    e.stopPropagation();
    open();
  }, true);

  $("npFullClose").addEventListener("click", () => close());

  /* Handy: der Songtext-Knopf der kleinen Leiste oeffnet den Songtext im
     Vollbild-Player (Cover klein oben, Text darunter) statt der alten Karte.
     Capture am Knopf selbst, damit der Umschalter aus player.js nicht
     zusaetzlich die Karte oeffnet. Am PC bleibt das Songtext-Fenster. */
  if (src.lyrics) src.lyrics.addEventListener("click", (e) => {
    if (!mobile.matches) return;
    if (typeof nowPlayingMeta === "undefined" || !nowPlayingMeta) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!isOpen()) {
      open();
      // erst wenn das Cover an seinem Platz ist, sonst startet der zweite
      // Uebergang von einer halben Position aus
      setTimeout(enterLyrics, reduced.matches ? 0 : 540);
    } else if (!lyricsMode) {
      enterLyrics();
    }
  }, true);

  /* Nach unten ziehen: Seite folgt dem Finger, ab ~22 % der Hoehe oder mit
     Schwung schliesst sie, sonst federt sie zurueck. */
  let startY = null, startT = 0, dragOffset = 0, dragActive = false;
  sheet.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1 || e.target.closest(".np-full-progress, .np-full-vol-wrap, .np-full-menu, .np-full-lyrics")) return;
    startY = e.touches[0].clientY;
    startT = performance.now();
    dragOffset = 0;
    dragActive = false;
  }, { passive: true });
  sheet.addEventListener("touchmove", (e) => {
    if (startY == null) return;
    const dy = e.touches[0].clientY - startY;
    if (!dragActive && dy > 10) dragActive = true;
    if (!dragActive) return;
    dragOffset = Math.max(0, dy);
    sheet.style.transform = `translateY(${dragOffset}px)`;
    sheet.style.transition = "none";
  }, { passive: true });
  sheet.addEventListener("touchend", () => {
    if (startY == null) return;
    const v = dragOffset / Math.max(1, performance.now() - startT);
    startY = null;
    sheet.style.transition = "";
    if (!dragActive) return;
    dragActive = false;
    if (dragOffset > window.innerHeight * 0.22 || (v > 0.6 && dragOffset > 40)) {
      close();
    } else {
      sheet.animate([{ transform: `translateY(${dragOffset}px)` }, { transform: "translateY(0)" }], { duration: 320, easing: EASE });
      sheet.style.transform = "";
    }
    dragOffset = 0;
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isOpen()) {
      if (!ui.menu.classList.contains("hidden")) closeMenu();
      else close();
      e.stopPropagation();
    }
  }, true);

  /* --- "Mehr"-Blatt --- */
  function openMenu() {
    ui.menu.classList.remove("hidden");
  }
  function closeMenu() {
    ui.menu.classList.add("hidden");
  }
  $("npFullMore").addEventListener("click", openMenu);
  ui.menu.addEventListener("click", (e) => { if (e.target === ui.menu) closeMenu(); });

  const proxy = (id, target, mode) => {
    const b = $(id);
    if (b && target) b.addEventListener("click", () => {
      target.click();
      if (mode === "close") close();
      else if (mode === "menu") { requestAnimationFrame(mirror); }
      else requestAnimationFrame(mirror);
    });
  };
  proxy("npFullPlay", src.play);
  proxy("npFullFav", src.like);
  proxy("npFullShuf2", src.shuffle);
  proxy("npFullRep2", src.repeat);
  { const hc = $("npFullHeadClose"); if (hc) hc.addEventListener("click", () => close()); }
  { const hm = $("npFullHeadMore"); if (hm) hm.addEventListener("click", () => openMenu()); }
  proxy("npFullPrev", src.prev);
  proxy("npFullNext", src.next);
  proxy("npFullShuffle", src.shuffle, "menu");
  proxy("npFullRepeat", src.repeat, "menu");
  proxy("npFullLike", src.like, "menu");
  // Songtext: bleibt im Vollbild, das Cover macht dem Text Platz
  ui.lyricsBtn.addEventListener("click", () => (lyricsMode ? exitLyrics(false) : enterLyrics()));
  $("npFullMiniMore").addEventListener("click", () => openMenu());
  proxy("npFullVideo", src.video, "close");
  // Warteschlange: eigener Modus im Vollbild (queue-full.js), kein Fenster
  const action = (id, fn) => { const b = $(id); if (b) b.addEventListener("click", () => { closeMenu(); fn(); }); };
  action("npFullRadio", () => window.ResonRadio && window.ResonRadio.toggle());
  action("npFullSound", () => window.ResonSound && window.ResonSound.open());
  action("npFullTags", () => window.ResonTagEditor && window.ResonTagEditor.openCurrent());
  const sleepBtn = $("npFullSleep");
  if (sleepBtn) sleepBtn.addEventListener("click", () => window.ResonSleep && window.ResonSleep.open());
  document.addEventListener("reson-sleep", (e) => {
    const left = e.detail && e.detail.label;
    ui.sleepBadge.textContent = left || "";
    sleepBtn.classList.toggle("active", !!left);
  });
  document.addEventListener("reson-radio", (e) => {
    $("npFullRadio").classList.toggle("active", !!(e.detail && e.detail.on));
  });

  const a = audio();
  if (a) ["play", "pause", "loadedmetadata", "seeked"].forEach((ev) => a.addEventListener(ev, () => { if (isOpen()) { mirror(); startLoop(); } }));
  window.addEventListener("resize", () => { if (isOpen()) startLoop(); });
  mobile.addEventListener("change", () => { if (!mobile.matches) close(); });
})();
