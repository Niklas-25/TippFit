// =====================================================================
// TAKT-ERKENNUNG, Version 2 (v2.4) – für eigene Lieder
// Läuft in einem eigenen Hintergrund-Prozess (Web Worker), damit die Seite
// bedienbar bleibt – auch während man ein Spiel spielt. Geht das nicht
// (alter Browser), läuft dieselbe Rechnung in kleinen Häppchen auf der Seite.
//
// Was ist neu gegenüber Version 1?
//  1. Lautstärke-Ausgleich je Frequenzband („adaptive whitening“): Leise Stellen
//     werden genauso fein untersucht wie laute. Echte Stille bleibt still.
//  2. Tempo-Verlauf statt eines einzigen Tempos: Für jede halbe Sekunde wird das
//     Tempo geschätzt; ein Pfad durch alle Schätzungen (Viterbi) erlaubt
//     Tempowechsel, aber kein nervöses Hin-und-her-Springen.
//  3. Takt-Ebene: Liegen kräftige Bass- oder Schlagzeug-Anschläge regelmäßig
//     zwischen den Schlägen, ist das Lied doppelt so schnell (z. B. 120 statt
//     60 BPM). Vorher wurde oft nur jeder zweite Bass-Ton erkannt.
//  4. Schläge folgen dem Tempo-Verlauf und rasten auf echte Anschläge ein.
//  5. Alle Töne (Bass, Schlagzeug, Melodie) bekommen ihre Stärke im Verhältnis
//     zur Umgebung UND ihre echte Lautstärke – daraus wählt das Spiel später,
//     wie viele Steine es an einer Stelle gibt.
// =====================================================================

const BEAT2_SRC = function () {
  const FPS = 100;
  const tick = () => new Promise(r => setTimeout(r, 0));

  // ---------- Grundbausteine ----------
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
  // Tiefpass (Butterworth 2. Ordnung, zweimal = 4. Ordnung) für den Bass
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
  // Lautstärke-Ausgleich einer Kurve: geteilt durch den gleitenden Mittelwert ihres Quadrats (±W Bilder)
  function agc(f, W, floor) {
    const sq = new Float32Array(f.length); for (let i = 0; i < f.length; i++) sq[i] = f[i] * f[i];
    const m = movMean(sq, W), o = new Float32Array(f.length);
    for (let i = 0; i < f.length; i++) o[i] = f[i] / Math.max(floor, Math.sqrt(m[i]));
    return o;
  }

  // ---------- Hauptfunktion ----------
  async function analyzeCore(x, sr, progress = () => {}) {
    progress(0.01);
    // 1. Auf ~22 kHz herunter (Mittelwert aus 2 Werten = einfacher Tiefpass)
    const down = sr >= 32000 ? 2 : 1, sr2 = sr / down, len = Math.floor(x.length / down), y = new Float32Array(len);
    for (let i = 0; i < len; i++) { let v = 0; for (let k = 0; k < down; k++) v += x[i * down + k]; y[i] = v / down; }
    const N = 1024, hop = sr2 / FPS, T = fftTables(N);
    const nF = Math.max(8, Math.floor((len - N) / hop) + 1);
    const frameTime = f => (f * hop + N / 2) / sr2;
    // Bänder: 1/6 Oktave von 30 Hz bis 11 kHz (mindestens 1 FFT-Bin breit)
    const bands = [];
    { let lo = Math.max(1, Math.round(30 / sr2 * N));
      for (let f = 30 * 1.1225; ; f *= 1.1225) {
        const hi = Math.min(N / 2, Math.max(lo + 1, Math.round(Math.min(f, 11000) / sr2 * N)));
        if (hi > lo) { bands.push({ lo, hi, c: (lo + hi) / 2 * sr2 / N }); lo = hi; }
        if (f >= 11000 || lo >= N / 2) break;
      } }
    const B = bands.length;
    const M = new Float32Array(nF * B), rms = new Float32Array(nF), cen = new Float32Array(nF);
    const win = new Float32Array(N); for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);
    const re = new Float32Array(N), im = new Float32Array(N), mag = new Float32Array(N / 2);
    for (let t = 0; t < nF; t++) {
      const st = Math.round(t * hop);
      let e = 0;
      for (let i = 0; i < N; i++) { const v = y[st + i] || 0; e += v * v; re[i] = v * win[i]; im[i] = 0; }
      rms[t] = Math.sqrt(e / N);
      fft(re, im, T);
      for (let k = 1; k < N / 2; k++) mag[k] = Math.sqrt(re[k] * re[k] + im[k] * im[k]) / (N / 4);
      let cw = 0, cs = 1e-9;
      for (let b = 0; b < B; b++) {
        let m = 0; for (let k = bands[b].lo; k < bands[b].hi; k++) m += mag[k] * mag[k];
        m = Math.sqrt(m / (bands[b].hi - bands[b].lo));
        M[t * B + b] = m; cw += b * m; cs += m;
      }
      cen[t] = cw / cs;
      if (t % 1000 === 999) { progress(0.02 + 0.38 * t / nF); await tick(); }
    }
    // 2. Lautstärke-Ausgleich je Band: geteilt durch einen langsam fallenden Spitzenwert (~8 s Gedächtnis).
    //    Untergrenze: 34 dB unter dem lauten Teil des Bandes – so wird Rauschen in Pausen nicht zu „Tönen“.
    const Wh = new Float32Array(nF * B), Gl = new Float32Array(nF * B);
    const decay = Math.exp(Math.log(0.05) / (8 * FPS));
    for (let b = 0; b < B; b++) {
      const col = new Float32Array(nF); for (let t = 0; t < nF; t++) col[t] = M[t * B + b];
      const floor = Math.max(1e-6, pct(col, 0.95) * 0.02);
      let P = floor;
      for (let t = 0; t < nF; t++) {
        const m = col[t]; P = Math.max(m, P * decay, floor);
        Wh[t * B + b] = Math.log1p(12 * m / P);
        Gl[t * B + b] = Math.log1p(100 * m);
      }
    }
    progress(0.42); await tick();
    // 3. Spektraler Fluss je Gruppe (Vergleich mit dem Maximum der Nachbarbänder 2 Bilder vorher)
    const flux = (S, from, to, lag = 1) => {
      const f = new Float32Array(nF);
      for (let t = lag; t < nF; t++) {
        let s = 0; const p = (t - lag) * B;
        for (let b = from; b < to; b++) {
          const prev = Math.max(S[p + b], b > 0 ? S[p + b - 1] : 0, b + 1 < B ? S[p + b + 1] : 0);
          const d = S[t * B + b] - prev; if (d > 0) s += d;
        }
        f[t] = s / Math.max(1, to - from);
      }
      return f;
    };
    const bi = hz => { const i = bands.findIndex(b => b.c > hz); return i < 0 ? B : i; };
    const gLow = bi(160), gLM = bi(600), gMid = bi(3000);
    const nrm = f => { const r = pct(f, 0.98) || 1e-9; const o = new Float32Array(f.length); for (let i = 0; i < f.length; i++) o[i] = Math.min(2, f[i] / r); return o; };
    // ausgeglichen (für Takt und Töne in leisen Stellen) …
    const wLow = nrm(flux(Wh, 0, gLow)), wLM = nrm(flux(Wh, gLow, gLM)), wMid = nrm(flux(Wh, gLM, gMid)), wHigh = nrm(flux(Wh, gMid, B));
    // … und mit echter Lautstärke (wie laut ist ein Ton wirklich?)
    const aLow = nrm(flux(Gl, 0, gLow)), aMid = nrm(flux(Gl, gLow, gMid)), aHigh = nrm(flux(Gl, gMid, B)), aAll = nrm(flux(Gl, 0, B));
    progress(0.5); await tick();
    // Lautstärke-Kurve (0 … 1, 1 = laute Stellen des Liedes)
    const loudRef = pct(rms, 0.9) || 1e-6;
    const level = new Float32Array(nF); { const m = movMean(rms, 15); for (let i = 0; i < nF; i++) level[i] = m[i] / loudRef; }
    const audible = i => (level[Math.max(0, Math.min(nF - 1, Math.round(i)))] || 0) >= 0.03;
    // 4. Takt-Kurve: Bass zählt am meisten. Gleitender Mittelwert ab, dann Lautstärke-Ausgleich (±3 s),
    //    damit leise Teile beim Takt genauso mitreden wie laute.
    const raw = new Float32Array(nF);
    for (let i = 0; i < nF; i++) raw[i] = 1.0 * wLow[i] + 0.55 * wLM[i] + 0.5 * wMid[i] + 0.3 * wHigh[i] + 0.4 * aAll[i];
    const sm = new Float32Array(nF); for (let i = 0; i < nF; i++) sm[i] = 0.25 * (raw[i - 1] || 0) + 0.5 * raw[i] + 0.25 * (raw[i + 1] || 0);
    const base = movMean(sm, 30), odf0 = new Float32Array(nF);
    for (let i = 0; i < nF; i++) odf0[i] = audible(i) ? Math.max(0, sm[i] - base[i]) : 0;
    const odf = agc(odf0, 300, (pct(odf0, 0.9) || 1e-3) * 0.15);
    // v2.5: Melodie-Kurve (Mitten/Höhen, ausgeglichen) mit kurzer Grundlinie (±60 ms) – zeigt auch
    // Ansätze von Gesang, Synthie und gebundener Melodie zwischen den Schlägen (für Nova 4.2/4.3)
    const mel0 = new Float32Array(nF); for (let i = 0; i < nF; i++) mel0[i] = audible(i) ? 0.5 * wLM[i] + wMid[i] + 0.8 * wHigh[i] : 0;
    const melB = movMean(mel0, 6), mel = new Float32Array(nF);
    for (let i = 0; i < nF; i++) mel[i] = Math.max(0, mel0[i] - melB[i]);
    { const r = pct(mel, 0.95) || 1; for (let i = 0; i < nF; i++) mel[i] = Math.min(2, mel[i] / r); }
    // Bass allein (für die Takt-Ebene und für Planeten-Tanz)
    const bassOdf = agc(Float32Array.from(wLow, (v, i) => audible(i) ? Math.max(0, v - 0.05) : 0), 300, 0.05);

    // ---------- 5. Tempo-Verlauf ----------
    const BPM0 = 45, BPM1 = 240, STEP = 1.01;
    const states = []; for (let b = BPM0; b <= BPM1; b *= STEP) states.push(b);
    const NS = states.length, WIN = 800, HOPW = 50;
    const nW = Math.max(1, Math.floor((nF - 1) / HOPW) + 1);
    const tg = new Float32Array(nW * NS);
    const seg = new Float32Array(WIN), maxLag = Math.ceil(FPS * 60 / BPM0 * 4) + 2;
    const ac = new Float32Array(Math.min(WIN, maxLag + 1));
    for (let w = 0; w < nW; w++) {
      const c = w * HOPW, a = Math.max(0, Math.min(nF - WIN, c - WIN / 2));
      let m = 0, n = 0; for (let i = 0; i < WIN; i++) { const v = odf[a + i] || 0; seg[i] = v; m += v; n++; }
      m /= n; let e = 0; for (let i = 0; i < WIN; i++) { seg[i] -= m; e += seg[i] * seg[i]; }
      e = e / WIN || 1e-9;
      for (let lag = 1; lag < ac.length; lag++) { let s = 0; for (let i = 0; i + lag < WIN; i++) s += seg[i] * seg[i + lag]; ac[lag] = s / (WIN - lag) / e; }
      const at = l => { const i = Math.floor(l), f = l - i; return i + 1 < ac.length ? ac[i] * (1 - f) + ac[i + 1] * f : 0; };
      let mx = 1e-9;
      for (let k = 0; k < NS; k++) {
        const L = FPS * 60 / states[k];
        const v = Math.max(0, at(L)) + 0.5 * Math.max(0, at(2 * L)) + 0.25 * Math.max(0, at(4 * L)) + 0.2 * Math.max(0, at(L / 2));
        tg[w * NS + k] = v; if (v > mx) mx = v;
      }
      for (let k = 0; k < NS; k++) tg[w * NS + k] /= mx;
      if (w % 40 === 39) { progress(0.5 + 0.15 * w / nW); await tick(); }
    }
    // Viterbi: Pfad durch die Tempo-Schätzungen. Kleine Änderungen sind billig, Sprünge über 8 % pro halbe
    // Sekunde nicht möglich (Tempo-Wechsel in Musik sind fließend oder sie springen um ein klares Verhältnis –
    // das zweite fängt die Takt-Ebene unten ab).
    const JMP = 8, PEN = 0.012;
    function viterbi(lo, hi) {
      const k0 = Math.max(0, states.findIndex(v => v >= lo)), k1 = hi >= BPM1 ? NS - 1 : Math.max(k0, states.findIndex(v => v > hi) - 1);
      const n = k1 - k0 + 1;
      let acc = new Float32Array(n); const prv = new Int16Array(nW * n);
      for (let k = 0; k < n; k++) acc[k] = tg[k0 + k];
      for (let w = 1; w < nW; w++) {
        const nx = new Float32Array(n);
        for (let k = 0; k < n; k++) {
          let bv = -1e9, bk = k;
          for (let d = -JMP; d <= JMP; d++) { const j = k + d; if (j < 0 || j >= n) continue; const v = acc[j] - PEN * d * d; if (v > bv) { bv = v; bk = j; } }
          nx[k] = bv + tg[w * NS + k0 + k]; prv[w * n + k] = bk;
        }
        acc = nx;
      }
      let kEnd = 0; for (let k = 1; k < n; k++) if (acc[k] > acc[kEnd]) kEnd = k;
      const path = new Int16Array(nW); path[nW - 1] = kEnd;
      for (let w = nW - 1; w > 0; w--) path[w - 1] = prv[w * n + path[w]];
      // Tempo-Kurve glätten (gleitender Median über 9 Fenster = 4,5 s)
      const c = new Float32Array(nW);
      for (let w = 0; w < nW; w++) { const a = []; for (let j = Math.max(0, w - 4); j <= Math.min(nW - 1, w + 4); j++) a.push(states[k0 + path[j]]); a.sort((p, q) => p - q); c[w] = a[a.length >> 1]; }
      return c;
    }
    const tcurve = viterbi(0, BPM1);
    // Sprünge um ein einfaches Verhältnis (1/3, 1/2, 2/3 …) sind kein neues Tempo, sondern eine andere
    // Takt-Ebene (z. B. ein leises Intro, in dem nur jeder zweite Schlag zu hören ist) → zurückfalten.
    const tSorted = Float32Array.from(tcurve).sort();
    const tMed = tSorted[tSorted.length >> 1];
    for (let w = 0; w < nW; w++) {
      const r = tcurve[w] / tMed;
      for (const [q, tol] of [[1 / 3, 0.03], [1 / 2, 0.03], [2 / 3, 0.02], [3 / 4, 0.012], [4 / 3, 0.012], [3 / 2, 0.02], [2, 0.03], [3, 0.03]]) if (Math.abs(r / q - 1) < tol) { tcurve[w] /= q; break; }
    }
    let steady = 0; for (let w = 0; w < nW; w++) if (Math.abs(tcurve[w] / tMed - 1) < 0.03) steady++;
    const constant = steady >= nW * 0.85;
    const bpmAt = f => constant ? tMed : tcurve[Math.max(0, Math.min(nW - 1, Math.round(f / HOPW)))];
    progress(0.68); await tick();

    // ---------- 6. Schläge verfolgen (für mehrere Takt-Ebenen) ----------
    function track(curve, k) {
      const n = nF, score = new Float32Array(n), back = new Int32Array(n).fill(-1), alpha = 120;
      const per = new Float32Array(n); for (let t = 0; t < n; t++) per[t] = FPS * 60 / (curve(t) * k);
      for (let t = 0; t < n; t++) {
        const P = per[t], lo = Math.max(1, Math.round(P * 0.72)), hi = Math.round(P * 1.38);
        let bv = -Infinity, bix = -1;
        for (let tau = Math.max(0, t - hi); tau <= t - lo; tau++) {
          const l = Math.log((t - tau) / P), v = score[tau] - alpha * l * l;
          if (v > bv) { bv = v; bix = tau; }
        }
        score[t] = odf[t] + (bix >= 0 ? Math.max(bv, 0) : 0);
        back[t] = bix >= 0 && bv > 0 ? bix : -1;
      }
      let end = Math.max(0, n - Math.round(per[n - 1] * 1.5));
      for (let t = end; t < n; t++) if (score[t] > score[end]) end = t;
      const fr = [];
      for (let t = end; t >= 0; t = back[t]) { fr.push(t); if (back[t] < 0) break; }
      fr.reverse();
      while (fr.length && fr[0] - per[fr[0]] >= 0) fr.unshift(Math.round(fr[0] - per[fr[0]]));
      while (fr.length && fr[fr.length - 1] + per[fr[fr.length - 1]] < n - 1) fr.push(Math.round(fr[fr.length - 1] + per[fr[fr.length - 1]]));
      return fr;
    }
    const at = (f, arr, w = 2) => { let m = 0; const c = Math.round(f); for (let k = -w; k <= w; k++) m = Math.max(m, arr[c + k] || 0); return m; };
    let meanOdf = 0; for (let i = 0; i < nF; i++) meanOdf += odf[i]; meanOdf = meanOdf / nF || 1;
    const candK = [1 / 3, 0.5, 1, 2, 3];
    const results = [];
    for (const k of candK) {
      const b0 = tMed * k;
      if (b0 < 38 || b0 > 240) continue;
      const fr = track(bpmAt, k);
      if (fr.length < 4) continue;
      let sb = 0, sh = 0, s3 = 0, bb = 0, bh = 0, cnt = 0, reg = 0;
      for (let i = 0; i + 1 < fr.length; i++) {
        if (!audible(fr[i])) continue;
        cnt++;
        const L = fr[i + 1] - fr[i], P = FPS * 60 / (bpmAt(fr[i]) * k);
        if (Math.abs(L / P - 1) < 0.08) reg++;
        sb += at(fr[i], odf); sh += at(fr[i] + L / 2, odf, 1);
        s3 += (at(fr[i] + L / 3, odf, 1) + at(fr[i] + 2 * L / 3, odf, 1)) / 2;
        bb += at(fr[i], bassOdf); bh += at(fr[i] + L / 2, bassOdf, 1);
      }
      if (!cnt) continue;
      sb /= cnt; sh /= cnt; s3 /= cnt; bb /= cnt; bh /= cnt; reg /= cnt;
      results.push({ k, fr, bpm: Math.round(b0 * 10) / 10, sb, sh, s3, bb, bh, reg });
      await tick();
    }
    progress(0.8);
    // Takt-Ebene wählen: vom langsamsten Kandidaten (Takt) aus schneller werden, solange zwischen den
    // Schlägen regelmäßig echte Anschläge liegen – vor allem im Bass. Langsame Tempi werden leichter
    // verdoppelt (unter 78 BPM fühlt man fast immer den doppelten Puls).
    const byK = k => results.find(r => Math.abs(r.k / k - 1) < 0.01);
    const chain = results.filter(r => [0.5, 1, 2].includes(r.k)).sort((a, b) => a.k - b.k);
    let pick = chain.find(r => r.bpm >= 60) || chain[chain.length - 1] || results[0];
    { // Dreier-Takt (Walzer) zeigt sich auf der langsamsten Ebene: Schläge auf den Dritteln, nicht in der Mitte
      const bar = chain.find(r => r.bpm >= 38);
      const tri = bar && byK(bar.k * 3);
      if (tri && tri.bpm <= 200 && bar.sh / (bar.sb + 1e-9) < 0.3 && bar.s3 / (bar.sb + 1e-9) >= 0.35) pick = tri;
    }
    if (!pick) throw new Error('kein Takt gefunden');   // stille oder viel zu kurze Aufnahme
    const dbg = { tc: Array.from(tcurve.filter((v, i) => i % 20 === 0), v => Math.round(v)), tMed, constant, fam: results.map(r => ({ k: +r.k.toFixed(2), bpm: r.bpm, sb: +r.sb.toFixed(2), sh: +r.sh.toFixed(2), s3: +r.s3.toFixed(2), bb: +r.bb.toFixed(2), bh: +r.bh.toFixed(2), reg: +r.reg.toFixed(2) })) };
    for (let guard = 0; guard < 4; guard++) {
      const bassR = pick.bh / (pick.bb + 1e-9), allR = pick.sh / (pick.sb + 1e-9);
      const faster = byK(pick.k * 2);
      if (!faster || faster.bpm > 185) break;
      const T = pick.bpm;
      const go = T < 78 ? (bassR >= 0.3 || allR >= 0.6) : T < 100 ? (bassR >= 0.45 || allR >= 0.7) : (bassR >= 0.55 || allR >= 0.62);
      if (go) pick = faster; else break;
    }
    dbg.pick = pick.bpm;
    // Zweiter Durchgang: Tempo-Verlauf nur noch innerhalb einer Oktave um das gewählte Tempo – echte
    // Tempo-Wechsel (z. B. 140 → 100 BPM) bleiben möglich, Sprünge auf die halbe/doppelte Ebene nicht.
    let frames = pick.fr;
    if (!constant) {
      const c2 = viterbi(pick.bpm / 1.42, pick.bpm * 1.42);
      const s2 = Float32Array.from(c2).sort(), m2 = s2[s2.length >> 1];
      let st2 = 0; for (let w = 0; w < nW; w++) if (Math.abs(c2[w] / m2 - 1) < 0.03) st2++;
      const curve2 = st2 >= nW * 0.85 ? () => m2 : f => c2[Math.max(0, Math.min(nW - 1, Math.round(f / HOPW)))];
      frames = track(curve2, 1);
      dbg.tc2 = Array.from(c2.filter((v, i) => i % 20 === 0), v => Math.round(v));
    }
    progress(0.84); await tick();

    // ---------- 7. Töne (Anschläge) mit Stärke und Lautstärke ----------
    const bassData = lowpass(y, sr2, 150);
    progress(0.9); await tick();
    // Anschlag auf die Millisekunde: steilster Anstieg der Lautstärke im Signal
    function refine(data, t, back = 0.05, fwd = 0.03) {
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
    // Spitzen: über einer gleitenden Schwelle (Umgebung ±0,25 s), lokales Maximum, Mindestabstand
    function peaks(fl, k, floor, minGap) {
      const n = fl.length, W = 25, pre = 3, gap = Math.round(FPS * minGap), mean = movMean(fl, W), out = []; let last = -1e9;
      for (let i = 2; i < n - 2; i++) {
        if (!audible(i) || fl[i] < mean[i] * k + floor) continue;
        let isMax = true; for (let q = -pre; q <= pre; q++) if (q && fl[i + q] > fl[i]) { isMax = false; break; }
        if (!isMax) continue;
        if (i - last < gap) { if (out.length && fl[i] > out[out.length - 1].s) out.pop(); else continue; }
        out.push({ f: i, s: fl[i] }); last = i;
      }
      return out;
    }
    const cenAt = t => cen[Math.max(0, Math.min(nF - 1, Math.round(t * FPS - N / 2 / sr2 * FPS)))] || 0;
    const lvl = f => Math.round(Math.min(1.5, level[Math.max(0, Math.min(nF - 1, Math.round(f)))] || 0) * 1000) / 1000;
    const r3 = v => Math.round(v * 1000) / 1000;
    // Bass: ausgeglichen gesucht (leise Stellen zählen), „a“ = echte Stärke
    const lowA = agc(wLow, 200, 0.08);
    const kicks = peaks(lowA, 1.35, 0.25, 0.1).map(o => {
      const t0 = refine(bassData, frameTime(o.f) - 0.012);
      return { t: refine(y, t0, 0.02, 0.006), s: r3(Math.min(2, o.s / 2)), a: r3(at(o.f, aLow, 1)), e: lvl(o.f), z: 0 };
    });
    const hiFl = new Float32Array(nF); for (let i = 0; i < nF; i++) hiFl[i] = Math.max(wMid[i] + 0.4 * wLM[i], wHigh[i] * 0.9);
    const hiA = agc(hiFl, 200, 0.08);
    const hits = peaks(hiA, 1.45, 0.3, 0.07).map(o => {
      const t = refine(y, frameTime(o.f) - 0.012, 0.04, 0.02);
      return { t, s: r3(Math.min(2, o.s / 2)), a: r3(Math.max(at(o.f, aMid, 1), at(o.f, aHigh, 1) * 0.9)), e: lvl(o.f), z: cenAt(t) };
    });
    const melFl = new Float32Array(nF); for (let i = 0; i < nF; i++) melFl[i] = wLM[i] + wMid[i] + 0.5 * wHigh[i] + 0.3 * wLow[i];
    const melA = agc(melFl, 200, 0.08);
    const notes = peaks(melA, 1.15, 0.18, 0.06).map(o => {
      const t = refine(y, frameTime(o.f) - 0.012, 0.04, 0.02);
      return { t, s: r3(Math.min(2, o.s / 2)), a: r3(at(o.f, aAll, 1)), e: lvl(o.f), z: cenAt(t) };
    });
    kicks.forEach(k => { k.z = cenAt(k.t); });

    // ---------- 8. Schläge mit Zeit, Stärke, Lautstärke ----------
    const allOn = kicks.concat(hits).sort((a, b) => a.t - b.t);
    const snapT = (t, w = 0.035) => { let bt = t, bd = w; for (const o of allOn) { const d = Math.abs(o.t - t); if (d < bd) { bd = d; bt = o.t; } if (o.t > t + w) break; } return bt; };
    const rawN = Float32Array.from(raw); { const r = pct(rawN, 0.98) || 1; for (let i = 0; i < nF; i++) rawN[i] /= r; }
    const beats = frames.map((f, i) => {
      const nx = frames[i + 1];
      return {
        t: snapT(frameTime(f)), s: r3(at(f, odf) / 3), bass: r3(at(f, bassOdf) / 3), m: r3(at(f, mel, 1)), e: lvl(f), z: cen[Math.round(f)] || 0, i,
        sub: nx !== undefined ? [0.25, 0.5, 0.75].map(q => { const g = f + (nx - f) * q; return { t: snapT(frameTime(g), 0.025), q, s: r3(at(g, odf, 1) / 3), m: r3(at(g, mel, 1)), z: cen[Math.round(g)] || 0 }; }) : []
      };
    });
    for (let i = 1; i < beats.length; i++) if (beats[i].t <= beats[i - 1].t + 0.05) beats[i].t = frameTime(frames[i]);
    const srt = beats.map(b => b.s).sort((a, b) => a - b);
    const median = srt[srt.length >> 1] || 0.1;
    const halfS = beats.flatMap(b => b.sub.filter(x => x.q === 0.5).map(x => x.s)).sort((a, b) => a - b);
    const halfMedian = halfS[halfS.length >> 1] || median;
    const beatLen = beats.length > 1 ? (beats[beats.length - 1].t - beats[0].t) / (beats.length - 1) : 0.5;
    const ivs = []; for (let i = 1; i < beats.length; i++) ivs.push(beats[i].t - beats[i - 1].t);
    const mIv = ivs.reduce((a, b) => a + b, 0) / (ivs.length || 1);
    const stability = constant && ivs.length ? Math.sqrt(ivs.reduce((a, b) => a + (b - mIv) ** 2, 0) / ivs.length) / mIv : 0.02;
    // Tempo-Abschnitte (für Planeten-Tanz und die Anzeige): BPM je Schlag, geglättet
    const local = beats.map((b, i) => { const a = beats[Math.max(0, i - 4)], c = beats[Math.min(beats.length - 1, i + 4)]; const n = Math.min(beats.length - 1, i + 4) - Math.max(0, i - 4); return n ? Math.round(60 * n / (c.t - a.t)) : Math.round(60 / beatLen); });
    beats.forEach((b, i) => { b.bpm = local[i]; });
    progress(1);
    return { v: 'b2', engine: 'v2', bpm: Math.round(60 / beatLen), beatLen, beats, median, halfMedian, kicks, hits, notes,
      stability: Math.round(stability * 1000) / 1000, constant, dbg };
  }
  return analyzeCore;
};

// ---------- Auf der Seite: Rechnung im Hintergrund-Prozess starten ----------
const Beat2 = (() => {
  let worker = null, workerFailed = false, seq = 0;
  const pending = {};
  function getWorker() {
    if (worker || workerFailed) return worker;
    try {
      const src = `const analyzeCore = (${BEAT2_SRC.toString()})();
        onmessage = async e => {
          const { id, x, sr } = e.data;
          try { const r = await analyzeCore(x, sr, p => postMessage({ id, p })); postMessage({ id, r }); }
          catch (err) { postMessage({ id, err: String(err && err.message || err) }); }
        };`;
      const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
      worker = new Worker(url);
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
  let core = null;
  function runHere(job) { if (!core) core = BEAT2_SRC(); core(job.x, job.sr, job.progress).then(job.resolve, job.reject); }
  // buffer: AudioBuffer. progress(0…1) wird regelmäßig gemeldet.
  function analyze(buffer, progress = () => {}) {
    const c0 = buffer.getChannelData(0), c1 = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : null;
    const x = new Float32Array(c0.length);
    for (let i = 0; i < x.length; i++) x[i] = c1 ? (c0[i] + c1[i]) * 0.5 : c0[i];
    return new Promise((resolve, reject) => {
      const job = { x, sr: buffer.sampleRate, progress, resolve, reject };
      const w = getWorker();
      if (!w) { runHere(job); return; }
      const id = ++seq; pending[id] = job;
      try { w.postMessage({ id, x, sr: buffer.sampleRate }); } catch (e) { delete pending[id]; runHere(job); }
    });
  }
  return { analyze };
})();
