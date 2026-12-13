/* ===== Layout: echte Hoehen statt geschaetzter Pixel =====
   Vorher stand die Hoehe der Player-Leiste an vielen Stellen fest im CSS
   (76, 80, 82, 96, 160, 185 px) - je nach Fenstergroesse passte eine davon
   nicht, und Inhalt rutschte unter die Leiste oder es blieb eine Luecke.
   Jetzt wird gemessen: Player-Leiste und Tab-Leiste melden ihre echte
   Hoehe als CSS-Variablen, ui-system.css rechnet nur noch damit.
     --pb-real      Hoehe der Player-Leiste (0, wenn ausgeblendet)
     --tabbar-real  Hoehe der Handy-Tab-Leiste (0 am PC)
     --vh-real      sichtbare Fensterhoehe (Handy-Tastatur beruecksichtigt) */
(function () {
  "use strict";
  const root = document.documentElement;
  const set = (name, px) => {
    const v = Math.max(0, Math.round(px)) + "px";
    if (root.style.getPropertyValue(name) !== v) root.style.setProperty(name, v);
  };
  const shown = (el) => {
    if (!el) return false;
    const s = getComputedStyle(el);
    return s.display !== "none" && s.visibility !== "hidden" && !el.classList.contains("player-hidden") && !el.classList.contains("hidden");
  };

  let raf = 0;
  function measure() {
    raf = 0;
    const anchor = document.querySelector(".player-bar-anchor");
    const bar = anchor && anchor.querySelector(".player-bar");
    const tab = document.querySelector(".mobile-tabbar");
    set("--pb-real", shown(anchor) && bar ? bar.getBoundingClientRect().height : 0);
    set("--tabbar-real", shown(tab) ? tab.getBoundingClientRect().height : 0);
    set("--vh-real", window.visualViewport ? window.visualViewport.height : window.innerHeight);
    root.classList.toggle("has-player", shown(anchor) && !!bar);
  }
  const schedule = () => { if (!raf) raf = requestAnimationFrame(measure); };

  function watch() {
    const ro = "ResizeObserver" in window ? new ResizeObserver(schedule) : null;
    [".player-bar-anchor", ".player-bar-anchor .player-bar", ".mobile-tabbar"].forEach((sel) => {
      const el = document.querySelector(sel);
      if (!el) return;
      if (ro) ro.observe(el);
      new MutationObserver(schedule).observe(el, { attributes: true, attributeFilter: ["class", "style", "hidden"] });
    });
    window.addEventListener("resize", schedule, { passive: true });
    if (window.visualViewport) window.visualViewport.addEventListener("resize", schedule, { passive: true });
    measure();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watch);
  else watch();
})();
