/* ===== Theme-System 2.0 (läuft NACH player.js) =====
   player.js kennt nur data-theme-Paletten. Dieses Modul erweitert das:
   - Jedes Theme ändert jetzt Farben, Akzent, Schriftart, Ecken-Radius und
     Effekte (animierte Hintergründe, Scanlines, ...).
   - Rechtsklick auf ein Theme öffnet ein Menü, in dem man pro Theme
     an-/abschalten kann, WAS es ändern darf.
   - "Eigenes Theme": kompletter Editor (Farben, Schrift, Radius, Effekte).
   Alles wird als Inline-CSS-Variablen auf <html> gesetzt - die gewinnen
   gegen die data-theme-Regeln in styles.css, dadurch bleibt player.js
   unverändert und beide Systeme koexistieren. */
(function () {
  "use strict";

  const root = document.documentElement;
  const THEME_KEY = "meineMusikTheme";
  const ASPECTS_KEY = "themeAspects";
  const CUSTOM_KEY = "customTheme";

  /* ===== Farb-Helfer ===== */
  function hexToRgb(hex) {
    const h = hex.replace("#", "");
    const v = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
    return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
  }
  const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
  function rgbToHex(r, g, b) {
    return "#" + [r, g, b].map((c) => clamp(c).toString(16).padStart(2, "0")).join("");
  }
  function lighten(hex, amt) {
    const [r, g, b] = hexToRgb(hex);
    return rgbToHex(r + (255 - r) * amt, g + (255 - g) * amt, b + (255 - b) * amt);
  }
  function darken(hex, amt) {
    const [r, g, b] = hexToRgb(hex);
    return rgbToHex(r * (1 - amt), g * (1 - amt), b * (1 - amt));
  }
  function mix(hexA, hexB, t) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    return rgbToHex(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
  }
  function rgba(hex, alpha) {
    const [r, g, b] = hexToRgb(hex);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  /* ===== Schrift-Stacks ===== */
  const FONTS = {
    inter: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    system: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    mono: "'Cascadia Code', Consolas, ui-monospace, monospace",
    rounded: "'Segoe UI', Verdana, 'Trebuchet MS', sans-serif",
  };

  /* Vollständige Palette aus wenigen Basiswerten ableiten - hält die
     Theme-Definitionen kurz und den Custom-Editor auf 5 Farbfelder. */
  function derivePalette(o) {
    return {
      "--sp-black": o.black || darken(o.bg, 0.5),
      "--sp-bg": o.bg,
      "--sp-elevated": o.elevated,
      "--sp-elevated-hover": o.elevatedHover || lighten(o.elevated, 0.1),
      "--sp-border": o.border || rgba(o.accent, 0.18),
      "--sp-text": o.text || "#ffffff",
      "--sp-muted": o.muted,
      "--sp-muted-2": o.muted2 || mix(o.muted, o.bg, 0.4),
      "--sp-green": o.accent,
      "--sp-green-hover": o.accentHover || lighten(o.accent, 0.2),
      "--sp-fill": o.fill || o.accent, // gefuellte Flaechen
      "--sp-gradient-top": o.gradTop || mix(o.accent, o.bg, 0.72),
      "--sp-surface": o.surface || rgba(o.accent, 0.08),
      "--sp-scrollbar": o.scrollbar || lighten(o.bg, 0.18),
      // Schrift AUF der Akzentfarbe (Play-Knopf, aktive Pillen): bei hellem
      // Akzent dunkel, bei dunklem hell - sonst wird es unlesbar.
      "--sp-on-accent": luminance(o.fill || o.accent) > 0.35 ? "#111111" : "#ffffff",
    };
  }
  // Relative Helligkeit 0..1 (WCAG-Formel) einer #rrggbb-Farbe.
  function luminance(hex) {
    const ch = hexToRgb(hex).map((v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  }

  function glassPalette(o) {
    if (o.dark) {
      const a = Math.abs(o.surfaceA);
      return {
        "--sp-black": "rgba(255, 255, 255, 0.35)",
        "--sp-bg": "rgba(255, 255, 255, 0.2)",
        "--sp-elevated": `rgba(0, 0, 0, ${a})`,
        "--sp-elevated-hover": `rgba(0, 0, 0, ${a + 0.05})`,
        "--sp-border": `rgba(0, 0, 0, ${o.borderA})`,
        "--sp-text": o.text,
        "--sp-muted": o.muted,
        "--sp-muted-2": o.muted2,
        "--sp-green": o.accent,
        "--sp-green-hover": darken(o.accent, 0.12),
        "--sp-gradient-top": "rgba(0, 0, 0, 0.02)",
        "--sp-surface": `rgba(0, 0, 0, ${a * 0.8})`,
        "--sp-scrollbar": "rgba(0, 0, 0, 0.2)",
        "--sp-on-accent": o.onAccent,
      };
    }
    return {
      "--sp-black": "rgba(6, 8, 12, 0.35)",
      "--sp-bg": "rgba(8, 10, 16, 0.2)",
      "--sp-elevated": `rgba(255, 255, 255, ${o.surfaceA})`,
      "--sp-elevated-hover": `rgba(255, 255, 255, ${o.surfaceA + 0.07})`,
      "--sp-border": `rgba(255, 255, 255, ${o.borderA})`,
      "--sp-text": o.text || "#ffffff",
      "--sp-muted": o.muted,
      "--sp-muted-2": o.muted2,
      "--sp-green": o.accent,
      "--sp-green-hover": lighten(o.accent, 0.25),
      "--sp-gradient-top": "rgba(255, 255, 255, 0.03)",
      "--sp-surface": `rgba(255, 255, 255, ${o.surfaceA * 0.8})`,
      "--sp-scrollbar": "rgba(255, 255, 255, 0.22)",
      "--sp-on-accent": o.onAccent,
    };
  }

  /* ===== Themes: Palette + Schrift + Radius + Effekt-Klasse ===== */
  const THEMES = {
    /* Reson - das eigene Standard-Design: fast schwarze, leicht warme
       Flaechen, ein gedaempfter Messington als einziger Akzent. Als
       einziges Theme mit heller Fassung - welche gilt, entscheidet die
       Einstellung System/Hell/Dunkel. */
    reson: {
      pal: derivePalette({ bg: "#121212", elevated: "#1f1f1f", elevatedHover: "#2a2a2a", muted: "#b3b3b3", muted2: "#8a8a8a", accent: "#f2a93b", accentHover: "#f7bd63", gradTop: "#1f1f1f", text: "#ffffff", border: "rgba(255,255,255,0.1)", surface: "rgba(255,255,255,0.07)", scrollbar: "#3a3a3a", black: "#000000" }),
      light: derivePalette({ bg: "#f5f4f1", elevated: "#ffffff", elevatedHover: "#eeece7", muted: "#5c5a54", muted2: "#6f6c65", accent: "#8a5410", accentHover: "#a46d27", fill: "#f2a93b", gradTop: "#e8e5de", text: "#1b1a17", border: "rgba(0,0,0,0.08)", surface: "rgba(0,0,0,0.04)", scrollbar: "#cfccc4", black: "#ebe9e4" }),
      font: "inter", radius: [14, 10, 6],
    },
    "spotify-green": {
      pal: derivePalette({ bg: "#121212", elevated: "#181818", elevatedHover: "#282828", muted: "#a7a7a7", muted2: "#727272", accent: "#1db954", accentHover: "#1ed760", gradTop: "#2a2a2a", border: "rgba(255,255,255,0.08)", surface: "rgba(255,255,255,0.06)", scrollbar: "#3f3f3f", black: "#000000" }),
      font: "inter", radius: [12, 8, 4],
    },
    "amoled-schwarz": {
      pal: derivePalette({ bg: "#000000", elevated: "#0a0a0a", elevatedHover: "#161616", muted: "#9a9a9a", muted2: "#5c5c5c", accent: "#ffffff", accentHover: "#e0e0e0", gradTop: "#111111", text: "#ffffff", border: "rgba(255,255,255,0.14)", surface: "rgba(255,255,255,0.06)", scrollbar: "#2a2a2a", black: "#000000" }),
      font: "system", radius: [8, 6, 3],
    },
    "amoled-deep-black": {
      pal: derivePalette({ bg: "#000000", elevated: "#080808", elevatedHover: "#151515", muted: "#9e9e9e", muted2: "#585858", accent: "#ffffff", accentHover: "#d0d0d0", gradTop: "#0d0d0d", text: "#ffffff", border: "rgba(255,255,255,0.10)", surface: "rgba(255,255,255,0.05)", scrollbar: "#272727", black: "#000000" }),
      font: "system", radius: [6, 4, 2],
    },
    /* Glas: Flaechen sind durchsichtig, das eigentliche Glas rechnet
       glass.js per WebGL darunter. Paletten deshalb mit Transparenz statt
       aus derivePalette (das rechnet nur mit deckenden Hex-Farben). */
    // Wie bei Apple Music: Hintergrund schwarz oder weiss (System/Hell/
    // Dunkel), alles darauf ist Glas. Akzent = Rot-Pink, Systemschrift
    // (auf Apple-Geraeten deren eigene, sonst Segoe/Roboto).
    "glass-clear": {
      pal: glassPalette({ accent: "#fa2d48", onAccent: "#ffffff", muted: "#c7c7cc", muted2: "#8e8e93", surfaceA: 0.08, borderA: 0.16 }),
      light: glassPalette({ accent: "#fa233b", onAccent: "#ffffff", text: "#111114", muted: "#3c3c43", muted2: "#6e6e73", surfaceA: -0.04, borderA: 0.12, dark: true }),
      font: "system", radius: [22, 14, 8], glass: "clear",
    },
    "glass-frost": {
      pal: glassPalette({ accent: "#fa2d48", onAccent: "#ffffff", muted: "#d1d1d6", muted2: "#98989d", surfaceA: 0.1, borderA: 0.2 }),
      light: glassPalette({ accent: "#fa233b", onAccent: "#ffffff", text: "#111114", muted: "#3c3c43", muted2: "#6e6e73", surfaceA: -0.05, borderA: 0.14, dark: true }),
      font: "system", radius: [24, 16, 10], glass: "frost",
    },
    custom: { pal: null, font: "inter", radius: [12, 8, 4] }, // aus localStorage
  };

  const ACCENT_VARS = ["--sp-green", "--sp-green-hover", "--sp-fill"];
  const ALL_VARS = Object.keys(THEMES["spotify-green"].pal).concat("--app-font", "--radius-lg", "--radius-md", "--radius-sm");
  const ACCENT_KEY = "uiAccentColor";
  const accentOverride = () => {
    const v = localStorage.getItem(ACCENT_KEY) || "";
    return /^#[0-9a-f]{6}$/i.test(v) ? v : "";
  };
  const FX_CLASSES = ["fx-scanlines", "fx-vaporwave", "fx-sunsetbg", "fx-glowpulse", "fx-custom-anim"];

  /* ===== Aspekte (Rechtsklick-Schalter) ===== */
  const ASPECTS = [
    ["colors", "Farben"],
    ["accent", "Akzentfarbe"],
    ["font", "Schriftart"],
    ["radius", "Ecken-Radius"],
    ["effects", "Effekte / Hintergrund"],
  ];
  function loadAspects(theme) {
    try {
      const all = JSON.parse(localStorage.getItem(ASPECTS_KEY) || "{}");
      return Object.assign({ colors: true, accent: true, font: true, radius: true, effects: true }, all[theme] || {});
    } catch (_) {
      return { colors: true, accent: true, font: true, radius: true, effects: true };
    }
  }
  function saveAspects(theme, aspects) {
    let all = {};
    try { all = JSON.parse(localStorage.getItem(ASPECTS_KEY) || "{}"); } catch (_) {}
    all[theme] = aspects;
    localStorage.setItem(ASPECTS_KEY, JSON.stringify(all));
  }

  /* ===== Custom-Theme laden/ableiten ===== */
  const CUSTOM_DEFAULTS = {
    accent: "#1db954", bg: "#121212", elevated: "#181818",
    text: "#ffffff", muted: "#a7a7a7", font: "inter", radius: 12, animBg: false,
    // ab 0.5.4 (Theme-Editor):
    elevatedHover: "", border: "", borderAlpha: 10, gradTop: "", accentHover: "",
    fontCustom: "", fontScale: 100, titleWeight: 700,
    glass: "none", glassStrength: 100, glassTint: 40,
    playerBar: "elevated", progressColor: "", density: "normal",
  };
  function loadCustom() {
    try {
      return Object.assign({}, CUSTOM_DEFAULTS, JSON.parse(localStorage.getItem(CUSTOM_KEY) || "{}"));
    } catch (_) {
      return Object.assign({}, CUSTOM_DEFAULTS);
    }
  }
  function customPalette(c) {
    if (c.glass && c.glass !== "none") {
      const pal = glassPalette({
        accent: c.accent, onAccent: luminance(c.accent) > 0.35 ? "#111111" : "#ffffff",
        muted: c.muted, muted2: mix(c.muted, "#000000", 0.25), surfaceA: 0.08, borderA: (Number(c.borderAlpha) || 16) / 100,
      });
      pal["--sp-text"] = c.text;
      return pal;
    }
    const pal = derivePalette({
      bg: c.bg, elevated: c.elevated, muted: c.muted,
      accent: c.accent, text: c.text,
      elevatedHover: c.elevatedHover || undefined,
      accentHover: c.accentHover || undefined,
      gradTop: c.gradTop || undefined,
      border: c.border ? rgba(c.border, (Number(c.borderAlpha) || 10) / 100) : undefined,
    });
    return pal;
  }

  /* ===== Erscheinungsbild: System / Hell / Dunkel =====
     Gilt fuer das Reson-Theme (das einzige mit heller Fassung). Die
     anderen Themes sind feste Paletten und bleiben, wie sie sind. */
  const MODE_KEY = "themeMode";
  const darkMq = matchMedia("(prefers-color-scheme: dark)");
  const themeMode = () => localStorage.getItem(MODE_KEY) || "system";
  const wantsDark = () => themeMode() === "dark" || (themeMode() === "system" && darkMq.matches);

  /* Theme-Wechsel mit Kreis-Uebergang: das neue Design waechst als Kreis
     aus dem angeklickten Knopf. Ohne Ursprung (Systemwechsel) weiche
     Ueberblendung, bei "weniger Bewegung" sofort. */
  function withReveal(update, originEl) {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Linux-Desktop (WebKitGTK): startViewTransition laesst den ganzen
    // Webprozess abstuerzen (nachgestellt mit WebKitGTK 2.52 + NVIDIA:
    // Speicherzugriffsfehler beim ersten Wechsel) - dort ohne Kreis.
    if (!document.startViewTransition || reduce || root.classList.contains("os-linux")) {
      update();
      return;
    }
    root.classList.add("theme-switching");
    if (originEl) root.classList.add("theme-reveal");
    const transition = document.startViewTransition(update);
    transition.ready.catch(() => {});
    if (originEl) {
      const r = originEl.getBoundingClientRect();
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      transition.ready.then(() => {
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 700, easing: "cubic-bezier(0.22, 1, 0.36, 1)", pseudoElement: "::view-transition-new(root)" }
        );
      }).catch(() => {}); // schnell nochmal umgeschaltet: der alte Uebergang wird uebersprungen
    }
    transition.finished.catch(() => {}).finally(() => root.classList.remove("theme-switching", "theme-reveal"));
  }

  /* ===== Theme wirklich anwenden ===== */
  function applyFullTheme(name) {
    const theme = THEMES[name] || THEMES.reson;
    const aspects = loadAspects(name);
    const custom = name === "custom" ? loadCustom() : null;
    const pal = custom ? customPalette(custom) : theme.light && !wantsDark() ? theme.light : theme.pal;
    // Hell oder dunkel? Steuert color-scheme (native Regler, Scrollbalken)
    // und die Stellen im CSS, die bei hellen Flaechen anders aussehen muessen.
    const isHex = /^#[0-9a-f]{6}$/i.test(pal["--sp-bg"]);
    const scheme = theme.glass
      ? (theme.light && !wantsDark() ? "light" : "dark")
      : theme.scheme || (!isHex ? "dark" : luminance(pal["--sp-bg"]) > 0.4 ? "light" : "dark");
    root.dataset.scheme = scheme;
    root.style.colorScheme = scheme;

    // Reset: alle verwalteten Inline-Variablen + Effekt-Klassen weg
    ALL_VARS.forEach((v) => root.style.removeProperty(v));
    FX_CLASSES.forEach((c) => document.body.classList.remove(c));

    // data-theme nur behalten, wenn das Theme Attribut-CSS braucht
    // (rgb-wave-Animationen) und Effekte erlaubt sind - player.js hat das
    // Attribut evtl. gerade gesetzt, hier ist die letzte Instanz.
    if (theme.keepAttr && aspects.effects) {
      root.setAttribute("data-theme", name);
    } else {
      root.removeAttribute("data-theme");
    }

    if (aspects.colors) {
      for (const [k, v] of Object.entries(pal)) {
        if (!ACCENT_VARS.includes(k)) root.style.setProperty(k, v);
      }
    }
    if (aspects.accent) {
      ACCENT_VARS.forEach((k) => pal[k] && root.style.setProperty(k, pal[k]));
    }
    // Gewaehlte UI-Farbe (Einstellungen > Darstellung) schlaegt den Akzent
    // jedes Themes - auch mit abgeschaltetem Aspekt "Akzentfarbe".
    const accent = accentOverride();
    if (accent) {
      root.style.setProperty("--sp-green", accent);
      root.style.setProperty("--sp-fill", accent);
      root.style.setProperty("--sp-green-hover", lighten(accent, 0.2));
      root.style.setProperty("--sp-on-accent", luminance(accent) > 0.35 ? "#111111" : "#ffffff");
    }
    if (aspects.font) {
      const fontKey = custom ? custom.font : theme.font;
      root.style.setProperty("--app-font", FONTS[fontKey] || FONTS.inter);
    }
    if (aspects.radius) {
      const [lg, md, sm] = custom
        ? [custom.radius, Math.round(custom.radius * 0.66), Math.round(custom.radius * 0.33)]
        : theme.radius;
      root.style.setProperty("--radius-lg", lg + "px");
      root.style.setProperty("--radius-md", md + "px");
      root.style.setProperty("--radius-sm", sm + "px");
    }
    if (aspects.effects) {
      if (custom && custom.animBg && (!custom.glass || custom.glass === "none")) document.body.classList.add("fx-custom-anim");
      else if (theme.fx) document.body.classList.add(theme.fx);
    }

    // Glas (glass.js): echte Lichtbrechung per WebGL
    const glassKind = custom ? (custom.glass && custom.glass !== "none" ? custom.glass : null) : theme.glass;
    if (window.ResonGlass) {
      if (glassKind && aspects.effects) {
        const tintA = custom ? (Number(custom.glassTint) || 40) / 100 : null;
        window.ResonGlass.enable(glassKind, custom
          ? { tint: hexToRgb(custom.bg).map((v) => v / 255), tintAmount: tintA, light: luminance(custom.bg) > 0.4 }
          : { light: scheme === "light" });
        if (custom) window.ResonGlass.setStrength((Number(custom.glassStrength) || 100) / 100);
      } else {
        window.ResonGlass.disable();
      }
    }

    // Schriftgroesse, Titelgewicht, Dichte (nur eigenes Theme)
    if (custom) {
      root.style.setProperty("--app-font-scale", String((Number(custom.fontScale) || 100) / 100));
      root.style.setProperty("--title-weight", String(custom.titleWeight || 700));
      root.dataset.density = custom.density || "normal";
      if (custom.fontCustom && aspects.font) root.style.setProperty("--app-font", `'${custom.fontCustom.replace(/['";]/g, "")}', ${FONTS[custom.font] || FONTS.inter}`);
      if (custom.progressColor) root.style.setProperty("--progress-color", custom.progressColor);
      else root.style.removeProperty("--progress-color");
      root.dataset.playerBar = custom.playerBar || "elevated";
    } else {
      root.style.removeProperty("--app-font-scale");
      root.style.removeProperty("--title-weight");
      root.style.removeProperty("--progress-color");
      delete root.dataset.density;
      delete root.dataset.playerBar;
    }
    root.dataset.themeName = name;
    if (window.ResonLogo) window.ResonLogo.update(name, theme, custom);
  }

  // Einmalig: wer nie bewusst ein Theme gewaehlt hat, stand auf dem alten
  // Standard "spotify-green" - der neue Standard ist Reson.
  if (!localStorage.getItem("themeResonMigrated")) {
    if ((localStorage.getItem(THEME_KEY) || "spotify-green") === "spotify-green") {
      localStorage.setItem(THEME_KEY, "reson");
    }
    localStorage.setItem("themeResonMigrated", "1");
  }

  // 0.5.4: nur noch wenige Themes. Wer eines der entfernten aktiv hatte,
  // landet beim Reson-Standard.
  {
    const cur = localStorage.getItem(THEME_KEY);
    if (cur && !THEMES[cur]) localStorage.setItem(THEME_KEY, "reson");
  }
  function currentTheme() {
    const v = localStorage.getItem(THEME_KEY) || "reson";
    return THEMES[v] ? v : "reson";
  }

  // Ein Theme waehlen: Markierung + Speicher (applyTheme aus player.js) und
  // die volle Anwendung hier - alles in EINEM Schritt, damit der
  // Kreis-Uebergang ein sauberes Vorher/Nachher bekommt.
  function selectTheme(name, originEl) {
    withReveal(() => {
      if (typeof applyTheme === "function") applyTheme(name);
      applyFullTheme(name);
      renderModeSwitch();
    }, originEl);
  }

  document.querySelectorAll(".theme-option").forEach((btn) => {
    btn.addEventListener("click", () => selectTheme(btn.dataset.theme || "reson", btn));
    btn.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      openContextMenu(btn.dataset.theme || "reson", e.clientX, e.clientY);
    });
  });

  /* Schalter System/Hell/Dunkel in den Einstellungen. Waehlen schaltet auf
     das Reson-Theme um - nur das hat beide Fassungen. Steht ein anderes
     Theme, ist keine Stellung markiert. */
  const modeSwitch = document.getElementById("themeModeSwitch");
  function renderModeSwitch() {
    if (!modeSwitch) return;
    const th = THEMES[currentTheme()];
    const active = th && th.light ? themeMode() : "";
    modeSwitch.querySelectorAll("[data-mode]").forEach((b) => {
      const on = b.dataset.mode === active;
      b.classList.toggle("active", on);
      b.setAttribute("aria-checked", String(on));
    });
  }
  if (modeSwitch) {
    modeSwitch.addEventListener("click", (e) => {
      const b = e.target.closest("[data-mode]");
      if (!b) return;
      localStorage.setItem(MODE_KEY, b.dataset.mode);
      // Themes mit heller Fassung (Reson, Glas) bleiben, sonst auf Reson
      const cur = currentTheme();
      selectTheme(THEMES[cur] && THEMES[cur].light ? cur : "reson", b);
    });
  }
  darkMq.addEventListener("change", () => {
    const cur = currentTheme();
    if (themeMode() === "system" && THEMES[cur] && THEMES[cur].light) withReveal(() => applyFullTheme(cur));
  });

  /* UI-Farbe: Farbfelder + freie Farbe. Leer = Akzent des Themes. */
  const accentPicker = document.getElementById("accentPicker");
  const accentInput = document.getElementById("accentCustomInput");
  function renderAccentPicker() {
    if (!accentPicker) return;
    const cur = accentOverride();
    let matched = false;
    accentPicker.querySelectorAll("[data-accent]").forEach((b) => {
      b.style.setProperty("--swatch", b.dataset.accent || "transparent");
      const on = b.dataset.accent.toLowerCase() === cur.toLowerCase();
      matched = matched || on;
      b.classList.toggle("active", on);
      b.setAttribute("aria-checked", String(on));
    });
    const custom = accentPicker.querySelector(".accent-swatch-custom");
    custom.classList.toggle("active", !matched);
    if (accentInput) accentInput.value = cur || getComputedStyle(root).getPropertyValue("--sp-green").trim() || "#d9a866";
  }
  function setAccent(value, originEl) {
    if (value) localStorage.setItem(ACCENT_KEY, value);
    else localStorage.removeItem(ACCENT_KEY);
    const update = () => { applyFullTheme(currentTheme()); renderAccentPicker(); };
    if (originEl) withReveal(update, originEl);
    else update();
  }
  if (accentPicker) {
    accentPicker.addEventListener("click", (e) => {
      const b = e.target.closest("[data-accent]");
      if (b) setAccent(b.dataset.accent, b);
    });
  }
  // input = Live-Vorschau beim Ziehen im Farbwaehler, ohne Kreis-Uebergang
  if (accentInput) accentInput.addEventListener("input", () => setAccent(accentInput.value));

  /* ===== Rechtsklick-Menü ===== */
  let ctxMenu = null;
  function closeContextMenu() {
    if (ctxMenu) { ctxMenu.remove(); ctxMenu = null; }
  }
  function openContextMenu(theme, x, y) {
    closeContextMenu();
    const aspects = loadAspects(theme);
    ctxMenu = document.createElement("div");
    ctxMenu.className = "theme-ctx-menu";
    const title = document.createElement("div");
    title.className = "theme-ctx-title";
    title.dataset.i18n = "Dieses Theme ändert:";
    title.textContent = window.t ? window.t("Dieses Theme ändert:") : "Dieses Theme ändert:";
    ctxMenu.appendChild(title);

    ASPECTS.forEach(([key, label]) => {
      const row = document.createElement("label");
      row.className = "theme-ctx-row";
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = !!aspects[key];
      cb.addEventListener("change", () => {
        aspects[key] = cb.checked;
        saveAspects(theme, aspects);
        if (currentTheme() === theme) applyFullTheme(theme);
      });
      const span = document.createElement("span");
      // data-i18n statt nur textContent: so uebersetzt applyStaticI18n()
      // beim Sprachwechsel auch dieses erst zur Laufzeit gebaute Menue mit.
      span.dataset.i18n = label;
      span.textContent = window.t ? window.t(label) : label;
      row.append(cb, span);
      ctxMenu.appendChild(row);
    });

    if (theme === "custom") {
      const edit = document.createElement("button");
      edit.type = "button";
      edit.className = "theme-ctx-edit";
      edit.dataset.i18n = "Theme bearbeiten …";
      edit.textContent = window.t ? window.t("Theme bearbeiten …") : "Theme bearbeiten …";
      edit.addEventListener("click", () => { closeContextMenu(); openCustomEditor(); });
      ctxMenu.appendChild(edit);
    }

    document.body.appendChild(ctxMenu);
    const rect = ctxMenu.getBoundingClientRect();
    ctxMenu.style.left = Math.min(x, window.innerWidth - rect.width - 8) + "px";
    ctxMenu.style.top = Math.min(y, window.innerHeight - rect.height - 8) + "px";
    setTimeout(() => {
      document.addEventListener("mousedown", function onAway(ev) {
        if (ctxMenu && !ctxMenu.contains(ev.target)) {
          closeContextMenu();
          document.removeEventListener("mousedown", onAway);
        }
      });
    }, 0);
  }

  /* ===== Custom-Theme-Editor ===== */
  const customBtn = document.querySelector('.theme-option[data-theme="custom"]');
  if (customBtn) {
    // Klick aktiviert das Custom-Theme; war es schon aktiv, öffnet der
    // Klick den Editor. Doppelklick öffnet ihn immer.
    customBtn.addEventListener("dblclick", openCustomEditor);
    // Ist "Eigenes Theme" schon beim Start aktiv, soll der erste Klick
    // darauf direkt den Editor öffnen - nicht erst der zweite.
    let customWasActive = currentTheme() === "custom";
    document.querySelectorAll(".theme-option").forEach((b) => {
      b.addEventListener("click", () => {
        if (b === customBtn && customWasActive) openCustomEditor();
        customWasActive = b === customBtn;
      });
    });
  }

  /* Der grosse Theme-Editor steckt in theme-editor.js (eigenes Fenster,
     am Handy als Vollbild-Blatt). */
  function openCustomEditor() {
    if (window.ResonThemeEditor) window.ResonThemeEditor.open();
  }

  function activateCustom() {
    localStorage.setItem(THEME_KEY, "custom");
    document.querySelectorAll(".theme-option").forEach((b) => {
      b.classList.toggle("active", b.dataset.theme === "custom");
    });
    applyFullTheme("custom");
  }

  window.ResonThemes = {
    THEMES, FONTS, CUSTOM_DEFAULTS, CUSTOM_KEY,
    apply: applyFullTheme,
    current: currentTheme,
    select: selectTheme,
    loadCustom,
    saveCustom(values) { localStorage.setItem(CUSTOM_KEY, JSON.stringify(values)); },
    activateCustom,
    paletteOf(name) {
      const th = THEMES[name];
      if (!th || !th.pal) return null;
      return th.light && !wantsDark() ? th.light : th.pal;
    },
    withReveal,
  };

  /* ===== Initial anwenden (player.js hat sein applyTheme schon gemacht) ===== */
  if (typeof applyTheme === "function") applyTheme(currentTheme()); // Markierung nach der Umstellung oben
  applyFullTheme(currentTheme());
  renderModeSwitch();
  renderAccentPicker();
})();
