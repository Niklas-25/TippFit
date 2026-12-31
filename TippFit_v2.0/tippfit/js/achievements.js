// =====================================================================
// ERFOLGE UND FREISCHALTUNGEN
// Die Ziele werden von leicht nach schwer immer anspruchsvoller.
// Mit genug Erfolgen schaltet man Soundpakete und Designs frei.
// Lehrkräfte können die Schwellen unten in UNLOCKS anpassen.
// =====================================================================

// Was wird ab wie vielen Erfolgen freigeschaltet? (was = Schwelle bis Version 3.3; wer das schon hatte, behält es)
const UNLOCKS = [
  { at: 0,  type: 'sound', id: 'classic', label: 'Soundpaket „Klassik“' },
  { at: 3,  type: 'sound', id: 'bubble',  label: 'Soundpaket „Blubb“' },
  { at: 6,  type: 'theme', id: 'nature',  label: 'Design „Natur“' },
  { at: 8,  type: 'sound', id: 'retro',   label: 'Soundpaket „Retro 8-Bit“' },
  { at: 11, type: 'sound', id: 'nature',  label: 'Soundpaket „Natur“' },
  { at: 14, type: 'theme', id: 'ocean',   label: 'Design „Ozean“' },
  { at: 18, was: 16, type: 'sound', id: 'wald',    label: 'Soundpaket „Wald“' },
  { at: 21, was: 18, type: 'theme', id: 'wald',    label: 'Design „Wald“' },
  { at: 28, was: 22, type: 'theme', id: 'candy',   label: '🍭 Design „Süßigkeitenland“' },
  { at: 32, was: 24, type: 'sound', id: 'candy',   label: 'Soundpaket „Süßigkeiten“' },
  { at: 24, was: 20, type: 'sound', id: 'xylo',    label: 'Soundpaket „Xylofon“' },
  { at: 36, was: 25, type: 'theme', id: 'bronze',  label: '🥉 Bronze-Design' },
  { at: 45, was: 28, type: 'sound', id: 'drum',    label: 'Soundpaket „Trommel“' },
  { at: 56, was: 32, type: 'theme', id: 'vulkan',  label: '🌋 Design „Vulkan-Glut“' },
  { at: 62, was: 34, type: 'sound', id: 'vulkan',  label: 'Soundpaket „Vulkan“' },
  { at: 69, was: 36, type: 'theme', id: 'neon',    label: 'Design „Neon“' },
  { at: 84, was: 40, type: 'sound', id: 'silver',  label: 'Soundpaket „Silber-Harfe“' },
  { at: 100, was: 45, type: 'theme', id: 'silver',  label: '🥈 Silber-Design' },
  { at: 120, was: 50, type: 'sound', id: 'space',   label: 'Soundpaket „Weltraum“' },
  { at: 145, was: 55, type: 'sound', id: 'bells',   label: 'Soundpaket „Glocken“' },
  { at: 200, was: 65, type: 'theme', id: 'gold',    label: '🥇 Goldenes Design' },
  { at: 250, was: 80, type: 'sound', id: 'gold',    label: 'Soundpaket „Gold-Fanfare“' },
  // v9: neue Designs über allgemeine Erfolge
  { at: 4,  type: 'theme', id: 'chalk',    label: '🟩 Design „Schultafel“' },
  { at: 12, type: 'theme', id: 'autumn',   label: '🍂 Design „Herbststurm“' },
  { at: 40, was: 26, type: 'theme', id: 'gameboy',  label: '👾 Design „8-Bit“' },
  { at: 76, was: 38, type: 'theme', id: 'comic',    label: '💥 Design „Comic“' },
  { at: 110, was: 48, type: 'theme', id: 'terminal', label: '💻 Design „Hacker-Terminal“' },
  { at: 160, was: 58, type: 'theme', id: 'biotech',  label: '🧬 Design „Cyber-Dschungel“' },
  // v12
  { at: 50, was: 30, type: 'theme', id: 'storm',     label: '⛈️ Design „Gewitter“' },
  { at: 50, was: 30, type: 'sound', id: 'school',    label: 'Soundpaket „Schule / Pausenhof“' },
  { at: 92, was: 44, type: 'theme', id: 'icepalace', label: '🧊 Design „Eispalast“' },
  // v15
  { at: 132, was: 52, type: 'theme', id: 'winter',    label: '❄️ Design „Wintersturm“' }
].sort((a, b) => a.at - b.at);

const Achievements = (() => {
  // ---------- Kennzahlen aus dem Verlauf berechnen ----------
  function stats() {
    const H = History.all(), S0 = History.sum();   // S0: ganz alte Runden, die nur noch zusammengefasst gespeichert sind
    const by = m => H.filter(s => s.mode === m && fairRound(s));
    const ex = (s, k) => (s.extra && typeof s.extra[k] === 'number' ? s.extra[k] : 0);
    const max = arr => arr.length ? Math.max(...arr) : 0;
    const lp = Store.get('lessonProgress', {});
    const balloon = by('balloon'), reaction = by('reaction'), rhythm = by('rhythm'), speed = by('speed').filter(s => !(s.extra && s.extra.noScore));
    return {
      rounds: H.length + S0.n,
      minutes: Math.floor((H.reduce((a, s) => a + (s.seconds || 0), 0) + S0.sec) / 60),
      keys: H.reduce((a, s) => a + ex(s, 'keys'), 0) + S0.keys,
      streak: bestStreak(H),
      lessons2: BASE_LEVELS.filter(l => lp[l.id] && lp[l.id].stars >= 2).length,
      lessons3: BASE_LEVELS.filter(l => lp[l.id] && lp[l.id].stars >= 3).length,
      balloonBest: max(balloon.map(s => s.metrics.score || 0)),
      balloonCount: P => balloon.filter(s => (s.metrics.score || 0) >= P).length,
      balloonLevel: max(balloon.map(s => ex(s, 'level'))),
      balloonGames: balloon.length,
      reactionBest: (() => { const v = reaction.filter(s => ex(s, 'hits') >= 10).map(s => s.metrics.reaction).filter(x => x > 0); return v.length ? Math.min(...v) : 0; })(),
      reactionLevel: max(reaction.concat(by('reactwords')).map(s => ex(s, 'level'))),   // Buchstaben und Wörter sind dasselbe Spiel
      reactionHits: reaction.reduce((a, s) => a + ex(s, 'hits'), 0),
      rhythmLevel: max(rhythm.map(s => ex(s, 'level'))),
      rhythmPerfect: rhythm.reduce((a, s) => a + ex(s, 'perfect'), 0),
      rhythmSelf: rhythm.reduce((a, s) => a + ex(s, 'self'), 0),   // v3.2: selbst gespielte Melodietöne
      rhythmBest: max(rhythm.map(s => s.metrics.score || 0)),
      speedApm: max(speed.filter(s => (s.metrics.acc || 0) >= 90).map(s => s.metrics.apm || 0)),
      speedAcc: max(speed.filter(s => (s.seconds || 0) >= 55).map(s => s.metrics.acc || 0)),
      speedCount: speed.length,
      raceLevel: max(by('race').map(s => ex(s, 'level'))),
      raceWins: by('race').reduce((a, s) => a + ex(s, 'wins'), 0),
      wordsWpm: max(by('words').filter(s => (s.metrics.acc || 0) >= 90 && (s.seconds || 0) >= 25).map(s => s.metrics.wpm || 0)),
      wordsCount: by('words').length,
      wordsTotal: by('words').reduce((a, s) => a + ex(s, 'words'), 0),
      // v22: Planeten-Tanz
      orbitLevel: max(by('orbit').map(s => ex(s, 'level'))),
      orbitPerfect: by('orbit').reduce((a, s) => a + ex(s, 'perfect'), 0),
      orbitStars: (() => { const p = Store.get('orbit_progress', {}); return Object.values(p).reduce((a, x) => a + (x.stars || 0), 0); })(),
      // v2.5: eigene Lieder
      ...(() => {
        const op = Store.get('orbit_songprog', {}), sb = Store.get('song_best', {});
        const ids = new Set(Object.keys(op).concat(Object.keys(sb).filter(k => sb[k] && sb[k].rhythm)));
        return {
          songsPlayed: ids.size,
          songs3: Object.values(op).filter(x => x.stars >= 3).length,
          songSpeed: Math.max(0, ...Object.values(op).map(x => x.topSpeed || (x.stars ? 100 : 0))),
          songPct: Math.max(0, ...Object.values(sb).map(x => (x.rhythm && x.rhythm.pct) || 0))
        };
      })(),
      // v3.0: Papierflieger und Tipp-Abenteuer
      ...(() => {
        const f = by('flight'), st = typeof Story !== 'undefined' ? Story.counts() : { ends: 0, full: 0, started: 0 };
        return {
          flightBest: max(f.map(s => s.metrics.dist || 0)), flightTotal: f.reduce((a, s) => a + (s.metrics.dist || 0), 0),
          flightGold: f.reduce((a, s) => a + ex(s, 'gold'), 0), flightStreak: max(f.map(s => ex(s, 'streak'))), flightTop: max(f.map(s => ex(s, 'top'))),
          flightStorm: max(f.filter(s => s.extra && s.extra.storm).map(s => s.metrics.dist || 0)),
          storyEnds: st.ends, storyFull: st.full, storyStarted: st.started, storyScenes: by('story').reduce((a, s) => a + ex(s, 'scenes'), 0),
          storyWays: st.ways || 0, secrets: typeof Secrets !== 'undefined' ? Secrets.count() : 0,
          labDone: Store.get('bgx_labDone', []).length, labFound: Store.get('bgx_labFound', []).length,   // v1.1: Versuche und Entdeckungen im Labor
          // v3.1: ganz gespielte Klavierstücke
          pianoDone: typeof Klavier !== 'undefined' ? Klavier.played() : 0, pianoVolk: typeof Klavier !== 'undefined' ? Klavier.played('volk') : 0, pianoFest: typeof Klavier !== 'undefined' ? Klavier.played('fest') : 0, pianoPct: typeof Klavier !== 'undefined' ? max(Object.values(Klavier.best()).map(x => x.pct || 0)) : 0
        };
      })(),
      // allgemeine Ziele (auch gut erreichbar, wenn man noch langsam tippt)
      accRounds: P => H.filter(s => (s.seconds || 0) >= 30 && accOf(s) >= P).length,
      // v1.0.1: Lektionen genau, nach einer Woche wiederholt, ohne Hinsehen; Tage mit hoher Genauigkeit
      ...(() => {
        const L = H.filter(s => s.mode === 'lesson' && s.extra && s.extra.lessonId && s.extra.lessonId !== 'training' && (s.stars || 0) >= 2);
        const exact = new Set(), first = {}, again = new Set(), blind = new Set(), day = {};
        L.forEach(s => {
          const id = s.extra.lessonId, t = new Date(s.date).getTime();
          if ((s.metrics.acc || 0) >= 98) exact.add(id);
          if (s.extra.blind) blind.add(id);
          if (first[id] === undefined) first[id] = t; else if (t - first[id] >= 7 * 864e5) again.add(id);
        });
        H.forEach(s => { const a = accOf(s); if (a === null || !(s.seconds >= 30)) return; const k = new Date(s.date).toDateString(), o = day[k] = day[k] || { t: 0, a: 0 }; o.t += s.seconds; o.a += a * s.seconds; });
        return { lessonsExact: exact.size, lessonsAgain: again.size, lessonsBlind: blind.size, exactDays: Object.values(day).filter(o => o.t >= 300 && o.a / o.t >= 95).length,
          blindRounds: H.filter(s => s.extra && s.extra.blind && (s.seconds || 0) >= 60 && (accOf(s) || 0) >= 95).length };
      })(),
      avgAcc: (() => { const v = H.filter(s => (s.seconds || 0) >= 30).map(accOf).filter(x => x !== null).slice(-20); return v.length >= 10 ? Math.floor(v.reduce((a, b) => a + b, 0) / v.length) : 0; })(),
      practiceDays: P => { const per = {}; H.forEach(s => { const d = new Date(s.date).toDateString(); per[d] = (per[d] || 0) + (s.seconds || 0); }); return Object.values(per).filter(x => x >= P * 60).length; },
      modesTried: new Set(H.map(s => s.mode)).size,
      coins: typeof Shop !== 'undefined' ? Shop.earned() : 0
    };
  }

  function accOf(s) {
    const m = s.metrics || {};
    if (s.extra && s.extra.noScore) return null;
    return typeof m.acc === 'number' ? m.acc : typeof m.hitRate === 'number' ? m.hitRate : null;
  }

  function bestStreak(H) {
    const days = [...new Set(H.map(s => new Date(s.date).toDateString()))].map(d => new Date(d).getTime()).sort((a, b) => a - b);
    let best = 0, cur = 0, prev = null;
    for (const d of days) {
      cur = prev !== null && Math.round((d - prev) / 86400000) <= STREAK_REST + 1 ? cur + 1 : 1;
      best = Math.max(best, cur);
      prev = d;
    }
    return best;
  }

  // ---------- Liste aller Erfolge ----------
  const LIST = [];
  function tiers(cat, icon, values, title, desc, value, lower) {
    values.forEach((v, i) => LIST.push({
      id: `${cat}-${v}`, cat, icon, tier: i + 1, target: v, lower: !!lower,
      title: title(v, i), desc: desc(v), value
    }));
  }
  const n = v => v.toLocaleString('de-DE');

  tiers('Fleiß', '🎯', [1, 10, 25, 50, 100, 200, 350, 500, 750, 1000, 1500, 2000, 3000, 5000, 10000],
    v => v === 1 ? 'Erste Runde' : `${n(v)} Runden`, v => v === 1 ? 'Spiele deine erste Runde (egal welcher Modus).' : `Spiele insgesamt ${n(v)} Runden (egal welcher Modus).`, st => st.rounds);
  tiers('Übungszeit', '⏳', [5, 15, 30, 60, 120, 240, 480, 600, 900, 1500, 3000, 4500, 6000, 9000, 12000, 18000, 30000, 60000],
    v => v < 60 ? `${v} Minuten geübt` : v === 60 ? '1 Stunde geübt' : `${n(v / 60)} Stunden geübt`, v => `Übe insgesamt ${n(v)} Minuten.`, st => st.minutes);
  tiers('Anschläge', '⌨️', [500, 2000, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000, 2500000, 5000000, 10000000, 25000000],
    v => `${n(v)} Anschläge`, v => `Tippe insgesamt ${n(v)} richtige Zeichen.`, st => st.keys);
  tiers('Dranbleiben', '📅', [2, 3, 5, 7, 10, 14, 21, 30, 45, 60, 100, 200, 365],
    v => `${v} Übungstage in Serie`, v => `Übe an ${v} Tagen. Dazwischen dürfen höchstens ${STREAK_REST} Tage Pause liegen.`, st => st.streak);
  tiers('Übungstage', '🗓️', [3, 7, 15, 30, 60, 100, 200, 300, 500, 750, 1000],
    v => `${n(v)} Übungstage`, v => `Übe an ${v} verschiedenen Tagen mindestens 10 Minuten. Pausen dazwischen sind egal.`, st => st.practiceDays(10));
  [[1, 90], [5, 90], [10, 95], [25, 95], [50, 95], [100, 98], [250, 98], [500, 98], [1000, 98], [2500, 98], [5000, 98]].forEach(([cnt, P], i) => LIST.push({
    id: `Genau-${cnt}-${P}`, cat: 'Sorgfalt', icon: '🎯', tier: Math.min(5, i + 1), target: cnt,
    title: cnt === 1 ? `Erste Runde mit ${P} %` : `${n(cnt)} Runden mit ${P} %`,
    desc: `Schaffe ${cnt === 1 ? 'eine Runde' : n(cnt) + ' Runden'} (egal welches Spiel, mind. 30 Sekunden) mit mindestens ${P} % Genauigkeit.`, value: st => st.accRounds(P)
  }));
  [1, 5, 20, 50, 100, 250, 500, 1000].forEach((cnt, i) => LIST.push({
    id: `Fehlerfrei-${cnt}`, cat: 'Fehlerfrei', icon: '💯', tier: i + 2, target: cnt,
    title: cnt === 1 ? 'Fehlerfreie Runde' : `${n(cnt)} fehlerfreie Runden`,
    desc: `Schaffe ${cnt === 1 ? 'eine Runde' : n(cnt) + ' Runden'} (mind. 30 Sekunden) mit 100 % Genauigkeit.`, value: st => st.accRounds(100)
  }));
  tiers('Ø Genauigkeit', '🎯', [80, 85, 90, 93, 95, 97],
    v => `Ø ${v} % genau`, v => `Deine letzten 20 Runden (mind. 10) sind im Durchschnitt mindestens ${v} % genau.`, st => st.avgAcc);
  tiers('Entdecker', '🧭', [3, 7, 8, 11],
    v => v === 11 ? 'Alles ausprobiert' : v === 8 ? 'Neugierig bis zuletzt' : v === 7 ? 'Weltenbummler' : 'Entdecker', v => `Spiele ${v} verschiedene Spiele/Modi.`, st => st.modesTried);
  tiers('Münzen', '🪙', [10, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000],
    v => `${n(v)} Münzen verdient`, v => `Verdiene insgesamt ${n(v)} Münzen (Ausgeben zählt nicht dagegen).`, st => st.coins);
  tiers('Lektionen', '📘', [1, 3, 5, 8, 12, 16, 20, BASE_LEVELS.length],
    v => v === BASE_LEVELS.length ? 'Alle Lektionen geschafft' : v === 1 ? 'Erste Lektion geschafft' : `${v} Lektionen geschafft`, v => `Schaffe ${v === 1 ? 'eine Lektion' : v + ' Lektionen'} mit mindestens ⭐⭐.`, st => st.lessons2);
  tiers('Sternesammler', '⭐', [3, 8, 15, BASE_LEVELS.length],
    v => v === BASE_LEVELS.length ? 'Alle Lektionen mit 3 Sternen' : `${v}× drei Sterne`, v => `Schaffe ${v} Lektionen mit ⭐⭐⭐.`, st => st.lessons3);
  const eineLekt = v => v === 1 ? 'eine Lektion' : `${v} verschiedene Lektionen`;
  tiers('Genaue Lektionen', '🎯', [1, 3, 6, 10, 15, 20, BASE_LEVELS.length],
    v => v === 1 ? 'Ganz genau' : `${v} Lektionen ganz genau`, v => `Schaffe ${eineLekt(v)} mit mindestens 98 % Genauigkeit.`, st => st.lessonsExact);
  tiers('Aufgefrischt', '🔄', [1, 3, 5, 10, 15, BASE_LEVELS.length],
    v => v === 1 ? 'Nochmal nach einer Woche' : `${v} Lektionen aufgefrischt`, v => `Wiederhole ${eineLekt(v)} frühestens nach einer Woche und hole wieder ⭐⭐.`, st => st.lessonsAgain);
  tiers('Ohne Hinsehen', '🙈', [1, 5, 10, 15, BASE_LEVELS.length],
    v => v === 1 ? 'Blind getippt' : `${v} Lektionen ohne Hilfe`, v => `Schaffe ${eineLekt(v)} mit ⭐⭐, ohne dass die Bildschirm-Tastatur zu sehen ist.`, st => st.lessonsBlind);
  tiers('Genaue Tage', '🗓️', [1, 5, 10, 25, 50, 100, 200],
    v => v === 1 ? 'Ein genauer Tag' : `${v} genaue Tage`, v => `Tippe an ${v === 1 ? 'einem Tag' : v + ' Tagen'} mindestens 5 Minuten mit durchschnittlich 95 % Genauigkeit.`, st => st.exactDays);
  tiers('Freihändig', '🧠', [5, 20, 50, 100, 250],
    v => `${v} Runden ohne Tastatur-Bild`, v => `Spiele ${v} Runden (mind. 1 Minute) mit 95 % Genauigkeit und ohne Bildschirm-Tastatur.`, st => st.blindRounds);
  tiers('Ballon-Punkte', '🎈', [500, 1000, 2500, 5000, 10000, 20000, 35000, 50000, 75000, 100000, 250000, 500000, 1000000],
    v => `${n(v)} Punkte im Ballon-Spiel`, v => `Erreiche ${n(v)} Punkte in einem Ballon-Spiel.`, st => st.balloonBest);
  [[5, 1000], [10, 2500], [25, 5000], [50, 10000], [100, 20000], [250, 35000], [500, 50000], [1000, 50000]].forEach(([cnt, P], i) => LIST.push({
    id: `Ballon-Serie-${cnt}`, cat: 'Ballon-Profi', icon: '🎈', tier: i + 1, target: cnt,
    title: `${n(cnt)} Ballon-Spiele über ${n(P)}`, desc: `Spiele ${n(cnt)} Ballon-Spiele mit mindestens ${n(P)} Punkten.`, value: st => st.balloonCount(P)
  }));
  tiers('Ballon-Level', '🎈', [3, 5, 8, 10, 13, 16, 20, 25, 30, 40, 50, 75, 100],
    v => `Ballon-Level ${v}`, v => `Erreiche Level ${v} im Ballon-Spiel.`, st => st.balloonLevel);
  tiers('Reaktion', '⚡', [1500, 1200, 1000, 850, 700, 600, 500, 450, 400, 350, 300],
    v => `Ø unter ${n(v)} ms`, v => `Schaffe eine Blitz-Reaktion-Runde (mind. 10 Treffer) mit Ø unter ${n(v)} ms.`, st => st.reactionBest, true);
  tiers('Reaktion-Level', '⚡', [3, 5, 8, 10, 13, 16, 20, 25, 30, 40, 50, 75, 100],
    v => `Reaktion Level ${v}`, v => `Erreiche Level ${v} in der Blitz-Reaktion.`, st => st.reactionLevel);
  tiers('Reaktion-Treffer', '⚡', [50, 250, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 250000, 1000000],
    v => `${n(v)} Blitz-Treffer`, v => `Triff insgesamt ${n(v)}-mal in der Blitz-Reaktion.`, st => st.reactionHits);
  tiers('Takt-Level', '🎵', [2, 3, 5, 7, 10, 13, 16, 20, 25, 30, 40, 50, 75, 100],
    v => `Takt-Tasten Level ${v}`, v => `Erreiche Level ${v} bei Takt-Tasten.`, st => st.rhythmLevel);
  tiers('Takt-Perfekt', '🎵', [50, 200, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000],
    v => `${n(v)}× Perfekt`, v => `Sammle insgesamt ${n(v)} „Perfekt!“ bei Takt-Tasten.`, st => st.rhythmPerfect);
  tiers('Takt-Punkte', '🎵', [1000, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000, 2500000, 5000000],
    v => `${n(v)} Takt-Punkte`, v => `Erreiche ${n(v)} Punkte in einer Runde Takt-Tasten.`, st => st.rhythmBest);
  tiers('Rennen-Level', '🏎️', [2, 4, 6, 8, 10, 13, 16, 20, 25, 30, 40, 50, 75, 100],
    v => `Tipp-Rennen Level ${v}`, v => `Erreiche Level ${v} im Tipp-Rennen.`, st => st.raceLevel);
  tiers('Rennen-Siege', '🏁', [3, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000],
    v => `${n(v)} Rennen gewonnen`, v => `Gewinne insgesamt ${n(v)} Rennen im Tipp-Rennen.`, st => st.raceWins);
  tiers('Tempo', '⏱️', [40, 60, 80, 100, 120, 140, 160, 180, 200, 250, 300, 350, 400, 450, 500, 600],
    v => `${v} Anschläge/Min`, v => `Schaffe ${v} Anschläge pro Minute im Tempo-Test (mind. 90 % genau).`, st => st.speedApm);
  tiers('Genauigkeit', '🎯', [90, 95, 98, 100],
    v => `${v} % genau`, v => `Schaffe einen Tempo-Test von mindestens 1 Minute mit ${v} % Genauigkeit.`, st => st.speedAcc);
  tiers('Tempo-Tests', '⏱️', [1, 5, 10, 25, 50, 100, 250, 500, 1000, 2500],
    v => v === 1 ? 'Erster Tempo-Test' : `${n(v)} Tempo-Tests`, v => `Mache ${v === 1 ? 'einen Tempo-Test' : n(v) + ' Tempo-Tests'}.`, st => st.speedCount);

  tiers('Wort-Sprint', '🔤', [10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 150],
    v => `${v} WPM`, v => `Schaffe ${v} Wörter pro Minute im Wort-Sprint (mind. 90 % genau).`, st => st.wordsWpm);
  tiers('Wörter', '🔤', [100, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000],
    v => `${n(v)} richtige Wörter`, v => `Tippe im Wort-Sprint insgesamt ${n(v)} Wörter richtig.`, st => st.wordsTotal);
  tiers('Wort-Sprints', '🔤', [1, 5, 10, 25, 50, 100, 250, 500, 1000, 2500],
    v => v === 1 ? 'Erster Wort-Sprint' : `${n(v)} Wort-Sprints`, v => `Spiele ${n(v)}× Wort-Sprint.`, st => st.wordsCount);

  // v22: Planeten-Tanz
  tiers('Planeten-Level', '🪐', [1, 3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 35],
    v => v === 35 ? 'Alle Planeten-Level' : `Planeten-Level ${v}`, v => `Schaffe Level ${v} im Planeten-Tanz.`, st => st.orbitLevel);
  tiers('Planeten-Perfekt', '🪐', [25, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000],
    v => `${n(v)}× Perfekt im Orbit`, v => `Sammle insgesamt ${n(v)} „Perfekt!“ im Planeten-Tanz.`, st => st.orbitPerfect);
  tiers('Planeten-Sterne', '⭐', [3, 10, 20, 35, 50, 70, 90, 105],
    v => v === 105 ? 'Alle Planeten-Sterne' : `${v} Planeten-Sterne`, v => `Sammle ${v} Sterne in den Leveln des Planeten-Tanzes (höchstens 3 pro Level).`, st => st.orbitStars);

  // v2.5: eigene Lieder (Takt-Tasten und Planeten-Tanz)
  tiers('Eigene Lieder', '🎧', [1, 3, 5, 10, 20],
    v => v === 1 ? 'Erstes eigenes Lied' : `${v} eigene Lieder gespielt`, v => `Spiele ${v === 1 ? 'ein eigenes Lied' : v + ' verschiedene eigene Lieder'} ganz durch (Takt-Tasten: ein ganzes Lied-Level, oder Planeten-Tanz geschafft).`, st => st.songsPlayed);
  tiers('Lieder-Sterne', '🌟', [1, 3, 5, 10],
    v => v === 1 ? 'Eigenes Lied mit ⭐⭐⭐' : `${v} eigene Lieder mit ⭐⭐⭐`, v => `Schaffe ${v === 1 ? 'ein eigenes Lied' : v + ' eigene Lieder'} im Planeten-Tanz mit drei Sternen.`, st => st.songs3);
  tiers('Lieder-Tempo', '⚡', [110, 130, 150, 180, 200],
    v => `${v} % geschafft`, v => `Schaffe ein eigenes Lied im Planeten-Tanz mit ${v} % Tempo (oder schneller).`, st => st.songSpeed);
  tiers('Lieder-Treffer', '🎯', [80, 90, 95, 100],
    v => v === 100 ? 'Ein Lied ohne Fehler' : `Lied mit ${v} % getroffen`, v => `Triff bei Takt-Tasten in einem ganzen eigenen Lied mindestens ${v} % der Steine.`, st => st.songPct);

  // v3.0: Papierflieger
  tiers('Flugweite', '✈️', [250, 750, 1500, 2500, 3500, 5000, 7500, 10000, 15000],
    v => `${n(v)} Meter weit`, v => `Fliege mit dem Papierflieger ${n(v)} Meter in einem Flug.`, st => st.flightBest);
  tiers('Reisekilometer', '🗺️', [5000, 10000, 21098, 42195, 100000, 250000, 500000, 1000000],
    v => v === 42195 ? 'Ein ganzer Marathon' : v === 21098 ? 'Halbmarathon' : `${n(v / 1000)} km geflogen`, v => `Fliege mit dem Papierflieger insgesamt ${n(v)} Meter.`, st => st.flightTotal);
  tiers('Goldene Wörter', '🥇', [5, 25, 100, 250, 1000, 2500, 5000],
    v => `${n(v)} goldene Wörter`, v => `Tippe im Papierflieger insgesamt ${n(v)} goldene Wörter ohne Fehler.`, st => st.flightGold);
  tiers('Flugkunst', '➰', [10, 20, 40, 60, 100, 200],
    v => `${v} Wörter am Stück`, v => `Tippe im Papierflieger ${v} Wörter hintereinander ohne Fehler.`, st => st.flightStreak);
  tiers('Höchsttempo', '💨', [40, 60, 80, 110, 150],
    v => `${v} km/h`, v => `Bringe deinen Papierflieger auf ${v} km/h.`, st => st.flightTop);
  tiers('Sturmflieger', '⛈️', [250, 750, 1500, 3000, 5000],
    v => `${n(v)} Meter im Sturm`, v => `Fliege bei Sturm ${n(v)} Meter weit.`, st => st.flightStorm);
  // v3.0: Tipp-Abenteuer
  const ST = typeof Stories !== 'undefined' ? Stories.LIST : [], allEnds = ST.reduce((a, x) => a + x.ends.length, 0) || 155, nSt = ST.length || 12;
  tiers('Enden-Sammlung', '📖', [1, 3, 8, 15, 30, 50, 75, 100, 130, allEnds],
    v => v === 1 ? 'Dein erstes Ende' : v === allEnds ? 'Alle Enden gefunden' : `${v} verschiedene Enden`, v => `Finde im Tipp-Abenteuer ${v === 1 ? 'ein Ende' : v + ' verschiedene Enden'}.`, st => st.storyEnds);
  tiers('Bücherregal', '📚', [2, 5, 8, nSt],
    v => v === nSt ? 'Jede Geschichte erlebt' : `${v} Geschichten erlebt`, v => `Spiele ${v} verschiedene Geschichten bis zu einem Ende.`, st => st.storyStarted);
  tiers('Kartograf', '🗝️', [1, 3, 6, nSt],
    v => v === 1 ? 'Eine Geschichte ganz erforscht' : `${v} Geschichten ganz erforscht`, v => `Finde bei ${v === 1 ? 'einer Geschichte' : v + ' Geschichten'} jedes einzelne Ende.`, st => st.storyFull);
  tiers('Seitenzahl', '📃', [10, 50, 150, 400, 1000, 2500],
    v => `${n(v)} Szenen getippt`, v => `Tippe im Tipp-Abenteuer insgesamt ${n(v)} Szenen ab.`, st => st.storyScenes);
  // v3.1: Wege an den Kreuzungen und Klavierstücke
  const allWays = ST.reduce((a, x) => a + Object.values(x.nodes).reduce((b, k) => b + k.c.length, 0), 0) || 1, nKl = typeof Klavier !== 'undefined' ? Klavier.LIST.length : 90;
  const inGroup = (g, d) => typeof Klavier !== 'undefined' ? Klavier.LIST.filter(x => x.g === g).length : d;
  tiers('Neue Wege', '🧭', [5, 20, 50, 100, 175, allWays],
    v => v === allWays ? 'Jeden Weg gegangen' : `${v} verschiedene Wege`, v => v === allWays ? `Wähle an jeder Kreuzung aller Geschichten jeden Weg einmal (${v} Wege).` : `Wähle im Tipp-Abenteuer ${v} verschiedene Wege. Auf der Karte sind neue Wege noch grau.`, st => st.storyWays);
  tiers('Klavierstücke', '🎹', [1, 3, 6, 12, 20, 30, 45, 65, nKl],
    v => v === 1 ? 'Dein erstes Klavierstück' : v === nKl ? 'Alle Klavierstücke' : `${v} Klavierstücke`, v => `Spiele bei Takt-Tasten ${v === 1 ? 'ein Klavierstück' : v + ' verschiedene Klavierstücke'} in voller Länge.`, st => st.pianoDone);
  // v3.3: Liederbuch – Volkslieder, Winter- und Festlieder
  const nVolk = inGroup('volk', 22), nFest = inGroup('fest', 7);
  tiers('Liederbuch', '🌳', [1, 5, 12, nVolk],
    v => v === 1 ? 'Ein Lied, das jeder kennt' : v === nVolk ? 'Das ganze Liederbuch' : `${v} Volkslieder`, v => `Spiele bei Takt-Tasten ${v === 1 ? 'ein Volks- oder Kinderlied' : v + ' verschiedene Volks- und Kinderlieder'} als Klavierstück in voller Länge.`, st => st.pianoVolk);
  tiers('Winterlieder', '🎄', [1, 3, nFest],
    v => v === 1 ? 'Es wird festlich' : v === nFest ? 'Alle Winter- und Festlieder' : `${v} Winter- und Festlieder`, v => `Spiele bei Takt-Tasten ${v === 1 ? 'ein Winter- oder Festlied' : v + ' verschiedene Winter- und Festlieder'} als Klavierstück in voller Länge.`, st => st.pianoFest);
  tiers('Klavier-Treffer', '🎯', [80, 90, 95, 100],
    v => v === 100 ? 'Ein Klavierstück ohne Fehler' : `Klavierstück mit ${v} % getroffen`, v => `Triff in einem ganzen Klavierstück ${v === 100 ? 'jeden Stein' : `mindestens ${v} % der Steine`}.`, st => st.pianoPct);
  tiers('Eigene Melodie', '🎶', [50, 250, 1000, 3000, 8000, 20000],
    v => `${n(v)} Töne selbst gespielt`, v => `Triff bei Takt-Tasten mit „Selbst spielen“ insgesamt ${n(v)} Steine.`, st => st.rhythmSelf);
  tiers('Geheimnisse', '🤫', [1, 3, 6, 10, 15, typeof Secrets !== 'undefined' ? Secrets.LIST.length : 21],
    v => v === 1 ? 'Da war doch was' : v >= 20 ? 'Nichts bleibt verborgen' : `${v} Geheimnisse`, v => `Entdecke ${v === 1 ? 'ein Geheimnis' : v + ' Geheimnisse'} in „Papierflieger“ und „Tipp-Abenteuer“.`, st => st.secrets);

  // v1.1: Labor (gehört zu einem Design aus dem Shop, deshalb für die Legenden nicht nötig: side)
  const nLab = typeof LabVersuche !== 'undefined' ? LabVersuche.LIST.length : 76;
  tiers('Labor-Versuche', '🧪', [1, 5, 15, 30, 50, nLab],
    v => v === 1 ? 'Dein erster Versuch' : v === nLab ? 'Chef im Labor' : `${v} Versuche geschafft`, v => `Schließe im Design „Labor“ ${v === 1 ? 'einen Versuch' : v + ' verschiedene Versuche'} ab.`, st => st.labDone);
  tiers('Entdeckungen', '✨', [5, 15, 30, 50],
    v => `${v} Entdeckungen`, v => `Finde im Design „Labor“ ${v} verschiedene Reaktionen.`, st => st.labFound);
  LIST.forEach(a => { if (a.cat === 'Labor-Versuche' || a.cat === 'Entdeckungen') a.side = true; });

  // LEGENDEN: Ziele, die man in der Schulzeit (Klasse 5 bis 9, etwa 100 bis 130 Übungsstunden) kaum erreicht.
  // Sie bleiben verborgen, bis alle normalen Erfolge geschafft sind. Hier steht je Reihe das letzte normale Ziel.
  const NORMAL = { 'Fleiß': 1500, 'Übungszeit': 6000, 'Anschläge': 1000000, 'Dranbleiben': 30, 'Übungstage': 200, 'Sorgfalt': 250, 'Fehlerfrei': 50, 'Ø Genauigkeit': 95, 'Münzen': 2500,
    'Genaue Tage': 100, 'Freihändig': 100, 'Ballon-Punkte': 35000, 'Ballon-Profi': 50, 'Ballon-Level': 16, 'Reaktion': 500, 'Reaktion-Level': 16, 'Reaktion-Treffer': 5000,
    'Takt-Level': 13, 'Takt-Perfekt': 5000, 'Takt-Punkte': 100000, 'Klavierstücke': 30, 'Liederbuch': 12, 'Klavier-Treffer': 95, 'Eigene Melodie': 3000, 'Rennen-Level': 16, 'Rennen-Siege': 250,
    'Tempo': 250, 'Tempo-Tests': 100, 'Wort-Sprint': 50, 'Wörter': 10000, 'Wort-Sprints': 100, 'Planeten-Level': 24, 'Planeten-Perfekt': 10000, 'Planeten-Sterne': 50, 'Eigene Lieder': 10,
    'Lieder-Sterne': 5, 'Lieder-Tempo': 150, 'Lieder-Treffer': 95, 'Flugweite': 5000, 'Reisekilometer': 42195, 'Goldene Wörter': 250, 'Flugkunst': 60, 'Höchsttempo': 80, 'Sturmflieger': 1500,
    'Enden-Sammlung': 75, 'Kartograf': 3, 'Neue Wege': 100, 'Seitenzahl': 400, 'Geheimnisse': 6 };
  LIST.forEach(a => { const g = NORMAL[a.cat]; if (g !== undefined && (a.lower ? a.target < g : a.target > g)) a.epic = true; });
  const BASIC = LIST.filter(a => !a.epic), LEGENDS = LIST.filter(a => a.epic);

  // ---------- Register auf der Erfolge-Seite ----------
  const GROUPS = [
    { id: 'all', icon: '🌟', label: 'Allgemein', cats: ['Fleiß', 'Übungszeit', 'Übungstage', 'Dranbleiben', 'Anschläge', 'Sorgfalt', 'Fehlerfrei', 'Ø Genauigkeit', 'Genaue Tage', 'Freihändig', 'Entdecker', 'Münzen'] },
    { id: 'lesson', icon: '📘', label: 'Lektionen', cats: ['Lektionen', 'Sternesammler', 'Genaue Lektionen', 'Aufgefrischt', 'Ohne Hinsehen'] },
    { id: 'balloon', icon: '🎈', label: 'Ballon', cats: ['Ballon-Punkte', 'Ballon-Profi', 'Ballon-Level'] },
    { id: 'reaction', icon: '⚡', label: 'Reaktion', cats: ['Reaktion', 'Reaktion-Level', 'Reaktion-Treffer'] },
    { id: 'rhythm', icon: '🎵', label: 'Takt-Tasten', cats: ['Takt-Level', 'Takt-Perfekt', 'Takt-Punkte', 'Klavierstücke', 'Liederbuch', 'Winterlieder', 'Klavier-Treffer', 'Eigene Melodie'] },
    { id: 'race', icon: '🏎️', label: 'Tipp-Rennen', cats: ['Rennen-Level', 'Rennen-Siege'] },
    { id: 'speed', icon: '⏱️', label: 'Tempo-Test', cats: ['Tempo', 'Genauigkeit', 'Tempo-Tests'] },
    { id: 'words', icon: '🔤', label: 'Wort-Sprint', cats: ['Wort-Sprint', 'Wörter', 'Wort-Sprints'] },
    { id: 'orbit', icon: '🪐', label: 'Planeten-Tanz', cats: ['Planeten-Level', 'Planeten-Perfekt', 'Planeten-Sterne'] },
    { id: 'flight', icon: '✈️', label: 'Papierflieger', cats: ['Flugweite', 'Reisekilometer', 'Goldene Wörter', 'Flugkunst', 'Höchsttempo', 'Sturmflieger'] },
    { id: 'story', icon: '📖', label: 'Tipp-Abenteuer', cats: ['Enden-Sammlung', 'Bücherregal', 'Kartograf', 'Neue Wege', 'Seitenzahl'] },
    { id: 'lab', icon: '🧪', label: 'Labor', cats: ['Labor-Versuche', 'Entdeckungen'] },
    { id: 'secret', icon: '🤫', label: 'Geheimnisse', cats: ['Geheimnisse'] },
    { id: 'songs', icon: '🎧', label: 'Eigene Lieder', cats: ['Eigene Lieder', 'Lieder-Sterne', 'Lieder-Tempo', 'Lieder-Treffer'] }
  ];

  // ---------- Auswertung ----------
  function reached(a, st) {
    const v = a.value(st);
    return a.lower ? v > 0 && v <= a.target : v >= a.target;
  }

  function progressOf(a, st) {
    const v = a.value(st);
    if (a.lower) return v > 0 ? Math.min(1, a.target / v) : 0;
    return Math.min(1, v / a.target);
  }

  function earned() { return Store.get('achievements', {}); }
  function count() { return Object.keys(earned()).length; }
  // Alle normalen Erfolge geschafft? Dann erscheinen die Legenden.
  const allBasic = (got = earned()) => BASIC.every(a => a.side || got[a.id]);
  const basicCount = (got = earned()) => BASIC.filter(a => got[a.id]).length;
  // Sichtbar sind normale Erfolge und Legenden, die schon offen oder früher erreicht worden sind
  const visible = (a, got, open) => !a.epic || open || !!got[a.id];
  // Schon freigeschaltete Belohnungen behalten, obwohl die Schwellen gestiegen sind (c = Erfolge des alten Stands)
  function keepOld(c = count()) {
    const keep = new Set(Store.get('unlockKeep', []));
    UNLOCKS.forEach(u => { if (u.was && c >= u.was) keep.add(u.type + ':' + u.id); });
    Store.set('unlockKeep', [...keep]);
  }
  const kept = u => Store.get('unlockKeep', []).includes(u.type + ':' + u.id);
  const open = (u, c = count()) => c >= u.at || kept(u);

  // Prüft und speichert neue Erfolge. Gibt die neu erreichten zurück.
  function check() {
    const st = stats();
    const got = earned();
    const fresh = [];
    const take = list => { for (const a of list) if (!got[a.id] && reached(a, st)) { got[a.id] = new Date().toISOString(); fresh.push(a); } };
    take(BASIC);
    if (allBasic(got)) take(LEGENDS);
    if (fresh.length) Store.set('achievements', got);
    if (typeof Finale !== 'undefined') Finale.maybeShow();   // v17: alles geschafft → großes Finale
    return fresh;
  }

  function isUnlocked(type, id) {
    const u = UNLOCKS.find(x => x.type === type && x.id === id);
    return !u || open(u);
  }

  function nextUnlock() { return UNLOCKS.find(u => !open(u)) || null; }

  function unlockNote(freshCount) {
    const c = count();
    const newly = UNLOCKS.filter(u => u.at > c - freshCount && u.at <= c && !kept(u));
    return newly.length ? `<div style="margin-top:6px">🔓 Freigeschaltet: <b>${newly.map(u => u.label).join(', ')}</b> – auswählbar unter ⚙️ Einstellungen.</div>` : '';
  }

  // die nächsten Ziele (am weitesten fortgeschritten zuerst)
  function nextGoals(k = 3) {
    const st = stats(), got = earned();
    const all = allBasic(got), todo = LIST.filter(a => !got[a.id] && (all || !a.epic));
    // pro Kategorie nur die nächste Stufe
    const seen = new Set(), firsts = [];
    for (const a of todo) { if (!seen.has(a.cat)) { seen.add(a.cat); firsts.push(a); } }
    return firsts.map(a => ({ a, p: progressOf(a, st), v: a.value(st) })).sort((x, y) => y.p - x.p).slice(0, k);
  }

  function goalHTML({ a, p, v }) {
    const shown = a.lower ? (v ? `Bestwert ${n(v)} ms` : 'noch kein Wert') : `${n(Math.min(v, a.target))} / ${n(a.target)}`;
    return `<div class="goal"><span class="goal-icon">${a.icon}</span><div class="goal-body">
      <b>${escapeHTML(a.title)}</b><small>${escapeHTML(a.desc)}</small>
      <div class="goal-bar"><div style="width:${Math.round(p * 100)}%"></div></div><small>${shown}</small></div></div>`;
  }

  // ---------- Startseiten-Kasten ----------
  function renderHome(el) {
    const c = count(), got = earned(), legends = allBasic(got), total = legends ? LIST.length : BASIC.length, have = legends ? c : basicCount(got), nu = nextUnlock();
    el.innerHTML = `
      <div class="path-head">
        <div><div class="section-title" style="margin:0">🏅 Erfolge: ${have} von ${total}</div>
        <small class="picker-info">${nu ? `Noch ${nu.at - c} Erfolg${nu.at - c === 1 ? '' : 'e'} bis: <b>${nu.label}</b>` : 'Alles freigeschaltet – stark!'}</small></div>
        <button class="btn secondary small" data-go-ach>Alle Erfolge ansehen</button>
      </div>
      <div class="goal-bar big"><div style="width:${Math.round((have / total) * 100)}%"></div></div>
      <div class="goals">${nextGoals(3).map(goalHTML).join('')}</div>`;
    el.querySelector('[data-go-ach]').onclick = () => App.show('achievements');
  }

  // ---------- Erfolge-Seite ----------
  let tab = 'all';

  function latest() {
    const got = earned();
    let best = null;
    for (const id in got) { const a = LIST.find(x => x.id === id); if (a && (!best || got[id] > got[best.id])) best = a; }
    return best;
  }

  // Großes Medaillen-Feld für den zuletzt erreichten Erfolg (mit Animation)
  function renderHero() {
    const el = document.getElementById('ach-hero');
    const a = latest(), got = earned();
    if (!a) { el.innerHTML = '<div class="ach-hero empty"><div class="medal-big t1">🏅</div><div class="ach-hero-text"><b>Noch kein Erfolg</b><small>Spiel deine erste Runde – dann erscheint hier deine erste Medaille!</small></div></div>'; return; }
    const isNew = (Store.get('seenAch', '') || '') < got[a.id];
    Store.set('seenAch', got[a.id]);
    const d = new Date(got[a.id]);
    el.innerHTML = `<div class="ach-hero ${isNew ? 'fresh' : ''}">
      <div class="medal-stage">
        <div class="medal-rays"></div>
        <div class="medal-ribbon"></div>
        <div class="medal-big t${Math.min(a.tier, 5)}${a.epic ? ' epic' : ''}"><span>${a.icon}</span></div>
        ${Array.from({ length: 14 }, (_, i) => `<i class="spark" style="--a:${i * 360 / 14}deg;--d:${(i % 4) * 0.08}s"></i>`).join('')}
      </div>
      <div class="ach-hero-text">
        <small>${isNew ? '🎉 Neu erreicht!' : 'Dein letzter Erfolg'}</small>
        <b>${escapeHTML(a.title)}</b>
        <span>${escapeHTML(a.desc)}</span>
        <small>erreicht am ${d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</small>
        <div class="btn-row"><button class="btn small ok" data-cert="${a.id}">📄 Urkunde als PDF</button>
        <button class="btn small secondary" data-replay>🔁 Nochmal abspielen</button></div>
      </div></div>`;
    if (isNew) setTimeout(() => Sound.fanfare(), 300);
    el.querySelector('[data-replay]').onclick = () => {
      const h = el.querySelector('.ach-hero');
      h.classList.remove('play'); void h.offsetWidth; h.classList.add('play'); Sound.fanfare();
    };
    el.querySelector('[data-cert]').onclick = () => PDF.achievement(a, got[a.id]);
    requestAnimationFrame(() => { const h = el.querySelector('.ach-hero'); if (h) h.classList.add('play'); });
  }

  function renderPage() {
    const st = stats(), got = earned(), c = count(), legends = allBasic(got), lg = LEGENDS.filter(a => got[a.id]).length;
    document.getElementById('ach-summary').innerHTML = `<b>${basicCount(got)}</b> von ${BASIC.length} Erfolgen erreicht` +
      (legends || lg ? ` · 💎 <b>${lg}</b>${legends ? ` von ${LEGENDS.length}` : ''} Legenden` : '<br><small>💎 Hast du alle geschafft, erscheinen die Legenden: Ziele für echte Meister</small>');
    if (legends && typeof Finale !== 'undefined') {
      document.getElementById('ach-summary').innerHTML += ` – <b>${lg >= LEGENDS.length ? "wirklich alles geschafft!" : "alle normalen Erfolge geschafft!"}</b> <button class="btn small primary" id="ach-finale">🎆 Finale noch einmal erleben</button>`;
      document.getElementById('ach-finale').onclick = () => Finale.open();
    }
    renderHero();
    const tabs = document.getElementById('ach-tabs');
    tabs.innerHTML = GROUPS.map(g => {
      const items = LIST.filter(a => g.cats.includes(a.cat) && visible(a, got, legends));
      const done = items.filter(a => got[a.id]).length;
      return `<button class="ach-tab ${g.id === tab ? 'sel' : ''}" data-tab="${g.id}"><span>${g.icon}</span><b>${g.label}</b><small>${done}/${items.length}</small></button>`;
    }).join('') + (() => { const r = rewards(c); return `<button class="ach-tab reward-tab ${tab === 'rewards' ? 'sel' : ''}" data-tab="rewards"><span>🎁</span><b>Freischaltbar</b><small>${r.open} offen</small></button>`; })();
    tabs.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; Sound.click(); renderPage(); });
    // v15: Belohnungs-Pfad – auf jeder Seite der Erfolge sichtbar
    let road = document.getElementById('ach-road');
    if (!road) { road = document.createElement('div'); road.id = 'ach-road'; tabs.parentNode.insertBefore(road, tabs); }
    road.innerHTML = roadHTML(c);
    const sc = road.querySelector('.road-scroll'), me = road.querySelector('.road-me');
    if (sc && me) sc.scrollLeft = Math.max(0, me.offsetLeft - sc.clientWidth / 2);
    road.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; Sound.click(); renderPage(); });
    if (tab === 'rewards') { renderRewards(c); return; }
    const group = GROUPS.find(g => g.id === tab) || GROUPS[0];
    const cats = group.cats.filter(cat => LIST.some(a => a.cat === cat && visible(a, got, legends)));
    document.getElementById('ach-list').innerHTML = gameSkinsHTML(tab) + cats.map(cat => {
      const items = LIST.filter(a => a.cat === cat && visible(a, got, legends));
      const done = items.filter(a => got[a.id]).length;
      return `<div class="panel ach-cat"><h3>${items[0].icon} ${cat} <small>${done}/${items.length}</small></h3><div class="ach-items">` +
        items.map(a => {
          const ok = !!got[a.id];
          const p = ok ? 1 : progressOf(a, st);
          return `<div class="ach ${ok ? 'ok' : ''}" title="${escapeHTML(a.desc)}">
            <div class="ach-medal t${Math.min(a.tier, 5)}${a.epic ? ' epic' : ''}">${ok ? a.icon : '🔒'}</div>
            <div class="ach-body"><b>${escapeHTML(a.title)}${a.epic ? '<span class="ach-legend-tag">💎 Legende</span>' : ''}</b><small>${ok ? 'erreicht am ' + new Date(got[a.id]).toLocaleDateString('de-DE') : escapeHTML(a.desc)}</small>
            ${ok ? `<button class="btn tiny ok" data-cert="${a.id}" title="Urkunde als PDF herunterladen">📄 Urkunde</button>` : `<div class="goal-bar"><div style="width:${Math.round(p * 100)}%"></div></div>`}</div></div>`;
        }).join('') + '</div></div>';
    }).join('') + (tab === 'all' ? `<div class="panel ach-cat"><h3>🔓 Freischaltungen durch Erfolge</h3><div class="unlocks">${UNLOCKS.filter(u => u.at > 0).map(u =>
      `<div class="unlock ${open(u, c) ? 'on' : ''}"><span>${open(u, c) ? '🔓' : '🔒'}</span><b>${u.label}</b><small>ab ${u.at} Erfolgen</small></div>`).join('')}</div></div>` : '');
    document.getElementById('ach-list').querySelectorAll('[data-cert]').forEach(b => b.onclick = () => {
      const a = LIST.find(x => x.id === b.dataset.cert);
      if (a) PDF.achievement(a, got[a.id]);
    });
  }

  // ---------- v15: Belohnungs-Pfad (jeder Erfolg bringt dich ein Feld weiter) ----------
  function roadHTML(c) {
    const list = UNLOCKS.filter(u => u.at > 0);
    const steps = [...new Set(list.map(u => u.at))].sort((a, b) => a - b);
    const next = list.find(u => !open(u, c));
    // gleiche Abstände zwischen den Stationen; „Du“ steht anteilig zwischen zwei Stationen
    const GAP = 104, W = 60 + (steps.length) * GAP;
    const pos = v => {
      if (v <= 0) return 30;
      let i = steps.findIndex(a => a > v);
      if (i === -1) return 30 + steps.length * GAP;
      const a0 = i ? steps[i - 1] : 0;
      return 30 + (i + (v - a0) / (steps[i] - a0)) * GAP;
    };
    const nodes = steps.map(at => {
      const us = list.filter(u => u.at === at), ok = us.every(u => open(u, c)), isNext = next && next.at === at;
      const ic = us.map(u => u.type === 'theme' ? '🎨' : '🔊').join('');
      const name = us.map(u => u.label.replace(/^[^A-Za-zÄÖÜäöü„]+/, '').replace(/^(Design|Soundpaket) /, '').replace(/-Design$/, '').replace(/[„“]/g, '')).join(' + ');
      return `<div class="road-node ${ok ? 'ok' : ''} ${isNext ? 'next' : ''}" style="left:${pos(at)}px" title="${escapeHTML(us.map(u => u.label).join(', '))}">
        <i>${ic}</i><b>${at}</b><small>${escapeHTML(name)}</small></div>`;
    }).join('');
    const head = next ? `<b>Nächste Belohnung:</b> ${escapeHTML(next.label)} – <b>noch ${next.at - c} Erfolg${next.at - c === 1 ? '' : 'e'}</b>` : '<b>Alles freigeschaltet – stark!</b>';
    return `<div class="panel road"><div class="road-head"><span>🎁 Dein Belohnungs-Pfad</span><span class="road-next">${head}</span><button class="btn small secondary" data-tab="rewards">Alle Belohnungen ansehen ▶</button></div>
      <div class="road-scroll"><div class="road-track" style="width:${W}px"><div class="road-line"></div><div class="road-fill" style="width:${(pos(c) - 30).toFixed(0)}px"></div>
      ${nodes}<div class="road-me" style="left:${pos(c)}px"><span>Du</span><em>${c}</em></div></div></div>
      <small class="muted">Jeder Erfolg bringt dich ein Stück weiter. 🎨 = Design, 🔊 = Soundpaket. Spiel-Hintergründe und Autos stehen bei den einzelnen Spielen.</small></div>`;
  }
  // Freischaltbare Spiel-Hintergründe direkt bei den Erfolgen des Spiels zeigen
  const SKIN_GAME = { balloon: 'balloon', reaction: 'reaction', rhythm: 'rhythm', race: 'race', orbit: 'orbit', flight: 'flight', story: 'story' };
  function gameSkinsHTML(tabId) {
    let html = '';
    const g = SKIN_GAME[tabId];
    if (g && typeof Cosmetics !== 'undefined' && Cosmetics.SKINS[g]) {
      const r = rewards(count());
      html += rewardSection(`🖼️ Hintergründe für ${GAME_NAME[g]} – so schaltest du sie frei`, r.skins[g] || []);
      if (g === 'race') html += rewardSection('🏎️ Autos für den Showroom', r.cars, 'Schnellere Autos gibt es nur für Tempo – nicht für Münzen.');
    }
    if (tabId === 'flight') html += rewardSection('✈️ Modelle für die Flieger-Werkstatt', planes(), 'Neue Modelle gibt es nur für geflogene Meter – nicht für Münzen.');
    if (tabId === 'secret') html += Secrets.panelHTML();
    if (tabId === 'speed') {
      const r = rewards(count());
      html += rewardSection('🏎️ Autos durch Tempo (auch im Tempo-Test)', r.cars);
      if (typeof TEXTS !== 'undefined') {
        const done = History.forMode('speed').length;
        const tx = TEXTS.map(t => ({ label: '📄 ' + t.title, ok: done >= t.unlock, p: t.unlock ? Math.min(1, done / t.unlock) : 1, need: t.unlock ? `nach ${t.unlock} Tempo-Tests` : 'sofort frei', now: `${Math.min(done, t.unlock)} / ${t.unlock}` }));
        html += rewardSection('📄 Texte für den Tempo-Test', tx);
      }
    }
    return html;
  }

  // ---------- Alles, was man noch freischalten kann (zur Motivation) ----------
  const GAME_NAME = { balloon: '🎈 Ballon-Spiel', reaction: '⚡ Blitz-Reaktion', rhythm: '🎵 Takt-Tasten', race: '🏎️ Tipp-Rennen', orbit: '🪐 Planeten-Tanz', flight: '✈️ Papierflieger', story: '📖 Tipp-Abenteuer' };
  function planes() {
    const b = Hangar.bestDist(), t = Hangar.totalDist();
    return Hangar.MODELS.filter(m => m.best || m.total).map(m => { const goal = m.total || m.best, v = m.total ? t : b; return { label: '✈️ ' + m.label, ok: v >= goal, p: Math.min(1, v / goal), need: Hangar.modelNeed(m), now: `${Math.min(v, goal).toLocaleString('de-DE')} / ${goal.toLocaleString('de-DE')} m` }; });
  }
  function rewards(c) {
    const ach = UNLOCKS.filter(u => u.at > 0).map(u => ({ label: u.label, ok: open(u, c), p: Math.min(1, c / u.at), need: `ab ${u.at} Erfolgen`, now: `${Math.min(c, u.at)}/${u.at}` }));
    const skins = {};
    for (const g in Cosmetics.SKINS) {
      skins[g] = Cosmetics.SKINS[g].filter(sk => sk.need).map(sk => {
        const ok = Cosmetics.unlocked(g, sk), v = Cosmetics.value(g, sk.need.type), goal = sk.need.value;
        const p = ok ? 1 : sk.need.type === 'avg' ? (isFinite(v) ? Math.min(0.99, goal / v) : 0) : Math.min(0.99, v / goal);
        const now = sk.need.type === 'avg' ? (isFinite(v) ? `bisher Ø ${v} ms` : 'noch kein Wert') : `${Math.min(v, goal).toLocaleString('de-DE')} / ${goal.toLocaleString('de-DE')}`;
        return { label: sk.label, ok, p, need: Cosmetics.NEED_TEXT[sk.need.type](goal), now };
      });
    }
    const best = typeof Garage !== 'undefined' ? Garage.bestApm() : 0;
    const cars = typeof Garage !== 'undefined' ? Garage.BODIES.filter(b => b.apm > 0).map(b => ({ label: b.label, ok: best >= b.apm, p: Math.min(1, best / b.apm), need: `${b.apm} Anschläge/Min (Tempo-Test oder Tipp-Rennen)`, now: `${Math.min(best, b.apm)} / ${b.apm}` })) : [];
    const shopOpen = typeof Shop !== 'undefined' ? Shop.ITEMS.filter(i => !i.legacy && i.price > 0 && !Shop.owns(i)) : [];
    const all = ach.concat(...Object.values(skins), cars);
    return { ach, skins, cars, shopOpen, open: all.filter(x => !x.ok).length + shopOpen.length, total: all.length };
  }
  function rewardCard(x) {
    return `<div class="reward ${x.ok ? 'on' : ''}"><div class="rw-top"><span>${x.ok ? '🔓' : '🔒'}</span><b>${escapeHTML(x.label)}</b></div>
      <small>${escapeHTML(x.need)}</small>${x.ok ? '<small class="rw-ok">✓ freigeschaltet</small>' : `<div class="goal-bar"><div style="width:${Math.round(x.p * 100)}%"></div></div><small class="rw-now">${escapeHTML(x.now)}</small>`}</div>`;
  }
  function rewardSection(title, list, sub) {
    if (!list.length) return '';
    const sorted = list.slice().sort((a, b) => (a.ok - b.ok) || (b.p - a.p));   // am nächsten dran zuerst
    return `<div class="panel ach-cat"><h3>${title} <small>${list.filter(x => x.ok).length}/${list.length}</small></h3>${sub ? `<p class="muted">${sub}</p>` : ''}<div class="rewards">${sorted.map(rewardCard).join('')}</div></div>`;
  }
  function renderRewards(c) {
    const r = rewards(c);
    const next = r.ach.concat(...Object.values(r.skins), r.cars).filter(x => !x.ok).sort((a, b) => b.p - a.p).slice(0, 3);
    const byType = {};
    r.shopOpen.forEach(i => { const k = i.type === 'skin' ? 'Spiel-Hintergründe' : i.type === 'theme' ? 'Designs' : i.type === 'sound' ? 'Soundpakete' : i.type === 'avatar' ? 'Profilbilder' : i.type === 'planet' ? 'Planeten' : i.type === 'hangar' ? 'Flieger-Werkstatt (Papier, Sticker, Spuren)' : 'Garage (Farben, Muster, Flammen)'; (byType[k] = byType[k] || []).push(i); });
    document.getElementById('ach-list').innerHTML =
      (next.length ? `<div class="panel ach-cat reward-next"><h3>🎯 Als Nächstes erreichbar</h3><div class="rewards">${next.map(rewardCard).join('')}</div></div>` : '') +
      rewardSection('🏅 Durch Erfolge', r.ach, 'Designs und Soundpakete werden mit jeder Menge gesammelter Erfolge freigeschaltet.') +
      Object.keys(r.skins).map(g => rewardSection(`🖼️ Hintergründe ${GAME_NAME[g]}`, r.skins[g])).join('') +
      rewardSection('🏎️ Autos für die Garage', r.cars, 'Schnellere Autos gibt es nur für Tempo – nicht für Münzen.') +
      rewardSection('✈️ Modelle für die Flieger-Werkstatt', planes(), 'Neue Modelle gibt es nur für geflogene Meter – nicht für Münzen.') +
      `<div class="panel ach-cat"><h3>🪙 Im Münz-Shop</h3><p class="muted">Noch ${r.shopOpen.length} Dinge zu kaufen – du hast 🪙 ${Shop.balance()}.</p>
        <div class="rewards">${Object.entries(byType).map(([k, l]) => { const cheap = Math.min(...l.map(i => i.price)); return `<div class="reward"><div class="rw-top"><span>🛒</span><b>${k}</b></div><small>${l.length} noch nicht gekauft</small><small class="rw-now">ab 🪙 ${cheap}</small></div>`; }).join('')}</div>
        <div class="btn-row"><button class="btn primary" data-go="shop">🪙 Zum Münz-Shop</button> <button class="btn secondary" data-go="garage">🏎️ Zum Showroom</button> <button class="btn secondary" data-go="hangar">✈️ Zur Flieger-Werkstatt</button></div></div>`;
    document.getElementById('ach-list').querySelectorAll('[data-go]').forEach(b => b.onclick = () => App.show(b.dataset.go));
  }

  return { LIST, BASIC, LEGENDS, GROUPS, allBasic, basicCount, keepOld, check, count, earned, latest, isUnlocked, nextUnlock, unlockNote, renderHome, renderPage, stats };
})();
