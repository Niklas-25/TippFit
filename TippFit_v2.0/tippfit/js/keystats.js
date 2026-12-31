// =====================================================================
// TASTEN-DATENBANK (für das Schwächentraining)
// Sammelt bei jedem Anschlag in allen Spielen und Tests unauffällig Daten:
//   • pro Taste: Treffer, Fehler, Zögern (Zeit seit dem vorigen Anschlag)
//   • Verwechslungen: welche Taste statt welcher gedrückt wurde (und in welchem Spiel)
//   • Buchstabenpaare (Bigramme): Zeit und Fehler beim Übergang von Taste A zu B
//   • Umschalttaste: Groß/klein verwechselt
// Daraus erkennt analyze() typische Schwächen, z. B. „falscher Finger“, „falsche Reihe“,
// „Hände verwechselt“, „zögert bei einer Taste“ oder „langsamer Übergang“.
// Ältere Daten werden nach und nach schwächer gewichtet, damit Fortschritte sichtbar werden.
// =====================================================================

const KeyStats = (() => {
  const KEY = 'keystats';
  const MAX_GAP = 2500;            // längere Pausen zählen nicht als Zögern
  const DECAY_EVERY = 4000, DECAY = 0.75;
  let db = null, dirty = false, saveTimer = null;
  let last = { t: 0, mode: '', ch: '', ok: false };

  function empty() { return { v: 1, n: 0, sinceDecay: 0, keys: {}, conf: {}, bi: {}, shift: { n: 0, err: 0 }, recent: [] }; }
  function load() { if (!db) { db = Object.assign(empty(), Store.get(KEY, {})); } return db; }
  // v17: Lebenslange Zählung je Zeichen (wird nie abgeschwächt) – für die Statistik im Profil
  let life = null;
  function lifeLoad() { if (!life) life = Object.assign({ chars: {}, err: 0, since: new Date().toISOString() }, Store.get('letterCount', {})); return life; }
  function count(ch) { lifeLoad(); life.chars[ch] = (life.chars[ch] || 0) + 1; }
  function save() { if (!dirty) return; dirty = false; Store.set(KEY, db); if (life) Store.set('letterCount', life); }
  function soon() { dirty = true; clearTimeout(saveTimer); saveTimer = setTimeout(save, 1500); }
  window.addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

  const r1 = x => Math.round(x * 100) / 100;
  function decay() {
    const d = db;
    const mul = o => { for (const k in o) { const e = o[k]; for (const f in e) if (typeof e[f] === 'number') e[f] = r1(e[f] * DECAY); } };
    mul(d.keys); mul(d.bi);
    for (const k in d.conf) { d.conf[k] = r1(d.conf[k] * DECAY); if (d.conf[k] < 0.3) delete d.conf[k]; }
    for (const k in d.bi) if (d.bi[k].n < 0.5 && !(d.bi[k].err > 0.3)) delete d.bi[k];
    d.shift.n = r1(d.shift.n * DECAY); d.shift.err = r1(d.shift.err * DECAY);
    d.sinceDecay = 0;
  }

  // Ein Anschlag: expected = gewünschtes Zeichen, typed = gedrücktes Zeichen
  // at = Zeitpunkt des Anschlags (der Tempo-Test meldet erst, wenn feststeht, was ein Folgefehler war)
  function key(mode, expected, typed, at) {
    if (window.Tour && Tour.active()) return;   // Anleitungen zählen nicht
    if (typeof Ansage !== 'undefined') Ansage.typed(expected, typed);
    if (typeof expected !== 'string' || expected.length !== 1 || typeof typed !== 'string' || typed.length !== 1) return;
    load();
    const now = at === undefined ? performance.now() : at;
    const gap = last.mode === mode && now - last.t < MAX_GAP ? now - last.t : null;
    const k = expected;
    const e = db.keys[k] = db.keys[k] || { n: 0, err: 0, ms: 0, msN: 0 };
    const ok = typed === expected;
    const isUpper = k !== k.toLowerCase() || (typeof SHIFT_MAP !== 'undefined' && SHIFT_MAP[k]);
    if (isUpper) { db.shift.n++; if (!ok && typed.toLowerCase() === k.toLowerCase()) db.shift.err++; }
    if (ok) {
      e.n++; count(k);
      if (gap !== null && last.ok) { e.ms += Math.min(gap, MAX_GAP); e.msN++; }
      // Übergang vom vorigen Zeichen (nur, wenn das vorige richtig war)
      if (last.ok && last.mode === mode && last.ch && gap !== null) {
        const bk = last.ch + k, b = db.bi[bk] = db.bi[bk] || { n: 0, ms: 0, err: 0 };
        b.n++; b.ms += Math.min(gap, MAX_GAP);
      }
    } else {
      e.err++; lifeLoad().err++;
      const ck = k + '→' + typed;
      db.conf[ck] = (db.conf[ck] || 0) + 1;
      if (last.ok && last.mode === mode && last.ch) { const bk = last.ch + k, b = db.bi[bk] = db.bi[bk] || { n: 0, ms: 0, err: 0 }; b.err++; }
      db.recent.push([Date.now(), mode, k, typed, last.ch || '']);
      if (db.recent.length > 300) db.recent.splice(0, db.recent.length - 300);
    }
    db.n++; db.sinceDecay++;
    if (db.sinceDecay >= DECAY_EVERY) decay();
    // nach einem Fehler wartet der Cursor: der nächste richtige Anschlag zählt nicht als „Zögern“
    last = { t: now, mode, ch: k, ok };
    soon();
  }
  // Verwechslungen ohne Zeitmessung (z. B. aus der Auswertung der Abschrift)
  function confusion(mode, expected, typed) {
    if (!expected || !typed || expected.length !== 1 || typed.length !== 1 || expected === typed) return;
    load();
    const e = db.keys[expected] = db.keys[expected] || { n: 0, err: 0, ms: 0, msN: 0 };
    e.err++;
    db.conf[expected + '→' + typed] = (db.conf[expected + '→' + typed] || 0) + 1;
    db.recent.push([Date.now(), mode, expected, typed, '']);
    soon();
  }
  // Zeichen ausgelassen: ein Fehler bei dieser Taste, aber keine Verwechslung
  function miss(mode, expected) {
    if (typeof expected !== 'string' || expected.length !== 1) return;
    load();
    const e = db.keys[expected] = db.keys[expected] || { n: 0, err: 0, ms: 0, msN: 0 };
    e.err++; lifeLoad().err++;
    breakChain(); soon();
  }
  function hits(mode, text) {   // richtige Zeichen ohne Zeit (Abschrift)
    load();
    for (const c of text) { if (c === '\n') continue; const e = db.keys[c] = db.keys[c] || { n: 0, err: 0, ms: 0, msN: 0 }; e.n++; count(c); }
    soon();
  }
  function breakChain() { last = { t: 0, mode: '', ch: '', ok: false }; }

  // ---------- Geometrie der Tastatur ----------
  let POS = null;
  function pos() {
    if (POS) return POS;
    POS = {};
    const stagger = [0, 0.5, 0.75, 0.25, 0];
    KB_ROWS.forEach((row, r) => {
      let x = stagger[r];
      row.forEach(k => {
        const id = typeof k === 'string' ? k : k.k, w = typeof k === 'string' ? 1 : k.w;
        POS[id] = { r, x: x + w / 2 };
        x += w;
      });
    });
    return POS;
  }
  function relation(exp, got) {
    const a = keyFor(exp), b = keyFor(got);
    if (a.base === b.base) return a.shift !== b.shift ? 'shift' : 'same';
    const P = pos(), pa = P[a.base], pb = P[b.base];
    const fa = fingerOf(a.base), fb = fingerOf(b.base);
    if (!pa || !pb || !fa || !fb) return 'other';
    const mirror = { a: 'ö', s: 'l', d: 'k', f: 'j', g: 'h', q: 'p', w: 'o', e: 'i', r: 'u', t: 'z', y: '-', x: '.', c: ',', v: 'm', b: 'n' };
    const inv = {}; for (const k in mirror) inv[mirror[k]] = k;
    if (mirror[a.base] === b.base || inv[a.base] === b.base) return 'hand';
    const dist = Math.hypot(pa.x - pb.x, (pa.r - pb.r) * 1.0);
    if (fa === fb && pa.r !== pb.r) return 'row';               // richtiger Finger, falsche Reihe
    if (fa[0] === fb[0] && fa !== fb && dist <= 1.6) return 'finger';   // Nachbartaste eines anderen Fingers
    if (dist <= 1.6) return 'neighbor';
    return 'other';
  }

  // ---------- Auswertung ----------
  const show = c => c === ' ' ? 'Leertaste' : upperKey(c);
  function analyze() {
    load();
    const out = [];
    const keys = Object.entries(db.keys).filter(([k]) => k !== ' ' || true);
    const totalN = keys.reduce((a, [, e]) => a + e.n + e.err, 0);
    if (totalN < 150) return { ready: false, total: totalN, list: [] };
    const allMs = keys.filter(([, e]) => e.msN >= 8).map(([, e]) => e.ms / e.msN).sort((a, b) => a - b);
    const medMs = allMs.length ? allMs[Math.floor(allMs.length / 2)] : 0;
    const errRate = e => e.err / Math.max(1, e.n + e.err);
    const avgErr = keys.reduce((a, [, e]) => a + e.err, 0) / Math.max(1, totalN);

    // 1) Verwechslungen nach Art gruppieren
    const groups = {};
    // Eine Verwechslung zählt nur, wenn sie auffällt: mindestens 5 % der Anschläge auf dieser Taste,
    // deutlich mehr als eine zufällige Verwechslung bei der eigenen Fehlerquote, und mindestens 3-mal.
    const rare = [];
    for (const [ck, n] of Object.entries(db.conf)) {
      const [exp, got] = ck.split('→');
      const e0 = db.keys[exp], hitsAll = e0 ? e0.n + e0.err : 0, share = n / Math.max(1, hitsAll), chance = avgErr / 4;
      const okRel = relation(exp, got);
      if (okRel === 'same' || okRel === 'other') continue;
      if (n < 3 || share < 0.05 || share < chance * 2.5) { if (n >= 2 && hitsAll >= 8) rare.push({ exp, got, n, share, rel: okRel }); continue; }
      const rel = okRel;
      (groups[rel] = groups[rel] || []).push({ exp, got, n, share });
    }
    const often = x => x.share >= 0.12 ? 'oft' : 'ab und zu';
    const TXT = {
      finger: { icon: '🖐️', title: 'Nachbarfinger-Taste erwischt', why: (x) => `Statt ${show(x.exp)} triffst du ${often(x)} ${show(x.got)} – das ist die Taste des Nachbarfingers. ${show(x.exp)} gehört zum ${FINGERS[fingerOf(keyFor(x.exp).base)].dat}.` },
      row: { icon: '↕️', title: 'Richtiger Finger, falsche Reihe', why: (x) => `Bei ${show(x.exp)} landest du ${often(x)} auf ${show(x.got)}: Der Finger stimmt, aber er greift zu weit oder zu kurz.` },
      hand: { icon: '🤝', title: 'Hände verwechselt', why: (x) => `${show(x.exp)} und ${show(x.got)} liegen spiegelbildlich – du nimmst manchmal die falsche Hand.` },
      neighbor: { icon: '🎯', title: 'Nachbartaste erwischt', why: (x) => `Statt ${show(x.exp)} kommt ${often(x)} ${show(x.got)} – die Taste daneben. Genauer zielen hilft.` },
      shift: { icon: '⇧', title: 'Groß und klein', why: (x) => `Bei ${x.exp} kommt ${often(x)} ${x.got}: die Umschalttaste fehlt oder ist zu viel.` }
    };
    for (const rel in groups) {
      const list = groups[rel].sort((a, b) => b.n - a.n).slice(0, 4);
      const sum = list.reduce((a, x) => a + x.n, 0);
      if (sum < 3) continue;
      const t = TXT[rel];
      out.push({ id: 'conf-' + rel, kind: rel, icon: t.icon, title: t.title, score: sum * (rel === 'finger' || rel === 'hand' ? 1.4 : 1.1),
        detail: t.why(list[0]) + (list.length > 1 ? ` Weitere: ${list.slice(1).map(x => `${show(x.exp)}→${show(x.got)}`).join(', ')}.` : ''),
        pairs: list.map(x => [x.exp, x.got]), keys: [...new Set(list.flatMap(x => [x.exp.toLowerCase(), x.got.toLowerCase()]))].filter(c => c.length === 1),
        count: sum });
    }
    // 2) Umschalttaste insgesamt
    if (db.shift.n >= 20 && db.shift.err / db.shift.n > 0.06 && !out.some(w => w.kind === 'shift')) {
      out.push({ id: 'shift', kind: 'shift', icon: '⇧', title: 'Großbuchstaben', score: db.shift.err * 1.2, count: db.shift.err,
        detail: `Bei ${Math.round(db.shift.err / db.shift.n * 100)} % der Großbuchstaben fehlt die Umschalttaste. Tipp: Umschalttaste mit dem kleinen Finger der anderen Hand.`, keys: [] });
    }
    // 3) Tasten mit vielen Fehlern
    const errKeys = keys.filter(([k, e]) => k !== ' ' && k === k.toLowerCase() && e.err >= 4 && errRate(e) > Math.max(0.05, avgErr * 1.8)).sort((a, b) => b[1].err - a[1].err).slice(0, 5);
    if (errKeys.length) out.push({ id: 'errkeys', kind: 'errkeys', icon: '❌', title: 'Fehler-Tasten', score: errKeys.reduce((a, [, e]) => a + e.err, 0) * 0.6,
      detail: errKeys.map(([k, e]) => `${show(k)}: ${Math.round(errRate(e) * 100)} % daneben`).join(' · '), keys: errKeys.map(([k]) => k.toLowerCase()), count: errKeys.reduce((a, [, e]) => a + e.err, 0) });
    // 4) Tasten, bei denen man zögert
    if (medMs) {
      const slow = keys.filter(([k, e]) => k !== ' ' && e.msN >= 8 && e.ms / e.msN > medMs * 1.4 && e.ms / e.msN - medMs > 90)
        .sort((a, b) => b[1].ms / b[1].msN - a[1].ms / a[1].msN).slice(0, 5);
      if (slow.length) out.push({ id: 'slow', kind: 'slow', icon: '🐢', title: 'Hier zögerst du', score: slow.length * 4,
        detail: slow.map(([k, e]) => `${show(k)}: Ø ${Math.round(e.ms / e.msN)} ms (sonst ${Math.round(medMs)} ms)`).join(' · ') + '. Meist sitzt der Griff noch nicht ganz sicher.',
        keys: slow.map(([k]) => k.toLowerCase()), count: slow.length });
    }
    // 5) Langsame oder fehleranfällige Übergänge (Bigramme)
    const bis = Object.entries(db.bi).filter(([b, e]) => !b.includes(' ') && e.n >= 6);
    if (bis.length > 10) {
      const v = bis.map(([, e]) => e.ms / e.n).sort((a, b) => a - b), med = v[Math.floor(v.length / 2)];
      const bad = bis.map(([b, e]) => ({ b, ms: e.ms / e.n, err: e.err || 0, n: e.n }))
        .filter(x => x.ms > med * 1.5 && x.ms - med > 120 || x.err / (x.n + x.err) > 0.12 && x.err >= 3)
        .sort((a, b) => (b.ms / med + b.err) - (a.ms / med + a.err)).slice(0, 6);
      if (bad.length) out.push({ id: 'bigram', kind: 'bigram', icon: '🔗', title: 'Holprige Übergänge', score: bad.length * 3.5,
        detail: 'Diese Buchstabenfolgen gehen langsamer oder öfter schief: ' + bad.map(x => x.b).join(', ') + '. Oft liegt beides auf demselben Finger oder auf einer Hand.',
        bigrams: bad.map(x => x.b), keys: [...new Set(bad.flatMap(x => [...x.b.toLowerCase()]))], count: bad.length });
    }
    // 6) Leertaste zu früh / vergessen
    const sp = db.keys[' '];
    const early = Object.entries(db.conf).filter(([ck]) => ck.endsWith('→ ')).reduce((a, [, n]) => a + n, 0);
    if (early >= 4) out.push({ id: 'space', kind: 'space', icon: '␣', title: 'Leertaste zu früh', score: early, count: early,
      detail: `${Math.round(early)}× kam die Leertaste, bevor das Wort fertig war. Erst das Wort zu Ende, dann der Daumen.`, keys: [] });
    if (sp && sp.err >= 4 && errRate(sp) > 0.04) out.push({ id: 'space2', kind: 'space2', icon: '␣', title: 'Leertaste vergessen', score: sp.err, count: sp.err,
      detail: `Zwischen den Wörtern fehlt öfter die Leertaste (${Math.round(errRate(sp) * 100)} %).`, keys: [] });

    // Fast alles richtig: Dann wird wenigstens die größte Auffälligkeit gezeigt, aber freundlich und ohne „oft“
    if (!out.length) {
      const top = keys.filter(([k, e]) => k !== ' ' && e.err >= 2 && e.n + e.err >= 15).sort((a, b) => errRate(b[1]) - errRate(a[1]))[0];
      const c = rare.sort((a, b) => b.share - a.share)[0];
      if (top) out.push({ id: 'errkeys', kind: 'errkeys', mild: true, icon: '🌱', title: 'Kleine Auffälligkeit', score: 1, count: Math.round(top[1].err), keys: [top[0].toLowerCase()],
        detail: `Insgesamt tippst du sehr sicher. Am ehesten hakt es noch bei ${show(top[0])}: ${Math.round(errRate(top[1]) * 1000) / 10} % daneben.`.replace(/(\d)\.(\d) %/, '$1,$2 %') + (c && c.exp !== top[0] ? ` Und statt ${show(c.exp)} kam schon einmal ${show(c.got)}.` : '') });
    }
    out.sort((a, b) => b.score - a.score);
    // Finger-Übersicht (für die Anzeige)
    const fingers = {};
    for (const [k, e] of keys) { const f = fingerOf(keyFor(k).base); if (!f) continue; const o = fingers[f] = fingers[f] || { n: 0, err: 0 }; o.n += e.n; o.err += e.err; }
    return { ready: true, total: totalN, list: out, fingers, medMs, keys: db.keys };
  }

  function reset() { db = empty(); Store.set(KEY, db); life = null; }
  // Zwischenstand im Arbeitsspeicher verwerfen und beim nächsten Zugriff neu aus dem Speicher lesen
  // (nach dem Einspielen eines Kontos oder „Alles löschen“ – sonst käme der alte Stand wieder zurück)
  function reload() { clearTimeout(saveTimer); dirty = false; db = null; life = null; breakChain(); }
  function exportData() { load(); return db; }

  function letters() { lifeLoad(); return life; }
  return { key, confusion, miss, hits, breakChain, analyze, relation, reset, exportData, save, letters, reload };
})();
