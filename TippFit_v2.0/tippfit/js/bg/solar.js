'use strict';
// =====================================================================
// v2.0: Design „Sonnensystem“ – frei drehbares 3D-Modell
//  • echte Bahndaten (J2000-Bahnelemente) → Planeten stehen am heutigen Datum richtig
//  • alle Planeten mit eigener, gemalter Oberfläche, Achsneigung, Drehung und Monden
//  • Asteroidengürtel und Kuipergürtel (anklickbar), Pluto hervorgehoben
//  • Tempo-Regler, helio-/geozentrische Sicht mit farbigen Bahnspuren (Planetenschleifen)
//  • „schöne“ Ansicht oder echter Maßstab, Zoomen, Drehen, Verschieben
//  • SolarArt: die Planetenbilder nutzt auch das Spiel „Planeten-Tanz“
// =====================================================================
(function () {
  const { TAU, rnd, lerp, clamp, glow } = BG.U;
  const AU_KM = 149.6e6, R_EARTH = 6371;

  // ---------- Daten ----------
  // a [AE], e, I [°], L [°], ϖ [°], Ω [°], L-Rate [°/Jahrhundert]
  const BODIES = [
    { id: 'mercury', n: 'Merkur', col: '#b9b3a8', orb: '#c8c0b0', el: [0.38710, 0.20563, 7.005, 252.2503, 77.4578, 48.3308, 149472.6741], r: 2440, day: 1407.6, tilt: 0.03, temp: '−173 bis 427 °C', moonsN: 0, fact: 'Der schnellste Planet: ein Jahr dauert nur 88 Tage.' },
    { id: 'venus', n: 'Venus', col: '#e8cf98', orb: '#f0d080', el: [0.72333, 0.00677, 3.3947, 181.9791, 131.6025, 76.6799, 58517.8154], r: 6052, day: -5832.5, tilt: 177.4, temp: '≈ 465 °C', moonsN: 0, fact: 'Dreht sich rückwärts – und ein Tag ist länger als ihr Jahr.' },
    { id: 'earth', n: 'Erde', col: '#4a90e0', orb: '#5aa8ff', el: [1.00000, 0.01671, 0.0, 100.4645, 102.9377, 0, 35999.3724], r: 6371, day: 23.93, tilt: 23.44, temp: '≈ 15 °C', moonsN: 1, fact: 'Der einzige bekannte Ort mit Leben – und mit Leuten, die 10-Finger-Schreiben üben.' },
    { id: 'mars', n: 'Mars', col: '#d0603a', orb: '#ff7a4a', el: [1.52371, 0.09339, 1.8497, -4.5534, -23.9436, 49.5596, 19140.3027], r: 3390, day: 24.62, tilt: 25.19, temp: '≈ −63 °C', moonsN: 2, fact: 'Hier steht der Olympus Mons, der höchste Vulkan im Sonnensystem.' },
    { id: 'jupiter', n: 'Jupiter', col: '#d8b48a', orb: '#e8b070', el: [5.20289, 0.04839, 1.3044, 34.3964, 14.7285, 100.4739, 3034.7461], r: 69911, day: 9.93, tilt: 3.13, temp: '≈ −110 °C (Wolken)', moonsN: 'über 90', fact: 'Der Große Rote Fleck ist ein Sturm, größer als die Erde.' },
    { id: 'saturn', n: 'Saturn', col: '#e6d29a', orb: '#ffe08a', el: [9.53668, 0.05386, 2.4859, 49.9548, 92.5988, 113.6624, 1222.4937], r: 58232, day: 10.66, tilt: 26.73, temp: '≈ −140 °C (Wolken)', moonsN: 'über 270', fact: 'Saturn hat eine so geringe Dichte, dass er in einer riesigen Badewanne schwimmen würde.', ring: [1.28, 2.35] },
    { id: 'uranus', n: 'Uranus', col: '#9adbe0', orb: '#8af0f0', el: [19.18916, 0.04726, 0.7726, 313.2381, 170.9543, 74.0170, 428.4820], r: 25362, day: -17.24, tilt: 97.77, temp: '≈ −195 °C', moonsN: 29, fact: 'Rollt auf seiner Bahn – seine Achse liegt fast flach.', ring: [1.6, 2.0], faint: true },
    { id: 'neptune', n: 'Neptun', col: '#3a66d8', orb: '#5a80ff', el: [30.06992, 0.00859, 1.7700, -55.1203, 44.9640, 131.7841, 218.4594], r: 24622, day: 16.11, tilt: 28.32, temp: '≈ −200 °C', moonsN: 16, fact: 'Hier wehen die schnellsten Winde: über 2000 km/h.' },
    { id: 'pluto', n: 'Pluto', col: '#d8c0a0', orb: '#ff9ad0', el: [39.48212, 0.24882, 17.1404, 238.9290, 224.0689, 110.3039, 145.2078], r: 1188, day: -153.3, tilt: 122.5, temp: '≈ −230 °C', moonsN: 5, fact: 'Seit 2006 ein Zwergplanet – mit einem riesigen Herz aus Stickstoffeis.', dwarf: true }
  ];
  // Monde: Name, Radius [km], Abstand [mittlere Planetenradien], Umlauf [Tage], Farbe, Bild
  const MOONS = {
    earth: [['Mond', 1737, 60.3, 27.32, '#c8c8c8', 'moon', 'Immer dieselbe Seite zeigt zur Erde.']],
    mars: [['Phobos', 11, 2.76, 0.319, '#9a8a7a', 'rock', 'Kreist schneller, als sich Mars dreht.'], ['Deimos', 6, 6.9, 1.263, '#a89a88', 'rock', 'Winzig: nur etwa 12 km groß.']],
    jupiter: [['Io', 1822, 6.03, 1.769, '#e8d060', 'io', 'Der Mond mit den meisten aktiven Vulkanen.'], ['Europa', 1561, 9.6, 3.551, '#e8e0d0', 'europa', 'Unter dem Eis liegt vermutlich ein Ozean.'], ['Ganymed', 2634, 15.31, 7.155, '#a89a8a', 'moon', 'Der größte Mond im Sonnensystem – größer als Merkur.'], ['Kallisto', 2410, 26.93, 16.69, '#7a6a5a', 'moon', 'Übersät mit Kratern.']],
    saturn: [['Mimas', 198, 3.19, 0.942, '#cfcfcf', 'moon', 'Hat einen riesigen Krater.'], ['Enceladus', 252, 4.09, 1.370, '#f4f8ff', 'europa', 'Spritzt Wasserfontänen ins All.'], ['Rhea', 764, 9.05, 4.518, '#c8c4bc', 'moon', 'Zweitgrößter Saturnmond.'], ['Titan', 2575, 20.98, 15.95, '#e0a850', 'titan', 'Hat eine dichte Atmosphäre und Methan-Seen.'], ['Iapetus', 735, 61.15, 79.3, '#8a7a6a', 'moon', 'Eine Seite hell, eine Seite dunkel.']],
    uranus: [['Miranda', 236, 5.1, 1.413, '#b8b8b8', 'moon', 'Hat 20 km hohe Klippen.'], ['Ariel', 579, 7.5, 2.520, '#c8c8c8', 'moon', 'Der hellste Uranusmond.'], ['Titania', 789, 17.19, 8.706, '#b8aca0', 'moon', 'Der größte Uranusmond.'], ['Oberon', 761, 23.01, 13.46, '#a89c90', 'moon', 'Der äußerste große Uranusmond.']],
    neptune: [['Triton', 1353, 14.41, -5.877, '#d8c8c0', 'europa', 'Kreist rückwärts – vermutlich ein eingefangenes Objekt.'], ['Proteus', 210, 4.75, 1.122, '#8a8a8a', 'rock', 'Hat eine eckige Form.']],
    pluto: [['Charon', 606, 16.5, 6.387, '#a8a0a0', 'moon', 'Halb so groß wie Pluto – die beiden umkreisen sich gegenseitig.'], ['Nix', 25, 41, 24.9, '#c8c8c8', 'rock', 'Ein kleiner, länglicher Mond.'], ['Hydra', 25, 54, 38.2, '#c8c8c8', 'rock', 'Der äußerste Plutomond.']]
  };
  const BELTS = {
    asteroid: { n: 'Asteroidengürtel', a0: 2.1, a1: 3.3, col: [200, 180, 150], cnt: 900, info: 'Zwischen Mars und Jupiter kreisen Millionen Gesteinsbrocken. Der größte ist der Zwergplanet Ceres (940 km).', rows: [['Lage', '2,1 – 3,3 AE'], ['Bekannte Objekte', 'über 1 Million'], ['Größtes Objekt', 'Ceres (Zwergplanet)'], ['Gesamtmasse', 'nur ca. 3 % des Mondes']] },
    kuiper: { n: 'Kuipergürtel', a0: 30, a1: 50, col: [170, 190, 230], cnt: 1100, info: 'Ein riesiger Ring aus Eisbrocken hinter Neptun. Pluto ist sein bekanntester Bewohner.', rows: [['Lage', '30 – 50 AE'], ['Objekte > 100 km', 'über 100 000 (geschätzt)'], ['Bekannte Zwergplaneten', 'Pluto, Haumea, Makemake'], ['Temperatur', 'unter −220 °C']] }
  };

  // ---------- Bahnrechnung ----------
  const RAD = Math.PI / 180;
  function kepler(el, d) {
    const [a, e, I, L0, wb, Om, Lr] = el, T = d / 36525;
    const L = (L0 + Lr * T) * RAD, w = (wb - Om) * RAD, M = L - wb * RAD, i = I * RAD, O = Om * RAD;
    let E = M; for (let k = 0; k < 6; k++) E = E - (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    const x1 = a * (Math.cos(E) - e), y1 = a * Math.sqrt(1 - e * e) * Math.sin(E);
    const cO = Math.cos(O), sO = Math.sin(O), cw = Math.cos(w), sw = Math.sin(w), ci = Math.cos(i), si = Math.sin(i);
    return [(cO * cw - sO * sw * ci) * x1 + (-cO * sw - sO * cw * ci) * y1, (sO * cw + cO * sw * ci) * x1 + (-sO * sw + cO * cw * ci) * y1, sw * si * x1 + cw * si * y1];
  }
  const periodY = el => Math.pow(el[0], 1.5);
  const today = () => (Date.now() - Date.UTC(2000, 0, 1, 12)) / 864e5;

  // ---------- Oberflächen (equirektangulär gemalt, einmal pro Planet) ----------
  function vnoise(seed) {
    const h = (x, y, z) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed * 19.19) * 43758.5453; return v - Math.floor(v); };
    const n3 = (x, y, z) => {
      const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
      const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
      const a = lerp(lerp(h(xi, yi, zi), h(xi + 1, yi, zi), u), lerp(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), u), v);
      const b = lerp(lerp(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), u), lerp(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), u), v);
      return lerp(a, b, w);
    };
    return (x, y, z, oct = 4) => { let s = 0, a = 0.5, f = 1, t = 0; for (let k = 0; k < oct; k++) { s += n3(x * f + 11, y * f + 7, z * f + 3) * a; t += a; a *= 0.5; f *= 2.03; } return s / t; };
  }
  const TEX = {}, TW = 256, TH = 128;
  function tex(kind) {
    if (TEX[kind]) return TEX[kind];
    const c = document.createElement('canvas'); c.width = TW; c.height = TH;
    const g = c.getContext('2d'), img = g.createImageData(TW, TH), D = img.data;
    const N = vnoise(kind.length * 31 + kind.charCodeAt(0));
    // Rauschen direkt auf der Kugeloberfläche → keine Naht, keine Streifen, keine Pole-Zipfel
    const nz = (u, v, sc, oct) => { const lo = u * TAU, la = (0.5 - v) * Math.PI, r = sc * 0.5, cl = Math.cos(la); return N(cl * Math.cos(lo) * r, cl * Math.sin(lo) * r, Math.sin(la) * r, oct); };
    const put = (i, r, gg, b) => { D[i] = clamp(r, 0, 255); D[i + 1] = clamp(gg, 0, 255); D[i + 2] = clamp(b, 0, 255); D[i + 3] = 255; };
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
      const u = x / TW, v = y / TH, i = (y * TW + x) * 4, lat = Math.abs(v - 0.5) * 2;
      let n = nz(u, v, 8, 5), m;
      switch (kind) {
        case 'mercury': case 'moon': case 'rock': {
          const base = kind === 'mercury' ? [150, 142, 130] : kind === 'rock' ? [140, 124, 106] : [165, 165, 162];
          m = 0.65 + n * 0.6 + (nz(u, v, 30, 3) - 0.5) * 0.3; if (kind === 'moon' && nz(u, v, 4, 3) > 0.58) m *= 0.68;
          put(i, base[0] * m, base[1] * m, base[2] * m); break;
        }
        case 'venus': { const s = nz(u + Math.sin(v * 9) * 0.04, v, 5, 5); m = 0.8 + s * 0.4; put(i, 232 * m, 200 * m, 140 * m); break; }
        case 'earth': {
          const land = nz(u, v, 6, 6) > 0.53 && lat < 0.86, ice = lat > 0.84 + n * 0.08;
          if (ice) put(i, 240, 246, 252);
          else if (land) { const d = nz(u, v, 18, 3), dry = lat < 0.35 && d > 0.5; put(i, dry ? 190 : 70 + d * 60, dry ? 160 : 130 + d * 40, dry ? 100 : 60); }
          else { const dp = 0.75 + n * 0.3; put(i, 20 * dp, 80 * dp, 170 * dp); }
          const cl = nz(u * 1.3 + 0.3, v, 9, 5); if (cl > 0.56) { const k = Math.min(1, (cl - 0.56) * 4); D[i] = lerp(D[i], 255, k); D[i + 1] = lerp(D[i + 1], 255, k); D[i + 2] = lerp(D[i + 2], 255, k); }
          break;
        }
        case 'mars': {
          m = 0.7 + n * 0.5; const dark = nz(u, v, 5, 4) > 0.6 ? 0.7 : 1;
          if (lat > 0.88 - n * 0.05) put(i, 245, 240, 235); else put(i, 205 * m * dark, 95 * m * dark, 55 * m * dark); break;
        }
        case 'jupiter': case 'saturn': {
          const tw = nz(u, v, 12, 4) - 0.5, band = Math.sin((v + tw * 0.03) * (kind === 'jupiter' ? 34 : 26)) * 0.5 + 0.5;
          const A = kind === 'jupiter' ? [235, 215, 185] : [238, 222, 170], B = kind === 'jupiter' ? [175, 120, 80] : [200, 170, 110];
          m = band * 0.85 + n * 0.3;
          put(i, lerp(B[0], A[0], m), lerp(B[1], A[1], m), lerp(B[2], A[2], m));
          if (kind === 'jupiter') { const dx = Math.min(Math.abs(u - 0.3), 1 - Math.abs(u - 0.3)) * 2 * 2.2, dy = (v - 0.64) * 6.5, rr = dx * dx + dy * dy; if (rr < 1) { const k = 1 - rr; D[i] = lerp(D[i], 200, k); D[i + 1] = lerp(D[i + 1], 90, k); D[i + 2] = lerp(D[i + 2], 60, k); } }
          break;
        }
        case 'uranus': { m = 0.92 + Math.sin(v * 16) * 0.03 + n * 0.08; put(i, 150 * m, 222 * m, 228 * m); break; }
        case 'neptune': {
          m = 0.8 + Math.sin((v + (n - 0.5) * 0.05) * 22) * 0.08 + n * 0.25; put(i, 60 * m, 105 * m, 225 * m);
          const dx = Math.min(Math.abs(u - 0.6), 1 - Math.abs(u - 0.6)) * 2 * 3, dy = (v - 0.62) * 9; if (dx * dx + dy * dy < 1) { D[i] *= 0.55; D[i + 1] *= 0.55; D[i + 2] *= 0.65; }
          break;
        }
        case 'pluto': {
          m = 0.6 + n * 0.5; put(i, 175 * m, 128 * m, 92 * m);
          // Herz (Tombaugh Regio)
          const hx = (Math.min(Math.abs(u - 0.5), 1 - Math.abs(u - 0.5))) * 2 * 4.5, hy = (v - 0.55) * 4.5, hu = Math.abs(hx), H = Math.pow(hx * hx + hy * hy - 1, 3) - hx * hx * Math.pow(-hy, 3);
          if (H < 0) { const e = 0.92 + n * 0.12; D[i] = 250 * e; D[i + 1] = 240 * e; D[i + 2] = 228 * e; }
          else if (v > 0.6 && Math.abs(u - 0.25) < 0.12) { D[i] *= 0.55; D[i + 1] *= 0.45; D[i + 2] *= 0.4; }
          break;
        }
        case 'io': { m = 0.75 + n * 0.4; const sp = nz(u, v, 20, 2) > 0.62; put(i, sp ? 160 : 232 * m, sp ? 80 : 210 * m, sp ? 40 : 90 * m); break; }
        case 'europa': { m = 0.9 + n * 0.12; const cr = Math.abs(nz(u, v, 7, 3) - 0.5) < 0.012; put(i, cr ? 160 : 236 * m, cr ? 110 : 226 * m, cr ? 80 : 214 * m); break; }
        case 'titan': { m = 0.85 + n * 0.2; put(i, 224 * m, 168 * m, 80 * m); break; }
        case 'sun': { m = 0.75 + nz(u, v, 30, 3) * 0.35; put(i, 255, 200 * m + 40, 90 * m); break; }
        default: put(i, 180, 180, 180);
      }
    }
    g.putImageData(img, 0, 0);
    return (TEX[kind] = c);
  }

  // Kugel zeichnen: Spalten der Karte werden auf eine Kugel gelegt (dreht sich mit rot),
  // ang = Neigung der Drehachse auf dem Bildschirm, L = Lichtrichtung in Bildschirmkoordinaten (x, y, z zum Betrachter)
  const SPR = {};
  function sphere(ctx, kind, x, y, r, rot, ang, L, opt = {}) {
    if (r < 0.6) return;
    if (r < 3.5 && !opt.full) {
      ctx.fillStyle = opt.col || '#aaa'; ctx.beginPath(); ctx.arc(x, y, Math.max(0.8, r), 0, TAU); ctx.fill(); return;
    }
    const T = tex(kind), q = opt.q || 1;
    const Dm = Math.min(Math.ceil(r * 2), q < 0.6 ? 96 : 220), key = kind + (opt.slot || '');
    let c = SPR[key]; if (!c || c.width < Dm) { c = SPR[key] = document.createElement('canvas'); c.width = c.height = Math.max(Dm, 32); }
    const g = c.getContext('2d'); g.clearRect(0, 0, Dm + 1, Dm + 1);
    const cols = Math.min(Dm, q < 0.6 ? 48 : 110), cw = Dm / cols;
    for (let i = 0; i < cols; i++) {
      const xn = (i + 0.5) / cols * 2 - 1, hh = Math.sqrt(1 - xn * xn) * Dm;
      let u = ((Math.asin(xn) + rot) / TAU) % 1; if (u < 0) u += 1;
      g.drawImage(T, Math.floor(u * TW), 0, 1, TH, i * cw, Dm / 2 - hh / 2, cw + 0.6, hh);
    }
    // Licht: Nachtseite = Bereich hinter der Tag-Nacht-Grenze (eine Halbellipse), weich abgestuft
    if (L && !opt.sun) {
      const ca = Math.cos(-ang), sa = Math.sin(-ang), lx = L[0] * ca - L[1] * sa, ly = L[0] * sa + L[1] * ca, ll = Math.hypot(lx, ly, L[2]) || 1, lz = L[2] / ll;
      const R = Dm / 2, phi = Math.atan2(ly, lx);
      g.save(); g.globalCompositeOperation = 'source-atop'; g.translate(R, R); g.rotate(phi);
      for (const [off, al] of [[-0.16, 0.3], [0, 0.4], [0.16, 0.55]]) {
        const k = clamp(lz + off, -1, 1); g.beginPath();
        for (let i = 0; i <= 24; i++) { const yy = -1 + i / 12, c = Math.sqrt(Math.max(0, 1 - yy * yy)); g.lineTo(-c * R, yy * R); }
        for (let i = 24; i >= 0; i--) { const yy = -1 + i / 12, c = Math.sqrt(Math.max(0, 1 - yy * yy)); g.lineTo(-k * c * R, yy * R); }
        g.closePath(); g.fillStyle = `rgba(2,3,12,${al})`; g.fill();
      }
      g.restore();
      g.globalCompositeOperation = 'source-atop';
      const rim = g.createRadialGradient(R, R, R * 0.55, R, R, R); rim.addColorStop(0, 'rgba(0,0,0,0)'); rim.addColorStop(1, 'rgba(0,0,0,0.32)');
      g.fillStyle = rim; g.fillRect(0, 0, Dm, Dm);
      const hl = g.createRadialGradient(R + Math.cos(phi) * R * 0.45, R + Math.sin(phi) * R * 0.45, 0, R, R, R); hl.addColorStop(0, `rgba(255,250,235,${0.12 * Math.max(0, lz + 0.5)})`); hl.addColorStop(1, 'rgba(255,250,235,0)');
      g.fillStyle = hl; g.fillRect(0, 0, Dm, Dm); g.globalCompositeOperation = 'source-over';
    }
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.drawImage(c, 0, 0, Dm, Dm, -r, -r, r * 2, r * 2);
    if (opt.atmo) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5; ctx.strokeStyle = opt.atmo; ctx.lineWidth = Math.max(1, r * 0.06); ctx.beginPath(); ctx.arc(0, 0, r * 1.01, 0, TAU); ctx.stroke(); }
    ctx.restore();
  }
  // für andere Teile der App (Planeten-Tanz)
  window.SolarArt = {
    kinds: ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'moon', 'io', 'europa', 'titan', 'sun'],
    tex, sphere,
    draw(ctx, kind, x, y, r, t, lightAng = -0.6) {
      const L = [Math.cos(lightAng) * 0.55, Math.sin(lightAng) * 0.55, 0.85];
      if (kind === 'saturn') ring(ctx, x, y, r, -0.35, 0.32, false, true);
      if (kind === 'sun') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.7; ctx.drawImage(glow('rgba(255,190,80,.9)', 128), x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4); ctx.restore(); }
      sphere(ctx, kind, x, y, r, t * (kind === 'jupiter' || kind === 'saturn' ? 0.5 : 0.25), kind === 'uranus' ? 1.5 : 0.25, kind === 'sun' ? null : L, { full: true, slot: 'art', sun: kind === 'sun', atmo: kind === 'earth' ? '#8ac8ff' : kind === 'neptune' ? '#6a9aff' : null });
      if (kind === 'saturn') ring(ctx, x, y, r, -0.35, 0.32, true, true);
    }
  };
  // einfacher 2D-Ring (für die Kärtchen im Spiel)
  function ring(ctx, x, y, r, ang, flat, front, simple) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(1, flat);
    const bands = [[1.25, 1.5, 'rgba(210,190,140,.55)'], [1.52, 1.92, 'rgba(235,215,165,.85)'], [1.96, 2.2, 'rgba(200,180,135,.6)']];
    for (const [a, b, c] of bands) { ctx.strokeStyle = c; ctx.lineWidth = (b - a) * r; ctx.beginPath(); ctx.arc(0, 0, (a + b) / 2 * r, front ? 0 : Math.PI, front ? Math.PI : TAU); ctx.stroke(); }
    ctx.restore();
  }

  // ---------- Vektor-Helfer ----------
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

  // „schöne“ Ansicht: Abstände gestaucht (Wurzel), Größen übertrieben
  const NICE = { dist: a => 0.7 + 1.6 * Math.sqrt(a), size: km => 0.04 + 0.05 * Math.pow(km / R_EARTH, 0.45), sun: 0.5 };
  function toView(D, v) {
    if (D.real) return v;
    const r = Math.hypot(v[0], v[1], v[2]); if (r < 1e-9) return [0, 0, 0];
    return mul(v, NICE.dist(r) / r);
  }
  const bodyR = (D, km) => D.real ? km / AU_KM : NICE.size(km);
  function moonDist(D, b, m) {
    const R = bodyR(D, b.r);
    if (D.real) return R * m[2];
    const d = R * (1.7 + 0.6 * Math.log(m[2] + 1));
    return Math.min(d, b.el[0] < 2 ? 0.2 : b.id === 'pluto' ? 0.3 : 0.75);
  }

  function fmtNum(v, dg = 0) { return v.toLocaleString('de-DE', { maximumFractionDigits: dg, minimumFractionDigits: dg }); }
  function fmtDays(d) { const a = Math.abs(d); return a >= 700 ? fmtNum(a / 365.25, 1) + ' Jahre' : a >= 2 ? fmtNum(a, a < 20 ? 1 : 0) + ' Tage' : fmtNum(a * 24, 1) + ' Stunden'; }
  // Tempo-Regler 0 … 100 → Tage pro Sekunde (0 = Pause)
  const speedOf = v => v <= 0 ? 0 : 0.02 * Math.pow(10, Math.min(v, 100) / 100 * 4.56);
  function speedLabel(v) { const s = speedOf(v); if (!s) return 'Pause'; if (s < 1 / 24 * 1.5) return fmtNum(s * 24 * 60, 0) + ' Min./s'; if (s < 1.5) return fmtNum(s * 24, 1) + ' Std./s'; if (s < 200) return fmtNum(s, s < 10 ? 1 : 0) + ' Tage/s'; return fmtNum(s / 365.25, 1) + ' Jahre/s'; }

  const TRAIL_W = { sun: 365, mercury: 365, venus: 2920, mars: 1560, jupiter: 2400, saturn: 3000, uranus: 3000, neptune: 3000, pluto: 3000, moon: 30 };

  BG.register('solar', {
    replace: true, noFX: true, fps: 30, stage: '🪐 Sonnensystem erkunden',
    init(S) {
      const D = S.data, w = S.w, h = S.h;
      const st = S.load('solar2', {}) || {};
      D.day = D.day ?? today(); D.spd = st.spd ?? 42; D.geo = !!st.geo; D.real = !!st.real; D.orbits = st.orbits ?? true; D.labels = st.labels ?? true; D.spin = !!st.spin;
      D.cam = D.cam || { yaw: -0.9, pitch: 0.55, dist: 15, T: [0, 0, 0], tYaw: null };
      D.focus = D.focus || null; D.rot = D.rot || {}; D.mang = D.mang || {};
      const qq = clamp(S.q, 0.15, 1);
      if (!D.belt || D.beltQ !== qq) {
        D.beltQ = qq; D.belt = [];
        for (const k in BELTS) {
          const B = BELTS[k], n = Math.round(B.cnt * (0.35 + 0.65 * qq));
          for (let i = 0; i < n; i++) { const a = rnd(B.a0, B.a1), inc = rnd(-1, 1) * (k === 'kuiper' ? 0.12 : 0.05); D.belt.push({ k, a, ph: rnd(0, TAU), inc, node: rnd(0, TAU), n: TAU / (365.25 * Math.pow(a, 1.5)), s: rnd(0.6, k === 'kuiper' ? 1.6 : 1.4), b: rnd(0.4, 1) }); }
        }
      }
      D.trail = null; D.proj = [];
      if (!D.kh) {
        D.kh = e => {
          const S2 = BG.current(); if (!S2 || S2.id !== 'solar' || !S2.stage) return;
          if (e.target && e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
          const C = S2.data.cam; let used = true;
          if (e.key === 'ArrowLeft') C.yaw -= 0.08; else if (e.key === 'ArrowRight') C.yaw += 0.08;
          else if (e.key === 'ArrowUp') C.pitch = clamp(C.pitch + 0.06, -1.45, 1.45); else if (e.key === 'ArrowDown') C.pitch = clamp(C.pitch - 0.06, -1.45, 1.45);
          else if (e.key === '+' || e.key === '=') C.dist *= 0.88; else if (e.key === '-') C.dist *= 1.14;
          else if (/^[wasd]$/i.test(e.key) && !e.ctrlKey && !e.metaKey) this.pan(S2, e.key.toLowerCase() === 'a' ? -30 : e.key.toLowerCase() === 'd' ? 30 : 0, e.key.toLowerCase() === 'w' ? -30 : e.key.toLowerCase() === 's' ? 30 : 0);
          else used = false;
          if (used) { e.preventDefault(); S2.data.autoT = 0; }
        };
        addEventListener('keydown', D.kh);
      }
      if (S.stage) this.tools(S);
    },
    destroy(S) {
      const D = S.data; if (D.kh) { removeEventListener('keydown', D.kh); D.kh = null; }
      ['bg-tools', 'solar-info'].forEach(id => { const b = document.getElementById(id); if (b && (id !== 'bg-tools' || b.classList.contains('solar-tools'))) b.remove(); });
    },
    persist(S) { const D = S.data; S.save('solar2', { spd: D.spd, geo: D.geo, real: D.real, orbits: D.orbits, labels: D.labels, spin: D.spin }); },

    // ---- Positionen ----
    helio(D, b, d) { return kepler(b.el, d); },
    worldPos(S, id, d) {
      const D = S.data; d = d ?? D.day;
      if (id === 'sun') return D.geo ? toView(D, mul(kepler(BODIES[2].el, d), -1)) : [0, 0, 0];
      const b = BODIES.find(x => x.id === id), p = kepler(b.el, d);
      if (!D.geo) return toView(D, p);
      return toView(D, sub(p, kepler(BODIES[2].el, d)));
    },
    moonPos(S, b, m, i) {
      const D = S.data, P = b.pos, ang = (D.mang[b.id + i] || 0) + i * 1.9, rr = moonDist(D, b, m), ax = b.axis;
      const e1 = norm(cross(ax, [0, 0, 1])), e2 = cross(ax, e1);
      return add(P, add(mul(e1, Math.cos(ang) * rr), mul(e2, Math.sin(ang) * rr)));
    },
    axisOf(b) {
      // Achse: um die Neigung von der Bahnnormalen weggekippt (Richtung fest im Raum)
      const t = b.tilt * RAD; return [Math.sin(t) * 0.6, Math.sin(t) * 0.8, Math.cos(t)];
    },

    // ---- Kamera ----
    camBasis(S) {
      const C = S.data.cam, cp = Math.cos(C.pitch);
      const off = [cp * Math.cos(C.yaw) * C.dist, cp * Math.sin(C.yaw) * C.dist, Math.sin(C.pitch) * C.dist];
      const pos = add(C.T, off), f = norm(mul(off, -1)), r = norm(cross(f, [0, 0, 1])), u = cross(r, f);
      return { pos, f, r, u, F: Math.min(S.w, S.h) * 1.05, cx: S.w / 2, cy: S.h / 2 };
    },
    proj(B, P) {
      const v = sub(P, B.pos), z = dot(v, B.f); if (z < 1e-7) return null;
      const k = B.F / z; return { x: B.cx + dot(v, B.r) * k, y: B.cy - dot(v, B.u) * k, z, k };
    },
    pan(S, dx, dy) {
      const D = S.data, B = this.camBasis(S), k = D.cam.dist / B.F;
      D.focus = null; D.cam.T = add(D.cam.T, add(mul(B.r, -dx * k), mul(B.u, dy * k)));
    },
    resetView(S) { const D = S.data; D.focus = null; D.cam.T = [0, 0, 0]; D.cam.yaw = -0.9; D.cam.pitch = 0.55; D.cam.dist = D.real ? 75 : 15; },

    // ---- Spuren für die geozentrische Sicht ----
    fillTrails(S) {
      const D = S.data, n = Math.round(160 + 340 * clamp(S.q, 0.2, 1)); D.trail = {}; D.trailN = n;
      const ids = ['sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
      for (const id of ids) {
        const W = TRAIL_W[id], pts = [];
        for (let i = 0; i <= n; i++) { const d = D.day - W + W * i / n; pts.push({ d, p: this.geoAU(id, d) }); }
        D.trail[id] = pts;
      }
      D.trailDay = D.day;
    },
    geoAU(id, d) { const e = kepler(BODIES[2].el, d); return id === 'sun' ? mul(e, -1) : sub(kepler(BODIES.find(b => b.id === id).el, d), e); },
    stepTrails(S) {
      const D = S.data; if (!D.trail || !isFinite(D.day) || Math.abs(D.day - D.trailDay) > 4000) return this.fillTrails(S);
      for (const id in D.trail) {
        const pts = D.trail[id], W = TRAIL_W[id], stepD = W / D.trailN;
        // zu weit hinterher (sehr schnell / Ruckler) oder rückwärts: neu aufbauen statt abzustürzen
        if (!pts.length || (D.day - pts[pts.length - 1].d) / stepD > 60 || D.day < pts[pts.length - 1].d - stepD) return this.fillTrails(S);
        let last = pts[pts.length - 1].d, guard = 0;
        while (D.day - last >= stepD && guard++ < 60) { last += stepD; pts.push({ d: last, p: this.geoAU(id, last) }); }
        while (pts.length > 2 && pts[0].d < D.day - W) pts.shift();
      }
      D.trailDay = D.day;
    },

    // ---- Zeichnen ----
    draw(S) {
      const ctx = S.ctx, w = S.w, h = S.h, D = S.data, dt = S.dt, t = S.t;
      // Zeit
      const sp = speedOf(D.spd); D.day += sp * dt;
      // ohne Bühne: Kamera dreht sich langsam von selbst
      D.autoT = (D.autoT || 0) + dt;
      if (D.spin && !D.drag && D.cam.tYaw == null) D.cam.yaw += dt * 0.025;   // „Mitdrehen“ (Schalter, Standard aus)
      // Sternhimmel (fest gemalt, bewegt sich leicht mit der Kamera)
      const sky = S.cache('sky', w, h, (g) => {
        g.fillStyle = '#02030a'; g.fillRect(0, 0, w, h);
        const mw = g.createLinearGradient(0, h * 0.2, w, h * 0.8); mw.addColorStop(0, 'rgba(60,50,120,0)'); mw.addColorStop(0.5, 'rgba(90,80,160,.18)'); mw.addColorStop(1, 'rgba(60,50,120,0)');
        g.fillStyle = mw; g.fillRect(0, 0, w, h);
        const r = BG.U.seeded(9);
        for (let i = 0; i < 900; i++) { const x = r() * w, y = r() * h, s = r() < 0.06 ? 1.6 : 0.8, a = 0.25 + r() * 0.7; g.fillStyle = `rgba(${200 + r() * 55},${210 + r() * 45},255,${a})`; g.fillRect(x, y, s, s); }
        for (let i = 0; i < 6; i++) { const x = r() * w, y = r() * h; g.globalAlpha = 0.07; g.drawImage(glow(['rgba(120,80,255,1)', 'rgba(255,80,160,1)', 'rgba(60,180,255,1)'][i % 3], 128), x - 160, y - 100, 320, 200); g.globalAlpha = 1; }
      });
      const ox = ((D.cam.yaw * 120) % w + w) % w, oy = clamp(D.cam.pitch * 40, -40, 40);
      ctx.drawImage(sky, -ox, oy - 40, w, h + 80); ctx.drawImage(sky, w - ox, oy - 40, w, h + 80);

      // Fokus verfolgen
      for (const b of BODIES) { b.pos = this.worldPos(S, b.id); b.axis = this.axisOf(b); }
      const sunPos = this.worldPos(S, 'sun');
      if (D.focus) {
        const f = D.focus, P = f.kind === 'sun' ? sunPos : f.kind === 'planet' ? BODIES.find(b => b.id === f.id).pos : f.kind === 'moon' ? this.moonPos(S, BODIES.find(b => b.id === f.id), MOONS[f.id][f.i], f.i) : null;
        // Anflug weich; danach fest am Ziel (sonst läuft ein schneller Planet im echten Maßstab aus dem Bild)
        if (P) {
          const e = Math.hypot(...sub(P, D.cam.T));
          if (!f.lock && (f.snap || e < D.cam.dist * 0.35 || (f.t = (f.t || 0) + dt) > 2.5)) f.lock = true;
          D.cam.T = f.lock ? P : add(D.cam.T, mul(sub(P, D.cam.T), 1 - Math.pow(0.02, dt)));
        }
        if (f.dist) { D.cam.dist = lerp(D.cam.dist, f.dist, 1 - Math.pow(0.05, dt)); if (Math.abs(D.cam.dist / f.dist - 1) < 0.01) f.dist = null; }
      }
      if (D.cam.tYaw != null) { let d = D.cam.tYaw - D.cam.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); D.cam.yaw += d * (1 - Math.pow(0.04, dt)); if (Math.abs(d) < 0.01 || D.drag) D.cam.tYaw = null; }
      const B = this.camBasis(S);
      const items = [];
      const Lp = (P) => { // Lichtrichtung (zur Sonne) im Bildschirm
        const v = norm(sub(sunPos, P)); return [dot(v, B.r), -dot(v, B.u), -dot(v, B.f)];
      };
      // Bahnen
      if (D.orbits) {
        ctx.lineWidth = 1.2;
        if (!D.geo) {
          for (const b of BODIES) {
            const per = periodY(b.el) * 365.25, N = Math.round(90 + 90 * clamp(S.q, 0.2, 1)); ctx.beginPath(); let pen = false;
            for (let i = 0; i <= N; i++) { const P = toView(D, kepler(b.el, D.day + per * i / N)), p = this.proj(B, P); if (!p) { pen = false; continue; } pen ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); pen = true; }
            ctx.strokeStyle = b.orb; ctx.globalAlpha = b.dwarf ? 0.55 : 0.38; if (b.dwarf) ctx.setLineDash([5, 5]); ctx.stroke(); ctx.setLineDash([]);
          }
          ctx.globalAlpha = 1;
        } else {
          this.stepTrails(S);
          for (const id in D.trail) {
            const pts = D.trail[id], col = id === 'sun' ? '#ffd060' : BODIES.find(b => b.id === id).orb, segs = 8, per = Math.ceil(pts.length / segs);
            ctx.strokeStyle = col;
            for (let s0 = 0; s0 < segs; s0++) {
              ctx.globalAlpha = 0.12 + 0.7 * (s0 + 1) / segs; ctx.beginPath(); let pen = false;
              for (let i = s0 * per; i <= Math.min(pts.length - 1, (s0 + 1) * per); i++) { const p = this.proj(B, toView(D, pts[i].p)); if (!p) { pen = false; continue; } pen ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); pen = true; }
              ctx.stroke();
            }
          }
          ctx.globalAlpha = 1;
        }
      }
      // Gürtel
      const earthAU = D.geo ? kepler(BODIES[2].el, D.day) : null;
      D.proj = [];
      const bp = [];
      for (const a of D.belt) {
        const an = a.ph + a.n * D.day, ca = Math.cos(an), sa = Math.sin(an);
        let v = [a.a * ca, a.a * sa, a.a * Math.sin(an - a.node) * a.inc];
        if (earthAU) v = sub(v, earthAU);
        const p = this.proj(B, toView(D, v)); if (!p || p.x < -5 || p.y < -5 || p.x > w + 5 || p.y > h + 5) continue;
        const c = BELTS[a.k].col, sz = clamp(a.s * Math.sqrt(p.k * (D.real ? 0.02 : 0.08)) * 0.5, 0.6, 2.6);
        ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${a.b * (D.focus && D.focus.kind === 'belt' && D.focus.id === a.k ? 1 : 0.7)})`; ctx.fillRect(p.x, p.y, sz, sz);
        if (bp.length < 400 && Math.random() < 0.5) bp.push({ x: p.x, y: p.y, k: a.k });
      }
      D.beltPts = bp;
      // Sonne
      const ps = this.proj(B, sunPos);
      if (ps) items.push({ z: ps.z, draw: () => {
        const r = bodyR(D, 696340) * ps.k * (D.real ? 1 : NICE.sun / bodyR(D, 696340)), rr = Math.max(r, 3);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const gs = Math.max(rr * 7, 40); ctx.globalAlpha = 0.65; ctx.drawImage(glow('rgba(255,170,60,.9)', 128), ps.x - gs / 2, ps.y - gs / 2, gs, gs);
        ctx.globalAlpha = 0.5; const g2 = Math.max(rr * 3.2, 18); ctx.drawImage(glow('rgba(255,230,160,1)', 128), ps.x - g2 / 2, ps.y - g2 / 2, g2, g2); ctx.restore();
        D.rot.sun = (D.rot.sun || 0) + dt * 0.05;
        sphere(ctx, 'sun', ps.x, ps.y, rr, D.rot.sun, 0, null, { sun: true, q: S.q, col: '#ffd070', slot: 'S' });
        D.proj.push({ kind: 'sun', id: 'sun', x: ps.x, y: ps.y, r: Math.max(rr, 10), z: ps.z });
        this.label(ctx, ps.x, ps.y + rr + 14, 'Sonne', '#ffd070', D);
      } });
      // Planeten + Monde
      for (const b of BODIES) {
        const p = this.proj(B, b.pos); if (!p) continue;
        const R = bodyR(D, b.r), rp = R * p.k;
        // Drehung (sichtbar, aber nie hektisch)
        const real = sp / (b.day / 24) * TAU, vis = Math.sign(b.day) * Math.min(1.4, 0.15 + Math.abs(real));
        D.rot[b.id] = ((D.rot[b.id] || 0) + vis * dt) % TAU;
        // Achse am Bildschirm
        const pa = this.proj(B, add(b.pos, mul(b.axis, R))), ang = pa ? Math.atan2(pa.x - p.x, -(pa.y - p.y)) : 0;
        const L = Lp(b.pos);
        items.push({ z: p.z, draw: () => {
          if (b.ring) this.ring3d(ctx, B, b, R, p, false);
          sphere(ctx, b.id, p.x, p.y, rp, D.rot[b.id], ang, L, { q: S.q, col: b.col, slot: b.id, atmo: b.id === 'earth' ? '#8ac8ff' : b.id === 'venus' ? '#ffe8b0' : b.id === 'neptune' ? '#6a9aff' : b.id === 'uranus' ? '#a8ffff' : null });
          if (b.ring) this.ring3d(ctx, B, b, R, p, true);
          if (rp < 3.5) { ctx.strokeStyle = b.orb; ctx.globalAlpha = 0.6; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
          if (b.dwarf) { // Pluto hervorheben
            const pr = Math.max(rp + 7, 11) + Math.sin(t * 3) * 1.5; ctx.save(); ctx.strokeStyle = '#ff9ad0'; ctx.lineWidth = 1.6; ctx.setLineDash([4, 3]); ctx.lineDashOffset = -t * 10; ctx.beginPath(); ctx.arc(p.x, p.y, pr, 0, TAU); ctx.stroke(); ctx.restore();
            this.label(ctx, p.x, p.y - pr - 8, '💗 Pluto · Zwergplanet', '#ffb8e0', D, true);
          } else this.label(ctx, p.x, p.y + Math.max(rp, 6) + 13, b.n, b.orb, D);
          D.proj.push({ kind: 'planet', id: b.id, x: p.x, y: p.y, r: Math.max(rp, 9), z: p.z });
        } });
        // Monde
        const ms = MOONS[b.id]; if (!ms) continue;
        ms.forEach((m, i) => {
          const rate = TAU / m[3] * sp, visr = Math.sign(m[3]) * Math.min(2.5, 0.1 + Math.abs(rate));
          D.mang[b.id + i] = ((D.mang[b.id + i] || 0) + visr * dt) % TAU;
          const P = this.moonPos(S, b, m, i), q = this.proj(B, P); if (!q) return;
          const mr = bodyR(D, m[1]) * (D.real ? 1 : 0.8) * q.k;
          if (rp < 2.5 && !(D.focus && D.focus.id === b.id)) return;   // weit weg: Monde ausblenden
          items.push({ z: q.z, draw: () => {
            sphere(ctx, m[5], q.x, q.y, Math.max(mr, 1.2), D.mang[b.id + i] * 0.0 + t * 0.05, 0, Lp(P), { q: S.q, col: m[4], slot: 'm' + b.id + i });
            if (D.focus && D.focus.id === b.id && D.labels) this.label(ctx, q.x, q.y + Math.max(mr, 3) + 11, m[0], '#d8d8e8', D, false, 10);
            D.proj.push({ kind: 'moon', id: b.id, i, x: q.x, y: q.y, r: Math.max(mr, 6), z: q.z });
          } });
        });
      }
      items.sort((a, b) => b.z - a.z);
      for (const it of items) it.draw();
      // Hover
      if (S.stage && D.hover) { const H = D.hover; ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(H.x, H.y, H.r + 5, 0, TAU); ctx.stroke(); }
      // Datum (nur in der Werkzeugleiste)
      if (S.stage && S.t - (D.dateT || 0) > 0.5) {
        D.dateT = S.t; const el = document.querySelector('#bg-tools .sol-date');
        const dt0 = new Date(Date.UTC(2000, 0, 1, 12) + D.day * 864e5);
        if (el) el.textContent = '📅 ' + (Math.abs(dt0.getUTCFullYear()) < 10000 ? dt0.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' }) : '') + (D.geo ? ' · geozentrisch' : ' · heliozentrisch') + (D.real ? ' · echter Maßstab' : '');
      }
      if (S.stage && D.hint > 0) { D.hint -= dt; ctx.globalAlpha = clamp(D.hint, 0, 1); ctx.font = '600 15px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#e8f0ff'; ctx.fillText(D.hintTxt, w / 2, 90); ctx.globalAlpha = 1; }
    },
    label(ctx, x, y, txt, col, D, force, size = 12) {
      if (!D.labels && !force) return;
      ctx.font = `600 ${size}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(0,0,10,.55)'; const tw = ctx.measureText(txt).width; BG.U.rr(ctx, x - tw / 2 - 5, y - size / 2 - 3, tw + 10, size + 6, 6); ctx.fill();
      ctx.fillStyle = col; ctx.fillText(txt, x, y);
    },
    // 3D-Ring (Saturn, Uranus): hintere Hälfte vor dem Planeten zeichnen, vordere danach
    ring3d(ctx, B, b, R, p, front) {
      const ax = b.axis, e1 = norm(cross(ax, [0, 0, 1])), e2 = cross(ax, e1), N = 64;
      const bands = b.faint ? [[b.ring[0], b.ring[1], 'rgba(180,230,240,.25)']] : [[1.24, 1.52, 'rgba(190,170,130,.45)'], [1.53, 1.95, 'rgba(232,212,165,.88)'], [1.95, 2.02, 'rgba(0,0,0,0)'], [2.02, 2.27, 'rgba(205,185,140,.65)']];
      for (const [a0, a1, col] of bands) {
        if (col.endsWith(',0)')) continue;
        ctx.fillStyle = col;
        for (let i = 0; i < N; i++) {
          const t0 = i / N * TAU, t1 = (i + 1.05) / N * TAU, tm = (t0 + t1) / 2;
          const mid = add(b.pos, mul(add(mul(e1, Math.cos(tm)), mul(e2, Math.sin(tm))), R * (a0 + a1) / 2));
          const zm = dot(sub(mid, B.pos), B.f); if ((zm < p.z) !== front) continue;
          const P = [[t0, a0], [t1, a0], [t1, a1], [t0, a1]].map(([tt, aa]) => this.proj(B, add(b.pos, mul(add(mul(e1, Math.cos(tt)), mul(e2, Math.sin(tt))), R * aa))));
          if (P.some(q => !q)) continue;
          ctx.beginPath(); ctx.moveTo(P[0].x, P[0].y); for (let k = 1; k < 4; k++) ctx.lineTo(P[k].x, P[k].y); ctx.closePath(); ctx.fill();
        }
      }
    },

    // ---- Auswahl / Info ----
    pick(S, x, y) {
      const D = S.data; let best = null;
      for (const q of D.proj) { const d = Math.hypot(q.x - x, q.y - y); if (d < q.r + 6 && (!best || q.z < best.z)) best = q; }
      if (best) return best;
      for (const q of D.beltPts || []) if (Math.hypot(q.x - x, q.y - y) < 7) return { kind: 'belt', id: q.k };
      return null;
    },
    select(S, sel, fly = true) {
      const D = S.data; if (!sel) return;
      const f = { kind: sel.kind, id: sel.id, i: sel.i };
      if (fly) {
        if (sel.kind === 'belt') { f.kind = 'belt'; D.cam.T = [0, 0, 0]; D.focus = null; D.cam.dist = sel.id === 'kuiper' ? (D.real ? 130 : 30) : (D.real ? 9 : 12); D.cam.pitch = 0.75; }
        else {
          const R = sel.kind === 'sun' ? (D.real ? 696340 / AU_KM : NICE.sun) : sel.kind === 'planet' ? bodyR(D, BODIES.find(b => b.id === sel.id).r) : bodyR(D, MOONS[sel.id][sel.i][1]);
          f.dist = Math.max(R * (sel.kind === 'planet' && BODIES.find(b => b.id === sel.id).ring ? 14 : 9), D.real ? 0.00002 : 0.25); D.focus = f;
          if (sel.kind !== 'sun') { const P = sel.kind === 'planet' ? this.worldPos(S, sel.id) : this.worldPos(S, sel.id), sp = this.worldPos(S, 'sun'), a = Math.atan2(sp[1] - P[1], sp[0] - P[0]); D.cam.tYaw = a + 0.55; D.cam.pitch = clamp(D.cam.pitch, 0.15, 0.5); }
        }
      }
      this.info(S, sel);
      const s = BG.U.sound(); if (s && s.tone) s.tone({ freq: 660, slideTo: 990, dur: 0.18, type: 'sine', vol: 0.04 });
    },
    info(S, sel) {
      const D = S.data; let box = document.getElementById('solar-info');
      if (!box) { box = document.createElement('section'); box.id = 'solar-info'; box.className = 'solar-info'; box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
      let html = '';
      const row = (a, b) => `<tr><th scope="row">${a}</th><td>${b}</td></tr>`;
      if (sel.kind === 'sun') {
        html = `<h2>☀️ Sonne</h2><p>Unser Stern: Sie enthält 99,86 % der Masse des Sonnensystems.</p><table>${row('Durchmesser', '1 392 700 km (109 × Erde)')}${row('Oberfläche', '≈ 5 500 °C')}${row('Kern', '≈ 15 Mio. °C')}${row('Licht bis zur Erde', '≈ 8 Minuten 20 Sekunden')}</table>`;
      } else if (sel.kind === 'belt') {
        const Bt = BELTS[sel.id]; html = `<h2>🪨 ${Bt.n}</h2><p>${Bt.info}</p><table>${Bt.rows.map(r => row(r[0], r[1])).join('')}</table>`;
        if (sel.id === 'kuiper') html += `<p><button type="button" class="btn small" data-go="planet:pluto">💗 Zu Pluto fliegen</button></p>`;
      } else if (sel.kind === 'moon') {
        const b = BODIES.find(x => x.id === sel.id), m = MOONS[sel.id][sel.i];
        html = `<h2>🌙 ${m[0]}</h2><p class="sub">Mond von ${b.n}</p><p>${m[6]}</p><table>${row('Durchmesser', fmtNum(m[1] * 2) + ' km')}${row('Abstand zum Planeten', fmtNum(Math.round(m[2] * b.r / 100) * 100) + ' km')}${row('Umlaufzeit', fmtDays(m[3]) + (m[3] < 0 ? ' (rückwärts)' : ''))}</table><p><button type="button" class="btn small" data-go="planet:${b.id}">↩ Zurück zu ${b.n}</button></p>`;
      } else {
        const b = BODIES.find(x => x.id === sel.id), hp = kepler(b.el, D.day), dist = Math.hypot(...hp), ep = kepler(BODIES[2].el, D.day), de = Math.hypot(...sub(hp, ep));
        const ms = MOONS[b.id] || [];
        html = `<h2>${b.dwarf ? '💗' : '🪐'} ${b.n}${b.dwarf ? ' <small>(Zwergplanet)</small>' : ''}</h2><p>${b.fact}</p><table>` +
          row('Durchmesser', fmtNum(b.r * 2) + ' km (' + fmtNum(b.r / R_EARTH, 2) + ' × Erde)') +
          row('Abstand zur Sonne', fmtNum(dist, 2) + ' AE · ' + fmtNum(dist * AU_KM / 1e6) + ' Mio. km') +
          (b.id !== 'earth' ? row('Abstand zur Erde (jetzt)', fmtNum(de, 2) + ' AE') : '') +
          row('Ein Jahr (Umlauf)', fmtDays(periodY(b.el) * 365.25)) +
          row('Ein Tag (Drehung)', fmtDays(b.day / 24) + (b.day < 0 ? ' (rückwärts)' : '')) +
          row('Achsneigung', fmtNum(b.tilt, 1) + '°') + row('Temperatur', b.temp) +
          row('Monde', b.moonsN === 0 ? 'keine' : b.moonsN + (typeof b.moonsN === 'number' ? '' : ' (Stand 2025)')) + '</table>';
        if (ms.length) html += `<p class="sub">Größte Monde – zum Ansehen anklicken:</p><div class="sol-moons">${ms.map((m, i) => `<button type="button" class="btn small" data-go="moon:${b.id}:${i}">${m[0]}</button>`).join('')}</div>`;
      }
      box.innerHTML = `<button type="button" class="sol-x" aria-label="Infotafel schließen">✕</button>` + html;
      box.hidden = false;
      box.onclick = e => {
        const bt = e.target.closest('button'); if (!bt) return; const S2 = BG.current(); if (!S2 || S2.id !== 'solar') return;
        if (bt.classList.contains('sol-x')) { box.hidden = true; S2.data.focus = null; const sel2 = document.querySelector('#bg-tools .sol-go'); if (sel2) sel2.focus(); return; }
        const g = (bt.dataset.go || '').split(':'); if (!g[0]) return;
        this.select(S2, g[0] === 'moon' ? { kind: 'moon', id: g[1], i: +g[2] } : { kind: g[0], id: g[1] });
        const nb = document.querySelector('#solar-info .sol-x'); if (nb) nb.focus();
      };
    },
    closeInfo() { const b = document.getElementById('solar-info'); if (b) b.remove(); },

    // ---- Werkzeugleiste (Bühne) ----
    tools(S) {
      const D = S.data;
      let bar = document.getElementById('bg-tools');
      if (!bar) { bar = document.createElement('div'); bar.id = 'bg-tools'; document.body.appendChild(bar); }
      bar.className = 'bg-tools solar-tools'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Sonnensystem steuern');
      const opt = [['sun:sun', '☀️ Sonne'], ...BODIES.map(b => [`planet:${b.id}`, (b.dwarf ? '💗 ' : '') + b.n]), ['belt:asteroid', '🪨 Asteroidengürtel'], ['belt:kuiper', '🧊 Kuipergürtel']];
      bar.innerHTML =
        `<label class="sol-spd"><span>⏱ Tempo: <b class="sol-spdv">${speedLabel(D.spd)}</b></span><input type="range" min="0" max="100" step="1" value="${D.spd}" aria-valuetext="${speedLabel(D.spd)}"></label>` +
        `<button type="button" data-a="geo" aria-pressed="${D.geo}" class="${D.geo ? 'on' : ''}">${D.geo ? '🌍 Geozentrisch' : '☀️ Heliozentrisch'}</button>` +
        `<button type="button" data-a="real" aria-pressed="${D.real}" class="${D.real ? 'on' : ''}">📏 Echter Maßstab</button>` +
        `<button type="button" data-a="orbits" aria-pressed="${D.orbits}" class="${D.orbits ? 'on' : ''}">🛰 Bahnen</button>` +
        `<button type="button" data-a="labels" aria-pressed="${D.labels}" class="${D.labels ? 'on' : ''}">🏷 Namen</button>` +
        `<button type="button" data-a="spin" aria-pressed="${D.spin}" class="${D.spin ? 'on' : ''}" title="Die Ansicht dreht sich langsam von selbst">🔄 Mitdrehen</button>` +
        `<button type="button" data-a="zin" aria-label="Hineinzoomen">🔍＋</button><button type="button" data-a="zout" aria-label="Herauszoomen">🔍－</button>` +
        `<button type="button" data-a="today">📅 Heute</button><button type="button" data-a="view">🎯 Ansicht</button>` +
        `<label class="sol-gol"><span class="sr-only">Fliegen zu</span><select class="sol-go"><option value="">🚀 Fliegen zu …</option>${opt.map(o => `<option value="${o[0]}">${o[1]}</option>`).join('')}</select></label>` +
        `<span class="sol-date" aria-live="off"></span><span class="sr-only sol-live" aria-live="polite"></span>`;
      const live = m => { const l = bar.querySelector('.sol-live'); if (l) l.textContent = m; };
      const rg = bar.querySelector('input[type=range]');
      rg.oninput = () => { const S2 = BG.current(); if (!S2 || S2.id !== 'solar') return; S2.data.spd = +rg.value; bar.querySelector('.sol-spdv').textContent = speedLabel(+rg.value); rg.setAttribute('aria-valuetext', speedLabel(+rg.value)); this.persist(S2); };
      bar.querySelector('.sol-go').onchange = e => {
        const S2 = BG.current(); const v = e.target.value; if (!v || !S2) return; const [k, id] = v.split(':');
        this.select(S2, { kind: k, id }); e.target.value = ''; live('Ziel: ' + e.target.options[e.target.selectedIndex]?.text);
      };
      bar.onclick = e => {
        const b = e.target.closest('button'); if (!b) return; const S2 = BG.current(); if (!S2 || S2.id !== 'solar') return; const D2 = S2.data;
        const a = b.dataset.a;
        if (a === 'geo') { D2.geo = !D2.geo; D2.trail = null; D2.focus = D2.geo ? { kind: 'planet', id: 'earth' } : null; if (D2.geo) { D2.cam.T = [0, 0, 0]; } this.hint(S2, D2.geo ? '🌍 Die Erde steht still in der Mitte – sieh dir die Schleifen von Mars, Venus & Co. an!' : '☀️ Die Sonne steht in der Mitte.'); live(D2.geo ? 'Geozentrische Sicht' : 'Heliozentrische Sicht'); }
        else if (a === 'real') { D2.real = !D2.real; this.resetView(S2); this.hint(S2, D2.real ? '📏 Echter Maßstab: Planeten sind winzig! Ringe zeigen, wo sie sind – zoome hinein.' : '✨ Schöne Ansicht: Abstände gestaucht, Planeten vergrößert.'); live(D2.real ? 'Echter Maßstab an' : 'Echter Maßstab aus'); }
        else if (a === 'orbits') D2.orbits = !D2.orbits;
        else if (a === 'labels') D2.labels = !D2.labels;
        else if (a === 'spin') { D2.spin = !D2.spin; live(D2.spin ? 'Mitdrehen an' : 'Mitdrehen aus'); }
        else if (a === 'zin' || a === 'zout') { this.wheel(S2, { deltaY: a === 'zin' ? -300 : 300 }); }
        else if (a === 'today') { D2.day = today(); D2.trail = null; live('Datum: heute'); }
        else if (a === 'view') { this.resetView(S2); live('Ansicht zurückgesetzt'); }
        this.persist(S2); this.tools(S2);
        const nb = document.querySelector(`#bg-tools [data-a="${a}"]`); if (nb) nb.focus();
      };
    },
    hint(S, txt) { S.data.hint = 4.5; S.data.hintTxt = txt; },
    stageChange(S, on) {
      const D = S.data;
      if (on) { this.tools(S); this.hint(S, '🖱 Ziehen = drehen · Mausrad = zoomen · Umschalt+Ziehen = verschieben · Klick auf Planeten = Infos'); }
      else { const b = document.getElementById('bg-tools'); if (b) b.remove(); this.closeInfo(); D.focus = null; D.hover = null; }
    },
    wheel(S, e) {
      const C = S.data.cam; C.dist = clamp(C.dist * Math.pow(1.0015, e.deltaY), S.data.real ? 0.00004 : 0.15, S.data.real ? 400 : 80); if (S.data.focus) S.data.focus.dist = null;
    },
    pointer(S, type, p) {
      const D = S.data;
      if (!S.stage) return false;
      if (type === 'down') {
        if (!p.bg) return;
        D.drag = { x: p.x, y: p.y, sx: p.x, sy: p.y, pan: p.e && p.e.shiftKey, moved: 0 }; return true;
      }
      if (type === 'move') {
        if (D.drag) {
          const d = D.drag, dx = p.x - d.x, dy = p.y - d.y; d.x = p.x; d.y = p.y; d.moved += Math.abs(dx) + Math.abs(dy);
          D.cam.tYaw = null; if (d.pan) this.pan(S, dx, dy); else { D.cam.yaw -= dx * 0.006; D.cam.pitch = clamp(D.cam.pitch + dy * 0.005, -1.45, 1.45); }
        } else if (p.bg) { const q = this.pick(S, p.x, p.y); D.hover = q && q.x != null ? q : null; }
        return;
      }
      if (type === 'up' && D.drag) {
        const d = D.drag; D.drag = null;
        if (d.moved < 6) { const q = this.pick(S, p.x, p.y); if (q) this.select(S, q); }
      }
    },
    cursor(S, x, y) {
      if (!S.stage) return '';
      if (S.data.drag) return S.data.drag.pan ? 'move' : 'grabbing';
      return this.pick(S, x, y) ? 'pointer' : 'grab';
    }
  });
})();
