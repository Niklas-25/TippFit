// =====================================================================
// Natur: ein kleiner Wiesenbewohner (nur auf der Bühne, gut versteckt).
// Kann hoppeln, gestreichelt und hochgehoben werden.
// =====================================================================
(function () {
  if (typeof BG === 'undefined' || !BG.layer) return;
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
  const ease = k => k * k * (3 - 2 * k);
  const prng = s => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const rd = a => String.fromCharCode(...a.map((v, i) => v ^ ((i * 29 + 71) & 127)));
  const W = [[1, 8, 100, 125, 80, 49], [118, 81, 47, 47, 9, 118, 71, 34, 29, 122],
    [12, 8, 100, 119, 85, 61, 85, 66, 73, 35, 29, 99, 77, 96, 53, 19, 121, 64, 52, 28, 103, 73, 54, 17, 26, 114, 25, 5, 3, 101, 95, 47, 9]];

  const svg = s => 'url("data:image/svg+xml;utf8,' + encodeURIComponent(s) + '")';
  const HAND = svg('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40"><g stroke="#7a4a2c" stroke-width="1.5" stroke-linejoin="round" fill="#ffdcbc"><path d="M5 22 C5 15 10 12 16 12 L31 12.5 C34 12.6 34 16.4 31 16.5 L23 16.6 L33 17.4 C36 17.7 35.6 21.4 32.8 21.4 L23 21.2 L31.6 22.2 C34.4 22.6 34 26.2 31.2 26 L22 25.6 L28.6 26.8 C31 27.3 30.4 30.6 28 30.4 L16 30 C9 29.6 5 27 5 22 Z"/><path d="M15 12.4 C13.6 8 17 5.6 19.6 7.8 L22.4 12.6" fill="#ffd2ae"/></g><path d="M8 35 q4 -2 8 0 M18 36 q4 -2 8 0" stroke="#ff7aa8" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>') + ' 19 24, pointer';
  const GRAB = svg('<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 36 36"><g stroke="#7a4a2c" stroke-width="1.5" stroke-linejoin="round" fill="#ffdcbc"><path d="M7 16 C7 10 11 8 15 8 L26 8 C30 8 31 11 31 14 L31 22 C31 27 27 30 21 30 L14 30 C9 30 7 26 7 21 Z"/><path d="M13 8.5 L13 16 M19 8.2 L19 16 M25 8.4 L25 16" fill="none"/></g></svg>') + ' 18 18, grabbing';

  // ---------- Haltungen (lokale Einheiten, Blick nach rechts, y nach oben negativ) ----------
  // je Teil: [x, y, a, b, rot]
  const POSE = {
    sit: { rump: [-13, -20, 19], mid: [-2, -24, 17], chest: [10, -18, 14], belly: [0, -11, 20, 11], thigh: [-10, -12, 13, 11, 0], foot: [-6, -2.6, 14, 3.6, 0], paw: [14, -3, 4.6, 3], paw2: [10, -2.6, 4.2, 2.8], tail: [-30, -16, 6.5], head: [17, -35, 0.25] },
    air: { rump: [-16, -20, 16], mid: [0, -23, 15.5], chest: [14, -22, 13], belly: [0, -15, 22, 9], thigh: [-15, -16, 11, 9, -0.5], foot: [-30, -10, 14, 3.4, -0.55], paw: [27, -14, 4.4, 2.8], paw2: [24, -12, 4, 2.6], tail: [-33, -23, 6], head: [26, -34, 0.05] },
    crouch: { rump: [-12, -17, 18.5], mid: [-1, -20, 16.5], chest: [11, -15, 13.5], belly: [0, -9, 20, 10], thigh: [-9, -10, 13.5, 10.5, 0.05], foot: [-5, -2.6, 14.5, 3.6, 0], paw: [16, -3, 4.6, 3], paw2: [12, -2.6, 4.2, 2.8], tail: [-29, -13, 6.5], head: [19, -29, 0.32] },
    loaf: { rump: [-12, -17, 18], mid: [-1, -20, 17], chest: [10, -15, 13.5], belly: [0, -9, 21, 10], thigh: [-10, -10, 13, 10, 0], foot: [-6, -2.6, 14, 3.6, 0], paw: [13, -2.6, 4.4, 2.6], paw2: [9.5, -2.4, 4, 2.5], tail: [-29, -13, 6.5], head: [18, -29, 0.36] },
    hang: { rump: [-9, -16, 16.5], mid: [-1, -24, 16], chest: [9, -24, 13.5], belly: [0, -14, 18, 10], thigh: [-10, -10, 11, 10, 0.95], foot: [-12, 5, 13, 3.4, 1.3], paw: [15, -9, 4.2, 2.8], paw2: [11, -8, 4, 2.6], tail: [-25, -13, 6], head: [17, -39, 0.05] }
  };
  const KEYS = Object.keys(POSE.sit);
  function mixPose(a, b, k) { const o = {}; for (const n of KEYS) o[n] = a[n].map((v, i) => lerp(v, b[n][i], k)); return o; }

  // Flecken: an Körperteile gebunden (Lage relativ zum Radius), feste Form
  const SPOTS = (() => {
    const r = prng(4242), out = [];
    const def = [['mid', -0.12, -0.5, 0.78, 0.5, 9], ['rump', -0.32, -0.42, 0.6, 0.5, 7], ['rump', 0.25, -0.75, 0.35, 0.22, 4], ['mid', 0.42, 0.05, 0.3, 0.28, 4], ['thigh', 0.15, -0.25, 0.42, 0.34, 5], ['chest', -0.15, -0.55, 0.26, 0.2, 3], ['mid', -0.55, 0.2, 0.18, 0.15, 2]];
    for (const [part, dx, dy, sx, sy, n] of def) {
      const blobs = []; for (let i = 0; i < n; i++) blobs.push([dx + (r() - 0.5) * sx * 1.1, dy + (r() - 0.5) * sy * 1.1, (0.35 + r() * 0.45) * Math.max(sx, sy)]);
      out.push({ part, blobs });
    }
    const hairs = []; for (let i = 0; i < 260; i++) hairs.push([r(), r(), r(), r()]);
    return { list: out, hairs };
  })();

  // ---------- Zeichnen ----------
  function fluffRim(ctx, cx, cy, rx, ry, rot, a0, a1, n, len, col, rng) {
    ctx.strokeStyle = col; ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = lerp(a0, a1, (i + rng()) / n), ca = Math.cos(a), sa = Math.sin(a);
      const ex = ca * rx, ey = sa * ry, cr = Math.cos(rot), sr = Math.sin(rot);
      const px = cx + ex * cr - ey * sr, py = cy + ex * sr + ey * cr;
      const nx = ca * cr - sa * sr, ny = ca * sr + sa * cr, L = len * (0.6 + rng() * 0.7), tw = (rng() - 0.5) * 0.7;
      ctx.moveTo(px - nx * 1.2, py - ny * 1.2); ctx.lineTo(px + (nx + tw * ny) * L, py + (ny - tw * nx) * L);
    }
    ctx.stroke();
  }
  function bodyPath(ctx, P) {
    ctx.beginPath();
    for (const n of ['rump', 'mid', 'chest']) { const c = P[n]; ctx.moveTo(c[0] + c[2], c[1]); ctx.arc(c[0], c[1], c[2], 0, TAU); }
    const h = P.head, ch = P.chest, nx = lerp(ch[0], h[0], 0.5), ny = lerp(ch[1], h[1], 0.55); ctx.moveTo(nx + 10.5, ny); ctx.arc(nx, ny, 10.5, 0, TAU);
    const b = P.belly; ctx.moveTo(b[0] + b[2], b[1]); ctx.ellipse(b[0], b[1], b[2], b[3], 0, 0, TAU);
  }
  function earShape(ctx, len, wid) {
    ctx.beginPath(); ctx.moveTo(0, -wid * 0.42);
    ctx.bezierCurveTo(len * 0.35, -wid * 0.62, len * 0.82, -wid * 0.55, len, -wid * 0.08);
    ctx.quadraticCurveTo(len * 1.02, wid * 0.12, len * 0.94, wid * 0.3);
    ctx.bezierCurveTo(len * 0.7, wid * 0.62, len * 0.3, wid * 0.6, 0, wid * 0.42); ctx.closePath();
  }
  function ear(ctx, x, y, ang, len, wid, far, t) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    const g = ctx.createLinearGradient(0, 0, len, 0);
    g.addColorStop(0, far ? '#5a524c' : '#7a716a'); g.addColorStop(0.55, far ? '#4c4540' : '#665d56'); g.addColorStop(1, far ? '#2e2926' : '#3c3531');
    earShape(ctx, len, wid); ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 0.8; ctx.strokeStyle = 'rgba(30,24,20,.55)'; ctx.stroke();
    if (!far) {
      // Innenseite (etwas sichtbar), mit feinen Äderchen und hellen Härchen am Rand
      ctx.save(); ctx.translate(len * 0.12, wid * 0.06); ctx.scale(0.78, 0.5);
      const gi = ctx.createLinearGradient(0, 0, len, 0); gi.addColorStop(0, '#f3c2bc'); gi.addColorStop(0.6, '#e9a8a4'); gi.addColorStop(1, '#c98886');
      earShape(ctx, len, wid); ctx.fillStyle = gi; ctx.fill(); ctx.restore();
      ctx.strokeStyle = 'rgba(200,110,110,.55)'; ctx.lineWidth = 0.45; ctx.beginPath();
      ctx.moveTo(len * 0.2, wid * 0.08); ctx.quadraticCurveTo(len * 0.5, wid * 0.02, len * 0.78, wid * 0.1);
      ctx.moveTo(len * 0.45, wid * 0.05); ctx.lineTo(len * 0.55, wid * 0.2); ctx.moveTo(len * 0.62, wid * 0.08); ctx.lineTo(len * 0.7, -wid * 0.05); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,250,245,.7)'; ctx.lineWidth = 0.4; ctx.beginPath();
      for (let i = 0; i < 9; i++) { const u = 0.2 + i * 0.075; ctx.moveTo(len * u, wid * 0.32); ctx.lineTo(len * (u + 0.03), wid * 0.18); }
      ctx.stroke();
    }
    // Fell-Kante
    ctx.strokeStyle = far ? 'rgba(120,110,100,.5)' : 'rgba(160,150,140,.55)'; ctx.lineWidth = 0.5; ctx.beginPath();
    for (let i = 0; i < 12; i++) { const u = 0.08 + i * 0.075, yy = -wid * (0.42 + Math.sin(u * Math.PI) * 0.16); ctx.moveTo(len * u, yy); ctx.lineTo(len * (u + 0.04), yy - 1.1); }
    ctx.stroke();
    ctx.restore();
  }

  // P: Haltung, F: Gesicht {eye, ear, earFlick, nose, look}
  function drawBody(ctx, P, F, t, hairRng) {
    const rng = prng(77);
    // Schwanz (Blume) hinten
    const tl = P.tail;
    ctx.fillStyle = '#f7f5f1'; ctx.beginPath(); ctx.arc(tl[0], tl[1], tl[2], 0, TAU); ctx.fill();
    ctx.lineWidth = 0.7; fluffRim(ctx, tl[0], tl[1], tl[2], tl[2], 0, 0, TAU, 34, 1.8, 'rgba(255,255,255,.95)', rng);
    fluffRim(ctx, tl[0], tl[1], tl[2], tl[2], 0, Math.PI * 0.2, Math.PI * 0.9, 8, 1.8, 'rgba(170,160,150,.6)', rng);
    // weiche Kontur (trennt das Weiß vom Hintergrund)
    ctx.save(); bodyPath(ctx, P); ctx.lineWidth = 2.4; ctx.strokeStyle = 'rgba(70,60,50,.22)'; ctx.stroke(); ctx.restore();
    // Fell-Kante außen
    ctx.lineWidth = 0.7;
    for (const n of ['rump', 'mid', 'chest']) { const c = P[n]; fluffRim(ctx, c[0], c[1], c[2], c[2], 0, Math.PI * 0.95, Math.PI * 2.05, 64, 1.15, 'rgba(255,255,255,.85)', rng); fluffRim(ctx, c[0], c[1], c[2] - 0.6, c[2] - 0.6, 0, Math.PI, Math.PI * 2, 30, 1.2, 'rgba(225,220,212,.8)', rng); }
    { const b = P.belly; fluffRim(ctx, b[0], b[1], b[2], b[3], 0, 0.1, Math.PI - 0.1, 34, 1.5, 'rgba(236,232,225,.9)', rng); }
    // Körper füllen
    bodyPath(ctx, P);
    const g = ctx.createLinearGradient(0, -44, 0, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#f6f3ee'); g.addColorStop(1, '#dcd6cd');
    ctx.save(); ctx.shadowColor = 'rgba(255,255,255,.85)'; ctx.shadowBlur = 3.5 * Math.abs(ctx.getTransform().a); ctx.fillStyle = g; ctx.fill(); ctx.restore();
    // Flecken (nur im Körper)
    ctx.save(); bodyPath(ctx, P); ctx.clip();
    for (const sp of SPOTS.list) {
      if (sp.part === 'thigh') continue;
      const c = P[sp.part], R = c[2];
      for (const [dx, dy, r] of sp.blobs) {
        const x = c[0] + dx * R, y = c[1] + dy * R, rr = r * R;
        const gg = ctx.createRadialGradient(x, y, rr * 0.2, x, y, rr);
        gg.addColorStop(0, 'rgba(52,47,43,.95)'); gg.addColorStop(0.62, 'rgba(66,60,55,.85)'); gg.addColorStop(1, 'rgba(90,84,78,0)');
        ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU); ctx.fill();
      }
    }
    // Schattierung unten + Licht oben
    const sh = ctx.createLinearGradient(0, -30, 0, 0); sh.addColorStop(0, 'rgba(120,105,90,0)'); sh.addColorStop(1, 'rgba(120,105,90,.22)');
    ctx.fillStyle = sh; ctx.fillRect(-60, -40, 120, 42);
    // feine Haare im Fell
    ctx.lineWidth = 0.55;
    const pts = [P.rump, P.mid, P.chest];
    ctx.beginPath(); ctx.strokeStyle = 'rgba(255,255,255,.3)';
    for (let i = 0; i < 130; i++) { const h = SPOTS.hairs[i], c = pts[i % 3], a = h[0] * TAU, d = Math.sqrt(h[1]) * c[2] * 0.95, x = c[0] + Math.cos(a) * d, y = c[1] + Math.sin(a) * d; ctx.moveTo(x, y); ctx.lineTo(x - 2.2 - h[2] * 1.5, y + 0.6 + h[3]); }
    ctx.stroke();
    ctx.beginPath(); ctx.strokeStyle = 'rgba(120,108,98,.28)';
    for (let i = 130; i < 230; i++) { const h = SPOTS.hairs[i], c = pts[i % 3], a = h[0] * TAU, d = Math.sqrt(h[1]) * c[2] * 0.95, x = c[0] + Math.cos(a) * d, y = c[1] + Math.sin(a) * d; ctx.moveTo(x, y); ctx.lineTo(x - 2 - h[2] * 1.4, y + 0.8 + h[3] * 0.6); }
    ctx.stroke();
    ctx.restore();
  }
  function drawLegs(ctx, P) {
    const rng = prng(91);
    // hinterer Pfotenballen (weit)
    const p2 = P.paw2; ctx.fillStyle = '#e6e1d9'; ctx.beginPath(); ctx.ellipse(p2[0], p2[1], p2[2], p2[3], 0, 0, TAU); ctx.fill();
    // Hinterlauf: Fuß + Keule
    const f = P.foot;
    ctx.save(); ctx.translate(f[0], f[1]); ctx.rotate(f[4]);
    const gf = ctx.createLinearGradient(0, -f[3], 0, f[3]); gf.addColorStop(0, '#ffffff'); gf.addColorStop(1, '#d9d3ca');
    ctx.fillStyle = gf; ctx.beginPath(); ctx.ellipse(0, 0, f[2], f[3], 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(70,60,50,.25)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.lineWidth = 0.6; fluffRim(ctx, 0, 0, f[2], f[3], 0, Math.PI, TAU, 18, 1.1, 'rgba(255,255,255,.9)', rng);
    ctx.strokeStyle = 'rgba(150,140,130,.6)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(f[2] * 0.72, -0.5); ctx.lineTo(f[2] * 0.95, 0.3); ctx.moveTo(f[2] * 0.66, 0.8); ctx.lineTo(f[2] * 0.92, 1.6); ctx.stroke();
    ctx.restore();
    const th = P.thigh;
    ctx.save(); ctx.translate(th[0], th[1]); ctx.rotate(th[4]);
    ctx.lineWidth = 0.7; fluffRim(ctx, 0, 0, th[2], th[3], 0, Math.PI * 0.9, Math.PI * 2.1, 34, 1.5, 'rgba(255,255,255,.9)', rng);
    ctx.beginPath(); ctx.ellipse(0, 0, th[2], th[3], 0, 0, TAU);
    const gt = ctx.createRadialGradient(-th[2] * 0.3, -th[3] * 0.4, 1, 0, 0, th[2] * 1.1); gt.addColorStop(0, '#ffffff'); gt.addColorStop(1, '#e3ddd4');
    ctx.fillStyle = gt; ctx.fill(); ctx.strokeStyle = 'rgba(70,60,50,.16)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.save(); ctx.clip();
    for (const sp of SPOTS.list) if (sp.part === 'thigh') for (const [dx, dy, r] of sp.blobs) {
      const x = dx * th[2], y = dy * th[3], rr = r * th[2];
      const gg = ctx.createRadialGradient(x, y, rr * 0.2, x, y, rr); gg.addColorStop(0, 'rgba(56,50,46,.92)'); gg.addColorStop(1, 'rgba(90,84,78,0)');
      ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU); ctx.fill();
    }
    ctx.restore(); ctx.restore();
    // Vorderpfote
    const p = P.paw; ctx.fillStyle = '#f9f7f3'; ctx.beginPath(); ctx.ellipse(p[0], p[1], p[2], p[3], 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(70,60,50,.22)'; ctx.lineWidth = 0.8; ctx.stroke();
    ctx.strokeStyle = 'rgba(150,140,130,.55)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(p[0] + p[2] * 0.4, p[1] - 1); ctx.lineTo(p[0] + p[2] * 0.6, p[1] + 1.2); ctx.moveTo(p[0] + p[2] * 0.05, p[1] - 1.2); ctx.lineTo(p[0] + p[2] * 0.2, p[1] + 1.4); ctx.stroke();
  }
  function drawHead(ctx, P, F, t) {
    const h = P.head, rng = prng(131);
    ctx.save(); ctx.translate(h[0], h[1]); ctx.rotate(h[2] + (F.look || 0)); ctx.scale(1.14, 1.14);
    // Ohren: Grundwinkel aufrecht, nach hinten gelegt beim Streicheln
    const up = -Math.PI / 2 - 0.22, back = -Math.PI + 0.78, ea = lerp(up, back, F.ear) - (h[2] * 0.6);
    ear(ctx, -3.5, -8.5, ea - 0.2 + (F.earFlick2 || 0), 27, 8.4, true, t);
    // Wangen / Kopf
    ctx.lineWidth = 0.7;
    fluffRim(ctx, -1, 4, 10, 7.5, 0.1, 0.2, Math.PI * 1.05, 30, 1.7, 'rgba(255,255,255,.95)', rng);
    fluffRim(ctx, 0, 0, 12.5, 10.5, 0, Math.PI * 0.9, Math.PI * 1.6, 22, 1.2, 'rgba(255,255,255,.9)', rng);
    ctx.beginPath(); ctx.ellipse(0, 0, 12.5, 10.5, 0, 0, TAU); ctx.ellipse(-1, 4, 10, 7.5, 0.1, 0, TAU); ctx.ellipse(8.5, 2.5, 6.4, 6, 0, 0, TAU);
    ctx.save(); ctx.strokeStyle = 'rgba(70,60,50,.22)'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    const gh = ctx.createLinearGradient(0, -11, 0, 10); gh.addColorStop(0, '#ffffff'); gh.addColorStop(1, '#e8e3db');
    ctx.fillStyle = gh; ctx.fill();
    ctx.save(); ctx.clip();
    // dunkle Stelle zwischen den Ohren
    const gc = ctx.createRadialGradient(-3, -9.5, 0.5, -3, -9.5, 6.5); gc.addColorStop(0, 'rgba(70,63,58,.9)'); gc.addColorStop(1, 'rgba(90,84,78,0)');
    ctx.fillStyle = gc; ctx.beginPath(); ctx.arc(-3, -9.5, 6.5, 0, TAU); ctx.fill();
    // Augenring
    const gr = ctx.createRadialGradient(3.2, -2.6, 2.4, 3.2, -2.6, 5.6); gr.addColorStop(0, 'rgba(58,52,48,.95)'); gr.addColorStop(0.7, 'rgba(70,64,58,.75)'); gr.addColorStop(1, 'rgba(90,84,78,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(3.2, -2.6, 5.6, 5, 0, 0, TAU); ctx.fill();
    // „Schmetterling“ an der Schnauze
    ctx.fillStyle = '#433c37'; ctx.beginPath();
    ctx.moveTo(14.6, 2.2); ctx.quadraticCurveTo(13.8, -3.4, 9.4, -4.2); ctx.quadraticCurveTo(6.6, -3.8, 6.2, -0.6);
    ctx.quadraticCurveTo(5.8, 3.4, 8.2, 6.2); ctx.quadraticCurveTo(12, 7.6, 14.6, 4.6); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 0.6; fluffRim(ctx, 10, 1.2, 4.4, 5, 0.3, Math.PI * 0.6, Math.PI * 1.6, 14, 1.4, 'rgba(70,63,58,.85)', rng);
    // weiße Blesse vom Kopf über den Nasenrücken
    ctx.strokeStyle = '#ffffff'; ctx.lineCap = 'round'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(5.5, -10); ctx.quadraticCurveTo(10.5, -6.5, 13.6, -1.2); ctx.stroke();
    ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(13.4, -1.6); ctx.lineTo(14.6, 0.6); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(10.6, -1.4, 1.3, 1.1, 0, 0, TAU); ctx.fill();
    ctx.restore();
    // Auge
    if (F.eye > 0.15) {
      ctx.save(); ctx.translate(3.4, -2.6); ctx.scale(1, F.eye);
      ctx.fillStyle = '#2a1a12'; ctx.beginPath(); ctx.ellipse(0, 0, 3, 2.85, 0, 0, TAU); ctx.fill();
      const ge = ctx.createRadialGradient(0.3, 0.3, 0.4, 0, 0, 3); ge.addColorStop(0, '#0c0806'); ge.addColorStop(0.7, '#1a100b'); ge.addColorStop(1, '#4a2e1e');
      ctx.fillStyle = ge; ctx.beginPath(); ctx.ellipse(0, 0, 2.75, 2.6, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.beginPath(); ctx.arc(-0.9, -1.1, 0.85, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.arc(1.1, 1.0, 0.45, 0, TAU); ctx.fill();
      ctx.restore();
    } else {
      ctx.strokeStyle = '#1e1410'; ctx.lineWidth = 0.9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0.8, -2.4); ctx.quadraticCurveTo(3.4, -0.6, 6, -2.4); ctx.stroke();
    }
    // Nase (zuckt)
    const nz = 1 + Math.max(0, Math.sin(F.nose)) * 0.22;
    ctx.save(); ctx.translate(14.3, 1.4); ctx.scale(1, nz);
    ctx.fillStyle = '#9a7470'; ctx.beginPath(); ctx.moveTo(-1.2, -1); ctx.quadraticCurveTo(0.6, -1.6, 1.1, -0.3); ctx.quadraticCurveTo(0.6, 0.9, -0.3, 0.8); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(60,45,40,.7)'; ctx.lineWidth = 0.55; ctx.beginPath(); ctx.moveTo(14, 2.3); ctx.lineTo(13.6, 4.2); ctx.quadraticCurveTo(12.6, 5.4, 11.6, 5); ctx.stroke();
    // Kinn
    ctx.fillStyle = '#f2eee8'; ctx.beginPath(); ctx.ellipse(10.5, 6.6, 3, 1.8, 0.2, 0, TAU); ctx.fill();
    // Schnurrhaare (lang, weiß, mit leichtem Schatten)
    const wh = [[12.4, 2.6, 21, -0.32], [12.6, 3.2, 23, -0.08], [12.4, 3.8, 22, 0.16], [12, 4.4, 19, 0.36], [12.8, 2.2, 17, -0.55], [11.8, 3.4, 18, 0.02]];
    const sway = Math.sin(F.nose) * 0.04;
    for (const pass of [0, 1]) {
      ctx.strokeStyle = pass ? 'rgba(255,255,255,.95)' : 'rgba(60,50,40,.28)'; ctx.lineWidth = pass ? 0.45 : 0.9;
      ctx.beginPath();
      for (const [x, y, L, a] of wh) { const aa = a + sway; ctx.moveTo(x, y + (pass ? 0 : 0.3)); ctx.quadraticCurveTo(x + Math.cos(aa) * L * 0.55, y + Math.sin(aa) * L * 0.55 - 1.2, x + Math.cos(aa + 0.12) * L, y + Math.sin(aa + 0.12) * L + 1.5); }
      ctx.moveTo(5, -6.5); ctx.quadraticCurveTo(9, -10, 13, -10.5); ctx.moveTo(4.4, -6.8); ctx.quadraticCurveTo(7, -11, 10.5, -13);
      ctx.stroke();
    }
    // vorderes Ohr
    ear(ctx, -0.8, -9.6, ea + (F.earFlick || 0), 28, 9, false, t);
    ctx.restore();
  }
  // Gesamtes Tier: x,y = Boden unter der Körpermitte; k = Größe; dir = ±1
  function drawAnimal(ctx, x, y, k, dir, P, F, t, rot = 0) {
    ctx.save(); ctx.translate(x, y); ctx.scale(dir * k, k); if (rot) { ctx.translate(0, -24); ctx.rotate(rot); ctx.translate(0, 24); }
    // weites Ohr wird im Kopf gezeichnet; Körper, Beine, Kopf
    drawBody(ctx, P, F, t);
    drawLegs(ctx, P);
    drawHead(ctx, P, F, t);
    ctx.restore();
  }
  function heart(ctx, x, y, s, col) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y + s * 0.35);
    ctx.bezierCurveTo(x - s, y - s * 0.4, x - s * 0.45, y - s * 1.1, x, y - s * 0.5);
    ctx.bezierCurveTo(x + s * 0.45, y - s * 1.1, x + s, y - s * 0.4, x, y + s * 0.35); ctx.fill();
  }
  function forgetMeNot(ctx, x, y, s, t, k) {
    ctx.strokeStyle = '#3f8a34'; ctx.lineWidth = 1; ctx.beginPath();
    const fl = [[-4, -9], [1, -13], [5, -8], [-1, -5], [3, -15.5]];
    for (const [fx, fy] of fl) { ctx.moveTo(x + fx * 0.4, y); ctx.quadraticCurveTo(x + fx * 0.8, y + fy * 0.5, x + fx * s, y + fy * s); }
    ctx.stroke();
    for (let i = 0; i < fl.length; i++) {
      const [fx, fy] = fl[i], cx = x + fx * s + Math.sin(t * 2 + i) * 0.6, cy = y + fy * s + (k ? -Math.abs(Math.sin(k * 9)) * 2 : 0);
      ctx.fillStyle = '#6aa8ff';
      for (let p = 0; p < 5; p++) { const a = p / 5 * TAU + i; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 1.5 * s, cy + Math.sin(a) * 1.5 * s, 1.05 * s, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(cx, cy, 0.7 * s, 0, TAU); ctx.fill();
    }
  }

  // ---------- Verhalten ----------
  const st = { on: false };
  function size(S) { return clamp(S.h / 820, 0.9, 1.3) * 1.3; }
  function ground(S) { return S.h - 14; }
  function tuft(S) { return { x: Math.round(S.w * 0.885), y: S.h - 6 }; }
  function reset() { Object.assign(st, { on: false, R: null, taps: 0, tapT: 0, peek: 0, peekT: 0, nextPeek: 40 + Math.random() * 60, prints: [], hearts: [], card: null, cardShown: false, wiggle: 0 }); }
  reset();
  function spawn(S, x) {
    const g = ground(S);
    st.R = { x, y: g, alt: 0, dir: x > S.w / 2 ? -1 : 1, mode: 'emerge', t: 0, u: 0, plan: 0, next: 1.5, eye: 1, blink: 2, earF: 0, earF2: 0, nose: 0, look: 0, pet: 0, petAcc: 0, lift: 0, hold: null, vy: 0, squash: 0, hopH: 0, hopL: 0, x0: x, x1: x, crouch: 0, tw: 0 };
    st.on = true;
  }
  function hitAnimal(S, x, y) {
    const R = st.R; if (!R || R.mode === 'emerge') return false;
    const k = size(S), cx = R.x + R.dir * 4 * k, cy = R.y - R.alt - 26 * k;
    const dx = (x - cx) / (36 * k), dy = (y - cy) / (34 * k);
    return dx * dx + dy * dy <= 1;
  }
  function startHop(S, R, big) {
    const k = size(S), L = (big ? 10 : 30 + Math.random() * 16) * k;
    let x1 = R.x + R.dir * L;
    if (x1 < S.w * 0.06 || x1 > S.w * 0.94) { R.dir = -R.dir; x1 = R.x + R.dir * L; }
    R.mode = big ? 'binky' : 'hop'; R.u = 0; R.x0 = R.x; R.x1 = x1; R.hopH = (big ? 46 : 18 + Math.random() * 8) * k; R.dur = big ? 0.62 : 0.4 + Math.random() * 0.06;
  }
  function land(S, R) {
    const k = size(S);
    st.prints.push({ x: R.x - R.dir * 6 * k, y: R.y, dir: R.dir, k, a: 1 });
    if (st.prints.length > 40) st.prints.shift();
    R.squash = 0.16; R.alt = 0;
  }
  function update(S, dt) {
    const R = st.R; if (!R) return;
    const k = size(S), g = ground(S);
    R.y = g; R.t += dt;
    // Gesicht: blinzeln, Nase, Ohren
    R.blink -= dt; if (R.blink < 0) { R.blink = 2 + Math.random() * 4; R.bl = 0.16; }
    R.bl = Math.max(0, (R.bl || 0) - dt);
    const eyeT = R.pet > 0.45 ? 0 : R.bl > 0 ? 0.1 : 1;
    R.eye = lerp(R.eye, eyeT, Math.min(1, dt * 14));
    R.nose += dt * (R.pet > 0.4 ? 9 : R.mode === 'sit' ? 22 : 12);
    if (Math.random() < dt * 0.25) R.ef = 0.4;
    R.ef = Math.max(0, (R.ef || 0) - dt); R.earF = Math.sin(R.ef * 26) * R.ef * 0.5;
    if (Math.random() < dt * 0.15) R.ef2 = 0.35;
    R.ef2 = Math.max(0, (R.ef2 || 0) - dt); R.earF2 = Math.sin(R.ef2 * 24) * R.ef2 * 0.45;
    R.squash = Math.max(0, R.squash - dt);
    if (R.down && !R.hold && performance.now() - R.down.t > 500) { R.holdPet = true; R.petting = 0.3; }   // langes Halten (Touch) streichelt
    R.petting = Math.max(0, (R.petting || 0) - dt);
    R.pet = lerp(R.pet, R.petting > 0 ? 1 : 0, Math.min(1, dt * (R.petting > 0 ? 3 : 1.2)));
    if (R.petting > 0 && !R.hold) {
      R.petAcc += dt;
      if (Math.random() < dt * 5) st.hearts.push({ x: R.x + R.dir * (4 + Math.random() * 14) * k, y: R.y - (44 + Math.random() * 14) * k, vy: -24 - Math.random() * 16, a: 1, s: (4 + Math.random() * 3) * k, ph: Math.random() * TAU });
      if (R.petAcc > 2.2 && !st.card) openCard(S);
    }
    if (R.hold) {
      // hochgehoben: folgt der Hand, Beine baumeln
      R.lift = lerp(R.lift, 1, Math.min(1, dt * 8));
      const tx = clamp(R.hold.x, 30, S.w - 30), ty = clamp(R.hold.y + 26 * k, 60, g);
      R.x = lerp(R.x, tx, Math.min(1, dt * 14)); R.alt = Math.max(0, g - lerp(g - R.alt, ty, Math.min(1, dt * 14)));
      R.tw += dt; R.mode = 'held';
      return;
    }
    R.lift = lerp(R.lift, 0, Math.min(1, dt * 6));
    if (R.mode === 'emerge') { R.u += dt / 0.9; if (R.u >= 1) { R.mode = 'sit'; R.next = 1; } return; }
    if (R.mode === 'fall') {
      R.vy += 900 * dt; R.alt -= R.vy * dt;
      if (R.alt <= 0) { land(S, R); R.mode = 'sit'; R.next = 0.8 + Math.random(); }
      return;
    }
    if (R.mode === 'hop' || R.mode === 'binky') {
      R.u += dt / R.dur;
      const u = Math.min(1, R.u);
      R.x = lerp(R.x0, R.x1, ease(u)); R.alt = Math.sin(u * Math.PI) * R.hopH;
      if (R.u >= 1) {
        land(S, R);
        if (R.plan > 0) { R.plan--; R.mode = 'pre'; R.u = 0; } else { R.mode = 'sit'; R.next = 1.5 + Math.random() * 4; }
      }
      return;
    }
    if (R.mode === 'pre') { R.u += dt / 0.12; if (R.u >= 1) startHop(S, R, false); return; }
    // sitzen
    R.look = lerp(R.look, Math.sin(R.t * 0.7) * 0.05, dt * 2);
    if (R.pet > 0.2) return;
    R.next -= dt;
    if (R.next < 0) {
      const r = Math.random();
      if (r < 0.12) { R.dir = -R.dir; R.next = 1 + Math.random() * 2; }
      else if (r < 0.2 && R.petAcc > 0.5) { R.mode = 'pre'; R.u = 0; R.plan = 0; R.wantBinky = true; }
      else { R.plan = Math.floor(Math.random() * 4); R.mode = 'pre'; R.u = 0; if (Math.random() < 0.4) R.dir = R.x > S.w * 0.6 ? -1 : R.x < S.w * 0.4 ? 1 : R.dir; }
    }
  }
  function poseOf(R) {
    let P = POSE.sit;
    if (R.mode === 'hop' || R.mode === 'binky') {
      const u = clamp(R.u, 0, 1), e = u < 0.5 ? ease(u / 0.5) : 1 - ease((u - 0.5) / 0.5) * 0.85;
      P = mixPose(POSE.sit, POSE.air, e);
    } else if (R.mode === 'pre') P = mixPose(POSE.sit, POSE.crouch, ease(clamp(R.u, 0, 1)));
    else if (R.mode === 'fall') P = mixPose(POSE.sit, POSE.air, 0.4);
    if (R.squash > 0) P = mixPose(P, POSE.crouch, R.squash / 0.16 * 0.8);
    if (R.pet > 0.01) P = mixPose(P, POSE.loaf, R.pet);
    if (R.lift > 0.01) {
      const H = POSE.hang, sw = Math.sin(R.tw * 5) * 0.12, Hs = Object.assign({}, H, { foot: [H.foot[0] + sw * 8, H.foot[1], H.foot[2], H.foot[3], H.foot[4] + sw], paw: [H.paw[0] + sw * 5, H.paw[1], H.paw[2], H.paw[3]] });
      P = mixPose(P, Hs, R.lift);
    }
    return P;
  }

  // ---------- Rahmen mit Text ----------
  function openCard(S) { st.card = { k: 0, close: 0, hover: 0 }; const sn = BG.U.sound && BG.U.sound(); if (sn && sn.tone) { sn.tone({ freq: 523, dur: 0.5, type: 'sine', vol: 0.035 }); setTimeout(() => sn.tone({ freq: 784, dur: 0.7, type: 'sine', vol: 0.03 }), 160); } }
  function cardBox(S) { const cw = Math.min(520, S.w - 40), ch = Math.min(250, cw * 0.5); return { x: (S.w - cw) / 2, y: Math.max(70, S.h * 0.16), w: cw, h: ch }; }
  function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function paw(ctx, x, y, s, a) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.beginPath(); ctx.ellipse(0, 0, s * 1.1, s * 0.85, 0, 0, TAU);
    for (const [px, py] of [[-1.1, -1.3], [-0.35, -1.75], [0.45, -1.75], [1.15, -1.3]]) { ctx.moveTo(px * s + s * 0.42, py * s); ctx.ellipse(px * s, py * s, s * 0.42, s * 0.52, 0, 0, TAU); }
    ctx.fill(); ctx.restore();
  }
  function drawCard(S, ctx, t, dt) {
    const c = st.card; if (!c) return;
    c.k = Math.min(1, c.k + dt * 1.4); if (c.close) { c.close += dt * 2; if (c.close >= 1) { st.card = null; return; } }
    const B = cardBox(S), a = ease(c.k) * (1 - (c.close ? ease(Math.min(1, c.close)) : 0));
    c.hover = lerp(c.hover, S.mouse.inside && S.mouse.x > B.x && S.mouse.x < B.x + B.w && S.mouse.y > B.y && S.mouse.y < B.y + B.h ? 1 : 0, Math.min(1, dt * 8));
    ctx.save(); ctx.globalAlpha = a;
    const sc = 0.94 + 0.06 * ease(c.k) + c.hover * 0.015, cx = B.x + B.w / 2, cy = B.y + B.h / 2;
    ctx.translate(cx, cy + (1 - ease(c.k)) * 18); ctx.scale(sc, sc); ctx.translate(-cx, -cy);
    // Schatten + Holzrahmen
    ctx.fillStyle = 'rgba(20,40,10,.28)'; rrect(ctx, B.x + 4, B.y + 8, B.w, B.h, 18); ctx.fill();
    const wd = ctx.createLinearGradient(B.x, B.y, B.x + B.w, B.y + B.h); wd.addColorStop(0, '#8a5a30'); wd.addColorStop(0.5, '#b47c46'); wd.addColorStop(1, '#7a4c26');
    ctx.fillStyle = wd; rrect(ctx, B.x, B.y, B.w, B.h, 18); ctx.fill();
    ctx.strokeStyle = 'rgba(60,32,12,.35)'; ctx.lineWidth = 1;
    for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(B.x + 10, B.y + 6 + i * (B.h - 12) / 8); ctx.bezierCurveTo(B.x + B.w * 0.3, B.y + 3 + i * (B.h - 12) / 8, B.x + B.w * 0.7, B.y + 9 + i * (B.h - 12) / 8, B.x + B.w - 10, B.y + 6 + i * (B.h - 12) / 8); ctx.stroke(); }
    const gold = ctx.createLinearGradient(B.x, B.y, B.x + B.w, B.y); gold.addColorStop(0, '#d8b260'); gold.addColorStop(0.5, '#fff0b8'); gold.addColorStop(1, '#c89a48');
    ctx.strokeStyle = gold; ctx.lineWidth = 2.5; rrect(ctx, B.x + 9, B.y + 9, B.w - 18, B.h - 18, 12); ctx.stroke();
    // Papier
    const ix = B.x + 14, iy = B.y + 14, iw = B.w - 28, ih = B.h - 28;
    const pg = ctx.createLinearGradient(ix, iy, ix, iy + ih); pg.addColorStop(0, '#fffaf0'); pg.addColorStop(1, '#f3ead6');
    ctx.fillStyle = pg; rrect(ctx, ix, iy, iw, ih, 10); ctx.fill();
    // Ecken: kleine blaue Blüten
    for (const [fx, fy] of [[ix + 14, iy + 16], [ix + iw - 14, iy + 16], [ix + 14, iy + ih - 6], [ix + iw - 14, iy + ih - 6]]) forgetMeNot(ctx, fx, fy, 0.8, t, 0);
    // Bild (oval) mit kleinem Wiesenstück
    const pr = Math.min(ih * 0.4, iw * 0.17), px = ix + pr + 26, py = iy + ih / 2;
    ctx.save(); ctx.beginPath(); ctx.ellipse(px, py, pr, pr * 1.12, 0, 0, TAU); ctx.clip();
    const sk = ctx.createLinearGradient(0, py - pr * 1.12, 0, py + pr * 1.12); sk.addColorStop(0, '#bfe4ff'); sk.addColorStop(0.62, '#e6f6e2'); sk.addColorStop(0.63, '#8cc873'); sk.addColorStop(1, '#5fa548');
    ctx.fillStyle = sk; ctx.fillRect(px - pr, py - pr * 1.2, pr * 2, pr * 2.4);
    const mk = pr / 46, F = { eye: (Math.sin(t * 0.9) > 0.985) ? 0.1 : 1, ear: 0, nose: t * 18, earFlick: Math.sin(t * 3) * 0.03 * c.hover, earFlick2: 0, look: 0 };
    drawAnimal(ctx, px - 4 * mk, py + pr * 0.82, mk, 1, POSE.sit, F, t);
    ctx.restore();
    ctx.strokeStyle = gold; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(px, py, pr, pr * 1.12, 0, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(120,80,30,.4)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(px, py, pr + 3, pr * 1.12 + 3, 0, 0, TAU); ctx.stroke();
    // Schrift
    const tx = px + pr + 22, tw = ix + iw - 16 - tx, mid = tx + tw / 2;
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#4a3020';
    let fs = Math.min(46, tw / 3.6); ctx.font = `600 ${fs}px Georgia, "Times New Roman", serif`;
    ctx.fillText(rd(W[0]), mid, iy + ih * 0.36);
    ctx.fillStyle = '#8a6a48'; ctx.font = `${Math.round(fs * 0.36)}px Georgia, serif`;
    const dY = iy + ih * 0.5; ctx.fillText(rd(W[1]), mid, dY);
    heart(ctx, mid - ctx.measureText(rd(W[1])).width / 2 - 10, dY - fs * 0.13, fs * 0.13, '#e07a8a');
    ctx.strokeStyle = 'rgba(160,120,70,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(mid - tw * 0.32, dY + 12); ctx.lineTo(mid + tw * 0.32, dY + 12); ctx.stroke();
    let f2 = Math.round(fs * 0.42); ctx.font = `italic ${f2}px Georgia, serif`;
    const s3 = rd(W[2]);
    if (ctx.measureText(s3).width > tw) {
      const ws = s3.split(' '), l1 = ws.slice(0, 2).join(' '), l2 = ws.slice(2).join(' ');
      ctx.fillStyle = '#5a3e28'; ctx.fillText('„' + l1, mid, dY + 12 + f2 * 1.4); ctx.fillText(l2 + '“', mid, dY + 12 + f2 * 2.6);
    } else { ctx.fillStyle = '#5a3e28'; ctx.fillText('„' + s3 + '“', mid, dY + 12 + f2 * 1.6); }
    // Pfotenspur, die quer über das Papier läuft
    ctx.fillStyle = 'rgba(140,100,60,.32)';
    const n = 7, run = (t * 0.35) % 1;
    for (let i = 0; i < n; i++) {
      const u = (i / n + run) % 1, xx = ix + 20 + u * (iw - 40), yy = iy + ih - 13 + (i % 2 ? -4 : 3), al = Math.sin(u * Math.PI);
      ctx.globalAlpha = a * al * 0.9; paw(ctx, xx, yy, 2.6, Math.PI / 2);
    }
    ctx.restore();
  }

  // ---------- Schicht für „Natur“ ----------
  const L = {
    init(S) { if (!st.R) reset(); },
    stageChange(S, on) { if (!on) reset(); },
    destroy() { reset(); },
    resize(S) { if (st.R) st.R.x = clamp(st.R.x, 30, S.w - 30); },
    draw(S) {
      const ctx = S.ctx, t = S.t, dt = Math.min(S.dt, 0.05), k = size(S);
      if (!S.stage) return;
      const tf = tuft(S);
      // kleine Blüten am Rand (versteckter Startpunkt)
      st.wiggle = Math.max(0, st.wiggle - dt);
      if (!st.on) {
        st.nextPeek -= dt;
        if (st.nextPeek < 0 && !st.peek) { if (Math.random() < 0.08) { st.peek = 1; st.peekT = 0; } st.nextPeek = 50 + Math.random() * 70; }
        if (st.peek) {
          st.peekT += dt;
          const up = st.peekT < 0.6 ? ease(st.peekT / 0.6) : st.peekT > 3.4 ? 1 - ease(Math.min(1, (st.peekT - 3.4) / 0.6)) : 1;
          if (st.peekT > 4) st.peek = 0;
          ctx.save(); ctx.beginPath(); ctx.rect(tf.x - 40, 0, 80, tf.y - 8); ctx.clip();
          ctx.translate(tf.x - 14, tf.y + 10 - up * 22 * k); ctx.scale(k, k);
          ear(ctx, -3, 0, -Math.PI / 2 - 0.3 + Math.sin(t * 5) * 0.05, 27, 8.4, true, t); ear(ctx, 2, 0, -Math.PI / 2 - 0.05 + Math.sin(t * 4 + 1) * 0.05, 28, 9, false, t);
          ctx.restore();
        }
        forgetMeNot(ctx, tf.x, tf.y, 0.95, t, st.wiggle);
        if (st.taps && performance.now() - st.tapT > 3000) st.taps = 0;
        return;
      }
      update(S, dt);
      const R = st.R, g = ground(S);
      // Spuren im Gras
      ctx.fillStyle = 'rgba(60,80,30,.28)';
      st.prints = st.prints.filter(p => {
        p.a -= dt / 9; if (p.a <= 0) return false;
        ctx.globalAlpha = p.a * 0.8;
        ctx.save(); ctx.translate(p.x, p.y + 2); ctx.scale(p.dir, 1);
        ctx.beginPath(); ctx.ellipse(-4 * p.k, 0, 5 * p.k, 1.6 * p.k, 0, 0, TAU); ctx.ellipse(-4 * p.k, 3 * p.k, 5 * p.k, 1.6 * p.k, 0, 0, TAU);
        ctx.ellipse(8 * p.k, 0.6 * p.k, 1.8 * p.k, 1.2 * p.k, 0, 0, TAU); ctx.ellipse(10 * p.k, 2.6 * p.k, 1.8 * p.k, 1.2 * p.k, 0, 0, TAU); ctx.fill();
        ctx.restore(); return true;
      });
      ctx.globalAlpha = 1;
      // Schatten
      const sh = clamp(1 - R.alt / (120 * k), 0.25, 1);
      ctx.fillStyle = `rgba(20,50,10,${0.28 * sh})`; ctx.beginPath(); ctx.ellipse(R.x - R.dir * 2 * k, g + 1, 30 * k * sh, 4.5 * k * sh, 0, 0, TAU); ctx.fill();
      if (R.mode === 'emerge') {
        const u = ease(Math.min(1, R.u));
        ctx.save(); ctx.globalAlpha = Math.min(1, R.u * 3);
        ctx.beginPath(); ctx.rect(0, 0, S.w, g + 2); ctx.clip();
        drawAnimal(ctx, R.x, g + (1 - u) * 50 * k, k, R.dir, POSE.sit, { eye: 1, ear: 0, nose: R.t * 20, earFlick: 0, earFlick2: 0, look: 0 }, t);
        ctx.restore();
      } else {
        const P = poseOf(R), F = { eye: R.eye, ear: Math.max(R.pet * 0.85, (R.mode === 'hop' || R.mode === 'binky') ? 0.25 : 0, R.lift * 0.3), nose: R.nose, earFlick: R.earF, earFlick2: R.earF2, look: R.look };
        let rot = 0;
        if (R.mode === 'hop') rot = -Math.sin(clamp(R.u, 0, 1) * TAU) * 0.12;
        if (R.mode === 'binky') rot = Math.sin(clamp(R.u, 0, 1) * Math.PI * 3) * 0.35;
        if (R.lift > 0.01) rot = lerp(rot, -0.55 + Math.sin(R.tw * 3) * 0.05, R.lift);
        drawAnimal(ctx, R.x, g - R.alt, k, R.dir, P, F, t, rot);
      }
      // Grashalme vor den Pfoten
      ctx.strokeStyle = '#4a9038'; ctx.lineWidth = 1.6; ctx.beginPath();
      for (let i = 0; i < 9; i++) { const bx = R.x + (i - 4) * 7 * k, hh = (8 + (i * 7 % 5) * 2) * k; ctx.moveTo(bx, g + 8); ctx.quadraticCurveTo(bx + 1, g + 8 - hh * 0.6, bx + Math.sin(t * 2 + i) * 2, g + 8 - hh); }
      ctx.stroke();
      // Herzchen
      st.hearts = st.hearts.filter(hh => { hh.y += hh.vy * dt; hh.a -= dt * 0.7; if (hh.a <= 0) return false; ctx.globalAlpha = hh.a; heart(ctx, hh.x + Math.sin(t * 3 + hh.ph) * 4, hh.y, hh.s, '#ff6f9a'); return true; });
      ctx.globalAlpha = 1;
      drawCard(S, ctx, t, dt);
      if (R.wantBinky && R.mode === 'pre' && R.u >= 0.95) { R.wantBinky = false; startHop(S, R, true); }
    },
    pointer(S, type, p) {
      if (!S.stage) return false;
      const R = st.R;
      if (type === 'down') {
        if (st.card && !st.card.close) { const B = cardBox(S); if (p.x > B.x && p.x < B.x + B.w && p.y > B.y && p.y < B.y + B.h) { st.card.close = 0.001; if (R) R.petAcc = -1.5; if (R && R.mode === 'sit') { R.mode = 'pre'; R.u = 0; R.plan = 0; R.wantBinky = true; } return true; } }
        if (!st.on) {
          const tf = tuft(S), k = size(S);
          if (Math.hypot(p.x - tf.x, p.y - (tf.y - 10)) < 16 || (st.peek && Math.abs(p.x - (tf.x - 14)) < 22 * k && p.y > tf.y - 50 * k && p.y < tf.y)) {
            st.wiggle = 0.35; st.taps = performance.now() - st.tapT < 3000 ? st.taps + 1 : 1; st.tapT = performance.now();
            if (st.taps >= 3 || st.peek) { st.taps = 0; st.peek = 0; spawn(S, tf.x - 14); }
            return true;
          }
          return false;
        }
        if (R && hitAnimal(S, p.x, p.y)) { R.down = { x: p.x, y: p.y, t: performance.now() }; return true; }
        return false;
      }
      if (!R) return false;
      if (type === 'move') {
        if (R.down && !R.hold) {
          const d = Math.hypot(p.x - R.down.x, p.y - R.down.y);
          if (d > 10 && !R.holdPet) { R.hold = { x: p.x, y: p.y }; R.mode = 'held'; R.tw = 0; }
          else if (performance.now() - R.down.t > 500) { R.holdPet = true; R.petting = 0.3; }
        }
        if (R.hold) { R.hold.x = p.x; R.hold.y = p.y; return true; }
        if (hitAnimal(S, p.x, p.y)) {
          const v = R.lastP ? Math.hypot(p.x - R.lastP.x, p.y - R.lastP.y) : 0; R.lastP = { x: p.x, y: p.y };
          if (v > 1.5) R.petting = 0.35;
        } else R.lastP = null;
        return false;
      }
      if (type === 'up') {
        const was = R.down; R.down = null;
        if (R.hold) { R.hold = null; R.mode = 'fall'; R.vy = 0; R.holdPet = false; return true; }
        if (R.holdPet) { R.holdPet = false; return true; }
        if (was && performance.now() - was.t < 400 && (R.mode === 'sit')) { R.mode = 'pre'; R.u = 0; R.plan = 0; R.wantBinky = true; return true; }
      }
      return false;
    },
    cursor(S, x, y) {
      if (!S.stage) return '';
      const R = st.R;
      if (R && R.hold) return GRAB;
      if (R && hitAnimal(S, x, y)) return HAND;
      if (st.card) { const B = cardBox(S); if (x > B.x && x < B.x + B.w && y > B.y && y < B.y + B.h) return 'pointer'; }
      return '';
    }
  };
  BG.layer('nature', L);
})();
