// =====================================================================
// v21: BEWEGTE HINTERGRÜNDE – Teil 1
// Hell/Dunkel (Lebendiger Himmel), Natur, Wald, Ozean, Tiefsee, Süßigkeitenland,
// Bronze/Silber/Gold, Neon, Cyberpunk, Kirschblüte, Wüste, Polarlicht,
// Retro-Arcade, 8-Bit, Regenbogen
// =====================================================================
(() => {
  if (typeof BG === 'undefined') return;
  const { TAU, rnd, pick, lerp, clamp, noise, seeded, glow, mix } = BG.U;

  // ---------- gemeinsame Bausteine ----------
  function vgrad(ctx, y0, y1, stops) {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    stops.forEach((c, i) => g.addColorStop(Array.isArray(c) ? c[0] : i / (stops.length - 1), Array.isArray(c) ? c[1] : c));
    return g;
  }
  function sky(ctx, w, h, stops) { ctx.fillStyle = vgrad(ctx, 0, h, stops); ctx.fillRect(0, 0, w, h); }
  // Hügelkette als Pfad (für gecachte Ebenen)
  function ridge(g, w, base, amp, seed, freq = 1) {
    g.beginPath(); g.moveTo(0, base);
    for (let x = 0; x <= w + 10; x += 8) {
      const y = base - amp * (0.55 * noise(x * 0.004 * freq, seed) + 0.3 * noise(x * 0.011 * freq, seed + 3) + 0.15 * noise(x * 0.03 * freq, seed + 7));
      g.lineTo(x, y);
    }
    g.lineTo(w + 10, 99999); g.lineTo(0, 99999); g.closePath();
  }
  function ridgeY(x, base, amp, seed, freq = 1) {
    return base - amp * (0.55 * noise(x * 0.004 * freq, seed) + 0.3 * noise(x * 0.011 * freq, seed + 3) + 0.15 * noise(x * 0.03 * freq, seed + 7));
  }
  // Wolke als Bildchen (gerendert mit Schattierung)
  function cloudSprite(w, top = '#ffffff', bottom = '#dfe7f3', seed = 1, alpha = 1) {
    const r = seeded(seed), h = w * 0.5;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    const puffs = [];
    for (let i = 0; i < 9; i++) puffs.push([w * (0.18 + 0.64 * r()), h * (0.45 + 0.25 * r()), w * (0.1 + 0.12 * r())]);
    puffs.push([w * 0.5, h * 0.62, w * 0.3]);
    g.globalAlpha = alpha;
    for (const [x, y, rr] of puffs) {
      const gr = g.createLinearGradient(0, y - rr, 0, y + rr);
      gr.addColorStop(0, top); gr.addColorStop(1, bottom);
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill();
    }
    // unten weich ausblenden statt hart abschneiden
    g.globalCompositeOperation = 'destination-in';
    const fade = g.createLinearGradient(0, h * 0.55, 0, h * 0.9); fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = fade; g.fillRect(0, 0, w, h);
    return c;
  }
  function makeClouds(S, n, tints, yMax = 0.4) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const w = rnd(160, 320) * (S.w < 700 ? 0.6 : 1);
      out.push({ x: rnd(-200, S.w), y: rnd(0.03, yMax) * S.h, v: rnd(4, 12), img: cloudSprite(Math.round(w), tints[0], tints[1], i * 7 + 3, tints[2] ?? 1) });
    }
    return out;
  }
  function drawClouds(S, ctx, clouds, speed = 1) {
    for (const c of clouds) {
      c.x += c.v * S.dt * speed;
      if (c.x > S.w + 20) c.x = -c.img.width - rnd(0, 200);
      ctx.drawImage(c.img, c.x, c.y);
    }
  }
  function stars(S, n, yMax = 0.7) { const r = seeded(11); return Array.from({ length: Math.round(n * S.q) }, () => ({ x: r() * S.w, y: r() * S.h * yMax, s: r() < 0.1 ? 1.8 : 0.9, p: r() * TAU, f: 0.5 + r() * 2 })); }
  function drawStars(S, ctx, st, col = '255,255,255', a0 = 0.5) {
    for (const s of st) { ctx.fillStyle = `rgba(${col},${(a0 + 0.45 * Math.sin(S.t * s.f + s.p)).toFixed(2)})`; ctx.fillRect(s.x, s.y, s.s, s.s); }
  }
  function moon(ctx, x, y, r, phase) {
    ctx.save();
    ctx.drawImage(glow('rgba(255,248,220,.35)', 128), x - r * 4, y - r * 4, r * 8, r * 8);
    ctx.fillStyle = 'rgba(40,46,70,.85)'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    const k = Math.cos(phase * TAU), waxing = phase < 0.5;
    ctx.translate(x, y); if (!waxing) ctx.scale(-1, 1);
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath(); ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, false);
    if (k > 0) ctx.ellipse(0, 0, r * k, r, 0, Math.PI / 2, -Math.PI / 2, true);
    else ctx.ellipse(0, 0, r * -k, r, 0, Math.PI / 2, -Math.PI / 2, false);
    ctx.fill();
    ctx.fillStyle = 'rgba(180,170,140,.25)';
    [[-0.3, -0.2, 0.18], [0.25, 0.3, 0.12], [0.1, -0.45, 0.09]].forEach(([a, b, c]) => { ctx.beginPath(); ctx.arc(a * r, b * r, c * r, 0, TAU); ctx.fill(); });
    ctx.restore();
  }
  const dayLen = () => { const d = new Date(), doy = (d - new Date(d.getFullYear(), 0, 0)) / 864e5; return 12 + 4 * Math.sin(TAU * (doy - 80) / 365); };
  function sunInfo() {
    const d = new Date(), hr = d.getHours() + d.getMinutes() / 60, L = dayLen(), rise = 13.2 - L / 2, set = 13.2 + L / 2;
    return { hr, rise, set, k: (hr - rise) / (set - rise) };
  }

  // =====================================================================
  // HELL / DUNKEL – „Lebendiger Himmel“ (nur wenn eingeschaltet)
  // =====================================================================
  const liveOn = () => Settings.get().liveSky === 'on';
  BG.register('light', {
    enabled: liveOn, replace: true, noFX: true, fps: 30,
    init(S) {
      // v25: „Hell“ ist immer heller Tag – unabhängig von der Uhrzeit
      const si = { k: 0.36 }; S.data.si = si;
      const eve = false;
      S.data.clouds = makeClouds(S, Math.round(7 * Math.max(0.5, S.q)), eve ? ['#ffe0d0', '#f3a6a0'] : ['#ffffff', '#dce6f4'], 0.45);
      S.data.birds = null; S.data.next = 8;
    },
    draw(S) {
      const { ctx, w, h } = S, si = S.data.si, k = si.k;
      const eve = k > 0.82 ? (k - 0.82) / 0.18 : 0, morn = k < 0.12 ? 1 - k / 0.12 : 0, night = k < 0 || k > 1;
      const top = night ? '#3a4b85' : mix('#5aa7ee', '#4a4f9a', Math.max(eve, morn * 0.6));
      const bot = night ? '#7f8fc4' : mix('#d6ecff', '#ffb27a', Math.max(eve, morn * 0.8));
      sky(ctx, w, h, [top, bot]);
      // Sonne auf ihrem Bogen
      if (!night) {
        const sx = lerp(w * 0.05, w * 0.95, clamp(k, 0, 1)), sy = h * 0.75 - Math.sin(Math.PI * clamp(k, 0, 1)) * h * 0.62;
        const r = 34 + eve * 14;
        ctx.drawImage(glow(eve ? 'rgba(255,170,90,.55)' : 'rgba(255,240,180,.6)', 128), sx - r * 5, sy - r * 5, r * 10, r * 10);
        ctx.fillStyle = eve ? '#ffb45c' : '#fff3b0'; ctx.beginPath(); ctx.arc(sx, sy, r, 0, TAU); ctx.fill();
      } else moon(ctx, w * 0.82, h * 0.2, 26, BG.U.moonPhase());
      drawClouds(S, ctx, S.data.clouds, 1);
      // ferne Hügel
      const hill = S.cache('hills' + (eve > 0.5 ? 'e' : ''), w, h, (g) => {
        g.fillStyle = eve > 0.5 ? '#8a7aa8' : '#9cc7a4'; ridge(g, w, h * 0.92, h * 0.16, 2); g.fill();
        g.fillStyle = eve > 0.5 ? '#6a5a88' : '#7fb489'; ridge(g, w, h * 0.98, h * 0.12, 5, 1.6); g.fill();
      });
      ctx.drawImage(hill, 0, 0, w, h);
      // Vogelschwarm
      S.data.next -= S.dt;
      if (S.data.next < 0 && !S.data.birds) { S.data.birds = { x: -80, y: rnd(0.1, 0.35) * h, v: rnd(40, 70) }; S.data.next = rnd(18, 30); }
      const b = S.data.birds;
      if (b) {
        b.x += b.v * S.dt; ctx.strokeStyle = eve ? '#4a3a5a' : '#3a4a60'; ctx.lineWidth = 2; ctx.lineCap = 'round';
        for (let i = 0; i < 5; i++) {
          const x = b.x - i * 22 - (i % 2) * 6, y = b.y + Math.abs(i - 2) * 10, f = Math.sin(S.t * 8 + i) * 5;
          ctx.beginPath(); ctx.moveTo(x - 9, y - f); ctx.quadraticCurveTo(x - 4, y - 6, x, y); ctx.quadraticCurveTo(x + 4, y - 6, x + 9, y - f); ctx.stroke();
        }
        if (b.x > w + 150) S.data.birds = null;
      }
    }
  });
  BG.register('dark', {
    enabled: liveOn, replace: true, noFX: true, fps: 30,
    init(S) {
      S.data.st = stars(S, 260, 0.75);
      S.data.ff = Array.from({ length: Math.round(36 * S.q) }, () => ({ x: rnd(0, S.w), y: rnd(0.78, 0.98) * S.h, p: rnd(0, TAU), v: rnd(0.3, 1) }));
      S.data.shoot = null;
    },
    draw(S) {
      const { ctx, w, h } = S;
      sky(ctx, w, h, ['#070b1c', '#141d3a', '#1d2a4a']);
      drawStars(S, ctx, S.data.st, '230,235,255', 0.45);
      moon(ctx, w * 0.84, h * 0.18, 30, BG.U.moonPhase());
      // Sternschnuppe
      if (!S.data.shoot && Math.random() < 0.003) S.data.shoot = { x: rnd(0.1, 0.6) * w, y: rnd(0.05, 0.3) * h, k: 0 };
      const sh = S.data.shoot;
      if (sh) { sh.k += S.dt * 1.4; const x = sh.x + sh.k * 300, y = sh.y + sh.k * 140, a = Math.sin(Math.min(1, sh.k) * Math.PI);
        const g = ctx.createLinearGradient(x - 90, y - 42, x, y); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, `rgba(255,255,255,${a})`);
        ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 90, y - 42); ctx.lineTo(x, y); ctx.stroke(); if (sh.k > 1) S.data.shoot = null; }
      const hill = S.cache('hills', w, h, g => { g.fillStyle = '#10182e'; ridge(g, w, h * 0.9, h * 0.15, 4); g.fill(); g.fillStyle = '#0a1022'; ridge(g, w, h * 0.97, h * 0.1, 9, 1.7); g.fill(); });
      ctx.drawImage(hill, 0, 0, w, h);
      // Glühwürmchen
      ctx.globalCompositeOperation = 'lighter';
      for (const f of S.data.ff) {
        f.x += Math.sin(S.t * 0.6 * f.v + f.p) * 0.4; f.y += Math.cos(S.t * 0.8 * f.v + f.p * 2) * 0.3;
        const a = Math.max(0, Math.sin(S.t * 1.6 * f.v + f.p)) ** 2;
        if (a < 0.02) continue;
        ctx.globalAlpha = a; ctx.drawImage(glow('rgba(210,255,120,.9)', 32), f.x - 9, f.y - 9, 18, 18);
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
  });

  // =====================================================================
  // NATUR & WALD – Wind in Gras und Bäumen, Schmetterlinge, Eichhörnchen
  // =====================================================================
  // v25: Bäume mit Vielfalt (Laubbaum, Eiche, Birke, Pappel, Kiefer, Tanne), zufälliger Höhe und Dunst
  // nach Tiefe. Rückgabe: Bild + Maße für Kerbe, Fall und Trefferfläche.
  const rgbOf = c => { if (c[0] === '#') return BG.U.hexToRgb(c); const m = c.match(/[\d.]+/g); return m ? m.slice(0, 3).map(Number) : [0, 0, 0]; };
  const mixc = (a, b, k) => { const A = rgbOf(a), B = rgbOf(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; };
  function treeSprite(kind, s, cols, seed, hf, haze, hazeCol) {
    const r = seeded(seed), W = Math.round(190 * s), H = Math.round((250 * hf + 20) * s);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.translate(W / 2, H);
    const hz = col => haze > 0 ? mixc(col, hazeCol, haze) : col;
    const C = cols.map(hz), bark = hz(kind === 'birch' ? '#ece8dc' : kind === 'oak' ? '#5a3c22' : '#6b4a2a'), barkD = hz(kind === 'birch' ? '#3a3632' : '#3e2a18');
    let tw = 11 * s, crownW = 70 * s, top = H;
    const trunk = (w0, w1, hh) => {
      const gr = g.createLinearGradient(-w0, 0, w0, 0); gr.addColorStop(0, barkD); gr.addColorStop(0.35, bark); gr.addColorStop(1, barkD);
      g.fillStyle = gr; g.beginPath(); g.moveTo(-w0, 0); g.quadraticCurveTo(-w0 * 0.8, -hh * 0.4, -w1, -hh); g.lineTo(w1, -hh); g.quadraticCurveTo(w0 * 0.8, -hh * 0.4, w0, 0); g.closePath(); g.fill();
      g.strokeStyle = kind === 'birch' ? barkD : 'rgba(0,0,0,.18)'; g.lineWidth = Math.max(1, s * (kind === 'birch' ? 2.2 : 1));
      for (let i = 0; i < (kind === 'birch' ? 9 : 6); i++) { const y = -r() * hh * 0.95, x = (r() - 0.5) * w0; g.beginPath(); g.moveTo(x - (kind === 'birch' ? w0 * 0.4 : 0), y); g.lineTo(x + (kind === 'birch' ? w0 * 0.3 : 0), y - (kind === 'birch' ? 0 : 10 * s)); g.stroke(); }
      // Wurzelansatz
      g.fillStyle = barkD; g.beginPath(); g.ellipse(0, -1, w0 * 1.5, 3 * s, 0, Math.PI, TAU); g.fill();
    };
    const blob = (x, y, rr, light) => {
      const gr = g.createRadialGradient(x - rr * 0.35, y - rr * 0.45, rr * 0.1, x, y, rr);
      gr.addColorStop(0, light ? C[2] : C[0]); gr.addColorStop(0.65, C[0]); gr.addColorStop(1, C[1]);
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill();
    };
    if (kind === 'pine' || kind === 'fir') {
      tw = 7 * s; const th = (kind === 'pine' ? 46 : 30) * s * hf;
      trunk(tw, tw * 0.6, th + 20 * s);
      const tiers = kind === 'pine' ? 5 : 8, span = (230 * hf - (kind === 'pine' ? 40 : 20)) * s;
      crownW = (kind === 'pine' ? 62 : 54) * s;
      for (let i = 0; i < tiers; i++) {
        const u = i / tiers, y = -th - u * span * 0.82, wd = crownW * (1 - u * 0.82), hh = span / tiers * (kind === 'pine' ? 1.9 : 1.6);
        const gr = g.createLinearGradient(-wd, 0, wd, 0); gr.addColorStop(0, C[1]); gr.addColorStop(0.55, C[0]); gr.addColorStop(1, C[2]);
        g.fillStyle = gr; g.beginPath(); g.moveTo(-wd, y);
        const n = kind === 'fir' ? 7 : 4; for (let k = 0; k <= n; k++) { const xx = -wd + (2 * wd) * k / n; g.lineTo(xx, y + (k % 2 ? -2 : 3) * s); }
        g.lineTo(0, y - hh); g.closePath(); g.fill();
        g.fillStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.moveTo(-wd, y + 2 * s); g.lineTo(wd, y + 2 * s); g.lineTo(wd * 0.7, y - 4 * s); g.lineTo(-wd * 0.7, y - 4 * s); g.fill();
      }
      top = th + span;
    } else {
      const hh = (kind === 'poplar' ? 120 : kind === 'birch' ? 110 : 90) * s * hf;
      tw = (kind === 'oak' ? 15 : kind === 'birch' ? 7 : kind === 'poplar' ? 8 : 11) * s;
      trunk(tw, tw * 0.55, hh);
      g.strokeStyle = bark; g.lineCap = 'round';
      for (let i = 0; i < 3; i++) { const y0 = -hh * (0.6 + i * 0.12), d = i % 2 ? 1 : -1; g.lineWidth = tw * 0.45; g.beginPath(); g.moveTo(0, y0); g.quadraticCurveTo(d * 14 * s, y0 - 12 * s, d * (24 + r() * 10) * s, y0 - (24 + r() * 10) * s); g.stroke(); }
      let cx = 0, cy, rx, ry, nb, br;
      if (kind === 'oak') { rx = 82 * s; ry = 52 * s * Math.min(1.2, hf); cy = -hh - ry * 0.55; nb = 22; br = 26 * s; }
      else if (kind === 'poplar') { rx = 30 * s; ry = 95 * s * hf; cy = -hh - ry * 0.75; nb = 18; br = 17 * s; }
      else if (kind === 'birch') { rx = 52 * s; ry = 64 * s * hf; cy = -hh - ry * 0.5; nb = 26; br = 13 * s; }
      else { rx = 64 * s; ry = 58 * s * hf; cy = -hh - ry * 0.55; nb = 18; br = 24 * s; }
      crownW = rx;
      for (let i = 0; i < nb; i++) { const a = r() * TAU, d = Math.sqrt(r()); blob(cx + Math.cos(a) * d * (rx - br * 0.6), cy + Math.sin(a) * d * (ry - br * 0.6), br * (0.75 + r() * 0.5), false); }
      for (let i = 0; i < nb * 0.4; i++) { const a = -Math.PI / 2 + (r() - 0.5) * 2.2, d = 0.4 + r() * 0.5; blob(cx + Math.cos(a) * d * rx * 0.75, cy + Math.sin(a) * d * ry * 0.75, br * (0.5 + r() * 0.35), true); }
      top = -cy + ry + 4 * s;
    }
    return { img: c, tw, crownW, top: Math.min(H, top), cut: 13 * s };
  }
  function squirrel(ctx, x, y, dir, t, sit, sc = 1, climb = 0) {
    ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
    if (climb) { ctx.scale(climb, 1); ctx.rotate(-Math.PI / 2); dir = 1; }
    else ctx.scale(dir, 1);
    const hop = sit ? 0 : Math.abs(Math.sin(t * 12)) * 8;
    ctx.translate(0, -hop);
    ctx.fillStyle = '#b4652a';
    ctx.beginPath(); ctx.moveTo(-8, -8); ctx.bezierCurveTo(-34, -6, -40, -40, -20, -46); ctx.bezierCurveTo(-8, -50, -6, -34, -16, -30); ctx.bezierCurveTo(-10, -22, -4, -14, -8, -8); ctx.fill();
    ctx.fillStyle = '#c8753a';
    ctx.beginPath(); ctx.ellipse(0, sit ? -14 : -10, 12, sit ? 14 : 9, sit ? -0.4 : 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(10, sit ? -28 : -18, 7, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(8, sit ? -34 : -24); ctx.lineTo(10, sit ? -41 : -31); ctx.lineTo(13, sit ? -34 : -24); ctx.fill();
    ctx.fillStyle = '#f2d2a8'; ctx.beginPath(); ctx.ellipse(4, sit ? -12 : -6, 6, 7, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1a1a1a'; ctx.beginPath(); ctx.arc(13, sit ? -29 : -19, 1.6, 0, TAU); ctx.fill();
    ctx.restore();
  }
  const AXE_CURSOR = 'url("data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="34" height="34" viewBox="0 0 34 34"><path d="M9 30 L24 9" stroke="#3a2210" stroke-width="5" stroke-linecap="round"/><path d="M9 30 L24 9" stroke="#a8682e" stroke-width="3" stroke-linecap="round"/><path d="M18 5 C25 1 33 7 31 16 L22 12 Z" fill="#d7dde4" stroke="#3c424a" stroke-width="1.4" stroke-linejoin="round"/><path d="M29 9 C30.5 11 31 13.5 31 16" stroke="#fff" stroke-width="1.2" fill="none"/></svg>') + '") 30 12, pointer';
  function meadow(o) {
    const smooth = k => k * k * (3 - 2 * k);
    return {
      replace: true, noFX: true, fps: 30,
      rowBase(S, z) { return lerp(S.h * 0.83, S.h * 0.93 + 6, z); },
      rowScale(S, z) { return lerp(0.36, 1.1, z) * clamp(S.h / 820, 0.6, 1.15); },
      makeTree(S, z, x, seed, grow) {
        const r = seeded(seed), roll = r();
        const kinds = o.pines ? ['pine', 'pine', 'fir', 'fir', 'pine', 'round', 'birch'] : ['round', 'round', 'oak', 'birch', 'poplar', 'pine', 'round', 'oak'];
        const kind = kinds[Math.floor(roll * kinds.length)], hf = 0.75 + r() * 0.65;
        let cols = (kind === 'pine' || kind === 'fir') ? pick(o.pineCols) : pick(o.treeCols);
        if (kind === 'birch') cols = ['#8cc65a', '#5e9a3c', '#c2e486'];
        const tint = r() * 0.25; cols = cols.map(c => mixc(c, r() < 0.5 ? '#c8d84a' : '#1e4a2a', tint));
        const s = this.rowScale(S, z) * (0.85 + r() * 0.3), haze = (1 - z) * (o.pines ? 0.55 : 0.42);
        const sp = treeSprite(kind, s, cols, seed, hf, haze, o.sky[2]);
        return Object.assign(sp, { x, z, s, kind, hf, ph: r() * TAU, hp: Math.round(4 + sp.tw / s * 0.22 + r() * 2), max: 0, grow, hit: 0, notch: 0, side: 1, st: 'stand' });
      },
      init(S) {
        const D = S.data, w = S.w;
        D.rows = (o.rows || [0.2, 0.85]).map(z => ({ z, trees: [] }));
        let seed = o.seed * 100;
        for (const row of D.rows) {
          let x = -40 + rnd(0, 80);
          while (x < w + 40) {
            const tr = this.makeTree(S, row.z, x, ++seed, 1); tr.max = tr.hp;
            row.trees.push(tr);
            x += tr.crownW * (o.dense ? rnd(1.95, 2.6) : rnd(2.4, 5.5)) + (o.dense ? 0 : rnd(0, 60));
          }
        }
        D.seed = seed;
        const nb = Math.round((S.w / 4.5) * S.q);
        D.blades = Array.from({ length: nb }, () => ({ x: rnd(0, S.w), hgt: rnd(14, 34), c: Math.floor(rnd(0, 3)), ph: rnd(0, TAU) }));
        D.flowers = o.flowers ? Array.from({ length: Math.round(40 * S.q) }, () => ({ x: rnd(0, S.w), y: rnd(0, 18), c: pick(['#fff', '#ffd84a', '#ff8fb8', '#c9a0ff']) })) : [];
        D.bfly = o.butterflies ? Array.from({ length: 3 }, (_, i) => ({ x: rnd(0, S.w), y: rnd(0.55, 0.8) * S.h, p: i * 2, c: pick(['#ffb347', '#7ad1ff', '#ff7ab8']) })) : [];
        D.sq = null; D.sqNext = rnd(5, 10);
        D.clouds = makeClouds(S, 4, ['#ffffff', '#e1ebf5'], 0.3);
        D.chips = []; D.leaves = [];
      },
      all(S) { return S.data.rows.flatMap(r => r.trees); },
      // frei? (Kronen dürfen sich in einer Reihe nicht überschneiden)
      free(row, x, cw, self) { return row.trees.every(t => t === self || t.st === 'gone' || Math.abs(t.x - x) > (t.crownW + cw) * 0.92); },
      treeAt(S, x, y) {
        const rows = S.data.rows;
        for (let i = rows.length - 1; i >= 0; i--) {
          const base = this.rowBase(S, rows[i].z);
          for (const tr of rows[i].trees) {
            if (tr.st !== 'stand' || tr.grow < 0.6) continue;
            const H = tr.top * tr.grow, cw = Math.max(tr.tw * 2.2, tr.crownW * 0.8) * tr.grow;
            if (Math.abs(x - tr.x) < cw && y < base + 4 && y > base - H) return tr;
          }
        }
        return null;
      },
      pointer(S, type, p) {
        if (type !== 'down' || !p.bg) return;
        const tr = this.treeAt(S, p.x, p.y), D = S.data;
        if (!tr) return;
        if (!tr.notch) tr.side = p.x < tr.x ? -1 : 1;
        tr.hp--; tr.hit = 0.35; tr.notch = 1 - tr.hp / tr.max;
        const base = this.rowBase(S, tr.z);
        for (let k = 0; k < 9; k++) D.chips.push({ x: tr.x + tr.side * tr.tw, y: base - tr.cut, vx: tr.side * rnd(40, 220), vy: -rnd(60, 240), a: 1, r: rnd(0, 6), c: Math.random() < 0.6 ? '#e9d2a2' : '#7a5230' });
        for (let k = 0; k < 3; k++) D.leaves.push(this.leaf(tr, base));
        const sn = BG.U.sound(); if (sn && sn.noise) sn.noise({ dur: 0.06, vol: 0.14, bus: 'sfx', lowpass: 2200 }); if (sn && sn.tone) sn.tone({ freq: 190, slideTo: 120, dur: 0.07, type: 'triangle', vol: 0.06 });
        if (D.sq && D.sq.tree === tr && D.sq.st === 'sit') D.sq.scare = 0.6;
        if (tr.hp <= 0) this.fell(S, tr);
        return true;
      },
      leaf(tr, base) { return { x: tr.x + rnd(-1, 1) * tr.crownW, y: base - tr.top * rnd(0.55, 0.95), vx: rnd(-20, 20), vy: rnd(10, 40), ph: rnd(0, TAU), a: 1, c: rnd(0, 1) }; },
      fell(S, tr) {
        const D = S.data, row = D.rows.find(r => r.trees.includes(tr));
        // Fallrichtung: zur Kerbe – liegt dort schon ein Stamm, fällt er zur anderen Seite (kein Stapeln)
        const blocked = d => row.trees.some(t => t !== tr && (t.st === 'fall' || t.st === 'lie') && Math.sign(t.x - tr.x) === d && Math.abs(t.x - tr.x) < tr.top * 1.1);
        if (blocked(tr.side) && !blocked(-tr.side)) tr.side = -tr.side;
        tr.st = 'fall'; tr.ang = tr.side * 0.02; tr.av = tr.side * 0.12; tr.bounce = 0; tr.t = 0;
        const sn = BG.U.sound(); if (sn && sn.tone) sn.tone({ freq: 140, slideTo: 60, dur: 1.4, type: 'sawtooth', vol: 0.025 });
        if (D.sq && D.sq.tree === tr && (D.sq.st === 'sit' || D.sq.st === 'up' || D.sq.st === 'down')) this.sqJump(S);
      },
      sqJump(S) {
        const D = S.data, q = D.sq, tr = q.tree, base = this.rowBase(S, tr.z);
        q.st = 'jump'; q.vx = -tr.side * rnd(90, 140); q.vy = -160; q.gy = base;
        q.say = pick(['Hey!! 😠', 'Mein Baum!! 💢', 'Das war MEIN Zuhause!', 'Unerhört! 🌰']);
      },
      updSquirrel(S, dt) {
        const D = S.data, w = S.w;
        D.sqNext -= dt;
        if (!D.sq && D.sqNext < 0) { const d = Math.random() < 0.5 ? 1 : -1; D.sq = { x: d > 0 ? -40 : w + 40, z: 1, d, st: 'walk', t: 0, tree: null }; D.sq.target = this.pickTree(S); }
        const q = D.sq; if (!q) return;
        q.t += dt;
        const sc = this.rowScale(S, q.z) * 0.9;
        if (q.st === 'walk') {
          const tr = q.target;
          if (tr && tr.st === 'stand') {
            const tx = tr.x - q.d * tr.tw * 1.2; q.d = tx > q.x ? 1 : -1;
            q.x += q.d * 130 * sc * dt; q.z += (tr.z - q.z) * Math.min(1, dt * 0.8);
            if (Math.abs(q.x - tx) < 6 && Math.abs(q.z - tr.z) < 0.05) { q.st = 'up'; q.tree = tr; q.h = 0; q.z = tr.z; q.side = -q.d; }
          } else { q.target = null; q.x += q.d * 140 * sc * dt; q.z += (1 - q.z) * Math.min(1, dt); }
        } else if (q.st === 'up' || q.st === 'down') {
          const tr = q.tree, goal = tr.top * tr.grow * 0.5;
          q.h += (q.st === 'up' ? 1 : -1) * 90 * sc * dt;
          if (q.st === 'up' && q.h >= goal) { q.h = goal; q.st = 'sit'; q.t = 0; q.stay = rnd(4, 9); }
          if (q.st === 'down' && q.h <= 0) { q.h = 0; q.st = 'walk'; q.tree = null; q.target = Math.random() < 0.5 ? this.pickTree(S) : null; q.d = Math.random() < 0.5 ? 1 : -1; }
        } else if (q.st === 'sit') { if (q.t > q.stay) q.st = 'down'; if (q.scare > 0) q.scare -= dt; }
        else if (q.st === 'jump') {
          q.vy += 600 * dt; q.x += q.vx * dt; q.h -= q.vy * dt;
          if (q.h <= 0) { q.h = 0; q.st = 'angry'; q.t = 0; const sn = BG.U.sound(); if (sn && sn.tone) [900, 700, 950, 650].forEach((f, i) => sn.tone({ freq: f, dur: 0.06, type: 'square', vol: 0.03, at: sn.now ? sn.now() + i * 0.08 : undefined })); }
        } else if (q.st === 'angry') { if (q.t > 2.8) { q.st = 'flee'; q.d = q.x < w / 2 ? -1 : 1; q.tree = null; } }
        else if (q.st === 'flee') q.x += q.d * 260 * sc * dt;
        if ((q.st === 'walk' || q.st === 'flee') && (q.x < -80 || q.x > w + 80)) { D.sq = null; D.sqNext = rnd(10, 22); }
      },
      pickTree(S) {
        const c = S.data.rows.slice(-2).flatMap(r => r.trees).filter(t => t.st === 'stand' && t.grow >= 1 && t.x > 40 && t.x < S.w - 40);
        return c.length ? pick(c) : null;
      },
      drawSquirrel(S, ctx, z) {
        const q = S.data.sq; if (!q || Math.abs(q.z - z) > 0.12) return false;
        const base = this.rowBase(S, q.z), sc = this.rowScale(S, q.z) * 0.9, t = S.t;
        if (q.st === 'up' || q.st === 'down' || q.st === 'sit') {
          const tr = q.tree, a = tr.st === 'fall' ? tr.ang : this.sway(S, tr);
          const lx = q.side * (tr.tw * tr.grow + 3), ly = -q.h;
          const px = tr.x + lx * Math.cos(a) - ly * Math.sin(a), py = base + lx * Math.sin(a) + ly * Math.cos(a);
          if (q.st === 'sit') { const sh = q.scare > 0 ? Math.sin(t * 60) * 2 : 0; squirrel(ctx, px + sh, py, -q.side, t, true, sc); if (q.scare > 0) this.bubble(ctx, px, py - 50 * sc, '❗'); }
          else { ctx.save(); ctx.translate(px, py); ctx.rotate(a); squirrel(ctx, 0, 0, 1, t * (q.st === 'down' ? -1 : 1), false, sc, q.st === 'up' ? -q.side : -q.side); ctx.restore(); }
        } else {
          const y = base + 2 - (q.h || 0);
          const angry = q.st === 'angry';
          squirrel(ctx, q.x + (angry ? Math.sin(t * 30) * 2 : 0), y - (angry ? Math.abs(Math.sin(t * 9)) * 10 * sc : 0), q.st === 'jump' ? Math.sign(q.vx) || 1 : q.d, t, angry, sc);
          if ((angry || q.st === 'jump') && q.say) this.bubble(ctx, q.x, y - 62 * sc, q.say);
        }
        return true;
      },
      bubble(ctx, x, y, txt) {
        ctx.save(); ctx.font = '700 13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const tw = ctx.measureText(txt).width + 16; ctx.fillStyle = 'rgba(255,255,255,.95)'; BG.U.rr(ctx, x - tw / 2, y - 12, tw, 24, 10); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x - 5, y + 11); ctx.lineTo(x, y + 18); ctx.lineTo(x + 5, y + 11); ctx.fill();
        ctx.fillStyle = '#5a2a10'; ctx.fillText(txt, x, y); ctx.restore();
      },
      wind(t) { const gust = clamp((noise(t * 0.22, 9) - 0.55) / 0.35, 0, 1); return 0.55 + 0.6 * noise(t * 0.12, 3) + 0.6 * smooth(gust); },
      sway(S, tr) { return (Math.sin(S.t * 1.1 + tr.ph) * 0.010 + this.wind(S.t + tr.x * 0.0006) * 0.018) * lerp(0.5, 1, tr.z) * (tr.kind === 'pine' || tr.kind === 'fir' ? 0.6 : 1); },
      cursor(S, x, y) { return this.treeAt(S, x, y) ? AXE_CURSOR : ''; },
      drawTree(S, ctx, tr, base) {
        const dt = S.dt;
        if (tr.st === 'stand' && tr.grow < 1) tr.grow = Math.min(1, tr.grow + dt / 30);
        let a = tr.st === 'stand' ? this.sway(S, tr) : 0;
        if (tr.hit > 0) { tr.hit = Math.max(0, tr.hit - dt); a += Math.sin(tr.hit * 45) * 0.025 * (tr.hit / 0.35); }
        const img = tr.img, W = img.width, H = img.height, cut = tr.cut, g = tr.grow;
        if (tr.st === 'stand') {
          ctx.save(); ctx.translate(tr.x, base); ctx.rotate(a); ctx.scale(g, g); ctx.drawImage(img, -W / 2, -H);
          if (tr.notch > 0) this.drawNotch(ctx, tr);
          ctx.restore(); return;
        }
        // gefällt: Stumpf bleibt stehen, der Stamm kippt um das Scharnier an der Kerbe
        let al = 1;
        if (tr.st === 'fall') {
          tr.t += dt;
          const th = Math.abs(tr.ang), lim = Math.PI / 2 - 0.035;
          tr.av += tr.side * (0.5 + 5.2 * Math.sin(th + 0.04)) / (0.7 + tr.hf * 0.35) * dt;
          tr.ang += tr.av * dt;
          if (Math.abs(tr.ang) >= lim) {
            tr.ang = tr.side * lim;
            if (!tr.bounce) { const sn = BG.U.sound(); if (sn && sn.noise) sn.noise({ dur: 0.6, vol: 0.24 * lerp(0.4, 1, tr.z), bus: 'sfx', lowpass: 260 }); if (BG.shake) BG.shake(3 * tr.z, 260); for (let k = 0; k < 16; k++) S.data.leaves.push(this.leaf({ x: tr.x + tr.side * tr.top * 0.7, crownW: tr.crownW, top: tr.crownW }, base)); this.knock(S, tr); }
            tr.bounce++; tr.av = -tr.av * 0.22;
            if (tr.bounce > 2 || Math.abs(tr.av) < 0.15) { tr.st = 'lie'; tr.t = 0; }
          }
        } else if (tr.st === 'lie') { tr.t += dt; if (tr.t > 6) al = Math.max(0, 1 - (tr.t - 6) / 3); if (al <= 0) { tr.st = 'stump'; tr.t = 0; } }
        else if (tr.st === 'stump') { tr.t += dt; if (tr.t > 25) al = Math.max(0, 1 - (tr.t - 25) / 3); if (tr.t > 28) { tr.st = 'gone'; return; } }
        ctx.save(); ctx.translate(tr.x, base); ctx.scale(g, g);
        ctx.globalAlpha = tr.st === 'stump' ? al : 1;
        ctx.drawImage(img, 0, H - cut, W, cut, -W / 2, -cut, W, cut);   // Stumpf
        ctx.fillStyle = '#e9d2a2'; ctx.beginPath(); ctx.ellipse(0, -cut, tr.tw * 1.02, 2.6 * tr.s, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(150,100,50,.5)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(0, -cut, tr.tw * 0.5, 1.2 * tr.s, 0, 0, TAU); ctx.stroke();
        if (tr.st !== 'stump') {
          const hx = -tr.side * tr.tw * 0.35, hy = -cut;
          ctx.globalAlpha = al; ctx.translate(hx, hy); ctx.rotate(tr.ang); ctx.translate(-hx, -hy);
          ctx.drawImage(img, 0, 0, W, H - cut, -W / 2, -H, W, H - cut);
        }
        ctx.restore(); ctx.globalAlpha = 1;
      },
      drawNotch(ctx, tr) {
        // Fallkerbe: keilförmig, mit hellem frischem Holz, Faser-Linien und Schatten
        const d = tr.tw * 1.65 * Math.min(0.82, tr.notch), x0 = tr.side * tr.tw * 1.0, y0 = -tr.cut, sd = tr.side;
        ctx.fillStyle = '#3a2412'; ctx.beginPath(); ctx.moveTo(x0, y0 - d * 0.62 - 1); ctx.lineTo(x0 - sd * d, y0); ctx.lineTo(x0, y0 + d * 0.22 + 1); ctx.fill();
        const gr = ctx.createLinearGradient(x0, 0, x0 - sd * d, 0); gr.addColorStop(0, '#f3dfb4'); gr.addColorStop(1, '#c9a46a');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x0, y0 - d * 0.6); ctx.lineTo(x0 - sd * d * 0.96, y0); ctx.lineTo(x0, y0 + d * 0.2); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(140,90,40,.55)'; ctx.lineWidth = 0.7;
        for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(x0, y0 - d * 0.6 + k * d * 0.15); ctx.lineTo(x0 - sd * d * (0.96 - k * 0.12), y0 - k * 0.4); ctx.stroke(); }
        ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.moveTo(x0 - sd * d * 0.96, y0); ctx.lineTo(x0, y0 + d * 0.2); ctx.lineTo(x0, y0 + d * 0.06); ctx.fill();
      },
      knock(S, tr) { const row = S.data.rows.find(r => r.trees.includes(tr)); for (const t of row.trees) if (t !== tr && t.st === 'stand' && Math.sign(t.x - tr.x) === tr.side && Math.abs(t.x - tr.x) < tr.top) t.hit = 0.35; },
      regrow(S) {
        // für jeden verschwundenen Baum wächst an einer freien Stelle derselben Reihe ein neuer
        for (const row of S.data.rows) {
          const gone = row.trees.filter(t => t.st === 'gone'); if (!gone.length) continue;
          row.trees = row.trees.filter(t => t.st !== 'gone');
          for (let i = 0; i < gone.length; i++) {
            const nt = this.makeTree(S, row.z, 0, ++S.data.seed, 0.03); nt.max = nt.hp;
            for (let k = 0; k < 40; k++) { const x = rnd(0.03, 0.97) * S.w; if (this.free(row, x, nt.crownW)) { nt.x = x; row.trees.push(nt); break; } }
          }
        }
      },
      draw(S) {
        const { ctx, w, h, t } = S, D = S.data, gy = h * 0.93, dt = Math.min(S.dt, 0.05);
        sky(ctx, w, h, o.sky);
        if (o.sun) ctx.drawImage(glow('rgba(255,245,200,.7)', 128), w * 0.12 - 140, h * 0.12 - 140, 280, 280);
        drawClouds(S, ctx, D.clouds, 0.7);
        if (o.rays) {
          ctx.globalCompositeOperation = 'lighter';
          for (let i = 0; i < 5; i++) {
            const x = w * (0.1 + i * 0.2) + Math.sin(t * 0.1 + i) * 30;
            const g = ctx.createLinearGradient(x, 0, x + 200, h); g.addColorStop(0, 'rgba(255,250,210,.07)'); g.addColorStop(1, 'rgba(255,250,210,0)');
            ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 70, 0); ctx.lineTo(x + 330, h); ctx.lineTo(x + 160, h); ctx.fill();
          }
          ctx.globalCompositeOperation = 'source-over';
        }
        const back = S.cache('back', w, h, g => {
          g.fillStyle = o.hills[0]; ridge(g, w, h * 0.8, h * 0.2, o.seed); g.fill();
          g.fillStyle = o.hills[1]; ridge(g, w, h * 0.86, h * 0.1, o.seed + 4, 1.4); g.fill();
          const fg = g.createLinearGradient(0, h * 0.84, 0, h); fg.addColorStop(0, o.hills[1]); fg.addColorStop(1, o.ground); g.fillStyle = fg; g.fillRect(0, h * 0.845, w, h);
        });
        ctx.drawImage(back, 0, 0, w, h);
        this.updSquirrel(S, dt);
        let sqDrawn = false;
        for (const row of D.rows) {
          const base = this.rowBase(S, row.z);
          for (const tr of row.trees) this.drawTree(S, ctx, tr, base);
          if (!sqDrawn && D.sq && D.sq.z <= row.z + 0.06) sqDrawn = this.drawSquirrel(S, ctx, row.z) || sqDrawn;
        }
        if (D.sq && !sqDrawn) this.drawSquirrel(S, ctx, D.sq.z);
        if (D.rows.some(r => r.trees.some(t => t.st === 'gone'))) this.regrow(S);
        D.chips = D.chips.filter(c => { c.vy += 600 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.r += dt * 8; c.a -= dt * 0.9; if (c.a <= 0 || c.y > h) return false; ctx.save(); ctx.globalAlpha = c.a; ctx.translate(c.x, c.y); ctx.rotate(c.r); ctx.fillStyle = c.c; ctx.fillRect(-3, -1, 6, 2.5); ctx.restore(); return true; });
        D.leaves = D.leaves.filter(l => { l.vy = Math.min(l.vy + 30 * dt, 45); l.x += (l.vx + Math.sin(t * 3 + l.ph) * 25) * dt; l.y += l.vy * dt; if (l.y > gy) l.a -= dt; if (l.a <= 0) return false; ctx.save(); ctx.globalAlpha = l.a; ctx.translate(l.x, l.y); ctx.rotate(Math.sin(t * 4 + l.ph)); ctx.fillStyle = l.c < 0.5 ? o.grass[1] : o.grass[0]; ctx.beginPath(); ctx.ellipse(0, 0, 4, 2, 0, 0, TAU); ctx.fill(); ctx.restore(); return true; });
        if (D.leaves.length > 200) D.leaves.splice(0, D.leaves.length - 200);
        ctx.fillStyle = o.ground; ctx.fillRect(0, gy + 6, w, h - gy);
        const wind = this.wind(t);
        for (let c = 0; c < 3; c++) {
          ctx.strokeStyle = o.grass[c]; ctx.lineWidth = 2; ctx.beginPath();
          for (const b of D.blades) {
            if (b.c !== c) continue;
            const bend = (wind * 6 + Math.sin(t * 2.2 + b.ph + b.x * 0.01) * 4) * (b.hgt / 30);
            ctx.moveTo(b.x, h); ctx.quadraticCurveTo(b.x + bend * 0.3, h - b.hgt * 0.6, b.x + bend, h - b.hgt);
          }
          ctx.stroke();
        }
        for (const f of D.flowers) { ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x + Math.sin(t * 2 + f.x) * 2, h - 10 - f.y, 3, 0, TAU); ctx.fill(); }
        for (const b of D.bfly) {
          b.x += (Math.sin(t * 0.4 + b.p) * 40 + 15) * dt; b.y += Math.cos(t * 0.9 + b.p) * 0.5;
          if (b.x > w + 30) b.x = -30;
          const f = Math.abs(Math.sin(t * 14 + b.p));
          ctx.fillStyle = b.c;
          ctx.beginPath(); ctx.ellipse(b.x - 5 * f, b.y, 6 * f + 1, 8, -0.4, 0, TAU); ctx.ellipse(b.x + 5 * f, b.y, 6 * f + 1, 8, 0.4, 0, TAU); ctx.fill();
          ctx.fillStyle = '#333'; ctx.fillRect(b.x - 1, b.y - 6, 2, 12);
        }
      },
      resize(S) { this.init(S); }
    };
  }
  BG.register('nature', meadow({ seed: 3, sky: ['#7cc4ff', '#cfeeff', '#eaf8e6'], sun: true, hills: ['#a8d88f', '#8cc873'], ground: '#6fb456', grass: ['#5aa845', '#78bd5f', '#4a9038'],
    rows: [0.25, 0.75, 1], treeCols: [['#3f8f3a', '#2f6f2a', '#66b85a'], ['#4aa043', '#357a30', '#7cc46a'], ['#5a9a3a', '#3e7a28', '#8cc65a']], pineCols: [['#2f6b3a', '#204a28', '#4a8f55']], flowers: true, butterflies: true }));
  BG.register('wald', meadow({ seed: 8, sky: ['#9fd0c0', '#dff0d8', '#c8e2b8'], rays: true, pines: true, dense: true, hills: ['#7aa874', '#5f9058'], ground: '#3f6f34', grass: ['#3a6a2e', '#4f8a3c', '#2f5a25'],
    rows: [0, 0.18, 0.38, 0.6, 0.82, 1], treeCols: [['#3a7a34', '#285a24', '#5a9a4a']], pineCols: [['#2f6b3a', '#1f4a26', '#4a8f55'], ['#245a30', '#173f20', '#3a7a44'], ['#2a6438', '#1a4424', '#44875a']], flowers: false, butterflies: false }));

  // =====================================================================
  // OZEAN – Wellen mit Schaumkronen, Boot (anklickbar: sinkt!), Wal, Möwen
  // TIEFSEE – Quallen, Anglerfisch, versunkene Boote (die letzten 3)
  // =====================================================================
  const HULLS = ['#7a4a2a', '#2f5f9a', '#a83a3a', '#2f7a5a', '#6a4a8a'];
  const SAILS = ['#ffffff', '#ffe7c2', '#ffd0d0', '#d6f0ff'];
  function waveY(S, x, i) {
    const t = S.t, base = S.h * (0.66 + i * 0.07), A = 10 - i * 1.6;
    return base + A * Math.sin(x * 0.012 - t * (1.1 + i * 0.2) + i) + A * 0.6 * Math.sin(x * 0.027 + t * 0.7 + i * 2) + A * 0.3 * Math.sin(x * 0.05 - t * 1.9);
  }
  function drawBoat(ctx, b, t) {
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot); ctx.scale(b.dir * b.s, b.s);
    const fl = Math.sin(t * 6) * 3;
    if (b.kind === 'war') {
      // Kriegsschiff: lang, grau, Geschütztürme, Radarmast
      ctx.fillStyle = '#5b646e';
      ctx.beginPath(); ctx.moveTo(-96, -8); ctx.lineTo(104, -8); ctx.lineTo(88, 12); ctx.lineTo(-86, 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3f474f'; ctx.fillRect(-90, 4, 180, 8);
      ctx.fillStyle = '#717b86'; ctx.fillRect(-40, -30, 50, 22); ctx.fillRect(-22, -46, 22, 16);
      ctx.fillStyle = '#2a3036'; for (let i = 0; i < 5; i++) ctx.fillRect(-36 + i * 9, -25, 5, 4);
      ctx.strokeStyle = '#3f474f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-11, -46); ctx.lineTo(-11, -70); ctx.moveTo(-20, -62); ctx.lineTo(-2, -62); ctx.stroke();
      ctx.save(); ctx.translate(-11, -70); ctx.rotate(t * 2); ctx.fillStyle = '#9aa4ae'; ctx.fillRect(-8, -1.5, 16, 3); ctx.restore();
      for (const tx of [40, 66, -66]) { ctx.fillStyle = '#6a737d'; ctx.beginPath(); ctx.ellipse(tx, -10, 11, 6, 0, Math.PI, TAU); ctx.fill(); ctx.strokeStyle = '#4a525a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(tx, -12); ctx.lineTo(tx + (tx > 0 ? 18 : -18), -15); ctx.stroke(); }
      ctx.fillStyle = '#e5484d'; ctx.fillRect(-12, -78, 9, 5);
    } else if (b.kind === 'yacht') {
      // Luxusyacht: weiß, schnittig, getönte Fenster
      ctx.fillStyle = '#fbfdff';
      ctx.beginPath(); ctx.moveTo(-70, -10); ctx.lineTo(78, -10); ctx.quadraticCurveTo(70, 10, 50, 12); ctx.lineTo(-62, 12); ctx.quadraticCurveTo(-72, 4, -70, -10); ctx.fill();
      ctx.fillStyle = '#1f3d5c'; ctx.fillRect(-64, 2, 126, 3);
      ctx.fillStyle = '#eef3f8'; ctx.beginPath(); ctx.moveTo(-48, -10); ctx.lineTo(-44, -28); ctx.lineTo(30, -28); ctx.lineTo(52, -10); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-34, -28); ctx.lineTo(-30, -42); ctx.lineTo(8, -42); ctx.lineTo(22, -28); ctx.fill();
      ctx.fillStyle = '#28435e'; ctx.beginPath(); ctx.moveTo(-40, -15); ctx.lineTo(-38, -24); ctx.lineTo(30, -24); ctx.lineTo(42, -15); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-26, -31); ctx.lineTo(-24, -38); ctx.lineTo(6, -38); ctx.lineTo(14, -31); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-30, -23, 40, 2);
      ctx.strokeStyle = '#c9d2db'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-10, -42); ctx.lineTo(-10, -56); ctx.stroke();
    } else if (b.kind === 'cruise') {
      // Kreuzfahrtschiff: riesig, viele Fensterreihen, roter Schornstein
      ctx.fillStyle = '#1d3f6e';
      ctx.beginPath(); ctx.moveTo(-150, -4); ctx.lineTo(168, -4); ctx.quadraticCurveTo(160, 14, 140, 16); ctx.lineTo(-140, 16); ctx.quadraticCurveTo(-152, 10, -150, -4); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(-146, -4); ctx.lineTo(-140, -44); ctx.lineTo(140, -44); ctx.lineTo(164, -4); ctx.fill();
      ctx.fillRect(-120, -62, 230, 18); ctx.fillRect(-90, -76, 160, 14);
      ctx.fillStyle = '#2a5d9a';
      for (let r = 0; r < 4; r++) for (let x = -132 + r * 4; x < 150 - r * 6; x += 8) ctx.fillRect(x, -12 - r * 9, 4, 3);
      for (let x = -112; x < 104; x += 8) ctx.fillRect(x, -56, 5, 4);
      for (let x = -84; x < 64; x += 9) ctx.fillRect(x, -71, 5, 3);
      ctx.fillStyle = '#c8202a'; ctx.beginPath(); ctx.moveTo(10, -76); ctx.lineTo(16, -104); ctx.lineTo(44, -104); ctx.lineTo(42, -76); ctx.fill();
      ctx.fillStyle = '#1a1a1a'; ctx.fillRect(15, -106, 30, 4);
      ctx.fillStyle = 'rgba(255,255,255,.5)'; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(30 + k * 10 + Math.sin(t + k) * 3, -114 - k * 9, 5 + k * 2, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#4fc3f7'; ctx.fillRect(-60, -46, 26, 2);
    } else {
      ctx.fillStyle = b.hull;
      ctx.beginPath(); ctx.moveTo(-46, -6); ctx.lineTo(48, -6); ctx.quadraticCurveTo(40, 14, 26, 16); ctx.lineTo(-30, 16); ctx.quadraticCurveTo(-42, 12, -46, -6); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(-42, -4, 88, 3);
      ctx.fillStyle = '#5a3a20'; ctx.fillRect(-2, -86, 4, 82);
      ctx.fillStyle = b.sail; ctx.beginPath(); ctx.moveTo(3, -82); ctx.quadraticCurveTo(30 + fl, -48, 40, -12); ctx.lineTo(3, -12); ctx.fill();
      ctx.fillStyle = b.sail2; ctx.beginPath(); ctx.moveTo(-3, -70); ctx.quadraticCurveTo(-22 + fl, -40, -32, -12); ctx.lineTo(-3, -12); ctx.fill();
      ctx.fillStyle = '#e5484d'; ctx.beginPath(); ctx.moveTo(2, -86); ctx.lineTo(18, -82 + fl * 0.5); ctx.lineTo(2, -78); ctx.fill();
    }
    ctx.restore();
  }
  // Rettungsring liegt flach auf dem Wasser (perspektivische Ellipse) – hintere / vordere Hälfte getrennt
  function lifeRingHalf(ctx, x, y, r, front) {
    const a0 = front ? 0 : Math.PI, n = 6;
    for (let k = 0; k < n; k++) {
      ctx.strokeStyle = k % 2 ? '#ffffff' : '#e5484d'; ctx.lineWidth = r * 0.42;
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.34, 0, a0 + k * Math.PI / n, a0 + (k + 1) * Math.PI / n + 0.02); ctx.stroke();
    }
  }
  function lifeRing(ctx, x, y, r) {
    for (let k = 0; k < 8; k++) { ctx.strokeStyle = k % 2 ? '#fff' : '#e5484d'; ctx.lineWidth = r * 0.45; ctx.beginPath(); ctx.arc(x, y, r, k * TAU / 8, (k + 1) * TAU / 8); ctx.stroke(); }
  }
  // Matrose: mode 'fall' (fliegt mit Ring), 'swim' (Oberkörper bis zur Hüfte, Ring flach am Wasser), 'stand' (an Land, winkt ab und zu)
  function sailor(ctx, x, y, s, t, mode, dir = 1, ph = 0) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s * dir, s);
    if (mode === 'swim') lifeRingHalf(ctx, 0, 0, 11, false);
    const skin = '#f2c79a', navy = '#1d3a6a';
    if (mode !== 'swim') {
      const step = mode === 'stand' ? 0 : Math.sin(t * 9 + ph) * 3;
      ctx.strokeStyle = navy; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-2, -2); ctx.lineTo(-4 - step, 14); ctx.moveTo(2, -2); ctx.lineTo(4 + step, 14); ctx.stroke();
    }
    // Rumpf (beim Schwimmen bis zur Wasserlinie – Hüfte sitzt im Ring)
    const tb = mode === 'swim' ? 2 : 0;
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(-6, tb); ctx.lineTo(-6.5, -14); ctx.quadraticCurveTo(0, -18, 6.5, -14); ctx.lineTo(6, tb); ctx.fill();
    ctx.fillStyle = navy; ctx.fillRect(-6.5, -15, 13, 3.5);
    ctx.strokeStyle = 'rgba(29,58,106,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-6, -7); ctx.lineTo(6, -7); ctx.stroke();
    let la, ra;
    if (mode === 'swim') { la = Math.sin(t * 5 + ph) * 0.6 + 0.3; ra = -Math.sin(t * 5 + ph) * 0.6 + 0.3; }
    else if (mode === 'fall') { la = -2.2; ra = -2.4; }
    else { const wv = (Math.sin(t * 0.7 + ph) > 0.6); la = 0.25; ra = wv ? -2.3 + Math.sin(t * 10) * 0.35 : -0.25; }
    ctx.strokeStyle = skin; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-5.5, -12); ctx.lineTo(-5.5 + Math.sin(-la - 0.4) * -10, -12 + Math.cos(la) * 10);
    ctx.moveTo(5.5, -12); ctx.lineTo(5.5 + Math.sin(-ra + 0.4) * 10, -12 + Math.cos(ra) * 10); ctx.stroke();
    ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(0, -22, 6, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2a1d14'; ctx.beginPath(); ctx.arc(2.2, -23, 0.9, 0, TAU); ctx.arc(-1.8, -23, 0.9, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#a0583a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0.3, -20.5, 2, 0.3, Math.PI - 0.3); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(0, -28, 7.5, 2.6, 0, 0, TAU); ctx.fill(); ctx.fillRect(-5, -32, 10, 4); ctx.fillStyle = navy; ctx.fillRect(-5, -29.5, 10, 1.6);
    if (mode === 'swim') lifeRingHalf(ctx, 0, 0, 11, true);
    if (mode === 'fall') lifeRing(ctx, 0, -6, 9);
    ctx.restore();
  }
  // Seltenheit: meist Segelboote; selten Kriegsschiff / Yacht; extrem selten Kreuzfahrtschiff (≈ alle paar Stunden)
  const BOATS = { sail: { len: 50, hgt: 95, crew: 1, v: [14, 22] }, war: { len: 100, hgt: 80, crew: 3, v: [16, 24] }, yacht: { len: 76, hgt: 58, crew: 2, v: [24, 34] }, cruise: { len: 165, hgt: 118, crew: 4, v: [9, 13] } };
  function newBoat(S, enter = true) {
    const dir = Math.random() < 0.5 ? 1 : -1, r = Math.random();
    const kind = r < 0.0025 ? 'cruise' : r < 0.022 ? 'war' : r < 0.042 ? 'yacht' : 'sail';
    const B = BOATS[kind], s = S.w < 700 ? 0.7 : 1;
    return { kind, len: B.len, hgt: B.hgt, crew: B.crew, x: enter ? (dir > 0 ? -B.len * s - 40 : S.w + B.len * s + 40) : rnd(0.3, 0.85) * S.w, dir, v: rnd(B.v[0], B.v[1]), s, hull: pick(HULLS), sail: pick(SAILS), sail2: pick(SAILS), y: 0, rot: 0, state: 'sail', k: 0 };
  }
  function boatHit(b, x, y) { return b && b.state === 'sail' && Math.abs(x - b.x) < b.len * b.s && y > b.y - b.hgt * b.s && y < b.y + 20; }
  // Springender Fisch / Delfin
  function drawLeaper(ctx, f) {
    const ang = Math.atan2(f.vy, f.vx);
    ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(ang); if (f.vx < 0) ctx.scale(1, -1);
    const L = f.L;
    if (f.dolphin) {
      const g = ctx.createLinearGradient(0, -L * 0.2, 0, L * 0.2); g.addColorStop(0, '#5f7f9a'); g.addColorStop(0.55, '#8fb0c8'); g.addColorStop(1, '#e8f0f5');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(L * 0.62, 0.02 * L);
      ctx.quadraticCurveTo(L * 0.5, -L * 0.04, L * 0.42, -L * 0.07); ctx.quadraticCurveTo(L * 0.1, -L * 0.2, -L * 0.3, -L * 0.08);
      ctx.quadraticCurveTo(-L * 0.45, -L * 0.03, -L * 0.52, 0); ctx.quadraticCurveTo(-L * 0.4, L * 0.07, -L * 0.1, L * 0.12);
      ctx.quadraticCurveTo(L * 0.3, L * 0.12, L * 0.62, 0.02 * L); ctx.fill();
      ctx.fillStyle = '#5f7f9a';
      ctx.beginPath(); ctx.moveTo(L * 0.02, -L * 0.16); ctx.quadraticCurveTo(-L * 0.06, -L * 0.32, -L * 0.14, -L * 0.3); ctx.quadraticCurveTo(-L * 0.1, -L * 0.2, -L * 0.14, -L * 0.13); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-L * 0.5, 0); ctx.lineTo(-L * 0.66, -L * 0.12); ctx.quadraticCurveTo(-L * 0.6, 0, -L * 0.66, L * 0.12); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(L * 0.18, L * 0.1); ctx.lineTo(L * 0.06, L * 0.22); ctx.lineTo(L * 0.02, L * 0.11); ctx.fill();
      ctx.fillStyle = '#1a2530'; ctx.beginPath(); ctx.arc(L * 0.38, -L * 0.03, L * 0.018, 0, TAU); ctx.fill();
    } else {
      const g = ctx.createLinearGradient(0, -L * 0.2, 0, L * 0.2); g.addColorStop(0, f.c1); g.addColorStop(1, f.c2);
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, L * 0.5, L * 0.2, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-L * 0.42, 0); ctx.lineTo(-L * 0.72, -L * 0.2); ctx.lineTo(-L * 0.64, 0); ctx.lineTo(-L * 0.72, L * 0.2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.ellipse(L * 0.05, -L * 0.06, L * 0.3, L * 0.05, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#10202a'; ctx.beginPath(); ctx.arc(L * 0.3, -L * 0.04, L * 0.045, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  // Wal mit Kopf, Flosse und Fluke (taucht weich auf, bläst, taucht mit gehobener Schwanzflosse ab)
  function drawWhale(ctx, wh, x, y, up) {
    ctx.save(); ctx.translate(x, y); ctx.scale(wh.dir, 1);
    const g = ctx.createLinearGradient(0, -34, 0, 16); g.addColorStop(0, '#3e5366'); g.addColorStop(0.7, '#2b3b4b'); g.addColorStop(1, '#1f2c38');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(110, 4); ctx.quadraticCurveTo(108, -30, 60, -34); ctx.quadraticCurveTo(-20, -38, -80, -18); ctx.quadraticCurveTo(-120, -6, -130, 4); ctx.lineTo(110, 4); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.ellipse(20, -28, 60, 5, -0.03, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2b3b4b'; ctx.beginPath(); ctx.moveTo(-40, -26); ctx.quadraticCurveTo(-52, -44, -64, -44); ctx.quadraticCurveTo(-58, -32, -60, -22); ctx.fill();
    ctx.fillStyle = '#0d151c'; ctx.beginPath(); ctx.arc(84, -12, 2.6, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(10,20,28,.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(108, -4); ctx.quadraticCurveTo(90, -2, 70, -6); ctx.stroke();
    ctx.fillStyle = '#16212b'; ctx.beginPath(); ctx.ellipse(70, -33, 4, 1.6, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function drawFluke(ctx, x, y, dir, k) {
    ctx.save(); ctx.translate(x, y); ctx.scale(dir * (0.8 + k * 0.2), k);
    ctx.fillStyle = '#2b3b4b';
    ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-4, -40); ctx.quadraticCurveTo(-30, -44, -48, -62); ctx.quadraticCurveTo(-20, -66, 0, -50);
    ctx.quadraticCurveTo(20, -66, 48, -62); ctx.quadraticCurveTo(30, -44, 4, -40); ctx.lineTo(6, 0); ctx.fill();
    ctx.restore();
  }
  BG.register('ocean', {
    replace: true, noFX: false, fps: 30,
    init(S) {
      S.data.clouds = makeClouds(S, 5, ['#ffffff', '#dbe9f6'], 0.32);
      if (!S.data.boat) S.data.boat = newBoat(S, false);
      S.data.foam = []; S.data.bub = []; S.data.whale = null; S.data.wNext = rnd(20, 40); S.data.gull = [];
      S.data.sailors = S.data.sailors || []; S.data.leap = []; S.data.lNext = rnd(4, 9);
      S.data.isl = { x: S.w < 700 ? S.w * 0.18 : S.w * 0.1, r: S.w < 700 ? 70 : 110 };
      S.data.palms = [-0.45, 0, 0.42].map((d, i) => ({ d, s: [0.85, 1, 0.75][i], hp: 4, grow: 1, lean: [-0.12, 0.05, 0.18][i] }));
      S.data.chips = [];
    },
    palmAt(S, x, y) {
      const I = S.data.isl, gy = S.h * 0.6 - 6;
      for (const pm of S.data.palms) {
        if (pm.fall !== undefined || pm.grow < 0.6) continue;
        const px = I.x + pm.d * I.r, H = 95 * pm.s * pm.grow;
        if (Math.abs(x - px) < 26 * pm.s && y < gy && y > gy - H) return pm;
      }
      return null;
    },
    pointer(S, type, p) {
      const pm = type === 'down' && p.bg ? this.palmAt(S, p.x, p.y) : null;
      if (pm) {
        pm.hp--; pm.hit = 0.25;
        const px = S.data.isl.x + pm.d * S.data.isl.r;
        for (let k = 0; k < 6; k++) S.data.chips.push({ x: px, y: p.y, vx: rnd(-140, 140), vy: -rnd(60, 200), a: 1 });
        const sn = BG.U.sound(); if (sn && sn.noise) sn.noise({ dur: 0.07, vol: 0.12, bus: 'sfx', lowpass: 1800 });
        if (pm.hp <= 0) { pm.fall = 0; pm.fdir = p.x < px ? 1 : -1; S.data.palms.push({ d: rnd(-0.5, 0.5), s: rnd(0.7, 1), hp: 4, grow: 0.02, lean: rnd(-0.15, 0.15) }); }
        return true;
      }
      const b = S.data.boat;
      if (type === 'down' && p.bg && boatHit(b, p.x, p.y)) {
        b.state = 'sink'; b.k = 0;
        for (let i = 0; i < b.crew; i++) S.data.sailors.push({ st: 'fall', x: b.x + rnd(-0.6, 0.6) * b.len * b.s, y: b.y - 20 - rnd(0, 30) * b.s, vx: -b.dir * rnd(40, 90), vy: -rnd(140, 220), z: 1, ph: rnd(0, 6), dir: 1, t0: 0 });
        if (S.data.sailors.length > 9) S.data.sailors.splice(0, S.data.sailors.length - 9);
        const snd = BG.U.sound(); if (snd && snd.noise) snd.noise({ dur: 0.6, vol: 0.15, bus: 'sfx', lowpass: 600 });
        return true;
      }
    },
    cursor(S, x, y) { if (this.palmAt(S, x, y)) return 'pointer'; return boatHit(S.data.boat, x, y) ? 'pointer' : ''; },
    updSailors(S, ctx, dt, t) {
      const I = S.data.isl, h = S.h, iy = h * 0.6;
      const onIsl = S.data.sailors.filter(s => s.st === 'land');
      for (const sl of S.data.sailors) {
        if (sl.st === 'fall') {
          sl.vy += 380 * dt; sl.x += sl.vx * dt; sl.y += sl.vy * dt;
          const wy = waveY(S, sl.x, 1);
          if (sl.y > wy - 4 && sl.vy > 0) { sl.st = 'swim'; for (let k = 0; k < 14; k++) S.data.foam.push({ x: sl.x, y: wy, vx: rnd(-60, 60), vy: -rnd(40, 120), a: 1 }); }
          sailor(ctx, sl.x, sl.y, 1, t, 'fall', 1, sl.ph);
        } else if (sl.st === 'swim') {
          // schwimmt zur Insel: in die Tiefe (z: 1 → 0) und seitlich zum Strand
          const edge = sl.x > I.x ? I.x + I.r * 0.85 : I.x - I.r * 0.85;
          const dx = edge - sl.x; sl.dir = Math.sign(dx) || 1;
          sl.x += Math.sign(dx) * Math.min(Math.abs(dx), (14 + 14 * sl.z) * dt);
          sl.z = Math.max(0, sl.z - dt * 0.03 * Math.max(0.3, 1 - Math.abs(dx) / S.w));
          if (Math.abs(dx) < 4) sl.z = Math.max(0, sl.z - dt * 0.12);
          const yFar = iy + 6 + Math.sin(t * 1.6 + sl.ph) * 1.5, y = yFar + (waveY(S, sl.x, 1) - yFar) * sl.z;
          sailor(ctx, sl.x, y - 1, 0.5 + 0.5 * sl.z, t, 'swim', sl.dir, sl.ph);
          if (sl.z <= 0.01 && Math.abs(dx) < 4) { sl.st = 'land'; const slot = S.data.sailors.filter(o => o.st === 'land').length; sl.tx = I.x + ((slot * 3) % 5 - 2) * 0.28 * I.r; sl.x = edge; }
        } else {
          // an Land: läuft an einen Platz, steht, winkt
          const dx = sl.tx - sl.x; if (Math.abs(dx) > 1) { sl.x += Math.sign(dx) * 12 * dt; sl.dir = Math.sign(dx); }
          const rel = (sl.x - I.x) / I.r, gy = iy + 2 - 16 * Math.sqrt(Math.max(0, 1 - rel * rel)) * 0.7;
          sl.t0 += dt; if (onIsl.length > 4 && onIsl[0] === sl) sl.fade = (sl.fade || 1) - dt * 0.2;
          ctx.globalAlpha = Math.max(0, sl.fade ?? 1);
          sailor(ctx, sl.x, gy - 7, 0.5, t, Math.abs(dx) > 1 ? 'walk' : 'stand', sl.dir, sl.ph);
          ctx.globalAlpha = 1;
        }
      }
      S.data.sailors = S.data.sailors.filter(s => (s.fade ?? 1) > 0);
    },
    draw(S) {
      const { ctx, w, h, t } = S, dt = Math.min(S.dt, 0.05);
      sky(ctx, w, h, ['#5aa9e6', '#a9dcf7', '#e3f5ff']);
      ctx.drawImage(glow('rgba(255,248,210,.8)', 128), w * 0.8 - 110, h * 0.12 - 110, 220, 220);
      ctx.fillStyle = '#fffbe6'; ctx.beginPath(); ctx.arc(w * 0.8, h * 0.12, 30, 0, TAU); ctx.fill();
      drawClouds(S, ctx, S.data.clouds, 0.6);
      if (Math.random() < 0.004 && S.data.gull.length < 3) S.data.gull.push({ x: -40, y: rnd(0.08, 0.35) * h, v: rnd(35, 60), p: rnd(0, 6) });
      ctx.strokeStyle = '#2c4a66'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      S.data.gull = S.data.gull.filter(g => { g.x += g.v * dt; const f = Math.sin(t * 6 + g.p) * 6; ctx.beginPath(); ctx.moveTo(g.x - 14, g.y - f); ctx.quadraticCurveTo(g.x - 6, g.y - 8, g.x, g.y); ctx.quadraticCurveTo(g.x + 6, g.y - 8, g.x + 14, g.y - f); ctx.stroke(); return g.x < w + 40; });
      const hz = ctx.createLinearGradient(0, h * 0.6, 0, h); hz.addColorStop(0, '#6db5e0'); hz.addColorStop(0.15, '#4a9fd6'); hz.addColorStop(1, '#2a7fbe');
      ctx.fillStyle = hz; ctx.fillRect(0, h * 0.6, w, h);
      const I = S.data.isl, iy = h * 0.6;
      ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(I.x, iy + 3, I.r + 6 + Math.sin(t * 1.5) * 2, 4, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#e8cf92'; ctx.beginPath(); ctx.ellipse(I.x, iy + 2, I.r, 16, 0, Math.PI, TAU); ctx.fill();
      ctx.fillStyle = '#d4b878'; ctx.beginPath(); ctx.ellipse(I.x + I.r * 0.2, iy + 2, I.r * 0.6, 8, 0, Math.PI, TAU); ctx.fill();
      for (const pm of S.data.palms) {
        if (pm.grow < 1) pm.grow = Math.min(1, pm.grow + dt / 25);
        let a = pm.lean + Math.sin(t * 1.4 + pm.d * 5) * 0.03, al = 1;
        if (pm.hit > 0) { pm.hit -= dt; a += Math.sin(pm.hit * 60) * 0.05; }
        if (pm.fall !== undefined) { pm.fall += dt; const k = Math.min(1, pm.fall / 1); a = pm.lean + pm.fdir * 1.45 * k * k; if (pm.fall > 4) al = Math.max(0, 1 - (pm.fall - 4) / 10); }
        if (al <= 0) { pm.dead = true; continue; }
        const px = I.x + pm.d * I.r, sc = pm.s * pm.grow;
        ctx.save(); ctx.globalAlpha = al; ctx.translate(px, iy - 6); ctx.rotate(a); ctx.scale(sc, sc);
        ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(8, -50, 2, -92); ctx.stroke();
        ctx.strokeStyle = '#6e4c2a'; ctx.lineWidth = 1.5; for (let y = -10; y > -88; y -= 9) { ctx.beginPath(); ctx.moveTo(-3, y); ctx.lineTo(6, y - 2); ctx.stroke(); }
        for (let k = 0; k < 7; k++) {
          const an = -Math.PI / 2 + (k - 3) * 0.55 + Math.sin(t * 2 + k) * 0.05;
          ctx.fillStyle = k % 2 ? '#2f8a3a' : '#3ea64a'; ctx.beginPath(); ctx.moveTo(2, -92);
          ctx.quadraticCurveTo(2 + Math.cos(an) * 30, -92 + Math.sin(an) * 24 - 14, 2 + Math.cos(an) * 56, -92 + Math.sin(an) * 14 + 26);
          ctx.quadraticCurveTo(2 + Math.cos(an) * 26, -92 + Math.sin(an) * 20, 2, -88); ctx.fill();
        }
        ctx.fillStyle = '#6b4a22'; ctx.beginPath(); ctx.arc(-3, -88, 4, 0, TAU); ctx.arc(5, -86, 4, 0, TAU); ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      if (S.data.palms.some(p => p.dead)) S.data.palms = S.data.palms.filter(p => !p.dead);
      S.data.chips = S.data.chips.filter(c => { c.vy += 500 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.a -= dt; if (c.a <= 0) return false; ctx.globalAlpha = c.a; ctx.fillStyle = '#c9a06a'; ctx.fillRect(c.x, c.y, 4, 2); return true; });
      ctx.globalAlpha = 1;
      // Wal: kommt weich aus der Tiefe (unter Wellenlage 1 verborgen), bläst, taucht mit Fluke ab
      S.data.wNext -= dt;
      if (!S.data.whale && S.data.wNext < 0) S.data.whale = { x: rnd(0.3, 0.8) * w, k: 0, dir: Math.random() < 0.5 ? 1 : -1, sp: [] };
      const wh = S.data.whale;
      // Springende Fische & Delfine
      S.data.lNext -= dt;
      if (S.data.lNext < 0) {
        const dol = Math.random() < 0.3, n = dol ? (Math.random() < 0.5 ? 2 : 3) : 1, dir = Math.random() < 0.5 ? 1 : -1, x0 = rnd(0.25, 0.9) * w, lay = dol ? 1 : 2;
        for (let i = 0; i < n; i++) S.data.leap.push({ dolphin: dol, lay, x: x0 - dir * i * 46, y: waveY(S, x0, lay) + 10, vx: dir * (dol ? rnd(120, 150) : rnd(70, 110)), vy: -(dol ? rnd(260, 300) : rnd(200, 260)), L: dol ? rnd(60, 74) : rnd(16, 24), wait: i * 0.35, out: false, c1: pick(['#5f8fb0', '#c0a060', '#7aa0c0']), c2: '#e8f2f8' });
        S.data.lNext = rnd(5, 12);
      }
      const step = 6;
      const layers = [['#3c8fca', 0], ['#2f7fbe', 1], ['#226bab', 2], ['#175a96', 3]];
      layers.forEach(([col, i]) => {
        if (i === 1 && wh) {
          wh.k += dt / 12;
          const k = Math.min(1, wh.k), base = waveY(S, wh.x, 1) + 18;
          const surf = k < 0.15 ? k / 0.15 : k < 0.65 ? 1 : Math.max(0, 1 - (k - 0.65) / 0.2);
          const e = surf * surf * (3 - 2 * surf);
          wh.x += wh.dir * 10 * dt;
          drawWhale(ctx, wh, wh.x, base + 40 - e * 44, e);
          if (k > 0.25 && k < 0.45 && Math.random() < 0.7) wh.sp.push({ x: wh.x + wh.dir * 70 + rnd(-4, 4), y: base - 32, vy: -rnd(110, 170), vx: rnd(-20, 20), a: 1 });
          if (k > 0.72 && k < 0.98) { const fk = Math.sin((k - 0.72) / 0.26 * Math.PI); drawFluke(ctx, wh.x - wh.dir * 120, base + 6, wh.dir, fk); if (Math.random() < 0.3) wh.sp.push({ x: wh.x - wh.dir * 120 + rnd(-30, 30), y: base - 50 * fk, vy: rnd(0, 40), vx: rnd(-10, 10), a: 0.8 }); }
          if (wh.k > 1.05) { S.data.whale = null; S.data.wNext = rnd(40, 80); }
        }
        // Springer gehören hinter ihre Wellenlage (tauchen aus ihr auf)
        for (const f of S.data.leap) {
          if (f.lay !== i) continue;
          if (f.wait > 0) { f.wait -= dt; continue; }
          f.vy += 420 * dt; f.x += f.vx * dt; f.y += f.vy * dt;
          const wy = waveY(S, f.x, i);
          if (!f.out && f.y < wy) { f.out = true; for (let k = 0; k < 10; k++) S.data.foam.push({ x: f.x, y: wy, vx: rnd(-50, 50), vy: -rnd(40, 120), a: 0.9 }); }
          if (f.out && f.vy > 0 && f.y > wy + 4 && !f.done) { f.done = true; for (let k = 0; k < 14; k++) S.data.foam.push({ x: f.x, y: wy, vx: rnd(-70, 70), vy: -rnd(60, 160), a: 1 }); }
          if (f.y > wy + 50 && f.vy > 0) f.gone = true;
          drawLeaper(ctx, f);
        }
        ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, h);
        for (let x = 0; x <= w + step; x += step) ctx.lineTo(x, waveY(S, x, i));
        ctx.lineTo(w, h); ctx.fill();
        if (i < 3) {
          ctx.fillStyle = `rgba(255,255,255,${0.55 - i * 0.12})`;
          for (let x = 0; x <= w; x += step) {
            const y0 = waveY(S, x - step, i), y1 = waveY(S, x, i), y2 = waveY(S, x + step, i);
            if (y1 < y0 && y1 <= y2) { for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(x + rnd(-10, 10), y1 + rnd(0, 4), rnd(1, 3), 0, TAU); ctx.fill(); } }
          }
        }
        if (i === 1) {
          const b = S.data.boat;
          if (b) {
            const y = waveY(S, b.x, 1), y2 = waveY(S, b.x + 10, 1);
            if (b.state === 'sail') {
              b.x += b.dir * b.v * dt; b.y = y - 4; b.rot = Math.atan2(y2 - y, 10) * (b.kind === 'sail' ? 0.8 : 0.35);
              // hinausgesegelt → das nächste Schiff kommt (so kann irgendwann auch ein seltenes auftauchen)
              if (b.x < -b.len * b.s - 60 || b.x > w + b.len * b.s + 60) S.data.boat = newBoat(S, true);
            } else if (b.state === 'sink') {
              b.k += dt / 7; b.y = y - 4 + b.k * (b.hgt + 40) * b.s; b.rot = b.dir * (b.kind === 'sail' ? 0.6 : 0.25) * Math.min(1, b.k * 1.5);
              if (Math.random() < 0.6) S.data.bub.push({ x: b.x + rnd(-1, 1) * b.len * 0.6, y: y, r: rnd(2, 5), a: 1 });
              if (b.k >= 1) {
                const wr = S.load('wrecks', []); wr.push({ hull: b.kind === 'war' ? '#5b646e' : b.kind === 'sail' ? b.hull : '#e8eef4', sail: b.sail, seed: Math.floor(rnd(1, 999)) }); S.save('wrecks', wr.slice(-3));
                b.state = 'gone'; b.k = 0;
              }
            } else if (b.state === 'gone') { b.k += dt; if (b.k > 4) S.data.boat = newBoat(S, true); }
            if (b.state !== 'gone') {
              ctx.save();
              if (b.state === 'sink') { ctx.beginPath(); ctx.rect(0, 0, w, y + 6); ctx.clip(); }
              drawBoat(ctx, b, t); ctx.restore();
            }
          }
          this.updSailors(S, ctx, dt, t);
        }
      });
      S.data.leap = S.data.leap.filter(f => !f.gone);
      const parts = S.data.foam.concat(wh ? wh.sp : []);
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      for (const p of parts) { p.vy += 240 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a -= dt * 0.9; if (p.a > 0) { ctx.globalAlpha = p.a; ctx.beginPath(); ctx.arc(p.x, p.y, 2.2, 0, TAU); ctx.fill(); } }
      ctx.globalAlpha = 1;
      S.data.foam = S.data.foam.filter(p => p.a > 0); if (wh) wh.sp = wh.sp.filter(p => p.a > 0);
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.2;
      S.data.bub = S.data.bub.filter(p => { p.y -= 30 * dt; p.a -= dt; ctx.globalAlpha = Math.max(0, p.a); ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.stroke(); return p.a > 0; });
      ctx.globalAlpha = 1;
    }
  });

  function jelly(ctx, j, t) {
    const pulse = Math.sin(t * j.f + j.p), bw = j.r * (1 + 0.12 * pulse), bh = j.r * (0.8 - 0.12 * pulse);
    ctx.save(); ctx.translate(j.x, j.y);
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(glow(j.glow, 64), -j.r * 2.6, -j.r * 2.2, j.r * 5.2, j.r * 5);
    ctx.strokeStyle = j.col; ctx.lineWidth = 1.4; ctx.globalAlpha = 0.6;
    for (let k = 0; k < 6; k++) {
      const x0 = -bw * 0.8 + k * bw * 0.32;
      ctx.beginPath(); ctx.moveTo(x0, 0);
      for (let s = 1; s <= 8; s++) ctx.lineTo(x0 + Math.sin(t * 2 + s * 0.7 + k) * 4 * s / 4, s * j.r * 0.3);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.85;
    const g = ctx.createRadialGradient(0, -bh * 0.4, 1, 0, 0, bw);
    g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.5, j.col); g.addColorStop(1, BG.U.clear(j.col));
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-bw, 0);
    ctx.bezierCurveTo(-bw, -bh * 1.4, bw, -bh * 1.4, bw, 0);
    for (let k = 4; k >= 0; k--) ctx.quadraticCurveTo(-bw + (k + 0.5) * bw * 0.4, 5, -bw + k * bw * 0.4, 0);
    ctx.fill();
    ctx.restore(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  function wreck(ctx, x, y, wr, i, t) {
    ctx.save(); ctx.translate(x, y); ctx.rotate([-0.35, 0.25, -0.15][i % 3]);
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = mix(wr.hull || '#7a4a2a', '#1a3a40', 0.55);
    ctx.beginPath(); ctx.moveTo(-46, -6); ctx.lineTo(48, -6); ctx.quadraticCurveTo(40, 14, 26, 16); ctx.lineTo(-30, 16); ctx.quadraticCurveTo(-42, 12, -46, -6); ctx.fill();
    ctx.fillStyle = '#2a2a24'; ctx.fillRect(-2, -60, 4, 56);
    ctx.fillStyle = mix(wr.sail || '#ffffff', '#4a6a6a', 0.6); ctx.beginPath(); ctx.moveTo(3, -56); ctx.lineTo(24, -20); ctx.lineTo(3, -14); ctx.fill();
    ctx.strokeStyle = '#2f7a4f'; ctx.lineWidth = 3;
    for (let k = 0; k < 4; k++) { const sx = -30 + k * 18; ctx.beginPath(); ctx.moveTo(sx, -4); ctx.quadraticCurveTo(sx + Math.sin(t + k) * 6, -20, sx + Math.sin(t * 1.3 + k) * 5, -34 - k * 3); ctx.stroke(); }
    ctx.restore(); ctx.globalAlpha = 1;
  }
  // v24: angeknabberter Mauszeiger (Pfeil mit Bissspuren)
  function bittenCursor(seed) {
    const c = document.createElement('canvas'); c.width = 34; c.height = 40; const g = c.getContext('2d'), r = seeded(seed);
    g.scale(1.45, 1.45); g.translate(1, 1);
    g.beginPath(); [[0, 0], [0, 17], [4, 13], [7, 20], [10, 19], [7, 12], [12, 12]].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath();
    g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#000'; g.lineWidth = 1.1; g.stroke();
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-out';
    const bites = [[17, 16], [6, 27], [13, 30], [18, 9]].filter(() => r() < 0.8);
    if (!bites.length) bites.push([17, 16]);
    for (const [x, y] of bites) { for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(x + (k - 1) * 3.2, y + (r() - 0.5) * 2, 2.6 + r() * 1.4, 0, TAU); g.fill(); } }
    g.globalCompositeOperation = 'source-over'; g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 0.8;
    for (const [x, y] of bites) { g.beginPath(); g.arc(x, y, 4.2, 0, TAU); g.stroke(); }
    return c;
  }
  function bolt(ctx, x0, y0, x1, y1, n) {
    ctx.beginPath(); ctx.moveTo(x0, y0);
    for (let k = 1; k < n; k++) { const q = k / n; ctx.lineTo(x0 + (x1 - x0) * q + rnd(-5, 5), y0 + (y1 - y0) * q + rnd(-5, 5)); }
    ctx.lineTo(x1, y1); ctx.stroke();
  }
  BG.register('deepsea', {
    replace: true, noFX: false, fps: 30, front: true,
    // v2.0: angeknabberter Zeiger als ECHTER Cursor (kein Nachziehen mehr)
    cursor(S, x, y) { return S.data.bite > 0 && S.data.bcUrl ? `url(${S.data.bcUrl}) 1 1, auto` : ''; },
    angler(ctx, a, t) {
      const lx = 50, ly = -52 + Math.sin(t * 2) * 3, sw = Math.sin(t * 5) * 0.25;
      // Leuchtköder
      ctx.globalCompositeOperation = 'lighter';
      const pulse = 0.85 + 0.15 * Math.sin(t * 6);
      ctx.drawImage(glow('rgba(120,255,230,.9)', 128), lx - (40 + a.lure * 60) * pulse, ly - (40 + a.lure * 60) * pulse, (80 + a.lure * 120) * pulse, (80 + a.lure * 120) * pulse);
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = '#33485c'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(12, -24); ctx.quadraticCurveTo(26, -70, lx, ly); ctx.stroke();
      ctx.fillStyle = `rgb(${190 + a.lure * 60},255,${230 + a.lure * 25})`; ctx.beginPath(); ctx.arc(lx, ly, 4.5 + a.lure * 3, 0, TAU); ctx.fill();
      // Schwanzflosse
      ctx.save(); ctx.translate(-36, 0); ctx.rotate(sw);
      let g = ctx.createLinearGradient(-30, 0, 0, 0); g.addColorStop(0, 'rgba(40,70,100,.5)'); g.addColorStop(1, '#1d2c3c');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-18, -26, -32, -22); ctx.quadraticCurveTo(-22, 0, -32, 22); ctx.quadraticCurveTo(-18, 26, 0, 0); ctx.fill(); ctx.restore();
      // Körper
      g = ctx.createRadialGradient(4, -12, 4, 0, 0, 46); g.addColorStop(0, '#3a5670'); g.addColorStop(0.6, '#1f3042'); g.addColorStop(1, '#0d1620');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-40, 0); ctx.quadraticCurveTo(-32, -30, 4, -30); ctx.quadraticCurveTo(36, -30, 42, -6); ctx.lineTo(44, 14); ctx.quadraticCurveTo(20, 32, -10, 26); ctx.quadraticCurveTo(-34, 20, -40, 0); ctx.fill();
      // Rückenstacheln
      ctx.strokeStyle = '#2c4258'; ctx.lineWidth = 1.6; for (let k = 0; k < 5; k++) { const x = -20 + k * 7; ctx.beginPath(); ctx.moveTo(x, -28 + k * 0.5); ctx.lineTo(x - 4, -40 + Math.sin(t * 2 + k) * 2); ctx.stroke(); }
      // Leuchtpunkte an der Seite
      ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 6; k++) { const x = -26 + k * 9, y = 10 + Math.sin(k) * 3; ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 3 + k); ctx.drawImage(glow('rgba(120,220,255,.9)', 16), x - 4, y - 4, 8, 8); }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      // Brustflosse
      ctx.fillStyle = 'rgba(60,100,140,.7)'; ctx.beginPath(); ctx.ellipse(-4, 10, 12, 5, 0.6 + Math.sin(t * 6) * 0.3, 0, TAU); ctx.fill();
      // Maul (Unterkiefer klappt auf) mit spitzen Zähnen
      const op = a.open;
      ctx.fillStyle = '#04070b'; ctx.beginPath(); ctx.moveTo(14, 2); ctx.quadraticCurveTo(34, -4 - op * 2, 46, -2); ctx.lineTo(48, 6 + op * 16); ctx.quadraticCurveTo(30, 12 + op * 14, 14, 6); ctx.fill();
      ctx.fillStyle = '#eef6ff';
      for (let k = 0; k < 6; k++) { const x = 18 + k * 5; ctx.beginPath(); ctx.moveTo(x, -1 - k * 0.2); ctx.lineTo(x + 2, 8 - op * 2 + (k % 2) * 3); ctx.lineTo(x + 4, -1 - k * 0.2); ctx.fill(); }
      for (let k = 0; k < 5; k++) { const x = 20 + k * 5.5, yb = 8 + op * 14; ctx.beginPath(); ctx.moveTo(x, yb); ctx.lineTo(x + 2.2, yb - 7 - (k % 2) * 3); ctx.lineTo(x + 4.4, yb); ctx.fill(); }
      // Unterkiefer-Kante
      ctx.strokeStyle = '#2c4258'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(14, 7); ctx.quadraticCurveTo(30, 12 + op * 15, 48, 7 + op * 16); ctx.stroke();
      // Auge
      ctx.fillStyle = '#d6f4ff'; ctx.beginPath(); ctx.arc(18, -12, 6.5, 0, TAU); ctx.fill();
      ctx.fillStyle = '#08121c'; ctx.beginPath(); ctx.arc(19.5, -12, 3.6, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(17.5, -14, 1.6, 0, TAU); ctx.fill();
    },
    // Schnapp-Logik + Stromschlag (wird aus draw aufgerufen)
    hazards(S) {
      const { fctx, w, h, t, dt } = S, D = S.data, m = S.mouse, a = D.ang;
      fctx.clearRect(0, 0, w, h);
      D.cd = Math.max(0, (D.cd || 0) - dt); D.jcd = Math.max(0, (D.jcd || 0) - dt);
      // Anglerfisch schnappt zu, wenn der Zeiger direkt vor dem Maul ist
      const mx = a.x + 30 * (a.dir || 1), my = a.y + 8;
      if (m.inside && m.bg && !D.cd && a.open > 0.6 && Math.hypot(m.x - mx, m.y - my) < 46) {
        D.bite = 3.2; D.cd = 6; D.chomp = 1; D.bc = bittenCursor(Math.floor(t * 100)); try { D.bcUrl = D.bc.toDataURL(); } catch (e) { D.bcUrl = ''; } D.crumbs = [];
        for (let i = 0; i < 10; i++) D.crumbs.push({ x: m.x + rnd(-4, 12), y: m.y + rnd(0, 18), vx: rnd(-40, 40), vy: rnd(-60, 0), k: 1 });
        for (let i = 0; i < 8; i++) D.bub.push({ x: mx + rnd(-10, 10), y: my, r: rnd(2, 5), a: 1 });
        const s = BG.U.sound && BG.U.sound(); if (s && s.tone) { s.tone({ freq: 140, dur: 0.12, type: 'square', vol: 0.06 }); s.tone({ freq: 95, dur: 0.14, type: 'square', vol: 0.05, at: s.now ? s.now() + 0.13 : undefined }); }
      }
      if (D.chomp) D.chomp = Math.max(0, D.chomp - dt * 2.5);
      if (D.bite > 0) {
        D.bite -= dt;
        if (D.bite <= 0) D.bite = 0;
      }
      if (D.crumbs) { fctx.fillStyle = '#e8eef4'; D.crumbs = D.crumbs.filter(c => { c.k -= dt * 0.8; c.vy += 90 * dt; c.x += c.vx * dt; c.y += c.vy * dt; fctx.globalAlpha = Math.max(0, c.k); fctx.fillRect(c.x, c.y, 2.4, 2.4); return c.k > 0; }); fctx.globalAlpha = 1; }
      // Quallen nesseln: gelbe Blitze um den Zeiger
      // v2.0: nur manche Quallen nesseln – die harmlosen weichen sanft aus
      if (m.inside) for (const j of D.j) {
        const dx = m.x - j.x, dy = m.y - j.y;
        if (!j.sting) { if (Math.hypot(dx, dy - j.r) < j.r * 2.2) { j.vx -= Math.sign(dx) * 30 * dt; j.y -= 10 * dt; j.calm = 0.6; } continue; }
        if (D.jcd) continue;
        if (Math.abs(dx) < j.r * 1.1 && dy > -j.r * 0.8 && dy < j.r * 2.6) {
          D.zap = 0.9; D.jcd = 1.6; j.zap = 0.9;
          const s = BG.U.sound && BG.U.sound(); if (s && s.tone) { s.tone({ freq: 880, dur: 0.18, type: 'sawtooth', vol: 0.035 }); s.tone({ freq: 1320, dur: 0.12, type: 'square', vol: 0.025, at: s.now ? s.now() + 0.07 : undefined }); }
          break;
        }
      }
      if (D.zap > 0) {
        D.zap -= dt; const k = Math.max(0, D.zap / 0.9);
        fctx.save(); fctx.globalCompositeOperation = 'lighter';
        fctx.globalAlpha = k * 0.6; fctx.drawImage(glow('rgba(255,235,80,.9)', 64), m.x - 45, m.y - 45, 90, 90);
        fctx.globalAlpha = 0.5 + 0.5 * k; fctx.strokeStyle = "#ffe94a"; fctx.lineWidth = 2.8; fctx.lineJoin = 'round'; fctx.shadowColor = '#fff6a0'; fctx.shadowBlur = 8;
        const n = 6;
        for (let i = 0; i < n; i++) { const an = i / n * TAU + t * 9 + rnd(-0.3, 0.3), r0 = 12 + rnd(0, 4), r1 = 32 + rnd(0, 22) * k; bolt(fctx, m.x + Math.cos(an) * r0, m.y + Math.sin(an) * r0, m.x + Math.cos(an) * r1, m.y + Math.sin(an) * r1, 5); }
        fctx.restore();
      }
    },
    init(S) {
      const cols = [['rgba(255,120,220,.8)', 'rgba(255,90,200,.5)'], ['rgba(110,220,255,.8)', 'rgba(80,190,255,.5)'], ['rgba(180,140,255,.8)', 'rgba(150,110,255,.5)']];
      S.data.j = Array.from({ length: Math.max(3, Math.round(8 * S.q)) }, () => { const c = pick(cols); return { x: rnd(0, S.w), y: rnd(0.1, 0.9) * S.h, r: rnd(14, 30), f: rnd(1.4, 2.4), p: rnd(0, 6), col: c[0], glow: c[1], vx: rnd(-6, 6), sting: Math.random() < 0.35 }; });
      S.data.snow = Array.from({ length: Math.round(140 * S.q) }, () => ({ x: rnd(0, S.w), y: rnd(0, S.h), v: rnd(6, 16), s: rnd(0.8, 2) }));
      S.data.ang = { x: S.w * 0.12, y: S.h * 0.8, lure: 0, open: 0, dir: 1, wx: S.w * 0.3, wy: S.h * 0.6, wt: 0 };
      S.data.wr = S.load('wrecks', []);
      S.data.bub = []; S.data.bite = 0; S.data.zap = 0;
    },
    draw(S) {
      const { ctx, w, h, t, dt } = S;
      sky(ctx, w, h, ['#063559', '#03203a', '#010a16']);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) {
        const x = w * (0.08 + i * 0.17) + Math.sin(t * 0.15 + i) * 40;
        const g = ctx.createLinearGradient(0, 0, 0, h * 0.8); g.addColorStop(0, 'rgba(120,200,255,.13)'); g.addColorStop(1, 'rgba(120,200,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 50, 0); ctx.lineTo(x + 140, h * 0.8); ctx.lineTo(x - 40, h * 0.8); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      // Meeresschnee
      ctx.fillStyle = 'rgba(200,230,255,.45)';
      for (const p of S.data.snow) { p.y += p.v * dt; p.x += Math.sin(t + p.y * 0.01) * 0.2; if (p.y > h) { p.y = -5; p.x = rnd(0, w); } ctx.fillRect(p.x, p.y, p.s, p.s); }
      // Quallen
      for (const j of S.data.j) {
        const push = Math.max(0, -Math.cos(t * j.f + j.p));
        j.y -= (4 + push * 22) * dt; j.x += j.vx * dt; j.vx *= Math.exp(-0.4 * dt); j.vx = clamp(j.vx, -40, 40);
        // Quallen meiden den Anglerfisch
        { const A = S.data.ang, dx = j.x - A.x, dy = j.y - A.y, dd = Math.hypot(dx, dy); if (dd < 170 && dd > 1) { j.x += dx / dd * 45 * dt; j.y += dy / dd * 30 * dt; } }
        if (j.y < -60) { j.y = h + 60; j.x = rnd(0, w); }
        if (j.zap > 0) { j.zap -= dt; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = j.zap; ctx.drawImage(glow('rgba(255,240,120,.9)', 64), j.x - j.r * 3, j.y - j.r * 2.5, j.r * 6, j.r * 6); ctx.restore(); }
        jelly(ctx, j, t);
        if (j.sting) { ctx.fillStyle = 'rgba(255,240,140,.55)'; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(j.x - j.r * 0.5 + k * j.r * 0.33, j.y + j.r * (0.6 + 0.5 * Math.sin(t * 3 + k)), 1.3, 0, TAU); ctx.fill(); } }
      }
      // Meeresboden mit Wracks
      const bed = S.cache('bed', w, h, g => { g.fillStyle = '#061626'; ridge(g, w, h * 0.95, h * 0.08, 6); g.fill(); g.fillStyle = '#030d18'; ridge(g, w, h * 1.0, h * 0.05, 12, 2); g.fill(); });
      ctx.drawImage(bed, 0, 0, w, h);
      const wx = [0.3, 0.55, 0.78];
      S.data.wr.forEach((wr, i) => {
        const x = wx[i] * w, y = ridgeY(x, h * 0.95, h * 0.08, 6) + 6;
        wreck(ctx, x, y, wr, i, t);
        if (Math.random() < 0.03) S.data.bub.push({ x: x + rnd(-20, 20), y: y - 20, r: rnd(1.5, 4), a: 1 });
      });
      ctx.strokeStyle = 'rgba(170,225,255,.6)'; ctx.lineWidth = 1;
      S.data.bub = S.data.bub.filter(p => { p.y -= 28 * dt; p.x += Math.sin(t * 3 + p.y * 0.05) * 0.3; p.a -= dt * 0.15; ctx.globalAlpha = Math.max(0, p.a); ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.stroke(); return p.a > 0 && p.y > 0; });
      ctx.globalAlpha = 1;
      // Seegras
      ctx.strokeStyle = '#1d6b5a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      for (let i = 0; i < 14; i++) { const x = (i * 0.073 + 0.02) * w, y = ridgeY(x, h * 0.95, h * 0.08, 6) + 4, hh = 50 + (i % 4) * 22; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.sin(t + i) * 14, y - hh / 2, x + Math.sin(t * 1.2 + i) * 18, y - hh); ctx.stroke(); }
      // Anglerfisch: Licht wird heller, wenn die Maus nahe kommt
      const a = S.data.ang, m = S.mouse;
      const d = m.inside ? Math.hypot(m.x - a.x, m.y - a.y) : 9999, near = clamp(1 - d / 320, 0, 1);
      a.lure = lerp(a.lure, near, 0.08);
      const chomp = S.data.chomp || 0, full = S.data.bite > 0;
      a.open = chomp > 0 ? 0 : lerp(a.open, near > 0.6 && !full && !S.data.cd ? 1 : full ? 0.15 + 0.15 * Math.sin(t * 14) : 0, 0.12);
      // v2.0: schwimmt frei durchs ganze Bild (Ziele wechseln), jagt den Zeiger, wenn er nah ist
      const hungry = m.inside && near > 0.2 && !S.data.cd;
      a.wt -= dt;
      if (a.wt <= 0) { a.wt = rnd(5, 9); a.wx = rnd(0.08, 0.92) * w; a.wy = rnd(0.25, 0.85) * h; }
      const tx = hungry ? clamp(m.x - 34 * a.dir, 40, w - 40) : a.wx, ty = hungry ? clamp(m.y - 8, 60, h - 40) : a.wy;
      const k2 = chomp > 0 ? 0.2 : hungry ? 0.035 : 0.012, ox = a.x;
      a.x = lerp(a.x, tx, k2); a.ty = lerp(a.ty || a.y, ty, k2); a.y = a.ty + Math.sin(t * 0.8) * 6;
      const vx = (a.x - ox) / Math.max(dt, 0.001);
      if (Math.abs(vx) > 8) a.dir = vx > 0 ? 1 : -1;
      a.fd = lerp(a.fd ?? a.dir, a.dir, 0.08);
      ctx.save(); ctx.translate(a.x, a.y); ctx.scale(a.fd, 1);
      this.angler(ctx, a, t);
      ctx.restore();
      this.hazards(S);
    }
  });

  // =====================================================================
  // SÜSSIGKEITENLAND – Schokoladenfluss, Gummibärchen, Zuckerwatte
  // =====================================================================
  function gummy(ctx, g, t) {
    const sq = g.air ? 1 : 1 - 0.18 * Math.max(0, Math.cos(g.ph)), st = 1 / sq;
    ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(g.spin || 0); ctx.scale(st, sq);
    ctx.globalAlpha = 0.9; ctx.fillStyle = g.c;
    const B = (x, y, rx, ry) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill(); };
    B(0, -16, 12, 14); B(0, -36, 10, 9); B(-8, -43, 4, 4); B(8, -43, 4, 4); B(-11, -22, 4, 7); B(11, -22, 4, 7); B(-6, -4, 6, 5); B(6, -4, 6, 5);
    ctx.globalAlpha = 0.5; ctx.fillStyle = '#fff'; B(-4, -40, 3, 2); B(-5, -20, 3, 5);
    ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(0,0,0,.45)'; B(-3, -37, 1.3, 1.3); B(3, -37, 1.3, 1.3);
    ctx.restore();
  }
  // Schoko-Maus: wer durch den Schokofluss fährt, hat eine verschmierte Maus und malt eine Schokospur.
  // Tropfen fallen ans Ufer – die Gummibärchen laufen hin, naschen und freuen sich (Herzchen).
  const CHOCO_CURSOR = 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="28" height="32"><path d="M3 2 L3 24 L9 18 L13 28 L17 26 L13 16 L21 16 Z" fill="white" stroke="#222" stroke-width="1.5"/><path d="M3 2 L3 16 Q6 19 8 15 Q10 20 12 14 Q15 17 17 14 L3 2Z" fill="#6b3a1a"/><circle cx="6" cy="20" r="1.8" fill="#6b3a1a"/><circle cx="10" cy="17.5" r="1.2" fill="#8a4a26"/></svg>') + '") 3 2, auto';
  BG.register('candy', {
    replace: true, noFX: false, fps: 30,
    init(S) {
      S.data.clouds = makeClouds(S, 6, ['#ffd6f0', '#c9b8ff', 0.95], 0.35);
      S.data.bears = ['#ff4d6d', '#5fd36b', '#ffd34e', '#ff9a3c', '#7a5cff'].slice(0, S.w < 700 ? 3 : 5).map((c, i) => ({ c, x: (i + 0.5) / 5 * S.w, y: 0, vy: 0, ph: rnd(0, 6), air: false, dir: i % 2 ? 1 : -1, spin: 0 }));
      S.data.mallow = Array.from({ length: 6 }, (_, i) => ({ x: rnd(0, S.w), c: pick(['#fff', '#ffd6e8', '#d6f0ff']) }));
      S.data.choco = 0; S.data.trail = []; S.data.drops = []; S.data.hearts = [];
    },
    pointer(S, type, p) {
      if (type !== 'down' || !p.bg) return;
      for (const g of S.data.bears) if (!g.air && Math.abs(p.x - g.x) < 18 && p.y < g.y + 4 && p.y > g.y - 50) { g.air = true; g.vy = -520; g.vspin = rnd(-1, 1) > 0 ? 9 : -9; const s = BG.U.sound(); if (s && s.tone) s.tone({ freq: 300, dur: 0.25, type: 'sine', vol: 0.15, slideTo: 900 }); return true; }
    },
    cursor(S, x, y) { if (S.data.bears.some(g => Math.abs(x - g.x) < 18 && y < g.y + 4 && y > g.y - 50)) return 'pointer'; return S.data.choco > 0.05 ? CHOCO_CURSOR : ''; },
    heart(S, x, y) { S.data.hearts.push({ x, y, vy: -rnd(30, 50), a: 1, s: rnd(0.8, 1.2), ph: rnd(0, 6) }); },
    draw(S) {
      const { ctx, w, h, t } = S, dt = Math.min(S.dt, 0.05), D = S.data;
      sky(ctx, w, h, ['#ffc8e6', '#d9c8ff', '#c8ecff']);
      drawClouds(S, ctx, D.clouds, 0.5);
      const land = S.cache('land', w, h, g => {
        g.fillStyle = '#ffb3d9'; ridge(g, w, h * 0.82, h * 0.14, 21); g.fill();
        g.fillStyle = '#b8f0d8'; ridge(g, w, h * 0.88, h * 0.1, 25, 1.5); g.fill();
        for (let i = 0; i < 7; i++) {
          const x = (i + 0.5) / 7 * w, y = ridgeY(x, h * 0.88, h * 0.1, 25, 1.5);
          if (i % 2) {
            g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y + 4); g.lineTo(x, y - 60); g.stroke();
            const r = 22;
            for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? '#fff' : pick(['#ff5fa2', '#5fb8ff', '#ffb347']); g.beginPath(); g.arc(x, y - 82, r - k * 3.6, 0, TAU); g.fill(); }
          } else {
            g.lineWidth = 7; g.lineCap = 'round';
            for (let k = 0; k < 8; k++) { g.strokeStyle = k % 2 ? '#fff' : '#e5484d'; g.beginPath(); g.moveTo(x, y + 4 - k * 7); g.lineTo(x, y - 3 - k * 7); g.stroke(); }
            g.strokeStyle = '#e5484d'; g.beginPath(); g.arc(x + 9, y - 56, 9, Math.PI, 0); g.stroke();
          }
        }
      });
      ctx.drawImage(land, 0, 0, w, h);
      const ry = h * 0.9;
      // Maus im Schokofluss → verschmiert
      const m = S.mouse;
      if (m.inside && m.y > ry + 2) D.choco = Math.min(1, D.choco + dt * 3);
      const mv = Math.hypot(m.vx || 0, m.vy || 0);
      if (D.choco > 0.05 && m.inside && m.y < ry) {
        if (mv > 0.5) {
          const last = D.trail[D.trail.length - 1];
          if (!last || Math.hypot(last.x - m.x, last.y - m.y) > 4) { D.trail.push({ x: m.x, y: m.y, r: 2.5 + 4 * D.choco, a: 1 }); D.choco = Math.max(0, D.choco - 0.004); }
          if (Math.random() < 0.12 * D.choco) D.drops.push({ x: m.x + rnd(-3, 3), y: m.y + 3, vy: 0, land: false, r: rnd(2.5, 4.5), a: 1 });
        }
        // Gummibärchen in der Nähe „streicheln“
        for (const g of D.bears) if (Math.abs(m.x - g.x) < 26 && Math.abs(m.y - (g.y - 22)) < 30 && Math.random() < 0.15) this.heart(S, g.x, g.y - 46);
      }
      // Schokospur (verblasst langsam)
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (let i = 1; i < D.trail.length; i++) {
        const a = D.trail[i - 1], b = D.trail[i]; if (Math.hypot(a.x - b.x, a.y - b.y) > 60) continue;
        ctx.globalAlpha = Math.max(0, b.a); ctx.strokeStyle = '#5a2e14'; ctx.lineWidth = b.r * 2; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.strokeStyle = 'rgba(190,120,80,.55)'; ctx.lineWidth = b.r * 0.6; ctx.beginPath(); ctx.moveTo(a.x - 1, a.y - b.r * 0.35); ctx.lineTo(b.x - 1, b.y - b.r * 0.35); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      D.trail.forEach(p => p.a -= dt / 9); D.trail = D.trail.filter(p => p.a > 0).slice(-400);
      // Tropfen fallen ans Ufer
      for (const d of D.drops) {
        if (!d.land) { d.vy += 700 * dt; d.y += d.vy * dt; if (d.y > ry - 2) { d.y = ry - 2; d.land = true; } }
        else d.a -= dt / 40;
        ctx.globalAlpha = Math.max(0, d.a); ctx.fillStyle = '#5a2e14';
        ctx.beginPath(); if (d.land) ctx.ellipse(d.x, d.y, d.r * 1.8, d.r * 0.7, 0, 0, TAU); else { ctx.ellipse(d.x, d.y, d.r * 0.8, d.r * 1.15, 0, 0, TAU); } ctx.fill();
        ctx.fillStyle = 'rgba(200,130,90,.6)'; ctx.beginPath(); ctx.arc(d.x - d.r * 0.4, d.y - d.r * 0.3, d.r * 0.3, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
      D.drops = D.drops.filter(d => d.a > 0).slice(-60);
      // Schokoladenfluss
      ctx.fillStyle = vgrad(ctx, ry - 10, h, ['#8a4a26', '#5a2e14']);
      ctx.beginPath(); ctx.moveTo(0, h);
      for (let x = 0; x <= w + 8; x += 8) ctx.lineTo(x, ry + Math.sin(x * 0.02 + t * 1.5) * 3 + Math.sin(x * 0.05 - t) * 2);
      ctx.lineTo(w, h); ctx.fill();
      ctx.strokeStyle = 'rgba(210,150,100,.55)'; ctx.lineWidth = 2;
      for (let i = 0; i < 9; i++) { const x = ((i * 173 + t * 40) % (w + 200)) - 100, y = ry + 12 + (i % 3) * 10; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 30, y - 3, x + 60, y); ctx.stroke(); }
      for (const mm of D.mallow) { mm.x += 30 * dt; if (mm.x > w + 20) mm.x = -20; const y = ry + 8 + Math.sin(t * 2 + mm.x * 0.03) * 3; ctx.fillStyle = mm.c; U_rr(ctx, mm.x - 9, y - 7, 18, 13, 5); ctx.fill(); }
      // Gummibärchen: hüpfen, oder laufen zum nächsten Schokotropfen und naschen
      for (const g of D.bears) {
        const gy = ry - 2;
        if (g.air) { g.vy += 1300 * dt; g.y += g.vy * dt; g.spin += (g.vspin || 0) * dt; if (g.y >= gy) { g.y = gy; g.air = false; g.spin = 0; } }
        else {
          let tgt = null, best = 1e9;
          for (const d of D.drops) if (d.land && d.a > 0.05) { const dd = Math.abs(d.x - g.x); if (dd < best && dd < 320) { best = dd; tgt = d; } }
          if (tgt) {
            g.dir = Math.sign(tgt.x - g.x) || g.dir;
            if (best < 6) { g.eat = (g.eat || 0) + dt; g.y = gy - Math.abs(Math.sin(t * 14)) * 3; tgt.a -= dt * 0.6; if (Math.random() < 0.08) this.heart(S, g.x, g.y - 46); if (tgt.a <= 0.05) { tgt.a = 0; for (let k = 0; k < 3; k++) this.heart(S, g.x + rnd(-10, 10), g.y - 44); } }
            else { g.ph += dt * 9; g.y = gy - Math.abs(Math.sin(g.ph)) * 14; g.x += g.dir * 55 * dt; }
          } else { g.ph += dt * 7; g.y = gy - Math.abs(Math.sin(g.ph)) * 26; g.x += g.dir * 18 * dt; if (g.x < 20 || g.x > w - 20) g.dir *= -1; }
        }
        gummy(ctx, g, t);
      }
      // Herzchen
      for (const hh of D.hearts) {
        hh.y += hh.vy * dt; hh.a -= dt * 0.7; const x = hh.x + Math.sin(t * 4 + hh.ph) * 5, s = hh.s * (1.1 - hh.a * 0.3) * 6;
        ctx.globalAlpha = Math.max(0, hh.a); ctx.fillStyle = '#ff4d8d';
        ctx.beginPath(); ctx.moveTo(x, hh.y + s * 0.9); ctx.bezierCurveTo(x - s * 1.6, hh.y - s * 0.2, x - s * 0.7, hh.y - s * 1.3, x, hh.y - s * 0.4); ctx.bezierCurveTo(x + s * 0.7, hh.y - s * 1.3, x + s * 1.6, hh.y - s * 0.2, x, hh.y + s * 0.9); ctx.fill();
      }
      ctx.globalAlpha = 1;
      D.hearts = D.hearts.filter(hh => hh.a > 0).slice(-60);
      // Schoko an der Maus trocknet langsam ab
      if (D.choco > 0) D.choco = Math.max(0, D.choco - dt / 40);
    }
  });
  const U_rr = BG.U.rr;

  // =====================================================================
  // BRONZE / SILBER / GOLD – kleines Münz-Klickspiel (gemeinsamer Punktestand für alle drei)
  // Klick auf freie Fläche prägt Münzen. Bronze < Silber < Gold. Shop mit Upgrades, Deko und Musik.
  // =====================================================================
  const MG_KEY = 'bgx_medalgame';
  const MG_BASE = { bronze: 1, silver: 3, gold: 8 };
  const MG_UP = [
    { id: 'click', name: 'Schwerere Prägung', desc: '+1 Wert pro Klick', base: 15, f: 1.55, max: 99 },
    { id: 'auto', name: 'Kleine Münzpresse', desc: 'prägt von selbst', base: 60, f: 1.6, max: 60 },
    { id: 'luck', name: 'Glückskleeblatt', desc: 'Chance auf ×10', base: 150, f: 1.9, max: 10 },
    { id: 'rain', name: 'Münzregen', desc: 'öfter Regen, fangbar', base: 90, f: 1.75, max: 8 }
  ];
  const MG_ITEMS = [
    { id: 'mus_box', kind: 'music', name: '♪ Spieluhr', price: 400 },
    { id: 'mus_lounge', kind: 'music', name: '♪ Abendlounge', price: 1500 },
    { id: 'mus_harp', kind: 'music', name: '♪ Sternenharfe', price: 4000 },
    { id: 'dec_cup', kind: 'deco', name: '🏆 Pokal', price: 800 },
    { id: 'dec_chest', kind: 'deco', name: '🧰 Schatztruhe', price: 3000 },
    { id: 'dec_crown', kind: 'deco', name: '👑 Krone', price: 9000 },
    { id: 'dec_gem', kind: 'deco', name: '💎 Riesendiamant', price: 30000 },
    { id: 'dec_star', kind: 'deco', name: '🌟 Goldener Stern', price: 150000 }
  ];
  const mgLoad = () => Object.assign({ score: 0, total: 0, up: {}, own: {}, track: '' }, Store.get(MG_KEY, {}));
  const mgFmt = n => Math.floor(n).toLocaleString('de-DE');
  const mgCost = (u, lv) => Math.round(u.base * Math.pow(u.f, lv));
  // Hintergrundmusik: sanft, langsam, mit Hall – läuft über den Musik-Regler
  const MG_MUSIC = (() => {
    let ch = null, fx = null, next = 0, step = 0, cur = '';
    const N = m => 440 * Math.pow(2, (m - 69) / 12);
    const TR = {
      mus_box: { bpm: 76, chords: [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 67]], play(c, s, at, d) { const ch2 = this.chords[Math.floor(s / 8) % 4], i = [0, 2, 1, 3, 2, 1, 3, 2][s % 8]; tone2(N(ch2[i] + 12), d * 3.5, 'sine', 0.11, at); tone2(N(ch2[i] + 24), d * 1.5, 'sine', 0.025, at); if (s % 8 === 0) tone2(N(ch2[0] - 12), d * 7, 'triangle', 0.06, at); } },
      mus_lounge: { bpm: 64, chords: [[62, 65, 69, 72], [55, 59, 62, 65], [60, 64, 67, 71], [57, 60, 64, 67]], play(c, s, at, d) { const ch2 = this.chords[Math.floor(s / 8) % 4]; if (s % 8 === 0) { ch2.forEach((m, k) => tone2(N(m), d * 8.5, 'triangle', 0.035, at + k * 0.02, 900)); tone2(N(ch2[0] - 24), d * 3, 'sine', 0.11, at); } if (s % 8 === 4) tone2(N(ch2[2] - 24), d * 3, 'sine', 0.08, at); if (s % 2 === 1 && Math.random() < 0.35) tone2(N(ch2[Math.floor(Math.random() * 4)] + 12), d * 2.5, 'sine', 0.045, at); } },
      mus_harp: { bpm: 90, scale: [60, 62, 64, 67, 69, 72, 74, 76, 79, 81], pos: 4, play(c, s, at, d) { if (s % 16 === 0) { tone2(N(48), d * 14, 'sine', 0.05, at); tone2(N(55), d * 14, 'sine', 0.035, at); } if (Math.random() < 0.72) { this.pos = clamp(this.pos + Math.floor(Math.random() * 5) - 2, 0, this.scale.length - 1); tone2(N(this.scale[this.pos]), d * 5, 'triangle', 0.07, at, 2400); } } }
    };
    function tone2(freq, dur, type, vol, at, lp) { const S2 = typeof Sound !== 'undefined' ? Sound : null; if (!S2 || !fx) return; S2.tone({ freq, dur, type, vol, at, attack: 0.02, dest: fx, lp }); }
    function ensure() {
      if (typeof Sound === 'undefined' || !Sound.songChannel) return false;
      if (!ch) {
        ch = Sound.songChannel(); if (!ch) return false;
        const ac = ch.context; fx = ac.createGain(); fx.connect(ch);
        const dl = ac.createDelay(1), fb = ac.createGain(), wet = ac.createGain(), lp = ac.createBiquadFilter();
        dl.delayTime.value = 0.33; fb.gain.value = 0.38; wet.gain.value = 0.35; lp.type = 'lowpass'; lp.frequency.value = 2200;
        fx.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(wet); wet.connect(ch);
        ch.gain.value = 0;
      }
      return true;
    }
    return {
      tick(id, on) {
        if (!id || !on) { if (ch && ch.gain.value > 0.001) ch.gain.setTargetAtTime(0, ch.context.currentTime, 0.4); cur = on ? cur : ''; return; }
        if (!ensure()) return;
        const ac = ch.context; if (ac.state !== 'running') return;
        if (cur !== id) { cur = id; step = 0; next = ac.currentTime + 0.1; ch.gain.setTargetAtTime(1, ac.currentTime, 0.8); }
        if (ch.gain.value < 0.99) ch.gain.setTargetAtTime(1, ac.currentTime, 0.8);
        const tr = TR[id], d = 60 / tr.bpm / 2;
        while (next < ac.currentTime + 0.4) { tr.play(ch, step, next, d); step++; next += d; }
      },
      stop() { if (ch) ch.gain.setTargetAtTime(0, ch.context.currentTime, 0.3); cur = ''; }
    };
  })();
  function medalScene(kind) {
    const C = { gold: ['#fff3b0', '#f0c95a', '#b8862b', '#fff8dc'], silver: ['#ffffff', '#d5dce6', '#8d99ab', '#f4f7fb'], bronze: ['#ffe0c2', '#d89a62', '#8c5428', '#fbefe4'] }[kind];
    const BASE = MG_BASE[kind];
    function coin(ctx, c, t) {
      const sx = Math.abs(Math.cos(c.rot)) * 0.9 + 0.1;
      ctx.save(); ctx.translate(c.x, c.y); ctx.scale(sx, 1);
      const g = ctx.createRadialGradient(-c.r * 0.3, -c.r * 0.3, 1, 0, 0, c.r);
      g.addColorStop(0, C[0]); g.addColorStop(0.6, C[1]); g.addColorStop(1, C[2]);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, c.r, 0, TAU); ctx.fill();
      ctx.strokeStyle = C[2]; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, c.r * 0.72, 0, TAU); ctx.stroke();
      ctx.fillStyle = C[2]; ctx.font = `bold ${c.r}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.medal ? '★' : 'T', 0, 1);
      ctx.restore();
    }
    const perClick = G => BASE * (1 + (G.up.click || 0));
    const perSec = G => BASE * 0.4 * (G.up.auto || 0);
    return {
      replace: true, noFX: false, fps: 30,
      init(S) {
        S.data.coins = S.data.coins || []; S.data.trail = [];
        S.data.hang = [0.06, 0.94].map(x => ({ x: x * S.w, a: 0, v: 0 }));
        S.data.pile = new Float32Array(Math.ceil(S.w / 8) + 2);
        S.data.G = mgLoad(); S.data.pops = []; S.data.shop = false; S.data.acc = 0; S.data.saveT = 0;
        S.data.rain = 20 / (1 + 0.35 * (S.data.G.up.rain || 0));
      },
      destroy() { MG_MUSIC.stop(); },
      save(S) { Store.set(MG_KEY, S.data.G); },
      // HUD unten links: Punktestand + Shop-Knopf; Shop-Liste darüber
      layout(S) {
        const x = 16, bh = 40, y = S.h - 16 - bh, list = [];
        if (S.data.shop) {
          const rows = MG_UP.map(u => ({ u })).concat(MG_ITEMS.map(it => ({ it })));
          const rh = 30, pw = 300, ph = rows.length * rh + 46, py = y - 10 - ph;
          rows.forEach((r, i) => list.push(Object.assign(r, { x: x + 8, y: py + 36 + i * rh, w: pw - 16, h: rh - 4 })));
          return { x, y, bh, shopBtn: { x: x + 196, y: y + 5, w: 94, h: 30 }, panel: { x, y: py, w: pw, h: ph }, list };
        }
        return { x, y, bh, shopBtn: { x: x + 196, y: y + 5, w: 94, h: 30 }, list };
      },
      hitUI(S, px, py) {
        const L = this.layout(S), inR = r => r && px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
        if (inR(L.shopBtn)) return { btn: 'shop' };
        for (const r of L.list) if (inR(r)) return { row: r };
        if (inR(L.panel) || inR({ x: L.x, y: L.y, w: 300, h: L.bh })) return { none: true };
        return null;
      },
      buy(S, r) {
        const G = S.data.G, snd = BG.U.sound();
        if (r.u) {
          const lv = G.up[r.u.id] || 0, c = mgCost(r.u, lv);
          if (lv >= r.u.max || G.score < c) { snd && snd.tone && snd.tone({ freq: 220, dur: 0.12, type: 'square', vol: 0.05 }); return; }
          G.score -= c; G.up[r.u.id] = lv + 1;
        } else {
          const it = r.it;
          if (G.own[it.id]) { if (it.kind === 'music') G.track = G.track === it.id ? '' : it.id; this.save(S); return; }
          if (G.score < it.price) { snd && snd.tone && snd.tone({ freq: 220, dur: 0.12, type: 'square', vol: 0.05 }); return; }
          G.score -= it.price; G.own[it.id] = 1; if (it.kind === 'music') G.track = it.id;
        }
        snd && snd.tone && [784, 988, 1319].forEach((f, i) => snd.tone({ freq: f, dur: 0.18, type: 'triangle', vol: 0.08, at: (Sound.audio() || { currentTime: 0 }).currentTime + i * 0.07 }));
        this.save(S);
      },
      gain(S, x, y, n) {
        const G = S.data.G; let lucky = false;
        if ((G.up.luck || 0) && Math.random() < 0.03 * G.up.luck) { n *= 10; lucky = true; }
        G.score += n; G.total += n;
        S.data.pops.push({ x, y, txt: (lucky ? '×10! +' : '+') + mgFmt(n), a: 1, lucky });
      },
      pointer(S, type, p) {
        if (type === 'down' && p.bg) {
          const hit = this.hitUI(S, p.x, p.y);
          if (hit) { if (hit.btn) S.data.shop = !S.data.shop; else if (hit.row) this.buy(S, hit.row); return true; }
          // Regenmünze gefangen?
          for (const c of S.data.coins) if (c.catch && !c.rest && Math.hypot(c.x - p.x, c.y - p.y) < c.r + 12) { c.catch = false; c.vy = -300; this.gain(S, c.x, c.y, perClick(S.data.G) * 3); return true; }
          for (let i = 0; i < 3; i++) S.data.coins.push({ x: p.x, y: p.y, vx: rnd(-160, 160), vy: rnd(-420, -200), r: rnd(11, 16), rot: rnd(0, 6), vr: rnd(6, 14), rest: false, medal: Math.random() < 0.25 });
          this.gain(S, p.x, p.y - 10, perClick(S.data.G));
          const s = BG.U.sound(); if (s && s.tone) s.tone({ freq: kind === 'gold' ? 1600 : kind === 'silver' ? 1900 : 1200, dur: 0.12, type: 'triangle', vol: 0.1 });
          return true;
        }
        if (type === 'move') for (const hg of S.data.hang) if (Math.abs(p.x - hg.x) < 40 && p.y < 230) hg.v += (S.mouse.vx || 0) * 0.002;
      },
      cursor(S, x, y) { const hit = this.hitUI(S, x, y); return hit && !hit.none ? 'pointer' : ''; },
      deco(ctx, id, x, y, t) {
        ctx.save(); ctx.translate(x, y);
        const gl = 0.5 + 0.5 * Math.sin(t * 2 + x);
        if (id === 'dec_cup') { const g = ctx.createLinearGradient(-20, 0, 20, 0); g.addColorStop(0, '#b8862b'); g.addColorStop(0.45, '#fff3b0'); g.addColorStop(1, '#b8862b'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-18, -60); ctx.lineTo(18, -60); ctx.quadraticCurveTo(18, -30, 4, -24); ctx.lineTo(4, -12); ctx.lineTo(12, -6); ctx.lineTo(12, 0); ctx.lineTo(-12, 0); ctx.lineTo(-12, -6); ctx.lineTo(-4, -12); ctx.lineTo(-4, -24); ctx.quadraticCurveTo(-18, -30, -18, -60); ctx.fill(); ctx.strokeStyle = '#d6a640'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-18, -48, 7, Math.PI * 0.5, Math.PI * 1.5); ctx.arc(18, -48, 7, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke(); }
        else if (id === 'dec_chest') { ctx.fillStyle = '#7a4a22'; ctx.fillRect(-28, -26, 56, 26); ctx.fillStyle = '#8f5a2a'; ctx.beginPath(); ctx.moveTo(-28, -26); ctx.quadraticCurveTo(0, -44, 28, -26); ctx.fill(); ctx.fillStyle = '#f0c95a'; ctx.fillRect(-28, -28, 56, 3); ctx.fillRect(-3, -30, 6, 14); for (let k = 0; k < 5; k++) { ctx.fillStyle = '#ffd34e'; ctx.beginPath(); ctx.arc(-16 + k * 8, -36 + Math.sin(k) * 3, 4, 0, TAU); ctx.fill(); } }
        else if (id === 'dec_crown') { const g = ctx.createLinearGradient(0, -40, 0, 0); g.addColorStop(0, '#fff3b0'); g.addColorStop(1, '#c9962e'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(-28, -30); ctx.lineTo(-13, -16); ctx.lineTo(0, -38); ctx.lineTo(13, -16); ctx.lineTo(28, -30); ctx.lineTo(26, 0); ctx.fill(); [['#e5484d', -14], ['#3a6ff7', 0], ['#2fbf71', 14]].forEach(([c, dx]) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(dx, -8, 3.5, 0, TAU); ctx.fill(); }); }
        else if (id === 'dec_gem') { ctx.fillStyle = '#9ee8ff'; ctx.beginPath(); ctx.moveTo(-24, -34); ctx.lineTo(24, -34); ctx.lineTo(32, -22); ctx.lineTo(0, 6); ctx.lineTo(-32, -22); ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.moveTo(-24, -34); ctx.lineTo(-8, -22); ctx.lineTo(-32, -22); ctx.fill(); ctx.fillStyle = 'rgba(40,120,180,.35)'; ctx.beginPath(); ctx.moveTo(8, -22); ctx.lineTo(32, -22); ctx.lineTo(0, 6); ctx.fill(); ctx.globalAlpha = gl; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-10, -28, 2.5, 0, TAU); ctx.fill(); }
        else if (id === 'dec_star') { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 + 0.3 * gl; ctx.drawImage(glow('rgba(255,220,120,.8)', 64), -50, -80, 100, 100); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#ffd34e'; ctx.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 11 : 26, a = -Math.PI / 2 + k * Math.PI / 5; ctx.lineTo(Math.cos(a) * r, -30 + Math.sin(a) * r); } ctx.fill(); }
        ctx.restore();
      },
      drawUI(S, ctx) {
        const G = S.data.G, L = this.layout(S);
        ctx.save(); ctx.font = '600 15px system-ui'; ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(30,24,10,.72)'; BG.U.rr(ctx, L.x, L.y, 300, L.bh, 12); ctx.fill();
        coin(ctx, { x: L.x + 22, y: L.y + L.bh / 2, r: 11, rot: S.t * 2, medal: false }, S.t);
        ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.fillText(mgFmt(G.score), L.x + 40, L.y + 14);
        ctx.font = '11px system-ui'; ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillText(`+${mgFmt(perClick(G))}/Klick` + (perSec(G) ? ` · +${perSec(G).toFixed(1).replace('.', ',')}/s` : ''), L.x + 40, L.y + 29);
        const sb = L.shopBtn; ctx.fillStyle = S.data.shop ? '#f0c95a' : '#ffe7a0'; BG.U.rr(ctx, sb.x, sb.y, sb.w, sb.h, 9); ctx.fill();
        ctx.fillStyle = '#3a2a08'; ctx.font = '700 13px system-ui'; ctx.textAlign = 'center'; ctx.fillText(S.data.shop ? 'Schließen' : '🛒 Shop', sb.x + sb.w / 2, sb.y + sb.h / 2 + 1);
        if (L.panel) {
          const P = L.panel; ctx.fillStyle = 'rgba(30,24,10,.86)'; BG.U.rr(ctx, P.x, P.y, P.w, P.h, 14); ctx.fill();
          ctx.fillStyle = '#ffe7a0'; ctx.textAlign = 'left'; ctx.font = '700 14px system-ui'; ctx.fillText('Münz-Shop', P.x + 14, P.y + 18);
          ctx.font = '11px system-ui'; ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillText('gilt für Bronze, Silber und Gold', P.x + 100, P.y + 19);
          for (const r of L.list) {
            let label, right, ok;
            if (r.u) { const lv = G.up[r.u.id] || 0, c = mgCost(r.u, lv); label = `${r.u.name} (${lv})`; right = lv >= r.u.max ? 'max' : mgFmt(c); ok = lv < r.u.max && G.score >= c; }
            else { const own = G.own[r.it.id]; label = r.it.name; right = own ? (r.it.kind === 'music' ? (G.track === r.it.id ? '▶ an' : 'aus') : '✓') : mgFmt(r.it.price); ok = own || G.score >= r.it.price; }
            ctx.fillStyle = ok ? 'rgba(255,231,160,.16)' : 'rgba(255,255,255,.05)'; BG.U.rr(ctx, r.x, r.y, r.w, r.h, 7); ctx.fill();
            ctx.fillStyle = ok ? '#fff' : 'rgba(255,255,255,.45)'; ctx.textAlign = 'left'; ctx.font = '13px system-ui'; ctx.fillText(label, r.x + 10, r.y + r.h / 2 + 1);
            ctx.textAlign = 'right'; ctx.fillStyle = ok ? '#ffd34e' : 'rgba(255,211,78,.45)'; ctx.fillText(right, r.x + r.w - 10, r.y + r.h / 2 + 1);
          }
        }
        ctx.restore();
      },
      draw(S) {
        const { ctx, w, h, t } = S, dt = Math.min(S.dt, 0.05), G = S.data.G;
        sky(ctx, w, h, [C[3], mix(C[3], C[1], 0.25)]);
        const brush = S.cache('brush', w, h, g => { const r = seeded(4); g.globalAlpha = 0.07; for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.5 ? '#fff' : C[2]; g.fillRect(0, r() * h, w, 1); } });
        ctx.drawImage(brush, 0, 0, w, h);
        const k = ((t * 0.12) % 1.6) - 0.3, sx = k * (w + h);
        const g = ctx.createLinearGradient(sx - 160, 0, sx + 160, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.save(); ctx.transform(1, 0, -0.5, 1, 0, 0); ctx.fillStyle = g; ctx.fillRect(sx - 160, 0, 320 + h, h); ctx.restore();
        for (const hg of S.data.hang) {
          hg.v += -hg.a * 6 * dt; hg.v *= 0.985; hg.a += hg.v; hg.a = clamp(hg.a, -0.9, 0.9);
          ctx.save(); ctx.translate(hg.x, 70); ctx.rotate(hg.a);
          ctx.fillStyle = '#3a6ff7'; ctx.fillRect(-10, 0, 8, 110); ctx.fillStyle = '#e5484d'; ctx.fillRect(2, 0, 8, 110);
          coin(ctx, { x: 0, y: 140, r: 32, rot: 0, medal: true }, t);
          ctx.restore();
        }
        // gekaufte Deko steht unten rechts auf einem Regalbrett
        const decos = MG_ITEMS.filter(it => it.kind === 'deco' && G.own[it.id]);
        if (decos.length) {
          const sy = h - 30, x0 = w - 30 - decos.length * 74;
          ctx.fillStyle = 'rgba(90,60,20,.5)'; ctx.fillRect(x0 - 12, sy, decos.length * 74 + 20, 6);
          decos.forEach((it, i) => this.deco(ctx, it.id, x0 + 30 + i * 74, sy, t));
        }
        const m = S.mouse;
        if (m.inside && m.bg) S.data.trail.push({ x: m.x, y: m.y, a: 1 });
        ctx.globalCompositeOperation = 'lighter';
        S.data.trail = S.data.trail.filter(p => { p.a -= dt * 2.5; if (p.a <= 0) return false; ctx.globalAlpha = p.a * 0.5; ctx.drawImage(glow('rgba(255,255,240,.9)', 32), p.x - 10, p.y - 10, 20, 20); return true; }).slice(-30);
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
        // Münzregen (Regenmünzen kann man im Flug anklicken = ×3)
        S.data.rain -= dt;
        if (S.data.rain < 0) { S.data.rain = rnd(25, 45) / (1 + 0.35 * (G.up.rain || 0)); for (let i = 0; i < 8 + 2 * (G.up.rain || 0); i++) S.data.coins.push({ x: rnd(0, w), y: -20 - i * 30, vx: rnd(-20, 20), vy: 0, r: rnd(12, 15), rot: rnd(0, 6), vr: rnd(6, 12), rest: false, catch: true }); }
        // passives Prägen
        if (perSec(G)) { S.data.acc += perSec(G) * dt; if (S.data.acc >= 1) { const n = Math.floor(S.data.acc); S.data.acc -= n; G.score += n; G.total += n; } }
        const pile = S.data.pile;
        for (const c of S.data.coins) {
          if (!c.rest) {
            c.vy += (c.catch ? 500 : 1100) * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt;
            if (c.x < c.r || c.x > w - c.r) c.vx *= -0.6;
            const bi = clamp(Math.round(c.x / 8), 0, pile.length - 1), floor = h - pile[bi] - c.r * 0.35;
            if (c.y > floor) { c.catch = false; c.y = floor; if (Math.abs(c.vy) > 160) { c.vy *= -0.38; c.vx *= 0.6; } else { c.rest = true; c.rot = Math.PI / 2 - 0.2; for (let k = -2; k <= 2; k++) if (pile[bi + k] !== undefined) pile[bi + k] = Math.min(60, pile[bi + k] + (k ? 1.5 : 3)); } }
          }
          if (c.catch) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5; ctx.drawImage(glow('rgba(255,240,180,.9)', 32), c.x - c.r * 2, c.y - c.r * 2, c.r * 4, c.r * 4); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
          coin(ctx, c, t);
        }
        if (S.data.coins.length > 90) S.data.coins.splice(0, S.data.coins.length - 90);
        // Punkte-Popups
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        S.data.pops = S.data.pops.filter(p => { p.y -= 40 * dt; p.a -= dt * 0.9; if (p.a <= 0) return false; ctx.globalAlpha = p.a; ctx.font = `800 ${p.lucky ? 22 : 16}px system-ui`; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(60,40,0,.6)'; ctx.strokeText(p.txt, p.x, p.y); ctx.fillStyle = p.lucky ? '#ffef6a' : '#fff'; ctx.fillText(p.txt, p.x, p.y); return true; });
        ctx.globalAlpha = 1;
        this.drawUI(S, ctx);
        S.data.saveT += dt; if (S.data.saveT > 3) { S.data.saveT = 0; this.save(S); }
        MG_MUSIC.tick(G.track && G.own[G.track] ? G.track : '', true);
      }
    };
  }
  BG.register('gold', medalScene('gold'));
  BG.register('silver', medalScene('silver'));
  BG.register('bronze', medalScene('bronze'));

  // =====================================================================
  // NEON – Leuchtschilder, die manchmal flackern oder ausfallen
  // CYBERPUNK – Hochhäuser, fliegende Autos, Regen, nasse Straße
  // =====================================================================
  function neonSprite(draw, col, w, h) {
    const mk = on => {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d'); g.lineCap = 'round'; g.lineJoin = 'round';
      if (on) { g.shadowColor = col; g.shadowBlur = 18; g.strokeStyle = col; g.lineWidth = 6; draw(g); g.shadowBlur = 6; g.strokeStyle = '#fff'; g.lineWidth = 2; draw(g); }
      else { g.strokeStyle = 'rgba(120,120,140,.35)'; g.lineWidth = 5; draw(g); }
      return c;
    };
    return { on: mk(true), off: mk(false) };
  }
  BG.register('neon', {
    replace: true, noFX: false, fps: 30,
    init(S) {
      const txt = (s, size) => g => { g.font = `bold ${size}px "Arial Rounded MT Bold", system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeText(s, g.canvas.width / 2, g.canvas.height / 2); };
      const signs = [
        [txt('TIPP', 54), '#ff2bd6', 220, 90], [txt('FIT', 54), '#00e5ff', 170, 90], [txt('10 ✋', 44), '#ffe14d', 200, 80],
        [g => { g.beginPath(); g.moveTo(60, 30); g.bezierCurveTo(60, 10, 25, 10, 25, 38); g.bezierCurveTo(25, 62, 60, 80, 60, 90); g.bezierCurveTo(60, 80, 95, 62, 95, 38); g.bezierCurveTo(95, 10, 60, 10, 60, 30); g.stroke(); }, '#ff5f7a', 120, 110],
        [g => { g.beginPath(); g.moveTo(70, 10); g.lineTo(40, 58); g.lineTo(64, 58); g.lineTo(48, 100); g.lineTo(90, 44); g.lineTo(64, 44); g.lineTo(80, 10); g.closePath(); g.stroke(); }, '#7dff6a', 130, 110],
        [txt('OPEN 24/7', 30), '#a77bff', 220, 60]
      ];
      const W = S.w, H = S.h, side = W < 900;
      const pos = side ? [[0.5, 0.12], [0.5, 0.8]] : [[0.07, 0.18], [0.92, 0.2], [0.08, 0.5], [0.93, 0.55], [0.07, 0.8], [0.92, 0.84]];
      S.data.signs = pos.map((p, i) => { const sp = signs[i % signs.length]; return Object.assign(neonSprite(sp[0], sp[1], sp[2], sp[3]), { x: p[0] * W, y: p[1] * H, col: sp[1], st: 'on', k: 0 }); });
      S.data.next = rnd(2, 5);
    },
    draw(S) {
      const { ctx, w, h, t, dt } = S;
      const wall = S.cache('wall', w, h, g => {
        g.fillStyle = '#100818'; g.fillRect(0, 0, w, h);
        g.strokeStyle = 'rgba(255,255,255,.035)'; g.lineWidth = 1;
        for (let y = 0, r = 0; y < h; y += 22, r++) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = (r % 2) * 24; x < w; x += 48) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 22); g.stroke(); } }
        const fl = g.createLinearGradient(0, h * 0.86, 0, h); fl.addColorStop(0, '#0a0610'); fl.addColorStop(1, '#16101e'); g.fillStyle = fl; g.fillRect(0, h * 0.86, w, h);
      });
      ctx.drawImage(wall, 0, 0, w, h);
      S.data.next -= dt;
      if (S.data.next < 0) { const s = pick(S.data.signs); s.st = Math.random() < 0.35 ? 'dead' : 'flicker'; s.k = s.st === 'dead' ? rnd(1.5, 3) : rnd(0.4, 1.2); S.data.next = rnd(3, 7); }
      for (const s of S.data.signs) {
        let on = true;
        if (s.st !== 'on') { s.k -= dt; if (s.st === 'flicker') on = Math.random() < 0.45; else on = s.k < 0.3 ? Math.random() < 0.5 : false; if (s.k <= 0) s.st = 'on'; }
        const img = on ? s.on : s.off;
        if (on) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + 0.05 * Math.sin(t * 50); ctx.drawImage(glow(s.col.replace('#', '') ? s.col + '88' : s.col, 128), s.x - s.on.width * 0.8, s.y - s.on.height, s.on.width * 1.6, s.on.height * 2); ctx.globalCompositeOperation = 'source-over'; }
        ctx.globalAlpha = on ? 0.95 : 1; ctx.drawImage(img, s.x - img.width / 2, s.y - img.height / 2);
        // Spiegelung auf dem nassen Boden
        if (on && s.y > h * 0.4) { ctx.save(); ctx.globalAlpha = 0.18; ctx.translate(s.x, h * 0.86 * 2 - s.y + 30); ctx.scale(1, -0.5); ctx.drawImage(img, -img.width / 2, -img.height / 2); ctx.restore(); }
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(255,255,255,.05)';
      for (let i = 0; i < 6; i++) { const y = h * 0.88 + i * 9 + Math.sin(t + i) * 2; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      // v2.0: Neon-Spur der Maus (verblasst, Farbe wandert)
      const m = S.mouse, tr = S.data.ntrail || (S.data.ntrail = []);
      if (m.inside) { const l = tr[tr.length - 1]; if (!l || Math.hypot(l.x - m.x, l.y - m.y) > 3) tr.push({ x: m.x, y: m.y, a: 1, hue: (t * 60) % 360 }); }
      for (const p of tr) p.a -= dt * 1.4;
      while (tr.length && tr[0].a <= 0) tr.shift();
      if (tr.length > 120) tr.splice(0, tr.length - 120);
      if (tr.length > 1) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (let pass = 0; pass < 2; pass++) for (let i = 1; i < tr.length; i++) {
          const a = tr[i - 1], b = tr[i]; if (Math.hypot(a.x - b.x, a.y - b.y) > 80) continue;
          ctx.globalAlpha = Math.max(0, b.a) * (pass ? 0.9 : 0.25); ctx.strokeStyle = pass ? `hsl(${b.hue},100%,82%)` : `hsl(${b.hue},100%,58%)`;
          ctx.lineWidth = pass ? 2.5 * b.a + 0.5 : 12 * b.a + 2; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
        ctx.restore();
      }
    }
  });

  function skyline(g, w, base, hMin, hMax, col, win, seed, wMin = 40, wMax = 110) {
    const r = seeded(seed);
    for (let x = -20; x < w + 20;) {
      const bw = wMin + r() * (wMax - wMin), bh = hMin + r() * (hMax - hMin);
      g.fillStyle = col; g.fillRect(x, base - bh, bw, bh + 400);
      if (r() < 0.3) { g.fillRect(x + bw / 2 - 2, base - bh - 30, 4, 30); }
      if (win) for (let y = base - bh + 10; y < base - 6; y += 12) for (let xx = x + 6; xx < x + bw - 8; xx += 10) if (r() < 0.32) { g.fillStyle = pick(win); g.globalAlpha = 0.5 + r() * 0.5; g.fillRect(xx, y, 5, 6); g.globalAlpha = 1; }
      x += bw + r() * 6;
    }
  }
  BG.register('cyber', {
    replace: true, noFX: false, fps: 30,
    init(S) {
      S.data.cars = Array.from({ length: Math.round(10 * Math.max(0.4, S.q)) }, () => newCar(S));
      S.data.rain = Array.from({ length: Math.round(220 * S.q) }, () => ({ x: rnd(0, S.w), y: rnd(0, S.h), v: rnd(700, 1000), l: rnd(10, 22) }));
    },
    draw(S) {
      const { ctx, w, h, t, dt } = S;
      const city = S.cache('city', w, h, g => {
        const sk = g.createLinearGradient(0, 0, 0, h); sk.addColorStop(0, '#05040a'); sk.addColorStop(0.6, '#1a0a2e'); sk.addColorStop(1, '#2a0a3a'); g.fillStyle = sk; g.fillRect(0, 0, w, h);
        skyline(g, w, h * 0.78, h * 0.25, h * 0.55, '#120c22', ['#3a2a6a'], 1, 30, 70);
        skyline(g, w, h * 0.84, h * 0.15, h * 0.45, '#0b0816', ['#00e5ff', '#ff2bd6', '#ffe14d'], 2);
        g.fillStyle = '#06040c'; g.fillRect(0, h * 0.84, w, h);
      });
      ctx.drawImage(city, 0, 0, w, h);
      // nasse Straße: gespiegelte Lichter
      ctx.save(); ctx.globalAlpha = 0.22; ctx.translate(0, h * 0.84 * 2); ctx.scale(1, -1); ctx.drawImage(city, 0, h * 0.5, w, h * 0.34, 0, h * 0.5, w, h * 0.34); ctx.restore();
      // Werbetafel
      const bx = w * 0.82, by = h * 0.32, fl = Math.random() < 0.03 ? 0.3 : 1;
      ctx.globalAlpha = 0.75 * fl; ctx.fillStyle = vgrad(ctx, by, by + 70, ['#ff2bd6', '#6a2bff']); ctx.fillRect(bx, by, 110, 70);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 22px system-ui'; ctx.textAlign = 'center'; ctx.fillText('TIPP', bx + 55, by + 32); ctx.font = '13px system-ui'; ctx.fillText('10-FINGER-TURBO', bx + 55, by + 54);
      ctx.globalAlpha = 1;
      // fliegende Autos
      for (const c of S.data.cars) {
        c.x += c.v * dt;
        if (c.x < -120 || c.x > w + 120) Object.assign(c, newCar(S));
        const s = c.s;
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = c.v > 0 ? 'rgba(255,60,90,.35)' : 'rgba(180,230,255,.35)'; ctx.lineWidth = 3 * s;
        ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(c.x - Math.sign(c.v) * 60 * s, c.y); ctx.stroke();
        ctx.drawImage(glow('rgba(255,255,230,.9)', 32), c.x + Math.sign(c.v) * 14 * s - 8 * s, c.y - 8 * s, 16 * s, 16 * s);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#1a1a28'; U_rr(ctx, c.x - 14 * s, c.y - 5 * s, 28 * s, 9 * s, 4 * s); ctx.fill();
        ctx.fillStyle = c.col; ctx.fillRect(c.x - 10 * s, c.y + 3 * s, 20 * s, 1.5 * s);
      }
      // Regen
      ctx.strokeStyle = 'rgba(160,200,255,.28)'; ctx.lineWidth = 1; ctx.beginPath();
      for (const r of S.data.rain) { r.y += r.v * dt; r.x -= r.v * 0.15 * dt; if (r.y > h) { r.y = -20; r.x = rnd(0, w + 100); } ctx.moveTo(r.x, r.y); ctx.lineTo(r.x + r.l * 0.15, r.y - r.l); }
      ctx.stroke();
    }
  });
  function newCar(S) { const dir = Math.random() < 0.5 ? 1 : -1, s = rnd(0.5, 1.3); return { x: dir > 0 ? -100 : S.w + 100, y: rnd(0.15, 0.7) * S.h, v: dir * rnd(80, 220) * s, s, col: pick(['#00e5ff', '#ff2bd6', '#ffe14d']) }; }

  // =====================================================================
  // KIRSCHBLÜTE – Äste schütteln (anklicken/ziehen), Blütenteppich, Koi-Teich
  // =====================================================================
  function branchSprite(flip, seed, scale) {
    const W = Math.round(460 * scale), H = Math.round(240 * scale);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), r = seeded(seed), blooms = [];
    if (flip) { g.translate(W, 0); g.scale(-1, 1); }
    g.scale(scale, scale);
    const br = (x, y, a, len, wd, d) => {
      const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
      g.strokeStyle = '#5a2e24'; g.lineWidth = wd; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + x2) / 2 + (r() - 0.5) * 20, (y + y2) / 2 + (r() - 0.5) * 20, x2, y2); g.stroke();
      if (d > 0) { br(x2, y2, a + (r() - 0.3) * 0.8, len * 0.7, wd * 0.65, d - 1); br(x2, y2, a + (r() - 0.7) * 0.9, len * 0.65, wd * 0.6, d - 1); }
      if (d < 2) for (let k = 0; k < 5; k++) blooms.push([x2 + (r() - 0.5) * 34, y2 + (r() - 0.5) * 26]);
    };
    br(-10, 10, 0.35, 150, 16, 4);
    for (const [x, y] of blooms) {
      const rr = 6 + r() * 6;
      for (let k = 0; k < 5; k++) { g.fillStyle = ['#ffc2d6', '#ffb0cb', '#ffd9e6', '#ff9fc0'][(k + Math.floor(x)) % 4]; g.beginPath(); g.ellipse(x + Math.cos(k * 1.256) * rr * 0.55, y + Math.sin(k * 1.256) * rr * 0.55, rr * 0.5, rr * 0.38, k * 1.256, 0, TAU); g.fill(); }
      g.fillStyle = '#e85d93'; g.beginPath(); g.arc(x, y, rr * 0.2, 0, TAU); g.fill();
    }
    return { img: c, blooms: blooms.map(([x, y]) => [(flip ? 460 - x : x) * scale, y * scale]) };
  }
  // v24: ganzer Kirschbaum (Stamm vom Boden, große Blütenkrone) für den linken/rechten Rand
  function cherryTree(flip, seed, sc) {
    const W = Math.round(820 * sc), H = Math.round(860 * sc);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), r = seeded(seed), blooms = [], tips = [];
    g.save();
    if (flip) { g.translate(W, 0); g.scale(-1, 1); }
    g.scale(sc, sc);
    const br = (x, y, a, len, wd, d) => {
      const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
      const gr = g.createLinearGradient(x - wd, 0, x + wd, 0); gr.addColorStop(0, '#3e1f18'); gr.addColorStop(0.5, '#6a3a2c'); gr.addColorStop(1, '#3e1f18');
      g.strokeStyle = gr; g.lineWidth = wd; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + x2) / 2 + (r() - 0.5) * len * 0.3, (y + y2) / 2 + (r() - 0.5) * len * 0.2, x2, y2); g.stroke();
      if (d > 0) {
        const n = d > 3 ? 2 : 2 + (r() < 0.4 ? 1 : 0);
        for (let k = 0; k < n; k++) br(x2, y2, a + (k - (n - 1) / 2) * (0.55 + r() * 0.35) + (r() - 0.5) * 0.3, len * (0.68 + r() * 0.12), wd * 0.66, d - 1);
      } else tips.push([x2, y2]);
      if (d < 3) for (let k = 0; k < 4; k++) blooms.push([x2 + (r() - 0.5) * 60, y2 + (r() - 0.5) * 44]);
    };
    br(230, 860, -Math.PI / 2 + 0.16, 190, 42, 6);
    // weiche Blüten-Wolken für eine volle Krone
    for (const [x, y] of tips) for (let k = 0; k < 2; k++) {
      const rr = 34 + r() * 30, cx = x + (r() - 0.5) * 50, cy = y + (r() - 0.5) * 40;
      const gr = g.createRadialGradient(cx - rr * 0.3, cy - rr * 0.3, rr * 0.1, cx, cy, rr);
      gr.addColorStop(0, 'rgba(255,225,236,.95)'); gr.addColorStop(0.6, 'rgba(255,182,207,.85)'); gr.addColorStop(1, 'rgba(240,140,180,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, rr, 0, TAU); g.fill();
    }
    for (const [x, y] of blooms) {
      const rr = 6 + r() * 6;
      for (let k = 0; k < 5; k++) { g.fillStyle = ['#ffc2d6', '#ffb0cb', '#ffd9e6', '#ff9fc0'][(k + Math.floor(x)) % 4]; g.beginPath(); g.ellipse(x + Math.cos(k * 1.256) * rr * 0.55, y + Math.sin(k * 1.256) * rr * 0.55, rr * 0.5, rr * 0.38, k * 1.256, 0, TAU); g.fill(); }
      g.fillStyle = '#e85d93'; g.beginPath(); g.arc(x, y, rr * 0.2, 0, TAU); g.fill();
    }
    g.restore();
    return { img: c, blooms: blooms.concat(tips).map(([x, y]) => [(flip ? 820 - x : x) * sc, y * sc]), baseX: (flip ? 820 - 230 : 230) * sc };
  }
  function petal(ctx, p) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.scale(Math.cos(p.f) * 0.8 + 0.2, 1);
    ctx.fillStyle = p.c; ctx.beginPath(); ctx.moveTo(0, -p.s); ctx.bezierCurveTo(p.s, -p.s * 0.4, p.s * 0.6, p.s, 0, p.s); ctx.bezierCurveTo(-p.s * 0.6, p.s, -p.s, -p.s * 0.4, 0, -p.s); ctx.fill();
    ctx.restore();
  }
  BG.register('sakura', {
    replace: true, noFX: true, fps: 30,
    init(S) {
      // v24: zwei große Kirschbäume am Rand statt einzelner Äste
      const sc = Math.min(S.h / 900, S.w < 700 ? 0.5 : 1);
      S.data.br = [false, true].map((flip, i) => {
        const tr = cherryTree(flip, 5 + i * 9, sc);
        return Object.assign(tr, { flip, a: 0, v: 0, x: flip ? S.w - tr.img.width + tr.img.width * 0.2 : -tr.img.width * 0.2, y: S.h * 0.95 - tr.img.height });
      });
      S.data.pet = []; S.data.carpet = null; S.data.ripples = [];
      S.data.koi = [0, 1, 2, 3].map(i => ({ u: rnd(-0.5, 0.5), v: rnd(-0.4, 0.4), ang: rnd(0, 6), sp: rnd(0.07, 0.11), turn: 0, hist: [], seed: i * 7 + 3,
        body: ['#ff6a1f', '#ffffff', '#ffb347', '#f4f1ea'][i], spot: ['#ffffff', '#e5484d', '#1d1d1d', '#ff6a1f'][i], spot2: ['#1d1d1d', '#1d1d1d', '#ffffff', '#1d1d1d'][i] }));
      const pd = this.pond(S); S.data.lily = Array.from({ length: 5 }, (_, i) => ({ u: rnd(-0.75, 0.75), v: rnd(-0.55, 0.55), r: rnd(9, 15), a: rnd(0, 6), fl: i % 2 === 0 }));
    },
    hitBranch(S, x, y) {
      for (const b of S.data.br) { if (x > b.x && x < b.x + b.img.width && y > b.y && y < b.y + b.img.height * 0.75) return b; }
      return null;
    },
    shake(S, b, f) {
      b.v += (b.flip ? -1 : 1) * f * 0.012;
      // v2.0: frühere Blüten bleiben – wird es zu voll, kommen weniger neue dazu (nie werden alte gelöscht)
      const n = Math.min(Math.round(18 + f * 14), Math.max(0, 900 - S.data.pet.length));
      for (let k = 0; k < n; k++) { const bl = pick(b.blooms); S.data.pet.push(this.mkPetal(S, b.x + bl[0], b.y + bl[1])); }
      const s = BG.U.sound(); if (s && s.noise) s.noise({ dur: 0.25, vol: 0.05, bus: 'sfx', highpass: 3000 });
    },
    mkPetal(S, x, y) { return { x, y, vx: rnd(10, 50), vy: rnd(20, 50), a: rnd(0, 6), va: rnd(-2, 2), f: rnd(0, 6), vf: rnd(3, 7), s: rnd(4, 7), c: pick(['#ffc2d6', '#ffb0cb', '#ffd9e6', '#ff9fc0']) }; },
    pointer(S, type, p) {
      if (type === 'down' && p.bg) {
        const b = this.hitBranch(S, p.x, p.y);
        if (b) { this.shake(S, b, 2.5); S.data.drag = b; return true; }
        if (this.inPond(S, p.x, p.y)) { S.data.ripples.push({ x: p.x, y: p.y, r: 2, a: 1 }); return true; }
      }
      if (type === 'move' && S.data.drag && S.mouse.down) { const sp = Math.hypot(S.mouse.vx || 0, S.mouse.vy || 0); if (sp > 6) this.shake(S, S.data.drag, Math.min(3, sp / 12)); }
      if (type === 'up') S.data.drag = null;
    },
    drawPond(S, ctx, pd, t, dt) {
      const { x, y, rx, ry } = pd;
      const rim = S.cache('pondrim', Math.ceil(rx * 2 + 60), Math.ceil(ry * 2 + 40), g => {
        const cx = rx + 30, cy = ry + 20, r = seeded(12);
        g.fillStyle = 'rgba(90,110,70,.35)'; g.beginPath(); g.ellipse(cx, cy + 4, rx + 24, ry + 12, 0, 0, TAU); g.fill();
        for (let k = 0; k < 46; k++) {
          const a = k / 46 * TAU + r() * 0.05, sx = cx + Math.cos(a) * (rx + 8), sy = cy + Math.sin(a) * (ry + 5), sr = 7 + r() * 7;
          const gr = g.createRadialGradient(sx - sr * 0.3, sy - sr * 0.4, 1, sx, sy, sr); gr.addColorStop(0, '#d9d2c8'); gr.addColorStop(1, '#8f877d');
          g.fillStyle = gr; g.beginPath(); g.ellipse(sx, sy, sr, sr * 0.62, r() * 0.6, 0, TAU); g.fill();
        }
        for (let k = 0; k < 30; k++) { const a = r() * TAU, sx = cx + Math.cos(a) * (rx + 16), sy = cy + Math.sin(a) * (ry + 9); g.strokeStyle = r() < 0.5 ? '#6f9a52' : '#86b062'; g.lineWidth = 1.5; for (let j = 0; j < 4; j++) { g.beginPath(); g.moveTo(sx + j * 2, sy); g.quadraticCurveTo(sx + j * 2 + 2, sy - 6, sx + j * 3 - 2, sy - 10 - r() * 6); g.stroke(); } }
      });
      ctx.drawImage(rim, x - rx - 30, y - ry - 20);
      ctx.save(); ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.clip();
      const wg = ctx.createLinearGradient(0, y - ry, 0, y + ry); wg.addColorStop(0, '#2c6f80'); wg.addColorStop(0.5, '#3f8c98'); wg.addColorStop(1, '#6fb3b8');
      ctx.fillStyle = wg; ctx.fillRect(x - rx, y - ry, rx * 2, ry * 2);
      // Tiefe: dunkler Rand innen
      const dg = ctx.createRadialGradient(x, y + ry * 0.2, ry * 0.3, x, y, rx); dg.addColorStop(0, 'rgba(10,40,50,0)'); dg.addColorStop(1, 'rgba(10,40,50,.45)');
      ctx.fillStyle = dg; ctx.fillRect(x - rx, y - ry, rx * 2, ry * 2);
      // Kois (unter der Oberfläche)
      for (const k of S.data.koi) {
        k.turn += (Math.random() - 0.5) * dt * 2.4; k.turn *= 0.97;
        const d = Math.hypot(k.u, k.v * 1.2);
        if (d > 0.62) { const want = Math.atan2(-k.v, -k.u); let da = ((want - k.ang + Math.PI * 3) % TAU) - Math.PI; k.turn += da * dt * 1.6; }
        k.ang += k.turn * dt * 2; k.u += Math.cos(k.ang) * k.sp * dt; k.v += Math.sin(k.ang) * k.sp * dt * 1.6;
        const px = x + k.u * rx, py = y + k.v * ry;
        k.hist.unshift([px, py]); if (k.hist.length > 14) k.hist.pop();
        this.koi(ctx, k, t);
      }
      // Spiegelung von Himmel und Bäumen
      ctx.globalAlpha = 0.25; const rg = ctx.createLinearGradient(0, y - ry, 0, y + ry); rg.addColorStop(0, 'rgba(255,220,235,.9)'); rg.addColorStop(0.4, 'rgba(255,255,255,0)');
      ctx.fillStyle = rg; ctx.fillRect(x - rx, y - ry, rx * 2, ry * 2); ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1;
      for (let k = 0; k < 6; k++) { const yy = y - ry * 0.6 + k * ry * 0.25, o = Math.sin(t * 0.8 + k) * 20; ctx.beginPath(); ctx.moveTo(x - rx * 0.6 + o, yy); ctx.lineTo(x - rx * 0.6 + o + 30 + k * 6, yy); ctx.stroke(); }
      // Seerosen
      for (const l of S.data.lily) {
        const lx = x + l.u * rx + Math.sin(t * 0.3 + l.a) * 2, ly = y + l.v * ry;
        ctx.fillStyle = 'rgba(20,50,30,.25)'; ctx.beginPath(); ctx.ellipse(lx + 2, ly + 2, l.r, l.r * 0.42, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#4f9a4a'; ctx.beginPath(); ctx.ellipse(lx, ly, l.r, l.r * 0.42, 0, l.a + 0.25, l.a + TAU - 0.25); ctx.lineTo(lx, ly); ctx.fill();
        ctx.strokeStyle = 'rgba(30,80,30,.5)'; ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx - l.r * 0.7, ly + 1); ctx.stroke();
        if (l.fl) { for (let j = 0; j < 6; j++) { ctx.fillStyle = j % 2 ? '#ffd0e0' : '#ffb2cb'; ctx.beginPath(); ctx.ellipse(lx + Math.cos(j) * 3, ly - 3 + Math.sin(j) * 1.2, 3.2, 1.6, j, 0, TAU); ctx.fill(); } ctx.fillStyle = '#ffe36e'; ctx.beginPath(); ctx.arc(lx, ly - 3.5, 1.5, 0, TAU); ctx.fill(); }
      }
      ctx.restore();
    },
    koi(ctx, k, t) {
      const H = k.hist; if (H.length < 4) return;
      const L = 30, n = 8, pts = [];
      // Wirbelsäule entlang der Bahn, Länge L
      let acc = 0; pts.push(H[0]);
      for (let i = 1; i < H.length && pts.length < n; i++) { const dx = H[i][0] - H[i - 1][0], dy = H[i][1] - H[i - 1][1]; acc += Math.hypot(dx, dy); if (acc >= L / n * pts.length) pts.push(H[i]); }
      while (pts.length < n) { const a = pts[pts.length - 1], b = pts[pts.length - 2] || [a[0] + 1, a[1]]; pts.push([a[0] + (a[0] - b[0]) || a[0] - 3, a[1] + (a[1] - b[1])]); }
      const wag = Math.sin(t * 7 + k.seed) * 2.5;
      const L2 = [], R2 = [];
      for (let i = 0; i < n; i++) {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], ang = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2;
        const wd = [3.6, 5.2, 5.8, 5.4, 4.6, 3.4, 2.2, 1.2][i], off = i > 4 ? wag * (i - 4) / 3 : 0;
        const cx = pts[i][0] + Math.cos(ang) * off, cy = pts[i][1] + Math.sin(ang) * off;
        L2.push([cx + Math.cos(ang) * wd, cy + Math.sin(ang) * wd * 0.7]); R2.push([cx - Math.cos(ang) * wd, cy - Math.sin(ang) * wd * 0.7]);
      }
      // Schatten
      ctx.fillStyle = 'rgba(0,30,40,.25)'; ctx.beginPath(); L2.forEach(([px, py], i) => i ? ctx.lineTo(px + 3, py + 4) : ctx.moveTo(px + 3, py + 4)); for (let i = n - 1; i >= 0; i--) ctx.lineTo(R2[i][0] + 3, R2[i][1] + 4); ctx.fill();
      // Brustflossen
      const p1 = pts[2], p0 = pts[1], fa = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(p1[0] + Math.cos(fa + sd * 1.9) * 6, p1[1] + Math.sin(fa + sd * 1.9) * 4, 5, 2.4, fa + sd * (0.9 + Math.sin(t * 5 + k.seed) * 0.3), 0, TAU); ctx.fill(); }
      // Körper
      ctx.fillStyle = k.body; ctx.beginPath(); L2.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)); for (let i = n - 1; i >= 0; i--) ctx.lineTo(R2[i][0], R2[i][1]); ctx.closePath(); ctx.fill();
      // Flecken
      ctx.save(); ctx.clip();
      ctx.fillStyle = k.spot; ctx.beginPath(); ctx.ellipse(pts[2][0], pts[2][1], 6, 3.5, fa, 0, TAU); ctx.ellipse(pts[5][0], pts[5][1], 4, 3, fa, 0, TAU); ctx.fill();
      ctx.fillStyle = k.spot2; ctx.beginPath(); ctx.arc(pts[3][0] + 2, pts[3][1] - 1, 2, 0, TAU); ctx.fill();
      ctx.restore();
      // Schwanzflosse
      const tl = pts[n - 1], tb = pts[n - 2], ta = Math.atan2(tl[1] - tb[1], tl[0] - tb[0]) + wag * 0.08;
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.moveTo(tl[0], tl[1]); ctx.quadraticCurveTo(tl[0] + Math.cos(ta - 0.6) * 9, tl[1] + Math.sin(ta - 0.6) * 9, tl[0] + Math.cos(ta - 0.5) * 12, tl[1] + Math.sin(ta - 0.5) * 12);
      ctx.quadraticCurveTo(tl[0] + Math.cos(ta) * 6, tl[1] + Math.sin(ta) * 6, tl[0] + Math.cos(ta + 0.5) * 12, tl[1] + Math.sin(ta + 0.5) * 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#111'; const hd = pts[0], ha = Math.atan2(pts[0][1] - pts[1][1], pts[0][0] - pts[1][0]);
      for (const sd of [-1, 1]) { ctx.beginPath(); ctx.arc(hd[0] + Math.cos(ha + sd * 1.2) * 2.4 - Math.cos(ha) * 1, hd[1] + Math.sin(ha + sd * 1.2) * 1.8, 0.9, 0, TAU); ctx.fill(); }
    },
    cursor(S, x, y) { return this.hitBranch(S, x, y) ? 'grab' : this.inPond(S, x, y) ? 'pointer' : ''; },
    pond(S) { return { x: S.w * 0.7, y: S.h * 0.935, rx: Math.min(230, S.w * 0.16), ry: Math.min(44, S.h * 0.05) }; },
    inPond(S, x, y) { const p = this.pond(S); return ((x - p.x) / p.rx) ** 2 + ((y - p.y) / p.ry) ** 2 < 1; },
    draw(S) {
      const { ctx, w, h, t, dt } = S;
      sky(ctx, w, h, ['#ffe9f1', '#fdf3f6', '#f1e8f6']);
      const land = S.cache('land', w, h, g => {
        g.fillStyle = 'rgba(190,170,210,.5)'; g.beginPath(); g.moveTo(w * 0.35, h * 0.86); g.lineTo(w * 0.5, h * 0.55); g.lineTo(w * 0.65, h * 0.86); g.fill();
        g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.moveTo(w * 0.46, h * 0.62); g.lineTo(w * 0.5, h * 0.55); g.lineTo(w * 0.54, h * 0.62); g.lineTo(w * 0.52, h * 0.64); g.lineTo(w * 0.5, h * 0.61); g.lineTo(w * 0.48, h * 0.64); g.fill();
        g.fillStyle = '#e8d6e4'; ridge(g, w, h * 0.92, h * 0.06, 31); g.fill();
        g.fillStyle = '#d8eecd'; g.fillRect(0, h * 0.94, w, h);
      });
      ctx.drawImage(land, 0, 0, w, h);
      // Teppich aus gefallenen Blüten
      if (!S.data.carpet) { S.data.carpet = document.createElement('canvas'); S.data.carpet.width = w; S.data.carpet.height = 60; }
      ctx.drawImage(S.data.carpet, 0, h - 60);
      // Koi-Teich (v2.0: Steinrand, Spiegelung, Seerosen, geschmeidige Kois)
      const pd = this.pond(S);
      this.drawPond(S, ctx, pd, t, dt);
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.2;
      S.data.ripples = S.data.ripples.filter(r => { r.r += 22 * dt; r.a -= dt * 0.7; if (r.a <= 0) return false; ctx.globalAlpha = r.a; ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.35, 0, 0, TAU); ctx.stroke(); return true; });
      ctx.globalAlpha = 1;
      // Äste (federn nach dem Schütteln zurück)
      for (const b of S.data.br) {
        b.v += -b.a * 40 * dt; b.v *= 0.92; b.a += b.v * dt * 10; b.a = clamp(b.a, -0.06, 0.06);
        const sway = Math.sin(t * 0.8 + (b.flip ? 1 : 0)) * 0.006;
        const bx = b.x + b.baseX, by = b.y + b.img.height;   // Drehpunkt am Stammfuß
        ctx.save(); ctx.translate(bx, by); ctx.rotate(b.a + sway); ctx.drawImage(b.img, -b.baseX, -b.img.height); ctx.restore();
      }
      // fallende Blüten (v24: deutlich mehr)
      const rate = 0.55 * S.q * dt * 30;
      for (let k = 0; k < Math.floor(rate) + (Math.random() < rate % 1 ? 1 : 0) && S.data.pet.length < 650; k++) { const b = pick(S.data.br), bl = pick(b.blooms); S.data.pet.push(this.mkPetal(S, b.x + bl[0], b.y + bl[1])); }
      if (Math.random() < 0.12 && S.data.pet.length < 700) S.data.pet.push(this.mkPetal(S, rnd(0, w), -10));
      const cv = S.data.carpet.getContext('2d');
      S.data.pet = S.data.pet.filter(p => {
        p.vy = Math.min(p.vy + 20 * dt, 55); p.x += (p.vx + Math.sin(t + p.y * 0.02) * 20) * dt; p.y += p.vy * dt; p.a += p.va * dt; p.f += p.vf * dt;
        if (p.y > h - rnd(4, 40)) {
          if (this.inPond(S, p.x, p.y)) S.data.ripples.push({ x: p.x, y: p.y, r: 1, a: 0.8 });
          else { cv.save(); cv.translate(0, -(h - 60)); petal(cv, p); cv.restore(); }
          return false;
        }
        petal(ctx, p); return p.x < w + 20;
      });
      if (S.data.pet.length > 1200) S.data.pet.splice(0, S.data.pet.length - 1200);
      // der Teppich verblasst ganz langsam
      if (Math.random() < 0.02) { cv.globalCompositeOperation = 'destination-out'; cv.fillStyle = 'rgba(0,0,0,.03)'; cv.fillRect(0, 0, w, 60); cv.globalCompositeOperation = 'source-over'; }
    },
    resize(S) { S.data.carpet = null; this.init(S); }
  });

  // =====================================================================
  // WÜSTE (nur Tag) – Hitzeflimmern, Sandverwehungen, Karawane am Horizont
  // =====================================================================
  function camel(ctx, x, y, t, rider) {
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#5a3a22'; ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    for (let k = 0; k < 4; k++) { const ph = Math.sin(t * 4 + k * Math.PI / 2) * 5; const lx = -10 + k * 7; ctx.beginPath(); ctx.moveTo(lx, -10); ctx.lineTo(lx + ph, 4); ctx.stroke(); }
    ctx.beginPath(); ctx.ellipse(0, -14, 16, 7, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-3, -20, 7, 6, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(12, -16); ctx.quadraticCurveTo(22, -20, 20, -30); ctx.lineTo(26, -30); ctx.lineTo(24, -26); ctx.lineTo(16, -12); ctx.fill();
    if (rider) { ctx.fillStyle = '#2a4a7a'; ctx.fillRect(-6, -34, 8, 10); ctx.fillStyle = '#e8e0d0'; ctx.beginPath(); ctx.arc(-2, -37, 4, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  // v23: Kakteen und Oase
  function saguaro(g, x, y, s, seed) {
    const r = seeded(seed);
    g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = 'rgba(120,70,20,.25)'; g.beginPath(); g.ellipse(18, 2, 30, 5, 0, 0, TAU); g.fill();   // Schatten
    const body = (gx, gy, wd, ht) => {
      const gr = g.createLinearGradient(gx - wd / 2, 0, gx + wd / 2, 0); gr.addColorStop(0, '#4f8a3a'); gr.addColorStop(0.45, '#6fae4c'); gr.addColorStop(1, '#2f5f2a');
      g.fillStyle = gr; g.beginPath(); g.moveTo(gx - wd / 2, gy); g.lineTo(gx - wd / 2, gy - ht + wd / 2); g.arc(gx, gy - ht + wd / 2, wd / 2, Math.PI, 0); g.lineTo(gx + wd / 2, gy); g.fill();
      g.strokeStyle = 'rgba(30,60,20,.35)'; g.lineWidth = 0.8; for (const k of [-0.22, 0.05, 0.28]) { g.beginPath(); g.moveTo(gx + wd * k, gy); g.lineTo(gx + wd * k, gy - ht + wd * 0.6); g.stroke(); }
    };
    const arm = (side, ay, ah, len) => {
      const gr = g.createLinearGradient(0, 0, side * len, 0); gr.addColorStop(0, '#3f7a32'); gr.addColorStop(1, '#5e9e44');
      g.strokeStyle = gr; g.lineWidth = 10; g.lineCap = 'round';
      g.beginPath(); g.moveTo(0, ay); g.lineTo(side * (len - 6), ay); g.quadraticCurveTo(side * len, ay, side * len, ay - 8); g.lineTo(side * len, ay - ah); g.stroke();
    };
    arm(-1, -42 - r() * 12, 24 + r() * 14, 17); arm(1, -58 - r() * 10, 20 + r() * 16, 16);
    body(0, 0, 15, 100 + r() * 20);
    if (r() < 0.7) { g.fillStyle = '#ff6fa0'; g.beginPath(); g.arc(0, -108, 3.5, 0, TAU); g.fill(); g.fillStyle = '#ffe36e'; g.beginPath(); g.arc(0, -108, 1.4, 0, TAU); g.fill(); }
    g.restore();
  }
  function barrel(g, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = 'rgba(120,70,20,.25)'; g.beginPath(); g.ellipse(6, 1, 18, 4, 0, 0, TAU); g.fill();
    const gr = g.createRadialGradient(-4, -12, 2, 0, -10, 16); gr.addColorStop(0, '#7dbb56'); gr.addColorStop(1, '#3a6e2c');
    g.fillStyle = gr; g.beginPath(); g.ellipse(0, -10, 12, 11, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,240,200,.5)'; g.lineWidth = 0.6; for (let k = -2; k <= 2; k++) { g.beginPath(); g.ellipse(k * 4, -10, 1.5, 10, 0, 0, TAU); g.stroke(); }
    g.fillStyle = '#ffb347'; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(-4 + k * 4, -21, 2.2, 0, TAU); g.fill(); }
    g.restore();
  }
  function oasisPalm(g, x, y, s, lean) {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.strokeStyle = '#7a5a34'; g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(lean * 10, -30, lean * 16, -58); g.stroke();
    g.fillStyle = '#3f7d3a';
    for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.55; g.beginPath(); g.moveTo(lean * 16, -58); g.quadraticCurveTo(lean * 16 + Math.cos(a) * 18, -58 + Math.sin(a) * 14 - 8, lean * 16 + Math.cos(a) * 32, -58 + Math.sin(a) * 8 + 14); g.quadraticCurveTo(lean * 16 + Math.cos(a) * 16, -58 + Math.sin(a) * 10, lean * 16, -56); g.fill(); }
    g.restore();
  }
  function oasis(g, x, y, s) {
    g.save(); g.translate(x, y);
    g.fillStyle = '#6f9a45'; g.beginPath(); g.ellipse(0, 2, 120 * s, 16 * s, 0, 0, TAU); g.fill();
    const wg = g.createLinearGradient(0, -6 * s, 0, 10 * s); wg.addColorStop(0, '#8fd0f0'); wg.addColorStop(1, '#3a8fc0');
    g.fillStyle = wg; g.beginPath(); g.ellipse(4 * s, 4 * s, 78 * s, 9 * s, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(-30 * s, 2 * s, 26 * s, 1); g.fillRect(14 * s, 6 * s, 30 * s, 1);
    g.fillStyle = '#4f8a3a'; for (let k = 0; k < 9; k++) { g.beginPath(); g.arc((-105 + k * 26) * s, 0, (6 + (k % 3) * 3) * s, Math.PI, 0); g.fill(); }
    const P = [[-90, 0.9, -1], [-60, 1.15, -0.6], [-30, 0.8, 0.4], [55, 1.05, 0.8], [85, 0.85, 1], [100, 1.2, 0.5]];
    for (const [px, sc, l] of P) oasisPalm(g, px * s, 0, sc * s, l);
    // kleines Zelt
    g.fillStyle = '#e9e1cf'; g.beginPath(); g.moveTo(20 * s, 0); g.lineTo(34 * s, -16 * s); g.lineTo(48 * s, 0); g.fill();
    g.fillStyle = '#b5482e'; g.beginPath(); g.moveTo(31 * s, 0); g.lineTo(34 * s, -10 * s); g.lineTo(37 * s, 0); g.fill();
    g.restore();
  }
  // v24: In den Sand malen (Maus gedrückt ziehen) – die Spuren verwehen langsam.
  // Ab und zu zieht ein Sandsturm auf; dabei bleibt Sand auf der „Linse“ (vor allem) kleben –
  // mit der Maus darüberwischen macht sie sauber, sonst rieselt er von allein ab.
  // v2.0: Pyramiden und Sphinx (Licht von rechts, wo die Sonne steht)
  function pyramid(g, x, by, b, hgt, seed) {
    const r = seeded(seed), ax = x, ay = by - hgt, fx = x + b * 0.28, fy = by + b * 0.06;
    // Schatten auf dem Sand (nach links)
    g.fillStyle = 'rgba(140,90,40,.28)'; g.beginPath(); g.moveTo(x - b, by); g.lineTo(x - b - hgt * 0.6, by + b * 0.05); g.lineTo(fx, fy); g.fill();
    // linke (Schatten-)Seite
    let gr = g.createLinearGradient(x - b, 0, fx, 0); gr.addColorStop(0, '#b0814a'); gr.addColorStop(1, '#c79a5e');
    g.fillStyle = gr; g.beginPath(); g.moveTo(ax, ay); g.lineTo(x - b, by); g.lineTo(fx, fy); g.closePath(); g.fill();
    // rechte (Licht-)Seite
    gr = g.createLinearGradient(fx, 0, x + b, 0); gr.addColorStop(0, '#f2d39a'); gr.addColorStop(1, '#e3bd7c');
    g.fillStyle = gr; g.beginPath(); g.moveTo(ax, ay); g.lineTo(fx, fy); g.lineTo(x + b, by); g.closePath(); g.fill();
    // Steinlagen
    const n = Math.max(8, Math.round(hgt / 7));
    for (let i = 1; i < n; i++) {
      const k = i / n, ly = ay + (by - ay) * k, lfy = ay + (fy - ay) * k;
      const lx = ax + (x - b - ax) * k, mx = ax + (fx - ax) * k, rx = ax + (x + b - ax) * k;
      g.strokeStyle = 'rgba(120,80,35,.28)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(lx, ly); g.lineTo(mx, lfy); g.stroke();
      g.strokeStyle = 'rgba(150,105,50,.3)'; g.beginPath(); g.moveTo(mx, lfy); g.lineTo(rx, ly); g.stroke();
      if (r() < 0.5) { g.fillStyle = 'rgba(255,240,210,.25)'; const q = r(); g.fillRect(mx + (rx - mx) * q, ly - (ly - lfy) * (1 - q) - 2, 3, 1); }
    }
    // Kante + goldene Spitze
    g.strokeStyle = 'rgba(255,240,205,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(ax, ay); g.lineTo(fx, fy); g.stroke();
    const ck = 0.07; g.fillStyle = '#ffd86a'; g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax + (x - b - ax) * ck, ay + (by - ay) * ck); g.lineTo(ax + (fx - ax) * ck, ay + (fy - ay) * ck); g.lineTo(ax + (x + b - ax) * ck, ay + (by - ay) * ck); g.closePath(); g.fill();
    g.fillStyle = '#c99a2a'; g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax + (x - b - ax) * ck, ay + (by - ay) * ck); g.lineTo(ax + (fx - ax) * ck, ay + (fy - ay) * ck); g.fill();
  }
  function sphinx(g, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s);
    const L = '#ecc98c', M = '#d6ac6a', D = '#a97b44', DD = '#8a6235';
    g.fillStyle = 'rgba(140,90,40,.3)'; g.beginPath(); g.ellipse(-10, 3, 110, 8, 0, 0, TAU); g.fill();
    // Sockel
    g.fillStyle = D; g.fillRect(-96, -4, 180, 8); g.fillStyle = M; g.fillRect(-96, -6, 180, 3);
    // Hinterteil / Rücken
    let gr = g.createLinearGradient(0, -44, 0, 0); gr.addColorStop(0, L); gr.addColorStop(1, D);
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(80, -6); g.quadraticCurveTo(86, -30, 66, -38); g.quadraticCurveTo(30, -44, -8, -42); g.lineTo(-22, -40); g.lineTo(-30, -6); g.closePath(); g.fill();
    // Hinterbein
    g.fillStyle = M; g.beginPath(); g.ellipse(58, -16, 24, 13, -0.15, 0, TAU); g.fill();
    g.fillStyle = D; g.beginPath(); g.moveTo(40, -6); g.lineTo(76, -6); g.lineTo(78, -12); g.lineTo(44, -12); g.fill();
    // Schwanz
    g.strokeStyle = D; g.lineWidth = 3; g.beginPath(); g.moveTo(78, -10); g.quadraticCurveTo(70, -2, 52, -8); g.stroke();
    // Vorderpfoten (lang nach vorn)
    gr = g.createLinearGradient(0, -16, 0, -6); gr.addColorStop(0, L); gr.addColorStop(1, M);
    g.fillStyle = gr; for (const dy of [0, -5]) { g.beginPath(); g.moveTo(-30, -6 + dy * 0.2); g.lineTo(-86, -6 + dy * 0.2); g.quadraticCurveTo(-92, -10 + dy, -86, -15 + dy); g.lineTo(-34, -17 + dy); g.closePath(); g.fill(); }
    g.strokeStyle = 'rgba(120,80,40,.45)'; g.lineWidth = 0.8; for (const tx of [-86, -81, -76]) { g.beginPath(); g.moveTo(tx, -7); g.lineTo(tx, -14); g.stroke(); }
    // Brust
    g.fillStyle = M; g.beginPath(); g.moveTo(-22, -42); g.quadraticCurveTo(-40, -30, -36, -8); g.lineTo(-24, -8); g.quadraticCurveTo(-18, -26, -8, -40); g.fill();
    // Hals / Brustansatz verbindet Kopf und Körper
    gr = g.createLinearGradient(-44, 0, 0, 0); gr.addColorStop(0, M); gr.addColorStop(1, L);
    g.fillStyle = gr; g.beginPath(); g.moveTo(-40, -48); g.lineTo(-2, -50); g.quadraticCurveTo(6, -40, -4, -36); g.lineTo(-24, -8); g.lineTo(-38, -8); g.quadraticCurveTo(-46, -28, -40, -48); g.fill();
    // vordere Laschen des Kopftuchs
    g.fillStyle = M; g.beginPath(); g.moveTo(-40, -50); g.lineTo(-42, -28); g.lineTo(-33, -28); g.lineTo(-30, -48); g.fill();
    g.strokeStyle = 'rgba(110,75,35,.5)'; g.lineWidth = 1.2; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(-41.5, -46 + k * 4); g.lineTo(-31.5, -46 + k * 4); g.stroke(); }
    // Kopftuch (Nemes) – Rückseite + Laschen
    g.fillStyle = M; g.beginPath(); g.moveTo(-6, -46); g.lineTo(4, -62); g.lineTo(-4, -74); g.lineTo(-30, -76); g.lineTo(-40, -64); g.lineTo(-40, -40); g.lineTo(-30, -36); g.lineTo(-22, -46); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(110,75,35,.55)'; g.lineWidth = 1.6;
    for (let k = 0; k < 7; k++) { const yy = -72 + k * 4.6; g.beginPath(); g.moveTo(-38, yy + 4); g.lineTo(-2 - k * 0.6, yy); g.stroke(); }
    // Gesicht (Profil nach links)
    gr = g.createLinearGradient(-48, 0, -26, 0); gr.addColorStop(0, M); gr.addColorStop(1, L);
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(-30, -72); g.lineTo(-40, -71); g.quadraticCurveTo(-44, -66, -44, -62); g.lineTo(-48, -57); g.lineTo(-45, -55.5); g.lineTo(-45.5, -52); g.lineTo(-43, -51); g.quadraticCurveTo(-44, -47, -40, -45); g.lineTo(-28, -44); g.closePath(); g.fill();
    g.fillStyle = DD; g.beginPath(); g.ellipse(-37, -63.5, 2.6, 1.2, 0, 0, TAU); g.fill();
    g.strokeStyle = DD; g.lineWidth = 1; g.beginPath(); g.moveTo(-41, -66.5); g.lineTo(-34, -67.5); g.stroke();
    g.beginPath(); g.moveTo(-45, -52.5); g.lineTo(-41, -52.5); g.stroke();
    // Ohr + Uräus-Schlange
    g.fillStyle = M; g.beginPath(); g.ellipse(-25, -60, 3, 5, 0, 0, TAU); g.fill();
    g.fillStyle = '#c9962e'; g.beginPath(); g.ellipse(-38, -75, 2.4, 3.6, -0.3, 0, TAU); g.fill();
    // Bart
    g.fillStyle = D; g.beginPath(); g.moveTo(-38, -45); g.lineTo(-40, -36); g.lineTo(-35, -36); g.lineTo(-34, -45); g.fill();
    // Abnutzung
    g.fillStyle = 'rgba(120,80,40,.25)'; for (const [px, py, pr] of [[20, -34, 4], [-10, -30, 3], [60, -28, 3], [-60, -12, 2]]) { g.beginPath(); g.arc(px, py, pr, 0, TAU); g.fill(); }
    g.restore();
  }
  BG.register('desert', {
    replace: true, noFX: true, fps: 30, front: true,
    init(S) {
      S.data.sand = []; S.data.car = { x: rnd(0.1, 0.6) * S.w };
      S.data.marks = document.createElement('canvas'); S.data.marks.width = Math.round(S.w); S.data.marks.height = Math.round(S.h);
      S.data.lens = []; S.data.storm = null; S.data.stormNext = rnd(40, 80); S.data.fade = 0; S.data.last = null;
    },
    resize(S) { this.init(S); },
    duneY(S, x) { return ridgeY(x, S.h * 0.86, S.h * 0.14, 47, 0.8); },
    pointer(S, type, p) {
      // Linse sauber wischen (überall, auch über den Kacheln)
      if (type === 'move' && S.data.lens.length) { const r = 46; S.data.lens = S.data.lens.filter(g => (g.x - p.x) ** 2 + (g.y - p.y) ** 2 > r * r); }
      if (type === 'down' && p.bg && p.y > this.duneY(S, p.x) + 6) { S.data.last = { x: p.x, y: p.y }; this.groove(S, p.x, p.y, p.x + 0.1, p.y); return true; }
      if (type === 'move' && S.data.last && S.mouse.down) {
        if (p.y > this.duneY(S, p.x) + 4) this.groove(S, S.data.last.x, S.data.last.y, p.x, p.y);
        S.data.last = { x: p.x, y: p.y };
      }
      if (type === 'up') S.data.last = null;
    },
    cursor(S, x, y) { return y > this.duneY(S, x) + 6 ? 'crosshair' : ''; },
    // v2.0: Perspektive – hinten (nahe am Dünenkamm) schmale, flache Rillen, vorn breite und tiefe
    groove(S, x0, y0, x1, y1) {
      const g = S.data.marks.getContext('2d'); g.lineCap = 'round'; g.lineJoin = 'round';
      const top = S.h * 0.72, k = clamp(((y0 + y1) / 2 - top) / (S.h - top), 0, 1), z = 0.3 + k * 1.15, fy = 0.55 + 0.45 * k;
      g.strokeStyle = `rgba(120,70,25,${0.35 + 0.2 * k})`; g.lineWidth = 7 * z; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      g.strokeStyle = 'rgba(255,236,190,.75)'; g.lineWidth = 2.5 * z; g.beginPath(); g.moveTo(x0 + z, y0 + 3.5 * z * fy); g.lineTo(x1 + z, y1 + 3.5 * z * fy); g.stroke();
      g.strokeStyle = 'rgba(90,50,15,.45)'; g.lineWidth = 2 * z; g.beginPath(); g.moveTo(x0, y0 - 2 * z * fy); g.lineTo(x1, y1 - 2 * z * fy); g.stroke();
    },
    draw(S) {
      const { ctx, w, h, t, dt } = S;
      // Sturm planen
      S.data.stormNext -= dt;
      if (!S.data.storm && S.data.stormNext < 0) S.data.storm = { k: 0, len: rnd(14, 22) };
      const st = S.data.storm;
      let sp = 0;   // Sturmstärke 0..1
      if (st) { st.k += dt; sp = clamp(Math.min(st.k / 4, (st.len - st.k) / 4), 0, 1); if (st.k > st.len) { S.data.storm = null; S.data.stormNext = rnd(70, 140); } }
      sky(ctx, w, h, ['#6fb6f2', '#bfe1fb', '#fbe8c6']);
      ctx.drawImage(glow('rgba(255,255,235,.9)', 128), w * 0.78 - 160, h * 0.14 - 160, 320, 320);
      ctx.fillStyle = '#fffdf0'; ctx.beginPath(); ctx.arc(w * 0.78, h * 0.14, 34, 0, TAU); ctx.fill();
      const horizon = h * 0.7;
      const far = S.cache('far', w, h, g => {
        const gr = g.createLinearGradient(0, horizon - 60, 0, horizon + 40); gr.addColorStop(0, '#e8c48a'); gr.addColorStop(1, '#d6a564');
        g.fillStyle = gr; ridge(g, w, horizon, h * 0.08, 41, 0.7); g.fill();
        // v23: Oase am Horizont (flimmert mit – wie eine Fata Morgana)
        const ox = w * 0.24; oasis(g, ox, ridgeY(ox, horizon, h * 0.08, 41, 0.7) + 6, clamp(w / 1400, 0.6, 1.1));
        // v2.0: Pyramiden von Gizeh-Art mit Sphinx (rechts am Horizont)
        const ps = clamp(Math.min(w / 1440, h / 900), 0.55, 1.3), px = w * (w < 700 ? 0.62 : 0.6), py = ridgeY(px, horizon, h * 0.08, 41, 0.7);
        pyramid(g, px + 150 * ps, py + 10, 90 * ps, 108 * ps, 3);
        pyramid(g, px - 20 * ps, py + 12, 130 * ps, 158 * ps, 5);
        pyramid(g, px + 260 * ps, py + 14, 50 * ps, 60 * ps, 9);
        sphinx(g, px - 215 * ps, py + 46 * ps, 1.45 * ps);
      });
      // Hitzeflimmern über dem Horizont: Streifen leicht verschieben
      const y0 = Math.floor(horizon - h * 0.1), y1 = Math.floor(horizon + 10), d = S.dpr;
      ctx.drawImage(far, 0, 0, far.width, y0 * d, 0, 0, w, y0);
      for (let y = y0; y < y1; y += 3) { const off = Math.sin(y * 0.35 + t * 7) * 1.6 * ((y - y0) / (y1 - y0)); ctx.drawImage(far, 0, y * d, far.width, 3 * d, off, y, w, 3); }
      ctx.drawImage(far, 0, y1 * d, far.width, far.height - y1 * d, 0, y1, w, h - y1);
      // Karawane auf dem fernen Kamm
      const cv = S.data.car;
      cv.x += 9 * dt; if (cv.x > w + 200) cv.x = -200;
      for (let k = 0; k < 4; k++) { const x = cv.x - k * 46, y = ridgeY(x, horizon, h * 0.08, 41, 0.7) + 1; ctx.globalAlpha = 0.8; camel(ctx, x, y, t + k * 0.6, k % 2 === 0); }
      ctx.globalAlpha = 1;
      const near = S.cache('near', w, h, g => {
        let gr = g.createLinearGradient(0, h * 0.72, 0, h); gr.addColorStop(0, '#f0c27a'); gr.addColorStop(1, '#c98a3c');
        g.fillStyle = gr; ridge(g, w, h * 0.86, h * 0.14, 47, 0.8); g.fill();
        gr = g.createLinearGradient(0, h * 0.85, 0, h); gr.addColorStop(0, '#e3a65a'); gr.addColorStop(1, '#b8742c');
        g.fillStyle = gr; ridge(g, w, h * 0.97, h * 0.09, 53, 1.1); g.fill();
        g.strokeStyle = 'rgba(255,240,200,.35)'; g.lineWidth = 1;
        for (let i = 0; i < 40; i++) { const x = (i * 97) % w, y = h * 0.9 + (i % 7) * 10; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 30, y - 4, x + 60, y); g.stroke(); }
      });
      ctx.drawImage(near, 0, 0, w, h);
      // gemalte Spuren im Sand (verwehen langsam, im Sturm schneller) – liegen UNTER den Kakteen
      ctx.drawImage(S.data.marks, 0, 0, w, h);
      const cacti = S.cache('cacti', w, h, g => {
        // v23: Kakteen auf den Dünen (vorn groß, hinten klein)
        const sc = clamp(h / 900, 0.6, 1.2);
        for (const [fx, sz, sd] of [[0.07, 0.55, 3], [0.33, 0.4, 5], [0.55, 0.32, 8], [0.88, 0.62, 9]]) { const x = w * fx; saguaro(g, x, ridgeY(x, h * 0.86, h * 0.14, 47, 0.8) + 8, sz * sc, sd); }
        for (const [fx, sz] of [[0.18, 0.9], [0.47, 0.7], [0.74, 1.1], [0.96, 0.8]]) { const x = w * fx; barrel(g, x, ridgeY(x, h * 0.97, h * 0.09, 53, 1.1) + 14, sz * sc); }
        for (const fx of [0.27, 0.81]) { const x = w * fx; saguaro(g, x, ridgeY(x, h * 0.97, h * 0.09, 53, 1.1) + 18, 0.95 * sc, 21 + fx * 10); }
      });
      ctx.drawImage(cacti, 0, 0, w, h);
      S.data.fade += dt * (1 + sp * 8);
      if (S.data.fade > 0.5) { S.data.fade = 0; const g = S.data.marks.getContext('2d'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,.03)'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; }
      // Sand weht von den Kämmen
      if (Math.random() < 0.7 * S.q) { const x = rnd(0, w); S.data.sand.push({ x, y: ridgeY(x, h * 0.86, h * 0.14, 47, 0.8), vx: rnd(60, 140), vy: rnd(-20, 5), a: rnd(0.3, 0.7) }); }
      ctx.fillStyle = '#fff0cc';
      S.data.sand = S.data.sand.filter(p => { p.x += p.vx * dt * (1 + sp * 4); p.y += p.vy * dt; p.vy += 15 * dt; p.a -= dt * 0.35; if (p.a <= 0) return false; ctx.globalAlpha = p.a; ctx.fillRect(p.x, p.y, sp > 0.2 ? 5 : 2, 1.2); return true; });
      ctx.globalAlpha = 1;
      // Sandsturm: gelber Dunst und waagerechte Sandschlieren
      if (sp > 0) {
        ctx.fillStyle = `rgba(205,150,80,${0.45 * sp})`; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = `rgba(250,215,150,${0.5 * sp})`; ctx.lineWidth = 1.4; ctx.beginPath();
        const n = Math.round(160 * S.q * sp);
        for (let i = 0; i < n; i++) { const y = ((i * 97.3 + t * 40) % h), x = ((i * 233.7 + t * (700 + (i % 7) * 90)) % (w + 200)) - 100; ctx.moveTo(x, y); ctx.lineTo(x - 30 - (i % 5) * 12, y + 2); }
        ctx.stroke();
        if (sp > 0.6) for (let i = 0; i < 4 * S.q; i++) S.data.lens.push({ x: rnd(0, w), y: rnd(0, h), r: rnd(0.8, 2.6), v: 0, c: Math.random() < 0.5 ? '#d9a65e' : '#f0cf8f', a: rnd(0.5, 0.9) });
      }
      // Sand auf der Linse (vordere Ebene) – rieselt langsam nach unten und verschwindet
      const f = S.fctx; f.clearRect(0, 0, w, h);
      if (S.data.lens.length > 1800) S.data.lens.splice(0, S.data.lens.length - 1800);
      if (S.data.lens.length) {
        S.data.lens = S.data.lens.filter(g => {
          if (!st && Math.random() < 0.01) g.v = Math.max(g.v, rnd(10, 40));
          g.y += g.v * dt; if (g.v) g.v += 30 * dt;
          if (!st) g.a -= dt * 0.025;
          if (g.y > h || g.a <= 0) return false;
          f.globalAlpha = g.a; f.fillStyle = g.c; f.beginPath(); f.arc(g.x, g.y, g.r, 0, TAU); f.fill();
          return true;
        });
        f.globalAlpha = 1;
      }
    }
  });

  // =====================================================================
  // POLARLICHT – echte Vorhänge mit Faltenwurf, Spiegelung im Eissee
  // =====================================================================
  BG.register('aurora', {
    replace: true, noFX: false, fps: 24,
    // v24: sparsamer – Bänder in geringerer Auflösung und nur jedes 2. Bild neu berechnet,
    // Spiegelung in halber Auflösung zwischengespeichert.
    // v23: Vorhänge als durchgehende, weiche Bänder mit Farbverlauf (statt einzelner Striche),
    // die trotzdem flimmern; der See spiegelt jetzt wirklich Himmel und Berge.
    init(S) {
      S.data.st = stars(S, 300, 0.7);
      const mk = (k) => { const c = document.createElement('canvas'); c.width = Math.ceil(S.w / k); c.height = Math.ceil(S.h / k); return c; };
      S.data.buf = mk(4); S.data.band = mk(4); S.data.buf2 = mk(10); S.data.fr = 0;
      S.data.refl = document.createElement('canvas');
    },
    draw(S) {
      const { ctx, w, h, t } = S, d = S.dpr || 1;
      const lake = h * 0.8;
      sky(ctx, w, h, ['#030a18', '#0a1a30', '#0d2338']);
      drawStars(S, ctx, S.data.st, '220,240,255', 0.45);
      const B = S.data.buf, g = B.getContext('2d'), bw = B.width, bh = B.height;
      const N = S.data.band, ng = N.getContext('2d');
      const redo = (S.data.fr++ % 2) === 0, B2 = S.data.buf2;
      if (redo) {
      g.clearRect(0, 0, bw, bh);
      const bands = [
        { yb: 0.46, sd: 0, cols: ['#3dffa8', '#5af7ff', '#3dffa8', '#9bff7a'], top: 'rgba(190,90,255,.55)', a: 1 },
        { yb: 0.34, sd: 3, cols: ['#6ad8ff', '#4dffb5', '#b98cff', '#4dffb5'], top: 'rgba(255,90,170,.45)', a: 0.75 },
        { yb: 0.58, sd: 7, cols: ['#c48bff', '#57ffc0', '#57ffc0', '#ff8fd8'], top: 'rgba(120,90,255,.5)', a: 0.6 }
      ];
      const unit = ng.createLinearGradient(0, 0, 0, 1);
      unit.addColorStop(0, 'rgba(255,255,255,0)'); unit.addColorStop(0.55, 'rgba(255,255,255,.35)'); unit.addColorStop(0.9, 'rgba(255,255,255,1)'); unit.addColorStop(1, 'rgba(255,255,255,0)');
      for (const B0 of bands) {
        ng.clearRect(0, 0, bw, bh); ng.globalCompositeOperation = 'source-over'; ng.fillStyle = unit;
        for (let x = 0; x < bw; x++) {
          const X = x * 4;
          // ruhige Grundlinie + langsame Wellen → saubere, zusammenhängende Kurve
          const base = (B0.yb + 0.16 * (noise(X * 0.0012 + t * 0.03, B0.sd) - 0.5)) * h / 4 + Math.sin(X * 0.003 + t * 0.2 + B0.sd) * 10.5;
          // Helligkeit: weicher Verlauf entlang des Bandes, darüber feines Flimmern
          const body = 0.25 + 0.75 * Math.pow(noise(X * 0.0025 - t * 0.06, B0.sd + 1), 1.2);
          const flick = 0.8 + 0.2 * Math.sin(X * 0.09 - t * 4.2 + B0.sd) * Math.sin(X * 0.031 + t * 2.3);
          const len = (37 + 75 * noise(X * 0.002 + t * 0.05, B0.sd + 2)) * (h / 900);
          ng.globalAlpha = clamp(body * flick * B0.a, 0, 1);
          ng.setTransform(1, 0, 0, len + 3, x, base - len); ng.fillRect(0, 0, 1.6, 1);
        }
        ng.setTransform(1, 0, 0, 1, 0, 0);
        ng.globalAlpha = 1;
        // Farbverlauf entlang des Bandes (wandert langsam)
        ng.globalCompositeOperation = 'source-in';
        const sh = (t * 0.03) % 1, hg = ng.createLinearGradient(-bw * sh, 0, bw * (2 - sh), 0);
        const cs = B0.cols.concat(B0.cols);
        cs.forEach((c, i) => hg.addColorStop(i / (cs.length - 1), c));
        ng.fillStyle = hg; ng.fillRect(0, 0, bw, bh);
        // violetter Saum oben
        ng.globalCompositeOperation = 'source-atop';
        const vg2 = ng.createLinearGradient(0, (B0.yb - 0.16) * h / 4, 0, B0.yb * h / 4);
        vg2.addColorStop(0, B0.top); vg2.addColorStop(1, BG.U.clear(B0.top));
        ng.fillStyle = vg2; ng.fillRect(0, 0, bw, bh);
        ng.globalCompositeOperation = 'source-over';
        g.globalCompositeOperation = 'lighter'; g.drawImage(N, 0, 0); g.globalCompositeOperation = 'source-over';
      }
      const g2 = B2.getContext('2d'); g2.clearRect(0, 0, B2.width, B2.height); g2.drawImage(B, 0, 0, B2.width, B2.height);
      }
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, lake); ctx.clip();
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.85; ctx.drawImage(B2, 0, 0, w, h); ctx.globalAlpha = 0.6; ctx.drawImage(B, 0, 0, w, h);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.restore();
      const mtn = S.cache('mtn2', w, h, gg => {
        const r = seeded(9);
        const range = (col, lo, hi, base) => { gg.fillStyle = col; gg.beginPath(); gg.moveTo(0, lake); let x = -20; while (x < w + 20) { const pw = 70 + r() * 150; gg.lineTo(x + pw / 2, lake - lo - r() * hi); gg.lineTo(x + pw, lake - base - r() * 25); x += pw; } gg.lineTo(w, lake); gg.closePath(); gg.fill(); };
        range('#0e1c30', 70, 150, 20); range('#091424', 30, 80, 0);
        // Tannen am Ufer
        gg.fillStyle = '#050c18';
        for (let x = 0; x < w; x += 7 + r() * 9) { const th = 10 + r() * 26; gg.beginPath(); gg.moveTo(x - th * 0.28, lake); gg.lineTo(x, lake - th); gg.lineTo(x + th * 0.28, lake); gg.fill(); }
      });
      ctx.drawImage(mtn, 0, 0, w, h);
      // echte Spiegelung: Streifen von oberhalb der Uferlinie gespiegelt nach unten kopieren, leicht wellig
      const cv = ctx.canvas, dep = h - lake;
      // gestauchte Spiegelung (wie bei flachem Blickwinkel), damit auch das Polarlicht im See erscheint –
      // in halber Auflösung, nur jedes 2. Bild neu
      const R = S.data.refl, rw = Math.ceil(w / 2), rh = Math.ceil(dep / 2);
      if (R.width !== rw || R.height !== rh) { R.width = rw; R.height = rh; }
      if (redo) {
        const rg = R.getContext('2d'); rg.clearRect(0, 0, rw, rh);
        const k = (lake * 0.72) / dep;
        for (let y = 0; y < dep; y += 3) {
          const src = lake - (y + 3) * k; if (src < 0) break;
          const off = Math.sin(y * 0.45 + t * 1.6) * (0.6 + y * 0.03) / 2;
          rg.drawImage(cv, 0, src * d, cv.width, 3 * k * d, off, y / 2, rw, 1.5);
        }
      }
      ctx.globalAlpha = 0.55; ctx.drawImage(R, 0, lake, w, dep); ctx.globalAlpha = 1;
      // Wasser abdunkeln (weiter vorn dunkler) + zarte Uferlinie + Glitzern
      ctx.fillStyle = vgrad(ctx, lake, h, ['rgba(6,16,32,.25)', 'rgba(4,10,22,.75)']); ctx.fillRect(0, lake, w, dep);
      ctx.fillStyle = 'rgba(190,230,255,.22)'; ctx.fillRect(0, lake, w, 1);
      ctx.fillStyle = 'rgba(180,255,220,.5)';
      for (let i = 0; i < 26; i++) { const x = (i * 157.3 + Math.sin(t * 0.5 + i) * 20) % w, y = lake + 4 + (i * 37) % (dep - 6); const a = Math.max(0, Math.sin(t * 2.5 + i * 1.9)); if (a < 0.5) continue; ctx.globalAlpha = (a - 0.5) * 0.9; ctx.fillRect(x, y, 6 + (i % 4) * 4, 1); }
      ctx.globalAlpha = 1;
    },
    resize(S) { this.init(S); }
  });

  // =====================================================================
  // RETRO-ARCADE / 8-BIT – kleines Jump'n'Run am unteren Rand
  // Held „Tippo“ (eigene Figur): läuft, springt über Hindernisse, sammelt Münzen.
  // Anklicken = springen.
  // =====================================================================
  const HERO = [
    '....aa......', '....a.......', '..bbbbbb....', '.bcccccb....', '.bcdcdcb....', '.bcccccb....', '..bbbbbb....',
    '.eebbbbee...', 'e.bbffbb.e..', '..bbbbbb....', '..bb..bb....', '..gg..gg....'];
  const HERO2 = HERO.slice(0, 10).concat(['.bb....bb...', '.gg....gg...']);
  const BLOB = ['..hhhh..', '.hhhhhh.', 'hhihhihh', 'hhhhhhhh', 'h.hhhh.h', '.h....h.'];
  function pix(ctx, rows, x, y, P, pal, flip) {
    for (let r = 0; r < rows.length; r++) for (let c = 0; c < rows[r].length; c++) {
      const ch = rows[r][c]; if (ch === '.') continue;
      ctx.fillStyle = pal[ch]; ctx.fillRect(Math.round(x + (flip ? rows[r].length - 1 - c : c) * P), Math.round(y + r * P), P, P);
    }
  }
  function platformer(gb) {
    const pal = gb ? { a: '#0f380f', b: '#306230', c: '#8bac0f', d: '#0f380f', e: '#306230', f: '#9bbc0f', g: '#0f380f', h: '#306230', i: '#9bbc0f', bg: ['#9bbc0f', '#8bac0f'], ground: '#306230', top: '#0f380f', coin: '#0f380f', txt: '#0f380f' }
      : { a: '#ff2bd6', b: '#3a7bff', c: '#9fe8ff', d: '#0a0a2a', e: '#ffe14d', f: '#ff5f7a', g: '#2a2a4a', h: '#7dff6a', i: '#0a0a2a', bg: ['#140a2e', '#2a0e4a'], ground: '#5a2a8a', top: '#ff2bd6', coin: '#ffe14d', txt: '#ffe14d' };
    const CARD = gb ? [['#0f380f', '#8bac0f'], ['#306230', '#9bbc0f'], ['#0f380f', '#9bbc0f']]
      : [['#ff8fb8', '#fff4fa'], ['#ffd34e', '#fffbea'], ['#5ee0a8', '#effff7'], ['#a98bff', '#f6f2ff'], ['#ff9a5a', '#fff4ec'], ['#5ab8ff', '#eef8ff']];
    const BIRD = ['..jj....', '.jjjj.kk', 'jjjjjjk.', '.jj.....'], BIRD2 = ['........', '.jjjj.kk', 'jjjjjjk.', '.jjjj...'];
    const SPIKE = ['...l...', '..lll..', '.lllll.', 'lllllll'];
    const gpal = Object.assign({}, pal, gb ? { j: '#0f380f', k: '#306230', l: '#0f380f' } : { j: '#ff9a3a', k: '#ffe14d', l: '#c0c8d8' });
    let keyFn = null, keyUp = null;
    return {
      replace: true, noFX: false, fps: gb ? 30 : 40, stage: '🎮 Spielen',
      // ---------- v23: spielbares Jump'n'Run (im Modus „Bühne frei“) ----------
      // Plattformen sind kleine Container (wie die Kacheln der App), Lücken = runterfallen,
      // Stacheln und Tiere = aus. Springen: Leertaste / ↑ / W / Klick (länger halten = höher).
      // Gegner von oben plattspringen gibt Bonuspunkte. Bestwert wird gespeichert.
      gReset(S) {
        const D = S.data, P = D.P;
        D.G = { st: 'ready', x: 0, v: 190, plats: [], obs: [], coins: [], genX: 0, score: 0, coinsGot: 0, hero: { y: 0, vy: 0, air: false, coyote: 0, buffer: 0, held: false, dead: 0 }, parts: [], t: 0, best: S.load(gb ? 'gbBest' : 'arcadeBest', 0) };
        const G = D.G, tw = P * 12;
        G.tw = tw; G.base = S.h - P * 16;
        for (let i = 0; i < 12; i++) this.gCard(G, i * tw, G.base, 'ground');
        G.genX = 12 * tw;
      },
      gCard(G, x, y, kind) { G.plats.push({ x, y, w: G.tw, kind, c: Math.floor(Math.random() * CARD.length), icon: Math.floor(Math.random() * 4) }); },
      gGen(S) {
        const G = S.data.G, P = S.data.P, tw = G.tw;
        while (G.genX < G.x + S.w + tw * 4) {
          const airX = G.v * 0.72, maxGap = Math.max(1, Math.min(4, Math.floor(airX / tw)));
          const diff = Math.min(1, G.x / 9000);
          // Lücke
          const gap = Math.random() < 0.25 + diff * 0.4 ? 1 + Math.floor(Math.random() * maxGap) : 0;
          if (gap && Math.random() < 0.5) { const fy = G.base - P * (14 + Math.floor(Math.random() * 10)); for (let k = 0; k < gap + 1; k++) this.gCard(G, G.genX + k * tw - tw * 0.5, fy, 'float'); G.coins.push({ x: G.genX + gap * tw * 0.5, y: fy - P * 10, got: false }); }
          G.genX += gap * tw;
          // Boden-Stück
          const run = 3 + Math.floor(Math.random() * 6);
          for (let k = 0; k < run; k++) this.gCard(G, G.genX + k * tw, G.base, 'ground');
          if (run >= 4) {
            const r = Math.random(), ox = G.genX + tw * (1 + Math.floor(Math.random() * (run - 2)));
            if (r < 0.32) G.obs.push({ k: 'spike', x: ox, y: G.base });
            else if (r < 0.62) G.obs.push({ k: 'blob', x: ox, y: G.base, vx: -30, minX: G.genX, maxX: G.genX + run * tw - P * 8 });
            else if (r < 0.62 + 0.25 * diff + 0.08) G.obs.push({ k: 'bird', x: ox + tw * 2, y: G.base - P * (17 + Math.random() * 6), ph: Math.random() * 6 });
            else for (let k = 0; k < 3; k++) G.coins.push({ x: ox + k * P * 7, y: G.base - P * (16 + Math.sin(k / 2 * Math.PI) * 6), got: false });
          }
          G.genX += run * tw;
        }
        const cut = G.x - tw * 2;
        G.plats = G.plats.filter(p => p.x + p.w > cut); G.obs = G.obs.filter(o => o.x > cut && !o.gone); G.coins = G.coins.filter(c => c.x > cut);
      },
      gPress(S, down) {
        const G = S.data.G; if (!G) return;
        if (down) {
          if (G.st === 'ready') { G.st = 'run'; }
          else if (G.st === 'dead') { if (G.hero.dead > 0.8) { this.gReset(S); S.data.G.st = 'run'; } return; }
          G.hero.buffer = 0.12; G.hero.held = true;
        } else { G.hero.held = false; if (G.hero.vy < -260) G.hero.vy = -260; }
      },
      stageChange(S, on) {
        if (on) {
          this.gReset(S);
          keyFn = e => { if (!S.stage) return; if ([' ', 'ArrowUp', 'w', 'W'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) this.gPress(S, true); } };
          keyUp = e => { if (!S.stage) return; if ([' ', 'ArrowUp', 'w', 'W'].includes(e.key)) { e.preventDefault(); this.gPress(S, false); } };
          window.addEventListener('keydown', keyFn, true); window.addEventListener('keyup', keyUp, true);
        } else { this.gOff(); S.data.G = null; }
      },
      gOff() { if (keyFn) { window.removeEventListener('keydown', keyFn, true); window.removeEventListener('keyup', keyUp, true); keyFn = keyUp = null; } },
      destroy() { this.gOff(); },
      gDie(S, why) {
        const G = S.data.G; if (G.st !== 'run') return;
        G.st = 'dead'; G.hero.dead = 0; G.hero.vy = -520; G.why = why;
        const sc = Math.floor(G.score);
        if (sc > G.best) { G.best = sc; G.newBest = true; S.save(gb ? 'gbBest' : 'arcadeBest', sc); }
        const s = BG.U.sound(); if (s && s.tone) { s.tone({ freq: 520, slideTo: 90, dur: 0.6, type: 'square', vol: 0.07 }); }
      },
      gDraw(S) {
        const { ctx, w, h, t, dt } = S, D = S.data, P = D.P, G = D.G;
        ctx.imageSmoothingEnabled = false;
        sky(ctx, w, h, pal.bg);
        if (!gb) drawStars(S, ctx, D.stars, '255,255,255', 0.5);
        ctx.fillStyle = gb ? '#8bac0f' : 'rgba(255,255,255,.12)';
        for (const c of D.clouds) { if (G.st === 'run') c.x -= 12 * dt; if (c.x < -100) c.x = w + 50; const s2 = c.s * P; [[0, 1, 6], [1, 0, 4], [2, 1, 3]].forEach(([dx, dy, n]) => ctx.fillRect(Math.round(c.x + dx * s2 * 2), Math.round(c.y + dy * s2), n * s2, s2)); }
        const hx = w * 0.25, hr = G.hero, HW = 9 * P, HH = 12 * P;
        if (G.st === 'run') {
          G.t += dt; G.v = Math.min(420, 190 + G.t * 4); G.x += G.v * dt; G.score += G.v * dt / 10;
          this.gGen(S);
          // Physik
          hr.buffer -= dt; hr.coyote -= dt;
          if (hr.buffer > 0 && (!hr.air || hr.coyote > 0)) { hr.vy = -640; hr.air = true; hr.coyote = 0; hr.buffer = 0; const s = BG.U.sound(); if (s && s.tone) s.tone({ freq: 440, dur: 0.1, type: 'square', vol: 0.05, slideTo: 880 }); }
          const prevFeet = hr.y;
          hr.vy += (hr.vy < 0 && hr.held ? 1350 : 2100) * dt; hr.y += hr.vy * dt;
          // Landen auf Containern (von oben)
          const wx = G.x + hx;
          let landed = false;
          if (hr.vy >= 0) for (const p of G.plats) {
            if (wx + HW - P < p.x + P || wx + P > p.x + p.w - P) continue;
            const top = p.y - G.base;
            if (prevFeet <= top + 1 && hr.y >= top) { hr.y = top; hr.vy = 0; landed = true; break; }
          }
          if (landed) { hr.air = false; hr.coyote = 0.09; }
          else if (!hr.air) { hr.air = true; hr.coyote = 0.09; }
          if (G.base + hr.y > h + HH) this.gDie(S, 'Runtergefallen!');
          // Gegner und Hindernisse
          const hb = { x0: wx + P * 2, x1: wx + HW - P, y0: G.base + hr.y - HH + P * 2, y1: G.base + hr.y };
          for (const o of G.obs) {
            if (o.k === 'blob') { o.x += o.vx * dt; if (o.x < o.minX || o.x > o.maxX) o.vx *= -1; }
            const ob = o.k === 'spike' ? { x0: o.x + P, x1: o.x + 6 * P, y0: o.y - 4 * P, y1: o.y } : o.k === 'blob' ? { x0: o.x, x1: o.x + 8 * P, y0: o.y - 6 * P, y1: o.y } : { x0: o.x, x1: o.x + 8 * P, y0: o.y - 4 * P + Math.sin(t * 3 + o.ph) * 4 * P, y1: o.y + Math.sin(t * 3 + o.ph) * 4 * P };
            if (hb.x1 > ob.x0 && hb.x0 < ob.x1 && hb.y1 > ob.y0 && hb.y0 < ob.y1) {
              if (o.k === 'blob' && hr.vy > 0 && prevFeet + G.base <= ob.y0 + P * 3) { o.gone = true; hr.vy = -480; G.score += 50; for (let i = 0; i < 10; i++) G.parts.push({ x: o.x + 4 * P, y: ob.y0, vx: rnd(-120, 120), vy: rnd(-200, -60), a: 1 }); const s = BG.U.sound(); if (s && s.tone) s.tone({ freq: 300, slideTo: 900, dur: 0.15, type: 'square', vol: 0.05 }); }
              else this.gDie(S, o.k === 'spike' ? 'Autsch – Stacheln!' : o.k === 'blob' ? 'Vom Schleim erwischt!' : 'Vom Vogel erwischt!');
            }
          }
          for (const c of G.coins) if (!c.got && Math.abs(c.x - (wx + HW / 2)) < P * 6 && Math.abs(c.y - (G.base + hr.y - HH / 2)) < P * 9) { c.got = true; G.score += 25; G.coinsGot++; const s = BG.U.sound(); if (s && s.tone) s.tone({ freq: 988, dur: 0.08, type: 'square', vol: 0.04, slideTo: 1319 }); }
        } else if (G.st === 'dead') { hr.dead += dt; hr.vy += 1600 * dt; hr.y += hr.vy * dt; }
        // Container-Plattformen zeichnen
        for (const p of G.plats) {
          const x = Math.round(p.x - G.x), y = Math.round(p.y); if (x > w || x + p.w < 0) continue;
          const [band, body] = CARD[p.c], cw = p.w - P;
          ctx.fillStyle = gb ? '#306230' : 'rgba(0,0,0,.35)'; ctx.fillRect(x + P, y + P, cw, (p.kind === 'ground' ? h - y : P * 7));
          ctx.fillStyle = body; ctx.fillRect(x, y + P, cw, P * 6); ctx.fillRect(x + P, y, cw - 2 * P, P * 7);
          ctx.fillStyle = band; ctx.fillRect(x + P, y, cw - 2 * P, P * 2); ctx.fillRect(x, y + P, cw, P);
          ctx.fillStyle = gb ? '#0f380f' : 'rgba(60,40,90,.55)'; ctx.fillRect(x + P * 2, y + P * 4, P * 5, P); ctx.fillRect(x + P * 2, y + P * 5.5, P * 3, P * 0.8);
          ctx.fillStyle = band; ctx.fillRect(x + cw - P * 3, y + P * 3.5, P * 2, P * 2);
        }
        // Hindernisse
        for (const o of G.obs) {
          const x = o.x - G.x; if (x < -60 || x > w + 60) continue;
          if (o.k === 'spike') pix(ctx, SPIKE, x, o.y - 4 * P, P, gpal, false);
          else if (o.k === 'blob') pix(ctx, BLOB, x, o.y - 6 * P + (Math.floor(t * 6) % 2) * P * 0.5, P, gpal, o.vx > 0);
          else pix(ctx, Math.floor(t * 8) % 2 ? BIRD : BIRD2, x, o.y - 4 * P + Math.sin(t * 3 + o.ph) * 4 * P, P, gpal, false);
        }
        for (const c of G.coins) { if (c.got) continue; const x = c.x - G.x, cw = Math.abs(Math.cos(t * 5)) * P * 3 + P; ctx.fillStyle = pal.coin; ctx.fillRect(Math.round(x - cw / 2), Math.round(c.y - P * 2), Math.round(cw), P * 4); }
        G.parts = G.parts.filter(q => { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 900 * dt; q.a -= dt * 1.5; if (q.a <= 0) return false; ctx.fillStyle = pal.h; ctx.fillRect(q.x - G.x, q.y, P, P); return true; });
        // Held
        const running = G.st === 'run' && !hr.air;
        pix(ctx, !running || Math.floor(t * 10) % 2 ? HERO : HERO2, hx, G.base + hr.y - HH, P, pal, false);
        // Anzeige
        ctx.fillStyle = pal.txt; ctx.font = `bold ${P * 4}px "Courier New", monospace`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        const top = 100;
        ctx.fillText('SCORE ' + String(Math.floor(G.score)).padStart(6, '0'), P * 6, top);
        ctx.fillText('HI    ' + String(G.best).padStart(6, '0'), P * 6, top + P * 6);
        ctx.fillText('◆     ' + String(G.coinsGot).padStart(6, ' '), P * 6, top + P * 12);
        ctx.textAlign = 'center';
        if (G.st === 'ready') {
          ctx.font = `bold ${P * 7}px "Courier New", monospace`; ctx.fillText('READY?', w / 2, h * 0.36);
          ctx.font = `bold ${P * 3.5}px "Courier New", monospace`; ctx.fillText('LEERTASTE / KLICK = SPRINGEN  (HALTEN = HÖHER)', w / 2, h * 0.36 + P * 10);
          ctx.fillText('ESC = ZURÜCK', w / 2, h * 0.36 + P * 16);
        } else if (G.st === 'dead') {
          ctx.font = `bold ${P * 8}px "Courier New", monospace`; ctx.fillText('GAME OVER', w / 2, h * 0.34);
          ctx.font = `bold ${P * 4}px "Courier New", monospace`; ctx.fillText(G.why + '   ' + Math.floor(G.score) + ' PUNKTE' + (G.newBest ? '  ★ NEUER REKORD!' : ''), w / 2, h * 0.34 + P * 11);
          if (hr.dead > 0.8 && Math.floor(t * 2) % 2) ctx.fillText('NOCHMAL: LEERTASTE / KLICK', w / 2, h * 0.34 + P * 19);
        }
        ctx.imageSmoothingEnabled = true;
      },
      init(S) {
        S.data.P = S.w < 700 ? 3 : 4;
        S.data.obs = []; S.data.scroll = 0; S.data.score = S.data.score || 0;
        S.data.hero = { x: S.w * 0.22, y: 0, vy: 0, air: false };
        S.data.next = 300; S.data.stars = stars(S, gb ? 0 : 120, 0.6);
        S.data.clouds = Array.from({ length: 5 }, () => ({ x: rnd(0, S.w), y: rnd(0.05, 0.4) * S.h, s: Math.floor(rnd(2, 4)) }));
      },
      jump(S) { const hr = S.data.hero; if (!hr.air) { hr.vy = -560; hr.air = true; const s = BG.U.sound(); if (s && s.tone) s.tone({ freq: 440, dur: 0.12, type: 'square', vol: 0.06, slideTo: 880 }); } },
      pointer(S, type, p) {
        if (S.stage && S.data.G) { if (type === 'down' && p.bg) { this.gPress(S, true); return true; } if (type === 'up') this.gPress(S, false); return; }
        const hr = S.data.hero, P = S.data.P; if (type === 'down' && p.bg && Math.abs(p.x - hr.x - 6 * P) < 40 && Math.abs(p.y - (this.gy(S) + hr.y - 6 * P)) < 50) { this.jump(S); return true; } },
      cursor(S, x, y) { const hr = S.data.hero, P = S.data.P; return Math.abs(x - hr.x - 6 * P) < 40 && Math.abs(y - (this.gy(S) + hr.y - 6 * P)) < 50 ? 'pointer' : ''; },
      gy(S) { return S.h - S.data.P * 10; },
      draw(S) {
        if (S.stage && S.data.G) { this.gDraw(S); return; }
        const { ctx, w, h, t, dt } = S, P = S.data.P, gy = this.gy(S), speed = 150;
        ctx.imageSmoothingEnabled = false;
        sky(ctx, w, h, pal.bg);
        if (!gb) { drawStars(S, ctx, S.data.stars, '255,255,255', 0.5); }
        // Pixel-Wolken
        ctx.fillStyle = gb ? '#8bac0f' : 'rgba(255,255,255,.12)';
        for (const c of S.data.clouds) { c.x -= 12 * dt; if (c.x < -100) c.x = w + 50; const s = c.s * P; [[0, 1, 6], [1, 0, 4], [2, 1, 3]].forEach(([dx, dy, n]) => ctx.fillRect(Math.round(c.x + dx * s * 2), Math.round(c.y + dy * s), n * s, s)); }
        // Boden aus Kacheln
        S.data.scroll += speed * dt;
        const tile = P * 8, off = S.data.scroll % tile;
        ctx.fillStyle = pal.ground; ctx.fillRect(0, gy, w, h - gy);
        ctx.fillStyle = pal.top;
        for (let x = -off; x < w; x += tile) { ctx.fillRect(Math.round(x), gy, tile - P, P); ctx.fillRect(Math.round(x + P * 2), gy + P * 3, P, P); }
        // Hindernisse, Gegner, Münzen
        S.data.next -= speed * dt;
        if (S.data.next < 0) { S.data.obs.push({ x: w + 40, k: pick(['block', 'blob', 'coin', 'coin']), y: 0, got: false }); S.data.next = rnd(160, 380); }
        const hr = S.data.hero;
        for (const o of S.data.obs) {
          o.x -= (o.k === 'blob' ? speed + 30 : speed) * dt;
          if (o.k === 'block') { ctx.fillStyle = pal.b; ctx.fillRect(Math.round(o.x), gy - P * 6, P * 6, P * 6); ctx.fillStyle = pal.c; ctx.fillRect(Math.round(o.x + P), gy - P * 5, P * 4, P); }
          else if (o.k === 'blob') pix(ctx, BLOB, o.x, gy - P * 6 + (Math.floor(t * 6) % 2) * P * 0.5, P, pal, false);
          else if (!o.got) { const cw = Math.abs(Math.cos(t * 5)) * P * 3 + P; ctx.fillStyle = pal.coin; ctx.fillRect(Math.round(o.x + P * 2 - cw / 2), gy - P * 22, Math.round(cw), P * 4); }
          // vorausschauend springen
          if (o.k !== 'coin' && !hr.air && o.x - hr.x > 10 && o.x - hr.x < 70) this.jump(S);
          if (o.k === 'coin' && !o.got && Math.abs(o.x - hr.x) < P * 8 && hr.y < -P * 10) { o.got = true; S.data.score += 10; }
        }
        S.data.obs = S.data.obs.filter(o => o.x > -60);
        // Held
        if (hr.air) { hr.vy += 1500 * dt; hr.y += hr.vy * dt; if (hr.y >= 0) { hr.y = 0; hr.air = false; } }
        pix(ctx, hr.air || Math.floor(t * 8) % 2 ? HERO : HERO2, hr.x, gy - HERO.length * P + hr.y, P, pal, false);
        // Punktestand und „INSERT COIN“
        ctx.fillStyle = pal.txt; ctx.font = `bold ${P * 4}px "Courier New", monospace`; ctx.textAlign = 'right';
        ctx.fillText('SCORE ' + String(S.data.score).padStart(5, '0'), w - P * 4, gy - P * 30);
        if (!gb && Math.floor(t * 1.6) % 2) { ctx.textAlign = 'left'; ctx.fillText('INSERT COIN', P * 4, gy - P * 30); }
        ctx.imageSmoothingEnabled = true;
      }
    };
  }
  BG.register('arcade', platformer(false));
  BG.register('gameboy', platformer(true));

  // =====================================================================
  // REGENBOGEN – baut sich Farbe für Farbe auf, Einhorn mit Glitzerspur
  // =====================================================================
  BG.register('rainbow', {
    replace: true, noFX: true, fps: 30,
    init(S) { S.data.clouds = makeClouds(S, 5, ['#ffffff', '#e6eefb'], 0.3); S.data.k = S.data.k || 0; S.data.uni = null; S.data.uNext = 20; S.data.gl = []; S.data.rain = []; S.data.mask = null; },
    pointer(S, type, p) {
      if (type === 'down' && p.bg) { for (let i = 0; i < 18; i++) S.data.gl.push({ x: p.x, y: p.y, vx: rnd(-120, 120), vy: rnd(-160, 40), a: 1, c: `hsl(${rnd(0, 360)},90%,65%)`, s: rnd(5, 10), heart: Math.random() < 0.3 }); return true; }
    },
    resize(S) { S.data.mask = null; },
    // v2.0: Ablauf – Regen → Sonne bricht durch → Bogen wächst weich → steht → verblasst → (Pause) → wieder Regen
    phase(k) {
      const P = { rain: 9, clear: 4, build: 6, hold: 34, fade: 6, rest: 5 };
      const T = P.rain + P.clear + P.build + P.hold + P.fade + P.rest; k %= T;
      const sm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
      let rain = 0, sun = 1, bow = 0, grow = 1;
      if (k < P.rain) { rain = sm(k / 2) ; sun = 1 - sm(k / 2); }
      else if ((k -= P.rain) < P.clear) { rain = 1 - sm(k / P.clear); sun = sm(k / P.clear); }
      else if ((k -= P.clear) < P.build) { grow = sm(k / P.build); bow = sm(k / 2); rain = 0; }
      else if ((k -= P.build) < P.hold) { bow = 1; }
      else if ((k -= P.hold) < P.fade) { bow = 1 - sm(k / P.fade); }
      else { k -= P.fade; sun = 1; rain = 0; }
      return { rain, sun, bow, grow };
    },
    bowImg(S, cx, cy, R, bw) {
      return S.cache('bow', S.w, S.h, g => {
        const ring = (r0, r1, stops, al) => {
          const gr = g.createRadialGradient(cx, cy, r0, cx, cy, r1);
          stops.forEach(([o, c]) => gr.addColorStop(o, c));
          g.globalAlpha = al; g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r1, Math.PI, TAU); g.arc(cx, cy, r0, TAU, Math.PI, true); g.closePath(); g.fill();
        };
        const spec = [[0, 'rgba(150,90,255,0)'], [0.1, 'rgba(150,90,255,.75)'], [0.24, 'rgba(70,110,255,.85)'], [0.38, 'rgba(60,200,255,.85)'], [0.5, 'rgba(90,215,110,.9)'], [0.63, 'rgba(255,230,80,.95)'], [0.76, 'rgba(255,155,60,.95)'], [0.89, 'rgba(255,80,80,.9)'], [1, 'rgba(255,80,80,0)']];
        ring(R - bw, R, spec, 0.85);
        // heller Schimmer innen, Nebenbogen (umgekehrte Farben) außen
        ring(R - bw * 2.2, R - bw, [[0, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,.18)']], 1);
        ring(R * 1.14, R * 1.14 + bw * 0.8, spec.map(([o, c]) => [1 - o, c]).reverse(), 0.28);
        g.globalAlpha = 1;
      });
    },
    draw(S) {
      const { ctx, w, h, t } = S, dt = Math.min(S.dt, 0.05);
      S.data.k += dt;
      const ph = this.phase(S.data.k);
      sky(ctx, w, h, ['#8fd0ff', '#d8f0ff', '#fff6fb']);
      // Sonne (oben rechts) kommt nach dem Regen heraus
      const sx = w * 0.86, sy = h * 0.14;
      if (ph.sun > 0.01) { ctx.globalAlpha = ph.sun; ctx.drawImage(glow('rgba(255,246,200,.9)', 128), sx - 170, sy - 170, 340, 340); ctx.fillStyle = '#fffbe8'; ctx.beginPath(); ctx.arc(sx, sy, 34, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
      // Regenwetter: Himmel grauer
      if (ph.rain > 0.01) { const gg = ctx.createLinearGradient(0, 0, 0, h); gg.addColorStop(0, `rgba(95,110,135,${0.55 * ph.rain})`); gg.addColorStop(1, `rgba(140,150,170,${0.35 * ph.rain})`); ctx.fillStyle = gg; ctx.fillRect(0, 0, w, h); }
      drawClouds(S, ctx, S.data.clouds, 0.5);
      if (ph.rain > 0.01) { const og = ctx.createLinearGradient(0, 0, 0, h * 0.6); og.addColorStop(0, `rgba(110,120,140,${0.32 * ph.rain})`); og.addColorStop(1, 'rgba(110,120,140,0)'); ctx.fillStyle = og; ctx.fillRect(0, 0, w, h * 0.6); }
      // Regenbogen: weicher Verlauf, wächst von links nach rechts mit sanfter Vorderkante
      const cx = w / 2, cy = h * 1.02, R = Math.min(w * 0.48, h * 0.85), bwid = Math.max(26, R * 0.13);
      if (ph.bow > 0.01) {
        const img = this.bowImg(S, cx, cy, R, bwid);
        if (ph.grow >= 0.999) { ctx.globalAlpha = ph.bow; ctx.drawImage(img, 0, 0, w, h); }
        else {
          const D = S.dpr || 1;
          if (!S.data.mask) { S.data.mask = document.createElement('canvas'); S.data.mask.width = img.width; S.data.mask.height = img.height; }
          const m = S.data.mask, mg = m.getContext('2d');
          mg.globalCompositeOperation = 'source-over'; mg.clearRect(0, 0, m.width, m.height); mg.drawImage(img, 0, 0);
          mg.globalCompositeOperation = 'destination-in';
          if (mg.createConicGradient) {
            const cg = mg.createConicGradient(Math.PI, cx * D, cy * D), e = ph.grow * 0.5;
            cg.addColorStop(0, 'rgba(0,0,0,1)'); cg.addColorStop(Math.max(0, e - 0.04), 'rgba(0,0,0,1)'); cg.addColorStop(Math.min(1, e + 0.0001), 'rgba(0,0,0,0)'); cg.addColorStop(1, 'rgba(0,0,0,0)');
            mg.fillStyle = cg; mg.fillRect(0, 0, m.width, m.height);
          } else { mg.beginPath(); mg.moveTo(cx * D, cy * D); mg.arc(cx * D, cy * D, m.width * 2, Math.PI, Math.PI + Math.PI * ph.grow); mg.closePath(); mg.fill(); }
          ctx.globalAlpha = ph.bow; ctx.drawImage(m, 0, 0, w, h);
        }
        ctx.globalAlpha = 1;
      }
      // Regen
      const want = Math.round(240 * S.q * ph.rain), R2 = S.data.rain;
      while (R2.length < want) R2.push({ x: rnd(-50, w + 50), y: rnd(-h, 0), v: rnd(600, 900), l: rnd(10, 20) });
      if (R2.length > want) R2.length = want;
      if (R2.length) {
        ctx.strokeStyle = 'rgba(220,230,245,.55)'; ctx.lineWidth = 1.2; ctx.beginPath();
        for (const d of R2) { d.y += d.v * dt; d.x -= d.v * 0.12 * dt; if (d.y > h) { d.y = rnd(-60, 0); d.x = rnd(-50, w + 50); } ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + d.l * 0.12, d.y - d.l); }
        ctx.stroke();
      }
      // Einhorn fliegt über den Bogen
      S.data.uNext -= dt;
      if (!S.data.uni && S.data.uNext < 0 && ph.bow > 0.9) S.data.uni = { k: 0, dir: Math.random() < 0.5 ? 1 : -1 };
      const u = S.data.uni;
      if (u) {
        u.k += dt / 12;
        const a = Math.PI + Math.PI * (u.dir > 0 ? u.k : 1 - u.k), x = cx + Math.cos(a) * (R + 50), y = cy + Math.sin(a) * (R + 50) + Math.sin(t * 4) * 6;
        for (let i = 0; i < 3; i++) S.data.gl.push({ x: x - u.dir * 20, y: y + 8, vx: rnd(-30, 30) - u.dir * 30, vy: rnd(-10, 40), a: 1, c: `hsl(${(t * 120 + i * 50) % 360},90%,65%)`, s: rnd(3, 6) });
        ctx.save(); ctx.translate(x, y); ctx.scale(-u.dir, 1); ctx.font = '48px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🦄', 0, 0); ctx.restore();
        if (u.k >= 1) { S.data.uni = null; S.data.uNext = rnd(14, 24); }
      }
      for (const p of S.data.gl) {
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt; p.a -= dt * 0.8;
        if (p.a <= 0) continue;
        ctx.globalAlpha = p.a; ctx.fillStyle = p.c;
        if (p.heart) { ctx.font = `${p.s * 2}px system-ui`; ctx.fillText('💖', p.x, p.y); }
        else { ctx.beginPath(); for (let k2 = 0; k2 < 8; k2++) { const an = k2 * Math.PI / 4, rr = k2 % 2 ? p.s * 0.35 : p.s; ctx.lineTo(p.x + Math.cos(an) * rr, p.y + Math.sin(an) * rr); } ctx.fill(); }
      }
      ctx.globalAlpha = 1;
      S.data.gl = S.data.gl.filter(p => p.a > 0);
    }
  });
  const U_ease = BG.U.ease;
})();
