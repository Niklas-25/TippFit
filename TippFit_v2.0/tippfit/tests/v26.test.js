// Version 2.6: Quasar 5.1 (Steine aus einzelnen Spuren), Planeten-Tanz-Strecken ohne Überlappung, Standard-Erkennung
const test = require('node:test');
const assert = require('node:assert');
const { load } = require('./helpers');

// Künstliches Lied mit Spuren: ruhiger Anfang (nur Akkorde/Gesang), dann voller Teil mit Schlagzeug in Achteln/Sechzehnteln
function fakeQuasar(bpm = 120, seconds = 64) {
  const bl = 60 / bpm, beats = [], st = { kick: [], snare: [], hat: [], bass: [], keys: [], voc: [] };
  for (let i = 0, t = 0.5; t < seconds - 0.5; i++, t += bl) {
    const loud = t > 16, e = loud ? 0.9 : 0.2;
    beats.push({ t, s: loud ? 1 : 0.4, bass: loud ? 1 : 0.2, e, z: 10, i, m: 0.3, sub: [] });
    if (loud) {
      st.kick.push({ t, s: 1.2, a: 0.5, z: 5.9, d: 0.1 });
      if (i % 2) st.snare.push({ t, s: 1.1, a: 0.4, z: 9, d: 0.1 });
      for (const q of [0.25, 0.5, 0.75]) st.hat.push({ t: t + q * bl, s: 0.9, a: 0.1, z: 13, d: 0.05 });
      st.bass.push({ t: t + 0.5 * bl, s: 1, a: 0.5, z: 6.5, d: 0.2 });
      st.voc.push({ t: t + 0.75 * bl, s: 0.8, a: 0.3, z: 9.5, d: 0.3 });
    }
    st.keys.push({ t, s: loud ? 0.8 : 1, a: loud ? 0.3 : 0.15, z: 8.5, d: bl * 1.8 });
  }
  return { engine: 'v3', v: 'q5', bpm, beatLen: bl, beats, median: 0.8, halfMedian: 0.5, kicks: st.kick, hits: st.snare, notes: [], streams: st, stability: 0.01 };
}

test('Quasar 5.1 ist der neue Standard; alte Nova-4.2-Einstellung wird einmalig umgestellt; ohne KI-Paket kein Quasar 5.2', () => {
  const c = load(['js/storage.js', 'js/songs.js', 'js/songlib.js']);
  assert.strictEqual(c.get('SongLib.globalEngine("rhythm")'), 'quasar51');
  assert.strictEqual(c.get('SongLib.ENGINES.quasar52'), undefined);
  const c2 = load(['js/storage.js']);
  c2.get(`localStorage.setItem(Object.keys(localStorage._map)[0] || 'x', '1')`);
  c2.get(`Store.set('settings', { beatEngine: 'nova42', beatEngineOrbit: 'nova43' })`);
  const st = c2.get('Settings.get()');
  assert.strictEqual(st.beatEngine, 'quasar51');
  assert.strictEqual(st.beatEngineOrbit, 'nova43');   // selbst gewählte andere Version bleibt
  c2.get(`Settings.set({ beatEngine: 'nova42' })`);
  assert.strictEqual(c2.get('Settings.get()').beatEngine, 'nova42');   // danach bleibt eine neue Wahl erhalten
});

test('Quasar-Steine: nie unter 0,1 s gespielt, im Takt, nicht dauernd schnell, mit Zwischentönen deutlich mehr', () => {
  const c = load(['js/storage.js', 'js/songs.js', 'js/songlib.js']);
  c.an = fakeQuasar();
  for (const L of [1, 3, 5, 8, 12]) for (const tempo of [0.6, 0.84, 1.2]) for (const rich of [false, true]) {
    const ev = c.get(`SongLib.events(an, ${L}, 64, { tempo: ${tempo}, rich: ${rich}, holds: true, render: 'quasar51' })`);
    let run = 0, maxRun = 0;
    for (let i = 1; i < ev.length; i++) {
      const g = (ev[i].t - ev[i - 1].t) / tempo;
      assert.ok(g >= 0.1 - 1e-6, `Abstand ${g} bei Level ${L}, Tempo ${tempo}`);
      if (g < 0.18) { run++; maxRun = Math.max(maxRun, run); } else run = 0;
    }
    assert.ok(maxRun <= 4, `zu viele schnelle Steine in Folge (${maxRun})`);
    for (const e of ev) { const f = e.beat % 1; assert.ok([0, 0.25, 0.5, 0.75].some(q => Math.abs(f - q) < 1e-6) || Math.abs(f - 1 / 3) < 1e-6 || Math.abs(f - 2 / 3) < 1e-6, `nicht im Raster: ${e.beat}`); }
  }
  const off = c.get(`SongLib.events(an, 5, 64, { tempo: 0.84, rich: false, render: 'quasar51' })`).length;
  const on = c.get(`SongLib.events(an, 5, 64, { tempo: 0.84, rich: true, render: 'quasar51' })`).length;
  assert.ok(on >= off * 1.25, `Zwischentöne: ${on} statt deutlich mehr als ${off}`);
  // ruhiger Anfang: weniger Steine je Schlag als im vollen Teil
  const ev = c.get(`SongLib.events(an, 5, 64, { tempo: 0.84, rich: true, render: 'quasar51' })`);
  const calm = ev.filter(e => e.t < 16).length / (16 / 0.5), full = ev.filter(e => e.t > 20).length / ((64 - 20) / 0.5);
  assert.ok(calm < full * 0.6, `ruhig ${calm.toFixed(2)} / voll ${full.toFixed(2)} je Schlag`);
  // jedes Ereignis kennt sein Instrument (für „Spuren nach Instrument“)
  assert.ok(ev.every(e => typeof e.inst === 'string'));
});

test('Viele sehr schnelle Folgen → „extrem schwer“', () => {
  const c = load(['js/storage.js', 'js/songs.js', 'js/songlib.js']);
  c.an = fakeQuasar(150, 80);
  const r = c.get(`SongLib.rateInfo(an, 80, 'quasar51')`);
  assert.ok(r.nps >= 3.8, `nps ${r.nps}`);
});

test('Planeten-Tanz Quasar: kein Feld doppelt, wenige Wirbel, Zeiten passen zur Musik', () => {
  const c = load(['js/storage.js', 'js/app.js', 'js/games/orbit.js']);
  c.an = fakeQuasar(128, 120);
  for (const diff of ['easy', 'normal', 'hard']) for (const rate of [1, 1.5]) {
    c.cfgx = { diff, keys: 'jh', korder: 'jh' };
    const lv = c.get(`Orbit.songLevel({ id: 'cq', title: 'Test' }, an, 120, cfgx, { render: 'quasar51', rate: ${rate} })`);
    c.lv = lv;
    const tiles = c.get('Orbit.build(lv, cfgx)');
    for (let i = 0; i < tiles.length; i++) for (let j = i + 2; j < tiles.length; j++)
      assert.ok(Math.hypot(tiles[i].x - tiles[j].x, tiles[i].y - tiles[j].y) > 0.8, `Felder ${i} und ${j} überlappen (${diff}, ${rate})`);
    const sw = tiles.filter(t => t.mod === 'swirl').length;
    assert.ok(sw <= Math.max(2, tiles.length * 0.05), `zu viele Wirbel: ${sw}`);
    // Zeit jedes Feldes = Zeit eines Schlags (oder halben/viertel Schlags) der Musik
    const B = c.an.beats;
    for (const t of tiles.slice(1)) {
      const songT = (t.T + lv.offset) * rate;
      assert.ok(B.some(b => [0, 0.25, 0.5, 0.75].some(q => Math.abs(b.t + q * c.an.beatLen - songT) < 0.002)), `Feld nicht auf dem Takt: ${songT}`);
    }
    // 🐇/🐢 nur bei Sprüngen über 18 %
    tiles.forEach((t, i) => { if (i > 1 && (t.mod === 'fast' || t.mod === 'slow')) assert.ok(Math.abs(Math.log(t.d / tiles[i - 1].d)) > Math.log(1.17)); });
  }
});
