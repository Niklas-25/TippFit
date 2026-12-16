// =====================================================================
// v21: NEUE DESIGNS – Teil 1
// Ritterburg, Dino-Zeit, Stadt bei Nacht, Japanischer Regen, Bibliothek,
// Atlantis, Pixel-Weltraum, Bienenwabe
// =====================================================================
(() => {
  if (typeof BG === 'undefined') return;
  const { TAU, rnd, pick, lerp, clamp, noise, seeded, glow, mix, rr } = BG.U;
  const vg = (ctx, y0, y1, cols) => { const g = ctx.createLinearGradient(0, y0, 0, y1); cols.forEach((c, i) => g.addColorStop(i / (cols.length - 1), c)); return g; };
  const fillSky = (S, cols) => { S.ctx.fillStyle = vg(S.ctx, 0, S.h, cols); S.ctx.fillRect(0, 0, S.w, S.h); };
  const snd = () => BG.U.sound();
  function ridge(g, w, base, amp, seed, freq = 1) {
    g.beginPath(); g.moveTo(0, base);
    for (let x = 0; x <= w + 10; x += 8) g.lineTo(x, base - amp * (0.55 * noise(x * 0.004 * freq, seed) + 0.3 * noise(x * 0.011 * freq, seed + 3) + 0.15 * noise(x * 0.03 * freq, seed + 7)));
    g.lineTo(w + 10, 99999); g.lineTo(0, 99999); g.closePath();
  }
  function puff(w, col, seed) {
    const r = seeded(seed), h = w * 0.5, c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    for (let i = 0; i < 12; i++) { const x = w * (0.15 + 0.7 * r()), y = h * (0.45 + 0.25 * r()), r2 = w * (0.08 + 0.12 * r()); const gr = g.createRadialGradient(x, y - r2 * 0.3, 1, x, y, r2); gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r2, 0, TAU); g.fill(); }
    return c;
  }

  // =====================================================================
  // RITTERBURG – zwei Burgen, Ritter (Blau gegen Rot) ziehen los und
  // „kämpfen“ kinderfreundlich mit Schaumstoff-Schwertern und Kissen-Katapulten.
  // Wer getroffen wird, purzelt lustig um, sieht Sternchen und läuft heim.
  // Klick auf eine Burg schickt einen neuen Ritter los.
  // =====================================================================
  const TEAMS = [{ c: '#3a6ff7', d: '#1f3f9a', l: '#9fc0ff', flag: '🦁' }, { c: '#e5484d', d: '#8a1f22', l: '#ffb0b2', flag: '🐉' }];
  function castle(g, x, base, s, team, dir) {
    const T = TEAMS[team], stone = '#a8a29a', dark = '#7a746c';
    g.save(); g.translate(x, base); g.scale(s * dir, s);
    g.fillStyle = stone;
    g.fillRect(-90, -120, 180, 120);
    const merl = (x0, x1, y) => { for (let mx = x0; mx < x1; mx += 16) g.fillRect(mx, y - 12, 10, 12); };
    merl(-90, 90, -120);
    [[-110, 60, 200], [70, 60, 230]].forEach(([tx, tw, th]) => { g.fillStyle = stone; g.fillRect(tx, -th, tw, th); merl(tx, tx + tw, -th); g.fillStyle = T.c; g.beginPath(); g.moveTo(tx - 6, -th - 12); g.lineTo(tx + tw / 2, -th - 70); g.lineTo(tx + tw + 6, -th - 12); g.fill(); g.fillStyle = '#2a2420'; rr(g, tx + tw / 2 - 7, -th + 40, 14, 24, 7); g.fill(); });
    g.fillStyle = dark; for (let y = -110; y < 0; y += 18) for (let xx = -88 + ((y / 18) % 2) * 14; xx < 88; xx += 28) g.fillRect(xx, y, 26, 1.5);
    g.fillStyle = '#3a2a1a'; g.beginPath(); g.moveTo(-28, 0); g.lineTo(-28, -50); g.arc(0, -50, 28, Math.PI, 0); g.lineTo(28, 0); g.fill();
    g.strokeStyle = '#5a4a3a'; g.lineWidth = 2; for (let k = -20; k <= 20; k += 10) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, -70); g.stroke(); }
    g.fillStyle = T.c; g.fillRect(-60, -105, 30, 46); g.fillRect(30, -105, 30, 46);
    g.fillStyle = T.l; g.beginPath(); g.arc(-45, -82, 8, 0, TAU); g.arc(45, -82, 8, 0, TAU); g.fill();
    g.restore();
  }
  function flagOn(ctx, x, y, s, team, t, dir) {
    const T = TEAMS[team];
    ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 50 * s); ctx.stroke();
    ctx.fillStyle = T.c; ctx.beginPath(); ctx.moveTo(x, y - 50 * s);
    for (let i = 0; i <= 6; i++) ctx.lineTo(x + dir * i * 6 * s, y - 50 * s + Math.sin(t * 5 + i) * 3 * s);
    for (let i = 6; i >= 0; i--) ctx.lineTo(x + dir * i * 6 * s, y - 30 * s + Math.sin(t * 5 + i) * 3 * s);
    ctx.fill();
  }
  function knight(ctx, k, t) {
    const T = TEAMS[k.team], s = k.s;
    ctx.save(); ctx.translate(k.x, k.y); ctx.scale(k.dir * s, s);
    if (k.st === 'fall') { ctx.translate(0, -10); ctx.rotate(-Math.min(1.5, k.k * 5)); ctx.translate(0, 10); }
    const step = k.st === 'walk' || k.st === 'home' ? Math.sin(k.ph) : 0;
    // Beine
    ctx.strokeStyle = '#5a5a66'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-3, -18); ctx.lineTo(-3 + step * 6, 0); ctx.moveTo(4, -18); ctx.lineTo(4 - step * 6, 0); ctx.stroke();
    // Körper (Wappenrock)
    ctx.fillStyle = T.c; rr(ctx, -10, -42, 20, 26, 5); ctx.fill();
    ctx.fillStyle = T.l; ctx.fillRect(-2, -40, 4, 22); ctx.fillRect(-8, -33, 16, 4);
    // Kopf mit Helm und Feder
    ctx.fillStyle = '#c8ccd4'; ctx.beginPath(); ctx.arc(0, -50, 10, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2a2a33'; ctx.fillRect(1, -53, 9, 3);
    ctx.fillStyle = T.c; ctx.beginPath(); ctx.ellipse(-3, -63, 4, 8, -0.4 + Math.sin(t * 6 + k.ph) * 0.15, 0, TAU); ctx.fill();
    // Schild
    ctx.fillStyle = T.d; ctx.beginPath(); ctx.moveTo(-16, -38); ctx.lineTo(-4, -38); ctx.lineTo(-4, -26); ctx.quadraticCurveTo(-10, -16, -16, -26); ctx.fill();
    ctx.fillStyle = '#ffd34e'; ctx.beginPath(); ctx.arc(-10, -30, 2.5, 0, TAU); ctx.fill();
    // Schaumstoff-Schwert
    const sw = k.st === 'fight' ? Math.sin(k.k * 14) * 1.1 : 0.3;
    ctx.save(); ctx.translate(9, -32); ctx.rotate(-0.8 + sw);
    ctx.fillStyle = '#7a4a2a'; ctx.fillRect(-2, -2, 4, 8); ctx.fillStyle = '#ffd34e'; ctx.fillRect(-6, -4, 12, 3);
    ctx.fillStyle = T.team ? '#ffe08a' : '#b8ffcf'; rr(ctx, -3, -30, 6, 27, 3); ctx.fill();
    ctx.restore();
    ctx.restore();
    if (k.st === 'fall' || k.stars > 0) {
      for (let i = 0; i < 3; i++) { const a = t * 4 + i * 2.1; ctx.font = `${12 * s}px system-ui`; ctx.fillText('⭐', k.x + Math.cos(a) * 14 * s - 6, k.y - 70 * s + Math.sin(a) * 4 * s); }
    }
  }
  BG.register('knights', {
    replace: true, noFX: true, fps: 30,
    init(S) {
      const s = clamp(S.h / 900, 0.55, 1.1);
      S.data.s = s; S.data.ground = S.h * 0.9;
      S.data.cx = [S.w * 0.08, S.w * 0.92];
      S.data.kn = []; S.data.next = [0.5, 1.5]; S.data.balls = []; S.data.cat = [rnd(3, 6), rnd(5, 9)]; S.data.pops = [];
      S.data.score = S.data.score || [0, 0];
      S.data.hp = S.data.hp || [10, 10]; S.data.boost = [0, 0]; S.data.feast = S.data.feast || null; S.data.conf = [];
      S.data.clouds = [0, 1, 2].map(i => ({ x: rnd(0, S.w), y: rnd(0.05, 0.25) * S.h, v: rnd(6, 14), img: puff(Math.round(rnd(200, 320)), ['rgba(255,255,255,.95)', 'rgba(255,255,255,0)'], i + 3) }));
    },
    spawn(S, team, force) {
      const n = S.data.kn.filter(k => k.team === team && k.st !== 'gone').length;
      if (n >= (force ? 9 : S.data.boost[team] > 0 ? 7 : 4)) return;
      const dir = team ? -1 : 1;
      S.data.kn.push({ team, dir, x: S.data.cx[team] + dir * 20, y: S.data.ground + rnd(-6, 14), s: S.data.s * rnd(1.45, 1.65), ph: rnd(0, 6), v: rnd(28, 40), st: 'walk', k: 0, stars: 0 });
    },
    pointer(S, type, p) {
      if (type !== 'down' || !p.bg) return;
      for (const team of [0, 1]) if (Math.abs(p.x - S.data.cx[team]) < 120 * S.data.s && p.y > S.data.ground - 260 * S.data.s) {
        if (S.data.feast) return true;
        // v24: Klick feuert die Burg an – für 8 s kommen Ritter viel schneller heraus
        S.data.boost[team] = 8; S.data.next[team] = Math.min(S.data.next[team], 0.3); this.spawn(S, team);
        S.data.pops.push({ x: S.data.cx[team], y: S.data.ground - 300 * S.data.s, k: 0, txt: pick(['TÖRÖÖ!', 'AUF GEHT\'S!', 'VORWÄRTS!']) });
        const s = snd(); if (s) s.click(); if (s && s.tone) [392, 523, 659].forEach((f, i) => s.tone({ freq: f, dur: 0.18, type: 'square', vol: 0.035, at: s.now ? s.now() + i * 0.12 : undefined }));
        return true; }
    },
    cursor(S, x, y) { for (const team of [0, 1]) if (Math.abs(x - S.data.cx[team]) < 120 * S.data.s && y > S.data.ground - 260 * S.data.s) return 'pointer'; return ''; },
    draw(S) {
      const { ctx, w, h, t, dt } = S, D = S.data, s = D.s, gy = D.ground;
      fillSky(S, ['#7ec8ff', '#bfe6ff', '#e8f7ff']);
      for (const c of D.clouds) { c.x += c.v * dt; if (c.x > w + 40) c.x = -c.img.width; ctx.drawImage(c.img, c.x, c.y); }
      const land = S.cache('land', w, h, g => {
        g.fillStyle = '#9fd88a'; ridge(g, w, h * 0.78, h * 0.12, 4); g.fill();
        g.fillStyle = '#7cc46a'; ridge(g, w, h * 0.86, h * 0.07, 8); g.fill();
        g.fillStyle = '#68b35a'; g.fillRect(0, gy - 4, w, h);
        const r = seeded(3); for (let i = 0; i < 80; i++) { g.fillStyle = pick(['#ff7ab8', '#ffd34e', '#ffffff']); g.beginPath(); g.arc(r() * w, gy + r() * (h - gy), 2, 0, TAU); g.fill(); }
        castle(g, D.cx[0], gy + 2, s, 0, 1); castle(g, D.cx[1], gy + 2, s, 1, -1);
      });
      ctx.drawImage(land, 0, 0, w, h);
      // Fahnen auf den Türmen
      flagOn(ctx, D.cx[0] + (100 * s), gy - 230 * s - 70 * s, s, 0, t, 1);
      flagOn(ctx, D.cx[1] - (100 * s), gy - 230 * s - 70 * s, s, 1, t, -1);
      // Spielstand (Fähnchen-Punkte)
      ctx.font = `bold ${16 * s + 4}px system-ui`; ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,255,255,.75)'; rr(ctx, w / 2 - 70, h - 36, 140, 28, 14); ctx.fill();
      ctx.fillStyle = '#333'; ctx.fillText(`${TEAMS[0].flag} ${D.score[0]} : ${D.score[1]} ${TEAMS[1].flag}`, w / 2, h - 16);
      ctx.textAlign = 'left';
      // v24: Lebensbalken der Burgen
      for (const team of [0, 1]) {
        const bx = D.cx[team] - 60 * s, byy = gy - 330 * s, bw = 120 * s, hp = D.hp[team] / 10;
        ctx.fillStyle = 'rgba(0,0,0,.45)'; rr(ctx, bx - 3, byy - 3, bw + 6, 16 * s + 6, 8); ctx.fill();
        ctx.fillStyle = hp > 0.5 ? '#5ad16a' : hp > 0.25 ? '#ffc93a' : '#ff5a4a'; rr(ctx, bx, byy, Math.max(0, bw * hp), 16 * s, 6); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = `bold ${12 * s + 2}px system-ui`; ctx.textAlign = 'center'; ctx.fillText(`${TEAMS[team].flag} ${D.hp[team]}/10`, D.cx[team], byy + 13 * s); ctx.textAlign = 'left';
        if (D.boost[team] > 0) { D.boost[team] -= dt; ctx.font = `${22 * s + 6}px system-ui`; ctx.textAlign = 'center'; ctx.fillText('📯', D.cx[team] + Math.sin(t * 12) * 3, byy - 16 * s); ctx.textAlign = 'left'; }
        if (D.feast && D.feast.loser === team) flagOn(ctx, D.cx[team], gy - 140 * s, s * 1.3, D.feast.winner, t, team ? -1 : 1);
      }
      if (D.feast) { this.feast(S); return; }
      // neue Ritter
      for (const team of [0, 1]) { D.next[team] -= dt; if (D.next[team] < 0) { this.spawn(S, team); D.next[team] = D.boost[team] > 0 ? rnd(0.6, 1.2) : rnd(4, 9); } }
      // Katapulte werfen weiche Kissen
      for (const team of [0, 1]) {
        D.cat[team] -= dt;
        if (D.cat[team] < 0) {
          D.cat[team] = rnd(7, 13);
          const dir = team ? -1 : 1, x0 = D.cx[team] + dir * 60 * s, y0 = gy - 140 * s, tx = rnd(0.35, 0.65) * w;
          const T = 1.6; D.balls.push({ x: x0, y: y0, vx: (tx - x0) / T, vy: -(300 * T) / 2 - (gy - y0) / T * 0.0, team, a: 0, T });
        }
      }
      D.balls = D.balls.filter(b => {
        b.vy += 300 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += dt * 6;
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.a); ctx.fillStyle = TEAMS[b.team].l; rr(ctx, -10 * s, -7 * s, 20 * s, 14 * s, 5 * s); ctx.fill(); ctx.strokeStyle = TEAMS[b.team].c; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
        if (b.y > gy) {
          D.pops.push({ x: b.x, y: gy - 10, k: 0, txt: pick(['PLOPP!', 'FLUMP!', 'PUFF!']) });
          for (const k of D.kn) if (k.team !== b.team && k.st === 'walk' && Math.abs(k.x - b.x) < 30 * s) { k.st = 'fall'; k.k = 0; D.score[b.team]++; }
          return false;
        }
        return true;
      });
      // Ritter bewegen
      const kn = D.kn;
      for (const k of kn) {
        k.k += dt;
        if (k.st === 'walk') {
          k.x += k.dir * k.v * dt; k.ph += dt * 9;
          const foe = kn.find(o => o.team !== k.team && o.st === 'walk' && Math.abs(o.x - k.x) < 34 * s);
          if (foe) { k.st = foe.st = 'fight'; k.k = foe.k = 0; k.foe = foe; foe.foe = k; }
          if ((k.dir > 0 && k.x > D.cx[1] - 120 * s) || (k.dir < 0 && k.x < D.cx[0] + 120 * s)) {
            // v24: Ritter marschiert in die gegnerische Burg – deren Lebensbalken sinkt
            const foeT = 1 - k.team; k.st = 'enter'; k.k = 0; D.score[k.team]++; D.hp[foeT] = Math.max(0, D.hp[foeT] - 1);
            D.pops.push({ x: k.x, y: k.y - 80 * s, k: 0, txt: D.hp[foeT] ? '🏁 −1' : '🏰 EROBERT!' });
            if (!D.hp[foeT]) this.startFeast(S, k.team);
          }
        } else if (k.st === 'fight') {
          if (k.k > 1.6 && k.foe && k.foe.st === 'fight') {
            const loser = Math.random() < 0.5 ? k : k.foe, winner = loser === k ? k.foe : k;
            loser.st = 'fall'; loser.k = 0; winner.st = 'walk'; winner.k = 0; D.score[winner.team]++;
            D.pops.push({ x: (k.x + k.foe.x) / 2, y: k.y - 70 * s, k: 0, txt: pick(['BONK!', 'POING!', 'ZACK!']) });
            const sn = snd(); if (sn) sn.pop();
          }
        } else if (k.st === 'enter') { k.x += k.dir * k.v * 0.6 * dt; k.ph += dt * 9; if (k.k > 1) k.st = 'gone';
        } else if (k.st === 'fall') {
          if (k.k > 1.8) { k.st = 'home'; k.dir *= -1; k.stars = 2; }
        } else if (k.st === 'home') {
          k.stars = Math.max(0, k.stars - dt);
          k.x += k.dir * k.v * 1.3 * dt; k.ph += dt * 12;
          if ((k.dir < 0 && k.x < D.cx[0]) || (k.dir > 0 && k.x > D.cx[1])) k.st = 'gone';
        }
      }
      D.kn = kn.filter(k => k.st !== 'gone');
      D.kn.sort((a, b) => a.y - b.y).forEach(k => { if (k.st === 'enter') ctx.globalAlpha = clamp(1 - k.k, 0, 1); knight(ctx, k, t); ctx.globalAlpha = 1; });
      this.popsDraw(S);
    },
    startFeast(S, winner) {
      const D = S.data; D.feast = { winner, loser: 1 - winner, k: 0, spawn: 0 }; D.balls = [];
      for (const k of D.kn) if (k.st !== 'enter') { k.st = 'tofeast'; k.stars = 0; }
      const s = snd(); if (s && s.tone) [523, 659, 784, 1046, 784, 1046].forEach((f, i) => s.tone({ freq: f, dur: 0.2, type: 'triangle', vol: 0.05, at: s.now ? s.now() + i * 0.15 : undefined }));
    },
    // v24: Burg erobert → kinderfreundliches Fest in der Mitte, alle feiern gemeinsam
    feast(S) {
      const { ctx, w, h, t, dt } = S, D = S.data, s = D.s, gy = D.ground, F = D.feast, cx = w / 2, tw = Math.min(w * 0.42, 520 * s);
      F.k += dt; F.spawn -= dt;
      if (F.k < 10 && F.spawn <= 0) { F.spawn = 0.7; for (const team of [0, 1]) this.spawn(S, team, true); D.kn.forEach(k => { if (k.st === 'walk') k.st = 'tofeast'; }); }
      // Plätze am Tisch verteilen
      const guests = D.kn.filter(k => k.st === 'tofeast' || k.st === 'party');
      const ORDER = [7, 8, 6, 9, 5, 10, 4, 11, 3, 12, 2, 13, 1, 14, 0, 15];
      guests.forEach(k => { if (k.slot === undefined) { k.slot = ORDER[(F.ns = (F.ns || 0) + 1) % 16]; if (F.ns > 16) k.slot += (F.ns % 2) * 0; } });
      const n = 16;
      // Tisch (hinten) mit Essen
      const ty = gy - 12 * s;
      ctx.fillStyle = '#7a4a22'; ctx.fillRect(cx - tw / 2 + 10 * s, ty - 26 * s, 10 * s, 30 * s); ctx.fillRect(cx + tw / 2 - 20 * s, ty - 26 * s, 10 * s, 30 * s);
      for (const k of guests) {
        const sx = cx - tw / 2 + (k.slot % n + 0.5) * tw / n + (k.team ? 6 : -6) * s, back = (k.slot + (k.team ? 1 : 0)) % 2 === 0;
        if (k.st === 'tofeast') {
          const d = sx - k.x; k.dir = d > 0 ? 1 : -1; k.x += Math.sign(d) * Math.min(Math.abs(d), k.v * 1.6 * dt); k.ph += dt * 10;
          k.y = lerp(k.y, back ? gy - 34 * s : gy + 14 * s, 0.05);
          if (Math.abs(d) < 2) { k.st = 'party'; k.k = rnd(0, 3); k.dir = back ? (k.slot % 4 ? 1 : -1) : -k.dir; }
        } else { k.ph = 0; k.k += dt; }
      }
      const drawK = k => { const hop = k.st === 'party' ? Math.abs(Math.sin(k.k * 5)) * 8 * s : 0; k.y -= hop; knight(ctx, k, t); k.y += hop; };
      guests.filter(k => k.y < ty - 10 * s).sort((a, b) => a.y - b.y).forEach(drawK);
      ctx.fillStyle = '#fff6e0'; rr(ctx, cx - tw / 2, ty - 36 * s, tw, 14 * s, 4); ctx.fill();
      ctx.fillStyle = '#e5484d'; for (let x = cx - tw / 2; x < cx + tw / 2; x += 16 * s) { ctx.beginPath(); ctx.moveTo(x, ty - 22 * s); ctx.lineTo(x + 8 * s, ty - 14 * s); ctx.lineTo(x + 16 * s, ty - 22 * s); ctx.fill(); }
      ctx.font = `${20 * s + 4}px system-ui`; ctx.textAlign = 'center';
      const food = ['🎂', '🍗', '🍎', '🥨', '🍇', '🧁', '🍉', '🥕', '🍞', '🍓'];
      for (let i = 0; i < 8; i++) ctx.fillText(food[i % food.length], cx - tw / 2 + (i + 0.5) * tw / 8, ty - 38 * s);
      guests.filter(k => k.y >= ty - 10 * s).sort((a, b) => a.y - b.y).forEach(drawK);
      // Konfetti + Banner
      if (Math.random() < 0.6) D.conf.push({ x: rnd(cx - tw, cx + tw), y: -10, vy: rnd(60, 120), vx: rnd(-30, 30), c: pick(['#ff5a8a', '#ffd34e', '#5ad1ff', '#7dff6a', '#b38cff']), r: rnd(0, 6) });
      D.conf = D.conf.filter(c => { c.y += c.vy * dt; c.x += c.vx * dt + Math.sin(t * 3 + c.r) * 0.5; c.r += dt * 5; ctx.fillStyle = c.c; ctx.fillRect(c.x, c.y, 6, 3 + Math.abs(Math.sin(c.r)) * 4); return c.y < gy; });
      if (Math.random() < 0.05) D.pops.push({ x: rnd(cx - tw / 2, cx + tw / 2), y: ty - 90 * s, k: 0, txt: pick(['MAMPF!', 'PROST! 🥤', 'HURRA!', 'LECKER!', 'LA-LA-LA ♪', 'HOCH SOLL\'N SIE LEBEN!']) });
      const msg = `🎉 ${TEAMS[F.winner].flag} hat die Burg erobert – jetzt feiern alle zusammen!`;
      ctx.font = `bold ${16 * s + 4}px system-ui`; const mw = ctx.measureText(msg).width + 30;
      ctx.fillStyle = 'rgba(255,255,255,.9)'; rr(ctx, cx - mw / 2, h * 0.2, mw, 36, 18); ctx.fill(); ctx.fillStyle = '#5a2a00'; ctx.fillText(msg, cx, h * 0.2 + 24);
      ctx.textAlign = 'left';
      // anderes Zeug: übrige Ritter
      D.kn.filter(k => k.st !== 'tofeast' && k.st !== 'party').forEach(k => { k.k += dt; if (k.st === 'enter') { k.x += k.dir * k.v * 0.6 * dt; if (k.k > 1) k.st = 'gone'; } else if (k.st === 'home') { k.x += k.dir * k.v * 1.3 * dt; if ((k.dir < 0 && k.x < D.cx[0]) || (k.dir > 0 && k.x > D.cx[1])) k.st = 'gone'; } else if (k.st === 'fall' && k.k > 1.8) k.st = 'tofeast'; else if (k.st === 'fight') k.st = 'tofeast'; knight(ctx, k, t); });
      if (F.k > 24) { // Fest vorbei: alle gehen satt nach Hause, Burgen werden repariert
        D.feast = null; D.hp = [10, 10]; D.conf = [];
        for (const k of D.kn) { k.st = 'home'; k.dir = k.team ? 1 : -1; k.slot = undefined; k.y = gy + rnd(-6, 14); }
      }
      D.kn = D.kn.filter(k => k.st !== 'gone');
      this.popsDraw(S);
    },
    popsDraw(S) {
      const { ctx, dt } = S, D = S.data, s = D.s;
      // Comic-Wörter
      D.pops = D.pops.filter(p => {
        p.k += dt; const a = clamp(1.4 - p.k, 0, 1);
        ctx.globalAlpha = a; ctx.font = `900 ${18 * s + 6}px "Impact", system-ui`; ctx.textAlign = 'center';
        ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.strokeText(p.txt, p.x, p.y - p.k * 20); ctx.fillStyle = '#ff7a00'; ctx.fillText(p.txt, p.x, p.y - p.k * 20);
        ctx.textAlign = 'left'; ctx.globalAlpha = 1; return p.k < 1.4;
      });
    },
    resize(S) { this.init(S); }
  });

  // =====================================================================
  // DINO-ZEIT – Langhälse fressen Blätter von den Bäumen, kleine Dinos
  // grasen, Flugsaurier ziehen vorbei. Ab und zu stapft ein T-Rex durch:
  // jeder Schritt lässt den Bildschirm wackeln, alle anderen laufen weg
  // oder verstecken sich im Gebüsch.
  // =====================================================================
  // v24: Langhals und Triceratops neu gezeichnet (Farbverläufe, Bauch, Zehen, Glanz, Augen mit Lichtpunkt)
  function tube(ctx, pts, w0, w1) {   // gefüllter Schlauch entlang einer Mittellinie (Hals, Schwanz)
    const L = [], R = [], n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, wd = lerp(w0, w1, i / (n - 1)) / 2;
      L.push([pts[i][0] - dy / d * wd, pts[i][1] + dx / d * wd]); R.push([pts[i][0] + dy / d * wd, pts[i][1] - dx / d * wd]);
    }
    ctx.beginPath(); L.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); for (let i = n - 1; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]); ctx.closePath();
  }
  function qpts(x0, y0, cx, cy, x1, y1, n) { const o = []; for (let i = 0; i <= n; i++) { const k = i / n, u = 1 - k; o.push([u * u * x0 + 2 * u * k * cx + k * k * x1, u * u * y0 + 2 * u * k * cy + k * k * y1]); } return o; }
  function dinoEye(ctx, x, y, r, happy) {
    if (happy) { ctx.strokeStyle = '#1a1a10'; ctx.lineWidth = r * 0.55; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, y + r * 0.4, r, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); ctx.fillStyle = 'rgba(255,120,140,.45)'; ctx.beginPath(); ctx.ellipse(x + r * 0.4, y + r * 2.2, r * 1.5, r * 0.9, 0, 0, TAU); ctx.fill(); return; }
    ctx.fillStyle = '#fffbe8'; ctx.beginPath(); ctx.ellipse(x, y, r * 1.15, r, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2a1a0a'; ctx.beginPath(); ctx.arc(x + r * 0.3, y, r * 0.7, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + r * 0.05, y - r * 0.3, r * 0.28, 0, TAU); ctx.fill();
  }
  function pillarLeg(ctx, x, a, h, wd, col, toe) {
    ctx.save(); ctx.translate(x, -h); ctx.rotate(a);
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-wd / 2, 0); ctx.quadraticCurveTo(-wd * 0.62, h * 0.55, -wd * 0.48, h); ctx.lineTo(wd * 0.5, h); ctx.quadraticCurveTo(wd * 0.6, h * 0.5, wd / 2, 0); ctx.fill();
    ctx.fillStyle = toe; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(-wd * 0.3 + k * wd * 0.3, h - 1, wd * 0.13, wd * 0.1, 0, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  function brachio(ctx, d, t) {
    const s = d.s, happy = d.happy > 0;
    ctx.save(); ctx.translate(d.x, d.y); ctx.scale(d.dir * s, s);
    const walk = d.mode === 'walk' || d.mode === 'flee' || d.mode === 'back' ? Math.sin(d.ph) : 0, wag = Math.sin(t * (happy ? 7 : 2)) * (happy ? 14 : 6);
    // Schatten
    ctx.fillStyle = 'rgba(40,30,10,.2)'; ctx.beginPath(); ctx.ellipse(0, 2, 110, 9, 0, 0, TAU); ctx.fill();
    // hintere Beine (dunkler, dahinter)
    pillarLeg(ctx, -44, walk * 0.18, 52, 22, d.dark, '#e8dcc0'); pillarLeg(ctx, 34, -walk * 0.18, 52, 22, d.dark, '#e8dcc0');
    // Schwanz
    const tail = qpts(-60, -70, -130, -60 + wag * 0.3, -185, -24 + wag, 12);
    ctx.fillStyle = d.col; tube(ctx, tail, 34, 3); ctx.fill();
    // Hals (geht zum Baum hoch, wenn er frisst; beim Streicheln neigt er sich herunter)
    const nx = 58 + d.neck * 26 + (happy ? 30 : 0), ny = -178 - d.neck * 92 + (happy ? 60 : 0) + Math.sin(t * 1.3) * 4;
    const neck = qpts(42, -82, 86, -120 - d.neck * 30, nx, ny, 14);
    const ng = ctx.createLinearGradient(0, ny, 0, -60); ng.addColorStop(0, d.col); ng.addColorStop(1, d.dark);
    ctx.fillStyle = d.col; tube(ctx, neck, 40, 20); ctx.fill();
    ctx.fillStyle = d.belly || 'rgba(255,245,210,.55)'; ctx.globalAlpha = 0.45; tube(ctx, neck.map(([x, y]) => [x + 7, y + 3]), 16, 7); ctx.fill(); ctx.globalAlpha = 1;
    // Körper
    const bg = ctx.createLinearGradient(0, -108, 0, -30); bg.addColorStop(0, d.dark); bg.addColorStop(0.45, d.col); bg.addColorStop(1, d.belly || '#e8e0b8');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(-4, -68, 76, 40, -0.08, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.beginPath(); ctx.ellipse(-10, -92, 46, 8, -0.1, 0, TAU); ctx.fill();
    // Flecken
    ctx.fillStyle = d.dark; ctx.globalAlpha = 0.38; [[-30, -86, 9], [-4, -94, 7], [22, -84, 8], [-52, -74, 6], [44, -76, 5], [4, -78, 4]].forEach(([x, y, r2]) => { ctx.beginPath(); ctx.ellipse(x, y, r2 * 1.3, r2, 0, 0, TAU); ctx.fill(); }); ctx.globalAlpha = 1;
    // Kopf
    ctx.save(); ctx.translate(nx, ny); ctx.rotate(happy ? 0.35 : 0.1);
    const hg = ctx.createLinearGradient(0, -18, 0, 14); hg.addColorStop(0, d.dark); hg.addColorStop(0.5, d.col); hg.addColorStop(1, d.belly || '#e8e0b8');
    ctx.fillStyle = hg; ctx.beginPath(); ctx.moveTo(-10, -12); ctx.bezierCurveTo(4, -24, 26, -22, 34, -10); ctx.quadraticCurveTo(44, -4, 42, 4); ctx.quadraticCurveTo(28, 14, 4, 12); ctx.quadraticCurveTo(-14, 8, -10, -12); ctx.fill();
    ctx.strokeStyle = 'rgba(30,30,10,.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(16, 6); ctx.quadraticCurveTo(30, 8, 40, 3); ctx.stroke();   // Mund (lächelt)
    ctx.fillStyle = 'rgba(30,30,10,.6)'; ctx.beginPath(); ctx.arc(36, -7, 1.8, 0, TAU); ctx.fill();   // Nasenloch
    dinoEye(ctx, 14, -8, 4.2, happy);
    if (d.chew) { ctx.fillStyle = '#4a9a3a'; ctx.beginPath(); ctx.ellipse(44, 6 + Math.sin(t * 10) * 2, 7, 3.4, 0.3, 0, TAU); ctx.fill(); }
    ctx.restore();
    // vordere Beine
    pillarLeg(ctx, -34, -walk * 0.18, 54, 24, d.col, '#f2ead2'); pillarLeg(ctx, 44, walk * 0.18, 54, 24, d.col, '#f2ead2');
    ctx.restore();
  }
  function trike(ctx, d, t) {
    const s = d.s, happy = d.happy > 0;
    ctx.save(); ctx.translate(d.x, d.y); ctx.scale(d.dir * s, s);
    const walk = ['walk', 'flee', 'back', 'wander'].includes(d.mode) ? Math.sin(d.ph) : 0, wag = Math.sin(t * (happy ? 9 : 2.5)) * (happy ? 8 : 3);
    if (d.mode === 'sleep') { ctx.translate(0, 8); ctx.scale(1, 0.9); }
    ctx.fillStyle = 'rgba(40,30,10,.2)'; ctx.beginPath(); ctx.ellipse(0, 2, 56, 6, 0, 0, TAU); ctx.fill();
    pillarLeg(ctx, -24, walk * 0.3, 26, 13, d.dark, '#e8dcc0'); pillarLeg(ctx, 16, -walk * 0.3, 26, 13, d.dark, '#e8dcc0');
    ctx.fillStyle = d.col; tube(ctx, qpts(-28, -34, -56, -28 + wag * 0.4, -78, -12 + wag, 8), 20, 2); ctx.fill();
    const bg = ctx.createLinearGradient(0, -54, 0, -12); bg.addColorStop(0, d.dark); bg.addColorStop(0.5, d.col); bg.addColorStop(1, d.belly || '#f0e2c0');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(-4, -32, 38, 21, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.beginPath(); ctx.ellipse(-8, -46, 22, 4, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = d.dark; ctx.globalAlpha = 0.3; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.ellipse(-28 + k * 12, -44 + (k % 2) * 4, 4, 2.6, 0, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
    const hy = d.mode === 'eat' && !happy ? 8 + Math.sin(t * 6) * 2 : happy ? -4 + Math.sin(t * 8) * 2 : 0;
    ctx.save(); ctx.translate(30, -36 + hy);
    // Nackenschild mit Rand und Punkten
    ctx.fillStyle = d.dark; ctx.beginPath(); ctx.ellipse(-8, -8, 20, 24, -0.45, 0, TAU); ctx.fill();
    ctx.fillStyle = d.frill; ctx.beginPath(); ctx.ellipse(-7, -7, 16.5, 20.5, -0.45, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; for (let k = 0; k < 6; k++) { const a = -2.6 + k * 0.5; ctx.beginPath(); ctx.arc(-7 + Math.cos(a) * 15, -7 + Math.sin(a) * 18, 2.2, 0, TAU); ctx.fill(); }
    // Kopf
    const hg = ctx.createLinearGradient(0, -8, 0, 16); hg.addColorStop(0, d.col); hg.addColorStop(1, d.belly || '#f0e2c0');
    ctx.fillStyle = hg; ctx.beginPath(); ctx.moveTo(-6, -4); ctx.quadraticCurveTo(10, -12, 24, -4); ctx.quadraticCurveTo(34, 2, 30, 10); ctx.quadraticCurveTo(16, 16, 0, 12); ctx.quadraticCurveTo(-8, 6, -6, -4); ctx.fill();
    ctx.fillStyle = '#8a6a4a'; ctx.beginPath(); ctx.moveTo(26, 0); ctx.quadraticCurveTo(38, 4, 32, 12); ctx.lineTo(26, 9); ctx.fill();   // Schnabel
    ctx.fillStyle = '#f4ecd8'; ctx.strokeStyle = 'rgba(90,70,40,.5)'; ctx.lineWidth = 1;
    [[2, -6, 22, -22, 6, -3], [12, -6, 30, -20, 15, -3], [24, -2, 32, -10, 27, 0]].forEach(([x0, y0, x1, y1, x2, y2]) => { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2 - 2, (y0 + y1) / 2 - 3, x1, y1); ctx.lineTo(x2, y2); ctx.closePath(); ctx.fill(); ctx.stroke(); });
    dinoEye(ctx, 8, 0, 3, happy);
    if (happy) { ctx.strokeStyle = 'rgba(40,30,10,.6)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(20, 6, 5, 0.2, Math.PI - 0.6); ctx.stroke(); }
    ctx.restore();
    pillarLeg(ctx, -18, -walk * 0.3, 26, 14, d.col, '#f2ead2'); pillarLeg(ctx, 20, walk * 0.3, 26, 14, d.col, '#f2ead2');
    ctx.restore();
    if (d.mode === 'sleep') zzz(ctx, d.x + d.dir * 30 * s, d.y - 60 * s, t, s);
  }
  // v23: neuer, schönerer T-Rex – waagerechte Haltung, kräftige Oberschenkel, großer Schädel mit
  // Augenwulst, Zähnen und beweglichem Unterkiefer, winzige Ärmchen, Farbverlauf und Rückenstreifen.
  const REX = { dark: '#3d4a22', mid: '#66783a', light: '#9aa75e', belly: '#d8cf98', stripe: 'rgba(40,50,20,.45)', claw: '#f2ead2' };
  function rexLeg(ctx, x, y, a, far) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    const c = far ? REX.dark : REX.mid;
    ctx.fillStyle = c; ctx.strokeStyle = c; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.ellipse(2, 18, 30, 44, 0.18, 0, TAU); ctx.fill();          // Oberschenkel
    ctx.save(); ctx.translate(12, 54); ctx.rotate(-a * 0.7);                        // Unterschenkel bleibt eher senkrecht
    ctx.lineWidth = 20; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-12, 34); ctx.stroke();
    ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(-12, 34); ctx.lineTo(-2, 52); ctx.stroke();
    ctx.lineWidth = 7; for (const [dx, dy] of [[24, 3], [18, 6], [10, 7]]) { ctx.beginPath(); ctx.moveTo(-2, 52); ctx.lineTo(-2 + dx, 52 + dy); ctx.stroke(); }
    ctx.fillStyle = REX.claw; for (const [dx, dy] of [[24, 3], [18, 6], [10, 7]]) { ctx.beginPath(); ctx.moveTo(-2 + dx, 49 + dy); ctx.lineTo(-2 + dx + 8, 53 + dy); ctx.lineTo(-2 + dx, 56 + dy); ctx.fill(); }
    ctx.restore();
    if (!far) { ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.ellipse(-6, 6, 12, 28, 0.2, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  function trex(ctx, r, t) {
    const s = r.s, st = Math.sin(r.ph), lift = Math.max(0, st);
    const bob = Math.abs(Math.cos(r.ph)) * 4;
    // Schatten
    ctx.save(); ctx.translate(r.x, r.y); ctx.scale(s, s); ctx.fillStyle = 'rgba(40,30,10,.22)'; ctx.beginPath(); ctx.ellipse(0, 2, 170, 12, 0, 0, TAU); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(r.x, r.y - bob * s); ctx.scale(r.dir * s, s);
    const tw = Math.sin(t * 2.4) * 10, roar = r.roar > 0 ? Math.min(1, r.roar * 2) : 0;
    rexLeg(ctx, -30, -118, -st * 0.42, true);                                       // hinteres Bein
    // Körper + Schwanz als eine Silhouette
    const body = new Path2D();
    body.moveTo(-250, -112 + tw);
    body.quadraticCurveTo(-150, -128 + tw * 0.4, -64, -146);
    body.bezierCurveTo(-20, -168, 50, -168, 92, -152);
    body.quadraticCurveTo(114, -146, 124, -136);
    body.lineTo(124, -112);
    body.bezierCurveTo(106, -94, 70, -84, 28, -84);
    body.bezierCurveTo(-12, -84, -46, -94, -74, -110);
    body.quadraticCurveTo(-160, -106 + tw * 0.4, -250, -112 + tw);
    const g = ctx.createLinearGradient(0, -170, 0, -84); g.addColorStop(0, REX.dark); g.addColorStop(0.55, REX.mid); g.addColorStop(1, REX.light);
    ctx.fillStyle = g; ctx.fill(body);
    ctx.save(); ctx.clip(body);
    ctx.fillStyle = REX.belly; ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.ellipse(40, -80, 92, 18, -0.05, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    ctx.fillStyle = REX.stripe;                                                     // Rückenstreifen
    for (let k = 0; k < 11; k++) { const x = -200 + k * 30, y = k < 5 ? -128 + (k - 5) * -1.5 : -160 + Math.abs(k - 7) * 4; ctx.beginPath(); ctx.moveTo(x, y - 14); ctx.lineTo(x + 12, y - 14); ctx.lineTo(x + 2, y + 16); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,.07)'; for (let k = 0; k < 40; k++) { ctx.beginPath(); ctx.arc(-180 + (k * 53) % 300, -150 + (k * 29) % 60, 3, 0, TAU); ctx.fill(); }   // Schuppen
    ctx.restore();
    // Ärmchen
    ctx.strokeStyle = REX.mid; ctx.lineCap = 'round'; ctx.lineWidth = 8;
    const arm = Math.sin(t * 3) * 0.15;
    ctx.beginPath(); ctx.moveTo(100, -112); ctx.lineTo(112, -100 + arm * 10); ctx.lineTo(122, -104 + arm * 10); ctx.stroke();
    ctx.strokeStyle = REX.claw; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(122, -104 + arm * 10); ctx.lineTo(127, -100 + arm * 10); ctx.moveTo(121, -104 + arm * 10); ctx.lineTo(125, -97 + arm * 10); ctx.stroke();
    // Kopf
    ctx.save(); ctx.translate(116, -146); ctx.rotate(-roar * 0.18 + Math.sin(r.ph * 2) * 0.02);
    const jaw = 0.06 + roar * 0.5;
    // Maulhöhle
    if (jaw > 0.1) { ctx.fillStyle = '#6a1a1a'; ctx.beginPath(); ctx.moveTo(-2, 10); ctx.lineTo(86, 8); ctx.lineTo(80, 8 + jaw * 70); ctx.closePath(); ctx.fill(); }
    // Unterkiefer
    ctx.save(); ctx.translate(-4, 10); ctx.rotate(jaw);
    const lj = ctx.createLinearGradient(0, 0, 0, 22); lj.addColorStop(0, REX.mid); lj.addColorStop(1, REX.belly);
    ctx.fillStyle = lj; ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(84, -2); ctx.quadraticCurveTo(84, 10, 74, 14); ctx.quadraticCurveTo(30, 24, 0, 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = REX.claw; for (let x = 14; x < 80; x += 9) { ctx.beginPath(); ctx.moveTo(x, -2); ctx.lineTo(x + 3, -9); ctx.lineTo(x + 6, -2); ctx.fill(); }
    ctx.restore();
    // Schädel
    const sk = new Path2D();
    sk.moveTo(-18, -6); sk.bezierCurveTo(-8, -34, 30, -38, 52, -30); sk.quadraticCurveTo(80, -26, 92, -12);
    sk.quadraticCurveTo(96, 2, 88, 10); sk.lineTo(4, 12); sk.quadraticCurveTo(-14, 14, -22, 6); sk.closePath();
    const hg = ctx.createLinearGradient(0, -36, 0, 12); hg.addColorStop(0, REX.dark); hg.addColorStop(0.6, REX.mid); hg.addColorStop(1, REX.light);
    ctx.fillStyle = hg; ctx.fill(sk);
    ctx.fillStyle = REX.claw; for (let x = 18; x < 86; x += 8) { const L = x < 40 ? 9 : 7; ctx.beginPath(); ctx.moveTo(x, 10); ctx.lineTo(x + 3, 10 + L); ctx.lineTo(x + 6, 10); ctx.fill(); }
    ctx.strokeStyle = 'rgba(30,36,14,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(6, 11); ctx.quadraticCurveTo(46, 14, 88, 9); ctx.stroke();   // Lippe
    ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.ellipse(46, -24, 30, 5, -0.05, 0, TAU); ctx.fill();               // Glanz
    ctx.fillStyle = 'rgba(30,36,14,.35)'; ctx.beginPath(); ctx.ellipse(4, 0, 14, 9, 0, 0, TAU); ctx.fill();                          // Wangenmuskel
    // Auge mit Wulst
    if (r.happy > 0) dinoEye(ctx, 30, -15, 5, true); else {
    ctx.fillStyle = '#1a1a10'; ctx.beginPath(); ctx.ellipse(30, -15, 7, 5.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffcf3a'; ctx.beginPath(); ctx.ellipse(31, -15, 5, 4.2, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.ellipse(32, -15, 1.4, 3.8, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(30, -17, 1.2, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = REX.dark; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(20, -24); ctx.quadraticCurveTo(32, -27, 42, -22); ctx.stroke();
    ctx.fillStyle = '#1a1a10'; ctx.beginPath(); ctx.ellipse(84, -12, 3, 1.8, 0.3, 0, TAU); ctx.fill();                               // Nasenloch
    ctx.restore();
    rexLeg(ctx, -10, -112, st * 0.42, false);                                       // vorderes Bein
    ctx.restore();
    return lift;
  }
  // v2.0: Stegosaurus mit Rückenplatten und Schwanzstacheln
  function stego(ctx, d, t) {
    const s = d.s, happy = d.happy > 0, walk = ['walk', 'flee', 'back', 'wander'].includes(d.mode) ? Math.sin(d.ph) : 0;
    ctx.save(); ctx.translate(d.x, d.y); ctx.scale(d.dir * s, s);
    ctx.fillStyle = 'rgba(40,30,10,.2)'; ctx.beginPath(); ctx.ellipse(0, 2, 70, 7, 0, 0, TAU); ctx.fill();
    pillarLeg(ctx, -30, walk * 0.25, 34, 15, d.dark, '#e8dcc0'); pillarLeg(ctx, 22, -walk * 0.25, 28, 13, d.dark, '#e8dcc0');
    const wag = Math.sin(t * (happy ? 7 : 1.8)) * (happy ? 8 : 4);
    const tail = qpts(-44, -44, -80, -40 + wag * 0.3, -112, -26 + wag, 10);
    ctx.fillStyle = d.col; tube(ctx, tail, 24, 3); ctx.fill();
    ctx.fillStyle = '#efe4c8'; const tp = tail[tail.length - 1];
    for (const [dx, dy] of [[-4, -10], [2, -12], [-6, 6], [0, 8]]) { ctx.beginPath(); ctx.moveTo(tp[0] + 6, tp[1]); ctx.lineTo(tp[0] + dx - 10, tp[1] + dy * 1.4); ctx.lineTo(tp[0] + 12, tp[1] + 2); ctx.fill(); }
    // Rückenplatten
    for (let k = 0; k < 9; k++) { const x = -48 + k * 11, hh = 18 + Math.sin(k / 8 * Math.PI) * 18, y = -62 - Math.sin((k + 0.5) / 9 * Math.PI) * 14;
      ctx.fillStyle = k % 2 ? d.plate : d.dark; ctx.beginPath(); ctx.moveTo(x - 7, y + 8); ctx.quadraticCurveTo(x - 6, y - hh * 0.7, x, y - hh); ctx.quadraticCurveTo(x + 6, y - hh * 0.7, x + 7, y + 8); ctx.fill(); }
    const bg = ctx.createLinearGradient(0, -78, 0, -18); bg.addColorStop(0, d.dark); bg.addColorStop(0.5, d.col); bg.addColorStop(1, d.belly);
    ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(-56, -36); ctx.bezierCurveTo(-50, -84, 30, -86, 48, -42); ctx.quadraticCurveTo(40, -20, 0, -20); ctx.quadraticCurveTo(-46, -20, -56, -36); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.ellipse(-8, -64, 26, 5, -0.1, 0, TAU); ctx.fill();
    const down = d.mode === 'eat' && !happy ? 10 + Math.sin(t * 5) * 2 : 0;
    ctx.save(); ctx.translate(46, -36 + down);
    ctx.fillStyle = d.col; ctx.beginPath(); ctx.moveTo(-6, -8); ctx.quadraticCurveTo(10, -14, 22, -6); ctx.quadraticCurveTo(28, 2, 20, 6); ctx.quadraticCurveTo(4, 8, -6, 4); ctx.fill();
    dinoEye(ctx, 8, -4, 2.6, happy); ctx.restore();
    pillarLeg(ctx, -22, -walk * 0.25, 34, 16, d.col, '#f2ead2'); pillarLeg(ctx, 30, walk * 0.25, 28, 14, d.col, '#f2ead2');
    ctx.restore();
    if (d.mode === 'sleep') zzz(ctx, d.x + d.dir * 40 * s, d.y - 70 * s, t, s);
  }
  // kleine, flinke Dinos (Compsognathus) – jagen sich gegenseitig
  function comp(ctx, d, t) {
    const s = d.s, run = d.run ? Math.sin(d.ph) : 0, hop = d.run ? Math.abs(Math.sin(d.ph)) * 4 : 0;
    ctx.save(); ctx.translate(d.x, d.y - hop * s); ctx.scale(d.dir * s, s);
    ctx.fillStyle = 'rgba(40,30,10,.18)'; ctx.beginPath(); ctx.ellipse(0, 2 + hop, 20, 3, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = d.dark; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-2, -16); ctx.lineTo(-2 + run * 7, 0); ctx.moveTo(2, -16); ctx.lineTo(2 - run * 7, 0); ctx.stroke();
    ctx.fillStyle = d.col; tube(ctx, qpts(-6, -20, -24, -24 + Math.sin(t * 6) * 2, -38, -18, 6), 10, 1); ctx.fill();
    ctx.beginPath(); ctx.ellipse(2, -22, 13, 8, -0.15, 0, TAU); ctx.fill();
    tube(ctx, qpts(10, -26, 16, -34, 20, -38, 4), 7, 5); ctx.fill();
    ctx.beginPath(); ctx.ellipse(24, -40, 8, 5, 0.1, 0, TAU); ctx.fill();
    ctx.fillStyle = d.belly; ctx.beginPath(); ctx.ellipse(4, -18, 8, 3.5, -0.1, 0, TAU); ctx.fill();
    dinoEye(ctx, 25, -42, 1.8, d.happy > 0);
    ctx.restore();
  }
  function zzz(ctx, x, y, t, s) { ctx.fillStyle = 'rgba(60,60,90,.7)'; ctx.font = `700 ${Math.round(12 * s + 6)}px system-ui`; for (let k = 0; k < 3; k++) { const f = (t * 0.5 + k / 3) % 1; ctx.globalAlpha = Math.sin(f * Math.PI); ctx.fillText('z', x + f * 20 * s, y - f * 40 * s); } ctx.globalAlpha = 1; }
  function fern(g, x, y, s, col) {
    g.strokeStyle = col; g.lineWidth = 2;
    for (let k = -3; k <= 3; k++) { const a = -Math.PI / 2 + k * 0.32; g.beginPath(); g.moveTo(x, y); const ex = x + Math.cos(a) * 60 * s, ey = y + Math.sin(a) * 60 * s; g.quadraticCurveTo(x + Math.cos(a) * 30 * s, y + Math.sin(a) * 45 * s, ex, ey); g.stroke();
      for (let i = 1; i < 8; i++) { const px = lerp(x, ex, i / 8), py = lerp(y, ey, i / 8) - Math.sin(i / 8 * Math.PI) * 10 * s; g.beginPath(); g.moveTo(px, py); g.lineTo(px - 7 * s, py - 4 * s); g.moveTo(px, py); g.lineTo(px + 7 * s, py - 4 * s); g.stroke(); } }
  }
  BG.register('dino', {
    replace: true, noFX: true, fps: 30,
    init(S) {
      const s = clamp(S.h / 900, 0.5, 1.05), gy = S.h * 0.88;
      S.data.s = s; S.data.gy = gy;
      S.data.trees = [0.18, 0.5, 0.82].map((k, i) => ({ x: k * S.w, leaves: 1, h: (260 + i * 30) * s, regrow: 0 }));
      S.data.dinos = [
        { kind: 'b', x: S.data.trees[0].x - 120 * s, y: gy, s: s * 0.9, dir: 1, col: '#7aa86a', dark: '#4f7a44', belly: '#d8e0a8', neck: 0, ph: 0, mode: 'walk', tree: 0, v: 18 },
        { kind: 'b', x: S.data.trees[2].x + 160 * s, y: gy + 10, s: s * 0.8, dir: -1, col: '#8a9ac8', dark: '#5a6898', belly: '#dfe2f2', neck: 0, ph: 1, mode: 'walk', tree: 2, v: 16 },
        { kind: 't', x: S.w * 0.35, y: gy + 22, s: s * 1, dir: 1, col: '#d48a4a', dark: '#9a5a2a', belly: '#f2d8a8', frill: '#e8b04a', ph: 0, mode: 'eat', v: 30, home: S.w * 0.35 },
        { kind: 't', x: S.w * 0.65, y: gy + 26, s: s * 0.85, dir: -1, col: '#c86a7a', dark: '#8a3a4a', belly: '#f6d2d6', frill: '#ff9ab0', ph: 2, mode: 'stand', v: 34, home: S.w * 0.65, lazy: true },
        // v2.0: weiter hinten ein Stegosaurus, vorn ein Rudel kleiner Flitzer
        { kind: 's', x: S.w * 0.44, y: gy - 22, s: s * 0.72, dir: -1, col: '#a8a050', dark: '#6e6a2e', belly: '#e8e2b0', plate: '#d86a3a', ph: 0, mode: 'eat', v: 20, home: S.w * 0.44 },
        { kind: 's', x: S.w * 0.92, y: gy - 14, s: s * 0.62, dir: -1, col: '#7a9aa8', dark: '#4a6a78', belly: '#dde8ea', plate: '#c84a6a', ph: 1, mode: 'stand', v: 18, home: S.w * 0.92, lazy: true },
        ...[0, 1, 2].map(i => ({ kind: 'c', x: S.w * (0.22 + i * 0.05), y: gy + 44 + i * 4, s: s * (0.9 + i * 0.06), dir: 1, col: ['#6aa84a', '#8ab84a', '#5a9a6a'][i], dark: '#3a6a2a', belly: '#e8f0c0', ph: i, mode: 'play', v: 120, home: S.w * 0.25, run: false, tx: S.w * 0.25 }))
      ];
      // ferne Herde auf den Hügeln (Tiefe)
      S.data.herd = Array.from({ length: 4 }, (_, i) => ({ kind: 'b', x: S.w * (0.1 + i * 0.12), y: S.h * 0.69 + i * 3, s: s * (0.2 + i * 0.015), dir: 1, col: '#9cb08e', dark: '#86997a', belly: '#b8c8a8', neck: 0.2, ph: i * 1.3, mode: 'walk', v: 6 }));
      S.data.erupt = 0; S.data.eNext = rnd(50, 90); S.data.lavaP = []; S.data.flows = 0;
      S.data.ptero = []; S.data.pNext = 3; S.data.rex = null; S.data.rNext = rnd(45, 70); S.data.bits = []; S.data.hearts = [];
    },
    // v24: Streicheln – Klick oder mit gedrückter Maus über einen Dino streichen = Herzchen
    dinoAt(S, x, y) {
      const D = S.data, R = D.rex;
      if (R && Math.abs(x - (R.x + R.dir * 20 * R.s)) < 150 * R.s && y > R.y - 220 * R.s && y < R.y) return R;
      return D.dinos.filter(d => d.x > -100 && d.x < S.w + 100 && !(d.hide > 0.5)).find(d => d.kind === 'b'
        ? (Math.abs(x - d.x) < 95 * d.s && y > d.y - 120 * d.s && y < d.y) || (Math.hypot(x - (d.x + d.dir * (60 + d.neck * 26) * d.s), y - (d.y - (178 + d.neck * 92) * d.s)) < 50 * d.s)
        : d.kind === 'c' ? Math.abs(x - d.x) < 30 * d.s && y > d.y - 50 * d.s && y < d.y + 4
        : Math.abs(x - d.x) < (d.kind === 's' ? 80 : 60) * d.s && y > d.y - (d.kind === 's' ? 100 : 75) * d.s && y < d.y);
    },
    pet(S, d, x, y) {
      const D = S.data, first = !(d.happy > 0); d.happy = 2.2;
      if (Math.random() < (first ? 1 : 0.35)) D.hearts.push({ x: x + rnd(-14, 6), y: y - 10, k: 0, p: rnd(0, 6), sz: Math.round(rnd(16, 26)), c: pick(['❤️', '💕', '💗', '💖']) });
      if (first) { const sn = snd(); if (sn && sn.tone) [660, 880].forEach((f, i) => sn.tone({ freq: d === D.rex ? f / 3 : f, dur: 0.15, type: 'sine', vol: 0.05, at: sn.now ? sn.now() + i * 0.1 : undefined })); }
    },
    pointer(S, type, p) {
      const D = S.data;
      if (type === 'move' && S.mouse.down) { const d = this.dinoAt(S, p.x, p.y); if (d) this.pet(S, d, p.x, p.y); return; }
      if (type !== 'down' || !p.bg) return;
      const d = this.dinoAt(S, p.x, p.y);
      if (d) { this.pet(S, d, p.x, p.y); for (let i = 0; i < 3; i++) D.hearts.push({ x: p.x + rnd(-20, 20), y: p.y - rnd(0, 20), k: rnd(0, 0.3), p: rnd(0, 6), sz: Math.round(rnd(14, 24)), c: '❤️' }); return true; }
      if (!D.rex && p.y > S.h * 0.5 && D.rNext > 20) { D.rNext = Math.min(D.rNext, 3); return true; }
    },
    cursor(S, x, y) { return this.dinoAt(S, x, y) ? 'grab' : ''; },
    draw(S) {
      const { ctx, w, h, t, dt } = S, D = S.data, s = D.s, gy = D.gy;
      fillSky(S, ['#ffcf8a', '#ffe7b8', '#e8f4d0']);
      const bg = S.cache('bg', w, h, g => {
        g.fillStyle = 'rgba(255,240,200,.8)'; g.beginPath(); g.arc(w * 0.8, h * 0.2, 60, 0, TAU); g.fill();
        // Vulkan in der Ferne
        g.fillStyle = '#b89a7a'; g.beginPath(); g.moveTo(w * 0.55, h * 0.62); g.lineTo(w * 0.66, h * 0.32); g.lineTo(w * 0.7, h * 0.32); g.lineTo(w * 0.83, h * 0.62); g.fill();
        g.fillStyle = '#a0b880'; ridge(g, w, h * 0.66, h * 0.12, 2); g.fill();
        g.fillStyle = '#7ea85a'; ridge(g, w, h * 0.76, h * 0.08, 6); g.fill();
        g.fillStyle = '#6a9a48'; g.fillRect(0, gy - 30, w, h);
        const r = seeded(5); for (let i = 0; i < 10; i++) fern(g, r() * w, gy + 30 + r() * 20, 0.6 + r() * 0.4, '#3f7a34');
      });
      ctx.drawImage(bg, 0, 0, w, h);
      // ferne Herde zieht langsam über die Hügel
      ctx.save(); ctx.globalAlpha = 0.75;
      for (const d of D.herd) { d.x += d.v * dt; d.ph += dt * 1.2; if (d.x > w + 80) d.x = -80; brachio(ctx, d, t); }
      ctx.restore();
      // v2.0: der Vulkan bricht ab und zu aus (nicht zu oft)
      const vx = w * 0.68, vy = h * 0.32;
      D.eNext -= dt;
      if (D.eNext < 0 && !D.erupt) { D.erupt = 7; D.eNext = rnd(90, 160); BG.shake(2, 500); const sn = snd(); if (sn && sn.noise) sn.noise({ dur: 2, vol: 0.18, bus: 'sfx', lowpass: 160 }); for (const d of D.dinos) if (d.mode === 'stand' || d.mode === 'eat') d.look = 3; }
      if (D.erupt > 0) {
        D.erupt = Math.max(0, D.erupt - dt); const e = D.erupt / 7;
        D.flows = Math.min(1, D.flows + dt * 0.4);
        if (e > 0.3) for (let i = 0; i < 2; i++) if (Math.random() < 0.6) D.lavaP.push({ x: vx + rnd(-8, 8), y: vy, vx: rnd(-90, 90), vy: -rnd(120, 300), a: 1, s: rnd(2, 4.5) });
        if (Math.random() < 0.4) D.lavaP.push({ smoke: true, x: vx + rnd(-10, 10), y: vy - 10, vx: rnd(-10, 20), vy: -rnd(40, 80), a: 0.5, s: rnd(20, 34) });
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 * Math.sin(Math.min(1, e * 1.4) * Math.PI); ctx.drawImage(glow('rgba(255,120,40,.9)', 128), vx - 90, vy - 70, 180, 140); ctx.restore();
      } else D.flows = Math.max(0, D.flows - dt * 0.03);
      if (D.flows > 0.01) { ctx.save(); ctx.strokeStyle = `rgba(255,${Math.round(90 + 60 * D.flows)},30,${0.85 * D.flows})`; ctx.lineWidth = 3; ctx.lineCap = 'round';
        for (const [dx, len] of [[-0.3, 0.7], [0.2, 0.9], [0.5, 0.55]]) { ctx.beginPath(); ctx.moveTo(vx + dx * 10, vy + 2); for (let k = 1; k <= 8; k++) { const f = k / 8 * len * Math.min(1, D.flows * 1.4); ctx.lineTo(vx + dx * 10 + dx * f * w * 0.1 + Math.sin(k * 1.7 + dx * 9) * 4, vy + f * h * 0.24); } ctx.stroke(); }
        ctx.restore(); }
      D.lavaP = D.lavaP.filter(q => { q.x += q.vx * dt; q.y += q.vy * dt;
        if (q.smoke) { q.s += 18 * dt; q.a -= dt * 0.07; if (q.a <= 0) return false; ctx.globalAlpha = q.a; ctx.drawImage(glow('rgba(70,60,60,.9)', 64), q.x - q.s, q.y - q.s, q.s * 2, q.s * 2); ctx.globalAlpha = 1; return true; }
        q.vy += 320 * dt; q.a -= dt * 0.5; if (q.a <= 0 || q.y > h * 0.62) return false; ctx.fillStyle = `rgba(255,${Math.round(140 + q.a * 80)},60,${q.a})`; ctx.beginPath(); ctx.arc(q.x, q.y, q.s, 0, TAU); ctx.fill(); return true; });
      // Rauch des Vulkans
      ctx.globalAlpha = 0.35; for (let i = 0; i < 5; i++) { const k = ((t * 0.05 + i / 5) % 1); ctx.drawImage(glow('rgba(140,120,110,.8)', 64), w * 0.68 + k * 60 - 20 - k * 40, h * 0.32 - k * 160 - 20, 40 + k * 80, 40 + k * 80); } ctx.globalAlpha = 1;
      // Flugsaurier
      D.pNext -= dt; if (D.pNext < 0) { D.ptero.push({ x: -60, y: rnd(0.1, 0.3) * h, v: rnd(60, 90), ph: rnd(0, 6), s: rnd(0.6, 1) * s }); D.pNext = rnd(8, 16); }
      ctx.fillStyle = '#6a4a5a';
      D.ptero = D.ptero.filter(p => { p.x += p.v * dt; p.y += Math.sin(t + p.ph) * 0.3; const f = Math.sin(t * 5 + p.ph); ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.s, p.s);
        ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(24, -2); ctx.lineTo(34, -8); ctx.lineTo(22, 4); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-20, -30 * f); ctx.lineTo(10, 0); ctx.fill(); ctx.beginPath(); ctx.moveTo(-4, 2); ctx.lineTo(-14, 26 * f); ctx.lineTo(8, 2); ctx.fill(); ctx.restore(); return p.x < w + 80; });
      // Bäume (Blätter wachsen nach)
      for (const tr of D.trees) {
        tr.regrow -= dt; if (tr.regrow < 0 && tr.leaves < 1) tr.leaves = Math.min(1, tr.leaves + dt * 0.02);
        ctx.fillStyle = '#6a4a2a'; ctx.fillRect(tr.x - 10 * s, gy - tr.h, 20 * s, tr.h);
        for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.42 + Math.sin(t * 0.8 + k) * 0.03; ctx.save(); ctx.translate(tr.x, gy - tr.h); ctx.rotate(a + Math.PI / 2); ctx.fillStyle = k % 2 ? '#3f8a3a' : '#4fa048';
          const L = (70 + 20 * (k % 3)) * s * (0.35 + 0.65 * tr.leaves); ctx.beginPath(); ctx.ellipse(0, -L / 2, 12 * s, L / 2, 0, 0, TAU); ctx.fill(); ctx.restore(); }
      }
      // T-Rex
      D.rNext -= dt;
      if (!D.rex && D.rNext < 0) { const dir = Math.random() < 0.5 ? 1 : -1; D.rex = { x: dir > 0 ? -220 * s : w + 220 * s, y: gy + 16, dir, s: s * 1.15, ph: 0, roar: 0, lastStep: 0, roared: false, happy: 0 }; D.rNext = rnd(80, 130);
        for (const d of D.dinos) { d.mode = 'flee'; d.happy = 0; d.fdir = 0; } }
      const R = D.rex;
      if (R) {
        R.happy = Math.max(0, (R.happy || 0) - dt); if (R.happy <= 0) { R.ph += dt * 3.2; R.x += R.dir * 55 * dt; }
        const stepNow = Math.floor(R.ph / Math.PI);
        if (stepNow !== R.lastStep && R.happy <= 0) { R.lastStep = stepNow; BG.shake(5, 160); const sn = snd(); if (sn && sn.noise) sn.noise({ dur: 0.25, vol: 0.3, bus: 'sfx', lowpass: 140 }); for (let i = 0; i < 6; i++) D.bits.push({ x: R.x + rnd(-30, 30), y: gy + 10, vx: rnd(-40, 40), vy: rnd(-80, -30), a: 1 }); }
        if (!R.roared && R.x > w * 0.4 && R.x < w * 0.6) { R.roared = true; R.roar = 1.2; const sn = snd(); if (sn && sn.noise) sn.noise({ dur: 1, vol: 0.2, bus: 'sfx', lowpass: 500 }); }
        R.roar = Math.max(0, R.roar - dt);
        if ((R.dir > 0 && R.x > w + 260 * s) || (R.dir < 0 && R.x < -260 * s)) { D.rex = null; for (const d of D.dinos) { d.mode = 'back'; } }
      }
      // andere Dinos
      for (const d of D.dinos) {
        if (d.mode === 'flee') {
          // v24: alle Dinos am Boden rennen vom T-Rex weg (in die Richtung, in der er nicht ist)
          if (R && !d.fdir) d.fdir = Math.sign(d.x - R.x) || R.dir;
          if (d.fdir) { d.dir = d.fdir; d.x = clamp(d.x + d.fdir * Math.min(Math.max(d.v * 4, 95), 220) * dt, -240 * s, w + 240 * s); d.ph += dt * (d.kind === 'c' ? 18 : 10); d.run = true; d.neck = Math.max(0, (d.neck || 0) - dt * 2); d.chew = false; }
        } else if (d.mode === 'back') {
          d.hide = Math.max(0, (d.hide || 0) - dt);
          const target = d.kind === 'b' ? D.trees[d.tree].x + (d.tree === 0 ? -110 : 110) * s : d.home;
          if (Math.abs(d.x - target) > 6) { d.dir = Math.sign(target - d.x); d.x += d.dir * Math.min(d.v * 2.5, 140) * dt; d.ph += dt * 5; d.run = true; } else { d.mode = d.kind === 'b' ? 'walk' : d.kind === 'c' ? 'play' : d.lazy ? 'stand' : 'eat'; d.run = false; d.k = 0; }
        } else if (d.kind === 'b') {
          const tr = D.trees[d.tree], tx = tr.x + (d.tree === 0 ? -110 : 110) * s;
          if (d.mode === 'walk') { if (Math.abs(d.x - tx) > 4) { d.dir = Math.sign(tx - d.x); d.x += d.dir * d.v * dt; d.ph += dt * 3; } else { d.mode = 'eat'; d.dir = Math.sign(tr.x - d.x); d.k = 0; } }
          if (d.mode === 'eat') { d.k += dt; d.neck = Math.min(1, d.neck + dt * 0.6); d.chew = d.neck > 0.95 && tr.leaves > 0.2;
            if (d.chew) { tr.leaves = Math.max(0.2, tr.leaves - dt * 0.03); tr.regrow = 6; if (Math.random() < 0.1) D.bits.push({ x: tr.x + rnd(-40, 40) * s, y: gy - tr.h, vx: rnd(-10, 10), vy: 10, a: 1, leaf: true }); }
            if (d.k > 14) { d.mode = 'rest'; d.k = 0; } }
          if (d.mode === 'rest') { d.k += dt; d.neck = Math.max(0, d.neck - dt * 0.4); d.chew = false; if (d.k > 6) { d.mode = 'eat'; d.k = 0; } }
        } else if (d.kind === 'c') {
          // Flitzer jagen sich, bleiben stehen, schnüffeln
          d.k = (d.k || 0) + dt;
          if (!d.run && d.k > rnd(1.5, 4)) { d.run = true; d.k = 0; d.tx = clamp(d.home + rnd(-0.18, 0.18) * w, 40, w - 40); }
          if (d.run) { const dx = d.tx - d.x; if (Math.abs(dx) < 6) { d.run = false; d.k = 0; } else { d.dir = Math.sign(dx); d.x += d.dir * d.v * dt; d.ph += dt * 16; } }
          if (Math.random() < dt * 0.02) d.home = clamp(d.home + rnd(-0.2, 0.2) * w, w * 0.1, w * 0.9);
        } else {
          // Trikes und Stegos: grasen, umherwandern, herumstehen, dösen
          d.k = (d.k || 0) + dt; d.look = Math.max(0, (d.look || 0) - dt);
          if (d.mode === 'wander') { const dx = d.tx - d.x; if (Math.abs(dx) < 4) { d.mode = 'eat'; d.k = 0; } else { d.dir = Math.sign(dx); d.x += d.dir * d.v * dt; d.ph += dt * 4; } }
          else if (d.k > (d.lazy ? 30 : rnd(7, 14))) {
            d.k = 0;
            const r2 = Math.random();
            if (d.lazy) d.mode = r2 < 0.7 ? 'stand' : 'sleep';
            else if (r2 < 0.45) { d.mode = 'wander'; d.tx = clamp(d.home + rnd(-0.12, 0.12) * w, 60, w - 60); }
            else if (r2 < 0.75) d.mode = 'eat';
            else if (r2 < 0.9) d.mode = 'stand';
            else d.mode = 'sleep';
          }
          if (d.mode === 'stand' && Math.random() < dt * 0.15) d.dir *= -1;
          if (d.look > 0) d.dir = Math.sign(vx - d.x) || d.dir;
        }
      }
      for (const d of D.dinos) d.happy = Math.max(0, (d.happy || 0) - dt);
      const all = D.dinos.map(d => ({ d, y: d.y })).concat(R ? [{ d: R, y: R.y, rex: true }] : []).sort((a, b) => a.y - b.y);
      for (const it of all) {
        if (it.rex) { trex(ctx, it.d, t); continue; }
        const d = it.d;
        if (d.x < -300 || d.x > w + 300) continue;
        ctx.save(); if (d.hide) { ctx.translate(0, d.hide * 30 * s); }
        ({ b: brachio, t: trike, s: stego, c: comp })[d.kind](ctx, d, t); ctx.restore();
        if (d.hide > 0.1) { ctx.globalAlpha = 1; for (let k = -1; k <= 1; k++) { ctx.fillStyle = '#3f8a3a'; ctx.beginPath(); ctx.ellipse(d.x + k * 40 * s, d.y - 10, 50 * s, 34 * s * d.hide, 0, Math.PI, TAU); ctx.fill(); } ctx.fillStyle = '#fff'; ctx.font = `${16 * s + 6}px system-ui`; ctx.fillText('👀', d.x - 12, d.y - 34 * s * d.hide); }
      }
      // Herzen vom Streicheln
      D.hearts = D.hearts.filter(q => { q.k += dt; q.y -= 40 * dt; q.x += Math.sin(q.k * 4 + q.p) * 0.6; ctx.globalAlpha = clamp(1.6 - q.k, 0, 1); ctx.font = `${q.sz}px system-ui`; ctx.fillText(q.c, q.x, q.y); ctx.globalAlpha = 1; return q.k < 1.6; });
      // Staub, Blätter
      D.bits = D.bits.filter(b => { b.vy += (b.leaf ? 20 : 200) * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a -= dt * (b.leaf ? 0.3 : 1.2); ctx.globalAlpha = Math.max(0, b.a); ctx.fillStyle = b.leaf ? '#4fa048' : '#a08a6a'; ctx.fillRect(b.x, b.y, b.leaf ? 5 : 3, b.leaf ? 3 : 3); return b.a > 0 && b.y < h; });
      ctx.globalAlpha = 1;
      // Vordergrund-Farne
      const fg = S.cache('fg', w, h, g => { const r = seeded(11); for (let i = 0; i < 8; i++) fern(g, r() * w, h + 10, 1 + r() * 0.6, '#2f6a28'); });
      ctx.drawImage(fg, 0, 0, w, h);
    },
    resize(S) { this.init(S); }
  });

  // =====================================================================
  // STADT BEI NACHT – Lichter gehen an und aus, Züge fahren über die Brücke,
  // alles spiegelt sich im Fluss
  // =====================================================================
  BG.register('citynight', {
    replace: true, noFX: true, fps: 30,
    init(S) {
      const r = seeded(7), w = S.w, h = S.h, river = h * 0.78;
      S.data.river = river;
      S.data.bld = [];
      for (const [layer, hmin, hmax, col] of [[0, 0.18, 0.4, '#1a1f3a'], [1, 0.12, 0.32, '#12162c']]) {
        let x = -20;
        while (x < w + 20) {
          const bw = 40 + r() * 70, bh = h * (hmin + r() * (hmax - hmin)), b = { x, w: bw, h: bh, layer, col, win: [] };
          const cols = Math.floor((bw - 8) / 12), rows = Math.floor((bh - 12) / 16);
          for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) b.win.push({ x: x + 6 + i * 12, y: river - bh + 8 + j * 16, on: r() < 0.45, c: r() < 0.7 ? '#ffd88a' : r() < 0.5 ? '#9fd8ff' : '#ffb0d0' });
          if (r() < 0.2) b.ant = true;
          S.data.bld.push(b); x += bw + 2 + r() * 8;
        }
      }
      S.data.trains = []; S.data.tNext = 2; S.data.stars = Array.from({ length: 80 }, () => ({ x: rnd(0, w), y: rnd(0, h * 0.4), p: rnd(0, 6) }));
      S.data.cars = Array.from({ length: Math.round(10 * S.q) + 2 }, () => ({ x: rnd(0, w), d: pick([1, -1]), v: rnd(60, 110) }));
    },
    draw(S) {
      const { ctx, w, h, t, dt } = S, D = S.data, river = D.river, by = river - h * 0.1;
      fillSky(S, ['#060818', '#121a3a', '#2a2050']);
      for (const s of D.stars) { ctx.fillStyle = `rgba(255,255,255,${0.3 + 0.3 * Math.sin(t + s.p)})`; ctx.fillRect(s.x, s.y, 1.5, 1.5); }
      ctx.drawImage(glow('rgba(255,250,220,.35)', 128), w * 0.15 - 70, h * 0.14 - 70, 140, 140);
      ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.arc(w * 0.15, h * 0.14, 24, 0, TAU); ctx.fill();
      // Häuser + Fenster
      for (const b of D.bld) {
        ctx.fillStyle = b.col; ctx.fillRect(b.x, river - b.h, b.w, b.h);
        if (b.ant) { ctx.fillRect(b.x + b.w / 2 - 1, river - b.h - 30, 2, 30); ctx.fillStyle = Math.sin(t * 3) > 0 ? '#ff3a3a' : '#5a1a1a'; ctx.beginPath(); ctx.arc(b.x + b.w / 2, river - b.h - 30, 3, 0, TAU); ctx.fill(); }
        for (const wi of b.win) {
          if (Math.random() < 0.0008) wi.on = !wi.on;
          if (!wi.on) continue;
          ctx.fillStyle = wi.c; ctx.globalAlpha = b.layer ? 0.9 : 0.55; ctx.fillRect(wi.x, wi.y, 6, 9);
        }
        ctx.globalAlpha = 1;
      }
      // Brücke
      ctx.fillStyle = '#0a0c18'; ctx.fillRect(0, by, w, 10);
      ctx.strokeStyle = '#0a0c18'; ctx.lineWidth = 4;
      for (let x = 0; x < w; x += 160) { ctx.beginPath(); ctx.moveTo(x, river); ctx.lineTo(x, by); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, by + 10); ctx.quadraticCurveTo(x + 80, by + 60, x + 160, by + 10); ctx.stroke(); }
      ctx.fillStyle = '#ffcf6a'; for (let x = 20; x < w; x += 80) { ctx.drawImage(glow('rgba(255,210,120,.6)', 32), x - 10, by - 22, 20, 20); ctx.fillRect(x - 1, by - 12, 2, 12); }
      // Züge
      D.tNext -= dt;
      if (D.tNext < 0) { const d = pick([1, -1]); D.trains.push({ d, x: d > 0 ? -400 : w + 40, n: 4 + Math.floor(rnd(0, 4)), v: rnd(140, 220) }); D.tNext = rnd(6, 12); const sn = snd(); }
      D.trains = D.trains.filter(tr => {
        tr.x += tr.d * tr.v * dt;
        for (let i = 0; i < tr.n; i++) {
          const x = tr.x - tr.d * i * 62;
          ctx.fillStyle = '#c8d0e0'; rr(ctx, x, by - 22, 58, 20, i === 0 ? 8 : 3); ctx.fill();
          ctx.fillStyle = '#ffe9a8'; for (let k = 0; k < 5; k++) ctx.fillRect(x + 6 + k * 10, by - 18, 7, 7);
          ctx.fillStyle = '#e5484d'; ctx.fillRect(x, by - 6, 58, 3);
        }
        const head = tr.d > 0 ? tr.x + 58 : tr.x;
        ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(glow('rgba(255,250,200,.6)', 64), head - 30, by - 40, 60, 40); ctx.globalCompositeOperation = 'source-over';
        return tr.d > 0 ? tr.x - tr.n * 62 < w + 20 : tr.x + tr.n * 62 > -20;
      });
      // Uferstraße mit Autolichtern
      ctx.fillStyle = '#0c0e1c'; ctx.fillRect(0, river - 6, w, 8);
      for (const c of D.cars) { c.x += c.d * c.v * dt; if (c.x > w + 20) c.x = -20; if (c.x < -20) c.x = w + 20; ctx.fillStyle = c.d > 0 ? '#fff2c0' : '#ff4a4a'; ctx.fillRect(c.x, river - 4, 3, 2); ctx.fillRect(c.x + 8, river - 4, 3, 2); }
      // Fluss mit Spiegelung
      ctx.fillStyle = '#070a1a'; ctx.fillRect(0, river, w, h - river);
      ctx.save(); ctx.globalAlpha = 0.35;
      const bands = 26, bh2 = (h - river) / bands;
      for (let i = 0; i < bands; i++) {
        const sy = river - (i + 1) * bh2 * 1.4, off = Math.sin(t * 1.5 + i * 0.9) * (2 + i * 0.3);
        ctx.drawImage(ctx.canvas, 0, Math.max(0, sy * S.dpr), w * S.dpr, bh2 * 1.4 * S.dpr, off, river + i * bh2, w, bh2 + 1);
      }
      ctx.restore();
      ctx.fillStyle = vg(ctx, river, h, ['rgba(7,10,26,.2)', 'rgba(7,10,26,.75)']); ctx.fillRect(0, river, w, h - river);
    },
    resize(S) { this.init(S); }
  });

  // =====================================================================
  // JAPANISCHER REGEN – Tempel, Torii, Laternen, Regenschleier und
  // Pfützen-Ringe; Klick lässt eine Laterne aufleuchten
  // =====================================================================
  BG.register('jprain', {
    replace: true, noFX: true, fps: 30,
    init(S) {
      const w = S.w, h = S.h;
      S.data.rain = Array.from({ length: Math.round(220 * S.q) + 40 }, () => ({ x: rnd(0, w), y: rnd(0, h), v: rnd(500, 800), l: rnd(14, 26) }));
      S.data.rip = []; S.data.lan = [0.1, 0.26, 0.74, 0.9].map(k => ({ x: k * w, y: h * 0.62, p: rnd(0, 6), boost: 0 }));
      S.data.leaves = [];
    },
    pointer(S, type, p) { if (type !== 'down' || !p.bg) return; for (const l of S.data.lan) if (Math.hypot(p.x - l.x, p.y - l.y) < 40) { l.boost = 1; return true; } },
    cursor(S, x, y) { return S.data.lan.some(l => Math.hypot(x - l.x, y - l.y) < 40) ? 'pointer' : ''; },
    draw(S) {
      const { ctx, w, h, t, dt } = S, D = S.data, gy = h * 0.8;
      fillSky(S, ['#2a3440', '#4a5866', '#6a7684']);
      const bg = S.cache('bg', w, h, g => {
        g.fillStyle = 'rgba(40,50,60,.5)'; ridge(g, w, h * 0.55, h * 0.18, 3); g.fill();
        // Pagode
        const px = w * 0.62, pb = h * 0.72;
        g.fillStyle = '#1c2228';
        for (let k = 0; k < 5; k++) { const yy = pb - k * 50, ww = 120 - k * 16; g.fillRect(px - ww * 0.35, yy - 40, ww * 0.7, 40); g.beginPath(); g.moveTo(px - ww, yy - 34); g.quadraticCurveTo(px - ww * 0.4, yy - 46, px, yy - 60); g.quadraticCurveTo(px + ww * 0.4, yy - 46, px + ww, yy - 34); g.lineTo(px + ww * 0.7, yy - 40); g.lineTo(px - ww * 0.7, yy - 40); g.fill(); }
        g.fillRect(px - 2, pb - 320, 4, 70);
        g.fillStyle = 'rgba(30,38,46,.85)'; ridge(g, w, h * 0.74, h * 0.06, 9); g.fill();
        // Torii
        const tx = w * 0.3, tb = gy + 4;
        g.fillStyle = '#b8322a';
        g.fillRect(tx - 70, tb - 150, 12, 150); g.fillRect(tx + 58, tb - 150, 12, 150);
        g.fillRect(tx - 86, tb - 126, 172, 10);
        g.beginPath(); g.moveTo(tx - 104, tb - 160); g.quadraticCurveTo(tx, tb - 150, tx + 104, tb - 160); g.lineTo(tx + 96, tb - 146); g.quadraticCurveTo(tx, tb - 138, tx - 96, tb - 146); g.fill();
        g.fillStyle = '#1a1a1a'; g.fillRect(tx - 108, tb - 166, 216, 6);
        g.fillStyle = '#2a3036'; g.fillRect(0, gy, w, h);
        // Steinweg
        g.fillStyle = '#3a4248'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(tx + (i - 4) * 4, gy + 10 + i * 12, 30 + i * 6, 5 + i, 0, 0, TAU); g.fill(); }
      });
      ctx.drawImage(bg, 0, 0, w, h);
      // Laternen
      for (const l of D.lan) {
        l.boost = Math.max(0, l.boost - dt * 0.3);
        const fl = 0.75 + 0.15 * noise(t * 3, l.p) + l.boost * 0.6;
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = fl * 0.7; ctx.drawImage(glow('rgba(255,170,80,.8)', 128), l.x - 80, l.y - 80, 160, 160); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#3a2a1a'; ctx.fillRect(l.x - 2, l.y + 20, 4, gy - l.y - 20);
        ctx.fillStyle = `rgba(255,${Math.round(150 + 60 * fl)},90,1)`; rr(ctx, l.x - 16, l.y - 22, 32, 42, 12); ctx.fill();
        ctx.strokeStyle = 'rgba(120,40,20,.6)'; ctx.lineWidth = 1; for (let k = -12; k <= 12; k += 8) { ctx.beginPath(); ctx.moveTo(l.x - 16, l.y + k); ctx.lineTo(l.x + 16, l.y + k); ctx.stroke(); }
        ctx.fillStyle = '#1a1a1a'; ctx.fillRect(l.x - 12, l.y - 26, 24, 5); ctx.fillRect(l.x - 12, l.y + 19, 24, 4);
      }
      // Regen
      ctx.strokeStyle = 'rgba(210,225,240,.35)'; ctx.lineWidth = 1; ctx.beginPath();
      for (const r of D.rain) { r.y += r.v * dt; r.x -= r.v * 0.08 * dt; if (r.y > h) { if (r.x > 0 && Math.random() < 0.25) D.rip.push({ x: r.x, y: rnd(gy + 4, h), k: 0 }); r.y = rnd(-40, 0); r.x = rnd(0, w + 40); } ctx.moveTo(r.x, r.y); ctx.lineTo(r.x + r.l * 0.08, r.y - r.l); }
      ctx.stroke();
      ctx.strokeStyle = 'rgba(210,225,240,.5)';
      D.rip = D.rip.filter(p => { p.k += dt * 1.4; if (p.k > 1) return false; ctx.globalAlpha = 1 - p.k; ctx.beginPath(); ctx.ellipse(p.x, p.y, 3 + p.k * 18, 1 + p.k * 4, 0, 0, TAU); ctx.stroke(); return true; });
      ctx.globalAlpha = 1;
      // Ahornblätter
      if (Math.random() < 0.02) D.leaves.push({ x: rnd(0, w), y: -10, a: rnd(0, 6), v: rnd(30, 60) });
      D.leaves = D.leaves.filter(l => { l.y += l.v * dt; l.x += Math.sin(t + l.a) * 0.6; l.a += dt * 2; ctx.save(); ctx.translate(l.x, l.y); ctx.rotate(l.a); ctx.fillStyle = '#d8402a'; ctx.beginPath(); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU - Math.PI / 2; ctx.lineTo(Math.cos(a) * 7, Math.sin(a) * 7); ctx.lineTo(Math.cos(a + 0.6) * 3, Math.sin(a + 0.6) * 3); } ctx.fill(); ctx.restore(); return l.y < h; });
      // Nebel
      ctx.fillStyle = vg(ctx, h * 0.55, h * 0.85, ['rgba(200,210,220,0)', 'rgba(200,210,220,.18)', 'rgba(200,210,220,0)']); ctx.fillRect(0, h * 0.55, w, h * 0.3);
    },
    resize(S) { this.init(S); }
  });

  // =====================================================================
  // BIBLIOTHEK – Bücherregale, Lichtstrahl mit Staub, ein Buch blättert
  // sich um, und aus den Seiten flattern Wörter, die du getippt hast
  // =====================================================================
  const BOOKC = ['#7a2a2a', '#2a4a7a', '#2a6a4a', '#8a6a2a', '#5a2a6a', '#3a3a3a', '#9a4a2a', '#2a5a6a'];
  BG.register('library', {
    replace: true, noFX: true, fps: 30,
    init(S) {
      S.data.dust = Array.from({ length: Math.round(90 * S.q) + 20 }, () => ({ u: rnd(0, 1), v: rnd(0, 1), s: rnd(0.8, 2.2), p: rnd(0, 6) }));
      S.data.flip = null; S.data.fNext = 4; S.data.words = [];
      const m = S.margins(); S.data.book = { x: m.r > 200 ? S.w - m.r / 2 : m.l > 200 ? m.l / 2 : S.w * 0.85, y: S.h * 0.8 };
    },
    word(S, wd) { S.data.pending = (S.data.pending || []).concat(wd).slice(-6); },
    draw(S) {
      const { ctx, w, h, t, dt } = S, D = S.data;
      const shelves = S.cache('shelf', w, h, g => {
        g.fillStyle = '#2a1a10'; g.fillRect(0, 0, w, h);
        const r = seeded(4), sh = 120;
        for (let y = 30; y < h; y += sh) {
          g.fillStyle = '#4a2e18'; g.fillRect(0, y + sh - 14, w, 14); g.fillStyle = '#5e3a1e'; g.fillRect(0, y + sh - 14, w, 3);
          let x = 0;
          while (x < w) {
            if (r() < 0.04) { x += 30 + r() * 40; continue; }
            const bw = 10 + r() * 16, bh = sh - 26 - r() * 30, c = pick(BOOKC), lean = r() < 0.06;
            g.save(); g.translate(x, y + sh - 14); if (lean) g.rotate(-0.18);
            g.fillStyle = c; g.fillRect(0, -bh, bw, bh);
            g.fillStyle = 'rgba(255,220,150,.35)'; g.fillRect(2, -bh + 8, bw - 4, 2); g.fillRect(2, -16, bw - 4, 2);
            g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(bw - 2, -bh, 2, bh);
            g.restore(); x += bw + 1;
          }
        }
        g.fillStyle = '#1a0f08'; for (let x = 0; x < w; x += Math.max(240, w / 4)) g.fillRect(x, 0, 16, h);
        const v = g.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, Math.max(w, h) * 0.75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.65)');
        g.fillStyle = v; g.fillRect(0, 0, w, h);
      });
      ctx.drawImage(shelves, 0, 0, w, h);
      // Lichtstrahl von oben links
      const x0 = w * 0.12, x1 = w * 0.32, x2 = w * 0.75, x3 = w * 1.05;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const gr = ctx.createLinearGradient(x0, 0, x2, h); gr.addColorStop(0, 'rgba(255,220,150,.28)'); gr.addColorStop(1, 'rgba(255,200,120,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x0, -10); ctx.lineTo(x1, -10); ctx.lineTo(x3, h); ctx.lineTo(x2, h); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x0, -10); ctx.lineTo(x1, -10); ctx.lineTo(x3, h); ctx.lineTo(x2, h); ctx.closePath(); ctx.clip();
      for (const d of D.dust) {
        d.u += Math.sin(t * 0.3 + d.p) * 0.0004; d.v += 0.0006 * Math.sin(t * 0.2 + d.p * 2) + 0.0002;
        if (d.v > 1) d.v = 0;
        const y = d.v * h, xl = lerp(x0, x2, d.v), xr = lerp(x1, x3, d.v), x = lerp(xl, xr, ((d.u % 1) + 1) % 1);
        ctx.globalAlpha = 0.4 + 0.4 * Math.sin(t * 2 + d.p); ctx.fillStyle = '#ffe8b0'; ctx.beginPath(); ctx.arc(x, y, d.s, 0, TAU); ctx.fill();
      }
      ctx.restore();
      // Lesepult mit Buch
      const b = D.book, bw = 120;
      ctx.fillStyle = '#3a2412'; ctx.beginPath(); ctx.moveTo(b.x - 70, b.y + 10); ctx.lineTo(b.x + 70, b.y + 10); ctx.lineTo(b.x + 40, b.y + 30); ctx.lineTo(b.x - 40, b.y + 30); ctx.fill(); ctx.fillRect(b.x - 8, b.y + 30, 16, h - b.y);
      ctx.fillStyle = '#f2e6c8'; ctx.beginPath(); ctx.moveTo(b.x, b.y + 6); ctx.quadraticCurveTo(b.x - bw / 2, b.y - 6, b.x - bw, b.y + 4); ctx.lineTo(b.x - bw, b.y - 64); ctx.quadraticCurveTo(b.x - bw / 2, b.y - 76, b.x, b.y - 64); ctx.fill();
      ctx.beginPath(); ctx.moveTo(b.x, b.y + 6); ctx.quadraticCurveTo(b.x + bw / 2, b.y - 6, b.x + bw, b.y + 4); ctx.lineTo(b.x + bw, b.y - 64); ctx.quadraticCurveTo(b.x + bw / 2, b.y - 76, b.x, b.y - 64); ctx.fill();
      ctx.strokeStyle = 'rgba(90,70,40,.35)'; ctx.lineWidth = 1; for (let k = 0; k < 6; k++) { for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(b.x + sd * 14, b.y - 54 + k * 9); ctx.lineTo(b.x + sd * (bw - 14), b.y - 52 + k * 9); ctx.stroke(); } }
      // Seite umblättern
      D.fNext -= dt;
      if (!D.flip && D.fNext < 0) { D.flip = { k: 0 }; D.fNext = rnd(7, 12); }
      const f = D.flip;
      if (f) {
        f.k += dt / 1.1;
        const k = clamp(f.k, 0, 1), cx2 = Math.cos(k * Math.PI);
        ctx.fillStyle = `rgba(250,242,220,${0.95})`; ctx.strokeStyle = 'rgba(90,70,40,.4)';
        ctx.beginPath(); ctx.moveTo(b.x, b.y + 6); ctx.quadraticCurveTo(b.x + cx2 * bw / 2, b.y - 6 - Math.sin(k * Math.PI) * 30, b.x + cx2 * bw, b.y + 4 - Math.sin(k * Math.PI) * 20); ctx.lineTo(b.x + cx2 * bw, b.y - 64 - Math.sin(k * Math.PI) * 20); ctx.quadraticCurveTo(b.x + cx2 * bw / 2, b.y - 76 - Math.sin(k * Math.PI) * 30, b.x, b.y - 64); ctx.fill(); ctx.stroke();
        if (!f.out && k > 0.4) {
          f.out = true;
          const list = (D.pending && D.pending.length ? D.pending : [S.someWord(), S.someWord()]).slice(0, 5); D.pending = [];
          for (const wd of list) { const frag = wd.length > 6 && Math.random() < 0.5 ? wd.slice(0, Math.ceil(wd.length / 2)) + '…' : wd; D.words.push({ txt: frag, x: b.x + rnd(-30, 30), y: b.y - 60, vx: rnd(-40, 40), vy: rnd(-60, -30), a: 1, r: rnd(-0.3, 0.3), s: rnd(14, 22) }); }
        }
        if (f.k >= 1) D.flip = null;
      }
      ctx.textAlign = 'center';
      D.words = D.words.filter(wd => { wd.x += wd.vx * dt + Math.sin(t * 2 + wd.r * 10) * 0.6; wd.y += wd.vy * dt; wd.vy *= 0.995; wd.a -= dt * 0.12; if (wd.a <= 0) return false;
        ctx.save(); ctx.translate(wd.x, wd.y); ctx.rotate(wd.r + Math.sin(t + wd.r * 9) * 0.1); ctx.globalAlpha = wd.a; ctx.font = `italic ${wd.s}px Georgia, "Times New Roman", serif`;
        ctx.fillStyle = '#ffe8b0'; ctx.shadowColor = 'rgba(255,200,120,.8)'; ctx.shadowBlur = 8; ctx.fillText(wd.txt, 0, 0); ctx.restore(); return true; });
      ctx.textAlign = 'left'; ctx.globalAlpha = 1;
      // Kerze
      const cx = b.x + bw + 26, cy = b.y + 6;
      if (cx < w - 10) {
        ctx.fillStyle = '#f4ecd8'; ctx.fillRect(cx - 5, cy - 40, 10, 40);
        const fl = 1 + 0.12 * Math.sin(t * 13) + 0.08 * noise(t * 5, 3);
        ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(glow('rgba(255,180,80,.6)', 128), cx - 60, cy - 110, 120, 120); ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#ffd070'; ctx.beginPath(); ctx.ellipse(cx, cy - 50, 4 * fl, 10 * fl, Math.sin(t * 3) * 0.1, 0, TAU); ctx.fill();
      }
    },
    resize(S) { this.init(S); }
  });

  // =====================================================================
  // ATLANTIS – versunkene Säulen und Tempel, Lichtstrahlen, Fischschwärme,
  // und manchmal schwimmt Poseidon mit seinem Dreizack vorbei
  // =====================================================================
  function fish(ctx, x, y, s, dir, col, t, ph) {
    ctx.save(); ctx.translate(x, y); ctx.scale(dir * s, s);
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, 10, 5, 0, 0, TAU); ctx.fill();
    const wag = Math.sin(t * 10 + ph) * 3; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(-16, -5 + wag); ctx.lineTo(-16, 5 + wag); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(5, -1, 1.6, 0, TAU); ctx.fill();
    ctx.restore();
  }
  // v23: Atlantis zum Mitmachen – Ruinen wieder aufbauen (Säulen auf die Sockel ziehen, dann den Giebel),
  // dann erstrahlt die Stadt. Daneben ein Eimer, mit dem man das Meer ausschöpfen kann (klappt nicht …).
  // Dazu Quallen, eine Krabbe, Amphoren, Lichtnetz auf dem Sand und eine leuchtende Stadt im Hintergrund.
  function amphora(g, x, y, s, rot) {
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
    const gr = g.createLinearGradient(-14, 0, 14, 0); gr.addColorStop(0, '#a5552e'); gr.addColorStop(0.4, '#d9844a'); gr.addColorStop(1, '#7a3a1e');
    g.fillStyle = gr; g.beginPath(); g.moveTo(-5, -40); g.lineTo(5, -40); g.quadraticCurveTo(6, -30, 16, -20); g.quadraticCurveTo(18, 0, 2, 14); g.lineTo(-2, 14); g.quadraticCurveTo(-18, 0, -16, -20); g.quadraticCurveTo(-6, -30, -5, -40); g.fill();
    g.strokeStyle = '#8a4424'; g.lineWidth = 3; g.beginPath(); g.moveTo(-5, -36); g.quadraticCurveTo(-16, -36, -13, -22); g.moveTo(5, -36); g.quadraticCurveTo(16, -36, 13, -22); g.stroke();
    g.strokeStyle = 'rgba(30,20,10,.55)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-14, -12); g.lineTo(14, -12); g.moveTo(-15, -6); g.lineTo(15, -6); g.stroke();
    g.restore();
  }
  // v2.0: kompakte Stadt in der Mitte (nicht bis an die Ränder), zur Mitte hin höher, mit Tempel
  function atlCity(g, w, gy, lit) {
    const r = seeded(77), x0 = w * 0.2, x1 = w * 0.8, n = 13;
    const win = (x, top, wd) => { for (let yy = top + 12; yy < gy - 70; yy += 18) for (let xx = x + 6; xx < x + wd - 8; xx += 12) { if (r() < 0.45) continue; g.fillStyle = lit ? 'rgba(255,220,120,.85)' : 'rgba(120,200,240,.18)'; g.beginPath(); g.moveTo(xx, yy + 8); g.lineTo(xx, yy + 3); g.arc(xx + 3, yy + 3, 3, Math.PI, 0); g.lineTo(xx + 6, yy + 8); g.fill(); } };
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), x = lerp(x0, x1, u) + (r() - 0.5) * 18, wd = 30 + r() * 26, hh = (40 + r() * 50) + 110 * Math.sin(u * Math.PI), top = gy - 70 - hh;
      g.fillStyle = `rgba(14,70,112,${0.55 + 0.25 * Math.sin(u * Math.PI)})`; g.fillRect(x - wd / 2, top, wd, hh + 70);
      const kind = i % 3;
      if (kind === 0) { g.beginPath(); g.arc(x, top, wd / 2, Math.PI, 0); g.fill(); }
      else if (kind === 1) { g.beginPath(); g.moveTo(x - wd / 2, top); g.lineTo(x, top - wd * 0.9); g.lineTo(x + wd / 2, top); g.fill(); }
      else { for (let k = 0; k < 3; k++) g.fillRect(x - wd / 2 + k * wd / 3, top - 8, wd / 5, 8); }
      win(x - wd / 2, top, wd);
    }
    // Tempel
    const tx = w / 2, tw = Math.min(260, w * 0.2), tb = gy - 70, th = 120;
    g.fillStyle = 'rgba(30,96,140,.9)'; g.fillRect(tx - tw / 2, tb - 10, tw, 14); g.fillRect(tx - tw / 2 + 8, tb - th, tw - 16, 10);
    g.beginPath(); g.moveTo(tx - tw / 2, tb - th); g.lineTo(tx, tb - th - 46); g.lineTo(tx + tw / 2, tb - th); g.fill();
    for (let k = 0; k < 7; k++) { const cx = tx - tw / 2 + 18 + k * (tw - 36) / 6; g.fillRect(cx - 6, tb - th + 10, 12, th - 20); }
    if (lit) { g.fillStyle = 'rgba(255,220,120,.55)'; g.beginPath(); g.arc(tx, tb - th - 18, 9, 0, TAU); g.fill(); }
  }
  // v24: Atlantis-Baukasten – eigene Bauwerke aus Fertigteilen (Säule, Quader, Balken, Bogen, Giebel,
  // Kuppel, Statue). Einfache Statik: liegt der Schwerpunkt (mit allem, was obendrauf steht) nicht über
  // der Auflage, kippt das Teil samt Last um. Poseidon schaut sich die Bauwerke an und mischt mit.
  const ATL_LINES = [
    n => `Eimer Nr. ${n}! Das Meer ist … immer noch da.`,
    () => 'Noch rund 133 Trillionen Eimer. Fast geschafft!',
    n => `Meeresspiegel gesunken um ${(n * 2.8e-14).toFixed(16).replace('.', ',').replace(/0+$/, '')} mm.`,
    () => 'Wasser unter Wasser schöpfen … irgendwas stimmt hier nicht.',
    () => 'Poseidon schaut dir verwundert zu. 🔱',
    () => 'Ein Fisch war im Eimer. Er ist jetzt beleidigt. 🐟',
    () => 'Die Krabbe fragt, ob du Hilfe brauchst. Sie hat aber nur Scheren.',
    () => 'Tipp vom Profi: Löcher im Eimer helfen NICHT. 🪣',
    () => 'Das Meer hat gerade „Hihi“ gesagt. Ganz sicher.',
    () => 'Neuer Plan: Wir trinken es einfach aus. … Nein, salzig.',
    () => 'Die Quallen haben einen Wettbewerb gestartet: „Wer schöpft länger?“',
    () => 'Achtung: Eimer ist voll. Mit Meer. Wie immer.',
    () => 'Physik-Fakt: Ein Eimer Wasser unter Wasser wiegt … nichts. Genau wie der Fortschritt.',
    () => 'Das Wasser ist wieder zurückgeschwappt. Frechheit!',
    () => 'Kurze Pause? Die Fische haben Liegestühle aufgestellt. 🏖️',
    () => 'Im Eimer war eine Flaschenpost: „Gib nicht auf! – Der Eimer“',
    () => 'Ein Seepferdchen hat applaudiert. Mit was auch immer.',
    () => 'Plan B: Atlantis einfach höher bauen als das Meer. 🏛️',
    n => n % 10 === 0 ? `Jubiläum: ${n} Eimer! Das Meer zittert … vor Lachen.` : 'Weiter so! Irgendwann … vielleicht … nein.',
    n => n > 50 ? `${n} Eimer. Poseidon überlegt, dir einen Orden zu geben.` : 'Der Eimer ist schon ganz schwindelig vom Hoch und Runter.',
    () => 'Du hast 0,0000001 % geschafft. Gerundet: 0 %. Aber mit Stil!',
    () => 'Ein Hai hat gefragt, ob du auch Pools ausschöpfst. 🦈'
  ];
  const ATL_FALL = [
    'Statik ist auch nur eine Meinung. 🤷',
    'Das war Absicht. Das ist moderne Kunst!',
    'Rums! Die Fische haben sich erschrocken. 🐟💨',
    'Der Schwerpunkt hat sich anders entschieden.',
    'Neuer Plan: Ruinen sind auch schön. 🏚️',
    'Tipp: Breiter unten, schmaler oben!',
    'Die Krabbe hat alles gesehen. Sie sagt nichts.',
    'Umgefallen? Nein – „kreativ hingelegt“.',
    'Atlantis ist schon einmal versunken. Das hier ist nur Übung.'
  ];
  // Grundmaße (werden mit D.k skaliert); m = Gewichtsfaktor fürs Gleichgewicht
  const ATL_TYPES = {
    col: { n: 'Säule', w: 34, h: 130, m: 1 },
    half: { n: 'Halbe Säule', w: 34, h: 66, m: 1 },
    block: { n: 'Quader', w: 64, h: 40, m: 1 },
    beam: { n: 'Balken', w: 190, h: 18, m: 1 },
    arch: { n: 'Bogen', w: 130, h: 78, m: 0.75 },
    roof: { n: 'Giebel', w: 210, h: 54, m: 0.6 },
    dome: { n: 'Kuppel', w: 110, h: 60, m: 0.6 },
    statue: { n: 'Delfin-Statue', w: 46, h: 80, m: 0.6 },
    pstat: { n: 'Poseidon-Statue', w: 40, h: 88, m: 0.6 },
    base: { n: 'Tempelsockel', w: 600, h: 36, m: 1 }
  };
  const ATL_PALETTE = ['col', 'half', 'block', 'beam', 'arch', 'roof', 'dome', 'statue'];
  const ATL_G = 900, HALF_PI = Math.PI / 2;
  function atlStone(g, W, H, gold) {
    const gr = g.createLinearGradient(-W / 2, 0, W / 2, 0);
    if (gold) { gr.addColorStop(0, '#fff2b0'); gr.addColorStop(0.4, '#f0c24e'); gr.addColorStop(1, '#9a6a18'); }
    else { gr.addColorStop(0, '#a8d0e0'); gr.addColorStop(0.45, '#7aa6ba'); gr.addColorStop(1, '#4c7a92'); }
    return gr;
  }
  // zeichnet ein Bauteil zentriert um (0,0) mit Breite W und Höhe H
  function atlShape(g, t, W, H, gold, lit, seed, time) {
    const st = atlStone(g, W, H, gold), dk = gold ? '#8a5a10' : '#3e6a82', hi = gold ? 'rgba(255,255,220,.55)' : 'rgba(220,245,255,.35)';
    const x0 = -W / 2, y0 = -H / 2, lw = Math.max(1, Math.min(W, H) * 0.04);
    g.lineJoin = 'round';
    if (t === 'col' || t === 'half') {
      const sw = W * 0.62, pl = H * (t === 'col' ? 0.07 : 0.12);
      g.fillStyle = st; g.fillRect(-W * 0.45, H / 2 - pl, W * 0.9, pl); // Basis
      g.fillRect(-sw / 2, y0 + (t === 'col' ? H * 0.11 : 0), sw, H - pl - (t === 'col' ? H * 0.11 : 0));
      if (t === 'col') {
        g.fillRect(-W / 2, y0, W, H * 0.05); g.fillRect(-W * 0.42, y0 + H * 0.05, W * 0.84, H * 0.06);
        g.fillStyle = dk; for (const sd of [-1, 1]) { g.beginPath(); g.arc(sd * W * 0.36, y0 + H * 0.085, W * 0.12, 0, TAU); g.fill(); }
        g.fillStyle = hi; for (const sd of [-1, 1]) { g.beginPath(); g.arc(sd * W * 0.36, y0 + H * 0.085, W * 0.05, 0, TAU); g.fill(); }
      } else {
        // abgebrochene Kante
        g.fillStyle = st; g.beginPath(); g.moveTo(-sw / 2, y0 + 2); g.lineTo(-sw * 0.2, y0 - H * 0.08); g.lineTo(0, y0 + H * 0.02); g.lineTo(sw * 0.25, y0 - H * 0.1); g.lineTo(sw / 2, y0 + 2); g.closePath(); g.fill();
      }
      g.strokeStyle = gold ? 'rgba(120,70,0,.35)' : 'rgba(20,50,70,.3)'; g.lineWidth = Math.max(1, sw * 0.07);
      for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(k * sw * 0.18, y0 + H * 0.13); g.lineTo(k * sw * 0.18, H / 2 - pl - 2); g.stroke(); }
      g.fillStyle = hi; g.fillRect(-sw / 2 + sw * 0.1, y0 + H * 0.13, sw * 0.12, H * 0.7);
    } else if (t === 'block' || t === 'base') {
      g.fillStyle = st; g.fillRect(x0, y0, W, H);
      g.fillStyle = hi; g.fillRect(x0, y0, W, Math.max(2, H * 0.1));
      g.fillStyle = gold ? 'rgba(120,70,0,.3)' : 'rgba(20,50,70,.28)'; g.fillRect(x0, H / 2 - Math.max(2, H * 0.1), W, Math.max(2, H * 0.1));
      g.strokeStyle = gold ? 'rgba(120,70,0,.4)' : 'rgba(20,50,70,.35)'; g.lineWidth = lw;
      if (t === 'base') { g.beginPath(); g.moveTo(x0, 0); g.lineTo(-x0, 0); g.stroke(); for (let x = x0 + 50; x < -x0; x += 70) { g.beginPath(); g.moveTo(x, y0); g.lineTo(x, 0); g.moveTo(x + 35, 0); g.lineTo(x + 35, H / 2); g.stroke(); } }
      else { // Mäander-Band
        const my = 0, mh = H * 0.22, step = Math.max(6, W / 7); g.beginPath(); g.moveTo(x0 + 4, my + mh / 2);
        for (let x = x0 + 4; x < -x0 - step; x += step) { g.lineTo(x, my - mh / 2); g.lineTo(x + step * 0.7, my - mh / 2); g.lineTo(x + step * 0.7, my + mh / 4); g.lineTo(x + step * 0.35, my + mh / 4); g.lineTo(x + step * 0.35, my); g.moveTo(x + step, my + mh / 2); }
        g.stroke();
      }
    } else if (t === 'beam') {
      g.fillStyle = st; g.fillRect(x0, y0, W, H); g.fillStyle = hi; g.fillRect(x0 - 3, y0, W + 6, H * 0.22);
      g.fillStyle = gold ? 'rgba(120,70,0,.35)' : 'rgba(20,50,70,.3)';
      const n = Math.max(3, Math.round(W / 34)); for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * W / n; g.fillRect(x - 3, y0 + H * 0.35, 2, H * 0.5); g.fillRect(x + 1, y0 + H * 0.35, 2, H * 0.5); }
    } else if (t === 'arch') {
      const leg = W * 0.2, oh = H * 0.72;
      g.fillStyle = st; g.beginPath(); g.rect(x0, y0, W, H);
      g.moveTo(x0 + leg, H / 2); g.lineTo(x0 + leg, H / 2 - oh + (W / 2 - leg)); g.arc(0, H / 2 - oh + (W / 2 - leg), W / 2 - leg, Math.PI, 0); g.lineTo(-x0 - leg, H / 2); g.closePath();
      g.fill('evenodd');
      g.fillStyle = hi; g.fillRect(x0, y0, W, H * 0.08);
      g.fillStyle = gold ? '#c89030' : '#8cb6c8'; g.beginPath(); const ky = H / 2 - oh; g.moveTo(-W * 0.07, ky - 2); g.lineTo(W * 0.07, ky - 2); g.lineTo(W * 0.05, ky + H * 0.12); g.lineTo(-W * 0.05, ky + H * 0.12); g.closePath(); g.fill();
      g.strokeStyle = gold ? 'rgba(120,70,0,.35)' : 'rgba(20,50,70,.3)'; g.lineWidth = lw; g.beginPath(); g.arc(0, H / 2 - oh + (W / 2 - leg), W / 2 - leg * 0.55, Math.PI, 0); g.stroke();
    } else if (t === 'roof') {
      const cb = H * 0.22;
      g.fillStyle = st; g.fillRect(x0, H / 2 - cb, W, cb);
      g.beginPath(); g.moveTo(x0 - 2, H / 2 - cb); g.lineTo(0, y0); g.lineTo(-x0 + 2, H / 2 - cb); g.closePath(); g.fill();
      g.fillStyle = gold ? 'rgba(140,80,10,.35)' : 'rgba(20,50,70,.28)'; g.beginPath(); g.moveTo(x0 + W * 0.1, H / 2 - cb - 2); g.lineTo(0, y0 + H * 0.2); g.lineTo(-x0 - W * 0.1, H / 2 - cb - 2); g.closePath(); g.fill();
      g.fillStyle = hi; g.fillRect(x0, H / 2 - cb, W, cb * 0.3);
      // Orichalkum-Kristall
      const cy = y0 + H * 0.5, cr = Math.min(W, H) * 0.16;
      g.fillStyle = lit ? '#ffd86a' : gold ? '#fff0a0' : '#3e7088'; g.beginPath(); g.moveTo(0, cy - cr); g.lineTo(cr * 0.8, cy); g.lineTo(0, cy + cr * 0.7); g.lineTo(-cr * 0.8, cy); g.closePath(); g.fill();
      if (lit) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.6 + 0.3 * Math.sin(time * 2); g.drawImage(glow('rgba(255,220,120,.9)', 64), -cr * 4, cy - cr * 4, cr * 8, cr * 8); g.restore(); }
    } else if (t === 'dome') {
      const dr = H * 0.22;
      g.fillStyle = st; g.fillRect(x0, H / 2 - dr, W, dr);
      g.beginPath(); g.ellipse(0, H / 2 - dr, W * 0.44, H - dr - H * 0.1, 0, Math.PI, TAU); g.fill();
      g.strokeStyle = gold ? 'rgba(140,80,10,.4)' : 'rgba(20,50,70,.3)'; g.lineWidth = lw;
      for (const f of [-0.6, -0.25, 0.25, 0.6]) { g.beginPath(); g.ellipse(0, H / 2 - dr, Math.abs(f) * W * 0.44, H - dr - H * 0.1, 0, f < 0 ? Math.PI : Math.PI * 1.5, f < 0 ? Math.PI * 1.5 : TAU); g.stroke(); }
      g.fillStyle = hi; g.beginPath(); g.ellipse(-W * 0.16, y0 + H * 0.4, W * 0.07, H * 0.16, -0.5, 0, TAU); g.fill();
      g.fillStyle = gold ? '#fff0a0' : '#9cc4d4'; g.beginPath(); g.arc(0, y0 + H * 0.06, Math.max(2, W * 0.04), 0, TAU); g.fill();
      g.fillStyle = gold || lit ? 'rgba(255,220,120,.9)' : 'rgba(10,40,60,.45)';
      for (let i = -2; i <= 2; i++) { g.beginPath(); g.arc(i * W * 0.17, H / 2 - dr * 0.5, Math.max(1.5, dr * 0.22), 0, TAU); g.fill(); }
    } else if (t === 'statue') {
      const ph = H * 0.24;
      g.fillStyle = st; g.fillRect(-W * 0.45, H / 2 - ph, W * 0.9, ph); g.fillStyle = hi; g.fillRect(-W * 0.45, H / 2 - ph, W * 0.9, ph * 0.2);
      // springender Delfin
      g.save(); g.translate(0, H / 2 - ph); g.scale(W / 46, (H - ph) / 60);
      g.fillStyle = st; g.beginPath(); g.moveTo(-6, 0); g.quadraticCurveTo(-22, -24, -8, -46); g.quadraticCurveTo(4, -60, 16, -54); g.lineTo(24, -56); g.lineTo(18, -50); g.quadraticCurveTo(10, -44, 2, -42); g.quadraticCurveTo(-8, -24, 4, 0); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(-6, -34); g.lineTo(-18, -36); g.lineTo(-8, -28); g.fill();
      g.beginPath(); g.moveTo(-1, -2); g.lineTo(-10, 4); g.lineTo(8, 4); g.closePath(); g.fill();
      g.fillStyle = dk; g.beginPath(); g.arc(12, -51, 1.6, 0, TAU); g.fill();
      g.restore();
    } else if (t === 'pstat') {
      const ph = H * 0.2;
      g.fillStyle = st; g.fillRect(-W * 0.45, H / 2 - ph, W * 0.9, ph);
      g.save(); g.translate(0, H / 2 - ph); g.scale(W / 40, (H - ph) / 70);
      g.fillStyle = st; g.beginPath(); g.moveTo(-9, 0); g.lineTo(-11, -36); g.quadraticCurveTo(0, -46, 11, -36); g.lineTo(9, 0); g.closePath(); g.fill(); // Körper
      g.beginPath(); g.arc(0, -50, 8, 0, TAU); g.fill(); // Kopf
      g.beginPath(); g.moveTo(-6, -46); g.quadraticCurveTo(0, -30, 6, -46); g.fill(); // Bart
      g.fillStyle = gold ? '#fff6c0' : '#c8e0ea'; g.beginPath(); g.moveTo(-7, -57); for (let k = 0; k < 4; k++) { g.lineTo(-5 + k * 4, -64); g.lineTo(-3 + k * 4, -57); } g.closePath(); g.fill(); // Krone
      g.strokeStyle = st; g.lineWidth = 2.5; g.beginPath(); g.moveTo(14, 0); g.lineTo(14, -66); g.stroke();
      g.beginPath(); g.moveTo(9, -60); g.lineTo(9, -68); g.moveTo(9, -60); g.lineTo(19, -60); g.lineTo(19, -68); g.stroke();
      g.lineWidth = 4; g.beginPath(); g.moveTo(9, -32); g.lineTo(14, -34); g.stroke();
      g.restore();
    }
    // Algen auf altem Stein
    if (!gold && seed && t !== 'base') {
      const r = seeded(seed); g.fillStyle = 'rgba(60,130,70,.45)';
      for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(x0 + r() * W, H / 2 - r() * H * 0.3, 2 + r() * 3, 1.5 + r() * 2, 0, 0, TAU); g.fill(); }
    }
  }
  const ATL_ICONS = {};
  function atlIcon(t) {
    if (ATL_ICONS[t]) return ATL_ICONS[t];
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), T = ATL_TYPES[t];
    const sc = Math.min(54 / T.w, 54 / T.h); g.translate(32, 32); atlShape(g, t, T.w * sc, T.h * sc, false, false, 0, 0);
    return (ATL_ICONS[t] = c.toDataURL());
  }
  // v2.0: Poseidon neu – schimmernder Fischschwanz mit Flossensaum, muskulöser Oberkörper mit
  // Muschel-Schulterpanzer und Perlenschärpe, edles Gesicht mit leuchtenden Augen, wallendes Haar,
  // lockiger Bart, goldene Krone und verzierter Dreizack.
  function poseidon2(ctx, p, t) {
    const s = p.s, bob = Math.sin(t * 1.3) * 6 + (p.laugh > 0 ? Math.abs(Math.sin(t * 14)) * -6 : 0);
    ctx.save(); ctx.translate(p.x, p.y + bob); ctx.scale(p.dir * s, s);
    // Aura
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.22; ctx.drawImage(glow('rgba(120,230,255,.8)', 128), -130, -150, 260, 240); ctx.restore();
    // ---- Schwanz ----
    const N = 18, sp = [];
    for (let i = 0; i <= N; i++) { const u = i / N; sp.push([-8 - u * 160, 16 + u * 30 + Math.sin(t * 2.6 - u * 4) * 18 * u]); }
    const wd = u => 27 * Math.pow(1 - u, 0.8) + 5, L = [], R = [], NR = [];
    for (let i = 0; i <= N; i++) { const a = sp[Math.max(0, i - 1)], b = sp[Math.min(N, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], ln = Math.hypot(dx, dy) || 1, nx = -dy / ln, ny = dx / ln, w0 = wd(i / N); NR.push([nx, ny]); L.push([sp[i][0] + nx * w0, sp[i][1] + ny * w0]); R.push([sp[i][0] - nx * w0, sp[i][1] - ny * w0]); }
    // Flossensaum oben (durchscheinend)
    ctx.fillStyle = 'rgba(90,230,210,.35)'; ctx.beginPath(); ctx.moveTo(R[2][0], R[2][1]);
    for (let i = 2; i <= N - 2; i++) { const f = Math.sin(i / N * Math.PI) * 16 + Math.sin(t * 5 + i) * 2; ctx.lineTo(R[i][0] - NR[i][0] * f, R[i][1] - NR[i][1] * f); }
    for (let i = N - 2; i >= 2; i--) ctx.lineTo(R[i][0], R[i][1]); ctx.fill();
    const tail = new Path2D(); tail.moveTo(L[0][0], L[0][1]); L.forEach(q => tail.lineTo(q[0], q[1])); for (let i = N; i >= 0; i--) tail.lineTo(R[i][0], R[i][1]); tail.closePath();
    const tg = ctx.createLinearGradient(0, -6, 0, 70); tg.addColorStop(0, '#46e0c0'); tg.addColorStop(0.45, '#1fa58e'); tg.addColorStop(1, '#0c5a5e');
    ctx.fillStyle = tg; ctx.fill(tail);
    ctx.save(); ctx.clip(tail);
    // Schuppen (schimmern wandernd)
    for (let i = 1; i < N; i++) { const q = sp[i], w0 = wd(i / N); for (let j = -2; j <= 2; j++) { const sh = 0.5 + 0.5 * Math.sin(t * 2 + i * 0.7 + j); ctx.strokeStyle = `rgba(${170 + 60 * sh},255,${230 + 25 * sh},${0.18 + 0.25 * sh})`; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(q[0] + 4, q[1] + j * w0 * 0.42, w0 * 0.3, Math.PI * 0.55, Math.PI * 1.45); ctx.stroke(); } }
    ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.beginPath(); sp.forEach((q, i) => i ? ctx.lineTo(q[0], q[1] - wd(i / N) * 0.55) : ctx.moveTo(q[0], q[1] - wd(0) * 0.55)); ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.stroke();
    ctx.restore();
    // Schwanzflosse (groß, durchscheinend mit Strahlen)
    const e = sp[N], fw = Math.sin(t * 2.6 - 4) * 0.45;
    ctx.save(); ctx.translate(e[0], e[1]); ctx.rotate(fw);
    const fg = ctx.createLinearGradient(0, 0, -60, 0); fg.addColorStop(0, 'rgba(60,220,190,.95)'); fg.addColorStop(1, 'rgba(140,250,235,.55)');
    ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(6, 0); ctx.bezierCurveTo(-14, -10, -36, -30, -58, -44); ctx.quadraticCurveTo(-40, -14, -30, 0); ctx.quadraticCurveTo(-40, 14, -58, 44); ctx.bezierCurveTo(-36, 30, -14, 10, 6, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(10,110,90,.45)'; ctx.lineWidth = 1.1; for (const a of [-38, -26, -14, 14, 26, 38]) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-24, a * 0.4, -44, a); ctx.stroke(); }
    ctx.restore();
    // ---- Hüfte: goldener Schuppengürtel ----
    ctx.fillStyle = '#c99a2e'; ctx.beginPath(); ctx.moveTo(-26, 8); ctx.quadraticCurveTo(0, 18, 24, 8); ctx.lineTo(24, 18); ctx.quadraticCurveTo(0, 28, -26, 18); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 7; i++) { const x = -22 + i * 7.3; ctx.fillStyle = i % 2 ? '#f2d070' : '#e0b448'; ctx.beginPath(); ctx.arc(x, 19 + Math.sin(i) * 1.2, 4, 0, Math.PI); ctx.fill(); }
    ctx.fillStyle = '#ffe9b0'; ctx.beginPath(); ctx.ellipse(0, 13, 6, 5, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#4ad8ff'; ctx.beginPath(); ctx.arc(0, 13, 2.6, 0, TAU); ctx.fill();
    const skin = ctx.createLinearGradient(-30, -70, 34, 20); skin.addColorStop(0, '#f8d8b4'); skin.addColorStop(0.55, '#dca478'); skin.addColorStop(1, '#a8704a');
    // hinterer Arm (dunkler, dahinter)
    ctx.strokeStyle = '#b07a52'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-18, -42); ctx.quadraticCurveTo(-38, -20, -28, 4); ctx.stroke();
    ctx.strokeStyle = '#d8a84a'; ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(-30, -2); ctx.lineTo(-28, 4); ctx.stroke();
    // ---- Oberkörper ----
    const torso = new Path2D(); torso.moveTo(-18, 12); torso.bezierCurveTo(-22, -8, -34, -28, -30, -46); torso.quadraticCurveTo(2, -60, 34, -48); torso.bezierCurveTo(38, -28, 24, -8, 18, 12); torso.closePath();
    ctx.fillStyle = skin; ctx.fill(torso);
    ctx.save(); ctx.clip(torso);
    const hl = ctx.createRadialGradient(8, -40, 2, 8, -36, 40); hl.addColorStop(0, 'rgba(255,240,220,.45)'); hl.addColorStop(1, 'rgba(255,240,220,0)'); ctx.fillStyle = hl; ctx.fillRect(-40, -70, 80, 90);
    ctx.fillStyle = 'rgba(110,60,30,.18)';
    ctx.beginPath(); ctx.ellipse(-6, -30, 13, 7, 0.15, 0, Math.PI); ctx.fill(); ctx.beginPath(); ctx.ellipse(16, -30, 12, 7, -0.15, 0, Math.PI); ctx.fill();
    for (const [x, y] of [[-2, -14], [10, -14], [-2, -4], [10, -4], [-1, 5], [9, 5]]) { ctx.beginPath(); ctx.ellipse(x, y, 5, 3.6, 0, 0, TAU); ctx.fillStyle = 'rgba(255,230,200,.16)'; ctx.fill(); ctx.strokeStyle = 'rgba(120,60,30,.25)'; ctx.lineWidth = 1; ctx.stroke(); }
    ctx.restore();
    // Perlenschärpe aus Seetang
    ctx.strokeStyle = '#2f8a5a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-24, -44); ctx.quadraticCurveTo(0, -20, 20, 10); ctx.stroke();
    ctx.strokeStyle = '#4ab07a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-24, -45); ctx.quadraticCurveTo(0, -21, 20, 9); ctx.stroke();
    for (let k = 0; k < 6; k++) { const u = k / 5, x = (1 - u) * (1 - u) * -24 + 2 * u * (1 - u) * 0 + u * u * 20, y = (1 - u) * (1 - u) * -44 + 2 * u * (1 - u) * -20 + u * u * 10; ctx.fillStyle = '#fbf6ee'; ctx.beginPath(); ctx.arc(x, y, 2.4, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(180,200,255,.6)'; ctx.beginPath(); ctx.arc(x - 0.8, y - 0.8, 0.9, 0, TAU); ctx.fill(); }
    // Muschel-Schulterpanzer (vorn)
    ctx.save(); ctx.translate(30, -46); ctx.rotate(0.35);
    const pg = ctx.createLinearGradient(-14, -10, 14, 10); pg.addColorStop(0, '#fff0b0'); pg.addColorStop(1, '#c9902a');
    ctx.fillStyle = pg; ctx.beginPath(); ctx.moveTo(-14, 6); ctx.quadraticCurveTo(-14, -14, 0, -15); ctx.quadraticCurveTo(14, -14, 14, 6); ctx.quadraticCurveTo(0, 10, -14, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(140,90,20,.6)'; ctx.lineWidth = 1.2; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(k * 5.5, -12 + Math.abs(k) * 2); ctx.stroke(); }
    ctx.restore();
    // ---- Kopf ----
    const hb = p.sneeze ? -0.25 : 0, hw = Math.sin(t * 1.8) * 4;
    ctx.save(); ctx.translate(12, -66); ctx.rotate(hb); ctx.scale(1.32, 1.32);
    // Haar hinten (wallend, mit Strähnen)
    const hg = ctx.createLinearGradient(-50, -20, 10, 30); hg.addColorStop(0, '#ffffff'); hg.addColorStop(1, '#bcd8e6');
    ctx.fillStyle = hg; ctx.beginPath(); ctx.moveTo(-6, -18); ctx.bezierCurveTo(-30, -20, -44, -6 + hw, -56, 14 + hw); ctx.quadraticCurveTo(-46, 8 + hw, -44, 22 + hw * 1.3); ctx.quadraticCurveTo(-34, 12, -30, 28 + hw); ctx.quadraticCurveTo(-20, 10, -8, 10); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(140,180,200,.6)'; ctx.lineWidth = 1; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-8 - k * 3, -14 + k * 2); ctx.quadraticCurveTo(-30 - k * 3, -4 + hw, -44 - k * 2, 14 + k * 3 + hw); ctx.stroke(); }
    // Hals
    ctx.fillStyle = '#d6a074'; ctx.fillRect(-6, 4, 13, 12);
    // Gesicht
    const fg2 = ctx.createLinearGradient(-12, -20, 16, 14); fg2.addColorStop(0, '#fbe0c2'); fg2.addColorStop(1, '#d49a6c');
    ctx.fillStyle = fg2; ctx.beginPath(); ctx.moveTo(-12, -6); ctx.bezierCurveTo(-12, -24, 14, -26, 17, -10); ctx.quadraticCurveTo(22, -4, 18, 2); ctx.lineTo(16, 8); ctx.quadraticCurveTo(4, 16, -8, 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c98c62'; ctx.beginPath(); ctx.ellipse(-8, -3, 3.4, 5.5, 0, 0, TAU); ctx.fill();   // Ohr
    ctx.fillStyle = 'rgba(160,90,50,.5)'; ctx.beginPath(); ctx.moveTo(15, -9); ctx.quadraticCurveTo(23, -2, 16, 1); ctx.lineTo(15, -1); ctx.fill();   // Nase
    // Augen (leuchtend blau)
    const closed = p.laugh > 0 || p.sneeze === 2;
    if (closed) { ctx.strokeStyle = '#3a2010'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(8, -8, 3.2, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
    else {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(8.5, -8, 4, 2.8, 0, 0, TAU); ctx.fill();
      const ex = 9.5 + (p.look || 0) * 0.8;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.6; ctx.drawImage(glow('rgba(80,220,255,.9)', 32), ex - 6, -14, 12, 12); ctx.restore();
      ctx.fillStyle = '#1aa0d8'; ctx.beginPath(); ctx.arc(ex, -8, 2.2, 0, TAU); ctx.fill(); ctx.fillStyle = '#05283a'; ctx.beginPath(); ctx.arc(ex, -8, 1, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex - 0.8, -9, 0.7, 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = '#f4fbff'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(2, -13 - (p.brow || 0)); ctx.quadraticCurveTo(9, -15 - (p.brow || 0), 15, -12 + (p.brow || 0)); ctx.stroke();
    // Haar oben
    ctx.fillStyle = hg; ctx.beginPath(); ctx.moveTo(-14, -6); ctx.bezierCurveTo(-16, -26, 6, -30, 16, -16); ctx.quadraticCurveTo(4, -22, -4, -14); ctx.quadraticCurveTo(-8, -10, -14, -6); ctx.fill();
    // Bart: mehrere gelockte Lagen
    const bg2 = ctx.createLinearGradient(0, 0, 0, 40); bg2.addColorStop(0, '#ffffff'); bg2.addColorStop(1, '#c4dceb');
    ctx.fillStyle = bg2; ctx.beginPath(); ctx.moveTo(-8, 2); ctx.quadraticCurveTo(4, 12, 18, 3);
    for (let k = 0; k <= 6; k++) { const bx = 18 - k * 4.6, by = 30 + (k % 2) * 7 + Math.sin(t * 2.2 + k) * 3 - Math.abs(k - 3) * 1.5; ctx.quadraticCurveTo(bx + 4, by - 8, bx, by); }
    ctx.quadraticCurveTo(-14, 18, -8, 2); ctx.fill();
    ctx.strokeStyle = 'rgba(130,170,195,.7)'; ctx.lineWidth = 1;
    for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(2 + k * 3.4, 8); ctx.bezierCurveTo(4 + k * 3, 16, -2 + k * 3, 20, 1 + k * 3.6, 28 + Math.sin(t * 2.2 + k) * 3); ctx.stroke(); }
    for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(2 + k * 5, 30 + (k % 2) * 5 + Math.sin(t * 2.2 + k) * 3, 2.2, 0.3, Math.PI * 1.6); ctx.stroke(); }
    // Schnurrbart + Mund
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(8, 3); ctx.quadraticCurveTo(14, -1, 20, 3); ctx.quadraticCurveTo(22, 7, 18, 8); ctx.quadraticCurveTo(14, 4, 8, 6); ctx.fill();
    if (p.laugh > 0 || p.sneeze === 2) { ctx.fillStyle = '#7a2020'; ctx.beginPath(); ctx.ellipse(13, 9, 4.6, 3 + Math.abs(Math.sin(t * 14)) * 2, 0, 0, TAU); ctx.fill(); }
    // Krone mit Zacken und Edelstein
    const cg = ctx.createLinearGradient(0, -44, 0, -18); cg.addColorStop(0, '#fff6c0'); cg.addColorStop(0.5, '#f2c440'); cg.addColorStop(1, '#a8701a');
    ctx.fillStyle = cg; ctx.beginPath(); ctx.moveTo(-14, -18); for (let k = 0; k < 5; k++) { const x = -12 + k * 7; ctx.lineTo(x, -34 - (k === 2 ? 10 : k % 2 ? 2 : 6)); ctx.lineTo(x + 3.5, -22); } ctx.lineTo(22, -18); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a5a10'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#a8701a'; ctx.fillRect(-14, -21, 36, 3);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.6 + 0.3 * Math.sin(t * 3); ctx.drawImage(glow('rgba(80,220,255,.9)', 32), -5, -38, 20, 20); ctx.restore();
    ctx.fillStyle = '#4ad8ff'; ctx.beginPath(); ctx.moveTo(5, -33); ctx.lineTo(8, -28); ctx.lineTo(5, -23); ctx.lineTo(2, -28); ctx.closePath(); ctx.fill();
    ['#ff4a6a', '#7aff8a'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(i ? 16 : -6, -24, 1.8, 0, TAU); ctx.fill(); });
    ctx.restore();
    // vorderer Arm + Dreizack
    const aim = p.aim == null ? -0.55 : p.aim, hx = 30 + Math.cos(aim) * 10, hy = -26 + Math.sin(aim) * 10;
    ctx.strokeStyle = '#d9a074'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(26, -40); ctx.quadraticCurveTo(36, -30, hx, hy); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,235,210,.35)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(27, -42); ctx.quadraticCurveTo(35, -34, hx - 2, hy - 3); ctx.stroke();
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(aim);
    const sg = ctx.createLinearGradient(0, -3, 0, 3); sg.addColorStop(0, '#fff6c0'); sg.addColorStop(0.5, '#e8b030'); sg.addColorStop(1, '#8a5a10');
    ctx.strokeStyle = sg; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-74, 0); ctx.lineTo(96, 0); ctx.stroke();
    ctx.strokeStyle = '#2f8a5a'; ctx.lineWidth = 2; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(60 + k * 6, -3); ctx.lineTo(64 + k * 6, 3); ctx.stroke(); }   // Wicklung
    ctx.fillStyle = '#e8b030'; ctx.beginPath(); ctx.ellipse(96, 0, 6, 9, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#4ad8ff'; ctx.beginPath(); ctx.arc(96, 0, 3, 0, TAU); ctx.fill();
    ctx.strokeStyle = sg; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(100, -2); ctx.quadraticCurveTo(108, -18, 124, -18); ctx.moveTo(100, 2); ctx.quadraticCurveTo(108, 18, 124, 18); ctx.moveTo(100, 0); ctx.lineTo(132, 0); ctx.stroke();
    ctx.fillStyle = '#fff2a0'; for (const [x, y] of [[124, -18], [132, 0], [124, 18]]) { ctx.beginPath(); ctx.moveTo(x + 9, y); ctx.lineTo(x - 2, y - 5.5); ctx.lineTo(x + 1, y); ctx.lineTo(x - 2, y + 5.5); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#d9a074'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, TAU); ctx.fill();
    ctx.fillStyle = '#d8a84a'; ctx.fillRect(-12, -6, 6, 12);   // Armreif
    ctx.restore();
    ctx.restore();
    const tipL = [hx + Math.cos(aim) * 132, hy + Math.sin(aim) * 132];
    p.tipX = p.x + p.dir * tipL[0] * s; p.tipY = p.y + bob + tipL[1] * s;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + (p.zap || 0) * 0.6;
    const gs = 70 + (p.zap || 0) * 90; ctx.drawImage(glow('rgba(255,230,120,.8)', 64), p.tipX - gs / 2, p.tipY - gs / 2, gs, gs); ctx.restore();
  }
  BG.register('atlantis', {
    replace: true, noFX: true, fps: 30, stage: '🏛 Atlantis bauen',
    init(S) {
      const w = S.w, h = S.h, D = S.data, gy = h * 0.86;
      D.gy = gy; D.k = clamp(Math.min(h / 900, w / 1400), 0.6, 1.1);
      D.schools = [0, 1, 2].map(i => ({ x: rnd(0, w), y: rnd(0.2, 0.6) * h, dir: pick([1, -1]), v: rnd(30, 60), col: pick(['#ffb03a', '#4ad0ff', '#ff6a8a', '#ffe14d']), fish: Array.from({ length: 6 + Math.round(8 * S.q) }, () => ({ ox: rnd(-60, 60), oy: rnd(-30, 30), ph: rnd(0, 6) })) }));
      D.bub = []; D.pos = null; D.pNext = rnd(10, 16);
      D.weed = Array.from({ length: 18 }, () => ({ x: rnd(0, w), hgt: rnd(40, 120), p: rnd(0, 6), c: pick(['#2a8a5a', '#3aa070', '#5a9a3a']) }));
      D.msg = null; D.uid = D.uid || 0; D.drag = null; D.held = null; D.splash = []; D.fallMsgT = 0; D.lit = false; D.bless = 0;
      D.bucket = { x: w - 54, y: gy - 2, st: 'idle', k: 0, by: gy - 2, rot: 0, n: S.load('atl_buckets', 0), say: null, sayT: 0 };
      D.jelly = [0, 1].map(i => ({ x: rnd(0.15, 0.85) * w, y: rnd(0.2, 0.5) * h, ph: rnd(0, 6), vx: rnd(-8, 8), col: i ? '255,130,200' : '170,140,255', boost: 0 }));
      D.crab = { x: w * 0.12, dir: 1, ph: 0, pause: 0 };
      D.built = S.load('atl_built', 0); D.rec = S.load('atl_rec', 0); D.hgt = 0;
      this.load(S);
      if (S.stage) this.tools(S);
    },
    mk(S, t, x, y, o) {
      const D = S.data, T = ATL_TYPES[t], k = D.k;
      const b = Object.assign({ id: ++D.uid, t, x, y, w0: T.w * k, h0: T.h * k, w: T.w * k, h: T.h * k, rot: 0, st: 'rest', vx: 0, vy: 0, vr: 0, gold: t === 'pstat', seed: 1 + Math.floor(Math.random() * 999) }, o || {});
      if (b.rot) this.setRot(b, b.rot);
      return b;
    },
    layFlat(b) {
      // gekippte Teile landen auf der langen Seite (Säulen liegen, Balken flach)
      const a = b.rot, cands = b.w0 >= b.h0 ? [0, Math.PI] : [HALF_PI, -HALF_PI], dd = c => Math.abs(Math.atan2(Math.sin(a - c), Math.cos(a - c)));
      this.setRot(b, dd(cands[0]) <= dd(cands[1]) ? cands[0] : cands[1]);
    },
    setRot(b, r) {
      let n = Math.round(r / HALF_PI); n = ((n % 4) + 4) % 4; b.rot = n === 3 ? -HALF_PI : n * HALF_PI;
      const odd = n % 2 === 1; b.w = odd ? b.h0 : b.w0; b.h = odd ? b.w0 : b.h0;
    },
    ruin(S) {
      const D = S.data, w = S.w, gy = D.gy, k = D.k, tw = Math.min(600 * k, w * 0.5), cx = w / 2, bt = gy - 36 * k;
      D.blocks = [this.mk(S, 'base', cx, gy, { w0: tw, w: tw, st: 'fixed', seed: 0 })];
      const add = (t, x, y, o) => { const b = this.mk(S, t, x, y, o); D.blocks.push(b); return b; };
      const c1 = cx - tw * 0.4, c2 = cx - tw * 0.4 + 150 * k;
      add('col', c1, bt); add('col', c2, bt); add('beam', (c1 + c2) / 2, bt - 130 * k);
      add('half', cx + tw * 0.15, bt); add('col', cx + tw * 0.4, bt);
      // Trümmer links und rechts neben dem Sockel – nur so viele, wie Platz haben
      let lx = cx - tw / 2 - 10 * k;
      for (const [t, r] of [['roof', 0], ['col', HALF_PI], ['dome', 0]]) { const b = this.mk(S, t, 0, gy, { rot: r }); if (lx - b.w < 6) break; b.x = lx - b.w / 2; lx -= b.w + 12 * k; D.blocks.push(b); }
      let rx = cx + tw / 2 + 10 * k;
      for (const [t, r] of [['block', 0], ['block', 0], ['col', -HALF_PI]]) { const b = this.mk(S, t, 0, gy, { rot: r }); if (rx + b.w > w - 90) break; b.x = rx + b.w / 2; rx += b.w + 10 * k; D.blocks.push(b); }
      D.last = null; D.dirty = false;
    },
    load(S) {
      const D = S.data, arr = S.load('atl24', null);
      if (!Array.isArray(arr) || !arr.length) { this.ruin(S); return; }
      this.ruin(S); D.blocks = D.blocks.slice(0, 1);
      for (const q of arr) { if (!ATL_TYPES[q.t] || q.t === 'base') continue; const b = this.mk(S, q.t, q.x * S.w, D.gy - q.y * D.k, { gold: !!q.g }); this.setRot(b, (q.r || 0) * HALF_PI); b.x = clamp(b.x, b.w / 2, S.w - b.w / 2); b.y = Math.min(b.y, D.gy); D.blocks.push(b); }
      // falls etwas in der Luft hängt: fallen lassen
      D.blocks.forEach(b => { if (b.st === 'rest') b.st = 'fall'; });
    },
    save(S) {
      const D = S.data;
      S.save('atl24', D.blocks.filter(b => b.st !== 'fixed').map(b => ({ t: b.t, x: +(b.x / S.w).toFixed(4), y: Math.round((D.gy - b.y) / D.k), r: Math.round(b.rot / HALF_PI), g: b.gold ? 1 : 0 })));
      D.dirty = false;
    },
    feet(b) {
      if (b.rot === 0 && b.t === 'arch') { const leg = b.w * 0.2; return [[b.x - b.w / 2, b.x - b.w / 2 + leg], [b.x + b.w / 2 - leg, b.x + b.w / 2]]; }
      return [[b.x - b.w / 2, b.x + b.w / 2]];
    },
    top(b, k) {
      if (b.rot === 0) {
        if (b.t === 'roof') return [b.x - 9 * k, b.x + 9 * k];
        if (b.t === 'dome') return [b.x - b.w * 0.12, b.x + b.w * 0.12];
        if (b.t === 'statue' || b.t === 'pstat') return [b.x - 7 * k, b.x + 7 * k];
      }
      return [b.x - b.w / 2, b.x + b.w / 2];
    },
    surface(S, ivs, fromY, self) {
      const D = S.data; let best = D.gy, sup = null;
      for (const c of D.blocks) {
        if (c === self || (c.st !== 'rest' && c.st !== 'fixed')) continue;
        const ty = c.y - c.h; if (ty < fromY - 3 || ty >= best) continue;
        const tp = this.top(c, D.k);
        if (ivs.some(f => Math.min(f[1], tp[1]) - Math.max(f[0], tp[0]) > 0.5)) { best = ty; sup = c; }
      }
      return { y: best, c: sup };
    },
    land(S, b, v) {
      const D = S.data; b.st = 'rest'; b.vx = b.vy = b.vr = 0; D.dirty = true;
      const s = snd(), loud = clamp(v / 900, 0.05, 1);
      if (s && s.tone) s.tone({ freq: 90 + Math.random() * 30, slideTo: 50, dur: 0.18, type: 'sine', vol: 0.22 * loud });
      if (v > 250 && s && s.noise) s.noise({ dur: 0.25, vol: 0.12 * loud, bus: 'sfx', lowpass: 500 });
      if (v > 150) for (let i = 0; i < 6 + loud * 10; i++) D.splash.push({ x: b.x + rnd(-b.w / 2, b.w / 2), y: b.y, vx: rnd(-40, 40), vy: rnd(-50, -10), a: 0.6, sand: true });
    },
    // Statik: Schwerpunkt (inkl. Last von oben) muss über der Auflage liegen
    statics(S) {
      const D = S.data, k = D.k, R = D.blocks.filter(b => b.st === 'rest' || b.st === 'fixed');
      for (const b of R) { b._sup = []; b._kids = []; b._M = ATL_TYPES[b.t].m * b.w0 * b.h0; b._MX = b._M * b.x; }
      for (const b of R) {
        b._ground = b.st === 'fixed' || Math.abs(b.y - D.gy) < 1.5;
        if (b._ground) continue;
        const ft = this.feet(b);
        for (const c of R) {
          if (c === b || Math.abs(c.y - c.h - b.y) > 2.5) continue;
          const tp = this.top(c, k);
          for (const f of ft) {
            const L = Math.max(f[0], tp[0]), Rr = Math.min(f[1], tp[1]); if (Rr - L <= 0.5) continue;
            const ex = b._sup.find(q => q.c === c);
            if (ex) { ex.L = Math.min(ex.L, L); ex.R = Math.max(ex.R, Rr); } else { b._sup.push({ c, L, R: Rr }); c._kids.push(b); }
          }
        }
      }
      const ord = R.slice().sort((a, b) => a.y - b.y);
      for (const b of ord) {
        if (b._ground || !b._sup.length) continue;
        const com = b._MX / b._M, share = b._M / b._sup.length;
        for (const q of b._sup) { const px = clamp(com, q.L, q.R); q.c._M += share; q.c._MX += share * px; }
      }
      for (const b of ord) {
        if (b.st !== 'rest' || b._ground) continue;
        if (!b._sup.length) { b.st = 'fall'; b.vy = 0; continue; }
        let L = Infinity, Rr = -Infinity; for (const q of b._sup) { L = Math.min(L, q.L); Rr = Math.max(Rr, q.R); }
        const com = b._MX / b._M;
        if (com < L - 1) this.tip(S, b, -1, L); else if (com > Rr + 1) this.tip(S, b, 1, Rr);
      }
      // Höhe des höchsten Bauwerks
      let top = 0; for (const b of R) if (b.st === 'rest' && !(b.rot && b._ground)) top = Math.max(top, D.gy - (b.y - b.h));
      D.hgt = top;
    },
    tip(S, b, dir, px) {
      const D = S.data, grp = [b], seen = new Set([b]);
      for (let i = 0; i < grp.length; i++) for (const c of grp[i]._kids || []) if (!seen.has(c) && c.st === 'rest') { seen.add(c); grp.push(c); }
      grp.forEach(g => { g.st = g === b ? 'tip' : 'ride'; g.lead = b; });
      b.piv = { x: px, y: b.y }; b.ang = 0; b.av = dir * 0.25; b.dir = dir; b.grp = grp;
      const s = snd(); if (s && s.tone) s.tone({ freq: 140, slideTo: 70, dur: 0.6, type: 'sawtooth', vol: 0.03 });
      if (grp.length > 1 || b.h > 50 * D.k) this.onFall(S);
    },
    onFall(S) {
      const D = S.data;
      if (D.pos && (D.pos.mode === 'act' || D.pos.mode === 'look') && !D.pos.blamed) { D.pos.blamed = true; this.psay(D.pos, pick(['Das war ich nicht! Das war … die Strömung! 😅', 'Huch! Hab ich das angefasst? Nein!', 'Ups. Das nennt man dann wohl „Atlantis-Stil“.'])); return; }
      if (D.fallMsgT <= 0) { this.say(S, pick(ATL_FALL), 3); D.fallMsgT = 9; }
    },
    release(S, b) {
      // Kippgruppe wird zu frei fallenden, sich drehenden Teilen
      for (const g of b.grp) {
        const rx = g.x - b.piv.x, ry = g.y - g.h / 2 - b.piv.y, c = Math.cos(b.ang), sn = Math.sin(b.ang);
        const qx = rx * c - ry * sn, qy = rx * sn + ry * c;
        g.cx = b.piv.x + qx; g.cy = b.piv.y + qy; g.vx = -b.av * qy * 0.9; g.vy = b.av * qx * 0.9; g.vr = b.av * (g === b ? 1 : rnd(0.7, 1.2));
        g.rot = g.rot + b.ang; g.st = 'tumble'; g.lead = null;
      }
      b.grp = null;
    },
    hit(S, x, y) {
      const D = S.data;
      for (let i = D.blocks.length - 1; i >= 0; i--) {
        const b = D.blocks[i]; if (b.st !== 'rest' && b.st !== 'fall') continue;
        if (x > b.x - b.w / 2 - 6 && x < b.x + b.w / 2 + 6 && y > b.y - b.h - 6 && y < b.y + 4) return b;
      }
      return null;
    },
    hitPos(S, x, y) { const p = S.data.pos; return p && p.mode !== 'leave' && Math.hypot(x - (p.x + p.dir * 4 * p.s), y - (p.y - 30 * p.s)) < 62 * p.s; },
    say(S, txt, t) {
      const D = S.data; D.msg = { t: t || 3.5, txt };
      const lv = document.querySelector('#bg-tools .atl-live'); if (lv) lv.textContent = txt;
    },
    psay(p, txt) { p.say = txt; p.sayT = 3.6; const lv = document.querySelector('#bg-tools .atl-live'); if (lv) lv.textContent = 'Poseidon: ' + txt; },
    spawn(S, t, x, y, o) {
      const D = S.data, b = this.mk(S, t, x, y, Object.assign({ st: 'fall' }, o || {}));
      b.x = clamp(b.x, b.w / 2 + 2, S.w - b.w / 2 - 2);
      D.blocks.push(b); D.last = b; D.dirty = true;
      const free = D.blocks.filter(q => q.st !== 'fixed');
      if (free.length > 48) {
        const old = free.find(q => q.st === 'rest' && !(q._kids && q._kids.length)) || free[0];
        D.blocks.splice(D.blocks.indexOf(old), 1);
        for (let i = 0; i < 12; i++) D.bub.push({ x: old.x + rnd(-old.w / 2, old.w / 2), y: old.y - rnd(0, old.h), r: rnd(2, 5), v: rnd(40, 90) });
      }
      const s = snd(); if (s && s.tone) s.tone({ freq: 520, slideTo: 380, dur: 0.12, type: 'triangle', vol: 0.05 });
      return b;
    },
    quake(S) {
      const D = S.data;
      this.say(S, '🌊 Starkes Seebeben! Mal sehen, was stehen bleibt …', 3.5); BG.shake(16, 1600);
      D.quakeT = 2.8;
      for (let i = 0; i < 40; i++) D.splash.push({ x: rnd(0, S.w), y: D.gy - rnd(0, 6), vx: rnd(-40, 40), vy: rnd(-90, -20), a: 0.9, sand: true });
      const s = snd(); if (s && s.noise) s.noise({ dur: 1.4, vol: 0.3, bus: 'sfx', lowpass: 160 });
    },
    summon(S) {
      const D = S.data;
      const p = D.pos;
      if (p) {
        if (p.mode !== 'pass' && p.mode !== 'leave') return;
        // schon da: umdrehen und hinschwimmen statt zu verschwinden
        const tg = D.blocks.filter(b => b.st !== 'fixed').length ? this.target(S) : null;
        if (tg) { const side = tg.x > S.w / 2 ? -1 : 1; p.tgt = tg; p.mode = 'go'; p.tx = clamp(tg.x + side * 190 * p.s, 140 * p.s, S.w - 140 * p.s); p.ty = clamp(tg.y - tg.h - 70 * p.s, S.h * 0.2, S.h * 0.62); this.psay(p, 'Ja? Ich komme schon! 🔱'); }
        else this.psay(p, 'Du hast gerufen? Bau erst mal was! 🏛');
        return;
      }
      D.pNext = 0; this.say(S, '🔱 Poseidon wurde gerufen …', 2.5);
    },
    tools(S) {
      const D = S.data;
      let bar = document.getElementById('bg-tools');
      if (!bar) { bar = document.createElement('div'); bar.id = 'bg-tools'; document.body.appendChild(bar); }
      bar.className = 'bg-tools atl-tools'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Atlantis-Baukasten');
      bar.innerHTML = '<span class="atl-h">Baukasten</span>' + ATL_PALETTE.map(t => `<button type="button" data-b="${t}" aria-pressed="${D.held === t}" class="${D.held === t ? 'on' : ''}" title="${ATL_TYPES[t].n}" aria-label="${ATL_TYPES[t].n} bauen"><img src="${atlIcon(t)}" alt=""></button>`).join('') +
        '<button type="button" data-a="pos" class="atl-btn">🔱 Poseidon rufen</button><button type="button" data-a="quake" class="atl-btn">🌊 Seebeben</button>' +
        `<button type="button" data-a="reset" class="atl-btn">${D.resetAsk ? '✔ Wirklich neu?' : '🧹 Neu anfangen'}</button><span class="atl-hgt" aria-hidden="true"></span><span class="atl-live" aria-live="polite"></span>`;
      bar.onclick = e => {
        const b = e.target.closest('button'); if (!b) return;
        const S2 = BG.current(); if (!S2) return; const D2 = S2.data;
        if (b.dataset.b) {
          const t = b.dataset.b;
          if (e.detail === 0) { // Tastatur: auf das zuletzt gebaute Teil stapeln (oder in die Mitte)
            const L = D2.last && D2.blocks.includes(D2.last) && D2.last.st === 'rest' ? D2.last : null;
            this.spawn(S2, t, L ? L.x : S2.w / 2, S2.h * 0.2);
            this.say(S2, `${ATL_TYPES[t].n} fällt ${L ? 'auf das letzte Teil' : 'in die Mitte'}.`, 2.2);
          } else { D2.held = D2.held === t ? null : t; if (D2.held) this.say(S2, `${ATL_TYPES[t].n}: klicke ins Meer, um sie abzusetzen.`, 2.5); }
        } else if (b.dataset.a === 'pos') this.summon(S2);
        else if (b.dataset.a === 'quake') this.quake(S2);
        else if (b.dataset.a === 'reset') {
          if (!D2.resetAsk) { D2.resetAsk = true; clearTimeout(D2.resetTO); D2.resetTO = setTimeout(() => { D2.resetAsk = false; if (S2.stage) this.tools(S2); }, 3500); }
          else { D2.resetAsk = false; S2.save('atl24', null); this.ruin(S2); this.say(S2, '🧹 Alles wieder wie am Anfang – Ruinen im Sand.', 3); }
        }
        this.tools(S2);
        const sel = b.dataset.b ? `[data-b="${b.dataset.b}"]` : `[data-a="${b.dataset.a}"]`; const nb = document.querySelector(`#bg-tools ${sel}`); if (nb) nb.focus();
      };
    },
    stageChange(S, on) {
      const D = S.data;
      if (on) { this.tools(S); this.say(S, 'Baustein im Baukasten wählen, dann ins Meer klicken. Wackelige Türme fallen um! 🏛', 5); }
      else { D.held = null; const b = document.getElementById('bg-tools'); if (b) b.remove(); }
    },
    destroy() { const b = document.getElementById('bg-tools'); if (b && b.classList.contains('atl-tools')) b.remove(); },
    pointer(S, type, p) {
      const D = S.data, s = snd();
      if (type === 'down') {
        if (!p.bg) return;
        if (D.held) {
          const T = ATL_TYPES[D.held]; this.spawn(S, D.held, p.x, Math.min(p.y + T.h * D.k / 2, D.gy)); D.held = null;
          if (S.stage) this.tools(S); return true;
        }
        if (this.hitPos(S, p.x, p.y)) { this.poke(S); return true; }
        const hb = this.hit(S, p.x, p.y);
        if (hb) {
          if (hb.rot) { this.setRot(hb, 0); hb.x = p.x; hb.y = p.y + hb.h / 2; }
          hb.st = 'drag'; D.drag = { b: hb, ox: hb.x - p.x, oy: hb.y - p.y, lx: p.x, ly: p.y, lt: performance.now(), vx: 0, vy: 0 };
          if (s && s.tone) s.tone({ freq: 180, dur: 0.1, type: 'triangle', vol: 0.07 });
          return true;
        }
        const B = D.bucket;
        if (Math.hypot(p.x - B.x, p.y - (B.by - 18)) < 40) { if (B.st === 'idle') { B.st = 'up'; B.k = 0; } return true; }
        for (const j of D.jelly) if (Math.hypot(p.x - j.x, p.y - j.y) < 36) { j.boost = 1; for (let i = 0; i < 8; i++) D.bub.push({ x: j.x + rnd(-10, 10), y: j.y, r: rnd(2, 4), v: rnd(40, 80) }); if (s && s.tone) s.tone({ freq: 880, slideTo: 1320, dur: 0.3, type: 'sine', vol: 0.05 }); return true; }
        for (let i = 0; i < 12; i++) D.bub.push({ x: p.x + rnd(-8, 8), y: p.y, r: rnd(2, 6), v: rnd(40, 80) });
        return true;
      }
      if (type === 'move' && D.drag) {
        const d = D.drag, b = d.b, now = performance.now(), ddt = Math.max(1, now - d.lt) / 1000;
        d.vx = lerp(d.vx, (p.x - d.lx) / ddt, 0.5); d.vy = lerp(d.vy, (p.y - d.ly) / ddt, 0.5); d.lx = p.x; d.ly = p.y; d.lt = now;
        b.x = clamp(p.x + d.ox, b.w / 2, S.w - b.w / 2); b.y = Math.min(p.y + d.oy, D.gy); return;
      }
      if (type === 'up' && D.drag) {
        const d = D.drag, b = d.b; D.drag = null;
        if (performance.now() - d.lt > 120) d.vx = d.vy = 0;
        b.st = 'fall'; b.vx = clamp(d.vx * 0.5, -500, 500); b.vy = clamp(d.vy * 0.3, -300, 500); D.last = b; D.dirty = true;
      }
    },
    cursor(S, x, y) {
      const D = S.data; if (D.drag || D.held) return 'grabbing';
      if (this.hitPos(S, x, y)) return 'pointer';
      if (this.hit(S, x, y)) return 'grab';
      if (Math.hypot(x - D.bucket.x, y - (D.bucket.by - 18)) < 40) return 'pointer';
      if (D.jelly.some(j => Math.hypot(x - j.x, y - j.y) < 36)) return 'pointer';
      return '';
    },
    // ---------------- Poseidon ----------------
    target(S) {
      const D = S.data;
      const tops = D.blocks.filter(b => b.st === 'rest' && !(b._kids && b._kids.some(c => c.st === 'rest')) && b.x > 60 && b.x < S.w - 60);
      if (!tops.length) return null;
      tops.sort((a, b) => (a.y - a.h) - (b.y - b.h));
      return pick(tops.slice(0, Math.min(3, tops.length)));
    },
    newPos(S) {
      const D = S.data, w = S.w, h = S.h, dir = pick([1, -1]), s = clamp(h / 780, 0.65, 1.2);
      const p = { x: dir > 0 ? -240 : w + 240, y: h * rnd(0.25, 0.38), dir, s, mode: 'pass', t: 0, say: null, sayT: 0, laugh: 0, zap: 0, aim: null };
      const tg = D.blocks.filter(b => b.st !== 'fixed').length >= 3 ? this.target(S) : null;
      if (tg) {
        p.tgt = tg; p.mode = 'go';
        const side = tg.x > w / 2 ? -1 : 1; // auf der Seite mit mehr Platz
        p.tx = clamp(tg.x + side * 190 * s, 140 * s, w - 140 * s); p.ty = clamp(tg.y - tg.h - 70 * s, h * 0.2, h * 0.62);
      } else { p.tx = dir > 0 ? w + 260 : -260; p.ty = p.y; }
      D.pos = p;
    },
    rate(S) {
      const D = S.data, m = Math.round(D.hgt / (24 * D.k)), n = D.blocks.filter(b => b.st !== 'fixed').length, gold = D.blocks.filter(b => b.gold).length;
      if (D.hgt > S.h * 0.45) return `Bei meinem Dreizack! ${m} Meter hoch! 😮`;
      if (gold >= 4) return 'So viel Gold … ich fühl mich wie zu Hause. ✨';
      if (n >= 14) return `${n} Bausteine! Das wird ja eine richtige Stadt.`;
      return pick(['Hmm … etwas schief, aber mit Herz. 7 von 10 Dreizacken.', 'Ist das … Kunst? Ich glaube, das ist Kunst.', 'Meine Quallen hätten das nicht besser gekonnt.', 'Fehlt da nicht noch ein Giebel?', 'Schön! Aber wo ist der Thron für MICH?', `${m} Meter. Für Landbewohner gar nicht schlecht.`, 'Ich nehme das mal genauer unter die Lupe … 🔍']);
    },
    poke(S) {
      const D = S.data, p = D.pos; if (!p) return;
      p.laugh = 1.6; this.psay(p, pick(['Hohoho! Das kitzelt! 😆', 'Hey! Nicht am Bart ziehen!', 'Wer stupst da den Meeresgott?', 'Hihi – ich mein: HOHO! (majestätisch)']));
      const s = snd(); if (s && s.tone) [392, 330, 262].forEach((f, i) => s.tone({ freq: f, dur: 0.16, type: 'triangle', vol: 0.06, at: s.now ? s.now() + i * 0.11 : undefined }));
      for (let i = 0; i < 14; i++) D.bub.push({ x: p.x + rnd(-30, 30), y: p.y - 40 * p.s, r: rnd(2, 5), v: rnd(50, 100) });
      if (p.mode === 'go' || p.mode === 'look') { p.mode = 'look'; p.t = 2.2; }
    },
    pAct(S, p) {
      const D = S.data, b = p.tgt, s = snd(), k = D.k;
      if (p.act === 'gild') {
        if (p.t > 0.5 && !p.done) {
          p.done = true; const chain = [b]; let c = b; for (let i = 0; i < 3 && c && c._sup && c._sup.length; i++) { c = c._sup[0].c; if (c.st !== 'fixed') chain.push(c); }
          chain.forEach(q => { q.gold = true; for (let i = 0; i < 10; i++) D.splash.push({ x: q.x + rnd(-q.w / 2, q.w / 2), y: q.y - rnd(0, q.h), vx: rnd(-30, 30), vy: rnd(-50, -10), a: 1, gold: true }); });
          D.dirty = true; this.psay(p, pick(['Ein bisschen Gold hat noch nie geschadet. ✨', 'Zack – vergoldet! Gern geschehen.', 'Jetzt sieht es nach Atlantis aus!']));
          if (s && s.tone) [784, 988, 1319].forEach((f, i) => s.tone({ freq: f, dur: 0.5, type: 'sine', vol: 0.05, at: s.now ? s.now() + i * 0.08 : undefined }));
        }
        p.zap = p.t < 1.2 ? 1 : Math.max(0, p.zap - 0.05);
        return p.t > 3;
      }
      if (p.act === 'statue') {
        if (p.t > 0.6 && !p.done) { p.done = true; this.spawn(S, 'pstat', b.x, b.y - b.h - 60 * k, { gold: true }); this.psay(p, pick(['Da fehlte noch was: ICH. 🗿', 'Eine kleine Statue von mir. Ganz bescheiden.', 'So. Jetzt ist es perfekt.'])); }
        p.zap = p.t < 0.9 ? 0.6 : 0; return p.t > 3.2;
      }
      if (p.act === 'lift') {
        if (!p.done) { p.done = true; b.st = 'lift'; b.lift = { x0: b.x, y0: b.y, dx: (Math.random() < 0.5 ? -1 : 1) * rnd(0.15, 0.45) * b.w, u: 0 }; this.psay(p, 'Nur mal kurz anheben … und wieder hin. Passt schon!'); }
        if (b.st === 'lift') {
          const L = b.lift; L.u = Math.min(1, L.u + S.dt / 2.4);
          b.x = L.x0 + L.dx * L.u; b.y = L.y0 - Math.sin(L.u * Math.PI) * 60 * k;
          if (L.u >= 1) { b.st = 'fall'; b.vy = 0; }
        }
        p.zap = b.st === 'lift' ? 0.5 : 0; return p.t > 4.2;
      }
      if (p.act === 'sneeze') {
        p.sneeze = p.t < 1.3 ? 1 : p.t < 2 ? 2 : 0;
        if (p.t < 1.3 && !p.s1) { p.s1 = true; this.psay(p, 'Ha … haa … haaa …'); }
        if (p.t >= 1.3 && !p.done) {
          p.done = true; this.psay(p, 'HATSCHIII!! 🤧'); BG.shake(5, 400);
          for (const q of D.blocks) if (q.st === 'rest' && D.gy - q.y > 40 * k) q.x += p.dir * rnd(2, 9) * clamp((D.gy - q.y) / (200 * k), 0.3, 1.6);
          for (let i = 0; i < 30; i++) D.bub.push({ x: p.x + p.dir * rnd(20, 200) * p.s, y: p.y - 60 * p.s + rnd(-30, 30), r: rnd(2, 6), v: rnd(30, 90) });
          if (s && s.noise) s.noise({ dur: 0.5, vol: 0.25, bus: 'sfx', highpass: 900 });
        }
        if (p.t > 3.2 && !p.s2) { p.s2 = true; if (!p.blamed) this.psay(p, 'Oh. Ähm. Gesundheit, Poseidon. 😅'); }
        return p.t > 5.4;
      }
      if (p.act === 'approve') {
        // „Fachgeprüfte Abnahme“: nur so darf Atlantis erstrahlen (wirkt zugleich als Abklingzeit)
        if (p.t < 2.2) { p.look = 1.5; p.brow = Math.sin(p.t * 5) * 2; if (!p.s1) { p.s1 = true; this.psay(p, 'Moment … ich prüfe fachmännisch. 🔍📋'); } }
        else if (!p.done) {
          p.done = true; D.bless = 90; D.apCD = 240; D.stamp = { x: b.x, y: b.y - b.h - 40 * k, t: 0 };
          this.psay(p, 'Fachgeprüfte Abnahme: BESTANDEN! ✅ Atlantis darf erstrahlen!');
          if (s && s.tone) [523.3, 659.3, 784, 1046.5].forEach((f, i) => s.tone({ freq: f, dur: 0.7, type: 'triangle', vol: 0.06, at: s.now ? s.now() + i * 0.13 : undefined }));
        }
        p.aim = p.t > 2.2 ? -1.2 + Math.sin(p.t * 6) * 0.3 : p.aim; p.zap = p.t > 2.2 && p.t < 3 ? 1 : Math.max(0, p.zap - 0.05);
        return p.t > 5;
      }
      if (p.act === 'cheer') {
        if (!p.done) { p.done = true; this.psay(p, 'Majestätisch! Das erkläre ich zum Weltwunder! 🏆'); if (s && s.tone) [523.3, 659.3, 784, 1046.5].forEach((f, i) => s.tone({ freq: f, dur: 0.7, type: 'triangle', vol: 0.06, at: s.now ? s.now() + i * 0.13 : undefined })); }
        p.aim = -1.2 + Math.sin(p.t * 6) * 0.3; p.laugh = p.t < 2.5 ? 0.5 : 0;
        if (Math.random() < 0.5) D.splash.push({ x: rnd(0, S.w), y: -5, vx: rnd(-20, 20), vy: rnd(40, 90), a: 1, gold: true });
        return p.t > 4.2;
      }
      return true;
    },
    posStep(S, dt) {
      const D = S.data, w = S.w;
      D.pNext -= dt; D.apCD = Math.max(0, (D.apCD || 0) - dt);
      if (!D.pos && D.pNext < 0) { this.newPos(S); D.pNext = rnd(75, 130); }
      const p = D.pos; if (!p) return;
      p.t += dt; p.laugh = Math.max(0, p.laugh - dt); if (p.sayT > 0) p.sayT -= dt;
      const move = sp => { const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy); if (d > 2) { const v = Math.min(d, sp * dt); p.x += dx / d * v; p.y += dy / d * v; if (Math.abs(dx) > 8) p.dir = dx > 0 ? 1 : -1; } return d; };
      if (p.tgt && (p.mode === 'go' || p.mode === 'look') && (p.tgt.st !== 'rest' || !D.blocks.includes(p.tgt))) {
        this.psay(p, pick(['Ich wollte doch nur gucken! 😮', 'Na gut, dann eben nicht.'])); p.mode = 'leave'; p.tx = p.dir > 0 ? w + 280 : -280; p.ty = p.y - 40;
      }
      if (p.mode === 'go') { if (move(150 * p.s) < 6) { p.mode = 'look'; p.t = 0; this.psay(p, this.rate(S)); } }
      else if (p.mode === 'look') {
        p.dir = p.tgt.x > p.x ? 1 : -1; p.look = 1.2; p.brow = Math.sin(p.t * 3) * 1.5;
        if (p.t > 3) {
          const b = p.tgt, flat = b.rot !== 0 || !['roof', 'dome', 'statue', 'pstat'].includes(b.t);
          const opts = ['gild', 'lift', 'sneeze']; if (flat) opts.push('statue', 'statue'); if (D.lit) opts.push('cheer');
          const worthy = (D.crown || D.hgt > S.h * 0.38) && !D.lit && D.apCD <= 0;
          p.act = worthy && Math.random() < 0.85 ? 'approve' : pick(opts); p.mode = 'act'; p.t = 0; p.done = false; p.brow = 0;
        }
      } else if (p.mode === 'act') {
        const b = p.tgt, sx = p.x + p.dir * 30 * p.s, sy = p.y - 30 * p.s;
        p.aim = Math.atan2((b.y - b.h / 2) - sy, (b.x - sx) * p.dir) - 0.1;
        if (this.pAct(S, p)) { p.mode = 'leave'; p.aim = null; p.zap = 0; p.sneeze = 0; p.tx = p.dir > 0 ? w + 280 : -280; p.ty = p.y - 30; }
      } else { if (move((p.mode === 'pass' ? 75 : 130) * p.s) < 10) D.pos = null; if (p.mode === 'pass' && !p.said && Math.abs(p.x - w / 2) < 60) { p.said = true; this.psay(p, pick(['Hier war doch mal eine Stadt … 🤔', 'Baut mir mal jemand was Schönes?', 'Dreizack poliert, Bart gekämmt – und keiner baut was.'])); } }
      if (Math.random() < 0.25) D.bub.push({ x: p.x, y: p.y - 40 * p.s, r: rnd(2, 4), v: rnd(40, 70) });
    },
    drawPos(S, ctx) {
      const st = S.data.stamp;
      if (st) { st.t += S.dt; const al = st.t < 0.3 ? st.t / 0.3 : Math.max(0, 1 - (st.t - 3) / 1.5); if (al <= 0) S.data.stamp = null; else { const sc = st.t < 0.3 ? 2 - st.t / 0.3 : 1; ctx.save(); ctx.globalAlpha = al; ctx.translate(st.x, st.y); ctx.rotate(-0.18); ctx.scale(sc, sc); ctx.strokeStyle = '#3ad07a'; ctx.lineWidth = 4; BG.U.rr(ctx, -96, -26, 192, 52, 8); ctx.stroke(); ctx.fillStyle = 'rgba(10,40,30,.55)'; ctx.fill(); ctx.fillStyle = '#7dffb0'; ctx.font = 'bold 17px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✅ FACHGEPRÜFT', 0, -7); ctx.font = '12px system-ui,sans-serif'; ctx.fillText('Abnahme: Poseidon', 0, 12); ctx.restore(); } }
      const D = S.data, p = D.pos; if (!p) return;
      // Blitz zum Ziel
      if (p.zap > 0.3 && p.tgt && p.tipX != null) {
        const b = p.tgt, ex = b.x, ey = b.y - b.h / 2;
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(255,236,150,${p.zap})`; ctx.lineWidth = 3; ctx.shadowColor = '#ffd76a'; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.moveTo(p.tipX, p.tipY);
        for (let i = 1; i <= 8; i++) { const u = i / 8; ctx.lineTo(lerp(p.tipX, ex, u) + (i < 8 ? rnd(-10, 10) : 0), lerp(p.tipY, ey, u) + (i < 8 ? rnd(-10, 10) : 0)); }
        ctx.stroke(); ctx.restore();
      }
      if (p.tgt && p.tgt.st === 'lift') { const b = p.tgt; ctx.save(); ctx.strokeStyle = 'rgba(200,240,255,.7)'; ctx.fillStyle = 'rgba(160,220,255,.15)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(b.x, b.y - b.h / 2, b.w * 0.7 + 10, b.h * 0.7 + 12, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore(); }
      poseidon2(ctx, p, S.t);
      if (p.sayT > 0 && p.say) {
        ctx.save(); ctx.globalAlpha = Math.min(1, p.sayT * 2); ctx.font = '600 14px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const tw = Math.min(ctx.measureText(p.say).width + 26, S.w - 20), hx = p.x + p.dir * 14 * p.s, bx = clamp(hx - tw / 2, 10, S.w - tw - 10), by = Math.max(8, p.y - 150 * p.s);
        ctx.fillStyle = 'rgba(255,255,255,.95)'; rr(ctx, bx, by, tw, 32, 14); ctx.fill();
        ctx.beginPath(); ctx.moveTo(clamp(hx, bx + 16, bx + tw - 16) - 7, by + 31); ctx.lineTo(clamp(hx, bx + 16, bx + tw - 16), by + 44); ctx.lineTo(clamp(hx, bx + 16, bx + tw - 16) + 6, by + 31); ctx.fill();
        ctx.fillStyle = '#0a2a44'; ctx.fillText(p.say, bx + tw / 2, by + 16, tw - 16); ctx.restore();
      }
    },
    drawBlock(ctx, b, t, lit) {
      ctx.save();
      const L = b.st === 'tip' ? b : b.st === 'ride' ? b.lead : null;
      if (L && L.piv) { ctx.translate(L.piv.x, L.piv.y); ctx.rotate(L.ang); ctx.translate(-L.piv.x, -L.piv.y); }
      if (b.st === 'tumble') ctx.translate(b.cx, b.cy); else ctx.translate(b.x, b.y - b.h / 2);
      ctx.rotate(b.rot);
      if (b.gold && lit) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35; const r = Math.max(b.w0, b.h0) * 1.3; ctx.drawImage(glow('rgba(255,210,110,.7)', 64), -r / 2, -r / 2, r, r); ctx.restore(); }
      atlShape(ctx, b.t, b.w0, b.h0, b.gold, lit, b.seed, t);
      ctx.restore();
    },
    physics(S, dt) {
      const D = S.data, w = S.w;
      if (D.quakeT > 0) {
        D.quakeT -= dt;
        const amp = clamp(D.quakeT / 1.2, 0.3, 1);
        for (const b of D.blocks) if (b.st === 'rest' && !(Math.abs(b.y - D.gy) < 1.5)) b.x += (Math.sin(S.t * 34 + b.id) * 3.4 + Math.sin(S.t * 13 + b.id * 2) * 1.6) * D.k * amp + rnd(-0.8, 0.8);
      }
      this.statics(S);
      for (const b of D.blocks) {
        if (b.st === 'fall') {
          b.vy += ATL_G * dt; b.x += b.vx * dt; b.vx *= Math.max(0, 1 - 2 * dt); b.x = clamp(b.x, b.w / 2, w - b.w / 2);
          const ny = b.y + b.vy * dt;
          if (b.vy > 0) { const sf = this.surface(S, this.feet(b), b.y, b); if (ny >= sf.y) { b.y = sf.y; this.land(S, b, b.vy); continue; } }
          b.y = ny;
        } else if (b.st === 'tip') {
          b.av += b.dir * (700 * D.k / Math.max(50 * D.k, b.h)) * dt; b.ang += b.av * dt;
          if (Math.abs(b.ang) > 0.55) this.release(S, b);
        } else if (b.st === 'tumble') {
          b.vy += ATL_G * dt; b.cx += b.vx * dt; b.rot += b.vr * dt;
          const c = Math.abs(Math.cos(b.rot)), sn = Math.abs(Math.sin(b.rot)), hw = (b.w0 * c + b.h0 * sn) / 2, hh = (b.w0 * sn + b.h0 * c) / 2;
          b.cx = clamp(b.cx, hw, w - hw);
          const prevB = b.cy + hh; b.cy += b.vy * dt;
          if (b.vy > 0) {
            const sf = this.surface(S, [[b.cx - hw * 0.7, b.cx + hw * 0.7]], prevB, b);
            if (b.cy + hh >= sf.y) { this.layFlat(b); b.x = clamp(b.cx, b.w / 2, w - b.w / 2); b.y = sf.y; this.land(S, b, b.vy); }
          }
        }
      }
      if (D.dirty && !D.drag && D.blocks.every(b => b.st === 'rest' || b.st === 'fixed')) this.save(S);
      // leuchtet die Stadt? (Giebel/Kuppel/Statue hoch oben, Rekordhöhe oder Poseidons Segen)
      D.bless = Math.max(0, D.bless - dt);
      const crown = D.crown = D.blocks.some(b => b.st === 'rest' && b.rot === 0 && ['roof', 'dome'].includes(b.t) && D.gy - b.y > 100 * D.k);
      if ((crown || D.hgt > S.h * 0.38) && !D.lit && !D.hinted && !D.pos) { D.hinted = true; this.say(S, '🏛 Sieht fertig aus! Nur Poseidon darf Atlantis nach seiner fachgeprüften Abnahme erstrahlen lassen – ruf ihn doch! 🔱', 5); }
      if (!crown && D.hgt < S.h * 0.3) D.hinted = false;
      const lit = D.bless > 0;
      if (lit && !D.lit) {
        D.built++; S.save('atl_built', D.built); this.say(S, `✨ Atlantis erstrahlt wieder! (schon ${D.built}× geschafft)`, 5);
        const s = snd(); if (s && s.tone) [523.3, 659.3, 784, 1046.5, 1318.5].forEach((f, i) => s.tone({ freq: f, dur: 0.8, type: 'triangle', vol: 0.06, at: s.now ? s.now() + i * 0.12 : undefined }));
      }
      D.lit = lit;
      if (D.hgt > D.rec + 1 && D.blocks.every(b => b.st === 'rest' || b.st === 'fixed') && !D.drag) { D.rec = D.hgt; S.save('atl_rec', Math.round(D.rec)); }
      const hl = document.querySelector('#bg-tools .atl-hgt');
      if (hl) { const txt = `📏 ${Math.round(D.hgt / (24 * D.k))} m · 🏆 ${Math.round(D.rec / (24 * D.k))} m`; if (hl.textContent !== txt) hl.textContent = txt; }
    },
    draw(S) {
      const { ctx, w, h, t } = S, D = S.data, gy = D.gy, dt = Math.min(S.dt, 0.05);
      D.fallMsgT -= dt;
      this.physics(S, dt);
      fillSky(S, ['#0b6a9a', '#074a78', '#042a4a', '#021a30']);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 7; i++) { const x = w * (0.05 + i * 0.15) + Math.sin(t * 0.25 + i) * 40; const gr = ctx.createLinearGradient(0, 0, 0, h * 0.85); gr.addColorStop(0, `rgba(160,230,255,${0.11 + 0.05 * Math.sin(t * 0.6 + i * 2)})`); gr.addColorStop(1, 'rgba(160,230,255,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x - 20, 0); ctx.lineTo(x + 34, 0); ctx.lineTo(x + 160, h * 0.85); ctx.lineTo(x + 50, h * 0.85); ctx.fill(); }
      ctx.restore();
      const city = S.cache(D.lit ? 'cityLit' : 'city', w, h, g => atlCity(g, w, gy, D.lit));
      ctx.drawImage(city, 0, 0, w, h);
      const floor = S.cache('floor2', w, h, g => {
        g.fillStyle = '#0a3456'; ridge(g, w, gy - 8, 30, 4); g.fill();
        const sg = g.createLinearGradient(0, gy, 0, h); sg.addColorStop(0, '#d2bd8e'); sg.addColorStop(1, '#9c875e'); g.fillStyle = sg; g.fillRect(0, gy, w, h - gy);
        const r = seeded(2); g.fillStyle = 'rgba(0,0,0,.08)'; for (let i = 0; i < 260; i++) g.fillRect(r() * w, gy + r() * (h - gy), 2, 1);
        for (let i = 0; i < 18; i++) { g.fillStyle = ['#f2e6d0', '#e8c0b0', '#d0e0e8'][i % 3]; g.beginPath(); g.ellipse(r() * w, gy + 6 + r() * (h - gy - 10), 3, 2, r() * 3, 0, TAU); g.fill(); }
        amphora(g, w * 0.62, gy + 10, 0.8, 0.1); amphora(g, w * 0.66, gy + 16, 0.7, 1.3); amphora(g, w * 0.35, gy + 14, 0.75, -0.15);
        g.save(); g.translate(w * 0.42, gy + 22); g.fillStyle = '#6a4220'; g.fillRect(-22, -16, 44, 18); g.fillStyle = '#7a5230'; g.beginPath(); g.moveTo(-22, -16); g.lineTo(-18, -28); g.lineTo(18, -28); g.lineTo(22, -16); g.fill(); g.fillStyle = '#e0b040'; g.fillRect(-3, -20, 6, 8); g.restore();
      });
      ctx.drawImage(floor, 0, 0, w, h);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(200,240,255,.09)'; ctx.lineWidth = 2;
      for (let i = 0; i < 9; i++) { ctx.beginPath(); for (let x = 0; x <= w; x += 24) { const y = gy + 6 + i * (h - gy) / 9 + Math.sin(x * 0.03 + t * 1.3 + i * 1.7) * 5 + Math.sin(x * 0.011 - t * 0.8 + i) * 4; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }
      ctx.restore();
      // Seegras hinter den Bauten
      for (const sw of D.weed) { ctx.strokeStyle = sw.c; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sw.x, gy + 6); for (let k = 1; k <= 6; k++) ctx.lineTo(sw.x + Math.sin(t * 1.2 + sw.p + k * 0.6) * k * 2.4, gy + 6 - sw.hgt * k / 6); ctx.stroke(); }
      if (D.lit) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.25 + 0.1 * Math.sin(t * 2);
        ctx.drawImage(glow('rgba(255,220,120,.8)', 128), w * 0.15, gy - h * 0.6, w * 0.7, h * 0.7); ctx.restore();
        if (Math.random() < 0.3) D.splash.push({ x: rnd(0.2, 0.8) * w, y: gy - rnd(0, h * 0.4), vx: rnd(-10, 10), vy: rnd(-30, -10), a: 1, gold: true });
      }
      // Bauwerke
      for (const b of D.blocks) if (b.st !== 'drag') this.drawBlock(ctx, b, t, D.lit);
      // Krabbe
      const cr = D.crab; if (cr.pause > 0) cr.pause -= dt; else { cr.x += cr.dir * 26 * dt; cr.ph += dt * 14; if (cr.x > w - 20 || cr.x < 20 || Math.random() < 0.003) { cr.dir *= -1; cr.pause = rnd(0.5, 2); } }
      this.crab(ctx, cr.x, gy + 18, cr.ph, cr.pause > 0);
      // Quallen
      for (const j of D.jelly) {
        j.ph += dt * (1.6 + j.boost * 3); j.boost = Math.max(0, j.boost - dt * 0.6);
        const pulse = Math.sin(j.ph); j.y -= (pulse > 0 ? pulse * 14 : -4) * dt; j.x += j.vx * dt;
        if (j.y < h * 0.12) j.y = h * 0.6; if (j.x < -40) j.x = w + 40; if (j.x > w + 40) j.x = -40;
        const bw = 22 + pulse * 3, bh = 16 - pulse * 2;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.5 + j.boost * 0.5; ctx.drawImage(glow(`rgba(${j.col},.6)`, 64), j.x - 50, j.y - 46, 100, 90);
        ctx.fillStyle = `rgba(${j.col},.55)`; ctx.beginPath(); ctx.ellipse(j.x, j.y, bw, bh, 0, Math.PI, TAU); ctx.quadraticCurveTo(j.x, j.y + 6, j.x - bw, j.y); ctx.fill();
        ctx.strokeStyle = `rgba(${j.col},.5)`; ctx.lineWidth = 1.5;
        for (let k = -3; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(j.x + k * 5, j.y + 2); for (let q = 1; q <= 5; q++) ctx.lineTo(j.x + k * 5 + Math.sin(t * 3 + q + k) * 3, j.y + 2 + q * 9); ctx.stroke(); }
        ctx.restore();
      }
      // Fischschwärme
      for (const sc of D.schools) {
        sc.x += sc.dir * sc.v * dt * (D.lit ? 1.6 : 1); sc.y += Math.sin(t * 0.5 + sc.v) * 0.3;
        if (sc.x > w + 120) { sc.dir = -1; sc.y = rnd(0.2, 0.6) * h; } if (sc.x < -120) { sc.dir = 1; sc.y = rnd(0.2, 0.6) * h; }
        if (D.pos && Math.abs(D.pos.x - sc.x) < 200) sc.y += (sc.y < D.pos.y ? -1 : 1) * 40 * dt;
        for (const f of sc.fish) fish(ctx, sc.x + f.ox + Math.sin(t + f.ph) * 6, sc.y + f.oy + Math.cos(t * 1.3 + f.ph) * 4, 1, sc.dir, sc.col, t, f.ph);
      }
      this.posStep(S, dt); this.drawPos(S, ctx);
      this.bucket(S, ctx, dt);
      // gezogenes Teil und Baustein in der Hand obendrauf
      if (D.drag) { const b = D.drag.b; ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 8; this.drawBlock(ctx, b, t, D.lit); ctx.restore(); }
      if (D.held && S.mouse.inside) {
        const T = ATL_TYPES[D.held], W = T.w * D.k, H = T.h * D.k;
        ctx.save(); ctx.globalAlpha = 0.75; ctx.translate(S.mouse.x, S.mouse.y); atlShape(ctx, D.held, W, H, false, false, 0, t); ctx.restore();
        const sf = this.surface(S, [[S.mouse.x - W / 2, S.mouse.x + W / 2]], S.mouse.y + H / 2, null);
        ctx.save(); ctx.setLineDash([5, 5]); ctx.strokeStyle = 'rgba(220,245,255,.6)'; ctx.lineWidth = 1.5; ctx.strokeRect(S.mouse.x - W / 2, sf.y - H, W, H); ctx.restore();
      }
      if (Math.random() < 0.15) D.bub.push({ x: rnd(0, w), y: h, r: rnd(1.5, 4), v: rnd(30, 60) });
      ctx.strokeStyle = 'rgba(200,240,255,.6)'; ctx.lineWidth = 1;
      D.bub = D.bub.filter(b => { b.y -= b.v * dt; b.x += Math.sin(b.y * 0.05) * 0.4; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.stroke(); return b.y > -10; });
      if (D.bub.length > 400) D.bub.splice(0, D.bub.length - 400);
      D.splash = D.splash.filter(q => { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.sand ? 40 : q.gold && q.vy > 0 ? 0 : -5) * dt; q.a -= dt * (q.gold ? 0.5 : 0.8); if (q.a <= 0) return false; ctx.globalAlpha = q.a; ctx.fillStyle = q.gold ? '#ffe08a' : q.water ? '#bfeaff' : '#d8c49a'; ctx.fillRect(q.x, q.y, q.gold ? 2.5 : 2, q.gold ? 2.5 : 2); return true; });
      ctx.globalAlpha = 1;
      if (D.msg) {
        D.msg.t -= dt; if (D.msg.t <= 0) D.msg = null;
        else { const a = Math.min(1, D.msg.t * 2); ctx.globalAlpha = a; ctx.font = `600 ${w < 760 ? 13 : 17}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const tw2 = Math.min(ctx.measureText(D.msg.txt).width + 34, w - 20); ctx.fillStyle = 'rgba(2,24,44,.7)'; const my = w < 760 ? h * 0.45 : h * 0.1; rr(ctx, w / 2 - tw2 / 2, my - 20, tw2, 40, 20); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(D.msg.txt, w / 2, my, tw2 - 20); ctx.globalAlpha = 1; }
      }
    },
    crab(ctx, x, y, ph, still) {
      ctx.save(); ctx.translate(x, y);
      ctx.strokeStyle = '#c0442a'; ctx.lineWidth = 2;
      for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { const a = still ? 0 : Math.sin(ph + k * 2) * 3; ctx.beginPath(); ctx.moveTo(sd * 6, -2); ctx.lineTo(sd * (12 + k * 2), -6 + a); ctx.lineTo(sd * (15 + k * 3), 2 + a); ctx.stroke(); }
      ctx.fillStyle = '#e0583a'; ctx.beginPath(); ctx.ellipse(0, -4, 11, 7, 0, 0, TAU); ctx.fill();
      for (const sd of [-1, 1]) { ctx.beginPath(); ctx.arc(sd * 14, -12 + (still ? Math.sin(ph * 0.3) * 2 : 0), 4.5, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = '#e0583a'; ctx.beginPath(); ctx.moveTo(-3, -10); ctx.lineTo(-4, -16); ctx.moveTo(3, -10); ctx.lineTo(4, -16); ctx.stroke();
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(-4, -17, 1.8, 0, TAU); ctx.arc(4, -17, 1.8, 0, TAU); ctx.fill();
      ctx.restore();
    },
    bucket(S, ctx, dt) {
      const D = S.data, B = D.bucket, top = 24;
      if (B.st === 'up') { B.k += dt / 1.5; B.y = lerp(B.by, top, Math.sin(Math.min(1, B.k) * Math.PI / 2)); if (B.k >= 1) { B.st = 'down'; B.k = 0; for (let i = 0; i < 14; i++) D.splash.push({ x: B.x + rnd(-14, 14), y: top, vx: rnd(-50, 50), vy: rnd(-60, -10), a: 0.9, water: true }); } }
      else if (B.st === 'down') { B.k += dt / 1.3; B.y = lerp(top, B.by, 1 - Math.cos(Math.min(1, B.k) * Math.PI / 2)); if (B.k >= 1) { B.st = 'pour'; B.k = 0; } }
      else if (B.st === 'pour') {
        B.k += dt / 1.4; B.rot = -Math.sin(Math.min(1, B.k) * Math.PI) * 1.4;
        if (B.k < 0.8) for (let i = 0; i < 3; i++) D.splash.push({ x: B.x - 22, y: B.y - 24, vx: rnd(-50, -20), vy: rnd(-5, 20), a: 0.7, water: true });
        if (B.k >= 1) { B.st = 'idle'; B.rot = 0; B.n++; S.save('atl_buckets', B.n); B.say = pick(ATL_LINES)(B.n); B.sayT = 4.5; }
      }
      ctx.save(); ctx.translate(B.x, B.y); ctx.rotate(B.rot);
      const g = ctx.createLinearGradient(-16, 0, 16, 0); g.addColorStop(0, '#8a96a0'); g.addColorStop(0.45, '#d8e2e8'); g.addColorStop(1, '#6a7680');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-18, -34); ctx.lineTo(18, -34); ctx.lineTo(13, 0); ctx.lineTo(-13, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5a6670'; ctx.fillRect(-19, -36, 38, 4); ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(-15, -22, 30, 2); ctx.fillRect(-14, -10, 28, 2);
      ctx.strokeStyle = '#4a5660'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -34, 18, Math.PI, TAU); ctx.stroke();
      ctx.restore();
      ctx.font = '600 12px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (B.st === 'idle') { ctx.fillStyle = 'rgba(2,24,44,.6)'; rr(ctx, B.x - 46, B.by + 6, 92, 20, 10); ctx.fill(); ctx.fillStyle = '#e8f6ff'; ctx.fillText(`🪣 ${B.n.toLocaleString('de-DE')} geschöpft`, B.x, B.by + 16); }
      if (B.sayT > 0) {
        B.sayT -= dt; ctx.globalAlpha = Math.min(1, B.sayT);
        ctx.font = '600 13px system-ui, sans-serif'; const tw = Math.min(ctx.measureText(B.say).width + 24, S.w - 20);
        const bx = clamp(B.x - tw / 2 - 20, 10, S.w - tw - 10), by = B.by - 92;
        ctx.fillStyle = 'rgba(255,255,255,.95)'; rr(ctx, bx, by, tw, 30, 12); ctx.fill();
        ctx.beginPath(); ctx.moveTo(B.x - 6, by + 30); ctx.lineTo(B.x, by + 40); ctx.lineTo(B.x + 4, by + 30); ctx.fill();
        ctx.fillStyle = '#0a2a44'; ctx.fillText(B.say, bx + tw / 2, by + 15); ctx.globalAlpha = 1;
      }
    },
    resize(S) { this.init(S); }
  });

  // =====================================================================
  // PIXEL-WELTRAUM – Pixel-Sterne, Planeten, eigene Pixel-Figuren (in den
  // Einstellungen malbar) schweben vorbei, dein Garagen-Auto fliegt durchs All
  // =====================================================================
  const PX_DEFAULT = [
    { name: 'Alien', col: '#7dff6a', px: '0011110001111110110110111111111101111110001001000100001010000001' },
    { name: 'Rakete', col: '#ff5f7a', px: '0001100000111100001111000111111001111110011111101101101110000001' }
  ];
  function figs() { const f = Store.get('bgx_pxFigs', null); return Array.isArray(f) && f.length ? f : PX_DEFAULT; }
  function pixSprite(fig, cell) {
    const c = document.createElement('canvas'); c.width = c.height = cell * 8; const g = c.getContext('2d');
    for (let i = 0; i < 64; i++) if (fig.px[i] === '1') { g.fillStyle = fig.col; g.fillRect((i % 8) * cell, Math.floor(i / 8) * cell, cell, cell); }
    return c;
  }
  // v24: wütende Variante (rot + böse Augenbrauen-Pixel)
  function angrySprite(fig, cell) {
    const c = pixSprite({ col: '#ff4a3a', px: fig.px }, cell), g = c.getContext('2d');
    g.fillStyle = '#ffe14d';
    [[1, 0], [2, 1], [6, 0], [5, 1]].forEach(([x, y]) => g.fillRect(x * cell, y * cell, cell, cell));
    return c;
  }
  const PX_SND = (f, d, type, v) => { const s = BG.U.sound(); if (s && s.tone) s.tone({ freq: f, dur: d, type: type || 'square', vol: v || 0.04 }); };
  BG.register('pixelspace', {
    replace: true, noFX: true, fps: 30,
    pointer(S, type, p) {
      if (type !== 'down' || !p.bg) return;
      const D = S.data, sh = D.ship, a = Math.atan2(p.y - sh.y, p.x - sh.x);
      D.shots.push({ x: sh.x, y: sh.y - 10, vx: Math.cos(a) * 900, vy: Math.sin(a) * 900, life: 1.6 });
      sh.recoil = 1; PX_SND(880, 0.07, 'square', 0.03);
      return true;
    },
    cursor() { return 'crosshair'; },
    destroy(S) { if (S.data.kh) { document.removeEventListener('keydown', S.data.kh); document.removeEventListener('keyup', S.data.kh); S.data.kh = null; } },
    stageChange(S, on) { if (!on) for (const k in S.data.keys) S.data.keys[k] = false; else S.data.help = 5; },
    shipStep(S, dt) {
      const D = S.data, sh = D.ship, K = D.keys, w = S.w, h = S.h, P = 4;
      const kx = (K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0), ky = (K.ArrowDown ? 1 : 0) - (K.ArrowUp ? 1 : 0);
      if (kx || ky) sh.kb = 4; else sh.kb = Math.max(0, sh.kb - dt);
      if (sh.kb > 0) { sh.x = clamp(sh.x + kx * 430 * dt, 30, w - 30); sh.y = clamp(sh.y + ky * 340 * dt, h * 0.45, h - 34); }
      else { sh.x = lerp(sh.x, S.mouse.inside ? clamp(S.mouse.x, 30, w - 30) : w / 2, 0.12); sh.y = lerp(sh.y, h - 34, 0.05); }
      sh.inv = Math.max(0, sh.inv - dt); sh.dbl = Math.max(0, sh.dbl - dt); sh.rap = Math.max(0, sh.rap - dt); sh.shield = Math.max(0, sh.shield - dt);
      if (sh.dead > 0) { sh.dead -= dt; if (sh.dead <= 0) { sh.hp = 5; sh.inv = 2; } return; }
      // Dauerfeuer
      sh.fire -= dt;
      if (sh.fire <= 0) { sh.fire = sh.rap > 0 ? 0.13 : 0.3; const xs = sh.dbl > 0 ? [-14, 14] : [0];
        for (const dx of xs) D.shots.push({ x: sh.x + dx, y: sh.y - 18, vx: sh.dbl > 0 ? dx * 6 : 0, vy: -760, life: 1.6 }); sh.recoil = 1; if (Math.random() < 0.35) PX_SND(980, 0.04, 'square', 0.012); }
    },
    hurt(S) {
      const D = S.data, sh = D.ship;
      if (sh.dead > 0 || sh.inv > 0) return;
      if (sh.shield > 0) { sh.shield = 0; sh.inv = 0.6; PX_SND(520, 0.12, 'triangle', 0.05); for (let i = 0; i < 12; i++) D.boom.push({ x: sh.x, y: sh.y, vx: rnd(-200, 200), vy: rnd(-200, 200), k: 1, c: '#7ae8ff' }); return; }
      sh.hp--; sh.inv = 1.3; D.flash = 0.2; PX_SND(120, 0.25, 'sawtooth', 0.06);
      if (sh.hp <= 0) { sh.dead = 2.2; D.msgT = 2.2; for (let i = 0; i < 30; i++) D.boom.push({ x: sh.x, y: sh.y, vx: rnd(-260, 260), vy: rnd(-260, 120), k: 1.3, c: pick(['#5ab0ff', '#ffe14d', '#ff8a3c', '#fff']) }); }
    },
    hit(S, f, x, y) {
      const D = S.data; f.angry = true; f.shake = 0.5; D.hits++; S.save('pxHits', D.hits);
      if (f.img && Math.random() < 0.35) D.ups.push({ x, y, kind: pick(['dbl', 'dbl', 'shield', 'shield', 'heal', 'rap']), vy: 70 });
      for (let i = 0; i < 14; i++) D.boom.push({ x, y, vx: rnd(-160, 160), vy: rnd(-160, 160), k: 1, c: pick(['#ffe14d', '#ff8a3c', '#ff3a3a', '#ffffff']) });
      D.flash = 0.25; PX_SND(160, 0.18, 'sawtooth', 0.05); setTimeout(() => PX_SND(110, 0.2, 'square', 0.04), 90);
    },
    init(S) {
      const w = S.w, h = S.h;
      S.data.layers = [0.3, 0.6, 1].map(sp => Array.from({ length: Math.round(60 * S.q / sp) + 10 }, () => ({ x: rnd(0, w), y: rnd(0, h), sp, c: pick(['#ffffff', '#9fd8ff', '#ffe14d', '#ff9ab0']) })));
      S.data.sprites = figs().map(f => pixSprite(f, 5));
      S.data.angry = figs().map(f => angrySprite(f, 5));
      S.data.fl = []; S.data.fNext = 1; S.data.car = null; S.data.cNext = 6;
      S.data.ship = { x: w / 2, y: h - 34, recoil: 0, hp: 5, inv: 0, dead: 0, kb: 0, fire: 0, dbl: 0, rap: 0, shield: 0 }; S.data.shots = []; S.data.eshots = []; S.data.ups = []; S.data.keys = S.data.keys || {};
      // v2.0: Pfeiltasten steuern das Schiff (in „Bühne frei“), es schießt automatisch
      if (!S.data.kh) {
        const K = S.data.keys, on = e => { if (!document.body.classList.contains('bg-stage') || e.target.closest('input, textarea, select, [contenteditable]')) return; if (/^Arrow/.test(e.key)) { K[e.key] = e.type === 'keydown'; e.preventDefault(); } };
        S.data.kh = on; document.addEventListener('keydown', on); document.addEventListener('keyup', on);
      } S.data.boom = []; S.data.hits = S.load('pxHits', 0); S.data.flash = 0;
      S.data.planets = [[0.15, 0.25, 40, '#ff7a3a', '#ffb07a'], [0.82, 0.7, 60, '#7a5cff', '#b0a0ff'], [0.65, 0.18, 22, '#3ad0a8', '#9fffe0']];
    },
    draw(S) {
      const { ctx, w, h, t, dt } = S, D = S.data;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#0a0a1e'; ctx.fillRect(0, 0, w, h);
      for (const L of D.layers) for (const s of L) { s.x -= s.sp * 30 * dt; if (s.x < -2) { s.x = w + 2; s.y = rnd(0, h); } ctx.fillStyle = s.c; const z = s.sp > 0.9 ? 3 : 2; ctx.fillRect(Math.round(s.x / z) * z, Math.round(s.y / z) * z, z, z); }
      // Pixel-Planeten
      const pl = S.cache('pl', w, h, g => {
        for (const [kx, ky, R, c1, c2] of D.planets) {
          const cx = kx * w, cy = ky * h, P = 4;
          for (let y = -R; y <= R; y += P) for (let x = -R; x <= R; x += P) { const d = Math.hypot(x, y); if (d > R) continue; g.fillStyle = (x + y) < -R * 0.3 ? c2 : ((Math.floor((y + R) / (P * 3)) % 2) ? c1 : mix(c1, '#000000', 0.15)); g.fillRect(cx + x, cy + y, P, P); }
          if (R > 50) { g.fillStyle = '#d8c0ff'; for (let x = -R * 1.6; x <= R * 1.6; x += 4) { const y = Math.round(x * 0.2 / 4) * 4; if (Math.abs(x) > R * 0.9 || y > 0) g.fillRect(cx + x, cy + y, 4, 4); } }
        }
      });
      ctx.drawImage(pl, 0, 0, w, h);
      // eigene Figuren
      D.fNext -= dt;
      if (D.fNext < 0 && D.sprites.length) { const dir = pick([1, -1]), i = Math.floor(rnd(0, D.sprites.length)); D.fl.push({ img: D.sprites[i], ang: D.angry[i], x: dir > 0 ? -60 : w + 20, y: rnd(0.1, 0.75) * h, dir, v: rnd(40, 90), bob: rnd(0, 6) }); D.fNext = rnd(2, 5); }
      D.fl = D.fl.filter(f => {
        if (f.angry) { // getroffen: zittert wütend, dann ab nach oben aus dem Bild
          if (f.shake > 0) f.shake -= dt; else { f.vy = (f.vy || 0) - 900 * dt; f.y += f.vy * dt; f.x += f.dir * 260 * dt; }
        } else f.x += f.dir * f.v * dt;
        f.py = f.y + (f.angry ? 0 : Math.sin(t * 2 + f.bob) * 6);
        if (!f.angry && f.x > 0 && f.x < w - 40) { f.st = (f.st === undefined ? rnd(0.8, 3) : f.st) - dt;
          if (f.st <= 0 && f.py < D.ship.y - 80) { f.st = rnd(1.8, 4); const dx = D.ship.x - (f.x + 20), dy = D.ship.y - (f.py + 40), d = Math.hypot(dx, dy) || 1; D.eshots.push({ x: f.x + 20, y: f.py + 40, vx: dx / d * 230, vy: dy / d * 230 }); PX_SND(300, 0.05, 'square', 0.015); } }
        const jx = f.shake > 0 ? Math.round(rnd(-3, 3)) : 0;
        ctx.drawImage(f.angry ? f.ang : f.img, Math.round(f.x) + jx, Math.round(f.py));
        if (f.angry) { ctx.fillStyle = '#ff3a3a'; ctx.font = 'bold 16px monospace'; ctx.textAlign = 'left'; ctx.fillText(t % 0.4 < 0.2 ? '#@!' : '%&!', Math.round(f.x) + 34, Math.round(f.py) - 4); }
        return f.x > -80 && f.x < w + 80 && f.py > -80;
      });
      // Garagen-Auto mit Raketenflamme
      D.cNext -= dt;
      if (!D.car && D.cNext < 0) { D.car = { x: -120, y: rnd(0.2, 0.7) * h }; D.cNext = rnd(18, 30); }
      if (D.car) {
        const c = D.car; c.x += 160 * dt; c.y += Math.sin(t * 2) * 0.6;
        ctx.imageSmoothingEnabled = true;
        if (typeof Garage !== 'undefined') { try { Garage.drawCar(ctx, c.x, c.y, null, { scale: 0.9, power: 1, t, noShadow: true, rot: 0 }); } catch (e) {} }
        else { ctx.fillStyle = '#ff5f7a'; ctx.fillRect(c.x - 30, c.y - 10, 60, 20); }
        for (let i = 0; i < 3; i++) { ctx.fillStyle = pick(['#ffe14d', '#ff8a3c', '#ff3a3a']); ctx.fillRect(Math.round(c.x - 60 - i * 10 - rnd(0, 8)), Math.round(c.y + rnd(-6, 6)), 6, 6); }
        ctx.imageSmoothingEnabled = false;
        if (c.angry) { c.x += 420 * dt; ctx.fillStyle = '#ff3a3a'; ctx.font = 'bold 16px monospace'; ctx.textAlign = 'left'; ctx.fillText('TUUUT!', Math.round(c.x) - 20, Math.round(c.y) - 34); }
        if (c.x > w + 140) D.car = null;
      }
      // v24: Pixel-Kanone, Schüsse, Explosionen, Treffer-Zähler
      const sh = D.ship;
      this.shipStep(S, dt); sh.recoil = Math.max(0, sh.recoil - dt * 6);
      const P = 4, sx = Math.round(sh.x / P) * P, sy = Math.round((sh.y + sh.recoil * 4) / P) * P;
      if (sh.dead <= 0 && !(sh.inv > 0 && t % 0.2 < 0.1)) {
        ctx.fillStyle = '#5ab0ff'; ctx.fillRect(sx - 6 * P, sy, 12 * P, 2 * P); ctx.fillRect(sx - 4 * P, sy - 2 * P, 8 * P, 2 * P);
        ctx.fillStyle = '#c8ecff'; ctx.fillRect(sx - P, sy - 5 * P, 2 * P, 3 * P); ctx.fillStyle = '#ffe14d'; ctx.fillRect(sx - 6 * P, sy + 2 * P, 2 * P, P); ctx.fillRect(sx + 4 * P, sy + 2 * P, 2 * P, P);
        if (sh.dbl > 0) { ctx.fillStyle = '#ffe14d'; ctx.fillRect(sx - 4 * P, sy - 4 * P, P, 2 * P); ctx.fillRect(sx + 3 * P, sy - 4 * P, P, 2 * P); }
        ctx.fillStyle = pick(['#ff8a3c', '#ffe14d']); ctx.fillRect(sx - P, sy + 2 * P, 2 * P, P * (1 + Math.round(Math.random() * 2)));
        if (sh.shield > 0) { ctx.save(); ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 8) * (sh.shield < 2 ? Math.sin(t * 20) : 1); ctx.strokeStyle = '#7ae8ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(sx, sy - P, 40, 0, TAU); ctx.stroke(); ctx.fillStyle = 'rgba(122,232,255,.12)'; ctx.fill(); ctx.restore(); }
      }
      // feindliche Schüsse
      ctx.fillStyle = '#ff4a5a';
      D.eshots = D.eshots.filter(b => { b.x += b.vx * dt; b.y += b.vy * dt;
        ctx.fillRect(Math.round(b.x / P) * P - P, Math.round(b.y / P) * P - P, 2 * P, 2 * P);
        if (sh.dead <= 0 && Math.abs(b.x - sh.x) < (sh.shield > 0 ? 40 : 26) && Math.abs(b.y - (sh.y - 4)) < (sh.shield > 0 ? 40 : 14)) { this.hurt(S); return false; }
        return b.y < h + 10 && b.x > -10 && b.x < w + 10; });
      // Upgrades einsammeln
      D.ups = D.ups.filter(u => { u.y += u.vy * dt; const col = { dbl: '#ffe14d', shield: '#7ae8ff', heal: '#ff5f7a', rap: '#7dff6a' }[u.kind], lab = { dbl: '2x', shield: 'S', heal: '+', rap: 'R' }[u.kind];
        ctx.fillStyle = col; ctx.fillRect(Math.round(u.x / P) * P - 3 * P, Math.round(u.y / P) * P - 3 * P, 6 * P, 6 * P); ctx.fillStyle = '#0a0a1e'; ctx.fillRect(Math.round(u.x / P) * P - 2 * P, Math.round(u.y / P) * P - 2 * P, 4 * P, 4 * P);
        ctx.fillStyle = col; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(lab, Math.round(u.x / P) * P, Math.round(u.y / P) * P + 1);
        if (sh.dead <= 0 && Math.abs(u.x - sh.x) < 34 && Math.abs(u.y - sh.y) < 28) { if (u.kind === 'dbl') sh.dbl = 12; if (u.kind === 'rap') sh.rap = 10; if (u.kind === 'shield') sh.shield = 12; if (u.kind === 'heal') sh.hp = Math.min(5, sh.hp + 1); PX_SND(660, 0.08, 'square', 0.04); setTimeout(() => PX_SND(990, 0.1, 'square', 0.04), 70); D.pop = { txt: { dbl: 'DOPPELSCHUSS!', shield: 'SCHILD!', heal: '+1 LEBEN', rap: 'DAUERFEUER!' }[u.kind], t: 1.4 }; return false; }
        return u.y < h + 20; });
      ctx.fillStyle = '#7dff6a';
      D.shots = D.shots.filter(b => {
        b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
        ctx.fillRect(Math.round(b.x / P) * P - P / 2, Math.round(b.y / P) * P - P, P, 3 * P);
        for (const f of D.fl) if (!f.angry && b.x > f.x - 4 && b.x < f.x + 44 && b.y > f.py - 4 && b.y < f.py + 44) { this.hit(S, f, b.x, b.y); return false; }
        const c = D.car; if (c && !c.angry && Math.abs(b.x - c.x) < 50 && Math.abs(b.y - c.y) < 26) { c.angry = true; this.hit(S, { }, b.x, b.y); return false; }
        return b.life > 0 && b.y > -20 && b.x > -20 && b.x < w + 20;
      });
      D.boom = D.boom.filter(q => { q.k -= dt * 1.6; q.x += q.vx * dt; q.y += q.vy * dt; ctx.fillStyle = q.c; ctx.globalAlpha = Math.max(0, q.k); ctx.fillRect(Math.round(q.x / P) * P, Math.round(q.y / P) * P, P, P); return q.k > 0; });
      ctx.globalAlpha = 1;
      if (D.flash > 0) { D.flash -= dt; ctx.fillStyle = `rgba(255,255,255,${D.flash * 0.25})`; ctx.fillRect(0, 0, w, h); }
      const tb = document.querySelector('.topbar'), ty = (tb ? tb.getBoundingClientRect().bottom : 0) + 22;
      ctx.font = 'bold 18px monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#0a0a1e'; ctx.fillRect(14, ty - 14, 182, 28);
      ctx.fillStyle = '#ffe14d'; ctx.fillText('TREFFER ' + String(D.hits).padStart(4, '0'), 24, ty);
      ctx.fillStyle = '#0a0a1e'; ctx.fillRect(14, ty + 16, 182, 24);
      for (let i = 0; i < 5; i++) { ctx.fillStyle = i < sh.hp && sh.dead <= 0 ? '#ff5f7a' : '#3a2a4a'; const hx = 24 + i * 22, hy = ty + 22; for (const [a, b] of [[1, 0], [2, 0], [4, 0], [5, 0], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [2, 3], [3, 3], [4, 3], [3, 4]]) ctx.fillRect(hx + a * 2, hy + b * 2, 2, 2); }
      const tags = [sh.dbl > 0 && '2x', sh.rap > 0 && 'R', sh.shield > 0 && 'S'].filter(Boolean); ctx.font = 'bold 13px monospace'; ctx.fillStyle = '#7ae8ff'; ctx.fillText(tags.join(' '), 140, ty + 28);
      ctx.textAlign = 'center';
      if (D.pop) { D.pop.t -= dt; if (D.pop.t <= 0) D.pop = null; else { ctx.globalAlpha = Math.min(1, D.pop.t * 2); ctx.font = 'bold 20px monospace'; ctx.fillStyle = '#ffe14d'; ctx.fillText(D.pop.txt, sh.x, sh.y - 60); ctx.globalAlpha = 1; } }
      if (sh.dead > 0) { ctx.font = 'bold 26px monospace'; ctx.fillStyle = '#ff5f7a'; ctx.fillText('ABGESCHOSSEN!', w / 2, h * 0.5); ctx.font = 'bold 14px monospace'; ctx.fillStyle = '#c8ecff'; ctx.fillText('Neues Schiff kommt …', w / 2, h * 0.5 + 28); }
      if (D.help > 0 && document.body.classList.contains('bg-stage')) { D.help -= dt; ctx.globalAlpha = Math.min(1, D.help); ctx.font = 'bold 15px monospace'; ctx.fillStyle = '#c8ecff'; ctx.fillText('← ↑ → ↓ steuern · Schiff schießt von selbst · Esc = zurück', w / 2, h * 0.38); ctx.globalAlpha = 1; }
    },
    resize(S) { this.init(S); }
  });
  // Pixel-Figuren malen (Einstellungen → Hintergrund)
  if (typeof BGExtras !== 'undefined') BGExtras.add('pixelspace', '👾 Eigene Pixel-Figuren', host => {
    const list = figs().map(f => Object.assign({}, f));
    let cur = 0;
    const box = document.createElement('div'); box.className = 'px-editor'; host.appendChild(box);
    const save = () => { Store.set('bgx_pxFigs', list); if (BG.current() && BG.current().id === 'pixelspace') BG.current().data.sprites = list.map(f => pixSprite(f, 5)); };
    function render() {
      const f = list[cur];
      box.innerHTML = `<div class="px-tabs">${list.map((x, i) => `<button class="btn small ${i === cur ? '' : 'secondary'}" data-i="${i}">${x.name}</button>`).join('')}${list.length < 5 ? '<button class="btn small secondary" data-add>＋ Neue Figur</button>' : ''}</div>
        <div class="px-row"><div class="px-grid">${[...f.px].map((b, i) => `<span data-p="${i}" style="background:${b === '1' ? f.col : 'transparent'}"></span>`).join('')}</div>
        <div class="px-side"><label>Name <input type="text" maxlength="12" value="${f.name.replace(/"/g, '')}" data-name></label><label>Farbe <input type="color" value="${f.col}" data-col></label>
        <button class="btn small secondary" data-clear>Leeren</button>${list.length > 1 ? '<button class="btn small danger" data-del>Löschen</button>' : ''}<small>Klicke Kästchen an, um sie an- oder auszumalen. Die Figuren fliegen im Design „Pixel-Weltraum“ vorbei.</small></div></div>`;
    }
    box.addEventListener('click', e => {
      const p = e.target.closest('[data-p]'), f = list[cur];
      if (p) { const i = +p.dataset.p; f.px = f.px.slice(0, i) + (f.px[i] === '1' ? '0' : '1') + f.px.slice(i + 1); save(); render(); return; }
      if (e.target.closest('[data-i]')) { cur = +e.target.closest('[data-i]').dataset.i; render(); }
      if (e.target.closest('[data-add]')) { list.push({ name: 'Figur ' + (list.length + 1), col: '#ffe14d', px: '0'.repeat(64) }); cur = list.length - 1; save(); render(); }
      if (e.target.closest('[data-clear]')) { f.px = '0'.repeat(64); save(); render(); }
      if (e.target.closest('[data-del]')) { list.splice(cur, 1); cur = 0; save(); render(); }
    });
    box.addEventListener('change', e => { const f = list[cur]; if (e.target.matches('[data-name]')) f.name = e.target.value.trim() || 'Figur'; if (e.target.matches('[data-col]')) f.col = e.target.value; save(); render(); });
    render();
  });

  // =====================================================================
  // v23: BIENENGARTEN – Bienen fliegen vom Korb zu den Blumen, sammeln Nektar und Pollen,
  // tanzen den Schwänzeltanz und füllen die Honigwabe. Klick auf die Wiese = Blume pflanzen,
  // Klick auf eine volle Wabe = Honig ernten (Gläser werden gespeichert), Klick auf den Korb = summ!
  // Übungsminuten von heute füllen die Wabe schon ein Stück vor.
  // =====================================================================
  function honeyStats() {
    let goal = 20, min = 0, les = 0, ach = 0, achT = 1;
    try {
      goal = Settings.get().dailyGoal || 20;
      const d0 = new Date(); d0.setHours(0, 0, 0, 0);
      min = Math.floor(History.practiceSeconds(d0) / 60);
      les = Object.values(Store.get('lessonProgress', {})).filter(v => v && v.stars >= 2).length;
      ach = Achievements.count(); achT = Achievements.LIST.length;
    } catch (e) {}
    return { goal, min, les, ach, achT };
  }
  const FLOWER_COLS = [['#ff6fa0', '#ffd34e'], ['#ffffff', '#ffc420'], ['#a77bff', '#ffe14d'], ['#ff8a3c', '#7a3a10'], ['#5ab0ff', '#fff3a0'], ['#ff4a4a', '#2a1a10']];
  function flower(ctx, f, t) {
    const g = f.grow, sway = Math.sin(t * 1.3 + f.ph) * 3 * g + (f.wave || 0) * Math.sin(t * 18) * 6;
    const top = f.y - f.h * g;
    ctx.strokeStyle = '#3f8a3a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.quadraticCurveTo(f.x + sway * 0.3, f.y - f.h * g * 0.5, f.x + sway, top); ctx.stroke();
    ctx.fillStyle = '#4fa048'; ctx.beginPath(); ctx.ellipse(f.x + 7, f.y - f.h * g * 0.35, 9 * g, 3.5 * g, -0.5, 0, TAU); ctx.fill();
    if (g < 0.35) return;
    const r = f.r * Math.min(1, (g - 0.35) / 0.65), [pc, cc] = FLOWER_COLS[f.c];
    ctx.save(); ctx.translate(f.x + sway, top);
    if (f.kind === 0) {   // Margerite / Gänseblümchen
      ctx.fillStyle = pc; for (let k = 0; k < 10; k++) { ctx.rotate(TAU / 10); ctx.beginPath(); ctx.ellipse(0, -r * 0.62, r * 0.22, r * 0.5, 0, 0, TAU); ctx.fill(); }
      ctx.fillStyle = cc; ctx.beginPath(); ctx.arc(0, 0, r * 0.32, 0, TAU); ctx.fill();
    } else if (f.kind === 1) {   // Tulpe
      ctx.fillStyle = pc; ctx.beginPath(); ctx.moveTo(-r * 0.6, -r * 0.2); ctx.quadraticCurveTo(-r * 0.7, r * 0.7, 0, r * 0.6); ctx.quadraticCurveTo(r * 0.7, r * 0.7, r * 0.6, -r * 0.2); ctx.lineTo(r * 0.3, -r * 0.05); ctx.lineTo(0, -r * 0.45); ctx.lineTo(-r * 0.3, -r * 0.05); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.beginPath(); ctx.ellipse(r * 0.18, r * 0.2, r * 0.18, r * 0.35, 0, 0, TAU); ctx.fill();
    } else {   // Sonnenblume
      ctx.fillStyle = '#ffc420'; for (let k = 0; k < 14; k++) { ctx.rotate(TAU / 14); ctx.beginPath(); ctx.ellipse(0, -r * 0.7, r * 0.17, r * 0.42, 0, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#5a3412'; ctx.beginPath(); ctx.arc(0, 0, r * 0.42, 0, TAU); ctx.fill();
      ctx.fillStyle = '#7a4a1a'; for (let k = 0; k < 12; k++) { const a = k * 2.4, rr2 = Math.sqrt(k / 12) * r * 0.36; ctx.beginPath(); ctx.arc(Math.cos(a) * rr2, Math.sin(a) * rr2, 1.4, 0, TAU); ctx.fill(); }
    }
    ctx.restore();
    // Nektar-Glitzern, wenn voll
    if (f.nectar > 0.8 && g >= 1) { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 4 + f.ph); ctx.fillStyle = '#fff6b0'; ctx.beginPath(); ctx.arc(f.x + sway + r * 0.5, top - r * 0.6, 1.8, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
  }
  function bee(ctx, b, t) {
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(clamp(b.vy * 0.004, -0.5, 0.5)); ctx.scale(b.vx < 0 ? -1 : 1, 1); ctx.scale(b.s, b.s);
    // Flügel
    const fl = Math.sin(t * 60 + b.ph) * 0.5 + 0.5;
    ctx.fillStyle = 'rgba(230,245,255,.75)'; ctx.strokeStyle = 'rgba(120,150,180,.5)'; ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.ellipse(-1, -6 - fl * 2, 4, 6 - fl * 2, -0.5, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(2, -5 - fl * 2, 3, 5 - fl * 2, 0.4, 0, TAU); ctx.fill(); ctx.stroke();
    // Körper
    ctx.fillStyle = '#ffc61a'; ctx.beginPath(); ctx.ellipse(0, 0, 8, 5.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2a1a0a'; ctx.fillRect(-3, -5, 2.4, 10); ctx.fillRect(1.6, -5.4, 2.4, 10.8);
    ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(-11, 0.5); ctx.lineTo(-8, 1.6); ctx.fill();
    ctx.beginPath(); ctx.arc(8, -0.5, 3.6, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#2a1a0a'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(9, -3); ctx.quadraticCurveTo(11, -7, 13, -7); ctx.moveTo(8, -3.4); ctx.quadraticCurveTo(9, -7.5, 11, -8); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(9.4, -1.2, 1, 0, TAU); ctx.fill();
    if (b.pollen > 0) { ctx.fillStyle = '#ff9a1a'; ctx.beginPath(); ctx.arc(-1, 5, 1.8 * b.pollen + 0.6, 0, TAU); ctx.arc(2.5, 5.2, 1.8 * b.pollen + 0.6, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  BG.register('honey', {
    replace: true, noFX: true, fps: 30, stage: '🐝 Garten frei',
    init(S) {
      const D = S.data, w = S.w, h = S.h, m = S.margins();
      D.gy = h * 0.82; D.s = clamp(h / 900, 0.7, 1.15);
      D.hive = { x: w - Math.max(80, Math.min(m.r, 260) / 2), y: h * 0.36, shake: 0 };
      D.comb = { x: Math.max(70, Math.min(m.l, 240) / 2), y: h * 0.3, R: 13.5 * D.s, cells: 24 };
      const st = honeyStats();
      D.honey = S.load('honey_cells', null);
      if (D.honey === null) D.honey = Math.min(12, st.min / Math.max(1, st.goal) * 12);
      D.jars = S.load('honey_jars', 0); D.st = st;
      const r = seeded(31), F = [];
      const xs = [0.04, 0.09, 0.14, 0.86, 0.91, 0.96, 0.3, 0.5, 0.7].map(k => k * w);
      for (const x of xs) F.push(this.mkFlower(S, x + (r() - 0.5) * 20, 1, r));
      D.flowers = F;
      D.bees = []; this.fillBees(S);
      D.drops = []; D.jarsAnim = []; D.petals = []; D.say = null;
    },
    mkFlower(S, x, grow, r = Math.random) {
      const D = S.data;
      return { x, y: D.gy + 8 + r() * 30, h: (50 + r() * 60) * D.s, r: (12 + r() * 8) * D.s, c: Math.floor(r() * FLOWER_COLS.length), kind: Math.floor(r() * 3), grow, nectar: 0.6 + r() * 0.4, ph: r() * 6, wave: 0 };
    },
    fillBees(S) {
      const D = S.data, want = Math.min(14, 3 + Math.floor(D.flowers.length / 2));
      while (D.bees.length < want) D.bees.push({ x: D.hive.x + rnd(-10, 10), y: D.hive.y + 20, vx: 0, vy: 0, st: 'in', k: rnd(0, 3), s: D.s * rnd(0.85, 1.1), ph: rnd(0, 6), pollen: 0, f: null });
    },
    combCell(D, i) { const R = D.comb.R, hw = Math.sqrt(3) * R, col = i % 4, row = Math.floor(i / 4); return [D.comb.x + (col - 1.5) * hw + (row % 2 ? hw / 2 : 0), D.comb.y + row * R * 1.5]; },
    pointer(S, type, p) {
      if (type !== 'down' || !p.bg) return;
      const D = S.data, s = snd();
      if (Math.hypot(p.x - D.hive.x, p.y - D.hive.y) < 50 * D.s) {
        D.hive.shake = 1; for (const b of D.bees) if (b.st === 'in') b.k = 0;
        if (s && s.tone) s.tone({ freq: 190, slideTo: 230, dur: 0.5, type: 'sawtooth', vol: 0.03, lp: 900 });
        D.say = { t: 3, txt: 'Bsssss! 🐝 Ein Bienenvolk hat im Sommer bis zu 50 000 Bienen.' }; return true;
      }
      const c0 = this.combCell(D, 0), cN = this.combCell(D, 23);
      if (p.x > c0[0] - 30 && p.x < cN[0] + 30 && p.y > c0[1] - 20 && p.y < cN[1] + 20) {
        if (D.honey >= D.comb.cells) {
          D.honey = 0; D.jars++; S.save('honey_jars', D.jars); S.save('honey_cells', 0);
          D.jarsAnim.push({ k: 0 });
          if (s && s.tone) [523.3, 659.3, 784].forEach((f, i) => s.tone({ freq: f, dur: 0.4, type: 'triangle', vol: 0.06, at: s.now ? s.now() + i * 0.1 : undefined }));
          D.say = { t: 4, txt: `🍯 Honig geerntet! Schon ${D.jars} ${D.jars === 1 ? 'Glas' : 'Gläser'}. Für ein Glas fliegen Bienen rund 40 000-mal aus.` };
        } else D.say = { t: 3.5, txt: `Die Wabe ist zu ${Math.round(D.honey / D.comb.cells * 100)} % voll – die Bienen sammeln noch. Übe, dann geht's schneller!` };
        return true;
      }
      for (const f of D.flowers) if (f.grow > 0.5 && Math.hypot(p.x - f.x, p.y - (f.y - f.h)) < f.r + 8) {
        f.wave = 1; for (let i = 0; i < 8; i++) D.petals.push({ x: f.x, y: f.y - f.h, vx: rnd(-40, 40), vy: rnd(-50, -10), a: 1, c: FLOWER_COLS[f.c][0], rot: rnd(0, 6) });
        if (s && s.tone) s.tone({ freq: 880, dur: 0.15, type: 'sine', vol: 0.04 }); return true;
      }
      if (p.y > D.gy - 10) {
        if (D.flowers.length >= 30) D.flowers.shift();
        D.flowers.push(this.mkFlower(S, p.x, 0)); this.fillBees(S);
        if (s && s.tone) s.tone({ freq: 520, slideTo: 780, dur: 0.18, type: 'triangle', vol: 0.05 });
        return true;
      }
    },
    cursor(S, x, y) { const D = S.data; if (Math.hypot(x - D.hive.x, y - D.hive.y) < 50 * D.s) return 'pointer'; if (y > D.gy - 10) return 'copy'; return D.flowers.some(f => Math.hypot(x - f.x, y - (f.y - f.h)) < f.r + 8) ? 'pointer' : ''; },
    stageChange(S, on) { if (on) S.data.say = { t: 4, txt: 'Klick auf die Wiese = Blume pflanzen · mehr Blumen = mehr Bienen 🌼' }; },
    draw(S) {
      const { ctx, w, h, t, dt } = S, D = S.data, gy = D.gy, H = D.hive;
      fillSky(S, ['#ffe3a0', '#fff3d2', '#e9f6d0']);
      const bg = S.cache('garden', w, h, g => {
        const sgr = g.createRadialGradient(w * 0.2, h * 0.12, 20, w * 0.2, h * 0.12, 150); sgr.addColorStop(0, 'rgba(255,252,225,.95)'); sgr.addColorStop(1, 'rgba(255,245,200,0)'); g.fillStyle = sgr; g.fillRect(w * 0.2 - 150, h * 0.12 - 150, 300, 300);
        g.fillStyle = '#fff8dc'; g.beginPath(); g.arc(w * 0.2, h * 0.12, 32, 0, TAU); g.fill();
        g.fillStyle = '#c4df96'; ridge(g, w, gy - h * 0.1, h * 0.05, 7); g.fill();
        g.fillStyle = '#a8d27e'; ridge(g, w, gy - h * 0.04, h * 0.04, 11); g.fill();
        const mg = g.createLinearGradient(0, gy - 10, 0, h); mg.addColorStop(0, '#8cc86a'); mg.addColorStop(1, '#5a9a42'); g.fillStyle = mg; g.fillRect(0, gy - 6, w, h);
        const r = seeded(5); g.strokeStyle = '#6aae4e'; g.lineWidth = 1.5;
        for (let i = 0; i < w / 4; i++) { const x = r() * w, y = gy + r() * (h - gy), l = 6 + r() * 10; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 6, y - l); g.stroke(); }
        // Baum mit Ast für den Bienenkorb
        const tx = Math.min(w - 18, H.x + 70 * D.s);
        g.fillStyle = '#7a5230'; g.fillRect(tx - 12, H.y - 90 * D.s, 24, gy - H.y + 90 * D.s);
        g.strokeStyle = '#7a5230'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(tx, H.y - 70 * D.s); g.quadraticCurveTo(H.x + 20, H.y - 80 * D.s, H.x - 40 * D.s, H.y - 64 * D.s); g.stroke();
        g.fillStyle = '#5ea04a'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(tx + (r() - 0.6) * 140 * D.s, H.y - 120 * D.s + (r() - 0.5) * 70 * D.s, (40 + r() * 30) * D.s, 0, TAU); g.fill(); }
        g.fillStyle = '#4e9040'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(tx + (r() - 0.6) * 120 * D.s, H.y - 100 * D.s + (r() - 0.5) * 40 * D.s, (30 + r() * 20) * D.s, 0, TAU); g.fill(); }
        // Wabenrahmen
        g.fillStyle = '#8a5a2a'; const c0 = this.combCell(D, 0), cN = this.combCell(D, 23);
        rr(g, c0[0] - D.comb.R * 2, c0[1] - D.comb.R * 1.8, cN[0] - c0[0] + D.comb.R * 4, cN[1] - c0[1] + D.comb.R * 3.6, 8); g.fill();
        g.fillStyle = '#f2d28a'; rr(g, c0[0] - D.comb.R * 1.6, c0[1] - D.comb.R * 1.4, cN[0] - c0[0] + D.comb.R * 3.2, cN[1] - c0[1] + D.comb.R * 2.8, 6); g.fill();
      });
      ctx.drawImage(bg, 0, 0, w, h);
      // Honigwabe
      const full = D.honey >= D.comb.cells, R = D.comb.R;
      for (let i = 0; i < D.comb.cells; i++) {
        const [cx, cy] = this.combCell(D, i), f = clamp(D.honey - i, 0, 1);
        ctx.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); } ctx.closePath();
        ctx.fillStyle = '#e8b85a'; ctx.fill();
        if (f > 0) { ctx.save(); ctx.clip(); const hg = ctx.createLinearGradient(0, cy - R, 0, cy + R); hg.addColorStop(0, '#ffcf3a'); hg.addColorStop(1, '#e08a0a'); ctx.fillStyle = hg; ctx.fillRect(cx - R, cy + R - 2 * R * f, 2 * R, 2 * R * f); if (f >= 1) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(cx - R * 0.5, cy - R * 0.6, R * 0.35, R * 0.35); } ctx.restore(); }
        ctx.strokeStyle = '#b07a2a'; ctx.lineWidth = 2; ctx.stroke();
      }
      if (full) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.3 + 0.2 * Math.sin(t * 3); const c0 = this.combCell(D, 10); ctx.drawImage(glow('rgba(255,200,60,.9)', 64), c0[0] - 70, c0[1] - 70, 140, 140); ctx.restore(); }
      ctx.font = '700 12px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const lbl = full ? '🍯 Voll – klick zum Ernten!' : `🍯 ${D.jars} ${D.jars === 1 ? 'Glas' : 'Gläser'}`, cl = this.combCell(D, 22);
      const lw2 = ctx.measureText(lbl).width + 18; ctx.fillStyle = full ? 'rgba(200,120,0,.9)' : 'rgba(90,55,10,.75)'; rr(ctx, D.comb.x - lw2 / 2, cl[1] + R * 2.2, lw2, 22, 11); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(lbl, D.comb.x, cl[1] + R * 2.2 + 11);
      // Bienenkorb (Strohkorb) am Ast
      H.shake = Math.max(0, H.shake - dt * 1.5);
      ctx.save(); ctx.translate(H.x, H.y); ctx.rotate(Math.sin(t * 22) * 0.06 * H.shake + Math.sin(t * 0.8) * 0.02); const sz = D.s;
      ctx.strokeStyle = '#6a4a22'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -60 * sz); ctx.lineTo(0, -44 * sz); ctx.stroke();
      for (let k = 0; k < 6; k++) { const yy = (-44 + k * 14) * sz, ww = (22 + Math.sin(k / 5 * Math.PI * 0.9) * 26 + k * 3) * sz; const sg = ctx.createLinearGradient(-ww, 0, ww, 0); sg.addColorStop(0, '#b0782a'); sg.addColorStop(0.4, '#e8b85a'); sg.addColorStop(1, '#9a6420'); ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(0, yy, ww, 9 * sz, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(110,70,20,.5)'; ctx.lineWidth = 1; ctx.stroke(); }
      ctx.fillStyle = '#3a2410'; ctx.beginPath(); ctx.ellipse(0, 22 * sz, 9 * sz, 6 * sz, 0, 0, TAU); ctx.fill();
      ctx.restore();
      // Blumen
      for (const f of D.flowers) { f.grow = Math.min(1, f.grow + dt / 4); f.nectar = Math.min(1, f.nectar + dt * 0.03); f.wave = Math.max(0, (f.wave || 0) - dt * 1.5); flower(ctx, f, t); }
      // Bienen
      const entry = { x: H.x, y: H.y + 22 * D.s };
      for (const b of D.bees) {
        let tx = b.x, ty = b.y, speed = 1;
        if (b.st === 'in') { b.k -= dt; if (b.k <= 0) { const opts = D.flowers.filter(f => f.grow >= 1 && f.nectar > 0.35 && !D.bees.some(o => o !== b && o.f === f)); b.f = opts.length ? pick(opts) : null; b.st = b.f ? 'out' : 'roam'; b.k = 6; b.x = entry.x; b.y = entry.y; } else continue; }
        if (b.st === 'out' && b.f) { tx = b.f.x + 6; ty = b.f.y - b.f.h - b.f.r * 0.4; if (Math.hypot(tx - b.x, ty - b.y) < 8) { b.st = 'sip'; b.k = rnd(1.5, 3); } }
        else if (b.st === 'sip') { tx = b.f.x + Math.sin(t * 3 + b.ph) * 4; ty = b.f.y - b.f.h - b.f.r * 0.5 + Math.cos(t * 4 + b.ph) * 2; speed = 0.5; b.pollen = Math.min(1, b.pollen + dt * 0.5); b.f.nectar = Math.max(0, b.f.nectar - dt * 0.2); b.k -= dt; if (b.k <= 0) { b.st = 'home'; b.f = null; } }
        else if (b.st === 'home') { tx = entry.x; ty = entry.y; if (Math.hypot(tx - b.x, ty - b.y) < 10) { if (Math.random() < 0.35) { b.st = 'dance'; b.k = 2.4; b.cx = entry.x - 40 * D.s; b.cy = entry.y + 24 * D.s; } else this.deliver(S, b); } }
        else if (b.st === 'dance') { const a = t * 5; tx = b.cx + Math.sin(a) * 22; ty = b.cy + Math.sin(a * 2) * 9 + Math.sin(t * 40) * 1.2; speed = 2; b.k -= dt; if (b.k <= 0) { b.st = 'home'; } }
        else if (b.st === 'roam') { tx = H.x + Math.sin(t * 0.7 + b.ph) * 200; ty = gy - 120 + Math.cos(t * 0.9 + b.ph) * 60; b.k -= dt; if (b.k <= 0) b.st = 'home'; }
        const ax = (tx - b.x) * 3 * speed, ay = (ty - b.y) * 3 * speed;
        b.vx += (ax - b.vx) * Math.min(1, dt * 3); b.vy += (ay - b.vy) * Math.min(1, dt * 3);
        const sp = Math.hypot(b.vx, b.vy), max = 160 * D.s; if (sp > max) { b.vx *= max / sp; b.vy *= max / sp; }
        b.x += b.vx * dt + Math.sin(t * 9 + b.ph) * 0.6; b.y += b.vy * dt + Math.cos(t * 7 + b.ph) * 0.6;
        bee(ctx, b, t);
      }
      // Honigtropfen fliegt zur Wabe
      D.drops = D.drops.filter(d => { d.k += dt / 1.2; const [cx, cy] = this.combCell(D, Math.min(23, Math.floor(D.honey))); const x = lerp(d.x, cx, d.k), y = lerp(d.y, cy, d.k) - Math.sin(d.k * Math.PI) * 80; ctx.fillStyle = '#ffb81a'; ctx.beginPath(); ctx.arc(x, y, 4, 0, TAU); ctx.fill(); if (d.k >= 1) { D.honey = Math.min(D.comb.cells, D.honey + 0.25); S.save('honey_cells', D.honey); return false; } return true; });
      // geerntetes Glas fliegt hoch
      D.jarsAnim = D.jarsAnim.filter(j => { j.k += dt / 2; const x = D.comb.x, y = D.comb.y + 40 - j.k * 120; ctx.globalAlpha = 1 - Math.max(0, j.k - 0.6) / 0.4; ctx.font = '34px system-ui'; ctx.fillText('🍯', x, y); ctx.globalAlpha = 1; return j.k < 1; });
      D.petals = D.petals.filter(q => { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 60 * dt; q.rot += dt * 4; q.a -= dt * 0.7; if (q.a <= 0) return false; ctx.globalAlpha = q.a; ctx.fillStyle = q.c; ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot); ctx.beginPath(); ctx.ellipse(0, 0, 4, 2, 0, 0, TAU); ctx.fill(); ctx.restore(); return true; });
      ctx.globalAlpha = 1;
      if (D.say) {
        D.say.t -= dt; if (D.say.t <= 0) D.say = null;
        else { ctx.globalAlpha = Math.min(1, D.say.t * 2); ctx.font = '600 15px system-ui, sans-serif'; const tw = ctx.measureText(D.say.txt).width + 30; ctx.fillStyle = 'rgba(90,55,10,.85)'; rr(ctx, w / 2 - tw / 2, h * 0.14 - 18, tw, 36, 18); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(D.say.txt, w / 2, h * 0.14); ctx.globalAlpha = 1; }
      }
    },
    deliver(S, b) {
      const D = S.data; b.st = 'in'; b.k = rnd(1.5, 3);
      if (b.pollen > 0.3) D.drops.push({ x: b.x, y: b.y, k: 0 });
      b.pollen = 0;
    },
    screen(S) { S.data.st = honeyStats(); },
    resize(S) { const keep = S.data.honey; this.init(S); if (keep != null) S.data.honey = keep; }
  });
})();
