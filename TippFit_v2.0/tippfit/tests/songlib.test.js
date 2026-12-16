// Takt-Tasten: Steine aus der Takt-Analyse eigener Lieder und Schwierigkeits-Bewertung
const test = require('node:test');
const assert = require('node:assert');
const { load } = require('./helpers');

// Künstliche Analyse wie von SongLib.analyze: Schläge im Abstand bl, Bassdrum auf jedem Schlag,
// Snare/Hi-Hat auf jedem halben Schlag (optional mit Störgeräuschen kurz vor dem Schlag)
function fakeAnalysis(bpm, seconds, { offbeats = true, noise = false } = {}) {
  const bl = 60 / bpm, beats = [], kicks = [], hits = [];
  for (let i = 0, t = 0.5; t < seconds - 0.3; i++, t += bl) {
    beats.push({ t, s: 1, e: 0.5, z: 0.3, i, sub: [] });
    // Walzer-Fall: Bass nur auf der 1, auf 2 und 3 nur helle Töne – und kurz davor ein Bass-Geräusch
    if (!noise || i % 3 === 0) kicks.push({ t, s: 1, z: 0.2 });
    else { hits.push({ t, s: 0.7, z: 0.6 }); kicks.push({ t: t - 0.055, s: 0.5, z: 0.2 }); }
    if (offbeats) hits.push({ t: t + bl / 2, s: 0.8, z: 0.6 });
  }
  kicks.sort((a, b) => a.t - b.t); hits.sort((a, b) => a.t - b.t);
  return { v: 5, bpm, beatLen: bl, beats, median: 1, halfMedian: offbeats ? 0.8 : 0.1, kicks, hits, stability: 0 };
}
const ctx = () => load(['js/songs.js', 'js/songlib.js']);

test('Steine liegen genau auf den Anschlägen, nicht auf Störgeräuschen kurz davor', () => {
  const c = ctx();
  const an = fakeAnalysis(150, 30, { noise: true, offbeats: false });
  const ev = c.get('SongLib').events(an, 1, 30, { holds: false });
  assert.ok(ev.length > 20);
  for (const o of ev) {
    const d = Math.min(...an.beats.map(b => Math.abs(b.t - o.t)));
    assert.ok(d < 0.002, `Stein bei ${o.t.toFixed(3)} s liegt ${Math.round(d * 1000)} ms neben dem Schlag`);
  }
});

test('Höhere Level bringen mehr Steine (Zwischentöne), alle im Takt', () => {
  const c = ctx();
  const an = fakeAnalysis(100, 30);
  const n1 = c.get('SongLib').events(an, 1, 30, { holds: false }).length;
  const ev5 = c.get('SongLib').events(an, 5, 30, { holds: false });
  assert.ok(ev5.length > n1 * 1.5, `${ev5.length} vs ${n1}`);
  const bl = an.beatLen;
  for (const o of ev5) { const f = ((o.t - 0.5) / bl) % 0.5; assert.ok(Math.min(f, 0.5 - f) < 0.01); }
});

test('Bewertung: schneller und dichter = schwerer, Stufen passen', () => {
  const c = ctx();
  const r = (bpm, o) => c.get('SongLib').rateInfo(fakeAnalysis(bpm, 60, o), 60);
  const slow = r(70, { offbeats: false }), mid = r(100), fast = r(135), vfast = r(175);
  assert.ok(slow.nps < mid.nps && mid.nps < fast.nps && fast.nps < vfast.nps, JSON.stringify([slow, mid, fast, vfast]));
  assert.strictEqual(slow.bpm, 70);
  const tier = x => c.get('tierOf')(x.nps).label;
  assert.strictEqual(tier(slow), 'leicht');
  assert.strictEqual(tier(vfast), 'extrem schwer');
  assert.notStrictEqual(tier(mid), tier(vfast));
});

test('Bewertung: leere oder kaputte Analyse ergibt einen sicheren Mittelwert', () => {
  const c = ctx();
  assert.strictEqual(c.get('SongLib').rateInfo(null, 10).nps, 1.6);
  assert.strictEqual(c.get('SongLib').rateInfo({ beats: [] }, 10).nps, 1.6);
});
