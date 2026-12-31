// Labor: Spielt jeden Versuch wie ein Mensch mit der Maus durch (Stoff nehmen, an der Markierung malen, warten).
// So fällt auf, wenn sich ein Schritt von Hand nicht schaffen lässt. Läuft in drei Teilen gleichzeitig.
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const fs = require('fs'), path = require('path'), vm = require('vm');

function lab(w = 1100, h = 560) {
  const c = { performance, Math, console, setTimeout, clearTimeout, Float32Array, Uint8Array, Uint16Array, Uint32Array, Int32Array };
  c.window = c; c.BG = { U: { sound: () => null }, register() {}, shake() {} };
  c.document = { createElement: () => ({ getContext: () => ({ createImageData: (a, b) => ({ data: { buffer: new ArrayBuffer(a * b * 4) } }), putImageData() {} }) }), body: { classList: { contains: () => true } }, getElementById: () => null };
  vm.createContext(c);
  for (const f of ['lab-sandbox', 'lab-versuche', 'lab-ui']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/bg/' + f + '.js'), 'utf8'), c);
  const L = c.LabSandbox, S = { w, h, C: 5, q: 1, mouse: { x: 0, y: 0 }, load: (k, d) => d, save() {}, margins: () => ({ l: 0, r: 0 }), data: { brush: 2, sparks: [], undo: [], n: 0, midX: w / 2 } };
  const G = S.data.G = L.grid(S); return { L, S, G, I: L.ids, V: c.LabVersuche };
}
function play(id) {
  const { L, G, S, I, V } = lab(), D = S.data, e = V.LIST.find(x => x.id === id); L.clear(G);
  const B = D.B = V.builder(G, G.gw >> 1, V.floor(G)), C = G.C, R = Math.random; B.f(-200, -3, 200, -1, I.WALL); e.setup(B); L.regions(G); D.exp = { e, k: 0, done: false }; D.view = 'exp';
  let last = [0, 10, 20, 3];
  for (let k = 0; k < e.steps.length; k++) {
    const st = e.steps[k]; D.exp.k = k; D.base = { tick: G.tick, used: {}, ev: { ...G.ev } }; D.info = { look: 0 }; last = st.at || last;
    const [x, y, w = 3, h = 1] = last, pt = () => [(B.cx + x - (w >> 1) + R() * w) * C, (B.fy - 1 - y - R() * h) * C], late = st.more !== undefined, m = late ? st.more : st.idle ? undefined : st.m;
    let from = pt(), to = pt(), f = 0, old = null, ok = false; D.mat = m; D.brush = st.slow ? 1 : 2;
    for (let n = 1; n <= 9000 && !ok; n++) {
      if (st.day !== undefined && n === 60) G.day = st.day;                                      // Licht umschalten
      const now = late ? n > 900 && n % 500 < 40 : st.slow ? n % 60 < 3 : n % 260 < 130;          // malen, absetzen, wieder malen
      if (m !== undefined && n > 40) {
        if (m >= I.V_BEAKER && m <= I.V_STAND) { if (n % 600 === 41) L.putVessel(S, G, m, (B.cx + x) * C, (B.fy - 1 - y - (h >> 1)) * C); }
        else if (now) { f += 0.12; if (f >= 1) { f = 0; from = to; to = pt(); } const a = from.map((v, q) => v + (to[q] - v) * f), o = old || a; L.paint(S, G, o[0], o[1], a[0], a[1]); old = a; }
        else old = null;
      }
      if (st.see !== undefined && G.t.includes(st.see)) D.info.look = st.see;                     // Zeiger darauf halten
      L.step(S, G);
      if (n % 12 === 0 && n > 60) { L.regions(G); ok = !V.needTool(st, D.base) && !!st.ok(V.context(G, B, D.base, D.info)); }
    }
    if (!ok) return `Schritt ${k + 1}: ${st.t}`;
  }
  return '';
}
if (isMainThread) {
  const test = require('node:test'), assert = require('node:assert/strict');
  test('Labor: Jeder Versuch lässt sich von Hand bis zum Ende machen', async () => {
    const parts = await Promise.all([0, 1, 2].map(part => new Promise((res, rej) => { const w = new Worker(__filename, { workerData: { part } }); w.once('message', res); w.once('error', rej); })));
    assert.deepEqual(parts.flatMap(p => p.bad), []); assert.equal(parts.reduce((a, p) => a + p.n, 0), lab().V.LIST.length);
  });
} else {   // bis zu drei Anläufe, weil Flüssigkeiten und Gase zufällig fließen
  const bad = [], ids = lab().V.LIST.map(x => x.id).filter((_, i) => i % 3 === workerData.part);
  for (const id of ids) { let f = ''; for (let k = 0; k < 3; k++) if (!(f = play(id))) break; if (f) bad.push(id + ' – ' + f); }
  parentPort.postMessage({ bad, n: ids.length });
}
