// Version 2.5: Takt-Erkennung je Spiel, Planeten-Tanz-Strecken je Version, Tempo-Stufen, Drop-Suche
const test = require('node:test');
const assert = require('node:assert');
const { load } = require('./helpers');

// Lied mit leisem Anfang (16 Schläge), lautem Teil („Drop“) und ruhigem Schluss
function fakeSong(bpm = 120, seconds = 60) {
  const bl = 60 / bpm, beats = [], kicks = [], hits = [];
  for (let i = 0, t = 0.5; t < seconds - 0.3; i++, t += bl) {
    const loud = t > 24 && t < 44, e = loud ? 0.9 : 0.25;
    beats.push({ t, s: loud ? 1 : 0.5, e, z: 10.5, i, m: 0.3, sub: [{ t: t + bl / 2, q: 0.5, s: loud ? 0.8 : 0.2, m: 0.3, z: 11 }] });
    kicks.push({ t, s: loud ? 1 : 0.6, a: 1, e, z: 9.8 });
    if (loud) hits.push({ t: t + bl / 2, s: 0.9, a: 0.8, e, z: 11.2 });
  }
  return { engine: 'v2', v: 2, bpm, beatLen: bl, beats, median: 0.8, kicks, hits, notes: [] };
}
const cfg = diff => ({ diff, keys: 'jh', korder: 'jh' });

test('Drop-Suche findet den lauten Teil, nicht den Anfang', () => {
  const c = load(['js/storage.js', 'js/songs.js', 'js/songlib.js']);
  const an = fakeSong();
  c.an = an;
  const d = c.get('SongLib.dropAt(an, 60, 12)');
  assert.ok(d.a > 18 && d.a < 26, `Drop bei ${d.a}`);
  assert.ok(Math.abs(d.b - d.a - 12) < 1e-6);
});

test('Takt-Erkennung: Standard ist (seit 2.6) Quasar 5.1, getrennt je Spiel, alte Werte werden umgedeutet', () => {
  const c = load(['js/storage.js', 'js/songs.js', 'js/songlib.js']);
  assert.strictEqual(c.get('SongLib.globalEngine("rhythm")'), 'quasar51');
  c.get(`Settings.set({ beatEngine: 'nova43', beatEngineOrbit: 'pulsar' })`);
  assert.strictEqual(c.get('SongLib.globalEngine("rhythm")'), 'nova43');
  assert.strictEqual(c.get('SongLib.globalEngine("orbit")'), 'pulsar');
  c.get(`Settings.set({ beatEngine: 'v1' })`);
  assert.strictEqual(c.get('SongLib.globalEngine("rhythm")'), 'pulsar');
  const m = { id: 'cabc', eng: { orbit: 'nova43' } };
  c.m = m;
  assert.strictEqual(c.get('SongLib.engineFor(m, "orbit")'), 'nova43');
  assert.strictEqual(c.get('SongLib.engineFor(m, "orbit", "nova41")'), 'nova41');
  assert.strictEqual(c.get('SongLib.engineFor(m, "rhythm", "auto")'), 'pulsar');
});

test('Planeten-Tanz: Pulsar/Nova 4.1 bauen die Strecke wie bisher, 4.2/4.3 anders', () => {
  const c = load(['js/storage.js', 'js/app.js', 'js/games/orbit.js']);
  const O = c.get('Orbit'), an = fakeSong(), meta = { id: 'cabc', title: 'Test' };
  const base = O.songLevel(meta, an, 60, cfg('normal'));
  const v41 = O.songLevel(meta, an, 60, cfg('normal'), { render: 'nova41' });
  const pul = O.songLevel(meta, an, 60, cfg('normal'), { render: 'pulsar' });
  assert.deepStrictEqual(Array.from(v41.r), Array.from(base.r));
  assert.deepStrictEqual(Array.from(pul.ds), Array.from(base.ds));
  const v43 = O.songLevel(meta, an, 60, cfg('normal'), { render: 'nova43' });
  assert.ok(v43.r.some(x => x === 0.75 || x === 1.25), 'Nova 4.3 hat schräge Schritte');
  for (const lv of [v41, v43, O.songLevel(meta, an, 60, cfg('hard'), { render: 'nova42' })]) {
    const tiles = O.build(lv, cfg('normal'));
    for (let i = 1; i < tiles.length; i++) assert.ok(tiles[i].T - tiles[i - 1].T >= 0.2 - 1e-9, 'Felder nicht zu dicht');
  }
});

test('Planeten-Tanz: 150 % Tempo macht alles schneller, aber spielbar', () => {
  const c = load(['js/storage.js', 'js/app.js', 'js/games/orbit.js']);
  const O = c.get('Orbit'), an = fakeSong(140), meta = { id: 'cabc', title: 'Test' };
  const n = O.songLevel(meta, an, 60, cfg('normal'), { render: 'nova42' });
  const f = O.songLevel(meta, an, 60, cfg('normal'), { render: 'nova42', rate: 1.5 });
  assert.strictEqual(f.rate, 1.5);
  const tn = O.build(n, cfg('normal')), tf = O.build(f, cfg('normal'));
  assert.ok(tf[tf.length - 1].T < tn[tn.length - 1].T * 0.75);
  for (let i = 1; i < tf.length; i++) assert.ok(tf[i].T - tf[i - 1].T >= 0.24 - 1e-6, `Abstand ${tf[i].T - tf[i - 1].T}`);
});
