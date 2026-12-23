// v3.0: Tipp-Abenteuer (Geschichten), Flieger-Werkstatt, Geheimnisse, Sicherung
const test = require('node:test');
const assert = require('node:assert');
const { load } = require('./helpers');
const stories = () => load(['js/stories.js', 'js/stories2.js', 'js/stories3.js']);
// Wörter, die an jeder Kreuzung etwas Besonderes auslösen: Keine Entscheidung darf so anfangen
const MAGIC = ['abrakadabra', 'simsalabim', 'hokuspokus', 'pizza', 'nein', 'hallo', 'autor'];

test('Jede Geschichte: alle Szenen erreichbar, keine Sackgassen, keine Schleifen, jeder Weg führt zu einem Ende', () => {
  const c = stories(), S = c.get('Stories'), names = new Set();
  assert.strictEqual(S.LIST.length, 12);
  for (const st of S.LIST) {
    const seen = new Set(), ends = new Set();
    const go = (key, depth, flags) => {
      const n = st.nodes[key]; assert.ok(n, `${st.id}: Szene „${key}“ fehlt`); assert.ok(depth < 14, `${st.id}: Schleife bei ${key}`); seen.add(key);
      if (n.end) { ends.add(key); assert.strictEqual(n.c.length, 0, `${st.id}/${key}: Ende mit Auswahl`); return; }
      const open = n.c.filter(x => x.need.every(f => flags.includes(f)) && !x.not.some(f => flags.includes(f)));
      assert.ok(open.length, `${st.id}/${key}: Sackgasse`);
      open.forEach(x => x.to.forEach(t => go(t, depth + 1, [...new Set(flags.concat(x.set))])));
    };
    go(st.start, 0, []);
    assert.deepStrictEqual(Object.keys(st.nodes).filter(k => !seen.has(k)), [], st.id + ': unerreichbar');
    assert.strictEqual(ends.size, st.ends.length, st.id); assert.ok(ends.size >= 10, st.id + ': zu wenige Enden');
    names.add(st.title);
  }
  assert.strictEqual(names.size, 12);
});
test('Geschichten: nur Zeichen der deutschen Tastatur, jede Entscheidung eindeutig tippbar, jedes Ende mit Name und Tipp', () => {
  const S = stories().get('Stories');
  for (const st of S.LIST) for (const [key, n] of Object.entries(st.nodes)) {
    for (const flags of [[], [...new Set(Object.values(st.nodes).flatMap(x => x.c.flatMap(y => y.set)))]]) {
      const t = S.fill(n.t, { name: 'Jonas', freund: 'Kim', flags });
      assert.ok(!/[^A-Za-zÄÖÜäöüß0-9 .,?!:;"'()-]/.test(t), `${st.id}/${key}: Zeichen in „${t.slice(0, 60)}“`);
      assert.ok(!/ {2}|[{}\[\]|]/.test(t) && t === t.trim(), `${st.id}/${key}: Platzhalter oder Leerzeichen`);
      assert.ok(t.length > 80 && t.length < 480, `${st.id}/${key}: Länge ${t.length}`);
    }
    const w = n.c.map(x => x.w.toLowerCase()).concat(n.end ? [] : MAGIC);
    w.forEach((a, i) => w.forEach((b, j) => assert.ok(i === j || !b.startsWith(a), `${st.id}/${key}: „${b}“ beginnt wie „${a}“`)));
    if (n.end) assert.ok(n.end.name && n.end.hint && n.end.icon, `${st.id}/${key}: Ende unvollständig`);
  }
});

const app = () => load(['js/storage.js', 'js/scenery.js', 'js/stories.js', 'js/stories2.js', 'js/stories3.js']);
test('Sicherung: Abenteuer, Werkstatt und Geheimnisse werden geprüft und vereinigt', () => {
  const c = app();
  c.get(`Store.set('story_progress', { schule: { ends: { eins: '2026-01-01T10:00:00.000Z' }, seen: ['start'] } })`);
  c.DATA = { storyProgress: { schule: { ends: { zwei: '2026-02-01T10:00:00.000Z', '<b>': '2026-02-01T10:00:00.000Z', drei: 'kein Datum' }, seen: ['start', 'flur', 5, '<i>'] }, '<x>': { ends: {} } },
    storySaves: { drache: { node: 'waffe', name: 'Mia<script>', freund: 'Kim', flags: ['mut', '<b>'], log: [{ key: 'start', text: 'Hallo', choice: 'los' }, 7] }, insel: { node: 3 } },
    storyOwn: [{ id: 'a1', story: 'schule', end: 'E', text: 'Schluss', date: '2026-02-01T10:00:00.000Z' }, { id: '<b>', text: 'x' }, 'x'], secrets: { ufo: '2026-02-01T10:00:00.000Z', '"><': 'x' }, flightWish: ['🐈', '<img>', 5] };
  c.get(`importV30(DATA, 'merge')`);
  const g = k => JSON.parse(c.get(`JSON.stringify(Store.get('${k}', null))`));
  const p = g('story_progress');
  assert.deepStrictEqual(Object.keys(p), ['schule']); assert.deepStrictEqual(Object.keys(p.schule.ends).sort(), ['eins', 'zwei']); assert.deepStrictEqual(p.schule.seen, ['start', 'flur']);
  const s = g('story_saves'); assert.deepStrictEqual(Object.keys(s), ['drache']); assert.ok(!/[<>]/.test(JSON.stringify(s))); assert.strictEqual(s.drache.log.length, 1);
  assert.strictEqual(g('story_own').length, 1); assert.deepStrictEqual(Object.keys(g('secrets')), ['ufo']); assert.deepStrictEqual(g('flight_wish'), ['🐈']);
});
