/* Ein Look umfasst ausschließlich Musiklicht und Player-Leiste. Kein
   Zugriff auf Bibliothek, Geräte, Konten oder die Automatik der Bühne. */
(function () {
  "use strict";
  const light = window.ResonMusicLight, bar = window.ResonPlayerStyle;
  const $ = id => document.getElementById(id);
  const grid = $("lookGrid"), input = $("lookCode"), status = $("lookStatus");
  const presets = {
    aurora: {
      light: { places: ["field", "sky", "glow"], color: "rainbow", strength: 65, source: "beat" },
      bar: { line: "squiggle", color: "rainbow", knob: "glow", bar: "floating", bg: "aurora", cover: "rounded" },
    },
    club: {
      light: { places: ["glow", "pulse", "accent", "spectrum", "sparks"], color: "rainbow", strength: 90, source: "beat" },
      bar: { line: "neon", color: "rainbow", knob: "glow", bar: "standard", bg: "beat", cover: "square" },
    },
    vinyl: {
      light: { places: ["cover", "accent", "field"], color: "cover", strength: 60, source: "beat" },
      bar: { line: "beads", color: "cover", knob: "ring", bar: "floating", bg: "cover", cover: "vinyl" },
    },
    quiet: {
      light: { places: ["sky", "glow"], color: "accent", strength: 35, source: "voice" },
      bar: { line: "gradient", color: "accent", knob: "dot", bar: "compact", bg: "theme", cover: "circle" },
    },
  };
  function preset(name) {
    const p = presets[name], style = bar.settings;
    const club = name === "club";
    return {
      light: { on: true, lyrics: true, ...p.light, places: [...p.light.places] },
      bar: { ...style, ...p.bar, thick: club ? "thick" : "normal",
        anim: { ...style.anim, playPulse: club, coverBeat: club || name === "aurora", edgeGlow: club || name === "vinyl" } },
    };
  }
  // Format RSL1: feste Reihenfolge. Bestehende Optionslisten nur am Ende
  // erweitern, bei Änderungen der Bedeutung die Versionskennung erhöhen.
  const l = light.options, b = bar.options;
  const fields = ["line", "color", "thick", "knob", "time", "bar", "bg", "cover"];
  const mask = (keys, enabled) => keys.reduce((bits, k, i) => bits | (enabled(k) ? 1 << i : 0), 0);
  const flags = (keys, n) => Object.fromEntries(keys.map((k, i) => [k, !!(n & (1 << i))]));
  const checksum = bytes => bytes.reduce((n, value) => (n * 31 + value) & 255, 17);
  function encode({ light: m, bar: s }) {
    // Bereiche 0-7 im zweiten Byte, ab dem 9. in den freien Bits 2-7 des ersten
    // (alte Codes haben dort 0 - bleiben gueltig).
    const placeBits = mask(l.places, k => m.places.includes(k));
    const bytes = [
      Number(m.on) | (Number(m.lyrics) << 1) | ((placeBits >> 8) << 2),
      placeBits & 255, l.color.indexOf(m.color), l.source.indexOf(m.source), m.strength,
      ...fields.map(k => b.choices[k].indexOf(s[k])),
      mask(b.anim, k => s.anim[k]), mask(b.show, k => s.show[k]),
    ];
    return "RSL1-" + btoa(String.fromCharCode(...bytes, checksum(bytes)))
      .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function decode(code) {
    if (!/^RSL1-[A-Za-z0-9_-]{22}$/.test(code)) return null;
    const raw = atob(code.slice(5).replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = Array.from(raw, c => c.charCodeAt(0));
    if (bytes.pop() !== checksum(bytes)) return null;
    const [bits, places, color, source, strength] = bytes;
    const m = {
      on: !!(bits & 1), lyrics: !!(bits & 2), strength,
      places: l.places.filter((_, i) => (places | ((bits >> 2) << 8)) & (1 << i)), color: l.color[color], source: l.source[source],
    };
    const s = Object.fromEntries(fields.map((k, i) => [k, b.choices[k][bytes[i + 5]]]));
    if (!m.color || !m.source || strength < 10 || strength > 100 || fields.some(k => !s[k])) return null;
    s.anim = flags(b.anim, bytes[13]);
    s.show = flags(b.show, bytes[14]);
    const result = { light: m, bar: s };
    // Auch unbekannte Bits und nicht kanonische Base64-Endungen abweisen.
    return encode(result) === code ? result : null;
  }

  let previous = null;
  const current = () => ({ light: light.settings, bar: bar.settings });
  function mark() {
    const code = encode(current());
    for (const card of grid.querySelectorAll("[data-look]")) {
      card.setAttribute("aria-pressed", code === encode(preset(card.dataset.look)));
    }
    $("lookUndo").disabled = !previous;
  }
  function apply(next, undo = false) {
    if (!undo) previous = current();
    else previous = null;
    bar.setSettings(next.bar);
    light.setSettings(next.light);
    mark();
    input.value = "";
    status.textContent = t(undo ? "Rückgängig gemacht." : "Look übernommen.");
  }
  grid.addEventListener("click", e => {
    const card = e.target.closest("[data-look]");
    if (card && card.getAttribute("aria-pressed") !== "true") apply(preset(card.dataset.look));
  });
  $("lookUndo").onclick = () => { if (previous) apply(previous, true); };
  $("lookCopy").onclick = async () => {
    const code = encode(current());
    try {
      await navigator.clipboard.writeText(code);
      status.textContent = t("Code kopiert.");
    } catch (_) {
      input.value = code;
      input.focus();
      input.select();
      status.textContent = t("Code markiert. Du kannst ihn jetzt kopieren.");
    }
  };
  function importCode() {
    const next = decode(input.value.trim());
    if (!next) {
      status.textContent = t("Ungültiger Look-Code. Deine Einstellungen bleiben erhalten.");
      input.focus();
      return;
    }
    if (encode(current()) !== encode(next)) apply(next);
    else status.textContent = t("Dieser Look ist bereits aktiv.");
  }
  $("lookApply").onclick = importCode;
  input.addEventListener("keydown", e => { if (e.key === "Enter") importCode(); });
  input.addEventListener("input", () => { status.textContent = ""; });
  new MutationObserver(mark).observe($("stageSettings"), { attributes: true, attributeFilter: ["class"] });
  mark();
})();
