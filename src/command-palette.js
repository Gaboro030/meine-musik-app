/* ===== Befehlssuche (Strg+K / Cmd+K) =====
   Ein Feld findet Songs, Playlists, Aktionen und Einstellungen. Pfeile
   waehlen, Enter oeffnet, Esc schliesst. Nur Bedienung - gespielt, geoeffnet
   und eingestellt wird ueber die bestehenden Funktionen von player.js,
   features.js, stage.js und settings-ui.js. */
(function () {
  "use strict";
  const tr = (s, v) => (window.t ? window.t(s, v) : s);
  const ico = (n) => (window.icon ? window.icon(n) : "");
  const has = (fn) => typeof fn === "function";
  const norm = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

  // Bei jedem Oeffnen neu: manche Aktionen gibt es nur gerade (z. B. Mini-Player am PC).
  function actions() {
    const list = [
      ["Wiedergabe / Pause", "play", "play pause abspielen stopp", () => togglePlayPause(), typeof togglePlayPause],
      ["Nächster Song", "next", "weiter skip", () => nextTrack(), typeof nextTrack],
      ["Vorheriger Song", "prev", "zurueck", () => prevTrack(), typeof prevTrack],
      ["Song merken", "heart", "like lieblingssong favorit", () => toggleLike(), typeof toggleLike],
      ["Songtext", "lyrics", "lyrics text mitsingen", () => openLyrics(), typeof openLyrics],
      ["Warteschlange", "list-music", "queue als naechstes", () => openQueuePanel(), typeof openQueuePanel],
      ["Equalizer", "sliders", "eq klang bass hoehen", () => openEqModal(), typeof openEqModal],
      ["Bühne öffnen", "expand", "stage vollbild party buehne", () => document.querySelector("[data-stage-open]")?.click(), "function"],
      ["Endlos-Radio", "radio", "radio aehnliche songs", () => window.ResonRadio?.toggle(), typeof window.ResonRadio?.toggle],
      ["Playlist per Satz", "sparkles", "playlist beschreiben wunsch stimmung ki", () => window.ResonSatz.open(), typeof window.ResonSatz?.open],
      ["Bibliothek aufräumen", "brush", "titel cover interpret sauber tags aufraeumen", () => window.ResonAufraeumen.open(), typeof window.ResonAufraeumen?.open],
      ["Einschlaf-Timer", "moon", "sleep timer wecker", () => window.ResonSleep?.open(), typeof window.ResonSleep?.open],
      ["Dein Rückblick", "sparkles", "wrapped statistik jahr", () => window.ResonWrapped?.open(), typeof window.ResonWrapped?.open],
      ["Musik-Quiz", "star", "raten spiel freunde quiz songless heardle", () => window.ResonQuiz?.open(), typeof window.ResonQuiz?.open],
      ["Fernbedienung", "phone", "handy stream deck streamdeck remote steuern", () => window.ResonRemote?.open(), /Android/i.test(navigator.userAgent) ? "" : typeof window.ResonRemote?.open],
      ["Mini-Player", "monitor", "mini klein fenster", () => openMiniPlayer(), typeof openMiniPlayer],
      ["Musik hinzufügen", "download", "download youtube spotify link", () => showView("downloader"), typeof showView],
      ["Freunde & Party", "users", "freunde party gaeste", () => showView("friends"), typeof showView],
      ["Bibliothek", "library", "alle playlists", () => showView("library"), typeof showView],
      ["Einstellungen", "settings", "optionen settings", () => openSettingsModal(), typeof openSettingsModal],
      ["Tastenkürzel", "keyboard", "shortcuts hotkeys tasten", () => openShortcutsCheatsheet(), typeof openShortcutsCheatsheet],
    ];
    return list.filter((a) => a[4] === "function").map(([label, icon, keys, run]) => ({
      group: "act", title: tr(label), sub: "", icon, hay: norm(tr(label) + " " + label + " " + keys), run,
    }));
  }

  let settings = null;
  function settingItems() {
    if (settings) return settings;
    settings = [];
    const seen = new Set();
    document.querySelectorAll("#settingsPanes .settings-section").forEach((sec) => {
      const cat = sec.querySelector(".settings-section-title")?.textContent.trim() || "";
      sec.querySelectorAll(".settings-row-label").forEach((l) => {
        const label = l.textContent.trim();
        if (!label || seen.has(label)) return;
        seen.add(label);
        settings.push({
          group: "set", title: label, sub: cat, icon: "settings", hay: norm(label + " " + cat),
          run: () => {
            openSettingsModal();
            // settings-ui.js leert die Suche beim Oeffnen (MutationObserver,
            // laeuft nach diesem Aufruf) - danach erst den Text setzen.
            setTimeout(() => {
              const field = document.getElementById("settingsSearch");
              if (!field) return;
              field.value = label;
              field.dispatchEvent(new Event("input", { bubbles: true }));
            }, 0);
          },
        });
      });
    });
    // Sprache gewechselt: Beschriftungen neu einsammeln.
    return settings;
  }
  document.addEventListener("i18n-changed", () => { settings = null; });

  function score(item, words) {
    const title = norm(item.title);
    let total = 0;
    for (const w of words) {
      if (!item.hay.includes(w)) return 0;
      total += title.startsWith(w) ? 3 : new RegExp("(^|[\\s\\-(/.,])" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(title) ? 2 : 1;
    }
    return total;
  }
  function best(items, words, max) {
    const out = [];
    for (const it of items) {
      const s = score(it, words);
      if (s) out.push([s, it]);
    }
    out.sort((a, b) => b[0] - a[0] || a[1].title.length - b[1].title.length);
    return out.slice(0, max).map((x) => x[1]);
  }

  function search(q) {
    const words = norm(q).split(/\s+/).filter(Boolean);
    if (!words.length) return [["Aktionen", actions()]];
    const lib = typeof library !== "undefined" && Array.isArray(library) ? library : [];
    const songs = [], pls = [];
    lib.forEach((pl, pi) => {
      pls.push({ group: "pl", title: pl.name, sub: tr("{n} Titel", { n: pl.tracks.length }), icon: "list-music",
        cover: pl.tracks.find((t) => t.cover)?.cover, hay: norm(pl.name), run: () => selectPlaylist(pi) });
      pl.tracks.forEach((t, ti) => {
        const title = t.title || t.file;
        songs.push({ group: "song", title, sub: [t.artist, pl.name].filter(Boolean).join(" · "), icon: "music",
          cover: t.cover, hay: norm(title + " " + (t.artist || "") + " " + (t.album || "")), run: () => playTrackIn(pi, ti) });
      });
    });
    // Ein ganzer Satz ist eher ein Wunsch als ein Suchwort.
    const satz = words.length >= 3 && window.ResonSatz
      ? [{ group: "act", title: q.trim(), sub: tr("Playlist per Satz"), icon: "sparkles", run: () => window.ResonSatz.open(q.trim()) }] : [];
    return [
      ["Songs", best(songs, words, 6)],
      ["Playlists", best(pls, words, 4)],
      ["Aktionen", best(actions(), words, 6).concat(satz)],
      ["Einstellungen", best(settingItems(), words, 5)],
    ].filter((g) => g[1].length);
  }

  /* ---------- Oberflaeche ---------- */
  let root = null, box, input, list, items = [], active = -1, lastFocus = null, closeTimer = 0;
  function build() {
    root = document.createElement("div");
    root.className = "cmdk-backdrop";
    root.hidden = true;
    root.innerHTML =
      '<div class="cmdk" role="dialog" aria-modal="true">' +
      '<div class="cmdk-head"><span class="cmdk-search-ic"></span>' +
      '<input class="cmdk-input" type="text" role="combobox" aria-expanded="true" aria-controls="cmdkList" aria-autocomplete="list" autocomplete="off" spellcheck="false">' +
      '<kbd class="cmdk-esc">Esc</kbd></div>' +
      '<ul class="cmdk-list" id="cmdkList" role="listbox"></ul>' +
      '<div class="cmdk-foot"><span><kbd>↑</kbd><kbd>↓</kbd> <i></i></span><span><kbd>↵</kbd> <i></i></span><span><kbd>Esc</kbd> <i></i></span></div>' +
      "</div>";
    document.body.appendChild(root);
    box = root.querySelector(".cmdk");
    input = root.querySelector(".cmdk-input");
    list = root.querySelector(".cmdk-list");
    root.querySelector(".cmdk-search-ic").innerHTML = ico("search");
    root.addEventListener("pointerdown", (e) => { if (!box.contains(e.target)) close(); });
    input.addEventListener("input", render);
    input.addEventListener("keydown", onKey);
    list.addEventListener("pointermove", (e) => {
      const li = e.target.closest(".cmdk-item");
      if (li) setActive(items.indexOf(li), false);
    });
    list.addEventListener("click", (e) => {
      const li = e.target.closest(".cmdk-item");
      if (li) runAt(items.indexOf(li));
    });
  }
  function texts() {
    box.setAttribute("aria-label", tr("Befehlssuche"));
    input.placeholder = tr("Song, Playlist, Aktion oder Einstellung …");
    input.setAttribute("aria-label", tr("Befehlssuche"));
    const foot = root.querySelectorAll(".cmdk-foot i");
    foot[0].textContent = tr("Auswählen");
    foot[1].textContent = tr("Öffnen");
    foot[2].textContent = tr("Schließen");
  }

  function mark(el, text, words) {
    // Treffer hervorheben, ohne HTML aus Titeln zu bauen.
    const n = norm(text);
    const hits = new Array(text.length).fill(false);
    for (const w of words) {
      let i = n.indexOf(w);
      while (i >= 0) { for (let k = i; k < i + w.length; k++) hits[k] = true; i = n.indexOf(w, i + w.length); }
    }
    // NFD kann die Laenge veraendern - dann ohne Hervorhebung.
    if (n.length !== text.length) { el.textContent = text; return; }
    let i = 0;
    while (i < text.length) {
      const on = hits[i];
      let j = i;
      while (j < text.length && hits[j] === on) j++;
      const part = text.slice(i, j);
      if (on) { const m = document.createElement("mark"); m.textContent = part; el.appendChild(m); }
      else el.appendChild(document.createTextNode(part));
      i = j;
    }
  }

  function render() {
    const q = input.value.trim();
    const words = norm(q).split(/\s+/).filter(Boolean);
    const groups = search(q);
    list.replaceChildren();
    items = [];
    let n = 0;
    for (const [name, entries] of groups) {
      const head = document.createElement("li");
      head.className = "cmdk-group";
      head.setAttribute("role", "presentation");
      head.textContent = tr(name);
      list.appendChild(head);
      for (const it of entries) {
        const li = document.createElement("li");
        li.className = "cmdk-item";
        li.id = "cmdk-opt-" + n++;
        li.setAttribute("role", "option");
        li.setAttribute("aria-selected", "false");
        const ic = document.createElement("span");
        ic.className = "cmdk-ico";
        if (it.cover) {
          const img = document.createElement("img");
          img.src = it.cover;
          img.alt = "";
          img.loading = "lazy";
          img.onerror = () => { ic.innerHTML = ico(it.icon); };
          ic.appendChild(img);
        } else ic.innerHTML = ico(it.icon);
        const txt = document.createElement("span");
        txt.className = "cmdk-text";
        const b = document.createElement("b");
        b.className = "cmdk-title";
        mark(b, it.title, words);
        txt.appendChild(b);
        if (it.sub) {
          const s = document.createElement("span");
          s.className = "cmdk-sub";
          s.textContent = it.sub;
          txt.appendChild(s);
        }
        li.append(ic, txt);
        li._run = it.run;
        list.appendChild(li);
        items.push(li);
      }
    }
    if (!items.length) {
      const li = document.createElement("li");
      li.className = "cmdk-empty";
      li.textContent = tr("Nichts gefunden für „{q}“", { q });
      list.appendChild(li);
    }
    active = -1;
    setActive(items.length ? 0 : -1, true);
  }

  function setActive(i, scroll) {
    if (i === active) return;
    if (items[active]) { items[active].classList.remove("is-active"); items[active].setAttribute("aria-selected", "false"); }
    active = i;
    const li = items[i];
    if (!li) { input.removeAttribute("aria-activedescendant"); return; }
    li.classList.add("is-active");
    li.setAttribute("aria-selected", "true");
    input.setAttribute("aria-activedescendant", li.id);
    if (scroll) li.scrollIntoView({ block: "nearest" });
  }

  function runAt(i) {
    const li = items[i];
    if (!li) return;
    const run = li._run;
    close(true);
    requestAnimationFrame(() => { try { run(); } catch (err) { console.error(err); } });
  }

  function onKey(e) {
    const n = items.length;
    if (e.key === "ArrowDown" && n) { e.preventDefault(); setActive((active + 1) % n, true); }
    else if (e.key === "ArrowUp" && n) { e.preventDefault(); setActive((active - 1 + n) % n, true); }
    else if (e.key === "Home" && n && e.ctrlKey) { e.preventDefault(); setActive(0, true); }
    else if (e.key === "End" && n && e.ctrlKey) { e.preventDefault(); setActive(n - 1, true); }
    else if (e.key === "Enter") { e.preventDefault(); runAt(active); }
    else if (e.key === "Tab") e.preventDefault();
    // Esc und Strg+K faengt der globale Horcher unten ab.
    e.stopPropagation(); // keine Wiedergabe-Hotkeys waehrend der Suche
  }

  function open() {
    if (!root) build();
    if (!root.hidden && root.classList.contains("is-open")) return;
    clearTimeout(closeTimer);
    lastFocus = document.activeElement;
    texts();
    root.hidden = false;
    input.value = "";
    render();
    requestAnimationFrame(() => root.classList.add("is-open"));
    input.focus({ preventScroll: true });
  }
  function close(keepFocusAway) {
    if (!root || root.hidden) return;
    root.classList.remove("is-open");
    clearTimeout(closeTimer);
    closeTimer = setTimeout(() => { root.hidden = true; }, 200);
    if (!keepFocusAway && lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true });
    lastFocus = null;
  }
  const isOpen = () => !!root && !root.hidden && root.classList.contains("is-open");
  function toggle() { if (isOpen()) close(); else open(); }

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") {
      e.preventDefault();
      e.stopPropagation();
      toggle();
    } else if (e.key === "Escape" && isOpen()) {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  }, true);

  window.ResonCommandPalette = { open, close, toggle };
})();
