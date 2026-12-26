// Version 3.2: fließendes Tempo, selbst spielen, mehr Noten, getrennte Lieder, Landkarten.  Starten:  node --test tests/*.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { load, ROOT } = require('./helpers.js');
const FILES = ['js/storage.js', 'js/data.js', 'js/keyboard.js', 'js/songs.js', 'js/arrangements.js', 'js/klavier.js'];
function game(cfg) {
  const c = load(FILES);
  c.get('var Games = { register(id, def) { this.def = def; } }, SongLib = { playable: () => [], tier: () => null, rate: () => null, engineChoices: () => [] }, Klang = { has: s => !!ARRANGE[s.id] }, Cosmetics = { preview: {} }, App = { onLeave() {} }, Sound = {}');
  c.get(fs.readFileSync(path.join(ROOT, 'js/games/rhythm.js'), 'utf8'));
  c.get('Klavier').LIST.forEach(x => c.get(fs.readFileSync(path.join(ROOT, 'js/noten', x.id + '.js'), 'utf8')));
  c.T = c.get('TF_RHYTHM_TEST'); c.def = c.get('Games.def');
  c.T.set(Object.assign({ holds: true, chords: 'off', rich: false, laenge: 'ganz' }, cfg), { lanes: [...'asdfjklö'], entry: { custom: false }, tiles: [] });
  return c;
}
const build = (c, id) => {
  const piano = id.startsWith('piano:'), song = piano ? c.get('Klavier').get(id.slice(6)) : c.get('SONGS').find(x => x.id === id);
  const arr = piano ? c.get('Klavier').arr(song.id) : c.get('ARRANGE')[id] ? c.get('arrangeSong')(song) : c.get('Klavier').version(song);
  const W = c.T.makeWarp(0.6, 4 / 6000), when = b => 5 + W.at(b * 60 / song.bpm);
  const tiles = c.T.mergeClose(piano ? c.T.tilesForPiano(song, 5, 1, W.at) : c.T.tilesForSynth(song, when, arr)), eps = piano ? 0.046 * song.bpm / 60 : 0.06;
  return { tiles, ev: c.T.shareNotes(c.T.markMelody(song, arr), tiles, eps), when, eps };
};
const ids = c => c.get('SONGS').map(x => x.id).concat(c.get('Klavier').LIST.map(x => 'piano:' + x.id));

test('Fließendes Tempo: Zeit und Stelle passen zusammen, 4 % pro Minute, ohne Zuwachs wie früher', () => {
  const { makeWarp } = game({}).T;
  for (const [T, p] of [[0.6, 4], [0.45, 12], [1.2, 1], [0.9, 0]]) {
    const k = p / 6000, W = makeWarp(T, k); let last = -1;
    for (let u = 0; u < 400; u += 7) { const t = W.at(u); assert.ok(t > last); last = t; assert.ok(Math.abs(T * t + k * t * t / 2 - u) < 1e-6); }
    assert.ok(Math.abs(W.tempo(60) - T - p / 100) < 1e-9);
  }
});
test('Selbst spielen: jeder Stein hat seinen Ton, kein Melodieton läuft von allein, alles genau im Takt', () => {
  for (const rich of [false, true]) {
    const c = game({ rich });
    for (const id of ids(c)) {
      const { tiles, ev, when, eps } = build(c, id), main = tiles.filter(t => !t.chord).sort((a, b) => a.time - b.time);
      assert.ok(main.length > 20, id); assert.ok(rich || /bachc|prelude999/.test(id) || ev.some(e => !e.own),   // die beiden Präludien sind einstimmig
        id + ': Begleitung fehlt');
      main.forEach((t, i) => {
        assert.ok(Math.abs(t.time - when(t.b)) < 0.002, id + ': neben dem Takt'); assert.ok(t.notes && Math.abs(t.notes[0].b - t.b) <= eps + 1e-6, id + ': Stein ohne Ton');
        assert.ok(t.lane >= 0 && t.lane < 8); if (i) assert.ok(t.time - main[i - 1].time > 0.109, id + ': Abstand');
      });
      assert.strictEqual(ev.filter(e => e.mel && !e.own && e.b > main[0].b).length, 0, id + ': Melodieton ohne Stein');   // ein kurzer Auftakt vor dem ersten Stein klingt von allein
    }
  }
});
test('Mehr Noten: Melodie fast vollständig, mit Zwischentönen überall mehr Steine', () => {
  const c = game({}), K = c.get('Klavier'), tierOf = c.get('tierOf'), part = [];
  for (const x of K.LIST) {
    const R = K.onsets(x.id).filter(o => o.r), have = new Set(K.pick(x.id, { level: 1, tempo: 0.6, tier: tierOf(x.nps).tier }).map(o => o.t));
    part.push(R.filter(o => have.has(o.t)).length / R.length);
  }
  assert.ok(part.sort((a, b) => a - b)[part.length >> 1] > 0.85, 'Median ' + part[part.length >> 1]);
  const r = game({ rich: true });
  for (const id of ids(c)) { const a = build(c, id).tiles.length, b = build(r, id).tiles.length; assert.ok(b >= a, `${id}: ${b} statt mehr als ${a}`); if (!id.startsWith('piano:')) assert.ok(b > a, id + ': Zwischentöne ändern nichts'); }
});
test('Lieder getrennt: keine Liste mischt, alte Einstellungen werden übernommen', () => {
  const c = game({}), vals = q => c.T.songChoices(q).map(x => x[0]).filter(v => v !== 'group');
  assert.ok(vals('tippfit').every(v => !v.includes('piano') && !v.startsWith('custom:'))); assert.strictEqual(vals('klavier').filter(v => v.startsWith('piano:')).length, c.get('Klavier').LIST.length);
  const st = { song: 'piano:clair', quelle: 'tippfit', songT: 'all', songP: 'piano', songE: 'own' }; c.T.syncState(st);
  assert.strictEqual(st.quelle, 'klavier'); assert.strictEqual(st.song, 'piano:clair'); st.quelle = 'tippfit'; c.T.syncState(st); assert.strictEqual(st.song, 'all');
  assert.ok(c.def.validate({ quelle: 'eigene' })); assert.strictEqual(c.def.validate({ quelle: 'klavier' }), null);
});
test('Landkarten: jeder Ort hat einen Platz auf dem Blatt, nichts überlappt, Titel und Kompass bleiben frei', () => {
  const c = load(['js/storage.js', 'js/stories.js', 'js/stories2.js', 'js/stories3.js', 'js/storymap.js']), M = c.get('StoryMap');
  for (const st of c.get('Stories').LIST) {
    const P = M.spots(st.id), ks = Object.keys(P); assert.deepStrictEqual(ks.slice().sort(), Object.keys(st.nodes).sort(), st.id);
    ks.forEach((k, i) => {
      const [x, y] = P[k]; assert.ok(x >= 90 && x <= 1105 && y >= 100 && y <= 640, `${st.id}/${k}`); assert.ok(!(x < 530 && y < 165), `${st.id}/${k}: unter dem Titel`); assert.ok(Math.hypot(x - 1082, y - 642) > 98, `${st.id}/${k}: unter dem Kompass`);
      for (const q of ks.slice(i + 1)) assert.ok(Math.hypot(x - P[q][0], y - P[q][1]) > 112, `${st.id}: ${k} und ${q} zu nah`);
    });
    const L = M.T[M.LOOK[st.id]]; L.deco.concat(L.water).forEach(d => assert.ok(M.DRAW[d], d));
    const none = { ends: {}, seen: [], went: [] }; assert.ok(M.roads(st, none).every(r => !r.on));
    const all = { ends: {}, seen: ks, went: ks.flatMap(k => st.nodes[k].c.map((x, i) => k + ':' + i)) }; assert.ok(M.roads(st, all).every(r => r.on));
  }
});
