// =====================================================================
// LABOR, Teil 3: Oberfläche – Werkzeugleiste links, rechts Anzeige-Fenster und Versuch mit Checkliste
// Ohne Maus: Taste „Zeiger“ in der Leiste wählen, dann Pfeiltasten (Umschalt = schneller) und Leertaste.
// Oder „Einfüllen“ und bei jedem Versuch „Vormachen“.
// =====================================================================
(() => {
  if (typeof BG === 'undefined' || !window.LabSandbox || !window.LabVersuche) return;
  const L = window.LabSandbox, V = window.LabVersuche, I = L.ids, { M, KI, PASS, AIRY, AIR, PURE } = L, R = Math.random;
  const { E, WALL, GLASS, WATER, OIL, SAND, ICE, PLANT, BURNER, FIRE, COOL, STIR, HEAT, LASER } = I;

  // ---------- Fächer der Werkzeugleiste: [Kennung, Zeichen, Name, [[Stoff, Erklärung], …]] ----------
  const TABS = [
    ['nature', '🌍', 'Natur', [
      [I.WATER, 'Wasser (H₂O) – löst viele Stoffe, kocht bei 100 °C, gefriert bei 0 °C.'],
      [I.SAND, 'Sand – schmilzt bei etwa 1700 °C und wird zu Glas.'],
      [I.EARTH, 'Erde – mit Wasser wird sie feucht. Samen keimen darin.'],
      [I.SEED, 'Samen – brauchen feuchte Erde, Wärme und Licht. Dann wächst eine Blume.'],
      [I.PLANT, 'Pflanze – macht im Licht aus Kohlendioxid Sauerstoff. Im Dunkeln atmet sie Sauerstoff ein.'],
      [I.WOOD, 'Holz – brennt lange. Ohne Sauerstoff wird es zu Holzkohle.'],
      [I.STONE, 'Stein – schmilzt bei etwa 1200 °C zu Lava.'],
      [I.LAVA, 'Lava – etwa 1250 °C heiß. Kühlt an der Luft ab und wird zu Stein.'],
      [I.ICE, 'Eis – schmilzt bei 0 °C.'],
      [I.SNOW, 'Schnee – mit Salz wird er noch viel kälter.']
    ]],
    ['kitchen', '🧂', 'Küche', [
      [I.SALT, 'Kochsalz (NaCl) – löst sich in Wasser. Verdampft das Wasser, bleibt es übrig.'],
      [I.SUGAR, 'Zucker – löst sich in Wasser, wird bei 170 °C zu Karamell. Hefe frisst ihn.'],
      [I.SODA, 'Natron – sprudelt mit Essig: Es entsteht Kohlendioxid (CO₂).'],
      [I.VINEGAR, 'Essig – eine schwache Säure. Löst Kalk und Rost.'],
      [I.YEAST, 'Hefe – macht aus Zuckerwasser CO₂ und Alkohol. Lässt Wasserstoffperoxid schäumen.'],
      [I.STARCH, 'Stärke – steckt in Mehl und Kartoffeln. Mit Iod wird sie blauschwarz.'],
      [I.OIL, 'Öl – schwimmt auf Wasser und brennt ab 320 °C von selbst.'],
      [I.HONEY, 'Honig – zäh und schwerer als Wasser.'],
      [I.CAB, 'Rotkohlsaft – zeigt sauer (rot), basisch (blaugrün) und stark basisch (gelb).']
    ]],
    ['chem', '⚗️', 'Chemikalien', [
      [I.ACID, 'Salzsäure (HCl) – löst Metalle, Kalk und Rost. Mit Natronlauge wird sie zu Salzwasser.'],
      [I.NAOH, 'Natronlauge (NaOH) – das Gegenteil von Säure, ebenfalls ätzend.'],
      [I.H2O2, 'Wasserstoffperoxid (H₂O₂) – zerfällt mit Hefe oder Rost zu Wasser und Sauerstoff.'],
      [I.ALC, 'Spiritus (Alkohol) – leichter als Öl, verdampft bei 78 °C, brennt blau.'],
      [I.LIME, 'Kalk (CaCO₃) – sprudelt in Säure. Über 900 °C wird er zu Branntkalk.'],
      [I.CAO, 'Branntkalk (CaO) – wird mit Wasser richtig heiß.'],
      [I.LIMEW, 'Kalkwasser – wird mit Kohlendioxid milchig trüb. So weist man CO₂ nach.'],
      [I.COAL, 'Kohle (C) – glüht und wird mit Sauerstoff zu CO₂. Holt den Sauerstoff aus Rost und Kupferoxid.'],
      [I.SULF, 'Schwefel (S) – schmilzt bei 115 °C und brennt mit blauer Flamme.'],
      [I.CUSO4, 'Blaues Kupfersulfat – löst sich blau in Wasser. Eisen darin wird mit Kupfer überzogen.'],
      [I.CUSW, 'Weißes Kupfersulfat – wird mit Wasser blau. So weist man Wasser nach.'],
      [I.CUO, 'Kupferoxid (CuO) – mit Kohle und Hitze wird daraus wieder Kupfer.'],
      [I.IOD, 'Iodlösung – färbt Stärke blauschwarz.'],
      [I.LUM, 'Luminol-Lösung – leuchtet mit Wasserstoffperoxid blau. Mach dazu das Licht aus.'],
      [I.CEMENT, 'Zement – wird mit Wasser zu hartem Beton.']
    ]],
    ['metal', '🔩', 'Metalle', [
      [I.LI, 'Lithium (Li) – das leichteste Metall. Reagiert mit Wasser, Flamme rot.'],
      [I.NA, 'Natrium (Na) – mit Wasser gibt es einen Knall, Flamme gelb. Mit Chlor wird es zu Kochsalz.'],
      [I.K, 'Kalium (K) – reagiert noch heftiger als Natrium, Flamme violett.'],
      [I.MG, 'Magnesium (Mg) – brennt gleißend weiß, sogar in Kohlendioxid.'],
      [I.ZN, 'Zink (Zn) – löst sich in Säure, dabei entsteht Wasserstoff. Schmilzt bei 420 °C.'],
      [I.AL, 'Aluminium (Al) – schmilzt bei 660 °C. Mit Rost gemischt und gezündet entsteht flüssiges Eisen.'],
      [I.FE, 'Eisen (Fe) – rostet in Wasser, in Salzwasser schneller. Magnetisch. Schmilzt bei 1538 °C.'],
      [I.RUST, 'Rost (Fe₂O₃) – Eisen und Sauerstoff. Kohle macht daraus im Hochofen wieder Eisen.'],
      [I.CU, 'Kupfer (Cu) – färbt Flammen grün. Heiß wird es schwarz. Mit Zink geschmolzen gibt es Messing.'],
      [I.AU, 'Gold (Au) – edel: Säure macht ihm nichts aus. Sehr schwer.']
    ]],
    ['gas', '💨', 'Gase', [
      [I.O2, 'Sauerstoff (O₂), blau – brennt nicht selbst, lässt aber alles andere viel stärker brennen.'],
      [I.H2, 'Wasserstoff (H₂), rosa Punkte – das leichteste Gas. Mit Sauerstoff und Feuer knallt es.'],
      [I.CO2, 'Kohlendioxid (CO₂), grau – schwerer als Luft, erstickt Flammen. Pflanzen brauchen es.'],
      [I.N2, 'Stickstoff (N₂), violette Streifen – fast die ganze Luft besteht daraus. Brennt nicht.'],
      [I.HE, 'Helium (He), grüne Punkte – sehr leicht und brennt nicht. Für Ballons.'],
      [I.CH4, 'Erdgas (CH₄), orange Streifen – leichter als Luft, brennt mit blauer Flamme.'],
      [I.CL2, 'Chlor (Cl₂), gelbgrüne Streifen – giftig und schwer. Bleicht Farben.'],
      [I.SO2, 'Schwefeldioxid (SO₂), beige Streifen – entsteht aus Schwefel. Wird mit Wasser zu Säure.'],
      [I.STEAM, 'Wasserdampf (H₂O), weiß – wird an kalten Stellen wieder zu Wasser.']
    ]],
    ['heat', '🔥', 'Heiß und kalt', [
      [I.FIRE, 'Feuer – braucht Sauerstoff. Unter etwa 15 % geht es aus.'],
      [I.BURNER, 'Brenner – sehr heiße Flamme, braucht frische Luft. Geht aus, wenn der Sauerstoff fehlt.'],
      [I.CANDLE, 'Kerze – mit Feuer anzünden. Geht aus, wenn der Sauerstoff knapp wird.'],
      [I.HOT, 'Heizplatte – 550 °C, elektrisch: Sie braucht keinen Sauerstoff.'],
      [I.COLD, 'Kühlplatte – 2 °C. Dampf wird an ihr wieder flüssig.'],
      [I.LN2, 'Flüssiger Stickstoff (N₂) – minus 196 °C. Wasser gefriert sofort.'],
      [I.DRYICE, 'Trockeneis – gefrorenes Kohlendioxid, minus 79 °C. Macht im Wasser Nebel.'],
      [I.FWORK, 'Feuerwerk – anzünden: Raketen steigen auf und platzen bunt.']
    ]],
    ['vessel', '🫙', 'Gefäße', [
      [I.V_BEAKER, 'Becherglas – klicke dorthin, wo es stehen soll.'],
      [I.V_BIG, 'Großes Becherglas – klicke dorthin, wo es stehen soll.'],
      [I.V_TUBE, 'Reagenzglas – schmal und hoch.'],
      [I.V_BELL, 'Glasglocke – unten offen. Leichte Gase bleiben darin gefangen, auf dem Boden ist sie dicht.'],
      [I.V_BOX, 'Glaskasten – rundum dicht. Kein Gas kommt hinaus oder hinein.'],
      [I.V_LID, 'Deckel – eine Platte. Damit bleibt das Gas im Becher.'],
      [I.V_FUNNEL, 'Trichter – oben breit, unten eng.'],
      [I.V_STAND, 'Dreifuß – stelle ein Glas darauf und den Brenner darunter.']
    ]],
    ['build', '🧱', 'Bauen', [
      [I.WALL, 'Wand – fest, schmilzt nie.'],
      [I.GLASS, 'Glas – hält Säure aus und schmilzt erst über 1650 °C.'],
      [I.FILTER, 'Filter – Wasser und Gase passen durch, Pulver nicht.'],
      [I.MAGNET, 'Magnet – zieht Eisen an, sogar durch Glas.'],
      [I.LAMP, 'Pflanzenlampe – Licht für Pflanzen, wenn das Tageslicht aus ist.'],
      [I.ELP, 'Elektrode + (Pluspol) – zerlegt mit der Elektrode − Wasser: Hier entsteht Sauerstoff.'],
      [I.ELN, 'Elektrode − (Minuspol) – zerlegt mit der Elektrode + Wasser: Hier entsteht Wasserstoff.'],
      [I.TAP, 'Zapfhahn – merkt sich den ersten Stoff, der ihn berührt, und lässt ihn immer weiter fließen.'],
      [I.DRAIN, 'Abzug – saugt alles auf, was ihn berührt, und lässt frische Luft herein.']
    ]],
    ['tool', '🔦', 'Werkzeuge', [
      [LASER, 'Laser – heizt sehr schnell, bis über 3000 °C. Geht durch Glas und trifft den ersten Stoff.'],
      [HEAT, 'Hitze-Pinsel – erwärmt, worüber du malst.'],
      [COOL, 'Kälte-Pinsel – kühlt, worüber du malst: Wasser wird Eis, Dampf wird Wasser.'],
      [STIR, 'Rühren – vermischt Pulver und Flüssigkeiten.']
    ]]
  ];
  L.TABS = TABS;
  const TOOLS = { [STIR]: ['Rühren', '#5a6978'], [HEAT]: ['Hitze-Pinsel', '#c0392b'], [COOL]: ['Kälte-Pinsel', '#1f6fa8'], [LASER]: ['Laser', '#b3123a'], [I.V_BEAKER]: ['Becherglas', '#bfe3ee'], [I.V_BIG]: ['Großes Becherglas', '#bfe3ee'], [I.V_TUBE]: ['Reagenzglas', '#bfe3ee'], [I.V_BELL]: ['Glasglocke', '#bfe3ee'], [I.V_BOX]: ['Glaskasten', '#bfe3ee'], [I.V_LID]: ['Deckel', '#8d96a3'], [I.V_FUNNEL]: ['Trichter', '#bfe3ee'], [I.V_STAND]: ['Dreifuß', '#8d96a3'] };
  const isVessel = m => m >= 230 && m <= 237;
  const colOf = id => TOOLS[id] ? TOOLS[id][1] : M[id].cols[0];
  const nameOf = id => TOOLS[id] ? TOOLS[id][0] : id === E ? 'Radierer' : M[id].name;
  const tipOf = id => id === E ? 'Radierer – entfernt alles, worüber du malst. Ein Loch im Dach lässt Gase entweichen.' : (TABS.flatMap(x => x[3]).find(x => x[0] === id) || [0, ''])[1];
  const tabOf = id => (TABS.find(x => x[3].some(y => y[0] === id)) || [])[0];
  const ICON = { [I.OIL]: '🛢', [I.PLANT]: '🌱', [I.ICE]: '🧊', [I.SNOW]: '❄️', [I.FIRE]: '🔥', [I.LAVA]: '🌋', [I.GLASS]: '🪟', [I.WALL]: '🧱', [I.BURNER]: '♨️', [HEAT]: '🌡️', [COOL]: '🥶', [STIR]: '🥄', [LASER]: '🔦', [I.SODA]: 'Nat', [I.VINEGAR]: 'Ess', [I.FWORK]: '🎆', [I.YEAST]: 'Hefe', [I.CAB]: '🥬', [I.RUST]: 'Rost', [I.LIME]: 'Kalk', [I.CANDLE]: '🕯️', [I.HOT]: '🍳', [I.COLD]: '🧊', [I.MAGNET]: '🧲', [I.LAMP]: '💡', [I.ELP]: '＋', [I.ELN]: '－', [I.TAP]: '🚰', [I.DRAIN]: '🕳️', [I.FILTER]: '☕', [I.WOOD]: '🪵', [I.HONEY]: '🍯', [I.SEED]: '🌰',
    [I.V_BEAKER]: '🥛', [I.V_BIG]: '🏺', [I.V_TUBE]: '🧪', [I.V_BELL]: '🔔', [I.V_BOX]: '📦', [I.V_LID]: '▬', [I.V_FUNNEL]: '🔻', [I.V_STAND]: '🪑', [I.CUSO4]: 'blau', [I.CUSW]: 'weiß', [I.DRYICE]: 'CO₂', [I.LN2]: 'N₂' };

  // ---------- Entdeckungen: Reaktionen, die man im Labor finden kann ----------
  const DISC = {
    salzwasser: 'Salz löst sich in Wasser', zuckerwasser: 'Zucker löst sich in Wasser', kocht: 'Wasser kocht bei 100 °C', kondens: 'Dampf wird wieder flüssig', schockfrost: 'Stickstoff friert Wasser ein', kaelte: 'Salz macht Eis kälter', nebel: 'Nebel aus Trockeneis', sprudel: 'CO₂ löst sich in Wasser: Sprudel',
    natronessig: 'Natron und Säure sprudeln', kalksaeure: 'Kalk sprudelt in Säure', neutral: 'Säure und Lauge heben sich auf', sauer: 'Rotkohl wird rot: sauer', basisch: 'Rotkohl wird blaugrün: basisch', starkbasisch: 'Rotkohl wird gelb: stark basisch', entrostet: 'Säure löst Rost', saurerregen: 'Saurer Regen aus Schwefeldioxid',
    kalkbrennen: 'Kalk wird zu Branntkalk', kalkloeschen: 'Branntkalk und Wasser werden heiß', kalkwasser: 'Kalkwasser entsteht', kalkprobe: 'CO₂ macht Kalkwasser trüb', beton: 'Zement wird zu Beton', abgeschreckt: 'Lava wird im Wasser zu Stein',
    metallsaeure: 'Metall und Säure machen Wasserstoff', metalllauge: 'Aluminium löst sich in Lauge', knallgas: 'Knallgas: Aus zwei Gasen wird Wasser', elektro: 'Strom zerlegt Wasser', chlor: 'Chlor aus Salzwasser', chlorknall: 'Wasserstoff und Chlor werden zu Salzsäure', salzausgas: 'Kochsalz aus Natrium und Chlor', bleichen: 'Chlor bleicht Farben', schaum: 'Elefanten-Zahnpasta', sauerstoffaus: 'Rost macht Sauerstoff aus Peroxid', gasflamme: 'Gas brennt blau', angefacht: 'Sauerstoff facht Feuer an', geloescht: 'CO₂ löscht Feuer', erstickt: 'Feuer ohne Sauerstoff geht aus', mgco2: 'Magnesium brennt sogar in CO₂', kerzeaus: 'Der Kerze geht die Luft aus', brenneraus: 'Dem Brenner geht die Luft aus',
    ['farbe' + I.GFIRE]: 'Kupfer färbt Flammen grün', ['farbe' + I.YFIRE]: 'Natrium färbt Flammen gelb', ['farbe' + I.RFIRE]: 'Lithium färbt Flammen rot', ['farbe' + I.KFIRE]: 'Kalium färbt Flammen violett', alkali: 'Alkalimetall knallt im Wasser', fettbrand: 'Wasser im heißen Fett: gefährlich!', feuerwerk: 'Feuerwerk', holzkohle: 'Holz wird ohne Luft zu Kohle', eisenfunken: 'Eisen brennt in Sauerstoff', thermit: 'Schienen schweißen (Thermit)',
    rostet: 'Eisen rostet', magnet: 'Der Magnet zieht Eisen an', verkupfert: 'Eisen wird verkupfert', kupferoxid: 'Heißes Kupfer wird schwarz', kupfergewinnung: 'Kupfer aus Kupferoxid', hochofen: 'Eisen aus dem Hochofen', messing: 'Messing aus Kupfer und Zink', wassernachweis: 'Weißes Kupfersulfat findet Wasser', kupferloesung: 'Blaue Kupfer-Lösung',
    foto: 'Pflanzen machen Sauerstoff', nachtatmung: 'Nachts atmen Pflanzen', keimt: 'Ein Samen keimt', blueht: 'Eine Blume blüht', gaerung: 'Hefe macht aus Zucker CO₂', staerke: 'Iod färbt Stärke blauschwarz', leuchten: 'Luminol leuchtet', filter: 'Filtern', platzen: 'Zu viel Dampfdruck: Das Glas platzt'
  };

  // ---------- Farben ----------
  const hex = c => [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16));
  const rgba = (r, g, b, a) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
  const COL = M.map(m => m.cols.map(c => rgba(...hex(c), m.a ?? 255))), COL2 = M.map(m => m.cols.map(c => rgba(...hex(c), m.pat ? Math.round((m.a ?? 255) * 0.32) : m.a ?? 255))), PAT = M.map(m => m.pat || 0);
  const GLOW = new Uint8Array(128 * 3); for (let k = 0; k < 128; k++) { const f = k / 127; GLOW[k * 3] = 190 + 65 * Math.min(1, f * 2.5); GLOW[k * 3 + 1] = 28 + 215 * f; GLOW[k * 3 + 2] = 8 + 190 * f * f; }
  const HEATMAP = (() => { const st = [[-200, 210, 120, 255], [-40, 110, 90, 255], [5, 50, 120, 255], [20, 20, 60, 80], [45, 20, 150, 110], [80, 190, 210, 40], [100, 255, 200, 30], [300, 255, 120, 20], [900, 235, 40, 40], [1800, 255, 200, 200], [3000, 255, 255, 255]];
    return t => { if (t <= -200) return st[0].slice(1); for (let k = 1; k < st.length; k++) if (t <= st[k][0]) { const a = st[k - 1], b = st[k], f = (t - a[0]) / (b[0] - a[0]); return [1, 2, 3].map(q => a[q] + (b[q] - a[q]) * f | 0); } return [255, 255, 255]; }; })();
  const inkOf = c => { const l = hex(c).map(v => v / 255).map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)), Y = 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]; return 1.05 / (Y + 0.05) > (Y + 0.05) / 0.05 ? '#fff' : '#000'; };

  function render(D, G) {
    const { t, life, v, px, gpx, ox, T, open, gw, gh } = G, warm = D.heatView; let hot = 0, i = 0;
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++, i++) {
      const tt = t[i]; gpx[i] = 0;
      if (warm) { const q = T[i]; if (tt === E && q > 16 && q < 26) px[i] = 0; else { const c = HEATMAP(q); px[i] = rgba(c[0], c[1], c[2], tt === E ? 150 : KI[tt] === 4 ? 190 : 255); } continue; }
      if (tt === E) {   // Luft: verbrauchte Luft wird bräunlich, sauerstoffreiche bläulich
        if (open[i]) { px[i] = 0; continue; }
        const o = ox[i]; px[i] = o < AIR - 20 ? rgba(96, 62, 40, Math.min(120, (AIR - o) * 0.75) | 0) : o > AIR + 90 ? rgba(47, 157, 255, Math.min(130, (o - AIR) * 0.13) | 0) : rgba(160, 220, 255, 10); continue;
      }
      const k = KI[tt], cols = COL[tt];
      if (k === 5) { const l = life[i]; px[i] = gpx[i] = cols[tt === I.HFIRE ? (l > 18 ? 0 : l > 12 ? 1 : l > 6 ? 2 : 3) : l > 40 ? 0 : l > 25 ? 1 : l > 12 ? 2 : 3]; hot++; continue; }
      if (k === 4) { const p = PAT[tt], on = !p || (p === 1 ? !((x | y) & 1) : p === 2 ? !(y % 3) : !((x + y) % 4)); px[i] = (on ? cols : COL2[tt])[v[i] % cols.length]; continue; }
      let c = cols[(k === 3 || tt === I.ROCKET ? v[i] + (R() < 0.02 ? 1 : 0) : v[i]) % cols.length];
      if (T[i] > 480 && k < 4) {   // glüht: je heißer, desto heller
        const f = Math.min(127, (T[i] - 480) / 11) | 0, w = 0.35 + 0.6 * f / 127, a = 1 - w;
        c = rgba((c & 255) * a + GLOW[f * 3] * w | 0, (c >> 8 & 255) * a + GLOW[f * 3 + 1] * w | 0, (c >> 16 & 255) * a + GLOW[f * 3 + 2] * w | 0, 255);
        if (f > 14) { gpx[i] = c; hot++; }
      } else if (tt === I.LUMG || tt === I.LAMP || tt === I.ROCKET) { gpx[i] = c; hot++; }
      px[i] = c;
    }
    G.g.putImageData(G.img, 0, 0); G.hot = hot; if (hot) G.gg.putImageData(G.gimg, 0, 0);
  }

  // ---------- Laser: Strahl vom Gerät oben in der Mitte durch den Zeiger ----------
  const laserPos = S => ({ x: S.data.midX || S.w / 2, y: 86 });
  function laser(S, G, x, y) {
    const D = S.data, { C, gw, gh } = G, P = laserPos(S); let dx = x - P.x, dy = y - P.y; const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
    let px = P.x / C, py = P.y / C, hit = false, X = 0, Y = 0;
    for (let k = 0; k < gw + gh; k++) {
      px += dx; py += dy; X = Math.round(px); Y = Math.round(py);
      if (X < 0 || Y < 0 || X >= gw || Y >= gh) break;
      const j = Y * gw + X, tt = G.t[j];
      if (KI[tt] === 4) L.heat(S, G, j, X, Y, 6);
      if (tt !== GLASS && !PASS[tt]) { hit = true; break; }
    }
    D.beam = { x0: P.x, y0: P.y, x1: px * C, y1: py * C, hit, a: 1 };
    if (!hit || D.paused) return;
    L.disc(G, X, Y, D.brush + 1, (j, a, b) => V.tool(S, G, LASER, j, a, b)); useTool(D, LASER);
    L.sparkle(S, X, Y, 2, '#ffd0a0');
  }

  // ---------- Gefäße aufstellen ----------
  const VS = { [I.V_BEAKER]: [42, 32], [I.V_BIG]: [66, 46], [I.V_TUBE]: [14, 36], [I.V_BELL]: [44, 32], [I.V_BOX]: [56, 40], [I.V_LID]: [48, 2], [I.V_FUNNEL]: [36, 26], [I.V_STAND]: [40, 10] };
  // Wo steht das Gefäß, wenn der Zeiger bei x, y ist? (rastet am Boden und an der Markierung des Versuchs ein)
  function vesselAt(S, G, m, px, py) {
    const D = S.data, B = V.builder(G, 0, V.floor(G)), st = curStep(D); let [w, h] = VS[m], X = Math.round(px / G.C), y = B.fy - 1 - Math.round(py / G.C) - (h >> 1);
    if (st && st.m === m && st.shape) { const [sx, sy, sw, sh] = st.at, cx = D.B.cx + sx; if (Math.abs(X - cx) < sw * 0.7 && Math.abs(y - sy) < sh) return { x: cx, y: sy, w: sw, h: sh, snap: true }; }
    if (y < 8) y = 0; X = Math.max((w >> 1), Math.min(G.gw - (w >> 1) - 1, X));
    return { x: X, y, w, h };
  }
  function putVessel(S, G, m, px, py) {
    const B = V.builder(G, 0, V.floor(G)), { x, y, w, h } = vesselAt(S, G, m, px, py), a = x - (w >> 1), b = a + w - 1;
    if (m === I.V_BELL) B.bell(x, y, w, h); else if (m === I.V_BOX) B.box(x, y, w, h); else if (m === I.V_LID) B.f(a, y, b, y + h - 1, WALL); else if (m === I.V_STAND) { B.legs(x, w, h); for (let q = a; q <= b; q += 2) B.f(q, h - 1 + y, q, h - 1 + y, WALL); }
    else if (m === I.V_FUNNEL) { for (let k = 0; k < 15; k++) B.f(a + k, y + 25 - k, a + k + 1, y + 25 - k, GLASS).f(b - k - 1, y + 25 - k, b - k, y + 25 - k, GLASS); B.f(a + 15, y, a + 15, y + 11, GLASS).f(b - 15, y, b - 15, y + 11, GLASS); }
    else B.cup(x, y, w, h);
    L.regions(G);
  }

  // ---------- Malen ----------
  const useTool = (D, m) => { if (D.base) D.base.used[m] = (D.base.used[m] || 0) + 1; };   // für Schritte wie „Rühre um“
  function paint(S, G, x0, y0, x1, y1) {
    const D = S.data, { C, gw, gh } = G, m = D.mat;
    if (m === LASER) { laser(S, G, x1, y1); return; }
    if (isVessel(m)) return;
    const ax = x0 / C, ay = y0 / C, bx = x1 / C, by = y1 / C, steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay))), tool = !!TOOLS[m], r = tool ? D.brush + 2 : D.brush;
    const solid = !tool && m !== E && KI[m] === 1;
    if (tool) useTool(D, m);
    for (let s = 0; s <= steps; s++) {
      const cx = Math.round(ax + (bx - ax) * s / steps), cy = Math.round(ay + (by - ay) * s / steps);
      L.disc(G, cx, cy, r, (i, X, Y) => {
        if (tool) { V.tool(S, G, m, i, X, Y); return; }
        if (m === E) { if (G.t[i] !== E) { L.set(G, i, E); G.T[i] = L.ROOM; } return; }
        if (!solid && R() < 0.45) return;                    // Pulver, Flüssigkeit und Gas etwas verstreut
        if (G.t[i] === m) return;
        if (L.place(G, i, m) && D.base) D.base.used[m] = (D.base.used[m] || 0) + 1;
      });
    }
  }
  function surface(G, x) { const c = Math.max(0, Math.min(G.gw - 1, Math.round(x / G.C))); for (let y = 0; y < G.gh; y++) { const tt = G.t[y * G.gw + c]; if (tt !== E && tt !== GLASS && KI[tt] < 4) return y * G.C; } return (G.gh - 4) * G.C; }
  // „Einfüllen“ ohne Maus: an der Stelle des Zeigers, sonst über der Mitte oder im rechten Rand
  function pourStep(S, G) {
    const D = S.data; D.pour--;
    const free = stage(), x = free ? (D.kc ? D.kc.x : D.midX) + Math.sin(D.pour * 0.3) * 24 : S.w - Math.max(70, S.margins().r) / 2;
    const y = D.kc && free ? D.kc.y : TOOLS[D.mat] || D.mat === E ? surface(G, x) : S.h * 0.35;
    paint(S, G, x, y, x, y);
  }

  // ---------- Aufbau und Rückgängig ----------
  const stage = () => document.body.classList.contains('bg-stage');
  const KEEP = { G: null, exp: null };                       // bleibt erhalten, wenn man das Design kurz wechselt
  const curStep = D => D.exp && !D.exp.done ? D.exp.e.steps[D.exp.k] : null;
  function snapshot(D) { const G = D.G, u = D.undo; u.push({ t: G.t.slice(), life: G.life.slice(), ox: G.ox.slice(), T: G.T.slice(), day: G.day }); if (u.length > 6) u.shift(); }
  function undo(D) { const u = D.undo.pop(), G = D.G; if (!u || u.t.length !== G.t.length) return false; G.t.set(u.t); G.life.set(u.life); G.ox.set(u.ox); G.T.set(u.T); G.day = u.day; L.regions(G); return true; }
  const floorIn = G => V.builder(G, 0, V.floor(G)).f(0, -3 - (G.lift || 0), G.gw, -1, WALL);
  const newGrid = S => { const G = L.grid(S); if (S.w <= 760) G.lift = Math.ceil((S.h * 0.26 + 8) / G.C); return G; };   // Handy: Der Tisch steht über der Werkzeugleiste
  function measure(S) {   // Mitte der freien Fläche zwischen den Leisten
    const D = S.data; let l = 0, r = S.w;
    if (stage() && S.w > 760) { const a = document.getElementById('bg-tools'), b = document.getElementById('lab-side'); if (a) l = a.getBoundingClientRect().right; if (b) r = b.getBoundingClientRect().left; }
    D.midX = r - l > 200 ? (l + r) / 2 : S.w / 2;
    const z = S.w <= 760 && stage() && document.getElementById('lab-side'); D.toastY = z ? z.getBoundingClientRect().bottom + 8 : 84;
  }
  function preset(S, G) {
    const m = S.margins(), { C, gw } = G, lw = Math.max(70, m.l) / C, rw = Math.max(70, m.r) / C, fy = V.floor(G); floorIn(G);
    const l = V.builder(G, Math.round(lw * 0.5), fy), r = V.builder(G, Math.round(gw - rw * 0.5), fy), w = Math.min(26, Math.round(lw * 0.7)), w2 = Math.min(26, Math.round(rw * 0.7));
    l.cup(0, 0, w, 36).in(0, 0, w, 16, WATER); l.f(-(w >> 1) + 1, 17, -(w >> 1) + w - 2, 19, OIL);
    r.cup(0, 0, w2, 32).in(0, 0, w2, 5, I.MUD); r.f(0, 6, 0, 16, PLANT).f(-3, 11, 3, 11, PLANT).f(-2, 15, 2, 15, PLANT).f(0, 17, 0, 17, I.BLOOM);
    if (rw > 30) V.builder(G, Math.round(gw - rw * 0.5) - (w2 >> 1) - 6, fy).f(-2, 0, 2, 8, I.CANDLE, 250);
    L.regions(G);
  }
  function build(S, e) {
    const D = S.data, G = D.G; snapshot(D); measure(S); L.clear(G); G.day = true; D.sparks = []; floorIn(G);
    D.B = V.builder(G, Math.round(D.midX / G.C), V.floor(G)); e.setup(D.B); L.regions(G);
    D.exp = { e, k: 0, done: false }; D.demo = false; D.view = 'exp'; D.paused = false; begin(D); KEEP.exp = D.exp; S.save('labExp', e.id);
  }
  function begin(D) { const G = D.G; D.base = { tick: G.tick, used: {}, ev: Object.assign({}, G.ev) }; D.info = { look: 0, last: D.info && D.info.last }; }

  // ---------- Prüfen der Checkliste ----------
  function check(S) {
    const D = S.data, G = D.G, st = curStep(D); if (!st || D.view !== 'exp') return;
    if (G.tick - D.base.tick < 60) return;                  // nicht schneller abhaken, als man lesen kann
    if (D.demo && D.info.at >= 0) { D.hover = D.info.at; } else D.info.look = D.hover >= 0 ? G.t[D.hover] : 0;
    if (V.needTool(st, D.base)) return;
    let ok = false; try { ok = st.ok(V.context(G, D.B, D.base, D.info)); } catch (e) {}
    if (!ok) return;
    const x = D.exp; x.k++; D.demo = false; const s = BG.U.sound();
    if (x.k >= x.e.steps.length) {
      x.done = true; const done = S.load('labDone', []); if (!done.includes(x.e.id)) { done.push(x.e.id); S.save('labDone', done); }
      say('Versuch geschafft: ' + x.e.name + '. ' + x.e.why); if (s && s.tone) [523, 659, 784].forEach((f, q) => setTimeout(() => { try { s.tone({ freq: f, dur: 0.25, vol: 0.12 }); } catch (e) {} }, q * 110)); award();
    } else { say('Schritt geschafft. Nächster Schritt: ' + x.e.steps[x.k].t); }
    begin(D); side(S, true);
  }
  function award() {   // neue Erfolge gleich zeigen
    try { const f = Achievements.check(); if (f.length) { App.toast('🏅 Neuer Erfolg: ' + f.map(a => a.title).join(', ')); Shop.refreshChip(); } } catch (e) {}
  }
  let liveT = 0;
  function say(t) { const el = document.getElementById('lab-live'); if (el) { clearTimeout(liveT); liveT = setTimeout(() => { el.textContent = t; }, 60); } }
  function discover(S, tag) {
    if (!DISC[tag]) return; const l = S.load('labFound', []); if (l.includes(tag)) return; l.push(tag); S.save('labFound', l); if ([5, 15, 30, 50].includes(l.length)) award();
    S.data.toast = { t: '✨ Entdeckt: ' + DISC[tag], n: 150 }; if (S.data.view === 'found') side(S, true);
  }

  // ---------- Werkzeugleiste ----------
  const esc = t => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  function tools(S) {
    let bar = document.getElementById('bg-tools');
    if (!bar) { bar = document.createElement('div'); bar.id = 'bg-tools'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Labor-Werkzeuge'); document.body.appendChild(bar); }
    bar.className = 'bg-tools lab-tools';
    const D = S.data, G = D.G, tab = TABS.find(x => x[0] === D.tab) || TABS[0];
    const btn = (attr, icon, name, tip, on, cls = '', style = '') => `<button type="button" ${attr} title="${esc(tip)}" aria-label="${esc(name)}"${on === null ? '' : ` aria-pressed="${on}"`} class="${cls}${on ? ' on' : ''}"${style ? ` style="${style}"` : ''}><span class="lab-ic" aria-hidden="true">${icon}</span><span class="lab-nm" aria-hidden="true">${name}</span></button>`;
    const free = ' lab-free';   // nur bei „Labor frei“ zu sehen
    bar.innerHTML = `<div class="lab-tabs" role="group" aria-label="Fächer">${TABS.map(x => btn(`data-t="${x[0]}"`, x[1], x[2], 'Fach: ' + x[2], x === tab, 'lab-tab')).join('')}</div>` +
      `<p class="lab-head">${tab[2]}</p><div class="lab-mats" role="group" aria-label="${tab[2]}">` +
      tab[3].map(([id, tip]) => btn(`data-m="${id}"`, ICON[id] || M[id].sym || M[id].name.slice(0, 2), nameOf(id), tip, D.mat === id, 'lab-mat', `background:${colOf(id)};color:${inkOf(colOf(id))}`)).join('') + '</div>' +
      `<div class="lab-acts" role="group" aria-label="Bedienen">` +
      btn(`data-m="${E}"`, '🧽', 'Radierer', tipOf(E), D.mat === E, 'lab-mat') +
      btn('data-b="1"', ['•', '●', '⬤'][D.bi], 'Pinsel ' + ['klein', 'mittel', 'groß'][D.bi], 'Pinselgröße ändern', null) +
      btn('data-a="pour"', '🫗', 'Einfüllen', 'Gewählten Stoff einfüllen (geht auch ohne Maus)', null) +
      btn('data-a="kc"', '⌨️', 'Zeiger', 'Ohne Maus: Hier bleiben, mit den Pfeiltasten zielen (Umschalt = schneller), mit der Leertaste einfüllen, Esc beendet', !!D.kon, free.trim()) +
      btn('data-a="pause"', D.paused ? '▶️' : '⏸️', D.paused ? 'Weiter' : 'Anhalten', 'Anhalten oder weiter', null) +
      btn('data-a="speed"', '⏩', 'Tempo ×' + D.speed, 'Zeit schneller laufen lassen', D.speed > 1, free.trim()) +
      btn('data-a="light"', G.day ? '☀️' : '🌙', 'Licht ' + (G.day ? 'an' : 'aus'), 'Tageslicht an oder aus (Pflanzen brauchen Licht)', G.day, free.trim()) +
      btn('data-a="heatview"', '🌡️', 'Wärmebild', 'Zeigt, wo es heiß und wo es kalt ist', !!D.heatView, free.trim()) +
      btn('data-a="names"', '🏷️', 'Gas-Namen', 'Namen an die Gase schreiben', D.names, free.trim()) +
      btn('data-a="undo"', '↩️', 'Rückgängig', 'Letzte Änderung rückgängig machen', null, free.trim()) +
      btn('data-a="clear"', '🗑', 'Leeren', 'Alles leeren', null) + btn('data-a="reset"', '↺', 'Aufbauen', D.exp ? 'Den Versuch neu aufbauen' : 'Becher neu aufbauen', null) + '</div>' +
      `<p class="lab-info"><b>${nameOf(D.mat)}${M[D.mat] && M[D.mat].sym ? ' · ' + M[D.mat].sym : ''}</b><span class="lab-tip">${D.kon ? 'Zeiger an: Pfeiltasten bewegen, Leertaste füllt ein, Esc beendet.' : tipOf(D.mat)}</span></p>`;
    bar.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      const a = b.dataset.a, sel = b.dataset.t ? `[data-t="${b.dataset.t}"]` : b.dataset.m !== undefined ? `[data-m="${b.dataset.m}"]` : b.dataset.b ? '[data-b]' : `[data-a="${a}"]`;
      if (b.dataset.t) D.tab = b.dataset.t;
      else if (b.dataset.m !== undefined) take(S, +b.dataset.m, true);
      else if (b.dataset.b) { D.bi = (D.bi + 1) % 3; D.brush = [1, 2, 4][D.bi]; }
      else if (a === 'clear') { snapshot(D); L.clear(G); D.sparks = []; floorIn(G); L.regions(G); }
      else if (a === 'reset') { if (D.exp) { build(S, D.exp.e); side(S, true); } else { snapshot(D); L.clear(G); D.sparks = []; preset(S, G); } }
      else if (a === 'pause') D.paused = !D.paused;
      else if (a === 'speed') D.speed = D.speed === 1 ? 2 : D.speed === 2 ? 4 : 1;
      else if (a === 'light') { G.day = !G.day; say(G.day ? 'Licht an' : 'Licht aus'); }
      else if (a === 'heatview') D.heatView = !D.heatView;
      else if (a === 'names') { D.names = !D.names; S.save('labNames', D.names); }
      else if (a === 'undo') say(undo(D) ? 'Rückgängig gemacht' : 'Nichts mehr rückgängig zu machen');
      else if (a === 'pour') { if (isVessel(D.mat)) { snapshot(D); const p = target(S); putVessel(S, G, D.mat, p.x, p.y); } else D.pour = 45; }
      else if (a === 'kc') { D.kon = !D.kon; if (D.kon && !D.kc) D.kc = target(S); }
      tools(S);
      const nb = bar.querySelector(sel); if (nb) nb.focus();
    };
    bar.onkeydown = e => {
      if (!D.kon || !e.target.closest('[data-a="kc"]')) return;
      const st = (e.shiftKey ? 10 : 2) * G.C, d = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[e.key];
      if (d) { D.kc.x = Math.max(2, Math.min(S.w - 2, D.kc.x + d[0])); D.kc.y = Math.max(70, Math.min(S.h - 2, D.kc.y + d[1])); clearTimeout(D.sayT); D.sayT = setTimeout(() => say(readText(S)), 450); }
      else if (e.key === ' ' || e.key === 'Enter') { if (isVessel(D.mat)) { if (!e.repeat) { snapshot(D); putVessel(S, G, D.mat, D.kc.x, D.kc.y); } } else { if (!e.repeat) snapshot(D); D.kpaint = 12; } }
      else if (e.key === 'Escape') { D.kon = false; tools(S); const nb = bar.querySelector('[data-a="kc"]'); if (nb) nb.focus(); }
      else return;
      e.preventDefault(); e.stopPropagation();
    };
    bar.onkeyup = e => { if (D.kon && (e.key === ' ' || e.key === 'Enter') && e.target.closest('[data-a="kc"]')) e.preventDefault(); };
  }
  // Ziel ohne Maus: die markierte Stelle des Versuchs, sonst die Mitte
  function target(S) { const D = S.data, G = D.G, st = curStep(D); if (st && st.at && D.B) return { x: (D.B.cx + st.at[0]) * G.C, y: (D.B.fy - 1 - st.at[1] - (st.at[3] || 1) / 2) * G.C }; return { x: D.midX, y: S.h * 0.6 }; }
  function take(S, m, quiet) { const D = S.data; D.mat = m; if (tabOf(m)) D.tab = tabOf(m); S.save('labMat', m); if (!quiet) { tools(S); say('Gewählt: ' + nameOf(m)); } }

  // ---------- rechts: Anzeige-Fenster und Versuch ----------
  const chip = m => `<button type="button" class="lab-chip" data-m="${m}" style="background:${colOf(m)};color:${inkOf(colOf(m))}">${nameOf(m)} nehmen</button>`;
  function side(S, keepFocus) {
    let el = document.getElementById('lab-side');
    if (!el) {
      el = document.createElement('aside'); el.id = 'lab-side'; el.className = 'bg-tools lab-side'; el.setAttribute('aria-label', 'Versuch und Anzeige');
      el.innerHTML = '<div class="lab-read" id="lab-read" role="group" aria-label="Stoff unter dem Zeiger"></div><section class="lab-exp" id="lab-exp" aria-label="Versuch"></section><p class="sr-only" id="lab-live" role="status" aria-live="polite"></p>';
      document.body.appendChild(el);
    }
    const D = S.data, box = document.getElementById('lab-exp'), done = S.load('labDone', []), found = S.load('labFound', []).filter(x => DISC[x]), act = document.activeElement, had = keepFocus && box.contains(act) ? act.dataset : null;
    let h = '';
    if (D.view === 'list') {
      const cat = V.CATS.find(c => c[0] === D.cat) || V.CATS[0], list = V.LIST.filter(x => x.cat === cat[0]);
      h = `<h2 class="lab-h">🧪 Versuch aussuchen</h2><p class="lab-count">${done.length} von ${V.LIST.length} geschafft</p>` +
        `<div class="lab-cats" role="group" aria-label="Themen">${V.CATS.map(c => `<button type="button" data-c="${c[0]}" aria-pressed="${c === cat}" class="${c === cat ? 'on' : ''}" title="${c[2]}" aria-label="${c[2]}"><span aria-hidden="true">${c[1]}</span></button>`).join('')}</div>` +
        `<h3 class="lab-h3">${cat[1]} ${cat[2]}</h3><ul class="lab-list">${list.map(x => `<li><button type="button" data-e="${x.id}" class="${D.exp && D.exp.e === x ? 'on' : ''}"><span aria-hidden="true">${done.includes(x.id) ? '✅' : '⬜'}</span> ${x.name}${done.includes(x.id) ? '<span class="sr-only"> (geschafft)</span>' : ''}</button></li>`).join('')}</ul>` +
        `<div class="lab-foot"><button type="button" data-v="rand">🎲 Zufall</button>${D.exp ? '<button type="button" data-v="exp">◀ Zurück zum Versuch</button>' : ''}<button type="button" data-v="found">✨ Entdeckt ${found.length}/${Object.keys(DISC).length}</button></div>`;
    } else if (D.view === 'found') {
      h = `<h2 class="lab-h">✨ Deine Entdeckungen</h2><p class="lab-count">${found.length} von ${Object.keys(DISC).length}. Probiere Stoffe aus, um mehr zu finden.</p><ul class="lab-list lab-found">${Object.keys(DISC).map(k => found.includes(k) ? `<li>✨ ${DISC[k]}</li>` : '').join('')}${found.length < Object.keys(DISC).length ? `<li class="lab-open">❔ noch ${Object.keys(DISC).length - found.length} zu finden</li>` : ''}</ul><div class="lab-foot"><button type="button" data-v="${D.exp ? 'exp' : 'list'}">◀ Zurück</button></div>`;
    } else if (D.exp) {
      const x = D.exp, e = x.e, n = e.steps.length;
      h = `<h2 class="lab-h">🧪 ${e.name}</h2><p class="lab-count">${x.done ? '🎉 Geschafft!' : `Schritt ${x.k + 1} von ${n}`}</p><div class="lab-bar" aria-hidden="true"><i style="width:${Math.round((x.done ? n : x.k) / n * 100)}%"></i></div><ol class="lab-steps">` +
        e.steps.map((s, k) => { const st = x.done || k < x.k ? 'ok' : k === x.k ? 'now' : 'todo'; return `<li class="${st}"${st === 'now' ? ' aria-current="step"' : ''}><span class="lab-tick" aria-hidden="true">${st === 'ok' ? '✅' : st === 'now' ? '👉' : '⬜'}</span><div><span class="sr-only">${st === 'ok' ? 'Erledigt: ' : ''}</span>${s.t}${st === 'now' ? `<div class="lab-do">${s.m !== undefined && !s.idle ? chip(s.m) : s.day !== undefined && s.day !== D.G.day ? '<button type="button" class="lab-chip" data-v="light">💡 Licht umschalten</button>' : ''}<button type="button" data-v="demo" aria-pressed="${!!D.demo}">${D.demo ? '⏹ Stopp' : '▶ Vormachen'}</button></div>` : ''}</div></li>`; }).join('') + '</ol>' +
        (x.done ? `<div class="lab-why"><h3 class="lab-h3">Das steckt dahinter</h3><p>${e.why}</p>${e.eq ? `<p class="lab-eq">${e.eq}</p>` : ''}</div>` : '') +
        `<div class="lab-foot"><button type="button" data-v="new" class="lab-new">🧪 Neuer Versuch</button><button type="button" data-v="again">↺ Neu aufbauen</button></div>`;
    }
    box.innerHTML = h;
    if (had) { const f = had.e ? `[data-e="${had.e}"]` : had.c ? `[data-c="${had.c}"]` : had.m !== undefined ? '.lab-chip' : `[data-v="${had.v}"]`; (box.querySelector(f) || box.querySelector('.lab-do button') || box.querySelector('button') || box).focus(); }
    box.onclick = ev => {
      const b = ev.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.m !== undefined) { take(S, +d.m); return; }
      if (d.c) D.cat = d.c;
      else if (d.e) { build(S, V.LIST.find(x => x.id === d.e)); say(D.exp.e.name + '. Erster Schritt: ' + D.exp.e.steps[0].t); const m = D.exp.e.steps[0].m; if (m !== undefined) take(S, m, true); tools(S); }
      else if (d.v === 'new') { D.view = 'list'; D.cat = D.exp ? D.exp.e.cat : D.cat; }
      else if (d.v === 'rand') { const l = V.LIST.filter(x => !done.includes(x.id) && !(D.exp && D.exp.e === x)); const e = (l.length ? l : V.LIST)[R() * (l.length || V.LIST.length) | 0]; build(S, e); tools(S); }
      else if (d.v === 'again') { build(S, D.exp.e); tools(S); }
      else if (d.v === 'demo') { D.demo = !D.demo; D.paused = false; const st = curStep(D); if (D.demo && st && (st.shape || st.m === E)) snapshot(D); tools(S); }
      else if (d.v === 'light') { D.G.day = !D.G.day; tools(S); }
      else if (d.v) D.view = d.v;
      side(S, true);
      const f = document.getElementById('lab-exp'); if (!f.contains(document.activeElement)) { const q = f.querySelector('.lab-do button, .on, button'); if (q) q.focus(); }
    };
  }
  const STATE = ['Gas', 'fest', 'Pulver', 'flüssig', 'Gas', 'Flamme', ''];
  const num = (v, d = 0) => v.toFixed(d).replace('.', ',').replace('-', '−');
  function roomLine(G, i) {
    if (G.open[i]) return 'Offen: Gas kann entweichen.';
    const r = G.regs[G.reg[i]]; if (!r) return 'Kleine Blase';
    const p = [`O₂ ${num(r.o2 / r.vol / AIR * 21)} %`]; Object.keys(r.gas).map(Number).filter(k => k !== I.O2).sort((a, b) => r.gas[b] - r.gas[a]).slice(0, 3).forEach(k => { const q = r.gas[k] / r.vol * 100; if (q >= 0.5) p.push(`${k === I.STEAM ? 'Dampf' : k === I.HE ? 'He' : M[k].sym || M[k].name} ${num(q)} %`); });
    return `Geschlossen: ${p.join(', ')} · Druck ${num(r.p, 1)} bar`;
  }
  function spot(S) {   // Zelle unter dem Zeiger (Maus, Tastatur-Zeiger oder „Vormachen“)
    const D = S.data, G = D.G; let p = null;
    if (D.demo && D.info && D.info.at >= 0) return D.info.at;
    if (D.kon && D.kc) p = D.kc; else if (S.mouse.inside !== false && S.mouse.x >= 0 && S.mouse.bg !== false) p = S.mouse;
    if (!p) return -1; const x = Math.floor(p.x / G.C), y = Math.floor(p.y / G.C); return x >= 0 && y >= 0 && x < G.gw && y < G.gh ? y * G.gw + x : -1;
  }
  function readText(S) { const G = S.data.G, i = spot(S); if (i < 0) return ''; const t = G.t[i]; return `${M[t].name}, ${num(G.T[i])} Grad. ${PASS[t] ? roomLine(G, i) : ''}`; }
  function readout(S) {
    const el = document.getElementById('lab-read'); if (!el) return; const D = S.data, G = D.G, i = spot(S); let h;
    D.hover = i;
    if (i < 0) h = '<b class="lab-rn"><i></i>Zeige auf einen Stoff</b><span class="lab-rt">🌡️ –</span><span class="lab-rs">Hier siehst du, was es ist und wie heiß es ist.</span>';
    else {
      const t = G.t[i], m = M[t], T = G.T[i], pos = Math.max(0, Math.min(100, T < 0 ? 12 + T / 200 * 12 : T < 100 ? 12 + T / 100 * 38 : 50 + Math.log10(T / 100) / 1.5 * 50));
      const st = PASS[t] ? roomLine(G, i) : t === BURNER ? (G.life[i] ? 'brennt' : 'aus: Es fehlt Sauerstoff.') : t === I.CANDLE ? (G.life[i] ? 'brennt' : 'aus') : t === I.TAP ? (G.life[i] ? 'gibt ' + M[G.life[i]].name : 'leer: Berühre ihn mit einem Stoff.') : m.up ? `${STATE[m.k]} · ${KI[Array.isArray(m.up[1]) ? m.up[1][0][0] : m.up[1]] === 4 ? 'verdampft' : m.k === 3 ? 'wird fest' : KI[m.up[1]] === 3 ? 'schmilzt' : 'zerfällt'} bei ${num(m.up[0])} °C` : STATE[m.k];
      h = `<b class="lab-rn"><i style="background:${t === E ? 'transparent' : m.cols[0]}"></i>${m.name}${m.sym ? ' · ' + m.sym : ''}</b><span class="lab-rt">🌡️ ${num(T)} °C</span><span class="lab-tb"><i style="left:${pos.toFixed(0)}%"></i></span><span class="lab-rs">${st}</span>`;
    }
    if (el._h !== h) { el._h = h; el.innerHTML = h; }
  }

  // ---------- Namen an den Gasen ----------
  function labels(S) {
    const D = S.data, G = D.G, B = 22, bw = Math.ceil(G.gw / B), acc = {};
    for (let i = 0; i < G.t.length; i++) { const t = G.t[i]; if (KI[t] !== 4 || t === I.SMOKE) continue; const x = i % G.gw, y = i / G.gw | 0, k = (y / B | 0) * bw + (x / B | 0), a = acc[t] || (acc[t] = {}), c = a[k] || (a[k] = [0, 0, 0]); c[0]++; c[1] += x; c[2] += y; }
    const old = D.labels || [], out = [];
    for (const t in acc) {
      const l = Object.values(acc[t]).filter(c => c[0] >= 24).sort((a, b) => b[0] - a[0]); let n = 0;
      for (const c of l) { const x = c[1] / c[0] * G.C, y = c[2] / c[0] * G.C; if (y < 90 || out.some(o => Math.abs(o.x - x) < (o.t === +t ? 150 : 46) && Math.abs(o.y - y) < (o.t === +t ? 110 : 20))) continue; const o = old.find(q => q.t === +t && Math.hypot(q.x - x, q.y - y) < 80); out.push({ t: +t, tx: x, ty: y, x: o ? o.x : x, y: o ? o.y : y }); if (++n >= 3) break; }
    }
    D.labels = out;
  }
  function drawExtras(S, ctx, G) {
    const D = S.data, C = G.C, sp = D.sparks, still = S.frozenNow;
    if (sp && sp.length) {
      if (!D.paused && !still) D.sparks = sp.filter(p => { p.x += p.vx; p.y += p.vy; p.vy += 0.018; p.vx *= 0.985; p.l -= 0.022; return p.l > 0; });
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const p of D.sparks) { ctx.globalAlpha = Math.min(1, p.l * 1.4); ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x) * C, Math.round(p.y) * C, C, C); }
      ctx.restore();
    }
    if (D.names && D.labels) {
      ctx.save(); ctx.font = '700 14px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(4,14,16,.9)'; ctx.fillStyle = '#fff';
      for (const o of D.labels) { o.x += (o.tx - o.x) * 0.12; o.y += (o.ty - o.y) * 0.12; const n = o.t === I.STEAM ? 'Dampf' : o.t === I.HE ? 'He' : M[o.t].sym || M[o.t].name; ctx.strokeText(n, o.x, o.y); ctx.fillText(n, o.x, o.y); }
      ctx.restore();
    }
    if (!stage()) { D.beam = null; return; }
    // Markierung: Hierhin gehört der nächste Schritt
    const st = curStep(D);
    if (st && st.at && !st.more && D.view === 'exp' && D.B) {
      const [x, y, w = 3, h = 1] = st.at, X = (D.B.cx + x - (w >> 1)) * C, Y = (D.B.fy - y - h) * C, pulse = still ? 0.8 : 0.6 + 0.4 * Math.sin(performance.now() / 260);
      ctx.save(); ctx.setLineDash([7, 5]); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(4,14,16,.7)'; ctx.strokeRect(X - 5, Y - 5, w * C + 10, h * C + 10); ctx.globalAlpha = pulse; ctx.lineWidth = 2; ctx.strokeStyle = '#ffd84a'; ctx.strokeRect(X - 5, Y - 5, w * C + 10, h * C + 10); ctx.setLineDash([]);
      ctx.globalAlpha = 1; const cx = X + w * C / 2, ay = Y - 14 - (still ? 0 : 4 * pulse); ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.moveTo(cx - 9, ay - 10); ctx.lineTo(cx + 9, ay - 10); ctx.lineTo(cx, ay + 2); ctx.fill(); ctx.restore();
    }
    // Vorschau des Gefäßes, Zeiger der Tastatur
    const p = D.kon && D.kc ? D.kc : S.mouse.bg !== false && S.mouse.y > 70 ? S.mouse : null;
    if (p && isVessel(D.mat)) { const q = vesselAt(S, G, D.mat, p.x, p.y); ctx.save(); ctx.globalAlpha = 0.6; ctx.setLineDash([4, 4]); ctx.lineWidth = 2; ctx.strokeStyle = '#d6f4ff'; ctx.strokeRect((q.x - (q.w >> 1)) * C, (V.floor(G) - q.y - q.h) * C, q.w * C, q.h * C); ctx.restore(); }
    if (D.kon && D.kc) { ctx.save(); ctx.translate(D.kc.x, D.kc.y); for (const [w, c] of [[6, '#04100f'], [2.5, '#ffd166']]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(0, 0, 11, 0, 7); ctx.moveTo(-20, 0); ctx.lineTo(-6, 0); ctx.moveTo(6, 0); ctx.lineTo(20, 0); ctx.moveTo(0, -20); ctx.lineTo(0, -6); ctx.moveTo(0, 6); ctx.lineTo(0, 20); ctx.stroke(); } ctx.restore(); }
    if (D.toast && D.toast.n > 0) {
      D.toast.n--; ctx.save(); ctx.globalAlpha = Math.min(1, D.toast.n / 20); ctx.font = `700 ${S.w <= 760 ? 14 : 17}px system-ui, sans-serif`; const w = ctx.measureText(D.toast.t).width + 30, x = D.midX - w / 2, ty = D.toastY || 84; ctx.fillStyle = 'rgba(8,40,36,.94)'; ctx.strokeStyle = '#7ff0d4'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, ty, w, 38, 12) : ctx.rect(x, ty, w, 38); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(D.toast.t, D.midX, ty + 19.5); ctx.restore();
    }
    const usesLaser = D.mat === LASER || D.demo && st && (st.m === LASER || st.more === LASER); if (!usesLaser) { D.beam = null; return; }
    if (D.demo && st && st.at) { const P = laserPos(S), [x, y, w = 3, h = 1] = st.at; D.beam = { x0: P.x, y0: P.y, x1: (D.B.cx + x + (R() - 0.5) * w) * C, y1: (D.B.fy - 1 - y - h / 2) * C, hit: true, a: 1 }; }
    const P = laserPos(S), B = D.beam, on = B && B.a > 0.05, ang = B ? Math.atan2(B.y1 - B.y0, B.x1 - B.x0) : Math.PI / 2;
    ctx.save();
    if (on) {
      ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      for (const [w, c] of [[11, 'rgba(255,30,80,.18)'], [5, 'rgba(255,50,90,.5)'], [1.8, 'rgba(255,225,230,.95)']]) { ctx.globalAlpha = B.a; ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(B.x0, B.y0); ctx.lineTo(B.x1, B.y1); ctx.stroke(); }
      if (B.hit) { const g = ctx.createRadialGradient(B.x1, B.y1, 0, B.x1, B.y1, 34); g.addColorStop(0, 'rgba(255,240,220,.9)'); g.addColorStop(0.3, 'rgba(255,120,80,.45)'); g.addColorStop(1, 'rgba(255,40,60,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(B.x1, B.y1, 34, 0, 7); ctx.fill(); }
      B.a *= 0.6; ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    ctx.fillStyle = '#3b454d'; ctx.fillRect(P.x - 5, 60, 10, P.y - 60);
    ctx.translate(P.x, P.y); ctx.rotate(ang);
    ctx.fillStyle = '#55626c'; ctx.fillRect(-16, -9, 34, 18); ctx.fillStyle = '#76858f'; ctx.fillRect(-16, -9, 34, 5); ctx.fillStyle = '#2b3238'; ctx.fillRect(18, -5, 8, 10); ctx.fillStyle = on ? '#ff5a7a' : '#7a2236'; ctx.fillRect(24, -3, 4, 6);
    ctx.restore();
  }

  // ---------- Anmeldung beim Hintergrund ----------
  function hook(S) { const D = S.data; D.G.onNote = tag => discover(S, tag); }
  BG.register('lab', {
    replace: true, noFX: true, live: true, fps: 30, stage: '🧪 Labor frei',
    init(S) {
      const D = S.data; D.G = newGrid(S);
      D.mat = S.load('labMat', WATER); if (D.mat !== E && !tabOf(D.mat)) D.mat = WATER;
      Object.assign(D, { tab: tabOf(D.mat) || 'nature', sparks: [], beam: null, pour: 0, bi: 1, brush: 2, paint: null, paused: false, speed: 1, undo: [], names: S.load('labNames', true) !== false, kon: false, kc: null, hover: -1, view: 'list', cat: 'wasser', demo: false, n: 0, midX: S.w / 2 });
      const k = KEEP.G, x = KEEP.exp;
      if (k && k.gw === D.G.gw && k.gh === D.G.gh) { D.G = k; if (x) { D.exp = x; D.view = 'exp'; D.B = V.builder(k, KEEP.cx, V.floor(k)); begin(D); } }
      else if (x) { build(S, x.e); }
      else preset(S, D.G);
      const id = !D.exp && S.load('labExp', ''), e = id && V.LIST.find(q => q.id === id); if (e) D.want = e;   // letzter Versuch: wird beim Öffnen von „Labor frei“ wieder aufgebaut
      KEEP.G = D.G; hook(S); tools(S); side(S);
    },
    destroy() { for (const id of ['bg-tools', 'lab-side']) { const b = document.getElementById(id); if (b) b.remove(); } },
    stageChange(S, on) {
      const D = S.data; if (!D.G) return; D.kon = false; D.demo = false; measure(S);
      if (on && D.want && !D.exp) { build(S, D.want); D.want = null; side(S); }
      tools(S);
    },
    pointer(S, type, p) {
      const D = S.data;
      if (type === 'down') {
        if (!p.bg) return; snapshot(D); D.kon = false;
        if (isVessel(D.mat)) { putVessel(S, D.G, D.mat, p.x, p.y); return true; }
        D.paint = { x: p.x, y: p.y }; paint(S, D.G, p.x, p.y, p.x, p.y); return true;
      }
      if (type === 'move' && D.paint) { paint(S, D.G, D.paint.x, D.paint.y, p.x, p.y); D.paint.x = p.x; D.paint.y = p.y; }
      if (type === 'up') D.paint = null;
    },
    cursor() { return 'crosshair'; },
    draw(S) {
      const { ctx, w, h } = S, D = S.data, G = D.G, run = !D.paused && !S.frozenNow; D.n++;
      const bg = S.cache('labbg', w, h, g => {   // Laborwand: dunkle Kacheln
        const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0f1a1c'); gr.addColorStop(1, '#16282a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
        g.strokeStyle = 'rgba(120,200,190,.06)'; g.lineWidth = 1;
        for (let x = 0; x < w; x += 40) { g.beginPath(); g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, h); g.stroke(); }
        for (let y = 0; y < h; y += 40) { g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(w, y + 0.5); g.stroke(); }
      });
      ctx.drawImage(bg, 0, 0, w, h);
      if (S.mouse.down && D.paint) paint(S, G, S.mouse.x, S.mouse.y, S.mouse.x, S.mouse.y);   // gedrückt halten = weiter schütten
      if (D.kpaint > 0 && D.kc) { D.kpaint--; paint(S, G, D.kc.x, D.kc.y, D.kc.x, D.kc.y); }
      if (D.pour > 0 && run) pourStep(S, G);
      if (run) {
        const t0 = performance.now(), n = Math.max(1, Math.min(6, Math.round(S.dt * 60))) * D.speed, max = S.q > 0.8 ? 26 : 14;   // läuft auch im Sparmodus gleich schnell
        for (let k = 0; k < n; k++) { const st = D.demo && curStep(D); if (st && k < 4) { const d0 = G.day; V.demo(S, G, D.B, st, D.base, D.info); if (d0 !== G.day) { tools(S); side(S, true); } } L.step(S, G); if (performance.now() - t0 > max) break; }
        if (D.n % 8 === 0 && stage()) check(S);
      }
      if (D.n % 4 === 0 && stage()) readout(S);
      if (D.n % 20 === 0 && D.names) labels(S);
      if (D.B) KEEP.cx = D.B.cx;
      render(D, G);
      ctx.imageSmoothingEnabled = false;
      if (!G.day && !D.heatView) { ctx.fillStyle = 'rgba(2,4,14,.55)'; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 0.62; }
      ctx.drawImage(G.cv, 0, 0, G.gw * G.C, G.gh * G.C); ctx.globalAlpha = 1;
      if (G.hot && !Settings.motionOff()) {   // Leuchten über Flammen, Lava und glühenden Stoffen
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.imageSmoothingEnabled = true; const W = G.gw * G.C, H = G.gh * G.C;
        ctx.globalAlpha = 0.45; ctx.drawImage(G.gcv, -6, -8, W + 12, H + 12); ctx.globalAlpha = 0.25; ctx.drawImage(G.gcv, -16, -22, W + 32, H + 30); ctx.restore();
      }
      ctx.imageSmoothingEnabled = true;
      drawExtras(S, ctx, G);
    },
    resize(S) { const old = S.data; KEEP.G = old.G || KEEP.G; const o = { view: old.view, cat: old.cat, tab: old.tab }; this.init(S); Object.assign(S.data, o); if (!S.data.exp && S.data.view === 'exp') S.data.view = 'list'; measure(S); tools(S); side(S); }
  });
  Object.assign(L, { DISC, paint, putVessel });
})();
