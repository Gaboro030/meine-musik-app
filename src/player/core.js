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

/* ===== Vorschaubilder =====
   YouTube liefert 1280x720/720x404, die Karten zeigen rund 150 Pixel:
   entpackt sind das 1,1 MB je Bild statt 0,2. Bei hoher Pixeldichte (Handy,
   Windows-Skalierung) bleibt das grosse Bild, sonst waere es unscharf. */
function kartenBild(url) {
  if (!url || devicePixelRatio > 1.25) return url;
  return url.replace(/^(https:\/\/i\d*\.ytimg\.com\/vi\/[\w-]+)\/(?:hq720|maxresdefault|sddefault|hqdefault)\.jpg.*$/, "$1/mqdefault.jpg");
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

