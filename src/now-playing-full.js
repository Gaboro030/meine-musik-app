/* ===== Vollbild-Player (Handy) =====
   Tippen auf die Player-Leiste (nicht auf ihre Knoepfe) oeffnet eine
   ganze Seite mit grossem Cover, Titel, Merken/Songtext, Fortschritt und
   grosser Steuerung - wie bei grossen Musik-Apps.

   Bewusst keine eigene Wiedergabelogik: jeder Knopf klickt den passenden
   Knopf der Leiste, und der Zustand (Titel, Cover, Play/Pause, Zufall,
   Wiederholen, Merken) wird von dort gespiegelt. So kann nichts
   auseinanderlaufen. Die Fortschrittslinie liest audioEl direkt und
   bewegt sich nur, solange die Seite offen ist und gespielt wird. */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const sheet = $("npFull");
  const bar = document.querySelector(".player-bar");
  if (!sheet || !bar) return;

  const mobile = window.matchMedia("(max-width: 900px) and (pointer: coarse), (max-height: 500px) and (pointer: coarse)");
  const src = {
    title: $("pbTitle"), artist: $("pbArtist"), cover: $("pbCover"), play: $("pbPlay"),
    prev: $("pbPrev"), next: $("pbNext"), shuffle: $("pbShuffle"), repeat: $("pbRepeat"),
    like: $("pbLike"), lyrics: $("pbLyrics"), video: $("pbVideo"), queue: $("pbQueue"),
  };
  const ui = {
    title: $("npFullTitle"), artist: $("npFullArtist"), cover: $("npFullCover"), play: $("npFullPlay"),
    shuffle: $("npFullShuffle"), repeat: $("npFullRepeat"), like: $("npFullLike"), video: $("npFullVideo"),
    context: $("npFullContext"), upNext: $("npFullUpNextText"),
    wrap: $("npFullProgress"), track: $("npFullTrack"), fill: $("npFullFill"), dot: $("npFullDot"),
    cur: $("npFullCur"), dur: $("npFullDur"),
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
    if (btn.dataset.icon === name) return;
    btn.dataset.icon = name;
    const first = btn.firstElementChild;
    if (first && first.classList.contains("ic")) first.remove();
    if (window.hydrateIcons) window.hydrateIcons(btn.parentElement);
  }
  function mirror() {
    ui.title.textContent = src.title.textContent;
    ui.artist.textContent = src.artist.textContent;
    if (src.cover.src && ui.cover.src !== src.cover.src) ui.cover.src = src.cover.src;
    const playing = src.play.dataset.state === "pause";
    setIcon(ui.play, playing ? "pause" : "play");
    ui.play.setAttribute("aria-label", playing ? tr("Pausieren") : tr("Abspielen"));
    ui.shuffle.classList.toggle("active", src.shuffle.classList.contains("active"));
    const mode = src.repeat.dataset.mode || "off";
    ui.repeat.classList.toggle("active", mode === "one");
    ui.repeat.title = src.repeat.title;
    setIcon(ui.repeat, mode === "one" ? "repeat-one" : "repeat");
    ui.like.classList.toggle("active", src.like.classList.contains("active"));
    ui.video.classList.toggle("hidden", src.video.classList.contains("hidden"));
    const pl = typeof nowPlayingMeta !== "undefined" && nowPlayingMeta ? nowPlayingMeta.playlist : "";
    ui.context.textContent = pl || "";
    const nextUp = $("pbNextUp");
    ui.upNext.textContent = nextUp && nextUp.textContent ? nextUp.textContent : tr("Als Nächstes");
    if (playing) startLoop();
  }
  const mo = new MutationObserver(() => { if (isOpen()) mirror(); });
  [src.title, src.artist, src.cover, src.play, src.shuffle, src.repeat, src.like, src.video].forEach((el) =>
    el && mo.observe(el, { attributes: true, childList: true, characterData: true, subtree: true })
  );

  /* --- Fortschritt --- */
  let dragging = false;
  let previewPct = null;
  function paint(pct) {
    pct = Math.max(0, Math.min(1, pct || 0));
    ui.fill.style.transform = `scaleX(${pct})`;
    ui.dot.style.transform = `translate(-50%, -50%) translateX(${pct * ui.track.clientWidth}px)`;
    ui.wrap.setAttribute("aria-valuenow", String(Math.round(pct * 100)));
  }
  let raf = 0;
  function frame() {
    raf = 0;
    const a = audio();
    if (!a || !isOpen() || document.hidden) return;
    const d = a.duration;
    if (isFinite(d) && d > 0) {
      const pct = previewPct != null ? previewPct : a.currentTime / d;
      paint(pct);
      ui.cur.textContent = fmt(pct * d);
      ui.dur.textContent = fmt(d);
    }
    if (!a.paused || dragging) raf = requestAnimationFrame(frame);
  }
  function startLoop() {
    if (!raf && isOpen()) raf = requestAnimationFrame(frame);
  }
  if (typeof attachDragSlider === "function") {
    attachDragSlider({
      wrap: ui.wrap,
      track: ui.track,
      onStart: () => { dragging = true; startLoop(); },
      onPreview: (pct) => { previewPct = pct; startLoop(); },
      onCommit: (pct) => {
        dragging = false;
        const a = audio();
        if (pct !== null && a && a.duration) a.currentTime = pct * a.duration;
        previewPct = null;
        startLoop();
      },
    });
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

  /* --- Oeffnen / Schliessen --- */
  function open() {
    mirror();
    sheet.classList.remove("hidden");
    document.body.classList.add("np-full-open");
    startLoop();
  }
  function close() {
    sheet.classList.add("hidden");
    document.body.classList.remove("np-full-open");
  }
  window.ResonFullPlayer = { open, close };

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

  $("npFullClose").addEventListener("click", close);
  // Nach unten wischen schliesst (wie ein Blatt).
  let startY = null;
  sheet.addEventListener("touchstart", (e) => {
    if (e.target.closest(".np-full-progress")) return;
    startY = e.touches[0].clientY;
  }, { passive: true });
  sheet.addEventListener("touchend", (e) => {
    if (startY == null) return;
    const dy = e.changedTouches[0].clientY - startY;
    startY = null;
    if (dy > 90) close();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isOpen()) { close(); e.stopPropagation(); }
  }, true);

  const proxy = (id, target, thenClose) => {
    const b = $(id);
    if (b && target) b.addEventListener("click", () => {
      target.click();
      if (thenClose) close();
      else requestAnimationFrame(mirror);
    });
  };
  proxy("npFullPlay", src.play);
  proxy("npFullPrev", src.prev);
  proxy("npFullNext", src.next);
  proxy("npFullShuffle", src.shuffle);
  proxy("npFullRepeat", src.repeat);
  proxy("npFullLike", src.like);
  proxy("npFullLyrics", src.lyrics, true);
  proxy("npFullVideo", src.video, true);
  proxy("npFullQueue", src.queue, true);
  proxy("npFullUpNext", src.queue, true);

  const a = audio();
  if (a) ["play", "pause", "loadedmetadata", "seeked"].forEach((ev) => a.addEventListener(ev, () => { if (isOpen()) { mirror(); startLoop(); } }));
  window.addEventListener("resize", () => { if (isOpen()) startLoop(); });
  mobile.addEventListener("change", () => { if (!mobile.matches) close(); });
})();
