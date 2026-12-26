// =====================================================================
// v3.2: WEGE UND LANDKARTE FÜR DAS TIPP-ABENTEUER
// Merkt sich, welche Wege schon gegangen wurden, und zeichnet jede Geschichte als Landkarte:
// Erkundetes ist farbig und zeigt das Bild der Szene, alles andere liegt noch grau im Nebel.
// Man schaut sie nur an – eine Geschichte beginnt immer vorne.
// Die Lage der Orte (Feld 1200 × 760) ist vorab so berechnet, dass sich nichts überlappt.
// =====================================================================
const StoryMap = (() => {
  const W = 1200, H = 760, R = 42;
  const PLACE = {
    schule: 'start 130 430, lampe 419 465, apfel 463 602, flur 460 329, geist 687 225, mathe 784 113, freundin 534 205, klavier 630 104, tanz 381 180, keller 665 365, heizung 784 457, tippen 890 354, streichen 1017 479, pause 1011 224, mausfreund 1085 350, kopierer 581 509, kopie 754 597, papier 609 634, fenster 97 569, bett 219 634, eule 276 521',
    zeit: 'start 130 430, urzeit 615 571, dino 727 634, spielen 511 634, haustier 917 634, baum 705 467, warnen 897 398, retten 841 528, harz 992 525, malen 1028 391, rom 486 338, handel 403 434, caesar 757 219, salat 934 129, zahn 880 260, maerz 808 104, arena 616 362, loewe 530 469, tarnung 779 353, zukunft 289 303, schule 353 181, tippen 223 180, lehren 548 104, haus 481 201, socke 679 104, buch 608 219, robo 136 287',
    chaos: 'start 130 430, toast 376 406, viral 530 449, hund 412 546, schuhe 522 634, graben 279 629, clown 683 575, zirkus 837 622, hupe 380 263, eiswagen 520 193, brunnen 724 231, sahne 649 105, eis 249 180, bus 597 320, bahnhof 692 434, referat 848 399, wahrheit 1050 412, watscheln 885 260, pinguin 965 534',
    drache: 'start 130 430, ausrede 244 344, huhn 404 316, ei 363 180, mut 504 212, kueche 178 217, waffe 379 455, wolle 543 350, raetsel 580 488, witz 513 615, fluss 304 577, hoehle 726 402, tee 713 545, schal 866 365, kampf 903 502, zahn 917 634, asche 1085 489, buh 804 239, flug 847 104, gold 982 278, nichts 702 104, erzaehl 665 274',
    insel: 'start 130 430, verkauf 109 289, schiff 326 516, sturm 606 601, musik 748 634, zwiebel 467 634, ehrlich 759 502, zuhause 883 582, deck 355 377, koenigin 497 330, hilda 468 470, flaschen 617 459, floss 384 239, leuchten 522 189, bleiben 624 104, leuchtturm 748 160, strand 708 296, klo 898 172, graben 831 378, hoehle 954 302, gold 973 467, tausch 1085 371, gustav 1047 190',
    maerchen: 'start 130 430, ersatz 397 561, knurren 269 634, team 569 466, skate 688 366, tausch 816 457, topf 965 573, kaffee 910 338, schlaf 1026 440, oma 576 634, zocken 824 634, backen 699 557, besuch 267 307, glas 172 189, garten 339 180, schreiben 502 195, punkt 662 104, weiter 709 224, kappe 363 422, jaeger 498 338',
    raumschiff: 'start 130 430, paket 301 380, wesen 431 236, botschaft 557 104, uff 550 303, pruefung 646 203, salat 435 378, ottilie 422 520, asteroiden 624 567, wrack 795 524, schleife 886 416, wieder 965 532, tasse 734 634, puenktlich 505 633, vertrauen 372 634, planet 244 601, notruf 555 445, singen 669 369, abwurf 211 276, stille 309 181',
    computer: 'start 130 430, login 381 598, gesperrt 516 634, sicher 658 437, phishing 779 268, entlarvt 922 168, geklickt 738 131, antivirus 756 542, quarantaene 660 634, update 854 634, wurm 899 429, patch 1083 472, binaer 965 556, stecker 1047 334, muell 235 303, retten 310 181, text 165 180, cpu 373 340, schleife 295 451, kuehlen 438 468, konsole 449 220, hilfe 593 135, loeschen 635 271, exit 516 347',
    berg: 'start 130 430, aufstieg 429 425, feld 502 278, robben 619 162, rennen 630 304, schild 492 551, wand 608 487, gaemse 665 616, huette 779 448, funk 940 400, gipfel 940 257, anleitung 1053 327, bergwacht 1047 525, feuer 864 589, rosa 761 307, abstieg 254 336, bach 379 229, licht 251 195, kompass 138 268, schutz 237 511, iglu 145 613, yeti 270 634, buch 362 549',
    pokal: 'start 130 430, klecks 558 104, meister 413 306, decke 382 443, kochen 257 455, plaudern 633 217, kamera 344 634, schuhe 654 634, yuna 209 634, zeitung 791 634, kueche 846 104, nachtisch 972 221, gefaess 1017 104, haar 760 196, hund 669 351, kraulen 734 460, falle 857 292, musik 506 449, konzert 546 329, gesetz 497 577, tuba 618 519, direktorin 864 430, polieren 1032 401, wahrheit 965 525',
    finale: 'start 130 430, schuhe 256 300, hocke 346 180, ball 508 329, flach1 698 275, flach2 576 459, lupfer1 402 442, lupfer2 741 412, sieben 558 192, pfiff 848 201, handy 741 104, trainer 472 573, plan 780 551, raupe 989 499, rueckwaerts 965 634, huhn 324 634, umarmung 654 634',
    traum: 'start 130 430, schwer 266 322, radieren 416 329, reiten 426 187, malen 271 180, flug 552 390, candy 702 265, zahn 580 181, kummer 753 130, baer 883 208, dunkel 899 350, trost 1034 232, loesen 1006 488, zahlen 1085 367, hoch 651 500, stern 684 634, botschaft 793 451, landung 828 589, schiff 302 509, socken 270 634, wal 455 500, wachs 421 634'
  };
  // Landschaft je Geschichte: Farben (Meer, tief, Land hell/dunkel, Tinte, Weg) und was dort herumsteht
  const T = {
    stadt:   { sea: '#7fb0c9', deep: '#5a8fae', a: '#d9d79b', b: '#a9bf78', sand: '#ecdcae', ink: '#43321f', road: '#fff3cf', edge: '#7b4a22', deco: ['haus', 'haus', 'baum', 'baum', 'turm', 'haus', 'busch'], water: ['welle', 'boot'] },
    gebirge: { sea: '#7ba9b8', deep: '#578796', a: '#cfd08f', b: '#8fae6d', sand: '#e6d7a8', ink: '#3a2d1c', road: '#fff0c9', edge: '#7a3f1d', deco: ['berg', 'berg', 'tanne', 'tanne', 'burg', 'berg', 'tanne'], water: ['welle', 'boot'] },
    schnee:  { sea: '#8bb9d6', deep: '#6496b8', a: '#f3f6f7', b: '#cfdfe6', sand: '#e6edf0', ink: '#2c3f52', road: '#ffe9b8', edge: '#8a4a20', deco: ['gipfel', 'gipfel', 'tanne', 'tanne', 'huette', 'gipfel', 'tanne'], water: ['welle', 'scholle'] },
    insel:   { sea: '#4fb3bf', deep: '#2d8ea1', a: '#f3dfa2', b: '#c5cd78', sand: '#fbeec2', ink: '#4a2f14', road: '#fff8dc', edge: '#9a4b17', deco: ['palme', 'palme', 'berg', 'busch', 'palme', 'fels'], water: ['welle', 'schiff', 'schlange', 'welle'] },
    wald:    { sea: '#86b3b0', deep: '#5f918f', a: '#bfd08a', b: '#7fa861', sand: '#e2dba6', ink: '#33301a', road: '#fff2c4', edge: '#83451c', deco: ['tanne', 'baum', 'baum', 'pilz', 'tanne', 'turm', 'baum'], water: ['welle', 'boot'] },
    zeit:    { sea: '#8fb5bb', deep: '#648f98', a: '#e3cd95', b: '#c0ae6a', sand: '#f1e3b6', ink: '#42301c', road: '#fff4d2', edge: '#7e431d', deco: ['vulkan', 'saeulen', 'palme', 'saeulen', 'hochhaus', 'palme', 'fels'], water: ['welle', 'schlange'] },
    wolken:  { sea: '#6d7fc4', deep: '#4c5aa3', a: '#fdf3ff', b: '#e2d3f5', sand: '#ffffff', ink: '#4b3a78', road: '#ffe7a3', edge: '#8a4d9e', deco: ['wolke', 'wolke', 'mond', 'wolke', 'stern', 'wolke'], water: ['stern', 'stern', 'wolke'] },
    weltall: { sea: '#1c2350', deep: '#10142f', a: '#4a4a96', b: '#33377a', sand: '#5a4fa3', ink: '#dfe6ff', road: '#ffe08a', edge: '#0d1130', deco: ['planet', 'stern', 'krater', 'stern', 'planet', 'stern'], water: ['stern', 'stern', 'komet', 'stern'], dark: true },
    platine: { sea: '#155a5a', deep: '#0c3f42', a: '#2f8f74', b: '#1f7360', sand: '#58b08c', ink: '#eafff2', road: '#ffd76a', edge: '#0b3336', deco: ['chip', 'leitung', 'chip', 'leitung', 'lampe', 'chip'], water: ['leitung', 'leitung'], dark: true }
  };
  const LOOK = { schule: 'stadt', drache: 'gebirge', raumschiff: 'weltall', pokal: 'stadt', zeit: 'zeit', insel: 'insel', computer: 'platine', finale: 'stadt', chaos: 'stadt', maerchen: 'wald', berg: 'schnee', traum: 'wolken' };

  // ---------- Wege ----------
  const spots = id => Object.fromEntries(PLACE[id].split(', ').map(x => { const [k, a, b] = x.split(' '); return [k, [+a, +b]]; }));
  const taken = (st, p, key, i) => p.went.includes(key + ':' + i);
  // Spielstände vor 3.3 (ohne „w“) haben Wege nur zum Teil gemerkt. Ein Weg gilt dort auch als gegangen, wenn sein Ziel
  // bekannt ist und man nur so dorthin kommt oder an dieser Kreuzung noch gar kein Weg gemerkt wurde. (einmalig, js/games/story.js)
  function oldWays(st, p) {
    const to = {}, went = new Set(p.went);
    for (const k of Object.keys(st.nodes)) st.nodes[k].c.forEach((c, i) => c.to.forEach(t => (to[t] = to[t] || new Set()).add(k + ':' + i)));
    for (const k of p.seen) {
      if (!st.nodes[k]) continue;
      const none = !p.went.some(w => w.startsWith(k + ':'));
      st.nodes[k].c.forEach((c, i) => { if (c.to.some(t => p.seen.includes(t) && (none || to[t].size === 1))) went.add(k + ':' + i); });
    }
    return [...went];
  }
  // alle Verbindungen der Karte: von, nach, schon gegangen?
  function roads(st, p) {
    const out = new Map();
    for (const k of Object.keys(st.nodes)) st.nodes[k].c.forEach((c, i) => c.to.forEach(t => {
      const id = [k, t].sort().join('|'), on = taken(st, p, k, i) && p.seen.includes(t), o = out.get(id);
      if (o) o.on = o.on || on; else out.set(id, { a: k, b: t, on });
    }));
    return [...out.values()];
  }

  // ---------- Zeichnen ----------
  const mix = (a, b, t) => { const f = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = f(a), y = f(b); return x.map((v, i) => v + (y[i] - v) * t); };
  const random = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  // weiches Rauschen für Küste und Bodenfarben
  function noise(seed) {
    const h = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7 + seed * 17.3) * 43758.5453; return n - Math.floor(n); }, s = t => t * t * (3 - 2 * t);
    const n = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = s(x - i), v = s(y - j); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
    return (x, y) => n(x, y) * 0.6 + n(x * 2.1 + 9, y * 2.1) * 0.27 + n(x * 4.3, y * 4.3 + 5) * 0.13;
  }
  const curve = (e, P, i) => { const [ax, ay] = P[e.a], [bx, by] = P[e.b], k = (i % 2 ? 1 : -1) * (0.07 + (i * 37 % 10) / 160); return { ax, ay, bx, by, cx: (ax + bx) / 2 - (by - ay) * k, cy: (ay + by) / 2 + (bx - ax) * k }; };
  const along = (q, t) => { const u = 1 - t; return [u * u * q.ax + 2 * u * t * q.cx + t * t * q.bx, u * u * q.ay + 2 * u * t * q.cy + t * t * q.by]; };

  // kleine Zeichnungen, wie mit der Feder: Fuß bei (0, 0), etwa 40 breit
  const poly = (x, pts, fill, line = true) => { x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); if (fill) { x.fillStyle = fill; x.fill(); } if (line) x.stroke(); };
  const lineTo = (x, ...p) => { x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); };
  const disc = (x, a, b, r, fill, line = true) => { x.beginPath(); x.arc(a, b, r, 0, 7); if (fill) { x.fillStyle = fill; x.fill(); } if (line) x.stroke(); };
  const DRAW = {
    berg(x, r) { const h = 38 + r() * 14; poly(x, [[-28, 0], [-13, -h * 0.62], [-7, -h * 0.55], [2, -h], [13, -h * 0.5], [18, -h * 0.56], [30, 0]], '#b9a582'); poly(x, [[2, -h], [13, -h * 0.5], [18, -h * 0.56], [30, 0], [8, 0], [4, -h * 0.4]], '#8e7a5b', false); lineTo(x, [2, -h], [4, -h * 0.4], [8, 0]); lineTo(x, [10, -h * 0.5], [14, -h * 0.2]); lineTo(x, [18, -h * 0.4], [22, -6]); },
    gipfel(x, r) { const h = 46 + r() * 16; poly(x, [[-30, 0], [0, -h], [32, 0]], '#a9bccb'); poly(x, [[0, -h], [32, 0], [8, 0]], '#7f97ab', false); poly(x, [[-13, -h * 0.57], [0, -h], [14, -h * 0.56], [8, -h * 0.62], [3, -h * 0.5], [-3, -h * 0.62], [-7, -h * 0.5]], '#ffffff'); },
    vulkan(x) { poly(x, [[-32, 0], [-9, -40], [9, -40], [33, 0]], '#9b6a4f'); poly(x, [[-9, -40], [9, -40], [6, -30], [2, -20], [-3, -31]], '#ef6a35'); for (const [a, b, r] of [[2, -50, 7], [10, -58, 9], [-3, -61, 7]]) disc(x, a, b, r, '#e9e0d2'); },
    tanne(x, r) { const n = 2 + (r() * 2 | 0); for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 17, b = (i % 2) * 5, h = 26 + r() * 8; lineTo(x, [a, b], [a, b - 7]); poly(x, [[a - 9, b - 6], [a, b - h], [a + 9, b - 6]], i % 2 ? '#5f8a55' : '#4d7a4a'); lineTo(x, [a + 2, b - h + 9], [a + 5, b - 9]); } },
    baum(x, r) { const n = 1 + (r() * 2.4 | 0); for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 20, b = (i % 2) * 5; lineTo(x, [a, b], [a, b - 13]); disc(x, a, b - 20, 10 + r() * 3, i % 2 ? '#86a953' : '#739c4c'); x.beginPath(); x.arc(a + 1, b - 19, 6, 0.2, 1.7); x.stroke(); } },
    busch(x) { for (const [a, b, r] of [[-9, -5, 7], [8, -5, 6], [0, -9, 8]]) disc(x, a, b, r, '#8fae58'); },
    palme(x) { x.beginPath(); x.moveTo(-3, 0); x.quadraticCurveTo(-1, -16, 6, -30); x.lineWidth *= 2.4; x.stroke(); x.lineWidth /= 2.4; for (const [a, b, c, d] of [[-8, -40, -15, -25], [0, -46, -10, -42], [16, -44, 25, -36], [18, -34, 21, -20], [6, -48, 14, -50]]) { x.beginPath(); x.moveTo(6, -30); x.quadraticCurveTo(a, b, c, d); x.quadraticCurveTo((a + 6) / 2, (b - 26) / 2 - 2, 6, -30); x.fillStyle = '#5f9a4b'; x.fill(); x.stroke(); } disc(x, 4, -28, 2.4, '#8a5a2b'); disc(x, 9, -27, 2.4, '#8a5a2b'); },
    fels(x) { poly(x, [[-16, 0], [-12, -12], [-2, -17], [9, -13], [16, 0]], '#b7ab95'); lineTo(x, [-2, -17], [1, -7], [-3, 0]); },
    haus(x, r) { const c = ['#c8553d', '#5d7fa3', '#b98235'][r() * 3 | 0], w = 11 + r() * 4; poly(x, [[-w, 0], [-w, -14], [w, -14], [w, 0]], '#f2e6c8'); poly(x, [[-w - 4, -13], [-w + 3, -26], [w - 3, -26], [w + 4, -13]], c); poly(x, [[-3, 0], [-3, -8], [3, -8], [3, 0]], '#7a5230'); poly(x, [[w - 7, -26], [w - 7, -32], [w - 3, -32], [w - 3, -25]], '#d9c7a0'); },
    huette(x) { poly(x, [[-14, 0], [-14, -12], [14, -12], [14, 0]], '#a56f3f'); poly(x, [[-19, -11], [0, -27], [19, -11]], '#f7fbff'); poly(x, [[-4, 0], [-4, -9], [4, -9], [4, 0]], '#ffd66b'); },
    turm(x) { poly(x, [[-7, 0], [-6, -31], [6, -31], [7, 0]], '#e4d6b5'); poly(x, [[-10, -30], [0, -47], [10, -30]], '#b5483a'); poly(x, [[-2, -17], [-2, -23], [2, -23], [2, -17]], '#4a3826'); lineTo(x, [0, -47], [0, -54]); poly(x, [[0, -54], [9, -51.5], [0, -49]], '#e0b13c'); },
    burg(x) { for (const [a, h] of [[-19, 26], [19, 26], [0, 36]]) { poly(x, [[a - 7, 0], [a - 7, -h], [a + 7, -h], [a + 7, 0]], '#d8cbb0'); poly(x, [[a - 9, -h], [a, -h - 15], [a + 9, -h]], '#7d5a86'); } poly(x, [[-13, 0], [-13, -17], [13, -17], [13, 0]], '#cbbd9f'); poly(x, [[-4, 0], [-4, -8], [0, -12], [4, -8], [4, 0]], '#4a3826'); },
    saeulen(x) { for (const a of [-15, -5, 5, 15]) poly(x, [[a - 2.6, -3], [a - 2.6, -24], [a + 2.6, -24], [a + 2.6, -3]], '#f4ead0'); poly(x, [[-20, 0], [-20, -3.5], [20, -3.5], [20, 0]], '#e2d3ab'); poly(x, [[-21, -24], [0, -37], [21, -24]], '#e2d3ab'); },
    hochhaus(x) { for (const [a, h, c] of [[-12, 34, '#9db7bf'], [12, 27, '#b3a7c4'], [0, 46, '#c3d3d3']]) { poly(x, [[a - 7, 0], [a - 7, -h], [a + 7, -h], [a + 7, 0]], c); for (let b = 8; b < h - 4; b += 8) lineTo(x, [a - 4, -b], [a + 4, -b]); } },
    pilz(x) { poly(x, [[-4, 0], [-3, -12], [3, -12], [4, 0]], '#f7ecd2'); x.beginPath(); x.moveTo(-14, -11); x.quadraticCurveTo(-11, -27, 0, -27); x.quadraticCurveTo(11, -27, 14, -11); x.closePath(); x.fillStyle = '#cb4637'; x.fill(); x.stroke(); disc(x, -5, -18, 2.3, '#fff', false); disc(x, 4, -21, 2, '#fff', false); disc(x, 7, -15, 1.8, '#fff', false); },
    wolke(x) { x.beginPath(); x.moveTo(-22, 0); x.arc(-16, -8, 9, 2.4, 4.6); x.arc(-4, -15, 11, 3.5, 5.6); x.arc(12, -10, 10, 4.3, 7.4); x.closePath(); x.fillStyle = '#ffffff'; x.fill(); x.stroke(); },
    mond(x) { x.beginPath(); x.arc(0, -18, 16, 0.6, 5.1); x.quadraticCurveTo(-6, -22, 13, -9); x.closePath(); x.fillStyle = '#ffe28a'; x.fill(); x.stroke(); },
    stern(x, r) { const s = 5 + r() * 6; x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? s * 0.32 : s; x.lineTo(Math.cos(a) * q, -8 + Math.sin(a) * q); } x.closePath(); x.fillStyle = '#ffe9a6'; x.fill(); },
    planet(x, r) { const c = ['#d98a5b', '#7fb7c9', '#c78fc4'][r() * 3 | 0], q = 13 + r() * 6; disc(x, 0, -16, q, c); x.save(); x.beginPath(); x.arc(0, -16, q, 0, 7); x.clip(); x.globalAlpha *= 0.35; x.fillStyle = '#fff'; x.fillRect(-20, -26, 40, 4); x.fillRect(-20, -14, 40, 5); x.restore(); if (r() > 0.4) { x.beginPath(); x.ellipse(0, -16, q * 1.7, q * 0.42, -0.35, 0.25, 2.9); x.stroke(); } },
    krater(x) { disc(x, 0, -9, 15, '#8d8bb5'); disc(x, -5, -12, 4, '#6f6d9c'); disc(x, 6, -5, 3, '#6f6d9c'); disc(x, 4, -16, 2, '#6f6d9c'); },
    komet(x) { for (const d of [-4, 0, 4]) lineTo(x, [6, -10 + d], [34 - Math.abs(d) * 2, -26 + d]); disc(x, 0, -6, 6, '#ffe9a6'); },
    chip(x) { for (let i = -10; i <= 10; i += 5) { lineTo(x, [i, 2], [i, -30]); lineTo(x, [-16, i - 14], [16, i - 14]); } poly(x, [[-12, -2], [-12, -26], [12, -26], [12, -2]], '#123c40'); disc(x, -7, -21, 1.6, '#ffd76a', false); lineTo(x, [-6, -12], [7, -12]); },
    leitung(x, r) { const d = r() > 0.5 ? 1 : -1; lineTo(x, [-26, 0], [-8, 0], [4, -12 * d], [24, -12 * d]); disc(x, -26, 0, 3, '#ffd76a'); disc(x, 24, -12 * d, 3, '#ffd76a'); },
    lampe(x) { lineTo(x, [-3, 4], [-3, -8]); lineTo(x, [3, 4], [3, -8]); poly(x, [[-8, -8], [-8, -20], [0, -27], [8, -20], [8, -8]], '#ff7b6b'); },
    welle(x) { for (const [a, b] of [[-14, 0], [4, 6]]) { x.beginPath(); x.moveTo(a - 9, b); x.quadraticCurveTo(a - 4, b - 6, a, b); x.quadraticCurveTo(a + 5, b - 6, a + 10, b); x.stroke(); } },
    boot(x) { poly(x, [[-13, -5], [13, -5], [8, 2], [-8, 2]], '#9a6234'); lineTo(x, [0, -5], [0, -28]); poly(x, [[2, -27], [14, -9], [2, -9]], '#fffaf0'); },
    schiff(x) { poly(x, [[-24, -8], [24, -10], [16, 4], [-17, 4]], '#8d5a2f'); for (const [a, h] of [[-10, 34], [8, 40]]) { lineTo(x, [a, -8], [a, -h - 6]); poly(x, [[a - 9, -h], [a + 9, -h], [a + 11, -h + 21], [a - 7, -h + 21]], '#fffaf0'); } poly(x, [[8, -46], [19, -43], [8, -40]], '#c0392b'); },
    schlange(x) { for (const [a, r] of [[-20, 9], [2, 11], [24, 8]]) { x.beginPath(); x.arc(a, 0, r, Math.PI, 0); x.lineTo(a + r - 5, 0); x.arc(a, 0, r - 5, 0, Math.PI, true); x.closePath(); x.fillStyle = '#5fa06a'; x.fill(); x.stroke(); } x.beginPath(); x.moveTo(-34, 0); x.quadraticCurveTo(-36, -26, -44, -25); x.quadraticCurveTo(-53, -23, -50, -16); x.lineTo(-42, -16); x.quadraticCurveTo(-40, -8, -40, 0); x.closePath(); x.fillStyle = '#5fa06a'; x.fill(); x.stroke(); disc(x, -45, -20, 1.4, '#222'); },
    scholle(x) { poly(x, [[-18, 0], [-10, -7], [12, -6], [19, 1], [4, 5]], '#ffffff'); }
  };

  const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  // Landschaft ohne Wege: Meer, Küste, Boden, Berge, Bäume …
  function land(st, P, E, C, k) {
    const cv = sheet(W * k, H * k), x = cv.getContext('2d', { willReadFrequently: true }); x.scale(k, k);
    const seed = 3 + Object.keys(LOOK).indexOf(st.id), N = noise(seed), G = 8, gw = W / G + 1, gh = H / G + 1, F = new Float32Array(gw * gh);
    const pts = Object.values(P).map(p => [p[0], p[1], 92]); E.forEach(e => { const q = curve(e, P, E.indexOf(e)); [0.3, 0.5, 0.7].forEach(t => pts.push([...along(q, t), 58])); });
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
      const a = i * G, b = j * G; let f = 0;
      for (const p of pts) { const d = ((a - p[0]) ** 2 + (b - p[1]) ** 2) / (p[2] * p[2]); if (d < 5) f += Math.exp(-d * 1.15); }
      const rim = Math.min(a - 34, W - 34 - a, b - 34, H - 34 - b); F[j * gw + i] = f + (N(a / 95, b / 95) - 0.42) * 0.95 - Math.max(0, 46 - rim) * 0.02;
    }
    const at = (a, b) => F[Math.max(0, Math.min(gh - 1, Math.round(b / G))) * gw + Math.max(0, Math.min(gw - 1, Math.round(a / G)))], LV = 0.36;
    // Boden- und Wasserfarben als kleines, weich vergrößertes Bild
    const sand = mix(C.sand, C.sand, 0), paint = isLand => { const c = sheet(gw, gh), y = c.getContext('2d'), im = y.createImageData(gw, gh); for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const f = F[j * gw + i], n = N(i / 9 + 40, j / 9), v = isLand ? mix(C.a, C.b, Math.max(0, Math.min(1, (n - 0.3) * 2.2))) : mix(C.sea, C.deep, Math.max(0, Math.min(1, (LV - f) * 1.5))), o = (j * gw + i) * 4, s = isLand ? Math.max(0, 1 - (f - LV) * 5) : 0, t = sand; for (let q = 0; q < 3; q++) im.data[o + q] = v[q] + (t[q] - v[q]) * s; im.data[o + 3] = 255; } y.putImageData(im, 0, 0); return c; };
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(paint(false), 0, 0, W + G, H + G);
    // Höhenlinie zum Wert lv: Linienpfad und auf Wunsch die Fläche darüber (volle Felder je Zeile zusammengefasst)
    const iso = (lv, area) => {
      const fill = new Path2D(), line = new Path2D();
      for (let j = 0; j + 1 < gh; j++) {
        let run = -1;
        const flush = i => { if (run >= 0 && area) fill.rect(run * G - 0.4, j * G - 0.4, (i - run) * G + 0.8, G + 0.8); run = -1; };
        for (let i = 0; i + 1 < gw; i++) {
          const o = j * gw + i, v = [F[o], F[o + 1], F[o + gw + 1], F[o + gw]], n = (v[0] > lv) + (v[1] > lv) + (v[2] > lv) + (v[3] > lv);
          if (n === 4) { if (run < 0) run = i; continue; }
          flush(i); if (!n) continue;
          const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], out = [], cut = [];
          for (let q = 0; q < 4; q++) {
            const r = (q + 1) % 4; if (v[q] > lv) out.push(c[q]);
            if (v[q] > lv !== v[r] > lv) { const t = (lv - v[q]) / (v[r] - v[q]), p = [c[q][0] + (c[r][0] - c[q][0]) * t, c[q][1] + (c[r][1] - c[q][1]) * t]; out.push(p); cut.push(p); }
          }
          if (area) { out.forEach((p, q) => q ? fill.lineTo(p[0] * G, p[1] * G) : fill.moveTo(p[0] * G, p[1] * G)); fill.closePath(); }
          for (let q = 0; q + 1 < cut.length; q += 2) { line.moveTo(cut[q][0] * G, cut[q][1] * G); line.lineTo(cut[q + 1][0] * G, cut[q + 1][1] * G); }
        }
        flush(gw - 1);
      }
      return { fill, line };
    };
    x.lineCap = x.lineJoin = 'round';
    if (!C.dark) [0.06, 0.18, 0.28].forEach((v, i) => { x.strokeStyle = '#ffffff'; x.globalAlpha = 0.16 + i * 0.14; x.lineWidth = 1.6; x.stroke(iso(v).line); }); x.globalAlpha = 1;
    const coast = iso(LV, true), ground = paint(true);
    x.save(); x.shadowColor = 'rgba(20, 20, 10, .4)'; x.shadowBlur = 10 * k; x.shadowOffsetY = 4 * k; x.fillStyle = C.a; x.fill(coast.fill); x.restore();
    x.save(); x.clip(coast.fill); x.drawImage(ground, 0, 0, W + G, H + G); x.restore();
    x.strokeStyle = C.ink; x.globalAlpha = C.dark ? 0.35 : 0.8; x.lineWidth = 2.2; x.stroke(coast.line); x.globalAlpha = 1;
    // Zeichnungen verteilen: nie auf Orten oder Wegen, gleiche Dinge stehen gern beieinander
    const r = random(seed * 997 + 11), put = [], path = E.flatMap((e, i) => { const q = curve(e, P, i); return Array.from({ length: 13 }, (_, n) => along(q, n / 12)); });
    for (let n = 0; n < 2600 && put.length < 150; n++) {
      const a = 60 + r() * (W - 120), b = 84 + r() * (H - 140), f = Math.min(at(a, b), at(a - 24, b), at(a + 24, b), at(a, b - 24)), top = Math.max(at(a, b), at(a - 40, b), at(a + 40, b), at(a, b - 36), at(a, b + 14)), onLand = f > LV + 0.03, sea = top < LV - 0.06;
      if ((!onLand && !sea) || (a < 470 && b < 170) || (a > W - 200 && b > H - 200)) continue;
      if (Object.values(P).some(p => Math.abs(a - p[0]) < R + 36 && b - p[1] > -R - 8 && b - p[1] < R + 62) || path.some(p => Math.abs(a - p[0]) < 30 && b - p[1] > -9 && b - p[1] < 44) || put.some(p => Math.abs(p.a - a) < (sea ? 90 : 44) && Math.abs(p.b - b) < (sea ? 62 : 27))) continue;
      const D = sea ? C.water : C.deco, u = Math.min(0.999, Math.max(0, (N(a / 170 + 70, b / 170) - 0.25) * 2)); put.push({ a, b, d: D[(sea ? r() : (u * 0.75 + r() * 0.25)) * D.length | 0] });
    }
    put.sort((p, q) => p.b - q.b).forEach(p => { x.save(); x.translate(p.a, p.b); const z = 0.95 + r() * 0.3; x.scale(z, z); x.strokeStyle = C.ink; x.lineWidth = 1.5; x.globalAlpha = p.d === 'welle' || p.d === 'leitung' ? 0.6 : 1; DRAW[p.d](x, r); x.restore(); });
    return cv;
  }

  // graue Fassung für alles, was noch niemand gesehen hat
  function grey(cv, dark) {
    const c = sheet(cv.width, cv.height), x = c.getContext('2d'); x.drawImage(cv, 0, 0); const im = x.getImageData(0, 0, c.width, c.height), d = im.data, base = dark ? 118 : 196, amt = dark ? 0.5 : 0.52;
    for (let i = 0; i < d.length; i += 4) { const g = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11, v = g + (base - g) * amt; d[i] = v; d[i + 1] = v; d[i + 2] = v + 3; }
    x.putImageData(im, 0, 0); return c;
  }

  // Die ganze Karte. pic(canvas, key) malt das Bild einer Szene.
  function draw(cv, st, p, { pic, here } = {}) {
    const k = cv.width / W, x = cv.getContext('2d'), C = T[LOOK[st.id]], P = spots(st.id), E = roads(st, p), seen = key => key === st.start || p.seen.includes(key), r = random(77);
    x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, W, H); x.lineCap = x.lineJoin = 'round';
    // Blatt mit unregelmäßigem Rand
    const rag = new Path2D(), M = 13, ed = []; for (let a = M; a < W - M; a += 26) ed.push([a, M + (r() - 0.5) * 9]); for (let b = M; b < H - M; b += 26) ed.push([W - M + (r() - 0.5) * 9, b]); for (let a = W - M; a > M; a -= 26) ed.push([a, H - M + (r() - 0.5) * 9]); for (let b = H - M; b > M; b -= 26) ed.push([M + (r() - 0.5) * 9, b]);
    ed.forEach((q, i) => i ? rag.lineTo(q[0], q[1]) : rag.moveTo(q[0], q[1])); rag.closePath();
    x.save(); x.shadowColor = 'rgba(0, 0, 0, .45)'; x.shadowBlur = 12 * k; x.shadowOffsetY = 3 * k; x.fillStyle = '#ecdcb2'; x.fill(rag); x.restore();
    const col = land(st, P, E, C, k), mask = sheet(cv.width, cv.height), m = mask.getContext('2d'); m.scale(k, k);
    // Aufgedeckt ist, wo man war: weiche Kreise um Orte und entlang der gegangenen Wege
    const spot = (a, b, q) => { const g = m.createRadialGradient(a, b, q * 0.45, a, b, q); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); m.fillStyle = g; m.beginPath(); m.arc(a, b, q, 0, 7); m.fill(); };
    Object.keys(P).filter(seen).forEach(key => spot(...P[key], 128)); E.forEach((e, i) => { if (e.on) { const q = curve(e, P, i); for (let t = 0.1; t < 1; t += 0.1) spot(...along(q, t), 84); } });
    if (Object.keys(P).every(seen)) { m.fillStyle = '#000'; m.fillRect(0, 0, W, H); }   // alles entdeckt: die ganze Karte wird farbig
    m.globalCompositeOperation = 'source-in'; m.setTransform(1, 0, 0, 1, 0, 0); m.drawImage(col, 0, 0);
    const F = 40; x.save(); x.beginPath(); x.rect(F, F, W - 2 * F, H - 2 * F); x.clip(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(grey(col, C.dark), 0, 0); x.drawImage(mask, 0, 0); x.restore();
    // Wege: gegangen = Straße, sonst graue Punkte
    const way = (e, i) => { const q = curve(e, P, i); x.beginPath(); x.moveTo(q.ax, q.ay); x.quadraticCurveTo(q.cx, q.cy, q.bx, q.by); };
    E.forEach((e, i) => { if (e.on) return; way(e, i); x.setLineDash([0.1, 13]); x.lineWidth = 8; x.strokeStyle = C.dark ? '#33364a' : '#ffffff'; x.stroke(); way(e, i); x.lineWidth = 5; x.strokeStyle = C.dark ? '#c9ccd8' : '#6f7076'; x.stroke(); x.setLineDash([]); });
    E.forEach((e, i) => { if (!e.on) return; way(e, i); x.lineWidth = 15; x.strokeStyle = C.edge; x.stroke(); way(e, i); x.lineWidth = 10; x.strokeStyle = C.road; x.stroke(); way(e, i); x.setLineDash([9, 10]); x.lineWidth = 2.4; x.strokeStyle = C.edge; x.stroke(); x.setLineDash([]); });
    // Orte (Namen zum Schluss, damit nichts sie verdeckt)
    const names = [];
    for (const key of Object.keys(P).sort((a, b) => P[a][1] - P[b][1])) {
      const [a, b] = P[key], n = st.nodes[key];
      if (!seen(key)) { disc(x, a, b + 3, 31, 'rgba(0, 0, 0, .22)', false); x.strokeStyle = '#6f7076'; x.lineWidth = 3; x.setLineDash([7, 6]); disc(x, a, b, 30, '#dcdcdf'); x.setLineDash([]); x.fillStyle = '#5b5c63'; x.font = 'bold 32px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', a, b + 2); continue; }
      const start = key === st.start, rr = start ? R + 6 : R;
      disc(x, a, b + 4, rr + 6, 'rgba(0, 0, 0, .35)', false);
      if (n.end) { x.beginPath(); for (let i = 0; i <= 48; i++) { const w = i / 48 * Math.PI * 2, q = rr + 6 + (i % 2 ? 0 : 5); x.lineTo(a + Math.cos(w) * q, b + Math.sin(w) * q); } x.closePath(); x.fillStyle = '#e8b43a'; x.fill(); x.lineWidth = 1.6; x.strokeStyle = '#7a4c10'; x.stroke(); }
      else { x.lineWidth = 1.6; x.strokeStyle = '#3d2712'; disc(x, a, b, rr + 6, start ? '#c8402f' : '#8d5b2c'); }
      x.save(); x.beginPath(); x.arc(a, b, rr, 0, 7); x.clip(); x.fillStyle = C.a; x.fillRect(a - rr, b - rr, rr * 2, rr * 2);
      if (pic) { const w = rr * 3.1, h = rr * 2, t = sheet(w * k, h * k); pic(t, key); x.drawImage(t, a - w / 2, b - rr, w, h); } x.restore();
      x.strokeStyle = '#fff6da'; x.lineWidth = 2.4; disc(x, a, b, rr, null);
      if (start) { x.lineWidth = 3; x.strokeStyle = '#4a2f14'; lineTo(x, [a + 26, b - 34], [a + 26, b - 80]); x.lineWidth = 1.6; poly(x, [[a + 27, b - 80], [a + 60, b - 70], [a + 27, b - 59]], '#d63b2b'); }
      if (n.end) {
        x.lineWidth = 2; x.strokeStyle = '#7a4c10'; disc(x, a + 32, b - 30, 17, '#fffaf0'); x.font = '20px "Segoe UI Emoji", "Noto Color Emoji", "Apple Color Emoji", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#222'; x.fillText(n.end.icon, a + 32, b - 28);
        // Name wie auf einer Landkarte, höchstens zwei Zeilen
        x.font = 'italic bold 15.5px Georgia, "Times New Roman", serif'; const ws = n.end.name.split(' '), ls = ['']; ws.forEach(w => { const l = ls[ls.length - 1]; if (l && x.measureText(l + ' ' + w).width > 128 && ls.length < 2) ls.push(w); else ls[ls.length - 1] = l ? l + ' ' + w : w; });
names.push({ ls, a, b: b + rr + 20 });
      }
    }
    x.font = 'italic bold 15.5px Georgia, "Times New Roman", serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    names.forEach(n => n.ls.forEach((l, i) => { const y = n.b + i * 16, half = x.measureText(l).width / 2, tx = Math.max(F + 6 + half, Math.min(W - F - 6 - half, n.a)); x.lineWidth = 5; x.strokeStyle = '#fff8e2'; x.strokeText(l, tx, y); x.fillStyle = '#3a2412'; x.fillText(l, tx, y); }));
    if (here && P[here] && here !== st.start) { const [a, b] = P[here]; x.save(); x.translate(a, b - 22); x.scale(0.8, 0.8); x.strokeStyle = '#5c0f0a'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-6, -18, -19, -26, -19, -41); x.arc(0, -41, 19, Math.PI, 0); x.bezierCurveTo(19, -26, 6, -18, 0, 0); x.fillStyle = '#e23b2e'; x.fill(); x.stroke(); disc(x, 0, -41, 7, '#fff'); x.restore(); }
    // Rahmen mit Gradleiste
    x.save(); x.lineWidth = 1.5; x.strokeStyle = '#3d2712'; x.strokeRect(F, F, W - 2 * F, H - 2 * F); x.strokeRect(F - 10, F - 10, W - 2 * F + 20, H - 2 * F + 20); x.fillStyle = '#3d2712'; for (let i = 0; i < 28; i += 2) { const w = (W - 2 * F) / 28; x.fillRect(F + i * w, F - 10, w, 10); x.fillRect(F + (i + 1) * w, H - F, w, 10); } for (let i = 0; i < 18; i += 2) { const h = (H - 2 * F) / 18; x.fillRect(F - 10, F + i * h, 10, h); x.fillRect(W - F, F + (i + 1) * h, 10, h); } x.restore();
    // Kompassrose
    x.save(); x.translate(W - 118, H - 118); x.lineWidth = 1.5; x.strokeStyle = '#3d2712'; disc(x, 0, 0, 44, 'rgba(255, 246, 218, .88)'); disc(x, 0, 0, 34, null); for (const [q, s] of [[Math.PI / 4, 27], [0, 48]]) for (let i = 0; i < 4; i++) { x.save(); x.rotate(q + i * Math.PI / 2); poly(x, [[0, -s], [8, -8], [0, 0]], i || q ? '#8d5b2c' : '#c8402f'); poly(x, [[0, -s], [-8, -8], [0, 0]], '#fff6da'); x.restore(); } x.fillStyle = '#3d2712'; x.font = 'bold 19px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineWidth = 5; x.strokeStyle = '#fff6da'; x.strokeText('N', 0, -51); x.fillText('N', 0, -51); x.restore();
    // Schriftrolle mit dem Titel
    x.save(); x.font = 'bold 27px Georgia, "Times New Roman", serif'; const tw = Math.min(330, x.measureText(st.title).width), L = 62, y = 60, w = tw + 74; x.lineWidth = 2; x.strokeStyle = '#4a2f14'; poly(x, [[L - 12, y + 12], [L + 20, y + 12], [L + 20, y + 62], [L - 12, y + 62], [L - 2, y + 37]], '#cda56a'); poly(x, [[L + w + 12, y + 12], [L + w - 20, y + 12], [L + w - 20, y + 62], [L + w + 12, y + 62], [L + w + 2, y + 37]], '#cda56a'); x.shadowColor = 'rgba(0, 0, 0, .35)'; x.shadowBlur = 8 * k; x.shadowOffsetY = 3 * k; x.fillStyle = '#fbf0d0'; x.fillRect(L, y, w, 54); x.shadowColor = 'transparent'; x.strokeRect(L, y, w, 54); x.fillStyle = '#3a2412'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(st.title, L + w / 2, y + 28, tw); x.restore();
    // Papier: Knickfalten, dunkler Rand
    x.save(); x.clip(rag); for (const q of [1 / 3, 2 / 3]) { const g = x.createLinearGradient(W * q - 9, 0, W * q + 9, 0); g.addColorStop(0, 'rgba(60,35,10,0)'); g.addColorStop(0.48, 'rgba(60,35,10,.16)'); g.addColorStop(0.52, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(W * q - 9, 0, 18, H); } { const g = x.createLinearGradient(0, H / 2 - 9, 0, H / 2 + 9); g.addColorStop(0, 'rgba(60,35,10,0)'); g.addColorStop(0.48, 'rgba(60,35,10,.14)'); g.addColorStop(0.52, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, H / 2 - 9, W, 18); }
    const v = x.createRadialGradient(W / 2, H / 2, H * 0.52, W / 2, H / 2, W * 0.62); v.addColorStop(0, 'rgba(70,38,8,0)'); v.addColorStop(1, 'rgba(70,38,8,.34)'); x.fillStyle = v; x.fillRect(0, 0, W, H); x.restore();
  }

  // Dieselbe Auskunft als Text für Vorleseprogramme
  function describe(st, p) {
    const esc = escapeHTML, out = [`<p>Farbig ist, was du schon erkundet hast. Der Rest ist grau.</p>`];
    const ks = Object.keys(st.nodes).filter(k => !st.nodes[k].end && (k === st.start || p.seen.includes(k)));
    out.push('<ol>' + ks.map((k, i) => { const on = [], neu = []; st.nodes[k].c.forEach((c, j) => (taken(st, p, k, j) ? on : neu).push(esc(c.w))); return `<li>${i ? 'Kreuzung' : 'Anfang'}. ${on.length ? 'Gegangen: ' + on.join(', ') + '. ' : ''}${neu.length ? 'Neuer Weg: ' + neu.join(', ') + '.' : ''}</li>`; }).join('') + '</ol>');
    const ends = st.ends.filter(k => p.ends[k]).map(k => esc(st.nodes[k].end.name)); out.push(`<p>${ends.length ? 'Gefundene Enden: ' + ends.join(', ') : 'Noch kein Ende gefunden'}.</p>`);
    return out.join('');
  }

  function show(st, p, { paint, here }) {
    if (here && !p.seen.includes(here)) p = Object.assign({}, p, { seen: p.seen.concat(here) });   // dort liegt das Lesezeichen, also war man da
    App.modal(`<h2 class="sr-only">Karte: ${escapeHTML(st.title)}</h2><div class="sm-map" tabindex="0" role="group" aria-label="Karte, mit den Pfeiltasten verschiebbar"><canvas aria-hidden="true"></canvas></div><div class="sr-only">${describe(st, p)}</div>`, [{ label: 'Schließen', cls: 'primary', esc: true }], box => {
      box.classList.add('modal-wide', 'sm-box'); const cv = box.querySelector('canvas'), w = cv.clientWidth || 1100, q = Math.min(2, Math.max(0.8, w * Math.min(2, window.devicePixelRatio || 1) / W)); cv.width = Math.round(W * q); cv.height = Math.round(H * q);
      draw(cv, st, p, { pic: paint, here });
      const o = box.querySelector('.sm-map'), a = spots(st.id)[here || st.start]; o.scrollLeft = a[0] / W * cv.clientWidth - o.clientWidth / 2;   // auf kleinen Bildschirmen: dort anfangen, wo man steht
    });
  }
  return { taken, oldWays, roads, spots, draw, describe, show, DRAW, LOOK, T };
})();
