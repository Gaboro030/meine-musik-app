// Reson fuer Stream Deck. Verbindet zwei Seiten: die Stream-Deck-Software
// (WebSocket) und Reson auf demselben Rechner (remote.rs). Schluessel und Port
// stehen in Resons remote.json - einzurichten ist hier nichts.
import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

const args = Object.fromEntries(process.argv.slice(2).reduce((out, a, i, all) => (i % 2 ? out : [...out, [a.replace(/^-+/, ""), all[i + 1]]]), []));
const CONFIG = process.env.RESON_REMOTE_FILE || (process.platform === "darwin"
  ? join(homedir(), "Library/Application Support/com.reson.app/remote.json")
  : join(process.env.APPDATA || homedir(), "com.reson.app/remote.json"));

const keys = new Map(); // context -> { id, settings, shown }
let state = {};
let link = null; // { base, key } solange Reson verbunden ist

const deck = new WebSocket("ws://127.0.0.1:" + args.port);
const send = (m) => { if (deck.readyState === 1) deck.send(JSON.stringify(m)); };
deck.onopen = () => { send({ event: args.registerEvent, uuid: args.pluginUUID }); connect(); };
deck.onclose = () => process.exit(0);

/* ---------- Anzeige ---------- */
const ICONS = {
  play: '<path d="M8 5v14l11-7z" fill="C" stroke="none"/>',
  pause: '<path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" fill="C" stroke="none"/>',
  heart: '<path d="M12 20.5S3.5 15.6 3.5 9.4A4.6 4.6 0 0 1 12 6.8a4.6 4.6 0 0 1 8.5 2.6c0 6.2-8.5 11.1-8.5 11.1z" fill="C"/>',
};
const files = {};
async function glyph(id) {
  if (id === "playpause") return state.playing ? ICONS.pause : ICONS.play;
  if (id === "like" && state.on?.like) return ICONS.heart;
  files[id] ??= (await readFile(new URL(`img/${id}.svg`, import.meta.url), "utf8")).replace(/^[^>]*>|<\/svg>\s*$/g, "").replaceAll("#fff", "C");
  return files[id];
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const image = (body, bg = "#17171a") => "data:image/svg+xml;charset=utf8," + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 144 144"><rect width="144" height="144" fill="${bg}"/>${body}</svg>`);

async function picture(k) {
  if (k.id === "cover" && link && /^data:image\/(jpe?g|png|webp)/.test(state.cover || "")) return state.cover;
  const on = link && (k.id === "playpause" ? state.playing : state.on?.[k.id]);
  const accent = /^#[0-9a-f]{6}$/i.test(state.accent || "") ? state.accent : "#f2a93b";
  const color = !link ? "#5b5b62" : on ? accent : "#ffffff";
  const name = k.id === "playlist" && k.settings.playlist;
  const icon = `<g transform="translate(${name ? "45 26) scale(2.25" : "36 36) scale(3"})" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${(await glyph(k.id)).replaceAll('"C"', `"${color}"`)}</g>`;
  const label = name ? `<text x="72" y="118" fill="${color}" font-family="Segoe UI, Helvetica, sans-serif" font-size="20" font-weight="600" text-anchor="middle">${esc(name.length > 12 ? name.slice(0, 11) + "…" : name)}</text>` : "";
  return image(icon + label, on ? "#26262b" : "#17171a");
}

async function paint(context) {
  const k = keys.get(context);
  if (!k) return;
  if (k.id === "volume") {
    const v = Math.round((state.vol || 0) * 100);
    const payload = link ? { title: state.title || "Reson", value: v + " %", indicator: v } : { title: "Reson", value: "–", indicator: 0 };
    const text = JSON.stringify(payload);
    if (k.shown !== text) { k.shown = text; send({ event: "setFeedback", context, payload }); }
    return;
  }
  const img = await picture(k);
  // Nur bei echter Aenderung: Reson meldet auch reine Zeitsprünge.
  if (k.shown !== img) { k.shown = img; send({ event: "setImage", context, payload: { image: img, target: 0 } }); }
}
const paintAll = () => keys.forEach((_, c) => paint(c));

/* ---------- Tasten ---------- */
async function command(context, action, value) {
  try {
    if (!link) throw new Error("keine Verbindung");
    const r = await fetch(link.base + "/api/remote/cmd", {
      method: "POST", headers: { "x-reson-key": link.key, "content-type": "application/json" }, body: JSON.stringify({ action, value }),
    });
    if (!r.ok) throw new Error(String(r.status));
  } catch { send({ event: "showAlert", context }); }
}

deck.onmessage = ({ data }) => {
  const m = JSON.parse(data);
  const id = (m.action || "").replace("com.reson.app.", "");
  const settings = m.payload?.settings || {};
  if (m.event === "willAppear") { keys.set(m.context, { id, settings }); paint(m.context); }
  else if (m.event === "willDisappear") keys.delete(m.context);
  else if (m.event === "didReceiveSettings" && keys.has(m.context)) { keys.get(m.context).settings = settings; paint(m.context); }
  else if (m.event === "sendToPlugin") send({ event: "sendToPropertyInspector", action: m.action, context: m.context, payload: { playlists: link ? state.playlists || [] : [] } });
  else if (m.event === "keyDown") {
    if (id === "playlist") command(m.context, "pl:" + (settings.playlist || ""));
    else command(m.context, id === "cover" ? "playpause" : id);
  }
  else if (m.event === "dialRotate") {
    // Gleich hier mitrechnen: schnelles Drehen kommt schneller als Resons Antwort.
    state.vol = Math.min(1, Math.max(0, (state.vol || 0) + m.payload.ticks * 0.02));
    paint(m.context);
    command(m.context, "volume", state.vol);
  }
  else if (m.event === "dialDown") command(m.context, "mute");
  else if (m.event === "touchTap") command(m.context, "playpause");
};

/* ---------- Verbindung zu Reson, haelt sich selbst am Leben ---------- */
async function connect() {
  for (;;) {
    try {
      const c = JSON.parse(await readFile(CONFIG, "utf8"));
      if (c.enabled && c.port) {
        const base = `http://127.0.0.1:${c.port}`;
        const res = await fetch(base + "/api/remote/events", { headers: { "x-reson-key": c.key } });
        if (res.ok) {
          link = { base, key: c.key };
          let buf = "";
          const dec = new TextDecoder();
          for await (const chunk of res.body) {
            buf += dec.decode(chunk, { stream: true });
            const parts = buf.split("\n\n");
            buf = parts.pop();
            for (const p of parts) {
              const text = p.split("\n").filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trimStart()).join("\n");
              if (text) Object.assign(state, JSON.parse(text));
            }
            paintAll();
          }
        }
      }
    } catch { /* Reson aus - gleich nochmal */ }
    if (link) { link = null; state = {}; paintAll(); }
    await new Promise((r) => setTimeout(r, 3000));
  }
}
