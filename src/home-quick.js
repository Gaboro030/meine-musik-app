/* ===== Startseite: Filter-Chips und Schnellzugriff =====
   Fuer das gruene Streaming-Theme (theme-styles.css blendet es nur dort
   ein): oben eine Reihe Chips, die zu den Abschnitten der Startseite
   springen, darunter ein 2-Spalten-Raster kompakter Kacheln mit den
   ersten acht Playlists (Reihenfolge wie in der Seitenleiste - die laesst
   sich per Ziehen ordnen). Eigene Gestaltung, keine fremden Symbole. */
(function () {
  "use strict";
  const home = document.getElementById("homeView");
  if (!home) return;
  const head = home.querySelector(".library-heading-row");
  const tr = (s, v) => (window.t ? window.t(s, v) : s);

  const chips = document.createElement("div");
  chips.className = "hq-chips";
  chips.setAttribute("role", "tablist");
  chips.setAttribute("aria-label", tr("Abschnitte"));
  const grid = document.createElement("div");
  grid.className = "hq-grid";
  if (head) head.after(chips, grid);
  else home.prepend(chips, grid);

  function renderGrid() {
    grid.textContent = "";
    const lib = typeof library !== "undefined" ? library : [];
    lib.slice(0, 8).forEach((pl, idx) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "hq-tile";
      b.title = pl.name;
      const img = document.createElement("img");
      img.alt = "";
      img.loading = "lazy";
      if (typeof applyPlaylistCover === "function") applyPlaylistCover(img, pl);
      const name = document.createElement("span");
      name.textContent = pl.name;
      b.append(img, name);
      b.addEventListener("click", () => { if (typeof selectPlaylist === "function") selectPlaylist(idx); });
      grid.append(b);
    });
    grid.hidden = !lib.length;
  }

  let active = "all";
  function renderChips() {
    chips.textContent = "";
    const sections = [...home.querySelectorAll(".home-section:not(.hidden)")]
      .map((s) => ({ s, t: (s.querySelector(".home-section-title") || {}).textContent }))
      .filter((x) => x.t && x.t.trim());
    const mk = (key, label, target) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "hq-chip";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(key === active));
      b.textContent = label;
      b.addEventListener("click", () => {
        active = key;
        chips.querySelectorAll(".hq-chip").forEach((c) => c.setAttribute("aria-selected", String(c === b)));
        const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (target) target.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
        else (document.querySelector(".app-shell") || home).scrollTo({ top: 0, behavior: smooth ? "smooth" : "auto" });
      });
      chips.append(b);
    };
    mk("all", tr("Alle"), null);
    sections.forEach((x, i) => mk("s" + i, x.t.trim(), x.s));
  }

  const render = () => { renderGrid(); renderChips(); };
  document.addEventListener("reson-library-changed", () => setTimeout(render, 60));
  document.addEventListener("i18n-changed", render);
  // Abschnitte erscheinen/verschwinden (Daily Mix, Stimmungen ...)
  // Nur die Abschnitte selbst beobachten (nicht deren Inhalt) - sonst
  // loesten die Animations-Klassen der Chips eine Endlosschleife aus.
  let lastKey = "";
  const sectionObs = new MutationObserver(() => {
    const key = [...home.querySelectorAll(".home-section")].map((s) => (s.classList.contains("hidden") ? 0 : 1)).join("");
    if (key === lastKey) return;
    lastKey = key;
    clearTimeout(render.t);
    render.t = setTimeout(renderChips, 150);
  });
  home.querySelectorAll(".home-section").forEach((s) => sectionObs.observe(s, { attributes: true, attributeFilter: ["class"] }));
  // Reihenfolge der Seitenleiste geaendert
  const side = document.getElementById("playlistList");
  if (side) new MutationObserver(() => { clearTimeout(renderGrid.t); renderGrid.t = setTimeout(renderGrid, 100); })
    .observe(side, { childList: true });
  setTimeout(render, 400);

  /* ---------- Reiter "Suche" und Profilbild (Handy, theme-styles.css) ---------- */
  const root = document.documentElement;
  const input = document.getElementById("searchInput");
  const tabSearch = document.getElementById("tabSearch");
  const moreBtn = document.getElementById("mobileMoreBtn");
  const setSearch = (on) => {
    root.classList.toggle("search-open", on);
    if (tabSearch) tabSearch.classList.toggle("active", on);
    document.querySelectorAll(".mobile-tabbar .tabbar-item[data-view]").forEach((b) => {
      if (on) b.classList.remove("active");
    });
  };
  if (tabSearch && input) {
    tabSearch.addEventListener("click", () => {
      const dl = document.getElementById("downloaderOverlay");
      if (dl && !dl.classList.contains("hidden") && typeof closeDownloaderOverlay === "function") closeDownloaderOverlay({ silent: true });
      if (typeof currentView !== "undefined" && typeof showView === "function" && !["home", "library", "playlist"].includes(currentView)) showView("home");
      setSearch(true);
      const sc = document.querySelector(".app-shell");
      if (sc) sc.scrollTo({ top: 0, behavior: "smooth" });
      setTimeout(() => input.focus(), 60);
    });
    input.addEventListener("blur", () => { setTimeout(() => { if (!input.value.trim()) setSearch(false); }, 150); });
    // Ein anderer Reiter beendet die Suche
    document.querySelectorAll(".mobile-tabbar .tabbar-item:not(.tabbar-search)").forEach((b) =>
      b.addEventListener("click", () => { if (!input.value.trim()) setSearch(false); }));
  }
  const profile = document.getElementById("profileBtn");
  const initial = document.getElementById("profileInitial");
  const paintInitial = () => {
    let n = "";
    try { n = (JSON.parse(localStorage.getItem("friendsIdentity") || "null") || {}).name || ""; } catch (_) {}
    if (initial) initial.textContent = (n.trim()[0] || "R").toUpperCase();
    const ma = document.getElementById("moreAvatar"), mn = document.getElementById("moreName");
    if (ma) ma.textContent = (n.trim()[0] || "R").toUpperCase();
    if (mn) mn.textContent = n.trim() || "Reson";
  };
  paintInitial();
  document.addEventListener("i18n-changed", paintInitial);
  if (profile && moreBtn) profile.addEventListener("click", () => moreBtn.click());
  /* Glaslinse unter dem aktiven Reiter: gleitet beim Wechsel federnd zum
     neuen Reiter (nur Glas-Themes zeigen sie, theme-styles.css). */
  const lens = document.querySelector(".mobile-tabbar .tab-lens");
  function placeLens() {
    if (!lens || !lens.parentElement) return;
    const bar = lens.parentElement;
    const on = bar.querySelector(".tabbar-item.active:not(.tabbar-search)");
    if (!on || !on.offsetWidth) { lens.style.opacity = "0"; return; }
    lens.style.opacity = "1";
    lens.style.width = on.offsetWidth + "px";
    lens.style.height = on.offsetHeight + "px";
    lens.style.transform = `translate(${on.offsetLeft}px, ${on.offsetTop}px)`;
  }
  if (lens) {
    new MutationObserver(() => requestAnimationFrame(placeLens))
      .observe(lens.parentElement, { attributes: true, subtree: true, attributeFilter: ["class"] });
    addEventListener("resize", () => requestAnimationFrame(placeLens));
    new MutationObserver(() => requestAnimationFrame(placeLens)).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    setTimeout(placeLens, 500);
  }

  /* Symbole je Theme: Klarglas nutzt Doppel-Dreiecke fuer Zurueck/Weiter */
  const SEEK = [["npFullPrev", "prev", "seek-prev"], ["npFullNext", "next", "seek-next"], ["pbPrev", "prev", "seek-prev"], ["pbNext", "next", "seek-next"]];
  function swapIcons() {
    const glass = (root.dataset.themeName || "").startsWith("glass-");
    SEEK.forEach(([id, normal, alt]) => {
      const el = document.getElementById(id);
      const want = glass ? alt : normal;
      if (!el || el.dataset.icon === want) return;
      el.dataset.icon = want;
      const old = el.querySelector(":scope > svg.ic");
      if (old) old.remove();
      if (window.hydrateIcons) window.hydrateIcons(el.parentElement);
    });
    requestAnimationFrame(placeLens);
  }
  new MutationObserver(swapIcons).observe(root, { attributes: true, attributeFilter: ["data-theme-name"] });
  swapIcons();

  // Glas-Themes: zusammengeschrumpfte Tab-Leiste klappt beim Antippen auf
  const tabbar = document.getElementById("mobileTabbar");
  if (tabbar) tabbar.addEventListener("click", () => {
    if (document.body.classList.contains("mobile-bars-hidden")) document.body.classList.remove("mobile-bars-hidden");
  }, true);
})();
