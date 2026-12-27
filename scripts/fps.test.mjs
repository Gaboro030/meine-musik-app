// Taktgeber (src/player/fps.js): trifft er auch krumme Zahlen? Mit gestellter
// Uhr, damit der Test nicht von der Last des Rechners abhaengt.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

function messen(limit, hz, fokus = true, hinten = null, monitor = hz) {
  let now = 0, nr = 0;
  const jobs = new Map();
  const add = (at, fn) => (jobs.set(++nr, { at, fn }), nr);
  const sandbox = {
    performance: { now: () => now }, localStorage: { getItem: (k) => (k === "fpsLimit" ? String(limit) : hinten), setItem() {} },
    document: { getElementById: () => null, addEventListener() {}, dispatchEvent() {} }, window: { addEventListener() {} }, CustomEvent: class {},
    matchMedia: () => ({ matches: false }), fensterHatFokus: fokus,
    setInterval() {}, setTimeout: (fn, ms) => add(now + Math.max(1, Math.ceil(ms)), fn), clearTimeout: (i) => jobs.delete(i),
    requestAnimationFrame: (fn) => add((Math.floor(now * hz / 1000 + 1e-6) + 1) * 1000 / hz, () => fn(now)), cancelAnimationFrame: (i) => jobs.delete(i),
  };
  vm.runInNewContext(readFileSync(new URL("../src/player/fps.js", import.meta.url), "utf8") + `;fpsFrame=${hz};fpsRefresh=${monitor};globalThis.p=fpsPacer();`, sandbox);
  jobs.clear();
  let bilder = 0;
  const draw = () => { bilder++; sandbox.p.next(draw); };
  sandbox.p.next(draw);
  while (now < 10000) {
    const [id, job] = [...jobs].sort((a, b) => a[1].at - b[1].at)[0];
    jobs.delete(id);
    now = Math.max(now, job.at);
    job.fn();
  }
  return bilder / 10;
}

test("FPS: trifft runde und krumme Zahlen auf 60, 144 und 165 Hz", () => {
  for (const hz of [60, 144, 165]) for (const fps of [5, 24, 30, 45, 57, 60, 77, 100, 120, 144]) {
    const soll = Math.min(fps, hz), ist = messen(fps, hz);
    assert.ok(Math.abs(ist - soll) <= Math.max(1, soll * 0.03), `${fps} auf ${hz} Hz: ${ist}`);
  }
});
test("FPS: unbegrenzt und zu hohe Zahlen laufen mit der Monitorrate, im Hintergrund 15", () => {
  assert.ok(Math.abs(messen(0, 165) - 165) <= 1);
  assert.ok(Math.abs(messen(999, 165) - 165) <= 1);
  assert.ok(Math.abs(messen(120, 165, false) - 15) <= 1);
  assert.ok(Math.abs(messen(30, 165, false, "60") - 60) <= 1.8); // eigener Wert, darf hoeher sein
});

test("60-Hz-Monitor neben einem mit 165 Hz: nur 60 Bilder", () => {
  assert.ok(Math.abs(messen(0, 165, true, null, 60) - 60) <= 1);
  assert.ok(Math.abs(messen(144, 165, true, null, 60) - 60) <= 1);
});
