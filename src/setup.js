/* ===== Einrichtung beim ersten Start =====
   Wenige, ueberspringbare Schritte statt einer leeren App:
   1. Willkommen   2. Sprache + Aussehen   3. Name fuer Freunde
   4. (PC) Hintergrund und Autostart       5. Erste Musik
   Laeuft nur bei einer frischen Installation. Wer schon Einstellungen hat
   (Update von einer aelteren Version), sieht den Assistenten nicht. */
(function () {
  "use strict";
  const DONE_KEY = "resonSetupDone";
  if (localStorage.getItem(DONE_KEY)) return;
  // Update von einer aelteren Version: es gab beim Start schon Einstellungen
  // (theme-boot.js prueft das, bevor irgendetwas anderes schreibt).
  if (!window.__resonFirstRun) {
    localStorage.setItem(DONE_KEY, "1");
    return;
  }

  const tr = (s, v) => (window.t ? window.t(s, v) : s);
  const icon = (n) => (window.icon ? window.icon(n) : "");
  const T = window.__TAURI__;
  const isDesktop = !!(T && !/android/i.test(navigator.userAgent));

  const root = document.createElement("div");
  root.className = "setup";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.setAttribute("aria-labelledby", "setupTitle");
  root.innerHTML = `
    <div class="setup-card">
      <div class="setup-progress" aria-hidden="true"></div>
      <div class="setup-body"></div>
      <div class="setup-foot">
        <button type="button" class="btn-secondary setup-back"></button>
        <button type="button" class="btn-primary setup-next"></button>
      </div>
    </div>`;
  const body = root.querySelector(".setup-body");
  const back = root.querySelector(".setup-back");
  const next = root.querySelector(".setup-next");
  const progress = root.querySelector(".setup-progress");

  const choice = (name, items, current, onPick) => {
    const wrap = document.createElement("div");
    wrap.className = "setup-choices";
    wrap.setAttribute("role", "radiogroup");
    wrap.setAttribute("aria-label", name);
    items.forEach(([value, label, ic]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "setup-choice";
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(value === current));
      b.innerHTML = ic ? icon(ic) : "";
      b.append(document.createTextNode(label));
      b.addEventListener("click", () => {
        wrap.querySelectorAll(".setup-choice").forEach((x) => x.setAttribute("aria-checked", String(x === b)));
        onPick(value);
      });
      wrap.appendChild(b);
    });
    return wrap;
  };
  const toggleRow = (label, desc, on, onChange) => {
    const row = document.createElement("div");
    row.className = "setup-toggle";
    const txt = document.createElement("div");
    const l = document.createElement("b");
    l.textContent = label;
    const d = document.createElement("small");
    d.textContent = desc;
    txt.append(l, d);
    const sw = document.createElement("button");
    sw.type = "button";
    sw.className = "toggle-switch" + (on ? " active" : "");
    sw.setAttribute("role", "switch");
    sw.setAttribute("aria-checked", String(on));
    sw.setAttribute("aria-label", label);
    sw.addEventListener("click", () => {
      const v = sw.getAttribute("aria-checked") !== "true";
      sw.classList.toggle("active", v);
      sw.setAttribute("aria-checked", String(v));
      onChange(v);
    });
    row.append(txt, sw);
    return row;
  };
  const heading = (title, text) => {
    const h = document.createElement("h2");
    h.id = "setupTitle";
    h.className = "setup-title";
    h.textContent = title;
    const p = document.createElement("p");
    p.className = "setup-text";
    p.textContent = text;
    return [h, p];
  };

  const desktopPrefs = { autostart: false, closeToTray: true };
  let name = "";

  const steps = [
    {
      render() {
        const logo = document.createElement("img");
        logo.src = "icon.svg";
        logo.alt = "";
        logo.className = "setup-logo";
        body.append(logo, ...heading(tr("Willkommen bei Reson"), tr("Deine Musik, auf deinem Gerät, ohne Abo. In einer Minute ist alles eingerichtet.")));
      },
      next: tr("Los geht's"),
    },
    {
      render() {
        body.append(...heading(tr("Sprache und Aussehen"), tr("Lässt sich später jederzeit in den Einstellungen ändern.")));
        const lang = localStorage.getItem("appLanguage") || (navigator.language || "de").slice(0, 2);
        body.append(choice(tr("Sprache"), [["de", "Deutsch"], ["en", "English"]], lang === "en" ? "en" : "de", (v) => {
          if (typeof window.setLanguage === "function") window.setLanguage(v);
          renderStep(); // Texte sofort in der neuen Sprache
        }));
        const mode = localStorage.getItem("themeMode") || "system";
        body.append(choice(tr("Erscheinungsbild"), [["system", tr("System"), "monitor"], ["dark", tr("Dunkel")], ["light", tr("Hell")]], mode, (v) => {
          const btn = document.querySelector(`#themeModeSwitch [data-mode="${v}"]`);
          if (btn) btn.click();
          else localStorage.setItem("themeMode", v);
        }));
      },
    },
    {
      render() {
        body.append(...heading(tr("Wie sollen dich Freunde sehen?"), tr("Dein Name erscheint bei Freunden, mit denen du Codes tauschst. Kein Konto nötig.")));
        const input = document.createElement("input");
        input.type = "text";
        input.className = "setup-input";
        input.maxLength = 40;
        input.placeholder = tr("Dein Name");
        input.autocomplete = "nickname";
        input.value = name;
        input.setAttribute("aria-label", tr("Dein Name"));
        input.addEventListener("input", () => { name = input.value.trim().slice(0, 40); });
        body.append(input);
        setTimeout(() => input.focus(), 120);
      },
      leave() {
        if (!name) return;
        try {
          const me = JSON.parse(localStorage.getItem("friendsIdentity") || "null");
          if (me) {
            me.name = name;
            localStorage.setItem("friendsIdentity", JSON.stringify(me));
            document.dispatchEvent(new CustomEvent("i18n-changed")); // Freunde-Seite neu zeichnen
          }
        } catch (_) {}
      },
    },
    ...(isDesktop ? [{
      render() {
        body.append(...heading(tr("Im Hintergrund"), tr("So läuft Musik weiter, auch wenn das Fenster zu ist.")));
        body.append(toggleRow(tr("Beim Schließen weiterlaufen"), tr("Das X versteckt Reson nur, Steuerung über das Symbol neben der Uhr."), desktopPrefs.closeToTray, (v) => { desktopPrefs.closeToTray = v; }));
        body.append(toggleRow(tr("Mit dem System starten"), tr("Reson startet automatisch nach der Anmeldung."), desktopPrefs.autostart, (v) => { desktopPrefs.autostart = v; }));
      },
      leave() {
        T.core.invoke("set_desktop_settings", { closeToTray: desktopPrefs.closeToTray, autostart: desktopPrefs.autostart }).catch(() => {});
      },
    }] : []),
    {
      render() {
        body.append(...heading(tr("Deine erste Musik"), tr("Füge einen Link ein oder hol Songs, die schon auf deinem Gerät liegen.")));
        const grid = document.createElement("div");
        grid.className = "setup-actions";
        const action = (ic, label, desc, fn) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "setup-action";
          b.innerHTML = icon(ic);
          const s = document.createElement("span");
          const l = document.createElement("b");
          l.textContent = label;
          const d = document.createElement("small");
          d.textContent = desc;
          s.append(l, d);
          b.append(s);
          b.addEventListener("click", () => { finish(); fn(); });
          grid.appendChild(b);
        };
        action("link", tr("Link einfügen"), tr("YouTube Music, YouTube oder Spotify"), () => openAdd("link"));
        action("folder", tr("Vom Gerät importieren"), tr("Ordner oder ZIP mit Songs"), () => openAdd("local"));
        body.append(grid);
      },
      next: tr("Später"),
    },
  ];

  function openAdd(src) {
    const link = document.querySelector('a[href="downloader.html"]');
    if (link) link.click();
    setTimeout(() => window.ResonAddMusic && window.ResonAddMusic.setSource(src), 60);
  }

  let index = 0;
  function renderStep(dir) {
    const step = steps[index];
    body.textContent = "";
    body.classList.remove("in-fwd", "in-back");
    void body.offsetWidth;
    body.classList.add(dir === "back" ? "in-back" : "in-fwd");
    step.render();
    progress.textContent = "";
    steps.forEach((_, i) => {
      const dot = document.createElement("i");
      if (i <= index) dot.className = "on";
      progress.appendChild(dot);
    });
    back.textContent = index === 0 ? tr("Überspringen") : tr("Zurück");
    next.textContent = step.next || (index === steps.length - 1 ? tr("Fertig") : tr("Weiter"));
  }
  function finish() {
    localStorage.setItem(DONE_KEY, "1");
    root.classList.add("is-closing");
    setTimeout(() => root.remove(), 260);
  }
  next.addEventListener("click", () => {
    const step = steps[index];
    if (step.leave) step.leave();
    if (index === steps.length - 1) return finish();
    index++;
    renderStep("fwd");
  });
  back.addEventListener("click", () => {
    if (index === 0) return finish();
    index--;
    renderStep("back");
  });
  root.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.tagName === "INPUT") next.click();
    // Escape ueberspringt die Einrichtung (alles bleibt bei den Standards).
    if (e.key === "Escape") {
      e.stopPropagation();
      finish();
    }
  });

  function start() {
    // Ein offenes Update-Fenster zuerst fertig werden lassen, statt zwei
    // Fenster uebereinander zu stapeln.
    if (document.querySelector(".upd-overlay.is-open")) {
      setTimeout(start, 1500);
      return;
    }
    document.body.appendChild(root);
    renderStep();
    setTimeout(() => next.focus(), 50);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else setTimeout(start, 300);
})();
