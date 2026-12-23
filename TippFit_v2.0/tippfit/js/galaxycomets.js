// =====================================================================
// v2.8: Kometen für das Design „Galaxie“ (gezeichnet von js/galaxyfx.js)
// Heller Kern mit Hülle und zwei Schweife wie in echt – ein gerader blauer aus Gas (zeigt vom Licht weg) und
// ein breiter, gebogener aus Staub. Ein Komet verschwindet erst, wenn auch der Schweif ganz draußen ist.
// =====================================================================

const GalaxyComets = (() => {
  const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
  let comet = null, nextComet = 0;
  const SOFT = {};
  function soft(rgb) {   // weicher runder Fleck
    if (SOFT[rgb]) return SOFT[rgb];
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (let i = 0; i <= 8; i++) r.addColorStop(i / 8, `rgba(${rgb},${(Math.exp(-4.5 * (i / 8) ** 2) * (1 - i / 8)).toFixed(3)})`);
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    return SOFT[rgb] = c;
  }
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
    // Staub und Gas-Schimmer aus vielen weichen Flecken: keine Kanten, läuft nach hinten sanft aus
    const N = 46;
    for (let i = N; i >= 1; i--) {
      const k = i / N, q = at(k, 0), R = (5 + 40 * Math.pow(k, 0.8)) * S, a = Math.pow(1 - k, 1.4);
      ctx.globalAlpha = 0.42 * a + 0.02 * (1 - k); ctx.drawImage(soft(k < 0.3 ? '255,226,190' : k < 0.65 ? '255,190,160' : '235,150,190'), q[0] - R, q[1] - R, R * 2, R * 2);
      const r2 = (5 + 15 * k) * S; ctx.globalAlpha = 0.24 * a; ctx.drawImage(soft('110,175,255'), x + ix * L * k - r2, y + iy * L * k - r2, r2 * 2, r2 * 2);
    }
    ctx.globalAlpha = 1;
    for (const [o, wd, al] of [[0, 3, 0.3], [-0.035, 1.6, 0.24], [0.03, 1.4, 0.2], [0.075, 1, 0.13], [-0.08, 1, 0.12]]) {   // Gas: gerade blaue Strahlen, flackern leicht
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
  return { draw: drawComet, launch() { comet = null; nextComet = 0.001; }, get comet() { return comet; }, reset() { comet = null; nextComet = 0; } };
})();
