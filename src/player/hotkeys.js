/* ===== Fully configurable hotkeys =====
   Every action below gets its own combo, freely reassignable in the
   Settings modal and persisted to localStorage - no action is hardcoded
   to a fixed key anymore. Combos are plain {ctrl,alt,shift,key} objects;
   `key` is always e.key.toLowerCase() (" " for Space, "arrowright" etc.)
   so comparisons in the single keydown listener stay a straight equality
   check. True system-wide hotkeys (works even minimized) come from
   desktop.py's separate OS-level keyboard hook, which relays here as
   "remote_command" SSE events - those call the same action functions
   directly and are unaffected by whatever combo is configured here. */
const HOTKEYS_STORAGE_KEY = "hotkeyBindings";
const HOTKEY_ACTIONS = [
  { id: "next", label: "Nächster Song", default: { ctrl: true, alt: true, shift: false, key: "arrowright" }, fn: () => nextTrack() },
  { id: "prev", label: "Vorheriger Song", default: { ctrl: true, alt: true, shift: false, key: "arrowleft" }, fn: () => prevTrack() },
  { id: "playpause", label: "Wiedergabe / Pause", default: { ctrl: true, alt: true, shift: false, key: " " }, fn: () => togglePlayPause() },
  { id: "like", label: "Song merken", default: { ctrl: true, alt: true, shift: false, key: "l" }, fn: () => toggleLike() },
  { id: "glow", label: "Dynamic Glow an/aus", default: { ctrl: true, alt: true, shift: false, key: "g" }, fn: () => toggleGlow() },
  { id: "volup", label: "Lauter", default: { ctrl: true, alt: true, shift: false, key: "arrowup" }, fn: () => nudgeVolume(0.05) },
  { id: "voldown", label: "Leiser", default: { ctrl: true, alt: true, shift: false, key: "arrowdown" }, fn: () => nudgeVolume(-0.05) },
  { id: "mute", label: "Stumm / Ton an", default: { ctrl: true, alt: true, shift: false, key: "m" }, fn: () => toggleMute() },
  { id: "shortcuts", label: "Tastenkürzel-Übersicht", default: { ctrl: false, alt: false, shift: false, key: "?" }, fn: () => openShortcutsCheatsheet() },
];

let hotkeyBindings = {};
function loadHotkeyBindings() {
  let stored = {};
  try {
    stored = JSON.parse(localStorage.getItem(HOTKEYS_STORAGE_KEY) || "{}") || {};
  } catch (_) {
    stored = {};
  }
  hotkeyBindings = {};
  HOTKEY_ACTIONS.forEach((action) => {
    const combo = stored[action.id];
    hotkeyBindings[action.id] = combo && combo.key ? combo : { ...action.default };
  });
}
loadHotkeyBindings();

function saveHotkeyBindings() {
  localStorage.setItem(HOTKEYS_STORAGE_KEY, JSON.stringify(hotkeyBindings));
}

function formatHotkey(combo) {
  const parts = [];
  if (combo.ctrl) parts.push(t("Strg"));
  if (combo.alt) parts.push("Alt");
  if (combo.shift) parts.push(t("Umschalt"));
  let keyLabel = combo.key;
  if (keyLabel === " ") keyLabel = t("Leertaste");
  else if (keyLabel === "arrowright") keyLabel = "→";
  else if (keyLabel === "arrowleft") keyLabel = "←";
  else if (keyLabel === "arrowup") keyLabel = "↑";
  else if (keyLabel === "arrowdown") keyLabel = "↓";
  else keyLabel = keyLabel.toUpperCase();
  parts.push(keyLabel);
  return parts.join(" + ");
}

function hotkeysEqual(a, b) {
  return !!a.ctrl === !!b.ctrl && !!a.alt === !!b.alt && !!a.shift === !!b.shift && a.key === b.key;
}

function matchesHotkey(e, combo) {
  const key = e.key === " " ? " " : e.key.toLowerCase();
  // Zeichen wie "?" gibt es nur MIT Umschalt - das Zeichen selbst sagt
  // schon alles. Mit strenger Umschalt-Prüfung feuerte das voreingestellte
  // "?" (Tastenkürzel-Übersicht) auf keiner Tastatur je.
  const shiftOk = isShiftedSymbol(combo.key) || e.shiftKey === !!combo.shift;
  return e.ctrlKey === !!combo.ctrl && e.altKey === !!combo.alt && shiftOk && key === combo.key;
}
function isShiftedSymbol(key) {
  return typeof key === "string" && key.length === 1 && /[^\p{L}\p{N}\s]/u.test(key) && key !== "-" && key !== "+";
}

let recordingActionId = null;

function renderHotkeyList() {
  hotkeyList.innerHTML = "";
  HOTKEY_ACTIONS.forEach((action) => {
    const row = document.createElement("div");
    row.className = "hotkey-row hotkey-configurable";

    const label = document.createElement("span");
    label.textContent = t(action.label);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "hotkey-combo";
    btn.dataset.actionId = action.id;
    if (recordingActionId === action.id) {
      btn.textContent = t("Taste drücken … (Esc = abbrechen)");
      btn.classList.add("listening");
    } else {
      btn.textContent = formatHotkey(hotkeyBindings[action.id]);
    }
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      recordingActionId = action.id;
      renderHotkeyList();
    });

    row.append(label, btn);
    hotkeyList.appendChild(row);
  });
}

/* ===== Tastenkürzel-Übersicht (Cheatsheet) =====
   Rein lesende Anzeige aller HOTKEY_ACTIONS mit ihrer AKTUELLEN Belegung
   (nicht den Defaults) - da diese direkt aus hotkeyBindings/formatHotkey
   erzeugt wird, bleibt sie automatisch korrekt, egal was der Nutzer in den
   Einstellungen umbelegt hat. Die Trigger-Taste dafür selbst ("?") ist
   genau wie jede andere Aktion oben ganz normal über HOTKEY_ACTIONS/die
   Hotkeys-Einstellungen umbelegbar. */
function renderShortcutsCheatsheet() {
  shortcutsList.innerHTML = "";
  HOTKEY_ACTIONS.forEach((action) => {
    const row = document.createElement("div");
    row.className = "hotkey-row";
    const label = document.createElement("span");
    label.textContent = t(action.label);
    const combo = document.createElement("span");
    combo.className = "hotkey-combo";
    combo.textContent = formatHotkey(hotkeyBindings[action.id]);
    row.append(label, combo);
    shortcutsList.appendChild(row);
  });
  // Fest belegt (command-palette.js), nicht umstellbar.
  if (window.ResonCommandPalette) {
    const row = document.createElement("div");
    row.className = "hotkey-row";
    const label = document.createElement("span");
    label.textContent = t("Befehlssuche");
    const combo = document.createElement("span");
    combo.className = "hotkey-combo";
    combo.textContent = /Mac/.test(navigator.platform) ? "⌘ + K" : "Strg + K";
    row.append(label, combo);
    shortcutsList.appendChild(row);
  }
}
function openShortcutsCheatsheet() {
  renderShortcutsCheatsheet();
  shortcutsModal.classList.remove("hidden");
}
function closeShortcutsCheatsheet() {
  shortcutsModal.classList.add("hidden");
}
shortcutsModalClose.addEventListener("click", closeShortcutsCheatsheet);
shortcutsModal.addEventListener("click", (e) => {
  if (e.target === shortcutsModal) closeShortcutsCheatsheet();
});

/* Single capture point for hotkey recording, kept completely separate from
   the playback keydown listener below so a key pressed while recording
   never also triggers whatever action currently owns that combo. */
document.addEventListener("keydown", (e) => {
  if (!recordingActionId) return;
  e.preventDefault();
  e.stopPropagation();
  if (e.key === "Escape") {
    recordingActionId = null;
    renderHotkeyList();
    return;
  }
  if (["Control", "Alt", "Shift", "Meta"].includes(e.key)) return;
  const combo = {
    ctrl: e.ctrlKey,
    alt: e.altKey,
    shift: e.shiftKey,
    key: e.key === " " ? " " : e.key.toLowerCase(),
  };
  const clash = HOTKEY_ACTIONS.find(
    (a) => a.id !== recordingActionId && hotkeysEqual(hotkeyBindings[a.id], combo)
  );
  if (clash) {
    showToast(t('Kombination schon vergeben für „{label}"', { label: t(clash.label) }));
    recordingActionId = null;
    renderHotkeyList();
    return;
  }
  hotkeyBindings[recordingActionId] = combo;
  saveHotkeyBindings();
  // Strg+X, Strg+C … gehören sonst den anderen Programmen.
  if (combo.ctrl && !combo.alt && !combo.shift && /^[a-z]$/.test(combo.key)) {
    showToast(t("{combo} geht jetzt in keinem anderen Programm mehr. Besser: Strg + Alt + {key}.", { combo: formatHotkey(combo), key: combo.key.toUpperCase() }));
  }
  recordingActionId = null;
  renderHotkeyList();
}, true);

function openSettingsModal() {
  recordingActionId = null;
  renderHotkeyList();
  settingsModal.classList.remove("hidden");
}
function closeSettingsModal() {
  recordingActionId = null;
  settingsModal.classList.add("hidden");
}
settingsToggleBtn.addEventListener("click", openSettingsModal);
settingsModalClose.addEventListener("click", closeSettingsModal);
settingsModal.addEventListener("click", (e) => {
  if (e.target === settingsModal) closeSettingsModal();
});

