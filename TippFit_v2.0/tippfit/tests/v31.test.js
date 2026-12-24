// Version 3.1: Klavierstücke, getippter Text, Wege an den Kreuzungen, Bühnenbilder.  Starten:  node --test tests/
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { load, ROOT } = require('./helpers.js');
const plain = x => JSON.parse(JSON.stringify(x));

// ---------- Klavierstücke ----------
const piano = () => { const c = load(['js/storage.js', 'js/klavier.js']); c.get('Klavier').LIST.forEach(x => c.get(fs.readFileSync(path.join(ROOT, 'js/noten', x.id + '.js'), 'utf8'))); return c.get('Klavier'); };
test('Klavierstücke: jede Notendatei passt zu ihrem Eintrag und nennt Quelle und Lizenz', () => {
  const K = piano(), files = fs.readdirSync(path.join(ROOT, 'js/noten')).filter(f => f.endsWith('.js')), liz = fs.readFileSync(path.join(ROOT, 'js/noten/LIZENZ.txt'), 'utf8');
  assert.deepStrictEqual(files.map(f => f.slice(0, -3)).sort(), plain(K.LIST.map(x => x.id)).sort());
  for (const x of K.LIST) {
    const P = K.piece(x.id);
    assert.strictEqual(P.notes.length, x.n, x.id); assert.ok(Math.abs(P.end - x.len) < 4, `${x.id}: Länge ${P.end} statt ${x.len}`);
    assert.ok(P.notes.every((n, i) => n.m >= 21 && n.m <= 108 && n.d > 0 && n.v > 0 && n.v <= 1 && (!i || n.t >= P.notes[i - 1].t - 1e-6)), x.id + ': Töne');
    assert.ok(/CC0/.test(x.source) && liz.includes(x.title), x.id + ': Quelle');
  }
});
test('Klavierstücke: kein Ton = kein Stein, und die Steine sind nie zu dicht', () => {
  const K = piano();
  for (const x of K.LIST) for (const short of [false, true]) {
    const at = new Set(K.piece(x.id).notes.map(n => n.t.toFixed(5))), cut = short ? K.cutAt(x.id) : Infinity;
    let last = 0;
    for (const level of [1, 5, 10]) {
      const st = K.pick(x.id, { level, short });
      assert.ok(st.length >= 20 && st.length >= last, `${x.id} Level ${level}: ${st.length} Steine`); last = st.length;
      st.forEach((o, i) => { assert.ok(at.has(o.t.toFixed(5)) && o.t < cut, `${x.id}: Stein ohne Ton bei ${o.t}`); if (i) assert.ok(o.t - st[i - 1].t >= 0.169, `${x.id}: Abstand`); });
    }
    const st = K.pick(x.id, { notes: true, short }), right = K.onsets(x.id, short).filter(o => o.r);
    assert.ok(st.every(o => at.has(o.t.toFixed(5)))); const set = new Set(st.map(o => o.t));
    assert.ok(right.every(o => set.has(o.t)), x.id + ': nach Noten fehlt ein Melodieton');
  }
});
test('Nach Noten: gleicher Ton liegt immer auf der gleichen Taste, höher heißt nie weiter links', () => {
  const K = piano(), ms = [60, 64, 67, 72, 60, 64, 76, 79, 81, 60], f = K.pitchLanes(ms, 4);
  const s = [...new Set(ms)].sort((a, b) => a - b).map(f); assert.ok(s.every((l, i) => l >= 0 && l < 4 && (!i || l >= s[i - 1])));
});

// ---------- Getippter Text ----------
const story = () => load(['js/storage.js', 'js/stories.js', 'js/stories2.js', 'js/stories3.js', 'js/storylog.js', 'js/storymap.js']);
test('Getippter Text: verbesserte und falsch gebliebene Stellen werden festgehalten', () => {
  const L = story().get('StoryLog');
  assert.deepStrictEqual(plain(L.inline('Hallo du', { 1: 'e', 5: 'x' }, 8)), ['H', ['f', 'a', 'e'], 'llo', ['f', ' ', 'x'], 'du']);
  assert.deepStrictEqual(plain(L.inline('Hallo', { 2: 'k' }, 2)), ['Ha', ['w', 'k', 'l']]);
  const t = plain(L.below(['Ein', 'Hund', 'bellt', 'laut'], ['Ein', 'Hnud', 'bellt'], [undefined, 'Hn', 'bek'], 'la'));
  assert.deepStrictEqual(t, ['Ein ', ['w', 'Hnud', 'Hund'], ' ', ['f', 'bellt', 'bek'], ' la']);
  assert.deepStrictEqual(plain(L.counts([{ t }])), { chars: 17, fixed: 1, wrong: 1 });
});
test('Getippter Text: gespeicherte Runden werden geprüft, HTML bleibt Text', () => {
  const c = story(), L = c.get('StoryLog');
  assert.strictEqual(L.unpack('kaputt'), null); assert.strictEqual(L.unpack('{}'), null); assert.strictEqual(L.unpack('[3]'), null);
  const r = plain(L.unpack(JSON.stringify([{ n: 1, w: 'Los', k: 1, t: ['a', ['x', 'b'], ['w', '<img>', 'c'], 7] }])));
  assert.deepStrictEqual(r, { scenes: [{ n: 1, w: 'Los', k: 1, z: 0, t: ['a', ['w', '<img>', 'c']] }] });
  if (c.get('typeof escapeHTML') === 'function') assert.ok(!L.html(r.scenes).includes('<img>'));
});

// ---------- Wege und Wegekarte ----------
test('Wege: schon gewählt oder neu, auch bei Spielständen vor 3.1', () => {
  const c = story(), M = c.get('StoryMap'), st = c.get('Stories').get('schule'), first = st.nodes[st.start].c[0].to[0];
  const old = { ends: {}, seen: [st.start, first], went: [] }, neu = { ends: {}, seen: [st.start, first], went: [st.start + ':1'] };
  assert.strictEqual(M.way(st, old, st.start, 0).taken, true); assert.strictEqual(M.way(st, neu, st.start, 0).taken, false); assert.strictEqual(M.way(st, neu, st.start, 1).taken, true);
  assert.match(M.badge(M.way(st, neu, st.start, 0)).text, /neuer Weg/); assert.match(M.badge(M.way(st, neu, st.start, 1)).text, /schon gewählt/);
});
test('Wegekarte: jede Kreuzung ist erreichbar, und jeder Weg lässt sich irgendwann wählen', () => {
  const c = story(), M = c.get('StoryMap');
  for (const st of c.get('Stories').LIST) {
    const all = Object.keys(st.nodes);
    for (const k of all.filter(x => !st.nodes[x].end)) {
      const r = M.path(st, all, k); assert.ok(r, `${st.id}/${k}: kein Weg`);
      let at = st.start, flags = [];
      for (const p of r.steps) { assert.strictEqual(p.key, at); const w = st.nodes[at].c[p.i]; assert.ok(M.openWay(w, flags), `${st.id}/${k}: verschlossener Weg`); flags = flags.concat(w.set); const i = r.steps.indexOf(p), next = i + 1 < r.steps.length ? r.steps[i + 1].key : k; assert.ok(w.to.includes(next)); at = next; }
    }
    const seen = new Set(), taken = new Set(), todo = [[st.start, []]];
    while (todo.length) { const [k, f] = todo.pop(), id = k + f.slice().sort(); if (seen.has(id)) continue; seen.add(id); st.nodes[k].c.forEach((w, i) => { if (!M.openWay(w, f)) return; taken.add(k + i); w.to.forEach(t => todo.push([t, [...new Set(f.concat(w.set))]])); }); }
    assert.strictEqual(taken.size, all.reduce((a, k) => a + st.nodes[k].c.length, 0), st.id + ': ein Weg ist nie wählbar');
  }
});

// ---------- Bühnenbilder ----------
test('Bühne: jede Szene hat ein eigenes Bild, alle Orte und Figuren gibt es', () => {
  const c = load(['js/storage.js', 'js/stories.js', 'js/stories2.js', 'js/stories3.js', ...['stage', 'stagefigures', 'stagefigures2', 'stagefigures3', 'stageplaces', 'stageplaces2', 'stagemap'].map(x => `js/${x}.js`)]);
  const S = c.get('Stage'); let n = 0; const used = new Set();
  for (const st of c.get('Stories').LIST) {
    assert.deepStrictEqual(Object.keys(S.MAP[st.id]).sort(), Object.keys(st.nodes).sort(), st.id);
    for (const k of Object.keys(st.nodes)) {
      const e = S.entry(st.id, k); n++; used.add(e.place); assert.ok(S.PLACES[e.place], `${st.id}/${k}: Ort ${e.place}`);
      e.list.forEach(f => assert.ok(S.FIG[f.name], `${st.id}/${k}: Figur ${f.name}`));
    }
  }
  assert.strictEqual(n, 262); assert.ok(used.size >= 60, used.size + ' Orte');
});

// ---------- Sicherung ----------
test('Sicherung: Wege und Klavier-Bestwerte werden geprüft und vereinigt', () => {
  const c = story(); c.get(`Store.set('piano_best', { clair: { pct: 90, tempo: 80 } }); Store.set('story_progress', { schule: { ends: {}, seen: ['start'], went: ['start:0'] } })`);
  c.DATA = { pianoBest: { clair: { pct: 70, tempo: 110 }, elise2: { pct: 500, tempo: 'x' }, '<b>': { pct: 1 }, x: 3 }, storyProgress: { schule: { ends: {}, seen: ['flur'], went: ['start:1', 'start:0', '<i>:1', 'flur', 4] } } };
  c.get(`importV30(DATA, 'merge')`);
  assert.deepStrictEqual(plain(c.get(`Store.get('piano_best')`)), { clair: { pct: 90, tempo: 110 }, elise2: { pct: 0, tempo: 0 } });
  assert.deepStrictEqual(plain(c.get(`Store.get('story_progress')`)).schule.went, ['start:0', 'start:1']);
  c.get(`History.clear()`); assert.strictEqual(c.get(`Store.get('piano_best', null)`), null);
});
