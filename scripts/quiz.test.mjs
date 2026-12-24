// Musik-Quiz (src/quiz-rules.js): gilt ein Tipp zu Recht, sind Fragen und
// Punkte fair? Die Faelle unter "frueher falsch" sind echte Fehler aus dem
// alten Songless.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const window = {};
vm.runInNewContext(readFileSync(new URL("../src/quiz-rules.js", import.meta.url), "utf8"), { window });
const R = window.ResonQuizRules;
const plain = (x) => JSON.parse(JSON.stringify(x));
const song = (title, artist = "X", more = {}) => ({ title, clean: R.cleanTitle(title, artist), artist, ...more });
const known = (...t) => new Set(t.map((x) => R.tight(x)));

test("frueher falsch: jede Schrift ist erratbar", () => {
  assert.equal(R.judge({ text: "봄날" }, song("봄날", "BTS")), "right");
  assert.equal(R.judge({ text: "夜に駆ける" }, song("夜に駆ける", "YOASOBI")), "right");
  assert.equal(R.judge({ text: "봄날" }, song("불타오르네", "BTS")), "wrong");
});

test("frueher falsch: andere Zahl oder anderer echter Titel ist kein Tippfehler", () => {
  assert.equal(R.judge({ text: "1989" }, song("1999", "Prince"), { tol: 0.26 }), "wrong");
  assert.equal(R.judge({ text: "Hurt" }, song("Hurts", "Emeli Sandé"), { tol: 0.26, known: known("Hurt", "Hurts") }), "wrong");
  assert.equal(R.judge({ text: "Bohemian Rapsody" }, song("Bohemian Rhapsody", "Queen")), "right");
});

test("frueher falsch: Apostrophe und Artikel kosten nichts", () => {
  for (const [a, b] of [["Its My Life", "It's My Life"], ["dont stop me now", "Don’t Stop Me Now"], ["Final Countdown", "The Final Countdown"], ["ASAP Forever", "A$AP Forever"]]) {
    assert.equal(R.judge({ text: a }, song(b), { tol: 0 }), "right", a);
  }
});

test("frueher falsch: Titel werden nicht verstuemmelt", () => {
  for (const [title, artist, want] of [
    ["Sia - Alive", "Sia", "Alive"], ["Oasis - Live Forever", "Oasis", "Live Forever"], ["Artist - Oliver", "Artist", "Oliver"], ["Alive", "Pearl Jam", "Alive"],
    ["The Notorious B.I.G. - Notorious B.I.G. (Official Music Video) [4K]", "The Notorious B.I.G.", "Notorious B.I.G."],
    ["In the End - Remastered 2020", "Linkin Park", "In the End"], ["Umbrella (feat. JAY-Z)", "Rihanna", "Umbrella"], ["(I Can't Get No) Satisfaction", "The Rolling Stones", "(I Can't Get No) Satisfaction"],
    ["Hey Ya! | Official HD Video", "OutKast", "Hey Ya!"], ["÷", "Ed Sheeran", "÷"],
  ]) assert.equal(R.cleanTitle(title, artist), want);
});

test("frueher falsch: gleicher Titel von jemand anderem zaehlt nicht", () => {
  const adele = song("Hello", "Adele");
  assert.equal(R.judge({ text: "Hello", by: "Lionel Richie" }, adele), "wrong");
  assert.equal(R.judge({ text: "Hello", by: "Adele" }, adele), "right");
  assert.equal(R.judge({ text: "hello" }, adele), "right", "selbst getippt reicht der Titel");
  assert.equal(R.judge({ text: "Adele - Hello" }, adele), "right");
  assert.equal(R.judge({ text: "hello adele" }, adele), "right");
});

test("richtiger Interpret, falscher Song wird gemeldet", () => {
  assert.equal(R.judge({ text: "Skyfall", by: "Adele" }, song("Hello", "Adele")), "near");
  assert.equal(R.judge({ text: "adele" }, song("Hello", "Adele")), "near");
  assert.equal(R.judge({ text: "Apache 207" }, song("Roller", "Bausa & Apache 207"), { ask: "artist" }), "right");
  assert.equal(R.judge({ text: "king" }, song("YE - KING", "Kanye West"), { tol: 0 }), "right");
  assert.equal(R.judge({ text: "Garfunkel" }, song("Mrs. Robinson", "Simon and Garfunkel"), { ask: "artist" }), "wrong");
});

test("Hinweise verraten nie die Loesung und kommen nach und nach", () => {
  const s = song("Thriller", "Michael Jackson", { album: "Thriller", year: 1982, genre: "Pop", cover: "c" });
  assert.deepEqual(plain(R.hints(s, 0, R.LEVELS.chill, "title")), []);
  for (let i = 1; i < 6; i++) assert.equal(R.hints(s, i, R.LEVELS.chill, "title").length, i);
  assert.ok(!R.hints(s, 5, R.LEVELS.chill, "title").some((h) => h[1] === "Thriller"));
  assert.deepEqual(plain(R.hints(s, 5, R.LEVELS.chill, "title").at(-1)), ["letters", "T_______"]);
  assert.ok(!R.hints(s, 5, R.LEVELS.chill, "artist").some((h) => h[0] === "artist"));
  assert.equal(R.hints(s, 3, R.LEVELS.hard, "title").length, 0);
});

test("vier verschiedene Antworten, genau eine stimmt", () => {
  const lib = R.unique(["Halo", "HALO (Remastered)", "Halo [Live]", "A", "B", "C"].map((x) => song(x)));
  assert.equal(lib.length, 4);
  for (let i = 0; i < 30; i++) {
    const q = R.options(lib[0], lib);
    assert.equal(new Set(q.options).size, 4);
    assert.equal(q.options[q.answer], "Halo – X");
  }
  assert.equal(R.options(lib[0], lib.slice(0, 3)), null);
});

test("Punkte und eigene Schwierigkeit", () => {
  assert.equal(R.points(0, 15000), 1000);
  assert.equal(R.points(99999, 15000), 500);
  assert.equal(R.stagePoints(0, 6), 1000);
  assert.ok(R.stagePoints(5, 6) > 0);
  assert.deepEqual(plain(R.ranking([{ n: 2, score: 5 }, { n: 1, score: 5 }, { n: 0, score: 9 }])).map((p) => p.n), [0, 1, 2]);
  const lv = R.level({ level: "custom", custom: { tries: 8, first: 10, grow: 3 } });
  assert.equal(lv.lengths.length, 8);
  assert.ok(lv.lengths.every((x) => x <= 30));
});
