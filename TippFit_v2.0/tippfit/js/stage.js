// =====================================================================
// v3.1: BÜHNE FÜR DAS TIPP-ABENTEUER
// Zu jeder Szene gehört ein eigenes Bild: ein Ort (js/stageplaces.js), eine Stimmung und Figuren (js/stagefigures.js).
// Welche Szene was zeigt, steht in js/stagemap.js. Alles ist gemalt (Canvas), keine Bilder, keine Emojis.
//
// Maße: Die Bühne ist 100 Einheiten hoch, x = 0 ist die Mitte, breiter Bildschirm = mehr zu sehen (V.w = halbe Breite).
// Unter der Bühne geht der Boden bis V.b weiter (dort liegt das Buch darüber).
// Ablauf je Bild: Ort (einmal gemalt, dann gemerkt) → Figuren → Stimmung mit Lichtern (gemerkt) → Bewegtes (Schnee, Funken …)
// =====================================================================
const Stage = (() => {
  const TAU = Math.PI * 2, PLACES = {}, FIG = {}, MAP = {};
  const V = { c: null, w: 100, b: 100, t: 0, mood: 'tag', still: false, lights: [], live: false };
  let c = null;
  const rnd = (i, s = 0) => { const v = Math.sin((i + 1) * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

  // ---------- Malwerkzeug (Farbe f = Farbe oder Verlauf) ----------
  const K = {
    rnd, V,
    R(x, y, w, h, f, r = 0) { c.fillStyle = f; c.beginPath(); if (r) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); c.fill(); },
    E(x, y, rx, ry, f, rot = 0) { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry === undefined ? rx : ry), rot, 0, TAU); c.fill(); },
    A(x, y, r, a, b, f) { c.fillStyle = f; c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, a, b); c.fill(); },
    P(pts, f) { c.fillStyle = f; c.beginPath(); for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); },
    L(pts, col, w = 1, cap = 'round') { c.strokeStyle = col; c.lineWidth = w; c.lineCap = cap; c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.stroke(); },
    S(d, f, col, w = 0.6) { const p = new Path2D(d); if (f) { c.fillStyle = f; c.fill(p); } if (col) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(p); } },
    ring(x, y, r, col, w = 0.6, a = 0, b = TAU) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); },
    G(x0, y0, x1, y1, ...cols) { const g = c.createLinearGradient(x0, y0, x1, y1); cols.forEach((k, i) => g.addColorStop(i / (cols.length - 1), k)); return g; },
    RG(x, y, r, ...cols) { const g = c.createRadialGradient(x, y, 0, x, y, r); cols.forEach((k, i) => g.addColorStop(i / (cols.length - 1), k)); return g; },
    T(s, x, y, size, f, o = {}) { c.fillStyle = f; c.font = `${o.b ? 'bold ' : ''}${size}px ${o.font || '"Atkinson Hyperlegible", sans-serif'}`; c.textAlign = o.a || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); },
    at(x, y, fn, sx = 1, sy = sx, rot = 0) { c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(sx, sy); fn(); c.restore(); },
    alpha(a, fn) { c.save(); c.globalAlpha *= a; fn(); c.restore(); },
    clip(d, fn) { c.save(); c.clip(new Path2D(d)); fn(); c.restore(); },
    // weicher Lichtschein
    glow(x, y, r, rgb, a = 0.5) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = K.RG(x, y, r, `rgba(${rgb},${a})`, `rgba(${rgb},${a * 0.35})`, `rgba(${rgb},0)`); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.restore(); },
    // Licht: hellt dunkle Stimmungen auf und leuchtet farbig
    light(x, y, r, rgb = '255,214,140', a = 0.3) { if (V.live) return; const m = c.getTransform(), u = V.u; V.lights.push([(m.a * x + m.c * y + m.e) / u - V.w, (m.b * x + m.d * y + m.f) / u, r * Math.hypot(m.a, m.b) / u, rgb, a]); },
    // Wiederholung über die ganze Breite
    rep(step, fn, off = 0) { const n = Math.ceil((V.w + step * 2) / step); for (let i = -n; i <= n; i++) fn(i * step + off, i); },
    wave: (sp, ph = 0) => V.still ? 0 : Math.sin(V.t * sp + ph),
    ctx: () => c
  };
  // Schwebeteilchen (nur im bewegten Teil): n Stück über die Bühne, fn(x, y, i, Zeit)
  K.drift = (n, vx, vy, y0, y1, fn) => { const w = V.w * 2 + 20, h = y1 - y0; for (let i = 0; i < n; i++) { const sp = 0.6 + rnd(i, 3) * 0.8, t = V.still ? 3 : V.t; const x = ((rnd(i) * w + vx * sp * t) % w + w) % w - V.w - 10, y = ((rnd(i, 1) * h + vy * sp * t) % h + h) % h + y0; fn(x, y, i, t); } };

  // ---------- Himmel je Stimmung ----------
  const SKY = {
    tag: ['#5cb0ee', '#a9dbfa', '#e3f5ff'], morgen: ['#6fa9e6', '#ffc9a8', '#ffeecb'], abend: ['#3f3476', '#c65a84', '#ffae6b', '#ffd79a'],
    nacht: ['#0a1233', '#1d2c66', '#41549a'], sturm: ['#222b3c', '#46536a', '#7a879b'], dunkel: ['#05070f', '#0d1326', '#1b2440'], nebel: ['#8b98ab', '#b6c0cc', '#d6dce2'], grau: ['#8ea1b5', '#c3cfda', '#e6ecf0']
  };
  K.sky = (to = 100, mood = V.mood) => {
    const s = SKY[mood] || SKY.tag; K.R(-V.w - 2, to, V.w * 2 + 4, Math.max(0, V.b - to) + 2, s[s.length - 1]); K.R(-V.w - 2, -2, V.w * 2 + 4, to + 4, K.G(0, 0, 0, to, ...s));
    if (mood === 'nacht' || mood === 'dunkel') { for (let i = 0; i < 120; i++) { const y = rnd(i, 7) * to * 0.8; K.E((rnd(i) - 0.5) * 2 * V.w, y, 0.16 + rnd(i, 2) * 0.34, undefined, `rgba(255,255,255,${0.35 + 0.6 * rnd(i, 4)})`); } }
  };
  K.moon = (x, y, r) => { K.light(x, y, r * 7, '190,205,255', 0.3); K.E(x, y, r, r, '#f7f1d5'); K.E(x - r * 0.3, y - r * 0.2, r * 0.22, r * 0.2, '#e3dbb8'); K.E(x + r * 0.35, y + r * 0.3, r * 0.3, r * 0.26, '#e6deba'); K.E(x + r * 0.1, y - r * 0.55, r * 0.14, r * 0.12, '#e3dbb8'); };
  K.sun = (x, y, r, col = '#fff3b0') => { K.E(x, y, r * 3.4, undefined, K.RG(x, y, r * 3.4, 'rgba(255,244,190,.75)', 'rgba(255,230,150,.25)', 'rgba(255,230,150,0)')); K.E(x, y, r, r, col); };
  K.cloud = (x, y, s, f = 'rgba(255,255,255,.92)') => { for (const [a, b, r] of [[-9, 0, 4.6], [-3.6, -3, 6], [3.4, -2.2, 5.4], [9, 0.4, 4.2], [0, 1, 6]]) K.E(x + a * s, y + b * s, r * s, r * s * 0.8, f); };
  K.clouds = (f) => K.rep(46, (x, i) => K.cloud(x + rnd(i) * 24, 14 + rnd(i, 1) * 22, 0.7 + rnd(i, 2) * 0.7, f));
  // Hügel/Wald/Berge: Linie über die ganze Breite
  K.hills = (y, amp, len, f, seed = 0) => { c.fillStyle = f; c.beginPath(); c.moveTo(-V.w - 5, V.b); for (let x = -V.w - 5; x <= V.w + 5; x += 3) { const u = x / len * TAU + seed * 7; c.lineTo(x, y - amp * (0.55 * Math.sin(u) + 0.3 * Math.sin(u * 2.17 + seed) + 0.15 * Math.sin(u * 4.3 + 2))); } c.lineTo(V.w + 5, V.b); c.fill(); };
  K.peaks = (y, hgt, step, f, cap, seed = 0) => K.rep(step, (x, i) => { const px = x + rnd(i, seed) * step * 0.5, h = hgt * (0.6 + rnd(i, seed + 1) * 0.55), w = step * (0.8 + rnd(i, seed + 2) * 0.4); K.P([px - w, y, px, y - h, px + w, y], f); K.P([px, y - h, px + w, y, px + w * 0.22, y, px + w * 0.08, y - h * 0.5], 'rgba(10,20,50,.13)'); if (cap) K.P([px, y - h, px - w * 0.3, y - h * 0.7, px - w * 0.14, y - h * 0.74, px - w * 0.04, y - h * 0.62, px + w * 0.1, y - h * 0.73, px + w * 0.3, y - h * 0.7], cap); });
  // Fußboden mit Tiefe: Linien laufen auf einen Fluchtpunkt zu
  K.floor = (y, a, b, line, o = {}) => {
    K.R(-V.w - 2, y, V.w * 2 + 4, V.b - y + 2, K.G(0, y, 0, Math.max(V.b, y + 30), a, b));
    if (line) { const vy = o.vy === undefined ? y - 45 : o.vy, st = o.step || 16, k = (V.b - vy) / (y - vy); K.rep(st, x => K.L([x, y, x * k, V.b], line, o.w || 0.45)); if (o.tiles) for (let d = 1, yy = y; yy < V.b; d *= 1.5) { yy = y + (d - 1) * 5; K.L([-V.w - 2, yy, V.w + 2, yy], line, o.w || 0.45); } }
    K.R(-V.w - 2, y, V.w * 2 + 4, 3, K.G(0, y, 0, y + 3, 'rgba(0,0,0,.28)', 'rgba(0,0,0,0)'));
  };
  K.wall = (y, a, b, o = {}) => {
    K.R(-V.w - 2, -2, V.w * 2 + 4, y + 2, K.G(0, 0, 0, y, a, b));
    if (o.panel) { K.R(-V.w - 2, y - (o.ph || 22), V.w * 2 + 4, o.ph || 22, o.panel); K.R(-V.w - 2, y - (o.ph || 22), V.w * 2 + 4, 1.1, o.rail || 'rgba(255,255,255,.35)'); }
    K.R(-V.w - 2, y - 2.6, V.w * 2 + 4, 2.6, o.base || 'rgba(0,0,0,.18)');
  };
  K.shadow = (x, y, rx, a = 0.25) => K.E(x, y, rx, rx * 0.16, `rgba(0,0,0,${a})`);

  // ---------- Stimmung (Schleier über Ort und Figuren; Lichter stanzen Löcher hinein) ----------
  const MOOD = { nacht: ['10,18,58', 0.42], dunkel: ['4,6,18', 0.66], sturm: ['24,32,52', 0.34], abend: ['255,120,70', 0.13], morgen: ['255,190,120', 0.12], alarm: ['150,10,20', 0.3], nebel: ['225,232,240', 0.34], tief: ['0,40,90', 0.32] };
  function veil(cv, st) {
    const x = cv.getContext('2d'), m = MOOD[V.mood], k = st.u; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
    if (m) {
      x.fillStyle = `rgba(${m[0]},${m[1]})`; x.fillRect(0, 0, cv.width, cv.height);
      if (['nacht', 'dunkel', 'alarm', 'sturm'].includes(V.mood)) { x.globalCompositeOperation = 'destination-out'; for (const [lx, ly, r, , a] of V.lights) { const X = (lx + V.w) * k, Y = ly * k, q = Math.min(1, a * 3); const g = x.createRadialGradient(X, Y, 0, X, Y, r * k); g.addColorStop(0, `rgba(0,0,0,${q})`); g.addColorStop(0.5, `rgba(0,0,0,${q * 0.55})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(X - r * k, Y - r * k, 2 * r * k, 2 * r * k); } x.globalCompositeOperation = 'source-over'; }
    }
    // Rand abdunkeln, damit der Blick in der Mitte bleibt
    const cx = cv.width / 2, cy = st.sh * 0.6, R = Math.max(cv.width * 0.62, st.sh), g = x.createRadialGradient(cx, cy, R * 0.45, cx, cy, R * 1.12); g.addColorStop(0, 'rgba(6,8,20,0)'); g.addColorStop(1, 'rgba(6,8,20,.42)'); x.fillStyle = g; x.fillRect(0, 0, cv.width, cv.height);
  }

  // ---------- Szene nachschlagen ----------
  // Eintrag: 'ort stimmung | figur:x[:y[:größe]][:f = gespiegelt] …'
  const parsed = {};
  function entry(story, key) {
    const id = story + '/' + key; if (parsed[id]) return parsed[id];
    const src = (MAP[story] || {})[key] || 'schreibtisch tag', [head, figs = ''] = src.split('|').map(x => x.trim()), [place, mood = 'tag'] = head.split(/\s+/);
    const list = figs.split(/\s+/).filter(Boolean).map(f => { const p = f.split(':'), flip = p[p.length - 1] === 'f'; if (flip) p.pop(); return { name: p[0], x: +p[1] || 0, y: p[2] === undefined || p[2] === '' ? null : +p[2], s: +p[3] || 1, flip }; });
    return (parsed[id] = { place, mood, list });
  }
  function setup(st, e, t, still) { V.u = st.u; V.w = st.w; V.b = st.b; V.t = still ? 1.2 : t; V.still = still; V.mood = e.mood; }
  const prep = (x, st) => { c = V.c = x; x.setTransform(st.u, 0, 0, st.u, st.w * st.u, 0); };
  function figures(e, front) {
    const g = PLACES[e.place].g || 88;
    e.list.forEach((f, i) => { const fn = FIG[f.name]; if (!fn) return; c.save(); c.translate(f.x, f.y === null ? g : f.y); c.scale(f.s * (f.flip ? -1 : 1), f.s); V.flip = f.flip; V.seed = i * 1.7 + f.x * 0.13; fn(f); c.restore(); });
  }

  // ---------- Bild malen ----------
  const cache = new Map();
  function layers(story, key, st) {
    const id = `${story}/${key}/${st.pw}x${st.ph}/${Math.round(st.sh)}`; let l = cache.get(id); if (l) { cache.delete(id); cache.set(id, l); return l; }
    const e = entry(story, key), mk = () => { const cv = document.createElement('canvas'); cv.width = st.pw; cv.height = st.ph; return cv; };
    // alte Bilder wiederverwenden statt immer neue anzulegen
    let old = null; if (cache.size >= 3) { const k = cache.keys().next().value; old = cache.get(k); cache.delete(k); if (old.base.width !== st.pw || old.base.height !== st.ph) old = null; }
    l = { e, base: old ? old.base : mk(), veil: old ? old.veil : mk(), lights: [] };
    const x = l.base.getContext('2d', { alpha: false }); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; setup(st, e, 0, true); V.lights = l.lights; V.live = false; prep(x, st); PLACES[e.place].paint(e.mood);
    // Lichter der Figuren (Kerze, Laterne …) einsammeln: einmal unsichtbar malen
    const dummy = document.createElement('canvas'); dummy.width = dummy.height = 1; prep(dummy.getContext('2d'), st);
    figures(e);
    // in dunklen Szenen steht jede Figur in einem schwachen, farblosen Schein, damit man sie erkennt
    if (['nacht', 'dunkel', 'sturm', 'alarm'].includes(e.mood)) { const g = PLACES[e.place].g || 88; e.list.forEach(f => V.lights.push([f.x, (f.y === null ? g : f.y) - 17 * f.s, 34 * Math.max(0.8, f.s), '', 0.2])); }
    veil(l.veil, st); cache.set(id, l); return l;
  }
  const geo = (pw, ph, sh) => ({ pw, ph, sh, u: sh / 100, w: pw / (sh / 100) / 2, b: ph / (sh / 100) });
  function one(x, st, story, key, t, still) {
    const l = layers(story, key, st), e = l.e, pl = PLACES[e.place];
    x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(l.base, 0, 0);
    setup(st, e, t, still); V.live = true; V.lights = l.lights; prep(x, st);
    if (pl.back) pl.back(V.t, e.mood);
    figures(e); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(l.veil, 0, 0); prep(x, st);
    for (const [lx, ly, r, rgb, a] of l.lights) if (rgb) K.glow(lx, ly, r * 0.8, rgb, a * (MOOD[e.mood] && e.mood !== 'abend' && e.mood !== 'morgen' ? 0.55 : 0.3) * (1 + 0.06 * K.wave(3, lx)));
    if (e.mood === 'alarm') K.R(-V.w, 0, V.w * 2, V.b, `rgba(255,30,30,${still ? 0.08 : 0.08 + 0.08 * K.wave(3)})`);
    if (pl.live) pl.live(V.t, e.mood);
  }
  // canvas: Zeichenfläche, sh: Höhe der Bühne in Gerätepixeln, fade 1 → 0: vorige Szene blendet aus
  function frame(cv, { story, key, t = 0, still = false, sh, prev = null, fade = 0 }) {
    const x = cv.getContext('2d'), st = geo(cv.width, cv.height, Math.max(40, sh || cv.height)); if (st.pw < 4) return;
    one(x, st, story, key, t, still);
    if (prev && fade > 0 && !still) { x.save(); const l = layers(story, prev, st); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = fade; x.drawImage(l.base, 0, 0); x.drawImage(l.veil, 0, 0); x.restore(); x.globalAlpha = 1; }
    x.setTransform(1, 0, 0, 1, 0, 0);
  }
  // kleines Vorschaubild (Auswahl, Wegekarte, Shop)
  function thumb(cv, story, key, t = 1.2) { thumbInto(cv.getContext('2d'), cv.width, cv.height, story, key, t); }
  function thumbInto(x, w, h, story, key, t = 1.2) {
    const tmp = thumbInto.cv || (thumbInto.cv = document.createElement('canvas')); if (tmp.width !== w || tmp.height !== h) { tmp.width = w; tmp.height = h; }
    frame(tmp, { story, key, t, still: false, sh: h }); x.drawImage(tmp, 0, 0, w, h);
  }
  const place = (name, def) => { PLACES[name] = def; }, fig = (name, fn) => { FIG[name] = fn; }, map = (story, m) => { MAP[story] = m; };
  return { K, V, place, fig, map, frame, thumb, thumbInto, entry, clear: () => cache.clear(), PLACES, FIG, MAP };
})();
