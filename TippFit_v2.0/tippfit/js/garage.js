// =====================================================================
// GARAGE / SHOWROOM (Tipp-Rennen)
// Eigener Bildschirm mit drei Bereichen:
//   links  – Kategorien (Auto, Hauptfarbe, Zweitfarbe, Anbauteile, Muster, Flammen, Startnummer)
//   Mitte  – Showroom: das Auto von oben auf einer beleuchteten Drehscheibe, jede Änderung sofort sichtbar,
//            „Testen“ (das Auto fährt mit Flammen ein Stück) und Kaufen/Ausrüsten
//   rechts – Kachel-Raster der Kategorie (Preis 🪙, Schloss, Häkchen)
// Ein Klick auf eine Kachel zeigt sie nur zur Probe – gekauft wird erst mit dem Knopf.
// Autos gibt es nur für Tempo (beste Anschläge/Min aus Tempo-Test oder Tipp-Rennen), alles andere für Münzen.
// Preise und Schwellen können unten angepasst werden.
// =====================================================================

const Garage = (() => {
  const $ = id => document.getElementById(id);
  const FONT = '"Atkinson Hyperlegible", "Segoe UI", sans-serif';

  // ---------- Kataloge ----------
  const BODIES = [
    { id: 'kompakt',   label: 'Flitzer',            icon: '🚗', apm: 0 },
    { id: 'schulbus',  label: 'Schulbus',           icon: '🚌', apm: 40 },
    { id: 'sport',     label: 'Sportwagen',         icon: '🏎️', apm: 70 },
    { id: 'gelaende',  label: 'Geländewagen',       icon: '🚙', apm: 90 },
    { id: 'rallye',    label: 'Rallye-Auto',        icon: '🏁', apm: 110 },
    { id: 'pixel',     label: 'Pixel-Car',          icon: '👾', apm: 125 },
    { id: 'rennwagen', label: 'Rennwagen',          icon: '🏎️', apm: 140 },
    { id: 'hover',     label: 'Zukunfts-Hovercraft', icon: '🛸', apm: 160 },
    { id: 'f1',        label: 'Formel 1',           icon: '🏆', apm: 180 },
    { id: 'hyper',     label: 'Hypercar (Le Mans)', icon: '🏁', apm: 205 },
    { id: 'rakete',    label: 'Raketenauto',        icon: '🚀', apm: 230 }
  ];
  const COLORS = [
    { id: 'blau', label: 'Blau', c: '#3a6ff7', price: 0, fin: 'gloss' },
    { id: 'rot', label: 'Rot', c: '#e5484d', price: 0, fin: 'gloss' },
    { id: 'weiss', label: 'Weiß', c: '#f4f6fa', price: 0, fin: 'gloss' },
    { id: 'schwarz', label: 'Schwarz', c: '#22262e', price: 0, fin: 'gloss' },
    { id: 'gelb', label: 'Gelb', c: '#ffd21f', price: 10, fin: 'gloss' },
    { id: 'orange', label: 'Orange', c: '#ff8a1f', price: 10, fin: 'gloss' },
    { id: 'gruen', label: 'Grün', c: '#22b35e', price: 10, fin: 'gloss' },
    { id: 'tuerkis', label: 'Türkis', c: '#14c2c2', price: 15, fin: 'gloss' },
    { id: 'lila', label: 'Lila', c: '#8b5cf6', price: 15, fin: 'gloss' },
    { id: 'pink', label: 'Pink', c: '#ff5ec4', price: 15, fin: 'gloss' },
    { id: 'mattschwarz', label: 'Mattschwarz', c: '#2c2f35', price: 20, fin: 'matt' },
    { id: 'mattgrau', label: 'Mattgrau', c: '#6f7682', price: 20, fin: 'matt' },
    { id: 'oliv', label: 'Olivgrün matt', c: '#5f6b3a', price: 20, fin: 'matt' },
    { id: 'sand', label: 'Sand matt', c: '#c9b28a', price: 20, fin: 'matt' },
    { id: 'silber', label: 'Silber', c: '#b8c2cf', price: 30, fin: 'metal' },
    { id: 'bronze', label: 'Bronze', c: '#b0753a', price: 35, fin: 'metal' },
    { id: 'kupfer', label: 'Kupfer', c: '#c8673e', price: 35, fin: 'metal' },
    { id: 'eisblau', label: 'Eisblau metallic', c: '#7fb8e6', price: 40, fin: 'metal' },
    { id: 'gold', label: 'Gold', c: '#e2b33c', price: 50, fin: 'metal' },
    { id: 'neongruen', label: 'Neongrün', c: '#39ff6a', price: 45, fin: 'neon' },
    { id: 'neonpink', label: 'Neonpink', c: '#ff2bd6', price: 45, fin: 'neon' },
    { id: 'neonorange', label: 'Neonorange', c: '#ff7a00', price: 45, fin: 'neon' },
    { id: 'neoncyan', label: 'Neoncyan', c: '#00e5ff', price: 45, fin: 'neon' },
    { id: 'regenbogen', label: 'Regenbogen', c: '#ff5ec4', price: 80, fin: 'rainbow' },
    { id: 'chamaeleon', label: 'Chamäleon (wechselt)', c: '#22b3a0', price: 100, fin: 'chameleon' }
  ];
  const FIN_NAME = { gloss: 'Glänzend', matt: 'Matt', metal: 'Metallic', neon: 'Neon', rainbow: 'Spezial', chameleon: 'Spezial' };
  const PARTS = [
    { id: 'keine', label: 'keine Anbauteile', price: 0 },
    { id: 'spoiler', label: 'Heckspoiler', price: 25 },
    { id: 'schweller', label: 'Seitenschweller', price: 25 },
    { id: 'flossen', label: 'Rückenflossen', price: 30 },
    { id: 'kotfluegel', label: 'Kotflügel-Akzente', price: 20 },
    { id: 'komplett', label: 'Rennpaket (alles)', price: 80 }
  ];
  const PATTERNS = [
    { id: 'keins', label: 'einfarbig', price: 0 },
    { id: 'streifen', label: 'Rennstreifen', price: 20 },
    { id: 'doppel', label: 'Doppelstreifen', price: 30 },
    { id: 'seite', label: 'Seitenstreifen', price: 25 },
    { id: 'karo', label: 'Zielflagge', price: 40 },
    { id: 'kreide', label: 'Kreide (Schul-Look)', price: 40 },
    { id: 'sterne', label: 'Sterne', price: 45 },
    { id: 'tarn', label: 'Tarnfleck', price: 45 },
    { id: 'blitz', label: 'Blitz', price: 50 },
    { id: 'schaltkreis', label: 'Schaltkreise', price: 55 },
    { id: 'flammen', label: 'Flammen auf der Haube', price: 60 }
  ];
  const FLAMES = [
    { id: 'keine', label: 'keine', price: 0 },
    { id: 'normal', label: 'Feuer', price: 25, c: ['#fff3a0', '#ffb02e', '#ff4d1a'] },
    { id: 'blau', label: 'Nitro (blau)', price: 40, c: ['#e8fbff', '#5ad1ff', '#2b5cff'] },
    { id: 'gruen', label: 'Giftgrün', price: 45, c: ['#f0ffe0', '#7cff6b', '#14a84a'] },
    { id: 'lila', label: 'Lila', price: 50, c: ['#ffe8ff', '#d27bff', '#7a2bff'] },
    { id: 'blasen', label: 'Wasserblasen', price: 55, kind: 'bubbles' },
    { id: 'pixel', label: 'Pixel-Rauch', price: 60, kind: 'pixel' },
    { id: 'funken', label: 'Magische Funken', price: 70, c: ['#ffffff', '#ffe14d', '#ff8a1f'], sparks: true },
    { id: 'sterne', label: 'Glitzer-Sterne', price: 75, kind: 'stars' },
    { id: 'regenbogen', label: 'Regenbogen', price: 90, rainbow: true }
  ];
  const NUMFONTS = [
    { id: 'block', label: 'Blockschrift', price: 0 },
    { id: 'comic', label: 'Comic', price: 20 },
    { id: 'pixel', label: 'Pixel-Ziffern', price: 25 },
    { id: 'neon', label: 'Neon', price: 30 }
  ];
  const DEFAULT = { body: 'kompakt', c1: 'blau', c2: 'weiss', parts: 'keine', pattern: 'keins', num: 7, numFont: 'block', flame: 'keine' };
  const CATS = [
    { id: 'body', icon: '🚗', label: 'Auto', sub: 'Modell' },
    { id: 'c1', icon: '🎨', label: 'Hauptfarbe', sub: 'Lackierung' },
    { id: 'c2', icon: '🦅', label: 'Zweitfarbe', sub: 'Flügel, Muster, Anbauteile' },
    { id: 'parts', icon: '🔧', label: 'Anbauteile', sub: 'Spoiler, Schweller, Flossen' },
    { id: 'pattern', icon: '✨', label: 'Muster', sub: 'Aufkleber' },
    { id: 'flame', icon: '🔥', label: 'Auspuff', sub: 'Flammen beim Tippen' },
    { id: 'num', icon: '🔢', label: 'Startnummer', sub: 'Zahl und Schrift' }
  ];

  // ---------- Shop-Artikel (zählen zum Kontostand, werden beim Sichern mitgenommen) ----------
  const item = (kind, it) => ({ id: `ga-${kind}-${it.id}`, type: 'garage', ref: kind + ':' + it.id, label: it.label, price: it.price });
  const ITEMS = [...COLORS.map(c => item('farbe', c)), ...PATTERNS.map(p => item('muster', p)), ...FLAMES.map(f => item('flamme', f)),
    ...PARTS.map(p => item('teile', p)), ...NUMFONTS.map(n => item('schrift', n))].filter(i => i.price > 0);
  if (typeof Shop !== 'undefined') Shop.ITEMS.push(...ITEMS);

  function bestApm() { return Math.max(History.best('speed', 'apm') || 0, History.best('race', 'apm') || 0); }
  function owns(kind, id) { const it = ITEMS.find(i => i.ref === kind + ':' + id); return !it || Shop.owns(it); }
  const bodyOk = b => bestApm() >= b.apm;
  function get() {
    const g = Object.assign({}, DEFAULT, Store.get('garage', {}));
    const b = BODIES.find(x => x.id === g.body); if (!b || !bodyOk(b)) g.body = DEFAULT.body;
    // unbekannte Werte (z. B. aus einer fremden Datei) auf den Standard zurücksetzen
    const ok = (list, kind, id) => list.some(x => x.id === id) && owns(kind, id);
    if (!ok(COLORS, 'farbe', g.c1)) g.c1 = DEFAULT.c1;
    if (!ok(COLORS, 'farbe', g.c2)) g.c2 = DEFAULT.c2;
    if (!ok(PATTERNS, 'muster', g.pattern)) g.pattern = DEFAULT.pattern;
    if (!ok(FLAMES, 'flamme', g.flame)) g.flame = DEFAULT.flame;
    if (!ok(PARTS, 'teile', g.parts)) g.parts = DEFAULT.parts;
    if (!ok(NUMFONTS, 'schrift', g.numFont)) g.numFont = DEFAULT.numFont;
    if (!(Number.isInteger(+g.num) && +g.num >= 0 && +g.num <= 99) && g.num !== '') g.num = DEFAULT.num;
    return g;
  }
  function set(patch) { Store.set('garage', Object.assign({}, Store.get('garage', {}), patch)); }

  // ---------- Zeichnen (Draufsicht, Fahrtrichtung rechts) ----------
  function shade(hex, amt) { const n = parseInt(hex.slice(1), 16), c = v => Math.max(0, Math.min(255, v + amt)); return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`; }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }
  const colorObj = id => COLORS.find(k => k.id === id) || COLORS[0];
  function paint(ctx, id, x0, x1, t) {
    const c = colorObj(id);
    if (c.fin === 'rainbow') { const g = ctx.createLinearGradient(x0, 0, x1, 0); ['#ff4d4d', '#ffb02e', '#ffe14d', '#3ecf6a', '#3aa8ff', '#8b5cf6'].forEach((col, i, a) => g.addColorStop(i / (a.length - 1), col)); return g; }
    if (c.fin === 'chameleon') return `hsl(${(t * 40) % 360},70%,48%)`;
    if (c.fin === 'metal') { const g = ctx.createLinearGradient(x0, -16, x0 + 26, 16); g.addColorStop(0, shade(c.c, 60)); g.addColorStop(0.45, c.c); g.addColorStop(0.55, shade(c.c, 75)); g.addColorStop(1, shade(c.c, -55)); return g; }
    return c.c;
  }
  const BODY_LEN = { schulbus: 42, gelaende: 34, hover: 36, pixel: 32, kompakt: 31, sport: 37, rallye: 31, rennwagen: 43, f1: 41, rakete: 47, hyper: 46 };
  function bodyPath(ctx, body) {
    ctx.beginPath();
    switch (body) {
      case 'sport': ctx.moveTo(-32, -11); ctx.quadraticCurveTo(-34, 0, -32, 11); ctx.lineTo(18, 12); ctx.quadraticCurveTo(37, 8, 37, 0); ctx.quadraticCurveTo(37, -8, 18, -12); ctx.closePath(); break;
      case 'rallye': rr(ctx, -30, -13, 61, 26, 6); break;
      case 'gelaende': rr(ctx, -31, -15, 64, 30, 5); break;
      case 'schulbus': rr(ctx, -42, -15, 84, 30, 6); break;
      case 'hover': ctx.ellipse(0, 0, 36, 15, 0, 0, Math.PI * 2); break;
      case 'pixel': [[-28, -12, 56, 24], [28, -8, 4, 16], [-32, -8, 4, 16]].forEach(([x, y, w, h]) => ctx.rect(x, y, w, h)); break;
      case 'rennwagen': ctx.moveTo(-34, -10); ctx.lineTo(-34, 10); ctx.lineTo(10, 11); ctx.quadraticCurveTo(40, 6, 43, 0); ctx.quadraticCurveTo(40, -6, 10, -11); ctx.closePath(); break;
      case 'f1': ctx.moveTo(-34, -6); ctx.lineTo(-34, 6); ctx.lineTo(-10, 8); ctx.lineTo(14, 5); ctx.lineTo(41, 3); ctx.lineTo(41, -3); ctx.lineTo(14, -5); ctx.lineTo(-10, -8); ctx.closePath(); break;
      case 'hyper': ctx.moveTo(-36, -13); ctx.lineTo(-36, 13); ctx.lineTo(-6, 14); ctx.quadraticCurveTo(14, 15.5, 24, 13); ctx.quadraticCurveTo(44, 9, 46, 0); ctx.quadraticCurveTo(44, -9, 24, -13); ctx.quadraticCurveTo(14, -15.5, -6, -14); ctx.closePath(); break;
      case 'rakete': ctx.moveTo(-34, -9); ctx.lineTo(-34, 9); ctx.lineTo(6, 11); ctx.quadraticCurveTo(34, 9, 47, 0); ctx.quadraticCurveTo(34, -9, 6, -11); ctx.closePath(); break;
      default: rr(ctx, -30, -12, 61, 24, 8);
    }
  }
  const backOf = body => ({ schulbus: -42, gelaende: -35, hover: -34, pixel: -32, f1: -34, rennwagen: -34, rakete: -34, sport: -33, hyper: -40 })[body] || -30;
  function wheels(ctx, body, t, col) {
    ctx.fillStyle = col || '#15181d';
    if (body === 'hover') {   // Schwebe-Ring statt Rädern
      ctx.save(); ctx.shadowColor = '#5ad1ff'; ctx.shadowBlur = 16; ctx.strokeStyle = `rgba(90,209,255,${0.55 + 0.25 * Math.sin(t * 6)})`; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(0, 0, 39, 18, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); return;
    }
    if (body === 'f1') {
      ctx.strokeStyle = col || '#2a2f38'; ctx.lineWidth = 2;
      [[-24, -14], [-24, 14], [24, -12], [24, 12]].forEach(([wx, wy]) => { ctx.beginPath(); ctx.moveTo(wx, 0); ctx.lineTo(wx, wy); ctx.stroke(); });
      [[-30, -19, 13, 9], [-30, 10, 13, 9], [19, -16, 11, 7], [19, 9, 11, 7]].forEach(([wx, wy, w, h]) => { rr(ctx, wx, wy, w, h, 2); ctx.fill(); });
      return;
    }
    if (body === 'pixel') { [[-22, -16], [-22, 12], [12, -16], [12, 12]].forEach(([x, y]) => ctx.fillRect(x, y, 12, 4)); return; }
    const W = { schulbus: [[-32, -17], [-32, 13], [22, -17], [22, 13]], gelaende: [[-24, -18], [-24, 13], [14, -18], [14, 13]], rakete: [[-26, -15], [-26, 11], [14, -15], [14, 11]], hyper: [[-28, -16.5], [-28, 12.5], [16, -16.5], [16, 12.5]] }[body]
      || [[-22, -15], [-22, 11], [12, -15], [12, 11]];
    const big = body === 'rallye' || body === 'gelaende' || body === 'schulbus' || body === 'hyper';
    W.forEach(([wx, wy]) => { rr(ctx, wx, wy, big ? 14 : 11, big ? 5 : 4.5, 1.5); ctx.fill(); });
  }
  function seeded(n) { let s = n * 9301 + 7; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }
  function decor(ctx, g, t) {
    const c2 = paint(ctx, g.c2, -40, 46, t);
    ctx.fillStyle = c2; ctx.strokeStyle = c2;
    switch (g.pattern) {
      case 'streifen': ctx.fillRect(-46, -3.5, 96, 7); break;
      case 'doppel': ctx.fillRect(-46, -7, 96, 4); ctx.fillRect(-46, 3, 96, 4); break;
      case 'seite': ctx.fillRect(-46, -13, 96, 3.5); ctx.fillRect(-46, 9.5, 96, 3.5); break;
      case 'karo': for (let x = -44, i = 0; x < 50; x += 5, i++) for (let y = -16, j = 0; y < 16; y += 5, j++) if ((i + j) % 2) ctx.fillRect(x, y, 5, 5); break;
      case 'sterne': [[-22, -6], [-8, 6], [8, -5], [24, 4], [-30, 5], [34, -3]].forEach(([x, y]) => star(ctx, x, y, 4)); break;
      case 'blitz': ctx.beginPath(); ctx.moveTo(-36, -2); ctx.lineTo(-8, -7); ctx.lineTo(-10, 0); ctx.lineTo(32, -2); ctx.lineTo(2, 5); ctx.lineTo(4, 0); ctx.closePath(); ctx.fill(); break;
      case 'flammen':
        ctx.beginPath(); ctx.moveTo(44, -2);
        for (let k = 0; k < 5; k++) { const x = 34 - k * 12; ctx.quadraticCurveTo(x - 2, -13 + (k % 2) * 3, x - 8, -4 - (k % 2) * 4); }
        ctx.lineTo(-28, 0);
        for (let k = 4; k >= 0; k--) { const x = 34 - k * 12; ctx.quadraticCurveTo(x - 6, 4 + (k % 2) * 4, x, 13 - (k % 2) * 3); }
        ctx.closePath(); ctx.fill(); break;
      case 'tarn': {
        const r = seeded(5);
        for (let k = 0; k < 16; k++) {
          ctx.fillStyle = k % 2 ? c2 : shade(colorObj(g.c1).c, -45);
          ctx.beginPath(); ctx.ellipse(-42 + r() * 88, -14 + r() * 28, 4 + r() * 6, 3 + r() * 4, r() * 3, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }
      case 'schaltkreis': {
        ctx.lineWidth = 1.4; const r = seeded(11);
        for (let k = 0; k < 9; k++) {
          let x = -40 + r() * 20, y = -12 + r() * 24;
          ctx.beginPath(); ctx.moveTo(x, y);
          for (let j = 0; j < 3; j++) { if (j % 2) y += (r() - 0.5) * 12; else x += 10 + r() * 18; ctx.lineTo(x, y); }
          ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, 1.8, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }
      case 'kreide': {
        ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.3; ctx.setLineDash([3, 1.5]);
        ctx.beginPath(); for (let x = -36; x < 36; x += 6) ctx.lineTo(x, Math.sin(x / 4) * 3 - 8); ctx.stroke();
        ctx.beginPath(); ctx.arc(14, 6, 4, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-20, 3); ctx.lineTo(-12, 11); ctx.moveTo(-12, 3); ctx.lineTo(-20, 11); ctx.stroke();
        ctx.font = `bold 8px "Comic Sans MS", cursive`; ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillText('abc', 22, -2);
        ctx.setLineDash([]); break;
      }
    }
  }
  function star(ctx, x, y, r) { ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } ctx.closePath(); ctx.fill(); }
  function partsDraw(ctx, g, t, front) {
    const p = g.parts === 'komplett' ? ['spoiler', 'schweller', 'flossen', 'kotfluegel'] : [g.parts];
    const c2 = paint(ctx, g.c2, -40, 40, t), body = g.body, back = backOf(body), L = BODY_LEN[body] || 31;
    ctx.fillStyle = c2;
    if (!front) {
      if (p.includes('spoiler') && body !== 'f1' && body !== 'rennwagen') { rr(ctx, back - 6, -17, 6, 34, 2); ctx.fill(); ctx.fillStyle = '#15181d'; ctx.fillRect(back - 1, -8, 3, 3); ctx.fillRect(back - 1, 5, 3, 3); ctx.fillStyle = c2; }
      if (p.includes('schweller') && body !== 'hover') { rr(ctx, -L * 0.55, -16.5, L * 1.1, 3.5, 1.5); ctx.fill(); rr(ctx, -L * 0.55, 13, L * 1.1, 3.5, 1.5); ctx.fill(); }
    } else {
      if (p.includes('flossen')) [[-1], [1]].forEach(([d]) => { ctx.beginPath(); ctx.moveTo(back + 2, d * 4); ctx.lineTo(back + 16, d * 4); ctx.lineTo(back + 3, d * 9); ctx.closePath(); ctx.fill(); });
      if (p.includes('kotfluegel') && body !== 'hover' && body !== 'f1') {
        ctx.lineWidth = 2.5; ctx.strokeStyle = c2;
        [[-L * 0.55, -1], [-L * 0.55, 1], [L * 0.45, -1], [L * 0.45, 1]].forEach(([x, d]) => { ctx.beginPath(); ctx.arc(x + 5, d * 14, 7, d > 0 ? Math.PI * 1.1 : Math.PI * 0.1, d > 0 ? Math.PI * 1.9 : Math.PI * 0.9); ctx.stroke(); });
      }
    }
  }
  const DIG = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001111' };
  // Die Startnummer wird einmal scharf in ein kleines Bild gezeichnet und dann nur noch gedreht.
  // So „springt“ die Schrift beim Drehen nicht (Text direkt auf gedrehter Leinwand ändert ständig die Größe).
  const numCache = new Map();
  const NUM_PX = 6, NUM_BOX = 17;
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { numCache.clear(); busImg = null; });
  function number(ctx, g, t) {
    if (g.num === '' || g.num == null) return;
    const txt = String(g.num), body = g.body;
    const x = { f1: 22, rennwagen: -16, rakete: -14, schulbus: -2, hover: -6, hyper: 27 }[body] ?? -6, sz = body === 'f1' ? 0.7 : body === 'hyper' ? 0.72 : 1;
    const key = [txt, g.numFont, g.c2].join('|');
    let img = numCache.get(key);
    if (!img) {
      img = document.createElement('canvas'); img.width = img.height = NUM_BOX * 2 * NUM_PX;
      const c = img.getContext('2d'); c.setTransform(NUM_PX, 0, 0, NUM_PX, NUM_BOX * NUM_PX, NUM_BOX * NUM_PX);
      numberShape(c, g, txt);
      if (numCache.size > 60) numCache.clear();
      numCache.set(key, img);
    }
    ctx.save(); ctx.translate(x, 0); ctx.scale(sz, sz);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, -NUM_BOX, -NUM_BOX, NUM_BOX * 2, NUM_BOX * 2);
    ctx.restore();
  }
  function numberShape(ctx, g, txt) {
    ctx.save();
    const f = g.numFont;
    if (f === 'comic') {
      ctx.rotate(-0.12); ctx.fillStyle = '#ffe14d'; star(ctx, 0, 0, 11); ctx.lineWidth = 1.2; ctx.strokeStyle = '#1b2433'; ctx.stroke();
      ctx.font = `900 11px "Comic Sans MS", ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 2.4; ctx.strokeStyle = '#1b2433'; ctx.strokeText(txt, 0, 0.5); ctx.fillStyle = '#ff4d4d'; ctx.fillText(txt, 0, 0.5);
    } else if (f === 'pixel') {
      ctx.fillStyle = '#ffffff'; ctx.fillRect(-10, -7, 20, 14);
      ctx.fillStyle = '#1b2433'; const px = 1.6, w = txt.length * 4 * px - px;
      [...txt].forEach((d, i) => [...DIG[d]].forEach((b, j) => { if (b === '1') ctx.fillRect(-w / 2 + i * 4 * px + (j % 3) * px, -4 + Math.floor(j / 3) * px, px, px); }));
    } else if (f === 'neon') {
      ctx.fillStyle = '#0b0620'; rr(ctx, -10, -7.5, 20, 15, 4); ctx.fill();
      const nc = colorObj(g.c2).fin === 'neon' ? colorObj(g.c2).c : '#00e5ff';
      ctx.shadowColor = nc; ctx.shadowBlur = 8 * NUM_PX; ctx.strokeStyle = nc; ctx.lineWidth = 1.3;
      ctx.font = `bold 11px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeText(txt, 0, 0.5); ctx.shadowBlur = 0;
    } else {
      ctx.fillStyle = '#ffffff'; rr(ctx, -9.5, -7.5, 19, 15, 3); ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = '#1b2433'; ctx.stroke();
      ctx.fillStyle = '#1b2433'; ctx.font = `900 11px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, 0, 0.8);
    }
    ctx.restore();
  }
  let busImg = null;
  function busSign() {
    if (busImg) return busImg;
    busImg = document.createElement('canvas'); busImg.width = 26 * 8; busImg.height = 7 * 8;
    const c = busImg.getContext('2d'); c.scale(8, 8); c.fillStyle = '#15181d'; c.font = `bold 5px ${FONT}`; c.textBaseline = 'middle'; c.fillText('SCHULE', 1, 3.7);
    return busImg;
  }
  function flame(ctx, g, power, t) {
    const f = FLAMES.find(k => k.id === g.flame);
    if (!f || !f.price || power <= 0.02) return;
    const body = g.body, back = backOf(body) - (g.parts === 'spoiler' || g.parts === 'komplett' ? 5 : 0);
    const len = (16 + 26 * power) * (0.85 + 0.15 * Math.sin(t * 40));
    const ys = body === 'rakete' || body === 'hover' ? [-4, 4] : body === 'hyper' ? [-5, 5] : body === 'f1' || body === 'pixel' ? [0] : body === 'schulbus' ? [9] : [-6, 6];
    ys.forEach((y, n) => {
      if (f.kind) {
        for (let k = 0; k < 7; k++) {
          const p = (t * (f.kind === 'pixel' ? 1.4 : 2.2) + k / 7 + n * 0.13) % 1, x = back - p * len * 1.4, yy = y + Math.sin(k * 5 + t * 6 + n) * 6 * p;
          ctx.globalAlpha = (1 - p) * Math.min(1, power * 1.5);
          if (f.kind === 'bubbles') { ctx.strokeStyle = '#9fe0ff'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, yy, 1.5 + p * 4, 0, Math.PI * 2); ctx.stroke(); }
          else if (f.kind === 'pixel') { const sz = 3 + p * 7; ctx.fillStyle = k % 2 ? '#9aa3af' : '#d6dbe2'; ctx.fillRect(Math.round(x - sz / 2), Math.round(yy - sz / 2), Math.round(sz), Math.round(sz)); }
          else { ctx.fillStyle = ['#fff6b0', '#ffd1f2', '#c9f3ff'][k % 3]; star(ctx, x, yy, 1.5 + (1 - p) * 3); }
        }
        ctx.globalAlpha = 1;
        return;
      }
      const cols = f.rainbow ? [['#ffffff', '#ffe14d', '#ff4d4d'], ['#ffffff', '#3aa8ff', '#8b5cf6']][(n + Math.floor(t * 8)) % 2] : f.c;
      const gr = ctx.createLinearGradient(back, 0, back - len, 0);
      gr.addColorStop(0, cols[0]); gr.addColorStop(0.35, cols[1]); gr.addColorStop(1, cols[2] + '00');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.moveTo(back, y - 4);
      ctx.quadraticCurveTo(back - len * 0.6, y - 6 * (0.8 + Math.sin(t * 33 + n) * 0.3), back - len, y);
      ctx.quadraticCurveTo(back - len * 0.6, y + 6 * (0.8 + Math.cos(t * 29 + n) * 0.3), back, y + 4);
      ctx.closePath(); ctx.fill();
      if (f.sparks) { ctx.fillStyle = '#fff6b0'; for (let k = 0; k < 5; k++) { const p = ((t * 3 + k * 0.23 + n * 0.1) % 1); ctx.fillRect(back - p * len * 1.3, y + Math.sin(k * 7 + t * 20) * 7 * p, 2, 2); } }
    });
  }

  // Schatten in der Form des Autos (Karosserie + Räder), leicht versetzt und weich.
  // Der Weichzeichner ist teuer: Jede Form wird nur einmal gezeichnet und danach als Bild benutzt.
  const shadows = new Map(), SH = 2, SW = 150, SHH = 100;
  function shadowImage(g, alpha) {
    const key = g.body + '|' + g.parts + '|' + alpha;
    let c = shadows.get(key); if (c) return c;
    c = document.createElement('canvas'); c.width = SW * SH; c.height = SHH * SH;
    const ctx = c.getContext('2d'), body = g.body;
    ctx.translate(c.width / 2, c.height / 2); ctx.scale(SH, SH);
    if ('filter' in ctx) ctx.filter = `blur(${2.2 * SH}px)`;
    const col = ctx.fillStyle = `rgba(0,0,0,${alpha})`;
    if (body === 'hover') { ctx.beginPath(); ctx.ellipse(0, 0, 38, 17, 0, 0, Math.PI * 2); ctx.fill(); }
    else { bodyPath(ctx, body); ctx.fill(); wheels(ctx, body, 0, col); }
    if (body === 'f1' || body === 'rennwagen' || body === 'hyper') { rr(ctx, backOf(body) - (body === 'hyper' ? 0 : 6), -15, 7, 30, 2); ctx.fill(); if (body === 'f1') { rr(ctx, 37, -13, 6, 26, 2); ctx.fill(); } }
    if (g.parts === 'spoiler' || g.parts === 'komplett') { rr(ctx, backOf(body) - 6, -17, 6, 34, 2); ctx.fill(); }
    if (shadows.size > 40) shadows.clear();
    shadows.set(key, c);
    return c;
  }
  function carShadow(ctx, x, y, g, sc, rot, alpha) {
    const off = (g.body === 'hover' ? 7 : 3.5) * sc;
    ctx.save();
    ctx.translate(x + off * 0.6, y + off); ctx.rotate(rot); ctx.scale(sc, sc);
    ctx.drawImage(shadowImage(g, alpha), -SW / 2, -SHH / 2, SW, SHH);
    ctx.restore();
  }
  // drawCar(ctx, x, y, g, { power: 0..1 Flammen, t: Zeit, scale, rot, noShadow })
  function drawCar(ctx, x, y, g, opt = {}) {
    g = Object.assign({}, DEFAULT, g || get());
    const t = opt.t || 0, sc = opt.scale || 1, body = g.body;
    if (!opt.noShadow) carShadow(ctx, x, y, g, sc, opt.rot || 0, opt.shadowAlpha || 0.32);
    ctx.save();
    ctx.translate(x, y); ctx.rotate(opt.rot || 0); ctx.scale(sc, sc);
    flame(ctx, g, opt.power || 0, t);
    wheels(ctx, body, t);
    partsDraw(ctx, g, t, false);
    if (body === 'hyper') {   // Heckflügel über die ganze Breite
      ctx.fillStyle = '#15181d'; ctx.fillRect(-38, -10, 3, 3); ctx.fillRect(-38, 7, 3, 3);
      ctx.fillStyle = paint(ctx, g.c2, -42, -34, t); rr(ctx, -42, -16, 6, 32, 2); ctx.fill();
    }
    if (body === 'f1' || body === 'rennwagen') {
      ctx.fillStyle = paint(ctx, g.c2, -40, -30, t);
      rr(ctx, -40, -15, 7, 30, 2); ctx.fill();
      if (body === 'f1') { rr(ctx, 37, -13, 6, 26, 2); ctx.fill(); }
    }
    if (body === 'sport') { ctx.fillStyle = '#15181d'; rr(ctx, -36, -12, 4, 24, 2); ctx.fill(); }
    if (body === 'rakete') { ctx.fillStyle = paint(ctx, g.c2, -34, -10, t); [-1, 1].forEach(d => { ctx.beginPath(); ctx.moveTo(-34, d * 8); ctx.lineTo(-22, d * 8); ctx.lineTo(-30, d * 18); ctx.closePath(); ctx.fill(); }); }
    if (body === 'gelaende') { ctx.fillStyle = '#15181d'; ctx.beginPath(); ctx.arc(-35, 0, 6, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#6b7280'; ctx.beginPath(); ctx.arc(-35, 0, 2.5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#2a2f38'; ctx.fillRect(32, -12, 3, 24); }
    const fin = colorObj(g.c1).fin;
    if (fin === 'neon') { ctx.save(); ctx.shadowColor = colorObj(g.c1).c; ctx.shadowBlur = 14; bodyPath(ctx, body); ctx.fillStyle = paint(ctx, g.c1, -34, 44, t); ctx.fill(); ctx.restore(); }
    bodyPath(ctx, body);
    ctx.fillStyle = paint(ctx, g.c1, -34, 44, t); ctx.fill();
    ctx.save(); bodyPath(ctx, body); ctx.clip(); decor(ctx, g, t);
    if (fin !== 'matt') { ctx.fillStyle = fin === 'metal' ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.18)'; ctx.fillRect(-48, -16, 100, 6); }
    else { ctx.fillStyle = 'rgba(0,0,0,0.06)'; ctx.fillRect(-48, -16, 100, 32); }
    ctx.restore();
    bodyPath(ctx, body); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.stroke();
    // Scheiben / Cockpit
    ctx.fillStyle = 'rgba(160,215,255,0.85)';
    if (body === 'f1') { ctx.fillStyle = '#15181d'; rr(ctx, -6, -4, 14, 8, 4); ctx.fill(); ctx.fillStyle = paint(ctx, g.c2, -2, 6, t); ctx.beginPath(); ctx.arc(0, 0, 3.6, 0, Math.PI * 2); ctx.fill(); }
    else if (body === 'hyper') {
      ctx.fillStyle = paint(ctx, g.c2, -34, -2, t); ctx.fillRect(-34, -1.2, 30, 2.4);   // Haifischflosse
      ctx.fillStyle = 'rgba(40,60,90,0.92)'; ctx.beginPath(); ctx.ellipse(6, 0, 13, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(170,220,255,0.55)'; ctx.beginPath(); ctx.ellipse(9, -2, 6, 2.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f4f6fa'; [-1, 1].forEach(d => { ctx.beginPath(); ctx.moveTo(38, d * 4); ctx.lineTo(43, d * 2.5); ctx.lineTo(37, d * 8); ctx.closePath(); ctx.fill(); });
      ctx.fillStyle = '#ff3b3b'; ctx.fillRect(-36.5, -11, 1.5, 22);
    }
    else if (body === 'rennwagen' || body === 'rakete') { ctx.beginPath(); ctx.ellipse(8, 0, 10, 6, 0, 0, Math.PI * 2); ctx.fill(); }
    else if (body === 'hover') { ctx.beginPath(); ctx.ellipse(8, 0, 12, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#15181d'; [-1, 1].forEach(d => { ctx.beginPath(); ctx.arc(-24, d * 6, 4, 0, Math.PI * 2); ctx.fill(); }); }
    else if (body === 'schulbus') { for (let k = 0; k < 7; k++) { ctx.fillRect(-34 + k * 10, -13, 7, 3); ctx.fillRect(-34 + k * 10, 10, 7, 3); } ctx.fillRect(32, -11, 7, 22); ctx.drawImage(busSign(), -31, -3.5, 26, 7); }
    else if (body === 'pixel') { ctx.fillRect(6, -8, 10, 16); ctx.fillStyle = 'rgba(120,170,210,0.8)'; ctx.fillRect(-18, -8, 6, 16); }
    else {
      rr(ctx, body === 'sport' ? 4 : 2, -8, 13, 16, 3); ctx.fill();
      ctx.fillStyle = 'rgba(120,170,210,0.7)'; rr(ctx, -20, -8, 6, 16, 2); ctx.fill();
      if (body === 'rallye' || body === 'gelaende') { ctx.fillStyle = '#15181d'; ctx.fillRect(-12, -10, 2, 20); ctx.fillRect(-6, -10, 2, 20); ctx.fillStyle = '#ffe14d'; [[27, -9], [27, 5]].forEach(([a, b]) => { ctx.beginPath(); ctx.arc(a, b + 2, 2.5, 0, Math.PI * 2); ctx.fill(); }); }
    }
    partsDraw(ctx, g, t, true);
    number(ctx, g, t);
    ctx.restore();
  }

  // ---------- Showroom-Bildschirm ----------
  let cat = 'body', preview = null, raf = null, testT = null, ctxS = null, cw = 0, ch = 0;
  // Drehwinkel von Drehscheibe und Auto (gemeinsam, damit beide genau gleich schnell drehen)
  let angle = 0, lastNow = 0, alignFrom = 0, alignTo = 0;
  const SPIN = 0.35, TAU = Math.PI * 2;
  const ease = q => q * q * (3 - 2 * q);
  const kindOf = { c1: 'farbe', c2: 'farbe', pattern: 'muster', flame: 'flamme', num: 'schrift', parts: 'teile' };
  function current() { return Object.assign(get(), preview || {}); }
  function tilesFor(c) {
    const g = get(), best = bestApm();
    if (c === 'body') return BODIES.map(b => ({ key: 'body', id: b.id, label: b.icon + ' ' + b.label, lock: best < b.apm ? `ab ${b.apm} Anschl./Min` : null, own: best >= b.apm, on: g.body === b.id }));
    if (c === 'c1' || c === 'c2') return COLORS.map(x => ({ key: c, id: x.id, label: x.label, group: FIN_NAME[x.fin], price: x.price, own: owns('farbe', x.id), on: g[c] === x.id, sw: x }));
    if (c === 'pattern') return PATTERNS.map(x => ({ key: 'pattern', id: x.id, label: x.label, price: x.price, own: owns('muster', x.id), on: g.pattern === x.id }));
    if (c === 'flame') return FLAMES.map(x => ({ key: 'flame', id: x.id, label: x.label, price: x.price, own: owns('flamme', x.id), on: g.flame === x.id }));
    if (c === 'parts') return partTiles();
    if (c === 'num') return NUMFONTS.map(x => ({ key: 'numFont', id: x.id, label: x.label, price: x.price, own: owns('schrift', x.id), on: g.numFont === x.id }));
    return [];
  }
  function partTiles() { const g = get(); return PARTS.map(x => ({ key: 'parts', id: x.id, label: x.label, price: x.price, own: owns('teile', x.id), on: g.parts === x.id })); }
  function swatchCSS(x) {
    return x.fin === 'rainbow' ? 'linear-gradient(90deg,#ff4d4d,#ffe14d,#3ecf6a,#3aa8ff,#8b5cf6)' : x.fin === 'chameleon' ? 'linear-gradient(135deg,#22b3a0,#8b5cf6,#ff5ec4)'
      : x.fin === 'metal' ? `linear-gradient(135deg,${shade(x.c, 60)},${x.c},${shade(x.c, -50)})` : x.c;
  }
  function tileHTML(tl) {
    const state = tl.on ? '<span class="gt-badge on">✓ drauf</span>' : tl.lock ? `<span class="gt-badge lock">🔒 ${tl.lock}</span>` : tl.own ? '<span class="gt-badge own">gekauft</span>' : `<span class="gt-badge price">🪙 ${tl.price}</span>`;
    const pv = preview && preview[tl.key] === tl.id;
    const art = tl.sw ? `<i class="gt-sw ${tl.sw.fin}" style="background:${swatchCSS(tl.sw)}${tl.sw.fin === 'neon' ? `;box-shadow:0 0 12px ${tl.sw.c}` : ''}"></i>` : `<canvas class="gt-cv" width="150" height="70" data-k="${tl.key}" data-id="${tl.id}"></canvas>`;
    return `<button class="g-tile ${tl.on ? 'on' : ''} ${pv ? 'pv' : ''} ${tl.lock ? 'locked' : ''}" data-k="${tl.key}" data-id="${tl.id}">${art}<b>${escapeHTML(tl.label)}</b>${state}</button>`;
  }
  function renderGrid() {
    const box = $('g-grid');
    const c = CATS.find(x => x.id === cat);
    let h = `<h3>${c.icon} ${c.label} <small>${c.sub}</small></h3>`;
    if (cat === 'c1' || cat === 'c2') {
      const groups = {}; tilesFor(cat).forEach(t => (groups[t.group] = groups[t.group] || []).push(t));
      h += Object.entries(groups).map(([gname, list]) => `<h4>${gname}</h4><div class="g-tiles colors">${list.map(tileHTML).join('')}</div>`).join('');
      if (cat === 'c2') h += `<p class="muted">Die Zweitfarbe färbt Muster, Flügel und Anbauteile.</p>`;
    } else if (cat === 'num') {
      const g = current();
      h += `<div class="g-num"><button class="btn secondary" data-step="-1">−</button><input id="g-numv" class="field" type="number" min="0" max="99" value="${escapeHTML(String(g.num))}"><button class="btn secondary" data-step="1">+</button>
        <button class="btn ghost small" data-step="r">🎲 Zufall</button></div><h4>Schrift</h4><div class="g-tiles">${tilesFor('num').map(tileHTML).join('')}</div>`;
    } else {
      if (cat === 'parts') h += `<p class="muted">Anbauteile werden in der <b>Zweitfarbe</b> lackiert.</p>`;
      if (cat === 'body') h += `<p class="muted">Autos gibt es nur für Tempo – nicht für Münzen. Dein Bestwert: <b>${bestApm() || 0} Anschläge/Min</b> (Tempo-Test oder Tipp-Rennen).</p>`;
      h += `<div class="g-tiles">${tilesFor(cat).map(tileHTML).join('')}</div>`;
    }
    box.innerHTML = h;
    // Mini-Vorschauen
    box.querySelectorAll('canvas.gt-cv').forEach(cv => {
      const x = cv.getContext('2d'), k = cv.dataset.k, id = cv.dataset.id;
      const g = Object.assign(current(), { [k]: id });
      if (k === 'body') { g.parts = 'keine'; }
      if (k === 'parts' && id !== 'keine') g.c2 = colorObj(g.c2).c === colorObj(g.c1).c ? 'gelb' : g.c2;
      x.fillStyle = '#3f4450'; x.fillRect(0, 0, 150, 70);
      drawCar(x, k === 'flame' ? 92 : 75, 35, g, { scale: k === 'body' && id === 'schulbus' ? 0.95 : 1.1, power: k === 'flame' ? 1 : 0, t: 1.3 });
    });
    box.querySelectorAll('.g-tile').forEach(b => b.onclick = () => pick(b.dataset.k, b.dataset.id));
    const nv = $('g-numv');
    if (nv) {
      const setNum = v => { v = Math.max(0, Math.min(99, v)); set({ num: v }); nv.value = v; renderSide(); };
      nv.oninput = () => setNum(parseInt(nv.value, 10) || 0);
      box.querySelectorAll('[data-step]').forEach(b => b.onclick = () => setNum(b.dataset.step === 'r' ? Math.floor(Math.random() * 100) : (get().num || 0) + +b.dataset.step));
    }
  }
  function lookup(key, id) {
    if (key === 'body') { const b = BODIES.find(x => x.id === id); return { label: b.label, price: 0, lock: bestApm() < b.apm ? b.apm : 0, own: bestApm() >= b.apm }; }
    const list = { c1: COLORS, c2: COLORS, pattern: PATTERNS, flame: FLAMES, numFont: NUMFONTS, parts: PARTS }[key], kind = kindOf[key === 'numFont' ? 'num' : key];
    const x = list.find(y => y.id === id);
    return { label: x.label, price: x.price, own: owns(kind, id), item: ITEMS.find(i => i.ref === kind + ':' + id) };
  }
  function pick(key, id) {
    const info = lookup(key, id);
    if (info.own && !info.lock) { set({ [key]: id }); preview = null; Sound.click(); }
    else { preview = { [key]: id }; Sound.click(); }
    if (key === 'flame') startTest();
    renderGrid(); renderSide();
  }
  function renderSide() {
    const box = $('g-action');
    const bal = Shop.balance();
    $('g-coins').textContent = bal;
    $('g-cats').innerHTML = CATS.map(c => {
      const g = get();
      const val = c.id === 'body' ? (BODIES.find(b => b.id === g.body) || {}).label : c.id === 'c1' || c.id === 'c2' ? colorObj(g[c.id]).label : c.id === 'parts' ? PARTS.find(p => p.id === g.parts).label
        : c.id === 'pattern' ? PATTERNS.find(p => p.id === g.pattern).label : c.id === 'flame' ? FLAMES.find(f => f.id === g.flame).label : `Nr. ${g.num} · ${NUMFONTS.find(n => n.id === g.numFont).label}`;
      return `<button class="g-cat ${c.id === cat ? 'sel' : ''}" data-c="${c.id}"><span>${c.icon}</span><span><b>${c.label}</b><small>${escapeHTML(val || '')}</small></span></button>`;
    }).join('');
    $('g-cats').querySelectorAll('[data-c]').forEach(b => b.onclick = () => { cat = b.dataset.c; preview = null; Sound.click(); renderGrid(); renderSide(); });
    if (!preview) { box.innerHTML = `<span class="g-hint">Klick rechts auf eine Kachel – sie wird sofort am Auto gezeigt.</span>`; return; }
    const [key, id] = Object.entries(preview)[0];
    const info = lookup(key, id);
    if (info.lock) box.innerHTML = `<b>${escapeHTML(info.label)}</b><span class="g-lock">🔒 Schaffe ${info.lock} Anschläge/Min im Tempo-Test oder Tipp-Rennen (bisher ${bestApm() || 0}).</span><button class="btn secondary" id="g-undo">Zurück zu meinem Auto</button>`;
    else box.innerHTML = `<b>${escapeHTML(info.label)}</b><span>🪙 ${info.price}</span>
      <button class="btn primary" id="g-buy" ${bal >= info.price ? '' : 'disabled'}>${bal >= info.price ? `Kaufen und ausrüsten` : `Noch ${info.price - bal} Münzen sammeln`}</button>
      <button class="btn ghost" id="g-undo">Nicht kaufen</button>`;
    const undo = $('g-undo'); if (undo) undo.onclick = () => { preview = null; renderGrid(); renderSide(); };
    const buy = $('g-buy'); if (buy) buy.onclick = () => {
      App.modal(`<h2>🛒 Kaufen?</h2><p><b>${escapeHTML(info.label)}</b> für <b>🪙 ${info.price}</b>?</p><p class="muted">Danach hast du noch 🪙 ${Shop.balance() - info.price}.</p>`,
        [{ label: 'Abbrechen', esc: true }, { label: 'Ja, kaufen!', cls: 'primary', fn: () => { if (Shop.buy(info.item)) { set({ [key]: id }); preview = null; renderGrid(); renderSide(); } } }]);
    };
  }
  function startTest() {
    if (testT) return;
    alignFrom = angle; alignTo = angle > Math.PI ? TAU : 0;   // kürzester Weg zur Fahrtrichtung
    testT = performance.now();
  }
  function frame(now) {
    if (document.body.dataset.screen !== 'garage') { raf = null; return; }
    const t = now / 1000, x = ctxS, W = cw, H = ch;
    x.clearRect(0, 0, W, H);
    // Boden mit Lichtkegeln
    const bg = x.createRadialGradient(W / 2, H * 0.55, 20, W / 2, H * 0.55, Math.max(W, H) * 0.75);
    bg.addColorStop(0, '#3b4252'); bg.addColorStop(1, '#14171d');
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    x.strokeStyle = 'rgba(255,255,255,0.04)'; x.lineWidth = 1;
    for (let i = 0; i < W; i += 40) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); }
    for (let j = 0; j < H; j += 40) { x.beginPath(); x.moveTo(0, j); x.lineTo(W, j); x.stroke(); }
    const cx = W / 2, cy = H * 0.5, R = Math.min(W * 0.42, H * 0.42);
    // Drehscheibe mit Lichtring
    const pg = x.createRadialGradient(cx, cy, R * 0.2, cx, cy, R);
    pg.addColorStop(0, '#5a6478'); pg.addColorStop(0.85, '#3a4150'); pg.addColorStop(1, '#2a2f3a');
    x.fillStyle = pg; x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.fill();
    x.save(); x.shadowColor = '#7fb8ff'; x.shadowBlur = 22; x.strokeStyle = 'rgba(127,184,255,0.9)'; x.lineWidth = 4; x.beginPath(); x.arc(cx, cy, R - 2, 0, Math.PI * 2); x.stroke(); x.restore();
    // Testfahrt: sanft geradeaus drehen, mit Flammen nach vorn fahren, zurückrollen
    const dt = lastNow ? Math.min(0.05, (now - lastNow) / 1000) : 0; lastNow = now;
    const g = current(), scale = R / 54;
    let dx = 0, power = 0.25 + 0.2 * Math.sin(t * 2);
    const D = Math.max(0, Math.min(R * 0.55, W / 2 - ((BODY_LEN[g.body] || 32) + 6) * scale - 8));   // Fahrstrecke bleibt im Bild
    if (testT) {
      const p = (now - testT) / 1000;
      if (p < 0.8) { angle = alignFrom + (alignTo - alignFrom) * ease(p / 0.8); power = 0.3; }
      else if (p < 1.9) { angle = alignTo; const q = (p - 0.8) / 1.1; dx = Math.sin(q * Math.PI / 2) * D; power = 1; }
      else if (p < 3.1) { angle = alignTo; const q = (p - 1.9) / 1.2; dx = D * (1 - ease(q)); power = 0.15; }
      else { testT = null; angle = 0; }
    } else angle = (angle + dt * SPIN) % TAU;
    for (let k = 0; k < 24; k++) { const a = k / 24 * TAU + angle; x.fillStyle = k % 3 ? 'rgba(255,255,255,0.15)' : 'rgba(255,236,170,0.8)'; x.beginPath(); x.arc(cx + Math.cos(a) * (R - 12), cy + Math.sin(a) * (R - 12), 2.2, 0, Math.PI * 2); x.fill(); }
    // Markierung auf der Scheibe (zeigt, dass sie sich mit dem Auto dreht)
    x.save(); x.translate(cx, cy); x.rotate(angle); x.strokeStyle = 'rgba(255,255,255,0.07)'; x.lineWidth = 2;
    for (let k = 0; k < 8; k++) { x.rotate(TAU / 8); x.beginPath(); x.moveTo(R * 0.3, 0); x.lineTo(R * 0.82, 0); x.stroke(); }
    x.restore();
    drawCar(x, cx + dx, cy, g, { scale, power, t, rot: angle, shadowAlpha: 0.45 });
    raf = requestAnimationFrame(frame);
  }
  function enter() {
    preview = null;
    const cv = $('g-canvas'), dpr = window.devicePixelRatio || 1, r = cv.getBoundingClientRect();
    cw = r.width || 520; ch = r.height || 380;
    cv.width = cw * dpr; cv.height = ch * dpr;
    ctxS = cv.getContext('2d'); ctxS.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderSide(); renderGrid();
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function init() {
    App.onEnter('garage', enter);
    $('g-test').onclick = () => { startTest(); Sound.click(); };
    window.addEventListener('resize', () => { if (document.body.dataset.screen === 'garage') enter(); });
  }

  // Kleine Vorschau im Profil
  function render() {
    const box = $('prof-garage'); if (!box) return;
    const g = get();
    box.innerHTML = `<div class="gar-teaser"><canvas id="gar-mini" width="300" height="110"></canvas><div><b>${escapeHTML((BODIES.find(b => b.id === g.body) || {}).label || '')}</b>
      <small>${escapeHTML(colorObj(g.c1).label)} · ${escapeHTML(PATTERNS.find(p => p.id === g.pattern).label)} · Nr. ${escapeHTML(String(g.num))}</small>
      <button class="btn primary" data-go3="garage">🏎️ Zum Showroom</button></div></div>`;
    const c = $('gar-mini'), x = c.getContext('2d');
    x.fillStyle = '#3f4450'; if (x.roundRect) { x.beginPath(); x.roundRect(0, 0, 300, 110, 12); x.fill(); } else x.fillRect(0, 0, 300, 110);
    drawCar(x, 160, 55, g, { scale: 1.9, power: 0.8, t: 2 });
    box.querySelector('[data-go3]').onclick = () => App.show('garage');
  }

  return { BODIES, COLORS, PATTERNS, FLAMES, PARTS, NUMFONTS, ITEMS, get, set, drawCar, render, init, bestApm };
})();
