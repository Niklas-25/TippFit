// =====================================================================
// LABOR, Teil 1: Stoffe und Physik (Oberfläche: lab-ui.js, Versuche: lab-versuche.js)
// Eigene Idee im Stil von „Fallender-Sand“-Spielen. Jede Zelle ist ein Stoff – und jede Zelle hat
//   • eine Temperatur (T, in °C): Wärme wandert, Stoffe schmelzen, kochen, gefrieren und zünden bei ihrer Temperatur
//   • einen Sauerstoff-Gehalt (ox): normale Luft hat 21 % = AIR Einheiten, reiner Sauerstoff PURE Einheiten
// Gase gehen nicht verloren: Sie entweichen nur am Bildrand, und nur, wenn der Weg dorthin offen ist (G.open).
// Flammen verbrauchen Sauerstoff und machen daraus gleich viel Kohlendioxid. Unter etwa 15 % geht eine Flamme aus.
// Pflanzen machen im Licht aus Kohlendioxid wieder Sauerstoff.
// =====================================================================
(() => {
  // ---------- Stoffe ----------
  // k: 0 Luft, 1 fest, 2 Pulver, 3 Flüssigkeit, 4 Gas, 5 Flamme, 6 bewegt sich nach eigenen Regeln
  // d: Dichte (Pulver, Flüssiges) · g: Dichte eines Gases (Luft = 1) · h: Wärme-Speicher · c: Wärme-Leitung
  // T0: Temperatur beim Entstehen · up/dn: [Temperatur, wird zu, nötige Wärme, Gas] · res: [Rest beim Verdampfen, Anteil] · ig: Zündtemperatur · fl: seine Flamme
  const M = [], N = 128, AIR = 255, PURE = 1214, ROOM = 20, LOW = 182;   // LOW ≈ 15 % Sauerstoff
  const KIND = { h: [0.06, 1, 1, 1, 0.06, 0.06, 0.3], c: [0.025, 0.2, 0.2, 0.3, 0.025, 0.025, 0.05] };
  const def = (id, o) => { const k = o.k ?? 1; M[id] = Object.assign({ k, d: 0, g: 1, burn: 0, h: KIND.h[k], c: KIND.c[k], cols: ['#ffffff'] }, o); };
  const E = 0, WALL = 1, SAND = 2, WATER = 3, OIL = 4, FIRE = 5, STEAM = 6, LAVA = 7, STONE = 8, ICE = 9, PLANT = 10,
    NA = 11, ACID = 12, SALT = 13, BRINE = 14, SMOKE = 15, K = 16, KFIRE = 17, MG = 18, WFIRE = 19, GLASS = 20,
    MOLTEN = 21, BURNER = 22, H2 = 23, ZN = 24, SODA = 25, VINEGAR = 26, CO2 = 27, CU = 28, GFIRE = 29, HFIRE = 30,
    FE = 31, RUST = 32, AL = 33, IRONL = 34, LIME = 35, LN2 = 36, O2 = 37, FWORK = 38, ROCKET = 39, H2O2 = 40, YEAST = 41, FOAM = 42,
    CAB = 43, CABR = 44, CABG = 45, CABY = 46, N2 = 47, CH4 = 48, CL2 = 49, HE = 50, SO2 = 51, COAL = 52, SULF = 53, SFIRE = 54, YFIRE = 55, RFIRE = 56,
    FLASH = 57, MGO = 58, LI = 59, AU = 60, CUO = 61, CUL = 62, ALL = 63, ZNL = 64, AUL = 65, BRASS = 66, BRASSL = 67, CUSO4 = 68, CUSW = 69, BLUE = 70,
    CAO = 71, CAOH = 72, LIMEW = 73, MILK = 74, SUGAR = 75, SUGARW = 76, CARAMEL = 77, NAOH = 78, STARCH = 79, IOD = 80, IODB = 81, LUM = 82, LUMG = 83,
    ALC = 84, ALCV = 85, HONEY = 86, WOOD = 87, EARTH = 88, MUD = 89, SEED = 90, BLOOM = 91, SNOW = 92, DRYICE = 93, CANDLE = 94, HOT = 95, COLD = 96,
    FILTER = 97, MAGNET = 98, LAMP = 99, ELP = 100, ELN = 101, TAP = 102, DRAIN = 103, CEMENT = 104, CONC = 105, SHARD = 106, FIZZ = 107, SULFL = 108;
  // Werkzeuge und Gefäße (keine Stoffe)
  const COOL = 249, STIR = 250, HEAT = 251, LASER = 252;
  const V_BEAKER = 230, V_BIG = 231, V_TUBE = 232, V_BELL = 233, V_BOX = 234, V_LID = 235, V_FUNNEL = 236, V_STAND = 237;

  def(E, { k: 0, name: 'Luft' });
  // Bauen und Geräte
  def(WALL, { name: 'Wand', c: 0.08, cols: ['#5c6470', '#646c78', '#58606b'] });
  def(GLASS, { name: 'Glas', c: 0.3, up: [1650, MOLTEN], cols: ['#a8d8e8', '#b8e4f0'] });
  def(CONC, { name: 'Beton', c: 0.15, cols: ['#9a9a94', '#a4a49e', '#908f8a'] });
  def(FILTER, { name: 'Filter', cols: ['#f3ead2', '#d9cba6'] });
  def(MAGNET, { name: 'Magnet', cols: ['#d23a3a', '#d23a3a', '#e8e8ee'] });
  def(LAMP, { name: 'Pflanzenlampe', cols: ['#fff3a8', '#ffe978'] });
  def(ELP, { name: 'Elektrode +', cols: ['#e2503c', '#d8432f'] });
  def(ELN, { name: 'Elektrode −', cols: ['#4a78e0', '#3f6cd2'] });
  def(TAP, { name: 'Zapfhahn', cols: ['#e0a83a', '#d29a2c'] });
  def(DRAIN, { name: 'Abzug', cols: ['#2b2f36', '#4a515c'] });
  def(HOT, { name: 'Heizplatte', c: 0.35, cols: ['#7a2f22', '#8c3828'] });
  def(COLD, { name: 'Kühlplatte', c: 0.35, cols: ['#2f6f9a', '#3b82b0'] });
  def(BURNER, { name: 'Brenner', c: 0.03, cols: ['#3a3f48', '#2e333b', '#454b55'] });
  def(CANDLE, { name: 'Kerze', c: 0.05, cols: ['#f4e6c0', '#efdfb4', '#f8edd0'] });
  // Pulver und feste Stoffe
  def(SAND, { k: 2, d: 3, name: 'Sand', sym: 'SiO₂', up: [1700, MOLTEN], cols: ['#e6c27a', '#dcb56a', '#f0cf8a', '#d4ac60'] });
  def(STONE, { k: 2, d: 5, name: 'Stein', h: 3, up: [1200, LAVA], cols: ['#7a7a80', '#6a6a70', '#86868c'] });
  def(SALT, { k: 2, d: 3, name: 'Kochsalz', sym: 'NaCl', cols: ['#f4f6fa', '#e6eaf0', '#ffffff'] });
  def(SUGAR, { k: 2, d: 3, name: 'Zucker', up: [170, CARAMEL], cols: ['#fff8f0', '#f6eee4', '#ffffff'] });
  def(SODA, { k: 2, d: 3, name: 'Natron', sym: 'NaHCO₃', up: [120, CO2], cols: ['#fbfbf4', '#f0f0e6', '#ffffff'] });
  def(STARCH, { k: 2, d: 2.5, name: 'Stärke', ig: 400, burn: 0.1, cols: ['#fdfcf6', '#f2f0e6'] });
  def(YEAST, { k: 2, d: 2.5, name: 'Hefe', cols: ['#c9a878', '#b99666', '#d6b88a'] });
  def(LIME, { k: 2, d: 3, name: 'Kalk', sym: 'CaCO₃', up: [900, CAO, 0, CO2], cols: ['#e9e4d6', '#dcd6c6', '#f3efe4'] });
  def(CAO, { k: 2, d: 3, name: 'Branntkalk', sym: 'CaO', cols: ['#f7f3ea', '#ece6da'] });
  def(CAOH, { k: 2, d: 2.6, name: 'Löschkalk', sym: 'Ca(OH)₂', cols: ['#eef2ee', '#e2e8e2'] });
  def(COAL, { k: 2, d: 2.4, name: 'Kohle', sym: 'C', h: 1.2, cols: ['#26262a', '#303036', '#1e1e22'] });
  def(SULF, { k: 2, d: 2.6, name: 'Schwefel', sym: 'S', c: 0.04, burn: 0.5, ig: 230, fl: SFIRE, up: [115, SULFL], cols: ['#f2e23a', '#e6d42c', '#f8ec5a'] });
  def(CUSO4, { k: 2, d: 2.8, name: 'blaues Kupfersulfat', sym: 'CuSO₄·5H₂O', up: [200, CUSW, 0, STEAM], cols: ['#2468e0', '#3078ee', '#1e5ccc'] });
  def(CUSW, { k: 2, d: 2.8, name: 'weißes Kupfersulfat', sym: 'CuSO₄', cols: ['#eef0ee', '#e2e6e4'] });
  def(CUO, { k: 2, d: 4, name: 'Kupferoxid', sym: 'CuO', cols: ['#3a2c26', '#463630', '#30241f'] });
  def(MGO, { k: 2, d: 2.8, name: 'Magnesiumoxid', sym: 'MgO', cols: ['#ffffff', '#f2f2f0'] });
  def(CEMENT, { k: 2, d: 2.9, name: 'Zement', cols: ['#b4b2aa', '#a8a69e'] });
  def(SHARD, { k: 2, d: 3, name: 'Glasscherben', up: [1650, MOLTEN], cols: ['#cdeef8', '#8fc4d6', '#e8faff'] });
  def(FWORK, { k: 2, d: 3, name: 'Feuerwerk', burn: 0.25, ig: 200, cols: ['#d0342c', '#e8b33a', '#3a62c8', '#d0342c'] });
  // Metalle
  def(NA, { k: 2, d: 1.6, name: 'Natrium', sym: 'Na', ig: 880, fl: YFIRE, cols: ['#c8ccd4', '#d8dce2', '#b8bcc6'] });
  def(K, { k: 2, d: 1.5, name: 'Kalium', sym: 'K', ig: 440, fl: KFIRE, cols: ['#c4b8d8', '#d2c8e2', '#b4a8cc'] });
  def(LI, { k: 2, d: 1.2, name: 'Lithium', sym: 'Li', ig: 600, fl: RFIRE, cols: ['#d8c4c8', '#e4d2d6', '#c8b2b6'] });
  def(MG, { k: 2, d: 3, name: 'Magnesium', sym: 'Mg', c: 0.05, burn: 0.15, ig: 500, fl: WFIRE, cols: ['#dfe3e6', '#cfd5d9', '#eef1f3'] });
  def(ZN, { k: 2, d: 3.6, name: 'Zink', sym: 'Zn', c: 0.4, up: [420, ZNL], cols: ['#a9b4bf', '#b8c2cc', '#9aa6b2'] });
  def(CU, { k: 2, d: 4.6, name: 'Kupfer', sym: 'Cu', c: 0.45, up: [1085, CUL], cols: ['#c87533', '#b86a2c', '#d8844a'] });
  def(FE, { k: 2, d: 4.5, name: 'Eisen', sym: 'Fe', c: 0.35, up: [1538, IRONL], cols: ['#6f767e', '#7c848c', '#646b73'] });
  def(RUST, { k: 2, d: 4.2, name: 'Rost', sym: 'Fe₂O₃', cols: ['#a5482a', '#b85a34', '#8f3c22'] });
  def(AL, { k: 2, d: 3, name: 'Aluminium', sym: 'Al', c: 0.4, up: [660, ALL], cols: ['#dfe6ee', '#cdd6e0', '#eef3f8'] });
  def(AU, { k: 2, d: 6, name: 'Gold', sym: 'Au', c: 0.4, up: [1064, AUL], cols: ['#ffd24a', '#f2c02e', '#ffe27a'] });
  def(BRASS, { k: 2, d: 4.4, name: 'Messing', sym: 'CuZn', c: 0.4, up: [920, BRASSL], cols: ['#e0b84a', '#d2a83a', '#ecc862'] });
  // Flüssigkeiten
  def(WATER, { k: 3, d: 2, h: 2, name: 'Wasser', sym: 'H₂O', up: [100, STEAM, 140], dn: [0, ICE], cols: ['#2f86e0', '#3a90ea', '#2a7cd4'] });
  def(BRINE, { k: 3, d: 2.2, h: 2, name: 'Salzwasser', up: [102, STEAM, 140], res: [SALT, 0.4], dn: [-18, ICE], cols: ['#4a9ad8', '#56a4e0'] });
  def(SUGARW, { k: 3, d: 2.25, h: 2, name: 'Zuckerwasser', up: [102, STEAM, 140], res: [SUGAR, 0.4], dn: [-5, ICE], cols: ['#9cc8e6', '#a8d2ec'] });
  def(FIZZ, { k: 3, d: 2, name: 'Sprudelwasser', up: [40, WATER, 0, CO2], dn: [-2, ICE], cols: ['#7fc0f2', '#a6d6fa', '#6cb2ea'] });
  def(OIL, { k: 3, d: 1, name: 'Öl', burn: 0.5, ig: 320, cols: ['#8a6420', '#96702a', '#7c5818'] });
  def(HONEY, { k: 3, d: 2.5, name: 'Honig', visc: 0.8, cols: ['#d98a14', '#e2981e', '#cc7e0e'] });
  def(ALC, { k: 3, d: 0.8, name: 'Spiritus', sym: 'C₂H₅OH', burn: 0.6, ig: 400, fl: HFIRE, up: [78, ALCV, 60], cols: ['#d6c8f4', '#cbbcee'] });
  def(ACID, { k: 3, d: 2.1, name: 'Salzsäure', sym: 'HCl', up: [105, STEAM, 120], cols: ['#8aff3a', '#9cff50', '#7af02a'] });
  def(NAOH, { k: 3, d: 2.15, name: 'Natronlauge', sym: 'NaOH', up: [110, STEAM, 120], cols: ['#f08ad8', '#f49ade', '#e87ace'] });
  def(VINEGAR, { k: 3, d: 2, name: 'Essig', up: [101, STEAM, 120], cols: ['#e8dca0', '#efe4ae', '#e0d290'] });
  def(H2O2, { k: 3, d: 2.05, name: 'Wasserstoffperoxid', sym: 'H₂O₂', up: [106, [[O2, 1], [STEAM, 1]]], cols: ['#b9d6f2', '#c8e0f6', '#accdee'] });
  def(CAB, { k: 3, d: 2, name: 'Rotkohlsaft', up: [100, STEAM], dn: [0, ICE], cols: ['#7a3fa8', '#8648b4', '#70389c'] });
  def(CABR, { k: 3, d: 2, name: 'Rotkohlsaft (sauer)', up: [100, STEAM], dn: [0, ICE], cols: ['#e0305a', '#ea3e68', '#d2284f'] });
  def(CABG, { k: 3, d: 2, name: 'Rotkohlsaft (basisch)', up: [100, STEAM], dn: [0, ICE], cols: ['#1fa08a', '#28ae96', '#188f7c'] });
  def(CABY, { k: 3, d: 2, name: 'Rotkohlsaft (stark basisch)', up: [100, STEAM], dn: [0, ICE], cols: ['#e6d02a', '#f0dc3e', '#dac41e'] });
  def(BLUE, { k: 3, d: 2.15, name: 'Kupfersulfat-Lösung', up: [102, STEAM, 140], res: [CUSO4, 0.4], cols: ['#1a5fe0', '#2a70f0', '#1452cc'] });
  def(LIMEW, { k: 3, d: 2.02, name: 'Kalkwasser', up: [100, STEAM, 140], res: [CAOH, 0.2], cols: ['#8fbfe6', '#9ccaee'] });
  def(MILK, { k: 3, d: 2.03, name: 'trübes Kalkwasser', up: [100, STEAM, 140], res: [LIME, 0.2], cols: ['#e8eef4', '#dfe6ee', '#f4f8fb'] });
  def(CARAMEL, { k: 3, d: 2.4, name: 'Karamell', visc: 0.5, up: [330, COAL, 0, STEAM], cols: ['#b4601a', '#c26c22', '#a45414'] });
  def(IOD, { k: 3, d: 2.05, name: 'Iodlösung', up: [100, STEAM], cols: ['#a8501c', '#b45a22'] });
  def(IODB, { k: 3, d: 2.05, name: 'Iod-Stärke', up: [100, STEAM], cols: ['#1a1450', '#241c66', '#140e40'] });
  def(LUM, { k: 3, d: 2.05, name: 'Luminol-Lösung', cols: ['#c8e8c0', '#bce0b4'] });
  def(LUMG, { k: 3, d: 2.05, name: 'leuchtendes Luminol', cols: ['#4ae0ff', '#38c8ff', '#7af0ff'] });
  def(SULFL, { k: 3, d: 2.6, name: 'flüssiger Schwefel', visc: 0.4, c: 0.04, burn: 0.5, ig: 230, fl: SFIRE, dn: [105, SULF], cols: ['#c8641a', '#d87224'] });
  def(LAVA, { k: 3, d: 3, name: 'Lava', visc: 0.55, h: 14, c: 0.15, T0: 1250, dn: [800, STONE], cols: ['#ff5a14', '#ff7a1a', '#e84a0a', '#ffa030'] });
  def(MOLTEN, { k: 3, d: 4, name: 'flüssiges Glas', h: 3, T0: 1700, dn: [1250, GLASS], cols: ['#ffb347', '#ff9a2a', '#ffc870', '#ff8a1a'] });
  def(IRONL, { k: 3, d: 6, name: 'flüssiges Eisen', h: 3, T0: 1700, dn: [1450, FE], cols: ['#fff2b0', '#ffd860', '#ffb030', '#ffe48a'] });
  def(CUL, { k: 3, d: 5.6, name: 'flüssiges Kupfer', h: 3, T0: 1150, dn: [1040, CU], cols: ['#ff9a50', '#ff8438', '#ffb070'] });
  def(ALL, { k: 3, d: 3.4, name: 'flüssiges Aluminium', h: 3, T0: 720, dn: [630, AL], cols: ['#f6e6e0', '#ffe0d0', '#eed8d0'] });
  def(ZNL, { k: 3, d: 4.2, name: 'flüssiges Zink', h: 3, T0: 480, dn: [400, ZN], cols: ['#dfe4ea', '#d0d6de'] });
  def(AUL, { k: 3, d: 7, name: 'flüssiges Gold', h: 3, T0: 1130, dn: [1020, AU], cols: ['#ffc21a', '#ffd040', '#ffb400'] });
  def(BRASSL, { k: 3, d: 5, name: 'flüssiges Messing', h: 3, T0: 1000, dn: [870, BRASS], cols: ['#ffc65a', '#ffb840', '#ffd47a'] });
  def(LN2, { k: 3, d: 0.8, name: 'flüssiger Stickstoff', sym: 'N₂', T0: -196, up: [-196, N2, 70], cols: ['#d6f4ff', '#c2ecff', '#eafaff'] });
  // Kälte und Natur
  def(ICE, { name: 'Eis', sym: 'H₂O', T0: -8, up: [0, WATER, 50], cols: ['#bfe8ff', '#d4f0ff', '#aee0fa'] });
  def(SNOW, { k: 2, d: 1.4, name: 'Schnee', sym: 'H₂O', T0: -5, up: [0, WATER, 25], c: 0.06, cols: ['#ffffff', '#f2f8ff', '#e6f0fb'] });
  def(DRYICE, { k: 2, d: 2.6, name: 'Trockeneis', sym: 'CO₂', T0: -79, up: [-78, CO2, 70], cols: ['#eef4f8', '#dfe8ee', '#ffffff'] });
  def(PLANT, { name: 'Pflanze', burn: 0.3, ig: 300, cols: ['#3fae4a', '#36a040', '#4cbc56'] });
  def(BLOOM, { name: 'Blüte', burn: 0.3, ig: 300, cols: ['#ff7ab4', '#ffd24a', '#c88aff', '#ff9a6a'] });
  def(WOOD, { name: 'Holz', burn: 0.04, ig: 350, c: 0.08, cols: ['#8a5a30', '#96643a', '#7c4f28'] });
  def(EARTH, { k: 2, d: 3, name: 'Erde', cols: ['#6a4a30', '#745238', '#5e4028'] });
  def(MUD, { k: 2, d: 3.1, name: 'feuchte Erde', up: [100, EARTH, 80, STEAM], cols: ['#4a3220', '#523826', '#40291a'] });
  def(SEED, { k: 2, d: 2.6, name: 'Samen', burn: 0.2, ig: 300, cols: ['#d8b060', '#c8a050'] });
  def(FOAM, { k: 6, name: 'Schaum', cols: ['#ffd9ec', '#ffffff', '#ffc2e0', '#fff0f7'] });
  def(ROCKET, { k: 6, name: 'Rakete', cols: ['#fff6d0'] });
  // Gase: jedes hat seine eigene Farbe und sein eigenes Muster (pat: 0 voll, 1 Punkte, 2 waagrechte Streifen, 3 schräge Streifen)
  def(H2, { k: 4, g: 0.07, name: 'Wasserstoff', sym: 'H₂', pat: 1, cols: ['#ff5f86', '#ff7a9a'], a: 175 });
  def(HE, { k: 4, g: 0.14, name: 'Helium', sym: 'He', pat: 1, cols: ['#2fe0b4', '#56eac6'], a: 160 });
  def(CH4, { k: 4, g: 0.55, name: 'Erdgas (Methan)', sym: 'CH₄', pat: 3, cols: ['#ff9d2e', '#ffb050'], a: 165 });
  def(STEAM, { k: 4, g: 0.45, name: 'Wasserdampf', sym: 'H₂O', T0: 110, cols: ['#f4f9ff', '#e4eef8', '#ffffff'], a: 170 });
  def(ALCV, { k: 4, g: 0.8, name: 'Spiritus-Dampf', T0: 80, pat: 1, cols: ['#c39cff', '#d2b2ff'], a: 160 });
  def(N2, { k: 4, g: 0.97, name: 'Stickstoff', sym: 'N₂', pat: 2, cols: ['#8a6cff', '#9c82ff'], a: 135 });
  def(O2, { k: 4, g: 1.1, name: 'Sauerstoff', sym: 'O₂', cols: ['#2f9dff', '#4aaeff'], a: 150 });
  def(CO2, { k: 4, g: 1.53, name: 'Kohlendioxid', sym: 'CO₂', cols: ['#a9b0b7', '#b8c0c8'], a: 135 });
  def(SO2, { k: 4, g: 2.2, name: 'Schwefeldioxid', sym: 'SO₂', pat: 3, cols: ['#e8d9a0', '#f2e6b8'], a: 150 });
  def(CL2, { k: 4, g: 2.5, name: 'Chlor', sym: 'Cl₂', pat: 2, cols: ['#c2e01a', '#d2ee3a'], a: 165 });
  def(SMOKE, { k: 4, g: 0.8, name: 'Rauch', cols: ['#4a4a52', '#55555e', '#40404a'], a: 230 });
  // Flammen: u Sauerstoff je Takt, lim nötiger Rest-Sauerstoff, life [mindestens, Zufall], prod Abgas
  const flame = (id, name, T, u, lim, life, prod, cols, smoke = 0) => def(id, { k: 5, name, T0: T, u, lim, life, prod, smoke, cols });
  flame(FIRE, 'Feuer', 1000, 14, LOW, [20, 30], CO2, ['#ffdd55', '#ffaa22', '#ff6a10', '#e83a0a'], 0.07);
  flame(HFIRE, 'Brennerflamme', 1800, 5, LOW, [10, 14], CO2, ['#e0f0ff', '#8ab8ff', '#4a7aff', '#3050e0']);
  flame(KFIRE, 'violette Flamme', 1100, 2, LOW, [24, 30], 0, ['#e0a0ff', '#c070ff', '#a050f0', '#8040d0']);
  flame(GFIRE, 'grüne Flamme', 1400, 3, LOW, [20, 20], CO2, ['#d8ffb0', '#7af06a', '#3ad04a', '#20a040']);
  flame(YFIRE, 'gelbe Flamme', 1400, 3, LOW, [20, 20], CO2, ['#fff6a0', '#ffd820', '#ffc400', '#e8a000']);
  flame(RFIRE, 'rote Flamme', 1400, 3, LOW, [20, 20], CO2, ['#ff9ab0', '#ff3a5a', '#f01a40', '#b80e30']);
  flame(SFIRE, 'Schwefelflamme', 700, 30, 120, [26, 26], SO2, ['#c0c8ff', '#7a7aff', '#5a4ae8', '#3a2ab0']);
  flame(WFIRE, 'Magnesium-Flamme', 2400, 14, 0, [50, 40], MGO, ['#ffffff', '#f4f8ff', '#e8f0ff', '#dde8ff']);
  flame(FLASH, 'Knall', 1200, 0, 0, [5, 7], 0, ['#ffffff', '#fff0b0', '#ffd060', '#ff9a30']);

  // ---------- schnelle Tabellen ----------
  const F32 = (f, d) => { const a = new Float32Array(N).fill(d); M.forEach((m, i) => { const v = f(m); if (v !== undefined) a[i] = v; }); return a; };
  const KI = new Uint8Array(N); M.forEach((m, i) => { KI[i] = m.k; });
  const HC = F32(m => m.h, 1), CO = F32(m => m.c, 0.1), DE = F32(m => m.d, 0), GD = F32(m => m.g, 1);
  const UPT = F32(m => m.up && m.up[0], Infinity), DNT = F32(m => m.dn && m.dn[0], -Infinity), IGT = F32(m => m.ig, Infinity), BURN = F32(m => m.burn, 0);
  const table = (...ids) => { const a = new Uint8Array(N); ids.forEach(i => { a[i] = 1; }); return a; };
  const PASS = new Uint8Array(N); M.forEach((m, i) => { PASS[i] = m.k === 0 || m.k >= 4 ? 1 : 0; });      // hier kommt Gas durch
  const AIRY = new Uint8Array(N); M.forEach((m, i) => { AIRY[i] = m.k === 0 || m.k === 5 ? 1 : 0; });     // hier steckt Luft
  const FLOW = PASS.slice(); FLOW[FILTER] = 1;
  const WET = table(WATER, BRINE, H2O2, CAB, CABR, CABG, CABY, SUGARW, FIZZ, LIMEW, MILK, BLUE, VINEGAR, NAOH, ACID, IOD, IODB, LUM, LUMG), JUICE = table(CAB, CABR, CABG, CABY);
  const TINT = new Uint8Array(N); [[CU, GFIRE], [CUSO4, GFIRE], [CUSW, GFIRE], [CUO, GFIRE], [SALT, YFIRE], [BRINE, YFIRE], [LI, RFIRE], [K, KFIRE]].forEach(([a, b]) => { TINT[a] = b; });
  const TINTED = table(GFIRE, YFIRE, RFIRE, KFIRE);
  const isFire = t => KI[t] === 5;
  const isHot = t => isFire(t) || t === LAVA || t === MOLTEN || t === IRONL;
  const R = Math.random;
  const pickW = l => { let s = 0; for (const x of l) s += x[1]; s *= R(); for (const x of l) if ((s -= x[1]) <= 0) return x[0]; return l[0][0]; };
  const choose = to => Array.isArray(to) ? pickW(to) : to;

  // ---------- Gitter ----------
  function grid(S) {
    // So groß, dass die Versuche (etwa 116 × 60 Zellen) die freie Fläche zwischen den Leisten gut füllen
    const C = S.C || Math.max(3, Math.min(7, Math.floor((S.w > 760 ? S.w - (S.w > 1080 ? 650 : 530) : S.w) / 116), Math.floor(S.h / 72))), gw = Math.ceil(S.w / C), gh = Math.ceil(S.h / C), n = gw * gh;
    const cv = document.createElement('canvas'); cv.width = gw; cv.height = gh;
    const g = cv.getContext('2d'), img = g.createImageData(gw, gh);
    const gcv = document.createElement('canvas'); gcv.width = gw; gcv.height = gh;
    const gg = gcv.getContext('2d'), gimg = gg.createImageData(gw, gh);
    return { C, gw, gh, t: new Uint8Array(n), life: new Uint8Array(n), v: new Uint8Array(n), stamp: new Uint8Array(n), ox: new Uint16Array(n).fill(AIR), T: new Float32Array(n).fill(ROOM),
      open: new Uint8Array(n).fill(1), reg: new Uint16Array(n), regs: [], queue: new Int32Array(n), n: new Int32Array(N), ev: {}, mags: [], lamps: [], day: true, frame: 1, tick: 0,
      cv, g, img, px: new Uint32Array(img.data.buffer), gcv, gg, gimg, gpx: new Uint32Array(gimg.data.buffer), hot: 0 };
  }
  function clear(G) { G.charge = 0; G.t.fill(E); G.life.fill(0); G.ox.fill(AIR); G.T.fill(ROOM); G.open.fill(1); G.ev = {}; G.mags = []; G.lamps = []; regions(G); }
  const note = (G, tag, i) => { G.ev[tag] = (G.ev[tag] || 0) + 1; if (G.onNote && G.ev[tag] === 1) G.onNote(tag, i); };

  // Luft, die von einem neuen Stoff verdrängt wird, weicht in eine Nachbarzelle aus
  function spill(G, i) {
    const { gw, t, ox } = G, o = ox[i]; ox[i] = 0; if (!o || G.open[i]) return;
    for (const j of [i - gw, i + 1, i - 1, i + gw]) if (j >= 0 && j < t.length && AIRY[t[j]] && ox[j] < 60000) { ox[j] += o; return; }
  }
  function set(G, i, type, life) {
    const old = G.t[i], m = M[type];
    if (type === O2) { if (AIRY[old]) spill(G, i); G.ox[i] = PURE; }
    else if (AIRY[type]) { if (!AIRY[old] && old !== O2) G.ox[i] = G.open[i] ? AIR : 0; }
    else if (old === O2 || AIRY[old]) spill(G, i);
    G.t[i] = type; G.v[i] = R() * 4 | 0; G.stamp[i] = G.frame;
    G.life[i] = life ?? (m.life ? m.life[0] + (R() * m.life[1] | 0) : type === ROCKET ? 14 + (R() * 22 | 0) : type === FOAM ? 230 : type === CABR || type === CABG || type === CABY ? 3 : 0);
    if (m.T0 !== undefined) G.T[i] = m.T0;
  }
  function swap(G, a, b) {
    const { t, life, v, ox, T } = G;
    let q = t[a]; t[a] = t[b]; t[b] = q; q = life[a]; life[a] = life[b]; life[b] = q; q = v[a]; v[a] = v[b]; v[b] = q;
    q = ox[a]; ox[a] = ox[b]; ox[b] = q; q = T[a]; T[a] = T[b]; T[b] = q; G.stamp[a] = G.stamp[b] = G.frame;
  }

  // ---------- Räume: Was ist mit dem Bildrand oben verbunden (offen), was ist abgeschlossen? ----------
  function regions(G) {
    const { gw, gh, t, reg, open, queue, ox, T } = G, n = t.length; reg.fill(0); G.regs = []; G.n.fill(0);
    const magsT = [], lamps = []; let qn = 0, id = 1;
    const flood = (keep) => {
      const r = { id, vol: 0, o2: 0, heat: 0, gas: {}, glass: -1, open: id === 1 };
      for (let h = 0; h < qn; h++) {
        const i = queue[h], x = i % gw, tt = t[i]; r.vol++;
        if (keep) { r.o2 += ox[i]; r.heat += T[i]; if (KI[tt] === 4) r.gas[tt] = (r.gas[tt] || 0) + 1; }
        const f = j => { if (reg[j]) return; const a = t[j]; if (FLOW[a]) { reg[j] = id; queue[qn++] = j; } else if (a === GLASS && (r.glass < 0 || R() < 0.02)) r.glass = j; };
        if (i >= gw) f(i - gw); if (i < n - gw) f(i + gw); if (x > 0) f(i - 1); if (x < gw - 1) f(i + 1);
      }
      return r;
    };
    for (let x = 0; x < gw; x++) if (FLOW[t[x]]) { reg[x] = 1; queue[qn++] = x; }
    G.regs[1] = flood(false);
    for (let i = 0; i < n; i++) {
      const a = t[i]; G.n[a]++;
      if (a === MAGNET) { if (magsT.length < 60 || R() < 0.1) magsT.push(i); } else if (a === LAMP && lamps.length < 60) lamps.push(i);
      if (FLOW[a] && !reg[i]) { if (id >= 65000) continue; id++; qn = 0; reg[i] = id; queue[qn++] = i; const r = flood(true); if (r.vol >= 30) { r.T = r.heat / r.vol; r.p = (r.T + 273) / (ROOM + 273) * (1 + 4.5 * (r.gas[STEAM] || 0) / r.vol); G.regs[id] = r; } }
      open[i] = reg[i] === 1 ? 1 : 0;
    }
    G.mags = magsT; G.lamps = lamps;
  }
  // Zu viel Druck: Ein geschlossenes Glas platzt
  function pressure(S, G) {
    for (const r of G.regs) if (r && !r.open && r.p > 3.1 && r.glass >= 0 && r.gas[STEAM] > r.vol * 0.25) {
      const x = r.glass % G.gw, y = r.glass / G.gw | 0;
      disc(G, x, y, 7, j => { if (G.t[j] === GLASS) set(G, j, SHARD); }); boom(S, G, x, y, 5, FLASH, 0.2); note(G, 'platzen', r.glass); return;
    }
  }
  function disc(G, x, y, r, f) { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (dx * dx + dy * dy > r * r) continue; const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < G.gw && Y < G.gh) f(Y * G.gw + X, X, Y); } }

  // ---------- Sauerstoff ----------
  // Nimmt bis zu u Einheiten Sauerstoff aus der Zelle und ihren Nachbarn und sagt, wie viel es war (lim bleibt übrig)
  function takeOx(G, i, want, lim) {
    const { gw, t, ox } = G, x = i % gw; let u = want; let o = AIRY[t[i]] ? ox[i] - lim : 0;
    if (o > 0) { o = Math.min(o, u); ox[i] -= o; u -= o; if (u <= 0) return want; }
    const s = R() * 4 | 0;
    for (let k = 0; k < 4; k++) {
      const q = (s + k) & 3, j = q === 0 ? i - gw : q === 1 ? i + gw : q === 2 ? (x > 0 ? i - 1 : -1) : (x < gw - 1 ? i + 1 : -1);
      if (j < 0 || j >= t.length) continue;
      if (t[j] === O2) set(G, j, E);
      if (!AIRY[t[j]]) continue;
      o = ox[j] - lim; if (o <= 0) continue; o = Math.min(o, u); ox[j] -= o; u -= o; if (u <= 0) return want;
    }
    return want - u;
  }
  function hasOx(G, i, lim) {
    const { gw, t, ox } = G, x = i % gw, f = j => j >= 0 && j < t.length && (t[j] === O2 || AIRY[t[j]] && ox[j] > lim);
    return f(i) || f(i - gw) || f(i + gw) || x > 0 && f(i - 1) || x < gw - 1 && f(i + 1);
  }
  // Sauerstoff aus der Umgebung sammeln (für Knallgas): Menge, die gefunden wurde
  function gatherOx(G, x, y, need) {
    let got = 0;
    for (let r = 0; r <= 4 && got < need; r++) disc(G, x, y, r, j => { if (got >= need) return; if (G.t[j] === O2) set(G, j, E); if (AIRY[G.t[j]] && G.ox[j] > 50) { const o = Math.min(G.ox[j] - 50, need - got); G.ox[j] -= o; got += o; } });
    return got;
  }
  // Gas an einer freien Stelle neben oder über der Zelle entstehen lassen (sonst wartet die Reaktion)
  function emit(G, i, gas) {
    const { gw, t } = G, x = i % gw; let q = -1;
    if (i >= gw && t[i - gw] === E) q = i - gw; else if (x > 0 && t[i - 1] === E) q = i - 1; else if (x < gw - 1 && t[i + 1] === E) q = i + 1; else if (i + gw < t.length && t[i + gw] === E) q = i + gw;
    else for (let j = i - gw, k = 0; j >= 0 && k < 90; j -= gw, k++) { if (t[j] === E) { q = j; break; } if (KI[t[j]] === 1) break; }
    if (q < 0) return false;
    const T = G.T[i]; set(G, q, gas); if (M[gas].T0 === undefined) G.T[q] = T; return true;
  }

  function boom(S, G, x, y, r, fl, wetP = 0.5) {
    disc(G, x, y, r, j => {
      const tt = G.t[j];
      if (WET[tt] && tt !== ACID && tt !== NAOH) { if (R() < wetP) set(G, j, STEAM); }
      else if (tt === E || KI[tt] === 2 && BURN[tt] && R() < 0.4) set(G, j, fl);
    });
    const D = S.data, now = performance.now();
    if (now - (D.lastBoom || 0) > 120) {
      D.lastBoom = now; if (typeof BG !== 'undefined') { BG.shake(Math.min(8, r + 2), 220); const s = BG.U.sound(); if (s && s.noise) s.noise({ dur: 0.35, vol: 0.18, bus: 'sfx', lowpass: 700 }); }
    }
  }
  // Knallgas: 2 H₂ + O₂ → 2 H₂O. Ohne Sauerstoff passiert nichts.
  function bang(S, G, i, x, y) { if (gatherOx(G, x, y, PURE / 2) < PURE / 5) return false; set(G, i, STEAM); boom(S, G, x, y, 2, FLASH, 0.1); note(G, 'knallgas', i); return true; }
  const flameOf = (nt, fl) => nt === FWORK ? (R() < 0.16 ? ROCKET : FIRE) : M[nt].fl || (fl === HFIRE || TINTED[fl] || fl === FLASH ? FIRE : fl === WFIRE ? FIRE : fl);
  function ignite(G, j, fl) { const f = flameOf(G.t[j], fl); if (!hasOx(G, j, M[f].lim ?? LOW)) return false; if (G.t[j] === WOOD && R() < 0.35) { set(G, j, COAL); G.T[j] = 700; return true; } note(G, 'brennt', j);
    if (KI[G.t[j]] >= 2 && G.t[j] !== OIL) for (const q of [j - 1, j + 1, j - G.gw, j + G.gw]) if (G.t[q] === G.t[j] && R() < 0.6) G.T[q] = Math.max(G.T[q], IGT[G.t[j]] * 1.3 + 150);   // steckt den Nachbarn an
    set(G, j, f); return true; }
  // Thermit: Aluminium in Zelle i nimmt dem Rost daneben den Sauerstoff weg → gleißende Flamme und flüssiges Eisen (braucht keine Luft)
  function thermite(G, i) {
    const { gw, t } = G;
    for (const d of [gw, -gw, 1, -1]) if (t[i + d] === RUST) { set(G, i, FLASH, 40); G.T[i] = 2400; set(G, i + d, IRONL); G.T[i + d] = 2200; note(G, 'thermit', i); return true; }
    return false;
  }
  const BURST = ['#ff5a5a', '#ffd84a', '#6af08a', '#6ab4ff', '#d08aff', '#ffffff'];
  function burst(S, x, y) {
    const D = S.data, sp = D.sparks || (D.sparks = []), n = 34, c = BURST[R() * BURST.length | 0], c2 = BURST[R() * BURST.length | 0], v = 0.7 + R() * 0.6;
    if (sp.length > 600) return;
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + R() * 0.1, q = v * (k % 2 ? 1 : 0.55); sp.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, l: 1, c: k % 2 ? c : c2 }); }
    const now = performance.now(), s = typeof BG !== 'undefined' && BG.U.sound();
    if (now - (D.lastPop || 0) > 140) { D.lastPop = now; if (s && s.noise) s.noise({ dur: 0.25, vol: 0.1, bus: 'sfx', lowpass: 1400 }); }
  }
  function sparkle(S, x, y, n, c) { const sp = S.data.sparks || (S.data.sparks = []); if (sp.length < 600) for (let k = 0; k < n; k++) sp.push({ x, y, vx: (R() - 0.5) * 1.3, vy: -R() * 1.1, l: 0.6, c }); }

  // Eisen verbrennt nur, wenn viel mehr Sauerstoff da ist als in normaler Luft
  function eisenfunken(S, G, i, x, y) { const T = G.T[i]; let q = -1; disc(G, x, y, 12, j => { if (q < 0 && G.t[j] === O2) q = j; });
    if (q >= 0) { set(G, q, E); G.ox[q] -= 600; } else if (takeOx(G, i, 300, 300) < 100) return false;
    set(G, i, RUST); G.T[i] = Math.max(T, 1300); sparkle(S, x, y, 5, '#ffd890'); note(G, 'eisenfunken', i); return true; }

  // ---------- Schmelzen, Kochen, Gefrieren ----------
  // Beim Kochen bleibt die Temperatur stehen, bis genug Wärme da ist (Kochen braucht viel Wärme)
  function phase(G, i, tt) {
    const { T, life } = G, m = M[tt];
    if (T[i] > UPT[tt]) {
      const [at, to, need, gas] = m.up, over = (T[i] - at) * m.h;
      if (need) { T[i] = at; const l = life[i] + Math.floor(over / 2 + R()); if (l < need) { life[i] = l; return false; } }
      else if (R() > over / 40) return false;
      if (gas !== undefined && !emit(G, i, gas)) return false;
      if (m.up[3] === CO2 && tt === LIME) note(G, 'kalkbrennen', i);
      if (tt === CUSO4) note(G, 'entwaessert', i);
      // Das Wasser verdampft, der gelöste Stoff (res) bleibt liegen
      let x = choose(to); const t0 = T[i];
      if (m.res && R() < m.res[1]) { if (!emit(G, i, STEAM)) return false; x = m.res[0]; }
      set(G, i, x); if (M[x].T0 === undefined || M[x].k < 4) T[i] = Math.max(t0, at);
      note(G, 'zu' + x, i); if (tt === WATER) note(G, 'kocht', i); return true;
    }
    if (T[i] < DNT[tt]) {
      if (R() > (DNT[tt] - T[i]) / 30) return false;
      const t0 = T[i], to = m.dn[1]; set(G, i, to); T[i] = to === ICE ? Math.min(-1, t0 + 12) : t0; note(G, 'zu' + to, i); return true;
    }
    return false;
  }
  // Hitze auf eine Zelle (Hitze-Pinsel; der Laser mit power 15)
  function heat(S, G, j, x, y, power = 1) {
    const tt = G.t[j], top = power > 1 ? 3200 : 2000; if (G.T[j] < top) G.T[j] = Math.min(top, G.T[j] + 14 * power / Math.max(1, HC[tt]));
    if (tt === E || tt === WALL) return;
    if (G.T[j] > IGT[tt]) { if (ignite(G, j, FIRE)) return; }
    if (tt === H2 && G.T[j] > 500 && bang(S, G, j, x, y)) return;
    if (tt === AL && G.T[j] > 650 && thermite(G, j)) return;
    phase(G, j, tt);
  }

  // ---------- Reaktionen ----------
  // rx(A, B, Wahrscheinlichkeit, A wird zu, B wird zu, { t Mindest-Temperatur, q Wärme, gas, tag Entdeckung, f eigene Regel })
  const RX = new Array(N * N);
  const rx = (a, b, p, ta, tb, o = {}) => { RX[a * N + b] = Object.assign({ p, a: ta, b: tb }, o); if (a !== b) RX[b * N + a] = Object.assign({ p, a: tb, b: ta, flip: 1 }, o); };
  const SOME = id => [[E, 4], [id, 6]];   // löst sich zu einem Teil auf
  rx(WATER, SALT, 0.15, BRINE, SOME(SALT), { tag: 'salzwasser' });
  rx(WATER, SUGAR, 0.06, SUGARW, SOME(SUGAR), { tag: 'zuckerwasser' });
  rx(WATER, CUSO4, 0.05, BLUE, SOME(CUSO4), { tag: 'kupferloesung' });
  rx(WATER, CUSW, 0.25, SOME(WATER), CUSO4, { q: 15, tag: 'wassernachweis' });
  rx(STEAM, CUSW, 0.25, E, CUSO4, { tag: 'wassernachweis' });
  rx(WATER, CAO, 0.08, [[STEAM, 1], [E, 1], [WATER, 1]], CAOH, { q: 130, tag: 'kalkloeschen' });
  rx(WATER, CAOH, 0.08, LIMEW, [[E, 2], [CAOH, 8]], { tag: 'kalkwasser' });
  rx(LIMEW, CO2, 0.35, MILK, E, { tag: 'kalkprobe' });
  rx(LIMEW, FIZZ, 0.3, MILK, WATER, { tag: 'kalkprobe' });
  rx(WATER, CO2, 0.0025, FIZZ, E, { tag: 'sprudel' });
  rx(VINEGAR, SODA, 0.45, [[CO2, 1], [WATER, 1]], CO2, { tag: 'natronessig' });
  rx(ACID, SODA, 0.4, BRINE, CO2, { tag: 'natronessig' });
  rx(ACID, LIME, 0.15, [[ACID, 5], [WATER, 5]], CO2, { tag: 'kalksaeure' });
  rx(VINEGAR, LIME, 0.08, [[VINEGAR, 5], [WATER, 5]], CO2, { tag: 'kalksaeure' });
  rx(ACID, NAOH, 0.5, BRINE, BRINE, { q: 30, tag: 'neutral' });
  rx(VINEGAR, NAOH, 0.4, WATER, WATER, { q: 15, tag: 'neutral' });
  rx(ACID, CAOH, 0.1, WATER, SOME(CAOH), { q: 15, tag: 'neutral' });
  for (const [me, p] of [[ZN, 0.1], [FE, 0.035], [AL, 0.08], [MG, 0.25]]) { rx(ACID, me, p, [[H2, 3], [ACID, 4], [WATER, 3]], H2, { q: 4, tag: 'metallsaeure' }); rx(VINEGAR, me, p / 8, [[H2, 2], [VINEGAR, 5], [WATER, 3]], H2, { tag: 'metallsaeure' }); }
  rx(NAOH, AL, 0.08, [[H2, 3], [NAOH, 5], [WATER, 2]], H2, { q: 4, tag: 'metalllauge' });
  rx(ACID, RUST, 0.03, [[ACID, 1], [WATER, 1]], E, { tag: 'entrostet' });
  rx(VINEGAR, RUST, 0.01, [[VINEGAR, 1], [WATER, 1]], E, { tag: 'entrostet' });
  rx(ACID, CUO, 0.06, BLUE, E, { tag: 'kupferloesung' });
  for (const me of [FE, ZN, AL, MG]) rx(BLUE, me, 0.04, WATER, CU, { tag: 'verkupfert' });
  rx(ACID, PLANT, 0.05, SOME(ACID), SMOKE); rx(ACID, BLOOM, 0.05, SOME(ACID), SMOKE); rx(ACID, SEED, 0.03, ACID, SMOKE); rx(ACID, WOOD, 0.004, WATER, COAL); rx(ACID, STONE, 0.01, SOME(ACID), SMOKE); rx(ACID, CONC, 0.01, SOME(ACID), CO2);
  rx(ACID, CAO, 0.1, WATER, SOME(CAO), { q: 30 }); rx(ACID, MGO, 0.05, WATER, E);
  rx(FE, WATER, 0.0015, RUST, null, { tag: 'rostet' }); rx(FE, BRINE, 0.006, RUST, null, { tag: 'rostet' });
  const alkali = (a, r, fl) => { for (let w = 0; w < N; w++) if (WET[w]) rx(a, w, 1, null, null, { f: (S, G, i, j) => { const x = i % G.gw, y = i / G.gw | 0; set(G, i, E); if (R() < 0.6) set(G, j, w === WATER ? NAOH : w); boom(S, G, x, y, r, hasOx(G, i, 60) ? fl : FLASH, 0.35); if (y > 2) emit(G, i, H2); note(G, 'alkali', i); return true; } }); };
  alkali(LI, 2, RFIRE); alkali(NA, 3, YFIRE); alkali(K, 5, KFIRE);
  rx(NA, CL2, 0.2, SALT, SOME(CL2), { q: 500, tag: 'salzausgas', f: (S, G, i) => { if (R() < 0.4) emit(G, i, YFIRE); } });
  rx(H2, CL2, 0.4, ACID, E, { t: 250, tag: 'chlorknall', f: (S, G, i) => boom(S, G, i % G.gw, i / G.gw | 0, 2, FLASH, 0) });
  for (const c of [CAB, CABR, CABG, CABY, BLUE, IODB, PLANT, BLOOM]) if (c !== BLUE) rx(CL2, c, 0.05, [[CL2, 7], [E, 3]], c === PLANT || c === BLOOM ? STARCH : WATER, { tag: 'bleichen' });
  rx(SO2, WATER, 0.03, E, ACID, { tag: 'saurerregen' }); rx(SO2, STEAM, 0.05, E, ACID, { tag: 'saurerregen' }); rx(SO2, CAB, 0.1, E, CABR, { tag: 'saurerregen' });
  rx(ICE, SALT, 0.03, BRINE, SOME(SALT), { q: -22, tag: 'kaelte' }); rx(SNOW, SALT, 0.05, BRINE, SOME(SALT), { q: -22, tag: 'kaelte' });
  rx(RUST, COAL, 0.05, IRONL, CO2, { t: 900, tag: 'hochofen' });
  rx(RUST, H2, 0.1, FE, STEAM, { t: 500 });
  rx(CUO, COAL, 0.06, CU, CO2, { t: 650, tag: 'kupfergewinnung' });
  rx(CUO, H2, 0.12, CU, STEAM, { t: 250, tag: 'kupfergewinnung' });
  rx(FE, O2, 0.25, RUST, E, { t: 250, q: 420, tag: 'eisenfunken', f: (S, G, i) => sparkle(S, i % G.gw, i / G.gw | 0, 5, '#ffd890') });
  rx(IRONL, O2, 0.12, RUST, E, { tag: 'eisenfunken', f: (S, G, i) => sparkle(S, i % G.gw, i / G.gw | 0, 5, '#ffd890') });
  rx(CUL, ZNL, 0.3, BRASSL, BRASSL, { tag: 'messing' }); rx(CUL, ZN, 0.3, BRASSL, BRASSL, { tag: 'messing' }); rx(CU, ZNL, 0.02, BRASSL, BRASSL, { t: 700, tag: 'messing' });
  rx(H2O2, YEAST, 1, FOAM, [[FOAM, 12], [YEAST, 88]], { tag: 'schaum' });
  rx(H2O2, RUST, 0.02, [[O2, 1], [WATER, 1]], null, { tag: 'sauerstoffaus' }); rx(H2O2, CUO, 0.03, [[O2, 1], [WATER, 1]], null, { tag: 'sauerstoffaus' });
  rx(SUGARW, YEAST, 0.02, [[ALC, 1], [WATER, 1], [SUGARW, 2]], null, { gas: CO2, tag: 'gaerung', max: 60 });
  rx(IOD, STARCH, 0.3, IODB, IODB, { tag: 'staerke' }); rx(IODB, IOD, 0.05, IODB, IODB);
  rx(LUM, H2O2, 0.35, LUMG, LUMG, { tag: 'leuchten' }); rx(LUMG, LUM, 0.01, LUMG, LUMG);
  rx(EARTH, WATER, 0.06, MUD, SOME(WATER)); rx(MUD, EARTH, 0.03, EARTH, MUD);
  rx(CEMENT, WATER, 0.04, CONC, SOME(WATER), { q: 5, tag: 'beton' }); rx(CONC, CEMENT, 0.004, CONC, CONC);
  for (const s of [ACID, VINEGAR]) rx(CAB, s, 1, CABR, CABR, { tag: 'sauer' });
  for (const s of [LIMEW, CAOH]) rx(CAB, s, 0.4, CABG, s === LIMEW ? CABG : null, { tag: 'basisch' });
  rx(CAB, SODA, 0.2, CABG, CABG, { tag: 'basisch' }); rx(CAB, LIME, 0.01, CABG, null, { tag: 'basisch' }); rx(CAB, NAOH, 1, CABG, CABG, { tag: 'basisch' });
  rx(CABG, NAOH, 0.6, CABY, CABY, { tag: 'starkbasisch' }); rx(CABY, CABG, 0.02, CABY, CABY);
  rx(CABR, CABG, 1, CAB, [[CAB, 85], [CO2, 15]], { tag: 'neutral' }); rx(CABR, CABY, 0.5, CAB, CABG); rx(CABR, NAOH, 0.6, CAB, CAB); rx(CABR, SODA, 0.2, CAB, CO2); rx(CABG, ACID, 0.6, CAB, CABR); rx(CABG, VINEGAR, 0.6, CAB, CAB); rx(CABY, ACID, 0.6, CAB, CAB); rx(CABY, VINEGAR, 0.6, CABG, CAB);
  // heißes Fett und Wasser: Das Wasser verdampft schlagartig und reißt das brennende Fett mit
  rx(OIL, WATER, 0.5, null, null, { t: 180, f: (S, G, i, j) => { const w = G.t[i] === WATER ? i : j, o = w === i ? j : i; if (G.T[o] < 180) return true; const x = w % G.gw, y = w / G.gw | 0; set(G, w, STEAM); disc(G, x, y, 9, q => { if (G.t[q] === E && R() < 0.35) set(G, q, FIRE); }); boom(S, G, x, y, 3, FIRE, 0.2); note(G, 'fettbrand', w); return true; } });
  rx(DRYICE, WATER, 0.05, CO2, null, { q: -6, tag: 'nebel', gas: STEAM });
  rx(LN2, LAVA, 0.4, N2, STONE, { tag: 'schockkalt' }); rx(LN2, IRONL, 0.4, N2, FE); rx(LN2, MOLTEN, 0.4, N2, GLASS);
  rx(LAVA, SAND, 0.002, null, GLASS);

  function react(S, G, r, i, j) {
    const { T } = G;
    if (r.t !== undefined && T[i] < r.t && T[j] < r.t || r.max !== undefined && T[i] > r.max) return false;
    if (r.gas !== undefined && !emit(G, i, r.gas)) return false;
    const ti = T[i], tj = T[j];
    if (r.a !== null || r.b !== null) {
      if (r.a !== null) { const a = choose(r.a); if (a !== G.t[i]) { set(G, i, a); if (M[a].T0 === undefined) T[i] = ti; } }
      if (r.b !== null) { const b = choose(r.b); if (b !== G.t[j]) { set(G, j, b); if (M[b].T0 === undefined) T[j] = tj; } }
      if (r.q) { T[i] += r.q / Math.max(0.3, HC[G.t[i]]); T[j] += r.q / Math.max(0.3, HC[G.t[j]]); if (r.q < 0) { T[i] = Math.max(-21, T[i]); T[j] = Math.max(-21, T[j]); } }
    }
    if (r.tag) note(G, r.tag, i);
    if (r.f) r.f(S, G, i, j);
    return true;
  }

  // ---------- Wärme und Luft gleichen sich zwischen Nachbarn aus ----------
  function fields(G) {
    const { gw, gh, t, ox, T, open } = G, f = G.tick & 1;
    for (let y = 0; y < gh; y++) {
      const e = y * gw + gw - 1;
      for (let i = y * gw + f; i < e; i += 2) {
        const j = i + 1, a = t[i], b = t[j], d = T[i] - T[j];
        if (d > 0.4 || d < -0.4) { const ca = CO[a], cb = CO[b], q = (ca < cb ? ca : cb) * d; T[i] -= q / HC[a]; T[j] += q / HC[b]; }
        if (AIRY[a]) {
          if (open[i]) { ox[i] = AIR; if (a === E) T[i] += (ROOM - T[i]) * 0.06; }
          else if (AIRY[b] && ox[i] !== ox[j]) { const s = ox[i] + ox[j], h = (s + f) >> 1; ox[i] = h; ox[j] = s - h; }
        }
      }
    }
    for (let y = f; y < gh - 1; y += 2) {
      for (let i = y * gw, e = i + gw; i < e; i++) {
        const j = i + gw, a = t[i], b = t[j], d = T[i] - T[j];
        if (d > 0.4 || d < -0.4) {
          if (d < 0 && a === b && (a === E || KI[a] === 3)) { const q = T[i]; T[i] = T[j]; T[j] = q; }   // Warmes steigt auf
          else { const ca = CO[a], cb = CO[b], q = (ca < cb ? ca : cb) * d; T[i] -= q / HC[a]; T[j] += q / HC[b]; }
        }
        if (AIRY[a] && AIRY[b] && ox[i] !== ox[j]) { const s = ox[i] + ox[j], h = (s + (i & 1)) >> 1; ox[i] = h; ox[j] = s - h; }
      }
    }
  }
  const lit = (G, x, y) => { if (G.day) return true; for (const l of G.lamps) { const dx = l % G.gw - x, dy = (l / G.gw | 0) - y; if (dx * dx + dy * dy < 2500) return true; } return false; };

  // ---------- ein Simulationsschritt ----------
  function step(S, G) {
    const { gw, gh, t, life, stamp, T } = G;
    G.frame = G.frame === 255 ? 1 : G.frame + 1; G.tick++;
    if (G.tick % 12 === 1) { regions(G); pressure(S, G); }
    fields(G);
    const F = G.frame, flip = F & 1, open = G.open;
    for (let y = gh - 1; y >= 0; y--) {
      const row = y * gw;
      for (let xi = 0; xi < gw; xi++) {
        const x = flip ? xi : gw - 1 - xi, i = row + x, tt = t[i];
        if (tt === E || tt === WALL || stamp[i] === F) continue;
        if (T[i] > IGT[tt] && R() < 0.7 && ignite(G, i, FIRE)) continue;
        if ((T[i] > UPT[tt] || T[i] < DNT[tt]) && phase(G, i, tt)) continue;
        if (tt === GLASS) continue;
        const q4 = R() * 4 | 0, up = i - gw, dn = i + gw;
        const j = q4 === 0 ? (y > 0 ? up : -1) : q4 === 1 ? (y < gh - 1 ? dn : -1) : q4 === 2 ? (x > 0 ? i - 1 : -1) : (x < gw - 1 ? i + 1 : -1), nt = j >= 0 ? t[j] : WALL;
        const k = KI[tt];
        if (j >= 0) { const r = RX[tt * N + nt]; if (r !== undefined && R() < r.p && react(S, G, r, i, j)) continue; }

        // --- eigene Regeln ---
        if (k === 5) {
          const m = M[tt], got = m.u ? takeOx(G, i, m.u, m.lim) : 0;
          if (m.prod && got && R() < got / PURE) { note(G, 'abgas' + m.prod, i); if (m.prod === CO2 && open[i] && R() < 0.75) set(G, i, E); else { set(G, i, m.prod); T[i] = 250; } continue; }
          if (got >= m.u) { if (T[i] < m.T0) T[i] = m.T0; } else { life[i] = life[i] > 7 ? life[i] - 7 : 1; note(G, 'erstickt', i); }
          if (j >= 0) {
            if (nt === H2) { if (bang(S, G, j, x, y)) continue; }
            else if (nt === CH4 || nt === ALCV) { if (hasOx(G, j, LOW)) { set(G, j, HFIRE, 26); note(G, 'gasflamme', j); } }
            else if (nt === CO2) { if (tt === WFIRE) { set(G, j, COAL); T[j] = 300; life[i] = Math.min(250, life[i] + 25); note(G, 'mgco2', j); } else { life[i] = life[i] > 5 ? life[i] - 4 : 1; note(G, 'geloescht', i); } }
            else if (nt === O2) { set(G, j, tt === HFIRE ? FIRE : tt, 55); life[i] = Math.max(life[i], 45); note(G, 'angefacht', j); }
            else if (TINT[nt] && tt !== FLASH && tt !== WFIRE) { if (tt !== TINT[nt]) { t[i] = TINT[nt]; life[i] = Math.max(life[i], 24); } note(G, 'farbe' + TINT[nt], i); }
            else if (nt === CANDLE) { if (!life[j] && j >= gw && PASS[t[j - gw]] && hasOx(G, j, LOW + 20)) { life[j] = 250; note(G, 'kerzean', j); } }
            else if (BURN[nt] && R() < BURN[nt]) ignite(G, j, tt);
            else if (nt === AL && T[i] > 1900 && R() < 0.3) thermite(G, j);
            else if (WET[nt] && tt !== FLASH) { T[j] += 24; if (tt === FIRE || tt === KFIRE) { set(G, i, STEAM); continue; } }
          }
          if (life[i] <= 1) { if (tt === WFIRE && R() < 0.4) set(G, i, MGO); else if (M[tt].smoke && R() < M[tt].smoke) { set(G, i, SMOKE); } else set(G, i, E); continue; }
          life[i]--;
        } else if (k === 4) {
          if (tt === H2) { if (j >= 0 && (T[j] > 570 || T[i] > 570) && bang(S, G, i, x, y)) continue; }
          else if (tt === STEAM) {
            if (T[i] < 92) {
              const kk = j >= 0 ? KI[nt] : 1;
              if ((kk >= 1 && kk <= 3 && R() < (j < 0 ? 0.05 : 0.13 * (90 - T[j]) / 90)) || R() < 0.0006) { set(G, i, WATER); T[i] = 60; if (j >= 0 && kk && kk < 4) T[j] += 60 / HC[nt]; note(G, 'kondens', i); continue; }
            }
          } else if (tt === ALCV) { if (T[i] < 68 && j >= 0 && KI[nt] >= 1 && KI[nt] <= 3 && T[j] < 65 && R() < 0.12) { set(G, i, ALC); T[i] = 50; T[j] += 10; note(G, 'kondens', i); continue; } }
          else if (tt === O2) {   // verdünnt sich mit verbrauchter Luft; im Freien mischt er sich mit der Luft
            if (nt === E && (open[i] ? R() < 0.004 : G.ox[j] < AIR - 15 && R() < 0.2)) { set(G, i, E); continue; }
          } else if (tt === N2) { if (open[i] && nt === E && R() < 0.003) { set(G, i, E); continue; } }
          else if (tt === CO2 || tt === SO2 || tt === CL2) { if (open[i] && y > 0 && t[up] === E && R() < 0.0008) { set(G, i, E); continue; } }
        } else if (tt === BURNER) {
          if (R() < 0.5) { const got = takeOx(G, i, 3, life[i] ? LOW : LOW + 25); if (got && R() < got / PURE) emit(G, i, CO2); if (got >= 3) { if (!life[i]) note(G, 'brenneran', i); life[i] = 40; } else { let b = 0; for (const n of [up, dn, i - 1, i + 1]) if (n >= 0 && n < t.length && t[n] === BURNER && life[n] > b) b = life[n]; if (b > life[i] + 1) life[i] = b - 1; else if (life[i]) { life[i]--; if (!life[i]) note(G, 'brenneraus', i); } } }
          if (life[i]) { T[i] = 1300; if (y > 0 && t[up] === E && G.ox[up] > LOW && R() < 0.7) set(G, up, HFIRE); }
          continue;
        } else if (tt === CANDLE) {
          if (life[i]) {
            if (y > 0 && PASS[t[up]] && takeOx(G, i, 1, LOW)) {
              if (R() < 1 / PURE) emit(G, i, CO2);
              if (t[up] === E && R() < 0.4) set(G, up, FIRE, 6 + (R() * 8 | 0));
              T[i] = 60; if (R() < 0.05 && --life[i] < 2) { set(G, i, E); if (y < gh - 1 && t[dn] === CANDLE) life[dn] = 250; }
            } else if (R() < 0.3) { life[i] = 0; note(G, 'kerzeaus', i); emit(G, i, SMOKE); }
          } else if (T[i] > 400 && y > 0 && PASS[t[up]]) life[i] = 250;
          continue;
        } else if (tt === HOT) { T[i] = 550; continue; }
        else if (tt === COLD) { T[i] = 2; continue; }
        else if (tt === COAL) {
          if (T[i] > 580 && R() < 0.5 && takeOx(G, i, 16, 60) > 8) {
            T[i] = Math.min(1500, T[i] + 14); note(G, 'glut', i); if (life[i]++ > 74) { set(G, i, CO2); T[i] = 300; note(G, 'abgas' + CO2, i); continue; }
            if (y > 0 && t[up] === E && R() < 0.02) set(G, up, FIRE, 12);
          }
        } else if (tt === WOOD) {
          if (T[i] > 420 && R() < 0.05 && emit(G, i, R() < 0.5 ? CH4 : SMOKE)) { set(G, i, COAL); note(G, 'holzkohle', i); }
          continue;
        } else if (tt === CU) { if (T[i] > 350 && R() < 0.02 && takeOx(G, i, 200, 40) > 80) { set(G, i, CUO); note(G, 'kupferoxid', i); continue; } }
        else if (tt === AL) { if (T[i] > 650 && nt === RUST && thermite(G, i)) continue; }
        else if (tt === PLANT) { plant(G, i, j, nt, x, y); continue; }
        else if (tt === SEED) { if ((nt === MUD || nt === WATER) && T[i] > 5 && T[i] < 45 && R() < 0.01 && y > 0 && (PASS[t[up]] || t[up] === WATER)) { set(G, i, PLANT, 16 + (R() * 16 | 0)); note(G, 'keimt', i); continue; } }
        else if (tt === MAGNET || tt === LAMP || tt === FILTER || tt === CONC || tt === BLOOM) continue;
        else if (tt === ELP || tt === ELN) {
          if (j >= 0 && G.n[ELP] && G.n[ELN] && WET[nt] && nt !== H2O2) {
            const strong = nt !== WATER;   // Salz, Säure und Lauge leiten den Strom viel besser als reines Wasser
            // Beide Pole hängen am selben Strom: Für ein O₂ müssen zwei H₂ entstanden sein (für ein Cl₂ eines)
            const cost = nt === BRINE || nt === ACID ? 1 : 2, q0 = G.charge || 0, may = tt === ELN ? q0 < 30 : q0 >= cost;
            if (may && R() < (strong ? 0.06 : 0.02)) {
              G.charge = tt === ELN ? q0 + 1 : q0 - cost;
              if (tt === ELN) { set(G, j, H2); T[j] = ROOM; if (nt === BRINE && R() < 0.5) { for (const q of [j - 1, j + 1, j + gw]) if (t[q] === BRINE) { set(G, q, NAOH); break; } } }
              else if (nt === BLUE) set(G, j, O2); else set(G, j, nt === BRINE || nt === ACID ? CL2 : O2);
              T[j] = ROOM; note(G, tt === ELN ? 'elektro' : nt === BRINE ? 'chlor' : 'elektro', j);
            }
            if (tt === ELN && nt === BLUE && R() < 0.05) { set(G, j, CU); note(G, 'verkupfert', j); }
          }
          continue;
        } else if (tt === TAP) {
          if (!life[i]) { if (j >= 0 && nt !== TAP && (KI[nt] >= 2 && KI[nt] <= 4)) life[i] = nt; else if (nt === TAP) life[i] = life[j]; }
          else if (nt === E && R() < 0.12) { const m = life[i]; set(G, j, m); if (M[m].T0 === undefined) T[j] = ROOM; }
          continue;
        } else if (tt === DRAIN) { if (j >= 0 && (KI[nt] >= 2) && R() < 0.6) { set(G, j, E); G.ox[j] = AIR; } else if (nt === E) G.ox[j] = AIR; continue; }
        else if (tt === FE) {
          if (T[i] > 700 && j >= 0 && PASS[nt] && R() < 0.05 && eisenfunken(S, G, i, x, y)) continue;
          if (nt === SALT && G.n[BRINE] > 30 && R() < 0.004) { set(G, i, RUST); note(G, 'rostet', i); continue; }
          if (nt === RUST) { const w = t[2 * j - i]; if (w === BRINE ? R() < 0.004 : w === WATER && R() < 0.0006) { set(G, i, RUST); note(G, 'rostet', i); continue; } }   // Rost ist porös, es geht darunter weiter
          if (G.mags.length && pull(G, i, x, y)) continue;
        }
        else if (tt === MILK) { if (R() < 0.0004) { set(G, i, R() < 0.25 ? LIME : WATER); continue; } }
        else if (tt === LUMG) { if (R() < 0.0012) { set(G, i, WATER); continue; } }
        else if (tt === WATER) { if (nt === ICE && T[i] < 4 && R() < 0.02) { set(G, i, ICE); T[i] = -1; continue; } }
        else if (tt === LN2) {
          if (WET[nt] && R() < 0.35) { T[j] -= 45; if (T[j] < -2 && nt !== ACID && nt !== NAOH) { set(G, j, ICE); T[j] = -40; note(G, 'schockfrost', j); } if (R() < 0.5) { set(G, i, N2); T[i] = -120; continue; } }
          else if (nt === E && j === up && R() < 0.01) set(G, j, STEAM);
        } else if (tt === LAVA || tt === MOLTEN || tt === IRONL) {
          if (j >= 0) {
            if (WET[nt]) { set(G, i, tt === LAVA ? STONE : tt === IRONL ? FE : GLASS); T[i] = 300; set(G, j, STEAM); T[j] = 180; note(G, 'abgeschreckt', i); continue; }
            if (BURN[nt] && R() < 0.4) ignite(G, j, FIRE);
            else if (nt === AL && R() < 0.2) thermite(G, j);
            else if (tt === IRONL && PASS[nt] && R() < 0.05 && eisenfunken(S, G, i, x, y)) continue;
            else if (nt === ICE || nt === SNOW) { set(G, j, WATER); T[j] = 40; }
          }
        } else if (tt === FOAM) { foam(G, i, j, nt, x, y); continue; }
        else if (tt === ROCKET) {
          const u2 = i - gw * 2;
          if (u2 < 0 || life[i] <= 1 || !PASS[t[u2]] || !PASS[t[up]]) { if (life[i] > 10 && u2 >= 0) { set(G, i, FIRE); continue; } burst(S, x, y); note(G, 'feuerwerk', i); set(G, i, E); continue; }
          if (t[u2] !== E) swap(G, i, u2); else set(G, u2, ROCKET, life[i] - 1);
          if (t[i] === ROCKET) set(G, i, FIRE, 9); continue;
        }
        if (JUICE[tt] && tt !== CAB && nt === CAB && life[i] > 0) { if (R() < 0.1) { life[i]--; set(G, j, tt, life[i]); } }

        // --- Bewegung ---
        if (k === 2) {
          if (y >= gh - 1) continue;
          if (canSink(tt, t[dn])) { swap(G, i, dn); continue; }
          const dir = R() < 0.5 ? -1 : 1;
          for (let s = 0; s < 2; s++) { const d = s ? -dir : dir, xx = x + d; if (xx < 0 || xx >= gw) continue; if (KI[t[i + d]] !== 1 && canSink(tt, t[dn + d]) && R() < 0.9) { swap(G, i, dn + d); break; } }
        } else if (k === 3) {
          const vi = M[tt].visc; if (vi && R() < vi) continue;
          if (y < gh - 1) {
            if (canSink(tt, t[dn])) { swap(G, i, dn); continue; }
            if ((t[dn] === FILTER || t[dn] === SAND) && R() < 0.35) {   // durch Filter und Sand sickert Flüssigkeit hindurch
              let q = dn, n = 0, fl = false; while (q < t.length && (t[q] === FILTER || t[q] === SAND) && n++ < 24) { fl = fl || t[q] === FILTER; q += gw; }
              if (q < t.length && PASS[t[q]] && (n < 6 || R() < 0.3)) { swap(G, i, q); if (fl) note(G, 'filter', q); continue; }
            }
            const dir = R() < 0.5 ? -1 : 1; let moved = false;
            for (let s = 0; s < 2; s++) { const d = s ? -dir : dir, xx = x + d; if (xx < 0 || xx >= gw) continue; if (KI[t[i + d]] !== 1 && canSink(tt, t[dn + d])) { swap(G, i, dn + d); moved = true; break; } }
            if (moved) continue;
          }
          if (WET[tt] && WET[nt] && nt !== tt && R() < 0.08) { swap(G, i, j); continue; }   // mischt sich langsam
          const dir = R() < 0.5 ? -1 : 1, reach = tt === OIL ? 2 : vi ? 1 : 3; let to = -1;
          for (let s = 1; s <= reach; s++) { const xx = x + dir * s; if (xx < 0 || xx >= gw) break; const q = i + dir * s; if (PASS[t[q]] && t[q] !== FOAM) to = q; else break; }
          if (to >= 0) swap(G, i, to);
        } else if (k === 4) gas(G, i, tt, x, y);
        else if (k === 5) {
          if (y === 0) { set(G, i, E); continue; }
          if (tt === SFIRE ? R() < 0.85 : tt === WFIRE && R() < 0.6) continue;   // diese Flammen bleiben dicht am Stoff
          const dx = (R() * 3 | 0) - 1, xx = x + dx;
          if (xx >= 0 && xx < gw && t[up + dx] === E && (dx === 0 || PASS[t[up]] || PASS[t[i + dx]])) { swap(G, i, up + dx); continue; }
          if (t[up] === E) { swap(G, i, up); continue; }
          const s = R() < 0.5 ? -1 : 1; if (x + s >= 0 && x + s < gw && t[i + s] === E && R() < 0.6) swap(G, i, i + s);
        }
      }
    }
  }
  // Gase: leichte steigen, schwere sinken, alle verteilen sich. Warmes Gas ist leichter. Weg geht es nur am offenen Bildrand.
  function gas(G, i, tt, x, y) {
    const { gw, gh, t, T, open } = G, g = GD[tt] * 293 / Math.max(80, T[i] + 273), b = 1 - g, r = R(), pv = Math.min(0.8, 0.12 + Math.abs(b) * 0.9);
    let dy = 0, dx = 0;
    if (r < pv) { dy = b > 0 ? -1 : 1; dx = (R() * 3 | 0) - 1; } else if (r < pv + 0.05) dy = b > 0 ? 1 : -1; else dx = R() < 0.5 ? -1 : 1;
    for (let n = 0; n < 2; n++) {
      const X = x + dx, Y = y + dy;
      if (X < 0 || X >= gw || Y < 0) { if (open[i]) { set(G, i, E); return; } }
      else if (Y < gh) {
        const q = Y * gw + X, a = t[q];
        if (a !== tt && (!dx || !dy || PASS[t[i + dx]] || PASS[t[i + dy * gw]])) {
          if (a === E) { swap(G, i, q); return; }
          if (KI[a] === 4 && (dy === 0 ? R() < 0.25 : (dy < 0) === (g < GD[a] * 293 / Math.max(80, T[q] + 273)) && R() < 0.6)) { swap(G, i, q); return; }
          if (a === FILTER && dy) { const q2 = q + dy * gw * 2; for (const z of [q + dy * gw, q2]) if (z >= 0 && z < t.length && t[z] === E) { swap(G, i, z); return; } }
        }
      }
      if (n || !dy) return; dy = 0; dx = R() < 0.5 ? -1 : 1;   // oben oder unten versperrt: zur Seite
    }
  }
  function canSink(a, b) {
    if (PASS[b]) return b === FOAM ? R() < 0.08 : true;
    if (KI[b] !== 3 || DE[a] <= DE[b]) return false;
    return R() < (WET[a] && WET[b] ? 0.012 * (DE[a] - DE[b]) : M[b].visc ? 0.12 : KI[a] === 3 ? 0.06 : 0.6);   // Mischbares schichtet sich kaum
  }
  function foam(G, i, j, nt, x, y) {
    const { gw, gh, t, life } = G;
    if (life[i] > 200) {            // wächst: neuer Schaum quillt oben oder an der Seite heraus
      let q = i; for (let n = 0; n < 60 && q >= gw && t[q] === FOAM; n++) q -= gw;
      if (j >= 0 && nt === E && R() < 0.5) q = j;
      if (t[q] === E) { life[i] -= 10; set(G, q, FOAM, life[i]); } else if (R() < 0.05) life[i] -= 10;
      if (nt === H2O2 && life[i] > 150 && R() < 0.5) { set(G, j, FOAM); return; }
    } else if (nt === H2O2 && life[i] > 150 && R() < 0.06) { set(G, j, FOAM); return; }   // die Hefe steckt jetzt im Schaum
    else if (R() < 0.35) { if (life[i] <= 1) { const r = R(); set(G, i, r < 0.06 ? WATER : r < 0.14 ? O2 : E); if (t[i] === E && !G.open[i]) G.ox[i] = AIR; return; } life[i]--; }
    if (y < gh - 1) {
      const b = i + gw, d = R() < 0.5 ? -1 : 1;
      if (PASS[t[b]] && t[b] !== FOAM) { if (R() < 0.5) swap(G, i, b); }
      else if (x + d >= 0 && x + d < gw && t[b + d] === E && t[i + d] === E && R() < 0.3) swap(G, i, b + d);
    }
  }
  // Pflanzen: wachsen, machen im Licht aus CO₂ Sauerstoff, im Dunkeln atmen sie wie wir
  function plant(G, i, j, nt, x, y) {
    const { gw, t, life, T } = G, light = lit(G, x, y);
    if (nt === CO2 && light) { if (R() < 0.12) { set(G, j, O2); T[j] = ROOM; note(G, 'foto', j); } return; }
    if (!light && nt === E && R() < 0.05 && R() < takeOx(G, i, 60, 0) / PURE) { set(G, j, CO2); T[j] = ROOM; note(G, 'nachtatmung', j); return; }
    if (!light || T[i] < 3 || T[i] > 48) return;
    if (life[i] > 0) {
      if (y < 2 || R() > 0.03) return;
      const l = life[i], dx = (R() * 5 | 0) - 2, s = dx === -2 ? -1 : dx === 2 ? 1 : 0, q = i - gw + s;
      if (x + s < 0 || x + s >= gw || t[q] !== E && t[q] !== CO2 && t[q] !== O2 && t[q] !== WATER) { if (R() < 0.05) life[i] = 0; return; }
      life[i] = 0;
      if (l <= 1) { for (const z of [q, q - 1, q + 1, q - gw]) if (t[z] === E) set(G, z, BLOOM); note(G, 'blueht', q); return; }
      set(G, q, PLANT, l - 1); if (s && t[i - gw] === E) set(G, i - gw, PLANT, 0);
      if (l % 4 === 0) { const d = R() < 0.5 ? -1 : 1; for (let k = 1; k < 4; k++) { const z = q + d * k; if (x + s + d * k < 1 || x + s + d * k >= gw - 1 || t[z] !== E) break; set(G, z, PLANT, 0); } }
    } else if (nt === WATER && R() < 0.006) { let n = 0; for (const z of [j - 1, j + 1, j - gw, j + gw]) if (t[z] === PLANT) n++; if (n < 3) set(G, j, PLANT, 0); }
  }
  // Magnet zieht Eisen an (auch durch Glas hindurch)
  function pull(G, i, x, y) {
    const { gw, gh, t } = G; let best = 420, bx = 0, by = 0;
    for (const m of G.mags) { const dx = m % gw - x, dy = (m / gw | 0) - y, d = dx * dx + dy * dy; if (d < best) { best = d; bx = dx; by = dy; } }
    if (best >= 420) return false;
    if (best <= 2) return true;
    const sx = Math.sign(bx), sy = Math.sign(by), free = a => a !== FE && (PASS[a] || KI[a] === 3 || KI[a] === 2 && R() < 0.4);
    for (const [dx, dy] of Math.abs(bx) > Math.abs(by) ? [[sx, sy], [sx, 0], [0, sy]] : [[sx, sy], [0, sy], [sx, 0]]) {
      if (!dx && !dy) continue; const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= gw || Y >= gh) continue;
      const q = Y * gw + X; if (free(t[q]) && R() < 0.7) { swap(G, i, q); note(G, 'magnet', q); return true; }
    }
    return best < 90;
  }

  // Stoff an eine Stelle setzen; ein Gas, das dort schon ist, weicht aus statt zu verschwinden
  function place(G, i, m) {
    const tt = G.t[i];
    if (tt !== E) {
      if (KI[tt] === 4) { let q = -1; for (let j = i - G.gw, k = 0; j >= 0 && k < 60; j -= G.gw, k++) { if (G.t[j] === E) { q = j; break; } if (KI[G.t[j]] === 1) break; } if (q < 0) for (const d of [1, -1, 2, -2, 3, -3, 4, -4]) if (G.t[i + d] === E) { q = i + d; break; } if (q < 0) return false; swap(G, i, q); }
      else if (!(KI[tt] === 5 || KI[m] === 1 && KI[tt] !== 1)) return false;
    }
    set(G, i, m); if (M[m].T0 === undefined) G.T[i] = ROOM; return true;
  }

  // Schnittstelle für Oberfläche, Versuche und Tests
  const ids = { E, WALL, SAND, WATER, OIL, FIRE, STEAM, LAVA, STONE, ICE, PLANT, NA, ACID, SALT, BRINE, SMOKE, K, KFIRE, MG, WFIRE, GLASS, MOLTEN, BURNER, H2, ZN, SODA, VINEGAR, CO2, CU, GFIRE, HFIRE, FE, RUST, AL, IRONL, LIME, LN2, O2, FWORK, ROCKET, H2O2, YEAST, FOAM, CAB, CABR, CABG, CABY,
    N2, CH4, CL2, HE, SO2, COAL, SULF, SFIRE, YFIRE, RFIRE, FLASH, MGO, LI, AU, CUO, CUL, ALL, ZNL, AUL, BRASS, BRASSL, CUSO4, CUSW, BLUE, CAO, CAOH, LIMEW, MILK, SUGAR, SUGARW, CARAMEL, NAOH, STARCH, IOD, IODB, LUM, LUMG, ALC, ALCV, HONEY, WOOD, EARTH, MUD, SEED, BLOOM, SNOW, DRYICE, CANDLE, HOT, COLD,
    FILTER, MAGNET, LAMP, ELP, ELN, TAP, DRAIN, CEMENT, CONC, SHARD, FIZZ, SULFL, COOL, STIR, HEAT, LASER, V_BEAKER, V_BIG, V_TUBE, V_BELL, V_BOX, V_LID, V_FUNNEL, V_STAND };
  window.LabSandbox = { M, KI, HC, PASS, AIRY, AIR, PURE, ROOM, RX, ids, grid, clear, regions, set, swap, place, heat, disc, step, isFire, isHot, sparkle, note };
})();
