// =====================================================================
// STATISTIK (v17): Kennzahlen über alles, was gespielt wurde.
// Wird im Profil („📊 Meine Statistik“) und im großen Finale benutzt.
// =====================================================================

const Stats = (() => {
  const $ = id => document.getElementById(id);
  const n = v => Math.round(v).toLocaleString('de-DE');
  const WD = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  const dayKey = d => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  const fmtDate = d => new Date(d).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
  function dur(sec) {
    sec = Math.round(sec || 0);
    if (sec < 60) return sec + ' s';
    const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
    if (!h) return m + ' Min.';
    return `${h} Std.${m ? ' ' + m + ' Min.' : ''}`;
  }

  // ---------- Berechnen ----------
  // demo = Beispielwerte (nur für die Vorschau des Finales, ändert nichts)
  function compute(demo) {
    if (demo) return demoStats();
    const H = History.all(), S0 = History.sum();
    const ex = (s, k) => (s.extra && typeof s.extra[k] === 'number' ? s.extra[k] : 0);
    const by = m => H.filter(s => s.mode === m);
    const maxOf = (arr, f) => arr.reduce((a, s) => Math.max(a, f(s) || 0), 0);
    const seconds = H.reduce((a, s) => a + (s.seconds || 0), 0) + S0.sec;
    const keys = H.reduce((a, s) => a + ex(s, 'keys'), 0) + S0.keys;
    // Tage
    const perDay = {};
    H.forEach(s => { const k = dayKey(s.date); perDay[k] = (perDay[k] || 0) + (s.seconds || 0); });
    const days = Object.keys(perDay).sort();
    let bestStreak = 0, cur = 0, prev = null, streakEnd = null;
    for (const d of days) {
      const t = new Date(d + 'T12:00:00').getTime();
      cur = prev !== null && Math.round((t - prev) / 86400000) <= STREAK_REST + 1 ? cur + 1 : 1;
      if (cur > bestStreak) { bestStreak = cur; streakEnd = d; }
      prev = t;
    }
    const maxDay = days.reduce((a, d) => perDay[d] > (a ? perDay[a] : -1) ? d : a, null);
    // Spiele
    const modeSec = {};
    H.forEach(s => { modeSec[s.mode] = (modeSec[s.mode] || 0) + (s.seconds || 0); });
    const fav = Object.entries(modeSec).sort((a, b) => b[1] - a[1])[0];
    const hours = new Array(24).fill(0), wds = new Array(7).fill(0);
    H.forEach(s => { const d = new Date(s.date); hours[d.getHours()] += s.seconds || 0; wds[d.getDay()] += s.seconds || 0; });
    const favHour = H.length ? hours.indexOf(Math.max(...hours)) : null;
    const favWd = H.length ? wds.indexOf(Math.max(...wds)) : null;
    const accs = H.filter(s => (s.seconds || 0) >= 30 && !(s.extra && s.extra.noScore)).map(s => s.metrics && (typeof s.metrics.acc === 'number' ? s.metrics.acc : s.metrics.hitRate)).filter(x => typeof x === 'number');
    const longest = H.reduce((a, s) => (s.seconds || 0) > (a ? a.seconds : 0) ? s : a, null);
    const reactV = by('reaction').filter(s => ex(s, 'hits') >= 10).map(s => s.metrics.reaction).filter(x => x > 0);
    // Buchstaben
    const life = typeof KeyStats !== 'undefined' && KeyStats.letters ? KeyStats.letters() : { chars: {}, err: 0 };
    const letters = Object.entries(life.chars || {}).filter(([k]) => /^[a-zäöüß]$/i.test(k));
    const lower = {};
    letters.forEach(([k, v]) => { const l = k.toLowerCase(); lower[l] = (lower[l] || 0) + v; });
    const letterList = Object.entries(lower).sort((a, b) => b[1] - a[1]);
    const caps = letters.filter(([k]) => k !== k.toLowerCase()).reduce((a, [, v]) => a + v, 0);
    const spaces = (life.chars || {})[' '] || 0;
    const digits = Object.entries(life.chars || {}).filter(([k]) => /^[0-9]$/.test(k)).reduce((a, [, v]) => a + v, 0);
    const lp = Store.get('lessonProgress', {});
    const achBasic = Achievements.BASIC.length, ach = Achievements.allBasic() ? Achievements.count() : Achievements.basicCount(), achAll = Achievements.LIST.length, achTotal = Achievements.allBasic() ? achAll : Achievements.BASIC.length;
    const got = Achievements.earned();
    const achDates = Object.values(got).sort();
    return {
      demo: false,
      name: (typeof Profile !== 'undefined' && Profile.name()) || 'Du',
      rounds: H.length + S0.n, seconds, keys, words: Math.round(keys / 5),
      first: H.length ? H[0].date : null, last: H.length ? H[H.length - 1].date : null,
      days: days.length, bestStreak, streakEnd,
      maxDay: maxDay ? { date: maxDay, sec: perDay[maxDay] } : null,
      avgDay: days.length ? seconds / days.length : 0,
      avgRound: H.length ? seconds / H.length : 0,
      longest: longest ? { sec: longest.seconds, mode: longest.mode, date: longest.date } : null,
      fav: fav ? { mode: fav[0], sec: fav[1] } : null,
      modes: Object.entries(modeSec).map(([m, sec]) => ({ m, sec, rounds: by(m).length })).sort((a, b) => b.sec - a.sec),
      favHour, favWd,
      avgAcc: accs.length ? accs.reduce((a, b) => a + b, 0) / accs.length : null,
      perfectRounds: accs.filter(a => a >= 100).length,
      best: {
        apm: History.best('speed', 'apm') || 0,
        wpm: maxOf(by('words'), s => s.metrics.wpm),
        balloonScore: maxOf(by('balloon'), s => s.metrics.score), balloonLevel: maxOf(by('balloon'), s => ex(s, 'level')),
        reaction: reactV.length ? Math.min(...reactV) : 0, reactionLevel: maxOf(by('reaction'), s => ex(s, 'level')),
        rhythmScore: maxOf(by('rhythm'), s => s.metrics.score), rhythmLevel: maxOf(by('rhythm'), s => ex(s, 'level')),
        raceLevel: maxOf(by('race'), s => ex(s, 'level')),
        orbitScore: maxOf(by('orbit'), s => s.metrics.score), orbitLevel: maxOf(by('orbit'), s => ex(s, 'level')),
        flight: maxOf(by('flight'), s => s.metrics.dist)
      },
      perfects: by('rhythm').reduce((a, s) => a + ex(s, 'perfect'), 0),
      raceWins: by('race').reduce((a, s) => a + ex(s, 'wins'), 0),
      sprintWords: by('words').reduce((a, s) => a + ex(s, 'words'), 0),
      orbitStars: Object.values(Store.get('orbit_progress', {})).reduce((a, x) => a + (x.stars || 0), 0), orbitTotal: typeof Orbit !== 'undefined' ? Orbit.levelCount() : 35,
      flightTotal: by('flight').reduce((a, s) => a + (s.metrics.dist || 0), 0), storyEnds: Story.counts().ends, storyAll: Story.counts().all,
      speedTests: by('speed').length,
      lessons: BASE_LEVELS.filter(l => lp[l.id] && lp[l.id].stars >= 2).length, lessons3: BASE_LEVELS.filter(l => lp[l.id] && lp[l.id].stars >= 3).length, lessonsTotal: BASE_LEVELS.length,
      ach, achTotal, achAll, achBasic, firstAch: achDates[0] || null, lastAch: achDates[achDates.length - 1] || null,
      coins: typeof Shop !== 'undefined' ? Shop.earned() : 0,
      letterList, letterTotal: letterList.reduce((a, [, v]) => a + v, 0), caps, spaces, digits, letterErr: life.err || 0, letterSince: life.since || null
    };
  }

  function demoStats() {
    const L = 'enirstadhulcgmobwfkzpvüäößjyxq'.split('');
    const letterList = L.map((l, i) => [l, Math.round(612000 / Math.pow(i + 1, 0.9))]);
    return {
      demo: true, name: 'Alex Beispiel', rounds: 2841, seconds: 412 * 3600 + 25 * 60, keys: 3964210, words: 792842,
      first: '2026-09-08T10:15:00', last: '2028-06-24T13:40:00', days: 391, bestStreak: 74, streakEnd: '2027-11-30',
      maxDay: { date: '2027-03-14', sec: 3 * 3600 + 12 * 60 }, avgDay: 63 * 60 + 13, avgRound: 8 * 60 + 42,
      longest: { sec: 58 * 60, mode: 'rhythm', date: '2027-12-21T15:00:00' },
      fav: { mode: 'rhythm', sec: 131 * 3600 }, modes: [['rhythm', 131], ['race', 84], ['speed', 63], ['words', 52], ['balloon', 41], ['orbit', 33], ['flight', 27], ['story', 24], ['reaction', 22], ['lesson', 19]].map(([m, h], i) => ({ m, sec: h * 3600, rounds: 900 - i * 85 })),
      favHour: 16, favWd: 2, avgAcc: 97.4, perfectRounds: 512,
      best: { apm: 512, wpm: 152, balloonScore: 1084300, balloonLevel: 104, reaction: 288, reactionLevel: 101, rhythmScore: 5230400, rhythmLevel: 103, raceLevel: 102, orbitScore: 912400, orbitLevel: 35, flight: 6214 }, flightTotal: 318400, storyEnds: 141, storyAll: 155,
      orbitStars: 105, orbitTotal: 35,
      perfects: 1003512, raceWins: 5210, sprintWords: 1004120, speedTests: 2560, lessons: BASE_LEVELS.length, lessons3: BASE_LEVELS.length, lessonsTotal: BASE_LEVELS.length,
      ach: Achievements.LIST.length, achTotal: Achievements.LIST.length, achAll: Achievements.LIST.length, achBasic: Achievements.BASIC.length, firstAch: '2026-09-08T10:31:00', lastAch: '2028-06-24T13:52:00', coins: 104500,
      letterList, letterTotal: letterList.reduce((a, [, v]) => a + v, 0), caps: 402113, spaces: 610422, digits: 51230, letterErr: 61200, letterSince: '2026-09-08T10:15:00'
    };
  }

  const modeName = m => (MODES[m] ? MODES[m].icon + ' ' + MODES[m].label : m);
  const hourText = h => h === null ? '–' : `${String(h).padStart(2, '0')}–${String((h + 1) % 24).padStart(2, '0')} Uhr`;

  // ---------- Bausteine ----------
  const tile = (icon, val, label, sub) => `<div class="st-tile"><span class="st-ic">${icon}</span><b>${val}</b><span>${label}</span>${sub ? `<small>${sub}</small>` : ''}</div>`;

  function tilesHTML(s) {
    return `<div class="st-tiles">` +
      tile('⌨️', n(s.keys), 'richtige Anschläge', `≈ ${n(s.keys / 1800)} Buchseiten`) +
      tile('📝', n(s.words), 'Wörter (≈)', '1 Wort = 5 Anschläge') +
      tile('⏳', dur(s.seconds), 'Übungszeit gesamt', `in ${n(s.rounds)} Runde${s.rounds === 1 ? '' : 'n'}`) +
      tile('🗓️', n(s.days), 'Übungstage', s.first ? 'seit ' + fmtDate(s.first) : '') +
      tile('🔥', n(s.bestStreak) + (s.bestStreak === 1 ? ' Tag' : ' Tage'), 'längste Serie', s.streakEnd ? 'bis ' + fmtDate(s.streakEnd) : '') +
      tile('🏆', s.maxDay ? dur(s.maxDay.sec) : '–', 'Rekord-Tag', s.maxDay ? fmtDate(s.maxDay.date) : '') +
      tile('⏱️', dur(s.avgDay), 'Ø pro Übungstag', `Ø ${dur(s.avgRound)} pro Runde`) +
      tile('🎯', s.avgAcc === null ? '–' : String(Math.round(s.avgAcc * 10) / 10).replace('.', ',') + ' %', 'Ø Genauigkeit', `${n(s.perfectRounds)} Runde${s.perfectRounds === 1 ? '' : 'n'} mit 100 %`) +
      tile('🏅', `${n(s.ach)} / ${n(s.achTotal)}`, 'Erfolge', '') +
      `</div>`;
  }

  function recordsHTML(s) {
    const B = s.best, ms = v => v ? n(v) + ' ms' : '–', z = v => v ? n(v) : '–';
    const rows = [
      ['⏱️', 'Bester Tempo-Test (Anschläge/Min, ab 90 % genau)', z(B.apm)], ['🔤', 'Wort-Sprint (WPM)', z(B.wpm)],
      ['🎈', 'Ballon-Spiel', B.balloonScore ? `${n(B.balloonScore)} Punkte · Level ${B.balloonLevel}` : '–'],
      ['⚡', 'Blitz-Reaktion', B.reaction || B.reactionLevel ? `Ø ${ms(B.reaction)} · Level ${B.reactionLevel}` : '–'],
      ['🎵', 'Takt-Tasten', B.rhythmScore ? `${n(B.rhythmScore)} Punkte · Level ${B.rhythmLevel}` : '–'],
      ['🏎️', 'Tipp-Rennen', B.raceLevel ? `Level ${B.raceLevel} · ${n(s.raceWins)} Siege` : '–'],
      ['✈️', 'Papierflieger', B.flight ? `${n(B.flight)} m weit · ${n(s.flightTotal)} m insgesamt` : '–'],
      ['📖', 'Tipp-Abenteuer', s.storyEnds ? `${n(s.storyEnds)} von ${n(s.storyAll)} Enden gefunden` : '–'],
      ['🪐', 'Planeten-Tanz', B.orbitLevel || B.orbitScore ? `${n(B.orbitScore)} Punkte · Level ${B.orbitLevel} · ${n(s.orbitStars)} von ${n(s.orbitTotal * 3)} ⭐` : '–'],
      ['📘', 'Lektionen', `${s.lessons} von ${s.lessonsTotal} geschafft · ${s.lessons3}× ⭐⭐⭐`],
      ['✨', 'Perfekt bei Takt-Tasten', z(s.perfects)], ['🔤', 'Richtige Wörter im Wort-Sprint', z(s.sprintWords)], ['🪙', 'Münzen verdient', z(s.coins)]
    ];
    return `<div class="st-records">${rows.map(([i, l, v]) => `<div><span>${i}</span><span>${l}</span><b>${v}</b></div>`).join('')}</div>`;
  }

  function habitsHTML(s) {
    const maxSec = Math.max(1, ...s.modes.map(x => x.sec));
    return `<div class="st-habits">
      <div class="st-facts">
        <div>💖 <span>Lieblingsspiel</span><b>${s.fav ? modeName(s.fav.mode) : '–'}</b></div>
        <div>🕓 <span>Lieblings-Uhrzeit</span><b>${hourText(s.favHour)}</b></div>
        <div>📅 <span>Lieblings-Wochentag</span><b>${s.favWd === null ? '–' : WD[s.favWd]}</b></div>
        <div>🏃 <span>Längste Runde</span><b>${s.longest ? dur(s.longest.sec) + ' · ' + modeName(s.longest.mode) : '–'}</b></div>
      </div>
      <div class="st-modes">${s.modes.length ? s.modes.map(x => `<div class="st-mode"><span>${modeName(x.m)}</span><div class="st-bar"><div style="width:${Math.max(3, x.sec / maxSec * 100)}%"></div></div><small>${dur(x.sec)} · ${n(x.rounds)} Runden</small></div>`).join('') : '<p class="muted">Noch keine Runden.</p>'}</div>
    </div>`;
  }

  const up = l => l === 'ß' ? 'ß' : l.toUpperCase();
  // Tastatur-Wärmebild: je öfter ein Buchstabe getippt wurde, desto kräftiger
  function lettersHTML(s) {
    if (!s.letterTotal) return '<p class="muted">Sobald du tippst, zählt TippFit hier jeden Buchstaben mit.</p>';
    const map = Object.fromEntries(s.letterList), max = s.letterList[0][1];
    const rows = ['qwertzuiopü', 'asdfghjklöä', 'yxcvbnm', 'ß'];
    const pad = ['0', '18px', '46px', '0'];
    const key = l => { const v = map[l] || 0, a = v / max; return `<div class="st-key${a > 0.55 ? ' hot' : ''}" style="--a:${(0.08 + a * 0.92).toFixed(2)}" title="${up(l)}: ${n(v)}×"><b>${up(l)}</b><small>${v >= 10000 ? n(v / 1000) + ' T' : n(v)}</small></div>`; };
    const top = s.letterList.slice(0, 5), rare = s.letterList.slice(-3).reverse();
    return `<div class="st-letters">
      <div class="st-kb">${rows.slice(0, 3).map((r, i) => `<div class="st-row" style="padding-left:${pad[i]}">${[...r].map(key).join('')}${i === 2 ? key('ß') : ''}</div>`).join('')}</div>
      <div class="st-letter-facts">
        <div><b>🥇 Am häufigsten:</b> ${top.map(([l, v], i) => `<span class="st-chip">${i + 1}. ${up(l)} <small>${n(v)}×</small></span>`).join(' ')}</div>
        <div><b>🦄 Am seltensten:</b> ${rare.map(([l, v]) => `<span class="st-chip">${up(l)} <small>${n(v)}×</small></span>`).join(' ')}</div>
        <div class="st-mini">
          <span>🔠 Großbuchstaben <b>${n(s.caps)}</b></span><span>␣ Leertaste <b>${n(s.spaces)}</b></span><span>🔢 Ziffern <b>${n(s.digits)}</b></span><span>🔤 Buchstaben <b>${n(s.letterTotal)}</b></span>
        </div>
        ${s.letterSince && !s.demo ? `<small class="muted">Buchstaben gezählt seit ${fmtDate(s.letterSince)}.</small>` : ''}
      </div></div>`;
  }

  function renderProfile() {
    const box = $('prof-stats');
    if (!box) return;
    const s = compute();
    box.innerHTML = tilesHTML(s) +
      `<h4 class="st-h">🏆 Meine Rekorde</h4>` + recordsHTML(s) +
      `<h4 class="st-h">🎮 Wie ich übe</h4>` + habitsHTML(s) +
      `<h4 class="st-h">🔤 Meine Buchstaben</h4>` + lettersHTML(s);
  }

  return { compute, renderProfile, tilesHTML, recordsHTML, habitsHTML, lettersHTML, dur, fmtDate, n, modeName };
})();
