// =====================================================================
// TAKT-ERKENNUNG QUASAR 5.4 (v2.8) – für eigene Lieder, wählbar neben Quasar 5.3
// Baut auf der Analyse von Quasar 5.3 auf (gleiche Anschläge, siehe js/quasar.js). Schon erkannte
// Lieder müssen deshalb nicht neu erkannt werden. Anders sind:
//
// 1. Schlag-Raster (refine): Das Tempo wird in kurzen Fenstern gesucht statt über das ganze Lied, danach
//    folgt das Raster dem Lied (Viterbi über die Phase). Das hilft Liedern mit Pausen, Übergängen und
//    ohne durchgehendes Schlagzeug, bei denen das Raster von 5.3 danebenliegt.
// 2. Plätze im Schlag (slots): Das Lied bestimmt selbst, welche Unterteilungen es benutzt – auch Swing
//    (1/3, 5/6 …). Bei 5.3 fielen diese Töne weg.
// 3. Leise Lieder: Klingt eine Stelle, aber kein Anschlag ist ganz sicher, zählt der deutlichste dort.
//    So entstehen keine langen Löcher. Es bleibt dabei: ohne Ton kein Stein.
// 4. Weniger Steine: Jeder Takt bekommt ein Kontingent – ein Anteil dessen, was im Lied passiert. Behalten
//    werden die betontesten Töne und die, die sich in den Nachbartakten wiederholen (die Figur des Liedes).
// 5. Schwierigkeit (rating): nach dem, was man wirklich tippt, nicht nach dem Tempo des Liedes.
// =====================================================================

const Quasar54 = (() => {
  const lower = (L, t, key = o => o.t) => { let lo = 0, hi = L.length; while (lo < hi) { const m = (lo + hi) >> 1; if (key(L[m]) < t) lo = m + 1; else hi = m; } return lo; };

  // ---------- 1. Schlag-Raster ----------
  // Passung eines Tempos: je 9-s-Fenster die beste Phase, über alle Fenster summiert (0 = Zufall, 1 = perfekt)
  function tempoFit(ons, bpm, t1) {
    const P = 60 / bpm, step = 0.0125, nb = Math.ceil(P / step), H = new Float32Array(nb);
    let tot = 0, w = 0;
    for (let a = 0; a < t1; a += 6) {
      const i0 = lower(ons, a), i1 = lower(ons, a + 9); if (i1 - i0 < 6) continue;
      H.fill(0);
      for (let i = i0; i < i1; i++) {
        const o = ons[i], p = ((o.t - a) / P % 1 + 1) % 1 * nb;
        for (let k = -2; k <= 2; k++) { const v = 1 - Math.abs(Math.floor(p) + k - p) * step / 0.03; if (v > 0) { H[(Math.floor(p) + k + nb) % nb] += o.w * v; } }
        w += o.w;
      }
      let best = 0; const half = nb >> 1;
      for (let q = 0; q < nb; q++) best = Math.max(best, H[q] + 0.5 * H[(q + half) % nb]);
      tot += best;
    }
    const chance = 0.045 / P;
    return w ? (tot / w - chance) / (1 - chance) : 0;
  }
  function findTempo(ons, bpm0, t1) {
    let best = [bpm0, tempoFit(ons, bpm0, t1)];
    const near0 = best[1], all = [];
    for (let bpm = 70; bpm <= 180; bpm += 0.5) { const f = tempoFit(ons, bpm, t1); all.push([bpm, f]); if (f > best[1]) best = [bpm, f]; }
    // eindeutig? Das zweitbeste (nicht verwandte) Tempo muss klar schlechter sein; kurze Stücke reichen als Beweis nicht
    const second = all.reduce((m, [b, f]) => [0.5, 1, 2].some(k => Math.abs(b / (best[0] * k) - 1) < 0.04) ? m : Math.max(m, f), 0);
    const clear = best[1] >= 1.2 * second && ons.length >= 200;
    // Das alte Tempo behalten, wenn das neue nur dasselbe in halb/doppelt ist oder kaum besser passt
    const same = [0.5, 1, 2].some(k => Math.abs(best[0] / (bpm0 * k) - 1) < 0.03);
    if (same || !clear || best[1] < near0 * 1.5 || best[1] < 0.2) best = [bpm0, near0];
    // Feinschliff
    let b = best; for (let d = -0.5; d <= 0.501; d += 0.1) { const f = tempoFit(ons, best[0] + d, t1); if (f > b[1] * 1.03 && f > best[1] * 1.03) b = [best[0] + d, f]; }
    return { bpm: b[0], fit: b[1], fit0: near0, changed: b[0] < bpm0 * 0.97 || b[0] > bpm0 * 1.03 };
  }
  // Phase je 4 Schläge, Viterbi: langsames Wandern ist billig, Sprünge (Übergang im Lied) kosten einmal
  // prior: bisherige Schläge – entscheiden, wenn Schlag und Zwischenschlag gleich stark sind
  function track(ons, bpm, t0, t1, prior) {
    const P = 60 / bpm, step = 0.005, nb = Math.max(8, Math.round(P / step)), hop = 4 * P, K = Math.ceil((t1 - t0) / hop) + 1;
    const E = [];
    for (let k = 0; k < K; k++) {
      const c = t0 + k * hop + hop / 2, W = 6 * P, row = new Float32Array(nb), i0 = lower(ons, c - W), i1 = lower(ons, c + W);
      let sum = 0;
      for (let i = i0; i < i1; i++) {
        const o = ons[i], tw = 1 - 0.7 * Math.abs(o.t - c) / W, ph = ((o.t - t0) / P % 1 + 1) % 1 * nb, add = (at, w, a) => { for (let d = -6; d <= 6; d++) { const j = Math.floor(at) + d, v = 1 - Math.abs(j - at) * step / 0.03; if (v > 0) row[((j % nb) + nb) % nb] += w * v * a; } };
        const on = o.w * tw * (0.75 + 0.9 * o.lo); sum += o.w * tw;
        add(ph, on, 1); add(ph - nb / 2, o.w * tw, 0.45);
      }
      const conf = Math.min(1, (i1 - i0) / 12); if (sum) for (let q = 0; q < nb; q++) row[q] = row[q] / sum * conf;
      if (prior) {
        const i1p = lower(prior, c, t => t);
        for (let i = Math.max(0, i1p - 4); i < Math.min(prior.length, i1p + 4); i++) { const at = Math.round(((prior[i] - t0) / P % 1 + 1) % 1 * nb); for (let d = -4; d <= 4; d++) { const q = ((at + d) % nb + nb) % nb; row[q] += 0.1 / 8 * (1 - Math.abs(d) / 5); } }
      }
      E.push(row);
    }
    const small = Math.round(0.02 / step), JUMP = 0.9, back = [];
    let sc = Float32Array.from(E[0]);
    for (let k = 1; k < K; k++) {
      let gb = 0; for (let q = 1; q < nb; q++) if (sc[q] > sc[gb]) gb = q;
      const ns = new Float32Array(nb), bp = new Int16Array(nb);
      for (let q = 0; q < nb; q++) {
        let b = sc[gb] - JUMP, bi = gb;
        for (let d = -small; d <= small; d++) { const p = (q + d + nb) % nb, v = sc[p] - 0.04 * Math.abs(d) / small; if (v > b) { b = v; bi = p; } }
        ns[q] = b + E[k][q]; bp[q] = bi;
      }
      sc = ns; back.push(bp);
    }
    let q = 0; for (let i = 1; i < nb; i++) if (sc[i] > sc[q]) q = i;
    const ph = new Array(K); for (let k = K - 1; k >= 0; k--) { ph[k] = q; if (k) q = back[k - 1][q]; }
    // Phasen entfalten (kleine Schritte aufsummieren, Sprünge auf dem kürzeren Weg)
    const off = [ph[0] * step]; for (let k = 1; k < K; k++) { let d = ph[k] - ph[k - 1]; if (d > nb / 2) d -= nb; if (d < -nb / 2) d += nb; off.push(off[k - 1] + d * step); }
    const out = [];
    for (let i = -1; i < K * 4; i++) {
      const x = (i + 0.5) / 4 - 0.5, k = Math.max(0, Math.min(K - 1, Math.floor(x))), k2 = Math.min(K - 1, k + 1), f = Math.max(0, Math.min(1, x - k));
      const jump = Math.abs(off[k2] - off[k]) > 0.021, o = jump ? (f < 0.5 ? off[k] : off[k2]) : off[k] + (off[k2] - off[k]) * f;
      const t = t0 + i * P + o; if (t < t0 - 0.01 || t > t1 + 0.01) continue;
      const last = out[out.length - 1];
      if (last !== undefined && t - last < 0.4 * P) continue;
      if (last !== undefined && t - last > 1.3 * P) out.push(last + P);      // Sprung nach vorn: Schlag ergänzen
      if (t - out[out.length - 1] < 0.3 * P) out.pop();
      out.push(t);
    }
    return out;
  }
  const cache = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  function refine(an) {
    if (!an || !an.onsets || !an.beats || an.beats.length < 16 || an.q54) return an;
    if (cache && cache.has(an)) return cache.get(an);
    const B = an.beats, ons = an.onsets.filter(o => o.p >= 0.7 && o.x >= 0.3).map(o => ({ t: o.t, w: Math.min(2, o.x) * o.p, lo: o.lo || 0 }));
    let out = an;
    if (ons.length >= 40 && typeof QuasarGrid !== 'undefined' && QuasarGrid.fitStrict) {
      const t0 = B[0].t, t1 = B[B.length - 1].t, T = findTempo(ons, 60 / an.beatLen, t1);
      const old = B.map(b => b.t), grid = track(ons, T.bpm, t0, t1, T.changed ? null : old);
      const f0 = QuasarGrid.fitStrict(old, ons), f1 = QuasarGrid.fitStrict(grid, ons);
      // Betonte Töne gehören auf den Schlag: Anteil auf dem Schlag gegen dazwischen
      const onBeat = g => { let on = 0, off = 0, j = 0; for (const o of an.onsets) { if (o.x < 1.2 || o.p < 0.75) continue; while (j + 1 < g.length && g[j + 1] <= o.t) j++; if (!g[j + 1]) continue; const f = (o.t - g[j]) / (g[j + 1] - g[j]); if (Math.min(f, 1 - f) < 0.08) on++; else if (Math.abs(f - 0.5) < 0.08) off++; } return on / Math.max(1, on + off); };
      if (T.changed || f1 > f0 + 0.01 || (f1 > f0 - 0.01 && onBeat(grid) > onBeat(old) + 0.02)) {
        let j = 0;
        const beats = grid.map((t, i) => { while (j + 1 < B.length && Math.abs(B[j + 1].t - t) <= Math.abs(B[j].t - t)) j++; return Object.assign({}, B[j], { t, i, bpm: Math.round(60 / ((grid[i + 1] ? grid[i + 1] - t : 60 / T.bpm))) }); });
        const L = []; for (let i = 1; i < grid.length; i++) L.push(grid[i] - grid[i - 1]); L.sort((a, b) => a - b);
        const beatLen = L[L.length >> 1];
        out = Object.assign({}, an, { beats, beatLen, bpm: Math.round(60 / beatLen), bar0: QuasarGrid.barPhase(beats, an.onsets, an.streams || {}, an.env) });
      }
      out = Object.assign({}, out, { fit54: [f0, Math.max(f0, f1)] });
    }
    out = Object.assign({}, out, { q54: true, duration: an.duration });
    if (cache) cache.set(an, out);
    return out;
  }

  // ---------- 2.–4. Steine ----------
  const GAP = [0.30, 0.30, 0.27, 0.24, 0.215, 0.19, 0.17, 0.15, 0.135, 0.12];   // Mindestabstand in gespielten Sekunden je Level
  const SHARE = [0.5, 0.5, 0.54, 0.58, 0.62, 0.66, 0.7, 0.75, 0.8, 0.87];        // Anteil der Töne, die ein Stein werden
  const FINE = [0, 0.5, 0.25, 0.75, 1 / 3, 2 / 3, 1 / 6, 5 / 6];
  // Welche Plätze im Schlag benutzt das Lied? (Gewicht der sicheren Töne je Platz, Schlag und Achtel immer)
  function slotsOf(an) {
    if (an.slots54) return an.slots54;
    const B = an.beats, w = FINE.map(() => 0); let all = 0, j = 0;
    for (const o of an.onsets) {
      if (o.p < 0.7 || o.x < 0.4) continue;
      while (j + 1 < B.length && B[j + 1].t <= o.t) j++;
      if (!B[j + 1] || o.t < B[j].t) continue;
      const L = B[j + 1].t - B[j].t, f = (o.t - B[j].t) / L; let bi = 0, bd = 9;
      FINE.forEach((g, i) => { const d = Math.min(Math.abs(f - g), Math.abs(f - g - 1)); if (d < bd) { bd = d; bi = i; } });
      const v = Math.min(2, o.x); all += v; if (bd * L < 0.03) w[bi] += v;
    }
    const share = w.map(v => v / Math.max(1e-6, all));
    // gerade (1/4, 3/4) oder Swing/Triolen (1/3, 5/6 …): nur Plätze, auf denen wirklich regelmäßig etwas klingt
    const slots = FINE.filter((g, i) => i < 2 || share[i] >= 0.025);
    if (slots.length === 2) slots.push(0.25, 0.75);
    return an.slots54 = slots;
  }
  function instOf(an, t) {
    let best = null, bs = 0;
    for (const name in an.streams || {}) {
      const L = an.streams[name];
      for (let k = lower(L, t - 0.035); k < L.length && L[k].t <= t + 0.035; k++) { const sc = L[k].s * (name === 'hat' ? 0.6 : 1); if (sc > bs) { bs = sc; best = { name, e: L[k] }; } }
    }
    return best;
  }
  // Alle Töne, die für einen Stein in Frage kommen (unabhängig vom Level) – je Analyse nur einmal berechnet
  function candidates(an) {
    if (an.cands54) return an.cands54;
    const B = an.beats, ON = an.onsets, nB = B.length, slots = slotsOf(an), E = an.env && an.env.e || [];
    const loudAt = t => { const i = Math.round(t * 10); let m = 0, c = 0; for (let k = i - 5; k <= i + 5; k++) if (E[k] !== undefined) { m += E[k]; c++; } return c ? Math.max(0, Math.min(1, (m / c - 0.3) / 0.55)) : 0.7; };
    const beatAt = t => Math.max(0, lower(B, t + 1e-9) - 1), bar0 = an.bar0 || 0;
    const make = (o, sure) => {
      let i = beatAt(o.t); if (o.t < B[i].t - 0.05) return null;
      const L = B[i + 1] ? B[i + 1].t - B[i].t : an.beatLen, f = (o.t - B[i].t) / L;
      let q = 0, bd = 9; for (const g of slots.concat(1)) { const d = Math.abs(f - g) * L; if (d < bd) { bd = d; q = g; } }
      const off = bd > Math.min(0.04, L * 0.09);
      if (off && (o.x < 1 || o.p < 0.8)) return null;           // neben dem Raster: nur, wenn der Ton wirklich heraussticht
      if (off) q = f; else if (q === 1) { i++; q = 0; }
      const lab = instOf(an, o.t), inst = lab ? lab.name : o.lo > 0.5 ? 'bass' : o.hi > 0.45 ? 'hat' : 'keys', loud = loudAt(o.t);
      const str = Math.min(1.7, 0.35 + o.x * 0.6) * (0.5 + 0.5 * o.p) * (0.45 + 0.55 * Math.min(1, (o.a || 0.5) / 0.85)) * (inst === 'hat' ? 0.65 : 1);
      const bar = Math.floor((i - bar0) / 4), pos = Math.round(((i - bar0 - bar * 4) + q) * 12);
      return { t: o.t, beat: i + q, q, off, z: lab && (inst === 'bass' || inst === 'keys' || inst === 'voc') ? lab.e.z : o.z, inst, sal: str * (q === 0 ? 1.12 : q === 0.5 ? 1.05 : off ? 0.75 : 1), loud, L, d: lab ? lab.e.d || 0 : 0, bar, pos, sure };
    };
    const sure = [], maybe = [];
    for (const o of ON) { if (o.p < 0.5) continue; const c = make(o, o.p >= 0.7); if (c) (o.p >= 0.7 ? sure : maybe).push(c); }
    // leise Stellen: Bleibt länger als 2 Schläge (mind. 0,9 s) kein sicherer Ton, zählt der deutlichste mögliche
    const cands = sure.slice();
    { const T = [0].concat(sure.map(c => c.t), [B[nB - 1].t]); let m = 0;
      for (let k = 1; k < T.length; k++) {
        if (T[k] - T[k - 1] < Math.max(0.9, 2.2 * an.beatLen)) continue;
        while (m < maybe.length && maybe[m].t < T[k - 1] + 0.3) m++;
        const g = []; for (let i = m; i < maybe.length && maybe[i].t < T[k] - 0.3; i++) g.push(maybe[i]);
        g.sort((a, b) => b.sal - a.sal); const got = [];
        for (const c of g) if (got.every(x => Math.abs(x.t - c.t) >= 0.9 * an.beatLen)) got.push(c);
        cands.push(...got);
      } }
    cands.sort((a, b) => a.t - b.t);
    // Betonung gegen die Umgebung (±1 Schlag)
    cands.forEach((c, k) => {
      let m = c.sal; for (let j = k - 1; j >= 0 && cands[j].t > c.t - c.L; j--) m = Math.max(m, cands[j].sal); for (let j = k + 1; j < cands.length && cands[j].t < c.t + c.L; j++) m = Math.max(m, cands[j].sal);
      c.acc = c.sal / m;
    });
    // Figur: Klingt derselbe Platz auch im Takt davor/danach (1, 2, 4 Takte)? Solche Töne tragen das Muster
    const at = new Map(); for (const c of cands) at.set(c.bar * 64 + c.pos, c);
    for (const c of cands) {
      let r = 0, w = 0; for (const [d, v] of [[-1, 1], [1, 1], [-2, 0.8], [2, 0.8], [-4, 0.5], [4, 0.5]]) { const o = at.get((c.bar + d) * 64 + c.pos); w += v; if (o) r += v * Math.min(1, o.acc); }
      c.rep = r / w;
      c.score = c.acc * 0.62 + c.rep * 0.38 + 0.1 * Math.min(1.5, c.sal);
    }
    return an.cands54 = cands;
  }
  // Ohne Kontingent: Was gibt es höchstens zu tippen? (Töne mit klarer Betonung, mind. 0,12 s auseinander)
  function fullSet(an) {
    if (an.full54) return an.full54;
    const out = pick(candidates(an).filter(c => c.acc >= 0.3 && !(c.inst === 'hat' && c.acc < 0.85)), () => 0.12, null);
    return an.full54 = out;
  }
  function pick(pool, gapOf, quota) {
    const times = [], taken = [], used = new Map();
    for (const c of pool.slice().sort((a, b) => b.score - a.score)) {
      const g = gapOf(c), i = lower(times, c.t, t => t);
      if ((i < times.length && times[i] - c.t < g - 1e-6) || (i > 0 && c.t - times[i - 1] < g - 1e-6)) continue;
      if (quota) { const u = used.get(c.bar) || 0; if (u >= quota(c.bar)) continue; used.set(c.bar, u + 1); }
      times.splice(i, 0, c.t); taken.push(c);
    }
    return taken.sort((a, b) => a.t - b.t);
  }
  function events(an0, level, duration, opts = {}) {
    const an = refine(an0), B = an.beats;
    if (!B || B.length < 2 || !an.onsets) return [];
    const tempo = opts.tempo || 1, rich = !!opts.rich, lv = Math.max(1, Math.min(9, level));
    const gapS = Math.max(0.1, GAP[lv] * (rich ? 0.8 : 1)) * tempo, share = Math.min(1, SHARE[lv] + (rich ? 0.18 : 0));
    const all = candidates(an).filter(c => c.t >= 0.25 && c.t <= duration - 0.25);
    // Kontingent je Takt: Anteil dessen, was dort passiert. Laute Takte dürfen mehr, leise weniger; Reste wandern in den nächsten Takt
    const native = new Map(), loud = new Map(); for (const c of fullSet(an)) { native.set(c.bar, (native.get(c.bar) || 0) + 1); loud.set(c.bar, (loud.get(c.bar) || 0) + c.loud); }
    const quota = new Map(); let rest = 0;
    for (const bar of [...native.keys()].sort((a, b) => a - b)) {
      const n = native.get(bar), l = loud.get(bar) / n, want = n * share * (0.8 + 0.25 * l) + rest, k = Math.max(1, Math.round(want));
      rest = Math.max(-1, Math.min(1, want - k)); quota.set(bar, k);
    }
    const pool = all.filter(c => rich || !(c.inst === 'hat' && c.acc < 0.85));
    let taken = pick(pool, c => gapS * (1 + 0.6 * (1 - c.loud)), bar => quota.get(bar) || 1);
    // keine langen Pausen, solange etwas klingt: In Lücken ab 2 Schlägen (mind. 1 s) kommt der deutlichste Ton dazu
    const hole = Math.max(1.0, 2.05 * an.beatLen);
    for (let k = 0; k <= taken.length; k++) {
      const a = k ? taken[k - 1].t : 0.25, b = k < taken.length ? taken[k].t : duration - 0.25; if (b - a < hole) continue;
      const m = Math.min(0.45, 0.8 * an.beatLen), ed = Math.max(m, gapS); let best = null;
      for (let i = lower(pool, a + ed); i < pool.length && pool[i].t <= b - ed; i++) { const c = pool[i], v = c.score + (c.q === 0 ? 0.15 : 0) - 0.1 * Math.abs(c.t - (a + b) / 2) / (b - a); if (!best || v > best.v) best = { c, v }; }
      if (best) { taken.splice(k, 0, best.c); k--; }
    }
    // nicht dauernd schnell: höchstens 2–4 kurze Abstände (unter 0,2 s gespielt) hintereinander
    const short = 0.2 * tempo, maxRun = level <= 4 ? 2 : level <= 7 ? 3 : 4;
    for (let k = 1, run = 0, start = 0; k < taken.length; k++) {
      if (taken[k].t - taken[k - 1].t < short) { if (!run) start = k - 1; run++; if (run > maxRun) { let wi = start + 1; for (let j = start + 1; j <= k; j++) if (taken[j].score < taken[wi].score) wi = j; taken.splice(wi, 1); k = Math.max(0, start - 1); run = 0; } } else run = 0;
    }
    // Lange Töne → Halte-Stein (wie bei 5.3)
    const out = taken.map(c => ({ t: c.t, z: c.z, s: Math.min(2, c.sal), beat: c.beat, inst: c.inst, _c: c }));
    if (opts.holds && level >= 2) for (let j = 0; j + 1 < out.length; j++) {
      const o = out[j], c = o._c, gap = out[j + 1].t - o.t;
      if (c.q !== 0 || !(c.inst === 'bass' || c.inst === 'keys' || c.inst === 'voc') || c.d < Math.max(0.45 * tempo, c.L * 1.2) || gap < c.L * 1.45) continue;
      const end = o.t + Math.min(c.d, gap - Math.max(gapS, 0.2 * tempo) * 1.2, c.L * 2.5) * 0.9; if (end - o.t >= 0.3 * tempo) o.end = end;
    }
    // Mit „Zwischentönen“: tief und hoch gleichzeitig kräftig → Doppel-Ton auf beide Hände
    if (rich && level >= 3) {
      let lastPair = -9; const S = an.streams || {}, near = (name, t) => { const L = S[name] || []; for (let k = lower(L, t - 0.03); k < L.length && L[k].t <= t + 0.03; k++) if (L[k].s >= 0.55 && (L[k].a || 0) >= 0.15) return L[k]; return null; };
      for (const o of out) {
        if (o.end || o.t - lastPair < 0.8 * tempo || o._c.loud < 0.5) continue;
        const low = near('kick', o.t) || near('bass', o.t), hi = near('voc', o.t) || near('keys', o.t) || near('snare', o.t);
        if (low && hi && Math.abs(hi.z - low.z) > 1.5) { o.pair = { z: o.inst === 'kick' || o.inst === 'bass' ? hi.z : low.z }; lastPair = o.t; }
      }
    }
    return out.map(({ _c, ...o }) => o);
  }

  // ---------- 5. Schwierigkeit ----------
  function rating(an0, duration) {
    const an = refine(an0), ev = events(an, 8, duration, { holds: false }), n = ev.length; if (n < 8) return null;
    const T = ev.map(e => e.t), span = Math.max(8, T[n - 1] - T[0]);
    const dens = n / span;
    // volle Stellen: Steine je Sekunde in den dichtesten 8 Sekunden (95. Perzentil)
    const w = T.map((t, i) => (lower(T, t + 8, x => x) - i) / 8).sort((a, b) => a - b), peak = w[Math.floor(w.length * 0.95)];
    let fast = 0, sync = 0; for (let i = 0; i < n; i++) { if (i && T[i] - T[i - 1] < 0.22) fast++; const f = ev[i].beat % 1; if (Math.abs(f) > 0.01 && Math.abs(f - 0.5) > 0.01) sync++; }
    const f = fast / n, y = sync / n;
    // gleiche Skala wie die eingebauten Lieder (Töne je Sekunde bei 100 %): Dichte, volle Stellen, schnelle Folgen, Synkopen
    const raw = (0.55 * dens + 0.33 * peak) * (0.8 + 0.5 * f + 0.45 * y), nps = Math.round(2.5 * Math.pow(raw / 2.5, 1.4) * 100) / 100;
    return { nps, dens, peak, fast: f, sync: y };
  }
  return { refine, events, rating, tempoFit, findTempo, track, slotsOf, candidates };
})();
