// Version 2.7.1: „Ersetzen“ lässt nichts vom alten Konto übrig, Tastendaten, Abschrift im Profil, Texte ohne Zeilenumbruch
const test = require('node:test');
const assert = require('node:assert');
const { load, round } = require('./helpers');

const FILES = ['js/storage.js', 'js/data.js', 'js/texts-long.js', 'js/keyboard.js', 'js/keystats.js', 'js/exam.js'];
const file = (c, over) => Object.assign({ app: 'TippFit', version: 4, history: [round({ id: 'neu1' })], name: 'Kind B', settings: {}, customTexts: [] }, over);

function childA() {
  const c = load(FILES);
  c.get(`CustomTexts.add('Geheim', 'Ein eigener Text von Kind A, lang genug.', '');
    Store.set('song_best', { cabc123: { rhythm: { pct: 99, score: 1 } } });
    Store.set('orbit_songprog', { cabc123: { stars: 3 } });
    Store.set('setup_speed', { duration: '600' });
    for (let i = 0; i < 200; i++) KeyStats.key('speed', 'a', i % 4 ? 'a' : 's');`);
  return c;
}

test('Konto ersetzen: vom alten Stand bleibt nichts übrig', () => {
  const c = childA();
  c.data = file(c);
  c.get(`History.importData(data, 'replace')`);
  assert.strictEqual(c.get('CustomTexts.list().length'), 0);
  assert.strictEqual(c.get(`Store.get('song_best', null)`), null);
  assert.strictEqual(c.get(`Store.get('orbit_songprog', null)`), null);
  assert.strictEqual(c.get(`Store.get('setup_speed', null)`), null);
  assert.strictEqual(c.get('KeyStats.analyze().total'), 0);
  c.get(`KeyStats.key('speed', 'x', 'x'); KeyStats.save();`);   // der nächste Anschlag darf die alten Daten nicht zurückholen
  assert.strictEqual(c.get(`Object.keys(Store.get('keystats', {}).keys).join()`), 'x');
});

test('Zusammenführen: eigene Texte und Tastendaten bleiben', () => {
  const c = childA();
  c.data = file(c);
  c.get(`History.importData(data, 'merge')`);
  assert.strictEqual(c.get('CustomTexts.list().length'), 1);
  assert.strictEqual(Math.round(c.get('KeyStats.analyze().total')), 200);
});

test('Texte zum Abschreiben haben keinen Zeilenumbruch', () => {
  const c = load(FILES);
  assert.ok(c.get(`TEXTS.every(t => !/[\\n\\r\\t]/.test(t.text) && !/  /.test(t.text))`));
  c.get(`CustomTexts.add('Mit Enter', 'Erste Zeile\\r\\nzweite Zeile\\n\\ndritte Zeile', '')`);
  assert.strictEqual(c.get('CustomTexts.list()[0].text'), 'Erste Zeile zweite Zeile dritte Zeile');
});
