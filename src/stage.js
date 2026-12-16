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
  function centerLine() {
    if (!stage.open || !lines.length) return;
    const target = verse.children[Math.max(0, activeLine)];
    if (!target) return;
    const height = $("stageLines").clientHeight;
    const middle = target.offsetTop + target.offsetHeight / 2;
    const top = Math.min(height * 0.18, height / 2 - middle);
    verse.style.transform = "translateY(" + Math.round(top) + "px)";
  }
  new ResizeObserver(centerLine).observe($("stageLines"));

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
    verse.children[activeLine]?.classList.remove("current");
    activeLine = i;
    verse.children[i]?.classList.add("current");
    centerLine();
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
        lines.forEach(line => {
          const el = document.createElement(guest.active ? "p" : "button");
          el.textContent = line.text || "♪";
          if (!guest.active) {
            el.type = "button";
            el.onclick = () => { audioEl.currentTime = Math.max(0, line.t - offset); updateTime(); };
          }
          fragment.append(el);
        });
        verse.append(fragment);
        stage.classList.add("has-text");
        syncLines(position());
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
      play.title = t(lastPlay ? "Pause" : "Abspielen");
      play.setAttribute("aria-label", play.title);
      stage.classList.toggle("paused", !lastPlay);
      if (!lastPlay) stage.classList.remove("quiet");
      else showControls();
    }
    syncLines(time);
  }
  function frame(beat) {
    const now = performance.now();
    if (!beat || now - lastTick >= 65) { lastTick = now; updateTime(); }
    const movement = beat && !reduced.matches && prefs.pulse;
    impulse = movement ? Math.max(beat.hit ? beat.hitLevel : 0, impulse * 0.88) : 0;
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
    $("stage" + action).onclick = () => { if (!guest.active) $("pb" + action).click(); };
  }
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
    if (stage.open) return;
    clearTimeout(timer);
    stage.showModal();
    enterFullscreen(manual);
    trackKey = Symbol();
    lastPlay = null;
    light.setStage(stage, prefs);
    updateTime();
    if (!track) light.demo();
    startSmoothProgress();
    showControls();
    $("stageClose").focus({ preventScroll: true });
  }
  function close() {
    if (!stage.open) return;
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
  window.ResonStage = { get active() { return stage.open; }, frame, close };
})();
