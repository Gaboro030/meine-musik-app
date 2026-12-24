/* Mini-Player-Fenster (siehe src-tauri/src/mini.rs). Zeigt nur an und
   schickt Knopfdruecke ans Hauptfenster - die Wiedergabe laeuft dort. */
(function () {
  "use strict";
  const T = window.__TAURI__;
  if (!T || !T.event) return;
  const $ = (id) => document.getElementById(id);
  const PLAY = "M8 5.2 L13 8.4 L13 15.6 L8 18.8 Z M13 8.4 L19.2 12 L19.2 12 L13 15.6 Z";
  const PAUSE = "M6.5 5 L10.2 5 L10.2 19 L6.5 19 Z M13.8 5 L17.5 5 L17.5 19 L13.8 19 Z";
  let st = { position: 0, duration: 0, playing: false, at: performance.now(), rate: 1 };
  const fmt = (s) => {
    if (!isFinite(s) || s < 0) s = 0;
    return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  };
  const send = (action, value) => T.event.emitTo("main", "mini-cmd", { action, value }).catch(() => {});

  const L = {
    de: { open: "Reson öffnen", close: "Schließen", like: "Merken", prev: "Zurück", next: "Weiter", play: "Abspielen", pause: "Pausieren" },
    en: { open: "Open Reson", close: "Close", like: "Like", prev: "Previous", next: "Next", play: "Play", pause: "Pause" },
  };
  let lang = "de";
  function labels() {
    const l = L[lang] || L.de;
    [["restore", l.open], ["close", l.close], ["like", l.like], ["prev", l.prev], ["next", l.next]].forEach(([id, txt]) => {
      $(id).title = txt;
      $(id).setAttribute("aria-label", txt);
    });
    const p = st.playing ? l.pause : l.play;
    $("play").title = p;
    $("play").setAttribute("aria-label", p);
  }

  let lastCover = "";
  T.event.listen("mini-state", (e) => {
    const s = e.payload || {};
    st = { ...st, ...s, at: performance.now() };
    $("title").textContent = s.title || "Reson";
    $("artist").textContent = s.artist || "";
    document.title = s.title ? `${s.title} – Reson` : "Reson";
    if (s.cover && s.cover !== lastCover) {
      lastCover = s.cover;
      $("cover").src = s.cover;
      $("bg").style.backgroundImage = `url("${s.cover.replace(/"/g, "%22")}")`;
      $("bg").classList.add("on");
      $("cover").classList.add("bump");
      setTimeout(() => $("cover").classList.remove("bump"), 180);
    }
    if (s.accent) document.documentElement.style.setProperty("--accent", s.accent);
    $("play").classList.toggle("is-playing", !!s.playing);
    $("playPath").setAttribute("d", s.playing ? PAUSE : PLAY); // ohne CSS-"d" (WebKitGTK) ohne Uebergang
    $("like").classList.toggle("on", !!s.liked);
    if (s.lang) lang = s.lang;
    labels();
  });

  function frame() {
    const pos = st.playing ? st.position + ((performance.now() - st.at) / 1000) * (st.rate || 1) : st.position;
    const d = st.duration || 0;
    $("fill").style.width = d ? `${Math.min(100, (pos / d) * 100)}%` : "0";
    $("time").textContent = fmt(pos);
    $("dur").textContent = fmt(d);
    // Eine Sekundenanzeige und ein schmaler Balken: 10-mal pro Sekunde reicht.
    setTimeout(frame, 100);
  }
  frame();

  $("play").addEventListener("click", () => send("playpause"));
  $("prev").addEventListener("click", () => send("prev"));
  $("next").addEventListener("click", () => send("next"));
  $("like").addEventListener("click", () => send("like"));
  $("restore").addEventListener("click", () => T.core.invoke("mini_player_restore").catch(() => {}));
  $("close").addEventListener("click", () => send("close"));
  $("cover").addEventListener("dblclick", () => T.core.invoke("mini_player_restore").catch(() => {}));
  $("prog").addEventListener("click", (e) => {
    const r = $("prog").getBoundingClientRect();
    const pct = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    send("seek", pct);
    st.position = pct * (st.duration || 0);
    st.at = performance.now();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === " ") { e.preventDefault(); send("playpause"); }
    else if (e.key === "ArrowRight") send("next");
    else if (e.key === "ArrowLeft") send("prev");
    else if (e.key === "Escape") send("close");
  });
  // Bescheid sagen, dass das Fenster bereit ist - dann kommt sofort der Stand.
  send("ready");
})();
