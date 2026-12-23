// =====================================================================
// DESIGN-EFFEKTE: ruhige Hintergrund-Animationen passend zum Design
// (nur auf Menü-Seiten, nicht in den Spielen – damit nichts ablenkt).
// Wer Bewegung nicht mag: Betriebssystem-Einstellung „Bewegung reduzieren“
// schaltet die Animationen automatisch ab.
// =====================================================================

const ThemeFX = (() => {
  // pro Design: welche Teilchen, wie viele, wie bewegen sie sich
  const FX = {
    dark:   { items: ['✦'], n: 14, move: 'twinkle', color: 'rgba(255,255,255,.5)' },
    nature: { items: ['🍃', '🌼'], n: 5, move: 'fall' },
    wald:   { items: ['🍂', '🍃', '🍁'], n: 12, move: 'fall' },
    ocean:  { items: ['○', '◦', '○'], n: 6, move: 'rise', color: 'rgba(15,155,176,.35)' },
    vulkan: { items: ['●', '•'], n: 18, move: 'rise', color: '#ff7a2f', glow: true },
    candy:  { items: ['🍬', '🍭', '🧁', '🍩', '✦'], n: 12, move: 'drift' },
    neon:   { items: ['✦', '+'], n: 14, move: 'twinkle', color: '#ff2bd6', glow: true },
    bronze: { items: ['✦'], n: 12, move: 'twinkle', color: '#c9854d' },
    silver: { items: ['✦'], n: 12, move: 'twinkle', color: '#9aa6b8' },
    gold:   { items: ['✦', '★'], n: 16, move: 'twinkle', color: '#e8b93c', glow: true },
    sakura: { items: ['🌸', '❀'], n: 14, move: 'fall', color: '#ff8fb8' },
    desert: { items: ['·', '•'], n: 16, move: 'drift', color: '#c98a3c' },
    galaxy: { items: ['✦', '·', '★', '✧'], n: 10, move: 'twinkle', color: '#c9b8ff', glow: true },
    aurora: { items: ['✦', '·'], n: 18, move: 'twinkle', color: '#9ff5d6', glow: true },
    arcade: { items: ['▪', '◆', '✚'], n: 14, move: 'rise', color: '#ffe14d', glow: true },
    rainbow: { items: ['●'], n: 14, move: 'drift', rainbow: true },
    // v9
    gameboy:  { items: ['▪', '■', '♥'], n: 12, move: 'drift', color: '#306230' },
    chalk:    { items: ['·', '∙', '✎'], n: 14, move: 'drift', color: 'rgba(255,255,255,.55)' },
    cyber:    { items: ['0', '1', 'ア', 'カ', '1', '0', 'サ', '>'], n: 30, move: 'fall', color: '#00f0ff', glow: true, code: true },
    terminal: { items: ['_'], n: 0, move: 'twinkle' },
    fireice:  { items: ['•', '✦', '❄', '❅', '•'], n: 24, move: 'fireice' },
    biotech:  { items: ['●', '•', '·'], n: 22, move: 'drift', color: '#1de9b6', glow: true },
    autumn:   { items: ['🍂'], n: 0, move: 'fall' },
    paper:    { items: ['◆', '▲', '■'], n: 10, move: 'drift', color: 'rgba(143,127,240,.5)' },
    comic:    { items: ['★', '✸', '●'], n: 10, move: 'twinkle', color: '#e53935' },
    synthwave:{ items: ['✦', '·'], n: 14, move: 'twinkle', color: '#ffd34e', glow: true },
    // v12
    storm:     { items: ['·'], n: 0, move: 'fall' },
    deepsea:   { items: ['○', '◦', '∘'], n: 22, move: 'rise', color: 'rgba(140,210,255,.55)' },
    icepalace: { items: ['❄', '❅', '❆', '·', '✦'], n: 30, move: 'fall', color: 'rgba(120,190,240,.75)' },
    lab:       { items: ['○', '◯', '∘'], n: 20, move: 'rise', color: '#39e67a', glow: true },
    ghost:     { items: ['✦', '·'], n: 12, move: 'twinkle', color: 'rgba(230,220,255,.6)' },
    steampunk: { items: ['·', '•'], n: 10, move: 'rise', color: '#ffb347', glow: true }
  };
  // Deko-Ebenen: größere, langsame Elemente (Wolken, Quallen, Zahnräder …)
  const rnd = (a, b) => a + Math.random() * (b - a);
  const DECO = {
    storm: () => {
      let h = '';
      for (let i = 0; i < 70; i++) h += `<span class="fx-deco fx-rain" style="left:${rnd(0, 104).toFixed(1)}%;animation-duration:${rnd(.6, 1).toFixed(2)}s;animation-delay:${(-rnd(0, 1)).toFixed(2)}s;opacity:${rnd(.2, .5).toFixed(2)}"></span>`;
      return h;
    },
    deepsea: () => {
      let h = '';
      const cols = ['rgba(255,170,255,.9)', 'rgba(120,220,255,.9)', 'rgba(180,255,200,.85)'];
      for (let i = 0; i < 5; i++) h += `<span class="fx-deco fx-jelly" style="left:${(8 + i * 19 + rnd(-4, 4)).toFixed(0)}%;animation-duration:${rnd(26, 40).toFixed(0)}s;animation-delay:${(-rnd(0, 36)).toFixed(0)}s;transform:scale(${rnd(.6, 1.2).toFixed(2)});background:radial-gradient(circle at 50% 35%, ${cols[i % 3]}, rgba(120,80,255,.35) 65%, rgba(80,60,255,.1))"></span>`;
      return h;
    },
    icepalace: () => {
      let h = '';
      for (let i = 0; i < 8; i++) h += `<span class="fx-deco fx-p fx-twinkle fx-ice" style="left:${rnd(2, 96).toFixed(0)}%;top:${rnd(5, 90).toFixed(0)}%;font-size:${rnd(22, 40).toFixed(0)}px;animation-duration:${rnd(3, 6).toFixed(1)}s">✦</span>`;
      return h;
    },
    lab: () => {
      let h = '';
      for (let i = 0; i < 5; i++) h += `<span class="fx-deco fx-meter" style="left:${rnd(2, 92).toFixed(0)}%;top:${rnd(8, 92).toFixed(0)}%;animation-duration:${rnd(1.2, 3).toFixed(1)}s">${(rnd(10, 99)).toFixed(1)} ${['pH', 'ml', '°C', 'mg', 'V'][i]}</span>`;
      return h;
    },
    ghost: () => {
      let h = '<span class="fx-deco fx-fog"></span>';
      for (let i = 0; i < 7; i++) h += `<span class="fx-deco fx-candle" style="left:${(5 + i * 14 + rnd(-3, 3)).toFixed(0)}%;top:${rnd(18, 70).toFixed(0)}%;animation-duration:${rnd(2.5, 4.5).toFixed(1)}s;animation-delay:${(-rnd(0, 4)).toFixed(1)}s">🕯️</span>`;
      return h;
    },
    steampunk: () => [[3, 30], [96, 52]].map(([x, y], i) => `<span class="fx-deco fx-piston" style="left:${x}%;top:${y}%;animation-delay:${i * 0.8}s"></span>`).join(''),
    vulkan: () => '<span class="fx-deco fx-shimmer"></span>',
    // v20: Galaxie-Nebel kommen jetzt aus dem Galaxie-Canvas (galaxyfx.js)
    galaxy: () => ''
  };

  function apply(theme) {
    const box = document.getElementById('theme-fx');
    if (!box) return;
    const fx = FX[theme];
    box.className = 'fx-' + theme;
    if (!fx) { box.innerHTML = ''; return; }
    let html = '';
    const nFx = Math.round(fx.n * (typeof BG !== 'undefined' ? BG.q() : 1));
    for (let i = 0; i < nFx; i++) {
      let it = fx.items[i % fx.items.length], move = fx.move, col = fx.rainbow ? `hsl(${(i * 47) % 360},85%,60%)` : fx.color;
      // Feuer & Eis: links fallen Eiskristalle, rechts steigen Funken
      if (move === 'fireice') { const ice = i % 2 === 0; it = ice ? (i % 4 ? '❄' : '❅') : (i % 3 ? '•' : '✦'); move = ice ? 'fall' : 'rise'; col = ice ? '#5ab4ff' : '#ff6a1f'; }
      let x = Math.round((i / fx.n) * 100 + Math.random() * (100 / fx.n));
      if (fx.move === 'fireice') x = i % 2 === 0 ? Math.round(Math.random() * 48) : Math.round(52 + Math.random() * 48);
      const y = Math.round(Math.random() * 100);
      const dur = (move === 'twinkle' ? 3 + Math.random() * 4 : fx.code ? 6 + Math.random() * 8 : 16 + Math.random() * 18).toFixed(1);
      const delay = (-Math.random() * dur).toFixed(1);
      const size = (move === 'twinkle' ? 10 + Math.random() * 12 : 14 + Math.random() * 16).toFixed(0);
      if (fx.code) it = Array.from({ length: 6 + (i % 8) }, (_, k) => fx.items[(i * 7 + k * 3) % fx.items.length]).join('<br>');
      html += `<span class="fx-p fx-${move}${fx.glow ? ' glow' : ''}${fx.code ? ' fx-code' : ''}" style="left:${x}%;top:${y}%;font-size:${fx.code ? 13 : size}px;` +
        `animation-duration:${dur}s;animation-delay:${delay}s;${col ? 'color:' + col + ';' : ''}">${it}</span>`;
    }
    if (DECO[theme] && !reduced()) html = DECO[theme]() + html;
    box.innerHTML = html;
  }

  // ---------- Effekte bei Klick, Eingabe und richtigen Treffern ----------
  const theme = () => document.documentElement.dataset.theme;
  const reduced = () => Settings.motionOff();
  function spawn(cls, x, y, html, style, life = 1000) {
    const el = document.createElement('div');
    el.className = 'click-fx ' + cls;
    el.style.left = x + 'px'; el.style.top = y + 'px';
    if (style) Object.entries(style).forEach(([k, v]) => el.style.setProperty(k, v));
    if (html) el.innerHTML = html;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), life);
  }
  // 8-Bit: kleine Pixel-Herzen (als SVG mit groben Pixeln)
  const HEART = '<svg viewBox="0 0 7 6" width="14" height="12" shape-rendering="crispEdges"><path fill="COL" d="M1 0h2v1h1V0h2v1h1v2H6v1H5v1H4v1H3V5H2V4H1V3H0V1h1z"/></svg>';
  document.addEventListener('pointerdown', e => {
    if (reduced()) return;
    const t = theme();
    if (t === 'gameboy') {
      for (let i = 0; i < 4; i++) spawn('pix-heart', e.clientX - 7, e.clientY - 7, HEART.replace('COL', i % 2 ? '#0f380f' : '#306230'), { '--dx': (i - 1.5) * 16 + 'px', 'animation-delay': i * 40 + 'ms' }, 900);
    } else if (t === 'paper' && e.target.closest('button, .btn, a, label')) {
      // leises Papier-Knistern
      if (typeof Sound !== 'undefined' && Sound.noise) [0, 30, 55, 90].forEach((d, i) => setTimeout(() => Sound.noise({ dur: 0.025 + i * 0.01, vol: 0.05, bus: 'sfx', highpass: 2500 + i * 900 }), d));
    }
  }, true);
  // Schultafel: Kreidestaub beim Anklicken eines Eingabefelds
  document.addEventListener('focusin', e => {
    if (theme() !== 'chalk' || reduced() || !e.target.matches('input, textarea, select')) return;
    const r = e.target.getBoundingClientRect();
    for (let i = 0; i < 14; i++) {
      const x = r.left + Math.random() * r.width, y = r.bottom - 4;
      spawn('chalk-dust', x, y, '', { '--dx': (Math.random() * 30 - 15) + 'px', '--dy': -(10 + Math.random() * 30) + 'px', 'animation-delay': Math.random() * 150 + 'ms' }, 1200);
    }
  });
  // Comic: Sprechblase bei richtigen Treffern (höchstens alle 1,5 s, am Rand, damit nichts verdeckt wird)
  let lastPop = 0;
  const WORDS = ['BOOM!', 'TREFFER!', 'POW!', 'WOW!', 'SUPER!', 'ZACK!'];
  function correct() {
    if (theme() !== 'comic' || reduced()) return;
    const now = performance.now();
    if (now - lastPop < 1500) return;
    lastPop = now;
    const left = Math.random() < 0.5;
    spawn('comic-pop', left ? 12 + Math.random() * 40 : innerWidth - 190 - Math.random() * 40, 90 + Math.random() * (innerHeight * 0.4), WORDS[Math.floor(Math.random() * WORDS.length)], null, 950);
  }
  // Treffer-Geräusche der Spiele lösen die Comic-Blase aus
  if (typeof Sound !== 'undefined') ['hit', 'pop', 'level'].forEach(k => { const f = Sound[k]; if (typeof f === 'function') Sound[k] = function () { correct(); return f.apply(this, arguments); }; });
  // Terminal: Überschriften tippen sich beim Öffnen einer Seite Buchstabe für Buchstabe ein
  function typewrite(root) {
    if (theme() !== 'terminal' || reduced() || !root) return;
    root.querySelectorAll('h2, .lead').forEach((el, n) => {
      if (el.children.length || el._tw) return;
      const full = el.textContent; if (!full.trim() || full.length > 400) return;
      let i = 0; el.textContent = ''; el.classList.add('tw-caret');
      const speed = el.tagName === 'H2' ? 35 : 6;
      el._tw = setInterval(() => { i += el.tagName === 'H2' ? 1 : 3; el.textContent = full.slice(0, i); if (i >= full.length) { clearInterval(el._tw); el._tw = null; el.classList.remove('tw-caret'); } }, speed);
    });
  }
  if (typeof App !== 'undefined' && App.show) {
    const orig = App.show;
    App.show = function (name) { const r = orig.apply(this, arguments); typewrite(document.getElementById('screen-' + name)); return r; };
  }

  // ---------- v12: Effekt bei Lebensverlust (passend zum Design) ----------
  // Kurz (unter 1,5 s) und halb durchsichtig – das Spiel bleibt lesbar.
  function livesPos() {
    const el = [...document.querySelectorAll('.screen.active .lives, .lives')].find(e => e.offsetParent);
    if (!el) return { x: innerWidth - 120, y: 70 };
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width * 0.8, y: r.top + r.height / 2 };
  }
  function fx(cls, x, y, style = {}, life = 1400, html = '') {
    const el = document.createElement('div');
    el.className = 'lose-fx ' + cls;
    if (x !== null) { el.style.left = x + 'px'; el.style.top = y + 'px'; }
    Object.entries(style).forEach(([k, v]) => el.style.setProperty(k, v));
    el.innerHTML = html;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), life);
    return el;
  }
  function bodyClass(cls, ms) { document.body.classList.remove(cls); void document.body.offsetWidth; document.body.classList.add(cls); setTimeout(() => document.body.classList.remove(cls), ms); }
  const S = () => (typeof Sound !== 'undefined' ? Sound : null);
  const LOSE = {
    storm() {
      fx('lose-full fx-flash', null, null, {}, 600);
      const x = rnd(15, 75) / 100 * innerWidth;
      fx('fx-bolt', x, 0, {}, 600, '<svg viewBox="0 0 60 200" width="120" height="100%" preserveAspectRatio="none"><path d="M34 0 L12 92 L30 92 L8 200 L52 74 L32 74 L50 0 Z" fill="#fff"/></svg>');
      bodyClass('fx-shake', 420);
      if (S() && S().thunder) S().thunder();
    },
    vulkan() {
      const p = livesPos();
      fx('fx-splash', p.x - 13, innerHeight - 10, { '--dx': '0px', '--dy': (p.y - innerHeight + 10) + 'px' }, 520);
      for (let i = 0; i < 6; i++) fx('fx-splash', p.x - 8, innerHeight - 10, { width: '14px', height: '14px', '--dx': rnd(-80, 80) + 'px', '--dy': -rnd(120, 300) + 'px', 'animation-duration': rnd(.4, .7) + 's' }, 700);
      setTimeout(() => fx('fx-burn', p.x, p.y, {}, 1500), 430);
      if (S()) setTimeout(() => S().noise({ dur: 0.5, vol: 0.18, bus: 'sfx', highpass: 2500 }), 430);
    },
    deepsea() {
      const p = livesPos();
      fx('fx-ink', p.x * 0.6 + innerWidth * 0.2, p.y * 0.4 + innerHeight * 0.3, {}, 1400);
      fx('fx-ink', rnd(.3, .7) * innerWidth, rnd(.35, .65) * innerHeight, { 'animation-delay': '.12s', opacity: 0 }, 1500);
      if (S()) S().tone({ freq: 140, dur: 0.35, type: 'sine', vol: 0.3, slideTo: 60 });
    },
    icepalace() {
      const size = Math.min(innerWidth, innerHeight) * 0.46;
      [[0, 0, '0% 0%'], [innerWidth - size, 0, '100% 0%'], [0, innerHeight - size, '0% 100%'], [innerWidth - size, innerHeight - size, '100% 100%']].forEach(([x, y, c], i) => {
        const [cx, cy] = c.split(' ');
        fx('fx-frost', x, y, { '--cx': cx, '--cy': cy, 'animation-delay': i * 40 + 'ms' }, 1400, '❄');
      });
      const snd = S();
      if (snd) [0, 40, 95, 130].forEach((d, i) => setTimeout(() => snd.noise({ dur: 0.02 + i * 0.008, vol: 0.25, bus: 'sfx', highpass: 3000 + i * 1200 }), d));
    },
    gameboy() {
      for (let i = 0; i < 6; i++) fx('fx-glitch', null, null, { top: rnd(5, 92) + '%', left: 0, right: 0, height: rnd(8, 26) + 'px', background: ['#0f380f', '#8bac0f', '#ff2bd6', '#00f0ff', '#e53935', '#ffe14d'][i], 'animation-delay': i * 30 + 'ms' }, 600);
      const p = livesPos();
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; fx('fx-pix', p.x, p.y, { '--dx': Math.cos(a) * rnd(40, 90) + 'px', '--dy': Math.sin(a) * rnd(40, 90) + 'px' }, 850); }
      bodyClass('fx-shake', 400);
    },
    cyber() {
      fx('lose-full fx-crash', null, null, {}, 650);
      bodyClass('fx-corrupt', 600);
      const snd = S();
      if (snd) [0, 60, 120, 200].forEach((d, i) => setTimeout(() => snd.tone({ freq: [1800, 300, 1200, 90][i], dur: 0.06, type: 'square', vol: 0.06, slideTo: [400, 2400, 200, 60][i] }), d));
    },
    comic() {
      fx('fx-kaboom', innerWidth / 2, innerHeight * 0.38, {}, 950, Math.random() < 0.5 ? 'KABOOM!' : 'OUCH!');
      bodyClass('fx-wobble', 600);
    },
    lab() {
      const p = livesPos();
      for (let i = 0; i < 4; i++) fx('fx-smoke', p.x - 35 + rnd(-20, 20), p.y - 20, { '--dx': rnd(-30, 30) + 'px', 'animation-delay': i * 90 + 'ms' }, 1500);
      for (let i = 0; i < 9; i++) fx('fx-bub', rnd(.1, .9) * innerWidth, rnd(.2, .85) * innerHeight, { 'animation-delay': rnd(0, 400) + 'ms' }, 1400);
      if (S()) { S().noise({ dur: 0.5, vol: 0.12, bus: 'sfx', highpass: 5000 }); [150, 300, 420].forEach(d => setTimeout(() => S().tone({ freq: rnd(500, 900), dur: 0.08, type: 'sine', vol: 0.15, slideTo: 1600 }), d)); }
    },
    galaxy() {
      const sx = -40, sy = rnd(.05, .3) * innerHeight, ex = rnd(.45, .75) * innerWidth, ey = rnd(.4, .7) * innerHeight;
      const rot = Math.atan2(ey - sy, ex - sx) * 180 / Math.PI;
      fx('fx-meteor', sx, sy, { '--dx': (ex - sx) + 'px', '--dy': (ey - sy) + 'px', '--rot': rot + 'deg' }, 620);
      setTimeout(() => { fx('fx-burn', ex, ey, {}, 1200); bodyClass('fx-shake', 300); }, 580);
      if (S()) { S().noise({ dur: 0.6, vol: 0.12, bus: 'sfx', highpass: 1200 }); setTimeout(() => S().noise({ dur: 0.5, vol: 0.5, bus: 'sfx', lowpass: 200 }), 580); }
    },
    ghost() {
      fx('fx-ghostfly', null, null, {}, 1350, '👻');
      bodyClass('fx-pale', 1200);
      if (S()) { S().tone({ freq: 900, dur: 0.5, type: 'sine', vol: 0.12, slideTo: 1700 }); setTimeout(() => S().tone({ freq: 1700, dur: 0.6, type: 'sine', vol: 0.1, slideTo: 600 }), 450); }
    },
    steampunk() {
      const p = livesPos();
      fx('fx-biggear', p.x, p.y, {}, 1150, '⚙');
      for (let i = 0; i < 16; i++) {
        const side = i % 4, x = side === 0 ? 4 : side === 1 ? innerWidth - 8 : rnd(0, innerWidth), y = side === 2 ? 4 : side === 3 ? innerHeight - 8 : rnd(0, innerHeight);
        fx('fx-spark', x, y, { '--dx': rnd(-60, 60) + 'px', '--dy': rnd(-60, 60) + 'px', 'animation-delay': rnd(0, 250) + 'ms' }, 1000);
      }
      if (S()) { S().tone({ freq: 1900, dur: 0.35, type: 'sawtooth', vol: 0.04, slideTo: 1300 }); S().tone({ freq: 2400, dur: 0.3, type: 'sine', vol: 0.08, slideTo: 1500 }); setTimeout(() => S().noise({ dur: 0.08, vol: 0.3, bus: 'sfx', highpass: 1800 }), 380); }
    },
    candy() {
      const cx = innerWidth / 2, cy = innerHeight * 0.45;
      const cols = ['#ff8fb8', '#7fd3ff', '#9ff5c8', '#ffd36b', '#c9a0ff', '#ff6b8a'];
      for (let i = 0; i < 22; i++) { const a = rnd(0, Math.PI * 2), d = rnd(120, Math.min(innerWidth, innerHeight) * 0.55), sz = rnd(18, 46); fx('fx-goo', cx - sz / 2, cy - sz / 2, { width: sz + 'px', height: sz + 'px', background: cols[i % cols.length], '--dx': Math.cos(a) * d + 'px', '--dy': Math.sin(a) * d + 'px', opacity: .9 }, 1150); }
      if (S()) { S().tone({ freq: 180, dur: 0.25, type: 'sine', vol: 0.5, slideTo: 60 }); setTimeout(() => S().noise({ dur: 0.25, vol: 0.2, bus: 'sfx', lowpass: 900 }), 60); }
    }
  };
  LOSE.arcade = LOSE.gameboy;
  // weitere Effekte für Spiel-Hintergründe: Teilchen fliegen von den Herzen weg
  const burst = (items, n = 14, spread = 140, life = 1300) => {
    const p = livesPos();
    for (let i = 0; i < n; i++) {
      const a = rnd(0, Math.PI * 2), d = rnd(spread * 0.4, spread);
      fx('fx-part', p.x, p.y, { '--dx': Math.cos(a) * d + 'px', '--dy': (Math.sin(a) * d + rnd(40, 120)) + 'px', '--rot': rnd(-360, 360) + 'deg', 'font-size': rnd(16, 30) + 'px', 'animation-duration': rnd(0.9, 1.3) + 's' }, life, pick(items));
    }
  };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  Object.assign(LOSE, {
    leaves() { burst(['🍂', '🍁', '🍃'], 14, 160); if (S()) [0, 40, 90].forEach(d => setTimeout(() => S().noise({ dur: 0.05, vol: 0.08, band: 3000, q: 1.5 }), d)); },
    sand() { burst(['·', '•', '∙'], 30, 120); bodyClass('fx-shake', 300); if (S()) S().noise({ dur: 0.4, vol: 0.12, band: 1800, q: 0.7 }); },
    petals() { burst(['🌸', '💮', '🌸'], 14, 160); },
    coins() { burst(['🪙', '✦', '🪙'], 14, 150); if (S()) [0, 70, 140].forEach((d, i) => setTimeout(() => S().tone({ freq: 1400 - i * 200, dur: 0.12, type: 'triangle', vol: 0.1 }), d)); },
    chalk() {
      const p = livesPos();
      fx('fx-chalkx', p.x - 40, p.y - 40, {}, 1400, '<svg viewBox="0 0 80 80" width="80" height="80"><path d="M12 14 L68 66 M66 12 L14 68" stroke="rgba(255,255,255,.9)" stroke-width="7" stroke-linecap="round" fill="none" stroke-dasharray="90" stroke-dashoffset="90"/></svg>');
      if (S()) for (let i = 0; i < 5; i++) setTimeout(() => S().tone({ freq: rnd(2600, 3300), dur: 0.04, type: 'sawtooth', vol: 0.02, lp: 5000, q: 6 }), i * 30);
    }
  });
  // Welcher Effekt gehört zu welchem Spiel-Hintergrund? (Gewitter hat seinen eigenen Blitz im Spiel)
  const SKIN_FX = {
    wasser: 'deepsea', winter: 'icepalace', schnee: 'icepalace', polar: 'icepalace',
    weltall: 'galaxy', galaxie: 'galaxy', sterne: 'galaxy', mars: 'galaxy', mond: 'galaxy',
    vulkan: 'vulkan', candy: 'candy', gold: 'coins', wald: 'leaves', herbst: 'leaves',
    wueste: 'sand', sakura: 'petals', nebel: 'galaxy', eiswelt: 'icepalace', lavawelt: 'vulkan', sonnenwind: 'coins', regenbogen: 'candy', tafel: 'chalk', gameboy: 'gameboy', arcade: 'gameboy', synth: 'cyber', nacht: 'cyber'
  };
  function currentSkin() {
    const game = document.body.dataset.screen;
    if (!['balloon', 'reaction', 'rhythm', 'race', 'orbit', 'flight', 'story'].includes(game) || typeof Cosmetics === 'undefined') return null;
    return Cosmetics.get(game, (Store.get('setup_' + game, {}) || {}).skin);
  }
  let lastLose = 0;
  function lifeLost() {
    // v13: nur im Spiel und passend zum Spiel-Hintergrund (nicht zum Farbschema der App)
    const f = LOSE[SKIN_FX[currentSkin()]];
    if (!f || reduced()) return;
    const now = performance.now();
    if (now - lastLose < 500) return;   // nicht doppelt (z. B. Leben weg + Spielende gleichzeitig)
    lastLose = now;
    try { f(); } catch (e) {}
  }
  if (typeof Sound !== 'undefined') ['lose', 'gameover'].forEach(k => { const f = Sound[k]; if (typeof f === 'function') Sound[k] = function () { lifeLost(); return f.apply(this, arguments); }; });

  return { apply, correct, typewrite, lifeLost, LOSE, SKIN_FX };
})();
