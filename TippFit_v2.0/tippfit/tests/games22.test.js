// v22/v23: Rechenlogik des Planeten-Tanzes
const test = require('node:test');
const assert = require('node:assert');
const { load } = require('./helpers');

const c = load(['js/storage.js', 'js/app.js', 'js/games/orbit.js']);
c.get('Orbit');

test('Planeten-Tanz: Rhythmus kommt aus den Winkeln', () => {
  const O = c.get('Orbit');
  // gerade = 1 Schlag, Kurve mit der Drehung = ½, gegen die Drehung = 1½
  const lv = O.parseCustom(JSON.stringify({ bpm: 60, path: [0, 0, 90, 0, 270, 0] }));
  const t = O.build(lv, {});
  const gaps = t.slice(1).map((x, i) => Math.round((x.B - t[i].B) * 100) / 100);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(gaps)), [1, 1, 1.5, 0.5, 0.5, 1.5]);
  assert.strictEqual(t[3].T, 3.5);   // 60 BPM → 1 Schlag = 1 s
});

test('Planeten-Tanz: Wirbel kehrt die Drehrichtung um', () => {
  const O = c.get('Orbit');
  const a = O.build(O.parseCustom('{"bpm":60,"path":[0,0,90,90]}'), {});
  const b = O.build(O.parseCustom('{"bpm":60,"path":[0,"0s",90,90]}'), {});
  assert.strictEqual(a[3].B - a[2].B, 1.5);
  assert.strictEqual(b[3].B - b[2].B, 0.5);
});

test('Planeten-Tanz: alle Level lassen sich bauen, Felder überlappen kaum', () => {
  const O = c.get('Orbit');
  assert.strictEqual(O.LEVELS.length, 35);
  for (const lv of O.LEVELS) {
    const t = O.build(lv, {});
    assert.strictEqual(t.length, lv.n + 1, lv.name);
    for (let i = 1; i < t.length; i++) {
      assert.ok(t[i].T > t[i - 1].T, lv.name + ' Zeit steigt');
      assert.ok(/^[jhfg]$/.test(t[i].key), lv.name + ' Taste ' + t[i].key);
    }
    let overlaps = 0;
    for (let i = 0; i < t.length; i++) for (let k = 0; k < i - 1; k++) if (Math.hypot(t[i].x - t[k].x, t[i].y - t[k].y) < 0.5) overlaps++;
    assert.ok(overlaps <= Math.ceil(lv.n * 0.1), `${lv.name}: ${overlaps} Überlappungen`);
  }
  // Erste Level: reiner Griff j-h-j
  const first = O.build(O.LEVELS[0], {}).slice(1, 7).map(x => x.key).join('');
  assert.strictEqual(first, 'jhjjhj');
  // Tausch-Feld: ab dort f/g
  const sw = O.build(O.LEVELS[23], { keys: 'jhfg', korder: 'jhfg' });
  assert.ok(sw.some(x => x.key === 'f') && sw.some(x => x.key === 'j'));
  // v24: ohne Auswahl nur j/h (auf Tausch-Feldern vertauscht)
  assert.ok(O.build(O.LEVELS[23], {}).slice(1).every(x => x.key === 'j' || x.key === 'h'));
  // ohne Tausch-Paar: j und h werden vertauscht; eigene Tasten r + f
  const own = O.build(O.LEVELS[23], { k1: 'r', k2: 'f', k3: '', k4: '' });
  assert.ok(own.slice(1).every(x => x.key === 'r' || x.key === 'f'));
  const iSwap = own.findIndex(x => x.mod === 'swap');
  assert.ok(iSwap > 0);
  const lv = O.LEVELS[23], letters = lv.w.replace(/\s+/g, '');
  const ch = letters[(iSwap - 1) % letters.length];
  assert.strictEqual(own[iSwap].key, ch === 'j' ? 'f' : 'r', 'nach dem Tausch vertauscht');
});

test('Planeten-Tanz: Editor prüft Eingaben', () => {
  const O = c.get('Orbit');
  assert.throws(() => O.parseCustom('[0, 180, 0, 0]'), /zurück/);
  assert.throws(() => O.parseCustom('[0, 10, 0, 0]'), /Vielfache/);
  assert.strictEqual(O.parseCustom('0 0 90 90 0').path.length, 5);
});

test('Planeten-Tanz: erster Treffer stimmt in jeder Startrichtung', () => {
  const O = c.get('Orbit');
  for (const first of [0, 90, 180, 270, 45]) {
    const lv = O.parseCustom(JSON.stringify({ bpm: 60, path: [first, first, first, first] }));
    const t = O.build(lv, {});
    // der kreisende Planet startet gegenüber der Einflug-Richtung und muss genau zur Zeit T1 über Feld 1 sein
    const p = t[0], ang = (p.inDir + 180 + p.sign * (t[1].T - p.T) / p.d * 180) * Math.PI / 180;
    assert.ok(Math.hypot(p.x + Math.cos(ang) - t[1].x, p.y + Math.sin(ang) - t[1].y) < 1e-6, 'Start ' + first);
  }
  // auch generierte Level mit Kurve am Anfang
  for (const lv of O.LEVELS) {
    const t = O.build(lv, {});
    for (let i = 0; i < 6; i++) {
      const p = t[i], ang = (p.inDir + 180 + p.sign * (t[i + 1].T - p.T) / p.d * 180) * Math.PI / 180;
      assert.ok(Math.hypot(p.x + Math.cos(ang) - t[i + 1].x, p.y + Math.sin(ang) - t[i + 1].y) < 1e-6, lv.name + ' Feld ' + i);
    }
  }
});

test('Planeten-Tanz: Baukasten-Strecken prüfen und bauen', () => {
  const O = c.get('Orbit');
  const tr = O.cleanTrack({ name: '<b>Test</b>', bpm: 300, style: 'xyz', steps: [[1, ''], [0.5, 'swirl'], [1.5, 'fast'], [0.25, ''], [1, 'swap']] });
  assert.strictEqual(tr.name, 'bTest/b'); assert.strictEqual(tr.bpm, 180); assert.strictEqual(tr.style, 'sonne');
  const t = O.build(O.trackLevel(tr), {});
  assert.strictEqual(t.length, 6);
  assert.strictEqual(t[2].mod, 'swirl'); assert.strictEqual(t[3].mod, 'fast');
  const gaps = t.slice(1).map((x, i) => Math.round((x.B - t[i].B) * 100) / 100);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(gaps)), [1, 0.5, 1.5, 0.25, 1]);
  assert.throws(() => O.cleanTrack({ steps: [[1, ''], [3, '']] }), /gibt es nicht/);
  assert.throws(() => O.cleanTrack({ steps: [[1, ''], [1, '']] }), /mindestens 4/);
  // alte Winkel-Strecke aus Version 22 wird umgewandelt
  const old = O.cleanTrack({ name: 'Alt', bpm: 90, path: [0, 0, 90, 90, 0, '0s', 0] });
  assert.strictEqual(old.steps.length, 7);
});

test('Sichern/Einspielen: Planeten-Sterne und eigene Strecken wandern mit, Unsinn nicht', () => {
  const a = load(['js/storage.js', 'js/app.js', 'js/games/orbit.js']);
  a.get(`Store.set('orbit_progress', { 1: { stars: 3, date: '2026-12-01T10:00:00.000Z' }, 2: { stars: 1, date: '2026-12-01T10:00:00.000Z' } });
    Orbit.saveTrack(Orbit.cleanTrack({ id: 'abc', name: 'Meine', bpm: 100, steps: [[1, ''], [1, ''], [0.5, 'swirl'], [1.5, '']] }))`);
  const data = JSON.parse(a.get('JSON.stringify(History.exportData())'));
  data.orbitProgress['999'] = { stars: 3 }; data.orbitProgress.x = { stars: 9 };
  data.orbitTracks.push({ id: 'bad', steps: [[9, '']] });
  const b = load(['js/storage.js', 'js/app.js', 'js/games/orbit.js']);
  b.get(`Store.set('orbit_progress', { 2: { stars: 2, date: '2026-12-02T10:00:00.000Z' } })`);
  b.importData = data;
  b.get('History.importData(importData, "merge")');
  const op = JSON.parse(b.get('JSON.stringify(Store.get("orbit_progress"))'));
  assert.deepStrictEqual(Object.keys(op).sort(), ['1', '2']);
  assert.strictEqual(op['1'].stars, 3); assert.strictEqual(op['2'].stars, 2);
  const tr = JSON.parse(b.get('JSON.stringify(Store.get("orbit_tracks"))'));
  assert.deepStrictEqual(tr.map(x => x.id), ['abc']);
  assert.strictEqual(tr[0].steps[2][1], 'swirl');
});

// v2.4: eigene Lieder im Planeten-Tanz – Felder liegen auf den Schlägen des Lieds, Zeiten stimmen genau
test('Planeten-Tanz: Lied-Level aus einer Takt-Analyse (Tempo-Wechsel, Felder auf dem Bass)', () => {
  const O = c.get('Orbit');
  // 40 Schläge mit 120 BPM, danach 40 Schläge mit 150 BPM; Bass auf jedem Schlag
  const beats = []; let t = 1;
  for (let i = 0; i < 80; i++) { beats.push({ t, s: 1, bass: 1, e: 0.3, z: 0, bpm: i < 40 ? 120 : 150 }); t += i < 40 ? 0.5 : 0.4; }
  const an = { beatLen: (beats[79].t - beats[0].t) / 79, beats, kicks: beats.map(b => ({ t: b.t, s: 1, e: 0.3, z: 0 })), hits: [] };
  for (const diff of ['easy', 'normal', 'hard']) {
    const cfg = { diff, keys: 'jh', korder: 'jh' };
    const lv = O.songLevel({ id: 'ctest1', title: 'Test' }, an, t + 2, cfg);
    const tiles = O.build(lv, cfg);
    assert.ok(tiles.length > 30, diff + ': genug Felder');
    // jede Feldzeit liegt (bis auf Rundung) auf einem Schlag des Lieds
    for (const q of tiles.slice(1)) assert.ok(beats.some(b => Math.abs(b.t - (q.T + lv.offset)) < 0.002), diff + ': Feld auf dem Schlag');
    // der Planet wird im schnellen Teil schneller (kürzere Sekunden pro Schritt)
    const early = tiles.find(q => q.T + lv.offset < 10), late = tiles.find(q => q.T + lv.offset > 30);
    assert.ok(late.d < early.d, diff + ': schneller im zweiten Teil');
    assert.ok(tiles.some(q => q.mod === 'fast'), diff + ': Hasen-Feld beim Tempo-Wechsel');
  }
});

test('Takt-Tasten: Hymnen (nur Melodie) sind gültige Lieder', () => {
  const s = load(['js/songs.js']);
  for (const id of ['deutschland', 'bayern']) {
    const song = s.get(`SONGS.find(x => x.id === '${id}')`);
    assert.ok(song, id);
    const p = s.get(`parseSong(SONGS.find(x => x.id === '${id}'))`);
    assert.ok(p.notes.every(n => n.freq > 0), id + ': alle Noten bekannt');
    const bars = (p.totalBeats - (song.pickup || 0)) / song.beatsPerBar;
    assert.strictEqual(song.chords.split(/\s+/).length, bars, id + ': ein Akkord je Takt');
    assert.ok(song.chords.split(/\s+/).flatMap(b => b.split('_')).every(n => s.get(`!!CHORDS['${n}']`)), id + ': Akkorde bekannt');
  }
});
