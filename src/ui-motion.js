/* ===== Einheitliches Einblenden =====
   Bisher bekam nur eine Handvoll fest eingetragener Bereiche eine
   Animation - alles andere sprang hart herein. Diese Datei gibt JEDEM
   Element dieselbe kurze Einblendung, wenn es
     - per JS neu eingefuegt wird und schwebt (Menue, Blatt, Hinweis), oder
     - im Inhalt von .hidden auf sichtbar wechselt (aufklappende Bereiche).
   Elemente mit eigener Animation/Transition behalten ihre (die laufen
   ueber ui-system.css ohnehin im selben Takt). "Weniger Bewegung" aus. */
(function () {
  "use strict";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  // Hat eigene Bewegung oder wird schon von anim.js/CSS betreut
  const SKIP = ".view-section, .st-in, .rv, .rv-in, .ui-enter, .ui-pop, .reson-sheet, .np-full, " +
    ".modal-overlay, .downloader-overlay, .lyrics-overlay, .visualizer-overlay, .video-overlay, " +
    ".dropzone-overlay, .mobile-more-sheet, .queue-panel, .eq-popover, .sidebar-tool-popover, " +
    ".player-toast, .undo-toast, .burst-dot, .player-bar-anchor, .mobile-tabbar, svg, svg *";

  const hasOwnMotion = (el) => {
    const s = getComputedStyle(el);
    if (s.animationName && s.animationName !== "none") return true;
    return /opacity|transform|all/.test(s.transitionProperty) && parseFloat(s.transitionDuration) > 0.05 &&
      !el.matches("button, [role=button], .nav-item, .card, .track-row, .playlist-item");
  };

  /* Bilder: erst zeigen, wenn sie geladen sind - dann weich einblenden
     statt Zeile fuer Zeile aufzuploppen. */
  const IMG_SKIP = "#pbCover, .np-full img, .setup img, .brand img, .ic, [data-no-fade]";
  function watchImg(img) {
    if (reduced.matches || img.complete || img.matches(IMG_SKIP) || !img.getAttribute("src")) return;
    img.classList.add("ui-img-wait");
    const done = (ok) => {
      img.classList.remove("ui-img-wait");
      if (ok) {
        img.classList.add("ui-img-in");
        img.addEventListener("animationend", () => img.classList.remove("ui-img-in"), { once: true });
      }
    };
    img.addEventListener("load", () => done(true), { once: true });
    img.addEventListener("error", () => done(false), { once: true });
    setTimeout(() => img.classList.remove("ui-img-wait"), 4000); // nie dauerhaft unsichtbar
  }
  function scanImgs(node) {
    if (node.tagName === "IMG") watchImg(node);
    else if (node.querySelectorAll) node.querySelectorAll("img").forEach(watchImg);
  }

  function play(el, cls) {
    if (reduced.matches || !(el instanceof HTMLElement) || el.matches(SKIP) || !el.isConnected) return;
    if (hasOwnMotion(el)) return;
    el.classList.add(cls);
    el.addEventListener("animationend", () => el.classList.remove(cls), { once: true });
    setTimeout(() => el.classList.remove(cls), 600);
  }

  function isFloating(el) {
    const s = getComputedStyle(el);
    return (s.position === "fixed" || s.position === "absolute") && (parseInt(s.zIndex, 10) || 0) >= 50;
  }

  let added = [];
  let shown = [];
  let queued = false;
  function flush() {
    queued = false;
    const a = added;
    const b = shown;
    added = [];
    shown = [];
    const groups = new Map();
    a.forEach((el) => {
      if (!el.isConnected || el.offsetParent === null) return;
      if (isFloating(el)) return play(el, "ui-pop");
      const p = el.parentElement;
      if (!p) return;
      if (!groups.has(p)) groups.set(p, []);
      groups.get(p).push(el);
    });
    // Listen/Raster, die neu aufgebaut werden: nacheinander einblenden.
    // Was anim.js schon betreut (.st-in), bleibt dort.
    groups.forEach((kids, p) => {
      if (kids.length < 3 || p === document.body || p.matches(SKIP) || p.closest(".setup, #trackTableBody, [contenteditable]")) return;
      const r = p.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return; // nicht im Bild
      let i = 0;
      kids.forEach((el) => {
        if (el.classList.contains("st-in") || el.matches(SKIP) || hasOwnMotion(el)) return;
        el.style.setProperty("--ui-i", String(Math.min(i++, 16)));
        play(el, "ui-stagger");
      });
    });
    b.forEach((el) => {
      if (!el.isConnected || el.offsetParent === null) return;
      if (isFloating(el)) play(el, "ui-pop");
      else if (el.offsetHeight < 600) play(el, "ui-enter"); // keine ganzen Seiten
    });
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(flush); } };

  new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === "childList") {
        for (const n of m.addedNodes) if (n.nodeType === 1) { added.push(n); scanImgs(n); }
      } else if (m.attributeName === "src") {
        if (m.target.tagName === "IMG") watchImg(m.target);
      } else if (m.attributeName === "class") {
        const el = m.target;
        const was = m.oldValue || "";
        if (/\bhidden\b/.test(was) && !el.classList.contains("hidden")) shown.push(el);
      }
    }
    if (added.length || shown.length) queue();
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "src"], attributeOldValue: true });
  document.querySelectorAll("img").forEach(watchImg);

  /* Zahlen, die sich aendern (Titelanzahl, Zaehler): kurz aufleuchten */
  const BUMP = ".playlist-count, .track-count, .badge, .count, [data-count]";
  new MutationObserver((list) => {
    if (reduced.matches) return;
    for (const m of list) {
      const el = m.target.nodeType === 3 ? m.target.parentElement : m.target;
      if (el && el.matches && el.matches(BUMP) && el.offsetParent !== null) {
        el.classList.remove("ui-bump");
        void el.offsetWidth;
        el.classList.add("ui-bump");
      }
    }
  }).observe(document.body, { characterData: true, subtree: true, childList: false });
})();
