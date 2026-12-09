/* ===== Einstellungen > System (nur Computer) =====
   Mit dem System starten, im Infobereich starten, beim Schliessen
   weiterlaufen, komplett beenden. Gespeichert wird in Rust (desktop.rs),
   weil der Wert schon beim Start gebraucht wird, bevor diese Seite laeuft. */
(function () {
  "use strict";
  if (!window.__TAURI__) return;
  const { invoke } = window.__TAURI__.core;

  const autostart = document.getElementById("autostartToggle");
  const startHidden = document.getElementById("startHiddenToggle");
  const closeToTray = document.getElementById("closeToTrayToggle");
  const quitBtn = document.getElementById("quitAppBtn");
  if (!autostart || !closeToTray) return;

  function paint(el, on) {
    el.classList.toggle("active", !!on);
    el.setAttribute("aria-checked", String(!!on));
  }
  function render(s) {
    paint(autostart, s.autostart);
    paint(startHidden, s.start_hidden);
    paint(closeToTray, s.close_to_tray);
  }
  function toast(msg) {
    if (typeof showToast === "function") showToast(msg);
  }

  invoke("desktop_settings").then(render).catch(() => {});

  async function change(el, key) {
    const next = el.getAttribute("aria-checked") !== "true";
    paint(el, next); // sofort zeigen, bei Fehler zuruecknehmen
    el.disabled = true;
    try {
      render(await invoke("set_desktop_settings", { [key]: next }));
    } catch (err) {
      paint(el, !next);
      toast(String(err && err.message ? err.message : err));
    } finally {
      el.disabled = false;
    }
  }
  autostart.addEventListener("click", () => change(autostart, "autostart"));
  startHidden.addEventListener("click", () => change(startHidden, "startHidden"));
  closeToTray.addEventListener("click", () => change(closeToTray, "closeToTray"));
  if (quitBtn) quitBtn.addEventListener("click", () => invoke("quit_app"));
})();
