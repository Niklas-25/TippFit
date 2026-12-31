// v2.8: Quasar 5.4, Galaxie (Kometen)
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
