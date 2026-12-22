/* ===== Wiedergabegeschwindigkeit + A-B-Loop ===== */
const pbToolsToggleBtn = document.getElementById("pbToolsToggleBtn");
const pbToolsPopover = document.getElementById("pbToolsPopover");
const playbackRateSlider = document.getElementById("playbackRateSlider");
const playbackRateReadout = document.getElementById("playbackRateReadout");
const playbackRateResetBtn = document.getElementById("playbackRateResetBtn");
const abLoopSetABtn = document.getElementById("abLoopSetABtn");
const abLoopSetBBtn = document.getElementById("abLoopSetBBtn");
const abLoopClearBtn = document.getElementById("abLoopClearBtn");
const abLoopStatus = document.getElementById("abLoopStatus");

pbToolsToggleBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  pbToolsPopover.classList.toggle("hidden");
  pbToolsToggleBtn.classList.toggle("active", !pbToolsPopover.classList.contains("hidden"));
});
document.addEventListener("click", (e) => {
  if (!pbToolsPopover.classList.contains("hidden") && !pbToolsPopover.contains(e.target) && e.target !== pbToolsToggleBtn) {
    pbToolsPopover.classList.add("hidden");
    pbToolsToggleBtn.classList.remove("active");
  }
});

// playbackRate ist eine Eigenschaft des <audio>-Elements selbst, nicht der
// geladenen Datei - einmal auf beide Crossfade-Elemente gesetzt, bleibt sie
// über jeden folgenden Songwechsel (src-Wechsel) hinweg automatisch erhalten.
const PLAYBACK_RATE_KEY = "playbackRate";
let playbackRate = Number(localStorage.getItem(PLAYBACK_RATE_KEY)) || 1;
function setPlaybackRate(rate) {
  playbackRate = Math.min(Math.max(rate, 0.5), 2);
  localStorage.setItem(PLAYBACK_RATE_KEY, String(playbackRate));
  audioElA.playbackRate = playbackRate;
  audioElB.playbackRate = playbackRate;
  playbackRateReadout.textContent = `${playbackRate.toFixed(2)}x`;
  playbackRateSlider.value = String(playbackRate);
}
setPlaybackRate(playbackRate);
playbackRateSlider.addEventListener("input", () => setPlaybackRate(Number(playbackRateSlider.value)));
playbackRateResetBtn.addEventListener("click", () => setPlaybackRate(1));

// A-B-Loop: zwei Zeitpunkte im aktuellen Track, zwischen denen wiederholt
// wird - zum Mitsingen/Üben eines Abschnitts. Wird bei jedem echten
// Songwechsel zurückgesetzt (siehe playTrack/playQueuedEntry).
let loopPointA = null;
let loopPointB = null;
function updateAbLoopStatus() {
  if (loopPointA != null && loopPointB != null) {
    abLoopStatus.textContent = t("Loop: {a} – {b}", { a: fmtTime(loopPointA), b: fmtTime(loopPointB) });
  } else if (loopPointA != null) {
    abLoopStatus.textContent = t("A bei {a} – jetzt B setzen", { a: fmtTime(loopPointA) });
  } else {
    abLoopStatus.textContent = t("Kein Loop aktiv");
  }
}
function clearAbLoop() {
  loopPointA = null;
  loopPointB = null;
  updateAbLoopStatus();
}
abLoopSetABtn.addEventListener("click", () => {
  loopPointA = audioEl.currentTime;
  if (loopPointB != null && loopPointB <= loopPointA) loopPointB = null;
  updateAbLoopStatus();
});
abLoopSetBBtn.addEventListener("click", () => {
  if (loopPointA == null) {
    showToast(t("Erst Punkt A setzen."));
    return;
  }
  if (audioEl.currentTime <= loopPointA) {
    showToast(t("B muss nach A liegen."));
    return;
  }
  loopPointB = audioEl.currentTime;
  updateAbLoopStatus();
});
abLoopClearBtn.addEventListener("click", clearAbLoop);
audioEl.addEventListener("timeupdate", () => {
  if (loopPointA != null && loopPointB != null && audioEl.currentTime >= loopPointB) {
    audioEl.currentTime = loopPointA;
  }
});

/* ===== Echtes Dual-Audio-Crossfade =====
   In den letzten CROSSFADE_SECONDS eines Songs startet das INAKTIVE
   <audio>-Element den nächsten Titel bereits überlappend (sein Gain rampt
   0 -> 1, der des laufenden 1 -> FADE_FLOOR). Beim ended-Event wird nur
   noch die Rolle getauscht (completeCrossfadeHandoff) - kein Neuladen,
   keine Lücke. Kennt der Player keinen nächsten Titel, bleibt es beim
   weichen Ausblenden wie bisher. Manuelle Aktionen (Klick auf anderen
   Song, next/prev, Seek zurück) brechen die Vorbereitung sauber ab. */
const CROSSFADE_SECONDS_KEY = "crossfadeSeconds";
let crossfadeSeconds = Number(localStorage.getItem(CROSSFADE_SECONDS_KEY)) || 4;
function setCrossfadeSeconds(seconds) {
  crossfadeSeconds = Math.min(Math.max(seconds, 1), 10);
  localStorage.setItem(CROSSFADE_SECONDS_KEY, String(crossfadeSeconds));
}
// Gapless (Crossfade AUS): der naechste Titel wird trotzdem schon kurz vor
// Songende im Hintergrund geladen/gepuffert, damit "ended" -> Start ohne
// Netzwerk-/Buffering-Luecke moeglich ist - nur eben ohne hoerbaren Fade.
const GAPLESS_PRELOAD_SECONDS = 3;
const FADE_IN_SECONDS = 1.2;
const FADE_FLOOR = 0.02;
let fadingOut = false;
let crossfadePrepared = null; // {kind: "user"|"guest"|"playlist", entry?, index?, streamUrl}
// true nur waehrend das Ghost-Element WIRKLICH ueberlappend mitspielt
// (echter Crossfade) - unterscheidet das vom Gapless-Fall, wo der Ghost nur
// vorab geladen, aber noch stumm/pausiert ist (siehe pause/play-Listener).
let crossfadeOverlapActive = false;

function cancelCrossfadePrep() {
  if (typeof djCancel === "function") djCancel();
  if (!crossfadePrepared) return;
  crossfadePrepared = null;
  crossfadeOverlapActive = false;
  const o = otherAudioEl();
  o.pause();
  if (audioGraphReady) {
    const og = otherGain();
    const now = audioCtx.currentTime;
    og.gain.cancelScheduledValues(now);
    og.gain.setValueAtTime(0, now);
  }
}

function resetFadeForNewTrack() {
  fadingOut = false;
  cancelCrossfadePrep();
  if (!audioGraphReady) return;
  const g = activeGain();
  const now = audioCtx.currentTime;
  g.gain.cancelScheduledValues(now);
  if (!crossfadeEnabled) {
    g.gain.setValueAtTime(1, now);
    return;
  }
  g.gain.setValueAtTime(FADE_FLOOR, now);
  g.gain.linearRampToValueAtTime(1, now + FADE_IN_SECONDS);
}

/* Welcher Titel käme als nächstes? Spiegelt exakt die nextTrack()-
   Prioritäten (eigene Queue > Gast-Queue > Playlist inkl. Shuffle/Repeat/
   Resume-Index), ohne irgendetwas zu konsumieren. */
function peekNextEntry() {
  if (userQueue.length) return { kind: "user", entry: userQueue[0], streamUrl: userQueue[0].stream_url };
  if (liveQueue.length) return { kind: "guest", entry: liveQueue[0], streamUrl: liveQueue[0].stream_url };
  if (!playingPlaylist || !playingPlaylist.tracks.length) return null;
  let fromIndex = currentTrackIndex;
  if (fromIndex === -1 && queueResumeIndex >= 0) fromIndex = queueResumeIndex;
  let idx;
  if (isShuffle && shuffleOrder.length) {
    const pos = shuffleOrder.indexOf(fromIndex);
    const nextPos = (pos + 1) % shuffleOrder.length;
    if (nextPos === 0 && !playlistLoops() && pos !== -1) return null;
    idx = shuffleOrder[nextPos];
  } else {
    idx = neighbourTrackIndex(fromIndex, 1);
    if (idx === -1) return null;
  }
  const t = playingPlaylist.tracks[idx];
  return t ? { kind: "playlist", index: idx, streamUrl: t.stream_url } : null;
}

function maybeStartFadeOut() {
  if (!audioGraphReady || fadingOut) return;
  if (repeatMode === "one") return;
  if (!audioEl.duration || !isFinite(audioEl.duration)) return;
  const remaining = audioEl.duration - audioEl.currentTime;

  // DJ-Übergänge (dj-mix.js): mit Analyse beider Songs übernimmt der
  // DJ-Motor komplett. Ohne (Analyse fehlt/zu spät) geht es normal weiter.
  if (typeof djMaybeTransition === "function" && djMaybeTransition()) return;

  if (!crossfadeEnabled) {
    // Gapless: kein hoerbarer Fade, aber der naechste Titel wird trotzdem
    // rechtzeitig vorgeladen (nur src+load, noch stumm/pausiert), damit
    // "ended" den Ghost ohne Netzwerk-Luecke sofort starten kann.
    if (crossfadePrepared || remaining > GAPLESS_PRELOAD_SECONDS || remaining <= 0) return;
    const next = peekNextEntry();
    if (!next || !next.streamUrl) return;
    const o = otherAudioEl();
    o.pause();
    o.src = next.streamUrl;
    o.currentTime = 0;
    o.load();
    // Korrekturwert des NÄCHSTEN Titels schon jetzt auf dessen Gain-Node
    // legen: beim Rollentausch spielt der Ghost bereits, ein erst dort
    // gesetzter Wert käme hörbar zu spät.
    applyReplayGainFor(o === audioElA ? rgA : rgB, next.streamUrl);
    crossfadePrepared = next;
    return;
  }

  const fadeStart = audioEl.duration - crossfadeSeconds;

  if (audioEl.currentTime >= fadeStart && remaining > 0) {
    fadingOut = true;
    const now = audioCtx.currentTime;
    const g = activeGain();
    g.gain.cancelScheduledValues(now);
    g.gain.setValueAtTime(g.gain.value, now);
    g.gain.linearRampToValueAtTime(FADE_FLOOR, now + remaining);

    const next = peekNextEntry();
    if (next && next.streamUrl) {
      const o = otherAudioEl();
      const og = otherGain();
      o.volume = audioEl.volume;
      o.src = next.streamUrl;
      o.currentTime = 0;
      // Siehe Gapless-Zweig oben: der Ghost blendet sich hier sogar schon
      // hörbar ein, sein Korrekturwert muss vorher stehen.
      applyReplayGainFor(o === audioElA ? rgA : rgB, next.streamUrl);
      og.gain.cancelScheduledValues(now);
      og.gain.setValueAtTime(0.0001, now);
      og.gain.linearRampToValueAtTime(1, now + remaining);
      o.play()
        .then(() => {
          crossfadePrepared = next;
          crossfadeOverlapActive = true;
        })
        .catch(() => {
          // Ghost konnte nicht starten (Ladefehler o.ä.) - ended-Event
          // nimmt dann einfach den normalen nextTrack()-Weg.
          if (audioGraphReady) og.gain.setValueAtTime(0, audioCtx.currentTime);
        });
    }
  }
}

/* Rollentausch am Songende: das vorbereitete Element spielt bereits mit
   vollem Gain - hier wird nur noch audioEl umgezeigt, der Alte gestoppt
   und die UI/Metadaten-Seite über den handoff-Modus von playTrack/
   playQueuedEntry nachgezogen (die dann NICHT neu laden). */
function completeCrossfadeHandoff() {
  const prepared = crossfadePrepared;
  if (!prepared) return false;
  crossfadePrepared = null;
  const ghost = otherAudioEl();
  if (!ghost.getAttribute("src")) return false;

  if (ghost.paused) {
    // Gapless-Vorbereitung (Crossfade aus): Ghost war nur vorgeladen, noch
    // nicht gestartet - jetzt sofort starten. War rechtzeitig gepuffert,
    // also faktisch ohne Verzoegerung. Gain wird gleich unten (nach dem
    // Rollentausch) ohnehin hart auf 1 gesetzt, kein Fade noetig.
    ghost.currentTime = 0;
    ghost.play().catch(() => {});
  }

  const old = audioEl;
  audioEl = ghost;
  fadingOut = false;
  crossfadeOverlapActive = false;
  if (typeof djOnHandoff === "function") djOnHandoff();
  if (audioGraphReady) {
    const now = audioCtx.currentTime;
    activeGain().gain.cancelScheduledValues(now);
    activeGain().gain.setValueAtTime(1, now);
    otherGain().gain.cancelScheduledValues(now);
    otherGain().gain.setValueAtTime(0, now);
  }
  old.pause();

  if (prepared.kind === "user") {
    const i = userQueue.findIndex((e) => e.stream_url === prepared.entry.stream_url);
    if (i >= 0) userQueue.splice(i, 1);
    playQueuedEntry(prepared.entry, "user", { handoff: true });
  } else if (prepared.kind === "guest") {
    const i = liveQueue.findIndex((e) => e.id === prepared.entry.id);
    if (i >= 0) liveQueue.splice(i, 1);
    playQueuedEntry(prepared.entry, "guest", { handoff: true });
  } else {
    playTrack(prepared.index, { handoff: true });
  }

  // Das echte "play"-Event des neuen aktiven Elements feuerte, als es noch
  // inaktiver Ghost war - also unterdrückt. Synthetisch nachreichen, damit
  // play/pause-Konsumenten (Android-Notification in nowplaying-native.js,
  // MediaSession-Status, Play-Button) den neuen Titel mitbekommen.
  audioEl.dispatchEvent(new Event("play"));
  // Ebenso "loadedmetadata": ohne das blieb die Laenge des vorigen Titels stehen.
  if (audioEl.duration) pbTimeTotal.textContent = fmtTime(audioEl.duration);
  return true;
}

/* Seek zurück während der Ausblendphase: Fade + Ghost abbrechen, voller
   Pegel zurück - sonst liefe der nächste Song mitten im aktuellen los. */
audioEl.addEventListener("seeked", () => {
  if (!audioGraphReady || !fadingOut) return;
  const remaining = (audioEl.duration || 0) - audioEl.currentTime;
  if (remaining > crossfadeSeconds + 0.25) {
    fadingOut = false;
    cancelCrossfadePrep();
    const g = activeGain();
    const now = audioCtx.currentTime;
    g.gain.cancelScheduledValues(now);
    g.gain.setValueAtTime(1, now);
  }
});

/* Pause/Play während der Überlappung gilt für beide Elemente - sonst
   spielt der schon angezählte nächste Song alleine weiter. Nur bei
   crossfadeOverlapActive (Ghost spielt schon wirklich mit) - ein nur fürs
   Gapless-Preload vorgeladener, noch pausierter Ghost darf hier NICHT
   angestoßen werden, sonst liefen zwei Titel gleichzeitig. Wichtig: Chrome
   feuert beim NATÜRLICHEN Songende erst "pause", dann "ended" - dieses
   End-Pause darf den Ghost nicht stoppen, sonst platzt genau in dem Moment
   die Übergabe (audioEl.ended unterscheidet die Fälle). */
audioEl.addEventListener("pause", () => {
  if (crossfadeOverlapActive && !audioEl.ended) otherAudioEl().pause();
});
audioEl.addEventListener("play", () => {
  if (crossfadeOverlapActive) otherAudioEl().play().catch(() => {});
});

/* ===== Media Session API =====
   Wires the lock screen / notification shade / Windows media overlay to
   the same controls as the in-page player bar. */
function updateMediaSessionMetadata(track) {
  if (!("mediaSession" in navigator)) return;
  const artwork = track.cover
    ? [{ src: track.cover, sizes: "512x512", type: "image/png" }]
    : [];
  navigator.mediaSession.metadata = new MediaMetadata({
    title: track.title,
    artist: track.artist || t("Unbekannter Interpret"),
    album: track.album || "",
    artwork,
  });
}

if ("mediaSession" in navigator) {
  navigator.mediaSession.setActionHandler("play", () => togglePlayPause());
  navigator.mediaSession.setActionHandler("pause", () => togglePlayPause());
  navigator.mediaSession.setActionHandler("previoustrack", () => prevTrack());
  navigator.mediaSession.setActionHandler("nexttrack", () => nextTrack());
  try {
    navigator.mediaSession.setActionHandler("seekto", (details) => {
      if (details.seekTime != null && audioEl.duration) {
        audioEl.currentTime = details.seekTime;
      }
    });
  } catch (_) {
    // Not every browser supports the seekto action - fine to skip.
  }
}

/* ===== Ambient Glow =====
   Samples the currently playing track's cover on an offscreen canvas and
   derives the two dominant colors for the player/playlist gradient.
   (Die farbige Flaeche hinter dem Rahmen ist weg - sie lag als gruener
   Rand um Seitenleiste und Hauptbereich.)
   Library covers are same-origin data: URIs (embedded APIC art read back
   through /api/library), so this never hits a canvas CORS taint - it's
   only ever called with the current track's own cover. */
let lastCoverSrc = null; // re-sampled when Dynamic Glow gets switched back on

function updateAmbientGlow(coverSrc) {
  if (coverSrc) lastCoverSrc = coverSrc;
  // Das Musiklicht in Cover-Farbe braucht die Farben auch ohne Dynamic Glow.
  const forLight = !!(window.ResonMusicLight && window.ResonMusicLight.wantsCover) ||
    !!(window.ResonPlayerStyle && window.ResonPlayerStyle.wantsCover);
  if ((!glowEnabled && !forLight) || !coverSrc) return;
  const img = new Image();
  img.onload = () => {
    try {
      const canvas = document.createElement("canvas");
      const size = 24;
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, size, size);
      const { data } = ctx.getImageData(0, 0, size, size);
      // Zwei dominante Farben statt nur einem Durchschnitt: alle Pixel
      // per Helligkeit in eine helle und eine dunkle Hälfte teilen und
      // beide getrennt mitteln. Ergibt ein echtes Farbpaar fürs Cover
      // (z.B. Himmelblau + Schattenviolett) statt eines matschigen
      // Einheits-Mittelwerts - Grundlage für den Spotify-artigen
      // Player/Playlist-Verlauf (CSS-Vars --dyn-c1/--dyn-c2).
      const pixels = [];
      let avgLum = 0;
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i], g = data[i + 1], b = data[i + 2];
        const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        pixels.push([r, g, b, lum]);
        avgLum += lum;
      }
      avgLum /= pixels.length;
      const acc = { bright: [0, 0, 0, 0], dark: [0, 0, 0, 0] };
      for (const [r, g, b, lum] of pixels) {
        const bucket = lum >= avgLum ? acc.bright : acc.dark;
        bucket[0] += r; bucket[1] += g; bucket[2] += b; bucket[3]++;
      }
      const mix = (bucket) =>
        bucket[3]
          ? [Math.round(bucket[0] / bucket[3]), Math.round(bucket[1] / bucket[3]), Math.round(bucket[2] / bucket[3])]
          : null;
      const bright = mix(acc.bright);
      const dark = mix(acc.dark);
      const root = document.documentElement;
      if (bright) root.style.setProperty("--dyn-c1", `${bright[0]}, ${bright[1]}, ${bright[2]}`);
      if (dark) root.style.setProperty("--dyn-c2", `${dark[0]}, ${dark[1]}, ${dark[2]}`);
      if (glowEnabled) document.body.classList.add("has-dynamic-colors");
    } catch (_) {
      // Cross-origin or decode failure - just keep the previous glow color.
    }
  };
  img.src = coverSrc;
}

