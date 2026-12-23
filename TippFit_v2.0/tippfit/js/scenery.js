// =====================================================================
// v3.0: LANDSCHAFTEN für „Papierflieger“ (ziehen vorbei) und „Tipp-Abenteuer“ (Bühnenbild)
// Scenery.draw(ctx, w, h, id, { x: Weg in Pixeln, t: Sekunden })
// Alles ist gemalt (Canvas), keine Bilder. Eine neue Landschaft = ein Eintrag in P und in LIST.
// =====================================================================
const Scenery = (() => {
  const TAU = Math.PI * 2;
  // feste „Zufallszahl“ 0…1 je Nummer – so sieht dieselbe Stelle immer gleich aus
  const rnd = (i, s = 0) => { const v = Math.sin((i + 1) * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

  // ---------- Bausteine ----------
  function sky(c, w, h, ...cols) {
    const g = c.createLinearGradient(0, 0, 0, h);
    cols.forEach((k, i) => g.addColorStop(i / (cols.length - 1), k));
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  }
  // Hügelkette: y-Grundlinie, Höhe, Wellenlänge (Anteile der Bildhöhe)
  function hills(c, w, h, x, y, amp, len, col, seed = 0) {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, h);
    const L = len * h;
    for (let px = 0; px <= w + 12; px += 12) {
      const u = (px + x) / L * TAU + seed * 7;
      c.lineTo(px, (y - amp * (0.55 * Math.sin(u) + 0.3 * Math.sin(u * 2.17 + seed) + 0.15 * Math.sin(u * 4.3 + 2))) * h);
    }
    c.lineTo(w, h); c.closePath(); c.fill();
  }
  // spitze Berge mit Schneekappe
  function peaks(c, w, h, x, y, amp, gap, col, cap, seed = 0) {
    each(w, x, gap * h, (i, px) => {
      const hh = amp * h * (0.6 + 0.4 * rnd(i, seed)), b = y * h, ww = gap * h * 0.85, mx = px + (rnd(i, seed + 1) - 0.5) * 20;
      c.fillStyle = col; c.beginPath(); c.moveTo(mx - ww, b); c.lineTo(mx, b - hh); c.lineTo(mx + ww, b); c.closePath(); c.fill();
      if (cap) { const k = 0.3; c.fillStyle = cap; c.beginPath(); c.moveTo(mx - ww * k, b - hh * (1 - k)); c.lineTo(mx, b - hh); c.lineTo(mx + ww * k, b - hh * (1 - k)); c.lineTo(mx + ww * k * 0.4, b - hh * (1 - k * 0.7)); c.lineTo(mx, b - hh * (1 - k * 1.1)); c.lineTo(mx - ww * k * 0.4, b - hh * (1 - k * 0.7)); c.closePath(); c.fill(); }
    });
  }
  // etwas in festem Abstand wiederholen (nur was im Bild ist)
  function each(w, x, gap, fn, pad = 1) {
    const i0 = Math.floor(x / gap) - pad, i1 = Math.ceil((x + w) / gap) + pad;
    for (let i = i0; i <= i1; i++) fn(i, i * gap - x);
  }
  const blob = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  function cloud(c, x, y, s) { c.beginPath(); [[0, 0, 18], [20, -8, 22], [44, -2, 19], [62, 4, 13], [-16, 5, 12]].forEach(([a, b, r]) => { c.moveTo(x + (a + r) * s, y + b * s); c.arc(x + a * s, y + b * s, r * s, 0, TAU); }); c.fill(); }
  function clouds(c, w, h, x, t, col, y0 = 0.08, y1 = 0.42, gap = 0.75) {
    c.fillStyle = col;
    each(w, x + t * 6, gap * h, (i, px) => cloud(c, px + rnd(i, 3) * 60, h * (y0 + (y1 - y0) * rnd(i, 4)), h / 420 * (0.7 + rnd(i, 5) * 0.8)));
  }
  function sun(c, x, y, r, col, glow) { const g = c.createRadialGradient(x, y, r * 0.5, x, y, r * 3); g.addColorStop(0, glow); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; blob(c, x, y, r * 3); c.fillStyle = col; blob(c, x, y, r); }
  function stars(c, w, h, x, t, n = 70, yMax = 0.75) {
    c.fillStyle = '#ffffff';
    for (let i = 0; i < n; i++) { const px = (((rnd(i, 1) * w * 1.2 - x) % (w * 1.2)) + w * 1.2) % (w * 1.2); c.globalAlpha = 0.45 + 0.5 * Math.abs(Math.sin(t * (0.5 + rnd(i, 2)) + i)); const s = 1 + rnd(i, 3) * 1.8; c.fillRect(px, rnd(i, 4) * h * yMax, s, s); }
    c.globalAlpha = 1;
  }
  function fir(c, x, y, s, col) { c.fillStyle = '#5b3d22'; c.fillRect(x - 2.5 * s, y - 8 * s, 5 * s, 8 * s); c.fillStyle = col; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(x - (18 - k * 4) * s, y - (8 + k * 13) * s); c.lineTo(x, y - (34 + k * 13) * s); c.lineTo(x + (18 - k * 4) * s, y - (8 + k * 13) * s); c.closePath(); c.fill(); } }
  function tree(c, x, y, s, col, trunk = '#6b4526') { c.fillStyle = trunk; c.fillRect(x - 3 * s, y - 26 * s, 6 * s, 26 * s); c.fillStyle = col; blob(c, x, y - 40 * s, 19 * s); blob(c, x - 13 * s, y - 31 * s, 13 * s); blob(c, x + 13 * s, y - 31 * s, 13 * s); }
  function house(c, x, y, s, wall, roof, lit) {
    c.fillStyle = wall; c.fillRect(x, y - 34 * s, 50 * s, 34 * s);
    c.fillStyle = roof; c.beginPath(); c.moveTo(x - 6 * s, y - 34 * s); c.lineTo(x + 25 * s, y - 58 * s); c.lineTo(x + 56 * s, y - 34 * s); c.closePath(); c.fill();
    c.fillStyle = lit || '#bfe3ff'; c.fillRect(x + 7 * s, y - 26 * s, 11 * s, 11 * s); c.fillRect(x + 32 * s, y - 26 * s, 11 * s, 11 * s);
    c.fillStyle = '#6b4526'; c.fillRect(x + 20 * s, y - 17 * s, 10 * s, 17 * s);
  }
  function skyline(c, w, h, x, base, gap, col, win, seed) {
    each(w, x, gap * h, (i, px) => {
      const bw = gap * h * (0.7 + 0.28 * rnd(i, seed)), bh = h * (0.12 + 0.34 * rnd(i, seed + 1)), top = base * h - bh;
      c.fillStyle = col; c.fillRect(px, top, bw, h - top);
      if (rnd(i, seed + 2) > 0.7) c.fillRect(px + bw / 2 - 1, top - h * 0.06, 2, h * 0.06);
      if (win) for (let r = 0; r < 9; r++) for (let q = 0; q < 4; q++) if (rnd(i * 41 + r * 5 + q, seed) > 0.42) { c.fillStyle = win; c.fillRect(px + bw * (0.14 + q * 0.2), top + h * (0.02 + r * 0.045), bw * 0.1, h * 0.022); }
    });
  }
  function waves(c, w, h, x, t, y, col, amp = 0.012, len = 0.16) {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, h);
    for (let px = 0; px <= w + 8; px += 8) c.lineTo(px, h * (y + amp * Math.sin((px + x) / (len * h) * TAU + t * 1.6)));
    c.lineTo(w, h); c.closePath(); c.fill();
  }
  function fall(c, w, h, x, t, n, fn, speed = 40) { for (let i = 0; i < n; i++) { const sp = speed * (0.6 + rnd(i, 1)); fn((((rnd(i, 2) * w * 1.1 - x * 0.6 + Math.sin(t + i) * 14) % (w * 1.1)) + w * 1.1) % (w * 1.1), (rnd(i, 3) * h + t * sp) % h, i); } }

  // ---------- Landschaften ----------
  const P = {
    schule(c, w, h, x, t) {
      sky(c, w, h, '#8fd0ff', '#dff3ff'); sun(c, w * 0.85, h * 0.16, h * 0.06, '#ffe27a', 'rgba(255,240,170,.7)'); clouds(c, w, h, x * 0.15, t, '#ffffff');
      hills(c, w, h, x * 0.25, 0.72, 0.05, 1.6, '#a9dba0', 2);
      each(w, x * 0.5, h * 2.3, (i, px) => {
        const y = h * 0.84, s = h / 420;
        c.fillStyle = '#e9b27a'; c.fillRect(px, y - 120 * s, 300 * s, 120 * s); c.fillStyle = '#b5523a'; c.fillRect(px - 8 * s, y - 130 * s, 316 * s, 12 * s);
        for (let a = 0; a < 6; a++) for (let b = 0; b < 2; b++) { c.fillStyle = '#cfeaff'; c.fillRect(px + (18 + a * 47) * s, y - (102 - b * 48) * s, 30 * s, 28 * s); }
        c.fillStyle = '#7b4a2a'; c.fillRect(px + 134 * s, y - 40 * s, 32 * s, 40 * s);
        c.fillStyle = '#fff'; blob(c, px + 150 * s, y - 145 * s, 16 * s); c.strokeStyle = '#333'; c.lineWidth = 2 * s; c.beginPath(); c.moveTo(px + 150 * s, y - 156 * s); c.lineTo(px + 150 * s, y - 145 * s); c.lineTo(px + 158 * s, y - 145 * s); c.stroke();
      });
      each(w, x * 0.5 + h * 0.9, h * 0.6, (i, px) => tree(c, px, h * 0.86, h / 420 * (0.9 + rnd(i) * 0.4), '#6cbf5f'));
      c.fillStyle = '#b9bec7'; c.fillRect(0, h * 0.84, w, h * 0.16); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 3;
      each(w, x, h * 0.9, (i, px) => { c.strokeRect(px, h * 0.89, h * 0.16, h * 0.07); c.strokeRect(px + h * 0.16, h * 0.89, h * 0.16, h * 0.07); });
    },
    wiese(c, w, h, x, t) {
      sky(c, w, h, '#74c3ff', '#d9f2ff'); sun(c, w * 0.8, h * 0.18, h * 0.07, '#ffe066', 'rgba(255,240,160,.7)'); clouds(c, w, h, x * 0.15, t, '#ffffff');
      hills(c, w, h, x * 0.25, 0.7, 0.07, 1.8, '#a7dc8b', 1); hills(c, w, h, x * 0.5, 0.79, 0.05, 1.2, '#7fc967', 3);
      each(w, x * 0.5, h * 0.85, (i, px) => { if (rnd(i, 8) > 0.45) house(c, px, h * 0.83, h / 520 * (1 + rnd(i) * 0.3), ['#fff3dc', '#ffe1d2', '#e8f0ff'][Math.abs(i) % 3], ['#c4513a', '#a8432e', '#7a5a8c'][Math.abs(i) % 3]); else tree(c, px, h * 0.84, h / 420, '#57a84a'); });
      hills(c, w, h, x, 0.9, 0.02, 0.9, '#5fb24b', 5);
      each(w, x, h * 0.14, (i, px) => { c.fillStyle = ['#ff6b8b', '#ffe066', '#ffffff', '#b48cff'][Math.abs(i) % 4]; blob(c, px + rnd(i) * 20, h * (0.92 + rnd(i, 1) * 0.06), h * 0.008); });
    },
    stadt(c, w, h, x, t) {
      sky(c, w, h, '#8ec7f5', '#ffe9d2'); clouds(c, w, h, x * 0.1, t, 'rgba(255,255,255,.9)', 0.05, 0.3);
      skyline(c, w, h, x * 0.2, 0.86, 0.26, '#b6c4d8', null, 1); skyline(c, w, h, x * 0.5, 0.92, 0.34, '#7f93b2', '#ffeeb0', 5);
      c.fillStyle = '#4a4f5a'; c.fillRect(0, h * 0.9, w, h * 0.1); c.fillStyle = '#fff'; each(w, x, h * 0.2, (i, px) => c.fillRect(px, h * 0.945, h * 0.1, h * 0.01));
      each(w, x * 0.8 - t * 40, h * 1.1, (i, px) => { c.fillStyle = ['#e5484d', '#ffd21f', '#3a6ff7', '#22b35e'][Math.abs(i) % 4]; c.fillRect(px, h * 0.905, h * 0.11, h * 0.03); c.fillRect(px + h * 0.02, h * 0.885, h * 0.06, h * 0.025); c.fillStyle = '#222'; blob(c, px + h * 0.025, h * 0.937, h * 0.011); blob(c, px + h * 0.085, h * 0.937, h * 0.011); });
    },
    meer(c, w, h, x, t) {
      sky(c, w, h, '#5fb8f2', '#cfeeff'); sun(c, w * 0.78, h * 0.2, h * 0.07, '#fff0a0', 'rgba(255,245,180,.8)'); clouds(c, w, h, x * 0.15, t, '#ffffff', 0.06, 0.4);
      waves(c, w, h, x * 0.3, t, 0.66, '#4aa8d8', 0.006, 0.2);
      each(w, x * 0.4, h * 1.7, (i, px) => { const y = h * (0.7 + 0.008 * Math.sin(t + i)), s = h / 420; c.fillStyle = '#7a4a2a'; c.beginPath(); c.moveTo(px - 34 * s, y); c.lineTo(px + 38 * s, y); c.lineTo(px + 26 * s, y + 15 * s); c.lineTo(px - 24 * s, y + 15 * s); c.closePath(); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(px, y - 58 * s); c.lineTo(px, y - 4 * s); c.lineTo(px + 34 * s, y - 4 * s); c.closePath(); c.fill(); c.fillStyle = '#ff6b5e'; c.beginPath(); c.moveTo(px - 4 * s, y - 48 * s); c.lineTo(px - 4 * s, y - 4 * s); c.lineTo(px - 28 * s, y - 4 * s); c.closePath(); c.fill(); });
      waves(c, w, h, x * 0.6, t * 1.2, 0.76, '#2f8fc6', 0.01, 0.24); waves(c, w, h, x, t * 1.5, 0.87, '#1f74ab', 0.014, 0.3);
    },
    insel(c, w, h, x, t) {
      sky(c, w, h, '#4ec3f0', '#fff0cf'); sun(c, w * 0.2, h * 0.2, h * 0.08, '#ffe27a', 'rgba(255,235,150,.8)'); clouds(c, w, h, x * 0.12, t, 'rgba(255,255,255,.95)', 0.06, 0.32);
      waves(c, w, h, x * 0.3, t, 0.68, '#33b5c9', 0.007, 0.22);
      hills(c, w, h, x * 0.6, 0.86, 0.045, 1.9, '#f2d79a', 1);
      each(w, x * 0.6, h * 0.8, (i, px) => { const y = h * 0.86, s = h / 420 * (0.9 + rnd(i) * 0.4), b = 14 * (rnd(i, 1) - 0.3); c.strokeStyle = '#8a5a30'; c.lineWidth = 8 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(px, y); c.quadraticCurveTo(px + b * s, y - 50 * s, px + 2 * b * s, y - 92 * s); c.stroke(); c.strokeStyle = '#2f9a4a'; c.lineWidth = 6 * s; for (let k = 0; k < 7; k++) { const a = Math.PI + k * Math.PI / 6 + Math.sin(t + k + i) * 0.04; c.beginPath(); c.moveTo(px + 2 * b * s, y - 92 * s); c.quadraticCurveTo(px + 2 * b * s + Math.cos(a) * 28 * s, y - 92 * s + Math.sin(a) * 30 * s, px + 2 * b * s + Math.cos(a) * 50 * s, y - (84 - Math.abs(Math.cos(a)) * 18) * s + Math.sin(a) * 14 * s); c.stroke(); } });
      waves(c, w, h, x, t * 1.4, 0.93, '#1d96b3', 0.01, 0.26);
    },
    berge(c, w, h, x, t) {
      sky(c, w, h, '#6fb6ee', '#e8f4ff'); clouds(c, w, h, x * 0.1, t, '#ffffff', 0.05, 0.35);
      peaks(c, w, h, x * 0.15, 0.82, 0.5, 0.62, '#a9bdd6', '#ffffff', 1); peaks(c, w, h, x * 0.35, 0.88, 0.38, 0.5, '#7d95b4', '#f3f8ff', 7);
      hills(c, w, h, x * 0.6, 0.86, 0.04, 1.2, '#5a9a58', 2); each(w, x * 0.7, h * 0.22, (i, px) => fir(c, px + rnd(i) * 30, h * (0.9 + rnd(i, 1) * 0.05), h / 420 * (0.7 + rnd(i, 2) * 0.5), '#2f6b3a')); hills(c, w, h, x, 0.95, 0.015, 0.8, '#3f8144', 4);
    },
    wueste(c, w, h, x, t) {
      sky(c, w, h, '#ffb56b', '#ffe9b8'); sun(c, w * 0.7, h * 0.22, h * 0.09, '#fff3c4', 'rgba(255,245,200,.9)');
      each(w, x * 0.15, h * 1.5, (i, px) => { const b = h * 0.8, s = h * (0.24 + 0.12 * rnd(i)); c.fillStyle = '#d9a25c'; c.beginPath(); c.moveTo(px - s * 1.1, b); c.lineTo(px, b - s); c.lineTo(px + s * 0.25, b); c.closePath(); c.fill(); c.fillStyle = '#b9803e'; c.beginPath(); c.moveTo(px + s * 0.25, b); c.lineTo(px, b - s); c.lineTo(px + s * 1.1, b); c.closePath(); c.fill(); });
      hills(c, w, h, x * 0.35, 0.8, 0.05, 2, '#e8b566', 1); hills(c, w, h, x * 0.65, 0.88, 0.04, 1.4, '#dca04c', 3);
      each(w, x * 0.75, h * 0.95, (i, px) => { const y = h * 0.92, s = h / 420; c.fillStyle = '#4f8a3c'; const r = (a, b, e, f) => { c.beginPath(); if (c.roundRect) c.roundRect(px + a * s, y + b * s, e * s, f * s, 5 * s); else c.rect(px + a * s, y + b * s, e * s, f * s); c.fill(); }; r(-6, -62, 12, 62); r(-24, -44, 9, 24); r(-20, -28, 18, 9); r(15, -52, 9, 26); r(2, -34, 18, 9); });
      hills(c, w, h, x, 0.95, 0.02, 1, '#c98a3a', 5);
    },
    winter(c, w, h, x, t) {
      sky(c, w, h, '#a9c8e8', '#f1f7ff'); peaks(c, w, h, x * 0.15, 0.84, 0.36, 0.6, '#c3d3e6', '#ffffff', 3); hills(c, w, h, x * 0.4, 0.82, 0.05, 1.5, '#e6eff9', 1);
      each(w, x * 0.6, h * 0.36, (i, px) => { fir(c, px + rnd(i) * 30, h * 0.9, h / 420 * (0.9 + rnd(i, 2) * 0.6), '#3f7a5c'); });
      each(w, x * 0.6 + 90, h * 1.9, (i, px) => { const y = h * 0.93, s = h / 420; c.fillStyle = '#fff'; blob(c, px, y - 16 * s, 18 * s); blob(c, px, y - 42 * s, 13 * s); blob(c, px, y - 62 * s, 9 * s); c.fillStyle = '#ff8a1f'; c.beginPath(); c.moveTo(px, y - 64 * s); c.lineTo(px + 13 * s, y - 61 * s); c.lineTo(px, y - 59 * s); c.fill(); c.fillStyle = '#22262e'; c.fillRect(px - 9 * s, y - 73 * s, 18 * s, 4 * s); c.fillRect(px - 6 * s, y - 85 * s, 12 * s, 13 * s); });
      hills(c, w, h, x, 0.94, 0.018, 1, '#ffffff', 4); c.fillStyle = '#ffffff'; fall(c, w, h, x, t, 60, (a, b, i) => blob(c, a, b, 1.2 + rnd(i) * 1.8));
    },
    wald(c, w, h, x, t) {
      sky(c, w, h, '#9fd8c0', '#e9f7d8'); hills(c, w, h, x * 0.2, 0.66, 0.05, 1.4, '#9fcf9a', 1);
      each(w, x * 0.35, h * 0.2, (i, px) => fir(c, px, h * 0.84, h / 420 * (1.4 + rnd(i) * 0.7), '#5d9c68')); each(w, x * 0.65, h * 0.3, (i, px) => (rnd(i, 4) > 0.4 ? fir(c, px + rnd(i) * 40, h * 0.93, h / 420 * (1.8 + rnd(i, 1)), '#2f7544') : tree(c, px, h * 0.93, h / 420 * 1.9, '#4a9150')));
      hills(c, w, h, x, 0.93, 0.02, 0.7, '#2c5d34', 6); each(w, x, h * 0.5, (i, px) => { const y = h * 0.965, s = h / 420; c.fillStyle = '#f7efe0'; c.fillRect(px - 3 * s, y - 12 * s, 6 * s, 14 * s); c.fillStyle = '#d8402a'; c.beginPath(); c.arc(px, y - 12 * s, 11 * s, Math.PI, 0); c.fill(); c.fillStyle = '#fff'; blob(c, px - 4 * s, y - 16 * s, 2 * s); blob(c, px + 4 * s, y - 15 * s, 2 * s); });
    },
    nachtwald(c, w, h, x, t) {
      sky(c, w, h, '#0c1230', '#27376b'); stars(c, w, h, x * 0.05, t, 70, 0.6); sun(c, w * 0.8, h * 0.2, h * 0.08, '#f6f2d6', 'rgba(240,240,200,.35)');
      each(w, x * 0.35, h * 0.2, (i, px) => fir(c, px, h * 0.84, h / 420 * (1.4 + rnd(i) * 0.7), '#1c2b52')); each(w, x * 0.65, h * 0.3, (i, px) => fir(c, px + rnd(i) * 40, h * 0.94, h / 420 * (1.8 + rnd(i, 1)), '#101a38')); hills(c, w, h, x, 0.93, 0.02, 0.7, '#0a1024', 6);
      for (let i = 0; i < 16; i++) { c.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.3 + i * 2)); c.fillStyle = '#e8ff8a'; blob(c, (((rnd(i) * w - x * 0.8 + Math.sin(t * 0.7 + i) * 24) % w) + w) % w, h * (0.6 + rnd(i, 1) * 0.3) + Math.cos(t + i) * 8, 2.4); } c.globalAlpha = 1;
    },
    wolken(c, w, h, x, t) {
      sky(c, w, h, '#5a8df0', '#ffd9e6'); sun(c, w * 0.75, h * 0.25, h * 0.09, '#fff6d0', 'rgba(255,245,210,.9)'); clouds(c, w, h, x * 0.12, t, 'rgba(255,255,255,.55)', 0.1, 0.5, 0.6);
      [[0.3, 0.84, 'rgba(255,255,255,.7)', 1.6], [0.6, 0.92, 'rgba(255,240,248,.9)', 2.2], [1, 1.0, '#ffffff', 2.8]].forEach(([p, y, col, s], k) => { c.fillStyle = col; each(w, x * p, h * 0.32, (i, px) => cloud(c, px, h * y + rnd(i, k) * h * 0.05, h / 420 * s)); });
    },
    weltall(c, w, h, x, t) {
      sky(c, w, h, '#05051a', '#1b1147', '#2a1658'); stars(c, w, h, x * 0.1, t, 120, 1);
      each(w, x * 0.12, h * 2.1, (i, px) => { const r = h * (0.1 + 0.07 * rnd(i)), y = h * (0.25 + 0.25 * rnd(i, 1)), hue = Math.floor(rnd(i, 2) * 360), g = c.createRadialGradient(px - r * 0.4, y - r * 0.4, r * 0.1, px, y, r); g.addColorStop(0, `hsl(${hue},75%,72%)`); g.addColorStop(1, `hsl(${hue},60%,28%)`); c.fillStyle = g; blob(c, px, y, r); if (rnd(i, 3) > 0.4) { c.strokeStyle = `hsla(${hue + 40},70%,75%,.8)`; c.lineWidth = r * 0.12; c.beginPath(); c.ellipse(px, y, r * 1.7, r * 0.4, -0.35, 0.15 * Math.PI, 0.95 * Math.PI); c.stroke(); } });
      hills(c, w, h, x, 0.95, 0.025, 1, '#6d6a86', 1); each(w, x, h * 0.4, (i, px) => { c.fillStyle = '#58556f'; c.beginPath(); c.ellipse(px, h * 0.975, h * 0.04, h * 0.01, 0, 0, TAU); c.fill(); });
    },
    vulkan(c, w, h, x, t) {
      sky(c, w, h, '#2a0f1c', '#8a2f1c', '#ff8a3a'); each(w, x * 0.2, h * 1.8, (i, px) => { const b = h * 0.86, s = h * 0.5; for (let k = 0; k < 5; k++) { const p = (t * 0.25 + k / 5) % 1; c.fillStyle = `rgba(60,40,50,${0.5 * (1 - p)})`; blob(c, px + p * 40, b - s - p * h * 0.3, h * (0.03 + p * 0.08)); } c.fillStyle = '#3a1c1c'; c.beginPath(); c.moveTo(px - s, b); c.lineTo(px - s * 0.18, b - s); c.lineTo(px + s * 0.18, b - s); c.lineTo(px + s, b); c.closePath(); c.fill(); c.fillStyle = '#ff6a1a'; c.beginPath(); c.moveTo(px - s * 0.18, b - s); c.lineTo(px + s * 0.18, b - s); c.lineTo(px + s * 0.1, b - s * 0.6); c.lineTo(px + s * 0.03, b - s * 0.8); c.lineTo(px - s * 0.06, b - s * 0.45); c.closePath(); c.fill(); });
      hills(c, w, h, x * 0.5, 0.86, 0.04, 1.1, '#2c1416', 2); waves(c, w, h, x, t, 0.94, '#ff5a1a', 0.008, 0.3); waves(c, w, h, x, t * 0.7, 0.97, '#ffc04a', 0.008, 0.22);
      c.fillStyle = '#ffd08a'; for (let i = 0; i < 24; i++) { const p = (t * (0.1 + rnd(i) * 0.15) + rnd(i, 1)) % 1; c.globalAlpha = 1 - p; c.fillRect((((rnd(i, 2) * w - x * 0.5) % w) + w) % w, h * (0.95 - p * 0.8), 2.5, 2.5); } c.globalAlpha = 1;
    },
    sakura(c, w, h, x, t) {
      sky(c, w, h, '#ffd9e8', '#fff4f0'); sun(c, w * 0.25, h * 0.24, h * 0.09, '#ff8f8f', 'rgba(255,190,190,.6)'); peaks(c, w, h, x * 0.12, 0.8, 0.42, 1.3, '#c9b8e0', '#ffffff', 4); hills(c, w, h, x * 0.4, 0.82, 0.04, 1.4, '#bfe0a8', 1);
      each(w, x * 0.6, h * 0.55, (i, px) => tree(c, px, h * 0.92, h / 420 * (1.6 + rnd(i) * 0.6), ['#ffb3cf', '#ff9cc0', '#ffc8dc'][Math.abs(i) % 3], '#7a4b4b')); hills(c, w, h, x, 0.94, 0.015, 0.9, '#8fc77e', 3);
      c.fillStyle = '#ff9cc0'; fall(c, w, h, x, t, 34, (a, b, i) => { c.beginPath(); c.ellipse(a, b, 4, 2.2, t + i, 0, TAU); c.fill(); }, 32);
    },
    candy(c, w, h, x, t) {
      sky(c, w, h, '#a8e4ff', '#ffe0f2'); clouds(c, w, h, x * 0.15, t, '#ffd0ea', 0.08, 0.35); hills(c, w, h, x * 0.3, 0.74, 0.06, 1.4, '#ffc1de', 1); hills(c, w, h, x * 0.5, 0.84, 0.05, 1, '#c9f0c0', 4);
      each(w, x * 0.7, h * 0.42, (i, px) => { const s = h / 420 * (0.9 + rnd(i) * 0.5), y = h * 0.93, r = 21 * s; c.fillStyle = '#fff'; c.fillRect(px - 2.5 * s, y - 62 * s, 5 * s, 62 * s); const hue = Math.floor(rnd(i, 1) * 360); c.fillStyle = `hsl(${hue},85%,68%)`; blob(c, px, y - 70 * s, r); c.strokeStyle = '#fff'; c.lineWidth = 4 * s; c.beginPath(); for (let a = 0; a < 12; a += 0.3) c.lineTo(px + Math.cos(a) * a / 12 * r, y - 70 * s + Math.sin(a) * a / 12 * r); c.stroke(); });
      hills(c, w, h, x, 0.94, 0.02, 0.6, '#8a5636', 2); each(w, x, h * 0.08, (i, px) => { c.fillStyle = ['#ff5f8f', '#ffe066', '#6fd0ff', '#fff'][Math.abs(i) % 4]; c.fillRect(px, h * (0.965 + rnd(i) * 0.02), 9, 4); });
    },
    heft(c, w, h, x, t) {   // alles wie ins Schulheft gekritzelt
      c.fillStyle = '#fdfdf8'; c.fillRect(0, 0, w, h); const g = h / 18; c.strokeStyle = '#c9dcf2'; c.lineWidth = 1; c.beginPath();
      for (let px = -(x % g); px < w; px += g) { c.moveTo(px, 0); c.lineTo(px, h); } for (let y = 0; y < h; y += g) { c.moveTo(0, y); c.lineTo(w, y); } c.stroke();
      c.strokeStyle = '#2b4a9a'; c.lineWidth = 2.4; c.lineJoin = 'round'; const wob = (i) => Math.sin(Math.floor(t * 4) + i) * 1.2;
      each(w, x * 0.3, h * 0.9, (i, px) => { const y = h * (0.14 + rnd(i) * 0.24), s = h / 420; c.beginPath(); c.moveTo(px, y); c.bezierCurveTo(px - 26 * s, y - 24 * s + wob(i), px + 18 * s, y - 40 * s, px + 30 * s, y - 20 * s); c.bezierCurveTo(px + 60 * s, y - 40 * s, px + 84 * s, y - 6 * s, px + 58 * s, y + wob(i + 1)); c.closePath(); c.stroke(); });
      c.beginPath(); for (let px = 0; px <= w; px += 14) { const u = (px + x * 0.5) / (h * 1.2) * TAU; c.lineTo(px, h * (0.8 - 0.05 * Math.sin(u) - 0.03 * Math.sin(u * 2.3)) + wob(px)); } c.stroke();
      each(w, x * 0.5, h * 0.75, (i, px) => { const y = h * 0.9, s = h / 420 * 1.1, k = Math.abs(i) % 4; c.strokeStyle = ['#2b4a9a', '#1f8a4a', '#d8402a', '#2b4a9a'][k]; c.beginPath(); if (k === 1) { c.moveTo(px, y); c.lineTo(px, y - 30 * s); c.arc(px, y - 46 * s, 16 * s, Math.PI / 2, TAU + Math.PI / 2); } else if (k === 2) { c.rect(px, y - 34 * s, 44 * s, 34 * s); c.moveTo(px - 5 * s, y - 34 * s); c.lineTo(px + 22 * s, y - 58 * s); c.lineTo(px + 49 * s, y - 34 * s); } else { c.arc(px, y - 52 * s, 9 * s, 0, TAU); c.moveTo(px, y - 43 * s); c.lineTo(px, y - 18 * s); c.lineTo(px - 10 * s, y); c.moveTo(px, y - 18 * s); c.lineTo(px + 10 * s, y); c.moveTo(px - 14 * s, y - (32 + 12 * Math.sin(t * 6 + i)) * s); c.lineTo(px, y - 34 * s); c.lineTo(px + 14 * s, y - 40 * s); } c.stroke(); });
      c.strokeStyle = '#e5484d'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, h * 0.9); c.lineTo(w, h * 0.9); c.stroke();
    },
    neon(c, w, h, x, t) {
      sky(c, w, h, '#0a0320', '#3a0b5e', '#ff3d8a'); stars(c, w, h, x * 0.05, t, 50, 0.45); c.fillStyle = '#ffd34e'; c.beginPath(); c.arc(w * 0.6, h * 0.68, h * 0.24, Math.PI, 0); c.fill(); c.fillStyle = '#c42a86'; for (let k = 0; k < 6; k++) c.fillRect(w * 0.6 - h * 0.25, h * (0.65 - k * 0.032), h * 0.5, 1.5 + (6 - k) * 0.8);
      skyline(c, w, h, x * 0.25, 0.7, 0.24, '#170838', '#28e0ff', 3); c.fillStyle = '#12062a'; c.fillRect(0, h * 0.68, w, h * 0.32); c.strokeStyle = 'rgba(255,94,196,.75)'; c.lineWidth = 1.5; c.beginPath();
      const off = (x % (h * 0.12)); for (let i = -20; i < 40; i++) { const a = i * h * 0.12 - off; c.moveTo(w / 2 + (a - w * 0.2) * 0.35, h * 0.68); c.lineTo(w / 2 + (a - w * 0.2) * 1.8, h); } for (let k = 1; k < 7; k++) { const y = h * (0.68 + 0.32 * Math.pow(k / 7, 1.8)); c.moveTo(0, y); c.lineTo(w, y); } c.stroke();
    },
    // ---------- Innenräume und besondere Orte (vor allem für die Geschichten) ----------
    zimmer(c, w, h, x, t) {
      sky(c, w, h, '#f3d9b5', '#e6bf92'); c.fillStyle = 'rgba(255,255,255,.18)'; each(w, x, h * 0.2, (i, px) => c.fillRect(px, 0, h * 0.09, h * 0.78)); c.fillStyle = '#9a6a42'; c.fillRect(0, h * 0.78, w, h * 0.22); c.fillStyle = '#7f5433'; for (let k = 0; k < 4; k++) c.fillRect(0, h * (0.82 + k * 0.05), w, 2);
      each(w, x, h * 2, (i, px) => { const s = h * 0.36, X = px + h * 0.25, y = h * 0.14; c.fillStyle = '#fff'; c.fillRect(X - 6, y - 6, s + 12, s + 12); const g = c.createLinearGradient(0, y, 0, y + s); g.addColorStop(0, '#7cc4f5'); g.addColorStop(1, '#dff3ff'); c.fillStyle = g; c.fillRect(X, y, s, s); c.fillStyle = '#fff'; c.fillRect(X + s / 2 - 3, y, 6, s); c.fillRect(X, y + s / 2 - 3, s, 6); c.fillStyle = '#7a4a2a'; const bx = px + h * 1.05; c.fillRect(bx, h * 0.16, h * 0.55, h * 0.62); for (let r = 0; r < 3; r++) { c.fillStyle = '#5e3820'; c.fillRect(bx + 8, h * (0.19 + r * 0.2), h * 0.55 - 16, h * 0.16); for (let b = 0; b < 9; b++) { c.fillStyle = `hsl(${(b * 47 + r * 80 + i * 30) % 360},45%,55%)`; const bh = h * (0.1 + 0.05 * rnd(b + r * 9, 2)); c.fillRect(bx + 12 + b * h * 0.055, h * (0.35 + r * 0.2) - bh, h * 0.045, bh); } } });
    },
    klasse(c, w, h, x, t) {
      sky(c, w, h, '#f6eedb', '#e9dcc0'); c.fillStyle = '#8a5a34'; c.fillRect(w * 0.18 - 8, h * 0.1 - 8, w * 0.5 + 16, h * 0.46 + 16); c.fillStyle = '#24543c'; c.fillRect(w * 0.18, h * 0.1, w * 0.5, h * 0.46); c.fillStyle = 'rgba(255,255,255,.75)'; c.font = `${Math.round(h * 0.08)}px "Atkinson Hyperlegible", sans-serif`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('ASDF JKLÖ', w * 0.21, h * 0.22); c.fillText('1 + 1 = ?', w * 0.21, h * 0.4);
      c.fillStyle = '#fff'; blob(c, w * 0.82, h * 0.2, h * 0.08); c.strokeStyle = '#333'; c.lineWidth = 3; c.beginPath(); c.arc(w * 0.82, h * 0.2, h * 0.08, 0, TAU); c.moveTo(w * 0.82, h * 0.2); c.lineTo(w * 0.82 + Math.sin(t * 0.2) * h * 0.06, h * 0.2 - Math.cos(t * 0.2) * h * 0.06); c.moveTo(w * 0.82, h * 0.2); c.lineTo(w * 0.82 + h * 0.045, h * 0.2); c.stroke();
      c.fillStyle = '#b98a5a'; c.fillRect(0, h * 0.8, w, h * 0.2); each(w, x, h * 0.55, (i, px) => { c.fillStyle = '#d9a86a'; c.fillRect(px, h * 0.72, h * 0.4, h * 0.04); c.fillStyle = '#7a828e'; c.fillRect(px + h * 0.03, h * 0.76, h * 0.015, h * 0.16); c.fillRect(px + h * 0.35, h * 0.76, h * 0.015, h * 0.16); });
    },
    schloss(c, w, h, x, t) {
      sky(c, w, h, '#1b1838', '#5a4a86', '#e08a7a'); stars(c, w, h, x * 0.05, t, 40, 0.4); sun(c, w * 0.18, h * 0.2, h * 0.07, '#f6f2d6', 'rgba(240,240,200,.35)'); hills(c, w, h, x * 0.2, 0.78, 0.05, 1.5, '#3a3260', 2);
      each(w, x * 0.4, h * 2.2, (i, px) => { const b = h * 0.88, s = h / 420, X = px + 120 * s; c.fillStyle = '#28233f'; const tw = (a, ww, hh, spitz) => { c.fillRect(X + a * s, b - hh * s, ww * s, hh * s); if (spitz) { c.beginPath(); c.moveTo(X + (a - 6) * s, b - hh * s); c.lineTo(X + (a + ww / 2) * s, b - (hh + 52) * s); c.lineTo(X + (a + ww + 6) * s, b - hh * s); c.fill(); } else for (let k = 0; k < ww / 14; k++) c.fillRect(X + (a + k * 14) * s, b - (hh + 9) * s, 8 * s, 9 * s); }; tw(0, 40, 190, 1); tw(40, 130, 110); tw(80, 46, 220, 1); tw(170, 36, 160, 1); c.fillStyle = '#ffd98a'; [[14, 150], [96, 180], [96, 140], [182, 125], [58, 70], [140, 70]].forEach(([a, y], k) => { c.globalAlpha = 0.7 + 0.3 * Math.sin(t * 3 + k * 2); c.fillRect(X + a * s, b - y * s, 9 * s, 15 * s); }); c.globalAlpha = 1; c.fillStyle = '#120f22'; c.beginPath(); c.arc(X + 104 * s, b - 24 * s, 15 * s, Math.PI, 0); c.fill(); c.fillRect(X + 89 * s, b - 24 * s, 30 * s, 24 * s); });
      hills(c, w, h, x * 0.7, 0.9, 0.03, 1, '#1d1931', 4);
    },
    halle(c, w, h, x, t) {   // Museum, Burgsaal
      sky(c, w, h, '#e9e2d4', '#cbbfa8'); each(w, x, h * 0.85, (i, px) => { const s = h / 420; c.fillStyle = '#b9ab90'; c.fillRect(px, h * 0.08, 34 * s, h * 0.72); c.fillStyle = '#a3957a'; c.fillRect(px - 8 * s, h * 0.06, 50 * s, 14 * s); c.fillRect(px - 8 * s, h * 0.77, 50 * s, 14 * s); const X = px + 90 * s, hue = Math.floor(rnd(i) * 360); c.fillStyle = '#b8862e'; c.fillRect(X, h * 0.22, 170 * s, 120 * s); c.fillStyle = `hsl(${hue},45%,62%)`; c.fillRect(X + 9 * s, h * 0.22 + 9 * s, 152 * s, 102 * s); c.fillStyle = `hsl(${(hue + 60) % 360},50%,42%)`; c.beginPath(); c.moveTo(X + 9 * s, h * 0.22 + 111 * s); c.lineTo(X + 60 * s, h * 0.22 + 50 * s); c.lineTo(X + 100 * s, h * 0.22 + 85 * s); c.lineTo(X + 130 * s, h * 0.22 + 60 * s); c.lineTo(X + 161 * s, h * 0.22 + 111 * s); c.fill(); });
      c.fillStyle = '#8c7a62'; c.fillRect(0, h * 0.8, w, h * 0.2); c.fillStyle = '#a3342e'; c.fillRect(0, h * 0.86, w, h * 0.08); c.fillStyle = '#e2b33c'; c.fillRect(0, h * 0.86, w, 3); c.fillRect(0, h * 0.94, w, 3);
    },
    hoehle(c, w, h, x, t) {
      sky(c, w, h, '#1a1420', '#3b2c3e', '#241a28'); c.fillStyle = '#120d17'; each(w, x * 0.6, h * 0.17, (i, px) => { const l = h * (0.08 + rnd(i) * 0.24); c.beginPath(); c.moveTo(px - h * 0.07, 0); c.lineTo(px, l); c.lineTo(px + h * 0.07, 0); c.fill(); }); each(w, x * 0.8, h * 0.24, (i, px) => { const l = h * (0.06 + rnd(i, 2) * 0.16); c.beginPath(); c.moveTo(px - h * 0.09, h); c.lineTo(px, h - l - h * 0.06); c.lineTo(px + h * 0.09, h); c.fill(); });
      each(w, x * 0.7, h * 0.7, (i, px) => { const y = h * (0.82 - rnd(i, 3) * 0.1), hue = [190, 285, 150][Math.abs(i) % 3], a = 0.55 + 0.35 * Math.sin(t * 1.5 + i); c.fillStyle = `hsla(${hue},90%,70%,${a * 0.25})`; blob(c, px, y, h * 0.1); c.fillStyle = `hsl(${hue},80%,72%)`; [[-9, 22], [0, 38], [9, 26]].forEach(([d, l]) => { c.beginPath(); c.moveTo(px + d - 5, y + 14); c.lineTo(px + d, y + 14 - l); c.lineTo(px + d + 5, y + 14); c.fill(); }); }); c.fillStyle = '#120d17'; c.fillRect(0, h * 0.92, w, h * 0.08);
    },
    tiefsee(c, w, h, x, t) {
      sky(c, w, h, '#0b5c8c', '#053054', '#02142a'); for (let k = 0; k < 5; k++) { c.fillStyle = `rgba(160,220,255,${0.05 + 0.02 * Math.sin(t + k)})`; c.beginPath(); const a = w * (0.1 + k * 0.2); c.moveTo(a, 0); c.lineTo(a + 40, 0); c.lineTo(a + 160 + Math.sin(t * 0.4 + k) * 20, h); c.lineTo(a + 40, h); c.fill(); }
      each(w, x * 0.5, h * 0.3, (i, px) => { c.strokeStyle = ['#1f7a5a', '#2a9a6a', '#8a3a6a'][Math.abs(i) % 3]; c.lineWidth = 7; c.lineCap = 'round'; const l = h * (0.12 + rnd(i) * 0.2); c.beginPath(); c.moveTo(px, h); for (let k = 1; k <= 6; k++) c.lineTo(px + Math.sin(t + k * 0.8 + i) * k * 2.5, h - l * k / 6); c.stroke(); });
      each(w, x * 0.3 + t * 16, h * 0.7, (i, px) => { const y = h * (0.2 + rnd(i, 1) * 0.5) + Math.sin(t + i) * 8, s = h / 420 * (0.7 + rnd(i, 2) * 0.7); c.fillStyle = `hsl(${Math.floor(rnd(i, 3) * 360)},75%,62%)`; c.beginPath(); c.ellipse(px, y, 16 * s, 9 * s, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(px + 13 * s, y); c.lineTo(px + 26 * s, y - 9 * s); c.lineTo(px + 26 * s, y + 9 * s); c.fill(); c.fillStyle = '#fff'; blob(c, px - 8 * s, y - 2 * s, 2.6 * s); });
      c.strokeStyle = 'rgba(200,235,255,.6)'; c.lineWidth = 1.4; for (let i = 0; i < 18; i++) { const p = (t * (0.08 + rnd(i) * 0.08) + rnd(i, 1)) % 1; c.beginPath(); c.arc(rnd(i, 2) * w + Math.sin(t * 2 + i) * 6, h * (1 - p), 2 + rnd(i, 3) * 4, 0, TAU); c.stroke(); } hills(c, w, h, x, 0.96, 0.015, 0.8, '#123a4a', 2);
    },
    raumschiff(c, w, h, x, t) {
      c.fillStyle = '#1c2230'; c.fillRect(0, 0, w, h); const wy = h * 0.12, wh = h * 0.46; c.save(); c.beginPath(); if (c.roundRect) c.roundRect(w * 0.06, wy, w * 0.88, wh, 26); else c.rect(w * 0.06, wy, w * 0.88, wh); c.clip(); sky(c, w, h, '#03030f', '#140d38'); stars(c, w, h, x + t * 14, t, 110, 0.7); const g = c.createRadialGradient(w * 0.72, h * 0.6, h * 0.05, w * 0.76, h * 0.7, h * 0.34); g.addColorStop(0, '#ffc98a'); g.addColorStop(1, '#7a2f5a'); c.fillStyle = g; blob(c, w * 0.76, h * 0.7, h * 0.32); c.restore();
      c.strokeStyle = '#5a6884'; c.lineWidth = 8; c.beginPath(); if (c.roundRect) c.roundRect(w * 0.06, wy, w * 0.88, wh, 26); else c.rect(w * 0.06, wy, w * 0.88, wh); c.stroke(); c.fillStyle = '#2d3648'; c.fillRect(0, h * 0.66, w, h * 0.34); c.fillStyle = '#3c475e'; c.fillRect(0, h * 0.66, w, h * 0.03);
      for (let i = 0; i < Math.floor(w / 34); i++) { const on = Math.sin(t * (1 + rnd(i) * 3) + i * 3) > -0.2; c.fillStyle = on ? ['#39e67a', '#ffd21f', '#ff4d4d', '#5ad1ff'][i % 4] : '#4a5670'; blob(c, 20 + i * 34, h * (0.76 + (i % 3) * 0.06), h * 0.013); }
    },
    stadion(c, w, h, x, t) {
      sky(c, w, h, '#123a6a', '#5a9ad0'); c.fillStyle = '#3a4560'; c.fillRect(0, h * 0.3, w, h * 0.36); for (let r = 0; r < 5; r++) for (let i = 0; i < w / 13; i++) { c.fillStyle = `hsl(${Math.floor(rnd(i + r * 99) * 360)},60%,62%)`; blob(c, i * 13 + (r % 2) * 6, h * (0.35 + r * 0.062) + Math.abs(Math.sin(t * 3 + i * 0.4)) * -4, h * 0.013); }
      [0.08, 0.92].forEach(p => { c.fillStyle = '#c3ccd8'; c.fillRect(w * p - 3, h * 0.06, 6, h * 0.26); c.fillStyle = '#fff7c4'; c.fillRect(w * p - 24, h * 0.03, 48, h * 0.05); }); for (let i = 0; i < 10; i++) { c.fillStyle = i % 2 ? '#3f9a4a' : '#4cab57'; c.fillRect(w / 10 * i, h * 0.66, w / 10 + 1, h * 0.34); } c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, h * 0.7); c.lineTo(w, h * 0.7); c.moveTo(w / 2 + h * 0.2, h * 0.86); c.ellipse(w / 2, h * 0.86, h * 0.2, h * 0.07, 0, 0, TAU); c.stroke(); c.strokeRect(w - h * 0.28, h * 0.44, h * 0.24, h * 0.27);
    },
    urzeit(c, w, h, x, t) {
      sky(c, w, h, '#f0a860', '#ffe6b0'); each(w, x * 0.15, h * 1.9, (i, px) => { const b = h * 0.8, s = h * 0.42; c.fillStyle = '#9a6248'; c.beginPath(); c.moveTo(px - s, b); c.lineTo(px - s * 0.16, b - s); c.lineTo(px + s * 0.16, b - s); c.lineTo(px + s, b); c.fill(); c.fillStyle = 'rgba(120,80,70,.4)'; for (let k = 0; k < 4; k++) { const p = (t * 0.12 + k / 4) % 1; blob(c, px + p * 50, b - s - p * h * 0.2, h * (0.03 + 0.06 * p)); } });
      hills(c, w, h, x * 0.35, 0.8, 0.05, 1.5, '#a8b45a', 2); each(w, x * 0.5, h * 0.6, (i, px) => { const y = h * 0.9, s = h / 420 * (1 + rnd(i) * 0.6); c.fillStyle = '#6b4a2a'; c.fillRect(px - 5 * s, y - 60 * s, 10 * s, 60 * s); c.strokeStyle = '#4a8a3a'; c.lineWidth = 5 * s; c.lineCap = 'round'; for (let k = 0; k < 8; k++) { const a = Math.PI + k * Math.PI / 7; c.beginPath(); c.moveTo(px, y - 60 * s); c.quadraticCurveTo(px + Math.cos(a) * 24 * s, y - 60 * s + Math.sin(a) * 34 * s, px + Math.cos(a) * 44 * s, y - 60 * s + Math.sin(a) * 12 * s); c.stroke(); } }); hills(c, w, h, x, 0.93, 0.02, 0.9, '#5f7a34', 5);
    },
    antike(c, w, h, x, t) {
      sky(c, w, h, '#6fc0f0', '#fff0d8'); clouds(c, w, h, x * 0.1, t, 'rgba(255,255,255,.9)', 0.06, 0.28); hills(c, w, h, x * 0.25, 0.78, 0.05, 1.7, '#c9c07a', 1); each(w, x * 0.45, h * 1.7, (i, px) => { const s = h / 420, b = h * 0.88; c.fillStyle = '#efe6d0'; c.fillRect(px, b - 14 * s, 250 * s, 14 * s); for (let k = 0; k < 6; k++) { c.fillRect(px + (12 + k * 43) * s, b - 118 * s, 16 * s, 106 * s); c.fillStyle = '#d6cab0'; c.fillRect(px + (23 + k * 43) * s, b - 118 * s, 5 * s, 106 * s); c.fillStyle = '#efe6d0'; } c.fillRect(px - 6 * s, b - 132 * s, 262 * s, 15 * s); c.beginPath(); c.moveTo(px - 10 * s, b - 132 * s); c.lineTo(px + 125 * s, b - 178 * s); c.lineTo(px + 260 * s, b - 132 * s); c.fill(); }); hills(c, w, h, x, 0.9, 0.015, 1, '#d9b878', 3);
    }
  };
  const LIST = Object.keys(P);

  function draw(c, w, h, id, opt = {}) {
    c.save(); c.globalAlpha = opt.alpha === undefined ? 1 : opt.alpha;
    if (opt.alpha !== undefined && opt.alpha < 1) {   // Überblenden: erst fertig malen, dann durchscheinend auftragen
      const b = buf(w, h); (P[id] || P.wiese)(b.c, w, h, opt.x || 0, opt.t || 0); c.drawImage(b.el, 0, 0, b.el.width, b.el.height, 0, 0, w, h);
    } else (P[id] || P.wiese)(c, w, h, opt.x || 0, opt.t || 0);
    c.restore();
  }
  let _b = null;
  function buf(w, h) {
    w = Math.ceil(w); h = Math.ceil(h);
    if (!_b) { const el = document.createElement('canvas'); _b = { el, c: el.getContext('2d') }; }
    if (_b.el.width !== w || _b.el.height !== h) { _b.el.width = w; _b.el.height = h; }
    return _b;
  }
  return { draw, LIST, has: id => !!P[id], rnd, blob, cloud };
})();
