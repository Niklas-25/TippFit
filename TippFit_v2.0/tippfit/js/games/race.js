// =====================================================================
// SPIEL: TIPP-RENNEN (fortlaufend)
// Ein kurzer Satz = eine Rennstrecke. Jeder richtig getippte Buchstabe
// bringt dein Auto nach vorn. Das Gegner-Auto fährt in einem festen
// Tempo (Anschläge pro Minute). Wer zuerst im Ziel ist, gewinnt.
// Gewonnen → nächstes Level, der Gegner wird 8 % schneller.
// Verloren → ein Herz weniger. Ohne Herzen ist das Spiel vorbei.
// Tippfehler bremsen: der Cursor wartet auf die richtige Taste.
// =====================================================================

(() => {
  const PACE = { snail: 12, veryslow: 25, slow: 40, medium: 60, fast: 90 };   // Anschläge/Min im Level 1
  const FONT = '"Atkinson Hyperlegible", "Segoe UI", sans-serif';
  let canvas, ctx, keyboard, W = 0, H = 0;
  let cfg = null, s = null, rafId = null;
  const $ = id => document.getElementById(id);

  Games.register('race', {
    title: 'Tipp-Rennen', icon: '🏎️', usesKeys: false,
    lead: 'Tippe den Satz ab – jeder richtige Buchstabe bringt dein Auto nach vorn. Bist du vor dem Gegner im Ziel, ' +
          'geht es ins nächste Level und der Gegner wird schneller. Verlierst du ein Rennen, kostet das ein Herz. ' +
          'Bei einem Tippfehler wartet der Cursor auf die richtige Taste – und der Gegner bekommt eine Zeitstrafe als Vorsprung. ' +
          'Dein Auto gestaltest du in der 🏎️ Garage im Profil.',
    options: [
      { id: 'rival', type: 'seg', label: 'Gegner am Anfang', short: 'Gegner', def: 'slow',
        choices: [['snail', '🐌 12 Anschl./Min'], ['veryslow', '🚶 25'], ['slow', '🐢 40'], ['medium', '🐇 60'], ['fast', '🚀 90'], ['ghost', '👻 mein Rekord']],
        note: '„Mein Rekord“: Der Gegner fährt so schnell wie dein bester Wert aus Tempo-Test und Tipp-Rennen.' },
      { id: 'lives', type: 'seg', label: 'Herzen', def: '3', choices: [['3', '❤️ 3'], ['4', '❤️ 4'], ['5', '❤️ 5']] },
      { id: 'penalty', type: 'seg', label: 'Zeitstrafe bei Tippfehler', short: 'Zeitstrafe', def: '1',
        choices: [['0', 'keine'], ['0.5', '⏱️ 0,5 s'], ['1', '⏱️ 1 s'], ['2', '⏱️ 2 s']],
        note: 'Bei jedem falschen Anschlag fährt der Gegner so viel Zeit nach vorn.' },
      { id: 'texts', type: 'seg', label: 'Texte', def: 'normal', choices: [['normal', '📖 normal'], ['kids', '🐣 Grundschule']] },
      { id: 'capitals', type: 'check', label: 'Großbuchstaben und Satzzeichen', short: 'Großbuchstaben', def: true },
      { id: 'skin', type: 'select', label: 'Strecke', def: 'standard', choices: () => Cosmetics.choices('race'),
        note: 'Weitere Strecken schaltest du mit guten Ergebnissen in diesem Spiel frei – oder kaufst sie im 🪙 Münz-Shop.' },
      { id: 'garage', type: 'button', label: '🏎️ Mein Auto im Showroom gestalten', fn: () => App.show('garage') },
      'kb', 'finger'
    ],
    start
  });

  function setupCanvas() {
    if (canvas) return;
    canvas = $('race-canvas');
    ctx = canvas.getContext('2d');
    keyboard = new ScreenKeyboard($('race-kb'));
    window.addEventListener('resize', resize);
    window.addEventListener('blur', () => { if (s && !s.over && App.current() === 'race') pause(true); });
    document.querySelector('[data-pause=race]').addEventListener('click', () => pause(true));
  }
  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return;
    W = rect.width; H = rect.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function startPace() {
    if (cfg.rival !== 'ghost') return PACE[cfg.rival] || 40;
    const best = Math.max(History.best('speed', 'apm') || 0, History.best('race', 'apm') || 0);
    return best ? Math.max(12, Math.round(best * 0.9)) : 40;
  }

  // Strecke: v17 – ein in sich abgeschlossener Kurztext je Rennen (js/racetexts.js).
  // Level 1 kurze Texte (ca. 80–120 Zeichen), mit jedem Level etwas länger. v2.3: bis Level 35 (ca. 420 Zeichen).
  // Schon gefahrene Texte kommen erst wieder, wenn alle passenden einmal dran waren.
  function makeTrack(level) {
    const target = Math.min(420, 80 + 10 * (level - 1));
    const kids = cfg && cfg.texts === 'kids', ALL = RACE_TEXTS.filter(r => (r[3] === 'kids') === !!kids);
    let pool = ALL.filter(r => Math.abs(r[2].length - target) <= 45);
    if (pool.length < 8) pool = ALL.slice().sort((x, y) => Math.abs(x[2].length - target) - Math.abs(y[2].length - target)).slice(0, 12);
    let seen = Store.get('raceSeen', []);
    let fresh = pool.filter(r => !seen.includes(r[1]));
    if (!fresh.length) { seen = seen.filter(t => !pool.some(r => r[1] === t)); fresh = pool; }
    const pick = fresh[Math.floor(Math.random() * fresh.length)];
    seen.push(pick[1]);
    Store.set('raceSeen', seen.slice(-400));
    s.topic = pick;
    let text = pick[2];
    if (!cfg.capitals) text = text.toLowerCase().replace(/[?!:;"]/g, '.');
    return text;
  }

  function start(config) {
    cfg = config || cfg;
    setupCanvas();
    const lives = parseInt(cfg.lives, 10) || 3;
    s = {
      level: 0, lives, maxLives: lives, pace: startPace(), wins: 0, chars: 0, errors: 0, problems: {},
      over: false, paused: false, phase: 'count', playTime: 0, typeTime: 0, last: performance.now(), confetti: [],
      skin: Cosmetics.get('race', cfg.skin), car: typeof Garage !== 'undefined' ? Garage.get() : null
    };
    App.show('race');
    $('race-kb').classList.toggle('hidden', !cfg.kb);
    $('race-finger').classList.toggle('hidden', !cfg.finger);
    App.hideOverlay('race');
    resize();
    nextRace();
    App.setKeyHandler(onKey);
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  // v16: Gegner wird jedes Level schneller – bis Level 11 je +8 %, danach mit immer kleinerem Zuwachs, aber ohne Obergrenze
  // (Level 20 ≈ 2,8×, Level 50 ≈ 3,9×, Level 100 ≈ 4,6× so schnell wie am Anfang)
  function rivalPace() {
    const k = Math.max(0, s.level - 1);
    const f = k <= 10 ? Math.pow(1.08, k) : Math.pow(1.08, 10) * (1 + 0.5 * Math.log(1 + (k - 10) / 10));
    return Math.round(s.pace * f);
  }

  function nextRace() {
    s.level++;
    s.text = makeTrack(s.level);
    showTopic();
    s.pos = 0;
    s.rival = 0;
    s.raceTime = 0;
    s.phase = 'count';
    s.countdown = 3;
    s.hadError = [];
    renderText();
    updateHud();
  }

  function showTopic() {
    const el = $('race-topic');
    if (el && s.topic) el.innerHTML = `<span>${s.topic[0]}</span> <b>${escapeHTML(s.topic[1])}</b> <small>${escapeHTML(typeof raceCatLabel === 'function' ? raceCatLabel(s.topic) : (s.topic[0] === '💻' ? 'EDV-Wissen' : 'Allgemeinwissen'))}</small>`;
  }

  function renderText() {
    const box = $('race-text');
    box.innerHTML = '';
    s.spans = [...s.text].map((ch, i) => {
      const sp = document.createElement('span');
      sp.textContent = ch;
      if (i === 0) sp.className = 'current';
      box.appendChild(sp);
      return sp;
    });
    showNext();
  }
  function showNext() {
    const ch = s.text[s.pos];
    if (cfg.kb) keyboard.setTarget(ch);
    if (cfg.finger) $('race-finger').innerHTML = ch ? fingerHintHTML(ch) : '';
  }

  function onKey(key) {
    if (key === 'Escape') { pause(!s.paused); return; }
    if (s.paused || s.over || key.length !== 1) return;
    if (s.phase === 'count') { warmKey(key); return; }
    if (s.phase !== 'race') return;
    const expected = s.text[s.pos];
    KeyStats.key('race', expected, key);
    if (key !== expected) {
      s.errors++;
      s.hadError[s.pos] = true;
      s.problems[expected] = (s.problems[expected] || 0) + 1;
      s.spans[s.pos].className = 'current wrong';
      if (cfg.kb) keyboard.flash(key, false);
      Sound.error();
      // Zeitstrafe: der Gegner bekommt Vorsprung
      const pen = parseFloat(cfg.penalty === undefined ? '1' : cfg.penalty) || 0;
      if (pen > 0) { s.raceTime += pen; s.penalty = (s.penalty || 0) + pen; s.penFx = { text: `+${String(pen).replace('.', ',')} s Strafe`, life: 1 }; }
      return;
    }
    s.chars++;
    s.lastHit = s.playTime;
    if (key === ' ' && typeof ThemeFX !== 'undefined') ThemeFX.correct();
    s.spans[s.pos].className = s.hadError[s.pos] ? 'had-error' : 'done';
    if (cfg.kb) keyboard.flash(key, true);
    s.pos++;
    if (s.pos >= s.text.length) { finishRace(true); return; }
    s.spans[s.pos].className = 'current';
    showNext();
  }

  // v2.4: Im Countdown darf man sich schon warm tippen. Fehler werden angezeigt, aber nichts zählt:
  // Beim Start springt alles zurück an den Anfang.
  function warmKey(key) {
    const expected = s.text[s.pos];
    if (expected === undefined) return;
    s.warm = true;
    if (key !== expected) {
      s.spans[s.pos].className = 'current wrong';
      if (cfg.kb) keyboard.flash(key, false);
      return;
    }
    s.spans[s.pos].className = 'done';
    if (cfg.kb) keyboard.flash(key, true);
    if (s.pos < s.text.length - 1) { s.pos++; s.spans[s.pos].className = 'current'; showNext(); }
  }

  function finishRace(won) {
    s.phase = won ? 'won' : 'lost';
    s.phaseUntil = performance.now() + 1800;
    if (won) {
      s.wins++;
      Sound.level();
      for (let i = 0; i < 40; i++) s.confetti.push({ x: W - 70, y: H / 2, vx: (Math.random() - 0.8) * 300, vy: (Math.random() - 0.5) * 300, life: 1.2, c: `hsl(${Math.random() * 360},90%,60%)` });
    } else {
      s.lives--;
      Sound.lose();
      if (s.lives <= 0) { updateHud(); setTimeout(() => gameOver(false), 1200); return; }
    }
    updateHud();
  }

  function loop(now) {
    if (s.over) return;
    const dt = Math.min(0.05, (now - s.last) / 1000);
    s.last = now;
    if (!s.paused) {
      s.playTime += dt;
      if (s.phase === 'count') {
        s.countdown -= dt;
        if (s.countdown <= 0) {
          s.phase = 'race'; Sound.click();
          if (s.warm) { s.warm = false; s.pos = 0; renderText(); }   // zurück an den Anfang
        }
      } else if (s.phase === 'race') {
        s.raceTime += dt;
        s.typeTime += dt;
        s.rival = Math.min(1, (s.raceTime * rivalPace() / 60) / s.text.length);
        if (s.rival >= 1) finishRace(false);
      } else if ((s.phase === 'won' || s.phase === 'lost') && now > s.phaseUntil && s.lives > 0) {
        nextRace();
      }
      for (const c of s.confetti) { c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 400 * dt; c.life -= dt; }
      s.confetti = s.confetti.filter(c => c.life > 0);
      const frac = s.phase === 'race' || s.phase === 'won' ? s.pos / s.text.length : 0;
      App.setLevel('race', s.level, frac, `Rennen ${s.level} · Gegner: ${rivalPace()} Anschläge/Min`);
    }
    draw();
    rafId = requestAnimationFrame(loop);
  }

  function draw() {
    const dark = DARK_THEMES.includes(document.documentElement.dataset.theme);
    const top = H * 0.18, laneH = H * 0.3, x0 = 60, x1 = W - 70;
    const t = s.playTime;
    const sk = s.skin;
    // Landschaft je nach Strecke – v17: steht still, nur die Autos fahren (Schnee und Blätter fallen weiter)
    if (sk === 'wueste') {
      ctx.fillStyle = '#f2c27a'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#e0a55c';
      for (let x = -40; x < W + 80; x += 120) { ctx.beginPath(); ctx.ellipse(x + 40, top - 4, 70, 18, 0, Math.PI, 0); ctx.fill(); }
      ctx.fillStyle = '#4f8a3c';
      for (let x = 30; x < W; x += 210) { const cx = x; ctx.fillRect(cx, H - 60, 8, 40); ctx.fillRect(cx - 10, H - 52, 6, 16); ctx.fillRect(cx + 12, H - 56, 6, 18); }
    } else if (sk === 'schnee') {
      ctx.fillStyle = '#eef6ff'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#2f6b3a';
      for (let x = 20; x < W + 60; x += 70) { const cx = x - 35; ctx.beginPath(); ctx.moveTo(cx - 16, top - 4); ctx.lineTo(cx, top - 44); ctx.lineTo(cx + 16, top - 4); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      for (let k = 0; k < 40; k++) { const y = (k * 47 + t * 40) % H, x = (k * 97 + Math.sin(t + k) * 10) % W; ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill(); }
    } else if (sk === 'mond') {
      ctx.fillStyle = '#07071c'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      for (let k = 0; k < 60; k++) { ctx.fillRect((k * 131) % W, (k * 71) % (top - 8), 2, 2); ctx.fillRect((k * 89) % W, top + laneH * 2 + 20 + (k * 53) % Math.max(10, H - top - laneH * 2 - 20), 2, 2); }
      ctx.fillStyle = '#6fa8ff'; ctx.beginPath(); ctx.arc(W - 90, top * 0.5, 20, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5fbf6a'; ctx.beginPath(); ctx.arc(W - 96, top * 0.5 - 4, 8, 0, Math.PI * 2); ctx.fill();
    } else if (sk === 'herbst') {
      ctx.fillStyle = '#e9c48a'; ctx.fillRect(0, 0, W, H);
      for (let x = 20; x < W + 80; x += 90) { const cx = x - 45;
        ctx.fillStyle = '#6b3a1a'; ctx.fillRect(cx - 3, top - 30, 6, 26);
        ctx.fillStyle = ['#c0571f', '#d9a21b', '#a03a14'][Math.abs(Math.round(x / 90)) % 3]; ctx.beginPath(); ctx.arc(cx, top - 38, 20, 0, Math.PI * 2); ctx.fill(); }
      ctx.font = '16px serif';
      for (let k = 0; k < 18; k++) { const y = (k * 61 + t * 45) % H, x = ((k * 113 - t * 60) % W + W) % W; ctx.fillText(k % 2 ? '🍂' : '🍁', x, y); }
    } else if (sk === 'nacht') {
      ctx.fillStyle = '#0a0618'; ctx.fillRect(0, 0, W, H);
      for (let i = 0, x = 0; x < W + 200; i++) { const w = 40 + (i * 29) % 50, h = 30 + (i * 47) % 70, cx = x - 100;
        ctx.fillStyle = '#1b1238'; ctx.fillRect(cx, top - h - 4, w, h);
        ctx.fillStyle = i % 2 ? '#ff2bd6' : '#00f0ff'; for (let wy = top - h + 4; wy < top - 10; wy += 10) for (let wx = cx + 5; wx < cx + w - 6; wx += 10) if ((wx + wy + i) % 3) ctx.fillRect(wx, wy, 4, 4);
        x += w + 6; }
      ctx.strokeStyle = '#ff2bd6'; ctx.lineWidth = 3; ctx.shadowColor = '#ff2bd6'; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.moveTo(0, top - 2); ctx.lineTo(W, top - 2); ctx.moveTo(0, top + laneH * 2 + 12); ctx.lineTo(W, top + laneH * 2 + 12); ctx.stroke(); ctx.shadowBlur = 0;
    } else if (sk === 'synth') {
      const g = ctx.createLinearGradient(0, 0, 0, top); g.addColorStop(0, '#2b0b4a'); g.addColorStop(1, '#ff6a3d'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, top);
      ctx.fillStyle = '#ffd34e'; ctx.beginPath(); ctx.arc(W / 2, top, Math.min(70, top * 0.9), Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#ff6a3d'; for (let k = 0; k < 4; k++) ctx.fillRect(W / 2 - 80, top - 10 - k * 14, 160, 3 + k);
      ctx.fillStyle = '#1a0b2e'; ctx.fillRect(0, top, W, H - top);
      ctx.strokeStyle = 'rgba(255,94,196,0.55)'; ctx.lineWidth = 1.5; const by = top + laneH * 2 + 10;
      for (let i = -10; i <= 10; i++) { ctx.beginPath(); ctx.moveTo(W / 2 + i * 30, by); ctx.lineTo(W / 2 + i * 120, H); ctx.stroke(); }
      for (let k = 0; k < 5; k++) { const y = by + Math.pow(((k + 0.5) / 5), 2) * (H - by); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    } else if (sk === 'gameboy') {
      ctx.fillStyle = '#9bbc0f'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#8bac0f'; for (let y = 0; y < H; y += 8) for (let x = ((y / 8) % 2) * 8; x < W; x += 16) ctx.fillRect(x, y, 8, 8);
      ctx.fillStyle = '#306230'; for (let x = 0; x < W + 64; x += 64) { const cx = x - 32; ctx.fillRect(cx, top - 24, 16, 16); ctx.fillRect(cx + 4, top - 32, 8, 8); ctx.fillRect(cx + 6, top - 8, 4, 8); }
    } else {
      ctx.fillStyle = dark ? '#1b2a1e' : '#8fd18a';
      ctx.fillRect(0, 0, W, H);
    }
    // Straße
    ctx.fillStyle = sk === 'wueste' ? '#a8784a' : sk === 'schnee' ? '#8fa3ba' : sk === 'mond' ? '#5a5a66' : sk === 'herbst' ? '#6b5a4a' : sk === 'nacht' ? '#1d1a2e' : sk === 'synth' ? '#2b1450' : sk === 'gameboy' ? '#306230' : '#4a4f5a';
    ctx.fillRect(0, top, W, laneH * 2 + 10);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.setLineDash([24, 18]);
    ctx.beginPath(); ctx.moveTo(0, top + laneH + 5); ctx.lineTo(W, top + laneH + 5); ctx.stroke();
    ctx.setLineDash([]);
    // Start- und Ziellinie
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x0 + 30, top, 4, laneH * 2 + 10);
    for (let y = top, k = 0; y < top + laneH * 2 + 10; y += 10, k++) {
      ctx.fillStyle = k % 2 ? '#111' : '#fff'; ctx.fillRect(x1 + 30, y, 10, 10);
      ctx.fillStyle = k % 2 ? '#fff' : '#111'; ctx.fillRect(x1 + 40, y, 10, 10);
    }
    // Autos
    const me = s.phase === 'count' ? 0 : s.pos / s.text.length;
    // eigenes Auto aus der Garage; Flammen leuchten kurz nach jedem richtigen Anschlag
    const power = s.phase === 'race' ? Math.max(0, 1 - (t - (s.lastHit || -9)) / 0.6) : s.phase === 'won' ? 1 : 0;
    const mx = x0 + (x1 - x0) * me, my = top + laneH * 0.5;
    if (typeof Garage !== 'undefined') {
      Garage.drawCar(ctx, mx, my, s.car, { power, t });
      ctx.font = `bold 12px ${FONT}`; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.fillText('Du', mx, my - 24);
    } else car(mx, my, '#3a6ff7', 'Du');
    car(x0 + (x1 - x0) * s.rival, top + laneH * 1.5 + 10, '#e5484d', `${rivalPace()}/min`);
    for (const c of s.confetti) { ctx.fillStyle = c.c; ctx.fillRect(c.x, c.y, 6, 6); }
    if (s.penFx && s.penFx.life > 0) {
      ctx.save(); ctx.globalAlpha = Math.min(1, s.penFx.life * 2); ctx.fillStyle = '#e5484d'; ctx.font = 'bold 20px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.textAlign = 'left'; ctx.fillText('⏱️ ' + s.penFx.text, x0 + (x1 - x0) * s.rival + 70, top + laneH * 1.5 + 10 - (1 - s.penFx.life) * 20); ctx.restore();
      s.penFx.life -= 1 / 60;
    }
    // Ansagen
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    let big = '', sub = '';
    if (s.phase === 'count') { big = String(Math.ceil(s.countdown)); sub = `Rennen ${s.level} – Finger auf die Grundreihe!` + (s.warm ? ' (Warmtippen zählt nicht)' : ''); }
    if (s.phase === 'won') { big = '🏁 Gewonnen!'; sub = 'Nächstes Rennen: Gegner wird schneller'; }
    if (s.phase === 'lost') { big = 'Knapp verloren'; sub = s.lives > 0 ? 'Ein Herz weniger – nächstes Rennen!' : ''; }
    if (big) {
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.fillRect(W / 2 - 230, H - 90, 460, 78);
      ctx.fillStyle = '#1b2433';
      ctx.font = `bold 34px ${FONT}`; ctx.fillText(big, W / 2, H - 62);
      ctx.font = `16px ${FONT}`; ctx.fillText(sub, W / 2, H - 30);
    }
  }

  Cosmetics.preview.race = (c, w, h, skin, t = 2) => {
    const o = [ctx, W, H, s];
    ctx = c; W = w; H = h;
    s = { skin, car: typeof Garage !== 'undefined' ? Garage.get() : null, playTime: 2, phase: 'run', pos: 8, text: 'x'.repeat(20), rival: 0.3, confetti: [], pace: 40, level: 1 };
    s.playTime = t;
    try { draw(); } finally { [ctx, W, H, s] = o; }
  };

  function car(x, y, color, label) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(-28, 12, 60, 6);
    ctx.fillStyle = color;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(-30, -12, 60, 24, 8); else ctx.rect(-30, -12, 60, 24);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillRect(2, -8, 14, 16);
    ctx.fillStyle = '#1b2433';
    [[-18, -14], [-18, 10], [16, -14], [16, 10]].forEach(([wx, wy]) => ctx.fillRect(wx, wy, 10, 5));
    ctx.font = `bold 13px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff'; ctx.fillText(label === 'Du' ? 'Du' : '', -8, 0);
    ctx.restore();
    if (label !== 'Du') {
      ctx.font = `bold 12px ${FONT}`; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
      ctx.fillText(label, x, y - 22);
    }
  }

  function updateHud() {
    $('rc-level').textContent = s.level;
    $('rc-wins').textContent = s.wins;
    $('rc-lives').textContent = App.livesText(s.lives, s.maxLives);
    const apm = s.typeTime > 3 ? Math.round(s.chars / (s.typeTime / 60)) : 0;
    $('rc-apm').textContent = apm || '–';
  }

  function pause(on) {
    if (!s || s.over) return;
    if (on && !s.paused) {
      s.paused = true;
      App.showOverlay('race', 'Pause', 'Weiter mit Esc oder dem Knopf.', () => pause(false), () => gameOver(true));
    } else if (!on && s.paused) {
      s.paused = false;
      s.last = performance.now();
      App.hideOverlay('race');
    }
  }

  function gameOver(quit) {
    if (s.over) return;
    s.over = true;
    if (!quit) setTimeout(() => Sound.gameover(), 250);
    cancelAnimationFrame(rafId);
    App.setKeyHandler(null);
    App.hideOverlay('race');
    const minutes = Math.max(s.typeTime, 1) / 60;
    const apm = Math.round(s.chars / minutes);
    const acc = Genau.of(s.chars, s.chars + s.errors);
    Results.show({
      aborted: quit,
      mode: 'race',
      title: quit ? 'Rennen beendet' : `Alle Herzen weg – Level ${s.level} erreicht! 🏁`,
      detail: `Level ${s.level}`,
      stats: [['Level erreicht', s.level, 'level'], ['Rennen gewonnen', s.wins], ['Anschläge/Min', apm, 'apm'], ['Genauigkeit', Genau.text(acc), 'acc'],
        ['Gegner zuletzt', rivalPace() + ' Anschl./Min'], ['Tippfehler', s.errors], ['Zeitstrafe gesamt', String(Math.round((s.penalty || 0) * 10) / 10).replace('.', ',') + ' s']],
      metrics: { level: s.level, apm, acc },
      extra: { level: s.level, wins: s.wins, keys: s.chars },
      problems: Results.problemList(s.problems),
      settings: cfg.summary.concat([['Gegner am Anfang', s.pace + ' Anschläge/Min']]),
      seconds: s.playTime,
      again: () => start()
    });
  }

  App.onLeave('race', () => { if (s && !s.over) { s.over = true; cancelAnimationFrame(rafId); } });
})();
