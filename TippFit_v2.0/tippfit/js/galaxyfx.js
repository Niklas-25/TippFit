// =====================================================================
// v20: GALAXIE – eine echte, sich drehende Spiralgalaxie im Hintergrund
// ---------------------------------------------------------------------
// Dichtewellen-Modell: Jeder Stern läuft auf einer Ellipse. Die Ellipsen
// sind mit wachsendem Radius ein Stück weiter gedreht – dort, wo sie sich
// drängen, entstehen ganz von selbst zwei Spiralarme. Innen kreisen die
// Sterne schneller als außen (differentielle Rotation), die Arme bleiben
// trotzdem stabil, genau wie bei echten Galaxien.
// Dazu: leuchtender Kern, rosa Sternentstehungs-Nebel, Staubbänder,
// funkelnde Vordergrundsterne und ab und zu eine Sternschnuppe.
// Planeten und Kometen (v2.8): js/galaxybodies.js
// Im Spiel steht das Bild still, bei „Animationen aus“ ebenfalls.
// =====================================================================

const GalaxyFX = (() => {
  const TAU = Math.PI * 2;
  const GAME = ['balloon', 'reaction', 'rhythm', 'speed', 'lesson', 'race', 'words', 'orbit'];
  const inGame = () => GAME.includes(document.body.dataset.screen) && !(typeof BG !== 'undefined' && BG.runInGame());
  const still = () => (typeof Settings !== 'undefined' && Settings.motionOff && Settings.motionOff());
  let cv = null, ctx = null, loop = 0, stars = [], dust = [], neb = [], bg = [], shoot = null, sprites = {}, geo = null, t0 = 0, last = 0, drawnStill = false;

  // kleine Leucht-Bildchen (vorgerendert, damit tausende Sterne flüssig laufen)
  function sprite(color, size, soft = 0.5) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d'), r = size / 2, gr = g.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, '#fff'); gr.addColorStop(soft * 0.35, color); gr.addColorStop(1, (typeof BG !== 'undefined' && BG.U && BG.U.clear) ? BG.U.clear(color) : 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, size, size);
    return c;
  }
  // zufällige Zahl nach Normalverteilung
  const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };

  // ---- Galaxie aufbauen -------------------------------------------------
  const TWIST = -4.3;          // wie stark die Ellipsen nach außen verdreht sind (= Windung der Arme)
  const ecc = a => 0.74 - 0.16 * Math.min(1, a / 0.5) + 0.22 * Math.max(0, a - 0.8); // Abplattung b/a (Mitte flach, außen runder)
  const omega = a => 0.42 / (0.08 + a); // Winkelgeschwindigkeit – innen schneller als außen
  const PATTERN = 0.012;      // die Arme selbst drehen sich ganz langsam mit
  function build() {
    const area = innerWidth * innerHeight;
    const Q = typeof BG !== 'undefined' ? BG.q() : 1;
    const N = Math.round(Math.min(11000, Math.max(4000, area / 120)) * Q);
    stars = []; dust = []; neb = []; bg = [];
    const col = a => a < 0.12 ? ['#fff2d6', '#ffe2b0'][Math.random() * 2 | 0]
      : a < 0.32 ? ['#ffe9c8', '#f0e4ff', '#d8c8ff'][Math.random() * 3 | 0]
      : ['#c9b8ff', '#a9c4ff', '#8fb6ff', '#e0d4ff', '#bcd0ff'][Math.random() * 5 | 0];
    for (let i = 0; i < N; i++) {
      // Scheibe: exponentiell nach außen dünner
      let a = -Math.log(1 - Math.random() * 0.98) * 0.3 + 0.02;
      if (a > 1.1) a = 0.2 + Math.random() * 0.9;
      stars.push({ a, m: Math.random() * TAU, e: ecc(a) * (1 + gauss() * 0.025), j: gauss() * 0.006 * (1 + a), z: gauss() * 0.008,
        c: col(a), s: Math.random() < 0.2 ? 1.6 : 1, al: 0.18 + Math.random() * 0.35 });
    }
    // Kern (Bulge): eine kugelige, warme Sternwolke
    for (let i = 0; i < N * 0.12; i++) {
      const a = Math.abs(gauss()) * 0.08;
      stars.push({ a, m: Math.random() * TAU, e: 0.8 + Math.random() * 0.2, j: gauss() * 0.008, z: gauss() * 0.03, c: Math.random() < 0.5 ? '#ffe6b8' : '#fff4dc', s: 1, al: 0.3 + Math.random() * 0.3 });
    }
    // Helle junge Sterne, Nebel und Staub sitzen IN den Armen (Mustergeschwindigkeit, an der Engstelle der Ellipsen)
    const armM = (w = 0.4) => (Math.random() < 0.5 ? 0 : Math.PI) + gauss() * w;
    // leuchtender „Körper“ der Arme: viele schwache Pünktchen, die mit dem Muster kreisen
    for (let i = 0; i < N * 0.45; i++) {
      const a = 0.1 + Math.pow(Math.random(), 0.8) * 0.95;
      neb.push({ a, m: armM(0.3), e: ecc(a), j: gauss() * 0.028, z: gauss() * 0.006, arm: true, kind: 'haze', c: ['#bfa8ff', '#a9c4ff', '#e6c8ff', '#ffffff'][i % 4], al: 0.2 + Math.random() * 0.35, f: Math.random() * TAU });
    }
    for (let i = 0; i < Math.min(260, N / 40); i++) {
      const a = 0.15 + Math.random() * 0.85;
      neb.push({ a, m: armM(0.4), e: ecc(a), j: gauss() * 0.02, z: 0, arm: true, kind: 'star', c: ['#ffffff', '#cfe0ff', '#bcd0ff', '#ffd6f2'][i % 4], s: 0.9 + Math.random() * 1.4, al: 0.55 + Math.random() * 0.4, f: Math.random() * TAU });
    }
    for (let i = 0; i < 150; i++) {
      const a = 0.2 + Math.random() * 0.8;
      neb.push({ a, m: armM(0.35), e: ecc(a), j: gauss() * 0.025, z: 0, arm: true, kind: 'neb', c: Math.random() < 0.6 ? 'pink' : Math.random() < 0.5 ? 'violet' : 'blue', s: 10 + Math.random() * 26, al: 0.12 + Math.random() * 0.18, f: Math.random() * TAU });
    }
    for (let i = 0; i < N * 0.08; i++) {
      const a = 0.1 + Math.random() * 0.62;
      dust.push({ a, m: (Math.random() < 0.5 ? 0 : Math.PI) - 0.3 + gauss() * 0.14, e: ecc(a), j: gauss() * 0.006, z: 0, arm: true, s: 2 + Math.random() * 4 });
    }
    // Hintergrundsterne (weit weg, funkeln nur)
    for (let i = 0; i < Math.min(420, area / 3000); i++) bg.push({ x: Math.random(), y: Math.random(), s: Math.random() < 0.1 ? 1.6 : 0.8, p: Math.random() * TAU, f: 0.6 + Math.random() * 2 });
  }
  // Neigung: 0° = man schaut von oben genau auf die Scheibe, 85° = fast genau von der Seite
  const cfg = () => ({ size: Store.get('bgx_galSize', 100) / 100, incl: Store.get('bgx_galIncl', 53), rot: Store.get('bgx_galRot', -22) });
  function layout() {
    const w = innerWidth, h = innerHeight, dpr = Math.min(typeof BG !== 'undefined' && BG.q() < 0.75 ? 1 : 1.5, devicePixelRatio || 1);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // große, geneigte Galaxie, leicht rechts oben – füllt den Hintergrund
    // v22: Größe, Neigung und Drehung sind einstellbar (Einstellungen → Hintergrund)
    const c = cfg();
    const R = Math.max(w, h) * (w < 700 ? 0.62 : 0.5) * c.size;
    geo = { w, h, cx: w * (w < 700 ? 0.5 : 0.6), cy: h * 0.46, R, incl: Math.max(0.07, Math.cos(c.incl * Math.PI / 180)), tilt: c.rot * Math.PI / 180 };
    sprites = {
      star: {}, pink: sprite('rgba(255,90,190,.55)', 64, 1), violet: sprite('rgba(150,100,255,.5)', 64, 1), blue: sprite('rgba(90,150,255,.45)', 64, 1),
      dust: sprite('rgba(6,2,18,.9)', 32, 1.6)
    };
    if (typeof GalaxyBodies !== 'undefined') GalaxyBodies.layout(geo, typeof BG !== 'undefined' ? BG.q() : 1);
  }
  // Sternposition zur Zeit t (Sekunden)
  function pos(p, t) {
    const M = p.arm ? p.m + (p.f ? 0.08 * Math.sin(t * 0.15 + p.f) : 0) : p.m + omega(p.a) * t * 0.11;
    const rot = p.a * TWIST + PATTERN * t; // Drehung der Ellipse → Spirale
    const ex = Math.cos(M) * p.a, ey = Math.sin(M) * p.a * p.e;
    const cr = Math.cos(rot), sr = Math.sin(rot);
    let x = ex * cr - ey * sr + p.j, y = ex * sr + ey * cr + p.j * 0.6;
    // Neigung (Ellipse in der Ebene → schräger Blick) und Drehung der ganzen Scheibe
    y = y * geo.incl + p.z;
    const ct = Math.cos(geo.tilt), st = Math.sin(geo.tilt);
    return [geo.cx + (x * ct - y * st) * geo.R, geo.cy + (x * st + y * ct) * geo.R];
  }
  function starSprite(c) {
    if (!sprites.star[c]) sprites.star[c] = sprite(c, 16, 0.6);
    return sprites.star[c];
  }

  // ---- Zeichnen ------------------------------------------------------------
  function draw(t, moving = false) {
    const { w, h, cx, cy, R } = geo;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);
    // ganz ferner Himmel: funkelnde Sterne
    for (const s of bg) {
      const al = 0.35 + 0.35 * Math.sin(t * s.f + s.p);
      ctx.fillStyle = `rgba(230,220,255,${al.toFixed(2)})`;
      ctx.fillRect(s.x * w, s.y * h, s.s, s.s);
    }
    ctx.globalCompositeOperation = 'lighter';
    // Halo um die Galaxie
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(geo.tilt); ctx.scale(1, geo.incl);
    let g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 1.05);
    g.addColorStop(0, 'rgba(160,120,255,.22)'); g.addColorStop(0.35, 'rgba(110,70,220,.10)'); g.addColorStop(1, 'rgba(40,20,90,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * 1.05, 0, TAU); ctx.fill();
    ctx.restore();
    // Nebel (rosa Sternentstehung) – pulsieren ganz leicht
    for (const n of neb) if (n.kind === 'neb') { const [x, y] = pos(n, t); const s = n.s * (R / 700); ctx.globalAlpha = n.al * (0.85 + 0.15 * Math.sin(t * 0.5 + n.f)); ctx.drawImage(sprites[n.c], x - s, y - s, s * 2, s * 2); }
    // Arm-Leuchten
    let lastC = '';
    for (const n of neb) if (n.kind === 'haze') {
      const [x, y] = pos(n, t);
      if (x < -4 || y < -4 || x > w + 4 || y > h + 4) continue;
      ctx.globalAlpha = n.al;
      if (n.c !== lastC) { ctx.fillStyle = n.c; lastC = n.c; }
      ctx.fillRect(x, y, 1.3, 1.3);
    }
    // Sterne der Scheibe – jeder kreist auf seiner Ellipse
    for (const s of stars) {
      const [x, y] = pos(s, t);
      if (x < -4 || y < -4 || x > w + 4 || y > h + 4) continue;
      ctx.globalAlpha = s.al;
      if (s.c !== lastC) { ctx.fillStyle = s.c; lastC = s.c; }
      ctx.fillRect(x, y, s.s, s.s);
    }
    // junge, helle Sterne in den Armen (funkeln)
    for (const n of neb) if (n.kind === 'star') { const [x, y] = pos(n, t); const z = n.s * 3; ctx.globalAlpha = n.al * (0.7 + 0.3 * Math.sin(t * 1.7 + n.f)); ctx.drawImage(starSprite(n.c), x - z, y - z, z * 2, z * 2); }
    // Staubbänder (abdunkeln, an der Innenkante der Arme)
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 0.15;
    for (const d of dust) { const [x, y] = pos(d, t); const s = d.s * (R / 800); ctx.drawImage(sprites.dust, x - s, y - s, s * 2, s * 2); }
    // leuchtender Kern, atmet ganz leicht
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1;
    const pulse = 1 + 0.05 * Math.sin(t * 0.7);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(geo.tilt); ctx.scale(1, geo.incl * 1.25);
    g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.2 * pulse);
    g.addColorStop(0, 'rgba(255,250,235,.95)'); g.addColorStop(0.12, 'rgba(255,226,170,.7)'); g.addColorStop(0.45, 'rgba(255,170,120,.18)'); g.addColorStop(1, 'rgba(180,110,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * 0.2 * pulse, 0, TAU); ctx.fill();
    ctx.restore();
    // Sternschnuppe
    if (shoot) {
      const k = (t - shoot.t) / shoot.d;
      if (k > 1) shoot = null;
      else {
        const x = shoot.x + shoot.vx * k, y = shoot.y + shoot.vy * k, tail = 0.18;
        const gr = ctx.createLinearGradient(x - shoot.vx * tail, y - shoot.vy * tail, x, y);
        gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, `rgba(255,255,255,${(Math.sin(k * Math.PI) * 0.9).toFixed(2)})`);
        ctx.strokeStyle = gr; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - shoot.vx * tail, y - shoot.vy * tail); ctx.lineTo(x, y); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (typeof GalaxyBodies !== 'undefined') { GalaxyBodies.draw(ctx, geo, t, moving); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  }

  function frame(now) {
    if (!cv || !cv.isConnected) { stop(); return; }
    loop = requestAnimationFrame(frame);
    if (document.hidden) return;
    const frozen = inGame() || still();
    if (frozen) { if (!drawnStill) { draw((now - t0) / 1000); drawnStill = true; } return; }
    drawnStill = false;
    if (now - last < 1000 / Math.min(30, typeof BG !== 'undefined' ? BG.fpsCap() : 30) - 3) return; // ~30 Bilder/s reichen und schonen den Akku
    last = now;
    const t = (now - t0) / 1000;
    if (!shoot && Math.random() < 0.004) {
      const x = Math.random() * geo.w * 0.8, y = Math.random() * geo.h * 0.4;
      shoot = { t, d: 0.9 + Math.random() * 0.5, x, y, vx: 260 + Math.random() * 260, vy: 120 + Math.random() * 160 };
    }
    draw(t, true);
  }
  function onResize() { if (!cv) return; layout(); build(); drawnStill = false; }
  function stop() { cancelAnimationFrame(loop); loop = 0; removeEventListener('resize', onResize); cv = null; }

  function mount(box) {
    stop();
    if (!box) return;
    cv = document.createElement('canvas');
    cv.className = 'sc sc-galaxy';
    cv.setAttribute('aria-hidden', 'true');
    box.prepend(cv);
    ctx = cv.getContext('2d');
    if (typeof GalaxyBodies !== 'undefined') GalaxyBodies.reset();
    layout(); build();
    t0 = performance.now() - 40000; // schon „eingeschwungen“ starten
    last = 0; drawnStill = false;
    addEventListener('resize', onResize);
    loop = requestAnimationFrame(frame);
  }
  function refresh() { if (!cv) return; layout(); drawnStill = false; }
  if (typeof BGExtras !== 'undefined') BGExtras.add('galaxy', '🌌 Galaxie', host => {
    BGExtras.ui.slider(host, 'Größe der Galaxie', 'bgx_galSize', 30, 180, 5, 100, v => v + ' %', refresh);
    BGExtras.ui.slider(host, 'Neigung (0° = von oben, 85° = von der Seite)', 'bgx_galIncl', 0, 85, 1, 53, v => v + '°', refresh);
    BGExtras.ui.slider(host, 'Drehung der Scheibe', 'bgx_galRot', -90, 90, 1, -22, v => v + '°', refresh);
    BGExtras.ui.seg(host, 'Planeten zeigen?', 'bgx_galBodies', [['on', 'Ja'], ['off', 'Nein']], 'on', refresh);
    host.insertAdjacentHTML('beforeend', '<p class="hint">Änderungen siehst du sofort im Hintergrund.</p>');
  });
  return { mount, stop, refresh };
})();
