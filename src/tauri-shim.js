/* ===== Tauri API shim =====
   player.js is the ORIGINAL Flask frontend, copied verbatim - it talks to
   REST endpoints like /api/library via fetch(). There is no Flask server
   in the Tauri app, so this shim (loaded BEFORE player.js) intercepts
   fetch() for every /api/* path and translates it 1:1 into the matching
   Rust #[tauri::command] invoke() call, returning a Response-shaped
   object. That way the original player.js needs zero modifications - the
   whole UI stays byte-identical to the old app.

   Not-yet-ported endpoints (party mode / guest queue / QR - they need an
   embedded LAN server, planned next) get harmless stubs so the original
   code paths don't error out. */
(function () {
  "use strict";

  const { invoke } = window.__TAURI__.core;
  const realFetch = window.fetch.bind(window);

  function jsonResponse(data, status = 200) {
    return {
      ok: status >= 200 && status < 300,
      status,
      headers: { get: () => null },
      json: async () => data,
      text: async () => JSON.stringify(data),
    };
  }

  const csv = (s) => (s || "").split(",").map((x) => x.trim()).filter(Boolean);
  const seg = (p) => decodeURIComponent(p);

  // Android's PoToken (BotGuard) generation runs in the background from
  // page load (potoken-init.js) and takes a couple seconds - awaited here
  // before any call that actually hits YouTube's Innertube API, so the
  // very first search/discover/download of a session doesn't race it and
  // lose. No-op on desktop / once ready (already-resolved promise).
  function awaitPoToken(timeoutMs = 6000) {
    const ready = window.__poTokenReady;
    if (!ready) return Promise.resolve();
    return Promise.race([ready, new Promise((r) => setTimeout(r, timeoutMs))]);
  }

  async function route(url, init) {
    const u = new URL(url, "http://tauri.local");
    const parts = u.pathname.split("/").filter(Boolean); // ["api", ...]
    const q = u.searchParams;
    const method = ((init && init.method) || "GET").toUpperCase();
    const body = init && init.body;
    const jsonBody = () => (typeof body === "string" ? JSON.parse(body) : {});

    // --- library -----------------------------------------------------------
    if (parts[1] === "library") {
      if (parts.length === 2) {
        return jsonResponse({ playlists: await invoke("list_playlists") });
      }
      if (parts[2] === "recommendations") {
        const recommendations = await invoke("recommend_for_playlist", {
          playlistName: q.get("playlist") || "",
          excludeIds: csv(q.get("exclude")),
        });
        return jsonResponse({ recommendations });
      }
      if (parts[2] === "discover-rows") {
        await awaitPoToken();
        return jsonResponse({ rows: await invoke("discover_rows", { excludeIds: csv(q.get("exclude")) }) });
      }
      if (parts[2] === "discover") {
        await awaitPoToken();
        return jsonResponse({ recommendations: await invoke("discover_tracks", { excludeIds: csv(q.get("exclude")) }) });
      }
      if (parts[2] === "search-online") {
        await awaitPoToken();
        return jsonResponse({ results: await invoke("search_online", { query: q.get("q") || "" }) });
      }
      if (parts[2] === "download" && method === "POST") {
        await awaitPoToken();
        const b = jsonBody();
        const playlist = b.playlist || "Entdeckt";
        await invoke("download_track", {
          videoId: b.id,
          playlistName: playlist,
          title: b.title || "Song",
          uploader: b.uploader || "",
          format: b.format,
          bitrate: b.bitrate,
          quality: b.quality,
        });
        return jsonResponse({ ok: true, playlist });
      }
      if (parts[2] === "video-stream-url" && method === "POST") {
        await awaitPoToken();
        const b = jsonBody();
        const url = await invoke("get_stream_url", { videoId: b.video_id });
        return jsonResponse({ url });
      }
      if (parts[2] === "fetch-cover" && method === "POST") {
        const b = jsonBody();
        const found = await invoke("fetch_missing_cover", {
          playlistName: b.playlist,
          filename: b.file,
          title: b.title,
          artist: b.artist,
        });
        return jsonResponse({ found });
      }
      if (parts[2] === "upload" && method === "POST" && body instanceof FormData) {
        const playlist = String(body.get("playlist") || "Neue Playlist");
        const files = body.getAll("files");
        let saved = 0;
        let skipped = 0;
        for (const f of files) {
          try {
            const buf = await f.arrayBuffer();
            await invoke("upload_track", {
              playlistName: playlist,
              filename: f.name,
              data: Array.from(new Uint8Array(buf)),
            });
            saved++;
          } catch (_) {
            skipped++;
          }
        }
        return jsonResponse({ ok: true, playlist, saved, skipped });
      }
      if (parts[2] === "playlist") {
        const name = seg(parts[3] || "");
        if (parts[4] === "rename" && method === "POST") {
          const b = jsonBody();
          const neu = await invoke("rename_playlist", { oldName: name, newName: b.new_name });
          return jsonResponse({ ok: true, name: neu });
        }
        if (method === "DELETE") {
          await invoke("delete_playlist", { name });
          return jsonResponse({ ok: true });
        }
        if (parts[4] === "export-m3u") {
          return jsonResponse({ content: await invoke("export_playlist_m3u", { playlistName: name }) });
        }
        if (parts[4] === "export-csv") {
          return jsonResponse({ content: await invoke("export_playlist_csv", { playlistName: name }) });
        }
      }
      if (parts[2] === "track" && method === "DELETE") {
        const trashId = await invoke("remove_track_from_playlist", {
          playlistName: seg(parts[3] || ""),
          filename: seg(parts[4] || ""),
        });
        return jsonResponse({ ok: true, trash_id: trashId });
      }
      if (parts[2] === "bulk-update" && method === "POST") {
        const b = jsonBody();
        const result = await invoke("bulk_update_tracks", {
          playlistName: b.playlist_name,
          filenames: b.filenames || [],
          album: b.album || null,
          coverData: b.cover_data || null,
          coverMime: b.cover_mime || null,
        });
        return jsonResponse({ ok: true, ...result });
      }
    }

    // --- trash ---------------------------------------------------------------
    if (parts[1] === "trash") {
      if (parts.length === 2) {
        return jsonResponse({ trash: await invoke("list_trash") });
      }
      if (parts[3] === "restore" && method === "POST") {
        await invoke("restore_trash", { trashId: parts[2] });
        return jsonResponse({ ok: true });
      }
      if (method === "DELETE") {
        await invoke("delete_trash_forever", { trashId: parts[2] });
        return jsonResponse({ ok: true });
      }
    }

    // --- duplicates ------------------------------------------------------------
    if (parts[1] === "duplicates") {
      return jsonResponse({ groups: await invoke("find_duplicates") });
    }

    // --- health-check ----------------------------------------------------------
    if (parts[1] === "health-check") {
      if (parts[2] === "cleanup" && method === "POST") {
        return jsonResponse(await invoke("health_check_cleanup"));
      }
      if (parts[2] === "silence" && parts[3] === "trim" && method === "POST") {
        const { playlist, filename } = jsonBody();
        const trashId = await invoke("trim_silence", { playlist, filename });
        return jsonResponse({ trash_id: trashId });
      }
      if (parts[2] === "silence" && parts[3] === "undo" && method === "POST") {
        const { trashId, playlist, filename } = jsonBody();
        await invoke("undo_trim_silence", { trashId, playlist, filename });
        return jsonResponse({ ok: true });
      }
      if (parts[2] === "silence") {
        return jsonResponse({ hits: await invoke("scan_silence") });
      }
      if (parts[2] === "loudness" && parts[3] === "scan" && method === "POST") {
        // rescan=true wirft die bisherigen Messwerte weg; ohne Flag werden
        // nur noch nicht vermessene Tracks angefasst.
        return jsonResponse(await invoke("scan_loudness", { rescan: !!jsonBody().rescan }));
      }
      if (parts[2] === "loudness") {
        return jsonResponse({ gains: await invoke("get_loudness") });
      }
      if (parts[2] === "quality" && parts[3] === "upgrade" && method === "POST") {
        const { playlist, filename, title, artist } = jsonBody();
        return jsonResponse(await invoke("upgrade_track", { playlist, filename, title, artist: artist || "" }));
      }
      if (parts[2] === "quality" && parts[3] === "undo" && method === "POST") {
        const { trashId, playlist, filename } = jsonBody();
        await invoke("undo_upgrade_track", { trashId, playlist, filename });
        return jsonResponse({ ok: true });
      }
      if (parts[2] === "quality") {
        return jsonResponse({ hits: await invoke("scan_bitrates") });
      }
      return jsonResponse(await invoke("health_check"));
    }

    // --- lyrics --------------------------------------------------------------
    // get_lyrics_cached reads a <file>.lyrics.json sidecar next to the
    // track first (playlist/file identify it) - zero network once a
    // song's lyrics have ever been looked up (playback prefetch or a
    // previous open), only falling back to the live lrclib/lyrics.ovh
    // lookup fetch_lyrics does on a genuine cache miss.
    if (parts[1] === "lyrics") {
      const durRaw = q.get("duration");
      const data = await invoke("get_lyrics_cached", {
        playlist: q.get("playlist") || "",
        file: q.get("file") || "",
        title: q.get("title") || "",
        artist: q.get("artist") || "",
        duration: durRaw ? Number(durRaw) : null,
        force: q.get("force") === "1",
      });
      return jsonResponse(data);
    }

    // --- add-track -----------------------------------------------------------
    if (parts[1] === "playlists" && parts[2] === "add-track" && method === "POST") {
      const b = jsonBody();
      if (b.video_id) {
        await awaitPoToken();
        await invoke("download_track", {
          videoId: b.video_id,
          playlistName: b.target_playlist,
          title: b.title || "Song",
          uploader: b.uploader || "",
          format: b.format,
          bitrate: b.bitrate,
          quality: b.quality,
        });
      } else {
        await invoke("add_track_to_playlist", {
          sourcePlaylist: b.source_playlist,
          filename: b.filename,
          targetPlaylist: b.target_playlist,
        });
      }
      return jsonResponse({ ok: true, playlist: b.target_playlist });
    }

    // --- party / queue: shared Hub in Rust, mirrored to guests over the
    // embedded LAN server (see party.rs) --------------------------------------
    if (parts[1] === "queue") {
      if (parts.length === 2 && method === "GET") {
        return jsonResponse({ queue: await invoke("queue_list") });
      }
      if (method === "DELETE") {
        return jsonResponse({ ok: await invoke("queue_remove", { entryId: seg(parts[2] || "") }) });
      }
      return jsonResponse({ error: "Nicht verfügbar." }, 404);
    }
    if (parts[1] === "party") {
      if (parts[2] === "participants" && parts.length === 4 && method === "DELETE") {
        return jsonResponse({ participants: await invoke("party_remove_participant", { id: seg(parts[3]) }) });
      }
      if (parts[2] === "participants") {
        return jsonResponse({ participants: await invoke("party_participants") });
      }
      if (parts[2] === "chat" && method === "POST") {
        return jsonResponse({ ok: true, message: await invoke("party_chat_send", { text: jsonBody().text || "" }) });
      }
      if (parts[2] === "chat") {
        return jsonResponse({ messages: await invoke("party_chat_list") });
      }
      // Songwuensche der Gaeste + Reaktionen (party-social.js)
      if (parts[2] === "wish" && parts[3] === "answer" && method === "POST") {
        const b = jsonBody();
        return jsonResponse({ ok: true, answer: await invoke("party_wish_answer", { id: String(b.id || ""), accept: !!b.accept }) });
      }
      if (parts[2] === "wish") {
        return jsonResponse({ wishes: await invoke("party_wishes") });
      }
      if (parts[2] === "react" && method === "POST") {
        await invoke("party_react", { kind: String(jsonBody().kind || "") });
        return jsonResponse({ ok: true });
      }
      if (method === "POST") {
        await invoke("party_set_state", { state: jsonBody() });
        return jsonResponse({ ok: true });
      }
      return jsonResponse(await invoke("party_get_state"));
    }
    if (parts[1] === "hotkey") return jsonResponse({ ok: true });

    // --- settings --------------------------------------------------------
    if (parts[1] === "settings") {
      if (parts[2] === "version") {
        return jsonResponse({ version: await invoke("get_app_version") });
      }
      if (parts[2] === "clear-lyrics-cache" && method === "POST") {
        return jsonResponse({ removed: await invoke("clear_lyrics_cache") });
      }
    }

    return jsonResponse({ error: "Nicht verfügbar." }, 404);
  }

  window.fetch = function (input, init) {
    const url = typeof input === "string" ? input : (input && input.url) || "";
    if (!url.startsWith("/api/")) return realFetch(input, init);
    return route(url, init).catch((err) => jsonResponse({ error: String(err) }, 500));
  };

  // player.js opens EventSource("/api/events") for the realtime bus (guest
  // queue adds + party sync). Here the bus is Tauri's own event system:
  // party.rs re-emits everything it broadcasts to guests as `party-<name>`
  // events, so this fake EventSource just maps listener names onto those.
  const RealEventSource = window.EventSource;
  window.EventSource = function (url, opts) {
    // Nur unser lokaler Bus ist Tauri. Als Gast muss die absolute URL
    // des Gastgebers eine echte SSE-Verbindung aufbauen.
    if (String(url) === "/api/events") {
      const unlisteners = [];
      let closed = false;
      return {
        addEventListener(name, cb) {
          window.__TAURI__.event
            .listen(`party-${name}`, (e) => cb({ data: JSON.stringify(e.payload) }))
            .then((un) => {
              if (closed) un();
              else unlisteners.push(un);
            });
        },
        removeEventListener() {},
        close() {
          closed = true;
          unlisteners.forEach((un) => un());
          unlisteners.length = 0;
        },
        readyState: 1,
      };
    }
    return new RealEventSource(url, opts);
  };
  Object.setPrototypeOf(window.EventSource, RealEventSource); // CONNECTING, OPEN, CLOSED

  // i18n.js hängt t() an window; ohne (oder auf Deutsch) bleibt der Text.
  const tr = (text, vars) => (window.t ? window.t(text, vars) : text);

  document.addEventListener("DOMContentLoaded", () => {
    // QR code: party.rs runs an embedded LAN server; party_info returns the
    // guest URL plus a ready-made SVG QR code as data: URI. player.js
    // re-sets src to /api/qr every time the popover opens - that path 404s
    // in the webview, so the error handler swaps the real QR back in.
    const qrImage = document.getElementById("qrImage");
    const qrHint = document.getElementById("qrHint");
    if (qrImage) {
      let qrDataUri =
        "data:image/svg+xml;utf8," +
        encodeURIComponent(
          '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">' +
            '<rect width="200" height="200" fill="#f0f0f0"/>' +
            '<text x="50%" y="54%" font-size="60" text-anchor="middle" dominant-baseline="middle">🎉</text>' +
            "</svg>"
        );
      const refreshQr = () => {
        invoke("party_info")
          .then((info) => {
            qrDataUri = info.qr;
            qrImage.src = info.qr;
            if (qrHint) {
              qrHint.textContent = tr("Mit dem Handy scannen oder {url} öffnen – gleiches WLAN nötig.", { url: info.url });
            }
          })
          .catch(() => {});
      };
      qrImage.src = qrDataUri;
      window.refreshPartyQr = refreshQr; // player.js ruft das beim Oeffnen des Popovers
      refreshQr();

      // Guest-Link zum Antippen kopieren.
      if (qrHint) {
        qrHint.style.cursor = "pointer";
        qrHint.dataset.i18nTitle = "Klicken zum Kopieren"; // folgt dem Sprachwechsel
        qrHint.title = tr("Klicken zum Kopieren");
        qrHint.addEventListener("click", () => {
          const m = qrHint.textContent.match(/https?:\/\/\S+/);
          if (m && navigator.clipboard) {
            navigator.clipboard.writeText(m[0]).then(() => {
              const prev = qrHint.textContent;
              qrHint.textContent = tr("Link kopiert!");
              setTimeout(() => { qrHint.textContent = prev; }, 1200);
            }).catch(() => {});
          }
        });
      }

      // Internet-Link: cloudflared quick tunnel - Freunde können auch OHNE
      // gleiches WLAN beitreten. Button wird ins QR-Popover injiziert.
      const qrPopover = document.getElementById("qrPopover");
      if (qrPopover) {
        const netBtn = document.createElement("button");
        netBtn.type = "button";
        netBtn.id = "internetLinkBtn";
        netBtn.className = "party-toggle-switch internet-link-btn";
        netBtn.textContent = tr("Internet-Link erstellen");
        let internetOn = false;
        let busy = false;
        netBtn.addEventListener("click", async () => {
          if (busy) return;
          busy = true;
          netBtn.disabled = true;
          netBtn.textContent = internetOn ? tr("Wird beendet …") : tr("Wird erstellt … (ca. 5 Sek.)");
          try {
            const res = await invoke("party_internet", { enable: !internetOn });
            internetOn = !!res.public_url;
            netBtn.textContent = internetOn ? tr("Internet-Link beenden") : tr("Internet-Link erstellen");
            netBtn.classList.toggle("active", internetOn);
            refreshQr();
          } catch (err) {
            netBtn.textContent = tr("Internet-Link erstellen");
            if (qrHint) qrHint.textContent = String(err);
          } finally {
            busy = false;
            netBtn.disabled = false;
          }
        });
        qrPopover.appendChild(netBtn);
        // friends.js schaltet den Tunnel beim Einladen selbst ein - Knopf
        // und QR-Code sollen das sofort zeigen.
        document.addEventListener("party-internet-changed", () => {
          internetOn = true;
          netBtn.textContent = tr("Internet-Link beenden");
          netBtn.classList.add("active");
          refreshQr();
        });
      }
    }

    // Die Lautstärke-Prozentzahl setzt jetzt renderVolume() in player.js:
    // sie zeigt die Reglerstellung, nicht audioEl.volume (das steht mit
    // Audio-Graph fest auf 1, der Pegel sitzt am Ende der Kette).

    // Full song name on hover (user-requested addition): every truncated
    // title/artist label gets its complete text as a native tooltip.
    // Delegated, so it also covers cards/rows rendered later.
    // Selbst gesetzte Tooltips bei jedem Hovern nachziehen: Titel und
    // Interpret in der Player-Leiste wechseln mit jedem Song, der Tooltip
    // zeigte sonst für immer den ERSTEN Song der Sitzung.
    const TRUNCATED = ".card-title, .card-sub, .track-title, .track-artist, .pb-title, .pb-artist";
    document.addEventListener("mouseover", (e) => {
      const el = e.target instanceof Element ? e.target.closest(TRUNCATED) : null;
      if (!el || !el.textContent) return;
      if (el.title && !el.dataset.autoTitle) return; // fremder, absichtlicher Tooltip
      el.title = el.textContent;
      el.dataset.autoTitle = "1";
    });
  });
})();
