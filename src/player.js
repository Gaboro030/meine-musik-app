/* ===== DOM Elements ===== */
const playlistList = document.getElementById("playlistList");
const playlistListEmpty = document.getElementById("playlistListEmpty");
const emptyState = document.getElementById("emptyState");
const homeView = document.getElementById("homeView");
const libraryView = document.getElementById("libraryView");
const playlistView = document.getElementById("playlistView");
const homeGreeting = document.getElementById("homeGreeting");
const shuffleLibraryBtn = document.getElementById("shuffleLibraryBtn");
const recentGrid = document.getElementById("recentGrid");
const dailyMixSection = document.getElementById("dailyMixSection");
const dailyMixGrid = document.getElementById("dailyMixGrid");
const libraryGrid = document.getElementById("libraryGrid");
const navBackBtn = document.getElementById("navBackBtn");
const playlistCover = document.getElementById("playlistCover");
const playlistTitle = document.getElementById("playlistTitle");
const playlistTrackCount = document.getElementById("playlistTrackCount");
const trackTableBody = document.getElementById("trackTableBody");
const playlistSearchInput = document.getElementById("playlistSearchInput");
const playlistSearchEmpty = document.getElementById("playlistSearchEmpty");
const playlistSortSelect = document.getElementById("playlistSortSelect");
const playlistSortDirBtn = document.getElementById("playlistSortDirBtn");
const playAllBtn = document.getElementById("playAllBtn");
const shuffleAllBtn = document.getElementById("shuffleAllBtn");
const recsGrid = document.getElementById("recsGrid");
const recsRefreshBtn = document.getElementById("recsRefreshBtn");
const discoverGrid = document.getElementById("discoverGrid");
const discoverRefreshBtn = document.getElementById("discoverRefreshBtn");
const discoverArtistRows = document.getElementById("discoverArtistRows");

const renamePlaylistBtn = document.getElementById("renamePlaylistBtn");
const deletePlaylistBtn = document.getElementById("deletePlaylistBtn");
const playlistDropzone = document.getElementById("playlistView");
const libraryDropzone = document.getElementById("libraryDropzone");
const libraryFileInput = document.getElementById("libraryFileInput");
const offlineDownloadBtn = document.getElementById("offlineDownloadBtn");
const trackTable = document.getElementById("trackTable");
const bulkSelectBtn = document.getElementById("bulkSelectBtn");
const bulkEditBar = document.getElementById("bulkEditBar");
const bulkEditCount = document.getElementById("bulkEditCount");
const bulkEditSelectAllBtn = document.getElementById("bulkEditSelectAllBtn");
const bulkEditAlbumBtn = document.getElementById("bulkEditAlbumBtn");
const bulkEditCoverBtn = document.getElementById("bulkEditCoverBtn");
const bulkEditCoverInput = document.getElementById("bulkEditCoverInput");
const bulkEditCancelBtn = document.getElementById("bulkEditCancelBtn");

const searchInput = document.getElementById("searchInput");
const searchHistoryDropdown = document.getElementById("searchHistoryDropdown");
const searchView = document.getElementById("searchView");
const searchSongsGrid = document.getElementById("searchSongsGrid");
const searchPlaylistsGrid = document.getElementById("searchPlaylistsGrid");
const searchSongsSection = document.getElementById("searchSongsSection");
const searchPlaylistsSection = document.getElementById("searchPlaylistsSection");
const searchOnlineSection = document.getElementById("searchOnlineSection");
const searchNothingAtAll = document.getElementById("searchNothingAtAll");

const trashView = document.getElementById("trashView");
const trashTableBody = document.getElementById("trashTableBody");
const duplicatesView = document.getElementById("duplicatesView");
const duplicatesList = document.getElementById("duplicatesList");
const duplicatesEmpty = document.getElementById("duplicatesEmpty");
const healthScanBtn = document.getElementById("healthScanBtn");
const healthCleanupBtn = document.getElementById("healthCleanupBtn");
const healthOk = document.getElementById("healthOk");
const healthOrphansSection = document.getElementById("healthOrphansSection");
const healthOrphansList = document.getElementById("healthOrphansList");
const healthTrashSection = document.getElementById("healthTrashSection");
const healthTrashList = document.getElementById("healthTrashList");
const silenceScanBtn = document.getElementById("silenceScanBtn");
const silenceOk = document.getElementById("silenceOk");
const silenceList = document.getElementById("silenceList");
const statsView = document.getElementById("statsView");
const healthView = document.getElementById("healthView");
const historyView = document.getElementById("historyView");
const friendsView = document.getElementById("friendsView");
const devicesView = document.getElementById("devicesView");
const historyList = document.getElementById("historyList");
const historyEmpty = document.getElementById("historyEmpty");
const historyClearBtn = document.getElementById("historyClearBtn");
const trashEmpty = document.getElementById("trashEmpty");

const qrToggleBtn = document.getElementById("qrToggleBtn");
const qrPopover = document.getElementById("qrPopover");
const qrImage = document.getElementById("qrImage");

const partyPopover = document.getElementById("partyPopover");
const partyStatusText = document.getElementById("partyStatusText");
const partyModeBtn = document.getElementById("partyModeBtn");

const themePopover = document.getElementById("themePopover");
const themeOptionBtns = document.querySelectorAll(".theme-option");

const settingsToggleBtn = document.getElementById("settingsToggleBtn");
const settingsModal = document.getElementById("settingsModal");
const settingsModalClose = document.getElementById("settingsModalClose");
const glowToggleSwitch = document.getElementById("glowToggleSwitch");
const crossfadeToggleSwitch = document.getElementById("crossfadeToggleSwitch");
const syncAutoStartToggleSwitch = document.getElementById("syncAutoStartToggleSwitch");
const clearLyricsCacheBtn = document.getElementById("clearLyricsCacheBtn");
const appVersionText = document.getElementById("appVersionText");
const hotkeyList = document.getElementById("hotkeyList");
const shortcutsModal = document.getElementById("shortcutsModal");
const shortcutsModalClose = document.getElementById("shortcutsModalClose");
const shortcutsList = document.getElementById("shortcutsList");

const pbLyrics = document.getElementById("pbLyrics");
const lyricsOverlay = document.getElementById("lyricsOverlay");
const lyricsTitle = document.getElementById("lyricsTitle");
const lyricsArtist = document.getElementById("lyricsArtist");
const lyricsBody = document.getElementById("lyricsBody");
const lyricsBodyWrap = document.getElementById("lyricsBodyWrap");
const lyricsCloseBtn = document.getElementById("lyricsCloseBtn");
const lyricsSyncMinus = document.getElementById("lyricsSyncMinus");
const lyricsSyncPlus = document.getElementById("lyricsSyncPlus");
const lyricsSyncReadout = document.getElementById("lyricsSyncReadout");

const confirmModal = document.getElementById("confirmModal");
const confirmModalTitle = document.getElementById("confirmModalTitle");
const confirmModalText = document.getElementById("confirmModalText");
const confirmModalOk = document.getElementById("confirmModalOk");
const confirmModalCancel = document.getElementById("confirmModalCancel");
const confirmModalClose = document.getElementById("confirmModalClose");

const renameModal = document.getElementById("renameModal");
const renameInput = document.getElementById("renameInput");
const renameModalOk = document.getElementById("renameModalOk");
const renameModalCancel = document.getElementById("renameModalCancel");
const renameModalClose = document.getElementById("renameModalClose");

const uploadToast = document.getElementById("uploadToast");

const pbCover = document.getElementById("pbCover");
const pbTitle = document.getElementById("pbTitle");
const pbArtist = document.getElementById("pbArtist");
const pbLike = document.getElementById("pbLike");
const pbShuffle = document.getElementById("pbShuffle");
const pbPrev = document.getElementById("pbPrev");
const pbPlay = document.getElementById("pbPlay");
const pbNext = document.getElementById("pbNext");
const pbRepeat = document.getElementById("pbRepeat");
const pbTimeCurrent = document.getElementById("pbTimeCurrent");
const pbTimeTotal = document.getElementById("pbTimeTotal");
const pbProgressWrap = document.getElementById("pbProgressWrap");
const pbProgressBar = document.getElementById("pbProgressBar");
const pbProgressHandle = document.getElementById("pbProgressHandle");
const pbWaveformCanvas = document.getElementById("pbWaveformCanvas");
const pbVolumeWrap = document.getElementById("pbVolumeWrap");
const pbVolumeBar = document.getElementById("pbVolumeBar");
const pbVolumeHandle = document.getElementById("pbVolumeHandle");
const pbVolIcon = document.getElementById("pbVolIcon");
const pbVolumePercent = document.getElementById("pbVolumePercent");
const pbProgressTrack = pbProgressWrap.querySelector(".pb-progress-track");
const pbVolumeTrack = pbVolumeWrap.querySelector(".pb-volume-track");

/* Zieht der Nutzer gerade am Fortschrittsbalken? Solange das läuft, darf
   nichts anderes die Anzeige beschreiben (timeupdate feuert 4x/s und würde
   den Griff jedes Mal unter dem Finger weg zurückspringen lassen).
   seekPreviewPct ist die Position unter dem Finger, die die Wellenform
   statt audioEl.currentTime zeichnet - der Song selbst springt erst beim
   Loslassen. Beide hier oben deklariert, weil drawWaveform() und der
   timeupdate-Handler weiter oben in der Datei stehen als der Regler-Code. */
let isSeeking = false;
let seekPreviewPct = null;

/* ===== Dual-Audio für echtes Crossfade =====
   Zwei <audio>-Elemente wechseln sich als "aktives" Element ab: während
   die letzten CROSSFADE_SECONDS eines Songs laufen, spielt das jeweils
   andere Element den nächsten Titel schon überlappend an (eigener Gain im
   Web-Audio-Graph rampt hoch, der des sterbenden Songs runter). Beim
   ended-Event wird nur noch die Rolle getauscht - lückenlos.

   `audioEl` bleibt die EINE Variable, über die der gesamte restliche Code
   (Scrubber, Events, Fehler-Retry, nowplaying-native.js, tauri-shim.js)
   das aktive Element anspricht - der Tausch ist für alle transparent.
   Damit Event-Handler nach einem Rollentausch weiter funktionieren,
   registriert der addEventListener-Wrapper unten jeden Handler auf BEIDEN
   Elementen und lässt ihn nur feuern, wenn das Event vom gerade aktiven
   Element kommt. Kein einziger bestehender addEventListener-Aufruf muss
   dafür angefasst werden. */
const audioElA = document.getElementById("audioEl");
const audioElB = document.createElement("audio");
audioElB.preload = "auto";
audioElB.crossOrigin = "anonymous";
document.body.appendChild(audioElB);
let audioEl = audioElA;

{
  const origAddA = audioElA.addEventListener.bind(audioElA);
  const origAddB = audioElB.addEventListener.bind(audioElB);
  const origRemA = audioElA.removeEventListener.bind(audioElA);
  const origRemB = audioElB.removeEventListener.bind(audioElB);
  const wrapMap = new Map();
  const bindBoth = function (type, fn, opts) {
    if (typeof fn !== "function") return;
    // {once:true}-Listener (z.B. der "weiter hören"-Resume-Seek in
    // playTrack, jedes Mal eine neue Closure bei langen Tracks) entfernt
    // der Browser nach dem Feuern selbststaendig von den echten Elementen -
    // ruft dabei aber nie removeBoth() auf, also blieb der fn->wrapped-
    // Eintrag hier fuer immer in der Map (Leak über eine lange Session).
    // Bei jedem Feuern eines once-Listeners sich also selbst austragen.
    const isOnce = !!(opts && typeof opts === "object" && opts.once);
    let wrapped = wrapMap.get(fn);
    if (!wrapped) {
      wrapped = function (e) {
        if (isOnce) wrapMap.delete(fn);
        if (e.currentTarget !== audioEl) return;
        return fn.call(e.currentTarget, e);
      };
      wrapMap.set(fn, wrapped);
    }
    origAddA(type, wrapped, opts);
    origAddB(type, wrapped, opts);
  };
  const removeBoth = function (type, fn, opts) {
    const wrapped = wrapMap.get(fn);
    if (!wrapped) return;
    origRemA(type, wrapped, opts);
    origRemB(type, wrapped, opts);
    wrapMap.delete(fn);
  };
  audioElA.addEventListener = bindBoth;
  audioElB.addEventListener = bindBoth;
  audioElA.removeEventListener = removeBoth;
  audioElB.removeEventListener = removeBoth;
}

const otherAudioEl = () => (audioEl === audioElA ? audioElB : audioElA);

const PLACEHOLDER_COVER =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">' +
      '<rect width="200" height="200" fill="#282828"/>' +
      '<text x="50%" y="54%" font-size="70" text-anchor="middle" dominant-baseline="middle">🎵</text>' +
      "</svg>"
  );

/* ===== Playlist-Cover-Collage =====
   Statt immer nur das Cover des ersten Titels zu zeigen (sah bei jeder
   Playlist gleich aus, sobald vorne dieselbe Platte lag) wird aus den
   ersten VIER unterschiedlichen Track-Covern eine 2x2-Kachel gebaut.

   Rein im Frontend per Canvas: die Cover liegen ohnehin schon als
   data:-URLs in jedem Track-Objekt (compressed_cover in commands.rs), es
   muss also nichts nachgeladen, nichts auf Platte geschrieben und keine
   Rust-Bildbearbeitung angeworfen werden.

   Aufbau ist asynchron (Bilder müssen erst dekodieren), Listen werden aber
   synchron gerendert. Deshalb setzt applyPlaylistCover() sofort das
   bisherige Einzel-Cover und tauscht es aus, sobald die Collage fertig
   ist - kein Neu-Rendern der ganzen Liste nötig, keine leere Kachel
   zwischendurch. */
const COLLAGE_SIZE = 300;
/* Playlist-Name -> { key, url }. `key` wird aus den vier Quell-Covern
   abgeleitet: ändern sich die Titel der Playlist, ändert sich der Key und
   die Collage wird neu gebaut - ohne dass jede Stelle, die Tracks löscht
   oder hinzufügt, daran denken muss. */
const collageCache = new Map();
const collagePending = new Set();

/* Manuell gesetztes Cover hat immer Vorrang - eine automatisch erzeugte
   Collage darf es nie überschreiben. Aktuell setzt noch nichts diesen
   Schlüssel (die App kennt bisher keine Cover-Auswahl pro Playlist); die
   Abfrage steht hier, damit eine spätere Auswahl sofort greift, statt vom
   Automatismus wieder überfahren zu werden. */
function manualPlaylistCover(name) {
  try {
    return localStorage.getItem(`playlistCover:${name}`) || "";
  } catch (_) {
    return "";
  }
}

/* Die ersten vier UNTERSCHIEDLICHEN Cover. Ohne die Dedup-Prüfung wäre ein
   Album als Playlist eine Kachel aus viermal demselben Bild - also genau
   das, was die Collage vermeiden soll. */
function collageSourceCovers(pl) {
  const seen = new Set();
  const out = [];
  for (const track of pl.tracks || []) {
    const cover = track.cover;
    if (!cover || seen.has(cover)) continue;
    seen.add(cover);
    out.push(cover);
    if (out.length === 4) break;
  }
  return out;
}

// Kurzer Fingerabdruck statt der kompletten data:-URLs - die sind je
// mehrere zehntausend Zeichen lang, als Map-Key wäre das reine Verschwendung.
function collageKey(covers) {
  return covers.map((c) => `${c.length}:${c.slice(-24)}`).join("|");
}

function loadImageEl(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

// Zuschnitt wie CSS object-fit: cover - mittiger Ausschnitt, nie verzerrt.
function drawCoverFit(ctx, img, x, y, size) {
  const side = Math.min(img.naturalWidth, img.naturalHeight);
  const sx = (img.naturalWidth - side) / 2;
  const sy = (img.naturalHeight - side) / 2;
  ctx.drawImage(img, sx, sy, side, side, x, y, size, size);
}

async function buildCollage(covers) {
  const imgs = await Promise.all(covers.map(loadImageEl));
  if (imgs.some((im) => !im)) return "";
  const canvas = document.createElement("canvas");
  canvas.width = COLLAGE_SIZE;
  canvas.height = COLLAGE_SIZE;
  const ctx = canvas.getContext("2d");
  const half = COLLAGE_SIZE / 2;
  ctx.fillStyle = "#282828";
  ctx.fillRect(0, 0, COLLAGE_SIZE, COLLAGE_SIZE);
  const spots = [[0, 0], [half, 0], [0, half], [half, half]];
  imgs.forEach((img, i) => drawCoverFit(ctx, img, spots[i][0], spots[i][1], half));
  try {
    return canvas.toDataURL("image/jpeg", 0.82);
  } catch (_) {
    // Ein Cover von einer fremden Herkunft würde das Canvas "verunreinigen"
    // und toDataURL werfen lassen. Dann eben kein Collage-Bild.
    return "";
  }
}

/* Setzt das Cover einer Playlist auf ein <img>. Sofort das bisherige
   Einzel-Cover, danach - falls möglich - die Collage. */
function applyPlaylistCover(img, pl) {
  // Ein wiederverwendetes <img> (playlistCover in der Kopfzeile) darf keine
  // spät fertig werdende Collage seiner VORHERIGEN Playlist mehr bekommen.
  delete img.dataset.collageFor;
  const manual = manualPlaylistCover(pl.name);
  if (manual) {
    img.src = manual;
    return;
  }
  const covers = collageSourceCovers(pl);
  // Unter vier verschiedenen Covern ergibt eine 2x2-Kachel keinen Sinn -
  // dann bleibt es beim bisherigen Verhalten.
  if (covers.length < 4) {
    img.src = pl.cover || PLACEHOLDER_COVER;
    return;
  }
  const key = collageKey(covers);
  const cached = collageCache.get(pl.name);
  if (cached && cached.key === key) {
    img.src = cached.url;
    return;
  }
  img.src = pl.cover || PLACEHOLDER_COVER;
  // VOR der Pending-Prüfung markieren: Sidebar und Bibliothekskachel fragen
  // fast gleichzeitig an - das zweite Bild bekam die Marke sonst nie und
  // blieb bis zum nächsten Neuaufbau beim Einzel-Cover stehen.
  img.dataset.collageFor = pl.name;

  // Mehrere <img> derselben Playlist (Sidebar + Home-Kachel) dürfen den
  // Aufbau nicht mehrfach anstoßen - sie bekommen das Ergebnis über die Marke.
  const pendingKey = `${pl.name}\u0000${key}`;
  if (collagePending.has(pendingKey)) return;
  collagePending.add(pendingKey);
  buildCollage(covers)
    .then((url) => {
      collagePending.delete(pendingKey);
      if (!url) return;
      collageCache.set(pl.name, { key, url });
      // Nur setzen, wenn das Bild inzwischen nicht schon zu einer anderen
      // Playlist umgehängt wurde (Liste in der Zwischenzeit neu gerendert).
      document.querySelectorAll(`img[data-collage-for="${cssEscape(pl.name)}"]`).forEach((el) => {
        el.src = url;
      });
    })
    .catch(() => collagePending.delete(pendingKey));
}

/* CSS.escape gibt es in jeder WebView, die diese App sonst auch trägt -
   der Fallback ist nur für den Fall, dass eine ältere Android-WebView es
   nicht kennt (Playlist-Namen dürfen Anführungszeichen enthalten). */
function cssEscape(value) {
  if (window.CSS && typeof CSS.escape === "function") return CSS.escape(value);
  return String(value).replace(/["\\]/g, "\\$&");
}

/* ===== Bild-Rückfall für die ganze App =====
   Ein <img>, dessen Quelle nicht lädt, zeigt sonst das kaputte Bildsymbol
   des Browsers. Genau das passierte beim Start: pbCover/playlistCover/
   visualizerCover standen im HTML auf src="" - eine leere Quelle löst der
   Browser gegen die Seiten-URL auf, lädt also das HTML-Dokument als Bild
   und scheitert zwangsläufig. Die leeren src sind raus; zusätzlich fängt
   dieser eine Zuhörer JEDES fehlgeschlagene Bild ab, auch künftige und
   dynamisch erzeugte - deutlich verlässlicher, als an ~12 Stellen einzeln
   einen onerror-Handler zu setzen und beim nächsten neuen <img> wieder
   einen zu vergessen.

   "error" steigt nicht auf, deshalb die Erfassungsphase (true).

   Ausgenommen: QR-Bilder (data-no-cover-fallback). Ein Notensymbol
   anstelle eines Codes wäre irreführender als ein leeres Feld. */
document.addEventListener(
  "error",
  (e) => {
    const el = e.target;
    if (!el || el.tagName !== "IMG") return;
    if (el.hasAttribute("data-no-cover-fallback")) return;
    // Ohne diese Marke käme es zur Endlosschleife, falls selbst der
    // Platzhalter einmal nicht lädt.
    if (el.dataset.coverFallbackApplied) return;
    el.dataset.coverFallbackApplied = "1";
    el.src = PLACEHOLDER_COVER;
  },
  true
);

/* ===== State ===== */
let library = [];
// currentPlaylist = die ANGEZEIGTE Playlist (Tabelle, Kopfzeile, Löschen ...).
// playingPlaylist = die, aus der gerade GESPIELT wird - Weiter/Zurück/
// Shuffle/Vorschau laufen nur hierüber. Früher war beides dieselbe
// Variable: wer während der Musik nur in eine andere Playlist hineinsah,
// bekam beim nächsten "Weiter" einen Song aus DIESER Playlist (mit dem
// Index des alten Songs).
let currentPlaylist = null;
let playingPlaylist = null;
let currentTrackIndex = -1; // Index in playingPlaylist.tracks
const SHUFFLE_KEY = "playerShuffle";
const REPEAT_KEY = "playerRepeat";
let isShuffle = localStorage.getItem(SHUFFLE_KEY) === "1";
// Seit 0.5.2 laeuft eine Playlist am Ende immer von vorne weiter, ein
// "aus" gibt es nicht mehr: nur noch Playlist (Standard) oder ein Titel.
let repeatMode = localStorage.getItem(REPEAT_KEY) === "one" ? "one" : "all";
let shuffleOrder = [];
let lastShuffleOrder = []; // so a reshuffle never lands on the exact same order twice in a row
let recentlyPlayed = []; // track indices heard lately, oldest first - keeps freshly (re)shuffled order from immediately repeating them
let prefetchedNextForTrack = -1; // guards the 80%-progress re-check below from firing more than once per track
let isLiked = false;
let currentView = "home"; // home | library | playlist
let previousView = "home"; // where the back arrow returns to from playlist view
let nowPlayingMeta = null; // {playlist, file, title, artist, cover, stream_url} - feeds party-mode heartbeat
let liveQueue = []; // collaborative queue from guest phones, kept in sync via SSE
let userQueue = []; // eigene "Als nächstes"-Warteschlange (3-Punkte-Menü pro Track), volle Metadaten-Snapshots
let queueResumeIndex = -1; // Playlist-Position vor dem Abzweig in die Queue - nextTrack() macht dort weiter

/* ===== Play-Counter (Grundlage für "Daily Mix") =====
   Zählt einen Track ab 50% Wiedergabe als "gehört" - reines lokales
   Zählen, kein Server-Roundtrip nötig, dieselbe localStorage-Konvention
   wie Resume-Positionen/Crossfade-Setting usw. */
const PLAY_COUNTS_KEY = "playCounts";

function playCountStorageKey(playlistName, file) {
  return `${playlistName || ""}::${file || ""}`;
}
function loadPlayCounts() {
  try {
    return JSON.parse(localStorage.getItem(PLAY_COUNTS_KEY) || "{}");
  } catch (_) {
    return {};
  }
}
function bumpPlayCount(playlistName, file) {
  if (!playlistName || !file) return;
  const map = loadPlayCounts();
  const key = playCountStorageKey(playlistName, file);
  map[key] = (map[key] || 0) + 1;
  localStorage.setItem(PLAY_COUNTS_KEY, JSON.stringify(map));
}

/* ===== Verlauf (Recently Played) =====
   Eigener Log statt nur die Play-Counts weiterzuverwenden - Counts sind ein
   Aggregat (wie oft insgesamt), Verlauf braucht jeden einzelnen Play-
   Zeitpunkt in Reihenfolge. Gleicher "gilt als gehört"-Schwellenwert (50%)
   und derselbe playCountedForTrack-Guard wie beim Play-Count, damit beides
   exakt im selben Moment einmal pro echtem Hördurchlauf feuert. */
const PLAY_HISTORY_KEY = "playHistory";
const PLAY_HISTORY_MAX = 300;

function loadPlayHistory() {
  try {
    const arr = JSON.parse(localStorage.getItem(PLAY_HISTORY_KEY) || "[]");
    return Array.isArray(arr) ? arr : [];
  } catch (_) {
    return [];
  }
}
/* Bewusst OHNE Cover: das ist eine data:-URL von zig KB. 300 Einträge
   davon sprengten den localStorage (~5 MB) - danach scheiterte JEDES
   Speichern der App, auch Lautstärke, Equalizer und Einstellungen. Das
   Cover kommt beim Anzeigen aus der Bibliothek (renderHistory). */
function bumpPlayHistory() {
  if (!nowPlayingMeta) return;
  const hist = loadPlayHistory();
  hist.unshift({
    playlist: nowPlayingMeta.playlist,
    file: nowPlayingMeta.file,
    title: nowPlayingMeta.title,
    artist: nowPlayingMeta.artist,
    playedAt: Date.now(),
  });
  try {
    localStorage.setItem(PLAY_HISTORY_KEY, JSON.stringify(hist.slice(0, PLAY_HISTORY_MAX)));
  } catch (_) { /* Speicher voll - Verlauf ist verzichtbar */ }
}
// Altbestand einmalig entschlacken (Einträge aus Versionen mit Cover).
{
  const hist = loadPlayHistory();
  if (hist.some((e) => e && e.cover)) {
    hist.forEach((e) => { if (e) delete e.cover; });
    try {
      localStorage.setItem(PLAY_HISTORY_KEY, JSON.stringify(hist));
    } catch (_) { /* nichts zu retten */ }
  }
}
function clearPlayHistory() {
  localStorage.removeItem(PLAY_HISTORY_KEY);
}

let playCountedForTrack = null; // verhindert Mehrfachzählung innerhalb desselben Songs
audioEl.addEventListener("timeupdate", () => {
  if (!nowPlayingMeta || !audioEl.duration || !isFinite(audioEl.duration)) return;
  const key = playCountStorageKey(nowPlayingMeta.playlist, nowPlayingMeta.file);
  if (key === playCountedForTrack) return;
  if (audioEl.currentTime / audioEl.duration >= 0.5) {
    playCountedForTrack = key;
    bumpPlayCount(nowPlayingMeta.playlist, nowPlayingMeta.file);
    bumpPlayHistory();
    // Fuer Wrapped, Smart-Playlists und Radio (features.js / wrapped.js)
    document.dispatchEvent(new CustomEvent("reson-played", { detail: Object.assign({}, nowPlayingMeta) }));
  }
});

/* ===== Hörzeit gesamt (für die Statistik-Seite) =====
   Summiert echte Wiedergabezeit, nicht Wanduhrzeit - "timeupdate" feuert
   nur während tatsächlich abgespielt wird (nicht während Pause), und ein
   Delta > 2s (Seek/Trackwechsel) wird verworfen statt mitgezählt. */
const LISTEN_TIME_KEY = "totalListenSeconds";
let lastListenTick = null;
/* Gesammelt statt bei jedem timeupdate (4x pro Sekunde) in localStorage:
   jeder setItem landet auf der Platte. Jetzt hoechstens alle 30 Sekunden,
   dazu bei Pause, beim Verstecken des Fensters und beim Beenden. */
let pendingListenSeconds = 0;
let lastListenFlushAt = 0;
function flushListenTime() {
  if (pendingListenSeconds <= 0) return;
  const total = Number(localStorage.getItem(LISTEN_TIME_KEY)) || 0;
  try {
    localStorage.setItem(LISTEN_TIME_KEY, String(total + pendingListenSeconds));
  } catch (_) { /* Speicher voll - Statistik ist verzichtbar */ }
  pendingListenSeconds = 0;
  lastListenFlushAt = performance.now();
}
audioEl.addEventListener("timeupdate", () => {
  if (audioEl.paused) return;
  if (lastListenTick !== null) {
    const delta = audioEl.currentTime - lastListenTick;
    if (delta > 0 && delta < 2) {
      pendingListenSeconds += delta;
      if (window.ResonWrapped) window.ResonWrapped.addSeconds(delta, nowPlayingMeta);
    }
  }
  lastListenTick = audioEl.currentTime;
  if (performance.now() - lastListenFlushAt > 30000) flushListenTime();
});
audioEl.addEventListener("pause", () => { lastListenTick = null; flushListenTime(); });
window.addEventListener("pagehide", flushListenTime);
document.addEventListener("visibilitychange", () => { if (document.hidden) flushListenTime(); });
audioEl.addEventListener("seeked", () => { lastListenTick = audioEl.currentTime; });

/* ===== Weiter hören =====
   Lange Tracks (Mixes/DJ-Sets/Podcast-artige Downloads) sollen beim
   erneuten Öffnen dort fortsetzen, wo man aufgehört hat, statt bei 0 neu
   zu starten. Kurze normale Songs (der Regelfall) bleiben unangetastet -
   niemand will bei einem 3-Minuten-Song "weiterhören" statt ihn von vorne
   zu hören. */
const RESUME_KEY = "resumePositions";
const RESUME_THRESHOLD_SECONDS = 480; // 8 Minuten

function resumeStorageKey(playlistName, file) {
  return `${playlistName || ""}::${file || ""}`;
}
function loadResumeMap() {
  try {
    return JSON.parse(localStorage.getItem(RESUME_KEY) || "{}");
  } catch (_) {
    return {};
  }
}
function getResumePosition(playlistName, file) {
  return loadResumeMap()[resumeStorageKey(playlistName, file)] || 0;
}
function setResumePosition(playlistName, file, pos) {
  const map = loadResumeMap();
  const key = resumeStorageKey(playlistName, file);
  // Unter 10s oder praktisch durchgelaufen: Eintrag löschen statt einer
  // Position, die beim nächsten Mal sofort wieder "fertig" ist.
  if (pos < 10) delete map[key];
  else map[key] = pos;
  localStorage.setItem(RESUME_KEY, JSON.stringify(map));
}
function clearResumePosition(playlistName, file) {
  const map = loadResumeMap();
  delete map[resumeStorageKey(playlistName, file)];
  localStorage.setItem(RESUME_KEY, JSON.stringify(map));
}

/* ===== Helpers ===== */
function fmtTime(sec) {
  if (!isFinite(sec) || sec < 0) sec = 0;
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function coverFor(track) {
  return track && track.cover ? track.cover : PLACEHOLDER_COVER;
}

/* ===== Load Library =====
   refreshLibrary() re-fetches and re-renders in place, without changing
   whatever view the user is currently looking at - loadLibrary() is only
   for the initial page load, which does want to land on Home. */
async function refreshLibrary() {
  try {
    const res = await fetch("/api/library");
    const data = await res.json();
    library = applyPlaylistOrder(data.playlists || []);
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

let homeDiscoverLoaded = false;
function renderHome({ discover = true } = {}) {
  homeGreeting.textContent = greetingForNow();

  const allTracks = [];
  library.forEach((pl, plIdx) => {
    pl.tracks.forEach((t, trackIdx) => {
      allTracks.push({ track: t, plIdx, trackIdx });
    });
  });
  allTracks.sort((a, b) => (b.track.added || 0) - (a.track.added || 0));
  const recent = allTracks.slice(0, 12);

  recentGrid.innerHTML = "";
  recent.forEach(({ track, plIdx, trackIdx }) => {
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
      playTrackIn(plIdx, trackIdx);
    });
    coverWrap.append(img, playBtn);
    attachAddButton(coverWrap, { source_playlist: library[plIdx].name, filename: track.file });

    const title = document.createElement("div");
    title.className = "card-title";
    title.textContent = track.title;
    const sub = document.createElement("div");
    sub.className = "card-sub";
    sub.textContent = track.artist || t("Unbekannter Interpret");

    card.append(coverWrap, title, sub);
    card.addEventListener("click", () => playTrackIn(plIdx, trackIdx));
    recentGrid.appendChild(card);
  });

  renderDailyMix();
  renderMoodSection();
  if (discover) {
    homeDiscoverLoaded = true;
    loadDiscover();
    loadDiscoverArtistRows();
  }
}

/* ===== Daily Mix (Home) =====
   Top-Titel nach lokalem Play-Counter (bumpPlayCount, siehe oben) - rein
   clientseitig, kein Server-Konzept dahinter. Bewusst nicht "pro Tag neu
   gemischt" (kein Mehrwert ohne echte Hoergeschichte über Zeit) - zeigt
   einfach die aktuell meistgehörten Titel als klickbare Karten, wie die
   anderen Home-Bereiche. */
function renderDailyMix() {
  const counts = loadPlayCounts();
  const entries = Object.keys(counts)
    .map((key) => ({ key, count: counts[key] }))
    .filter((e) => e.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);

  dailyMixSection.classList.toggle("hidden", !entries.length);
  if (!entries.length) return;

  dailyMixGrid.innerHTML = "";
  entries.forEach(({ key, count }) => {
    const sep = key.lastIndexOf("::");
    const plName = key.slice(0, sep);
    const file = key.slice(sep + 2);
    const plIdx = library.findIndex((pl) => pl.name === plName);
    if (plIdx === -1) return;
    const trackIdx = library[plIdx].tracks.findIndex((t) => t.file === file);
    if (trackIdx === -1) return;
    const track = library[plIdx].tracks[trackIdx];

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
      playTrackIn(plIdx, trackIdx);
    });
    coverWrap.append(img, playBtn);

    const title = document.createElement("div");
    title.className = "card-title";
    title.textContent = track.title;
    const sub = document.createElement("div");
    sub.className = "card-sub";
    sub.textContent = t("{count}× gehört", { count });

    card.append(coverWrap, title, sub);
    card.addEventListener("click", () => playTrackIn(plIdx, trackIdx));
    dailyMixGrid.appendChild(card);
  });
}

/* ===== Statistik-Seite =====
   Nutzt dieselben lokalen Play-Counts wie Daily Mix (loadPlayCounts) plus
   die kumulierte Hörzeit (LISTEN_TIME_KEY, siehe oben) - keine eigene
   Datenquelle, nur eine andere Aufbereitung derselben Zahlen. */
function fmtListenTime(totalSeconds) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  if (h > 0) return `${h}h ${m}min`;
  return `${m}min`;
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
   Keine echte Audio-Analyse (BPM/Energy) - würde einen schweren Decoder
   als neue Rust-Abhängigkeit brauchen (Cross-Compile-Risiko, siehe
   Kommentar bei normalizerCompressor). Stattdessen: Titel/Album-Text nach
   Stimmungs-Stichworten durchsucht, alles ohne Treffer wird deterministisch
   (Hash des Dateinamens, kein Zufall bei jedem Rendern) gleichmäßig auf
   die drei Stimmungen verteilt, damit jede Stimmung auch bei einer
   Bibliothek ohne passende Stichworte im Titel gefüllt ist. */
const MOOD_DEFS = [
  { id: "chill", label: "Chill", keywords: ["chill", "acoustic", "lofi", "lo-fi", "slowed", "piano", "ballad", "unplugged", "relax", "calm", "sad"] },
  { id: "workout", label: "Workout", keywords: ["workout", "gym", "pump", "hardstyle", "phonk", "hard", "energy", "hype", "bass boosted"] },
  { id: "party", label: "Party", keywords: ["party", "dance", "club", "remix", "edm", "banger", "hits"] },
];

function hashStr(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function buildMoodBuckets() {
  const buckets = { chill: [], workout: [], party: [] };
  const unmatched = [];
  library.forEach((pl, plIdx) => {
    pl.tracks.forEach((t, trackIdx) => {
      const text = `${t.title} ${t.album || ""}`.toLowerCase();
      const hit = MOOD_DEFS.find((m) => m.keywords.some((kw) => text.includes(kw)));
      const entry = { track: t, plIdx, trackIdx };
      if (hit) buckets[hit.id].push(entry);
      else unmatched.push(entry);
    });
  });
  unmatched.forEach((entry) => {
    const mood = MOOD_DEFS[hashStr(entry.track.file) % MOOD_DEFS.length];
    buckets[mood.id].push(entry);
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
  const hasAny = MOOD_DEFS.some((m) => buckets[m.id].length);
  section.classList.toggle("hidden", !hasAny);
  if (!hasAny) return;

  grid.innerHTML = "";
  MOOD_DEFS.forEach((m) => {
    const entries = buckets[m.id];
    if (!entries.length) return;
    const card = document.createElement("div");
    card.className = `mood-card mood-card-${m.id}`;
    const title = document.createElement("div");
    title.className = "mood-card-title";
    title.textContent = m.label;
    const count = document.createElement("div");
    count.className = "mood-card-count";
    count.textContent = t("{count} Songs", { count: entries.length });
    card.append(title, count);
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

/* Shared card builder for any "found online, not downloaded yet" result -
   used by the generic Discover row, the per-artist rows, and the search
   view's online results, so all three look and behave identically. */
function buildDiscoverCard(rec) {
  const card = document.createElement("div");
  card.className = "card";
  card.title = `${rec.title}${rec.artist ? " – " + rec.artist : ""}\n${t("Auf YouTube ansehen")}`;

  const coverWrap = document.createElement("div");
  coverWrap.className = "card-cover-wrap";
  const img = document.createElement("img");
  img.className = "card-cover";
  img.loading = "lazy";
  img.decoding = "async";
  img.src = rec.cover || PLACEHOLDER_COVER;
  img.alt = "";
  const dlBtn = document.createElement("button");
  dlBtn.className = "card-download-btn";
  dlBtn.innerHTML = icon("download");
  dlBtn.title = t("In Bibliothek herunterladen");
  dlBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    downloadDiscoverTrack(rec, dlBtn);
  });
  const watchBtn = document.createElement("button");
  watchBtn.className = "card-watch-btn";
  watchBtn.innerHTML = icon("play");
  watchBtn.title = t("Video direkt ansehen (ohne Download)");
  watchBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    openVideoPreview(rec.video_id, rec.title);
  });
  coverWrap.append(img, watchBtn, dlBtn);
  attachAddButton(coverWrap, {
    video_id: rec.video_id,
    title: rec.title,
    uploader: rec.artist,
    duration: rec.duration,
    thumbnail: rec.cover,
  });

  const title = document.createElement("div");
  title.className = "card-title";
  title.textContent = rec.title;
  const sub = document.createElement("div");
  sub.className = "card-sub";
  sub.textContent = rec.artist || t("Unbekannter Interpret");

  card.append(coverWrap, title, sub);
  card.addEventListener("click", () => window.open(rec.url, "_blank", "noopener"));
  return card;
}

function renderDiscover(recs) {
  discoverGrid.innerHTML = "";
  if (!recs.length) {
    const empty = document.createElement("div");
    empty.className = "card-sub";
    empty.textContent = t("Gerade keine Vorschläge gefunden.");
    discoverGrid.appendChild(empty);
    return;
  }
  recs.forEach((rec) => discoverGrid.appendChild(buildDiscoverCard(rec)));
}

/* Per-artist "Mehr von <Artist>" shelves - one row per top artist in the
   library, each with its own grid, in the same visual language as the
   generic Discover row above. */
async function loadDiscoverArtistRows(excludeIds) {
  const params = new URLSearchParams();
  if (excludeIds && excludeIds.length) params.set("exclude", excludeIds.join(","));
  let rows = [];
  try {
    const res = await fetch(`/api/library/discover-rows?${params.toString()}`);
    const data = await res.json();
    rows = data.rows || [];
  } catch (_) {
    rows = [];
  }
  renderDiscoverArtistRows(rows);
}

function renderDiscoverArtistRows(rows) {
  discoverArtistRows.innerHTML = "";
  rows.forEach((row) => {
    const section = document.createElement("section");
    section.className = "home-section";
    const h2 = document.createElement("h2");
    h2.className = "home-section-title";
    h2.textContent = row.artist ? t("Mehr von {artist}", { artist: row.artist }) : row.title;
    const grid = document.createElement("div");
    grid.className = "card-grid recs-grid";
    row.recommendations.forEach((rec) => grid.appendChild(buildDiscoverCard(rec)));
    section.append(h2, grid);
    discoverArtistRows.appendChild(section);
  });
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
    showToast(t('⬇ „{title}" in „Entdeckt" gespeichert', { title: rec.title }));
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
    img.src = rec.cover || PLACEHOLDER_COVER;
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
  trackRecentlyPlayed(index);
  const track = playingPlaylist.tracks[index];

  showPlayerBar();
  initAudioGraph();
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
  if (!opts.handoff) {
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
  pbTitle.textContent = track.title;
  pbArtist.textContent = track.artist || t("Unbekannter Interpret");

  highlightPlayingRow();
  updatePlayButton(true);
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
  analyzeCurrentTrackAudio(track.stream_url);
}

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
    renderProgress(audioEl.currentTime / audioEl.duration);
    pbTimeCurrent.textContent = fmtTime(audioEl.currentTime);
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
audioEl.addEventListener("timeupdate", () => saveResume(false));
audioEl.addEventListener("pause", () => saveResume(true));
window.addEventListener("pagehide", () => saveResume(true));
document.addEventListener("visibilitychange", () => { if (document.hidden) saveResume(true); });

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
function openTrackMoreMenu(anchorBtn, track, index) {
  closeTrackMoreMenu();
  const phone = phoneLayout.matches;
  const menu = document.createElement("div");
  menu.className = "add-to-playlist-menu track-more-menu";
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
    if (phone) b.innerHTML = icon(iconName);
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
  if (phone && currentPlaylist) {
    mkItem("Zu Playlist hinzufügen", "folder", () =>
      openAddMenu(anchorBtn, { source_playlist: currentPlaylist.name, filename: track.file }));
  }
  mkItem("Warteschlange anzeigen", "history", () => openQueuePanel());
  if (currentPlaylist && window.ResonTagEditor) {
    const plName = currentPlaylist.name;
    mkItem("Infos & Cover bearbeiten", "tag", () =>
      window.ResonTagEditor.open({ playlist: plName, file: track.file, title: track.title, artist: track.artist }));
  }
  if (phone && currentPlaylist && Number.isInteger(index)) {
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
  for (const pl of library) {
    for (let trackIdx = 0; trackIdx < pl.tracks.length; trackIdx++) {
      if (out.length >= maxCount) return out;
      const t = pl.tracks[trackIdx];
      if ((t.artist || "").trim().toLowerCase() !== artist) continue;
      if (pl.name === nowPlayingMeta.playlist && t.file === nowPlayingMeta.file) continue;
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

/* ===== Waveform-Scrubber =====
   Ersetzt den fruehen schlichten Balken durch eine echte Wellenform (wie
   SoundCloud/moderne Player) - lokale Dateien, also kostet das komplette
   Herunterladen+Decodieren fuer die Anzeige praktisch nichts (kein echtes
   Netzwerk, nur Disk-IO). Peak-Werte pro Bucket statt RMS, damit auch
   kurze, laute Schlaege sichtbar bleiben statt im Mittelwert unterzugehen. */
const WAVEFORM_BUCKETS = 100;
// Dekodiert braucht Audio ~21 MB pro Minute. 16 MB MP3 sind ~7 min bei
// 320 kbps / ~17 min bei 128 kbps; auf dem Handy ist der Speicher knapper.
const ANALYZE_ANDROID = /android/i.test(navigator.userAgent);
const WAVEFORM_MAX_BYTES = (ANALYZE_ANDROID ? 8 : 16) * 1024 * 1024;
const WAVEFORM_PLACEHOLDER_PEAKS = new Float32Array(WAVEFORM_BUCKETS).fill(0.14);
let waveformPeaks = null; // Float32Array[0..1] pro Bucket, oder null solange nicht geladen/fehlgeschlagen
let waveformToken = 0;
const waveformCtx = pbWaveformCanvas.getContext("2d");

// BPM-/Beatraster-Erkennung fuer DJ-Beat-Uebergaenge (siehe maybeStartFadeOut
// weiter unten) - {bpm, beatIntervalSec, firstBeatSec} des GERADE laufenden
// Tracks, oder null (Analyse noch nicht fertig/fehlgeschlagen -> normales
// Crossfade-Verhalten). beatInfoCache verhindert erneutes Decodieren, wenn
// derselbe Track spaeter nochmal gespielt wird.
let currentTrackBeatInfo = null;
const beatInfoCache = new Map();
const waveformCache = new Map(); // streamUrl -> Peaks (100 Zahlen), spart erneutes Dekodieren

/* Ganze Datei laden, aber erst nach der Groesse fragen: der stream://-Handler
   liest eine Anfrage ohne Range komplett ein, BEVOR die Kopfzeilen hier
   ankommen - bei einem langen Mix oder Video sprengt das auf dem Handy den
   Speicher. null = zu gross oder nicht erreichbar. */
async function fetchForDecode(streamUrl) {
  const probe = await fetch(streamUrl, { headers: { Range: "bytes=0-0" } });
  if (!probe.ok) return null;
  const total = Number((probe.headers.get("content-range") || "").split("/")[1]) || 0;
  if (total > WAVEFORM_MAX_BYTES) return null;
  const resp = await fetch(streamUrl);
  if (!resp.ok || Number(resp.headers.get("content-length")) > WAVEFORM_MAX_BYTES) return null;
  const buf = await resp.arrayBuffer();
  return buf.byteLength > WAVEFORM_MAX_BYTES ? null : buf;
}

function resizeWaveformCanvas() {
  const rect = pbWaveformCanvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const dpr = window.devicePixelRatio || 1;
  const w = Math.max(1, Math.round(rect.width * dpr));
  const h = Math.max(1, Math.round(rect.height * dpr));
  if (pbWaveformCanvas.width === w && pbWaveformCanvas.height === h) return;
  pbWaveformCanvas.width = w;
  pbWaveformCanvas.height = h;
  // Ein Groessenwechsel leert das Canvas - der naechste Zeichenvorgang darf
  // also nicht wegen "gleicher Stand wie zuletzt" uebersprungen werden.
  waveformLastPlayedBars = -1;
}

/* Farben einmal auslesen und merken. getComputedStyle() erzwingt eine
   Stilberechnung; das viermal pro Sekunde (timeupdate) und zusaetzlich bei
   jedem Bild waehrend des Ziehens zu tun, ist reine Verschwendung - die
   Werte aendern sich nur beim Themenwechsel. */
let waveformColors = null;
function waveformPalette() {
  if (waveformColors) return waveformColors;
  const style = getComputedStyle(document.documentElement);
  const bright = style.getPropertyValue("--sp-text").trim() || "#fff";
  // Canvas versteht color-mix() nicht ueberall - die Grundfarbe darum
  // selbst abschwaechen statt --sp-border zu nehmen.
  const dimBase = bright.startsWith("#") && bright.length === 7 ? bright : "#ffffff";
  const rgb = [1, 3, 5].map((i) => parseInt(dimBase.slice(i, i + 2), 16));
  waveformColors = {
    dim: `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.22)`,
    played: style.getPropertyValue("--sp-green").trim() || bright,
  };
  return waveformColors;
}
// Das Thema setzt data-theme am <html>; danach sind die Farben hinfaellig.
if (window.MutationObserver) {
  new MutationObserver(() => {
    waveformColors = null;
    eqCurveColors = null;
    drawWaveform(true);
    if (typeof drawEqCurve === "function") drawEqCurve();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });
}

/* Letzter gezeichneter Stand. Die Wellenform besteht aus 100 Balken - erst
   wenn sich die Anzahl der "gespielten" Balken aendert, sieht man
   ueberhaupt einen Unterschied. Bei einem vierminuetigen Titel ist das
   etwa alle 2,4 Sekunden der Fall statt viermal pro Sekunde. */
let waveformLastPlayedBars = -1;
let waveformLastPeaks = null;

function drawWaveform(force) {
  // Linien-Stil: die Wellenform ist ausgeblendet, also nicht zeichnen.
  if (progressStyle === "line") return;
  if (!pbWaveformCanvas.width || !pbWaveformCanvas.height) resizeWaveformCanvas();
  const w = pbWaveformCanvas.width;
  const h = pbWaveformCanvas.height;
  if (!w || !h) return;

  const { dim: dimColor, played: playedColor } = waveformPalette();

  // Vor dem Laden (oder wenn Decodieren fehlschlaegt): flache Platzhalter-
  // Balken statt eines leeren Canvas - sieht wie ein "Lade..."-Zustand aus,
  // keine Schwarze/weisse Luecke.
  // Feste Instanz statt jedes Mal ein neues Array: der Vergleich unten
  // laeuft ueber die Identitaet, ein frisches Array waere immer "anders".
  const peaks = waveformPeaks || WAVEFORM_PLACEHOLDER_PEAKS;
  const barCount = peaks.length;
  const gap = Math.max(1, (w / barCount) * 0.3);
  const barWidth = Math.max(1, (w - gap * (barCount - 1)) / barCount);
  // Beim Ziehen zeigt die Wellenform die Position unter dem Finger, nicht
  // die (noch unveränderte) Abspielposition - sonst gäbe es keine
  // Rückmeldung, wohin man gerade zielt.
  const playedPct =
    seekPreviewPct != null ? seekPreviewPct : audioEl.duration ? audioEl.currentTime / audioEl.duration : 0;
  const playedBars = Math.round(playedPct * barCount);

  // Nichts zu tun, wenn dasselbe Bild herauskaeme.
  if (!force && playedBars === waveformLastPlayedBars && peaks === waveformLastPeaks) return;
  waveformLastPlayedBars = playedBars;
  waveformLastPeaks = peaks;

  waveformCtx.clearRect(0, 0, w, h);
  for (let i = 0; i < barCount; i++) {
    const amp = Math.max(peaks[i], 0.05);
    const barH = Math.max(2, amp * h);
    const x = i * (barWidth + gap);
    const y = (h - barH) / 2;
    waveformCtx.fillStyle = i < playedBars ? playedColor : dimColor;
    if (waveformCtx.roundRect) {
      waveformCtx.beginPath();
      waveformCtx.roundRect(x, y, barWidth, barH, Math.min(barWidth / 2, 2));
      waveformCtx.fill();
    } else {
      waveformCtx.fillRect(x, y, barWidth, barH);
    }
  }
}

/* Einfache Onset-basierte BPM-/Beatraster-Schaetzung fuer die DJ-Beat-
   Uebergaenge (siehe maybeStartFadeOut): Energie in 10ms-Fenstern, lokalen
   gleitenden Schnitt abziehen (sonst dominieren nur laute Songabschnitte
   statt echter Schlaege), Peaks picken, dann ueber alle Peak-Paare ein BPM-
   Histogramm bilden (robuster als nur benachbarte Peaks). Kein Anspruch auf
   professionelle Beat-Detection - reicht aber, um einen Uebergang auf einen
   ungefaehren Beat statt einen beliebigen Zeitpunkt zu legen. */
function detectBeatInfo(channelData, sampleRate) {
  const hop = Math.floor(sampleRate * 0.01);
  const numWindows = Math.floor(channelData.length / hop);
  if (numWindows < 100) return null;

  const energy = new Float32Array(numWindows);
  for (let i = 0; i < numWindows; i++) {
    let sum = 0;
    const start = i * hop;
    const end = Math.min(start + hop, channelData.length);
    for (let j = start; j < end; j++) sum += channelData[j] * channelData[j];
    energy[i] = sum;
  }

  const smoothWindow = 43; // ~430ms
  const onset = new Float32Array(numWindows);
  for (let i = 0; i < numWindows; i++) {
    let localSum = 0;
    let count = 0;
    for (let k = Math.max(0, i - smoothWindow); k < Math.min(numWindows, i + smoothWindow); k++) {
      localSum += energy[k];
      count++;
    }
    onset[i] = Math.max(0, energy[i] - localSum / count);
  }

  let onsetAvg = 0;
  for (let i = 0; i < numWindows; i++) onsetAvg += onset[i];
  onsetAvg /= numWindows;
  const threshold = onsetAvg * 1.5;

  const minGapWindows = Math.floor(0.25 / 0.01); // min. 250ms zwischen Schlaegen (~max 240 BPM)
  const peaks = [];
  let lastPeak = -minGapWindows;
  for (let i = 1; i < numWindows - 1; i++) {
    if (onset[i] > threshold && onset[i] >= onset[i - 1] && onset[i] >= onset[i + 1] && i - lastPeak >= minGapWindows) {
      peaks.push(i);
      lastPeak = i;
    }
  }
  if (peaks.length < 6) return null; // zu wenig erkannte Schlaege fuer eine verlaessliche Schaetzung

  const bpmVotes = new Map();
  for (let i = 0; i < peaks.length - 1; i++) {
    for (let j = i + 1; j < Math.min(i + 9, peaks.length); j++) {
      const intervalSec = ((peaks[j] - peaks[i]) * hop) / sampleRate;
      if (intervalSec <= 0) continue;
      let bpm = 60 / intervalSec;
      // Halbes/doppeltes Tempo ist eine bekannte Mehrdeutigkeit dieses simplen
      // Verfahrens - in den ueblichen Musik-Bereich falten statt z.B. 70 BPM
      // als "140" zu werten.
      while (bpm < 70) bpm *= 2;
      while (bpm > 180) bpm /= 2;
      const bucket = Math.round(bpm);
      bpmVotes.set(bucket, (bpmVotes.get(bucket) || 0) + 1);
    }
  }
  let bestBpm = null;
  let bestVotes = 0;
  for (const [bpm, votes] of bpmVotes) {
    if (votes > bestVotes) {
      bestVotes = votes;
      bestBpm = bpm;
    }
  }
  if (!bestBpm) return null;

  return {
    bpm: bestBpm,
    beatIntervalSec: 60 / bestBpm,
    firstBeatSec: (peaks[0] * hop) / sampleRate,
  };
}

/* Naechster Beat-Zeitpunkt zum gegebenen Ziel, ausgehend vom erkannten
   Beat-Raster (firstBeatSec + n*beatIntervalSec). Ohne Beat-Info (Analyse
   noch nicht fertig/fehlgeschlagen) einfach das Ziel selbst - identisch zum
   bisherigen Verhalten. */
function nearestBeatTime(beatInfo, targetSec) {
  if (!beatInfo) return targetSec;
  const beatsFromFirst = Math.round((targetSec - beatInfo.firstBeatSec) / beatInfo.beatIntervalSec);
  return beatInfo.firstBeatSec + beatsFromFirst * beatInfo.beatIntervalSec;
}

/* Laedt+decodiert den KOMPLETTEN Track (nicht nur ein Prefix wie Skip-
   Silence) fuer eine akkurate Wellenform ueber die gesamte Laenge UND (bei
   aktivierten DJ-Beat-Uebergaengen) die BPM-/Beatraster-Schaetzung - beides
   aus demselben Decode, um den Track nicht zweimal laden+decodieren zu
   muessen. Ein Token-Guard verhindert, dass ein spaeter abgeschlossener
   Decode-Vorgang eines VORHERIGEN Tracks die Anzeige des inzwischen neuen
   Tracks ueberschreibt (gleiche Idee wie bei den Lyrics). */
async function analyzeCurrentTrackAudio(streamUrl) {
  const token = ++waveformToken;
  waveformPeaks = waveformCache.get(streamUrl) || null;
  currentTrackBeatInfo = beatInfoCache.has(streamUrl)
    ? beatInfoCache.get(streamUrl)
    : (typeof djInfoFor === "function" ? djInfoFor(streamUrl) : null);
  drawWaveform();
  // Nur dekodieren, wenn es jemand braucht. Frueher lief das bei JEDEM Titel
  // (~85 MB fuer 4 Minuten) - auf dem Handy hat Android dafuer die WebView
  // und damit die App beendet. Das Beatraster braucht am Handy nur der
  // DJ-Modus, am PC auch Smart-Playlists/Radio (BPM); es bleibt gespeichert.
  const needPeaks = progressStyle === "wave" && !waveformPeaks;
  const needBeat = !currentTrackBeatInfo && !beatInfoCache.has(streamUrl) && (djBeatmatchEnabled || !ANALYZE_ANDROID);
  if (!needPeaks && !needBeat) {
    if (djBeatmatchEnabled) setTimeout(djPrefetchNext, 4000);
    return;
  }
  try {
    // Schnelles Weiterschalten soll nicht jeden Titel dekodieren.
    await new Promise((r) => setTimeout(r, needPeaks ? 600 : 3000));
    if (token !== waveformToken) return;
    const buf = await fetchForDecode(streamUrl);
    if (!buf || token !== waveformToken) return;
    const OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OfflineCtx) return;
    const decoded = await new OfflineCtx(1, 1, 44100).decodeAudioData(buf);
    if (token !== waveformToken) return;
    const data = decoded.getChannelData(0);

    const bucketSize = Math.max(1, Math.floor(data.length / WAVEFORM_BUCKETS));
    const peaks = new Float32Array(WAVEFORM_BUCKETS);
    for (let i = 0; i < WAVEFORM_BUCKETS; i++) {
      const start = i * bucketSize;
      const end = Math.min(start + bucketSize, data.length);
      let max = 0;
      for (let j = start; j < end; j++) {
        const v = Math.abs(data[j]);
        if (v > max) max = v;
      }
      peaks[i] = max;
    }
    let loudest = 0.01;
    for (let i = 0; i < peaks.length; i++) if (peaks[i] > loudest) loudest = peaks[i];
    for (let i = 0; i < peaks.length; i++) peaks[i] = peaks[i] / loudest;
    waveformCache.set(streamUrl, peaks);
    if (token === waveformToken) {
      waveformPeaks = peaks;
      drawWaveform();
    }

    if (!beatInfoCache.has(streamUrl)) {
      // Schon dauerhaft analysiert? Dann nicht nochmal rechnen.
      let info = typeof djInfoFor === "function" ? djInfoFor(streamUrl) : null;
      if (!info) {
        info = typeof djAnalyze === "function" ? djAnalyze(data, decoded.sampleRate) : detectBeatInfo(data, decoded.sampleRate);
        if (info && typeof djRemember === "function") djRemember(streamUrl, info);
      }
      beatInfoCache.set(streamUrl, info);
      if (token === waveformToken) currentTrackBeatInfo = info;
    }
    // Den nächsten Song gleich mit analysieren, damit der DJ-Übergang
    // rechtzeitig beide Beatraster kennt.
    if (token === waveformToken && typeof djPrefetchNext === "function") setTimeout(djPrefetchNext, 4000);
  } catch (_) {
    // Bleibt beim Flach-Platzhalter/ohne Beat-Info - rein kosmetisch bzw.
    // faellt auf normalen Crossfade zurueck, kein Fehler-Toast noetig.
  }
}

window.addEventListener("resize", () => {
  resizeWaveformCanvas();
  drawWaveform();
});

/* ===== Fortschritts- und Lautstärkeregler (Zeigereingabe) =====
   Beide Regler sind selbstgebaute <div>s. Vorher hingen sie ausschließlich
   an mousedown/mousemove/mouseup. Ein Touchscreen liefert Maus-Events aber
   erst NACH dem Loslassen (und nur, wenn der Browser die Geste nicht schon
   vorher als Scrollen für sich beansprucht hat) - Ziehen war auf dem Handy
   damit schlicht unmöglich, ein Tippen sprang bestenfalls verzögert.

   Pointer-Events bedienen Maus, Finger und Stift mit einem Satz Handler.
   setPointerCapture hält das Ziehen beim Regler, auch wenn der Zeiger ihn
   verlässt - das ersetzt die fensterweiten mousemove/mouseup-Listener, die
   sonst bei JEDER Mausbewegung in der App mitliefen.

   Dazu gehört zwingend touch-action: none im CSS: ohne das reißt der
   Browser die Geste nach wenigen Pixeln als Scrollen an sich und schickt
   pointercancel mitten im Ziehen. */

function pctFromPointer(track, e, axis) {
  const rect = track.getBoundingClientRect();
  if (axis === "y") {
    // Senkrechte Regler (die Equalizer-Bänder): oben ist der HÖCHSTE Wert,
    // Bildschirmkoordinaten wachsen aber nach unten - deshalb gespiegelt.
    const y = Math.min(Math.max(e.clientY - rect.top, 0), rect.height);
    return rect.height ? 1 - y / rect.height : 0;
  }
  const x = Math.min(Math.max(e.clientX - rect.left, 0), rect.width);
  return rect.width ? x / rect.width : 0;
}

/* Griffe werden per transform statt per left gesetzt: eine Transformation
   braucht kein neues Layout, ein left-Wechsel schon - und der Griff bewegt
   sich bei jedem timeupdate bzw. bei jedem Zeigerpunkt.
   translateX braucht dafür Pixel (Prozente würden sich auf die Breite des
   Griffs selbst beziehen, nicht auf die Bahn), deshalb die gemessenen
   Bahnbreiten unten. */
function placeHandle(handle, trackWidth, pct) {
  handle.style.transform = `translate(-50%, -50%) translateX(${pct * trackWidth}px)`;
}

/* Bahnbreiten gemessen halten statt bei jeder Bewegung neu abzufragen: ein
   Lesen von clientWidth direkt nach dem Schreiben eines Stils erzwingt ein
   Zwischen-Layout. Der ResizeObserver meldet sich nach dem Layout von
   selbst - auch wenn die Player-Leiste aus display:none auftaucht
   (Block 1) oder das Fenster die Rasterspalten neu verteilt. */
let progressTrackWidth = 0;
let volumeTrackWidth = 0;
let lastProgressPct = 0;
let lastVolumePct = 1;

function measureSliderTracks() {
  progressTrackWidth = pbProgressTrack.clientWidth;
  volumeTrackWidth = pbVolumeTrack.clientWidth;
}

/* Flüssige Fortschrittslinie: waehrend der Wiedergabe pro Bild die echte
   Position lesen statt nur bei timeupdate (4x pro Sekunde) zu springen.
   Laeuft nur, solange gespielt wird UND das Fenster sichtbar ist. Dieselbe
   Schleife treibt das optionale Beat-Leuchten (tiefe Frequenzen aus dem
   Analyser, der ohnehin im Audio-Graphen haengt). */
let smoothRafId = 0;
let beatLevel = 0;
let beatBuf = null;
let beatHistory = [];
let lastBeatAt = 0;
let lastGlowT = 0;
var beatAnalyser = null; // entsteht in initAudioGraph()

/* Beat-Erkennung pro Bild, deutlich empfindlicher als frueher:
   - Spektraler Fluss statt reiner Energie: nur der ANSTIEG gegenueber dem
     letzten Bild zaehlt. So loest auch ein leiser Kick in einem lauten Mix
     aus, und ein Dauerbass leuchtet nicht dauerhaft.
   - Zwei Baender: Bass (Kick, ca. 40-240 Hz) und Tiefmitten (Snare/Clap,
     ca. 240 Hz-1 kHz, schwaecher gewichtet). Songs ohne harten Kick
     (Pop, HipHop mit 808, Akustik) leuchten so trotzdem mit.
   - Adaptive Schwelle: Mittelwert + k * Streuung des Flusses der letzten
     ~1,2 s. k haengt an der Empfindlichkeit (Einstellungen).
   - Dazu ein weicher Dauerpegel aus der Bass-Huelle, damit die Linie
     zwischen den Schlaegen mit der Musik "atmet" statt tot zu sein. */
const BEAT_SENS_KEY = "beatSensitivity";
let beatSensitivity = (() => {
  const v = Number(localStorage.getItem(BEAT_SENS_KEY));
  return isFinite(v) && v > 0 ? Math.min(1, v) : 0.75;
})();
let beatPrevBands = null;
let beatFluxHist = [];
let beatEnvPeak = 0.2;
let beatEnvFloor = 0;
function detectBeatFrame(buf) {
  const now = performance.now();
  const dt = lastGlowT ? Math.min(4, (now - lastGlowT) / 16.667) : 1;
  lastGlowT = now;
  const binHz = (audioCtx ? audioCtx.sampleRate : 48000) / (beatAnalyser ? beatAnalyser.fftSize : 1024);
  const bassTo = Math.max(2, Math.round(240 / binHz));
  const midTo = Math.max(bassTo + 2, Math.round(1000 / binHz));
  if (!beatPrevBands || beatPrevBands.length !== midTo + 1) beatPrevBands = new Float32Array(midTo + 1);
  let bassFlux = 0, midFlux = 0, bassEnv = 0;
  for (let i = 1; i <= midTo; i++) {
    const v = buf[i] / 255;
    const d = v - beatPrevBands[i];
    beatPrevBands[i] = v;
    if (i <= bassTo) {
      bassEnv += v;
      if (d > 0) bassFlux += d;
    } else if (d > 0) {
      midFlux += d;
    }
  }
  bassEnv /= bassTo;
  const flux = bassFlux / bassTo + 0.45 * (midFlux / Math.max(1, midTo - bassTo));

  beatFluxHist.push([now, flux]);
  while (beatFluxHist.length && now - beatFluxHist[0][0] > 1200) beatFluxHist.shift();
  let mean = 0;
  for (const x of beatFluxHist) mean += x[1];
  mean /= beatFluxHist.length;
  let varSum = 0;
  for (const x of beatFluxHist) varSum += (x[1] - mean) * (x[1] - mean);
  const std = Math.sqrt(varSum / beatFluxHist.length);

  // Empfindlichkeit 0..1 -> k 2,2 (traege) .. 0,55 (sehr empfindlich)
  const k = 2.2 - beatSensitivity * 1.65;
  const minFlux = 0.012 - beatSensitivity * 0.008;
  const minGap = 210 - beatSensitivity * 70; // ms, schnelle Hi-Hat-Raster nicht als Kick
  let hit = false;
  let hitLevel = 0;
  if (flux > mean + k * std && flux > minFlux && bassEnv > 0.04 && now - lastBeatAt > minGap) {
    hit = true;
    hitLevel = Math.min(1, 0.55 + (flux - mean) / (std * 4 + 0.02));
    beatLevel = Math.max(beatLevel, hitLevel);
    lastBeatAt = now;
  } else {
    beatLevel *= Math.pow(0.9, dt);
  }

  // Huelle: langsam fallender Spitzenwert und langsam folgender Boden.
  beatEnvPeak = Math.max(bassEnv, beatEnvPeak * Math.pow(0.996, dt));
  beatEnvFloor += (bassEnv - beatEnvFloor) * 0.01 * dt;
  const span = Math.max(0.05, beatEnvPeak - beatEnvFloor * 0.85);
  const breath = Math.max(0, Math.min(1, (bassEnv - beatEnvFloor * 0.85) / span));
  const level = Math.max(beatLevel, breath * breath * (0.2 + beatSensitivity * 0.3));
  return { hit, hitLevel, level };
}
function setBeatSensitivity(v) {
  beatSensitivity = Math.min(1, Math.max(0.05, v));
  localStorage.setItem(BEAT_SENS_KEY, String(beatSensitivity));
}
let inSmoothFrame = false; // waehrend eines Animationsbilds: paintProgress zeichnet die Striche nicht selbst
/* Bildrate begrenzen: rAF laeuft mit der Bildrate des Monitors (144/240 Hz).
   Fortschritt, Takt und Spitzen brauchen hoechstens 60 Bilder pro Sekunde,
   ohne Fokus (Fenster im Hintergrund) reichen 20. Alles darin ist nach Zeit
   gerechnet, die Bewegung bleibt gleich schnell. Spart spuerbar CPU/GPU. */
let smoothLastRun = 0;
function smoothProgressFrame(ts) {
  smoothRafId = 0;
  const now = typeof ts === "number" ? ts : performance.now();
  const focused = typeof fensterHatFokus === "undefined" ? true : fensterHatFokus;
  const minGap = focused ? 15.5 : 48;
  if (now - smoothLastRun < minGap) {
    smoothRafId = requestAnimationFrame(smoothProgressFrame);
    return;
  }
  smoothLastRun = now;
  inSmoothFrame = true;
  try {
    smoothProgressFrameBody();
  } finally {
    inSmoothFrame = false;
  }
}
let lastBeatWritten = -1;
function smoothProgressFrameBody() {
  if ((audioEl.paused && !guestMusicPlaying()) || document.hidden) {
    if (lastBeatWritten !== 0) { lastBeatWritten = 0; pbProgressWrap.style.setProperty("--beat", "0"); }
    if (window.ResonMusicLight) window.ResonMusicLight.idle();
    if (window.ResonStage?.active) window.ResonStage.frame(null);
    // Striche sinken weich in die Linie zurueck, statt zu verschwinden.
    if (beatSpikesEnabled && !document.hidden && drawBeatSpikes(null)) {
      smoothRafId = requestAnimationFrame(smoothProgressFrame);
    } else {
      clearBeatSpikes();
    }
    return;
  }
  if (!isSeeking && audioEl.duration && isFinite(audioEl.duration)) {
    renderProgress(audioEl.currentTime / audioEl.duration, true);
  }
  // Musiklicht (music-light.js) haengt am selben Spektrum und Beat.
  const musicLight = window.ResonMusicLight && window.ResonMusicLight.on ? window.ResonMusicLight : null;
  // Player-Leiste (player-style.js): Takt fuer Knopf, Cover, Leuchtkante ...
  const barStyle = window.ResonPlayerStyle || null;
  const stage = window.ResonStage?.active ? window.ResonStage : null;
  let beatResult = null;
  if ((beatGlowEnabled || beatSpikesEnabled || musicLight || stage || (barStyle && barStyle.needsBeat)) && beatAnalyser) {
    if (!beatBuf || beatBuf.length !== beatAnalyser.frequencyBinCount) {
      beatBuf = new Uint8Array(beatAnalyser.frequencyBinCount);
    }
    beatAnalyser.getByteFrequencyData(beatBuf);
    {
      const r = detectBeatFrame(beatBuf);
      beatResult = r;
      if (r.hit && beatSpikesEnabled) {
        spikeBeat = r.hitLevel;
        spikesOnBeat(r.hitLevel);
      }
      // Nur schreiben, wenn sich der Wert sichtbar aendert - jede Aenderung
      // zieht eine Neuberechnung von Stil und Leuchten nach sich.
      const lvl = Math.round(r.level * 50) / 50;
      if (lvl !== lastBeatWritten) {
        lastBeatWritten = lvl;
        pbProgressWrap.style.setProperty("--beat", lvl.toFixed(2));
      }
      window.__resonBeat = r.level; // Vollbild-Player am Handy liest das im eigenen Bild-Takt
      if (musicLight) musicLight.frame(beatBuf, r);
    }
    if (beatSpikesEnabled && progressStyle !== "wave") drawBeatSpikes(beatBuf);
  }
  if (barStyle && barStyle.needsLoop) barStyle.frame(beatResult);
  if (stage) stage.frame(beatResult);
  smoothRafId = requestAnimationFrame(smoothProgressFrame);
}
/* "Spitzen im Takt"
   - EIN Umriss: der gespielte Teil der Linie und alle Striche sind ein
     einziger SVG-Pfad. Die Striche wachsen mit weichen Rundungen aus der
     Linie heraus - keine Kanten, keine sichtbaren Fuesse. Die normale
     gespielte Linie (CSS) ist dann ausgeblendet, der Rest der Linie bleibt.
   - Nur nach oben, nur auf dem schon gespielten Teil (links bis zum Punkt).
   - Feder: jeder Strich hat Position und Geschwindigkeit und schwingt
     leicht nach, statt starr dem Spektrum zu folgen.
   - Beat-Welle: bei jedem Schlag laeuft ein Impuls von links bis zum Punkt.
   - Leuchten: Spitzen faerben sich im Takt in die Akzentfarbe, dazu ein
     Schein (--spike-beat, styles.css).
   Alles nach Zeit gerechnet, nicht pro Bild (144/240-Hz-Bildschirme). */
var pbSpikesSvg = document.getElementById("pbSpikesCanvas");
var pbSpikesPath = document.getElementById("pbSpikesPath");
var pbSpikesGrad = document.getElementById("pbSpikesGrad");
let spikesPos = null;
let spikesVel = null;
let spikesLastT = 0;
let spikesBox = "";
let spikesWaveAt = -1e9; // Zeitpunkt des letzten Schlags (Welle)
let spikesWaveAmp = 0;
let spikeBeat = 0;       // 0..1, fuers Leuchten der Striche

// Feste "Persoenlichkeit" je Strich: manche schlagen immer laenger aus.
const spikeWeight = (i) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return 0.45 + (x - Math.floor(x)) * 0.55;
};
const r1 = (n) => Math.round(n * 10) / 10;

function ensureSpikeArrays(n) {
  if (spikesPos && spikesPos.length >= n) return;
  const size = Math.max(n, 16);
  const p = new Float32Array(size);
  const v = new Float32Array(size);
  if (spikesPos) {
    p.set(spikesPos.subarray(0, Math.min(spikesPos.length, size)));
    v.set(spikesVel.subarray(0, Math.min(spikesVel.length, size)));
  }
  spikesPos = p;
  spikesVel = v;
}

/* Vom Beat-Erkenner aufgerufen: Welle starten. */
function spikesOnBeat(strength) {
  spikesWaveAt = performance.now();
  spikesWaveAmp = Math.min(0.55, 0.25 + strength * 0.4);
}

/* freq = null: keine Musik (Pause) - alles federt in die Linie zurueck.
   Rueckgabe: ob noch etwas in Bewegung bzw. zu sehen ist. */
function drawBeatSpikes(freq) {
  if (!pbSpikesSvg || !pbSpikesPath) return false;
  const w = pbSpikesSvg.clientWidth;
  const h = pbSpikesSvg.clientHeight;
  if (!w || !h) return false;
  const box = `0 0 ${w} ${h}`;
  if (box !== spikesBox) {
    pbSpikesSvg.setAttribute("viewBox", box);
    spikesBox = box;
  }
  const now = performance.now();
  const dt = spikesLastT ? Math.min(4, (now - spikesLastT) / 16.667) : 1; // in 60-Hz-Bildern
  spikesLastT = now;

  // Geometrie (CSS-Pixel). Das SVG ragt oben 14px und unten 9px ueber die
  // 18px-Leiste: Linienmitte = 18px ueber der Unterkante.
  const mid = h - 18;
  const top = mid - 2, bot = mid + 2, cap = 2;
  const pitch = 8, halfBase = 2.6, halfTip = 1, fillet = 1.4;
  const maxLen = top - 1;
  const playedX = Math.max(0, lastProgressPct * w);
  if (pbSpikesGrad) {
    pbSpikesGrad.setAttribute("y1", String(bot));
    pbSpikesGrad.setAttribute("y2", String(Math.max(0, top - maxLen)));
  }

  const first = cap + halfBase + fillet + 1;
  const bars = Math.max(0, Math.floor((playedX - first - cap - halfBase - fillet) / pitch) + 1);
  ensureSpikeArrays(bars);
  const usable = freq ? Math.floor(freq.length * 0.55) : 0;
  // Beat-Welle: Impuls wandert in ~380 ms von links bis zum Punkt.
  const waveAge = now - spikesWaveAt;
  const waveX = (waveAge / 380) * Math.max(playedX, 1);
  const waveFade = Math.max(0, 1 - waveAge / 650);
  // Feder: Steifigkeit/Daempfung pro 60-Hz-Bild, in kleine Schritte geteilt.
  const k = 0.16, damp = 0.72;
  const steps = Math.max(1, Math.ceil(dt));
  const sdt = dt / steps;
  // Schein im Takt klingt nach Zeit ab.
  spikeBeat *= Math.pow(0.9, dt);

  let d = "";
  let moving = false;
  // Linker Linienanfang mit runder Kappe.
  if (playedX > cap * 2) {
    d += `M${r1(cap)} ${r1(bot)}A${cap} ${cap} 0 0 1 ${r1(cap)} ${r1(top)}`;
  }
  for (let i = 0; i < bars; i++) {
    let target = 0;
    const cx = first + i * pitch;
    if (freq) {
      const idx = Math.min(usable - 1, Math.floor(Math.pow(i / Math.max(bars, 1), 1.7) * usable) + 1);
      target = (Math.max(0, freq[idx] / 255 - 0.18) / 0.82) * spikeWeight(i);
      // Welle obendrauf (Gauss-Buckel um waveX)
      if (waveFade > 0) {
        const dx = (cx - waveX) / 26;
        target += spikesWaveAmp * waveFade * Math.exp(-dx * dx);
      }
      target = Math.min(1, target);
    }
    let p = spikesPos[i], v = spikesVel[i];
    for (let sI = 0; sI < steps; sI++) {
      v = (v + (target - p) * k * sdt) * Math.pow(damp, sdt);
      p += v * sdt;
    }
    if (p < 0) { p = 0; v = Math.max(0, v); }
    spikesPos[i] = p;
    spikesVel[i] = v;
    if (p > 0.004 || Math.abs(v) > 0.002) moving = true;
    const len = p * maxLen;
    if (len < 0.8 || playedX <= cap * 2) continue;
    // Strich: Hohlkehle aus der Linie, Flanke nach oben, runde Kuppe, zurueck.
    const tipY = top - len + halfTip;
    const sideY = top - Math.min(len * 0.35, 3);
    d += `L${r1(cx - halfBase - fillet)} ${r1(top)}`
      + `Q${r1(cx - halfBase)} ${r1(top)} ${r1(cx - halfBase)} ${r1(sideY)}`
      + `Q${r1(cx - halfBase * 0.9)} ${r1(top - len * 0.7)} ${r1(cx - halfTip)} ${r1(tipY)}`
      + `A${halfTip} ${halfTip} 0 0 1 ${r1(cx + halfTip)} ${r1(tipY)}`
      + `Q${r1(cx + halfBase * 0.9)} ${r1(top - len * 0.7)} ${r1(cx + halfBase)} ${r1(sideY)}`
      + `Q${r1(cx + halfBase)} ${r1(top)} ${r1(cx + halfBase + fillet)} ${r1(top)}`;
  }
  // Rechtes Ende der gespielten Linie (unter dem Punkt) und zurueck.
  if (playedX > cap * 2) {
    const end = Math.max(cap, playedX);
    d += `L${r1(end - cap)} ${r1(top)}A${cap} ${cap} 0 0 1 ${r1(end - cap)} ${r1(bot)}Z`;
  }
  pbSpikesPath.setAttribute("d", d);
  pbProgressWrap.style.setProperty("--spike-beat", spikeBeat.toFixed(3));
  return moving || spikeBeat > 0.01;
}
function clearBeatSpikes() {
  if (spikesPos) { spikesPos.fill(0); spikesVel.fill(0); }
  spikesLastT = 0;
  spikeBeat = 0;
  // Gespielte Linie trotzdem zeigen (sie ist Teil des SVG-Umrisses).
  if (beatSpikesEnabled && progressStyle !== "wave") drawBeatSpikes(null);
  else if (pbSpikesPath) pbSpikesPath.setAttribute("d", "");
}

// Beim Mithoeren (party-guest.js) spielt ein eigenes Element - Licht und
// Takt sollen trotzdem laufen.
const guestMusicPlaying = () => !!(window.ResonPartyGuest && window.ResonPartyGuest.playing);
function startSmoothProgress() {
  if (!smoothRafId && (!audioEl.paused || guestMusicPlaying()) && !document.hidden) smoothRafId = requestAnimationFrame(smoothProgressFrame);
}
["play", "playing", "seeked", "loadedmetadata"].forEach((ev) => audioEl.addEventListener(ev, startSmoothProgress));
// Pause: die Schleife noch laufen lassen, bis die Striche zurueckgesunken sind.
audioEl.addEventListener("pause", () => {
  if (beatSpikesEnabled && !smoothRafId && !document.hidden) smoothRafId = requestAnimationFrame(smoothProgressFrame);
});
document.addEventListener("visibilitychange", startSmoothProgress);

function setProgressStyle(style) {
  progressStyle = style === "wave" ? "wave" : "line";
  localStorage.setItem(PROGRESS_STYLE_KEY, progressStyle);
  document.documentElement.classList.toggle("progress-wave", progressStyle === "wave");
  if (progressStyle === "wave") {
    resizeWaveformCanvas();
    drawWaveform(true);
    if (nowPlayingMeta) analyzeCurrentTrackAudio(nowPlayingMeta.stream_url);
  }
  paintProgress(lastProgressPct);
}
function setBeatSpikesEnabled(on) {
  beatSpikesEnabled = !!on;
  localStorage.setItem(BEAT_SPIKES_KEY, on ? "1" : "0");
  document.documentElement.classList.toggle("beat-spikes", beatSpikesEnabled);
  if (!on) clearBeatSpikes();
  startSmoothProgress();
  // Beim Pausieren gestartet: Schleife trotzdem anwerfen, damit Ein-/
  // Ausblenden weich laeuft.
  if (!smoothRafId && on && !document.hidden) smoothRafId = requestAnimationFrame(smoothProgressFrame);
}
function setBeatGlowEnabled(on) {
  beatGlowEnabled = !!on;
  localStorage.setItem(BEAT_GLOW_KEY, on ? "1" : "0");
  document.documentElement.classList.toggle("beat-glow", beatGlowEnabled);
  if (!on) pbProgressWrap.style.setProperty("--beat", "0");
}
// Einstellungen > Wiedergabe > Fortschrittsanzeige
(function wireProgressSettings() {
  const sw = document.getElementById("progressStyleSwitch");
  const glow = document.getElementById("beatGlowToggle");
  const spikes = document.getElementById("beatSpikesToggle");
  const render = () => {
    if (sw) sw.querySelectorAll("[data-style]").forEach((b) => {
      const on = b.dataset.style === progressStyle;
      b.classList.toggle("active", on);
      b.setAttribute("aria-checked", String(on));
    });
    if (glow) {
      glow.classList.toggle("active", beatGlowEnabled);
      glow.setAttribute("aria-checked", String(beatGlowEnabled));
    }
    if (spikes) {
      spikes.classList.toggle("active", beatSpikesEnabled);
      spikes.setAttribute("aria-checked", String(beatSpikesEnabled));
    }
  };
  if (sw) sw.addEventListener("click", (e) => {
    const b = e.target.closest("[data-style]");
    if (!b) return;
    setProgressStyle(b.dataset.style);
    render();
  });
  if (spikes) spikes.addEventListener("click", () => {
    setBeatSpikesEnabled(!beatSpikesEnabled);
    render();
  });
  if (glow) glow.addEventListener("click", () => {
    setBeatGlowEnabled(!beatGlowEnabled);
    startSmoothProgress();
    render();
  });
  const sens = document.getElementById("beatSensitivitySlider");
  const sensOut = document.getElementById("beatSensitivityReadout");
  if (sens) {
    const show = () => { if (sensOut) sensOut.textContent = `${Math.round(beatSensitivity * 100)}%`; };
    sens.value = String(Math.round(beatSensitivity * 100));
    show();
    sens.addEventListener("input", () => { setBeatSensitivity(Number(sens.value) / 100); show(); });
  }
  // Erst nach dem Durchlauf des Skripts: progressStyle wird weiter unten
  // gesetzt (paintProgress), hier waere es noch undefined.
  queueMicrotask(render);
})();
window.ResonProgress = { setStyle: setProgressStyle, setBeatGlow: setBeatGlowEnabled, get style() { return progressStyle; }, get beatGlow() { return beatGlowEnabled; } };

/* Anzeige des Fortschritts: die eigentliche Arbeit laeuft gebuendelt in
   requestAnimationFrame. timeupdate, Zeigerbewegungen und ein Sprung nach
   dem Loslassen koennen im selben Bild zusammenfallen - gezeichnet wird
   trotzdem nur einmal, und nur die beiden betroffenen Elemente (Griff und
   Wellenform-Canvas) werden angefasst. */
let progressPendingPct = null;
let progressRafId = 0;
let lastAriaProgress = -1;
/* Fortschritts-Stil (Einstellungen > Wiedergabe): "line" = gerade Linie
   mit Punkt (Standard), "wave" = die fruehere Wellenform. */
const PROGRESS_STYLE_KEY = "progressStyle";
const BEAT_GLOW_KEY = "progressBeatGlow";
var progressStyle = localStorage.getItem(PROGRESS_STYLE_KEY) === "wave" ? "wave" : "line";
var beatGlowEnabled = localStorage.getItem(BEAT_GLOW_KEY) === "1";
const BEAT_SPIKES_KEY = "progressBeatSpikes";
var beatSpikesEnabled = localStorage.getItem(BEAT_SPIKES_KEY) === "1";
document.documentElement.classList.toggle("progress-wave", progressStyle === "wave");
document.documentElement.classList.toggle("beat-glow", beatGlowEnabled);
document.documentElement.classList.toggle("beat-spikes", beatSpikesEnabled);

function paintProgress(pct) {
  placeHandle(pbProgressHandle, progressTrackWidth, pct);
  if (window.ResonPlayerStyle) window.ResonPlayerStyle.onProgress(pct);
  if (progressStyle === "wave") drawWaveform();
  else pbProgressBar.style.transform = `scaleX(${pct})`;
  // Striche an, aber gerade keine Animation (Pause, Ziehen): die gespielte
  // Linie ist Teil des SVG-Umrisses und muss trotzdem mitwandern.
  if (beatSpikesEnabled && progressStyle !== "wave" && !smoothRafId && !inSmoothFrame && pbSpikesPath) drawBeatSpikes(null);
  // Nur bei Änderung schreiben - paintProgress läuft beim Ziehen pro Bild.
  const aria = Math.round(pct * 100);
  if (aria !== lastAriaProgress) {
    lastAriaProgress = aria;
    pbProgressWrap.setAttribute("aria-valuenow", String(aria));
  }
}
function flushProgress() {
  progressRafId = 0;
  if (progressPendingPct === null) return;
  const pct = progressPendingPct;
  progressPendingPct = null;
  paintProgress(pct);
}
/* immediate: fuer das Ziehen am Regler. Das laeuft selbst schon gebuendelt
   in einem requestAnimationFrame - noch ein Bild Verzoegerung obendrauf
   wuerde den Griff sichtbar hinter dem Finger herhinken lassen. */
function renderProgress(pct, immediate) {
  lastProgressPct = pct;
  if (immediate) {
    progressPendingPct = null;
    paintProgress(pct);
    return;
  }
  progressPendingPct = pct;
  if (!progressRafId) progressRafId = requestAnimationFrame(flushProgress);
}

/* pct = Reglerstellung (0..1), nicht der Pegel - siehe "Lautstärke" bei
   applyVolume(). Die Prozentzahl wird nur noch hier gesetzt; vorher schrieb
   tauri-shim.js sie aus audioEl.volume, das jetzt dauerhaft auf 1 steht. */
function renderVolume(pct) {
  lastVolumePct = pct;
  // scaleX statt width: gleiche Optik, aber ohne Layout pro Bild.
  pbVolumeBar.style.transform = `scaleX(${pct})`;
  placeHandle(pbVolumeHandle, volumeTrackWidth, pct);
  const volIconName = pct === 0 ? "volume-x" : pct < 0.5 ? "volume-1" : "volume-2";
  if (pbVolIcon.dataset.icon !== volIconName) {
    pbVolIcon.dataset.icon = volIconName;
    pbVolIcon.innerHTML = icon(volIconName);
  }
  const percent = Math.round(pct * 100);
  if (pbVolumePercent) pbVolumePercent.textContent = `${percent}%`;
  pbVolumeWrap.setAttribute("aria-valuenow", String(percent));
  pbVolumeWrap.setAttribute("aria-valuetext", `${percent}%`);
}

if (window.ResizeObserver) {
  const trackObserver = new ResizeObserver(() => {
    measureSliderTracks();
    placeHandle(pbProgressHandle, progressTrackWidth, lastProgressPct);
    placeHandle(pbVolumeHandle, volumeTrackWidth, lastVolumePct);
  });
  trackObserver.observe(pbProgressTrack);
  trackObserver.observe(pbVolumeTrack);
} else {
  window.addEventListener("resize", () => {
    measureSliderTracks();
    placeHandle(pbProgressHandle, progressTrackWidth, lastProgressPct);
    placeHandle(pbVolumeHandle, volumeTrackWidth, lastVolumePct);
  });
}

/* Gemeinsames Ziehverhalten aller selbstgebauten Regler (Fortschritt,
   Lautstärke, Equalizer-Bänder, Vorverstärkung).
   onPreview läuft über requestAnimationFrame: ein Finger erzeugt auf
   modernen Bildschirmen bis zu 120 Zeigerpunkte pro Sekunde, die Wellenform
   muss aber höchstens einmal pro Bild neu gezeichnet werden. (Hier ist rAF
   unbedenklich - anders als bei der Einblend-Animation der Player-Leiste
   wird währenddessen garantiert gezeichnet, der Nutzer schaut ja hin.)

   axis: "x" (Vorgabe) oder "y" für senkrechte Regler.
   onDoubleTap: zweimal schnell auf dieselbe Stelle - bei den
   Equalizer-Bändern das Zurücksetzen auf 0 dB. */
function attachDragSlider({ wrap, track, axis, onStart, onPreview, onCommit, onDoubleTap }) {
  let activePointerId = null;
  let pendingPct = null;
  let rafId = 0;
  let lastTapAt = 0;
  let lastTapX = 0;
  let lastTapY = 0;
  let downX = 0;
  let downY = 0;

  /* EINE Stelle, an der die Achse einfliesst. Vorher stand
     pctFromPointer(track, e, axis) an drei Stellen einzeln da - und beim
     pointermove, also waehrend des GANZEN Ziehens, fehlte das dritte
     Argument. Der Helfer fiel dort auf die waagerechte Achse zurueck.
     Fuer Fortschritt und Lautstaerke fiel das nicht auf (die sind
     waagerecht), aber die Equalizer-Baender sind die einzigen
     senkrechten Regler: hoch/runter ziehen hat dort gar nichts bewirkt,
     stattdessen aenderte seitliches Wackeln um wenige Pixel den Wert,
     und erst beim Loslassen sprang das Band auf die richtige Hoehe.
     Genau das war "der Equalizer laesst sich nicht richtig ziehen". */
  const pctVon = (e) => pctFromPointer(track, e, axis);

  const flush = () => {
    rafId = 0;
    if (pendingPct === null) return;
    const pct = pendingPct;
    pendingPct = null;
    onPreview(pct);
  };

  wrap.addEventListener("pointerdown", (e) => {
    if (activePointerId !== null) return; // zweiter Finger wird ignoriert
    if (e.pointerType === "mouse" && e.button !== 0) return;

    activePointerId = e.pointerId;
    downX = e.clientX;
    downY = e.clientY;
    try {
      wrap.setPointerCapture(e.pointerId);
    } catch (_) {
      // Ohne Zeiger-Fang endet das Ziehen, sobald der Zeiger den Regler
      // verlaesst - besser als ein geworfener Fehler, der den Rest des
      // Handlers verschluckt.
    }
    wrap.classList.add("dragging");
    if (onStart) onStart();
    onPreview(pctVon(e)); // sofort, ohne ein Bild Verzögerung
    e.preventDefault(); // kein Text-Markieren, kein synthetischer Maus-Klick
  });

  wrap.addEventListener("pointermove", (e) => {
    if (e.pointerId !== activePointerId) return;
    pendingPct = pctVon(e);
    if (!rafId) rafId = requestAnimationFrame(flush);
  });

  const finish = (e, keep) => {
    if (e.pointerId !== activePointerId) return;
    activePointerId = null;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    // Maßgeblich ist immer die Stelle, an der losgelassen wurde: ein noch
    // auf sein Bild wartender Zwischenwert ist damit veraltet. (Gilt auch
    // fürs reine Tippen - da gab es nie ein pointermove.)
    pendingPct = null;
    wrap.classList.remove("dragging");
    if (wrap.hasPointerCapture(e.pointerId)) wrap.releasePointerCapture(e.pointerId);
    onCommit(keep ? pctVon(e) : null);

    /* Doppeltipp wird erst BEIM LOSLASSEN entschieden, nie beim Aufsetzen.
       Vorher wurde ein zweites Aufsetzen in der Nähe sofort als Doppeltipp
       gewertet und das Ziehen gar nicht erst gestartet - wer einen Regler
       antippte und dann sofort ziehen wollte (also praktisch jeder), setzte
       damit nur das Band auf 0 zurück und konnte anschliessend nichts
       bewegen. Jetzt startet jeder Druck ganz normal ein Ziehen; ob es ein
       Doppeltipp war, stellt sich am Ende heraus.

       Als Tippen zählt nur eine Geste fast ohne Bewegung - ein Ziehen darf
       nie die Hälfte eines Doppeltipps sein. */
    const wasTap = keep && Math.abs(e.clientX - downX) < 10 && Math.abs(e.clientY - downY) < 10;
    if (!onDoubleTap || !wasTap) {
      lastTapAt = 0;
      return;
    }
    const near = Math.abs(e.clientX - lastTapX) < 24 && Math.abs(e.clientY - lastTapY) < 24;
    if (performance.now() - lastTapAt < 320 && near) {
      lastTapAt = 0;
      onDoubleTap();
      return;
    }
    lastTapAt = performance.now();
    lastTapX = e.clientX;
    lastTapY = e.clientY;
  };

  wrap.addEventListener("pointerup", (e) => finish(e, true));
  // pointercancel kommt vom System (eingehender Anruf, Geste vom Rand) -
  // dann NICHT springen, sondern den alten Stand wiederherstellen.
  wrap.addEventListener("pointercancel", (e) => finish(e, false));
}

attachDragSlider({
  wrap: pbProgressWrap,
  track: pbProgressTrack,
  onStart: () => {
    isSeeking = true;
    measureSliderTracks();
  },
  onPreview: (pct) => {
    seekPreviewPct = pct;
    renderProgress(pct, true);
    if (audioEl.duration) pbTimeCurrent.textContent = fmtTime(pct * audioEl.duration);
  },
  onCommit: (pct) => {
    isSeeking = false;
    seekPreviewPct = null;
    if (pct !== null && audioEl.duration) audioEl.currentTime = pct * audioEl.duration;
    // Anzeige sofort auf den echten Stand ziehen: das nächste timeupdate
    // kann bis zu 250ms auf sich warten lassen - im pausierten Zustand
    // sogar für immer.
    renderProgress(audioEl.duration ? audioEl.currentTime / audioEl.duration : 0, true);
    pbTimeCurrent.textContent = fmtTime(audioEl.currentTime || 0);
  },
});

/* Fortschritt per Tastatur, wenn die Leiste den Fokus hat: Pfeile ±5 s
   (mit Umschalt ±15 s), Pos1/Ende = Anfang/Ende. Bewusst KEIN Mausrad: wer
   mit der Maus über der Leiste die Seite scrollt, würde sonst spulen. */
pbProgressWrap.addEventListener("keydown", (e) => {
  const dur = audioEl.duration;
  if (!isFinite(dur) || dur <= 0) return;
  const step = e.shiftKey ? 15 : 5;
  let t = audioEl.currentTime;
  if (e.key === "ArrowRight" || e.key === "ArrowUp") t += step;
  else if (e.key === "ArrowLeft" || e.key === "ArrowDown") t -= step;
  else if (e.key === "Home") t = 0;
  else if (e.key === "End") t = Math.max(0, dur - 1);
  else return;
  e.preventDefault();
  e.stopPropagation();
  audioEl.currentTime = Math.min(Math.max(t, 0), dur);
  renderProgress(audioEl.currentTime / dur, true);
  pbTimeCurrent.textContent = fmtTime(audioEl.currentTime);
});

/* ===== Lautstärke =====
   Der Regler steht für eine STELLUNG 0..1, nicht direkt für den Pegel. Vorher
   steckten zwei Fehler drin, zusammen genau "1 % ist so laut wie 10 %, 80 %
   wie 100 %":

   1. Die Lautstärke wirkte über audioEl.volume, also VOR dem
      Normalisierungs-Kompressor (-24 dB, Ratio 12, automatische
      Aufholverstärkung). Der hob leise Signale an und drückte laute
      zusammen - er hat die eigene Lautstärke-Einstellung wieder
      ausgeglichen. Jetzt sitzt sie als userVolumeGain ganz am Ende der
      Kette, hinter Kompressor, Begrenzer und Analyser. Nebeneffekte, die
      damit ebenfalls behoben sind: Visualizer und "Stille überspringen"
      messen unabhängig von der Lautstärke (vorher hielt die
      Stille-Erkennung bei leiser Einstellung echte Musik für Stille), und
      die Musik im Sprachchat (zapft masterGain an) ist jetzt wirklich
      unabhängig von der eigenen Lautstärke, wie die Einstellung verspricht.

   2. Linear: 80 % waren nur -1,9 dB unter 100 %. Das Gehör arbeitet
      logarithmisch. VOLUME_CURVE 1,67 folgt Stevens' Lautheitsgesetz
      (empfundene Lautheit ~ Amplitude^0,6): jeder Prozentpunkt ist etwa
      gleich viel lauter, 50 % klingt halb so laut wie 100 % (-10 dB),
      80 % = -3,2 dB, 1 % = -66 dB (wirklich leise, aber nicht stumm). */
const VOLUME_KEY = "playerVolume";
const VOLUME_DEFAULT = 0.8;
let volumePos = VOLUME_DEFAULT;
let volumeBeforeMute = VOLUME_DEFAULT;
let userVolumeGain = null; // entsteht in initAudioGraph()
let volumeSaveTimer = 0;

/* Lautstaerke-Kurve (Regler 0..1 -> Pegel), in Dezibel gedacht:
   - 10..100 %: jeder Prozentpunkt gleich viel leiser (0 bis -30 dB),
     50 % = -16,7 dB (klingt etwa "halb so laut")
   - 0..10 %: weich linear bis zur Stille. Kein harter Schnitt beim
     letzten Schritt, und jeder Prozentpunkt unten ist hoerbar leiser
     als der davor - vorher lagen die untersten Prozente fast gleich auf. */
const VOLUME_RANGE_DB = 30;
const VOLUME_KNEE = 0.1;
const volumeDb = (pos) => (-VOLUME_RANGE_DB * (1 - pos)) / (1 - VOLUME_KNEE);
const volumeToGain = (pos) => {
  if (pos <= 0) return 0;
  if (pos >= VOLUME_KNEE) return Math.min(1, Math.pow(10, volumeDb(pos) / 20));
  return Math.pow(10, volumeDb(VOLUME_KNEE) / 20) * (pos / VOLUME_KNEE);
};
// Ganze Prozent: Anzeige und Wert stimmen immer überein, 0 % und 1 % sind exakt treffbar.
const clampVolume = (pos) => Math.round(Math.min(1, Math.max(0, Number(pos) || 0)) * 100) / 100;

function loadSavedVolume() {
  const raw = parseFloat(localStorage.getItem(VOLUME_KEY));
  return Number.isFinite(raw) ? clampVolume(raw) : VOLUME_DEFAULT;
}

/* Pegel an die richtige Stelle schreiben. Mit Audio-Graph an den End-Gain
   (die <audio>-Elemente stehen dann fest auf 1, sonst würde doppelt
   gedämpft), ohne Graph - vor dem ersten Abspielen oder in einem Browser
   ohne Web Audio - direkt an die Elemente. Immer an BEIDE Elemente: nach
   einem Crossfade-Rollentausch soll nichts auf einem alten Wert stehen. */
function pushVolumeGain() {
  const g = volumeToGain(volumePos);
  // Die Video-Ansicht spielt an Web Audio vorbei über ein eigenes Element -
  // ohne das lief sie immer mit 100 %, egal wo der Regler stand.
  videoPlayerEl.volume = g;
  if (userVolumeGain && audioCtx) {
    audioElA.volume = 1;
    audioElB.volume = 1;
    // Kurz geglättet: ein harter Sprung pro Zeigerpunkt knackt hörbar.
    userVolumeGain.gain.setTargetAtTime(g, audioCtx.currentTime, 0.015);
  } else {
    audioElA.volume = g;
    audioElB.volume = g;
  }
}

/* save/remember sind beim Ziehen aus: gespeichert wird erst beim Loslassen,
   und "Ton an" soll später den Wert vor dem Stummschalten zurückholen,
   nicht irgendeinen Zwischenstand, über den der Finger gerade gewischt ist. */
function applyVolume(pos, { save = true, remember = true } = {}) {
  volumePos = clampVolume(pos);
  if (remember && volumePos > 0) volumeBeforeMute = volumePos;
  pushVolumeGain();
  renderVolume(volumePos);
  if (save) {
    clearTimeout(volumeSaveTimer);
    volumeSaveTimer = setTimeout(() => localStorage.setItem(VOLUME_KEY, String(volumePos)), 300);
  }
}

function nudgeVolume(delta) {
  applyVolume(volumePos + delta);
}

function toggleMute() {
  if (volumePos > 0) applyVolume(0, { remember: false });
  else applyVolume(volumeBeforeMute > 0 ? volumeBeforeMute : VOLUME_DEFAULT);
}

let volumeBeforeDrag = VOLUME_DEFAULT;
attachDragSlider({
  wrap: pbVolumeWrap,
  track: pbVolumeTrack,
  onStart: () => {
    measureSliderTracks();
    volumeBeforeDrag = volumePos;
  },
  // Lautstärke wirkt sofort, nicht erst beim Loslassen - alles andere
  // fühlte sich wie ein kaputter Regler an.
  onPreview: (pct) => applyVolume(pct, { save: false, remember: false }),
  // Beim Loslassen trotzdem noch einmal: die letzte Bewegung wartet u.U.
  // noch auf ihr Bild und ginge sonst verloren - ein schnelles Ziehen bis
  // ganz nach links hätte dann nicht stummgeschaltet.
  // Abgebrochen (pct === null): auf den Stand vor der Geste zurück, sonst
  // bliebe die Lautstärke dort stehen, wo der Finger zufällig aufsetzte.
  onCommit: (pct) => {
    applyVolume(pct !== null ? pct : volumeBeforeDrag);
  },
});

/* Feinsteuerung. Der Regler ist nur gut 100 px breit - per Ziehen ist 1 %
   damit kaum zu treffen. Mausrad: 1 % pro Raste, mit Umschalt 5 %. Eine
   Mausraste meldet ~100 px auf einmal (= genau ein Schritt), ein Touchpad
   viele kleine Deltas - die werden gesammelt, sonst rast der Regler.
   Umschalt+Rad liefert unter Windows deltaX statt deltaY. */
let volumeWheelAcc = 0;
function onVolumeWheel(e) {
  e.preventDefault();
  const unit = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 400 : 1;
  const d = (e.deltaY || e.deltaX) * unit;
  let dir;
  if (Math.abs(d) >= 50) {
    dir = -Math.sign(d);
    volumeWheelAcc = 0;
  } else {
    volumeWheelAcc += d;
    if (Math.abs(volumeWheelAcc) < 50) return;
    dir = -Math.sign(volumeWheelAcc);
    volumeWheelAcc = 0;
  }
  nudgeVolume(dir * (e.shiftKey ? 0.05 : 0.01));
}
[pbVolumeWrap, pbVolIcon, pbVolumePercent].forEach((el) => {
  if (el) el.addEventListener("wheel", onVolumeWheel, { passive: false });
});

// Tastatur, wenn der Regler den Fokus hat (Tab oder Klick).
pbVolumeWrap.addEventListener("keydown", (e) => {
  const step = e.shiftKey ? 0.05 : 0.01;
  if (e.key === "ArrowUp" || e.key === "ArrowRight") nudgeVolume(step);
  else if (e.key === "ArrowDown" || e.key === "ArrowLeft") nudgeVolume(-step);
  else if (e.key === "PageUp") nudgeVolume(0.1);
  else if (e.key === "PageDown") nudgeVolume(-0.1);
  else if (e.key === "Home") applyVolume(0, { remember: false });
  else if (e.key === "End") applyVolume(1);
  else if (e.key === "m" || e.key === "M") toggleMute();
  else return;
  e.preventDefault();
  e.stopPropagation();
});

// Lautsprecher-Symbol = Stummschalten / Ton an (vorher ohne Funktion).
pbVolIcon.addEventListener("click", toggleMute);

measureSliderTracks();
renderVolume(volumePos);

/* ===== Player-Leiste: Songtext/Warteschlange/Video am PC rechts =====
   Am PC gehoeren sie zu den Werkzeugen rechts (neben Lautstaerke, EQ),
   links steht nur der Song mit Herz. Am Handy ist die rechte Spalte
   ausgeblendet - dort bleiben sie links. Nur verschoben, IDs bleiben. */
(function arrangePlayerBar() {
  const left = document.querySelector(".player-bar-left");
  const right = document.querySelector(".player-bar-right");
  const tools = right && right.querySelector(".eq-wrap");
  const btns = ["pbLyrics", "pbQueue", "pbVideo"].map((id) => document.getElementById(id)).filter(Boolean);
  if (!left || !right || !tools || !btns.length) return;
  const mq = window.matchMedia("(max-width: 900px) and (pointer: coarse), (max-height: 500px) and (pointer: coarse)");
  const apply = () => {
    if (mq.matches) btns.forEach((b) => left.appendChild(b));
    else btns.forEach((b) => right.insertBefore(b, tools));
  };
  apply();
  mq.addEventListener("change", apply);
})();

/* ===== Drag & Drop: add a playlist / add tracks by dropping a folder ===== */

// A dropped folder gives us FileSystemDirectoryEntry objects, not File
// objects directly - webkitGetAsEntry() + a recursive reader is the only
// way to walk into it and pull out the actual .mp3 files.
function readAllDirectoryEntries(reader) {
  return new Promise((resolve) => {
    let all = [];
    function readBatch() {
      reader.readEntries((entries) => {
        if (!entries.length) {
          resolve(all);
          return;
        }
        all = all.concat(entries);
        readBatch(); // readEntries only hands back a batch at a time
      }, () => resolve(all));
    }
    readBatch();
  });
}

function fileFromEntry(entry) {
  return new Promise((resolve) => entry.file(resolve, () => resolve(null)));
}

async function collectFilesFromEntry(entry, out) {
  if (!entry) return;
  if (entry.isFile) {
    const file = await fileFromEntry(entry);
    if (file && file.name.toLowerCase().endsWith(".mp3")) out.push(file);
  } else if (entry.isDirectory) {
    const entries = await readAllDirectoryEntries(entry.createReader());
    for (const child of entries) await collectFilesFromEntry(child, out);
  }
}

async function collectFilesFromDataTransfer(dataTransfer) {
  const out = [];
  const items = dataTransfer.items;
  if (items && items.length && items[0].webkitGetAsEntry) {
    const entries = [...items].map((item) => item.webkitGetAsEntry()).filter(Boolean);
    for (const entry of entries) await collectFilesFromEntry(entry, out);
  } else {
    // Browser without folder-entry support - fall back to whatever files came through.
    for (const file of dataTransfer.files) {
      if (file.name.toLowerCase().endsWith(".mp3")) out.push(file);
    }
  }
  return out;
}

function folderNameFromDataTransfer(dataTransfer) {
  const items = dataTransfer.items;
  if (items && items.length && items[0].webkitGetAsEntry) {
    const entry = items[0].webkitGetAsEntry();
    if (entry && entry.isDirectory) return entry.name;
  }
  return null;
}

function showUploadToast(msg) {
  uploadToast.textContent = plainMessage(msg);
  uploadToast.classList.remove("hidden");
}

async function uploadFiles(playlistName, files, onDone) {
  if (!files.length) {
    showToast(t("Keine MP3-Dateien gefunden."));
    return;
  }
  showUploadToast(t("⏳ Lade {count} Titel hoch …", { count: files.length }));
  const formData = new FormData();
  formData.set("playlist", playlistName);
  files.forEach((f) => formData.append("files", f, f.name));
  try {
    const res = await fetch("/api/library/upload", { method: "POST", body: formData });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || t("Hochladen fehlgeschlagen."));
    const skippedNote = data.skipped ? t(", {count} übersprungen", { count: data.skipped }) : "";
    showUploadToast(
      t('{count} Titel zu „{name}" hinzugefügt{skipped}', {
        count: data.saved,
        name: data.playlist,
        skipped: skippedNote,
      })
    );
    await refreshLibrary();
    if (onDone) onDone(data.playlist);
  } catch (err) {
    showUploadToast(`${err.message || t("Hochladen fehlgeschlagen.")}`);
  } finally {
    setTimeout(() => uploadToast.classList.add("hidden"), 3000);
  }
}

function jumpToPlaylistByName(name) {
  const idx = library.findIndex((p) => p.name === name);
  if (idx !== -1) selectPlaylist(idx);
}

// Library view: dropping (or picking) a folder here creates a NEW playlist.
["dragenter", "dragover"].forEach((evt) =>
  libraryDropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    libraryDropzone.classList.add("drag-over");
  })
);
["dragleave", "drop"].forEach((evt) =>
  libraryDropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    libraryDropzone.classList.remove("drag-over");
  })
);
libraryDropzone.addEventListener("drop", async (e) => {
  const folderName = folderNameFromDataTransfer(e.dataTransfer) || "Neue Playlist";
  const files = await collectFilesFromDataTransfer(e.dataTransfer);
  await uploadFiles(folderName, files, jumpToPlaylistByName);
});
libraryDropzone.addEventListener("click", () => libraryFileInput.click());
libraryFileInput.addEventListener("change", async () => {
  const all = [...libraryFileInput.files];
  const mp3s = all.filter((f) => f.name.toLowerCase().endsWith(".mp3"));
  const folderName = (all[0] && all[0].webkitRelativePath && all[0].webkitRelativePath.split("/")[0]) || "Neue Playlist";
  await uploadFiles(folderName, mp3s, jumpToPlaylistByName);
  libraryFileInput.value = "";
});

// Playlist detail view: dropping here adds tracks to the CURRENTLY open playlist.
["dragenter", "dragover"].forEach((evt) =>
  playlistDropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    playlistDropzone.classList.add("drag-over");
  })
);
["dragleave", "drop"].forEach((evt) =>
  playlistDropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    playlistDropzone.classList.remove("drag-over");
  })
);
playlistDropzone.addEventListener("drop", async (e) => {
  if (!currentPlaylist) return;
  const playlistName = currentPlaylist.name;
  const files = await collectFilesFromDataTransfer(e.dataTransfer);
  await uploadFiles(playlistName, files, jumpToPlaylistByName);
});

// Safety net: if a drag slips off a real dropzone, stop the browser from
// navigating away to open the dropped file as a page.
window.addEventListener("dragover", (e) => e.preventDefault());
window.addEventListener("drop", (e) => e.preventDefault());

/* ===== Web Audio graph: Equalizer + soft fade in/out =====
   createMediaElementSource() can only ever be called once per <audio>
   element (it throws on a second call) and, once called, ALL of that
   element's audio only reaches the speakers through whatever this graph
   connects to - so the chain below must end at audioContext.destination or
   playback goes silent. Built lazily on first user-gesture play, since
   AudioContext starts suspended until a real click/tap resumes it. */
let audioCtx = null;
let masterGain, normalizerCompressor;
/* Zehnband-Equalizer. eqInput/eqOutput sind feste Anschlusspunkte, zwischen
   denen die Filterkette ein- oder ausgehängt wird - so kann "aus" ein
   ECHTES Überbrücken sein (Signal läuft an den Filtern vorbei und die
   Knoten werden freigegeben) statt bloss alle Verstärkungen auf 0 dB zu
   stellen, was den Klang zwar unverändert liesse, aber weiterhin durch
   zehn Filter rechnen würde. */
let eqInput = null, eqOutput = null, eqPreampNode = null, eqLimiter = null;
let eqFilters = [];
let visualizerAnalyser = null;
let gainA = null, gainB = null; // ein Gain pro <audio>-Element - die beiden Crossfade-Rampen
let rgA = null, rgB = null; // ReplayGain pro Element, VOR den Crossfade-Rampen (siehe applyReplayGainFor)
let audioGraphReady = false;
let deckA = null, deckB = null; // DJ-Kanalzuege, siehe makeDjDeck()
let fxInput = null, fxOutput = null; // Effekt-Einschub, siehe features.js
function makeDjDeck() {
  const low = audioCtx.createBiquadFilter();
  low.type = "lowshelf";
  low.frequency.value = 220;
  low.gain.value = 0;
  const mid = audioCtx.createBiquadFilter();
  mid.type = "peaking";
  mid.frequency.value = 1200;
  mid.Q.value = 0.8;
  mid.gain.value = 0;
  const hp = audioCtx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 10;
  hp.Q.value = 0.9;
  const lp = audioCtx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 22000;
  lp.Q.value = 0.9;
  low.connect(mid).connect(hp).connect(lp);
  const echoSend = audioCtx.createGain();
  echoSend.gain.value = 0;
  const delay = audioCtx.createDelay(4);
  delay.delayTime.value = 0.375;
  const fb = audioCtx.createGain();
  fb.gain.value = 0;
  const echoTone = audioCtx.createBiquadFilter();
  echoTone.type = "highpass";
  echoTone.frequency.value = 350;
  lp.connect(echoSend).connect(delay);
  delay.connect(fb).connect(delay);
  delay.connect(echoTone);
  return { input: low, output: lp, low, mid, hp, lp, echoSend, delay, fb, echoOut: echoTone };
}
const activeDeck = () => (audioEl === audioElA ? deckA : deckB);
const otherDeck = () => (audioEl === audioElA ? deckB : deckA);
/* Wurde bisher bei jedem Start auf 0 zurueckgesetzt - eine einmal
   eingestellte Klangfarbe war nach dem naechsten Oeffnen der App weg.
   initAudioGraph() liest diese Werte beim Aufbau des Graphen aus, das
   Laden muss also vor dem ersten Abspielen passieren (hier oben, nicht
   erst bei der UI-Verdrahtung weiter unten). */
const EQ_STORAGE_KEY = "eqSettings";

/* Die zehn Bänder folgen der ISO-Oktavreihe, wie sie jeder Equalizer
   verwendet - jedes Band deckt die doppelte Frequenz des vorherigen ab.
   Aussen Kuhschwanz-Filter (alles darunter bzw. darüber wird mitgenommen),
   dazwischen Glocken mit Q ≈ 1.41: das ist genau eine Oktave Breite, also
   lückenlos aneinander anschliessend, ohne sich gegenseitig aufzuschaukeln. */
const EQ_BAND_DEFS = [
  { hz: 31, type: "lowshelf", label: "31" },
  { hz: 62, type: "peaking", label: "62" },
  { hz: 125, type: "peaking", label: "125" },
  { hz: 250, type: "peaking", label: "250" },
  { hz: 500, type: "peaking", label: "500" },
  { hz: 1000, type: "peaking", label: "1k" },
  { hz: 2000, type: "peaking", label: "2k" },
  { hz: 4000, type: "peaking", label: "4k" },
  { hz: 8000, type: "peaking", label: "8k" },
  { hz: 16000, type: "highshelf", label: "16k" },
];
const EQ_BAND_Q = 1.41;
const EQ_GAIN_LIMIT = 12;
const EQ_GAIN_STEP = 0.5;
const EQ_PREAMP_MIN = -20;
const EQ_PREAMP_MAX = 6;

const clampEqGain = (v) =>
  Number.isFinite(v) ? Math.max(-EQ_GAIN_LIMIT, Math.min(EQ_GAIN_LIMIT, Math.round(v / EQ_GAIN_STEP) * EQ_GAIN_STEP)) : 0;

function loadEqSettings() {
  const fallback = { enabled: true, preamp: 0, gains: EQ_BAND_DEFS.map(() => 0) };
  try {
    const raw = JSON.parse(localStorage.getItem(EQ_STORAGE_KEY) || "null");
    if (!raw || typeof raw !== "object") return fallback;

    // Fremde/kaputte Werte nie ungeprueft in einen Filter schreiben - ein
    // NaN im gain wuerde den ganzen Audio-Graphen verstummen lassen.
    if (Array.isArray(raw.gains)) {
      return {
        enabled: raw.enabled !== false,
        preamp: Number.isFinite(raw.preamp)
          ? Math.max(EQ_PREAMP_MIN, Math.min(EQ_PREAMP_MAX, raw.preamp))
          : 0,
        gains: EQ_BAND_DEFS.map((_, i) => clampEqGain(raw.gains[i])),
      };
    }

    // Alter Dreiband-Stand (bass/mid/treble) - die Einstellung des Nutzers
    // sinngemäss auf die neuen Bänder verteilen statt sie wegzuwerfen.
    const gains = EQ_BAND_DEFS.map(() => 0);
    const bass = clampEqGain(raw.bass);
    const mid = clampEqGain(raw.mid);
    const treble = clampEqGain(raw.treble);
    [0, 1, 2].forEach((i) => (gains[i] = bass));
    [4, 5, 6].forEach((i) => (gains[i] = mid));
    [7, 8, 9].forEach((i) => (gains[i] = treble));
    return { enabled: true, preamp: 0, gains };
  } catch (_) {
    return fallback;
  }
}
const eqSettings = loadEqSettings();

const activeGain = () => (audioEl === audioElA ? gainA : gainB);
const otherGain = () => (audioEl === audioElA ? gainB : gainA);

/* ===== Lautstärke-Normalisierung =====
   Zwei Stufen, die sich gegenseitig ablösen:

   1. ReplayGain (bevorzugt): health.rs hat den Track per ffmpeg-loudnorm
      einmal vermessen und daraus EINEN Korrekturwert in dB abgeleitet.
      Der landet auf einem eigenen GainNode pro <audio>-Element - exakt,
      und die Dynamik im Song bleibt komplett unangetastet.
   2. Kompressor (Notnagel): für alles, was noch nicht vermessen wurde.
      Broadcast-artiges Echtzeit-Leveling, braucht keine Vorab-Analyse,
      zieht aber leise Stellen innerhalb eines Songs mit hoch.

   Für einen vermessenen Track wird der Kompressor bewusst überbrückt: er
   würde die gerade sauber berechnete Korrektur sonst gleich wieder
   zusammendrücken. Beides gemeinsam ergäbe kein besseres, nur ein
   plattgedrücktes Ergebnis. */
const NORMALIZE_ENABLED_KEY = "loudnessNormalize";
let normalizeEnabled = localStorage.getItem(NORMALIZE_ENABLED_KEY) !== "0";
/* "<Playlist>/<Datei>" -> { gain_db, lufs, peak_db }, gemessen von
   health::scan_loudness und dort persistiert. Bleibt leer, solange der
   Nutzer den Scan nie gestartet hat - dann greift überall Stufe 2. */
let loudnessGains = {};
/* Ob der GERADE laufende Track einen gemessenen Wert hat - entscheidet, ob
   der Kompressor mitläuft (siehe oben). */
let currentTrackHasReplayGain = false;

function applyNormalizerSettings() {
  if (!normalizerCompressor) return;
  if (normalizeEnabled && !currentTrackHasReplayGain) {
    normalizerCompressor.threshold.value = -24;
    normalizerCompressor.knee.value = 30;
    normalizerCompressor.ratio.value = 12;
  } else {
    normalizerCompressor.threshold.value = 0;
    normalizerCompressor.knee.value = 0;
    normalizerCompressor.ratio.value = 1;
  }
}
function setNormalizeEnabled(enabled) {
  normalizeEnabled = enabled;
  localStorage.setItem(NORMALIZE_ENABLED_KEY, enabled ? "1" : "0");
  // Beide Elemente nachziehen, nicht nur das aktive: während eines
  // Crossfades läuft der Ghost bereits hörbar mit, seine Korrektur bliebe
  // sonst stehen, bis er selbst zum aktiven Element wird.
  applyReplayGainFor(rgA, audioElA.getAttribute("src") || "");
  applyReplayGainFor(rgB, audioElB.getAttribute("src") || "");
  // Setzt zusätzlich currentTrackHasReplayGain und damit den Kompressor.
  applyReplayGainForActiveTrack(audioEl.getAttribute("src") || "");
}

/* stream_url ist "http://stream.localhost/<Playlist>/<Datei>" (bzw.
   stream://... außerhalb von Windows/Android), beide Segmente
   percent-encoded - siehe stream_url_for() in commands.rs. Daraus lässt
   sich der loudness.json-Schlüssel zurückgewinnen, ohne die ganze
   Bibliothek nach der URL durchsuchen zu müssen. Wichtig für den
   Crossfade-Ghost: der kennt nur seine streamUrl, nicht Playlist+Datei. */
function loudnessKeyFromStreamUrl(url) {
  const parts = String(url || "").split("/");
  if (parts.length < 2) return "";
  try {
    return `${decodeURIComponent(parts[parts.length - 2])}/${decodeURIComponent(parts[parts.length - 1])}`;
  } catch (_) {
    return "";
  }
}

function replayGainFactorFor(streamUrl) {
  if (!normalizeEnabled) return { factor: 1, measured: false };
  const entry = loudnessGains[loudnessKeyFromStreamUrl(streamUrl)];
  if (!entry || typeof entry.gain_db !== "number") return { factor: 1, measured: false };
  // dB -> linearer Amplitudenfaktor.
  return { factor: Math.pow(10, entry.gain_db / 20), measured: true };
}

/* Setzt den ReplayGain-Faktor auf dem Gain-Node, der zu genau diesem
   <audio>-Element gehört. Bewusst PRO ELEMENT und vor den Crossfade-Gains
   im Graphen: während einer Überblendung laufen zwei Songs mit
   unterschiedlichen Korrekturwerten gleichzeitig, ein gemeinsamer Node
   hinter der Mischung könnte nur einen von beiden bedienen. */
function applyReplayGainFor(node, streamUrl) {
  if (!node) return;
  const { factor } = replayGainFactorFor(streamUrl);
  node.gain.value = factor;
}

/* Für den Track, der jetzt aktiv wird: Gain setzen UND den Kompressor
   entsprechend an-/abschalten. */
function applyReplayGainForActiveTrack(streamUrl) {
  const { factor, measured } = replayGainFactorFor(streamUrl);
  const node = audioEl === audioElA ? rgA : rgB;
  if (node) node.gain.value = factor;
  currentTrackHasReplayGain = measured;
  applyNormalizerSettings();
}

async function loadLoudnessGains() {
  try {
    const res = await fetch("/api/health-check/loudness");
    const data = await res.json();
    if (res.ok && data.gains) loudnessGains = data.gains;
  } catch (_) {
    // Kein Backend (Browser-Preview) oder noch nie gescannt - Stufe 2 reicht.
  }
}

/* ===== Skip-Silence =====
   Leise Anfänge/Enden bei jedem Song automatisch überspringen.

   Anfang: EIN sauberer Sprung statt laufendem Stottern. Die alte Version
   pollte live und rückte bei anhaltender Stille alle ~400ms um 1s vor -
   hörte sich wie ein hakender Plattenspieler an ("skippt immer nur so 2
   Sekunden"). Jetzt wird beim Songstart einmalig ein kleines Stück vom
   Dateianfang geholt (Byte-Range, Datei liegt eh lokal), offline decodiert
   und die erste nicht-stille Stelle direkt angesprungen - ein Sprung,
   fertig, bevor man's überhaupt hört.

   Ende: laufende RMS-Prüfung bleibt nötig (wo der Song endet, weiß man erst
   während der Wiedergabe), springt aber ebenfalls in einem Schritt an den
   Rand des Crossfade-/Gapless-Übernahmefensters statt schrittweise. */
const SKIP_SILENCE_KEY = "skipSilenceEnabled";
let skipSilenceEnabled = localStorage.getItem(SKIP_SILENCE_KEY) === "1";
function setSkipSilenceEnabled(enabled) {
  skipSilenceEnabled = enabled;
  localStorage.setItem(SKIP_SILENCE_KEY, enabled ? "1" : "0");
}

const SILENCE_RMS_THRESHOLD = 0.02;
const SILENCE_END_LOOKAHEAD_SECONDS = 40; // vor Songende geprüftes Fenster
let silenceEndStreak = 0;
let silenceCheckBuf = null;
let silenceStartSkipToken = 0;

function currentSignalRms() {
  if (!visualizerAnalyser) return 1; // kein Audio-Graph (uralter Browser) - lieber normal abspielen
  if (!silenceCheckBuf) silenceCheckBuf = new Uint8Array(visualizerAnalyser.fftSize);
  visualizerAnalyser.getByteTimeDomainData(silenceCheckBuf);
  let sumSq = 0;
  for (let i = 0; i < silenceCheckBuf.length; i++) {
    const v = (silenceCheckBuf[i] - 128) / 128;
    sumSq += v * v;
  }
  return Math.sqrt(sumSq / silenceCheckBuf.length);
}

function resetSilenceSkipState() {
  silenceEndStreak = 0;
}

/* Holt nur die ersten ~1MB der Datei (reicht für mehrere Sekunden Audio in
   jeder gängigen Bitrate) und decodiert sie in einem eigenen, kurzlebigen
   OfflineAudioContext - berührt die eigentliche Wiedergabe nicht, liefert
   nur die Startzeit des ersten echten Tons. */
async function findAudioStartOffset(streamUrl) {
  try {
    const res = await fetch(streamUrl, { headers: { Range: "bytes=0-1048575" } });
    const buf = await res.arrayBuffer();
    const Ctx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!Ctx) return 0;
    const scratchCtx = new Ctx(2, 44100 * 30, 44100);
    const decoded = await scratchCtx.decodeAudioData(buf);
    const data = decoded.getChannelData(0);
    const sr = decoded.sampleRate;
    const windowSize = Math.max(1, Math.floor(sr * 0.05)); // 50ms-Fenster
    for (let i = 0; i < data.length - windowSize; i += windowSize) {
      let sumSq = 0;
      for (let j = 0; j < windowSize; j++) sumSq += data[i + j] * data[i + j];
      if (Math.sqrt(sumSq / windowSize) > SILENCE_RMS_THRESHOLD) {
        const t = i / sr;
        return t > 0.4 ? Math.max(0, t - 0.2) : 0; // kleiner Puffer vor dem Einsatz
      }
    }
    return 0; // ganzes Prefix still (oder Decode fehlgeschlagen) - lieber nichts tun
  } catch (_) {
    return 0;
  }
}

async function applySkipSilenceStart(streamUrl) {
  if (!skipSilenceEnabled) return;
  const token = ++silenceStartSkipToken;
  const offset = await findAudioStartOffset(streamUrl);
  // Falls der Track inzwischen gewechselt hat (Token) oder schon weiter
  // ist (z.B. "Weiter hören" sprang schon auf eine spätere Position) -
  // nicht rückwärts springen, nur vorwärts über echte Stille hinweg.
  if (token !== silenceStartSkipToken || offset <= 0) return;
  if (audioEl.src === streamUrl && audioEl.currentTime < offset) {
    audioEl.currentTime = offset;
  }
}

setInterval(() => {
  if (!skipSilenceEnabled || audioEl.paused || crossfadeOverlapActive) return;
  const dur = audioEl.duration;
  if (!isFinite(dur) || dur <= 0) return;
  const t = audioEl.currentTime;

  // Nur außerhalb des Crossfade-/Gapless-Übernahmefensters aktiv - das
  // kümmert sich ab da schon selbst um den nahtlosen Wechsel. Bei
  // anhaltender Stille direkt an den Rand dieses Fensters springen, statt
  // tote Luft abzuspielen; Crossfade/Gapless übernimmt den Rest wie gewohnt.
  const handoffPoint = crossfadeSeconds + GAPLESS_PRELOAD_SECONDS + 0.5;
  const remaining = dur - t;
  if (remaining > handoffPoint && remaining <= SILENCE_END_LOOKAHEAD_SECONDS) {
    if (currentSignalRms() < SILENCE_RMS_THRESHOLD) {
      silenceEndStreak++;
      if (silenceEndStreak >= 7) { // ~1.4s durchgehend still
        audioEl.currentTime = dur - handoffPoint;
        silenceEndStreak = 0;
      }
    } else {
      silenceEndStreak = 0;
    }
  } else {
    silenceEndStreak = 0;
  }
}, 200);

function initAudioGraph() {
  if (audioGraphReady) return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return; // very old browser - playback still works, just no EQ/fade
  audioCtx = new Ctx();
  const sourceA = audioCtx.createMediaElementSource(audioElA);
  const sourceB = audioCtx.createMediaElementSource(audioElB);
  gainA = audioCtx.createGain();
  gainA.gain.value = 1;
  gainB = audioCtx.createGain();
  gainB.gain.value = 0; // B startet stumm - wird erst als Crossfade-Partner hochgerampt

  // ReplayGain-Korrektur pro Element. Sitzt VOR gainA/gainB, damit die
  // Crossfade-Rampen weiterhin sauber zwischen 0 und 1 fahren können,
  // ohne den Korrekturwert einrechnen zu müssen. 1 = keine Korrektur
  // (Track nicht vermessen oder Normalisierung aus).
  rgA = audioCtx.createGain();
  rgA.gain.value = 1;
  rgB = audioCtx.createGain();
  rgB.gain.value = 1;

  // Feste Anschlusspunkte des Equalizers. Was dazwischen liegt, hängt
  // rebuildEqChain() ein bzw. aus - die Quellen und alles danach bleiben
  // dabei unangetastet, es wird also nie am laufenden Signalweg
  // herumgesteckt.
  eqInput = audioCtx.createGain();
  eqOutput = audioCtx.createGain();

  // Begrenzer als letzte Instanz vor dem Ausgang. Zehn Bänder mit je bis
  // zu +12 dB können ein sowieso schon lautes Master mühelos über 0 dBFS
  // treiben - das klingt nicht "lauter", sondern verzerrt. Ratio 12 mit
  // hartem Knie direkt unter der Vollaussteuerung fängt genau diese
  // Spitzen ab und lässt alles darunter unberührt. Bewusst ohne
  // Bedienelement: das ist ein Schutz, keine Klangeinstellung.
  eqLimiter = audioCtx.createDynamicsCompressor();
  eqLimiter.threshold.value = -1;
  eqLimiter.knee.value = 0;
  eqLimiter.ratio.value = 12;
  eqLimiter.attack.value = 0.003;
  eqLimiter.release.value = 0.1;

  // Audio-Normalisierung: downloads from all over YouTube swing wildly in
  // loudness (a quiet acoustic rip next to a hot-mastered pop track). A
  // compressor evens that out automatically instead of everyone having to
  // ride the volume knob per song - fairly aggressive "broadcast leveling"
  // settings so quiet tracks get pulled up close to loud ones.
  normalizerCompressor = audioCtx.createDynamicsCompressor();
  normalizerCompressor.attack.value = 0.003;
  normalizerCompressor.release.value = 0.25;
  applyNormalizerSettings();

  masterGain = audioCtx.createGain();
  masterGain.gain.value = 1;

  // Analyser NACH masterGain abgegriffen: erfasst so das kombinierte
  // Signal beider Crossfade-Elemente (egal welches gerade aktiv ist oder
  // ob gerade überblendet wird), nicht nur eines davon einzeln.
  visualizerAnalyser = audioCtx.createAnalyser();
  visualizerAnalyser.fftSize = 128;
  visualizerAnalyser.smoothingTimeConstant = 0.8;

  // Eigener, feiner Analyser fuer Beat-Leuchten und -Spitzen: 1024er FFT
  // (~43 Hz pro Band, also echter Bass in den untersten Baendern) und
  // KEINE Glaettung - der Visualizer-Analyser oben buegelte Schlaege weg,
  // deshalb sprang das Leuchten vorher fast nie an. Haengt nur lauschend
  // am masterGain, nicht im Signalweg.
  beatAnalyser = audioCtx.createAnalyser();
  beatAnalyser.fftSize = 1024;
  beatAnalyser.smoothingTimeConstant = 0;
  masterGain.connect(beatAnalyser);

  // Eigene Lautstärke als ALLERLETZTES Glied - siehe "Lautstärke" bei
  // applyVolume(). Hinter dem Analyser, damit Visualizer und
  // Stille-Erkennung den Pegel unabhängig von der Lautstärke sehen.
  userVolumeGain = audioCtx.createGain();
  userVolumeGain.gain.value = volumeToGain(volumePos);

  // DJ-Kanalzug pro Deck (Bass-Regler, Hochpass, Echo-Send) zwischen
  // ReplayGain und Crossfade-Gain. In Ruhestellung klanglich neutral; nur
  // die DJ-Uebergaenge (dj-mix.js) fahren ihn. Das Echo haengt HINTER
  // dem Hochpass, aber VOR dem Deck-Gain, damit die Echo-Fahne nach dem
  // Ausblenden des Decks weiterklingt.
  deckA = makeDjDeck();
  deckB = makeDjDeck();
  sourceA.connect(rgA).connect(deckA.input);
  deckA.output.connect(gainA).connect(eqInput);
  deckA.echoOut.connect(eqInput);
  sourceB.connect(rgB).connect(deckB.input);
  deckB.output.connect(gainB).connect(eqInput);
  deckB.echoOut.connect(eqInput);
  // Effekt-Einschub (features.js: Karaoke, Tonhoehe, Hall) zwischen EQ und
  // Normalisierung. Ohne Effekte ist fxInput direkt mit fxOutput verbunden.
  fxInput = audioCtx.createGain();
  fxOutput = audioCtx.createGain();
  eqOutput.connect(fxInput);
  fxInput.connect(fxOutput);
  fxOutput.connect(normalizerCompressor).connect(eqLimiter).connect(masterGain);
  masterGain.connect(visualizerAnalyser).connect(userVolumeGain).connect(audioCtx.destination);
  rebuildEqChain();
  // Klang-Effekte (features.js) einhaengen, sobald der Graph steht
  setTimeout(() => { if (window.ResonFx) window.ResonFx.graphReady(); }, 0);
  audioGraphReady = true;
  // Ab jetzt gilt der End-Gain: Elemente auf 1, sonst wäre doppelt gedämpft.
  pushVolumeGain();
}

/* Hängt die Filterkette zwischen eqInput und eqOutput ein - oder, wenn der
   Equalizer aus ist, verbindet beide direkt und gibt die Filter frei.
   Wird bei jedem Ein-/Ausschalten aufgerufen. */
function rebuildEqChain() {
  if (!audioCtx || !eqInput || !eqOutput) return;
  eqInput.disconnect();
  eqFilters.forEach((f) => f.disconnect());
  if (eqPreampNode) eqPreampNode.disconnect();
  eqFilters = [];
  eqPreampNode = null;

  if (!eqSettings.enabled) {
    eqInput.connect(eqOutput); // echtes Überbrücken
    return;
  }

  eqPreampNode = audioCtx.createGain();
  eqPreampNode.gain.value = dbToGain(eqSettings.preamp);
  eqFilters = EQ_BAND_DEFS.map((def, i) => {
    const filter = audioCtx.createBiquadFilter();
    filter.type = def.type;
    filter.frequency.value = def.hz;
    // Kuhschwanz-Filter ignorieren Q (Web Audio rechnet dort fest mit
    // Steilheit 1) - setzen schadet nicht, wirkt aber nur bei "peaking".
    filter.Q.value = EQ_BAND_Q;
    filter.gain.value = eqSettings.gains[i];
    return filter;
  });

  let node = eqInput.connect(eqPreampNode);
  eqFilters.forEach((f) => {
    node = node.connect(f);
  });
  node.connect(eqOutput);
}

function dbToGain(db) {
  return Math.pow(10, db / 20);
}

/* Alle Werte weich nachziehen statt hart setzen: ein Sprung im
   Filter-Gain knackst hörbar, gerade wenn man einen Regler zieht oder
   einen Modus wechselt. ~30ms Zeitkonstante ist schnell genug, um sich
   unmittelbar anzufühlen, und langsam genug, um nicht zu klicken. */
const EQ_RAMP_SECONDS = 0.03;
function applyEqToGraph() {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  if (eqPreampNode) eqPreampNode.gain.setTargetAtTime(dbToGain(eqSettings.preamp), now, EQ_RAMP_SECONDS);
  eqFilters.forEach((filter, i) => {
    filter.gain.setTargetAtTime(eqSettings.gains[i], now, EQ_RAMP_SECONDS);
  });
}

/* ===== Equalizer =====
   Zehn Bänder auf der ISO-Oktavreihe (siehe EQ_BAND_DEFS weiter oben),
   ±12 dB in 0,5-dB-Schritten, dazu eine Vorverstärkung und ein
   Ein/Aus-Schalter, der die Filter wirklich aus dem Signalweg nimmt.

   "Flach" steht bewusst als Modus in derselben Reihe und nicht nur als
   Zurücksetzen-Knopf: es ist die Neutralstellung, die man genauso
   auswählt wie jede andere.

   Bewusst NICHT eingebaut: eine Automatik, die selbst am Klang dreht. Ein
   Equalizer, der sich hinter dem Rücken des Nutzers ändert, macht jede
   eigene Einstellung unerklärlich. */
const EQ_PRESETS = [
  { id: "flat", label: "Flach", gains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { id: "acoustic", label: "Akustik", gains: [4, 4, 3, 1, 1.5, 1.5, 3, 3.5, 3, 2] },
  { id: "bassboost", label: "Bass-Boost", gains: [7, 6, 5, 3, 1, 0, 0, 0, 0, 0] },
  { id: "basscut", label: "Bass-Absenkung", gains: [-7, -6, -5, -3, -1, 0, 0, 0, 0, 0] },
  { id: "classic", label: "Klassik", gains: [4, 3.5, 3, 2.5, -1.5, -1.5, 0, 2, 3, 3.5] },
  { id: "dance", label: "Dance", gains: [6, 5, 3, 0, 2, 3, 4, 3.5, 2, 0] },
  { id: "electro", label: "Elektro", gains: [5, 4, 1, 0, -2, 2, 1, 1, 4, 5] },
  { id: "hiphop", label: "Hip-Hop", gains: [6, 5.5, 3, 1.5, -1, -1, 1.5, 2, 3, 3.5] },
  { id: "jazz", label: "Jazz", gains: [4, 3, 1.5, 2, -1.5, -1.5, 0, 1.5, 3, 4] },
  { id: "latin", label: "Latin", gains: [5, 4, 0, 0, -1.5, -1.5, -1.5, 0, 3.5, 5] },
  { id: "metal", label: "Metal", gains: [5, 4, 1.5, 3, -1, -1.5, 0, 2.5, 4, 3] },
  { id: "pop", label: "Pop", gains: [-1.5, -1, 0, 2, 4, 4, 2, 0, -1, -1.5] },
  { id: "rock", label: "Rock", gains: [5, 4, 3, 1.5, -0.5, -1, 0.5, 3, 4, 4.5] },
  { id: "vocal", label: "Stimme", gains: [-3, -3, -1.5, 1.5, 4, 5, 4.5, 3, 1, 0] },
  // Leise hören: Bass runter (dröhnt nachts durch die Wand), Mitten hoch,
  // damit Stimmen trotz geringer Lautstärke verständlich bleiben.
  { id: "night", label: "Nachtmodus", gains: [-6, -5, -3, 0, 2, 3, 3, 1.5, 0, -1] },
];

/* Eigene Modi des Nutzers. Gleiche Form wie oben, plus `custom: true` als
   Unterscheidungsmerkmal - nur die dürfen umbenannt und gelöscht werden. */
const EQ_USER_PRESETS_KEY = "eqUserPresets";
function loadEqUserPresets() {
  try {
    const raw = JSON.parse(localStorage.getItem(EQ_USER_PRESETS_KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((p) => p && typeof p.id === "string" && typeof p.name === "string" && Array.isArray(p.gains))
      .map((p) => ({
        id: p.id,
        label: p.name,
        custom: true,
        preamp: Number.isFinite(p.preamp) ? Math.max(EQ_PREAMP_MIN, Math.min(EQ_PREAMP_MAX, p.preamp)) : 0,
        gains: EQ_BAND_DEFS.map((_, i) => clampEqGain(p.gains[i])),
      }));
  } catch (_) {
    return [];
  }
}
let eqUserPresets = loadEqUserPresets();
function saveEqUserPresets() {
  localStorage.setItem(
    EQ_USER_PRESETS_KEY,
    JSON.stringify(eqUserPresets.map((p) => ({ id: p.id, name: p.label, gains: p.gains, preamp: p.preamp })))
  );
}

const eqModal = document.getElementById("eqModal");
const eqPresetRow = document.getElementById("eqPresetRow");
const eqSlidersRow = document.getElementById("eqSliders");
const eqCurveCanvas = document.getElementById("eqCurve");
const eqCurveCtx = eqCurveCanvas.getContext("2d");
const eqPowerBtn = document.getElementById("eqPowerBtn");
const eqPowerLabel = document.getElementById("eqPowerLabel");
const eqPreampWrap = document.getElementById("eqPreampWrap");
const eqPreampTrack = eqPreampWrap.querySelector(".eq-preamp-track");
const eqPreampFill = document.getElementById("eqPreampFill");
const eqPreampHandle = document.getElementById("eqPreampHandle");
const eqPreampValue = document.getElementById("eqPreampValue");
const eqPresetActions = document.getElementById("eqPresetActions");
const eqSaveRow = document.getElementById("eqSaveRow");
const eqPresetNameInput = document.getElementById("eqPresetNameInput");
const eqToggleBtn = document.getElementById("eqToggleBtn");
const eqDockBtn = document.getElementById("eqDockBtn");

function saveEqSettings() {
  localStorage.setItem(EQ_STORAGE_KEY, JSON.stringify(eqSettings));
}

/* ===== Frequenzgang =====
   Die Kurve wird gerechnet, nicht am Graphen gemessen: getFrequencyResponse()
   gibt es nur an echten Filterknoten, und die existieren weder vor der
   ersten Wiedergabe (der AudioContext darf ohne Nutzergeste nicht starten)
   noch im überbrückten Zustand. Die Formeln sind dieselben, aus denen Web
   Audio seine Biquads baut (Audio-EQ-Cookbook), das Bild stimmt also mit
   dem überein, was man hört. Kuhschwanz-Filter rechnet Web Audio fest mit
   Steilheit S = 1, deshalb taucht Q dort nicht auf. */
/* Die Koeffizienten haengen NUR vom Band ab (Typ, Frequenz, Q, Verstaerkung),
   nicht von der Stelle, an der man den Frequenzgang abliest. Frueher wurden
   sie fuer jeden der 160 Kurvenpunkte neu gerechnet - also 160-mal dieselbe
   Wurzel- und Winkelrechnerei pro Band, 1600-mal pro Bild waehrend man an
   einem Regler zieht. Jetzt einmal pro Band, dann nur noch auswerten. */
function biquadCoefficients(type, f0, q, gainDb, fs) {
  if (gainDb === 0) return null; // neutrales Band: exakt 0 dB, nichts zu rechnen
  const A = Math.pow(10, gainDb / 40);
  const w0 = (2 * Math.PI * f0) / fs;
  const cosW0 = Math.cos(w0);
  const sinW0 = Math.sin(w0);
  let b0, b1, b2, a0, a1, a2;
  if (type === "peaking") {
    const alpha = sinW0 / (2 * q);
    b0 = 1 + alpha * A;
    b1 = -2 * cosW0;
    b2 = 1 - alpha * A;
    a0 = 1 + alpha / A;
    a1 = -2 * cosW0;
    a2 = 1 - alpha / A;
  } else {
    // S = 1  =>  2*sqrt(A)*alpha vereinfacht sich zu sin(w0)*sqrt(2A)
    const twoSqrtAAlpha = sinW0 * Math.sqrt(2 * A);
    if (type === "lowshelf") {
      b0 = A * (A + 1 - (A - 1) * cosW0 + twoSqrtAAlpha);
      b1 = 2 * A * (A - 1 - (A + 1) * cosW0);
      b2 = A * (A + 1 - (A - 1) * cosW0 - twoSqrtAAlpha);
      a0 = A + 1 + (A - 1) * cosW0 + twoSqrtAAlpha;
      a1 = -2 * (A - 1 + (A + 1) * cosW0);
      a2 = A + 1 + (A - 1) * cosW0 - twoSqrtAAlpha;
    } else {
      b0 = A * (A + 1 + (A - 1) * cosW0 + twoSqrtAAlpha);
      b1 = -2 * A * (A - 1 + (A + 1) * cosW0);
      b2 = A * (A + 1 + (A - 1) * cosW0 - twoSqrtAAlpha);
      a0 = A + 1 - (A - 1) * cosW0 + twoSqrtAAlpha;
      a1 = 2 * (A - 1 - (A + 1) * cosW0);
      a2 = A + 1 - (A - 1) * cosW0 - twoSqrtAAlpha;
    }
  }
  return { b0, b1, b2, a0, a1, a2 };
}

/* |H(e^jw)| eines Biquads an der Stelle f, in dB. */
function biquadMagnitudeDbAt(c, f, fs) {
  const w = (2 * Math.PI * f) / fs;
  const cosW = Math.cos(w);
  const sinW = Math.sin(w);
  // cos(2w)/sin(2w) aus cos(w)/sin(w) statt zwei weiterer Winkelfunktionen
  const cos2W = 2 * cosW * cosW - 1;
  const sin2W = 2 * sinW * cosW;
  const numRe = c.b0 + c.b1 * cosW + c.b2 * cos2W;
  const numIm = -(c.b1 * sinW + c.b2 * sin2W);
  const denRe = c.a0 + c.a1 * cosW + c.a2 * cos2W;
  const denIm = -(c.a1 * sinW + c.a2 * sin2W);
  const den = Math.hypot(denRe, denIm);
  if (den === 0) return 0;
  return 20 * Math.log10(Math.hypot(numRe, numIm) / den);
}

/* Beträge in dB an einer Stelle, gegeben die schon berechneten
   Koeffizienten aller Bänder. Hintereinandergeschaltete Filter
   multiplizieren ihre Beträge - in dB heisst das schlicht addieren. */
function eqMagnitudeDbFrom(coeffs, f, fs) {
  let db = eqSettings.preamp;
  for (let i = 0; i < coeffs.length; i++) {
    if (coeffs[i]) db += biquadMagnitudeDbAt(coeffs[i], f, fs);
  }
  return db;
}

/* Bequemer Einzelaufruf (Tests, Einzelabfragen) - die Kurve selbst nutzt
   den Weg oben und rechnet die Koeffizienten nur einmal pro Band. */
function eqMagnitudeDbAt(f) {
  const fs = audioCtx ? audioCtx.sampleRate : 48000;
  return eqMagnitudeDbFrom(currentEqCoefficients(fs), f, fs);
}

function currentEqCoefficients(fs) {
  return EQ_BAND_DEFS.map((def, i) => biquadCoefficients(def.type, def.hz, EQ_BAND_Q, eqSettings.gains[i], fs));
}

const EQ_CURVE_MIN_HZ = 20;
const EQ_CURVE_MAX_HZ = 20000;
const EQ_CURVE_RANGE_DB = 15; // etwas mehr als ±12, damit Spitzen nicht anstossen

/* Farben einmal lesen und merken - beim Ziehen an einem Regler wird die
   Kurve pro Bild neu gezeichnet, getComputedStyle erzwingt aber jedes Mal
   eine Stilberechnung. Der Beobachter weiter oben (Wellenform) verwirft
   auch diesen Speicher beim Themenwechsel. */
let eqCurveColors = null;
function eqCurvePalette() {
  if (eqCurveColors) return eqCurveColors;
  const style = getComputedStyle(document.documentElement);
  eqCurveColors = {
    grid: style.getPropertyValue("--sp-border").trim() || "rgba(255,255,255,0.2)",
    accent: style.getPropertyValue("--sp-green").trim() || "#1db954",
    muted: style.getPropertyValue("--sp-muted").trim() || "#a0a0a0",
  };
  return eqCurveColors;
}

function drawEqCurve() {
  const rect = eqCurveCanvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return; // Modal noch zu
  const dpr = window.devicePixelRatio || 1;
  const w = Math.round(rect.width * dpr);
  const h = Math.round(rect.height * dpr);
  if (eqCurveCanvas.width !== w || eqCurveCanvas.height !== h) {
    eqCurveCanvas.width = w;
    eqCurveCanvas.height = h;
  }
  const ctx = eqCurveCtx;
  ctx.clearRect(0, 0, w, h);

  const { grid: gridColor, accent, muted } = eqCurvePalette();

  const logMin = Math.log10(EQ_CURVE_MIN_HZ);
  const logMax = Math.log10(EQ_CURVE_MAX_HZ);
  const xOf = (f) => ((Math.log10(f) - logMin) / (logMax - logMin)) * w;
  const yOf = (db) => h / 2 - (db / EQ_CURVE_RANGE_DB) * (h / 2);

  ctx.lineWidth = dpr;
  ctx.strokeStyle = gridColor;
  [-12, -6, 6, 12].forEach((db) => {
    ctx.beginPath();
    ctx.moveTo(0, yOf(db));
    ctx.lineTo(w, yOf(db));
    ctx.stroke();
  });
  EQ_BAND_DEFS.forEach((def) => {
    ctx.beginPath();
    ctx.moveTo(xOf(def.hz), 0);
    ctx.lineTo(xOf(def.hz), h);
    ctx.stroke();
  });
  ctx.strokeStyle = muted;
  ctx.beginPath();
  ctx.moveTo(0, yOf(0));
  ctx.lineTo(w, yOf(0));
  ctx.stroke();

  // Im überbrückten Zustand die tatsächliche Wirkung zeigen: eine gerade
  // Linie auf 0 dB. Sonst behauptete das Bild eine Klangformung, die
  // gerade gar nicht im Signalweg hängt.
  ctx.lineWidth = 2 * dpr;
  ctx.strokeStyle = eqSettings.enabled ? accent : muted;
  ctx.beginPath();
  const steps = 160;
  // Koeffizienten EINMAL pro Band, nicht pro Kurvenpunkt.
  const fs = audioCtx ? audioCtx.sampleRate : 48000;
  const coeffs = eqSettings.enabled ? currentEqCoefficients(fs) : null;
  for (let i = 0; i <= steps; i++) {
    const f = Math.pow(10, logMin + ((logMax - logMin) * i) / steps);
    const db = coeffs ? eqMagnitudeDbFrom(coeffs, f, fs) : 0;
    const y = Math.max(0, Math.min(h, yOf(db)));
    if (i === 0) ctx.moveTo(0, y);
    else ctx.lineTo(xOf(f), y);
  }
  ctx.stroke();
}

/* Welcher Modus entspricht der aktuellen Einstellung? Leerer Name, sobald
   von Hand nachgeregelt wurde - dann ist "Benutzerdefiniert" markiert. */
function activeEqPresetId() {
  const hit = EQ_PRESETS.concat(eqUserPresets).find(
    (p) =>
      (p.preamp || 0) === eqSettings.preamp &&
      p.gains.every((g, i) => Math.abs(g - eqSettings.gains[i]) < 0.001)
  );
  return hit ? hit.id : "";
}

/* ===== Regler-Reihe =====
   Bahnmasse gemessen halten statt bei jeder Bewegung neu abzufragen -
   gleiche Begründung wie bei den Reglern in der Player-Leiste. */
const eqFaderEls = []; // pro Band { fader, fill, knob, value }
let eqFaderHeight = 0;
let eqPreampTrackWidth = 0;
function measureEqTracks() {
  eqFaderHeight = eqFaderEls.length ? eqFaderEls[0].fader.clientHeight : 0;
  eqPreampTrackWidth = eqPreampTrack.clientWidth;
}

function renderEqBand(i) {
  const el = eqFaderEls[i];
  if (!el) return;
  const val = eqSettings.gains[i];
  const pct = (val + EQ_GAIN_LIMIT) / (2 * EQ_GAIN_LIMIT); // 0 = ganz unten, 1 = ganz oben
  el.knob.style.transform = `translate(-50%, 50%) translateY(${-pct * eqFaderHeight}px)`;
  // Füllung wächst aus der Mitte (0 dB) nach oben oder unten. Zwei halbe
  // Bahnen statt einer ganzen, weil scaleY um die Mitte sonst in BEIDE
  // Richtungen wachsen würde.
  const frac = Math.abs(val) / EQ_GAIN_LIMIT;
  if (val >= 0) {
    el.fill.style.top = "0";
    el.fill.style.bottom = "50%";
    el.fill.style.transformOrigin = "center bottom";
  } else {
    el.fill.style.top = "50%";
    el.fill.style.bottom = "0";
    el.fill.style.transformOrigin = "center top";
  }
  el.fill.style.transform = `scaleY(${frac})`;
  el.value.textContent = `${val > 0 ? "+" : ""}${val.toFixed(1)}`;
  el.fader.setAttribute("aria-valuenow", String(val));
  el.fader.setAttribute("aria-valuetext", `${val > 0 ? "+" : ""}${val.toFixed(1)} dB`);
}

function setEqBandGain(i, val, opts) {
  const clamped = clampEqGain(val);
  if (clamped === eqSettings.gains[i]) {
    if (opts && opts.force) renderEqBand(i);
    return;
  }
  eqSettings.gains[i] = clamped;
  if (eqFilters[i] && audioCtx) {
    eqFilters[i].gain.setTargetAtTime(clamped, audioCtx.currentTime, EQ_RAMP_SECONDS);
  }
  saveEqSettings();
  renderEqBand(i);
  drawEqCurve();
  renderEqPresetRow();
  updateEqTriggerState();
}

const pctToDb = (pct) => pct * 2 * EQ_GAIN_LIMIT - EQ_GAIN_LIMIT;

function buildEqSliders() {
  EQ_BAND_DEFS.forEach((def, i) => {
    const band = document.createElement("div");
    band.className = "eq-band";

    const fader = document.createElement("div");
    fader.className = "eq-fader";
    fader.tabIndex = 0;
    fader.setAttribute("role", "slider");
    fader.setAttribute("aria-valuemin", String(-EQ_GAIN_LIMIT));
    fader.setAttribute("aria-valuemax", String(EQ_GAIN_LIMIT));
    fader.setAttribute("aria-label", `${def.hz} Hz`);

    const track = document.createElement("div");
    track.className = "eq-fader-track";
    const fill = document.createElement("div");
    fill.className = "eq-fader-fill";
    const knob = document.createElement("div");
    knob.className = "eq-fader-knob";
    track.append(fill, knob);
    fader.appendChild(track);

    const value = document.createElement("span");
    value.className = "eq-band-value";
    const label = document.createElement("span");
    label.className = "eq-band-label";
    label.textContent = def.label;

    band.append(fader, value, label);
    eqSlidersRow.appendChild(band);
    eqFaderEls[i] = { fader, fill, knob, value };

    let gainBeforeDrag = 0;
    attachDragSlider({
      wrap: fader,
      track: fader,
      axis: "y",
      onStart: () => {
        measureEqTracks();
        gainBeforeDrag = eqSettings.gains[i];
      },
      onPreview: (pct) => setEqBandGain(i, pctToDb(pct)),
      onCommit: (pct) => {
        // pct === null heisst abgebrochen. Der häufigste Fall dafür ist auf
        // dem Handy KEIN Systemereignis, sondern ein waagerechtes Wischen
        // zum Scrollen der Bandreihe, das auf einem Regler beginnt: der
        // Browser übernimmt die Geste und schickt pointercancel. Ohne das
        // Zurücksetzen bliebe das Band auf dem Wert stehen, den der Finger
        // beim Aufsetzen zufällig getroffen hat.
        if (pct !== null) setEqBandGain(i, pctToDb(pct));
        else setEqBandGain(i, gainBeforeDrag, { force: true });
      },
      // Doppeltipp stellt genau dieses Band wieder auf neutral - exakt
      // 0,0 dB per Hand zu treffen ist auf einem Handy praktisch unmöglich.
      onDoubleTap: () => setEqBandGain(i, 0, { force: true }),
    });

    fader.addEventListener("keydown", (e) => {
      const step = e.shiftKey ? 1 : EQ_GAIN_STEP;
      if (e.key === "ArrowUp" || e.key === "ArrowRight") setEqBandGain(i, eqSettings.gains[i] + step);
      else if (e.key === "ArrowDown" || e.key === "ArrowLeft") setEqBandGain(i, eqSettings.gains[i] - step);
      else if (e.key === "Home") setEqBandGain(i, 0, { force: true });
      else return;
      e.preventDefault();
    });
  });
}

/* ===== Vorverstärkung =====
   Wer mehrere Bänder anhebt, macht damit alles lauter und riskiert, dass
   der Begrenzer dauernd arbeitet. Mit der Vorverstärkung nimmt man das
   pauschal wieder zurück, ohne die Form der Kurve zu verändern. */
function renderEqPreamp() {
  const pct = (eqSettings.preamp - EQ_PREAMP_MIN) / (EQ_PREAMP_MAX - EQ_PREAMP_MIN);
  eqPreampFill.style.transform = `scaleX(${pct})`;
  eqPreampHandle.style.transform = `translate(-50%, -50%) translateX(${pct * eqPreampTrackWidth}px)`;
  eqPreampValue.textContent = `${eqSettings.preamp > 0 ? "+" : ""}${eqSettings.preamp.toFixed(1)} dB`;
}

function setEqPreamp(db) {
  const clamped = Math.max(
    EQ_PREAMP_MIN,
    Math.min(EQ_PREAMP_MAX, Math.round(db / EQ_GAIN_STEP) * EQ_GAIN_STEP)
  );
  if (clamped === eqSettings.preamp) return;
  eqSettings.preamp = clamped;
  if (eqPreampNode && audioCtx) {
    eqPreampNode.gain.setTargetAtTime(dbToGain(clamped), audioCtx.currentTime, EQ_RAMP_SECONDS);
  }
  saveEqSettings();
  renderEqPreamp();
  drawEqCurve();
  renderEqPresetRow();
  updateEqTriggerState();
}

const pctToPreampDb = (pct) => EQ_PREAMP_MIN + pct * (EQ_PREAMP_MAX - EQ_PREAMP_MIN);

let preampBeforeDrag = 0;
attachDragSlider({
  wrap: eqPreampWrap,
  track: eqPreampTrack,
  onStart: () => {
    measureEqTracks();
    preampBeforeDrag = eqSettings.preamp;
  },
  onPreview: (pct) => setEqPreamp(pctToPreampDb(pct)),
  onCommit: (pct) => {
    if (pct !== null) setEqPreamp(pctToPreampDb(pct));
    else setEqPreamp(preampBeforeDrag); // abgebrochene Geste ändert nichts
  },
  onDoubleTap: () => setEqPreamp(0),
});

/* ===== Modus-Reihe ===== */
/* Beim Moduswechsel bewusst langsamer als beim Ziehen an einem Regler:
   zehn Bänder springen sonst gleichzeitig, was als harter Klangbruch
   auffällt. Eine Zeitkonstante von 0,08s ist nach rund 250ms am Ziel -
   dieselbe Dauer, in der auch die Regler sichtbar hinüberfahren. */
const EQ_PRESET_RAMP_SECONDS = 0.08;
const EQ_PRESET_ANIM_MS = 260;
let eqPresetAnimTimer = null;

function applyEqPreset(preset) {
  eqSettings.gains = preset.gains.slice();
  eqSettings.preamp = preset.preamp || 0;
  saveEqSettings();
  if (audioCtx) {
    const now = audioCtx.currentTime;
    if (eqPreampNode) eqPreampNode.gain.setTargetAtTime(dbToGain(eqSettings.preamp), now, EQ_PRESET_RAMP_SECONDS);
    eqFilters.forEach((filter, i) => {
      filter.gain.setTargetAtTime(eqSettings.gains[i], now, EQ_PRESET_RAMP_SECONDS);
    });
  }
  eqSlidersRow.classList.add("eq-animating");
  eqPreampWrap.classList.add("eq-animating");
  clearTimeout(eqPresetAnimTimer);
  eqPresetAnimTimer = setTimeout(() => {
    eqSlidersRow.classList.remove("eq-animating");
    eqPreampWrap.classList.remove("eq-animating");
  }, EQ_PRESET_ANIM_MS);
  renderEqAll();
}

function renderEqPresetRow() {
  const activeId = activeEqPresetId();
  eqPresetRow.querySelectorAll(".eq-preset-btn").forEach((btn) => {
    const on = btn.dataset.preset === activeId;
    btn.classList.toggle("active", on);
    btn.setAttribute("aria-pressed", String(on));
  });
  // Umbenennen/Löschen nur bei einem selbst gespeicherten Modus anbieten.
  eqPresetActions.classList.toggle("hidden", !eqUserPresets.some((p) => p.id === activeId));
}

function buildEqPresetRow() {
  eqPresetRow.textContent = "";

  // "Benutzerdefiniert" ist kein anwählbarer Modus, sondern die Anzeige
  // dafür, dass die aktuelle Einstellung zu keinem gespeicherten passt -
  // deshalb ohne Klickwirkung, aber in derselben Reihe, damit sichtbar
  // ist, WO man gerade steht.
  const customChip = document.createElement("span");
  customChip.className = "eq-preset-btn eq-preset-custom";
  customChip.dataset.preset = "";
  customChip.dataset.i18n = "Benutzerdefiniert";
  customChip.textContent = t("Benutzerdefiniert");
  eqPresetRow.appendChild(customChip);

  EQ_PRESETS.concat(eqUserPresets).forEach((preset) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "eq-preset-btn";
    if (preset.custom) btn.classList.add("eq-preset-own");
    btn.dataset.preset = preset.id;
    if (!preset.custom) {
      // data-i18n zusätzlich zum sofortigen t(): die Knöpfe entstehen erst
      // nach dem ersten applyStaticI18n(), ohne das Attribut bliebe ihre
      // Beschriftung beim späteren Sprachwechsel stehen. Eigene Modi
      // tragen einen selbst gewählten Namen und werden nie übersetzt.
      btn.dataset.i18n = preset.label;
    }
    btn.textContent = preset.custom ? preset.label : t(preset.label);
    btn.addEventListener("click", () => applyEqPreset(preset));
    eqPresetRow.appendChild(btn);
  });
}

/* ===== Ein/Aus ===== */
function setEqEnabled(enabled) {
  if (eqSettings.enabled === enabled) return;
  eqSettings.enabled = enabled;
  saveEqSettings();
  if (audioCtx && eqOutput) {
    // Kurz absenken, umstecken, wieder aufblenden: das Umhängen der Kette
    // ist ein Sprung im Signal und würde sonst knacksen.
    eqOutput.gain.setTargetAtTime(0, audioCtx.currentTime, 0.008);
    setTimeout(() => {
      rebuildEqChain();
      if (audioCtx && eqOutput) eqOutput.gain.setTargetAtTime(1, audioCtx.currentTime, 0.008);
    }, 40);
  }
  renderEqAll();
}

function renderEqPower() {
  eqPowerBtn.classList.toggle("on", eqSettings.enabled);
  eqPowerBtn.setAttribute("aria-pressed", String(eqSettings.enabled));
  const key = eqSettings.enabled ? "Equalizer an" : "Equalizer aus";
  eqPowerLabel.dataset.i18n = key;
  eqPowerLabel.textContent = t(key);
  // Regler UND Vorverstärkung stillegen, solange überbrückt wird: ein
  // Regler, der sich bewegen lässt, ohne dass sich etwas ändert, ist
  // schlimmer als einer, der sichtbar gesperrt ist.
  eqSlidersRow.classList.toggle("eq-bypassed", !eqSettings.enabled);
  eqPreampWrap.classList.toggle("eq-bypassed", !eqSettings.enabled);
}

/* Auslöser leuchten, solange der Klang nicht neutral ist - sonst merkt man
   einen vergessenen Bass-Boost nie. Im überbrückten Zustand nie. */
function updateEqTriggerState() {
  const shaped =
    eqSettings.enabled && (eqSettings.preamp !== 0 || eqSettings.gains.some((g) => g !== 0));
  eqToggleBtn.classList.toggle("active", shaped);
  eqDockBtn.classList.toggle("active", shaped);
}

function renderEqAll() {
  measureEqTracks();
  EQ_BAND_DEFS.forEach((_, i) => renderEqBand(i));
  renderEqPreamp();
  renderEqPresetRow();
  renderEqPower();
  updateEqTriggerState();
  drawEqCurve();
}

/* ===== Eigene Modi speichern / umbenennen / löschen ===== */
let eqSaveMode = null; // "new" | "rename"

function openEqSaveRow(mode) {
  eqSaveMode = mode;
  eqSaveRow.classList.remove("hidden");
  const current = eqUserPresets.find((p) => p.id === activeEqPresetId());
  eqPresetNameInput.value = mode === "rename" && current ? current.label : "";
  eqPresetNameInput.focus();
}
function closeEqSaveRow() {
  eqSaveMode = null;
  eqSaveRow.classList.add("hidden");
}
function confirmEqSave() {
  const name = eqPresetNameInput.value.trim().slice(0, 24);
  if (!name) {
    showToast(t("Bitte einen Namen eingeben."));
    return;
  }
  if (eqSaveMode === "rename") {
    const current = eqUserPresets.find((p) => p.id === activeEqPresetId());
    if (current) current.label = name;
  } else {
    eqUserPresets.push({
      id: `own-${Date.now()}`,
      label: name,
      custom: true,
      preamp: eqSettings.preamp,
      gains: eqSettings.gains.slice(),
    });
  }
  saveEqUserPresets();
  buildEqPresetRow();
  renderEqPresetRow();
  closeEqSaveRow();
  showToast(t("Modus gespeichert."));
}
function deleteActiveEqPreset() {
  const idx = eqUserPresets.findIndex((p) => p.id === activeEqPresetId());
  if (idx < 0) return;
  const removed = eqUserPresets.splice(idx, 1)[0];
  saveEqUserPresets();
  buildEqPresetRow();
  renderEqPresetRow();
  showToast(t("„{name}“ gelöscht.", { name: removed.label }));
}

/* ===== Modal ===== */
function openEqModal() {
  eqModal.classList.remove("hidden");
  // Hintergrund festhalten: ohne das scrollt auf dem Handy beim Ziehen an
  // einem Regler die Seite DAHINTER weiter und der Overlay federt beim
  // Loslassen zurück.
  document.body.classList.add("modal-scroll-lock");
  // Erst jetzt haben Regler und Kurve überhaupt eine Grösse (vorher stand
  // das ganze Modal auf display:none, alle Masse waren 0).
  renderEqAll();
}
function closeEqModal() {
  eqModal.classList.add("hidden");
  document.body.classList.remove("modal-scroll-lock");
  closeEqSaveRow();
  // Nicht die Markierung mit zurücksetzen: die zeigt weiterhin an, ob der
  // Klang gerade verbogen ist (siehe updateEqTriggerState).
  updateEqTriggerState();
}

eqToggleBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  openEqModal();
});
eqDockBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  openEqModal();
});
eqPowerBtn.addEventListener("click", () => setEqEnabled(!eqSettings.enabled));
document.getElementById("eqModalClose").addEventListener("click", closeEqModal);
document.getElementById("eqDoneBtn").addEventListener("click", closeEqModal);
document.getElementById("eqResetBtn").addEventListener("click", () => {
  applyEqPreset(EQ_PRESETS[0]); // "Flach"
});
document.getElementById("eqSavePresetBtn").addEventListener("click", () => openEqSaveRow("new"));
document.getElementById("eqRenamePresetBtn").addEventListener("click", () => openEqSaveRow("rename"));
document.getElementById("eqDeletePresetBtn").addEventListener("click", deleteActiveEqPreset);
document.getElementById("eqSaveConfirmBtn").addEventListener("click", confirmEqSave);
document.getElementById("eqSaveCancelBtn").addEventListener("click", closeEqSaveRow);
eqPresetNameInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") confirmEqSave();
  else if (e.key === "Escape") {
    e.preventDefault(); // nur die Namenszeile schliessen, nicht den ganzen Equalizer
    closeEqSaveRow();
  }
});
eqModal.addEventListener("click", (e) => {
  if (e.target === eqModal) closeEqModal();
});
window.addEventListener("resize", () => {
  if (!eqModal.classList.contains("hidden")) renderEqAll();
});

buildEqPresetRow();
buildEqSliders();
// Gespeicherte Einstellung sofort auf die Auslöser durchschlagen lassen
// (der Graph zieht sie sich beim ersten Abspielen selbst aus eqSettings).
updateEqTriggerState();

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

  visualizerRafId = visualizerOverlay.classList.contains("hidden")
    ? null
    : requestAnimationFrame(drawVisualizerFrame);
}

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
  if (visualizerRafId === null) visualizerRafId = requestAnimationFrame(drawVisualizerFrame);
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
    cancelAnimationFrame(visualizerRafId);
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

/* ===== Fully configurable hotkeys =====
   Every action below gets its own combo, freely reassignable in the
   Settings modal and persisted to localStorage - no action is hardcoded
   to a fixed key anymore. Combos are plain {ctrl,alt,shift,key} objects;
   `key` is always e.key.toLowerCase() (" " for Space, "arrowright" etc.)
   so comparisons in the single keydown listener stay a straight equality
   check. True system-wide hotkeys (works even minimized) come from
   desktop.py's separate OS-level keyboard hook, which relays here as
   "remote_command" SSE events - those call the same action functions
   directly and are unaffected by whatever combo is configured here. */
const HOTKEYS_STORAGE_KEY = "hotkeyBindings";
const HOTKEY_ACTIONS = [
  { id: "next", label: "Nächster Song", default: { ctrl: true, alt: true, shift: false, key: "arrowright" }, fn: () => nextTrack() },
  { id: "prev", label: "Vorheriger Song", default: { ctrl: true, alt: true, shift: false, key: "arrowleft" }, fn: () => prevTrack() },
  { id: "playpause", label: "Wiedergabe / Pause", default: { ctrl: true, alt: true, shift: false, key: " " }, fn: () => togglePlayPause() },
  { id: "like", label: "Song merken", default: { ctrl: true, alt: true, shift: false, key: "l" }, fn: () => toggleLike() },
  { id: "glow", label: "Dynamic Glow an/aus", default: { ctrl: true, alt: true, shift: false, key: "g" }, fn: () => toggleGlow() },
  { id: "volup", label: "Lauter", default: { ctrl: true, alt: true, shift: false, key: "arrowup" }, fn: () => nudgeVolume(0.05) },
  { id: "voldown", label: "Leiser", default: { ctrl: true, alt: true, shift: false, key: "arrowdown" }, fn: () => nudgeVolume(-0.05) },
  { id: "mute", label: "Stumm / Ton an", default: { ctrl: true, alt: true, shift: false, key: "m" }, fn: () => toggleMute() },
  { id: "shortcuts", label: "Tastenkürzel-Übersicht", default: { ctrl: false, alt: false, shift: false, key: "?" }, fn: () => openShortcutsCheatsheet() },
];

let hotkeyBindings = {};
function loadHotkeyBindings() {
  let stored = {};
  try {
    stored = JSON.parse(localStorage.getItem(HOTKEYS_STORAGE_KEY) || "{}") || {};
  } catch (_) {
    stored = {};
  }
  hotkeyBindings = {};
  HOTKEY_ACTIONS.forEach((action) => {
    const combo = stored[action.id];
    hotkeyBindings[action.id] = combo && combo.key ? combo : { ...action.default };
  });
}
loadHotkeyBindings();

function saveHotkeyBindings() {
  localStorage.setItem(HOTKEYS_STORAGE_KEY, JSON.stringify(hotkeyBindings));
}

function formatHotkey(combo) {
  const parts = [];
  if (combo.ctrl) parts.push(t("Strg"));
  if (combo.alt) parts.push("Alt");
  if (combo.shift) parts.push(t("Umschalt"));
  let keyLabel = combo.key;
  if (keyLabel === " ") keyLabel = t("Leertaste");
  else if (keyLabel === "arrowright") keyLabel = "→";
  else if (keyLabel === "arrowleft") keyLabel = "←";
  else if (keyLabel === "arrowup") keyLabel = "↑";
  else if (keyLabel === "arrowdown") keyLabel = "↓";
  else keyLabel = keyLabel.toUpperCase();
  parts.push(keyLabel);
  return parts.join(" + ");
}

function hotkeysEqual(a, b) {
  return !!a.ctrl === !!b.ctrl && !!a.alt === !!b.alt && !!a.shift === !!b.shift && a.key === b.key;
}

function matchesHotkey(e, combo) {
  const key = e.key === " " ? " " : e.key.toLowerCase();
  // Zeichen wie "?" gibt es nur MIT Umschalt - das Zeichen selbst sagt
  // schon alles. Mit strenger Umschalt-Prüfung feuerte das voreingestellte
  // "?" (Tastenkürzel-Übersicht) auf keiner Tastatur je.
  const shiftOk = isShiftedSymbol(combo.key) || e.shiftKey === !!combo.shift;
  return e.ctrlKey === !!combo.ctrl && e.altKey === !!combo.alt && shiftOk && key === combo.key;
}
function isShiftedSymbol(key) {
  return typeof key === "string" && key.length === 1 && /[^\p{L}\p{N}\s]/u.test(key) && key !== "-" && key !== "+";
}

let recordingActionId = null;

function renderHotkeyList() {
  hotkeyList.innerHTML = "";
  HOTKEY_ACTIONS.forEach((action) => {
    const row = document.createElement("div");
    row.className = "hotkey-row hotkey-configurable";

    const label = document.createElement("span");
    label.textContent = t(action.label);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "hotkey-combo";
    btn.dataset.actionId = action.id;
    if (recordingActionId === action.id) {
      btn.textContent = t("Taste drücken … (Esc = abbrechen)");
      btn.classList.add("listening");
    } else {
      btn.textContent = formatHotkey(hotkeyBindings[action.id]);
    }
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      recordingActionId = action.id;
      renderHotkeyList();
    });

    row.append(label, btn);
    hotkeyList.appendChild(row);
  });
}

/* ===== Tastenkürzel-Übersicht (Cheatsheet) =====
   Rein lesende Anzeige aller HOTKEY_ACTIONS mit ihrer AKTUELLEN Belegung
   (nicht den Defaults) - da diese direkt aus hotkeyBindings/formatHotkey
   erzeugt wird, bleibt sie automatisch korrekt, egal was der Nutzer in den
   Einstellungen umbelegt hat. Die Trigger-Taste dafür selbst ("?") ist
   genau wie jede andere Aktion oben ganz normal über HOTKEY_ACTIONS/die
   Hotkeys-Einstellungen umbelegbar. */
function renderShortcutsCheatsheet() {
  shortcutsList.innerHTML = "";
  HOTKEY_ACTIONS.forEach((action) => {
    const row = document.createElement("div");
    row.className = "hotkey-row";
    const label = document.createElement("span");
    label.textContent = t(action.label);
    const combo = document.createElement("span");
    combo.className = "hotkey-combo";
    combo.textContent = formatHotkey(hotkeyBindings[action.id]);
    row.append(label, combo);
    shortcutsList.appendChild(row);
  });
  // Fest belegt (command-palette.js), nicht umstellbar.
  if (window.ResonCommandPalette) {
    const row = document.createElement("div");
    row.className = "hotkey-row";
    const label = document.createElement("span");
    label.textContent = t("Befehlssuche");
    const combo = document.createElement("span");
    combo.className = "hotkey-combo";
    combo.textContent = /Mac/.test(navigator.platform) ? "⌘ + K" : "Strg + K";
    row.append(label, combo);
    shortcutsList.appendChild(row);
  }
}
function openShortcutsCheatsheet() {
  renderShortcutsCheatsheet();
  shortcutsModal.classList.remove("hidden");
}
function closeShortcutsCheatsheet() {
  shortcutsModal.classList.add("hidden");
}
shortcutsModalClose.addEventListener("click", closeShortcutsCheatsheet);
shortcutsModal.addEventListener("click", (e) => {
  if (e.target === shortcutsModal) closeShortcutsCheatsheet();
});

/* Single capture point for hotkey recording, kept completely separate from
   the playback keydown listener below so a key pressed while recording
   never also triggers whatever action currently owns that combo. */
document.addEventListener("keydown", (e) => {
  if (!recordingActionId) return;
  e.preventDefault();
  e.stopPropagation();
  if (e.key === "Escape") {
    recordingActionId = null;
    renderHotkeyList();
    return;
  }
  if (["Control", "Alt", "Shift", "Meta"].includes(e.key)) return;
  const combo = {
    ctrl: e.ctrlKey,
    alt: e.altKey,
    shift: e.shiftKey,
    key: e.key === " " ? " " : e.key.toLowerCase(),
  };
  const clash = HOTKEY_ACTIONS.find(
    (a) => a.id !== recordingActionId && hotkeysEqual(hotkeyBindings[a.id], combo)
  );
  if (clash) {
    showToast(t('Kombination schon vergeben für „{label}"', { label: t(clash.label) }));
    recordingActionId = null;
    renderHotkeyList();
    return;
  }
  hotkeyBindings[recordingActionId] = combo;
  saveHotkeyBindings();
  recordingActionId = null;
  renderHotkeyList();
}, true);

function openSettingsModal() {
  recordingActionId = null;
  renderHotkeyList();
  settingsModal.classList.remove("hidden");
}
function closeSettingsModal() {
  recordingActionId = null;
  settingsModal.classList.add("hidden");
}
settingsToggleBtn.addEventListener("click", openSettingsModal);
settingsModalClose.addEventListener("click", closeSettingsModal);
settingsModal.addEventListener("click", (e) => {
  if (e.target === settingsModal) closeSettingsModal();
});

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

/* ===== Lyrics cache & prefetch =====
   get_lyrics_cached (Rust, via /api/lyrics in tauri-shim.js) reads a
   <file>.lyrics.json sidecar next to the actual track first - a song
   whose lyrics were ever looked up before opens with zero network
   requests, on any device, even after a reinstall (it's a real file next
   to the track, not browser storage). Prefetching the current + upcoming
   track's lyrics in the background as soon as playback starts (plus again
   once a track is 80% through, in case shuffle/queue changed what's
   actually next) means even a first-time view is usually already cached
   by the time someone taps the lyrics button. */
/* In-Memory-Cache vor dem Rust-Datei-Cache: der Datei-Cache macht das
   zweite Öffnen netzwerkfrei, aber immer noch einen IPC-Roundtrip + Datei-
   Lesen. Diese Map hält das fertige Ergebnis (als Promise, damit parallele
   Anfragen für denselben Song dedupliziert werden) direkt im JS-Heap -
   Mikro-Klick zeigt dann ohne jede messbare Verzögerung an. Gefüllt wird
   sie vom Playlist-weiten Prefetch unten, sobald eine Playlist geöffnet
   oder die Bibliothek geladen wird. */
const lyricsMemCache = new Map();
function lyricsCacheKey(playlist, file, title, artist) {
  return file ? `${playlist}\u0000${file}` : `${title}\u0000${artist}`;
}

async function fetchLyricsData(playlist, file, title, artist, duration, force = false) {
  const key = lyricsCacheKey(playlist, file, title, artist);
  // force=true (Retry-Button) ignoriert einen im-Memory gecachten
  // "nicht gefunden"-Treffer bewusst und fragt garantiert frisch an -
  // sonst wuerde dieselbe alte Antwort einfach nochmal zurueckgegeben.
  if (!force && lyricsMemCache.has(key)) return lyricsMemCache.get(key);
  const promise = (async () => {
    const params = new URLSearchParams({
      playlist: playlist || "",
      file: file || "",
      title: title || "",
      artist: artist || "",
    });
    if (duration && isFinite(duration) && duration > 0) params.set("duration", Math.round(duration));
    if (force) params.set("force", "1");
    const res = await fetch(`/api/lyrics?${params.toString()}`);
    return res.json();
  })();
  lyricsMemCache.set(key, promise);
  // Nur die letzten 150 behalten - der Rest liegt im Datei-Cache (Rust).
  if (lyricsMemCache.size > 150) lyricsMemCache.delete(lyricsMemCache.keys().next().value);
  try {
    const data = await promise;
    // Ein "nicht gefunden" NICHT behalten. Die Rust-Seite schreibt so ein
    // Ergebnis bewusst nicht auf die Platte, damit ein späterer Versuch
    // klappen darf (lrclib kurz nicht erreichbar, Titel noch ohne saubere
    // Schreibweise) - dieser Speicher hier hat genau das ausgehebelt und
    // den Song für die ganze Sitzung auf "kein Songtext" festgenagelt.
    // Ohne Zeitstempel ebenso nicht: das kann ein Ersatztext aus einem Moment
    // sein, in dem lrclib ueberlastet war - beim naechsten Oeffnen neu fragen
    // (Songs, die wirklich keine Zeiten haben, liefert dann der Datei-Cache).
    if (!data || !data.found || !data.synced) lyricsMemCache.delete(key);
    return data;
  } catch (err) {
    lyricsMemCache.delete(key); // Fehlschläge nicht einfrieren - nächster Versuch darf neu laden
    throw err;
  }
}

function prefetchLyrics(track) {
  if (!track || !track.title || !playingPlaylist) return;
  fetchLyricsData(playingPlaylist.name, track.file, track.title, track.artist, track.duration).catch(() => {});
}

/* Playlist-weiter Hintergrund-Prefetch: sobald eine Playlist geöffnet (oder
   die Bibliothek geladen) wird, werden ALLE Songtexte vorgeladen - erst in
   den Rust-Datei-Cache (einmalig übers Netz, danach nie wieder), dann in
   die Memory-Map oben. 2 Worker parallel, damit weder lrclib gehämmert
   noch der Main-Thread blockiert wird. Ein neuer Aufruf bricht den alten
   Durchlauf über das Token ab (Playlist-Wechsel). */
let playlistPrefetchToken = 0;
function prefetchPlaylistLyrics(pl) {
  if (!pl || !Array.isArray(pl.tracks) || !pl.tracks.length) return;
  const token = ++playlistPrefetchToken;
  const queue = pl.tracks.slice();
  const worker = async () => {
    while (queue.length && token === playlistPrefetchToken) {
      const t = queue.shift();
      if (!t || !t.title) continue;
      try {
        await fetchLyricsData(pl.name, t.file, t.title, t.artist, t.duration);
      } catch (_) { /* einzelner Fehlschlag stoppt den Rest nicht */ }
    }
  };
  for (let i = 0; i < 2; i++) worker();
}

/* Automatisches Cover-Nachladen: Tracks ohne eigenes Cover (weder ID3-Bild
   noch .jpg-Sidecar - z.B. ein Upload ohne Tags oder ein per Handy-Sync
   uebertragener Track) bekommen im Hintergrund eins von Deezer/MusicBrainz
   spendiert (siehe cover.rs). coverFetchAttempted verhindert, dass beim
   erneuten Oeffnen derselben Playlist in dieser Session staendig aufs Neue
   nach demselben (evtl. einfach nicht auffindbaren) Cover gefragt wird. */
let coverFetchAttempted = new Set();
let coverPrefetchToken = 0;
function prefetchMissingCovers(pl) {
  if (!pl || !Array.isArray(pl.tracks) || !pl.tracks.length) return;
  const token = ++coverPrefetchToken;
  const queue = pl.tracks.filter(
    (t) => t && t.title && !t.cover && !coverFetchAttempted.has(`${pl.name}::${t.file}`)
  );
  if (!queue.length) return;
  let anyFound = false;
  const worker = async () => {
    while (queue.length && token === coverPrefetchToken) {
      const t = queue.shift();
      coverFetchAttempted.add(`${pl.name}::${t.file}`);
      try {
        const res = await fetch("/api/library/fetch-cover", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ playlist: pl.name, file: t.file, title: t.title, artist: t.artist || "" }),
        });
        const data = await res.json();
        if (data.found) anyFound = true;
      } catch (_) { /* einzelner Fehlschlag stoppt den Rest nicht */ }
    }
  };
  Promise.all([worker(), worker()]).then(() => {
    // Neu gefundene Cover erst nach Abschluss EINMAL nachladen, statt bei
    // jedem einzelnen Treffer die ganze Bibliothek neu zu holen.
    if (anyFound && token === coverPrefetchToken) refreshLibrary();
  });
}

/* Mirrors nextTrack()'s index selection (shuffle order / repeat mode)
   without touching playback - used purely to figure out which track to
   prefetch lyrics for. Guest-queue entries aren't playlist tracks with
   stable metadata to prefetch against, so those are skipped. */
/* Am Ende einer Playlist geht es immer wieder von vorne los (Wunsch seit
   0.5.2) - "Wiederholen: aus" stoppt nicht mehr nach dem letzten Titel.
   "Einen wiederholen" bleibt wie gehabt. */
function playlistLoops() {
  return true;
}

function peekNextTrack() {
  if (userQueue.length || liveQueue.length || !playingPlaylist || !playingPlaylist.tracks.length) return null;
  const fromIndex = currentTrackIndex === -1 && queueResumeIndex >= 0 ? queueResumeIndex : currentTrackIndex;
  if (isShuffle && shuffleOrder.length) {
    const pos = shuffleOrder.indexOf(fromIndex);
    const nextPos = (pos + 1) % shuffleOrder.length;
    if (nextPos === 0 && !playlistLoops() && pos !== -1) return null;
    return playingPlaylist.tracks[shuffleOrder[nextPos]] || null;
  }
  const next = neighbourTrackIndex(fromIndex, 1);
  if (next === -1) return null;
  return playingPlaylist.tracks[next] || null;
}

// Re-check once a track is most of the way through - covers shuffle/repeat
// getting toggled mid-song, which changes what peekNextTrack() returns
// compared to when playTrack() first fired its prefetch.
audioEl.addEventListener("timeupdate", () => {
  if (!audioEl.duration || !isFinite(audioEl.duration)) return;
  if (currentTrackIndex === prefetchedNextForTrack) return;
  if (audioEl.currentTime / audioEl.duration >= 0.8) {
    prefetchedNextForTrack = currentTrackIndex;
    prefetchLyrics(peekNextTrack());
  }
});

/* ===== Lyrics Overlay (karaoke-style synced highlighting) =====
   /api/lyrics returns `synced` (an LRC string with [mm:ss.xx] timestamps
   per line) when lrclib has the song, else just plain text. With synced
   lyrics every line becomes its own div and a timeupdate listener lights
   up whatever is being sung right now, keeps it vertically centered, and
   dims lines differently before/after. All text lands via textContent -
   lyrics come from external APIs and could contain arbitrary markup. */
let lyricsSyncLines = null; // [{t, el, words:[{start,end,el}]}] sorted by t, or null when unsynced
let lyricsActiveIdx = -1;
let lyricsRequestToken = 0; // drops stale responses after a quick track change
let lyricsShownForKey = null; // playlist::file, das das offene Overlay gerade zeigt

/* ===== Manuelle Sync-Justierung =====
   lrclib-Zeitstempel sind community-eingereicht und nicht immer exakt auf
   JEDE Version/jeden Rip abgestimmt - eine kleine, pro Song gemerkte
   Korrektur (+/- Sekunden) gleicht das aus, wenn der Songtext trotz der
   Silben-/Lücken-Verbesserung oben noch spürbar vor- oder nacheilt. */
const LYRICS_SYNC_KEY = "lyricsSyncOffsets";
let lyricsSyncOffset = 0;

function lyricsSyncStorageKey(title, artist) {
  return `${(artist || "").trim().toLowerCase()}::${(title || "").trim().toLowerCase()}`;
}

function loadLyricsSyncOffsets() {
  try {
    return JSON.parse(localStorage.getItem(LYRICS_SYNC_KEY) || "{}");
  } catch (_) {
    return {};
  }
}

function loadLyricsSyncOffsetFor(title, artist) {
  const all = loadLyricsSyncOffsets();
  return all[lyricsSyncStorageKey(title, artist)] || 0;
}

function saveLyricsSyncOffsetFor(title, artist, value) {
  const all = loadLyricsSyncOffsets();
  const key = lyricsSyncStorageKey(title, artist);
  if (Math.abs(value) < 0.05) delete all[key];
  else all[key] = value;
  localStorage.setItem(LYRICS_SYNC_KEY, JSON.stringify(all));
}

function updateLyricsSyncReadout() {
  if (!lyricsSyncReadout) return;
  const sign = lyricsSyncOffset > 0 ? "+" : "";
  lyricsSyncReadout.textContent = `${sign}${lyricsSyncOffset.toFixed(1)}s`;
}

function adjustLyricsSyncOffset(delta) {
  lyricsSyncOffset = Math.max(-10, Math.min(10, lyricsSyncOffset + delta));
  updateLyricsSyncReadout();
  if (nowPlayingMeta) saveLyricsSyncOffsetFor(nowPlayingMeta.title, nowPlayingMeta.artist, lyricsSyncOffset);
  updateLyricsHighlight();
}

function parseLrc(lrc) {
  const out = [];
  lrc.split("\n").forEach((raw) => {
    const times = [...raw.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];
    if (!times.length) return;
    const text = raw.replace(/\[\d+:\d+(?:\.\d+)?\]/g, "").trim();
    times.forEach((m) => out.push({ t: Number(m[1]) * 60 + Number(m[2]), text }));
  });
  return out.sort((a, b) => a.t - b.t);
}

/* Grobe Silbenschätzung (Vokalgruppen zählen) statt reiner Zeichenlänge -
   "geschätzten" ist besser als "genau falsch": kurze Wörter mit vielen
   Vokalen ("eau") bekommen realistischer Gewicht als bei purer
   Zeichenzählung, und umgekehrt lange konsonantenlastige Wörter nicht
   übermäßig viel Zeit. */
function estimateSyllables(word) {
  const w = word.toLowerCase().replace(/[^a-zäöüß]/g, "");
  if (!w) return 1;
  const groups = w.match(/[aeiouyäöü]+/g);
  return Math.max(1, groups ? groups.length : 1);
}

function textWeight(text) {
  return (
    text
      .split(/\s+/)
      .filter(Boolean)
      .reduce((sum, w) => sum + estimateSyllables(w) + 0.4, 0) || 1
  );
}

/* lrclib only ever gives one timestamp per LINE, never per word - true
   "wort für wort" sync data doesn't exist here to read (kein kostenloser
   Anbieter liefert das; Musixmatch RichSync o.ä. wäre kostenpflichtig).
   Das hier ist die bestmögliche Annäherung ohne solche Daten: Zeitfenster
   pro Wort, proportional zur geschätzten Silbenzahl verteilt.

   Wichtige Korrektur ("kommt manchmal nicht richtig hinterher"): bei einer
   grossen Lücke zwischen zwei Zeilen (Instrumental-Teil) wurde das LETZTE
   Wort früher auf die GESAMTE Lücke gestreckt und "kroch" quälend langsam
   bis zur nächsten Zeile. Jetzt wird eine plausible Sprechdauer aus der
   Silbenzahl geschätzt (~0.32s/Silbe) - ist die tatsächliche Lücke deutlich
   größer, endet das letzte Wort dort statt erst an der nächsten Zeile.

   "wenn er ein Wort lang zieht, soll's auch im Text lang gezogen werden":
   gehaltene Töne liegen musikalisch so gut wie immer auf dem LETZTEN Wort
   einer Zeile - bleibt nach der geschätzten Sprechdauer noch Luft bis zur
   nächsten Zeile, bekommt genau dieses letzte Wort einen begrenzten Bonus
   (max. 60% seiner Zeile bzw. 2.5s), statt die Lücke entweder zu ignorieren
   oder (der alte Bug) komplett draufzuschlagen. */
const SECONDS_PER_SYLLABLE_WEIGHT = 0.32;
const HELD_WORD_MAX_BONUS_SECONDS = 2.5;
/* Mindestfenster für eine Ad-Lib-Zeile (siehe renderSyncedLyrics). Ein
   einsilbiges "(yeah)" käme rechnerisch auf 0,45s - so kurz ganz am Ende
   der Zeile sieht man das Aufleuchten kaum. */
const MIN_ADLIB_SECONDS = 0.7;

/* Gesungen wird langsamer als gesprochen. Bisher lief eine Zeile immer mit
   reiner Sprechgeschwindigkeit los: bei einer 4s-Zeile war die
   Hervorhebung nach ~2s schon durch und stand still, während noch gesungen
   wurde - der Text lief also sichtbar voraus. Ist bis zur nächsten Zeile
   mehr Platz, wird die geschätzte Sprechdauer jetzt bis zu diesem Faktor
   gedehnt (und nur was DANN noch übrig ist, gilt als echte Instrumental-
   Lücke und geht als Bonus auf das letzte, gehaltene Wort). */
const SLOW_SING_STRETCH = 1.6;

/* Der Wisch eines Wortes ist schon vor dem Ende seines Fensters fertig.
   Der Blick soll auf dem Wort liegen, WÄHREND es gesungen wird, und nicht
   erst fertig leuchten, wenn der Sänger längst weiter ist. */
const WORD_WIPE_LEAD = 0.8;

/* Satzzeichen sind Pausen - danach geht es nicht sofort weiter. Ohne das
   fingen alle folgenden Wörter zu früh an, weil die Pause als Sprechzeit
   auf sie verteilt wurde. Der Wert zählt als Extra-Gewicht des Wortes VOR
   der Pause, sein Fenster wird also entsprechend länger. */
function pauseWeight(word) {
  if (/[.!?…]["'')\]]*$/.test(word)) return 1.1;
  if (/[,;:—–]["'')\]]*$/.test(word)) return 0.6;
  return 0;
}

function wordTimeWindows(text, lineStart, lineEnd) {
  const words = text.split(/(\s+)/).filter((w) => w !== "");
  const weights = words.map((w) => (/\s/.test(w) ? 0 : estimateSyllables(w) + 0.4 + pauseWeight(w)));
  const totalWeight = weights.reduce((a, b) => a + b, 0) || 1;
  const rawSpan = Math.max(lineEnd - lineStart, 0.3);
  const naturalSpan = totalWeight * SECONDS_PER_SYLLABLE_WEIGHT;
  const duration = Math.min(rawSpan, Math.max(naturalSpan * SLOW_SING_STRETCH, 0.3));
  const slack = rawSpan - duration;
  const heldWordBonus = Math.max(0, Math.min(slack, duration * 0.6, HELD_WORD_MAX_BONUS_SECONDS));

  let acc = 0;
  const windows = words.map((w, i) => {
    const start = lineStart + (acc / totalWeight) * duration;
    acc += weights[i];
    const end = lineStart + (acc / totalWeight) * duration;
    return { text: w, isSpace: /\s/.test(w), start, end };
  });
  for (let i = windows.length - 1; i >= 0; i--) {
    if (!windows[i].isSpace) {
      windows[i].end += heldWordBonus;
      break;
    }
  }
  return windows;
}

/* Klammer-Ad-Libs ("(hold my hand)") nicht mehr inline in Klammern zeigen,
   sondern als eigene kleinere Zeile darunter (siehe renderSyncedLyrics) -
   extrahiert den/die Klammerinhalt(e) und liefert den Rest als Haupttext.
   Ist die KOMPLETTE Zeile nur eine Klammer, bleibt sie unangetastet (sonst
   verschwindet der einzige Text der Zeile aus der "Haupt"-Reihe).

   `startFraction` sagt, WO in der Zeile die erste Klammer stand - als
   Anteil am geschätzten Sprechgewicht des Gesamttexts (0 = ganz am Anfang,
   1 = ganz am Ende). Daraus leitet renderSyncedLyrics den Einsatzzeitpunkt
   des Ad-Libs ab. */
function splitAdlib(text) {
  const matches = [...text.matchAll(/\(([^()]+)\)/g)];
  if (!matches.length) return { main: text, adlib: "", startFraction: 0 };
  const main = text.replace(/\s*\([^()]+\)\s*/g, " ").replace(/\s+/g, " ").trim();
  if (!main) return { main: text, adlib: "", startFraction: 0 };
  const adlib = matches.map((m) => m[1].trim()).filter(Boolean).join(" ");

  // Gewicht des Haupttexts VOR der ersten Klammer im Verhältnis zum
  // Gewicht des gesamten Haupttexts. Bewusst nur der Haupttext: die Zeile
  // wird zeitlich so verteilt, als gäbe es die Klammern nicht (der
  // Hauptgesang macht ja keine Pause, während im Hintergrund jemand
  // dazwischenruft).
  const beforeFirst = text
    .slice(0, matches[0].index)
    .replace(/\s*\([^()]+\)\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  // textWeight() gibt für leeren Text 1 zurück (Schutz gegen Division
  // durch 0) - hier wäre das falsch: steht die Klammer ganz am Anfang,
  // ist das Gewicht davor wirklich 0.
  const totalWeight = textWeight(main);
  const beforeWeight = beforeFirst ? textWeight(beforeFirst) : 0;
  const startFraction = Math.max(0, Math.min(1, beforeWeight / totalWeight));
  return { main, adlib, startFraction };
}

/* Baut die Wort-Spans (Klick-zum-Springen + Wisch-Glow) in `container` und
   gibt die {start,end,el}-Liste für updateLyricsHighlight() zurück. Von
   Haupt- UND Ad-Lib-Zeile gleichermaßen genutzt. */
function appendWordsToContainer(container, words) {
  const wordEls = [];
  words.forEach(({ text: w, isSpace, start, end }) => {
    if (isSpace) {
      container.appendChild(document.createTextNode(w));
      return;
    }
    // Two stacked copies of the same word (both via textContent - never
    // innerHTML, lyrics come from an external API): .lyrics-word-base is
    // the plain dim layer that always shows, .lyrics-word-fill is an
    // absolutely-positioned bright+glow duplicate that CSS clips down to
    // just the sung portion of THIS word via --wipe.
    const span = document.createElement("span");
    span.className = "lyrics-word";
    const base = document.createElement("span");
    base.className = "lyrics-word-base";
    base.textContent = w;
    const fill = document.createElement("span");
    fill.className = "lyrics-word-fill";
    fill.textContent = w;
    span.append(base, fill);
    // Klick auf ein Wort (egal ob vergangen oder zukünftig, egal ob
    // Haupt- oder Ad-Lib-Zeile) springt direkt an dessen Startzeit.
    span.addEventListener("click", (e) => {
      e.stopPropagation(); // sonst schließt der Overlay-Klick-außerhalb-Handler das Overlay
      if (isFinite(start)) {
        // t_lyrics = t_audio + Offset (siehe updateLyricsHighlight) - umgekehrt
        // aufgelöst, damit ein Klick auf ein Wort wirklich an den Moment
        // springt, an dem es tatsächlich gesungen wird.
        audioEl.currentTime = Math.max(0, start - lyricsSyncOffset);
        updateLyricsHighlight();
      }
    });
    container.appendChild(span);
    wordEls.push({ start, end, el: span });
  });
  return wordEls;
}

function renderSyncedLyrics(lines) {
  lyricsBody.textContent = "";
  lyricsBody.classList.remove("static");
  lyricsBodyWrap.classList.remove("static"); // Kantenblende sitzt am Wrapper
  lyricsSyncLines = [];
  lyricsActiveIdx = -1;
  lines.forEach(({ t, text }, i) => {
    const div = document.createElement("div");
    div.className = "lyrics-line";
    // Bis zur nächsten Zeile mit einem SPÄTEREN Zeitstempel, nicht einfach
    // bis zur nächsten Zeile: viele LRC-Dateien geben zwei gleichzeitig
    // gesungenen Stimmen denselben Zeitstempel. Die Differenz wäre dann 0
    // und die Zeile hätte nur den Mindestwert von 0,3s zum Leuchten -
    // sie blitzte kurz auf und war sofort wieder dunkel.
    let next = i + 1;
    while (next < lines.length && lines[next].t <= t) next++;
    const lineEnd = next < lines.length ? lines[next].t : t + 6;
    const { main, adlib, startFraction } = splitAdlib(text || "♪");

    let words = [];
    if (adlib) {
      // Der Haupttext bekommt die GANZE Zeile - so, als stünde die Klammer
      // gar nicht da. Das Ad-Lib ist eine zweite Stimme im Hintergrund und
      // setzt dort ein, wo die Klammer im Originaltext stand; beide dürfen
      // sich dabei überlappen und gleichzeitig leuchten.
      //
      // Vorher wurde die Zeile zwischen Haupttext und Ad-Lib AUFGETEILT:
      // der Haupttext war damit in einen Bruchteil seiner echten Zeit
      // gequetscht und lief dem Gesang sichtbar davon, das Ad-Lib leuchtete
      // erst danach - obwohl es in Wahrheit mitten hinein gerufen wird.
      words = appendWordsToContainer(div, wordTimeWindows(main, t, lineEnd));

      // Das Ad-Lib braucht ein Zeitfenster, das WIRKLICH noch in die Zeile
      // passt. Stand die Klammer am Zeilenende ("Hold me down (down)") - und
      // das ist der mit Abstand häufigste Fall -, ist startFraction 1, der
      // Einsatz läge also exakt auf dem Zeilenende: das Fenster liegt dann
      // komplett hinter der aktiven Zeile und das Ad-Lib leuchtete nie auf.
      // Deshalb wird eine eigene Sprechdauer geschätzt (wie bei den Wörtern
      // aus der Silbenzahl) und der Einsatz so weit nach vorn gezogen, dass
      // diese Dauer vor dem Zeilenende noch Platz hat.
      const lineSpan = Math.max(lineEnd - t, 0.3);
      const adlibSpan = Math.min(
        lineSpan,
        Math.max(textWeight(adlib) * SECONDS_PER_SYLLABLE_WEIGHT, MIN_ADLIB_SECONDS)
      );
      const adlibStart = Math.max(t, Math.min(t + lineSpan * startFraction, lineEnd - adlibSpan));
      const adlibDiv = document.createElement("div");
      adlibDiv.className = "lyrics-line-adlib";
      const adlibWords = appendWordsToContainer(adlibDiv, wordTimeWindows(adlib, adlibStart, lineEnd));
      div.appendChild(adlibDiv);
      words = words.concat(adlibWords);
    } else {
      words = appendWordsToContainer(div, wordTimeWindows(main, t, lineEnd));
    }

    lyricsBody.appendChild(div);
    lyricsSyncLines.push({ t, el: div, words });
  });
  updateLyricsHighlight();
}

function renderStaticLyrics(text, onRetry) {
  lyricsSyncLines = null;
  lyricsActiveIdx = -1;
  lyricsBody.classList.add("static");
  lyricsBodyWrap.classList.add("static");
  lyricsBody.textContent = "";
  const textEl = document.createElement("div");
  textEl.textContent = text;
  lyricsBody.appendChild(textEl);
  if (onRetry) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "lyrics-retry-btn";
    btn.textContent = t("Erneut versuchen");
    btn.addEventListener("click", onRetry);
    lyricsBody.appendChild(btn);
  }
}

/* Karaoke wipe: the active line's text fill sweeps left-to-right in real
   time between its own timestamp and the next line's, via a --wipe custom
   property driving a two-tone background-clip:text gradient (see CSS).
   Driven by requestAnimationFrame (not the `timeupdate` event, which
   browsers only fire a few times a second - visibly stepping instead of
   flowing) and reads audioEl.currentTime directly each frame, so it can
   never drift and self-corrects instantly on seek/pause/resume. */
let lyricsRafId = null;

function updateLyricsHighlight() {
  if (!lyricsSyncLines) return;
  // t_lyrics = t_audio + Offset: positiver Offset holt die Hervorhebung
  // nach vorn (korrigiert "Songtext eilt hinterher"), negativer schiebt sie
  // zurück ("Songtext eilt voraus").
  const t = audioEl.currentTime + lyricsSyncOffset;
  let idx = -1;
  for (let i = 0; i < lyricsSyncLines.length; i++) {
    if (lyricsSyncLines[i].t <= t) idx = i;
    else break;
  }

  /* Mehrere Zeilen mit demselben Zeitstempel gehören zusammen (zwei
     gleichzeitig gesungene Stimmen) und sind ALLE gleichzeitig aktiv.
     Vorher gewann davon nur die letzte, alle vorherigen galten sofort als
     "schon gesungen" und blieben dunkel. */
  let groupStart = idx;
  if (idx >= 0) {
    const ts = lyricsSyncLines[idx].t;
    while (groupStart > 0 && lyricsSyncLines[groupStart - 1].t === ts) groupStart--;
  }

  if (idx !== lyricsActiveIdx) {
    lyricsSyncLines.forEach(({ el, words }, i) => {
      const inGroup = i >= groupStart && i <= idx;
      el.classList.toggle("active", inGroup);
      el.classList.toggle("sung", i < groupStart); // seek-safe: recomputed every change
      if (!inGroup) {
        words.forEach((w) => {
          if (w.lastWipe === undefined) return;
          w.lastWipe = undefined;
          w.el.style.removeProperty("--wipe");
        });
      }
    });
    lyricsActiveIdx = idx;
    if (idx >= 0) {
      // Ohne Fokus hart springen statt weich scrollen: ein weicher Scroll
      // läuft über etliche Bilder, und jedes davon schiebt den kompletten
      // Textblock samt Leuchten neu durch die Grafikkarte. Zusehen tut
      // gerade ohnehin niemand - dann ist der Sprung das Günstigere.
      lyricsSyncLines[groupStart].el.scrollIntoView({
        block: "center",
        behavior: fensterHatFokus ? "smooth" : "auto",
      });
    }
  }

  // Wort für Wort statt eines gleichmäßigen Wischs über die ganze Zeile:
  // jedes Wort hat sein eigenes geschätztes Zeitfenster (wordTimeWindows),
  // volle Helligkeit sobald die aktuelle Zeit sein Fenster passiert hat,
  // 0 davor, dazwischen ein weicher Übergang - so leuchtet immer nur das
  // gerade gesungene Wort auf statt der ganzen Zeile auf einmal.
  for (let i = groupStart; i <= idx && idx >= 0; i++) {
    lyricsSyncLines[i].words.forEach((w) => {
      const span = Math.max((w.end - w.start) * WORD_WIPE_LEAD, 0.05);
      const pct = Math.min(Math.max((t - w.start) / span, 0), 1) * 100;
      const value = `${pct.toFixed(1)}%`;
      // NUR schreiben, wenn sich wirklich etwas ändert. --wipe steuert ein
      // clip-path, jede Zuweisung zeichnet das Wort also neu. Zu jedem
      // Zeitpunkt ist aber höchstens EIN Wort mitten im Wischen - alle
      // anderen stehen längst auf 0% oder 100% und wurden bisher trotzdem
      // 60-mal pro Sekunde neu beschrieben. Genau das hat die App
      // ausgebremst, wenn sich die Grafikkarte nebenher noch um ein Spiel
      // kümmern musste. (Der bildschirmfüllende Weichzeichner, der das
      // früher zusätzlich verschlimmert hat, ist inzwischen weg - siehe
      // .lyrics-overlay in styles.css.)
      if (w.lastWipe === value) return;
      w.lastWipe = value;
      w.el.style.setProperty("--wipe", value);
    });
  }
}

/* Hat das Reson-Fenster gerade den Tastaturfokus? Für den Songtext auf
   einem zweiten Bildschirm ist das die entscheidende Frage: sichtbar ist
   er dann zwar, aber bedient wird ein Spiel auf dem Hauptbildschirm - und
   das braucht jede Bildwiederholung der Grafikkarte, die es kriegen kann.

   document.visibilityState hilft hier NICHT: ein Fenster auf dem zweiten
   Monitor gilt als sichtbar, egal was auf dem ersten passiert. Nur der
   Fokus unterscheidet "ich schaue gerade auf den Songtext" von "der
   Songtext läuft nebenher mit". */
let fensterHatFokus = typeof document !== "undefined" ? document.hasFocus() : true;
window.addEventListener("focus", () => {
  fensterHatFokus = true;
});
window.addEventListener("blur", () => {
  fensterHatFokus = false;
});

/* Wie oft die Hervorhebung im Hintergrund höchstens nachgezogen wird.
   15-mal pro Sekunde ist für wanderndes Text-Leuchten praktisch nicht von
   flüssig zu unterscheiden - anders als bei einer Bewegung quer über den
   Bildschirm fällt bei einem Wort, das über ~0,3 s heller wird, keine
   Zwischenstufe auf. Gegenüber den 60 bis 165 Bildern, die ein moderner
   Monitor sonst anfordert, spart das den Löwenanteil der Neuzeichnungen. */
const LYRICS_HINTERGRUND_MS = 66;
let lyricsLetzterFrame = 0;

/* Die Schleife läuft NUR, solange auch wirklich etwas läuft. Vorher lief
   sie mit voller Bildrate weiter, während der Titel pausiert war - da
   ändert sich nichts, es wurde also 60-mal pro Sekunde für nichts
   gerechnet und gezeichnet. Wieder angeworfen wird sie unten bei play,
   nach einem Sprung und bei Tempowechsel.

   Ohne Fokus kommt die Drosselung dazu: die Schleife wird weiter pro Bild
   aufgerufen (anders lässt sie sich nicht sauber wieder beschleunigen),
   rechnet und zeichnet aber nur noch alle LYRICS_HINTERGRUND_MS. Der reine
   Aufruf ohne Arbeit kostet nichts Messbares - teuer ist das Schreiben von
   --wipe, weil daran ein clip-path samt Leuchten hängt. */
function lyricsFrameLoop(zeit) {
  const jetzt = typeof zeit === "number" ? zeit : performance.now();
  if (fensterHatFokus || jetzt - lyricsLetzterFrame >= LYRICS_HINTERGRUND_MS) {
    lyricsLetzterFrame = jetzt;
    updateLyricsHighlight();
  }
  if (lyricsOverlay.classList.contains("hidden") || audioEl.paused) {
    lyricsRafId = null;
    return;
  }
  lyricsRafId = requestAnimationFrame(lyricsFrameLoop);
}

function startLyricsLoop() {
  if (lyricsRafId === null) lyricsRafId = requestAnimationFrame(lyricsFrameLoop);
}

// Nach dem Pausieren steht die Anzeige still; sobald wieder etwas
// passiert, muss sie weiterlaufen bzw. einmal nachziehen.
["play", "seeked", "ratechange"].forEach((ev) => {
  audioEl.addEventListener(ev, () => {
    if (!lyricsOverlay.classList.contains("hidden")) startLyricsLoop();
  });
});

function stopLyricsLoop() {
  if (lyricsRafId !== null) {
    cancelAnimationFrame(lyricsRafId);
    lyricsRafId = null;
  }
}

/* ===== Wächter über der laufenden Anzeige =====

   Die Hervorhebung wird pro Bild aus audioEl.currentTime neu berechnet und
   kann deshalb nicht davonlaufen - solange die Schleife läuft. Genau da
   liegt die Schwachstelle: lyricsFrameLoop beendet sich selbst, sobald das
   Overlay zu ist ODER der Titel pausiert, und wird nur von play/seeked/
   ratechange wieder angeworfen. Fällt so ein Ereignis aus - ein Aussetzer
   beim Nachladen, eine Übergabe zwischen den beiden Audio-Elementen des
   Crossfades, ein Wechsel, den kein Ereignis begleitet -, steht die
   Anzeige still, während die Musik weiterläuft. Von außen sieht das aus,
   als würde "der Songtext nicht mitkommen".

   Deshalb dieser Wächter: alle fünf Sekunden nachsehen, ob das, was
   leuchtet, noch zur Abspielzeit passt, und stillschweigend geraderücken.
   Er läuft dauerhaft mit, springt aber sofort wieder raus, solange das
   Overlay zu ist - das kostet nichts. */
const LYRICS_WACHT_MS = 5000;

/* Wann hat der Nutzer zuletzt selbst im Text gescrollt? Wer hochscrollt,
   um eine Stelle nachzulesen, soll nicht nach zwei Sekunden vom Wächter
   zurückgerissen werden. Bewusst wheel/touchmove/keydown statt "scroll":
   scrollIntoView löst selbst scroll-Ereignisse aus, die dann als
   Nutzerabsicht durchgingen. */
let lyricsLetzteNutzerBewegung = 0;
if (lyricsOverlay) {
  ["wheel", "touchmove", "keydown"].forEach((ev) => {
    lyricsOverlay.addEventListener(
      ev,
      () => {
        lyricsLetzteNutzerBewegung = Date.now();
      },
      { passive: true }
    );
  });
}
const LYRICS_NUTZER_RUHE_MS = 8000;

/* Welche Zeile MÜSSTE gerade leuchten? Dieselbe Rechnung wie in
   updateLyricsHighlight - bewusst hier noch einmal, weil der Wächter das
   Soll unabhängig vom Ist bestimmen muss, um beides vergleichen zu können. */
function erwarteterLyricsIndex() {
  if (!lyricsSyncLines) return -1;
  const t = audioEl.currentTime + lyricsSyncOffset;
  let idx = -1;
  for (let i = 0; i < lyricsSyncLines.length; i++) {
    if (lyricsSyncLines[i].t <= t) idx = i;
    else break;
  }
  return idx;
}

function lyricsWacht() {
  if (!lyricsOverlay || lyricsOverlay.classList.contains("hidden")) return;

  // 1. Zeigt das Overlay überhaupt noch den Titel, der gerade läuft?
  //    Deckt den Fall ab, dass ein Trackwechsel ohne das übliche Ereignis
  //    durchgerutscht ist.
  refreshLyricsIfOpen();

  // Ohne Zeitstempel gibt es nichts auszurichten - ein unsynchronisierter
  // Text hat keine "richtige" Zeile.
  if (!lyricsSyncLines) return;

  // 2. Läuft Musik, aber die Schleife ist stehengeblieben? Dann wieder an.
  if (!audioEl.paused && lyricsRafId === null) startLyricsLoop();

  // 3. Passt das Leuchtende zur Abspielzeit? Wenn nicht, Hervorhebung
  //    komplett neu setzen. lyricsActiveIdx auf einen Wert, den kein
  //    echter Index annehmen kann, erzwingt in updateLyricsHighlight den
  //    vollen Durchlauf inklusive Zurückscrollen - ein simples Aufrufen
  //    würde am "idx !== lyricsActiveIdx"-Vergleich abprallen.
  const soll = erwarteterLyricsIndex();
  if (soll !== lyricsActiveIdx) {
    lyricsActiveIdx = -2;
    updateLyricsHighlight();
    return; // das Zurückscrollen hat updateLyricsHighlight schon erledigt
  }

  // 4. Stimmt die Zeile, ist sie aber aus dem Blick gerutscht (eigenes
  //    Scrollen, Fenstergröße geändert, Überblendung), wieder zentrieren -
  //    außer der Nutzer hat gerade selbst gescrollt.
  if (soll < 0) return;
  if (Date.now() - lyricsLetzteNutzerBewegung < LYRICS_NUTZER_RUHE_MS) return;
  const zeile = lyricsSyncLines[soll] && lyricsSyncLines[soll].el;
  if (!zeile) return;
  const z = zeile.getBoundingClientRect();
  const o = lyricsOverlay.getBoundingClientRect();
  const sichtbar = z.bottom > o.top && z.top < o.bottom;
  if (!sichtbar) {
    zeile.scrollIntoView({ block: "center", behavior: fensterHatFokus ? "smooth" : "auto" });
  }
}

setInterval(lyricsWacht, LYRICS_WACHT_MS);

async function openLyrics(force = false) {
  if (!nowPlayingMeta) {
    showToast(t("Gerade wird kein Titel abgespielt."));
    return;
  }
  const meta = nowPlayingMeta;
  lyricsShownForKey = `${meta.playlist || ""}::${meta.file || ""}`;
  const token = ++lyricsRequestToken;
  lyricsOverlay.classList.remove("hidden");
  pbLyrics.classList.add("active");
  pbLyrics.setAttribute("aria-pressed", "true");
  startLyricsLoop();
  lyricsTitle.textContent = meta.title;
  lyricsArtist.textContent = meta.artist || t("Unbekannter Interpret");
  lyricsSyncOffset = loadLyricsSyncOffsetFor(meta.title, meta.artist);
  updateLyricsSyncReadout();
  renderStaticLyrics(t(force ? "Suche erneut …" : "Lade Songtext …"));
  try {
    // Laufzeit aus der Bibliothek bevorzugen: audioEl.duration ist direkt
    // nach einem Trackwechsel noch NaN, und ohne Laufzeit kann die Suche
    // nicht zwischen den Fassungen eines Songs unterscheiden - ein einmal
    // so danebengegriffener Text landet dann als Datei neben dem Titel und
    // bleibt für immer der falsche.
    const trackDuration =
      Number.isFinite(meta.duration) && meta.duration > 0 ? meta.duration : audioEl.duration;
    const data = await fetchLyricsData(meta.playlist, meta.file, meta.title, meta.artist, trackDuration, force);
    if (token !== lyricsRequestToken) return; // a newer track's request superseded this one
    if (data.synced) {
      const lines = parseLrc(data.synced);
      if (lines.length) {
        renderSyncedLyrics(lines);
        return;
      }
    }
    if (data.found) {
      renderStaticLyrics(data.lyrics);
    } else {
      renderStaticLyrics(`${meta.title}\n\n${t("Kein Songtext gefunden.")}`, () => openLyrics(true));
    }
  } catch (err) {
    if (token === lyricsRequestToken) renderStaticLyrics(t("Songtext konnte nicht geladen werden."), () => openLyrics(true));
  }
}

function closeLyrics() {
  lyricsOverlay.classList.add("hidden");
  pbLyrics.classList.remove("active");
  pbLyrics.setAttribute("aria-pressed", "false");
  stopLyricsLoop();
  lyricsSyncLines = null;
  lyricsActiveIdx = -1;
  lyricsShownForKey = null;
}

/* ===== Downloader als Ebene ueber dem Player =====
   Bisher fuehrte jeder Downloader-Link auf eine eigene Seite. Damit wurde
   die Player-Seite entladen - samt <audio>-Element, an dem die Wiedergabe
   haengt. Die Musik brach also jedes Mal ab, sobald man etwas laden
   wollte.

   Jetzt bleibt die Player-Seite stehen und der Downloader liegt in einem
   Rahmen darueber. Die Ebene endet ueber der Player-Leiste: die bleibt
   sichtbar, man kann also weiterhoeren UND jederzeit anhalten, ohne den
   Downloader zu verlassen. (Wer die Seite direkt aufruft, bekommt sie
   weiterhin als ganz normale eigene Seite - dieser Weg bleibt heil.) */
const downloaderOverlay = document.getElementById("downloaderOverlay");
const downloaderCloseBtn = document.getElementById("downloaderCloseBtn");

function openDownloaderOverlay() {
  if (!downloaderOverlay) return;
  // Adresse erst beim ersten Oeffnen setzen: sonst laedt der Downloader
  // bei jedem App-Start unnoetig mit, obwohl ihn die meisten Sitzungen
  // gar nicht brauchen.
  downloaderOverlay.classList.remove("hidden");
  // Am PC ersetzt es den Inhalt (Home/Bibliothek ...), die Seitenleiste
  // bleibt bedienbar. Am Handy fuellt es den Schirm.
  document.body.classList.add("downloader-open");
  document.querySelectorAll(".nav-item[data-view]").forEach((el) => el.classList.remove("active"));
  recordNav("downloader");
  if (isMobileLayout()) document.body.classList.add("modal-scroll-lock");
  setDownloaderTriggersActive(true);
  // Erst jetzt ist der Navigationseintrag "aktiv" - vorher fand die
  // Markierung nichts und blieb unsichtbar.
  placeNavIndicator();
}

function isMobileLayout() {
  return window.matchMedia("(max-width: 900px) and (pointer: coarse), (max-height: 500px) and (pointer: coarse)").matches;
}
function setDownloaderTriggersActive(on) {
  document.querySelectorAll('a[href="downloader.html"]').forEach((a) => {
    a.classList.toggle("active", on);
    if (on) a.setAttribute("aria-expanded", "true");
    else a.removeAttribute("aria-expanded");
  });
}

function closeDownloaderOverlay(opts) {
  if (!downloaderOverlay) return;
  // Per X geschlossen: zurueck zur vorigen Ansicht zaehlt im Verlauf.
  if (!(opts && opts.silent)) setTimeout(() => recordNav(currentView), 0);
  downloaderOverlay.classList.add("hidden");
  document.body.classList.remove("modal-scroll-lock", "downloader-open");
  document.querySelectorAll(".nav-item[data-view]").forEach((el) => el.classList.toggle("active", el.dataset.view === currentView));
  setDownloaderTriggersActive(false);
  placeNavIndicator();
  // Der Rahmen bleibt geladen (Suchergebnisse und laufende Downloads
  // ueberstehen das Schliessen), aber seine Ereignis-Horcher im Backend
  // muessen weg - darum kuemmert sich frame-bridge.js.
  window.dispatchEvent(new CustomEvent("reson-downloader-closed"));
  // Frisch heruntergeladene Titel sollen sofort in der Bibliothek stehen.
  if (typeof refreshLibrary === "function") refreshLibrary();
}
// frame-bridge.js ruft das auf, wenn im Rahmen "Zum Player" geklickt wird.
window.closeDownloaderOverlay = closeDownloaderOverlay;

if (downloaderOverlay) {
  // Jeden Link auf die Downloader-Seite abfangen (Dock, Seitenleiste,
  // Kopfzeile und der Hinweis in der leeren Bibliothek).
  document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href="downloader.html"]');
    if (!link) return;
    e.preventDefault();
    // Zweiter Klick auf denselben Knopf schliesst das Panel wieder.
    if (!downloaderOverlay.classList.contains("hidden")) closeDownloaderOverlay();
    else openDownloaderOverlay();
  });
  if (downloaderCloseBtn) downloaderCloseBtn.addEventListener("click", closeDownloaderOverlay);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !downloaderOverlay.classList.contains("hidden")) closeDownloaderOverlay();
  });
}

/* Bei JEDEM Trackwechsel aufgerufen (direkter Wechsel UND Crossfade-
   Handoff) - reicht ein offenes Songtext-Overlay auf den neuen Song durch,
   statt die alten Zeilen weiter hervorzuheben. Ein "loadedmetadata"-Listener
   allein reicht dafür NICHT: beim Crossfade-Handoff wurde das Ghost-Element
   schon lange VOR dem Rollentausch (während es noch der leise vorbereitete
   "nächste Song" war) geladen - das Event feuerte da längst und nie wieder,
   das war der eigentliche Bug ("Songtext komplett kaputt beim neuen Song"). */
function refreshLyricsIfOpen() {
  if (lyricsOverlay.classList.contains("hidden") || !nowPlayingMeta) return;
  const key = `${nowPlayingMeta.playlist || ""}::${nowPlayingMeta.file || ""}`;
  if (key !== lyricsShownForKey) openLyrics();
}

// NICHT direkt openLyrics als Listener registrieren: der Klick-Handler
// bekaeme das MouseEvent als ersten Parameter durchgereicht, also als
// `force` - jeder normale Klick wuerde dann wie der Retry-Button Memory-
// UND Backend-Cache umgehen und einen kompletten Netz-Refetch erzwingen.
// Mikrofon-Knopf schaltet um: zweiter Klick schliesst den offenen Songtext.
pbLyrics.addEventListener("click", () => {
  if (lyricsOverlay.classList.contains("hidden")) openLyrics();
  else closeLyrics();
});
lyricsCloseBtn.addEventListener("click", closeLyrics);
/* Escape schliesst die OBERSTE offene Ebene - Fenster (Einstellungen,
   Equalizer, Bestätigen ...), dann Video, Visualizer, Songtext,
   Warteschlange. Vorher ging das nur bei einzelnen Fenstern, der Rest liess
   sich nur per ✕ oder Klick daneben schliessen. Eingabefelder, die Escape
   selbst nutzen (Umbenennen, EQ-Modusname), rufen preventDefault auf und
   werden hier übersprungen - sonst schlösse ein Escape zwei Ebenen. */
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || e.defaultPrevented || recordingActionId) return;
  if (downloaderOverlay && !downloaderOverlay.classList.contains("hidden")) return; // eigener Handler
  const isOpen = (el) => el && !el.classList.contains("hidden");
  const modals = [...document.querySelectorAll(".modal-overlay:not(.hidden)")];
  const topModal = modals[modals.length - 1];
  if (topModal) {
    const closeBtn = topModal.querySelector(".modal-close");
    if (closeBtn) closeBtn.click();
    else topModal.classList.add("hidden");
  } else if (isOpen(videoOverlay)) closeVideoView();
  else if (isOpen(visualizerOverlay)) closeVisualizer();
  else if (isOpen(lyricsOverlay)) closeLyrics();
  else if (isOpen(queuePanel)) closeQueuePanel();
  else return;
  e.preventDefault();
});
lyricsOverlay.addEventListener("click", (e) => {
  if (e.target === lyricsOverlay) closeLyrics();
});
lyricsSyncMinus.addEventListener("click", () => adjustLyricsSyncOffset(-0.3));
lyricsSyncPlus.addEventListener("click", () => adjustLyricsSyncOffset(0.3));
lyricsSyncReadout.addEventListener("click", () => {
  lyricsSyncOffset = 0;
  updateLyricsSyncReadout();
  if (nowPlayingMeta) saveLyricsSyncOffsetFor(nowPlayingMeta.title, nowPlayingMeta.artist, 0);
  updateLyricsHighlight();
});

/* ===== Sidebar tool popovers (QR / Party / Design) =====
   One generic open/close manager instead of duplicating the eq-popover
   pattern three more times. */
const sidebarPopovers = [
  // QR beim Oeffnen frisch holen (LAN-IP kann wechseln) - tauri-shim.js stellt das bereit.
];

// "Freunde" ist jetzt eine eigene Seite statt eines Popovers.
qrToggleBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  closeAllSidebarPopovers();
  showView("friends");
});

function closeAllSidebarPopovers() {
  sidebarPopovers.forEach(({ btn, popover }) => {
    popover.classList.add("hidden");
    btn.classList.remove("active");
  });
}

sidebarPopovers.forEach(({ btn, popover, onOpen }) => {
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    const willOpen = popover.classList.contains("hidden");
    closeAllSidebarPopovers();
    if (willOpen) {
      popover.classList.remove("hidden");
      btn.classList.add("active");
      if (onOpen) onOpen();
    }
  });
});
document.addEventListener("click", (e) => {
  const clickedInsideAny = sidebarPopovers.some(
    ({ btn, popover }) => popover.contains(e.target) || btn === e.target
  );
  if (!clickedInsideAny) closeAllSidebarPopovers();
});

/* ===== Themes ===== */
const THEME_STORAGE_KEY = "meineMusikTheme";

// Klicks auf die Themes verarbeitet themes.js (mit Kreis-Uebergang) und ruft
// dabei diese Funktion fuer Markierung + Speicher auf.
function applyTheme(theme) {
  const name = theme || "reson";
  if (name !== "reson" && name !== "spotify-green") {
    document.documentElement.setAttribute("data-theme", name);
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
  themeOptionBtns.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.theme === name);
  });
  localStorage.setItem(THEME_STORAGE_KEY, name);
}

applyTheme(localStorage.getItem(THEME_STORAGE_KEY) || "reson");

/* ===== Party mode (synced playback across devices) =====
   This device is always the *source* while party mode is on - it POSTs
   its own playback snapshot on an interval (and immediately after any
   play/pause/track-change), the server just relays it to every guest
   device over SSE. The host never listens for party_sync itself, so
   there's no feedback loop to worry about. */
/* Teilnehmerliste im Freunde-Popover: Gast-Seiten melden sich beim
   Party-Server an (join/heartbeat, party.rs) - jede Änderung kommt als
   "participants"-Event über den SSE/Event-Bus rein, initial einmal per
   Fetch. */
const qrParticipantsTitle = document.getElementById("qrParticipantsTitle");
const qrParticipantList = document.getElementById("qrParticipantList");

function renderParticipants(list) {
  if (!qrParticipantList) return;
  qrParticipantsTitle.classList.toggle("hidden", !list.length);
  qrParticipantList.innerHTML = "";
  list.forEach((p) => {
    const row = document.createElement("div");
    row.className = "qr-participant";
    const dot = document.createElement("span");
    dot.className = "qr-participant-dot";
    const name = document.createElement("span");
    name.className = "qr-participant-name";
    name.textContent = p.name || t("Gast");
    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "qr-participant-remove";
    removeBtn.innerHTML = icon("x");
    removeBtn.title = t("Aus der Party entfernen");
    removeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      fetch(`/api/party/participants/${encodeURIComponent(p.id)}`, { method: "DELETE" })
        .then((r) => r.json())
        .then((d) => renderParticipants(d.participants || []))
        .catch(() => {});
    });
    row.append(dot, name, removeBtn);
    qrParticipantList.appendChild(row);
  });
}

fetch("/api/party/participants")
  .then((r) => r.json())
  .then((d) => renderParticipants(d.participants || []))
  .catch(() => {});

/* Skip-Abstimmung: Gäste stimmen auf ihrer Seite ab (party.rs zählt und
   entscheidet die Mehrheit), der Host bekommt hier nur den Stand zum
   Anzeigen und - sobald die Schwelle erreicht ist - das Signal zum echten
   Skip. */
const partySkipStatus = document.getElementById("partySkipStatus");
function renderSkipVotes({ count, needed }) {
  if (!partySkipStatus) return;
  partySkipStatus.classList.toggle("hidden", !count);
  if (count) partySkipStatus.textContent = t("Skip-Wunsch: {count}/{needed}", { count, needed });
}

let partyModeActive = false;
let partyHeartbeatTimer = null;

// Party-Verlauf: welche Titel liefen waehrend dieser Session - rein
// clientseitig (der Host ist ohnehin die einzige Quelle von Trackwechseln),
// Grundlage fuer "Verlauf als Playlist speichern" weiter unten.
let partyHistory = [];
function trackPartyHistory() {
  if (!partyModeActive || !nowPlayingMeta || !nowPlayingMeta.file) return;
  const last = partyHistory[partyHistory.length - 1];
  if (last && last.playlist === nowPlayingMeta.playlist && last.file === nowPlayingMeta.file) return;
  partyHistory.push({
    playlist: nowPlayingMeta.playlist,
    file: nowPlayingMeta.file,
    title: nowPlayingMeta.title,
    artist: nowPlayingMeta.artist,
  });
}

let partyCoverSentFor = "";
let partyCoverSentAt = 0;
let hostEndedAt = 0;
[audioElA, audioElB].forEach((el) => el.addEventListener("ended", () => { if (el === audioEl) hostEndedAt = Date.now(); }));
function sendPartyHeartbeat() {
  if (!partyModeActive) return;
  trackPartyHistory();
  // Cover nur bei Aenderung mitschicken (party.rs behaelt es sonst) - und
  // zur Sicherheit alle 30 s erneut: ging der erste Versand verloren oder
  // kam das Cover erst spaeter dazu, haetten Gaeste sonst keins.
  const cover = nowPlayingMeta?.cover || null;
  const trackKey = `${nowPlayingMeta?.playlist || ""}::${nowPlayingMeta?.file || ""}::${cover ? cover.length : 0}`;
  const sendCover = trackKey !== partyCoverSentFor || Date.now() - partyCoverSentAt > 30000;
  if (sendCover) {
    partyCoverSentFor = trackKey;
    partyCoverSentAt = Date.now();
  }
  // Titelende: kurz noch als "laeuft" melden, bis der naechste Titel
  // startet. Bleibt es laenger beendet, ist die Wiedergabe wirklich aus.
  const justEnded = audioEl.ended && Date.now() - hostEndedAt < 5000;
  fetch("/api/party/state", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      active: true,
      playlist: nowPlayingMeta?.playlist || "",
      file: nowPlayingMeta?.file || "",
      title: nowPlayingMeta?.title || "",
      artist: nowPlayingMeta?.artist || "",
      ...(sendCover ? { cover } : {}),
      stream_url: nowPlayingMeta?.stream_url || "",
      position: audioEl.currentTime || 0,
      // Am Titelende ist das Element kurz "pausiert", bis der naechste Titel
      // geladen ist - das ist kein Anhalten, der Empfaenger soll weiterlaufen.
      playing: !audioEl.paused || justEnded,
    }),
  }).catch(() => {});
}

function setPartyMode(active) {
  partyModeActive = active;
  partyModeBtn.classList.toggle("active", active);
  partyModeBtn.textContent = active ? t("Party beenden") : t("Party starten");
  partyStatusText.textContent = active
    ? t("Aktiv – alle Geräte im WLAN hören jetzt synchron mit.")
    : t("Spielt auf allen Geräten im WLAN exakt denselben Song synchron ab.");
  partyChatSection.classList.toggle("hidden", !active);

  clearInterval(partyHeartbeatTimer);
  if (active) {
    partyHistory = [];
    partyCoverSentFor = ""; // neue Party: Cover beim ersten Takt mitschicken
    loadPartyChat();
    sendPartyHeartbeat();
    partyHeartbeatTimer = setInterval(sendPartyHeartbeat, 2000);
    showToast(t("Party-Modus gestartet"));
  } else {
    fetch("/api/party/state", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: false }),
    }).catch(() => {});
    showToast(t("Party-Modus beendet"));
  }
}

/* ===== Party-Chat ===== */
const partyChatSection = document.getElementById("partyChatSection");
const partyChatMessages = document.getElementById("partyChatMessages");
const partyChatInput = document.getElementById("partyChatInput");
const partyChatSendBtn = document.getElementById("partyChatSendBtn");
const partySaveHistoryBtn = document.getElementById("partySaveHistoryBtn");

function appendChatMessage(msg) {
  const row = document.createElement("div");
  row.className = "party-chat-msg";
  const name = document.createElement("span");
  name.className = "party-chat-msg-name";
  name.textContent = msg.name || t("Gast");
  const text = document.createElement("span");
  text.className = "party-chat-msg-text";
  text.textContent = msg.text || "";
  row.append(name, text);
  partyChatMessages.appendChild(row);
  partyChatMessages.scrollTop = partyChatMessages.scrollHeight;
}

async function loadPartyChat() {
  partyChatMessages.innerHTML = "";
  try {
    const res = await fetch("/api/party/chat");
    const data = await res.json();
    (data.messages || []).forEach(appendChatMessage);
  } catch (_) {}
}

async function sendPartyChatMessage() {
  const text = partyChatInput.value.trim();
  if (!text) return;
  partyChatInput.value = "";
  try {
    await fetch("/api/party/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
  } catch (_) {}
}
partyChatSendBtn.addEventListener("click", sendPartyChatMessage);
partyChatInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") sendPartyChatMessage();
});

/* ===== Party-Verlauf als Playlist speichern =====
   Kopiert jeden in dieser Session gespielten Track (add_track_to_playlist,
   dieselbe Kopier-Logik wie beim manuellen "Zu Playlist hinzufügen") in
   eine neue Playlist - die Originaldateien bleiben unangetastet. */
function savePartyHistoryAsPlaylist() {
  if (!partyHistory.length) {
    showToast(t("In dieser Party wurde noch nichts gespielt."));
    return;
  }
  const defaultName = t("Party vom {date}", { date: new Date().toLocaleDateString(getLanguage() === "en" ? "en-US" : "de-DE") });
  showRenameModal(defaultName, (name) => writePartyHistoryPlaylist(name), "Name der neuen Playlist:");
}

async function writePartyHistoryPlaylist(name) {
  const cleanName = (name || "").trim();
  if (!cleanName) return;

  const seen = new Set();
  const unique = partyHistory.filter((e) => {
    const key = `${e.playlist}::${e.file}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  let ok = 0;
  for (const entry of unique) {
    try {
      const res = await fetch("/api/playlists/add-track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target_playlist: cleanName,
          source_playlist: entry.playlist,
          filename: entry.file,
        }),
      });
      if (res.ok) ok++;
    } catch (_) {}
  }
  await refreshLibrary();
  showToast(t('{ok} von {total} Songs in „{name}" gespeichert', { ok, total: unique.length, name: cleanName }));
}
partySaveHistoryBtn.addEventListener("click", savePartyHistoryAsPlaylist);

partyModeBtn.addEventListener("click", () => setPartyMode(!partyModeActive));
// Track changes and pause/play should reach guests immediately, not just
// on the next 2s tick.
// Beide Player-Elemente: beim Ueberblenden tauschen sie die Rollen, vorher
// hoerte nur das erste mit. "playing" statt nur "play": erst dann laeuft der
// neue Titel wirklich, und der Empfaenger soll genau dann wechseln.
[audioElA, audioElB].forEach((el) => {
  ["play", "playing", "pause", "seeked", "loadedmetadata"].forEach((ev) =>
    el.addEventListener(ev, () => { if (el === audioEl) sendPartyHeartbeat(); })
  );
});

/* ===== Realtime bus: collaborative queue + remote hotkeys =====
   Single shared SSE connection - /guest also listens on the same
   endpoint for queue_update, so adding a song there shows up here (and
   vice versa) without polling. */
async function loadQueueOnce() {
  try {
    const res = await fetch("/api/queue");
    const data = await res.json();
    liveQueue = data.queue || [];
  } catch (_) {
    liveQueue = [];
  }
}

function handleRemoteCommand(action) {
  switch (action) {
    case "next":
      nextTrack();
      break;
    case "prev":
      prevTrack();
      break;
    case "toggle_play":
      togglePlayPause();
      break;
    case "toggle_like":
      toggleLike();
      break;
  }
}

if ("EventSource" in window) {
  const hostEvents = new EventSource("/api/events");
  hostEvents.addEventListener("queue_update", (e) => {
    try {
      liveQueue = JSON.parse(e.data).queue || [];
      renderQueuePanel();
    } catch (_) {
      // keep whatever we had
    }
  });
  hostEvents.addEventListener("participants", (e) => {
    try {
      renderParticipants(JSON.parse(e.data).participants || []);
    } catch (_) {}
  });
  hostEvents.addEventListener("remote_command", (e) => {
    try {
      handleRemoteCommand(JSON.parse(e.data).action);
    } catch (_) {
      // ignore malformed event
    }
  });
  hostEvents.addEventListener("skip_votes", (e) => {
    try {
      renderSkipVotes(JSON.parse(e.data));
    } catch (_) {}
  });
  // Mehrheit erreicht (party.rs zählt) - echter Skip auf dem Host. Kein
  // Toast/Bestätigung noetig, das war ja bereits der demokratische Wille
  // der Gaeste.
  hostEvents.addEventListener("skip_now", () => {
    if (partyModeActive) nextTrack();
  });
  hostEvents.addEventListener("chat_message", (e) => {
    try {
      appendChatMessage(JSON.parse(e.data));
    } catch (_) {}
  });
}

/* ===== Hotkeys =====
   Works whenever this browser tab is focused - a plain web page can never
   see keystrokes while unfocused/backgrounded (browser sandbox limit).
   True system-wide hotkeys (works even minimized) come from desktop.py's
   separate OS-level keyboard hook, which relays here as "remote_command"
   SSE events above - both paths end up calling the exact same functions,
   so behaviour is identical either way. Every combo is user-configurable
   (see HOTKEY_ACTIONS above) - this listener just looks up whichever
   action currently owns the pressed combo and runs it. */
document.addEventListener("keydown", (e) => {
  if (recordingActionId) return; // settings modal is capturing this keystroke instead
  // Don't hijack any combo while the user is typing in a text field.
  // `select` gehört mit dazu: ein aufgeklapptes Auswahlfeld (Sortierung,
  // Qualität, Design) wird mit den Pfeiltasten bedient - die landeten
  // vorher als Wiedergabe-Hotkey samt preventDefault, das Feld ließ sich
  // per Tastatur also gar nicht bedienen.
  const tag = (e.target.tagName || "").toLowerCase();
  if (tag === "input" || tag === "textarea" || tag === "select") return;
  if (e.target.isContentEditable) return;

  const action = HOTKEY_ACTIONS.find((a) => matchesHotkey(e, hotkeyBindings[a.id]));
  if (!action) return;
  e.preventDefault();
  action.fn();
});

/* ===== Trash (Papierkorb) ===== */
async function loadTrash() {
  let entries = [];
  try {
    const res = await fetch("/api/trash");
    const data = await res.json();
    entries = data.trash || [];
  } catch (_) {
    entries = [];
  }
  renderTrash(entries);
}

function renderTrash(entries) {
  trashTableBody.innerHTML = "";
  trashEmpty.classList.toggle("hidden", entries.length > 0);
  entries
    .slice()
    .sort((a, b) => (b.trashed_at || 0) - (a.trashed_at || 0))
    .forEach((entry) => {
      const tr = document.createElement("tr");
      tr.className = "track-row";

      const tdTitle = document.createElement("td");
      tdTitle.textContent = entry.filename.replace(/\.[^.]+$/, ""); // Endung ist nur Technik

      const tdPlaylist = document.createElement("td");
      tdPlaylist.textContent = entry.playlist;

      const tdDate = document.createElement("td");
      tdDate.textContent = entry.trashed_at
        ? new Date(entry.trashed_at * 1000).toLocaleString(getLanguage() === "en" ? "en-US" : "de-DE")
        : "—";

      const tdActions = document.createElement("td");
      tdActions.className = "trash-actions-cell";
      const restoreBtn = document.createElement("button");
      restoreBtn.className = "trash-restore-btn";
      restoreBtn.innerHTML = icon("restore");
      restoreBtn.title = t("Wiederherstellen");
      restoreBtn.addEventListener("click", () => restoreTrashEntry(entry.id));
      const deleteBtn = document.createElement("button");
      deleteBtn.className = "trash-delete-btn";
      deleteBtn.innerHTML = icon("trash");
      deleteBtn.title = t("Endgültig löschen");
      deleteBtn.addEventListener("click", () => deleteTrashEntryForever(entry.id));
      tdActions.append(restoreBtn, deleteBtn);

      tr.append(tdTitle, tdPlaylist, tdDate, tdActions);
      trashTableBody.appendChild(tr);
    });
}

async function restoreTrashEntry(id) {
  try {
    const res = await fetch(`/api/trash/${id}/restore`, { method: "POST" });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || t("Wiederherstellen fehlgeschlagen."));
    showToast(t("↩️ Titel wiederhergestellt"));
    await refreshLibrary();
    await loadTrash();
  } catch (err) {
    showToast(err.message || t("Wiederherstellen fehlgeschlagen."));
  }
}

/* ===== Duplikat-Erkennung =====
   find_duplicates (Rust) gruppiert alle Tracks der ganzen Bibliothek nach
   normalisiertem Titel+Interpret - z.B. derselbe Song, der versehentlich in
   zwei Playlists gelandet ist. Löschen nutzt denselben Weg wie ein
   normales Entfernen aus einer Playlist (Papierkorb, kein Hard-Delete). */
async function loadDuplicates() {
  let groups = [];
  try {
    const res = await fetch("/api/duplicates");
    const data = await res.json();
    groups = data.groups || [];
  } catch (_) {
    groups = [];
  }
  renderDuplicates(groups);
}

function renderDuplicates(groups) {
  duplicatesList.innerHTML = "";
  duplicatesEmpty.classList.toggle("hidden", groups.length > 0);
  groups.forEach((group) => {
    const card = document.createElement("div");
    card.className = "duplicate-group-card";
    const heading = document.createElement("div");
    heading.className = "duplicate-group-heading";
    heading.textContent = `${group.label} (${group.tracks.length}×)`;
    card.appendChild(heading);

    group.tracks.forEach((track, i) => {
      const row = document.createElement("div");
      row.className = "duplicate-track-row";
      const info = document.createElement("div");
      info.className = "duplicate-track-info";
      info.textContent = `${i === 0 ? "" : ""}${track.playlist} — ${track.file}`;
      const delBtn = document.createElement("button");
      delBtn.className = "trash-delete-btn";
      delBtn.innerHTML = icon("trash");
      delBtn.title = t("In den Papierkorb verschieben");
      delBtn.addEventListener("click", async () => {
        try {
          const res = await fetch(
            `/api/library/track/${encodeURIComponent(track.playlist)}/${encodeURIComponent(track.file)}`,
            { method: "DELETE" }
          );
          const data = await res.json();
          if (!res.ok) throw new Error(t("Löschen fehlgeschlagen."));
          if (data.trash_id) {
            showUndoToast(t("In den Papierkorb verschoben"), () => undoDelete(data.trash_id));
          } else {
            showToast(t("In den Papierkorb verschoben"));
          }
          // Duplikate-Ansicht ist nicht an currentPlaylist/currentTrackIndex
          // gebunden (kann aus jeder Playlist loeschen) - deshalb hier extra
          // gegen nowPlayingMeta pruefen, statt wie in deleteTrack() gegen
          // den Index. Sonst zeigt der Player weiter auf eine gerade
          // verschobene Datei.
          stopIfNowPlaying(track.playlist, track.file);
          await refreshLibrary();
          await loadDuplicates();
        } catch (err) {
          showToast(err.message || t("Löschen fehlgeschlagen."));
        }
      });
      row.append(info, delBtn);
      card.appendChild(row);
    });
    duplicatesList.appendChild(card);
  });
}

/* ===== Health-Check =====
   Findet verwaiste Sidecar-Dateien (Cover/Album/Interpret/Lyrics-Cache ohne
   zugehoerigen Track - z.B. nach manuellem Loeschen/Umbenennen ausserhalb
   der App) und Papierkorb-Eintraege, deren Datei physisch fehlt (Restore
   wuerde da scheitern). Rein informativ + ein "Alles bereinigen"-Knopf,
   keine Einzelauswahl - fuer den seltenen Aufraeum-Fall reicht das. */
async function loadHealthCheck() {
  healthOk.classList.add("hidden");
  healthOrphansSection.classList.add("hidden");
  healthTrashSection.classList.add("hidden");
  healthCleanupBtn.disabled = true;
  healthOrphansList.textContent = "";
  healthTrashList.textContent = "";
  let report = { orphaned_sidecars: [], broken_trash_entries: [] };
  try {
    const res = await fetch("/api/health-check");
    report = await res.json();
  } catch (_) {
    /* leerer Report - zeigt "alles sauber", ist im Zweifel harmloser als ein Fehler-Toast */
  }
  renderHealthCheck(report);
}

function renderHealthCheck(report) {
  const orphans = report.orphaned_sidecars || [];
  const brokenTrash = report.broken_trash_entries || [];
  const nothingFound = !orphans.length && !brokenTrash.length;

  healthOk.classList.toggle("hidden", !nothingFound);
  healthCleanupBtn.disabled = nothingFound;

  healthOrphansSection.classList.toggle("hidden", !orphans.length);
  healthOrphansList.textContent = "";
  orphans.forEach((o) => {
    const row = document.createElement("div");
    row.className = "stats-list-row";
    row.textContent = `${o.playlist} — ${o.filename}`;
    healthOrphansList.appendChild(row);
  });

  healthTrashSection.classList.toggle("hidden", !brokenTrash.length);
  healthTrashList.textContent = "";
  brokenTrash.forEach((t) => {
    const row = document.createElement("div");
    row.className = "stats-list-row";
    row.textContent = `${t.playlist} — ${t.filename}`;
    healthTrashList.appendChild(row);
  });
}

healthScanBtn.addEventListener("click", loadHealthCheck);
healthCleanupBtn.addEventListener("click", async () => {
  healthCleanupBtn.disabled = true;
  try {
    const res = await fetch("/api/health-check/cleanup", { method: "POST" });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || t("Bereinigen fehlgeschlagen."));
    const total = (data.removed_sidecars || 0) + (data.removed_trash_entries || 0);
    showToast(total ? t("{count} Eintrag/Einträge bereinigt", { count: total }) : t("Nichts zu bereinigen."));
    await loadHealthCheck();
  } catch (err) {
    showToast(err.message || t("Bereinigen fehlgeschlagen."));
    healthCleanupBtn.disabled = false;
  }
});

/* ===== Auto-Trim Stille (Health-Check-Erweiterung) =====
   Bewusst NICHT Teil von loadHealthCheck() oben - der laeuft automatisch
   bei jedem Oeffnen der Seite, ein ffmpeg-Scan pro Track waere dafuer zu
   langsam. Eigener Button, eigener Scan, nur auf expliziten Klick. */
function renderSilenceHits(hits) {
  silenceList.innerHTML = "";
  silenceOk.classList.toggle("hidden", hits.length > 0);
  hits.forEach((hit) => {
    const row = document.createElement("div");
    row.className = "stats-list-row";
    const label = document.createElement("span");
    label.className = "stats-list-label";
    label.textContent = `${hit.playlist} — ${hit.title}`;
    const detail = document.createElement("span");
    detail.className = "stats-list-count";
    const parts = [];
    if (hit.leading >= 0.5) parts.push(t("Anfang: {s}s", { s: hit.leading.toFixed(1) }));
    if (hit.trailing >= 0.5) parts.push(t("Ende: {s}s", { s: hit.trailing.toFixed(1) }));
    detail.textContent = parts.join(" · ");
    const trimBtn = document.createElement("button");
    trimBtn.type = "button";
    trimBtn.className = "btn-secondary";
    trimBtn.textContent = t("Trimmen");
    trimBtn.addEventListener("click", async () => {
      trimBtn.disabled = true;
      trimBtn.textContent = t("Wird getrimmt …");
      try {
        const res = await fetch("/api/health-check/silence/trim", {
          method: "POST",
          body: JSON.stringify({ playlist: hit.playlist, filename: hit.filename }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || t("Trimmen fehlgeschlagen."));
        row.remove();
        if (!silenceList.children.length) silenceOk.classList.remove("hidden");
        showUndoToast(t('Stille entfernt: „{title}"', { title: hit.title }), async () => {
          try {
            const undoRes = await fetch("/api/health-check/silence/undo", {
              method: "POST",
              body: JSON.stringify({ trashId: data.trash_id, playlist: hit.playlist, filename: hit.filename }),
            });
            if (!undoRes.ok) throw new Error();
            showToast(t("Rückgängig gemacht."));
            await refreshLibrary();
          } catch (_) {
            showToast(t("Rückgängig machen fehlgeschlagen."));
          }
        });
        await refreshLibrary();
      } catch (err) {
        showToast(err.message || t("Trimmen fehlgeschlagen."));
        trimBtn.disabled = false;
        trimBtn.textContent = t("Trimmen");
      }
    });
    row.append(label, detail, trimBtn);
    silenceList.appendChild(row);
  });
}

silenceScanBtn.addEventListener("click", async () => {
  silenceScanBtn.disabled = true;
  const origLabel = silenceScanBtn.textContent;
  silenceScanBtn.textContent = t("Scanne …");
  silenceOk.classList.add("hidden");
  silenceList.innerHTML = "";
  try {
    const res = await fetch("/api/health-check/silence");
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || t("Scan fehlgeschlagen."));
    renderSilenceHits(data.hits || []);
  } catch (err) {
    showToast(err.message || t("Scan fehlgeschlagen."));
  } finally {
    silenceScanBtn.disabled = false;
    silenceScanBtn.textContent = origLabel;
  }
});

/* ===== Lautstärke-Messung (Health-Check-Erweiterung) =====
   Wie der Stille-Scan bewusst nur auf Knopfdruck: ffmpeg muss dafür jede
   Datei einmal komplett dekodieren. Der Fortschritt kommt als Tauri-Event
   ("loudness-progress") herein, weil ein einzelner invoke() über eine
   grössere Bibliothek minutenlang wortlos hängen würde. */
const loudnessScanBtn = document.getElementById("loudnessScanBtn");
const loudnessRescanBtn = document.getElementById("loudnessRescanBtn");
const loudnessProgressWrap = document.getElementById("loudnessProgressWrap");
const loudnessProgressBar = document.getElementById("loudnessProgressBar");
const loudnessProgressLabel = document.getElementById("loudnessProgressLabel");
const loudnessStatus = document.getElementById("loudnessStatus");

function renderLoudnessSummary() {
  const count = Object.keys(loudnessGains).length;
  if (!count) {
    loudnessStatus.textContent = t("Noch nichts gemessen - bis dahin gleicht ein Kompressor grob aus.");
    return;
  }
  const values = Object.values(loudnessGains).map((e) => e.gain_db);
  const avg = values.reduce((a, b) => a + b, 0) / values.length;
  loudnessStatus.textContent = t("{count} Titel vermessen · Korrektur im Schnitt {avg} dB", {
    count,
    avg: avg.toFixed(1),
  });
}

async function runLoudnessScan(rescan) {
  loudnessScanBtn.disabled = true;
  loudnessRescanBtn.disabled = true;
  loudnessProgressWrap.classList.remove("hidden");
  loudnessProgressBar.style.width = "0%";
  loudnessProgressLabel.textContent = t("Vorbereitung …");

  let unlisten = null;
  try {
    if (window.__TAURI__) {
      unlisten = await window.__TAURI__.event.listen("loudness-progress", (e) => {
        const { done, total, file } = e.payload || {};
        const pct = total ? (done / total) * 100 : 0;
        loudnessProgressBar.style.width = `${pct}%`;
        loudnessProgressLabel.textContent = total
          ? `${done} / ${total}${file ? ` — ${file}` : ""}`
          : t("Alles bereits vermessen.");
      });
    }
    const res = await fetch("/api/health-check/loudness/scan", {
      method: "POST",
      body: JSON.stringify({ rescan: !!rescan }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || t("Messung fehlgeschlagen."));
    loudnessGains = data.gains || {};
    // Der gerade laufende Titel soll die frische Messung sofort nutzen,
    // nicht erst beim nächsten Songwechsel.
    applyReplayGainForActiveTrack(audioEl.getAttribute("src") || "");
    renderLoudnessSummary();
    showToast(
      data.failed
        ? t("{n} Titel vermessen, {f} fehlgeschlagen.", { n: data.analyzed, f: data.failed })
        : t("{n} Titel vermessen.", { n: data.analyzed })
    );
  } catch (err) {
    showToast(err.message || t("Messung fehlgeschlagen."));
  } finally {
    if (unlisten) unlisten();
    loudnessProgressWrap.classList.add("hidden");
    loudnessScanBtn.disabled = false;
    loudnessRescanBtn.disabled = false;
  }
}

loudnessScanBtn.addEventListener("click", () => runLoudnessScan(false));
loudnessRescanBtn.addEventListener("click", () => runLoudnessScan(true));

/* ===== Qualitäts-Upgrade (Health-Check-Erweiterung) =====
   Scan und Aufwerten sind bewusst getrennt: der Scan liest nur ffmpeg-
   Kopfzeilen (schnell), das Aufwerten lädt pro Titel eine komplette Datei
   neu (langsam, kostet Bandbreite) - das soll niemand aus Versehen für die
   halbe Bibliothek auslösen.

   "Alle aufwerten" läuft hier im Frontend über dieselbe Einzel-Route statt
   über einen eigenen Batch-Befehl im Backend: so bleibt jeder Titel für
   sich rückgängig machbar, und ein Fehlschlag bei einem stoppt die
   anderen nicht. */
const qualityScanBtn = document.getElementById("qualityScanBtn");
const qualityUpgradeAllBtn = document.getElementById("qualityUpgradeAllBtn");
const qualityProgressWrap = document.getElementById("qualityProgressWrap");
const qualityProgressBar = document.getElementById("qualityProgressBar");
const qualityProgressLabel = document.getElementById("qualityProgressLabel");
const qualityOk = document.getElementById("qualityOk");
const qualityList = document.getElementById("qualityList");

/* Wertet einen Titel auf und pflegt dabei seine Zeile in der Liste.
   Liefert true bei Erfolg - "Alle aufwerten" zählt damit mit. */
async function upgradeOneTrack(hit, row, btn) {
  const origLabel = btn.textContent;
  btn.disabled = true;
  btn.textContent = t("Suche …");
  try {
    const res = await fetch("/api/health-check/quality/upgrade", {
      method: "POST",
      body: JSON.stringify({
        playlist: hit.playlist,
        filename: hit.filename,
        title: hit.title,
        artist: hit.artist || "",
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || t("Aufwerten fehlgeschlagen."));
    row.remove();
    if (!qualityList.children.length) {
      qualityOk.classList.remove("hidden");
      qualityUpgradeAllBtn.classList.add("hidden");
    }
    showUndoToast(
      t('{title}: {old} → {new} kbps', { title: hit.title, old: data.old_kbps, new: data.new_kbps }),
      async () => {
        try {
          const undoRes = await fetch("/api/health-check/quality/undo", {
            method: "POST",
            body: JSON.stringify({ trashId: data.trash_id, playlist: hit.playlist, filename: hit.filename }),
          });
          if (!undoRes.ok) throw new Error();
          showToast(t("Rückgängig gemacht."));
          await refreshLibrary();
        } catch (_) {
          showToast(t("Rückgängig machen fehlgeschlagen."));
        }
      }
    );
    await refreshLibrary();
    return true;
  } catch (err) {
    showToast(err.message || t("Aufwerten fehlgeschlagen."));
    btn.disabled = false;
    btn.textContent = origLabel;
    return false;
  }
}

function renderQualityHits(hits) {
  qualityList.innerHTML = "";
  qualityOk.classList.toggle("hidden", hits.length > 0);
  qualityUpgradeAllBtn.classList.toggle("hidden", hits.length === 0);
  hits.forEach((hit) => {
    const row = document.createElement("div");
    row.className = "stats-list-row";
    const label = document.createElement("span");
    label.className = "stats-list-label";
    label.textContent = `${hit.playlist} — ${hit.title}`;
    const detail = document.createElement("span");
    detail.className = "stats-list-count";
    detail.textContent = `${hit.kbps} kbps`;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn-secondary";
    btn.textContent = t("Bessere Quelle suchen");
    btn.addEventListener("click", () => upgradeOneTrack(hit, row, btn));
    row.append(label, detail, btn);
    // Für "Alle aufwerten": Zeile und ihr Button müssen später wieder
    // auffindbar sein, ohne die Trefferliste ein zweites Mal zu führen.
    row._qualityHit = { hit, btn };
    qualityList.appendChild(row);
  });
}

qualityScanBtn.addEventListener("click", async () => {
  qualityScanBtn.disabled = true;
  qualityUpgradeAllBtn.classList.add("hidden");
  qualityOk.classList.add("hidden");
  qualityList.innerHTML = "";
  qualityProgressWrap.classList.remove("hidden");
  qualityProgressBar.style.width = "0%";
  qualityProgressLabel.textContent = t("Vorbereitung …");

  let unlisten = null;
  try {
    if (window.__TAURI__) {
      unlisten = await window.__TAURI__.event.listen("bitrate-progress", (e) => {
        const { done, total, file } = e.payload || {};
        qualityProgressBar.style.width = `${total ? (done / total) * 100 : 0}%`;
        qualityProgressLabel.textContent = `${done} / ${total}${file ? ` — ${file}` : ""}`;
      });
    }
    const res = await fetch("/api/health-check/quality");
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || t("Scan fehlgeschlagen."));
    renderQualityHits(data.hits || []);
  } catch (err) {
    showToast(err.message || t("Scan fehlgeschlagen."));
  } finally {
    if (unlisten) unlisten();
    qualityProgressWrap.classList.add("hidden");
    qualityScanBtn.disabled = false;
  }
});

qualityUpgradeAllBtn.addEventListener("click", async () => {
  // Reihen erst einsammeln: upgradeOneTrack entfernt erfolgreiche Zeilen
  // aus dem DOM, eine Live-HTMLCollection würde darunter wegrutschen.
  const rows = [...qualityList.children].filter((r) => r._qualityHit);
  if (!rows.length) return;
  qualityScanBtn.disabled = true;
  qualityUpgradeAllBtn.disabled = true;
  qualityProgressWrap.classList.remove("hidden");
  let done = 0;
  let ok = 0;
  for (const row of rows) {
    const { hit, btn } = row._qualityHit;
    qualityProgressBar.style.width = `${(done / rows.length) * 100}%`;
    qualityProgressLabel.textContent = `${done} / ${rows.length} — ${hit.title}`;
    if (await upgradeOneTrack(hit, row, btn)) ok++;
    done++;
  }
  qualityProgressBar.style.width = "100%";
  qualityProgressWrap.classList.add("hidden");
  qualityScanBtn.disabled = false;
  qualityUpgradeAllBtn.disabled = false;
  showToast(t("{ok} von {total} aufgewertet.", { ok, total: rows.length }));
});

async function deleteTrashEntryForever(id) {
  showConfirmModal(
    t("Endgültig löschen?"),
    t("Diese Datei wird unwiderruflich gelöscht und kann nicht wiederhergestellt werden."),
    async () => {
      try {
        const res = await fetch(`/api/trash/${id}`, { method: "DELETE" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || t("Löschen fehlgeschlagen."));
        showToast(t("Endgültig gelöscht"));
        await loadTrash();
      } catch (err) {
        showToast(err.message || t("Löschen fehlgeschlagen."));
      }
    }
  );
}

/* ===== Sprachwechsel =====
   applyStaticI18n() in i18n.js kann nur Elemente umschreiben, die ein
   data-i18n-Attribut tragen - also alles, was fest im HTML steht. Jede
   Liste, die player.js selbst zusammenbaut, hat ihre Texte dagegen beim
   Bauen ueber t() eingesetzt: Titelzeilen ("Unbekannter Interpret", die
   Kurzinfos der Knoepfe), Karten, die Seitenleiste, Verlauf, Stimmungen,
   Warteschlange. Die blieben nach einem Sprachwechsel in der alten
   Sprache stehen, bis sie zufaellig aus einem anderen Grund neu gebaut
   wurden - seit der virtualisierten Liste sogar mitten im Scrollen
   gemischt, weil neu entstehende Zeilen schon die neue Sprache trugen.

   i18n.js meldet den Wechsel bereits per Ereignis; bisher hoerte nur die
   Sprachumschaltung selbst darauf. Hier wird alles Dynamische neu
   aufgebaut - der Nutzer wechselt die Sprache hoechstens ein paar Mal,
   der Preis dafuer ist also egal. */
document.addEventListener("i18n-changed", () => {
  renderSidebar();
  if (library.length) {
    renderHome();
    renderLibraryGrid();
  }
  if (currentPlaylist) {
    playlistTrackCount.textContent = t("{count} Titel", { count: currentPlaylist.tracks.length });
    renderTrackTable();
  }
  if (currentView === "history") renderHistory();
  if (currentView === "stats") renderStats();
  // Player-Leiste: der Interpret kann "Unbekannter Interpret" sein.
  if (nowPlayingMeta) {
    pbArtist.textContent = nowPlayingMeta.artist || t("Unbekannter Interpret");
  }
  renderQueuePanel();
  renderEqAll();
  // Die Mehrfachauswahl-Leiste haengt an einer Zaehlung und wechselt ihre
  // Beschriftung je nach Zustand ("Alle auswählen" / "Auswahl aufheben") -
  // applyStaticI18n() setzt dort stur den Ausgangstext ein und wuesste vom
  // Zustand nichts. Läuft nach jenem, gewinnt also.
  updateBulkEditBar();
});

/* ===== Init ===== */
// Letzte Lautstärke wiederherstellen - vorher stand sie bei jedem Start auf 80 %.
applyVolume(loadSavedVolume(), { save: false });
loadQueueOnce();
loadLibrary();
// Gemessene ReplayGain-Werte einmal einlesen, bevor der erste Titel läuft.
loadLoudnessGains().then(renderLoudnessSummary);
