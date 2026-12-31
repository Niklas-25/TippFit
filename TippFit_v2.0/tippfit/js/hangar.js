// =====================================================================
// v3.0: FLIEGER-WERKSTATT (für das Spiel „Papierflieger“)
//   Modell   – schaltet man nur mit geflogenen Metern frei
//   Papier, Farbe, Sticker, Spur – für Münzen (einiges ist von Anfang an da)
//   Zeichnung – eigenes Pixelbild auf dem Flügel (Maus oder Pfeiltasten)
//   Name     – steht auf der Startbahn und im Ergebnis
// Alle Flieger fliegen gleich gut, sie sehen nur anders aus.
// =====================================================================
const Hangar = (() => {
  const $ = id => document.getElementById(id), TAU = Math.PI * 2;

  // ---------- Kataloge ----------
  const MODELS = [
    { id: 'pfeil', label: 'Klassischer Pfeil', best: 0 },
    { id: 'gleiter', label: 'Segler', best: 500 },
    { id: 'schwalbe', label: 'Schwalbe', best: 1000 },
    { id: 'doppel', label: 'Doppeldecker', total: 4000 },
    { id: 'jet', label: 'Düsenflieger', best: 1800 },
    { id: 'kranich', label: 'Kranich (Origami)', total: 10000 },
    { id: 'tarn', label: 'Tarnkappe', best: 3000 },
    { id: 'delta', label: 'Überschall-Delta', best: 5000 },
    { id: 'drache', label: 'Papierdrache', total: 50000 },
    { id: 'untertasse', label: 'Fliegende Untertasse', total: 100000 }
  ];
  const PAPERS = [
    { id: 'blanko', label: 'Blanko', price: 0 }, { id: 'karo', label: 'Kariert', price: 0 }, { id: 'linie', label: 'Liniert', price: 5 },
    { id: 'pack', label: 'Packpapier', price: 10, c: '#c79a62' }, { id: 'zeitung', label: 'Zeitung', price: 20, c: '#ece6d8' }, { id: 'noten', label: 'Notenblatt', price: 25, c: '#fbf6e6' },
    { id: 'karte', label: 'Landkarte', price: 30, c: '#d8eab8' }, { id: 'tafel', label: 'Schultafel', price: 30, c: '#24543c' }, { id: 'plan', label: 'Bauplan', price: 35, c: '#1f5fa8' },
    { id: 'geschenk', label: 'Geschenkpapier', price: 40, c: '#e5484d' }, { id: 'code', label: 'Programmcode', price: 45, c: '#0d1420' }, { id: 'silber', label: 'Silberfolie', price: 60, c: '#c3ccd8' },
    { id: 'gold', label: 'Goldfolie', price: 80, c: '#e2b33c' }, { id: 'holo', label: 'Regenbogen-Folie', price: 110, c: '#ffffff' }
  ];
  const COLORS = [
    { id: 'weiss', label: 'Weiß', c: '#fbfbf7', price: 0 }, { id: 'gelb', label: 'Gelb', c: '#ffe36b', price: 0 }, { id: 'hellblau', label: 'Hellblau', c: '#a9d8ff', price: 0 }, { id: 'rosa', label: 'Rosa', c: '#ffc1d8', price: 0 },
    { id: 'mint', label: 'Mint', c: '#b4f0d0', price: 5 }, { id: 'orange', label: 'Orange', c: '#ffa94d', price: 8 }, { id: 'rot', label: 'Rot', c: '#f2545b', price: 8 }, { id: 'gruen', label: 'Grün', c: '#4cc26b', price: 8 },
    { id: 'blau', label: 'Blau', c: '#3f7ef0', price: 8 }, { id: 'lila', label: 'Lila', c: '#9b6cf5', price: 10 }, { id: 'schwarz', label: 'Schwarz', c: '#2b2f38', price: 15 },
    { id: 'neongruen', label: 'Neongrün', c: '#5dff7a', price: 25 }, { id: 'neonpink', label: 'Neonpink', c: '#ff4fd8', price: 25 }
  ];
  const STICKERS = [
    { id: 'keine', label: 'keine', price: 0 }, { id: 'streifen', label: 'Streifen', price: 10 }, { id: 'punkte', label: 'Punkte', price: 10 }, { id: 'sterne', label: 'Sterne', price: 15 }, { id: 'herzen', label: 'Herzen', price: 15 },
    { id: 'smiley', label: 'Smiley', price: 20 }, { id: 'blitz', label: 'Blitz', price: 25 }, { id: 'hai', label: 'Haifisch-Maul', price: 40 }, { id: 'flammen', label: 'Flammen', price: 45 }, { id: 'zeichnung', label: 'Meine Zeichnung', price: 0 }
  ];
  const TRAILS = [
    { id: 'strich', label: 'Gestrichelt', price: 0 }, { id: 'keine', label: 'keine', price: 0 }, { id: 'wolke', label: 'Wölkchen', price: 15 }, { id: 'kreide', label: 'Kreidestaub', price: 20 }, { id: 'konfetti', label: 'Konfetti', price: 30 },
    { id: 'herzen', label: 'Herzen', price: 35 }, { id: 'sterne', label: 'Sterne', price: 35 }, { id: 'noten', label: 'Musiknoten', price: 40 }, { id: 'pixel', label: 'Pixel', price: 40 },
    { id: 'buchstaben', label: 'Deine Buchstaben', price: 50 }, { id: 'funken', label: 'Funken', price: 60 }, { id: 'regenbogen', label: 'Regenbogen', price: 90 }
  ];
  const CATS = [['model', '✈️', 'Modell', 'mit Metern freischalten'], ['paper', '📄', 'Papier', 'woraus er gefaltet ist'], ['color', '🎨', 'Farbe', 'Farbe des Papiers'], ['sticker', '⭐', 'Sticker', 'auf dem Flügel'],
    ['draw', '✏️', 'Zeichnung', 'selbst malen'], ['trail', '💫', 'Spur', 'was hinten herausfliegt'], ['name', '🏷️', 'Name', 'wie dein Flieger heißt']];
  const LISTS = { model: MODELS, paper: PAPERS, color: COLORS, sticker: STICKERS, trail: TRAILS };
  const KIND = { paper: 'papier', color: 'farbe', sticker: 'sticker', trail: 'spur' };
  const DEFAULT = { model: 'pfeil', paper: 'karo', color: 'weiss', sticker: 'keine', trail: 'strich', name: '', art: '' };
  // Zeichnung: 16 × 10 Felder, je Feld ein Zeichen (0 = leer)
  const GW = 16, GH = 10, PAL = [null, '#1b2433', '#ffffff', '#e5484d', '#ff8a1f', '#ffd21f', '#22b35e', '#14c2c2', '#3a6ff7', '#8b5cf6', '#ff5ec4', '#8a5a30'];
  const PALNAME = ['Radierer', 'Schwarz', 'Weiß', 'Rot', 'Orange', 'Gelb', 'Grün', 'Türkis', 'Blau', 'Lila', 'Pink', 'Braun'];

  // ---------- Shop-Artikel ----------
  const ITEMS = [];
  for (const k in KIND) LISTS[k].forEach(x => { if (x.price > 0) ITEMS.push({ id: `hg-${KIND[k]}-${x.id}`, type: 'hangar', ref: KIND[k] + ':' + x.id, label: x.label, price: x.price }); });
  if (typeof Shop !== 'undefined') Shop.ITEMS.push(...ITEMS);

  // ---------- Freischaltung über geflogene Meter ----------
  const flights = () => History.forMode('flight');
  const bestDist = () => Math.max(0, ...flights().map(r => r.metrics.dist || 0));
  const totalDist = () => flights().reduce((a, r) => a + (r.metrics.dist || 0), 0);
  const modelOk = m => m.total ? totalDist() >= m.total : bestDist() >= (m.best || 0);
  const modelNeed = m => m.total ? `${m.total.toLocaleString('de-DE')} m insgesamt` : `${m.best.toLocaleString('de-DE')} m in einem Flug`;
  function owns(cat, id) {
    if (cat === 'model') { const m = MODELS.find(x => x.id === id); return !!m && modelOk(m); }
    const x = LISTS[cat].find(y => y.id === id); if (!x) return false;
    if (!x.price) return true;
    const it = ITEMS.find(i => i.ref === KIND[cat] + ':' + id); return !!it && Shop.owns(it);
  }
  const cleanName = n => plainLetters(n || '').replace(/[^A-Za-zÄÖÜäöüß0-9 .-]/g, '').slice(0, 14);
  const cleanArt = a => typeof a === 'string' && /^[0-9ab]{160}$/.test(a) ? a : '';
  function get() {
    const g = Object.assign({}, DEFAULT, Store.get('hangar', {}));
    for (const k in LISTS) if (!owns(k, g[k])) g[k] = DEFAULT[k];
    g.name = cleanName(g.name); g.art = cleanArt(g.art);
    return g;
  }
  function set(patch) { Store.set('hangar', Object.assign({}, Store.get('hangar', {}), patch)); }
  // Namen mit Überraschung
  const NAMES = { lilienthal: 'lilienthal', 'otto lilienthal': 'lilienthal', ikarus: 'ikarus', geist: 'geist', gespenst: 'geist', disco: 'disco', riese: 'riese', gigant: 'riese', elefant: 'riese', zwerg: 'zwerg', winzling: 'zwerg', ameise: 'zwerg' };
  const special = g => NAMES[(g.name || '').trim().toLowerCase()] || null;

  // ---------- Zeichnen (fliegt nach rechts, etwa 100 breit) ----------
  // Jede Fläche: [Punkte, Schatten −1…1, 1 = Flügel mit Sticker]
  const FACES = {
    pfeil: () => [[[[54, 0], [-42, -25], [-28, -4]], 0.05], [[[54, 0], [-28, -4], [-24, 15], [-10, 8]], -0.32], [[[54, 0], [-28, 2], [-46, 23]], 0.2, 1]],
    gleiter: () => [[[[34, -4], [10, -34], [-26, -34], [-24, -4]], 0.0], [[[48, 0], [-34, -4], [-30, 9], [30, 6]], -0.3], [[[36, 1], [6, 30], [-34, 30], [-28, 1]], 0.2, 1], [[[-28, -3], [-46, -14], [-46, 0]], -0.05]],
    schwalbe: () => [[[[52, -2], [-8, -36], [-20, -30], [-14, -5]], 0.02], [[[56, 0], [-14, -5], [-14, 8], [20, 6]], -0.3], [[[52, 1], [-14, 32], [-26, 26], [-14, 3]], 0.2, 1], [[[-12, -3], [-50, -18], [-32, 0], [-50, 16], [-12, 4]], 0.08]],
    doppel: () => [[[[28, -20], [18, -34], [-22, -34], [-12, -20]], 0.1, 1], [[[46, 0], [-42, -4], [-42, 6], [36, 9]], -0.22], [[[28, 6], [14, 26], [-26, 26], [-12, 6]], 0.18, 1], [[[-36, -3], [-50, -17], [-42, -3]], 0], [[[16, -20], [18, -20], [14, 7], [12, 7]], -0.6], [[[-8, -20], [-6, -20], [-10, 7], [-12, 7]], -0.6], [[[47, -12], [50, -12], [50, 14], [47, 14]], -0.5]],
    jet: () => [[[[14, -4], [-22, -32], [-32, -32], [-18, -4]], 0], [[[58, 0], [30, -7], [-40, -6], [-44, 0], [-40, 7], [30, 7]], 0.1], [[[14, 4], [-26, 31], [-36, 31], [-18, 4]], 0.22, 1], [[[-30, -5], [-50, -20], [-42, -4]], -0.15], [[[-30, 5], [-50, 18], [-42, 5]], 0.05], [[[36, -5], [20, -6], [22, 1], [38, 1]], -0.55]],
    tarn: () => [[[[48, 0], [-22, -36], [-32, -26], [-18, -14], [-34, 0]], -0.05], [[[48, 0], [-34, 0], [-18, 13], [-32, 24], [-22, 34]], 0.2, 1], [[[32, 0], [4, -7], [-14, 0], [4, 7]], -0.35]],
    delta: () => [[[[62, -1], [22, -8], [-34, -32], [-40, -4]], 0.0], [[[62, 1], [22, 7], [-34, 30], [-40, 4]], 0.2, 1], [[[62, 0], [-44, -4], [-44, 4]], -0.2], [[[-18, -2], [-46, -22], [-42, -1]], -0.35]],
    kranich: t => { const f = Math.sin(t * 5) * 14; return [[[[8, -4], [-6, -36 - f], [-22, -2]], -0.08], [[[26, -4], [-6, -8], [-26, 0], [-4, 12], [20, 6]], 0.02], [[[-20, -2], [-54, -20], [-26, 6]], -0.15], [[[20, -2], [44, -26], [30, 4]], 0.1], [[[44, -26], [58, -20], [42, -20]], -0.3], [[[12, 2], [-12, 34 + f * 0.8], [-22, 2]], 0.22, 1]]; },
    drache: t => { const f = Math.sin(t * 4) * 12; return [[[[10, -5], [2, -38 - f], [-12, -26 - f * 0.6], [-26, -34 - f * 0.7], [-18, -3]], -0.12], [[[28, -4], [-16, -7], [-26, 2], [-8, 11], [22, 7]], 0], [[[-18, -2], [-38, 6], [-52, -6], [-62, -2], [-46, 14], [-20, 7]], -0.08], [[[24, -3], [36, -20], [46, -10], [30, 5]], 0.08], [[[36, -20], [60, -16], [58, -9], [46, -10]], 0.2], [[[38, -20], [32, -31], [44, -18]], -0.3], [[[14, 3], [2, 36 + f * 0.8], [-10, 24 + f * 0.5], [-26, 30 + f * 0.6], [-18, 4]], 0.22, 1]]; },
    untertasse: () => [[[[-20, -8], [-13, -24], [0, -30], [13, -24], [20, -8]], 0.35], [[[-54, 1], [-28, -10], [28, -10], [54, 1], [30, 13], [-30, 13]], 0.1, 1], [[[-30, 13], [30, 13], [18, 20], [-18, 20]], -0.35]]
  };
  const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  function shaded(col, s) { const k = s < 0 ? 0 : 255, a = Math.abs(s) * (s < 0 ? 0.75 : 0.5); return `rgb(${hex(col).map(v => Math.round(v + (k - v) * a)).join(',')})`; }
  function path(c, pts) { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); }
  const baseColor = g => { const p = PAPERS.find(x => x.id === g.paper) || PAPERS[0], k = COLORS.find(x => x.id === g.color) || COLORS[0]; return p.c && k.id === 'weiss' ? p.c : k.c; };
  function paperTex(c, id, t) {
    c.lineWidth = 0.7;
    const grid = (st, col, rows) => { c.strokeStyle = col; c.beginPath(); for (let y = -40; y <= 52; y += st) { c.moveTo(-64, y); c.lineTo(64, y); } if (!rows) for (let x = -64; x <= 64; x += st) { c.moveTo(x, -50); c.lineTo(x, 52); } c.stroke(); };
    switch (id) {
      case 'karo': grid(6, 'rgba(70,120,200,.45)'); break;
      case 'linie': grid(6, 'rgba(70,120,200,.55)', true); c.strokeStyle = 'rgba(229,72,77,.7)'; c.beginPath(); c.moveTo(-30, -50); c.lineTo(-30, 50); c.stroke(); break;
      case 'pack': c.strokeStyle = 'rgba(90,55,20,.35)'; for (let k = 0; k < 14; k++) { c.beginPath(); c.moveTo(-60, -40 + k * 7); c.lineTo(60, -44 + k * 7.6); c.stroke(); } break;
      case 'zeitung': c.fillStyle = 'rgba(30,30,30,.55)'; for (let r = 0; r < 26; r++) for (let q = 0; q < 4; q++) c.fillRect(-56 + q * 30, -42 + r * 3.6, 12 + Scenery.rnd(r * 4 + q) * 14, r % 8 ? 1 : 2.6); break;
      case 'noten': for (let r = 0; r < 5; r++) { c.strokeStyle = 'rgba(30,30,30,.5)'; c.beginPath(); for (let k = 0; k < 5; k++) { c.moveTo(-64, -40 + r * 18 + k * 2.4); c.lineTo(64, -40 + r * 18 + k * 2.4); } c.stroke(); c.fillStyle = '#222'; for (let q = 0; q < 12; q++) { const y = -40 + r * 18 + Scenery.rnd(q + r * 20) * 9; c.beginPath(); c.arc(-58 + q * 11, y, 1.5, 0, TAU); c.fill(); c.fillRect(-57 + q * 11, y - 7, 0.7, 7); } } break;
      case 'karte': c.fillStyle = 'rgba(80,160,230,.75)'; c.beginPath(); c.arc(-20, 24, 13, 0, TAU); c.arc(-2, -26, 9, 0, TAU); c.fill(); c.strokeStyle = 'rgba(220,120,40,.9)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-60, 10); c.bezierCurveTo(-20, -20, 10, 26, 60, -6); c.stroke(); c.strokeStyle = 'rgba(90,120,60,.6)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-40, -40); c.lineTo(-10, 40); c.moveTo(10, -40); c.lineTo(-40, 34); c.stroke(); break;
      case 'tafel': c.fillStyle = 'rgba(255,255,255,.75)'; c.font = 'bold 9px sans-serif'; c.fillText('ABC', -34, 20); c.fillText('1+1=2', -30, -12); break;
      case 'plan': grid(5, 'rgba(255,255,255,.28)'); c.strokeStyle = 'rgba(255,255,255,.8)'; c.setLineDash([3, 2]); c.beginPath(); c.moveTo(-50, 14); c.lineTo(50, 0); c.arc(-20, 14, 7, 0, TAU); c.stroke(); c.setLineDash([]); break;
      case 'geschenk': c.fillStyle = '#ffd21f'; for (let r = 0; r < 12; r++) for (let q = 0; q < 12; q++) star(c, -60 + q * 11 + (r % 2) * 5, -42 + r * 8, 2.4); break;
      case 'code': c.fillStyle = '#39e67a'; c.font = '5px monospace'; for (let r = 0; r < 15; r++) c.fillText(['if(fly){', 'x=x+1;', '0110101', 'while(1)', 'print();'][r % 5] + ' 10110 01', -56, -38 + r * 6); break;
      case 'silber': case 'gold': { const g = c.createLinearGradient(-50, -30, 50, 40); [0, 0.2, 0.35, 0.5, 0.7, 0.85, 1].forEach((p, i) => g.addColorStop(p, i % 2 ? 'rgba(255,255,255,.75)' : 'rgba(80,60,20,.25)')); c.fillStyle = g; c.fillRect(-66, -52, 132, 106); break; }
      case 'holo': { const g = c.createLinearGradient(-60, -30, 60, 30); for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, `hsla(${(i * 50 + t * 60) % 360},90%,72%,.85)`); c.fillStyle = g; c.fillRect(-66, -52, 132, 106); break; }
    }
  }
  function star(c, x, y, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } c.closePath(); c.fill(); }
  function heart(c, x, y, r) { c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 1.6, y - r * 0.3, x - r * 0.6, y - r * 1.2, x, y - r * 0.35); c.bezierCurveTo(x + r * 0.6, y - r * 1.2, x + r * 1.6, y - r * 0.3, x, y + r); c.fill(); }
  function sticker(c, g, pts) {
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    switch (g.sticker) {
      case 'streifen': c.fillStyle = '#e5484d'; c.fillRect(x0, cy - 5, x1 - x0, 3); c.fillStyle = '#3a6ff7'; c.fillRect(x0, cy, x1 - x0, 3); break;
      case 'punkte': c.fillStyle = '#e5484d'; for (let x = x0 + 4, k = 0; x < x1; x += 9, k++) for (let y = y0 + 3 + (k % 2) * 4; y < y1; y += 8) { c.beginPath(); c.arc(x, y, 2.2, 0, TAU); c.fill(); } break;
      case 'sterne': c.fillStyle = '#ffb700'; c.strokeStyle = '#7a4a00'; c.lineWidth = 0.6; [[cx - 14, cy + 4, 4], [cx, cy, 6], [cx + 14, cy - 3, 3.4]].forEach(a => { star(c, ...a); c.stroke(); }); break;
      case 'herzen': c.fillStyle = '#ff3b6b'; [[cx - 13, cy + 3, 3.6], [cx, cy, 5], [cx + 13, cy - 3, 3]].forEach(a => heart(c, ...a)); break;
      case 'smiley': c.fillStyle = '#ffd21f'; c.strokeStyle = '#1b2433'; c.lineWidth = 1; c.beginPath(); c.arc(cx - 4, cy + 1, 7.5, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#1b2433'; c.fillRect(cx - 7, cy - 2, 1.8, 2.6); c.fillRect(cx - 3, cy - 2, 1.8, 2.6); c.beginPath(); c.arc(cx - 4, cy + 1.5, 4, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); break;
      case 'blitz': c.fillStyle = '#ffd21f'; c.strokeStyle = '#1b2433'; c.lineWidth = 0.9; path(c, [[cx + 18, cy - 5], [cx - 2, cy - 4], [cx + 2, cy + 1], [cx - 20, cy + 6], [cx + 2, cy + 6], [cx - 3, cy + 1]]); c.fill(); c.stroke(); break;
      case 'flammen': [['#ff4d1a', 0], ['#ffb02e', 8], ['#fff3a0', 15]].forEach(([k, d]) => { c.fillStyle = k; c.beginPath(); c.moveTo(x1, y0); for (let i = 0; i < 6; i++) { const y = y0 + (y1 - y0) * i / 5; c.lineTo(x1 - 26 - (i % 2 ? 26 : 4) + d * 1.4, y); } c.lineTo(x1, y1); c.fill(); }); break;
      case 'zeichnung': art(c, g.art, x0, y0, x1 - x0, y1 - y0); break;
    }
  }
  function art(c, a, x, y, w, h) { if (!a) return; const fw = w / GW, fh = h / GH; for (let i = 0; i < a.length; i++) { const k = parseInt(a[i], 16); if (k) { c.fillStyle = PAL[k]; c.fillRect(x + (i % GW) * fw, y + Math.floor(i / GW) * fh, fw + 0.3, fh + 0.3); } } }
  // drawPlane(ctx, x, y, g, { scale, rot, t, shadow })
  function drawPlane(c, x, y, g, o = {}) {
    g = Object.assign({}, DEFAULT, g || get());
    const t = o.t || 0, sp = o.plain ? null : special(g), k = (o.scale || 1) * (sp === 'riese' ? 1.7 : sp === 'zwerg' ? 0.55 : 1);
    const faces = FACES[g.model] ? FACES[g.model](o.still ? 0.3 : t) : FACES.pfeil();
    let base = baseColor(g);
    c.save(); c.translate(x, y); c.rotate(o.rot || 0); c.scale(k, k * (o.flip || 1)); c.lineJoin = 'round';
    if (sp === 'geist') c.globalAlpha *= 0.42 + 0.12 * Math.sin(t * 2);
    const disco = sp === 'disco' ? `hsl(${Math.floor(t * 160) % 360},90%,62%)` : null;
    for (const [pts, s, wing] of faces) {
      path(c, pts); c.fillStyle = disco || shaded(base, s); c.fill();
      c.save(); path(c, pts); c.clip();
      if (!disco) paperTex(c, g.paper, t);
      if (s < 0) { c.fillStyle = `rgba(0,0,0,${-s * 0.5})`; c.fillRect(-70, -70, 140, 150); }
      if (wing && g.sticker !== 'keine' && g.sticker !== 'hai') sticker(c, g, pts);
      c.restore();
      path(c, pts); c.lineWidth = 1.3; c.strokeStyle = 'rgba(25,32,48,.62)'; c.stroke();
    }
    if (g.sticker === 'hai') { c.fillStyle = '#fff'; c.strokeStyle = '#1b2433'; c.lineWidth = 1; c.beginPath(); c.arc(24, -3, 3.4, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#1b2433'; c.beginPath(); c.arc(25, -3, 1.6, 0, TAU); c.fill(); c.fillStyle = '#c9242b'; path(c, [[46, 2], [16, 4], [18, 12], [34, 9]]); c.fill(); c.stroke(); c.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { path(c, [[18 + i * 5.4, 4], [23 + i * 5.2, 3.6], [20.6 + i * 5.2, 7.4]]); c.fill(); } }
    if (g.model === 'untertasse') { c.fillStyle = `rgba(120,220,255,.7)`; c.beginPath(); c.arc(0, -16, 9, Math.PI, 0); c.fill(); for (let i = -2; i <= 2; i++) { c.fillStyle = Math.sin(t * 8 + i * 2) > 0 ? '#ffd21f' : '#ff5f5f'; c.beginPath(); c.arc(i * 17, 4, 2.4, 0, TAU); c.fill(); } }
    c.restore();
  }
  // Spur aus Punkten { x, y, a: Alter 0…1, i: Nummer, ch: Buchstabe }
  function drawTrail(c, pts, g, t) {
    let id = g.trail; if (special(g) === 'ikarus') id = 'federn';
    if (id === 'keine' || pts.length < 2) return;
    c.save(); c.lineCap = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle';
    if (id === 'strich') { c.strokeStyle = 'rgba(27,36,51,.55)'; c.lineWidth = 2.6; c.setLineDash([9, 9]); c.lineDashOffset = -pts[0].x; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 1.2; c.stroke(); c.restore(); return; }
    if (id === 'regenbogen') { ['#ff4d4d', '#ff9d2e', '#ffe14d', '#3ecf6a', '#3aa8ff', '#8b5cf6'].forEach((col, k) => { c.strokeStyle = col; c.lineWidth = 4; for (let i = 1; i < pts.length; i++) { c.globalAlpha = Math.max(0, 1 - pts[i].a); c.beginPath(); c.moveTo(pts[i - 1].x, pts[i - 1].y + (k - 2.5) * 3.8); c.lineTo(pts[i].x, pts[i].y + (k - 2.5) * 3.8); c.stroke(); } }); c.restore(); return; }
    for (const p of pts) {
      const n = p.i, s = Scenery.rnd(n), al = Math.max(0, 1 - p.a), dy = (s - 0.5) * 26 * p.a; c.globalAlpha = al;
      if (id === 'wolke') { c.fillStyle = '#fff'; c.globalAlpha = al * 0.75; c.beginPath(); c.arc(p.x, p.y, 3 + p.a * 11, 0, TAU); c.fill(); }
      else if (id === 'kreide') { c.fillStyle = '#fff'; for (let k = 0; k < 4; k++) c.fillRect(p.x + Scenery.rnd(n, k) * 9, p.y + (Scenery.rnd(n, k + 5) - 0.5) * (6 + 22 * p.a), 2, 2); }
      else if (n % 2) continue;
      else if (id === 'konfetti') { c.fillStyle = `hsl(${Math.floor(s * 360)},90%,60%)`; c.save(); c.translate(p.x, p.y + dy + p.a * 26); c.rotate(n + t * 5); c.fillRect(-4, -2, 8, 4); c.restore(); }
      else if (id === 'herzen') { c.fillStyle = s > 0.5 ? '#ff3b6b' : '#ff8fb1'; heart(c, p.x, p.y + dy - p.a * 12, 5); }
      else if (id === 'sterne') { c.fillStyle = s > 0.5 ? '#ffd21f' : '#fff3a0'; star(c, p.x, p.y + dy, 3 + 4 * (1 - p.a)); }
      else if (id === 'noten') { c.fillStyle = `hsl(${Math.floor(s * 360)},70%,42%)`; c.font = 'bold 19px sans-serif'; c.fillText(n % 4 ? '♪' : '♫', p.x, p.y + dy - p.a * 10); }
      else if (id === 'pixel') { c.fillStyle = ['#7dff6a', '#28e0ff', '#ff4fd8', '#ffe14d'][n % 4]; const z = 9 * (1 - p.a * 0.6); c.fillRect(Math.round((p.x - z / 2) / 4) * 4, Math.round((p.y + dy - z / 2) / 4) * 4, z, z); }
      else if (id === 'funken') { c.fillStyle = s > 0.5 ? '#fff6b0' : '#ff9d2e'; for (let k = 0; k < 3; k++) c.fillRect(p.x + (Scenery.rnd(n, k) - 0.5) * 12, p.y + (Scenery.rnd(n, k + 3) - 0.5) * 30 * p.a + p.a * p.a * 20, 2.6, 2.6); }
      else if (id === 'buchstaben') { c.fillStyle = '#1b2433'; c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3; c.font = 'bold 18px "Atkinson Hyperlegible", sans-serif'; const ch = p.ch || 'ASDFJKLÖ'[(n / 2) % 8]; c.strokeText(ch, p.x, p.y + dy); c.fillText(ch, p.x, p.y + dy); }
      else if (id === 'federn') { c.fillStyle = '#fff'; c.strokeStyle = '#9aa3af'; c.lineWidth = 1; c.save(); c.translate(p.x, p.y + p.a * 40); c.rotate(Math.sin(t * 3 + n) * 0.8); c.beginPath(); c.ellipse(0, 0, 8, 2.8, 0, 0, TAU); c.fill(); c.stroke(); c.restore(); }
    }
    c.restore();
  }

  // ---------- Werkstatt-Bildschirm ----------
  let cat = 'model', preview = null, raf = null, cx = null, cw = 0, ch = 0, brush = 3, cell = 0, painting = false;
  const cur = () => Object.assign(get(), preview || {});
  const lookup = (k, id) => LISTS[k].find(x => x.id === id);
  function tile(k, x) {
    const g = get(), own = owns(k, x.id), on = g[k] === x.id, pv = preview && preview[k] === x.id;
    const badge = on ? '<span class="gt-badge on">✓ dran</span>' : k === 'model' && !own ? `<span class="gt-badge lock">🔒 ${modelNeed(x)}</span>` : own ? '<span class="gt-badge own">✓ vorhanden</span>' : `<span class="gt-badge price">🪙 ${x.price}</span>`;
    const pic = k === 'color' ? `<i class="gt-sw" style="background:${x.c}"></i>` : `<canvas class="gt-cv" width="150" height="80" data-k="${k}" data-id="${x.id}" aria-hidden="true"></canvas>`;
    return `<button class="g-tile ${on ? 'on' : ''} ${pv ? 'pv' : ''} ${k === 'model' && !own ? 'locked' : ''}" data-k="${k}" data-id="${x.id}" aria-pressed="${on}">${pic}<b>${escapeHTML(x.label)}</b>${badge}</button>`;
  }
  function renderGrid() {
    const [, ic, name, sub] = CATS.find(x => x[0] === cat), box = $('h-grid');
    let h = `<h3>${ic} ${name} <small>${sub}</small></h3>`;
    if (cat === 'model') h += `<p class="muted">Modelle gibt es nur für geflogene Meter, nicht für Münzen. Dein weitester Flug: <b>${bestDist().toLocaleString('de-DE')} m</b>, insgesamt <b>${totalDist().toLocaleString('de-DE')} m</b>. Alle fliegen gleich gut.</p>`;
    if (cat === 'draw') {
      const g = get(), a = g.art || '0'.repeat(160);
      h += `<p class="muted" id="h-draw-help">Male mit der Maus. Ohne Maus: Pfeiltasten bewegen den Rahmen, die Leertaste malt. Dein Bild klebt sofort auf dem Flügel.</p>
        <div class="h-pal" role="radiogroup" aria-label="Farbe">${PAL.map((p, i) => `<button type="button" role="radio" aria-checked="${i === brush}" class="${i === brush ? 'sel' : ''}" data-br="${i}" title="${PALNAME[i]}" aria-label="${PALNAME[i]}" style="${p ? 'background:' + p : ''}">${p ? '' : '🧽'}</button>`).join('')}</div>
        <canvas id="h-draw" class="h-draw" width="480" height="300" tabindex="0" role="application" aria-label="Zeichenfläche, 16 mal 10 Felder" aria-describedby="h-draw-help"></canvas><span id="h-draw-pos" class="picker-info" role="status"></span>
        <div class="btn-row"><button class="btn primary small" id="h-art-use">${g.sticker === 'zeichnung' ? '✓ klebt auf dem Flügel' : 'Auf den Flügel kleben'}</button><button class="btn secondary small" id="h-art-rand">🎲 Muster würfeln</button><button class="btn ghost small" id="h-art-clear">Leeren</button></div>`;
      box.innerHTML = h; setupDraw(a); return;
    }
    if (cat === 'name') {
      h += `<label class="opt-title" for="h-name">Wie heißt dein Flieger? <span class="opt">(höchstens 14 Zeichen)</span></label><div class="btn-row"><input id="h-name" class="field" maxlength="14" autocomplete="off" value="${escapeHTML(get().name)}"><button class="btn secondary small" id="h-name-rand">🎲 Vorschlag</button></div><p class="muted">Manche Namen haben es in sich …</p>`;
      box.innerHTML = h;
      const inp = $('h-name'); inp.oninput = () => { set({ name: cleanName(inp.value) }); renderSide(); };
      inp.onchange = () => { const sp = special(get()); if (sp) Secrets.hit(sp); };
      $('h-name-rand').onclick = () => { inp.value = randomItem(['Wirbelwind', 'Luftikus', 'Falter', 'Windhund', 'Papperlapapp', 'Knick-Knack', 'Turbo-Blatt', 'Flitzi', 'Wolkenpost', 'Sausewind', 'Eselsohr', 'Heftseite 7']); set({ name: inp.value }); renderSide(); Sound.click(); };
      return;
    }
    box.innerHTML = h + `<div class="g-tiles ${cat === 'color' ? 'colors' : ''}">${LISTS[cat].map(x => tile(cat, x)).join('')}</div>`;
    box.querySelectorAll('canvas.gt-cv').forEach(cv => {
      const x = cv.getContext('2d'), k = cv.dataset.k, g = Object.assign(cur(), { [k]: cv.dataset.id, name: '' });
      const gr = x.createLinearGradient(0, 0, 0, 80); gr.addColorStop(0, '#8fcaf5'); gr.addColorStop(1, '#dff1ff'); x.fillStyle = gr; x.fillRect(0, 0, 150, 80);
      if (k === 'trail') drawTrail(x, fakeTrail(108, 40, 95, 0, 1), g, 1);
      drawPlane(x, k === 'trail' ? 116 : 75, 40, g, { scale: k === 'trail' ? 0.5 : 1.1, t: 1.3, plain: true });
    });
    box.querySelectorAll('.g-tile').forEach(b => b.onclick = () => pick(b.dataset.k, b.dataset.id));
  }
  function setupDraw(a0) {
    const cv = $('h-draw'), c = cv.getContext('2d'); let a = [...a0], fw = cv.width / GW, fh = cv.height / GH;
    const paint = () => { c.fillStyle = baseColor(get()); c.fillRect(0, 0, cv.width, cv.height); art(c, a.join(''), 0, 0, cv.width, cv.height); c.strokeStyle = 'rgba(80,90,110,.35)'; c.lineWidth = 1; for (let i = 0; i <= GW; i++) { c.beginPath(); c.moveTo(i * fw, 0); c.lineTo(i * fw, cv.height); c.stroke(); } for (let i = 0; i <= GH; i++) { c.beginPath(); c.moveTo(0, i * fh); c.lineTo(cv.width, i * fh); c.stroke(); } if (document.activeElement === cv) { c.strokeStyle = '#1b2433'; c.lineWidth = 5; c.strokeRect((cell % GW) * fw + 2, Math.floor(cell / GW) * fh + 2, fw - 4, fh - 4); c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect((cell % GW) * fw + 2, Math.floor(cell / GW) * fh + 2, fw - 4, fh - 4); } };
    const save = () => { set({ art: a.join(''), sticker: 'zeichnung' }); $('h-art-use').textContent = '✓ klebt auf dem Flügel'; }, put = i => { const v = brush.toString(16); if (a[i] !== v) { a[i] = v; save(); paint(); } };
    const at = e => { const r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * GW), y = Math.floor((e.clientY - r.top) / r.height * GH); return x < 0 || y < 0 || x >= GW || y >= GH ? -1 : y * GW + x; };
    cv.onpointerdown = e => { painting = true; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* nicht nötig */ } const i = at(e); if (i >= 0) { cell = i; put(i); } };
    cv.onpointermove = e => { if (!painting) return; const i = at(e); if (i >= 0) put(i); };
    cv.onpointerup = cv.onpointercancel = () => { painting = false; renderSide(); };
    cv.onfocus = cv.onblur = paint;
    cv.onkeydown = e => { const x = cell % GW, y = Math.floor(cell / GW), m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (m) { cell = Math.max(0, Math.min(GH - 1, y + m[1])) * GW + Math.max(0, Math.min(GW - 1, x + m[0])); } else if (e.key === ' ' || e.key === 'Enter') put(cell); else return; e.preventDefault(); $('h-draw-pos').textContent = `Spalte ${cell % GW + 1}, Zeile ${Math.floor(cell / GW) + 1}: ${PALNAME[parseInt(a[cell], 16)] === 'Radierer' ? 'leer' : PALNAME[parseInt(a[cell], 16)]}`; paint(); };
    document.querySelectorAll('#h-grid [data-br]').forEach(b => b.onclick = () => { brush = +b.dataset.br; document.querySelectorAll('#h-grid [data-br]').forEach(x => { x.classList.toggle('sel', x === b); x.setAttribute('aria-checked', x === b); }); });
    $('h-art-use').onclick = () => { set({ sticker: 'zeichnung', art: a.join('') }); $('h-art-use').textContent = '✓ klebt auf dem Flügel'; Sound.click(); renderSide(); };
    $('h-art-clear').onclick = () => { a = [...'0'.repeat(160)]; save(); set({ sticker: 'keine' }); paint(); renderSide(); };
    $('h-art-rand').onclick = () => { const p = shuffle([1, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, 3); for (let y = 0; y < GH; y++) for (let x = 0; x < GW / 2; x++) { const v = (Math.random() < 0.5 ? p[Math.floor(Math.random() * 3)] : 0).toString(16); a[y * GW + x] = v; a[y * GW + GW - 1 - x] = v; } save(); paint(); renderSide(); Sound.click(); };
    paint();
  }
  function pick(k, id) { preview = null; if (owns(k, id)) set({ [k]: id }); else preview = { [k]: id }; Sound.click(); renderGrid(); renderSide(); }
  function renderSide() {
    const g = get(), bal = Shop.balance(), box = $('h-action'); $('h-coins').textContent = bal;
    const val = { model: lookup('model', g.model).label, paper: lookup('paper', g.paper).label, color: lookup('color', g.color).label, sticker: lookup('sticker', g.sticker).label, trail: lookup('trail', g.trail).label, draw: g.art && /[^0]/.test(g.art) ? 'gemalt' : 'noch leer', name: g.name || 'ohne Namen' };
    $('h-cats').innerHTML = CATS.map(([id, ic, l]) => `<button class="g-cat ${id === cat ? 'sel' : ''}" data-c="${id}"${id === cat ? ' aria-current="true"' : ''}><span>${ic}</span><span><b>${l}</b><small>${escapeHTML(val[id])}</small></span></button>`).join('');
    $('h-cats').querySelectorAll('[data-c]').forEach(b => b.onclick = () => { cat = b.dataset.c; preview = null; Sound.click(); renderGrid(); renderSide(); });
    if (!preview) { box.innerHTML = '<span class="g-hint">Klick auf eine Kachel, dann siehst du sie sofort am Flieger.</span>'; return; }
    const [k, id] = Object.entries(preview)[0], x = lookup(k, id);
    if (k === 'model') box.innerHTML = `<b>${escapeHTML(x.label)}</b><span class="g-lock">🔒 Freigeschaltet ab ${modelNeed(x)} (bisher ${(x.total ? totalDist() : bestDist()).toLocaleString('de-DE')} m).</span><button class="btn ghost" id="h-undo">Zurück zu meinem Flieger</button>`;
    else box.innerHTML = `<b>${escapeHTML(x.label)}</b><span>🪙 ${x.price}</span><button class="btn primary" id="h-buy" ${bal >= x.price ? '' : 'disabled'}>${bal >= x.price ? 'Kaufen und benutzen' : `Noch ${x.price - bal} Münzen sammeln`}</button><button class="btn ghost" id="h-undo">Nicht kaufen</button>`;
    $('h-undo').onclick = () => { preview = null; renderGrid(); renderSide(); };
    if ($('h-buy')) $('h-buy').onclick = () => App.modal(`<h2>🛒 Kaufen?</h2><p><b>${escapeHTML(x.label)}</b> für <b>🪙 ${x.price}</b>?</p><p class="muted">Danach hast du noch 🪙 ${Shop.balance() - x.price}.</p>`,
      [{ label: 'Abbrechen', esc: true }, { label: 'Ja, kaufen!', cls: 'primary', fn: () => { if (Shop.buy(ITEMS.find(i => i.ref === KIND[k] + ':' + id))) { set({ [k]: id }); preview = null; renderGrid(); renderSide(); } } }]);
  }
  // Spur für Standbilder: eine geschwungene Linie nach links
  function fakeTrail(x, y, len, t, amp = 1) { const out = []; for (let i = 0; i <= 26; i++) { const a = i / 26; out.push({ x: x - a * len, y: y + Math.sin(a * 6 + t * 2) * 10 * a * amp, a, i: Math.floor(t * 12) - i + 1000 }); } return out; }
  let start = 0, tested = 0;
  function frame(now) {
    if (document.body.dataset.screen !== 'hangar') { raf = null; return; }
    const still = Settings.motionOff(), t = still ? 1 : (now - start) / 1000, g = cur(), fast = tested && now - tested < 3200;
    Scenery.draw(cx, cw, ch, 'wiese', { x: still ? 0 : t * 60, t });
    const px = cw * 0.55, py = ch * 0.45 + (still ? 0 : Math.sin(t * 1.3) * ch * 0.04), s = Math.min(cw / 190, ch / 110) * 0.95;
    let rot = still ? 0 : Math.sin(t * 1.3 + 1) * 0.06, ox = 0, oy = 0;
    if (fast && !still) { const p = (now - tested) / 3200, a = p * TAU; ox = Math.sin(a) * ch * 0.2; oy = -(1 - Math.cos(a)) * ch * 0.14; rot = -a; }
    drawTrail(cx, fakeTrail(px + ox - 20 * s, py + oy, px * 0.9, t, 1.5), g, t);
    drawPlane(cx, px + ox, py + oy, g, { scale: s, t, rot });
    if (still) { raf = setTimeout(() => { raf = requestAnimationFrame(frame); }, 200); return; }
    raf = requestAnimationFrame(frame);
  }
  function enter() {
    preview = null;
    const cv = $('h-canvas'), dpr = Math.min(2, window.devicePixelRatio || 1), r = cv.getBoundingClientRect(); cw = r.width || 520; ch = r.height || 380;
    cv.width = cw * dpr; cv.height = ch * dpr; cx = cv.getContext('2d'); cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!start) start = performance.now();
    renderSide(); renderGrid(); if (!raf) raf = requestAnimationFrame(frame);
  }
  // Reiter im Münz-Shop: Auswahl zeigen, gekauft wird in der Werkstatt (dort sieht man alles sofort am Flieger)
  function shop(box) {
    const groups = [['paper', '📄 Papier'], ['trail', '💫 Spuren'], ['sticker', '⭐ Sticker'], ['color', '🎨 Farben']];
    box.innerHTML = `<div class="panel gar-shop"><p>Such dir etwas aus: In der <b>Werkstatt</b> siehst du es sofort an deinem Flieger und kannst es dann kaufen. Neue Modelle gibt es nicht für Münzen, die schaltest du mit geflogenen Metern frei.</p><button class="btn primary" data-open>✈️ Zur Flieger-Werkstatt</button></div>` +
      groups.map(([k, l]) => `<h4 class="shop-group">${l}</h4><div class="shop-grid">${LISTS[k].filter(x => x.price > 0).map(x => `<button class="shop-card h-shop${owns(k, x.id) ? ' owned' : ''}" data-k="${k}" data-id="${x.id}"><canvas width="200" height="100" aria-hidden="true"></canvas><b>${escapeHTML(x.label)}</b><span class="pill">${owns(k, x.id) ? '✓ gekauft' : '🪙 ' + x.price}</span></button>`).join('')}</div>`).join('');
    box.querySelector('[data-open]').onclick = () => App.show('hangar');
    box.querySelectorAll('.h-shop').forEach(b => {
      const x = b.querySelector('canvas').getContext('2d'), k = b.dataset.k, g = Object.assign(get(), { [k]: b.dataset.id, name: '' });
      const gr = x.createLinearGradient(0, 0, 0, 100); gr.addColorStop(0, '#8fcaf5'); gr.addColorStop(1, '#dff1ff'); x.fillStyle = gr; x.fillRect(0, 0, 200, 100);
      if (k === 'trail') drawTrail(x, fakeTrail(140, 50, 130, 0, 1), g, 1);
      drawPlane(x, k === 'trail' ? 152 : 100, 50, g, { scale: k === 'trail' ? 0.65 : 1.35, t: 1.3, plain: true });
      b.onclick = () => { App.show('hangar'); cat = k; pick(k, b.dataset.id); };
    });
  }
  function init() {
    App.onEnter('hangar', enter);
    $('h-test').onclick = () => { tested = performance.now(); Sound.click(); };
    $('h-fly').onclick = () => Games.open('flight');
    window.addEventListener('resize', () => { if (document.body.dataset.screen === 'hangar') enter(); });
  }
  // Kleine Vorschau im Profil
  function render() {
    const box = $('prof-hangar'); if (!box) return; const g = get();
    box.innerHTML = `<div class="gar-teaser"><canvas id="han-mini" width="300" height="110" aria-hidden="true"></canvas><div><b>${escapeHTML(g.name || lookup('model', g.model).label)}</b><small>${escapeHTML(lookup('paper', g.paper).label)} · ${totalDist().toLocaleString('de-DE')} m geflogen</small><button class="btn primary" data-go4>✈️ Zur Werkstatt</button></div></div>`;
    const x = $('han-mini').getContext('2d'); if (x.roundRect) { x.beginPath(); x.roundRect(0, 0, 300, 110, 12); x.clip(); } Scenery.draw(x, 300, 110, 'wiese', { x: 60, t: 1 }); drawTrail(x, fakeTrail(150, 48, 140, 1, 1), g, 1); drawPlane(x, 185, 46, g, { scale: 1.1, t: 1 });
    box.querySelector('[data-go4]').onclick = () => App.show('hangar');
  }
  return { MODELS, PAPERS, COLORS, STICKERS, TRAILS, ITEMS, get, set, special, drawPlane, drawTrail, fakeTrail, bestDist, totalDist, modelOk, modelNeed, cleanName, cleanArt, init, render, shop };
})();
