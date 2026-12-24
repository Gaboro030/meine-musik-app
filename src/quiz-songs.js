/* ===== Musik-Quiz: Songs und Schnipsel =====
   Zwei Quellen: die eigene Bibliothek (ganze Songs, offline) und Deezer
   (songless.rs: 30-Sekunden-Hoerproben beliebiger Kuenstler). Geladen wird ein
   kurzes Stueck in den Speicher; so ist ein Schnipsel auf die Millisekunde so
   lang, wie er sein soll - ein <audio>-Element schafft das nicht. */
(function () {
  "use strict";
  const R = window.ResonQuizRules;
  const T = window.__TAURI__;
  const catalog = (path, q, limit) => (T ? T.core.invoke("quiz_catalog", { path, q, limit }) : Promise.reject(new Error("offline")));

  // Nachgespielt, umgebaut oder live: davon wird niemand den Song erkennen.
  // Geprueft wird nur der Zusatz, sonst fiele auch "Live Forever" heraus.
  const JUNK = /\b(karaoke|tribute|made famous|in the style of|cover version|backing track|8[\s-]?bit|lullaby|originally performed|sped up|speed up|slowed|nightcore|remix|live|instrumental|acoustic|a cappella|acapella|demo|interlude|skit|commentary|re-?recorded)\b/i;
  // Hier stimmt das Jahr meist nicht (Neuauflage statt Original).
  const REISSUE = /\b(remaster(?:ed)?|deluxe|anniversary|greatest|best of|hits|collection|anthology|essential|expanded|edition|gold|ultimate|complete)\b/i;

  /* ---------- Quellen ---------- */
  function mine(playlist) {
    const pls = playlist ? library.filter((p) => p.name === playlist) : library;
    return R.unique(pls.flatMap((p) => p.tracks.filter((x) => x.title && x.stream_url && !(x.duration && x.duration < 20)).map((x) => ({
      title: x.title, clean: R.cleanTitle(x.title, x.artist), artist: x.artist || "", album: x.album || "", cover: x.cover || "",
      url: x.stream_url, file: x.file, playlist: p.name,
    }))));
  }

  const artistCache = new Map(); // Name oder Kennung -> Promise<Songs>
  async function topOf(a, depth) {
    let id = a.id;
    if (!id) {
      const hits = (await catalog("search/artist", a.name, 5)).data || [];
      const same = hits.filter((x) => R.tight(x.name) === R.tight(a.name)).sort((x, y) => y.nb_fan - x.nb_fan)[0];
      if (!same) return [];
      id = same.id;
    }
    return ((await catalog(`artist/${id}/top`, null, depth)).data || [])
      .filter((x) => x.preview && x.duration >= 45 && !JUNK.test(`${x.title_version || ""} ${x.title.split(/\s-\s|[([]/).slice(1).join(" ")} ${x.artist.name}`))
      .map((x) => ({ id: x.id, title: x.title, clean: R.cleanTitle(x.title_short || x.title, x.artist.name), artist: x.artist.name, album: x.album.title,
        cover: x.album.cover_medium || "", genre: a.genre || "", explicit: !!x.explicit_lyrics }));
  }
  function artistSongs(a, depth) {
    const key = `${a.id || a.name}|${depth}`;
    if (!artistCache.has(key)) {
      const p = topOf(a, depth);
      artistCache.set(key, p);
      p.catch(() => artistCache.delete(key)); // Aussetzer nicht festhalten
      if (artistCache.size > 300) artistCache.delete(artistCache.keys().next().value);
    }
    return artistCache.get(key);
  }

  /* Vorrat an Songs. next() liefert den naechsten fertig geladenen; Songs
     wiederholen sich erst, wenn alle dran waren. */
  function createPool(cfg, depth) {
    const pool = { songs: [], known: [], total: 0 };
    let artists = [], filling = null, failure = null, last = "";
    const played = new Set(), dead = new Set();
    const decades = cfg.from === "mine" ? [] : cfg.decades;

    if (cfg.from === "mine") pool.songs = pool.known = mine(cfg.source);
    else if (cfg.from === "artists") artists = R.shuffled(cfg.artists);
    else {
      const seen = new Set();
      artists = R.shuffled(cfg.genres.flatMap((g) => (window.ResonGenres[g] ? window.ResonGenres[g][1].split("|").map((name) => ({ name, genre: window.t(window.ResonGenres[g][0]) })) : [])))
        .filter((a) => !seen.has(a.name) && seen.add(a.name));
    }

    async function fillTo(n) {
      while (filling) await filling;
      if (pool.songs.length >= n || !artists.length) return;
      filling = (async () => {
        while (pool.songs.length < n && artists.length) {
          const batch = artists.splice(0, 4);
          const got = await Promise.allSettled(batch.map((a) => artistSongs(a, depth)));
          got.forEach((r) => {
            if (r.status !== "fulfilled") { failure = r.reason; return; }
            const ok = r.value.filter((x) => !(cfg.noExplicit && x.explicit));
            pool.known = R.unique([...pool.known, ...ok]);
            // Nicht der halbe Vorrat aus einem einzigen Kuenstler.
            pool.songs = R.unique([...pool.songs, ...(cfg.from === "artists" ? ok : R.shuffled(ok).slice(0, 4))]);
          });
          if (got.every((r) => r.status === "rejected")) { artists.push(...batch); break; }
        }
      })();
      try { await filling; } finally { filling = null; }
    }

    function draw() {
      let rest = pool.songs.filter((x) => !played.has(x) && !dead.has(x));
      if (!rest.length) { played.clear(); rest = pool.songs.filter((x) => !dead.has(x)); }
      const fresh = rest.filter((x) => x.artist !== last); // zweimal derselbe Kuenstler verraet zu viel
      const list = fresh.length ? fresh : rest;
      const song = list[Math.floor(Math.random() * list.length)];
      if (song) { played.add(song); last = song.artist; }
      return song;
    }

    pool.ready = async () => {
      failure = null;
      await fillTo(12);
      if (pool.songs.length < 4) throw failure || new Error(window.t("Dafür braucht es mindestens 4 verschiedene Songs."));
      fillTo(60).catch(() => {});
    };
    pool.next = async (need, random) => {
      // Einzelne Songs koennen weg oder unlesbar sein: still den naechsten.
      const tries = decades.length ? 40 : 8;
      for (let i = 0; i < tries; i++) {
        if (pool.songs.length - played.size < 12) fillTo(pool.songs.length + 30).catch(() => {});
        const song = draw();
        if (!song) break;
        try {
          const clip = await load(song, need, random, decades);
          if (clip) return { song, clip };
          dead.add(song); // falsches Jahrzehnt
        } catch (err) { failure = err; dead.add(song); }
      }
      throw failure || new Error(window.t("Keine passenden Songs gefunden. Wähle mehr aus."));
    };
    return pool;
  }

  /* ---------- Laden ---------- */
  const RATE = 44100;
  const decode = (bytes) => new OfflineAudioContext(1, 1, RATE).decodeAudioData(bytes);

  async function read(url, from, length) {
    const parts = [];
    let pos = from, total = Infinity;
    while (pos < Math.min(total, from + length)) {
      const r = await fetch(url, { headers: { Range: `bytes=${pos}-${from + length - 1}` } });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const buf = await r.arrayBuffer();
      total = Number((r.headers.get("content-range") || "").split("/")[1]) || pos + buf.byteLength;
      if (!buf.byteLength) break;
      parts.push(buf);
      pos += buf.byteLength;
    }
    return { bytes: await new Blob(parts).arrayBuffer(), total };
  }

  async function readMine(song, need, random) {
    const room = (need + 12) * 40000; // 320 kbit/s, die hoechste MP3-Rate
    if (!/\.mp3$/i.test(song.file)) {
      // Andere Formate lassen sich nicht mittendrin lesen.
      const whole = await read(song.url, 0, 60 * 1024 * 1024);
      if (whole.bytes.byteLength < whole.total) throw new Error("zu groß");
      return { audio: await decode(whole.bytes), at: random ? 0.15 + Math.random() * 0.4 : 0 };
    }
    const head = await read(song.url, 0, 10);
    const h = new Uint8Array(head.bytes);
    const tag = h[0] === 0x49 && h[1] === 0x44 && h[2] === 0x33 ? 10 + ((h[6] << 21) | (h[7] << 14) | (h[8] << 7) | h[9]) : 0;
    const from = random ? tag + Math.floor((head.total - tag) * (0.15 + Math.random() * 0.4)) : tag;
    return { audio: await decode((await read(song.url, from, room)).bytes), at: 0 };
  }

  async function load(song, need, random, decades = []) {
    let audio, at = 0;
    if (song.id) {
      // Die Adressen der Hoerproben laufen nach Minuten ab: immer frisch holen.
      const d = await catalog(`track/${song.id}`);
      const year = Number(String(d.release_date || (d.album && d.album.release_date) || "").slice(0, 4)) || 0;
      const sure = year && !REISSUE.test(`${d.title} ${d.album ? d.album.title : ""}`);
      song.year = sure ? year : 0;
      if (decades.length && !(sure && decades.includes(Math.floor(year / 10) * 10))) return null;
      audio = await decode(await T.core.invoke("quiz_preview", { url: d.preview }));
      at = random ? Math.max(0, Math.random() * (audio.duration - need - 1)) / audio.duration : 0;
    } else ({ audio, at } = await readMine(song, need, random));
    return cut(audio, at, need);
  }

  /* Nur das gebrauchte Stueck behalten (ein ganzer Song waeren ~85 MB). Stille
     am Anfang ueberspringen: sonst besteht "1 Sekunde" aus nichts. */
  function cut(audio, at, need) {
    const data = audio.getChannelData(0), win = 441;
    let start = Math.floor(at * data.length);
    const loud = (i) => { let m = 0; for (let k = i; k < i + win && k < data.length; k++) m = Math.max(m, Math.abs(data[k])); return m > 0.06; };
    const limit = Math.min(data.length - 3 * RATE, start + 20 * RATE);
    let i = start;
    while (i < limit && !loud(i)) i += win;
    if (i < limit) start = Math.max(0, i - win);
    const length = Math.min(Math.ceil(need * RATE), data.length - start);
    if (length < RATE) throw new Error("zu kurz");
    const out = new AudioBuffer({ length, numberOfChannels: audio.numberOfChannels, sampleRate: audio.sampleRate });
    let sum = 0, peak = 0;
    for (let c = 0; c < audio.numberOfChannels; c++) {
      const part = audio.getChannelData(c).subarray(start, start + length);
      out.copyToChannel(part, c);
      if (!c) for (const v of part) { sum += v * v; peak = Math.max(peak, Math.abs(v)); }
    }
    // Leise und laute Aufnahmen angleichen, ohne zu uebersteuern.
    const gain = Math.min(2.5, Math.max(0.5, 0.15 / (Math.sqrt(sum / length) || 1)), 0.98 / (peak || 1));
    return { buffer: out, gain };
  }

  /* ---------- Abspielen ---------- */
  function createPlayer(onState) {
    const ctx = new AudioContext();
    let node = null, begun = 0, length = 0;
    const player = {
      clip: null,
      get playing() { return !!node; },
      get time() { return node ? Math.min(Math.max(ctx.currentTime - begun, 0), length) : 0; },
      get length() { return length; },
      volume() { if (node) node.level.gain.setTargetAtTime(volumeToGain(volumePos) * player.clip.gain, ctx.currentTime, 0.02); },
      stop() {
        if (!node) return;
        const n = node;
        node = null;
        n.onended = null;
        try { n.stop(); } catch (_) {}
        onState();
      },
      async play(seconds) {
        player.stop();
        if (!player.clip) return;
        const clip = player.clip;
        if (ctx.state !== "running") await ctx.resume();
        if (player.clip !== clip || node) return;
        const src = ctx.createBufferSource(), level = ctx.createGain(), edge = ctx.createGain();
        src.buffer = clip.buffer;
        level.gain.value = volumeToGain(volumePos) * clip.gain;
        src.connect(edge).connect(level).connect(ctx.destination);
        length = Math.min(seconds, clip.buffer.duration);
        begun = ctx.currentTime + 0.03;
        // 3 ms weiche Kanten, sonst knackt der Schnitt.
        edge.gain.setValueAtTime(0, begun);
        edge.gain.linearRampToValueAtTime(1, begun + 0.003);
        edge.gain.setValueAtTime(1, begun + length - 0.003);
        edge.gain.linearRampToValueAtTime(0, begun + length);
        src.start(begun, 0, length);
        src.level = level;
        src.onended = () => { if (node === src) { node = null; onState(); } };
        node = src;
        onState();
      },
      close() { player.stop(); player.clip = null; ctx.close().catch(() => {}); },
    };
    return player;
  }

  async function findArtists(q) {
    return ((await catalog("search/artist", q, 10)).data || []).filter((x, i) => !i || x.nb_fan >= 100).slice(0, 6).map((x) => ({ id: x.id, name: x.name, fans: x.nb_fan, picture: x.picture_small }));
  }

  window.ResonQuizSongs = { createPool, createPlayer, findArtists };
})();
