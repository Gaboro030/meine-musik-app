/* ===== Einrichtung beim ersten Start (v0.6) =====
   Kurze, ueberspringbare Schritte, die jeweils etwas Echtes einstellen:
   1. Willkommen               - was Reson kann
   2. Sprache und Aussehen     - Sprache, Hell/Dunkel, Akzentfarbe (live)
   3. Klang                    - Download-Format/Qualitaet, DJ-Uebergaenge,
                                 Lautstaerke angleichen
   4. (PC) Downloader bereit   - ffmpeg wird hier schon eingerichtet, mit
                                 Fortschritt - der erste Download startet dann
                                 sofort
   5. Name fuer Freunde
   6. (PC) Hintergrund und Autostart
   7. Erste Musik
   Laeuft nur bei einer frischen Installation. Wer schon Einstellungen hat
   (Update von einer aelteren Version), sieht den Assistenten nicht.
   Tastatur: Enter = weiter, Pfeil links/rechts = zurueck/weiter, Esc = ueberspringen. */
(function () {
  "use strict";
  const DONE_KEY = "resonSetupDone";
  if (localStorage.getItem(DONE_KEY)) return;
  if (!window.__resonFirstRun) {
    localStorage.setItem(DONE_KEY, "1");
    return;
  }

  const tr = (s, v) => (window.t ? window.t(s, v) : s);
  const icon = (n) => (window.icon ? window.icon(n) : "");
  const T = window.__TAURI__;
  const isAndroid = /android/i.test(navigator.userAgent);
  const isDesktop = !!(T && !isAndroid);
  const invoke = (cmd, args) => (T && T.core ? T.core.invoke(cmd, args) : Promise.reject(new Error("no tauri")));
  const listen = (ev, fn) => (T && T.event ? T.event.listen(ev, fn) : Promise.resolve(() => {}));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- Geruest ---------- */
  const root = document.createElement("div");
  root.className = "setup";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.setAttribute("aria-labelledby", "setupTitle");
  root.innerHTML = `
    <div class="setup-card">
      <div class="setup-head">
        <span class="setup-count" aria-live="polite"></span>
        <button type="button" class="setup-skip"></button>
      </div>
      <div class="setup-progress" aria-hidden="true"><i></i></div>
      <div class="setup-stage"><div class="setup-body"></div></div>
      <div class="setup-foot">
        <button type="button" class="btn-secondary setup-back"></button>
        <button type="button" class="btn-primary setup-next"></button>
      </div>
    </div>`;
  const card = root.querySelector(".setup-card");
  const stage = root.querySelector(".setup-stage");
  let body = root.querySelector(".setup-body");
  const back = root.querySelector(".setup-back");
  const next = root.querySelector(".setup-next");
  const skip = root.querySelector(".setup-skip");
  const count = root.querySelector(".setup-count");
  const bar = root.querySelector(".setup-progress i");

  /* ---------- Bausteine ---------- */
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const heading = (title, text) => {
    const h = el("h2", "setup-title", title);
    h.id = "setupTitle";
    return [h, el("p", "setup-text", text)];
  };
  const label = (text) => el("div", "setup-label", text);

  function choice(name, items, current, onPick, cls) {
    const wrap = el("div", "setup-choices" + (cls ? " " + cls : ""));
    wrap.setAttribute("role", "radiogroup");
    wrap.setAttribute("aria-label", name);
    items.forEach(([value, text, ic, sub]) => {
      const b = el("button", "setup-choice");
      b.type = "button";
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(value === current));
      if (ic) b.insertAdjacentHTML("beforeend", icon(ic));
      const s = el("span", "setup-choice-text");
      s.append(el("b", null, text));
      if (sub) s.append(el("small", null, sub));
      b.append(s);
      b.addEventListener("click", () => {
        wrap.querySelectorAll(".setup-choice").forEach((x) => x.setAttribute("aria-checked", String(x === b)));
        onPick(value, b);
      });
      wrap.appendChild(b);
    });
    // Pfeiltasten innerhalb der Gruppe
    wrap.addEventListener("keydown", (e) => {
      if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
      const all = [...wrap.querySelectorAll(".setup-choice")];
      const i = all.indexOf(document.activeElement);
      if (i < 0) return;
      e.preventDefault();
      e.stopPropagation();
      const j = (i + (e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1) + all.length) % all.length;
      all[j].focus();
      all[j].click();
    });
    return wrap;
  }

  function toggleRow(text, desc, on, onChange, ic) {
    const row = el("label", "setup-toggle");
    if (ic) row.insertAdjacentHTML("beforeend", icon(ic));
    const txt = el("div", "setup-toggle-text");
    txt.append(el("b", null, text), el("small", null, desc));
    const sw = el("button", "toggle-switch" + (on ? " active" : ""));
    sw.type = "button";
    sw.setAttribute("role", "switch");
    sw.setAttribute("aria-checked", String(on));
    sw.setAttribute("aria-label", text);
    sw.addEventListener("click", (e) => {
      e.preventDefault();
      const v = sw.getAttribute("aria-checked") !== "true";
      sw.classList.toggle("active", v);
      sw.setAttribute("aria-checked", String(v));
      onChange(v);
    });
    row.append(txt, sw);
    return row;
  }

  /* ---------- Zustand ---------- */
  const desktopPrefs = { autostart: false, closeToTray: true };
  let name = "";
  const quality = (() => {
    try { return Object.assign({ format: "mp3", bitrate: "320", quality: "best" }, JSON.parse(localStorage.getItem("downloadQualityPreset") || "null") || {}); }
    catch (_) { return { format: "mp3", bitrate: "320", quality: "best" }; }
  })();
  const saveQuality = () => {
    try { localStorage.setItem("downloadQualityPreset", JSON.stringify(quality)); } catch (_) {}
  };
  let dj = localStorage.getItem("djBeatmatchEnabled") === "1";
  let normalize = localStorage.getItem("loudnessNormalize") !== "0";

  // ffmpeg-Einrichtung: laeuft einmal im Hintergrund weiter, auch wenn man
  // den Schritt verlaesst.
  const ff = { state: "idle", pct: 0, err: "", listeners: new Set() };
  const ffNotify = () => ff.listeners.forEach((fn) => fn());
  async function ffStart() {
    if (!isDesktop || ff.state === "running" || ff.state === "done") return;
    ff.state = "running";
    ff.err = "";
    ffNotify();
    let un = () => {};
    try {
      un = await listen("ffmpeg-setup", (e) => { ff.pct = (e.payload && e.payload.percent) || 0; ffNotify(); });
      await invoke("ffmpeg_prepare");
      ff.state = "done";
      ff.pct = 100;
    } catch (e) {
      ff.state = "error";
      ff.err = String((e && e.message) || e || "");
    } finally {
      try { un(); } catch (_) {}
      ffNotify();
    }
  }
  if (isDesktop) {
    invoke("ffmpeg_status").then((s) => { if (s && s.available) { ff.state = "done"; ff.pct = 100; ffNotify(); } }).catch(() => {});
  }

  /* ---------- Schritte ---------- */
  const steps = [
    {
      id: "welcome",
      render() {
        const hero = el("div", "setup-hero");
        const logo = el("img", "setup-logo");
        logo.src = "icon.svg";
        logo.alt = "";
        hero.append(logo);
        body.append(hero, ...heading(tr("Willkommen bei Reson"), tr("Deine Musik, auf deinem Gerät, ohne Abo. In einer Minute ist alles eingerichtet.")));
        const list = el("ul", "setup-features");
        [
          ["download", tr("Songs und Playlists speichern"), tr("Von YouTube Music, YouTube oder Spotify – mit Cover.")],
          ["shuffle", tr("Übergänge wie ein DJ"), tr("Im Takt gemischt, auf Wunsch automatisch.")],
          ["users", tr("Zusammen hören"), tr("Mit Freunden, auf der Party, auf allen Geräten.")],
        ].forEach(([ic, b, s], i) => {
          const li = el("li", "setup-feature");
          li.style.setProperty("--i", String(i));
          li.insertAdjacentHTML("beforeend", icon(ic));
          const t = el("span");
          t.append(el("b", null, b), el("small", null, s));
          li.append(t);
          list.append(li);
        });
        body.append(list);
      },
      next: tr("Los geht's"),
    },
    {
      id: "look",
      render() {
        body.append(...heading(tr("Sprache und Aussehen"), tr("Lässt sich später jederzeit in den Einstellungen ändern.")));
        const lang = localStorage.getItem("appLanguage") || (navigator.language || "de").slice(0, 2);
        body.append(label(tr("Sprache")), choice(tr("Sprache"), [["de", "Deutsch"], ["en", "English"]], lang === "en" ? "en" : "de", (v) => {
          if (typeof window.setLanguage === "function") window.setLanguage(v);
          renderStep(null, true); // Texte sofort in der neuen Sprache
        }));
        const mode = localStorage.getItem("themeMode") || "system";
        body.append(label(tr("Erscheinungsbild")), choice(tr("Erscheinungsbild"), [["system", tr("System"), "monitor"], ["dark", tr("Dunkel"), "moon"], ["light", tr("Hell"), "sparkles"]], mode, (v) => {
          const btn = document.querySelector(`#themeModeSwitch [data-mode="${v}"]`);
          if (btn) btn.click();
          else localStorage.setItem("themeMode", v);
        }));
        // Akzentfarben: dieselben Felder wie in den Einstellungen
        const swatches = [...document.querySelectorAll("#accentPicker [data-accent], .accent-picker [data-accent]")];
        if (swatches.length) {
          body.append(label(tr("Akzentfarbe")));
          const row = el("div", "setup-swatches");
          row.setAttribute("role", "radiogroup");
          row.setAttribute("aria-label", tr("Akzentfarbe"));
          const cur = (localStorage.getItem("uiAccentColor") || "").toLowerCase();
          swatches.forEach((src) => {
            const v = src.dataset.accent || "";
            const b = el("button", "setup-swatch" + (v ? "" : " is-auto"));
            b.type = "button";
            b.setAttribute("role", "radio");
            b.setAttribute("aria-label", src.getAttribute("aria-label") || v || tr("Theme-Standard"));
            b.setAttribute("aria-checked", String(v.toLowerCase() === cur));
            if (v) b.style.setProperty("--swatch", v);
            b.addEventListener("click", () => {
              row.querySelectorAll(".setup-swatch").forEach((x) => x.setAttribute("aria-checked", String(x === b)));
              src.click(); // gleicher Weg wie in den Einstellungen (inkl. Speichern)
            });
            row.append(b);
          });
          body.append(row);
        }
      },
    },
    {
      id: "sound",
      render() {
        body.append(...heading(tr("Klang"), tr("Wie deine Songs gespeichert und abgespielt werden.")));
        const formats = [
          ["mp3", "MP3", "music", tr("Läuft überall")],
          ...(isAndroid ? [] : [["flac", "FLAC", "disc", tr("Verlustfrei, größer")], ["opus", "Opus", "waveform", tr("Original von YouTube")]]),
        ];
        body.append(label(tr("Format")), choice(tr("Format"), formats, quality.format, (v) => {
          quality.format = v;
          saveQuality();
          bitrates.classList.toggle("is-off", v !== "mp3");
        }, "is-cards"));
        const bitrates = choice(tr("Qualität"), [["320", "320 kbps", null, tr("Beste")], ["256", "256 kbps"], ["192", "192 kbps", null, tr("Kleiner")]],
          quality.bitrate, (v) => { quality.bitrate = v; saveQuality(); }, "is-compact");
        bitrates.classList.toggle("is-off", quality.format !== "mp3");
        body.append(bitrates);
        body.append(toggleRow(tr("DJ-Übergänge"), tr("Songs gehen im Takt ineinander über, kurze leise Stellen werden dafür gekürzt."), dj, (v) => {
          dj = v;
          const sw = document.getElementById("djBeatmatchToggleSwitch");
          if (sw && sw.getAttribute("aria-checked") !== String(v)) sw.click();
          else localStorage.setItem("djBeatmatchEnabled", v ? "1" : "0");
        }, "shuffle"));
        body.append(toggleRow(tr("Lautstärke angleichen"), tr("Leise und laute Songs klingen gleich laut."), normalize, (v) => {
          normalize = v;
          const sw = document.getElementById("normalizeToggleSwitch");
          if (sw && sw.getAttribute("aria-checked") !== String(v)) sw.click();
          else localStorage.setItem("loudnessNormalize", v ? "1" : "0");
        }, "volume-2"));
      },
    },
    ...(isDesktop ? [{
      id: "ffmpeg",
      enter() { ffStart(); },
      render() {
        body.append(...heading(tr("Downloader vorbereiten"), tr("Für MP3, FLAC und Cover braucht Reson ffmpeg. Es wird einmalig eingerichtet (ca. 90 MB) – das läuft im Hintergrund weiter.")));
        const box = el("div", "setup-task");
        const ic = el("div", "setup-task-icon");
        const txt = el("div", "setup-task-text");
        const title = el("b");
        const sub = el("small");
        txt.append(title, sub);
        const meter = el("div", "setup-meter");
        const fill = el("i");
        meter.append(fill);
        const retry = el("button", "btn-secondary setup-retry", tr("Erneut versuchen"));
        retry.type = "button";
        retry.addEventListener("click", () => { ff.state = "idle"; ffStart(); });
        box.append(ic, txt, meter, retry);
        body.append(box);
        const paint = () => {
          box.dataset.state = ff.state;
          ic.innerHTML = icon(ff.state === "done" ? "check" : ff.state === "error" ? "alert" : "download");
          title.textContent = ff.state === "done" ? tr("Bereit") : ff.state === "error" ? tr("Einrichtung fehlgeschlagen") : tr("Wird eingerichtet …");
          sub.textContent = ff.state === "done" ? tr("Downloads starten sofort.") : ff.state === "error" ? (ff.err || tr("Keine Verbindung?")) + " " + tr("Beim ersten Download wird es erneut versucht.") : `${Math.round(ff.pct)} %`;
          fill.style.transform = `scaleX(${Math.max(0.02, ff.pct / 100)})`;
        };
        paint();
        ff.listeners.add(paint);
        return () => ff.listeners.delete(paint);
      },
    }] : []),
    {
      id: "name",
      render() {
        body.append(...heading(tr("Wie sollen dich Freunde sehen?"), tr("Dein Name erscheint bei Freunden, mit denen du Codes tauschst. Kein Konto nötig.")));
        const input = el("input", "setup-input");
        input.type = "text";
        input.maxLength = 40;
        input.placeholder = tr("Dein Name");
        input.autocomplete = "nickname";
        input.value = name;
        input.setAttribute("aria-label", tr("Dein Name"));
        input.addEventListener("input", () => { name = input.value.trim().slice(0, 40); });
        body.append(input, el("p", "setup-hint", tr("Optional – du kannst das auch leer lassen.")));
        setTimeout(() => input.focus(), 260);
      },
      leave() {
        if (!name) return;
        try {
          const me = JSON.parse(localStorage.getItem("friendsIdentity") || "null");
          if (me) {
            me.name = name;
            localStorage.setItem("friendsIdentity", JSON.stringify(me));
            document.dispatchEvent(new CustomEvent("i18n-changed"));
          }
        } catch (_) {}
      },
    },
    ...(isDesktop ? [{
      id: "desktop",
      render() {
        body.append(...heading(tr("Im Hintergrund"), tr("So läuft Musik weiter, auch wenn das Fenster zu ist.")));
        body.append(toggleRow(tr("Beim Schließen weiterlaufen"), tr("Das X versteckt Reson nur, Steuerung über das Symbol neben der Uhr."), desktopPrefs.closeToTray, (v) => { desktopPrefs.closeToTray = v; }, "x"));
        body.append(toggleRow(tr("Mit dem System starten"), tr("Reson startet automatisch nach der Anmeldung."), desktopPrefs.autostart, (v) => { desktopPrefs.autostart = v; }, "power"));
      },
      leave() {
        invoke("set_desktop_settings", { closeToTray: desktopPrefs.closeToTray, autostart: desktopPrefs.autostart }).catch(() => {});
      },
    }] : []),
    {
      id: "music",
      render() {
        body.append(...heading(tr("Deine erste Musik"), tr("Füge einen Link ein oder hol Songs, die schon auf deinem Gerät liegen.")));
        const grid = el("div", "setup-actions");
        const action = (ic, text, desc, fn, i) => {
          const b = el("button", "setup-action");
          b.type = "button";
          b.style.setProperty("--i", String(i));
          b.insertAdjacentHTML("beforeend", icon(ic));
          const s = el("span");
          s.append(el("b", null, text), el("small", null, desc));
          b.append(s);
          b.insertAdjacentHTML("beforeend", `<span class="setup-action-arrow" aria-hidden="true">${icon("chevron-right")}</span>`);
          b.addEventListener("click", () => { finish(); fn(); });
          grid.appendChild(b);
        };
        action("link", tr("Link einfügen"), tr("YouTube Music, YouTube oder Spotify"), () => openAdd("link"), 0);
        action("folder", tr("Vom Gerät importieren"), tr("Ordner oder ZIP mit Songs"), () => openAdd("local"), 1);
        body.append(grid);
      },
      next: tr("Später"),
    },
  ];

  function openAdd(src) {
    const link = document.querySelector('a[href="downloader.html"]');
    if (link) link.click();
    else if (typeof window.showView === "function") window.showView("downloader");
    setTimeout(() => window.ResonAddMusic && window.ResonAddMusic.setSource(src), 80);
  }

  /* ---------- Ablauf ---------- */
  let index = 0;
  let cleanup = null;

  function paintChrome() {
    const step = steps[index];
    count.textContent = tr("Schritt {a} von {b}", { a: index + 1, b: steps.length });
    bar.style.transform = `scaleX(${(index + 1) / steps.length})`;
    skip.textContent = tr("Überspringen");
    skip.hidden = index === steps.length - 1;
    back.textContent = tr("Zurück");
    back.classList.toggle("is-hidden", index === 0);
    next.textContent = step.next || (index === steps.length - 1 ? tr("Fertig") : tr("Weiter"));
  }

  /* Schrittwechsel: alter Inhalt gleitet raus, neuer rein, die Karte
     waechst/schrumpft weich auf die neue Hoehe. */
  function renderStep(dir, instant) {
    const step = steps[index];
    if (cleanup) { try { cleanup(); } catch (_) {} cleanup = null; }
    const old = body;
    const fresh = el("div", "setup-body");
    const h0 = stage.offsetHeight;
    body = fresh;
    const c = step.render();
    if (typeof c === "function") cleanup = c;
    if (step.enter) step.enter();
    paintChrome();

    const animate = !instant && !reduced.matches && dir && old.isConnected && old.childNodes.length;
    if (!animate) {
      old.replaceWith(fresh);
      if (!instant && !reduced.matches) fresh.classList.add("is-first");
      return;
    }
    const sign = dir === "back" ? -1 : 1;
    old.classList.add("is-leaving");
    old.style.setProperty("--dir", String(sign));
    fresh.classList.add("is-entering");
    fresh.style.setProperty("--dir", String(sign));
    stage.classList.add("is-moving");
    stage.append(fresh);
    const h1 = stage.offsetHeight;
    stage.animate([{ height: h0 + "px" }, { height: h1 + "px" }], { duration: 340, easing: "cubic-bezier(0.32, 0.72, 0, 1)" });
    setTimeout(() => {
      old.remove();
      fresh.classList.remove("is-entering");
      stage.classList.remove("is-moving");
    }, 360);
  }

  function go(delta) {
    const step = steps[index];
    if (delta > 0 && step.leave) step.leave();
    if (delta > 0 && index === steps.length - 1) return finish();
    if (delta < 0 && index === 0) return;
    index += delta;
    renderStep(delta > 0 ? "fwd" : "back");
  }

  function finish() {
    if (root.classList.contains("is-closing")) return;
    const step = steps[index];
    if (step.leave && step.id !== "music") step.leave();
    if (cleanup) { try { cleanup(); } catch (_) {} cleanup = null; }
    localStorage.setItem(DONE_KEY, "1");
    // ffmpeg nicht abbrechen - die Einrichtung laeuft im Hintergrund weiter
    if (isDesktop && ff.state === "idle") ffStart();
    root.classList.add("is-closing");
    setTimeout(() => root.remove(), reduced.matches ? 0 : 320);
  }

  next.addEventListener("click", () => go(1));
  back.addEventListener("click", () => go(-1));
  skip.addEventListener("click", finish);
  root.addEventListener("keydown", (e) => {
    const inInput = e.target.tagName === "INPUT";
    if (e.key === "Enter" && inInput) { e.preventDefault(); go(1); }
    else if (e.key === "ArrowRight" && !inInput && !e.target.closest(".setup-choices, .setup-swatches")) go(1);
    else if (e.key === "ArrowLeft" && !inInput && !e.target.closest(".setup-choices, .setup-swatches")) go(-1);
    else if (e.key === "Escape") { e.stopPropagation(); finish(); }
    else if (e.key === "Tab") {
      // Fokus bleibt im Dialog
      const f = [...card.querySelectorAll("button:not([hidden]):not(.is-hidden), input, [tabindex]:not([tabindex='-1'])")].filter((x) => x.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  document.addEventListener("i18n-changed", () => { if (root.isConnected) paintChrome(); });

  function start() {
    if (document.querySelector(".upd-overlay.is-open")) {
      setTimeout(start, 1500);
      return;
    }
    document.body.appendChild(root);
    renderStep(null);
    setTimeout(() => next.focus(), 60);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else setTimeout(start, 300);
})();
