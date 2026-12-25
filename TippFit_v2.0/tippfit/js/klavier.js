// =====================================================================
// v3.1: KLAVIER FÜR TAKT-TASTEN
// ---------------------------------------------------------------------
// 1. Klavierstücke in voller Länge, Ton für Ton nach den Noten. Die Noten
//    liegen klein verpackt in js/noten/<id>.js und werden erst geladen,
//    wenn ein Stück gespielt wird (auch ohne Internet, per file://).
//    Komponisten seit über 70 Jahren tot, Notensatz: Mutopia Project, nur
//    Ausgaben mit CC0 (gemeinfrei). Siehe js/noten/LIZENZ.txt.
// 2. Steine dazu: passend zur Schwierigkeit (Standard, je Level dichter),
//    „Zwischentöne“ (alles, was spielbar bleibt) oder
//    „an die Noten halten“ (jeder Melodieton ein Stein, gleicher Ton =
//    gleiche Taste). Immer gilt: kein Ton = kein Stein.
// 3. Jedes eingebaute Lied als Klavierfassung (Einstellung „Klang“).
// Gespielt wird auf einem Konzertflügel (js/klang/flgS.js und flgL.js).
// =====================================================================

const Klavier = (() => {
  const Q = 48;                       // Zeit-Raster je Viertel
  // u: Schlag in Vierteln · bar: Schläge im Takt · pick: Auftakt in Vierteln · tm: Tempo [ab Viertel, Viertel je Minute]
  // len: Länge in s · nps: Steine je s (Schwierigkeit) · by/ref: Notensatz (Mutopia)
  const LIST = [
    {id: 'prelude20', title: 'Prélude in c-Moll (op. 28 Nr. 20)', comp: 'Frédéric Chopin', u: 1, bar: 4, pick: 0, tm: [[0,44]], len: 68, n: 286, by: 'Magnus Lewis-Smith', ref: '472', nps: 0.89, npsN: 0.89},
    {id: 'gymnopedie3', title: 'Gymnopédie Nr. 3', comp: 'Erik Satie', u: 1, bar: 3, pick: 0, tm: [[0,72]], len: 148, n: 326, by: 'Evin Robertson', ref: '39', nps: 0.92, npsN: 0.8},
    {id: 'gymnopedie1', title: 'Gymnopédie Nr. 1', comp: 'Erik Satie', u: 1, bar: 3, pick: 0, tm: [[0,76]], len: 185, n: 455, by: 'Evin Robertson', ref: '37', nps: 0.99, npsN: 0.93},
    {id: 'fremde', title: 'Von fremden Ländern und Menschen', comp: 'Robert Schumann', u: 1, bar: 2, pick: 0, tm: [[0,60]], len: 88, n: 448, by: 'Ying-Chun Liu', ref: '354', nps: 1.33, npsN: 2.14},
    {id: 'pastorale', title: 'Pastorale (op. 100 Nr. 3)', comp: 'Friedrich Burgmüller', u: 1.5, bar: 2, pick: 0, tm: [[0,92]], len: 71, n: 389, by: 'Bas Wassink', ref: '218', nps: 1.41, npsN: 2.23},
    {id: 'prelude4', title: 'Prélude in e-Moll (op. 28 Nr. 4)', comp: 'Frédéric Chopin', u: 1, bar: 4, pick: 1, tm: [[0,58]], len: 103, n: 600, by: 'Magnus Lewis-Smith', ref: '468', nps: 1.48, npsN: 0.76},
    {id: 'clair', title: 'Clair de Lune', comp: 'Claude Debussy', u: 1.5, bar: 3, pick: 0, tm: [[0,72]], len: 269, n: 1494, by: 'Keith OHara', ref: '1778', nps: 1.55, npsN: 1.68},
    {id: 'traeumerei', title: 'Träumerei', comp: 'Robert Schumann', u: 1, bar: 4, pick: 1, tm: [[0,68]], len: 86, n: 344, by: 'Ying-Chun Liu', ref: '504', nps: 1.82, npsN: 1.65},
    {id: 'pathetique2', title: 'Pathétique, 2. Satz (Adagio cantabile)', comp: 'Ludwig van Beethoven', u: 0.5, bar: 4, pick: 0, tm: [[0,33]], len: 265, n: 1629, by: 'Chris Sawer', ref: '295', nps: 1.85, npsN: 2.49},
    {id: 'altfranz', title: 'Altfranzösisches Lied', comp: 'Pjotr Iljitsch Tschaikowsky', u: 1, bar: 2, pick: 0.5, tm: [[0,69]], len: 56, n: 188, by: 'David McNamara', ref: '2080', nps: 1.87, npsN: 1.71},
    {id: 'gondel', title: 'Venezianisches Gondellied (op. 30 Nr. 6)', comp: 'Felix Mendelssohn Bartholdy', u: 1.5, bar: 2, pick: 0, tm: [[0,66]], len: 148, n: 579, by: 'Ryan Prince', ref: '1741', nps: 1.95, npsN: 1.34},
    {id: 'troldhaugen', title: 'Hochzeitstag auf Troldhaugen', comp: 'Edvard Grieg', u: 1, bar: 4, pick: 0, tm: [[0,120],[224,90],[388,120]], len: 366, n: 3826, by: 'David Whipple', ref: '781', nps: 1.97, npsN: 2.86},
    {id: 'ballade', title: 'Ballade (op. 100 Nr. 15)', comp: 'Friedrich Burgmüller', u: 1.5, bar: 1, pick: 0, tm: [[0,126]], len: 80, n: 780, by: 'Bas Wassink', ref: '227', nps: 2.01, npsN: 3.13},
    {id: 'intermezzo', title: 'Intermezzo in A-Dur (op. 118 Nr. 2)', comp: 'Johannes Brahms', u: 1, bar: 3, pick: 1, tm: [[0,72]], len: 310, n: 1675, by: 'Aron Fay', ref: '535', nps: 2.01, npsN: 1.55},
    {id: 'brahmswalzer', title: 'Walzer in As-Dur (op. 39 Nr. 15)', comp: 'Johannes Brahms', u: 1, bar: 3, pick: 0, tm: [[0,108]], len: 73, n: 720, by: 'Brian D. Rude', ref: '794', nps: 2.02, npsN: 2.58},
    {id: 'menuettgm', title: 'Menuett in g-Moll', comp: 'Christian Petzold (aus dem Notenbüchlein für Anna Magdalena Bach)', u: 1, bar: 3, pick: 0, tm: [[0,120]], len: 96, n: 398, by: 'Allen Garvin', ref: '76', nps: 2.08, npsN: 2.39},
    {id: 'arabesque', title: 'Arabesque Nr. 1', comp: 'Claude Debussy', u: 1, bar: 4, pick: 0, tm: [[0,112]], len: 227, n: 1454, by: 'Keith OHara', ref: '1777', nps: 2.09, npsN: 2.89},
    {id: 'clementi3', title: 'Sonatine in C-Dur, 3. Satz (op. 36 Nr. 1)', comp: 'Muzio Clementi', u: 1.5, bar: 1, pick: 0, tm: [[0,96]], len: 65, n: 473, by: 'Brian D. Rude', ref: '804', nps: 2.1, npsN: 4},
    {id: 'menuettg', title: 'Menuett in G-Dur', comp: 'Christian Petzold (aus dem Notenbüchlein für Anna Magdalena Bach)', u: 1, bar: 3, pick: 0, tm: [[0,126]], len: 91, n: 408, by: 'Allen Garvin', ref: '75', nps: 2.28, npsN: 2.8},
    {id: 'mapleleaf', title: 'Maple Leaf Rag', comp: 'Scott Joplin', u: 1, bar: 2, pick: 0.5, tm: [[0,92]], len: 188, n: 2566, by: 'Chris Sawer', ref: '23', nps: 2.28, npsN: 4.21},
    {id: 'holzsoldaten', title: 'Marsch der Holzsoldaten', comp: 'Pjotr Iljitsch Tschaikowsky', u: 1, bar: 2, pick: 0, tm: [[0,126]], len: 45, n: 318, by: 'Anonymous', ref: '1806', nps: 2.3, npsN: 2.8},
    {id: 'pathetique3', title: 'Pathétique, 3. Satz (Rondo)', comp: 'Ludwig van Beethoven', u: 2, bar: 2, pick: 1.5, tm: [[0,196]], len: 257, n: 2385, by: 'Chris Sawer', ref: '296', nps: 2.38, npsN: 4.48},
    {id: 'januar', title: 'Januar: Am Kamin (Die Jahreszeiten)', comp: 'Pjotr Iljitsch Tschaikowsky', u: 1, bar: 3, pick: 0, tm: [[0,76]], len: 244, n: 1529, by: 'Till Rettig', ref: '1171', nps: 2.38, npsN: 2.63},
    {id: 'regentropfen', title: 'Regentropfen-Prélude (op. 28 Nr. 15)', comp: 'Frédéric Chopin', u: 1, bar: 4, pick: 0, tm: [[0,80]], len: 267, n: 1517, by: 'Magnus Lewis-Smith', ref: '471', nps: 2.47, npsN: 2.13},
    {id: 'jagd', title: 'Die Jagd (op. 100 Nr. 9)', comp: 'Friedrich Burgmüller', u: 1.5, bar: 2, pick: 0.5, tm: [[0,186]], len: 62, n: 551, by: 'Bas Wassink', ref: '220', nps: 2.49, npsN: 4.01},
    {id: 'tarantella', title: 'Tarantella (op. 102 Nr. 3)', comp: 'Felix Mendelssohn Bartholdy', u: 1.5, bar: 2, pick: 0, tm: [[0,160]], len: 106, n: 1267, by: 'Stelios Samelis', ref: '589', nps: 2.53, npsN: 4.46},
    {id: 'moment3', title: 'Moment musical Nr. 3', comp: 'Franz Schubert', u: 1, bar: 2, pick: 0, tm: [[0,84]], len: 111, n: 1058, by: 'Claude Chaudron', ref: '1023', nps: 2.56, npsN: 2.81},
    {id: 'inv8', title: 'Invention Nr. 8 in F-Dur', comp: 'Johann Sebastian Bach', u: 1, bar: 3, pick: 0, tm: [[0,100]], len: 60, n: 596, by: 'Allen Garvin', ref: '61', nps: 2.59, npsN: 5},
    {id: 'unschuld', title: 'Unschuld (op. 100 Nr. 5)', comp: 'Friedrich Burgmüller', u: 1, bar: 3, pick: 0, tm: [[0,108]], len: 53, n: 336, by: 'Bas Wassink', ref: '214', nps: 2.59, npsN: 4.68},
    {id: 'elisek', title: 'Für Elise (ganzes Stück)', comp: 'Ludwig van Beethoven', u: 0.5, bar: 3, pick: 0.5, tm: [[0,70]], len: 161, n: 1041, by: 'Stelios Samelis', ref: '931', nps: 2.6, npsN: 3.43},
    {id: 'arabeske', title: 'Arabeske (op. 100 Nr. 2)', comp: 'Friedrich Burgmüller', u: 1, bar: 2, pick: 0, tm: [[0,140]], len: 47, n: 357, by: 'Bas Wassink', ref: '203', nps: 2.61, npsN: 3.88},
    {id: 'februar', title: 'Februar: Karneval (Die Jahreszeiten)', comp: 'Pjotr Iljitsch Tschaikowsky', u: 1, bar: 2, pick: 0, tm: [[0,120]], len: 169, n: 1813, by: 'Till Rettig', ref: '1398', nps: 2.64, npsN: 4.32},
    {id: 'bergkoenigk', title: 'In der Halle des Bergkönigs (Klavierfassung)', comp: 'Edvard Grieg', u: 1, bar: 4, pick: 0, tm: [[0,116],[4,117.1],[8,118.1],[12,119.2],[16,120.2],[20,121.3],[24,122.3],[28,123.4],[32,124.5],[36,125.5],[40,126.6],[44,127.6],[48,128.7],[52,129.7],[56,130.8],[60,131.9],[64,132.9],[68,134],[72,135],[76,136.1],[80,137.1],[84,138.2],[88,139.3],[92,140.3],[96,141.4],[100,142.4],[104,143.5],[108,144.6],[112,145.6],[116,146.7],[120,147.7],[124,148.8],[128,149.8],[132,150.9],[136,152],[140,153],[144,154.1],[148,155.1],[152,156.2],[156,157.2],[160,158.3],[164,159.4],[168,160.4],[172,161.5],[176,162.5],[180,163.6],[184,164.6],[188,165.7],[192,166.8],[196,167.8],[200,168.9],[204,169.9],[208,171],[212,172],[216,173.1],[220,174.2],[224,175.2],[228,176.3],[232,177.3],[236,178.4],[240,179.4],[244,180.5],[248,181.6],[252,182.6],[256,183.7],[260,184.7],[264,185.8],[268,186.9],[272,187.9],[276,189],[280,190],[284,191.1],[288,192.1],[292,193.2],[296,194.3],[300,195.3],[304,196.4],[308,197.4],[312,198.5],[316,199.5],[320,200.6],[324,201.7],[328,202.7],[332,203.8],[336,204.8],[340,205.9],[344,206.9],[348,208]], len: 134, n: 1453, by: 'Coyau', ref: '1888', nps: 2.65, npsN: 4.05},
    {id: 'entertainer', title: 'The Entertainer', comp: 'Scott Joplin', u: 1, bar: 2, pick: 0, tm: [[0,76]], len: 240, n: 2621, by: 'Chris Sawer', ref: '263', nps: 2.71, npsN: 3.31},
    {id: 'lied19', title: 'Lied ohne Worte (op. 19 Nr. 1)', comp: 'Felix Mendelssohn Bartholdy', u: 1, bar: 4, pick: 0, tm: [[0,76]], len: 158, n: 1084, by: 'Nora Widdecke', ref: '', nps: 2.74, npsN: 3.4},
    {id: 'bachc', title: 'Präludium in C-Dur (Wohltemperiertes Klavier)', comp: 'Johann Sebastian Bach', u: 1, bar: 4, pick: 0, tm: [[0,66]], len: 127, n: 549, by: 'Tobias Erbsland', ref: '5', nps: 2.76, npsN: 4.3},
    {id: 'clementi1', title: 'Sonatine in C-Dur, 1. Satz (op. 36 Nr. 1)', comp: 'Muzio Clementi', u: 1, bar: 4, pick: 0, tm: [[0,152]], len: 120, n: 666, by: 'Brian D. Rude', ref: '804', nps: 2.85, npsN: 3.73},
    {id: 'inv13', title: 'Invention Nr. 13 in a-Moll', comp: 'Johann Sebastian Bach', u: 1, bar: 4, pick: 0, tm: [[0,76]], len: 79, n: 564, by: 'Allen Garvin', ref: '59', nps: 2.89, npsN: 3.83},
    {id: 'tuerkisch', title: 'Türkischer Marsch (ganzes Stück)', comp: 'Wolfgang Amadeus Mozart', u: 1, bar: 2, pick: 1, tm: [[0,124]], len: 208, n: 2700, by: 'Rune Zedeler and Chris Sawer', ref: '108', nps: 2.95, npsN: 5.28},
    {id: 'revolution', title: 'Revolutionsetüde (op. 10 Nr. 12)', comp: 'Frédéric Chopin', u: 1, bar: 4, pick: 0, tm: [[0,144]], len: 139, n: 2082, by: 'Roland Goretzki', ref: '743', nps: 3, npsN: 4.57},
    {id: 'unruhe', title: 'Unruhe (op. 100 Nr. 18)', comp: 'Friedrich Burgmüller', u: 1, bar: 2, pick: 0, tm: [[0,120]], len: 45, n: 412, by: 'Bas Wassink', ref: '230', nps: 3.11, npsN: 5.85},
    {id: 'impromptu2', title: 'Impromptu in Es-Dur (op. 90 Nr. 2)', comp: 'Franz Schubert', u: 1, bar: 3, pick: 0, tm: [[0,179.2],[487,145.6],[493,179.2],[799,192.6],[802,206.1],[805,219.5],[808,233],[811,246.4],[814,259.8],[817,273.3],[844,224],[847,145.6]], len: 280, n: 3143, by: 'Ph. Raynaud', ref: '1551', nps: 3.25, npsN: 7.25},
    {id: 'fantaisie', title: 'Fantaisie-Impromptu', comp: 'Frédéric Chopin', u: 1, bar: 4, pick: 0, tm: [[0,157.9],[160,56.4],[168,84.6],[328,157.9],[540,112.8]], len: 270, n: 3014, by: 'Guy D. Lederfein', ref: '1693', nps: 3.31, npsN: 6.31},
    {id: 'prelude999', title: 'Kleines Präludium in c-Moll (BWV 999)', comp: 'Johann Sebastian Bach', u: 1, bar: 3, pick: 0, tm: [[0,84]], len: 91, n: 509, by: 'Jakob Bagterp', ref: '60', nps: 3.57, npsN: 5.57},
    {id: 'minutenwalzer', title: 'Minutenwalzer (op. 64 Nr. 1)', comp: 'Frédéric Chopin', u: 3, bar: 1, pick: 0, tm: [[0,258]], len: 97, n: 1370, by: 'Magnus Lewis-Smith', ref: '483', nps: 3.72, npsN: 6.97}
  ];
  const raw = {}, done = {}, loading = {};
  const byId = Object.fromEntries(LIST.map(x => [x.id, x]));

  // ruft jede Datei in js/noten auf
  function add(id, data) { raw[id] = data; }

  // Lied-Angaben in der Form der eingebauten Lieder
  LIST.forEach(x => {
    x.piano = true;
    x.bpm = x.tm[0][1] / x.u;
    x.beatsPerBar = x.bar;
    x.pickup = x.pick / x.u;
    x.source = `${x.comp}, gemeinfrei · Noten: Mutopia Project${x.ref ? ' Nr. ' + x.ref : ''}, gesetzt von ${x.by} (CC0) · Klang: Splendid Grand Piano (gemeinfrei)`;
  });

  function load(id) {
    if (raw[id] || done[id]) return Promise.resolve();
    if (!loading[id]) loading[id] = new Promise((ok, bad) => {
      const el = document.createElement('script');
      el.src = `js/noten/${id}.js`;
      el.onload = () => raw[id] ? ok() : bad(new Error('Noten fehlen: ' + id));
      el.onerror = () => { el.remove(); bad(new Error('Noten fehlen: ' + id)); };
      document.head.appendChild(el);
    }).then(() => { delete loading[id]; }, e => { delete loading[id]; throw e; });
    return loading[id];
  }

  // Viertel → Sekunden bei 100 % Tempo (mit Tempowechseln)
  function clock(tm) {
    const seg = []; let t = 0;
    tm.forEach(([q, b], i) => { if (i) t += (q - tm[i - 1][0]) * 60 / tm[i - 1][1]; seg.push([q, t, 60 / b]); });
    return q => { let s = seg[0]; for (const x of seg) if (x[0] <= q + 1e-9) s = x; else break; return s[1] + (q - s[0]) * s[2]; };
  }

  // Noten auspacken: {q: Viertel, t/d: Sekunden, m: Tonhöhe, v: Anschlag 0–1, h: 0 rechte / 1 linke Hand}
  function piece(id) {
    if (done[id]) return done[id];
    const x = byId[id], sec = clock(x.tm), n36 = c => parseInt(c, 36), notes = [];
    let p = 0;
    for (const s of raw[id].split(';')) {
      const [dt, d, mv] = s.split(','), mh = n36(mv.slice(0, -1));
      p += n36(dt);
      const q = p / Q, t = sec(q);
      notes.push({ q, t, d: sec(q + n36(d) / Q) - t, m: mh >> 1, h: mh & 1, v: Math.min(1, n36(mv.slice(-1)) / 32) });
    }
    raw[id] = null;
    const end = notes.reduce((a, n) => Math.max(a, n.t + Math.min(n.d, 3)), 0), lastQ = notes[notes.length - 1].q;
    // Schläge für die Hilfslinien
    const beats = [];
    for (let q = x.pick % x.u; q <= lastQ + 1e-6; q += x.u) beats.push(sec(q));
    return (done[id] = { notes, end, beats, sec, lastQ });
  }

  // Kurzfassung: endet auf einem Taktanfang nach etwa 1 Minute, möglichst dort, wo die Melodie gerade ausruht
  function cutAt(id) {
    const x = byId[id], P = piece(id);
    if (P.cut !== undefined) return P.cut;
    if (P.end <= 85) return (P.cut = Infinity);
    const bar = x.bar * x.u; let best = null;
    for (let q = x.pick; q < P.lastQ; q += bar) {
      const t = P.sec(q);
      if (t < 48 || t > 80) continue;
      const before = P.notes.filter(n => n.h === 0 && n.t < t - 0.01).slice(-1)[0], rest = before ? t - before.t : 0;
      const eight = Math.round((q - x.pick) / bar) % 8 === 0 ? 0.5 : 0;
      const score = rest / (bar * 60 / x.tm[0][1]) + eight - Math.abs(t - 64) / 60;
      if (!best || score > best.s) best = { s: score, t };
    }
    return (P.cut = best ? best.t : Infinity);
  }

  // Spieldaten fürs Orchester: Töne in „Schlägen“ des Grundtempos (Tempowechsel sind schon eingerechnet)
  function arr(id, short) {
    const x = byId[id], P = piece(id), k = x.bpm / 60, cut = short ? cutAt(id) : Infinity;
    const list = P.notes.filter(n => n.t < cut - 0.01);
    const ev = list.map(n => ({ i: 'flg', h: n.h, m: n.m, b: n.t * k, d: Math.min(n.d, cut + 1.2 - n.t) * k, v: n.v, leg: 1 }));
    return { gain: 1.3, events: ev, end: list.reduce((a, n) => Math.max(a, n.t + Math.min(n.d, 2.5)), 0) * k, beats: P.beats.filter(b => b < cut + 0.01).map(b => b * k) };
  }

  // Alle Zeitpunkte, an denen etwas klingt (Töne eines Akkords zusammengefasst; Vorschläge zählen zum Hauptton)
  function onsets(id, short) {
    const x = byId[id], P = piece(id), cut = short ? cutAt(id) : Infinity, out = [];
    for (const n of P.notes) {
      if (n.t >= cut - 0.01) break;
      let o = out[out.length - 1];
      if (!o || n.t - o.t > 0.045) {
        const p = (n.q - x.pick) / x.u, inBar = ((p % x.bar) + x.bar) % x.bar, near = (v, m) => Math.abs(v - Math.round(v / m) * m) < 0.03;
        o = { t: n.t, q: n.q, w: near(p, x.bar) ? 4 : near(p, 1) ? 3 : near(p, 0.5) ? 2 : near(p, 0.25) || near(p, 1 / 3) ? 1 : 0.5, inBar, r: null, l: null, v: 0 };
        out.push(o);
      }
      const k = n.h ? 'l' : 'r';
      if (!o[k] || n.m > o[k].m) o[k] = n;
      o.v = Math.max(o.v, n.v);
    }
    return out;
  }

  // Welche Töne werden Steine? Ergebnis: [{t, m (Tonhöhe), d, both, left}] – immer genau auf einem Ton
  // at: Stelle im Stück (s) → echte Zeit (s), damit der Abstand auch stimmt, wenn das Lied schneller wird
  // v3.2: rich („Zwischentöne“) = jeder Ton beider Hände, solange er spielbar bleibt. Sonst so viele Melodietöne, wie zur
  // Schwierigkeit (tier 1–4) und zum Level passen; Läufe bleiben vollständig oder werden gleichmäßig ausgedünnt.
  function pick(id, { level = 1, notes = false, short = false, tempo = 1, at = null, rich = false, tier = 2 } = {}) {
    const all = onsets(id, short), x = byId[id], real = at || (t => t / tempo);
    const item = o => ({ t: o.t, m: (o.r || o.l).m, d: (o.r || o.l).d, both: !!(o.r && o.l), left: !o.r, w: o.w });
    if (notes && !rich) {
      // an die Noten halten: jeder Ton der Oberstimme; in Pausen der rechten Hand spielt die linke weiter
      const R = all.filter(o => o.r), barT = x.bar * 60 / x.bpm, out = [];
      let i = 0;
      for (const o of all) {
        if (o.r) { out.push(item(o)); continue; }
        while (i < R.length && R[i].t < o.t) i++;
        const a = i ? R[i - 1].t : -9, b = i < R.length ? R[i].t : 1e9;
        if (b - a > barT * 1.01 && o.t - a > barT * 0.3) out.push(item(o));
      }
      return out;
    }
    const gap = rich ? 0.11 : Math.max(0.15, [0.36, 0.32, 0.27, 0.23][Math.max(1, Math.min(4, tier)) - 1] - 0.024 * (level - 1));
    const gapL = rich ? 0.14 : Math.max(0.3, 0.5 - 0.02 * (level - 1));   // Begleitung füllt nur die Pausen der Melodie
    const T = all.map(o => real(o.t)), keep = new Set();
    const free = (i, g) => {
      for (let k = i - 1; k >= 0 && T[i] - T[k] < g - 1e-6; k--) if (keep.has(k)) return false;
      for (let k = i + 1; k < T.length && T[k] - T[i] < g - 1e-6; k++) if (keep.has(k)) return false;
      return true;
    };
    const order = all.map((o, i) => ({ i, r: !!o.r, s: o.w + o.v * 0.3 })).sort((a, b) => b.r - a.r || b.s - a.s || a.i - b.i);
    for (const o of order) if (free(o.i, o.r ? gap : gapL)) keep.add(o.i);
    return all.filter((o, i) => keep.has(i)).map(item);
  }

  // Gleicher Ton = gleiche Taste: tiefe Töne links, hohe rechts; häufige Töne bekommen mehr Platz
  function pitchLanes(ms, lanes) {
    const cnt = {}; ms.forEach(m => { cnt[m] = (cnt[m] || 0) + 1; });
    const ks = Object.keys(cnt).map(Number).sort((a, b) => a - b), map = {};
    if (ks.length <= lanes) ks.forEach((m, i) => { map[m] = ks.length === 1 ? lanes >> 1 : Math.round(i * (lanes - 1) / (ks.length - 1)); });
    else {
      let sum = 0; const tot = ks.reduce((a, m) => a + Math.sqrt(cnt[m]), 0);
      for (const m of ks) { const c = Math.sqrt(cnt[m]); map[m] = Math.min(lanes - 1, Math.floor((sum + c / 2) / tot * lanes)); sum += c; }
    }
    return m => map[m];
  }

  // ---------- eingebaute Lieder als Klavierfassung ----------
  const DROP = { pk: 1, bk: 1 };
  function version(song) {
    if (song._kla) return song._kla;
    let ev;
    if (typeof ARRANGE !== 'undefined' && ARRANGE[song.id]) ev = arrangeSong(song).events.filter(e => !DROP[e.i]);
    else {
      // eigene Stücke: Melodie + Begleitung aus den Akkorden (Bass auf dem Schlag, Akkord auf „und“)
      const { notes } = parseSong(song), pu = song.pickup || 0;
      ev = notes.map(n => ({ m: noteToMidi(n.note), b: n.beat, d: n.dur, v: 0.8, leg: 1 }));
      song.chords.split(/\s+/).forEach((bar, b) => {
        const parts = bar.split('_'), len = song.beatsPerBar / parts.length;
        parts.forEach((name, p) => {
          const ch = CHORDS[name]; if (!ch) return;
          const at = pu + b * song.beatsPerBar + p * len, ms = ch.map(noteToMidi);
          for (let k = 0; k < len; k++) {
            ev.push({ m: ms[k % 2 ? 2 : 0] - 12, b: at + k, d: 0.9, v: 0.5, leg: 1 });
            ms.forEach(m => ev.push({ m, b: at + k + 0.5, d: 0.4, v: 0.32, leg: 1 }));
          }
        });
      });
    }
    // gleiche Töne mehrerer Instrumente nur einmal anschlagen, höchstens 8 Töne auf einmal
    const at = {};
    for (const e of ev) {
      let m = e.m; while (m > 100) m -= 12; while (m < 26) m += 12;
      const k = Math.round(e.b * 48), g = at[k] || (at[k] = new Map()), o = g.get(m);
      if (o) { o.v = Math.max(o.v, e.v); o.d = Math.max(o.d, e.d); } else g.set(m, { i: 'flg', m, b: e.b, d: e.d, v: e.v, leg: 1.05 });
    }
    const events = Object.values(at).flatMap(g => { const l = [...g.values()].sort((a, b) => b.v - a.v).slice(0, 8), hi = Math.max(...l.map(x => x.m)); l.forEach(x => { x.v = Math.min(1, x.v * (x.m === hi ? 0.95 : 0.72)); }); return l; });
    events.sort((a, b) => a.b - b.b);
    return (song._kla = { gain: 1.3, events });
  }

  // ---------- Bestwerte (ganz gespielte Stücke) ----------
  const best = () => Store.get('piano_best', {});
  function record(id, pct, tempo) {
    const all = best(), o = all[id] || {};
    all[id] = { pct: Math.max(o.pct || 0, pct), tempo: Math.max(o.tempo || 0, tempo) };
    Store.set('piano_best', all);
  }

  const played = () => { const b = best(); return LIST.filter(x => b[x.id] && b[x.id].pct > 0).length; };

  return { LIST, played, add, load, get: id => byId[id], piece, cutAt, arr, onsets, pick, pitchLanes, version, best, record, clock };
})();
