// =====================================================================
// HINTERGRÜNDE (Kosmetik) für einzelne Spiele
// Werden mit guten Ergebnissen im jeweiligen Spiel freigeschaltet.
// Lehrkräfte können die Bedingungen unten anpassen:
//   level  = höchstes erreichtes Level
//   score  = beste Punktzahl in einer Runde
//   rounds = Anzahl gespielter Runden
//   hits   = Treffer insgesamt (Blitz-Reaktion)
//   avg    = beste Ø-Reaktionszeit in ms (weniger ist besser)
// Lesbarkeit geht immer vor: Buchstaben bleiben groß und kontrastreich.
// =====================================================================

const Cosmetics = (() => {
  const SKINS = {
    balloon: [
      { id: 'wiese',  label: '🌳 Wiese' },
      { id: 'wasser', label: '🫧 Unterwasser (Wasserblasen)', need: { type: 'level',  value: 5 } },
      { id: 'abend',  label: '🌇 Sonnenuntergang',             need: { type: 'rounds', value: 15 } },
      { id: 'winter', label: '❄️ Winterland',                  need: { type: 'score',  value: 5000 } },
      { id: 'wald',   label: '🌲 Wald',                         need: { type: 'rounds', value: 5 } },
      { id: 'candy',  label: '🍬 Süßigkeitenland (Kaugummikugeln)', need: { type: 'score', value: 2500 } },
      { id: 'gewitter', label: '⛈️ Gewitter (mit Blitz bei Herzverlust)', need: { type: 'level', value: 8 } },
      { id: 'weltall', label: '🪐 Weltraum',                    need: { type: 'level',  value: 12 } },
      { id: 'vulkan', label: '🌋 Vulkan (Lavablasen)',          need: { type: 'score',  value: 12000 } },
      { id: 'gold',   label: '🥇 Goldener Himmel',             need: { type: 'score',  value: 20000 } }
    ],
    reaction: [
      { id: 'sonne',  label: '☀️ Sonnenstrahlen' },
      { id: 'tafel',  label: '🟩 Schultafel',     need: { type: 'level',  value: 4 } },
      { id: 'wald',   label: '🌿 Dschungel',      need: { type: 'hits',   value: 150 } },
      { id: 'sterne', label: '🌌 Sternenhimmel',  need: { type: 'level',  value: 8 } },
      { id: 'candy',  label: '🍭 Süßigkeitenland', need: { type: 'rounds', value: 10 } },
      { id: 'sturm',  label: '⛈️ Gewitter (mit Blitz bei Herzverlust)', need: { type: 'avg', value: 800 } },
      { id: 'vulkan', label: '🌋 Vulkan',         need: { type: 'level',  value: 11 } },
      { id: 'gold',   label: '🥇 Goldkarte',      need: { type: 'level',  value: 14 } }
    ],
    rhythm: [
      { id: 'standard', label: '🎵 Standard' },
      { id: 'holz',    label: '🪵 Holzklavier',      need: { type: 'rounds', value: 5 } },
      { id: 'fluegel', label: '🎹 Konzertflügel',    need: { type: 'score',  value: 25000 } },
      { id: 'abend',   label: '🌇 Sonnenuntergang', need: { type: 'rounds', value: 10 } },
      { id: 'herbst',  label: '🍂 Herbststurm',      need: { type: 'level',  value: 6 } },
      { id: 'tafel',   label: '🟩 Schultafel',       need: { type: 'score',  value: 15000 } },
      { id: 'polar',   label: '🌠 Polarlicht',       need: { type: 'level',  value: 10 } },
      { id: 'gameboy', label: '👾 8-Bit',            need: { type: 'score',  value: 40000 } },
      { id: 'arcade',  label: '🕹️ Arcade',           need: { type: 'score',  value: 100000 } },
      // v3.1: für ganz gespielte Klavierstücke
      { id: 'notenregen', label: '🎼 Notenregen',    need: { type: 'piano',  value: 3 } },
      { id: 'mondsee', label: '🌙 Flügel am See',    need: { type: 'piano',  value: 10 } },
      // v3.2: für selbst gespielte Melodietöne
      { id: 'openair', label: '🎪 Open-Air',          need: { type: 'selbst', value: 800 } },
      // v3.3: für Volkslieder und Winterlieder
      { id: 'lagerfeuer', label: '🔥 Am Lagerfeuer',  need: { type: 'volk',   value: 5 } },
      { id: 'winterdorf', label: '🎄 Winterdorf',     need: { type: 'fest',   value: 3 } }
    ],
    // v22: Planeten-Tanz – freischalten mit Leveln, Sternen und Punkten
    orbit: [
      { id: 'weltall',    label: '🌌 Weltall' },
      { id: 'design',     label: '🎨 Wie mein Design' },
      { id: 'nebel',      label: '🪐 Sternennebel',  need: { type: 'rounds', value: 3 } },
      { id: 'sonnenwind', label: '☀️ Sonnenwind',    need: { type: 'level',  value: 6 } },
      { id: 'eiswelt',    label: '❄️ Eiswelt',       need: { type: 'level',  value: 11 } },
      { id: 'lavawelt',   label: '🔥 Lavawelt',      need: { type: 'level',  value: 17 } },
      { id: 'regenbogen', label: '🌈 Regenbogen',    need: { type: 'score',  value: 30000 } },
      { id: 'gold',       label: '🥇 Goldener Orbit', need: { type: 'level',  value: 29 } }
    ],
    race: [
      { id: 'standard', label: '🌳 Landstraße' },
      { id: 'herbst',  label: '🍂 Herbst-Allee',  need: { type: 'rounds', value: 5 } },
      { id: 'wueste',  label: '🏜️ Wüstenrallye',  need: { type: 'level',  value: 5 } },
      { id: 'schnee',  label: '❄️ Schneepiste',   need: { type: 'level',  value: 8 } },
      { id: 'nacht',   label: '🌃 Neon-Stadt',    need: { type: 'level',  value: 12 } },
      { id: 'mond',    label: '🌙 Mondrennen',    need: { type: 'level',  value: 15 } }
    ],
    // v3.0: Papierflieger – Flugrouten (dist = weitester Flug, meters = alle Meter zusammen)
    flight: [
      { id: 'reise',     label: '🗺️ Weltreise (immer anders)' },
      { id: 'wiese',     label: '🌳 Dorfwiese',         need: { type: 'rounds', value: 3 } },
      { id: 'meer',      label: '⛵ Auf dem Meer',       need: { type: 'dist',   value: 750 } },
      { id: 'berge',     label: '🏔️ Hochgebirge',       need: { type: 'dist',   value: 1500 } },
      { id: 'heft',      label: '✏️ Im Schulheft',       need: { type: 'meters', value: 8000 } },
      { id: 'nachtwald', label: '🌙 Glühwürmchen-Wald', need: { type: 'dist',   value: 2500 } },
      { id: 'wolken',    label: '☁️ Über den Wolken',    need: { type: 'meters', value: 25000 } },
      { id: 'weltall',   label: '🪐 Weltall',           need: { type: 'dist',   value: 4000 } }
    ],
    // v3.0: Tipp-Abenteuer – Bücher (ends = gefundene Enden)
    story: [
      { id: 'buch',      label: '📖 Buch' },
      { id: 'heft',      label: '📓 Schulheft',    need: { type: 'ends', value: 2 } },
      { id: 'tafel',     label: '🟩 Schultafel',   need: { type: 'ends', value: 6 } },
      { id: 'pergament', label: '📜 Pergament',    need: { type: 'ends', value: 14 } },
      { id: 'nacht',     label: '🌙 Unter der Bettdecke', need: { type: 'ends', value: 30 } },
      { id: 'gold',      label: '🥇 Goldenes Buch', need: { type: 'ends', value: 75 } },
      { id: 'karte',     label: '🗺️ Schatzkarte',  need: { type: 'ways', value: 40 } }   // v3.1: ways = verschiedene Wege an den Kreuzungen
    ]
  };

  const NEED_TEXT = {
    level: v => `Level ${v} erreichen`,
    score: v => `${v.toLocaleString('de-DE')} Punkte in einer Runde`,
    rounds: v => `${v} Runden spielen`,
    hits: v => `${v} Treffer insgesamt`,
    avg: v => `Ø unter ${v} ms schaffen`,
    dist: v => `${v.toLocaleString('de-DE')} m in einem Flug`,
    meters: v => `${v.toLocaleString('de-DE')} m insgesamt fliegen`,
    ends: v => `${v} Enden finden`,
    ways: v => `${v} verschiedene Wege gehen`,
    piano: v => `${v} Klavierstücke ganz spielen`,
    selbst: v => `${v} Töne selbst spielen`,
    volk: v => `${v} Volks- und Kinderlieder ganz spielen (Klavierstücke)`,
    fest: v => `${v} Winter- und Festlieder ganz spielen (Klavierstücke)`
  };

  function value(game, type) {
    const list = History.forMode(game);
    switch (type) {
      case 'level': return Math.max(0, ...list.map(r => (r.extra && r.extra.level) || 0));
      case 'score': return Math.max(0, ...list.map(r => r.metrics.score || 0));
      case 'rounds': return list.length;
      case 'dist': return Math.max(0, ...list.map(r => r.metrics.dist || 0));
      case 'meters': return list.reduce((a, r) => a + (r.metrics.dist || 0), 0);
      case 'ends': return typeof Story !== 'undefined' ? Story.counts().ends : 0;
      case 'ways': return typeof Story !== 'undefined' ? Story.counts().ways : 0;
      case 'piano': return typeof Klavier !== 'undefined' ? Klavier.played() : 0;
      case 'volk': case 'fest': return typeof Klavier !== 'undefined' ? Klavier.played(type) : 0;
      case 'selbst': return list.reduce((a, r) => a + ((r.extra && r.extra.self) || 0), 0);
      case 'hits': return list.reduce((a, r) => a + ((r.extra && r.extra.hits) || 0), 0);
      case 'avg': {
        const v = list.filter(r => (r.extra && r.extra.hits || 0) >= 10).map(r => r.metrics.reaction).filter(x => x > 0);
        return v.length ? Math.min(...v) : Infinity;
      }
    }
    return 0;
  }

  function unlocked(game, skin) {
    if (!skin.need) return true;
    if (typeof Shop !== 'undefined' && Shop.ITEMS.some(i => i.legacy && i.game === game && i.ref === skin.id && Shop.owns(i))) return true;   // früher gekauft
    const v = value(game, skin.need.type);
    return skin.need.type === 'avg' ? v < skin.need.value : v >= skin.need.value;
  }

  // Gekaufte Hintergründe aus dem Shop
  function bought(game) { return Shop.ITEMS.filter(i => i.type === 'skin' && i.game === game && !i.legacy && Shop.owns(i)); }

  // Auswahl-Liste für die Einstellungsseite des Spiels (Erfolgs-Hintergründe + gekaufte)
  function choices(game) {
    const out = SKINS[game].map(sk => unlocked(game, sk)
      ? [sk.id, sk.label]
      : [sk.id, `🔒 ${sk.label.replace(/^\S+\s/, '')} – ${NEED_TEXT[sk.need.type](sk.need.value)}`, true]);
    const b = bought(game);
    if (b.length) out.push(['group', '🛒 Gekauft']), b.forEach(i => out.push([i.ref, i.label]));
    return out;
  }

  function count(game) { return SKINS[game].filter(sk => unlocked(game, sk)).length; }

  // Zum Vergleich vor/nach einer Runde: welche sind neu?
  function snapshot() {
    const out = {};
    for (const g in SKINS) out[g] = SKINS[g].filter(sk => unlocked(g, sk)).map(sk => sk.id);
    return out;
  }
  function newSince(before) {
    const out = [];
    for (const g in SKINS) for (const sk of SKINS[g]) if (unlocked(g, sk) && !before[g].includes(sk.id)) out.push(sk.label + ' (' + MODES[g].label + ')');
    return out;
  }

  function get(game, id) {
    const sk = SKINS[game].find(x => x.id === id);
    if (sk && unlocked(game, sk)) return sk.id;
    if (bought(game).some(i => i.ref === id)) return id;
    return SKINS[game][0].id;
  }

  // Vorschau-Zeichner der Spiele (für den Shop): preview[game](ctx, w, h, skin)
  const preview = {};
  return { SKINS, choices, count, get, snapshot, newSince, preview, unlocked, value, NEED_TEXT };
})();
