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
  document.querySelectorAll(".nav-item[data-view], #qrToggleBtn, #syncToggleBtn").forEach((el) => el.classList.remove("active"));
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
  qrToggleBtn.classList.toggle("active", currentView === "friends");
  document.getElementById("syncToggleBtn")?.classList.toggle("active", currentView === "devices");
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

