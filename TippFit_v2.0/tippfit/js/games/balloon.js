// =====================================================================
// SPIEL: BALLON-SPIEL
// Ballons mit Buchstaben/Wörtern steigen auf. Richtig tippen = platzen.
// =====================================================================

(() => {
  const COLORS = ['#ff5a5f', '#ffb400', '#3ec46d', '#2d9cdb', '#9b51e0', '#ff7ab6', '#f2994a', '#1abc9c'];
  const SPEEDS = { snail: 10, veryslow: 18, slow: 30, medium: 48, fast: 70 };   // Pixel pro Sekunde in Level 1
  // v2.2: wie Erfahrungspunkte – jedes Level braucht etwas mehr Ballons als das vorige (ohne Sprünge)
  const popsFor = lv => Math.round(10 + 1.5 * (lv - 1) + 0.02 * (lv - 1) * (lv - 1));
  const FONT = '"Atkinson Hyperlegible", "Segoe UI", sans-serif';

  let canvas, ctx, keyboard, W = 0, H = 0;
  let cfg = null, s = null, rafId = null, lastTime = 0, clouds = [], stars = [];
  const $ = id => document.getElementById(id);

  Games.register('balloon', {
    title: 'Ballon-Spiel', icon: '🎈', usesKeys: true, minKeys: 4,
    lead: 'Auf jedem Ballon steht ein Buchstabe oder ein Wort. Tippe ihn, damit der Ballon platzt. ' +
          'Fliegt ein Ballon oben aus dem Bild, verlierst du ein Herz. Mit jedem Level wird es schneller, es kommen mehr Ballons, manche sind besonders flink (mit Tempo-Strichen) – und jedes Level dauert etwas länger als das vorige.',
    options: [
      { id: 'content', type: 'seg', label: 'Auf den Ballons stehen …', short: 'Inhalt', def: 'letters',
        choices: [['letters', 'Buchstaben'], ['words', 'Wörter']] },
      { id: 'wordLevel', type: 'seg', label: 'Schwierigkeit der Wörter', short: 'Wörter', def: '2', showIf: st => st.content === 'words',
        choices: [['1', '🟢 leicht'], ['2', '🟡 bis mittel'], ['3', '🟠 bis schwer']] },
      { id: 'extreme', type: 'check', label: '🔴 Extrem schwere Wörter dazumischen', short: 'Extrem schwere Wörter', def: false, showIf: st => st.content === 'words' },
      { id: 'speed', type: 'seg', label: 'Tempo', def: 'slow', choices: [['snail', '🐌 im Schneckentempo'], ['veryslow', '🚶 sehr langsam'], ['slow', '🐢 langsam'], ['medium', '🐇 mittel'], ['fast', '🚀 schnell']] },
      { id: 'lives', type: 'seg', label: 'Herzen', def: '5', choices: [['3', '❤️ 3'], ['4', '❤️ 4'], ['5', '❤️ 5'], ['inf', '💚 unendlich']],
        note: '„Unendlich“ ist zum Üben: Die Runde dauert drei Minuten und zählt nicht für Bestwerte.' },
      'capitals', 'kb', 'finger',
      { id: 'skin', type: 'select', label: 'Hintergrund', def: 'wiese', choices: () => Cosmetics.choices('balloon'),
        note: 'Weitere Hintergründe schaltest du mit guten Ergebnissen in diesem Spiel frei.' }
    ],
    start
  });

  function setupCanvas() {
    if (canvas) return;
    canvas = $('balloon-canvas');
    ctx = canvas.getContext('2d');
    keyboard = new ScreenKeyboard($('balloon-kb'));
    window.addEventListener('resize', resize);
    window.addEventListener('blur', () => { if (s && !s.over && App.current() === 'balloon') pause(true); });
    document.querySelector('[data-pause=balloon]').addEventListener('click', () => pause(true));
  }

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0) return;
    W = rect.width; H = rect.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function start(config) {
    cfg = config || cfg;
    setupCanvas();
    // Wörter nach Schwierigkeit auswählen (leicht/mittel/schwer + auf Wunsch extrem schwer)
    const maxTier = parseInt(cfg.wordLevel, 10) || 2;
    const allWords = wordsFor(cfg.keys, cfg.capitals);
    let words = allWords.filter(w => { const t = wordTier(w); return t <= maxTier || (cfg.extreme && t === 4); });
    if (words.length < 4) words = allWords.filter(w => wordTier(w) < 4 || cfg.extreme);
    const lives = cfg.lives === 'inf' ? Infinity : parseInt(cfg.lives, 10) || 5;
    s = {
      words,
      useWords: cfg.content === 'words' && words.length >= 4,
      balloons: [], particles: [], floaters: [],
      lives, maxLives: lives, score: 0, level: 1, popped: 0, combo: 0, bestCombo: 0,
      correctKeys: 0, wrongKeys: 0, problems: {},
      skin: Cosmetics.get('balloon', cfg.skin), spawnTimer: 0.6, playTime: 0, paused: false, over: false, locked: null,
      banner: { text: 'Los geht\'s!', t: 1.6 }
    };
    if (cfg.content === 'words' && !s.useWords) s.banner = { text: 'Zu wenige Wörter – es gibt Buchstaben', t: 2.5 };
    App.show('balloon');
    $('balloon-kb').classList.toggle('hidden', !cfg.kb);
    $('balloon-finger').classList.toggle('hidden', !cfg.finger);
    App.hideOverlay('balloon');
    resize();
    clouds = Array.from({ length: 5 }, () => ({ x: Math.random() * W, y: 30 + Math.random() * H * 0.5, size: 30 + Math.random() * 40, speed: 6 + Math.random() * 10 }));
    stars = Array.from({ length: 60 }, () => ({ x: Math.random(), y: Math.random() * 0.8, r: Math.random() * 1.5 + 0.3 }));
    updateHud();
    onKey.enter = () => { if (s.locked) onKey(' '); };
    App.setKeyHandler(onKey);
    lastTime = performance.now();
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  // Für die Schritt-für-Schritt-Anleitung (js/tour.js): Welche Taste ist dran, und wo steht sie?
  Play.peek.balloon = () => {
    if (!s || s.over) return null;
    const b = s.locked || mostUrgent(s.balloons.filter(x => x.y - x.ry < H)); if (!b) return null;
    return { key: b.text[b.typed], ready: b.y < H * 0.8, hits: s.correctKeys, rect: Play.spot(canvas, b.x - b.rx, b.y - b.ry, b.rx * 2, b.ry * 2 + 24) };
  };

  // ---------- Neue Ballons ----------
  function pickText() {
    const onScreen = s.balloons.map(b => b.text);
    const firstLetters = s.balloons.map(b => b.text[b.typed]);
    for (let tries = 0; tries < 20; tries++) {
      const t = s.useWords ? randomItem(s.words) : randomChar(cfg.keys, cfg.capitals);
      if (s.useWords ? firstLetters.includes(t[0]) : onScreen.includes(t)) continue;
      return t;
    }
    return null;
  }

  function spawn() {
    const text = pickText();
    if (!text) return;
    ctx.font = `bold 24px ${FONT}`;
    const tw = ctx.measureText(text).width;
    const rx = Math.max(28, tw / 2 + 16);
    const ry = Math.max(34, rx * 0.9);
    let x = 0;
    for (let tries = 0; tries < 10; tries++) {
      x = rx + 10 + Math.random() * Math.max(1, W - 2 * rx - 20);
      if (!s.balloons.some(b => b.y > H - 150 && Math.abs(b.x - x) < b.rx + rx + 10)) break;
    }
    const base = SPEEDS[cfg.speed] * growth(s.level);
    // v2.2: ab Level 2 gibt es immer öfter flinke Ballons (bis etwa jeder dritte)
    const fast = Math.random() < Math.min(0.33, 0.025 * (s.level - 1));
    s.balloons.push({
      text, typed: 0, x, y: H + ry + 30, rx, ry, fast,
      speed: base * (s.useWords ? 0.8 : 1) * (0.85 + Math.random() * 0.3) * (fast ? 1.35 + Math.random() * 0.3 : 1),
      color: randomItem(COLORS), phase: Math.random() * 6.28, t: 0
    });
  }

  // ---------- Tastatur ----------
  function onKey(key) {
    // Aus Versehen den falschen Ballon angefangen: Rücktaste, Leertaste oder Enter lässt ihn los (weiter geht es später an derselben Stelle)
    if ((key === 'Backspace' || key === ' ') && s.locked && !s.paused && !s.over) { s.locked = null; Sound.click(); updateHud(); return; }
    if (key === 'Escape') { pause(!s.paused); return; }
    if (s.paused || s.over || key.length !== 1) return;
    if (key === ' ') return;   // Leertaste zwischen Wörtern ist kein Fehler
    const visible = s.balloons.filter(b => b.y - b.ry < H);
    if (visible.length === 0) { Play.hit(false); return; }      // noch nichts zu sehen -> kein Fehler (zählt nur fürs Hämmern)
    const expected = expectedChar();
    let hit = null;
    if (s.locked) {
      if (s.locked.text[s.locked.typed] === key) hit = s.locked;
    } else if (s.useWords) {
      hit = mostUrgent(visible.filter(b => b.text[b.typed] === key));
      if (hit) s.locked = hit;
    } else {
      hit = mostUrgent(visible.filter(b => b.text === key));
    }
    if (Play.hit(!!hit)) return;
    if (hit) {
      KeyStats.key('balloon', key, key);
      hit.typed++;
      s.correctKeys++;
      if (cfg.kb) keyboard.flash(key, true);
      if (hit.typed >= hit.text.length) popBalloon(hit);
      else Sound.click();
    } else {
      s.wrongKeys++;
      if (expected) KeyStats.key('balloon', expected, key);
      s.combo = 0;
      if (expected) s.problems[expected] = (s.problems[expected] || 0) + 1;
      if (cfg.kb) keyboard.flash(key, false);
      Sound.error();
    }
    updateHud();
  }

  function mostUrgent(list) { return list.reduce((best, b) => (!best || b.y < best.y ? b : best), null); }

  function expectedChar() {
    if (s.locked) return s.locked.text[s.locked.typed];
    const b = mostUrgent(s.balloons.filter(b => b.y - b.ry < H));
    return b ? b.text[b.typed] : null;
  }

  function popBalloon(b) {
    s.balloons.splice(s.balloons.indexOf(b), 1);
    if (s.locked === b) s.locked = null;
    s.popped++; s.combo++;
    s.bestCombo = Math.max(s.bestCombo, s.combo);
    const points = (10 + (b.text.length - 1) * 5) * s.level * (1 + Math.floor(s.combo / 10));
    s.score += points;
    Sound.pop();
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 160;
      s.particles.push({ x: b.x, y: b.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.6, color: b.color });
    }
    s.floaters.push({ x: b.x, y: b.y, text: '+' + points, life: 0.9 });
    s.lvPops = (s.lvPops || 0) + 1;
    if (s.lvPops >= popsFor(s.level)) {
      s.lvPops = 0;
      s.level++;
      s.banner = { text: `Level ${s.level}!`, t: 1.4 };
      Sound.level();
    }
  }

  // ---------- Spielschleife ----------
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    if (!s.paused && !s.over) update(dt);
    if (!s.over) { draw(); rafId = requestAnimationFrame(loop); }
  }

  // v16: ohne Obergrenze. Bis Level 11 je Level +12 % Tempo, danach wird der Zuwachs immer kleiner,
  // hört aber nie auf (Level 20 ≈ 3,0×, Level 50 ≈ 4,2×, Level 100 ≈ 5,3× so schnell wie am Anfang).
  function growth(level) {
    const k = Math.max(0, level - 1);
    return k <= 10 ? 1 + 0.12 * k : 2.2 + 1.44 * Math.log(1 + (k - 10) / 12);
  }

  function update(dt) {
    s.playTime += dt;
    if (s.lives === Infinity && s.playTime >= 180) { gameOver(false); return; }
    const g = growth(s.level);
    const L = Math.min(s.level, 11), more = Math.floor((g - growth(11)) * 6);   // ab Level 11 langsam weiter mehr Ballons
    const maxBalloons = (s.useWords ? 4 + Math.floor(L / 3) : 5 + Math.floor(L / 2)) + Math.max(0, more);
    const interval = (s.useWords ? 3.2 : 1.7) / g;
    s.spawnTimer -= dt;
    if (s.spawnTimer <= 0) {
      if (s.balloons.length < maxBalloons) spawn();
      s.spawnTimer = interval * (0.8 + Math.random() * 0.4);
    }
    if (s.balloons.length === 0 && s.spawnTimer > 0.4) s.spawnTimer = 0.4;

    for (let i = s.balloons.length - 1; i >= 0; i--) {
      const b = s.balloons[i];
      b.t += dt;
      b.y -= b.speed * dt;
      if (b.y + b.ry < 0) {
        s.balloons.splice(i, 1);
        if (s.locked === b) s.locked = null;
        s.lives--; s.combo = 0;
        const missed = b.text[b.typed] || b.text[0];
        s.problems[missed] = (s.problems[missed] || 0) + 1;
        lifeLost();
        updateHud();
        if (s.lives <= 0) { gameOver(false); return; }
      }
    }
    for (const p of s.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.life -= dt; }
    s.particles = s.particles.filter(p => p.life > 0);
    for (const f of s.floaters) { f.y -= 40 * dt; f.life -= dt; }
    s.floaters = s.floaters.filter(f => f.life > 0);
    for (const c of clouds) { c.x += c.speed * dt; if (c.x - c.size * 2 > W) c.x = -c.size * 2; }
    if (s.banner) { s.banner.t -= dt; if (s.banner.t <= 0) s.banner = null; }

    const next = expectedChar();
    if (cfg.kb) keyboard.setTarget(next);
    if (cfg.finger) $('balloon-finger').innerHTML = next ? fingerHintHTML(next) : '';
  }

  // ---------- Zeichnen ----------
  function draw() {
    const dark = DARK_THEMES.includes(document.documentElement.dataset.theme);
    drawBackground(s.skin, dark, s.playTime);
    const lightText = dark || ['wasser', 'abend', 'weltall', 'vulkan', 'gewitter', 'mars', 'polar', 'galaxie'].includes(s.skin) || (typeof SkinArt !== 'undefined' && SkinArt.dark(s.skin));
    for (const b of s.balloons) {
      if (b.fast) {   // v2.2: flinke Ballons ziehen Tempo-Striche hinter sich her
        ctx.save(); ctx.strokeStyle = lightText ? 'rgba(255,255,255,.55)' : 'rgba(40,60,110,.35)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
        for (let k = -1; k <= 1; k++) { const x = b.x + k * b.rx * 0.45, y0 = b.y + b.ry * 0.95 + Math.abs(k) * 6; ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y0 + 16 + (1 - Math.abs(k)) * 10); ctx.stroke(); }
        ctx.restore();
      }
      (SPACE[s.skin] ? drawSpaceRock : BUBBLE[s.skin] ? drawBubble : drawBalloon)(b, lightText);
    }

    for (const p of s.particles) {
      ctx.globalAlpha = Math.max(0, p.life / 0.6);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const f of s.floaters) {
      ctx.globalAlpha = Math.max(0, f.life / 0.9);
      ctx.font = `bold 18px ${FONT}`;
      ctx.fillStyle = lightText ? '#ffffff' : '#1b2433';
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
    if (s.banner) {
      ctx.globalAlpha = Math.min(1, s.banner.t * 2);
      ctx.font = `bold 40px ${FONT}`;
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#ffffff';
      ctx.strokeText(s.banner.text, W / 2, H / 2);
      ctx.fillStyle = '#3a6ff7';
      ctx.fillText(s.banner.text, W / 2, H / 2);
      ctx.globalAlpha = 1;
    }
    drawFlash();
  }

  // ---------- Hintergründe (freischaltbar, siehe js/cosmetics.js) ----------
  function grad(stops) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  function hills(color, base, amp, freq, phase = 0) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 16) ctx.lineTo(x, H - base - Math.sin(x / freq + phase) * amp);
    ctx.lineTo(W, H);
    ctx.fill();
  }
  function drawClouds(color) {
    ctx.fillStyle = color;
    for (const c of clouds) {
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.size * 0.6, 0, Math.PI * 2);
      ctx.arc(c.x + c.size * 0.6, c.y - c.size * 0.2, c.size * 0.7, 0, Math.PI * 2);
      ctx.arc(c.x + c.size * 1.3, c.y, c.size * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  function drawStars(alpha, t) {
    for (const st of stars) {
      ctx.fillStyle = `rgba(255,255,255,${alpha * (0.6 + 0.4 * Math.sin(t * 2 + st.x * 40))})`;
      ctx.beginPath(); ctx.arc(st.x * W, st.y * H, st.r, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Vorschau-Bild für den Münz-Shop
  Cosmetics.preview.balloon = (c, w, h, skin, t = 3) => {
    const o = [ctx, W, H, clouds, stars];
    ctx = c; W = w; H = h;
    clouds = [{ x: w * 0.2, y: h * 0.25, size: 22, speed: 0 }, { x: w * 0.7, y: h * 0.15, size: 18, speed: 0 }];
    stars = Array.from({ length: 40 }, (_, i) => ({ x: (i * 0.37) % 1, y: ((i * 0.61) % 1) * 0.8, r: (i % 3) * 0.5 + 0.4 }));
    try { drawBackground(skin, false, t); } finally { [ctx, W, H, clouds, stars] = o; }
  };

  function drawBackground(skin, dark, t) {
    if (typeof SkinArt !== 'undefined' && SkinArt.has(skin)) { SkinArt.draw(ctx, W, H, skin, t); return; }
    if (skin === 'wasser') {
      grad(['#5fd0f0', '#1f8fc4', '#0b4f7a']);
      // Lichtstrahlen von oben
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      for (let i = 0; i < 5; i++) {
        const x = ((i * 0.23 + 0.05) * W + Math.sin(t * 0.3 + i) * 20);
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 60, 0); ctx.lineTo(x + 160, H); ctx.lineTo(x + 70, H); ctx.fill();
      }
      // kleine Bläschen im Hintergrund
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1;
      for (const st of stars) {
        const y = H - ((st.y * H + t * 30 * (st.r + 0.5)) % H);
        ctx.beginPath(); ctx.arc(st.x * W + Math.sin(t + st.x * 30) * 4, y, st.r * 2, 0, Math.PI * 2); ctx.stroke();
      }
      // Seegras und Sandboden
      ctx.strokeStyle = '#2f9e6b'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      for (let x = 20; x < W; x += 55) {
        ctx.beginPath(); ctx.moveTo(x, H);
        for (let k = 1; k <= 5; k++) ctx.lineTo(x + Math.sin(t * 1.2 + x + k) * 6 * k / 2, H - k * 14 - (x % 3) * 6);
        ctx.stroke();
      }
      ctx.lineCap = 'butt';
      hills('#e6cf94', 10, 6, 70);
    } else if (skin === 'abend') {
      grad(['#4b2d7f', '#c4547a', '#ff8c5a', '#ffd08a']);
      ctx.fillStyle = 'rgba(255,230,150,0.9)';
      ctx.beginPath(); ctx.arc(W * 0.75, H - 70, 46, 0, Math.PI * 2); ctx.fill();
      drawClouds('rgba(255,200,180,0.35)');
      // Stadt-Silhouette
      ctx.fillStyle = '#2a1b3d';
      let x = 0, i = 0;
      while (x < W) { const w = 30 + (i * 37) % 40, h = 30 + (i * 53) % 70; ctx.fillRect(x, H - h, w, h); x += w + 4; i++; }
    } else if (skin === 'winter') {
      grad(dark ? ['#1d2b4a', '#41587f'] : ['#b9daf2', '#eef6ff']);
      drawClouds(dark ? 'rgba(220,230,250,0.18)' : 'rgba(255,255,255,0.9)');
      hills(dark ? '#cfd9ea' : '#ffffff', 30, 14, 110);
      hills(dark ? '#b7c4da' : '#e8f1fb', 14, 8, 60, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      for (const st of stars) {
        const y = (st.y * H + t * 25 * (st.r + 0.6)) % H;
        ctx.beginPath(); ctx.arc(st.x * W + Math.sin(t + st.y * 20) * 10, y, st.r + 0.8, 0, Math.PI * 2); ctx.fill();
      }
    } else if (skin === 'weltall') {
      grad(['#070720', '#1b1450', '#2c1d6b']);
      drawStars(0.9, t);
      ctx.fillStyle = '#e59f5a'; ctx.beginPath(); ctx.arc(W * 0.15, H * 0.3, 34, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,220,180,0.7)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(W * 0.15, H * 0.3, 58, 12, -0.3, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#6fa8ff'; ctx.beginPath(); ctx.arc(W * 0.85, H * 0.65, 22, 0, Math.PI * 2); ctx.fill();
      hills('#3a3360', 16, 8, 50);
    } else if (skin === 'vulkan') {
      grad(['#1a0606', '#4a1208', '#8c2a0c']);
      // Vulkan mit glühendem Krater
      ctx.fillStyle = '#2a0f0a';
      ctx.beginPath(); ctx.moveTo(W * 0.05, H); ctx.lineTo(W * 0.42, H * 0.45); ctx.lineTo(W * 0.58, H * 0.45); ctx.lineTo(W * 0.95, H); ctx.fill();
      const cg = ctx.createRadialGradient(W / 2, H * 0.45, 2, W / 2, H * 0.45, 70);
      cg.addColorStop(0, 'rgba(255,200,60,0.9)'); cg.addColorStop(1, 'rgba(255,80,20,0)');
      ctx.fillStyle = cg; ctx.fillRect(W / 2 - 80, H * 0.45 - 80, 160, 120);
      // Glut steigt auf
      for (const st of stars) {
        const y = H - ((st.y * H + t * 40 * (st.r + 0.5)) % H);
        ctx.fillStyle = `rgba(255,${120 + Math.floor(st.r * 60)},40,${0.5 + 0.4 * Math.sin(t * 3 + st.x * 20)})`;
        ctx.beginPath(); ctx.arc(st.x * W + Math.sin(t + st.x * 30) * 6, y, st.r + 0.6, 0, Math.PI * 2); ctx.fill();
      }
      // Lavafluss
      ctx.fillStyle = '#ff5a1a';
      ctx.beginPath(); ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 16) ctx.lineTo(x, H - 16 - Math.sin(x / 40 + t * 2) * 4);
      ctx.lineTo(W, H); ctx.fill();
      ctx.fillStyle = 'rgba(255,220,80,0.7)';
      for (let k = 0; k < 6; k++) { const x = (k * 173 + t * 30) % W; ctx.beginPath(); ctx.arc(x, H - 10, 3 + Math.sin(t * 4 + k) * 2, 0, Math.PI * 2); ctx.fill(); }
    } else if (skin === 'candy') {
      grad(['#ffd1ea', '#ffe8f4', '#e8e0ff']);
      drawClouds('rgba(255,255,255,0.85)');
      // Lolli-Bäume
      for (let k = 0; k < 6; k++) {
        const x = (k + 0.5) * W / 6, top = H - 90 - (k % 2) * 25;
        ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 3, top, 6, H - top);
        ctx.fillStyle = ['#ff5fa8', '#8f7cff', '#3ec4a6', '#ffb02e'][k % 4];
        ctx.beginPath(); ctx.arc(x, top, 22, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(x, top, 12, 0, Math.PI * 1.5); ctx.stroke();
      }
      // Zuckerguss-Boden mit Streuseln
      hills('#ffffff', 18, 6, 50);
      ['#ff5fa8', '#8f7cff', '#3ec4a6', '#ffb02e'].forEach((c, k) => {
        ctx.fillStyle = c;
        for (let x = k * 13; x < W; x += 52) ctx.fillRect(x, H - 10 - (x % 7), 7, 3);
      });
    } else if (skin === 'wald') {
      grad(['#9fd4a8', '#cfe9c4', '#e9f3dc']);
      ctx.fillStyle = 'rgba(255,255,220,0.25)';
      for (let i = 0; i < 4; i++) { const x = W * (0.15 + i * 0.22); ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 40, 0); ctx.lineTo(x + 140, H); ctx.lineTo(x + 70, H); ctx.fill(); }
      const tree = (x, h, c) => {
        ctx.fillStyle = '#5b3b22'; ctx.fillRect(x - 4, H - 20, 8, 20);
        ctx.fillStyle = c;
        for (let k = 0; k < 3; k++) { const y = H - 20 - k * h * 0.28; ctx.beginPath(); ctx.moveTo(x - h * 0.32 + k * 6, y); ctx.lineTo(x, y - h * 0.45); ctx.lineTo(x + h * 0.32 - k * 6, y); ctx.fill(); }
      };
      for (let x = 10; x < W; x += 70) tree(x, 120 + (x % 50), '#3f7a46');
      for (let x = 45; x < W; x += 90) tree(x, 90 + (x % 30), '#2f6b3a');
      hills('#4f7f35', 10, 4, 40);
    } else if (skin === 'gewitter') {
      grad(['#1b2230', '#2e3a4d', '#46546b']);
      drawClouds('rgba(90,100,120,0.85)');
      ctx.strokeStyle = 'rgba(170,190,220,0.35)'; ctx.lineWidth = 1.5;
      for (const st of stars) {
        const y = (st.y * H + t * 320 * (st.r + 0.5)) % H;
        ctx.beginPath(); ctx.moveTo(st.x * W, y); ctx.lineTo(st.x * W - 4, y + 14); ctx.stroke();
      }
      hills('#27402c', 22, 8, 80);
    } else if (skin === 'gold') {
      grad(['#f1c34f', '#fbe39a', '#fff7dc']);
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      for (const st of stars) {
        const a = Math.max(0, Math.sin(t * 2 + st.x * 50));
        ctx.globalAlpha = a * 0.8;
        ctx.beginPath(); ctx.arc(st.x * W, st.y * H, st.r + 1, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      drawClouds('rgba(255,255,255,0.6)');
      hills('#c99a2e', 22, 10, 90);
    } else if (skin === 'wueste') {
      grad(['#f6b65c', '#fbd99a', '#fff0d0']);
      ctx.fillStyle = 'rgba(255,250,210,0.95)'; ctx.beginPath(); ctx.arc(W * 0.82, H * 0.22, 36, 0, Math.PI * 2); ctx.fill();
      // Pyramiden und Dünen
      ctx.fillStyle = '#d89a4a';
      [[0.2, 120], [0.34, 80]].forEach(([px, h]) => { ctx.beginPath(); ctx.moveTo(W * px - h, H - 40); ctx.lineTo(W * px, H - 40 - h); ctx.lineTo(W * px + h, H - 40); ctx.fill(); });
      hills('#e8b067', 26, 12, 70);
      hills('#f0c47f', 14, 6, 38, 1);
      // Kaktus
      ctx.fillStyle = '#4f8a3c';
      const cx = W * 0.7; ctx.fillRect(cx - 6, H - 95, 12, 60); ctx.fillRect(cx - 24, H - 80, 8, 26); ctx.fillRect(cx - 24, H - 62, 20, 8); ctx.fillRect(cx + 16, H - 88, 8, 30); ctx.fillRect(cx + 4, H - 66, 20, 8);
    } else if (skin === 'sakura') {
      grad(['#ffd9e8', '#ffeef5', '#f4f0ff']);
      drawClouds('rgba(255,255,255,0.8)');
      // Kirschbäume
      for (let k = 0; k < 4; k++) {
        const x = (k + 0.5) * W / 4, top = H - 110 - (k % 2) * 20;
        ctx.fillStyle = '#7a4a3a'; ctx.fillRect(x - 5, top, 10, H - top);
        ctx.fillStyle = k % 2 ? '#ff9fc4' : '#ffb7d2';
        [[0, 0, 42], [-30, 14, 30], [30, 14, 30], [0, -24, 30]].forEach(([dx, dy, r]) => { ctx.beginPath(); ctx.arc(x + dx, top + dy, r, 0, Math.PI * 2); ctx.fill(); });
      }
      // fallende Blüten
      ctx.fillStyle = 'rgba(255,140,185,0.85)';
      for (const st of stars) {
        const y = (st.y * H + t * 22 * (st.r + 0.6)) % H;
        ctx.beginPath(); ctx.ellipse(st.x * W + Math.sin(t + st.y * 20) * 14, y, st.r + 2, st.r + 0.8, t + st.x * 9, 0, Math.PI * 2); ctx.fill();
      }
      hills('#9fd48a', 14, 6, 40);
    } else if (skin === 'mars') {
      grad(['#3b1410', '#8a3a22', '#d0703f']);
      drawStars(0.5, t);
      // Erde als kleiner blauer Punkt und zwei Monde
      ctx.fillStyle = '#6fb0ff'; ctx.beginPath(); ctx.arc(W * 0.12, H * 0.18, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c9b8a6'; ctx.beginPath(); ctx.arc(W * 0.8, H * 0.2, 16, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(W * 0.9, H * 0.33, 9, 0, Math.PI * 2); ctx.fill();
      hills('#a5482a', 30, 14, 100);
      hills('#c25c32', 16, 8, 55, 1);
      // Krater und Rover
      ctx.fillStyle = 'rgba(90,30,15,0.5)';
      for (let x = 40; x < W; x += 160) { ctx.beginPath(); ctx.ellipse(x, H - 18, 26, 6, 0, 0, Math.PI * 2); ctx.fill(); }
      const rx = (t * 18) % (W + 80) - 40;
      ctx.fillStyle = '#e8e8e8'; ctx.fillRect(rx - 18, H - 44, 36, 14); ctx.fillRect(rx + 8, H - 58, 4, 14); ctx.fillRect(rx + 2, H - 62, 16, 5);
      ctx.fillStyle = '#333'; [-12, 0, 12].forEach(d => { ctx.beginPath(); ctx.arc(rx + d, H - 28, 5, 0, Math.PI * 2); ctx.fill(); });
    } else if (skin === 'polar') {
      grad(['#04121f', '#0b2a3c', '#123a4a']);
      drawStars(0.8, t);
      // tanzende Polarlicht-Bänder
      [['rgba(60,255,170,', 0.3], ['rgba(120,160,255,', 0.45], ['rgba(200,110,255,', 0.6]].forEach(([c, base], k) => {
        const gr = ctx.createLinearGradient(0, H * (base - 0.25), 0, H * (base + 0.1));
        gr.addColorStop(0, c + '0)'); gr.addColorStop(0.6, c + '0.35)'); gr.addColorStop(1, c + '0)');
        ctx.fillStyle = gr;
        ctx.beginPath(); ctx.moveTo(0, H * (base + 0.1));
        for (let x = 0; x <= W; x += 20) ctx.lineTo(x, H * (base - 0.2) + Math.sin(x / 90 + t * 0.6 + k * 2) * 30);
        ctx.lineTo(W, H * (base + 0.1)); ctx.fill();
      });
      hills('#e9f4ff', 24, 10, 70);
      hills('#c9dff0', 12, 6, 38, 1);
    } else if (skin === 'galaxie') {
      grad(['#05030f', '#160b33', '#2a0f4d']);
      // Spiralnebel
      const gx = W * 0.62, gy = H * 0.38;
      for (let k = 0; k < 220; k++) {
        const a = k * 0.25 + t * 0.05, r = k * 0.9;
        ctx.fillStyle = k % 3 ? 'rgba(180,140,255,0.55)' : 'rgba(255,170,220,0.6)';
        [0, Math.PI].forEach(off => { ctx.beginPath(); ctx.arc(gx + Math.cos(a + off) * r * 1.6, gy + Math.sin(a + off) * r * 0.6, 1.4, 0, Math.PI * 2); ctx.fill(); });
      }
      const core = ctx.createRadialGradient(gx, gy, 2, gx, gy, 60);
      core.addColorStop(0, 'rgba(255,240,255,0.9)'); core.addColorStop(1, 'rgba(160,100,255,0)');
      ctx.fillStyle = core; ctx.fillRect(gx - 60, gy - 60, 120, 120);
      drawStars(1, t);
      ctx.fillStyle = '#ff9f5a'; ctx.beginPath(); ctx.arc(W * 0.14, H * 0.72, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.arc(W * 0.14 - 8, H * 0.72 - 8, 10, 0, Math.PI * 2); ctx.fill();
    } else {
      grad(dark ? ['#0f1b3d', '#2b3a6b'] : ['#7cc4f5', '#dff1ff']);
      if (dark) drawStars(0.8, t);
      drawClouds(dark ? 'rgba(200,210,240,0.18)' : 'rgba(255,255,255,0.85)');
      hills(dark ? '#24553a' : '#7ccf6b', 22, 10, 90);
    }
    // rote Gefahrenzone oben
    const danger = ctx.createLinearGradient(0, 0, 0, 40);
    danger.addColorStop(0, 'rgba(229,72,77,0.35)');
    danger.addColorStop(1, 'rgba(229,72,77,0)');
    ctx.fillStyle = danger;
    ctx.fillRect(0, 0, W, 40);
  }

  // Blasen statt Ballons (Unterwasser, Lava, Kaugummikugeln): hell gefüllt, Schrift dunkel – gut lesbar
  const BUBBLE = {
    wasser: { c0: 'rgba(255,255,255,0.97)', c1: 'rgba(225,246,255,0.92)', edge: b => hexA(b.color, 0.55), rim: b => hexA(b.color, 0.9), text: '#0b2540' },
    vulkan: { c0: '#fffbe0', c1: '#ffd36b', edge: () => '#ff6a1a', rim: () => '#ff3d00', text: '#3a0d00', glow: '#ff6a1a' },
    candy:  { c0: '#ffffff', c1: b => hexA(b.color, 0.35), edge: b => hexA(b.color, 0.75), rim: b => b.color, text: '#4a1d3a', wrapper: true },
    // Schneebälle (Winter / Polar) und Goldmünzen (Gold)
    winter: { c0: '#ffffff', c1: '#f1f7ff', edge: '#bcd6f0', rim: '#9dbfe3', text: '#12304f', snow: true },
    polar:  { c0: '#ffffff', c1: '#eef6ff', edge: '#a9cdee', rim: '#7fb1e0', text: '#0e2a48', snow: true },
    gold:   { c0: '#fff7cc', c1: '#ffd54a', edge: '#d39b16', rim: '#9c6f00', text: '#3e2a00', coin: true, glow: 'rgba(255,210,80,0.8)' }
  };
  // Weltall-Hintergründe: abwechselnd Asteroiden und Planeten (ein Teil mit Ring)
  const SPACE = { weltall: 1, galaxie: 1, mars: 1 };
  function rockShape(b) {
    if (!b.rock) {
      let seed = Math.floor(b.phase * 1000) + 7;
      const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
      b.rock = { pts: Array.from({ length: 11 }, () => 0.82 + rnd() * 0.22),
        craters: Array.from({ length: 4 }, () => [rnd() * 1.2 - 0.6, rnd() * 1.2 - 0.6, 0.1 + rnd() * 0.12]),
        planet: rnd() < 0.5, ring: rnd() < 0.45 };
    }
    return b.rock;
  }
  function drawSpaceRock(b) {
    const x = b.x + Math.sin(b.t * 1.2 + b.phase) * 5;
    const y = b.y;
    const r = Math.max(b.rx, b.ry) * 1.05;
    const rk = rockShape(b);
    const sel = s.locked === b;
    if (rk.planet) {
      if (rk.ring) {   // hintere Ringhälfte
        ctx.strokeStyle = hexA(b.color, 0.55); ctx.lineWidth = 5;
        ctx.beginPath(); ctx.ellipse(x, y, r * 1.55, r * 0.38, -0.35, Math.PI, Math.PI * 2); ctx.stroke();
      }
      const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, 3, x, y, r);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, b.color); g.addColorStop(1, shade(b.color, -90));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      [-0.45, 0.05, 0.5].forEach((o, i) => { ctx.beginPath(); ctx.ellipse(x, y + o * r, r * 1.1, r * (0.09 + i * 0.03), -0.18, 0, Math.PI * 2); ctx.fill(); });
      ctx.restore();
      if (rk.ring) {   // vordere Ringhälfte
        ctx.strokeStyle = hexA(b.color, 0.9); ctx.lineWidth = 5;
        ctx.beginPath(); ctx.ellipse(x, y, r * 1.55, r * 0.38, -0.35, 0, Math.PI); ctx.stroke();
      }
      if (sel) { ctx.lineWidth = 4; ctx.strokeStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, r + 2, 0, Math.PI * 2); ctx.stroke(); }
    } else {
      const rot = b.t * 0.6 + b.phase;
      ctx.beginPath();
      rk.pts.forEach((f, i) => { const a = rot + i / rk.pts.length * Math.PI * 2; const px = x + Math.cos(a) * r * f, py = y + Math.sin(a) * r * f; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
      ctx.closePath();
      const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, 3, x, y, r * 1.1);
      g.addColorStop(0, '#b8aea4'); g.addColorStop(0.6, '#7a6e64'); g.addColorStop(1, '#3d342e');
      ctx.fillStyle = g; ctx.fill();
      ctx.lineWidth = sel ? 4 : 2; ctx.strokeStyle = sel ? '#ffffff' : '#2b2420'; ctx.stroke();
      ctx.fillStyle = 'rgba(40,32,28,0.45)';
      rk.craters.forEach(([cx, cy, cr]) => {
        const a = Math.atan2(cy, cx) + rot, d = Math.hypot(cx, cy) * r * 0.8;
        ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, cr * r, 0, Math.PI * 2); ctx.fill();
      });
    }
    // Schrift weiß mit dunklem Rand – auf Stein und Planet gut lesbar
    ctx.font = `bold 24px ${FONT}`;
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    const full = ctx.measureText(b.text).width;
    let tx = x - full / 2;
    const done = b.text.slice(0, b.typed), rest = b.text.slice(b.typed);
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    if (done) { ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillText(done, tx, y); tx += ctx.measureText(done).width; }
    ctx.strokeText(rest, tx, y);
    ctx.fillStyle = '#ffffff'; ctx.fillText(rest, tx, y);
    if (b.text.length === 1 && b.text !== b.text.toLowerCase()) capLabel(x, y - r - 12);
  }
  const val = (v, b) => typeof v === 'function' ? v(b) : v;
  function drawBubble(b) {
    const st = BUBBLE[s.skin] || BUBBLE.wasser;
    const x = b.x + Math.sin(b.t * 1.6 + b.phase) * 8;
    const y = b.y;
    const r = Math.max(b.rx, b.ry);
    if (st.wrapper) {   // Bonbon-Papier links und rechts
      ctx.fillStyle = hexA(b.color, 0.8);
      [-1, 1].forEach(d => { ctx.beginPath(); ctx.moveTo(x + d * r * 0.85, y); ctx.lineTo(x + d * (r + 18), y - 14); ctx.lineTo(x + d * (r + 18), y + 14); ctx.fill(); });
    }
    if (st.glow) { ctx.shadowColor = st.glow; ctx.shadowBlur = 22; }
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, 3, x, y, r);
    g.addColorStop(0, val(st.c0, b));
    g.addColorStop(0.7, val(st.c1, b));
    g.addColorStop(1, val(st.edge, b));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = s.locked === b ? 4 : 2.5;
    ctx.strokeStyle = s.locked === b ? '#ffffff' : val(st.rim, b);
    ctx.stroke();
    if (st.coin) {   // Münzrand innen
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(156,111,0,0.6)';
      ctx.beginPath(); ctx.arc(x, y, r * 0.8, 0, Math.PI * 2); ctx.stroke();
    }
    if (st.snow) {   // etwas Schneestruktur
      ctx.fillStyle = 'rgba(160,195,230,0.35)';
      [[0.35, 0.3], [-0.3, 0.45], [0.5, -0.1], [-0.55, 0.05]].forEach(([dx, dy]) => { ctx.beginPath(); ctx.arc(x + dx * r, y + dy * r, r * 0.09, 0, Math.PI * 2); ctx.fill(); });
    }
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.ellipse(x - r * 0.45, y - r * 0.5, r * 0.18, r * 0.09, -0.7, 0, Math.PI * 2); ctx.fill();
    ctx.font = `bold 24px ${FONT}`;
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    const full = ctx.measureText(b.text).width;
    let tx = x - full / 2;
    const done = b.text.slice(0, b.typed), rest = b.text.slice(b.typed);
    if (done) { ctx.globalAlpha = 0.35; ctx.fillStyle = st.text; ctx.fillText(done, tx, y); ctx.globalAlpha = 1; tx += ctx.measureText(done).width; }
    ctx.fillStyle = st.text;
    ctx.fillText(rest, tx, y);
    if (b.text.length === 1 && b.text !== b.text.toLowerCase()) capLabel(x, y - r - 12);
  }
  // „⇧ groß“ über dem Ballon (nicht auf dem Buchstaben), mit Rand – auf jedem Hintergrund lesbar
  function capLabel(x, y) {
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4; ctx.strokeStyle = '#ffffff';
    ctx.strokeText('⇧ groß', x, y);
    ctx.fillStyle = '#c0262d';
    ctx.fillText('⇧ groß', x, y);
  }
  function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
  }

  function drawBalloon(b, dark) {
    const x = b.x + Math.sin(b.t * 1.6 + b.phase) * 6;
    const y = b.y;
    ctx.strokeStyle = dark ? 'rgba(220,220,220,0.5)' : 'rgba(60,60,60,0.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y + b.ry + 6);
    ctx.quadraticCurveTo(x + Math.sin(b.t * 2 + b.phase) * 10, y + b.ry + 30, x, y + b.ry + 55);
    ctx.stroke();
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.moveTo(x, y + b.ry - 2);
    ctx.lineTo(x - 7, y + b.ry + 8);
    ctx.lineTo(x + 7, y + b.ry + 8);
    ctx.fill();
    const g = ctx.createRadialGradient(x - b.rx * 0.35, y - b.ry * 0.4, 4, x, y, b.rx * 1.3);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.25, b.color);
    g.addColorStop(1, shade(b.color, -40));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, b.rx, b.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    if (s.locked === b) { ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.stroke(); }

    ctx.font = `bold 24px ${FONT}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const full = ctx.measureText(b.text).width;
    let tx = x - full / 2;
    const done = b.text.slice(0, b.typed), rest = b.text.slice(b.typed);
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    if (done) {
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillText(done, tx, y);
      tx += ctx.measureText(done).width;
    }
    ctx.strokeText(rest, tx, y);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(rest, tx, y);
    // Großbuchstabe? kleines ⇧ darüber, damit es eindeutig ist
    if (b.text.length === 1 && b.text !== b.text.toLowerCase()) {
      capLabel(x, y - b.ry - 12);
    }
  }

  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const c = v => Math.max(0, Math.min(255, v + amt));
    return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
  }

  function updateHud() {
    $('bh-score').textContent = s.score;
    $('bh-level').textContent = s.level;
    $('bh-lives').textContent = App.livesText(s.lives, s.maxLives);
    const inLevel = s.lvPops || 0, need = popsFor(s.level);
    App.setLevel('balloon', s.level, inLevel / need, `${inLevel} / ${need} Ballons bis Level ${s.level + 1}`);
  }

  function pause(on) {
    if (!s || s.over) return;
    s.paused = on;
    if (on) App.showOverlay('balloon', 'Pause', 'Lege die Finger auf die Grundreihe. Weiter mit Esc.', () => pause(false), () => gameOver(true));
    else { App.hideOverlay('balloon'); lastTime = performance.now(); }
  }

  // Herz verloren: beim Gewitter-Hintergrund schlägt ein Blitz ein (mit Donner)
  function lifeLost() {
    if (s.skin === 'sturm' || s.skin === 'gewitter') { s.flash = 1; s.bolt = boltPath(); Sound.thunder(); }
    else Sound.lose();
  }
  function boltPath() {
    const pts = [[W * (0.2 + Math.random() * 0.6), 0]];
    while (pts[pts.length - 1][1] < H * 0.85) {
      const [x, y] = pts[pts.length - 1];
      pts.push([x + (Math.random() - 0.5) * 70, y + 25 + Math.random() * 35]);
    }
    return pts;
  }
  function drawFlash() {
    if (!s.flash || s.flash <= 0) return;
    ctx.fillStyle = `rgba(230,240,255,${0.45 * s.flash})`;
    ctx.fillRect(0, 0, W, H);
    if (s.bolt && s.flash > 0.4) {
      ctx.strokeStyle = `rgba(255,255,255,${s.flash})`; ctx.lineWidth = 4; ctx.shadowColor = '#bcd4ff'; ctx.shadowBlur = 18;
      ctx.beginPath(); s.bolt.forEach(([x, y], k) => k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
      ctx.shadowBlur = 0;
    }
    s.flash -= 1 / 40;
  }

  function gameOver(quit) {
    if (s.over) return;
    s.over = true;
    if (!quit) setTimeout(() => Sound.gameover(), 250);
    cancelAnimationFrame(rafId);
    App.setKeyHandler(null);
    App.hideOverlay('balloon');
    const total = s.correctKeys + s.wrongKeys;
    const accuracy = Genau.of(s.correctKeys, total);
    const apm = Math.round(s.correctKeys / (Math.max(s.playTime, 1) / 60));
    Results.show({
      aborted: quit,
      mode: 'balloon',
      title: quit ? 'Spiel beendet' : s.lives === Infinity ? 'Drei Minuten geschafft! 🎈' : 'Alle Herzen weg! 🎈',
      stats: [
        ['Punkte', s.score, 'score'], ['Level erreicht', s.level], ['Ballons geplatzt', s.popped],
        ['Genauigkeit', Genau.text(accuracy), 'acc'], ['Anschläge/Min', apm, 'apm'], ['Beste Serie', s.bestCombo]
      ],
      metrics: { score: s.score, apm, acc: accuracy },
      extra: Object.assign({ level: s.level, keys: s.correctKeys }, s.lives === Infinity ? { easy: true } : {}),
      detail: `Level ${s.level}`,
      problems: Results.problemList(s.problems, n => n + '× verpasst/falsch'),
      settings: cfg.summary,
      seconds: s.playTime,
      again: () => start()
    });
  }

  // wird von App.show aufgerufen, wenn man den Bildschirm verlässt
  App.onLeave('balloon', () => { if (s && !s.over) { s.over = true; cancelAnimationFrame(rafId); } });
})();
