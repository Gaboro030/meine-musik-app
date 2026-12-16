/* ===== Bewegung in der ganzen App =====
   Ein Ort fuer die "Lebendigkeit", ohne die einzelnen Bausteine anzufassen:
   - Listen/Raster blenden nacheinander ein, sobald sie (neu) gefuellt werden
     (Titel, Playlists, Warteschlange, Smart-Playlists, Blaetter, Menues ...).
   - Abschnitte gleiten beim Scrollen herein, wenn sie zum ersten Mal ins
     Bild kommen.
   - Titelwechsel: Cover und Text der Player-Leiste (und des Vollbild-
     Players) wechseln mit Bewegung statt hart.
   - Karten neigen sich am PC leicht zur Maus (3D), heben sich beim Ueberfahren.
   - Laufender Titel: kleine Equalizer-Balken statt des Dreiecks; html
     traegt dafuer .is-playing.
   Alles nur transform/opacity, damit es auch am Handy fluessig bleibt.
   "Weniger Bewegung" im System schaltet alles ab. */
(function () {
  "use strict";
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const fine = matchMedia("(pointer: fine)");
  const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";

  /* ---------- Laeuft gerade Musik? (fuer die Equalizer-Balken) ---------- */
  const syncPlaying = () => {
    const a = typeof audioEl !== "undefined" ? audioEl : null;
    root.classList.toggle("is-playing", !!(a && !a.paused));
  };
  if (typeof audioEl !== "undefined") ["play", "pause", "ended", "emptied"].forEach((ev) => audioEl.addEventListener(ev, syncPlaying));

  /* ---------- Nacheinander einblenden ----------
     Kinder dieser Behaelter bekommen beim Einfuegen ihre Position (--i)
     und eine kurze Einblend-Animation. Die ersten 24 versetzt, der Rest
     kommt gemeinsam - lange Listen sollen nicht ewig nachlaufen. */
  // Bewusst NICHT die Blatt-Inhalte (.rs-body, .te-body): die bauen sich bei
  // jeder Eingabe neu auf und wuerden dann bei jedem Tastendruck flackern.
  const STAGGER = [
    "#trackTableBody", "#playlistList", ".fy-grid", ".sp-cards", ".mood-grid", "#queuePanelBody",
    ".sp-list", ".rs-grid", ".np-full-menu-card", ".pb-more-list", ".sh-list", "#libraryGrid",
    "#historyList", "#searchSongsGrid", "#searchPlaylistsGrid", ".add-to-playlist-menu", ".mobile-more-card",
  ].join(",");
  const MAX = 24;
  // Ein Behaelter, der gerade erst eingeblendet hat (z. B. Filter beim
  // Tippen), zeigt neue Eintraege sofort - sonst wackelt die Liste.
  const lastRun = new WeakMap();
  function stagger(el) {
    if (reduced.matches || !(el instanceof HTMLElement)) return;
    const parent = el.parentElement;
    if (!parent || !parent.matches(STAGGER)) return;
    // Auch versteckt eingefuegte Eintraege (Ansicht wird erst danach
    // gezeigt) bekommen die Animation - sie laeuft dann sichtbar an.
    if (el.classList.contains("st-in") || !el.isConnected || el.hasAttribute("data-no-fade")) return;
    const now = performance.now();
    const prev = lastRun.get(parent);
    // Neuer Schub kurz nach dem letzten: nur ueberspringen, wenn die zuvor
    // eingeblendeten Eintraege noch stehen (es kommt nur etwas dazu, z. B.
    // beim Tippen im Filter). Wurde die Liste komplett ersetzt (zweiter
    // Aufbau beim Oeffnen), gilt der neue Schub als erster.
    if (prev && now - prev.t > 120 && now - prev.t < 700 && prev.el.isConnected) return;
    if (!prev || now - prev.t >= 120 || !prev.el.isConnected) lastRun.set(parent, { t: now, el });
    const i = Array.prototype.indexOf.call(parent.children, el);
    el.style.setProperty("--i", String(Math.min(i, MAX)));
    el.classList.add("st-in");
    el.addEventListener("animationend", () => el.classList.remove("st-in"), { once: true });
  }
  let pending = [];
  let queued = false;
  new MutationObserver((list) => {
    for (const m of list) for (const n of m.addedNodes) if (n.nodeType === 1) pending.push(n);
    if (queued) return;
    queued = true;
    // setTimeout statt requestAnimationFrame: rAF steht still, solange das
    // Fenster verdeckt ist - die Eintraege sollen trotzdem markiert werden.
    setTimeout(() => {
      queued = false;
      const batch = pending;
      pending = [];
      batch.forEach(stagger);
    }, 0);
  }).observe(document.body, { childList: true, subtree: true });

  /* ---------- Abschnitte beim Scrollen ---------- */
  if ("IntersectionObserver" in window) {
    const seen = new WeakSet();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        const el = e.target;
        if (e.isIntersecting) {
          if (el.classList.contains("rv")) {
            el.classList.remove("rv");
            el.classList.add("rv-in");
            el.addEventListener("animationend", () => el.classList.remove("rv-in"), { once: true });
          }
          io.unobserve(el);
        } else if (!seen.has(el)) {
          // Erst beim ersten Nicht-Sichtbar-Melden verstecken: was schon im
          // Bild ist, soll nie aufblinken.
          el.classList.add("rv");
        }
        seen.add(el);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.04 });
    const watch = () => {
      if (reduced.matches) return;
      document.querySelectorAll("#homeView .home-section, #homeView #discoverArtistRows > *, .playlist-recs, #statsView .stats-card")
        .forEach((el) => { if (!seen.has(el)) io.observe(el); });
    };
    watch();
    document.addEventListener("reson-library-changed", () => setTimeout(watch, 50));
    new MutationObserver(() => { clearTimeout(watch.t); watch.t = setTimeout(watch, 120); })
      .observe(document.getElementById("homeView") || document.body, { childList: true, subtree: false });
  }

  /* ---------- Titelwechsel in der Player-Leiste ---------- */
  const pbTitleEl = document.getElementById("pbTitle");
  const pbArtistEl = document.getElementById("pbArtist");
  const pbCoverEl = document.getElementById("pbCover");
  let lastTitle = pbTitleEl ? pbTitleEl.textContent : "";
  let dir = 1;
  // Zurueck-Knopf: neuer Titel kommt von links
  document.addEventListener("click", (e) => {
    if (e.target.closest("#pbPrev, #npFullPrev")) dir = -1;
    else if (e.target.closest("#pbNext, #npFullNext")) dir = 1;
  }, true);
  if (pbTitleEl) new MutationObserver(() => {
    const t = pbTitleEl.textContent;
    if (t === lastTitle) return;
    lastTitle = t;
    if (reduced.matches || document.hidden) return;
    // Einstellungen > Player-Leiste > Animationen > Titelwechsel
    if (window.ResonPlayerStyle && !window.ResonPlayerStyle.titleAnim) return;
    const d = dir;
    dir = 1;
    const opt = { duration: 460, easing: EASE };
    [pbTitleEl, pbArtistEl].forEach((el, k) => el && el.animate(
      [{ opacity: 0, transform: `translateX(${18 * d}px)` }, { opacity: 1, transform: "none" }],
      Object.assign({}, opt, { delay: k * 40 })
    ));
    if (pbCoverEl) pbCoverEl.animate(
      [{ opacity: 0.2, transform: `scale(0.82) rotate(${-6 * d}deg)` }, { opacity: 1, transform: "none" }],
      { duration: 520, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)" }
    );
    // Vollbild-Player offen: Cover gleitet zur Seite herein
    const full = document.getElementById("npFull");
    if (full && !full.classList.contains("hidden") && !full.classList.contains("opening")) {
      const art = full.querySelector(full.classList.contains("lyrics-mode") ? "#npFullMiniCover" : ".np-full-cover");
      if (art) art.animate([{ opacity: 0, transform: `translateX(${40 * d}px) scale(0.96)` }, { opacity: 1, transform: "none" }], { duration: 520, easing: EASE });
      ["npFullTitle", "npFullArtist"].forEach((id, k) => {
        const el = document.getElementById(id);
        if (el) el.animate([{ opacity: 0, transform: `translateY(10px)` }, { opacity: 1, transform: "none" }], { duration: 420, delay: 60 + k * 40, easing: EASE, fill: "backwards" });
      });
    }
  }).observe(pbTitleEl, { childList: true, characterData: true, subtree: true });

  /* ---------- Karten neigen sich zur Maus (nur PC) ---------- */
  const TILT = ".card, .sp-card, .fy-tile, .mood-card";
  let tiltEl = null;
  let tiltRaf = 0;
  let tiltEv = null;
  function applyTilt() {
    tiltRaf = 0;
    if (!tiltEl || !tiltEv) return;
    const r = tiltEl.getBoundingClientRect();
    const x = (tiltEv.clientX - r.left) / r.width - 0.5;
    const y = (tiltEv.clientY - r.top) / r.height - 0.5;
    const max = tiltEl.matches(".fy-tile") ? 3 : 6;
    tiltEl.style.setProperty("--ry", `${(x * max).toFixed(2)}deg`);
    tiltEl.style.setProperty("--rx", `${(-y * max).toFixed(2)}deg`);
    tiltEl.style.setProperty("--mx", `${((x + 0.5) * 100).toFixed(1)}%`);
    tiltEl.style.setProperty("--my", `${((y + 0.5) * 100).toFixed(1)}%`);
  }
  document.addEventListener("pointermove", (e) => {
    if (!fine.matches || reduced.matches || e.pointerType !== "mouse") return;
    const el = e.target.closest && e.target.closest(TILT);
    if (el !== tiltEl) {
      if (tiltEl) {
        tiltEl.classList.remove("tilting");
        tiltEl.style.removeProperty("--rx");
        tiltEl.style.removeProperty("--ry");
      }
      tiltEl = el;
      if (el) el.classList.add("tilting");
    }
    tiltEv = e;
    if (tiltEl && !tiltRaf) tiltRaf = requestAnimationFrame(applyTilt);
  }, { passive: true });

  syncPlaying();
})();
