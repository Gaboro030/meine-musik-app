/* ===== Reson-Logo passend zum Theme =====
   Das Zeichen (fuenf Puls-Balken auf abgerundetem Quadrat) wird in den
   Farben des aktiven Themes gezeichnet:
   - in der App (Seitenleiste, Tab-Symbol),
   - ausserhalb: Fenster-, Taskleisten- und Infobereich-Symbol (PNG ueber
     den Rust-Befehl set_app_icon_png),
   - am Handy: das Startbildschirm-Symbol (Android, ueber die Varianten im
     Manifest - siehe NowPlayingPlugin.setLauncherIcon).
   Einstellung "App-Symbol": "theme" (Standard), "dunkel" oder "hell". */
(function () {
  "use strict";
  const KEY = "appIconVariant";
  const BARS = [[292, 452, 572], [402, 362, 662], [512, 282, 742], [622, 382, 642], [732, 462, 562]];

  /* Farben je Theme: Hintergrund, Balken, optional Verlauf/Glas */
  const LOOK = {
    reson: { bg: "#17140F", bar: "#F2A93B" },
    "spotify-green": { bg: "#121212", bar: "#1DB954" },
    "amoled-schwarz": { bg: "#000000", bar: "#FFFFFF" },
    "amoled-deep-black": { bg: "#000000", bar: "#9E9E9E", bar2: "#FFFFFF" },
    "glass-clear": { glass: true },
    "glass-frost": { glass: true, frost: true },
  };
  // Android: feste Varianten im Paket (Manifest-Aliase)
  const ANDROID_VARIANT = {
    reson: "reson", "spotify-green": "spotify", "amoled-schwarz": "amoled", "amoled-deep-black": "amoled",
    "glass-clear": "glass", "glass-frost": "glass", custom: "reson",
  };

  function svgFor(look) {
    if (look.glass) return glassSvg(look);
    const id = "g" + Math.random().toString(36).slice(2, 7);
    const bgFill = look.bg2 ? `url(#${id}b)` : look.bg;
    const barFill = look.bar2 ? `url(#${id}s)` : look.bar;
    const defs = [];
    if (look.bg2) defs.push(`<linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${look.bg2}"/><stop offset="1" stop-color="${look.bg}"/></linearGradient>`);
    if (look.bar2) defs.push(`<linearGradient id="${id}s" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${look.bar}"/><stop offset="1" stop-color="${look.bar2}"/></linearGradient>`);
    const bars = BARS.map(([x, y1, y2]) => `<path d="M${x} ${y1}V${y2}"/>`).join("");
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024"><defs>${defs.join("")}</defs>` +
      `<rect width="1024" height="1024" rx="232" fill="${bgFill}"/>` +
      `<g stroke="${barFill}" stroke-width="72" stroke-linecap="round" fill="none">${bars}</g></svg>`;
  }

  /* Liquid-Glass-Fassung: keine Glanzkante oben (das wirkte wie 2012),
     sondern weiche Farbfelder hinter der Flaeche und die Balken selbst als
     Glasstaebe - durchscheinender Koerper, helle Lichtkante links oben,
     zarter Schatten. Frosted: heller, milchiger, weniger Farbe. */
  function glassSvg(look) {
    const id = "q" + Math.random().toString(36).slice(2, 7);
    const frost = !!look.frost;
    const bars = BARS.map(([x, y1, y2]) => `<path d="M${x} ${y1}V${y2}"/>`).join("");
    const rims = BARS.map(([x, y1, y2]) => `<path d="M${x - 17} ${y1 + 6}V${y2 - 22}"/>`).join("");
    // Schwarz/Weiss wie die Glas-Themes: klar = schwarze Glaskachel mit
    // weissen Staeben, matt = helle Milchglaskachel mit dunklen Staeben.
    const base = frost ? ["#ffffff", "#d1d1d6"] : ["#3a3a3c", "#000000"];
    const blobs = frost
      ? `<circle cx="250" cy="230" r="320" fill="#ffffff" opacity="0.9"/><circle cx="820" cy="860" r="320" fill="#8e8e93" opacity="0.45"/>`
      : `<circle cx="230" cy="190" r="330" fill="#8e8e93" opacity="0.55"/><circle cx="860" cy="880" r="300" fill="#48484a" opacity="0.6"/>`;
    const body = frost ? "#1d1d1f" : "#ffffff";
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024"><defs>
      <linearGradient id="${id}bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${base[0]}"/><stop offset="1" stop-color="${base[1]}"/></linearGradient>
      <filter id="${id}blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${frost ? 120 : 100}"/></filter>
      <filter id="${id}sh" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="18"/></filter>
      <linearGradient id="${id}bar" gradientUnits="userSpaceOnUse" x1="0" y1="282" x2="0" y2="742"><stop offset="0" stop-color="${body}" stop-opacity="${frost ? 0.92 : 0.95}"/><stop offset="1" stop-color="${body}" stop-opacity="${frost ? 0.62 : 0.55}"/></linearGradient>
      <clipPath id="${id}clip"><rect width="1024" height="1024" rx="232"/></clipPath>
    </defs>
    <g clip-path="url(#${id}clip)">
      <rect width="1024" height="1024" fill="url(#${id}bg)"/>
      <g filter="url(#${id}blur)">${blobs}</g>
      <g stroke="#000" stroke-opacity="${frost ? 0.18 : 0.35}" stroke-width="72" stroke-linecap="round" fill="none" transform="translate(0 22)" filter="url(#${id}sh)">${bars}</g>
      <g stroke="url(#${id}bar)" stroke-width="72" stroke-linecap="round" fill="none">${bars}</g>
      <g stroke="#ffffff" stroke-opacity="${frost ? 0.55 : 0.95}" stroke-width="10" stroke-linecap="round" fill="none">${rims}</g>
      <rect x="3" y="3" width="1018" height="1018" rx="229" fill="none" stroke="${frost ? "#000000" : "#ffffff"}" stroke-opacity="${frost ? 0.08 : 0.22}" stroke-width="6"/>
    </g></svg>`;
  }
  const toUrl = (svg) => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);

  function lookFor(name, custom) {
    if (name === "custom" && custom) {
      return { bg: custom.bg || "#121212", bar: custom.accent || "#1db954", glass: custom.glass && custom.glass !== "none", frost: custom.glass === "frost" };
    }
    const base = LOOK[name] || LOOK.reson;
    // Eigene UI-Farbe (Einstellungen) faerbt auch die Balken
    const ov = localStorage.getItem("uiAccentColor");
    if (/^#[0-9a-f]{6}$/i.test(ov || "") && !base.glass) return Object.assign({}, base, { bar: ov, bar2: null });
    return base;
  }

  let lastNative = "";
  function pushNative(svg, key) {
    const T = window.__TAURI__;
    if (!T || !T.core) return;
    if (/android/i.test(navigator.userAgent)) return; // dort ueber Launcher-Varianten
    if (key === lastNative) return;
    lastNative = key;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = c.height = 256;
      c.getContext("2d").drawImage(img, 0, 0, 256, 256);
      T.core.invoke("set_app_icon_png", { pngBase64: c.toDataURL("image/png") }).catch(() => {});
    };
    img.src = toUrl(svg);
  }

  let lastAndroid = localStorage.getItem("androidLauncherIcon") || "reson";
  function pushAndroid(variant) {
    const T = window.__TAURI__;
    if (!T || !T.core || !/android/i.test(navigator.userAgent)) return;
    if (variant === lastAndroid) return;
    lastAndroid = variant;
    localStorage.setItem("androidLauncherIcon", variant);
    T.core.invoke("plugin:now-playing|set_launcher_icon", { variant }).catch(() => {});
  }

  let lastName = "reson", lastCustom = null;
  function update(name, _theme, custom) {
    lastName = name;
    lastCustom = custom;
    const choice = localStorage.getItem(KEY) || "theme";
    const themed = svgFor(lookFor(name, custom));
    const preview = document.getElementById("appIconThemePreview");
    if (preview) preview.src = toUrl(themed);
    let url, nativeSvg;
    if (choice === "theme") {
      url = toUrl(themed);
      nativeSvg = themed;
    } else {
      const look = choice === "hell" ? { bg: "#F7F2E8", bar: "#B8741A" } : LOOK.reson;
      nativeSvg = svgFor(look);
      url = choice === "hell" ? "icon-hell.svg" : "icon.svg";
    }
    const brand = document.getElementById("brandIcon");
    if (brand) brand.src = url;
    const fav = document.querySelector('link[rel="icon"]');
    if (fav) fav.href = url;
    pushNative(nativeSvg, choice + "|" + name + "|" + JSON.stringify(lookFor(name, custom)));
    pushAndroid(choice === "theme" ? ANDROID_VARIANT[name] || "reson" : choice === "hell" ? "hell" : "reson");
    document.querySelectorAll("#appIconSwitch .app-icon-choice").forEach((b) => b.classList.toggle("active", b.dataset.appIcon === choice));
  }

  function setChoice(v) {
    localStorage.setItem(KEY, v === "hell" || v === "dunkel" ? v : "theme");
    lastNative = "";
    update(lastName, null, lastCustom);
  }

  window.ResonLogo = { update, setChoice, svgFor, lookFor };
})();
