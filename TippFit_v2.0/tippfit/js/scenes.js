// =====================================================================
// v13/v15: HINTERGRUND-SZENEN für die Designs (bewegt nur im Menü, Profil usw.)
// Ruhige, große Bilder (Landschaft, Palast, Meer …) und ab und zu ein
// kleines Ereignis (Blitz, Asteroid, Lavablase). In den Spielen bleibt das Bild
// stehen (eingefroren), damit das Auge nicht abgelenkt wird.
// Einstellungen → Darstellung → „Animationen im Menü“ schaltet die Bewegung ab.
// =====================================================================

(() => {
  if (typeof ThemeFX === 'undefined') return;
  const GAME = ['balloon', 'reaction', 'rhythm', 'speed', 'lesson', 'race', 'words', 'orbit'];
  const inGame = () => GAME.includes(document.body.dataset.screen) && !(typeof BG !== 'undefined' && BG.runInGame());
  const reduced = () => Settings.motionOff();
  const rnd = (a, b) => a + Math.random() * (b - a);
  let timers = [], raf = 0, cleanup = [];
  const every = (min, max, fn) => {
    const go = () => { const id = setTimeout(() => { if (!document.hidden && !inGame() && !reduced()) { try { fn(); } catch (e) {} } go(); }, rnd(min, max) * 1000); timers.push(id); };
    go();
  };
  const box = () => document.getElementById('theme-fx');
  function add(html) { const b = box(); if (b) b.insertAdjacentHTML('afterbegin', html); }
  function spawn(cls, style, html, life) {
    const b = box(); if (!b) return null;
    const el = document.createElement('div');
    el.className = 'sc ' + cls;
    Object.entries(style || {}).forEach(([k, v]) => el.style.setProperty(k, v));
    if (html) el.innerHTML = html;
    b.appendChild(el);
    setTimeout(() => el.remove(), life);
    return el;
  }
  const SVG = (vb, body, cls = 'sc-bottom', par = 'xMidYMax slice') => `<svg class="sc ${cls}" viewBox="${vb}" preserveAspectRatio="${par}" aria-hidden="true">${body}</svg>`;

  // ---------- Gewitter ----------
  const cloud = (x, y, s, fill) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${fill}"><ellipse cx="0" cy="20" rx="120" ry="34"/><ellipse cx="-60" cy="8" rx="60" ry="40"/><ellipse cx="20" cy="-6" rx="70" ry="52"/><ellipse cx="85" cy="10" rx="55" ry="36"/></g>`;
  function storm() {
    add(`<div class="sc sc-cloudband">${SVG('0 0 1600 260', cloud(150, 70, 1.3, '#2a3354') + cloud(520, 50, 1.6, '#323c63') + cloud(900, 80, 1.2, '#2a3354') + cloud(1250, 55, 1.5, '#353f69') + cloud(1550, 75, 1.2, '#2a3354'), 'sc-top', 'xMidYMin slice')}</div>` +
      `<div class="sc sc-cloudband slow">${SVG('0 0 1600 220', cloud(300, 60, 1.1, '#1e2644') + cloud(760, 40, 1.4, '#222b4d') + cloud(1150, 70, 1.0, '#1e2644') + cloud(1480, 40, 1.3, '#222b4d'), 'sc-top', 'xMidYMin slice')}</div>`);
    every(7, 15, () => {
      const x = rnd(8, 88);
      spawn('sc-glow', { left: x + '%' }, '', 900);
      if (Math.random() < 0.75) spawn('sc-bolt', { left: x + '%' }, `<svg viewBox="0 0 60 220" width="60" height="220"><path d="M34 0 L18 86 L32 86 L10 220 L46 70 L30 70 L44 0 Z" fill="#fff6c8"/></svg>`, 700);
      if (Math.random() < 0.5) setTimeout(() => spawn('sc-glow', { left: x + 4 + '%' }, '', 500), 180);
    });
  }

  // ---------- Eispalast ----------
  function icepalace() {
    const tower = (x, w, h, roof, win = 3) => {
      let g = `<rect x="${x}" y="${600 - h}" width="${w}" height="${h}" fill="url(#iceW)" stroke="#b9e2ff" stroke-width="2"/>` +
        `<polygon points="${x - 6},${600 - h} ${x + w / 2},${600 - h - roof} ${x + w + 6},${600 - h}" fill="url(#iceR)" stroke="#d8f1ff" stroke-width="2"/>` +
        `<line x1="${x + w / 2}" y1="${600 - h - roof}" x2="${x + w / 2}" y2="${600 - h - roof - 22}" stroke="#d8f1ff" stroke-width="3"/><circle cx="${x + w / 2}" cy="${600 - h - roof - 24}" r="4" fill="#fff"/>`;
      for (let k = 0; k < win; k++) g += `<path d="M${x + w / 2 - 7} ${600 - h + 30 + k * 46} v16 h14 v-16 a7 7 0 0 0 -14 0z" fill="#7fd0ff" opacity=".8" class="sc-win"/>`;
      return g;
    };
    let walls = `<rect x="260" y="470" width="680" height="130" fill="url(#iceW)" stroke="#b9e2ff" stroke-width="2"/>`;
    for (let x = 260; x < 940; x += 34) walls += `<rect x="${x}" y="456" width="20" height="16" fill="url(#iceW)" stroke="#b9e2ff" stroke-width="1.5"/>`;
    walls += `<path d="M560 600 v-80 a40 40 0 0 1 80 0 v80z" fill="#5bb6f0" opacity=".85"/><path d="M570 600 v-76 a30 30 0 0 1 60 0 v76z" fill="#9fdcff" opacity=".6"/>`;
    const body = `<defs><linearGradient id="iceW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4fbff"/><stop offset="1" stop-color="#bfe3fb"/></linearGradient>` +
      `<linearGradient id="iceR" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#8fcdf5"/></linearGradient></defs>` +
      `<path d="M0 600 Q300 560 600 585 T1200 570 V620 H0z" fill="#ffffff"/>` + walls +
      tower(200, 70, 230, 90) + tower(930, 70, 230, 90) + tower(330, 60, 300, 110, 4) + tower(810, 60, 300, 110, 4) + tower(545, 110, 390, 150, 5) +
      tower(460, 50, 250, 80) + tower(690, 50, 250, 80) + `<path d="M0 610 Q400 585 800 600 T1600 590 V640 H0z" fill="#eef8ff"/>`;
    add(`<div class="sc sc-palace">${SVG('0 0 1200 620', body, 'sc-bottom', 'xMidYMax meet')}</div>`);
    every(2, 5, () => spawn('sc-glint', { left: rnd(30, 70) + '%', bottom: rnd(8, 45) + '%' }, '✦', 1600));
  }

  // ---------- Vulkan ----------
  function vulkan() {
    add(SVG('0 0 1600 300', `<defs><linearGradient id="mag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb347"/><stop offset=".35" stop-color="#ff5a1f"/><stop offset="1" stop-color="#8a1600"/></linearGradient></defs>` +
      `<path d="M0 120 Q200 60 380 110 T760 100 T1160 115 T1600 95 V300 H0z" fill="#2a0e06"/>` +
      `<path class="sc-magma" d="M0 190 Q160 160 320 185 T640 180 T960 190 T1280 175 T1600 185 V300 H0z" fill="url(#mag)"/>`, 'sc-bottom sc-lava'));
    every(1.2, 3, () => {
      const s = rnd(14, 34);
      spawn('sc-lavabub', { left: rnd(3, 95) + '%', width: s + 'px', height: s + 'px' }, '', 2600);
    });
  }

  // ---------- Herbststurm: Blätter fallen langsam und schaukeln ----------
  function autumn() {
    let h = '';
    for (let i = 0; i < 12; i++) {
      const dur = rnd(16, 28).toFixed(1), sway = rnd(2.6, 4.2).toFixed(1);
      h += `<span class="sc sc-leaf" style="left:${(i / 12 * 100 + rnd(0, 7)).toFixed(1)}%;animation-duration:${dur}s;animation-delay:${(-rnd(0, dur)).toFixed(1)}s">` +
        `<span style="animation-duration:${sway}s;font-size:${rnd(18, 30).toFixed(0)}px">${['🍂', '🍁', '🍂', '🍃'][i % 4]}</span></span>`;
    }
    add(h);
  }

  // ---------- Ozean ----------
  function ocean() {
    const wave = (y, a, c, cls) => `<path class="${cls}" d="M0 ${y} ${Array.from({ length: 9 }, (_, k) => `Q${k * 400 + 100} ${y - a} ${k * 400 + 200} ${y} T${k * 400 + 400} ${y}`).join(' ')} V400 H0z" fill="${c}"/>`;
    add(`<div class="sc sc-sun"></div>` + SVG('0 0 1600 400', `<g class="sc-wave w1">${wave(170, 26, 'rgba(70,170,220,.45)', '')}</g><g class="sc-wave w2">${wave(220, 20, 'rgba(30,130,200,.55)', '')}</g><g class="sc-wave w3">${wave(270, 16, 'rgba(15,95,170,.7)', '')}</g>` +
      `<g class="sc-boat"><path d="M-40 175 h80 l-14 18 h-52z" fill="#7a4a2a"/><path d="M0 172 V100 L40 168z" fill="#fff"/><path d="M-4 172 V112 L-34 168z" fill="#ffe7c2"/></g>`, 'sc-bottom sc-sea'));
    every(6, 12, () => spawn('sc-gull', { top: rnd(10, 30) + '%' }, '<svg viewBox="0 0 40 14" width="36"><path d="M2 10 Q10 0 20 9 Q30 0 38 10" stroke="#2c4a66" stroke-width="2.4" fill="none"/></svg>', 16000));
  }

  // ---------- Natur: grüne Landschaft ----------
  function nature() {
    const tree = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-6" y="0" width="12" height="40" fill="#6b4a2a"/><circle cx="0" cy="-10" r="34" fill="#3f8f3a"/><circle cx="-22" cy="4" r="22" fill="#4aa043"/><circle cx="22" cy="2" r="24" fill="#3a8436"/></g>`;
    let flowers = '';
    for (let i = 0; i < 40; i++) flowers += `<circle cx="${rnd(0, 1600).toFixed(0)}" cy="${rnd(330, 390).toFixed(0)}" r="${rnd(2.5, 4.5).toFixed(1)}" fill="${['#fff', '#ffd84a', '#ff8fb8', '#c9a0ff'][i % 4]}"/>`;
    add(`<div class="sc sc-sunsoft"></div>` + SVG('0 0 1600 400', `<path d="M0 220 Q250 140 520 200 T1050 180 T1600 190 V400 H0z" fill="#9fd08a"/>` +
      `<path d="M0 270 Q300 210 640 260 T1250 240 T1600 250 V400 H0z" fill="#78bd5f"/>` + tree(260, 200, 1) + tree(1180, 190, 1.2) + tree(1320, 210, 0.8) + tree(90, 240, 0.7) +
      `<path d="M0 320 Q400 280 800 315 T1600 305 V400 H0z" fill="#5aa845"/>` + flowers, 'sc-bottom sc-land'));
    every(10, 18, () => spawn('sc-butterfly', { top: rnd(40, 70) + '%' }, '🦋', 14000));
  }

  // ---------- Galaxie: ab und zu ein Asteroid ----------
  function galaxy() {
    every(8, 16, () => {
      const fromLeft = Math.random() < 0.5, y0 = rnd(5, 60), y1 = y0 + rnd(10, 35);
      const el = spawn('sc-asteroid', { top: y0 + '%', left: fromLeft ? '-60px' : 'calc(100% + 60px)', '--dx': (fromLeft ? 1 : -1) * (innerWidth + 140) + 'px', '--dy': (y1 - y0) / 100 * innerHeight + 'px', '--s': rnd(0.6, 1.3).toFixed(2), 'animation-duration': rnd(5, 9).toFixed(1) + 's' },
        '<svg viewBox="0 0 40 36" width="40"><path d="M8 4 L24 0 L36 8 L40 22 L30 34 L12 36 L2 26 L0 12z" fill="#8a7f78"/><circle cx="14" cy="14" r="4" fill="#6d635d"/><circle cx="27" cy="22" r="5" fill="#6d635d"/><circle cx="25" cy="9" r="2.5" fill="#a39890"/></svg>', 9500);
      if (el && !fromLeft) el.classList.add('rev');
    });
  }

  // ---------- Polarlicht: mal kräftiger, mal schwächer ----------
  function aurora() {
    add(`<div class="sc sc-aurora a1"></div><div class="sc sc-aurora a2"></div><div class="sc sc-aurora a3"></div>` +
      SVG('0 0 1600 200', '<path d="M0 120 L120 60 L220 110 L340 40 L470 115 L600 70 L720 120 L860 50 L1000 115 L1120 75 L1260 125 L1400 60 L1520 110 L1600 90 V200 H0z" fill="#0a1a2c"/>', 'sc-bottom'));
  }

  // ---------- Tiefsee ----------
  function deepsea() {
    let weeds = '';
    for (let i = 0; i < 16; i++) { const x = rnd(0, 1600), h = rnd(60, 150); weeds += `<path class="sc-weed" style="animation-delay:${(-rnd(0, 4)).toFixed(1)}s;transform-origin:${x.toFixed(0)}px 300px" d="M${x} 300 q-14 ${-h / 3} 0 ${-h / 1.6} q12 ${-h / 4} 0 ${-h / 2.6}" stroke="${['#1d6b5a', '#2a7f4f', '#3a5f8f'][i % 3]}" stroke-width="7" fill="none" stroke-linecap="round"/>`; }
    add(`<div class="sc sc-rays"></div>` + SVG('0 0 1600 300', weeds + '<path d="M0 260 Q200 230 420 255 T900 245 T1600 250 V300 H0z" fill="#03101f"/>' +
      '<circle cx="1180" cy="246" r="6" fill="#ffe27a" class="sc-lure"/>', 'sc-bottom'));
    const fish = '<svg viewBox="0 0 30 14" width="26"><path d="M2 7 Q10 0 20 7 Q10 14 2 7z M20 7 L28 1 L28 13z" fill="rgba(120,200,255,.55)"/></svg>';
    every(9, 16, () => {
      const top = rnd(25, 65), dir = Math.random() < 0.5;
      for (let i = 0; i < 7; i++) {
        const el = spawn('sc-fish', { top: `calc(${top}% + ${rnd(-30, 30).toFixed(0)}px)`, 'animation-delay': (i * 0.25 + rnd(0, 0.3)).toFixed(2) + 's', '--dx': (dir ? 1 : -1) * (innerWidth + 120) + 'px', left: dir ? '-40px' : 'calc(100% + 40px)' }, fish, 20000);
        if (el && !dir) el.classList.add('rev');
      }
    });
  }

  // ---------- Steampunk: Zahnräder greifen ineinander ----------
  // Gleich große Zähne (Modul m). Ein angetriebenes Rad dreht sich gegenläufig mit
  // Übersetzung z1/z2 – genau wie in echt. Die Räder ruckeln ab und zu ein Stück weiter.
  function gearPath(z, m) {
    const r = m * z / 2, ra = r + m, rf = r - 1.25 * m, pts = [];
    for (let k = 0; k < z; k++) {
      const a = k / z * Math.PI * 2, st = Math.PI * 2 / z;
      [[rf, -0.5], [rf, -0.25], [ra, -0.15], [ra, 0.15], [rf, 0.25], [rf, 0.5]].forEach(([rr, f]) => pts.push([rr * Math.cos(a + f * st), rr * Math.sin(a + f * st)]));
    }
    return 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join(' L') + 'Z';
  }
  function steampunk() {
    const m = 9;
    // Kette: [Zähne, Richtung zum Vorgänger in Grad]
    const spec = [[24, null], [12, 30], [18, -40], [10, 20], [20, 80], [14, 150]];
    const gears = [];
    spec.forEach(([z, dir], i) => {
      const g = { z, r: m * z / 2 };
      if (i === 0) { g.x = 160; g.y = 520; g.dep = null; }
      else {
        const p = gears[i - 1], a = dir * Math.PI / 180;
        g.x = p.x + (p.r + g.r) * Math.cos(a); g.y = p.y - (p.r + g.r) * Math.sin(a);
        g.a = Math.atan2(g.y - p.y, g.x - p.x); g.dep = p;
      }
      gears.push(g);
    });
    // zweite Gruppe rechts oben (gespiegelt)
    const right = gears.map(g => ({ z: g.z, r: g.r, x: 1600 - g.x, y: 620 - g.y + 20, dep: null }));
    right.forEach((g, i) => { if (i) { const p = right[i - 1]; g.dep = p; g.a = Math.atan2(g.y - p.y, g.x - p.x); } });
    const all = gears.concat(right);
    const col = ['#b8843a', '#8f6328', '#d59a3a', '#a06f2e'];
    const svg = SVG('0 0 1600 640', all.map((g, i) => `<g transform="translate(${g.x.toFixed(1)} ${g.y.toFixed(1)})"><g class="sc-gear" data-i="${i}"><path d="${gearPath(g.z, m)}" fill="${col[i % 4]}" stroke="#4a3014" stroke-width="2"/>` +
      `<circle r="${(g.r * 0.45).toFixed(1)}" fill="#3a2614"/><circle r="${(g.r * 0.18).toFixed(1)}" fill="${col[(i + 2) % 4]}"/>` +
      [0, 1, 2, 3].map(k => `<rect x="-3" y="${(g.r * 0.2).toFixed(1)}" width="6" height="${(g.r * 0.5).toFixed(1)}" fill="${col[(i + 1) % 4]}" transform="rotate(${k * 90 + 45})"/>`).join('') + '</g></g>').join(''), 'sc-full sc-gears', 'xMidYMid slice');
    add(svg);
    const els = [...box().querySelectorAll('.sc-gear')];
    // Winkel jedes Rads aus dem Winkel des ersten Rads seiner Gruppe
    function angles(t0) {
      const out = [];
      all.forEach((g, i) => {
        if (!g.dep) { out[i] = t0; return; }
        const p = all.indexOf(g.dep), th = out[p];
        out[i] = -(g.dep.z / g.z) * (th - g.a) + g.a + Math.PI - Math.PI / g.z;
      });
      return out;
    }
    let theta = 0;
    const draw = () => angles(theta).forEach((a, i) => els[i] && els[i].setAttribute('transform', `rotate(${(a * 180 / Math.PI).toFixed(2)})`));
    draw();
    // ab und zu: zwei Zähne weiterdrehen (mit sanftem Anlauf und Abbremsen)
    every(3, 7, () => {
      const from = theta, to = theta + 2 * Math.PI / gears[0].z * (Math.random() < 0.3 ? 4 : 2), dur = 1400, t0 = performance.now();
      cancelAnimationFrame(raf);
      const step = now => { const k = Math.min(1, (now - t0) / dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; theta = from + (to - from) * e; draw(); if (k < 1) raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step);
    });
  }

  // ---------- Schultafel: mit Kreide auf den Rand malen ----------
  let chalkOn = false;
  function chalk() { chalkOn = true; }
  (() => {
    let cv = null, cx = null, strokes = [], cur = null, loop = 0;
    const allowed = e => chalkOn && !inGame() && e.button === 0 &&
      !e.target.closest('.panel, .card, .btn, button, a, input, select, textarea, label, .topbar, #modal, .mode-card, .stat, .hero-main, .records-grid > *, .settings-grid > *, [data-setup], .ach-card, .pack');
    function ensure() {
      if (cv) return;
      cv = document.createElement('canvas'); cv.className = 'chalk-canvas';
      document.body.appendChild(cv); cx = cv.getContext('2d'); size();
      addEventListener('resize', size);
    }
    function size() { if (!cv) return; cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio; cx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); }
    function render() {
      const now = performance.now();
      cx.clearRect(0, 0, innerWidth, innerHeight);
      strokes = strokes.filter(s => !s.end || now - s.end < 7000);
      for (const s of strokes) {
        const age = s.end ? now - s.end : 0, a = age < 2500 ? 1 : Math.max(0, 1 - (age - 2500) / 4500);
        for (let k = 0; k < 3; k++) {
          cx.strokeStyle = `rgba(255,255,255,${(0.32 - k * 0.08) * a})`; cx.lineWidth = 4 - k; cx.lineCap = 'round'; cx.lineJoin = 'round';
          cx.beginPath();
          s.pts.forEach(([x, y, j], i) => { const ox = j[k * 2], oy = j[k * 2 + 1]; i ? cx.lineTo(x + ox, y + oy) : cx.moveTo(x + ox, y + oy); });
          cx.stroke();
        }
      }
      if (strokes.length || cur) loop = requestAnimationFrame(render); else loop = 0;
    }
    const kick = () => { if (!loop) loop = requestAnimationFrame(render); };
    const pt = e => [e.clientX, e.clientY, Array.from({ length: 6 }, () => rnd(-1.2, 1.2))];
    document.addEventListener('pointerdown', e => {
      if (!allowed(e) || reduced()) return;
      if (getSelection) getSelection().removeAllRanges();
      e.preventDefault(); ensure(); cur = { pts: [pt(e)], end: 0 }; strokes.push(cur); kick();
    });
    document.addEventListener('pointermove', e => { if (cur) { cur.pts.push(pt(e)); kick(); } });
    const stop = () => { if (cur) { cur.end = performance.now(); cur = null; kick(); } };
    document.addEventListener('pointerup', stop); document.addEventListener('pointercancel', stop);
    ThemeFX._chalkClear = () => { strokes = []; cur = null; if (cx) cx.clearRect(0, 0, innerWidth, innerHeight); };
  })();

  // ---------- Gold, Silber, Bronze: glänzende Medaillen ----------
  function medal(kind) {
    const c = { gold: ['#fff3b0', '#f0c95a', '#b8862b'], silver: ['#ffffff', '#d5dce6', '#8d99ab'], bronze: ['#ffe0c2', '#d89a62', '#8c5428'] }[kind];
    const m = (x, y, s, d) => `<g class="sc-medal" style="animation-delay:${d}s" transform="translate(${x} ${y}) scale(${s})"><path d="M-14 -70 L-4 -20 L4 -20 L14 -70z" fill="#3a6ff7"/><path d="M-30 -70 L-14 -70 L-2 -24 L-12 -22z" fill="#e5484d"/><path d="M30 -70 L14 -70 L2 -24 L12 -22z" fill="#e5484d"/>` +
      `<circle r="30" fill="url(#md)" stroke="${c[2]}" stroke-width="3"/><circle r="21" fill="none" stroke="${c[0]}" stroke-width="2" opacity=".8"/><path d="M0 -12 L4 -4 L13 -3 L6 3 L8 12 L0 7 L-8 12 L-6 3 L-13 -3 L-4 -4z" fill="${c[0]}"/></g>`;
    add(SVG('0 0 1600 300', `<defs><radialGradient id="md" cx=".35" cy=".3"><stop offset="0" stop-color="${c[0]}"/><stop offset=".55" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></radialGradient></defs>` +
      m(90, 250, 1.1, 0) + m(1510, 240, 1.0, 1.5) + m(1420, 270, 0.6, 3), 'sc-bottom sc-medals'));
    every(1.5, 3.5, () => spawn('sc-glint', { left: rnd(2, 98) + '%', top: rnd(5, 95) + '%', color: c[0] }, '✦', 1600));
  }

  // =====================================================================
  // v15: MEHR LEBEN IM MENÜ
  // Vordere Ebene (#theme-fx-front): ab und zu fliegt etwas durchs Bild
  // (Blätter, Blüten, Schnee, Blasen, Funkeln) – klein, halb durchsichtig,
  // nie anklickbar. In den Spielen ist die vordere Ebene aus und alles
  // Hintergründige steht still (eingefroren).
  // =====================================================================
  const fbox = () => document.getElementById('theme-fx-front');
  function fly(cls, style, html, life) {
    const b = fbox(); if (!b || inGame() || reduced()) return null;
    if (b.childElementCount > 70) return null;          // nie zu viel auf einmal
    const el = document.createElement('div');
    el.className = 'ff ' + cls;
    Object.entries(style || {}).forEach(([k, v]) => el.style.setProperty(k, v));
    el.innerHTML = html || '';
    b.appendChild(el);
    setTimeout(() => el.remove(), life);
    return el;
  }
  const pick = a => a[Math.floor(Math.random() * a.length)];
  // etwas fällt schräg von oben nach unten und schaukelt dabei
  function fallOne(items, o = {}) {
    const d = rnd(o.min || 9, o.max || 15);
    fly('ff-fall', { '--x': rnd(0, 100).toFixed(1) + 'vw', '--dx': rnd(o.dxMin ?? -60, o.dxMax ?? 160).toFixed(0) + 'px', '--d': d.toFixed(1) + 's', '--s': rnd(1.6, 3).toFixed(1) + 's', 'font-size': rnd(o.sMin || 16, o.sMax || 26).toFixed(0) + 'px', opacity: o.op || 0.85 },
      `<i>${typeof items === 'function' ? items() : pick(items)}</i>`, d * 1000 + 200);
  }
  // Windstoß: mehrere Teile fliegen quer durchs Bild
  function gust(items, n, o = {}) {
    const y0 = rnd(5, 55);
    for (let i = 0; i < n; i++) {
      const d = rnd(o.min || 4.5, o.max || 7);
      setTimeout(() => fly('ff-gust', { '--y': (y0 + rnd(-12, 25)).toFixed(1) + 'vh', '--dy1': rnd(-80, 60).toFixed(0) + 'px', '--dy2': rnd(40, 220).toFixed(0) + 'px', '--d': d.toFixed(1) + 's', '--s': rnd(0.6, 1.4).toFixed(1) + 's', 'font-size': rnd(o.sMin || 16, o.sMax || 28).toFixed(0) + 'px', opacity: o.op || 0.85 },
        `<i>${typeof items === 'function' ? items() : pick(items)}</i>`, d * 1000 + 200), i * rnd(90, 260));
    }
  }
  // Blasen steigen von unten auf
  function bubbles(n, col = 'rgba(170,225,255,.85)') {
    const x = rnd(3, 97);
    for (let i = 0; i < n; i++) {
      const d = rnd(6, 10), s = rnd(6, 18);
      setTimeout(() => fly('ff-rise', { '--x': `calc(${x}vw + ${rnd(-25, 25).toFixed(0)}px)`, '--d': d.toFixed(1) + 's', width: s + 'px', height: s + 'px', '--c': col }, '<i></i>', d * 1000 + 200), i * rnd(150, 450));
    }
  }
  // kleine Sterne tauchen auf und verblassen
  function sparkle(col, glow) {
    const s = rnd(10, 20);
    fly('ff-spark', { left: rnd(1, 99).toFixed(1) + 'vw', top: rnd(8, 96).toFixed(1) + 'vh', color: col, 'font-size': s + 'px', '--g': glow || col, 'animation-duration': rnd(1.4, 2.4).toFixed(1) + 's' }, pick(['✦', '✧', '★', '✦']), 2600);
  }
  const PETAL = () => `<svg viewBox="0 0 20 20" width="1em" height="1em"><path d="M10 1 C17 6 16 14 10 19 C4 14 3 6 10 1Z" fill="${pick(['#ffc2d6', '#ffb0cb', '#ffd9e6', '#ff9fc0'])}"/><path d="M10 4 L10 15" stroke="rgba(220,90,140,.35)" stroke-width="1"/></svg>`;
  const LEAVES = ['🍂', '🍁', '🍂', '🍃', '🍁'];
  const FLAKES = ['❄', '❅', '❆', '•'];
  // Seiten-Bilder links/rechts (dort, wo neben dem Menü Platz ist)
  const SIDE = (side, vb, body, cls = '') => `<svg class="sc sc-side sc-side-${side} ${cls}" viewBox="${vb}" preserveAspectRatio="${side === 'l' ? 'xMinYMax' : 'xMaxYMax'} meet" aria-hidden="true">${body}</svg>`;

  // ---------- Herbststurm: Herbstwald, Bäume wiegen sich, Blätter und Windstöße ----------
  function autumnTree(x, y, s, cols) {
    return `<g transform="translate(${x} ${y}) scale(${s})"><g class="sc-treesway" style="animation-delay:${(-rnd(0, 4)).toFixed(1)}s">` +
      `<path d="M-5 0 L-3 -70 L3 -70 L5 0z" fill="#5a3418"/><path d="M0 -50 L-16 -66 M0 -40 L14 -58" stroke="#5a3418" stroke-width="3"/>` +
      `<circle cx="0" cy="-92" r="34" fill="${cols[0]}"/><circle cx="-24" cy="-72" r="24" fill="${cols[1]}"/><circle cx="24" cy="-74" r="26" fill="${cols[2]}"/><circle cx="6" cy="-112" r="20" fill="${cols[1]}"/></g></g>`;
  }
  function autumn2() {
    const C = [['#d9631e', '#f0a020', '#b8401a'], ['#e8b020', '#d9631e', '#c4861a'], ['#a8321a', '#d9631e', '#e88a20'], ['#c97a1a', '#e6b83a', '#8f3a14']];
    let far = '', near = '';
    for (let i = 0; i < 16; i++) far += autumnTree(i * 105 + rnd(-20, 20), 300 + rnd(-8, 8), rnd(0.55, 0.75), C[i % 4]);
    for (let i = 0; i < 9; i++) near += autumnTree(i * 200 + rnd(-40, 40), 400, rnd(0.9, 1.25), C[(i + 2) % 4]);
    add(SVG('0 0 1600 400', `<path d="M0 290 Q300 250 600 285 T1200 275 T1600 280 V400 H0z" fill="#d9a46a" opacity=".55"/>` +
      `<g opacity=".55">${far}</g><path d="M0 360 Q400 330 800 355 T1600 350 V400 H0z" fill="#b8763a" opacity=".8"/>${near}` +
      `<path d="M0 385 Q400 370 800 382 T1600 378 V400 H0z" fill="#8f5a2a"/>`, 'sc-bottom sc-forest'));
    autumn();
    every(3, 7, () => fallOne(LEAVES, { sMin: 18, sMax: 30 }));
    every(9, 16, () => gust(LEAVES, Math.round(rnd(5, 9)), { sMin: 18, sMax: 30 }));
  }

  // ---------- Wintersturm: verschneiter Wald, Schneefall, Schnee-Böen ----------
  function pine(x, y, s, col, snow = true) {
    return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-4" y="-14" width="8" height="16" fill="#3a2a1e"/>` +
      `<path d="M0 -120 L-26 -70 L-14 -70 L-38 -30 L-20 -30 L-48 6 L48 6 L20 -30 L38 -30 L14 -70 L26 -70Z" fill="${col}"/>` +
      (snow ? `<path d="M0 -120 L-12 -97 Q0 -92 12 -97Z M-22 -62 Q-8 -58 4 -64 L14 -70 L-14 -70Z M-32 -24 Q-10 -18 10 -26 L20 -30 L-20 -30Z M-44 2 Q-10 8 30 0 L48 6 L-48 6Z" fill="#f4f9ff"/>` : '') + '</g>';
  }
  function winter() {
    let far = '', mid = '', near = '';
    for (let i = 0; i < 26; i++) far += pine(i * 64 + rnd(-10, 10), 300, rnd(0.55, 0.8), '#5a7088', true);
    for (let i = 0; i < 16; i++) mid += pine(i * 105 + rnd(-25, 25), 350, rnd(0.8, 1.1), '#2f4f45', true);
    for (let i = 0; i < 8; i++) near += pine(i * 215 + rnd(-30, 30), 400, rnd(1.2, 1.5), '#1e3a30', true);
    add(`<div class="sc sc-snowhaze"></div>` + SVG('0 0 1600 400', `<path d="M0 260 L180 170 L330 240 L520 140 L720 250 L900 160 L1100 245 L1300 150 L1480 230 L1600 190 V400 H0z" fill="#8aa3bd" opacity=".45"/>` +
      `<path d="M520 140 L470 170 L500 168 L520 152 L545 172 L570 165Z M1300 150 L1255 178 L1290 174 L1300 162 L1330 180 L1350 172Z" fill="#fff" opacity=".7"/>` +
      `<g>${far}</g><path d="M0 330 Q400 300 800 325 T1600 318 V400 H0z" fill="#dfe9f3"/><g>${mid}</g>` +
      `<path d="M0 380 Q400 360 800 375 T1600 370 V400 H0z" fill="#f4f9ff"/><g>${near}</g>`, 'sc-bottom sc-forest'));
    let h = '';
    for (let i = 0; i < 46; i++) {
      const dur = rnd(7, 14).toFixed(1);
      h += `<span class="sc sc-snow" style="left:${rnd(-10, 100).toFixed(1)}%;font-size:${rnd(8, 18).toFixed(0)}px;animation-duration:${dur}s;animation-delay:${(-rnd(0, dur)).toFixed(1)}s;opacity:${rnd(.45, .95).toFixed(2)}">${pick(FLAKES)}</span>`;
    }
    add(h);
    every(2, 5, () => fallOne(FLAKES, { sMin: 12, sMax: 22, min: 7, max: 11, dxMin: 40, dxMax: 260, op: 0.9 }));
    every(6, 11, () => gust(FLAKES, Math.round(rnd(10, 16)), { sMin: 10, sMax: 22, min: 2.8, max: 4.5, op: 0.95 }));
  }

  // ---------- Eispalast: zwei Paläste deutlich am linken und rechten Rand ----------
  function icepalace2() {
    const defs = `<defs><linearGradient id="iceW2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4fbff"/><stop offset="1" stop-color="#b5ddf8"/></linearGradient>` +
      `<linearGradient id="iceR2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#7fc4f0"/></linearGradient></defs>`;
    const tower = (x, w, h, roof, win = 3) => {
      let g = `<rect x="${x}" y="${700 - h}" width="${w}" height="${h}" fill="url(#iceW2)" stroke="#9fd2f5" stroke-width="2"/>` +
        `<polygon points="${x - 6},${700 - h} ${x + w / 2},${700 - h - roof} ${x + w + 6},${700 - h}" fill="url(#iceR2)" stroke="#d8f1ff" stroke-width="2"/>` +
        `<line x1="${x + w / 2}" y1="${700 - h - roof}" x2="${x + w / 2}" y2="${700 - h - roof - 24}" stroke="#d8f1ff" stroke-width="3"/><path class="sc-flag" d="M${x + w / 2} ${700 - h - roof - 24} l18 6 l-18 6z" fill="#5ab4f0"/>`;
      for (let k = 0; k < win; k++) g += `<path d="M${x + w / 2 - 8} ${700 - h + 34 + k * 50} v18 h16 v-18 a8 8 0 0 0 -16 0z" fill="#7fd0ff" class="sc-win" style="animation-delay:${(-k * 1.3).toFixed(1)}s"/>`;
      return g;
    };
    const palace = mirror => {
      let walls = `<rect x="40" y="560" width="360" height="140" fill="url(#iceW2)" stroke="#9fd2f5" stroke-width="2"/>`;
      for (let x = 40; x < 400; x += 30) walls += `<rect x="${x}" y="546" width="18" height="16" fill="url(#iceW2)" stroke="#9fd2f5" stroke-width="1.5"/>`;
      walls += `<path d="M180 700 v-80 a40 40 0 0 1 80 0 v80z" fill="#5bb6f0" opacity=".85"/>`;
      const body = walls + tower(10, 60, 280, 100) + tower(100, 70, 420, 150, 5) + tower(220, 56, 330, 110, 4) + tower(330, 66, 250, 90) +
        `<path d="M-20 700 Q120 670 240 690 T460 680 V720 H-20z" fill="#ffffff"/>` +
        `<path d="M60 600 l10 -40 l10 40z M300 610 l8 -34 l8 34z" fill="#e8f7ff" opacity=".9"/>`;
      return mirror ? `<g transform="translate(440 0) scale(-1 1)">${body}</g>` : body;
    };
    add(SIDE('l', '0 0 440 720', defs + palace(false), 'sc-palace2') + SIDE('r', '0 0 440 720', defs.replace(/iceW2/g, 'iceW3').replace(/iceR2/g, 'iceR3') + palace(true).replace(/iceW2/g, 'iceW3').replace(/iceR2/g, 'iceR3'), 'sc-palace2'));
    every(1.5, 4, () => spawn('sc-glint', { left: (Math.random() < 0.5 ? rnd(1, 18) : rnd(82, 99)) + '%', bottom: rnd(10, 60) + '%' }, '✦', 1600));
    every(3, 7, () => fallOne(FLAKES, { sMin: 10, sMax: 18, min: 10, max: 15, op: 0.75 }));
  }

  // ---------- Labor: Regale, blubbernde Kolben, DNA, Periodensystem am Rand ----------
  function lab2() {
    const flask = (x, y, col, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-8 -60 h16 v22 l26 46 a8 8 0 0 1 -7 12 h-54 a8 8 0 0 1 -7 -12 l26 -46z" fill="rgba(200,255,230,.12)" stroke="#9fe8c4" stroke-width="2.5"/>` +
      `<path class="sc-liquid" d="M-20 -6 Q-10 -10 0 -6 T20 -6 L31 8 a8 8 0 0 1 -7 12 h-48 a8 8 0 0 1 -7 -12z" fill="${col}"/>` +
      [0, 1, 2].map(k => `<circle class="sc-labbub" cx="${-8 + k * 8}" cy="0" r="${2 + k}" fill="rgba(255,255,255,.7)" style="animation-delay:${(-k * 0.7).toFixed(1)}s"/>`).join('') + '</g>';
    const tube = (x, y, col) => `<g transform="translate(${x} ${y})"><rect x="-6" y="-50" width="12" height="50" rx="6" fill="rgba(200,255,230,.12)" stroke="#9fe8c4" stroke-width="2"/><rect class="sc-tube" x="-4" y="-26" width="8" height="24" rx="4" fill="${col}"/></g>`;
    const shelf = (y, items) => `<rect x="10" y="${y}" width="250" height="8" rx="2" fill="#2f5a46"/><rect x="20" y="${y + 8}" width="6" height="18" fill="#244a39"/><rect x="244" y="${y + 8}" width="6" height="18" fill="#244a39"/>` + items;
    const tile = (x, y, sym, num, col) => `<g transform="translate(${x} ${y})"><rect width="54" height="58" rx="6" fill="${col}" opacity=".85" stroke="rgba(255,255,255,.4)"/><text x="6" y="16" font-size="11" fill="#06140e">${num}</text><text x="27" y="44" font-size="24" font-weight="700" text-anchor="middle" fill="#06140e">${sym}</text></g>`;
    let dna = '';
    for (let k = 0; k < 14; k++) dna += `<g transform="translate(0 ${k * 22})"><line class="sc-dnaL" x1="-30" y1="0" x2="30" y2="0" stroke="rgba(160,255,210,.35)" stroke-width="2" style="animation-delay:${(-k * 0.25).toFixed(2)}s"/>` +
      `<circle class="sc-dnaA" r="6" fill="#39e67a" style="animation-delay:${(-k * 0.25).toFixed(2)}s"/><circle class="sc-dnaB" r="6" fill="#27c4ff" style="animation-delay:${(-k * 0.25).toFixed(2)}s"/></g>`;
    const left = shelf(260, flask(60, 252, 'rgba(57,230,122,.75)', 0.9) + tube(120, 258, '#ff5f7a') + tube(140, 258, '#ffd34e') + tube(160, 258, '#27c4ff') + flask(215, 252, 'rgba(39,196,255,.7)', 0.8)) +
      shelf(430, flask(70, 422, 'rgba(255,95,200,.7)', 1) + flask(180, 422, 'rgba(255,211,78,.75)', 0.9)) +
      tile(20, 40, 'H', 1, '#7dff9a') + tile(80, 40, 'C', 6, '#9fe8ff') + tile(140, 40, 'O', 8, '#ffd34e') + tile(200, 40, 'Na', 11, '#ffa3c4') +
      `<g transform="translate(140 520)">${flask(0, 150, 'rgba(57,230,122,.85)', 1.8)}<rect x="-14" y="165" width="28" height="20" fill="#3a4a44"/><path class="sc-burner" d="M-8 165 Q0 140 8 165z" fill="#5ab4ff"/></g>`;
    const right = `<g transform="translate(190 120)">${dna}</g>` + tile(40, 40, 'Fe', 26, '#ffb37a') + tile(100, 40, 'Au', 79, '#ffe27a') +
      `<g transform="translate(70 520)"><rect x="-12" y="40" width="24" height="120" fill="#2f5a46"/><rect x="-60" y="160" width="120" height="16" rx="4" fill="#2f5a46"/><circle cx="0" cy="30" r="22" fill="#244a39" stroke="#9fe8c4" stroke-width="2"/><rect x="-6" y="-40" width="12" height="60" fill="#3a6a54"/><rect x="-14" y="120" width="60" height="10" fill="#9fe8c4" opacity=".6"/></g>` +
      shelf(430, flask(70, 422, 'rgba(125,255,90,.75)', 0.9) + tube(140, 428, '#a77bff') + tube(160, 428, '#39e67a') + tube(180, 428, '#ff5f7a'));
    add(SIDE('l', '0 0 270 720', left, 'sc-lab') + SIDE('r', '0 0 270 720', right, 'sc-lab'));
    every(2, 4, () => bubbles(Math.round(rnd(2, 4)), 'rgba(120,255,180,.8)'));
  }

  // ---------- Kirschblüte: Zweige in den Ecken, Blüten fallen und wehen ----------
  function sakura() {
    const branch = flip => {
      let b = `<path d="M0 30 Q120 60 220 40 T420 70" stroke="#6b3a2e" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M160 48 Q200 90 260 100 M300 52 Q320 20 360 10" stroke="#6b3a2e" stroke-width="6" fill="none" stroke-linecap="round"/>`;
      for (let i = 0; i < 26; i++) { const x = rnd(20, 420), y = rnd(10, 110), r = rnd(7, 13); b += `<g class="sc-bloom" style="animation-delay:${(-rnd(0, 5)).toFixed(1)}s" transform="translate(${x.toFixed(0)} ${y.toFixed(0)})">` + [0, 1, 2, 3, 4].map(k => `<ellipse cx="0" cy="${-r * 0.6}" rx="${r * 0.45}" ry="${r * 0.6}" fill="${pick(['#ffc2d6', '#ffb0cb', '#ffd9e6'])}" transform="rotate(${k * 72})"/>`).join('') + `<circle r="${r * 0.22}" fill="#e85d93"/></g>`; }
      return `<svg class="sc sc-branch ${flip ? 'r' : 'l'}" viewBox="0 0 440 140" aria-hidden="true">${flip ? `<g transform="translate(440 0) scale(-1 1)">${b}</g>` : b}</svg>`;
    };
    add(branch(false) + branch(true));
    every(1.5, 4, () => fallOne(PETAL, { sMin: 12, sMax: 20, min: 9, max: 14 }));
    every(10, 18, () => gust(PETAL, Math.round(rnd(6, 10)), { sMin: 12, sMax: 20 }));
  }

  // ---------- Kleine Szenen für die anderen Designs ----------
  const cloudS = (x, y, s, o = 0.9, c = '#fff') => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}" opacity="${o}"><ellipse cx="0" cy="10" rx="60" ry="18"/><ellipse cx="-24" cy="2" rx="28" ry="20"/><ellipse cx="14" cy="-6" rx="32" ry="26"/></g>`;
  function lightSky() {
    add(`<div class="sc sc-clouds">${SVG('0 0 1600 300', cloudS(120, 80, 1.2) + cloudS(520, 50, 0.9) + cloudS(900, 110, 1.4) + cloudS(1350, 60, 1), 'sc-top', 'xMidYMin slice')}</div>`);
    every(14, 26, () => spawn('sc-birds', { top: rnd(8, 30) + '%' }, '<svg viewBox="0 0 90 30" width="70"><path d="M2 12 Q10 4 18 11 Q26 4 34 12 M40 20 Q47 13 54 19 Q61 13 68 20 M60 6 Q66 0 72 5 Q78 0 84 6" stroke="#4a5a70" stroke-width="2.2" fill="none"/></svg>', 18000));
  }
  function darkSky() {
    add(`<div class="sc sc-moon"></div>`);
    every(7, 14, () => spawn('sc-shoot', { left: rnd(5, 70) + '%', top: rnd(5, 35) + '%' }, '', 1400));
  }
  function wald() {
    let trees = '';
    for (let i = 0; i < 18; i++) trees += pine(i * 92 + rnd(-15, 15), 400, rnd(0.9, 1.4), pick(['#2f6b3a', '#245a30', '#3a7a44']), false);
    add(SVG('0 0 1600 400', `<path d="M0 320 Q400 290 800 315 T1600 305 V400 H0z" fill="#4a7a3a" opacity=".6"/>${trees}<path d="M0 390 Q400 375 800 386 T1600 380 V400 H0z" fill="#3a5a2a"/>`, 'sc-bottom sc-forest'));
    every(12, 22, () => spawn('sc-birds', { top: rnd(8, 30) + '%' }, '<svg viewBox="0 0 90 30" width="70"><path d="M2 12 Q10 4 18 11 Q26 4 34 12 M40 20 Q47 13 54 19 Q61 13 68 20" stroke="#2a3a2a" stroke-width="2.2" fill="none"/></svg>', 18000));
    every(6, 12, () => fallOne(['🍃', '🍂', '🍃'], { sMin: 16, sMax: 24 }));
  }
  function candy() {
    let lolli = '';
    [[120, '#ff5fa8'], [380, '#8f7cff'], [1250, '#3ec7a8'], [1480, '#ffb02e']].forEach(([x, c], i) => {
      lolli += `<g transform="translate(${x} 400)"><rect x="-4" y="-170" width="8" height="170" fill="#fff"/><g class="sc-lolli" style="animation-delay:${-i}s" transform="translate(0 -190)"><circle r="44" fill="${c}"/><path d="M0 0 m-30 0 a30 30 0 1 1 30 30 a22 22 0 1 1 -22 -22 a14 14 0 1 1 14 14" stroke="#fff" stroke-width="7" fill="none" opacity=".85"/></g></g>`;
    });
    add(SVG('0 0 1600 400', `<path d="M0 320 Q200 270 420 310 T860 300 T1300 305 T1600 290 V400 H0z" fill="#ffc2dd"/><path d="M0 360 Q300 330 700 352 T1600 345 V400 H0z" fill="#ff9fc8"/>` + lolli, 'sc-bottom'));
  }
  function desert() {
    const cactus = (x, s) => `<g transform="translate(${x} 360) scale(${s})" fill="#4a8a3a"><rect x="-10" y="-120" width="20" height="120" rx="10"/><path d="M-10 -60 h-22 a8 8 0 0 1 -8 -8 v-30 a8 8 0 0 1 16 0 v22 h14z M10 -80 h20 a8 8 0 0 0 8 -8 v-20 a8 8 0 0 0 -16 0 v12 h-12z"/></g>`;
    add(`<div class="sc sc-sunhot"></div>` + SVG('0 0 1600 400', `<path d="M0 300 Q250 240 520 290 T1040 280 T1600 270 V400 H0z" fill="#e8c088"/>` + cactus(180, 1) + cactus(1400, 1.2) + cactus(1300, 0.7) +
      `<path d="M0 350 Q400 320 820 345 T1600 335 V400 H0z" fill="#d9a35f"/>`, 'sc-bottom sc-dunes'));
    every(10, 20, () => spawn('sc-tumble', { bottom: rnd(2, 8) + 'vh' }, '<svg viewBox="0 0 40 40" width="38"><circle cx="20" cy="20" r="17" fill="none" stroke="#a87a3a" stroke-width="2"/><path d="M6 14 Q20 26 34 12 M8 28 Q20 10 32 30 M20 3 Q14 20 22 37" stroke="#8a5a2a" stroke-width="1.6" fill="none"/></svg>', 12000));
  }
  function rainbow() {
    const cols = ['#ff5f5f', '#ffa53a', '#ffe14d', '#3ecf6a', '#3aa8ff', '#8b5cf6'];
    add(SVG('0 0 1600 500', cols.map((c, i) => `<path d="M${120 + i * 26} 500 A${680 - i * 26} ${430 - i * 26} 0 0 1 ${1480 - i * 26} 500" stroke="${c}" stroke-width="26" fill="none" opacity=".28"/>`).join(''), 'sc-bottom sc-rainbowarc') +
      `<div class="sc sc-clouds">${SVG('0 0 1600 300', cloudS(140, 90, 1.1) + cloudS(1450, 70, 1.2) + cloudS(800, 40, 0.8, .7), 'sc-top', 'xMidYMin slice')}</div>`);
    every(1.2, 2.6, () => sparkle(pick(['#ff5f5f', '#ffa53a', '#3ecf6a', '#3aa8ff', '#8b5cf6'])));
  }
  function paper() {
    add(SVG('0 0 1600 400', `<path d="M0 400 L200 250 L380 400z" fill="#d9d0f7"/><path d="M200 400 L420 220 L640 400z" fill="#f4c6d7"/><path d="M1000 400 L1220 230 L1440 400z" fill="#cde8dc"/><path d="M1300 400 L1480 270 L1660 400z" fill="#d9d0f7"/>` +
      `<path d="M200 250 L290 400 L200 400z M420 220 L530 400 L420 400z M1220 230 L1330 400 L1220 400z" fill="rgba(0,0,0,.06)"/>`, 'sc-bottom'));
    // v2.0: der kleine Papierflieger wird jetzt im Canvas gezeichnet (anstoßbar, fliegt nur in den freien Rändern)
  }
  function ghost() {
    // Spukhaus rechts am Rand (nicht hinter den Menüs), links kahler Baum und Grabsteine
    const win = (x, y, w, h, d) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#ffd36b" class="sc-win" style="animation-delay:${d}s"/>` +
      `<path d="M${x + w / 2} ${y} v${h} M${x} ${y + h / 2} h${w}" stroke="#140c22" stroke-width="3"/>`;
    const house = `<path d="M60 720 V430 L40 430 L190 300 L340 430 L320 430 V720z" fill="#1a1030"/>` +
      `<path d="M210 330 V250 h40 v120z" fill="#1a1030"/><rect x="204" y="240" width="52" height="14" fill="#140c22"/>` +
      `<path d="M300 720 V380 h-20 L350 250 L420 380 h-20 V720z" fill="#1e1236"/>` +
      `<path d="M350 250 v-40" stroke="#140c22" stroke-width="4"/><path d="M340 222 h20" stroke="#140c22" stroke-width="4"/>` +
      `<path d="M30 440 L190 300 L350 440" fill="none" stroke="#0d0818" stroke-width="12"/>` +
      win(100, 470, 44, 56, -0.3) + win(236, 470, 44, 56, -1.7) + win(330, 420, 40, 50, -2.6) + win(330, 520, 40, 50, -0.9) + win(170, 370, 40, 40, -3.1) +
      `<path d="M160 720 v-110 a30 30 0 0 1 60 0 v110z" fill="#0d0818"/><circle cx="208" cy="668" r="4" fill="#ffd36b"/>` +
      `<path d="M0 700 Q200 680 440 695 V720 H0z" fill="#0d0818"/>` +
      `<path d="M52 520 l20 -18 l-6 30z M318 600 l-14 -20 l22 4z" fill="#0d0818" opacity=".7"/>`;
    const tree = `<path d="M120 720 Q130 560 100 470 Q80 420 40 400 M106 500 Q150 460 200 452 M112 560 Q60 540 30 520 M100 470 Q110 400 150 360 M150 360 Q170 340 200 344 M150 360 Q140 330 156 300" stroke="#2e2148" stroke-width="16" fill="none" stroke-linecap="round"/>` +
      `<path d="M120 720 Q130 560 100 470" stroke="#2e2148" stroke-width="26" fill="none"/>` +
      `<path d="M250 720 v-60 a26 26 0 0 1 52 0 v60z M330 720 v-44 a20 20 0 0 1 40 0 v44z M20 720 v-36 a18 18 0 0 1 36 0 v36z" fill="#2a1f40"/>` +
      `<path d="M268 668 h16 M276 660 v18" stroke="#140c22" stroke-width="3"/>` +
      `<path d="M0 700 Q220 684 440 700 V720 H0z" fill="#0d0818"/>`;
    add(`<div class="sc sc-moon big"></div>` + SIDE('l', '0 0 440 720', tree) + SIDE('r', '0 0 440 720', house, 'sc-haunt'));
    every(7, 14, () => spawn('sc-bat', { top: rnd(10, 40) + '%' }, '<svg viewBox="0 0 50 20" width="44"><path d="M25 8 Q20 0 10 2 Q14 6 2 6 Q10 10 8 16 Q16 10 25 14 Q34 10 42 16 Q40 10 48 6 Q36 6 40 2 Q30 0 25 8z" fill="#2a1a3a"/></svg>', 12000));
    every(10, 18, () => spawn('sc-boo', { right: rnd(4, 16) + '%', bottom: rnd(30, 55) + '%' }, '👻', 6000));
  }
  function cyber() {
    let city = '';
    for (let i = 0; i < 22; i++) {
      const x = i * 75, h = rnd(80, 260), w = rnd(45, 70);
      city += `<rect x="${x.toFixed(0)}" y="${(400 - h).toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" fill="#0c0820"/>`;
      for (let k = 0; k < 6; k++) city += `<rect x="${(x + rnd(6, w - 12)).toFixed(0)}" y="${(400 - h + rnd(10, h - 20)).toFixed(0)}" width="6" height="4" fill="${pick(['#ff2bd6', '#00f0ff', '#ffe14d'])}" class="sc-win" style="animation-delay:${(-rnd(0, 4)).toFixed(1)}s"/>`;
    }
    add(SVG('0 0 1600 400', city, 'sc-bottom'));
    every(9, 16, () => spawn('sc-hovercar', { top: rnd(20, 45) + '%' }, '<svg viewBox="0 0 60 18" width="56"><path d="M4 12 Q10 2 30 2 Q50 2 56 12z" fill="#2a1a4a" stroke="#00f0ff"/><rect x="4" y="12" width="52" height="3" fill="#ff2bd6"/></svg>', 9000));
  }
  function synthwave() {
    let palms = '';
    [[90, 1], [1500, 1.1], [1380, 0.75]].forEach(([x, s]) => { palms += `<g transform="translate(${x} 400) scale(${s})" fill="#1a0b2e"><path d="M-4 0 Q4 -100 10 -200 L16 -200 Q10 -100 6 0z"/>` + [0, 1, 2, 3, 4].map(k => `<path d="M13 -200 q${-60 + k * 30} -30 ${-90 + k * 45} ${10 + Math.abs(k - 2) * 10} q${40 - k * 20} -40 ${90 - k * 45} ${-10 - Math.abs(k - 2) * 10}z"/>`).join('') + '</g>'; });
    add(`<div class="sc sc-synsun"></div>` + SVG('0 0 1600 400', palms, 'sc-bottom'));
  }
  function biotech() {
    const vine = (side) => { let v = `<path class="sc-vine" d="M40 720 C10 600 80 520 40 420 S20 220 70 120 S60 20 40 0" stroke="#1de9b6" stroke-width="5" fill="none" opacity=".7"/>`;
      for (let i = 0; i < 12; i++) { const y = 680 - i * 56, x = 40 + Math.sin(i) * 25; v += `<path class="sc-leafglow" style="animation-delay:${(-i * 0.4).toFixed(1)}s" d="M${x.toFixed(0)} ${y} q${i % 2 ? 40 : -40} -14 ${i % 2 ? 60 : -60} 6 q${i % 2 ? -26 : 26} 18 ${i % 2 ? -60 : 60} -6z" fill="${pick(['#1de9b6', '#7cff4f', '#00c8ff'])}" opacity=".6"/>`; }
      return SIDE(side, '0 0 140 720', side === 'r' ? `<g transform="translate(140 0) scale(-1 1)">${v}</g>` : v, 'sc-vines'); };
    add(vine('l') + vine('r'));
  }
  function fireice() {
    add(SVG('0 0 1600 400', `<path d="M0 400 L60 260 L120 330 L190 200 L260 320 L330 240 L400 400z" fill="#bfe3ff" opacity=".8"/><path d="M60 260 L80 300 L100 290z M190 200 L210 250 L230 240z" fill="#fff"/>` +
      [0, 1, 2, 3, 4, 5].map(k => `<path class="sc-flame" style="animation-delay:${(-k * 0.3).toFixed(1)}s;transform-origin:${1220 + k * 60}px 400px" d="M${1220 + k * 60} 400 q-30 -60 0 -${120 + (k % 3) * 40} q30 60 0 ${120 + (k % 3) * 40}" fill="${k % 2 ? '#ff5a1f' : '#ffb02e'}" opacity=".75"/>`).join(''), 'sc-bottom'));
  }
  function pixelHills(c1, c2) {
    let h = '';
    for (let x = 0; x < 1600; x += 40) { const y = 300 + Math.round(Math.sin(x / 180) * 30 / 10) * 10; h += `<rect x="${x}" y="${y}" width="40" height="${400 - y}" fill="${c1}"/>`; }
    for (let x = 0; x < 1600; x += 40) { const y = 350 + Math.round(Math.sin(x / 120 + 2) * 20 / 10) * 10; h += `<rect x="${x}" y="${y}" width="40" height="${400 - y}" fill="${c2}"/>`; }
    return h;
  }
  const pixCloud = c => `<svg viewBox="0 0 60 24" width="96" shape-rendering="crispEdges"><path d="M12 8h8v-4h16v4h8v4h8v8h-52v-8h12z" fill="${c}"/></svg>`;
  function gameboy() {
    add(SVG('0 0 1600 400', pixelHills('#8bac0f', '#306230'), 'sc-bottom', 'none'));
    every(6, 12, () => spawn('sc-pixcloud', { top: rnd(8, 35) + '%' }, pixCloud('#9bbc0f'), 30000));
  }
  function arcade() {
    add(SVG('0 0 1600 400', pixelHills('#2d2150', '#3d2d6b'), 'sc-bottom', 'none'));
    every(6, 12, () => spawn('sc-pixcloud', { top: rnd(8, 35) + '%' }, pixCloud('#ff3cac55'), 30000));
    every(1.5, 3, () => sparkle(pick(['#ffe14d', '#3cff8f', '#ff3cac'])));
  }
  function comic() {
    let city = '';
    for (let i = 0; i < 16; i++) { const x = i * 102, h = rnd(100, 230); city += `<rect x="${x}" y="${(400 - h).toFixed(0)}" width="88" height="${h.toFixed(0)}" fill="${pick(['#1e63d6', '#e53935', '#ffd60a', '#ffffff'])}" stroke="#111" stroke-width="4"/>`;
      for (let k = 0; k < 3; k++) city += `<rect x="${x + 14 + k * 22}" y="${(400 - h + 20).toFixed(0)}" width="12" height="16" fill="#111" opacity=".75"/>`; }
    add(SVG('0 0 1600 400', city, 'sc-bottom sc-comiccity'));
    every(8, 15, () => spawn('sc-comicbub', { left: (Math.random() < 0.5 ? rnd(1, 6) : rnd(86, 92)) + '%', top: rnd(20, 70) + '%' }, pick(['POW!', 'ZACK!', 'WOW!', 'BÄM!']), 1600));
  }
  function neon() {
    add(SVG('0 0 1600 400', `<g class="sc-neonsign" fill="none" stroke-width="5" stroke-linecap="round"><path d="M80 300 l40 -80 l40 80 z" stroke="#ff2bd6"/><circle cx="1500" cy="250" r="50" stroke="#00e5ff"/><path d="M1440 330 h120" stroke="#ffe14d"/></g>` +
      Array.from({ length: 9 }, (_, i) => `<path d="M0 ${330 + i * 8} H1600" stroke="rgba(255,43,214,${(0.1 + i * 0.03).toFixed(2)})" stroke-width="1.5"/>`).join(''), 'sc-bottom'));
  }
  function chalkDoodles() {
    const s = 'stroke="rgba(255,255,255,.55)" stroke-width="3" fill="none" stroke-linecap="round"';
    add(SIDE('l', '0 0 240 720', `<text x="20" y="160" font-size="30" fill="rgba(255,255,255,.5)" font-family="Comic Sans MS, cursive">a² + b² = c²</text><path d="M30 260 l80 -100 l0 100z" ${s}/><circle cx="120" cy="420" r="50" ${s}/><path d="M70 420 h100 M120 370 v100" ${s}/>` +
      `<text x="30" y="560" font-size="28" fill="rgba(255,240,150,.55)" font-family="Comic Sans MS, cursive">asdf jklö</text>`, 'sc-doodle') +
      SIDE('r', '0 0 240 720', `<text x="60" y="180" font-size="30" fill="rgba(255,255,255,.5)" font-family="Comic Sans MS, cursive">3 · 4 = 12</text><path d="M60 300 q40 -60 80 0 t80 0" ${s}/><path d="M80 420 l20 -40 l20 40 l-50 -25 h60 z" ${s}/>` +
      `<text x="40" y="560" font-size="24" fill="rgba(160,220,255,.55)" font-family="Comic Sans MS, cursive">Hier malen ✎</text>`, 'sc-doodle'));
  }
  function terminal() {
    const lines = ['> scan --ports', 'OK 200', 'load: 0x3F2A', '> ping tippfit', 'reply 12ms', '[####----] 52%', 'user: Test', '> compile', 'done.', '0101 1100', '> help'];
    const col = side => `<div class="sc sc-termcol ${side}">${Array.from({ length: 40 }, (_, i) => `<div>${lines[(i * 7 + (side === 'r' ? 3 : 0)) % lines.length]}</div>`).join('')}</div>`;
    add(col('l') + col('r'));
  }
  function medals2(kind) {
    medal(kind);
    const c = { gold: ['#ffe27a', '#ffd34e'], silver: ['#ffffff', '#cfd8e6'], bronze: ['#ffd0a8', '#e0a070'] }[kind];
    every(0.6, 1.6, () => sparkle(pick(c), c[1]));
  }
  function deepsea2() { deepsea(); every(2.5, 6, () => bubbles(Math.round(rnd(3, 6)))); }
  function ocean2() { ocean(); every(5, 10, () => bubbles(Math.round(rnd(2, 4)), 'rgba(255,255,255,.8)')); }
  function storm2() {
    storm();
    let h = '';
    for (let i = 0; i < 28; i++) h += `<span class="ff ff-rain" style="left:${rnd(0, 104).toFixed(1)}%;animation-duration:${rnd(.55, .9).toFixed(2)}s;animation-delay:${(-rnd(0, 1)).toFixed(2)}s"></span>`;
    const b = fbox(); if (b && !reduced()) b.innerHTML = h;
    every(0.8, 2, () => spawn('sc-splash', { left: rnd(2, 98) + '%' }, '', 700));
  }
  function nature2() { nature(); every(5, 10, () => fallOne(['🍃', '🌼'], { sMin: 14, sMax: 20, min: 10, max: 15 })); }
  // v20: echte, drehende Spiralgalaxie (js/galaxyfx.js) + ab und zu ein Asteroid
  function galaxy2() { galaxy(); if (typeof GalaxyFX !== 'undefined') GalaxyFX.mount(box()); else darkSky(); }

  const SCENES = { storm: storm2, icepalace: icepalace2, vulkan, autumn: autumn2, ocean: ocean2, nature: nature2, galaxy: galaxy2, aurora, deepsea: deepsea2, steampunk,
    chalk: () => { chalk(); chalkDoodles(); }, winter, lab: lab2, sakura, light: lightSky, dark: darkSky, wald, candy, desert, rainbow, paper, ghost, cyber, synthwave, biotech, fireice,
    gameboy, arcade, comic, neon, terminal,
    gold: () => medals2('gold'), silver: () => medals2('silver'), bronze: () => medals2('bronze') };

  const orig = ThemeFX.apply;
  ThemeFX.apply = function (theme) {
    document.documentElement.dataset.fxTheme = theme;
    timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(raf);
    if (typeof GalaxyFX !== 'undefined') GalaxyFX.stop();
    chalkOn = false; if (ThemeFX._chalkClear) ThemeFX._chalkClear();
    const fb = fbox(); if (fb) fb.innerHTML = '';
    if (typeof BG !== 'undefined') BG.stop();
    const r = orig.apply(this, arguments);
    // v21: neue Canvas-Szenen (js/bg/*.js) ersetzen oder ergänzen die alten Bilder
    const nb = typeof BG !== 'undefined' ? BG.defFor(theme) : null;
    if (nb && nb.noFX) { const b = box(); if (b) b.innerHTML = ''; }
    if (!(nb && nb.replace) && SCENES[theme]) { try { SCENES[theme](); } catch (e) { console.warn(e); } }
    if (nb) { try { BG.mount(theme); } catch (e) { console.warn(e); } }
    return r;
  };
  // Design wurde schon vor diesem Skript gesetzt → Szene nachträglich laden
  setTimeout(() => { const t = document.documentElement.dataset.theme; if (t && SCENES[t]) ThemeFX.apply(t); });
})();
