/* ===== Warteschlange (eigene "Als nächstes"-Queue + Panel) =====
   userQueue = volle Metadaten-Snapshots (nicht Indizes) - überlebt damit
   Playlist-Wechsel und Umsortieren der Quell-Playlist. Panel zeigt drei
   Abschnitte: eigene Queue (umsortierbar per Drag-Drop und ↑/↓-Buttons,
   löschbar), Gast-Queue der Party (löschbar, Server-synchronisiert via
   SSE queue_update) und eine Read-only-Vorschau der danach folgenden
   Playlist-Titel. */
const pbQueue = document.getElementById("pbQueue");
const queuePanel = document.getElementById("queuePanel");
const queuePanelBody = document.getElementById("queuePanelBody");
const queuePanelClose = document.getElementById("queuePanelClose");

function queueEntryFor(track) {
  return queueEntryForTrack(track, currentPlaylist ? currentPlaylist.name : "");
}

/* Was als Naechstes kommt, in Abspielreihenfolge: eigene Warteschlange, dann
   die spielende Playlist. queued = Platz in userQueue, index = Platz in der
   Playlist. Fuer Android Auto und die Fernbedienung. */
function upcomingEntries(limit) {
  const out = userQueue.slice(0, limit).map((q, i) => ({ playlist: q.playlist, file: q.file, title: q.title, artist: q.artist || "", queued: i }));
  if (!playingPlaylist) return out;
  const order = isShuffle && shuffleOrder.length ? shuffleOrder : playbackOrderIndices();
  const pos = order.indexOf(currentTrackIndex === -1 ? queueResumeIndex : currentTrackIndex);
  for (let i = 1; pos >= 0 && i < order.length && out.length < limit; i++) {
    if (pos + i >= order.length && !playlistLoops()) break;
    const index = order[(pos + i) % order.length];
    const x = playingPlaylist.tracks[index];
    if (x) out.push({ playlist: playingPlaylist.name, file: x.file, title: x.title, artist: x.artist || "", index });
  }
  return out;
}

function enqueueNext(track) {
  userQueue.unshift(queueEntryFor(track));
  showToast(t('Als Nächstes: „{title}"', { title: track.title }));
  renderQueuePanel();
}

function enqueueLast(track) {
  userQueue.push(queueEntryFor(track));
  showToast(t('In Warteschlange: „{title}"', { title: track.title }));
  renderQueuePanel();
}

let trackMoreMenuEl = null;
function closeTrackMoreMenu() {
  if (trackMoreMenuEl) {
    trackMoreMenuEl.anchor?.removeAttribute("aria-expanded");
    trackMoreMenuEl.remove();
    trackMoreMenuEl = null;
  }
}
// Gleiche Bedingung wie das Handy-Layout in styles.css.
const phoneLayout = window.matchMedia("(max-width: 900px) and (pointer: coarse), (max-height: 500px) and (pointer: coarse)");

/* ⋮ am Song. Am Handy ist das die EINZIGE Aktion in der Zeile (wie bei
   Spotify) - Hinzufuegen und Entfernen, am PC eigene Spalten, stehen dann
   mit im Menue, das als Blatt von unten kommt (styles.css). index = Platz
   in currentPlaylist.tracks, nur fuer "Entfernen" noetig. */
/* Kleines Menü an einem Knopf: [Icon, Text, Aktion, Stand rechts?, gefährlich?] */
function openMenu(anchorBtn, items) {
  // isConnected: die Zurück-Taste (back-nav.js) nimmt das Menü direkt aus der Seite.
  const again = trackMoreMenuEl?.isConnected && trackMoreMenuEl.anchor === anchorBtn;
  closeTrackMoreMenu();
  if (again) return;
  const menu = document.createElement("div");
  menu.className = "add-to-playlist-menu track-more-menu" + (phoneLayout.matches ? "" : " pop-menu");
  menu.setAttribute("role", "menu");
  for (const [iconName, label, fn, state, danger] of items) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "add-to-playlist-item" + (danger ? " is-danger" : "");
    b.setAttribute("role", "menuitem");
    b.innerHTML = icon(iconName);
    const text = document.createElement("span");
    text.textContent = label;
    b.append(text);
    if (state) { const s = document.createElement("small"); s.textContent = state; b.append(s); }
    b.addEventListener("click", (e) => { e.stopPropagation(); closeTrackMoreMenu(); fn(); });
    menu.appendChild(b);
  }
  document.body.appendChild(menu);
  anchorBtn.setAttribute("aria-expanded", "true");
  menu.anchor = anchorBtn;
  const r = anchorBtn.getBoundingClientRect();
  const below = r.bottom + 6 + menu.offsetHeight < innerHeight;
  menu.style.top = `${Math.max(8, below ? r.bottom + 6 : r.top - 6 - menu.offsetHeight)}px`;
  menu.style.left = `${Math.max(8, Math.min(r.left, innerWidth - menu.offsetWidth - 8))}px`;
  menu.style.transformOrigin = below ? "top" : "bottom";
  trackMoreMenuEl = menu;
  menu.querySelector("button").focus({ preventScroll: true });
}
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || !trackMoreMenuEl?.isConnected) return;
  e.stopPropagation();
  const anchor = trackMoreMenuEl.anchor;
  closeTrackMoreMenu();
  if (anchor) anchor.focus();
}, true);

document.getElementById("playlistMoreBtn").addEventListener("click", (e) => {
  e.stopPropagation();
  const via = (id) => () => document.getElementById(id).click();
  openMenu(e.currentTarget, [
    ["pencil", t("Umbenennen"), via("renamePlaylistBtn")],
    ["select", t("Mehrere auswählen"), via("bulkSelectBtn")],
    ["upload", t("Als M3U exportieren"), via("exportPlaylistBtn")],
    ["file", t("Als CSV exportieren"), via("exportPlaylistCsvBtn")],
    ["trash", t("Playlist löschen"), via("deletePlaylistBtn"), "", true],
  ]);
});

function openTrackMoreMenu(anchorBtn, track, index) {
  closeTrackMoreMenu();
  const phone = phoneLayout.matches;
  const menu = document.createElement("div");
  menu.className = "add-to-playlist-menu track-more-menu" + (phone ? "" : " pop-menu");
  if (phone) {
    const head = document.createElement("div");
    head.className = "track-more-head";
    const img = document.createElement("img");
    img.src = coverFor(track);
    img.alt = "";
    const text = document.createElement("div");
    text.className = "track-more-text";
    const title = document.createElement("div");
    title.className = "track-more-title";
    title.textContent = track.title;
    const artist = document.createElement("div");
    artist.className = "track-more-artist";
    artist.textContent = track.artist || t("Unbekannter Interpret");
    text.append(title, artist);
    head.append(img, text);
    menu.appendChild(head);
  }
  const mkItem = (label, iconName, fn) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "add-to-playlist-item";
    b.innerHTML = icon(iconName);
    b.append(t(label));
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      closeTrackMoreMenu();
      fn();
    });
    menu.appendChild(b);
  };
  mkItem("Als nächstes spielen", "next", () => enqueueNext(track));
  mkItem("An Warteschlange anhängen", "plus", () => enqueueLast(track));
  if (currentPlaylist) {
    mkItem("Zu Playlist hinzufügen", "folder", () =>
      openAddMenu(anchorBtn, { source_playlist: currentPlaylist.name, filename: track.file }));
  }
  if (phone) mkItem("Warteschlange anzeigen", "history", () => openQueuePanel());
  if (currentPlaylist && window.ResonTagEditor) {
    const plName = currentPlaylist.name;
    mkItem("Infos & Cover bearbeiten", "tag", () =>
      window.ResonTagEditor.open({ playlist: plName, file: track.file, title: track.title, artist: track.artist }));
  }
  if (currentPlaylist && Number.isInteger(index)) {
    mkItem("Aus Playlist entfernen", "trash", () => deleteTrack(index));
  }
  document.body.appendChild(menu);
  const rect = anchorBtn.getBoundingClientRect();
  const top = Math.min(rect.bottom + 4, window.innerHeight - menu.offsetHeight - 8);
  const left = Math.min(rect.left, window.innerWidth - 250);
  menu.style.top = `${Math.max(8, top)}px`;
  menu.style.left = `${Math.max(8, left)}px`;
  trackMoreMenuEl = menu;
}
document.addEventListener("click", () => closeTrackMoreMenu());

function openQueuePanel() {
  renderQueuePanel();
  queuePanel.classList.remove("hidden");
  pbQueue.classList.add("active");
}
function closeQueuePanel() {
  queuePanel.classList.add("hidden");
  pbQueue.classList.remove("active");
}
pbQueue.addEventListener("click", () => {
  if (queuePanel.classList.contains("hidden")) openQueuePanel();
  else closeQueuePanel();
});
queuePanelClose.addEventListener("click", closeQueuePanel);

/* Nicht-destruktive Vorschau: welche Playlist-Titel kommen nach den
   Queues dran. Spiegelt exakt die nextTrack()-Logik (inkl. Resume-Index
   und Shuffle-Reihenfolge), verändert aber nichts. */
function upcomingPlaylistTracks(maxCount) {
  if (!playingPlaylist || !playingPlaylist.tracks.length) return [];
  let fromIndex = currentTrackIndex;
  if (fromIndex === -1 && queueResumeIndex >= 0) fromIndex = queueResumeIndex;
  const out = [];
  if (isShuffle && shuffleOrder.length) {
    let pos = shuffleOrder.indexOf(fromIndex);
    for (let step = 1; step <= shuffleOrder.length - 1 && out.length < maxCount; step++) {
      const p = pos + step;
      if (p >= shuffleOrder.length && !playlistLoops()) break;
      const t = playingPlaylist.tracks[shuffleOrder[p % shuffleOrder.length]];
      if (t) out.push(t);
    }
    return out;
  }
  let idx = fromIndex;
  for (let step = 1; step <= playingPlaylist.tracks.length - 1 && out.length < maxCount; step++) {
    idx = neighbourTrackIndex(idx, 1);
    if (idx === -1) break;
    const t = playingPlaylist.tracks[idx];
    if (t) out.push(t);
  }
  return out;
}

let dragQIndex = null;

/* ===== Warteschlange als Daten (fuer den Vollbild-Player, queue-full.js) =====
   Eine Liste aus zwei Bereichen: "Als Naechstes" (eigene Queue) und
   "Danach" (kommende Playlist-Titel). Verschieben geht innerhalb eines
   Bereichs; "Danach" aendert nur die Reihenfolge dieser Wiedergabe. */
function upcomingPlaylistIndices(maxCount) {
  if (!playingPlaylist || !playingPlaylist.tracks.length) return [];
  let fromIndex = currentTrackIndex;
  if (fromIndex === -1 && queueResumeIndex >= 0) fromIndex = queueResumeIndex;
  const out = [];
  if (isShuffle && shuffleOrder.length) {
    const pos = shuffleOrder.indexOf(fromIndex);
    for (let step = 1; step <= shuffleOrder.length - 1 && out.length < maxCount; step++) {
      out.push(shuffleOrder[(pos + step) % shuffleOrder.length]);
    }
    return out;
  }
  let idx = fromIndex;
  for (let step = 1; step <= playingPlaylist.tracks.length - 1 && out.length < maxCount; step++) {
    idx = neighbourTrackIndex(idx, 1);
    if (idx === -1) break;
    out.push(idx);
  }
  return out;
}
function queueChanged() {
  renderQueuePanel();
  document.dispatchEvent(new CustomEvent("reson-queue-changed"));
  if (typeof djCancel === "function") djCancel(); // geplanter Uebergang passt nicht mehr
}
/* Kommenden Playlist-Titel `idx` direkt vor/hinter `targetIdx` setzen. */
function moveUpcoming(idx, targetIdx, after) {
  if (!playingPlaylist || idx === targetIdx) return;
  let order;
  if (isShuffle && shuffleOrder.length) order = shuffleOrder;
  else {
    order = playbackOrderIndices().slice();
    queueOrder = { pl: playingPlaylist, order };
  }
  const from = order.indexOf(idx);
  if (from === -1) return;
  order.splice(from, 1);
  let to = order.indexOf(targetIdx);
  if (to === -1) return order.splice(from, 0, idx);
  order.splice(after ? to + 1 : to, 0, idx);
  queueChanged();
}
function skipUpcoming(idx) {
  if (!playingPlaylist) return;
  let order;
  if (isShuffle && shuffleOrder.length) order = shuffleOrder;
  else {
    order = playbackOrderIndices().slice();
    queueOrder = { pl: playingPlaylist, order };
  }
  const at = order.indexOf(idx);
  if (at !== -1 && order.length > 1) order.splice(at, 1);
  queueChanged();
}
window.ResonQueue = {
  items(maxUpcoming = 50) {
    const user = userQueue.map((e, i) => ({ kind: "user", key: "u" + i + ":" + (e.file || e.title), i, title: e.title, artist: e.artist, cover: e.cover || PLACEHOLDER_COVER }));
    const next = upcomingPlaylistIndices(maxUpcoming).map((ix) => {
      const tr = playingPlaylist.tracks[ix];
      return { kind: "next", key: "n" + ix, i: ix, title: tr.title, artist: tr.artist, cover: coverFor(tr) };
    });
    return { user, next, playlist: playingPlaylist ? playingPlaylist.name : "", guests: liveQueue.length };
  },
  moveUser(from, to) {
    if (from === to || from < 0 || from >= userQueue.length) return;
    const [m] = userQueue.splice(from, 1);
    userQueue.splice(Math.max(0, Math.min(userQueue.length, to)), 0, m);
    queueChanged();
  },
  removeUser(i) { userQueue.splice(i, 1); queueChanged(); },
  moveUpcoming,
  skipUpcoming,
  playUser(i) { const [e] = userQueue.splice(i, 1); if (e) { playQueuedEntry(e, "user"); queueChanged(); } },
  playUpcoming(ix) { playTrack(ix); queueChanged(); },
};

/* Ähnliche Songs: alles vom selben Interpreten in der GESAMTEN Bibliothek
   (nicht nur der aktuellen Playlist), reiner Client-Abgleich gegen die
   schon geladene `library` - kein Server-Request nötig. Bewusst simpel
   (nur Interpret-Gleichheit) statt eines eigenen Empfehlungs-Backends. */
function similarTracks(maxCount) {
  if (!nowPlayingMeta || !nowPlayingMeta.artist) return [];
  const artist = nowPlayingMeta.artist.trim().toLowerCase();
  if (!artist) return [];
  const out = [];
  // Nach Titel statt Datei: derselbe Song liegt oft in zwei Playlists. Was
  // laeuft oder gleich ohnehin drankommt, ist kein Vorschlag.
  const key = (x) => `${x.title}|${x.artist}`.toLowerCase();
  const seen = new Set([nowPlayingMeta, ...userQueue, ...upcomingPlaylistTracks(50)].map(key));
  for (const pl of library) {
    for (let trackIdx = 0; trackIdx < pl.tracks.length; trackIdx++) {
      if (out.length >= maxCount) return out;
      const t = pl.tracks[trackIdx];
      if ((t.artist || "").trim().toLowerCase() !== artist || seen.has(key(t))) continue;
      seen.add(key(t));
      const plIdx = library.indexOf(pl);
      out.push({ track: t, plIdx, trackIdx });
    }
  }
  return out;
}

/* Kompakte "Als nächstes"-Vorschau in der Player-Leiste, ohne dafür das
   Queue-Panel öffnen zu müssen - spiegelt exakt peekNextEntry() (siehe
   Crossfade weiter unten), zeigt also immer denselben Titel, der bei
   Songende auch tatsächlich als nächstes drankäme. */
const pbNextUp = document.getElementById("pbNextUp");
function updateNextUpPreview() {
  if (!pbNextUp) return;
  const next = peekNextEntry();
  let title = "";
  let artist = "";
  if (next && next.kind === "playlist") {
    const t = playingPlaylist && playingPlaylist.tracks[next.index];
    if (t) {
      title = t.title;
      artist = t.artist;
    }
  } else if (next && next.entry) {
    title = next.entry.title;
    artist = next.entry.artist;
  }
  if (!title) {
    pbNextUp.textContent = "";
    pbNextUp.classList.add("hidden");
    return;
  }
  pbNextUp.textContent = t("Weiter: {title}", { title: `${title}${artist ? " – " + artist : ""}` });
  pbNextUp.classList.remove("hidden");
}

function isTrackAvailableLocally(title, artist) {
  const t = (title || "").trim().toLowerCase();
  if (!t) return false;
  const a = (artist || "").trim().toLowerCase();
  return library.some((pl) =>
    pl.tracks.some((tr) => (tr.title || "").trim().toLowerCase() === t && (tr.artist || "").trim().toLowerCase() === a)
  );
}

function queueSectionHeading(text) {
  const h = document.createElement("div");
  h.className = "queue-section-title";
  h.textContent = text;
  return h;
}

function queueRowBase(entry) {
  const row = document.createElement("div");
  row.className = "queue-row";
  const img = document.createElement("img");
  img.className = "queue-row-cover";
  img.loading = "lazy";
  img.decoding = "async";
  img.src = entry.cover || PLACEHOLDER_COVER;
  img.alt = "";
  const text = document.createElement("div");
  text.className = "queue-row-text";
  const title = document.createElement("div");
  title.className = "queue-row-title";
  title.textContent = entry.title;
  const artist = document.createElement("div");
  artist.className = "queue-row-artist";
  artist.textContent = entry.artist || t("Unbekannter Interpret");
  text.append(title, artist);
  row.append(img, text);
  return row;
}

function renderQueuePanel() {
  updateNextUpPreview();
  if (!queuePanelBody) return;
  queuePanelBody.innerHTML = "";
  // queue-full.js zeigt "Als Naechstes" und "Danach" (mit Ziehen) - hier
  // bleiben nur Party-Gaeste und aehnliche Songs.
  const newList = !!window.__resonQueueList;

  // --- Eigene Queue ---
  if (!newList) queuePanelBody.appendChild(
    queueSectionHeading(userQueue.length ? t("Als Nächstes ({count})", { count: userQueue.length }) : t("Als Nächstes"))
  );
  if (!newList && !userQueue.length) {
    const empty = document.createElement("div");
    empty.className = "queue-empty";
    empty.textContent = t("Leer - über ⋯ bei einem Song füllen.");
    queuePanelBody.appendChild(empty);
  }
  (newList ? [] : userQueue).forEach((entry, idx) => {
    const row = queueRowBase(entry);
    row.draggable = true;
    row.addEventListener("dragstart", (e) => {
      dragQIndex = idx;
      row.classList.add("dragging");
      e.dataTransfer.effectAllowed = "move";
    });
    row.addEventListener("dragend", () => {
      dragQIndex = null;
      renderQueuePanel();
    });
    row.addEventListener("dragover", (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      row.classList.add("drag-over");
    });
    row.addEventListener("dragleave", () => row.classList.remove("drag-over"));
    row.addEventListener("drop", (e) => {
      e.preventDefault();
      if (dragQIndex === null || dragQIndex === idx) return;
      const [moved] = userQueue.splice(dragQIndex, 1);
      userQueue.splice(idx, 0, moved);
      dragQIndex = null;
      renderQueuePanel();
    });

    const actions = document.createElement("div");
    actions.className = "queue-row-actions";
    // ↑/↓ zusätzlich zu Drag-Drop: auf Touch-Geräten gibt es kein HTML5-DnD.
    const up = document.createElement("button");
    up.type = "button";
    up.className = "queue-row-btn";
    up.textContent = "↑";
    up.title = t("Nach oben");
    up.disabled = idx === 0;
    up.addEventListener("click", () => {
      const [moved] = userQueue.splice(idx, 1);
      userQueue.splice(idx - 1, 0, moved);
      renderQueuePanel();
    });
    const down = document.createElement("button");
    down.type = "button";
    down.className = "queue-row-btn";
    down.textContent = "↓";
    down.title = t("Nach unten");
    down.disabled = idx === userQueue.length - 1;
    down.addEventListener("click", () => {
      const [moved] = userQueue.splice(idx, 1);
      userQueue.splice(idx + 1, 0, moved);
      renderQueuePanel();
    });
    const del = document.createElement("button");
    del.type = "button";
    del.className = "queue-row-btn queue-row-del";
    del.innerHTML = icon("x");
    del.title = t("Entfernen");
    del.addEventListener("click", () => {
      userQueue.splice(idx, 1);
      renderQueuePanel();
    });
    actions.append(up, down, del);
    row.appendChild(actions);
    queuePanelBody.appendChild(row);
  });

  // --- Gast-Queue (Party) ---
  if (liveQueue.length) {
    queuePanelBody.appendChild(queueSectionHeading(t("Von Gästen ({count})", { count: liveQueue.length })));
    liveQueue.forEach((entry) => {
      const row = queueRowBase(entry);
      // Offline-Indikator: liegt der Song schon lokal in der Bibliothek
      // (spielt sofort ohne Netzwerk) oder muss er von der Quelle des
      // Gasts gestreamt werden (braucht eine Verbindung)?
      const local = isTrackAvailableLocally(entry.title, entry.artist);
      const badge = document.createElement("span");
      badge.className = "queue-row-source-badge";
      badge.innerHTML = icon(local ? "disc" : "globe");
      badge.title = local ? t("Bereits in deiner Bibliothek - spielt lokal") : t("Nicht lokal vorhanden - wird gestreamt");
      row.appendChild(badge);
      const actions = document.createElement("div");
      actions.className = "queue-row-actions";
      const del = document.createElement("button");
      del.type = "button";
      del.className = "queue-row-btn queue-row-del";
      del.innerHTML = icon("x");
      del.title = t("Entfernen");
      del.addEventListener("click", () => {
        // Server broadcastet queue_update - liveQueue + Panel syncen darüber.
        fetch(`/api/queue/${entry.id}`, { method: "DELETE" }).catch(() => {});
      });
      actions.appendChild(del);
      row.appendChild(actions);
      queuePanelBody.appendChild(row);
    });
  }

  // --- Danach: Playlist-Vorschau ---
  const upcoming = newList ? [] : upcomingPlaylistTracks(8);
  if (upcoming.length) {
    queuePanelBody.appendChild(
      queueSectionHeading(t("Danach: {playlist}", { playlist: playingPlaylist ? playingPlaylist.name : "" }))
    );
    upcoming.forEach((t) => {
      const row = queueRowBase({ title: t.title, artist: t.artist, cover: coverFor(t) });
      row.classList.add("queue-row-upcoming");
      queuePanelBody.appendChild(row);
    });
  }

  // --- Ähnliche Songs (gleicher Interpret, ganze Bibliothek) ---
  const similar = similarTracks(8);
  if (similar.length) {
    queuePanelBody.appendChild(queueSectionHeading(t("Ähnliche Songs")));
    similar.forEach(({ track, plIdx, trackIdx }) => {
      const row = queueRowBase({ title: track.title, artist: track.artist, cover: coverFor(track) });
      row.classList.add("queue-row-clickable");
      row.addEventListener("click", () => {
        playTrackIn(plIdx, trackIdx);
        closeQueuePanel();
      });
      queuePanelBody.appendChild(row);
    });
  }
}

