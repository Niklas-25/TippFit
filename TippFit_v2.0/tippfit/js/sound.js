// =====================================================================
// TON: zwei getrennte Lautstärken
//  - Musik   (Lieder im Takt-Tasten-Spiel)
//  - Effekte (Platzen, Fehler-Ton, Klicks)
// Alles wird im Browser erzeugt. Einzige Ausnahme (v2.9): die Instrumenten-Töne
// für die Lieder mit Original-Vorlage in Takt-Tasten (js/orchestra.js, js/klang/).
// =====================================================================
const Sound = (() => {
  let ctx = null, musicBus = null, sfxBus = null, held = false, checking = false;
  // „Solo“: Probehören und Ton-Prüfung laufen über einen eigenen Kanal, der sich sofort stoppen lässt
  let solo = null, route = null;

  function audio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      musicBus = ctx.createGain();
      sfxBus = ctx.createGain();
      musicBus.connect(ctx.destination);
      sfxBus.connect(ctx.destination);
      applyVolumes();
    }
    if (ctx.state === 'suspended' && !held) ctx.resume();
    return ctx;
  }

  function applyVolumes() {
    if (!ctx) return;
    const s = Settings.get();
    // quadratisch, damit der Regler sich natürlicher anfühlt
    musicBus.gain.value = Math.pow(s.music / 100, 2) * 0.9;
    sfxBus.gain.value = Math.pow(s.sfx / 100, 2) * 1.0;
  }

  // Ein Ton auf dem gewählten Kanal. at = Startzeit (AudioContext-Zeit), sonst sofort
  function tone({ freq, dur, type = 'sine', vol = 0.2, slideTo, bus = 'sfx', at, attack = 0.005, dest, lp, q = 1, detune = 0 }) {
    const ac = audio();
    if (!ac) return;
    const t = at !== undefined ? at : ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    if (detune) osc.detune.setValueAtTime(detune, t);
    let src = osc;
    if (lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; f.Q.value = q; osc.connect(f); src = f; }
    src.connect(gain).connect(dest || (bus === 'music' ? musicBus : (route || sfxBus)));
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  // kurzes Rauschen (für Schlagzeug-Klick)
  function noise({ dur = 0.05, vol = 0.1, bus = 'music', at, highpass = 6000, lowpass, band, q = 1, dest }) {
    const ac = audio();
    if (!ac) return;
    const t = at !== undefined ? at : ac.currentTime;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = band ? 'bandpass' : lowpass ? 'lowpass' : 'highpass';
    filter.frequency.value = band || lowpass || highpass;
    if (band) filter.Q.value = q;
    const gain = ac.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(dest || (bus === 'music' ? musicBus : (route || sfxBus)));
    src.start(t);
  }

  // ---------- Soundpakete (Effekte) ----------
  const PENTA = [523.3, 587.3, 659.3, 784, 880, 1046.5, 1174.7];
  const T = (o) => tone(o);
  const later = (ms, fn) => {
    const r = route, so = solo;
    const id = setTimeout(() => { const prev = route; route = r; try { fn(); } finally { route = prev; } }, ms);
    if (so && r === so.bus) so.timers.push(id);
    return id;
  };
  function startSolo(tag) {
    stopSolo();
    const ac = audio(); if (!ac) return null;
    const g = ac.createGain(); g.connect(sfxBus);
    solo = { bus: g, timers: [], tag };
    return solo;
  }
  function stopSolo() {
    if (!solo) return;
    solo.timers.forEach(clearTimeout);
    try { solo.bus.disconnect(); } catch (e) {}
    if (solo.onStop) solo.onStop();
    solo = null;
  }
  // fn im Solo-Kanal ausführen (alle Töne darin lassen sich mit stopSolo abbrechen)
  function inSolo(so, fn) { const prev = route; route = so.bus; try { fn(); } finally { route = prev; } }
  const PACKS = {
    classic: { name: 'Klassik',
      pop: () => T({ freq: 900, dur: 0.1, type: 'triangle', vol: 0.3, slideTo: 300 }),
      click: () => T({ freq: 1300, dur: 0.035, type: 'square', vol: 0.05 }),
      hit: () => T({ freq: 1500, dur: 0.06, type: 'triangle', vol: 0.18 }),
      error: () => T({ freq: 150, dur: 0.16, type: 'sawtooth', vol: 0.12 }),
      lose: () => T({ freq: 420, dur: 0.4, type: 'sine', vol: 0.25, slideTo: 120 }),
      level: () => { T({ freq: 600, dur: 0.14, type: 'triangle', vol: 0.22 }); later(120, () => T({ freq: 900, dur: 0.2, type: 'triangle', vol: 0.22 })); },
      fanfare: () => [523, 659, 784, 1047].forEach((f, i) => later(i * 110, () => T({ freq: f, dur: 0.22, type: 'triangle', vol: 0.2 }))) },
    bubble: { name: 'Blubb',
      pop: () => T({ freq: 300, dur: 0.12, type: 'sine', vol: 0.4, slideTo: 1200 }),
      click: () => T({ freq: 800, dur: 0.04, type: 'sine', vol: 0.12, slideTo: 1100 }),
      hit: () => T({ freq: 500, dur: 0.08, type: 'sine', vol: 0.3, slideTo: 1000 }),
      error: () => T({ freq: 260, dur: 0.2, type: 'sine', vol: 0.3, slideTo: 90 }),
      lose: () => T({ freq: 700, dur: 0.5, type: 'sine', vol: 0.3, slideTo: 80 }),
      level: () => [400, 600, 900].forEach((f, i) => later(i * 90, () => T({ freq: f, dur: 0.12, type: 'sine', vol: 0.3, slideTo: f * 1.6 }))),
      fanfare: () => [300, 450, 600, 900, 1200].forEach((f, i) => later(i * 90, () => T({ freq: f, dur: 0.15, type: 'sine', vol: 0.3, slideTo: f * 1.5 }))) },
    retro: { name: 'Retro 8-Bit',
      pop: () => { T({ freq: 660, dur: 0.05, type: 'square', vol: 0.12 }); later(50, () => T({ freq: 990, dur: 0.07, type: 'square', vol: 0.12 })); },
      click: () => T({ freq: 1760, dur: 0.02, type: 'square', vol: 0.05 }),
      hit: () => T({ freq: 1320, dur: 0.05, type: 'square', vol: 0.1 }),
      error: () => T({ freq: 110, dur: 0.15, type: 'square', vol: 0.12 }),
      lose: () => [440, 330, 220].forEach((f, i) => later(i * 110, () => T({ freq: f, dur: 0.1, type: 'square', vol: 0.12 }))),
      level: () => [523, 659, 784, 1047].forEach((f, i) => later(i * 70, () => T({ freq: f, dur: 0.07, type: 'square', vol: 0.11 }))),
      fanfare: () => [523, 523, 523, 784, 659, 1047].forEach((f, i) => later(i * 100, () => T({ freq: f, dur: 0.09, type: 'square', vol: 0.11 }))) },
    xylo: { name: 'Xylofon',
      pop: () => T({ freq: randomItem(PENTA), dur: 0.35, type: 'triangle', vol: 0.35 }),
      click: () => T({ freq: randomItem(PENTA) * 2, dur: 0.08, type: 'triangle', vol: 0.08 }),
      hit: () => T({ freq: randomItem(PENTA), dur: 0.25, type: 'triangle', vol: 0.3 }),
      error: () => T({ freq: 164.8, dur: 0.3, type: 'triangle', vol: 0.3 }),
      lose: () => [392, 330, 262].forEach((f, i) => later(i * 140, () => T({ freq: f, dur: 0.3, type: 'triangle', vol: 0.3 }))),
      level: () => PENTA.slice(0, 5).forEach((f, i) => later(i * 70, () => T({ freq: f, dur: 0.3, type: 'triangle', vol: 0.3 }))),
      fanfare: () => PENTA.forEach((f, i) => later(i * 80, () => T({ freq: f, dur: 0.35, type: 'triangle', vol: 0.3 }))) },
    drum: { name: 'Trommel',
      pop: () => { T({ freq: 160, dur: 0.15, type: 'sine', vol: 0.6, slideTo: 50 }); noise({ dur: 0.05, vol: 0.15, bus: 'sfx', highpass: 3000 }); },
      click: () => noise({ dur: 0.02, vol: 0.08, bus: 'sfx', highpass: 7000 }),
      hit: () => noise({ dur: 0.06, vol: 0.2, bus: 'sfx', highpass: 2000 }),
      error: () => T({ freq: 90, dur: 0.2, type: 'sine', vol: 0.5, slideTo: 60 }),
      lose: () => [0, 150].forEach(d => later(d, () => T({ freq: 120, dur: 0.25, type: 'sine', vol: 0.6, slideTo: 40 }))),
      level: () => [0, 70, 140, 210, 300].forEach((d, i) => later(d, () => noise({ dur: 0.05, vol: 0.12 + i * 0.03, bus: 'sfx', highpass: 1500 }))),
      fanfare: () => [0, 100, 200, 300, 400, 600].forEach((d, i) => later(d, () => { noise({ dur: 0.06, vol: 0.15, bus: 'sfx', highpass: 1500 }); if (i % 2 === 0) T({ freq: 140, dur: 0.15, type: 'sine', vol: 0.5, slideTo: 50 }); })) },
    space: { name: 'Weltraum',
      pop: () => T({ freq: 1400, dur: 0.15, type: 'sawtooth', vol: 0.08, slideTo: 200 }),
      click: () => T({ freq: 2400, dur: 0.03, type: 'sine', vol: 0.06, slideTo: 1800 }),
      hit: () => T({ freq: 2000, dur: 0.08, type: 'sawtooth', vol: 0.06, slideTo: 700 }),
      error: () => T({ freq: 120, dur: 0.25, type: 'sawtooth', vol: 0.08, slideTo: 60 }),
      lose: () => T({ freq: 900, dur: 0.7, type: 'sawtooth', vol: 0.08, slideTo: 40 }),
      level: () => T({ freq: 300, dur: 0.4, type: 'sawtooth', vol: 0.08, slideTo: 1800 }),
      fanfare: () => [0, 150, 300].forEach((d, i) => later(d, () => T({ freq: 400 * (i + 1), dur: 0.35, type: 'sawtooth', vol: 0.07, slideTo: 1600 * (i + 1) }))) },
    bells: { name: 'Glocken',
      pop: () => { T({ freq: 1046.5, dur: 0.6, type: 'sine', vol: 0.25 }); T({ freq: 2093, dur: 0.4, type: 'sine', vol: 0.08 }); },
      click: () => T({ freq: 2637, dur: 0.12, type: 'sine', vol: 0.05 }),
      hit: () => { T({ freq: 1318.5, dur: 0.5, type: 'sine', vol: 0.22 }); T({ freq: 2637, dur: 0.3, type: 'sine', vol: 0.06 }); },
      error: () => T({ freq: 196, dur: 0.5, type: 'sine', vol: 0.3 }),
      lose: () => [784, 659, 523].forEach((f, i) => later(i * 180, () => T({ freq: f, dur: 0.6, type: 'sine', vol: 0.2 }))),
      level: () => [1046.5, 1318.5, 1568].forEach((f, i) => later(i * 120, () => T({ freq: f, dur: 0.7, type: 'sine', vol: 0.2 }))),
      fanfare: () => [1046.5, 1318.5, 1568, 2093].forEach((f, i) => later(i * 150, () => T({ freq: f, dur: 0.9, type: 'sine', vol: 0.2 }))) },
    nature: { name: 'Natur',
      // Vogelzwitschern und Wassertropfen
      pop: () => T({ freq: 900, dur: 0.12, type: 'sine', vol: 0.25, slideTo: 2200 }),
      click: () => T({ freq: 1800, dur: 0.04, type: 'sine', vol: 0.06, slideTo: 2400 }),
      hit: () => [0, 60].forEach(d => later(d, () => T({ freq: 2600, dur: 0.06, type: 'sine', vol: 0.12, slideTo: 3400 }))),
      error: () => noise({ dur: 0.18, vol: 0.12, bus: 'sfx', highpass: 400 }),
      lose: () => T({ freq: 600, dur: 0.5, type: 'sine', vol: 0.2, slideTo: 200 }),
      level: () => [0, 90, 180, 270].forEach((d, i) => later(d, () => T({ freq: 2200 + i * 300, dur: 0.07, type: 'sine', vol: 0.12, slideTo: 3200 + i * 300 }))),
      fanfare: () => [0, 80, 160, 300, 380, 460, 600].forEach((d, i) => later(d, () => T({ freq: 2400 + (i % 3) * 400, dur: 0.08, type: 'sine', vol: 0.12, slideTo: 3600 }))) },
    silver: { name: 'Silber-Harfe',
      pop: () => T({ freq: randomItem(PENTA) * 2, dur: 0.5, type: 'sine', vol: 0.2 }),
      click: () => T({ freq: 1760, dur: 0.06, type: 'sine', vol: 0.05 }),
      hit: () => T({ freq: randomItem(PENTA) * 2, dur: 0.4, type: 'sine', vol: 0.18 }),
      error: () => T({ freq: 220, dur: 0.3, type: 'sine', vol: 0.22 }),
      lose: () => [659, 587, 523, 440].forEach((f, i) => later(i * 110, () => T({ freq: f, dur: 0.4, type: 'sine', vol: 0.18 }))),
      level: () => PENTA.forEach((f, i) => later(i * 45, () => T({ freq: f * 2, dur: 0.4, type: 'sine', vol: 0.15 }))),
      fanfare: () => PENTA.concat(PENTA.map(f => f * 2)).forEach((f, i) => later(i * 40, () => T({ freq: f * 2, dur: 0.5, type: 'sine', vol: 0.12 }))) },
    wald: { name: 'Wald',
      // Holz-Klopfen (Specht), Kuckuck, Rascheln
      pop: () => T({ freq: 700, dur: 0.06, type: 'square', vol: 0.08, slideTo: 500 }),
      click: () => T({ freq: 900, dur: 0.03, type: 'square', vol: 0.04 }),
      hit: () => [0, 55].forEach(d => later(d, () => T({ freq: 820, dur: 0.04, type: 'square', vol: 0.07, slideTo: 600 }))),
      error: () => noise({ dur: 0.25, vol: 0.14, bus: 'sfx', highpass: 1200 }),
      lose: () => [[784, 0], [622, 260]].forEach(([f, d]) => later(d, () => T({ freq: f, dur: 0.3, type: 'sine', vol: 0.25 }))),
      level: () => [0, 50, 100, 150, 200].forEach(d => later(d, () => T({ freq: 820, dur: 0.035, type: 'square', vol: 0.07 }))),
      fanfare: () => [[784, 0], [622, 260], [784, 600], [622, 860]].forEach(([f, d]) => later(d, () => T({ freq: f, dur: 0.3, type: 'sine', vol: 0.25 }))),
      gameover: () => [[784, 0], [622, 300], [523, 650]].forEach(([f, d]) => later(d, () => T({ freq: f, dur: 0.5, type: 'sine', vol: 0.25 }))) },
    candy: { name: 'Süßigkeiten',
      // helles „Plopp“ und Glitzer
      pop: () => T({ freq: 500, dur: 0.12, type: 'sine', vol: 0.3, slideTo: 1400 }),
      click: () => T({ freq: 2200, dur: 0.05, type: 'sine', vol: 0.05 }),
      hit: () => [1568, 2093].forEach((f, i) => later(i * 45, () => T({ freq: f, dur: 0.12, type: 'sine', vol: 0.12 }))),
      error: () => T({ freq: 300, dur: 0.25, type: 'triangle', vol: 0.2, slideTo: 200 }),
      lose: () => T({ freq: 900, dur: 0.45, type: 'triangle', vol: 0.18, slideTo: 250 }),
      level: () => [1047, 1319, 1568, 2093].forEach((f, i) => later(i * 60, () => T({ freq: f, dur: 0.15, type: 'sine', vol: 0.12 }))),
      fanfare: () => [1047, 1319, 1568, 2093, 2637].forEach((f, i) => later(i * 70, () => T({ freq: f, dur: 0.2, type: 'sine', vol: 0.12 }))),
      gameover: () => [784, 698, 622, 523].forEach((f, i) => later(i * 160, () => T({ freq: f, dur: 0.3, type: 'triangle', vol: 0.18, slideTo: f * 0.94 }))) },
    vulkan: { name: 'Vulkan',
      // Blubbern, Zischen, Grollen
      pop: () => { T({ freq: 120, dur: 0.18, type: 'sine', vol: 0.5, slideTo: 260 }); noise({ dur: 0.1, vol: 0.06, bus: 'sfx', highpass: 4000 }); },
      click: () => T({ freq: 200, dur: 0.05, type: 'sine', vol: 0.15, slideTo: 300 }),
      hit: () => T({ freq: 160, dur: 0.12, type: 'sine', vol: 0.45, slideTo: 340 }),
      error: () => noise({ dur: 0.3, vol: 0.12, bus: 'sfx', highpass: 3000 }),
      lose: () => noise({ dur: 0.7, vol: 0.5, bus: 'sfx', lowpass: 180 }),
      level: () => [0, 90, 180].forEach((d, i) => later(d, () => T({ freq: 140 + i * 60, dur: 0.18, type: 'sine', vol: 0.4, slideTo: 300 + i * 80 }))),
      fanfare: () => { noise({ dur: 1.0, vol: 0.4, bus: 'sfx', lowpass: 200 }); [0, 120, 240, 360].forEach((d, i) => later(d + 300, () => T({ freq: 200 + i * 80, dur: 0.2, type: 'sine', vol: 0.35, slideTo: 500 + i * 80 }))); },
      gameover: () => { noise({ dur: 1.6, vol: 0.6, bus: 'sfx', lowpass: 140 }); T({ freq: 90, dur: 1.4, type: 'sine', vol: 0.4, slideTo: 40 }); } },
    gold: { name: 'Gold-Fanfare',
      pop: () => [523, 659, 784].forEach(f => T({ freq: f, dur: 0.18, type: 'triangle', vol: 0.12 })),
      click: () => T({ freq: 1568, dur: 0.05, type: 'triangle', vol: 0.08 }),
      hit: () => [784, 988].forEach(f => T({ freq: f, dur: 0.12, type: 'triangle', vol: 0.12 })),
      error: () => T({ freq: 233, dur: 0.18, type: 'triangle', vol: 0.2 }),
      lose: () => [392, 370, 349, 330].forEach((f, i) => later(i * 150, () => T({ freq: f, dur: 0.2, type: 'triangle', vol: 0.2 }))),
      level: () => [523, 659, 784, 1047].forEach((f, i) => later(i * 90, () => [f, f * 1.25].forEach(g => T({ freq: g, dur: 0.2, type: 'triangle', vol: 0.12 })))),
      fanfare: () => [[523, 0], [523, 120], [523, 240], [698, 360], [880, 600], [1047, 800]].forEach(([f, d]) => later(d, () => [f, f * 1.26, f * 1.5].forEach(g => T({ freq: g, dur: 0.3, type: 'triangle', vol: 0.1 })))) },
    // ----- Soundpakete aus dem Münz-Shop -----
    piano: { name: 'Klavier',
      pop: () => { const f = randomItem(PENTA) / 2; T({ freq: f, dur: 0.5, type: 'triangle', vol: 0.3, attack: 0.002 }); T({ freq: f * 2, dur: 0.3, type: 'sine', vol: 0.08, attack: 0.002 }); },
      click: () => T({ freq: 1046.5, dur: 0.08, type: 'triangle', vol: 0.06, attack: 0.002 }),
      hit: () => T({ freq: randomItem(PENTA), dur: 0.4, type: 'triangle', vol: 0.25, attack: 0.002 }),
      error: () => [138.6, 146.8].forEach(f => T({ freq: f, dur: 0.35, type: 'triangle', vol: 0.2, attack: 0.002 })),
      lose: () => [392, 349, 311, 262].forEach((f, i) => later(i * 150, () => T({ freq: f, dur: 0.4, type: 'triangle', vol: 0.25 }))),
      level: () => [262, 330, 392, 523].forEach((f, i) => later(i * 90, () => T({ freq: f, dur: 0.45, type: 'triangle', vol: 0.25 }))),
      fanfare: () => [[262, 330, 392], [349, 440, 523], [392, 494, 587], [523, 659, 784]].forEach((ch, i) => later(i * 220, () => ch.forEach(f => T({ freq: f, dur: 0.6, type: 'triangle', vol: 0.14 })))),
      gameover: () => [[392, 0], [370, 260], [349, 520], [330, 780]].forEach(([f, d], i) => later(d, () => T({ freq: f, dur: i === 3 ? 1.2 : 0.35, type: 'triangle', vol: 0.25 }))) },
    marimba: { name: 'Marimba',
      pop: () => { const f = randomItem(PENTA) / 2; T({ freq: f, dur: 0.25, type: 'sine', vol: 0.45, attack: 0.001 }); T({ freq: f * 4, dur: 0.05, type: 'sine', vol: 0.08, attack: 0.001 }); },
      click: () => T({ freq: 880, dur: 0.06, type: 'sine', vol: 0.12, attack: 0.001 }),
      hit: () => T({ freq: randomItem(PENTA) / 2, dur: 0.2, type: 'sine', vol: 0.4, attack: 0.001 }),
      error: () => T({ freq: 110, dur: 0.3, type: 'sine', vol: 0.5, attack: 0.001 }),
      lose: () => [330, 294, 262, 220].forEach((f, i) => later(i * 120, () => T({ freq: f, dur: 0.25, type: 'sine', vol: 0.4 }))),
      level: () => PENTA.slice(0, 5).forEach((f, i) => later(i * 60, () => T({ freq: f / 2, dur: 0.2, type: 'sine', vol: 0.4, attack: 0.001 }))),
      fanfare: () => PENTA.concat(PENTA.slice().reverse()).forEach((f, i) => later(i * 55, () => T({ freq: f / 2, dur: 0.2, type: 'sine', vol: 0.35, attack: 0.001 }))) },
    comic: { name: 'Comic',
      pop: () => T({ freq: 200, dur: 0.25, type: 'sine', vol: 0.4, slideTo: 900 }),
      click: () => T({ freq: 1200, dur: 0.04, type: 'sine', vol: 0.08, slideTo: 1800 }),
      hit: () => T({ freq: 600, dur: 0.1, type: 'square', vol: 0.06, slideTo: 1200 }),
      error: () => T({ freq: 400, dur: 0.35, type: 'sawtooth', vol: 0.08, slideTo: 100 }),
      lose: () => [0, 180, 360].forEach((d, i) => later(d, () => T({ freq: 500 - i * 100, dur: 0.18, type: 'square', vol: 0.06, slideTo: 300 - i * 80 }))),
      level: () => [0, 130].forEach((d, i) => later(d, () => T({ freq: 300 + i * 300, dur: 0.15, type: 'sine', vol: 0.35, slideTo: 1200 + i * 400 }))),
      fanfare: () => [0, 120, 240, 360, 480].forEach((d, i) => later(d, () => T({ freq: 250 + i * 120, dur: 0.12, type: 'sine', vol: 0.35, slideTo: 1000 + i * 200 }))),
      gameover: () => { T({ freq: 600, dur: 1.2, type: 'sawtooth', vol: 0.07, slideTo: 60 }); later(1200, () => T({ freq: 90, dur: 0.3, type: 'sine', vol: 0.5, slideTo: 50 })); } },
    laser: { name: 'Laser',
      pop: () => T({ freq: 2000, dur: 0.15, type: 'square', vol: 0.06, slideTo: 150 }),
      click: () => T({ freq: 3000, dur: 0.03, type: 'square', vol: 0.03, slideTo: 1500 }),
      hit: () => T({ freq: 2500, dur: 0.1, type: 'sawtooth', vol: 0.06, slideTo: 400 }),
      error: () => T({ freq: 80, dur: 0.25, type: 'square', vol: 0.08, slideTo: 40 }),
      lose: () => [0, 120, 240].forEach(d => later(d, () => T({ freq: 1500, dur: 0.12, type: 'square', vol: 0.05, slideTo: 100 }))),
      level: () => T({ freq: 150, dur: 0.35, type: 'square', vol: 0.06, slideTo: 3000 }),
      fanfare: () => [0, 100, 200, 300, 400, 500].forEach((d, i) => later(d, () => T({ freq: 3000 - i * 200, dur: 0.1, type: 'square', vol: 0.05, slideTo: 200 }))),
      gameover: () => { T({ freq: 3000, dur: 1.5, type: 'sawtooth', vol: 0.06, slideTo: 30 }); noise({ dur: 0.8, vol: 0.3, bus: 'sfx', lowpass: 300 }); } },
    crystal: { name: 'Kristall',
      pop: () => { const f = randomItem(PENTA) * 2; [1, 2.76, 5.4].forEach((m, i) => T({ freq: f * m, dur: 0.8 - i * 0.2, type: 'sine', vol: 0.12 / (i + 1), attack: 0.001 })); },
      click: () => T({ freq: 4186, dur: 0.1, type: 'sine', vol: 0.04 }),
      hit: () => { const f = randomItem(PENTA) * 2; [1, 2.76].forEach((m, i) => T({ freq: f * m, dur: 0.6, type: 'sine', vol: 0.1 / (i + 1), attack: 0.001 })); },
      error: () => [220, 233].forEach(f => T({ freq: f, dur: 0.5, type: 'sine', vol: 0.18 })),
      lose: () => [1568, 1319, 1047, 784].forEach((f, i) => later(i * 140, () => T({ freq: f, dur: 0.8, type: 'sine', vol: 0.12 }))),
      level: () => PENTA.map(f => f * 2).forEach((f, i) => later(i * 50, () => [1, 2.76].forEach(m => T({ freq: f * m, dur: 0.7, type: 'sine', vol: 0.06 })))),
      fanfare: () => PENTA.concat(PENTA.map(f => f * 2)).map(f => f * 2).forEach((f, i) => later(i * 60, () => [1, 2.76].forEach(m => T({ freq: f * m, dur: 0.9, type: 'sine', vol: 0.05 })))) }
  };

  // „Verloren“-Ton: eigener Ton pro Soundpaket (sonst eine absteigende Tonfolge im Stil des Pakets)
  function gameoverOf(p) {
    if (p.gameover) return p.gameover;
    return () => { p.lose(); later(450, () => [523, 466, 415, 349].forEach((f, i) => later(i * 170, () => T({ freq: f, dur: i === 3 ? 0.7 : 0.22, type: 'triangle', vol: 0.18 })))); };
  }

  // Donner (für den Gewitter-Hintergrund)
  function thunder() {
    noise({ dur: 0.12, vol: 0.5, bus: 'sfx', highpass: 1500 });
    later(120, () => noise({ dur: 1.8, vol: 0.9, bus: 'sfx', lowpass: 120 }));
    later(400, () => noise({ dur: 1.2, vol: 0.5, bus: 'sfx', lowpass: 90 }));
  }

  function pack() {
    const id = Settings.get().sfxPack;
    if (PACKS[id] && (typeof Achievements === 'undefined' || Achievements.isUnlocked('sound', id)) &&
        (typeof Shop === 'undefined' || Shop.ownsRef('sound', id))) return PACKS[id];
    return PACKS.classic;
  }

  return {
    audio, tone, noise, applyVolumes, later, musicOut: () => { audio(); return musicBus; },
    // Pause: Audio-Uhr komplett anhalten (Musik und Spielzeit stehen still)
    // Kein Ton-Gerät: In manchen Browsern läuft die Ton-Uhr dann nie los. Die Takt-Spiele brauchen sie als Zeitgeber –
    // also nach 2 Sekunden auf die normale Uhr wechseln und Bescheid sagen.
    ensureClock() {
      const ac = audio(); if (!ac || ac.tfClock || checking) return;
      checking = true;
      const t0 = ac.currentTime; let n = 0;
      const look = setInterval(() => {
        if (ac.currentTime > t0 + 0.02) { clearInterval(look); checking = false; return; }
        if (held) return;
        if (ac.state === 'suspended') ac.resume();
        if (++n < 8) return;
        clearInterval(look); checking = false;
        let base = t0, from = performance.now();
        ac.tfClock = { stop() { if (from !== null) { base += (performance.now() - from) / 1000; from = null; } }, go() { if (from === null) from = performance.now(); } };
        Object.defineProperty(ac, 'currentTime', { configurable: true, get: () => base + (from === null ? 0 : (performance.now() - from) / 1000) });
        if (typeof App !== 'undefined' && App.toast) App.toast('🔇 Kein Ton-Gerät gefunden. Das Spiel läuft ohne Musik weiter.');
      }, 250);
    },
    hold() { held = true; if (ctx && ctx.tfClock) ctx.tfClock.stop(); if (ctx) return ctx.suspend(); return Promise.resolve(); },
    release() { held = false; if (ctx && ctx.tfClock) ctx.tfClock.go(); if (ctx) return ctx.resume(); return Promise.resolve(); },
    isHeld() { return held; },
    // eigener Kanal für ein Lied (kann man komplett stummschalten/stoppen)
    songChannel() { const ac = audio(); if (!ac) return null; const g = ac.createGain(); g.connect(musicBus); return g; },
    now() { const ac = audio(); return ac ? ac.currentTime : 0; },
    pop()   { pack().pop(); },
    click() { pack().click(); },
    hit()   { pack().hit(); },
    error() { pack().error(); },
    lose()  { pack().lose(); },
    gameover() { gameoverOf(pack())(); },
    thunder,
    level() { pack().level(); },
    fanfare() { pack().fanfare(); },
    // Probehören: ein zweiter Klick auf dasselbe stoppt, ein anderes Probehören beendet das alte
    preview(id) {
      if (solo && solo.tag === 'pack:' + id) { stopSolo(); return false; }
      const so = startSolo('pack:' + id); if (!so) return false;
      const p = PACKS[id] || PACKS.classic;
      inSolo(so, () => { p.pop(); later(250, () => p.hit()); later(500, () => p.error()); later(800, () => p.level()); later(1500, () => gameoverOf(p)()); });
      so.timers.push(setTimeout(() => { if (solo === so) stopSolo(); }, 4200));
      return true;
    },
    startSolo, stopSolo, inSolo, soloTag: () => solo && solo.tag,
    PACKS: () => PACKS,
    testMusic() {
      const ac = audio(); if (!ac) return;
      const t = ac.currentTime + 0.05;
      [261.6, 329.6, 392, 523.3].forEach((f, i) => tone({ freq: f, dur: 0.35, type: 'triangle', vol: 0.25, bus: 'music', at: t + i * 0.18 }));
    }
  };
})();
