/* Nur fuer den Test-Modus des Dev-Servers (http://localhost:1420/?mock).
   Ersetzt die Rust-Befehle durch eine erfundene Bibliothek, damit sich im
   normalen Browser jede Ansicht ansehen und pruefen laesst: Seitenleiste,
   Bibliothek, Playlists, Startseite, Einstellungen, Blaetter. Musik spielt
   nur mit ?mock&party und scripts/test-party.mjs, sonst sind die Stream-Adressen leer.
   Landet NIE in der App: der Dev-Server liefert es nur mit ?mock aus. */
(function () {
  "use strict";
  const party = location.origin === "http://localhost:1420" && new URLSearchParams(location.search).has("party");
  window.__resonTestParty = party;
  const host = "http://127.0.0.1:8799";
  if (party) document.addEventListener("DOMContentLoaded", () => {
    const tools = document.createElement("details");
    tools.id = "testParty";
    tools.style.cssText = "position:fixed;top:6px;left:8px;z-index:10000;padding:6px;background:#182032;color:white;border-radius:10px;font:13px system-ui;cursor:pointer";
    const summary = document.createElement("summary");
    summary.textContent = window.t("Test-Party");
    tools.append(summary);
    for (const [action, label] of Object.entries({ join: "Beitreten", toggle: "⏯", voice: "0:08", next: "⏭", end: "■", restart: "↻" })) {
      const b = document.createElement("button");
      b.textContent = window.t(label);
      b.dataset.action = action;
      b.style.cssText = "padding:8px;color:white;background:#2c3450;border:0;margin:6px 2px;cursor:pointer";
      b.onclick = () => action === "join"
        ? window.ResonPartyGuest.join(host + "/guest", "Reson", "Demo")
        : fetch(host + "/test", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) });
      tools.append(b);
    }
    document.body.append(tools);
  });
  const svg = (h, letter) =>
    "data:image/svg+xml;charset=utf-8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h},70%,55%)"/><stop offset="1" stop-color="hsl(${(h + 50) % 360},60%,22%)"/></linearGradient></defs><rect width="300" height="300" fill="url(#g)"/><text x="150" y="190" font-size="150" text-anchor="middle" fill="rgba(255,255,255,.85)" font-family="sans-serif" font-weight="700">${letter}</text></svg>`
    );
  const SONGS = [
    ["Earth Song", "Michael Jackson"], ["Billie Jean", "Michael Jackson"], ["Blinding Lights", "The Weeknd"],
    ["Save Your Tears", "The Weeknd"], ["Levitating", "Dua Lipa"], ["Halo", "Beyoncé"], ["Bad Guy", "Billie Eilish"],
    ["Numb", "Linkin Park"], ["Ein sehr, sehr langer Songtitel, der nie aufhören will (Extended Club Remix 2026)", "Künstler mit einem wirklich langen Namen feat. Noch Jemand"],
    ["Stay", "The Kid LAROI & Justin Bieber"], ["Flowers", "Miley Cyrus"], ["As It Was", "Harry Styles"],
    ["Sunflower", "Post Malone"], ["Lose Yourself", "Eminem"], ["Bohemian Rhapsody", "Queen"], ["Hotel California", "Eagles"],
  ];
  const PLAYLISTS = ["Lieblingssongs", "Workout 🔥", "Chill am Abend", "Roadtrip mit einem ziemlich langen Playlist-Namen"];
  const now = Date.now() / 1000;
  const playlists = PLAYLISTS.map((name, p) => ({
    name,
    cover: svg(p * 80, name[0]),
    tracks: SONGS.slice(p, p + 12 - p * 2).map(([title, artist], i) => {
      const file = `${title.replace(/[^\w ]/g, "")}.${i % 4 === 0 ? "flac" : "mp3"}`;
      return {
        file, title, artist, album: i % 2 ? "Album " + (i + 1) : "",
        duration: party ? 40 : 150 + ((i * 37) % 180), cover: svg((i * 47 + p * 30) % 360, title[0]),
        stream_url: party ? host + "/stream/Reson/" + (i % 2) + ".wav?track=" + p + "-" + i : "",
        added: now - i * 86400 * 3 - p * 3600,
        quality: i % 4 === 0 ? { codec: "FLAC", bits: 24, khz: 96, lossless: true } : { codec: "MP3", kbps: 320, lossless: false },
      };
    }),
  }));
  const handlers = {
    list_playlists: () => playlists,
    get_app_version: () => "0.6.3",
    desktop_settings: () => ({ close_to_tray: true, start_hidden: false, autostart: false }),
    list_trash: () => [],
    find_duplicates: () => [],
    discover_tracks: () => [],
    discover_rows: () => [],
    recommend_for_playlist: () => [],
    search_online: () => [],
    cloud_status: () => ({ spotify: false, youtube: false }),
    party_info: () => ({ url: "http://192.168.0.10:8899/guest", qr: svg(200, "QR") }),
    party_get_state: () => ({}),
    // Deezer-Ersatz: drei Kuenstler mit je zwoelf Songs, Ton vom Party-Testserver
    quiz_catalog: ({ path, q }) => {
      const names = ["Linkin Park", "Daft Punk", "봄 Band"];
      if (path === "search/artist") return { data: names.map((name, i) => ({ id: i + 1, name, nb_fan: 1000 * (3 - i), picture_small: svg(i * 90, name[0]) })).filter((a) => !q || a.name.toLowerCase().includes(q.toLowerCase())) };
      const top = path.match(/^artist\/(\d+)\/top/);
      if (top) return { data: Array.from({ length: 12 }, (_, i) => ({ id: top[1] * 100 + i, title: `Titel ${top[1]}-${i}`, title_short: `Titel ${top[1]}-${i}`, duration: 200, preview: "x", artist: { name: names[top[1] - 1] }, album: { title: "Album", cover_medium: svg(i * 30, "D") } })) };
      return { title: "x", release_date: "2003-01-01", preview: host + "/stream/Reson/0.wav" };
    },
    quiz_preview: async ({ url }) => (await fetch(url)).arrayBuffer(),
    quiz_open: () => ({ url: "http://192.168.0.10:8765/quiz", qr: svg(200, "QR") }),
    remote_info: () => ({ enabled: mockRemote, url: "http://192.168.0.10:8765/deck#test", qr: svg(200, "QR"), do: "http://192.168.0.10:8765/api/remote/do/{action}?key=test", clients: 0, streamdeck: true }),
    remote_set: ({ enabled }) => { if (enabled !== undefined) mockRemote = enabled; return handlers.remote_info(); },
    party_participants: () => [],
    queue_list: () => [],
    party_chat_list: () => [],
    // Songwuensche/Reaktionen: im Test mit __mockWish({...}) einen Wunsch einspielen.
    party_wishes: () => mockWishes,
    party_wish_answer: ({ id, accept }) => {
      const w = mockWishes.find((x) => x.id === id);
      mockWishes = mockWishes.filter((x) => x.id !== id);
      mockEmit("party-wishes", { wishes: mockWishes });
      return { id, accepted: accept, title: w && w.title, text: w && w.text, error: null };
    },
    party_react: ({ kind }) => { mockEmit("party-reaction", { kind, name: "Gastgeber", id: String(Math.random()) }); return null; },
    sync_list_peers: () => [],
    sync_paired_senders: () => [],
    health_check: () => ({ issues: [] }),
    get_lyrics_cached: () => {
      const lines = ["Ich hör die Stadt bei Nacht", "Und jedes Licht erzählt mir was", "Wir tanzen bis der Morgen kommt", "(bis der Morgen kommt)", "Und keiner weiß, wohin wir gehen",
        "Ein langer Satz, der über zwei Zeilen geht, damit man sieht wie es umbricht", "Refrain, alle zusammen", "Oh oh oh", "Noch einmal von vorn", "Und dann ist Schluss"];
      const synced = lines.map((l, i) => `[00:${String(i * 4).padStart(2, "0")}.00] ${l}`).join("\n");
      return { found: true, synced, lyrics: lines.join("\n") };
    },
  };
  let mockWishes = [];
  let mockRemote = false;
  const mockEmit = (name, payload) => (listeners[name] || []).forEach((fn) => fn({ payload }));
  window.__mockWish = (w) => {
    mockWishes = [...mockWishes, { id: String(Math.random()), guest_id: "g1", name: "Emre", artist: "", cover: null, text: false, at: Date.now() / 1000, ...w }];
    mockEmit("party-wishes", { wishes: mockWishes });
  };
  window.__mockReact = (kind, name) => mockEmit("party-reaction", { kind, name: name || "Emre", id: String(Math.random()) });
  const invoke = async (cmd, args) => {
    const h = handlers[cmd];
    return h ? h(args) : null;
  };
  const listeners = {};
  window.__TAURI__ = {
    core: { invoke, addPluginListener: async () => ({ unregister() {} }), convertFileSrc: (p) => p },
    event: {
      listen: async (name, fn) => { (listeners[name] = listeners[name] || []).push(fn); return () => {}; },
      emit: async () => {}, emitTo: async () => {},
    },
    dialog: { open: async () => null, save: async () => null },
    fs: { writeTextFile: async () => {} },
    process: { relaunch: async () => {} },
    shell: { open: async () => {} },
    updater: { check: async () => null },
  };
  window.__resonDevMock = true;
  // Einrichtungs-Assistent beim Pruefen ueberspringen
  try { localStorage.setItem("resonSetupDone", "1"); } catch (_) {}
})();
