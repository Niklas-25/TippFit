// Version 3.3: Tempo läuft weiter, Ton bei zu frühem Druck, keine Doppelsteine bei „aus“, bekannte Melodien, Wege.  Starten:  node --test tests/*.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { load, ROOT } = require('./helpers.js');
const plain = x => JSON.parse(JSON.stringify(x));
function game(cfg, st) {
  const c = load(['js/storage.js', 'js/data.js', 'js/keyboard.js', 'js/songs.js', 'js/arrangements.js', 'js/klavier.js']);
  c.get('var Games = { register(id, def) { this.def = def; } }, SongLib = { playable: () => [], tier: () => null, rate: () => null, engineChoices: () => [] }, Klang = { has: s => !!ARRANGE[s.id] }, Cosmetics = { preview: {} }, App = { onLeave() {} }, NOW = 0, Sound = { now: () => NOW }');
  c.get(fs.readFileSync(path.join(ROOT, 'js/games/rhythm.js'), 'utf8'));
  c.T = c.get('TF_RHYTHM_TEST');
  c.T.set(Object.assign({ speed: 'slow', holds: true, chords: 'off', rich: false, laenge: 'ganz' }, cfg), Object.assign({ lanes: [...'asdfjklö'], entry: { custom: false }, tiles: [] }, st));
  return c;
}

test('Tempo: das nächste Lied macht genau dort weiter, wo das letzte aufgehört hat', () => {
  const at = (own, st) => game({}, st).T.levelTempo(own), step = l => { const T = game({}, { level: l }).T; return T.tempoFor(l) - T.tempoFor(l - 1); };
  const start = at(false, { level: 1 }); assert.ok(Math.abs(start - game({}).T.tempoFor(1)) < 1e-9);
  assert.strictEqual(at(false, { level: 2, startT: 1, endT: 1.1234 }), 1.1234);            // 112,34 % bleibt 112,34 %
  assert.strictEqual(at(true, { level: 6, startT: 1.12, endT: 1.215 }), 1.215);            // auch eigene Lieder, auch krumm
  assert.ok(Math.abs(at(false, { level: 3, startT: 0.7, endT: 0.701 }) - 0.7 - step(3)) < 1e-9);   // kurzes Lied: normaler Schritt
  let t = start; for (let l = 2; l < 30; l++) { const n = at(l % 2 === 0, { level: l, startT: t, endT: t + 0.013 * (l % 4) }); assert.ok(n >= t + 0.013 * (l % 4) - 1e-9, 'fällt zurück'); t = n; }
});

test('Zu früh gedrückt: bis 150 ms kommt der Ton an der richtigen Stelle, sonst sofort; zu spät wie immer', () => {
  const played = [], c = game({}), T = c.T, st = { level: 1, counts: { self: 0 }, voice: { when: b => b, eps: 0.06, play: (e, at) => { played.push(at); return () => {}; } } };
  T.set({}, st);
  for (const [now, want] of [[4.9, 5], [4.86, 5], [4.99, 5], [5, 5], [5.08, 5.08], [4.8, 4.8]]) {
    c.get('NOW = ' + now); T.playTile({ b: 5, notes: [{ b: 5, m: 60 }] });
    assert.ok(Math.abs(played.pop() - want) < 1e-9, `gedrückt bei ${now}`);
  }
});

test('„Zwei Tasten gleichzeitig: aus“ heißt aus – auch mit Zwischentönen und bei eigenen Liedern', () => {
  const c = game({ rich: true });
  for (const song of c.get('SONGS')) {
    const arr = c.get('ARRANGE')[song.id] ? c.get('arrangeSong')(song) : c.get('Klavier').version(song);
    const n = c.T.tilesForSynth(song, b => b * 60 / song.bpm, arr).map(t => t.time).sort((a, b) => a - b);
    n.forEach((t, i) => i && assert.ok(t - n[i - 1] > 0.02, `${song.id}: zwei Steine bei ${t}`));
  }
  // eigene Lieder: Quasar meldet gleichzeitige Töne (pair) – bei „aus“ bleibt es bei einem Stein
  const ev = Array.from({ length: 40 }, (_, i) => ({ t: i * 0.5, z: (i % 7) / 7, w: 1, pair: i % 2 ? { z: 0.9 } : null }));
  for (const [chords, want] of [['off', false], ['hands', true]]) {
    const g = game({ rich: true, chords }, { entry: { custom: true, engine: 'quasar54' } }); g.T.pairs = ev; g.get('SongLib.events = () => TF_RHYTHM_TEST.pairs');
    const t = g.T.tilesForAudio({}, 0, 5, 30).map(x => x.time); assert.strictEqual(new Set(t).size < t.length, want, chords);
  }
});

test('Bekannte Melodien: 45 eigene Klaviersätze mit beiden Händen, in Gruppen, alle in der Auswahl', () => {
  const c = game({}), K = c.get('Klavier'), own = K.LIST.filter(x => x.by === 'TippFit'), n = g => K.LIST.filter(x => x.g === g).length;
  assert.strictEqual(own.length, 45); assert.strictEqual(K.LIST.length, 90); assert.strictEqual(new Set(K.LIST.map(x => x.title)).size, 90);
  assert.ok(n('volk') >= 20 && n('fest') >= 7 && n('hit') >= 25);
  own.forEach(x => {
    c.get(fs.readFileSync(path.join(ROOT, 'js/noten', x.id + '.js'), 'utf8')); const P = K.piece(x.id);
    assert.ok(P.end > 45 && P.end < 245, x.id); for (const h of [0, 1]) assert.ok(P.notes.filter(o => o.h === h).length > 40, x.id + ': Hand ' + h);
    assert.ok(/eigens für TippFit/.test(x.source) && !/Mutopia/.test(x.source));
    // Beide Hände bleiben greifbar: nie mehr als 6 Töne je Hand auf einmal
    const at = {}; P.notes.forEach(o => { const k = o.h + '/' + o.q; at[k] = (at[k] || 0) + 1; }); assert.ok(Math.max(...Object.values(at)) <= 6, x.id);
  });
  const list = c.T.songChoices('klavier'); assert.deepStrictEqual(plain(list.filter(x => String(x[0]).startsWith('piano:')).map(x => x[0])).sort(), plain(K.LIST.map(x => 'piano:' + x.id)).sort());
  for (const g of ['hit', 'volk', 'fest']) { c.T.set({ song: 'pgroup:' + g }, {}); assert.strictEqual(c.T.playlist().length, n(g)); }
  c.get("Store.set('piano_best', { mond: { pct: 80, tempo: 60 }, jingle: { pct: 70, tempo: 61.5 }, clair: { pct: 0 } })");
  assert.strictEqual(K.played(), 2); assert.strictEqual(K.played('volk'), 1); assert.strictEqual(K.played('fest'), 1);
});
