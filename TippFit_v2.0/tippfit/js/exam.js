// =====================================================================
// ABSCHRIFT-PRÜFUNG (Tempo-Test, Variante „vom Blatt abschreiben“)
// - Auswertung Wort für Wort mit Folgefehler-Schutz:
//   ein Buchstabe zu viel verschiebt nicht den Rest, ein ausgelassener
//   Absatz oder eine doppelt geschriebene Zeile zählt als EIN Fehler.
// - Korrekturzeichen: falsch (rot) + richtig darüber (grün),
//   zu viel (rot durchgestrichen), fehlt (grünes Einfügezeichen).
// - Fehlerquote = Fehler × 100 : Anschläge
// - Keine Note und keine Bewertung: die legt jede Schule selbst fest.
// =====================================================================

const Exam = (() => {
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
    // drei Zustände: P = Wortpaar, X = Wort zu viel, Y = Wort fehlt (Gotoh: Lücke öffnen teuer, verlängern billig)
    const P = new Float32Array(N).fill(INF), X = new Float32Array(N).fill(INF), Y = new Float32Array(N).fill(INF);
    const bP = new Uint8Array(N), bX = new Uint8Array(N), bY = new Uint8Array(N), kP = new Uint8Array(N);
    const OPEN = 1.4, EXT = 0.12;
    const sub = (a, b) => a === b ? 0 : 0.3 + 1.3 * lev(a, b) / Math.max(a.length, b.length);
    const best3 = (q) => { if (q < 0) return [INF, 0]; let v = P[q], s = 0; if (X[q] < v) { v = X[q]; s = 1; } if (Y[q] < v) { v = Y[q]; s = 2; } return [v, s]; };
    P[idx(0, 0)] = 0;
    for (let i = 0; i <= n; i++) {
      const jlo = Math.max(0, i - LO), jhi = Math.min(m, i + HI);
      for (let j = jlo; j <= jhi; j++) {
        const q = idx(i, j);
        if (i === 0 && j === 0) continue;
        // Wortpaar (auch: fehlendes Leerzeichen = zwei Textwörter, überzähliges Leerzeichen = zwei getippte Wörter)
        if (i > 0 && j > 0) {
          const a = T[i - 1], b = S[j - 1];
          let [v, s] = best3(idx(i - 1, j - 1)); let c = v + sub(a, b), kind = 0, st = s;
          if (j > 1 && a.length > b.length && lev(a, S[j - 2] + b) <= 1) { const [v2, s2] = best3(idx(i - 1, j - 2)); const c2 = v2 + sub(a, S[j - 2] + ' ' + b) + 0.05; if (c2 < c) { c = c2; kind = 1; st = s2; } }
          if (i > 1 && a.length < b.length && lev(T[i - 2] + a, b) <= 1) { const [v3, s3] = best3(idx(i - 2, j - 1)); const c3 = v3 + sub(T[i - 2] + ' ' + a, b) + 0.05; if (c3 < c) { c = c3; kind = 2; st = s3; } }
          P[q] = c; bP[q] = st; kP[q] = kind;
        }
        if (i > 0) {
          const r = idx(i - 1, j);
          if (r >= 0) { const o = Math.min(P[r], Y[r]) + OPEN, e = X[r] + EXT; if (e <= o) { X[q] = e; bX[q] = 1; } else { X[q] = o; bX[q] = P[r] <= Y[r] ? 0 : 2; } }
        }
        if (j > 0) {
          const r = idx(i, j - 1);
          if (r >= 0) { const o = Math.min(P[r], X[r]) + OPEN, e = Y[r] + EXT; if (e <= o) { Y[q] = e; bY[q] = 2; } else { Y[q] = o; bY[q] = P[r] <= X[r] ? 0 : 1; } }
        }
      }
    }
    // Ende frei wählbar (man muss den Text nicht schaffen), aber nicht mit einer Auslassung enden
    let bj = 0, bv = INF, bs = 0;
    for (let j = Math.max(0, n - LO); j <= Math.min(m, n + HI); j++) {
      const q = idx(n, j); if (q < 0) continue;
      for (const [arr, s] of [[P, 0]]) if (arr[q] < bv - 1e-6 || (Math.abs(arr[q] - bv) < 1e-6 && j > bj)) { bv = arr[q]; bj = j; bs = s; }
    }
    const ops = [];
    let i = n, j = bj, st = bs;
    while (i > 0 || j > 0) {
      const q = idx(i, j);
      if (q < 0) break;
      if (st === 0) {
        const kind = kP[q], nst = bP[q];
        if (kind === 0) { ops.push({ op: 'pair', a: T[i - 1], b: S[j - 1] }); i--; j--; }
        else if (kind === 1) { ops.push({ op: 'pair', a: T[i - 1], b: S[j - 2] + ' ' + S[j - 1] }); i--; j -= 2; }
        else { ops.push({ op: 'pair', a: T[i - 2] + ' ' + T[i - 1], b: S[j - 1] }); i -= 2; j--; }
        st = nst;
      } else if (st === 1) { ops.push({ op: 'extra', a: T[i - 1] }); st = bX[q]; i--; }
      else { ops.push({ op: 'skip', b: S[j - 1] }); st = bY[q]; j--; }
    }
    ops.reverse();

    // Fehler zählen und Korrektur-Liste bauen
    const tokens = [];
    let errors = 0, correctChars = 0;
    const last = ops.length - 1;
    ops.forEach((o, k) => {
      const prev = tokens[tokens.length - 1];
      if (o.op === 'pair') {
        if (o.a === o.b) { tokens.push({ k: 'ok', s: o.a }); correctChars += o.a.length; }
        else if (k === last && !ends && o.b.startsWith(o.a)) { tokens.push({ k: 'ok', s: o.a }); correctChars += o.a.length; }   // letztes Wort noch nicht fertig
        else {
          const parts = charOps(o.a, o.b);
          const e = Math.max(1, osa(o.a, o.b));
          errors += e;
          correctChars += parts.filter(p => p.t === 'ok').reduce((x, p) => x + p.s.length, 0);
          tokens.push({ k: 'w', parts, e });
        }
      } else if (o.op === 'extra') {
        if (prev && prev.k === 'extra') prev.s += ' ' + o.a;
        else { tokens.push({ k: 'extra', s: o.a, e: 1 }); errors++; }
      } else {
        if (prev && prev.k === 'skip') { prev.c += ' ' + o.b; prev.n++; }
        else { tokens.push({ k: 'skip', c: o.b, n: 1, e: 1 }); errors++; }
      }
    });
    correctChars += Math.max(0, tokens.length - 1);   // Leerzeichen
    // wie viel vom Prüfungstext wurde geschafft? (Durchgänge)
    const srcDone = ops.filter(o => o.op !== 'extra').reduce((x, o) => x + (o.b ? o.b.split(' ').length : 0), 0);
    return { tokens, errors, strokes, correctChars, rounds: srcDone / Math.max(1, one.length) };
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
  function reviewHTML(tokens) {
    let nr = 0;
    const html = tokens.map(t => {
      if (t.k === 'ok') return esc(t.s);
      nr++;
      const tag = `<sup class="rv-nr">${nr}</sup>`;
      if (t.k === 'extra') return `<span class="rv-ext" title="zu viel">${esc(t.s)}</span>${tag}`;
      if (t.k === 'skip') return `<span class="rv-skip" title="ausgelassen: ${esc(t.c)}">⌄ fehlt: „${esc(short(t.c))}“${t.n > 3 ? ` (${t.n} Wörter)` : ''}</span>${tag}`;
      return '<span class="rv-w">' + t.parts.map(p => {
        if (p.t === 'ok') return esc(p.s);
        if (p.t === 'sub') return `<span class="rv-sub"><span class="rv-c">${vis(p.c)}</span>${vis(p.s)}</span>`;
        if (p.t === 'ext') return `<span class="rv-ext">${vis(p.s)}</span>`;
        return `<span class="rv-mis"><span class="rv-c">${vis(p.c)}</span></span>`;
      }).join('') + '</span>' + tag;
    }).join(' ');
    return `<div class="rv-legend"><span><span class="rv-sub"><span class="rv-c">a</span>x</span> falsch – richtig steht grün darüber</span>` +
      `<span><span class="rv-ext">x</span> zu viel</span><span><span class="rv-mis"><span class="rv-c">a</span></span> fehlt</span>` +
      `<span><span class="rv-skip">⌄ fehlt: „…“</span> ausgelassen (zählt 1×)</span><span><sup class="rv-nr">3</sup> Fehler-Nummer</span></div>` +
      `<div class="rv-text">${html || '<i>Nichts getippt.</i>'}</div>`;
  }

  return { prepare, evaluate, quote, reviewHTML, short };
})();

