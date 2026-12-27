/* Bühnen-Modus. Wiedergabe, Songtext-Cache, Takt und Licht gehören weiter dem Player. */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const stage = $("resonStage"), cover = $("stageCover"), verse = $("stageVerse");
  const guest = window.ResonPartyGuest, light = window.ResonMusicLight;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const prefs = { delay: 0, pulse: 55, lyrics: true, light: true, spectrum: true };
  const toggles = { lyrics: $("stageText"), light: $("stageLight"), spectrum: $("stageSpectrum") };
  try {
    const saved = JSON.parse(localStorage.getItem("resonStage") || "{}");
    if ([30, 60, 180, 300].includes(saved.delay)) prefs.delay = saved.delay;
    if (Number.isFinite(saved.pulse)) prefs.pulse = Math.max(0, Math.min(100, saved.pulse));
    for (const key of Object.keys(toggles)) if (typeof saved[key] === "boolean") prefs[key] = saved[key];
  } catch (_) {}
  function save() {
    try { localStorage.setItem("resonStage", JSON.stringify(prefs)); } catch (_) {}
  }
  function renderOptions() {
    $("stagePulse").value = prefs.pulse;
    $("stagePulseValue").value = prefs.pulse + "%";
    $("stageDelay").value = prefs.delay;
    for (const [key, button] of Object.entries(toggles)) {
      button.setAttribute("aria-pressed", prefs[key]);
      document.querySelector('[data-stage-toggle="' + key + '"]').setAttribute("aria-pressed", prefs[key]);
    }
  }
  function toggle(key) {
    prefs[key] = !prefs[key];
    renderOptions();
    save();
    if (stage.open) {
      if (key === "lyrics") loadLines();
      else {
        light.setStage(stage, prefs);
        if (!track) light.demo();
      }
    }
  }
  for (const [key, button] of Object.entries(toggles)) button.onclick = () => toggle(key);
  document.querySelectorAll("[data-stage-toggle]").forEach(b => b.onclick = () => toggle(b.dataset.stageToggle));
  $("stagePulse").oninput = e => { prefs.pulse = Number(e.target.value); renderOptions(); save(); };
  $("stageDelay").onchange = e => { prefs.delay = Number(e.target.value); save(); schedule(); };
  renderOptions();

  const playing = () => guest.active ? guest.playing : !audioEl.paused;
  const position = () => guest.active ? guest.position : audioEl.currentTime;
  const duration = () => guest.active ? guest.duration : audioEl.duration;
  let track = null, trackKey = null, lyricsRequest = 0, lines = [], activeLine = -2, offset = 0;
  let lastTime = "", lastTick = 0, lastPlay = null, lastScale = "", impulse = 0;
  const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
  const animate = (el, frames, options) => reduced.matches ? null : el.animate(frames, { duration: 620, easing: EASE, fill: "backwards", ...options });
  let verseTop = 0, direction = 1;
  function centerLine(glide) {
    if (!stage.open || !lines.length) return;
    const target = verse.children[Math.max(0, activeLine)];
    if (!target) return;
    const height = $("stageLines").clientHeight;
    const middle = target.offsetTop + target.offsetHeight / 2;
    const top = Math.min(height * 0.18, height / 2 - middle);
    const delta = verseTop - Math.round(top);
    verseTop = Math.round(top);
    verse.style.transform = "translateY(" + verseTop + "px)";
    if (glide === true && Math.abs(delta) < height) glideLyricsLines(verse.children, Math.max(0, activeLine), delta);
  }
  new ResizeObserver(() => centerLine()).observe($("stageLines"));

  function syncLines(time) {
    if (!lines.length) return;
    const at = time + offset;
    let i = activeLine;
    if (i >= 0 && lines[i].t <= at && (!lines[i + 1] || lines[i + 1].t > at)) return;
    let lo = 0, hi = lines.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (lines[mid].t <= at) lo = mid + 1;
      else hi = mid;
    }
    i = lo - 1;
    if (activeLine === i) return;
    const glide = activeLine !== -2;
    if (lines[activeLine]) clearLyricsWipe(lines[activeLine].words);
    [...verse.children].forEach((el, n) => {
      el.classList.toggle("current", n === i);
      el.classList.toggle("leaving", glide && n === i - 1);
      el.style.setProperty("--fern", Math.min(5, Math.abs(n - i)));
    });
    activeLine = i;
    centerLine(glide);
  }

  async function loadLines() {
    const token = ++lyricsRequest;
    lines = [];
    activeLine = -2;
    verse.replaceChildren();
    verse.style.transform = "";
    stage.classList.remove("has-text", "static-text");
    $("stageLines").scrollTop = 0;
    if (!prefs.lyrics || !track?.title) return;
    offset = Number(loadLyricsSyncOffsetFor(track.title, track.artist)) || 0;
    try {
      // Bei Gästen nie fremde Dateinamen als lokale Bibliothekspfade verwenden.
      const result = await fetchLyricsData(guest.active ? "" : track.playlist, guest.active ? "" : track.file,
        track.title, track.artist, duration());
      if (token !== lyricsRequest || !stage.open || !result?.found) return;
      if (result.synced) lines = parseLrc(result.synced);
      if (lines.some(l => l.text)) {
        const fragment = document.createDocumentFragment();
        lines.forEach((line, i) => {
          const el = document.createElement(guest.active ? "p" : "button");
          line.words = buildLyricsLine(el, lines, i, false);
          if (!line.text) el.setAttribute("aria-label", t("Instrumental"));
          if (!guest.active) {
            el.type = "button";
            el.onclick = () => { audioEl.currentTime = Math.max(0, line.t - offset); updateTime(); };
          }
          fragment.append(el);
        });
        verse.append(fragment);
        stage.classList.add("has-text");
        syncLines(position());
        animate($("stageLines"), { opacity: [0, 1], translate: ["0 28px", "0 0"] }, { delay: 120 });
      } else if (result.lyrics?.trim()) {
        lines = [];
        verse.textContent = result.lyrics.trim();
        stage.classList.add("has-text", "static-text");
      } else lines = [];
    } catch (_) { /* Ohne Songtext bleibt das Cover zentriert. */ }
  }

  function updateTrack() {
    if (!stage.open) return;
    const item = guest.active ? guest.track : nowPlayingMeta;
    const key = guest.active ? item?.stream_url : item;
    if (key === trackKey && item?.cover === track?.cover) return;
    const swap = track && item && typeof trackKey !== "symbol" && item.title !== track.title;
    if (swap) changeRecord();
    trackKey = key;
    track = item;
    stage.classList.toggle("guest", guest.active);
    stage.classList.toggle("preview", !item);
    cover.classList.toggle("fallback", !item?.cover);
    cover.src = item?.cover || "icon.svg";
    $("stageTitle").textContent = item?.title || t("Bühnen-Modus");
    $("stageArtist").textContent = item?.artist || (item ? "" : t("Vorschau ohne Wiedergabe"));
    if (guest.active) $("stageGuest").textContent = $("pgSyncText").textContent;
    loadLines();
  }
  /* Songwechsel: das alte Cover zieht zur Seite weg, das neue kommt nach. */
  function changeRecord() {
    const x = 70 * direction;
    if (!reduced.matches) {
      const ghost = cover.cloneNode();
      ghost.removeAttribute("id");
      ghost.className = "stage-ghost";
      cover.after(ghost);
      ghost.animate({ opacity: [1, 0], translate: ["0 0", -x + "px 0"], scale: [1, 0.9] }, { duration: 420, easing: "cubic-bezier(0.4, 0, 0.6, 1)", fill: "forwards" })
        .finished.finally(() => ghost.remove());
    }
    animate(cover, { opacity: [0, 1], translate: [x + "px 0", "0 0"], scale: [0.9, 1] }, { delay: 90, duration: 720 });
    animate($("stageTitle"), { opacity: [0, 1], translate: ["0 16px", "0 0"] }, { delay: 160 });
    animate($("stageArtist"), { opacity: [0, 1], translate: ["0 16px", "0 0"] }, { delay: 210 });
    direction = 1;
  }

  const sky = stage.querySelector(".stage-sky");
  const paintSky = () => paintCoverSky(sky, cover.classList.contains("fallback") ? null : cover);
  cover.onload = () => { if (stage.open) paintSky(); };
  cover.onerror = () => {
    cover.classList.add("fallback");
    if (cover.getAttribute("src") !== "icon.svg") cover.src = "icon.svg";
  };

  function updateTime() {
    if (!stage.open) return;
    updateTrack();
    const time = position() || 0, total = duration();
    const valid = isFinite(total) && total > 0;
    const seek = $("stageSeek");
    const amount = valid ? Math.min(1000, Math.round(1000 * time / total)) : 0;
    if (seek.valueAsNumber !== amount) {
      seek.value = amount;
      seek.style.setProperty("--played", amount / 10 + "%");
    }
    if (seek.disabled !== (guest.active || !valid)) seek.disabled = guest.active || !valid;
    const stamp = Math.floor(time) + "/" + Math.floor(total);
    if (stamp !== lastTime) {
      lastTime = stamp;
      $("stageElapsed").textContent = fmtTime(time);
      $("stageDuration").textContent = valid ? fmtTime(total) : "–:––";
      seek.setAttribute("aria-valuetext", fmtTime(time));
    }
    if (lastPlay !== playing()) {
      lastPlay = playing();
      const play = $("stagePlay");
      play.innerHTML = icon(lastPlay ? "pause" : "play");
      if (play.firstElementChild) animate(play.firstElementChild, { scale: [0.6, 1], opacity: [0.2, 1] }, { duration: 260 });
      play.title = t(lastPlay ? "Pause" : "Abspielen");
      play.setAttribute("aria-label", play.title);
      stage.classList.toggle("paused", !lastPlay);
      if (!lastPlay) stage.classList.remove("quiet");
      else showControls();
    }
    showNext(valid && !guest.active && total > 60 && total - time < 18 && total - time > 1);
    syncLines(time);
    if (lines[activeLine]) wipeLyricsWords(lines[activeLine].words, time + offset);
  }
  let nextShown = false, lastFrame = 0;
  function showNext(on) {
    if (on === nextShown) return;
    const next = on ? peekNextEntry() : null;
    const item = next && (next.entry || playingPlaylist?.tracks[next.index]);
    if (on && !item) return;
    nextShown = on;
    const box = $("stageNextUp");
    if (item) {
      box.querySelector("img").src = coverFor(item);
      box.querySelector("b").textContent = [item.title, item.artist].filter(Boolean).join(" · ");
    }
    box.classList.toggle("show", on);
  }
  // Eigene Funktion: die Woerter laufen mit voller Bildrate, der Rest nicht.
  function words() {
    if (lines[activeLine]) wipeLyricsWords(lines[activeLine].words, position() + offset);
  }
  function frame(beat) {
    const now = performance.now();
    if (!beat || now - lastTick >= 65) { lastTick = now; updateTime(); }
    const movement = beat && !reduced.matches && prefs.pulse;
    // Nach Zeit statt pro Bild: sonst klingt der Schlag bei 165 FPS sofort ab.
    impulse = movement ? Math.max(beat.hit ? beat.hitLevel : 0, impulse * Math.pow(0.88, Math.min(120, now - lastFrame) / 33)) : 0;
    lastFrame = now;
    const scale = movement ? (1 + prefs.pulse * (beat.level * 0.00032 + impulse * 0.00042)).toFixed(3) : "1";
    if (scale === lastScale) return;
    lastScale = scale;
    cover.style.transform = "scale(" + scale + ")";
  }
  $("stageSeek").oninput = e => {
    if (!guest.active && Number.isFinite(audioEl.duration)) {
      audioEl.currentTime = e.target.valueAsNumber * audioEl.duration / 1000;
      updateTime();
    }
  };
  for (const action of ["Prev", "Play", "Next"]) {
    $("stage" + action).onclick = () => { if (!guest.active) { direction = action === "Prev" ? -1 : 1; $("pb" + action).click(); } };
  }
  /* Zufall, Wiederholen und Lautstärke: die Player-Leiste führt, die Bühne
     zeigt ihren Stand - so stimmt beides, egal wo man klickt. */
  $("stageShuffle").onclick = () => $("pbShuffle").click();
  $("stageRepeat").onclick = () => $("pbRepeat").click();
  $("stageMute").onclick = toggleMute;
  $("stageVolume").oninput = e => applyVolume(e.target.valueAsNumber / 100);
  stage.querySelector(".stage-volume").addEventListener("wheel", e => {
    e.preventDefault();
    nudgeVolume(e.deltaY < 0 ? 0.02 : -0.02);
  }, { passive: false });
  function syncToggles() {
    $("stageShuffle").setAttribute("aria-pressed", String(isShuffle));
    $("stageRepeat").setAttribute("aria-pressed", String(repeatMode === "one"));
    const percent = Math.round(volumePos * 100), slider = $("stageVolume");
    slider.value = percent;
    slider.style.setProperty("--played", percent + "%");
    for (const [id, name] of [["stageRepeat", repeatMode === "one" ? "repeat-one" : "repeat"], ["stageMute", percent === 0 ? "volume-x" : percent < 50 ? "volume-1" : "volume-2"]]) {
      if ($(id).dataset.icon === name) continue;
      $(id).dataset.icon = name;
      $(id).innerHTML = window.icon(name);
    }
  }
  for (const id of ["pbShuffle", "pbRepeat", "pbVolumeWrap"]) {
    new MutationObserver(syncToggles).observe($(id), { attributes: true, attributeFilter: ["class", "data-mode", "aria-valuenow"] });
  }
  syncToggles();
  // Player und Party können auch im pausierten Zustand den Titel wechseln.
  new MutationObserver(updateTime).observe($("pbTitle"), { childList: true, subtree: true, characterData: true });
  new MutationObserver(() => {
    if (!stage.open) return;
    if (stage.classList.contains("guest") && !guest.active) { close(); return; }
    updateTime();
    if (guest.active) $("stageGuest").textContent = $("pgSyncText").textContent;
  }).observe($("partyGuestBar"), { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  for (const ev of ["play", "pause", "seeked", "loadedmetadata", "emptied"]) audioEl.addEventListener(ev, updateTime);

  // Automatik ist opt-in. Beim Bearbeiten und in anderen Dialogen nie übernehmen.
  let timer = 0, lastInput = 0, hideTimer = 0;
  const busy = ".modal-overlay:not(.hidden), .reson-sheet:not(.hidden), .sidebar-tool-popover:not(.hidden), " +
    "#videoOverlay:not(.hidden), #downloaderOverlay:not(.hidden), .upd-overlay.is-open, dialog[open]";
  function schedule() {
    clearTimeout(timer);
    timer = 0;
    lastInput = performance.now();
    if (prefs.delay && !stage.open && !document.hidden) timer = setTimeout(checkIdle, prefs.delay * 1000);
  }
  function checkIdle() {
    const wait = prefs.delay * 1000 - (performance.now() - lastInput);
    if (wait > 0) { timer = setTimeout(checkIdle, wait); return; }
    if (!document.hasFocus() || !playing() || document.querySelector(busy) ||
      document.activeElement?.matches("textarea, input:not([type=range]), select, [contenteditable=true]")) {
      schedule();
      return;
    }
    open(false);
  }
  function showControls() {
    stage.classList.remove("quiet");
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      if (stage.open && playing() && !stage.querySelector(":focus-visible")) stage.classList.add("quiet");
    }, 4200);
  }
  function activity() {
    if (stage.open) showControls();
    else if (prefs.delay) lastInput = performance.now();
  }
  for (const type of ["pointermove", "pointerdown", "touchstart", "wheel", "keydown"]) {
    window.addEventListener(type, activity, { capture: true, passive: true });
  }
  /* Eigener Mauszeiger (nur Windows): den normalen zeichnet die Grafikkarte
     in einer eigenen Ebene, und die blieb im Vollbild auf einem gedrehten
     Monitor stehen - Reson kannte die Position, zu sehen war sie nicht.
     Dieser hier gehört zum Bild und kann nicht hängen bleiben. */
  const ownPointer = !!window.__TAURI__ && /Windows/.test(navigator.userAgent);
  const pointer = $("stagePointer");
  function placePointer(x, y) {
    pointer.classList.add("on");
    pointer.classList.toggle("over", !!document.elementFromPoint(x, y)?.closest("button, input, .lyrics-word, a"));
    pointer.style.transform = `translate(${x}px, ${y}px)`;
  }
  if (ownPointer) {
    stage.classList.add("own-pointer");
    window.addEventListener("pointermove", (e) => {
      if (!stage.open) return;
      if (e.pointerType === "mouse") placePointer(e.clientX, e.clientY);
      else pointer.classList.remove("on");
    }, { capture: true, passive: true });
    document.documentElement.addEventListener("mouseleave", () => pointer.classList.remove("on"));
  }
  /* Kommen im Vollbild keine Mausbewegungen an, die Position direkt beim
     System holen und als Bewegung nachreichen. */
  let lastMove = 0, lastCursor = null, cursorTimer = 0;
  window.addEventListener("pointermove", (e) => { if (e.isTrusted) lastMove = performance.now(); }, { capture: true, passive: true });
  async function watchCursor() {
    clearTimeout(cursorTimer);
    const api = window.__TAURI__?.window;
    if (!stage.open || !api?.cursorPosition || document.documentElement.classList.contains("os-android")) { lastCursor = null; return; }
    let wait = 400;
    try {
      const at = await api.cursorPosition();
      const moved = !!lastCursor && Math.abs(at.x - lastCursor.x) + Math.abs(at.y - lastCursor.y) > 2;
      lastCursor = at;
      const lost = moved && performance.now() - lastMove > 500;
      if (lost || !pointer.classList.contains("on")) {
        const origin = await api.getCurrentWindow().innerPosition();
        const clientX = (at.x - origin.x) / devicePixelRatio, clientY = (at.y - origin.y) / devicePixelRatio;
        if (clientX < 0 || clientY < 0 || clientX >= innerWidth || clientY >= innerHeight) pointer.classList.remove("on");
        else {
          // Auch ohne Bewegung zeigen: beim Öffnen und nach falschem "Maus weg".
          if (ownPointer) placePointer(clientX, clientY);
          if (lost) {
            stage.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerType: "mouse", clientX, clientY }));
            wait = 30; // solange es hakt, flüssig nachführen
          }
        }
      }
    } catch (_) { wait = 2000; }
    if (stage.open) cursorTimer = setTimeout(watchCursor, wait);
  }
  document.addEventListener("visibilitychange", schedule);
  window.addEventListener("focus", schedule);
  schedule();

  // Desktop-Tauri kann auch ohne Nutzergeste ins Vollbild. Browser brauchen
  // dafür einen Klick. Ein bereits bestehendes Vollbild gehört nicht der Bühne.
  let ownsBrowser = false, nativeWindow = null, nativeTask = Promise.resolve();
  function enterFullscreen(manual) {
    const api = window.__TAURI__?.window;
    if (api?.getCurrentWindow && !document.documentElement.classList.contains("os-android")) {
      nativeTask = nativeTask.then(async () => {
        const win = api.getCurrentWindow();
        if (stage.open && !await win.isFullscreen()) {
          await win.setFullscreen(true);
          nativeWindow = win;
          // Selten bleibt unter Windows die Fensterleiste stehen: dann noch einmal.
          await new Promise(r => setTimeout(r, 300));
          const monitor = ownPointer && stage.open && await api.currentMonitor();
          if (monitor && (await win.innerSize()).height < monitor.size.height) {
            await win.setFullscreen(false);
            await win.setFullscreen(true);
          }
        }
      }).catch(() => {});
    } else if (manual && !document.fullscreenElement && document.fullscreenEnabled) {
      document.documentElement.requestFullscreen().then(() => {
        ownsBrowser = true;
        if (!stage.open) exitFullscreen();
      }).catch(() => {});
    }
  }
  function exitFullscreen() {
    nativeTask = nativeTask.then(async () => {
      const win = nativeWindow;
      nativeWindow = null;
      if (win) await win.setFullscreen(false);
    }).catch(() => {});
    if (ownsBrowser && document.fullscreenElement === document.documentElement) document.exitFullscreen().catch(() => {});
    ownsBrowser = false;
  }
  document.addEventListener("fullscreenchange", () => {
    if (ownsBrowser && !document.fullscreenElement) close();
  });
  function open(manual) {
    if (closing) finishClose();
    if (stage.open) return;
    clearTimeout(timer);
    const small = document.getElementById("pbCover").getBoundingClientRect();
    stage.showModal();
    enterFullscreen(manual);
    trackKey = Symbol();
    lastPlay = null;
    light.setStage(stage, prefs);
    updateTime();
    if (!track) light.demo();
    startSmoothProgress();
    showControls();
    watchCursor();
    // Nicht den Schliessen-Knopf: dessen Fokusring verhinderte das Ausblenden.
    stage.focus({ preventScroll: true });
    // Das Cover fliegt aus der Player-Leiste auf die Buehne.
    const big = cover.getBoundingClientRect();
    const x = small.left + small.width / 2 - big.left - big.width / 2, y = small.top + small.height / 2 - big.top - big.height / 2;
    if (small.width && big.width) animate(cover, { translate: [x + "px " + y + "px", "0 0"], scale: [small.width / big.width, 1] }, { duration: 760 });
    animate(sky, { opacity: [0, 1] }, { duration: 900, easing: "ease-out" });
    for (const [i, el] of [$("stageTitle"), $("stageArtist"), stage.querySelector(".stage-transport"), stage.querySelector(".stage-head")].entries())
      animate(el, { opacity: [0, 1], translate: [i === 3 ? "0 -16px" : "0 22px", "0 0"] }, { delay: 180 + i * 60 });
  }
  let closing = 0;
  function close() {
    if (!stage.open || closing) return;
    if (reduced.matches) { finishClose(); return; }
    stage.classList.add("closing");
    animate(cover, { scale: [1, 0.94] }, { duration: 220, fill: "forwards", id: "zu" });
    closing = setTimeout(finishClose, 200);
  }
  function finishClose() {
    clearTimeout(closing);
    closing = 0;
    stage.classList.remove("closing");
    cover.getAnimations().forEach(a => a.id === "zu" && a.cancel());
    showNext(false);
    sky.replaceChildren();
    clearTimeout(hideTimer);
    exitFullscreen();
    stage.close();
    stage.classList.remove("quiet");
    ++lyricsRequest;
    lines = [];
    track = null;
    verse.replaceChildren();
    light.setStage(null, null);
    frame(null);
    schedule();
  }
  document.querySelectorAll("[data-stage-open]").forEach(b => b.addEventListener("click", () => open(true)));
  $("stageClose").onclick = close;
  stage.addEventListener("cancel", e => { e.preventDefault(); close(); });
  window.addEventListener("keydown", e => {
    if (!stage.open) return;
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopImmediatePropagation();
      close();
    } else if (guest.active || (e.key === " " && e.target.tagName === "BUTTON")) {
      e.stopPropagation();
    }
  }, true);
  stage.addEventListener("focusin", showControls);
  window.ResonStage = { get active() { return stage.open; }, frame, words, close };
})();
