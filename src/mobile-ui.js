/* ===== Mobile: hide bottom UI while scrolling down, bring it back on
   scroll up =====
   On the phone layout (MOBILE LAYOUT 2.0 in styles.css) the action dock,
   round "add music" button and player bar are all fixed at the bottom of
   the screen at once - a lot of a small screen permanently spent on
   controls. This hides them while the user is actively scrolling down
   through a list and brings them right back on scroll-up or at the top/
   bottom of the page. Desktop is untouched - the CSS class this toggles
   only has an effect inside the max-width:900px media query.

   Rewritten to not depend on a single scroll source: some WebViews don't
   fire (or heavily throttle) `scroll` events on the actual scrolling
   element during inertial touch scrolling, which made the previous
   version silently do nothing on a real device. This tracks touch
   movement directly (immune to that - it doesn't need the browser to ever
   fire a scroll event) and ALSO listens to both window- and container-
   level `scroll` as a fallback for non-touch input. */
(function () {
  "use strict";
  /* "Mehr" in der Tab-Leiste: Sheet mit den selteneren Ansichten. Die
     Eintraege sind nav-item[data-view] (player.js schaltet die Ansicht),
     hier nur auf/zu. Zurueck-Geste schliesst es ueber back-nav.js. */
  const moreBtn = document.getElementById("mobileMoreBtn");
  const moreSheet = document.getElementById("mobileMoreSheet");
  if (moreBtn && moreSheet) {
    moreBtn.addEventListener("click", () => moreSheet.classList.toggle("hidden"));
    moreSheet.addEventListener("click", (e) => {
      const item = e.target.closest(".nav-item");
      if (e.target === moreSheet || item) moreSheet.classList.add("hidden");
      // Erst nach diesem Klick: der allgemeine "Klick daneben"-Schliesser
      // der Werkzeug-Popover (Design) saehe ihn sonst noch und machte das
      // eben geoeffnete Popover sofort wieder zu.
      if (item && item.dataset.moreClick) {
        const ziel = document.getElementById(item.dataset.moreClick);
        setTimeout(() => ziel.click(), 0);
      }
    });
  }

  const scroller = document.querySelector(".content-scroll");
  if (!scroller) return;

  // "and (pointer: coarse)" ist Absicht, nicht nur eine Optimierung: ein
  // Desktop-Fenster im Vollbild auf einem Hochkant-2.-Monitor faellt CSS-
  // breitentechnisch genauso unter 900px, wird aber mit der Maus bedient.
  // Ohne die Pointer-Bedingung griff hier (und in den identisch erweiterten
  // @media(max-width:900/640/400px)-Bloecken in styles.css) die komplette
  // Handy-Ansicht - inklusive Auto-Ausblenden der Player-Bar beim normalen
  // Mausrad-Scrollen, was den Songtext-Button dort dauerhaft unklickbar
  // machte ("Songtext auf 2. Monitor im Vollbild blockiert"). JS und CSS
  // muessen dieselbe Bedingung nutzen, sonst entsteht ein Hybrid-Layout.
  // Zweiter Teil: Handy quer (915x412) - das Desktop-Layout passt in die
  // Hoehe nicht, die Seitenleiste lief ueber. Gleiche Liste wie styles.css.
  const mq = window.matchMedia("(max-width: 900px) and (pointer: coarse), (max-height: 500px) and (pointer: coarse)");

  // Touchmove wird global auf `document` beobachtet (siehe unten) - ohne
  // diese Sperre zaehlte Scrollen INNERHALB eines offenen Vollbild-Overlays
  // (Songtext/Video/Visualizer/Warteschlange/Settings) genauso wie Scrollen
  // in der Track-Liste und blendete die Player-Bar aus. Bei Songtext heisst
  // das: die Bar verschwand ausgerechnet in der Luecke, die .lyrics-overlay
  // extra fuer sie freilaesst ("die Bar soll doch unten sein").
  const OVERLAY_SELECTOR =
    ".lyrics-overlay:not(.hidden), .visualizer-overlay:not(.hidden), " +
    ".video-overlay:not(.hidden), .modal-overlay:not(.hidden), .queue-panel:not(.hidden), " +
    ".downloader-overlay:not(.hidden)";
  function anyOverlayOpen() {
    return !!document.querySelector(OVERLAY_SELECTOR);
  }

  function setHidden(hidden) {
    if (anyOverlayOpen()) hidden = false;
    document.body.classList.toggle("mobile-bars-hidden", mq.matches && hidden);
  }

  // Am Handy rollt .app-shell (styles.css, HANDY-HUELLE), sonst das
  // Dokument - beides mitlesen, das andere steht dann einfach auf 0.
  const shell = document.querySelector(".app-shell");
  function docScrollTop() {
    const doc = document.scrollingElement || document.documentElement;
    return Math.max(doc ? doc.scrollTop : 0, shell ? shell.scrollTop : 0);
  }

  function nearTop() {
    return docScrollTop() < 24 && scroller.scrollTop < 24;
  }

  function nearBottom() {
    const doc = document.scrollingElement || document.documentElement;
    const docAtBottom = (!doc || doc.scrollTop + doc.clientHeight >= doc.scrollHeight - 4) &&
      (!shell || shell.scrollTop + shell.clientHeight >= shell.scrollHeight - 4);
    const innerAtBottom = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4;
    return docAtBottom && innerAtBottom;
  }

  let lastTop = docScrollTop() + scroller.scrollTop;
  let ticking = false;

  function evaluate() {
    ticking = false;
    if (!mq.matches) return;
    const top = docScrollTop() + scroller.scrollTop;
    if (nearTop() || nearBottom()) {
      setHidden(false);
      lastTop = top;
    } else {
      const delta = top - lastTop;
      if (delta > 6) setHidden(true);
      else if (delta < -6) setHidden(false);
      lastTop = top;
    }
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(evaluate);
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  scroller.addEventListener("scroll", onScroll, { passive: true });
  if (shell) shell.addEventListener("scroll", onScroll, { passive: true });

  // Direct touch tracking - reacts immediately and never depends on
  // whether a `scroll` event actually fires for this gesture. Measures
  // CUMULATIVE movement from a baseline instead of the per-touchmove-event
  // delta: touchmove fires very often (60-120x/s), so a slow/gentle scroll
  // - completely normal when reading through the middle of a list instead
  // of flicking fast - moves only 1-3px per single event, which never
  // crossed the old per-event threshold. That's why "es kommt nur ganz
  // selten" only showed up away from the very top/bottom (where nearTop/
  // nearBottom bypassed the threshold entirely and always worked). The
  // baseline only resets once a direction actually triggers, so any
  // continued movement keeps accumulating until it does.
  let baselineY = null;
  document.addEventListener(
    "touchstart",
    (e) => {
      baselineY = e.touches[0].clientY;
    },
    { passive: true }
  );
  document.addEventListener(
    "touchmove",
    (e) => {
      if (baselineY === null || !mq.matches) return;
      const y = e.touches[0].clientY;
      const dy = baselineY - y; // positive = finger moved up = content scrolling down
      if (nearTop() || nearBottom()) {
        setHidden(false);
        baselineY = y;
      } else if (dy > 8) {
        setHidden(true);
        baselineY = y;
      } else if (dy < -8) {
        setHidden(false);
        baselineY = y;
      }
    },
    { passive: true }
  );
  document.addEventListener("touchend", () => {
    baselineY = null;
  });

  // Neue Playlist/Ansicht geoeffnet (Track-Liste im Scroll-Container wird
  // ersetzt) - Bar muss sofort da sein, nicht erst nach der ersten Beruehrung
  // ("das soll auch am Anfang direkt erstmal da sein"). Ohne das blieb sie
  // faelschlich versteckt, wenn man sie vorher in einer ANDEREN Playlist
  // durch Runterscrollen ausgeblendet hatte und dann eine neue oeffnet, ohne
  // gleich zu scrollen.
  const contentObserver = new MutationObserver(() => setHidden(false));
  contentObserver.observe(scroller, { childList: true, subtree: false });

  setHidden(false);
  mq.addEventListener("change", () => setHidden(false));

  // ===== Wischen auf der Player-Bar = vor/zurück =====
  // Bewusst nur auf .player-bar-left (Cover+Titel) statt der ganzen Bar:
  // dort liegt kein anderes Drag-Gesture (Scrubber/Lautstärke sind
  // eigene, weiter rechts liegende Elemente) - eine grosse, klare
  // horizontale Bewegung dort kann also gefahrlos als "skip" gedeutet
  // werden, ohne mit Tipp-auf-Buttons oder Scrubber-Ziehen zu kollidieren.
  const swipeZone = document.querySelector(".player-bar-left");
  if (swipeZone) {
    let swipeStartX = null;
    let swipeStartY = null;
    swipeZone.addEventListener(
      "touchstart",
      (e) => {
        if (!mq.matches) return;
        swipeStartX = e.touches[0].clientX;
        swipeStartY = e.touches[0].clientY;
      },
      { passive: true }
    );
    swipeZone.addEventListener(
      "touchend",
      (e) => {
        if (swipeStartX === null || !mq.matches) return;
        const dx = e.changedTouches[0].clientX - swipeStartX;
        const dy = e.changedTouches[0].clientY - swipeStartY;
        swipeStartX = null;
        // Deutlich mehr horizontal als vertikal, sonst war es Scrollen/ein
        // schräger Tipp, kein Skip-Wisch.
        if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.6) {
          if (dx < 0 && typeof nextTrack === "function") nextTrack();
          else if (dx > 0 && typeof prevTrack === "function") prevTrack();
        }
      },
      { passive: true }
    );
  }

  // ===== Pull-to-Refresh in der Bibliothek =====
  // Nur wenn bereits ganz oben gescrollt ist (nearTop) UND weiter nach
  // unten gezogen wird, zaehlt es als Pull-Geste statt als normales
  // Scrollen - sonst wuerde jeder Scroll-Start versehentlich mit
  // auslösen.
  const pullIndicator = document.createElement("div");
  pullIndicator.className = "pull-refresh-indicator";
  pullIndicator.textContent = t("↓ Loslassen zum Aktualisieren");
  document.body.appendChild(pullIndicator);
  // Der Text wird hier EINMAL beim Start gesetzt - beim Sprachwechsel
  // blieb er dadurch in der alten Sprache stehen (das Element gehoert
  // keinem data-i18n-Durchlauf an, weil es erst zur Laufzeit entsteht).
  document.addEventListener("i18n-changed", () => {
    if (!pulling) pullIndicator.textContent = t("↓ Loslassen zum Aktualisieren");
  });

  let pullStartY = null;
  let pulling = false;
  const PULL_THRESHOLD = 70;

  document.addEventListener(
    "touchstart",
    (e) => {
      if (!mq.matches) return;
      // anyOverlayOpen() gab es bisher nur fuer die Leisten. Songtext,
      // Video, Visualizer, Warteschlange und die Einstellungen liegen als
      // eigene Vollbild-Ebene DARUEBER und rollen in sich selbst - die
      // Seite darunter steht dabei ganz oben, nearTop() war also wahr.
      // Ergebnis: einmal im Songtext nach unten gewischt und die
      // Bibliothek hat sich im Hintergrund neu geladen, samt Anzeige
      // quer ueber dem Text.
      if (anyOverlayOpen()) {
        pullStartY = null;
        pulling = false;
        return;
      }
      pullStartY = nearTop() ? e.touches[0].clientY : null;
      pulling = false;
    },
    { passive: true }
  );
  document.addEventListener(
    "touchmove",
    (e) => {
      if (pullStartY === null || !mq.matches) return;
      const dy = e.touches[0].clientY - pullStartY;
      if (dy > 10 && nearTop()) {
        pulling = true;
        const pct = Math.min(dy / PULL_THRESHOLD, 1);
        pullIndicator.style.opacity = String(pct);
        pullIndicator.style.transform = `translateX(-50%) translateY(${Math.min(dy * 0.4, 40)}px)`;
        pullIndicator.classList.toggle("ready", dy > PULL_THRESHOLD);
      } else if (dy <= 0) {
        pulling = false;
        pullIndicator.style.opacity = "0";
      }
    },
    { passive: true }
  );
  let pullRefreshing = false;
  document.addEventListener("touchend", (e) => {
    if (pulling) {
      const dy = (e.changedTouches[0].clientY || 0) - (pullStartY || 0);
      if (dy > PULL_THRESHOLD && typeof refreshLibrary === "function" && !pullRefreshing) {
        // Schnell mehrmals gezogen: nicht mehrere Neuladungen parallel.
        pullRefreshing = true;
        pullIndicator.textContent = t("⟳ Wird aktualisiert …");
        // Bewusstes Aktualisieren: auch die Entdecken-Reihen neu holen (die
        // laufen beim normalen Neuladen nicht mehr jedes Mal mit).
        if (typeof homeDiscoverLoaded !== "undefined") homeDiscoverLoaded = false;
        Promise.resolve(refreshLibrary()).finally(() => {
          pullRefreshing = false;
          pullIndicator.style.opacity = "0";
          pullIndicator.textContent = t("↓ Loslassen zum Aktualisieren");
        });
      } else {
        pullIndicator.style.opacity = "0";
      }
    }
    pulling = false;
    pullStartY = null;
  });
})();

/* Echte Oberkante der unteren Leisten messen (Player-Leiste bzw. Tab-
   Leiste, falls nichts spielt) und als --mobile-chrome-bottom ablegen.
   Songtext, Musik hinzufuegen und Warteschlange enden genau darueber -
   die frueher feste Rechnung im CSS passte nicht zur echten Hoehe der
   Leiste, die je nach Inhalt waechst. */
(function () {
  "use strict";
  const mq = window.matchMedia("(max-width: 900px) and (pointer: coarse), (max-height: 500px) and (pointer: coarse)");
  const anchor = document.querySelector(".player-bar-anchor");
  const tabbar = document.getElementById("mobileTabbar");
  if (!anchor || !tabbar) return;
  let raf = 0;
  function measure() {
    raf = 0;
    if (!mq.matches) return;
    const bar = anchor.querySelector(".player-bar:not(.hidden)");
    const barVisible = !anchor.classList.contains("player-hidden") && bar && bar.offsetHeight > 0
      && !document.body.classList.contains("mobile-bars-hidden");
    // Am Rahmen (anchor) messen, nicht an der Leiste selbst: deren
    // Einblend-Animation verschiebt sie kurzzeitig per transform.
    const top = barVisible ? anchor.getBoundingClientRect().top : tabbar.getBoundingClientRect().top;
    const gap = Math.max(0, Math.round(window.innerHeight - top + 8));
    document.documentElement.style.setProperty("--mobile-chrome-bottom", gap + "px");
  }
  const schedule = () => { if (!raf) raf = requestAnimationFrame(measure); };
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(schedule);
    ro.observe(anchor);
    ro.observe(tabbar);
  }
  new MutationObserver(schedule).observe(anchor, { attributes: true, attributeFilter: ["class"], subtree: true });
  window.addEventListener("resize", schedule);
  anchor.addEventListener("animationend", schedule);
  anchor.addEventListener("transitionend", schedule);
  mq.addEventListener("change", schedule);
  schedule();
})();
