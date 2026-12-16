// =====================================================================
// v21: BEWEGTE HINTERGRÜNDE – Teil 2
// Schultafel, Herbststurm, Comic, Hacker-Terminal, Cyber-Dschungel, Papierkunst,
// Feuer & Eis, Synthwave, Gewitter, Wintersturm, Eispalast, Labor,
// Geisterschloss, Steampunk, Lava-Ausbruch (neu)
// =====================================================================
(() => {
  if (typeof BG === 'undefined') return;
  const { TAU, rnd, pick, lerp, clamp, noise, seeded, glow, mix, rr } = BG.U;
  const vg = (ctx, y0, y1, cols) => { const g = ctx.createLinearGradient(0, y0, 0, y1); cols.forEach((c, i) => g.addColorStop(i / (cols.length - 1), c)); return g; };
  const fillSky = (S, cols) => { S.ctx.fillStyle = vg(S.ctx, 0, S.h, cols); S.ctx.fillRect(0, 0, S.w, S.h); };
  const svgCursor = (svg, x, y, fb = 'crosshair') => `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${x} ${y}, ${fb}`;
  const snd = () => BG.U.sound();
  function ridge(g, w, base, amp, seed, freq = 1) {
    g.beginPath(); g.moveTo(0, base);
    for (let x = 0; x <= w + 10; x += 8) g.lineTo(x, base - amp * (0.55 * noise(x * 0.004 * freq, seed) + 0.3 * noise(x * 0.011 * freq, seed + 3) + 0.15 * noise(x * 0.03 * freq, seed + 7)));
    g.lineTo(w + 10, 99999); g.lineTo(0, 99999); g.closePath();
  }
  function cloudPuff(w, col, seed, alpha = 1) {
    const r = seeded(seed), h = w * 0.5, c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.globalAlpha = alpha;
    for (let i = 0; i < 12; i++) { const x = w * (0.15 + 0.7 * r()), y = h * (0.4 + 0.3 * r()), rr2 = w * (0.08 + 0.12 * r()); const gr = g.createRadialGradient(x, y - rr2 * 0.3, 1, x, y, rr2); gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr2, 0, TAU); g.fill(); }
    return c;
  }

  // =====================================================================
  // SCHULTAFEL – Kreide und Schwamm zum Wechseln, ab und zu schreibt die Kreide
  // ein Wort (höchstens zwei gleichzeitig), später wischt ein Schwamm es weg.
  // =====================================================================
  const CHALK_CUR = svgCursor('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><g transform="rotate(-40 16 16)"><rect x="6" y="12" width="22" height="8" rx="2" fill="#fff" stroke="#999"/><rect x="4" y="12" width="5" height="8" rx="2" fill="#eee" stroke="#999"/></g></svg>', 3, 28);
  const SPONGE_CUR = svgCursor('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="32"><rect x="2" y="6" width="36" height="20" rx="5" fill="#f6c945" stroke="#9a7a1a" stroke-width="2"/><rect x="2" y="18" width="36" height="8" rx="3" fill="#3a8a4a"/><circle cx="12" cy="12" r="2" fill="#d9a92a"/><circle cx="24" cy="10" r="1.6" fill="#d9a92a"/></svg>', 20, 16);
  const CHALK_COLS = ['#ffffff', '#fff3a0', '#ffc2dd', '#bfe6ff'];
  BG.register('chalk', {
    replace: true, noFX: false, fps: 30,
    init(S) {
      if (!S.data.board || S.data.board.width !== Math.round(S.w * S.dpr)) {
        const old = S.data.board;
        S.data.board = document.createElement('canvas'); S.data.board.width = Math.round(S.w * S.dpr); S.data.board.height = Math.round(S.h * S.dpr);
        const g = S.data.board.getContext('2d'); g.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
        if (old) g.drawImage(old, 0, 0, S.w, S.h);
      }
      S.data.bg = S.data.bg || S.load('chalkTool', 'chalk');
      S.data.col = S.data.col || 0;
      S.data.words = S.data.words || []; S.data.next = S.data.next ?? 6; S.data.dust = [];
      this.tools(S);
    },
    tools(S) {
      let bar = document.getElementById('bg-tools');
      if (!bar) { bar = document.createElement('div'); bar.id = 'bg-tools'; bar.className = 'bg-tools'; document.body.appendChild(bar); }
      const col = CHALK_COLS[S.data.col];
      bar.innerHTML = `<button data-t="chalk" title="Kreide (nochmal tippen = andere Farbe)" class="${S.data.bg === 'chalk' ? 'on' : ''}"><span style="color:${col}">✏️</span></button>` +
        `<button data-t="sponge" title="Schwamm" class="${S.data.bg === 'sponge' ? 'on' : ''}">🧽</button><button data-t="wipe" title="Ganze Tafel wischen">🧹</button>`;
      bar.onclick = e => {
        const b = e.target.closest('[data-t]'); if (!b) return;
        if (b.dataset.t === 'wipe') { this.wipeAll(S); return; }
        if (b.dataset.t === 'chalk' && S.data.bg === 'chalk') S.data.col = (S.data.col + 1) % CHALK_COLS.length;
        S.data.bg = b.dataset.t; S.save('chalkTool', S.data.bg); this.tools(S);
      };
    },
    destroy() { const b = document.getElementById('bg-tools'); if (b) b.remove(); },
    wipeAll(S) { S.data.wipe = { k: 0 }; S.data.words.forEach(w => { w.state = 'gone'; }); },
    bctx(S) { return S.data.board.getContext('2d'); },
    chalkLine(S, x0, y0, x1, y1, col, wd = 3) {
      const g = this.bctx(S), d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d / 1.5));
      g.fillStyle = col;
      for (let i = 0; i <= n; i++) {
        const x = lerp(x0, x1, i / n), y = lerp(y0, y1, i / n);
        for (let k = 0; k < 3; k++) { g.globalAlpha = rnd(0.25, 0.75); g.fillRect(x + rnd(-wd, wd) * 0.6, y + rnd(-wd, wd) * 0.6, rnd(0.8, 2.2), rnd(0.8, 2.2)); }
      }
      g.globalAlpha = 1;
      if (Math.random() < 0.3) S.data.dust.push({ x: x1, y: y1, vy: rnd(10, 30), a: 0.6 });
    },
    erase(S, x, y, r = 26) {
      const g = this.bctx(S);
      g.globalCompositeOperation = 'destination-out';
      const gr = g.createRadialGradient(x, y, r * 0.3, x, y, r); gr.addColorStop(0, 'rgba(0,0,0,.9)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = 'rgba(255,255,255,.012)'; g.beginPath(); g.arc(x, y, r * 0.8, 0, TAU); g.fill();
    },
    pointer(S, type, p) {
      if (type === 'down' && p.bg) { S.data.draw = { x: p.x, y: p.y }; if (S.data.bg === 'sponge') this.erase(S, p.x, p.y); else this.chalkLine(S, p.x, p.y, p.x + 0.5, p.y + 0.5, CHALK_COLS[S.data.col]); return true; }
      if (type === 'move' && S.data.draw && S.mouse.down) {
        const d = S.data.draw;
        if (S.data.bg === 'sponge') { const n = Math.ceil(Math.hypot(p.x - d.x, p.y - d.y) / 8); for (let i = 1; i <= n; i++) this.erase(S, lerp(d.x, p.x, i / n), lerp(d.y, p.y, i / n)); for (const w of S.data.words) if (p.x > w.x - 20 && p.x < w.x + w.w + 20 && Math.abs(p.y - w.y) < 40) w.rub = (w.rub || 0) + 1; }
        else this.chalkLine(S, d.x, d.y, p.x, p.y, CHALK_COLS[S.data.col]);
        d.x = p.x; d.y = p.y;
      }
      if (type === 'up') S.data.draw = null;
    },
    cursor(S) { return S.data.bg === 'sponge' ? SPONGE_CUR : CHALK_CUR; },
    // ein Wort an einer freien Stelle schreiben (Ränder bevorzugt)
    startWord(S) {
      const m = S.margins(), word = S.someWord();
      const g = this.bctx(S), size = S.w < 700 ? 24 : 34;
      g.font = `${size}px "Comic Sans MS", "Chalkboard SE", "Segoe Print", cursive`;
      const tw = g.measureText(word).width;
      let x;
      if (m.l > tw + 40 || m.r > tw + 40) x = (m.l >= m.r ? rnd(10, Math.max(12, m.l - tw - 10)) : S.w - m.r + rnd(10, Math.max(12, m.r - tw - 10)));
      else x = rnd(10, Math.max(12, S.w - tw - 10));
      const y = rnd(0.2, 0.85) * S.h;
      const img = document.createElement('canvas'); img.width = Math.ceil(tw + 10); img.height = size + 16;
      const ig = img.getContext('2d'); ig.font = g.font; ig.fillStyle = pick(CHALK_COLS); ig.textBaseline = 'top'; ig.fillText(word, 4, 4);
      ig.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < img.width * img.height / 14; i++) { ig.globalAlpha = rnd(0.2, 0.8); ig.fillRect(rnd(0, img.width), rnd(0, img.height), 1.3, 1.3); }
      S.data.words.push({ x, y, w: tw, img, k: 0, age: 0, state: 'write', size });
    },
    draw(S) {
      const { ctx, w, h, dt, t } = S;
      const slate = S.cache('slate', w, h, g => {
        g.fillStyle = '#244a36'; g.fillRect(0, 0, w, h);
        const r = seeded(5);
        for (let i = 0; i < 30; i++) { const x = r() * w, y = r() * h, rad = 60 + r() * 220; const gr = g.createRadialGradient(x, y, 1, x, y, rad); gr.addColorStop(0, 'rgba(255,255,255,.04)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
        g.fillStyle = '#7a5230'; g.fillRect(0, h - 16, w, 16); g.fillStyle = '#5a3a20'; g.fillRect(0, h - 16, w, 3);
        g.fillStyle = '#f4f4f0'; g.fillRect(w * 0.1, h - 22, 28, 6); g.fillStyle = '#fff3a0'; g.fillRect(w * 0.1 + 36, h - 21, 22, 5);
      });
      ctx.drawImage(slate, 0, 0, w, h);
      // automatische Wörter
      S.data.next -= dt;
      const active = S.data.words.filter(x => x.state !== 'gone');
      if (S.data.next < 0) { if (active.length < 2) this.startWord(S); S.data.next = rnd(14, 24); }
      const g = this.bctx(S);
      for (const wd of S.data.words) {
        wd.age += dt;
        if (wd.state === 'write') {
          const k0 = wd.k; wd.k = Math.min(1, wd.k + dt / (0.12 * wd.img.width / 10));
          const sx0 = Math.floor(k0 * wd.img.width), sx1 = Math.ceil(wd.k * wd.img.width);
          if (sx1 > sx0) g.drawImage(wd.img, sx0, 0, sx1 - sx0, wd.img.height, wd.x + sx0, wd.y - wd.size / 2, sx1 - sx0, wd.img.height);
          ctx.save(); ctx.translate(wd.x + sx1, wd.y + Math.sin(t * 30) * 3); ctx.rotate(-0.7); ctx.fillStyle = '#fff'; ctx.fillRect(0, -4, 26, 8); ctx.restore();
          if (Math.random() < 0.4) S.data.dust.push({ x: wd.x + sx1, y: wd.y + 6, vy: rnd(10, 30), a: 0.5 });
          if (wd.k >= 1) { wd.state = 'show'; wd.age = 0; }
        } else if (wd.state === 'show' && (wd.age > 35 || (wd.rub || 0) > 30)) { wd.state = 'wipe'; wd.k = 0; }
        else if (wd.state === 'wipe') {
          wd.k += dt / 2.2;
          const sx = wd.x - 20 + (wd.w + 40) * wd.k, sy = wd.y + Math.sin(wd.k * 30) * wd.size * 0.6;
          this.erase(S, sx, sy, 30);
          ctx.save(); ctx.translate(sx, sy); ctx.fillStyle = '#f6c945'; rr(ctx, -20, -12, 40, 24, 5); ctx.fill(); ctx.fillStyle = '#3a8a4a'; rr(ctx, -20, 4, 40, 8, 3); ctx.fill(); ctx.restore();
          if (wd.k >= 1) wd.state = 'gone';
        }
      }
      S.data.words = S.data.words.filter(x => x.state !== 'gone');
      // ganze Tafel wischen
      if (S.data.wipe) {
        const wp = S.data.wipe; wp.k += dt / 2.5;
        const x = wp.k * (w + 200) - 100;
        for (let y = 0; y < h; y += 40) this.erase(S, x + Math.sin(y * 0.05) * 20, y, 60);
        ctx.save(); ctx.translate(x, h / 2); ctx.fillStyle = '#f6c945'; rr(ctx, -40, -h / 2, 80, h, 12); ctx.globalAlpha = 0.85; ctx.fill(); ctx.restore();
        if (wp.k >= 1) S.data.wipe = null;
      }
      ctx.drawImage(S.data.board, 0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,.7)';
      S.data.dust = S.data.dust.filter(d => { d.y += d.vy * dt; d.a -= dt * 0.8; if (d.a <= 0) return false; ctx.globalAlpha = d.a; ctx.fillRect(d.x + rnd(-2, 2), d.y, 1.5, 1.5); return true; });
      ctx.globalAlpha = 1;
    },
    resize(S) { this.init(S); }
  });

  // =====================================================================
  // HERBSTSTURM – Blätterwirbel und Drachen am Himmel (zur alten Szene dazu)
  // =====================================================================
  const LEAFC = ['#d9631e', '#f0a020', '#b8401a', '#e8b020', '#a8321a'];
  function leaf(ctx, x, y, a, s, c, f = 1) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(f, 1); ctx.fillStyle = c;
    ctx.beginPath(); ctx.moveTo(0, -s); ctx.quadraticCurveTo(s * 0.9, -s * 0.2, 0, s); ctx.quadraticCurveTo(-s * 0.9, -s * 0.2, 0, -s); ctx.fill();
    ctx.strokeStyle = 'rgba(90,40,10,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(0, s * 1.2); ctx.stroke();
    ctx.restore();
  }
  BG.register('autumn', {
    replace: false, fps: 30, front: true,
    kid(ctx, kd, gy, t, kx) {
      const s = clamp(gy / 610, 1, 1.6), walk = Math.min(1, Math.abs(kd.v) / 40), sw = Math.sin(kd.ph * 6) * 7 * walk, face = kx > kd.x ? 1 : -1;
      ctx.save(); ctx.translate(kd.x, gy); ctx.scale(s, s);
      ctx.fillStyle = 'rgba(40,25,10,.25)'; ctx.beginPath(); ctx.ellipse(0, 0, 14, 3, 0, 0, TAU); ctx.fill();
      // Beine
      ctx.strokeStyle = '#2f3a55'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-3, -22); ctx.lineTo(-3 + sw, -2); ctx.moveTo(3, -22); ctx.lineTo(3 - sw, -2); ctx.stroke();
      ctx.fillStyle = '#4a2a14'; ctx.beginPath(); ctx.ellipse(-3 + sw + face * 2, -1, 4.5, 2.4, 0, 0, TAU); ctx.ellipse(3 - sw + face * 2, -1, 4.5, 2.4, 0, 0, TAU); ctx.fill();
      // Jacke
      ctx.fillStyle = kd.jacket; ctx.beginPath(); ctx.moveTo(-9, -20); ctx.lineTo(-8, -40); ctx.quadraticCurveTo(0, -45, 8, -40); ctx.lineTo(9, -20); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.2)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(0, -21); ctx.stroke();
      // Schal flattert
      ctx.fillStyle = kd.hat; ctx.fillRect(-6, -43, 12, 4); ctx.beginPath(); ctx.moveTo(-face * 5, -41); ctx.quadraticCurveTo(-face * 14, -40 + Math.sin(t * 9) * 3, -face * 20, -36 + Math.sin(t * 7) * 4); ctx.lineTo(-face * 18, -33); ctx.quadraticCurveTo(-face * 12, -37, -face * 4, -38); ctx.fill();
      // Arme: einer hält die Schnur hoch Richtung Drachen, der andere schwingt
      const hx = face * 13, hy = -58 + Math.sin(t * 1.3) * 2;
      ctx.strokeStyle = kd.jacket; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.moveTo(face * 6, -38); ctx.lineTo(hx, hy); ctx.moveTo(-face * 6, -38); ctx.lineTo(-face * 9 - sw * 0.5, -26); ctx.stroke();
      ctx.fillStyle = '#f2c79a'; ctx.beginPath(); ctx.arc(hx, hy, 2.6, 0, TAU); ctx.arc(-face * 9 - sw * 0.5, -25, 2.4, 0, TAU); ctx.fill();
      // Kopf, Haare, Mütze
      ctx.fillStyle = '#f2c79a'; ctx.beginPath(); ctx.arc(0, -50, 7.5, 0, TAU); ctx.fill();
      ctx.fillStyle = kd.hair; ctx.beginPath(); ctx.arc(-face * 2, -52, 7.5, Math.PI * 0.85, Math.PI * 2.1); ctx.fill();
      ctx.fillStyle = kd.hat; ctx.beginPath(); ctx.arc(0, -54, 7.8, Math.PI, 0); ctx.fill(); ctx.fillRect(-8.5, -55, 17, 3);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -62, 2.6, 0, TAU); ctx.fill();
      ctx.fillStyle = '#2a1d14'; ctx.beginPath(); ctx.arc(face * 3.5, -50, 1, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#a0583a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(face * 3, -47.5, 1.8, 0.2, Math.PI - 0.2); ctx.stroke();
      ctx.fillStyle = 'rgba(255,120,120,.4)'; ctx.beginPath(); ctx.arc(face * 5, -48, 1.6, 0, TAU); ctx.fill();
      ctx.restore();
      return [kd.x + hx * s, gy + hy * s];
    },

    init(S) {
      // v2.0: Kinder halten die Drachen und laufen mit, wenn der Wind den Drachen versetzt
      S.data.kites = [[0.12, 0.22, '#e5484d', '#ffd34e', '#3a6ff7', '#ffd34e', '#6a3a1a'], [0.86, 0.16, '#3a6ff7', '#5fd36b', '#e5484d', '#2f9a5a', '#e8c07a']].map(([x, y, a, b, jacket, hat, hair], i) => ({ ax: x * S.w, ay: S.h * 0.95, x: x * S.w, y: y * S.h, c: [a, b], p: i * 2, kid: { x: x * S.w + (i ? 70 : -70), v: 0, ph: 0, jacket, hat, hair, side: i ? 1 : -1 } }));
      S.data.vx = null; S.data.vNext = rnd(5, 10); S.data.loose = [];
    },
    draw(S) {
      const { ctx, w, h, t, dt } = S;
      ctx.clearRect(0, 0, w, h);
      const fc = S.fctx || ctx; if (S.fctx) fc.clearRect(0, 0, w, h);
      for (const k of S.data.kites) {
        // Drachen wandert langsam mit dem Wind (große Bögen), das Kind läuft hinterher
        const drift = Math.sin(t * 0.09 + k.p * 1.7) * Math.min(160, w * 0.1);
        const x = k.x + drift + Math.sin(t * 0.7 + k.p) * 30 + noise(t * 0.3, k.p) * 30, y = k.y + Math.cos(t * 0.9 + k.p) * 18;
        const kd = k.kid, want = clamp(k.x + drift + kd.side * 70, 30, w - 30), gy = h * 0.955;
        const dv = clamp((want - kd.x) * 1.2, -70, 70); kd.v += (dv - kd.v) * Math.min(1, dt * 3); kd.x += kd.v * dt; kd.ph += Math.abs(kd.v) * dt * 0.12;
        const hand = this.kid(fc, kd, gy, t, x);
        fc.strokeStyle = 'rgba(60,40,30,.55)'; fc.lineWidth = 1; fc.beginPath(); fc.moveTo(hand[0], hand[1]); fc.quadraticCurveTo((hand[0] + x) / 2 + 40 * -kd.side, (hand[1] + y) / 2 + 60, x, y + 30); fc.stroke();
        ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.3 + k.p) * 0.2);
        ctx.fillStyle = k.c[0]; ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(22, 0); ctx.lineTo(0, 30); ctx.lineTo(-22, 0); ctx.fill();
        ctx.fillStyle = k.c[1]; ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(22, 0); ctx.lineTo(0, 0); ctx.fill(); ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(-22, 0); ctx.lineTo(0, 0); ctx.fill();
        ctx.strokeStyle = '#333'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 30);
        for (let i = 1; i <= 8; i++) ctx.lineTo(Math.sin(t * 4 + i * 0.8 + k.p) * 8, 30 + i * 9); ctx.stroke();
        for (let i = 2; i <= 8; i += 2) { ctx.fillStyle = i % 4 ? k.c[0] : k.c[1]; const bx = Math.sin(t * 4 + i * 0.8 + k.p) * 8, by = 30 + i * 9; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - 6, by - 4); ctx.lineTo(bx - 6, by + 4); ctx.fill(); ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 6, by - 4); ctx.lineTo(bx + 6, by + 4); ctx.fill(); }
        ctx.restore();
      }
      // Blätterwirbel: Blätter drehen sich spiralförmig nach oben und fliegen dann davon
      S.data.vNext -= dt;
      if (!S.data.vx && S.data.vNext < 0) {
        const cx = rnd(0.1, 0.9) * w;
        S.data.vx = { cx, k: 0, leaves: Array.from({ length: Math.round(45 * S.q) + 10 }, () => ({ a: rnd(0, TAU), r: rnd(10, 70), y: h - rnd(0, 40), v: rnd(0.8, 1.6), s: rnd(6, 11), c: pick(LEAFC), sp: rnd(-6, 6) })) };
        S.data.vNext = rnd(16, 28);
      }
      const v = S.data.vx;
      if (v) {
        v.k += dt / 7;
        const drift = Math.sin(v.k * 3) * 40;
        for (const l of v.leaves) {
          if (v.k < 0.75) { l.a += l.v * 4 * dt; l.y -= l.v * 70 * dt; l.r += 4 * dt; }
          else { l.y += 20 * dt; l.r += 140 * dt; l.a += l.v * 2 * dt; }
          const x = v.cx + drift + Math.cos(l.a) * l.r * (1 + (h - l.y) / h), y = l.y + Math.sin(l.a) * l.r * 0.2;
          ctx.globalAlpha = v.k > 0.85 ? clamp((1 - v.k) / 0.15, 0, 1) : 1;
          leaf(ctx, x, y, l.a * l.sp * 0.3, l.s, l.c, Math.cos(l.a * 2));
        }
        ctx.globalAlpha = 1;
        if (v.k >= 1) S.data.vx = null;
      }
    }
  });

  // =====================================================================
  // COMIC – Rasterpunkte, Sprechblasen, POW!-Explosionen, Seite blättert beim Wechsel
  // =====================================================================
  const SAYS = ['Weiter so!', 'Zack! Richtig!', 'Tipp-tipp-tipp!', 'Finger auf F und J!', 'Super-Speed!', 'Hui!', 'Noch eine Runde?'];
  const BOOMS = ['POW!', 'BAM!', 'ZACK!', 'WUSCH!', 'BOING!', 'KLICK!'];
  function burst(ctx, x, y, r, col, txt, k) {
    const sc = k < 0.15 ? k / 0.15 * 1.15 : k < 0.25 ? 1.15 - (k - 0.15) : 1;
    ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.rotate(-0.12);
    ctx.fillStyle = col; ctx.strokeStyle = '#111'; ctx.lineWidth = 4; ctx.beginPath();
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, rr2 = i % 2 ? r * 0.62 : r * (0.95 + 0.1 * Math.sin(i * 7)); ctx.lineTo(Math.cos(a) * rr2 * 1.3, Math.sin(a) * rr2); }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.font = `900 ${r * 0.55}px "Bangers", "Impact", system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 6; ctx.strokeText(txt, 0, 2); ctx.fillStyle = '#fff'; ctx.fillText(txt, 0, 2);
    ctx.restore();
  }
  function bubble(ctx, x, y, txt, k, left) {
    const sc = k < 0.1 ? k / 0.1 : 1;
    ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
    ctx.font = 'bold 18px "Comic Sans MS", "Comic Neue", system-ui';
    const tw = ctx.measureText(txt).width + 30;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#111'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 0, tw / 2, 26, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(left ? -10 : 10, 22); ctx.lineTo(left ? -26 : 26, 46); ctx.lineTo(left ? 4 : -4, 24); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillRect(-12, 18, 24, 8);
    ctx.fillStyle = '#111'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, 0, 1);
    ctx.restore();
  }
  BG.register('comic', {
    replace: false, fps: 30,
    init(S) { S.data.pops = []; S.data.next = 2; },
    screen(S) {
      const el = document.querySelector('.screen.active');
      if (!el || Settings.motionOff()) return;
      // v2.0: Klasse NICHT per Zeitgeber entfernen – sonst startet die normale Einblende-Animation
      // ein zweites Mal („doppelter Plopp“). Sie wird erst beim nächsten Wechsel neu gesetzt.
      document.querySelectorAll('.screen.comic-flip').forEach(s2 => s2.classList.remove('comic-flip'));
      void el.offsetWidth; el.classList.add('comic-flip');
    },
    destroy() { document.querySelectorAll('.screen.comic-flip').forEach(s2 => s2.classList.remove('comic-flip')); },
    pointer(S, type, p) { if (type === 'down' && p.bg) { S.data.pops.push({ kind: 'boom', x: p.x, y: p.y, k: 0, txt: pick(BOOMS), col: pick(['#ffd34e', '#ff5f7a', '#5fb8ff', '#7dff6a']), r: rnd(50, 70) }); return true; } },
    draw(S) {
      const { ctx, w, h, dt } = S;
      ctx.clearRect(0, 0, w, h);
      const dots = S.cache('dots', w, h, g => {
        g.fillStyle = 'rgba(0,0,0,.06)';
        for (let y = 0; y < h; y += 14) for (let x = (y / 14 % 2) * 7; x < w; x += 14) { const r2 = 1.2 + 2.2 * (y / h); g.beginPath(); g.arc(x, y, r2, 0, TAU); g.fill(); }
        g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 2;
        for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * 200, h / 2 + Math.sin(a) * 200); g.lineTo(w / 2 + Math.cos(a) * w, h / 2 + Math.sin(a) * w); g.stroke(); }
      });
      ctx.drawImage(dots, 0, 0, w, h);
      S.data.next -= dt;
      if (S.data.next < 0) {
        const m = S.margins(), side = m.l > 110 || m.r > 110;
        const x = side ? (Math.random() < 0.5 && m.l > 110 ? rnd(60, Math.max(70, m.l - 60)) : w - rnd(60, Math.max(70, m.r - 60))) : rnd(80, w - 80);
        const y = rnd(0.15, 0.85) * h;
        if (Math.random() < 0.5) S.data.pops.push({ kind: 'boom', x, y, k: 0, txt: pick(BOOMS), col: pick(['#ffd34e', '#ff5f7a', '#5fb8ff']), r: rnd(40, 60) });
        else S.data.pops.push({ kind: 'say', x, y, k: 0, txt: pick(SAYS), left: x > w / 2 });
        S.data.next = rnd(3, 6);
      }
      for (const p of S.data.pops) {
        p.k += dt / (p.kind === 'boom' ? 2 : 4);
        ctx.globalAlpha = p.k > 0.8 ? clamp((1 - p.k) / 0.2, 0, 1) : 1;
        if (p.kind === 'boom') burst(ctx, p.x, p.y, p.r, p.col, p.txt, p.k); else bubble(ctx, p.x, p.y, p.txt, p.k, p.left);
      }
      ctx.globalAlpha = 1;
      S.data.pops = S.data.pops.filter(p => p.k < 1).slice(-6);
    }
  });

  // =====================================================================
  // HACKER-TERMINAL – kindgerecht: lustige Zeilen tippen sich selbst,
  // ab und zu ein Spiele-Abzeichen (klar als Spiel erkennbar, keine echte Meldung)
  // =====================================================================
  // v2.0: Befehlseingabe im Hacker-Terminal (erscheint, wenn die Kacheln weggeschoben sind).
  // Nur „hilfe“ verrät ein paar Befehle – die übrigen stehen versteckt in Büchern der Bücherei.
  const TERM_JOKES = ['Warum können Geister so schlecht lügen? Man kann durch sie hindurchsehen. 👻', 'Was macht ein Pirat am Computer? Er drückt die Enter-Taste … ARRR! 🏴‍☠️', 'Treffen sich zwei Tasten. Sagt die eine: „Ich bin Leer.“ Sagt die andere: „Ich bin Enter – komm rein!“', 'Wie nennt man einen Bumerang, der nicht zurückkommt? Stock. 🪵', 'Was ist grün und klopft an die Tür? Ein Klopfsalat. 🥬', 'Warum ging die Maus zum Arzt? Sie hatte einen Doppelklick im Knie. 🖱️'];
  const TERM_COLORS = { grün: [80, 255, 140], gruen: [80, 255, 140], blau: [90, 180, 255], pink: [255, 110, 200], gelb: [255, 225, 80], rot: [255, 90, 90], lila: [190, 130, 255], weiß: [235, 240, 235], weiss: [235, 240, 235], orange: [255, 160, 60] };
  // ein gemalter Keks, einmal erzeugt und dann nur noch kopiert
  let cookieCv = null;
  function cookieSprite() {
    if (cookieCv) return cookieCv;
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(26, 24, 4, 32, 32, 30); gr.addColorStop(0, '#f2c27a'); gr.addColorStop(0.75, '#d8984a'); gr.addColorStop(1, '#a8682a');
    g.fillStyle = gr; g.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2, rr = 29 - (i % 3 === 0 ? 1.5 : 0); g.lineTo(32 + Math.cos(a) * rr, 32 + Math.sin(a) * rr); } g.fill();
    g.fillStyle = '#4a2a14'; for (const [x, y, r] of [[22, 20, 4], [40, 18, 3.5], [33, 33, 4.5], [18, 38, 3.5], [44, 40, 4], [30, 48, 3]]) { g.beginPath(); g.ellipse(x, y, r, r * 0.8, x / 9, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = 'rgba(255,240,200,.35)'; g.beginPath(); g.ellipse(24, 22, 10, 6, -0.6, 0, Math.PI * 2); g.fill();
    return (cookieCv = c);
  }
  function termRun(S, raw) {
    const D = S.data, cmd = raw.trim(), lc = cmd.toLowerCase().replace(/\s+/g, ' '), name = String(Store.get('name', '') || 'Tipp-Profi').slice(0, 16);
    const out = [];
    const say = (...l) => out.push(...l);
    if (!lc) return [];
    if (/^(hilfe|help|\?|befehle)$/.test(lc)) say('Befehle (ein paar davon):', '  hilfe   – diese Liste', '  hallo   – Begrüßung', '  zeit    – Datum und Uhrzeit', '  clear   – Bildschirm leeren', '  witz    – ein Witz', 'Der Rest ist geheim … 📚 In der Bücherei', 'stehen Bücher, die mehr verraten.');
    else if (/(\d+\s*)?(münz|muenz|coin|geld|money|cheat|schumm|gold|diamant|punkte\s*\d)/.test(lc)) { D.cheat = { k: 0 }; say('ZUGRIFF VERWEIGERT 🚫', 'Schummeln ist nicht okay!'); }
    else if (/^(clear|cls|leeren)$/.test(lc)) { D.cols.forEach(c => { c.out = []; c.queue = []; }); return []; }
    else if (/^(hallo|hi|hey|moin|servus)/.test(lc)) say(`Hallo ${name}! 👋 Schön, dass du da bist.`);
    else if (/^(zeit|datum|uhr|date|time)$/.test(lc)) say(new Date().toLocaleString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }));
    else if (/^(witz|joke)$/.test(lc)) say(pick(TERM_JOKES));
    else if (/^matrix$/.test(lc)) { D.fx = { kind: 'matrix', k: 0, len: 12 }; say('Folge dem weißen Kaninchen … 🐇'); }
    else if (/^(party|feier)$/.test(lc)) { D.fx = { kind: 'party', k: 0, len: 8 }; say('🎉 PARTY-MODUS AN! 🎉'); }
    else if (/^(kekse|keks|cookie|cookies)$/.test(lc)) { D.fx = { kind: 'cookie', k: 0, len: 8 }; say('Keksdose geöffnet … 🍪🍪🍪'); }
    else if (/^(zauber|abrakadabra|simsalabim)$/.test(lc)) { D.fx = { kind: 'magic', k: 0, len: 6 }; say('✨ Simsalabim! ✨'); }
    else if (/^(farbe|color)\s+(\S+)/.test(lc)) { const c = TERM_COLORS[lc.split(' ')[1]]; if (c) { D.rgb = c; say('Farbe geändert ✔'); } else say('Farben: grün, blau, pink, gelb, rot, lila, orange, weiß'); }
    else if (/^tippo$/.test(lc)) say('   ┌───┐', '   │o o│   Ich bin Tippo!', '   │ ▽ │   Zehn Finger,', '   └┬─┬┘   null Probleme.', '   ─┘ └─');
    else if (/^sudo/.test(lc)) say('Netter Versuch 😄 Hier bist du sowieso schon Chef.');
    else if (/^hack/.test(lc)) { say('Hacke die Keksdose …', '[#####-----] 50%', '[##########] 100%', 'Ergebnis: Oma hat die Kekse woanders versteckt. 👵🍪'); }
    else if (/^42$/.test(lc)) say('Die Antwort auf alles. Aber wie lautete die Frage? 🤔');
    else if (/^(wetter|weather)$/.test(lc)) say('Im Terminal: 21 °C, bewölkt mit Nullen und Einsen. ☁️ 0101');
    else if (/^ping$/.test(lc)) say('pong 🏓');
    else if (/^(echo|sag)\s+/.test(lc)) say(cmd.replace(/^\S+\s+/, ''));
    else if (/^(rückwärts|rueckwaerts|reverse)\s+/.test(lc)) say([...cmd.replace(/^\S+\s+/, '')].reverse().join(''));
    else if (/^(exit|logout|quit|tschüss|tschuess|bye)$/.test(lc)) say('Du kannst noch nicht gehen – erst noch eine Runde tippen! 😉');
    else if (/^(geheim|secret)$/.test(lc)) say('Geheimnisse wohnen zwischen Buchdeckeln. 📖', 'Sieh dir mal das Logbuch in der Bücherei an.');
    else if (/^(tipp|tastatur|finger)$/.test(lc)) say(pick(['Zeigefinger auf F und J – die kleinen Huckel helfen beim Finden.', 'Nicht auf die Tasten schauen: lieber langsam und richtig als schnell und falsch.', 'Kurze Pausen machen die Finger wieder fit. 🖐️']));
    else if (/^(ls|dir)$/.test(lc)) say('kekse.txt   geheimplan.doc   tippo.exe   hausaufgaben (leer?!)');
    else if (/^(cat|type)\s+kekse/.test(lc)) say('🍪 Schokokeks 🍪 Butterkeks 🍪 Zimtstern');
    else if (/^(cat|type)\s+geheim/.test(lc)) say('Schritt 1: Jeden Tag üben.', 'Schritt 2: Schneller werden.', 'Schritt 3: ??? ', 'Schritt 4: Weltherrschaft über die Tastatur. 😎');
    else if (/^(tanz|dance)$/.test(lc)) say('♪┏(・o･)┛♪┗ ( ･o･) ┓♪');
    else say(`Befehl „${cmd.slice(0, 24)}“ nicht gefunden. Tipp: hilfe`);
    return out;
  }
  function termUI(S, on) {
    let el = document.getElementById('term-cli');
    if (!on) { if (el) el.remove(); return; }
    if (el) return;
    el = document.createElement('form'); el.id = 'term-cli'; el.className = 'term-cli'; el.setAttribute('autocomplete', 'off');
    el.innerHTML = '<label for="term-cli-in"><span aria-hidden="true">$</span><span class="sr-only">Terminal-Befehl eingeben</span></label><input id="term-cli-in" type="text" spellcheck="false" maxlength="60" placeholder="Befehl eingeben … (hilfe)"><p class="sr-only" aria-live="polite" id="term-cli-out"></p>';
    el.addEventListener('submit', e => {
      e.preventDefault();
      const inp = el.querySelector('input'), cmd = inp.value; inp.value = '';
      const cur = BG.current(); if (!cur || !cur.data.cols) return;
      const lines = termRun(cur, cmd), c = cur.data.cols[0];
      c.queue = (c.queue || []).concat(['$ ' + cmd.slice(0, 60)], lines);
      el.querySelector('#term-cli-out').textContent = lines.join(' ');
      const s = BG.U.sound(); if (s && s.tone) s.tone({ freq: 880, dur: 0.05, type: 'square', vol: 0.04 });
    });
    el.addEventListener('keydown', e => { if (e.key !== 'Escape') e.stopPropagation(); });
    document.body.appendChild(el);
  }
  BG.register('terminal', {
    replace: true, noFX: false, fps: 30,
    init(S) {
      const name = String(Store.get('name', '') || 'Tipp-Profi').slice(0, 16);
      S.data.lines = [`> hallo ${name} 👋`, '> starte Tipp-Turbo ... ok', '> suche verlorene Kekse ...', '  3 Kekse gefunden 🍪🍪🍪', '> lade Finger-Power', '  [##########] 100%', '> Grundreihe: asdf jklö ✔', '> Roboter Tippo sagt: weiter so!', '> Mission: 10 Finger – läuft', '> zähle Sterne ... 1 2 3 ... viele ✨', '> Kacheln wegschieben = Befehle eingeben', '> Tastatur-Check: alles grün ✔'];
      const m = S.margins();
      S.data.cols = [];
      if (m.l > 230) S.data.cols.push({ x: 12, w: m.l - 24 });
      if (m.r > 230) S.data.cols.push({ x: S.w - m.r + 12, w: m.r - 24 });
      if (!S.data.cols.length) { S.data.cols.push({ x: 14, w: S.w / 2 - 28 }); if (S.w > 700) S.data.cols.push({ x: S.w / 2 + 14, w: S.w / 2 - 28 }); }
      S.data.cols.forEach((c, i) => { c.out = []; c.cur = ''; c.li = i * 5; c.ch = 0; c.wait = rnd(0, 1); c.queue = []; });
      S.data.badge = null; S.data.bNext = rnd(12, 20); S.data.rgb = S.data.rgb || [80, 255, 140]; S.data.fx = null; S.data.cheat = null; S.data.parts = [];
      termUI(S, !!S.stage);
    },
    stageChange(S, on) { termUI(S, on); if (on) setTimeout(() => { const i = document.getElementById('term-cli-in'); if (i) i.focus(); }, 600); },
    destroy() { termUI(null, false); },
    draw(S) {
      const { ctx, w, h, t } = S, dt = Math.min(S.dt, 0.05), D = S.data, [R, G, B] = D.rgb;
      if (!!document.getElementById('term-cli') !== !!S.stage) termUI(S, !!S.stage);
      ctx.fillStyle = '#020a04'; ctx.fillRect(0, 0, w, h);
      const fs = S.w < 700 ? 12 : 14;
      ctx.font = `${fs}px "Courier New", ui-monospace, monospace`; ctx.textBaseline = 'top';
      const maxL = Math.floor(h * 0.8 / (fs + 6));
      for (const c of D.cols) {
        c.wait -= dt;
        const q = c.queue && c.queue.length;
        if (q || c.wait <= 0) {
          const line = q ? c.queue[0] : D.lines[c.li % D.lines.length];
          c.ch += dt * (q ? 90 : 22); c.cur = line.slice(0, Math.floor(c.ch));
          if (c.ch >= line.length) { c.out.push(line); c.cur = ''; c.ch = 0; if (q) c.queue.shift(); else { c.li++; c.wait = rnd(0.4, 1.4); } if (c.out.length > maxL) c.out.shift(); }
        }
        let y = h * 0.08;
        ctx.save(); ctx.beginPath(); ctx.rect(c.x, 0, c.w, h); ctx.clip();
        c.out.forEach((l, i) => { ctx.fillStyle = `rgba(${R},${G},${B},${0.35 + 0.5 * (i / c.out.length)})`; ctx.fillText(l, c.x, y); y += fs + 6; });
        ctx.fillStyle = `rgb(${Math.min(255, R + 45)},${Math.min(255, G + 20)},${Math.min(255, B + 20)})`; ctx.fillText(c.cur, c.x, y);
        if (Math.floor(t * 2) % 2) { const cw = ctx.measureText(c.cur).width; ctx.fillRect(c.x + cw + 2, y, fs * 0.6, fs); }
        ctx.restore();
      }
      // Effekte
      const fx = D.fx;
      if (fx) {
        fx.k += dt; const fade = Math.min(1, fx.k, fx.len - fx.k);
        if (fx.kind === 'matrix') {
          if (!fx.drops) fx.drops = Array.from({ length: Math.ceil(w / 16) }, () => rnd(-h, 0));
          ctx.globalAlpha = 0.85 * fade; ctx.font = `15px "Courier New", monospace`;
          fx.drops.forEach((y, i) => { for (let j = 0; j < 14; j++) { ctx.fillStyle = j ? `rgba(${R},${G},${B},${1 - j / 14})` : '#eaffea'; ctx.fillText(String.fromCharCode(0x30A0 + ((i * 7 + j * 13 + Math.floor(t * 12)) % 96)), i * 16, y - j * 16); } fx.drops[i] = y > h + 240 ? rnd(-200, 0) : y + dt * (180 + (i % 5) * 40); });
          ctx.globalAlpha = 1;
        } else {
          // zeitbasiert und gedeckelt (spart Rechenleistung, egal wie viele Bilder pro Sekunde)
          const rate = fx.kind === 'magic' ? 60 : fx.kind === 'cookie' ? 14 : 40; fx.acc = (fx.acc || 0) + rate * dt;
          const cap = fx.kind === 'cookie' ? 45 : 160;
          for (; fx.acc >= 1; fx.acc--) if (fx.k < fx.len - 1.5 && D.parts.length < cap) D.parts.push({ x: fx.kind === 'magic' ? w / 2 + rnd(-w * 0.4, w * 0.4) : rnd(0, w), y: fx.kind === 'magic' ? h / 2 + rnd(-h * 0.35, h * 0.35) : -20, vx: rnd(-30, 30), vy: fx.kind === 'magic' ? rnd(-40, 20) : rnd(80, 200), r: rnd(0, 6), vr: rnd(-4, 4), a: 1, hue: rnd(0, 360), kind: fx.kind });
        }
        if (fx.k >= fx.len) D.fx = null;
      }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      D.parts = D.parts.filter(p => {
        p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.a -= dt * (p.kind === 'magic' ? 0.9 : 0.25); if (p.a <= 0 || p.y > h + 30) return false;
        ctx.globalAlpha = Math.min(1, p.a);
        if (p.kind === 'cookie') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.drawImage(cookieSprite(), -15, -15, 30, 30); ctx.restore(); }
        else if (p.kind === 'party') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = `hsl(${p.hue},95%,60%)`; ctx.fillRect(-5, -3, 10, 6); ctx.restore(); }
        else { ctx.fillStyle = `hsl(${p.hue},100%,75%)`; ctx.beginPath(); for (let k = 0; k < 8; k++) { const an = k * Math.PI / 4 + p.r, rr2 = k % 2 ? 2 : 7; ctx.lineTo(p.x + Math.cos(an) * rr2, p.y + Math.sin(an) * rr2); } ctx.fill(); }
        return true;
      }).slice(-200);
      ctx.globalAlpha = 1; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.drawImage(S.cache('scan', w, h, g => { g.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1); }), 0, 0, w, h);
      // „Schummeln ist nicht okay“-Fenster
      if (D.cheat) {
        const ch = D.cheat; ch.k += dt; const sc = ch.k < 0.25 ? 0.6 + 0.4 * BG.U.ease(ch.k / 0.25) : ch.k > 4.6 ? Math.max(0, (5 - ch.k) / 0.4) : 1;
        ctx.save(); ctx.globalAlpha = Math.min(1, sc); ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(0, 0, w, h);
        ctx.translate(w / 2, h / 2); ctx.scale(sc, sc);
        const bw = Math.min(520, w - 40), bh = 190;
        ctx.fillStyle = '#1a0606'; BG.U.rr(ctx, -bw / 2, -bh / 2, bw, bh, 18); ctx.fill(); ctx.strokeStyle = '#ff4d4d'; ctx.lineWidth = 4; ctx.stroke();
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = '800 30px system-ui'; ctx.fillStyle = '#ff6b6b'; ctx.fillText('🚫 Schummeln ist nicht okay!', 0, -40);
        ctx.font = '17px system-ui'; ctx.fillStyle = '#ffe0e0'; ctx.fillText('Münzen verdienst du dir ehrlich – durch Üben. 💪', 0, 10);
        ctx.fillStyle = 'rgba(255,224,224,.7)'; ctx.font = '14px system-ui'; ctx.fillText('(Tippo hat das gesehen 🤖)', 0, 46);
        ctx.restore();
        if (ch.k > 5) D.cheat = null;
      }
      D.bNext -= dt;
      if (!D.badge && D.bNext < 0 && !S.stage) { D.badge = { k: 0, txt: pick(['🎮 Bonus-Level: Kekse gefunden! 🍪', '🏆 Super-Finger-Abzeichen!', '🤖 Tippo hat dir ein ✨ geschickt', '🎉 Combo x10 – stark!']) }; D.bNext = rnd(25, 40); }
      const b = D.badge;
      if (b) {
        b.k += dt / 5;
        const m = S.margins(), bx = m.r > 220 ? w - m.r / 2 : w / 2, by = h - 70;
        const sc = b.k < 0.08 ? b.k / 0.08 : b.k > 0.9 ? (1 - b.k) / 0.1 : 1;
        ctx.save(); ctx.translate(bx, by); ctx.scale(sc, sc);
        ctx.font = 'bold 16px system-ui'; const tw = ctx.measureText(b.txt).width + 40;
        ctx.fillStyle = '#ffe14d'; rr(ctx, -tw / 2, -24, tw, 48, 24); ctx.fill();
        ctx.strokeStyle = '#ff7ab8'; ctx.lineWidth = 4; ctx.stroke();
        ctx.fillStyle = '#3a2a00'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(b.txt, 0, 1);
        ctx.restore();
        if (b.k >= 1) D.badge = null;
      }
    },
    resize(S) { const q = S.data.cols ? S.data.cols[0].queue : []; this.init(S); S.data.cols[0].queue = q || []; }
  });

  // =====================================================================
  // CYBER-DSCHUNGEL – leuchtende Ranken wachsen, DNA-Doppelhelix dreht sich
  // =====================================================================
  function makeVine(S, side) {
    const r = Math.random, pts = [];
    let x = side === 'l' ? 0 : side === 'r' ? S.w : rnd(0.1, 0.9) * S.w, y = side === 'b' ? S.h : rnd(0.3, 0.95) * S.h;
    let a = side === 'l' ? rnd(-0.6, 0.2) : side === 'r' ? Math.PI + rnd(-0.2, 0.6) : -Math.PI / 2 + rnd(-0.4, 0.4);
    const n = 60 + Math.floor(r() * 50);
    for (let i = 0; i < n; i++) { a += Math.sin(i * 0.35 + r() * 0.5) * 0.18 + (r() - 0.5) * 0.15; x += Math.cos(a) * 6; y += Math.sin(a) * 6; pts.push([x, y]); }
    const leaves = []; for (let i = 6; i < n; i += 5 + Math.floor(r() * 4)) leaves.push({ i, s: r() < 0.5 ? 1 : -1, z: 6 + r() * 8 });
    return { pts, leaves, k: 0, hold: 0, col: pick(['#39ffb0', '#3af0ff', '#9dff4a']) };
  }
  BG.register('biotech', {
    replace: false, fps: 30,
    // Punkt auf einer der großen SVG-Ranken (Pfad aus scenes.js, 140×720, unten bündig)
    bigVinePt(S, side, u) {
      const segs = [[[40, 720], [10, 600], [80, 520], [40, 420]], [[40, 420], [0, 320], [20, 220], [70, 120]], [[70, 120], [120, 20], [60, 20], [40, 0]]];
      const k = clamp(u, 0, 0.999) * 3, sg = segs[Math.floor(k)], q = k - Math.floor(k), m = 1 - q;
      const px = m * m * m * sg[0][0] + 3 * m * m * q * sg[1][0] + 3 * m * q * q * sg[2][0] + q * q * q * sg[3][0];
      const py = m * m * m * sg[0][1] + 3 * m * m * q * sg[1][1] + 3 * m * q * q * sg[2][1] + q * q * q * sg[3][1];
      const sc = Math.min(1, S.h / 720), x = px * sc, y = S.h - (720 - py) * sc;
      return [side === 'l' ? x : S.w - x, y];
    },
    sprouts(S, ctx, dt, t) {
      const D = S.data; D.sp = D.sp || []; D.spNext = (D.spNext ?? 1) - dt;
      if (D.spNext < 0 && D.sp.length < (S.q < 0.5 ? 3 : 6)) {
        D.spNext = rnd(2.5, 5);
        const side = Math.random() < 0.5 ? 'l' : 'r', u = rnd(0.08, 0.92), [x0, y0] = this.bigVinePt(S, side, u);
        const pts = [[x0, y0]]; let a = (side === 'l' ? 0 : Math.PI) + (side === 'l' ? -1 : 1) * rnd(0.2, 0.9), x = x0, y = y0, curl = (side === 'l' ? -1 : 1) * rnd(0.04, 0.09);
        const n = 22 + Math.floor(rnd(0, 18));
        for (let i = 0; i < n; i++) { a += curl * (1 + i / n * 2) + (Math.random() - 0.5) * 0.12; x += Math.cos(a) * 4; y += Math.sin(a) * 4; pts.push([x, y]); }
        const leaves = []; for (let i = 4; i < n - 2; i += 4 + Math.floor(rnd(0, 3))) leaves.push({ i, s: i % 8 < 4 ? 1 : -1, z: rnd(4, 7) });
        D.sp.push({ pts, leaves, k: 0, hold: 0, col: pick(['#39ffb0', '#3af0ff', '#9dff4a', '#1de9b6']) });
      }
      D.sp = D.sp.filter(v => {
        if (v.k < 1) v.k = Math.min(1, v.k + dt / 5); else v.hold += dt;
        const fade = v.hold > 14 ? clamp((18 - v.hold) / 4, 0, 1) : 1; if (fade <= 0) return false;
        const n = Math.max(2, Math.floor(v.pts.length * v.k));
        for (const [lw, al] of [[5, 0.12], [1.6, 0.85]]) {
          ctx.strokeStyle = v.col; ctx.globalAlpha = al * fade; ctx.lineWidth = lw * (1 - 0.3 * v.k); ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(v.pts[0][0], v.pts[0][1]); for (let i = 1; i < n; i++) ctx.lineTo(v.pts[i][0], v.pts[i][1]); ctx.stroke();
        }
        for (const lf of v.leaves) {
          if (lf.i >= n) break;
          const gk = clamp((n - lf.i) / 7, 0, 1), z = lf.z * gk; if (z < 0.4) continue;
          const [x, y] = v.pts[lf.i], [x2, y2] = v.pts[lf.i - 1], a = Math.atan2(y - y2, x - x2) + lf.s * (0.5 + 0.6 * gk);
          ctx.globalAlpha = 0.75 * fade * (0.6 + 0.4 * Math.sin(t * 2 + lf.i)); ctx.fillStyle = v.col;
          ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.beginPath(); ctx.ellipse(z, 0, z, z * 0.38, 0, 0, TAU); ctx.fill(); ctx.restore();
        }
        const [tx, ty] = v.pts[n - 1]; ctx.globalAlpha = fade * 0.9; ctx.drawImage(glow('rgba(160,255,220,.9)', 32), tx - 7, ty - 7, 14, 14);
        return true;
      });
    },

    init(S) { S.data.vines = ['l', 'r', 'b', 'l', 'r'].slice(0, S.q < 0.5 ? 3 : 5).map(sd => makeVine(S, sd)); S.data.spores = Array.from({ length: Math.round(40 * S.q) }, () => ({ x: rnd(0, S.w), y: rnd(0, S.h), p: rnd(0, 6) })); },
    draw(S) {
      const { ctx, w, h, t, dt } = S;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      S.data.vines.forEach((v, vi) => {
        if (v.k < 1) v.k = Math.min(1, v.k + dt / 14); else { v.hold += dt; if (v.hold > 18) S.data.vines[vi] = makeVine(S, pick(['l', 'r', 'b'])); }
        const fade = v.hold > 15 ? clamp((18 - v.hold) / 3, 0, 1) : 1;
        const n = Math.floor(v.pts.length * v.k);
        if (n < 2) return;
        for (const [lw, al] of [[7, 0.12], [2, 0.8]]) {
          ctx.strokeStyle = v.col; ctx.globalAlpha = al * fade; ctx.lineWidth = lw; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(v.pts[0][0], v.pts[0][1]); for (let i = 1; i < n; i++) ctx.lineTo(v.pts[i][0], v.pts[i][1]); ctx.stroke();
        }
        for (const lf of v.leaves) {
          if (lf.i >= n) break;
          // v2.0: Blätter wachsen mit dem Stiel (klein an der Spitze, voll ausgewachsen weiter hinten)
          const gk = clamp((n - lf.i) / 9, 0, 1), z = lf.z * (gk * gk * (3 - 2 * gk));
          if (z < 0.4) continue;
          const [x, y] = v.pts[lf.i], [x2, y2] = v.pts[lf.i - 1], a = Math.atan2(y - y2, x - x2) + lf.s * (0.5 + 0.6 * gk);
          const pulse = 0.6 + 0.4 * Math.sin(t * 2 + lf.i);
          ctx.globalAlpha = 0.7 * fade * pulse; ctx.fillStyle = v.col;
          ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.beginPath(); ctx.ellipse(z, 0, z, z * 0.35, 0, 0, TAU); ctx.fill(); ctx.restore();
        }
        const [tx, ty] = v.pts[n - 1];
        ctx.globalAlpha = fade; ctx.drawImage(glow('rgba(160,255,220,.9)', 32), tx - 10, ty - 10, 20, 20);
      });
      // v2.0: kleine Seitenranken sprießen aus den zwei großen Ranken am Rand (statt der DNA-Helix)
      this.sprouts(S, ctx, dt, t);
      // Sporen
      for (const s of S.data.spores) { s.y -= 8 * dt; s.x += Math.sin(t + s.p) * 0.3; if (s.y < -5) { s.y = h + 5; s.x = rnd(0, w); } ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2 + s.p); ctx.drawImage(glow('rgba(120,255,200,.8)', 16), s.x - 4, s.y - 4, 8, 8); }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
  });

  // =====================================================================
  // PAPIERKUNST – ab und zu faltet sich ein Kranich und fliegt davon (dezent).
  // v24: „✂️ Origami falten“: Kacheln weg, am Rand Papier aussuchen, dann Schritt für Schritt
  // einen Papierflieger falten (mit Anleitung) und ihn werfen (ziehen und loslassen).
  // =====================================================================
  const PAPERS = [
    { id: 'rot', name: 'Rot', c: '#e5484d', b: '#f3a3a5' }, { id: 'blau', name: 'Blau', c: '#3a7bd5', b: '#9ec0ef' },
    { id: 'gelb', name: 'Gelb', c: '#f5c518', b: '#fbe58f' }, { id: 'gruen', name: 'Grün', c: '#2fa86a', b: '#9fdcbc' },
    { id: 'lila', name: 'Lila', c: '#8f5fd8', b: '#cdb5f0' }, { id: 'punkte', name: 'Punkte', c: '#ff8fb8', b: '#ffd6e6', pat: 'dots' },
    { id: 'streifen', name: 'Streifen', c: '#5fb8ff', b: '#cfeaff', pat: 'stripes' }, { id: 'karo', name: 'Kariert (Heft)', c: '#f8f8f2', b: '#ffffff', pat: 'grid' },
    { id: 'zeitung', name: 'Zeitung', c: '#e9e4d6', b: '#f4f1e8', pat: 'news' }, { id: 'sterne', name: 'Sterne', c: '#1f2a5a', b: '#5a6aa8', pat: 'stars' }
  ];
  function paperPattern(ctx, P) {
    if (!P.pat) return P.c;
    const c = document.createElement('canvas'); c.width = c.height = 24; const g = c.getContext('2d');
    g.fillStyle = P.c; g.fillRect(0, 0, 24, 24);
    if (P.pat === 'dots') { g.fillStyle = '#fff'; g.beginPath(); g.arc(6, 6, 2.5, 0, TAU); g.arc(18, 18, 2.5, 0, TAU); g.fill(); }
    if (P.pat === 'stripes') { g.fillStyle = 'rgba(255,255,255,.65)'; g.fillRect(0, 0, 24, 6); g.fillRect(0, 12, 24, 6); }
    if (P.pat === 'grid') { g.strokeStyle = 'rgba(80,120,200,.35)'; g.lineWidth = 1; g.strokeRect(0.5, 0.5, 12, 12); g.strokeRect(12.5, 12.5, 12, 12); }
    if (P.pat === 'news') { g.fillStyle = 'rgba(40,40,40,.35)'; for (let y = 3; y < 24; y += 4) g.fillRect(2, y, 8 + (y * 7) % 12, 1.5); g.fillRect(13, 3, 9, 6); }
    if (P.pat === 'stars') { g.fillStyle = '#ffe36e'; g.fillRect(5, 5, 2, 2); g.fillRect(17, 14, 2, 2); g.fillStyle = '#fff'; g.fillRect(12, 20, 1, 1); }
    return ctx.createPattern(c, 'repeat');
  }
  // Faltschritte (Blatt 2 × 2,8 Einheiten, Mitte = 0/0). flaps werden an der Linie [a, b] gespiegelt.
  const FOLDS = [
    { txt: 'Falte das Blatt der Länge nach genau in der Mitte – und klappe es wieder auf. So entsteht die Mittellinie.', flaps: [[[0, -1.4], [1, -1.4], [1, 1.4], [0, 1.4]]], line: [[0, -1.6], [0, 1.6]], back: true },
    { txt: 'Falte die beiden oberen Ecken an die Mittellinie. Die Spitze entsteht.', flaps: [[[-1, -1.4], [0, -1.4], [-1, -0.4]], [[1, -1.4], [0, -1.4], [1, -0.4]]], lines: [[[0, -1.4], [-1, -0.4]], [[0, -1.4], [1, -0.4]]] },
    { txt: 'Falte die schrägen Kanten noch einmal an die Mittellinie – die Spitze wird schmal.', flaps: [[[0, -1.4], [-1, -0.4], [-1, 0.6]], [[0, -1.4], [1, -0.4], [1, 0.6]]], lines: [[[0, -1.4], [-1, 0.6]], [[0, -1.4], [1, 0.6]]] },
    { txt: 'Falte den Flieger in der Mitte zusammen – die Faltungen liegen außen.', flaps: [[[0, -1.4], [-1, 0.6], [-1, 1.4], [0, 1.4]]], line: [[0, -1.6], [0, 1.6]] },
    { txt: 'Falte die Flügel nach unten: Die obere Kante kommt an die untere Kante des Rumpfs.', flaps: [[[0, -1.4], [1, 0.6], [1, 1.4], [0.32, 1.4]]], line: [[0, -1.4], [0.32, 1.4]] },
    { txt: 'Fertig! Zieh den Flieger mit der Maus nach hinten und lass ihn los – oder drück auf „✈️ Werfen“.', flaps: [] }
  ];
  function reflect(p, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, k = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L;
    const fx = a[0] + k * dx, fy = a[1] + k * dy; return [2 * fx - p[0], 2 * fy - p[1]];
  }
  // Polygon an einer Linie in zwei Teile schneiden (Seite mit Punkt „keep“ bleibt)
  function clipPoly(poly, a, b, sideSign) {
    const side = p => Math.sign((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) || sideSign;
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const P = poly[i], Q = poly[(i + 1) % poly.length], sp = side(P), sq = side(Q);
      if (sp === sideSign) out.push(P);
      if (sp !== sq) { const d1 = (b[0] - a[0]) * (P[1] - a[1]) - (b[1] - a[1]) * (P[0] - a[0]), d2 = (b[0] - a[0]) * (Q[1] - a[1]) - (b[1] - a[1]) * (Q[0] - a[0]); const k = d1 / (d1 - d2); out.push([P[0] + (Q[0] - P[0]) * k, P[1] + (Q[1] - P[1]) * k]); }
    }
    return out;
  }
  // Seite, die bei einer Faltung liegen bleibt = die Seite ohne die Klappe
  function keepFor(F, idx) {
    const fp = F.flaps[idx] || F.flaps[0], [a, b] = (F.lines || [F.line])[idx];
    const c = fp.reduce((s2, q) => [s2[0] + q[0] / fp.length, s2[1] + q[1] / fp.length], [0, 0]);
    return -Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  }
  // v2.0: weitere Modelle – jedes mit eigener Faltanleitung, eigener Form und eigenem Flugverhalten
  const GFOLDS = [
    { txt: 'Gleiter: Falte das Blatt der Länge nach in der Mitte und klappe es wieder auf.', flaps: [[[0, -1.4], [1, -1.4], [1, 1.4], [0, 1.4]]], line: [[0, -1.6], [0, 1.6]], back: true },
    { txt: 'Falte die beiden oberen Ecken an die Mittellinie.', flaps: [[[-1, -1.4], [0, -1.4], [-1, -0.4]], [[1, -1.4], [0, -1.4], [1, -0.4]]], lines: [[[0, -1.4], [-1, -0.4]], [[0, -1.4], [1, -0.4]]] },
    { txt: 'Klappe die Spitze nach unten – die Nase wird stumpf. So gleitet der Flieger ruhig und lange.', flaps: [[[0, -1.4], [-1, -0.4], [1, -0.4]]], line: [[-1.1, -0.15], [1.1, -0.15]] },
    { txt: 'Falte den Flieger in der Mitte zusammen.', flaps: [[[0, -0.2], [-1, -0.2], [-1, 1.4], [0, 1.4]]], line: [[0, -1.6], [0, 1.6]] },
    { txt: 'Falte breite Flügel nach unten: Die Kante kommt fast an den Rumpf.', flaps: [[[0, 0.1], [1, 0.1], [1, 1.4], [0.22, 1.4]]], line: [[0.02, 0.1], [0.22, 1.4]] },
    { txt: 'Fertig! Der Gleiter fliegt langsam, aber weit. Zieh ihn nach hinten und lass ihn los.', flaps: [] }
  ];
  const JFOLDS = [
    { txt: 'Düse: Falte das Blatt der Länge nach in der Mitte und klappe es wieder auf.', flaps: [[[0, -1.4], [1, -1.4], [1, 1.4], [0, 1.4]]], line: [[0, -1.6], [0, 1.6]], back: true },
    { txt: 'Falte die oberen Ecken an die Mittellinie.', flaps: [[[-1, -1.4], [0, -1.4], [-1, -0.4]], [[1, -1.4], [0, -1.4], [1, -0.4]]], lines: [[[0, -1.4], [-1, -0.4]], [[0, -1.4], [1, -0.4]]] },
    { txt: 'Falte die schrägen Kanten an die Mittellinie.', flaps: [[[0, -1.4], [-1, -0.4], [-1, 0.6]], [[0, -1.4], [1, -0.4], [1, 0.6]]], lines: [[[0, -1.4], [-1, 0.6]], [[0, -1.4], [1, 0.6]]] },
    { txt: 'Noch einmal! Die Kanten wieder zur Mitte – jetzt wird die Düse ganz schlank.', flaps: [[[0, -1.4], [-1, 0.6], [-1, 1.4], [-0.5, 1.4]], [[0, -1.4], [1, 0.6], [1, 1.4], [0.5, 1.4]]], lines: [[[0, -1.4], [-0.5, 1.4]], [[0, -1.4], [0.5, 1.4]]] },
    { txt: 'Falte den Flieger in der Mitte zusammen.', flaps: [[[0, -1.4], [-0.5, 1.4], [0, 1.4]]], line: [[0, -1.6], [0, 1.6]] },
    { txt: 'Kleine Flügel nach unten falten.', flaps: [[[0, -1.4], [0.5, 1.4], [0.18, 1.4]]], line: [[0, -1.4], [0.18, 1.4]] },
    { txt: 'Fertig! Die Düse ist schnell – wirf sie kräftig.', flaps: [] }
  ];
  const PLANES = {
    dart: { name: 'Pfeil', icon: '✈️', folds: FOLDS, lift: 0.0011, drag: 0.18, shape: { nose: 44, tail: -38, span: 24, root: -30, keel: 9 } },
    glider: { name: 'Gleiter', icon: '🪁', folds: GFOLDS, lift: 0.0017, drag: 0.3, shape: { nose: 34, tail: -36, span: 34, root: -26, keel: 7, blunt: 6 } },
    jet: { name: 'Düse', icon: '🚀', folds: JFOLDS, lift: 0.0007, drag: 0.09, shape: { nose: 50, tail: -40, span: 14, root: -34, keel: 11 } }
  };
  // plastischer Flieger (leicht von oben/seitlich): ferner Flügel dunkler, Kiel mit Schatten, naher Flügel mit Licht
  function planeSprite(ctx, P, fill, s, flap, shape = PLANES.dart.shape) {
    const { nose: N, tail: T, span: W, root: R, keel: K, blunt: B = 0 } = shape;
    ctx.save(); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.beginPath(); ctx.moveTo(N - 4, 16); ctx.lineTo(T + 2, 10); ctx.lineTo(T + 8, 26); ctx.closePath(); ctx.fill();
    const tip = (y) => B ? [[N, y < 0 ? -B : B]] : [];
    // ferner Flügel
    let g = ctx.createLinearGradient(0, -W, 0, 0); g.addColorStop(0, mix(P.b, '#000000', 0.28)); g.addColorStop(1, mix(P.b, '#000000', 0.1));
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(N, 0); tip(-1).forEach(q => ctx.lineTo(q[0], q[1])); ctx.lineTo(T, -W - flap); ctx.lineTo(R, -1.5); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 0.8; ctx.stroke();
    // Kiel / Rumpf unten
    g = ctx.createLinearGradient(0, 0, 0, K); g.addColorStop(0, mix(P.c, '#000000', 0.15)); g.addColorStop(1, mix(P.c, '#000000', 0.45));
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(N - 2, 0.5); ctx.lineTo(R, 0.5); ctx.lineTo(R - 4, K); ctx.closePath(); ctx.fill();
    // naher Flügel (Papiermuster) + Lichtverlauf
    ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(N, 0); tip(1).forEach(q => ctx.lineTo(q[0], q[1])); ctx.lineTo(T, W + flap); ctx.lineTo(R, 1.5); ctx.closePath(); ctx.fill();
    g = ctx.createLinearGradient(0, 0, 0, W); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.18)');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 0.8; ctx.stroke();
    // Falzkanten
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(N - 2, 1); ctx.lineTo(R + 2, 1.5); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.moveTo(N * 0.6, W * 0.12); ctx.lineTo(T + 4, W * 0.55 + flap * 0.5); ctx.stroke();
    ctx.restore();
  }
  BG.register('paper', {
    replace: false, fps: 30, stage: '✂️ Origami falten',
    init(S) {
      S.data.c = null; S.data.next = 3;
      const O = S.data.o = { model: S.load('paperModel', 'dart'), paper: S.load('paperPick', 'blau'), step: 0, k: 0, anim: 0, polys: null, planes: [], best: S.load('planeBest', 0), drag: null };
      this.resetPaper(S);
    },
    resetPaper(S) { const O = S.data.o; O.step = 0; O.anim = 0; O.polys = [{ pts: [[-1, -1.4], [1, -1.4], [1, 1.4], [-1, 1.4]], back: false, z: 0 }]; O.crease = false; },
    model(S) { return PLANES[S.data.o.model] || PLANES.dart; },
    folds(S) { return this.model(S).folds; },
    P(S) { return PAPERS.find(p => p.id === S.data.o.paper) || PAPERS[1]; },
    stageChange(S, on) { if (on) this.tools(S); else { const b = document.getElementById('bg-tools'); if (b) b.remove(); } },
    destroy() { const b = document.getElementById('bg-tools'); if (b) b.remove(); },
    tools(S) {
      const O = S.data.o;
      let bar = document.getElementById('bg-tools');
      if (!bar) { bar = document.createElement('div'); bar.id = 'bg-tools'; bar.className = 'bg-tools paper-tools'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Origami'); document.body.appendChild(bar); }
      bar.innerHTML = `<span class="pt-h">Papier</span>` + PAPERS.map(p => `<button type="button" data-p="${p.id}" class="pt-sw${O.paper === p.id ? ' on' : ''}" aria-pressed="${O.paper === p.id}" title="${p.name}" aria-label="Papier ${p.name}" style="background:${p.c}"></button>`).join('') +
        `<span class="pt-h">Modell</span>` + Object.entries(PLANES).map(([id, m]) => `<button type="button" data-m="${id}" class="pt-btn${O.model === id ? ' on' : ''}" aria-pressed="${O.model === id}">${m.icon} ${m.name}</button>`).join('') +
        `<span class="pt-h">Falten</span><button type="button" data-a="fold" class="pt-btn">${O.step >= this.folds(S).length - 1 ? '✈️ Werfen' : '📐 Falten ▶'}</button>` +
        `<button type="button" data-a="new" class="pt-btn">🗒️ Neues Blatt</button><span class="pt-best">🏆 ${O.best} m</span>`;
      bar.onclick = e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.p) { O.paper = b.dataset.p; S.save('paperPick', O.paper); this.resetPaper(S); }
        else if (b.dataset.m) { O.model = b.dataset.m; S.save('paperModel', O.model); this.resetPaper(S); }
        else if (b.dataset.a === 'fold') this.next(S);
        else if (b.dataset.a === 'new') this.resetPaper(S);
        this.tools(S);
        const key = b.dataset.p ? 'p' : b.dataset.m ? 'm' : 'a', nb = document.querySelector(`#bg-tools [data-${key}="${b.dataset[key]}"]`); if (nb) nb.focus();
      };
    },
    next(S) {
      const O = S.data.o;
      if (O.anim) return;
      if (O.step >= this.folds(S).length - 1) { this.throw(S, 620, -120); return; }
      O.anim = 0.0001;
      const sn = BG.U.sound(); if (sn && sn.noise) sn.noise({ dur: 0.18, vol: 0.06, bus: 'sfx', highpass: 2500 });
    },
    // Faltung abschließen: alle Polygone an der Linie teilen, Klappe spiegeln
    applyFold(S) {
      const O = S.data.o, F = this.folds(S)[O.step];
      if (F.back) { O.crease = true; O.step++; return; }
      const lines = F.lines || [F.line];
      // v2.0: echte Stapel-Reihenfolge (z) – umgeklappte Lagen liegen oben, in umgekehrter Reihenfolge
      for (let li = 0; li < lines.length; li++) {
        const [a, b] = lines[li], keep = keepFor(F, li), next = [], moved = [];
        const zTop = O.polys.reduce((m, q) => Math.max(m, q.z || 0), 0);
        for (const pl of O.polys) {
          const stay = clipPoly(pl.pts, a, b, keep), move = clipPoly(pl.pts, a, b, -keep);
          if (stay.length > 2) next.push({ pts: stay, back: pl.back, z: pl.z || 0 });
          if (move.length > 2) moved.push({ pts: move.map(p => reflect(p, a, b)), back: !pl.back, z: zTop + 1 + (zTop - (pl.z || 0)) });
        }
        O.polys = next.concat(moved).sort((x, y) => x.z - y.z);
      }
      O.step++;
    },
    throw(S, vx, vy) {
      const O = S.data.o, P = this.P(S);
      const M = this.model(S); O.planes.push({ x: S.w * 0.42, y: S.h * 0.55, vx, vy, P, M, fill: paperPattern(S.ctx, P), t: 0, x0: S.w * 0.42 });
      this.resetPaper(S); this.tools(S);
      const sn = BG.U.sound(); if (sn && sn.noise) sn.noise({ dur: 0.3, vol: 0.06, bus: 'sfx', highpass: 1500 });
    },
    // v2.0: Deko-Flieger – gleitet nur in freien Rändern, lässt sich mit der Maus anschubsen
    ambient(S) {
      const { ctx, w, h, t } = S, dt = Math.min(S.dt, 0.05), D = S.data;
      const m = S.margins(), lane = m.l >= m.r ? { x0: 0, x1: m.l } : { x0: w - m.r, x1: w };
      if (!D.amb) {
        D.ambNext = (D.ambNext ?? 6) - dt;
        if (D.ambNext > 0 || lane.x1 - lane.x0 < 110) return;
        const P = pick(PAPERS.slice(0, 7)), dir = lane.x0 === 0 ? 1 : -1;
        D.amb = { x: (lane.x0 + lane.x1) / 2, y: -30, vx: dir * 20, vy: 40, P, fill: paperPattern(ctx, P), lane, a: 0, t: 0 };
      }
      const A = D.amb; A.t += dt;
      const cx = (A.lane.x0 + A.lane.x1) / 2, half = (A.lane.x1 - A.lane.x0) / 2 - 30;
      // Gleitflug in sanften S-Kurven nach unten, zieht immer zurück in die freie Spur
      const tx = cx + Math.sin(A.t * 0.5) * half * 0.8;
      A.vx += ((tx - A.x) * 0.8 - A.vx * 0.6) * dt; A.vy += ((34 + Math.sin(A.t * 1.3) * 18) - A.vy) * dt * 0.8;
      A.x += A.vx * dt; A.y += A.vy * dt;
      const an = Math.atan2(A.vy * 0.5, Math.abs(A.vx) + 40); A.a += (an - A.a) * Math.min(1, dt * 4);
      ctx.save(); ctx.translate(A.x, A.y); if (A.vx < 0) ctx.scale(-1, 1); ctx.rotate(A.a);
      planeSprite(ctx, A.P, A.fill, 0.55, Math.sin(t * 6) * 0.8); ctx.restore();
      if (A.y > h + 40 || A.x < -80 || A.x > w + 80) { D.amb = null; D.ambNext = rnd(10, 18); }
    },
    ambPush(S, p, type) {
      const A = S.data.amb; if (!A) return false;
      const d = Math.hypot(p.x - A.x, p.y - A.y);
      if (type === 'move' && d < 60) { A.vx += (S.mouse.vx || 0) * 8; A.vy += (S.mouse.vy || 0) * 8 - 6; return false; }
      if (type === 'down' && p.bg && d < 34) { A.vx += (A.x - p.x) * 10 + (A.vx >= 0 ? 160 : -160); A.vy -= 160; const sn = BG.U.sound(); if (sn && sn.noise) sn.noise({ dur: 0.12, vol: 0.05, bus: 'sfx', highpass: 2500 }); return true; }
      return false;
    },
    geom(S) { const U = Math.min(S.w, S.h) * 0.13; return { U, cx: S.w * 0.5, cy: S.h * 0.55 }; },
    pointer(S, type, p) {
      if (!S.stage) return this.ambPush(S, p, type) || undefined;
      const O = S.data.o, G = this.geom(S);
      const onPaper = Math.abs(p.x - G.cx) < G.U * 1.3 && Math.abs(p.y - G.cy) < G.U * 1.7;
      if (type === 'down' && p.bg && onPaper) {
        if (O.step >= this.folds(S).length - 1) { O.drag = { x: p.x, y: p.y }; return true; }
        this.next(S); this.tools(S); return true;
      }
      if (type === 'up' && O.drag) {
        const dx = O.drag.x - p.x, dy = O.drag.y - p.y; O.drag = null;
        const v = Math.min(1100, Math.hypot(dx, dy) * 6);
        if (v > 120) { const a = Math.atan2(dy, dx); this.throw(S, Math.cos(a) * v, Math.sin(a) * v); }
      }
    },
    cursor(S, x, y) { if (!S.stage) { const A = S.data.amb; return A && Math.hypot(x - A.x, y - A.y) < 34 ? 'pointer' : ''; } const G = this.geom(S); return Math.abs(x - G.cx) < G.U * 1.3 && Math.abs(y - G.cy) < G.U * 1.7 ? (S.data.o.step >= this.folds(S).length - 1 ? 'grab' : 'pointer') : ''; },
    drawOrigami(S) {
      const { ctx, w, h, t, dt } = S, O = S.data.o, P = this.P(S), G = this.geom(S), F = this.folds(S)[O.step];
      const front = paperPattern(ctx, P);
      // Anleitung oben
      ctx.font = `700 ${Math.round(clamp(w / 60, 14, 20))}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const lines = [`Schritt ${Math.min(O.step + 1, this.folds(S).length)} von ${this.folds(S).length}`, F.txt];
      ctx.fillStyle = 'rgba(255,255,255,.88)'; const bw = Math.min(w - 40, 760); rr(ctx, w / 2 - bw / 2, 92, bw, 70, 16); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = '#5a4a3a'; ctx.fillText(lines[0], w / 2, 112);
      ctx.font = `500 ${Math.round(clamp(w / 75, 13, 16))}px system-ui, sans-serif`; ctx.fillStyle = '#2a2a2a';
      ctx.fillText(F.txt.length > 95 && w < 900 ? F.txt.slice(0, 92) + '…' : F.txt, w / 2, 140);
      // Papier
      ctx.save(); ctx.translate(G.cx, G.cy); ctx.scale(G.U, G.U);
      ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.beginPath(); ctx.ellipse(0.1, 1.55, 1.1, 0.12, 0, 0, TAU); ctx.fill();
      if (O.step < this.folds(S).length - 1) {
        let k = 0;
        if (O.anim) { O.anim += dt / 0.9; k = Math.min(1, O.anim); if (F.back) k = k < 0.5 ? k * 2 : (1 - k) * 2; }
        const fl = F.lines || [F.line];
        const drawPoly = (pts, back) => { ctx.fillStyle = back ? P.b : front; ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = 1.5 / G.U; ctx.stroke(); };
        // liegende Teile + bewegte Klappe (Punkte wandern Richtung Spiegelbild; ab der Hälfte sieht man die Rückseite)
        const moving = [];
        let base = O.polys;
        if (O.anim) {
          base = [];
          let polys = O.polys;
          for (let li = 0; li < fl.length; li++) {
            const [a, b] = fl[li], keep = keepFor(F, li), nb2 = [];
            for (const pl of polys) { const st = clipPoly(pl.pts, a, b, keep), mv = clipPoly(pl.pts, a, b, -keep); if (st.length > 2) nb2.push({ pts: st, back: pl.back, z: pl.z || 0 }); if (mv.length > 2) moving.push({ pts: mv, back: pl.back, a, b, z: pl.z || 0 }); }
            polys = nb2;
          }
          base = polys;
        }
        for (const pl of base) drawPoly(pl.pts, pl.back);
        if (O.crease || O.step > 0) { ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 1 / G.U; ctx.beginPath(); ctx.moveTo(0, -1.4); ctx.lineTo(0, 1.4); ctx.stroke(); }
        moving.sort((x, y) => y.z - x.z);
        for (const m of moving) {
          const pts = m.pts.map(q => { const r = reflect(q, m.a, m.b); const e = 0.5 - 0.5 * Math.cos(k * Math.PI); return [q[0] + (r[0] - q[0]) * e, q[1] + (r[1] - q[1]) * e - Math.sin(k * Math.PI) * 0.15]; });
          drawPoly(pts, k > 0.5 ? !m.back : m.back);
        }
        if (!O.anim) {
          // Faltlinie gestrichelt + Pfeil
          ctx.setLineDash([0.08, 0.06]); ctx.strokeStyle = '#e5484d'; ctx.lineWidth = 2.5 / G.U;
          for (const [a, b] of fl) { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
          ctx.setLineDash([]);
          const pulse = 0.5 + 0.5 * Math.sin(t * 4);
          for (const fp of F.flaps) { const c0 = fp.reduce((s2, q) => [s2[0] + q[0] / fp.length, s2[1] + q[1] / fp.length], [0, 0]), a = fl[F.flaps.indexOf(fp) % fl.length], c1 = reflect(c0, a[0], a[1]);
            ctx.strokeStyle = `rgba(229,72,77,${0.5 + pulse * 0.5})`; ctx.lineWidth = 3 / G.U; ctx.beginPath(); ctx.moveTo(c0[0], c0[1]); ctx.quadraticCurveTo((c0[0] + c1[0]) / 2, (c0[1] + c1[1]) / 2 - 0.4, c1[0], c1[1]); ctx.stroke();
            const an = Math.atan2(c1[1] - ((c0[1] + c1[1]) / 2 - 0.4), c1[0] - (c0[0] + c1[0]) / 2); ctx.fillStyle = ctx.strokeStyle; ctx.beginPath(); ctx.moveTo(c1[0], c1[1]); ctx.lineTo(c1[0] - Math.cos(an - 0.5) * 0.18, c1[1] - Math.sin(an - 0.5) * 0.18); ctx.lineTo(c1[0] - Math.cos(an + 0.5) * 0.18, c1[1] - Math.sin(an + 0.5) * 0.18); ctx.fill(); }
        }
        if (O.anim >= 1) { O.anim = 0; this.applyFold(S); this.tools(S); }
      }
      ctx.restore();
      if (O.step >= this.folds(S).length - 1) {
        // fertiger Flieger wartet auf den Wurf
        ctx.save(); ctx.translate(G.cx, G.cy); ctx.rotate(-0.15 + Math.sin(t * 2) * 0.03);
        if (O.drag) { const dx = S.mouse.x - O.drag.x, dy = S.mouse.y - O.drag.y; ctx.translate(clamp(dx, -120, 120) * 0.5, clamp(dy, -120, 120) * 0.5); }
        planeSprite(ctx, P, front, G.U / 30, 0, this.model(S).shape); ctx.restore();
        if (O.drag) { ctx.strokeStyle = 'rgba(90,70,50,.5)'; ctx.setLineDash([6, 6]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(G.cx, G.cy); ctx.lineTo(G.cx - (S.mouse.x - O.drag.x) * 2, G.cy - (S.mouse.y - O.drag.y) * 2); ctx.stroke(); ctx.setLineDash([]); }
      }
    },
    drawPlanes(S) {
      const { ctx, w, h, dt } = S, O = S.data.o;
      O.planes = O.planes.filter(pl => {
        pl.t += dt;
        const M = pl.M || PLANES.dart, lift = Math.min(300 * 0.97, M.lift * pl.vx * pl.vx);
        pl.vy += (300 - lift) * dt; pl.vx *= 1 - M.drag * dt; pl.vy *= 1 - 0.4 * dt;
        pl.x += pl.vx * dt; pl.y += pl.vy * dt;
        const ground = h - 24;
        if (pl.y > ground && !pl.land) { pl.land = true; pl.y = ground; const m = Math.round(Math.abs(pl.x - pl.x0) / 40); pl.m = m; if (m > O.best) { O.best = m; S.save('planeBest', m); pl.rec = true; } if (S.stage) this.tools(S); }
        if (pl.land) { pl.vx *= 0.9; pl.vy = 0; pl.y = ground; pl.fade = (pl.fade || 0) + dt; }
        const a = pl.land ? 0.1 : Math.atan2(pl.vy, pl.vx);
        ctx.save(); ctx.globalAlpha = pl.fade ? Math.max(0, 1 - (pl.fade - 2) / 2) : 1; ctx.translate(pl.x, pl.y); ctx.rotate(a); if (pl.vx < 0 && !pl.land) ctx.scale(1, -1);
        planeSprite(ctx, pl.P, pl.fill, 0.9, pl.land ? 0 : Math.sin(pl.t * 18) * 1.5, (pl.M || PLANES.dart).shape); ctx.restore();
        if (pl.land && pl.fade < 3) { ctx.globalAlpha = Math.max(0, 1 - pl.fade / 3); ctx.font = '700 16px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = '#5a3a20'; ctx.fillText(`${pl.m} m${pl.rec ? ' – Rekord! 🏆' : ''}`, pl.x, pl.y - 30); ctx.globalAlpha = 1; }
        // Bildrand: Flieger kommt auf der anderen Seite wieder herein (zählt weiter)
        if (pl.x > w + 60) { pl.x = -60; pl.x0 -= w + 120; }
        if (pl.x < -80) { pl.x = w + 60; pl.x0 += w + 140; }
        return !(pl.fade > 4);
      });
      ctx.globalAlpha = 1;
    },
    draw(S) {
      const { ctx, w, h, t, dt } = S;
      ctx.clearRect(0, 0, w, h);
      if (S.stage) { this.drawOrigami(S); this.drawPlanes(S); return; }
      if (S.data.o.planes.length) this.drawPlanes(S);
      this.ambient(S);
      S.data.next -= dt;
      if (!S.data.c && S.data.next < 0) { const m = S.margins(); const left = m.l >= m.r; S.data.c = { x: left ? Math.max(70, m.l / 2) : w - Math.max(70, m.r / 2), y: rnd(0.35, 0.7) * h, k: 0, col: pick(['#ff8fb8', '#8f7ff0', '#5fb8ff', '#ffd34e']), dir: left ? 1 : -1 }; S.data.next = rnd(22, 35); }
      const c = S.data.c; if (!c) return;
      c.k += dt;
      const fold = clamp(c.k / 3, 0, 1), fly = c.k > 3.4 ? c.k - 3.4 : 0;
      const x = c.x + c.dir * fly * fly * 30 + c.dir * fly * 40, y = c.y - fly * 60 - fly * fly * 8, s = 1 + fly * 0.05;
      ctx.save(); ctx.translate(x, y); ctx.scale(c.dir * s, s);
      ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.beginPath(); ctx.ellipse(4, 40 + fly * 30, 30, 6, 0, 0, TAU); ctx.fill();
      if (fold < 0.35) {
        // Blatt Papier dreht sich zur Raute
        const k = fold / 0.35; ctx.rotate(k * Math.PI / 4);
        ctx.fillStyle = c.col; ctx.fillRect(-30 * (1 - k * 0.3), -30 * (1 - k * 0.3), 60 * (1 - k * 0.3), 60 * (1 - k * 0.3));
        ctx.strokeStyle = 'rgba(0,0,0,.15)'; ctx.beginPath(); ctx.moveTo(-30, -30); ctx.lineTo(30, 30); ctx.stroke();
      } else {
        const k = (fold - 0.35) / 0.65, flap = fly ? Math.sin(t * 10) * 0.9 : 0;
        const dk = mix(c.col, '#000000', 0.18), lt = mix(c.col, '#ffffff', 0.25);
        ctx.fillStyle = dk; ctx.beginPath(); ctx.moveTo(-6, 4); ctx.lineTo(-40 * k, -24 * k); ctx.lineTo(-30 * k, -30 * k); ctx.lineTo(0, 0); ctx.fill();
        ctx.beginPath(); ctx.moveTo(6, 4); ctx.lineTo(38 * k, -30 * k); ctx.lineTo(44 * k, -36 * k); ctx.lineTo(0, 0); ctx.fill();
        ctx.fillStyle = c.col; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(0, -10); ctx.lineTo(14, 0); ctx.lineTo(0, 14); ctx.fill();
        ctx.fillStyle = lt; ctx.beginPath(); ctx.moveTo(-4, -2); ctx.lineTo(-8 * k, -40 * k * (1 - flap * 0.6)); ctx.lineTo(22 * k, -10 * k); ctx.fill();
        ctx.fillStyle = c.col; ctx.beginPath(); ctx.moveTo(4, 2); ctx.lineTo(-6 * k, 34 * k * (1 - flap * 0.6)); ctx.lineTo(20 * k, 6 * k); ctx.fill();
      }
      ctx.restore();
      if (y < -80 || x < -80 || x > w + 80) S.data.c = null;
    }
  });

  // =====================================================================
  // FEUER & EIS – echte Flammen gegen Eiskristalle. Die Grenze wandert:
  // je mehr du heute geübt hast, desto mehr Feuer!
  // =====================================================================
  function iceShards(g, x0, y0, n, dir, seed, big) {
    const r = seeded(seed);
    for (let i = 0; i < n; i++) {
      const x = x0 + (r() - 0.2) * big * 2.4, hh = big * (0.4 + r() * 1.1), wd = big * (0.12 + r() * 0.18), lean = (r() - 0.5) * 0.5;
      const gr = g.createLinearGradient(x - wd, 0, x + wd, 0); gr.addColorStop(0, '#e8fbff'); gr.addColorStop(0.45, '#9fe2ff'); gr.addColorStop(1, '#3a9ad8');
      g.fillStyle = gr; g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(x - wd, y0); g.lineTo(x + lean * hh * dir, y0 - hh * dir); g.lineTo(x + wd, y0); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.moveTo(x, y0); g.lineTo(x + lean * hh * dir, y0 - hh * dir); g.stroke();
    }
  }
  function flake(ctx, x, y, s, a) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.strokeStyle = 'rgba(235,250,255,.9)'; ctx.lineWidth = 1.2;
    for (let k = 0; k < 6; k++) { ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s); ctx.moveTo(0, -s * 0.55); ctx.lineTo(-s * 0.25, -s * 0.8); ctx.moveTo(0, -s * 0.55); ctx.lineTo(s * 0.25, -s * 0.8); ctx.stroke(); }
    ctx.restore();
  }
  function todayRatio() {
    try {
      const goal = Settings.get().dailyGoal || 20, d0 = new Date(); d0.setHours(0, 0, 0, 0);
      const sec = History.all().filter(r => new Date(r.date) >= d0).reduce((a, r) => a + (r.seconds || 0), 0);
      return { r: clamp(sec / 60 / goal, 0, 1), min: Math.round(sec / 60), goal };
    } catch (e) { return { r: 0.3, min: 0, goal: 20 }; }
  }
  BG.register('fireice', {
    replace: true, noFX: true, fps: 30,
    init(S) { S.data.f = []; S.data.sn = Array.from({ length: Math.round(70 * S.q) }, () => ({ x: rnd(0, S.w), y: rnd(0, S.h), v: rnd(20, 50), s: rnd(3, 7), a: rnd(0, 6) })); S.data.tr = todayRatio(); S.data.bx = null; S.data.steam = []; },
    screen(S) { S.data.tr = todayRatio(); },
    draw(S) {
      const { ctx, w, h, t, dt } = S, tr = S.data.tr;
      const target = w * (0.68 - 0.36 * tr.r);
      S.data.bx = S.data.bx == null ? target : lerp(S.data.bx, target, 0.02);
      const bx = S.data.bx + Math.sin(t * 0.5) * 12;
      // Eis-Seite
      const ice = S.cache('ice', w, h, g => {
        const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0b2a55'); gr.addColorStop(1, '#2a7ac0'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
        iceShards(g, w * 0.05, h, 9, 1, 3, Math.min(130, h * 0.16)); iceShards(g, w * 0.3, h, 7, 1, 7, Math.min(90, h * 0.11));
        iceShards(g, w * 0.08, 0, 12, -1, 11, Math.min(70, h * 0.08));
      });
      const fire = S.cache('fire', w, h, g => {
        const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1a0502'); gr.addColorStop(0.7, '#4a0f04'); gr.addColorStop(1, '#8a2a06'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
        const r = seeded(4); for (let i = 0; i < 70; i++) { const x = r() * w, y = h - r() * 26; const gg = g.createRadialGradient(x, y, 1, x, y, 26); gg.addColorStop(0, 'rgba(255,150,40,.7)'); gg.addColorStop(1, 'rgba(255,60,0,0)'); g.fillStyle = gg; g.fillRect(x - 26, y - 26, 52, 52); }
        g.fillStyle = '#1a0a04'; for (let x = 0; x < w; x += 18) { g.beginPath(); g.ellipse(x + r() * 10, h - 6, 14, 8, 0, 0, TAU); g.fill(); }
      });
      // v23: kein harter Schnitt mehr – das Feuer wird mit einem breiten Farbverlauf über das Eis geblendet
      const bl = Math.max(160, w * 0.26), a0 = bx - bl / 2;
      const iceA = x => clamp((bx + bl / 2 - x) / bl, 0, 1), fireA = x => clamp((x - a0) / bl, 0, 1);
      ctx.drawImage(ice, 0, 0, w, h);
      let off = S.data.off;
      if (!off || off.width !== Math.round(w) || off.height !== Math.round(h)) { off = S.data.off = document.createElement('canvas'); off.width = Math.round(w); off.height = Math.round(h); }
      const og = off.getContext('2d');
      og.globalCompositeOperation = 'source-over'; og.clearRect(0, 0, w, h); og.drawImage(fire, 0, 0, w, h);
      og.globalCompositeOperation = 'destination-in';
      const mg = og.createLinearGradient(a0, 0, a0 + bl, 0);
      mg.addColorStop(0, 'rgba(0,0,0,0)'); mg.addColorStop(0.5, 'rgba(0,0,0,.55)'); mg.addColorStop(1, 'rgba(0,0,0,1)');
      og.fillStyle = mg; og.fillRect(0, 0, w, h); og.globalCompositeOperation = 'source-over';
      ctx.drawImage(off, 0, 0, w, h);
      // zarter violetter Schimmer, wo sich Hitze und Kälte treffen
      const mix = ctx.createLinearGradient(a0, 0, a0 + bl, 0);
      mix.addColorStop(0, 'rgba(150,90,200,0)'); mix.addColorStop(0.5, 'rgba(170,90,190,.16)'); mix.addColorStop(1, 'rgba(150,90,200,0)');
      ctx.fillStyle = mix; ctx.fillRect(a0, 0, bl, h);
      for (const s of S.data.sn) { s.y += s.v * dt; s.x += Math.sin(t + s.y * 0.01) * 0.4; s.a += dt; if (s.y > h) { s.y = -10; s.x = rnd(0, w); } const al = iceA(s.x); if (al > 0.02) { ctx.globalAlpha = al; flake(ctx, s.x, s.y, s.s, s.a); } }
      for (let i = 0; i < 6; i++) { const x = (i * 0.11 + 0.03) * w, y = h * (0.15 + (i % 3) * 0.3); const a = Math.max(0, Math.sin(t * 2 + i * 1.7)) * iceA(x); ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ctx.beginPath(); for (let k = 0; k < 8; k++) { const an = k * Math.PI / 4, r2 = k % 2 ? 2 : 9; ctx.lineTo(x + Math.cos(an) * r2, y + Math.sin(an) * r2); } ctx.fill(); }
      ctx.globalAlpha = 1;
      // Feuer-Seite
      const n = Math.round(9 * S.q) + 3;
      for (let i = 0; i < n; i++) { const x = rnd(a0, w + 10); S.data.f.push({ x, y: h - rnd(0, 10), vx: rnd(-15, 15), vy: -rnd(70, 150), life: 0, max: rnd(0.9, 1.8), s: rnd(18, 40) }); }
      if (Math.random() < 0.5) S.data.f.push({ x: rnd(bx, w), y: h - 10, vx: rnd(-30, 30), vy: -rnd(200, 320), life: 0, max: rnd(1, 2), s: 2, spark: true });
      ctx.globalCompositeOperation = 'lighter';
      for (const p of S.data.f) {
        p.life += dt; const k = p.life / p.max;
        p.vx += (noise(p.y * 0.01 + t, p.x * 0.01) - 0.5) * 140 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        const fa = fireA(p.x); if (fa <= 0.01) continue;
        if (p.spark) { ctx.globalAlpha = (1 - k) * fa; ctx.fillStyle = '#ffe08a'; ctx.fillRect(p.x, p.y, 2, 2); continue; }
        const sz = p.s * (1 - k * 0.7);
        const col = k < 0.2 ? 'rgba(255,240,170,.9)' : k < 0.5 ? 'rgba(255,170,50,.8)' : k < 0.8 ? 'rgba(230,70,20,.6)' : 'rgba(120,30,10,.4)';
        ctx.globalAlpha = (1 - k) * 0.55 * fa; ctx.drawImage(glow(col, 64), p.x - sz, p.y - sz, sz * 2, sz * 2);
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      S.data.f = S.data.f.filter(p => p.life < p.max);
      if (S.data.f.length > 700) S.data.f.splice(0, S.data.f.length - 700);
      // Dampf an der Grenze
      if (Math.random() < 0.5) S.data.steam.push({ x: bx + rnd(-15, 15), y: rnd(0.2, 1) * h, a: 0.4, s: rnd(20, 40) });
      S.data.steam = S.data.steam.filter(p => { p.y -= 25 * dt; p.s += 12 * dt; p.a -= dt * 0.25; if (p.a <= 0) return false; ctx.globalAlpha = p.a; ctx.drawImage(glow('rgba(230,240,255,.6)', 64), p.x - p.s, p.y - p.s, p.s * 2, p.s * 2); return true; });
      ctx.globalAlpha = 1;
      // Hinweis, warum die Grenze dort ist
      ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center';
      const lbl = `🔥 heute ${tr.min} von ${tr.goal} min – mehr Übung, mehr Feuer`;
      const tw = ctx.measureText(lbl).width + 20;
      ctx.fillStyle = 'rgba(0,0,0,.45)'; rr(ctx, clamp(bx, tw / 2 + 4, w - tw / 2 - 4) - tw / 2, h - 34, tw, 24, 12); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(lbl, clamp(bx, tw / 2 + 4, w - tw / 2 - 4), h - 22);
    }
  });

  // =====================================================================
  // SYNTHWAVE – v24 neu gebaut: echte 3D-Welt mit fester Landschaft.
  // Die Kamera fährt geradeaus über eine Neon-Straße; links und rechts kleinere
  // Gitterberge, an der Straße viele Palmen, am Horizont eine Neon-Stadt vor der Sonne.
  // Wichtig: Die vorderste Reihe wird an einer sehr nahen Ebene (zN) sauber
  // abgeschnitten – dort liegt alles schon weit außerhalb des Bildschirms,
  // darum sieht man keinen „Schnitt“ mehr. Die Berge hängen an Weltkoordinaten,
  // sie verändern ihre Form beim Näherkommen also nicht mehr.
  // =====================================================================
  function palm(ctx, x, y, s, lean) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s * lean, s); ctx.fillStyle = '#12051f'; ctx.strokeStyle = '#12051f';
    ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(10, -80, -6, -160); ctx.stroke();
    for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.5; ctx.beginPath(); ctx.moveTo(-6, -160); ctx.quadraticCurveTo(-6 + Math.cos(a) * 50, -160 + Math.sin(a) * 30 - 20, -6 + Math.cos(a) * 90, -160 + Math.sin(a) * 20 + 40); ctx.quadraticCurveTo(-6 + Math.cos(a) * 50, -160 + Math.sin(a) * 30, -6, -156); ctx.fill(); }
    ctx.restore();
  }
  function synthCity(g, w, hz, cx) {
    const r = seeded(21), half = Math.min(w * 0.24, 360), H = Math.min(hz * 0.3, 190);
    // zwei Ebenen: hinten heller (Dunst), vorn dunkel mit Fenstern
    for (const layer of [0, 1]) {
      let x = cx - half;
      while (x < cx + half) {
        const bw = (layer ? 14 : 18) + r() * (layer ? 26 : 30);
        const edge = 1 - Math.pow(Math.abs(x + bw / 2 - cx) / half, 2);
        const bh = H * (0.25 + 0.75 * r()) * (0.35 + 0.65 * edge) * (layer ? 0.85 : 1);
        g.fillStyle = layer ? '#14052a' : '#2a0d4a';
        g.fillRect(x, hz - bh, bw - 2, bh);
        if (layer) {
          g.fillStyle = 'rgba(255,43,214,.55)'; g.fillRect(x, hz - bh, bw - 2, 1.5);
          for (let yy = hz - bh + 5; yy < hz - 4; yy += 6) for (let xx = x + 3; xx < x + bw - 5; xx += 5) {
            const v = r(); if (v < 0.22) { g.fillStyle = v < 0.07 ? 'rgba(0,229,255,.85)' : v < 0.15 ? 'rgba(255,94,196,.8)' : 'rgba(255,214,120,.75)'; g.fillRect(xx, yy, 2, 2.5); }
          }
          if (r() < 0.25) { g.strokeStyle = '#2a0d4a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + bw / 2, hz - bh); g.lineTo(x + bw / 2, hz - bh - 14); g.stroke(); }
        } else { g.fillStyle = 'rgba(255,140,220,.25)'; g.fillRect(x, hz - bh, bw - 2, 1); }
        x += bw;
      }
    }
  }
  BG.register('synthwave', {
    replace: true, noFX: true, fps: 30,
    init(S) {
      S.data.z = 0;
      S.data.st = Array.from({ length: Math.round(120 * S.q) }, () => ({ x: Math.random(), y: Math.random() * 0.5, p: rnd(0, 6) }));
    },
    draw(S) {
      const { ctx, w, h, t, dt } = S, hz = h * 0.58, cx = w / 2;
      fillSky(S, ['#0d0221', '#2a0a4a', '#6a1a6a', '#ff5ec4']);
      for (const s of S.data.st) { ctx.fillStyle = `rgba(255,255,255,${0.3 + 0.3 * Math.sin(t * 2 + s.p)})`; ctx.fillRect(s.x * w, s.y * h, 1.5, 1.5); }
      // Sonne mit wandernden Streifen
      const sr = Math.min(w, h) * 0.2, sy = hz - sr * 0.5;
      ctx.drawImage(glow('rgba(255,120,200,.5)', 128), cx - sr * 2.2, sy - sr * 2.2, sr * 4.4, sr * 4.4);
      ctx.save(); ctx.beginPath(); ctx.arc(cx, sy, sr, 0, TAU); ctx.clip();
      ctx.fillStyle = vg(ctx, sy - sr, sy + sr, ['#ffe14d', '#ff8a3c', '#ff2bd6']); ctx.fillRect(cx - sr, sy - sr, sr * 2, sr * 2);
      ctx.fillStyle = '#2a0a4a';
      for (let i = 0; i < 7; i++) { const yy = sy + sr * (0.05 + i * 0.14) + ((t * 3) % (sr * 0.14)), hh = 1 + i * 1.8; ctx.fillRect(cx - sr, yy, sr * 2, hh); }
      ctx.restore();
      // ferne Bergketten links und rechts (lassen die Mitte für die Stadt frei)
      const far = S.cache('far2', w, h, g => {
        const r = seeded(3);
        for (const side of [-1, 1]) {
          g.fillStyle = '#1a0630'; g.strokeStyle = 'rgba(255,43,214,.8)'; g.lineWidth = 1.6;
          g.beginPath(); const x0 = side < 0 ? -10 : w + 10, x1 = cx + side * Math.min(w * 0.2, 300);
          g.moveTo(x0, hz); let x = x0;
          while (side < 0 ? x < x1 : x > x1) { const pw = 50 + r() * 90, k = Math.abs(x - cx) / (w / 2), ph = (14 + r() * 60) * (0.3 + k); x -= side * pw / 2; g.lineTo(x, hz - ph); x -= side * pw / 2; g.lineTo(x, hz - r() * 10); }
          g.lineTo(x1, hz); g.closePath(); g.fill(); g.stroke();
        }
        synthCity(g, w, hz, cx);
      });
      ctx.drawImage(far, 0, 0, w, h);
      // blinkende Lichter auf den Hochhäusern
      const half = Math.min(w * 0.24, 360);
      for (let i = 0; i < 5; i++) { if (Math.sin(t * 2.2 + i * 1.7) < 0.3) continue; const x = cx - half * 0.8 + i * half * 0.4, y = hz - Math.min(hz * 0.3, 190) * (0.55 + 0.3 * Math.sin(i * 7.1)); ctx.drawImage(glow('rgba(255,60,90,.9)', 32), x - 6, y - 6, 12, 12); }
      ctx.fillStyle = vg(ctx, hz - 30, hz + 4, ['rgba(255,94,196,0)', 'rgba(255,94,196,.28)']); ctx.fillRect(0, hz - 30, w, 34);

      // ---------- 3D-Gitter ----------
      S.data.z += dt * 0.55;
      const Z = S.data.z, camH = 1, F = h * 0.3, K = w * 0.09, zN = 0.18;
      const R = Math.round(13 + 6 * S.q);
      const ROAD = 1.5, VALLEY = 3.2;
      const hgt = (gx, gz) => { const a = Math.abs(gx); if (a <= VALLEY) return 0; return Math.min(1.35, (a - VALLEY) * 0.3) * (0.3 + 1.1 * noise(gx * 0.43 + 50, gz * 0.31)); };
      const px = (gx, zz) => cx + gx / zz * K, py = (zz, hh) => hz + (camH - hh) / zz * F;
      ctx.fillStyle = '#140426'; ctx.fillRect(0, hz, w, h - hz);
      ctx.fillStyle = vg(ctx, hz - 2, hz + 14, ['rgba(255,94,196,.45)', 'rgba(255,94,196,0)']); ctx.fillRect(0, hz - 2, w, 16);
      ctx.lineWidth = 1.1; ctx.lineJoin = 'round';
      const k0 = Math.floor(Z + zN);   // Reihe direkt vor der Kamera
      const palms = [];
      for (let k = Math.floor(Z) + R; k >= k0; k--) {
        // Reihe zwischen Welt-z = k (vorn) und k+1 (hinten); vorn an der Nahebene abschneiden
        let zF = k - Z, zB = k + 1 - Z, tF = 0;
        if (zB <= zN) continue;
        if (zF < zN) { tF = (zN - zF); zF = zN; }   // Anteil der Reihe, der schon hinter der Kamera liegt
        const fog = clamp(1 - zB / R, 0, 1);
        const C = Math.ceil((w / 2) * zB / K) + 2;
        const step = zB > 10 ? 2 : 1;
        // außen zuerst malen, dann zur Mitte – so verdecken nahe Hänge die weiter außen liegenden richtig
        const cols = [];
        for (let i = C - C % step; i >= 0; i -= step) { cols.push(i); cols.push(-i - step); }
        for (const i of cols) {
          const i2 = i + step;
          const hF1 = lerp(hgt(i, k), hgt(i, k + 1), tF), hF2 = lerp(hgt(i2, k), hgt(i2, k + 1), tF);
          const hB1 = hgt(i, k + 1), hB2 = hgt(i2, k + 1);
          const x1 = px(i, zF), x2 = px(i2, zF), x3 = px(i2, zB), x4 = px(i, zB);
          if (Math.max(x1, x2, x3, x4) < -40 || Math.min(x1, x2, x3, x4) > w + 40) continue;
          const y1 = py(zF, hF1), y2 = py(zF, hF2), y3 = py(zB, hB2), y4 = py(zB, hB1);
          if (Math.min(y1, y2, y3, y4) > h + 40) continue;
          const flat = hF1 + hF2 + hB1 + hB2 === 0;
          const road = flat && i >= -ROAD && i2 <= ROAD;
          ctx.fillStyle = flat ? '#140426' : '#1e0738';
          ctx.strokeStyle = road ? `rgba(0,229,255,${0.25 + 0.7 * fog})` : flat ? `rgba(160,60,255,${0.18 + 0.5 * fog})` : `rgba(255,43,214,${0.25 + 0.7 * fog})`;
          ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
        // Palmen dieser Reihe (stehen bei Welt-z = k + 0,5) – direkt nach ihrer Reihe malen, damit nahe Berge sie richtig verdecken
        const pz = k + 0.5 - Z;
        if (pz > zN + 0.05 && pz < R - 1) {
          const r = (k * 9301 + 49297) % 233280 / 233280;
          for (const sd of [-1, 1]) {
            if ((k + (sd > 0 ? 1 : 0)) % 2 && r < 0.6) continue;   // nicht jede Reihe, leicht unregelmäßig
            const gx = sd * (ROAD + 0.75 + ((k * 7 + (sd > 0 ? 3 : 0)) % 5) * 0.18);
            const X = px(gx, pz), Y = py(pz, 0), sc = clamp(1.05 / pz, 0.04, 3);
            if (X < -sc * 120 || X > w + sc * 120) continue;
            ctx.globalAlpha = clamp((R - 1 - pz) / 3, 0, 1);
            palm(ctx, X, Y, sc, sd * (0.9 + r * 0.25));
            ctx.globalAlpha = 1;
          }
        }
      }
      // Straßen-Mittelstreifen (laufen auf einen zu)
      ctx.fillStyle = 'rgba(0,229,255,.75)';
      for (let k = Math.floor(Z); k < Math.floor(Z) + R; k++) {
        const a = k + 0.15 - Z, b = k + 0.55 - Z; if (b <= zN) continue;
        const za = Math.max(a, zN), y1 = py(za, 0), y2 = py(b, 0); if (y2 > h) continue;
        const wa = 0.06 / za * K, wb = 0.06 / b * K;
        ctx.globalAlpha = clamp(1 - b / R, 0, 1);
        ctx.beginPath(); ctx.moveTo(cx - wa, y1); ctx.lineTo(cx + wa, y1); ctx.lineTo(cx + wb, y2); ctx.lineTo(cx - wb, y2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  });

  // =====================================================================
  // GEWITTER – Regen draußen, Tropfen laufen an der Scheibe herunter,
  // Blitze „wachsen“ in Bruchteilen einer Sekunde wie echte Blitze
  // =====================================================================
  function makeBolt(S) {
    const segs = [], x0 = rnd(0.1, 0.9) * S.w, y1 = S.h * rnd(0.75, 0.95);
    const grow = (x, y, a, len, wd, main, depth) => {
      let px = x, py = y;
      while (py < y1 && len > 0) {
        const step = rnd(8, 20); a += rnd(-0.5, 0.5); a = clamp(a, Math.PI / 2 - 0.9, Math.PI / 2 + 0.9);
        const nx = px + Math.cos(a) * step, ny = py + Math.sin(a) * step;
        segs.push({ x0: px, y0: py, x1: nx, y1: ny, wd, main });
        if (depth < 3 && Math.random() < (main ? 0.08 : 0.04)) grow(nx, ny, a + rnd(-0.9, 0.9), rnd(60, 220) / (depth + 1), wd * 0.5, false, depth + 1);
        px = nx; py = ny; len -= step;
      }
    };
    grow(x0, -10, Math.PI / 2, 99999, 3.2, true, 0);
    return { segs, k: 0, flash: 0, strikes: Math.random() < 0.5 ? 2 : 3, thunder: false };
  }
  // v2.0: schönere Stadt – zwei Häuserebenen, Dächer, Türme, warme Fenster, Laternen, nasse Straße
  function stormCity(g, w, h, seed) {
    const r = seeded(seed), base = h * 0.9;
    // ferne Ebene (bläulich)
    for (let x = -10; x < w + 10;) {
      const bw = 30 + r() * 60, bh = h * (0.12 + r() * 0.16);
      g.fillStyle = '#1a2236'; g.fillRect(x, base - bh - 18, bw, bh + 40);
      if (r() < 0.25) { g.fillRect(x + bw / 2 - 1, base - bh - 40, 2, 22); }
      for (let y = base - bh - 10; y < base - 4; y += 9) for (let xx = x + 4; xx < x + bw - 4; xx += 7) if (r() < 0.18) { g.fillStyle = `rgba(255,${200 + r() * 40 | 0},120,${0.35 + r() * 0.3})`; g.fillRect(xx, y, 3, 4); }
      x += bw + 2 + r() * 8;
    }
    // nahe Ebene (dunkel, detailreicher)
    const tops = [];
    for (let x = -20; x < w + 20;) {
      const bw = 50 + r() * 90, bh = h * (0.08 + r() * 0.2), top = base - bh, kind = r();
      const gr = g.createLinearGradient(x, 0, x + bw, 0); gr.addColorStop(0, '#0b0e18'); gr.addColorStop(1, '#11162a');
      g.fillStyle = gr; g.fillRect(x, top, bw, bh + 60);
      if (kind < 0.2) { g.beginPath(); g.moveTo(x - 4, top); g.lineTo(x + bw / 2, top - bw * 0.35); g.lineTo(x + bw + 4, top); g.fill(); }
      else if (kind < 0.3) { g.fillRect(x + bw * 0.4, top - 50, bw * 0.2, 50); g.beginPath(); g.moveTo(x + bw * 0.38, top - 50); g.lineTo(x + bw / 2, top - 90); g.lineTo(x + bw * 0.62, top - 50); g.fill(); }
      else if (kind < 0.45) { g.fillRect(x + bw * 0.2, top - 24, 14, 24); g.beginPath(); g.ellipse(x + bw * 0.2 + 7, top - 26, 11, 5, 0, 0, TAU); g.fill(); g.fillRect(x + bw * 0.2 + 2, top - 14, 2, 14); g.fillRect(x + bw * 0.2 + 10, top - 14, 2, 14); }
      else if (kind < 0.6) { g.strokeStyle = '#0b0e18'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + bw * 0.7, top); g.lineTo(x + bw * 0.7, top - 34); g.moveTo(x + bw * 0.7 - 8, top - 24); g.lineTo(x + bw * 0.7 + 8, top - 24); g.stroke(); }
      for (let y = top + 10; y < base - 8; y += 16) for (let xx = x + 8; xx < x + bw - 10; xx += 14) {
        const on = r() < 0.32, warm = r() < 0.8;
        g.fillStyle = on ? (warm ? `rgba(255,${190 + r() * 50 | 0},${100 + r() * 50 | 0},${0.55 + r() * 0.4})` : `rgba(160,210,255,${0.5 + r() * 0.3})`) : 'rgba(40,50,70,.6)';
        g.fillRect(xx, y, 7, 9);
        if (on && r() < 0.4) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(xx, y + 4, 7, 1); }
      }
      tops.push([x, top, bw]);
      x += bw + r() * 4;
    }
    // Straße, Laternen, Spiegelungen
    const sg = g.createLinearGradient(0, base, 0, h); sg.addColorStop(0, '#0a0d16'); sg.addColorStop(1, '#05070c');
    g.fillStyle = sg; g.fillRect(0, base, w, h - base);
    for (let x = 40; x < w; x += 160) {
      g.fillStyle = '#05070c'; g.fillRect(x, base - 46, 3, 46); g.fillRect(x - 6, base - 48, 14, 3);
      const lg = g.createRadialGradient(x + 1, base - 44, 1, x + 1, base - 44, 40); lg.addColorStop(0, 'rgba(255,220,150,.6)'); lg.addColorStop(1, 'rgba(255,220,150,0)');
      g.fillStyle = lg; g.beginPath(); g.arc(x + 1, base - 44, 40, 0, TAU); g.fill();
      const rg = g.createLinearGradient(0, base, 0, h); rg.addColorStop(0, 'rgba(255,210,140,.25)'); rg.addColorStop(1, 'rgba(255,210,140,0)');
      g.fillStyle = rg; g.fillRect(x - 3, base + 2, 9, h - base);
    }
    return tops;
  }
  BG.register('storm', {
    replace: true, noFX: true, fps: 40,
    init(S) {
      S.data.rain = Array.from({ length: Math.round(320 * S.q) }, () => ({ x: rnd(0, S.w), y: rnd(0, S.h), v: rnd(700, 1100), l: rnd(12, 26) }));
      S.data.drops = Array.from({ length: Math.round(90 * S.q) }, () => ({ x: rnd(0, S.w), y: rnd(0, S.h), r: rnd(1.8, 4.5), run: 0 }));
      S.data.trails = []; S.data.bolt = null; S.data.next = rnd(2, 5); S.data.splash = [];
      S.data.clouds = Array.from({ length: 7 }, (_, i) => ({ x: rnd(-200, S.w), y: rnd(-60, S.h * 0.18), v: rnd(10, 25), img: cloudPuff(Math.round(rnd(300, 520)), ['rgba(70,80,110,.95)', 'rgba(30,36,56,0)'], i + 2) }));
    },
    draw(S) {
      const { ctx, w, h, t, dt } = S;
      fillSky(S, ['#151a2a', '#252c44', '#1a2030']);
      const b = S.data.bolt;
      const flash = b ? b.flash : 0;
      // Silhouette der Stadt/Hügel (wird beim Blitz kurz hell)
      const land = S.cache('city2', w, h, g => { S.data.tops = stormCity(g, w, h, 11); });
      for (const c of S.data.clouds) { c.x += c.v * dt; if (c.x > w + 50) c.x = -c.img.width; ctx.drawImage(c.img, c.x, c.y); }
      if (flash > 0) { ctx.fillStyle = `rgba(200,210,255,${flash * 0.5})`; ctx.fillRect(0, 0, w, h); }
      // Blitz: Leitblitz wächst nach unten, dann grelle Hauptentladung, 2–3 Mal flackernd
      S.data.next -= dt;
      if (!b && S.data.next < 0) { S.data.bolt = makeBolt(S); S.data.next = rnd(6, 14); }
      if (b) {
        b.k += dt;
        const LEAD = 0.14;
        const front = b.k < LEAD ? -10 + (b.k / LEAD) * (h + 20) : h * 2;
        let bright = 0;
        if (b.k >= LEAD) { const tt = b.k - LEAD, per = 0.11; const idx = Math.floor(tt / per); bright = idx < b.strikes ? (1 - (tt % per) / per) * (idx === 0 ? 1 : 0.7) : Math.max(0, 1 - (tt - b.strikes * per) / 0.25) * 0.3; }
        b.flash = bright;
        ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
        for (const pass of [[16, 0.14], [6, 0.45], [2.2, 1]]) {
          ctx.lineWidth = pass[0];
          ctx.strokeStyle = b.k < LEAD ? `rgba(170,190,255,${pass[1] * 0.5})` : `rgba(235,240,255,${pass[1] * Math.max(0.15, bright)})`;
          ctx.beginPath();
          for (const s of b.segs) { if (s.y0 > front) continue; if (b.k >= LEAD && !s.main && bright < 0.2) continue; ctx.moveTo(s.x0, s.y0); ctx.lineTo(Math.min(1, 1) * s.x1, Math.min(s.y1, front)); }
          ctx.stroke();
        }
        ctx.globalCompositeOperation = 'source-over';
        if (b.k >= LEAD && !b.thunder) { b.thunder = true; setTimeout(() => { const s = snd(); if (s && s.thunder) s.thunder(); }, rnd(300, 1200)); }
        if (b.k > LEAD + b.strikes * 0.11 + 0.3) { S.data.bolt = null; }
      }
      ctx.drawImage(land, 0, 0, w, h);
      if (flash > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = flash * 0.35; ctx.drawImage(land, 0, 0, w, h); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = `rgba(160,170,210,${flash * 0.18})`; ctx.fillRect(0, h * 0.6, w, h); }
      // Regen draußen
      ctx.strokeStyle = 'rgba(170,190,230,.32)'; ctx.lineWidth = 1; ctx.beginPath();
      for (const r of S.data.rain) { r.y += r.v * dt; r.x += r.v * 0.18 * dt; if (r.y > h) { if (Math.random() < 0.2) S.data.splash.push({ x: r.x, y: h - rnd(0, 30), a: 1 }); r.y = -30; r.x = rnd(-100, w); } ctx.moveTo(r.x, r.y); ctx.lineTo(r.x - r.l * 0.18, r.y - r.l); }
      ctx.stroke();
      ctx.strokeStyle = 'rgba(190,210,240,.5)';
      S.data.splash = S.data.splash.filter(p => { p.a -= dt * 3; if (p.a <= 0) return false; ctx.globalAlpha = p.a; ctx.beginPath(); ctx.ellipse(p.x, p.y, 6 * (1 - p.a) + 2, 2, 0, 0, TAU); ctx.stroke(); return true; });
      ctx.globalAlpha = 1;
      // Tropfen an der Fensterscheibe (v2.0: Lichtbrechung, Glanzpunkt, nasse Laufspur)
      const mist = S.cache('mist', w, h, g => { const r = seeded(5); for (let i = 0; i < 900 * S.q; i++) { const x = r() * w, y = r() * h, rr2 = 0.5 + r() * 1.3; g.fillStyle = 'rgba(200,215,240,.22)'; g.beginPath(); g.arc(x, y, rr2, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x - rr2 * 0.4, y - rr2 * 0.5, 0.8, 0.8); } });
      ctx.drawImage(mist, 0, 0, w, h);
      ctx.lineCap = 'round';
      S.data.trails = S.data.trails.filter(tr => {
        tr.a -= dt * 0.12; if (tr.a <= 0 || tr.pts.length < 2) return tr.a > 0;
        ctx.strokeStyle = `rgba(190,210,240,${0.22 * tr.a})`; ctx.lineWidth = tr.w; ctx.beginPath(); ctx.moveTo(tr.pts[0][0], tr.pts[0][1]); for (const q of tr.pts) ctx.lineTo(q[0], q[1]); ctx.stroke();
        ctx.strokeStyle = `rgba(255,255,255,${0.18 * tr.a})`; ctx.lineWidth = Math.max(0.6, tr.w * 0.25); ctx.beginPath(); ctx.moveTo(tr.pts[0][0] - tr.w * 0.25, tr.pts[0][1]); for (const q of tr.pts) ctx.lineTo(q[0] - tr.w * 0.25, q[1]); ctx.stroke();
        return true;
      });
      if (S.data.trails.length > 60) S.data.trails.splice(0, S.data.trails.length - 60);
      for (const d of S.data.drops) {
        if (!d.run && Math.random() < 0.0025) { d.run = rnd(40, 110); d.tr = { pts: [[d.x, d.y]], a: 1, w: d.r * 0.9 }; S.data.trails.push(d.tr); }
        if (d.run) {
          d.y += d.run * dt * (0.6 + 0.4 * Math.sin(t * 3 + d.x)); d.x += Math.sin(d.y * 0.045 + d.x) * 0.35;
          if (d.tr) { const lp = d.tr.pts[d.tr.pts.length - 1]; if (Math.hypot(lp[0] - d.x, lp[1] - d.y) > 4) d.tr.pts.push([d.x, d.y - d.r]); }
          if (d.y > h + 10) { d.y = rnd(-10, h * 0.6); d.x = rnd(0, w); d.run = 0; d.r = rnd(1.8, 4.5); d.tr = null; }
        }
        const rx = d.r, ry = d.r * (d.run ? 1.35 : 1);
        // Körper: zeigt (umgedreht) hellen Himmel unten, dunkle Stadt oben
        const g = ctx.createLinearGradient(d.x, d.y - ry, d.x, d.y + ry);
        g.addColorStop(0, 'rgba(10,14,26,.55)'); g.addColorStop(0.55, 'rgba(60,72,100,.35)'); g.addColorStop(1, `rgba(190,205,240,${0.55 + flash * 0.4})`);
        ctx.fillStyle = g; ctx.beginPath();
        if (d.run) { ctx.moveTo(d.x, d.y - ry * 1.5); ctx.bezierCurveTo(d.x + rx * 0.9, d.y - ry * 0.4, d.x + rx, d.y + ry, d.x, d.y + ry); ctx.bezierCurveTo(d.x - rx, d.y + ry, d.x - rx * 0.9, d.y - ry * 0.4, d.x, d.y - ry * 1.5); }
        else ctx.ellipse(d.x, d.y, rx, ry, 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = 'rgba(8,10,20,.35)'; ctx.lineWidth = 0.7; ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.ellipse(d.x - rx * 0.35, d.y - ry * 0.35, Math.max(0.6, rx * 0.22), Math.max(0.5, ry * 0.16), -0.5, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  });

  // =====================================================================
  // WINTERSTURM – dichter Schneesturm mit Böen, Frost wächst in den Ecken,
  // Schnee bleibt auf den Kacheln liegen und lässt sich mit der Schaufel
  // herunterschieben – unten wächst ein Schneehaufen.
  // =====================================================================
  const SHOVEL = svgCursor('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><g transform="rotate(35 20 20)"><rect x="18" y="2" width="4" height="22" rx="2" fill="#8a5a2a"/><rect x="14" y="1" width="12" height="4" rx="2" fill="#5a3a1a"/><path d="M11 24 h18 v8 q-9 8 -18 0z" fill="#9fb3c8" stroke="#4a5a6a" stroke-width="1.5"/></g></svg>', 8, 34);
  BG.register('winter', {
    replace: false, front: true, fps: 30,
    init(S) {
      S.data.fl = Array.from({ length: Math.round(520 * S.q) + 60 }, () => ({ x: rnd(0, S.w), y: rnd(0, S.h), z: rnd(0.3, 1), p: rnd(0, 6) }));
      S.data.caps = S.data.caps || new WeakMap();
      S.data.heap = new Float32Array(Math.ceil(S.w / 6) + 2);
      S.data.chunks = []; S.data.gust = 0; S.data.gNext = rnd(6, 12); S.data.frost = S.data.frost || 0;
      S.data.frostImg = this.frostSprite(Math.min(300, S.w * 0.24)); S.data.drift = [];
      S.data.bt = 0; S.data.bx = [];
    },
    // v24: schönere Eisblumen – feine sechseckige Kristall-Äste (60°-Seitenzweige) mit weichem Reif-Schleier
    frostSprite(R) {
      R = Math.ceil(R);
      const c = document.createElement('canvas'); c.width = c.height = R; const g = c.getContext('2d');
      const r = seeded(9);
      // weicher, milchiger Reif in der Ecke
      let gr = g.createRadialGradient(0, 0, 0, 0, 0, R * 0.95);
      gr.addColorStop(0, 'rgba(240,250,255,.55)'); gr.addColorStop(0.35, 'rgba(225,242,255,.28)'); gr.addColorStop(1, 'rgba(225,242,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, R, R);
      // feine Körnung
      for (let i = 0; i < R * 3; i++) { const a = r() * Math.PI / 2, d = Math.pow(r(), 1.6) * R * 0.85; g.fillStyle = `rgba(255,255,255,${0.15 + r() * 0.35})`; g.fillRect(Math.cos(a) * d, Math.sin(a) * d, 1, 1); }
      const branch = (x, y, a, len, wd, d, alpha) => {
        if (len < 3 || d > 4) return;
        const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
        g.strokeStyle = `rgba(120,170,215,${alpha * 0.35})`; g.lineWidth = wd + 1.2; g.beginPath(); g.moveTo(x + 0.8, y + 0.8); g.lineTo(x2 + 0.8, y2 + 0.8); g.stroke();
        g.strokeStyle = `rgba(255,255,255,${alpha})`; g.lineWidth = wd; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
        const n = Math.max(2, Math.floor(len / 9));
        for (let i = 1; i < n; i++) {
          const k = i / n, bx = x + (x2 - x) * k, by = y + (y2 - y) * k, sl = len * 0.34 * (1 - k * 0.7) * (0.7 + r() * 0.5);
          branch(bx, by, a + Math.PI / 3, sl, wd * 0.62, d + 1, alpha * 0.9);
          branch(bx, by, a - Math.PI / 3, sl, wd * 0.62, d + 1, alpha * 0.9);
        }
        if (d < 2 && r() < 0.6) { g.fillStyle = `rgba(255,255,255,${alpha})`; g.beginPath(); g.arc(x2, y2, wd * 0.9, 0, TAU); g.fill(); }
      };
      g.lineCap = 'round';
      // Hauptäste wachsen vom Rand ins Bild, leicht gebogen (mehrere Teilstücke)
      for (let i = 0; i < 9; i++) {
        let x = i < 5 ? r() * R * 0.3 : 0, y = i < 5 ? 0 : r() * R * 0.3, a = (i < 5 ? 0.35 + r() * 0.9 : 0.25 + r() * 0.9), len = R * (0.32 + r() * 0.35);
        for (let s2 = 0; s2 < 3; s2++) { const l = len / 3; branch(x, y, a, l, 1.8 - s2 * 0.4, s2, 0.85 - s2 * 0.15); x += Math.cos(a) * l; y += Math.sin(a) * l; a += (r() - 0.5) * 0.35; }
      }
      // kleine Sterne (einzelne Kristalle)
      for (let i = 0; i < 10; i++) { const a = r() * Math.PI / 2, d = R * (0.25 + r() * 0.5), x = Math.cos(a) * d, y = Math.sin(a) * d, sz = 3 + r() * 6;
        for (let k = 0; k < 6; k++) branch(x, y, k * Math.PI / 3 + r(), sz, 0.8, 3, 0.7); }
      // Glitzerpunkte
      for (let i = 0; i < 26; i++) { const a = r() * Math.PI / 2, d = r() * R * 0.75; gr = g.createRadialGradient(Math.cos(a) * d, Math.sin(a) * d, 0, Math.cos(a) * d, Math.sin(a) * d, 3); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(Math.cos(a) * d - 3, Math.sin(a) * d - 3, 6, 6); }
      return c;
    },
    cap(S, b) {
      let c = S.data.caps.get(b.el);
      const n = Math.max(2, Math.ceil(b.w / 6));
      if (!c || c.bins.length !== n) { c = { bins: new Float32Array(n) }; S.data.caps.set(b.el, c); }
      return c;
    },
    near(S, x, y) {
      for (const b of S.data.bx) { if (b.top) continue; const c = S.data.caps.get(b.el); if (!c) continue; if (x > b.x && x < b.x + b.w && y > b.y - 30 && y < b.y) { const i = Math.floor((x - b.x) / 6); if ((c.bins[i] || 0) > 1.5) return { b, c }; } }
      return null;
    },
    pointer(S, type, p) {
      if (type === 'down' && p.bg && this.near(S, p.x, p.y)) { S.data.shovel = { x: p.x }; return true; }
      if (type === 'move' && S.data.shovel && S.mouse.down) {
        const hit = this.near(S, p.x, p.y) || (() => { for (const b of S.data.bx) if (!b.top && p.x > b.x && p.x < b.x + b.w && Math.abs(p.y - b.y) < 34) { const c = S.data.caps.get(b.el); if (c) return { b, c }; } return null; })();
        if (hit) {
          const { b, c } = hit, i0 = Math.floor((p.x - b.x) / 6);
          for (let i = i0 - 3; i <= i0 + 3; i++) {
            if (i < 0 || i >= c.bins.length || c.bins[i] < 0.5) continue;
            const take = c.bins[i] * 0.85; c.bins[i] -= take;
            S.data.chunks.push({ x: b.x + i * 6, y: b.y - take, vx: (S.mouse.vx || 0) * 4 + rnd(-30, 30), vy: rnd(-60, 10), m: take, r: Math.min(9, 2 + take * 0.4) });
          }
          const s = snd(); if (s && s.noise && Math.random() < 0.2) s.noise({ dur: 0.15, vol: 0.06, bus: 'sfx', lowpass: 1200 });
        }
      }
      if (type === 'up') S.data.shovel = null;
    },
    cursor(S, x, y) { return this.near(S, x, y) || S.data.shovel ? SHOVEL : ''; },
    // v2.0: Kacheln werden ausgeblendet → ihr Schnee rutscht herunter (bleibt nicht in der Luft hängen)
    stageChange(S, on) {
      if (!on) return;
      for (const b of S.data.bx) {
        if (b.top) continue; const c = S.data.caps.get(b.el); if (!c) continue;
        for (let i = 0; i < c.bins.length; i += 2) if (c.bins[i] > 0.8) S.data.chunks.push({ x: b.x + i * 6, y: b.y - c.bins[i], vx: rnd(-40, 40), vy: rnd(-80, 0), m: c.bins[i] * 2, r: Math.min(8, 2 + c.bins[i] * 0.4) });
        c.bins.fill(0);
      }
      S.data.bx = [];
    },
    draw(S) {
      const { ctx, fctx, w, h, t } = S, dt = Math.min(S.dt, 0.05);
      ctx.clearRect(0, 0, w, h); fctx.clearRect(0, 0, w, h);
      // Böen
      S.data.gNext -= dt;
      if (S.data.gNext < 0) { S.data.gust = 1; S.data.gNext = rnd(8, 15); }
      S.data.gust = Math.max(0, S.data.gust - dt * 0.25);
      const wind = 60 + 90 * noise(t * 0.2, 2) + S.data.gust * 420;
      if (S.data.gust > 0.1) { ctx.fillStyle = `rgba(235,242,250,${S.data.gust * 0.22})`; ctx.fillRect(0, 0, w, h); }
      // v2.0: sparsamer – Flocken nach Tiefe in 3 Gruppen, je Gruppe EIN Pfad / kleine als Rechtecke
      ctx.fillStyle = '#fff';
      const gusty = S.data.gust > 0.3, groups = [[], [], []];
      for (const f of S.data.fl) {
        f.y += (40 + 70 * f.z) * dt; f.x += (wind * f.z + Math.sin(t * 2 + f.p) * 20) * dt;
        if (f.y > h) { f.y = -5; f.x = rnd(-w * 0.3, w); } if (f.x > w + 10) { f.x = -10; f.y = rnd(0, h); }
        groups[f.z < 0.55 ? 0 : f.z < 0.8 ? 1 : 2].push(f);
      }
      groups.forEach((gp, gi) => {
        ctx.globalAlpha = [0.55, 0.75, 0.92][gi];
        if (gi === 0 || gusty) { for (const f of gp) { const s = 1 + f.z * 2.4; ctx.fillRect(f.x, f.y, gusty ? s + S.data.gust * 10 * f.z : s, gusty ? s * 0.7 : s); } }
        else { ctx.beginPath(); for (const f of gp) { const r2 = (1 + f.z * 2.4) / 2; ctx.moveTo(f.x + r2, f.y); ctx.arc(f.x, f.y, r2, 0, TAU); } ctx.fill(); }
      });
      ctx.globalAlpha = 1;
      // Frost wächst in den Ecken (vordere Ebene)
      S.data.frost = Math.min(1, S.data.frost + dt / 50);
      const R = S.data.frostImg.width * (0.3 + 0.7 * S.data.frost);
      fctx.globalAlpha = 0.9;
      [[0, 64, 1, 1], [w, 64, -1, 1], [0, h, 1, -1], [w, h, -1, -1]].forEach(([x, y, sx, sy]) => { fctx.save(); fctx.translate(x, y); fctx.scale(sx, sy); fctx.drawImage(S.data.frostImg, 0, 0, R, R); fctx.restore(); });
      fctx.globalAlpha = 1;
      // Schnee auf den Kacheln
      S.data.bt -= dt;
      if (S.stage) S.data.bx = [];
      else if (S.data.bt <= 0) { S.data.bx = S.boxes(30); S.data.bt = 0.3; }
      // v2.0: flüssiges Scrollen – zwischen den Messungen die Verschiebung jedes Bild nachführen (1 Messung statt 30)
      const ref = S.data.bx.find(b => !b.top);
      if (ref) { const rr0 = ref.el.getBoundingClientRect(), dx = rr0.left - ref.x, dy = rr0.top - ref.y; if (dx || dy) for (const b of S.data.bx) if (!b.top) { b.x += dx; b.y += dy; } }
      for (const b of S.data.bx) {
        if (b.top) continue;
        if (b.y + b.h < 0 || b.y > h + 20) continue;
        const c = this.cap(S, b), bins = c.bins, n = bins.length;
        for (let i = 0; i < n; i++) { if (bins[i] < 16) bins[i] += (0.15 + Math.random() * 0.5) * dt * (1 + S.data.gust); }
        for (let i = 1; i < n - 1; i++) bins[i] = bins[i] * 0.9 + (bins[i - 1] + bins[i + 1]) * 0.05;
        const ins = Math.min(b.r * 0.6, 10);
        fctx.fillStyle = '#ffffff'; fctx.beginPath(); fctx.moveTo(b.x + ins, b.y + 1);
        for (let i = 0; i < n; i++) { const x = b.x + i * 6 + 3, edge = Math.min(1, Math.min(i, n - 1 - i) / 3); fctx.lineTo(clamp(x, b.x + ins, b.x + b.w - ins), b.y - bins[i] * edge); }
        fctx.lineTo(b.x + b.w - ins, b.y + 1); fctx.closePath(); fctx.fill();
        fctx.strokeStyle = 'rgba(150,180,210,.5)'; fctx.lineWidth = 1; fctx.beginPath(); fctx.moveTo(b.x + ins, b.y + 1); fctx.lineTo(b.x + b.w - ins, b.y + 1); fctx.stroke();
      }
      // heruntergeschobener Schnee fällt auf den Haufen
      const heap = S.data.heap;
      fctx.fillStyle = '#fff';
      S.data.chunks = S.data.chunks.filter(c => {
        c.vy += 900 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vx *= 0.98;
        const i = clamp(Math.floor(c.x / 6), 0, heap.length - 1);
        if (c.y > h - heap[i]) { for (let k = -2; k <= 2; k++) if (heap[i + k] !== undefined) heap[i + k] = Math.min(90, heap[i + k] + c.m * (k ? 0.12 : 0.4)); return false; }
        fctx.beginPath(); fctx.arc(c.x, c.y, c.r, 0, TAU); fctx.fill(); return true;
      });
      for (let i = 1; i < heap.length - 1; i++) { const d = heap[i] - (heap[i - 1] + heap[i + 1]) / 2; if (d > 1.5) { heap[i] -= d * 0.3; heap[i - 1] += d * 0.15; heap[i + 1] += d * 0.15; } }
      // v24: Böen blasen den Schneehaufen weg – Pulverschnee wirbelt mit dem Wind davon
      const gust = S.data.gust;
      if (gust > 0.25) {
        for (let i = 0; i < heap.length; i++) {
          if (heap[i] < 0.6) continue;
          const take = Math.min(heap[i], heap[i] * 0.35 * gust * dt + 0.4 * gust * dt);
          heap[i] -= take;
          if (Math.random() < 0.25 * gust && S.data.drift.length < 500) S.data.drift.push({ x: i * 6, y: h - heap[i] - rnd(0, 4), vx: wind * rnd(0.8, 1.5), vy: -rnd(30, 120), a: 1, r: rnd(1, 2.6) });
        }
      }
      fctx.fillStyle = '#fff';
      S.data.drift = S.data.drift.filter(d => { d.vy += 60 * dt; d.vy *= 0.97; d.x += d.vx * dt; d.y += d.vy * dt; d.a -= dt * 0.5; if (d.a <= 0 || d.x > w + 20) return false; fctx.globalAlpha = d.a * 0.9; fctx.beginPath(); fctx.arc(d.x, d.y, d.r, 0, TAU); fctx.fill(); return true; });
      fctx.globalAlpha = 1;
      fctx.fillStyle = '#f4f9ff'; fctx.beginPath(); fctx.moveTo(0, h);
      for (let i = 0; i < heap.length; i++) fctx.lineTo(i * 6, h - heap[i]);
      fctx.lineTo(w, h); fctx.fill();
      fctx.strokeStyle = 'rgba(160,190,220,.6)'; fctx.beginPath(); for (let i = 0; i < heap.length; i++) { if (heap[i] < 0.5) { fctx.moveTo((i + 1) * 6, h); continue; } fctx.lineTo(i * 6, h - heap[i]); } fctx.stroke();
    },
    resize(S) { const old = S.data.heap; this.init(S); if (old) S.data.heap.set(old.subarray(0, Math.min(old.length, S.data.heap.length))); }
  });

  // =====================================================================
  // EISPALAST – Polarlicht über den Palästen, Eiszapfen tropfen
  // =====================================================================
  // v23: komplett neu – Kristallpalast in der blauen Stunde: facettierte Türme, leuchtende Fenster,
  // zugefrorener See mit Spiegelung, Schneefall, Glitzern. Klick = Eiskristall wächst (mit Glockenton),
  // Klick auf den Palast = Fenster gehen nacheinander an.
  const ICE_NOTES = [523.3, 587.3, 659.3, 784, 880, 1046.5, 1174.7, 1318.5];
  function palaceLayout(w, h) {
    const hz = h * 0.7, cx = w / 2, u = Math.min(w * 0.62, 980, hz * 0.78 / 1.11) / 100, W = u * 100;
    const T = [
      [-44, 7, 30, 0.6], [-34, 8, 42, 0.8], [-22, 9, 52, 0.7], [-9, 10, 66, 1], [0, 13, 80, 1.3], [9, 10, 66, 1], [22, 9, 52, 0.7], [34, 8, 42, 0.8], [44, 7, 30, 0.6]
    ].map(([dx, tw, th, sp], i) => ({ x: cx + dx * u, w: tw * u, h: th * u, sp, i }));
    const win = [];
    for (const t of T) { const rows = Math.max(2, Math.floor(t.h / (11 * u)));
      for (let r = 0; r < rows; r++) for (const c of (t.w > 9 * u ? [-0.22, 0.22] : [0])) win.push({ x: t.x + c * t.w, y: hz - t.h * 0.18 - r * (t.h * 0.7 / rows), w: Math.max(3, t.w * 0.16), h: Math.max(6, t.w * 0.34), on: 0, ph: (t.i * 7 + r * 3) % 11 }); }
    return { hz, W, cx, u, T, win, box: { x0: cx - W / 2, x1: cx + W / 2, y0: hz - 80 * u * 1.6, y1: hz } };
  }
  function drawPalace(g, P, h) {
    const { hz, u, T, cx, W } = P;
    // Mauer mit Zinnen
    const wallH = 14 * u;
    let gr = g.createLinearGradient(0, hz - wallH, 0, hz); gr.addColorStop(0, '#d8f2ff'); gr.addColorStop(1, '#7fb6e6');
    g.fillStyle = gr; g.fillRect(cx - W * 0.46, hz - wallH, W * 0.92, wallH);
    for (let x = cx - W * 0.46; x < cx + W * 0.46; x += 4 * u) g.fillRect(x, hz - wallH - 2.2 * u, 2.2 * u, 2.2 * u);
    // Türme von hinten (niedrig) nach vorn (hoch)
    const order = T.slice().sort((a, b) => a.h - b.h);
    for (const t of order) {
      const x0 = t.x - t.w / 2, x1 = t.x + t.w / 2, top = hz - t.h;
      // zwei Facetten: links hell, rechts schattig
      gr = g.createLinearGradient(0, top, 0, hz); gr.addColorStop(0, '#f2fbff'); gr.addColorStop(1, '#9fd0f2');
      g.fillStyle = gr; g.fillRect(x0, top, t.w / 2, t.h);
      gr = g.createLinearGradient(0, top, 0, hz); gr.addColorStop(0, '#bfe3fa'); gr.addColorStop(1, '#5d97cf');
      g.fillStyle = gr; g.fillRect(t.x, top, t.w / 2, t.h);
      // Spitze
      const sh = t.w * 1.5 * t.sp + 6 * u;
      g.fillStyle = '#e9f8ff'; g.beginPath(); g.moveTo(x0 - u, top); g.lineTo(t.x, top - sh); g.lineTo(t.x, top); g.fill();
      g.fillStyle = '#86bde8'; g.beginPath(); g.moveTo(x1 + u, top); g.lineTo(t.x, top - sh); g.lineTo(t.x, top); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0 - u, top); g.lineTo(t.x, top - sh); g.stroke();
      // Kranz aus Eiszacken
      g.fillStyle = '#e6f6ff';
      for (let k = 0; k <= 4; k++) { const xx = x0 - u + k * (t.w + 2 * u) / 4; g.beginPath(); g.moveTo(xx - 1.4 * u, top); g.lineTo(xx, top + 3 * u); g.lineTo(xx + 1.4 * u, top); g.fill(); }
      // Fahne an den höchsten
      if (t.sp >= 1) { g.strokeStyle = '#cfe7fa'; g.beginPath(); g.moveTo(t.x, top - sh); g.lineTo(t.x, top - sh - 7 * u); g.stroke(); g.fillStyle = '#7fd6ff'; g.beginPath(); g.moveTo(t.x, top - sh - 7 * u); g.lineTo(t.x + 5 * u, top - sh - 5.5 * u); g.lineTo(t.x, top - sh - 4 * u); g.fill(); }
      // Kanten-Glanz
      g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x0, top, 0.6 * u, t.h);
      g.fillStyle = 'rgba(30,70,130,.25)'; g.fillRect(x1 - 0.6 * u, top, 0.6 * u, t.h);
    }
    // großes Tor
    const gw = 10 * u, gh = 16 * u;
    g.fillStyle = '#2c5c96'; g.beginPath(); g.moveTo(cx - gw / 2, hz); g.lineTo(cx - gw / 2, hz - gh + gw / 2); g.arc(cx, hz - gh + gw / 2, gw / 2, Math.PI, 0); g.lineTo(cx + gw / 2, hz); g.fill();
    g.strokeStyle = '#e8f8ff'; g.lineWidth = 1.4 * u; g.stroke();
    // Treppe
    for (let k = 0; k < 3; k++) { g.fillStyle = k % 2 ? '#cfe9fb' : '#b4dbf7'; g.fillRect(cx - gw * (0.8 + k * 0.25), hz + k * 1.6 * u, gw * (1.6 + k * 0.5), 1.6 * u); }
  }

  // v24: Eiskönigin – Drag & Drop übers Eis, gleitet nach dem Loslassen weiter,
  // Kreisen mit dem Cursor = Pirouette, ruckartig nach oben ziehen = Sprung.
  function drawQueen(g, u, Q, t, alpha) {
    const spin = Math.abs(Q.spin), sp = Math.hypot(Q.vx, Q.vy);
    const flare = clamp(spin / 10 + sp / 700, 0, 1), air = Q.z > 2;
    const c = Math.cos(Q.ang), sx = (Math.abs(c) < 0.22 ? 0.22 * Math.sign(c || 1) : c) * Q.face, back = c < 0;
    const pose = air ? 'jump' : spin > 4 ? 'spin' : sp > 140 ? 'glide' : 'stand';
    g.save(); g.globalAlpha = alpha; g.scale(sx, 1); g.lineCap = 'round'; g.lineJoin = 'round';
    // Umhang (hinten), weht mit Geschwindigkeit
    const cl = 30 + flare * 26, wv = Math.sin(t * 6) * 3 * (0.3 + flare);
    let gr = g.createLinearGradient(0, -70 * u, -cl * u, -20 * u); gr.addColorStop(0, 'rgba(120,150,240,.85)'); gr.addColorStop(1, 'rgba(160,200,255,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(-3 * u, -70 * u); g.quadraticCurveTo(-cl * 0.6 * u, (-50 + wv) * u, -cl * u, (-22 - flare * 18 + wv) * u); g.lineTo(-cl * 0.4 * u, (-18 - flare * 10) * u); g.quadraticCurveTo(-8 * u, -40 * u, 4 * u, -68 * u); g.fill();
    // Beine (weiße Strumpfhose) + Kufen
    g.strokeStyle = '#f6f3ff'; g.lineWidth = 3.4 * u;
    const leg = (hx, fx, fy, kx, ky) => { g.beginPath(); g.moveTo(hx * u, -40 * u); g.quadraticCurveTo(kx * u, ky * u, fx * u, fy * u); g.stroke();
      g.fillStyle = '#e8f6ff'; g.fillRect((fx - 2.6) * u, (fy - 3) * u, 6 * u, 3.4 * u); g.strokeStyle = '#cfe4f2'; g.lineWidth = 1.2 * u; g.beginPath(); g.moveTo((fx - 5) * u, (fy + 0.8) * u); g.lineTo((fx + 7) * u, (fy + 0.8) * u); g.stroke(); g.strokeStyle = '#f6f3ff'; g.lineWidth = 3.4 * u; };
    if (pose === 'jump') { leg(-1, -4, -16, 6, -26); leg(1, 3, -14, 9, -24); }
    else if (pose === 'glide') { leg(1, 0, -1, 1, -20); leg(-1, -30, -42, -16, -38); }
    else if (pose === 'spin') { leg(1, 0, -1, 0, -20); leg(-1, 1, -18, 10, -26); }
    else { leg(-2, -3, -1, -3, -20); leg(2, 4, -1, 4, -20); }
    // Rock: Glocke, schwingt bei Drehung auf
    const hw = 13 + flare * 13, hem = -34 + flare * 6;
    gr = g.createLinearGradient(0, -54 * u, 0, hem * u); gr.addColorStop(0, back ? '#2c6fb8' : '#3a8ee0'); gr.addColorStop(1, back ? '#7fbbe8' : '#a8dcff');
    g.fillStyle = gr; g.beginPath(); g.moveTo(-5 * u, -54 * u); g.quadraticCurveTo(-hw * 0.8 * u, -44 * u, -hw * u, (hem - flare * 4) * u);
    for (let k = 0; k <= 6; k++) { const x = -hw + k * hw / 3; g.quadraticCurveTo((x + hw / 6) * u, (hem + 3) * u, (x + hw / 3) * u, (hem - (k % 2 ? 0 : flare * 3)) * u); }
    g.quadraticCurveTo(hw * 0.8 * u, -44 * u, 5 * u, -54 * u); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.2 * u; g.beginPath(); g.moveTo(-hw * u, hem * u); g.lineTo(hw * u, hem * u); g.stroke();
    // Oberteil
    gr = g.createLinearGradient(0, -72 * u, 0, -52 * u); gr.addColorStop(0, '#6fc4f5'); gr.addColorStop(1, '#2a6fc0');
    g.fillStyle = gr; g.beginPath(); g.moveTo(-6 * u, -71 * u); g.lineTo(6 * u, -71 * u); g.lineTo(4.5 * u, -53 * u); g.lineTo(-4.5 * u, -53 * u); g.fill();
    g.fillStyle = 'rgba(255,255,255,.75)'; for (let k = 0; k < 4; k++) g.fillRect(-0.7 * u, (-68 + k * 4) * u, 1.4 * u, 1.4 * u);
    // Arme
    g.strokeStyle = '#ffe3d6'; g.lineWidth = 2.6 * u;
    const arm = (sx2, ex, ey, hx, hy) => { g.beginPath(); g.moveTo(sx2 * u, -69 * u); g.quadraticCurveTo(ex * u, ey * u, hx * u, hy * u); g.stroke(); };
    if (pose === 'spin') { arm(-5, -9, -84, -1, -98); arm(5, 9, -84, 1, -98); }
    else if (pose === 'jump') { arm(-5, -8, -62, 3, -63); arm(5, 9, -62, -2, -61); }
    else if (pose === 'glide') { arm(-5, -16, -72, -27, -77); arm(5, 15, -70, 26, -66); }
    else if (Q.brush) { arm(-5, -12, -58, -6 + Q.brush * 6, -46); arm(5, 10, -60, 8 - Q.brush * 6, -44); }
    else { arm(-5, -12, -62, -17, -54); arm(5, 12, -64, 19, -74); }
    // Kopf, Haar (Zopf), Krone
    g.fillStyle = '#f2f4ff'; g.beginPath(); g.ellipse(-1.5 * u, -79 * u, 7.6 * u, 8.2 * u, 0, 0, TAU); g.fill();
    g.strokeStyle = '#f2f4ff'; g.lineWidth = 3.2 * u; g.beginPath(); g.moveTo(-5 * u, -76 * u); g.quadraticCurveTo((-12 - flare * 10) * u, (-66 + flare * 6) * u, (-9 - flare * 18) * u, (-56 + flare * 4) * u); g.stroke();
    g.fillStyle = '#ffe3d6'; g.beginPath(); g.ellipse(1 * u, -78 * u, 5.6 * u, 6.6 * u, 0, 0, TAU); g.fill();
    if (!back) { g.fillStyle = '#2b4f86'; g.fillRect(2.6 * u, -79.5 * u, 1.3 * u, 1.6 * u); g.fillStyle = 'rgba(255,140,150,.5)'; g.beginPath(); g.arc(3.8 * u, -75.5 * u, 1.6 * u, 0, TAU); g.fill(); }
    else { g.fillStyle = '#f2f4ff'; g.beginPath(); g.ellipse(1 * u, -78 * u, 5.8 * u, 6.8 * u, 0, 0, TAU); g.fill(); }
    g.fillStyle = '#c8f2ff'; g.shadowColor = '#9fe8ff'; g.shadowBlur = 6 * u;
    g.beginPath(); g.moveTo(-5 * u, -85 * u); [[-4, -91], [-2, -87], [0, -94], [2, -87], [4, -91], [5, -85]].forEach(([x, y]) => g.lineTo(x * u, y * u)); g.fill();
    g.shadowBlur = 0; g.restore();
  }
  BG.register('icepalace', {
    replace: true, noFX: true, front: true, fps: 30,
    init(S) {
      const D = S.data; D.P = palaceLayout(S.w, S.h);
      D.drops = []; const n = Math.ceil(S.w / 26); D.ic = Array.from({ length: n }, (_, i) => ({ x: i * 26 + rnd(0, 12), l: rnd(8, 30), t: rnd(0, 4) }));
      D.snow = Array.from({ length: Math.round(160 * S.q) }, () => ({ x: rnd(0, S.w), y: rnd(0, S.h), z: rnd(0.3, 1), ph: rnd(0, 6) }));
      D.st = Array.from({ length: Math.round(110 * S.q) }, () => ({ x: rnd(0, S.w), y: rnd(0, S.h * 0.45), p: rnd(0, 6) }));
      D.frost = []; D.glint = []; D.lit = 0;
      const old = D.Q && D.Q.x < S.w ? D.Q : null;
      D.Q = old || { x: S.w * 0.38, y: D.P.hz + (S.h - D.P.hz) * 0.55, vx: 0, vy: 0, z: 0, vz: 0, spin: 0, ang: 0, face: 1, drag: false, circ: 0, idle: 6 };
      if (old) old.y = clamp(old.y, D.P.hz + 20, S.h - 40);
      D.trail = []; D.spark = [];
    },
    qScale(S, y) { const P = S.data.P; return clamp(0.55 + 0.6 * (y - P.hz) / (S.h - P.hz), 0.5, 1.15) * 1.5 * Math.min(1.25, Math.max(0.75, S.h / 900)); },
    qHit(S, x, y) { const Q = S.data.Q, s = this.qScale(S, Q.y), u = s * 1.0; return Math.abs(x - Q.x) < 26 * u && y < Q.y - Q.z + 8 && y > Q.y - Q.z - 100 * u; },
    pointer(S, type, p) {
      const D = S.data, Q = D.Q, now = performance.now();
      if (type === 'move') {
        const de = Math.max(1, now - (Q.lt || now - 16)) / 1000; Q.lt = now;
        const mvx = S.mouse.vx, mvy = S.mouse.vy, m = Math.hypot(mvx, mvy);
        // Kreisbewegung des Cursors messen (aufsummierte Richtungsänderung)
        if (m > 2.5 && (Q.drag || Math.hypot(p.x - Q.x, p.y - Q.y) < 260)) {
          const a = Math.atan2(mvy, mvx);
          if (Q.la !== undefined) { let da = a - Q.la; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU; if (Math.abs(da) < 1.2) Q.circ += da; }
          Q.la = a;
          if (Math.abs(Q.circ) > TAU * 0.9) { Q.spin = clamp(Q.spin + Math.sign(Q.circ) * 9, -22, 22); Q.circ = 0; Q.idle = 8; const s = snd(); if (s && s.tone) s.tone({ freq: ICE_NOTES[5], dur: 0.6, type: 'sine', vol: 0.05 }); }
        }
        Q.circ *= Math.exp(-1.4 * de);
        if (Q.drag) {
          Q.mvy = (Q.mvy || 0) * 0.5 + (mvy / de) * 0.5;
          if (Q.mvy < -1300 && Q.z <= 0.5) { // Ruck nach oben = Sprung
            Q.vz = 470; Q.spin = clamp(Q.spin + 14 * (Q.face || 1), -24, 24); Q.drag = false; Q.vx += S.mouse.vx * 2; Q.mvy = 0;
            const s = snd(); if (s && s.tone) s.tone({ freq: ICE_NOTES[7], dur: 0.5, type: 'triangle', vol: 0.05 });
          }
        }
        return;
      }
      if (type === 'up') { if (Q.drag) { Q.drag = false; Q.idle = 8; } return; }
      if (type !== 'down' || !p.bg) return;
      if (this.qHit(S, p.x, p.y)) { Q.drag = true; Q.mvy = 0; Q.idle = 8; return true; }
      const B = D.P.box, s = snd();
      if (p.x > B.x0 && p.x < B.x1 && p.y > B.y0 && p.y < B.y1) {
        D.lit = 1; D.P.win.forEach(wn => { wn.on = 0; wn.delay = Math.abs(wn.x - p.x) / 400 + rnd(0, 0.15); });
        if (s && s.tone) [0, 2, 4, 7].forEach((n, i) => s.tone({ freq: ICE_NOTES[n], dur: 0.9, type: 'sine', vol: 0.06, at: s.now ? s.now() + i * 0.09 : undefined }));
        return true;
      }
      D.frost.push({ x: p.x, y: p.y, k: 0, a: rnd(0, TAU), r: rnd(28, 46), life: 4 });
      if (s && s.tone) s.tone({ freq: pick(ICE_NOTES), dur: 1.2, type: 'sine', vol: 0.07 });
      return true;
    },
    cursor(S, x, y) { if (S.data.Q.drag) return 'grabbing'; if (this.qHit(S, x, y)) return 'grab'; const B = S.data.P.box; return x > B.x0 && x < B.x1 && y > B.y0 && y < B.y1 ? 'pointer' : 'crosshair'; },
    draw(S) {
      const { ctx, fctx, w, h, t, dt } = S, D = S.data, P = D.P, hz = P.hz;
      fctx.clearRect(0, 0, w, h);
      // Himmel der blauen Stunde
      fillSky(S, ['#2d4f9e', '#5a7fd0', '#98aee8', '#d4c2ee', '#fbdbe6']);
      for (const s of D.st) { ctx.fillStyle = `rgba(255,255,255,${0.35 + 0.35 * Math.sin(t * 1.5 + s.p)})`; ctx.fillRect(s.x, s.y, 1.5, 1.5); }
      ctx.drawImage(glow('rgba(255,250,230,.6)', 128), w * 0.82 - 70, h * 0.14 - 70, 140, 140);
      ctx.fillStyle = '#fffbea'; ctx.beginPath(); ctx.arc(w * 0.82, h * 0.14, 20, 0, TAU); ctx.fill();
      // sanftes Polarlicht
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) { const x = w * (0.15 + i * 0.24) + Math.sin(t * 0.15 + i) * 60, y = h * 0.16 + Math.sin(t * 0.25 + i * 2) * 14; ctx.globalAlpha = 0.14 + 0.08 * Math.sin(t * 0.6 + i); ctx.drawImage(glow(i % 2 ? 'rgba(90,255,190,.8)' : 'rgba(140,160,255,.8)', 128), x - 300, y - 60, 600, 140); }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      const scene = S.cache('scene', w, h, g => {
        // ferne Eisberge
        const r = seeded(21);
        for (const [col, amp, base] of [['#8fa9dc', 150, 30], ['#b7cdef', 90, 8]]) {
          g.fillStyle = col; g.beginPath(); g.moveTo(0, hz); let x = -30;
          while (x < w + 30) { const pw = 90 + r() * 160; g.lineTo(x + pw * 0.5, hz - base - r() * amp); g.lineTo(x + pw, hz - base * 0.5 - r() * 20); x += pw; }
          g.lineTo(w, hz); g.fill();
        }
        drawPalace(g, P, h);
        // zugefrorener See + Spiegelung
        const lg = g.createLinearGradient(0, hz, 0, h); lg.addColorStop(0, '#9cc4ec'); lg.addColorStop(1, '#3d6aa8'); g.fillStyle = lg; g.fillRect(0, hz, w, h - hz);
        g.save(); g.globalAlpha = 0.32; g.translate(0, hz * 2); g.scale(1, -1); g.beginPath(); g.rect(0, hz - (h - hz), w, h - hz); g.clip(); drawPalace(g, P, h); g.restore();
        g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1;
        for (let i = 0; i < 14; i++) { let x = r() * w, y = hz + 10 + r() * (h - hz - 10); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 70; y += (r() - 0.3) * 14; g.lineTo(x, y); } g.stroke(); }
        // Eiskristall-Felder links und rechts
        const big = Math.min(110, h * 0.13);
        iceShards(g, w * 0.03, h - 22, 7, 1, 31, big); iceShards(g, w * 0.86, h - 22, 7, 1, 37, big); iceShards(g, w * 0.2, hz + 4, 5, 1, 41, big * 0.45); iceShards(g, w * 0.74, hz + 4, 5, 1, 43, big * 0.45);
        // Schneeufer vorn
        g.fillStyle = '#eef7ff'; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 20) g.lineTo(x, h - 26 - Math.sin(x * 0.013) * 12 - Math.sin(x * 0.041) * 5); g.lineTo(w, h); g.fill();
      });
      ctx.drawImage(scene, 0, 0, w, h);
      // Fenster: warmes, pulsierendes Licht (nach Klick als Welle hell)
      if (D.lit > 0) D.lit = Math.max(0, D.lit - dt * 0.12);
      for (const wn of P.win) {
        if (wn.delay !== undefined) { wn.delay -= dt; if (wn.delay <= 0) { wn.on = 1; delete wn.delay; } }
        wn.on = Math.max(0, wn.on - dt * 0.15);
        const a = clamp(0.35 + 0.25 * Math.sin(t * 0.8 + wn.ph) + wn.on, 0, 1);
        ctx.globalAlpha = a; ctx.fillStyle = wn.on > 0.1 ? '#fff2b0' : '#9fe8ff';
        ctx.beginPath(); ctx.moveTo(wn.x - wn.w / 2, wn.y); ctx.lineTo(wn.x - wn.w / 2, wn.y - wn.h + wn.w / 2); ctx.arc(wn.x, wn.y - wn.h + wn.w / 2, wn.w / 2, Math.PI, 0); ctx.lineTo(wn.x + wn.w / 2, wn.y); ctx.fill();
        if (wn.on > 0.1) { ctx.globalAlpha = wn.on * 0.6; ctx.drawImage(glow('rgba(255,230,150,.9)', 64), wn.x - wn.w * 3, wn.y - wn.h - wn.w * 2, wn.w * 6, wn.h + wn.w * 4); }
      }
      ctx.globalAlpha = 1;
      // Glitzern auf dem Eis
      if (Math.random() < 0.25) { const tw = pick(P.T); D.glint.push({ x: tw.x + rnd(-tw.w / 2, tw.w / 2), y: hz - rnd(0, tw.h), k: 0 }); }
      if (Math.random() < 0.2) D.glint.push({ x: rnd(0, w), y: rnd(hz + 6, h - 30), k: 0 });
      ctx.strokeStyle = '#fff';
      D.glint = D.glint.filter(gl => { gl.k += dt * 1.6; if (gl.k >= 1) return false; const s2 = Math.sin(gl.k * Math.PI) * 6; ctx.globalAlpha = Math.sin(gl.k * Math.PI); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(gl.x - s2, gl.y); ctx.lineTo(gl.x + s2, gl.y); ctx.moveTo(gl.x, gl.y - s2); ctx.lineTo(gl.x, gl.y + s2); ctx.stroke(); return true; });
      ctx.globalAlpha = 1;
      this.queen(S);
      // Eiskristalle (Klick)
      D.frost = D.frost.filter(f => {
        f.k = Math.min(1, f.k + dt * 1.4); f.life -= dt; if (f.life <= 0) return false;
        ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.a + t * 0.05); ctx.globalAlpha = Math.min(1, f.life / 1.5);
        ctx.strokeStyle = '#f4fbff'; ctx.lineCap = 'round'; ctx.shadowColor = '#8fe0ff'; ctx.shadowBlur = 8;
        const R = f.r * f.k;
        for (let k = 0; k < 6; k++) { ctx.rotate(Math.PI / 3); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -R); ctx.stroke(); ctx.lineWidth = 1.2;
          for (const q of [0.35, 0.6, 0.82]) { const L = R * (1 - q) * 0.55; ctx.beginPath(); ctx.moveTo(0, -R * q); ctx.lineTo(-L, -R * q - L); ctx.moveTo(0, -R * q); ctx.lineTo(L, -R * q - L); ctx.stroke(); } }
        ctx.restore(); return true;
      });
      // Schneefall (vorn größer und schneller)
      ctx.fillStyle = '#fff';
      for (const f of D.snow) {
        f.y += (18 + 40 * f.z) * dt; f.x += Math.sin(t * 0.7 + f.ph) * 10 * f.z * dt;
        if (f.y > h) { f.y = -5; f.x = rnd(0, w); }
        ctx.globalAlpha = 0.4 + 0.5 * f.z; ctx.beginPath(); ctx.arc(f.x, f.y, 0.8 + 2 * f.z, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
      // Eiszapfen an der Unterkante des Menübands (vordere Ebene)
      const tb = document.querySelector('.topbar'), top = tb ? tb.getBoundingClientRect().bottom : 0;
      if (top <= 0) return;
      for (const ic of D.ic) {
        const g = fctx.createLinearGradient(ic.x, top, ic.x, top + ic.l); g.addColorStop(0, 'rgba(230,248,255,.95)'); g.addColorStop(1, 'rgba(160,215,255,.5)');
        fctx.fillStyle = g; fctx.beginPath(); fctx.moveTo(ic.x - 5, top - 1); fctx.lineTo(ic.x, top + ic.l); fctx.lineTo(ic.x + 5, top - 1); fctx.fill();
        ic.t -= dt;
        if (ic.t < 0) { D.drops.push({ x: ic.x, y: top + ic.l, vy: 0 }); ic.t = rnd(3, 9); }
      }
      fctx.fillStyle = 'rgba(180,225,255,.85)';
      D.drops = D.drops.filter(d => { d.vy += 600 * dt; d.y += d.vy * dt; fctx.beginPath(); fctx.ellipse(d.x, d.y, 1.6, 3, 0, 0, TAU); fctx.fill(); return d.y < h; });
    },
    queen(S) {
      const { ctx, w, h, t } = S, D = S.data, Q = D.Q, P = D.P, dt = Math.min(S.dt, 0.05);
      const y0 = P.hz + (h - P.hz) * 0.08, y1 = h - 34, x0 = 30, x1 = w - 30;
      if (Q.drag) { // Feder zum Cursor – sie klebt nicht, sondern wird gezogen
        const tx = clamp(S.mouse.x, x0, x1), ty = clamp(S.mouse.y + 40 * this.qScale(S, Q.y), y0, y1);
        Q.vx += ((tx - Q.x) * 14 - Q.vx * 3.2) * dt; Q.vy += ((ty - Q.y) * 14 - Q.vy * 3.2) * dt;
      } else {
        const f = Math.exp(-(Q.z > 0 ? 0.05 : 0.32) * dt); Q.vx *= f; Q.vy *= f;
        Q.idle -= dt;
        if (Q.idle < 0 && Math.hypot(Q.vx, Q.vy) < 40) { // von selbst: kleine Kür
          Q.idle = rnd(9, 16); const a = rnd(0, TAU), v = rnd(140, 240); Q.vx = Math.cos(a) * v; Q.vy = Math.sin(a) * v * 0.4;
          if (Math.random() < 0.45) Q.spin = (Math.random() < 0.5 ? -1 : 1) * rnd(10, 16);
          // Easter-Egg: ganz selten rutscht sie aus, ärgert sich kurz, klopft sich den Schnee ab und macht weiter
          else if (Math.random() < 0.05 && !Q.fall) Q.fall = { k: 0, dir: Q.face || 1 };
        }
      }
      Q.x += Q.vx * dt; Q.y += Q.vy * dt;
      if (Q.x < x0) { Q.x = x0; Q.vx = Math.abs(Q.vx) * 0.6; } if (Q.x > x1) { Q.x = x1; Q.vx = -Math.abs(Q.vx) * 0.6; }
      if (Q.y < y0) { Q.y = y0; Q.vy = Math.abs(Q.vy) * 0.6; } if (Q.y > y1) { Q.y = y1; Q.vy = -Math.abs(Q.vy) * 0.6; }
      if (Q.z > 0 || Q.vz > 0) { Q.vz -= 1150 * dt; Q.z += Q.vz * dt; if (Q.z <= 0) { Q.z = 0; Q.vz = 0; for (let i = 0; i < 16; i++) D.spark.push({ x: Q.x + rnd(-10, 10), y: Q.y, vx: rnd(-90, 90), vy: rnd(-120, -20), k: 1 }); const s = snd(); if (s && s.tone) s.tone({ freq: ICE_NOTES[2], dur: 0.25, type: 'triangle', vol: 0.04 }); } }
      // v2.0: nach der Drehung immer zur VORDERSEITE zurück (Vielfaches von 2π) – nie mit dem Rücken stehen bleiben
      Q.spin *= Math.exp(-(Q.z > 0 ? 0.15 : 0.55) * dt); if (Math.abs(Q.spin) < 0.4) Q.spin = 0;
      Q.ang += Q.spin * dt;
      if (!Q.spin) { const tg = Math.round(Q.ang / TAU) * TAU; Q.ang += (tg - Q.ang) * (1 - Math.exp(-5 * dt)); if (Math.abs(tg - Q.ang) < 0.01) Q.ang = 0; }
      if (Math.abs(Q.vx) > 25 && !Q.spin) Q.face = Q.vx > 0 ? 1 : -1;
      const s = this.qScale(S, Q.y), sp = Math.hypot(Q.vx, Q.vy);
      // Kufenspuren
      if (Q.z === 0 && (sp > 30 || Math.abs(Q.spin) > 3)) { const L = D.trail[D.trail.length - 1]; if (!L || Math.hypot(L.x - Q.x, L.y - Q.y) > 5) D.trail.push({ x: Q.x + (Q.spin ? Math.sin(Q.ang) * 4 * s : 0), y: Q.y, a: 1, n: !L || L.a < 0.99 || Math.hypot(L.x - Q.x, L.y - Q.y) > 40 }); }
      if (D.trail.length > 600) D.trail.splice(0, D.trail.length - 600);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2;
      for (let i = 1; i < D.trail.length; i++) { const a = D.trail[i - 1], b = D.trail[i]; b.a -= dt * 0.08; if (b.n || b.a <= 0) continue; ctx.globalAlpha = 0.55 * b.a; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      D.trail = D.trail.filter(p => p.a > 0);
      // Schatten, Spiegelung, Figur
      ctx.globalAlpha = clamp(0.35 - Q.z / 400, 0.08, 0.35); ctx.fillStyle = '#1f3f72'; ctx.beginPath(); ctx.ellipse(Q.x, Q.y + 1, 16 * s * (1 - Q.z / 500), 4 * s, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      ctx.save(); ctx.translate(Q.x, Q.y + Q.z + 2); ctx.scale(s, -s * 0.8); drawQueen(ctx, 1, Q, t, 0.22); ctx.restore();
      if (Math.abs(Q.spin) > 5 || Q.z > 0) { ctx.globalAlpha = 0.5; ctx.drawImage(glow('rgba(170,235,255,.8)', 64), Q.x - 55 * s, Q.y - Q.z - 105 * s, 110 * s, 120 * s); ctx.globalAlpha = 1;
        if (Math.random() < 0.7) D.spark.push({ x: Q.x + rnd(-30, 30) * s, y: Q.y - Q.z - rnd(10, 95) * s, vx: rnd(-30, 30), vy: rnd(-40, 10), k: 1 }); }
      let rot = 0, fl = Q.fall;
      if (fl) {
        fl.k += dt; Q.spin = 0; Q.vx *= Math.exp(-3 * dt); Q.vy *= Math.exp(-3 * dt); Q.drag = false;
        const k = fl.k, e = x => x * x * (3 - 2 * x);
        rot = k < 0.35 ? e(k / 0.35) : k < 2.6 ? 1 : k < 3.3 ? 1 - e((k - 2.6) / 0.7) : 0;
        rot *= -fl.dir * 1.35;
        if (k > 0.3 && !fl.bump) { fl.bump = 1; for (let i = 0; i < 22; i++) D.spark.push({ x: Q.x + rnd(-30, 30) * s, y: Q.y - rnd(0, 10), vx: rnd(-120, 120), vy: rnd(-160, -20), k: 1 }); const sn = snd(); if (sn && sn.noise) sn.noise({ dur: 0.2, vol: 0.07, bus: 'sfx', lowpass: 900 }); }
        if (k > 3.4 && k < 4.6 && Math.random() < 0.6) D.spark.push({ x: Q.x + rnd(-12, 12) * s, y: Q.y - rnd(30, 60) * s, vx: rnd(-60, 60), vy: rnd(0, 40), k: 0.8 });
        if (k > 0.7 && k < 2.5) {
          const txt = k < 1.6 ? 'Autsch! 😣' : 'Hmpf … 😤';
          ctx.font = '600 14px system-ui'; const tw = ctx.measureText(txt).width + 18, bx = Q.x - tw / 2, by = Q.y - 70 * s;
          ctx.fillStyle = 'rgba(255,255,255,.95)'; BG.U.rr(ctx, bx, by - 14, tw, 26, 12); ctx.fill(); ctx.fillStyle = '#2b4f86'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, Q.x, by - 1);
        }
        if (k > 4.8) { Q.fall = null; Q.idle = rnd(3, 6); }
      }
      ctx.save(); ctx.translate(Q.x, Q.y - Q.z); ctx.rotate(rot); ctx.scale(s, s); ctx.shadowColor = 'rgba(15,35,90,.55)'; ctx.shadowBlur = 5 * s;
      if (fl && fl.k > 3.4 && fl.k < 4.6) { Q.brush = Math.sin(fl.k * 18); } else Q.brush = 0;
      drawQueen(ctx, 1, Q, t, 1); ctx.restore();
      ctx.fillStyle = '#fff';
      D.spark = D.spark.filter(p => { p.k -= dt * 1.3; if (p.k <= 0) return false; p.vy += 160 * dt; p.x += p.vx * dt; p.y += p.vy * dt; ctx.globalAlpha = p.k; ctx.fillRect(p.x - 1, p.y - 1, 2.2, 2.2); return true; });
      ctx.globalAlpha = 1;
    },
    resize(S) { this.init(S); }
  });

  // (v23: das Labor ist jetzt eine Sandbox – siehe js/bg/lab-sandbox.js)
  function mixCol(a, b, k) {
    const toRgb = c => c.startsWith('#') ? BG.U.hexToRgb(c) : c.match(/\d+/g).slice(0, 3).map(Number);
    const A = toRgb(a), B = toRgb(b), q = clamp(k, 0, 1);
    return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * q)).join(',')})`;
  }

  // =====================================================================
  // GEISTERSCHLOSS – Porträts, deren Augen der Maus folgen, Fledermäuse,
  // Blitze zeigen kurz Silhouetten von Schloss und Geist
  // =====================================================================
  const FACES = [
    { bg: '#3a2a4a', skin: '#d8e0f0', hat: 'crown', name: 'Gräfin' },
    { bg: '#2a3a3a', skin: '#c8d8c0', hat: 'helmet', name: 'Ritter' },
    { bg: '#4a2a2a', skin: '#2a2a2a', hat: 'cat', name: 'Kater' }
  ];
  function portrait(g, x, y, W, H, f) {
    g.fillStyle = '#6a4a1a'; rr(g, x - 8, y - 8, W + 16, H + 16, 6); g.fill();
    g.strokeStyle = '#c99a3a'; g.lineWidth = 3; rr(g, x - 4, y - 4, W + 8, H + 8, 4); g.stroke();
    g.fillStyle = f.bg; g.fillRect(x, y, W, H);
    const cx = x + W / 2, cy = y + H * 0.48;
    g.fillStyle = f.hat === 'cat' ? '#1a1a1a' : '#2a2030'; g.beginPath(); g.ellipse(cx, y + H, W * 0.45, H * 0.3, 0, Math.PI, TAU); g.fill();
    g.fillStyle = f.skin; g.beginPath(); g.ellipse(cx, cy, W * 0.28, H * 0.26, 0, 0, TAU); g.fill();
    if (f.hat === 'crown') { g.fillStyle = '#e8c04a'; g.beginPath(); g.moveTo(cx - W * 0.2, cy - H * 0.2); for (let k = 0; k <= 4; k++) { g.lineTo(cx - W * 0.2 + k * W * 0.1, cy - H * (k % 2 ? 0.3 : 0.38)); } g.lineTo(cx + W * 0.2, cy - H * 0.2); g.fill(); }
    if (f.hat === 'helmet') { g.fillStyle = '#8a9aa8'; g.beginPath(); g.ellipse(cx, cy - H * 0.06, W * 0.31, H * 0.3, 0, Math.PI, TAU); g.fill(); g.fillRect(cx - 3, cy - H * 0.32, 6, H * 0.18); }
    if (f.hat === 'cat') { g.fillStyle = '#2a2a2a'; g.beginPath(); g.moveTo(cx - W * 0.25, cy - H * 0.1); g.lineTo(cx - W * 0.2, cy - H * 0.38); g.lineTo(cx - W * 0.05, cy - H * 0.2); g.fill(); g.beginPath(); g.moveTo(cx + W * 0.25, cy - H * 0.1); g.lineTo(cx + W * 0.2, cy - H * 0.38); g.lineTo(cx + W * 0.05, cy - H * 0.2); g.fill(); }
    g.fillStyle = '#fff'; [-1, 1].forEach(s => { g.beginPath(); g.ellipse(cx + s * W * 0.1, cy - H * 0.03, W * 0.07, H * 0.055, 0, 0, TAU); g.fill(); });
    g.strokeStyle = f.hat === 'cat' ? '#888' : '#5a4a5a'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy + H * 0.1, W * 0.08, 0.2, Math.PI - 0.2); g.stroke();
    return { ex: [cx - W * 0.1, cx + W * 0.1], ey: cy - H * 0.03, r: W * 0.035, cat: f.hat === 'cat' };
  }
  BG.register('ghost', {
    replace: true, noFX: false, fps: 30,
    init(S) {
      const m = S.margins(), W = clamp(Math.max(m.l, m.r) * 0.6, 60, 120), H = W * 1.3;
      const spots = [];
      if (m.l > W + 30) spots.push([m.l / 2 - W / 2, S.h * 0.25], [m.l / 2 - W / 2, S.h * 0.6]);
      if (m.r > W + 30) spots.push([S.w - m.r / 2 - W / 2, S.h * 0.32]);
      if (!spots.length) spots.push([20, S.h * 0.3], [S.w - W - 20, S.h * 0.5]);
      S.data.ps = spots.map((p, i) => ({ x: p[0], y: p[1], W, H, f: FACES[i % 3] }));
      S.data.bats = []; S.data.bNext = 3; S.data.flash = 0; S.data.lNext = rnd(6, 12);
      S.data.fog = Array.from({ length: 8 }, (_, i) => ({ x: rnd(0, S.w), y: S.h - rnd(10, 90), s: rnd(120, 260), v: rnd(6, 16) }));
    },
    draw(S) {
      const { ctx, w, h, t, dt } = S;
      fillSky(S, ['#0b0716', '#1a1030', '#160f24']);
      ctx.drawImage(glow('rgba(240,235,200,.4)', 128), w * 0.5 - 90, h * 0.14 - 90, 180, 180);
      ctx.fillStyle = '#efe9c8'; ctx.beginPath(); ctx.arc(w * 0.5, h * 0.14, 30, 0, TAU); ctx.fill();
      // Blitz zeigt Silhouetten
      S.data.lNext -= dt;
      if (S.data.lNext < 0) { S.data.flash = 1; S.data.lNext = rnd(12, 24); const s = snd(); if (s && s.thunder) setTimeout(() => s.thunder(), 500); }
      const fl = S.data.flash; S.data.flash = Math.max(0, fl - dt * 2.2);
      const flick = fl > 0 ? (fl > 0.6 ? 1 : fl > 0.4 ? 0.2 : fl) : 0;
      if (flick > 0) {
        ctx.fillStyle = `rgba(210,200,255,${flick * 0.55})`; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = `rgba(10,5,20,${flick})`;
        const bx = w * 0.62, by = h * 0.86;
        ctx.fillRect(bx - 120, by - 120, 240, 200); ctx.fillRect(bx - 150, by - 200, 50, 280); ctx.fillRect(bx + 100, by - 230, 56, 310); ctx.fillRect(bx - 20, by - 260, 40, 160);
        [[bx - 125, by - 200, 30], [bx + 128, by - 230, 34], [bx, by - 260, 26]].forEach(([x, y, r2]) => { ctx.beginPath(); ctx.moveTo(x - r2, y); ctx.lineTo(x, y - r2 * 2); ctx.lineTo(x + r2, y); ctx.fill(); });
        ctx.beginPath(); ctx.moveTo(w * 0.25, h * 0.6); ctx.bezierCurveTo(w * 0.25 - 40, h * 0.6 - 90, w * 0.25 + 40, h * 0.6 - 90, w * 0.25 + 40, h * 0.6); for (let k = 0; k < 4; k++) ctx.lineTo(w * 0.25 + 40 - k * 20 - 10, h * 0.6 + (k % 2 ? 0 : 14)); ctx.fill();
      }
      // Nebel
      for (const f of S.data.fog) { f.x += f.v * dt; if (f.x > w + f.s) f.x = -f.s; ctx.globalAlpha = 0.25; ctx.drawImage(glow('rgba(200,190,230,.5)', 128), f.x - f.s, f.y - f.s * 0.3, f.s * 2, f.s * 0.6); }
      ctx.globalAlpha = 1;
      // Porträts mit Augen, die der Maus folgen
      const imgs = S.cache('portraits', w, h, g => { S.data.eyes = S.data.ps.map(p => portrait(g, p.x, p.y, p.W, p.H, p.f)); });
      ctx.drawImage(imgs, 0, 0, w, h);
      const m = S.mouse;
      (S.data.eyes || []).forEach(e => {
        for (const ex of e.ex) {
          const dx = (m.inside ? m.x : w / 2) - ex, dy = (m.inside ? m.y : h / 2) - e.ey, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 200);
          ctx.fillStyle = e.cat ? '#e8d020' : '#1a1020';
          ctx.beginPath(); ctx.ellipse(ex + dx / d * e.r * 0.9 * k, e.ey + dy / d * e.r * 0.6 * k, e.r * (e.cat ? 0.45 : 0.8), e.r * 0.8, 0, 0, TAU); ctx.fill();
        }
      });
      // Fledermäuse
      S.data.bNext -= dt;
      if (S.data.bNext < 0) { const y = rnd(0.1, 0.4) * h, dir = Math.random() < 0.5 ? 1 : -1; for (let i = 0; i < 5; i++) S.data.bats.push({ x: dir > 0 ? -30 - i * 40 : w + 30 + i * 40, y: y + rnd(-30, 30), dir, p: rnd(0, 6), v: rnd(120, 180) }); S.data.bNext = rnd(10, 18); }
      ctx.fillStyle = '#05030a';
      S.data.bats = S.data.bats.filter(b => {
        b.x += b.dir * b.v * dt; b.y += Math.sin(t * 3 + b.p) * 0.8;
        const f = Math.sin(t * 18 + b.p);
        ctx.save(); ctx.translate(b.x, b.y);
        ctx.beginPath(); ctx.ellipse(0, 0, 4, 6, 0, 0, TAU); ctx.fill();
        [-1, 1].forEach(s => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(s * 10, -10 * f - 4, s * 20, -6 * f); ctx.quadraticCurveTo(s * 14, 2, s * 10, -2); ctx.quadraticCurveTo(s * 6, 4, 0, 2); ctx.fill(); });
        ctx.restore();
        return b.x > -80 && b.x < w + 80;
      });
    },
    resize(S) { this.init(S); }
  });

  // =====================================================================
  // STEAMPUNK – Fabrik: Schlote mit Rauch, Dampfstöße, Förderband,
  // glühender Ofen, Funken, Luftschiff (zu den Zahnrädern dazu)
  // =====================================================================
  // v24: Zahnräder jetzt im Canvas – festhalten blockiert den ganzen Strang, zu lange halten reißt Zähne ab
  const CRATE_ITEMS = [{ i: '⚙', n: 'Zahnräder', v: 60, f: 0.3 }, { i: '✉', n: 'Briefe', v: 8, f: 0.1 }, { i: '☕', n: 'Kaffeeservice', v: 90, f: 0.9 }, { i: '♨', n: 'Teekessel', v: 70, f: 0.4 },
    { i: '⚓', n: 'Anker', v: 400, f: 0.05 }, { i: '🎻', n: 'Geige', v: 1800, f: 0.8 }, { i: '🕰', n: 'Standuhr', v: 2600, f: 0.7 }, { i: '🔭', n: 'Fernrohr', v: 900, f: 0.6 }, { i: '💡', n: 'Glühbirnen', v: 45, f: 1 }];
  const CRATE_CAR = { i: '🚗', n: 'Auto', v: 24000, f: 0.25, car: true };
  const GEAR_M = 9, GEAR_COL = ['#b8843a', '#8f6328', '#d59a3a', '#a06f2e'];
  function gearTrain() {
    const spec = [[24, null], [12, 30], [18, -40], [10, 20], [20, 80], [14, 150]], L = [];
    spec.forEach(([z, dir], i) => {
      const g = { z, r: GEAR_M * z / 2, grp: 0, broken: new Set() };
      if (!i) { g.x = 160; g.y = 520; g.dep = null; }
      else { const p = L[i - 1], a = dir * Math.PI / 180; g.x = p.x + (p.r + g.r) * Math.cos(a); g.y = p.y - (p.r + g.r) * Math.sin(a); g.a = Math.atan2(g.y - p.y, g.x - p.x); g.dep = i - 1; }
      L.push(g);
    });
    const R = L.map(g => ({ z: g.z, r: g.r, x: 1600 - g.x, y: 620 - g.y + 20, grp: 1, broken: new Set(), dep: null }));
    R.forEach((g, i) => { if (i) { const p = R[i - 1]; g.dep = L.length + i - 1; g.a = Math.atan2(g.y - p.y, g.x - p.x); } });
    return L.concat(R).map((g, i) => Object.assign(g, { i }));
  }
  function gearSprite(g) {
    const m = GEAR_M, r = g.r, ra = r + m, rf = r - 1.25 * m, Rr = Math.ceil(ra + 4), c = document.createElement('canvas'); c.width = c.height = Rr * 2;
    const x = c.getContext('2d'); x.translate(Rr, Rr);
    x.beginPath();
    for (let k = 0; k < g.z; k++) {
      const a = k / g.z * TAU, st = TAU / g.z, br = g.broken.has(k);
      const pts = br ? [[rf, -0.5], [rf, -0.25], [rf + m * 0.35, -0.2], [rf + m * 0.15, 0], [rf + m * 0.4, 0.18], [rf, 0.25], [rf, 0.5]] : [[rf, -0.5], [rf, -0.25], [ra, -0.15], [ra, 0.15], [rf, 0.25], [rf, 0.5]];
      pts.forEach(([rr2, f], j) => { const px = rr2 * Math.cos(a + f * st), py = rr2 * Math.sin(a + f * st); k || j ? x.lineTo(px, py) : x.moveTo(px, py); });
    }
    x.closePath(); x.fillStyle = GEAR_COL[g.i % 4]; x.fill(); x.strokeStyle = '#4a3014'; x.lineWidth = 2; x.stroke();
    x.fillStyle = '#3a2614'; x.beginPath(); x.arc(0, 0, r * 0.45, 0, TAU); x.fill();
    x.fillStyle = GEAR_COL[(g.i + 2) % 4]; x.beginPath(); x.arc(0, 0, r * 0.18, 0, TAU); x.fill();
    x.fillStyle = GEAR_COL[(g.i + 1) % 4]; for (let k = 0; k < 4; k++) { x.save(); x.rotate((k * 90 + 45) * Math.PI / 180); x.fillRect(-3, r * 0.2, 6, r * 0.5); x.restore(); }
    return c;
  }
  BG.register('steampunk', {
    replace: true, fps: 30,
    // Gruppen an den Ecken verankert: links unten und rechts oben
    gp(S, g) { const k = clamp(Math.min(S.h / 900, S.w / 1300), 0.55, 1.1) * 0.95;
      return g.grp ? { x: S.w - (1600 - g.x) * k + 30 * k, y: (g.y - 60) * k + 40, sc: k } : { x: (g.x - 20) * k, y: S.h - (640 - g.y) * k - 150 * k, sc: k }; },
    gearAt(S, x, y) { return S.data.gears.find(g => { const P = this.gp(S, g); return Math.hypot(x - P.x, y - P.y) < (g.r + GEAR_M) * P.sc; }); },
    // v2.0: Kiste landet → zerbricht, Inhalt fällt heraus, Schadensschätzung
    smash(S, c) {
      const D = S.data, h = S.h, imp = clamp(Math.hypot(c.vx, c.vy) / 700, 0.2, 1.4), it = c.it || CRATE_ITEMS[0];
      const dmg = Math.round((15 + it.v * clamp(it.f * imp, 0.02, 1)) / 5) * 5;
      D.total = (D.total || 0) + dmg;
      D.pops.push({ x: c.x + c.s / 2, y: h - c.s - 30, t: 0, txt: `💥 ${it.n}: ca. ${dmg.toLocaleString('de-DE')} € Schaden` });
      for (let i = 0; i < 8; i++) D.planks.push({ x: c.x + c.s / 2, y: h - c.s / 2, vx: rnd(-180, 180), vy: rnd(-320, -120), rot: rnd(0, 6), va: rnd(-10, 10), w: c.s * rnd(0.4, 0.9), col: c.col, a: 1 });
      if (it.car) D.cars.push({ x: c.x + c.s / 2, dir: c.vx >= 0 ? 1 : -1, v: 0, t: 0, col: pick(['#b03a2e', '#2e6ab0', '#2e8a4a', '#d8a030']) });
      else D.loot.push({ x: c.x + c.s / 2, y: h - 10, i: it.i, a: 1, s: c.s * 0.6 });
      const s = snd(); if (s) { if (s.noise) s.noise({ dur: 0.25, vol: 0.12, bus: 'sfx', lowpass: 900 }); if (s.tone) s.tone({ freq: 120, slideTo: 60, dur: 0.2, type: 'triangle', vol: 0.08 }); }
    },
    effects(S) {
      const { ctx, dt, h, w } = S, D = S.data;
      D.planks = D.planks.filter(q => { q.vy += 900 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.va * dt; if (q.y > h - 3) { q.y = h - 3; q.vy *= -0.3; q.vx *= 0.7; q.va *= 0.5; q.a -= dt * 0.6; } if (q.a <= 0) return false;
        ctx.save(); ctx.globalAlpha = q.a; ctx.translate(q.x, q.y); ctx.rotate(q.rot); ctx.fillStyle = q.col; ctx.fillRect(-q.w / 2, -3, q.w, 6); ctx.strokeStyle = '#4a2a10'; ctx.lineWidth = 1; ctx.strokeRect(-q.w / 2, -3, q.w, 6); ctx.restore(); return true; });
      D.loot = D.loot.filter(l => { l.a -= dt * 0.25; if (l.a <= 0) return false; ctx.globalAlpha = Math.min(1, l.a * 2); ctx.font = `${Math.round(l.s)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(l.i, l.x, l.y); ctx.globalAlpha = 1; return true; });
      // kleines Auto fährt aus der Kiste davon
      D.cars = D.cars.filter(c => { c.t += dt; c.v = Math.min(260, c.v + 160 * dt); if (c.t > 0.5) c.x += c.dir * c.v * dt;
        const y = h - 6, s = 1;
        ctx.save(); ctx.translate(c.x, y); ctx.scale(c.dir, 1);
        ctx.fillStyle = c.col; ctx.beginPath(); ctx.moveTo(-26, -6); ctx.lineTo(-24, -16); ctx.lineTo(-10, -17); ctx.lineTo(-4, -27); ctx.lineTo(12, -27); ctx.lineTo(20, -17); ctx.lineTo(27, -15); ctx.lineTo(27, -6); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#cfe6f2'; ctx.beginPath(); ctx.moveTo(-2, -25); ctx.lineTo(10, -25); ctx.lineTo(16, -17); ctx.lineTo(-7, -17); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#c9a050'; ctx.fillRect(-29, -12, 4, 3); ctx.fillStyle = '#ffe08a'; ctx.fillRect(25, -13, 3, 3);
        ctx.fillStyle = '#1a1208'; for (const wx of [-15, 15]) { ctx.beginPath(); ctx.arc(wx, -5, 6, 0, TAU); ctx.fill(); ctx.fillStyle = '#8a8a8a'; ctx.beginPath(); ctx.arc(wx, -5, 2.5, 0, TAU); ctx.fill(); ctx.fillStyle = '#1a1208'; }
        ctx.restore();
        if (c.t > 0.5 && Math.random() < 0.5) D.sq.push({ x: c.x - c.dir * 30, y: y - 6, s: 5, a: 0.35, vx: -c.dir * 30, vy: -20 });
        return c.x > -80 && c.x < w + 80; });
      D.pops = D.pops.filter(p => { p.t += dt; if (p.t > 3) return false; const a = Math.min(1, (3 - p.t) * 1.5);
        ctx.save(); ctx.globalAlpha = a; ctx.font = '700 15px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const tw = ctx.measureText(p.txt).width + 18, x = clamp(p.x, tw / 2 + 6, w - tw / 2 - 6), y = p.y - p.t * 18;
        ctx.fillStyle = 'rgba(42,26,10,.92)'; BG.U.rr(ctx, x - tw / 2, y - 14, tw, 28, 8); ctx.fill(); ctx.strokeStyle = '#c9a050'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = '#f6e2b0'; ctx.fillText(p.txt, x, y + 1); ctx.restore(); return true; });
      if (D.total) { ctx.save(); ctx.font = '600 13px Georgia, serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillStyle = 'rgba(246,226,176,.85)'; ctx.fillText(`Schadensbilanz: ${D.total.toLocaleString('de-DE')} €`, w - 14, h - 20); ctx.restore(); }
    },
    crateAt(S, x, y) { return S.data.crates.find(c => !c.fly && x > c.x - 4 && x < c.x + c.s + 4 && y > c.y - c.s - 4 && y < c.y + 4); },
    pushCrate(S, c, vx) {
      c.fly = true; c.vx = vx; c.vy = -rnd(160, 260); c.va = Math.sign(vx) * rnd(3, 7);
      const s = snd(); if (s && s.tone) s.tone({ freq: 180, dur: 0.12, type: 'triangle', vol: 0.05 });
    },
    pointer(S, type, p) {
      const D = S.data;
      if (type === 'move') {
        if (!D.hold && Math.hypot(S.mouse.vx, S.mouse.vy) > 12) { const c = this.crateAt(S, p.x, p.y); if (c) this.pushCrate(S, c, clamp(S.mouse.vx * 25, -500, 500) || 200); }
        return;
      }
      if (type === 'up') { if (D.hold) { D.hold = null; document.body.style.cursor = ''; } return; }
      if (type !== 'down' || !p.bg) return;
      const c = this.crateAt(S, p.x, p.y);
      if (c) { this.pushCrate(S, c, (p.x < c.x + c.s / 2 ? 1 : -1) * rnd(220, 380)); return true; }
      const g = this.gearAt(S, p.x, p.y);
      if (g) { D.hold = { g, t: 0, next: 2.4 }; return true; }
    },
    cursor(S, x, y) { if (S.data.hold) return 'grabbing'; return this.crateAt(S, x, y) ? 'pointer' : this.gearAt(S, x, y) ? 'grab' : ''; },
    gears(S) {
      const { ctx, dt, t } = S, D = S.data, H = D.hold;
      for (let grp = 0; grp < 2; grp++) {
        const held = H && H.g.grp === grp, target = held ? 0 : 0.32 * (grp ? -0.8 : 1);
        D.om[grp] = lerp(D.om[grp], target, held ? 0.35 : 0.04);
        D.th[grp] += D.om[grp] * dt;
        if (held) D.th[grp] += 0.0025 * (grp ? -1 : 1) * Math.sin(t * 60); // zittert unter Last
      }
      if (H) {
        H.t += dt; D.strain = Math.min(1, H.t / 2.4);
        const HP = this.gp(S, H.g); if (Math.random() < 0.3) D.sq.push({ x: HP.x + rnd(-6, 6), y: HP.y, s: rnd(6, 12), a: 0.5, vx: rnd(-30, 30), vy: -rnd(60, 110) });
        if (Math.random() < dt * 6) { const s = snd(); if (s && s.tone) s.tone({ freq: rnd(70, 110) + D.strain * 60, dur: 0.08, type: 'sawtooth', vol: 0.02 + D.strain * 0.025 }); }
        if (H.t > H.next) { // Zahn reißt ab
          const g = H.g, free = [...Array(g.z).keys()].filter(k => !g.broken.has(k));
          H.next = H.t + 1.2 * (1 + g.broken.size * 0.45);   // v2.0: jeder weitere Zahn hält länger
          if (free.length) {
            const k = pick(free); g.broken.add(k); g.spr = null; g.fix = 40 + g.broken.size * 2;
            const a = k / g.z * TAU + D.ang[g.i], rr2 = (g.r + GEAR_M * 0.5) * HP.sc, gx = HP.x, gy = HP.y;
            D.teeth.push({ x: gx + Math.cos(a) * rr2, y: gy + Math.sin(a) * rr2, vx: Math.cos(a) * 220 + rnd(-60, 60), vy: Math.sin(a) * 220 - 180, rot: a, va: rnd(-12, 12), col: GEAR_COL[g.i % 4], s: GEAR_M * HP.sc });
            for (let i = 0; i < 12; i++) D.sparks.push({ x: gx + Math.cos(a) * rr2, y: gy + Math.sin(a) * rr2, vx: rnd(-160, 160), vy: rnd(-200, 0), a: 1 });
            const s = snd(); if (s && s.tone) { s.tone({ freq: 1200, dur: 0.06, type: 'square', vol: 0.05 }); s.tone({ freq: 300, dur: 0.25, type: 'triangle', vol: 0.05, at: s.now ? s.now() + 0.05 : undefined }); }
          }
        }
      } else D.strain = Math.max(0, (D.strain || 0) - dt);
      // Winkel aller Räder aus dem Antrieb ihrer Gruppe
      const toothAt = (gg, a) => ((Math.round(((a - D.ang[gg.i]) / TAU) * gg.z) % gg.z) + gg.z) % gg.z;
      for (const g of D.gears) {
        if (g.dep === null) { D.ang[g.i] = D.th[g.grp]; continue; }
        const p = D.gears[g.dep], f = -(p.z / g.z) * (D.ang[p.i] - g.a) + g.a + Math.PI - Math.PI / g.z;
        g.off = g.off || 0;
        // v2.0: greifen die Zähne nicht mehr ineinander, steht das Rad (und alles dahinter) still
        const last = D.ang[g.i] === undefined ? f : D.ang[g.i];
        const slip = (p.broken.size && p.broken.has(toothAt(p, g.a))) || (g.broken.size && g.broken.has(toothAt(g, g.a + Math.PI))) || p.stall || p.broken.size >= p.z || g.broken.size >= g.z;
        if (slip) { g.off = last - f; g.stall = p.broken.size >= p.z || g.broken.size >= g.z || p.stall; }
        else g.stall = false;
        D.ang[g.i] = f + g.off;
      }
      ctx.save(); ctx.globalAlpha = 0.6;
      for (const g of D.gears) {
        if (g.fix > 0) { g.fix -= dt; if (g.fix <= 0 && g.broken.size) { g.broken.clear(); g.spr = null; } }
        if (!g.spr) g.spr = gearSprite(g);
        const P = this.gp(S, g), gx = P.x, gy = P.y, R = g.spr.width / 2 * P.sc;
        ctx.save(); ctx.translate(gx, gy); ctx.rotate(D.ang[g.i]); ctx.drawImage(g.spr, -R, -R, R * 2, R * 2); ctx.restore();
        if (H && H.g === g) { ctx.save(); ctx.globalAlpha = 0.25 + 0.5 * D.strain; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(glow('rgba(255,90,30,.8)', 64), gx - R * 1.2, gy - R * 1.2, R * 2.4, R * 2.4); ctx.restore(); }
      }
      ctx.restore();
      // Manometer zeigt die Last
      if (D.strain > 0.02 && H) {
        const HP = this.gp(S, H.g), gx = HP.x, gy = HP.y - (H.g.r + 40) * HP.sc;
        ctx.fillStyle = '#3a2614'; ctx.beginPath(); ctx.arc(gx, gy, 22, 0, TAU); ctx.fill(); ctx.fillStyle = '#f2e2c0'; ctx.beginPath(); ctx.arc(gx, gy, 18, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(gx, gy, 14, -0.3, 0.6); ctx.stroke();
        const na = Math.PI * 0.8 + D.strain * Math.PI * 1.4 + Math.sin(t * 40) * 0.05 * D.strain;
        ctx.strokeStyle = '#1a1008'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + Math.cos(na) * 14, gy + Math.sin(na) * 14); ctx.stroke();
      }
      D.sq = D.sq.filter(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.s += 20 * dt; p.a -= dt * 0.7; if (p.a <= 0) return false; ctx.globalAlpha = p.a; ctx.drawImage(glow('rgba(240,240,240,.8)', 64), p.x - p.s, p.y - p.s, p.s * 2, p.s * 2); return true; });
      ctx.globalAlpha = 1;
      D.teeth = D.teeth.filter(q => { q.vy += 700 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.va * dt;
        ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot); ctx.fillStyle = q.col; ctx.strokeStyle = '#4a3014'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-q.s * 0.6, q.s * 0.5); ctx.lineTo(-q.s * 0.35, -q.s * 0.6); ctx.lineTo(q.s * 0.35, -q.s * 0.6); ctx.lineTo(q.s * 0.6, q.s * 0.5); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
        return q.y < S.h + 30; });
    },
    init(S) {
      S.data.gears = gearTrain(); S.data.th = [0, 0]; S.data.om = [0.32, -0.26]; S.data.ang = []; S.data.hold = null; S.data.teeth = []; S.data.sq = []; S.data.strain = 0;
      S.data.crates = []; S.data.cNext = 0; S.data.planks = []; S.data.loot = []; S.data.cars = []; S.data.pops = []; S.data.total = S.data.total || 0;
      S.data.smoke = []; S.data.jets = []; S.data.sparks = []; S.data.belt = 0; S.data.ship = { x: rnd(0.1, 0.7) * S.w }; S.data.jNext = 2;
      const r = seeded(4); S.data.stacks = Array.from({ length: Math.max(3, Math.round(S.w / 300)) }, (_, i) => ({ x: (i + 0.3 + r() * 0.4) / Math.max(3, Math.round(S.w / 300)) * S.w, hgt: 120 + r() * 120, wd: 26 + r() * 12 }));
    },
    draw(S) {
      const { ctx, w, h, t, dt } = S;
      ctx.clearRect(0, 0, w, h);
      // Luftschiff
      const sh = S.data.ship; sh.x += 16 * dt; if (sh.x > w + 300) sh.x = -300;
      const sy = h * 0.16 + Math.sin(t * 0.5) * 8;
      ctx.save(); ctx.translate(sh.x, sy);
      ctx.fillStyle = '#8a5a2a'; ctx.beginPath(); ctx.ellipse(0, 0, 120, 34, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = 2; for (let k = -3; k <= 3; k++) { ctx.beginPath(); ctx.ellipse(0, 0, Math.abs(k) * 17 + 2, 34, 0, -Math.PI / 2, Math.PI / 2, k < 0); ctx.stroke(); }
      ctx.fillStyle = '#4a3020'; ctx.fillRect(-30, 36, 60, 18); ctx.strokeStyle = '#3a2a1a'; ctx.beginPath(); ctx.moveTo(-40, 26); ctx.lineTo(-30, 36); ctx.moveTo(40, 26); ctx.lineTo(30, 36); ctx.stroke();
      ctx.fillStyle = '#ffd38a'; for (let k = 0; k < 3; k++) ctx.fillRect(-22 + k * 16, 41, 8, 6);
      ctx.fillStyle = '#6a4a2a'; ctx.beginPath(); ctx.moveTo(-118, 0); ctx.lineTo(-148, -26); ctx.lineTo(-148, 26); ctx.fill();
      ctx.fillStyle = '#c9a050'; const pr = Math.abs(Math.sin(t * 20)) * 22; ctx.fillRect(-156, -pr, 4, pr * 2);
      ctx.restore();
      // Schlote mit Rauch
      this.gears(S);
      const fac = S.cache('fac', w, h, g => {
        g.fillStyle = '#1a120a';
        for (const st of S.data.stacks) { g.fillRect(st.x - st.wd / 2, h - st.hgt, st.wd, st.hgt); g.fillRect(st.x - st.wd / 2 - 4, h - st.hgt, st.wd + 8, 10); g.fillStyle = '#3a2a1a'; for (let y = h - st.hgt + 20; y < h; y += 26) g.fillRect(st.x - st.wd / 2, y, st.wd, 3); g.fillStyle = '#1a120a'; }
        g.beginPath(); g.moveTo(0, h); let x = 0; const r = seeded(2); while (x < w) { const bw = 80 + r() * 120, bh = 40 + r() * 60; g.lineTo(x, h - bh); for (let k = 0; k < 3; k++) { g.lineTo(x + bw * (k + 0.5) / 3, h - bh - 18); g.lineTo(x + bw * (k + 1) / 3, h - bh); } x += bw; } g.lineTo(w, h); g.fill();
        g.strokeStyle = '#6a4a22'; g.lineWidth = 8; g.beginPath(); g.moveTo(0, h - 120); g.lineTo(w * 0.2, h - 120); g.lineTo(w * 0.2, h - 60); g.moveTo(w, h - 140); g.lineTo(w * 0.8, h - 140); g.lineTo(w * 0.8, h - 50); g.stroke();
      });
      for (const st of S.data.stacks) if (Math.random() < 0.35 * S.q + 0.1) S.data.smoke.push({ x: st.x + rnd(-6, 6), y: h - st.hgt - 6, s: rnd(10, 18), a: 0.55, vx: rnd(10, 25), vy: -rnd(20, 40) });
      S.data.smoke = S.data.smoke.filter(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.s += 14 * dt; p.a -= dt * 0.09; if (p.a <= 0) return false; ctx.globalAlpha = p.a; ctx.drawImage(glow('rgba(90,80,70,.8)', 64), p.x - p.s, p.y - p.s, p.s * 2, p.s * 2); return true; });
      ctx.globalAlpha = 1;
      ctx.drawImage(fac, 0, 0, w, h);
      // glühende Ofenfenster
      const glowA = 0.55 + 0.25 * Math.sin(t * 2) + 0.1 * Math.sin(t * 7.3);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) { const x = (i + 0.5) / 4 * w, y = h - 40; ctx.globalAlpha = glowA; ctx.fillStyle = '#ff8a2a'; ctx.fillRect(x - 10, y - 10, 20, 14); ctx.drawImage(glow('rgba(255,140,40,.6)', 64), x - 40, y - 40, 80, 70); }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      // Dampfstöße aus den Rohren
      S.data.jNext -= dt;
      if (S.data.jNext < 0) { const left = Math.random() < 0.5; S.data.jets.push({ x: left ? w * 0.2 : w * 0.8, y: left ? h - 60 : h - 50, k: 0 }); S.data.jNext = rnd(3, 7); const s = snd(); if (s && s.noise) s.noise({ dur: 0.7, vol: 0.05, bus: 'sfx', highpass: 2500 }); }
      for (const j of S.data.jets) { j.k += dt; if (j.k < 0.8) for (let k = 0; k < 3; k++) S.data.smoke.push({ x: j.x + rnd(-4, 4), y: j.y, s: rnd(6, 10), a: 0.5, vx: rnd(-30, 30), vy: -rnd(120, 200), steam: true }); }
      S.data.jets = S.data.jets.filter(j => j.k < 1);
      // Förderband mit Kisten
      S.data.belt += dt * 40;
      const by = h - 14;
      ctx.fillStyle = '#2a2018'; ctx.fillRect(0, by, w, 14);
      ctx.fillStyle = '#5a4a3a'; for (let x = -(S.data.belt % 30); x < w; x += 30) { ctx.beginPath(); ctx.arc(x, by + 7, 5, 0, TAU); ctx.fill(); }
      // v24: Pakete sind Objekte – anklicken oder schnell drüberwischen schubst sie vom Band
      const D = S.data; D.cNext -= dt;
      if (D.cNext <= 0) {
        D.cNext = rnd(2.5, 4.5);
        const it = Math.random() < 0.05 ? CRATE_CAR : pick(CRATE_ITEMS);
        D.crates.push({ x: -60, y: by, s: it.car ? 52 : pick([28, 32, 36]), lab: it.i, it, col: pick(['#8a5a2a', '#9a6a32', '#7a4a22']), rot: 0 });
      }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      D.crates = D.crates.filter(c => {
        if (c.fly) {
          c.vy += 900 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.va * dt;
          if (c.y >= h - 2 && c.vy > 0) { this.smash(S, c); return false; }
        }
        else c.x += 40 * dt;
        ctx.save(); ctx.translate(c.x + c.s / 2, c.y - c.s / 2); ctx.rotate(c.rot);
        ctx.fillStyle = c.col; ctx.fillRect(-c.s / 2, -c.s / 2, c.s, c.s); ctx.strokeStyle = '#4a2a10'; ctx.lineWidth = 2; ctx.strokeRect(-c.s / 2, -c.s / 2, c.s, c.s);
        ctx.strokeStyle = 'rgba(60,30,10,.6)'; ctx.beginPath(); ctx.moveTo(-c.s / 2, -c.s / 2); ctx.lineTo(c.s / 2, c.s / 2); ctx.stroke();
        ctx.fillStyle = '#e8d2a0'; ctx.font = `${Math.round(c.s * 0.45)}px serif`; ctx.fillText(c.lab, 0, 1);
        ctx.restore();
        return c.x < w + 50;
      });
      this.effects(S);
      // Schweißfunken
      if (Math.random() < 0.25) { const x = w * (Math.random() < 0.5 ? 0.12 : 0.88), y = h - 100; for (let k = 0; k < 8; k++) S.data.sparks.push({ x, y, vx: rnd(-120, 120), vy: rnd(-180, -20), a: 1 }); }
      ctx.fillStyle = '#ffe08a';
      S.data.sparks = S.data.sparks.filter(p => { p.vy += 500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a -= dt * 1.8; if (p.a <= 0) return false; ctx.globalAlpha = p.a; ctx.fillRect(p.x, p.y, 2, 2); return true; });
      ctx.globalAlpha = 1;
    },
    resize(S) { this.init(S); }
  });

  // =====================================================================
  // LAVA-AUSBRUCH (neues Design) – Vulkan mit Lavaströmen, Ascheregen
  // und regelmäßigen Ausbrüchen
  // =====================================================================
  // v2.0: Vulkan reicht bis unter den Bildrand (kein Himmel darunter), Lavaströme laufen
  // immer auf der Flanke (Anteil der Flankenbreite) – auch beim Herauszoomen.
  function volcanoGeo(w, h) {
    const cx = w * 0.5, top = h * 0.4, base = h + 12, crater = Math.max(46, Math.min(w, h) * 0.06);
    const hw = Math.max(w * 0.62, (base - top) * 1.5);
    const half = y => crater + (hw - crater) * Math.pow(clamp((y - top) / (base - top), 0, 1), 1.55);
    return { cx, top, base, crater, hw, half };
  }
  function paintVolcano(g, w, h, v) {
    // ferne Berge
    g.fillStyle = '#2a0c08'; ridge(g, w, h * 0.74, h * 0.14, 11, 0.7); g.fill();
    g.fillStyle = '#1e0806'; ridge(g, w, h * 0.8, h * 0.1, 17, 1.1); g.fill();
    // Kegel
    const path = () => { g.beginPath(); g.moveTo(v.cx - v.half(v.base) - 4, v.base); for (let y = v.base; y >= v.top; y -= 6) g.lineTo(v.cx - v.half(y), y); g.lineTo(v.cx - v.crater, v.top); g.quadraticCurveTo(v.cx, v.top - 10, v.cx + v.crater, v.top); for (let y = v.top; y <= v.base; y += 6) g.lineTo(v.cx + v.half(y), y); g.lineTo(v.cx + v.half(v.base) + 4, v.base); g.closePath(); };
    path();
    let gr = g.createLinearGradient(0, v.top, 0, h); gr.addColorStop(0, '#4a2214'); gr.addColorStop(0.35, '#2e140c'); gr.addColorStop(1, '#120607'); g.fillStyle = gr; g.fill();
    g.save(); path(); g.clip();
    // Licht von der Glut links, Schatten rechts
    gr = g.createLinearGradient(v.cx - v.hw * 0.5, 0, v.cx + v.hw * 0.5, 0); gr.addColorStop(0, 'rgba(120,40,10,.18)'); gr.addColorStop(0.5, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = gr; g.fillRect(0, v.top - 20, w, h);
    // Erosionsrinnen
    const r = seeded(21);
    for (let k = 0; k < 46; k++) {
      const u = (r() * 2 - 1) * 0.95, y0 = v.top + 6 + r() * (h - v.top) * 0.25, len = 0.3 + r() * 0.7;
      g.strokeStyle = `rgba(${r() < 0.5 ? '10,4,4' : '90,40,24'},${0.25 + r() * 0.3})`; g.lineWidth = 1 + r() * 2.2;
      g.beginPath(); let wob = 0;
      for (let y = y0; y < y0 + (v.base - y0) * len; y += 8) { wob += (r() - 0.5) * 0.03; const x = v.cx + (u + wob) * v.half(y); y === y0 ? g.moveTo(x, y) : g.lineTo(x, y); }
      g.stroke();
    }
    // Gesteinsschichten (Bänder parallel zum Kraterrand)
    for (let k = 1; k < 9; k++) { const y = v.top + (v.base - v.top) * Math.pow(k / 9, 1.4); g.strokeStyle = `rgba(0,0,0,${0.12 + 0.05 * (k % 2)})`; g.lineWidth = 2; g.beginPath(); g.moveTo(v.cx - v.half(y), y); g.quadraticCurveTo(v.cx, y + v.half(y) * 0.08, v.cx + v.half(y), y); g.stroke(); }
    // Felsbrocken
    for (let k = 0; k < 90; k++) { const y = lerp(v.top + 20, h, Math.pow(r(), 0.7)), x = v.cx + (r() * 2 - 1) * v.half(y) * 0.95, s = (1 + r() * 3) * (0.6 + (y - v.top) / h); g.fillStyle = r() < 0.5 ? '#1a0a08' : '#3e1c12'; g.beginPath(); g.ellipse(x, y, s * 1.6, s, 0, 0, TAU); g.fill(); }
    g.restore();
    // Kraterrand
    g.fillStyle = '#1a0806'; g.beginPath(); g.ellipse(v.cx, v.top, v.crater * 1.02, v.crater * 0.24, 0, 0, TAU); g.fill();
  }
  BG.register('lava', {
    replace: true, noFX: true, fps: 30,
    init(S) {
      const v = S.data.v = volcanoGeo(S.w, S.h);
      const r = seeded(6);
      S.data.flows = Array.from({ length: 6 }, (_, i) => {
        const side = i % 2 ? 1 : -1, pts = []; let u = side * (0.12 + r() * 0.2);
        const drift = side * (0.15 + r() * 0.5), end = v.top + (S.h * 0.97 - v.top) * (0.55 + r() * 0.45);
        for (let y = v.top + 4; y < end; y += 9) { const k = (y - v.top) / (S.h - v.top); u = clamp(u + drift * 0.012 + (r() - 0.5) * 0.04, -0.88, 0.88); pts.push([v.cx + u * v.half(y), y]); }
        return pts;
      });
      S.data.ash = Array.from({ length: Math.round(160 * S.q) }, () => ({ x: rnd(0, S.w), y: rnd(0, S.h), v: rnd(15, 40), s: rnd(1, 2.5) }));
      S.data.rocks = []; S.data.plume = []; S.data.next = rnd(5, 10); S.data.flash = 0;
    },
    draw(S) {
      const { ctx, w, h, t, dt } = S, v = S.data.v;
      fillSky(S, ['#1a0505', '#3a0a06', '#6a1a08']);
      // Ascheregen
      ctx.fillStyle = 'rgba(160,140,130,.55)';
      for (const a of S.data.ash) { a.y += a.v * dt; a.x += Math.sin(t + a.y * 0.02) * 0.3 + 6 * dt; if (a.y > h) { a.y = -5; a.x = rnd(0, w); } ctx.fillRect(a.x, a.y, a.s, a.s); }
      // Rauchsäule, von unten rot angestrahlt
      if (Math.random() < 0.5) S.data.plume.push({ x: v.cx + rnd(-10, 10), y: v.top - 6, s: rnd(20, 40), a: 0.4, vx: rnd(-10, 20), vy: -rnd(30, 60) });
      S.data.plume = S.data.plume.filter(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.s += 22 * dt; p.a -= dt * 0.06; if (p.a <= 0 || p.y < -200) return false; ctx.globalAlpha = p.a; ctx.drawImage(glow('rgba(40,30,30,.9)', 64), p.x - p.s, p.y - p.s, p.s * 2, p.s * 2);
        const lit = clamp(1 - (v.top - p.y) / 260, 0, 1); if (lit > 0) { ctx.globalAlpha = p.a * lit * 0.5; ctx.drawImage(glow('rgba(255,90,20,.6)', 64), p.x - p.s * 0.8, p.y - p.s * 0.4, p.s * 1.6, p.s * 1.2); } return true; });
      ctx.globalAlpha = 1;
      ctx.drawImage(S.cache('mtn2', w, h, g => paintVolcano(g, w, h, v)), 0, 0, w, h);
      // Krater: brodelnder Lavasee
      const fl = S.data.flash; S.data.flash = Math.max(0, fl - dt * 0.6);
      ctx.save(); ctx.beginPath(); ctx.ellipse(v.cx, v.top + 1, v.crater * 0.86, v.crater * 0.17, 0, 0, TAU); ctx.clip();
      ctx.fillStyle = '#ff5a10'; ctx.fillRect(v.cx - v.crater, v.top - v.crater * 0.3, v.crater * 2, v.crater * 0.6);
      for (let k = 0; k < 6; k++) { const x = v.cx + Math.sin(t * 0.7 + k * 1.7) * v.crater * 0.6, y = v.top + Math.cos(t * 0.9 + k) * v.crater * 0.06; ctx.fillStyle = 'rgba(255,220,120,.7)'; ctx.beginPath(); ctx.ellipse(x, y, v.crater * 0.12, v.crater * 0.04, 0, 0, TAU); ctx.fill(); }
      ctx.restore();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.6 + 0.2 * Math.sin(t * 3) + fl * 0.6;
      ctx.drawImage(glow('rgba(255,120,30,.9)', 128), v.cx - v.crater * 2.4 - fl * 80, v.top - v.crater * 1.5 - fl * 60, v.crater * 4.8 + fl * 160, v.crater * 3 + fl * 120);
      ctx.globalAlpha = 1;
      // Lavaströme auf der Flanke
      for (const pts of S.data.flows) {
        for (const [lw, al] of [[14, 0.18], [6, 0.7], [2, 0.6]]) {
          ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          for (let i = 1; i < pts.length; i++) {
            const k = noise(i * 0.35 - t * 1.6, pts.length) * 0.7 + 0.3, thin = 1 - 0.6 * i / pts.length;
            ctx.lineWidth = lw * (0.5 + 0.7 * thin);
            ctx.strokeStyle = lw === 2 ? `rgba(255,230,150,${al * k * k})` : `rgba(${Math.round(200 + 55 * k)},${Math.round(50 + 80 * k)},10,${al * (0.45 + 0.55 * k) * (1 - 0.5 * i / pts.length)})`;
            ctx.beginPath(); ctx.moveTo(pts[i - 1][0], pts[i - 1][1]); ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke();
          }
        }
      }
      ctx.globalCompositeOperation = 'source-over';
      // Lavasee unten (zwischen den Vordergrund-Hügeln)
      ctx.fillStyle = vg(ctx, h - 26, h, ['#ff6a1a', '#a01a00']);
      ctx.beginPath(); ctx.moveTo(w * 0.26, h); for (let x = w * 0.26; x <= w * 0.74; x += 8) ctx.lineTo(x, h - 16 + Math.sin(x * 0.03 + t * 1.5) * 3); ctx.lineTo(w * 0.74, h); ctx.fill();
      ctx.drawImage(S.cache('fg', w, h, g => { g.fillStyle = '#0c0405'; g.beginPath(); g.moveTo(0, h * 0.86); g.bezierCurveTo(w * 0.12, h * 0.8, w * 0.22, h * 0.9, w * 0.3, h * 0.96); g.lineTo(w * 0.3, h + 2); g.lineTo(0, h + 2); g.fill(); g.beginPath(); g.moveTo(w, h * 0.84); g.bezierCurveTo(w * 0.9, h * 0.8, w * 0.78, h * 0.9, w * 0.7, h * 0.965); g.lineTo(w * 0.7, h + 2); g.lineTo(w, h + 2); g.fill(); }), 0, 0, w, h);
      // Ausbruch
      S.data.next -= dt;
      if (S.data.next < 0) {
        S.data.next = rnd(14, 24); S.data.flash = 1;
        for (let i = 0; i < Math.round(26 * Math.max(0.5, S.q)); i++) S.data.rocks.push({ x: v.cx + rnd(-16, 16), y: v.top, vx: rnd(-220, 220), vy: -rnd(260, 520), s: rnd(2, 6), tr: [] });
        BG.shake(3, 400);
        const s = snd(); if (s && s.noise) s.noise({ dur: 1.2, vol: 0.25, bus: 'sfx', lowpass: 220 });
      }
      ctx.globalCompositeOperation = 'lighter';
      S.data.rocks = S.data.rocks.filter(r => {
        r.vy += 400 * dt; r.x += r.vx * dt; r.y += r.vy * dt; r.tr.push([r.x, r.y]); if (r.tr.length > 10) r.tr.shift();
        ctx.strokeStyle = 'rgba(255,140,40,.5)'; ctx.lineWidth = r.s; ctx.beginPath(); r.tr.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
        ctx.fillStyle = '#ffd08a'; ctx.beginPath(); ctx.arc(r.x, r.y, r.s, 0, TAU); ctx.fill();
        return r.y < h + 20;
      });
      ctx.globalCompositeOperation = 'source-over';
      if (fl > 0) { ctx.fillStyle = `rgba(255,120,40,${fl * 0.15})`; ctx.fillRect(0, 0, w, h); }
    },
    resize(S) { this.init(S); }
  });
})();
