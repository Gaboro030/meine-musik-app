// "Playlist per Satz" und "Bibliothek aufraeumen": die reinen Funktionen.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const speicher = {};
function laden(datei) {
  const window = {};
  vm.runInNewContext(readFileSync(new URL("../src/" + datei, import.meta.url), "utf8"), { window, document: { addEventListener() {} }, localStorage: { getItem: (k) => speicher[k] ?? null, setItem: (k, v) => { speicher[k] = v; } } });
  return window;
}
const { parse } = laden("satz-playlist.js").ResonSatz;
const { vorschlaege, saeubern } = laden("aufraeumen.js").ResonAufraeumen;
const lib = { artists: ["Kanye West, Ye", "Michael Jackson", "Drake", "Beyoncé", "SZA & Drake", "The Weeknd"], albums: ["Bad", "Thriller"], playlists: ["Meins", "Chill am Abend"], avgMin: 4 };
const P = (s) => JSON.parse(JSON.stringify(parse(s, lib)));
const R = (s) => P(s).rules.map((r) => `${r.f} ${r.op} ${r.v}`.trim()).sort();

test("Satz: Stimmung, Anzahl und Ausschluss", () => {
  const p = P("30 ruhige Songs für nachts, nichts von Kanye");
  assert.equal(p.limit, 30);
  assert.deepEqual(R("30 ruhige Songs für nachts, nichts von Kanye"), ["any not kanye", "energy lte 35"]);
  assert.deepEqual(p.offen, []);
  assert.deepEqual(R("Musik ohne Drake und Michael Jackson"), ["any not michael jackson|drake"]);
  assert.deepEqual(R("keine ruhigen Lieder"), ["energy gte 65"]);
});
test("Satz: Verneinung endet am Komma und bei aber/nur", () => {
  assert.deepEqual(R("nichts von Kanye, aber Beyoncé und Drake"), ["any has beyonce|drake", "any not kanye"]);
  assert.deepEqual(R("ohne Drake, Songs von The Weeknd"), ["any has the weeknd", "any not drake"]);
  assert.deepEqual(R("calm songs without Drake"), ["any not drake", "energy lte 35"]);
});
test("Satz: Gehoert, neu, Laenge, Tempo, Dauer", () => {
  assert.deepEqual(R("lange nicht gehörte Lieblingssongs"), ["lastDays gte 60", "liked yes"]);
  assert.deepEqual(R("Songs die ich noch nie gehört habe"), ["plays lte 0"]);
  assert.deepEqual(R("seit 3 Monaten nicht gehört"), ["lastDays gte 90"]);
  assert.deepEqual(R("aus den letzten 2 Wochen"), ["addedDays lte 14"]);
  assert.deepEqual(R("Lieder über 120 bpm und kürzer als 4 Minuten"), ["bpm gte 120", "minutes lte 4"]);
  assert.equal(P("eine Stunde Workout").limit, 15);
  assert.equal(P("eine halbe Stunde zum Einschlafen").limit, 8);
  assert.equal(P("top 20").limit, 20);
  assert.equal(P("top 20").sort, "plays");
});
test("Satz: Playlist, Album, Zitat und Unverstandenes", () => {
  assert.deepEqual(R("schnelle Songs aus der Playlist Chill am Abend"), ["energy gte 65", "playlist is Chill am Abend"]);
  assert.deepEqual(R("Album Thriller"), ["album has thriller"]);
  assert.deepEqual(R("Songs mit „Love“"), ["any has love"]);
  assert.deepEqual(P("Songs wie im Dschungel").offen, ["dschungel"]);
  assert.equal(P("Songs wie im Dschungel").leer, true);
});

const T = (title, artist, cover = "x") => ({ file: title + ".mp3", title, artist, cover });
const neu = (t, rest = []) => { const v = vorschlaege([{ name: "P", tracks: [t, ...rest] }]).find((x) => x.file === t.file); return v ? JSON.parse(JSON.stringify(v.neu)) : null; };
const kanye = [T("Stronger", "Kanye West"), T("Heartless", "Kanye West")];

test("Aufraeumen: Beiwerk weg, Infos bleiben", () => {
  assert.deepEqual(neu(T("Kanye West - Amazing ft. Young Jeezy", "Kanye West")), { title: "Amazing ft. Young Jeezy" });
  assert.deepEqual(neu(T("Michael Jackson - In the Closet (Official Video - Upscaled)", "Michael Jackson")), { title: "In the Closet" });
  assert.deepEqual(neu(T("The Notorious B.I.G. - Notorious B.I.G. (Official Music Video) [HD Remaster]", "The Notorious B.I.G.")), { title: "Notorious B.I.G." });
  for (const gut of ["Bad (2012 Remaster)", "Rock with You (Single Version)", "P.Y.T. (Pretty Young Thing)", "Alone (Live)", "BULLY (feat. CeeLo Green)", "Rock with You - Single Version", "Video Killed the Radio Star", "Lied (Audio Remix)"])
    assert.equal(neu(T(gut, "Michael Jackson")), null, gut);
});
test("Aufraeumen: Interpret aus dem Titel, Kanalnamen, Schreibweise", () => {
  assert.deepEqual(neu(T("Drake - Hotline Bling", "")), { title: "Hotline Bling", artist: "Drake" });
  assert.deepEqual(neu(T("YE - KING", "Kanye West"), [...kanye, T("All", "Kanye West, Ye")]), { title: "KING" });
  assert.deepEqual(neu(T("Ye - OUT OF MY MIND (MIKE DEAN MIX)", "YeezyCandy"), [T("All", "Kanye West, Ye")]), { title: "OUT OF MY MIND (MIKE DEAN MIX)", artist: "Ye" });
  assert.deepEqual(neu(T("JAŸ-Z, Kanye West - Otis ft. Otis Redding", "Kanye West"), kanye), { title: "Otis ft. Otis Redding", artist: "JAŸ-Z, Kanye West" });
  assert.deepEqual(neu(T("Power", "KanyeWestVEVO")), { artist: "Kanye West" });
  assert.deepEqual(neu(T("Power", "KANYE WEST"), kanye), { artist: "Kanye West" });
});
test("Aufraeumen: Fehlendes wird gemeldet, Sauberes nicht", () => {
  const v = vorschlaege([{ name: "P", tracks: [T("Song", "A", ""), T("track01", "Unbekannter Interpret"), ...kanye] }]);
  assert.deepEqual([...v].map((x) => x.fehlt), ["cover", "artist"]);
});

test("saeubern zeigt saubere Titel, behält das Original und zieht die Songtext-Verschiebung um", () => {
  speicher.lyricsSyncOffsets = JSON.stringify({ "kanyewestvevo::kanye west - amazing (official video)": 0.6 });
  const lib = [{ name: "P", tracks: [
    { file: "a.mp3", title: "Kanye West - Amazing (Official Video)", artist: "KanyeWestVEVO", cover: "x" },
    { file: "b.mp3", title: "Stronger (Remix)", artist: "Kanye West", cover: "x" },
  ] }];
  const [a, b] = saeubern(lib)[0].tracks;
  assert.deepEqual([a.title, a.artist, a.rawTitle, a.rawArtist], ["Amazing", "Kanye West", "Kanye West - Amazing (Official Video)", "KanyeWestVEVO"]);
  assert.deepEqual([b.title, b.rawTitle], ["Stronger (Remix)", undefined]);
  assert.deepEqual(JSON.parse(speicher.lyricsSyncOffsets), { "kanye west::amazing": 0.6 });
});
