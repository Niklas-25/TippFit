// v2.8: Quasar 5.4, Labor (neue Stoffe, Laser), Galaxie (Kometen)
const test = require('node:test');
const assert = require('node:assert');
const { load } = require('./helpers');

// ---------- Quasar 5.4 ----------
// Künstliches Lied: 128 BPM, 96 s, Töne auf jedem Viertel, ab der Mitte auch auf Achteln, 10 s Pause mit nur leisen Tönen
function song(bpm = 128, dur = 96) {
  const bl = 60 / bpm, beats = [], onsets = [];
  for (let t = 0.5; t < dur - 1; t += bl) beats.push({ t, s: 1, bass: 1, m: 0.5, e: 0.6, z: 0, i: beats.length, bpm });
  for (let k = 0; k < beats.length * 2; k++) {
    const t = 0.5 + k * bl / 2; if (t > dur - 1) break;
    const quiet = t > 60 && t < 70, off = k % 2 === 1;
    if (off && t < dur / 2) continue;
    onsets.push({ t, p: quiet ? 0.55 : 0.95, x: off ? 0.5 : 1, a: quiet ? 0.2 : off ? 0.5 : 0.9, lo: off ? 0.1 : 0.8, mi: 0.4, hi: off ? 0.6 : 0.2, z: (k * 7 % 12) / 12 });
  }
  const n = Math.ceil(dur * 10), e = Array.from({ length: n }, () => 0.6);
  return { v: 3, beats, beatLen: bl, bpm, bar0: 0, median: 0.5, halfMedian: 0.5, streams: { kick: [], bass: [], snare: [], keys: [], voc: [], hat: [] }, onsets, env: { e, lo: e.slice(), ch: e.map(() => 0) }, duration: dur };
}
const quasar = () => load(['js/storage.js', 'js/taktanalyse.js', 'js/quasar.js', 'js/quasar54.js', 'js/songlib.js'].filter(f => require('fs').existsSync(require('path').join(__dirname, '..', f))));

test('Quasar 5.4 ist wählbar, 5.3 bleibt Standard', () => {
  const c = quasar(), L = c.get('SongLib');
  assert.ok(L.ENGINES.quasar54); assert.equal(c.get("SongLib.engineFor({}, 'rhythm')"), 'quasar53');
});
test('Quasar 5.4: jeder Stein liegt auf einem Ton, Mindestabstand, mehr Steine in höheren Leveln, keine langen Löcher', () => {
  const c = quasar(), Q = c.get('Quasar54'), an = Q.refine(song()), cnt = [];
  for (const lv of [1, 5, 8, 10]) {
    const ev = Q.events(an, lv, 96, {}); cnt.push(ev.length);
    ev.forEach((o, i) => {
      assert.ok(an.onsets.some(x => Math.abs(x.t - o.t) < 0.03), `Level ${lv}: Stein bei ${o.t} ohne Ton`);
      if (i) assert.ok(o.t - ev[i - 1].t >= 0.0999, `Level ${lv}: Abstand`);
      if (i) assert.ok(o.t - ev[i - 1].t < 3, `Level ${lv}: Loch bei ${o.t}`);
    });
  }
  assert.ok(cnt[0] < cnt[1] && cnt[1] <= cnt[2] && cnt[2] <= cnt[3], cnt.join(' '));
});
test('Quasar 5.4 verändert die gespeicherte Analyse nicht', () => {
  const c = quasar(), an = song(), vorher = JSON.stringify(an);
  c.get('Quasar54').refine(an); c.get('Quasar54').rating(an, 96);
  assert.equal(JSON.stringify(an), vorher);
});

// ---------- Labor ----------
function lab() {
  const c = load([]);
  c.BG = { U: { sound: () => null }, register() {}, shake() {} };
  c.document.createElement = () => ({ getContext: () => ({ createImageData: (w, h) => ({ data: { buffer: new ArrayBuffer(w * h * 4) } }), putImageData() {} }) });
  Object.assign(c, { Uint8Array, Uint32Array });
  require('vm').runInContext(require('fs').readFileSync(require('path').join(__dirname, '../js/bg/lab-sandbox.js'), 'utf8'), c);
  const L = c.LabSandbox, S = { w: 240, h: 240, q: 1, data: { brush: 2 } }, G = L.grid(S);
  const fill = (x0, y0, x1, y1, ...ty) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) L.set(G, y * G.gw + x, ty[(x + y) % ty.length]); };
  const n = id => G.t.reduce((a, v) => a + (v === id), 0);
  return { L, S, G, fill, n, I: L.ids, run: k => { for (let i = 0; i < k; i++) L.step(S, G); } };
}
test('Labor: jeder Stoff steht in genau einem Fach und hat eine Erklärung', () => {
  const { L } = lab(), all = L.TABS.flatMap(t => t[3]);
  assert.equal(new Set(all.map(x => x[0])).size, all.length);
  all.forEach(([id, tip]) => assert.ok(tip && tip.length > 15 && !/["<>]/.test(tip), String(id)));
  L.TABS.forEach(t => assert.ok(t[3].length <= 8, t[2]));
});
test('Labor: Peroxid + Hefe schäumt, Schaum fällt wieder zusammen', () => {
  const { fill, n, I, run } = lab();
  fill(20, 45, 40, 60, I.H2O2); fill(27, 41, 33, 45, I.YEAST); run(150);
  const viel = n(I.FOAM); assert.ok(viel > 400, 'Schaum ' + viel); run(2500); assert.ok(n(I.FOAM) < viel / 4);
});
test('Labor: Eisen rostet, Stickstoff friert Wasser ein, Kalk sprudelt in Säure, Rotkohl zeigt sauer und basisch', () => {
  let l = lab(); l.fill(0, 40, 60, 60, l.I.BRINE); l.fill(20, 50, 30, 60, l.I.FE); l.run(1500); assert.ok(l.n(l.I.RUST) > 3);
  l = lab(); l.fill(0, 45, 60, 60, l.I.WATER); l.fill(10, 30, 50, 42, l.I.LN2); l.run(200); assert.ok(l.n(l.I.ICE) > 30);
  l = lab(); l.fill(0, 45, 60, 60, l.I.ACID); l.fill(20, 40, 30, 45, l.I.LIME); l.run(120); assert.ok(l.n(l.I.LIME) < 25 && l.n(l.I.CO2) > 5);
  l = lab(); l.fill(0, 45, 60, 60, l.I.CAB); l.fill(20, 40, 30, 45, l.I.VINEGAR); l.run(300); assert.ok(l.n(l.I.CABR) > 50);
  l = lab(); l.fill(0, 45, 60, 60, l.I.CAB); l.fill(20, 40, 30, 45, l.I.SODA); l.run(300); assert.ok(l.n(l.I.CABG) > 50);
});
test('Labor: Laser geht durch Glas, schmilzt viel schneller als der Hitze-Pinsel und zündet Rost + Aluminium', () => {
  const zeit = p => { const { L, S, G, I } = lab(); let k = 0; for (let q = 0; q < 200; q++) { L.set(G, 210, I.SAND); while (G.t[210] === I.SAND) { L.heat(S, G, 210, 10, 10, p); k++; } } return k / 200; };
  assert.ok(zeit(1) > 8 * zeit(15));
  const l = lab(); l.fill(0, 40, 60, 41, l.I.GLASS); l.fill(10, 50, 50, 60, l.I.RUST, l.I.AL);
  for (let i = 0; i < 40; i++) { l.L.laser(l.S, l.G, 120, 230); l.run(1); }
  assert.equal(l.n(l.I.GLASS), 60); assert.ok(l.n(l.I.IRONL) > 20, 'flüssiges Eisen ' + l.n(l.I.IRONL));
});

// ---------- Galaxie ----------
test('Galaxie: ein Komet verschwindet erst, wenn auch der Schweif ganz aus dem Bild ist', () => {
  const c = load([]); let pts = [];
  const grad = { addColorStop() {} }, ctx = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => grad : (...a) => { if (k === 'drawImage') pts.push([a[1] < 0 ? a[1] + a[3] : a[1], a[2] < 0 ? a[2] + a[4] : a[2]]); else if (k === 'lineTo' || k === 'moveTo' || k === 'fillRect' || k === 'arc') pts.push([a[0], a[1]]); }, set: (o, k, v) => { o[k] = v; return true; } });
  c.document.createElement = () => ({ getContext: () => ({ createRadialGradient: () => grad, fillRect() {} }) });
  require('vm').runInContext(require('fs').readFileSync(require('path').join(__dirname, '../js/galaxycomets.js'), 'utf8'), c);
  const B = c.get('GalaxyComets'), geo = { w: 1366, h: 768, cx: 820, cy: 353 };
  for (let k = 0; k < 40; k++) {
    B.launch(); let t = 100 + k * 500, last = [], gesehen = false;
    for (let i = 0; i < 2000; i++) { pts = []; B.draw(ctx, geo, t); if (B.comet) gesehen = true; else if (gesehen) break; last = pts; t += 0.05; }
    assert.ok(gesehen && last.length > 50);
    assert.ok(last.every(p => p[0] < 0 || p[0] > geo.w || p[1] < 0 || p[1] > geo.h), 'Schweif noch sichtbar');
  }
});
