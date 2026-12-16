import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { once } from "node:events";
import vm from "node:vm";
import { createParty } from "./test-party.mjs";

test("Tauri fängt nur den lokalen Ereignisstrom ab", () => {
  class SSE {
    static CLOSED = 2;
    constructor(url) { this.url = url; }
  }
  const window = { EventSource: SSE, fetch, __TAURI__: { core: {} } };
  const shim = readFileSync(new URL("../src/tauri-shim.js", import.meta.url), "utf8");
  vm.runInNewContext(shim, { window, document: { addEventListener() {} } });
  assert.equal(new window.EventSource("/api/events") instanceof SSE, false);
  assert.equal(window.EventSource.CLOSED, 2);
  for (const base of ["https://example.trycloudflare.com", "http://127.0.0.1:8799"]) {
    const url = base + "/api/events";
    assert.equal(new window.EventSource(url).url, url);
  }
});

async function host(t) {
  const server = createParty().listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => {
    server.close();
    server.closeAllConnections();
  });
  const base = "http://127.0.0.1:" + server.address().port;
  const get = (path, opts) => fetch(base + path, { signal: AbortSignal.timeout(5000), ...opts });
  const post = async (path, value) => (await get(path, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(value),
  })).json();
  return { get, post };
}

test("CORS, WAV-Dauer und Teilabruf zum Springen", async (t) => {
  const { get } = await host(t);
  const { stream_url: url } = await (await get("/api/party/state")).json();
  const origin = "http://localhost:1420";
  const preflight = await get("/api/party/join", { method: "OPTIONS", headers: { origin } });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("access-control-allow-origin"), origin);
  assert.equal((await get(url, { headers: { origin: "https://example.org" } })).status, 403);
  const audio = await get(url, { headers: { origin, Range: "bytes=0-43" } });
  assert.equal(audio.status, 206);
  assert.equal(audio.headers.get("access-control-allow-origin"), origin);
  const header = Buffer.from(await audio.arrayBuffer());
  assert.equal(header.length, 44);
  assert.equal(header.toString("ascii", 0, 4), "RIFF");
  assert.equal(header.readUInt32LE(40) / header.readUInt32LE(28), 40);
  assert.equal((await get(url, { headers: { Range: "bytes=9000000-" } })).status, 416);
});

test("Join, Heartbeat und neue ID nach Neustart", async (t) => {
  const { post } = await host(t);
  const join = "/api/party/join", ping = "/api/party/heartbeat";
  const { id } = await post(join, { name: "Gast" });
  assert.ok(id);
  assert.equal((await post(join, { id })).id, id);
  assert.ok((await post(ping, { id })).ok);
  await post("/test", { action: "restart" });
  assert.equal((await post(ping, { id })).ok, false);
  assert.notEqual((await post(join, { id })).id, id);
});

test("Pause, Sprung, Titelwechsel und Ende kommen als party_sync", async (t) => {
  const { get, post } = await host(t);
  const response = await get("/api/events");
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  t.after(() => reader.cancel());
  let buffer = "";
  async function until(matches) {
    for (;;) {
      while (!buffer.includes("\n\n")) {
        const { value, done } = await reader.read();
        assert.equal(done, false);
        buffer += value;
      }
      const end = buffer.indexOf("\n\n");
      const message = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      assert.match(message, /^event: party_sync\ndata: /);
      const data = JSON.parse(message.split("data: ")[1]);
      if (matches(data)) return data;
    }
  }
  const first = await until(s => s.playing);
  const change = action => post("/test", { action });
  await change("toggle");
  await until(s => !s.playing);
  await change("voice");
  await until(s => s.position === 8);
  await change("next");
  await until(s => s.stream_url !== first.stream_url);
  await change("end");
  await until(s => !s.active);
});

// Der echte Gast mit vereinfachtem DOM und kontrollierten Netzantworten.
// So müssen wir weder 20 s auf den Heartbeat warten noch einen Tunnel öffnen.
function guestApp() {
  const elements = new Map(), intervals = new Map(), storage = new Map(), streams = [];
  class Element extends EventTarget {
    classList = { add() {}, remove() {}, toggle() {} };
    style = { setProperty() {} };
    closest() { return null; }
    removeAttribute(key) { delete this[key]; }
    getAttribute(key) { return this[key]; }
  }
  class Audio extends Element {
    paused = true;
    currentTime = 0;
    duration = 40;
    readyState = 4;
    async play() { this.paused = false; }
    pause() { this.paused = true; }
    load() {}
  }
  class EventSource extends EventTarget {
    constructor(url) { super(); this.url = url; streams.push(this); }
    send(value) {
      this.dispatchEvent(Object.assign(new Event("party_sync"), { data: JSON.stringify(value) }));
    }
    close() { this.closed = true; }
  }
  const document = new Element();
  document.body = new Element();
  document.getElementById = id => {
    if (!elements.has(id)) elements.set(id, new Element());
    return elements.get(id);
  };
  const context = {
    window: {}, document, Audio, EventSource, AbortController, setTimeout, clearTimeout,
    setInterval(fn, ms) { intervals.set(ms, fn); return ms; },
    clearInterval(ms) { intervals.delete(ms); },
    localStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
  };
  const code = readFileSync(new URL("../src/party-guest.js", import.meta.url), "utf8");
  vm.runInNewContext(code, context);
  return { context, elements, intervals, streams, storage, guest: context.window.ResonPartyGuest };
}
const answer = data => ({ ok: true, json: async () => data });
const link = "https://example.trycloudflare.com/guest";

test("Keine lokalen Gastlinks im normalen Betrieb und keine veralteten Snapshots", async () => {
  const { guest, context, elements, streams } = guestApp();
  context.fetch = async url => answer(url.endsWith("/join") ? { ok: true, id: "a" } : { active: true, updated: 1 });
  await guest.join("http://127.0.0.1:8799/guest");
  assert.equal(guest.active, false);
  await guest.join(link);
  assert.equal(streams[0].url, "https://example.trycloudflare.com/api/events");
  streams[0].send({ active: true, playing: true, title: "Licht", stream_url: "/stream/x/y", updated: 5 });
  streams[0].send({ active: false, updated: 3 });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements.get("pgTitle").textContent, "Licht");
  assert.equal(guest.playing, true);
  streams[0].send({ active: true, playing: false, updated: 6 });
  assert.equal(guest.playing, false);
  await guest.join(link);
  assert.ok(streams[0].closed);
  streams[0].send({ active: false, updated: 7 });
  assert.equal(guest.active, true);
  guest.leave(true);
});

test("Der Gast nutzt die neue ID und respektiert einen Ausschluss", async () => {
  const { guest, context, intervals, streams, storage } = guestApp();
  const ids = [], requests = [];
  context.fetch = async (url, opts) => {
    if (url.endsWith("/join")) {
      ids.push("gast-" + ids.length);
      return answer({ ok: true, id: ids.at(-1) });
    }
    if (url.endsWith("/heartbeat")) {
      requests.push(JSON.parse(opts.body).id);
      return answer({ ok: false, kicked: requests.length > 1 });
    }
    return answer({ active: true });
  };
  await guest.join(link);
  await intervals.get(20000)();
  assert.equal(storage.get("partyGuestId"), "gast-1");
  await intervals.get(20000)();
  assert.deepEqual(requests, ["gast-0", "gast-1"]);
  assert.equal(ids.length, 2);
  assert.equal(guest.active, false);
  assert.equal(intervals.size, 0);
  assert.ok(streams[0].closed);
});
