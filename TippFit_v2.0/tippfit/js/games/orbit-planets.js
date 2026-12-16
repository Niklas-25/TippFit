// =====================================================================
// v2.0: PLANETEN FÜR „PLANETEN-TANZ“
// Frei mischbar: Planet 1 und Planet 2 wählst du selbst. Alle sind gleich groß.
//  • einfache Farben und Erde/Mond: gratis
//  • Planeten des Sonnensystems, Sonnen/Sterne und Spaß-Designs: im 🪙 Shop (Bereich „Planeten“)
//  • einige gibt es nur als Belohnung im Spiel (Level schaffen, Sterne sammeln)
// =====================================================================
const OrbitPlanets = (() => {
  const TAU = Math.PI * 2;
  const prog = () => (typeof Store !== 'undefined' && Store.get('orbit_progress', {})) || {};
  const levelsDone = () => Object.keys(prog()).length;
  const starsAll = () => Object.values(prog()).reduce((a, p) => a + (p.stars || 0), 0);
  // id, Name, Gruppe, Hauptfarbe, Preis (0 = gratis), Freischaltung (statt Preis)
  const LIST = [
    // einfache Farben
    ['c-blue', '🔵 Himmelblau', 'color', '#4cc9f0', 0], ['c-red', '🔴 Korallenrot', 'color', '#ff5d73', 0],
    ['c-green', '🟢 Grasgrün', 'color', '#3ddc84', 5], ['c-yellow', '🟡 Zitronengelb', 'color', '#ffd23f', 5], ['c-purple', '🟣 Lila', 'color', '#a77bff', 5],
    ['c-orange', '🟠 Orange', 'color', '#ff9a3a', 5], ['c-pink', '🩷 Pink', 'color', '#ff7ac8', 5], ['c-white', '⚪ Schneeweiß', 'color', '#f4f6ff', 5], ['c-black', '⚫ Mitternacht', 'color', '#2a2e44', 8],
    // Sonnensystem
    ['earth', '🌍 Erde', 'solar', '#4a90e0', 0], ['moon', '🌕 Mond', 'solar', '#c8c8c8', 0],
    ['mercury', 'Merkur', 'solar', '#b9b3a8', 15], ['venus', 'Venus', 'solar', '#e8cf98', 20], ['mars', 'Mars', 'solar', '#ff7a4a', 25],
    ['jupiter', '🟤 Jupiter', 'solar', '#e8b070', 40], ['saturn', '🪐 Saturn', 'solar', '#ffe08a', 0, { t: 'Schaffe 10 Level', ok: () => levelsDone() >= 10 }],
    ['uranus', '🩵 Uranus', 'solar', '#8af0f0', 35], ['neptune', '🔷 Neptun', 'solar', '#5a80ff', 35], ['pluto', '💗 Pluto', 'solar', '#ffb8e0', 0, { t: 'Sammle 30 Sterne', ok: () => starsAll() >= 30 }],
    ['io', '🌋 Io (Jupitermond)', 'solar', '#e8d060', 30], ['europa', '🧊 Europa (Jupitermond)', 'solar', '#e8e0d0', 30], ['titan', '🟠 Titan (Saturnmond)', 'solar', '#e0a850', 30],
    // Sonnen und Sterne
    ['sun', '☀️ Sonne', 'star', '#ffb040', 60], ['s-red', '🔴 Roter Riese', 'star', '#ff5a3a', 70], ['s-blue', '🔵 Blauer Riese', 'star', '#7ab0ff', 80],
    ['s-white', '⚪ Weißer Zwerg', 'star', '#e8f0ff', 50], ['s-neutron', '💫 Pulsar', 'star', '#b0f0ff', 0, { t: 'Schaffe alle 35 Level', ok: () => levelsDone() >= 35 }],
    // Spaß-Designs
    ['lava', '🔥 Lavaplanet', 'fun', '#ff6a1f', 30], ['ice', '❄️ Eisplanet', 'fun', '#9adfff', 30], ['candy', '🍬 Bonbon-Planet', 'fun', '#ff7ac8', 35],
    ['toxic', '☢️ Giftgas-Riese', 'fun', '#8aff3a', 35], ['crystal', '💎 Kristallplanet', 'fun', '#9a7bff', 45], ['disco', '🪩 Discokugel', 'fun', '#e0e0ff', 50],
    ['football', '⚽ Fußball', 'fun', '#ffffff', 25], ['basketball', '🏀 Basketball', 'fun', '#ff8a2a', 25], ['tennis', '🎾 Tennisball', 'fun', '#d8f040', 25],
    ['melon', '🍉 Melonenplanet', 'fun', '#3ac060', 30], ['cookie', '🍪 Keksplanet', 'fun', '#d0a060', 30], ['smile', '😊 Smiley-Planet', 'fun', '#ffd23f', 30],
    ['pixel', '👾 Pixelplanet', 'fun', '#5aff9a', 40], ['rainbow', '🌈 Regenbogenplanet', 'fun', '#ff5f5f', 55], ['ringpink', '💖 Ringplanet Rosa', 'fun', '#ff9ad0', 45],
    ['galaxy', '🌌 Mini-Galaxie', 'fun', '#b08aff', 0, { t: 'Sammle 75 Sterne', ok: () => starsAll() >= 75 }], ['billiard', '🎱 Billardkugel', 'fun', '#1a1a1a', 35]
  ].map(([id, n, g, col, price, ach]) => ({ id, n, g, col, price, ach }));
  const BY = Object.fromEntries(LIST.map(p => [p.id, p]));
  const GROUPS = [['color', '🎨 Einfache Farben'], ['solar', '🪐 Sonnensystem'], ['star', '☀️ Sonnen & Sterne'], ['fun', '✨ Spaß-Planeten']];

  function has(id) {
    const p = BY[id]; if (!p) return false;
    if (p.ach) return p.ach.ok();
    if (!p.price) return true;
    return typeof Shop !== 'undefined' && Shop.ownsRef('planet', id);
  }
  function lockText(p) { return p.ach ? '🔒 ' + p.ach.t : '🔒 🪙 ' + p.price + ' im Shop'; }
  // Auswahl für die Einstellungen (gesperrte sichtbar, aber nicht wählbar)
  function choices() {
    const out = [];
    for (const [g, gn] of GROUPS) {
      out.push(['group', gn]);
      LIST.filter(p => p.g === g).forEach(p => out.push([p.id, has(p.id) ? p.n : `${p.n} – ${lockText(p)}`, !has(p.id)]));
    }
    return out;
  }
  // Shop-Artikel (nur die mit Preis)
  const shopItems = () => LIST.filter(p => p.price && !p.ach).map(p => ({ id: 'pl-' + p.id, type: 'planet', ref: p.id, label: p.n, price: p.price }));

  // ---------- Zeichnen (alle gleich groß: Radius r) ----------
  function shade(ctx, x, y, r, a = 0.55) {
    const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.1, x, y, r * 1.05);
    g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(1, `rgba(0,0,20,${a})`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
  function halo(ctx, x, y, r, col, k = 2.1, a = 0.5) {
    const g = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * k);
    g.addColorStop(0, hexA(col, a)); g.addColorStop(1, hexA(col, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * k, 0, TAU); ctx.fill();
  }
  function hexA(h, a) { if (!/^#[\da-f]{6}$/i.test(h)) return `rgba(255,255,255,${a})`; const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
  function clipBall(ctx, x, y, r, fn) { ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip(); fn(); ctx.restore(); }

  function draw(ctx, id, x, y, r, t = 0) {
    const p = BY[id] || BY['c-blue'];
    const solar = p.g === 'solar' || id === 'sun';
    if (p.g !== 'star') halo(ctx, x, y, r, p.col, 2.0, 0.35);
    if (solar && typeof SolarArt !== 'undefined') { SolarArt.draw(ctx, id, x, y, r, t); return; }
    switch (p.g) {
      case 'color': {
        const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
        g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, p.col); g.addColorStop(1, p.col);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); shade(ctx, x, y, r, 0.4); return;
      }
      case 'star': {
        const pulse = id === 's-neutron' ? 0.5 + 0.5 * Math.sin(t * 10) : 0.5 + 0.1 * Math.sin(t * 2);
        halo(ctx, x, y, r, p.col, id === 's-red' ? 2.6 : 2.3, 0.55 + pulse * 0.3);
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        const core = { sun: ['#fffbe0', '#ffd060', '#ff9a20'], 's-red': ['#ffd0a0', '#ff6a3a', '#c02a10'], 's-blue': ['#ffffff', '#b0d0ff', '#4a7aff'], 's-white': ['#ffffff', '#f0f6ff', '#b8c8ff'], 's-neutron': ['#ffffff', '#c8f8ff', '#5ab0ff'] }[id] || ['#fff', p.col, p.col];
        g.addColorStop(0, core[0]); g.addColorStop(0.6, core[1]); g.addColorStop(1, core[2]);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * (id === 's-white' ? 0.8 : 1), 0, TAU); ctx.fill();
        if (id === 's-neutron') { ctx.save(); ctx.translate(x, y); ctx.rotate(t * 3); ctx.globalAlpha = 0.5 + pulse * 0.4; const bg = ctx.createLinearGradient(0, -r * 3, 0, r * 3); bg.addColorStop(0, 'rgba(160,240,255,0)'); bg.addColorStop(0.5, 'rgba(200,250,255,.9)'); bg.addColorStop(1, 'rgba(160,240,255,0)'); ctx.fillStyle = bg; ctx.fillRect(-r * 0.15, -r * 3, r * 0.3, r * 6); ctx.restore(); }
        else for (let i = 0; i < 5; i++) { const a = t * 0.7 + i * 1.3, rr = r * (0.3 + 0.5 * ((i * 0.37) % 1)); ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.arc(x + Math.cos(a) * rr, y + Math.sin(a) * rr, r * 0.12, 0, TAU); ctx.fill(); }
        return;
      }
    }
    // Spaß-Planeten
    const rot = t * 0.6;
    if (id === 'ringpink') ring(ctx, x, y, r, '#ff9ad0', false);
    clipBall(ctx, x, y, r, () => {
      ctx.fillStyle = p.col; ctx.fillRect(x - r, y - r, r * 2, r * 2);
      switch (id) {
        case 'lava': { ctx.fillStyle = '#3a0a04'; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.strokeStyle = '#ff8a2a'; ctx.lineWidth = r * 0.09; ctx.shadowColor = '#ffb040'; ctx.shadowBlur = r * 0.3; for (let i = 0; i < 6; i++) { ctx.beginPath(); const a = i * 1.1 + rot * 0.3; ctx.moveTo(x + Math.cos(a) * r * 0.1, y + Math.sin(a) * r * 0.1); ctx.quadraticCurveTo(x + Math.cos(a + 0.6) * r * 0.6, y + Math.sin(a + 0.6) * r * 0.6, x + Math.cos(a + 0.2) * r, y + Math.sin(a + 0.2) * r); ctx.stroke(); } ctx.shadowBlur = 0; break; }
        case 'ice': { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = r * 0.05; for (let i = 0; i < 7; i++) { const a = i * 0.9; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * 0.2, y + Math.sin(a) * r * 0.3); ctx.lineTo(x + Math.cos(a + 0.4) * r, y + Math.sin(a + 0.4) * r); ctx.stroke(); } ctx.fillStyle = '#ffffff'; ctx.fillRect(x - r, y - r, r * 2, r * 0.35); ctx.fillRect(x - r, y + r * 0.7, r * 2, r * 0.4); break; }
        case 'candy': { for (let i = -6; i < 6; i++) { ctx.fillStyle = i % 2 ? '#ffffff' : '#ff4a9a'; ctx.beginPath(); const o = ((rot * r * 0.5) % (r * 0.7)); ctx.moveTo(x - r + i * r * 0.35 + o, y - r); ctx.lineTo(x - r + i * r * 0.35 + r * 0.18 + o, y - r); ctx.lineTo(x - r + i * r * 0.35 + r * 0.78 + o, y + r); ctx.lineTo(x - r + i * r * 0.35 + r * 0.6 + o, y + r); ctx.fill(); } break; }
        case 'toxic': { for (let i = 0; i < 7; i++) { ctx.fillStyle = i % 2 ? '#5ad02a' : '#c8ff5a'; const yy = y - r + i * r * 0.3; ctx.beginPath(); ctx.moveTo(x - r, yy); for (let k = 0; k <= 10; k++) ctx.lineTo(x - r + k * r * 0.2, yy + Math.sin(k + rot * 2 + i) * r * 0.05); ctx.lineTo(x + r, yy + r * 0.3); ctx.lineTo(x - r, yy + r * 0.3); ctx.fill(); } break; }
        case 'crystal': { for (let i = 0; i < 9; i++) { const a = i * 0.7 + rot * 0.2; ctx.fillStyle = ['#c8b0ff', '#8a6aff', '#e8dcff', '#6a4ae0'][i % 4]; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r * 1.5, y + Math.sin(a) * r * 1.5); ctx.lineTo(x + Math.cos(a + 0.7) * r * 1.5, y + Math.sin(a + 0.7) * r * 1.5); ctx.fill(); } break; }
        case 'disco': { const n = 8, s = r * 2 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const b = 0.5 + 0.5 * Math.sin(t * 4 + i * 1.7 + j * 2.3); ctx.fillStyle = `rgb(${150 + b * 105},${150 + b * 105},${170 + b * 85})`; ctx.fillRect(x - r + i * s + 0.5, y - r + j * s + 0.5, s - 1, s - 1); } break; }
        case 'football': { ctx.fillStyle = '#111'; const pts = [[0, 0], [0.62, -0.45], [-0.62, -0.45], [0.55, 0.62], [-0.55, 0.62], [0, -1.05]]; for (const [dx, dy] of pts) { ctx.beginPath(); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU - Math.PI / 2 + rot * 0.2; ctx.lineTo(x + dx * r + Math.cos(a) * r * 0.26, y + dy * r + Math.sin(a) * r * 0.26); } ctx.fill(); } break; }
        case 'basketball': { ctx.strokeStyle = '#3a1a08'; ctx.lineWidth = r * 0.07; ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke(); ctx.beginPath(); ctx.arc(x - r * 1.2, y, r * 0.9, -1, 1); ctx.stroke(); ctx.beginPath(); ctx.arc(x + r * 1.2, y, r * 0.9, Math.PI - 1, Math.PI + 1); ctx.stroke(); break; }
        case 'tennis': { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = r * 0.09; ctx.beginPath(); ctx.arc(x - r * 0.95, y, r * 0.75, -1.2, 1.2); ctx.stroke(); ctx.beginPath(); ctx.arc(x + r * 0.95, y, r * 0.75, Math.PI - 1.2, Math.PI + 1.2); ctx.stroke(); break; }
        case 'melon': { for (let i = -5; i < 6; i++) { ctx.fillStyle = i % 2 ? '#1a7a30' : '#4ad070'; ctx.beginPath(); ctx.ellipse(x + i * r * 0.28 + Math.sin(rot) * r * 0.1, y, r * 0.12, r * 1.1, 0, 0, TAU); ctx.fill(); } break; }
        case 'cookie': { ctx.fillStyle = '#4a2a10'; for (let i = 0; i < 9; i++) { const a = i * 2.4 + rot * 0.2, d = r * (0.2 + (i % 4) * 0.2); ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.13, r * 0.1, a, 0, TAU); ctx.fill(); } break; }
        case 'smile': { ctx.fillStyle = '#3a2a00'; const bl = Math.sin(t * 1.3) > 0.96 ? 0.15 : 1; ctx.beginPath(); ctx.ellipse(x - r * 0.33, y - r * 0.2, r * 0.11, r * 0.17 * bl, 0, 0, TAU); ctx.ellipse(x + r * 0.33, y - r * 0.2, r * 0.11, r * 0.17 * bl, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#3a2a00'; ctx.lineWidth = r * 0.09; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, y + r * 0.05, r * 0.5, 0.35, Math.PI - 0.35); ctx.stroke(); break; }
        case 'pixel': { const n = 7, s = r * 2 / n, R = (i, j) => Math.sin(i * 12.9 + j * 78.2) * 43758 % 1; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { ctx.fillStyle = Math.abs(R(i + Math.floor(rot), j)) > 0.55 ? '#2a9a5a' : '#1a4aa0'; ctx.fillRect(x - r + i * s, y - r + j * s, s + 0.5, s + 0.5); } break; }
        case 'rainbow': { ['#ff5f5f', '#ff9a3a', '#ffd23f', '#5ad06a', '#4cc9f0', '#7a6aff', '#c86aff'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(x - r, y - r + i * r * 2 / 7 + Math.sin(rot + i) * 1.5, r * 2, r * 2 / 7 + 1); }); break; }
        case 'galaxy': { ctx.fillStyle = '#100828'; ctx.fillRect(x - r, y - r, r * 2, r * 2); for (let i = 0; i < 60; i++) { const a = i * 0.45 + rot, d = (i / 60) * r; ctx.fillStyle = i % 3 ? 'rgba(200,170,255,.8)' : 'rgba(255,255,255,.95)'; ctx.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.9, r * 0.07, r * 0.07); ctx.fillRect(x - Math.cos(a) * d, y - Math.sin(a) * d * 0.9, r * 0.07, r * 0.07); } break; }
        case 'billiard': { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x - r * 0.1, y - r * 0.1, r * 0.42, 0, TAU); ctx.fill(); ctx.fillStyle = '#111'; ctx.font = `800 ${Math.round(r * 0.55)}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('8', x - r * 0.1, y - r * 0.07); break; }
        case 'ringpink': { for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#ffc8e6' : '#ff8ac8'; ctx.fillRect(x - r, y - r + i * r * 0.4, r * 2, r * 0.4); } break; }
      }
    });
    shade(ctx, x, y, r, id === 'galaxy' ? 0.3 : 0.5);
    if (id === 'ringpink') ring(ctx, x, y, r, '#ff9ad0', true);
  }
  function ring(ctx, x, y, r, col, front) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.35); ctx.scale(1, 0.32); ctx.strokeStyle = hexA(col, 0.85); ctx.lineWidth = r * 0.35;
    ctx.beginPath(); ctx.arc(0, 0, r * 1.7, front ? 0 : Math.PI, front ? Math.PI : TAU); ctx.stroke(); ctx.restore();
  }
  const col = id => (BY[id] || BY['c-blue']).col;

  // ---------- Auswahlliste mit Bildern (für die Einstellungen) ----------
  // Ein Knopf zeigt den gewählten Planeten; darunter klappt eine Liste mit Bildchen auf.
  // Bedienbar mit Maus, Touch und Tastatur (Pfeile, Pos1/Ende, Enter, Esc).
  const plainName = n => n.replace(/^[^\p{L}\p{N}]+/u, '').trim();
  function thumb(id, px) {
    const c = document.createElement('canvas'), d = Math.min(2, window.devicePixelRatio || 1);
    c.width = c.height = Math.round(px * d); c.style.width = c.style.height = px + 'px'; c.setAttribute('aria-hidden', 'true');
    const g = c.getContext('2d'); g.scale(d, d);
    try { draw(g, id, px / 2, px / 2, px * (/^(saturn|ringpink)$/.test(id) ? 0.21 : 0.3), 0); } catch (e) { /* Bild ist nur Schmuck */ }
    return c;
  }
  let pickN = 0;
  function picker(host, state, save, optId, label, def) {
    if (!has(state[optId])) { state[optId] = def; save(); }
    const uid = 'plp' + (++pickN);
    host.innerHTML = `<span class="opt-title" id="${uid}-l">${label}</span>
      <div class="pl-pick">
        <button type="button" class="pl-btn field" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="${uid}-l ${uid}-v"><span class="pl-btn-img"></span><span class="pl-btn-name" id="${uid}-v"></span><span class="pl-caret" aria-hidden="true">▾</span></button>
        <div class="pl-list hidden" role="listbox" tabindex="-1" aria-labelledby="${uid}-l"></div>
      </div>`;
    const btn = host.querySelector('.pl-btn'), list = host.querySelector('.pl-list');
    const showCur = () => {
      const p = BY[state[optId]]; const im = host.querySelector('.pl-btn-img'); im.innerHTML = ''; im.appendChild(thumb(p.id, 30));
      host.querySelector('.pl-btn-name').textContent = plainName(p.n);
    };
    let built = false;
    const build = () => {
      built = true; list.innerHTML = '';
      for (const [g, gn] of GROUPS) {
        const grp = document.createElement('div'); grp.className = 'pl-grp'; grp.setAttribute('role', 'group');
        const hd = document.createElement('div'); hd.className = 'pl-grp-h'; hd.textContent = gn; hd.id = uid + '-' + g; grp.setAttribute('aria-labelledby', hd.id); grp.appendChild(hd);
        const row = document.createElement('div'); row.className = 'pl-grid';
        LIST.filter(p => p.g === g).forEach(p => {
          const ok = has(p.id), o = document.createElement('div');
          o.className = 'pl-opt' + (ok ? '' : ' locked'); o.setAttribute('role', 'option'); o.id = uid + '-o-' + p.id; o.dataset.id = p.id;
          o.setAttribute('aria-selected', String(p.id === state[optId])); if (!ok) o.setAttribute('aria-disabled', 'true');
          o.appendChild(thumb(p.id, 40));
          const nm = document.createElement('span'); nm.className = 'pl-n'; nm.textContent = plainName(p.n); o.appendChild(nm);
          if (!ok) { const lk = document.createElement('span'); lk.className = 'pl-lock'; lk.textContent = lockText(p); o.appendChild(lk); }
          o.addEventListener('click', () => { if (ok) choose(p.id); });
          row.appendChild(o);
        });
        grp.appendChild(row); list.appendChild(grp);
      }
    };
    const opts = () => [...list.querySelectorAll('.pl-opt')];
    let act = null;
    const setAct = el => { opts().forEach(o => o.classList.toggle('act', o === el)); act = el; if (el) { list.setAttribute('aria-activedescendant', el.id); el.scrollIntoView({ block: 'nearest' }); } };
    const open = () => {
      if (!built) build();
      list.classList.remove('hidden'); btn.setAttribute('aria-expanded', 'true');
      opts().forEach(o => o.setAttribute('aria-selected', String(o.dataset.id === state[optId])));
      setAct(opts().find(o => o.dataset.id === state[optId]) || opts()[0]); list.focus();
      setTimeout(() => document.addEventListener('pointerdown', outside, true), 0);
    };
    const close = (focusBtn) => { list.classList.add('hidden'); btn.setAttribute('aria-expanded', 'false'); document.removeEventListener('pointerdown', outside, true); if (focusBtn) btn.focus(); };
    const outside = e => { if (!host.contains(e.target)) close(false); };
    const choose = id => { state[optId] = id; save(); showCur(); close(true); };
    btn.addEventListener('click', () => list.classList.contains('hidden') ? open() : close(true));
    btn.addEventListener('keydown', e => { if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); e.stopPropagation(); if (list.classList.contains('hidden')) open(); else close(true); } });
    list.addEventListener('keydown', e => {
      const all = opts(), i = all.indexOf(act), cols = Math.max(1, Math.round(list.querySelector('.pl-grid').clientWidth / (all[0].offsetWidth || 1)));
      let n = null;
      if (e.key === 'ArrowRight') n = all[Math.min(all.length - 1, i + 1)];
      else if (e.key === 'ArrowLeft') n = all[Math.max(0, i - 1)];
      else if (e.key === 'ArrowDown') n = all[Math.min(all.length - 1, i + cols)];
      else if (e.key === 'ArrowUp') n = all[Math.max(0, i - cols)];
      else if (e.key === 'Home') n = all[0];
      else if (e.key === 'End') n = all[all.length - 1];
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); if (act && act.getAttribute('aria-disabled') !== 'true') choose(act.dataset.id); return; }
      else if (e.key === 'Escape' || e.key === 'Tab') { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); } close(e.key === 'Escape'); return; }
      if (n) { e.preventDefault(); setAct(n); }
    });
    showCur();
  }

  return { LIST, BY, GROUPS, has, choices, shopItems, draw, col, lockText, picker };
})();
