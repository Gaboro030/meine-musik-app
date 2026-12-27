/* ===== Bibliothek aufraeumen =====
   Findet unsaubere Titel ("Kanye West - Amazing (Official Video)"), fehlende
   Interpreten, uneinheitliche Schreibweisen und fehlende Cover. Geaendert wird
   nur, was angehakt ist, und es laesst sich rueckgaengig machen.
   Remix, Live, Remaster, feat. usw. bleiben stehen - das sind Infos.
   vorschlaege() ist rein und wird in scripts/aufraeumen.test.mjs geprueft. */
(function () {
  "use strict";
  const tr = (s, v) => (window.t ? window.t(s, v) : s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const teile = (a) => String(a || "").split(/\s*(?:,|&|\bfeat\.?|\bft\.?|\bx\b)\s*/i).map(norm).filter(Boolean);

  // Klammern, die NUR aus solchen Woertern bestehen, sind Beiwerk von YouTube.
  const MUELL = /^(?:(?:the|official|offizielles?|music|musik|video|videoclip|clip|audio|lyrics?|lyric|visuali[sz]er|hd|hq|4k|uhd|full|1080p|720p|upscaled|explicit|clean|mv|m v|with|remaster(?:ed)?(?= hd|$)|and|in)\s*)+$/;
  const KERN = /official|offiziell|video|audio|lyric|visuali|\bh[dq]\b|4k|uhd|\bmv\b|upscaled|1080|720/;
  const LEER = /^(?:unbekannt(?:er interpret)?|unknown(?: artist)?|various artists|na|n a)$/;

  function titelSauber(t) {
    let s = String(t || "");
    s = s.replace(/\s*[([{]([^()[\]{}]*)[)\]}]/g, (ganz, inhalt) => {
      const n = norm(inhalt);
      return n && MUELL.test(n) && KERN.test(n) ? "" : ganz;
    });
    s = s.replace(/\s*[|–-]\s*(?:official (?:music )?(?:video|audio)|lyrics?(?: video)?|official visuali[sz]er)\s*$/i, "");
    return s.replace(/\s{2,}/g, " ").trim() || String(t || "");
  }
  function interpretSauber(a) {
    let s = String(a || "").replace(/\s+-\s+Topic$/i, "").trim();
    if (/VEVO$/i.test(s)) s = s.replace(/\s*VEVO$/i, "").replace(/([a-zäöü])([A-ZÄÖÜ])/g, "$1 $2").trim();
    return s;
  }

  /* -> [{ playlist, file, cover, alt: {title, artist}, neu: {title?, artist?}, fehlt: "cover"|"artist"|null }] */
  function vorschlaege(lib) {
    const zahl = new Map(), schreib = new Map(); // norm -> Anzahl / Schreibweise -> Anzahl
    lib.forEach((pl) => pl.tracks.forEach((t) => {
      const a = interpretSauber(t.artist);
      teile(a).forEach((n) => zahl.set(n, (zahl.get(n) || 0) + 1));
      const n = norm(a);
      if (!n) return;
      if (!schreib.has(n)) schreib.set(n, new Map());
      schreib.get(n).set(a, (schreib.get(n).get(a) || 0) + 1);
    }));
    const out = [];
    lib.forEach((pl) => pl.tracks.forEach((t) => {
      const alt = { title: t.title || "", artist: t.artist || "" };
      let title = titelSauber(alt.title), artist = interpretSauber(alt.artist);
      if (LEER.test(norm(artist))) artist = "";
      const m = /^(.{1,80}?)\s+[-–—]\s+(.+)$/.exec(title);
      if (m) {
        const links = teile(m[1]), habe = teile(artist);
        const gleich = links.length > 0 && links.some((l) => habe.includes(l) || norm(artist).includes(l) && l.length > 3);
        const bekannt = links.some((l) => zahl.has(l));
        const gut = habe.some((h) => (zahl.get(h) || 0) > 1); // vorhandener Interpret kommt oefter vor
        if (!artist) { artist = m[1].trim(); title = m[2].trim(); }
        else if (gleich) {
          title = m[2].trim();
          // "JAY-Z, Kanye West - Otis" bei Interpret "Kanye West": Jay-Z behalten
          if (links.length > habe.length && habe.every((h) => links.includes(h))) artist = m[1].trim();
        }
        // "Ye - Song", hochgeladen von einem Kanal: Name links nur uebernehmen,
        // wenn der bisherige sonst nirgends vorkommt.
        else if (bekannt) { title = m[2].trim(); if (!gut) artist = m[1].trim(); }
      }
      const formen = schreib.get(norm(artist));
      if (formen && formen.size > 1) artist = [...formen].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0];
      const neu = {};
      if (title && title !== alt.title) neu.title = title;
      if (artist && artist !== alt.artist) neu.artist = artist;
      const fehlt = !artist ? "artist" : !t.cover ? "cover" : null;
      if (Object.keys(neu).length || fehlt) out.push({ playlist: pl.name, file: t.file, cover: t.cover || "", alt, neu, fehlt });
    }));
    return out;
  }

  /* Beim Laden der Bibliothek: Titel sauber anzeigen, ohne die Dateien
     anzufassen. rawTitle/rawArtist behalten, was in der Datei steht. */
  function saeubern(lib) {
    const orte = new Map(lib.map((pl) => [pl.name, new Map(pl.tracks.map((t) => [t.file, t]))]));
    let sync = null;
    try { sync = JSON.parse(localStorage.getItem("lyricsSyncOffsets") || "null"); } catch (_) { /* kaputt: egal */ }
    const schluessel = (x) => `${x.artist.trim().toLowerCase()}::${x.title.trim().toLowerCase()}`;
    let umbenannt = false;
    for (const v of vorschlaege(lib)) {
      if (!Object.keys(v.neu).length) continue;
      const t = orte.get(v.playlist).get(v.file);
      t.rawTitle = v.alt.title; t.rawArtist = v.alt.artist;
      Object.assign(t, v.neu);
      // Die Songtext-Verschiebung haengt am Titel und zieht mit um.
      const alt = schluessel(v.alt), neu = schluessel({ ...v.alt, ...v.neu });
      if (sync && alt in sync) { if (!(neu in sync)) sync[neu] = sync[alt]; delete sync[alt]; umbenannt = true; }
    }
    if (umbenannt) try { localStorage.setItem("lyricsSyncOffsets", JSON.stringify(sync)); } catch (_) { /* voll */ }
    return lib;
  }
  const roh = (lib) => lib.map((pl) => ({ ...pl, tracks: pl.tracks.map((t) => ({ ...t, title: t.rawTitle ?? t.title, artist: t.rawArtist ?? t.artist })) }));

  const core = () => window.__TAURI__ && window.__TAURI__.core;
  const setzen = (v, werte) => core().invoke("update_track_tags", {
    playlistName: v.playlist, filename: v.file,
    title: werte.title ?? null, artist: werte.artist ?? null, album: null, coverData: null, coverMime: null,
  });

  // Das letzte Aufraeumen bleibt gemerkt: der Hinweis unten steht nur 6 s.
  const LETZTES = "aufraeumenLetztes";
  const letztes = () => { try { return JSON.parse(localStorage.getItem(LETZTES) || "[]"); } catch (_) { return []; } };
  async function zurueckdrehen() {
    let fehler = 0;
    for (const v of letztes()) {
      const alt = {};
      for (const k of Object.keys(v.neu)) alt[k] = v.alt[k];
      try { await setzen(v, alt); } catch (_) { fehler++; }
    }
    localStorage.removeItem(LETZTES);
    await refreshLibrary();
    showToast(fehler ? tr("Rückgängig gemacht, {n} fehlgeschlagen", { n: fehler }) : tr("Rückgängig gemacht"));
  }

  function open() {
    if (!window.ResonSheet) return;
    const alle = vorschlaege(roh(library));
    const texte = alle.filter((v) => Object.keys(v.neu).length);
    const cover = alle.filter((v) => v.fehlt === "cover");
    const ohne = alle.filter((v) => v.fehlt === "artist");
    const kopf = (t, n) => `<h4 class="auf-kopf">${esc(t)} <small>${n}</small></h4>`;
    const bild = (v) => `<img src="${esc(v.cover)}" alt="" loading="lazy">`;
    let offen = true, laeuft = false;
    const s = window.ResonSheet({
      title: tr("Bibliothek aufräumen"),
      wide: true,
      onClose: () => { offen = false; },
      html: !alle.length ? `<p class="rs-desc">${esc(tr("Alles sauber. Es gibt nichts aufzuräumen."))}</p>` : `
        <p class="rs-desc">${esc(tr("Es ändert sich nur, was angehakt ist. Titel und Interpreten kannst du danach zurücksetzen."))}</p>
        ${texte.length ? kopf(tr("Titel und Interpreten"), texte.length) + `<ul class="sp-list auf-list">${texte.map((v, i) => `<li><label><input type="checkbox" data-t="${i}" checked>${bild(v)}<span>${v.neu.title ? `<small class="auf-alt">${esc(v.alt.title)}</small>` : ""}<b>${esc(v.neu.title ?? v.alt.title)}</b>${v.neu.artist ? `<small>${esc(tr("Interpret: {a} → {b}", { a: v.alt.artist || "–", b: v.neu.artist }))}</small>` : ""}</span></label></li>`).join("")}</ul>` : ""}
        ${cover.length ? kopf(tr("Cover fehlt"), cover.length) + `<ul class="sp-list auf-list">${cover.map((v, i) => `<li><label><input type="checkbox" data-c="${i}" checked>${bild(v)}<span><b>${esc(v.neu.title ?? v.alt.title)}</b><small>${esc(v.neu.artist ?? v.alt.artist)}</small></span></label></li>`).join("")}</ul>` : ""}
        ${ohne.length ? kopf(tr("Interpret unbekannt"), ohne.length) + `<ul class="sp-list auf-list">${ohne.map((v, i) => `<li>${bild(v)}<span><b>${esc(v.neu.title ?? v.alt.title)}</b><small>${esc(v.playlist)}</small></span><button type="button" class="btn-secondary" data-edit="${i}">${esc(tr("Eintragen"))}</button></li>`).join("")}</ul>` : ""}
        ${texte.length || cover.length ? `<div class="rs-foot auf-fuss"><button type="button" class="btn-primary" data-los></button></div>` : ""}`,
    });
    const n = letztes().length;
    if (n) {
      const p = document.createElement("div");
      p.className = "auf-zurueck";
      p.innerHTML = `<span>${esc(tr("Zuletzt {n} Titel aufgeräumt", { n }))}</span><button type="button" class="btn-secondary">${esc(tr("Rückgängig"))}</button>`;
      p.querySelector("button").addEventListener("click", () => { s.close(); zurueckdrehen(); });
      s.body.prepend(p);
    }
    const los = s.body.querySelector("[data-los]");
    const gewaehlt = () => s.body.querySelectorAll("input[type=checkbox]:checked").length;
    const zaehlen = () => { if (los && !laeuft) { const n = gewaehlt(); los.disabled = !n; los.textContent = tr("{n} Änderungen übernehmen", { n }); } };
    zaehlen();
    s.body.addEventListener("change", zaehlen);
    s.body.addEventListener("click", (e) => {
      const b = e.target.closest("[data-edit]");
      if (b) { const v = ohne[Number(b.dataset.edit)]; s.close(); window.ResonTagEditor?.open({ playlist: v.playlist, file: v.file }); return; }
      if (e.target.closest("[data-los]")) anwenden();
    });

    async function anwenden() {
      if (laeuft) return;
      if (!core()) return showToast(tr("Nur in der App verfügbar."));
      laeuft = true;
      const an = (k, liste) => [...s.body.querySelectorAll(`input[data-${k}]:checked`)].map((x) => liste[Number(x.dataset[k])]);
      const t = an("t", texte), c = an("c", cover);
      s.body.querySelectorAll("input").forEach((x) => { x.disabled = true; });
      los.disabled = true;
      const fertig = [];
      let fehler = 0, bilder = 0, i = 0;
      const stand = () => { los.textContent = tr("{i} von {n} …", { i: ++i, n: t.length + c.length }); };
      for (const v of t) {
        stand();
        try { await setzen(v, v.neu); fertig.push(v); } catch (_) { fehler++; }
      }
      for (const v of c) {
        if (!offen) break; // Fenster zu: die langsame Netzsuche abbrechen
        stand();
        try {
          if (await core().invoke("fetch_missing_cover", { playlistName: v.playlist, filename: v.file, title: v.neu.title ?? v.alt.title, artist: v.neu.artist ?? v.alt.artist })) bilder++;
        } catch (_) { fehler++; }
      }
      if (fertig.length) {
        try { localStorage.setItem(LETZTES, JSON.stringify(fertig.map(({ playlist, file, alt, neu }) => ({ playlist, file, alt, neu })))); } catch (_) {}
      }
      await refreshLibrary();
      s.close();
      const text = [
        fertig.length && tr("{n} Titel aufgeräumt", { n: fertig.length }),
        c.length && tr("{n} von {m} Covern gefunden", { n: bilder, m: c.length }),
        fehler && tr("{n} fehlgeschlagen", { n: fehler }),
      ].filter(Boolean).join(" · ");
      if (!fertig.length) return showToast(text);
      showUndoToast(text, zurueckdrehen);
    }
  }

  document.addEventListener("click", (e) => { if (e.target.closest("[data-aufraeumen]")) open(); });
  window.ResonAufraeumen = { vorschlaege, saeubern, open };
})();
