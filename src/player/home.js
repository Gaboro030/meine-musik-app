/* ===== Load Library =====
   refreshLibrary() re-fetches and re-renders in place, without changing
   whatever view the user is currently looking at - loadLibrary() is only
   for the initial page load, which does want to land on Home. */
async function refreshLibrary() {
  try {
    const res = await fetch("/api/library");
    const data = await res.json();
    library = window.ResonAufraeumen.saeubern(applyPlaylistOrder(data.playlists || []));
  } catch (_) {
    // Ein kurzer Aussetzer darf die schon geladene Bibliothek nicht leeren
    // (Wiedergabe-Kontext, Ansicht und Warteschlangen-Vorschau hingen dran).
    if (library.length) return;
    library = [];
  }
  resyncAfterLibraryRefresh();
  // Android Auto liest die Bibliothek mit (nowplaying-native.js).
  document.dispatchEvent(new CustomEvent("reson-library-changed"));
  renderSidebar();
  if (library.length) {
    // Entdecken/Künstler-Reihen nur beim ersten Mal laden: die fragen YouTube
    // an und würfelten nach JEDEM Löschen, Download oder Cover-Fund die
    // Startseite neu durch. Dafür gibt es den eigenen Neu-laden-Knopf.
    renderHome({ discover: !homeDiscoverLoaded });
    renderLibraryGrid();
  }
}

/* Nach jedem Neuladen sind alle Playlist-Objekte neu. Angezeigte und
   spielende Playlist über den Namen wiederfinden, den laufenden Titel über
   die Datei - Löschen oder Hinzufügen verschiebt sonst die Indices, und
   "Weiter" spränge an die falsche Stelle. */
function resyncAfterLibraryRefresh() {
  const byName = (pl) => (pl ? library.find((p) => p.name === pl.name) || null : null);
  if (playingPlaylist) {
    const oldLength = playingPlaylist.tracks.length;
    const oldIndex = currentTrackIndex;
    const resumeTrack = playingPlaylist.tracks[queueResumeIndex];
    playingPlaylist = byName(playingPlaylist);
    if (playingPlaylist && resumeTrack) {
      queueResumeIndex = playingPlaylist.tracks.findIndex((tr) => tr.file === resumeTrack.file);
    }
    if (playingPlaylist && currentTrackIndex >= 0 && nowPlayingMeta && nowPlayingMeta.playlist === playingPlaylist.name) {
      currentTrackIndex = playingPlaylist.tracks.findIndex((tr) => tr.file === nowPlayingMeta.file);
      // Titel ist weg (Abgleich, Handy-Sync): "Weiter" macht an seiner
      // alten Stelle weiter statt wieder beim ersten Titel.
      if (currentTrackIndex === -1) queueResumeIndex = oldIndex - 1;
      // Playlist umbenannt: die alte Adresse gibt es nicht mehr, der
      // nächste Nachlade-Happen ins Leere bräche den Song ab.
      const now = playingPlaylist.tracks[currentTrackIndex];
      if (now && now.stream_url !== nowPlayingMeta.stream_url) {
        nowPlayingMeta.stream_url = now.stream_url;
        switchSourceKeepingPosition(now.stream_url);
      }
    }
    if (queueResumeIndex >= (playingPlaylist ? playingPlaylist.tracks.length : 0)) queueResumeIndex = -1;
    if (playingPlaylist && isShuffle && playingPlaylist.tracks.length !== oldLength) buildShuffleOrder();
    if (!playingPlaylist) {
      currentTrackIndex = -1;
      shuffleOrder = [];
    }
  }
  // Warteschlange: Gelöschtes raus, sonst endet es beim Abspielen in einem
  // Ladefehler. Nach dem Umbenennen stimmt die Adresse nicht mehr.
  if (userQueue.length) {
    const tracks = new Map();
    library.forEach((pl) => pl.tracks.forEach((tr) => tracks.set(`${pl.name}/${tr.file}`, tr)));
    const before = userQueue.length;
    userQueue = userQueue.filter((e) => {
      const tr = tracks.get(`${e.playlist}/${e.file}`);
      if (tr) e.stream_url = tr.stream_url;
      return tr;
    });
    if (userQueue.length !== before) renderQueuePanel();
  }
  if (currentPlaylist) {
    const viewed = byName(currentPlaylist);
    currentPlaylist = viewed;
    if (currentView === "playlist") {
      if (!viewed) {
        showView("library"); // Playlist ist weg (letzter Titel gelöscht)
      } else {
        // An Ort und Stelle neu zeichnen - Suche, Sortierung und
        // Scrollposition bleiben stehen (früher setzte jedes Löschen die
        // Suche zurück, weil die Playlist komplett neu geöffnet wurde).
        playlistTrackCount.textContent = t("{count} Titel", { count: viewed.tracks.length });
        applyPlaylistCover(playlistCover, viewed);
        renderTrackTable();
      }
    }
  }
}

async function loadLibrary() {
  await refreshLibrary();
  showView("home");
  restoreSession();
  // Songtexte der GESAMTEN Bibliothek im Hintergrund vorladen (Rust-Datei-
  // Cache macht das ab dem zweiten App-Start netzwerkfrei und praktisch
  // kostenlos) - Lyrics sind dann überall sofort da, nicht erst nach dem
  // Öffnen der jeweiligen Playlist. Ein späteres selectPlaylist() bricht
  // diesen Durchlauf ab und priorisiert die geöffnete Playlist.
  const all = { name: "", tracks: [] };
  for (const pl of library) {
    for (const t of pl.tracks || []) {
      all.tracks.push({ ...t, __pl: pl.name });
    }
  }
  if (all.tracks.length) {
    const token = ++playlistPrefetchToken;
    const queue = all.tracks;
    const worker = async () => {
      while (queue.length && token === playlistPrefetchToken) {
        const t = queue.shift();
        if (!t || !t.title) continue;
        try {
          await fetchLyricsData(t.__pl, t.file, t.title, t.artist, t.duration);
        } catch (_) { /* einzelner Fehlschlag stoppt den Rest nicht */ }
      }
    };
    // Einer reicht: jeder Abruf stellt bis zu drei Anfragen gleichzeitig, und
    // lrclib antwortet bei zu vielen mit "ServerOverloaded".
    worker();
  }
}

/* ===== View Switching ===== */
function showView(view) {
  // "Musik hinzufuegen" ist eine Ansicht im Inhaltsbereich wie Home.
  if (view === "downloader") {
    openDownloaderOverlay();
    return;
  }
  // getElementById statt der Konstante weiter unten: showView kann laufen,
  // bevor die definiert ist.
  const dlView = document.getElementById("downloaderOverlay");
  if (dlView && !dlView.classList.contains("hidden")) closeDownloaderOverlay({ silent: true });
  // Richtung fuer die Einblend-Animation (styles.css, BEWEGUNG): in eine
  // Playlist hinein kommt der Inhalt von rechts, zurueck von links.
  document.documentElement.dataset.nav =
    view === "playlist" && currentView !== "playlist" ? "forward"
      : currentView === "playlist" && view !== "playlist" ? "back"
        : "fade";
  // Trash/Duplikate/Statistik müssen auch bei leerer Bibliothek erreichbar
  // bleiben (Trash: alles könnte im Papierkorb liegen; Statistik/Duplikate:
  // sollen einfach "nichts da" anzeigen statt hinter dem Empty-State
  // verschwinden).
  const alwaysReachable =
    view === "trash" || view === "duplicates" || view === "stats" || view === "health" || view === "history" || view === "friends" || view === "devices";
  if (!library.length && !alwaysReachable) {
    emptyState.classList.remove("hidden");
    homeView.classList.add("hidden");
    libraryView.classList.add("hidden");
    playlistView.classList.add("hidden");
    trashView.classList.add("hidden");
    duplicatesView.classList.add("hidden");
    statsView.classList.add("hidden");
    healthView.classList.add("hidden");
    historyView.classList.add("hidden");
    friendsView.classList.add("hidden");
    devicesView.classList.add("hidden");
    navBackBtn.disabled = true;
    return;
  }

  emptyState.classList.add("hidden");
  homeView.classList.toggle("hidden", view !== "home");
  libraryView.classList.toggle("hidden", view !== "library");
  playlistView.classList.toggle("hidden", view !== "playlist");
  trashView.classList.toggle("hidden", view !== "trash");
  duplicatesView.classList.toggle("hidden", view !== "duplicates");
  statsView.classList.toggle("hidden", view !== "stats");
  healthView.classList.toggle("hidden", view !== "health");
  historyView.classList.toggle("hidden", view !== "history");
  friendsView.classList.toggle("hidden", view !== "friends");
  devicesView.classList.toggle("hidden", view !== "devices");

  document.querySelectorAll(".nav-item[data-view]").forEach((el) => {
    el.classList.toggle("active", el.dataset.view === view);
  });

  if (view !== "playlist") {
    previousView = view;
    playlistList.querySelectorAll(".playlist-item").forEach((el) => el.classList.remove("active"));
  }
  navBackBtn.disabled = view !== "playlist";
  if (view === "trash") loadTrash();
  if (view === "duplicates") loadDuplicates();
  if (view === "stats") renderStats();
  if (view === "health") loadHealthCheck();
  if (view === "history") renderHistory();
  if (view === "friends" && typeof window.refreshPartyQr === "function") window.refreshPartyQr();
  qrToggleBtn.classList.toggle("active", view === "friends");
  const syncBtn = document.getElementById("syncToggleBtn");
  if (syncBtn) syncBtn.classList.toggle("active", view === "devices");
  // Die virtualisierte Titelliste rechnet mit echten Massen. Solange die
  // Ansicht ausgeblendet war, ist alles 0 gewesen - jetzt, wo sie steht,
  // Zeilenhoehe nachmessen und das sichtbare Fenster neu bestimmen.
  if (view === "playlist") {
    measureTrackRowHeight();
    updateTrackWindow();
  }

  // "Zuletzt gehört" hat sich seitdem geändert
  if (view === "home" && currentView !== "home") renderHome({ discover: false });
  currentView = view;
  recordNav(view);
  placeNavIndicator();
}

/* Gleitende Markierung hinter dem aktiven Navigationspunkt - dieselbe
   Bauart wie in den Einstellungen (settings-ui.js), damit beides wie aus
   einem Guss wirkt. Sitzt hinter den Knoepfen und gleitet per transform. */
function placeNavIndicator() {
  const nav = document.getElementById("navMain");
  const ind = nav && nav.querySelector(".nav-ind");
  if (!ind) return;
  const on = nav.querySelector(".nav-item.active");
  if (!on || !on.offsetHeight) {
    ind.style.opacity = "0";
    return;
  }
  ind.style.opacity = "1";
  ind.style.width = on.offsetWidth + "px";
  ind.style.height = on.offsetHeight + "px";
  ind.style.transform = `translate(${on.offsetLeft}px, ${on.offsetTop}px)`;
}
window.addEventListener("resize", () => placeNavIndicator());
if (document.fonts) document.fonts.ready.then(() => placeNavIndicator());

navBackBtn.addEventListener("click", () => showView(previousView));

/* ===== Verlauf: Maus-Zurueck/-Vor, Alt+Pfeil =====
   Der Zurueck-Pfeil oben links ist weg (er ging nur aus einer Playlist
   zurueck). Stattdessen merkt sich die App jede Ansicht wie ein Browser:
   die seitlichen Maustasten (XButton1/2) und Alt+Links/Rechts gehen durch
   diesen Verlauf - vor UND zurueck. Ist eine Ebene offen (Einstellungen,
   Songtext, Downloader ...), schliesst Zurueck zuerst die. */
// var statt const: showView() kann schon laufen, bevor diese Zeilen dran
// waren (sonst ReferenceError in der "temporal dead zone").
var navHistory = [{ view: "home", pl: null }];
var navIndex = 0;
var navReplaying = false;

function recordNav(view) {
  if (navReplaying || !navHistory) return;
  const pl = view === "playlist" && currentPlaylist ? currentPlaylist.name : null;
  const cur = navHistory[navIndex];
  if (cur && cur.view === view && cur.pl === pl) return;
  navHistory.splice(navIndex + 1);
  navHistory.push({ view, pl });
  if (navHistory.length > 60) navHistory.shift();
  navIndex = navHistory.length - 1;
}

function goNav(delta) {
  let i = navIndex + delta;
  while (i >= 0 && i < navHistory.length) {
    const entry = navHistory[i];
    const plIdx = entry.view === "playlist" ? library.findIndex((p) => p.name === entry.pl) : -1;
    // Playlist inzwischen geloescht/umbenannt: Eintrag ueberspringen.
    if (entry.view === "playlist" && plIdx < 0) {
      navHistory.splice(i, 1);
      if (i <= navIndex) navIndex--;
      if (delta < 0) i--;
      continue;
    }
    navIndex = i;
    navReplaying = true;
    try {
      if (entry.view === "playlist") selectPlaylist(plIdx);
      else showView(entry.view);
    } finally {
      navReplaying = false;
    }
    return true;
  }
  return false;
}

function navBack() {
  // Offene Ebene zuerst schliessen (back-nav.js kennt sie alle).
  if (window.ResonLayers && window.ResonLayers.closeTop()) return;
  goNav(-1);
}
function navForward() {
  goNav(1);
}
window.ResonNav = { back: navBack, forward: navForward };

// Seitliche Maustasten. preventDefault auf allen drei Ereignissen: sonst
// fuehrt WebView2 zusaetzlich seine eigene Seiten-Navigation aus.
["mousedown", "mouseup", "auxclick"].forEach((type) => {
  document.addEventListener(type, (e) => {
    if (e.button !== 3 && e.button !== 4) return;
    e.preventDefault();
    e.stopPropagation();
    if (type !== "mouseup") return;
    if (e.button === 3) navBack();
    else navForward();
  }, true);
});
document.addEventListener("keydown", (e) => {
  if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (e.key === "ArrowLeft") navBack();
  else if (e.key === "ArrowRight") navForward();
  else return;
  e.preventDefault();
});

document.querySelectorAll(".nav-item[data-view]").forEach((el) => {
  el.addEventListener("click", () => showView(el.dataset.view));
});

/* ===== Home View ===== */
function greetingForNow() {
  const h = new Date().getHours();
  if (h >= 5 && h < 11) return t("Guten Morgen");
  if (h >= 11 && h < 18) return t("Guten Tag");
  if (h >= 18 && h < 22) return t("Guten Abend");
  return t("Gute Nacht");
}

/* Eine Karte für einen Song aus der Bibliothek. */
function songCard({ track, plIdx, trackIdx }, play = playTrackIn, subText = "") {
  const card = document.createElement("div");
  card.className = "card";
  card.title = track.artist ? `${track.title} – ${track.artist}` : track.title;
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
    play(plIdx, trackIdx);
  });
  coverWrap.append(img, playBtn);
  attachAddButton(coverWrap, { source_playlist: library[plIdx].name, filename: track.file });
  const title = document.createElement("div");
  title.className = "card-title";
  title.textContent = track.title;
  const sub = document.createElement("div");
  sub.className = "card-sub";
  sub.textContent = subText || track.artist || t("Unbekannter Interpret");
  card.append(coverWrap, title, sub);
  card.addEventListener("click", () => play(plIdx, trackIdx));
  return card;
}

/* Eine Reihe zeigt so viele Karten, wie nebeneinander passen (.one-row
   schneidet den Rest ab); hier nur grob genug für die Fensterbreite. */
const homeCols = () => Math.max(8, Math.ceil(innerWidth / 178));
let homeColsShown = 0;
window.addEventListener("resize", () => { if (library.length && homeCols() > homeColsShown) renderHome({ discover: false }); });

let homeDiscoverLoaded = false;
function renderHome({ discover = true } = {}) {
  homeGreeting.textContent = greetingForNow();
  homeColsShown = homeCols();

  const byKey = new Map();
  library.forEach((pl, plIdx) => pl.tracks.forEach((track, trackIdx) => byKey.set(`${pl.name}::${track.file}`, { track, plIdx, trackIdx })));
  const counts = loadPlayCounts();
  // Jeder Song steht nur einmal auf der Seite, auch wenn er in mehreren
  // Playlists liegt oder gerade gehört UND oft gehört wurde.
  const used = new Set();
  const row = (id, entries) => {
    const grid = document.getElementById(`${id}Grid`);
    grid.innerHTML = "";
    for (const e of entries) {
      if (grid.childElementCount >= homeColsShown) break;
      const song = e && `${e.track.artist}|${e.track.title}`.toLowerCase();
      if (!e || used.has(song)) continue;
      used.add(song);
      grid.appendChild(songCard(e));
    }
    document.getElementById(`${id}Section`).classList.toggle("hidden", !grid.childElementCount);
  };
  row("played", loadPlayHistory().map((h) => byKey.get(`${h.playlist}::${h.file}`)));
  row("dailyMix", Object.keys(counts).filter((k) => counts[k] > 1).sort((a, b) => counts[b] - counts[a]).map((k) => byKey.get(k)));
  row("recent", [...byKey.values()].sort((a, b) => (b.track.added || 0) - (a.track.added || 0)));

  renderMoodSection();
  if (discover) {
    homeDiscoverLoaded = true;
    loadDiscover();
  }
}

/* ===== Statistik-Seite =====
   Nutzt dieselben lokalen Play-Counts wie Daily Mix (loadPlayCounts) plus
   die kumulierte Hörzeit (LISTEN_TIME_KEY, siehe oben) - keine eigene
   Datenquelle, nur eine andere Aufbereitung derselben Zahlen. */
function fmtListenTime(totalSeconds) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  if (h > 0) return `${h} h ${m} min`;
  return `${m} min`;
}

function findTrackByPlayCountKey(key) {
  const sep = key.lastIndexOf("::");
  const plName = key.slice(0, sep);
  const file = key.slice(sep + 2);
  const pl = library.find((p) => p.name === plName);
  const track = pl && pl.tracks.find((t) => t.file === file);
  return track || null;
}

function renderStatsList(el, rows) {
  el.innerHTML = "";
  if (!rows.length) {
    el.innerHTML = `<div class="card-sub" style="padding:8px 0;">${t("Noch keine Wiedergaben.")}</div>`;
    return;
  }
  rows.forEach(([label, count], i) => {
    const row = document.createElement("div");
    row.className = "stats-list-row";
    const rank = document.createElement("span");
    rank.className = "stats-list-rank";
    rank.textContent = `${i + 1}.`;
    const labelEl = document.createElement("span");
    labelEl.className = "stats-list-label";
    labelEl.textContent = label;
    const countEl = document.createElement("span");
    countEl.className = "stats-list-count";
    countEl.textContent = `${count}×`;
    row.append(rank, labelEl, countEl);
    el.appendChild(row);
  });
}

function renderStats() {
  const totalSeconds = Number(localStorage.getItem(LISTEN_TIME_KEY)) || 0;
  document.getElementById("statsTotalListenTime").textContent = fmtListenTime(totalSeconds);

  const counts = loadPlayCounts();
  const withTracks = Object.entries(counts)
    .filter(([, count]) => count > 0)
    .map(([key, count]) => ({ track: findTrackByPlayCountKey(key), count }))
    .filter((e) => e.track);

  document.getElementById("statsTotalPlays").textContent = String(
    withTracks.reduce((sum, e) => sum + e.count, 0)
  );

  const topSongs = withTracks
    .slice()
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)
    .map((e) => [`${e.track.title} — ${e.track.artist || t("Unbekannter Interpret")}`, e.count]);
  renderStatsList(document.getElementById("statsTopSongs"), topSongs);

  const artistCounts = new Map();
  withTracks.forEach((e) => {
    const artist = e.track.artist || t("Unbekannter Interpret");
    artistCounts.set(artist, (artistCounts.get(artist) || 0) + e.count);
  });
  const topArtists = [...artistCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  renderStatsList(document.getElementById("statsTopArtists"), topArtists);
}

/* ===== Verlauf-Seite ===== */
function historyGroupLabel(ts) {
  const d = new Date(ts);
  const now = new Date();
  const startOfDay = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diffDays = Math.round((startOfDay(now) - startOfDay(d)) / 86400000);
  const locale = getLanguage() === "en" ? "en-US" : "de-DE";
  if (diffDays === 0) return t("Heute");
  if (diffDays === 1) return t("Gestern");
  if (diffDays > 1 && diffDays < 7) return d.toLocaleDateString(locale, { weekday: "long" });
  return d.toLocaleDateString(locale, { day: "2-digit", month: "2-digit", year: "numeric" });
}

function findLibraryIndicesByKey(playlistName, file) {
  const plIdx = library.findIndex((pl) => pl.name === playlistName);
  if (plIdx === -1) return null;
  const trackIdx = library[plIdx].tracks.findIndex((tr) => tr.file === file);
  if (trackIdx === -1) return null;
  return { plIdx, trackIdx };
}

function renderHistory() {
  const entries = loadPlayHistory();
  historyList.innerHTML = "";
  historyEmpty.classList.toggle("hidden", entries.length > 0);
  if (!entries.length) return;

  const locale = getLanguage() === "en" ? "en-US" : "de-DE";
  let lastGroup = null;
  entries.forEach((entry) => {
    const group = historyGroupLabel(entry.playedAt);
    if (group !== lastGroup) {
      const heading = document.createElement("div");
      heading.className = "history-group-heading";
      heading.textContent = group;
      historyList.appendChild(heading);
      lastGroup = group;
    }

    const row = document.createElement("div");
    row.className = "history-row";
    const thumb = document.createElement("img");
    thumb.className = "history-row-thumb";
    thumb.loading = "lazy";
    thumb.decoding = "async";
    const found = findLibraryIndicesByKey(entry.playlist, entry.file);
    thumb.src = coverFor(found ? library[found.plIdx].tracks[found.trackIdx] : entry);
    thumb.alt = "";
    const text = document.createElement("div");
    text.className = "history-row-text";
    const title = document.createElement("div");
    title.className = "history-row-title";
    title.textContent = entry.title;
    const artist = document.createElement("div");
    artist.className = "history-row-artist";
    artist.textContent = entry.artist || t("Unbekannter Interpret");
    text.append(title, artist);
    const time = document.createElement("div");
    time.className = "history-row-time";
    time.textContent = new Date(entry.playedAt).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
    row.append(thumb, text, time);
    row.addEventListener("click", () => {
      const found = findLibraryIndicesByKey(entry.playlist, entry.file);
      if (found) playTrackIn(found.plIdx, found.trackIdx);
      else showToast(t("Song ist nicht mehr in der Bibliothek."));
    });
    historyList.appendChild(row);
  });
}

historyClearBtn.addEventListener("click", () => {
  clearPlayHistory();
  renderHistory();
});

/* ===== Mood-Playlists (Home) =====
   Zuordnung in dieser Reihenfolge: Stichwort im Titel/Album, dann die
   gemessene Energie (dj-mix.js: Lautheit, Helligkeit, Schlagdichte im
   Vergleich zur eigenen Bibliothek). Noch nicht gemessene Titel gehören zu
   keiner Stimmung. */
const MOOD_DEFS = [
  { id: "chill", label: "Chill", keywords: ["chill", "acoustic", "lofi", "lo-fi", "slowed", "piano", "ballad", "unplugged", "relax", "calm", "sad"] },
  { id: "workout", label: "Workout", keywords: ["workout", "gym", "pump", "hardstyle", "phonk", "hard", "energy", "hype", "bass boosted"] },
  { id: "party", label: "Party", keywords: ["party", "dance", "club", "remix", "edm", "banger", "hits"] },
];
function moodByEnergy(track) {
  const dj = window.ResonDJ;
  const e = dj && dj.energyFor ? dj.energyFor(track.stream_url) : null;
  if (e == null) return null;
  if (e < 36) return "chill";
  const bpm = dj.bpmFor(track.stream_url);
  if (e >= 70 || (bpm && bpm > 132)) return "workout";
  return "party";
}

/* Nach und nach in noch unbekannte Titel hineinhören, einen alle paar
   Sekunden und nur nebenbei. Danach passen die Stimmungen wirklich. */
async function measureMoodsInBackground() {
  const dj = window.ResonDJ;
  if (!dj || !dj.measure) return;
  const next = library.flatMap((pl) => pl.tracks).find((x) => x.stream_url && dj.needsMeasure(x.stream_url) && !moodTried.has(x.stream_url));
  if (!next) {
    if (moodTried.size) renderMoodSection();
    return;
  }
  moodTried.add(next.stream_url);
  await dj.measure(next.stream_url);
  if (moodTried.size % 25 === 0) renderMoodSection();
  setTimeout(measureMoodsInBackground, 4000);
}
const moodTried = new Set();
setTimeout(measureMoodsInBackground, 25000);

const MOOD_MIN = 15; // darunter ist es keine Playlist, sondern Zufall

function buildMoodBuckets() {
  const buckets = { chill: [], workout: [], party: [] };
  library.forEach((pl, plIdx) => {
    pl.tracks.forEach((t, trackIdx) => {
      const text = `${t.title} ${t.album || ""}`.toLowerCase();
      const hit = MOOD_DEFS.find((m) => m.keywords.some((kw) => text.includes(kw)));
      const id = hit ? hit.id : moodByEnergy(t);
      if (id) buckets[id].push({ track: t, plIdx, trackIdx });
    });
  });
  return buckets;
}

function playMoodPlaylist(entries) {
  if (!entries.length) return;
  const shuffled = entries.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const [first, ...rest] = shuffled;
  playInPlaylist(library[first.plIdx], first.trackIdx);
  userQueue = rest.map((e) => queueEntryForTrack(e.track, library[e.plIdx].name));
  renderQueuePanel();
}

/* ===== Ganze Bibliothek mischen =====
   Bewusst ein eigener, separater Button (Home-Kopfzeile) statt am
   bestehenden Playlist-Shuffle dranzuhaengen - der mischt nur innerhalb
   EINER Playlist, das hier soll ausdruecklich ueber alle Playlists
   gleichzeitig gehen. Baut dieselbe {track, plIdx, trackIdx}-Liste wie
   playMoodPlaylist und nutzt dessen Shuffle+Queue-Aufbau 1:1 - kein Grund,
   Fisher-Yates + Queue-Befuellung ein zweites Mal zu schreiben.*/
function shuffleWholeLibrary() {
  const allTracks = [];
  library.forEach((pl, plIdx) => {
    pl.tracks.forEach((track, trackIdx) => {
      allTracks.push({ track, plIdx, trackIdx });
    });
  });
  if (!allTracks.length) {
    showToast(t("Bibliothek ist leer."));
    return;
  }
  playMoodPlaylist(allTracks);
}
shuffleLibraryBtn.addEventListener("click", shuffleWholeLibrary);

// queueEntryFor() (siehe Warteschlange weiter unten) geht von currentPlaylist
// aus - hier kommen die Tracks aber potenziell aus VIELEN verschiedenen
// Playlists, deshalb eine eigene kleine Variante mit explizitem Playlist-Namen.
function queueEntryForTrack(track, playlistName) {
  return {
    title: track.title,
    artist: track.artist || "",
    cover: track.cover || "",
    stream_url: track.stream_url,
    playlist: playlistName,
    file: track.file || "",
    duration: track.duration,
  };
}

function renderMoodSection() {
  const grid = document.getElementById("moodGrid");
  const section = document.getElementById("moodSection");
  if (!grid || !section) return;
  const buckets = buildMoodBuckets();
  const hasAny = MOOD_DEFS.some((m) => buckets[m.id].length >= MOOD_MIN);
  section.classList.toggle("hidden", !hasAny);
  if (!hasAny) return;

  grid.innerHTML = "";
  MOOD_DEFS.forEach((m) => {
    const entries = buckets[m.id];
    if (entries.length < MOOD_MIN) return;
    const card = document.createElement("button");
    card.type = "button";
    card.className = `mood-card mood-card-${m.id}`;
    // Drei verschiedene Cover als Faecher
    const covers = [...new Set(entries.map((e) => e.track.cover).filter(Boolean))].slice(0, 3);
    const fan = document.createElement("div");
    fan.className = "mood-card-fan";
    covers.forEach((src) => { const i = new Image(); i.src = src; i.alt = ""; i.decoding = "async"; fan.appendChild(i); });
    const title = document.createElement("div");
    title.className = "mood-card-title";
    title.textContent = m.label;
    const count = document.createElement("div");
    count.className = "mood-card-count";
    count.textContent = t("{count} Songs", { count: entries.length });
    card.append(title, count, fan);
    card.addEventListener("click", () => playMoodPlaylist(entries));
    grid.appendChild(card);
  });
}

/* ===== Discover (Home screen - download straight into the library) ===== */
let currentDiscoverIds = [];

async function loadDiscover(excludeIds) {
  const params = new URLSearchParams();
  if (excludeIds && excludeIds.length) params.set("exclude", excludeIds.join(","));

  let recs = [];
  try {
    const res = await fetch(`/api/library/discover?${params.toString()}`);
    const data = await res.json();
    recs = data.recommendations || [];
  } catch (_) {
    recs = [];
  }
  currentDiscoverIds = recs.map((r) => r.video_id);
  renderDiscover(recs);
}

/* YouTube-Titel nur für die Anzeige säubern ("Kanye West - Stronger
   (Official Video)" -> "Stronger"). Heruntergeladen wird mit dem Original. */
function cleanOnline(recs) {
  const lib = library.concat({ name: "\0online", tracks: recs.map((r, i) => ({ file: i, title: r.title, artist: r.artist, cover: "x" })) });
  const names = recs.map((r) => ({ title: r.title, artist: r.artist }));
  for (const v of window.ResonAufraeumen.vorschlaege(lib)) if (v.playlist === "\0online") Object.assign(names[v.file], v.neu);
  return names;
}

/* Card for a "found online, not downloaded yet" result - used by the
   Discover row and the search view's online results. A click previews the
   song inside the app, the download button is always visible. */
function buildDiscoverCard(rec, shown = rec) {
  const card = document.createElement("div");
  card.className = "card";
  card.title = `${rec.title}${rec.artist ? " – " + rec.artist : ""}\n${t("Anhören, ohne herunterzuladen")}`;

  const coverWrap = document.createElement("div");
  coverWrap.className = "card-cover-wrap";
  const img = document.createElement("img");
  img.className = "card-cover";
  img.loading = "lazy";
  img.decoding = "async";
  img.src = kartenBild(rec.cover) || PLACEHOLDER_COVER;
  img.alt = "";
  const dlBtn = document.createElement("button");
  dlBtn.className = "card-download-btn";
  dlBtn.innerHTML = icon("download");
  dlBtn.title = t("In Bibliothek herunterladen");
  dlBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    downloadDiscoverTrack(rec, dlBtn);
  });
  coverWrap.append(img, dlBtn);
  attachAddButton(coverWrap, {
    video_id: rec.video_id,
    title: rec.title,
    uploader: rec.artist,
    duration: rec.duration,
    thumbnail: rec.cover,
  });

  const title = document.createElement("div");
  title.className = "card-title";
  title.textContent = shown.title;
  const sub = document.createElement("div");
  sub.className = "card-sub";
  sub.textContent = shown.artist || t("Unbekannter Interpret");

  card.append(coverWrap, title, sub);
  card.addEventListener("click", () => openVideoPreview(rec.video_id, rec.title));
  return card;
}

function renderDiscover(recs) {
  discoverGrid.innerHTML = "";
  if (!recs.length) {
    const empty = document.createElement("div");
    empty.className = "card-sub discover-empty";
    empty.textContent = t("Gerade keine Vorschläge gefunden.");
    discoverGrid.appendChild(empty);
    return;
  }
  const names = cleanOnline(recs);
  recs.forEach((rec, i) => discoverGrid.appendChild(buildDiscoverCard(rec, names[i])));
}

/* Geteilt mit downloader.js über denselben localStorage-Key: die
   Downloader-Seite ist die einzige Stelle mit echter Format/Qualitäts-
   Auswahl - diese Schnell-Download-Wege (Discover-⬇, "Zu Playlist
   hinzufügen" aus der Suche) haben keine eigene UI dafür und übernehmen
   stattdessen automatisch, was der Nutzer dort zuletzt gewählt hat. */
const QUALITY_PRESET_KEY = "downloadQualityPreset";
function getQualityPreset() {
  try {
    const p = JSON.parse(localStorage.getItem(QUALITY_PRESET_KEY) || "null");
    if (p && ["mp3", "opus", "flac"].includes(p.format)) return p;
  } catch (_) { /* fällt durch auf Standard */ }
  return { format: "mp3", bitrate: "320", quality: "best" };
}

async function downloadDiscoverTrack(rec, btn) {
  btn.disabled = true;
  btn.innerHTML = icon("refresh", "ic-spin");
  try {
    const preset = getQualityPreset();
    const res = await fetch("/api/library/download", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: rec.video_id,
        title: rec.title,
        uploader: rec.artist,
        duration: rec.duration,
        thumbnail: rec.cover,
        playlist: "Entdeckt",
        format: preset.format,
        bitrate: preset.bitrate,
        quality: preset.quality,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || t("Download fehlgeschlagen."));
    btn.innerHTML = icon("checkmark");
    btn.classList.add("done");
    showToast(t('„{title}" in „Entdeckt" gespeichert', { title: rec.title }));
    await refreshLibrary();
  } catch (err) {
    btn.disabled = false;
    btn.innerHTML = icon("download");
    showToast(err.message || t("Download fehlgeschlagen."));
  }
}

discoverRefreshBtn.addEventListener("click", async () => {
  discoverRefreshBtn.classList.add("spinning");
  discoverGrid.classList.add("swapping");
  await loadDiscover(currentDiscoverIds);
  discoverGrid.classList.remove("swapping");
  setTimeout(() => discoverRefreshBtn.classList.remove("spinning"), 600);
});

