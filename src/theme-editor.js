/* ===== Theme-Editor ("Eigenes Theme gestalten") =====
   Ein eigenes Fenster statt fuenf Farbfeldern: alles am Aussehen laesst
   sich einstellen, mit Live-Vorschau (die ganze App wechselt sofort mit,
   dazu eine Mini-Vorschau im Fenster).

   PC: Fenster mit Bereichen links und Vorschau rechts.
   Handy: Vollbild-Blatt; oben Vorschau, darunter Reiter, unten Abbrechen /
   Speichern in Daumenreichweite. Zurueck-Geste = Abbrechen.

   Bereiche: Farben, Schrift, Form, Effekte, Teilen. Abbrechen stellt den
   alten Stand wieder her, egal auf welchem Weg (Knopf, Zurueck, Escape). */
(function () {
  "use strict";
  const tr = (s, v) => (window.t ? window.t(s, v) : s);
  const API = () => window.ResonThemes;

  const PRESETS = [
    ["reson", "Reson"],
    ["spotify-green", "Grünfunk"],
    ["amoled-schwarz", "AMOLED"],
    ["glass-clear", "Klarglas (Beta)"],
    ["glass-frost", "Milchglas (Beta)"],
  ];
  const FONT_OPTS = [
    ["inter", "Standard (Inter)"], ["system", "System"], ["serif", "Serifen (elegant)"],
    ["mono", "Monospace (Terminal)"], ["rounded", "Weich / Rund"],
  ];

  const isHex = (v) => /^#[0-9a-f]{6}$/i.test(v || "");
  function hexOf(v, fallback) {
    if (isHex(v)) return v;
    const m = String(v || "").match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (m) return "#" + [m[1], m[2], m[3]].map((x) => Number(x).toString(16).padStart(2, "0")).join("");
    return fallback;
  }

  function presetValues(name) {
    const api = API();
    const pal = api.paletteOf(name);
    const th = api.THEMES[name];
    if (!pal || !th) return null;
    const glass = th.glass || "none";
    return {
      accent: hexOf(pal["--sp-green"], "#1db954"),
      accentHover: "",
      bg: glass !== "none" ? "#0b1020" : hexOf(pal["--sp-bg"], "#121212"),
      elevated: glass !== "none" ? "#1a2236" : hexOf(pal["--sp-elevated"], "#181818"),
      elevatedHover: "",
      text: hexOf(pal["--sp-text"], "#ffffff"),
      muted: hexOf(pal["--sp-muted"], "#a7a7a7"),
      border: "#ffffff",
      borderAlpha: 10,
      gradTop: "",
      font: th.font || "inter",
      radius: (th.radius && th.radius[0]) || 12,
      glass,
    };
  }

  /* Harmonische Zufallspalette (HSL): dunkler Grund, ein kraeftiger Akzent */
  function hsl(h, s, l) {
    s /= 100; l /= 100;
    const k = (n) => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return "#" + [f(0), f(8), f(4)].map((x) => Math.round(x * 255).toString(16).padStart(2, "0")).join("");
  }
  function randomPalette() {
    const h = Math.floor(Math.random() * 360);
    const light = Math.random() < 0.2;
    return light
      ? { accent: hsl(h, 70, 42), bg: hsl(h, 20, 96), elevated: "#ffffff", text: hsl(h, 25, 12), muted: hsl(h, 10, 38) }
      : { accent: hsl(h, 80, 60), bg: hsl((h + 200) % 360, 22, 7), elevated: hsl((h + 200) % 360, 18, 12), text: "#ffffff", muted: hsl(h, 12, 72) };
  }

  let overlay = null;

  function open() {
    const api = API();
    if (!api || overlay) return;
    const before = api.loadCustom();
    const prevTheme = api.current();
    let v = Object.assign({}, before);
    let tab = "colors";

    overlay = document.createElement("div");
    overlay.className = "reson-sheet theme-editor-overlay";
    overlay.innerHTML = `
      <div class="reson-sheet-card theme-editor" role="dialog" aria-modal="true" aria-labelledby="teTitle">
        <header class="te-head">
          <button type="button" class="te-head-btn te-cancel" data-i18n="Abbrechen">Abbrechen</button>
          <h3 id="teTitle" data-i18n="Eigenes Theme">Eigenes Theme</h3>
          <button type="button" class="te-head-btn te-save-top" data-i18n="Fertig">Fertig</button>
        </header>
        <div class="te-layout">
          <aside class="te-preview-col">
            <div class="te-preview" aria-hidden="true">
              <div class="tp-side"><div class="tp-logo"></div><div class="tp-nav on"></div><div class="tp-nav"></div><div class="tp-nav"></div></div>
              <div class="tp-main">
                <div class="tp-title"></div>
                <div class="tp-row"><span class="tp-cov"></span><span class="tp-lines"><i></i><b></b></span></div>
                <div class="tp-row on"><span class="tp-cov"></span><span class="tp-lines"><i></i><b></b></span></div>
                <div class="tp-row"><span class="tp-cov"></span><span class="tp-lines"><i></i><b></b></span></div>
                <div class="tp-btn"></div>
              </div>
              <div class="tp-bar"><span class="tp-cov"></span><span class="tp-prog"><i></i></span><span class="tp-play"></span></div>
            </div>
            <div class="te-presets" role="group" aria-label="Vorlage"></div>
            <button type="button" class="btn-secondary te-dice" data-icon="sparkles"><span data-i18n="Zufallsfarben">Zufallsfarben</span></button>
          </aside>
          <div class="te-controls-col">
            <nav class="te-tabs" role="tablist"></nav>
            <div class="te-body"></div>
          </div>
        </div>
        <footer class="te-foot">
          <button type="button" class="btn-secondary te-reset" data-i18n="Zurücksetzen">Zurücksetzen</button>
          <button type="button" class="btn-primary te-save" data-i18n="Speichern">Speichern</button>
        </footer>
      </div>`;
    document.body.appendChild(overlay);
    const card = overlay.querySelector(".theme-editor");
    const body = overlay.querySelector(".te-body");
    const tabsEl = overlay.querySelector(".te-tabs");

    const TABS = [["colors", "Farben", "palette"], ["type", "Schrift", "pencil"], ["shape", "Form", "grid"], ["fx", "Effekte", "sparkles"], ["share", "Teilen", "share"]];
    tabsEl.innerHTML = TABS.map(([id, label, ic]) => `<button type="button" role="tab" class="te-tab" data-tab="${id}" data-icon="${ic}"><span data-i18n="${label}">${tr(label)}</span></button>`).join("");

    const presetsEl = overlay.querySelector(".te-presets");
    presetsEl.innerHTML = `<span class="te-mini-label" data-i18n="Ausgehend von">${tr("Ausgehend von")}</span>` +
      PRESETS.map(([id, label]) => `<button type="button" class="te-chip" data-preset="${id}">${label}</button>`).join("");

    function apply() {
      api.saveCustom(v);
      api.activateCustom();
    }

    /* --- Bausteine --- */
    function colorRow(key, label, opts = {}) {
      const val = v[key];
      const auto = opts.auto && !val;
      return `<div class="te-row te-color" data-key="${key}">
        <label class="te-label"><span data-i18n="${label}">${tr(label)}</span>${opts.hint ? `<small data-i18n="${opts.hint}">${tr(opts.hint)}</small>` : ""}</label>
        <div class="te-color-ctl">
          ${opts.auto ? `<button type="button" class="te-auto${auto ? " on" : ""}" data-auto="${key}" data-i18n="Auto">${tr("Auto")}</button>` : ""}
          <input type="text" class="te-hex" value="${val || ""}" placeholder="${opts.auto ? tr("automatisch") : "#rrggbb"}" maxlength="7" spellcheck="false" autocapitalize="off" aria-label="${tr(label)} (Hex)">
          <label class="te-swatch" style="--c:${val || opts.fallback || "#888888"}"><input type="color" value="${isHex(val) ? val : opts.fallback || "#888888"}" aria-label="${tr(label)}"></label>
        </div>
      </div>`;
    }
    function rangeRow(key, label, min, max, step, unit, hint) {
      return `<div class="te-row te-range" data-key="${key}">
        <label class="te-label"><span data-i18n="${label}">${tr(label)}</span>${hint ? `<small data-i18n="${hint}">${tr(hint)}</small>` : ""}</label>
        <div class="te-range-ctl"><input type="range" min="${min}" max="${max}" step="${step}" value="${v[key]}" aria-label="${tr(label)}"><output>${v[key]}${unit}</output></div>
      </div>`;
    }
    function segRow(key, label, options, hint) {
      return `<div class="te-row te-seg-row" data-key="${key}">
        <label class="te-label"><span data-i18n="${label}">${tr(label)}</span>${hint ? `<small data-i18n="${hint}">${tr(hint)}</small>` : ""}</label>
        <div class="lang-switch segmented te-seg" role="radiogroup">${options.map(([val, l]) =>
          `<button type="button" class="lang-switch-btn${String(v[key]) === String(val) ? " active" : ""}" role="radio" aria-checked="${String(v[key]) === String(val)}" data-val="${val}"><span data-i18n="${l}">${tr(l)}</span></button>`).join("")}</div>
      </div>`;
    }

    function render() {
      tabsEl.querySelectorAll(".te-tab").forEach((b) => {
        const on = b.dataset.tab === tab;
        b.classList.toggle("active", on);
        b.setAttribute("aria-selected", String(on));
      });
      presetsEl.querySelectorAll("[data-preset]").forEach((b) => b.classList.remove("active"));
      const glassOn = v.glass && v.glass !== "none";
      let html = "";
      if (tab === "colors") {
        html += `<div class="te-group"><div class="te-group-title" data-i18n="Grundfarben">${tr("Grundfarben")}</div>
          ${colorRow("accent", "Akzentfarbe", { hint: "Knöpfe, Markierungen, Regler", fallback: "#1db954" })}
          ${colorRow("bg", glassOn ? "Glas-Tönung" : "Hintergrund", { fallback: "#121212" })}
          ${glassOn ? "" : colorRow("elevated", "Flächen / Karten", { fallback: "#181818" })}
          ${colorRow("text", "Textfarbe", { fallback: "#ffffff" })}
          ${colorRow("muted", "Nebentext", { fallback: "#a7a7a7" })}</div>
          <div class="te-group"><div class="te-group-title" data-i18n="Feinheiten">${tr("Feinheiten")}</div>
          ${colorRow("accentHover", "Akzent beim Überfahren", { auto: true, fallback: "#1ed760" })}
          ${glassOn ? "" : colorRow("elevatedHover", "Fläche beim Überfahren", { auto: true, fallback: "#282828" })}
          ${glassOn ? "" : colorRow("gradTop", "Verlauf oben im Inhalt", { auto: true, fallback: "#2a2a2a" })}
          ${colorRow("progressColor", "Fortschrittslinie", { auto: true, fallback: "#1db954" })}
          ${colorRow("border", "Rahmen", { fallback: "#ffffff" })}
          ${rangeRow("borderAlpha", "Rahmen-Deckkraft", 0, 60, 1, "%")}</div>`;
      } else if (tab === "type") {
        html += `<div class="te-group">
          <div class="te-row"><label class="te-label"><span data-i18n="Schriftart">${tr("Schriftart")}</span></label>
            <select class="te-select" data-key="font">${FONT_OPTS.map(([val, l]) => `<option value="${val}"${v.font === val ? " selected" : ""} data-i18n="${l}">${tr(l)}</option>`).join("")}</select></div>
          <div class="te-row"><label class="te-label"><span data-i18n="Eigene Schrift">${tr("Eigene Schrift")}</span><small data-i18n="Name einer installierten Schrift, z. B. Poppins">${tr("Name einer installierten Schrift, z. B. Poppins")}</small></label>
            <input type="text" class="te-text" data-key="fontCustom" value="${(v.fontCustom || "").replace(/"/g, "")}" placeholder="—" maxlength="40" spellcheck="false"></div>
          ${rangeRow("fontScale", "Schriftgröße", 85, 125, 5, "%")}
          ${segRow("titleWeight", "Überschriften", [[500, "Leicht"], [700, "Kräftig"], [900, "Schwer"]])}
          <p class="te-sample" style="font-family:var(--app-font)"><b data-i18n="So sieht deine Schrift aus.">${tr("So sieht deine Schrift aus.")}</b> 0123456789 · Äöü ß</p></div>`;
      } else if (tab === "shape") {
        html += `<div class="te-group">
          ${rangeRow("radius", "Ecken-Radius", 0, 28, 1, "px")}
          ${segRow("density", "Abstände in Listen", [["compact", "Kompakt"], ["normal", "Normal"], ["airy", "Luftig"]])}
          ${segRow("playerBar", "Player-Leiste", [["elevated", "Fläche"], ["accent", "Akzent"], ["flat", "Flach"]])}</div>`;
      } else if (tab === "fx") {
        html += `<div class="te-group">
          ${segRow("glass", "Hintergrund", [["none", "Ruhig"], ["anim", "Verlauf"], ["clear", "Glas klar"], ["frost", "Glas matt"]], "Glas bricht das Licht wie echte Scheiben")}
          ${glassOn ? rangeRow("glassStrength", "Lichtbrechung", 0, 200, 10, "%") + rangeRow("glassTint", "Tönung", 0, 90, 5, "%", "Mehr Tönung = Schrift besser lesbar") : ""}</div>`;
      } else if (tab === "share") {
        html += `<div class="te-group">
          <p class="te-note" data-i18n="Dein Theme als kurzer Code - zum Sichern oder für Freunde.">${tr("Dein Theme als kurzer Code - zum Sichern oder für Freunde.")}</p>
          <button type="button" class="btn-secondary te-copy" data-icon="copy"><span data-i18n="Theme-Code kopieren">${tr("Theme-Code kopieren")}</span></button>
          <textarea class="te-code" rows="3" placeholder="${tr("Theme-Code hier einfügen")}" spellcheck="false"></textarea>
          <button type="button" class="btn-secondary te-paste" data-icon="download"><span data-i18n="Code übernehmen">${tr("Code übernehmen")}</span></button></div>`;
      }
      body.innerHTML = html;
      // "Verlauf" (animiert) ist intern animBg + glass none
      if (tab === "fx") {
        const cur = v.glass && v.glass !== "none" ? v.glass : v.animBg ? "anim" : "none";
        body.querySelectorAll('[data-key="glass"] [data-val]').forEach((b) => {
          const on = b.dataset.val === cur;
          b.classList.toggle("active", on);
          b.setAttribute("aria-checked", String(on));
        });
      }
      if (window.hydrateIcons) window.hydrateIcons(card);
    }

    /* --- Eingaben --- */
    body.addEventListener("input", (e) => {
      const row = e.target.closest("[data-key]");
      if (!row) return;
      const key = row.dataset.key;
      if (e.target.type === "color") {
        v[key] = e.target.value;
        const hex = row.querySelector(".te-hex");
        if (hex) hex.value = e.target.value;
        row.querySelector(".te-swatch").style.setProperty("--c", e.target.value);
        const auto = row.querySelector(".te-auto");
        if (auto) auto.classList.remove("on");
      } else if (e.target.classList.contains("te-hex")) {
        let h = e.target.value.trim();
        if (h && h[0] !== "#") h = "#" + h;
        if (!isHex(h)) return;
        v[key] = h;
        row.querySelector('input[type="color"]').value = h;
        row.querySelector(".te-swatch").style.setProperty("--c", h);
      } else if (e.target.type === "range") {
        v[key] = Number(e.target.value);
        const out = row.querySelector("output");
        if (out) out.textContent = e.target.value + (key === "radius" ? "px" : "%");
      } else if (e.target.classList.contains("te-text")) {
        v[key] = e.target.value.trim();
      } else if (e.target.tagName === "SELECT") {
        v[key] = e.target.value;
      }
      apply();
    });
    body.addEventListener("change", (e) => {
      if (e.target.tagName === "SELECT") { v[e.target.dataset.key] = e.target.value; apply(); }
    });
    body.addEventListener("click", (e) => {
      const autoBtn = e.target.closest("[data-auto]");
      if (autoBtn) {
        v[autoBtn.dataset.auto] = "";
        apply();
        render();
        return;
      }
      const seg = e.target.closest(".te-seg [data-val]");
      if (seg) {
        const key = seg.closest("[data-key]").dataset.key;
        let val = seg.dataset.val;
        if (key === "glass") {
          v.animBg = val === "anim";
          v.glass = val === "anim" ? "none" : val;
          if (v.glass !== "none" && !v.glassStrength) v.glassStrength = 100;
          if (v.glass !== "none" && v.glassTint == null) v.glassTint = 40;
        } else {
          v[key] = /^\d+$/.test(val) ? Number(val) : val;
        }
        apply();
        render();
        return;
      }
      if (e.target.closest(".te-copy")) {
        const code = "RESON1:" + btoa(unescape(encodeURIComponent(JSON.stringify(v))));
        (navigator.clipboard ? navigator.clipboard.writeText(code) : Promise.reject())
          .then(() => window.showToast && showToast(tr("Theme-Code kopiert")))
          .catch(() => { const ta = body.querySelector(".te-code"); ta.value = code; ta.select(); });
        return;
      }
      if (e.target.closest(".te-paste")) {
        const raw = body.querySelector(".te-code").value.trim().replace(/^RESON1:/, "");
        try {
          const obj = JSON.parse(decodeURIComponent(escape(atob(raw))));
          if (!obj || typeof obj !== "object") throw 0;
          const clean = {};
          for (const k of Object.keys(api.CUSTOM_DEFAULTS)) if (k in obj) clean[k] = obj[k];
          v = Object.assign({}, api.CUSTOM_DEFAULTS, clean);
          apply();
          render();
          if (window.showToast) showToast(tr("Theme übernommen"));
        } catch (_) {
          if (window.showToast) showToast(tr("Dieser Code ist kein Reson-Theme"));
        }
      }
    });
    tabsEl.addEventListener("click", (e) => {
      const b = e.target.closest("[data-tab]");
      if (!b) return;
      tab = b.dataset.tab;
      render();
      body.scrollTop = 0;
    });
    presetsEl.addEventListener("click", (e) => {
      const b = e.target.closest("[data-preset]");
      if (!b) return;
      const pv = presetValues(b.dataset.preset);
      if (!pv) return;
      v = Object.assign({}, v, pv, { animBg: false });
      apply();
      render();
      b.classList.add("active");
    });
    overlay.querySelector(".te-dice").addEventListener("click", () => {
      v = Object.assign({}, v, randomPalette(), { accentHover: "", elevatedHover: "", gradTop: "", progressColor: "" });
      if (v.glass === undefined) v.glass = "none";
      apply();
      render();
    });

    /* --- Schliessen --- */
    function close() {
      document.removeEventListener("keydown", onKey, true);
      overlay.classList.add("closing");
      const o = overlay;
      overlay = null;
      setTimeout(() => o.remove(), 220);
    }
    function cancel() {
      api.saveCustom(before);
      if (prevTheme !== "custom") {
        localStorage.setItem("meineMusikTheme", prevTheme);
        document.querySelectorAll(".theme-option").forEach((b) => b.classList.toggle("active", b.dataset.theme === prevTheme));
        api.apply(prevTheme);
      } else {
        api.activateCustom();
      }
      close();
    }
    function save() {
      apply();
      close();
      if (window.showToast) showToast(tr("Theme gespeichert"));
    }
    function onKey(e) {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      cancel();
    }
    document.addEventListener("keydown", onKey, true);
    overlay.__close = cancel;
    overlay.querySelector(".te-cancel").addEventListener("click", cancel);
    overlay.querySelector(".te-save").addEventListener("click", save);
    overlay.querySelector(".te-save-top").addEventListener("click", save);
    overlay.querySelector(".te-reset").addEventListener("click", () => {
      v = Object.assign({}, api.CUSTOM_DEFAULTS);
      apply();
      render();
    });
    overlay.addEventListener("mousedown", (e) => { if (e.target === overlay) cancel(); });

    apply();
    render();
    if (window.applyStaticI18n) window.applyStaticI18n();
    if (window.hydrateIcons) window.hydrateIcons(card);
    requestAnimationFrame(() => {
      const first = card.querySelector(".te-tab.active");
      if (first) first.focus({ preventScroll: true });
    });
  }

  const btn = document.getElementById("themeEditorOpenBtn");
  if (btn) btn.addEventListener("click", open);
  window.ResonThemeEditor = { open };
})();
