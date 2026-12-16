/* ===== Warteschlange: eine Liste, zwei Orte =====
   1. Handy - Vollbild-Player: kein Fenster obendrauf, sondern ein Modus
      wie der Songtext. Cover und Titel ruecken klein nach oben, darunter
      steht die Liste, Fortschritt und Steuerung bleiben unten.
   2. PC - Warteschlange rechts: dieselbe Liste statt der alten Zeilen
      mit Pfeil-Knoepfen.

   Zwei Bereiche:
   - "Als Naechstes": eigene Warteschlange (Menue "Als Naechstes spielen")
   - "Danach: <Playlist>": die kommenden Titel. Umstellen gilt nur fuer
     diese Wiedergabe, die gespeicherte Playlist bleibt, wie sie ist.

   Ziehen am Griff rechts (Finger und Maus, Pointer Events - HTML5-Drag gibt
   es auf Touch nicht). Die anderen Zeilen weichen weich aus, am Rand rollt
   die Liste mit. Tippen auf eine Zeile spielt sie, das X nimmt sie raus.
   Tastatur: Griff fokussieren, Pfeil hoch/runter.
   Daten und Logik: window.ResonQueue (player.js). */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  if (!window.ResonQueue) return;

  const tr = (s, v) => (window.t ? window.t(s, v) : s);
  const icon = (n) => (window.icon ? window.icon(n) : "");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";
  const GRIP = '<svg viewBox="0 0 24 24" class="ic" aria-hidden="true" focusable="false"><path d="M5 8h14M5 12h14M5 16h14" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/></svg>';
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };

  /* ================= Liste (wiederverwendbar) ================= */
  function mountList(host, opts) {
    host.innerHTML = '<div class="nq-scroll"><div class="nq-list"></div></div>';
    const scroller = host.querySelector(".nq-scroll");
    const list = host.querySelector(".nq-list");
    let drag = null;
    let dragJustEnded = false;

    function row(item) {
      const r = el("div", "nq-row");
      r.dataset.kind = item.kind;
      r.dataset.i = String(item.i);
      r.dataset.key = item.key;
      r.setAttribute("role", "listitem");
      const img = el("img", "nq-cover");
      img.src = item.cover;
      img.alt = "";
      img.loading = "lazy";
      const txt = el("div", "nq-text");
      txt.append(el("b", null, item.title || "—"), el("span", null, item.artist || tr("Unbekannter Interpret")));
      const del = el("button", "nq-btn nq-del");
      del.type = "button";
      del.innerHTML = icon("x");
      del.title = item.kind === "user" ? tr("Entfernen") : tr("Diesmal überspringen");
      del.setAttribute("aria-label", del.title);
      const grip = el("button", "nq-btn nq-grip");
      grip.type = "button";
      grip.innerHTML = GRIP;
      grip.title = tr("Ziehen zum Verschieben");
      grip.setAttribute("aria-label", tr("Verschieben: Pfeiltasten hoch und runter"));
      r.append(img, txt, del, grip);
      return r;
    }

    function section(title, items, emptyText) {
      const sec = el("section", "nq-section");
      sec.append(el("h3", "nq-head", title));
      const body = el("div", "nq-body");
      body.setAttribute("role", "list");
      if (!items.length && emptyText) body.append(el("p", "nq-empty", emptyText));
      items.forEach((it) => body.append(row(it)));
      sec.append(body);
      return sec;
    }

    function render(animate) {
      if (drag) return;
      const q = window.ResonQueue.items(60);
      const top = scroller.scrollTop;
      list.textContent = "";
      if (!q.user.length && !q.next.length) {
        list.append(el("p", "nq-empty", tr("Nichts mehr in der Warteschlange.")));
        scroller.scrollTop = 0;
        return;
      }
      list.append(section(
        q.user.length ? tr("Als Nächstes ({count})", { count: q.user.length }) : tr("Als Nächstes"),
        q.user,
        tr("Leer – über ⋯ bei einem Song füllen.")
      ));
      if (q.next.length) list.append(section(tr("Danach: {playlist}", { playlist: q.playlist }), q.next));
      scroller.scrollTop = top;
      if (animate && !reduced.matches) {
        [...list.querySelectorAll(".nq-head, .nq-row, .nq-empty")].slice(0, 14).forEach((e, i) =>
          e.animate([{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }],
            { duration: 360, delay: 60 + i * 22, easing: EASE, fill: "backwards" }));
      }
    }

    /* Tippen: abspielen / entfernen */
    list.addEventListener("click", (e) => {
      if (dragJustEnded) return;
      const r = e.target.closest(".nq-row");
      if (!r) return;
      const i = Number(r.dataset.i);
      const user = r.dataset.kind === "user";
      if (e.target.closest(".nq-del")) {
        // Doppelklick waehrend der Ausblende-Animation haette zweimal entfernt -
        // der zweite Aufruf traf mit dem alten Index den NAECHSTEN Titel.
        if (r.dataset.removing) return;
        r.dataset.removing = "1";
        const go = () => (user ? window.ResonQueue.removeUser(i) : window.ResonQueue.skipUpcoming(i));
        if (reduced.matches || !r.animate) return go();
        r.animate([{ opacity: 1, transform: "none", height: r.offsetHeight + "px" }, { opacity: 0, transform: "translateX(40px)", height: "0px", paddingTop: "0px", paddingBottom: "0px" }],
          { duration: 240, easing: "ease-in", fill: "forwards" }).onfinish = go;
        return;
      }
      if (e.target.closest(".nq-grip")) return;
      if (user) window.ResonQueue.playUser(i);
      else window.ResonQueue.playUpcoming(i);
      if (opts && opts.onPlay) opts.onPlay();
    });

    function commit(r, from, to, sibs) {
      if (from === to) return;
      if (r.dataset.kind === "user") window.ResonQueue.moveUser(from, to);
      else window.ResonQueue.moveUpcoming(Number(r.dataset.i), Number(sibs[to].dataset.i), to > from);
    }

    /* Tastatur */
    list.addEventListener("keydown", (e) => {
      const g = e.target.closest(".nq-grip");
      if (!g || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
      e.preventDefault();
      const r = g.closest(".nq-row");
      const sibs = [...r.parentElement.querySelectorAll(".nq-row")];
      const at = sibs.indexOf(r);
      const to = at + (e.key === "ArrowDown" ? 1 : -1);
      if (to < 0 || to >= sibs.length) return;
      const kind = r.dataset.kind;
      const key = r.dataset.key;
      commit(r, at, to, sibs);
      requestAnimationFrame(() => {
        const again = (kind === "next" && list.querySelector(`.nq-row[data-key="${CSS.escape(key)}"] .nq-grip`)) ||
          list.querySelectorAll(`.nq-row[data-kind="${kind}"] .nq-grip`)[to];
        if (again) again.focus();
      });
    });

    /* Ziehen */
    list.addEventListener("pointerdown", (e) => {
      const g = e.target.closest(".nq-grip");
      if (!g || e.button > 0) return;
      const r = g.closest(".nq-row");
      const body = r.parentElement;
      const sibs = [...body.querySelectorAll(".nq-row")];
      if (sibs.length < 2) return;
      e.preventDefault();
      try { g.setPointerCapture(e.pointerId); } catch (_) {}
      const rects = sibs.map((s) => s.getBoundingClientRect());
      const from = sibs.indexOf(r);
      drag = {
        r, sibs, rects, from, to: from,
        startY: e.clientY, y: e.clientY, startScroll: scroller.scrollTop,
        h: rects[from].height + (parseFloat(getComputedStyle(body).rowGap) || 0),
        raf: 0,
      };
      r.classList.add("is-dragging");
      list.classList.add("is-sorting");
      if (navigator.vibrate) try { navigator.vibrate(8); } catch (_) {}
      sibs.forEach((s) => { if (s !== r) s.style.transition = `transform 220ms ${EASE}`; });
      tick();
    });

    function tick() {
      if (!drag) return;
      const d = drag;
      const sr = scroller.getBoundingClientRect();
      const edge = 56;
      if (d.y < sr.top + edge) scroller.scrollTop -= Math.ceil((sr.top + edge - d.y) / 6);
      else if (d.y > sr.bottom - edge) scroller.scrollTop += Math.ceil((d.y - (sr.bottom - edge)) / 6);
      const dy = d.y - d.startY + (scroller.scrollTop - d.startScroll);
      d.r.style.transform = `translateY(${dy}px) scale(1.02)`;
      const mid = d.rects[d.from].top + d.rects[d.from].height / 2 + dy;
      let to = d.from;
      for (let k = 0; k < d.sibs.length; k++) {
        if (k === d.from) continue;
        const c = d.rects[k].top + d.rects[k].height / 2;
        if (k > d.from && mid > c) to = Math.max(to, k);
        if (k < d.from && mid < c) to = Math.min(to, k);
      }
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
      d.raf = requestAnimationFrame(tick);
    }

    list.addEventListener("pointermove", (e) => { if (drag) drag.y = e.clientY; });
    const end = (cancel) => {
      if (!drag) return;
      const d = drag;
      drag = null;
      cancelAnimationFrame(d.raf);
      dragJustEnded = true;
      setTimeout(() => { dragJustEnded = false; }, 50);
      list.classList.remove("is-sorting");
      const settle = () => {
        d.sibs.forEach((s) => { s.style.transition = ""; s.style.transform = ""; });
        d.r.classList.remove("is-dragging");
        if (!cancel) commit(d.r, d.from, d.to, d.sibs);
        if (d.r.isConnected) render(false); // nichts neu gezeichnet (gleiche Stelle)
      };
      if (reduced.matches || !d.r.animate) return settle();
      d.r.animate([{ transform: d.r.style.transform }, { transform: `translateY(${cancel ? 0 : (d.to - d.from) * d.h}px)` }],
        { duration: 200, easing: EASE, fill: "forwards" }).onfinish = settle;
    };
    list.addEventListener("pointerup", () => end(false));
    list.addEventListener("pointercancel", () => end(true));
    list.addEventListener("lostpointercapture", () => end(false));

    return { render, scroller, isDragging: () => !!drag };
  }

  const lists = [];
  const refreshVisible = () => lists.forEach((l) => { if (l.visible()) l.api.render(false); });
  document.addEventListener("reson-queue-changed", refreshVisible);
  const pbTitle = $("pbTitle");
  if (pbTitle) new MutationObserver(refreshVisible).observe(pbTitle, { childList: true, characterData: true, subtree: true });

  /* ================= 1. Vollbild-Player (Handy) ================= */
  (function fullscreen() {
    const sheet = $("npFull");
    const slot = $("npFullQueueSlot");
    const btn = $("npFullQueue");
    if (!sheet || !slot || !btn) return;
    let on = false;
    const api = mountList(slot);
    lists.push({ api, visible: () => on });

    /* Knopfreihe ueber der Warteliste (Apple: Zufall, Wiederholen,
       Autoplay, AutoMix) - in Reson: Zufall, Wiederholen, Endlos-Radio,
       DJ-Uebergaenge. Sichtbar nur in den Glas-Themes (theme-styles.css). */
    const bar = el("div", "nq-modes");
    const modes = [
      ["shuffle", "Zufall", () => $("pbShuffle"), () => $("pbShuffle") && $("pbShuffle").classList.contains("active")],
      ["repeat", "Wiederholen", () => $("pbRepeat"), () => $("pbRepeat") && ($("pbRepeat").dataset.mode || "off") !== "off"],
      ["radio", "Radio", null, () => !!(window.ResonRadio && window.ResonRadio.on)],
      ["waveform", "DJ", () => $("djBeatmatchToggleSwitch"), () => localStorage.getItem("djBeatmatchEnabled") === "1"],
      // Gruenfunk zeigt statt Radio/DJ den Timer (wie Spotifys Warteliste)
      ["moon", "Timer", null, () => !!(window.ResonSleep && window.ResonSleep.active)],
    ];
    const paintModes = () => bar.querySelectorAll(".nq-mode").forEach((b, i) => {
      const on2 = !!modes[i][3]();
      b.classList.toggle("active", on2);
      b.setAttribute("aria-pressed", String(on2));
    });
    modes.forEach(([ic, label, target]) => {
      const b = el("button", "nq-mode nq-mode-" + ic);
      b.type = "button";
      b.innerHTML = icon(ic);
      b.append(el("span", null, tr(label)));
      b.addEventListener("click", () => {
        if (ic === "radio") { if (window.ResonRadio) window.ResonRadio.toggle(); }
        else if (ic === "moon") { if (window.ResonSleep) window.ResonSleep.open(); }
        else { const t = target(); if (t) t.click(); }
        setTimeout(paintModes, 60);
      });
      bar.append(b);
    });
    slot.prepend(bar);
    const modeObs = new MutationObserver(paintModes);
    ["pbShuffle", "pbRepeat", "djBeatmatchToggleSwitch"].forEach((id) => { const n = $(id); if (n) modeObs.observe(n, { attributes: true, attributeFilter: ["class", "data-mode", "aria-checked"] }); });
    document.addEventListener("reson-radio", paintModes);
    paintModes();

    const flip = (fromEl, toEl) => {
      const from = fromEl.getBoundingClientRect();
      const to = toEl.getBoundingClientRect();
      if (!to.width || !from.width) return;
      const s = from.width / to.width;
      const dx = from.left + from.width / 2 - (to.left + to.width / 2);
      const dy = from.top + from.height / 2 - (to.top + to.height / 2);
      toEl.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${s})` }, { transform: "none" }], { duration: 480, easing: EASE });
    };

    function enter() {
      if (on) return;
      if (window.ResonFullPlayer && sheet.classList.contains("lyrics-mode")) window.ResonFullPlayer.lyrics(false);
      on = true;
      api.render(true);
      paintModes();
      const cover = $("npFullCover");
      const coverRect = cover.getBoundingClientRect();
      sheet.classList.add("queue-mode");
      btn.classList.add("active");
      api.scroller.scrollTop = 0;
      if (reduced.matches || !sheet.animate) return;
      const mini = $("npFullMiniCover");
      const to = mini.getBoundingClientRect();
      if (to.width && coverRect.width) {
        const s = coverRect.width / to.width;
        const dx = coverRect.left + coverRect.width / 2 - (to.left + to.width / 2);
        const dy = coverRect.top + coverRect.height / 2 - (to.top + to.height / 2);
        mini.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${s})` }, { transform: "none" }], { duration: 480, easing: EASE });
      }
      $("npFullArt").animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: "ease-out" });
      $("npFullMini").querySelectorAll(".np-full-mini-text, .np-round-btn").forEach((e) =>
        e.animate([{ opacity: 0, transform: "translateX(-12px)" }, { opacity: 1, transform: "none" }], { duration: 380, delay: 100, easing: EASE, fill: "backwards" }));
    }
    function exit(instant) {
      if (!on) return;
      on = false;
      const mini = $("npFullMiniCover");
      sheet.classList.remove("queue-mode");
      btn.classList.remove("active");
      if (instant || reduced.matches || !sheet.animate) return;
      flip(mini, $("npFullCover"));
      sheet.querySelectorAll(".np-full-meta, .np-full-upnext").forEach((e) =>
        e.animate([{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }], { duration: 360, delay: 100, easing: EASE, fill: "backwards" }));
    }
    btn.addEventListener("click", () => (on ? exit() : enter()));
    const upNext = $("npFullUpNext");
    if (upNext) upNext.addEventListener("click", enter);
    const lyricsBtn = $("npFullLyrics");
    if (lyricsBtn) lyricsBtn.addEventListener("click", () => { if (on) exit(true); }, true);
    new MutationObserver(() => { if (sheet.classList.contains("hidden") && on) exit(true); })
      .observe(sheet, { attributes: true, attributeFilter: ["class"] });
    window.ResonFullQueue = { isOpen: () => on, open: enter, close: () => exit() };
  })();

  /* ================= 2. Warteschlange rechts (PC) ================= */
  (function sidePanel() {
    const panel = $("queuePanel");
    const oldBody = $("queuePanelBody");
    if (!panel || !oldBody) return;
    // Neue Liste vor die alte; die alte zeigt nur noch Party-Gaeste und
    // "Aehnliche Songs" (player.js prueft window.__resonQueueList).
    const host = el("div", "queue-panel-list");
    oldBody.before(host);
    window.__resonQueueList = true;
    if (typeof renderQueuePanel === "function") renderQueuePanel();
    const api = mountList(host);
    const visible = () => !panel.classList.contains("hidden");
    lists.push({ api, visible });
    let was = visible();
    new MutationObserver(() => {
      const now = visible();
      if (now && !was) api.render(true);
      was = now;
    }).observe(panel, { attributes: true, attributeFilter: ["class"] });
    if (was) api.render(false);
  })();
})();
