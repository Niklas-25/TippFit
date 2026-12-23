// =====================================================================
// v23: LABOR als Sandbox (eigene Idee im Stil von „Fallender-Sand“-Spielen)
// Jeder Pixel ist ein Stoff: Pulver fallen, Flüssigkeiten fließen, Gase steigen –
// und Stoffe reagieren miteinander wie im echten Labor:
//   Natrium/Kalium + Wasser → Knall und Wasserstoff-Flamme (Kalium färbt violett)
//   Salz + Wasser → Salzwasser; Salzwasser + Hitze → Dampf und Salzkruste
//   Lava + Wasser → Stein und Dampf; Feuer schmilzt Eis; Säure löst fast alles
//   Magnesium brennt gleißend weiß; Pflanzen wachsen ins Wasser und brennen gut
// v24: 🥄 Rühren (mischt und löst schneller), 🌡 Hitze-Pinsel und ♨ Brenner (Sand schmilzt zu
//   flüssigem Glas, das zu Glas erstarrt), Zink + Säure → Wasserstoff (Knallgas mit Feuer!),
//   Natron + Essig → Kohlendioxid (schwer, sinkt nach unten und löscht Feuer),
//   Kupfer färbt Flammen grün (Flammenfärbung).
// v2.8: Fächer statt einer langen Liste, 🔦 Laser (heizt viel schneller, geht durch Glas) und neue Stoffe:
//   Eisen rostet im Wasser, Rost + Aluminium + große Hitze → flüssiges Eisen (Thermit), Kalk + Säure → CO₂,
//   Wasserstoffperoxid + Hefe → Schaum („Elefantenzahnpasta“), flüssiger Stickstoff friert alles ein,
//   Sauerstoff facht Feuer an, Rotkohlsaft zeigt sauer/basisch, Feuerwerk steigt auf und platzt bunt.
// Malen: mit der Maus auf freie Flächen; „🧪 Labor frei“ schiebt alle Kacheln weg.
// =====================================================================
(() => {
  if (typeof BG === 'undefined') return;
  const snd = () => BG.U.sound();

  // ---------- Stoffe ----------
  // k: 0 leer, 1 fest, 2 Pulver, 3 Flüssigkeit, 4 Gas, 5 schweres Gas, 6 bewegt sich nach eigenen Regeln
  const M = [];
  const def = (id, o) => { M[id] = Object.assign({ k: 1, d: 0, burn: 0, cols: ['#ffffff'] }, o); };
  const E = 0, WALL = 1, SAND = 2, WATER = 3, OIL = 4, FIRE = 5, STEAM = 6, LAVA = 7, STONE = 8, ICE = 9, PLANT = 10,
    NA = 11, ACID = 12, SALT = 13, BRINE = 14, SMOKE = 15, K = 16, KFIRE = 17, MG = 18, WFIRE = 19, GLASS = 20,
    MOLTEN = 21, BURNER = 22, H2 = 23, ZN = 24, SODA = 25, VINEGAR = 26, CO2 = 27, CU = 28, GFIRE = 29, HFIRE = 30,
    FE = 31, RUST = 32, AL = 33, IRONL = 34, LIME = 35, LN2 = 36, O2 = 37, FWORK = 38, ROCKET = 39, H2O2 = 40, YEAST = 41, FOAM = 42,
    CAB = 43, CABR = 44, CABG = 45;
  const STIR = 250, HEAT = 251, LASER = 252;   // Werkzeuge, keine Stoffe
  def(E, { k: 0, name: 'Leer' });
  def(WALL, { k: 1, name: 'Wand', cols: ['#5c6470', '#646c78', '#58606b'] });
  def(GLASS, { k: 1, name: 'Glas', cols: ['#a8d8e8', '#b8e4f0'] });
  def(SAND, { k: 2, d: 3, name: 'Sand', sym: 'SiO₂', cols: ['#e6c27a', '#dcb56a', '#f0cf8a', '#d4ac60'] });
  def(STONE, { k: 2, d: 5, name: 'Stein', cols: ['#7a7a80', '#6a6a70', '#86868c'] });
  def(SALT, { k: 2, d: 3, name: 'Salz', sym: 'NaCl', cols: ['#f4f6fa', '#e6eaf0', '#ffffff'] });
  def(NA, { k: 2, d: 3, name: 'Natrium', sym: 'Na', cols: ['#c8ccd4', '#d8dce2', '#b8bcc6'] });
  def(K, { k: 2, d: 3, name: 'Kalium', sym: 'K', cols: ['#c4b8d8', '#d2c8e2', '#b4a8cc'] });
  def(MG, { k: 2, d: 3, name: 'Magnesium', sym: 'Mg', cols: ['#dfe3e6', '#cfd5d9', '#eef1f3'], burn: 0.05 });
  def(WATER, { k: 3, d: 2, name: 'Wasser', sym: 'H₂O', cols: ['#2f86e0', '#3a90ea', '#2a7cd4'] });
  def(BRINE, { k: 3, d: 2.2, name: 'Salzwasser', cols: ['#4a9ad8', '#56a4e0'] });
  def(OIL, { k: 3, d: 1, name: 'Öl', cols: ['#6a4a1a', '#7a5420', '#5e4016'], burn: 0.5 });
  def(ACID, { k: 3, d: 2.1, name: 'Säure', sym: 'HCl', cols: ['#8aff3a', '#9cff50', '#7af02a'] });
  def(LAVA, { k: 3, d: 3, name: 'Lava', cols: ['#ff5a14', '#ff7a1a', '#e84a0a', '#ffa030'] });
  def(ICE, { k: 1, name: 'Eis', cols: ['#bfe8ff', '#d4f0ff', '#aee0fa'] });
  def(PLANT, { k: 1, name: 'Pflanze', cols: ['#3fae4a', '#36a040', '#4cbc56'], burn: 0.3 });
  def(FIRE, { k: 4, name: 'Feuer', cols: ['#ffdd55', '#ffaa22', '#ff6a10', '#e83a0a'] });
  def(KFIRE, { k: 4, name: 'Kalium-Flamme', cols: ['#e0a0ff', '#c070ff', '#a050f0', '#8040d0'] });
  def(WFIRE, { k: 4, name: 'Magnesium-Flamme', cols: ['#ffffff', '#f4f8ff', '#e8f0ff', '#dde8ff'] });
  def(STEAM, { k: 4, name: 'Dampf', cols: ['#cfe0ee', '#dce9f4', '#c4d6e6'] });
  def(SMOKE, { k: 4, name: 'Rauch', cols: ['#4a4a52', '#55555e', '#40404a'] });
  def(MOLTEN, { k: 3, d: 4, name: 'flüssiges Glas', cols: ['#ffb347', '#ff9a2a', '#ffc870', '#ff8a1a'] });
  def(BURNER, { k: 1, name: 'Brenner', cols: ['#3a3f48', '#2e333b', '#454b55'] });
  def(H2, { k: 4, name: 'Wasserstoff', sym: 'H₂', cols: ['#c8f0ff', '#d8f6ff'], a: 70 });
  def(ZN, { k: 2, d: 3, name: 'Zink', sym: 'Zn', cols: ['#a9b4bf', '#b8c2cc', '#9aa6b2'] });
  def(SODA, { k: 2, d: 3, name: 'Natron', sym: 'NaHCO₃', cols: ['#fbfbf4', '#f0f0e6', '#ffffff'] });
  def(VINEGAR, { k: 3, d: 2, name: 'Essig', cols: ['#e8dca0', '#efe4ae', '#e0d290'] });
  def(CO2, { k: 5, name: 'Kohlendioxid', sym: 'CO₂', cols: ['#b8c0c8', '#c4ccd4'], a: 90 });
  def(CU, { k: 2, d: 4, name: 'Kupfer', sym: 'Cu', cols: ['#c87533', '#b86a2c', '#d8844a'] });
  def(GFIRE, { k: 4, name: 'grüne Flamme', cols: ['#d8ffb0', '#7af06a', '#3ad04a', '#20a040'] });
  def(HFIRE, { k: 4, name: 'Brennerflamme', cols: ['#e0f0ff', '#8ab8ff', '#4a7aff', '#3050e0'] });
  def(FE, { k: 2, d: 5, name: 'Eisen', sym: 'Fe', cols: ['#6f767e', '#7c848c', '#646b73'] });
  def(RUST, { k: 2, d: 4.5, name: 'Rost', sym: 'Fe₂O₃', cols: ['#a5482a', '#b85a34', '#8f3c22'] });
  def(AL, { k: 2, d: 3, name: 'Aluminium', sym: 'Al', cols: ['#dfe6ee', '#cdd6e0', '#eef3f8'] });
  def(IRONL, { k: 3, d: 6, name: 'flüssiges Eisen', cols: ['#fff2b0', '#ffd860', '#ffb030', '#ffe48a'] });
  def(LIME, { k: 2, d: 3, name: 'Kalk', sym: 'CaCO₃', cols: ['#e9e4d6', '#dcd6c6', '#f3efe4'] });
  def(LN2, { k: 3, d: 0.8, name: 'flüssiger Stickstoff', sym: 'N₂', cols: ['#d6f4ff', '#c2ecff', '#eafaff'] });
  def(O2, { k: 4, name: 'Sauerstoff', sym: 'O₂', cols: ['#9fc4ff', '#b4d2ff'], a: 70 });
  def(FWORK, { k: 2, d: 3, name: 'Feuerwerk', cols: ['#d0342c', '#e8b33a', '#3a62c8', '#d0342c'], burn: 0.25 });
  def(ROCKET, { k: 6, name: 'Rakete', cols: ['#fff6d0'] });
  def(H2O2, { k: 3, d: 2.05, name: 'Wasserstoffperoxid', sym: 'H₂O₂', cols: ['#b9d6f2', '#c8e0f6', '#accdee'] });
  def(YEAST, { k: 2, d: 2.5, name: 'Hefe', cols: ['#c9a878', '#b99666', '#d6b88a'] });
  def(FOAM, { k: 6, name: 'Schaum', cols: ['#ffd9ec', '#ffffff', '#ffc2e0', '#fff0f7'] });
  def(CAB, { k: 3, d: 2, name: 'Rotkohlsaft', cols: ['#7a3fa8', '#8648b4', '#70389c'] });
  def(CABR, { k: 3, d: 2, name: 'Rotkohlsaft (sauer)', cols: ['#e0305a', '#ea3e68', '#d2284f'] });
  def(CABG, { k: 3, d: 2, name: 'Rotkohlsaft (basisch)', cols: ['#1fa08a', '#28ae96', '#188f7c'] });
  // Schnelle Nachschlage-Tabellen: enthält Wasser / wird von Säure nicht einfach aufgelöst
  const table = (...ids) => { const a = new Uint8Array(64); ids.forEach(i => { a[i] = 1; }); return a; };
  const WET = table(WATER, BRINE, H2O2, CAB, CABR, CABG), JUICE = table(CAB, CABR, CABG);
  const ACIDSAFE = table(E, ACID, WALL, GLASS, BURNER, ZN, H2, CO2, FE, AL, LIME, LN2, O2, IRONL, ROCKET, FOAM, CAB, CABR, CABG);
  const isFire = t => t === FIRE || t === KFIRE || t === WFIRE || t === GFIRE || t === HFIRE;
  const isHot = t => isFire(t) || t === LAVA || t === MOLTEN || t === BURNER || t === IRONL;

  // Fächer der Werkzeugleiste: [Kennung, Zeichen, Name, [[Stoff, Erklärung], …]]
  const TABS = [
    ['powder', '🧂', 'Pulver', [
      [SAND, 'Sand – rieselt und türmt sich.'],
      [SALT, 'Kochsalz (NaCl) – löst sich in Wasser zu Salzwasser. Kocht man es, bleibt das Salz übrig.'],
      [SODA, 'Natron (NaHCO₃) – mit Essig sprudelt es: Es entsteht Kohlendioxid (CO₂).'],
      [LIME, 'Kalk (CaCO₃) – wie Eierschalen und Muscheln. In Säure oder Essig sprudelt er: Kohlendioxid (CO₂).'],
      [YEAST, 'Hefe – bringt Wasserstoffperoxid zum Schäumen: „Elefantenzahnpasta“!'],
      [FWORK, 'Feuerwerk – anzünden: Raketen steigen auf und platzen bunt.']
    ]],
    ['liquid', '💧', 'Flüssiges', [
      [WATER, 'Wasser (H₂O) – fließt, löscht Feuer, löst Salz.'],
      [OIL, 'Öl – leichter als Wasser, schwimmt oben und brennt gut.'],
      [ACID, 'Salzsäure (HCl) – zersetzt fast alles außer Glas und Wand.'],
      [VINEGAR, 'Essig – eine schwache Säure. Mit Natron entsteht Kohlendioxid.'],
      [H2O2, 'Wasserstoffperoxid (H₂O₂) – zerfällt mit Hefe blitzschnell zu Wasser und Sauerstoff: viel Schaum!'],
      [CAB, 'Rotkohlsaft – ein Zeiger für sauer und basisch: mit Säure oder Essig rot, mit Natron oder Kalk blaugrün.'],
      [LN2, 'Flüssiger Stickstoff (N₂) – etwa −196 °C kalt. Wasser gefriert sofort, Lava erstarrt, Feuer geht aus.'],
      [LAVA, 'Lava – über 1000 °C heiß. Mit Wasser wird sie zu Stein.']
    ]],
    ['metal', '🔩', 'Metalle', [
      [NA, 'Natrium (Na) – Alkalimetall. Mit Wasser entsteht Wasserstoff, der sofort verbrennt: Knall!'],
      [K, 'Kalium (K) – reagiert noch heftiger als Natrium; seine Flamme leuchtet violett.'],
      [MG, 'Magnesium (Mg) – brennt mit gleißend weißem Licht (früher für Fotoblitze).'],
      [ZN, 'Zink (Zn) – in Säure löst es sich auf, dabei entsteht Wasserstoff (H₂). Wasserstoff + Feuer = Knallgas!'],
      [CU, 'Kupfer (Cu) – hält man es in eine Flamme, leuchtet sie grün (Flammenfärbung, wie bei Feuerwerk).'],
      [FE, 'Eisen (Fe) – rostet in Wasser, in Salzwasser schneller. Schmilzt unter dem Laser.'],
      [RUST, 'Rost (Fe₂O₃) – mit Aluminium gemischt und stark erhitzt entsteht flüssiges Eisen (Thermit, so schweißt man Schienen).'],
      [AL, 'Aluminium (Al) – mischen mit Rost, dann mit dem Laser zünden. In Säure entsteht Wasserstoff.']
    ]],
    ['gas', '🔥', 'Feuer und Gase', [
      [FIRE, 'Feuer – steigt auf, entzündet Öl, Pflanzen, Magnesium und Feuerwerk.'],
      [BURNER, 'Brenner – heizt alles darüber: Sand schmilzt zu Glas, Wasser kocht.'],
      [H2, 'Wasserstoff (H₂) – das leichteste Gas, steigt schnell auf. Mit Feuer knallt es: Knallgas!'],
      [O2, 'Sauerstoff (O₂) – brennt nicht selbst, lässt Feuer aber viel stärker brennen.'],
      [CO2, 'Kohlendioxid (CO₂) – schwerer als Luft, sinkt nach unten und löscht Feuer.']
    ]],
    ['build', '🧱', 'Bauen', [
      [WALL, 'Wand – fest und unzerstörbar (fast).'],
      [GLASS, 'Glas – fest, hält sogar Säure aus. Gut für Becher!'],
      [ICE, 'Eis – schmilzt bei Hitze, lässt Wasser daneben langsam gefrieren.'],
      [PLANT, 'Pflanze – wächst ins Wasser hinein. Brennt.']
    ]],
    ['tool', '🔦', 'Werkzeuge', [
      [LASER, 'Laser – heizt etwa 15-mal schneller als der Hitze-Pinsel. Er geht durch Glas und trifft den ersten Stoff in seinem Weg.'],
      [HEAT, 'Hitze-Pinsel – erhitzt, worüber du malst: Sand → flüssiges Glas → Glas, Wasser → Dampf, Stein → Lava.'],
      [STIR, 'Rühren – vermischt Stoffe. Salz löst sich beim Rühren schneller.']
    ]]
  ];
  const TOOLS = { [STIR]: ['Rühren', '#5a6978'], [HEAT]: ['Hitze-Pinsel', '#c0392b'], [LASER]: ['Laser', '#b3123a'] };
  const colOf = id => TOOLS[id] ? TOOLS[id][1] : M[id].cols[0];
  const nameOf = id => TOOLS[id] ? TOOLS[id][0] : id === E ? 'Radierer' : M[id].name;
  const tipOf = id => id === E ? 'Radierer – entfernt alles, worüber du malst.' : (TABS.flatMap(x => x[3]).find(x => x[0] === id) || [0, ''])[1];
  const tabOf = id => (TABS.find(x => x[3].some(y => y[0] === id)) || [])[0];
  // 💡 Versuche zum Nachmachen
  const IDEAS = [
    'Fülle einen Becher mit H₂O₂ und streue Hefe hinein. Achtung, das schäumt über!',
    'Gieße Rotkohlsaft in zwei Becher. In einen kommt Essig, in den anderen Natron.',
    'Mische Rost und Aluminium mit dem Rührer. Dann kurz den Laser darauf halten.',
    'Schütte flüssigen Stickstoff auf Wasser. Und danach auf Lava.',
    'Streue Feuerwerk auf den Boden und zünde es mit dem Laser an.',
    'Lege Eisen in Salzwasser und warte. Was passiert mit der Farbe?',
    'Lass Zink in Säure sprudeln, fange das Gas unter Glas auf und halte Feuer daran.',
    'Baue einen Sandhaufen und schmilz ihn mit dem Laser zu Glas.'
  ];

  // ---------- Gitter ----------
  function grid(S) {
    const C = S.q < 0.6 ? 6 : 4, gw = Math.ceil(S.w / C), gh = Math.ceil(S.h / C), n = gw * gh;
    const cv = document.createElement('canvas'); cv.width = gw; cv.height = gh;
    const g = cv.getContext('2d'), img = g.createImageData(gw, gh);
    const gcv = document.createElement('canvas'); gcv.width = gw; gcv.height = gh;
    const gg = gcv.getContext('2d'), gimg = gg.createImageData(gw, gh);
    return { C, gw, gh, t: new Uint8Array(n), life: new Uint8Array(n), v: new Uint8Array(n), stamp: new Uint8Array(n), frame: 1, cv, g, img, px: new Uint32Array(img.data.buffer), gcv, gg, gimg, gpx: new Uint32Array(gimg.data.buffer), hot: 0, count: 0 };
  }
  // Farben als 32-Bit-Werte (little endian: ABGR)
  const COL32 = M.map(m => m.cols.map(c => { const r = parseInt(c.slice(1, 3), 16), g = parseInt(c.slice(3, 5), 16), b = parseInt(c.slice(5, 7), 16); return (((m.a ?? 255) << 24) | (b << 16) | (g << 8) | r) >>> 0; }));

  function set(G, i, type, life) {
    G.t[i] = type; G.life[i] = life ?? (type === FIRE || type === GFIRE ? 20 + (Math.random() * 30 | 0) : type === HFIRE ? 10 + (Math.random() * 14 | 0) : type === KFIRE ? 24 + (Math.random() * 30 | 0) : type === WFIRE ? 50 + (Math.random() * 40 | 0) : type === STEAM ? 120 + (Math.random() * 120 | 0) : type === SMOKE ? 60 + (Math.random() * 60 | 0) : type === H2 ? 200 + (Math.random() * 50 | 0) : type === CO2 ? 160 + (Math.random() * 90 | 0) : type === O2 ? 200 + (Math.random() * 50 | 0) : type === MOLTEN ? 140 : type === IRONL ? 200 : type === LN2 ? 110 + (Math.random() * 80 | 0) : type === ROCKET ? 14 + (Math.random() * 22 | 0) : type === FOAM ? 230 : type === CABR || type === CABG ? 3 : 0);
    G.v[i] = Math.random() * 4 | 0; G.stamp[i] = G.frame;
  }
  function swap(G, a, b) {
    const t = G.t[a], l = G.life[a], v = G.v[a];
    G.t[a] = G.t[b]; G.life[a] = G.life[b]; G.v[a] = G.v[b];
    G.t[b] = t; G.life[b] = l; G.v[b] = v; G.stamp[a] = G.stamp[b] = G.frame;
  }

  function boom(S, G, x, y, r, flame) {
    const { gw, gh } = G;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy > r * r) continue;
      const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= gw || Y >= gh) continue;
      const j = Y * gw + X, tt = G.t[j];
      if (tt === WALL || tt === GLASS) continue;
      if (WET[tt]) set(G, j, Math.random() < 0.5 ? STEAM : E);
      else if (tt === E || M[tt].k === 2 && Math.random() < 0.4) set(G, j, flame);
    }
    const now = performance.now();
    if (now - (S.data.lastBoom || 0) > 120) {
      S.data.lastBoom = now; BG.shake(Math.min(8, r + 2), 220);
      const s = snd(); if (s && s.noise) s.noise({ dur: 0.35, vol: 0.18, bus: 'sfx', lowpass: 700 });
    }
  }

  // Was wird aus einem brennbaren Stoff, wenn er Feuer fängt?
  const ignite = (nt, flame) => nt === MG ? WFIRE : nt === FWORK ? (Math.random() < 0.16 ? ROCKET : FIRE) : flame;
  // Thermit: Aluminium in Zelle i nimmt dem Rost daneben den Sauerstoff weg → gleißende Flamme und flüssiges Eisen
  function thermite(G, i) {
    const { gw, t } = G;
    for (const d of [gw, -gw, 1, -1]) if (t[i + d] === RUST) { set(G, i, WFIRE); set(G, i + d, IRONL); return true; }
    return false;
  }
  // Rakete platzt: bunte Funken (eigene Teilchen, zünden nichts an)
  const BURST = ['#ff5a5a', '#ffd84a', '#6af08a', '#6ab4ff', '#d08aff', '#ffffff'];
  function burst(S, x, y) {
    const D = S.data, sp = D.sparks || (D.sparks = []), n = 34, c = BURST[Math.random() * BURST.length | 0], c2 = BURST[Math.random() * BURST.length | 0], v = 0.7 + Math.random() * 0.6;
    if (sp.length > 600) return;
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + Math.random() * 0.1, q = v * (k % 2 ? 1 : 0.55); sp.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, l: 1, c: k % 2 ? c : c2 }); }
    const now = performance.now(), s = snd();
    if (now - (D.lastPop || 0) > 140) { D.lastPop = now; if (s && s.noise) s.noise({ dur: 0.25, vol: 0.1, bus: 'sfx', lowpass: 1400 }); }
  }

  // Hitze auf eine Zelle (Brenner, Hitze-Pinsel; der Laser mit power 15)
  function heat(S, G, j, x, y, power = 1) {
    const tt = G.t[j], r = Math.random() / power;
    if (tt === SAND && r < 0.06) set(G, j, MOLTEN);
    else if (tt === MOLTEN) G.life[j] = 140;
    else if (tt === GLASS && r < 0.02) set(G, j, MOLTEN);
    else if (WET[tt] && tt !== BRINE && r < 0.2) set(G, j, tt === H2O2 ? O2 : STEAM);
    else if (tt === BRINE && r < 0.15) set(G, j, r < 0.05 ? SALT : STEAM);
    else if (tt === ICE && r < 0.3) set(G, j, WATER);
    else if (tt === STONE && r < 0.015) set(G, j, LAVA);
    else if ((tt === OIL || tt === PLANT) && r < 0.3) set(G, j, FIRE);
    else if ((tt === MG || tt === FWORK) && r < 0.1) set(G, j, ignite(tt, FIRE));
    else if (tt === FE && r < 0.012) set(G, j, IRONL);
    else if (tt === IRONL) G.life[j] = 200;
    else if (tt === AL && r < 0.02) thermite(G, j);
    else if (tt === LIME && r < 0.006) set(G, j, CO2);     // Kalk gibt beim Brennen Kohlendioxid ab
    else if (tt === LN2 && r < 0.5) set(G, j, E);
    else if (tt === FOAM && r < 0.2) set(G, j, E);
    else if ((tt === NA || tt === K) && r < 0.03) set(G, j, tt === K ? KFIRE : FIRE);
    else if (tt === CU && r < 0.2 && y > 0 && G.t[j - G.gw] === E) set(G, j - G.gw, GFIRE);
    else if (tt === H2) { set(G, j, STEAM); boom(S, G, x, y, 2, FIRE); }
    else if (tt === SODA && r < 0.01) set(G, j, CO2);   // Natron zerfällt beim Erhitzen
  }

  // ---------- ein Simulationsschritt ----------
  function step(S, G) {
    const { gw, gh, t, life, stamp } = G;
    G.frame = G.frame === 255 ? 1 : G.frame + 1;
    const F = G.frame, flip = F & 1;
    let count = 0;
    const nb = [0, 0, 0, 0];
    for (let y = gh - 1; y >= 0; y--) {
      const row = y * gw;
      for (let xi = 0; xi < gw; xi++) {
        const x = flip ? xi : gw - 1 - xi, i = row + x, tt = t[i];
        if (tt === E || tt === WALL || tt === GLASS) continue;
        count++;
        if (stamp[i] === F) continue;
        const m = M[tt];
        // Nachbarn (oben, unten, links, rechts)
        nb[0] = y > 0 ? i - gw : -1; nb[1] = y < gh - 1 ? i + gw : -1; nb[2] = x > 0 ? i - 1 : -1; nb[3] = x < gw - 1 ? i + 1 : -1;
        const j = nb[Math.random() * 4 | 0], nt = j >= 0 ? t[j] : WALL;

        // --- Reaktionen ---
        if (isFire(tt)) {
          if (j >= 0) {
            if (nt === H2) { set(G, j, STEAM); boom(S, G, x, y, 2, FIRE); continue; }
            if (nt === CO2) { set(G, i, E); continue; }                       // CO₂ erstickt die Flamme
            if (nt === CU && tt !== GFIRE) { t[i] = GFIRE; }                    // Flammenfärbung
            else if (nt === SAND && tt === HFIRE && Math.random() < 0.03) set(G, j, MOLTEN);
            else if (M[nt].burn && Math.random() < M[nt].burn) { set(G, j, ignite(nt, tt === KFIRE ? KFIRE : FIRE)); }
            else if (nt === O2) { set(G, j, tt === HFIRE ? FIRE : tt, 55); life[i] = Math.max(life[i], 45); }   // Sauerstoff facht das Feuer an
            else if (nt === LN2) { set(G, i, E); continue; }
            else if (nt === AL && tt === WFIRE && Math.random() < 0.3) thermite(G, j);
            else if (WET[nt]) { if (nt === BRINE) set(G, i, SALT); else set(G, i, E); set(G, j, STEAM); continue; }
            else if (nt === ICE && Math.random() < 0.3) set(G, j, WATER);
            else if (nt === SAND && tt === WFIRE && Math.random() < 0.02) set(G, j, GLASS);
          }
          if (life[i] <= 1) { set(G, i, Math.random() < 0.25 ? SMOKE : E); continue; }
          life[i]--;
        } else if (tt === LAVA) {
          if (j >= 0) {
            if (WET[nt]) { set(G, i, STONE); set(G, j, STEAM); continue; }
            if (M[nt].burn && Math.random() < 0.4) set(G, j, ignite(nt, FIRE));
            else if (nt === AL && Math.random() < 0.1) thermite(G, j);
            else if (nt === ICE) set(G, j, WATER);
            else if (nt === E && j === nb[0] && Math.random() < 0.004) set(G, j, FIRE);
            else if (nt === SAND && Math.random() < 0.003) set(G, j, GLASS);
          }
        } else if (tt === MOLTEN || tt === IRONL) {
          const cold = tt === IRONL ? FE : GLASS;
          if (j >= 0) {
            if (WET[nt]) { set(G, i, cold); set(G, j, STEAM); continue; }
            if (M[nt].burn && Math.random() < 0.2) set(G, j, ignite(nt, FIRE));
            else if (nt === AL && tt === IRONL && Math.random() < 0.4) thermite(G, j);
            if (nt === H2) { set(G, j, STEAM); boom(S, G, x, y, 2, FIRE); }
          }
          if (life[i] <= 1) { set(G, i, cold); continue; }   // kühlt ab und erstarrt
          life[i]--;
        } else if (tt === BURNER) {
          // Brenner: blaue Flamme nach oben, heizt die Umgebung
          if (y > 0 && t[i - gw] === E && Math.random() < 0.7) set(G, i - gw, HFIRE);
          if (j >= 0) heat(S, G, j, x, y);
          if (y > 1) { const up2 = i - 2 * gw; if (t[up2] !== E && !isFire(t[up2])) heat(S, G, up2, x, y - 2); }
          continue;
        } else if (tt === H2) {
          if (j >= 0 && isHot(nt)) { set(G, i, STEAM); boom(S, G, x, y, 2, FIRE); continue; }
          if (life[i] <= 1) { set(G, i, E); continue; }
          life[i]--;
        } else if (tt === CO2 || tt === O2) {
          if (life[i] <= 1) { set(G, i, E); continue; }
          life[i]--;
        } else if (tt === VINEGAR) {
          if (nt === SODA) { set(G, j, CO2); set(G, i, Math.random() < 0.5 ? CO2 : WATER); S.data.fizz = (S.data.fizz || 0) + 1; continue; }
        } else if (tt === ZN || tt === FE || tt === AL) {
          if (tt === FE && (nt === WATER || nt === BRINE) && Math.random() < (nt === BRINE ? 0.006 : 0.0015)) { set(G, i, RUST); continue; }
          if (nt === ACID && Math.random() < 0.12) { set(G, i, H2); if (Math.random() < 0.3) set(G, j, H2); continue; }
        } else if (tt === WATER) {
          if (nt === ICE && Math.random() < 0.004) { set(G, i, ICE); continue; }
          if (nt === SALT && Math.random() < 0.08) { set(G, i, BRINE); set(G, j, E); continue; }
        } else if (tt === BRINE) {
          if (nt === LAVA) { set(G, i, SALT); set(G, j, STONE); continue; }
        } else if (tt === NA || tt === K) {
          if (WET[nt]) { set(G, i, E); boom(S, G, x, y, tt === K ? 5 : 3, tt === K ? KFIRE : FIRE); if (y > 2 && t[i - 2 * gw] === E) set(G, i - 2 * gw, H2); continue; }
        } else if (tt === ICE) {
          if ((nt === STEAM) && Math.random() < 0.05) { set(G, i, WATER); continue; }
          continue;   // Eis bewegt sich nicht
        } else if (tt === PLANT) {
          if (nt === WATER && Math.random() < 0.015) set(G, j, PLANT);
          continue;   // Pflanzen bewegen sich nicht
        } else if (tt === ACID) {
          if (j >= 0 && !ACIDSAFE[nt] && !isFire(nt) && Math.random() < 0.08) {
            set(G, j, Math.random() < 0.3 ? SMOKE : E);
            if (Math.random() < 0.4) { set(G, i, E); continue; }
          }
        } else if (tt === STEAM) {
          if (life[i] <= 1) { set(G, i, Math.random() < 0.12 ? WATER : E); continue; }
          life[i]--;
          if (nt === ICE && Math.random() < 0.05) { set(G, i, WATER); continue; }
        } else if (tt === LIME) {
          if ((nt === ACID || nt === VINEGAR) && Math.random() < 0.15) { set(G, i, CO2); if (Math.random() < 0.45) set(G, j, WATER); continue; }
        } else if (JUICE[tt]) {   // Rotkohlsaft: Farbe zeigt sauer (rot) oder basisch (blaugrün); eine Portion färbt nur einen Teil
          const to = nt === ACID || nt === VINEGAR ? CABR : (nt === SODA && Math.random() < 0.2) || (nt === LIME && Math.random() < 0.01) ? CABG : 0;
          if (to) { set(G, i, to); if (nt !== LIME) set(G, j, to); continue; }
          if (JUICE[nt]) {
            if (tt !== CAB && nt === CAB && life[i] > 0) { if (Math.random() < 0.1) { life[i]--; set(G, j, tt, life[i]); } }
            else if (tt !== CAB && nt !== CAB && nt !== tt) { set(G, i, CAB); set(G, j, Math.random() < 0.15 ? CO2 : CAB); continue; }   // neutralisiert
            else if (Math.random() < 0.1) { swap(G, i, j); continue; }
          }
        } else if (tt === LN2) {
          if (life[i] <= 1) { set(G, i, E); continue; }
          life[i]--;
          if (WET[nt] && Math.random() < 0.5) { set(G, j, ICE); if (Math.random() < 0.3) { set(G, i, E); continue; } }
          else if (nt === LAVA || nt === IRONL || nt === MOLTEN) { set(G, j, nt === LAVA ? STONE : nt === IRONL ? FE : GLASS); if (Math.random() < 0.5) { set(G, i, E); continue; } }
          else if (nt === E && j === nb[0] && Math.random() < 0.02) set(G, j, STEAM, 20);   // kalter Nebel
        } else if (tt === H2O2) {
          if (nt === YEAST) { if (Math.random() < 0.12) set(G, j, FOAM); set(G, i, FOAM); continue; }
          if (nt === FOAM && life[j] > 150 && Math.random() < 0.06) { set(G, i, FOAM); continue; }   // die Hefe steckt jetzt im Schaum
        } else if (tt === FOAM) {
          if (life[i] > 200) {            // wächst: neuer Schaum quillt oben oder an der Seite heraus
            let q = i; for (let n = 0; n < 60 && q >= gw && t[q] === FOAM; n++) q -= gw;
            if (j >= 0 && nt === E && Math.random() < 0.5) q = j;
            if (t[q] === E || M[t[q]].k >= 4 && t[q] !== FOAM) { life[i] -= 10; set(G, q, FOAM, life[i]); } else if (Math.random() < 0.05) life[i] -= 10;
          } else if (Math.random() < 0.35) { if (life[i] <= 1) { const r = Math.random(); set(G, i, r < 0.06 ? WATER : r < 0.12 ? O2 : E); continue; } life[i]--; }
          if (y < gh - 1) {
            const b = i + gw, d = Math.random() < 0.5 ? -1 : 1;
            if (t[b] === E || M[t[b]].k === 4) { if (Math.random() < 0.5) swap(G, i, b); }
            else if (x + d >= 0 && x + d < gw && t[b + d] === E && t[i + d] === E && Math.random() < 0.3) swap(G, i, b + d);
          }
          continue;
        } else if (tt === ROCKET) {
          const up = i - gw * 2;
          if (up < 0 || life[i] <= 1 || (t[up] !== E && M[t[up]].k < 4)) {
            if (life[i] > 10 && up >= 0) { set(G, i, FIRE); continue; }   // steckt fest: verbrennt nur
            burst(S, x, y); set(G, i, E); continue;
          }
          life[i]--; set(G, up, ROCKET, life[i]); set(G, i, FIRE, 9); continue;
        } else if (tt === SMOKE) {
          if (life[i] <= 1) { set(G, i, E); continue; }
          life[i]--;
        }

        // --- Bewegung ---
        const k = m.k;
        if (k === 2) {   // Pulver
          if (y >= gh - 1) continue;
          const b = i + gw, bt = t[b];
          if (canSink(tt, bt)) { swap(G, i, b); continue; }
          const dir = Math.random() < 0.5 ? -1 : 1;
          for (const d of [dir, -dir]) { const xx = x + d; if (xx < 0 || xx >= gw) continue; const bb = b + d; if (canSink(tt, t[bb]) && Math.random() < 0.9) { swap(G, i, bb); break; } }
        } else if (k === 3) {   // Flüssigkeit
          if (tt === LAVA && Math.random() < 0.55) continue;     // Lava ist zäh
          if (y < gh - 1) {
            const b = i + gw;
            if (canSink(tt, t[b])) { swap(G, i, b); continue; }
            const dir = Math.random() < 0.5 ? -1 : 1;
            let moved = false;
            for (const d of [dir, -dir]) { const xx = x + d; if (xx < 0 || xx >= gw) continue; if (canSink(tt, t[b + d])) { swap(G, i, b + d); moved = true; break; } }
            if (moved) continue;
          }
          const dir = Math.random() < 0.5 ? -1 : 1, reach = tt === OIL ? 2 : tt === LAVA ? 1 : 3;
          let to = -1;
          for (let s2 = 1; s2 <= reach; s2++) { const xx = x + dir * s2; if (xx < 0 || xx >= gw) break; const q = i + dir * s2; if (t[q] === E || (M[t[q]].k === 4)) to = q; else break; }
          if (to >= 0) swap(G, i, to);
        } else if (k === 5) {   // schweres Gas (CO₂): sinkt und breitet sich am Boden aus
          if (y < gh - 1) {
            const b = i + gw, dx = (Math.random() * 3 | 0) - 1, xx = x + dx;
            if (xx >= 0 && xx < gw && (t[b + dx] === E || M[t[b + dx]].k === 4) && Math.random() < 0.7) { swap(G, i, b + dx); continue; }
          }
          const sd = Math.random() < 0.5 ? -1 : 1, s3 = x + sd;
          if (s3 >= 0 && s3 < gw && t[i + sd] === E && Math.random() < 0.7) swap(G, i, i + sd);
        } else if (k === 4) {   // Gas / Flamme: steigt flackernd
          if (y === 0) { if (Math.random() < 0.1) set(G, i, E); continue; }
          const up = i - gw, dx = (Math.random() * 3 | 0) - 1, xx = x + dx;
          if (xx >= 0 && xx < gw) { const q = up + dx; if (t[q] === E || (tt === H2 && M[t[q]].k >= 4 && t[q] !== H2 && !isFire(t[q]))) { swap(G, i, q); continue; } }
          if (t[up] === E) { swap(G, i, up); continue; }
          const sd = Math.random() < 0.5 ? -1 : 1, s3 = x + sd;
          if (s3 >= 0 && s3 < gw && t[i + sd] === E && Math.random() < 0.6) swap(G, i, i + sd);
        }
      }
    }
    G.count = count;
  }
  // Darf ein Teilchen vom Typ a in die Zelle mit Typ b sinken (Platz tauschen)?
  function canSink(a, b) {
    if (b === E) return true;
    const mb = M[b];
    if (mb.k === 4 || mb.k === 5) return true;
    if (b === FOAM) return Math.random() < 0.08;
    if (mb.k === 3 && M[a].d > mb.d) return Math.random() < 0.6;
    return false;
  }

  function render(G) {
    const { t, life, v, px, gpx } = G, n = t.length;
    let hot = 0;
    for (let i = 0; i < n; i++) {
      const tt = t[i];
      gpx[i] = 0;
      if (tt === E) { px[i] = 0; continue; }
      const cols = COL32[tt];
      if (isFire(tt) || tt === LAVA || tt === MOLTEN || tt === IRONL || tt === ROCKET) { hot++; }
      if (isFire(tt)) { const l = life[i]; px[i] = gpx[i] = cols[tt === HFIRE ? (l > 18 ? 0 : l > 12 ? 1 : l > 6 ? 2 : 3) : l > 40 ? 0 : l > 25 ? 1 : l > 12 ? 2 : 3]; }
      else if (tt === LAVA || tt === MOLTEN || tt === IRONL || tt === ROCKET) px[i] = gpx[i] = cols[(v[i] + (Math.random() < 0.02 ? 1 : 0)) % cols.length];
      else if (tt === WATER || tt === ACID) px[i] = cols[(v[i] + (Math.random() < 0.02 ? 1 : 0)) % cols.length];
      else px[i] = cols[v[i] % cols.length];
    }
    G.g.putImageData(G.img, 0, 0);
    G.hot = hot;
    if (hot) G.gg.putImageData(G.gimg, 0, 0);
  }

  // 🔦 Laser: Strahl vom Gerät oben in der Mitte durch den Zeiger; geht durch Luft, Gase und Glas und heizt den ersten Stoff
  const laserPos = S => ({ x: S.w / 2, y: 86 });
  function laser(S, G, x, y) {
    const D = S.data, { C, gw, gh } = G, L = laserPos(S); let dx = x - L.x, dy = y - L.y; const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
    let px = L.x / C, py = L.y / C, hit = false, X = 0, Y = 0;
    for (let k = 0; k < gw + gh; k++) {
      px += dx; py += dy; X = Math.round(px); Y = Math.round(py);
      if (X < 0 || Y < 0 || X >= gw || Y >= gh) break;
      const tt = G.t[Y * gw + X];
      if (tt === H2) heat(S, G, Y * gw + X, X, Y, 15);
      if (tt !== E && tt !== GLASS && M[tt].k !== 4 && M[tt].k !== 5) { hit = true; break; }
    }
    D.beam = { x0: L.x, y0: L.y, x1: px * C, y1: py * C, hit, a: 1 };
    if (!hit || D.paused) return;
    const r = D.brush + 1;
    for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) {
      if (a * a + b * b > r * r) continue;
      const xx = X + a, yy = Y + b; if (xx < 0 || yy < 0 || xx >= gw || yy >= gh) continue;
      const i = yy * gw + xx; if (G.t[i] !== E && G.t[i] !== GLASS) heat(S, G, i, xx, yy, 15);
    }
    const sp = D.sparks || (D.sparks = []); if (sp.length < 600) for (let k = 0; k < 2; k++) sp.push({ x: X, y: Y, vx: (Math.random() - 0.5) * 1.1, vy: -Math.random() * 0.9, l: 0.5, c: '#ffd0a0' });
  }

  function paint(S, G, x0, y0, x1, y1) {
    const D = S.data, { C, gw, gh } = G;
    if (D.mat === LASER) { laser(S, G, x1, y1); return; }
    const ax = x0 / C, ay = y0 / C, bx = x1 / C, by = y1 / C, steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay)));
    const r = D.mat === STIR || D.mat === HEAT ? D.brush + 2 : D.brush;
    for (let s = 0; s <= steps; s++) {
      const cx = Math.round(ax + (bx - ax) * s / steps), cy = Math.round(ay + (by - ay) * s / steps);
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy > r * r) continue;
        const X = cx + dx, Y = cy + dy; if (X < 0 || Y < 0 || X >= gw || Y >= gh) continue;
        const i = Y * gw + X, m = D.mat;
        if (m === E) { G.t[i] = E; continue; }
        if (m === HEAT) { if (G.t[i] !== E) heat(S, G, i, X, Y); else if (Math.random() < 0.02) set(G, i, FIRE); continue; }
        if (m === STIR) {   // mit einer zufälligen Nachbarzelle tauschen (nur bewegliche Stoffe)
          const kk = M[G.t[i]].k; if (kk < 2) continue;
          const q = i + ((Math.random() * 3 | 0) - 1) + ((Math.random() * 3 | 0) - 1) * gw;
          if (q >= 0 && q < G.t.length && M[G.t[q]].k >= 2 && Math.random() < 0.7) swap(G, i, q);
          if (G.t[i] === SALT && (G.t[q] === WATER) && Math.random() < 0.3) { set(G, q, BRINE); set(G, i, E); }
          continue;
        }
        if (G.t[i] !== E && m !== WALL && m !== GLASS) continue;          // nur auf freie Stellen malen
        const solid = M[m].k === 1;
        if (!solid && Math.random() < 0.45) continue;                    // Pulver/Flüssigkeit etwas verstreut
        set(G, i, m);
      }
    }
  }

  // Anfangsaufbau: zwei Glasbecher in den freien Rändern, Wasser, Sand, eine Pflanze, ein Eisblock
  function preset(S, G) {
    const { C, gw, gh } = G, m = S.margins();
    const fill = (x0, y0, x1, y1, type) => { for (let y = Math.max(0, y0); y < Math.min(gh, y1); y++) for (let x = Math.max(0, x0); x < Math.min(gw, x1); x++) set(G, y * gw + x, type); };
    fill(0, gh - 3, gw, gh, WALL);
    const beaker = (cx, wd, h0, content, top) => {
      const ht = Math.round(h0);   // ganze Zellen, sonst fehlen die Glaswände
      const x0 = Math.round(cx - wd / 2), x1 = Math.round(cx + wd / 2), yb = gh - 3;
      fill(x0, yb - ht, x0 + 1, yb, GLASS); fill(x1 - 1, yb - ht, x1, yb, GLASS); fill(x0, yb - 1, x1, yb, GLASS);
      fill(x0 + 1, yb - 1 - Math.round(ht * 0.55), x1 - 1, yb - 1, content);
      if (top) fill(x0 + 1, yb - 1 - Math.round(ht * 0.55) - 3, x1 - 1, yb - 1 - Math.round(ht * 0.55), top);
    };
    const lw = Math.max(70, m.l) / C, rw = Math.max(70, m.r) / C;
    beaker(lw * 0.5, Math.min(26, lw * 0.7), Math.min(40, gh * 0.2), WATER, OIL);
    beaker(gw - rw * 0.5, Math.min(26, rw * 0.7), Math.min(34, gh * 0.17), SAND);
    // v24: kleiner Brenner neben dem Sandbecher – zeigt, wie Sand zu Glas schmilzt
    const bx2 = Math.round(gw - rw * 0.5) - Math.round(Math.min(26, rw * 0.7) / 2) - 8;
    if (bx2 > gw * 0.65) fill(bx2, gh - 5, bx2 + 4, gh - 3, BURNER);
    // Eisblock und Pflanze auf dem Boden
    const ix = Math.round(lw * 0.5) + 18; if (ix < gw * 0.3) fill(ix, gh - 9, ix + 6, gh - 3, ICE);
    const px = Math.round(gw - rw * 0.5) - 20; if (px > gw * 0.7) fill(px, gh - 12, px + 2, gh - 3, PLANT);
  }

  // Schriftfarbe mit dem besseren Kontrast (überall mindestens 4,5 : 1)
  const inkOf = hex => { const l = [1, 3, 5].map(k => parseInt(hex.slice(k, k + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)), L = 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]; return 1.05 / (L + 0.05) > (L + 0.05) / 0.0556 ? '#fff' : '#111'; };
  const ICON = { [OIL]: '🛢', [PLANT]: '🌱', [ICE]: '🧊', [FIRE]: '🔥', [LAVA]: '🌋', [GLASS]: '🫙', [WALL]: '🧱', [BURNER]: '♨️', [HEAT]: '🌡️', [STIR]: '🥄', [LASER]: '🔦', [SODA]: 'Nat', [VINEGAR]: 'Ess', [FWORK]: '🎆', [YEAST]: 'Hefe', [CAB]: '🥬', [RUST]: 'Rost', [LIME]: 'Kalk' };
  // Werkzeugleiste: oben die Fächer, darunter die Stoffe des gewählten Fachs, unten die Knöpfe für alles.
  // Bei „Labor frei“ ist mehr Platz: dann stehen Namen und Erklärung dabei (css/v23.css).
  function tools(S) {
    let bar = document.getElementById('bg-tools');
    if (!bar) { bar = document.createElement('div'); bar.id = 'bg-tools'; bar.className = 'bg-tools lab-tools'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Labor-Werkzeuge'); document.body.appendChild(bar); }
    bar.classList.add('lab-tools');
    const D = S.data, tab = TABS.find(x => x[0] === D.tab) || TABS[0];
    const btn = (attr, icon, name, tip, on, cls = '', style = '') => `<button type="button" ${attr} title="${tip}" aria-label="${name}"${on === null ? '' : ` aria-pressed="${on}"`} class="${cls}${on ? ' on' : ''}"${style ? ` style="${style}"` : ''}><span class="lab-ic" aria-hidden="true"${icon === name ? ' data-same' : ''}>${icon}</span><span class="lab-nm" aria-hidden="true">${name}</span></button>`;
    bar.innerHTML = `<div class="lab-tabs" role="group" aria-label="Fächer">${TABS.map(x => btn(`data-t="${x[0]}"`, x[1], x[2], 'Fach: ' + x[2], x === tab, 'lab-tab')).join('')}</div>` +
      `<p class="lab-head">${tab[2]}</p><div class="lab-mats" role="group" aria-label="${tab[2]}">` +
      tab[3].map(([id, tip]) => btn(`data-m="${id}"`, ICON[id] || M[id].sym || M[id].name.slice(0, 2), nameOf(id), tip, D.mat === id, 'lab-mat', `background:${colOf(id)};color:${inkOf(colOf(id))}`)).join('') + '</div>' +
      `<div class="lab-acts" role="group" aria-label="Bedienen">` +
      btn(`data-m="${E}"`, '🧽', 'Radierer', tipOf(E), D.mat === E, 'lab-mat') +
      btn('data-b="1"', ['•', '●', '⬤'][D.bi], 'Pinsel: ' + ['klein', 'mittel', 'groß'][D.bi], 'Pinselgröße ändern', null) +
      btn('data-a="pour"', '🫗', 'Einfüllen', 'Gewählten Stoff von oben einfüllen (geht auch ohne Maus)', null) +
      btn('data-a="pause"', D.paused ? '▶️' : '⏸️', D.paused ? 'Weiter' : 'Anhalten', 'Anhalten / weiter', null) +
      btn('data-a="clear"', '🗑', 'Leeren', 'Alles leeren', null) + btn('data-a="reset"', '↺', 'Neu aufbauen', 'Becher neu aufbauen', null) +
      btn('data-a="idea"', '💡', 'Versuch', 'Idee für einen Versuch zeigen', null, 'lab-idea') + '</div>' +
      `<p class="lab-info" aria-live="polite"><b>${nameOf(D.mat)}${M[D.mat] && M[D.mat].sym ? ' · ' + M[D.mat].sym : ''}</b><span class="lab-tip">${D.idea >= 0 ? '💡 ' + IDEAS[D.idea] : tipOf(D.mat)}</span></p>`;
    bar.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      const a = b.dataset.a, sel = b.dataset.t ? `[data-t="${b.dataset.t}"]` : b.dataset.m !== undefined ? `[data-m="${b.dataset.m}"]` : b.dataset.b ? '[data-b]' : `[data-a="${a}"]`;
      if (a !== 'idea') D.idea = -1;
      if (b.dataset.t) D.tab = b.dataset.t;
      else if (b.dataset.m !== undefined) { D.mat = +b.dataset.m; S.save('labMat', D.mat); }
      else if (b.dataset.b) { D.bi = (D.bi + 1) % 3; D.brush = [1, 2, 4][D.bi]; }
      else if (a === 'clear') { D.G.t.fill(0); D.sparks = []; }
      else if (a === 'reset') { D.G.t.fill(0); D.sparks = []; preset(S, D.G); }
      else if (a === 'pause') D.paused = !D.paused;
      else if (a === 'pour') D.pour = 45;
      else if (a === 'idea') { D.ideaN = ((D.ideaN ?? -1) + 1) % IDEAS.length; D.idea = D.ideaN; }
      tools(S);
      const nb = bar.querySelector(sel); if (nb) nb.focus();
    };
  }
  // „Einfüllen“ ohne Maus: in der Mitte (Labor frei) oder im rechten Rand
  function pourStep(S, G) {
    const D = S.data; D.pour--;
    const free = document.body.classList.contains('bg-stage'), x = free ? S.w / 2 + Math.sin(D.pour * 0.3) * 24 : S.w - Math.max(70, S.margins().r) / 2;
    const y = D.mat === HEAT || D.mat === STIR || D.mat === E || D.mat === LASER ? surface(G, x) : S.h * 0.35;
    paint(S, G, x, y, x, y);
  }
  function surface(G, x) { const c = clampI(Math.round(x / G.C), 0, G.gw - 1); for (let y = 0; y < G.gh; y++) { const tt = G.t[y * G.gw + c]; if (tt !== E && tt !== GLASS && M[tt].k < 4) return y * G.C; } return (G.gh - 4) * G.C; }
  const clampI = (v, a, b) => Math.max(a, Math.min(b, v));
  function drawExtras(S, ctx, G) {
    const D = S.data, C = G.C, sp = D.sparks;
    if (sp && sp.length) {
      if (!D.paused && !S.frozenNow) D.sparks = sp.filter(p => { p.x += p.vx; p.y += p.vy; p.vy += 0.018; p.vx *= 0.985; p.l -= 0.022; return p.l > 0; });
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const p of D.sparks) { ctx.globalAlpha = Math.min(1, p.l * 1.4); ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x) * C, Math.round(p.y) * C, C, C); }
      ctx.restore();
    }
    if (D.mat !== LASER) { D.beam = null; return; }
    const L = laserPos(S), B = D.beam, on = B && B.a > 0.05;
    const ang = B ? Math.atan2(B.y1 - B.y0, B.x1 - B.x0) : Math.PI / 2;
    ctx.save();
    if (on) {
      ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      for (const [w, c] of [[11, 'rgba(255,30,80,.18)'], [5, 'rgba(255,50,90,.5)'], [1.8, 'rgba(255,225,230,.95)']]) { ctx.globalAlpha = B.a; ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(B.x0, B.y0); ctx.lineTo(B.x1, B.y1); ctx.stroke(); }
      if (B.hit) { const g = ctx.createRadialGradient(B.x1, B.y1, 0, B.x1, B.y1, 34); g.addColorStop(0, 'rgba(255,240,220,.9)'); g.addColorStop(0.3, 'rgba(255,120,80,.45)'); g.addColorStop(1, 'rgba(255,40,60,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(B.x1, B.y1, 34, 0, 7); ctx.fill(); }
      B.a *= 0.6; ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    // Gerät: Halterung an der Decke, Gehäuse dreht sich zum Ziel
    ctx.fillStyle = '#3b454d'; ctx.fillRect(L.x - 5, 60, 10, L.y - 60);
    ctx.translate(L.x, L.y); ctx.rotate(ang);
    ctx.fillStyle = '#55626c'; ctx.fillRect(-16, -9, 34, 18); ctx.fillStyle = '#76858f'; ctx.fillRect(-16, -9, 34, 5); ctx.fillStyle = '#2b3238'; ctx.fillRect(18, -5, 8, 10); ctx.fillStyle = on ? '#ff5a7a' : '#7a2236'; ctx.fillRect(24, -3, 4, 6);
    ctx.restore();
  }

  BG.register('lab', {
    replace: true, noFX: true, fps: 30, stage: '🧪 Labor frei',
    init(S) {
      const D = S.data;
      D.G = grid(S); D.mat = S.load('labMat', WATER); if (!TOOLS[D.mat] && D.mat !== E && !tabOf(D.mat)) D.mat = WATER;
      D.tab = D.tab || tabOf(D.mat) || 'powder'; D.idea = -1; D.sparks = []; D.beam = null; D.pour = 0;
      D.bi = D.bi ?? 1; D.brush = [1, 2, 4][D.bi]; D.paint = null; D.paused = false;
      preset(S, D.G);
      tools(S);
    },
    destroy() { const b = document.getElementById('bg-tools'); if (b) b.remove(); },
    pointer(S, type, p) {
      const D = S.data;
      if (type === 'down') { if (!p.bg) return; D.paint = { x: p.x, y: p.y }; paint(S, D.G, p.x, p.y, p.x, p.y); return true; }
      if (type === 'move' && D.paint) { paint(S, D.G, D.paint.x, D.paint.y, p.x, p.y); D.paint.x = p.x; D.paint.y = p.y; }
      if (type === 'up') D.paint = null;
    },
    cursor() { return 'crosshair'; },
    draw(S) {
      const { ctx, w, h } = S, D = S.data, G = D.G;
      // Laborwand: dunkle Kacheln
      const bg = S.cache('labbg', w, h, g => {
        const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0f1a1c'); gr.addColorStop(1, '#16282a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
        g.strokeStyle = 'rgba(120,200,190,.06)'; g.lineWidth = 1;
        for (let x = 0; x < w; x += 40) { g.beginPath(); g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, h); g.stroke(); }
        for (let y = 0; y < h; y += 40) { g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(w, y + 0.5); g.stroke(); }
        // Periodensystem-Ausschnitt an der Wand
        const els = [['H', 1, '#7ad'], ['He', 2, '#c9a'], ['Li', 3, '#d97'], ['C', 6, '#999'], ['N', 7, '#79d'], ['O', 8, '#e77'], ['Na', 11, '#d97'], ['Mg', 12, '#db7'], ['Cl', 17, '#7c7'], ['K', 19, '#d97'], ['Fe', 26, '#a98'], ['Au', 79, '#db5']];
        const cs = 30, x0 = w - els.length / 2 * (cs + 3) - 16, y0 = 132;
        g.font = 'bold 13px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
        els.forEach(([sym, n, c], i) => { const x = x0 + (i % 6) * (cs + 3), y = y0 + Math.floor(i / 6) * (cs + 3); g.globalAlpha = 0.35; g.fillStyle = c; g.fillRect(x, y, cs, cs); g.globalAlpha = 0.7; g.fillStyle = '#fff'; g.fillText(sym, x + cs / 2, y + cs / 2 + 2); g.font = '8px system-ui'; g.fillText(n, x + 7, y + 7); g.font = 'bold 13px system-ui'; });
        g.globalAlpha = 1;
      });
      ctx.drawImage(bg, 0, 0, w, h);
      if (S.mouse.down && D.paint) paint(S, G, S.mouse.x, S.mouse.y, S.mouse.x, S.mouse.y);   // gedrückt halten = weiter schütten
      if (D.pour > 0 && !D.paused && !S.frozenNow) pourStep(S, G);
      if (!D.paused && !S.frozenNow) { step(S, G); if (S.q > 0.8) step(S, G); }
      render(G);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(G.cv, 0, 0, G.gw * G.C, G.gh * G.C);
      // Leuchten über Flammen und Lava (grob, aber hübsch)
      if (G.hot) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.imageSmoothingEnabled = true;
        const W = G.gw * G.C, H = G.gh * G.C;
        ctx.globalAlpha = 0.45; ctx.drawImage(G.gcv, -6, -8, W + 12, H + 12);
        ctx.globalAlpha = 0.25; ctx.drawImage(G.gcv, -16, -22, W + 32, H + 30);
        ctx.restore();
      }
      ctx.imageSmoothingEnabled = true;
      drawExtras(S, ctx, G);
    },
    resize(S) { const old = S.data.G; this.init(S); if (old && old.gw === S.data.G.gw && old.gh === S.data.G.gh) { S.data.G = old; } }
  });

  // für Tests
  window.LabSandbox = { M, TABS, step, grid, set, heat, laser, ids: { E, WALL, SAND, WATER, OIL, FIRE, STEAM, LAVA, STONE, ICE, PLANT, NA, ACID, SALT, BRINE, SMOKE, K, KFIRE, MG, WFIRE, GLASS, MOLTEN, BURNER, H2, ZN, SODA, VINEGAR, CO2, CU, GFIRE, HFIRE, FE, RUST, AL, IRONL, LIME, LN2, O2, FWORK, ROCKET, H2O2, YEAST, FOAM, CAB, CABR, CABG, STIR, HEAT, LASER } };
})();
