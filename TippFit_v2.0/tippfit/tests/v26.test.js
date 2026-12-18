// Version 2.6/2.7: Quasar (seit 2.7: 5.3 – Steine nur auf echten Tönen), Planeten-Tanz-Strecken ohne Überlappung, Standard-Erkennung
const test = require('node:test');
const assert = require('node:assert');
const { load } = require('./helpers');

// Künstliches Lied (wie es Quasar 5.3 liefert): ruhiger Anfang (nur Akkorde), dann voller Teil mit Schlagzeug in
// Achteln/Sechzehnteln. Dazu ein paar unsichere „Anschläge“ (p klein, neben dem Raster) – darauf darf nie ein Stein liegen.
function fakeQuasar(bpm = 120, seconds = 64) {
  const bl = 60 / bpm, beats = [], st = { kick: [], snare: [], hat: [], bass: [], keys: [], voc: [] }, onsets = [];
  const on = (t, p, x, a, lo, hi, z) => onsets.push({ t, p, x, a, lo, mi: Math.max(0, 1 - lo - hi), hi, z });
  for (let i = 0, t = 0.5; t < seconds - 0.5; i++, t += bl) {
    const loud = t > 16, e = loud ? 0.9 : 0.2;
    beats.push({ t, s: loud ? 1 : 0.4, bass: loud ? 1 : 0.2, e, z: 10, i, m: 0.3, sub: [] });
    if (loud) {
      st.kick.push({ t, s: 1.2, a: 0.5, z: 5.9, d: 0.1 }); on(t, 0.98, 2.4, 0.9, 0.8, 0.05, 5.9 + (i % 4) * 0.4);
      if (i % 2) { st.snare.push({ t, s: 1.1, a: 0.4, z: 9, d: 0.1 }); }
      for (const q of [0.25, 0.5, 0.75]) { st.hat.push({ t: t + q * bl, s: 0.9, a: 0.1, z: 13, d: 0.05 }); if (q !== 0.5) on(t + q * bl, 0.82, 1.0, 0.25, 0.05, 0.7, 13); }
      st.bass.push({ t: t + 0.5 * bl, s: 1, a: 0.5, z: 6.5, d: 0.2 }); on(t + 0.5 * bl, 0.93, 1.6, 0.6, 0.7, 0.1, 6.5 + (i % 3) * 0.3);
      st.voc.push({ t: t + 0.75 * bl, s: 0.8, a: 0.3, z: 9.5, d: 0.3 });
    } else on(t, 0.9, 1.3, 0.35, 0.2, 0.2, 8.5 + (i % 4) * 0.3);
    st.keys.push({ t, s: loud ? 0.8 : 1, a: loud ? 0.3 : 0.15, z: 8.5, d: bl * 1.8 });
    if (i % 5 === 2) on(t + 0.4 * bl, 0.35, 0.6, 0.2, 0.3, 0.3, 9);   // unsicher und neben dem Raster
  }
  onsets.sort((a, b) => a.t - b.t);
  const n = Math.ceil(seconds * 10), env = { fps: 10, e: [], lo: [], fl: [], ch: [] };
  for (let k = 0; k < n; k++) { const t = k / 10, loud = t > 16; env.e.push(loud ? 0.9 : 0.2); env.lo.push(loud ? 80 : 8); env.fl.push(loud ? 0.4 : 0.1); env.ch.push(new Array(12).fill(0.1)); }
  return { engine: 'v3', v: 'q5.3', bpm, beatLen: bl, beats, median: 0.8, halfMedian: 0.5, kicks: st.kick, hits: st.snare, notes: [], streams: st, onsets, env, bar0: 0, stability: 0.01 };
}

test('Quasar 5.3 ist der Standard; alte Nova-4.2-Einstellung wird einmalig umgestellt; Quasar 5.1/5.2 gibt es nicht mehr', () => {
  const c = load(['js/storage.js', 'js/songs.js', 'js/songlib.js']);
  assert.strictEqual(c.get('SongLib.globalEngine("rhythm")'), 'quasar53');
  assert.strictEqual(c.get('SongLib.ENGINES.quasar52'), undefined);
  assert.strictEqual(c.get('SongLib.ENGINES.quasar51'), undefined);
  const c2 = load(['js/storage.js']);
  c2.get(`localStorage.setItem(Object.keys(localStorage._map)[0] || 'x', '1')`);
  c2.get(`Store.set('settings', { beatEngine: 'nova42', beatEngineOrbit: 'nova43' })`);
  const st = c2.get('Settings.get()');
  assert.strictEqual(st.beatEngine, 'quasar53');
  assert.strictEqual(st.beatEngineOrbit, 'nova43');   // selbst gewählte andere Version bleibt
  c2.get(`Settings.set({ beatEngine: 'nova42' })`);
  assert.strictEqual(c2.get('Settings.get()').beatEngine, 'nova42');   // danach bleibt eine neue Wahl erhalten
});

test('Quasar-Steine: nur auf echten Tönen, nie unter 0,1 s gespielt, im Takt, nicht dauernd schnell, mit Zwischentönen mehr', () => {
  const c = load(['js/storage.js', 'js/songs.js', 'js/songlib.js']);
  c.an = fakeQuasar();
  for (const L of [1, 3, 5, 8, 12]) for (const tempo of [0.6, 0.84, 1.2]) for (const rich of [false, true]) {
    const ev = c.get(`SongLib.events(an, ${L}, 64, { tempo: ${tempo}, rich: ${rich}, holds: true, render: 'quasar53' })`);
    let run = 0, maxRun = 0;
    for (let i = 1; i < ev.length; i++) {
      const g = (ev[i].t - ev[i - 1].t) / tempo;
      assert.ok(g >= 0.1 - 1e-6, `Abstand ${g} bei Level ${L}, Tempo ${tempo}`);
      if (g < 0.18) { run++; maxRun = Math.max(maxRun, run); } else run = 0;
    }
    assert.ok(maxRun <= 4, `zu viele schnelle Steine in Folge (${maxRun})`);
    for (const e of ev) assert.ok(c.an.onsets.some(o => o.p >= 0.6 && Math.abs(o.t - e.t) < 1e-6), `Stein ohne sicheren Ton bei ${e.t}`);
    for (const e of ev) { const f = e.beat % 1; assert.ok([0, 0.25, 0.5, 0.75].some(q => Math.abs(f - q) < 1e-6) || Math.abs(f - 1 / 3) < 1e-6 || Math.abs(f - 2 / 3) < 1e-6, `nicht im Raster: ${e.beat}`); }
  }
  const off = c.get(`SongLib.events(an, 1, 64, { tempo: 0.84, rich: false, render: 'quasar53' })`).length;
  const on = c.get(`SongLib.events(an, 1, 64, { tempo: 0.84, rich: true, render: 'quasar53' })`).length;
  assert.ok(on >= off * 1.1, `Zwischentöne: ${on} statt deutlich mehr als ${off}`);
  // ruhiger Anfang: weniger Steine je Schlag als im vollen Teil
  const ev = c.get(`SongLib.events(an, 5, 64, { tempo: 0.84, rich: true, render: 'quasar53' })`);
  const calm = ev.filter(e => e.t < 16).length / (16 / 0.5), full = ev.filter(e => e.t > 20).length / ((64 - 20) / 0.5);
  assert.ok(calm < full * 0.6, `ruhig ${calm.toFixed(2)} / voll ${full.toFixed(2)} je Schlag`);
  // jedes Ereignis kennt sein Instrument (für „Spuren nach Instrument“)
  assert.ok(ev.every(e => typeof e.inst === 'string'));
});

test('Viele sehr schnelle Folgen → „extrem schwer“', () => {
  const c = load(['js/storage.js', 'js/songs.js', 'js/songlib.js']);
  c.an = fakeQuasar(150, 80);
  const r = c.get(`SongLib.rateInfo(an, 80, 'quasar53')`);
  assert.ok(r.nps >= 3.8, `nps ${r.nps}`);
});

test('Planeten-Tanz Quasar 5.3: Felder nur auf Tönen, keine Überlappung, Zickzack statt Vierecke, Wackeln beim Drop', () => {
  const c = load(['js/storage.js', 'js/songs.js', 'js/songlib.js', 'js/app.js', 'js/games/orbit.js']);
  c.an = fakeQuasar(128, 120);
  for (const diff of ['easy', 'normal', 'hard']) for (const rate of [1, 1.5]) {
    c.cfgx = { diff, keys: 'jh', korder: 'jh' };
    const lv = c.get(`Orbit.songLevel({ id: 'cq', title: 'Test' }, an, 120, cfgx, { render: 'quasar53', rate: ${rate} })`);
    c.lv = lv;
    const tiles = c.get('Orbit.build(lv, cfgx)');
    for (let i = 0; i < tiles.length; i++) for (let j = i + 2; j < tiles.length; j++)
      assert.ok(Math.hypot(tiles[i].x - tiles[j].x, tiles[i].y - tiles[j].y) > 0.8, `Felder ${i} und ${j} überlappen (${diff}, ${rate})`);
    // kein Ton = kein Feld
    for (const t of tiles.slice(1)) { const songT = (t.T + lv.offset) * rate; assert.ok(c.an.onsets.some(o => Math.abs(o.t - songT) < 0.002), `Feld ohne Ton: ${songT}`); }
    // nie drei scharfe Ecken in dieselbe Richtung (Viereck im Kreis); geradeaus höchstens 8 Felder im vollen Teil
    let same = 0, straight = 0;
    for (let i = 1; i + 1 < tiles.length; i++) {
      const tr = ((tiles[i].dir - tiles[i - 1].dir + 540) % 360) - 180, sharp = Math.abs(Math.abs(tr) - 90) < 1;
      same = sharp && i > 1 && Math.sign(tr) === Math.sign(((tiles[i - 1].dir - (tiles[i - 2] || tiles[0]).dir + 540) % 360) - 180) && same ? same + 1 : sharp ? 1 : 0;
      assert.ok(same < 4, `Viereck bei Feld ${i} (${diff})`);
      straight = Math.abs(tr) < 1 ? straight + 1 : 0;
      if ((tiles[i].T + lv.offset) * rate > 20) assert.ok(straight <= 8, `zu lange geradeaus bei Feld ${i} (${diff})`);
    }
    // schnelle Stellen bekommen Wirbel (Zickzack), aber nicht auf jedem Feld
    const sw = tiles.filter(t => t.mod === 'swirl').length;
    if (diff !== 'easy') assert.ok(sw >= 3 && sw <= tiles.length * 0.5, `Wirbel: ${sw} von ${tiles.length}`);
    // 🐇/🐢 nur bei Sprüngen über 18 %
    tiles.forEach((t, i) => { if (i > 1 && (t.mod === 'fast' || t.mod === 'slow')) assert.ok(Math.abs(Math.log(t.d / tiles[i - 1].d)) > Math.log(1.17)); });
    // der Drop bei 16 s lässt die Strecke wackeln (Spielzeit ab Feld 0)
    assert.ok(lv.shakes.length >= 1 && Math.abs((lv.shakes[0].t + lv.offset) * rate - 16.5) < 1.5, `Wackeln: ${JSON.stringify(lv.shakes)}`);
  }
});
