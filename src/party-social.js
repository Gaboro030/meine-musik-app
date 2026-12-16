/* ===== Party: Songwuensche und Reaktionen =====
   Gaeste (in der App, ueber party-guest.js) koennen
   - sich einen Song wuenschen: aus der Bibliothek des Gastgebers oder als
     freier Text. Der Gastgeber nimmt an (Titel landet in der Warteschlange)
     oder lehnt ab; der Gast sieht den Stand seiner Wuensche.
   - kurz reagieren (Herz, Feuer, Daumen, Funkeln). Die Reaktion steigt
     beim Gastgeber und bei allen Gaesten unten rechts auf - in der Buehne
     ueber dem Cover.
   Server: party.rs (/api/party/wish, /api/party/react, Ereignisse "wishes",
   "wish_answer", "reaction"). Der Gastgeber spricht ueber tauri-shim.js mit
   denselben Funktionen. */
(function () {
  "use strict";
  const tr = (s, v) => (window.t ? window.t(s, v) : s);
  const ico = (name) => (window.icon ? window.icon(name) : "");
  const toast = (m) => { if (typeof showToast === "function") showToast(m); };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const guest = window.ResonPartyGuest;

  const KINDS = [
    { kind: "heart", icon: "heart-fill", label: "Herz" },
    { kind: "fire", icon: "flame", label: "Feuer" },
    { kind: "up", icon: "thumbs-up", label: "Daumen hoch" },
    { kind: "wow", icon: "sparkles", label: "Wow" },
  ];
  const kindInfo = (k) => KINDS.find((x) => x.kind === k);

  /* ---------- Aufsteigende Reaktionen (Gastgeber und Gaeste) ---------- */
  const layer = document.createElement("div");
  layer.className = "reaction-layer";
  layer.setAttribute("aria-hidden", "true");
  document.body.appendChild(layer);
  let shown = 0, shownAt = 0;
  function showReaction(kind, name) {
    const info = kindInfo(kind);
    if (!info) return;
    // Die Buehne liegt in der obersten Ebene (dialog): dort hinein.
    const stage = document.getElementById("resonStage");
    const host = stage && stage.open ? stage : document.body;
    if (layer.parentNode !== host) host.appendChild(layer);
    layer.classList.toggle("in-stage", host === stage);
    // Nie mehr als ~8 gleichzeitig - bei vielen Gaesten sonst ein Schwarm.
    const now = performance.now();
    if (now - shownAt > 2600) shown = 0;
    if (shown >= 8) return;
    shown++;
    shownAt = now;
    const el = document.createElement("div");
    el.className = "reaction-bubble reaction-" + info.kind;
    el.innerHTML = ico(info.icon);
    if (name) {
      const who = document.createElement("span");
      who.className = "reaction-name";
      who.textContent = name;
      el.appendChild(who);
    }
    // Leicht versetzt, damit mehrere nicht exakt uebereinander laufen.
    el.style.setProperty("--rx", Math.round((Math.random() - 0.5) * 56) + "px");
    el.style.setProperty("--rd", Math.round((Math.random() - 0.5) * 30) + "px");
    layer.appendChild(el);
    const done = () => { el.remove(); };
    if (reduced.matches) {
      el.animate([{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: 1800 }).onfinish = done;
    } else {
      el.animate([
        { opacity: 0, transform: "translate(var(--rx), 12px) scale(0.6)" },
        { opacity: 1, transform: "translate(var(--rx), -24px) scale(1)", offset: 0.15 },
        { opacity: 1, transform: "translate(calc(var(--rx) + var(--rd)), -150px) scale(1)", offset: 0.75 },
        { opacity: 0, transform: "translate(calc(var(--rx) + var(--rd) * 1.4), -210px) scale(0.92)" },
      ], { duration: 2600, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }).onfinish = done;
    }
  }

  function reactionRow(onPick) {
    const row = document.createElement("div");
    row.className = "reaction-row";
    row.setAttribute("role", "group");
    row.setAttribute("aria-label", tr("Reagieren"));
    for (const info of KINDS) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "reaction-btn reaction-" + info.kind;
      b.innerHTML = ico(info.icon);
      b.title = tr(info.label);
      b.setAttribute("aria-label", tr(info.label));
      b.addEventListener("click", () => {
        if (!reduced.matches) b.animate([{ transform: "scale(0.86)" }, { transform: "scale(1.08)" }, { transform: "scale(1)" }], { duration: 260, easing: "ease-out" });
        onPick(info.kind);
      });
      row.appendChild(b);
    }
    return row;
  }

  /* ---------- Popover ueber einem Knopf der Party-Leiste ---------- */
  let openPop = null;
  function closePop() {
    if (!openPop) return;
    const { pop, btn } = openPop;
    openPop = null;
    btn.setAttribute("aria-expanded", "false");
    pop.classList.remove("is-open");
    setTimeout(() => { if (!pop.classList.contains("is-open")) pop.hidden = true; }, 180);
  }
  function togglePop(pop, btn, onOpen) {
    if (openPop && openPop.pop === pop) { closePop(); return; }
    closePop();
    pop.hidden = false;
    const r = btn.getBoundingClientRect();
    const w = pop.offsetWidth;
    pop.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + "px";
    pop.style.bottom = Math.round(innerHeight - r.top + 10) + "px";
    pop.style.setProperty("--origin", Math.round(r.left + r.width / 2 - parseFloat(pop.style.left)) + "px");
    requestAnimationFrame(() => pop.classList.add("is-open"));
    btn.setAttribute("aria-expanded", "true");
    openPop = { pop, btn };
    if (onOpen) onOpen();
  }
  document.addEventListener("pointerdown", (e) => {
    if (openPop && !openPop.pop.contains(e.target) && !openPop.btn.contains(e.target)) closePop();
  }, true);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && openPop) {
      const btn = openPop.btn;
      closePop();
      btn.focus();
    }
  });
  window.addEventListener("resize", closePop);

  /* ---------- Gast ---------- */
  const reactBtn = document.getElementById("pgReact");
  const wishBtn = document.getElementById("pgWish");
  if (guest && reactBtn && wishBtn) {
    // Reagieren
    const reactPop = document.createElement("div");
    reactPop.className = "pg-pop pg-pop-react";
    reactPop.hidden = true;
    let lastSend = 0;
    reactPop.appendChild(reactionRow(async (kind) => {
      const now = performance.now();
      if (now - lastSend < 650) return; // der Server laesst ohnehin nicht schneller
      lastSend = now;
      try { await guest.send("/api/party/react", { kind }); }
      catch (err) { if (err.message !== "Zu schnell.") toast(tr(err.message)); }
    }));
    document.body.appendChild(reactPop);
    reactBtn.addEventListener("click", () => togglePop(reactPop, reactBtn));

    // Wuenschen
    const wishPop = document.createElement("div");
    wishPop.className = "pg-pop pg-pop-wish";
    wishPop.hidden = true;
    wishPop.setAttribute("role", "dialog");
    wishPop.setAttribute("aria-label", tr("Song wünschen"));
    wishPop.innerHTML =
      '<div class="pg-wish-head"></div>' +
      '<label class="pg-wish-search"><span class="pg-wish-ic"></span><input type="text" maxlength="120" autocomplete="off" spellcheck="false"></label>' +
      '<ul class="pg-wish-results" role="listbox"></ul>' +
      '<div class="pg-wish-mine" hidden><div class="pg-wish-sub"></div><ul class="pg-wish-mine-list"></ul></div>';
    document.body.appendChild(wishPop);
    const head = wishPop.querySelector(".pg-wish-head");
    const input = wishPop.querySelector("input");
    const results = wishPop.querySelector(".pg-wish-results");
    const mineBox = wishPop.querySelector(".pg-wish-mine");
    const mineList = wishPop.querySelector(".pg-wish-mine-list");
    wishPop.querySelector(".pg-wish-ic").innerHTML = ico("search");
    wishPop.querySelector(".pg-wish-sub").textContent = tr("Deine Wünsche");
    input.placeholder = tr("Song suchen oder frei wünschen …");
    input.setAttribute("aria-label", tr("Song wünschen"));

    let tracks = null;      // Bibliothek des Gastgebers [{title, artist, playlist, file}]
    let tracksFor = "";     // fuer welchen Gastgeber geladen
    const mine = new Map(); // id -> {title, state: "wait"|"yes"|"no"}
    const norm = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

    async function loadTracks() {
      if (tracks && tracksFor === guest.host) return;
      tracksFor = guest.host;
      tracks = [];
      try {
        const data = await guest.get("/api/library");
        for (const pl of data.playlists || []) {
          for (const t of pl.tracks || []) tracks.push({ title: t.title || t.file, artist: t.artist || "", playlist: pl.name, file: t.file });
        }
      } catch (_) {
        tracks = [];
        tracksFor = ""; // naechstes Oeffnen versucht es erneut
      }
      renderResults();
    }

    function item(title, sub, onClick, extraClass) {
      const li = document.createElement("li");
      const b = document.createElement("button");
      b.type = "button";
      b.className = "pg-wish-item" + (extraClass ? " " + extraClass : "");
      const ic = document.createElement("span");
      ic.className = "pg-wish-item-ic";
      ic.innerHTML = ico(extraClass ? "music-plus" : "music");
      const txt = document.createElement("span");
      txt.className = "pg-wish-item-text";
      const tt = document.createElement("b");
      tt.textContent = title;
      txt.appendChild(tt);
      if (sub) {
        const ss = document.createElement("span");
        ss.textContent = sub;
        txt.appendChild(ss);
      }
      b.append(ic, txt);
      b.addEventListener("click", onClick);
      li.appendChild(b);
      return li;
    }

    function renderResults() {
      head.textContent = tr("Wunsch an {name}", { name: guest.host || tr("Gastgeber") });
      const q = input.value.trim();
      results.replaceChildren();
      const words = norm(q).split(/\s+/).filter(Boolean);
      if (!words.length) {
        const hint = document.createElement("li");
        hint.className = "pg-wish-hint";
        hint.textContent = tracks === null || (tracks && !tracks.length && tracksFor)
          ? tr("Lade die Bibliothek …")
          : tr("Tippe einen Titel oder Interpreten.");
        if (tracks && tracks.length) hint.textContent = tr("{n} Songs in der Bibliothek", { n: tracks.length });
        results.appendChild(hint);
        return;
      }
      const hits = (tracks || []).filter((t) => {
        const hay = norm(t.title + " " + t.artist);
        return words.every((w) => hay.includes(w));
      }).slice(0, 6);
      for (const t of hits) {
        results.appendChild(item(t.title, t.artist, () => sendWish({ playlist: t.playlist, file: t.file }, t.title)));
      }
      // Nicht dabei? Dann als freier Wunsch - der Gastgeber kann ihn suchen.
      results.appendChild(item(tr("„{q}“ wünschen", { q }), hits.length ? tr("Nicht dabei? Frei wünschen") : tr("Nicht in der Bibliothek – der Gastgeber sucht ihn"),
        () => sendWish({ text: q }, q), "is-free"));
    }

    async function sendWish(body, title) {
      try {
        const data = await guest.send("/api/party/wish", body);
        mine.set(data.wish.id, { title, state: "wait" });
        renderMine();
        input.value = "";
        renderResults();
        toast(tr("Wunsch gesendet: {title}", { title }));
      } catch (err) {
        toast(tr(err.message));
      }
    }

    function renderMine() {
      mineBox.hidden = mine.size === 0;
      mineList.replaceChildren();
      for (const [, w] of [...mine].reverse().slice(0, 5)) {
        const li = document.createElement("li");
        li.className = "pg-wish-state is-" + w.state;
        const t = document.createElement("span");
        t.textContent = w.title;
        const s = document.createElement("em");
        s.textContent = w.state === "yes" ? tr("Angenommen") : w.state === "no" ? tr("Abgelehnt") : tr("Wartet");
        li.append(t, s);
        mineList.appendChild(li);
      }
    }

    input.addEventListener("input", renderResults);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        const first = results.querySelector(".pg-wish-item");
        if (first) first.click();
      }
    });
    wishBtn.addEventListener("click", () => togglePop(wishPop, wishBtn, () => {
      renderResults();
      renderMine();
      loadTracks();
      setTimeout(() => input.focus(), 30);
    }));

    guest.on("wish_answer", (a) => {
      if (a.guest_id !== guest.id) return;
      const w = mine.get(a.id) || { title: a.title };
      w.state = a.accepted ? "yes" : "no";
      mine.set(a.id, w);
      renderMine();
      toast(a.accepted ? tr("{name} spielt deinen Wunsch: {title}", { name: guest.host, title: a.title })
        : tr("{name} hat „{title}“ abgelehnt", { name: guest.host, title: a.title }));
    });
    guest.on("reaction", (r) => showReaction(r.kind, r.name));
    // Neue Party: alte Wuensche vergessen.
    const bar = document.getElementById("partyGuestBar");
    if (bar) new MutationObserver(() => {
      if (bar.classList.contains("hidden")) { mine.clear(); tracks = null; closePop(); }
    }).observe(bar, { attributes: true, attributeFilter: ["class"] });
  }

  /* ---------- Gastgeber ---------- */
  const wishBox = document.getElementById("partyWishes");
  const wishList = document.getElementById("partyWishList");
  const wishCount = document.getElementById("partyWishCount");
  const hostReact = document.getElementById("partyReactRow");
  let lastWishIds = new Set();

  function renderWishes(list) {
    if (!wishBox) return;
    wishBox.classList.toggle("hidden", !list.length);
    wishCount.textContent = list.length ? String(list.length) : "";
    // Neuer Wunsch und der Gastgeber ist woanders: kurz Bescheid sagen.
    const fresh = list.filter((w) => !lastWishIds.has(w.id));
    lastWishIds = new Set(list.map((w) => w.id));
    if (fresh.length === 1 && document.getElementById("friendsView")?.classList.contains("hidden")) {
      toast(tr("{name} wünscht sich „{title}“", { name: fresh[0].name, title: fresh[0].title }));
    }
    wishList.replaceChildren();
    for (const w of list) {
      const li = document.createElement("li");
      li.className = "party-wish" + (w.text ? " is-free" : "");
      const art = document.createElement("span");
      art.className = "party-wish-art";
      if (w.cover) {
        const img = document.createElement("img");
        img.src = w.cover;
        img.alt = "";
        art.appendChild(img);
      } else art.innerHTML = ico(w.text ? "search" : "music");
      const txt = document.createElement("span");
      txt.className = "party-wish-text";
      const title = document.createElement("b");
      title.textContent = w.title;
      const sub = document.createElement("span");
      sub.textContent = w.text ? tr("Freier Wunsch von {name}", { name: w.name })
        : tr("{artist} · von {name}", { artist: w.artist || tr("Unbekannt"), name: w.name });
      txt.append(title, sub);
      const yes = document.createElement("button");
      yes.type = "button";
      yes.className = "party-wish-btn is-yes";
      yes.innerHTML = ico(w.text ? "search" : "check");
      yes.title = w.text ? tr("Annehmen und suchen") : tr("In die Warteschlange");
      yes.setAttribute("aria-label", yes.title);
      const no = document.createElement("button");
      no.type = "button";
      no.className = "party-wish-btn is-no";
      no.innerHTML = ico("x");
      no.title = tr("Ablehnen");
      no.setAttribute("aria-label", no.title);
      yes.addEventListener("click", () => answer(w, true, li));
      no.addEventListener("click", () => answer(w, false, li));
      li.append(art, txt, yes, no);
      wishList.appendChild(li);
    }
  }

  async function answer(w, accept, li) {
    li.classList.add("is-leaving");
    try {
      const res = await fetch("/api/party/wish/answer", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: w.id, accept }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.error) throw new Error(data.error || String(res.status));
      if (accept && w.text) openSearch(w.title);
      else if (accept && data.answer && data.answer.error) toast(tr(data.answer.error));
      else if (accept) toast(tr("„{title}“ ist in der Warteschlange", { title: w.title }));
    } catch (err) {
      li.classList.remove("is-leaving");
      toast(tr(err.message));
    }
  }

  // Freier Wunsch: in "Musik hinzufuegen" mit dem Text suchen.
  function openSearch(text) {
    if (typeof showView === "function") showView("downloader");
    const tab = document.querySelector('.add-tab[data-src="search"]');
    if (tab) tab.click();
    const field = document.querySelector('[data-src-panel="search"] input[type="text"], [data-src-panel="search"] input[type="search"]');
    if (field) {
      field.value = text;
      field.dispatchEvent(new Event("input", { bubbles: true }));
      const form = field.closest("form");
      if (form) form.requestSubmit ? form.requestSubmit() : form.submit();
    }
  }

  if (hostReact) {
    hostReact.appendChild(reactionRow((kind) => {
      fetch("/api/party/react", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind }),
      }).catch(() => {});
    }));
  }

  // Der Gastgeber hoert auf seinen eigenen Bus (tauri-shim.js: Tauri-Ereignisse).
  if (wishBox && "EventSource" in window) {
    const bus = new EventSource("/api/events");
    bus.addEventListener("wishes", (e) => {
      try { renderWishes(JSON.parse(e.data).wishes || []); } catch (_) {}
    });
    bus.addEventListener("reaction", (e) => {
      try {
        const r = JSON.parse(e.data);
        // Als Gast kommen Reaktionen ueber den Strom des Gastgebers.
        if (!(guest && guest.active)) showReaction(r.kind, r.name === "Gastgeber" ? tr("Du") : r.name);
      } catch (_) {}
    });
    fetch("/api/party/wish").then((r) => r.json()).then((d) => renderWishes(d.wishes || [])).catch(() => {});
  }

  window.ResonReactions = { show: showReaction };
})();
