// Version 2.7: Quasar 5.3 – Schlag-Raster, Drop-Suche, Übungsabschnitt um den Drop, Spuren nach Melodie, Umstellung alter Werte
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { load } = require('./helpers');

const ROOT = path.join(__dirname, '..');
function withRhythm() {
  const c = load(['js/storage.js', 'js/songs.js', 'js/songlib.js']);
  c.get('var Games = { register() {} }; var Cosmetics = { preview: {}, get() { return null; }, choices() { return []; } }; var App = { onLeave() {} };');
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/games/rhythm.js'), 'utf8'), c, { filename: 'rhythm.js' });
  return c;
}

// Lied mit Aufbau und Drop: 0–20 s voller Teil, 20–26 s Aufbau (Bass weg, leiser), ab 26 s Drop (Bass + laut), bis 60 s
function dropSong(bpm = 120, seconds = 60) {
  const bl = 60 / bpm, beats = [];
  for (let i = 0, t = 0.5; t < seconds - 0.3; i++, t += bl) beats.push({ t, s: 1, e: 0.7, i });
  const env = { fps: 10, e: [], lo: [], fl: [], ch: [] };
  for (let k = 0; k < seconds * 10; k++) {
    const t = k / 10, build = t >= 20 && t < 26, drop = t >= 26 && t < 50;
    env.e.push(build ? 0.3 + (t - 20) * 0.02 : drop ? 0.95 : t < 3 ? 0.1 : 0.7);
    env.lo.push(build ? 5 : drop ? 95 : t < 3 ? 2 : 70);
    env.fl.push(0.3); env.ch.push(new Array(12).fill(0.1));
  }
  return { engine: 'v3', v: 'q5.3', bpm, beatLen: bl, beats, median: 0.8, onsets: [], streams: {}, env, bar0: 0 };
}

test('Drop-Suche (Quasar 5.3): findet den Drop nach dem Aufbau, nicht den Anfang', () => {
  const c = load(['js/storage.js', 'js/songs.js', 'js/songlib.js']);
  c.an = dropSong();
  const d = c.get('SongLib.findDrop(an, 60)');
  assert.ok(d && Math.abs(d.t - 26) <= 0.6, `Drop bei ${d && d.t}`);
  assert.ok(d.build >= 18.5 && d.build <= 21, `Aufbau ab ${d.build}`);
  // Vorhören: der Ausschnitt beginnt vor dem Drop und enthält ihn
  const p = c.get('SongLib.dropAt(an, 60, 16)');
  assert.ok(p.a < 26 && p.b > 30, `Vorhören ${p.a}–${p.b}`);
  // ohne Lautstärke-Verlauf (ältere Versionen) bleibt die alte Suche
  c.old = { beats: c.an.beats.map(b => Object.assign({}, b, { e: b.t > 26 && b.t < 50 ? 0.9 : 0.3 })), beatLen: 0.5 };
  const o = c.get('SongLib.dropAt(old, 60, 12)');
  assert.ok(o.a > 18 && o.a < 30, `alte Suche ${o.a}`);
});

test('Übungsabschnitt „Drop“: etwas vor dem Aufbau bis 8 Takte nach dem Drop, auf Taktanfängen', () => {
  const c = withRhythm();
  c.an = dropSong();
  const P = c.get("TF_RHYTHM_TEST.practiceSpan(an, 60, 'drop')");
  assert.ok(P.a <= 20 && P.a >= 26 - 16 - 1e-6, `Anfang ${P.a}`);
  assert.ok(Math.abs(P.drop - 26) <= 0.6, `Drop ${P.drop}`);
  assert.ok(P.b - P.drop >= 15.5 && P.b - P.a <= 30 + 1e-6, `Ende ${P.b}`);
  const B = c.an.beats.map(b => b.t), ia = B.findIndex(t => Math.abs(t - P.a) < 1e-6), ib = B.findIndex(t => Math.abs(t - P.b) < 1e-6);
  assert.ok(ia >= 0 && ib >= 0 && ia % 4 === 0 && ib % 4 === 0, `nicht auf der Eins: ${ia} / ${ib}`);
});

test('Spuren nach Melodie: kein starres Hin und Her, spielbar, steigende Töne gehen nach rechts', () => {
  const c = withRhythm();
  // 16tel-Lauf (0,125 s) mit wiederholtem Muster und eine aufsteigende Tonleiter
  const ev = [];
  for (let i = 0; i < 64; i++) ev.push({ t: 1 + i * 0.125, z: [6, 9, 6, 9][i % 4] });
  for (let i = 0; i < 16; i++) ev.push({ t: 10 + i * 0.5, z: 7 + i * 0.25 });
  c.ev = ev;
  const hand = l => (l < 2 ? 'L' : 'R');
  c.hand = hand;
  const lanes = c.get('TF_RHYTHM_TEST.quasarLanes(ev, 4, hand, 1, true)');
  let abab = 0;
  for (let i = 1; i < lanes.length; i++) {
    const dt = ev[i].t - ev[i - 1].t;
    if (dt < 0.25) assert.notStrictEqual(hand(lanes[i]), hand(lanes[i - 1]), `gleiche Hand bei ${ev[i].t}`);
    if (dt < 0.4) assert.notStrictEqual(lanes[i], lanes[i - 1], `gleicher Finger bei ${ev[i].t}`);
    if (i >= 3 && lanes[i] === lanes[i - 2] && lanes[i - 1] === lanes[i - 3] && lanes[i] !== lanes[i - 1]) abab++;
  }
  assert.strictEqual(abab, 0, 'A-B-A-B');
  const up = lanes.slice(64), moves = up.slice(1).map((l, i) => Math.sign(l - up[i])).filter(Boolean);
  assert.ok(moves.filter(m => m > 0).length >= moves.length * 0.6, `Tonleiter: ${up.join('')}`);
});

test('Raster-Prüfung: Nova-Schläge einen halben Schlag daneben → Quasar korrigiert auf die Anschläge', () => {
  const c = load(['js/quasar.js']);
  const bl = 0.5, onsets = [], beats = [];
  for (let i = 0; i < 160; i++) {
    const t = 1 + i * bl;
    onsets.push({ t, p: 0.95, x: 2.2, a: 0.9 });                       // Bassdrum auf dem Schlag
    onsets.push({ t: t + bl / 2, p: 0.8, x: 0.9, a: 0.4 });             // leiser auf dem Achtel
    beats.push({ t: t + bl / 2, s: 1, e: 0.7 });                        // Nova liegt daneben
  }
  c.base = { beats, beatLen: bl, bpm: 120 };
  c.res = { onsets: onsets.sort((a, b) => a.t - b.t) };
  const g = c.get('QuasarGrid.choose(base, res)');
  assert.notStrictEqual(g.how, 'nova');
  const off = g.beats.slice(10, -10).map(b => { const f = ((b.t - 1) / bl) % 1; return Math.min(f, 1 - f) * bl; });
  assert.ok(Math.max(...off) < 0.02, `Raster liegt bis ${Math.max(...off).toFixed(3)} s neben den Schlägen`);
});

test('Umstellung: Quasar 5.1/5.2 (alte Einstellungen, Lied-Einstellungen, Sicherung) wird Quasar 5.3', () => {
  const c = load(['js/storage.js']);
  c.get(`Store.set('settings', { beatEngine: 'quasar52', beatEngineOrbit: 'quasar51' })`);
  const st = c.get('Settings.get()');
  assert.strictEqual(st.beatEngine, 'quasar53');
  assert.strictEqual(st.beatEngineOrbit, 'quasar53');
  const c2 = load(['js/storage.js', 'js/songs.js', 'js/songlib.js']);
  c2.m = { id: 'cabc', eng: { rhythm: 'quasar52', orbit: 'quasar51' } };
  assert.strictEqual(c2.get('SongLib.engineFor(m, "rhythm")'), 'quasar53');
  assert.strictEqual(c2.get('SongLib.engineFor(m, "orbit")'), 'quasar53');
  assert.strictEqual(c2.get('SongLib.engineFor(m, "rhythm", "quasar52")'), 'quasar53');
  assert.strictEqual(c2.get('SongLib.DEFAULT_ENGINE'), 'quasar53');
});

test('Planeten-Tanz: Wackeln ist abschaltbar und steht unter „Weitere Einstellungen“', () => {
  const src = fs.readFileSync(path.join(ROOT, 'js/games/orbit.js'), 'utf8');
  assert.match(src, /id: 'shake', type: 'check'[^\n]*advanced: true/);
  assert.match(src, /cfg\.shake !== false && !\(typeof Settings !== 'undefined' && Settings\.motionOff\(\)\)/);
  // keine KI mehr im Paket
  assert.ok(!fs.existsSync(path.join(ROOT, 'js/quasar-ki.js')) && !fs.existsSync(path.join(ROOT, 'ki')));
  assert.ok(!/quasar-ki|ki-info/.test(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')));
});
