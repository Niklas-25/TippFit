// Labor: Stoffe, Physik (nichts geht verloren) und alle Versuche
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm');
function lab(w = 760, h = 500) {
  const c = { performance, Math, console, setTimeout, clearTimeout, Float32Array, Uint8Array, Uint16Array, Uint32Array, Int32Array };
  c.window = c; c.BG = { U: { sound: () => null }, register() {}, shake() {} };
  c.document = { createElement: () => ({ getContext: () => ({ createImageData: (a, b) => ({ data: { buffer: new ArrayBuffer(a * b * 4) } }), putImageData() {} }) }) };
  vm.createContext(c);
  for (const f of ['lab-sandbox', 'lab-versuche', 'lab-ui']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/bg/' + f + '.js'), 'utf8'), c);
  const L = c.LabSandbox, S = { w, h, C: 4, q: 1, data: { brush: 2 } }, G = L.grid(S), I = L.ids, X = (x, y) => y * G.gw + x;
  const fill = (x0, y0, x1, y1, ...ty) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) L.set(G, X(x, y), ty[(x + y) % ty.length]); };
  const box = (x0, y0, x1, y1, m = I.GLASS) => { fill(x0, y0, x1, y0 + 1, m); fill(x0, y1 - 1, x1, y1, m); fill(x0, y0, x0 + 1, y1, m); fill(x1 - 1, y0, x1, y1, m); L.regions(G); };
  const n = id => G.t.reduce((a, v) => a + (v === id), 0), run = k => { for (let i = 0; i < k; i++) L.step(S, G); };
  const oxygen = () => { let s = 0; G.ox.forEach((o, i) => { if (!G.open[i]) s += o; }); return s / L.PURE; };   // Sauerstoff in geschlossenen Räumen, in Zellen
  return { c, L, S, G, I, X, fill, box, n, run, oxygen };
}
test('Labor: jeder Stoff steht in genau einem Fach und hat eine Erklärung', () => {
  const { L } = lab(), all = L.TABS.flatMap(t => t[3]);
  assert.equal(new Set(all.map(x => x[0])).size, all.length); assert.ok(all.length >= 75, String(all.length));
  all.forEach(([id, tip]) => assert.ok(tip && tip.length > 15 && !/["<>]/.test(tip), String(id)));
  L.TABS.forEach(t => assert.ok(t[3].length <= 15, t[2]));
  L.M.forEach((m, i) => { for (const p of [m.up, m.dn]) if (p) (Array.isArray(p[1]) ? p[1].map(x => x[0]) : [p[1]]).forEach(z => assert.ok(L.M[z], m.name + ' wird zu ' + z)); assert.ok(m.name, String(i)); });
});
test('Labor: unter einem Dach geht kein Gas verloren, im Freien zieht es ab', () => {
  const l = lab(), { I } = l; l.box(50, 40, 110, 90);
  l.fill(60, 60, 80, 70, I.H2); l.fill(85, 60, 100, 70, I.HE); l.fill(60, 72, 80, 82, I.CO2); l.fill(85, 72, 100, 82, I.CL2); l.fill(60, 45, 80, 50, I.N2);
  l.run(4000); assert.deepEqual([I.H2, I.HE, I.CO2, I.CL2, I.N2].map(l.n), [200, 150, 200, 150, 100]);
  l.fill(60, 40, 100, 41, I.E); l.run(1500); assert.ok(l.n(I.H2) < 10 && l.n(I.HE) < 10, 'Loch im Dach: leichte Gase sind weg');
  assert.ok(l.n(I.CO2) > 100, 'schweres CO₂ bleibt unten liegen');
});
test('Labor: leichtes Gas bleibt unter einer offenen Glasglocke gefangen, schweres im offenen Becher', () => {
  const l = lab(), { I } = l; l.fill(40, 50, 80, 51, I.GLASS); l.fill(40, 50, 41, 80, I.GLASS); l.fill(79, 50, 80, 80, I.GLASS); l.fill(41, 51, 79, 58, I.H2);
  l.run(1500); assert.ok(l.n(I.H2) > 200, 'H₂ ' + l.n(I.H2));
});
test('Labor: Wasser bleibt als Wasser und Dampf im geschlossenen Kasten erhalten und wird nicht heißer als 100 °C', () => {
  const l = lab(), { I, G } = l; l.fill(50, 82, 100, 84, I.HOT); l.box(50, 40, 100, 82, I.WALL); l.fill(51, 71, 99, 81, I.WATER); const a = l.n(I.WATER);
  for (let k = 0; k < 20; k++) { l.run(100); G.t.forEach((t, i) => { if (t === I.WATER) assert.ok(G.T[i] <= 103, 'Wasser ' + G.T[i]); }); }
  assert.ok(l.n(I.STEAM) > 10); assert.equal(l.n(I.WATER) + l.n(I.STEAM), a);
});
test('Labor: Der Brenner verbraucht Sauerstoff, macht gleich viel CO₂ und geht im geschlossenen Raum aus', () => {
  const l = lab(), { I, G } = l; l.box(60, 50, 110, 90); l.fill(80, 86, 90, 89, I.BURNER); l.L.regions(G); const a = l.oxygen();
  l.run(300); assert.ok(l.n(I.HFIRE) > 10, 'brennt zuerst'); let k = 0; const an = () => G.t.some((t, i) => t === I.BURNER && G.life[i]); while (an() && k++ < 80) l.run(60);
  assert.ok(!an(), 'Brenner ist aus'); assert.ok(l.oxygen() / a < 0.8 && l.oxygen() / a > 0.4, 'Rest-Sauerstoff ' + l.oxygen() / a);
  assert.ok(Math.abs(l.oxygen() + l.n(I.CO2) - a) < a * 0.12, `Bilanz ${l.oxygen() + l.n(I.CO2)} statt ${a}`);
  l.fill(70, 50, 100, 51, I.E); l.run(900); assert.ok(an(), 'mit frischer Luft brennt er wieder');
  const f = lab(); f.fill(0, 120, 190, 125, f.I.WALL); f.fill(80, 116, 90, 120, f.I.BURNER); f.run(4000); assert.ok(f.n(f.I.HFIRE) > 10, 'im Freien geht er nicht aus');
});
test('Labor: Pflanzen machen im Licht aus CO₂ Sauerstoff, im Dunkeln nicht', () => {
  for (const day of [true, false]) {
    const l = lab(), { I, G } = l; G.day = day; l.box(60, 50, 100, 90); l.fill(65, 60, 95, 89, I.CO2); for (let x = 66; x < 95; x += 6) l.fill(x, 70, x + 1, 89, I.PLANT); const a = l.n(I.CO2);
    l.run(1500); if (day) { assert.ok(l.n(I.CO2) < a * 0.2, 'CO₂ ' + l.n(I.CO2)); assert.ok(l.oxygen() > a * 0.75); } else { assert.ok(l.n(I.CO2) >= a - 1); }
  }
});
test('Labor: Wasserstoff knallt nur mit Sauerstoff', () => {
  const p = air => { const l = lab(), { I, G } = l; l.box(60, 50, 100, 90); l.fill(61, 51, 99, 75, I.H2); l.fill(75, 86, 85, 88, I.HOT); if (!air) G.ox.forEach((o, i) => { if (!G.open[i]) G.ox[i] = 0; }); for (let i = 0; i < 30; i++) l.L.disc(G, 80, 74, 4, j => { G.T[j] = 900; }), l.run(10); return l.G.ev.knallgas || 0; };
  assert.equal(p(false), 0); assert.ok(p(true) > 10);
});
test('Labor: alte Reaktionen gehen weiter (Schaum, Rost, Stickstoff, Kalk, Rotkohl, Laser, Thermit)', () => {
  let l = lab(240, 240); l.fill(20, 45, 40, 60, l.I.H2O2); l.fill(27, 41, 33, 45, l.I.YEAST); l.run(150); const viel = l.n(l.I.FOAM); assert.ok(viel > 400, 'Schaum ' + viel); l.run(2500); assert.ok(l.n(l.I.FOAM) < viel / 4);
  l = lab(240, 240); l.fill(0, 40, 60, 60, l.I.BRINE); l.fill(20, 50, 30, 60, l.I.FE); l.run(1500); assert.ok(l.n(l.I.RUST) > 3);
  l = lab(240, 240); l.fill(0, 45, 60, 60, l.I.WATER); l.fill(10, 30, 50, 42, l.I.LN2); l.run(200); assert.ok(l.n(l.I.ICE) > 30);
  l = lab(240, 240); l.fill(0, 45, 60, 60, l.I.ACID); l.fill(20, 40, 30, 45, l.I.LIME); l.run(120); assert.ok(l.n(l.I.LIME) < 25 && l.n(l.I.CO2) > 5);
  l = lab(240, 240); l.fill(0, 45, 60, 60, l.I.CAB); l.fill(20, 40, 30, 45, l.I.VINEGAR); l.run(300); assert.ok(l.n(l.I.CABR) > 50);
  l = lab(240, 240); l.fill(0, 45, 60, 60, l.I.CAB); l.fill(20, 40, 30, 45, l.I.SODA); l.run(300); assert.ok(l.n(l.I.CABG) > 50);
  const zeit = p => { const { L, S, G, I } = lab(240, 240); let k = 0; for (let q = 0; q < 200; q++) { L.set(G, 210, I.SAND); G.T[210] = 20; while (G.t[210] === I.SAND) { L.heat(S, G, 210, 10, 10, p); k++; } } return k / 200; };
  assert.ok(zeit(1) > 8 * zeit(15));
  l = lab(240, 240); l.fill(10, 50, 50, 60, l.I.RUST, l.I.AL); for (let i = 0; i < 40; i++) { l.L.disc(l.G, 30, 50, 3, (j, x, y) => l.c.LabVersuche.tool(l.S, l.G, l.I.LASER, j, x, y)); l.run(1); } assert.ok(l.G.ev.thermit > 12 && l.n(l.I.IRONL) + l.n(l.I.FE) > 12, 'Eisen ' + l.G.ev.thermit);
});
test('Labor: Versuche sind vollständig beschrieben', () => {
  const V = lab().c.LabVersuche; assert.ok(V.LIST.length >= 70); assert.equal(new Set(V.LIST.map(x => x.id)).size, V.LIST.length);
  for (const x of V.LIST) { assert.ok(V.CATS.some(c => c[0] === x.cat), x.id); assert.ok(x.why.length > 30 && x.steps.length >= 2, x.id); x.steps.forEach(s => assert.ok(s.t.length > 8 && typeof s.ok === 'function' && !/[<>]/.test(s.t), x.id)); }
});
test('Labor: Strom macht doppelt so viel Wasserstoff wie Sauerstoff, auch bei ungleichen Elektroden', () => {
  const l = lab(), { I } = l; l.box(40, 40, 100, 90); l.fill(41, 70, 99, 89, I.WATER); l.fill(70, 41, 71, 85, I.GLASS); l.fill(54, 75, 56, 84, I.ELN); l.fill(80, 72, 90, 86, I.ELP);
  l.run(2500); const h = l.n(I.H2), o = l.n(I.O2); assert.ok(h > 60 && Math.abs(h / o - 2) < 0.7, h + ' zu ' + o);
});
test('Labor: Wasser sickert durch Sand und Filter, der Sand bleibt oben', () => {
  const l = lab(), { I } = l; l.fill(40, 40, 41, 91, I.GLASS); l.fill(70, 40, 71, 91, I.GLASS); l.fill(40, 90, 71, 91, I.GLASS); l.fill(41, 65, 70, 67, I.FILTER); l.fill(41, 58, 70, 65, I.SAND); l.fill(41, 50, 70, 56, I.WATER); const w = l.n(I.WATER);
  l.run(3000); let u = 0; for (let y = 67; y < 90; y++) for (let x = 41; x < 70; x++) { assert.notEqual(l.G.t[l.X(x, y)], I.SAND); u += l.G.t[l.X(x, y)] === I.WATER; } assert.ok(u > w * 0.8, u + ' von ' + w);
});
