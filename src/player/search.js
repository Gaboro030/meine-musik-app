/* ===== Add to Playlist =====
   Shared dropdown used by every "add a song somewhere" entry point (Home
   recent/discover cards, search results, playlist track rows). Posts to
   /api/playlists/add-track, which handles both an already-downloaded
   library track (source_playlist + filename, just copies the file) and a
   not-yet-downloaded video_id (downloads + tags it straight into the
   target playlist). */
let addMenuEl = null;
function closeAddMenu() {
  if (addMenuEl) {
    addMenuEl.remove();
    addMenuEl = null;
  }
}
document.addEventListener("click", closeAddMenu);

async function addTrackToPlaylist(targetPlaylist, trackData) {
  try {
    const preset = trackData.video_id ? getQualityPreset() : null;
    const res = await fetch("/api/playlists/add-track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ target_playlist: targetPlaylist, ...trackData, ...(preset || {}) }),
    });
    const data = await res.json();
    if (!res.ok || data.error) throw new Error(data.error || t("Hinzufügen fehlgeschlagen."));
    showToast(t('Zu „{playlist}" hinzugefügt', { playlist: targetPlaylist }));
    await refreshLibrary();
  } catch (err) {
    showToast(err.message || t("Hinzufügen fehlgeschlagen."));
  }
}

function openAddMenu(anchorBtn, trackData) {
  closeAddMenu();
  const menu = document.createElement("div");
  menu.className = "add-to-playlist-menu";

  if (!library.length) {
    const empty = document.createElement("div");
    empty.className = "add-to-playlist-empty";
    empty.textContent = t("Noch keine Playlist vorhanden");
    menu.appendChild(empty);
  }
  library.forEach((pl) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "add-to-playlist-item";
    item.textContent = pl.name;
    item.addEventListener("click", (e) => {
      e.stopPropagation();
      closeAddMenu();
      addTrackToPlaylist(pl.name, trackData);
    });
    menu.appendChild(item);
  });

  const newRow = document.createElement("div");
  newRow.className = "add-to-playlist-new";
  const newInput = document.createElement("input");
  newInput.type = "text";
  newInput.placeholder = t("Neue Playlist …");
  newInput.maxLength = 180;
  newInput.addEventListener("click", (e) => e.stopPropagation());
  newInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") newBtn.click();
  });
  const newBtn = document.createElement("button");
  newBtn.type = "button";
  newBtn.textContent = "+";
  newBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const name = newInput.value.trim();
    if (!name) return;
    closeAddMenu();
    addTrackToPlaylist(name, trackData);
  });
  newRow.append(newInput, newBtn);
  menu.appendChild(newRow);

  document.body.appendChild(menu);
  const rect = anchorBtn.getBoundingClientRect();
  const top = Math.min(rect.bottom + 4, window.innerHeight - menu.offsetHeight - 8);
  const left = Math.min(rect.left, window.innerWidth - 232);
  menu.style.top = `${Math.max(8, top)}px`;
  menu.style.left = `${Math.max(8, left)}px`;
  addMenuEl = menu;
}

function attachAddButton(coverWrap, trackData, className = "card-add-btn") {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = className;
  btn.innerHTML = icon("plus");
  btn.title = t("Zu Playlist hinzufügen");
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    openAddMenu(btn, trackData);
  });
  coverWrap.appendChild(btn);
  return btn;
}


/* ===== Global Search =====
   Runs entirely against the already-loaded `library` array - no round trip
   to the server needed, so results render instantly on every keystroke.
   Kept independent of showView()'s home/library/playlist state machine:
   entering search just hides those sections and shows searchView, leaving
   `currentView` untouched so clearing the query can restore it exactly. */
function setSearchActive(active) {
  [emptyState, homeView, libraryView, playlistView, trashView, duplicatesView, statsView, healthView, historyView].forEach((el) => {
    if (active) el.classList.add("hidden");
  });
  searchView.classList.toggle("hidden", !active);
  if (!active) {
    showView(currentView);
  }
}

function renderSearchSongs(matches) {
  searchSongsGrid.innerHTML = "";
  searchSongsSection.classList.toggle("hidden", !matches.length);
  if (!matches.length) return;
  matches.forEach(({ track, plIdx, trackIdx }) => {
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
    img.src = coverFor(track);
    img.alt = "";
    const playBtn = document.createElement("button");
    playBtn.className = "card-play-btn";
    playBtn.innerHTML = icon("play");
    playBtn.title = t("Abspielen");
    playBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      exitSearchAndPlay(plIdx, trackIdx);
    });
    coverWrap.append(img, playBtn);
    attachAddButton(coverWrap, { source_playlist: library[plIdx].name, filename: track.file });

    const title = document.createElement("div");
    title.className = "card-title";
    title.textContent = track.title;
    const sub = document.createElement("div");
    sub.className = "card-sub";
    sub.textContent = `${track.artist || t("Unbekannter Interpret")} · ${library[plIdx].name}`;

    card.append(coverWrap, title, sub);
    card.addEventListener("click", () => exitSearchAndPlay(plIdx, trackIdx));
    searchSongsGrid.appendChild(card);
  });
}

function renderSearchPlaylists(matches) {
  searchPlaylistsGrid.innerHTML = "";
  searchPlaylistsSection.classList.toggle("hidden", !matches.length);
  if (!matches.length) return;
  matches.forEach(({ pl, plIdx }) => {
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
    coverWrap.appendChild(img);

    const title = document.createElement("div");
    title.className = "card-title";
    title.textContent = pl.name;
    const sub = document.createElement("div");
    sub.className = "card-sub";
    sub.textContent = t("{count} Titel", { count: pl.tracks.length });

    card.append(coverWrap, title, sub);
    card.addEventListener("click", () => exitSearchAndOpenPlaylist(plIdx));
    searchPlaylistsGrid.appendChild(card);
  });
}

function exitSearchAndPlay(plIdx, trackIdx) {
  searchInput.value = "";
  setSearchActive(false);
  playTrackIn(plIdx, trackIdx);
}

function exitSearchAndOpenPlaylist(plIdx) {
  searchInput.value = "";
  setSearchActive(false);
  selectPlaylist(plIdx);
}

/* Online part of the search: hits YT Music via the backend, so it can
   find ANY song - not just what's already downloaded. Debounced (the
   local part stays instant per keystroke), and token-guarded so a slow
   response for an old query can't overwrite newer results. Cards reuse
   the Discover download flow: ⬇ saves straight into the "Entdeckt"
   playlist. */
const searchOnlineGrid = document.getElementById("searchOnlineGrid");
let onlineSearchTimer = null;
let onlineSearchToken = 0;

/* ===== Suchverlauf =====
   Zuletzt gesuchte Begriffe (nicht jeder Tastendruck - erst wenn die
   Online-Suche wirklich feuert, also der Nutzer beim Tippen kurz
   innegehalten hat) als Vorschläge, sobald die Suchleiste fokussiert und
   noch leer ist. */
const SEARCH_HISTORY_KEY = "searchHistory";
const SEARCH_HISTORY_MAX = 8;

function getSearchHistory() {
  try {
    const arr = JSON.parse(localStorage.getItem(SEARCH_HISTORY_KEY) || "[]");
    return Array.isArray(arr) ? arr : [];
  } catch (_) {
    return [];
  }
}

function saveSearchHistoryEntry(q) {
  const query = q.trim();
  if (!query) return;
  let history = getSearchHistory().filter((h) => h.toLowerCase() !== query.toLowerCase());
  history.unshift(query);
  localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(history.slice(0, SEARCH_HISTORY_MAX)));
}

function removeSearchHistoryEntry(q) {
  localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(getSearchHistory().filter((h) => h !== q)));
  renderSearchHistoryDropdown();
}

function hideSearchHistoryDropdown() {
  searchHistoryDropdown.classList.add("hidden");
}

function renderSearchHistoryDropdown() {
  const history = getSearchHistory();
  searchHistoryDropdown.innerHTML = "";
  if (!history.length) {
    hideSearchHistoryDropdown();
    return;
  }
  history.forEach((q) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "search-history-item";
    const icon = document.createElement("span");
    icon.className = "search-history-icon";
    icon.innerHTML = window.icon("history");
    const text = document.createElement("span");
    text.className = "search-history-text";
    text.textContent = q;
    const remove = document.createElement("span");
    remove.className = "search-history-remove";
    remove.innerHTML = window.icon("x");
    remove.addEventListener("click", (e) => {
      e.stopPropagation();
      removeSearchHistoryEntry(q);
    });
    item.append(icon, text, remove);
    item.addEventListener("click", () => {
      searchInput.value = q;
      performSearch();
      hideSearchHistoryDropdown();
    });
    searchHistoryDropdown.appendChild(item);
  });
  const clearBtn = document.createElement("button");
  clearBtn.type = "button";
  clearBtn.className = "search-history-clear";
  clearBtn.textContent = t("Suchverlauf löschen");
  clearBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    localStorage.removeItem(SEARCH_HISTORY_KEY);
    hideSearchHistoryDropdown();
  });
  searchHistoryDropdown.appendChild(clearBtn);
  searchHistoryDropdown.classList.remove("hidden");
}

searchInput.addEventListener("focus", () => {
  if (!searchInput.value.trim()) renderSearchHistoryDropdown();
});
document.addEventListener("click", (e) => {
  if (e.target !== searchInput && !searchHistoryDropdown.contains(e.target)) hideSearchHistoryDropdown();
});

function updateSearchNothingState() {
  const anySectionVisible = !searchSongsSection.classList.contains("hidden") ||
    !searchPlaylistsSection.classList.contains("hidden") ||
    !searchOnlineSection.classList.contains("hidden");
  searchNothingAtAll.classList.toggle("hidden", anySectionVisible);
}

function renderOnlineResults(results) {
  searchOnlineGrid.innerHTML = "";
  searchOnlineSection.classList.toggle("hidden", !results.length);
  updateSearchNothingState();
  if (!results.length) return;
  results.forEach((rec) => searchOnlineGrid.appendChild(buildDiscoverCard(rec)));
}

async function runOnlineSearch(q, token) {
  try {
    const res = await fetch(`/api/library/search-online?q=${encodeURIComponent(q)}`);
    const data = await res.json();
    if (token !== onlineSearchToken) return; // stale response for an older query
    renderOnlineResults(data.results || []);
  } catch (_) {
    if (token === onlineSearchToken) renderOnlineResults([]);
  }
}

function performSearch() {
  const q = searchInput.value.trim().toLowerCase();
  hideSearchHistoryDropdown();
  if (!q) {
    setSearchActive(false);
    clearTimeout(onlineSearchTimer);
    onlineSearchToken++;
    return;
  }
  // No library.length guard: with an empty library the local sections just
  // come up empty, but the online search still has to work.
  setSearchActive(true);

  const matchedTracks = [];
  const matchedPlaylists = [];
  library.forEach((pl, plIdx) => {
    if (pl.name.toLowerCase().includes(q)) matchedPlaylists.push({ pl, plIdx });
    pl.tracks.forEach((t, trackIdx) => {
      const haystack = `${t.title} ${t.artist || ""} ${t.album || ""}`.toLowerCase();
      if (haystack.includes(q)) matchedTracks.push({ track: t, plIdx, trackIdx });
    });
  });

  renderSearchSongs(matchedTracks);
  renderSearchPlaylists(matchedPlaylists);

  // Keep the online section visible with a loading hint while its request
  // is in flight, rather than hiding it and popping back in a moment
  // later - avoids the "did my search do anything?" flash, especially
  // when nothing local matched (the common "search a creator I haven't
  // downloaded yet" case this section exists for).
  searchOnlineGrid.innerHTML = "";
  searchOnlineSection.classList.remove("hidden");
  const loading = document.createElement("div");
  loading.className = "card-sub";
  loading.textContent = t("Suche online …");
  searchOnlineGrid.appendChild(loading);
  updateSearchNothingState();
  clearTimeout(onlineSearchTimer);
  const token = ++onlineSearchToken;
  onlineSearchTimer = setTimeout(() => {
    saveSearchHistoryEntry(searchInput.value.trim());
    runOnlineSearch(searchInput.value.trim(), token);
  }, 450);
}

searchInput.addEventListener("input", performSearch);

/* ===== Offline Download (WLAN/Handy) =====
   Fetches every track's stream_url as a blob and triggers a real browser
   download via a throwaway <a download> - works over the same WLAN once
   the server is reachable at the PC's LAN IP (server already binds
   0.0.0.0). Sequential with a short pause between tracks so the browser
   doesn't treat a burst of programmatic downloads as spam and block them. */
function safeClientFilename(name) {
  return (name || "track").replace(/[\\/:*?"<>|]/g, "_").trim() || "track";
}

async function downloadPlaylistOffline() {
  if (!currentPlaylist || !currentPlaylist.tracks.length) return;
  const tracks = currentPlaylist.tracks;
  offlineDownloadBtn.disabled = true;
  let failed = 0;
  for (let i = 0; i < tracks.length; i++) {
    const track = tracks[i];
    showToast(t('⬇️ Offline-Download {current}/{total}: „{title}"', { current: i + 1, total: tracks.length, title: track.title }));
    try {
      const res = await fetch(track.stream_url);
      if (!res.ok) throw new Error("Stream fehlgeschlagen");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      // Echte Endung der Datei - ein mp4-Video als ".mp3" gespeichert öffnet
      // danach kein Player mehr richtig.
      const ext = (/\.[a-z0-9]{2,4}$/i.exec(track.file || "") || [".mp3"])[0].toLowerCase();
      a.download = `${safeClientFilename(track.title)}${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      await new Promise((resolve) => setTimeout(resolve, 400));
    } catch (err) {
      failed += 1;
    }
  }
  offlineDownloadBtn.disabled = false;
  const okCount = tracks.length - failed;
  showToast(
    failed
      ? t("{ok} Titel offline gespeichert, {failed} fehlgeschlagen", { ok: okCount, failed })
      : t("Alle {ok} Titel offline gespeichert", { ok: okCount })
  );
}

offlineDownloadBtn.addEventListener("click", downloadPlaylistOffline);

