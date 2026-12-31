// =====================================================================
// MÜNZEN UND SHOP
// Münzen gibt es für gutes Üben – in allen Spielen gleich schwer:
//   pro Runde: richtige Anschläge × Genauigkeits-Faktor ÷ 300
//   (Blitz-Reaktion: jeder Treffer zählt 4-fach, weil es pro Minute weniger Buchstaben sind)
//   + 1 Münze für jeden neuen persönlichen Rekord
//   + 1 Münze für jeden Erfolg
//   + 2 Münzen für jeden Tag mit mindestens 20 Minuten Übung
// Unter 80 % Genauigkeit gibt es keine Münzen – wildes Drauflostippen lohnt sich nicht.
// Der Kontostand wird immer aus dem Verlauf berechnet (dadurch auch beim Sichern/Laden korrekt).
// Lehrkräfte können Preise und Regeln hier anpassen.
// =====================================================================

const Shop = (() => {
  const $ = id => document.getElementById(id);
  const COIN_KEYS = 300, DAY_BONUS = 2, DAY_MINUTES = 20;
  // Ausgleich, damit eine Minute Üben überall ungefähr gleich viel bringt (gemessen: 0,3 bis 0,4 Münzen je Minute)
  const MODE_FACTOR = { reaction: 2, orbit: 1.4, rhythm: 1.3, lesson: 1.3, weak: 1.3 };
  const LESSON_FIRST = 3;   // jede Lektion, die zum ersten Mal geschafft ist

  // ---------- Artikel ----------
  const AVATAR_LIST = ['🦊', '🐼', '🐸', '🐱', '🐶', '🐧', '🦁', '🐯', '🐨', '🐵', '🦉', '🐢', '🦄', '🐙', '🐝', '🦋', '🐳', '🦩',
    '🐲', '🦖', '🚀', '🤖', '👽', '🦅', '🌋', '🧙', '🍭', '🦸', '👑', '💎', '🏆', '🌈'];
  const AVATAR_PRICES = [0, 0, 0, 5, 10, 15, 20, 25, 30, 35, 40, 50, 60, 70, 80, 90, 100, 110, 125, 140, 155, 170, 185, 200, 220, 240, 260, 280, 300, 350, 400, 500];
  const ITEMS = [
    ...AVATAR_LIST.map((a, i) => ({ id: 'av-' + i, type: 'avatar', ref: a, label: a, price: AVATAR_PRICES[i] ?? 500 })),
    // Designs (ganze App)
    { id: 'th-sakura', type: 'theme', ref: 'sakura', label: '🌸 Kirschblüte', price: 40, swatch: ['#ff8fb8', '#ffd6e6'] },
    { id: 'th-desert', type: 'theme', ref: 'desert', label: '🏜️ Wüste', price: 50, swatch: ['#d9822b', '#f4d9a8'] },
    { id: 'th-galaxy', type: 'theme', ref: 'galaxy', label: '🌌 Galaxie', price: 70, swatch: ['#7b5cff', '#120a2e'] },
    { id: 'th-aurora', type: 'theme', ref: 'aurora', label: '🌠 Polarlicht', price: 90, swatch: ['#2de2a6', '#0c1f33'] },
    { id: 'th-arcade', type: 'theme', ref: 'arcade', label: '🕹️ Retro-Arcade', price: 110, swatch: ['#ffe14d', '#1a1033'] },
    { id: 'th-rainbow', type: 'theme', ref: 'rainbow', label: '🌈 Regenbogen', price: 150, swatch: ['#ff5f5f', '#5fa8ff'] },
    { id: 'th-paper', type: 'theme', ref: 'paper', label: '📄 Papierkunst (mit Knister-Klick)', price: 60, swatch: ['#8f7ff0', '#f6f1ea'] },
    { id: 'th-fireice', type: 'theme', ref: 'fireice', label: '🔥 Feuer & Eis', price: 80, swatch: ['#2a8cf0', '#ff5a1f'] },
    { id: 'th-cyber', type: 'theme', ref: 'cyber', label: '🌃 Cyberpunk (Neon-Code)', price: 100, swatch: ['#ff2bd6', '#05040a'] },
    { id: 'th-synthwave', type: 'theme', ref: 'synthwave', label: '🌅 Synthwave (80er)', price: 130, swatch: ['#ff5ec4', '#1a0b2e'] },
    { id: 'th-lab', type: 'theme', ref: 'lab', label: '🧪 Labor (Chemie-Unfall)', price: 90, swatch: ['#39e67a', '#07140f'] },
    { id: 'th-deepsea', type: 'theme', ref: 'deepsea', label: '🪼 Tiefsee (leuchtende Quallen)', price: 120, swatch: ['#1fb8ff', '#021428'] },
    { id: 'th-ghost', type: 'theme', ref: 'ghost', label: '👻 Geisterschloss', price: 140, swatch: ['#a77bff', '#160f24'] },
    { id: 'th-steampunk', type: 'theme', ref: 'steampunk', label: '⚙️ Steampunk (Zahnrad-Fabrik)', price: 180, swatch: ['#d59a3a', '#1e140c'] },
    { id: 'th-knights', type: 'theme', ref: 'knights', label: '🏰 Ritterburg (Ritter-Turnier)', price: 90, swatch: ['#3a6ff7', '#e5484d'] },
    { id: 'th-dino', type: 'theme', ref: 'dino', label: '🦖 Dino-Zeit (mit T-Rex)', price: 120, swatch: ['#5a9a3a', '#ffcf8a'] },
    { id: 'th-citynight', type: 'theme', ref: 'citynight', label: '🌆 Stadt bei Nacht', price: 80, swatch: ['#ffcf6a', '#0a0c1e'] },
    { id: 'th-jprain', type: 'theme', ref: 'jprain', label: '⛩️ Japanischer Regen', price: 80, swatch: ['#d8402a', '#2a333c'] },
    { id: 'th-honey', type: 'theme', ref: 'honey', label: '🐝 Bienengarten (Honig sammeln)', price: 60, swatch: ['#ffd23a', '#c8741a'] },
    { id: 'th-library', type: 'theme', ref: 'library', label: '📚 Bibliothek (fliegende Wörter)', price: 90, swatch: ['#e8b860', '#2c1d10'] },
    { id: 'th-pixelspace', type: 'theme', ref: 'pixelspace', label: '👾 Pixel-Weltraum (eigene Figuren)', price: 100, swatch: ['#7dff6a', '#0a0a1e'] },
    { id: 'th-atlantis', type: 'theme', ref: 'atlantis', label: '🔱 Atlantis (mit Poseidon)', price: 140, swatch: ['#3ad0a8', '#03203a'] },
    { id: 'th-blackhole', type: 'theme', ref: 'blackhole', label: '🕳️ Schwarzes Loch (zieht Wörter an)', price: 220, swatch: ['#ffb347', '#05050a'] },
    { id: 'th-solar', type: 'theme', ref: 'solar', label: '🪐 Sonnensystem (3D, zum Erkunden)', price: 220, swatch: ['#ffb040', '#02030a'] },
    { id: 'th-fluid', type: 'theme', ref: 'fluid', label: '💧 Magic Fluid (Flüssigglas)', price: 200, swatch: ['#8f7cff', '#27c4ff'] },
    { id: 'th-lava', type: 'theme', ref: 'lava', label: '☄️ Lava-Ausbruch (mit Erdbeben)', price: 120, swatch: ['#ff6a1a', '#1a0505'] },
    // Soundeffekte
    { id: 'snd-piano', type: 'sound', ref: 'piano', label: '🎹 Klavier', price: 25 },
    { id: 'snd-marimba', type: 'sound', ref: 'marimba', label: '🪘 Marimba', price: 35 },
    { id: 'snd-comic', type: 'sound', ref: 'comic', label: '🤪 Comic (Boing!)', price: 45 },
    { id: 'snd-laser', type: 'sound', ref: 'laser', label: '🔫 Laser', price: 55 },
    { id: 'snd-crystal', type: 'sound', ref: 'crystal', label: '💠 Kristall', price: 75 },
    { id: 'snd-cyber', type: 'sound', ref: 'cyber', label: '🌃 Cyberpunk', price: 110 },
    { id: 'snd-zombie', type: 'sound', ref: 'zombie', label: '🧟 Zombie / Grusel', price: 140 },
    // Spiel-Hintergründe
    { id: 'sk-balloon-wueste', type: 'skin', game: 'balloon', ref: 'wueste', label: '🏜️ Wüste', price: 35 },
    { id: 'sk-balloon-sakura', type: 'skin', game: 'balloon', ref: 'sakura', label: '🌸 Kirschblüten-Garten', price: 45 },
    { id: 'sk-balloon-mars', type: 'skin', game: 'balloon', ref: 'mars', label: '🔴 Mars – ein anderer Planet', price: 60 },
    { id: 'sk-balloon-polar', type: 'skin', game: 'balloon', ref: 'polar', label: '🌠 Polarlicht', price: 75 },
    { id: 'sk-balloon-galaxie', type: 'skin', game: 'balloon', ref: 'galaxie', label: '🌌 Galaxie', price: 90 },
    { id: 'sk-reaction-wueste', type: 'skin', game: 'reaction', ref: 'wueste', label: '🏜️ Wüste', price: 30 },
    { id: 'sk-reaction-sakura', type: 'skin', game: 'reaction', ref: 'sakura', label: '🌸 Kirschblüte', price: 40 },
    { id: 'sk-reaction-arcade', type: 'skin', game: 'reaction', ref: 'arcade', label: '🕹️ Arcade', price: 55 },
    { id: 'sk-reaction-polar', type: 'skin', game: 'reaction', ref: 'polar', label: '🌠 Polarlicht', price: 65 },
    { id: 'sk-reaction-galaxie', type: 'skin', game: 'reaction', ref: 'galaxie', label: '🌌 Galaxie', price: 80 },
    { id: 'sk-rhythm-galaxie', type: 'skin', game: 'rhythm', ref: 'galaxie', label: '🌌 Galaxie', price: 80 },
    { id: 'sk-rhythm-neonpiano', type: 'skin', game: 'rhythm', ref: 'neonpiano', label: '🌈 Neon-Klavier', price: 110 },
    { id: 'sk-rhythm-synth', type: 'skin', game: 'rhythm', ref: 'synth', label: '🌅 Synthwave', price: 95 },
    { id: 'sk-rhythm-spielzeug', type: 'skin', game: 'rhythm', ref: 'spielzeug', label: '🧸 Spielzeugklaviere', price: 70 },
    { id: 'sk-rhythm-jazz', type: 'skin', game: 'rhythm', ref: 'jazz', label: '🎷 Jazzbar', price: 90 },
    { id: 'sk-rhythm-salon', type: 'skin', game: 'rhythm', ref: 'salon', label: '🕯️ Kerzensalon', price: 85 },
    { id: 'sk-rhythm-konzert', type: 'skin', game: 'rhythm', ref: 'konzert', label: '🎼 Klavierkonzert', price: 120 },
    { id: 'sk-rhythm-ballsaal', type: 'skin', game: 'rhythm', ref: 'ballsaal', label: '💃 Ballsaal', price: 125 },
    { id: 'sk-rhythm-kristall', type: 'skin', game: 'rhythm', ref: 'kristall', label: '💎 Kristallflügel', price: 130 },
    { id: 'sk-race-gameboy', type: 'skin', game: 'race', ref: 'gameboy', label: '👾 8-Bit-Strecke', price: 55 },
    { id: 'sk-balloon-dino', type: 'skin', game: 'balloon', ref: 'dino', label: '🦖 Dino-Zeit', price: 50 },
    { id: 'sk-balloon-atlantis', type: 'skin', game: 'balloon', ref: 'atlantis', label: '🔱 Atlantis', price: 60 },
    { id: 'sk-balloon-stadt', type: 'skin', game: 'balloon', ref: 'stadt', label: '🌆 Stadt bei Nacht', price: 45 },
    { id: 'sk-balloon-ritter', type: 'skin', game: 'balloon', ref: 'ritter', label: '🏰 Ritterwiese', price: 40 },
    { id: 'sk-balloon-pixel', type: 'skin', game: 'balloon', ref: 'pixel', label: '👾 Pixel-Weltraum', price: 55 },
    { id: 'sk-balloon-wabe', type: 'skin', game: 'balloon', ref: 'wabe', label: '🐝 Bienenwabe', price: 35 },
    { id: 'sk-balloon-loch', type: 'skin', game: 'balloon', ref: 'loch', label: '🕳️ Schwarzes Loch', price: 90 },
    { id: 'sk-reaction-dino', type: 'skin', game: 'reaction', ref: 'dino', label: '🦖 Dino-Zeit', price: 50 },
    { id: 'sk-reaction-atlantis', type: 'skin', game: 'reaction', ref: 'atlantis', label: '🔱 Atlantis', price: 60 },
    { id: 'sk-reaction-stadt', type: 'skin', game: 'reaction', ref: 'stadt', label: '🌆 Stadt bei Nacht', price: 45 },
    { id: 'sk-reaction-ritter', type: 'skin', game: 'reaction', ref: 'ritter', label: '🏰 Ritterwiese', price: 40 },
    { id: 'sk-reaction-pixel', type: 'skin', game: 'reaction', ref: 'pixel', label: '👾 Pixel-Weltraum', price: 55 },
    { id: 'sk-reaction-wabe', type: 'skin', game: 'reaction', ref: 'wabe', label: '🐝 Bienenwabe', price: 35 },
    { id: 'sk-reaction-loch', type: 'skin', game: 'reaction', ref: 'loch', label: '🕳️ Schwarzes Loch', price: 90 },
    { id: 'sk-rhythm-dino', type: 'skin', game: 'rhythm', ref: 'dino', label: '🦖 Dino-Zeit', price: 50 },
    { id: 'sk-rhythm-atlantis', type: 'skin', game: 'rhythm', ref: 'atlantis', label: '🔱 Atlantis', price: 60 },
    { id: 'sk-rhythm-stadt', type: 'skin', game: 'rhythm', ref: 'stadt', label: '🌆 Stadt bei Nacht', price: 45 },
    { id: 'sk-rhythm-ritter', type: 'skin', game: 'rhythm', ref: 'ritter', label: '🏰 Ritterwiese', price: 40 },
    { id: 'sk-rhythm-pixel', type: 'skin', game: 'rhythm', ref: 'pixel', label: '👾 Pixel-Weltraum', price: 55 },
    { id: 'sk-rhythm-wabe', type: 'skin', game: 'rhythm', ref: 'wabe', label: '🐝 Bienenwabe', price: 35 },
    { id: 'sk-rhythm-loch', type: 'skin', game: 'rhythm', ref: 'loch', label: '🕳️ Schwarzes Loch', price: 90 },
    { id: 'sk-orbit-dino', type: 'skin', game: 'orbit', ref: 'dino', label: '🦖 Dino-Zeit', price: 50 },
    { id: 'sk-orbit-atlantis', type: 'skin', game: 'orbit', ref: 'atlantis', label: '🔱 Atlantis', price: 60 },
    { id: 'sk-orbit-stadt', type: 'skin', game: 'orbit', ref: 'stadt', label: '🌆 Stadt bei Nacht', price: 45 },
    { id: 'sk-orbit-ritter', type: 'skin', game: 'orbit', ref: 'ritter', label: '🏰 Ritterwiese', price: 40 },
    { id: 'sk-orbit-pixel', type: 'skin', game: 'orbit', ref: 'pixel', label: '👾 Pixel-Weltraum', price: 55 },
    { id: 'sk-orbit-wabe', type: 'skin', game: 'orbit', ref: 'wabe', label: '🐝 Bienenwabe', price: 35 },
    { id: 'sk-orbit-loch', type: 'skin', game: 'orbit', ref: 'loch', label: '🕳️ Schwarzes Loch', price: 90 },
    { id: 'sk-flight-insel', type: 'skin', game: 'flight', ref: 'insel', label: '🏝️ Palmeninsel', price: 35 },
    { id: 'sk-flight-winter', type: 'skin', game: 'flight', ref: 'winter', label: '❄️ Winterland', price: 35 },
    { id: 'sk-flight-wueste', type: 'skin', game: 'flight', ref: 'wueste', label: '🏜️ Wüste', price: 40 },
    { id: 'sk-flight-stadt', type: 'skin', game: 'flight', ref: 'stadt', label: '🏙️ Großstadt', price: 40 },
    { id: 'sk-flight-sakura', type: 'skin', game: 'flight', ref: 'sakura', label: '🌸 Kirschblüten', price: 45 },
    { id: 'sk-flight-vulkan', type: 'skin', game: 'flight', ref: 'vulkan', label: '🌋 Vulkan', price: 55 },
    { id: 'sk-flight-candy', type: 'skin', game: 'flight', ref: 'candy', label: '🍭 Süßigkeitenland', price: 60 },
    { id: 'sk-flight-neon', type: 'skin', game: 'flight', ref: 'neon', label: '🌃 Neon-Stadt', price: 90 },
    { id: 'sk-story-zeitung', type: 'skin', game: 'story', ref: 'zeitung', label: '🗞️ Alte Zeitung', price: 25 },
    { id: 'sk-story-comic', type: 'skin', game: 'story', ref: 'comic', label: '💥 Comic', price: 35 },
    { id: 'sk-story-samt', type: 'skin', game: 'story', ref: 'samt', label: '🎭 Theater-Samt', price: 45 },
    { id: 'sk-story-bauplan', type: 'skin', game: 'story', ref: 'bauplan', label: '📐 Bauplan', price: 40 },
    { id: 'sk-story-konsole', type: 'skin', game: 'story', ref: 'konsole', label: '💻 Konsole', price: 60 },
    { id: 'sk-race-synth', type: 'skin', game: 'race', ref: 'synth', label: '🌅 Synthwave-Highway', price: 90 },
    // v2.0: Planeten für „Planeten-Tanz“
    ...(typeof OrbitPlanets !== 'undefined' ? OrbitPlanets.shopItems() : []),
    // früher im Shop, jetzt über Erfolge im Spiel – wer sie gekauft hat, behält sie (nicht mehr im Shop sichtbar)
    { id: 'sk-rhythm-abend', type: 'skin', game: 'rhythm', ref: 'abend', label: '🌇 Sonnenuntergang', price: 30, legacy: true },
    { id: 'sk-rhythm-arcade', type: 'skin', game: 'rhythm', ref: 'arcade', label: '🕹️ Arcade', price: 50, legacy: true },
    { id: 'sk-rhythm-polar', type: 'skin', game: 'rhythm', ref: 'polar', label: '🌠 Polarlicht', price: 65, legacy: true },
    { id: 'sk-race-wueste', type: 'skin', game: 'race', ref: 'wueste', label: '🏜️ Wüstenrallye', price: 35, legacy: true },
    { id: 'sk-race-schnee', type: 'skin', game: 'race', ref: 'schnee', label: '❄️ Schneepiste', price: 45, legacy: true },
    { id: 'sk-race-mond', type: 'skin', game: 'race', ref: 'mond', label: '🌙 Mondrennen', price: 70, legacy: true }
  ];

  // ---------- Münzen ----------
  function accFactor(acc) { return acc >= 98 ? 1.2 : acc >= 95 ? 1 : acc >= 90 ? 0.8 : acc >= 80 ? 0.5 : 0; }
  function coinsOf(r) {
    if (r.extra && r.extra.noScore) return 0;
    const keys = (r.extra && r.extra.keys) || 0;
    const acc = typeof r.metrics.acc === 'number' ? r.metrics.acc : typeof r.metrics.hitRate === 'number' ? r.metrics.hitRate : 100;
    let c = keys * (MODE_FACTOR[r.mode] || 1) * accFactor(acc) / COIN_KEYS;
    if (r.mode === 'orbit' && r.extra && r.extra.easy) c = Math.min(c, (r.seconds || 0) / 60 * 3);   // selbst gebaute Strecken: höchstens 3 Münzen je Minute
    if (r.newRecords && r.newRecords.length) c += 1;
    if (r.metrics.score >= METRIC_LIMITS.score) c += 5000;
    return Math.round(c * 10) / 10;
  }
  const forRound = coinsOf;
  // Einmal ausrechnen und merken, bis eine Runde dazukommt (vorher rechnete jede Karte im Shop alles neu)
  function dayBonusDays() {
    return History.sum().days + History.memo('coinDays', list => {
      const per = {};
      for (const r of list) { const d = new Date(r.date).toDateString(); per[d] = (per[d] || 0) + (r.seconds || 0); }
      return Object.values(per).filter(sec => sec >= DAY_MINUTES * 60).length;
    });
  }
  function lessonBonus() { return LESSON_FIRST * Object.entries(Store.get('lessonProgress', {})).filter(([k, p]) => k !== 'training' && p && p.stars >= 1).length; }
  function earned() {
    const rounds = History.memo('coins', list => list.reduce((a, r) => a + coinsOf(r), 0)) + History.sum().coins;
    return Math.round((rounds + Achievements.count() + dayBonusDays() * DAY_BONUS + lessonBonus()) * 10) / 10;
  }
  function purchases() { return Store.get('purchases', {}); }
  function spent() { const p = purchases(); return ITEMS.filter(i => p[i.id]).reduce((a, i) => a + i.price, 0); }
  function balance() { return Math.max(0, Math.floor(earned() - spent())); }

  // Beim Zusammenführen: Käufe aus der Datei nur übernehmen, solange die gemeinsamen Münzen dafür reichen –
  // so kann niemand dieselben Münzen auf zwei Rechnern ausgeben. Gibt die Artikel zurück, die nicht passten.
  function mergePurchases(incoming) {
    const p = Object.assign({}, purchases()), left = [];
    for (const k in incoming) if (p[k] && incoming[k] < p[k]) p[k] = incoming[k];
    const cost = q => ITEMS.filter(i => q[i.id]).reduce((a, i) => a + i.price, 0), have = earned();
    const fresh = Object.keys(incoming).filter(k => !p[k]).sort((a, b) => (incoming[a] < incoming[b] ? -1 : 1));
    for (const k of fresh) { const q = Object.assign({}, p, { [k]: incoming[k] }), it = ITEMS.find(i => i.id === k); if (!it) continue; if (it.price && cost(q) > have) left.push(it); else p[k] = incoming[k]; }
    Store.set('purchases', p);
    return left;
  }

  // ---------- Besitz ----------
  function itemFor(type, ref, game) { return ITEMS.find(i => i.type === type && i.ref === ref && (!game || i.game === game)); }
  function owns(item) { return (item.price === 0 && !item.legacy) || !!purchases()[item.id]; }
  function isShopItem(type, ref, game) { return !!itemFor(type, ref, game); }
  function ownsRef(type, ref, game) { const it = itemFor(type, ref, game); return !it || owns(it); }

  function buy(item) {
    if (owns(item)) return true;
    if (balance() < item.price) { Sound.error(); return false; }
    const p = purchases(); p[item.id] = new Date().toISOString(); Store.set('purchases', p);
    Sound.fanfare();
    refreshChip();
    return true;
  }

  function use(item) {
    if (item.type === 'avatar') { Store.set('avatar', item.ref); Profile.refreshChip(); }
    if (item.type === 'theme') { Settings.set({ theme: item.ref }); Settings.applyTheme(); }
    if (item.type === 'sound') { Settings.set({ sfxPack: item.ref }); Sound.preview(item.ref); }
    if (item.type === 'skin') { const k = 'setup_' + item.game; Store.set(k, Object.assign(Store.get(k, {}), { skin: item.ref })); }
    if (item.type === 'planet') { const st = Store.get('setup_orbit', {}); if (st.p1 !== item.ref && st.p2 !== item.ref) { st.p2 = st.p1 || 'c-blue'; st.p1 = item.ref; } Store.set('setup_orbit', st); }
  }
  function inUse(item) {
    const st = Settings.get();
    if (item.type === 'avatar') return Store.get('avatar', '🦊') === item.ref;
    if (item.type === 'theme') return st.theme === item.ref;
    if (item.type === 'sound') return st.sfxPack === item.ref;
    if (item.type === 'skin') return (Store.get('setup_' + item.game, {}).skin) === item.ref;
    if (item.type === 'planet') { const st = Store.get('setup_orbit', {}); return st.p1 === item.ref || st.p2 === item.ref; }
    return false;
  }

  function refreshChip() { const el = $('coin-display'); if (el) el.textContent = balance(); }

  // ---------- Shop-Seite ----------
  let tab = 'avatar';
  const TABS = [['avatar', '🎭 Profilbilder'], ['theme', '🎨 Designs'], ['sound', '🔊 Soundeffekte'], ['skin', '🖼️ Spiel-Hintergründe'], ['planet', '🪐 Planeten'], ['garage', '🏎️ Garage'], ['hangar', '✈️ Flieger-Werkstatt']];
  const GAME_NAMES = { balloon: '🎈 Ballon-Spiel', reaction: '⚡ Blitz-Reaktion', rhythm: '🎵 Takt-Tasten', race: '🏎️ Tipp-Rennen', orbit: '🪐 Planeten-Tanz', flight: '✈️ Papierflieger', story: '📖 Tipp-Abenteuer' };

  // Mini-Vorschau eines Designs: Farben direkt aus dem Stylesheet gelesen
  function themeVars(id) {
    const out = {};
    for (const sh of document.styleSheets) {
      let rules; try { rules = sh.cssRules; } catch (e) { continue; }
      for (const r of rules) if (r.selectorText === `:root[data-theme="${id}"]`) ['--bg', '--panel', '--panel-2', '--primary', '--primary-2', '--text', '--muted', '--border'].forEach(k => { const v = r.style.getPropertyValue(k).trim(); if (v && !out[k]) out[k] = v; });
    }
    return out;
  }
  function themePreview(it) {
    const v = themeVars(it.ref);
    const bg = v['--bg'] || it.swatch[1], panel = v['--panel'] || '#fff', pr = v['--primary'] || it.swatch[0], pr2 = v['--primary-2'] || it.swatch[1], tx = v['--text'] || '#1b2433', mu = v['--muted'] || '#888';
    return `<div class="theme-prev" style="background:${bg};color:${tx}">
      <div class="tp-bar" style="background:linear-gradient(90deg, ${pr}, ${pr2})"><span></span><i></i><i></i><i></i></div>
      <div class="tp-hero" style="background:linear-gradient(135deg, ${pr}, ${pr2})">Hallo! 👋</div>
      <div class="tp-cards">${['🎈', '⚡', '🎵'].map(e => `<div style="background:${panel};border-color:${v['--border'] || mu}">${e}<small style="color:${mu}">Spiel</small></div>`).join('')}</div>
    </div>`;
  }

  function card(it) {
    const own = owns(it), active = own && inUse(it), afford = balance() >= it.price;
    const canPrev = it.type === 'theme' || it.type === 'skin';
    const preview = it.type === 'avatar' ? `<div class="shop-avatar">${it.ref}</div>`
      : it.type === 'theme' ? `<button class="prev-btn" data-prev="${it.id}" title="Vorschau ansehen">${themePreview(it)}<span class="prev-eye">👁 Vorschau</span></button>`
      : it.type === 'sound' ? `<button class="btn small secondary" data-listen="${it.ref}">▶ Probehören</button>`
      : it.type === 'planet' ? `<canvas class="shop-planet" width="120" height="120" data-planet="${it.ref}" aria-label="${escapeHTML(it.label)}" role="img"></canvas>`
      : `<button class="prev-btn" data-prev="${it.id}" title="Vorschau ansehen"><canvas class="shop-prev" width="240" height="135" data-prev-game="${it.game}" data-prev-skin="${it.ref}" aria-label="Vorschau ${escapeHTML(it.label)}"></canvas><span class="prev-eye">👁 Vorschau</span></button>`;
    const btn = !own
      ? `<button class="btn small ${afford ? 'primary' : 'secondary'}" data-buy="${it.id}" ${afford ? '' : 'disabled'}><span class="bw">🪙 ${it.price}</span> <span class="bw">kaufen</span></button>`
      : active ? '<span class="pill gold">✓ in Benutzung</span>' : `<button class="btn small ok" data-use="${it.id}"><span class="bw">✓ gekauft</span> <span class="bw">benutzen</span></button>`;
    return `<div class="shop-card ${own ? 'owned' : ''} ${canPrev ? 'has-prev' : ''}">${preview}<b>${it.type === 'avatar' ? '' : escapeHTML(it.label)}</b>${btn}</div>`;
  }

  // ---------- v20: Vorschau vor dem Kauf ----------
  // Designs: die echte App in einem kleinen, gesperrten Fenster (index.html?preview…) – Startseite, Spiel-Menü, Fortschritt.
  // Spiel-Hintergründe: bewegtes Standbild des Spiels im eigenen Design (das Spiel läuft nicht, nichts ist anklickbar).
  const PREV_VIEWS = [['home', '🏠 Startseite'], ['setup', '🎮 Spiel-Menü'], ['progress', '📈 Fortschritt']];
  const GAME_HUD = {
    balloon: ['Punkte: <b>1.250</b>', 'Level: <b>4</b>', '❤️❤️❤️🤍'],
    reaction: ['Punkte: <b>860</b>', 'Level: <b>6</b>', 'Ø <b>612 ms</b>', '❤️❤️❤️'],
    rhythm: ['Punkte: <b>4.320</b>', 'Kombo: <b>17</b>', 'Tempo: <b>75 %</b>', '❤️❤️❤️❤️🤍'],
    race: ['Level: <b>3</b>', 'Siege: <b>2</b>', 'Anschläge/Min: <b>142</b>', '❤️❤️❤️'],
    orbit: ['Punkte: <b>3.900</b>', 'Kombo: <b>12</b>', 'Treffer: <b>96 %</b>', '❤️❤️❤️❤️🤍'],
    flight: ['Strecke: <b>734 m</b>', 'Tempo: <b>38 km/h</b>', 'Anschläge/Min: <b>142</b>', 'Serie: <b>18</b>'],
    story: ['Szene: <b>4</b>', 'Anschläge/Min: <b>128</b>', 'Genauigkeit: <b>97 %</b>', 'Enden: <b>5/12</b>']
  };
  function frameURL(theme, view) {
    const q = new URLSearchParams({ preview: '1', theme, screen: view === 'setup' ? 'setup' : view, game: 'rhythm' });
    return 'index.html?' + q.toString();
  }
  let prevRaf = 0;
  function openPreview(it) {
    cancelAnimationFrame(prevRaf);
    const own = owns(it), afford = balance() >= it.price;
    const isTheme = it.type === 'theme';
    const head = `<div class="pv-head"><h2>👁 Vorschau: ${escapeHTML(it.label)}</h2><span class="pill">${own ? '✓ gekauft' : '🪙 ' + it.price}</span></div>`;
    const body = isTheme
      ? `<div class="chip-row pv-tabs">${PREV_VIEWS.map(([v, l], i) => `<button class="chip ${i ? '' : 'sel'}" data-pv="${v}">${l}</button>`).join('')}</div>
         <div class="pv-screen"><iframe class="pv-frame" title="Vorschau" tabindex="-1" src="${frameURL(it.ref, 'home')}"></iframe><div class="pv-lock" aria-hidden="true"></div></div>
         <p class="muted pv-note">So sieht TippFit im Design „${escapeHTML(it.label.replace(/\s*\(.*\)$/, ''))}“ aus – mit deinem Layout und deinen Daten. Nur ansehen: In der Vorschau ist nichts anklickbar und nichts wird gespeichert.</p>`
      : `<div class="pv-game"><div class="hud pv-hud">${GAME_HUD[it.game].map(x => `<span>${x}</span>`).join('')}<span class="btn small secondary">⏸ Pause (Esc)</span></div>
           <div class="level-bar pv-level"><b>Level 4</b><div class="bar"><div style="width:62%"></div></div><small>${GAME_NAMES[it.game]}</small></div>
           <div class="pv-canvas"><canvas width="960" height="460"></canvas><span class="pv-badge">Vorschau – das Spiel läuft nicht</span></div></div>
         <p class="muted pv-note">${GAME_NAMES[it.game]} mit dem Hintergrund „${escapeHTML(it.label)}“ – so, wie er mit deinem Design aussieht. Die Bewegung im Hintergrund ist echt, das Spiel selbst ist angehalten.</p>`;
    const buttons = [{ label: 'Schließen', esc: true }];
    if (!own) buttons.push({ label: afford ? `🪙 ${it.price} – kaufen` : `🔒 Noch ${it.price - balance()} Münzen`, cls: afford ? 'primary' : 'secondary', fn: () => { if (afford) confirmBuy(it); } });
    else if (!inUse(it)) buttons.push({ label: '✓ Benutzen', cls: 'ok', fn: () => { use(it); render(); } });
    App.modal(head + body, buttons, box => {
      box.classList.add('modal-wide');
      if (isTheme) {
        const fr = box.querySelector('.pv-frame'), scr = box.querySelector('.pv-screen');
        const fit = () => { const w = scr.clientWidth; fr.style.transform = `scale(${w / 1440})`; fr.style.height = Math.ceil(scr.clientHeight / (w / 1440)) + 'px'; };
        fit(); addEventListener('resize', fit);
        App.onModalClose(() => removeEventListener('resize', fit));
        box.querySelectorAll('[data-pv]').forEach(b => b.onclick = () => {
          box.querySelectorAll('[data-pv]').forEach(x => x.classList.toggle('sel', x === b));
          fr.src = frameURL(it.ref, b.dataset.pv);
        });
      } else {
        const cv = box.querySelector('canvas'), c = cv.getContext('2d'), fn = Cosmetics.preview[it.game];
        const t0 = performance.now(), still = Settings.motionOff();
        const draw = () => {
          try { fn(c, cv.width, cv.height, it.ref, 3 + (still ? 0 : (performance.now() - t0) / 1000)); } catch (e) { /* Vorschau nicht möglich */ }
          if (!still) prevRaf = requestAnimationFrame(draw);
        };
        draw();
        App.onModalClose(() => cancelAnimationFrame(prevRaf));
      }
    });
  }
  function confirmBuy(it) {
    App.modal(`<h2>🛒 Kaufen?</h2><p>Möchtest du <b>${it.type === 'avatar' ? it.ref : escapeHTML(it.label)}</b> für <b>🪙 ${it.price}</b> Münzen kaufen?</p>
      <p class="muted">Danach hast du noch 🪙 ${balance() - it.price}.</p>`,
      [{ label: 'Abbrechen', esc: true }, { label: 'Ja, kaufen!', cls: 'primary', fn: () => { if (buy(it)) { use(it); render(); } } }]);
  }

  // Große Bereichs-Kacheln oben im Shop
  const CAT_INFO = {
    avatar: { icon: '🎭', sample: () => AVATAR_LIST.slice(3, 7).join(' '), desc: 'Dein Bild im Menüband und im Profil' },
    theme: { icon: '🎨', sample: () => ITEMS.filter(i => i.type === 'theme').slice(0, 5).map(i => `<i style="background:linear-gradient(135deg, ${i.swatch[0]}, ${i.swatch[1]})"></i>`).join(''), desc: 'Farben und Animationen der ganzen App' },
    sound: { icon: '🔊', sample: () => '🎹 🪘 🤪 🔫', desc: 'Klänge beim Tippen, Treffen und Gewinnen' },
    skin: { icon: '🖼️', sample: () => '🎈 🎵 🏎️ ✈️ 📖', desc: 'Neue Welten, Flugrouten und Bücher für die Spiele' },
    planet: { icon: '🪐', sample: () => '🌍 🪐 ☀️ 🍩', desc: 'Planeten, Sonnen und Spaß-Designs für den Planeten-Tanz' },
    garage: { icon: '🏎️', sample: () => '🎨 🔥 ✨', desc: 'Lack, Muster und Flammen für dein Rennauto' },
    hangar: { icon: '✈️', sample: () => '📄 ⭐ 💫', desc: 'Papier, Sticker und Spuren für deinen Papierflieger' }
  };
  function catTile(id, label) {
    const inf = CAT_INFO[id], list = ITEMS.filter(i => i.type === id && !i.legacy);
    const got = list.filter(owns).length;
    return `<button class="shop-cat ${id === tab ? 'sel' : ''}" data-tab="${id}">
      <span class="sc-icon">${inf.icon}</span><b>${label.replace(/^\S+\s/, '')}</b><small>${inf.desc}</small>
      <span class="sc-sample ${id === 'theme' ? 'sw' : ''}">${inf.sample()}</span>
      ${list.length ? `<span class="sc-count">${got} / ${list.length}</span>` : '<span class="sc-count">Showroom</span>'}</button>`;
  }

  function render() {
    refreshChip();
    $('shop-balance').textContent = balance();
    $('shop-earned').textContent = Math.floor(earned());
    $('shop-tabs').innerHTML = TABS.map(([id, l]) => catTile(id, l)).join('');
    $('shop-tabs').querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; render(); });
    const list = ITEMS.filter(i => i.type === tab && !i.legacy);
    if (tab === 'garage') {
      $('shop-items').innerHTML = `<div class="panel gar-shop"><p>Lackierungen, Muster und Auspuff-Flammen für dein Rennauto kaufst und gestaltest du direkt im <b>Showroom</b> (Profil → Garage).
        Schnellere Autos (Sportwagen, Rennwagen, Formel 1 …) gibt es nicht für Münzen – die schaltest du nur mit Tempo frei.</p>
        <button class="btn primary" id="shop-to-garage">🏎️ Zum Showroom</button></div>`;
      $('shop-to-garage').onclick = () => App.show('garage');
      return;
    }
    if (tab === 'hangar') { Hangar.shop($('shop-items')); return; }
    if (tab === 'skin') {
      $('shop-items').innerHTML = Object.keys(GAME_NAMES).map(g =>
        `<h4 class="shop-group">${GAME_NAMES[g]}</h4><div class="shop-grid">${list.filter(i => i.game === g).map(card).join('')}</div>`).join('');
    } else {
      $('shop-items').innerHTML = `<div class="shop-grid ${tab === 'avatar' ? 'avatars' : ''}">${list.map(card).join('')}</div>`;
    }
    $('shop-items').querySelectorAll('canvas[data-prev-game]').forEach(c => {
      const fn = Cosmetics.preview[c.dataset.prevGame];
      if (fn) try { fn(c.getContext('2d'), c.width, c.height, c.dataset.prevSkin); } catch (e) { /* Vorschau nicht möglich */ }
    });
    $('shop-items').querySelectorAll('canvas[data-planet]').forEach(c => { try { OrbitPlanets.draw(c.getContext('2d'), c.dataset.planet, 60, 60, 30, 2); } catch (e) { /* ohne Vorschau */ } });
    if (tab === 'planet') {
      const loc = OrbitPlanets.LIST.filter(p => p.ach);
      $('shop-items').insertAdjacentHTML('beforeend', `<h4 class="shop-group">🏅 Nur als Belohnung im Planeten-Tanz</h4><div class="shop-grid">${loc.map(p => `<div class="shop-card ${OrbitPlanets.has(p.id) ? 'owned' : ''}"><canvas class="shop-planet" width="120" height="120" data-planet2="${p.id}" role="img" aria-label="${escapeHTML(p.n)}"></canvas><b>${escapeHTML(p.n)}</b>${OrbitPlanets.has(p.id) ? '<span class="pill gold">✓ freigeschaltet</span>' : `<span class="pill">${escapeHTML(OrbitPlanets.lockText(p))}</span>`}</div>`).join('')}</div><p class="muted">Gratis dabei: einfache Farben (Blau, Rot), 🌍 Erde und 🌕 Mond. Im Spiel wählst du unter „Planet 1“ und „Planet 2“ frei aus allem, was du besitzt.</p>`);
      $('shop-items').querySelectorAll('canvas[data-planet2]').forEach(c => { try { OrbitPlanets.draw(c.getContext('2d'), c.dataset.planet2, 60, 60, 30, 2); } catch (e) { /* ohne Vorschau */ } });
    }
    $('shop-items').querySelectorAll('[data-buy]').forEach(b => b.onclick = () => confirmBuy(ITEMS.find(i => i.id === b.dataset.buy)));
    $('shop-items').querySelectorAll('[data-prev]').forEach(b => b.onclick = () => openPreview(ITEMS.find(i => i.id === b.dataset.prev)));
    $('shop-items').querySelectorAll('[data-use]').forEach(b => b.onclick = () => { use(ITEMS.find(i => i.id === b.dataset.use)); render(); });
    $('shop-items').querySelectorAll('[data-listen]').forEach(b => b.onclick = () => {
      const on = Sound.preview(b.dataset.listen);
      $('shop-items').querySelectorAll('[data-listen]').forEach(x => { x.textContent = '▶ Probehören'; });
      if (on) { b.textContent = '⏹ Stopp'; setTimeout(() => { if (Sound.soloTag() !== 'pack:' + b.dataset.listen) b.textContent = '▶ Probehören'; }, 4300); }
    });
  }

  function init() {
    App.onEnter('shop', render);
    refreshChip();
  }

  return { init, ITEMS, openPreview, forRound, coinsOf, mergePurchases, earned, balance, owns, ownsRef, isShopItem, itemFor, buy, use, refreshChip, render,
    RULES: { COIN_KEYS, DAY_BONUS, DAY_MINUTES, LESSON_FIRST } };
})();
