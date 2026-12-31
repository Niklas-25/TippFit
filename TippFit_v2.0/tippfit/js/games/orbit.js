// =====================================================================
// v22/v23: SPIEL „PLANETEN-TANZ“ (Anfängerspiel für Griff-Übungen)
// ---------------------------------------------------------------------
// Zwei Planeten (rot und blau) sind miteinander verbunden. Einer steht
// als Drehpunkt auf einem Feld, der andere kreist um ihn herum. Kommt der
// kreisende Planet über dem nächsten Feld an, drückst du die Taste, die auf
// dem Feld steht. Dann rastet er ein und wird zum Drehpunkt.
//
// Der Rhythmus entsteht nur aus der Form des Weges:
//   gerade weiter      = 180° = 1 Schlag
//   Kurve „mit“ der Drehung = 90°  = ½ Schlag  (schneller Doppelschlag)
//   Kurve „gegen“ die Drehung = 270° = 1½ Schläge (längere Pause)
//   schräg (45°-Schritte) = ¼, ¾, 1¼ oder 1¾ Schläge
// Winkelgeschwindigkeit: ω = 180° pro Schlag = π · BPM / 60 (rad/s).
//
// Sonderfelder (farbig): ↻ Wirbel (lila), 🐇 schneller (orange),
// 🐢 langsamer (türkis), 🔀 Tausch (gelb), 🌀 Ziel-Portal.
// v23: Wer ein Feld verpasst, wird nicht weitergeschoben: der Planet dreht
// eine Extra-Runde (360° = 2 Schläge) und kommt wieder am Feld vorbei.
// Wer spät drückt, rastet trotzdem ein – das nächste Feld kommt dann
// einfach etwas früher (die Zeiten der Felder bleiben fest).
// Tasten frei wählbar (1. + 2. Taste, dazu optional ein Tausch-Paar).
// Eigene Strecken baut man im Baukasten (js/games/orbit-builder.js).
// Musik: js/games/orbit-music.js
// =====================================================================

const Orbit = (() => {
  const FONT = '"Atkinson Hyperlegible", "Segoe UI", sans-serif';
  const TAU = Math.PI * 2, RAD = Math.PI / 180;
  const mod = (a, m) => ((a % m) + m) % m;
  const $ = id => document.getElementById(id);

  // Musik-Stil je Welt (die Stücke selbst stehen in orbit-music.js)
  const STYLES = { sonne: 'Sonnenaufgang', wellen: 'Meeresrauschen', wirbel: 'Wirbelsturm', tempo: 'Hase gegen Schildkröte', tausch: 'Links-rechts-Funk', sterne: 'Sternenstaub' };

  // ---------- Level ----------
  // w = Buchstabenfolge (j/h, Leerzeichen nur zum Lesen), r = Schläge bis zum nächsten Feld (wiederholt sich),
  // n = Anzahl Felder, every = {swirl|swap: alle k Felder}, at = {Feldnummer: 'fast'|'slow'|'x2'|'half'|'swirl'|'swap'}
  const L = (name, bpm, w, r, n, more = {}) => Object.assign({ name, bpm, w, r, n }, more);
  const WORLDS = [
    { id: 'w1', icon: '🌱', name: 'Erste Schritte', style: 'sonne', levels: [
      L('Hallo, Planeten!', 72, 'jhj', [1], 18),
      L('Umgekehrt', 72, 'hjh', [1], 18),
      L('Hin und zurück', 76, 'jhj hjh', [1], 24),
      L('Kleine Pause', 76, 'jhj hjh', [1, 1, 1.5], 24),
      L('Doppelschritt', 80, 'jhj hjh', [0.5, 1.5, 1], 24),
      L('Erster Wirbel', 80, 'jhj hjh', [1], 30, { every: { swirl: 6 } })
    ] },
    { id: 'w2', icon: '🌊', name: 'Wellen', style: 'wellen', levels: [
      L('Wellenreiten', 84, 'jhj hjh', [0.5, 1, 1.5], 30),
      L('Galopp', 88, 'jhj hjh', [1.5, 0.5, 1], 30),
      L('Echo', 88, 'jhj jhj hjh hjh', [1, 1, 1, 0.5, 1.5, 1], 36),
      L('Brandung', 92, 'jhj hjh', [0.5, 1.5, 0.5, 1.5, 1, 1], 36),
      L('Gezeiten', 96, 'hjh jhj', [1, 0.5, 1.5], 36, { every: { swirl: 9 } }),
      L('Sturmflut', 100, 'jhj hjh', [0.5, 1.5, 1, 1, 0.5, 1.5], 42, { every: { swirl: 12 } })
    ] },
    { id: 'w3', icon: '🌀', name: 'Wirbelwind', style: 'wirbel', levels: [
      L('Drehwurm', 90, 'jhj hjh', [1], 36, { every: { swirl: 3 } }),
      L('Karussell', 94, 'jhj hjh', [0.5, 1, 1.5], 36, { every: { swirl: 6 } }),
      L('Spirale', 98, 'hjh jhj', [0.5, 0.5, 1], 42, { every: { swirl: 4 } }),
      L('Tornado', 104, 'jhj hjh', [1, 0.5, 0.5], 45, { every: { swirl: 5 } }),
      L('Wirbelsturm', 110, 'jhj hjh jhj', [0.5, 0.5, 1, 1, 1, 0.5, 0.5, 1.5, 1], 54, { every: { swirl: 7 } })
    ] },
    { id: 'w4', icon: '🐇', name: 'Hase und Schildkröte', style: 'tempo', levels: [
      L('Schneller!', 80, 'jhj hjh', [1], 36, { at: { 12: 'fast' } }),
      L('Langsamer', 110, 'hjh jhj', [1], 36, { at: { 15: 'slow' } }),
      L('Wettlauf', 84, 'jhj hjh', [1, 0.5, 1.5], 42, { at: { 9: 'fast', 21: 'slow', 30: 'fast' } }),
      L('Turbo', 76, 'jhj hjh', [1], 36, { at: { 12: 'x2', 24: 'half' } }),
      L('Achterbahn', 96, 'jhj hjh', [0.5, 1, 1.5], 48, { at: { 9: 'fast', 18: 'slow', 27: 'fast', 36: 'slow' } }),
      L('Tempo-Finale', 100, 'hjh jhj', [0.5, 1.5, 1], 54, { every: { swirl: 6 }, at: { 12: 'fast', 30: 'slow', 42: 'fast' } })
    ] },
    { id: 'w5', icon: '🔀', name: 'Seitenwechsel', style: 'tausch', levels: [
      L('Links und rechts', 80, 'jhj hjh', [1], 36, { at: { 12: 'swap', 24: 'swap' } }),
      L('Spiegelbild', 86, 'jhj hjh', [1, 1, 1.5], 36, { every: { swap: 9 } }),
      L('Ping-Pong', 90, 'jhj hjh', [0.5, 1.5, 1], 42, { every: { swap: 6 } }),
      L('Vier Finger', 94, 'jhj hjh', [0.5, 1, 1.5], 48, { every: { swap: 6, swirl: 9 } }),
      L('Wechsel-Finale', 100, 'hjh jhj', [0.5, 0.5, 1, 1, 0.5, 1.5], 54, { every: { swap: 12 }, at: { 24: 'fast' } })
    ] },
    { id: 'w6', icon: '✨', name: 'Sternen-Profi', style: 'sterne', levels: [
      L('Schräg!', 90, 'jhj hjh', [0.75, 1.25, 1], 36),
      L('Synkopen', 94, 'jhj hjh', [0.75, 0.25, 1], 36),
      L('Sternschnuppe', 100, 'hjh jhj', [1.25, 0.75, 1, 0.5, 0.5, 1], 42, { every: { swirl: 6 } }),
      L('Komet', 108, 'jhj hjh', [0.75, 1.25, 0.5, 1, 0.5, 1.5], 48, { at: { 18: 'fast' } }),
      L('Polarstern', 112, 'jhj hjh', [0.5, 0.25, 1.25, 1, 0.75, 1.25], 56, { every: { swirl: 8 } }),
      L('Supernova', 120, 'jhj hjh', [0.75, 1.25, 0.5, 1.5, 0.25, 1.75], 64, { every: { swap: 12, swirl: 9 } }),
      L('Großes Finale', 126, 'jhj hjh jhj', [1, 0.5, 0.5, 1.5, 0.75, 0.25, 1, 0.5, 0.5, 1], 80, { at: { 20: 'swap', 30: 'fast', 40: 'swap', 50: 'slow', 60: 'swap' } })
    ] }
  ];
  const LEVELS = [];
  // Länge: in den ersten Leveln kurz, später länger (etwa 20–50 Sekunden pro Level)
  WORLDS.forEach((w, wi) => w.levels.forEach((l, i) => LEVELS.push(Object.assign(l, { world: w, no: LEVELS.length + 1, inWorld: i + 1, n: wi === 0 && i < 2 ? l.n : Math.round(l.n * (wi === 0 ? 1.25 : 1.6)) }))));

  // Sonderfelder: Symbol, Farbe, Erklärung
  const MODS = {
    swirl: { icon: '↻', col: '#a855f7', tip: 'Wirbel: Drehrichtung wechselt', short: 'Wirbel' },
    // v24: Standard-Tempo ×1,25 (ruhiger); ×1,5 gibt es als freischaltbares „Turbo-Tempo“ (f2)
    fast: { icon: '🐇', f: 1.25, f2: 1.5, col: '#ff6b1a', tip: 'schneller', short: 'schneller' },
    x2: { icon: '🐇', f: 1.5, f2: 2, col: '#ff6b1a', tip: 'viel schneller', short: 'schneller' },
    slow: { icon: '🐢', f: 1 / 1.25, f2: 1 / 1.5, col: '#14b8a6', tip: 'langsamer', short: 'langsamer' },
    half: { icon: '🐢', f: 1 / 1.5, f2: 0.5, col: '#14b8a6', tip: 'viel langsamer', short: 'langsamer' },
    swap: { icon: '🔀', col: '#f5c518', tip: 'Tausch: andere Tasten', short: 'Tausch' }
  };

  // ---------- Tasten ----------
  // Level sind mit „j“ (= 1. Taste) und „h“ (= 2. Taste) geschrieben. Auf 🔀-Feldern geht es
  // zum zweiten Paar (3. + 4. Taste; bei 3 Tasten: 3. + 1.) – mit nur 2 Tasten werden sie vertauscht.
  // v24: Auswahl über die gemeinsame Bildschirm-Tastatur der Spiel-Einstellungen (cfg.keys),
  // die Reihenfolge des Anklickens steht in cfg.korder.
  const HOME = 'asdfghjklöä';
  // Griff-Partner: von welchem Grundreihen-Finger aus wird die Taste getippt?
  const PARTNER = { q: 'a', w: 's', e: 'd', r: 'f', t: 'f', z: 'j', u: 'j', i: 'k', o: 'l', p: 'ö', 'ü': 'ö', y: 'a', x: 's', c: 'd', v: 'f', b: 'f', n: 'j', m: 'j',
    ',': 'k', '.': 'l', '-': 'ö', '1': 'a', '2': 's', '3': 'd', '4': 'f', '5': 'f', '6': 'j', '7': 'j', '8': 'k', '9': 'l', '0': 'ö', 'ß': 'ö' };
  const ALL_KEYS = 'qwertzuiopüasdfghjklöäyxcvbnm,.-ß1234567890';
  // Tasten in Klick-Reihenfolge (höchstens 4)
  function keyList(cfg) {
    const ok = k => typeof k === 'string' && k.length === 1 && ALL_KEYS.includes(k);
    let keys = cfg && typeof cfg.keys === 'string' ? [...cfg.keys].filter(ok) : [];
    if (!keys.length && cfg && ok(cfg.k1) && ok(cfg.k2)) keys = [cfg.k1, cfg.k2, cfg.k3, cfg.k4].filter(ok);   // Einstellungen aus Version 23
    const ord = [];
    for (const c of String(cfg && cfg.korder || '')) if (keys.includes(c) && !ord.includes(c)) ord.push(c);
    for (const c of keys) if (!ord.includes(c)) ord.push(c);
    return ord.length >= 2 ? ord.slice(0, 4) : ['j', 'h'];
  }
  function keySet(cfg) {
    const o = keyList(cfg);
    return [[o[0], o[1]], o.length >= 4 ? [o[2], o[3]] : o.length === 3 ? [o[2], o[0]] : [o[1], o[0]]];
  }
  const keyLabel = st => { const o = keyList(st); return o.join(' ') + (o.length > 2 ? ` (🔀 Tausch: ${keySet(st)[1].join(' ')})` : ' (🔀 Tausch: vertauscht)'); };

  // v24: Farbe je Taste = Fingerfarbe der Bildschirm-Tastatur. Kommt derselbe Finger zweimal vor
  // (z. B. r und f), bekommt die zweite Taste eine deutlich dunklere Farbe.
  function shade(hex, f) {
    const m = /^#?([\da-f]{6})$/i.exec(String(hex).trim()); if (!m) return hex;
    const n = parseInt(m[1], 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f));
    return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
  }
  function lum(hex) { const m = /^#?([\da-f]{6})$/i.exec(String(hex).trim()); if (!m) return 0.6; const n = parseInt(m[1], 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; }
  function rgb(hex) { const m = /^#?([\da-f]{6})$/i.exec(String(hex).trim()); if (!m) return [128, 128, 128]; const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function keyColors(cfg) {
    const out = {}, taken = [];
    const cols = typeof FINGER_COLORS !== 'undefined' ? FINGER_COLORS : {};
    const near = (a, b) => { const A = rgb(a), B = rgb(b); return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]) < 70; };
    keyList(cfg).forEach((k, i) => {
      const f = typeof fingerOf === 'function' ? fingerOf(k) : null;
      const base = (f && cols[f]) || ['#f07a6a', '#6aa3f0', '#7ccf6b', '#f5d04a'][i];
      // gleicher Finger (oder gleiche Farbe wie eine schon gewählte Taste) → deutlich dunkler bzw. heller
      let col = base, second = false;
      for (const v of [0, -0.45, 0.5, -0.68]) { col = v ? shade(base, v) : base; if (!taken.some(c => near(c, col))) break; second = true; }
      if (col !== base) second = true;
      taken.push(col);
      out[k] = { col, text: Readable.ratio(Readable.parse(col), [20, 24, 34]) >= Readable.ratio(Readable.parse(col), [255, 255, 255]) ? '#141822' : '#ffffff', second, ord: i + 1 };
    });
    return out;
  }

  // ---------- Strecke berechnen ----------
  // Ergebnis: tiles[i] = {x, y, inDir, dir (zum nächsten Feld), key, mod, B (Schlag), T (Sekunde), d (Sekunden pro Schlag), sign}
  function build(level, cfg) {
    const pairs = keySet(cfg);
    const letters = level.w.replace(/\s+/g, '');
    const tiles = [];
    let x = 0, y = 0, dirIn = 0, sign = 1, d = 60 / level.bpm, B = 0, T = 0, side = 0;
    const custom = Array.isArray(level.path);
    const n = custom ? level.path.length + 1 : level.n + 1;
    // v23: eigene Winkel-Strecken beginnen in Richtung des ersten Schritts (1 Schlag),
    // damit der erste Treffer stimmt – egal in welche Richtung es losgeht
    if (custom) dirIn = mod(level.path[0], 360);
    for (let i = 0; i < n; i++) {
      // Sonderfeld auf diesem Feld?
      let m = null;
      if (custom) m = level.mods && level.mods[i] || null;
      else if (i > 0 && i < n - 1) {
        if (level.at && level.at[i]) m = level.at[i];
        else if (level.every) for (const k in level.every) if (i % level.every[k] === 0) { m = k; break; }
      }
      if (m && !MODS[m]) m = null;
      if (m === 'swirl') sign = -sign;
      if (m && MODS[m].f) d = d / (cfg && cfg.tempo === 'turbo' && turboOpen() ? MODS[m].f2 : MODS[m].f);
      if (m === 'swap') side = 1 - side;
      if (level.ds) d = level.ds[Math.min(i, level.ds.length - 1)];   // v2.4: eigene Lieder – Tempo je Feld aus der Aufnahme
      const t = { x, y, mod: m, B, T, d, sign, inDir: dirIn, key: '' };
      if (i > 0) {
        const ch = letters[(i - 1) % letters.length];
        t.key = ch === 'j' ? pairs[side][0] : pairs[side][1];
      }
      tiles.push(t);
      if (i === n - 1) { t.dir = dirIn; t.end = true; break; }
      // Richtung zum nächsten Feld
      const start = dirIn + 180;
      let dir, beats;
      if (custom) {
        dir = mod(level.path[i], 360);
        let tau = mod(sign * (dir - start), 360); if (tau === 0) tau = 360;
        beats = tau / 180;
      } else {
        beats = level.r[i % level.r.length];
        dir = mod(start + sign * beats * 180, 360);
        // Würde der Weg bald über alte Felder laufen? Dann hier einen Wirbel setzen und anders herum abbiegen
        // (ein paar Felder vorausgedacht, damit die Strecke übersichtlich bleibt).
        if (!level.noFlip && beats !== 1 && (!m || (level.ds && MODS[m].f)) && i > 0 && !(level.ds && i - (level.lastFlip || -9) < 2)) {
          // eigene Lieder (sehr lange Strecken): nur die letzten Felder zählen, die sieht man noch
          const pts = (level.ds ? tiles.slice(-40) : tiles).map(q => [q.x, q.y]);
          const cost = sg => {
            let cx = x, cy = y, din = dirIn, c = 0;
            const ps = pts.slice();
            for (let k = 0; k < 14 && i + k < n - 1; k++) {
              const bt = level.r[(i + k) % level.r.length];
              const dd = mod(din + 180 + sg * bt * 180, 360);
              cx += Math.cos(dd * RAD); cy += Math.sin(dd * RAD);
              if (ps.some(([px, py]) => Math.hypot(px - cx, py - cy) < 0.55)) c += k === 0 ? 4 : k < 4 ? 2 : 1;
              ps.push([cx, cy]); din = dd;
            }
            return c;
          };
          const keep = cost(sign), flip = cost(-sign);
          if (flip + 1 < keep) { sign = -sign; t.sign = sign; t.mod = 'swirl'; dir = mod(start + sign * beats * 180, 360); if (level.ds) level.lastFlip = i; }
        }
      }
      t.dir = dir;
      x += Math.cos(dir * RAD); y += Math.sin(dir * RAD);
      B += beats; T += beats * d;
      dirIn = dir;
    }
    // Feldgröße: bei sehr engen (schrägen) Schritten kleiner, damit sich Felder nicht überdecken
    tiles.forEach((t, i) => {
      let near = 1;
      for (const k of [i - 1, i + 1, i - 2, i + 2]) if (tiles[k]) near = Math.min(near, Math.hypot(tiles[k].x - t.x, tiles[k].y - t.y));
      t.size = Math.max(0.5, Math.min(0.86, near * 0.9));
    });
    return tiles;
  }

  // Zeit eines Musik-Schlags (Schläge zählen ab Feld 0, Tempo ändert sich an Feldern)
  function timeAtBeat(tiles, b) {
    let j = 0;
    for (let k = tiles.length - 1; k >= 0; k--) if (tiles[k].B <= b) { j = k; break; }
    const t = tiles[j];
    return t.T + (b - t.B) * t.d;
  }

  // ---------- Eigene Strecken (Baukasten) ----------
  // Format: {id, name, bpm, style, w, steps: [[Schläge, Sonderfeld], …]}
  // Schläge = Abstand bis zum nächsten Feld (¼ bis 1¾), Sonderfeld gilt für das erreichte Feld.
  const MAX_STEPS = 400;
  const BEATS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75];
  const PATTERNS = { 'jhj hjh': 'reiner + umgekehrter Griff (1-2-1 2-1-2)', 'jhj': 'reiner Griff (1-2-1)', 'hjh': 'umgekehrter Griff (2-1-2)', 'jh': 'abwechselnd (1-2)', 'jjhh': 'doppelt (1-1-2-2)', 'jjh hhj': 'Galopp (1-1-2 2-2-1)' };
  function cleanTrack(o) {
    if (!o || typeof o !== 'object') throw new Error('Das ist keine Strecke.');
    let steps;
    if (Array.isArray(o.steps)) {
      steps = o.steps.slice(0, MAX_STEPS).map((st, i) => {
        const b = +(Array.isArray(st) ? st[0] : st && st.b), m = Array.isArray(st) ? st[1] : st && st.m;
        if (!BEATS.includes(b)) throw new Error(`Kasten ${i + 1}: Abstand ${b} gibt es nicht.`);
        return [b, MODS[m] ? m : ''];
      });
    } else if (Array.isArray(o.path) || Array.isArray(o.raw)) {
      steps = fromPath(parseCustom(JSON.stringify({ bpm: o.bpm, path: o.path || o.raw })));   // alte Winkel-Strecken (Version 22)
    } else throw new Error('Es fehlen die Kästen („steps“).');
    if (steps.length < 4) throw new Error('Eine Strecke braucht mindestens 4 Kästen.');
    const bpm = Math.max(50, Math.min(180, Math.round(+o.bpm || 90)));
    return { id: typeof o.id === 'string' && /^[\w-]{1,24}$/.test(o.id) ? o.id : 't' + Date.now().toString(36) + Math.floor(Math.random() * 1e4),
      name: String(o.name || 'Eigene Strecke').replace(/[<>]/g, '').slice(0, 40) || 'Eigene Strecke', bpm,
      style: STYLES[o.style] ? o.style : 'sonne', w: PATTERNS[o.w] ? o.w : 'jhj hjh', steps };
  }
  function fromPath(lv) {
    const t = build(lv, {});
    return t.slice(1).map((q, i) => [Math.round((q.B - t[i].B) * 4) / 4, q.mod || '']).filter(x => BEATS.includes(x[0]));
  }
  function trackLevel(tr) {
    const at = {};
    tr.steps.forEach((st, i) => { if (st[1]) at[i + 1] = st[1]; });
    return { name: tr.name, bpm: tr.bpm, w: tr.w, r: tr.steps.map(st => st[0]), n: tr.steps.length, at, own: tr.id,
      world: { id: 'own', icon: '✏️', name: 'Eigene Strecke', style: tr.style }, no: 0 };
  }
  // Gespeichert wird platzsparend: je Kasten eine Ziffer (Viertel-Schläge) und ein Buchstabe fürs Sonderfeld.
  // So passen auch 1.024 lange Strecken in den Browser-Speicher.
  const MOD_CH = { swirl: 'w', fast: 'f', slow: 's', swap: 't' }, CH_MOD = { w: 'swirl', f: 'fast', s: 'slow', t: 'swap' };
  const pack = t => ({ id: t.id, name: t.name, bpm: t.bpm, style: t.style, w: t.w, p: t.steps.map(st => Math.round(st[0] * 4) + (MOD_CH[st[1]] || '')).join('') });
  function unpack(t) {
    if (!t || typeof t !== 'object') return null;
    if (Array.isArray(t.steps)) return t;
    if (typeof t.p !== 'string') return null;
    return { id: t.id, name: t.name, bpm: t.bpm, style: t.style, w: t.w, steps: (t.p.match(/[1-7][wfst]?/g) || []).map(x => [+x[0] / 4, CH_MOD[x[1]] || '']) };
  }
  const storeTracks = list => Store.set('orbit_tracks', list.slice(0, MAX_TRACKS).map(pack));
  function tracks() {
    let list = Store.get('orbit_tracks', null);
    if (Array.isArray(list)) return list.map(unpack).filter(Boolean);
    {
      list = [];
      const old = Store.get('orbit_custom', null);   // v22: eine Winkel-Strecke → in die Liste übernehmen
      if (old && Array.isArray(old.raw)) try { list.push(cleanTrack({ name: old.name, bpm: old.bpm, style: old.style, path: old.raw })); } catch (e) {}
      storeTracks(list);
    }
    return list;
  }
  function saveTrack(tr) {
    const list = tracks().filter(x => x.id !== tr.id);
    if (list.length >= MAX_TRACKS) return false;   // voll: Der Baukasten fragt, welche Strecke weg soll
    list.unshift(tr);
    storeTracks(list);
    return true;
  }
  function deleteTrack(id) { storeTracks(tracks().filter(x => x.id !== id)); }

  // Alte Winkel-Liste (Version 22) lesen: {"bpm":90,"path":[0,0,90,90,0,45,0]}
  function parseCustom(text) {
    text = String(text || '').trim();
    let o;
    try { o = JSON.parse(text); } catch (e) { o = { path: text.split(/[\s,;]+/).filter(Boolean) }; }
    if (Array.isArray(o)) o = { path: o };
    if (!o || !Array.isArray(o.path)) throw new Error('Es fehlt die Liste „path“ mit Winkeln.');
    const path = [], mods = {};
    o.path.slice(0, 400).forEach((v, i) => {
      const s = String(v).trim(), num = parseFloat(s);
      if (!isFinite(num)) throw new Error(`Feld ${i + 1}: „${s}“ ist kein Winkel.`);
      if (mod(num, 45) !== 0 && mod(num, 30) !== 0) throw new Error(`Feld ${i + 1}: Winkel ${num}° – erlaubt sind Vielfache von 45° oder 30°.`);
      path.push(mod(num, 360));
      const tag = s.replace(/^-?[\d.]+/, '');
      const m = tag.includes('s') ? 'swirl' : tag.includes('+') ? 'fast' : tag.includes('-') ? 'slow' : tag.includes('!') ? 'swap' : null;
      if (m) mods[i + 1] = m;
    });
    if (path.length < 4) throw new Error('Mindestens 4 Winkel, bitte.');
    for (let i = 1; i < path.length; i++) if (mod(path[i] - path[i - 1], 360) === 180) throw new Error(`Feld ${i + 1}: Der Weg darf nicht direkt zurückführen (${path[i - 1]}° → ${path[i]}°).`);
    const bpm = Math.max(40, Math.min(200, Math.round(+o.bpm || 90)));
    const w = String(o.keys || o.w || 'jhj hjh').toLowerCase().replace(/[^jh ]/g, '') || 'jhj';
    return { name: String(o.name || 'Eigene Strecke').slice(0, 40), bpm, w, path, mods, r: [1], n: path.length, world: { id: 'own', icon: '✏️', name: 'Eigene Strecke', style: STYLES[o.style] ? o.style : 'sonne' }, no: 0 };
  }

  // ---------- v2.4: eigene Lieder als Level ----------
  // Felder liegen nur auf hörbaren Bass-Tönen (auf dem Schlag, bei „normal“/„Profi“ auch auf der halben Zählzeit),
  // keine Zwischentöne. Wo lange kein Bass kommt, helfen hörbare Töne genau auf dem Schlag aus.
  // Die Zeit jedes Felds stammt aus der Aufnahme. Daraus ergibt sich das Tempo des Planeten je Feld:
  // Ein Schritt ist ½, 1 oder 1½ „Planeten-Schläge“ (90°, 180°, 270°); welcher, wählt eine kleine Optimierung so,
  // dass der Planet möglichst gleichmäßig läuft. Wird das Lied schneller oder langsamer, wird es der Planet auch (🐇/🐢).
  const songProg = () => Store.get('orbit_songprog', {});
  const songRate = m => (typeof SongLib !== 'undefined' && SongLib.rate(m, 'orbit')) || null;
  function songChoices() {
    if (typeof SongLib === 'undefined') return [];
    const st = m => (songRate(m) || {}).orbit || 9;
    return SongLib.playable('orbit').slice().sort((a, b) => st(a) - st(b) || String(a.title).localeCompare(String(b.title), 'de'));
  }
  // v2.5: Tempo-Stufen für eigene Lieder. Die nächste Stufe wird frei, wenn die höchste freie mit mindestens ⭐⭐ geschafft ist.
  const SPEEDS = [100, 110, 120, 130, 140, 150, 165, 180, 200];
  const maxSpeed = id => { const p = songProg()[id]; return p && SPEEDS.includes(p.max) ? p.max : 100; };
  const speedOf = c => { const v = +c.speed; return SPEEDS.includes(v) ? v : 100; };
  // v2.5: opts.render = Version der Takt-Erkennung (Pulsar/Nova 4.1 wie bisher; Nova 4.2/4.3 mit Phasen und mehr Kurven),
  //       opts.rate = Tempo (1 = 100 %, bis 2 = 200 %; das Lied läuft entsprechend schneller)
  function songLevel(meta, an, duration, c, opts = {}) {
    const Bt = an.beats || [];
    if (Bt.length < 8) throw new Error('Im Lied wurde kein Takt gefunden.');
    if (String(opts.render).startsWith('quasar')) return songLevelQ(meta, an, duration, c, opts);
    const R = opts.render || 'nova41', nova = R === 'nova42' || R === 'nova43', rate = Math.max(0.5, Math.min(2, opts.rate || 1));
    const T = i => i < 0 ? Bt[0].t + i * an.beatLen : i < Bt.length ? Bt[i].t : Bt[Bt.length - 1].t + (i - Bt.length + 1) * an.beatLen;
    const tAt = p => { const i = Math.floor(p), f = p - i; return T(i) + (T(i + 1) - T(i)) * f; };
    const tG = p => tAt(p) / rate;   // Spielzeit (bei mehr Tempo kürzer)
    // Nova 4.2/4.3: Abschnitte nach Lautstärke – 'dense' (voll: schnelle Folgen), 'mid', 'calm' (ruhig: langsamer Planet, Kurven)
    let secOf = () => 'mid';
    if (nova) {
      const E = Bt.map((b, i) => { let sum = 0, k = 0; for (let j = i - 4; j <= i + 4; j++) if (Bt[j]) { sum += Bt[j].e || 0; k++; } return sum / k; });
      const srt = E.slice().sort((a, b) => a - b), q = x => srt[Math.floor((srt.length - 1) * x)];
      const lo = q(0.3), hi = q(0.7);
      if (hi - lo > 0.06) {
        let cls = E.map(e => e >= hi ? 2 : e <= lo ? 0 : 1);
        cls = cls.map((v, i) => { const w = cls.slice(Math.max(0, i - 4), i + 5).sort((a, b) => a - b); return w[w.length >> 1]; });
        secOf = p => ['calm', 'mid', 'dense'][cls[Math.max(0, Math.min(cls.length - 1, Math.floor(p)))]];
      }
    }
    const beatAt = t => { let lo = 0, hi = Bt.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (Bt[m].t <= t) lo = m; else hi = m - 1; } return lo; };
    const halves = c.diff !== 'easy', end = duration - 0.4;
    // „locker“ bei schnellen Liedern (Schlag unter 0,42 s): nur jeder 2. Schlag (der mit dem kräftigeren Bass)
    // (mit mehr Tempo zählt die gespielte Schlagdauer; bei sehr schnellem Spiel auch auf „normal“)
    const bl = an.beatLen / rate, unit = (!halves && bl < 0.42) || bl < 0.27 ? 2 : 1;
    let par = 0;
    if (unit === 2) { let ev = 0, od = 0; for (const k of an.kicks || []) { const i = beatAt(k.t); if (Math.abs(k.t - T(i)) < 0.05) { if (i % 2) od += k.s; else ev += k.s; } } par = od > ev ? 1 : 0; }
    const okPos = p => unit === 1 || (p % 1 === 0 && p % 2 === par);
    const pos = new Map();   // Position im Raster (Schlag-Index, auch x,5) → Stärke
    const put = (p, w) => { if (okPos(p) && tAt(p) >= 1 && tAt(p) <= end) pos.set(p, Math.max(pos.get(p) || 0, w)); };
    // 1. Bass
    for (const k of an.kicks || []) {
      if (k.e < 0.02 || k.s < 0.3) continue;
      const i = beatAt(k.t), L = T(i + 1) - T(i), f = (k.t - T(i)) / L, tol = Math.min(0.05, L * 0.15);
      const sec = secOf(i);
      const halfOk = nova ? (sec === 'dense' ? (c.diff === 'easy' ? k.s >= 0.6 : k.s >= 0.35) : sec === 'mid' && halves && k.s >= 0.45) : halves && k.s >= 0.45;
      for (const q of halfOk ? [0, 0.5, 1] : [0, 1]) if (Math.abs(f - q) * L < tol) { put(i + q, 1 + k.s); break; }
    }
    // Nova 4.2/4.3: in vollen Abschnitten auch kräftige Schläge (Snare, Klatschen) auf der halben Zählzeit
    if (nova && c.diff !== 'easy') for (const h of an.hits || []) {
      if ((h.e || 0) < 0.03 || h.s < (R === 'nova43' ? 0.5 : 0.65)) continue;
      const i = beatAt(h.t), L = T(i + 1) - T(i), f = (h.t - T(i)) / L;
      if (secOf(i) === 'dense' && Math.abs(f - 0.5) * L < Math.min(0.04, L * 0.12)) put(i + 0.5, 0.8 + h.s * 0.5);
    }
    // 2. Lücken ab 2 Schlägen (bzw. 4 bei jedem 2. Schlag): hörbare Töne genau auf dem Schlag (keine Zwischentöne)
    {
      const ps = [...pos.keys()].sort((a, b) => a - b);
      const first = Bt.findIndex(b => b.t >= 1 && b.e >= 0.02);
      const edges = [first >= 0 ? first - unit : 0].concat(ps, [Bt.length]);
      for (let j = 1; j < edges.length; j++) {
        let last = edges[j - 1];
        if (edges[j] - last < 2 * unit) continue;
        for (let b = Math.floor(last) + 1; b < edges[j]; b++) {
          const x = Bt[b];
          if (x && okPos(b) && x.e >= 0.02 && x.s >= 0.25 && b - last >= unit && edges[j] - b >= unit) { put(b, 0.5 + x.s); last = b; }
        }
      }
    }
    let P = [...pos.keys()].sort((a, b) => a - b);
    // zu dicht (schnelle Lieder): halbe Zählzeiten unter 0,24 s Abstand weglassen
    P = P.filter((p, i) => !(p % 1) || ((i === 0 || tG(p) - tG(P[i - 1]) >= 0.24) && (i === P.length - 1 || tG(P[i + 1]) - tG(p) >= 0.24)));
    // halbe Zählzeiten: „normal“ höchstens eine je 2 Schläge, „Profi“ höchstens zwei Halbe hintereinander
    // (sonst läuft der Weg im Kreis über alte Felder)
    { const out = []; let lastHalf = -9, run = 0;
      for (const p of P) {
        if (p % 1) {
          const prev = out[out.length - 1], g = prev === undefined ? 1 : p - prev;
          if (nova) {
            // volle Abschnitte: schnelle Folgen erlaubt (bis 3 Halbe hintereinander, Profi 5), sonst sparsam, ruhig: keine
            const sec = secOf(p), mr = sec === 'dense' ? (c.diff === 'hard' ? 5 : c.diff === 'easy' ? 1 : 3) : sec === 'mid' ? (c.diff === 'hard' ? 2 : 1) : 0;
            if (!mr || (g === 0.5 && run >= mr) || (mr === 1 && p - lastHalf < 2)) continue;
          } else if (c.diff === 'hard' ? (g === 0.5 && run >= 1) : p - lastHalf < 2) continue;
          lastHalf = p;
        }
        const prev = out[out.length - 1];
        run = prev !== undefined && p - prev === 0.5 ? run + 1 : 0;
        out.push(p);
      }
      P = out; }
    if (P.length < 6) throw new Error('Im Lied wurden zu wenige Bass-Töne gefunden.');
    // Feld 0 (Start) einen Schlag vor dem ersten Ton
    const p0 = P[0] - 1, times = [tG(p0)].concat(P.map(tG)), gaps = [P[0] - p0].concat(P.slice(1).map((p, i) => p - P[i]));
    // 3. Schritt-Längen wählen (½, 1, 1½), Tempo des Planeten d = Sekunden / Schritt möglichst gleichmäßig
    // Nova 4.3: dazu schräge Schritte (¾, 1¼) – in mittleren Abschnitten schlängelt sich der Weg
    const A = R === 'nova43' ? [0.5, 0.75, 1, 1.25, 1.5] : [0.5, 1, 1.5], n = gaps.length, lg = Math.log;
    const cost = [], from = [];
    for (let i = 0; i < n; i++) {
      const G = times[i + 1] - times[i], L = G / gaps[i] * unit;   // Sekunden pro Planeten-Grundschlag hier
      cost.push([]); from.push([]);
      A.forEach((a, ai) => {
        const d = G / a;
        // bevorzugt: Planeten-Schlag = Musik-Schlag (oder 2 Schläge); zu schnell/zu langsam ist teuer
        let own;
        if (nova) {
          // Ziel-Tempo des Planeten je Abschnitt: voll = Musik-Schlag, ruhig = halb so schnell (Kurven), 4.3 mittel = ¾ (schräg)
          const sec = secOf(i ? P[i - 1] : p0), tgt = sec === 'calm' ? 2 : R === 'nova43' && sec === 'mid' ? 4 / 3 : 1;
          own = Math.abs(lg(d / (tgt * L))) * 0.9 + (d < 0.24 ? 3 : 0) + (d > 1.5 ? 2 : 0);
        } else own = Math.min(Math.abs(lg(d / L)), Math.abs(lg(d / (2 * L))) + 0.3) * 0.8 + (d < 0.24 ? 3 : 0) + (d > 1.5 ? 2 : 0) + (a !== 1 ? 0.25 : 0);
        if (!i) { cost[i][ai] = own; from[i][ai] = -1; return; }
        let best = Infinity, bj = 0;
        A.forEach((b, bi) => {
          const dp = (times[i] - times[i - 1]) / b, ch = Math.abs(lg(d / dp));
          // kleine Schwankungen (Töne liegen nie ganz exakt) kosten wenig, echte Tempo-Sprünge viel
          const c2 = cost[i - 1][bi] + own + (ch < 0.15 ? ch * 2 : 1 + ch * 4);
          if (c2 < best) { best = c2; bj = bi; }
        });
        cost[i][ai] = best; from[i][ai] = bj;
      });
    }
    const pick = new Array(n);
    { let ai = cost[n - 1].indexOf(Math.min(...cost[n - 1])); for (let i = n - 1; i >= 0; i--) { pick[i] = A[ai]; ai = from[i][ai]; } }
    const r = pick, ds = r.map((a, i) => (times[i + 1] - times[i]) / a);
    ds.push(ds[ds.length - 1]);
    // 4. Sonderfelder: 🐇/🐢 bei Tempo-Wechsel des Planeten, ↻/🔀 alle 32 Schläge (neuer Abschnitt)
    const at = {}, many = keyList(c).length > 2;
    let lastPhrase = Math.floor(P[0] / (nova ? 16 : 32)), flip = 0;
    // Tempo des Planeten geglättet (Median über ±3 Felder) – nur echte Wechsel bekommen 🐇/🐢
    const sm = ds.map((v, i) => { const w = ds.slice(Math.max(0, i - 3), i + 4).sort((a, b) => a - b); return w[w.length >> 1]; });
    let ref = sm[0];
    for (let i = 1; i < n; i++) {
      const ch = sm[i] / ref;
      if (ch < 1 / 1.12) { at[i] = 'fast'; ref = sm[i]; }
      else if (ch > 1.12) { at[i] = 'slow'; ref = sm[i]; }
      else {
        const ph = Math.floor(P[i - 1] / (nova ? 16 : 32));   // Nova 4.2/4.3: öfter neue Richtung
        if (ph !== lastPhrase && i > 4 && i < n - 2) { lastPhrase = ph; at[i] = many && flip++ % 2 ? 'swap' : 'swirl'; }
      }
    }
    const bpm = Math.round(60 / an.beatLen);
    return { name: meta.title || 'Eigenes Lied', bpm: Math.round(bpm * rate), w: 'jhj hjh', r, n, ds, at, offset: times[0], songId: meta.id, meta, badge: '🎧', rate, render: R,
      world: { id: 'song', icon: '🎧', name: 'Eigenes Lied', style: 'sonne' }, no: 0 };
  }

  // ---------- v2.6: 🌀 Quasar – Strecke für eigene Lieder ----------
  // Wünsche: Felder auf den Schlägen (BPM), in schnellen Phasen auch halbe/viertel Schläge; wenige Wirbel (↻),
  // dafür viele Ecken – in ruhigen Stellen wenige, in schnellen viele; das Tempo des Planeten ändert sich fließend,
  // 🐇/🐢 nur bei echten Sprüngen; der Weg läuft NIE über ein früheres Feld (kein Feld doppelt).
  // Umsetzung: (1) Felder wählen, (2) Strecke mit einer Strahlsuche (beam search) planen: Jeder Schritt ist ein
  // halber, ¾-, ganzer, 1¼- oder 1½-facher Umlauf (= Ecke rechts, leichte Biegung, gerade, …). Bewertet werden
  // gleichmäßiges Planeten-Tempo, Ecken je nach Abschnitt, Abstand zu alten Feldern; Überlappung ist verboten.
  // v2.7 – Quasar 5.3: Die Strecke folgt dem Lied.
  // • Felder nur auf echten Tönen (dieselbe Auswahl wie die Takt-Tasten-Steine) – der Rhythmus der Felder ist der des Liedes.
  // • Schnelle Stellen bleiben schnell (auch auf „normal“): Zickzack links-rechts mit Wirbeln statt Vierecken im Kreis,
  //   Treppen und Haken; ruhige Stellen dürfen geradeaus laufen (Aufbau vor einem Drop auch mal 4 Felder).
  // • Steigt die Melodie, biegt der Weg eher links ab, fällt sie, eher rechts.
  // • Bei kräftigen Drops wackelt der Bildschirm kurz (abschaltbar, aus bei „Animationen aus“).
  function songLevelQ(meta, an, duration, c, opts = {}) {
    if (!an.onsets || !an.onsets.length) return songLevelQ51(meta, an, duration, c, opts);
    const Bt = an.beats, nB = Bt.length, rate = Math.max(0.5, Math.min(2, opts.rate || 1)), R = opts.render;
    const diff = c.diff || 'normal', end = duration - 0.4, L0 = an.beatLen;
    const beatAt = t => { let lo = 0, hi = nB - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (Bt[m].t <= t) lo = m; else hi = m - 1; } return lo; };
    const lenAt = t => { const i = beatAt(t); return (Bt[i + 1] ? Bt[i + 1].t - Bt[i].t : L0) / rate; };   // Spielsekunden je Schlag
    const Ev = an.env && an.env.e || [], loudAt = t => { const i = Math.round(t * 10); let m = 0, k = 0; for (let j = i - 10; j <= i + 10; j++) if (Ev[j] !== undefined) { m += Ev[j]; k++; } return k ? m / k : 0.6; };
    // 1. Felder: echte Anschläge
    const lvl = diff === 'easy' ? 1 : diff === 'hard' ? 7 : 4, minGap = diff === 'easy' ? 0.3 : diff === 'hard' ? 0.11 : 0.15;
    const raw = SongLib.events(an, lvl, duration, { tempo: rate, render: R === 'quasar54' ? R : 'quasar53' }).filter(o => o.t >= 1 && o.t <= end);
    const ev = [];
    for (const o of raw) {
      const last = ev[ev.length - 1];
      if (last && (o.t - last.t) / rate < minGap) { if ((o.s || 0) > (last.s || 0) * 1.15) ev[ev.length - 1] = o; continue; }
      ev.push(o);
    }
    // lange Lücken (über 2 Schläge): hörbare Anschläge auf Schlägen ergänzen – kein Ton, kein Feld
    { const ON = an.onsets.filter(o => o.p >= 0.45), add = [];
      for (let k = 0; k + 1 < ev.length; k++) {
        const a = ev[k].t, b = ev[k + 1].t, L = lenAt(a) * rate; if (b - a < 2.2 * L) continue;
        for (let i = beatAt(a) + 1; i < nB && Bt[i].t < b - 0.6 * L; i++) {
          const t = Bt[i].t; if (t - a < 0.6 * L || (add.length && t - add[add.length - 1].t < 0.9 * L)) continue;
          const o = ON.find(x => Math.abs(x.t - t) < 0.05); if (o) add.push({ t: o.t, z: o.z, s: 0.5 * o.p, beat: i, inst: 'mix' });
        }
      }
      ev.push(...add); ev.sort((u, v) => u.t - v.t); }
    if (ev.length < 6) throw new Error('Im Lied wurden zu wenige Töne gefunden.');
    const n = ev.length, times = [ev[0].t / rate - lenAt(ev[0].t)].concat(ev.map(o => o.t / rate));
    const G = []; for (let i = 0; i < n; i++) G.push(times[i + 1] - times[i]);
    // Abschnitte: 2 = schnell/voll, 1 = mittel, 0 = ruhig (aus Felder-Dichte und Lautstärke)
    const sec = ev.map((o, i) => {
      const w = G.slice(Math.max(0, i - 3), i + 4).sort((a, b) => a - b), med = w[w.length >> 1], L = lenAt(o.t), ld = loudAt(o.t);
      return med <= Math.max(0.2, 0.55 * L) && ld > 0.3 ? 2 : ld < 0.3 || med >= 1.5 * L ? 0 : 1;
    });
    const sr = ev.map(o => o.s || 0).sort((a, b) => a - b), strong = x => sr.findIndex(v => v >= x) / Math.max(1, sr.length - 1);
    // Drops (für Extra-Ecken und das Wackeln)
    const drops = (SongLib.findDrops ? SongLib.findDrops(an, duration) : []).filter(d => d.t >= ev[0].t);
    const dropTile = new Set(drops.map(d => { let b = 0; for (let i = 1; i < n; i++) if (Math.abs(ev[i].t - d.t) < Math.abs(ev[b].t - d.t)) b = i; return b; }));
    // 2. Strecke planen (Strahlsuche)
    const A = [0.5, 0.75, 1, 1.25, 1.5], lg = Math.log, RADq = Math.PI / 180;
    let W = 32;
    const conflict = (node, x, y) => {
      let k = 0, soft = 0, crowd = 0;
      for (let q = node; q; q = q.par, k++) {
        const dx = q.x - x, dy = q.y - y, dd = dx * dx + dy * dy;
        if (dd < 0.72) return 99;                 // Überlappung – verboten
        if (k >= 2 && dd < 1.3) soft = 0.6;
        if (k >= 3 && dd < 9) crowd++;
      }
      return soft + 0.08 * crowd;
    };
    const beams = [[{ x: 0, y: 0, dir: 0, sign: 1, d: G[0], cost: 0, par: null, r: 1, sw: false, tw: 0, st: 0, td: 0, same: 0, ra: 0 }]];
    let retries = 0;
    for (let i = 0; i < n; i++) {
      const beam = beams[i], sc = sec[i], L = lenAt(ev[i].t), next = [];
      const dz = i ? (ev[i].z || 0) - (ev[i - 1].z || 0) : 0, stg = strong(ev[i].s || 0), isDrop = dropTile.has(i);
      for (const nd of beam) {
        for (const sw of [false, true]) {
          if (sw && i < 2) continue;
          const sign = sw ? -nd.sign : nd.sign;
          for (const a of A) {
            const d = G[i] / a;
            if ((d < 0.13 && a !== 0.5) || (d > 1.7 && a !== 1.5)) continue;
            const dir = ((nd.dir + 180 + sign * a * 180) % 360 + 360) % 360;
            const x = nd.x + Math.cos(dir * RADq), y = nd.y + Math.sin(dir * RADq);
            const cf = conflict(nd, x, y); if (cf >= 99) continue;
            // fließendes Planeten-Tempo
            const ch = Math.abs(lg(d / nd.d));
            let cst = ch < 0.08 ? ch : ch < 0.17 ? 0.1 + 3 * (ch - 0.08) : 1.2 + 5 * ch;
            if (d < 0.17) cst += (0.17 - d) * 25;
            // etwa im Takt; schnell = doppelt so schnell erlaubt (bei Profi auch vierfach)
            const tg = Math.abs(lg(d / L)), tg2 = sc === 2 ? Math.abs(lg(d / (L / 2))) + 0.1 : 9, tg4 = sc === 2 && diff === 'hard' ? Math.abs(lg(d / (L / 4))) + 0.25 : 9;
            cst += 0.4 * Math.min(tg, tg2, tg4);
            const turn = ((dir - nd.dir + 540) % 360) - 180, td = Math.abs(turn) < 10 ? 0 : turn > 0 ? 1 : -1, sharp = a === 0.5 || a === 1.5;
            // Ecken: schnell erwünscht, ruhig lieber gerade
            cst += td ? (sc === 2 ? (sharp ? -0.45 : -0.3) : sc === 1 ? (sharp ? -0.2 : -0.15) : (sharp ? 0.3 : 0.15)) : (sc === 2 ? 0.15 : 0);
            // geradeaus: ruhig beliebig, mittel bis 4, schnell bis 2 Felder ohne Aufpreis
            const st = td ? 0 : nd.st + 1;
            if (sc === 2 && st > 2) cst += 0.25 * (st - 2); else if (sc === 1 && st > 4) cst += 0.2 * (st - 4);
            // kein Viereck im Kreis: drei scharfe Ecken in dieselbe Richtung hintereinander sind teuer
            const same = td && sharp && td === nd.td ? nd.same + 1 : td && sharp ? 1 : 0;
            if (same >= 3) cst += 0.9 * (same - 2);
            // links-rechts-links-rechts in schnellen Stellen
            if (sc === 2 && td && nd.td && td === -nd.td) cst -= 0.2;
            // Wirbel: in schnellen Stellen fast gratis (Zickzack ohne Kreis), sonst nur wenn nötig
            if (sw) cst += (sc === 2 ? 0.5 : sc === 1 ? 1 : 2) + (nd.sw ? 0.3 : 0);
            // derselbe Schritt zu oft hintereinander (außer geradeaus) ist langweilig
            const ra = a === nd.r ? nd.ra + 1 : 0; if (a !== 1 && ra >= 3) cst += 0.2;
            // Melodie: steigt → links, fällt → rechts (nur bei deutlichem Sprung)
            if (td && Math.abs(dz) > 0.12 && (td > 0) !== (dz > 0)) cst += 0.1;
            // Betonte Töne und Drops: gern eine Ecke oder ein Wirbel
            if (td) cst -= 0.12 * stg; if (isDrop && (td || sw)) cst -= 0.4;
            const tw = nd.tw * 0.8 + turn;
            { let q = nd, k = 0, q24 = null; while (q.par && k < 48) { q = q.par; k++; if (k === 24) q24 = q; }
              if (q24) { const far = Math.hypot(x - q24.x, y - q24.y); if (far < 6) cst += 0.07 * (6 - far); }
              if (k === 48) { const far = Math.hypot(x - q.x, y - q.y); if (far < 9) cst += 0.05 * (9 - far); } }
            if (Math.abs(tw) > 200) cst += (Math.abs(tw) - 200) / 80;
            next.push({ x, y, dir, sign, d, cost: nd.cost + cst + cf, par: nd, r: a, sw, tw, st, td: td || nd.td, same, ra });
          }
        }
      }
      if (!next.length) {
        if (++retries > 30) throw new Error('Für dieses Lied ließ sich keine Strecke ohne Überschneidung bauen.');
        W = Math.min(256, W * 2); const back = Math.max(0, i - 15 * Math.pow(2, Math.min(5, (retries - 1) % 6))); beams.length = back + 1; i = back - 1; continue;
      }
      next.sort((u, v) => u.cost - v.cost);
      const seen = new Set(), area = new Map(), nb = [];
      for (const q of next) {
        const key = Math.round(q.x * 4) + ',' + Math.round(q.y * 4) + ',' + Math.round(q.dir) + ',' + q.sign; if (seen.has(key)) continue;
        const ak = Math.round(q.x / 2) + ',' + Math.round(q.y / 2), ac = area.get(ak) || 0; if (ac >= 3 && nb.length < W - 4) continue;
        seen.add(key); area.set(ak, ac + 1); nb.push(q); if (nb.length >= W) break;
      }
      beams[i + 1] = nb;
      if (W > 32 && i % 150 === 149) W = Math.max(32, W >> 1);
    }
    const path = []; for (let q = beams[n][0]; q && q.par; q = q.par) path.push(q);
    path.reverse();
    const r = path.map(q => q.r), ds = path.map(q => q.d); ds.push(ds[ds.length - 1]);
    const at = {};
    path.forEach((q, k) => {
      if (q.sw) { at[k] = 'swirl'; return; }
      if (k > 0) { const chg = ds[k] / ds[k - 1]; if (chg < 1 / 1.18) at[k] = 'fast'; else if (chg > 1.18) at[k] = 'slow'; }
    });
    // Wackeln: Spielzeit (ab Feld 0) und Stärke der Drops
    const shakes = drops.map(d => ({ t: d.t / rate - times[0], amp: Math.max(0.4, Math.min(1, d.score / 1.6)) }));
    const bpm = Math.round(60 / L0);
    return { name: meta.title || 'Eigenes Lied', bpm: Math.round(bpm * rate), w: 'jhj hjh', r, n, ds, at, offset: times[0], songId: meta.id, meta, badge: '🎧', rate, render: R,
      noFlip: true, shakes, world: { id: 'song', icon: '🎧', name: 'Eigenes Lied', style: 'sonne' }, no: 0 };
  }

  // Quasar 5.1 (ältere Analysen ohne Anschlags-Liste)
  function songLevelQ51(meta, an, duration, c, opts = {}) {
    const Bt = an.beats, nB = Bt.length, rate = Math.max(0.5, Math.min(2, opts.rate || 1)), R = opts.render;
    const T = i => i < 0 ? Bt[0].t + i * an.beatLen : i < nB ? Bt[i].t : Bt[nB - 1].t + (i - nB + 1) * an.beatLen;
    const tAt = p => { const i = Math.floor(p), f = p - i; return T(i) + (T(i + 1) - T(i)) * f; };
    const tG = p => tAt(p) / rate;
    const beatAt = t => { let lo = 0, hi = nB - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (Bt[m].t <= t) lo = m; else hi = m - 1; } return lo; };
    const ST = an.streams || { kick: an.kicks || [], snare: an.hits || [] };
    const diff = c.diff || 'normal', end = duration - 0.4;
    // 1. Schlagzeug-Dichte je Schlag: Anteil der Achtel/Sechzehntel mit Bassdrum/Snare/Hi-Hat/Bass
    const sl = Array.from({ length: nB }, () => new Float32Array(4));
    for (const name of ['kick', 'snare', 'hat', 'bass']) for (const e of ST[name] || []) {
      if (e.s < 0.4 || (e.a !== undefined && e.a < 0.03)) continue;
      const i = beatAt(e.t), L = T(i + 1) - T(i), f = (e.t - T(i)) / L, q = Math.round(f * 4);
      if (Math.abs(f - q / 4) * L > Math.min(0.04, L * 0.1)) continue;
      const bi = q === 4 ? i + 1 : i; if (bi >= nB) continue;
      sl[bi][q % 4] = Math.max(sl[bi][q % 4], (name === 'hat' ? 0.6 : 1) * Math.min(1, e.s));
    }
    const E = Bt.map((b, i) => { let sum = 0, k = 0; for (let j = i - 4; j <= i + 4; j++) if (Bt[j]) { sum += Bt[j].e || 0; k++; } return sum / k; });
    const D8 = Bt.map((b, i) => { let sum = 0, k = 0; for (let j = i - 2; j <= i + 2; j++) if (sl[j]) { sum += sl[j][2]; k++; } return sum / k; });
    const srt = E.slice().sort((a, b) => a - b), qE = x => srt[Math.floor((srt.length - 1) * x)];
    let cls = Bt.map((b, i) => E[i] <= Math.max(qE(0.25), 0.05) ? 0 : E[i] >= qE(0.5) && D8[i] >= 0.45 ? 2 : 1);
    cls = cls.map((v, i) => { const w = cls.slice(Math.max(0, i - 3), i + 4).sort((a, b) => a - b); return w[w.length >> 1]; });
    const secOf = p => cls[Math.max(0, Math.min(nB - 1, Math.floor(p)))];   // 0 ruhig · 1 mittel · 2 schnell/voll
    // 2. Felder: jeder hörbare Schlag; schnelle Phasen dazu halbe (Profi auch viertel) Schläge mit Schlagzeug
    const bl = an.beatLen / rate, minGap = diff === 'easy' ? 0.33 : diff === 'hard' ? 0.16 : 0.2;
    const every2 = bl < (diff === 'easy' ? 0.42 : 0.3);   // sehr schnelle Lieder: nur jeder 2. Schlag (in ruhigen Stellen)
    const pos = [];
    for (let i = 0; i < nB; i++) {
      if ((Bt[i].e || 0) < 0.02 || tAt(i) < 1 || tAt(i) > end) continue;
      if (every2 && (secOf(i) < 2 || diff === 'easy') && i % 2) continue;
      pos.push(i);
      if (diff === 'easy' || secOf(i) < 2) continue;
      if (sl[i][2] >= 0.5) pos.push(i + 0.5);
      if (diff === 'hard' && bl >= 0.5) { if (sl[i][1] >= 0.7) pos.push(i + 0.25); if (sl[i][3] >= 0.7) pos.push(i + 0.75); }
    }
    pos.sort((a, b) => a - b);
    let P = [];
    for (const p of pos) { if (P.length && tG(p) - tG(P[P.length - 1]) < minGap) { if (p % 1 === 0 && P[P.length - 1] % 1) P[P.length - 1] = p; continue; } P.push(p); }
    // nicht zu lange schnell hintereinander: höchstens 3 (Profi 7) Zwischen-Felder in Folge
    { const out = []; let run = 0; const mr = diff === 'hard' ? 7 : 3;
      for (const p of P) { if (p % 1) { if (run >= mr) continue; run++; } else run = 0; out.push(p); }
      P = out; }
    if (P.length < 6) throw new Error('Im Lied wurden zu wenige Schläge gefunden.');
    const p0 = P[0] - 1, times = [tG(p0)].concat(P.map(tG)), n = P.length;
    const G = []; for (let i = 0; i < n; i++) G.push(times[i + 1] - times[i]);
    const Lb = i => (tG((i ? P[i - 1] : p0) + 1) - tG(i ? P[i - 1] : p0));   // Sekunden je Musik-Schlag an dieser Stelle
    // 3. Strecke planen (Strahlsuche)
    const A = [0.5, 0.75, 1, 1.25, 1.5], lg = Math.log, RADq = Math.PI / 180;
    let W = 32;
    const conflict = (node, x, y) => {
      let k = 0, soft = 0, crowd = 0;
      for (let q = node; q; q = q.par, k++) {
        const dx = q.x - x, dy = q.y - y, dd = dx * dx + dy * dy;
        if (dd < 0.72) return 99;                 // zu nah an einem alten Feld (Überlappung) – verboten
        if (k >= 2 && dd < 1.3) soft = 0.6;      // dicht neben einem alten Feld: unübersichtlich
        if (k >= 3 && dd < 9) crowd++;           // viele alte Felder in der Nähe: der Weg könnte sich einsperren
      }
      return soft + 0.08 * crowd;
    };
    const beams = [[{ x: 0, y: 0, dir: 0, sign: 1, d: Lb(0), cost: 0, par: null, r: 1, sw: false, tw: 0 }]];
    let retries = 0;
    for (let i = 0; i < n; i++) {
      let beam = beams[i];
      const sec = secOf(i ? P[i - 1] : p0), L = Lb(i), next = [];
      for (const nd of beam) {
        for (const sw of [false, true]) {
          if (sw && i < 2) continue;
          const sign = sw ? -nd.sign : nd.sign;
          for (const a of A) {
            const d = G[i] / a;
            if ((d < 0.13 && a !== 0.5) || (d > 1.7 && a !== 1.5)) continue;   // lange Pausen: langsamster Schritt erlaubt
            const dir = ((nd.dir + 180 + sign * a * 180) % 360 + 360) % 360;
            const x = nd.x + Math.cos(dir * RADq), y = nd.y + Math.sin(dir * RADq);
            const cf = conflict(nd, x, y); if (cf >= 99) continue;
            // gleichmäßiges Planeten-Tempo: kleine Änderungen fast gratis (fließend), Sprünge teuer
            const ch = Math.abs(lg(d / nd.d));
            let cst = ch < 0.08 ? ch : ch < 0.17 ? 0.1 + 3 * (ch - 0.08) : 1.2 + 5 * ch;
            if (d < 0.17) cst += (0.17 - d) * 25;                       // sehr schneller Planet nur im Notfall
            // Planet etwa im Takt (½ Umlauf = 1 Schlag); in schnellen Phasen darf er doppelt so schnell sein
            const tg = Math.abs(lg(d / L)), tg2 = sec === 2 ? Math.abs(lg(d / (L / 2))) + 0.15 : 9;
            cst += 0.45 * Math.min(tg, tg2);
            // Ecken: schnell = erwünscht, mittel = gern, ruhig = lieber gerade; scharfe Ecken (½/1½) zählen mehr
            const corner = a !== 1, sharp = a === 0.5 || a === 1.5;
            cst += corner ? (sec === 2 ? (sharp ? -0.5 : -0.3) : sec === 1 ? (sharp ? -0.2 : -0.15) : (sharp ? 0.35 : 0.2)) : (sec === 2 ? 0.15 : 0);
            if (corner && nd.r === a && sharp) cst += 0.15;           // nicht immer dieselbe Ecke (Kreis)
            if (sw) cst += 4;                                          // Wirbel nur, wenn es wirklich hilft
            // nicht im Kreis drehen: aufsummierte Drehung der letzten Schritte begrenzen
            const turn = ((dir - nd.dir + 540) % 360) - 180, tw = nd.tw * 0.8 + turn;
            // vorankommen: nicht zu lange in derselben Gegend bleiben (sonst sperrt sich der Weg selbst ein)
            { let q = nd, k = 0, q24 = null; while (q.par && k < 48) { q = q.par; k++; if (k === 24) q24 = q; }
              if (q24) { const far = Math.hypot(x - q24.x, y - q24.y); if (far < 6) cst += 0.07 * (6 - far); }
              if (k === 48) { const far = Math.hypot(x - q.x, y - q.y); if (far < 9) cst += 0.05 * (9 - far); } }
            if (Math.abs(tw) > 200) cst += (Math.abs(tw) - 200) / 80;
            next.push({ x, y, dir, sign, d, cost: nd.cost + cst + cf, par: nd, r: a, sw, tw });
          }
        }
      }
      if (!next.length) {
        // Sackgasse: ein Stück zurück und mit breiterer Suche neu planen
        if (++retries > 30) throw new Error('Für dieses Lied ließ sich keine Strecke ohne Überschneidung bauen.');
        W = Math.min(256, W * 2); const back = Math.max(0, i - 15 * Math.pow(2, Math.min(5, (retries - 1) % 6))); beams.length = back + 1; i = back - 1; continue;
      }
      next.sort((u, v) => u.cost - v.cost);
      // Vielfalt: pro Lage/Richtung/Drehsinn nur den besten behalten, höchstens 3 je Gegend
      const seen = new Set(), area = new Map(), nb = [];
      for (const q of next) {
        const key = Math.round(q.x * 4) + ',' + Math.round(q.y * 4) + ',' + Math.round(q.dir) + ',' + q.sign; if (seen.has(key)) continue;
        const ak = Math.round(q.x / 2) + ',' + Math.round(q.y / 2), ac = area.get(ak) || 0; if (ac >= 3 && nb.length < W - 4) continue;
        seen.add(key); area.set(ak, ac + 1); nb.push(q); if (nb.length >= W) break;
      }
      beams[i + 1] = nb;
      if (W > 32 && i % 150 === 149) W = Math.max(32, W >> 1);
    }
    const path = []; for (let q = beams[n][0]; q && q.par; q = q.par) path.push(q);
    path.reverse();
    const r = path.map(q => q.r), ds = path.map(q => q.d); ds.push(ds[ds.length - 1]);
    // 4. Sonderfelder: ↻ wo die Drehrichtung wechselt; 🐇/🐢 nur bei echten Sprüngen (über 18 %), nicht bei fließenden Änderungen
    const at = {};
    path.forEach((q, k) => {
      if (q.sw) { at[k] = 'swirl'; return; }
      if (k > 0) { const ch = ds[k] / ds[k - 1]; if (ch < 1 / 1.18) at[k] = 'fast'; else if (ch > 1.18) at[k] = 'slow'; }
    });
    const bpm = Math.round(60 / an.beatLen);
    return { name: meta.title || 'Eigenes Lied', bpm: Math.round(bpm * rate), w: 'jhj hjh', r, n, ds, at, offset: times[0], songId: meta.id, meta, badge: '🎧', rate, render: R,
      noFlip: true, world: { id: 'song', icon: '🎧', name: 'Eigenes Lied', style: 'sonne' }, no: 0 };
  }

  // ---------- Spiel-Einstellungen ----------
  // Level, in denen die 3. und 4. Taste drankommen (Tausch-Felder)
  const hasSwap = l => !!(l.every && l.every.swap) || Object.values(l.at || {}).includes('swap');
  const OPT_LEVEL = () => {
    const prog = Store.get('orbit_progress', {});
    const out = [];
    WORLDS.forEach(w => {
      out.push(['group', `${w.icon} ${w.name}`]);
      w.levels.forEach(l => { const p = prog[l.no], open = unlocked(l.no); out.push([String(l.no), `${open ? '' : '🔒 '}${l.no}. ${l.name}${hasSwap(l) ? ' 🔀' : ''} · ${l.bpm} BPM${p ? ' · ' + '⭐'.repeat(p.stars) : ''}`, !open]); });
    });
    const own = tracks();
    if (own.length) { out.push(['group', '✏️ Eigene Strecken']); own.forEach(t => out.push(['own:' + t.id, `✏️ ${t.name} (${t.steps.length} Felder · ${t.bpm} BPM)`])); }
    // v2.4: eigene Lieder ganz unten, nach Schwierigkeit (Stufe 1–5) sortiert
    const songs = songChoices(), sp = songProg();
    if (songs.length) {
      out.push(['group', '🎧 Eigene Lieder']);
      songs.forEach(m => {
        const st = sp[m.id], r = songRate(m), mx = maxSpeed(m.id);
        out.push(['song:' + m.id, `🎧 ${m.title || 'Eigenes Lied'} · ${r ? `Stufe ${r.orbit} von 5 · ${r.bpm} BPM` : '⏳ Takt wird noch erkannt'}${st ? ' · ' + '⭐'.repeat(st.stars) : ''}${mx > 100 ? ` · ⚡ bis ${mx} %` : ''}`]);
      });
    }
    return out;
  };

  // v24: Freischaltung – Level n spielbar, wenn Level n−1 einmal geschafft wurde (egal mit welchen Tasten)
  const unlocked = no => no <= 1 || !!Store.get('orbit_progress', {})[no - 1];
  const turboOpen = () => { const p = Store.get('orbit_progress', {}); return WORLDS[3].levels.every(l => p[l.no]); };

  // Tasten-Auswahl über die gemeinsame Bildschirm-Tastatur
  function afterToggle(st, k, added) {
    let ord = [...String(st.korder || '')].filter(c => st.keys.includes(c) && c !== k);
    if (!added) { st.korder = ord.join(''); return null; }
    ord.push(k);
    let note = null;
    // Vorschlag: zur 1. (bzw. 3.) Taste die passende Grundreihen-Taste dazunehmen
    if (ord.length === 1 || ord.length === 3) {
      const p = PARTNER[k];
      if (p && !st.keys.includes(p) && st.keys.length < 4) {
        st.keys += p; ord.push(p);
        note = `💡 Vorschlag: <kbd>${escapeHTML(k)}</kbd> übst du zusammen mit <kbd>${escapeHTML(p)}</kbd> – das ist die Taste der Grundreihe, von der aus derselbe Finger losgeht. Du kannst <kbd>${escapeHTML(p)}</kbd> wieder abwählen und eine andere Taste nehmen.`;
      } else if (HOME.includes(k)) note = `<kbd>${escapeHTML(k)}</kbd> liegt in der Grundreihe – wähle bitte selbst eine ${ord.length === 1 ? '2.' : '4.'} Taste dazu.`;
    }
    if (!note && ord.length === 2) note = '✅ Zwei Tasten gewählt. Du kannst noch eine 3. und 4. Taste dazunehmen – die kommen auf den 🔀-Tausch-Feldern.';
    st.korder = ord.join('');
    return note;
  }
  function decorate(kb, st) {
    const cols = keyColors(st), marks = {};
    const list = keyList(st);
    if ((st.keys || '').length >= 2 || list.length) for (const k in cols) if ((st.keys || '').includes(k)) marks[k] = { bg: cols[k].col, fg: cols[k].text, ord: cols[k].ord };
    kb.mark(marks);
  }
  function syncState(st) {
    if (st.k1 !== undefined) {   // Einstellungen aus Version 23 übernehmen
      const old = [st.k1, st.k2, st.k3, st.k4].filter(c => typeof c === 'string' && c.length === 1 && ALL_KEYS.includes(c));
      if (old.length >= 2) { st.keys = old.join(''); st.korder = old.join(''); st.preset = 'custom'; }
      delete st.k1; delete st.k2; delete st.k3; delete st.k4;
    }
    const pre = PRESETS.find(p => p.value === st.preset);
    if (pre) st.korder = pre.keys;
    if (typeof st.keys !== 'string') st.keys = '';
    st.keys = [...new Set(st.keys)].filter(c => ALL_KEYS.includes(c)).slice(0, 4).join('');
    st.korder = keyList(st).filter(c => st.keys.includes(c)).join('');
  }
  function validate(st) {
    const n = [...new Set(String(st.keys || ''))].filter(c => ALL_KEYS.includes(c)).length;
    if (n < 2) return 'Bitte wähle auf der Tastatur mindestens 2 Tasten (höchstens 4).';
    if (n > 4) return 'Höchstens 4 Tasten, bitte.';
    if (/^\d+$/.test(String(st.level)) && !unlocked(+st.level)) return `Level ${st.level} ist noch gesperrt – schaffe zuerst Level ${+st.level - 1}.`;
    if (String(st.level).startsWith('song:')) {
      const mx = maxSpeed(String(st.level).slice(5)), sp = speedOf(st);
      if (sp > mx) return `${sp} % ist für dieses Lied noch gesperrt. Frei bis ${mx} % – schaffe ${mx} % mit mindestens ⭐⭐, dann kommt die nächste Stufe.`;
    }
    return null;
  }
  const PRESETS = [['jh', 'j + h (rechter Zeigefinger)'], ['fg', 'f + g (linker Zeigefinger)'], ['jhfg', 'j h · f g (beide Zeigefinger)'], ['ju', 'u ← j (Griff nach oben)'], ['fr', 'r ← f (Griff nach oben)'],
    ['jm', 'm ← j (Griff nach unten)'], ['fv', 'v ← f (Griff nach unten)'], ['kd', 'k + d (Mittelfinger)'], ['ls', 'l + s (Ringfinger)'], ['öa', 'ö + a (kleine Finger)']]
    .map(([k, l]) => ({ value: 'orb-' + k, label: l, keys: k }));

  if (typeof Games !== 'undefined') Games.register('orbit', {
    title: 'Planeten-Tanz', icon: '🪐', usesKeys: true, minKeys: 2, maxKeys: 4, noRandom: true,
    defaultPreset: 'orb-jh', presets: PRESETS, afterToggle, decorate, syncState,
    pickerInfo: 'Klicke 2 Tasten an (oder drück sie auf deiner Tastatur). Bei einer Taste aus der oberen oder unteren Reihe wird die passende Grundreihen-Taste vorgeschlagen. Eine 3. und 4. Taste kommen auf den 🔀-Feldern: Level mit solchen Feldern haben in der Level-Liste ein 🔀. Die Felder im Spiel haben dieselbe Farbe wie die Taste.',
    hintKeys: st => keyList(st).join(''),
    validate,
    lead: 'Zwei Planeten tanzen umeinander. Kommt der kreisende Planet über dem nächsten Feld an, drückst du die Taste, die darauf steht. ' +
      'Der <b>schrumpfende Ring</b> zeigt dir, wann es so weit ist, die gestrichelte Linie, wohin der Planet fliegt. ' +
      'Kurven machen den Rhythmus: geradeaus = 1 Schlag, enge Kurve = ½ Schlag, weite Kurve = 1½ Schläge. ' +
      '<b>Zu früh, falsch oder verpasst kostet ein Herz.</b> Der Planet dreht eine Extra-Runde und du versuchst es nochmal.',
    options: [
      { id: 'level', type: 'select', label: 'Level', def: '1', choices: OPT_LEVEL,
        note: '35 Level in 6 Welten. 🔀 heißt: Hier wechselst du die Finger, die 3. und 4. Taste kommen dran. Die Level bauen aufeinander auf: Ein Level wird frei, sobald du das davor einmal geschafft hast – egal mit welchen Tasten. Jedes Level ist eine eigene Runde mit eigener Auswertung. Eigene Strecken baust du im Baukasten. Ganz unten stehen deine eigenen Lieder (hinzufügen unter Einstellungen → Eigene Lieder): Dort drückst du immer auf dem Bass, der Planet folgt dem Tempo des Lieds.' },
      { id: 'engine', type: 'select', label: '🎧 Takt-Erkennung für eigene Lieder', short: 'Erkennung', def: 'auto', showIf: st => String(st.level).startsWith('song:'),
        choices: () => typeof SongLib !== 'undefined' ? SongLib.engineChoices('orbit') : [['auto', 'wie eingestellt']],
        note: 'Gilt nur für Planeten-Tanz (Takt-Tasten stellst du getrennt ein). „Wie eingestellt“ nimmt, was unter Einstellungen → Eigene Lieder gewählt ist (dort auch je Lied). Pulsar und Nova 4.1 bauen die Strecke wie bisher. Nova 4.2 wechselt zwischen schnellen Abschnitten (viele Felder hintereinander) und ruhigen Phasen mit mehr Kurven. Nova 4.3 ist noch verspielter: auch schräge Schritte, die Strecke schlängelt sich. 🌀 Quasar 5.3 (Standard): Felder nur auf echten Tönen, schnelle Stellen schnell (Zickzack mit Wirbeln statt Kreisen), ruhige Stellen ruhig, bei kräftigen Drops wackelt es kurz. Schon erkannte Lieder bleiben gespeichert – Umschalten geht sofort.' },
      { id: 'speed', type: 'select', label: '⚡ Tempo des Lieds', short: 'Lied-Tempo', def: '100', showIf: st => String(st.level).startsWith('song:'),
        choices: () => SPEEDS.map(v => [String(v), v === 100 ? '100 % (Original)' : `${v} %`]),
        note: 'Ab 100 % geht es schneller: Hast du ein Lied mit mindestens ⭐⭐ geschafft, wird die nächste Stufe frei (110 %, 120 % … bis 200 %). Langsamere Stufen bleiben immer wählbar. Das Lied klingt dabei etwas höher. Wie weit du bist, steht in der Level-Liste (⚡ bis …).' },
      { id: 'shake', type: 'check', label: '📳 Bildschirm wackelt bei kräftigen Drops', short: 'Wackeln', def: true, advanced: true, showIf: st => String(st.level).startsWith('song:'),
        note: 'Nur bei eigenen Liedern: Setzt nach einem Aufbau der Bass mit voller Wucht ein, wackelt die Strecke kurz. Es blinkt nichts. Ist unter ⚙️ Einstellungen „Animationen“ ausgeschaltet (oder wünscht dein Gerät weniger Bewegung), wackelt nie etwas.' },
      { id: 'tempo', type: 'seg', label: 'Tempo-Felder 🐇/🐢', short: 'Tempo-Felder', def: 'normal', choices: () => [['normal', '🙂 sanft (×1,25)'], ['turbo', turboOpen() ? '🔥 Turbo (×1,5)' : '🔒 Turbo (×1,5) – schaffe alle Level von „Hase und Schildkröte“', !turboOpen()]],
        note: 'So stark ändern die Hasen- und Schildkröten-Felder das Tempo. „Turbo“ wird frei, wenn du alle Level der Welt „Hase und Schildkröte“ geschafft hast.' },
      { id: 'diff', type: 'seg', label: 'Wie streng?', short: 'Strenge', def: 'normal',
        choices: [['easy', '🌱 locker – Herzen gehen nie aus'], ['normal', '🙂 normal – 5 Herzen'], ['hard', '🔥 Profi – 1 Herz, enges Zeitfenster']],
        note: 'Zu früh, falsch oder verpasst kostet ein Herz (bei „locker“ nicht). Bei einem verpassten Feld dreht der Planet eine Extra-Runde und du bekommst eine neue Chance. Sind alle Herzen weg, beginnt das Level von vorn. Eine falsche Taste zählt als Fehler, du darfst sie aber noch im Zeitfenster verbessern. Alle 16 Treffer in Folge gibt es ein Herz zurück.' },
      { id: 'p1', type: 'custom', label: 'Planet 1', def: 'c-blue', render: (g, st, sv) => OrbitPlanets.picker(g, st, sv, 'p1', 'Planet 1', 'c-blue'),
        note: 'Mische frei: Planet 1 und Planet 2 kannst du beliebig kombinieren – alle sind gleich groß. Weitere Planeten, Sonnen und Spaß-Designs gibt es im 🪙 Shop (Bereich „Planeten“), einige nur als Belohnung im Spiel.' },
      { id: 'p2', type: 'custom', label: 'Planet 2', def: 'c-red', render: (g, st, sv) => OrbitPlanets.picker(g, st, sv, 'p2', 'Planet 2', 'c-red') },
      { id: 'skin', type: 'select', label: 'Hintergrund', def: 'weltall', choices: () => Cosmetics.choices('orbit'),
        note: 'Weitere Hintergründe schaltest du mit Leveln und Sternen frei – oder kaufst sie im 🪙 Münz-Shop. „Wie mein Design“ übernimmt die Farben deines App-Designs.' },
      { id: 'builder', type: 'button', title: 'Eigene Strecken', label: '🧱 Strecken-Baukasten öffnen', fn: () => { if (typeof OrbitBuilder !== 'undefined') OrbitBuilder.open(); } },
      'kb', 'finger'
    ],
    keyText: keyLabel,
    start: c => start(c)
  });

  // ---------- Hintergründe (Skins) ----------
  const SK = {
    weltall:   { bg: ['#0b0a24', '#1a1240'], tile: '#2a2f5a', done: '#5b6cff', edge: '#8fa2ff', text: '#ffffff', path: 'rgba(143,162,255,.25)', stars: '#ffffff', dark: true },
    design:    { css: true },
    nebel:     { bg: ['#1a0b2e', '#3b1259'], tile: '#3a2257', done: '#c76bff', edge: '#e2b0ff', text: '#ffffff', path: 'rgba(226,176,255,.25)', stars: '#ffd6ff', neb: ['rgba(255,90,190,.16)', 'rgba(120,90,255,.14)'], dark: true },
    sonnenwind:{ bg: ['#ffcf7a', '#ff8a5c'], tile: '#fff4e0', done: '#ffb02e', edge: '#c2571a', text: '#4a2205', path: 'rgba(194,87,26,.25)', stars: 'rgba(255,255,255,.8)', rays: true, dark: false },
    eiswelt:   { bg: ['#d8f1ff', '#8fc9ef'], tile: '#ffffff', done: '#7fd4ff', edge: '#3d8fc4', text: '#123a5a', path: 'rgba(61,143,196,.28)', stars: '#ffffff', snow: true, dark: false },
    lavawelt:  { bg: ['#2a0905', '#5a1608'], tile: '#3d1a12', done: '#ff6a1f', edge: '#ffb347', text: '#fff2d6', path: 'rgba(255,140,60,.3)', stars: '#ffb347', embers: true, dark: true },
    regenbogen:{ bg: ['#fff6fb', '#e8f4ff'], tile: '#ffffff', done: 'rainbow', edge: '#9a7bff', text: '#3b2a6a', path: 'rgba(154,123,255,.25)', stars: '#ffd1f0', dark: false },
    gold:      { bg: ['#1c1405', '#3d2b07'], tile: '#3a2a0a', done: '#ffd23f', edge: '#ffe58a', text: '#fff6d6', path: 'rgba(255,210,63,.3)', stars: '#ffe58a', dark: true }
  };
  function cssPal() {
    const cs = getComputedStyle(document.documentElement), v = k => cs.getPropertyValue(k).trim();
    const dark = typeof DARK_THEMES !== 'undefined' && DARK_THEMES.includes(document.documentElement.dataset.theme);
    return { bg: [v('--bg') || '#f4f7fb', v('--panel-2') || v('--bg') || '#e6ecf5'], tile: v('--panel') || '#fff', done: v('--primary') || '#4c6ef5', edge: v('--primary-2') || '#7a8cff',
      text: v('--text') || '#1b2433', path: 'rgba(120,130,160,.3)', stars: v('--primary-2') || '#fff', dark };
  }
  function palette(skin) {
    if (skin === 'design') return cssPal();
    if (SK[skin]) return SK[skin];
    // Spiel-Hintergründe aus dem Shop (SkinArt): Bild dahinter, Felder hell oder dunkel
    const dark = typeof SkinArt !== 'undefined' && SkinArt.has(skin) ? !SkinArt.dark(skin) : true;
    return dark ? { art: true, tile: 'rgba(20,24,48,.82)', done: '#5b6cff', edge: '#a9b6ff', text: '#ffffff', path: 'rgba(255,255,255,.35)', dark: true }
      : { art: true, tile: 'rgba(255,255,255,.9)', done: '#5b6cff', edge: '#3446b8', text: '#1b2433', path: 'rgba(30,40,90,.3)', dark: false };
  }
  // Hintergrund malen (cx, cy = Kamera, für leichte Bewegung der Sterne)
  const starField = []; for (let i = 0; i < 160; i++) starField.push({ x: Math.random(), y: Math.random(), z: 0.2 + Math.random() * 0.8, p: Math.random() * TAU });
  function drawBg(c, W, H, skin, t, cx = 0, cy = 0) {
    const P = palette(skin);
    if (P.art && typeof SkinArt !== 'undefined' && SkinArt.has(skin)) { SkinArt.draw(c, W, H, skin, t); return P; }
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, P.bg[0]); g.addColorStop(1, P.bg[1]);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (P.neb) P.neb.forEach((col, i) => { const x = W * (0.3 + 0.4 * i) + Math.sin(t * 0.1 + i) * 30, y = H * (0.4 + 0.2 * i); const r = Math.max(W, H) * 0.45; const gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, H); });
    if (P.rays) { c.save(); c.translate(W * 0.85, -H * 0.1); c.globalAlpha = 0.18; c.fillStyle = '#fff'; for (let i = 0; i < 10; i++) { c.rotate(TAU / 20 + Math.sin(t * 0.05) * 0.002); c.beginPath(); c.moveTo(0, 0); c.lineTo(W * 1.6, -40); c.lineTo(W * 1.6, 40); c.fill(); } c.restore(); }
    c.fillStyle = P.stars || '#fff';
    for (const s of starField) {
      let x = mod(s.x * W - cx * s.z * 6, W), y = mod(s.y * H - cy * s.z * 6, H);
      if (P.snow) { y = mod(s.y * H + t * 20 * s.z - cy * s.z * 6, H); x = mod(x + Math.sin(t + s.p) * 10, W); }
      if (P.embers) { y = mod(s.y * H - t * 26 * s.z - cy * s.z * 6, H); }
      c.globalAlpha = (P.dark ? 0.35 : 0.5) + 0.35 * Math.sin(t * 1.3 + s.p);
      const r = P.snow ? 1.5 + s.z * 1.5 : P.embers ? 1 + s.z * 1.6 : s.z * 1.6;
      c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
    return P;
  }

  // ---------- Zustand ----------
  let canvas = null, ctx = null, keyboard = null, W = 0, H = 0, raf = 0;
  let cfg = null, s = null;
  // Zeitfenster in Sekunden: [Perfekt, Früh/Spät, Sehr früh/sehr spät]
  const WIN = { easy: [0.085, 0.16, 0.27], normal: [0.07, 0.13, 0.22], hard: [0.05, 0.1, 0.15] };

  function setupCanvas() {
    if (canvas) return;
    canvas = $('orbit-canvas'); ctx = canvas.getContext('2d');
    keyboard = new ScreenKeyboard($('orbit-kb'));
    addEventListener('resize', resize);
    addEventListener('blur', () => { if (s && s.running && !s.over && App.current() === 'orbit') pause(true); });
    document.querySelector('[data-pause=orbit]').addEventListener('click', () => pause(true));
  }
  function resize() {
    if (!canvas) return;
    const dpr = Math.min(2, devicePixelRatio || 1), r = canvas.getBoundingClientRect();
    if (!r.width) return;
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function levelByNo(no) {
    if (typeof no === 'string' && no.startsWith('own:')) { const tr = tracks().find(t => 'own:' + t.id === no); return tr ? trackLevel(tr) : null; }
    if (no && typeof no === 'object') return no;   // Probefahrt aus dem Baukasten
    return LEVELS[Math.max(1, Math.min(LEVELS.length, parseInt(no, 10) || 1)) - 1];
  }

  // v2.4: eigenes Lied – erst laden und den Takt erkennen (dauert beim ersten Mal etwas), dann starten
  let loadTok = null;
  async function startSong(c) {
    const id = c.level.slice(5), meta = typeof SongLib !== 'undefined' ? SongLib.get(id) : null;
    const tok = loadTok = {};
    cancelAnimationFrame(raf);
    setupCanvas();
    App.show('orbit');
    $('orbit-kb').classList.add('hidden'); $('orbit-finger').classList.add('hidden');
    App.setLevel('orbit', '🎧', 0, meta ? `🎧 ${meta.title || 'Eigenes Lied'}` : '🎧');
    const back = () => { loadTok = null; App.hideOverlay('orbit'); App.setKeyHandler(null); toMenu(); };
    App.setKeyHandler(k => { if (k === 'Escape') back(); });
    const say = (title, html, err) => { if (loadTok === tok) App.showOverlay('orbit', title, `<div role="status">${html}</div>`, null, back, '', err ? '◀ Spielmenü' : '✖ Abbrechen'); };
    if (!meta || meta.missing) { say('🎧 Lied nicht gefunden', '<p>Die Datei ist auf diesem Gerät nicht da. Wähle sie unter Einstellungen → Eigene Lieder neu aus.</p>', true); return; }
    say(`🎧 ${escapeHTML(meta.title || 'Eigenes Lied')}`, '<p>Lied wird geladen …</p>');
    try {
      const buffer = await SongLib.loadBuffer(id);
      if (loadTok !== tok) return;
      say(`🎧 ${escapeHTML(meta.title || 'Eigenes Lied')}`, '<p>Takt wird erkannt …</p>');
      let last = -1;
      const engine = SongLib.engineFor(meta, 'orbit', c.engine), rate = Math.min(speedOf(c), maxSpeed(id)) / 100;
      const an = await SongLib.analyze(id, buffer, { engine, game: 'orbit', progress: p => { const q = Math.round(p * 10) * 10; if (q !== last) { last = q; say(`🎧 ${escapeHTML(meta.title || 'Eigenes Lied')}`, `<p>Takt wird erkannt … ${q} %</p>`); } } });
      if (loadTok !== tok || document.body.dataset.screen !== 'orbit') return;
      const lv = songLevel(meta, an, buffer.duration, c, { render: engine, rate });
      if (rate > 1) lv.name += ` (${Math.round(rate * 100)} %)`;
      lv.buffer = buffer;
      loadTok = null;
      App.setKeyHandler(null);
      start(Object.assign({}, c, { level: lv }));
    } catch (e) {
      if (loadTok !== tok) return;
      if (e instanceof SongLib.SongError) SongLib.reject(id, e.message);   // Datei fehlt oder ist unbrauchbar: aus der Liste nehmen
      else if (e && e.name !== 'StoreError' && SongLib.get(id)) SongLib.update(id, { use: Object.assign({ rhythm: true }, meta.use, { orbit: false }) });
      say('🎧 Das hat nicht geklappt', `<p>${escapeHTML(e && e.message || 'Das Lied konnte nicht geladen werden.')}</p><p>Das Lied wird im Planeten-Tanz nicht mehr angeboten.</p>`, true);
    }
  }

  function start(config) {
    cfg = config || cfg;
    if (typeof cfg.level === 'string' && cfg.level.startsWith('song:')) { startSong(cfg); return; }
    loadTok = null;
    setupCanvas();
    if (Sound.ensureClock) Sound.ensureClock();
    const lv = levelByNo(cfg.level) || LEVELS[0];
    const maxLives = cfg.diff === 'hard' ? 1 : 5;
    s = {
      level: lv, lives: maxLives, maxLives, score: 0, combo: 0, maxCombo: 0, regain: 0,
      counts: { perfect: 0, early: 0, late: 0, vearly: 0, vlate: 0, miss: 0, wrong: 0, stray: 0 },
      problems: {}, done: [], fails: 0, running: false, over: false, paused: false,
      startedAt: performance.now(), skin: Cosmetics.get('orbit', cfg.skin), trail: [], fx: [], cam: null,
      pl: [OrbitPlanets.has(cfg.p1) ? cfg.p1 : 'c-blue', OrbitPlanets.has(cfg.p2) ? cfg.p2 : 'c-red']
    };
    App.show('orbit');
    $('orbit-kb').classList.toggle('hidden', !cfg.kb);
    s.kc = keyColors(cfg);
    const mk = {}; for (const k in s.kc) mk[k] = { bg: s.kc[k].col, fg: s.kc[k].text, ord: s.kc[k].ord };
    keyboard.mark(mk);
    $('orbit-finger').classList.toggle('hidden', !cfg.finger);
    resize();
    loadLevel(lv);
    hud();
    const kl = keyList(cfg);
    const chips = kl.map(k => `<kbd style="background:${s.kc[k].col};color:${s.kc[k].text}">${escapeHTML(k)}</kbd>`).join(' ');
    App.showOverlay('orbit', `${lv.world.icon} ${lv.no ? 'Level ' + lv.no : lv.songId ? 'Eigenes Lied' : 'Eigene Strecke'}: ${escapeHTML(lv.name)}`,
      `<p>Drück die Taste auf dem nächsten Feld (${chips}), sobald der kreisende Planet darüber ist. Jedes Feld hat die Farbe seiner Taste.</p>
       <p class="orb-how"><span>⭕ Der Ring schrumpft – ist er so groß wie das Feld: <b>jetzt!</b></span><span>┅ Die gestrichelte Linie zeigt, wohin der Planet fliegt.</span><span>${lv.songId ? (String(lv.render).startsWith('quasar') ? '🎧 Die Felder liegen auf echten Tönen des Lieds – schnelle Stellen sind schnell.' : '🎧 Die Felder liegen auf dem Bass.') + ' Verpasst? Das Lied wartet nicht – weiter geht es mit dem nächsten Feld.' : '↻ Verpasst? Der Planet dreht eine Extra-Runde.'}</span></p>
       <p class="muted">${lv.songId ? 'Der Planet wird mit dem Lied schneller und langsamer (🐇/🐢).' : 'Erst zählen 4 Klicks ein.'} ${cfg.diff === 'easy' ? 'Locker-Modus: Herzen gehen nie aus.' : cfg.diff === 'hard' ? '<b>Du hast 1 Herz. Zu früh, falsch oder verpasst: Das Level beginnt von vorn.</b>' : '<b>Du hast 5 Herzen. Zu früh, falsch oder verpasst kostet eins.</b>'}</p>${SyncHint.html(lv.songId ? lv.meta || {} : null)}`,
      () => { App.hideOverlay('orbit'); go(); }, () => { finish(true, 'menu'); }, "Los geht's! ▶", '◀ Spielmenü');
    cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }

  // Level laden (immer von vorn – es gibt keine Rücksetzpunkte mehr)
  function loadLevel(lv) {
    s.level = lv;
    s.tiles = build(lv, cfg);
    s.styleId = lv.world.style;
    s.cur = 0;             // Feld, auf dem der Drehpunkt steht
    s.judged = s.tiles.map(() => null);
    s.attempt = { hits: 0, sum: 0, miss: 0, wrong: 0, stray: 0, lost: 0 };
    s.lives = s.maxLives;
    s.trail = [];
    s.finished = false;
    s.mods = [...new Set(s.tiles.map(t => t.mod).filter(Boolean).map(m => MODS[m].short))];
    const t = s.tiles[0];
    s.cam = { x: t.x, y: t.y, z: 1 };
    App.setLevel('orbit', lv.no || lv.badge || '✏️', 0, `${lv.world.icon} ${lv.name} · ${lv.bpm} BPM`);
    showTarget();
  }

  // Spielzeit: gt = Audio-Uhr − t0. Start mit 4 Klicks Vorlauf.
  function stopMusic(fade) {
    if (s && s.src) {   // eigenes Lied: ausblenden und anhalten
      const src = s.src, ch = s.channel, ac = Sound.audio(); s.src = null;
      try { const f = Math.max(0.05, fade || 0.1); ch.gain.setTargetAtTime(0, ac.currentTime, f / 3); src.stop(ac.currentTime + f + 0.1); } catch (e) {}
    }
    if (s && s.music) { try { s.music.stop(fade); } catch (e) {} s.music = null; } if (s && s.channel) { const c = s.channel; s.channel = null; setTimeout(() => { try { c.disconnect(); } catch (e) {} }, (fade || 0.25) * 1000 + 150); } }
  function go() {
    const ac = Sound.audio();
    stopMusic(0.05);
    s.channel = Sound.songChannel();
    const t = s.tiles[0];
    if (s.level.songId && ac && s.channel && s.level.buffer) {
      // Audio-Stelle 0 liegt bei A; Feld 0 liegt im Lied bei „offset“ – mindestens 4 Schläge Vorlauf zum Zuschauen
      const off = s.level.offset, A = Sound.now() + 0.4 + Math.max(0, 4 * t.d - off);
      // Ton-Abgleich: Lautsprecher-Verzögerung + Feinabgleich für eigene Lieder (alle / dieses Lied), in ms
      const set = Settings.get(), sync = ((set.latency || 0) + (set.syncSong || 0) + ((s.level.meta && s.level.meta.offset) || 0)) / 1000;
      s.t0 = A + off + sync;
      const src = ac.createBufferSource();
      src.buffer = s.level.buffer; src.playbackRate.value = s.level.rate || 1; src.connect(s.channel); src.start(A);
      s.src = src;
      for (let k = 1; k <= 4; k++) { const at = s.t0 - k * t.d; if (at > Sound.now() + 0.05) Sound.tone({ freq: k === 4 ? 1320 : 990, dur: 0.035, type: 'square', vol: 0.05, at, dest: s.channel }); }
    } else {
      if (ac && s.channel && typeof OrbitMusic !== 'undefined') s.music = OrbitMusic.create(ac, s.channel, s.styleId);
      s.t0 = Sound.now() + 0.35 + 4 * t.d;
    }
    s.nextStep = -4;
    s.running = true; s.over = false; s.paused = false;
    App.setKeyHandler(onKey);
    if (!ac) s.noAudio = true;
  }
  const gt = () => Sound.now() - s.t0;

  // ---------- Musik (vorausplanen, ~0,25 s, in Sechzehnteln) ----------
  function schedule() {
    if (!s.music) return;
    const now = gt(), last = s.tiles[s.tiles.length - 1];
    while (true) {
      const b = s.nextStep;
      if (b > last.B + 0.01) break;   // ab dem Ziel spielt der Schluss-Akkord
      const tb = b < 0 ? s.tiles[0].T + b * s.tiles[0].d : timeAtBeat(s.tiles, b);
      if (tb > now + 0.25) break;
      s.nextStep = Math.round((b + 0.25) * 4) / 4;
      if (tb < now - 0.05) continue;
      const spb = b < 0 ? s.tiles[0].d : s.tiles[tileAtBeat(b)].d;
      s.music.step(b, s.t0 + tb, spb, { count: b < 0 });
    }
  }
  function tileAtBeat(b) { for (let k = s.tiles.length - 1; k >= 0; k--) if (s.tiles[k].B <= b) return k; return 0; }

  // ---------- Position des kreisenden Planeten ----------
  function angleAt(t) {
    const p = s.tiles[s.cur];
    return p.inDir + 180 + p.sign * (t - p.T) / p.d * 180;
  }
  function orbiterPos(t) {
    const p = s.tiles[s.cur], a = angleAt(t) * RAD;
    return { x: p.x + Math.cos(a), y: p.y + Math.sin(a) };
  }

  // ---------- Eingabe ----------
  // Zeitfenster vor dem Feld: nicht größer als die halbe Strecke (sonst wäre es bei schnellen Folgen mehrdeutig).
  // Nach dem Feld: großzügig – wer spät drückt, rastet trotzdem ein, das nächste Feld kommt dann einfach früher.
  function windows(k) {
    const win = WIN[cfg.diff] || WIN.normal, tile = s.tiles[k], nx = s.tiles[k + 1];
    const prevGap = tile.T - s.tiles[s.cur].T, nextGap = nx ? nx.T - tile.T : 1;
    return { win, early: Math.min(win[2], prevGap * 0.55), late: Math.max(win[1], Math.min(win[2] + 0.07, nextGap * 0.5)) };
  }
  function onKey(key) {
    if (!s || s.over) return;
    if (key === 'Escape') { if (s.running && !s.finished) pause(!s.paused || !!s.countdown); return; }
    if (s.failWait) return;
    if (!s.running || s.paused || s.finished) return;
    const k = s.cur + 1, tile = s.tiles[k];
    if (!tile) return;
    const t = gt(), dt = t - tile.T;
    const { win, early } = windows(k);
    const want = tile.key;
    KeyStats.key('orbit', want, key);
    if (dt < -early && s.cur === 0) { float(s.tiles[k], 'gleich geht es los', '#8fd3ff', 0.8); return; }   // Mitklopfen beim Einzählen zählt nicht
    if (dt < -early) { // viel zu früh
      s.counts.stray++; s.attempt.stray++;
      if (Play.hit(false)) return;
      float(s.tiles[k], 'zu früh', '#ff9f43', 0.8);
      // v2.2: jeder Druck außerhalb eines Zeitfensters kostet ein Herz (locker: nur der Hinweis)
      if (cfg.diff !== 'easy') { s.combo = 0; s.regain = 0; if (typeof Sound !== 'undefined') Sound.error(); loseLife(); }
      return;
    }
    if (key.toLowerCase() !== want) {
      s.counts.wrong++; s.attempt.wrong++;
      if (Play.hit(false)) return;
      s.problems[want] = (s.problems[want] || 0) + 1;
      if (cfg.kb) keyboard.flash(key, false);
      float(s.tiles[k], `${key} ≠ ${want}`, '#ff5d73', 0.9);
      s.combo = 0;
      if (typeof Sound !== 'undefined') Sound.error();
      return;
    }
    Play.hit(true);
    if (cfg.kb) keyboard.flash(key, true);
    const a = Math.abs(dt);
    let j;
    if (a <= win[0]) j = 'perfect';
    else if (a <= win[1]) j = dt < 0 ? 'early' : 'late';
    else j = dt < 0 ? 'vearly' : 'vlate';
    land(k, j, t);
  }
  const JUDGE = {
    perfect: ['Perfekt!', '#06d6a0', 1, 300], early: ['Früh', '#ffd166', 0.75, 200], late: ['Spät', '#ffd166', 0.75, 200],
    vearly: ['Sehr früh', '#ff9f43', 0.45, 100], vlate: ['Sehr spät', '#ff9f43', 0.45, 100]
  };
  function land(k, j, t) {
    const J = JUDGE[j];
    s.counts[j]++;
    s.judged[k] = j;
    s.cur = k;
    s.attempt.sum += J[2]; s.attempt.hits++;
    s.combo++; s.maxCombo = Math.max(s.maxCombo, s.combo);
    s.score += Math.round(J[3] * (1 + Math.min(s.combo, 50) / 25));
    if (s.music) s.music.hit(s.tiles[k].B, Sound.now(), j === 'perfect');
    if (j === 'perfect' && typeof ThemeFX !== 'undefined' && s.combo % 8 === 0) ThemeFX.correct();
    if (++s.regain >= 16 && s.lives < s.maxLives && cfg.diff !== 'hard') { s.regain = 0; s.lives++; float(s.tiles[k], '💖 +1', '#ff7ab6', 1.1, -0.9); }
    float(s.tiles[k], J[0], J[1], 0.9);
    const m = s.tiles[k].mod;
    if (m) float(s.tiles[k], MODS[m].icon + ' ' + MODS[m].tip, MODS[m].col, 1.5, 0.75);
    s.burst = { x: s.tiles[k].x, y: s.tiles[k].y, t: gt(), col: J[1] };
    if (k === s.tiles.length - 1) levelDone();
    showTarget(); hud();
  }
  // v23: verpasst → Extra-Runde. Der Planet kreist weiter (360° = 2 Schläge) und kommt
  // wieder am selben Feld vorbei; alle folgenden Felder rücken um diese 2 Schläge nach hinten.
  function extraRound() {
    const p = s.tiles[s.cur], k = s.cur + 1, tile = s.tiles[k];
    for (let j = k; j < s.tiles.length; j++) { s.tiles[j].B += 2; s.tiles[j].T += 2 * p.d; }
    s.counts.miss++; s.attempt.miss++;
    s.problems[tile.key] = (s.problems[tile.key] || 0) + 1;
    s.combo = 0; s.regain = 0;
    s.extraFlash = performance.now();
    float(p, '↻ Extra-Runde', '#ffd166', 1.3, 0.2);
    if (cfg.diff === 'hard') { fail(); return; }
    loseLife();
    hud();
  }
  // v2.4: eigenes Lied – verpasst: Fehler zählen, der Planet rastet trotzdem ein (das Lied läuft weiter)
  function skipTile() {
    const k = s.cur + 1, tile = s.tiles[k];
    s.counts.miss++; s.attempt.miss++;
    s.problems[tile.key] = (s.problems[tile.key] || 0) + 1;
    s.combo = 0; s.regain = 0;
    s.judged[k] = 'miss'; s.cur = k;
    float(tile, 'verpasst', '#ff9f43', 0.9);
    if (k === s.tiles.length - 1) { levelDone(); showTarget(); hud(); return; }
    if (cfg.diff === 'hard') { fail(); return; }
    loseLife();
    showTarget(); hud();
  }
  function loseLife() {
    if (cfg.diff === 'easy') return;
    s.lives--; s.attempt.lost++;
    // v23: keine Kometen o. Ä. bei jedem Herz – Effekte gibt es erst, wenn alle Herzen weg sind
    if (s.lives <= 0) fail();
    hud();
  }
  // Für die Schritt-für-Schritt-Anleitung (js/tour.js): Welche Taste ist dran, und wo steht sie?
  Play.peek.orbit = () => {
    if (!s || s.over || !s.running || s.finished || s.failWait) return null;
    const n = s.tiles[s.cur + 1]; if (!n || !s.geo) return null;
    const c = s.counts, z = s.geo.U * 1.1;
    return { key: n.key, ready: n.T - gt() < 0.03, hits: c.perfect + c.early + c.late + c.vearly + c.vlate, rect: Play.spot(canvas, s.geo.x(n.x) - z / 2, s.geo.y(n.y) - z / 2, z, z) };
  };
  function showTarget() {
    const n = s.tiles[s.cur + 1];
    const key = n ? n.key : '';
    if (cfg.kb && keyboard) keyboard.setTarget(key);
    if (cfg.finger) $('orbit-finger').innerHTML = key ? fingerHintHTML(key) : '🌀 Ziel erreicht!';
  }

  // ---------- Schweben-Texte ----------
  function float(tile, text, col, dur = 0.9, dy = 0) { s.fx.push({ x: tile.x, y: tile.y, text, col, t: performance.now(), dur: dur * 1000, dy }); if (s.fx.length > 30) s.fx.shift(); }

  // ---------- Fehlschlag / Neustart ----------
  function fail(title, text) {
    s.running = false; s.failWait = true; s.fails++;
    const t = gt(), o = orbiterPos(t), p = s.tiles[s.cur];
    s.shatter = []; for (let i = 0; i < 46; i++) { const a = Math.random() * TAU, v = 0.6 + Math.random() * 2.2; s.shatter.push({ x: i % 2 ? o.x : p.x, y: i % 2 ? o.y : p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: i % 2 ? '#4cc9f0' : '#ff5d73', t0: performance.now() }); }
    stopMusic(0.4);
    Sound.error();
    setTimeout(() => { if (s && !s.over) Sound.gameover(); }, 200);   // löst einmal den Effekt des Hintergrunds aus
    const pct = Math.round(s.cur / (s.tiles.length - 1) * 100);
    App.showOverlay('orbit', '💥 ' + (title || 'Die Planeten sind zersprungen!'),
      `<p class="orb-pct"><b>${pct} %</b> geschafft</p>${text ? `<p>${text}</p>` : ''}<p>„Nochmal“ bringt dich ins Spielmenü – dort kannst du das Level neu starten (oder die Tasten ändern).</p>`,
      () => finish(true, 'menu'), () => finish(true), '↻ Nochmal (Spielmenü)', 'Auswertung');
  }

  // ---------- Level geschafft ----------
  function levelDone() {
    s.finished = true;
    const a = s.attempt, n = s.tiles.length - 1;
    // Falsche Tasten und Drücken neben dem Takt zählen mit: ⭐⭐⭐ nur mit mindestens 90 % Treffern
    const rate = n ? a.sum / (n + a.miss * 0.5 + (a.wrong + a.stray) * 0.25) : 1, share = a.hits / Math.max(1, a.hits + a.miss + a.wrong + a.stray);
    const stars = rate >= 0.9 && share >= 0.9 && !a.lost && !a.miss ? 3 : rate >= 0.72 && share >= 0.7 ? 2 : 1;
    const lv = s.level;
    if (share < 0.4) { s.finished = false; fail('Zu viele Tasten neben dem Takt', 'Mehr als die Hälfte deiner Tasten war daneben. Drück nur einmal, wenn der Ring so groß ist wie das Feld.'); return; }
    s.done.push({ no: lv.no, name: lv.name, stars, rate });
    if (lv.no) {
      const prog = Store.get('orbit_progress', {});
      const old = prog[lv.no];
      if (!old || old.stars < stars) prog[lv.no] = { stars, date: new Date().toISOString() };
      Store.set('orbit_progress', prog);
    } else if (lv.songId) {   // v2.4: Sterne für eigene Lieder (eigene Liste, stört die Level nicht)
      const prog = songProg(), old = prog[lv.songId] || {}, sp = Math.round((lv.rate || 1) * 100);
      const e = prog[lv.songId] = Object.assign({ stars: 0, max: 100, best: {} }, old);
      if (e.stars < stars) { e.stars = stars; e.date = new Date().toISOString(); }
      e.best = Object.assign({}, e.best); if ((e.best[sp] || 0) < stars) e.best[sp] = stars;
      // v2.5: nächste Tempo-Stufe frei?
      const nx = SPEEDS[SPEEDS.indexOf(e.max) + 1];
      if (stars >= 2 && sp >= e.max && nx) { e.max = nx; s.speedUnlocked = nx; }
      e.topSpeed = Math.max(e.topSpeed || 0, sp);
      Store.set('orbit_songprog', prog);
    }
    const last = s.tiles[s.tiles.length - 1];
    if (s.music) s.music.outro(last.B, s.t0 + last.T, last.d);
    else Sound.level();
    if (s.src) setTimeout(() => stopMusic(1.5), 600);
    setTimeout(() => stopMusic(1.2), 2200);
    // v24: Nach jedem Level ist die Runde vorbei (eigene Auswertung, Punkte starten im nächsten Level bei 0)
    const next = lv.no && LEVELS[lv.no];
    s.nextLevel = next || null;
    setTimeout(() => {
      if (!s || s.over) return;
      App.showOverlay('orbit', `🌀 ${lv.no ? 'Level ' + lv.no : lv.songId ? 'Lied' : 'Strecke'} geschafft!`,
        `<p class="orb-stars">${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)}</p><p>${Math.round(rate * 100)} % Rhythmus-Wertung · ${a.hits} Treffer${a.miss ? ` · ${a.miss} ${lv.songId ? 'verpasst' : 'Extra-Runden'}` : ''}${a.wrong ? ` · ${a.wrong} falsche Tasten` : ''}</p>
         ${s.speedUnlocked ? `<p>⚡ Neue Tempo-Stufe frei: <b>${s.speedUnlocked} %</b> – wähle sie im Spielmenü unter „Tempo des Lieds“.</p>` : ''}
         ${next ? `<p>🔓 Freigeschaltet: <b>${next.world.icon} ${next.no}. ${escapeHTML(next.name)}</b> (${next.bpm} BPM) – starte es im Spielmenü.</p>` : lv.no ? '<p>🎉 Das war das letzte Level!</p>' : ''}`,
        () => finish(false), next ? () => finish(false, 'next') : () => finish(false, 'menu'), 'Auswertung ▶', next ? `Level ${next.no} im Spielmenü` : 'Zum Spielmenü');
    }, 900);
  }

  // ---------- Pause ----------
  function pause(on) {
    if (!s || s.over || !s.running || s.failWait) return;
    if (on && (!s.paused || s.countdown)) {
      s.paused = true; clearInterval(s.cdTimer); s.countdown = null;
      Sound.hold();
      App.showOverlay('orbit', '⏸️ Pause', 'Musik und Planeten stehen still. Weiter mit Esc oder dem Knopf – es gibt einen Countdown von 3 Sekunden.',
        () => pause(false), () => finish(true));
    } else if (!on && s.paused && !s.countdown) {
      App.hideOverlay('orbit');
      s.countdown = 3;
      s.cdTimer = setInterval(() => {
        if (!s || s.over) return clearInterval(s && s.cdTimer);
        if (--s.countdown <= 0) { clearInterval(s.cdTimer); s.countdown = null; s.paused = false; Sound.release(); }
      }, 1000);
    }
  }

  // ---------- Hauptschleife ----------
  function loop() {
    raf = requestAnimationFrame(loop);
    if (!s || !canvas) return;
    if (W === 0) resize();
    const t = s.t0 ? gt() : -1;
    if (s.running && !s.paused && !s.finished) {
      schedule();
      // verpasst? (Zeitfenster vorbei) → Extra-Runde
      const k = s.cur + 1, tile = s.tiles[k];
      if (tile && t > tile.T + windows(k).late) { if (s.level.songId) skipTile(); else extraRound(); }
      const frac = s.cur / (s.tiles.length - 1);
      if (s.level) App.setLevel('orbit', s.level.no || s.level.badge || '✏️', frac, `${s.level.world.icon} ${s.level.name} · ${Math.round(frac * 100)} %`);
    }
    draw(t);
  }

  function tileColors(q, i, cur, P) {
    const done = i <= cur, M = q.mod && MODS[q.mod];
    // v24: offene Felder tragen die Farbe ihrer Taste (wie auf der Bildschirm-Tastatur)
    const kc = q.key && s && s.kc ? s.kc[q.key] : null;
    let fill = done ? (P.done === 'rainbow' ? `hsl(${(i * 37) % 360},85%,68%)` : P.done) : kc ? kc.col : P.tile, edge = P.edge;
    let text = done ? '#ffffff' : kc ? kc.text : P.text;
    if (kc && !done) edge = kc.second ? '#ffffff' : shade(kc.col, -0.35);
    if (M) { if (!kc || done) fill = done ? M.col : mix(P.tile, M.col, 0.55); edge = M.col; if (!kc) text = '#ffffff'; }
    return { fill, edge, done, text, kc };
  }
  function mix(a, b, k) {
    const h = c => { const m = /^#?([\da-f]{6})$/i.exec(c); return m ? [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16)) : null; };
    const A = h(a), B = h(b);
    if (!A || !B) return b;
    return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`;
  }

  function draw(t) {
    const tiles = s.tiles, cur = Math.min(s.cur, tiles.length - 1), P = palette(s.skin);
    // Kamera: folgt dem Drehpunkt weich und schaut etwas nach vorn; schneller = etwas weiter weg
    const ahead = tiles.slice(cur, cur + 6);
    const ax = ahead.reduce((a, q) => a + q.x, 0) / ahead.length, ay = ahead.reduce((a, q) => a + q.y, 0) / ahead.length;
    const p = tiles[cur];
    const tx = p.x + (ax - p.x) * 0.55, ty = p.y + (ay - p.y) * 0.55;
    const speedZoom = Math.max(0.72, Math.min(1.08, Math.pow(p.d / 0.66, 0.35)));
    const cam = s.cam;
    cam.x += (tx - cam.x) * 0.08; cam.y += (ty - cam.y) * 0.08; cam.z += (speedZoom - cam.z) * 0.04;
    const U = Math.max(46, Math.min(W, H * 1.4) / 9.5) * cam.z;   // Pixel pro Feld
    // v2.7: kräftiger Drop im eigenen Lied → die Strecke wackelt kurz (kein Blitzen; aus bei „Animationen aus“ oder per Schalter)
    let ox = 0, oy = 0;
    if (s.level.shakes && s.running && !s.paused && cfg.shake !== false && !(typeof Settings !== 'undefined' && Settings.motionOff())) {
      const g = gt();
      for (const k of s.level.shakes) { const dt = g - k.t; if (dt >= 0 && dt < 0.7) { const f = (1 - dt / 0.7) ** 2 * k.amp * U * 0.12; ox += Math.sin(dt * 71) * f; oy += Math.cos(dt * 53) * f; } }
    }
    const sx = x => W / 2 + (x - cam.x) * U + ox, sy = y => H / 2 + (y - cam.y) * U + oy;
    s.geo = { x: sx, y: sy, U };
    const time = performance.now() / 1000;
    drawBg(ctx, W, H, s.skin, time, cam.x * U * 0.05, cam.y * U * 0.05);
    // Weg-Linie
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = P.path; ctx.lineWidth = U * 0.5;
    ctx.beginPath();
    const vis = q => { const X = sx(q.x), Y = sy(q.y); return X > -U && X < W + U && Y > -U && Y < H + U; };
    tiles.forEach((q, i) => { if (i === 0) ctx.moveTo(sx(q.x), sy(q.y)); else ctx.lineTo(sx(q.x), sy(q.y)); });
    ctx.stroke();
    const next = !s.finished ? tiles[cur + 1] : null;
    const pl = s.pl || ['c-blue', 'c-red'], oid = pl[cur % 2 === 0 ? 0 : 1], pid = pl[cur % 2 === 0 ? 1 : 0];
    // Ziel-Linien in der Planetenfarbe (zu helle/dunkle Farben gut sichtbar machen)
    const visC = c => ['#f4f6ff', '#ffffff', '#e8f0ff', '#e0e0ff', '#e8e0d0', '#c8c8c8'].includes(c) ? (P.dark ? '#ffffff' : '#5a6a8a') : ['#1a1a1a', '#2a2e44'].includes(c) ? (P.dark ? '#9aa8ff' : '#2a2e44') : c;
    const ocol = visC(OrbitPlanets.col(oid));
    // Felder
    tiles.forEach((q, i) => {
      if (!vis(q)) return;
      const sz = U * q.size;
      const X = sx(q.x), Y = sy(q.y), C = tileColors(q, i, cur, P);
      const far = i > cur + 1 ? Math.min(0.45, (i - cur - 1) * 0.06) : 0;   // weiter entfernte Felder etwas blasser
      ctx.save(); ctx.translate(X, Y);
      ctx.rotate(mod(q.inDir, 90) * RAD);
      ctx.globalAlpha = 1 - far;
      ctx.fillStyle = C.fill; ctx.strokeStyle = C.edge; ctx.lineWidth = Math.max(1.5, U * (q.mod ? 0.07 : 0.04));
      roundRect(ctx, -sz / 2, -sz / 2, sz, sz, sz * 0.18); ctx.fill(); ctx.stroke();
      if (q.mod && !C.done) {   // Sonderfeld: zweiter Rand, gut erkennbar
        ctx.setLineDash([sz * 0.12, sz * 0.08]); ctx.lineWidth = Math.max(1.2, U * 0.03); ctx.strokeStyle = '#ffffff';
        roundRect(ctx, -sz / 2 + U * 0.07, -sz / 2 + U * 0.07, sz - U * 0.14, sz - U * 0.14, sz * 0.12); ctx.stroke(); ctx.setLineDash([]);
      }
      if (q === next) {   // nächstes Feld leuchtet
        ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = 0.6 + 0.4 * Math.sin(time * 8); ctx.lineWidth = Math.max(2.5, U * 0.07);
        roundRect(ctx, -sz / 2 - 3, -sz / 2 - 3, sz + 6, sz + 6, sz * 0.2); ctx.stroke();
      }
      ctx.restore();
      ctx.globalAlpha = 1 - far;
      // Buchstabe (immer aufrecht)
      if (q.key) {
        ctx.font = `700 ${Math.round(U * (q === next ? 0.52 : 0.42))}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const light = C.text === '#ffffff';
        if (light) { ctx.lineWidth = Math.max(2, U * 0.05); ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.strokeText(q.key, X, Y + U * 0.02); }
        ctx.fillStyle = C.text;
        if (i < cur) ctx.globalAlpha = 0.55;
        ctx.fillText(q.key, X, Y + U * 0.02);
      }
      ctx.globalAlpha = 1;
      if (q.mod && MODS[q.mod]) {   // Symbol im Kreis oben rechts
        const bx = X + sz * 0.42, by = Y - sz * 0.42, br = U * 0.17;
        ctx.fillStyle = MODS[q.mod].col; ctx.beginPath(); ctx.arc(bx, by, br, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
        ctx.font = `700 ${Math.round(U * 0.2)}px ${FONT}`; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(MODS[q.mod].icon, bx, by + 1);
      }
      if (q.end) {   // Ziel-Portal
        for (let r = 0; r < 3; r++) { ctx.strokeStyle = `hsla(${(time * 90 + r * 60) % 360},90%,65%,.9)`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(X, Y, sz * (0.2 + r * 0.12) * (1 + 0.08 * Math.sin(time * 4 + r)), time * (r + 1), time * (r + 1) + 4.4); ctx.stroke(); }
      }
    });
    // Treffer-Ring
    if (s.burst) { const k = (gt() - s.burst.t) / 0.35; if (k >= 0 && k < 1) { ctx.strokeStyle = s.burst.col; ctx.globalAlpha = 1 - k; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(sx(s.burst.x), sy(s.burst.y), U * (0.4 + k * 0.5), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; } }
    // Planeten
    if (s.shatter) {
      const now = performance.now();
      for (const q of s.shatter) { const k = (now - q.t0) / 1000; if (k > 1.6) continue; ctx.globalAlpha = Math.max(0, 1 - k / 1.6); ctx.fillStyle = q.c; ctx.beginPath(); ctx.arc(sx(q.x + q.vx * k), sy(q.y + q.vy * k + 0.6 * k * k), U * 0.05, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
    } else {
      const piv = { x: p.x, y: p.y };
      let orb = piv;
      if (s.t0 && !s.finished) orb = orbiterPos(t);
      // v23: Wegweiser – gestrichelter Bogen bis zum nächsten Feld und ein schrumpfender Ring
      if (next && s.t0 && s.running) {
        const until = next.T - t, a0 = angleAt(t) * RAD, a1 = angleAt(next.T) * RAD;
        const span = Math.min(next.T - p.T, 2 * p.d);
        if (until > 0) {
          ctx.save(); ctx.setLineDash([U * 0.08, U * 0.1]); ctx.lineWidth = Math.max(2, U * 0.045); ctx.strokeStyle = ocol; ctx.globalAlpha = 0.75;
          ctx.beginPath(); ctx.arc(sx(piv.x), sy(piv.y), U, a0, a1, p.sign < 0); ctx.stroke(); ctx.restore();
          // kleiner Pfeil am Ende des Bogens
          const ex = sx(piv.x + Math.cos(a1)), ey = sy(piv.y + Math.sin(a1)), tang = a1 + p.sign * Math.PI / 2;
          ctx.fillStyle = ocol; ctx.globalAlpha = 0.85; ctx.beginPath();
          ctx.moveTo(ex + Math.cos(tang) * U * 0.16, ey + Math.sin(tang) * U * 0.16);
          ctx.lineTo(ex + Math.cos(tang + 2.5) * U * 0.12, ey + Math.sin(tang + 2.5) * U * 0.12);
          ctx.lineTo(ex + Math.cos(tang - 2.5) * U * 0.12, ey + Math.sin(tang - 2.5) * U * 0.12);
          ctx.fill(); ctx.globalAlpha = 1;
        }
        const k = until / span;
        if (k < 1 && k > -0.6) {
          const base = U * next.size * 0.62;
          ctx.strokeStyle = k < 0 ? '#ffd166' : ocol; ctx.lineWidth = Math.max(2.5, U * 0.06);
          ctx.globalAlpha = k < 0 ? 0.6 : Math.min(1, 0.35 + (1 - k) * 0.7);
          ctx.beginPath(); ctx.arc(sx(next.x), sy(next.y), base * (1 + Math.max(0, k) * 1.6), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
        }
      }
      // Schweif
      s.trail.push({ x: orb.x, y: orb.y }); if (s.trail.length > 16) s.trail.shift();
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = Math.max(1.5, U * 0.03);
      ctx.beginPath(); ctx.moveTo(sx(piv.x), sy(piv.y)); ctx.lineTo(sx(orb.x), sy(orb.y)); ctx.stroke();
      s.trail.forEach((q, i) => { ctx.globalAlpha = (i / s.trail.length) * 0.45; ctx.fillStyle = ocol; ctx.beginPath(); ctx.arc(sx(q.x), sy(q.y), U * 0.17 * (i / s.trail.length), 0, TAU); ctx.fill(); });
      ctx.globalAlpha = 1;
      OrbitPlanets.draw(ctx, pid, sx(piv.x), sy(piv.y), U * 0.2, time);
      if (!s.finished) OrbitPlanets.draw(ctx, oid, sx(orb.x), sy(orb.y), U * 0.2, time);
    }
    // Schweben-Texte
    const now = performance.now();
    s.fx = s.fx.filter(f => now - f.t < f.dur);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const f of s.fx) {
      const k = (now - f.t) / f.dur;
      ctx.globalAlpha = 1 - k * k;
      ctx.font = `700 ${Math.round(U * 0.3)}px ${FONT}`;
      const X = sx(f.x), Y = sy(f.y) - U * (0.65 + f.dy) - k * U * 0.4;
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.strokeText(f.text, X, Y);
      ctx.fillStyle = f.col; ctx.fillText(f.text, X, Y);
    }
    ctx.globalAlpha = 1;
    // Hinweis auf das nächste Sonderfeld (oben) und Farb-Legende (unten links)
    if (next && next.mod && s.running) banner(`Nächstes Feld: ${MODS[next.mod].icon} ${MODS[next.mod].tip}`, MODS[next.mod].col);
    else if (s.extraFlash && now - s.extraFlash < 1600) banner('↻ Extra-Runde – gleich nochmal!', '#ffb020');
    legend();
    // Einzählen / Countdown
    const p0 = tiles[0];
    if (s.running && t < p0.T && t > p0.T - 4 * p0.d - 0.4) {
      const n = Math.max(1, Math.min(4, Math.ceil((p0.T - t) / p0.d)));
      big(String(5 - n), 'rgba(255,255,255,.9)');
    }
    if (s.paused && s.countdown) big(String(s.countdown), '#ffffff');
  }
  function banner(text, col) {
    ctx.font = `700 ${Math.round(Math.max(14, Math.min(22, W / 40)))}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(text).width + 30, h = 34, x = W / 2 - w / 2, y = 12;
    ctx.fillStyle = 'rgba(0,0,0,.55)'; roundRect(ctx, x, y, w, h, 17); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillText(text, W / 2, y + h / 2 + 1);
  }
  function keyLegend() {
    if (!s.kc) return;
    ctx.font = `700 15px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const ks = Object.keys(s.kc); let x = W - 10 - ks.length * 34; const y = H - 22;
    for (const k of ks) { ctx.fillStyle = s.kc[k].col; roundRect(ctx, x, y - 14, 28, 28, 7); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.fillStyle = s.kc[k].text; ctx.fillText(k, x + 14, y + 1); x += 34; }
  }
  function legend() {
    keyLegend();
    if (!s.mods || !s.mods.length) return;
    const items = Object.values(MODS).filter((m, i, a) => s.mods.includes(m.short) && a.findIndex(x => x.short === m.short) === i);
    ctx.font = `600 13px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    let x = 10; const y = H - 22;
    for (const m of items) {
      const label = `${m.icon} ${m.short}`, w = ctx.measureText(label).width + 26;
      ctx.fillStyle = 'rgba(0,0,0,.5)'; roundRect(ctx, x, y - 12, w, 24, 12); ctx.fill();
      ctx.fillStyle = m.col; ctx.beginPath(); ctx.arc(x + 11, y, 5, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(label, x + 20, y + 1);
      x += w + 6;
    }
  }
  function big(txt, col) {
    ctx.font = `800 ${Math.round(Math.min(W, H) * 0.2)}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.strokeText(txt, W / 2, H * 0.2); ctx.fillStyle = col; ctx.fillText(txt, W / 2, H * 0.2);
  }
  function roundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  function hud() {
    if (!s) return;
    $('oh-score').textContent = s.score.toLocaleString('de-DE');
    $('oh-combo').textContent = s.combo;
    const c = s.counts, hits = c.perfect + c.early + c.late + c.vearly + c.vlate, tot = hits + c.miss + c.wrong + c.stray;
    $('oh-acc').textContent = tot ? Genau.text(Genau.of(hits, tot)) : '–';
    $('oh-lives').textContent = cfg.diff === 'easy' ? '🌱 ∞' : App.livesText(s.lives, s.maxLives);
  }

  // ---------- Auswertung ----------
  function toMenu(levelNo) {
    if (levelNo) { const st = Store.get('setup_orbit', {}); st.level = String(levelNo); Store.set('setup_orbit', st); }
    if (typeof Games !== 'undefined') Games.open('orbit'); else App.show('home');
  }
  function finish(aborted, then) {
    if (!s || s.over) return;
    s.over = true; s.running = false;
    cancelAnimationFrame(raf);
    clearInterval(s.cdTimer);
    stopMusic(0.2);
    Sound.release();
    App.hideOverlay('orbit');
    App.setKeyHandler(null);
    const c = s.counts, hits = c.perfect + c.early + c.late + c.vearly + c.vlate, tot = hits + c.miss + c.wrong + c.stray;
    const acc = Genau.of(hits, tot);
    const sec = (performance.now() - s.startedAt) / 1000;
    const best = s.done.reduce((a, d) => Math.max(a, d.no || 0), 0);
    const stars = s.done.reduce((a, d) => a + d.stars, 0);
    const levels = s.done.map(d => `${d.no ? d.no + '. ' : ''}${d.name} ${'⭐'.repeat(d.stars)}`).join(', ');
    Results.show({
      mode: 'orbit', aborted: aborted && !s.done.length,
      title: s.done.length ? `${s.done.length} Level geschafft! 🪐` : (aborted ? 'Planeten-Tanz beendet' : 'Planeten-Tanz'),
      detail: s.level.songId ? `🎧 ${s.level.name}` : s.done.length ? (best ? `bis Level ${best}` : 'eigene Strecke') : (s.level.no ? `Level ${s.level.no}` : 'eigene Strecke'),
      stats: [['Punkte', s.score, 'score'], ['Treffer', Genau.text(acc), 'acc'], ['Level geschafft', s.done.length],
        ['Perfekt', c.perfect], ['Früh / Spät', `${c.early} / ${c.late}`], ['Sehr früh / sehr spät', `${c.vearly} / ${c.vlate}`],
        [s.level.songId ? 'Verpasst' : 'Extra-Runden (verpasst)', c.miss], ['Falsche Taste', c.wrong], ['Viel zu früh gedrückt', c.stray], ['Beste Kombo', s.maxCombo],
        ['Sterne gesammelt', stars], ['Zersprungen', s.fails + '×']],
      metrics: { score: s.score, acc, level: best },
      // Selbst gebaute Strecken zählen nicht für den Bestwert (sonst gewinnt, wer die leichteste Strecke baut)
      extra: Object.assign({ level: best, keys: hits, perfect: c.perfect, stars, levels: s.done.length }, !s.level.no && !s.level.songId ? { easy: true, own: true } : {}),
      problems: Results.problemList(s.problems, n => n + '× verpasst oder falsch'),
      settings: cfg.summary.concat([['Geschaffte Level', levels || '–'], ['Musik', s.level.songId ? SongLib.creditOf(s.level.meta) : `„${STYLES[s.styleId] || 'Sonnenaufgang'}“ – im Browser erzeugt (TippFit)`]]),
      seconds: sec,
      again: () => toMenu(),
      next: s.nextLevel ? { label: `▶ Level ${s.nextLevel.no}: ${s.nextLevel.name}`, fn: () => toMenu(s.nextLevel.no) } : null
    });
    if (then === 'menu') toMenu();
    else if (then === 'next') toMenu(s.nextLevel && s.nextLevel.no);
  }

  // ---------- Vorschau für den Shop ----------
  if (typeof Cosmetics !== 'undefined') Cosmetics.preview.orbit = (c, w, h, skin, t = 3) => {
    const P = drawBg(c, w, h, skin, t);
    const tiles = build(LEVELS[4], {}).slice(0, 12);
    const U = Math.min(w, h) / 5, ox = w / 2 - tiles[3].x * U, oy = h / 2 - tiles[3].y * U;
    c.strokeStyle = P.path; c.lineWidth = U * 0.5; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
    tiles.forEach((q, i) => i ? c.lineTo(ox + q.x * U, oy + q.y * U) : c.moveTo(ox + q.x * U, oy + q.y * U)); c.stroke();
    tiles.forEach((q, i) => {
      const X = ox + q.x * U, Y = oy + q.y * U, sz = U * 0.86;
      c.fillStyle = i <= 3 ? (P.done === 'rainbow' ? `hsl(${i * 37},85%,68%)` : P.done) : P.tile; c.strokeStyle = P.edge; c.lineWidth = 2;
      roundRect(c, X - sz / 2, Y - sz / 2, sz, sz, sz * 0.18); c.fill(); c.stroke();
      if (q.key) { c.fillStyle = i <= 3 ? '#fff' : P.text; c.font = `700 ${Math.round(U * 0.42)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(q.key, X, Y); }
    });
    const a = t * 2, p = tiles[3];
    const dot = (x, y, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, U * 0.2, 0, TAU); c.fill(); };
    dot(ox + p.x * U, oy + p.y * U, '#ff5d73'); dot(ox + (p.x + Math.cos(a)) * U, oy + (p.y + Math.sin(a)) * U, '#4cc9f0');
  };

  App.registerPause('orbit', { pause() { pause(true); }, resume() { pause(false); } });
  App.onLeave('orbit', () => {
    loadTok = null;
    if (s && !s.over) { s.over = true; s.running = false; cancelAnimationFrame(raf); clearInterval(s.cdTimer); stopMusic(0.1); Sound.release(); }
  });
  // Probefahrt aus dem Baukasten
  function play(level, config) { start(Object.assign({}, config || Store.get('setup_orbit', {}), { level, summary: [['Strecke', level.name]] })); }
  // nur für automatische Tests
  window.__orbitState = () => s;

  return { songLevel, LEVELS, WORLDS, MODS, STYLES, BEATS, PATTERNS, build, timeAtBeat, parseCustom, cleanTrack, trackLevel, tracks, storeTracks, saveTrack, deleteTrack, MAX_STEPS, keySet, play,
    drawBg, palette, roundRect, levelCount: () => LEVELS.length, SKIN_IDS: Object.keys(SK) };
})();
