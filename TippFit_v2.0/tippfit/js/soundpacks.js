// =====================================================================
// v12: SOUNDPAKETE – Effekte und Musik-Theme
// Jedes Paket hat Effekte (Klick, richtig, Fehler, Leben verloren, Serie,
// großer Erfolg, Rundenende) und ein eigenes Musik-Thema, das im Menü
// (oder auf Wunsch überall außer bei Takt-Tasten) leise im Hintergrund läuft.
// Alles wird live im Browser erzeugt – keine Audiodateien, eigene Kompositionen.
// Ein Paket gilt für alle Spielmodi gleich.
// =====================================================================

(() => {
  const P = Sound.PACKS();
  const T = o => Sound.tone(o);
  const N = o => Sound.noise(Object.assign({ bus: 'sfx' }, o));
  const L = (ms, fn) => Sound.later(ms, fn);
  const R = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const seq = (list, gap, fn) => list.forEach((x, i) => L(i * gap, () => fn(x, i)));

  // ---------- Bausteine ----------
  const bell = (f, d = 0.8, v = 0.16) => [[1, 1], [2.76, 0.4], [5.4, 0.15]].forEach(([m, a]) => T({ freq: f * m, dur: d / Math.sqrt(m), type: 'sine', vol: v * a, attack: 0.002 }));
  const woodClick = (f = 1800, v = 0.12) => { N({ dur: 0.012, vol: v, band: f, q: 6 }); T({ freq: f, dur: 0.03, type: 'sine', vol: v * 0.6, attack: 0.001 }); };
  const pizz = (f, v = 0.35) => { T({ freq: f, dur: 0.45, type: 'sawtooth', vol: v * 0.4, attack: 0.004, lp: f * 4, q: 2 }); T({ freq: f, dur: 0.5, type: 'triangle', vol: v, attack: 0.003 }); };
  const brass = (f, d = 0.3, v = 0.12) => { T({ freq: f, dur: d, type: 'sawtooth', vol: v, attack: 0.03, lp: f * 3.2, q: 3 }); T({ freq: f * 1.003, dur: d, type: 'sawtooth', vol: v * 0.5, attack: 0.04, lp: f * 2.5 }); };
  const blub = (f = R(300, 700), v = 0.3) => T({ freq: f, dur: 0.09, type: 'sine', vol: v, slideTo: f * R(2.2, 3.2), attack: 0.004 });
  const pluck = (f, d = 0.6, v = 0.25) => { T({ freq: f, dur: d, type: 'triangle', vol: v, attack: 0.002, lp: f * 5 }); T({ freq: f * 2, dur: d * 0.4, type: 'sine', vol: v * 0.25, attack: 0.002 }); };
  const chirp = (f = R(2400, 3600), v = 0.1) => { T({ freq: f, dur: 0.06, type: 'sine', vol: v, slideTo: f * 1.35 }); L(70, () => T({ freq: f * 1.2, dur: 0.07, type: 'sine', vol: v * 0.9, slideTo: f * 0.9 })); };

  Object.assign(P, {
    classic: { name: 'Klassik',
      click: () => woodClick(2100, 0.1),
      pop: () => bell(R(1, 1.5) * 1046.5, 0.6, 0.12),
      hit: () => [1046.5, 1318.5, 1568].forEach(f => bell(f, 0.7, 0.07)),
      error: () => pizz(98, 0.4),
      lose: () => { pizz(110, 0.4); L(180, () => pizz(82.4, 0.45)); },
      level: () => seq([784, 988, 1175, 1568], 90, f => bell(f, 0.6, 0.08)),
      fanfare: () => seq([[523, 659, 784], [587, 740, 880], [659, 831, 988], [784, 988, 1175, 1568]], 180, ch => ch.forEach(f => bell(f, 0.9, 0.05))),
      gameover: () => { seq([196, 174.6, 155.6, 130.8], 220, f => pizz(f, 0.38)); } },
    bubble: { name: 'Blubb',
      click: () => blub(R(380, 900), 0.22),
      pop: () => blub(R(250, 500), 0.4),
      hit: () => { T({ freq: 500, dur: 0.16, type: 'sine', vol: 0.3, slideTo: 2000 }); L(90, () => N({ dur: 0.05, vol: 0.08, band: 3500, q: 3 })); },
      error: () => { T({ freq: 240, dur: 0.22, type: 'sine', vol: 0.4, slideTo: 70 }); N({ dur: 0.12, vol: 0.12, lowpass: 500 }); },
      lose: () => { T({ freq: 320, dur: 0.12, type: 'sine', vol: 0.4, slideTo: 900 }); L(110, () => { T({ freq: 180, dur: 0.35, type: 'sine', vol: 0.45, slideTo: 50 }); N({ dur: 0.25, vol: 0.2, lowpass: 400 }); }); },
      level: () => seq([400, 520, 680, 880, 1100], 70, f => blub(f, 0.25)),
      fanfare: () => seq([300, 420, 560, 740, 980, 1300], 80, f => blub(f, 0.3)) },
    retro: { name: 'Retro 8-Bit',
      click: () => T({ freq: 1760, dur: 0.025, type: 'square', vol: 0.05 }),
      pop: () => { T({ freq: 988, dur: 0.06, type: 'square', vol: 0.09 }); L(60, () => T({ freq: 1319, dur: 0.18, type: 'square', vol: 0.09 })); },
      hit: () => { T({ freq: 988, dur: 0.06, type: 'square', vol: 0.09 }); L(60, () => T({ freq: 1319, dur: 0.22, type: 'square', vol: 0.09 })); },   // Münze
      error: () => T({ freq: 140, dur: 0.14, type: 'square', vol: 0.1, slideTo: 90 }),
      lose: () => seq([784, 659, 523, 392, 262], 70, f => T({ freq: f, dur: 0.08, type: 'square', vol: 0.1 })),
      level: () => seq([523, 659, 784, 1047], 70, f => T({ freq: f, dur: 0.07, type: 'square', vol: 0.1 })),
      fanfare: () => seq([523, 523, 523, 784, 659, 1047], 100, f => T({ freq: f, dur: 0.09, type: 'square', vol: 0.1 })),
      gameover: () => seq([494, 466, 440, 415, 392, 370, 349, 330, 311, 294, 277, 262], 70, (f, i) => T({ freq: f, dur: i === 11 ? 0.5 : 0.08, type: 'square', vol: 0.1 })) },
    xylo: { name: 'Xylofon',
      click: () => { T({ freq: pick([1568, 1760, 2093]), dur: 0.08, type: 'sine', vol: 0.12, attack: 0.001 }); N({ dur: 0.01, vol: 0.05, band: 3000, q: 4 }); },
      pop: () => { const f = pick([523, 587, 659, 784, 880]); T({ freq: f, dur: 0.3, type: 'sine', vol: 0.3, attack: 0.001 }); T({ freq: f * 4, dur: 0.06, type: 'sine', vol: 0.06, attack: 0.001 }); },
      hit: () => seq([523, 659, 784, 1047], 55, f => { T({ freq: f, dur: 0.25, type: 'sine', vol: 0.25, attack: 0.001 }); T({ freq: f * 4, dur: 0.05, type: 'sine', vol: 0.05 }); }),
      error: () => { T({ freq: 220, dur: 0.09, type: 'sine', vol: 0.45, attack: 0.001 }); N({ dur: 0.05, vol: 0.12, band: 600, q: 3 }); },
      lose: () => seq([392, 330, 262], 140, f => T({ freq: f, dur: 0.3, type: 'sine', vol: 0.32, attack: 0.001 })),
      level: () => seq([523, 587, 659, 784, 880, 1047], 60, f => T({ freq: f, dur: 0.25, type: 'sine', vol: 0.25, attack: 0.001 })),
      fanfare: () => seq([523, 659, 784, 1047, 784, 1047, 1319], 85, f => T({ freq: f, dur: 0.3, type: 'sine', vol: 0.25, attack: 0.001 })) },
    drum: { name: 'Trommel',
      click: () => { N({ dur: 0.07, vol: 0.18, band: 1900, q: 0.8 }); T({ freq: 210, dur: 0.05, type: 'triangle', vol: 0.15 }); },
      pop: () => { T({ freq: 160, dur: 0.15, type: 'sine', vol: 0.5, slideTo: 60 }); N({ dur: 0.05, vol: 0.12, band: 2500 }); },
      hit: () => N({ dur: 0.08, vol: 0.2, band: 2000, q: 0.9 }),
      error: () => T({ freq: 95, dur: 0.18, type: 'sine', vol: 0.5, slideTo: 60 }),
      lose: () => { T({ freq: 120, dur: 0.4, type: 'sine', vol: 0.7, slideTo: 42 }); N({ dur: 0.08, vol: 0.2, lowpass: 300 }); },
      level: () => seq([0, 1, 2, 3, 4, 5, 6, 7], 45, (x, i) => N({ dur: 0.05, vol: 0.08 + i * 0.02, band: 1900, q: 0.8 })),
      // Kesselpauken-Wirbel
      fanfare: () => { for (let i = 0; i < 18; i++) L(i * 45, () => T({ freq: 98, dur: 0.25, type: 'sine', vol: 0.12 + i * 0.025, slideTo: 92 })); L(820, () => { T({ freq: 98, dur: 1.0, type: 'sine', vol: 0.6, slideTo: 80 }); N({ dur: 0.4, vol: 0.2, lowpass: 400 }); }); } },
    space: { name: 'Weltraum',
      click: () => T({ freq: 2600, dur: 0.06, type: 'square', vol: 0.035, slideTo: 900 }),
      pop: () => T({ freq: 1600, dur: 0.12, type: 'sawtooth', vol: 0.05, slideTo: 300, lp: 3000 }),
      hit: () => { T({ freq: 180, dur: 0.45, type: 'sawtooth', vol: 0.07, slideTo: 2600, lp: 2200, q: 6 }); T({ freq: 360, dur: 0.45, type: 'sine', vol: 0.06, slideTo: 3200 }); },   // Warp
      error: () => T({ freq: 160, dur: 0.25, type: 'square', vol: 0.06, slideTo: 80 }),
      lose: () => seq([0, 1, 2, 3, 4, 5], 120, (x, i) => T({ freq: i % 2 ? 660 : 880, dur: 0.11, type: 'square', vol: 0.06 })),   // Alarm
      level: () => T({ freq: 300, dur: 0.5, type: 'sawtooth', vol: 0.07, slideTo: 2400, lp: 2500, q: 5 }),
      fanfare: () => seq([0, 1, 2], 160, (x, i) => T({ freq: 300 * (i + 1), dur: 0.5, type: 'sawtooth', vol: 0.06, slideTo: 1600 * (i + 1), lp: 3000 })) },
    bells: { name: 'Glocken',
      click: () => bell(pick([2637, 3136]), 0.25, 0.05),
      pop: () => bell(pick([1047, 1175, 1319, 1568]), 0.7, 0.1),
      hit: () => bell(pick([1319, 1568]), 0.6, 0.1),
      error: () => { [110, 110 * 1.48, 110 * 2.1].forEach((f, i) => T({ freq: f, dur: 1.4 - i * 0.3, type: 'sine', vol: 0.22 / (i + 1), attack: 0.004 })); N({ dur: 0.05, vol: 0.06, lowpass: 600 }); },
      lose: () => seq([784, 659, 523], 200, f => bell(f, 0.9, 0.12)),
      // Kirchenglocken bei Serien
      level: () => seq([392, 330, 294, 262], 330, f => bell(f, 2.2, 0.15)),
      fanfare: () => seq([523, 659, 784, 1047, 784, 1047], 220, f => bell(f, 1.6, 0.12)) },
    nature: { name: 'Natur',
      click: () => { N({ dur: 0.012, vol: 0.18, highpass: 2500 }); L(15, () => N({ dur: 0.02, vol: 0.1, band: 900, q: 2 })); },   // Ast knackt
      pop: () => chirp(R(2600, 3400), 0.1),
      hit: () => { chirp(3000, 0.12); L(160, () => chirp(3400, 0.1)); },
      error: () => N({ dur: 0.2, vol: 0.1, band: 500, q: 1 }),
      lose: () => { N({ dur: 1.6, vol: 0.55, lowpass: 110 }); L(250, () => N({ dur: 1.1, vol: 0.35, lowpass: 80 })); },   // Donnergrollen
      level: () => seq([0, 1, 2, 3], 110, (x, i) => chirp(2600 + i * 300, 0.1)),
      fanfare: () => seq([0, 1, 2, 3, 4, 5], 120, (x, i) => chirp(2400 + (i % 3) * 500, 0.11)) },
    silver: { name: 'Silber-Harfe',
      click: () => { const f = pick([1568, 1760, 2093]); T({ freq: f, dur: 0.25, type: 'sine', vol: 0.07, attack: 0.001 }); T({ freq: f * 2, dur: 0.12, type: 'sine', vol: 0.02 }); },
      pop: () => pluck(pick([784, 880, 1047, 1175]), 0.7, 0.18),
      hit: () => [784, 988, 1175].forEach(f => T({ freq: f, dur: 0.9, type: 'sine', vol: 0.08, attack: 0.002 })),
      error: () => { T({ freq: 440, dur: 0.9, type: 'sine', vol: 0.12 }); T({ freq: 447, dur: 0.9, type: 'sine', vol: 0.12 }); T({ freq: 1210, dur: 0.6, type: 'sine', vol: 0.03 }); },
      lose: () => seq([659, 587, 523, 440], 110, f => pluck(f, 0.6, 0.18)),
      level: () => [523, 587, 659, 784, 880, 1047, 1175, 1319].forEach((f, i) => L(i * 38, () => pluck(f, 0.6, 0.12))),
      fanfare: () => [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760].forEach((f, i) => L(i * 40, () => pluck(f, 0.8, 0.1))) },
    wald: { name: 'Wald',
      click: () => [0, 25, 55].forEach(d => L(d, () => N({ dur: 0.03, vol: 0.06, band: R(2500, 5000), q: 1.5 }))),   // Blätterrascheln
      pop: () => T({ freq: 700, dur: 0.06, type: 'square', vol: 0.06, slideTo: 500, lp: 1500 }),
      hit: () => { T({ freq: 1100, dur: 0.18, type: 'sine', vol: 0.12, slideTo: 1650, attack: 0.03 }); L(170, () => T({ freq: 1650, dur: 0.28, type: 'sine', vol: 0.1, slideTo: 1250, attack: 0.03 })); },   // Waldgeist pfeift
      error: () => N({ dur: 0.22, vol: 0.12, band: 1500 }),
      lose: () => { N({ dur: 0.02, vol: 0.4, highpass: 1500 }); L(20, () => N({ dur: 0.05, vol: 0.3, band: 700, q: 2 })); L(70, () => N({ dur: 0.08, vol: 0.2, band: 400 })); },   // Ast bricht
      level: () => seq([0, 1, 2, 3, 4], 50, () => T({ freq: 820, dur: 0.035, type: 'square', vol: 0.06, lp: 2000 })),
      fanfare: () => seq([[784, 0], [622, 0], [784, 0], [622, 0]], 280, ([f]) => T({ freq: f, dur: 0.3, type: 'sine', vol: 0.22 })),
      gameover: () => seq([784, 622, 523], 320, (f, i) => T({ freq: f, dur: 0.5, type: 'sine', vol: 0.22 })) },
    candy: { name: 'Süßigkeiten',
      click: () => { T({ freq: 340, dur: 0.07, type: 'sine', vol: 0.2, slideTo: 160 }); N({ dur: 0.03, vol: 0.05, lowpass: 1500 }); },   // Squish
      pop: () => T({ freq: 420, dur: 0.1, type: 'sine', vol: 0.3, slideTo: 900 }),
      hit: () => T({ freq: 420, dur: 0.1, type: 'sine', vol: 0.3, slideTo: 900 }),   // Blop
      error: () => T({ freq: 300, dur: 0.25, type: 'triangle', vol: 0.18, slideTo: 200 }),
      lose: () => { N({ dur: 0.15, vol: 0.2, lowpass: 700 }); T({ freq: 260, dur: 0.3, type: 'sine', vol: 0.3, slideTo: 90 }); L(140, () => N({ dur: 0.06, vol: 0.15, band: 1200, q: 2 })); },   // Schmatz
      level: () => seq([1047, 1319, 1568, 2093], 60, f => T({ freq: f, dur: 0.15, type: 'sine', vol: 0.12 })),
      fanfare: () => seq([1047, 1319, 1568, 2093, 2637], 70, f => T({ freq: f, dur: 0.2, type: 'sine', vol: 0.12 })),
      gameover: () => seq([784, 698, 622, 523], 160, f => T({ freq: f, dur: 0.3, type: 'triangle', vol: 0.18, slideTo: f * 0.94 })) },
    vulkan: { name: 'Vulkan',
      click: () => N({ dur: 0.09, vol: 0.06, highpass: 4500 }),   // Magma zischt
      pop: () => { T({ freq: 120, dur: 0.18, type: 'sine', vol: 0.45, slideTo: 260 }); N({ dur: 0.08, vol: 0.05, highpass: 4000 }); },
      hit: () => T({ freq: 160, dur: 0.12, type: 'sine', vol: 0.4, slideTo: 340 }),
      error: () => { N({ dur: 0.5, vol: 0.6, lowpass: 600 }); T({ freq: 80, dur: 0.4, type: 'sine', vol: 0.5, slideTo: 35 }); },   // Explosion
      lose: () => { N({ dur: 1.1, vol: 0.2, highpass: 3000 }); N({ dur: 1.0, vol: 0.4, lowpass: 160 }); },   // zischender Lavastrom
      level: () => seq([0, 1, 2], 90, (x, i) => T({ freq: 140 + i * 60, dur: 0.18, type: 'sine', vol: 0.4, slideTo: 300 + i * 80 })),
      fanfare: () => { N({ dur: 1.0, vol: 0.4, lowpass: 200 }); [0, 120, 240, 360].forEach((d, i) => L(d + 300, () => T({ freq: 200 + i * 80, dur: 0.2, type: 'sine', vol: 0.35, slideTo: 500 + i * 80 }))); },
      gameover: () => { N({ dur: 1.6, vol: 0.6, lowpass: 140 }); T({ freq: 90, dur: 1.4, type: 'sine', vol: 0.4, slideTo: 40 }); } },
    gold: { name: 'Gold-Fanfare',
      click: () => brass(523, 0.09, 0.08),
      pop: () => brass(pick([523, 659, 784]), 0.15, 0.1),
      hit: () => { brass(523, 0.1, 0.09); L(90, () => brass(659, 0.1, 0.09)); L(180, () => [784, 988].forEach(f => brass(f, 0.3, 0.07))); },
      error: () => brass(233, 0.2, 0.12),
      // Womp-Womp (Posaune)
      lose: () => { T({ freq: 233, dur: 0.35, type: 'sawtooth', vol: 0.14, slideTo: 207, lp: 700, q: 2, attack: 0.04 }); L(380, () => T({ freq: 220, dur: 0.7, type: 'sawtooth', vol: 0.14, slideTo: 175, lp: 600, q: 2, attack: 0.04 })); },
      level: () => seq([523, 659, 784, 1047], 90, f => brass(f, 0.2, 0.08)),
      fanfare: () => [[523, 0], [523, 120], [523, 240], [698, 360], [880, 600], [1047, 800]].forEach(([f, d]) => L(d, () => [f, f * 1.26, f * 1.5].forEach(g => brass(g, 0.35, 0.05)))) },
    // ----- neu in v12 -----
    cyber: { name: 'Cyberpunk',
      click: () => { T({ freq: R(1500, 3000), dur: 0.015, type: 'square', vol: 0.05 }); L(18, () => T({ freq: R(400, 900), dur: 0.015, type: 'square', vol: 0.04 })); },
      pop: () => T({ freq: 880, dur: 0.12, type: 'sawtooth', vol: 0.06, slideTo: 1760, lp: 2500, q: 8 }),
      hit: () => { T({ freq: 120, dur: 0.3, type: 'sawtooth', vol: 0.06, lp: 1800, q: 6 }); T({ freq: 240, dur: 0.3, type: 'sine', vol: 0.06 }); },   // Neon-Surren
      error: () => T({ freq: 220, dur: 0.15, type: 'square', vol: 0.07, slideTo: 110, lp: 1200 }),
      lose: () => { seq([1800, 400, 1200, 200, 900, 90], 45, f => T({ freq: f, dur: 0.04, type: 'square', vol: 0.06 })); L(300, () => N({ dur: 0.35, vol: 0.15, lowpass: 1200 })); },   // Absturz
      level: () => seq([440, 660, 880, 1320], 60, f => T({ freq: f, dur: 0.08, type: 'sawtooth', vol: 0.05, lp: 3000 })),
      fanfare: () => seq([440, 554, 659, 880, 1109, 1319], 70, f => T({ freq: f, dur: 0.12, type: 'sawtooth', vol: 0.05, lp: 3500, q: 4 })),
      gameover: () => { T({ freq: 1200, dur: 1.2, type: 'square', vol: 0.05, slideTo: 40 }); N({ dur: 0.8, vol: 0.2, lowpass: 600 }); } },
    school: { name: 'Schule / Pausenhof',
      // kleiner Schulgong (leise, kurz)
      click: () => { T({ freq: 1319, dur: 0.3, type: 'sine', vol: 0.06 }); L(110, () => T({ freq: 1047, dur: 0.4, type: 'sine', vol: 0.06 })); },
      pop: () => pluck(pick([392, 440, 523, 587]), 0.5, 0.2),   // Ukulele
      hit: () => [392, 494, 587].forEach((f, i) => L(i * 18, () => pluck(f, 0.5, 0.12))),
      // Kreide quietscht an der Tafel
      error: () => { for (let i = 0; i < 6; i++) L(i * 28, () => T({ freq: R(2700, 3400), dur: 0.035, type: 'sawtooth', vol: 0.025, lp: 5000, q: 6 })); },
      lose: () => { T({ freq: 330, dur: 0.6, type: 'sine', vol: 0.2 }); L(300, () => T({ freq: 262, dur: 0.8, type: 'sine', vol: 0.2 })); },
      level: () => seq([392, 440, 494, 587], 70, f => pluck(f, 0.4, 0.15)),
      fanfare: () => seq([523, 659, 784, 1047], 120, f => [f, f * 1.5].forEach(g => pluck(g, 0.6, 0.1))),
      // Schulgong-Doppelschlag zum Rundenende
      gameover: () => [0, 1400].forEach(d => L(d, () => { [659, 523].forEach((f, i) => L(i * 420, () => { T({ freq: f, dur: 1.2, type: 'sine', vol: 0.22 }); T({ freq: f * 2, dur: 0.6, type: 'sine', vol: 0.04 }); })); })) },
    zombie: { name: 'Zombie / Grusel',
      click: () => [0, 35, 60].forEach(d => L(d, () => N({ dur: 0.015, vol: 0.12, band: R(1500, 2600), q: 5 }))),   // Knochen klappern
      pop: () => T({ freq: 330, dur: 0.25, type: 'sine', vol: 0.15, slideTo: 466 }),
      hit: () => { T({ freq: 520, dur: 0.6, type: 'sine', vol: 0.09, slideTo: 880, attack: 0.08 }); L(500, () => T({ freq: 880, dur: 0.6, type: 'sine', vol: 0.07, slideTo: 600 })); },   // Geist heult
      error: () => [233, 247].forEach(f => T({ freq: f, dur: 0.4, type: 'triangle', vol: 0.15 })),
      lose: () => { T({ freq: 115, dur: 0.9, type: 'sawtooth', vol: 0.12, slideTo: 82, lp: 650, q: 4, attack: 0.08 }); T({ freq: 118, dur: 0.9, type: 'sawtooth', vol: 0.08, slideTo: 78, lp: 500, attack: 0.1 }); },   // Zombie stöhnt
      level: () => seq([220, 262, 311, 370], 110, f => T({ freq: f, dur: 0.4, type: 'triangle', vol: 0.15 })),
      fanfare: () => seq([220, 262, 330, 440, 523], 120, f => T({ freq: f, dur: 0.5, type: 'triangle', vol: 0.15 })),
      gameover: () => { seq([311, 294, 277, 262], 260, f => T({ freq: f, dur: 0.6, type: 'triangle', vol: 0.15 })); L(1100, () => P.zombie.lose()); } }
  });

  // =====================================================================
  // MUSIK-THEMEN: kleine Schritt-Sequenzer (16 Schritte pro Takt).
  // Die Melodie wird jede Runde neu (aber passend zu den Akkorden) gewürfelt.
  // =====================================================================
  const mf = m => 440 * Math.pow(2, (m - 69) / 12);
  let bus = null;
  const at = (o, t) => Sound.tone(Object.assign({ dest: bus }, o, { at: t }));
  const nz = (o, t) => Sound.noise(Object.assign({ dest: bus }, o, { at: t }));
  const I = {
    piano: (m, t, d = 1, v = 0.12) => { at({ freq: mf(m), dur: d * 1.6, type: 'triangle', vol: v, attack: 0.004 }, t); at({ freq: mf(m) * 2, dur: d * 0.6, type: 'sine', vol: v * 0.2, attack: 0.004 }, t); },
    pad: (m, t, d = 2, v = 0.05) => { at({ freq: mf(m), dur: d, type: 'triangle', vol: v, attack: d * 0.35 }, t); at({ freq: mf(m), dur: d, type: 'sine', vol: v * 0.8, attack: d * 0.4, detune: 7 }, t); },
    strings: (m, t, d = 2, v = 0.04) => { at({ freq: mf(m), dur: d, type: 'sawtooth', vol: v, attack: d * 0.3, lp: 900 }, t); at({ freq: mf(m), dur: d, type: 'sawtooth', vol: v * 0.7, attack: d * 0.35, lp: 800, detune: -9 }, t); },
    bell: (m, t, d = 1.5, v = 0.06) => [[1, 1], [2.76, 0.35], [5.4, 0.12]].forEach(([k, a]) => at({ freq: mf(m) * k, dur: d / Math.sqrt(k), type: 'sine', vol: v * a, attack: 0.002 }, t)),
    xylo: (m, t, d = 0.4, v = 0.12) => { at({ freq: mf(m), dur: d, type: 'sine', vol: v, attack: 0.001 }, t); at({ freq: mf(m) * 4, dur: 0.05, type: 'sine', vol: v * 0.25, attack: 0.001 }, t); },
    pluck: (m, t, d = 0.8, v = 0.1) => { at({ freq: mf(m), dur: d, type: 'triangle', vol: v, attack: 0.002, lp: mf(m) * 4 }, t); at({ freq: mf(m) * 2, dur: d * 0.3, type: 'sine', vol: v * 0.2 }, t); },
    harp: (m, t, d = 1.2, v = 0.08) => { at({ freq: mf(m), dur: d, type: 'sine', vol: v, attack: 0.002 }, t); at({ freq: mf(m) * 2, dur: d * 0.4, type: 'sine', vol: v * 0.3, attack: 0.002 }, t); },
    chip: (m, t, d = 0.15, v = 0.035) => at({ freq: mf(m), dur: d, type: 'square', vol: v, attack: 0.002 }, t),
    tri: (m, t, d = 0.2, v = 0.12) => at({ freq: mf(m), dur: d, type: 'triangle', vol: v, attack: 0.003 }, t),
    bass: (m, t, d = 0.4, v = 0.14) => { at({ freq: mf(m), dur: d, type: 'triangle', vol: v, attack: 0.005 }, t); at({ freq: mf(m), dur: d, type: 'sine', vol: v * 0.6 }, t); },
    synbass: (m, t, d = 0.22, v = 0.06) => at({ freq: mf(m), dur: d, type: 'sawtooth', vol: v, attack: 0.004, lp: 700, q: 6 }, t),
    lead: (m, t, d = 0.3, v = 0.04) => at({ freq: mf(m), dur: d, type: 'sawtooth', vol: v, attack: 0.01, lp: 2600, q: 2 }, t),
    brass: (m, t, d = 0.5, v = 0.045) => { at({ freq: mf(m), dur: d, type: 'sawtooth', vol: v, attack: 0.04, lp: mf(m) * 3, q: 2 }, t); at({ freq: mf(m), dur: d, type: 'sawtooth', vol: v * 0.6, attack: 0.05, lp: mf(m) * 2.4, detune: 6 }, t); },
    flute: (m, t, d = 0.6, v = 0.07) => { at({ freq: mf(m), dur: d, type: 'sine', vol: v, attack: 0.07 }, t); nz({ dur: 0.08, vol: 0.015, band: mf(m) * 2, q: 4 }, t); },
    kick: (t, v = 0.35) => at({ freq: 130, dur: 0.22, type: 'sine', vol: v, slideTo: 42, attack: 0.002 }, t),
    snare: (t, v = 0.1) => { nz({ dur: 0.12, vol: v, band: 1900, q: 0.8 }, t); at({ freq: 200, dur: 0.06, type: 'triangle', vol: v * 0.8 }, t); },
    hat: (t, v = 0.035) => nz({ dur: 0.03, vol: v, highpass: 7500 }, t),
    shaker: (t, v = 0.025) => nz({ dur: 0.05, vol: v, highpass: 5000 }, t),
    tom: (t, f = 110, v = 0.25) => at({ freq: f, dur: 0.3, type: 'sine', vol: v, slideTo: f * 0.6 }, t),
    clap: (t, v = 0.08) => [0, 0.012, 0.024].forEach(d => nz({ dur: 0.04, vol: v, band: 1400, q: 1 }, t + d)),
    chirp: (t, v = 0.03) => { const f = R(2600, 3600); at({ freq: f, dur: 0.06, type: 'sine', vol: v, slideTo: f * 1.3 }, t); at({ freq: f * 1.2, dur: 0.07, type: 'sine', vol: v, slideTo: f * 0.9 }, t + 0.08); },
    blub: (t, v = 0.05) => { const f = R(300, 800); at({ freq: f, dur: 0.08, type: 'sine', vol: v, slideTo: f * 2.6 }, t); },
    ping: (t, v = 0.04) => { [0, 0.28, 0.56].forEach((d, i) => at({ freq: 1250, dur: 0.6, type: 'sine', vol: v / (i * 1.8 + 1), attack: 0.002 }, t + d)); },
    wind: (t, d = 4, v = 0.02) => nz({ dur: d, vol: v, band: 700, q: 0.6 }, t)
  };
  // Akkorde als MIDI-Noten (Grundton zuerst)
  const C = {
    C: [48, 52, 55, 59], Am: [45, 48, 52, 55], F: [41, 45, 48, 52], G: [43, 47, 50, 53], Dm: [50, 53, 57, 60], Em: [52, 55, 59, 62],
    Cm: [48, 51, 55, 58], Ab: [44, 48, 51, 55], Eb: [51, 55, 58, 62], Bb: [46, 50, 53, 57], Fm: [41, 44, 48, 51], Gm: [43, 46, 50, 53], D: [50, 54, 57, 61], Bdim: [47, 50, 53, 56]
  };
  const chordTones = (ch, oct = 0) => ch.map(n => n + 12 * oct);
  const scaleFrom = ch => { const r = ch[0] % 12; return [0, 2, 4, 5, 7, 9, 11].map(x => r + x); };
  // Melodie-Ton: meist Akkordton, manchmal Nachbarton – Rhythmus nach Muster
  function melNote(ch, oct, prev) {
    const tones = chordTones(ch, oct);
    if (prev && Math.random() < 0.55) { const near = tones.concat(tones.map(x => x + 12)).sort((a, b) => Math.abs(a - prev) - Math.abs(b - prev)); return near[Math.floor(Math.random() * 2)]; }
    return pick(tones);
  }
  // Ein Thema: bpm, Akkordfolge, und was in jedem 16tel passiert
  const THEMES = {
    classic: { bpm: 66, prog: [C.C, C.Am, C.F, C.G], step(i, t, ch, s) {
      if (i % 4 === 0) I.piano(ch[(i / 4) % 4] + 12, t, 1.2, 0.06);
      if (i === 0) I.bass(ch[0] - 12, t, 2.5, 0.08);
      if ((i === 6 || i === 12) && Math.random() < 0.6) { s.m = melNote(ch, 2, s.m); I.piano(s.m, t, 1.4, 0.05); }
    } },
    bubble: { bpm: 90, prog: [C.F, C.C, C.Dm, C.C], step(i, t, ch, s) {
      if (i === 0) ch.forEach(n => I.pad(n + 12, t, 2.7, 0.025));
      if (i % 2 === 0) I.bell(ch[(i / 2) % 4] + 24 + (i % 8 === 4 ? 12 : 0), t, 0.6, 0.035);
      if (Math.random() < 0.18) I.blub(t, 0.035);
    } },
    retro: { bpm: 150, prog: [C.Am, C.F, C.C, C.G], step(i, t, ch, s) {
      if (i % 2 === 0) I.tri(ch[0] - 12 + (i % 4 === 2 ? 12 : 0), t, 0.18, 0.1);
      if (i % 4 === 2) I.hat(t, 0.03);
      if (i === 4 || i === 12) I.snare(t, 0.05);
      if (i % 2 === 0 && (i % 8 !== 6 || Math.random() < 0.5)) { s.m = melNote(ch, 2, s.m); I.chip(s.m, t, 0.13, 0.03); }
    } },
    xylo: { bpm: 112, prog: [C.C, C.G, C.Am, C.F], step(i, t, ch, s) {
      if (i % 4 === 0) I.xylo(ch[0] - 12, t, 0.5, 0.1);
      if (i % 2 === 0 && Math.random() < 0.75) { s.m = melNote(ch, 2, s.m); I.xylo(s.m, t, 0.35, 0.09); }
      if (i % 2 === 1) I.shaker(t, 0.015);
    } },
    drum: { bpm: 100, prog: [C.Dm, C.Dm, C.Bb, C.C], step(i, t, ch, s) {
      if (i === 0 || i === 8) I.kick(t, 0.3);
      if ([4, 12].includes(i)) I.snare(t, 0.09);
      if ([2, 6, 10, 14, 15].includes(i)) I.snare(t, 0.035);
      if (i === 14 && s.bar % 2) [0, 0.04, 0.08].forEach(d => I.snare(t + d, 0.03));
      if (i === 0) I.bass(ch[0] - 12, t, 1.2, 0.08);
      if (i === 10 && s.bar % 4 === 3) I.tom(t, 140); if (i === 12 && s.bar % 4 === 3) I.tom(t, 100);
    } },
    space: { bpm: 70, prog: [[45, 52, 57, 59], [41, 48, 53, 55], [43, 50, 55, 57], [40, 47, 52, 54]], step(i, t, ch, s) {
      if (i === 0) ch.forEach(n => I.pad(n + 12, t, 3.6, 0.03));
      if (i === 0 && s.bar % 2 === 0) I.ping(t, 0.03);
      if (i % 4 === 2 && Math.random() < 0.5) { const n = pick(ch) + 24; I.harp(n, t, 1.5, 0.025); I.harp(n, t + 0.4, 1.2, 0.012); }
    } },
    bells: { bpm: 60, prog: [C.C, C.F, C.Am, C.G], step(i, t, ch, s) {
      if (i === 0) I.bell(ch[0] + 12, t, 4, 0.05);
      if (i === 8 && Math.random() < 0.7) I.bell(pick(ch) + 12, t, 3, 0.035);
      if (Math.random() < 0.12) I.bell(pick(ch) + 36, t, 1.2, 0.012);   // Windspiel
    } },
    nature: { bpm: 84, prog: [C.G, C.Em, C.C, C.D], step(i, t, ch, s) {
      const pat = [0, 2, 1, 3, 2, 3, 1, 2];
      if (i % 2 === 0) I.pluck(ch[pat[(i / 2) % 8]] + 12 - (i === 0 ? 12 : 0), t, 1, 0.06);
      if (Math.random() < 0.05) I.chirp(t, 0.025);
      if (i === 0 && s.bar % 4 === 0) I.wind(t, 6, 0.012);
    } },
    silver: { bpm: 72, prog: [C.F, C.C, C.Dm, C.Bb], step(i, t, ch, s) {
      if (i === 0) ch.forEach(n => I.pad(n, t, 3.2, 0.022));
      if (s.bar % 2 === 0 && i < 12) I.harp(chordTones(ch, 1 + Math.floor(i / 4))[i % 4], t, 1.4, 0.04);
      if (s.bar % 2 === 1 && i % 4 === 0) I.harp(pick(ch) + 24, t, 1.6, 0.04);
    } },
    wald: { bpm: 80, prog: [C.Dm, C.C, C.Dm, C.Am], step(i, t, ch, s) {
      if (i === 0 || i === 10) I.tom(t, 90, 0.2);
      if (i === 6 || i === 14) nz({ dur: 0.04, vol: 0.03, band: 1200, q: 2 }, t);
      if ((i === 0 || i === 4 || i === 8 || i === 11) && Math.random() < 0.7) { s.m = melNote(ch, 2, s.m); I.flute(s.m, t, 0.7, 0.05); }
      if (i === 0) I.pad(ch[0], t, 3, 0.02);
    } },
    candy: { bpm: 128, prog: [C.C, C.Am, C.F, C.G], step(i, t, ch, s) {
      if (i % 4 === 0) I.kick(t, 0.22);
      if (i === 4 || i === 12) I.clap(t, 0.05);
      if (i % 2 === 1) I.hat(t, 0.02);
      if (i % 4 === 2) I.synbass(ch[0] - 12, t, 0.2, 0.05);
      if ([0, 3, 6, 10].includes(i)) ch.slice(1).forEach(n => I.pluck(n + 12, t, 0.25, 0.03));
      if (i % 2 === 0 && Math.random() < 0.4) { s.m = melNote(ch, 2, s.m); I.bell(s.m + 12, t, 0.4, 0.025); }
    } },
    vulkan: { bpm: 70, prog: [C.Cm, C.Ab, C.Fm, C.G], step(i, t, ch, s) {
      if (i === 0) { ch.forEach(n => I.strings(n, t, 3.4, 0.03)); I.bass(ch[0] - 12, t, 3, 0.12); }
      if (i === 0 || (i === 12 && s.bar % 2)) I.tom(t, 70, 0.3);
      if (i === 8 && Math.random() < 0.6) I.brass(ch[2] + 12, t, 0.8, 0.03);
    } },
    gold: { bpm: 96, prog: [C.C, C.F, C.G, C.C], step(i, t, ch, s) {
      if (i === 0) I.bass(ch[0] - 12, t, 1.6, 0.1);
      if (i === 0 || i === 8) I.tom(t, 98, 0.18);
      const rh = [0, 3, 4, 8, 12];
      if (rh.includes(i)) { s.m = i === 0 ? ch[0] + 24 : melNote(ch, 2, s.m); I.brass(s.m, t, i === 12 ? 0.6 : 0.3, 0.035); }
      if (i === 8) ch.slice(1).forEach(n => I.brass(n + 12, t, 0.8, 0.018));
    } },
    cyber: { bpm: 100, prog: [C.Am, C.F, C.C, C.G], step(i, t, ch, s) {
      if (i % 4 === 0) I.kick(t, 0.25);
      if (i === 4 || i === 12) I.snare(t, 0.07);
      if (i % 2 === 1) I.hat(t, 0.02);
      I.synbass(ch[0] - 12 + (i % 8 === 6 ? 12 : 0), t, 0.13, i % 2 ? 0.03 : 0.045);
      if (i % 2 === 0) I.lead(chordTones(ch, 1)[(i / 2) % 4] + 12, t, 0.12, 0.016);
    } },
    school: { bpm: 104, prog: [C.C, C.F, C.G, C.C], step(i, t, ch, s) {
      if ([0, 3, 6, 8, 11, 14].includes(i)) ch.forEach((n, k) => I.pluck(n + 12, t + k * 0.012, 0.35, 0.03));   // Ukulele schlagen
      if (i % 4 === 0 && Math.random() < 0.7) { s.m = melNote(ch, 2, s.m); I.xylo(s.m, t, 0.4, 0.06); }
      if (i === 0) I.bass(ch[0] - 12, t, 1.2, 0.07);
    } },
    zombie: { bpm: 76, prog: [C.Am, C.Fm, C.Am, C.Bdim], step(i, t, ch, s) {
      if (i === 0) { I.strings(ch[0], t, 3.2, 0.025); I.strings(ch[0] + 6, t + 1.6, 1.6, 0.015); }
      if (i === 0) I.kick(t, 0.25);
      if (i === 9) I.snare(t, 0.05);   // schleifender Beat (verschleppt)
      if ([2, 6, 10, 14].includes(i) && Math.random() < 0.7) I.piano(pick(chordTones(ch, 1)) + 12, t, 1.2, 0.045);
    } }
  };
  // Shop-Pakete nutzen ein passendes Thema
  const ALIAS = { piano: 'classic', marimba: 'xylo', comic: 'candy', laser: 'space', crystal: 'bells' };

  const GAME_SCREENS = ['balloon', 'reaction', 'rhythm', 'race', 'speed', 'words', 'lesson', 'orbit', 'setup'];
  let timer = null, cur = null, step = 0, nextT = 0, state = {}, started = false;
  function packId() {
    const st = Settings.get();
    const id = st.sfxPack;
    const ok = P[id] && (typeof Achievements === 'undefined' || Achievements.isUnlocked('sound', id)) && (typeof Shop === 'undefined' || Shop.ownsRef('sound', id));
    return ok ? id : 'classic';
  }
  function wanted() {
    const mode = Settings.get().bgm || 'off';
    if (mode === 'off' || !started) return null;
    const scr = document.body.dataset.screen || '';
    if (scr === 'rhythm' || scr === 'orbit') return null;   // eigene Musik
    if (scr === 'speed' && document.getElementById('screen-speed').classList.contains('exam')) return null;   // Prüfung: Ruhe
    if (mode === 'menu' && GAME_SCREENS.includes(scr) && scr !== 'setup') return null;
    if (Sound.soloTag && Sound.soloTag()) return null;   // beim Probehören still
    const id = packId();
    return THEMES[id] ? id : (THEMES[ALIAS[id]] ? ALIAS[id] : 'classic');
  }
  function tick() {
    const ac = Sound.audio(); if (!ac) return;
    const w = wanted();
    if (w !== cur) {
      if (bus) { const old = bus; old.gain.setTargetAtTime(0, ac.currentTime, 0.25); setTimeout(() => { try { old.disconnect(); } catch (e) {} }, 1500); bus = null; }
      cur = w;
      if (cur) { bus = ac.createGain(); bus.gain.value = 0; bus.connect(Sound.musicOut()); bus.gain.setTargetAtTime(0.55, ac.currentTime + 0.05, 0.6); step = 0; state = { bar: 0 }; nextT = ac.currentTime + 0.15; }
    }
    if (!cur || ac.state !== 'running') return;
    const th = THEMES[cur], spb16 = 60 / th.bpm / 4;
    if (nextT < ac.currentTime - 0.5) nextT = ac.currentTime + 0.05;   // nach Pause wieder einsteigen
    while (nextT < ac.currentTime + 0.3) {
      const i = step % 16, bar = Math.floor(step / 16);
      state.bar = bar;
      const ch = th.prog[bar % th.prog.length];
      try { th.step(i, nextT, ch, state); } catch (e) {}
      step++; nextT += spb16;
    }
  }
  function startEngine() {
    if (started) return;
    started = true;
    timer = setInterval(tick, 100);
  }
  // Browser erlauben Ton erst nach der ersten Benutzer-Aktion
  ['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, startEngine, { once: true, capture: true }));
  // Einstellung: aus / im Menü / überall
  setTimeout(() => {
    const box = document.getElementById('set-bgm'); if (!box) return;
    const sync = () => box.querySelectorAll('input').forEach(i => { i.checked = i.value === (Settings.get().bgm || 'off'); });
    sync();
    box.querySelectorAll('input').forEach(i => i.addEventListener('change', () => { Settings.set({ bgm: i.value }); startEngine(); tick(); }));
  });
  window.Music = { THEMES, now: () => cur, refresh: tick };
})();
