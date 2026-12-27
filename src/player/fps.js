/* ===== Bildrate =====
   Ein Taktgeber fuer alles, was sich zur Musik bewegt (Fortschritt, Musiklicht,
   Songtext-Woerter, Buehne, Visualizer). Frei waehlbar, 0 = unbegrenzt, also
   so schnell wie der Monitor. Uebergaenge und Scrollen gehoeren dem Browser und
   laufen immer mit der Monitorrate. */
const FPS_KEY = "fpsLimit";
const FPS_BACK_KEY = "fpsBackground"; // anderes Programm vorn
const FPS_MIN = 5;
const FPS_DEFAULT = matchMedia("(pointer: coarse)").matches ? 30 : 60; // Handy: Akku
function loadFps(key, fallback) {
  const v = localStorage.getItem(key);
  const n = Number(v);
  return v === null || !Number.isFinite(n) || (n !== 0 && n < FPS_MIN) ? fallback : n;
}
let fpsLimit = loadFps(FPS_KEY, FPS_DEFAULT);
let fpsBackground = loadFps(FPS_BACK_KEY, 15);
let fpsRefresh = 60; // Bildrate des Monitors, auf dem das Fenster steht
let fpsFrame = 60; // Takt von requestAnimationFrame: richtet sich nach dem schnellsten Monitor

function fpsTarget() {
  const back = typeof fensterHatFokus !== "undefined" && !fensterHatFokus;
  return Math.min((back ? fpsBackground : fpsLimit) || Infinity, fpsRefresh);
}
/* Licht, Leuchten und Wellen: jede Aenderung laesst Leiste, Knoepfe und Rahmen
   neu malen, schneller als 30/s sieht man dabei keinen Unterschied. Die volle
   Bildrate bekommt nur, was sich wirklich schnell bewegt (Songtext, Buehne, Maus). */
const FPS_LIGHTS = 30;
const fpsLights = () => Math.min(fpsTarget(), FPS_LIGHTS);

/* Naechstes Bild zur gewuenschten Zeit. Der Termin wandert in festen Schritten
   weiter, statt ab "jetzt" zu zaehlen: so stimmt der Schnitt auch bei Zahlen,
   die nicht in die Monitorrate passen (45 auf 165 Hz). Gewartet wird mit
   setTimeout, nicht mit leeren rAF-Runden: jede davon laesst den Browser das
   ganze Fenster neu zusammensetzen. */
function fpsPacer(rate = fpsTarget) {
  let due = 0, timer = 0, raf = 0;
  const cancel = () => { clearTimeout(timer); cancelAnimationFrame(raf); };
  return {
    next(draw) {
      cancel();
      const fps = rate(), frame = 1000 / fpsFrame, now = performance.now();
      if (fps >= fpsFrame - 1) { due = now; raf = requestAnimationFrame(draw); return; }
      const step = 1000 / fps;
      due = Math.max(due + step, now); // zu spaet dran: nicht aufholen
      if (due - now > step + frame + 1) due = now + step; // Zahl gerade erhoeht
      const wait = due - now - frame * 0.75;
      if (wait > 1) timer = setTimeout(() => { raf = requestAnimationFrame(draw); }, wait);
      else raf = requestAnimationFrame(draw);
    },
    cancel,
  };
}

/* Monitorrate messen: das schnellste Viertel aus 30 Bildern (Last
   macht Bilder nur langsamer), dann auf einen ueblichen Wert gerundet. Bei jedem Fokus neu, das Fenster kann umgezogen sein. */
let fpsMeasuring = false;
function measureRefresh() {
  if (fpsMeasuring || document.hidden) return;
  fpsMeasuring = true;
  const gaps = [];
  let last = 0;
  const step = (t) => {
    if (last) gaps.push(t - last);
    last = t;
    if (gaps.length < 30 && !document.hidden) { requestAnimationFrame(step); return; }
    fpsMeasuring = false;
    gaps.sort((a, b) => a - b);
    const hz = 1000 / gaps[gaps.length >> 2];
    if (!(hz > 20 && hz < 1000)) return;
    const near = [60, 72, 75, 90, 100, 120, 144, 165, 170, 180, 200, 240, 280, 360, 480].find((x) => Math.abs(x - hz) < x * 0.05);
    fpsFrame = near || Math.round(hz);
    readMonitor();
  };
  requestAnimationFrame(step);
}
/* Bei zwei Monitoren laeuft requestAnimationFrame auch auf dem 60-Hz-Schirm mit
   den 165 Hz des anderen. Die echte Rate kennt nur Windows (desktop.rs). */
let fpsPlace = "";
const windowPlace = () => `${window.screenX},${window.screenY}`;
async function readMonitor() {
  let hz = 0;
  fpsPlace = windowPlace();
  try { hz = await window.__TAURI__.core.invoke("monitor_hz"); } catch (_) { /* Browser, Handy */ }
  const next = hz >= 24 ? Math.min(hz, fpsFrame) : fpsFrame;
  if (next === fpsRefresh) return;
  fpsRefresh = next;
  document.dispatchEvent(new CustomEvent("reson-refresh"));
}
setInterval(() => { if (!document.hidden && windowPlace() !== fpsPlace) readMonitor(); }, 3000);
setTimeout(measureRefresh, 2500);
window.addEventListener("focus", () => setTimeout(measureRefresh, 400));

function setFpsLimit(n, background = false) {
  const v = n === 0 ? 0 : Math.max(FPS_MIN, Math.min(999, Math.round(n)));
  if (background) fpsBackground = v; else fpsLimit = v;
  localStorage.setItem(background ? FPS_BACK_KEY : FPS_KEY, String(v));
  document.dispatchEvent(new CustomEvent("reson-fps"));
}

/* ---------- Einstellungen: Zahl, Regler, Merker und Probelauf ---------- */
function fpsControl(box, background, steps) {
  const num = box.querySelector("input[type=number]"), slider = box.querySelector("input[type=range]"), marks = box.querySelector(".fps-marks");
  // Rechts am Anschlag heisst unbegrenzt.
  const top = () => fpsRefresh + 1;
  function render() {
    const value = background ? fpsBackground : fpsLimit;
    slider.min = FPS_MIN;
    slider.max = top();
    const pos = value === 0 ? top() : Math.min(value, fpsRefresh);
    slider.value = pos;
    slider.style.setProperty("--fill", `${((pos - FPS_MIN) / (top() - FPS_MIN)) * 100}%`);
    slider.setAttribute("aria-valuetext", value === 0 ? t("Unbegrenzt") : `${value} FPS`);
    if (document.activeElement !== num) num.value = value === 0 ? "" : value;
    num.placeholder = "∞";
    const want = steps.filter((x) => x < fpsRefresh * 0.93).concat(fpsRefresh, 0);
    if (marks.dataset.set !== want.join()) {
      marks.dataset.set = want.join();
      marks.replaceChildren(...want.map((n) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "fps-mark";
        b.dataset.fps = n;
        return b;
      }));
    }
    marks.querySelectorAll("button").forEach((b) => {
      const n = Number(b.dataset.fps);
      b.textContent = n ? (n === fpsRefresh ? t("{n} · Monitor", { n }) : n) : t("Unbegrenzt");
      b.setAttribute("aria-pressed", String(n === value));
    });
  }
  slider.addEventListener("input", () => { const v = Number(slider.value); setFpsLimit(v >= top() ? 0 : v, background); });
  marks.addEventListener("click", (e) => { const b = e.target.closest("[data-fps]"); if (b) setFpsLimit(Number(b.dataset.fps), background); });
  // Beim Tippen erst uebernehmen, wenn die Zahl gueltig ist ("1" auf dem Weg zu "144").
  num.addEventListener("input", () => { const v = Number(num.value); if (v >= FPS_MIN) setFpsLimit(v, background); });
  num.addEventListener("blur", render);
  num.addEventListener("keydown", (e) => { if (e.key === "Enter") num.blur(); if (e.key !== "Escape") e.stopPropagation(); });
  for (const ev of ["reson-fps", "reson-refresh", "i18n-changed"]) document.addEventListener(ev, render);
  render();
}
(function fpsSettings() {
  const box = document.getElementById("fpsSettings");
  if (!box) return;
  fpsControl(box.querySelector("#fpsMain"), false, [30, 60, 90, 120, 144]);
  fpsControl(box.querySelector("#fpsBack"), true, [15, 30, 60]);
  const ball = box.querySelector(".fps-ball"), lane = box.querySelector(".fps-lane"), live = box.querySelector(".fps-live");

  /* Probelauf: ein Punkt laeuft mit der gewaehlten Bildrate, daneben die
     wirklich erreichte Zahl. Nur solange der Bereich zu sehen ist. */
  const pacer = fpsPacer();
  let shown = false, count = 0, since = 0, width = 0;
  function run(now) {
    if (!shown || document.hidden) return;
    const p = (now / 2200) % 2, x = p < 1 ? p : 2 - p;
    ball.style.transform = `translateX(${(x * width).toFixed(1)}px)`;
    count++;
    if (now - since >= 1000) {
      if (since) live.textContent = t("Gerade {n} FPS", { n: Math.round((count * 1000) / (now - since)) });
      count = 0;
      since = now;
    }
    pacer.next(run);
  }
  new ResizeObserver(() => { width = Math.max(0, lane.clientWidth - 14); }).observe(lane);
  new IntersectionObserver(([e]) => {
    shown = e.isIntersecting;
    pacer.cancel();
    if (!shown) return;
    count = 0;
    since = 0;
    measureRefresh();
    pacer.next(run);
  }).observe(box);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && shown) pacer.next(run); });
})();
