/* ===== Gemeinsame Playlists mit Freunden =====
   Laeuft ueber das vorhandene Freunde-Postfach (friends.js: ntfy.sh,
   Ende-zu-Ende verschluesselt). Es werden nur Titel/Interpret geteilt, nie
   Dateien.

   Aufbau: Wer die Playlist anlegt, ist Gastgeber. Mitglieder schicken
   Aenderungen an ihn, er fuehrt sie zusammen und verteilt den neuen Stand an
   alle. So muessen sich die Mitglieder untereinander nicht kennen - jeder
   ist nur mit dem Gastgeber befreundet.

   Fehlt ein Song bei dir, sucht Reson ihn online und laedt ihn in deine
   gleichnamige Playlist (abschaltbar). Nachrichten:
   shared-invite {doc}  shared-join {id}  shared-add {id, item}
   shared-remove {id, itemId}  shared-sync {doc}  shared-leave {id} */
(function () {
  "use strict";
  const tr = (s, v) => (window.t ? window.t(s, v) : s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const KEY = "sharedPlaylists";
  const AUTO_KEY = "sharedAutoDownload";
  const toast = (m) => { if (typeof showToast === "function") showToast(m); };
  const F = () => window.ResonFriends;
  const core = () => window.__TAURI__ && window.__TAURI__.core;
  let docs = (() => { try { return JSON.parse(localStorage.getItem(KEY) || "[]") || []; } catch (_) { return []; } })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(docs)); } catch (_) {} };
  const autoDl = () => localStorage.getItem(AUTO_KEY) !== "0";
  const norm = (s) => String(s || "").toLowerCase().replace(/\(.*?\)|\[.*?\]/g, "").replace(/[^a-z0-9äöüß]+/g, " ").trim();
  const sameSong = (a, b) => norm(a.title) === norm(b.title) && (!a.artist || !b.artist || norm(a.artist).split(" ")[0] === norm(b.artist).split(" ")[0]);
  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  const isOwner = (d) => d.owner && F() && d.owner.topic === F().me().topic;
  const friendByTopic = (topic) => (F() ? F().list().find((f) => f.topic === topic) : null);

  /* ---------- Zusammenfuehren (nur beim Gastgeber) ---------- */
  function broadcast(doc) {
    if (!F()) return;
    const clean = Object.assign({}, doc, { members: (doc.members || []).map((m) => ({ name: m.name, topic: m.topic })) });
    (doc.members || []).forEach((m) => {
      const f = friendByTopic(m.topic);
      if (f) F().send(f, { type: "shared-sync", doc: clean }).catch(() => {});
    });
  }
  function upsert(doc) {
    const i = docs.findIndex((d) => d.id === doc.id);
    if (i >= 0) docs[i] = doc; else docs.push(doc);
    save();
    render();
    reconcile(doc);
  }

  function receive(msg, sender) {
    const me = F() && F().me();
    if (msg.type === "shared-invite" && msg.doc) {
      if (docs.some((d) => d.id === msg.doc.id)) return;
      const accept = () => {
        const doc = Object.assign({}, msg.doc, { members: [] });
        upsert(doc);
        F().send(sender, { type: "shared-join", id: doc.id }).catch(() => {});
        toast(tr("„{name}“ ist jetzt in deinen gemeinsamen Playlists.", { name: doc.name }));
      };
      showInvite(sender.name, msg.doc.name, accept);
    } else if (msg.type === "shared-join") {
      const doc = docs.find((d) => d.id === msg.id);
      if (!doc || !isOwner(doc)) return;
      doc.members = (doc.members || []).filter((m) => m.topic !== sender.topic).concat({ name: sender.name, topic: sender.topic });
      doc.rev = (doc.rev || 0) + 1;
      upsert(doc);
      broadcast(doc);
      toast(tr("{name} macht bei „{pl}“ mit.", { name: sender.name, pl: doc.name }));
    } else if (msg.type === "shared-leave") {
      const doc = docs.find((d) => d.id === msg.id);
      if (!doc || !isOwner(doc)) return;
      doc.members = (doc.members || []).filter((m) => m.topic !== sender.topic);
      doc.rev++;
      upsert(doc);
    } else if (msg.type === "shared-add" && msg.item) {
      const doc = docs.find((d) => d.id === msg.id);
      if (!doc || !isOwner(doc) || !(doc.members || []).some((m) => m.topic === sender.topic)) return;
      const it = { id: String(msg.item.id || uid()).slice(0, 40), title: String(msg.item.title || "").slice(0, 200), artist: String(msg.item.artist || "").slice(0, 200), by: sender.name, ts: Date.now() };
      if (!it.title || doc.items.some((x) => !x.removed && sameSong(x, it))) return;
      doc.items.push(it);
      doc.rev++;
      upsert(doc);
      broadcast(doc);
    } else if (msg.type === "shared-remove") {
      const doc = docs.find((d) => d.id === msg.id);
      if (!doc || !isOwner(doc)) return;
      const it = doc.items.find((x) => x.id === msg.itemId);
      if (it) { it.removed = true; doc.rev++; upsert(doc); broadcast(doc); }
    } else if (msg.type === "shared-sync" && msg.doc) {
      const cur = docs.find((d) => d.id === msg.doc.id);
      // Nur vom Gastgeber, und nur neuer als unser Stand
      if (!msg.doc.owner || msg.doc.owner.topic !== sender.topic) return;
      if (cur && (cur.rev || 0) >= (msg.doc.rev || 0)) return;
      if (!cur && me && !(msg.doc.members || []).some((m) => m.topic === me.topic)) return;
      upsert(Object.assign({}, msg.doc));
    }
  }

  function showInvite(from, name, accept) {
    const s = window.ResonSheet({
      title: tr("Gemeinsame Playlist"),
      html: `<p class="rs-desc">${esc(tr("{name} lädt dich zur gemeinsamen Playlist „{pl}“ ein. Ihr könnt beide Songs hinzufügen; was dir fehlt, lädt Reson automatisch.", { name: from, pl: name }))}</p>
        <div class="rs-foot" style="border:0;padding:0"><button type="button" class="btn-secondary" data-no>${esc(tr("Später"))}</button><button type="button" class="btn-primary" data-yes>${esc(tr("Mitmachen"))}</button></div>`,
    });
    s.body.querySelector("[data-yes]").addEventListener("click", () => { accept(); s.close(); });
    s.body.querySelector("[data-no]").addEventListener("click", s.close);
  }

  /* ---------- Fehlende Songs laden ---------- */
  const queue = [];
  let busy = false;
  const status = {}; // itemId -> "loading" | "failed"
  function localPlaylist(doc) {
    return (library || []).find((p) => p.name === doc.name);
  }
  function hasLocally(doc, it) {
    const pl = localPlaylist(doc);
    if (pl && pl.tracks.some((t) => sameSong({ title: t.title, artist: t.artist }, it))) return true;
    return false;
  }
  function reconcile(doc) {
    if (!autoDl() || !core()) return;
    doc.items.filter((it) => !it.removed && !hasLocally(doc, it) && !status[it.id]).forEach((it) => {
      status[it.id] = "loading";
      queue.push([doc, it]);
    });
    pump();
  }
  async function pump() {
    if (busy || !queue.length) return;
    busy = true;
    const [doc, it] = queue.shift();
    try {
      const results = await core().invoke("search_online", { query: `${it.artist} ${it.title}`.trim() });
      const hit = (results || [])[0];
      if (!hit) throw new Error("kein Treffer");
      let preset = { format: "mp3", bitrate: "320", quality: "best" };
      try { const p = JSON.parse(localStorage.getItem("downloadQualityPreset") || "null"); if (p && p.format !== "mp4") preset = p; } catch (_) {}
      await core().invoke("download_track", {
        videoId: hit.video_id, playlistName: doc.name, title: hit.artist ? `${hit.artist} - ${hit.title}` : hit.title,
        uploader: hit.artist || it.artist || null, format: preset.format, bitrate: preset.bitrate, quality: preset.quality,
      });
      delete status[it.id];
      if (typeof refreshLibrary === "function") await refreshLibrary();
    } catch (_) {
      status[it.id] = "failed";
    } finally {
      busy = false;
      render();
      if (queue.length) setTimeout(pump, 400);
    }
  }
  document.addEventListener("reson-library-changed", () => docs.forEach((d) => reconcile(d)));

  /* ---------- Aktionen ---------- */
  function create(plName, friendTopics) {
    if (!F()) return toast(tr("Freunde sind nicht verfügbar."));
    const pl = (library || []).find((p) => p.name === plName);
    const me = F().me();
    const doc = {
      id: uid(), name: plName, owner: me, rev: 1, members: [],
      items: (pl ? pl.tracks : []).slice(0, 500).map((t) => ({ id: uid(), title: t.title, artist: t.artist || "", by: me.name, ts: Date.now() })),
    };
    upsert(doc);
    friendTopics.forEach((topic) => {
      const f = friendByTopic(topic);
      if (f) F().send(f, { type: "shared-invite", doc }).catch(() => {});
    });
    toast(tr("Einladung verschickt."));
  }
  function addItem(doc, track) {
    const item = { id: uid(), title: track.title, artist: track.artist || "" };
    if (doc.items.some((x) => !x.removed && sameSong(x, item))) return toast(tr("Ist schon drin."));
    if (isOwner(doc)) {
      doc.items.push(Object.assign(item, { by: F().me().name, ts: Date.now() }));
      doc.rev++;
      upsert(doc);
      broadcast(doc);
    } else {
      const owner = friendByTopic(doc.owner.topic);
      if (!owner) return toast(tr("Der Gastgeber ist nicht in deiner Freundesliste."));
      F().send(owner, { type: "shared-add", id: doc.id, item }).then(() => toast(tr("Hinzugefügt – kommt gleich bei allen an."))).catch((e) => toast(String(e.message || e)));
    }
  }
  function removeItem(doc, it) {
    if (isOwner(doc)) { it.removed = true; doc.rev++; upsert(doc); broadcast(doc); }
    else {
      const owner = friendByTopic(doc.owner.topic);
      if (owner) F().send(owner, { type: "shared-remove", id: doc.id, itemId: it.id }).catch(() => {});
    }
  }
  function leave(doc) {
    if (!isOwner(doc)) {
      const owner = friendByTopic(doc.owner.topic);
      if (owner) F().send(owner, { type: "shared-leave", id: doc.id }).catch(() => {});
    }
    docs = docs.filter((d) => d.id !== doc.id);
    save();
    render();
  }

  /* ---------- Oberflaeche ---------- */
  let current = null;
  function render() { if (current) current(); }

  function open() {
    const s = window.ResonSheet({ title: tr("Gemeinsame Playlists"), html: "", wide: true, onClose: () => { current = null; } });
    let view = { kind: "list" };
    const draw = () => {
      const friends = F() ? F().list() : [];
      if (view.kind === "list") {
        s.body.innerHTML = `
          <p class="rs-desc">${esc(tr("Mit Freunden zusammen eine Playlist füllen. Fehlt dir ein Song, lädt Reson ihn automatisch."))}</p>
          ${docs.length ? `<div class="sh-list">${docs.map((d) => {
            const items = d.items.filter((x) => !x.removed);
            const missing = items.filter((x) => !hasLocally(d, x)).length;
            return `<button type="button" class="sh-doc" data-doc="${esc(d.id)}"><span class="fy-ic" data-icon="users"></span><span><b>${esc(d.name)}</b><small>${esc(tr("{n} Songs · {m} Mitglieder", { n: items.length, m: (d.members || []).length + 1 }))}${missing ? ` · ${esc(tr("{x} fehlen", { x: missing }))}` : ""}</small></span></button>`;
          }).join("")}</div>` : `<p class="rs-desc">${esc(tr("Noch keine gemeinsamen Playlists."))}</p>`}
          <label class="sp-check"><input type="checkbox" data-auto${autoDl() ? " checked" : ""}> ${esc(tr("Fehlende Songs automatisch laden"))}</label>
          <button type="button" class="btn-primary rs-wide-btn" data-new data-icon="plus"><span>${esc(tr("Neue gemeinsame Playlist"))}</span></button>`;
      } else if (view.kind === "new") {
        s.body.innerHTML = friends.length ? `
          <label class="sp-row"><span>${esc(tr("Playlist"))}</span><select class="te-select" data-pl>${(library || []).map((p) => `<option>${esc(p.name)}</option>`).join("")}</select></label>
          <p class="rs-desc">${esc(tr("Wen einladen?"))}</p>
          <div class="sh-friends">${friends.map((f) => `<label class="sp-check"><input type="checkbox" value="${esc(f.topic)}"> ${esc(f.name)}</label>`).join("")}</div>
          <div class="rs-foot" style="padding:12px 0 0"><button type="button" class="btn-secondary" data-back>${esc(tr("Zurück"))}</button><button type="button" class="btn-primary" data-create>${esc(tr("Teilen"))}</button></div>`
          : `<p class="rs-desc">${esc(tr("Du hast noch keine Freunde in Reson. Füge sie unter „Freunde“ mit ihrem Code hinzu."))}</p><button type="button" class="btn-secondary" data-back>${esc(tr("Zurück"))}</button>`;
      } else if (view.kind === "doc") {
        const d = docs.find((x) => x.id === view.id);
        if (!d) { view = { kind: "list" }; return draw(); }
        const items = d.items.filter((x) => !x.removed);
        s.body.innerHTML = `
          <div class="sp-actions"><button type="button" class="btn-secondary" data-back data-icon="chevron-left"><span>${esc(tr("Zurück"))}</span></button>
            <button type="button" class="btn-primary" data-add data-icon="plus"><span>${esc(tr("Song hinzufügen"))}</span></button>
            <button type="button" class="btn-secondary" data-leave>${esc(isOwner(d) ? tr("Löschen") : tr("Verlassen"))}</button></div>
          <p class="rs-desc">${esc(tr("Gastgeber: {o} · Mitglieder: {m}", { o: d.owner.name, m: [d.owner.name].concat((d.members || []).map((m) => m.name)).join(", ") }))}</p>
          <ol class="sp-list">${items.map((it) => {
            const st = hasLocally(d, it) ? "✓" : status[it.id] === "loading" ? "⬇" : status[it.id] === "failed" ? "!" : "○";
            return `<li><span class="sh-state" title="${esc(st === "✓" ? tr("Bei dir vorhanden") : st === "⬇" ? tr("Wird geladen") : st === "!" ? tr("Nicht gefunden") : tr("Fehlt"))}">${st}</span><span><b>${esc(it.title)}</b><small>${esc(it.artist)} · ${esc(tr("von {n}", { n: it.by || "?" }))}</small></span><button type="button" class="rs-close" data-rm="${esc(it.id)}" data-icon="x" aria-label="${esc(tr("Entfernen"))}"></button></li>`;
          }).join("")}</ol>`;
      } else if (view.kind === "pick") {
        const d = docs.find((x) => x.id === view.id);
        const q = (view.q || "").toLowerCase();
        const all = [];
        (library || []).forEach((p) => p.tracks.forEach((t) => all.push(t)));
        const hits = all.filter((t) => !q || `${t.title} ${t.artist}`.toLowerCase().includes(q)).slice(0, 80);
        s.body.innerHTML = `<input type="search" class="te-text sh-search" placeholder="${esc(tr("In deiner Bibliothek suchen"))}" value="${esc(view.q || "")}" enterkeyhint="search">
          <ol class="sp-list">${hits.map((t, i) => `<li data-pick="${i}"><img src="${esc(t.cover || "")}" alt="" loading="lazy"><span><b>${esc(t.title)}</b><small>${esc(t.artist || "")}</small></span></li>`).join("")}</ol>
          <button type="button" class="btn-secondary" data-back>${esc(tr("Fertig"))}</button>`;
        view.hits = hits;
        view.doc = d;
        const inp = s.body.querySelector(".sh-search");
        inp.addEventListener("input", () => { view.q = inp.value; const pos = inp.selectionStart; draw(); const n = s.body.querySelector(".sh-search"); n.focus(); n.setSelectionRange(pos, pos); });
      }
      if (window.hydrateIcons) window.hydrateIcons(s.body);
    };
    s.body.addEventListener("click", (e) => {
      const b = e.target.closest("button, li[data-pick], input[type=checkbox][data-auto]");
      if (!b) return;
      if (b.dataset.doc) { view = { kind: "doc", id: b.dataset.doc }; return draw(); }
      if (b.hasAttribute("data-new")) { view = { kind: "new" }; return draw(); }
      if (b.hasAttribute("data-back")) { view = view.kind === "pick" ? { kind: "doc", id: view.id } : { kind: "list" }; return draw(); }
      if (b.hasAttribute("data-auto")) { localStorage.setItem(AUTO_KEY, b.checked ? "1" : "0"); if (b.checked) docs.forEach(reconcile); return; }
      if (b.hasAttribute("data-create")) {
        const pl = s.body.querySelector("[data-pl]").value;
        const topics = [...s.body.querySelectorAll(".sh-friends input:checked")].map((x) => x.value);
        if (!topics.length) return toast(tr("Wähle mindestens einen Freund."));
        create(pl, topics);
        view = { kind: "list" };
        return draw();
      }
      if (b.hasAttribute("data-add")) { view = { kind: "pick", id: view.id, q: "" }; return draw(); }
      if (b.dataset.pick != null && view.hits) { addItem(view.doc, view.hits[Number(b.dataset.pick)]); b.classList.add("sh-picked"); return; }
      if (b.dataset.rm) { const d = docs.find((x) => x.id === view.id); const it = d && d.items.find((x) => x.id === b.dataset.rm); if (it) removeItem(d, it); return draw(); }
      if (b.hasAttribute("data-leave")) { const d = docs.find((x) => x.id === view.id); if (d) leave(d); view = { kind: "list" }; return draw(); }
    });
    current = draw;
    draw();
  }

  window.ResonShared = { open, receive, get docs() { return docs.slice(); } };
  setTimeout(() => docs.forEach(reconcile), 8000);
})();
