// =====================================================================
// TAKT-ERKENNUNG QUASAR (v2.6) – für eigene Lieder
// Baut auf der Schlag-Erkennung von Nova (js/beat2.js) auf und zerlegt die
// Musik zusätzlich in einzelne Spuren („Ströme“), in denen jeder Anschlag
// gesucht wird:
//   🥁 Bassdrum (kick) · Snare/Klatschen (snare) · Hi-Hat/Becken (hat)
//   🎸 Bass (bass) · 🎹 Akkorde/Klavier/Synthie (keys) · 🎤 Gesang/Melodie (voc)
//
// 🌀 Quasar 5.1 (ohne KI): trennt Schlagzeug und Töne mit „HPSS“ – Schlagzeug ist
//    im Spektrogramm senkrecht (alle Frequenzen kurz), Töne waagerecht (eine
//    Frequenz lange). Ein Median-Filter quer und längs trennt beides; dann
//    teilen Frequenzbereiche in die einzelnen Spuren auf. Gesang und Melodie
//    sind ohne KI nicht sicher von Klavier/Synthie zu trennen: „voc“ ist hier
//    die hohe Melodie, „keys“ die mittlere Lage.
// 🤖 Quasar 5.2 KI: Ein künstliches neuronales Netz (Spleeter, Deezer, MIT-Lizenz)
//    trennt Gesang, Schlagzeug, Bass und den Rest – siehe js/quasar-ki.js. Die
//    Rechnung läuft komplett auf dem eigenen Gerät, ohne Internet.
//
// Beide Versionen liefern dieselbe Form: analysis.streams = { kick: [...], … },
// jeder Anschlag { t: Zeit, s: Stärke in seiner Umgebung, a: echte Lautstärke
// im Verhältnis zum ganzen Lied, z: Tonhöhe (log2 Hz), d: Dauer (s) }.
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

  // ---------- Hauptfunktion ----------
  // x: Mono-Signal, sr: Abtastrate, ki: null oder { fps, t0, T, nb, data: Uint8Array(4·T·nb) }
  //   (Masken der KI je Band und Bild, Reihenfolge Gesang, Schlagzeug, Bass, Rest)
  async function core(x, sr, ki, progress = () => {}) {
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
      bass: ki ? fw(25, 30, 350, 600) : fw(30, 40, 220, 320), keys: ki ? fw(60, 120, 6000, 11000) : fw(200, 280, 1100, 1600),
      voc: ki ? fw(80, 120, 7000, 11000) : fw(1000, 1400, 5000, 8000)
    };
    let maskAt;
    if (ki) {
      // KI-Masken: zeitlich auf unsere Bilder umrechnen (linear), je Spur die passende Maske
      const KI = { kick: 1, snare: 1, hat: 1, bass: 2, keys: 3, voc: 0 }, kd = ki.data, KT = ki.T, nb = ki.nb;
      maskAt = (s, t, b) => {
        const ft = (frameTime(t) - ki.t0) * ki.fps, i0 = Math.max(0, Math.min(KT - 1, Math.floor(ft))), i1 = Math.min(KT - 1, i0 + 1), w = Math.max(0, Math.min(1, ft - i0));
        const bb = Math.min(nb - 1, b), base = KI[s] * KT * nb;
        return ((1 - w) * kd[base + i0 * nb + bb] + w * kd[base + i1 * nb + bb]) / 255;
      };
    } else {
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
      progress(0.45 + 0.55 * (si + 1) / ST.length); await tick();
    }
    return { streams, fps: FPS };
  }
  return { core, bandsFor, prep };
};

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
          const { id, x, sr, ki } = e.data;
          try { const r = await Q.core(x, sr, ki, p => postMessage({ id, p })); postMessage({ id, r }); }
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
  function runHere(job) { Q().core(job.x, job.sr, job.ki, job.progress).then(job.resolve, job.reject); }
  function mono(buffer) {
    const c0 = buffer.getChannelData(0), c1 = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : null;
    const x = new Float32Array(c0.length);
    for (let i = 0; i < x.length; i++) x[i] = c1 ? (c0[i] + c1[i]) * 0.5 : c0[i];
    return x;
  }
  function streams(buffer, ki, progress) {
    const x = mono(buffer);
    return new Promise((resolve, reject) => {
      const job = { x, sr: buffer.sampleRate, ki, progress, resolve, reject };
      const w = getWorker();
      if (!w) { runHere(job); return; }
      const id = ++seq; pending[id] = job;
      try { w.postMessage({ id, x, sr: buffer.sampleRate, ki }); } catch (e) { delete pending[id]; runHere(job); }
    });
  }
  // Ist das KI-Paket (Ordner ki/) dabei?
  const kiAvailable = () => typeof window !== 'undefined' && !!(window.QK_INFO && window.QK_INFO.present) && typeof QuasarKI !== 'undefined';
  // Komplette Analyse: Schläge (Nova) + Spuren. opts.ki: mit KI trennen (Quasar 5.2)
  async function analyze(buffer, opts = {}) {
    const progress = opts.progress || (() => {});
    const useKI = !!opts.ki && kiAvailable();
    // Anteile am Fortschritt: Schläge 25 %, (KI 50 %), Spuren der Rest
    const pB = useKI ? 0.2 : 0.35, pK = useKI ? 0.55 : 0;
    const base = await Beat2.analyze(buffer, p => progress(p * pB));
    let masks = null, kiErr = null;
    if (useKI) {
      try {
        const { sr2, N } = Q().prep(buffer.sampleRate);
        masks = await QuasarKI.masks(buffer, Q().bandsFor(sr2, N), p => progress(pB + p * pK));
      } catch (e) { kiErr = String(e && e.message || e); masks = null; }
    }
    const st = await streams(buffer, masks, p => progress(pB + pK + p * (1 - pB - pK)));
    if (base.dbg) delete base.dbg;
    return Object.assign(base, { v: 'q5', engine: 'v3', streams: st.streams, ki: !!masks, kiErr });
  }
  return { analyze, streams, kiAvailable };
})();
