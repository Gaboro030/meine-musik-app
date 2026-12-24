/* ===== Settings: App-Symbol =====
   Logo passend zum Theme oder fest dunkel/hell - die Arbeit macht logo.js
   (laedt nach player.js, deshalb erst beim Klick nachsehen). */
const appIconSwitch = document.getElementById("appIconSwitch");
if (appIconSwitch) {
  appIconSwitch.addEventListener("click", (e) => {
    const btn = e.target.closest(".app-icon-choice");
    if (btn && window.ResonLogo) window.ResonLogo.setChoice(btn.dataset.appIcon);
  });
}

/* ===== Settings: Dynamic Glow toggle ===== */
const GLOW_ENABLED_KEY = "glowEnabled";
let glowEnabled = localStorage.getItem(GLOW_ENABLED_KEY) !== "0";

function setGlowEnabled(enabled) {
  glowEnabled = enabled;
  localStorage.setItem(GLOW_ENABLED_KEY, enabled ? "1" : "0");
  glowToggleSwitch.classList.toggle("active", enabled);
  glowToggleSwitch.setAttribute("aria-checked", String(enabled));
  if (enabled) {
    updateAmbientGlow(lastCoverSrc);
  } else {
    // Cover-Farbverlauf auf Player/Playlist gehört zum selben Feature -
    // aus heißt komplett aus, zurück zur reinen Theme-Optik.
    document.body.classList.remove("has-dynamic-colors");
  }
}

function toggleGlow() {
  setGlowEnabled(!glowEnabled);
}

glowToggleSwitch.addEventListener("click", () => setGlowEnabled(!glowEnabled));
glowToggleSwitch.classList.toggle("active", glowEnabled);
glowToggleSwitch.setAttribute("aria-checked", String(glowEnabled));

/* ===== Vollbild-Visualizer =====
   AnalyserNode sitzt im initAudioGraph()-Graph (nach masterGain, vor
   audioCtx.destination) - erfasst also automatisch beide Crossfade-
   Elemente. Reines Canvas-2D, kein extra Rendering-Framework nötig für
   einen simplen Frequenzbalken-Look. */
const visualizerOverlay = document.getElementById("visualizerOverlay");
const visualizerCanvas = document.getElementById("visualizerCanvas");
const visualizerCover = document.getElementById("visualizerCover");
const visualizerTitle = document.getElementById("visualizerTitle");
const visualizerArtist = document.getElementById("visualizerArtist");
const visualizerCloseBtn = document.getElementById("visualizerCloseBtn");
const visualizerCtx = visualizerCanvas.getContext("2d");
let visualizerRafId = null;

function drawVisualizerFrame() {
  const w = visualizerCanvas.width;
  const h = visualizerCanvas.height;
  visualizerCtx.clearRect(0, 0, w, h);

  if (visualizerAnalyser) {
    const data = new Uint8Array(visualizerAnalyser.frequencyBinCount);
    visualizerAnalyser.getByteFrequencyData(data);
    const barCount = data.length;
    const gap = 4;
    const barWidth = w / barCount - gap;
    // Gemerkte Themenfarbe statt getComputedStyle in jedem Bild (60x/s
    // eine Stilberechnung); wird beim Themenwechsel verworfen.
    const accent = eqCurvePalette().accent;
    for (let i = 0; i < barCount; i++) {
      const pct = data[i] / 255;
      const barHeight = Math.max(3, pct * h * 0.85);
      const x = i * (barWidth + gap);
      const grad = visualizerCtx.createLinearGradient(0, h - barHeight, 0, h);
      grad.addColorStop(0, accent);
      grad.addColorStop(1, "rgba(255,255,255,0.15)");
      visualizerCtx.fillStyle = grad;
      visualizerCtx.fillRect(x, h - barHeight, barWidth, barHeight);
    }
  }

  visualizerRafId = visualizerOverlay.classList.contains("hidden") ? null : 1;
  if (visualizerRafId) visualizerPacer.next(drawVisualizerFrame);
}

const visualizerPacer = fpsPacer();
function resizeVisualizerCanvas() {
  visualizerCanvas.width = visualizerCanvas.clientWidth * (window.devicePixelRatio || 1);
  visualizerCanvas.height = visualizerCanvas.clientHeight * (window.devicePixelRatio || 1);
}

function setVisualizerMeta() {
  visualizerTitle.textContent = nowPlayingMeta.title;
  visualizerArtist.textContent = nowPlayingMeta.artist || t("Unbekannter Interpret");
  visualizerCover.src = coverFor({ cover: nowPlayingMeta.cover });
}

function openVisualizer() {
  if (!nowPlayingMeta) {
    showToast(t("Gerade wird kein Titel abgespielt."));
    return;
  }
  initAudioGraph();
  setVisualizerMeta();
  visualizerOverlay.classList.remove("hidden");
  resizeVisualizerCanvas();
  if (visualizerRafId === null) { visualizerRafId = 1; visualizerPacer.next(drawVisualizerFrame); }
}

// Songwechsel bei offenem Vollbild-Visualizer - die Balken laufen (Analyser
// ist live) weiter, aber Titel/Interpret/Cover blieben bisher auf dem Song
// stehen, der beim Öffnen lief. Gleicher Fix wie beim Songtext-Overlay.
function refreshVisualizerIfOpen() {
  if (visualizerOverlay.classList.contains("hidden") || !nowPlayingMeta) return;
  setVisualizerMeta();
}

function closeVisualizer() {
  visualizerOverlay.classList.add("hidden");
  if (visualizerRafId !== null) {
    visualizerPacer.cancel();
    visualizerRafId = null;
  }
}

pbCover.addEventListener("click", openVisualizer);
visualizerCloseBtn.addEventListener("click", closeVisualizer);
visualizerOverlay.addEventListener("click", (e) => {
  if (e.target === visualizerOverlay) closeVisualizer();
});
window.addEventListener("resize", () => {
  if (!visualizerOverlay.classList.contains("hidden")) resizeVisualizerCanvas();
});

/* ===== Video-Ansicht fuer mp4-Downloads =====
   Normalerweise laeuft auch ein mp4-Download einfach ueber das <audio>-
   Element (Browser koennen die Audiospur eines Videos problemlos darueber
   abspielen) - nur ohne sichtbares Bild. Diese Ansicht schaltet kurz auf
   ein eigenes <video>-Element um (Position uebernommen, audioEl pausiert,
   damit nicht beides gleichzeitig Ton ausgibt) und beim Schliessen wieder
   zurueck. */
const pbVideo = document.getElementById("pbVideo");
const videoOverlay = document.getElementById("videoOverlay");
const videoPlayerEl = document.getElementById("videoPlayerEl");
const videoCloseBtn = document.getElementById("videoCloseBtn");
let videoWasPlaying = false;
// true waehrend ein Video aus der Suche/Discover ohne Download angesehen
// wird (openVideoPreview) - dann gehoert videoPlayerEl zu keinem lokalen
// Track, closeVideoView() darf currentTime also NICHT auf audioEl
// zurueckschreiben (wuerde die Position des laufenden Songs verstellen).
let videoIsPreview = false;

function isCurrentTrackVideo() {
  return !!(nowPlayingMeta && nowPlayingMeta.file && nowPlayingMeta.file.toLowerCase().endsWith(".mp4"));
}
// Button gilt jetzt für JEDEN laufenden Track, nicht nur lokale mp4-
// Downloads: ohne lokales Video wird stattdessen live nach dem passenden
// YouTube-Video gesucht (siehe openVideoView) - "auch bei heruntergeladenen
// [MP3s]" sollte der Button funktionieren, nicht nur verschwinden.
/* Reson ist nur fuer Musik: keine Video-Ansicht mehr. Der Knopf bleibt im
   DOM (andere Teile spiegeln ihn), wird aber nie gezeigt. */
function updateVideoButtonVisibility() {
  pbVideo.classList.add("hidden");
}

/* Bei einem lokalen mp4-Download: sofort umschalten, kein Netzwerk nötig
   (bestehendes Verhalten). Bei jedem anderen Track (z.B. als MP3
   heruntergeladen): Titel+Interpret über dieselbe Online-Suche wie die
   Suchleiste jagen und das erste Ergebnis als Live-Vorschau öffnen -
   dieselbe Stream-Auflösung wie bei den Discover-/Suchergebnis-Karten. */
async function openVideoView() {
  if (!nowPlayingMeta) return;
  if (isCurrentTrackVideo()) {
    videoIsPreview = false;
    videoWasPlaying = !audioEl.paused;
    audioEl.pause();
    videoPlayerEl.src = nowPlayingMeta.stream_url;
    videoPlayerEl.currentTime = audioEl.currentTime;
    videoOverlay.classList.remove("hidden");
    videoPlayerEl.play().catch(() => {});
    return;
  }
  try {
    const q = `${nowPlayingMeta.title} ${nowPlayingMeta.artist || ""}`.trim();
    const res = await fetch(`/api/library/search-online?q=${encodeURIComponent(q)}`);
    const data = await res.json();
    const hit = (data.results || [])[0];
    if (!hit) throw new Error(t("Kein passendes Video gefunden."));
    await openVideoPreview(hit.video_id, nowPlayingMeta.title);
  } catch (err) {
    showToast(err.message || t("Kein passendes Video gefunden."));
  }
}

/* Video direkt aus Suche/Discover ansehen, ohne es vorher über den
   Downloader herunterzuladen: holt sich eine kurzlebige, direkt
   abspielbare Stream-URL von yt-dlp (-g, kein Download) und spielt sie im
   selben Overlay wie lokale mp4-Tracks ab. Desktop-only (siehe
   get_stream_url in commands.rs). */
async function openVideoPreview(videoId, title) {
  showToast(t('⏳ Lade Video „{title}" …', { title }));
  try {
    const res = await fetch("/api/library/video-stream-url", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ video_id: videoId }),
    });
    const data = await res.json();
    if (!res.ok || !data.url) throw new Error(data.error || t("Video konnte nicht geladen werden."));
    videoIsPreview = true;
    videoWasPlaying = !audioEl.paused;
    audioEl.pause();
    videoPlayerEl.src = data.url;
    videoOverlay.classList.remove("hidden");
    videoPlayerEl.play().catch(() => {});
  } catch (err) {
    showToast(err.message || t("Video konnte nicht geladen werden."));
  }
}

function closeVideoView() {
  if (!videoIsPreview) audioEl.currentTime = videoPlayerEl.currentTime;
  videoPlayerEl.pause();
  videoPlayerEl.removeAttribute("src");
  videoPlayerEl.load();
  videoOverlay.classList.add("hidden");
  if (videoWasPlaying) audioEl.play().catch(() => {});
  videoIsPreview = false;
}

// Songwechsel bei offener Video-Ansicht (lokales mp4 ODER Live-Vorschau aus
// der Suche) - das Overlay zeigte bisher stur das alte Video weiter, und ein
// spaeteres Schliessen haette sogar closeVideoView()'s
// "audioEl.currentTime = videoPlayerEl.currentTime" die Position des NEUEN,
// laengst eigenstaendig laufenden Tracks mit der alten Video-Abspielzeit
// ueberschrieben. Einfach schliessen, ohne audioEl anzufassen.
function closeVideoViewIfOpenForTrackChange() {
  if (videoOverlay.classList.contains("hidden")) return;
  videoPlayerEl.pause();
  videoPlayerEl.removeAttribute("src");
  videoPlayerEl.load();
  videoOverlay.classList.add("hidden");
  videoIsPreview = false;
}

pbVideo.addEventListener("click", openVideoView);
videoCloseBtn.addEventListener("click", closeVideoView);
videoOverlay.addEventListener("click", (e) => {
  if (e.target === videoOverlay) closeVideoView();
});

/* ===== Settings: Crossfade toggle ===== */
const CROSSFADE_ENABLED_KEY = "crossfadeEnabled";
let crossfadeEnabled = localStorage.getItem(CROSSFADE_ENABLED_KEY) !== "0";

function setCrossfadeEnabled(enabled) {
  crossfadeEnabled = enabled;
  localStorage.setItem(CROSSFADE_ENABLED_KEY, enabled ? "1" : "0");
  crossfadeToggleSwitch.classList.toggle("active", enabled);
  crossfadeToggleSwitch.setAttribute("aria-checked", String(enabled));
  if (!enabled) {
    // Mitten in einer laufenden Überblendung abgeschaltet: Ghost stoppen
    // und den aktiven Song sofort auf vollen Pegel zurückholen.
    cancelCrossfadePrep();
    fadingOut = false;
    if (audioGraphReady) {
      const g = activeGain();
      const now = audioCtx.currentTime;
      g.gain.cancelScheduledValues(now);
      g.gain.setValueAtTime(1, now);
    }
  }
}

crossfadeToggleSwitch.addEventListener("click", () => setCrossfadeEnabled(!crossfadeEnabled));
crossfadeToggleSwitch.classList.toggle("active", crossfadeEnabled);
crossfadeToggleSwitch.setAttribute("aria-checked", String(crossfadeEnabled));

/* ===== Settings: DJ-Beat-Uebergaenge toggle ===== */
const DJ_BEATMATCH_ENABLED_KEY = "djBeatmatchEnabled";
let djBeatmatchEnabled = localStorage.getItem(DJ_BEATMATCH_ENABLED_KEY) === "1";
const djBeatmatchToggleSwitch = document.getElementById("djBeatmatchToggleSwitch");
function setDjBeatmatchEnabled(enabled) {
  djBeatmatchEnabled = enabled;
  localStorage.setItem(DJ_BEATMATCH_ENABLED_KEY, enabled ? "1" : "0");
  djBeatmatchToggleSwitch.classList.toggle("active", enabled);
  djBeatmatchToggleSwitch.setAttribute("aria-checked", String(enabled));
  if (enabled && nowPlayingMeta) analyzeCurrentTrackAudio(nowPlayingMeta.stream_url);
}
djBeatmatchToggleSwitch.addEventListener("click", () => setDjBeatmatchEnabled(!djBeatmatchEnabled));
djBeatmatchToggleSwitch.classList.toggle("active", djBeatmatchEnabled);
djBeatmatchToggleSwitch.setAttribute("aria-checked", String(djBeatmatchEnabled));

const normalizeToggleSwitch = document.getElementById("normalizeToggleSwitch");
normalizeToggleSwitch.classList.toggle("active", normalizeEnabled);
normalizeToggleSwitch.setAttribute("aria-checked", String(normalizeEnabled));
normalizeToggleSwitch.addEventListener("click", () => {
  setNormalizeEnabled(!normalizeEnabled);
  normalizeToggleSwitch.classList.toggle("active", normalizeEnabled);
  normalizeToggleSwitch.setAttribute("aria-checked", String(normalizeEnabled));
});

/* Discord-Status: Ein/Aus plus die Anwendungs-ID. Die eigentliche Logik
   liegt in discord-presence.js; hier wird nur gespeichert und dort das
   sofortige Nachziehen angestossen (sonst wuerde eine Aenderung erst beim
   naechsten Songwechsel sichtbar). */
const discordToggleSwitch = document.getElementById("discordToggleSwitch");
const discordAppIdInput = document.getElementById("discordAppIdInput");
let discordEnabled = localStorage.getItem("discordPresence") === "1";
discordToggleSwitch.classList.toggle("active", discordEnabled);
discordToggleSwitch.setAttribute("aria-checked", String(discordEnabled));
discordAppIdInput.value = localStorage.getItem("discordAppId") || "";
function refreshDiscord() {
  if (typeof window.refreshDiscordPresence === "function") window.refreshDiscordPresence();
}
discordToggleSwitch.addEventListener("click", () => {
  discordEnabled = !discordEnabled;
  localStorage.setItem("discordPresence", discordEnabled ? "1" : "0");
  discordToggleSwitch.classList.toggle("active", discordEnabled);
  discordToggleSwitch.setAttribute("aria-checked", String(discordEnabled));
  if (discordEnabled && !discordAppIdInput.value.trim()) {
    showToast(t("Bitte zuerst die Discord-Anwendungs-ID eintragen."));
  }
  refreshDiscord();
});
discordAppIdInput.addEventListener("change", () => {
  // Nur Ziffern: eine mitkopierte URL oder ein Leerzeichen wuerde sonst
  // still zu einer Verbindung fuehren, die Discord nie annimmt.
  const cleaned = discordAppIdInput.value.replace(/\D/g, "");
  discordAppIdInput.value = cleaned;
  localStorage.setItem("discordAppId", cleaned);
  refreshDiscord();
});

const skipSilenceToggleSwitch = document.getElementById("skipSilenceToggleSwitch");
skipSilenceToggleSwitch.classList.toggle("active", skipSilenceEnabled);
skipSilenceToggleSwitch.setAttribute("aria-checked", String(skipSilenceEnabled));
skipSilenceToggleSwitch.addEventListener("click", () => {
  setSkipSilenceEnabled(!skipSilenceEnabled);
  skipSilenceToggleSwitch.classList.toggle("active", skipSilenceEnabled);
  skipSilenceToggleSwitch.setAttribute("aria-checked", String(skipSilenceEnabled));
});

const crossfadeSecondsSlider = document.getElementById("crossfadeSecondsSlider");
const crossfadeSecondsReadout = document.getElementById("crossfadeSecondsReadout");
crossfadeSecondsSlider.value = String(crossfadeSeconds);
crossfadeSecondsReadout.textContent = `${crossfadeSeconds}s`;
crossfadeSecondsSlider.addEventListener("input", () => {
  setCrossfadeSeconds(Number(crossfadeSecondsSlider.value));
  crossfadeSecondsReadout.textContent = `${crossfadeSeconds}s`;
});

/* ===== Mini-Player (eigenes schwebendes Fenster, siehe mini.rs) =====
   Frueher Document-Picture-in-Picture: das verlangt einen Klick im selben
   Moment und ging beim Minimieren deshalb nie auf. Jetzt ein echtes
   Tauri-Fenster (Windows/Linux), das ueber Ereignisse gesteuert wird. */
const pipToggleSwitch = document.getElementById("pipToggleSwitch");
const miniOpenNowBtn = document.getElementById("miniOpenNowBtn");
const PIP_ENABLED_KEY = "pipOnMinimize";
const miniTauri = window.__TAURI__ && window.__TAURI__.event && window.__TAURI__.core ? window.__TAURI__ : null;
const pipSupported = !!miniTauri && !/android/i.test(navigator.userAgent);
let pipEnabled = localStorage.getItem(PIP_ENABLED_KEY) === "1";
if (!pipSupported) {
  pipToggleSwitch.disabled = true;
  pipToggleSwitch.title = t("Nicht unterstützt auf diesem System");
  if (miniOpenNowBtn) miniOpenNowBtn.disabled = true;
}
function setPipEnabled(enabled) {
  pipEnabled = enabled && pipSupported;
  localStorage.setItem(PIP_ENABLED_KEY, pipEnabled ? "1" : "0");
  pipToggleSwitch.classList.toggle("active", pipEnabled);
  pipToggleSwitch.setAttribute("aria-checked", String(pipEnabled));
}
pipToggleSwitch.addEventListener("click", () => {
  if (!pipSupported) return;
  setPipEnabled(!pipEnabled);
});
setPipEnabled(pipEnabled);

let miniOpen = false;
function miniState() {
  const d = audioEl.duration;
  return {
    title: pbTitle.textContent,
    artist: pbArtist.textContent,
    cover: pbCover.src,
    playing: !audioEl.paused,
    position: audioEl.currentTime || 0,
    duration: isFinite(d) ? d : 0,
    rate: audioEl.playbackRate || 1,
    liked: !!(typeof pbLike !== "undefined" && pbLike && pbLike.classList.contains("active")),
    accent: getComputedStyle(document.documentElement).getPropertyValue("--sp-green").trim(),
    lang: window.getLanguage ? window.getLanguage() : "de",
  };
}
function pushMiniState() {
  if (!miniOpen || !miniTauri) return;
  miniTauri.event.emitTo("mini", "mini-state", miniState()).catch(() => {});
}
async function openMiniPlayer() {
  if (!pipSupported) return;
  try {
    await miniTauri.core.invoke("mini_player_open");
    miniOpen = true;
    pushMiniState();
  } catch (_) {
    miniOpen = false;
  }
}
function closeMiniPlayer() {
  if (!pipSupported || !miniOpen) return;
  miniOpen = false;
  miniTauri.core.invoke("mini_player_close").catch(() => {});
}
if (pipSupported) {
  miniTauri.event.listen("mini-cmd", (e) => {
    const c = e.payload || {};
    switch (c.action) {
      case "ready": miniOpen = true; pushMiniState(); break;
      case "playpause": pbPlay.click(); break;
      case "next": pbNext.click(); break;
      case "prev": pbPrev.click(); break;
      case "like": if (typeof pbLike !== "undefined" && pbLike) pbLike.click(); setTimeout(pushMiniState, 60); break;
      case "seek":
        if (audioEl.duration && isFinite(audioEl.duration)) audioEl.currentTime = Math.max(0, Math.min(1, Number(c.value) || 0)) * audioEl.duration;
        break;
      case "close": closeMiniPlayer(); break;
    }
  });
  ["play", "pause", "loadedmetadata", "seeked", "ratechange"].forEach((ev) => audioEl.addEventListener(ev, pushMiniState));
  const miniMo = new MutationObserver(pushMiniState);
  [pbTitle, pbArtist, pbCover].forEach((el) => miniMo.observe(el, { attributes: true, childList: true, characterData: true, subtree: true }));
  setInterval(pushMiniState, 4000);
}
if (miniOpenNowBtn) miniOpenNowBtn.addEventListener("click", () => openMiniPlayer());
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden" && pipEnabled && nowPlayingMeta) openMiniPlayer();
  else if (document.visibilityState === "visible") closeMiniPlayer();
});

/* ===== Ruhemodus bei verstecktem Fenster =====
   Im Infobereich oder minimiert: CSS-Animationen (Theme-Effekte, Puls,
   Ladeanimationen) anhalten - die liefen sonst unsichtbar weiter und
   kosteten dauerhaft CPU/GPU. Die Musik laeuft unberuehrt weiter. */
function applyHiddenState() {
  document.documentElement.classList.toggle("app-hidden", document.hidden);
  if (!document.hidden && audioEl.duration) {
    renderProgress(audioEl.currentTime / audioEl.duration);
    pbTimeCurrent.textContent = fmtTime(audioEl.currentTime);
  }
}
document.addEventListener("visibilitychange", applyHiddenState);
applyHiddenState();

/* ===== Settings: Handy-Sync beim Start ===== */
const SYNC_AUTO_START_KEY = "syncAutoStart";
let syncAutoStart = localStorage.getItem(SYNC_AUTO_START_KEY) === "1";

function setSyncAutoStart(enabled) {
  syncAutoStart = enabled;
  localStorage.setItem(SYNC_AUTO_START_KEY, enabled ? "1" : "0");
  syncAutoStartToggleSwitch.classList.toggle("active", enabled);
  syncAutoStartToggleSwitch.setAttribute("aria-checked", String(enabled));
}

syncAutoStartToggleSwitch.addEventListener("click", () => setSyncAutoStart(!syncAutoStart));
syncAutoStartToggleSwitch.classList.toggle("active", syncAutoStart);
syncAutoStartToggleSwitch.setAttribute("aria-checked", String(syncAutoStart));
// sync.js reads this flag itself once on load (see there) - just persisting
// the toggle here keeps all Handy-Sync logic in its own file.

/* ===== Settings: Cache & Speicher ===== */
clearLyricsCacheBtn.addEventListener("click", async () => {
  clearLyricsCacheBtn.disabled = true;
  const original = clearLyricsCacheBtn.textContent;
  try {
    const res = await fetch("/api/settings/clear-lyrics-cache", { method: "POST" });
    const data = await res.json();
    showToast(t("{count} zwischengespeicherte Songtexte gelöscht", { count: data.removed || 0 }));
  } catch (_) {
    showToast(t("Cache konnte nicht geleert werden."));
  } finally {
    clearLyricsCacheBtn.disabled = false;
    clearLyricsCacheBtn.textContent = original;
  }
});

/* ===== Settings: App-Info ===== */
fetch("/api/settings/version")
  .then((res) => res.json())
  .then((data) => {
    appVersionText.textContent = data.version ? `v${data.version}` : "—";
  })
  .catch(() => {});

