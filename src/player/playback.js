/* ===== Playback ===== */
function buildShuffleOrder(keepCurrentFirst = true) {
  if (!playingPlaylist) {
    shuffleOrder = [];
    return;
  }
  let order;
  let attempts = 0;
  // Real Fisher-Yates is already unbiased, but for small playlists it can
  // land on the same order (or even the identity order) often enough that
  // a reshuffle reads as "nothing happened". Regenerate until it differs
  // from the last shuffle - capped so this can never loop forever.
  do {
    order = playingPlaylist.tracks.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    attempts++;
  } while (
    attempts < 8 &&
    order.length > 2 &&
    order.length === lastShuffleOrder.length &&
    order.every((v, i) => v === lastShuffleOrder[i])
  );
  lastShuffleOrder = order.slice();

  // keepCurrentFirst: move the currently playing track to the front so
  // toggling shuffle mid-song (bar button) never interrupts or repeats
  // it - nextTrack() walks on from position 0. The big "shuffle-play"
  // button passes false instead: it restarts playback anyway and should
  // begin with a genuinely random track, not the one already playing.
  if (keepCurrentFirst && currentTrackIndex >= 0 && currentTrackIndex < order.length) {
    const pos = order.indexOf(currentTrackIndex);
    if (pos > 0) {
      order.splice(pos, 1);
      order.unshift(currentTrackIndex);
    }
  }

  // Uniform Fisher-Yates is mathematically fine but still "feels" barely
  // shuffled when a song heard a minute ago lands right at the front
  // again - the actual complaint behind "richtig krass shuffeln". Push
  // any track from the recently-played history out of the first few
  // upcoming slots (right after the kept current track), swapping it for
  // a later slot that ISN'T recently played. Only runs with enough spare
  // tracks to make a real swap possible.
  const startPos = keepCurrentFirst && order[0] === currentTrackIndex ? 1 : 0;
  const windowSize = Math.min(recentlyPlayed.length, order.length - startPos - 1);
  for (let i = startPos; i < startPos + windowSize; i++) {
    if (!recentlyPlayed.includes(order[i])) continue;
    const swapWith = order.findIndex((v, idx) => idx > i && !recentlyPlayed.includes(v));
    if (swapWith !== -1) {
      [order[i], order[swapWith]] = [order[swapWith], order[i]];
    }
  }

  shuffleOrder = order;
}

// Called whenever a track actually starts playing - keeps a short rolling
// history so the next (re)shuffle can steer away from repeating it too
// soon. Capped relative to playlist length so tiny playlists don't end up
// with "recently played" covering the whole thing (which would leave
// buildShuffleOrder's swap loop nothing to work with).
function trackRecentlyPlayed(index) {
  if (index < 0) return;
  recentlyPlayed = recentlyPlayed.filter((i) => i !== index);
  recentlyPlayed.push(index);
  const cap = playingPlaylist ? Math.max(1, Math.min(10, playingPlaylist.tracks.length - 2)) : 10;
  if (recentlyPlayed.length > cap) recentlyPlayed = recentlyPlayed.slice(-cap);
}

/* ===== Sichtbarkeit der Player-Leiste =====
   Solange nichts läuft, ist die Leiste komplett aus dem Layout (siehe
   .player-hidden) - vorher stand dort beim Start eine funktionslose Hülle
   aus "Kein Titel ausgewählt", kaputtem Cover und 0:00 / 0:00. */
const playerBarAnchor = document.querySelector(".player-bar-anchor");
let playerBarShown = false;

function showPlayerBar() {
  if (playerBarShown) return;
  playerBarShown = true;
  playerBarAnchor.classList.remove("player-hidden");
  // Erst unterhalb des Bildschirms platzieren, dann hochfahren. Das
  // erzwungene Neuberechnen dazwischen ist nötig, sonst fasst der Browser
  // beide Klassenwechsel zu einem Schritt zusammen und die Leiste
  // erscheint ohne Bewegung.
  //
  // Bewusst KEIN requestAnimationFrame dafür: das ruht, solange das
  // Fenster nicht zeichnet (Handy im Hintergrund, App minimiert). Startet
  // dort ein Titel - etwa über die Benachrichtigung - bliebe die Leiste
  // sonst unter dem Bildschirmrand hängen, bis die App wieder nach vorn
  // kommt. Das Auslesen von offsetHeight erzwingt die Neuberechnung
  // dagegen sofort und unabhängig davon, ob gerade gezeichnet wird.
  playerBarAnchor.classList.add("player-offscreen");
  void playerBarAnchor.offsetHeight;
  playerBarAnchor.classList.remove("player-offscreen");
  // Bahnbreiten der Regler nachmessen: vorher war die Leiste display:none
  // und damit 0 breit. Der ResizeObserver holt das zwar auch nach, aber
  // erst beim nächsten gezeichneten Bild - im Hintergrund also gar nicht.
  measureSliderTracks();
}

/* Wird aufgerufen, wenn der laufende Titel verschwindet (gelöscht) - dann
   soll die Leiste nicht als leere Hülle stehen bleiben. */
function hidePlayerBar() {
  playerBarShown = false;
  playerBarAnchor.classList.add("player-hidden");
  playerBarAnchor.classList.remove("player-offscreen");
}

/* Spielt Titel `index` der SPIELENDEN Playlist. Wer aus einer anderen
   Playlist starten will, geht über playInPlaylist()/playFromView(). */
function playTrack(index, opts = {}) {
  if (!playingPlaylist) playingPlaylist = currentPlaylist;
  if (!playingPlaylist || !playingPlaylist.tracks[index]) return;
  currentTrackIndex = index;
  if (!opts.restore) trackRecentlyPlayed(index);
  const track = playingPlaylist.tracks[index];
  restoredSession = !!opts.restore;

  showPlayerBar();
  if (!opts.restore) initAudioGraph();
  // Auch im handoff-Fall nötig: der Gain-Node des Ghosts trägt zwar schon
  // den richtigen Wert (beim Vorladen gesetzt), aber der Kompressor-Zustand
  // hängt am jetzt neuen aktiven Track und muss mitziehen.
  applyReplayGainForActiveTrack(track.stream_url);
  // A-B-Loop gehört an die Zeitachse EINES Songs - bei jedem Trackwechsel
  // (auch per Crossfade-Handoff, sonst erbt der neue Song die alten Punkte
  // und springt scheinbar zufällig zurück) muss er verworfen werden.
  clearAbLoop();
  // handoff = Crossfade-Rollentausch: das Element spielt den Titel schon
  // mit vollem Pegel - nur UI/Metadaten nachziehen, nicht neu laden.
  if (opts.restore) {
    audioEl.src = track.stream_url;
    audioEl.addEventListener("loadedmetadata", () => { if (restoredSession) audioEl.currentTime = opts.at; }, { once: true });
  } else if (!opts.handoff) {
    resetFadeForNewTrack();
    playCountedForTrack = null; // frischer Start - auch bei sofortigem Replay wieder zählbar
    audioEl.src = track.stream_url;
    audioEl.play().catch(() => {});
    applySkipSilenceStart(track.stream_url);
    // Weiter hören: nur bei langen Tracks (Mixes/Sets), und erst sobald die
    // Metadaten da sind - currentTime vor loadedmetadata zu setzen wird von
    // manchen Browsern schlicht ignoriert.
    if ((track.duration || 0) > RESUME_THRESHOLD_SECONDS) {
      const resumeAt = getResumePosition(playingPlaylist.name, track.file);
      if (resumeAt > 10) {
        audioEl.addEventListener(
          "loadedmetadata",
          () => {
            if (resumeAt < audioEl.duration - 10) audioEl.currentTime = resumeAt;
          },
          { once: true }
        );
      }
    }
  }

  pbCover.src = coverFor(track);
  pbTitle.removeAttribute("data-i18n"); // sonst schreibt ein Sprachwechsel wieder "Kein Titel"
  pbTitle.textContent = track.title;
  pbArtist.textContent = track.artist || t("Unbekannter Interpret");

  highlightPlayingRow();
  updatePlayButton(!opts.restore);
  updateMediaSessionMetadata(track);
  updateAmbientGlow(track.cover);
  nowPlayingMeta = {
    playlist: playingPlaylist.name,
    file: track.file,
    title: track.title,
    artist: track.artist,
    cover: track.cover,
    stream_url: track.stream_url,
    // Laufzeit aus der Bibliothek mitnehmen: audioEl.duration ist direkt
    // nach dem Wechsel noch NaN, und genau diese Zahl entscheidet bei der
    // Songtextsuche, WELCHE Fassung eines Songs genommen wird.
    duration: track.duration,
  };
  renderLikeState();

  prefetchLyrics(track);
  prefetchLyrics(peekNextTrack());
  prefetchedNextForTrack = -1;
  // ruft intern auch updateNextUpPreview() auf - hält "Danach"/"Ähnliche
  // Songs" im Queue-Panel aktuell, falls es beim normalen Trackwechsel
  // (nicht nur beim Abspielen aus der Warteschlange) offen bleibt.
  renderQueuePanel();
  updateVideoButtonVisibility();
  resetSilenceSkipState();
  closeVideoViewIfOpenForTrackChange();
  refreshLyricsIfOpen();
  refreshVisualizerIfOpen();
  if (!opts.restore) analyzeCurrentTrackAudio(track.stream_url);
}

/* Weiterhören nach dem Start: letzter Titel an der letzten Stelle, pausiert.
   Erst beim Druck auf Play passiert der Rest (Klang, Verlauf, Analyse) - ein
   geöffnetes Reson soll weder Speicher noch den Verlauf belegen. */
const SESSION_KEY = "lastSession";
let restoredSession = false;
let lastSessionSaveAt = 0;
function saveSession(force) {
  if (restoredSession || !nowPlayingMeta || !nowPlayingMeta.file || !audioEl.duration) return;
  const now = performance.now();
  if (!force && now - lastSessionSaveAt < 10000) return;
  lastSessionSaveAt = now;
  localStorage.setItem(SESSION_KEY, JSON.stringify({ playlist: nowPlayingMeta.playlist, file: nowPlayingMeta.file, at: Math.floor(audioEl.currentTime) }));
}
function restoreSession() {
  // Schon etwas geladen (Wecker, Android Auto, Klick war schneller): nichts tun.
  if (nowPlayingMeta || audioEl.getAttribute("src")) return;
  let last = null;
  try { last = JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); } catch (_) {}
  const pl = last && library.find((p) => p.name === last.playlist);
  const index = pl ? pl.tracks.findIndex((x) => x.file === last.file) : -1;
  if (index < 0) return;
  playingPlaylist = pl;
  const total = pl.tracks[index].duration || Infinity;
  playTrack(index, { restore: true, at: last.at < total - 10 ? last.at : 0 });
  if (isShuffle && !shuffleOrder.length) { buildShuffleOrder(); renderQueuePanel(); }
}
audioEl.addEventListener("play", () => {
  if (!restoredSession) return;
  restoredSession = false;
  initAudioGraph();
  if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  applyReplayGainForActiveTrack(nowPlayingMeta.stream_url);
  playCountedForTrack = null;
  if (currentTrackIndex >= 0) trackRecentlyPlayed(currentTrackIndex);
  analyzeCurrentTrackAudio(nowPlayingMeta.stream_url);
});

/* Plays a track handed over from a queue (own "Als nächstes"-Warteschlange
   oder Gast-Handys der Party). Not tied to currentPlaylist/
   currentTrackIndex - it has its own full metadata already, so this
   bypasses the indexed playTrack() path entirely instead of trying to
   force it into a playlist context it doesn't belong to. */
function playQueuedEntry(entry, source = "guest", opts = {}) {
  // Merken, wo die Playlist gerade stand - nach Abarbeiten der Queue
  // macht nextTrack() dort weiter statt wieder bei Track 0 anzufangen.
  if (currentTrackIndex >= 0) queueResumeIndex = currentTrackIndex;

  showPlayerBar();
  initAudioGraph();
  applyReplayGainForActiveTrack(entry.stream_url); // siehe playTrack
  clearAbLoop(); // siehe playTrack - Loop-Punkte gehören nie zu einem neuen Song
  // handoff: siehe playTrack - Element spielt schon, nichts neu laden.
  if (!opts.handoff) {
    resetFadeForNewTrack();
    playCountedForTrack = null;
    audioEl.src = entry.stream_url;
    audioEl.play().catch(() => {});
    applySkipSilenceStart(entry.stream_url);
  }

  pbCover.src = entry.cover || PLACEHOLDER_COVER;
  pbTitle.removeAttribute("data-i18n");
  pbTitle.textContent = entry.title;
  pbArtist.textContent = entry.artist || t("Unbekannter Interpret");

  currentTrackIndex = -1;
  highlightPlayingRow();
  updatePlayButton(true);
  updateMediaSessionMetadata({ title: entry.title, artist: entry.artist, album: "" });
  updateAmbientGlow(entry.cover);
  nowPlayingMeta = {
    playlist: entry.playlist || "",
    file: entry.file || "",
    title: entry.title,
    artist: entry.artist,
    cover: entry.cover,
    stream_url: entry.stream_url,
    duration: entry.duration,
  };
  renderLikeState();

  if (source === "guest") {
    fetch(`/api/queue/${entry.id}`, { method: "DELETE" }).catch(() => {});
    showToast(t('Aus der Warteschlange: „{title}"', { title: entry.title }));
  }
  updateVideoButtonVisibility();
  resetSilenceSkipState();
  closeVideoViewIfOpenForTrackChange();
  renderQueuePanel();
  refreshLyricsIfOpen();
  refreshVisualizerIfOpen();
  analyzeCurrentTrackAudio(entry.stream_url);
}

function updatePlayButton(playing) {
  // Kein Emoji-Text mehr - ⏸ rendert auf Android als bunte Emoji-Grafik
  // ("immer noch dieser Emoji Stop"), die neben dem flachen Design aus dem
  // Rahmen fiel. Das flache Mask-Icon in styles.css (SHUFFLE / REPEAT
  // ICONS-Abschnitt) schaltet anhand dieses Attributs zwischen Play-
  // Dreieck und Pause-Balken um.
  pbPlay.dataset.state = playing ? "pause" : "play";
  pbPlay.title = playing ? t("Pause") : t("Abspielen");
}

function togglePlayPause() {
  // currentTrackIndex stays -1 while a guest-queued track is playing (it
  // isn't part of currentPlaylist), so only treat -1 as "nothing loaded
  // yet" when audioEl genuinely has no src.
  if (currentTrackIndex === -1 && !audioEl.getAttribute("src")) {
    // Nichts geladen: die angezeigte Playlist ab ihrem ersten Titel starten.
    const order = currentPlaylist ? playbackOrderIndices(currentPlaylist) : [];
    if (order.length) playFromView(order[0]);
    return;
  }
  initAudioGraph();
  if (audioEl.paused) {
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
    audioEl.play().catch(() => {});
  } else {
    audioEl.pause();
  }
}

/* Die Reihenfolge, in der die Playlist wirklich abgespielt wird: das ist
   die ANGEZEIGTE (sortierte/gefilterte), nicht die rohe Array-Reihenfolge.
   Vorher lief "weiter" immer über `index + 1` im Original-Array - hat man
   die Playlist nach Titel oder Dauer sortiert, war das sichtbar der falsche
   Song: die Sortierung wirkte nur optisch. */
/* Reihenfolge, die in der Warteschlange per Ziehen umgestellt wurde - gilt
   nur fuer diese Wiedergabe, die gespeicherte Playlist bleibt unveraendert. */
let queueOrder = null; // { pl, order: [Indizes] }
function playbackOrderIndices(pl = playingPlaylist) {
  const total = pl ? pl.tracks.length : 0;
  if (!total) return [];
  if (queueOrder && queueOrder.pl === pl && queueOrder.order.length && queueOrder.order.every((i) => i < total)) {
    return queueOrder.order;
  }
  // Nur verwenden, wenn die angezeigte Reihenfolge auch WIRKLICH zu dieser
  // Playlist gehört - sonst die rohe Reihenfolge wie bisher.
  if (trackDisplayForPlaylist === pl && trackDisplayIndices.length) {
    return trackDisplayIndices;
  }
  return Array.from({ length: total }, (_, i) => i);
}

/* Nachbar in dieser Reihenfolge. step +1 = nächster, -1 = vorheriger.
   Ergibt -1, wenn die Liste vorwärts zu Ende ist und "alles wiederholen"
   aus ist; rückwärts wird wie bisher immer umgebrochen. */
function neighbourTrackIndex(fromIndex, step) {
  const order = playbackOrderIndices();
  if (!order.length) return -1;
  const total = playingPlaylist.tracks.length;
  const pos = order.indexOf(fromIndex);
  if (pos === -1) {
    // Der laufende Titel ist gerade weggefiltert (Suchfeld) - dann zählt
    // wieder die rohe Reihenfolge, sonst würde "weiter" mitten in der
    // gefilterten Liste neu anfangen.
    const raw = fromIndex + step;
    if (raw >= 0 && raw < total) return raw;
    if (step > 0 && !playlistLoops()) return -1;
    return ((raw % total) + total) % total;
  }
  const nextPos = pos + step;
  if (nextPos >= order.length && !playlistLoops()) return -1;
  return order[((nextPos % order.length) + order.length) % order.length];
}

function nextTrack() {
  // Eigene "Als nächstes"-Warteschlange hat höchste Priorität, danach die
  // Gast-Queue der Party - wie das "Up next" jeder Musik-App.
  if (userQueue.length) {
    playQueuedEntry(userQueue.shift(), "user");
    return;
  }
  if (liveQueue.length) {
    const entry = liveQueue.shift();
    playQueuedEntry(entry);
    return;
  }
  if (!playingPlaylist || !playingPlaylist.tracks.length) return;
  // Queue ist leer und der letzte Song kam aus der Queue (Index -1):
  // an der gemerkten Playlist-Position weitermachen statt bei 0.
  let fromIndex = currentTrackIndex;
  if (fromIndex === -1 && queueResumeIndex >= 0) {
    fromIndex = queueResumeIndex;
    queueResumeIndex = -1;
  }
  // Shuffle war beim Start schon an (gespeichert), aber noch keine
  // Reihenfolge da - sonst ergäbe "x % 0" NaN und es käme gar nichts.
  if (isShuffle && !shuffleOrder.length) buildShuffleOrder();
  if (isShuffle && shuffleOrder.length) {
    const pos = shuffleOrder.indexOf(fromIndex);
    const nextPos = (pos + 1) % shuffleOrder.length;
    if (nextPos === 0 && !playlistLoops() && pos !== -1) {
      updatePlayButton(!audioEl.paused);
      return;
    }
    playTrack(shuffleOrder[nextPos]);
    return;
  }
  const next = neighbourTrackIndex(fromIndex, 1);
  if (next === -1) {
    // Nicht stur "aus": ein Klick auf Weiter beim letzten Titel laesst den
    // Song ja weiterlaufen.
    updatePlayButton(!audioEl.paused);
    return;
  }
  playTrack(next);
}

function prevTrack() {
  // Restart the current track if we're more than 3s in (Spotify-like behaviour).
  if (audioEl.currentTime > 3 || !playingPlaylist || !playingPlaylist.tracks.length) {
    if (audioEl.getAttribute("src")) audioEl.currentTime = 0;
    return;
  }
  // Läuft ein Titel aus der Warteschlange (Index -1), geht "Zurück" zu dem
  // Playlist-Titel, von dem aus in die Warteschlange abgezweigt wurde.
  // Vorher wurde mit -1 weitergerechnet und es kam der VORLETZTE Titel.
  if (currentTrackIndex === -1) {
    if (queueResumeIndex >= 0) {
      const back = queueResumeIndex;
      queueResumeIndex = -1;
      playTrack(back);
    } else {
      audioEl.currentTime = 0;
    }
    return;
  }
  if (isShuffle && !shuffleOrder.length) buildShuffleOrder();
  if (isShuffle && shuffleOrder.length) {
    const pos = shuffleOrder.indexOf(currentTrackIndex);
    const prevPos = (pos - 1 + shuffleOrder.length) % shuffleOrder.length;
    playTrack(shuffleOrder[prevPos]);
    return;
  }
  const prev = neighbourTrackIndex(currentTrackIndex, -1);
  if (prev !== -1) playTrack(prev);
}

/* ===== Controls Wiring ===== */
playAllBtn.addEventListener("click", () => {
  if (!currentPlaylist || !currentPlaylist.tracks.length) return;
  // Der ERSTE ANGEZEIGTE Titel, nicht stur Index 0: bei sortierter oder
  // gefilterter Liste ist das sonst ein Song, der gar nicht oben steht.
  const order = playbackOrderIndices(currentPlaylist);
  if (order.length) playFromView(order[0]);
});

function setShuffleState(on) {
  isShuffle = on;
  pbShuffle.classList.toggle("active", on);
  shuffleAllBtn.classList.toggle("active", on);
  try {
    localStorage.setItem(SHUFFLE_KEY, on ? "1" : "0");
  } catch (_) { /* Speicher voll */ }
}

/* Zufällig ab einem echten Zufallstitel in DIESER Playlist starten. */
function startShuffledPlayback(pl) {
  if (!pl || !pl.tracks.length) return;
  setShuffleState(true);
  if (playingPlaylist !== pl) recentlyPlayed = [];
  playingPlaylist = pl;
  buildShuffleOrder(false);
  playTrack(shuffleOrder[0]);
}

/* The big shuffle button in the playlist view is a "Zufallswiedergabe
   STARTEN" button: turning it on always kicks off playback immediately
   with a fresh random order (no keep-current-first - a genuinely random
   opener). Turning it off just disables the mode without touching
   playback. The small bar toggle (pbShuffle) stays a pure mode switch
   that never interrupts the running song. */
shuffleAllBtn.addEventListener("click", () => {
  if (suppressShuffleClick) return;
  if (!currentPlaylist || !currentPlaylist.tracks.length) return;
  // Shuffle ist an, läuft aber gerade eine ANDERE Playlist: dann soll der
  // Knopf hier zufällig starten, nicht den Modus abschalten.
  if (!isShuffle || playingPlaylist !== currentPlaylist) {
    startShuffledPlayback(currentPlaylist);
  } else {
    setShuffleState(false);
  }
});

pbPlay.addEventListener("click", togglePlayPause);
pbNext.addEventListener("click", nextTrack);
pbPrev.addEventListener("click", prevTrack);

function toggleShuffle() {
  if (suppressShuffleClick) return;
  setShuffleState(!isShuffle);
  if (isShuffle) buildShuffleOrder();
  renderQueuePanel(); // "Weiter:"-Vorschau hängt an der Reihenfolge
}
pbShuffle.addEventListener("click", toggleShuffle);

/* Shuffle+: right-click re-rolls the shuffle order AND starts playing the
   fresh mix right away - one gesture, instant new random playback.
   Leiste = die spielende Playlist, großer Knopf = die angezeigte. */
function reshuffleNow(btn) {
  const pl = btn === pbShuffle ? playingPlaylist || currentPlaylist : currentPlaylist;
  if (!pl || !pl.tracks.length) return;
  startShuffledPlayback(pl);
  showToast(t("Neu gemischt!"));
  if (btn) {
    btn.classList.remove("shuffle-pulse");
    // Force reflow so the animation restarts on rapid repeat clicks.
    void btn.offsetWidth;
    btn.classList.add("shuffle-pulse");
  }
}

[pbShuffle, shuffleAllBtn].forEach((btn) => {
  btn.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    reshuffleNow(btn);
  });
});

/* Touch has no right-click - long-press is the mobile equivalent for
   Shuffle+. Sets suppressShuffleClick briefly so the synthetic "click"
   every touchend fires afterward doesn't immediately undo the reshuffle
   by also running toggleShuffle()/the shuffleAllBtn handler. */
let suppressShuffleClick = false;
[pbShuffle, shuffleAllBtn].forEach((btn) => {
  let pressTimer = null;
  let longPressed = false;
  btn.addEventListener(
    "touchstart",
    () => {
      longPressed = false;
      clearTimeout(pressTimer);
      pressTimer = setTimeout(() => {
        longPressed = true;
        reshuffleNow(btn);
      }, 450);
    },
    { passive: true }
  );
  const endPress = () => {
    clearTimeout(pressTimer);
    if (longPressed) {
      suppressShuffleClick = true;
      setTimeout(() => { suppressShuffleClick = false; }, 500);
    }
  };
  btn.addEventListener("touchend", endPress);
  btn.addEventListener("touchcancel", endPress);
});

/* ===== Toast ===== */
let toastTimer = null;
// Meldungstexte beginnen oft mit einem Emoji ("Playlist gelöscht") - die
// kommen je nach System bunt und unterschiedlich gross. Zentral hier weg
// statt in jedem Uebersetzungsschluessel.
const LEADING_EMOJI = /^(?:[\p{Extended_Pictographic}\u2190-\u21ff\u2300-\u23ff\u2600-\u27bf\u2b00-\u2bff]\ufe0f?\u200d?)+\s*/u;
const plainMessage = (msg) => String(msg == null ? "" : msg).replace(LEADING_EMOJI, "");

function showToast(message) {
  message = plainMessage(message);
  let toast = document.getElementById("playerToast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "playerToast";
    toast.className = "player-toast";
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.remove("show");
  void toast.offsetWidth;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 1800);
}

/* ===== Undo-Toast (Loeschen) =====
   Eigenes Element statt showToast() - der wird von jedem anderen Toast
   ueberschrieben, was einen Undo-Button mitten im Anzeigefenster wegreissen
   wuerde. 6s Zeitfenster zum Rueckgaengigmachen, danach bleibt die Datei im
   Papierkorb (dort weiterhin manuell wiederherstellbar). */
let undoToastTimer = null;
function showUndoToast(message, onUndo) {
  message = plainMessage(message);
  let toast = document.getElementById("undoToast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "undoToast";
    toast.className = "undo-toast";
    const label = document.createElement("span");
    label.className = "undo-toast-label";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "undo-toast-btn";
    btn.textContent = t("Rückgängig");
    toast.append(label, btn);
    document.body.appendChild(toast);
  }
  toast.querySelector(".undo-toast-label").textContent = message;
  // Alten Klick-Handler ersetzen statt zu stapeln - nur der zuletzt
  // gezeigte Undo darf noch etwas tun, falls schnell hintereinander geloescht wird.
  const oldBtn = toast.querySelector(".undo-toast-btn");
  const btn = oldBtn.cloneNode(true);
  oldBtn.replaceWith(btn);
  btn.addEventListener("click", () => {
    toast.classList.remove("show");
    clearTimeout(undoToastTimer);
    onUndo();
  });
  toast.classList.remove("show");
  void toast.offsetWidth;
  toast.classList.add("show");
  clearTimeout(undoToastTimer);
  undoToastTimer = setTimeout(() => toast.classList.remove("show"), 6000);
}

async function undoDelete(trashId) {
  try {
    const res = await fetch(`/api/trash/${trashId}/restore`, { method: "POST" });
    if (!res.ok) throw new Error();
    showToast(t("↩ Wiederhergestellt"));
    await refreshLibrary();
  } catch (_) {
    showToast(t("Wiederherstellen fehlgeschlagen."));
  }
}

function renderRepeatState() {
  // Hervorgehoben nur "einen Titel wiederholen" - die Playlist-Schleife ist
  // der Normalfall und braucht keine Markierung.
  pbRepeat.classList.toggle("active", repeatMode === "one");
  const label = repeatMode === "one" ? t("Wiederholt diesen Titel – tippen für Playlist") : t("Wiederholt die Playlist – tippen für diesen Titel");
  pbRepeat.title = label;
  pbRepeat.setAttribute("aria-label", label);
  // Kein Emoji-Text mehr (siehe pbShuffle/pbPlay) - das flache Mask-Icon
  // in styles.css (SHUFFLE / REPEAT ICONS) schaltet anhand dieses
  // Attributs zwischen Loop- und Loop+1-Icon um.
  pbRepeat.dataset.mode = repeatMode;
}
pbRepeat.addEventListener("click", () => {
  repeatMode = repeatMode === "one" ? "all" : "one";
  try {
    localStorage.setItem(REPEAT_KEY, repeatMode);
  } catch (_) { /* Speicher voll */ }
  renderRepeatState();
  renderQueuePanel(); // ob nach dem letzten Titel noch etwas kommt, hängt daran
});
// Gespeicherten Zustand gleich anzeigen (Shuffle/Wiederholen überleben jetzt
// einen Neustart wie in jeder anderen Musik-App).
renderRepeatState();
pbShuffle.classList.toggle("active", isShuffle);
shuffleAllBtn.classList.toggle("active", isShuffle);

/* Herz = "Song merken". War bisher reine Optik und beim nächsten
   Titelwechsel wieder weg - jetzt pro Titel gespeichert. */
const LIKED_KEY = "likedTracks";
let likedTracks = new Set();
try {
  const raw = JSON.parse(localStorage.getItem(LIKED_KEY) || "[]");
  if (Array.isArray(raw)) likedTracks = new Set(raw);
} catch (_) { /* kaputter Eintrag - leer starten */ }

function likeKey() {
  return nowPlayingMeta ? `${nowPlayingMeta.playlist || ""}::${nowPlayingMeta.file || nowPlayingMeta.stream_url || ""}` : "";
}
function renderLikeState() {
  isLiked = likedTracks.has(likeKey());
  pbLike.classList.toggle("active", isLiked);
  pbLike.innerHTML = icon(isLiked ? "heart-fill" : "heart");
  pbLike.setAttribute("aria-pressed", String(isLiked));
}
function toggleLike() {
  const key = likeKey();
  if (!key) return;
  if (likedTracks.has(key)) likedTracks.delete(key);
  else likedTracks.add(key);
  try {
    localStorage.setItem(LIKED_KEY, JSON.stringify([...likedTracks]));
  } catch (_) { /* Speicher voll */ }
  renderLikeState();
}
pbLike.addEventListener("click", toggleLike);

/* ===== Audio Element Events ===== */
audioEl.addEventListener("play", () => {
  updatePlayButton(true);
  if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "playing";
});
audioEl.addEventListener("pause", () => {
  updatePlayButton(false);
  if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "paused";
});

audioEl.addEventListener("timeupdate", () => {
  if (!audioEl.duration) return;
  // Nur die ANZEIGE aussetzen, solange gezogen wird - maybeStartFadeOut()
  // und der Medien-Sitzungs-Stand müssen weiterlaufen, sonst verpasst ein
  // langes Ziehen kurz vor Songende den Crossfade-Einsatz.
  // Fenster versteckt (Infobereich/minimiert): nichts zeichnen, was
  // niemand sieht. Beim Zurueckkommen holt visibilitychange das nach.
  if (!isSeeking && !document.hidden) {
    if (!smoothRafId) renderProgress(audioEl.currentTime / audioEl.duration); // sonst zeichnet die Schleife (progress.js)
    // Nur wenn sich die Sekunde aendert: neuer Text laesst den Browser alle
    // body:has(...)-Regeln neu pruefen, und dieses Ereignis kommt 4x pro Sekunde.
    const time = fmtTime(audioEl.currentTime);
    if (pbTimeCurrent.textContent !== time) pbTimeCurrent.textContent = time;
  }
  maybeStartFadeOut();

  // Das Betriebssystem rechnet die Position selbst hoch - alle 5 s
  // nachfuehren reicht (vorher 4x pro Sekunde ein Systemaufruf).
  const nowMs = performance.now();
  if (nowMs - lastPositionStateAt < 5000) return;
  lastPositionStateAt = nowMs;
  if ("mediaSession" in navigator && "setPositionState" in navigator.mediaSession) {
    try {
      navigator.mediaSession.setPositionState({
        duration: audioEl.duration,
        playbackRate: audioEl.playbackRate,
        position: audioEl.currentTime,
      });
    } catch (_) {
      // Fails if duration is Infinity/NaN momentarily during a seek - harmless.
    }
  }
});

let lastPositionStateAt = 0;
// Sprung oder neuer Titel: Position sofort melden, nicht erst nach 5 s.
["seeked", "loadedmetadata", "ratechange", "play", "pause"].forEach((ev) =>
  audioEl.addEventListener(ev, () => { lastPositionStateAt = 0; })
);
audioEl.addEventListener("loadedmetadata", () => {
  pbTimeTotal.textContent = fmtTime(audioEl.duration);
});

/* Weiter hören: Position alle paar Sekunden sichern (nur lange Tracks),
   nahe des Endes stattdessen löschen (gilt als durchgelaufen - sonst
   würde ein erneutes Abspielen kurz vor Schluss wieder fortsetzen). */
let lastResumeSaveAt = 0;
// Seltener speichern (alle 15 s), dafuer sofort bei Pause und beim
// Verstecken/Beenden - so geht trotzdem keine Position verloren.
function saveResume(force) {
  if (!nowPlayingMeta || !audioEl.duration || audioEl.duration <= RESUME_THRESHOLD_SECONDS) return;
  const now = performance.now();
  if (!force && now - lastResumeSaveAt < 15000) return;
  lastResumeSaveAt = now;
  const remaining = audioEl.duration - audioEl.currentTime;
  if (remaining < 15) clearResumePosition(nowPlayingMeta.playlist, nowPlayingMeta.file);
  else setResumePosition(nowPlayingMeta.playlist, nowPlayingMeta.file, audioEl.currentTime);
}
audioEl.addEventListener("timeupdate", () => { saveResume(false); saveSession(false); });
audioEl.addEventListener("pause", () => { saveResume(true); saveSession(true); });
window.addEventListener("pagehide", () => { saveResume(true); saveSession(true); });
document.addEventListener("visibilitychange", () => { if (document.hidden) { saveResume(true); saveSession(true); } });

audioEl.addEventListener("ended", () => {
  if (repeatMode === "one") {
    // resetFadeForNewTrack räumt auch einen evtl. noch laufenden
    // Crossfade-Ghost ab (Repeat-One wurde mitten in der Ausblendphase
    // eingeschaltet) - sonst liefe der nächste Song parallel weiter.
    resetFadeForNewTrack();
    playCountedForTrack = null; // jede Wiederholung zählt als eigene Wiedergabe
    audioEl.currentTime = 0;
    audioEl.play().catch(() => {});
    return;
  }
  if (completeCrossfadeHandoff()) return;
  nextTrack();
});

/* ===== Stream error recovery (flaky mobile networks) =====
   A failed/aborted MP3 load must not freeze the player: toast, wait 3s,
   auto-advance. The consecutive-error counter stops the auto-advance
   after a whole string of failures (server unreachable, WLAN gone) -
   otherwise repeat-all would cycle a dead playlist with a toast every
   3 seconds forever. Any successfully playing track resets the counter. */
let audioErrorRetryTimer = null;
let consecutiveAudioErrors = 0;
const MAX_CONSECUTIVE_AUDIO_ERRORS = 5;

let retriedForSrc = null; // pro Quelle genau EIN Sofort-Retry, bevor übersprungen wird

/* Gleicher Song, neue Adresse: Position und Pause bleiben, wie sie sind. */
function switchSourceKeepingPosition(url) {
  const pos = audioEl.currentTime || 0;
  const wasPlaying = !audioEl.paused;
  audioEl.src = url;
  audioEl.addEventListener(
    "loadedmetadata",
    () => {
      audioEl.currentTime = pos;
      if (wasPlaying) audioEl.play().catch(() => {});
    },
    { once: true }
  );
}

/* Denselben Titel neu laden und an der alten Stelle weiterspielen. Scheitert
   das, bleibt der Listener hängen - der nächste Titel darf die alte Position
   dann nicht erben, deshalb der Vergleich der Quelle. */
function reloadAtPosition() {
  const pos = audioEl.currentTime || 0;
  const src = audioEl.getAttribute("src");
  audioEl.load();
  const restore = () => {
    audioEl.removeEventListener("canplay", restore);
    if (audioEl.getAttribute("src") !== src) return;
    if (pos > 0 && isFinite(audioEl.duration) && pos < audioEl.duration) {
      audioEl.currentTime = pos;
    }
    audioEl.play().catch(() => {});
  };
  audioEl.addEventListener("canplay", restore);
}

audioEl.addEventListener("playing", () => {
  consecutiveAudioErrors = 0;
  retriedForSrc = null;
});

audioEl.addEventListener("error", () => {
  // deleteTrack() intentionally clears src, which also fires an error
  // event - that's not a stream failure, so ignore it.
  if (!audioEl.getAttribute("src")) return;

  // Erststrategie: derselbe Titel, ein Sofort-Retry mit Positions-Restore.
  // Fängt kurze Netz-/Stream-Aussetzer ab, ohne den Song zu verlieren -
  // erst wenn dieselbe Quelle direkt nochmal scheitert, wird übersprungen.
  const src = audioEl.getAttribute("src");
  if (retriedForSrc !== src) {
    retriedForSrc = src;
    showToast(t("Aussetzer im Stream – versuche es erneut …"));
    reloadAtPosition();
    return;
  }

  consecutiveAudioErrors += 1;
  updatePlayButton(false);
  if (consecutiveAudioErrors >= MAX_CONSECUTIVE_AUDIO_ERRORS) {
    showToast(t("Mehrere Titel nicht ladbar – Wiedergabe gestoppt"));
    return;
  }
  showToast(t("Fehler beim Laden des Titels – nächster Song in 3s …"));
  clearTimeout(audioErrorRetryTimer);
  audioErrorRetryTimer = setTimeout(() => nextTrack(), 3000);
});

/* Hänger-Watchdog: "stalled"/"waiting" heißt der Browser bekommt gerade
   keine Daten. Kurzes Puffern ist normal - erst wenn 10s lang trotz
   play-Absicht nichts weitergeht, greift dieselbe Retry-Logik wie beim
   harten error-Event (load + Positions-Restore). */
let stallTimer = null;
function armStallWatchdog() {
  clearTimeout(stallTimer);
  stallTimer = setTimeout(() => {
    if (audioEl.paused || !audioEl.getAttribute("src")) return;
    showToast(t("Stream hängt – lade neu …"));
    reloadAtPosition();
  }, 10000);
}
audioEl.addEventListener("stalled", armStallWatchdog);
audioEl.addEventListener("waiting", armStallWatchdog);
["playing", "timeupdate", "pause", "ended", "emptied"].forEach((ev) =>
  audioEl.addEventListener(ev, () => clearTimeout(stallTimer))
);

/* Nächsten Titel vorwärmen: sobald der laufende Song zu 85% durch ist,
   die ersten ~256KB des nächsten anfordern - wärmt Datei-Cache/HTTP-Pfad,
   damit der Wechsel (gerade bei Offline-Dateien) verzögerungsfrei ist. */
let warmedNextForTrack = -1;
audioEl.addEventListener("timeupdate", () => {
  if (!audioEl.duration || !isFinite(audioEl.duration)) return;
  if (currentTrackIndex === warmedNextForTrack) return;
  if (audioEl.currentTime / audioEl.duration >= 0.85) {
    warmedNextForTrack = currentTrackIndex;
    const next = userQueue[0] || liveQueue[0] || peekNextTrack();
    if (next && next.stream_url) {
      fetch(next.stream_url, { headers: { Range: "bytes=0-262143" } }).catch(() => {});
    }
  }
});

