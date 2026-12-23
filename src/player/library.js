/* ===== Library View ===== */
function renderLibraryGrid() {
  // libraryDropzone lives inside this same grid as a static element in the
  // HTML - clearing the whole container would delete it, so only the
  // dynamically-added playlist cards get removed and re-inserted.
  libraryGrid.querySelectorAll(".card:not(.card-dropzone)").forEach((el) => el.remove());
  library.forEach((pl, idx) => {
    const card = document.createElement("div");
    card.className = "card";

    const coverWrap = document.createElement("div");
    coverWrap.className = "card-cover-wrap";
    const img = document.createElement("img");
    img.className = "card-cover";
    // Bilder ausserhalb des Sichtfensters erst laden, wenn man dorthin
    // scrollt, und das Dekodieren neben dem Hauptthread laufen lassen.
    img.loading = "lazy";
    img.decoding = "async";
    applyPlaylistCover(img, pl);
    img.alt = "";
    const playBtn = document.createElement("button");
    playBtn.className = "card-play-btn";
    playBtn.innerHTML = icon("play");
    playBtn.title = t("Abspielen");
    playBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      selectPlaylist(idx);
      // Erster ANGEZEIGTER Titel (Sortierung zählt), wie "Alle abspielen".
      const order = playbackOrderIndices(currentPlaylist);
      if (order.length) playFromView(order[0]);
    });
    coverWrap.append(img, playBtn);

    const title = document.createElement("div");
    title.className = "card-title";
    title.textContent = pl.name;
    const sub = document.createElement("div");
    sub.className = "card-sub";
    sub.textContent = t("{count} Titel", { count: pl.tracks.length });

    card.append(coverWrap, title, sub);
    card.addEventListener("click", () => selectPlaylist(idx));
    libraryGrid.insertBefore(card, libraryDropzone);
  });
}

/* Play a track that lives in a specific playlist, keeping next/prev in that playlist's context. */
function playTrackIn(plIdx, trackIdx) {
  // Gleicher Track wie der gerade geladene: pausieren/fortsetzen statt
  // neu starten (Karten auf Home/Suche + Suchergebnisse laufen hierüber).
  const target = library[plIdx] && library[plIdx].tracks[trackIdx];
  if (target && nowPlayingMeta && nowPlayingMeta.stream_url === target.stream_url) {
    togglePlayPause();
    return;
  }
  if (!target) return;
  // Nur den Wiedergabe-Kontext wechseln - die gerade ANGESEHENE Playlist
  // (currentPlaylist) bleibt, wo sie ist.
  playInPlaylist(library[plIdx], trackIdx);
}

/* Startet einen Titel aus einer bestimmten Playlist und macht sie zur
   spielenden. Wechselt die Playlist, gehören Shuffle-Reihenfolge und
   "zuletzt gehört" noch zur alten - beides neu aufbauen (mit dem gerade
   gestarteten Titel vorn), sonst springt Weiter/Zurück an alte Positionen. */
function playInPlaylist(pl, trackIdx) {
  if (!pl || !pl.tracks[trackIdx]) return;
  const switched = playingPlaylist !== pl;
  playingPlaylist = pl;
  if (switched) { recentlyPlayed = []; queueOrder = null; }
  playTrack(trackIdx);
  if (isShuffle && (switched || !shuffleOrder.length)) {
    buildShuffleOrder();
    renderQueuePanel(); // playTrack zeigte noch die alte Reihenfolge
  }
}

// Klick in der angezeigten Tabelle / "Alle abspielen".
function playFromView(trackIdx) {
  playInPlaylist(currentPlaylist, trackIdx);
}

/* ===== Sidebar ===== */
function renderSidebar() {
  playlistList.innerHTML = "";
  if (!library.length) {
    playlistListEmpty.classList.remove("hidden");
    return;
  }
  playlistListEmpty.classList.add("hidden");
  library.forEach((pl, idx) => {
    const btn = document.createElement("button");
    btn.className = "playlist-item";
    btn.dataset.index = idx;
    btn.title = pl.name; // lange Namen sind abgekuerzt - so steht der ganze Name im Hinweis

    const img = document.createElement("img");
    img.className = "playlist-item-cover";
    img.loading = "lazy";
    img.decoding = "async";
    applyPlaylistCover(img, pl);
    img.alt = "";

    const info = document.createElement("div");
    info.className = "playlist-item-info";
    const name = document.createElement("div");
    name.className = "playlist-item-name";
    name.textContent = pl.name;
    const count = document.createElement("div");
    count.className = "playlist-item-count";
    count.textContent = t("{count} Titel", { count: pl.tracks.length });
    info.append(name, count);

    btn.append(img, info);
    btn.addEventListener("click", () => selectPlaylist(idx));
    playlistList.appendChild(btn);
  });
}

/* Seitenleiste: Playlists per Ziehen ordnen (Maus und Finger). Erst ab
   6 px Bewegung wird gezogen - ein normaler Klick oeffnet weiter. */
(function wirePlaylistDrag() {
  const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";
  let d = null;
  let suppressClick = false;
  playlistList.addEventListener("pointerdown", (e) => {
    const item = e.target.closest(".playlist-item");
    if (!item || e.button > 0 || e.pointerType === "touch") return; // Touch: Liste soll rollen
    d = { item, id: e.pointerId, x: e.clientX, y: e.clientY, active: false };
  });
  playlistList.addEventListener("pointermove", (e) => {
    if (!d || e.pointerId !== d.id) return;
    if (!d.active) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
      const sibs = [...playlistList.querySelectorAll(".playlist-item")];
      d.active = true;
      d.sibs = sibs;
      d.rects = sibs.map((s) => s.getBoundingClientRect());
      d.from = d.to = sibs.indexOf(d.item);
      d.h = d.rects[d.from].height + (parseFloat(getComputedStyle(playlistList).rowGap) || 0);
      d.startScroll = playlistList.scrollTop;
      playlistList.setPointerCapture(e.pointerId);
      d.item.classList.add("is-dragging");
      playlistList.classList.add("is-sorting");
      sibs.forEach((s) => { if (s !== d.item) s.style.transition = `transform 200ms ${EASE}`; });
    }
    // am Rand mitrollen
    const lr = playlistList.getBoundingClientRect();
    if (e.clientY < lr.top + 30) playlistList.scrollTop -= 8;
    else if (e.clientY > lr.bottom - 30) playlistList.scrollTop += 8;
    const dy = e.clientY - d.y + (playlistList.scrollTop - d.startScroll);
    d.item.style.transform = `translateY(${dy}px)`;
    const mid = d.rects[d.from].top + d.rects[d.from].height / 2 + dy;
    let to = d.from;
    d.rects.forEach((r, k) => {
      if (k === d.from) return;
      const c = r.top + r.height / 2;
      if (k > d.from && mid > c) to = Math.max(to, k);
      if (k < d.from && mid < c) to = Math.min(to, k);
    });
    if (to !== d.to) {
      d.to = to;
      d.sibs.forEach((s, k) => {
        if (k === d.from) return;
        let shift = 0;
        if (d.from < to && k > d.from && k <= to) shift = -d.h;
        if (d.from > to && k >= to && k < d.from) shift = d.h;
        s.style.transform = shift ? `translateY(${shift}px)` : "";
      });
    }
  });
  const end = (e) => {
    if (!d || (e && e.pointerId !== d.id)) return;
    const x = d;
    d = null;
    if (!x.active) return;
    suppressClick = true;
    setTimeout(() => { suppressClick = false; }, 60);
    playlistList.classList.remove("is-sorting");
    const finish = () => {
      x.sibs.forEach((s) => { s.style.transition = ""; s.style.transform = ""; });
      x.item.classList.remove("is-dragging");
      movePlaylist(x.from, x.to);
    };
    if (!x.item.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return finish();
    x.item.animate([{ transform: x.item.style.transform }, { transform: `translateY(${(x.to - x.from) * x.h}px)` }],
      { duration: 180, easing: EASE, fill: "forwards" }).onfinish = finish;
  };
  playlistList.addEventListener("pointerup", end);
  playlistList.addEventListener("pointercancel", end);
  // Klick nach dem Ziehen nicht als "Playlist oeffnen" werten
  playlistList.addEventListener("click", (e) => {
    if (suppressClick) { e.stopPropagation(); e.preventDefault(); }
  }, true);
})();

function selectPlaylist(idx) {
  currentPlaylist = library[idx];
  if (!currentPlaylist) return;
  if (bulkSelectMode) setBulkSelectMode(false);
  // Die Index-Liste gehoert noch zur vorigen Playlist: showView baut sonst
  // deren Zeilen mit den Titeln der neuen (kuerzere Playlist -> Absturz).
  trackDisplayIndices = [];

  const cameFrom = currentView === "playlist" ? previousView : currentView;
  showView("playlist");
  previousView = cameFrom;

  playlistList.querySelectorAll(".playlist-item").forEach((el, i) => {
    el.classList.toggle("active", i === idx);
  });

  applyPlaylistCover(playlistCover, currentPlaylist);
  playlistTitle.textContent = currentPlaylist.name;
  playlistTrackCount.textContent = t("{count} Titel", { count: currentPlaylist.tracks.length });
  // Eine Suche in der vorherigen Playlist soll nicht unsichtbar in die neue
  // durchschlagen - die Sortierung dagegen ist eine allgemeine Vorliebe
  // ("ich will Playlists immer nach Titel sehen") und bleibt bewusst erhalten.
  playlistSearchQuery = "";
  playlistSearchInput.value = "";
  // Shuffle-Reihenfolge und "zuletzt gehört" gehören zur SPIELENDEN
  // Playlist und bleiben beim bloßen Ansehen unangetastet - neu gebaut
  // wird erst, wenn hier tatsächlich etwas gestartet wird (playInPlaylist).
  renderTrackTable();
  loadRecommendations();
  // Alle Songtexte dieser Playlist sofort im Hintergrund vorladen - beim
  // Mikro-Klick kommen sie dann verzögerungsfrei aus dem Memory-Cache.
  prefetchPlaylistLyrics(currentPlaylist);
  prefetchMissingCovers(currentPlaylist);
}

/* ===== Confirm / Rename Modals ===== */
let confirmCallback = null;
function showConfirmModal(title, text, onConfirm) {
  confirmModalTitle.textContent = title;
  confirmModalText.textContent = text;
  confirmCallback = onConfirm;
  confirmModal.classList.remove("hidden");
}
function hideConfirmModal() {
  confirmModal.classList.add("hidden");
  confirmCallback = null;
}
confirmModalOk.addEventListener("click", () => {
  const cb = confirmCallback;
  hideConfirmModal();
  if (cb) cb();
});
confirmModalCancel.addEventListener("click", hideConfirmModal);
confirmModalClose.addEventListener("click", hideConfirmModal);
confirmModal.addEventListener("click", (e) => {
  if (e.target === confirmModal) hideConfirmModal();
});

/* Ein Eingabefeld im eigenen Fenster - bewusst KEIN window.prompt():
   die Android-WebView zeigt Prompts standardmäßig gar nicht an und gibt
   sofort null zurück. Was auf dem Rechner noch funktioniert, wäre auf dem
   Handy also eine tote Schaltfläche. Deshalb läuft jede Texteingabe über
   dieses Fenster; die Überschrift ist austauschbar. */
let renameCallback = null;
const renameModalTitle = renameModal.querySelector(".modal-header h3");
const RENAME_DEFAULT_TITLE = "Playlist umbenennen";
function showRenameModal(currentName, onSave, title) {
  const key = title || RENAME_DEFAULT_TITLE;
  renameModalTitle.dataset.i18n = key;
  renameModalTitle.textContent = t(key);
  renameInput.value = currentName;
  renameCallback = onSave;
  renameModal.classList.remove("hidden");
  renameInput.focus();
  renameInput.select();
}
function hideRenameModal() {
  renameModal.classList.add("hidden");
  renameCallback = null;
}
renameModalOk.addEventListener("click", () => {
  const value = renameInput.value.trim();
  const cb = renameCallback;
  hideRenameModal();
  if (cb && value) cb(value);
});
renameInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") renameModalOk.click();
  if (e.key === "Escape") {
    e.preventDefault(); // nur dieses Fenster, nicht auch das darunter (globaler Escape-Handler)
    hideRenameModal();
  }
});
renameModalCancel.addEventListener("click", hideRenameModal);
renameModalClose.addEventListener("click", hideRenameModal);
renameModal.addEventListener("click", (e) => {
  if (e.target === renameModal) hideRenameModal();
});

/* ===== Playlist Delete / Rename ===== */
/* Alles, was lokal unter "<Playlist>::<Datei>" gespeichert ist (Wiedergaben,
   Verlauf, Weiterhören-Positionen), auf den neuen Namen umziehen - sonst
   waren nach dem Umbenennen Statistik und Daily Mix dieser Playlist leer.
   Dazu den Wiedergabe-Kontext: ohne das fand resyncAfterLibraryRefresh die
   spielende Playlist unter dem alten Namen nicht mehr und "Weiter" ging ins
   Leere. */
/* ===== Eigene Playlist-Reihenfolge (Seitenleiste per Ziehen) =====
   Gespeichert als Namensliste - neue Playlists stehen hinten in der
   Reihenfolge des Backends, Umbenennen nimmt den Platz mit. */
const PLAYLIST_ORDER_KEY = "playlistOrder";
function loadPlaylistOrder() {
  try { return JSON.parse(localStorage.getItem(PLAYLIST_ORDER_KEY) || "[]") || []; } catch (_) { return []; }
}
function applyPlaylistOrder(list) {
  const order = loadPlaylistOrder();
  if (!order.length) return list;
  const pos = new Map(order.map((n, i) => [n, i]));
  return list
    .map((pl, i) => ({ pl, i }))
    .sort((a, b) => (pos.has(a.pl.name) ? pos.get(a.pl.name) : 1e6 + a.i) - (pos.has(b.pl.name) ? pos.get(b.pl.name) : 1e6 + b.i))
    .map((x) => x.pl);
}
function movePlaylist(from, to) {
  if (from === to || from < 0 || to < 0 || from >= library.length || to >= library.length) return;
  const [m] = library.splice(from, 1);
  library.splice(to, 0, m);
  try { localStorage.setItem(PLAYLIST_ORDER_KEY, JSON.stringify(library.map((p) => p.name))); } catch (_) {}
  renderSidebar();
  const active = library.indexOf(currentPlaylist);
  if (currentView === "playlist" && active !== -1) {
    playlistList.querySelectorAll(".playlist-item").forEach((el, i) => el.classList.toggle("active", i === active));
  }
  if (currentView === "library" && typeof renderLibraryGrid === "function") renderLibraryGrid();
}

function migratePlaylistName(oldName, newName) {
  if (!newName || oldName === newName) return;
  const order = loadPlaylistOrder();
  const at = order.indexOf(oldName);
  if (at !== -1) {
    order[at] = newName;
    try { localStorage.setItem(PLAYLIST_ORDER_KEY, JSON.stringify(order)); } catch (_) {}
  }
  const prefix = `${oldName}::`;
  [PLAY_COUNTS_KEY, RESUME_KEY].forEach((key) => {
    try {
      const map = JSON.parse(localStorage.getItem(key) || "{}");
      let changed = false;
      Object.keys(map).forEach((k) => {
        if (!k.startsWith(prefix)) return;
        const moved = `${newName}::${k.slice(prefix.length)}`;
        // Wiedergaben zusammenzählen, eine Weiterhören-Position übernehmen.
        map[moved] = key === PLAY_COUNTS_KEY ? (map[moved] || 0) + map[k] : map[k];
        delete map[k];
        changed = true;
      });
      if (changed) localStorage.setItem(key, JSON.stringify(map));
    } catch (_) { /* kaputter Eintrag - dann eben nicht umziehen */ }
  });
  const hist = loadPlayHistory();
  if (hist.some((e) => e && e.playlist === oldName)) {
    hist.forEach((e) => { if (e && e.playlist === oldName) e.playlist = newName; });
    try {
      localStorage.setItem(PLAY_HISTORY_KEY, JSON.stringify(hist));
    } catch (_) { /* Speicher voll */ }
  }
  const likedMoved = [...likedTracks].filter((k) => k.startsWith(prefix));
  if (likedMoved.length) {
    likedMoved.forEach((k) => {
      likedTracks.delete(k);
      likedTracks.add(`${newName}::${k.slice(prefix.length)}`);
    });
    try {
      localStorage.setItem(LIKED_KEY, JSON.stringify([...likedTracks]));
    } catch (_) { /* Speicher voll */ }
  }
  if (playingPlaylist && playingPlaylist.name === oldName) playingPlaylist = { ...playingPlaylist, name: newName };
  if (currentPlaylist && currentPlaylist.name === oldName) currentPlaylist = { ...currentPlaylist, name: newName };
  if (nowPlayingMeta && nowPlayingMeta.playlist === oldName) nowPlayingMeta.playlist = newName;
  userQueue.forEach((e) => { if (e.playlist === oldName) e.playlist = newName; });
  document.dispatchEvent(new CustomEvent("reson-playlist-renamed", { detail: { oldName, newName } }));
}

deletePlaylistBtn.addEventListener("click", () => {
  if (!currentPlaylist) return;
  showConfirmModal(
    t("Playlist löschen?"),
    t('„{name}" mit {count} Titeln wird unwiderruflich gelöscht.', { name: currentPlaylist.name, count: currentPlaylist.tracks.length }),
    async () => {
      const name = currentPlaylist.name;
      try {
        const res = await fetch(`/api/library/playlist/${encodeURIComponent(name)}`, {
          method: "DELETE",
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || t("Löschen fehlgeschlagen."));
        if (nowPlayingMeta) stopIfNowPlaying(name, nowPlayingMeta.file);
        document.dispatchEvent(new CustomEvent("reson-playlist-renamed", { detail: { oldName: name, newName: null } }));
        showToast(t("Playlist gelöscht"));
        await refreshLibrary();
        showView("library");
      } catch (err) {
        showToast(err.message || t("Löschen fehlgeschlagen."));
      }
    }
  );
});

renamePlaylistBtn.addEventListener("click", () => {
  if (!currentPlaylist) return;
  showRenameModal(currentPlaylist.name, async (newName) => {
    const oldName = currentPlaylist.name;
    try {
      const res = await fetch(`/api/library/playlist/${encodeURIComponent(oldName)}/rename`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ new_name: newName }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t("Umbenennen fehlgeschlagen."));
      showToast(t("Playlist umbenannt"));
      migratePlaylistName(oldName, data.name);
      await refreshLibrary();
      const idx = library.findIndex((p) => p.name === data.name);
      if (idx !== -1) selectPlaylist(idx);
    } catch (err) {
      showToast(err.message || t("Umbenennen fehlgeschlagen."));
    }
  });
});

/* ===== Track Removal ===== */
/* Läuft genau dieser Titel gerade? Dann anhalten und die Leiste räumen -
   sonst zeigt der Player weiter auf eine Datei, die im Papierkorb liegt. */
function stopIfNowPlaying(playlistName, file) {
  if (!nowPlayingMeta || nowPlayingMeta.playlist !== playlistName || nowPlayingMeta.file !== file) return;
  cancelCrossfadePrep();
  audioEl.pause();
  audioEl.removeAttribute("src");
  currentTrackIndex = -1;
  nowPlayingMeta = null;
  hidePlayerBar();
  updatePlayButton(false);
  pbTitle.textContent = t("Kein Titel ausgewählt");
  pbArtist.textContent = "—";
  updateVideoButtonVisibility();
  closeVideoViewIfOpenForTrackChange();
  if (!lyricsOverlay.classList.contains("hidden")) closeLyrics();
}

async function deleteTrack(index) {
  if (!currentPlaylist || !currentPlaylist.tracks[index]) return;
  const track = currentPlaylist.tracks[index];
  const playlistName = currentPlaylist.name;
  try {
    const res = await fetch(
      `/api/library/track/${encodeURIComponent(playlistName)}/${encodeURIComponent(track.file)}`,
      { method: "DELETE" }
    );
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || t("Löschen fehlgeschlagen."));
    if (data.trash_id) {
      showUndoToast(t('„{title}" entfernt', { title: track.title }), () => undoDelete(data.trash_id));
    } else {
      showToast(t('„{title}" entfernt', { title: track.title }));
    }
    stopIfNowPlaying(playlistName, track.file);
    // Neu zeichnen und den Index des weiterlaufenden Titels nachziehen
    // erledigt refreshLibrary (resyncAfterLibraryRefresh) - auch wenn der
    // gelöschte Titel aus einer ANDEREN als der spielenden Playlist kam.
    await refreshLibrary();
  } catch (err) {
    showToast(err.message || t("Löschen fehlgeschlagen."));
  }
}

/* ===== Recommendations ===== */
let currentRecIds = [];

async function loadRecommendations(excludeIds) {
  if (!currentPlaylist) return;
  const playlistName = currentPlaylist.name;
  const params = new URLSearchParams({ playlist: playlistName });
  if (excludeIds && excludeIds.length) params.set("exclude", excludeIds.join(","));

  let recs = [];
  try {
    const res = await fetch(`/api/library/recommendations?${params.toString()}`);
    const data = await res.json();
    recs = data.recommendations || [];
  } catch (_) {
    recs = [];
  }

  // The user may have already clicked into a different playlist by the time
  // this resolves - drop stale results instead of rendering them.
  if (!currentPlaylist || currentPlaylist.name !== playlistName) return;

  currentRecIds = recs.map((r) => r.video_id);
  renderRecommendations(recs);
}

function renderRecommendations(recs) {
  recsGrid.innerHTML = "";
  if (!recs.length) {
    const empty = document.createElement("div");
    empty.className = "card-sub";
    empty.textContent = t("Gerade keine Vorschläge gefunden.");
    recsGrid.appendChild(empty);
    return;
  }
  recs.forEach((rec) => {
    const card = document.createElement("div");
    card.className = "card";
    card.title = t("Auf YouTube ansehen");

    const coverWrap = document.createElement("div");
    coverWrap.className = "card-cover-wrap";
    const img = document.createElement("img");
    img.className = "card-cover";
    // Bilder ausserhalb des Sichtfensters erst laden, wenn man dorthin
    // scrollt, und das Dekodieren neben dem Hauptthread laufen lassen.
    img.loading = "lazy";
    img.decoding = "async";
    img.src = kartenBild(rec.cover) || PLACEHOLDER_COVER;
    img.alt = "";
    coverWrap.appendChild(img);

    const title = document.createElement("div");
    title.className = "card-title";
    title.textContent = rec.title;
    const sub = document.createElement("div");
    sub.className = "card-sub";
    sub.textContent = rec.artist || t("Unbekannter Interpret");

    card.append(coverWrap, title, sub);
    card.addEventListener("click", () => window.open(rec.url, "_blank", "noopener"));
    recsGrid.appendChild(card);
  });
}

recsRefreshBtn.addEventListener("click", async () => {
  recsRefreshBtn.classList.add("spinning");
  recsGrid.classList.add("swapping");
  await loadRecommendations(currentRecIds);
  recsGrid.classList.remove("swapping");
  setTimeout(() => recsRefreshBtn.classList.remove("spinning"), 600);
});

/* ===== Bulk-Edit =====
   Mehrere Titel markieren, dann Album/Cover für alle auf einmal ändern
   (statt jeden Track einzeln). Checkboxen leben in der bestehenden
   .col-index-Zelle jeder Zeile, per CSS nur im Auswahlmodus sichtbar - kein
   Re-Render der Tabelle beim Umschalten nötig. */
let bulkSelectMode = false;
let bulkSelectedFiles = new Set();
let lastBulkClickedIndex = -1;

function toggleTrackSelection(file, selected) {
  if (selected) bulkSelectedFiles.add(file);
  else bulkSelectedFiles.delete(file);
  updateBulkEditBar();
}

// Shift-Klick: alle Zeilen zwischen dem zuletzt angeklickten Index und dem
// aktuellen markieren - die naheliegendste Antwort auf "wie wähle ich
// mehrere aus", ohne jede Zeile einzeln anklicken zu müssen.
function selectTrackRange(fromIndex, toIndex) {
  if (!currentPlaylist) return;
  // Bewusst ueber die ANGEZEIGTE Reihenfolge, nicht ueber die rohen
  // Array-Indices: bei aktiver Sortierung/Suche liegen zwei benachbarte
  // sichtbare Zeilen nicht mehr zwingend bei benachbarten currentPlaylist.
  // tracks-Indices - ein Bereich "von Index X bis Y" waere dann eine ganz
  // andere (und falsche) Auswahl als das, was der Nutzer optisch shift-
  // geklickt hat.
  //
  // Quelle dafuer ist trackDisplayIndices und NICHT mehr das DOM: seit der
  // Virtualisierung stehen nur die sichtbaren Zeilen im Baum, ein Bereich
  // ueber mehrere Bildschirmhoehen waere darueber gar nicht auffindbar.
  const fromPos = trackDisplayIndices.indexOf(fromIndex);
  const toPos = trackDisplayIndices.indexOf(toIndex);
  if (fromPos === -1 || toPos === -1) return;
  const [lo, hi] = fromPos < toPos ? [fromPos, toPos] : [toPos, fromPos];
  for (let pos = lo; pos <= hi; pos++) {
    const track = currentPlaylist.tracks[trackDisplayIndices[pos]];
    if (track) bulkSelectedFiles.add(track.file);
  }
  // Sichtbare Haekchen nachziehen; alle anderen entstehen beim Bauen der
  // Zeile ohnehin schon angehakt (buildTrackRow liest bulkSelectedFiles).
  trackTableBody.querySelectorAll(".track-row").forEach((row) => {
    const track = currentPlaylist.tracks[Number(row.dataset.index)];
    const cb = row.querySelector(".track-select-checkbox");
    if (track && cb) cb.checked = bulkSelectedFiles.has(track.file);
  });
  updateBulkEditBar();
}

/* Die gerade ANGEZEIGTEN Titel (Suche + Sortierung), nicht die ganze
   Playlist. "Alle auswählen" muss sich auf das beziehen, was der Nutzer vor
   sich sieht: bei aktiver Suche markierte es vorher trotzdem die komplette
   Playlist - ein anschliessendes Album-/Cover-Bulk-Update hat dann Titel
   ueberschrieben, die gar nicht in der Liste standen. */
function displayedTrackFiles() {
  if (!currentPlaylist) return [];
  return playbackOrderIndices(currentPlaylist)
    .map((i) => currentPlaylist.tracks[i])
    .filter(Boolean)
    .map((tr) => tr.file);
}

function allDisplayedSelected() {
  const files = displayedTrackFiles();
  return files.length > 0 && files.every((f) => bulkSelectedFiles.has(f));
}

function updateBulkEditBar() {
  const count = bulkSelectedFiles.size;
  bulkEditCount.textContent = t("{count} ausgewählt", { count });
  bulkEditAlbumBtn.disabled = count === 0;
  bulkEditCoverBtn.disabled = count === 0;
  bulkEditSelectAllBtn.textContent = t(
    allDisplayedSelected() ? "Auswahl aufheben" : "Alle auswählen"
  );
}

function setBulkSelectMode(enabled) {
  bulkSelectMode = enabled;
  bulkSelectedFiles.clear();
  lastBulkClickedIndex = -1;
  trackTable.classList.toggle("bulk-select-active", enabled);
  bulkSelectBtn.classList.toggle("active", enabled);
  bulkEditBar.classList.toggle("hidden", !enabled);
  trackTable.querySelectorAll(".track-select-checkbox").forEach((cb) => { cb.checked = false; });
  updateBulkEditBar();
}

bulkEditSelectAllBtn.addEventListener("click", () => {
  if (!currentPlaylist) return;
  const files = displayedTrackFiles();
  if (!files.length) return;
  // Nur die angezeigten ab-/anwaehlen. Eine Auswahl, die vor dem Tippen in
  // der Suche entstanden ist, bleibt dabei bestehen - sie war ja gewollt.
  if (allDisplayedSelected()) files.forEach((f) => bulkSelectedFiles.delete(f));
  else files.forEach((f) => bulkSelectedFiles.add(f));
  trackTableBody.querySelectorAll(".track-row").forEach((row) => {
    const track = currentPlaylist.tracks[Number(row.dataset.index)];
    const cb = row.querySelector(".track-select-checkbox");
    if (track && cb) cb.checked = bulkSelectedFiles.has(track.file);
  });
  updateBulkEditBar();
});

async function submitBulkUpdate(payload) {
  if (!currentPlaylist || !bulkSelectedFiles.size) return;
  const playlistName = currentPlaylist.name;
  try {
    const res = await fetch("/api/library/bulk-update", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        playlist_name: playlistName,
        filenames: [...bulkSelectedFiles],
        ...payload,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || t("Bulk-Bearbeitung fehlgeschlagen."));
    const failedNote = data.failed ? t(", {count} fehlgeschlagen", { count: data.failed }) : "";
    showToast(t("{count} Titel aktualisiert{failedNote}", { count: data.updated, failedNote }));
    setBulkSelectMode(false);
    await refreshLibrary();
    const idx = library.findIndex((p) => p.name === playlistName);
    if (idx !== -1) selectPlaylist(idx);
  } catch (err) {
    showToast(err.message || t("Bulk-Bearbeitung fehlgeschlagen."));
  }
}

bulkSelectBtn.addEventListener("click", () => setBulkSelectMode(!bulkSelectMode));
bulkEditCancelBtn.addEventListener("click", () => setBulkSelectMode(false));
bulkEditAlbumBtn.addEventListener("click", () => {
  showRenameModal("", (value) => submitBulkUpdate({ album: value }), "Neues Album für die ausgewählten Titel");
});
bulkEditCoverBtn.addEventListener("click", () => bulkEditCoverInput.click());
bulkEditCoverInput.addEventListener("change", async () => {
  const file = bulkEditCoverInput.files[0];
  bulkEditCoverInput.value = "";
  if (!file) return;
  const buf = await file.arrayBuffer();
  await submitBulkUpdate({
    cover_data: Array.from(new Uint8Array(buf)),
    cover_mime: file.type || "image/jpeg",
  });
});

/* ===== Track Table =====
   Nur der sichtbare Ausschnitt steht wirklich im DOM ("Virtualisierung").
   Vorher wurde JEDE Zeile gebaut - haeppchenweise zwar, aber am Ende lagen
   bei 115 Titeln rund 1700 Elemente mit ihren Ereignisbehandlungen im
   Baum, und jedes Suchzeichen baute alles neu auf. Jetzt haengen nur die
   Zeilen im Dokument, die man auch sehen kann; darueber und darunter haelt
   je eine leere Platzhalterzeile die richtige Gesamthoehe, damit der
   Rollbalken stimmt und das Scrollen sich normal anfuehlt.

   Voraussetzung dafuer ist eine EINHEITLICHE Zeilenhoehe. Die ist hier
   gegeben (40px Bild + 2x10px Innenabstand, Titel und Interpret sind
   einzeilig mit Auslassungspunkten, siehe .track-title im CSS) - sie wird
   trotzdem einmal am echten Element gemessen statt fest verdrahtet, damit
   eine spaetere CSS-Aenderung nicht stillschweigend zu falschen Abstaenden
   fuehrt.

   Das Fenster rastet in Bloecken ein: waehrend des Scrollens wird also
   nicht bei jeder Zeile neu gebaut, sondern erst, wenn der sichtbare
   Bereich einen Block weiterwandert. */
const TRACK_VIRTUAL_BLOCK = 25; // Zeilen pro Raststufe
// Puffer ober- und unterhalb des Sichtfensters. Ein Block reicht: das sind
// rund 1500px Vorrat in jede Richtung, und weil das Fenster in Bloecken
// einrastet, wird ohnehin erst nach 25 gescrollten Zeilen neu gebaut.
const TRACK_VIRTUAL_OVERSCAN = TRACK_VIRTUAL_BLOCK;
const TRACK_ROW_HEIGHT_FALLBACK = 61;
const TRACK_COLUMN_COUNT = 7;

const trackScrollContainer = document.querySelector(".content-scroll");

function makeTrackSpacer() {
  const tr = document.createElement("tr");
  tr.className = "track-spacer";
  tr.setAttribute("aria-hidden", "true");
  const td = document.createElement("td");
  td.colSpan = TRACK_COLUMN_COUNT;
  tr.appendChild(td);
  return tr;
}
const trackSpacerTop = makeTrackSpacer();
const trackSpacerBottom = makeTrackSpacer();

let trackRowHeight = 0; // 0 = noch nicht gemessen
let trackDisplayIndices = []; // Original-Indices in der GERADE angezeigten Reihenfolge
// Zu WELCHER Playlist trackDisplayIndices gehört. Wird ein Titel von der
// Startseite oder aus der Suche gestartet (playTrackIn), wechselt die
// laufende Playlist, ohne dass die Tabelle neu gebaut wird - die Indices
// gehörten dann noch zur vorher angesehenen Playlist.
let trackDisplayForPlaylist = null;
let trackWindowStart = -1;
let trackWindowEnd = -1;

function buildTrackRow(track, i, displayNum) {
    const tr = document.createElement("tr");
    tr.className = "track-row";
    tr.dataset.index = i;
    // Beim Bauen gleich richtig markieren: die Zeile des laufenden Titels
    // kann beim Scrollen jederzeit neu entstehen.
    if (i === currentTrackIndex && currentPlaylist === playingPlaylist) tr.classList.add("playing");

    const tdIndex = document.createElement("td");
    tdIndex.className = "col-index";
    // displayNum ist die sichtbare Position (1., 2., 3. ... in der GERADE
    // angezeigten, evtl. sortierten/gefilterten Reihenfolge) - i bleibt der
    // echte Index in currentPlaylist.tracks, den Wiedergabe/Loeschen/etc.
    // brauchen. Beides absichtlich getrennt, sonst wuerde Sortieren die
    // Nummerierung wild durcheinanderwuerfeln statt sauber 1..N zu zeigen.
    tdIndex.innerHTML = `<span class="track-num">${displayNum ?? i + 1}</span><span class="track-play-icon">▶</span>`;
    const selectCb = document.createElement("input");
    selectCb.type = "checkbox";
    selectCb.className = "track-select-checkbox";
    selectCb.checked = bulkSelectedFiles.has(track.file);
    selectCb.addEventListener("click", (e) => {
      e.stopPropagation();
      if (e.shiftKey && lastBulkClickedIndex !== -1) {
        selectCb.checked = true;
        selectTrackRange(lastBulkClickedIndex, i);
      } else {
        toggleTrackSelection(track.file, selectCb.checked);
      }
      lastBulkClickedIndex = i;
    });
    tdIndex.prepend(selectCb);

    const tdTitle = document.createElement("td");
    const cell = document.createElement("div");
    cell.className = "track-title-cell";
    const img = document.createElement("img");
    img.className = "track-thumb";
    // Feste Masse als Attribut (nicht nur im CSS): der Platz steht damit
    // schon fest, bevor das Bild da ist - kein Nachrutschen der Zeile.
    // loading="lazy" haelt Bilder ausserhalb des Sichtfensters zurueck,
    // decoding="async" laesst das Dekodieren neben dem Hauptthread laufen.
    img.width = 40;
    img.height = 40;
    img.loading = "lazy";
    img.decoding = "async";
    img.src = coverFor(track);
    img.alt = "";
    const text = document.createElement("div");
    text.className = "track-text";
    const title = document.createElement("div");
    title.className = "track-title";
    title.textContent = track.title;
    const artist = document.createElement("div");
    artist.className = "track-artist";
    artist.textContent = track.artist || t("Unbekannter Interpret");
    text.append(title, artist);
    cell.append(img, text);
    tdTitle.appendChild(cell);

    const tdAlbum = document.createElement("td");
    tdAlbum.textContent = track.album || "—";

    const tdDuration = document.createElement("td");
    tdDuration.className = "col-duration";
    tdDuration.textContent = track.duration ? fmtTime(track.duration) : "—";

    // ⋯ (U+22EF, reines Textzeichen - kein Emoji-Risiko wie bei 🔀/⏸):
    // Menü mit "Als nächstes spielen" / "An Warteschlange anhängen".
    const tdMore = document.createElement("td");
    tdMore.className = "col-more";
    const moreBtn = document.createElement("button");
    moreBtn.type = "button";
    moreBtn.className = "track-more-btn";
    moreBtn.innerHTML = icon("more");
    moreBtn.title = t("Optionen");
    moreBtn.setAttribute("aria-label", t("Optionen"));
    moreBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openTrackMoreMenu(moreBtn, track, i);
    });
    tdMore.appendChild(moreBtn);

    const tdAdd = document.createElement("td");
    tdAdd.className = "col-add";
    const addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.className = "track-add-btn";
    addBtn.innerHTML = icon("plus");
    addBtn.title = t("Zu Playlist hinzufügen");
    addBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openAddMenu(addBtn, { source_playlist: currentPlaylist.name, filename: track.file });
    });
    tdAdd.appendChild(addBtn);

    const tdRemove = document.createElement("td");
    tdRemove.className = "col-remove";
    const removeBtn = document.createElement("button");
    removeBtn.className = "track-remove-btn";
    removeBtn.innerHTML = icon("trash");
    removeBtn.title = t("Aus Playlist entfernen");
    removeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      deleteTrack(i);
    });
    tdRemove.appendChild(removeBtn);

    tr.append(tdIndex, tdTitle, tdAlbum, tdDuration, tdMore, tdAdd, tdRemove);
    tr.addEventListener("click", (e) => {
      if (bulkSelectMode) {
        if (e.shiftKey && lastBulkClickedIndex !== -1) {
          selectTrackRange(lastBulkClickedIndex, i);
        } else {
          selectCb.checked = !selectCb.checked;
          toggleTrackSelection(track.file, selectCb.checked);
        }
        lastBulkClickedIndex = i;
        return;
      }
      // Klick auf den bereits laufenden Track: pausieren bzw. fortsetzen
      // statt von vorne zu starten.
      if (nowPlayingMeta && nowPlayingMeta.stream_url === track.stream_url) {
        togglePlayPause();
      } else {
        playFromView(i);
      }
    });
    return tr;
}

/* ===== Playlist-Sortierung + Songsuche =====
   Sortiert/filtert NUR die Anzeige - currentPlaylist.tracks selbst bleibt
   unangetastet (Wiedergabereihenfolge/Shuffle/Warteschlange hängen weiter
   an der echten Array-Reihenfolge). renderTrackTable() berechnet bei jedem
   Aufruf frisch, welche Original-Indices in welcher Reihenfolge angezeigt
   werden - dadurch bleibt Sortierung/Suche automatisch auch nach einem
   Neu-Rendern (Playlist-Wechsel, Löschen, Undo, ...) erhalten, ohne dass
   jede Stelle, die renderTrackTable() aufruft, selbst daran denken müsste. */
let playlistSortKey = "manual"; // "manual" | "title" | "artist" | "album" | "added" | "duration"
let playlistSortDir = 1; // 1 = aufsteigend, -1 = absteigend
let playlistSearchQuery = "";

const PLAYLIST_SORT_COMPARATORS = {
  title: (a, b) => (a.title || "").localeCompare(b.title || "", undefined, { sensitivity: "base" }),
  artist: (a, b) => (a.artist || "").localeCompare(b.artist || "", undefined, { sensitivity: "base" }),
  album: (a, b) => (a.album || "").localeCompare(b.album || "", undefined, { sensitivity: "base" }),
  added: (a, b) => (a.added || 0) - (b.added || 0),
  duration: (a, b) => (a.duration || 0) - (b.duration || 0),
};

function getSortedFilteredIndices() {
  const tracks = currentPlaylist.tracks;
  let indices = tracks.map((_, i) => i);

  const q = playlistSearchQuery.trim().toLowerCase();
  if (q) {
    indices = indices.filter((i) => {
      const tr = tracks[i];
      return (tr.title || "").toLowerCase().includes(q) || (tr.artist || "").toLowerCase().includes(q);
    });
  }

  const cmp = PLAYLIST_SORT_COMPARATORS[playlistSortKey];
  if (cmp) {
    indices.sort((ia, ib) => cmp(tracks[ia], tracks[ib]) * playlistSortDir);
  }
  return indices;
}

function renderTrackTable() {
  trackDisplayIndices = getSortedFilteredIndices();
  trackDisplayForPlaylist = currentPlaylist;
  playlistSearchEmpty.classList.toggle("hidden", !(playlistSearchQuery.trim() && !trackDisplayIndices.length));
  trackTableBody.textContent = "";
  trackTableBody.append(trackSpacerTop, trackSpacerBottom);
  trackWindowStart = -1;
  trackWindowEnd = -1;
  updateTrackWindow();
  // Die Beschriftung haengt an den ANGEZEIGTEN Titeln - nach jedem Filtern
  // oder Sortieren kann aus "Alle auswählen" ein "Auswahl aufheben" werden.
  if (bulkSelectMode) updateBulkEditBar();
}

/* Zeilenhoehe am echten Element messen. Solange die Playlist-Ansicht
   ausgeblendet ist, hat nichts eine Hoehe - dann bleibt der Naeherungswert
   stehen und beim naechsten sichtbaren Durchlauf wird nachgemessen. */
function measureTrackRowHeight() {
  const row = trackTableBody.querySelector(".track-row");
  if (!row) return;
  const h = row.getBoundingClientRect().height;
  if (h > 1 && Math.abs(h - trackRowHeight) > 0.5) {
    trackRowHeight = h;
    trackWindowStart = -1; // erzwingt einen Neuaufbau mit der richtigen Hoehe
    updateTrackWindow();
  }
}

function updateTrackWindow() {
  const total = trackDisplayIndices.length;
  if (!total) {
    trackSpacerTop.firstChild.style.height = "0px";
    trackSpacerBottom.firstChild.style.height = "0px";
    return;
  }
  const rowH = trackRowHeight || TRACK_ROW_HEIGHT_FALLBACK;

  // Wo faengt der Tabellenkoerper innerhalb des Rollbereichs an? Der obere
  // Platzhalter ist sein erstes Kind, dessen Oberkante verschiebt sich also
  // NICHT mit der Fenstergroesse - der Wert bleibt beim Scrollen gueltig.
  let bodyTop = 0;
  if (trackScrollContainer) {
    bodyTop =
      trackTableBody.getBoundingClientRect().top -
      trackScrollContainer.getBoundingClientRect().top +
      trackScrollContainer.scrollTop;
  }
  const viewTop = (trackScrollContainer ? trackScrollContainer.scrollTop : 0) - bodyTop;
  const viewHeight = trackScrollContainer ? trackScrollContainer.clientHeight : 800;

  const firstVisible = Math.max(0, Math.floor(viewTop / rowH));
  const lastVisible = Math.min(total, Math.ceil((viewTop + viewHeight) / rowH));
  // Auf Bloecke einrasten: so wird nicht bei jeder gescrollten Zeile neu
  // gebaut, sondern nur alle TRACK_VIRTUAL_BLOCK Zeilen.
  const start = Math.max(0, Math.floor((firstVisible - TRACK_VIRTUAL_OVERSCAN) / TRACK_VIRTUAL_BLOCK) * TRACK_VIRTUAL_BLOCK);
  const end = Math.min(total, Math.ceil((lastVisible + TRACK_VIRTUAL_OVERSCAN) / TRACK_VIRTUAL_BLOCK) * TRACK_VIRTUAL_BLOCK);
  if (start === trackWindowStart && end === trackWindowEnd) return;

  const prevStart = trackWindowStart;
  const prevEnd = trackWindowEnd;
  trackWindowStart = start;
  trackWindowEnd = end;

  // Beim Scrollen ueberlappt das neue Fenster das alte: die Zeilen, die
  // schon stehen, bleiben stehen. Frueher wurden ALLE Zeilen neu gebaut -
  // dann blendete anim.js die sichtbaren Zeilen gestaffelt neu ein und die
  // Cover luden neu, die Liste war bei jedem Block kurz leer.
  const keepFrom = Math.max(start, prevStart);
  const keepTo = Math.min(end, prevEnd);
  const reuse = prevStart >= 0 && keepFrom < keepTo;
  // Beim Scrollen nachgebaute Zeilen erscheinen sofort, ohne Einblenden -
  // auch nach einem weiten Sprung (Rollbalken gezogen). Nur ein frischer
  // Aufbau (Playlist geoeffnet, sortiert, gefiltert) blendet ein.
  const noFade = prevStart >= 0;
  const build = (from, to) => {
    const fragment = document.createDocumentFragment();
    for (let pos = from; pos < to; pos++) {
      const origIdx = trackDisplayIndices[pos];
      const row = buildTrackRow(currentPlaylist.tracks[origIdx], origIdx, pos + 1);
      if (noFade) {
        row.dataset.noFade = "";
        row.querySelector(".track-thumb")?.setAttribute("data-no-fade", "");
      }
      fragment.appendChild(row);
    }
    return fragment;
  };

  trackSpacerTop.firstChild.style.height = `${start * rowH}px`;
  trackSpacerBottom.firstChild.style.height = `${(total - end) * rowH}px`;
  if (reuse) {
    // Raus, was das Fenster verlassen hat (oben bzw. unten) ...
    for (let n = keepFrom - prevStart; n > 0; n--) trackSpacerTop.nextSibling.remove();
    for (let n = prevEnd - keepTo; n > 0; n--) trackSpacerBottom.previousSibling.remove();
    // ... und nur die neuen Zeilen dazu.
    if (start < keepFrom) trackSpacerTop.after(build(start, keepFrom));
    if (keepTo < end) trackTableBody.insertBefore(build(keepTo, end), trackSpacerBottom);
  } else {
    // Alte Zeilen zwischen den Platzhaltern raus, neue rein - in einem Zug,
    // damit dazwischen kein halb gefuellter Zustand gezeichnet wird.
    let node = trackSpacerTop.nextSibling;
    while (node && node !== trackSpacerBottom) {
      const next = node.nextSibling;
      node.remove();
      node = next;
    }
    trackTableBody.insertBefore(build(start, end), trackSpacerBottom);
  }

  if (!trackRowHeight) measureTrackRowHeight();
}

/* Scrollen und Groessenaenderungen nachziehen - beides gebuendelt ueber
   requestAnimationFrame, damit ein Schwall Scroll-Ereignisse hoechstens
   einen Neuaufbau pro Bild ausloest. */
let trackWindowRaf = 0;
function scheduleTrackWindowUpdate() {
  if (trackWindowRaf) return;
  trackWindowRaf = requestAnimationFrame(() => {
    trackWindowRaf = 0;
    updateTrackWindow();
  });
}
if (trackScrollContainer) {
  trackScrollContainer.addEventListener("scroll", scheduleTrackWindowUpdate, { passive: true });
}
window.addEventListener("resize", () => {
  // Die Zeilenhoehe kann sich mit der Fensterbreite aendern (mobile
  // Medienabfragen), deshalb hier neu messen statt nur neu zu fenstern.
  measureTrackRowHeight();
  scheduleTrackWindowUpdate();
});

let playlistSearchDebounce = null;
playlistSearchInput.addEventListener("input", () => {
  playlistSearchQuery = playlistSearchInput.value;
  // Beim Tippen nicht bei jedem Zeichen die ganze Liste neu bestimmen -
  // Sortieren und Filtern laufen ueber alle Titel, das lohnt erst, wenn
  // der Nutzer kurz innehaelt.
  clearTimeout(playlistSearchDebounce);
  playlistSearchDebounce = setTimeout(renderTrackTable, 120);
});

function updateSortDirBtn() {
  playlistSortDirBtn.classList.toggle("hidden", playlistSortKey === "manual");
  playlistSortDirBtn.classList.toggle("desc", playlistSortDir === -1);
}
playlistSortSelect.addEventListener("change", () => {
  playlistSortKey = playlistSortSelect.value;
  playlistSortDir = 1;
  updateSortDirBtn();
  renderTrackTable();
});
playlistSortDirBtn.addEventListener("click", () => {
  playlistSortDir *= -1;
  updateSortDirBtn();
  renderTrackTable();
});

/* Nur die betroffenen Zeilen anfassen statt bei jedem Titelwechsel ueber
   alle zu laufen.
   Bewusst ueber eine Abfrage nach der Klasse statt ueber ein gemerktes
   Element: die virtualisierte Liste wirft Zeilen beim Scrollen aus dem
   Dokument. Ein gemerktes Element koennte also laengst abgehaengt sein -
   die Klasse davon zu entfernen brachte dann nichts, und eine inzwischen
   neu gebaute Zeile waere fuer immer als "spielt gerade" markiert
   geblieben. Im Dokument stehen ohnehin nur rund 50 Zeilen. */
function highlightPlayingRow() {
  // Läuft gerade eine andere Playlist als die angezeigte, ist hier nichts
  // zu markieren - sonst leuchtete der Titel mit demselben Index.
  const index = currentPlaylist === playingPlaylist ? currentTrackIndex : -1;
  trackTableBody.querySelectorAll(".track-row.playing").forEach((row) => {
    if (Number(row.dataset.index) !== index) row.classList.remove("playing");
  });
  if (index < 0) return;
  const row = trackTableBody.querySelector(`.track-row[data-index="${currentTrackIndex}"]`);
  // Fehlt die Zeile, ist sie gerade ausserhalb des Sichtfensters -
  // buildTrackRow setzt die Klasse dann selbst, sobald sie entsteht.
  if (row) row.classList.add("playing");
}

