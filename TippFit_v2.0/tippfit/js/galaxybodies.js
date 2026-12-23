// =====================================================================
// v2.8: Planeten und Kometen für das Design „Galaxie“ (gezeichnet von js/galaxyfx.js)
// • Planeten: echte Kugeln. Eine selbst berechnete Oberfläche (Rauschen) wird auf die Kugel gelegt, dreht sich
//   langsam und wird vom Kern der Galaxie beleuchtet (Tag- und Nachtseite, Lufthülle, Ringe mit Schatten).
// • Kometen: heller Kern mit Hülle und zwei Schweife wie in echt – ein gerader blauer aus Gas (zeigt vom Licht
//   weg) und ein breiter, gebogener aus Staub. Ein Komet verschwindet erst, wenn auch der Schweif draußen ist.
// =====================================================================

const GalaxyBodies = (() => {
  const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // ---------- Rauschen (nahtlos rund um die Kugel, weil im Raum berechnet) ----------
  const hash = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
  const sm = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
  function noise(x, y, z) {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = sm(x - X), v = sm(y - Y), w = sm(z - Z);
    return mix(mix(mix(hash(X, Y, Z), hash(X + 1, Y, Z), u), mix(hash(X, Y + 1, Z), hash(X + 1, Y + 1, Z), u), v),
      mix(mix(hash(X, Y, Z + 1), hash(X + 1, Y, Z + 1), u), mix(hash(X, Y + 1, Z + 1), hash(X + 1, Y + 1, Z + 1), u), v), w);
  }
  const fbm = (x, y, z, o = 4) => { let s = 0, a = 0.5, n = 0; for (let i = 0; i < o; i++) { s += a * noise(x, y, z); n += a; a *= 0.5; x = x * 2.03 + 7; y = y * 2.03 + 3; z = z * 2.03 + 5; } return s / n; };
  const ramp = (stops, t) => { t = clamp(t, 0, 1); for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) { const a = stops[i - 1], b = stops[i], k = (t - a[0]) / (b[0] - a[0] || 1); return [0, 1, 2].map(c => a[1][c] + (b[1][c] - a[1][c]) * k); } return stops[stops.length - 1][1]; };

  // Oberfläche eines Punktes (Einheitskugel) → [r, g, b, Glanz]
  const SURF = {
    // Gasriese: Bänder, vom Wind verwirbelt, dazu ein großer Sturm
    gas(x, y, z) {
      const wob = (fbm(x * 2.2, y * 5, z * 2.2) - 0.5) * 0.17 + (fbm(x * 6, y * 16, z * 6, 3) - 0.5) * 0.09;
      const b = 0.5 + 0.5 * Math.sin((y + wob) * 13), f = fbm(x * 3, y * 22, z * 3, 3);
      const c = ramp([[0, [92, 52, 110]], [0.3, [168, 92, 138]], [0.55, [236, 164, 140]], [0.8, [255, 218, 178]], [1, [255, 240, 220]]], b * 0.72 + f * 0.34 - 0.05);
      const dx = x - 0.62, dy = (y + 0.3) * 1.9, dz = z - 0.72, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d < 0.36) { const k = sm(1 - d / 0.36), s = 0.5 + 0.5 * Math.sin(d * 46 + Math.atan2(dy, dx) * 2); return [mix(c[0], 214 + 30 * s, k), mix(c[1], 92 + 44 * s, k), mix(c[2], 92 + 30 * s, k), 0]; }
      return [c[0], c[1], c[2], 0];
    },
    // Wasserwelt: Meere, Land, Eiskappen und Wolken
    ocean(x, y, z) {
      const h = fbm(x * 1.7 + 4, y * 1.7, z * 1.7, 6), lat = Math.abs(y), sea = h < 0.52;
      let c = sea ? ramp([[0, [8, 34, 92]], [0.38, [10, 62, 138]], [0.49, [24, 118, 176]], [0.52, [70, 184, 196]]], h) : ramp([[0.52, [196, 186, 128]], [0.55, [72, 138, 74]], [0.64, [56, 104, 62]], [0.74, [128, 108, 84]], [0.85, [236, 240, 246]]], h);
      let gl = sea ? 1 : 0;
      const ice = clamp((lat - 0.8 + (fbm(x * 5, y * 5, z * 5, 3) - 0.5) * 0.3) * 12, 0, 1); c = c.map(v => mix(v, 244, ice)); gl *= 1 - ice;
      const cl = clamp((fbm(x * 2.6 + 9 + fbm(x * 3, y * 3, z * 3, 2), y * 4.4, z * 2.6, 5) - 0.53) * 6.5, 0, 0.92);
      return [mix(c[0], 255, cl), mix(c[1], 255, cl), mix(c[2], 255, cl), gl * (1 - cl)];
    },
    // Mond: Hochland, dunkle Ebenen, Krater
    moon(x, y, z) {
      let v = 116 + 100 * fbm(x * 2.4, y * 2.4, z * 2.4, 5); if (fbm(x * 1.3 + 2, y * 1.3, z * 1.3, 2) < 0.45) v *= 0.74;
      for (const [cx, cy, cz, r] of CRATERS) { const d = Math.hypot(x - cx, y - cy, z - cz) / r; if (d < 1.25) v *= d < 0.85 ? 0.78 + 0.1 * d : d < 1.05 ? 1.2 : 1.06; }
      return [v, v * 0.96, v * 0.9, 0];
    }
  };
  const CRATERS = Array.from({ length: 26 }, (_, i) => { const u = hash(i, 1, 7) * 2 - 1, a = hash(i, 2, 7) * TAU, s = Math.sqrt(1 - u * u); return [Math.cos(a) * s, u, Math.sin(a) * s, 0.07 + 0.2 * Math.pow(hash(i, 3, 7), 2)]; });
  const TEX = {};
  function texture(kind) {
    if (TEX[kind]) return TEX[kind];
    const W = kind === 'moon' ? 128 : 320, H = W / 2, d = new Uint8ClampedArray(W * H * 4);
    for (let j = 0; j < H; j++) { const la = Math.PI * ((j + 0.5) / H - 0.5), y = Math.sin(la), c = Math.cos(la);
      for (let i = 0; i < W; i++) { const lo = i / W * TAU, p = SURF[kind](Math.cos(lo) * c, y, Math.sin(lo) * c), k = (j * W + i) * 4; d[k] = p[0]; d[k + 1] = p[1]; d[k + 2] = p[2]; d[k + 3] = p[3] * 255; } }
    return TEX[kind] = { W, H, d };
  }

  // ---------- Kugel zeichnen (jeder Bildpunkt einzeln, in ein kleines Bild; das Hauptbild wird nur kopiert) ----------
  function Ball(kind, r, tilt, air) {
    const R = Math.max(8, Math.round(r)), S = R * 2 + 2, cv = document.createElement('canvas'); cv.width = cv.height = S;
    const g = cv.getContext('2d'), img = g.createImageData(S, S), P = [], ct = Math.cos(tilt), st = Math.sin(tilt);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const x = (i + 0.5 - S / 2) / R, y = (j + 0.5 - S / 2) / R, rr = x * x + y * y; if (rr > 1.02) continue;
      const z = Math.sqrt(Math.max(0, 1 - rr)), a = x * ct + y * st, b = -x * st + y * ct;
      P.push({ k: (j * S + i) * 4, x, y, z, u: Math.atan2(a, z) / TAU, v: Math.asin(clamp(b, -1, 1)) / Math.PI + 0.5, e: clamp((1 - Math.sqrt(rr)) * R, 0, 1) });
    }
    return { R, S, cv, P, render(turn, L) {
      const T = texture(kind), d = img.data, hx = L[0], hy = L[1], hz = L[2] + 1, hl = Math.hypot(hx, hy, hz);
      for (const p of P) {
        const uf = ((p.u + turn) % 1 + 1) % 1 * T.W, vf = clamp(p.v * T.H - 0.5, 0, T.H - 1.001), i0 = uf | 0, j0 = vf | 0, fu = uf - i0, fv = vf - j0, i1 = (i0 + 1) % T.W;
        const a = (j0 * T.W + i0) * 4, b = (j0 * T.W + i1) * 4, c = a + T.W * 4, e = b + T.W * 4, q = o => mix(mix(T.d[a + o], T.d[b + o], fu), mix(T.d[c + o], T.d[e + o], fu), fv);
        const nl = p.x * L[0] + p.y * L[1] + p.z * L[2], day = clamp(nl * 1.25 + 0.16, 0, 1), li = 0.05 + 1.02 * Math.pow(day, 0.8);
        const rim = Math.pow(1 - p.z, 3) * (0.12 + day), sp = q(3) / 255 * Math.pow(Math.max(0, (p.x * hx + p.y * hy + p.z * hz) / hl), 40) * 170;
        d[p.k] = q(0) * li + sp + rim * air[0]; d[p.k + 1] = q(1) * li + sp + rim * air[1]; d[p.k + 2] = q(2) * li + sp + rim * air[2]; d[p.k + 3] = 255 * p.e;
      }
      g.putImageData(img, 0, 0);
    } };
  }

  let bodies = [], comet = null, nextComet = 0, tick = 0;
  function layout(geo, q = 1) {
    const { w, h } = geo, u = Math.min(w, h), small = w < 700;
    const res = q < 0.75 ? 0.7 : 1;           // Sparmodus: gröber zeichnen
    const mk = (kind, x, y, r, tilt, air, spin, o) => Object.assign({ x: w * x, y: h * y, r: u * r, spin, tilt, ball: Ball(kind, u * r * res, tilt, air), air }, o);
    bodies = [
      mk('gas', small ? 0.1 : 0.045, 0.8, small ? 0.09 : 0.115, -0.42, [255, 170, 190], 0.011, { ring: true }),
      mk('ocean', small ? 0.9 : 0.955, 0.27, small ? 0.055 : 0.062, 0.36, [120, 190, 255], 0.016, {})
    ];
    const o = bodies[1]; o.moon = { ball: Ball('moon', o.r * 0.27 * res, 0.1, [0, 0, 0]), r: o.r * 0.27, a: o.r * 2.1 };
    comet = null; tick = 0;
  }
  // Licht kommt vom Kern der Galaxie, etwas von vorn
  const light = (geo, x, y) => { const dx = geo.cx - x, dy = geo.cy - y, n = Math.hypot(dx, dy) || 1, v = [dx / n * 0.86, dy / n * 0.86, 0.5], l = Math.hypot(...v); return v.map(a => a / l); };
  function ringHalf(ctx, b, front) {
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.tilt); ctx.scale(1, 0.27);
    ctx.beginPath(); ctx.rect(-b.r * 3, front ? 0 : -b.r * 3, b.r * 6, b.r * 3); ctx.clip();
    for (const [r0, r1, c] of [[1.28, 1.44, 'rgba(190,150,190,.34)'], [1.46, 1.78, 'rgba(255,214,190,.72)'], [1.8, 1.86, 'rgba(120,80,130,.25)'], [1.89, 2.12, 'rgba(236,180,190,.5)'], [2.17, 2.21, 'rgba(255,230,215,.35)']]) {
      ctx.strokeStyle = c; const n = Math.max(1, Math.round((r1 - r0) * 14));
      for (let i = 0; i < n; i++) { ctx.globalAlpha = 0.62 + 0.38 * hash(i, Math.round(r0 * 100), 3); ctx.lineWidth = b.r * (r1 - r0) / n + 0.4; ctx.beginPath(); ctx.arc(0, 0, b.r * (r0 + (i + 0.5) * (r1 - r0) / n), 0, TAU); ctx.stroke(); }
    }
    ctx.restore(); ctx.globalAlpha = 1;
  }
  function drawPlanets(ctx, geo, t) {
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    bodies.forEach((b, i) => {
      const L = light(geo, b.x, b.y);
      if (tick < 2 || tick % 6 === i * 3) b.ball.render(t * b.spin, L);          // dreht sich langsam: jedes 6. Bild reicht
      // Schein der Lufthülle auf der Lichtseite
      const gx = b.x + L[0] * b.r * 0.12, gy = b.y + L[1] * b.r * 0.12, g = ctx.createRadialGradient(gx, gy, b.r * 0.9, gx, gy, b.r * 1.22);
      g.addColorStop(0, `rgba(${b.air},.42)`); g.addColorStop(1, `rgba(${b.air},0)`); 
      const m = b.moon, a = t * 0.12 + 1, mx = m && b.x + Math.cos(a) * m.a, my = m && b.y + Math.sin(a) * m.a * 0.3, back = m && Math.sin(a) < 0;
      const moon = () => { if (tick < 2 || tick % 6 === 1) m.ball.render(a / TAU, L); ctx.drawImage(m.ball.cv, mx - m.r, my - m.r, m.r * 2, m.r * 2); };
      if (m && back) moon();
      if (b.ring) ringHalf(ctx, b, false);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(gx, gy, b.r * 1.22, 0, TAU); ctx.fill();
      ctx.drawImage(b.ball.cv, b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
      if (b.ring) {
        // Schatten der Ringe auf dem Planeten
        ctx.save(); ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.985, 0, TAU); ctx.clip(); ctx.translate(b.x, b.y - L[1] * b.r * 0.16); ctx.rotate(b.tilt); ctx.scale(1, 0.27); ctx.strokeStyle = 'rgba(20,6,34,.34)'; ctx.lineWidth = b.r * 0.42; ctx.beginPath(); ctx.arc(0, 0, b.r * 1.62, 0, Math.PI); ctx.stroke(); ctx.restore();
        ringHalf(ctx, b, true);
      }
      if (m && !back) moon();
    });
    tick++;
  }

  // ---------- Kometen ----------
  function newComet(geo, t) {
    const { w, h } = geo, left = Math.random() < 0.5, len = rnd(0.24, 0.36) * Math.max(w, h * 1.3), d = rnd(13, 20);
    const x0 = left ? -40 : w + 40, y0 = h * rnd(0.04, 0.4), x1 = left ? w + 40 : -40, y1 = y0 + h * rnd(0.12, 0.5);
    const v = Math.hypot(x1 - x0, y1 - y0) / d;
    return { t, x: x0, y: y0, vx: (x1 - x0) / d, vy: (y1 - y0) / d, v, len, s: rnd(0.8, 1.25), dust: Array.from({ length: 90 }, () => ({ k: Math.random(), o: rnd(-1, 1), f: rnd(0, TAU), s: rnd(0.5, 1.5) })) };
  }
  function drawComet(ctx, geo, t) {
    if (!comet) { if (!nextComet) nextComet = t + rnd(3, 8); if (t < nextComet) return; comet = newComet(geo, t); }
    const c = comet, dt = t - c.t, x = c.x + c.vx * dt, y = c.y + c.vy * dt, { w, h } = geo, M = c.len * 1.25 + 60;
    // erst weg, wenn Kern UND Schweif ganz aus dem Bild sind
    if (dt < 0 || dt > 90 || (dt > 1 && (x < -M || x > w + M || y > h + M || y < -M))) { comet = null; nextComet = t + rnd(9, 20); return; }
    const bx = -c.vx / c.v, by = -c.vy / c.v, ax = x - geo.cx, ay = y - geo.cy, an = Math.hypot(ax, ay) || 1;
    // Gasschweif: weg vom Licht, aber nie ganz quer zur Flugrichtung; Staubschweif: bleibt eher auf der Bahn zurück, gebogen
    let ix = bx + ax / an * 0.55, iy = by + ay / an * 0.55; const n = Math.hypot(ix, iy) || 1; ix /= n; iy /= n;
    const px = -iy, py = ix, bend = (bx * px + by * py) * 0.55 + 0.1, S = c.s, L = c.len;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const at = (k, side) => { const wd = (3 + 34 * Math.pow(k, 0.8)) * S * side; return [x + ix * L * 0.82 * k + px * (L * bend * k * k + wd), y + iy * L * 0.82 * k + py * (L * bend * k * k + wd)]; };
    for (const [f, al] of [[1, 0.13], [0.62, 0.17], [0.3, 0.2]]) {        // Staub: weich, warm, breit
      const e = at(1, 0), g = ctx.createLinearGradient(x, y, e[0], e[1]); g.addColorStop(0, `rgba(255,236,206,${al * 2})`); g.addColorStop(0.25, `rgba(255,206,170,${al})`); g.addColorStop(1, 'rgba(255,170,190,0)');
      ctx.fillStyle = g; ctx.beginPath(); for (let i = 0; i <= 14; i++) ctx.lineTo(...at(i / 14, f)); for (let i = 14; i >= 0; i--) ctx.lineTo(...at(i / 14, -f)); ctx.fill();
    }
    for (const [o, wd, al] of [[0, 5, 0.34], [-0.035, 2.2, 0.3], [0.03, 1.8, 0.26], [0.075, 1.2, 0.18], [-0.08, 1.2, 0.16]]) {   // Gas: gerade blaue Strahlen, flackern leicht
      const fl = 1 + 0.05 * Math.sin(t * 3 + o * 90), ex = x + (ix + px * o) * L * fl, ey = y + (iy + py * o) * L * fl, g = ctx.createLinearGradient(x, y, ex, ey);
      g.addColorStop(0, `rgba(190,232,255,${al * 1.6})`); g.addColorStop(0.35, `rgba(110,180,255,${al})`); g.addColorStop(1, 'rgba(90,120,255,0)');
      ctx.strokeStyle = g; ctx.lineWidth = wd * S; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.stroke();
    }
    for (const p of c.dust) {                                               // glitzernde Staubkörner treiben nach hinten
      const k = (p.k + t * 0.05) % 1, q = at(k, p.o); ctx.globalAlpha = (1 - k) * (0.35 + 0.35 * Math.sin(t * 4 + p.f)); ctx.fillStyle = '#ffe9d0'; ctx.fillRect(q[0], q[1], p.s, p.s);
    }
    ctx.globalAlpha = 1;
    const co = ctx.createRadialGradient(x, y, 0, x, y, 30 * S); co.addColorStop(0, 'rgba(255,255,255,1)'); co.addColorStop(0.1, 'rgba(235,250,255,.95)'); co.addColorStop(0.28, 'rgba(150,226,240,.4)'); co.addColorStop(1, 'rgba(90,170,255,0)');
    ctx.fillStyle = co; ctx.beginPath(); ctx.arc(x, y, 30 * S, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function draw(ctx, geo, t, moving) {
    if (typeof Store === 'undefined' || Store.get('bgx_galBodies', 'on') !== 'off') drawPlanets(ctx, geo, t);
    if (moving) drawComet(ctx, geo, t);
  }
  return { layout, draw, launch() { comet = null; nextComet = 0.001; }, get comet() { return comet; }, reset() { comet = null; nextComet = 0; } };
})();
