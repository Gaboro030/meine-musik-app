// Kleiner lokaler Gastgeber für den echten Gast-Player. Kein Zugriff auf die Musikbibliothek.
import http from "node:http";
import { randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";

const seconds = 40;
const origin = "http://localhost:1420";

function makeTrack() {
  const hz = 44100;
  const wav = Buffer.alloc(44 + seconds * hz * 2);
  wav.write("RIFF");
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(hz, 24);
  wav.writeUInt32LE(hz * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(wav.length - 44, 40);
  let seed = 113, phase = 0, prev = 0;
  for (let i = 0; i < seconds * hz; i++) {
    const t = i / hz;
    const k = t % 0.5;
    const kick = Math.sin(2 * Math.PI * (53 * k + 1.7 * (1 - Math.exp(-60 * k)))) * Math.exp(-15 * k);
    seed = (1664525 * seed + 1013904223) >>> 0;
    const noise = seed / 4294967296;
    const hat = (noise - prev) * Math.exp(-54 * ((t + 0.125) % 0.25));
    prev = noise;
    // Harmonische Stimme mit Vibrato in zwei Fenstern, dazwischen nur Schlagzeug.
    let voice = 0;
    if ((t >= 8 && t < 20) || t >= 28) {
      phase += 2 * Math.PI * ([220, 261.63, 329.63, 293.66][Math.floor(t) % 4] + 3 * Math.sin(t * 32)) / hz;
      const env = Math.min(1, (t % 1) * 12, (1 - t % 1) * 5);
      voice = (Math.sin(phase) + 0.6 * Math.sin(phase * 3) + 0.3 * Math.sin(phase * 5)) * env;
    }
    wav.writeInt16LE(Math.round(11200 * kick + 5200 * hat + 6600 * voice), 44 + i * 2);
  }
  return wav;
}

function stream(req, res, wav) {
  const range = req.headers.range;
  const match = /^bytes=(\d+)-(\d*)$/.exec(range);
  const start = match ? Number(match[1]) : 0;
  const end = match?.[2] ? Math.min(Number(match[2]), wav.length - 1) : wav.length - 1;
  if ((range && !match) || start > end) {
    res.writeHead(416, { "Content-Range": "bytes */" + wav.length }).end();
    return;
  }
  res.writeHead(match ? 206 : 200, {
    "Content-Type": "audio/wav", "Accept-Ranges": "bytes", "Content-Length": end - start + 1,
    ...(match && { "Content-Range": `bytes ${start}-${end}/${wav.length}` }),
  });
  res.end(wav.subarray(start, end + 1));
}

export function createParty() {
  const wav = makeTrack();
  const events = new Set(), guests = new Set();
  let active = true, playing = true, track = 0, offset = 0, since = performance.now();
  const position = () => (offset + (playing ? (performance.now() - since) / 1000 : 0)) % seconds;
  const snapshot = () => ({
    active, playing, position: position(), updated: Date.now() / 1000,
    file: track + ".wav", playlist: "Reson", artist: "Reson", title: track ? "Nachthimmel" : "Lichtprobe",
    stream_url: "/stream/Reson/" + track + ".wav", cover: null,
  });
  function publish() {
    const message = "event: party_sync\ndata: " + JSON.stringify(snapshot()) + "\n\n";
    for (const client of events) client.write(message);
  }

  const server = http.createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    if (req.headers.origin && req.headers.origin !== origin) return res.writeHead(403).end();
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Range");
    res.setHeader("Access-Control-Expose-Headers", "Content-Range, Accept-Ranges, Content-Length");
    if (req.method === "OPTIONS") return res.writeHead(204).end();
    const json = (value) => res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(value));
    const path = req.url.split("?")[0];
    if (req.method === "GET" || req.method === "HEAD") {
      if (/^\/stream\/Reson\/[01]\.wav$/.test(path)) return stream(req, res, wav);
      if (path === "/api/party/state") return json(snapshot());
      if (path === "/api/events") {
        res.writeHead(200, { "Content-Type": "text/event-stream", "Connection": "keep-alive" });
        res.write("event: party_sync\ndata: " + JSON.stringify(snapshot()) + "\n\n");
        events.add(res);
        res.on("close", () => events.delete(res));
        return;
      }
    }
    if (req.method === "POST") {
      let body = "";
      try {
        for await (const chunk of req) {
          body += chunk;
          if (body.length > 4096) return res.writeHead(413).end();
        }
        body = JSON.parse(body);
        if (!body || typeof body !== "object") throw new Error();
      } catch { return res.writeHead(400).end(); }
      if (path === "/api/party/join") {
        const id = guests.has(body.id) ? body.id : randomUUID();
        guests.add(id);
        return json({ ok: true, id });
      }
      if (path === "/api/party/heartbeat") return json({ ok: guests.has(body.id) });
      if (path === "/test") {
        offset = position();
        since = performance.now();
        switch (body.action) {
          case "toggle": playing = !playing; break;
          case "voice": offset = 8; break;
          case "next": track = 1 - track; offset = 0; break;
          case "end": active = false; playing = false; break;
          case "restart": guests.clear(); active = playing = true; offset = 0; break;
          default: return res.writeHead(400).end();
        }
        publish();
        return json(snapshot());
      }
    }
    res.writeHead(404).end();
  });
  const timer = setInterval(publish, 2000);
  timer.unref();
  server.on("close", () => clearInterval(timer));
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  createParty().listen(8799, "127.0.0.1", () => console.log("Test-Party auf 127.0.0.1:8799"));
  process.env.RESON_LOOPBACK = "1";
  await import("./dev-server.mjs");
  console.log("Mithören testen: http://localhost:1420/?mock&party");
}
