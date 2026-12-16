// =====================================================================
// v21: SPIEL-HINTERGRÜNDE passend zu den neuen Designs
// Ein gemeinsamer Maler für Ballon-Spiel, Blitz-Reaktion und Takt-Tasten.
// Die Spiele fragen SkinArt.has(id) und lassen dann SkinArt.draw malen.
// Ruhige Bilder mit wenig Bewegung – die Buchstaben bleiben gut lesbar.
// =====================================================================
const SkinArt = (() => {
  const TAU = Math.PI * 2;
  const cache = new Map();
  function layer(key, W, H, paint) {
    const k = key + W + 'x' + H;
    if (cache.has(k)) return cache.get(k);
    const c = document.createElement('canvas'); c.width = Math.max(1, W); c.height = Math.max(1, H);
    paint(c.getContext('2d'), W, H);
    if (cache.size > 30) cache.clear();
    cache.set(k, c); return c;
  }
  function grad(g, H, cols, W) { const gr = g.createLinearGradient(0, 0, 0, H); cols.forEach((c, i) => gr.addColorStop(i / (cols.length - 1), c)); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
  function rnd(seed) { let s = seed; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }
  function hills(g, W, base, amp, col, seed) {
    g.fillStyle = col; g.beginPath(); g.moveTo(0, base);
    for (let x = 0; x <= W + 10; x += 10) g.lineTo(x, base - amp * (0.5 + 0.5 * Math.sin(x * 0.006 + seed) * Math.cos(x * 0.013 + seed * 2)));
    g.lineTo(W, 99999); g.lineTo(0, 99999); g.fill();
  }

  const ART = {
    // 🦖 Urzeit
    dino: { dark: false, draw(ctx, W, H, t) {
      ctx.drawImage(layer('dino', W, H, (g) => {
        grad(g, H, ['#ffcf8a', '#ffe7b8', '#e8f4d0'], W);
        g.fillStyle = '#c8a888'; g.beginPath(); g.moveTo(W * 0.6, H * 0.7); g.lineTo(W * 0.7, H * 0.4); g.lineTo(W * 0.74, H * 0.4); g.lineTo(W * 0.86, H * 0.7); g.fill();
        hills(g, W, H * 0.74, H * 0.1, '#a6c488', 1); hills(g, W, H * 0.86, H * 0.06, '#7ea85a', 3);
        // Langhals-Silhouette
        g.fillStyle = 'rgba(60,100,60,.55)'; g.beginPath(); g.ellipse(W * 0.2, H * 0.8, 60, 28, 0, 0, TAU); g.fill();
        g.lineWidth = 16; g.lineCap = 'round'; g.strokeStyle = 'rgba(60,100,60,.55)'; g.beginPath(); g.moveTo(W * 0.2 + 40, H * 0.78); g.quadraticCurveTo(W * 0.2 + 80, H * 0.7, W * 0.2 + 70, H * 0.58); g.stroke();
        g.beginPath(); g.moveTo(W * 0.2 - 50, H * 0.8); g.quadraticCurveTo(W * 0.2 - 100, H * 0.82, W * 0.2 - 130, H * 0.86); g.stroke();
        const r = rnd(4); g.strokeStyle = '#3f7a34'; g.lineWidth = 2;
        for (let i = 0; i < 14; i++) { const x = r() * W, y = H - r() * 20; for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + k * 6, y - 20, x + k * 12, y - 34 + Math.abs(k) * 6); g.stroke(); } }
      }), 0, 0);
      ctx.globalAlpha = 0.3; ctx.fillStyle = '#8a7a6a';
      for (let i = 0; i < 4; i++) { const k = ((t * 0.05 + i / 4) % 1); ctx.beginPath(); ctx.arc(W * 0.72 + k * 40, H * 0.4 - k * 120, 10 + k * 30, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
      const px = ((t * 30) % (W + 200)) - 100; ctx.fillStyle = '#6a4a5a'; ctx.beginPath(); ctx.moveTo(px, H * 0.2); ctx.lineTo(px - 24, H * 0.2 - 10 * Math.sin(t * 5)); ctx.lineTo(px - 6, H * 0.2 + 2); ctx.lineTo(px + 24, H * 0.2 - 10 * Math.sin(t * 5)); ctx.fill();
    } },
    // 🔱 versunkene Stadt
    atlantis: { dark: true, draw(ctx, W, H, t) {
      ctx.drawImage(layer('atl', W, H, (g) => {
        grad(g, H, ['#0a5a8a', '#073a62', '#03203a'], W);
        g.fillStyle = 'rgba(10,60,100,.7)';
        for (let i = 0; i < 7; i++) { const x = W * (i / 7) + 20, h = 50 + (i * 37 % 70); g.fillRect(x, H * 0.82 - h, 30, h + 40); }
        const st = '#4f7f96', base = H * 0.9, s = Math.min(1, W / 700);
        for (let i = 0; i < 5; i++) { const x = W * 0.3 + i * W * 0.1, h = (i === 3 ? 70 : 140) * s; g.fillStyle = st; g.fillRect(x - 10 * s, base - h, 20 * s, h); g.fillRect(x - 14 * s, base - h - 8 * s, 28 * s, 8 * s); }
        g.fillStyle = st; g.beginPath(); g.moveTo(W * 0.27, base - 148 * s); g.lineTo(W * 0.5, base - 200 * s); g.lineTo(W * 0.73, base - 148 * s); g.fill();
        g.fillStyle = '#b8a27a'; g.fillRect(0, base, W, H);
      }), 0, 0);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) { const x = W * (0.15 + i * 0.25) + Math.sin(t * 0.3 + i) * 20; ctx.fillStyle = 'rgba(160,230,255,.06)'; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 40, 0); ctx.lineTo(x + 120, H); ctx.lineTo(x + 50, H); ctx.fill(); }
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = 'rgba(200,240,255,.45)'; ctx.lineWidth = 1;
      for (let i = 0; i < 14; i++) { const x = (i * 97) % W, y = H - ((t * 30 + i * 61) % H); ctx.beginPath(); ctx.arc(x + Math.sin(y * 0.05) * 3, y, 2 + (i % 3), 0, TAU); ctx.stroke(); }
    } },
    // 🌆 Stadt bei Nacht
    stadt: { dark: true, draw(ctx, W, H, t) {
      ctx.drawImage(layer('stadt', W, H, (g) => {
        grad(g, H, ['#060818', '#121a3a', '#2a2050'], W);
        const r = rnd(7); g.fillStyle = '#fff'; for (let i = 0; i < 80; i++) g.fillRect(r() * W, r() * H * 0.4, 1.4, 1.4);
        g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(W * 0.82, H * 0.14, 20, 0, TAU); g.fill();
        let x = 0; const base = H * 0.86;
        while (x < W) { const bw = 30 + r() * 50, bh = H * (0.12 + r() * 0.3); g.fillStyle = r() < 0.5 ? '#1a1f3a' : '#12162c'; g.fillRect(x, base - bh, bw, bh);
          for (let wx = x + 5; wx < x + bw - 6; wx += 10) for (let wy = base - bh + 6; wy < base - 6; wy += 13) if (r() < 0.4) { g.fillStyle = r() < 0.8 ? '#ffd88a' : '#9fd8ff'; g.fillRect(wx, wy, 5, 7); }
          x += bw + 3; }
        g.fillStyle = '#070a1a'; g.fillRect(0, base, W, H);
      }), 0, 0);
      const tx = ((t * 120) % (W + 300)) - 300, by = H * 0.86;
      for (let i = 0; i < 4; i++) { ctx.fillStyle = '#c8d0e0'; ctx.fillRect(tx + i * 52, by - 16, 48, 14); ctx.fillStyle = '#ffe9a8'; for (let k = 0; k < 4; k++) ctx.fillRect(tx + i * 52 + 5 + k * 11, by - 13, 6, 5); }
    } },
    // 🏰 Ritterwiese
    ritter: { dark: false, draw(ctx, W, H, t) {
      ctx.drawImage(layer('ritter', W, H, (g) => {
        grad(g, H, ['#7ec8ff', '#bfe6ff', '#e8f7ff'], W);
        hills(g, W, H * 0.78, H * 0.1, '#9fd88a', 2); hills(g, W, H * 0.9, H * 0.05, '#7cc46a', 5);
        const castle = (cx, col) => { const b = H * 0.86, s = Math.min(1, H / 600); g.fillStyle = '#a8a29a'; g.fillRect(cx - 60 * s, b - 80 * s, 120 * s, 80 * s); g.fillRect(cx - 75 * s, b - 130 * s, 36 * s, 130 * s); g.fillRect(cx + 40 * s, b - 140 * s, 36 * s, 140 * s);
          g.fillStyle = col; [[cx - 57 * s, b - 130 * s], [cx + 58 * s, b - 140 * s]].forEach(([x, y]) => { g.beginPath(); g.moveTo(x - 22 * s, y); g.lineTo(x, y - 40 * s); g.lineTo(x + 22 * s, y); g.fill(); });
          g.fillStyle = '#3a2a1a'; g.beginPath(); g.arc(cx, b - 30 * s, 18 * s, Math.PI, 0); g.fillRect(cx - 18 * s, b - 30 * s, 36 * s, 30 * s); g.fill(); };
        castle(W * 0.1, '#3a6ff7'); castle(W * 0.9, '#e5484d');
      }), 0, 0);
      for (const [x, c] of [[W * 0.1, '#3a6ff7'], [W * 0.9, '#e5484d']]) { const y = H * 0.86 - Math.min(1, H / 600) * 190; ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 30); ctx.stroke(); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x, y); for (let i = 0; i <= 5; i++) ctx.lineTo(x + i * 6, y + Math.sin(t * 5 + i) * 2); for (let i = 5; i >= 0; i--) ctx.lineTo(x + i * 6, y + 14 + Math.sin(t * 5 + i) * 2); ctx.fill(); }
    } },
    // 👾 Pixel-All
    pixel: { dark: true, draw(ctx, W, H, t) {
      ctx.fillStyle = '#0a0a1e'; ctx.fillRect(0, 0, W, H);
      const r = rnd(3);
      for (let i = 0; i < 120; i++) { const sp = 0.3 + (i % 3) * 0.35, x = ((r() * W - t * 30 * sp) % W + W) % W, y = r() * H, z = sp > 0.9 ? 3 : 2; ctx.fillStyle = i % 5 ? '#ffffff' : '#9fd8ff'; ctx.fillRect(Math.round(x / z) * z, Math.round(y / z) * z, z, z); }
      ctx.drawImage(layer('pxpl', W, H, (g) => {
        for (const [kx, ky, R, c1, c2] of [[0.15, 0.25, 34, '#ff7a3a', '#ffb07a'], [0.85, 0.7, 50, '#7a5cff', '#b0a0ff']]) {
          const cx = kx * W, cy = ky * H; for (let y = -R; y <= R; y += 4) for (let x = -R; x <= R; x += 4) if (Math.hypot(x, y) <= R) { g.fillStyle = (x + y) < -R * 0.3 ? c2 : c1; g.fillRect(cx + x, cy + y, 4, 4); }
        }
      }), 0, 0);
    } },
    // 🐝 Wabe
    wabe: { dark: false, draw(ctx, W, H, t) {
      ctx.drawImage(layer('wabe', W, H, (g) => {
        g.fillStyle = '#ffe9a8'; g.fillRect(0, 0, W, H);
        const R = 22, hw = Math.sqrt(3) * R, r = rnd(9);
        for (let row = 0, y = 0; y < H + R; row++, y = row * R * 1.5) for (let x = (row % 2 ? hw / 2 : 0); x < W + hw; x += hw) {
          g.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; g.lineTo(x + Math.cos(a) * (R - 2), y + Math.sin(a) * (R - 2)); } g.closePath();
          g.fillStyle = r() < 0.18 ? '#ffc83a' : 'rgba(255,248,220,.8)'; g.fill(); g.strokeStyle = 'rgba(200,140,20,.45)'; g.lineWidth = 2; g.stroke();
        }
      }), 0, 0);
      const bx = W / 2 + Math.cos(t * 0.6) * W * 0.4, by = H * 0.3 + Math.sin(t * 1.1) * H * 0.15;
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.ellipse(bx - 2, by - 9, 7, 4 + Math.sin(t * 40) * 2, -0.5, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffcc1a'; ctx.beginPath(); ctx.ellipse(bx, by, 10, 7, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#2a1a0a'; ctx.fillRect(bx - 4, by - 6, 3, 12); ctx.fillRect(bx + 2, by - 7, 3, 14);
    } },
    // 🕳️ Schwarzes Loch (vereinfacht, ohne WebGL)
    loch: { dark: true, draw(ctx, W, H, t) {
      ctx.drawImage(layer('loch', W, H, (g) => {
        g.fillStyle = '#020205'; g.fillRect(0, 0, W, H);
        const r = rnd(5); for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.6})`; g.fillRect(r() * W, r() * H, 1.3, 1.3); }
      }), 0, 0);
      const cx = W / 2, cy = H * 0.42, R = Math.min(W, H) * 0.09;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.translate(cx, cy); ctx.scale(1, 0.2); ctx.rotate(t * 0.05);
      const g1 = ctx.createRadialGradient(0, 0, R * 1.2, 0, 0, R * 5); g1.addColorStop(0, 'rgba(255,235,200,.9)'); g1.addColorStop(0.35, 'rgba(255,140,50,.55)'); g1.addColorStop(1, 'rgba(120,20,0,0)');
      ctx.fillStyle = g1; ctx.beginPath(); ctx.arc(0, 0, R * 5, 0, TAU); ctx.fill(); ctx.restore();
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(cx, cy); ctx.scale(1, 0.9);
      const g2 = ctx.createRadialGradient(0, -R * 0.2, R * 0.95, 0, -R * 0.2, R * 1.8); g2.addColorStop(0, 'rgba(255,220,170,.85)'); g2.addColorStop(1, 'rgba(255,120,40,0)');
      ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(0, -R * 0.2, R * 1.8, Math.PI, TAU); ctx.fill(); ctx.restore();
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill();
    } }
  };
  return {
    has: id => !!ART[id],
    dark: id => !!(ART[id] && ART[id].dark),
    draw(ctx, W, H, id, t) { ctx.save(); try { ART[id].draw(ctx, W, H, t || 0); } finally { ctx.restore(); } },
    ids: () => Object.keys(ART)
  };
})();
