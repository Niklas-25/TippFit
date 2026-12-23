// v2.9: mehrstimmige Sätze mit echten Instrumenten-Tönen für die eingebauten Lieder
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path');
const { load } = require('./helpers');
const KLANG = path.join(__dirname, '..', 'js', 'klang');
const ctx = () => load(['js/songs.js', 'js/arrangements.js', 'js/orchestra.js']);

test('Alle Lieder mit Original-Vorlage haben einen Satz, eigene Stücke nicht', () => {
  const c = ctx();
  const ids = [...c.get('SONGS.filter(x => Klang.has(x)).map(x => x.id)')].sort();
  const own = [...c.get('SONGS.filter(x => !Klang.has(x)).map(x => x.id)')].sort();
  assert.deepStrictEqual(own, ['groove', 'rock', 'turbo']);
  assert.strictEqual(ids.length, 12);
});
test('Sätze: Melodie vollständig, nichts klingt über das Ende hinaus, tiefe Stimmen vorhanden', () => {
  const c = ctx();
  for (const id of c.get('Object.keys(ARRANGE)')) {
    const r = JSON.parse(c.get(`(() => { const s = SONGS.find(x => x.id === '${id}'), p = parseSong(s); return JSON.stringify({ mel: p.notes.map(n => [n.beat, noteToMidi(n.note)]), tot: p.totalBeats, ev: arrangeSong(s).events }); })()`));
    for (const [b, m] of r.mel) assert.ok(r.ev.some(e => Math.abs(e.b - b) < 1e-6 && (e.m - m) % 12 === 0), `${id}: Melodieton bei ${b}`);
    for (const e of r.ev) { assert.ok(e.m > 20 && e.m < 105 && e.v > 0, id); assert.ok(e.b + e.d <= r.tot + 1e-6, `${id}: ${e.i} bei ${e.b} zu lang`); }
    assert.ok(Math.min(...r.ev.map(e => e.m)) <= 48, id + ': tiefe Töne');
  }
});
test('Zu jedem Instrument gibt es eine Klangdatei mit passenden Tönen', () => {
  const c = ctx();
  const used = JSON.parse(c.get('JSON.stringify([...new Set(Object.keys(ARRANGE).flatMap(id => arrangeSong(SONGS.find(x => x.id === id)).events.map(e => e.i)))])'));
  for (const i of used) {
    assert.ok(c.get(`!!Klang.INST['${i}']`), i);
    let data = null;
    new Function('Klang', fs.readFileSync(path.join(KLANG, i + '.js'), 'utf8'))({ add: (n, d) => { assert.strictEqual(n, i); data = d; } });
    assert.ok(data.n.length >= 1 && data.n.every(x => x[0] > 0 && x[1] > 0 && x[2].length > 1000), i);
    if (i === 'bk') continue;
    // kein Ton wird mehr als eine kleine Septime verschoben (sonst klingt er unnatürlich)
    const ms = JSON.parse(c.get(`JSON.stringify([...new Set(Object.keys(ARRANGE).flatMap(id => arrangeSong(SONGS.find(x => x.id === id)).events.filter(e => e.i === '${i}').map(e => e.m)))])`));
    for (const m of ms) assert.ok(Math.min(...data.n.map(x => Math.abs(x[0] - m))) <= 8, `${i}: Ton ${m} zu weit weg`);
  }
});
