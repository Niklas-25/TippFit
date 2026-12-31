// =====================================================================
// ABSCHRIFT-PRÜFUNG (Tempo-Test, Variante „vom Blatt abschreiben“)
// - Auswertung Wort für Wort mit Folgefehler-Schutz:
//   ein Buchstabe zu viel verschiebt nicht den Rest. Jedes ausgelassene oder zusätzliche Wort
//   zählt 1 Fehler; wer in der Zeile verrutscht (ab SLIP Wörtern am Stück ausgelassen oder
//   noch einmal geschrieben), bekommt dafür zusammen nur EINEN Fehler.
// - Wird auch für die beiden anderen Ansichten des Tempo-Tests benutzt.
// - Korrekturzeichen: falsch (rot) + richtig darüber (grün),
//   zu viel (rot durchgestrichen), fehlt (grünes Einfügezeichen).
// - Fehlerquote = Fehler × 100 : Anschläge
// - Keine Note und keine Bewertung: die legt jede Schule selbst fest.
// =====================================================================

const Exam = (() => {
  const SLIP = 5;   // ab so vielen Wörtern am Stück gilt es als „in der Zeile verrutscht“

  // Prüfungstext: wie im Tempo-Test (ohne Großbuchstaben → klein und ohne ?!:;")
  function prepare(text, capitals) {
    return capitals ? text : text.toLowerCase().replace(/[?!:;"]/g, '.').replace(/\.\./g, '.');
  }

  // ---------- Hilfen ----------
  function lev(a, b) {
    if (a === b) return 0;
    const n = a.length, m = b.length;
    if (!n) return m; if (!m) return n;
    let prev = new Array(m + 1), cur = new Array(m + 1);
    for (let j = 0; j <= m; j++) prev[j] = j;
    for (let i = 1; i <= n; i++) {
      cur[0] = i;
      for (let j = 1; j <= m; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      [prev, cur] = [cur, prev];
    }
    return prev[m];
  }
  // Zeichen-Abgleich innerhalb eines Wortes → Liste aus ok/sub/ext/mis
  function charOps(a, b) {
    const n = a.length, m = b.length;
    const d = Array.from({ length: n + 1 }, (_, i) => { const r = new Array(m + 1); r[0] = i; return r; });
    for (let j = 0; j <= m; j++) d[0][j] = j;
    for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    const ops = [];
    let i = n, j = m;
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) {
        ops.push(a[i - 1] === b[j - 1] ? { t: 'ok', s: a[i - 1] } : { t: 'sub', s: a[i - 1], c: b[j - 1] }); i--; j--;
      } else if (i > 0 && d[i][j] === d[i - 1][j] + 1) { ops.push({ t: 'ext', s: a[i - 1] }); i--; }
      else { ops.push({ t: 'mis', c: b[j - 1] }); j--; }
    }
    ops.reverse();
    // benachbarte gleiche Arten zusammenfassen (z. B. „oo“ zu viel)
    const out = [];
    for (const o of ops) {
      const last = out[out.length - 1];
      if (last && last.t === o.t && o.t !== 'sub') { if (o.s) last.s += o.s; if (o.c) last.c += o.c; }
      else out.push(Object.assign({}, o));
    }
    return out;
  }
  // Fehler in einem Wort: falsch, fehlt und zu viel je 1, zwei vertauschte Buchstaben zusammen 1
  // („Suhc“ statt „Buch“ = 2 Fehler: S statt B und hc vertauscht)
  function osa(a, b) {
    const n = a.length, m = b.length;
    const d = Array.from({ length: n + 1 }, (_, i) => { const r = new Array(m + 1).fill(0); r[0] = i; return r; });
    for (let j = 0; j <= m; j++) d[0][j] = j;
    for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[n][m];
  }

  // ---------- Auswertung ----------
  // typed: getippter Text, src: Prüfungstext (wird bei Bedarf wiederholt)
  function evaluate(typed) {
    const src = arguments[1];
    const strokes = typed.length;   // Anschläge = alle getippten Zeichen inkl. Leerzeichen
    let tx = typed.replace(/\n/g, ' ');
    const ends = tx.endsWith(' ');
    if (ends) tx = tx.slice(0, -1);   // ein Leerzeichen am Ende ist normal
    // Doppelte Leerzeichen sind erlaubt, zählen aber als Fehler: das zusätzliche Leerzeichen hängt am Wort davor
    const T = [];
    let lead = '';
    for (const w of tx.split(' ')) {
      if (w === '') { if (T.length) T[T.length - 1] += ' '; else lead += ' '; }
      else { T.push(lead + w); lead = ''; }
    }
    const one = src.split(' ').filter(w => w.length);
    const n = T.length;
    // Quelle so oft wiederholen, dass sie sicher reicht („fang wieder von vorne an“)
    let S = one.slice();
    while (S.length < n * 1.5 + 200) S = S.concat(one);
    const m = Math.min(S.length, Math.ceil(n * 1.5) + 200);
    // Band um die Diagonale: bis 150 Wörter zu viel, bis 450 Wörter ausgelassen
    const LO = 150, HI = 450, W = LO + HI + 1;
    const idx = (i, j) => { const k = j - i + LO; return k < 0 || k >= W ? -1 : i * W + k; };
    const N = (n + 1) * W;
    const INF = 1e9;
    // Fünf Zustände: P = Wortpaar, X = Wort zu viel, Y = Wort fehlt (jedes Wort kostet),
    // XL = ganzes Stück doppelt geschrieben, YL = ganze Zeile übersprungen (Einstieg teuer, dann fast umsonst).
    // XL gilt nur für Wörter, die wirklich eine Wiederholung sind – sonst könnte sich Unsinn darin verstecken.
    const ST = Array.from({ length: 5 }, () => new Float32Array(N).fill(INF)), FROM = Array.from({ length: 5 }, () => new Uint8Array(N));
    const [P, X, Y, XL, YL] = ST, kP = new Uint8Array(N);
    const OPEN = 1.2, EXT = 1, LONG = 4.2, LEXT = 0.02;
    // Vergleiche merken: viele Wörter kommen oft vor (jedes Wort bekommt dafür eine Nummer)
    const num = new Map(), id = w => { let v = num.get(w); if (v === undefined) num.set(w, v = num.size); return v; };
    const Ti = T.map(id), Si = S.slice(0, m).map(id), cost = new Map(), BIG = num.size;
    const dist = (a, b) => a === b ? 0 : 0.3 + 1.3 * lev(a, b) / Math.max(a.length, b.length);
    const pair = (i, j) => {
      if (Ti[i] === Si[j]) return 0;
      if (i === n - 1 && !ends) return unfinished(T[i], S[j]);
      const k = Ti[i] * BIG + Si[j]; let v = cost.get(k);
      if (v === undefined) cost.set(k, v = dist(T[i], S[j]));
      return v;
    };
    const rep = repeated(T, one);
    // bester Zustand an Stelle q (ohne Zustand „not“) – Ergebnis in bV/bS, damit nichts angelegt werden muss
    let bV = INF, bS = 0;
    const best = (q, not) => {
      bV = INF; bS = 0;
      if (q < 0) return INF;
      if (not !== 0 && P[q] < bV) { bV = P[q]; bS = 0; }
      if (not !== 1 && X[q] < bV) { bV = X[q]; bS = 1; }
      if (not !== 2 && Y[q] < bV) { bV = Y[q]; bS = 2; }
      if (not !== 3 && XL[q] < bV) { bV = XL[q]; bS = 3; }
      if (not !== 4 && YL[q] < bV) { bV = YL[q]; bS = 4; }
      return bV;
    };
    const step = (z, q, r, open, ext) => {   // Lücke z beginnen oder verlängern
      if (r < 0) return;
      const o = best(r, z) + open, e = ST[z][r] + ext;
      if (e <= o) { ST[z][q] = e; FROM[z][q] = z; } else { ST[z][q] = o; FROM[z][q] = bS; }
    };
    P[idx(0, 0)] = 0;
    for (let i = 0; i <= n; i++) {
      const jlo = Math.max(0, i - LO), jhi = Math.min(m, i + HI);
      for (let j = jlo; j <= jhi; j++) {
        const q = idx(i, j);
        if (i === 0 && j === 0) continue;
        // Wortpaar (auch: fehlendes Leerzeichen = zwei Textwörter, überzähliges Leerzeichen = zwei getippte Wörter)
        if (i > 0 && j > 0) {
          let c = best(idx(i - 1, j - 1), -1), kind = 0, st = bS;
          if (Ti[i - 1] !== Si[j - 1]) {
            c += pair(i - 1, j - 1);
            const a = T[i - 1], b = S[j - 1], la = a.length, lb = b.length;
            if (j > 1 && la > lb && Math.abs(la - lb - S[j - 2].length) <= 1 && lev(a, S[j - 2] + b) <= 1) { const c2 = best(idx(i - 1, j - 2), -1) + dist(a, S[j - 2] + ' ' + b) + 0.05; if (c2 < c) { c = c2; kind = 1; st = bS; } }
            if (i > 1 && la < lb && Math.abs(la + T[i - 2].length - lb) <= 1 && lev(T[i - 2] + a, b) <= 1) { const c3 = best(idx(i - 2, j - 1), -1) + dist(T[i - 2] + ' ' + a, b) + 0.05; if (c3 < c) { c = c3; kind = 2; st = bS; } }
          }
          P[q] = c; FROM[0][q] = st; kP[q] = kind;
        }
        if (i > 0) { const r = idx(i - 1, j); step(1, q, r, OPEN, EXT); if (rep[i - 1]) step(3, q, r, LONG, LEXT); }
        if (j > 0) { const r = idx(i, j - 1); step(2, q, r, OPEN, EXT); step(4, q, r, LONG, LEXT); }
      }
    }
    // Ende frei wählbar (man muss den Text nicht schaffen), aber nicht mit einer Auslassung enden
    let bj = 0, bv = INF, bs = 0;
    for (let j = Math.max(0, n - LO); j <= Math.min(m, n + HI); j++) {
      const q = idx(n, j); if (q < 0) continue;
      for (const z of [0, 1, 3]) { const v = ST[z][q] + (z === 1 ? 0.6 : 0); if (v < bv - 1e-6 || (Math.abs(v - bv) < 1e-6 && j > bj)) { bv = v; bj = j; bs = z; } }
    }
    const ops = [];
    let i = n, j = bj, st = bs;
    while (i > 0 || j > 0) {
      const q = idx(i, j);
      if (q < 0) break;
      if (st === 0) {
        const kind = kP[q], nst = FROM[0][q];
        if (kind === 0) { ops.push({ op: 'pair', a: T[i - 1], b: S[j - 1], j: j - 1 }); i--; j--; }
        else if (kind === 1) { ops.push({ op: 'pair', a: T[i - 1], b: S[j - 2] + ' ' + S[j - 1], j: j - 2 }); i--; j -= 2; }
        else { ops.push({ op: 'pair', a: T[i - 2] + ' ' + T[i - 1], b: S[j - 1], j: j - 1 }); i -= 2; j--; }
        st = nst;
      } else if (st === 1 || st === 3) { ops.push({ op: 'extra', a: T[i - 1], j, slip: st === 3 }); st = FROM[st][q]; i--; }
      else { ops.push({ op: 'skip', b: S[j - 1], j: j - 1, slip: st === 4 }); st = FROM[st][q]; j--; }
    }
    ops.reverse();

    // Fehler zählen und Korrektur-Liste bauen (j = Nummer des Textworts, für die Anzeige der Stelle)
    const tokens = [];
    let errors = 0, correctChars = 0, good = 0;
    const last = ops.length - 1;
    if (lead && !n) { errors += lead.length; tokens.push({ k: 'w', parts: [{ t: 'ext', s: lead }], e: lead.length, j: 0 }); }   // nur Leerzeichen getippt
    const run = k => { let z = k; while (z <= last && ops[z].op === ops[k].op && ops[z].slip === ops[k].slip) z++; return z - k; };
    for (let k = 0; k <= last; k++) {
      const o = ops[k];
      if (o.op === 'pair') {
        let b = o.b;
        // letztes Wort noch nicht fertig: nur mit dem Wortanfang vergleichen, der am besten passt
        if (k === last && !ends && o.a.length < b.length) b = begin(o.a, b);
        good++;
        if (o.a === b) { tokens.push({ k: 'ok', s: o.a, j: o.j }); correctChars += o.a.length; continue; }
        const parts = charOps(o.a, b), e = Math.max(1, osa(o.a, b));
        if (parts.filter(p => p.t === 'ok').reduce((x, p) => x + p.s.length, 0) * 2 < b.length) good--;
        errors += e;
        correctChars += parts.filter(p => p.t === 'ok').reduce((x, p) => x + p.s.length, 0);
        tokens.push({ k: 'w', parts, e, j: o.j });
      } else {
        const len = run(k), one1 = o.slip && len >= SLIP, e = one1 ? 1 : len, txt = ops.slice(k, k + len).map(x => x.a || x.b).join(' ');
        errors += e;
        tokens.push(o.op === 'extra' ? { k: 'extra', s: txt, n: len, e, slip: one1, j: o.j } : { k: 'skip', c: txt, n: len, e, slip: one1, j: o.j });
        k += len - 1;
      }
    }
    correctChars += Math.max(0, tokens.filter(t => t.k !== 'skip').length - 1);   // Leerzeichen
    // wie viel vom Prüfungstext wurde geschafft? (Durchgänge)
    const srcDone = ops.filter(o => o.op !== 'extra').reduce((x, o) => x + (o.b ? o.b.split(' ').length : 0), 0);
    // match = Anteil der getippten Wörter, die zum Text passen (klein → Lehrkraft soll hinsehen)
    return { tokens, errors, strokes, correctChars, rounds: srcDone / Math.max(1, one.length), match: n ? good / n : 0, words: n };
  }

  // Der Anfang von b, der am besten zum unfertigen Wort a passt
  function begin(a, b) {
    let be = osa(a, b), cut = b;
    for (let c = Math.max(1, a.length - 2); c < b.length; c++) { const p = b.slice(0, c), e = osa(a, p); if (e < be || (e === be && Math.abs(c - a.length) < Math.abs(cut.length - a.length))) { be = e; cut = p; } }
    return cut;
  }
  const unfinished = (a, b) => { const c = a.length < b.length ? begin(a, b) : b; return a === c ? 0.05 : 0.3 + 1.3 * lev(a, c) / Math.max(a.length, c.length); };

  // Welche getippten Wörter sind eine Wiederholung? Drei Wörter in Folge müssen schon einmal getippt worden sein
  // und genau so im Text stehen (ganze Zeile zweimal abgeschrieben).
  function repeated(T, src) {
    const inSrc = new Set(), seen = new Map(), out = new Uint8Array(T.length);
    const key = (a, i) => a[i] + ' ' + a[i + 1] + ' ' + a[i + 2];
    for (let i = 0; i + 2 < src.length; i++) inSrc.add(key(src, i));
    for (let i = 0; i + 2 < T.length; i++) {
      const k = key(T, i);
      if (!inSrc.has(k)) continue;
      if (seen.has(k) && i - seen.get(k) <= 150) out[i] = out[i + 1] = out[i + 2] = 1;
      seen.set(k, i);
    }
    // auch das erste Vorkommen darf als „zu viel“ gelten, und einzelne vertippte Wörter dazwischen
    const back = new Map();
    for (let i = T.length - 3; i >= 0; i--) { const k = key(T, i); if (!inSrc.has(k)) continue; if (back.has(k) && back.get(k) - i <= 150) out[i] = out[i + 1] = out[i + 2] = 1; back.set(k, i); }
    for (let i = 1; i + 1 < T.length; i++) if (!out[i] && out[i - 1] && out[i + 1]) out[i] = 1;
    return out;
  }

  // Hand verrutscht? Sucht Stellen, an denen mehrere Zeichen hintereinander um genau eine Taste daneben liegen.
  // Gibt die Nummern der Korrektur-Teile zurück ({von, bis, dx, n}). Die Fehler zählen trotzdem – das ist nur ein Hinweis.
  function handShifts(tokens) {
    const out = []; let cur = null;
    const close = () => { if (cur && cur.n >= 4 && cur.n >= cur.all * 0.6) out.push(cur); cur = null; };
    tokens.forEach((t, k) => {
      if (t.k === 'ok') { if (t.s.length > 2) close(); return; }
      if (t.k !== 'w') { close(); return; }
      t.parts.forEach(p => {
        if (p.t === 'ok') { if (p.s.length > 2) close(); return; }
        const d = p.t === 'sub' ? keyShift(p.c, p.s) : 0;
        if (!d) { if (cur) cur.all++; return; }
        if (cur && cur.dx !== d) close();
        if (!cur) cur = { from: k, to: k, dx: d, n: 0, all: 0 };
        cur.n++; cur.all++; cur.to = k;
      });
    });
    close();
    return out;
  }

  // Fehlerquote = Fehler × 100 : Anschläge
  const quote = ev => ev.strokes ? ev.errors * 100 / ev.strokes : 0;

  // ---------- Darstellung mit Korrekturzeichen ----------
  const esc = s => escapeHTML(s);
  const vis = s => s === ' ' ? '␣' : esc(s);
  function short(text, max = 90) {
    if (text.length <= max) return text;
    const w = text.split(' ');
    let a = '', b = '';
    for (const x of w) { if ((a + x).length > max * 0.55) break; a += (a ? ' ' : '') + x; }
    for (let k = w.length - 1; k >= 0; k--) { if ((w[k] + b).length > max * 0.35) break; b = w[k] + (b ? ' ' + b : ''); }
    return `${a} … ${b}`;
  }
  const shiftText = dx => `eine Taste zu weit ${dx > 0 ? 'rechts' : 'links'}`;
  const count = t => t.e > 1 ? `<small class="rv-x">${t.e}×</small>` : '';
  function reviewHTML(tokens) {
    let nr = 0;
    const shifts = handShifts(tokens);
    const html = tokens.map((t, k) => {
      const hs = shifts.find(h => h.from === k);
      const note = hs ? `<span class="rv-hand">✋ Hand verrutscht? (${shiftText(hs.dx)})</span> ` : '';
      return note + one(t);
    }).join(' ');
    function one(t) {
      if (t.k === 'ok') return esc(t.s);
      nr++;
      const tag = `<sup class="rv-nr">${nr}</sup>`;
      if (t.k === 'extra') return `<span class="rv-ext" title="${t.slip ? 'noch einmal geschrieben' : 'zu viel'}">${esc(t.s)}</span>${tag}${count(t)}`;
      if (t.k === 'skip') return `<span class="rv-skip" title="ausgelassen: ${esc(t.c)}">⌄ fehlt: „${esc(short(t.c))}“${t.n > 3 ? ` (${t.n} Wörter)` : ''}</span>${tag}${count(t)}`;
      return '<span class="rv-w">' + t.parts.map(p => {
        if (p.t === 'ok') return esc(p.s);
        if (p.t === 'sub') return `<span class="rv-sub"><span class="rv-c">${vis(p.c)}</span>${vis(p.s)}</span>`;
        if (p.t === 'ext') return `<span class="rv-ext">${vis(p.s)}</span>`;
        return `<span class="rv-mis"><span class="rv-c">${vis(p.c)}</span></span>`;
      }).join('') + '</span>' + tag + count(t);
    }
    return `<div class="rv-legend"><span><span class="rv-sub"><span class="rv-c">a</span>x</span> falsch – richtig steht grün darüber</span>` +
      `<span><span class="rv-ext">x</span> zu viel</span><span><span class="rv-mis"><span class="rv-c">a</span></span> fehlt</span>` +
      `<span><span class="rv-skip">⌄ fehlt: „…“</span> ausgelassen: je Wort 1 Fehler, ab ${SLIP} Wörtern am Stück („in der Zeile verrutscht“) zusammen 1</span><span><sup class="rv-nr">3</sup> Nummer der Stelle, <small class="rv-x">2×</small> = 2 Fehler</span></div>` +
      (shifts.length ? `<p class="rv-handnote">✋ An ${shifts.length} Stelle${shifts.length === 1 ? '' : 'n'} lagen mehrere Anschläge hintereinander genau eine Taste daneben – wahrscheinlich war die Hand verrutscht. Die Fehler sind normal gezählt, die Lehrkraft entscheidet.</p>${handSlipHTML(shifts[0].dx)}` : '') +
      `<div class="rv-text">${html || '<i>Nichts getippt.</i>'}</div>`;
  }

  return { prepare, evaluate, quote, reviewHTML, short, handShifts, shiftText, SLIP };
})();

