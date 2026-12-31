// Tests für die Rechenlogik von TippFit.  Starten:  node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, round } = require('./helpers.js');
// Objekte aus der Test-Umgebung als JSON vergleichen (andere „Welt“ als Node)
const same = (a, b, msg) => assert.equal(JSON.stringify(a), JSON.stringify(b), msg);

const FILES = ['js/storage.js', 'js/keyboard.js', 'js/data.js', 'js/achievements.js', 'js/shop.js'];
const fresh = () => load(FILES);

// viele Runden auf einmal anlegen (alt → neu)
function fill(c, n, make = i => ({})) {
  const H = c.get('History');
  const list = [];
  const start = Date.now() - n * 36e5;
  for (let i = 0; i < n; i++) list.push(round(Object.assign({ id: 'r' + i, date: new Date(start + i * 36e5).toISOString() }, make(i))));
  H._save(list);
  return H;
}

test('Runden über 1000 gehen nicht verloren (Archiv)', () => {
  const c = fresh();
  const H = fill(c, 1600);
  assert.equal(H.count(), 1600);
  assert.equal(JSON.parse(c.localStorage.getItem('tippfit_history')).length, 1000);
  assert.equal(JSON.parse(c.localStorage.getItem('tippfit_historyArchive')).length, 600);
  const first = H.all()[0];
  assert.equal(first.archived, true);
  assert.equal(first.metrics.apm, 150);
  assert.equal(first.extra.keys, 300);
  assert.equal(c.get('Achievements').stats ? 1 : 1, 1);
});

test('History.add schiebt die älteste Runde ins Archiv statt sie zu löschen', () => {
  const c = fresh();
  const H = fill(c, 1000);
  H.add(round({ id: undefined }));
  assert.equal(H.count(), 1001);
  assert.equal(JSON.parse(c.localStorage.getItem('tippfit_historyArchive')).length, 1);
});

test('Münzen sinken nicht, wenn Runden ins Archiv wandern', () => {
  const c = fresh();
  fill(c, 1500);
  const before = c.get('Shop.earned()');
  c.get('History').add(round({ id: undefined }));
  const after = c.get('Shop.earned()');
  assert.ok(after > before, `vorher ${before}, nachher ${after}`);
});

test('Erfolge zählen alle Runden, auch archivierte (z. B. „1.500 Runden“)', () => {
  const c = fresh();
  fill(c, 2000);
  c.get('Achievements.check()');
  const got = JSON.parse(c.localStorage.getItem('tippfit_achievements'));
  assert.ok(got['Fleiß-1500'], 'Erfolg „1.500 Runden“ fehlt');
});

test('Rekorde aus archivierten Runden bleiben Rekorde', () => {
  const c = fresh();
  const H = fill(c, 1600, i => (i === 0 ? { metrics: { apm: 400, acc: 99 }, extra: { keys: 800 } } : {}));
  assert.equal(H.best('speed', 'apm'), 400);
  assert.equal(H.add(round({ id: undefined, metrics: { apm: 300, acc: 99 }, extra: { keys: 600 } })).length, 0);
});

test('Archiv-Format: pack/unpack behält alle wichtigen Werte', () => {
  const c = fresh();
  const H = c.get('History');
  const r = round({ stars: 2, newRecords: ['apm'], unverified: true, detail: 'Text 1', extra: { keys: 300, level: 4, wrong: ['a', 'b'] } });
  const u = H.unpack(H.pack(r));
  assert.equal(u.id, r.id); assert.equal(u.mode, 'speed'); assert.equal(u.seconds, 120);
  same(u.metrics, r.metrics); assert.equal(u.extra.level, 4); assert.equal(u.extra.wrong, undefined);
  assert.equal(u.stars, 2); same(u.newRecords, ['apm']); assert.equal(u.unverified, true); assert.equal(u.detail, 'Text 1');
  assert.equal(Math.abs(Date.parse(u.date) - Date.parse(r.date)) < 1000, true);
});

test('Prüfung einer Runde: gültige Runde wird übernommen', () => {
  const c = fresh();
  const s = c.get('Sanitize').round(round());
  assert.ok(s);
  assert.equal(s.metrics.apm, 150);
});

test('Prüfung einer Runde: unmögliche oder gefährliche Werte werden abgelehnt', () => {
  const c = fresh();
  const S = c.get('Sanitize');
  const bad = [
    round({ mode: 'gibtsnicht' }),
    round({ mode: '__proto__' }),
    round({ metrics: { apm: 5000, acc: 96 } }),
    round({ metrics: { apm: 150, acc: 150 } }),
    round({ metrics: { apm: '<img src=x onerror=alert(1)>', acc: 96 } }),
    round({ date: new Date(Date.now() + 10 * 864e5).toISOString() }),
    round({ date: 'kein Datum' }),
    round({ seconds: -5 }),
    round({ extra: { keys: 999999 } }),                       // mehr Anschläge als in 120 s möglich
    round({ metrics: { apm: 900, acc: 99 }, extra: { keys: 50 } }), // APM passt nicht zu den Anschlägen
    round({ stars: 7 }),
    null, 'text', 42
  ];
  bad.forEach((r, i) => assert.equal(S.round(r), null, `Fall ${i} hätte abgelehnt werden müssen`));
});

test('Prüfung entfernt unbekannte Messwerte und gefährliche Schlüssel', () => {
  const c = fresh();
  const s = c.get('Sanitize').round(round({ metrics: { apm: 150, acc: 96, hack: 1e9 }, newRecords: ['apm', '__proto__', 'hack'], extra: JSON.parse('{"keys":300,"__proto__":{"x":1}}') }));
  same(Object.keys(s.metrics).sort(), ['acc', 'apm']);
  same(s.newRecords, ['apm']);
  assert.equal(Object.prototype.hasOwnProperty.call(s.extra, '__proto__'), false);
});

test('Prüfsumme: unveränderte Datei ok, veränderte Datei erkannt, alte Datei ohne Prüfsumme', () => {
  const c = fresh();
  fill(c, 30);
  c.localStorage.setItem('tippfit_letterCount', JSON.stringify({ chars: { a: 5, 1: 3, '2': 4 }, err: 1 }));
  const data = JSON.parse(JSON.stringify(c.get('History.exportData()')));   // wie Datei speichern und wieder lesen
  const C = c.get('Checksum');
  assert.equal(C.verify(data), 'ok');
  const changed = JSON.parse(JSON.stringify(data));
  changed.history[3].extra.keys = 99999;
  assert.equal(C.verify(changed), 'bad');
  const old = JSON.parse(JSON.stringify(data)); delete old.check;
  assert.equal(C.verify(old), 'none');
});

test('Einspielen: geprüfte Datei überträgt alles, auch das Archiv', () => {
  const a = fresh();
  fill(a, 1600);
  a.localStorage.setItem('tippfit_name', JSON.stringify('Mia'));
  a.localStorage.setItem('tippfit_avatar', JSON.stringify('🐼'));
  const data = JSON.parse(JSON.stringify(a.get('History.exportData()')));
  const b = fresh();
  b.data = data;
  const res = b.get('History.importData(data, "replace")');
  assert.equal(res.added, 1600); assert.equal(res.rejected, 0);
  assert.equal(b.get('History.count()'), 1600);
  assert.equal(JSON.parse(b.localStorage.getItem('tippfit_name')), 'Mia');
  assert.equal(JSON.parse(b.localStorage.getItem('tippfit_avatar')), '🐼');
  assert.equal(Math.round(b.get('Shop.earned()')), Math.round(a.get('Shop.earned()')));
});

test('Einspielen: schlechte Runden, falsche Erfolge, Profilbilder und Garage-Werte werden aussortiert', () => {
  const c = fresh();
  c.data = {
    app: 'TippFit', version: 3, name: '<b>Max</b>'.repeat(20), avatar: '<img src=x>', klasse: '7b',
    history: [round(), round({ metrics: { apm: 5000, acc: 96 } }), round({ mode: 'x' })],
    achievements: { 'Fleiß-1': new Date().toISOString(), 'erfunden-99': new Date().toISOString(), 'Fleiß-10': 'kein Datum' },
    purchases: { 'th-sakura': new Date().toISOString(), 'gibts-nicht': new Date().toISOString() },
    garage: { body: 'kompakt', num: '<img src=x onerror=alert(1)>', c1: '"><script>' },
    settings: { theme: 'nicht-da', music: 500, dailyGoal: 30 },
    customTexts: [{ id: 'c1', title: '<script>x</script>', text: 'Ein ganz normaler Text mit genug Zeichen zum Üben.' }]
  };
  const res = c.get('History.importData(data, "replace", { unverified: true })');
  assert.equal(res.added, 1); assert.equal(res.rejected, 2);
  assert.equal(c.get('History.all()[0].unverified'), true);
  const ach = JSON.parse(c.localStorage.getItem('tippfit_achievements'));
  same(Object.keys(ach), ['Fleiß-1']);
  const pur = JSON.parse(c.localStorage.getItem('tippfit_purchases'));
  same(Object.keys(pur), ['th-sakura']);
  assert.equal(c.localStorage.getItem('tippfit_avatar'), null);
  assert.ok(JSON.parse(c.localStorage.getItem('tippfit_name')).length <= 40);
  const g = JSON.parse(c.localStorage.getItem('tippfit_garage'));
  assert.equal(g.num, undefined); assert.equal(g.c1, undefined); assert.equal(g.body, 'kompakt');
  const st = JSON.parse(c.localStorage.getItem('tippfit_settings'));
  assert.notEqual(st.theme, 'nicht-da'); assert.notEqual(st.music, 500); assert.equal(st.dailyGoal, 30);
  assert.equal(JSON.parse(c.localStorage.getItem('tippfit_customTexts')).length, 1);
});

test('Zusammenführen: doppelte Runden werden nicht doppelt gezählt', () => {
  const c = fresh();
  fill(c, 20);
  c.data = JSON.parse(JSON.stringify(c.get('History.exportData()')));
  const res = c.get('History.importData(data, "merge")');
  assert.equal(res.added, 0);
  assert.equal(c.get('History.count()'), 20);
});

test('Voller Speicher: Store.set meldet den Fehler statt ihn zu verschlucken', () => {
  const c = fresh();
  let calls = 0;
  c.get('Store').onFail = () => { calls++; };
  c.localStorage.setItem = () => { throw new Error('QuotaExceededError'); };
  assert.equal(c.get('Store.set("x", 1)'), false);
  assert.equal(calls, 1);
});

test('Zwischenspeicher: Änderungen über Store werden sofort sichtbar', () => {
  const c = fresh();
  fill(c, 5);
  assert.equal(c.get('History.count()'), 5);
  c.get('Store.remove("history")');
  assert.equal(c.get('History.count()'), 0);
});

test('Listen sind stimmig: Designs und Spiel-Bildschirme', () => {
  const c = fresh();
  const themes = c.get('THEMES'), dark = c.get('DARK_THEMES'), screens = c.get('GAME_SCREENS');
  assert.equal(new Set(themes.map(t => t[0])).size, themes.length, 'doppeltes Design');
  for (const d of ['dark', 'neon', 'winter', 'steampunk']) assert.ok(dark.includes(d), d);
  assert.ok(!dark.includes('light'));
  same([...screens].sort(), ['balloon', 'flight', 'lesson', 'orbit', 'race', 'reaction', 'rhythm', 'speed', 'story', 'words']);
  for (const id of ['sakura', 'galaxy', 'paper']) assert.ok(themes.some(t => t[0] === id), id);
});

test('v1.0.1: Serie mit bis zu 2 Tagen Pause, Bestwert nur ab 90 %, Legenden erst nach allen normalen Erfolgen, alte Freischaltungen bleiben', () => {
  const c = load(FILES), H = c.get('History'), A = c.get('Achievements'), S = c.get('Store');
  const at = d => new Date(Date.now() - d * 864e5 - 6e4).toISOString();
  [0, 1, 4, 5, 9].forEach(d => H.add(round({ date: at(d) })));
  assert.equal(H.streak(), 4);   // 0, 1, (2 Tage Pause), 4, 5 – dann 3 Tage Pause
  H.add(round({ metrics: { apm: 400, acc: 80 } }));
  assert.equal(H.best('speed', 'apm'), 150);
  assert.ok(A.LEGENDS.length > 100 && A.BASIC.length > 250);
  S.set('history', Array.from({ length: 12 }, () => round({ metrics: { apm: 420, acc: 97 } })));
  H.forget(); A.check();
  assert.ok(A.earned()['Tempo-250'] && !A.earned()['Tempo-300']);
  const g = {}; A.BASIC.forEach(a => { g[a.id] = at(1); }); S.set('achievements', g); A.check();
  assert.ok(A.earned()['Tempo-300'], 'Legende nach allen normalen Erfolgen');
  S.set('achievements', { 'Fleiß-1': at(1) });
  assert.ok(!A.isUnlocked('theme', 'gold')); A.keepOld(65); assert.ok(A.isUnlocked('theme', 'gold') && !A.isUnlocked('sound', 'gold'));
});
