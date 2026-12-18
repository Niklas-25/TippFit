// =====================================================================
// TAKT-ERKENNUNG QUASAR 5.3 (v2.7) – für eigene Lieder
// Ziel: Jeder Stein liegt auf einem echten, hörbaren Anschlag („kein Ton = kein Stein“),
// und die Steine folgen dem Lied statt einem gleichmäßigen Raster.
//
// 1. Anschläge (SuperFlux): Spektrogramm in 24 Bändern je Oktave (log), Zuwachs gegenüber dem
//    Maximum der Nachbarbänder zwei Bilder vorher (übersieht Vibrato und Gleiten), Spitzen über
//    dem gleitenden Mittel. Jeder Kandidat bekommt Merkmale (Stärke gegenüber der Umgebung,
//    Frequenzbereiche, Lautstärke, Anstieg) und daraus eine Verlässlichkeit p (0…1).
//    Die Gewichte dafür wurden an 23 Liedern gegen eine unabhängige Anschlag-Erkennung
//    (madmom) bestimmt und mit „ein Lied auslassen“ geprüft; es ist ein einfaches lineares
//    Modell (keine KI, keine Downloads).
// 2. Spuren: Schlagzeug und Töne werden mit „HPSS“ getrennt (Median quer/längs im Spektrogramm),
//    Frequenzbereiche teilen in Bassdrum, Snare, Hi-Hat, Bass, Akkorde, Melodie. Daraus bekommt
//    jeder Anschlag sein Instrument und seine Tonhöhe.
// 3. Raster: Die Schläge kommen von Nova (js/beat2.js). Bei gleichbleibendem Tempo wird zusätzlich
//    ein durchgehendes Raster an alle sicheren Anschläge angepasst – das bessere gewinnt
//    (verhindert, dass das Raster mitten im Lied auf die Zwischenschläge kippt).
// 4. Verlauf: Lautstärke und Bass je 0,1 s – für ruhige Stellen, Aufbau und Drop.
// =====================================================================

const QUASAR_SRC = function () {
  const FPS = 100;
  const tick = () => new Promise(r => setTimeout(r, 0));

  function fftTables(N) {
    const rev = new Uint32Array(N), bits = Math.log2(N);
    for (let i = 0; i < N; i++) { let r = 0; for (let b = 0; b < bits; b++) r = (r << 1) | ((i >> b) & 1); rev[i] = r; }
    const cos = new Float32Array(N / 2), sin = new Float32Array(N / 2);
    for (let i = 0; i < N / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / N); sin[i] = -Math.sin(2 * Math.PI * i / N); }
    return { N, rev, cos, sin };
  }
  function fft(re, im, T) {
    const N = T.N;
    for (let i = 0; i < N; i++) { const j = T.rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let size = 2; size <= N; size <<= 1) {
      const half = size >> 1, step = N / size;
      for (let i = 0; i < N; i += size) {
        for (let j = 0, k = 0; j < half; j++, k += step) {
          const a = i + j, b = a + half;
          const tr = re[b] * T.cos[k] - im[b] * T.sin[k], ti = re[b] * T.sin[k] + im[b] * T.cos[k];
          re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        }
      }
    }
  }
  function lowpass(x, sr, f) {
    const w = 2 * Math.PI * f / sr, c = Math.cos(w), al = Math.sin(w) / (2 * Math.SQRT1_2);
    const b0 = (1 - c) / 2 / (1 + al), b1 = (1 - c) / (1 + al), b2 = b0, a1 = -2 * c / (1 + al), a2 = (1 - al) / (1 + al);
    let y = x;
    for (let pass = 0; pass < 2; pass++) {
      const o = new Float32Array(y.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
      for (let i = 0; i < y.length; i++) { const v = y[i], r = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; o[i] = r; x2 = x1; x1 = v; y2 = y1; y1 = r; }
      y = o;
    }
    return y;
  }
  const pct = (arr, q) => { const a = Float32Array.from(arr).sort(); return a[Math.min(a.length - 1, Math.floor(a.length * q))] || 1e-9; };
  const movMean = (f, W) => {
    const n = f.length, cs = new Float64Array(n + 1), o = new Float32Array(n);
    for (let i = 0; i < n; i++) cs[i + 1] = cs[i] + f[i];
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - W), b = Math.min(n, i + W + 1); o[i] = (cs[b] - cs[a]) / (b - a); }
    return o;
  };
  function agc(f, W, floor) {
    const sq = new Float32Array(f.length); for (let i = 0; i < f.length; i++) sq[i] = f[i] * f[i];
    const m = movMean(sq, W), o = new Float32Array(f.length);
    for (let i = 0; i < f.length; i++) o[i] = f[i] / Math.max(floor, Math.sqrt(m[i]));
    return o;
  }
  // Median eines kleinen Fensters (Einfügesortierung – schnell für ≤ 17 Werte)
  function median(buf, n) {
    for (let i = 1; i < n; i++) { const v = buf[i]; let j = i - 1; while (j >= 0 && buf[j] > v) { buf[j + 1] = buf[j]; j--; } buf[j + 1] = v; }
    return buf[n >> 1];
  }

  // Frequenzbänder: 1/12 Oktave (ein Halbton) von 30 Hz bis 11 kHz, mindestens ein FFT-Bin breit.
  // Auch die KI-Masken werden auf diese Bänder (in Hz) gerechnet.
  function bandsFor(sr2, N) {
    const out = []; let lo = Math.max(1, Math.round(30 / sr2 * N));
    for (let f = 30 * Math.pow(2, 1 / 12); ; f *= Math.pow(2, 1 / 12)) {
      const hi = Math.min(N / 2, Math.max(lo + 1, Math.round(Math.min(f, 11000) / sr2 * N)));
      if (hi > lo) { out.push({ lo, hi, flo: lo * sr2 / N, fhi: hi * sr2 / N, c: Math.sqrt(Math.max(1, lo) * hi) * sr2 / N }); lo = hi; }
      if (f >= 11000 || lo >= N / 2) break;
    }
    return out;
  }
  const prep = sr => { const down = sr >= 32000 ? 2 : 1; return { down, sr2: sr / down, N: 1024 }; };

  // ---------- 1. Anschläge (SuperFlux) mit Verlässlichkeit ----------
  // Gewichte des linearen Modells (Merkmale → Wahrscheinlichkeit „echter Anschlag“), siehe Kopf
  const MODEL = /*MODEL*/{"w":[0.17419,0.36093,-0.03851,0.3839,-0.65119,0.2079,0.265,1.17334,-0.0735,-0.00495,0.25788,1.41513,-0.08847,-0.08331,0.13812,0.10181,0.70258,1.46314],"mu":[0.71558,0.75524,1.18427,0.80251,0.40819,0.45994,0.07716,0.05471,0.72705,0.83812,0.08017,2.81089,1.57075,1.11602,0.64757,0.69217,0.71139],"sd":[1.02893,0.69892,1.18916,0.1449,0.25738,0.2088,0.07835,0.08815,0.25455,0.21898,0.15067,0.8405,8.6887,3.32233,1.0184,1.33313,0.38893]}/*END*/;
  function onsetsOf(y, sr2) {
    const N = 1024, hop = sr2 / FPS, nF = Math.max(8, Math.floor((y.length - N) / hop) + 1), T = fftTables(N);
    // Dreieck-Filterbank, 24 Bänder je Oktave von 30 Hz bis 11 kHz
    const cents = []; for (let f = 30; f <= 11000; f *= Math.pow(2, 1 / 24)) cents.push(f);
    const bin = f => f / sr2 * N, fb = [];
    for (let b = 1; b + 1 < cents.length; b++) {
      const lo = bin(cents[b - 1]), c = bin(cents[b]), hi = bin(cents[b + 1]), w = [];
      for (let k = Math.max(1, Math.floor(lo)); k <= Math.min(N / 2 - 1, Math.ceil(hi)); k++) { const v = k < c ? (k - lo) / Math.max(1e-9, c - lo) : (hi - k) / Math.max(1e-9, hi - c); if (v > 0) w.push([k, v]); }
      if (!w.length) w.push([Math.round(c), 1]);
      fb.push({ w, f: cents[b] });
    }
    const B = fb.length, S = new Float32Array(nF * B);
    const win = new Float32Array(N); for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);
    const re = new Float32Array(N), im = new Float32Array(N), mag = new Float32Array(N / 2);
    for (let t = 0; t < nF; t++) {
      const st = Math.round(t * hop);
      for (let i = 0; i < N; i++) { re[i] = (y[st + i] || 0) * win[i]; im[i] = 0; }
      fft(re, im, T);
      for (let k = 1; k < N / 2; k++) mag[k] = Math.hypot(re[k], im[k]);
      for (let b = 0; b < B; b++) { let m = 0, ws = 0; for (const [k, v] of fb[b].w) { m += mag[k] * v; ws += v; } S[t * B + b] = Math.log10(1 + m / ws); }
    }
    // Fluss (Zuwachs gegenüber dem Maximum der Nachbarbänder 2 Bilder vorher), getrennt nach Bereichen
    const G = 4, gf = new Float32Array(nF * G), en = new Float32Array(nF), odf = new Float32Array(nF), lag = 2;
    const grp = fb.map(x => x.f < 150 ? 0 : x.f < 2000 ? 1 : x.f < 5000 ? 2 : 3);
    const zf = new Float32Array(nF);   // Tonhöhe des Zuwachses (log2 Hz, gewichtet)
    for (let t = 0; t < nF; t++) { let e = 0; for (let b = 0; b < B; b++) e += S[t * B + b]; en[t] = e / B; }
    for (let t = lag; t < nF; t++) {
      let s = 0, zs = 0, zw = 0;
      for (let b = 0; b < B; b++) {
        let mx = S[(t - lag) * B + b]; if (b > 0) mx = Math.max(mx, S[(t - lag) * B + b - 1]); if (b + 1 < B) mx = Math.max(mx, S[(t - lag) * B + b + 1]);
        const d = S[t * B + b] - mx;
        if (d > 0) { s += d; gf[t * G + grp[b]] += d; if (fb[b].f >= 60 && fb[b].f <= 4000) { zs += d * Math.log2(fb[b].f); zw += d; } }
      }
      odf[t] = s; zf[t] = zw > 0 ? zs / zw : 0;
    }
    // Spitzen über dem gleitenden Mittel
    const raw = []; let last = -99;
    for (let t = 1; t < nF - 1; t++) {
      const v = odf[t]; let ok = true;
      for (let k = Math.max(0, t - 3); k <= Math.min(nF - 1, t + 3); k++) if (odf[k] > v) { ok = false; break; }
      if (!ok) continue;
      let m = 0, c = 0; for (let k = Math.max(0, t - 10); k <= Math.min(nF - 1, t + 7); k++) { m += odf[k]; c++; } m /= c;
      if (v < m + 0.3 || t - last < 3) continue;
      last = t; raw.push({ f: t, s: v, m });
    }
    // Merkmale
    const pctA = (a, q) => { const b = Float32Array.from(a).sort(); return b[Math.min(b.length - 1, Math.floor(b.length * q))] || 1e-6; };
    const loc = [], locE = []; for (let t = 0; t < nF; t += 50) { const a = Math.max(0, t - 300), b = Math.min(nF, t + 300); loc.push(pctA(odf.subarray(a, b), 0.9)); locE.push(pctA(en.subarray(a, b), 0.9)); }
    const g95 = pctA(odf, 0.95), e95 = pctA(en, 0.95);
    const prob = x => {
      if (!MODEL) return Math.min(1, Math.max(0, x[0]));
      const z = [...x, x[0] * x[0], x[0] * x[1], x[3] * x[0], x[9] * x[0], Math.sqrt(Math.min(3, Math.max(0, x[0])))];
      let s = MODEL.w[z.length]; for (let j = 0; j < z.length; j++) s += MODEL.w[j] * (z[j] - MODEL.mu[j]) / MODEL.sd[j];
      return 1 / (1 + Math.exp(-s));
    };
    const out = [];
    for (const o of raw) {
      const f = o.f, li = Math.min(loc.length - 1, Math.round(f / 50)), l = loc[li];
      let pre = 1e9; for (let k = Math.max(0, f - 8); k < f; k++) pre = Math.min(pre, odf[k]);
      const gs = []; let gsum = 0; for (let g = 0; g < G; g++) { const v = gf[f * G + g] + (gf[(f + 1) * G + g] || 0); gs.push(v); gsum += v; }
      const eRise = (en[Math.min(nF - 1, f + 2)] - Math.min(en[Math.max(0, f - 3)], en[Math.max(0, f - 2)])) / (e95 || 1);
      const x = [(o.s - o.m) / l, o.s / g95, o.s / l, (o.s - pre) / (o.s + 1e-9), ...gs.map(v => v / (gsum + 1e-9)), en[f] / e95, en[f] / (locE[li] || 1), eRise, Math.log(1 + o.s)];
      const p = prob(x);
      if (p < 0.3) continue;
      out.push({ t: Math.round((f * hop + N / 2) / sr2 * 1000) / 1000, p: Math.round(p * 1000) / 1000, x: Math.round(x[0] * 1000) / 1000, a: Math.round(Math.min(2, en[f] / e95) * 1000) / 1000,
        lo: Math.round(x[4] * 100) / 100, mi: Math.round(x[5] * 100) / 100, hi: Math.round((x[6] + x[7]) * 100) / 100, z: Math.round((zf[f] || zf[f + 1] || 7) * 1000) / 1000 });
    }
    // Verlauf je 0,1 s: Lautstärke (log-Spektrum) und Bass-Anteil, für ruhige Stellen, Aufbau und Drop
    const env = { fps: 10, e: [], lo: [], fl: [], ch: [] };
    // Tonklassen (C, C#, … H) aus 80–2000 Hz – für Akkord-Wechsel (Takt-Anfang)
    const pc = fb.map(x => x.f >= 80 && x.f <= 2000 ? ((Math.round(12 * Math.log2(x.f / 440)) + 69) % 12 + 12) % 12 : -1);
    for (let t = 0; t + 10 <= nF; t += 10) {
      let e = 0, lo = 0, fl = 0; const ch = new Array(12).fill(0);
      for (let k = t; k < t + 10; k++) { e += en[k]; fl += odf[k]; for (let b = 0; b < B; b++) { const v = S[k * B + b]; if (fb[b].f < 150) lo += v; if (pc[b] >= 0) ch[pc[b]] += Math.pow(10, v) - 1; } }
      env.e.push(Math.round(e / 10 / e95 * 1000) / 1000); env.lo.push(Math.round(lo / 10 * 100) / 100); env.fl.push(Math.round(fl / 10 / g95 * 1000) / 1000);
      const mx = Math.max(...ch) || 1; env.ch.push(ch.map(v => Math.round(v / mx * 100) / 100));
    }
    return { onsets: out, env };
  }

  // ---------- Hauptfunktion ----------
  // x: Mono-Signal, sr: Abtastrate
  async function core(x, sr, progress = () => {}) {
    progress(0.01);
    const { down, sr2, N } = prep(sr);
    const len = Math.floor(x.length / down), y = new Float32Array(len);
    for (let i = 0; i < len; i++) { let v = 0; for (let k = 0; k < down; k++) v += x[i * down + k]; y[i] = v / down; }
    const hop = sr2 / FPS, T = fftTables(N);
    const nF = Math.max(8, Math.floor((len - N) / hop) + 1);
    const frameTime = f => (f * hop + N / 2) / sr2;
    const bands = bandsFor(sr2, N), B = bands.length;
    // 1. Spektrogramm in Halbton-Bändern
    const M = new Float32Array(nF * B), rms = new Float32Array(nF);
    const win = new Float32Array(N); for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);
    const re = new Float32Array(N), im = new Float32Array(N), mag = new Float32Array(N / 2);
    for (let t = 0; t < nF; t++) {
      const st = Math.round(t * hop);
      let e = 0;
      for (let i = 0; i < N; i++) { const v = y[st + i] || 0; e += v * v; re[i] = v * win[i]; im[i] = 0; }
      rms[t] = Math.sqrt(e / N);
      fft(re, im, T);
      for (let k = 1; k < N / 2; k++) mag[k] = Math.sqrt(re[k] * re[k] + im[k] * im[k]) / (N / 4);
      for (let b = 0; b < B; b++) {
        let m = 0; for (let k = bands[b].lo; k < bands[b].hi; k++) m += mag[k] * mag[k];
        M[t * B + b] = Math.sqrt(m / (bands[b].hi - bands[b].lo));
      }
      if (t % 1500 === 1499) { progress(0.02 + 0.2 * t / nF); await tick(); }
    }
    progress(0.22); await tick();
    // 2. Masken je Spur (Werte 0…1 je Bild und Band)
    const ST = ['kick', 'snare', 'hat', 'bass', 'keys', 'voc'];
    const fw = (lo1, lo2, hi1, hi2) => bands.map(b => { const c = b.c; return c <= lo1 || c >= hi2 ? 0 : c < lo2 ? (c - lo1) / (lo2 - lo1) : c <= hi1 ? 1 : (hi2 - c) / (hi2 - hi1); });
    const W = {
      kick: fw(28, 40, 120, 180), snare: fw(140, 220, 3500, 6000), hat: fw(4500, 7000, 11000, 12000),
      bass: fw(30, 40, 220, 320), keys: fw(200, 280, 1100, 1600), voc: fw(1000, 1400, 5000, 8000)
    };
    let maskAt;
    {
      // HPSS: waagerecht (Töne) = Median über die Zeit (±8 Bilder), senkrecht (Schlagzeug) = Median über die Bänder (±4)
      const P = new Float32Array(nF * B), buf = new Float32Array(17);
      for (let t = 0; t < nF; t++) {
        for (let b = 0; b < B; b++) {
          let n = 0; for (let q = Math.max(0, t - 8); q <= Math.min(nF - 1, t + 8); q++) buf[n++] = M[q * B + b];
          const h = median(buf, n);
          n = 0; for (let q = Math.max(0, b - 4); q <= Math.min(B - 1, b + 4); q++) buf[n++] = M[t * B + q];
          const p = median(buf, n);
          P[t * B + b] = (p * p) / (p * p + h * h + 1e-12);
        }
        if (t % 2000 === 1999) { progress(0.22 + 0.2 * t / nF); await tick(); }
      }
      maskAt = (s, t, b) => { const p = P[t * B + b]; return s === 'kick' || s === 'snare' || s === 'hat' ? p : 1 - p; };
    }
    progress(0.45); await tick();
    // 3. Lautstärke des ganzen Liedes (für „a“ und um leise Stellen zu erkennen)
    const loudRef = pct(rms, 0.9) || 1e-6;
    const level = movMean(rms, 15); for (let i = 0; i < nF; i++) level[i] /= loudRef;
    const audible = i => (level[Math.max(0, Math.min(nF - 1, Math.round(i)))] || 0) >= 0.03;
    let mixRef = 0; { const e = new Float32Array(nF); for (let t = 0; t < nF; t++) { let s = 0; for (let b = 0; b < B; b++) s += M[t * B + b] * M[t * B + b]; e[t] = Math.sqrt(s); } mixRef = pct(e, 0.95) || 1e-6; }
    const bassData = lowpass(y, sr2, 150);
    function refine(data, t, back = 0.04, fwd = 0.02) {
      const WINs = Math.round(sr2 * 0.003), STP = Math.max(1, Math.round(sr2 * 0.0005));
      const c = Math.round(t * sr2), from = Math.max(0, c - Math.round(sr2 * back)), to = Math.min(data.length - WINs - 1, c + Math.round(sr2 * fwd));
      let prev = -1, best = 0, bt = -1;
      for (let p = from; p < to; p += STP) {
        let e = 0; for (let j = 0; j < WINs; j++) e += data[p + j] * data[p + j];
        e = Math.sqrt(e / WINs);
        if (prev >= 0 && e - prev > best) { best = e - prev; bt = p + WINs; }
        prev = e;
      }
      return bt >= 0 ? bt / sr2 : t;
    }
    const r3 = v => Math.round(v * 1000) / 1000;
    // Einstellungen je Spur: Schwelle über der Umgebung, Mindestabstand (s), Fluss-Abstand (Bilder)
    const CFG = {
      kick: { k: 1.2, floor: 0.15, gap: 0.09, lag: 2 }, snare: { k: 1.2, floor: 0.15, gap: 0.08, lag: 2 }, hat: { k: 1.2, floor: 0.14, gap: 0.06, lag: 1 },
      bass: { k: 1.12, floor: 0.14, gap: 0.09, lag: 3 }, keys: { k: 1.12, floor: 0.14, gap: 0.07, lag: 3 }, voc: { k: 1.12, floor: 0.14, gap: 0.07, lag: 3 }
    };
    const streams = {};
    const S = new Float32Array(nF * B), E = new Float32Array(nF), Z = new Float32Array(nF);
    for (let si = 0; si < ST.length; si++) {
      const name = ST[si], w = W[name], c = CFG[name];
      const bl = []; for (let b = 0; b < B; b++) if (w[b] > 0) bl.push(b);
      // Spur-Spektrogramm, je Band ausgeglichen (geteilt durch einen langsam fallenden Spitzenwert, ~6 s)
      for (let t = 0; t < nF; t++) {
        let e = 0, zb = 0, zm = 0;
        for (const b of bl) { const v = maskAt(name, t, b) * w[b] * M[t * B + b]; S[t * B + b] = v; e += v * v; if (v > zm) { zm = v; zb = b; } }
        E[t] = Math.sqrt(e); Z[t] = zb;
      }
      const decay = Math.exp(Math.log(0.05) / (6 * FPS));
      for (const b of bl) {
        let mx = 0; for (let t = 0; t < nF; t++) if (S[t * B + b] > mx) mx = S[t * B + b];
        const floor = Math.max(1e-7, mixRef * 0.0015, mx * 0.02);
        let Pk = floor;
        for (let t = 0; t < nF; t++) { const v = S[t * B + b]; Pk = Math.max(v, Pk * decay, floor); S[t * B + b] = Math.log1p(10 * v / Pk); }
      }
      // Fluss: Zuwachs gegenüber dem Maximum der Nachbarbänder einige Bilder vorher (übersieht Vibrato)
      const fl = new Float32Array(nF);
      for (let t = c.lag; t < nF; t++) {
        let s = 0; const p = (t - c.lag) * B;
        for (const b of bl) { const prev = Math.max(S[p + b], b > 0 ? S[p + b - 1] : 0, b + 1 < B ? S[p + b + 1] : 0); const d = S[t * B + b] - prev; if (d > 0) s += d * w[b]; }
        fl[t] = s;
      }
      const sm = new Float32Array(nF); for (let i = 0; i < nF; i++) sm[i] = 0.25 * (fl[i - 1] || 0) + 0.5 * fl[i] + 0.25 * (fl[i + 1] || 0);
      const nr = pct(sm, 0.97) || 1e-9; for (let i = 0; i < nF; i++) sm[i] = Math.min(3, sm[i] / nr);
      const A = agc(sm, 200, 0.08), mean = movMean(A, 25), gap = Math.round(FPS * c.gap), out = [];
      let last = -1e9;
      for (let i = 2; i < nF - 2; i++) {
        if (!audible(i) || A[i] < mean[i] * c.k + c.floor) continue;
        let isMax = true; for (let q = -3; q <= 3; q++) if (q && A[i + q] > A[i]) { isMax = false; break; }
        if (!isMax) continue;
        // echte Lautstärke der Spur kurz nach dem Anschlag (im Verhältnis zum lauten Teil des ganzen Liedes)
        let ea = 0; for (let q = 0; q <= 4 && i + q < nF; q++) ea = Math.max(ea, E[i + q]);
        const a = ea / mixRef;
        if (a < 0.02) continue;
        if (i - last < gap) { if (out.length && A[i] > out[out.length - 1].A) out.pop(); else continue; }
        out.push({ f: i, A: A[i], a }); last = i;
      }
      // Dauer (für lange Töne): so lange die Spur nach dem Anschlag über der Hälfte bleibt
      streams[name] = out.map((o, j) => {
        let e0 = 0; for (let q = 0; q <= 4 && o.f + q < nF; q++) e0 = Math.max(e0, E[o.f + q]);
        const nxt = j + 1 < out.length ? out[j + 1].f : nF; let f = o.f + 2;
        while (f < nxt && f < o.f + 3 * FPS && E[f] >= e0 * 0.45) f++;
        const tf = frameTime(o.f) - 0.012;
        const t = name === 'kick' || name === 'bass' ? refine(y, refine(bassData, tf, 0.05, 0.03), 0.02, 0.006) : refine(y, tf, 0.035, 0.02);
        const zf = Math.min(nF - 1, o.f + 2);
        return { t: r3(t), s: r3(Math.min(2, o.A / 2)), a: r3(Math.min(2, o.a)), z: r3(Math.log2(bands[Z[zf]].c)), d: r3((f - o.f) / FPS) };
      });
      progress(0.45 + 0.4 * (si + 1) / ST.length); await tick();
    }
    progress(0.97); await tick();
    const on = onsetsOf(y, sr2);
    return { streams, onsets: on.onsets, env: on.env, fps: FPS };
  }
  return { core, bandsFor, prep, onsetsOf };
};

// ---------- Raster prüfen und Takt-Anfänge (auf der Seite, schnell) ----------
const QuasarGrid = (() => {
  const SUBS = [[0, 1], [0.5, 0.6], [0.25, 0.35], [0.75, 0.35], [1 / 3, 0.3], [2 / 3, 0.3]];
  // Wie gut erklärt ein Raster die sicheren Anschläge? (Anteil ihres Gewichts nah an Schlag/Achtel/Sechzehntel/Triole)
  function fit(beats, ons, tol = 0.03) {
    let on = 0, all = 0, j = 0;
    for (const o of ons) {
      while (j + 1 < beats.length && beats[j + 1] <= o.t) j++;
      const a = beats[j], b = beats[j + 1]; if (b === undefined || o.t < a - tol) continue;
      all += o.w; const L = b - a, f = (o.t - a) / L;
      let best = 0; for (const [q, w] of SUBS) { const d = Math.abs(f - q) * L, d1 = Math.abs(f - 1) * L; if (d < tol) best = Math.max(best, w); if (q === 0 && d1 < tol) best = 1; }
      on += o.w * (best > 0 ? 1 : 0);
    }
    return all ? on / all : 0;
  }
  // Ein durchgehendes Raster mit festem Tempo, das am besten zu den Anschlägen passt (mit langsamem Nachführen)
  const PH = [[0, 1], [0.5, 0.55], [0.25, 0.12], [0.75, 0.12], [1 / 3, 0.1], [2 / 3, 0.1]];
  function constantGrid(ons, bpm0, t0, t1) {
    const score = (L, ph) => { let s = 0; for (const o of ons) { const f = ((o.t - ph) / L) % 1, ff = f < 0 ? f + 1 : f; for (const [q, w] of PH) { const d = Math.min(Math.abs(ff - q), Math.abs(ff - q - 1), Math.abs(ff - q + 1)) * L; if (d < 0.025) { s += o.w * w * (1 - d / 0.025); break; } } } return s; };
    let best = { s: -1 };
    for (let r = -0.02; r <= 0.0201; r += 0.0025) {
      const L = 60 / (bpm0 * (1 + r));
      for (let ph = 0; ph < L; ph += 0.005) { const sc = score(L, ph); if (sc > best.s) best = { s: sc, L, ph }; }
    }
    // Feinschliff von Tempo und Phase
    for (let it = 0; it < 2; it++) {
      for (let dl = -0.0006; dl <= 0.00061; dl += 0.0001) for (let dp = -0.004; dp <= 0.0041; dp += 0.001) { const sc = score(best.L + dl, best.ph + dp); if (sc > best.s) best = { s: sc, L: best.L + dl, ph: best.ph + dp }; }
    }
    const { L, ph } = best, out = [];
    for (let t = ph - Math.ceil((ph - t0) / L) * L; t <= t1 + 1e-6; t += L) if (t >= t0 - 1e-6) out.push(t);
    // langsames Nachführen (wie ein Phasenregelkreis): je 4 Schläge die beste kleine Verschiebung um die bisherige
    // (±20 ms je Schritt, darf sich aufsummieren), danach geglättet
    const shift = out.map(() => 0); let cur = 0;
    const loc = (a, b) => ons.filter(o => o.t >= a && o.t < b);
    const sc = (list, d) => { let s = 0; for (const o of list) { const f = ((o.t - ph - d) / L) % 1, ff = f < 0 ? f + 1 : f; for (const [q, w] of PH) { const dd = Math.min(Math.abs(ff - q), Math.abs(ff - q - 1), Math.abs(ff - q + 1)) * L; if (dd < 0.02) { s += o.w * w * (1 - dd / 0.02); break; } } } return s; };
    for (let i = 0; i < out.length; i += 4) {
      const list = loc(out[Math.max(0, i - 4)], out[Math.min(out.length - 1, i + 8)] + L);
      if (list.length >= 4) { let bs = -1, bd = cur; for (let d = cur - 0.02; d <= cur + 0.0201; d += 0.002) { const v = sc(list, d) - 0.02 * Math.abs(d - cur) / 0.02 * list.length * 0.05; if (v > bs) { bs = v; bd = d; } } cur = Math.max(-L * 0.45, Math.min(L * 0.45, bd)); }
      for (let k = i; k < Math.min(out.length, i + 4); k++) shift[k] = cur;
    }
    const sm = shift.map((_, i) => { let s = 0, c = 0; for (let k = Math.max(0, i - 6); k <= Math.min(shift.length - 1, i + 6); k++) { s += shift[k]; c++; } return s / c; });
    return out.map((t, i) => t + sm[i]);
  }
  // Schlag- oder Zwischenschlag-Phase: Bassdrum und Snare gehören auf den Schlag
  function phaseScore(beats, list) { let on = 0, off = 0, j = 0; for (const o of list) { while (j + 1 < beats.length && beats[j + 1] <= o.t) j++; const a = beats[j], b = beats[j + 1]; if (b === undefined) continue; const L = b - a, f = (o.t - a) / L; if (Math.min(f, 1 - f) * L < 0.03) on += o.s; else if (Math.abs(f - 0.5) * L < 0.03) off += o.s; } return { on, off }; }
  // Takt-Anfang (welcher von 4 Schlägen ist die „1“?): Akkord-Wechsel und Lautstärke-Sprünge kommen fast
  // immer auf der 1, die Snare auf 2 und 4, die Bassdrum eher auf 1 und 3
  function barPhase(beats, onsets, streams, env) {
    const n = beats.length; if (n < 16) return 0;
    const T = i => beats[Math.max(0, Math.min(n - 1, i))].t ?? beats[i];
    const near = (list, t, w = 0.04) => { let lo = 0, hi = list.length; while (lo < hi) { const m = (lo + hi) >> 1; if (list[m].t < t - w) lo = m + 1; else hi = m; } let m = 0; for (let k = lo; k < list.length && list[k].t <= t + w; k++) m = Math.max(m, list[k].s || 1); return m; };
    const K = (streams.kick || []).filter(o => o.s >= 0.5), Sn = (streams.snare || []).filter(o => o.s >= 0.5);
    const CH = env && env.ch || [], E = env && env.e || [];
    const chroma = (a, b) => { const v = new Array(12).fill(0); for (let k = Math.max(0, Math.round(a * 10)); k < Math.min(CH.length, Math.round(b * 10)); k++) for (let c = 0; c < 12; c++) v[c] += CH[k][c]; return v; };
    const cos = (u, v) => { let s = 0, a = 0, b = 0; for (let c = 0; c < 12; c++) { s += u[c] * v[c]; a += u[c] * u[c]; b += v[c] * v[c]; } return a && b ? s / Math.sqrt(a * b) : 1; };
    const mean = (a, b) => { let s = 0, c = 0; for (let k = Math.max(0, Math.round(a * 10)); k < Math.min(E.length, Math.round(b * 10)); k++) { s += E[k]; c++; } return c ? s / c : 0; };
    const f = { h: [], j: [], k: [], s: [] };
    for (let i = 0; i < n; i++) {
      const t = T(i);
      f.h.push(CH.length ? 1 - cos(chroma(T(i - 2), t), chroma(t, T(i + 2))) : 0);
      f.j.push(Math.max(0, mean(t, T(i + 2)) - mean(T(i - 2), t)));
      f.k.push(near(K, t)); f.s.push(near(Sn, t));
    }
    const z = a => { const m = a.reduce((x, y) => x + y, 0) / a.length; const sd = Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length) || 1; return a.map(v => (v - m) / sd); };
    const h = z(f.h), jj = z(f.j), k = z(f.k), sn = z(f.s);
    const sc = [0, 0, 0, 0];
    for (let i = 0; i < n; i++) for (let ph = 0; ph < 4; ph++) {
      const pos = ((i - ph) % 4 + 4) % 4;
      sc[ph] += pos === 0 ? 1.2 * h[i] + 0.8 * jj[i] + 0.3 * k[i] - 0.4 * sn[i] : pos === 2 ? 0.2 * h[i] + 0.2 * k[i] - 0.4 * sn[i] : 0.4 * sn[i] - 0.1 * k[i];
    }
    let best = 0; for (let ph = 1; ph < 4; ph++) if (sc[ph] > sc[best]) best = ph;
    return best;
  }
  // Wie gut (über dem Zufall) liegen die sicheren Anschläge auf Schlägen und Achteln?
  function fitStrict(beats, ons, tol = 0.025) {
    let on = 0, all = 0, j = 0, Ls = 0, nL = 0;
    for (const o of ons) {
      while (j + 1 < beats.length && beats[j + 1] <= o.t) j++;
      const a = beats[j], b = beats[j + 1]; if (b === undefined || o.t < a - tol) continue;
      const L = b - a, f = (o.t - a) / L; all += o.w; Ls += L; nL++;
      if (Math.min(f, 1 - f) * L < tol) on += o.w; else if (Math.abs(f - 0.5) * L < tol) on += 0.8 * o.w;
    }
    if (!all) return 0;
    const chance = Math.min(0.9, 4 * tol / (Ls / nL));
    return (on / all - chance) / (1 - chance);
  }
  // Tempo-Kandidaten aus der Periodizität der Anschläge (Autokorrelation eines Impulszugs, 100 Bilder/s)
  function periodBpms(ons, t1) {
    const N = Math.ceil(t1 * 100) + 10, x = new Float32Array(N);
    for (const o of ons) { const i = Math.round(o.t * 100); if (i >= 0 && i < N) x[i] += o.w; }
    const sm = new Float32Array(N); for (let i = 1; i < N - 1; i++) sm[i] = 0.25 * x[i - 1] + 0.5 * x[i] + 0.25 * x[i + 1];
    const ac = l => { let s = 0; for (let i = l; i < N; i++) s += sm[i] * sm[i - l]; return s; };
    const cache = {}; const A = l => cache[l] ?? (cache[l] = ac(l));
    const out = [];
    for (let bpm = 60; bpm <= 200; bpm += 0.5) { const l = 6000 / bpm; const a = k => { const lo = Math.floor(l * k), f = l * k - lo; return A(lo) * (1 - f) + A(lo + 1) * f; }; out.push([bpm, a(1) + 0.6 * a(2) + 0.4 * a(4)]); }
    return out.filter((o, i) => i > 0 && i + 1 < out.length && o[1] >= out[i - 1][1] && o[1] >= out[i + 1][1]).sort((a, b) => b[1] - a[1]).slice(0, 4).map(o => o[0]);
  }
  // Abschnittsweise Nova übernehmen, wo das durchgehende Raster klar schlechter passt (Übergänge, Tempo-Knicke):
  // je 16 Schläge die Passung vergleichen, Viterbi mit Wechselkosten, an den Nahtstellen keine zu kurzen Abstände
  function mergeLocal(g, nv, ons) {
    const n = g.length, B = 16, nb = Math.ceil(n / B); if (nb < 3) return g;
    const ev = [];
    for (let k = 0; k < nb; k++) { const a = g[k * B], b = g[Math.min(n - 1, (k + 1) * B)]; const o = ons.filter(x => x.t >= a && x.t < b); if (o.length < 8) { ev.push(0); continue; }
      const gn = nv.filter(t => t >= a - 1 && t <= b + 1), gc = g.filter(t => t >= a - 1 && t <= b + 1); ev.push((fitStrict(gn, o) - fitStrict(gc, o)) * Math.sqrt(o.length)); }
    const C = 1.2; let sc = [0, -C]; const bp = [];
    for (let k = 0; k < nb; k++) { const b0 = sc[0] >= sc[1] - C ? 0 : 1, b1 = sc[1] >= sc[0] - C ? 1 : 0; bp.push([b0, b1]); sc = [sc[b0] - (b0 ? C : 0), sc[b1] - (b1 ? 0 : C) + ev[k] - 0.1]; }
    const st = new Array(nb); let cur = sc[0] >= sc[1] ? 0 : 1; for (let k = nb - 1; k >= 0; k--) { st[k] = cur; cur = bp[k][cur]; }
    if (!st.some(v => v)) return g;
    const pick = []; for (let k = 0; k < nb; k++) { const a = k ? g[k * B] : -1e9, b = k + 1 < nb ? g[(k + 1) * B] : 1e9; for (const t of (st[k] ? nv : g)) if (t >= a && t < b) pick.push(t); }
    const L = (g[n - 1] - g[0]) / (n - 1), out = [];
    for (const t of pick) { if (out.length && t - out[out.length - 1] < 0.6 * L) continue; out.push(t); }
    return out;
  }
  // Raster des Liedes festlegen: Nova-Schläge oder ein durchgehendes Raster – das, was die Anschläge besser erklärt
  function choose(base, res) {
    const B = base.beats || []; if (B.length < 16) return { beats: B, how: 'nova' };
    const ons = res.onsets.filter(o => o.p >= 0.7).map(o => ({ t: o.t, w: o.p }));
    if (ons.length < 40) return { beats: B, how: 'nova' };
    const bt = B.map(b => b.t), ibi = []; for (let i = 1; i < bt.length; i++) ibi.push(bt[i] - bt[i - 1]);
    const med = ibi.slice().sort((a, b) => a - b)[ibi.length >> 1], nova = 60 / med;
    const fitNova = fitStrict(bt, ons);
    // Kandidaten: Nova-Tempo und Periodizität der Anschläge (in Novas Oktave gebracht)
    const cand = [nova];
    for (let p of periodBpms(ons, bt[bt.length - 1])) { while (p < nova * 0.75) p *= 2; while (p > nova * 1.4) p /= 2; if (p >= nova * 0.75 && !cand.some(c => Math.abs(c / p - 1) < 0.02)) cand.push(p); }
    let best = null;
    for (const bpm of cand) { const cg = constantGrid(ons, bpm, bt[0], bt[bt.length - 1]); const f = fitStrict(cg, ons); if (!best || f > best.f) best = { cg, f }; }
    let cg = best.cg, fitC = best.f;
    // Phase: Die stärksten Akzente eines Liedes liegen auf dem Schlag, nicht dazwischen (an 23 Liedern geprüft)
    let strong = res.onsets.filter(o => o.p >= 0.8 && o.x >= 1.5); if (strong.length < 30) strong = res.onsets.filter(o => o.p >= 0.75 && o.x >= 1.1);
    const onOff = g => { let on = 0, off = 0, j = 0; for (const o of strong) { while (j + 1 < g.length && g[j + 1] <= o.t) j++; const a = g[j], b = g[j + 1]; if (b === undefined) continue; const L = b - a, f = (o.t - a) / L; if (Math.min(f, 1 - f) * L < 0.03) on++; else if (Math.abs(f - 0.5) * L < 0.03) off++; } return { on, off }; };
    const oo = onOff(cg); if (oo.off > oo.on) { cg = cg.slice(0, -1).map((t, i) => (t + cg[i + 1]) / 2); fitC = fitStrict(cg, ons); }
    // Abschnittsweise: Springt das Lied (Übergang, kurzer Tempo-Knick) um einen halben Schlag, wandert das Raster mit
    cg = mergeLocal(cg, bt, ons); fitC = fitStrict(cg, ons);
    const useC = fitC >= fitNova - 0.005 && fitC > 0.25;
    if (!useC) return { beats: B, how: 'nova', fitNova, fitC };
    // Felder der Nova-Schläge (Lautstärke usw.) vom nächstgelegenen Nova-Schlag übernehmen
    let j = 0;
    const nb = cg.map((t, i) => { while (j + 1 < B.length && Math.abs(B[j + 1].t - t) <= Math.abs(B[j].t - t)) j++; const src = B[j]; return Object.assign({}, src, { t, i, sub: undefined, bpm: Math.round(60 / ((cg[i + 1] || t + (t - cg[i - 1])) - t)) }); });
    return { beats: nb, how: 'konstant', fitNova, fitC };
  }
  return { fit, constantGrid, choose, barPhase };
})();

// ---------- Auf der Seite ----------
const Quasar = (() => {
  let worker = null, workerFailed = false, seq = 0, local = null;
  const pending = {};
  const Q = () => local || (local = QUASAR_SRC());
  function getWorker() {
    if (worker || workerFailed) return worker;
    try {
      const src = `const Q = (${QUASAR_SRC.toString()})();
        onmessage = async e => {
          const { id, x, sr } = e.data;
          try { const r = await Q.core(x, sr, p => postMessage({ id, p })); postMessage({ id, r }); }
          catch (err) { postMessage({ id, err: String(err && err.message || err) }); }
        };`;
      worker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      worker.onmessage = e => {
        const d = e.data, job = pending[d.id]; if (!job) return;
        if (d.p !== undefined) { job.progress(d.p); return; }
        delete pending[d.id];
        if (d.err) job.reject(new Error(d.err)); else job.resolve(d.r);
      };
      worker.onerror = e => { e.preventDefault && e.preventDefault(); workerFailed = true; worker = null; for (const k in pending) { const j = pending[k]; delete pending[k]; runHere(j); } };
    } catch (e) { workerFailed = true; worker = null; }
    return worker;
  }
  function runHere(job) { Q().core(job.x, job.sr, job.progress).then(job.resolve, job.reject); }
  function mono(buffer) {
    const c0 = buffer.getChannelData(0), c1 = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : null;
    const x = new Float32Array(c0.length);
    for (let i = 0; i < x.length; i++) x[i] = c1 ? (c0[i] + c1[i]) * 0.5 : c0[i];
    return x;
  }
  function streams(buffer, progress) {
    const x = mono(buffer);
    return new Promise((resolve, reject) => {
      const job = { x, sr: buffer.sampleRate, progress, resolve, reject };
      const w = getWorker();
      if (!w) { runHere(job); return; }
      const id = ++seq; pending[id] = job;
      try { w.postMessage({ id, x, sr: buffer.sampleRate }); } catch (e) { delete pending[id]; runHere(job); }
    });
  }
  // Fertige Analyse aus Nova-Schlägen + Quasar-Ergebnis (auch für Tests ohne Browser)
  function finish(base, res) {
    if (base.dbg) delete base.dbg;
    const g = QuasarGrid.choose(base, res);
    const out = Object.assign(base, { v: 'q5.3', engine: 'v3', streams: res.streams, onsets: res.onsets, env: res.env, grid: g.how, gridFit: [g.fitNova, g.fitC].map(v => v === undefined ? null : Math.round(v * 1000) / 1000) });
    if (g.how !== 'nova') { out.novaBeats = undefined; out.beats = g.beats; const L = []; for (let i = 1; i < g.beats.length; i++) L.push(g.beats[i].t - g.beats[i - 1].t); L.sort((a, b) => a - b); out.beatLen = L[L.length >> 1] || out.beatLen; out.bpm = Math.round(60 / out.beatLen); }
    out.bar0 = QuasarGrid.barPhase(out.beats, res.onsets, res.streams, res.env);
    return out;
  }
  // Komplette Analyse: Schläge (Nova) 35 %, Anschläge und Spuren der Rest
  async function analyze(buffer, opts = {}) {
    const progress = opts.progress || (() => {});
    const base = await Beat2.analyze(buffer, p => progress(p * 0.35));
    const st = await streams(buffer, p => progress(0.35 + p * 0.65));
    return finish(base, st);
  }
  return { analyze, streams, finish };
})();
