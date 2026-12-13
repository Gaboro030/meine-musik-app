/* ===== Knopf-Animationen =====
   - Play/Pause MORPHT: das Dreieck teilt sich und zieht sich zu den zwei
     Pause-Balken auseinander (und zurueck). Beide Formen haben genau gleich
     viele Punkte, die CSS-Eigenschaft "d" wird dazwischen weich
     uebergeblendet. Wo der Browser "d" nicht animieren kann (WebKitGTK),
     wird die Form ohne Uebergang getauscht.
   - Weiter/Zurueck schnellen kurz in ihre Richtung, Zufall tauscht die
     Pfeile, Wiederholen dreht sich einmal, das Herz ploppt mit Ring.
   Alles nur transform/opacity bzw. ein einzelner Pfad - laeuft auch auf
   schwachen Handys fluessig. "Weniger Bewegung" schaltet es ab. */
(function () {
  "use strict";
  const PLAY = "M8 5.2 L13 8.4 L13 15.6 L8 18.8 Z M13 8.4 L19.2 12 L19.2 12 L13 15.6 Z";
  const PAUSE = "M6.5 5 L10.2 5 L10.2 19 L6.5 19 Z M13.8 5 L17.5 5 L17.5 19 L13.8 19 Z";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const canCssD = window.CSS && CSS.supports && CSS.supports("d", 'path("M0 0")');

  function addMorph(btn, isPausedFn) {
    if (!btn || btn.querySelector(".morph-play")) return;
    btn.classList.add("has-morph");
    btn.insertAdjacentHTML(
      "beforeend",
      `<svg class="morph-play" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${PLAY}"/></svg>`
    );
    const path = btn.querySelector(".morph-play path");
    let last = null;
    const sync = () => {
      const playing = isPausedFn();
      if (playing === last) return;
      last = playing;
      btn.dataset.morph = playing ? "pause" : "play";
      if (!canCssD) path.setAttribute("d", playing ? PAUSE : PLAY);
      if (!reduced.matches) {
        btn.classList.remove("morph-pulse");
        void btn.offsetWidth;
        btn.classList.add("morph-pulse");
      }
    };
    new MutationObserver(sync).observe(btn, { attributes: true, attributeFilter: ["data-state", "data-icon"] });
    sync();
  }

  // Player-Leiste: data-state="pause" heisst "spielt gerade" (Knopf zeigt Pause)
  const pb = document.getElementById("pbPlay");
  addMorph(pb, () => pb.dataset.state === "pause");
  // Vollbild-Player am Handy: dort setzt now-playing-full.js data-icon
  const np = document.getElementById("npFullPlay");
  addMorph(np, () => np.dataset.icon === "pause");

  /* Klick-Animationen */
  const ANIM = [
    ["#pbPrev, #npFullPrev", "anim-prev"],
    ["#pbNext, #npFullNext", "anim-next"],
    ["#pbShuffle, #npFullShuffle", "anim-shuffle"],
    ["#pbRepeat, #npFullRepeat", "anim-repeat"],
    ["#pbLyrics, #npFullLyrics, #pbQueue, #npFullQueue, #npFullSleep, .np-round-btn, #pbSleep, #pbSound, #pbMoreTools, #eqToggleBtn, #pbVolIcon", "anim-tap"],
  ];
  document.addEventListener("click", (e) => {
    if (reduced.matches) return;
    for (const [sel, cls] of ANIM) {
      const el = e.target.closest(sel);
      if (!el) continue;
      el.classList.remove(cls);
      void el.offsetWidth; // Animation neu starten
      el.classList.add(cls);
      el.addEventListener("animationend", () => el.classList.remove(cls), { once: true });
      break;
    }
  }, true);

  /* Herz: wird es gesetzt, FUELLT es sich von unten (Kreis waechst aus der
     Spitze), ploppt und spruehen kleine Funken. Wird es entfernt, faellt es
     kurz zusammen. Ausgeloest vom Zustand (Klasse "active"), nicht vom
     Klick - so stimmt es auch, wenn das Herz per Auto, Mini-Player oder
     Tastenkuerzel gesetzt wird. */
  function burst(el) {
    const n = 8;
    for (let i = 0; i < n; i++) {
      const d = document.createElement("span");
      d.className = "burst-dot";
      d.style.setProperty("--a", `${(360 / n) * i + 12}deg`);
      d.style.setProperty("--d", `${16 + (i % 2) * 7}px`);
      el.appendChild(d);
      setTimeout(() => d.remove(), 700);
    }
  }
  function watchLike(el) {
    if (!el) return;
    let was = el.classList.contains("active");
    new MutationObserver(() => {
      const now = el.classList.contains("active");
      if (now === was) return;
      was = now;
      if (reduced.matches) return;
      el.classList.remove("like-on", "like-off");
      void el.offsetWidth;
      el.classList.add(now ? "like-on" : "like-off");
      if (now) burst(el);
      setTimeout(() => el.classList.remove("like-on", "like-off"), 700);
    }).observe(el, { attributes: true, attributeFilter: ["class"] });
  }
  watchLike(document.getElementById("pbLike"));
  watchLike(document.getElementById("npFullLike"));

  /* Zufall/Wiederholen: beim Einschalten kurz aufleuchten */
  ["pbShuffle", "npFullShuffle", "pbRepeat", "npFullRepeat"].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    // Leiste: Modus in data-mode; Vollbild: in data-icon (repeat/repeat-one)
    const key = () => el.classList.contains("active") + (el.dataset.mode || "") + (el.dataset.icon || "");
    let was = key();
    new MutationObserver(() => {
      const now = key();
      if (now === was || reduced.matches) { was = now; return; }
      was = now;
      el.classList.remove("toggle-glow");
      void el.offsetWidth;
      el.classList.add("toggle-glow");
      setTimeout(() => el.classList.remove("toggle-glow"), 600);
    }).observe(el, { attributes: true, attributeFilter: ["class", "data-mode", "data-icon"] });
  });

  /* Navigation: Symbol huepft beim Antippen */
  document.addEventListener("click", (e) => {
    if (reduced.matches) return;
    const nav = e.target.closest(".nav-item, .tabbar-item, .te-tab, .settings-nav button");
    if (!nav) return;
    const ic = nav.querySelector(".ic");
    if (ic && ic.animate) ic.animate([{ transform: "scale(1)" }, { transform: "scale(0.78) rotate(-6deg)" }, { transform: "scale(1.12)" }, { transform: "scale(1)" }], { duration: 420, easing: "cubic-bezier(.34,1.56,.64,1)" });
  }, true);

  /* Lautstaerke-Symbol: Wellen schwingen bei Aenderung */
  const volIcon = document.getElementById("pbVolIcon");
  if (volIcon) {
    let last = 0;
    new MutationObserver(() => {
      const now = performance.now();
      if (reduced.matches || now - last < 300) return;
      last = now;
      volIcon.classList.remove("vol-wave");
      void volIcon.offsetWidth;
      volIcon.classList.add("vol-wave");
    }).observe(volIcon, { attributes: true, childList: true, subtree: true });
  }

  window.ResonMorph = { PLAY, PAUSE, addMorph };
})();
