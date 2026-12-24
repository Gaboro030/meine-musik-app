// Leistungstest: startet die Oberflaeche mit Testdaten in einem unsichtbaren
// Chrome, spielt Musik und prueft, ob irgendwo unnoetig viel gezeichnet wird.
//
//   npm run test:leistung
//
// Gezaehlt werden Stil-Neuberechnungen und Layouts pro Sekunde, nicht CPU-
// Prozente: die haengen vom Rechner ab, die Anzahl nicht. Die Oberflaeche
// zeichnet mit 30 Bildern/s. Laeuft irgendwo ein CSS-Uebergang oder eine
// zweite Schleife mit voller Monitorrate mit, verdoppelt sich die Zahl - genau
// so entstand die hohe Last auf der Buehne und beim Songtext (bis 0.6.1.1).
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createParty } from "./test-party.mjs";

const GRENZEN = {
  //                 Stil/s  Layout/s
  "Startseite":      [50, 40],
  "Songtext":        [55, 40],
  "Bühne":           [70, 65],
  "Alle Lichter":    [55, 40],
  "Pausiert":        [6, 6],
};
const HEAP_MAX_MB = 15; // nach dem Aufraeumen des Speichers
const WACHSTUM_MAX_MB = 3; // nach 40 Songwechseln

const chrome = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].find((p) => p && existsSync(p));
if (!chrome) { console.error("Kein Chrome gefunden (CHROME_PATH setzen)."); process.exit(2); }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profil = mkdtempSync(join(tmpdir(), "reson-leistung-"));
const party = createParty().listen(8799, "127.0.0.1");
const server = spawn(process.execPath, ["scripts/dev-server.mjs"], { stdio: "ignore", env: { ...process.env, RESON_LOOPBACK: "1" } });
const browser = spawn(chrome, [
  "--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profil}`, "--no-first-run", "--mute-audio",
  "--autoplay-policy=no-user-gesture-required", "--window-size=1600,900", ...(process.env.CI ? ["--no-sandbox"] : []), "about:blank",
], { stdio: ["ignore", "ignore", "pipe"] });

let fertig = false;
async function ende(code) {
  if (fertig) return;
  fertig = true;
  browser.kill(); server.kill(); party.close(); party.closeAllConnections();
  await sleep(600);
  try { rmSync(profil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* Temp-Ordner, raeumt das System auf */ }
  process.exit(code);
}
// Auch bei einem Abbruch Browser und Server beenden.
process.on("exit", () => { browser.kill(); server.kill(); });

const ws = await new Promise((ok, nein) => {
  let puffer = "";
  browser.stderr.on("data", (d) => { puffer += d; const m = /DevTools listening on (ws:\S+)/.exec(puffer); if (m) ok(m[1]); });
  setTimeout(() => nein(new Error("Chrome startet nicht: " + puffer.slice(-400))), 20000).unref();
});
const port = new URL(ws).port;
for (let i = 0; ; i++) {
  if (await fetch("http://127.0.0.1:1420/").then((r) => r.ok, () => false)) break;
  if (i > 50) throw new Error("Dev-Server antwortet nicht");
  await sleep(100);
}
const seite = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page");
const sock = new WebSocket(seite.webSocketDebuggerUrl);
await new Promise((r) => (sock.onopen = r));
let nr = 0;
const offen = new Map(), fehlerliste = [];
sock.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id) offen.get(m.id)?.(m);
  else if (m.method === "Runtime.exceptionThrown") fehlerliste.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
};
const send = (method, params = {}) => new Promise((r) => { offen.set(++nr, r); sock.send(JSON.stringify({ id: nr, method, params })); });
const js = async (code) => {
  const r = await send("Runtime.evaluate", { expression: `(async()=>{${code}})()`, awaitPromise: true, returnByValue: true });
  if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description);
  return r.result.result.value;
};
const zahlen = async () => Object.fromEntries((await send("Performance.getMetrics")).result.metrics.map((m) => [m.name, m.value]));

await send("Runtime.enable"); await send("Performance.enable"); await send("Page.enable");
const URL_APP = "http://localhost:1420/?mock&party";
await send("Page.navigate", { url: URL_APP });
await sleep(2000);
// Die teuersten ueblichen Einstellungen
await js(`const s=(k,v)=>localStorage.setItem(k,typeof v==="string"?v:JSON.stringify(v));
  s("fpsLimit","30"); s("progressBeatGlow","1"); s("glowEnabled","1");
  s("resonStage",{delay:0,pulse:55,lyrics:true,light:true,spectrum:true});
  s("musicLight",{on:true,places:["mouse","glow"],color:"rainbow",source:"beat",strength:100,lyrics:true});
  s("playerStyle",{line:"squiggle",color:"rainbow",thick:"thick",knob:"glow",bg:"beat",anim:{coverBeat:true,edgeGlow:true,playPulse:true}});`);
await send("Page.navigate", { url: URL_APP });
await sleep(2500);
const warten = async (was, code) => {
  for (let i = 0; i < 75; i++) { if (await js(`return ${code}`)) return; await sleep(200); }
  throw new Error(was + " - Messung waere wertlos: " + await js(`return JSON.stringify({pause:audioEl.paused,zeit:audioEl.currentTime,fehler:audioEl.error&&audioEl.error.message,titel:library.length})`) + " " + fehlerliste.join(" "));
};
await warten("Bibliothek laedt nicht", `typeof library !== "undefined" && library.length > 0`);
await js(`playTrackIn(0,0)`);
await warten("Musik spielt nicht", `!audioEl.paused && audioEl.currentTime > 1`);

let schlecht = 0;
async function messen(name) {
  const a = await zahlen(), t0 = Date.now();
  await sleep(3000);
  const b = await zahlen(), d = (Date.now() - t0) / 1000;
  const stil = (b.RecalcStyleCount - a.RecalcStyleCount) / d, layout = (b.LayoutCount - a.LayoutCount) / d, last = ((b.TaskDuration - a.TaskDuration) / d) * 100;
  const [gs, gl] = GRENZEN[name], ok = stil <= gs && layout <= gl;
  if (!ok) schlecht++;
  console.log(`${ok ? "ok    " : "ZU VIEL"} ${name.padEnd(13)} Stil ${stil.toFixed(0).padStart(4)}/s (max ${gs})   Layout ${layout.toFixed(0).padStart(4)}/s (max ${gl})   Hauptthread ${last.toFixed(0)} %`);
}
await messen("Startseite");
await js(`openLyrics()`); await sleep(1200); await messen("Songtext"); await js(`closeLyrics()`);
await js(`document.querySelector("[data-stage-open]").click()`); await sleep(1500);
if (!(await js(`return ResonStage.active`))) throw new Error("Buehne ging nicht auf");
await messen("Bühne"); await js(`ResonStage.close()`); await sleep(600);
await js(`ResonMusicLight.setSettings({places:ResonMusicLight.options.places.map((p)=>Array.isArray(p)?p[0]:p.id||p)}); if(ResonMusicLight.settings.places.length<4) throw new Error("Lichter nicht an")`); await sleep(500); await messen("Alle Lichter");

const heap = async () => { await send("HeapProfiler.collectGarbage"); await sleep(200); return (await zahlen()).JSHeapUsedSize / 1048576; };
for (let i = 0; i < 5; i++) { await js(`nextTrack()`); await sleep(100); } // erst warmlaufen
const vorher = await heap();
for (let i = 0; i < 40; i++) { await js(`nextTrack()`); await sleep(60); }
await sleep(800);
const nachher = await heap();
const speicherOk = nachher <= HEAP_MAX_MB && nachher - vorher <= WACHSTUM_MAX_MB;
if (!speicherOk) schlecht++;
console.log(`${speicherOk ? "ok    " : "ZU VIEL"} Speicher      ${nachher.toFixed(1)} MB (max ${HEAP_MAX_MB}), nach 40 Songwechseln ${(nachher - vorher).toFixed(1)} MB mehr (max ${WACHSTUM_MAX_MB})`);

await js(`audioEl.pause()`); await sleep(2500); await messen("Pausiert");

if (fehlerliste.length) { schlecht++; console.log("FEHLER in der Oberflaeche:\n  " + [...new Set(fehlerliste)].join("\n  ")); }
console.log(schlecht ? `\n${schlecht} Problem(e) gefunden.` : "\nLeistung in Ordnung.");
await ende(schlecht ? 1 : 0);
