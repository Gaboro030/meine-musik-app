/* ===== Musik hinzufuegen (v0.5.2, neu geschrieben) =====
   Vorher lief der Downloader als eigene Seite in einem Rahmen ueber dem
   Player. Das brachte die meisten Fehler mit: Theme abschreiben, alle
   Backend-Aufrufe ueber eine Bruecke, doppeltes Scrollen, falsche Raender
   am Handy. Jetzt ist es eine normale Ansicht der App und spricht direkt
   mit dem Backend.

   Drei Quellen:
   - Link:      resolve_playlist -> Titelliste
   - Suche:     search_online (Titel, Interpret oder Songtext-Zeile)
   - Vom Geraet: Ordner oder ZIP importieren (backup.rs)

   Herunterladen: download_track_progress je Titel, Fortschritt kommt als
   Ereignis "dl-progress-<taskId>". Mehrere Titel gleichzeitig, Pause und
   Abbrechen; fehlgeschlagene Titel werden uebersprungen und erklaert. */
(function () {
  "use strict";
  const T = window.__TAURI__;
  const $ = (id) => document.getElementById(id);
  const view = $("downloaderOverlay");
  if (!view || !$("addLinkForm")) return;

  const invoke = (cmd, args) => (T && T.core ? T.core.invoke(cmd, args) : Promise.reject(new Error(tr("Nur in der App verfügbar."))));
  const listen = (ev, fn) => (T && T.event ? T.event.listen(ev, fn) : Promise.resolve(() => {}));
  const tr = (s, v) => (window.t ? window.t(s, v) : s.replace(/\{(\w+)\}/g, (_, k) => (v && v[k] != null ? v[k] : "")));
  const icon = (n) => (window.icon ? window.icon(n) : "");
  const isAndroid = /android/i.test(navigator.userAgent) || document.documentElement.classList.contains("os-android");
  const toast = (m) => { if (typeof showToast === "function") showToast(m); };

  /* ---------- Einstellungen (gleiche Schluessel wie vorher) ---------- */
  const QUALITY_PRESET_KEY = "downloadQualityPreset"; // liest auch player.js
  const PREFS_KEY = "downloaderPrefs";
  const CORES = Math.max(1, navigator.hardwareConcurrency || 4);
  const PARALLEL = [1, 2, 3, 4, 6, 8, 12, 16].filter((n) => n <= CORES);
  const opts = { format: "mp3", bitrate: "192", quality: "best", studio: true, parallel: isAndroid ? 2 : Math.min(4, CORES) };
  try {
    const q = JSON.parse(localStorage.getItem(QUALITY_PRESET_KEY) || "null");
    if (q) {
      // Reson ist nur fuer Musik - aus einer alten Einstellung "Video" wird Audio
      if (["mp3", "opus", "flac"].includes(q.format)) opts.format = q.format;
      // Android laedt ohne ffmpeg: dort gibt es nur den Original-Stream (M4A)
      if (isAndroid && (opts.format === "opus" || opts.format === "flac")) opts.format = "mp3";
      if (["128", "192", "256", "320"].includes(q.bitrate)) opts.bitrate = q.bitrate;
      if (["best", "1080", "720", "480"].includes(q.quality)) opts.quality = q.quality;
    }
    const p = JSON.parse(localStorage.getItem(PREFS_KEY) || "null");
    if (p) {
      if (typeof p.studio === "boolean") opts.studio = p.studio;
      if (Number.isInteger(p.parallel) && p.parallel >= 1 && p.parallel <= 64) opts.parallel = p.parallel;
    }
  } catch (_) { /* Standardwerte */ }
  const saveOpts = () => {
    try {
      localStorage.setItem(QUALITY_PRESET_KEY, JSON.stringify({ format: opts.format, bitrate: opts.bitrate, quality: opts.quality }));
      localStorage.setItem(PREFS_KEY, JSON.stringify({ studio: opts.studio, parallel: opts.parallel }));
    } catch (_) {}
  };

  const fmtSel = $("addFormat"), qSel = $("addQuality"), qWrap = $("addQualityWrap"), parSel = $("addParallel"), studio = $("addStudio");
  function fillSelect(sel, items, value) {
    sel.textContent = "";
    for (const [v, label] of items) {
      const o = document.createElement("option");
      o.value = v;
      o.textContent = label;
      if (v === value) o.selected = true;
      sel.appendChild(o);
    }
  }
  function renderOptions() {
    fmtSel.value = opts.format;
    const opt = (v) => fmtSel.querySelector(`option[value="${v}"]`);
    opt("mp3").textContent = isAndroid ? tr("Audio") : tr("Audio (MP3)");
    // Lossless: "Original" uebernimmt die Tonspur der Quelle ohne neues
    // Kodieren, FLAC haelt sie verlustfrei fest. Beides braucht ffmpeg -
    // auf Android ist "Audio" ohnehin schon der unveraenderte Stream.
    opt("opus").textContent = tr("Original (ohne Neukodierung)");
    opt("flac").textContent = tr("FLAC (verlustfrei)");
    opt("opus").hidden = isAndroid;
    opt("flac").hidden = isAndroid;
    const video = opts.format === "mp4";
    const lossless = opts.format === "opus" || opts.format === "flac";
    if (video) fillSelect(qSel, [["best", tr("Beste")], ["1080", "1080p"], ["720", "720p"], ["480", "480p"]], opts.quality);
    else fillSelect(qSel, [["128", "128 kbps"], ["192", "192 kbps"], ["256", "256 kbps"], ["320", "320 kbps"]], opts.bitrate);
    // Android laedt ohne ffmpeg den fertigen Stream - Qualitaet waehlt dort
    // YouTube. Bei Original/FLAC gibt es keine Bitrate zu waehlen.
    qWrap.classList.toggle("hidden", isAndroid || lossless);
    const note = document.getElementById("addLosslessNote");
    if (note) {
      note.classList.toggle("hidden", !lossless);
      note.textContent = opts.format === "flac"
        ? tr("FLAC speichert die beste verfügbare Tonspur verlustfrei – es geht nichts mehr verloren, die Datei ist aber groß. Besser als die Quelle (YouTube/Spotify) kann es nie klingen.")
        : tr("Original speichert die Tonspur genau so, wie die Quelle sie liefert (meist Opus ~160 kbps) – ohne erneutes Umwandeln, also ohne zusätzlichen Verlust.");
    }
    // Gespeicherter Wert von einem staerkeren Geraet: auf das hier Moegliche
    // begrenzen - angezeigt UND benutzt.
    opts.parallel = Math.min(Math.max(1, opts.parallel), PARALLEL[PARALLEL.length - 1]);
    fillSelect(parSel, PARALLEL.map((n) => [String(n), String(n)]), String(opts.parallel));
    studio.classList.toggle("hidden", video);
    studio.setAttribute("aria-checked", String(opts.studio));
  }
  fmtSel.addEventListener("change", () => { opts.format = fmtSel.value; saveOpts(); renderOptions(); updateToolbar(); });
  qSel.addEventListener("change", () => { if (opts.format === "mp4") opts.quality = qSel.value; else opts.bitrate = qSel.value; saveOpts(); });
  parSel.addEventListener("change", () => { opts.parallel = Number(parSel.value) || 1; saveOpts(); });
  studio.addEventListener("click", () => { opts.studio = !opts.studio; saveOpts(); renderOptions(); });

  /* ---------- Quellen-Reiter ---------- */
  let source = "link";
  view.querySelectorAll(".add-tab").forEach((tab) => tab.addEventListener("click", () => setSource(tab.dataset.src)));
  function setSource(src) {
    source = src;
    view.querySelectorAll(".add-tab").forEach((t) => t.setAttribute("aria-selected", String(t.dataset.src === src)));
    view.querySelectorAll("[data-src-panel]").forEach((p) => p.classList.toggle("hidden", p.dataset.srcPanel !== src));
    const local = src === "local";
    $("addOptions").classList.toggle("hidden", local);
    $("addEmpty").classList.toggle("hidden", local || state.tracks.length > 0 || state.loading);
    message("");
    const input = src === "link" ? $("addUrl") : src === "search" ? $("addQuery") : null;
    if (input && !isAndroid) setTimeout(() => input.focus(), 60);
  }

  /* ---------- Zustand ---------- */
  const state = { tracks: [], title: "", kind: "", loading: false, run: null, paused: false };

  function message(text, isError) {
    const m = $("addMessage");
    m.textContent = text || "";
    m.classList.toggle("hidden", !text);
    m.classList.toggle("is-error", !!isError);
  }
  function show(part) {
    $("addEmpty").classList.toggle("hidden", part !== "empty" || source === "local");
    $("addLoading").classList.toggle("hidden", part !== "loading");
    $("addResults").classList.toggle("hidden", part !== "results");
  }
  const fmtDur = (sec) => {
    if (!sec) return "";
    const s = Math.round(sec); // erst runden, dann teilen - sonst "3:60"
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  };
  function fmtTotal(sec) {
    const m = Math.round(sec / 60);
    return m >= 60 ? tr("{h} Std. {m} Min.", { h: Math.floor(m / 60), m: m % 60 }) : tr("{m} Min.", { m });
  }
  function awaitPoToken() {
    const ready = window.__poTokenReady;
    return ready ? Promise.race([ready, new Promise((r) => setTimeout(r, 6000))]) : Promise.resolve();
  }
  const thumb = (e) => e.thumbnail || `https://i.ytimg.com/vi/${e.id}/mqdefault.jpg`;

  /* ---------- Laden ---------- */
  async function load(btn, fetcher) {
    if (state.run) return toast(tr("Erst den laufenden Download beenden."));
    btn.disabled = true;
    btn.classList.add("is-busy");
    state.loading = true;
    message("");
    show("loading");
    try {
      await awaitPoToken();
      const data = await fetcher();
      if (!data.entries.length) throw new Error(tr("Keine Titel gefunden."));
      state.tracks = data.entries.map((e) => ({ ...e, selected: true, state: "idle", error: "" }));
      state.title = data.title || tr("Downloads");
      state.source = source;
      state.kind = data.kind;
      renderResults();
    } catch (err) {
      show(state.tracks.length ? "results" : "empty");
      message(String((err && err.message) || err), true);
    } finally {
      state.loading = false;
      btn.disabled = false;
      btn.classList.remove("is-busy");
    }
  }

  $("addLinkForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const url = $("addUrl").value.trim();
    if (!url) return $("addUrl").focus();
    if (!/^https?:\/\//i.test(url)) return message(tr("Das sieht nicht wie ein Link aus. Er beginnt mit https://"), true);
    load($("addLoad"), async () => {
      const data = await invoke("resolve_playlist", { url });
      if (data.unmatched) toast(tr("{count} Spotify-Titel ohne YouTube-Treffer übersprungen.", { count: data.unmatched }));
      const entries = data.entries || [];
      return { title: data.title, kind: entries.length > 1 ? tr("Playlist") : tr("Titel"), entries };
    });
  });
  $("addSearchForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const query = $("addQuery").value.trim();
    if (!query) return $("addQuery").focus();
    load($("addSearchGo"), async () => {
      const hits = await invoke("search_online", { query });
      return {
        title: query,
        kind: tr("{count} Treffer", { count: hits.length }),
        entries: hits.map((h) => ({ id: h.video_id, title: h.title, uploader: h.artist, duration: h.duration, thumbnail: h.cover, url: h.url })),
      };
    });
  });
  $("addPaste").addEventListener("click", async () => {
    try {
      const text = (await navigator.clipboard.readText()).trim();
      if (text) {
        $("addUrl").value = text;
        if (/^https?:\/\//i.test(text)) $("addLinkForm").requestSubmit();
        return;
      }
    } catch (_) { /* kein Zugriff */ }
    $("addUrl").focus();
  });

  /* ---------- Vom Geraet ---------- */
  async function importFrom(cmd, pick, btn) {
    let path;
    try { path = await pick(); } catch (err) { return message(String(err), true); }
    if (Array.isArray(path)) path = path[0];
    if (!path) return;
    btn.disabled = true;
    btn.classList.add("is-busy");
    message(tr("Wird importiert …"));
    try {
      const sum = await invoke(cmd, { srcPath: path });
      const parts = [];
      if (sum.imported) parts.push(tr("{count} Titel hinzugefügt", { count: sum.imported }));
      if (sum.existing) parts.push(tr("{count} schon vorhanden", { count: sum.existing }));
      if (sum.unsupported) parts.push(tr("{count} in einem nicht unterstützten Format (z. B. WMA/AIFF) übersprungen", { count: sum.unsupported }));
      message(parts.length ? parts.join(" · ") : tr("Keine Songs gefunden. Unterstützt werden MP3, M4A, FLAC, WAV, Opus und MP4."), !sum.imported && !sum.existing);
      if (typeof refreshLibrary === "function") refreshLibrary();
    } catch (err) {
      message(String((err && err.message) || err), true);
    } finally {
      btn.disabled = false;
      btn.classList.remove("is-busy");
    }
  }
  const dialog = () => (T && T.dialog ? T.dialog : null);
  $("addFolder").addEventListener("click", (e) => {
    if (!dialog()) return message(tr("Nur in der App verfügbar."), true);
    importFrom("import_music_folder", () => dialog().open({ directory: true, multiple: false }), e.currentTarget);
  });
  $("addZip").addEventListener("click", (e) => {
    if (!dialog()) return message(tr("Nur in der App verfügbar."), true);
    importFrom("import_library_zip", () => dialog().open({ multiple: false, filters: [{ name: "ZIP", extensions: ["zip"] }] }), e.currentTarget);
  });

  /* ---------- Ergebnisliste ---------- */
  function renderResults() {
    const list = $("addList");
    list.textContent = "";
    const total = state.tracks.reduce((s, x) => s + (x.duration || 0), 0);
    $("addKind").textContent = state.kind;
    $("addListTitle").textContent = state.title;
    $("addMeta").textContent = [tr("{count} Titel", { count: state.tracks.length }), total ? fmtTotal(total) : ""].filter(Boolean).join(" · ");
    $("addCover").src = thumb(state.tracks[0]);
    const frag = document.createDocumentFragment();
    state.tracks.forEach((t, i) => frag.appendChild(buildRow(t, i)));
    list.appendChild(frag);
    show("results");
    updateToolbar();
    $("addScroll").scrollTo({ top: 0, behavior: "smooth" });
  }

  function buildRow(t, i) {
    const li = document.createElement("li");
    li.className = "add-row";
    li.style.setProperty("--i", Math.min(i, 20));
    const label = document.createElement("label");
    label.className = "add-row-main";
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = true;
    cb.className = "add-check";
    cb.addEventListener("change", () => {
      t.selected = cb.checked;
      li.classList.toggle("is-off", !cb.checked);
      updateToolbar();
    });
    const img = document.createElement("img");
    img.className = "add-thumb";
    img.alt = "";
    img.loading = "lazy";
    img.decoding = "async";
    img.src = thumb(t);
    const text = document.createElement("span");
    text.className = "add-row-text";
    const title = document.createElement("b");
    title.textContent = t.title;
    const sub = document.createElement("small");
    sub.textContent = t.uploader || "";
    text.append(title, sub);
    const dur = document.createElement("span");
    dur.className = "add-dur";
    dur.textContent = fmtDur(t.duration);
    const st = document.createElement("span");
    st.className = "add-state";
    label.append(cb, img, text, dur, st);
    const bar = document.createElement("i");
    bar.className = "add-row-bar";
    li.append(label, bar);
    t.el = { li, cb, sub, st, bar };
    return li;
  }

  function setRow(t, s, extra) {
    t.state = s;
    const { li, cb, sub, st, bar } = t.el;
    li.dataset.state = s;
    cb.disabled = s === "queue" || s === "run" || s === "converting";
    st.innerHTML = s === "done" ? icon("checkmark") : s === "err" ? icon("alert") : s === "run" || s === "converting" ? '<span class="add-spin"></span>' : "";
    if (s === "run") {
      const pct = Math.round((extra && extra.percent) || 0);
      bar.style.transform = `scaleX(${pct / 100})`;
      sub.textContent = extra && extra.note ? extra.note : [`${pct} %`, extra && extra.speed, extra && extra.eta ? tr("noch {eta}", { eta: extra.eta }) : ""].filter(Boolean).join(" · ");
    } else if (s === "converting") {
      bar.style.transform = "scaleX(1)";
      sub.textContent = tr("Wird umgewandelt …");
    } else if (s === "queue") {
      bar.style.transform = "scaleX(0)";
      sub.textContent = tr("Wartet …");
    } else if (s === "err") {
      bar.style.transform = "scaleX(0)";
      sub.textContent = t.error;
    } else {
      bar.style.transform = "scaleX(0)";
      sub.textContent = s === "done" ? tr("In der Bibliothek") : t.uploader || "";
    }
  }

  function updateToolbar() {
    const sel = state.tracks.filter((x) => x.selected && x.state !== "done");
    const all = state.tracks.length && state.tracks.every((x) => x.selected);
    $("addSelectAll").querySelector("span").textContent = all ? tr("Alle abwählen") : tr("Alle auswählen");
    const start = $("addStart");
    start.querySelector("span").textContent = sel.length ? tr("{count} Titel laden", { count: sel.length }) : tr("Nichts ausgewählt");
    start.disabled = !sel.length || !!state.run;
  }
  $("addSelectAll").addEventListener("click", () => {
    const target = !state.tracks.every((x) => x.selected);
    state.tracks.forEach((t) => {
      if (t.el.cb.disabled) return;
      t.selected = target;
      t.el.cb.checked = target;
      t.el.li.classList.toggle("is-off", !target);
    });
    updateToolbar();
  });

  /* ---------- Herunterladen ---------- */
  let taskCounter = 0;
  async function downloadOne(t) {
    const taskId = `dl${Date.now().toString(36)}${++taskCounter}`;
    t.taskId = taskId;
    setRow(t, "run", { percent: 0 });
    const unlisten = await listen(`dl-progress-${taskId}`, (e) => {
      const d = e.payload || {};
      if (d.phase === "converting" || (d.percent >= 100 && d.phase !== "retrying")) setRow(t, "converting");
      else setRow(t, "run", { percent: d.percent || 0, speed: d.speed, eta: d.eta, note: d.phase === "retrying" ? d.note || tr("Erneuter Versuch …") : "" });
      renderDock();
    });
    const useStudio = opts.format !== "mp4" && opts.studio;
    try {
      const alt = useStudio && t.altPromise ? await t.altPromise : null;
      await invoke("download_track_progress", {
        taskId,
        videoId: alt || t.id,
        title: t.title || "",
        uploader: t.uploader || "",
        duration: t.duration || null,
        thumbnail: t.thumbnail || null,
        bitrate: opts.bitrate,
        format: opts.format,
        quality: opts.quality,
        preferAudio: useStudio && !t.altPromise,
        // Suche: alles in eine feste Playlist statt einer pro Suchbegriff.
        playlistName: state.source === "search" ? tr("Gesuchte Songs") : state.title,
      });
      t.error = "";
      setRow(t, "done");
      return true;
    } catch (err) {
      const msg = String((err && err.message) || err) || tr("Download fehlgeschlagen.");
      if (msg === "Abgebrochen.") {
        setRow(t, "idle");
        return false;
      }
      t.error = msg;
      setRow(t, "err");
      return false;
    } finally {
      t.taskId = null;
      t.altPromise = null;
      unlisten();
    }
  }

  // Studio-Fassungen vorab suchen, waehrend die ersten Titel laden.
  function prefetchStudio(list) {
    const queue = list.map((t) => {
      let done;
      t.altPromise = new Promise((r) => (done = r));
      return { t, done };
    });
    let i = 0;
    const lane = async () => {
      while (i < queue.length) {
        const { t, done } = queue[i++];
        done(await invoke("audio_alternative", { title: t.title || "", uploader: t.uploader || "", videoId: t.id }).catch(() => null));
      }
    };
    for (let n = 0; n < Math.min(4, queue.length); n++) lane();
  }

  // Waehrend eines Laufs keine Optionen aendern: sonst kaemen die restlichen
  // Titel desselben Laufs plotzlich in einem anderen Format.
  function lockOptions(on) {
    [fmtSel, qSel, parSel, studio].forEach((el) => { el.disabled = on; });
    $("addOptions").classList.toggle("is-locked", on);
  }

  async function startRun(list) {
    if (!list.length || state.run) return;
    state.run = { list, ok: 0, failed: 0, stopping: false };
    lockOptions(true);
    state.paused = false;
    list.forEach((t) => setRow(t, "queue"));
    showDock("run");
    updateToolbar();
    await awaitPoToken();
    if (opts.format !== "mp4" && opts.studio) prefetchStudio(list);
    let next = 0;
    const worker = async () => {
      while (next < list.length && !state.run.stopping) {
        while (state.paused && !state.run.stopping) await new Promise((r) => setTimeout(r, 250));
        if (state.run.stopping) break;
        const t = list[next++];
        const ok = await downloadOne(t);
        if (ok) state.run.ok++;
        else if (t.state === "err") state.run.failed++;
        renderDock();
      }
    };
    await Promise.all(Array.from({ length: Math.min(opts.parallel, list.length) }, worker));
    list.forEach((t) => { if (t.state === "queue") setRow(t, "idle"); });
    const r = state.run;
    state.run = null;
    lockOptions(false);
    finishRun(r);
  }

  $("addStart").addEventListener("click", () => startRun(state.tracks.filter((x) => x.selected && x.state !== "done")));
  $("addRetry").addEventListener("click", () => startRun(state.tracks.filter((x) => x.state === "err")));
  $("addStop").addEventListener("click", () => {
    if (!state.run || state.run.stopping) return;
    state.run.stopping = true;
    const ids = state.run.list.map((x) => x.taskId).filter(Boolean);
    if (ids.length) invoke("cancel_downloads", { taskIds: ids }).catch(() => {});
    renderDock();
  });
  $("addPause").addEventListener("click", () => {
    state.paused = !state.paused;
    const b = $("addPause");
    b.dataset.icon = state.paused ? "play" : "pause";
    b.innerHTML = icon(b.dataset.icon);
    b.title = state.paused ? tr("Fortsetzen") : tr("Pausieren");
    b.setAttribute("aria-label", b.title);
    renderDock();
  });
  $("addDockClose").addEventListener("click", () => $("addDock").classList.add("hidden"));

  function showDock(mode) {
    const dock = $("addDock");
    dock.classList.remove("hidden");
    dock.dataset.mode = mode;
    $("addPause").classList.toggle("hidden", mode !== "run");
    $("addStop").classList.toggle("hidden", mode !== "run");
    $("addDockClose").classList.toggle("hidden", mode === "run");
    renderDock();
  }
  function renderDock() {
    const r = state.run;
    if (!r) return;
    const done = r.ok + r.failed;
    const partial = r.list.reduce((s, x) => s + (x.state === "converting" ? 0.95 : 0), 0);
    const pct = Math.min(100, ((done + partial) / r.list.length) * 100);
    $("addDockFill").style.transform = `scaleX(${pct / 100})`;
    $("addDockHead").textContent = r.stopping ? tr("Wird abgebrochen …")
      : state.paused ? tr("Pausiert – laufende Titel werden fertig")
      : tr("{done} von {total} geladen", { done, total: r.list.length });
    const active = r.list.filter((x) => x.state === "run" || x.state === "converting").map((x) => x.title);
    $("addDockSub").textContent = active.join(" · ");
  }
  function finishRun(r) {
    showDock("done");
    $("addDockFill").style.transform = "scaleX(1)";
    $("addDockHead").textContent = r.stopping ? tr("Abgebrochen") : r.failed ? tr("Fertig – mit Lücken") : tr("Fertig");
    $("addDockSub").textContent = r.failed
      ? tr("{ok} geladen, {failed} übersprungen – Grund steht beim Titel", { ok: r.ok, failed: r.failed })
      : tr("{ok} Titel in „{list}“", { ok: r.ok, list: state.title });
    $("addRetry").classList.toggle("hidden", !r.failed);
    updateToolbar();
    if (typeof refreshLibrary === "function") refreshLibrary();
    if (r.ok && !r.failed && !r.stopping) toast(tr("{ok} Titel in der Bibliothek", { ok: r.ok }));
  }

  /* ---------- Start ---------- */
  renderOptions();
  show("empty");
  updateToolbar();
  document.addEventListener("i18n-changed", () => { renderOptions(); updateToolbar(); });
  // Beim Oeffnen der Ansicht (player.js openDownloaderOverlay): Fokus ins Feld.
  new MutationObserver(() => {
    if (!view.classList.contains("hidden") && !isAndroid && source !== "local") {
      setTimeout(() => (source === "link" ? $("addUrl") : $("addQuery")).focus({ preventScroll: true }), 80);
    }
  }).observe(view, { attributes: true, attributeFilter: ["class"] });
  window.ResonAddMusic = { setSource };
})();
