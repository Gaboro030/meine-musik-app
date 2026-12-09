/* ===== Geräte-Sync =====
   Playlists von Gerät zu Gerät schieben (PC<->Handy, beide Richtungen) -
   nicht zu verwechseln mit dem Party-Modus, der Wiedergabe spiegelt statt
   Dateien zu bewegen. Die Übertragung reitet auf dem HTTP-Server, den der
   Party-Modus ohnehin dauerhaft laufen lässt (POST /sync/receive), eine
   Datei pro Anfrage. App-eigene Ergänzung ohne Vorbild im alten
   Flask-Frontend, deshalb eine eigene Datei statt player.js.

   Zwei Wege zum Gegenüber (Details siehe sync.rs):
   - Gleiches WLAN: UDP-Broadcast, die Geräte finden sich von allein.
   - Sonst: das EMPFANGENDE Gerät erzeugt einen Code (QR zum Scannen plus
     Text zum Tippen, weil ein Freund am eigenen PC nicht scannen kann).
     Wer den Code einlöst, hat das Gerät danach in derselben Liste stehen
     wie einen WLAN-Nachbarn - ab da ist der Ablauf identisch. */
(function () {
  "use strict";
  const { invoke } = window.__TAURI__.core;
  const { listen } = window.__TAURI__.event;

  const toggleBtn = document.getElementById("syncToggleBtn");
  const popover = document.getElementById("syncPopover");
  const statusText = document.getElementById("syncStatusText");
  const modeBtn = document.getElementById("syncModeBtn");
  const peerListEl = document.getElementById("syncPeerList");

  const modal = document.getElementById("syncModal");
  const modalClose = document.getElementById("syncModalClose");
  const modalCancel = document.getElementById("syncModalCancel");
  const targetNameEl = document.getElementById("syncModalTitle");
  const selectAll = document.getElementById("syncSelectAll");
  const playlistListEl = document.getElementById("syncPlaylistList");
  const progressWrap = document.getElementById("syncProgressWrap");
  const progressBar = document.getElementById("syncProgressBar");
  const progressLabel = document.getElementById("syncProgressLabel");
  const sendBtn = document.getElementById("syncSendBtn");

  if (!toggleBtn || !modal) return;

  let syncOn = false;
  let currentPeer = null;
  let pollTimer = null;

  function showToast(message) {
    let toast = document.getElementById("syncToast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "syncToast";
      toast.className = "player-toast";
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.remove("show");
    void toast.offsetWidth;
    toast.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toast.classList.remove("show"), 2200);
  }

  function deviceIcon(p) {
    if (p.paired) return "link";
    return /android|handy|phone|pixel|samsung|xiaomi/i.test(p.name) ? "phone" : "monitor";
  }

  function renderPeers(peers) {
    peerListEl.textContent = "";
    // Gekoppelte Geräte bleiben sichtbar, auch wenn der Sync-Modus (die
    // WLAN-Suche) aus ist - die hat der Nutzer bewusst per Code verbunden.
    const visible = syncOn ? peers : peers.filter((p) => p.paired);
    if (!visible.length) {
      const empty = document.createElement("div");
      empty.className = "sync-empty";
      const title = document.createElement("p");
      title.className = "friends-empty-title";
      const desc = document.createElement("p");
      desc.className = "friends-card-desc";
      if (syncOn) {
        title.textContent = t("Suche Geräte …");
        desc.textContent = t("Öffne Reson auf dem anderen Gerät und starte dort ebenfalls den Sync-Modus. Beide müssen im selben WLAN sein.");
        empty.classList.add("is-searching");
      } else {
        title.textContent = t("Sync-Modus ist aus");
        desc.textContent = t("Starte den Sync-Modus oben, dann tauchen Geräte im selben WLAN hier auf.");
      }
      empty.append(title, desc);
      peerListEl.appendChild(empty);
      return;
    }
    for (const p of visible) {
      const row = document.createElement("div");
      row.className = "friend-row sync-device";
      const ic = document.createElement("span");
      ic.className = "sync-device-icon";
      ic.innerHTML = icon(deviceIcon(p));
      const info = document.createElement("div");
      info.className = "friend-info";
      const name = document.createElement("div");
      name.className = "friend-name";
      name.textContent = p.name;
      const meta = document.createElement("div");
      meta.className = "friend-meta";
      meta.textContent = p.paired ? t("Per Code verbunden") : t("Im selben WLAN");
      info.append(name, meta);
      const send = document.createElement("button");
      send.type = "button";
      send.className = "btn-primary friend-action";
      send.innerHTML = icon("send");
      send.append(document.createTextNode(" " + t("Playlists senden")));
      send.addEventListener("click", () => openSendModal(p));
      row.append(ic, info, send);
      if (p.paired) {
        const off = document.createElement("button");
        off.type = "button";
        off.className = "icon-btn friend-remove";
        off.innerHTML = icon("x");
        off.title = t("Verbindung trennen");
        off.setAttribute("aria-label", t("Verbindung trennen"));
        off.addEventListener("click", async (e) => {
          e.stopPropagation();
          try {
            await invoke("sync_unpair", { peerId: p.id });
          } catch (_) {}
          refreshPeers();
        });
        row.appendChild(off);
      }
      peerListEl.appendChild(row);
    }
  }

  /* --- Protokoll "Zuletzt" ------------------------------------------- */
  const LOG_KEY = "syncLog";
  const logEl = document.getElementById("syncLog");
  function addLog(text) {
    let log = [];
    try { log = JSON.parse(localStorage.getItem(LOG_KEY) || "[]"); } catch (_) {}
    log.unshift({ text, ts: Date.now() });
    log = log.slice(0, 8);
    try { localStorage.setItem(LOG_KEY, JSON.stringify(log)); } catch (_) {}
    renderLog();
  }
  function renderLog() {
    if (!logEl) return;
    let log = [];
    try { log = JSON.parse(localStorage.getItem(LOG_KEY) || "[]"); } catch (_) {}
    if (!log.length) return;
    logEl.textContent = "";
    log.forEach((e) => {
      const row = document.createElement("div");
      row.className = "sync-log-row";
      const txt = document.createElement("span");
      txt.textContent = e.text;
      const when = document.createElement("time");
      when.className = "friend-when";
      when.textContent = new Date(e.ts).toLocaleString([], { dateStyle: "short", timeStyle: "short" });
      row.append(txt, when);
      logEl.appendChild(row);
    });
  }
  renderLog();

  async function refreshPeers() {
    try {
      renderPeers(await invoke("sync_list_peers"));
    } catch (_) {}
  }

  async function toggleSync() {
    syncOn = !syncOn;
    if (syncOn) {
      modeBtn.textContent = t("Sync-Modus beenden");
      modeBtn.classList.add("active");
      popover.classList.add("is-on");
      statusText.textContent = t("Sichtbar für andere Geräte im WLAN - Liste aktualisiert sich automatisch.");
      try {
        await invoke("sync_start");
      } catch (_) {}
      refreshPeers();
      // sync.rs meldet neue/verschwundene Geraete selbst ("sync-peers-
      // changed"). Die Abfrage ist nur das Sicherheitsnetz - selten und
      // nicht, solange das Fenster versteckt ist.
      pollTimer = setInterval(() => { if (!document.hidden) refreshPeers(); }, 15000);
    } else {
      modeBtn.textContent = t("Sync-Modus starten");
      modeBtn.classList.remove("active");
      popover.classList.remove("is-on");
      statusText.textContent = t("Findet andere Geräte im selben WLAN, auf denen der Sync-Modus offen ist.");
      try {
        await invoke("sync_stop");
      } catch (_) {}
      clearInterval(pollTimer);
      pollTimer = null;
      // Nicht einfach leeren: gekoppelte Geräte bleiben stehen.
      refreshPeers();
    }
  }

  modeBtn.addEventListener("click", toggleSync);

  // Settings -> "Handy-Sync beim Start aktivieren" (player.js persists the
  // toggle, sync.js just reads it once here) - skips having to open the
  // popover and press "Sync-Modus starten" manually every launch.
  if (localStorage.getItem("syncAutoStart") === "1") toggleSync();
  // Sync ist jetzt eine eigene Seite (index.html #devicesView).
  toggleBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (typeof showView === "function") showView("devices");
  });

  // "Beim Start sichtbar" auf der Seite spiegelt den Schalter in den
  // Einstellungen (dort speichert player.js) - eine Wahrheit, zwei Orte.
  const autoMirror = document.getElementById("syncAutoStartMirror");
  const autoReal = document.getElementById("syncAutoStartToggleSwitch");
  if (autoMirror && autoReal) {
    const syncMirror = () => {
      const on = autoReal.classList.contains("active") || autoReal.getAttribute("aria-checked") === "true";
      autoMirror.classList.toggle("active", on);
      autoMirror.setAttribute("aria-checked", String(on));
    };
    syncMirror();
    new MutationObserver(syncMirror).observe(autoReal, { attributes: true, attributeFilter: ["class", "aria-checked"] });
    autoMirror.addEventListener("click", () => autoReal.click());
  }

  async function openSendModal(peer) {
    currentPeer = peer;
    selectAll.checked = true; // alle Zeilen starten angehakt - Kopf passend dazu
    targetNameEl.textContent = t("An {device} senden", { device: peer.name });
    progressWrap.classList.add("hidden");
    sendBtn.disabled = false;
    sendBtn.textContent = t("Senden");
    playlistListEl.innerHTML = `<div class="sync-peer-empty">${t("Lade Playlists …")}</div>`;
    modal.classList.remove("hidden");
    try {
      const data = await invoke("list_playlists");
      let remembered = null;
      try { remembered = JSON.parse(localStorage.getItem("syncSel:" + peer.name) || "null"); } catch (_) {}
      if (remembered && !remembered.length) remembered = null;
      playlistListEl.innerHTML = "";
      if (!data.length) {
        playlistListEl.innerHTML = `<div class="sync-peer-empty">${t("Keine Playlists in der Bibliothek.")}</div>`;
        return;
      }
      for (const pl of data) {
        const row = document.createElement("label");
        row.className = "sync-playlist-row";
        const cb = document.createElement("input");
        cb.type = "checkbox";
        // Zuletzt an DIESES Gerät gesendete Auswahl wieder vorschlagen.
        cb.checked = remembered ? remembered.includes(pl.name) : true;
        cb.dataset.name = pl.name;
        const span = document.createElement("span");
        span.textContent = `${pl.name} (${pl.tracks.length})`;
        row.append(cb, span);
        playlistListEl.appendChild(row);
      }
    } catch (err) {
      // Fehlertext als TEXT einsetzen, nicht als HTML. Er kann Dateinamen
      // oder Antworten der Gegenstelle enthalten - alles, was nicht aus
      // dieser Datei stammt, gehoert nicht ungeprueft in den Seitenbaum.
      playlistListEl.textContent = "";
      const box = document.createElement("div");
      box.className = "sync-peer-empty";
      box.textContent = String(err);
      playlistListEl.appendChild(box);
    }
  }

  function closeModal() {
    modal.classList.add("hidden");
    currentPeer = null;
  }
  modalClose.addEventListener("click", closeModal);
  modalCancel.addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });

  selectAll.addEventListener("change", () => {
    playlistListEl.querySelectorAll('input[type="checkbox"]').forEach((cb) => { cb.checked = selectAll.checked; });
  });

  sendBtn.addEventListener("click", async () => {
    // Festhalten: wer das Fenster während der Übertragung schließt, setzt
    // currentPeer auf null - die Erfolgsmeldung danach warf dann einen
    // Fehler und zeigte "Cannot read properties of null" statt "gesendet".
    const peer = currentPeer;
    if (!peer) return;
    const names = [...playlistListEl.querySelectorAll('input[type="checkbox"]:checked')].map((cb) => cb.dataset.name);
    if (!names.length) {
      showToast(t("Bitte mindestens eine Playlist auswählen."));
      return;
    }
    try { localStorage.setItem("syncSel:" + peer.name, JSON.stringify(names)); } catch (_) {}
    sendBtn.disabled = true;
    sendBtn.textContent = t("Wird gesendet …");
    progressWrap.classList.remove("hidden");
    progressBar.style.width = "0%";
    progressLabel.textContent = t("Vorbereitung …");

    const taskId = `sync${Date.now()}`;
    let unlisten = null;
    try {
      unlisten = await listen(`sync-progress-${taskId}`, (e) => {
        const { done, total } = e.payload;
        const pct = total ? (done / total) * 100 : 0;
        progressBar.style.width = `${pct}%`;
        progressLabel.textContent = `${done} / ${total}`;
      });
      const result = await invoke("sync_send_playlists", {
        taskId,
        peerId: peer.id,
        playlistNames: names,
      });
      if (result.failed && result.failed.length) {
        // Show the actual reason (e.g. "Nicht erreichbar: ..." vs "HTTP
        // 400") instead of just a count - if every file fails the same
        // way, this is the one piece of information that tells us why.
        showToast(t("{sent} gesendet, {failed} fehlgeschlagen: {reason}", { sent: result.sent, failed: result.failed.length, reason: result.failed[0] }));
      } else {
        showToast(t("{count} Dateien an {peer} gesendet!", { count: result.sent, peer: peer.name }));
      }
      addLog(t("An {peer} gesendet: {count} Dateien", { peer: peer.name, count: result.sent }) +
        (result.failed && result.failed.length ? " · " + t("{n} fehlgeschlagen", { n: result.failed.length }) : ""));
      sendBtn.textContent = t("Fertig");
      setTimeout(() => {
        // Nur schließen, wenn inzwischen kein neues Senden-Fenster offen ist.
        if (currentPeer === peer) closeModal();
      }, 1200);
    } catch (err) {
      showToast(String(err));
      sendBtn.disabled = false;
      sendBtn.textContent = t("Senden");
    } finally {
      if (unlisten) unlisten();
    }
  });

  /* --- Einladung ausstellen (dieses Gerät empfängt) --------------------- */
  const inviteModal = document.getElementById("syncInviteModal");
  const inviteStatus = document.getElementById("syncInviteStatus");
  const inviteContent = document.getElementById("syncInviteContent");
  const inviteQr = document.getElementById("syncInviteQr");
  const inviteCodeEl = document.getElementById("syncInviteCode");
  const inviteCopyBtn = document.getElementById("syncInviteCopy");
  const inviteValidEl = document.getElementById("syncInviteValid");
  const invitePairedEl = document.getElementById("syncInvitePaired");
  const inviteBtn = document.getElementById("syncInviteBtn");
  let invitePollTimer = null;

  function closeInviteModal() {
    inviteModal.classList.add("hidden");
    clearInterval(invitePollTimer);
    invitePollTimer = null;
  }

  async function openInvite() {
    inviteModal.classList.remove("hidden");
    inviteContent.classList.add("hidden");
    invitePairedEl.textContent = "";
    inviteStatus.textContent = t("Verbindung wird vorbereitet …");
    try {
      // Baut beim ersten Mal den cloudflared-Tunnel auf - das dauert ein
      // paar Sekunden, deshalb der Zwischenstand oben.
      const data = await invoke("sync_create_invite");
      inviteStatus.textContent = t("Auf dem anderen Gerät scannen oder den Code eintippen.");
      inviteQr.src = data.qr;
      inviteCodeEl.textContent = data.code;
      inviteValidEl.textContent = t("Gültig für {min} Minuten, danach einmalig verbraucht.", { min: data.valid_minutes });
      inviteContent.classList.remove("hidden");

      // Rückmeldung, sobald das Gegenüber den Code eingelöst hat - sonst
      // sieht der Empfänger nur seinen QR-Code und weiß nicht, ob es klappt.
      clearInterval(invitePollTimer);
      invitePollTimer = setInterval(async () => {
        try {
          const names = await invoke("sync_paired_senders");
          invitePairedEl.textContent = names.length
            ? t("Verbunden: {names}", { names: names.join(", ") })
            : "";
        } catch (_) {}
      }, 2000);
    } catch (err) {
      inviteStatus.textContent = String(err);
    }
  }

  inviteBtn.addEventListener("click", openInvite);
  document.getElementById("syncInviteClose").addEventListener("click", closeInviteModal);
  document.getElementById("syncInviteCancel").addEventListener("click", closeInviteModal);
  inviteModal.addEventListener("click", (e) => { if (e.target === inviteModal) closeInviteModal(); });
  inviteCopyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(inviteCodeEl.textContent);
      showToast(t("Code kopiert."));
    } catch (_) {
      showToast(t("Kopieren nicht möglich - Code bitte abtippen."));
    }
  });

  /* --- Code einlösen (dieses Gerät sendet) ------------------------------ */
  const codeModal = document.getElementById("syncCodeModal");
  const codeInput = document.getElementById("syncCodeInput");
  const codeError = document.getElementById("syncCodeError");
  const codeConnectBtn = document.getElementById("syncCodeConnect");

  function closeCodeModal() {
    codeModal.classList.add("hidden");
  }

  document.getElementById("syncEnterCodeBtn").addEventListener("click", () => {
    codeError.classList.add("hidden");
    codeInput.value = "";
    codeModal.classList.remove("hidden");
    codeInput.focus();
  });
  document.getElementById("syncCodeClose").addEventListener("click", closeCodeModal);
  document.getElementById("syncCodeCancel").addEventListener("click", closeCodeModal);
  codeModal.addEventListener("click", (e) => { if (e.target === codeModal) closeCodeModal(); });

  async function connectWithCode() {
    const code = codeInput.value.trim();
    if (!code) return;
    codeConnectBtn.disabled = true;
    codeConnectBtn.textContent = t("Verbinde …");
    codeError.classList.add("hidden");
    try {
      const peer = await invoke("sync_pair_with_code", { code });
      closeCodeModal();
      await refreshPeers();
      showToast(t("Mit {name} verbunden.", { name: peer.name }));
      // Direkt weiter zum eigentlichen Zweck: Playlists auswählen.
      openSendModal(peer);
    } catch (err) {
      codeError.textContent = String(err);
      codeError.classList.remove("hidden");
    } finally {
      codeConnectBtn.disabled = false;
      codeConnectBtn.textContent = t("Verbinden");
    }
  }
  codeConnectBtn.addEventListener("click", connectWithCode);
  codeInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") connectWithCode();
  });

  listen("sync-peers-changed", refreshPeers);
  // Gekoppelte Geräte überleben das Schließen des Panels - beim Start
  // einmal holen, damit sie sofort in der Liste stehen.
  refreshPeers();

  // A received file lands straight on disk (sync.rs writes it directly) -
  // nothing else would ever tell this app's own library view to re-fetch.
  // Debounced: a playlist transfer fires this once per file, no need to
  // re-render on every single one of possibly 100+.
  let libraryRefreshTimer = null;
  listen("library-changed", () => {
    clearTimeout(libraryRefreshTimer);
    libraryRefreshTimer = setTimeout(() => {
      if (typeof refreshLibrary === "function") refreshLibrary();
      // Eine Zeile pro Uebertragung, nicht pro Datei.
      // sync.rs meldet gedrosselt (hoechstens alle 2 s), also keine
      // Dateianzahl - nur, dass etwas angekommen ist.
      addLog(t("Neue Titel von einem anderen Gerät empfangen"));
      showToast(t("Neue Titel empfangen"));
    }, 1500);
  });
})();
