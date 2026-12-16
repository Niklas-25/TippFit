// =====================================================================
// v24: GEISTERSCHLOSS – Eingangshalle wie im Gruselfilm (kindgerecht):
// roter Teppich die Treppe hinauf, Ahnen-Porträts, deren Augen dir folgen,
// Ritterrüstungen, Kronleuchter, Blitze hinter gotischen Fenstern, Nebel.
// Am Boden liegen alte Bücher (GHOST_BOOKS) – anklicken = lesen. Darin gibt es
// Flecken: manche lassen sich wegwischen, manche nicht. Wegwerfen = sichtbarer Wurf.
// =====================================================================
(() => {
  if (typeof BG === 'undefined') return;
  const { TAU, rnd, lerp, clamp, seeded, glow, pick } = BG.U;
  const BOOKS = typeof GHOST_BOOKS !== 'undefined' ? GHOST_BOOKS : [];
  const PORTRAITS = [
    { bg: '#2a1a2a', skin: '#e6dccb', hair: '#3a2a1a', kind: 'lady', name: 'Gräfin Amalia' },
    { bg: '#1a2a2a', skin: '#e2cbb0', hair: '#6a6a6a', kind: 'lord', name: 'Ritter Konrad' },
    { bg: '#2a1a14', skin: '#1a1a1a', hair: '#1a1a1a', kind: 'cat', name: 'Kater Mitternacht' },
    { bg: '#1a1a2a', skin: '#efe2d0', hair: '#c9a24a', kind: 'child', name: 'Junker Friedrich' }
  ];

  function hall(w, h) {
    const L = { bx0: w * 0.25, bx1: w * 0.75, by0: h * 0.08, by1: h * 0.58, vx: w * 0.5, vy: h * 0.16 };
    L.landY = L.by1 - h * 0.2; L.stW0 = w * 0.2; L.stW1 = w * 0.15;
    const pw = Math.min(w * 0.07, 120), ph = pw * 1.32;
    const py = L.by0 + (L.landY - L.by0) * 0.18;
    L.ports = [L.bx0 + w * 0.02, L.bx0 + w * 0.02 + pw * 1.35, L.bx1 - w * 0.02 - pw * 2.35, L.bx1 - w * 0.02 - pw].map((x, i) => ({ x, y: py + (i % 3 ? 0 : ph * 0.1), w: pw, h: ph, f: PORTRAITS[i] }));
    L.u = Math.min(w, h * 1.5) / 1000;
    return L;
  }
  // Ein Punkt auf dem Boden: depth 0 = Rückwand, 1 = vorn
  const floorY = (L, h, d) => lerp(L.by1, h, d);
  const floorX = (L, w, x01, d) => { const half = lerp(L.bx1 - L.bx0, w * 1.0, d) / 2; return L.vx + (x01 - 0.5) * 2 * half; };

  function portrait(g, P) {
    const { x, y, w: W, h: H, f } = P;
    g.fillStyle = '#3a2410'; g.fillRect(x - 10, y - 10, W + 20, H + 20);
    const fr = g.createLinearGradient(x - 10, y - 10, x + W + 10, y + H + 10); fr.addColorStop(0, '#d8a84a'); fr.addColorStop(0.5, '#8a5a1a'); fr.addColorStop(1, '#c8983a');
    g.strokeStyle = fr; g.lineWidth = 6; g.strokeRect(x - 6, y - 6, W + 12, H + 12);
    const bg = g.createRadialGradient(x + W / 2, y + H * 0.4, 2, x + W / 2, y + H / 2, H * 0.7); bg.addColorStop(0, f.bg.replace('#', '#') ); bg.addColorStop(1, '#050305');
    g.fillStyle = bg; g.fillRect(x, y, W, H);
    const cx = x + W / 2, cy = y + H * 0.45;
    // Schultern / Kleidung
    g.fillStyle = f.kind === 'cat' ? '#111' : f.kind === 'lady' ? '#4a1a3a' : f.kind === 'child' ? '#1a3a5a' : '#2a2a32';
    g.beginPath(); g.ellipse(cx, y + H, W * 0.48, H * 0.32, 0, Math.PI, TAU); g.fill();
    if (f.kind === 'lady') { g.fillStyle = '#f2e8d8'; g.beginPath(); g.moveTo(cx - W * 0.18, y + H * 0.72); g.lineTo(cx, y + H * 0.84); g.lineTo(cx + W * 0.18, y + H * 0.72); g.fill(); g.fillStyle = '#c8e0ff'; g.beginPath(); g.arc(cx, y + H * 0.8, 2.5, 0, TAU); g.fill(); }
    if (f.kind === 'lord') { g.fillStyle = '#8a1a1a'; g.fillRect(cx - W * 0.4, y + H * 0.78, W * 0.8, 4); g.fillStyle = '#d8b04a'; g.beginPath(); g.arc(cx, y + H * 0.86, 4, 0, TAU); g.fill(); }
    // Haare hinten
    if (f.kind === 'lady') { g.fillStyle = f.hair; g.beginPath(); g.ellipse(cx, cy - H * 0.12, W * 0.3, H * 0.3, 0, 0, TAU); g.fill(); }
    // Kopf
    g.fillStyle = f.skin; g.beginPath(); g.ellipse(cx, cy, W * 0.22, H * 0.2, 0, 0, TAU); g.fill();
    if (f.kind === 'cat') {
      g.beginPath(); g.moveTo(cx - W * 0.22, cy - H * 0.05); g.lineTo(cx - W * 0.18, cy - H * 0.3); g.lineTo(cx - W * 0.04, cy - H * 0.16); g.fill();
      g.beginPath(); g.moveTo(cx + W * 0.22, cy - H * 0.05); g.lineTo(cx + W * 0.18, cy - H * 0.3); g.lineTo(cx + W * 0.04, cy - H * 0.16); g.fill();
      g.strokeStyle = 'rgba(220,220,220,.5)'; g.lineWidth = 1; for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(cx + s * W * 0.06, cy + H * 0.06); g.lineTo(cx + s * W * 0.3, cy + H * (0.02 + k * 0.04)); g.stroke(); }
    }
    if (f.kind === 'lady') { g.fillStyle = f.hair; g.beginPath(); g.ellipse(cx, cy - H * 0.2, W * 0.24, H * 0.12, 0, Math.PI, TAU); g.fill(); g.beginPath(); g.ellipse(cx, cy - H * 0.3, W * 0.14, H * 0.1, 0, 0, TAU); g.fill(); }
    if (f.kind === 'lord') { g.fillStyle = f.hair; g.beginPath(); g.ellipse(cx, cy - H * 0.14, W * 0.23, H * 0.09, 0, Math.PI, TAU); g.fill(); g.fillStyle = '#5a5a5a'; g.beginPath(); g.moveTo(cx, cy + H * 0.08); g.quadraticCurveTo(cx - W * 0.18, cy + H * 0.06, cx - W * 0.2, cy + H * 0.12); g.quadraticCurveTo(cx - W * 0.08, cy + H * 0.1, cx, cy + H * 0.1); g.quadraticCurveTo(cx + W * 0.08, cy + H * 0.1, cx + W * 0.2, cy + H * 0.12); g.quadraticCurveTo(cx + W * 0.18, cy + H * 0.06, cx, cy + H * 0.08); g.fill(); }
    if (f.kind === 'child') { g.fillStyle = f.hair; g.beginPath(); g.ellipse(cx, cy - H * 0.13, W * 0.24, H * 0.11, 0, Math.PI, TAU); g.fill(); g.fillStyle = '#e8e0d0'; g.beginPath(); g.moveTo(cx - W * 0.16, y + H * 0.7); g.lineTo(cx, y + H * 0.76); g.lineTo(cx + W * 0.16, y + H * 0.7); g.lineTo(cx, y + H * 0.82); g.fill(); }
    // Augenhöhlen (Pupillen kommen live dazu)
    const ex = [cx - W * 0.085, cx + W * 0.085], ey = cy - H * 0.02, er = W * 0.05;
    g.fillStyle = f.kind === 'cat' ? '#2a2a10' : '#f4efe4'; for (const x0 of ex) { g.beginPath(); g.ellipse(x0, ey, er, er * 0.75, 0, 0, TAU); g.fill(); }
    if (f.kind !== 'cat') { g.strokeStyle = 'rgba(60,30,20,.6)'; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy + H * 0.1, W * 0.06, 0.25, Math.PI - 0.25); g.stroke(); }
    // Firnis-Glanz und Craquelé
    g.fillStyle = 'rgba(255,240,200,.05)'; g.fillRect(x, y, W, H * 0.35);
    g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 0.6; const r = seeded(Math.round(x)); for (let k = 0; k < 10; k++) { let px = x + r() * W, py = y + r() * H; g.beginPath(); g.moveTo(px, py); for (let j = 0; j < 3; j++) { px += (r() - 0.5) * 14; py += (r() - 0.5) * 14; g.lineTo(px, py); } g.stroke(); }
    // Namensschild
    g.fillStyle = '#c8983a'; g.fillRect(cx - W * 0.32, y + H + 12, W * 0.64, 10); g.fillStyle = '#3a2410'; g.font = `600 ${Math.max(6, Math.round(W * 0.075))}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(f.name, cx, y + H + 17.5);
    P.eyes = { ex, ey, er, cat: f.kind === 'cat' };
  }
  function armor(g, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s);
    const m = g.createLinearGradient(-20, 0, 20, 0); m.addColorStop(0, '#4a4e58'); m.addColorStop(0.45, '#b8bec8'); m.addColorStop(1, '#3a3e48');
    g.fillStyle = '#1a1410'; g.fillRect(-26, -4, 52, 8);
    g.fillStyle = m;
    g.fillRect(-12, -70, 9, 66); g.fillRect(3, -70, 9, 66);                    // Beine
    g.beginPath(); g.moveTo(-20, -130); g.lineTo(20, -130); g.lineTo(16, -70); g.lineTo(-16, -70); g.closePath(); g.fill();   // Brust
    g.beginPath(); g.ellipse(0, -146, 14, 17, 0, 0, TAU); g.fill();           // Helm
    g.fillStyle = '#0a0a0e'; g.fillRect(-9, -148, 18, 3); g.fillRect(-9, -142, 18, 2);
    g.fillStyle = '#8a1a1a'; g.beginPath(); g.ellipse(0, -168, 4, 9, 0.2, 0, TAU); g.fill();   // Federbusch
    g.fillStyle = m; g.fillRect(-28, -128, 8, 50); g.fillRect(20, -128, 8, 50);  // Arme
    g.strokeStyle = '#9aa0aa'; g.lineWidth = 3; g.beginPath(); g.moveTo(26, -80); g.lineTo(26, -190); g.stroke();   // Hellebarde
    g.fillStyle = '#c8ccd4'; g.beginPath(); g.moveTo(26, -190); g.lineTo(40, -176); g.lineTo(26, -170); g.fill();
    g.restore();
  }
  function paintHall(g, w, h, L) {
    // Wände, Decke, Boden
    let gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#120a10'); gr.addColorStop(1, '#2a1a1c');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    gr = g.createLinearGradient(L.bx0, 0, L.bx1, 0); gr.addColorStop(0, '#2a1c20'); gr.addColorStop(0.5, '#3a262a'); gr.addColorStop(1, '#2a1c20');
    g.fillStyle = gr; g.fillRect(L.bx0, L.by0, L.bx1 - L.bx0, L.by1 - L.by0);
    // Tapete mit Muster
    g.fillStyle = 'rgba(120,60,60,.12)';
    for (let y = L.by0 + 10; y < L.by1; y += 26) for (let x = L.bx0 + 10 + ((y / 26) % 2) * 13; x < L.bx1; x += 26) { g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x + 5, y); g.lineTo(x, y + 6); g.lineTo(x - 5, y); g.fill(); }
    for (const side of [-1, 1]) {
      const ex = side < 0 ? 0 : w, bx = side < 0 ? L.bx0 : L.bx1;
      gr = g.createLinearGradient(ex, 0, bx, 0); gr.addColorStop(0, '#1a1014'); gr.addColorStop(1, '#2e1e22');
      g.fillStyle = gr; g.beginPath(); g.moveTo(ex, 0); g.lineTo(bx, L.by0); g.lineTo(bx, L.by1); g.lineTo(ex, h); g.closePath(); g.fill();
      // Holzvertäfelung unten
      g.fillStyle = '#24140c'; g.beginPath(); g.moveTo(ex, h * 0.72); g.lineTo(bx, L.by1 - (L.by1 - L.by0) * 0.18); g.lineTo(bx, L.by1); g.lineTo(ex, h); g.closePath(); g.fill();
    }
    g.fillStyle = '#0c0608'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(L.bx1, L.by0); g.lineTo(L.bx0, L.by0); g.closePath(); g.fill();
    // Deckenbalken
    g.strokeStyle = '#1e120c'; g.lineWidth = 6; for (let k = 0; k <= 6; k++) { const x = lerp(0, w, k / 6); g.beginPath(); g.moveTo(x, 0); g.lineTo(lerp(L.bx0, L.bx1, k / 6), L.by0); g.stroke(); }
    // Schachbrett-Boden in Perspektive
    const rows = 14, cols = 10;
    for (let r = 0; r < rows; r++) {
      const d0 = Math.pow(r / rows, 1.6), d1 = Math.pow((r + 1) / rows, 1.6), y0 = floorY(L, h, d0), y1 = floorY(L, h, d1);
      for (let c = 0; c < cols; c++) {
        g.fillStyle = (r + c) % 2 ? '#2a2224' : '#4a3e3c';
        g.beginPath(); g.moveTo(floorX(L, w, c / cols, d0), y0); g.lineTo(floorX(L, w, (c + 1) / cols, d0), y0); g.lineTo(floorX(L, w, (c + 1) / cols, d1), y1); g.lineTo(floorX(L, w, c / cols, d1), y1); g.closePath(); g.fill();
      }
    }
    // Treppe zur Galerie
    const steps = 11, sx = L.vx;
    for (let k = 0; k < steps; k++) {
      const yA = lerp(L.by1, L.landY, k / steps), yB = lerp(L.by1, L.landY, (k + 1) / steps), wd = lerp(L.stW0, L.stW1, k / steps);
      g.fillStyle = '#3a2c28'; g.fillRect(sx - wd / 2, yB, wd, (yA - yB) * 0.55);
      g.fillStyle = '#56443e'; g.fillRect(sx - wd / 2, yB + (yA - yB) * 0.55, wd, (yA - yB) * 0.45);
      g.fillStyle = '#8a1620'; g.fillRect(sx - wd * 0.3, yB, wd * 0.6, yA - yB);
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(sx - wd * 0.3, yB + (yA - yB) * 0.5, wd * 0.6, 2);
      g.fillStyle = '#d4a840'; g.fillRect(sx - wd * 0.3, yB + (yA - yB) * 0.45, wd * 0.6, 1.5);
    }
    // Geländer
    for (const s of [-1, 1]) { g.strokeStyle = '#2a1810'; g.lineWidth = 5; g.beginPath(); g.moveTo(sx + s * L.stW0 / 2, L.by1 - 30); g.lineTo(sx + s * L.stW1 / 2, L.landY - 38); g.stroke();
      g.lineWidth = 2; for (let k = 0; k <= 10; k++) { const x = lerp(sx + s * L.stW0 / 2, sx + s * L.stW1 / 2, k / 10), y = lerp(L.by1, L.landY, k / 10); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 30); g.stroke(); } }
    // Galerie + großes Tor oben
    g.fillStyle = '#24160e'; g.fillRect(L.bx0, L.landY - 8, L.bx1 - L.bx0, 10);
    // Balustrade der Galerie – mit Öffnung, wo die Treppe ankommt (man kann hinaufgehen)
    const gap0 = sx - L.stW1 / 2, gap1 = sx + L.stW1 / 2;
    g.strokeStyle = '#2a1810'; g.lineWidth = 2;
    for (let x = L.bx0 + 6; x < L.bx1; x += 10) { if (x > gap0 - 2 && x < gap1 + 2) continue; g.beginPath(); g.moveTo(x, L.landY - 8); g.lineTo(x, L.landY - 30); g.stroke(); }
    g.fillRect(L.bx0, L.landY - 34, gap0 - L.bx0, 5); g.fillRect(gap1, L.landY - 34, L.bx1 - gap1, 5);
    // Pfosten mit Kugel an der Öffnung
    for (const x of [gap0, gap1]) { g.fillStyle = '#3a2214'; g.fillRect(x - 4, L.landY - 40, 8, 34); g.fillStyle = '#c8983a'; g.beginPath(); g.arc(x, L.landY - 43, 5, 0, TAU); g.fill(); }
    g.fillStyle = '#24160e';
    const dw = L.stW1 * 0.7, dh = (L.landY - L.by0) * 0.62, dy = L.landY - 34;
    g.fillStyle = '#140a06'; g.beginPath(); g.moveTo(sx - dw / 2, dy); g.lineTo(sx - dw / 2, dy - dh + dw / 2); g.arc(sx, dy - dh + dw / 2, dw / 2, Math.PI, 0); g.lineTo(sx + dw / 2, dy); g.fill();
    g.fillStyle = '#3a2010'; g.fillRect(sx - dw / 2 + 4, dy - dh + dw / 2, dw / 2 - 6, dh - dw / 2); g.fillRect(sx + 2, dy - dh + dw / 2, dw / 2 - 6, dh - dw / 2);
    g.fillStyle = '#c8983a'; g.beginPath(); g.arc(sx - 6, dy - dh * 0.4, 2.5, 0, TAU); g.arc(sx + 6, dy - dh * 0.4, 2.5, 0, TAU); g.fill();
    // Roter Teppich über den Boden bis nach vorn
    const cw0 = L.stW0 * 0.6, cw1 = cw0 * (h - L.vy) / (L.by1 - L.vy);
    g.fillStyle = '#7a1018'; g.beginPath(); g.moveTo(sx - cw0 / 2, L.by1); g.lineTo(sx + cw0 / 2, L.by1); g.lineTo(sx + cw1 / 2, h); g.lineTo(sx - cw1 / 2, h); g.closePath(); g.fill();
    g.strokeStyle = '#c8983a'; g.lineWidth = 2; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(sx + s * cw0 * 0.44, L.by1); g.lineTo(sx + s * cw1 * 0.44, h); g.stroke(); }
    g.fillStyle = 'rgba(0,0,0,.15)'; for (let k = 0; k < 8; k++) { const d = Math.pow(k / 8, 1.6); g.fillRect(sx - lerp(cw0, cw1, d) * 0.4, floorY(L, h, d), lerp(cw0, cw1, d) * 0.8, 2); }
    // Porträts
    L.ports.forEach(P => portrait(g, P));
    // Rüstungen
    const as = clamp(h / 900, 0.6, 1.1);
    armor(g, floorX(L, w, 0.12, 0.25), floorY(L, h, 0.25), as * 0.9); armor(g, floorX(L, w, 0.88, 0.25), floorY(L, h, 0.25), as * 0.9);
    // Spinnweben in den Ecken
    g.strokeStyle = 'rgba(220,220,230,.22)'; g.lineWidth = 1;
    for (const [cx, cy, sx2, sy2] of [[0, 0, 1, 1], [w, 0, -1, 1]]) { const R = Math.min(w, h) * 0.18; for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI / 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + sx2 * Math.cos(a) * R, cy + sy2 * Math.sin(a) * R); g.stroke(); } for (let r2 = R * 0.2; r2 < R; r2 += R * 0.16) { g.beginPath(); for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI / 2, rr = r2 * (k % 2 ? 0.92 : 1); const x = cx + sx2 * Math.cos(a) * rr, y = cy + sy2 * Math.sin(a) * rr; k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } }
  }
  // Gotische Fenster an den Seitenwänden – sauber in Perspektive, mit Steinlaibung,
  // Bleiglas, Mondschein und weichem Lichtkegel (werden bei Blitz hell)
  function windows(ctx, w, h, L, flash, t) {
    for (const side of [-1, 1]) for (const k of [0.22, 0.6]) {
      const ex = side < 0 ? 0 : w, bx = side < 0 ? L.bx0 : L.bx1, span = Math.abs(bx - ex);
      const xa = lerp(ex, bx, k), xb = lerp(ex, bx, k + 0.17);
      const top = x => lerp(0, L.by0, Math.abs(x - ex) / span), bot = x => lerp(h, L.by1, Math.abs(x - ex) / span);
      // (u,v) im Fenster → Bildschirm; v=0 Spitzbogen-Scheitel, v=1 Fensterbank
      const P = (u, v) => { const x = lerp(xa, xb, u); return [x, lerp(top(x), bot(x), lerp(0.13, 0.58, v))]; };
      const shape = (ins) => { const n = 18; ctx.beginPath();
        const a0 = ins, a1 = 1 - ins;
        const [x0, y0] = P(a0, 1 - ins * 0.25); ctx.moveTo(x0, y0);
        for (let q = 0; q <= n; q++) { const v = lerp(1 - ins * 0.25, 0.3, q / n); const [x, y] = P(a0, v); ctx.lineTo(x, y); }
        // Spitzbogen aus zwei Kreisbögen
        for (let q = 0; q <= n; q++) { const a = q / n, u = lerp(a0, a1, a), c = Math.abs(u - 0.5) / (0.5 - ins), v = lerp(0.3, ins * 0.6, Math.sqrt(Math.max(0, 1 - Math.pow(c, 1.6)))); const [x, y] = P(u, v); ctx.lineTo(x, y); }
        for (let q = 0; q <= n; q++) { const v = lerp(0.3, 1 - ins * 0.25, q / n); const [x, y] = P(a1, v); ctx.lineTo(x, y); }
        ctx.closePath(); };
      // Laibung (Steintiefe)
      shape(0); ctx.fillStyle = '#20171a'; ctx.fill();
      ctx.save(); shape(0.09); ctx.clip();
      // Glas: Nachthimmel, Mondschein, Wolken
      const [gx0, gy0] = P(0.5, 0), [gx1, gy1] = P(0.5, 1);
      const gr = ctx.createLinearGradient(0, gy0, 0, gy1);
      gr.addColorStop(0, `rgb(${30 + flash * 200},${44 + flash * 196},${92 + flash * 160})`); gr.addColorStop(1, `rgb(${14 + flash * 200},${20 + flash * 200},${44 + flash * 180})`);
      ctx.fillStyle = gr; ctx.fillRect(Math.min(xa, xb) - 2, gy0 - 40, Math.abs(xb - xa) + 4, gy1 - gy0 + 80);
      const mx = lerp(gx0, gx1, 0.5) + side * 4, my = lerp(gy0, gy1, 0.28), mr = Math.abs(xb - xa) * 0.9;
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + flash * 0.4; ctx.drawImage(glow('rgba(170,195,255,.7)', 64), mx - mr, my - mr, mr * 2, mr * 2); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = `rgba(10,12,24,${0.55 - flash * 0.4})`;
      for (let c = 0; c < 3; c++) { const cy = lerp(gy0, gy1, 0.35 + c * 0.2), cx = lerp(Math.min(xa, xb), Math.max(xa, xb), ((t * 0.01 + c * 0.37 + (side > 0 ? 0.5 : 0)) % 1.4) - 0.2); ctx.beginPath(); ctx.ellipse(cx, cy, Math.abs(xb - xa) * 0.45, 6, 0, 0, TAU); ctx.fill(); }
      // Bleiglas-Rauten
      ctx.strokeStyle = 'rgba(8,6,10,.55)'; ctx.lineWidth = 1;
      for (let q = -6; q <= 12; q++) { ctx.beginPath(); for (let z = 0; z <= 8; z++) { const v = z / 8, u = q / 6 + v * 0.9; const [x, y] = P(u, v); z ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
        ctx.beginPath(); for (let z = 0; z <= 8; z++) { const v = z / 8, u = q / 6 - v * 0.9; const [x, y] = P(u, v); z ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }
      ctx.restore();
      // Steinpfosten (Mittelpfosten + Kämpfer) in Perspektive
      ctx.strokeStyle = '#2c2226'; ctx.lineCap = 'round';
      const seg = (u0, v0, u1, v1, lw) => { const [x0, y0] = P(u0, v0), [x1, y1] = P(u1, v1); ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); };
      const lw = Math.max(2, Math.abs(xb - xa) * 0.06);
      seg(0.5, 0.06, 0.5, 0.99, lw); seg(0.08, 0.55, 0.92, 0.55, lw * 0.8);
      // Fensterbank
      const [s0x, s0y] = P(-0.04, 1), [s1x, s1y] = P(1.04, 1); ctx.strokeStyle = '#3a3034'; ctx.lineWidth = lw * 1.4; ctx.beginPath(); ctx.moveTo(s0x, s0y); ctx.lineTo(s1x, s1y); ctx.stroke(); ctx.lineCap = 'butt';
      // weicher Lichtkegel auf den Boden
      const [b0x, b0y] = P(0.1, 1), [b1x, b1y] = P(0.9, 1);
      const fx0 = lerp(b0x, w / 2, 0.45), fx1 = lerp(b1x, w / 2, 0.6), fy = Math.min(h, L.by1 + (h - L.by1) * 0.75);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const lg = ctx.createLinearGradient(0, b0y, 0, fy); lg.addColorStop(0, `rgba(150,180,255,${0.07 + flash * 0.3})`); lg.addColorStop(1, 'rgba(150,180,255,0)');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(b0x, b0y); ctx.lineTo(b1x, b1y); ctx.lineTo(fx1, fy); ctx.lineTo(fx0, fy); ctx.closePath(); ctx.fill(); ctx.restore();
    }
  }
  // Alte, beschädigte Bücher: eingerissene Ecke, Wasserflecken, Kratzer, Staub
  function oldBook(ctx, b, hover, t) {
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.r);
    const W = b.w, H = b.h, r = seeded(31 + (b.i || 0) * 7), tc = r() < 0.5 ? 1 : -1;
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.beginPath(); ctx.ellipse(3, H * 0.15, W * 0.62, H * 0.6, 0, 0, TAU); ctx.fill();
    // Umriss mit abgerissener Ecke
    const tear = W * (0.22 + r() * 0.12), path = (dx, dy) => { ctx.beginPath(); ctx.moveTo(-W / 2 + dx, -H / 2 + dy); ctx.lineTo(W / 2 + dx, -H / 2 + dy);
      if (tc > 0) { ctx.lineTo(W / 2 + dx, H / 2 - tear * 0.8 + dy); for (let q = 1; q < 6; q++) ctx.lineTo(W / 2 - tear * q / 6 + dx + (q % 2 ? 2 : -1), H / 2 - tear * 0.8 * (1 - q / 6) + dy + (q % 2 ? -2 : 1)); ctx.lineTo(W / 2 - tear + dx, H / 2 + dy); ctx.lineTo(-W / 2 + dx, H / 2 + dy); }
      else { ctx.lineTo(W / 2 + dx, H / 2 + dy); ctx.lineTo(-W / 2 + tear + dx, H / 2 + dy); for (let q = 1; q < 6; q++) ctx.lineTo(-W / 2 + tear * (1 - q / 6) + dx + (q % 2 ? 1 : -2), H / 2 - tear * 0.8 * q / 6 + dy + (q % 2 ? 2 : -1)); ctx.lineTo(-W / 2 + dx, H / 2 - tear * 0.8 + dy); }
      ctx.closePath(); };
    path(2, 3); ctx.fillStyle = '#b8a678'; ctx.fill();           // vergilbter Seitenschnitt
    path(0, 0); ctx.fillStyle = b.col; ctx.fill();
    ctx.save(); ctx.clip();
    // Verfärbung, Wasserflecken
    ctx.fillStyle = 'rgba(30,20,10,.35)'; ctx.fillRect(-W / 2, -H / 2, W, H);
    for (let q = 0; q < 3; q++) { const x = (r() - 0.5) * W, y = (r() - 0.5) * H, rr = Math.min(W, H) * (0.15 + r() * 0.25); ctx.fillStyle = 'rgba(70,58,40,.35)'; ctx.beginPath(); ctx.ellipse(x, y, rr, rr * 0.7, r() * 3, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(20,14,8,.4)'; ctx.lineWidth = 1; ctx.stroke(); }
    // abgeblätterter Goldrahmen (lückenhaft)
    ctx.strokeStyle = 'rgba(180,140,60,.55)'; ctx.lineWidth = 1.2; ctx.setLineDash([W * 0.3, W * 0.12, W * 0.1, W * 0.2]); ctx.strokeRect(-W / 2 + 3, -H / 2 + 3, W - 6, H - 6); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(180,140,60,.5)'; ctx.beginPath(); ctx.arc(0, 0, Math.min(W, H) * 0.12, 0.4, TAU - 0.9); ctx.fill();
    // Kratzer + Buchrücken-Riss
    ctx.strokeStyle = 'rgba(210,190,150,.28)'; ctx.lineWidth = 0.8;
    for (let q = 0; q < 4; q++) { const x = (r() - 0.5) * W, y = (r() - 0.5) * H; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (r() - 0.3) * W * 0.4, y + (r() - 0.5) * H * 0.3); ctx.stroke(); }
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(-W / 2, -H / 2, W * 0.08, H);
    ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.beginPath(); ctx.moveTo(-W / 2 + W * 0.04, -H * 0.1); ctx.lineTo(-W / 2 + W * 0.09, H * 0.05); ctx.lineTo(-W / 2 + W * 0.03, H * 0.2); ctx.stroke();
    // Staub
    ctx.fillStyle = 'rgba(160,150,140,.22)'; ctx.fillRect(-W / 2, -H / 2, W, H * 0.45);
    ctx.restore();
    ctx.restore();
    if (hover) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 5); ctx.drawImage(glow('rgba(255,210,120,.8)', 64), b.x - b.w, b.y - b.h, b.w * 2, b.h * 2); ctx.restore(); }
  }
  function friendlyGhost(ctx, g, t) {
    ctx.save(); ctx.translate(g.x, g.y + Math.sin(t * 2) * 8); ctx.scale(g.dir * g.s, g.s); ctx.globalAlpha = g.a;
    ctx.drawImage(glow('rgba(200,220,255,.5)', 64), -50, -60, 100, 110);
    ctx.fillStyle = 'rgba(240,245,255,.85)'; ctx.beginPath(); ctx.moveTo(-22, 20); ctx.bezierCurveTo(-26, -40, 26, -40, 22, 20);
    for (let k = 0; k < 4; k++) ctx.quadraticCurveTo(22 - k * 11 - 5.5, 28 + Math.sin(t * 6 + k) * 4, 22 - (k + 1) * 11, 20); ctx.fill();
    ctx.fillStyle = '#1a1a2a'; ctx.beginPath(); ctx.ellipse(-7, -10, 3.5, 5, 0, 0, TAU); ctx.ellipse(7, -10, 3.5, 5, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, 4, 4, 5 + Math.sin(t * 3) * 1.5, 0, 0, TAU); ctx.fill();
    ctx.restore(); ctx.globalAlpha = 1;
  }

  BG.register('ghost', {
    replace: true, noFX: true, fps: 30,
    init(S) {
      const D = S.data, w = S.w, h = S.h; D.L = hall(w, h);
      const L = D.L, u = L.u, r = seeded(13);
      D.R = typeof BookThrow !== 'undefined' ? BookThrow.room(w, h, L.bx0, L.by1, L.by0) : null;
      // versteckte, aber sichtbare Plätze: an der Rüstung, neben der Treppe, in Ecken, im Nebel
      const spots = [[0.1, 0.3], [0.9, 0.34], [0.36, 0.06], [0.07, 0.82], [0.93, 0.7], [0.62, 0.04], [0.28, 0.5], [0.76, 0.58]];
      D.books = BOOKS.map((b, i) => { const [x01, d] = spots[i % spots.length]; return { i, x: floorX(L, w, x01, d), y: floorY(L, h, d) - (d < 0.1 ? 4 : 0), r: (r() - 0.5) * 1.4, w: lerp(30, 54, d) * u, h: lerp(21, 37, d) * u, col: b.color || '#3a1414', out: false }; });
      D.bats = []; D.bNext = 4; D.flash = 0; D.lNext = rnd(8, 14); D.fly = []; D.puff = [];
      D.fog = Array.from({ length: 10 }, () => ({ x: rnd(0, w), y: rnd(L.by1, h), s: rnd(140, 300), v: rnd(6, 16) }));
      D.ghost = null; D.gNext = rnd(10, 18); D.hover = null;
    },
    resize(S) { this.init(S); },
    bookAt(S, x, y) { return S.data.books.slice().reverse().find(b => !b.out && Math.abs(x - b.x) < b.w * 0.7 + 6 && Math.abs(y - b.y) < b.h * 0.8 + 6); },
    cursor(S, x, y) { const b = this.bookAt(S, x, y); S.data.hover = b || null; return b ? 'pointer' : ''; },
    stageChange(S, on) { if (on) S.data.hint = 4; },
    pointer(S, type, p) {
      if (type !== 'down' || !p.bg || typeof LibReader === 'undefined' || LibReader.isOpen()) return false;
      const D = S.data, b = this.bookAt(S, p.x, p.y);
      if (!b) return false;
      b.out = true;
      const sn = BG.U.sound(); if (sn && sn.tone) sn.tone({ freq: 180, slideTo: 120, dur: 0.4, type: 'sine', vol: 0.05 });
      LibReader.open(Object.assign({}, BOOKS[b.i]), { old: true, stains: true, onClose: info => {
        if (info && info.thrown) {
          const ex = info.exit || { x: S.w / 2, y: S.h / 2, vx: 0, vy: -900, rot: 0, vr: 6 }, L = D.L;
          D.fly.push(BookThrow.launch(D.R, ex, { b }));
        } else b.out = false;
      } });
      return true;
    },
    draw(S) {
      const { ctx, w, h, t } = S, dt = Math.min(S.dt, 0.05), D = S.data, L = D.L;
      ctx.drawImage(S.cache('hall', w, h, g => paintHall(g, w, h, L)), 0, 0, w, h);
      // Blitz
      D.lNext -= dt;
      if (D.lNext < 0) { D.flash = 1; D.lNext = rnd(12, 24); const s = BG.U.sound(); if (s && s.thunder) setTimeout(() => s.thunder(), 600); }
      const fl = D.flash; D.flash = Math.max(0, fl - dt * 2.2);
      const flick = fl > 0 ? (fl > 0.6 ? 1 : fl > 0.4 ? 0.15 : fl) : 0;
      windows(ctx, w, h, L, flick, t);
      // Porträt-Augen folgen der Maus (bei Blitz kurz rot glühend)
      const m = S.mouse;
      for (const P of L.ports) { const E = P.eyes; if (!E) continue;
        for (const ex of E.ex) {
          const dx = (m.inside ? m.x : w / 2) - ex, dy = (m.inside ? m.y : h / 2) - E.ey, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 160);
          const px = ex + dx / d * E.er * 0.5 * k, py = E.ey + dy / d * E.er * 0.35 * k;
          ctx.fillStyle = flick > 0.5 ? '#ff3a2a' : E.cat ? '#e8d020' : '#1a1008';
          ctx.beginPath(); ctx.ellipse(px, py, E.er * (E.cat ? 0.25 : 0.42), E.er * 0.55, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(px - E.er * 0.15, py - E.er * 0.2, E.er * 0.12, 0, TAU); ctx.fill();
        }
      }
      // Kronleuchter mit flackernden Kerzen
      const cx = w / 2, cy = L.by0 + (L.landY - L.by0) * 0.12, R = Math.min(w * 0.08, 110) * 1;
      ctx.strokeStyle = '#1a1008'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, cy - 10); ctx.stroke();
      ctx.strokeStyle = '#6a4a1a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(cx, cy, R, R * 0.22, 0, 0, TAU); ctx.stroke();
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R * 0.22 - 12, f = 0.75 + 0.25 * Math.sin(t * 13 + k * 2.1) * Math.sin(t * 7 + k);
        ctx.globalAlpha = 0.35 * f; ctx.drawImage(glow('rgba(255,180,80,.9)', 64), x - 30, y - 30, 60, 60); ctx.globalAlpha = 1; ctx.fillStyle = '#ffd27a'; ctx.beginPath(); ctx.ellipse(x, y, 2.5, 5 * f, 0, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 0.12; ctx.drawImage(glow('rgba(255,170,90,.8)', 128), cx - R * 3, cy - R, R * 6, R * 4); ctx.restore(); ctx.globalAlpha = 1;
      // freundlicher Geist schwebt über die Galerie
      D.gNext -= dt;
      if (!D.ghost && D.gNext < 0) { const dir = Math.random() < 0.5 ? 1 : -1; D.ghost = { x: dir > 0 ? L.bx0 : L.bx1, y: L.landY - 70 * L.u, dir, s: L.u * 1.1, a: 0 }; D.gNext = rnd(16, 28); }
      if (D.ghost) { const g = D.ghost; g.x += g.dir * 40 * L.u * dt; const k = (g.x - L.bx0) / (L.bx1 - L.bx0); g.a = clamp(Math.min(k, 1 - k) * 4, 0, 0.8); friendlyGhost(ctx, g, t); if (k < -0.05 || k > 1.05) D.ghost = null; }
      // Bücher am Boden (nach Tiefe sortiert), fliegende Bücher
      D.books.filter(b => !b.out).sort((a, b) => a.y - b.y).forEach(b => oldBook(ctx, b, D.hover === b, t));
      // v2.0: echte Wurfphysik (Stärke, Drall, Abprall an Wänden, Tiefe)
      const RM = D.R, land = f => { const b = f.b, q = RM.P(f.X, 0, f.Z); b.x = q.x; b.y = q.y; b.w = f.bw * q.s; b.h = f.bh * q.s; b.r = f.rot % TAU; b.out = false;
        for (let i = 0; i < 12; i++) D.puff.push({ x: b.x + rnd(-20, 20), y: b.y, vx: rnd(-60, 60), vy: rnd(-50, -5), a: 0.6 }); const sn = BG.U.sound(); if (sn && sn.noise) sn.noise({ dur: 0.2, vol: 0.12, bus: 'sfx', lowpass: 260 }); };
      const bump = () => { const sn = BG.U.sound(); if (sn && sn.noise) sn.noise({ dur: 0.1, vol: 0.08, bus: 'sfx', lowpass: 500 }); };
      D.fly = D.fly.filter(f => {
        BookThrow.step(RM, f, dt, { wall: bump, back: bump, land });
        if (f.rest) return false;
        BookThrow.draw(ctx, RM, f, (c, W, H) => oldBook(c, { x: 0, y: 0, r: 0, w: W, h: H, col: f.b.col, i: f.b.i }, false, t));
        return true;
      });
      D.puff = D.puff.filter(q => { q.x += q.vx * dt; q.y += q.vy * dt; q.a -= dt * 0.7; if (q.a <= 0) return false; ctx.globalAlpha = q.a; ctx.fillStyle = '#a89a8a'; ctx.beginPath(); ctx.arc(q.x, q.y, 3.5, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; return true; });
      // Bodennebel
      for (const f of D.fog) { f.x += f.v * dt; if (f.x > w + f.s) f.x = -f.s; ctx.globalAlpha = 0.18; ctx.drawImage(glow('rgba(190,190,220,.6)', 128), f.x - f.s, f.y - f.s * 0.25, f.s * 2, f.s * 0.5); }
      ctx.globalAlpha = 1;
      // Fledermäuse
      D.bNext -= dt;
      if (D.bNext < 0) { const y = rnd(0.08, 0.3) * h, dir = Math.random() < 0.5 ? 1 : -1; for (let i = 0; i < 4; i++) D.bats.push({ x: dir > 0 ? -30 - i * 40 : w + 30 + i * 40, y: y + rnd(-30, 30), dir, p: rnd(0, 6), v: rnd(120, 180) }); D.bNext = rnd(12, 20); }
      ctx.fillStyle = '#05030a';
      D.bats = D.bats.filter(b => { b.x += b.dir * b.v * dt; b.y += Math.sin(t * 3 + b.p) * 0.8; const f = Math.sin(t * 18 + b.p); ctx.save(); ctx.translate(b.x, b.y); ctx.beginPath(); ctx.ellipse(0, 0, 4, 6, 0, 0, TAU); ctx.fill();
        [-1, 1].forEach(s => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(s * 10, -10 * f - 4, s * 20, -6 * f); ctx.quadraticCurveTo(s * 14, 2, s * 10, -2); ctx.quadraticCurveTo(s * 6, 4, 0, 2); ctx.fill(); }); ctx.restore(); return b.x > -80 && b.x < w + 80; });
      // Blitz-Aufhellung + Vignette
      if (flick > 0) { ctx.fillStyle = `rgba(200,210,255,${flick * 0.22})`; ctx.fillRect(0, 0, w, h); }
      ctx.drawImage(S.cache('vig', w, h, g => { const gr = g.createRadialGradient(w / 2, h * 0.55, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.7)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }), 0, 0, w, h);
      // Tooltip
      const hv = D.hover;
      if (hv && !hv.out && S.mouse.bg) {
        const txt = '📖 ' + BOOKS[hv.i].title; ctx.font = '600 14px Georgia, serif'; const tw = ctx.measureText(txt).width + 20, x = clamp(hv.x - tw / 2, 6, w - tw - 6), y = hv.y - hv.h - 34;
        ctx.fillStyle = 'rgba(20,10,6,.9)'; ctx.fillRect(x, y, tw, 26); ctx.strokeStyle = '#c8983a'; ctx.strokeRect(x, y, tw, 26); ctx.fillStyle = '#f2e6c8'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x + 10, y + 13);
      }
      if (D.hint > 0) { D.hint -= dt; ctx.globalAlpha = Math.min(1, D.hint); ctx.font = '600 16px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#f2e6c8'; ctx.fillText('Auf dem Boden liegen alte Bücher – klick eins an 📖', w / 2, h * 0.5); ctx.globalAlpha = 1; }
    }
  });
})();
