// =====================================================================
// SPIEL: BLITZ-REAKTION (fortlaufend)
// Ein Buchstabe erscheint. Drück ihn, bevor die Zeit abläuft.
// Mit jedem Level wird die Zeit kürzer (Start: 3,5 Sekunden).
// Wer einen Buchstaben verpasst, verliert ein Herz.
// Die Buchstaben stehen auf Schreiblinien, damit groß und klein
// eindeutig zu unterscheiden sind (z. B. u/U, v/V, w/W).
// =====================================================================

(() => {
  const PER_LEVEL = 8;                       // Buchstaben im ersten Level
  // v2.2: wie Erfahrungspunkte – jedes Level dauert ein kleines Stück länger als das vorige
  const perLevel = lv => Math.round(PER_LEVEL + 1.2 * (lv - 1) + 0.015 * (lv - 1) * (lv - 1));
  const START_LIMIT = { snail: 10000, veryslow: 5000, slow: 3500, medium: 2800, fast: 2200 };
  const MIN_LIMIT = 450;
  const FONT = '"Atkinson Hyperlegible", "Segoe UI", sans-serif';
  let canvas, ctx, keyboard, W = 0, H = 0;
  let cfg = null, s = null, rafId = null, metrics = null, stars = null;
  const $ = id => document.getElementById(id);

  Games.register('reaction', {
    title: 'Blitz-Reaktion', icon: '⚡', usesKeys: true, minKeys: 4,
    lead: 'Ein Buchstabe oder ein Wort taucht auf – tippe es, bevor der Ring abgelaufen ist! ' +
          `Nach ${PER_LEVEL} Treffern beginnt ein neues Level (danach dauert jedes Level ein bisschen länger), und die Zeit wird kürzer. Verpasst du einen, verlierst du ein Herz. ` +
          'Bei Wörtern gibt es für jeden weiteren Buchstaben etwas mehr Zeit. Wer sich vertippt, darf es noch richtig tippen – das gibt aber 0 Punkte und zählt nicht fürs Level.',
    options: [
      { id: 'content', type: 'seg', label: 'Es erscheinen …', short: 'Inhalt', def: 'letters',
        choices: [['letters', 'Buchstaben'], ['words', 'Wörter']],
        note: 'Wörter: Für jeden Buchstaben nach dem ersten gibt es 30 % der Grundzeit dazu (höchstens 0,7 s je Buchstabe).' },
      { id: 'wordLevel', type: 'seg', label: 'Schwierigkeit der Wörter', short: 'Wörter', def: '1', showIf: st => st.content === 'words',
        choices: [['1', '🟢 leicht'], ['2', '🟡 bis mittel'], ['3', '🟠 bis schwer']] },
      { id: 'speed', type: 'seg', label: 'Zeit am Anfang', short: 'Start-Zeit', def: 'slow',
        choices: [['snail', '🐌 10 s'], ['veryslow', '🚶 5 s'], ['slow', '🐢 3,5 s'], ['medium', '🐇 2,8 s'], ['fast', '🚀 2,2 s']] },
      { id: 'lives', type: 'seg', label: 'Herzen', def: '5', choices: [['3', '❤️ 3'], ['4', '❤️ 4'], ['5', '❤️ 5'], ['inf', '💚 unendlich']],
        note: '„Unendlich“ ist zum Üben: Die Runde dauert drei Minuten und zählt nicht für Bestwerte.' },
      'capitals', 'kb', 'finger',
      { id: 'skin', type: 'select', label: 'Hintergrund', def: 'sonne', choices: () => Cosmetics.choices('reaction'),
        note: 'Weitere Hintergründe schaltest du mit guten Ergebnissen in diesem Spiel frei.' }
    ],
    defaultPreset: 'upto-2',
    start
  });

  function setupCanvas() {
    if (canvas) return;
    canvas = $('reaction-canvas');
    ctx = canvas.getContext('2d');
    keyboard = new ScreenKeyboard($('reaction-kb'));
    window.addEventListener('resize', resize);
    window.addEventListener('blur', () => { if (s && !s.over && App.current() === 'reaction') pause(true); });
    document.querySelector('[data-pause=reaction]').addEventListener('click', () => pause(true));
  }

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0) return;
    W = rect.width; H = rect.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // Schriftmaße messen: Höhe von Großbuchstaben, x-Höhe und Unterlänge
  function measureFont(size) {
    ctx.font = `bold ${size}px ${FONT}`;
    const m = t => ctx.measureText(t);
    return {
      cap: m('H').actualBoundingBoxAscent || size * 0.7,
      x: m('x').actualBoundingBoxAscent || size * 0.5,
      desc: m('g').actualBoundingBoxDescent || size * 0.2
    };
  }

  // Zeit wird mit jedem Level kürzer – am Anfang sanft, und auch ab Level 50 immer noch ein bisschen
  // (nähert sich MIN_LIMIT an, erreicht es aber nie: Level 5 ≈ −15 %, Level 20 ≈ −45 %, Level 50 ≈ −68 %)
  function limitFor(level) {
    const start = START_LIMIT[cfg.speed];
    return Math.round((MIN_LIMIT + (start - MIN_LIMIT) * Math.exp(-0.05 * (level - 1))) * 10) / 10;
  }
  // Wörter: Grundzeit + je weiterem Buchstaben 30 % davon (höchstens 0,7 s) – mehr Zeit, aber nicht zu viel
  function extraPerLetter() { return Math.min(700, s.limit * 0.3); }
  function targetLimit() {
    const t = s.target;
    return t && t.ch.length > 1 ? s.limit + (t.ch.length - 1) * extraPerLetter() : s.limit;
  }
  function wordPool() {
    const maxTier = parseInt(cfg.wordLevel, 10) || 1;
    const all = wordsFor(cfg.keys, cfg.capitals);
    let words = all.filter(w => wordTier(w) <= maxTier && w.length <= 10);
    if (words.length < 4) words = all.filter(w => wordTier(w) < 4 && w.length <= 12);
    return words;
  }

  function start(config) {
    cfg = config || cfg;
    setupCanvas();
    const maxLives = cfg.lives === 'inf' ? Infinity : parseInt(cfg.lives, 10) || 5;
    s = {
      skin: Cosmetics.get('reaction', cfg.skin), level: 1, inLevel: 0, count: 0, limit: limitFor(1),
      lives: maxLives, maxLives,
      phase: 'ready', target: null, waitUntil: performance.now() + 1800,
      times: [], perKey: {}, wrong: 0, early: 0, missed: 0, problems: {},
      effects: [], startTime: performance.now(), pauseStart: 0, paused: false, over: false, last: null, banner: null,
      words: null, chars: 0, score: 0, activeMs: 0, wordHits: 0
    };
    if (cfg.content === 'words') {
      const w = wordPool();
      if (w.length >= 4) s.words = w;
      else s.banner = { text: 'Zu wenige Wörter', sub: 'Mit diesen Tasten gibt es noch kaum Wörter – es kommen Buchstaben.', until: performance.now() + 2500 };
    }
    App.show('reaction');
    $('reaction-kb').classList.toggle('hidden', !cfg.kb);
    $('reaction-finger').classList.toggle('hidden', !cfg.finger);
    App.hideOverlay('reaction');
    resize();
    document.fonts && document.fonts.load(`bold 80px ${FONT}`).then(() => { metrics = null; });
    updateHud();
    App.setKeyHandler(onKey);
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  // Für die Schritt-für-Schritt-Anleitung (js/tour.js): Welche Taste ist dran, und wo steht sie?
  Play.peek.reaction = () => {
    if (!s || s.over || s.phase !== 'show') return null;
    const t = s.target, w = s.words ? t.ch.length * 24 + 80 : 170;
    return { key: t.ch[t.typed], ready: performance.now() - t.shown > 350, hits: s.chars, rect: Play.spot(canvas, t.x - w / 2, t.y - 80, w, 160) };
  };

  function newTarget() {
    let ch;
    let tries = 0;
    do { ch = s.words ? randomItem(s.words) : randomChar(cfg.keys, cfg.capitals); } while (++tries < 10 && (s.words ? s.words.length : cfg.keys.length) > 1 && s.target && ch === s.target.ch);
    let x, y;
    const half = s.words ? Math.min(W * 0.45, Math.max(108, ch.length * 22 + 50)) : 0;
    for (let i = 0; i < 12; i++) {
      x = s.words ? half + 10 + Math.random() * Math.max(0, W - 2 * half - 20) : W * (0.2 + Math.random() * 0.6);
      y = H * (0.3 + Math.random() * 0.45);
      if (!s.target || Math.hypot(x - s.target.x, y - s.target.y) > 150) break;
    }
    s.target = { ch, x, y, shown: performance.now(), hue: Math.floor(Math.random() * 360), typed: 0 };
    s.phase = 'show';
    showNextKey();
  }
  function showNextKey() {
    const c = s.target.ch[s.target.typed];
    if (cfg.kb) keyboard.setTarget(c);
    if (cfg.finger) $('reaction-finger').innerHTML = fingerHintHTML(c);
  }

  function nextWait() {
    s.phase = 'wait';
    s.waitUntil = performance.now() + 400 + Math.random() * 800;
    if (cfg.kb) keyboard.setTarget(null);
    if (cfg.finger) $('reaction-finger').innerHTML = '';
  }

  function onKey(key) {
    if (key === 'Escape') { pause(!s.paused); return; }
    if (s.paused || s.over || key.length !== 1 || key === ' ') return;
    if (s.phase !== 'show') {
      if (s.phase === 'wait') {
        s.early++; if (Play.hit(false)) return;
        s.effects.push({ type: 'text', text: 'Zu früh!', x: W / 2, y: H / 2, color: '#f5a524', life: 0.8 });
        Sound.error();
      }
      return;
    }
    const t = s.target;
    const want = t.ch[t.typed];
    if (Play.hit(key === want)) return;
    if (t.ch.length > 1) KeyStats.key('reactwords', want, key);
    else { KeyStats.breakChain(); KeyStats.key('reaction', want, key); }
    if (t.ch.length > 1 && key === want && t.typed < t.ch.length - 1) {   // Wort: nächster Buchstabe
      t.typed++; s.chars++;
      if (cfg.kb) keyboard.flash(key, true);
      Sound.click();
      showNextKey();
      return;
    }
    if (key === want) {
      s.chars++;
      const rt = Math.round(performance.now() - t.shown);
      // Vorher falsch getippt? Dann geht es weiter, aber es gibt 0 Punkte und die Zeit zählt nicht.
      if (t.flawed) {
        s.flawed = (s.flawed || 0) + 1;
        if (cfg.kb) keyboard.flash(key, true);
        Sound.click();
        if (t.ch.length > 1) s.activeMs += rt;
        s.effects.push({ type: 'text', text: '0 Punkte – Fehler davor', x: t.x, y: t.y - (t.ch.length > 1 ? 85 : 95), color: '#e5484d', life: 1 });
        s.count++; nextWait();   // zählt nicht für das nächste Level
        updateHud();
        return;
      }
      if (rt >= 100) s.times.push(rt);   // unter 0,1 s ist es geraten, nicht reagiert
      s.hits = (s.hits || 0) + 1;
      (s.perKey[t.ch] = s.perKey[t.ch] || []).push(rt);
      s.last = rt;
      if (cfg.kb) keyboard.flash(key, true);
      Sound.pop();
      for (let i = 0; i < 18; i++) {
        const a = Math.random() * Math.PI * 2, v = 80 + Math.random() * 200;
        s.effects.push({ type: 'p', x: t.x, y: t.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5, color: `hsl(${t.hue},85%,60%)` });
      }
      if (t.ch.length > 1) {
        // Wörter: Punkte nach Länge, mit Bonus für übrige Zeit (je schneller, desto mehr)
        const left = Math.max(0, 1 - rt / targetLimit());
        const pts = Math.round(t.ch.length * 10 * (1 + left) * (1 + (s.level - 1) * 0.1));
        s.score += pts; s.activeMs += rt; s.wordHits++;
        s.effects.push({ type: 'text', text: `+${pts} · ${(rt / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1 })} s`, x: t.x, y: t.y - 85, color: left > 0.5 ? '#22a06b' : left > 0.25 ? '#3a6ff7' : '#f5a524', life: 0.9 });
      } else s.effects.push({ type: 'text', text: rt + ' ms', x: t.x, y: t.y - 95, color: rt < 600 ? '#22a06b' : rt < 1000 ? '#3a6ff7' : '#f5a524', life: 0.9 });
      advance();
    } else {
      s.wrong++;
      t.flawed = true;
      s.problems[want] = (s.problems[want] || 0) + 1;
      if (cfg.kb) keyboard.flash(key, false);
      s.effects.push({ type: 'shake', life: 0.25 });
      // Groß/klein verwechselt? Dann einen Hinweis zeigen
      if (key.toLowerCase() === want.toLowerCase()) {
        s.effects.push({ type: 'text', text: want === want.toUpperCase() ? 'Groß! ⇧ benutzen' : 'Klein – ohne ⇧', x: t.x, y: t.y + 110, color: '#f5a524', life: 1 });
      }
      Sound.error();
    }
    updateHud();
  }

  function advance(missed) {
    s.count++;
    if (!missed) s.inLevel++;   // nur Treffer bringen das nächste Level näher
    if (s.inLevel >= perLevel(s.level)) {
      s.level++;
      s.inLevel = 0;
      s.limit = limitFor(s.level);
      s.banner = { text: `Level ${s.level}!`, sub: s.words ? `Jetzt ${(s.limit / 1000).toLocaleString('de-DE', { maximumFractionDigits: 2 })} s + ${(Math.round(extraPerLetter() / 100) / 10).toLocaleString('de-DE')} s je weiterem Buchstaben` : `Jetzt ${(s.limit / 1000).toLocaleString('de-DE', { maximumFractionDigits: 2 })} Sekunden pro Buchstabe`, until: performance.now() + 1600 };
      Sound.level();
      s.phase = 'wait';
      s.waitUntil = performance.now() + 1700;
      if (cfg.kb) keyboard.setTarget(null);
      if (cfg.finger) $('reaction-finger').innerHTML = '';
    } else nextWait();
    updateHud();
  }

  function loop(now) {
    if (s.over) return;
    if (!s.paused) {
      if (s.lives === Infinity && s.phase !== 'show' && now - s.startTime > 180000) { gameOver(false); return; }
      if ((s.phase === 'ready' || s.phase === 'wait') && now >= s.waitUntil) newTarget();
      if (s.phase === 'show' && now - s.target.shown > targetLimit()) {
        s.missed++;
        s.lives--;
        const miss = s.target.ch[s.target.typed] || s.target.ch;
        s.missMs = (s.missMs || 0) + targetLimit();   // verpasst zählt mit der vollen Zeit
        if (s.words) s.activeMs += targetLimit();
        s.problems[miss] = (s.problems[miss] || 0) + 1;
        s.effects.push({ type: 'text', text: 'Verpasst – ' + s.target.ch, x: s.target.x, y: s.target.y, color: '#e5484d', life: 0.9 });
        lifeLost();
        if (s.lives <= 0) { updateHud(); setTimeout(() => gameOver(false), 500); s.phase = 'done'; }
        else advance(true);
      }
    }
    draw(now);
    rafId = requestAnimationFrame(loop);
  }

  function draw(now) {
    let dark = DARK_THEMES.includes(document.documentElement.dataset.theme);
    const dt = 1 / 60;
    let shake = 0;
    for (const e of s.effects) if (e.type === 'shake') shake = Math.max(shake, e.life * 30);
    ctx.save();
    if (shake) ctx.translate((Math.random() - 0.5) * shake, 0);
    drawBackground(s.skin, dark, now / 1000);
    // Jeder Hintergrund legt selbst fest, ob er dunkel ist; nur der normale richtet sich nach dem Design
    if (s.skin && s.skin !== 'standard') dark = ['tafel', 'wald', 'sterne', 'sturm', 'vulkan', 'arcade', 'polar', 'galaxie'].includes(s.skin) || (typeof SkinArt !== 'undefined' && !!SkinArt.dark(s.skin));

    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    if (s.phase === 'ready') {
      ctx.fillStyle = dark ? '#e8edf5' : '#1b2433';
      ctx.font = `bold 30px ${FONT}`;
      ctx.fillText('Finger auf die Grundreihe … gleich geht es los!', W / 2, H / 2);
    }
    if (s.phase === 'show' && !s.paused) drawTarget(now, dark);

    if (s.banner && now < s.banner.until) {
      ctx.font = `bold 46px ${FONT}`;
      ctx.fillStyle = '#7a5af8';
      ctx.fillText(s.banner.text, W / 2, H / 2 - 10);
      ctx.font = `bold 20px ${FONT}`;
      ctx.fillStyle = dark ? '#e8edf5' : '#1b2433';
      ctx.fillText(s.banner.sub, W / 2, H / 2 + 26);
    }

    for (const e of s.effects) {
      e.life -= dt;
      if (e.type === 'p') {
        e.x += e.vx * dt; e.y += e.vy * dt;
        ctx.globalAlpha = Math.max(0, e.life * 2);
        ctx.fillStyle = e.color;
        ctx.beginPath(); ctx.arc(e.x, e.y, 5, 0, Math.PI * 2); ctx.fill();
      } else if (e.type === 'text') {
        e.y -= 30 * dt;
        ctx.globalAlpha = Math.max(0, Math.min(1, e.life * 2));
        ctx.font = `bold 26px ${FONT}`;
        ctx.lineWidth = 5; ctx.strokeStyle = dark ? '#0d1022' : '#ffffff';
        ctx.strokeText(e.text, e.x, e.y);
        ctx.fillStyle = e.color; ctx.fillText(e.text, e.x, e.y);
      }
    }
    ctx.globalAlpha = 1;
    s.effects = s.effects.filter(e => e.life > 0);
    ctx.restore();
    drawFlash();
  }

  // ---------- Hintergründe (freischaltbar, siehe js/cosmetics.js) ----------
  // Die Buchstaben-Karte bleibt immer weiß mit dunkler Schrift – nur die Umgebung ändert sich.
  function radial(c0, c1) {
    const g = ctx.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, Math.max(W, H) * 0.7);
    g.addColorStop(0, c0); g.addColorStop(1, c1);
    ctx.fillStyle = g;
    ctx.fillRect(-20, 0, W + 40, H);
  }
  Cosmetics.preview.reaction = (c, w, h, skin, t = 3) => {
    const o = [ctx, W, H];
    ctx = c; W = w; H = h;
    try { drawBackground(skin, false, t); } finally { [ctx, W, H] = o; }
  };

  function drawBackground(skin, dark, t) {
    if (typeof SkinArt !== 'undefined' && SkinArt.has(skin)) { SkinArt.draw(ctx, W, H, skin, t); return; }
    if (!stars) stars = Array.from({ length: 70 }, (_, i) => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.6 + 0.4 }));
    if (skin === 'tafel') {
      radial('#2f6b4f', '#1d4a36');
      ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 14; ctx.strokeRect(7, 7, W - 14, H - 14);
      ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.font = `28px ${FONT}`; ctx.textAlign = 'left';
      ['a s d f', 'j k l ö', '1 + 1 = 2', 'ABC'].forEach((txt, i) => ctx.fillText(txt, 40 + (i % 2) * (W - 220), 60 + Math.floor(i / 2) * (H - 110)));
    } else if (skin === 'wald') {
      radial('#2f7d4a', '#123d24');
      for (let i = 0; i < 14; i++) {
        const x = (i * 97) % W, y = (i * 61) % H, a = t * 0.4 + i;
        ctx.fillStyle = i % 2 ? 'rgba(120,200,110,0.25)' : 'rgba(40,120,60,0.35)';
        ctx.beginPath(); ctx.ellipse(x, y, 70, 26, Math.sin(a) * 0.3 + i, 0, Math.PI * 2); ctx.fill();
      }
    } else if (skin === 'sterne' || skin === 'sturm') {
      radial(skin === 'sturm' ? '#2b3448' : '#1d1a4a', skin === 'sturm' ? '#0d111b' : '#070716');
      if (skin === 'sterne') {
        for (const st of stars) {
          ctx.fillStyle = `rgba(255,255,255,${0.5 + 0.5 * Math.sin(t * 2 + st.x * 50)})`;
          ctx.beginPath(); ctx.arc(st.x * W, st.y * H, st.r, 0, Math.PI * 2); ctx.fill();
        }
      } else {
        // ab und zu ein Wetterleuchten am Rand (nicht hinter der Karte)
        const flash = Math.max(0, Math.sin(t * 0.9) - 0.96) * 25;
        if (flash > 0) { ctx.fillStyle = `rgba(200,220,255,${flash * 0.25})`; ctx.fillRect(0, 0, W, H); }
        ctx.strokeStyle = 'rgba(150,170,210,0.25)'; ctx.lineWidth = 1.5;
        for (const st of stars) {
          const y = (st.y * H + t * 300 * (st.r + 0.5)) % H;
          ctx.beginPath(); ctx.moveTo(st.x * W, y); ctx.lineTo(st.x * W - 4, y + 14); ctx.stroke();
        }
      }
    } else if (skin === 'vulkan') {
      radial('#5a1a0c', '#1a0605');
      for (const st of stars) {
        const y = H - ((st.y * H + t * 45 * (st.r + 0.5)) % H);
        ctx.fillStyle = `rgba(255,${120 + Math.floor(st.r * 60)},40,${0.4 + 0.4 * Math.sin(t * 3 + st.x * 20)})`;
        ctx.beginPath(); ctx.arc(st.x * W, y, st.r + 0.8, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#ff5a1a';
      ctx.beginPath(); ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 16) ctx.lineTo(x, H - 14 - Math.sin(x / 40 + t * 2) * 4);
      ctx.lineTo(W, H); ctx.fill();
    } else if (skin === 'candy') {
      radial('#fff0f8', '#ffc6e2');
      const cols = ['#ff5fa8', '#8f7cff', '#3ec4a6', '#ffb02e'];
      for (let i = 0; i < 18; i++) {
        const x = (i * 131) % W, y = (i * 89 + t * 10) % H;
        ctx.save(); ctx.translate(x, y); ctx.rotate(i + t * 0.2);
        ctx.fillStyle = cols[i % 4]; ctx.globalAlpha = 0.55;
        ctx.fillRect(-9, -2.5, 18, 5);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    } else if (skin === 'gold') {
      radial('#fff5d6', '#f0c95a');
      ctx.strokeStyle = 'rgba(184,134,43,0.25)'; ctx.lineWidth = 2;
      for (let r = 60; r < Math.max(W, H); r += 70) { ctx.beginPath(); ctx.arc(W / 2, H / 2, r, 0, Math.PI * 2); ctx.stroke(); }
    } else if (skin === 'wueste') {
      radial('#fff0cf', '#f2b867');
      ctx.fillStyle = 'rgba(216,140,60,0.35)';
      for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, H - 30 - k * 26 - Math.sin(x / 120 + k * 2 + t * 0.1) * 14); ctx.lineTo(W, H); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,250,210,0.8)'; ctx.beginPath(); ctx.arc(W * 0.86, 60, 30, 0, Math.PI * 2); ctx.fill();
    } else if (skin === 'sakura') {
      radial('#fff3f8', '#ffc9de');
      for (const st of stars) {
        const y = (st.y * H + t * 25 * (st.r + 0.6)) % H;
        ctx.fillStyle = 'rgba(255,120,170,0.55)';
        ctx.beginPath(); ctx.ellipse(st.x * W + Math.sin(t + st.y * 20) * 16, y, st.r + 3, st.r + 1, t + st.x * 9, 0, Math.PI * 2); ctx.fill();
      }
    } else if (skin === 'arcade') {
      radial('#2a1050', '#0a0418');
      // Raster-Boden wie bei alten Spielautomaten
      ctx.strokeStyle = 'rgba(255,60,200,0.45)'; ctx.lineWidth = 1.5;
      const hz = H * 0.62;
      for (let i = -10; i <= 10; i++) { ctx.beginPath(); ctx.moveTo(W / 2 + i * 20, hz); ctx.lineTo(W / 2 + i * 140, H); ctx.stroke(); }
      for (let k = 0; k < 8; k++) { const y = hz + Math.pow(((k + (t * 0.8) % 1) / 8), 2) * (H - hz); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      const sun = ctx.createLinearGradient(0, hz - 110, 0, hz);
      sun.addColorStop(0, '#ffe14d'); sun.addColorStop(1, '#ff3d8b');
      ctx.fillStyle = sun; ctx.beginPath(); ctx.arc(W / 2, hz, 100, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#0a0418'; for (let k = 1; k < 6; k++) ctx.fillRect(W / 2 - 100, hz - k * 16, 200, 3 + k);
    } else if (skin === 'polar') {
      radial('#123a4a', '#04121f');
      [['rgba(60,255,170,', 0.25], ['rgba(140,120,255,', 0.4]].forEach(([c, base], k) => {
        ctx.fillStyle = c + '0.18)';
        ctx.beginPath(); ctx.moveTo(0, H * (base + 0.15));
        for (let x = 0; x <= W; x += 20) ctx.lineTo(x, H * base + Math.sin(x / 100 + t * 0.6 + k * 2) * 34);
        ctx.lineTo(W, H * (base + 0.15)); ctx.fill();
      });
      for (const st of stars) { ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(st.x * W, st.y * H, st.r * 0.8, 0, Math.PI * 2); ctx.fill(); }
    } else if (skin === 'galaxie') {
      radial('#2a0f4d', '#05030f');
      const gx = W / 2, gy = H / 2;
      for (let k = 0; k < 260; k++) {
        const a = k * 0.22 + t * 0.06, r = k * 1.3;
        ctx.fillStyle = k % 3 ? 'rgba(180,140,255,0.45)' : 'rgba(255,170,220,0.5)';
        [0, Math.PI].forEach(off => { ctx.beginPath(); ctx.arc(gx + Math.cos(a + off) * r * 1.5, gy + Math.sin(a + off) * r * 0.7, 1.5, 0, Math.PI * 2); ctx.fill(); });
      }
      for (const st of stars) { ctx.fillStyle = `rgba(255,255,255,${0.5 + 0.5 * Math.sin(t * 2 + st.x * 50)})`; ctx.beginPath(); ctx.arc(st.x * W, st.y * H, st.r, 0, Math.PI * 2); ctx.fill(); }
    } else {
      radial(dark ? '#24204a' : '#fff7e0', dark ? '#0d1022' : '#ffe2b8');
      ctx.strokeStyle = dark ? 'rgba(255,255,255,0.05)' : 'rgba(245,165,36,0.15)';
      ctx.lineWidth = 2;
      for (let r = 60; r < Math.max(W, H); r += 70) { ctx.beginPath(); ctx.arc(W / 2, H / 2, r, 0, Math.PI * 2); ctx.stroke(); }
    }
  }

  // Buchstabe auf einer Karte mit Schreiblinien (wie im Schulheft)
  function drawTarget(now, dark) {
    const t = s.target;
    const left = 1 - Math.min(1, (now - t.shown) / targetLimit());
    const pop = Math.min(1, (now - t.shown) / 120);
    if (t.ch.length > 1) return drawWord(t, left, pop, dark);
    const size = 92;
    if (!metrics) metrics = measureFont(size);
    const cardW = 150 * (0.7 + 0.3 * pop), cardH = 170 * (0.7 + 0.3 * pop);
    const cx = t.x, cy = t.y;
    // Zeitring
    ctx.beginPath(); ctx.arc(cx, cy, 108, 0, Math.PI * 2);
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'; ctx.lineWidth = 9; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 108, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left);
    ctx.strokeStyle = left > 0.35 ? `hsl(${t.hue},85%,55%)` : '#e5484d';
    ctx.lineCap = 'round'; ctx.stroke(); ctx.lineCap = 'butt';
    // Karte
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,0.2)'; ctx.shadowBlur = 14;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 18); else ctx.rect(cx - cardW / 2, cy - cardH / 2, cardW, cardH);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = s.skin === 'gold' ? '#c99a2e' : `hsl(${t.hue},85%,55%)`;
    ctx.fillRect(cx - cardW / 2, cy - cardH / 2, cardW, 10);
    if (s.skin === 'gold') { ctx.strokeStyle = '#e8b93c'; ctx.lineWidth = 4; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 18); ctx.stroke(); }
    // Schreiblinien: Oberlinie, Mittellinie, Grundlinie, Unterlinie
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(0.7 + 0.3 * pop, 0.7 + 0.3 * pop);
    const base = 38;
    const lines = [base - metrics.cap, base - metrics.x, base, base + metrics.desc];
    ctx.fillStyle = 'rgba(58,111,247,0.10)';
    ctx.fillRect(-62, base - metrics.x, 124, metrics.x);          // Band der Kleinbuchstaben
    ctx.strokeStyle = 'rgba(58,111,247,0.55)';
    lines.forEach((ly, i) => {
      ctx.lineWidth = i === 2 ? 2.5 : 1.2;
      ctx.setLineDash(i === 1 ? [6, 5] : []);
      ctx.beginPath(); ctx.moveTo(-62, ly); ctx.lineTo(62, ly); ctx.stroke();
    });
    ctx.setLineDash([]);
    ctx.font = `bold ${size}px ${FONT}`;
    ctx.fillStyle = '#1b2433';
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(t.ch, 0, base);
    // Hinweis für Großbuchstaben
    const isUpper = t.ch !== t.ch.toLowerCase();
    if (cfg.capitals) {
      ctx.font = `bold 15px ${FONT}`;
      ctx.fillStyle = isUpper ? '#e5484d' : '#5d6b80';
      ctx.fillText(isUpper ? '⇧ GROSS' : 'klein', 0, -62);
    }
    ctx.restore();
  }

  // Wort auf einer breiten Karte mit Schreiblinien; Zeit als Balken unter der Karte
  function drawWord(t, left, pop, dark) {
    const size = 60;
    ctx.font = `bold ${size}px ${FONT}`;
    const m = measureFont(size);
    ctx.font = `bold ${size}px ${FONT}`;
    const tw = ctx.measureText(t.ch).width;
    const sc = 0.7 + 0.3 * pop;
    const cardW = Math.min(W - 20, tw + 70), cardH = 130;
    ctx.save();
    ctx.translate(t.x, t.y); ctx.scale(sc, sc);
    ctx.fillStyle = '#ffffff'; ctx.shadowColor = 'rgba(0,0,0,0.2)'; ctx.shadowBlur = 14;
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 18); else ctx.rect(-cardW / 2, -cardH / 2, cardW, cardH);
    ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = s.skin === 'gold' ? '#c99a2e' : `hsl(${t.hue},85%,55%)`;
    ctx.fillRect(-cardW / 2, -cardH / 2, cardW, 9);
    const base = 26, lx = cardW / 2 - 18;
    ctx.fillStyle = 'rgba(58,111,247,0.10)'; ctx.fillRect(-lx, base - m.x, lx * 2, m.x);
    ctx.strokeStyle = 'rgba(58,111,247,0.55)';
    [base - m.cap, base - m.x, base, base + m.desc].forEach((ly, i) => {
      ctx.lineWidth = i === 2 ? 2.5 : 1.2; ctx.setLineDash(i === 1 ? [6, 5] : []);
      ctx.beginPath(); ctx.moveTo(-lx, ly); ctx.lineTo(lx, ly); ctx.stroke();
    });
    ctx.setLineDash([]);
    ctx.font = `bold ${size}px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    let x = -tw / 2;
    const done = t.ch.slice(0, t.typed), cur = t.ch[t.typed], rest = t.ch.slice(t.typed + 1);
    if (done) { ctx.fillStyle = '#22a06b'; ctx.fillText(done, x, base); x += ctx.measureText(done).width; }
    if (cur) {
      const cw = ctx.measureText(cur).width;
      ctx.fillStyle = 'rgba(245,165,36,0.28)'; ctx.fillRect(x - 2, base - m.cap - 6, cw + 4, m.cap + m.desc + 12);
      ctx.fillStyle = '#1b2433'; ctx.fillText(cur, x, base); x += cw;
    }
    if (rest) { ctx.fillStyle = '#1b2433'; ctx.fillText(rest, x, base); }
    // Zeitbalken
    const bw = cardW - 30;
    ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.fillRect(-bw / 2, cardH / 2 - 18, bw, 8);
    ctx.fillStyle = left > 0.35 ? `hsl(${t.hue},85%,50%)` : '#e5484d';
    ctx.fillRect(-bw / 2, cardH / 2 - 18, bw * left, 8);
    ctx.restore();
  }

  function avg(a) { return a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0; }

  function updateHud() {
    $('rh-limit').textContent = (s.limit / 1000).toLocaleString('de-DE', { maximumFractionDigits: 2 }) + ' s';
    $('rh-last').textContent = s.words ? s.score + ' Pkt.' : s.last ? s.last + ' ms' : '–';
    $('rh-avg').textContent = s.times.length ? avg(s.times) + ' ms' : '–';
    $('rh-lives').textContent = App.livesText(s.lives, s.maxLives);
    App.setLevel('reaction', s.level, s.inLevel / perLevel(s.level), `${s.inLevel} / ${perLevel(s.level)} ${s.words ? 'Wörter' : 'Buchstaben'} bis Level ${s.level + 1}`);
    const lab = $('rh-limit').previousSibling;
    if (lab && lab.nodeType === 3) lab.textContent = s.words ? 'Grundzeit pro Wort: ' : 'Zeit pro Buchstabe: ';
    const lab2 = $('rh-last').previousSibling;
    if (lab2 && lab2.nodeType === 3) lab2.textContent = s.words ? 'Punkte: ' : 'Letzte: ';
  }

  function pause(on) {
    if (!s || s.over) return;
    if (on && !s.paused) {
      s.paused = true; s.pauseStart = performance.now();
      App.showOverlay('reaction', 'Pause', 'Weiter mit Esc oder dem Knopf.', () => pause(false), () => gameOver(true));
    } else if (!on && s.paused) {
      s.paused = false;
      const d = performance.now() - s.pauseStart;
      s.startTime += d;
      if (s.phase === 'show') s.target.shown += d;
      else s.waitUntil += d;
      if (s.banner) s.banner.until += d;
      App.hideOverlay('reaction');
    }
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
    App.hideOverlay('reaction');
    const hits = s.hits || 0, easy = s.lives === Infinity ? { easy: true } : {};
    const tries = hits + s.wrong + s.early + s.missed;
    const acc = Genau.of(hits, tries);
    // Ø Reaktionszeit: Verpasste zählen mit ihrer vollen Zeit, sonst würde der Wert mit jedem Level von selbst besser
    const average = s.times.length ? Math.round((s.times.reduce((a, b) => a + b, 0) + (s.missMs || 0)) / (s.times.length + s.missed)) : 0;
    const slow = Object.entries(s.perKey).map(([k, a]) => [k, avg(a)]).sort((a, b) => b[1] - a[1]);
    const problems = Results.problemList(s.problems, n => n + '× falsch/verpasst');
    for (const [k, ms] of slow) {
      if (problems.length >= 8) break;
      if (!problems.find(p => p.key === k) && ms > average * 1.1) problems.push({ key: k, label: 'Ø ' + ms + ' ms' });
    }
    if (s.words) {
      // Eigene Auswertung „Blitz-Wörter“ – getrennt von der Buchstaben-Reaktionszeit
      const secs = (performance.now() - s.startTime) / 1000;
      const wtries = s.wordHits + s.missed + (s.flawed || 0);
      const wacc = Genau.of(s.chars, s.chars + s.wrong);
      const wapm = s.activeMs > 3000 ? Math.round(s.chars / (s.activeMs / 60000)) : 0;
      Results.show({
        aborted: quit, mode: 'reactwords',
        title: quit ? 'Spiel beendet' : s.lives === Infinity ? 'Drei Minuten geschafft! ⚡' : `Level ${s.level} erreicht! ⚡`,
        detail: `Level ${s.level}`,
        stats: [
          ['Punkte', s.score, 'score'], ['Level erreicht', s.level, 'level'], ['Wörter geschafft', `${s.wordHits} von ${wtries}`],
          ['Anschläge/Min (beim Tippen)', wapm || '–', 'apm'], ['Ø Zeit pro Wort', s.wordHits ? (Math.round(average / 100) / 10).toLocaleString('de-DE') + ' s' : '–'],
          ['Genauigkeit', Genau.text(wacc), 'acc'], ['Richtige Anschläge', s.chars], ['Falsche Tasten / zu früh', `${s.wrong} / ${s.early}`], ['Wörter mit Fehler (0 Punkte)', s.flawed || 0],
          ['Grundzeit zuletzt', (s.limit / 1000).toLocaleString('de-DE', { maximumFractionDigits: 2 }) + ' s']
        ],
        metrics: { score: s.score, level: s.level, apm: wapm, acc: wacc },
        extra: Object.assign({ level: s.level, hits: s.wordHits, keys: s.chars }, easy),
        problems: Results.problemList(s.problems, n => n + '× falsch/verpasst'),
        settings: cfg.summary,
        seconds: secs,
        again: () => start()
      });
      return;
    }
    Results.show({
      aborted: quit,
      mode: 'reaction',
      title: quit ? 'Spiel beendet' : s.lives === Infinity ? 'Drei Minuten geschafft! ⚡' : `Level ${s.level} erreicht! ⚡`,
      detail: `Level ${s.level}`,
      stats: [
        ['Level erreicht', s.level], ['Ø Reaktionszeit', average ? average + ' ms' : '–', 'reaction'],
        ['Schnellste', s.times.length ? Math.min(...s.times) + ' ms' : '–'], ['Treffer', hits],
        ['Genauigkeit', Genau.text(acc), 'acc'], ['Falsche Taste / zu früh', `${s.wrong} / ${s.early}`], ['Mit Fehler (zählt nicht)', s.flawed || 0],
        ['Zeit pro Buchstabe zuletzt', (s.limit / 1000).toLocaleString('de-DE', { maximumFractionDigits: 2 }) + ' s']
      ],
      metrics: { reaction: average, acc },
      extra: Object.assign({ level: s.level, hits, keys: hits }, easy),
      problems,
      settings: cfg.summary,
      seconds: (performance.now() - s.startTime) / 1000,
      again: () => start()
    });
  }

  window.__rxTarget = () => s && s.target ? { ch: s.target.ch, typed: s.target.typed, phase: s.phase } : null;   // für automatische Tests
  App.onLeave('reaction', () => { if (s && !s.over) { s.over = true; cancelAnimationFrame(rafId); } });
})();
