/* ===== Reson Wrapped: der Jahresrueckblick =====
   Sammelt ab jetzt pro Jahr: Hoerzeit (gesamt, pro Tag, pro Stunde),
   Titel und Interpreten (Zeit + Wiedergaben). Alles nur lokal.

   Am 1. Januar (bzw. beim ersten Start im Januar) oeffnet sich der
   Rueckblick aufs Vorjahr von selbst - als Folge animierter Karten wie bei
   einer Story: tippen = weiter, links tippen = zurueck, halten = Pause.
   Jederzeit erreichbar ueber "Fuer dich" auf der Startseite. Die letzte
   Karte laesst sich als Bild kopieren/speichern. */
(function () {
  "use strict";
  const tr = (s, v) => (window.t ? window.t(s, v) : s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const LOG_KEY = "wrappedLog";
  const SHOWN_KEY = "wrappedShownFor";
  let log = {};
  try { log = JSON.parse(localStorage.getItem(LOG_KEY) || "{}") || {}; } catch (_) { log = {}; }
  let dirty = false;

  function yearBucket(y) {
    const k = String(y);
    if (!log[k]) log[k] = { secs: 0, days: {}, hours: new Array(24).fill(0), tracks: {}, artists: {}, months: new Array(12).fill(0) };
    return log[k];
  }
  const keyOf = (m) => `${m.playlist || ""}::${m.file || ""}`;
  const mainArtist = (a) => String(a || "").split(/\s*(?:,|&| feat\.? | ft\.? | x )\s*/i)[0].trim();

  function addSeconds(sec, meta) {
    if (!meta || !(sec > 0) || sec > 5) return;
    const now = new Date();
    const b = yearBucket(now.getFullYear());
    b.secs += sec;
    const day = `${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    b.days[day] = (b.days[day] || 0) + sec;
    b.hours[now.getHours()] += sec;
    b.months[now.getMonth()] += sec;
    const k = keyOf(meta);
    const t = b.tracks[k] || (b.tracks[k] = { s: 0, p: 0, t: meta.title || "", a: meta.artist || "", m: new Array(12).fill(0) });
    t.s += sec;
    if (!t.m) t.m = new Array(12).fill(0);
    t.m[now.getMonth()] += sec;
    const art = mainArtist(meta.artist);
    if (art) b.artists[art] = (b.artists[art] || 0) + sec;
    dirty = true;
  }
  document.addEventListener("reson-played", (e) => {
    const m = e.detail || {};
    const b = yearBucket(new Date().getFullYear());
    const k = keyOf(m);
    const t = b.tracks[k] || (b.tracks[k] = { s: 0, p: 0, t: m.title || "", a: m.artist || "", m: new Array(12).fill(0) });
    t.p++;
    t.t = m.title || t.t;
    t.a = m.artist || t.a;
    dirty = true;
  });
  function flush() {
    if (!dirty) return;
    dirty = false;
    // Nur die letzten 4 Jahre behalten, kleine Eintraege eines Jahres kappen
    Object.keys(log).sort().slice(0, -4).forEach((y) => delete log[y]);
    try { localStorage.setItem(LOG_KEY, JSON.stringify(log)); } catch (_) {
      const b = yearBucket(new Date().getFullYear());
      const keys = Object.keys(b.tracks).sort((a, c) => b.tracks[a].s - b.tracks[c].s);
      keys.slice(0, Math.floor(keys.length / 3)).forEach((k) => delete b.tracks[k]);
      try { localStorage.setItem(LOG_KEY, JSON.stringify(log)); } catch (_) {}
    }
  }
  setInterval(flush, 30000);
  addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => { if (document.hidden) flush(); });

  /* ---------- Auswertung ---------- */
  function stats(year) {
    const b = log[String(year)];
    const coverFor = (k) => {
      const [pl, file] = k.split("::");
      const p = (window.library || library || []).find((x) => x.name === pl);
      const tt = p && p.tracks.find((x) => x.file === file);
      return tt ? tt.cover || "" : "";
    };
    if (!b || b.secs < 60) {
      // Erstes Jahr mit Reson: was es schon gab (Gesamtzaehler) mitnehmen
      let counts = {};
      try { counts = JSON.parse(localStorage.getItem("playCounts") || "{}"); } catch (_) {}
      const total = Number(localStorage.getItem("totalListenSeconds")) || (b ? b.secs : 0);
      const tracks = Object.entries(counts).map(([k, p]) => {
        const [pl, file] = k.split("::");
        const lp = (library || []).find((x) => x.name === pl);
        const tt = lp && lp.tracks.find((x) => x.file === file);
        return { key: k, p, s: p * ((tt && tt.duration) || 200), t: tt ? tt.title : file, a: tt ? tt.artist : "", cover: tt ? tt.cover : "" };
      }).sort((x, y) => y.p - x.p);
      if (!tracks.length && total < 60) return null;
      const artists = {};
      tracks.forEach((x) => { const a = mainArtist(x.a); if (a) artists[a] = (artists[a] || 0) + x.s; });
      return { year, secs: total, tracks, artists: Object.entries(artists).sort((x, y) => y[1] - x[1]), hours: null, topDay: null, summer: null, partial: true };
    }
    const tracks = Object.entries(b.tracks).map(([k, v]) => ({ key: k, p: v.p, s: v.s, t: v.t, a: v.a, m: v.m, cover: coverFor(k) }))
      .sort((x, y) => y.s - x.s || y.p - x.p);
    const artists = Object.entries(b.artists).sort((x, y) => y[1] - x[1]);
    const topDayE = Object.entries(b.days).sort((x, y) => y[1] - x[1])[0];
    const summer = tracks.map((x) => [x, x.m ? x.m[5] + x.m[6] + x.m[7] : 0]).sort((x, y) => y[1] - x[1])[0];
    return {
      year, secs: b.secs, tracks, artists, hours: b.hours,
      topDay: topDayE ? { day: topDayE[0], secs: topDayE[1] } : null,
      summer: summer && summer[1] > 600 ? summer[0] : null,
      months: b.months,
    };
  }

  /* ---------- Darstellung ---------- */
  const fmtNum = (n) => Math.round(n).toLocaleString(window.getLanguage ? getLanguage() : "de");
  const fmtDec = (n) => n.toLocaleString(window.getLanguage ? getLanguage() : "de", { maximumFractionDigits: 1 });
  function cards(st) {
    const mins = st.secs / 60;
    const top = st.tracks[0];
    const out = [];
    out.push({ cls: "w-intro", html: `<div class="w-big">${st.year}</div><div class="w-h">${esc(tr("Dein Jahr mit Reson"))}</div><div class="w-sub">${esc(tr("Tippen zum Weitergehen"))}</div>` });
    out.push({ cls: "w-minutes", html: `<div class="w-sub">${esc(tr("Du hast"))}</div><div class="w-big" data-count="${Math.round(mins)}">0</div><div class="w-h">${esc(tr("Minuten Musik gehört"))}</div>${mins >= 1440
      ? `<div class="w-sub">${esc(tr("Das sind {d} Tage am Stück.", { d: fmtDec(mins / 1440) }))}</div>`
      : mins >= 120 ? `<div class="w-sub">${esc(tr("Das sind {h} Stunden am Stück.", { h: Math.round(mins / 60) }))}</div>` : ""}` });
    if (top) out.push({ cls: "w-song", html: `<div class="w-sub">${esc(tr("Dein Song des Jahres"))}</div>${top.cover ? `<img class="w-cover" src="${esc(top.cover)}" alt="">` : ""}<div class="w-h">${esc(top.t)}</div><div class="w-sub">${esc(top.a)}</div><div class="w-pill">${esc(tr("{n}× gehört", { n: fmtNum(top.p || 1) }))}</div>` });
    if (st.tracks.length > 1) out.push({ cls: "w-list", html: `<div class="w-h">${esc(tr("Deine Top-Songs"))}</div><ol class="w-ol">${st.tracks.slice(0, 5).map((x, i) => `<li style="--i:${i}">${x.cover ? `<img src="${esc(x.cover)}" alt="">` : "<span class='w-ph'></span>"}<span><b>${esc(x.t)}</b><small>${esc(x.a)}</small></span></li>`).join("")}</ol>` });
    if (st.artists.length) out.push({ cls: "w-artist", html: `<div class="w-sub">${esc(tr("Dein Interpret des Jahres"))}</div><div class="w-big w-name">${esc(st.artists[0][0])}</div><div class="w-sub">${esc(tr("{n} Minuten zusammen", { n: fmtNum(st.artists[0][1] / 60) }))}</div><ol class="w-ol w-small">${st.artists.slice(1, 5).map((a, i) => `<li style="--i:${i}"><span><b>${i + 2}. ${esc(a[0])}</b></span></li>`).join("")}</ol>` });
    if (st.hours) {
      const max = Math.max(...st.hours, 1);
      const peak = st.hours.indexOf(max);
      const type = peak >= 22 || peak < 4 ? tr("Nachteule") : peak < 10 ? tr("Frühaufsteher") : peak < 17 ? tr("Tagträumer") : tr("Feierabend-Hörer");
      out.push({ cls: "w-hours", html: `<div class="w-sub">${esc(tr("Am meisten hörst du um"))}</div><div class="w-big">${peak}:00</div><div class="w-h">${esc(type)}</div><div class="w-bars">${st.hours.map((h, i) => `<i style="--h:${(h / max) * 100}%;--i:${i}" class="${i === peak ? "on" : ""}"></i>`).join("")}</div>` });
    }
    if (st.topDay) {
      const [m, d] = st.topDay.day.split("-").map(Number);
      const date = new Date(st.year, m - 1, d).toLocaleDateString(window.getLanguage ? getLanguage() : "de", { day: "numeric", month: "long" });
      out.push({ cls: "w-day", html: `<div class="w-sub">${esc(tr("Dein musikalischster Tag"))}</div><div class="w-big w-name">${esc(date)}</div><div class="w-h">${esc(tr("{h} Stunden Musik", { h: fmtDec(st.topDay.secs / 3600) }))}</div>` });
    }
    if (st.summer) out.push({ cls: "w-summer", html: `<div class="w-sub">${esc(tr("Dein Sommerhit"))}</div>${st.summer.cover ? `<img class="w-cover" src="${esc(st.summer.cover)}" alt="">` : ""}<div class="w-h">${esc(st.summer.t)}</div><div class="w-sub">${esc(st.summer.a)}</div>` });
    out.push({ cls: "w-summary", summary: true, html: `<div class="w-h">${esc(tr("Dein Rückblick {y}", { y: st.year }))}</div>
      <div class="w-sum-grid"><div><small>${esc(tr("Minuten"))}</small><b>${fmtNum(mins)}</b></div><div><small>${esc(tr("Titel"))}</small><b>${fmtNum(st.tracks.length)}</b></div></div>
      <div class="w-sum-cols"><div><small>${esc(tr("Top-Songs"))}</small>${st.tracks.slice(0, 5).map((x, i) => `<p>${i + 1}. ${esc(x.t)}</p>`).join("")}</div>
      <div><small>${esc(tr("Top-Interpreten"))}</small>${st.artists.slice(0, 5).map((a, i) => `<p>${i + 1}. ${esc(a[0])}</p>`).join("")}</div></div>
      <div class="w-actions"><button type="button" class="btn-primary" data-w-save data-icon="download"><span>${esc(tr("Als Bild speichern"))}</span></button><button type="button" class="btn-secondary" data-w-close>${esc(tr("Fertig"))}</button></div>` });
    return out;
  }

  function open(year) {
    const y = year || (new Date().getMonth() === 0 ? new Date().getFullYear() - 1 : new Date().getFullYear());
    flush();
    let st = stats(y);
    if (!st && !year) st = stats(new Date().getFullYear());
    if (!st) {
      if (typeof showToast === "function") showToast(tr("Noch zu wenig gehört für einen Rückblick – hör einfach weiter!"));
      return;
    }
    const list = cards(st);
    const root = document.createElement("div");
    root.className = "reson-sheet wrapped";
    root.innerHTML = `<div class="w-stage" role="dialog" aria-modal="true" aria-label="Reson Wrapped">
      <div class="w-progress">${list.map(() => "<span><i></i></span>").join("")}</div>
      <button type="button" class="w-x" data-icon="x" aria-label="${esc(tr("Schließen"))}"></button>
      ${list.map((c, i) => `<section class="w-card ${c.cls}" data-i="${i}">${c.html}</section>`).join("")}
    </div>`;
    document.body.appendChild(root);
    if (window.hydrateIcons) window.hydrateIcons(root);
    const secs = [...root.querySelectorAll(".w-card")];
    const bars = [...root.querySelectorAll(".w-progress i")];
    let idx = 0, t0 = 0, paused = false, raf = 0, elapsed = 0;
    const DUR = 6500;
    const close = () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("keydown", onKey, true);
      root.classList.add("closing");
      setTimeout(() => root.remove(), 220);
    };
    root.__close = close;
    function show(i) {
      idx = Math.max(0, Math.min(list.length - 1, i));
      secs.forEach((s, j) => s.classList.toggle("on", j === idx));
      bars.forEach((b, j) => (b.style.transform = `scaleX(${j < idx ? 1 : 0})`));
      elapsed = 0;
      t0 = performance.now();
      const cnt = secs[idx].querySelector("[data-count]");
      if (cnt) {
        const target = Number(cnt.dataset.count);
        const s0 = performance.now();
        const step = () => {
          const u = Math.min(1, (performance.now() - s0) / 1600);
          cnt.textContent = fmtNum(target * (1 - Math.pow(1 - u, 3)));
          if (u < 1 && secs[idx].contains(cnt)) requestAnimationFrame(step);
        };
        step();
      }
    }
    function tick(now) {
      if (!paused) {
        elapsed += now - t0;
        const u = Math.min(1, elapsed / DUR);
        if (bars[idx]) bars[idx].style.transform = `scaleX(${u})`;
        if (u >= 1 && !list[idx].summary) show(idx + 1);
      }
      t0 = now;
      raf = requestAnimationFrame(tick);
    }
    const stage = root.querySelector(".w-stage");
    stage.addEventListener("click", (e) => {
      if (e.target.closest("[data-w-close], .w-x")) return close();
      if (e.target.closest("[data-w-save]")) return saveImage(st);
      if (e.target.closest("button")) return;
      const r = stage.getBoundingClientRect();
      if (e.clientX - r.left < r.width * 0.3) show(idx - 1);
      else if (idx < list.length - 1) show(idx + 1);
    });
    stage.addEventListener("pointerdown", () => { paused = true; });
    addEventListener("pointerup", () => { paused = false; }, { once: false });
    const onKey = (e) => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
      else if (e.key === "ArrowRight") show(idx + 1);
      else if (e.key === "ArrowLeft") show(idx - 1);
    };
    document.addEventListener("keydown", onKey, true);
    show(0);
    raf = requestAnimationFrame(tick);
    localStorage.setItem(SHOWN_KEY, String(y));
  }

  /* Zusammenfassung als Bild (1080 x 1920) */
  async function saveImage(st) {
    const c = document.createElement("canvas");
    c.width = 1080;
    c.height = 1920;
    const g = c.getContext("2d");
    const accent = getComputedStyle(document.documentElement).getPropertyValue("--sp-green").trim() || "#f2a93b";
    const grad = g.createLinearGradient(0, 0, 1080, 1920);
    grad.addColorStop(0, "#121212");
    grad.addColorStop(1, "#000000");
    g.fillStyle = grad;
    g.fillRect(0, 0, 1080, 1920);
    g.fillStyle = accent;
    g.globalAlpha = 0.35;
    g.beginPath(); g.arc(880, 260, 420, 0, 7); g.fill();
    g.globalAlpha = 1;
    g.fillStyle = "#fff";
    g.font = "800 92px Inter, system-ui, sans-serif";
    g.fillText(`Reson Wrapped ${st.year}`, 80, 220);
    g.font = "600 44px Inter, system-ui, sans-serif";
    g.fillStyle = "rgba(255,255,255,.65)";
    g.fillText(tr("Minuten"), 80, 360);
    g.fillStyle = "#fff";
    g.font = "800 140px Inter, system-ui, sans-serif";
    g.fillText(fmtNum(st.secs / 60), 80, 500);
    const col = (title, rows, x) => {
      g.fillStyle = "rgba(255,255,255,.65)";
      g.font = "600 40px Inter, system-ui, sans-serif";
      g.fillText(title, x, 680);
      g.fillStyle = "#fff";
      g.font = "700 44px Inter, system-ui, sans-serif";
      rows.slice(0, 5).forEach((r, i) => {
        let txt = `${i + 1}. ${r}`;
        while (g.measureText(txt).width > 440 && txt.length > 4) txt = txt.slice(0, -2) + "…";
        g.fillText(txt, x, 770 + i * 90);
      });
    };
    col(tr("Top-Songs"), st.tracks.map((x) => x.t), 80);
    col(tr("Top-Interpreten"), st.artists.map((a) => a[0]), 560);
    g.fillStyle = accent;
    g.font = "700 40px Inter, system-ui, sans-serif";
    g.fillText("Reson", 80, 1820);
    const blob = await new Promise((r) => c.toBlob(r, "image/png"));
    try {
      if (navigator.clipboard && window.ClipboardItem) {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        if (typeof showToast === "function") showToast(tr("Bild kopiert – einfach in einen Chat einfügen"));
      }
    } catch (_) { /* Zwischenablage gesperrt */ }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `Reson-Wrapped-${st.year}.png`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }

  /* Jedes Jahr am 1. Januar: Rueckblick aufs Vorjahr von selbst */
  function autoShow() {
    const now = new Date();
    if (now.getMonth() !== 0) return;
    const y = now.getFullYear() - 1;
    if (localStorage.getItem(SHOWN_KEY) === String(y)) return;
    if (!stats(y)) return;
    setTimeout(() => open(y), 2500);
  }
  setTimeout(autoShow, 4000);
  setInterval(autoShow, 3600 * 1000);

  window.ResonWrapped = { addSeconds, open, stats };
})();
