// =====================================================================
// SPIEL: TAKT-TASTEN (fortlaufend)
// Steine fallen im Takt der Musik in Spuren. Jede Spur = eine Taste.
// Drück die Taste, wenn der Stein die Linie erreicht; lange Steine halten.
// Nach jedem Lied kommt das nächste Level: schneller und dichter.
// Verpasste Steine kosten ein Herz. 30 Treffer in Folge geben eins zurück.
// =====================================================================

(() => {
  const START_TEMPO = { veryslow: 0.45, slow: 0.6, medium: 0.75, fast: 0.9 };
  const WINDOW = { perfect: 0.075, good: 0.15, ok: 0.21 };
  const FONT = '"Atkinson Hyperlegible", "Segoe UI", sans-serif';
  let canvas, ctx, keyboard, W = 0, H = 0;
  let cfg = null, s = null, rafId = null;
  const $ = id => document.getElementById(id);

  // Alle Lieder (eingebaut + eigene) mit Schwierigkeit, sortiert von leicht nach extrem schwer
  function allSongs() {
    const built = SONGS.map(x => ({ value: x.id, title: x.title, tier: songTier(x), nps: songNps(x), custom: false }))
      .concat(Klavier.LIST.map(x => ({ value: 'piano:' + x.id, title: x.title, by: lastName(x.comp), len: x.len, tier: tierOf(x.nps), nps: x.nps, custom: false, piano: x.id, group: x.g || 'mehr' })));
    const own = SongLib.playable('rhythm').map(m => ({ value: 'custom:' + m.id, title: (m.title || 'Eigenes Lied') + (m.artist ? ' – ' + m.artist : ''),
      tier: SongLib.tier(m, 'rhythm'), nps: (SongLib.rate(m, 'rhythm') || { nps: 99 }).nps, bpm: (SongLib.rate(m, 'rhythm') || { bpm: 0 }).bpm, custom: true }));
    return built.concat(own).sort((a, b) => a.nps - b.nps);
  }

  const lastName = c => c.replace(/\s*\(.*$/, '').replace(/ Bartholdy$/, '').split(' ').pop();
  // Name in der Auswahl: Klavierstücke mit Komponist, Länge und bestem Ergebnis
  function choiceLabel(x, best) {
    if (!x.piano) return `${x.title}${x.bpm ? ` (${x.bpm} BPM)` : ''}`;
    const b = best[x.piano];
    return `${x.title} – ${x.by} (${fmtT(x.len)})${b ? ` · ⭐ ${b.pct} %` : ''}`;
  }

  // v3.2: drei getrennte Listen – TippFit-Lieder, Klavierstücke, eigene Lieder. Jede für sich von leicht nach schwer.
  const SOURCES = {
    tippfit: { all: 'all', tier: 'tier:', name: 'TippFit-Lieder', has: x => !x.custom && !x.piano },
    klavier: { all: 'piano', tier: 'ptier:', name: 'Klavierstücke', has: x => !!x.piano },
    eigene:  { all: 'own', tier: 'otier:', name: 'eigenen Lieder', has: x => x.custom }
  };
  // v3.3: Klavierstücke stehen nach Bekanntheit in Gruppen, innerhalb jeder Gruppe von leicht nach schwer
  const PGROUPS = [['hit', '⭐', 'Bekannte Klassiker'], ['volk', '🌳', 'Volks- und Kinderlieder'], ['fest', '🎄', 'Winter und Feste'], ['mehr', '🎼', 'Weitere Klavierstücke']];
  const PICK = { tippfit: 'songT', klavier: 'songP', eigene: 'songE' };
  const songsOf = src => allSongs().filter(SOURCES[src].has);
  function songChoices(src) {
    const S = SOURCES[src], list = songsOf(src), best = Klavier.best();
    const out = [[S.all, `📈 Alle ${S.name} nacheinander (${list.length})`]];
    const adj = { 1: 'leichten', 2: 'mittleren', 3: 'schweren', 4: 'extrem schweren' };
    if (src === 'klavier') {
      for (const t of DIFF_TIERS) {
        const n = list.filter(x => x.tier.tier === t.tier).length;
        if (n > 1) out.push([S.tier + t.tier, `${t.icon} Alle ${adj[t.tier]} nacheinander (${n})`]);
      }
      for (const [id, icon, name] of PGROUPS) {
        const l = list.filter(x => x.group === id);
        if (!l.length) continue;
        out.push(['group', `${icon} ${name}`], ['pgroup:' + id, `${icon} ${name}: alle nacheinander (${l.length})`]);
        l.forEach(x => out.push([x.value, `${x.tier.icon} ${choiceLabel(x, best)}`]));
      }
      return out;
    }
    for (const t of DIFF_TIERS) {
      const inTier = list.filter(x => x.tier && x.tier.tier === t.tier);
      if (!inTier.length) continue;
      out.push(['group', `${t.icon} ${t.label}`]);
      if (inTier.length > 1) out.push([S.tier + t.tier, `${t.icon} Alle ${adj[t.tier]} nacheinander (${inTier.length})`]);
      inTier.forEach(x => out.push([x.value, `${t.icon} ${choiceLabel(x, best)}`]));
    }
    const unrated = list.filter(x => !x.tier);
    if (unrated.length) {
      out.push(['group', '⚪ wird noch bewertet']);
      unrated.forEach(x => out.push([x.value, x.title]));
    }
    return out;
  }
  // Welches Lied gilt? Das der gewählten Liste. Einstellungen von vor 3.2 kannten nur eine gemeinsame Liste.
  function syncState(st) {
    if (st.quelle && !SOURCES[st.quelle]) st.quelle = 'tippfit';   // unbekannte Liste: die erste nehmen
    if (st.song && !st.v32) {
      const old = String(st.song), own = old.startsWith('custom:'), pia = old === 'piano' || old.startsWith('piano:');
      st.quelle = own ? 'eigene' : pia ? 'klavier' : 'tippfit'; st[PICK[st.quelle]] = old;
    }
    st.v32 = true;
    st.song = st[PICK[st.quelle]] || SOURCES[st.quelle].all;
  }
  const isOwn = st => st.quelle === 'eigene', isPiano = st => st.quelle === 'klavier';

  Games.register('rhythm', {
    title: 'Takt-Tasten', icon: '🎵', usesKeys: true, maxKeys: 10, minKeys: 2,
    lead: 'Steine fallen im Takt der Musik in deine Spuren. Drück die passende Taste genau dann, wenn ein Stein die Linie berührt – ' +
          'bei langen Steinen gedrückt halten. Bei den eingebauten Liedern spielst du die Melodie selbst. Nach jedem Lied geht es ins nächste Level: schneller und schwerer. Verpasste Steine kosten ein Herz.',
    defaultKeys: 'asdfjklö',
    presets: [
      { value: 'r-home', label: 'Grundreihe: a s d f j k l ö', keys: 'asdfjklö' },
      { value: 'r-home10', label: 'Grundreihe + g h (10 Tasten)', keys: 'asdfghjklö' },
      { value: 'r-index', label: 'Zeigefinger: r t f g – z u h j', keys: 'rtfgzuhj' },
      { value: 'r-top', label: 'Obere Reihe: q w e r t z u i o p', keys: 'qwertzuiop' },
      { value: 'r-bottom', label: 'Untere Reihe: y x c v b n m , . -', keys: 'yxcvbnm,.-' },
      { value: 'r-left', label: 'Linke Hand: q w e r t a s d f g', keys: 'qwertasdfg' },
      { value: 'r-right', label: 'Rechte Hand: z u i o p h j k l ö', keys: 'zuiophjklö' },
      { value: 'r-ei', label: 'Grundreihe + e i (Mittelfinger oben)', keys: 'asdfeijklö' },
      { value: 'r-ru', label: 'f j + r u t z g h (Zeigefinger oben)', keys: 'frtgjuzh' }
    ],
    options: [
      { id: 'quelle', type: 'seg', label: 'Welche Musik?', short: 'Musik von', def: 'tippfit',
        choices: [['tippfit', '🎵 TippFit-Lieder'], ['klavier', '🎹 Klavierstücke'], ['eigene', '🎧 Eigene Lieder']] },
      { id: 'songT', type: 'select', label: '🎵 TippFit-Lied', short: 'Lied', def: 'all', choices: () => songChoices('tippfit'), showIf: st => !isOwn(st) && !isPiano(st),
        note: 'Bekannte Melodien (gemeinfrei) und eigene Stücke von TippFit, gespielt von einem kleinen Orchester.' },
      { id: 'songP', type: 'select', label: '🎹 Klavierstück', short: 'Lied', def: 'piano', choices: () => songChoices('klavier'), showIf: isPiano,
        note: 'Klavierstücke für beide Hände auf einem Konzertflügel: bekannte Klassiker, Volkslieder, Winter- und Festlieder und mehr. ⭐ = dein bestes Ergebnis.' },
      { id: 'songE', type: 'custom', label: '🎧 Eigenes Lied', short: 'Lied', def: 'own', render: renderOwn, showIf: isOwn,
        sum: c => { const x = songChoices('eigene').find(y => y[0] === c.songE); return x ? x[1] : 'Alle eigenen Lieder'; } },
      { id: 'selbst', type: 'check', label: '🎹 Selbst spielen: Deine Tasten machen die Melodie', short: 'Selbst spielen', def: true, showIf: st => !isOwn(st),
        note: 'Die Begleitung läuft von allein, die Melodie spielst du. Getroffen = richtiger Ton, danebengedrückt = falscher Ton, verpasst = Stille. Aus: Das Lied spielt von allein weiter. Tipp: Kabel-Kopfhörer oder Lautsprecher nehmen, über Bluetooth kommt dein Ton zu spät.' },
      { id: 'klang', type: 'seg', label: '🎻 Klang', short: 'Klang', def: 'orig', showIf: st => !isOwn(st) && !isPiano(st),
        choices: [['orig', '🎻 wie im Original'], ['klavier', '🎹 alles auf dem Klavier']],
        note: '„Alles auf dem Klavier“ spielt die TippFit-Lieder als Klavierfassung auf dem Konzertflügel.' },
      { id: 'nachnoten', type: 'check', label: '🎼 Genau an die Noten halten', short: 'Nach Noten', def: false, showIf: isPiano,
        note: 'Aus (Standard): Wie viele Töne zu Steinen werden, richtet sich nach der Schwierigkeit des Stücks und dem Level. An: Jeder Ton der Melodie ist ein Stein, und derselbe Ton liegt auf derselben Taste (tief = links, hoch = rechts; nur in sehr schnellen Läufen rückt er eine Taste weiter). Das ist bei schnellen Stücken deutlich schwerer.' },
      { id: 'laenge', type: 'seg', label: 'Länge der Klavierstücke', short: 'Länge', def: 'ganz', advanced: true, showIf: isPiano,
        choices: [['ganz', '🎼 ganzes Stück'], ['kurz', '✂️ Kurzfassung (etwa 1 Minute)']] },
      { id: 'speed', type: 'seg', label: 'Start-Tempo', short: 'Start-Tempo', def: 'slow',
        choices: [['veryslow', '🐌 45 %'], ['slow', '🐢 60 %'], ['medium', '🐇 75 %'], ['fast', '🚀 90 %']] },
      { id: 'drift', type: 'check', label: '⏩ Im Lied langsam schneller werden', short: 'Im Lied schneller', def: true, showIf: noLoop,
        note: 'Das Tempo steigt während des Lieds ganz gleichmäßig an, ohne Stufen. Wie stark, stellst du unter „Weitere Einstellungen“ ein. Aus: Das Tempo bleibt das ganze Lied gleich.' },
      { id: 'driftrate', type: 'range', label: '⏩ Wie viel schneller pro Minute?', short: 'Schneller pro Minute', def: 4, min: 1, max: 12, step: 0.5, unit: '%', advanced: true, showIf: st => noLoop(st) && !!st.drift,
        note: 'Normal sind 4 % pro Minute, also 1 % alle 15 Sekunden: Ein Lied, das mit 60 % beginnt, ist nach drei Minuten bei 72 %.' },
      { id: 'lives', type: 'seg', label: 'Herzen', def: '5', choices: [['3', '❤️ 3'], ['4', '❤️ 4'], ['5', '❤️ 5'], ['inf', '💚 unendlich']],
        note: '„Unendlich“ ist zum Üben und zählt nicht für Bestwerte.' },
      { id: 'regain', type: 'check', label: '💖 Herz zurückgewinnen (alle 30 Treffer in Folge)', short: 'Herz zurückgewinnen', def: true, advanced: true },
      { id: 'holds', type: 'check', label: 'Lange Töne gedrückt halten', short: 'Halten', def: true },
      { id: 'rich', type: 'check', label: '🎶 Zwischentöne (viel mehr Steine)', short: 'Zwischentöne', def: false,
        note: 'Hier kommt wirklich alles, was noch spielbar ist: bei TippFit-Liedern Melodie und Begleitung, bei Klavierstücken jeder Ton beider Hände, bei eigenen Liedern zusätzlich Melodie, Akkorde und Schlagzeug. Das ist richtig schwer. Zwei Steine auf einmal kommen nur, wenn „Zwei Tasten gleichzeitig“ an ist.' },
      { id: 'chords', type: 'seg', label: 'Zwei Tasten gleichzeitig', short: 'Zwei Tasten', def: 'off',
        choices: [['off', '1️⃣ aus'], ['hands', '🙌 ja – linke + rechte Hand'], ['any', '✌️ ja – auch gleiche Hand']], advanced: true,
        note: 'Bei kräftigen Schlägen kommen zwei Steine auf einmal. Es sind immer zwei verschiedene Finger (z. B. f + j), nie derselbe Finger (z. B. d + e). „Linke + rechte Hand“ ist leichter. Beide Steine getroffen = ✌️ Extrapunkte.' },
      { id: 'lanemode', type: 'seg', label: '🎹 Spuren bei eigenen Liedern', short: 'Spuren', def: 'pitch', advanced: true, showIf: isOwn,
        choices: [['pitch', '🎼 nach Tonhöhe'], ['inst', '🥁 nach Instrument']],
        note: 'Nach Tonhöhe (Standard): tiefe Töne links, helle rechts. Nach Instrument (nur mit 🌀 Quasar): Bassdrum und Bass links, Snare und Akkorde in der Mitte, Gesang/Melodie und Hi-Hat rechts.' },
      { id: 'engine', type: 'select', label: 'Takt-Erkennung für eigene Lieder', short: 'Erkennung', def: 'auto', showIf: isOwn, choices: () => SongLib.engineChoices('rhythm'),
        note: 'Nur für hochgeladene Lieder, nur für diese Runde. Passen die Steine nicht ganz genau zur Musik, hilft der Feinabgleich unter ⚙️ Einstellungen → 🎧 Ton-Abgleich (für alle Lieder) oder beim Lied unter „erweitert“ (nur dieses Lied). „Wie eingestellt“ nimmt die Version aus ⚙️ Einstellungen → Eigene Lieder (oder die beim Lied unter „erweitert“ gewählte). 🌟 Pulsar = erste Erkennung, 💫 Nova 4.1 = wenig Zwischentöne, ✨ Nova 4.2 = mehr Zwischentöne, 🌠 Nova 4.3 = sehr voll mit Melodie und Gesang, gleichzeitige Töne auf beide Hände. 🌀 Quasar 5.3 (Standard) = findet jeden echten Anschlag – ohne Ton kein Stein; die Steine folgen dem Lied (ruhige Stellen ruhig, Drops voll), schnelle Töne auf zwei Finger verteilt.' },
      { id: 'practice', type: 'select', label: '🧪 Übungsabschnitt (Test)', short: 'Übungsabschnitt', def: 'off', showIf: st => String(st.song).startsWith('custom:'),
        choices: [['off', 'aus – das ganze Lied, Level für Level'], ['drop', '🔥 die Stelle mit dem meisten Schwung (Drop)'], ['q1', '1. Viertel des Lieds'], ['q2', '2. Viertel'], ['q3', '3. Viertel'], ['q4', '4. Viertel']],
        note: '🧪 <b>Testfunktion</b> – noch nicht perfekt: Die Stelle wird automatisch aus der Musik gesucht und liegt vielleicht nicht genau da, wo du sie erwartest. Ein Abschnitt (höchstens 30 Sekunden) läuft immer wieder hintereinander (Schleife), mit denselben Steinen. So kannst du eine schwere Stelle in Ruhe üben. Nur für eigene Lieder.' },
      { id: 'pfaster', type: 'check', label: '⏩ Übungsabschnitt bei jeder Wiederholung 5 % schneller', short: 'Schleife schneller', def: false, showIf: st => String(st.song).startsWith('custom:') && st.practice && st.practice !== 'off' },
      { id: 'skin', type: 'select', label: 'Hintergrund', def: 'standard', choices: () => Cosmetics.choices('rhythm'),
        note: 'Weitere Hintergründe schaltest du mit guten Ergebnissen in diesem Spiel frei – oder kaufst sie im 🪙 Münz-Shop.' },
      'capitals', 'kb', 'finger'
    ],
    syncState,
    validate: st => isOwn(st) && !songsOf('eigene').length ? 'Du hast noch kein eigenes Lied. Füge zuerst eins hinzu oder wähle oben „TippFit-Lieder“ oder „Klavierstücke“.' : null,
    start
  });

  function noLoop(st) { return !String(st.song).startsWith('custom:') || !st.practice || st.practice === 'off'; }
  // Auswahl der eigenen Lieder – oder, wenn es noch keine gibt, der Weg dorthin
  function renderOwn(g, st, save) {
    const list = songChoices('eigene'), none = !songsOf('eigene').length;
    if (none) {
      g.innerHTML = '<span class="opt-title">🎧 Eigenes Lied</span><p class="own-none">Du hast noch kein eigenes Lied.</p><button type="button" class="btn secondary">➕ Lied hinzufügen</button>';
      g.querySelector('button').onclick = () => { App.show('settings'); const el = $('set-songs'); if (el) el.scrollIntoView(); };
      return;
    }
    if (!list.some(c => c[0] === st.songE)) st.songE = 'own';
    g.innerHTML = `<span class="opt-title">🎧 Eigenes Lied</span><select class="field" aria-label="Eigenes Lied">${selectOptions(list, st.songE)}</select>`;
    g.querySelector('select').onchange = e => { st.songE = e.target.value; save(); };
  }

  function setupCanvas() {
    if (canvas) return;
    canvas = $('rhythm-canvas');
    ctx = canvas.getContext('2d');
    keyboard = new ScreenKeyboard($('rhythm-kb'));
    window.addEventListener('resize', resize);
    window.addEventListener('blur', () => { if (s && s.running && !s.over && App.current() === 'rhythm') pause(true); });
    document.querySelector('[data-pause=rhythm]').addEventListener('click', () => pause(true));
  }

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    // v2.2: bei „ganze Breite“ ist das Spielfeld nur so breit wie die Spuren plus etwas Rand
    const wrap = canvas.parentElement, nl = s && s.lanes ? s.lanes.length : 8;
    if (wrap) wrap.style.maxWidth = document.documentElement.dataset.pagew === 'full' ? Math.max(640, nl * 84 + 260) + 'px' : '';
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0) return;
    W = rect.width; H = rect.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // ---------- Liederliste ----------
  function songEntry(id) {
    if (id.startsWith('custom:')) {
      const m = SongLib.get(id.slice(7));
      return m && !m.missing ? { custom: true, id: m.id, title: m.title || 'Eigenes Lied', credit: SongLib.creditOf(m), meta: m, tier: SongLib.tier(m, 'rhythm', cfg && cfg.engine),
        engine: SongLib.engineFor(m, 'rhythm', cfg && cfg.engine) } : null;
    }
    if (id.startsWith('piano:')) {
      const x = Klavier.get(id.slice(6));
      return x ? { custom: false, piano: true, id: x.id, title: `${x.title} – ${lastName(x.comp)}`, credit: `${x.title} – ${x.source}`, song: x, tier: tierOf(x.nps) } : null;
    }
    const x = SONGS.find(y => y.id === id);
    return x ? { custom: false, id: x.id, title: x.title, credit: `Melodie: ${x.title} – ${x.source}`, song: x, tier: songTier(x) } : null;
  }

  function playlist() {
    if (cfg.song.startsWith('pgroup:')) {
      const l = songsOf('klavier').filter(x => x.group === cfg.song.slice(7)).map(x => songEntry(x.value)).filter(Boolean);
      if (l.length) return l;
    }
    for (const src of Object.keys(SOURCES)) {
      const S = SOURCES[src];
      if (cfg.song !== S.all && !cfg.song.startsWith(S.tier)) continue;
      const t = cfg.song === S.all ? 0 : +cfg.song.slice(S.tier.length);
      const l = songsOf(src).filter(x => !t || (x.tier && x.tier.tier === t)).map(x => songEntry(x.value)).filter(Boolean);
      if (l.length) return l;
    }
    const e = songEntry(cfg.song) || songEntry(SONGS[0].id);
    return [e];
  }

  // ---------- Steine erzeugen ----------
  function laneMapper(values, lanes) {
    const sorted = [...new Set(values)].sort((a, b) => a - b);
    return v => sorted.length === 1 ? Math.floor(lanes / 2) : Math.round((sorted.indexOf(v) * (lanes - 1)) / (sorted.length - 1));
  }

  function makeTile(time, end, lane) {
    let upper = false;
    const key = s.lanes[lane];
    if (cfg.capitals && key.toUpperCase() !== key && key !== 'ß' && Math.random() < 0.25) upper = true;
    // Ton-Abgleich: Lautsprecher/Kopfhörer verzögern den Ton – die Steine kommen dann genauso viel später
    // v2.5: bei eigenen Liedern zusätzlich der Lied-Feinabgleich (alle Lieder + dieses Lied)
    const lat = songLat();
    return { time: time + lat, end: end + lat, hold: end > time, lane, upper, state: 'open' };
  }

  function songLat() {
    const set = Settings.get(), own = s.entry && s.entry.custom ? (set.syncSong || 0) + ((s.entry.meta && s.entry.meta.offset) || 0) : 0;
    return ((set.latency || 0) + own) / 1000;
  }

  // v3.2: Fließendes Tempo. T = Tempo am Anfang, k = Zuwachs je Sekunde.
  // Nach t Sekunden ist man im Lied an der Stelle u = T·t + k·t²/2; umgekehrt liefert at(u) die Zeit zur Stelle u.
  // Höchstes Tempo (Einstellungen → Lernen): Ab da wird es nicht mehr schneller, es kommen nur noch mehr Steine dazu.
  const topTempo = () => { const v = +Settings.get().maxTempo; return v > 0 ? v / 100 : Infinity; };
  function makeWarp(T, k) {
    const cap = topTempo(); if (T >= cap) k = 0;
    const tc = k > 0 ? (cap - T) / k : Infinity, uc = tc < Infinity ? T * tc + k * tc * tc / 2 : Infinity;   // ab hier gilt das höchste Tempo
    return { k, tc, at: u => k > 0 ? (u <= uc ? (-T + Math.sqrt(Math.max(0, T * T + 2 * k * u))) / k : tc + (u - uc) / cap) : u / T, tempo: t => Math.min(cap, T + k * Math.max(0, t)) };
  }
  // v3.3: Starttempo des Levels. Es geht genau dort weiter, wo das letzte Lied aufgehört hat (ohne Runden). War das Lied
  // so kurz, dass weniger als ein normaler Level-Schritt dazukam, gibt es diesen Schritt. Eigene Aufnahmen steigen über
  // 120 % nur halb so stark (sonst klingt es zu hoch).
  function levelTempo(own) {
    if (!s.startT) return tempoFor(s.level);
    const step = tempoFor(s.level) - tempoFor(s.level - 1);
    return Math.min(topTempo(), Math.max(s.endT || 0, s.startT + step * (own && s.startT > 1.2 ? 0.5 : 1)));
  }
  const pct1 = x => (Math.round(x * 1000) / 10).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' %';
  const driftK = () => cfg.drift ? Math.min(12, Math.max(0, +cfg.driftrate || 4)) / 100 / 60 : 0;

  // Schnelle Töne nie zweimal hintereinander mit demselben Finger: Der spätere Stein rückt auf die nächste Taste
  // eines anderen Fingers. „Derselbe Ton auf derselben Taste“ bleibt erlaubt, solange dafür Zeit ist.
  function spreadFingers(tiles) {
    const F = s.lanes.map(k => fingerOf(k) || k), n = F.length;
    if (new Set(F).size < 2) return tiles;
    const L = tiles.filter(t => !t.chord).sort((a, b) => a.time - b.time);
    for (let i = 1; i < L.length; i++) {
      const p = L[i - 1], t = L[i], dt = t.time - p.time;
      if (F[t.lane] !== F[p.lane] || dt >= (t.lane === p.lane ? 0.2 : 0.3)) continue;
      const nx = L[i + 1], ch = tiles.filter(x => x.chord && Math.abs(x.time - t.time) < 0.01).map(x => F[x.lane]);
      let best = -1, cost = 1e9;
      for (let l = 0; l < n; l++) {
        if (F[l] === F[p.lane] || ch.includes(F[l])) continue;
        const c = Math.abs(l - t.lane) + (nx && nx.time - t.time < 0.3 && F[nx.lane] === F[l] ? 1.5 : 0);
        if (c < cost) { cost = c; best = l; }
      }
      if (best >= 0) { t.lane = best; if (t.upper && upperKey(s.lanes[best]) === s.lanes[best]) t.upper = false; }
    }
    return tiles;
  }

  // when: Schlag → Zeit. Jeder Stein merkt sich mit „b“ seinen Schlag im Lied (für „Selbst spielen“).
  function tilesForSynth(song, when, arr) {
    const { notes, totalBeats } = parseSong(song);
    const laneOf = laneMapper(notes.map(n => n.freq), s.lanes.length);
    const out = [];
    const put = (b, end, lane, more) => { const t = Object.assign(makeTile(when(b), end, lane), { b }, more); out.push(t); return t; };
    notes.forEach(n => {
      const time = when(n.beat);
      const hold = cfg.holds && n.dur >= 2;
      const lane = laneOf(n.freq);
      put(n.beat, hold ? when(n.beat + n.dur * 0.8) : time, lane);
      // Doppel-Stein auf dem ersten Schlag im Takt
      if (cfg.chords !== 'off' && !hold && Math.abs(((n.beat - (song.pickup || 0)) % song.beatsPerBar)) < 0.01) {
        const l2 = chordPartner(lane);
        if (l2 >= 0) put(n.beat, time, l2, { chord: true });
      }
    });
    if (cfg.rich) {
      // Zwischentöne: überall dort, wo die Begleitung klingt und die Hände Zeit haben
      const at = new Map();
      if (arr) arr.events.forEach(e => { const b = Math.round(e.b * 48) / 48; at.set(b, Math.max(at.get(b) || 0, e.m)); });
      else for (let b = 0; b < totalBeats; b++) at.set(b, 0);
      const ms = [...new Set([...at.values()])].sort((x, y) => x - y), busy = out.map(t => t.time), solo = out.length;
      const lat = songLat(), whole = b => Math.abs(b - Math.round(b)) < 0.02;
      [...at.entries()].sort((x, y) => whole(y[0]) - whole(x[0]) || x[0] - y[0]).forEach(([b, m], i) => {
        const time = when(b) + lat;
        if (busy.some(p => Math.abs(time - p) < 0.16)) return;
        busy.push(time);
        put(b, when(b), arr ? Math.round(ms.indexOf(m) / Math.max(1, ms.length - 1) * (s.lanes.length - 1)) : i * 3 % s.lanes.length, { extra: true });
      });
      // Haltesteine enden vor dem nächsten Zwischenton
      for (const t of out) if (t.hold) {
        const nx = Math.min(...out.filter(x => x.extra && x.time > t.time).map(x => x.time), 1e9);
        if (nx < t.end + 0.16) { t.end = nx - 0.16; if (t.end - t.time < 0.45) { t.end = t.time; t.hold = false; } }
      }
      // Spielt die Begleitung fast nur zusammen mit der Melodie, kommt sie als zweiter Stein dazu (andere Hand)
      // – aber nur, wenn „Zwei Tasten gleichzeitig“ an ist (v3.3)
      if (arr && cfg.chords !== 'off' && out.length < solo * 1.3) {
        for (const t of out.filter(x => !x.chord && !x.extra && whole(x.b) && at.has(Math.round(x.b * 48) / 48))) {
          if (out.some(x => x !== t && x.chord && x.b === t.b) || arr.events.filter(e => Math.abs(e.b - t.b) < 0.03).length < 2) continue;
          t.hold = false; t.end = t.time;
          const l2 = chordPartner(t.lane); if (l2 >= 0) put(t.b, when(t.b), l2, { chord: true });
        }
      }
      // nicht zweimal schnell dieselbe Taste
      out.sort((x, y) => x.time - y.time);
      for (let i = 1; i < out.length; i++) { const p = out[i - 1], t = out[i]; if (!t.chord && !p.chord && t.lane === p.lane && t.time - p.time < 0.26) { const e = t.extra ? t : p.extra ? p : null; if (e) { e.lane = e.lane + 1 < s.lanes.length ? e.lane + 1 : e.lane - 1; e.upper = false; } } }
    }
    return out;
  }

  // v3.1: Klavierstücke. Spuren folgen der Melodie. „An die Noten halten“: jeder Melodieton ein Stein, gleicher Ton =
  // gleiche Taste. In allen Fällen liegt jeder Stein genau auf einem Ton des Stücks. at: Stelle im Stück (s) → Zeit (s)
  function tilesForPiano(song, t0, level, at) {
    const picked = Klavier.pick(song.id, { level, at, notes: !!cfg.nachnoten, rich: !!cfg.rich, tier: tierOf(song.nps).tier, short: cfg.laenge === 'kurz' });
    const T = picked.map(o => at(o.t));
    const n = s.lanes.length, hand = l => (fingerOf(s.lanes[l]) || 'L')[0], two = new Set(s.lanes.map((k, i) => hand(i))).size > 1;
    let lanes;
    if (cfg.nachnoten) { const map = Klavier.pitchLanes(picked.map(o => o.m), n); lanes = picked.map(o => map(o.m));
      // schnelle Läufe: zwei verschiedene Töne hintereinander nie auf derselben Taste (eine weiter in Richtung der Melodie)
      for (let i = 1; i < lanes.length; i++) {
        const dz = picked[i].m - picked[i - 1].m;
        if (dz && lanes[i] === lanes[i - 1] && T[i] - T[i - 1] < 0.3) { const l = lanes[i] + Math.sign(dz); lanes[i] = l < 0 ? 1 : l >= n ? n - 2 : l; }
      }
    }
    else lanes = quasarLanes(picked.map((o, i) => ({ t: T[i], z: o.m / 12 })), n, hand, 1, two);
    const out = [], bps = song.bpm / 60;
    picked.forEach((o, i) => {
      const len = Math.min(at(o.t + o.d) - T[i], i + 1 < T.length ? T[i + 1] - T[i] - 0.14 : 9, 4), time = t0 + T[i], hold = cfg.holds && len >= 0.8, b = o.t * bps;
      out.push(Object.assign(makeTile(time, hold ? time + len * 0.88 : time, lanes[i]), { b, extra: o.left }));
      // beide Hände zusammen auf der „Eins“ → Doppel-Stein (nur wenn eingestellt)
      if (cfg.chords !== 'off' && !hold && o.both && o.w >= 4) { const l2 = chordPartner(lanes[i]); if (l2 >= 0) out.push(Object.assign(makeTile(time, time, l2), { chord: true, b })); }
    });
    return cfg.nachnoten ? spreadFingers(out) : out;
  }

  // ---------- v3.2: Selbst spielen ----------
  // Welche Töne eines Satzes sind die Melodie? Klavierstück: rechte Hand. Orchester: alles, was die Melodie mitspielt.
  function markMelody(song, arr) {
    if (song.piano) return arr.events.map(e => Object.assign({}, e, { mel: e.h === 0 }));
    const mel = parseSong(song).notes.map(n => ({ b: n.beat, m: noteToMidi(n.note) })), cnt = {};
    const ev = arr.events.map(e => {
      const n = e.i === 'pk' || e.i === 'bk' ? null : mel.find(x => Math.abs(x.b - e.b) < 0.03 && (x.m - e.m) % 12 === 0);
      const o = n ? Math.round((e.m - n.m) / 12) : null;
      if (o === -1) cnt[e.i] = (cnt[e.i] || 0) + 1;
      return Object.assign({}, e, { o, mb: n ? n.b : 0 });
    });
    const top = new Set(ev.filter(e => e.o !== null && e.o >= 0).map(e => e.mb));
    return ev.map(e => Object.assign(e, { mel: e.o !== null && (e.o >= 0 || (e.o === -1 && (!top.has(e.mb) || (e.i !== 'flg' && cnt[e.i] >= mel.length * 0.4)))) }));
  }
  // Jeder Stein bekommt seine Töne: die Melodie ab diesem Stein bis zum nächsten. Liegt ein Stein nur auf der Begleitung,
  // gehört ihm deren Ton; der zweite Stein eines Doppel-Steins spielt die andere Hand. Der Rest läuft von allein.
  function shareNotes(events, tiles, EPS = 0.06) {
    const main = tiles.filter(t => !t.chord).sort((a, b) => a.b - b.b), two = tiles.filter(t => t.chord);
    let i = -1;
    for (const e of events) {
      while (i + 1 < main.length && main[i + 1].b <= e.b + EPS) i++;
      const t = i >= 0 ? main[i] : null, on = t && Math.abs(t.b - e.b) <= EPS;
      const own = !t ? null : e.mel ? (t.extra && !on && e.b - t.b > 2 ? null : t) : on && t.extra ? t : on ? two.find(x => Math.abs(x.b - e.b) <= EPS) : null;
      if (own) { e.own = true; (own.notes = own.notes || []).push(e); }
    }
    return events;
  }

  // v2.7 (Quasar 5.3): Spuren folgen der Melodie statt einem festen Wechsel. Grundspur = Tonhöhe im Vergleich zu den
  // Tönen der letzten/nächsten 6 s (so nutzt jeder Teil des Liedes alle Tasten); steigt der Ton, geht es nach rechts,
  // fällt er, nach links; derselbe Ton darf auf derselben Taste bleiben (höchstens 2-mal). Spielbarkeit: unter 0,25 s
  // die andere Hand, unter 0,4 s ein anderer Finger. Starres Hin und Her (A-B-A-B) wird mit dem Nachbarfinger aufgebrochen.
  function quasarLanes(picked, n, handOf, tempo, twoHands) {
    const out = [], Z = picked.map(o => o.z || 0);
    let a = 0, b = 0;
    for (let i = 0; i < picked.length; i++) {
      const t = picked[i].t;
      while (picked[a].t < t - 6) a++;
      while (b < picked.length && picked[b].t <= t + 6) b++;
      let lo = 0, eq = 0; for (let k = a; k < b; k++) { if (Z[k] < Z[i] - 1e-6) lo++; else if (Math.abs(Z[k] - Z[i]) <= 1e-6) eq++; }
      let lane = Math.min(n - 1, Math.floor(((lo + eq / 2) / Math.max(1, b - a)) * n));
      const p = out.length - 1, pl = out[p], dz = p >= 0 ? Z[i] - Z[p] : 0, dt = p >= 0 ? (t - picked[p].t) / tempo : 9;
      if (p >= 0) {
        if (Math.abs(dz) < 0.04) lane = pl;                                         // derselbe Ton
        else if (dz > 0.12 && lane <= pl) lane = Math.min(n - 1, pl + 1);            // Ton steigt → rechts
        else if (dz < -0.12 && lane >= pl) lane = Math.max(0, pl - 1);               // Ton fällt → links
        if (lane === pl && p >= 1 && out[p - 1] === pl) lane = dz >= 0 ? (pl + 1 < n ? pl + 1 : pl - 1) : (pl > 0 ? pl - 1 : pl + 1);
      }
      const ok = l => p < 0 || ((!twoHands || dt >= 0.25 || handOf(l) !== handOf(pl)) && (dt >= 0.4 || l !== pl));
      const abab = l => p >= 2 && l === out[p - 1] && pl === out[p - 2] && l !== pl;
      if (!ok(lane) || abab(lane)) {
        const opts = []; for (let l = 0; l < n; l++) if (ok(l) && !abab(l)) opts.push(l);
        const pool = opts.length ? opts : Array.from({ length: n }, (_, l) => l).filter(ok);
        if (pool.length) lane = pool.reduce((x, y) => (Math.abs(y - lane) < Math.abs(x - lane) || (Math.abs(y - lane) === Math.abs(x - lane) && (dz >= 0) === (y > x))) ? y : x, pool[0]);
      }
      out.push(lane);
    }
    return out;
  }

  // Steine für eigene Lieder: liegen genau auf dem erkannten Beat-Raster (siehe js/songlib.js)
  // evTempo: Tempo, nach dem die Steine ausgewählt werden (Übungsabschnitt: immer dieselben Steine, auch wenn es schneller wird)
  function tilesForAudio(analysis, t0, level, duration, tempo = 1, evTempo = tempo, at = u => u / tempo) {
    const render = s.entry && s.entry.engine;
    const picked = SongLib.events(analysis, level, duration, { holds: cfg.holds, tempo: evTempo, rich: !!cfg.rich, render });
    // v2.6: fester Zufall – dieselbe Stelle bekommt immer dieselben Spuren
    let seed = 1234567 + level * 7919;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const quasar = String(render).startsWith('quasar'), n43 = render === 'nova43' || quasar;
    // v2.6: Spuren nach Instrument (nur Quasar kennt die Instrumente)
    const INST = { kick: 0, bass: 1, snare: 2, keys: 3, mix: 3, voc: 4, hat: 5 };
    const byInst = quasar && cfg.lanemode === 'inst';
    const zs = picked.map(o => byInst ? (INST[o.inst] ?? 3) + (o.z || 0) / 100 : o.z).sort((a, b) => a - b);
    const n = s.lanes.length;
    let prevLane = -1, same = 0, prevT = -9;
    const out = [];
    const hand = l => (fingerOf(s.lanes[l]) || 'L')[0];
    const twoHands = new Set(s.lanes.map((k, i) => hand(i))).size > 1;
    const melodic = quasar && !byInst && picked.length ? quasarLanes(picked, n, hand, tempo, twoHands) : null;
    picked.forEach((o, idx) => {
      // Tonhöhe (hell/dunkel) bestimmt die Spur: tiefe Töne (Bass) links, helle rechts
      let lane = melodic ? melodic[idx] : byInst ? Math.min(n - 1, Math.round(((INST[o.inst] ?? 3) / 5) * (n - 1)))
        : Math.min(n - 1, Math.floor((zs.indexOf(o.z) / zs.length) * n));
      if (melodic) { /* Quasar 5.3: Spur schon fertig (Melodie + Spielbarkeit) */ }
      else if (lane === prevLane && ++same >= 2) { lane = (lane + 1 + Math.floor(rnd() * (n - 1))) % n; same = 0; }
      else if (lane !== prevLane) same = 0;
      // schnelle Folge (unter 0,32 s, bei Nova 4.3 unter 0,4 s): Handwechsel – so bleibt es spielbar
      if (!melodic && twoHands && prevLane >= 0 && (o.t - prevT) / tempo < (n43 ? 0.4 : 0.32) && hand(lane) === hand(prevLane)) {
        const other = s.lanes.map((k, i) => i).filter(i => hand(i) !== hand(prevLane));
        lane = other.reduce((a, b) => Math.abs(b - lane) < Math.abs(a - lane) ? b : a, other[0]);
      } else if (!melodic && !twoHands && prevLane >= 0 && (o.t - prevT) / tempo < 0.32 && fingerOf(s.lanes[lane]) === fingerOf(s.lanes[prevLane])) {
        lane = (lane + 1) % n;   // nie zweimal schnell derselbe Finger
      }
      prevLane = lane; prevT = o.t;
      const time = t0 + at(o.t), end = t0 + at(o.end || o.t);
      out.push(makeTile(time, end, lane));
      // v2.5 (Nova 4.3): Bass und heller Ton gleichzeitig → Doppel-Ton auf beide Hände (leichter als schnell hintereinander)
      if (o.pair && !o.end && cfg.chords !== 'off') {   // v3.3: „aus“ heißt aus
        const other = s.lanes.map((k, i) => i).filter(i => twoHands ? hand(i) !== hand(lane) : fingerOf(s.lanes[i]) !== fingerOf(s.lanes[lane]));
        if (other.length) {
          const l2 = other[Math.min(other.length - 1, Math.floor((zs.filter(z => z < o.pair.z).length / zs.length) * other.length))];
          out.push(Object.assign(makeTile(time, time, l2), { chord: true }));
          return;
        }
      }
      // Doppel-Steine auf kräftigen Schlägen (nicht bei halben Schlägen, nicht bei Halte-Steinen)
      if (cfg.chords !== 'off' && !o.end && Number.isInteger(o.beat) && o.s >= analysis.median * (level >= 4 ? 1.1 : 1.4) && idx % 2 === 0) {
        const l2 = chordPartner(lane);
        if (l2 >= 0) out.push(Object.assign(makeTile(time, time, l2), { chord: true }));
      }
    });
    return out;
  }

  // ---------- v16: Tempo ohne Obergrenze ----------
  // Bis Level 11 wie bisher +6 % je Level. Danach wird der Zuwachs immer kleiner, hört aber nie auf
  // (Level 20 ≈ +87 %, Level 30 ≈ +134 %, Level 50 ≈ +175 %, Level 100 ≈ +235 % gegenüber dem Start).
  function tempoFor(level) {
    const k = Math.max(0, level - 1), base = START_TEMPO[cfg.speed] || 0.6;
    return k <= 10 ? base + 0.06 * k : base + 0.6 + 0.9 * Math.log(1 + (k - 10) / 15);
  }
  // Fallzeit der Steine: wird mit jedem Level kürzer (Level 1: 1,8 s), nähert sich 0,7 s
  function travelFor(level) { return 0.7 + 1.1 / (1 + 0.1 * (level - 1)); }
  // Zu dicht liegende Steine (unter 0,11 s Abstand zum vorigen) werden ausgedünnt: Es bleibt nur ein Stein.
  // Liegt der weggelassene Ton auf derselben Taste, wird der vorige Stein stattdessen ein Halte-Stein
  // (falls „Lange Töne gedrückt halten“ an ist). Halte-Steine enden rechtzeitig vor dem nächsten Stein.
  const MIN_GAP = 0.11;
  function mergeClose(tiles) {
    const main = tiles.filter(t => !t.chord).sort((a, b) => a.time - b.time);
    const out = [];
    let last = null;
    for (const t of main) {
      if (last) {
        const free = (last.hold ? last.end : last.time) + MIN_GAP;
        if (t.time < free) {
          if (last.merged || (cfg.holds && !last.hold && t.lane === last.lane)) {
            // gleiche Taste schnell hintereinander: gedrückt halten
            const end = Math.max(t.end, t.time);
            if (end - last.time >= 0.3 && end - last.time <= 1.2) { last.end = end; last.hold = true; last.merged = true; }
          }
          continue;
        }
        if (last.hold && !last.merged && t.time < last.end + MIN_GAP) {
          last.end = t.time - MIN_GAP;
          if (last.end - last.time < 0.15) { last.end = last.time; last.hold = false; }
        }
      }
      out.push(t); last = t;
    }
    // normaler Halte-Stein, der in den nächsten hineinreicht: kürzen
    for (let i = 0; i + 1 < out.length; i++) {
      const a = out[i], nx = out[i + 1];
      if (a.hold && a.end > nx.time - MIN_GAP) { a.end = nx.time - MIN_GAP; if (a.end - a.time < 0.15) { a.end = a.time; a.hold = false; } }
    }
    const keep = new Set(out.filter(t => !t.hold).map(t => t.time));
    return out.concat(tiles.filter(t => t.chord && keep.has(t.time)));
  }

  // für automatische Tests (ändert nichts am Spiel)
  window.TF_RHYTHM_TEST = { spreadFingers, tempoFor, levelTempo, playTile, tilesForAudio, travelFor, mergeClose, tilesForSynth, practiceSpan, quasarLanes, tilesForPiano, songChoices, playlist, makeWarp, markMelody, shareNotes, syncState, set(c, st) { cfg = c; s = st; }, get state() { return s; } };

  // Zweite Spur für einen Doppel-Stein: nie derselbe Finger, je nach Einstellung andere Hand
  function chordPartner(lane) {
    const f1 = fingerOf(s.lanes[lane]);
    const ok = s.lanes.map((k, i) => i).filter(i => {
      if (i === lane) return false;
      const f2 = fingerOf(s.lanes[i]);
      if (!f1 || !f2 || f1 === f2 || f2 === 'TH') return false;
      if (cfg.chords === 'hands' && f1[0] === f2[0]) return false;
      return true;
    });
    return ok.length ? ok[Math.floor(Math.random() * ok.length)] : -1;
  }

  // ---------- Musik ----------
  function countTicks(song, spb, t0, countIn, dest) {
    for (let i = 0; i < countIn; i++) {
      Sound.tone({ freq: i % song.beatsPerBar === 0 ? 1320 : 990, dur: 0.06, type: 'square', vol: 0.06, at: t0 - (countIn - i) * spb, dest });
    }
  }
  function stopOrchestra() { if (s && s.orch) { s.orch.stop(); s.orch = null; } }

  // einfacher Klang: eigene Stücke (Groove, Turbo, Rock) und Notlösung, wenn die Instrumente nicht laden
  function synthNote(freq, dur, at, dest) {
    Sound.tone({ freq, dur: Math.min(dur * 0.95, 1.6), type: 'triangle', vol: 0.2, at, attack: 0.01, dest });
    Sound.tone({ freq: freq * 2, dur: Math.min(dur * 0.6, 0.6), type: 'sine', vol: 0.04, at, dest });
  }
  function scheduleSynth(song, when, dest, mine) {
    const { notes, totalBeats } = parseSong(song), len = (b, d) => when(b + d) - when(b);
    if (!mine) for (const n of notes) synthNote(n.freq, len(n.beat, n.dur), when(n.beat), dest);
    const pickup = song.pickup || 0;
    song.chords.split(/\s+/).forEach((bar, b) => {
      const parts = bar.split('_');
      const barStart = pickup + b * song.beatsPerBar;
      const partBeats = song.beatsPerBar / parts.length;
      parts.forEach((name, p) => {
        const chord = CHORDS[name];
        if (!chord) return;
        const b0 = barStart + p * partBeats, at = when(b0), long = len(b0, partBeats);
        Sound.tone({ freq: noteToFreq(chord[0]) / 2, dur: long * 0.9, type: 'triangle', vol: 0.22, at, attack: 0.01, dest });
        for (const c of chord) Sound.tone({ freq: noteToFreq(c), dur: long * 0.95, type: 'sine', vol: 0.045, at, attack: 0.05, dest });
        if (partBeats >= 4) Sound.tone({ freq: noteToFreq(chord[2]) / 2, dur: len(b0 + 2, 2) * 0.9, type: 'triangle', vol: 0.15, at: when(b0 + 2), dest });
      });
    });
    for (let beat = 0; beat < totalBeats; beat++) {
      Sound.noise({ dur: 0.04, vol: (beat - pickup) % song.beatsPerBar === 0 ? 0.08 : 0.04, at: when(beat), dest });
    }
  }

  // Töne eines getroffenen Steins: der erste sofort, weitere (bis zum nächsten Stein) an ihrer Stelle im Lied
  function playTile(tile) {
    const V = s.voice, t = Sound.now();
    if (!V || !tile.notes) return;
    s.counts.self++;
    // v3.3: etwas zu früh gedrückt (bis „Gut“) → der Ton kommt trotzdem genau an seiner Stelle im Lied. Die Wertung bleibt gleich.
    tile.stops = tile.notes.map(e => { const at = V.when(e.b); return V.play(e, Math.abs(e.b - tile.b) <= V.eps && at - t > WINDOW.good ? t : Math.max(t, at)); }).filter(Boolean);
  }
  // Danebengedrückt: ein falscher Ton in der Nähe der Melodie; je weiter weg die Taste, desto schiefer
  const OFF = [1, 1, 2, 6, 8, 10, 11, 13];
  function playWrong(lane) {
    const V = s.voice; if (!V) return false;
    const t = Sound.now(); let near = null;
    for (const x of s.tiles) if (x.notes && !x.chord && (!near || Math.abs(x.time - t) < Math.abs(near.time - t))) near = x;
    if (!near) return false;
    const e = near.notes.reduce((a, b) => b.m > a.m ? b : a), d = lane - near.lane;
    V.play(Object.assign({}, e, { m: e.m + (d < 0 ? -1 : 1) * OFF[Math.min(OFF.length - 1, Math.abs(d))], d: Math.min(e.d, 0.8), v: Math.max(0.55, e.v || 0) }), t);
    return true;
  }

  // ---------- Start ----------
  function start(config) {
    cfg = config || cfg;
    setupCanvas();
    const ac = Sound.audio();
    if (!ac) { alert('Dein Browser unterstützt keine Musik (Web Audio).'); return; }
    const maxLives = cfg.lives === 'inf' ? Infinity : parseInt(cfg.lives, 10) || 5;
    s = {
      lanes: [...cfg.keys], list: playlist(), listPos: 0, level: 0,
      practice: String(cfg.song).startsWith('custom:') && cfg.practice && cfg.practice !== 'off' ? { part: cfg.practice, loop: 0 } : null,
      tiles: [], channel: null, pressed: {}, laneFlash: {}, judgements: [],
      score: 0, combo: 0, maxCombo: 0, lives: maxLives, maxLives,
      counts: { perfect: 0, good: 0, ok: 0, miss: 0, stray: 0, holdOk: 0, holdBroken: 0, chordOk: 0, self: 0 },
      problems: {}, paused: false, over: false, running: false, playStart: ac.currentTime, banner: null,
      skin: Cosmetics.get('rhythm', cfg.skin)
    };
    if (Sound.ensureClock) Sound.ensureClock();
    // v2.9: Instrumente schon laden, während die Lied-Angaben zu sehen sind
    if (s.list[0].song) prepare(ac, s.list[0]).catch(() => {});
    App.show('rhythm');
    $('rhythm-kb').classList.toggle('hidden', !cfg.kb);
    $('rhythm-finger').classList.toggle('hidden', !cfg.finger);
    resize();
    updateHud();
    App.setLevel('rhythm', 1, 0, '');
    // Quellenangaben VOR dem Start zeigen
    const credits = s.list.map(e => `<div class="attribution">🎵 <b>${escapeHTML(e.title)}</b> <small>${tierBadge(e.tier)}</small><br>${linkify(e.credit)}</div>`).join('');
    App.showOverlay('rhythm', '🎵 Musik in dieser Runde',
      `<div style="max-height:40vh;overflow:auto">${credits}</div>${SyncHint.html(s.list[0].custom ? s.list[0].meta : null)}`,
      () => { App.hideOverlay('rhythm'); s.running = true; App.setKeyHandler(onKey); App.setKeyUpHandler(onKeyUp); nextLevel(); },
      () => App.show('home'), "Los geht's! ▶", 'Zurück');
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function linkify(text) {
    return escapeHTML(text).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  }

  // v2.5: Bestwerte je eigenem Lied (Treffer-Quote und Punkte eines ganz gespielten Levels)
  function recordSong() {
    const e = s.entry, a = s.lvSnap;
    if (!e || !a || s.practice || !(e.piano || (e.custom && SongLib.recordBest))) return;
    const c = s.counts, hits = c.perfect + c.good + c.ok - a.hits, miss = c.miss - a.miss;
    const tempo = Math.round((s.warp ? s.warp.tempo(s.levelEnd - s.levelStart) : s.tempo || 1) * 1000) / 10;   // v3.3: das erreichte Tempo
    if (hits + miss < 8) return;
    if (e.piano) { if (cfg.laenge !== 'kurz') { Klavier.record(e.id, Math.round(hits / (hits + miss) * 100), tempo); s.pianoDone = (s.pianoDone || 0) + 1; } return; }
    SongLib.recordBest(e.id, 'rhythm', { pct: Math.round(hits / (hits + miss) * 100), score: s.score - a.score, tempo });
  }

  // Womit wird ein eingebautes Lied gespielt? Klavierstück, Klavierfassung, Orchester oder (null) einfacher Klang
  async function prepare(ac, entry) {
    const song = entry.song;
    if (entry.piano) await Klavier.load(song.id);
    const arr = entry.piano ? Klavier.arr(song.id, cfg.laenge === 'kurz') : cfg.klang === 'klavier' ? Klavier.version(song) : Klang.has(song) ? arrangeSong(song) : null;
    if (arr) await Klang.load(ac, arr);
    return arr;
  }

  // Eigenes Lied laden und untersuchen. Im Speicher bleiben nur das laufende und das nächste Lied.
  function getSong(entry, progress) {
    const my = s;
    if (!my.ready || my.ready.entry !== entry) {
      const job = my.ready = { entry, say: null };
      job.p = (async () => {
        const buffer = await SongLib.loadBuffer(entry.id);
        if (my.over) return null;
        const onsets = await SongLib.analyze(entry.id, buffer, { engine: entry.engine, progress: p => { if (job.say) job.say(p); } });
        if (SongLib.stonesPerMin(onsets, buffer.duration, entry.engine) < 5) throw new Error('zu wenig Steine');
        return { buffer, onsets };
      })();
      job.p.catch(() => {});
    }
    my.ready.say = progress || null;
    return my.ready.p;
  }
  // Während ein Lied läuft, das nächste schon vorbereiten
  function getNextSong(my) {
    setTimeout(() => {
      if (s !== my || my.over || my.practice) return;
      const e = my.list[my.listPos % my.list.length];
      if (e && e.custom && e !== my.entry) getSong(e);
    }, 6000);
  }
  function stopSong() { if (s && s.src) { try { s.src.stop(); } catch (e) {} try { s.src.disconnect(); } catch (e) {} s.src = null; } }

  // Ein Lied der Liste geht nicht: überspringen. Nach drei Fehlschlägen hintereinander (oder wenn keins übrig ist) aufhören.
  function skipSong(entry, my, title, why) {
    const ac = Sound.audio();
    s.banner = { text: title, sub: entry.title, until: ac.currentTime + 2 };
    s.list = s.list.filter(x => x !== entry);
    s.ready = null;
    my.failed = (my.failed || 0) + 1;
    if (!s.list.length || my.failed >= 3) {
      const none = !s.playedOne;
      if (none) { s.over = true; cancelAnimationFrame(rafId); stopMusic(); App.setKeyHandler(null); App.setKeyUpHandler(null); App.show('home'); } else gameOver(true);
      if (why) App.modal(why, [{ label: 'OK', cls: 'primary', esc: true }]);
      return;
    }
    s.listPos = Math.max(0, s.listPos - 1); s.level--;
    setTimeout(() => { if (s === my && !my.over) nextLevel(); }, 1500);
  }
  const NO_NET = '<h2>📡 Keine Verbindung zum Server</h2><p>Die Musikstücke konnten nicht geladen werden. Prüfe die Internet-Verbindung und lade die Seite neu. Alles, was keine Klavierstücke braucht, geht weiter.</p>';

  async function nextLevel() {
    const ac = Sound.audio();
    // Wird während des Ladens ein anderes Spiel gestartet, gehört „s“ schon zur neuen Runde: dann hier aufhören
    const my = s, gone = () => s !== my || my.over;
    s.lvSnap = { hits: s.counts.perfect + s.counts.good + s.counts.ok, miss: s.counts.miss, score: s.score };
    s.level++;
    const entry = s.list[s.listPos % s.list.length];
    if (s.warp && !s.practice) s.tempo = s.endT = s.warp.tempo(s.levelEnd - s.levelStart);
    s.listPos++;
    stopOrchestra(); stopSong();
    if (s.channel) { try { s.channel.disconnect(); } catch (e) {} }
    s.channel = Sound.songChannel();
    s.travel = travelFor(s.level);
    s.voice = null; s.warp = null;
    s.entry = entry;
    s.tiles = s.tiles.filter(t => t.state === 'holding');
    const pause = s.level === 1 ? 0.5 : 2.2;
    if (entry.custom) {
      const SAY = '(frei tippen zum Einspielen, zählt nicht)';
      s.banner = { text: `Level ${s.level}`, sub: `Lied wird vorbereitet … ${SAY}`, until: ac.currentTime + 60 };
      let song;
      try { song = await getSong(entry, p => { if (my.banner && !gone()) my.banner.sub = `Takt wird erkannt … ${Math.round(p * 100)} % ${SAY}`; }); }
      catch (e) {
        if (gone()) return;
        // Das Lied fliegt aus allen Listen, die große Meldung kommt nach dem Spiel
        if (!(e && e.name === 'StoreError')) SongLib.reject(entry.id, e instanceof SongLib.SongError ? e.message : 'In diesem Lied wurde kein Takt gefunden.');
        skipSong(entry, my, 'Dieses Lied geht nicht – es wird übersprungen'); return;
      }
      if (gone() || !song) return;
      const { buffer, onsets } = song;
      if (!s.practice && s.list.length > 1) s.ready = null;   // nach dem Lied nicht mehr gebraucht
      // Tempo wie bei den eingebauten Liedern (45 % … 100 %, danach bis 120 %).
      // v12: Die Aufnahme wird einfach langsamer abgespielt (wie eine langsamere Platte) – ohne Bearbeitung, also ohne Störgeräusche.
      const P = s.practice;
      if (P) { const tp = tempoFor(1) * (cfg.pfaster ? Math.pow(1.05, P.loop) : 1); s.tempo = Math.round((tp <= 1.2 ? tp : 1.2 + (tp - 1.2) * 0.5) * 100) / 100; }
      else s.tempo = s.startT = levelTempo(true);
      const t0 = Sound.now() + pause + 1.5;   // (Übungsabschnitt: eigener Start, siehe unten)
      const src = s.src = ac.createBufferSource();
      src.buffer = buffer;
      const songDur = buffer.duration, W = s.warp = makeWarp(s.tempo, P ? 0 : driftK() * (s.tempo > 1.2 ? 0.5 : 1));
      if (W.k) { const end = Math.min(W.tc, W.at(songDur)); src.playbackRate.setValueAtTime(s.tempo, t0); src.playbackRate.linearRampToValueAtTime(W.tempo(end), t0 + end); }
      else src.playbackRate.value = s.tempo;
      src.connect(s.channel);
      s.levelStart = t0;
      const lat = songLat();
      // v2.6: Hilfslinien genau auf den erkannten Schlägen (vorher gleichmäßig ab Liedanfang – passte nicht zu den Steinen)
      const lines = (t0, from, to) => onsets.beats.filter(b => b.t >= from - 0.001 && b.t <= to + 0.001).map(b => t0 + W.at(b.t - from) + lat);
      if (P) {
        // v2.6: Übungsabschnitt überarbeitet – beginnt und endet auf einem Taktanfang, ein Takt wird eingezählt,
        // die Steine sind in jedem Durchgang dieselben (auch wenn es schneller wird)
        const dur = buffer.duration;
        if (P.a === undefined) Object.assign(P, practiceSpan(onsets, dur, P.part));
        if (!P.evTempo) P.evTempo = s.tempo;
        P.loop++;
        const bl = P.bl / s.tempo, len = (P.b - P.a) / s.tempo;
        const t0 = Sound.now() + (P.loop === 1 ? 0.8 : 0.4) + 4 * bl;
        for (let i = 0; i < 4; i++) Sound.tone({ freq: i === 0 ? 1320 : 990, dur: 0.06, type: 'square', vol: 0.06, at: t0 - (4 - i) * bl, dest: s.channel });
        // v3.3: Beim Einzählen läuft die Musik schon und wird lauter; nach dem letzten Stein wird sie einen Takt lang leiser
        const lead = Math.min(4 * P.bl, P.a), tail = Math.max(0.05, Math.min(4 * P.bl, dur - P.b) / s.tempo), a0 = t0 - lead / s.tempo, fade = ac.createGain();
        fade.gain.setValueAtTime(0, 0);
        fade.gain.setValueAtTime(0.0001, a0); fade.gain.linearRampToValueAtTime(1, Math.max(t0, a0 + 0.03));
        fade.gain.setValueAtTime(1, t0 + len); fade.gain.linearRampToValueAtTime(0, t0 + len + tail);
        src.disconnect(); src.connect(fade).connect(s.channel);
        src.start(a0, P.a - lead);
        src.stop(t0 + len + tail + 0.02);
        const newTiles = mergeClose(tilesForAudio(onsets, t0 - P.a / s.tempo, PRACTICE_LEVEL, dur, s.tempo, P.evTempo))
          .filter(t => t.time - lat >= t0 - 0.01 && t.time - lat < t0 + len - 0.06 && t.end - lat < t0 + len);
        newTiles.forEach(t => { if (t.hold && t.end - lat > t0 + len - 0.1) { t.end = t.time; t.hold = false; } });
        s.tiles.push(...newTiles);
        s.levelStart = t0;
        s.levelEnd = t0 + len + tail + 0.1;
        s.beatLines = lines(a0, P.a - lead, P.b);
        s.spb = bl;
      } else {
        src.start(t0);
        const mid = W.tempo(W.at(songDur) / 2);   // Auswahl der Steine nach dem mittleren Tempo
        const newTiles = mergeClose(tilesForAudio(onsets, t0, s.level, songDur, mid, mid, W.at));
        s.tiles.push(...newTiles);
        s.levelEnd = t0 + W.at(songDur) + 0.5;
        s.beatLines = lines(t0, 0, songDur);
        s.spb = onsets.beatLen / s.tempo;
      }
    } else {
      const song = entry.song;
      // v2.9: Lieder mit Original-Vorlage spielt ein kleines Orchester (echte Instrumenten-Töne, js/orchestra.js)
      let arr = null;
      s.banner = { text: `Level ${s.level}`, sub: `${entry.piano || cfg.klang === 'klavier' ? 'Der Flügel wird gestimmt' : 'Instrumente werden gestimmt'} … (frei tippen zum Einspielen, zählt nicht)`, until: ac.currentTime + 60 };
      try { arr = await prepare(ac, entry); } catch (e) { arr = null; }
      if (gone()) return;
      if (entry.piano && !arr) {
        // Noten oder Flügel fehlen: Stück überspringen
        skipSong(entry, my, 'Stück konnte nicht geladen werden', NO_NET); return;
      }
      s.beatLines = null;
      s.tempo = s.startT = levelTempo(false);
      s.spb = 60 / (song.bpm * s.tempo);
      // einzählen: 2 Takte im ersten Level, sonst einer (mindestens 3 Schläge, bei langsamen Stücken höchstens etwa 6 s)
      let countIn = song.beatsPerBar * (s.level === 1 ? 2 : 1);
      if (entry.piano) { while (countIn < 3) countIn += song.beatsPerBar; while (countIn > Math.max(3, song.beatsPerBar) && countIn * s.spb > 6.5) countIn -= song.beatsPerBar; if (countIn * s.spb > 6.5) countIn = Math.max(2, Math.floor(6.5 / s.spb)); }
      const t0 = ac.currentTime + pause + countIn * s.spb;
      const W = s.warp = makeWarp(s.tempo, driftK()), when = b => t0 + W.at(b * 60 / song.bpm);
      const newTiles = mergeClose(entry.piano ? tilesForPiano(song, t0, s.level, W.at) : spreadFingers(tilesForSynth(song, when, arr)));
      countTicks(song, s.spb, t0, countIn, s.channel);
      if (arr) {
        const eps = entry.piano ? 0.046 * song.bpm / 60 : 0.06;   // was zusammen als ein Anschlag gilt (in Schlägen)
        const ev = cfg.selbst ? shareNotes(markMelody(song, arr), newTiles, eps) : arr.events;
        s.orch = Klang.play(ac, Object.assign({}, arr, { events: ev }), when, t0, s.channel).start();
        if (cfg.selbst) s.voice = { when, eps, play: s.orch.sound };
      } else {
        const ch = s.channel;
        scheduleSynth(song, when, ch, cfg.selbst);
        if (cfg.selbst) {
          shareNotes(parseSong(song).notes.map(n => ({ b: n.beat, d: n.dur, m: noteToMidi(n.note), mel: true })), newTiles);
          s.voice = { when, eps: 0.06, play: (e, at) => { synthNote(440 * Math.pow(2, (e.m - 69) / 12), when(e.b + e.d) - when(e.b), at, ch); } };
        }
      }
      s.tiles.push(...newTiles);
      s.levelStart = t0;
      s.levelEnd = Math.max(...newTiles.map(t => t.end)) + 1.0;
      const lat = songLat(), beats = entry.piano ? arr.beats : Array.from({ length: Math.ceil(parseSong(song).totalBeats) + 1 }, (_, i) => i);
      s.beatLines = beats.map(b => when(b) + lat);
      if (entry.piano) s.levelEnd = Math.max(s.levelEnd, when(arr.end) + 0.6);   // das Stück darf ausklingen
    }
    s.levelNotes = s.tiles.filter(t => t.time >= s.levelStart).length;
    my.failed = 0; my.playedOne = true;
    if (entry.custom) getNextSong(my);
    s.banner = s.practice && entry.custom
      ? { text: `🧪 Übung · ${s.practice.loop}. Durchgang`, sub: `${entry.title} · Abschnitt ${fmtT(s.practice.a)}–${fmtT(s.practice.b)} · Tempo ${pct1(s.tempo)}`, until: s.levelStart }
      : { text: `Level ${s.level}`, sub: `${entry.title} (${entry.tier ? entry.tier.label : '?'}) · Tempo ${pct1(s.tempo)}`, until: s.levelStart };
    updateHud();
  }

  // v2.6: Übungsabschnitt – Start und Ende auf einem Taktanfang („Eins“), Länge in ganzen Takten (8–30 s)
  // v2.7: „Drop“ = etwas vor dem Aufbau bis 8 Takte nach dem Drop (Quasar 5.3 findet Aufbau und Drop)
  const PRACTICE_LEVEL = 5;
  function practiceSpan(an, dur, part) {
    const B = an.beats || [];
    let a, b, fd = null;
    if (part === 'drop') { const d = SongLib.dropAt(an, dur, 16); a = d.a; b = d.b; if (d.drop !== undefined) fd = d; }
    else { const q = +String(part).slice(1) - 1; a = dur * q / 4; b = Math.min(dur * (q + 1) / 4, a + 30); }
    if (B.length < 12) return { a, b, bl: an.beatLen || 0.5 };
    // Wo ist die „Eins“? Quasar 5.3 kennt den Taktanfang; sonst die Lage im Vierer-Takt mit den kräftigsten Schlägen (Bass zählt doppelt)
    let phase;
    if (Number.isInteger(an.bar0)) phase = an.bar0;
    else { const ph = [0, 1, 2, 3].map(p => B.reduce((sum, x, i) => sum + (i % 4 === p ? 2 * (x.bass || 0) + (x.s || 0) : 0), 0)); phase = ph.indexOf(Math.max(...ph)); }
    const bar = i => ((i - phase) % 4 + 4) % 4 === 0;
    if (fd) {
      // Drop-Schlag (auf die nächste „Eins“ gerundet, wenn sie höchstens einen Schlag entfernt ist)
      let id = 0; for (let i = 1; i < B.length; i++) if (Math.abs(B[i].t - fd.drop) < Math.abs(B[id].t - fd.drop)) id = i;
      for (const k of [0, -1, 1]) if (B[id + k] && bar(id + k)) { id += k; break; }
      // Anfang: ein Takt vor dem Aufbau, höchstens 16 s vor dem Drop, mindestens 2 Takte davor
      let ia = id; while (ia > 0 && (B[ia].t > fd.build - 4 * (an.beatLen || 0.5) || !bar(ia)) && B[id].t - B[ia - 1].t <= 16) ia--;
      while (ia > 0 && !bar(ia)) ia--;
      if (id - ia < 8) { ia = Math.max(0, id - 8); while (ia > 0 && !bar(ia)) ia--; }
      // Ende: 8 Takte nach dem Drop (gesamt höchstens 30 s)
      let ib = Math.min(B.length - 1, id + 32);
      while (ib > id + 4 && B[ib].t - B[ia].t > 30) ib -= 4;
      return { a: B[ia].t, b: B[ib].t, bl: (B[ib].t - B[ia].t) / Math.max(1, ib - ia), drop: B[id].t };
    }
    let ia = B.findIndex(x => x.t >= a - 0.05); if (ia < 0) ia = Math.max(0, B.length - 17);
    while (ia > 0 && !bar(ia)) ia--;
    const want = Math.min(30, Math.max(8, b - a));
    let ib = ia;
    while (ib + 4 < B.length && B[ib + 4].t - B[ia].t <= want + 0.01) ib += 4;
    if (ib === ia) ib = Math.min(B.length - 1, ia + 4);
    return { a: B[ia].t, b: B[ib].t, bl: (B[ib].t - B[ia].t) / Math.max(1, ib - ia) };
  }

  const fmtT = x => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`;
  function now() { return Sound.now(); }
  function judge(text, color, lane) { s.judgements = s.judgements.filter(j => j.lane !== lane || j.life < 0.35); s.judgements.push({ text, color, lane, life: 0.7 }); }

  function onKey(key) {
    if (key === 'Escape') { pause(!s.paused || !!s.countdown); return; }   // im Countdown: wieder Pause
    if (s.paused || s.over) return;
    if (cfg.kb && keyboard) keyboard.hold(key);   // v24: Taste auf der Bildschirmtastatur sichtbar eindrücken
    const lane = s.lanes.indexOf(key.toLowerCase());
    if (lane < 0) return;
    s.pressed[lane] = true;
    s.laneFlash[lane] = 0.15;
    const t = now();
    let best = null;
    for (const tile of s.tiles) {
      if (tile.lane !== lane || tile.state !== 'open') continue;
      const d = Math.abs(tile.time - t);
      if (d <= WINDOW.ok && (!best || d < Math.abs(best.time - t))) best = tile;
    }
    if (!best && (!s.levelStart || t < s.levelStart || s.loadingNext)) {
      // v2.4: Während das Lied lädt oder der Takt erkannt wird, darf man frei tippen – es zählt nicht
      if (cfg.kb) keyboard.flash(s.lanes[lane], true);
      return;
    }
    if (!best) {
      s.counts.stray++; s.combo = 0;
      if (Play.hit(false)) return;
      judge('Daneben', '#9aa7ba', lane);
      playWrong(lane);
      if (cfg.kb) keyboard.flash(s.lanes[lane], false);
      updateHud();
      return;
    }
    const wantUpper = best.upper;
    const isUpper = key !== key.toLowerCase();
    if (wantUpper !== isUpper) {
      s.counts.stray++; s.combo = 0;
      judge(wantUpper ? 'Groß! ⇧' : 'Klein!', '#f5a524', lane);
      if (!playWrong(lane)) Sound.error();
      updateHud();
      return;
    }
    Play.hit(true);
    playTile(best);
    const d = Math.abs(best.time - t);
    let pts;
    if (d <= WINDOW.perfect) { s.counts.perfect++; pts = 300; judge('Perfekt!', '#22a06b', lane); }
    else if (d <= WINDOW.good) { s.counts.good++; pts = 150; judge('Gut', '#3a6ff7', lane); }
    else { s.counts.ok++; pts = 50; judge('Knapp', '#f5a524', lane); }
    s.combo++;
    s.maxCombo = Math.max(s.maxCombo, s.combo);
    if (cfg.regain !== false && s.combo % 30 === 0 && s.lives < s.maxLives) { s.lives++; judge('+1 ❤️', '#e5484d', lane); }
    s.score += Math.round(pts * keyFactor() * (1 + Math.min(4, Math.floor(s.combo / 10)) * 0.5) * (1 + 0.1 * (s.level - 1)));
    best.state = best.hold ? 'holding' : 'hit';
    // Doppel-Ton: beide Steine getroffen → Extrapunkte (doppelt so viel wie ein perfekter Treffer)
    const mate = s.tiles.find(o => o !== best && Math.abs(o.time - best.time) < 0.001 && (o.chord || best.chord));
    if (mate && (mate.state === 'hit' || mate.state === 'holding') && !mate.chordPaid) {
      best.chordPaid = mate.chordPaid = true;
      s.counts.chordOk++;
      const bonus = Math.round(600 * keyFactor() * (1 + 0.1 * (s.level - 1)));
      s.score += bonus;
      judge('✌️ Doppelt! +' + bonus, '#a855f7', Math.max(lane, mate.lane));
    }
    // Kein zusätzlicher Treffer-Ton: Bei Takt-Tasten soll nur die Musik zu hören sein (Soundpakete würden ablenken).
    if (cfg.kb) keyboard.flash(s.lanes[lane], true);
    updateHud();
  }

  function onKeyUp(key) {
    if (cfg.kb && keyboard) keyboard.release(key);
    if (!s || s.over || s.paused) return;
    const lane = s.lanes.indexOf(key.toLowerCase());
    if (lane < 0) return;
    s.pressed[lane] = false;
    const t = now();
    for (const tile of s.tiles) {
      if (tile.lane === lane && tile.state === 'holding') {
        if (t >= tile.end - 0.15) holdDone(tile);
        else { tile.state = 'broken'; (tile.stops || []).forEach(f => f()); s.counts.holdBroken++; judge('Zu früh losgelassen', '#f5a524', lane); }
      }
    }
  }

  // Faire Punkte: Mit mehr Tasten (Spuren) ist es schwerer, darum zählt jeder Treffer mehr.
  // v17: je Taste 10 % – 2 Tasten = 20 %, 10 Tasten = 100 % der Punkte.
  function keyFactor() { return Math.round(Math.min(10, s.lanes.length) * 10) / 100; }

  function holdDone(tile) {
    tile.state = 'hit';
    s.counts.holdOk++;
    const bonus = Math.round(200 * keyFactor());
    s.score += bonus;
    judge('Gehalten! +' + bonus, '#22a06b', tile.lane);
    updateHud();
  }

  // Für die Schritt-für-Schritt-Anleitung (js/tour.js): Welche Taste ist dran, und wo steht sie?
  Play.peek.rhythm = () => {
    if (!s || s.over || !s.running || !s.levelStart) return null;
    const t = s.tiles.find(x => x.state === 'open'); if (!t) return null;
    const c = s.counts, n = s.lanes.length, lw = Math.min(84, (W - 40) / n), x0 = (W - lw * n) / 2;
    return { key: t.upper ? s.lanes[t.lane].toUpperCase() : s.lanes[t.lane], ready: t.time - now() < 0.03, hits: c.perfect + c.good + c.ok, rect: Play.spot(canvas, x0 + t.lane * lw, H - 78 - 34, lw, 88) };
  };

  // ---------- Schleife ----------
  function loop() {
    if (s.over) return;
    const t = now();
    if (s.running && !s.paused && s.levelStart) {
      for (const tile of s.tiles) {
        if (tile.state === 'open' && t - tile.time > WINDOW.ok) {
          tile.state = 'missed';
          s.counts.miss++; s.combo = 0; s.lives--;
          const k = s.lanes[tile.lane];
          const kk = tile.upper ? k.toUpperCase() : k;
          s.problems[kk] = (s.problems[kk] || 0) + 1;
          judge('Verpasst', '#e5484d', tile.lane);
          if (!s.voice) Sound.lose();   // beim Selbstspielen bleibt es an dieser Stelle einfach still
          updateHud();
          if (s.lives <= 0) { gameOver(false); return; }
        }
        if (tile.state === 'holding' && t >= tile.end) holdDone(tile);
      }
      const next = s.tiles.find(x => x.state === 'open');
      const nk = next && next.time - t < 1.2 ? (next.upper ? s.lanes[next.lane].toUpperCase() : s.lanes[next.lane]) : null;
      if (cfg.kb) keyboard.setTarget(nk);
      if (cfg.finger) $('rhythm-finger').innerHTML = nk ? fingerHintHTML(nk) : '';
      showTempo(t);
      const frac = (t - s.levelStart) / Math.max(1, s.levelEnd - s.levelStart);
      App.setLevel('rhythm', s.level, frac, `${s.entry ? s.entry.title : ''} · noch ${Math.max(0, Math.ceil(s.levelEnd - t))} s bis ${s.practice ? 'zur Wiederholung' : 'Level ' + (s.level + 1)}`);
      if (t > s.levelEnd && !s.loadingNext) {
        s.loadingNext = true;
        recordSong();
        Sound.level();
        const my = s; nextLevel().then(() => { my.loadingNext = false; });
      }
    }
    draw(t);
    drawCountdown();
    rafId = requestAnimationFrame(loop);
  }

  function draw(t) {
    const dark = DARK_THEMES.includes(document.documentElement.dataset.theme) || s.skin !== 'standard';
    const n = s.lanes.length;
    const laneW = Math.min(84, (W - 40) / n);
    const x0 = (W - laneW * n) / 2;
    const hitY = H - 78;
    const pxPerSec = hitY / (s.travel || 1.8);
    const yOf = time => hitY - (time - t) * pxPerSec;

    if (s.skin !== 'standard') drawSkin(s.skin, t);
    else {
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, dark ? '#120f2b' : '#eef1ff');
      bg.addColorStop(1, dark ? '#272055' : '#d9defc');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
    }

    if (s.beatLines) {
      // v2.6: Linien genau auf den erkannten Schlägen (eigene Lieder)
      ctx.strokeStyle = dark ? 'rgba(255,255,255,0.07)' : 'rgba(58,111,247,0.12)';
      ctx.lineWidth = 1;
      for (const bt of s.beatLines) {
        const y = yOf(bt);
        if (y < 0) break;
        if (y > hitY) continue;
        ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + laneW * n, y); ctx.stroke();
      }
    } else if (s.levelStart && s.spb) {
      ctx.strokeStyle = dark ? 'rgba(255,255,255,0.07)' : 'rgba(58,111,247,0.12)';
      const first = Math.floor((t - s.levelStart) / s.spb) - 1;
      for (let b = first; b < first + (s.travel || 1.8) / s.spb + 3; b++) {
        const y = yOf(s.levelStart + b * s.spb);
        if (y < 0 || y > hitY) continue;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + laneW * n, y); ctx.stroke();
      }
    }

    for (let i = 0; i < n; i++) {
      const x = x0 + i * laneW;
      const color = FINGER_COLORS[fingerOf(s.lanes[i])] || '#ccc';
      const flash = s.laneFlash[i] || 0;
      ctx.fillStyle = dark ? `rgba(255,255,255,${0.03 + flash})` : `rgba(255,255,255,${0.45 + flash})`;
      ctx.fillRect(x + 2, 0, laneW - 4, hitY + 40);
      const lg = ctx.createLinearGradient(0, hitY - 160, 0, hitY);
      lg.addColorStop(0, 'rgba(0,0,0,0)');
      lg.addColorStop(1, hexAlpha(color, s.pressed[i] ? 0.55 : 0.18));
      ctx.fillStyle = lg;
      ctx.fillRect(x + 2, hitY - 160, laneW - 4, 160);
      if (flash > 0) s.laneFlash[i] = Math.max(0, flash - 1 / 60);
    }
    ctx.fillStyle = dark ? '#ffffff' : '#3a6ff7';
    ctx.fillRect(x0, hitY - 2, laneW * n, 4);

    // Doppel-Steine: Verbindungsbalken, damit man sieht „beide zusammen drücken“
    for (const tile of s.tiles) {
      if (!tile.chord || tile.state !== 'open') continue;
      const mate = s.tiles.find(o => o !== tile && Math.abs(o.time - tile.time) < 0.001 && o.state === 'open');
      if (!mate) continue;
      const y = yOf(tile.time) - 0;
      if (y < -20 || y > H) continue;
      const xa = x0 + Math.min(tile.lane, mate.lane) * laneW + laneW / 2, xb = x0 + Math.max(tile.lane, mate.lane) * laneW + laneW / 2;
      ctx.strokeStyle = dark ? 'rgba(255,255,255,0.7)' : 'rgba(27,36,51,0.55)'; ctx.lineWidth = 4; ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.moveTo(xa, y); ctx.lineTo(xb, y); ctx.stroke(); ctx.setLineDash([]);
    }
    for (const tile of s.tiles) {
      if (tile.state === 'hit' || (tile.state === 'missed' && t - tile.time > 0.4)) continue;
      const yTop = yOf(tile.end) - 14, yBot = yOf(tile.time) + 14;
      if (yBot < -20 || yTop > H) continue;
      const x = x0 + tile.lane * laneW + 6, w = laneW - 12;
      const color = FINGER_COLORS[fingerOf(s.lanes[tile.lane])] || '#ccc';
      ctx.globalAlpha = tile.state === 'missed' || tile.state === 'broken' ? 0.3 : 1;
      if (tile.hold) {
        ctx.fillStyle = hexAlpha(color, tile.state === 'holding' ? 0.9 : 0.55);
        const top = Math.max(yTop, -10);
        roundRect(x + w * 0.2, top, w * 0.6, (tile.state === 'holding' ? hitY : yBot) - top, 8);
        ctx.fill();
      }
      const headY = tile.state === 'holding' ? hitY - 14 : yBot - 28;
      ctx.fillStyle = color;
      roundRect(x, headY, w, 28, 8);
      ctx.fill();
      if (tile.upper) { ctx.lineWidth = 3; ctx.strokeStyle = dark ? '#ffffff' : '#1b2433'; ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      roundRect(x + 3, headY + 3, w - 6, 8, 4);
      ctx.fill();
      ctx.fillStyle = '#1b2433';
      ctx.font = `bold 19px ${FONT}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const k = s.lanes[tile.lane];
      ctx.fillText(tile.upper ? '⇧' + k.toUpperCase() : k, x + w / 2, headY + 15);
      ctx.globalAlpha = 1;
    }

    if (PIANO[s.skin]) drawPianoKeys(PIANO[s.skin], n, laneW, x0, hitY);
    else for (let i = 0; i < n; i++) {
      const x = x0 + i * laneW + 4, w = laneW - 8;
      const color = FINGER_COLORS[fingerOf(s.lanes[i])] || '#ccc';
      ctx.fillStyle = s.pressed[i] ? color : (dark ? '#2b3442' : '#ffffff');
      roundRect(x, hitY + 14, w, 44, 9);
      ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = color; ctx.stroke();
      ctx.fillStyle = s.pressed[i] ? '#1b2433' : (dark ? '#e8edf5' : '#1b2433');
      ctx.font = `bold 22px ${FONT}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(s.lanes[i], x + w / 2, hitY + 37);
    }

    for (const j of s.judgements) {
      j.life -= 1 / 60;
      ctx.globalAlpha = Math.max(0, Math.min(1, j.life * 2.5));
      ctx.font = `bold 17px ${FONT}`;
      ctx.fillStyle = j.color;
      ctx.textAlign = 'center';
      edgeText(ctx, j.text, x0 + (j.lane + 0.5) * laneW, hitY - 40 - (0.7 - j.life) * 40);
    }
    ctx.globalAlpha = 1;
    s.judgements = s.judgements.filter(j => j.life > 0);

    if (s.entry) {
      ctx.textAlign = 'left';
      ctx.font = `bold 14px ${FONT}`;
      ctx.fillStyle = dark ? '#e8edf5' : '#1b2433';
      edgeText(ctx, '♪ ' + s.entry.title, 12, 22, 3);
      if (s.entry.custom) {
        ctx.font = `12px ${FONT}`;
        ctx.fillStyle = dark ? '#dfe6f0' : '#3d4a5e';
        edgeText(ctx, s.entry.credit.slice(0, 110), 12, 40, 3);
      }
    }
    if (s.banner && t < s.banner.until && !s.countdown) {
      ctx.textAlign = 'center';
      ctx.font = `bold 56px ${FONT}`;
      ctx.fillStyle = '#7a5af8';
      edgeText(ctx, s.banner.text, W / 2, H / 2 - 60, 7);
      ctx.font = `bold 20px ${FONT}`;
      ctx.fillStyle = dark ? '#e8edf5' : '#1b2433';
      edgeText(ctx, s.banner.sub, W / 2, H / 2 - 22, 5);
      if (s.levelStart && t < s.levelStart && s.spb) {
        const left = Math.ceil((s.levelStart - t) / s.spb);
        if (left <= 4) { ctx.font = `bold 40px ${FONT}`; ctx.fillStyle = '#7a5af8'; edgeText(ctx, String(left), W / 2, H / 2 + 26, 6); }
      }
    }
  }

  // Klavier-Skins: die Trefferzeile wird zur Klaviatur (weiße Tasten = Spuren, schwarze Tasten dazwischen)
  const PIANO = {
    holz:      { white: ['#f3dfbd', '#d9b98a'], whiteDown: ['#c99b62', '#a87b45'], black: ['#5a3518', '#2e1a0b'], edge: '#6b4423', text: '#3b220e', felt: '#7a1f1f', frame: ['#8a5a2b', '#5e3b1a'] },
    fluegel:   { white: ['#fffdf6', '#e9e4d6'], whiteDown: ['#d8d2c0', '#bdb6a2'], black: ['#2a2a2e', '#050507'], edge: '#1a1a1d', text: '#1b1b1f', felt: '#8c1d2a', frame: ['#1c1c20', '#050506'], gold: true },
    neonpiano: { white: ['#1c1238', '#130b29'], whiteDown: null, black: ['#05030d', '#000000'], edge: '#ff5ec4', text: '#ffffff', felt: '#00e5ff', frame: ['#0b0620', '#05030d'], neon: true },
    // v24: weitere Klaviere
    konzert:   { white: ['#fffdf4', '#ebe3cf'], whiteDown: ['#d6ccb2', '#b9ad90'], black: ['#1a1a1e', '#000000'], edge: '#2a1a10', text: '#1b1b1f', felt: '#9a1424', frame: ['#2a0a10', '#120306'], gold: true },
    jazz:      { white: ['#f6e7c4', '#dcc79a'], whiteDown: ['#c9a96a', '#a88a50'], black: ['#2a1a12', '#0c0705'], edge: '#3a2414', text: '#2a1608', felt: '#1f5a3a', frame: ['#3a2216', '#1c0f08'], gold: true },
    spielzeug: { white: ['#ffffff', '#f3eefc'], whiteDown: ['#ffd6ec', '#ffb3d9'], black: ['#ff6fae', '#d9468a'], edge: '#b06ad9', text: '#5a3a8a', felt: '#ffd34e', frame: ['#8fd3ff', '#5fb0ea'] },
    kristall:  { white: ['#e8f8ff', '#b9e4f7'], whiteDown: ['#9fd8f2', '#6fc0e6'], black: ['#1d4a6e', '#0b2236'], edge: '#5ab4e0', text: '#0b3050', felt: '#bff4ff', frame: ['#0e3a5a', '#061c30'] },
    // v3.1
    notenregen: { white: ['#fff6df', '#ead9b0'], whiteDown: ['#d9c08a', '#bfa066'], black: ['#33240f', '#150d04'], edge: '#6b4f22', text: '#2b1c08', felt: '#b8862b', frame: ['#2c2010', '#150e06'], gold: true },
    openair:   { white: ['#fffaf0', '#e6dcc8'], whiteDown: ['#ffd98a', '#e8b14c'], black: ['#2b2028', '#0d080c'], edge: '#5a2f63', text: '#24102a', felt: '#e0752f', frame: ['#33204a', '#150c22'], gold: true },
    lagerfeuer: { white: ['#fff1dc', '#e2c49a'], whiteDown: ['#ffc46b', '#e08a34'], black: ['#33231a', '#120a06'], edge: '#5c3a22', text: '#2a1608', felt: '#e0752f', frame: ['#2b1c14', '#120b08'] },
    winterdorf: { white: ['#f7fbff', '#d6e2f0'], whiteDown: ['#ffd9a0', '#e8b468'], black: ['#23365c', '#0b1530'], edge: '#7d93b8', text: '#12213f', felt: '#c8323c', frame: ['#1b2c50', '#0b1530'] },
    ballsaal:  { white: ['#fffaf0', '#eadfca'], whiteDown: ['#f6d58a', '#dcae4c'], black: ['#2c1a22', '#10070b'], edge: '#8a6a34', text: '#2c1a12', felt: '#a8283c', frame: ['#4a2430', '#22101a'], gold: true },
    mondsee:   { white: ['#eef3ff', '#c9d5f0'], whiteDown: ['#a9bce6', '#879ed0'], black: ['#1c2748', '#080d20'], edge: '#5a6ea8', text: '#101a38', felt: '#cfdcff', frame: ['#121b38', '#060a1a'] },
    salon:     { white: ['#fff4dc', '#e3cfa4'], whiteDown: ['#d1b378', '#b0905a'], black: ['#3a1d12', '#160905'], edge: '#5b2f1a', text: '#2e170b', felt: '#7d1f2b', frame: ['#4a2415', '#241008'], gold: true }
  };
  // v24: Klavier-Zeichnungen für die Hintergründe (Seitenansicht Flügel, Klavier, Spielzeugklavier)
  function grandPiano(x, y, sc, body, lid, keys, flip) {
    ctx.save(); ctx.translate(x, y); ctx.scale(sc * (flip ? -1 : 1), sc);
    ctx.fillStyle = body;
    for (const lx of [-100, 64, 104]) { ctx.fillRect(lx, -72, 9, 72); ctx.fillRect(lx - 3, -4, 15, 4); }
    ctx.fillRect(-34, -44, 5, 44); ctx.fillRect(-42, -4, 21, 4);
    ctx.beginPath(); ctx.moveTo(-112, -70); ctx.lineTo(-112, -102); ctx.lineTo(40, -102); ctx.quadraticCurveTo(92, -102, 108, -90); ctx.quadraticCurveTo(124, -72, 134, -70); ctx.closePath(); ctx.fill();
    ctx.fillStyle = lid; ctx.beginPath(); ctx.moveTo(-78, -103); ctx.lineTo(132, -103); ctx.lineTo(112, -186); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = body; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(56, -103); ctx.lineTo(96, -160); ctx.stroke();
    ctx.fillStyle = body; ctx.beginPath(); ctx.moveTo(-104, -102); ctx.lineTo(-96, -132); ctx.lineTo(-76, -130); ctx.lineTo(-82, -102); ctx.fill();
    ctx.fillStyle = keys; ctx.fillRect(-126, -94, 16, 9); ctx.fillStyle = body; for (let k = 0; k < 3; k++) ctx.fillRect(-124 + k * 5, -94, 2, 4);
    // Bank
    ctx.fillRect(-176, -52, 44, 8); ctx.fillRect(-172, -44, 5, 44); ctx.fillRect(-141, -44, 5, 44);
    ctx.restore();
  }
  function uprightPiano(x, y, sc, body, keys, trim, toy) {
    ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
    ctx.fillStyle = body;
    if (toy) { ctx.beginPath(); ctx.moveTo(-60, -60); ctx.lineTo(-60, -120); ctx.quadraticCurveTo(-60, -150, -30, -150); ctx.lineTo(30, -150); ctx.quadraticCurveTo(60, -150, 60, -120); ctx.lineTo(60, -60); ctx.closePath(); ctx.fill(); }
    else ctx.fillRect(-70, -160, 140, 100);
    const kw = toy ? 136 : 156; ctx.fillRect(-kw / 2, -64, kw, 12);
    ctx.fillRect(toy ? -54 : -66, -52, toy ? 108 : 132, 40);
    if (toy) { ctx.fillStyle = trim; for (const lx of [-46, 46]) { ctx.beginPath(); ctx.arc(lx, -8, 9, 0, Math.PI * 2); ctx.fill(); } }
    else { ctx.fillRect(-74, -12, 12, 12); ctx.fillRect(62, -12, 12, 12); }
    ctx.fillStyle = keys; ctx.fillRect(-kw / 2 + 4, -62, kw - 8, 8);
    ctx.fillStyle = toy ? trim : body; for (let k = 0; k < (toy ? 6 : 9); k++) ctx.fillRect(-kw / 2 + 12 + k * (kw - 24) / (toy ? 6 : 9), -62, toy ? 6 : 4, 5);
    ctx.strokeStyle = trim; ctx.lineWidth = 3;
    if (toy) { ctx.strokeRect(-44, -136, 88, 60); ctx.fillStyle = trim; ctx.font = 'bold 26px serif'; ctx.textAlign = 'center'; ctx.fillText('♪', 0, -96); }
    else { ctx.strokeRect(-58, -150, 116, 76); ctx.strokeRect(-56, -46, 112, 28); ctx.fillStyle = 'rgba(255,250,235,0.55)'; ctx.fillRect(-26, -130, 52, 34); ctx.strokeStyle = 'rgba(40,20,10,0.5)'; ctx.lineWidth = 1; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-22, -124 + k * 7); ctx.lineTo(22, -124 + k * 7); ctx.stroke(); } }
    ctx.restore();
  }
  const BLACK_AFTER = [1, 1, 0, 1, 1, 1, 0];   // wie auf dem Klavier: c# d# – f# g# a# –
  function drawPianoKeys(pk, n, laneW, x0, hitY) {
    const top = hitY + 6, bot = H - 2, kw = laneW;
    // Rahmen (Gehäuse) mit rotem Filzstreifen
    const fg = ctx.createLinearGradient(0, top - 12, 0, top);
    fg.addColorStop(0, pk.frame[0]); fg.addColorStop(1, pk.frame[1]);
    ctx.fillStyle = fg; ctx.fillRect(x0 - 10, top - 12, kw * n + 20, bot - top + 14);
    ctx.fillStyle = pk.felt; ctx.fillRect(x0 - 2, top - 3, kw * n + 4, 3);
    for (let i = 0; i < n; i++) {
      const x = x0 + i * kw + 1, w = kw - 2, down = s.pressed[i];
      const color = FINGER_COLORS[fingerOf(s.lanes[i])] || '#ccc';
      const g = ctx.createLinearGradient(0, top, 0, bot);
      if (pk.neon) { g.addColorStop(0, down ? hexAlpha(color, 0.9) : pk.white[0]); g.addColorStop(1, down ? hexAlpha(color, 0.6) : pk.white[1]); }
      else { const c = down ? pk.whiteDown : pk.white; g.addColorStop(0, c[0]); g.addColorStop(1, c[1]); }
      ctx.fillStyle = g;
      roundRect(x, top + (down ? 2 : 0), w, bot - top, [0, 0, 6, 6]); ctx.fill();
      ctx.lineWidth = pk.neon ? 2 : 1.5; ctx.strokeStyle = pk.neon ? color : pk.edge; ctx.stroke();
      if (pk.neon) { ctx.shadowColor = color; ctx.shadowBlur = down ? 18 : 6; ctx.stroke(); ctx.shadowBlur = 0; }
      // Fingerfarbe als schmaler Streifen unten, damit die Zuordnung bleibt
      ctx.fillStyle = hexAlpha(color, down ? 1 : 0.75);
      ctx.fillRect(x + 4, bot - 7, w - 8, 4);
      ctx.fillStyle = pk.text;
      ctx.font = `bold 21px ${FONT}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(s.lanes[i], x + w / 2, top + (bot - top) * 0.66 + (down ? 2 : 0));
    }
    // schwarze Tasten auf den Grenzen (nicht über den Buchstaben)
    for (let i = 0; i < n - 1; i++) {
      if (!BLACK_AFTER[i % 7]) continue;
      const bw = kw * 0.42, bx = x0 + (i + 1) * kw - bw / 2, bh = (bot - top) * 0.42;
      const g = ctx.createLinearGradient(0, top, 0, top + bh);
      g.addColorStop(0, pk.black[0]); g.addColorStop(1, pk.black[1]);
      ctx.fillStyle = g;
      roundRect(bx, top, bw, bh, [0, 0, 4, 4]); ctx.fill();
      if (pk.neon) { ctx.strokeStyle = 'rgba(0,229,255,0.7)'; ctx.lineWidth = 1.5; ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(bx + 3, top + 2, bw - 6, 3);
    }
    if (pk.gold) { ctx.fillStyle = '#c9a227'; ctx.fillRect(x0 - 10, top - 14, kw * n + 20, 2); }
  }

  // Hintergründe aus dem Münz-Shop (dunkel, damit die Steine gut sichtbar bleiben)
  let bgStars = null;
  function drawSkin(skin, t) {
    if (typeof SkinArt !== 'undefined' && SkinArt.has(skin)) { SkinArt.draw(ctx, W, H, skin, t); return; }
    if (!bgStars) bgStars = Array.from({ length: 80 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.6 + 0.4 }));
    const g = (stops) => { const bg = ctx.createLinearGradient(0, 0, 0, H); stops.forEach((c, i) => bg.addColorStop(i / (stops.length - 1), c)); ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); };
    const starsAt = a => bgStars.forEach(st => { ctx.fillStyle = `rgba(255,255,255,${a * (0.5 + 0.5 * Math.sin(t * 2 + st.x * 50))})`; ctx.beginPath(); ctx.arc(st.x * W, st.y * H, st.r, 0, Math.PI * 2); ctx.fill(); });
    if (skin === 'abend') {
      g(['#2b1a4f', '#7a2f68', '#c4547a', '#ff8c5a']);
      ctx.fillStyle = 'rgba(255,220,140,0.6)'; ctx.beginPath(); ctx.arc(W * 0.5, H * 0.8, 90, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1e1230';
      let x = 0, i = 0;
      while (x < W) { const w = 30 + (i * 37) % 40, h = 40 + (i * 53) % 90; ctx.fillRect(x, H - h, w, h); x += w + 4; i++; }
    } else if (skin === 'arcade') {
      g(['#0a0418', '#2a1050']);
      ctx.strokeStyle = 'rgba(255,60,200,0.35)'; ctx.lineWidth = 1.5;
      const hz = H * 0.45;
      for (let i = -12; i <= 12; i++) { ctx.beginPath(); ctx.moveTo(W / 2 + i * 18, hz); ctx.lineTo(W / 2 + i * 160, H); ctx.stroke(); }
      for (let k = 0; k < 10; k++) { const y = hz + Math.pow(((k + (t * 1.2) % 1) / 10), 2) * (H - hz); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      starsAt(0.6);
    } else if (skin === 'polar') {
      g(['#04121f', '#0b2a3c', '#123a4a']);
      starsAt(0.7);
      [['rgba(60,255,170,', 0.25], ['rgba(140,120,255,', 0.42]].forEach(([c, base], k) => {
        ctx.fillStyle = c + '0.16)';
        ctx.beginPath(); ctx.moveTo(0, H * (base + 0.2));
        for (let x = 0; x <= W; x += 20) ctx.lineTo(x, H * base + Math.sin(x / 100 + t * 0.6 + k * 2) * 36);
        ctx.lineTo(W, H * (base + 0.2)); ctx.fill();
      });
    } else if (skin === 'tafel') {
      g(['#1f3a2e', '#24412f']);
      ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 2;
      for (let k = 0; k < 14; k++) { const y = (k * 71) % H, x = (k * 131) % W; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 60, y - 20, x + 140, y + 6); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.font = '28px "Segoe Print", "Comic Sans MS", cursive';
      ['♪', 'a s d f', '♫', 'j k l ö', '♩'].forEach((w, k) => ctx.fillText(w, (k * 0.21 + 0.04) * W, H * (0.18 + (k % 3) * 0.28)));
      ctx.fillStyle = '#6b4a30'; ctx.fillRect(0, H - 14, W, 14);
    } else if (skin === 'herbst') {
      g(['#3b2414', '#6b3a1a', '#a0521f']);
      if (!drawSkin.leaves) drawSkin.leaves = Array.from({ length: 26 }, () => ({ x: Math.random(), y: Math.random(), s: 0.5 + Math.random(), r: Math.random() * 6 }));
      ctx.font = '22px serif';
      drawSkin.leaves.forEach((l, k) => { const y = ((l.y + t * 0.04 * l.s) % 1) * H, x = (l.x * W + Math.sin(t + k) * 30); ctx.save(); ctx.translate(x, y); ctx.rotate(l.r + t * l.s); ctx.globalAlpha = 0.55; ctx.fillText(k % 3 ? '🍂' : '🍁', 0, 0); ctx.restore(); });
    } else if (skin === 'gameboy') {
      ctx.fillStyle = '#0f380f'; ctx.fillRect(0, 0, W, H);
      const px = 8;
      for (let y = 0; y < H; y += px) for (let x = 0; x < W; x += px) {
        const v = (Math.sin(x * 0.013 + t * 0.6) + Math.cos(y * 0.017 - t * 0.4)) * 0.5;
        if (v > 0.55) { ctx.fillStyle = '#306230'; ctx.fillRect(x, y, px - 1, px - 1); } else if (v > 0.3 && ((x + y) / px) % 2 === 0) { ctx.fillStyle = '#1d4a1d'; ctx.fillRect(x, y, px - 1, px - 1); }
      }
      ctx.fillStyle = '#8bac0f';
      for (let k = 0; k < 6; k++) { const bx = ((k * 0.17 + t * 0.03) % 1) * W, by = H * (0.15 + (k % 3) * 0.25); [[1,0],[2,0],[4,0],[5,0],[0,1],[1,1],[2,1],[3,1],[4,1],[5,1],[6,1],[1,2],[2,2],[3,2],[4,2],[5,2],[2,3],[3,3],[4,3],[3,4]].forEach(([a, b]) => ctx.fillRect(bx + a * 4, by + b * 4, 4, 4)); }
    } else if (skin === 'synth') {
      g(['#1a0b2e', '#6a1b6f', '#ff6a3d']);
      const hz = H * 0.62;
      const sg = ctx.createLinearGradient(0, hz - 140, 0, hz); sg.addColorStop(0, '#ffd34e'); sg.addColorStop(1, '#ff5ec4');
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(W / 2, hz, 120, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#6a1b6f'; for (let k = 0; k < 5; k++) ctx.fillRect(W / 2 - 130, hz - 20 - k * 22, 260, 4 + k);
      ctx.fillStyle = '#1a0b2e'; ctx.fillRect(0, hz, W, H - hz);
      ctx.strokeStyle = 'rgba(255,94,196,0.6)'; ctx.lineWidth = 1.5;
      for (let i = -14; i <= 14; i++) { ctx.beginPath(); ctx.moveTo(W / 2 + i * 14, hz); ctx.lineTo(W / 2 + i * 140, H); ctx.stroke(); }
      for (let k = 0; k < 10; k++) { const y = hz + Math.pow(((k + (t * 1.0) % 1) / 10), 2) * (H - hz); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      ctx.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1);
    } else if (skin === 'holz') {
      // warmes Holz mit Maserung, oben Notenpult mit Noten
      g(['#4a2c14', '#6b4020', '#4e2e15']);
      ctx.strokeStyle = 'rgba(30,15,5,0.25)'; ctx.lineWidth = 2;
      for (let k = 0; k < 22; k++) { const y0 = k * H / 22; ctx.beginPath(); ctx.moveTo(0, y0); for (let x = 0; x <= W; x += 30) ctx.lineTo(x, y0 + Math.sin(x / 90 + k * 1.7) * 6 + Math.sin(x / 23 + k) * 1.5); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,240,210,0.08)';
      ctx.fillRect(W * 0.18, 18, W * 0.64, 70);
      ctx.strokeStyle = 'rgba(255,240,210,0.16)'; ctx.lineWidth = 1;
      for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(W * 0.2, 32 + k * 10); ctx.lineTo(W * 0.8, 32 + k * 10); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,240,210,0.2)'; ctx.font = '26px serif';
      ['♩', '♪', '♫', '♬', '♪', '♩'].forEach((c, k) => ctx.fillText(c, W * (0.24 + k * 0.1), 62 - (k % 3) * 8));
      { const sc = Math.max(0.5, Math.min(1, H / 720)); ctx.globalAlpha = 0.6; uprightPiano(W * 0.09, H * 0.97, sc, '#2e1808', '#f3dfbd', '#8a5a2b'); uprightPiano(W * 0.91, H * 0.97, sc, '#2e1808', '#f3dfbd', '#8a5a2b'); ctx.globalAlpha = 1; }   // v24
    } else if (skin === 'fluegel') {
      // schwarzer Flügel-Lack mit goldenem Spiegelstreifen und Bühnenlicht
      g(['#050507', '#141418', '#08080a']);
      const sp = ctx.createRadialGradient(W / 2, -40, 10, W / 2, -40, H * 0.9);
      sp.addColorStop(0, 'rgba(255,236,180,0.22)'); sp.addColorStop(1, 'rgba(255,236,180,0)');
      ctx.fillStyle = sp; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(201,162,39,0.35)'; ctx.lineWidth = 1;
      for (let k = 0; k < 18; k++) { ctx.beginPath(); ctx.moveTo(W * 0.1 + k * W * 0.045, 0); ctx.lineTo(W * 0.3 + k * W * 0.025, H * 0.75); ctx.stroke(); }   // Saiten
      ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(0, H * 0.12, W, 2);
      { const sc = Math.max(0.5, Math.min(1, H / 720)); ctx.globalAlpha = 0.85; grandPiano(W * 0.11, H * 0.97, sc, '#1e1e24', '#2c2c34', '#f4efe0', 0); grandPiano(W * 0.89, H * 0.97, sc, '#1e1e24', '#2c2c34', '#f4efe0', 1); ctx.globalAlpha = 1; }   // v24
    } else if (skin === 'konzert') {
      // Klavierkonzert: Bühne mit Vorhang, mehrere Flügel, wandernde Scheinwerfer
      g(['#14040a', '#2a0812', '#1a0508']);
      const st = H * 0.8;
      const fl = ctx.createLinearGradient(0, st, 0, H); fl.addColorStop(0, '#5a3418'); fl.addColorStop(1, '#2a160a'); ctx.fillStyle = fl; ctx.fillRect(0, st, W, H - st);
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1; for (let x = 0; x < W; x += 46) { ctx.beginPath(); ctx.moveTo(x, st); ctx.lineTo(x + (x - W / 2) * 0.3, H); ctx.stroke(); }
      for (let k = 0; k < 3; k++) {
        const a = Math.sin(t * 0.4 + k * 2.1) * 0.35, sx = W * (0.2 + k * 0.3);
        ctx.save(); ctx.translate(sx, 0); ctx.rotate(a);
        const lg = ctx.createLinearGradient(0, 0, 0, H); lg.addColorStop(0, 'rgba(255,240,200,0.20)'); lg.addColorStop(1, 'rgba(255,240,200,0)');
        ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(14, 0); ctx.lineTo(150, H); ctx.lineTo(-150, H); ctx.fill(); ctx.restore();
      }
      const sc = Math.max(0.55, Math.min(1.1, H / 700));
      [[0.12, 1, 0], [0.88, 1, 1], [0.27, 0.72, 0], [0.73, 0.72, 1], [0.04, 0.6, 1], [0.96, 0.6, 0]].forEach(([fx, f, flip], k) => {
        const yy = st + (f < 0.8 ? -6 : 18) * sc;
        ctx.globalAlpha = f < 0.8 ? 0.6 : 0.95;
        grandPiano(W * fx, yy, sc * f, '#0a0a0c', `rgba(${40 + k * 4},${36},${40},1)`, '#f4efe0', flip);
        ctx.globalAlpha = 0.5 * f; ctx.fillStyle = '#c9a227'; ctx.save(); ctx.translate(W * fx, yy); ctx.scale(sc * f * (flip ? -1 : 1), sc * f); ctx.fillRect(-112, -103, 246, 2); ctx.restore();
      });
      ctx.globalAlpha = 1;
      // Vorhang
      const cur = (x0, w0, dir) => { for (let k = 0; k < 6; k++) { const x = x0 + dir * k * w0 / 6, cg = ctx.createLinearGradient(x, 0, x + dir * w0 / 6, 0); cg.addColorStop(0, '#7a0c1c'); cg.addColorStop(0.5, '#b81a30'); cg.addColorStop(1, '#5a0814'); ctx.fillStyle = cg; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + dir * w0 / 6, 0); ctx.quadraticCurveTo(x + dir * w0 / 6 + Math.sin(t + k) * 3, H * 0.5, x + dir * (w0 / 6 - 10 + k * 3), st); ctx.lineTo(x + dir * (k * 2), st); ctx.fill(); } };
      cur(0, W * 0.07, 1); cur(W, W * 0.07, -1);
      ctx.fillStyle = '#8a0f22'; ctx.fillRect(0, 0, W, 26); ctx.fillStyle = '#c9a227'; ctx.fillRect(0, 26, W, 3);
      for (let x = 0; x < W; x += 40) { ctx.fillStyle = '#a3142a'; ctx.beginPath(); ctx.arc(x + 20, 26, 20, 0, Math.PI); ctx.fill(); }
    } else if (skin === 'notenregen') {
      // dunkles Pergament, goldene Notenzeilen, die Noten ziehen langsam vorbei
      g(['#2a1d0c', '#1d1408', '#120c05']);
      const gap = Math.max(9, H * 0.017), step = Math.max(150, H * 0.24);
      for (let k = 0, y = H * 0.08; y < H; k++, y += step) {
        const wave = x => Math.sin(x * 0.006 + k * 1.7) * gap * 1.6;
        ctx.strokeStyle = 'rgba(226,186,104,0.30)'; ctx.lineWidth = 1.2;
        for (let l = 0; l < 5; l++) { ctx.beginPath(); for (let x = 0; x <= W + 20; x += 20) ctx.lineTo(x, y + l * gap + wave(x)); ctx.stroke(); }
        const sp = 92, off = (t * (9 + k * 3)) % sp, first = Math.floor(t * (9 + k * 3) / sp);
        for (let i = -1; i * sp - off < W + 40; i++) {
          const r = Math.abs(Math.sin((i + first) * 12.9 + k * 78.2) * 43758.5) % 1, x = i * sp - off + r * 24, yy = y + Math.round(r * 8) * gap / 2 + wave(x);
          ctx.fillStyle = ctx.strokeStyle = `rgba(240,204,128,${0.34 + 0.2 * r})`; ctx.lineWidth = 2; ctx.save(); ctx.translate(x, yy); ctx.rotate(-0.35); ctx.beginPath(); ctx.ellipse(0, 0, gap * 0.72, gap * 0.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
          const up = r > 0.45, sx = x + (up ? 1 : -1) * gap * 0.64, ey = yy + (up ? -1 : 1) * gap * 3.4; ctx.beginPath(); ctx.moveTo(sx, yy); ctx.lineTo(sx, ey); if ((i + first) % 3 === 0) ctx.quadraticCurveTo(sx + gap * 0.4, ey + (up ? 1 : -1) * gap, sx + gap * 1.3, ey + (up ? 1 : -1) * gap * 1.6); ctx.stroke();
        }
      }
    } else if (skin === 'openair') {
      // Open-Air in der Dämmerung: Lichterketten, Scheinwerfer, Publikum – je länger die Kombo, desto mehr geht es mit
      g(['#241a4d', '#7a3a76', '#f0884a']); const fl = H * 0.78, sc = Math.max(0.6, Math.min(1.15, H / 700)), mood = Math.min(1, (s ? s.combo : 24) / 40);
      for (let k = 0; k < 40; k++) { const a = Math.abs(Math.sin(k * 91.7) * 9301) % 1, b = Math.abs(Math.sin(k * 47.3) * 4957) % 1; ctx.fillStyle = `rgba(255,255,255,${0.2 + 0.3 * Math.abs(Math.sin(t * 0.7 + k))})`; ctx.fillRect(a * W, b * H * 0.35, 1.8, 1.8); }
      const sg = ctx.createRadialGradient(W * 0.86, fl * 0.96, 5, W * 0.86, fl * 0.96, H * 0.42); sg.addColorStop(0, 'rgba(255,226,150,0.95)'); sg.addColorStop(0.16, 'rgba(255,196,110,0.8)'); sg.addColorStop(1, 'rgba(255,170,90,0)'); ctx.fillStyle = sg; ctx.fillRect(0, 0, W, fl);
      [['#5a2f63', 0.2, 0.004, 1], ['#3b2150', 0.12, 0.008, 3]].forEach(([col, a, f, p]) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, fl); for (let x = 0; x <= W + 12; x += 12) ctx.lineTo(x, fl - H * a * (0.55 + 0.45 * Math.sin(x * f + p))); ctx.lineTo(W, fl); ctx.fill(); });
      ctx.fillStyle = '#24163a'; ctx.fillRect(0, fl, W, H - fl); ctx.fillStyle = '#4b2c22'; ctx.fillRect(0, fl - 4, W * 0.27, 22 * sc);
      for (let r = 0; r < 3; r++) { const y0 = H * (0.03 + r * 0.05), dip = H * 0.1; ctx.strokeStyle = 'rgba(20,10,30,0.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-10, y0); ctx.quadraticCurveTo(W * (0.35 + r * 0.15), y0 + dip * 2, W + 10, y0); ctx.stroke();
        for (let i = 1; i < 18; i++) { const q = i / 18, x = 2 * q * (1 - q) * W * (0.35 + r * 0.15) + q * q * W, y = y0 + 4 * q * (1 - q) * dip, on = 0.55 + 0.45 * Math.sin(t * 2.4 + i * 1.7 + r); ctx.fillStyle = `rgba(255,214,120,${0.16 * on + 0.1 * mood})`; ctx.beginPath(); ctx.arc(x, y + 5, 13, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = ['#ffe08a', '#ff9f7a', '#9fd8ff'][(i + r) % 3]; ctx.beginPath(); ctx.arc(x, y + 5, 4.2, 0, Math.PI * 2); ctx.fill(); } }
      ctx.globalCompositeOperation = 'lighter';
      [[0.2, 0.17, '255,214,130'], [0.8, 0.83, '255,214,130'], [0.35, 0.5, '255,150,120'], [0.65, 0.5, '150,170,255']].forEach(([a, b, c], i) => {
        const x = W * a, tx = W * b + Math.sin(t * 0.5 + i * 1.7) * W * 0.05, lg = ctx.createLinearGradient(x, 0, tx, fl); lg.addColorStop(0, `rgba(${c},${0.2 + mood * 0.12})`); lg.addColorStop(1, `rgba(${c},0.02)`);
        ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(x - 8, 0); ctx.lineTo(x + 8, 0); ctx.lineTo(tx + W * 0.1, fl + 20); ctx.lineTo(tx - W * 0.1, fl + 20); ctx.fill();
      });
      ctx.globalCompositeOperation = 'source-over';
      grandPiano(W * 0.13, fl, sc, '#120a1c', '#2f2040', '#fffaf0', 0);
      for (let row = 0; row < 2; row++) for (let i = 0; i < 26; i++) {
        const x = (i + (row ? 0.5 : 0)) * W / 25, up = Math.max(0, Math.sin(t * 3.2 + i * 1.3 + row)) * mood, y = H - 6 - (1 - row) * 20 * sc - up * 9, r = 12 * sc; ctx.fillStyle = row ? '#0c0616' : '#1a0e2a';
        ctx.beginPath(); ctx.arc(x, y - r, r * 0.8, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(x, y + r * 0.9, r * 1.35, r * 1.2, 0, 0, Math.PI * 2); ctx.fill();
        if (mood > 0.3 && (i * 7 + row) % 4 === 0) { ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 5 * sc; ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x - r * 1.4, y - r * 2.4 - up * 6); ctx.moveTo(x + r, y); ctx.lineTo(x + r * 1.4, y - r * 2.4 - up * 6); ctx.stroke(); }
      }
    } else if (skin === 'lagerfeuer') {
      // Abend auf der Waldlichtung: Zelt, Feuer mit Funken und eine Gitarre am Baumstamm
      g(['#0c1430', '#25305c', '#7a4a5a']); const fl = H * 0.8, sc = Math.max(0.6, Math.min(1.2, H / 680)), R = (k, m) => Math.abs(Math.sin(k * m) * 9301) % 1;
      for (let k = 0; k < 80; k++) { ctx.fillStyle = `rgba(255,255,255,${0.22 + 0.35 * Math.abs(Math.sin(t * 0.7 + k))})`; ctx.fillRect(R(k, 91.7) * W, R(k, 47.3) * fl * 0.6, 1.8, 1.8); }
      [['#1c2747', 0.36, 30, 1], ['#101a30', 0.27, 22, 5]].forEach(([col, hh, n, z]) => { ctx.fillStyle = col; for (let i = 0; i <= n; i++) { const x = i * W / n + (R(i + z, 3.3) - 0.5) * 20, h = H * hh * (0.6 + 0.5 * R(i + z, 7.7)), b = h * 0.24; for (let l = 0; l < 3; l++) { const y = fl - h * (0.12 + l * 0.27); ctx.beginPath(); ctx.moveTo(x - b * (1 - l * 0.24), y); ctx.lineTo(x, y - h * 0.42); ctx.lineTo(x + b * (1 - l * 0.24), y); ctx.fill(); } ctx.fillRect(x - 3, fl - h * 0.14, 6, h * 0.14); } });
      ctx.fillStyle = '#152016'; ctx.fillRect(0, fl, W, H - fl);
      const tx = W * 0.88, ty = fl + 26 * sc; ctx.fillStyle = '#b8542e'; ctx.beginPath(); ctx.moveTo(tx - 105 * sc, ty); ctx.lineTo(tx, ty - 120 * sc); ctx.lineTo(tx + 105 * sc, ty); ctx.fill(); ctx.fillStyle = '#3a1710'; ctx.beginPath(); ctx.moveTo(tx - 26 * sc, ty); ctx.lineTo(tx, ty - 92 * sc); ctx.lineTo(tx + 26 * sc, ty); ctx.fill(); ctx.strokeStyle = '#e08a5a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(tx - 105 * sc, ty); ctx.lineTo(tx, ty - 120 * sc); ctx.lineTo(tx + 105 * sc, ty); ctx.stroke();
      const fx = W * 0.12, fy = fl + 44 * sc, fr = 1 + 0.06 * Math.sin(t * 6.1) + 0.05 * Math.sin(t * 9.7), hg = ctx.createRadialGradient(fx, fy - 30 * sc, 6, fx, fy - 30 * sc, 330 * sc * fr); hg.addColorStop(0, 'rgba(255,170,70,0.55)'); hg.addColorStop(0.4, 'rgba(255,120,40,0.2)'); hg.addColorStop(1, 'rgba(255,100,30,0)'); ctx.fillStyle = hg; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.translate(fx + 86 * sc, fy + 2); ctx.scale(sc, sc); ctx.rotate(0.24); ctx.fillStyle = '#8a4f22'; ctx.beginPath(); ctx.ellipse(0, -18, 22, 20, 0, 0, Math.PI * 2); ctx.ellipse(0, -46, 16, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#2a1408'; ctx.beginPath(); ctx.arc(0, -34, 7, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(-3, -112, 6, 62); ctx.fillRect(-6, -124, 12, 14); ctx.restore();
      ctx.save(); ctx.translate(fx, fy); ctx.scale(sc, sc); ctx.fillStyle = '#4a2c18'; for (const a of [-0.35, 0.35]) { ctx.save(); ctx.rotate(a); ctx.fillRect(-42, -8, 84, 13); ctx.restore(); }
      [['#ff7a1f', 34, 88], ['#ffae35', 23, 62], ['#ffe08a', 12, 36]].forEach(([c, w, h], i) => { const k = h * (1 + 0.14 * Math.sin(t * (5 + i) + i * 2)), dx = 6 * Math.sin(t * 3.4 + i); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-w, -6); ctx.quadraticCurveTo(-w * 0.9, -k * 0.6, dx, -k - 6); ctx.quadraticCurveTo(w * 0.9, -k * 0.6, w, -6); ctx.quadraticCurveTo(0, 8, -w, -6); ctx.fill(); });
      for (let k = 0; k < 16; k++) { const q = (t * 0.28 + R(k, 5.1)) % 1; ctx.fillStyle = `rgba(255,${190 - q * 90 | 0},90,${(1 - q) * 0.8})`; ctx.beginPath(); ctx.arc((R(k, 2.7) - 0.5) * 50 + Math.sin(t * 2 + k) * 14 * q, -50 - q * 230, 2.2 * (1 - q * 0.5), 0, Math.PI * 2); ctx.fill(); } ctx.restore();
    } else if (skin === 'winterdorf') {
      // Winterabend im Dorf: Häuser mit warmem Licht, geschmückter Baum, leiser Schneefall
      g(['#0b1636', '#1f3468', '#6a7fae']); const fl = H * 0.8, sc = Math.max(0.6, Math.min(1.15, H / 680)), R = (k, m) => Math.abs(Math.sin(k * m) * 9301) % 1;
      for (let k = 0; k < 60; k++) { ctx.fillStyle = `rgba(255,255,255,${0.2 + 0.35 * Math.abs(Math.sin(t * 0.7 + k))})`; ctx.fillRect(R(k, 91.7) * W, R(k, 47.3) * fl * 0.5, 1.8, 1.8); }
      [['#8fa3c8', 0.3, 0.005, 1], ['#c3d0e6', 0.16, 0.008, 3]].forEach(([col, a, f, p]) => { ctx.fillStyle = col; ctx.globalAlpha = 0.55; ctx.beginPath(); ctx.moveTo(0, fl); for (let x = 0; x <= W + 12; x += 12) ctx.lineTo(x, fl - H * a * (0.55 + 0.45 * Math.sin(x * f + p))); ctx.lineTo(W, fl); ctx.fill(); ctx.globalAlpha = 1; });
      [[0.05, 1, '#6e3b32'], [0.17, 0.8, '#4e4a6a'], [0.29, 0.62, '#7a5a3a'], [0.71, 0.62, '#5a3c50'], [0.95, 1, '#54463a']].forEach(([fx, f, col], i) => { const w = 118 * sc * f, h = 84 * sc * f, x = W * fx - w / 2, y = fl + 14 - h; ctx.fillStyle = col; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#eef4ff'; ctx.beginPath(); ctx.moveTo(x - 10, y + 5); ctx.lineTo(x + w / 2, y - 56 * sc * f); ctx.lineTo(x + w + 10, y + 5); ctx.fill();
        for (const [a, b] of [[0.16, 0.24], [0.62, 0.24]]) { const gl = 0.75 + 0.2 * Math.sin(t * 1.3 + i * 2 + a * 9); ctx.fillStyle = `rgba(255,206,110,${0.18 * gl})`; ctx.fillRect(x + w * a - 7, y + h * b - 7, w * 0.22 + 14, h * 0.34 + 14); ctx.fillStyle = `rgba(255,214,128,${gl})`; ctx.fillRect(x + w * a, y + h * b, w * 0.22, h * 0.34); ctx.fillStyle = col; ctx.fillRect(x + w * (a + 0.1), y + h * b, 2, h * 0.34); } });
      ctx.fillStyle = '#b9c8e6'; ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, fl + 8); for (let x = 0; x <= W + 16; x += 16) ctx.lineTo(x, fl + 6 + 8 * Math.sin(x * 0.01)); ctx.lineTo(W, H); ctx.fill();
      const bx = W * 0.84, by = fl + 34 * sc, bh = 210 * sc; ctx.fillStyle = '#4a2f1e'; ctx.fillRect(bx - 8 * sc, by - 22 * sc, 16 * sc, 24 * sc); for (let l = 0; l < 4; l++) { const y = by - 18 * sc - l * bh * 0.21, w = (82 - l * 17) * sc; ctx.fillStyle = l % 2 ? '#1f6b46' : '#185a3a'; ctx.beginPath(); ctx.moveTo(bx - w, y); ctx.lineTo(bx, y - bh * 0.36); ctx.lineTo(bx + w, y); ctx.quadraticCurveTo(bx, y + 12 * sc, bx - w, y); ctx.fill(); for (let i = 0; i < 5 - l; i++) { const c = ['#ffd257', '#ff6b5e', '#8fd0ff'][(i + l) % 3]; ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 1.6 + i * 2 + l); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(bx + (i - (4 - l) / 2) * w * 0.4, y - 6 * sc, 4.6 * sc, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; } }
      ctx.fillStyle = '#ffd95e'; ctx.save(); ctx.translate(bx, by - 18 * sc - bh * 0.99); ctx.beginPath(); for (let k = 0; k < 10; k++) { const r = (k % 2 ? 6 : 14) * sc, a = -Math.PI / 2 + k * Math.PI / 5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.fill(); ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,0.75)'; for (let k = 0; k < 70; k++) { const v = 0.025 + 0.03 * R(k, 3.7), y = ((R(k, 12.3) + t * v) % 1) * H, x = R(k, 8.9) * W + Math.sin(t * 0.6 + k) * 14; ctx.beginPath(); ctx.arc(x, y, 1.3 + 1.7 * R(k, 6.1), 0, Math.PI * 2); ctx.fill(); }
    } else if (skin === 'ballsaal') {
      // Wiener Ballsaal: hohe Fenster, Kronleuchter, spiegelndes Parkett, tanzende Paare
      g(['#5a2434', '#7c3a40', '#3a1822']); const fl = H * 0.76, sc = Math.max(0.6, Math.min(1.15, H / 680));
      for (let i = 0; i < 9; i++) { const x = (i + 0.5) * W / 9; if (i % 2) { const w = W / 9 * 0.52, y = H * 0.24; ctx.fillStyle = '#e8cf96'; ctx.beginPath(); ctx.moveTo(x - w / 2 - 5, fl - 26); ctx.lineTo(x - w / 2 - 5, y); ctx.arc(x, y, w / 2 + 5, Math.PI, 0); ctx.lineTo(x + w / 2 + 5, fl - 26); ctx.fill(); const wg = ctx.createLinearGradient(0, y - w / 2, 0, fl); wg.addColorStop(0, '#16224e'); wg.addColorStop(1, '#4a5f9c'); ctx.fillStyle = wg; ctx.beginPath(); ctx.moveTo(x - w / 2, fl - 30); ctx.lineTo(x - w / 2, y); ctx.arc(x, y, w / 2, Math.PI, 0); ctx.lineTo(x + w / 2, fl - 30); ctx.fill(); ctx.fillStyle = 'rgba(232,207,150,0.8)'; ctx.fillRect(x - 1.5, y - w / 2, 3, fl - 30 - y + w / 2); for (let k = 1; k < 4; k++) ctx.fillRect(x - w / 2, y + k * (fl - 30 - y) / 4, w, 2.5); }
        else { const pg = ctx.createLinearGradient(x - 16, 0, x + 16, 0); pg.addColorStop(0, '#b99a62'); pg.addColorStop(0.45, '#f6e6bf'); pg.addColorStop(1, '#a3834c'); ctx.fillStyle = pg; ctx.fillRect(x - 14, H * 0.1, 28, fl - H * 0.1); ctx.fillStyle = '#d9b665'; ctx.fillRect(x - 22, H * 0.08, 44, 14); ctx.fillRect(x - 20, fl - 14, 40, 14); } }
      const pf = ctx.createLinearGradient(0, fl, 0, H); pf.addColorStop(0, '#a8703c'); pf.addColorStop(1, '#5a3218'); ctx.fillStyle = pf; ctx.fillRect(0, fl, W, H - fl); ctx.strokeStyle = 'rgba(60,28,10,0.35)'; ctx.lineWidth = 1; for (let k = -10; k <= 30; k++) { ctx.beginPath(); ctx.moveTo(W / 2 + (k - 10) * W * 0.05, fl); ctx.lineTo(W / 2 + (k - 10) * W * 0.13, H); ctx.stroke(); }
      for (const cx of [0.2, 0.5, 0.8]) { const x = W * cx, y = H * 0.15, r = 62 * sc, cg = ctx.createRadialGradient(x, y, 4, x, y, r * 3.6); cg.addColorStop(0, 'rgba(255,232,170,0.5)'); cg.addColorStop(1, 'rgba(255,214,130,0)'); ctx.fillStyle = cg; ctx.fillRect(x - r * 4, 0, r * 8, y + r * 4); ctx.strokeStyle = '#e2bd62'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, y); ctx.moveTo(x - r, y); ctx.quadraticCurveTo(x, y + r * 0.9, x + r, y); ctx.moveTo(x - r * 0.55, y - 4); ctx.quadraticCurveTo(x, y + r * 0.5, x + r * 0.55, y - 4); ctx.stroke(); for (let k = -3; k <= 3; k++) { const f = 0.8 + 0.2 * Math.sin(t * 3 + k * 2 + cx * 9); ctx.fillStyle = `rgba(255,240,196,${f})`; ctx.beginPath(); ctx.arc(x + k * r / 3, y - 8 + Math.abs(k) * 1.5, 5 * sc, 0, Math.PI * 2); ctx.fill(); } }
      [[0.09, '#e8b7c0'], [0.2, '#a9c4e8'], [0.8, '#f0d69a'], [0.91, '#c9b2e4']].forEach(([px, col], i) => { const sw = Math.sin(t * 1.1 + i * 1.6), x = W * px + sw * 26 * sc, y = fl + (i % 2 ? 54 : 34) * sc, w = Math.cos(t * 1.1 + i * 1.6); ctx.fillStyle = 'rgba(40,16,8,0.3)'; ctx.beginPath(); ctx.ellipse(x, y, 40 * sc, 8 * sc, 0, 0, Math.PI * 2); ctx.fill(); ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
        const d = 9 + 5 * Math.abs(w), m = w < 0 ? -1 : 1; ctx.fillStyle = '#1c1420'; ctx.fillRect(m * d - 8, -84, 16, 50); ctx.fillRect(m * d - 7, -36, 6, 36); ctx.fillRect(m * d + 2, -36, 6, 36); ctx.beginPath(); ctx.arc(m * d, -94, 9, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-m * d - 7, -78); ctx.lineTo(-m * d + 7, -78); ctx.quadraticCurveTo(-m * d + 14, -40, -m * d + 32 + sw * 5, -1); ctx.lineTo(-m * d - 32 + sw * 5, -1); ctx.quadraticCurveTo(-m * d - 14, -40, -m * d - 7, -78); ctx.fill(); ctx.beginPath(); ctx.arc(-m * d, -88, 8, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-m * d, -72); ctx.lineTo(m * d, -78); ctx.stroke(); ctx.restore(); });
    } else if (skin === 'mondsee') {
      // Nacht am See: der Flügel steht auf dem Steg, der Mond spiegelt sich
      g(['#060b20', '#101c44', '#24386c']); const hz = H * 0.62, mx = W * 0.8, my = H * 0.17, mr = Math.min(W, H) * 0.075;
      for (let k = 0; k < 90; k++) { const a = Math.abs(Math.sin(k * 91.7) * 9301) % 1, b = Math.abs(Math.sin(k * 47.3) * 4957) % 1; ctx.fillStyle = `rgba(255,255,255,${0.25 + 0.35 * Math.abs(Math.sin(t * 0.7 + k))})`; ctx.fillRect(a * W, b * hz * 0.85, 1.8, 1.8); }
      const mg = ctx.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 5); mg.addColorStop(0, 'rgba(214,226,255,0.42)'); mg.addColorStop(1, 'rgba(214,226,255,0)'); ctx.fillStyle = mg; ctx.fillRect(0, 0, W, hz);
      ctx.fillStyle = '#eef2ff'; ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(150,166,210,0.4)'; [[-0.3, -0.2, 0.2], [0.25, 0.25, 0.26], [0.2, -0.4, 0.12]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(mx + x * mr, my + y * mr, r * mr, 0, Math.PI * 2); ctx.fill(); });
      [['#16244f', 0.16, 0.004, 0], ['#0e1838', 0.09, 0.008, 2]].forEach(([col, a, f, p]) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, hz); for (let x = 0; x <= W + 12; x += 12) ctx.lineTo(x, hz - H * a * (0.55 + 0.45 * Math.sin(x * f + p))); ctx.lineTo(W, hz); ctx.fill(); });
      const wg = ctx.createLinearGradient(0, hz, 0, H); wg.addColorStop(0, '#1d3266'); wg.addColorStop(1, '#070d22'); ctx.fillStyle = wg; ctx.fillRect(0, hz, W, H - hz);
      for (let k = 0; k < 16; k++) { const y = hz + 5 + k * k * (H - hz) / 256, w = mr * (0.5 + k * 0.1) * (0.7 + 0.3 * Math.sin(t * 1.2 + k * 1.9)); ctx.fillStyle = `rgba(226,234,255,${0.5 - k * 0.026})`; ctx.fillRect(mx - w + Math.sin(t * 0.8 + k) * 4, y, w * 2, 2.4); }
      const sc = Math.max(0.6, Math.min(1.15, H / 680)), px = W * 0.13, py = H * 0.86; ctx.fillStyle = '#0a0f22'; for (let x = 20; x < W * 0.27; x += W * 0.08) ctx.fillRect(x, py, 9, H - py);
      ctx.fillStyle = '#26304e'; ctx.fillRect(0, py, W * 0.28, 12 * sc); ctx.fillStyle = 'rgba(214,226,255,0.35)'; ctx.fillRect(0, py, W * 0.28, 2);
      grandPiano(px, py, sc, '#05070f', '#141b34', '#eef2ff', 0);
      ctx.strokeStyle = '#0a1024'; ctx.lineWidth = 3; for (let k = 0; k < 16; k++) { const x = W * 0.86 + k * W * 0.0095, h = H * (0.1 + 0.08 * Math.abs(Math.sin(k * 5.1))), s0 = Math.sin(t * 0.8 + k * 0.5) * 5; ctx.beginPath(); ctx.moveTo(x, H); ctx.quadraticCurveTo(x, H - h * 0.6, x + s0, H - h); ctx.stroke(); if (k % 3 === 0) { ctx.fillStyle = '#141c38'; ctx.beginPath(); ctx.ellipse(x + s0, H - h, 4, 14, s0 * 0.02, 0, Math.PI * 2); ctx.fill(); } }
    } else if (skin === 'salon') {
      // alter Salon: Tapete, Kerzenleuchter, Flügel auf dem Teppich
      g(['#231014', '#33161b', '#1b0b0d']); const fl = H * 0.8, sc = Math.max(0.6, Math.min(1.1, H / 700));
      for (let x = 0, k = 0; x < W; x += 34, k++) { ctx.fillStyle = k % 2 ? 'rgba(226,150,110,0.07)' : 'rgba(0,0,0,0.10)'; ctx.fillRect(x, 0, 34, fl); ctx.fillStyle = 'rgba(214,170,96,0.16)'; ctx.fillRect(x, 0, 1.5, fl); }
      ctx.fillStyle = '#3d2014'; ctx.fillRect(0, fl - 46 * sc, W, 46 * sc); ctx.fillStyle = '#c9a227'; ctx.globalAlpha = 0.5; ctx.fillRect(0, fl - 48 * sc, W, 2); ctx.globalAlpha = 1; ctx.fillStyle = '#2a140b'; ctx.fillRect(0, fl, W, H - fl);
      [[0.13, 0], [0.87, 1]].forEach(([fx, flip]) => {
        ctx.fillStyle = '#5a1522'; ctx.beginPath(); ctx.ellipse(W * fx, H * 0.93, 190 * sc, 26 * sc, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = 'rgba(201,162,39,0.6)'; ctx.lineWidth = 3; ctx.stroke();
        grandPiano(W * fx, H * 0.93, sc, '#2a120a', '#4a2415', '#fff4dc', flip);
      });
      [0.06, 0.24, 0.76, 0.94].forEach((fx, i) => {   // Wandleuchter mit drei Kerzen
        const x = W * fx, y = H * 0.36; ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y + 44); ctx.lineTo(x, y); ctx.moveTo(x - 26, y); ctx.quadraticCurveTo(x, y + 40, x + 26, y); ctx.stroke();
        [-26, 0, 26].forEach((dx, k) => { const f = 1 + 0.12 * Math.sin(t * 5 + i * 2 + k * 1.7), cg = ctx.createRadialGradient(x + dx, y - 34, 1, x + dx, y - 34, 90 * f); cg.addColorStop(0, 'rgba(255,196,96,0.30)'); cg.addColorStop(1, 'rgba(255,170,60,0)'); ctx.fillStyle = cg; ctx.fillRect(x + dx - 100, y - 134, 200, 200);
          ctx.fillStyle = '#f6e8c8'; ctx.fillRect(x + dx - 4, y - 24, 8, 24); ctx.fillStyle = '#ffce5c'; ctx.beginPath(); ctx.moveTo(x + dx, y - 42 * f); ctx.quadraticCurveTo(x + dx + 7, y - 30, x + dx, y - 25); ctx.quadraticCurveTo(x + dx - 7, y - 30, x + dx, y - 42 * f); ctx.fill(); });
      });
    } else if (skin === 'jazz') {
      // Jazzbar: Backsteinwand, Klavier und Flügel, Neonschild, Lampen, Rauch und Noten
      g(['#1c0f0a', '#2a1610', '#140a06']);
      ctx.fillStyle = 'rgba(120,50,30,0.18)';
      for (let y = 0, r = 0; y < H * 0.82; y += 22, r++) for (let x = (r % 2) * -24; x < W; x += 48) ctx.fillRect(x + 2, y + 2, 44, 18);
      const fy = H * 0.82; ctx.fillStyle = '#1a0d07'; ctx.fillRect(0, fy, W, H - fy); ctx.fillStyle = 'rgba(255,200,120,0.08)'; ctx.fillRect(0, fy, W, 3);
      const fl = 0.75 + 0.25 * Math.sin(t * 7) * Math.sin(t * 2.3);
      ctx.save(); ctx.font = `bold ${Math.round(Math.min(64, W * 0.06))}px "Segoe Script", cursive`; ctx.textAlign = 'center'; ctx.shadowColor = '#ff4fa3'; ctx.shadowBlur = 24 * fl; ctx.fillStyle = `rgba(255,120,190,${0.55 * fl})`; ctx.fillText('Jazz', W * 0.5, H * 0.16); ctx.restore();
      for (let k = 0; k < 3; k++) {
        const lx = W * (0.18 + k * 0.32), sw = Math.sin(t * 0.9 + k) * 0.05, ly = H * 0.22;
        ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx + Math.sin(sw) * ly, ly); ctx.stroke();
        const px = lx + Math.sin(sw) * ly;
        const lg = ctx.createRadialGradient(px, ly, 4, px, ly + 60, H * 0.6); lg.addColorStop(0, 'rgba(255,190,90,0.35)'); lg.addColorStop(1, 'rgba(255,190,90,0)');
        ctx.fillStyle = lg; ctx.fillRect(px - W * 0.3, ly, W * 0.6, H - ly);
        ctx.fillStyle = '#6a3a18'; ctx.beginPath(); ctx.moveTo(px - 18, ly + 14); ctx.lineTo(px + 18, ly + 14); ctx.lineTo(px + 8, ly); ctx.lineTo(px - 8, ly); ctx.fill();
        ctx.fillStyle = '#ffd890'; ctx.beginPath(); ctx.arc(px, ly + 15, 5, 0, Math.PI); ctx.fill();
      }
      const sc = Math.max(0.5, Math.min(1, H / 720));
      uprightPiano(W * 0.1, fy + 4, sc * 1.1, '#3a1d0e', '#f3e5c0', '#a8783a');
      grandPiano(W * 0.86, fy + 4, sc * 0.95, '#120806', '#241410', '#f3e5c0', true);
      uprightPiano(W * 0.3, fy + 4, sc * 0.7, '#2a1408', '#e8d8b0', '#8a6030'); uprightPiano(W * 0.66, fy + 4, sc * 0.7, '#2a1408', '#e8d8b0', '#8a6030');
      ctx.fillStyle = 'rgba(255,230,180,0.22)'; ctx.font = '30px serif';
      for (let k = 0; k < 9; k++) { const u = (t * 0.06 + k / 9) % 1; ctx.fillText(['♪', '♫', '♩', '♬'][k % 4], W * (0.05 + (k * 0.113) % 0.9) + Math.sin(t + k) * 20, fy - u * fy * 0.8); }
      ctx.strokeStyle = 'rgba(220,210,200,0.06)'; ctx.lineWidth = 18;
      for (let k = 0; k < 4; k++) { ctx.beginPath(); for (let y = fy; y > 0; y -= 20) ctx.lineTo(W * (0.15 + k * 0.25) + Math.sin(y / 70 + t * 0.6 + k) * 40, y); ctx.stroke(); }
    } else if (skin === 'spielzeug') {
      // Kinderzimmer voller Spielzeugklaviere, die im Takt hüpfen
      g(['#fff1f8', '#e8f4ff', '#fff6d8']);
      for (let y = 0, r = 0; y < H; y += 46, r++) for (let x = (r % 2) * 23; x < W; x += 46) { ctx.fillStyle = ['rgba(255,150,200,0.18)', 'rgba(130,200,255,0.18)', 'rgba(255,210,90,0.2)'][(r + x / 46 | 0) % 3]; ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill(); }
      const fy = H * 0.86; ctx.fillStyle = '#ffd9a8'; ctx.fillRect(0, fy, W, H - fy); ctx.fillStyle = '#f5c088'; for (let x = 0; x < W; x += 60) ctx.fillRect(x, fy, 2, H - fy);
      const cols = [['#ff6fae', '#ffffff', '#ffd34e'], ['#5fb0ea', '#ffffff', '#ff6fae'], ['#7ad67a', '#ffffff', '#b06ad9'], ['#ffb02e', '#ffffff', '#5fb0ea'], ['#b06ad9', '#ffffff', '#7ad67a'], ['#ff8a5c', '#fff', '#5fb0ea']];
      const sc = Math.max(0.45, Math.min(0.9, H / 800));
      [0.07, 0.2, 0.8, 0.93, 0.33, 0.67].forEach((fx, k) => {
        const hop = Math.max(0, Math.sin(t * 4 + k * 1.3)) * 10 * sc, small = k > 3 ? 0.7 : 1;
        ctx.globalAlpha = k > 3 ? 0.55 : 0.95;
        ctx.save(); ctx.translate(W * fx, fy - hop); ctx.rotate(Math.sin(t * 4 + k * 1.3) * 0.04); uprightPiano(0, 0, sc * small, cols[k][0], cols[k][1], cols[k][2], true); ctx.restore();
      });
      ctx.globalAlpha = 1;
      ctx.font = '26px serif'; ctx.textAlign = 'center';
      for (let k = 0; k < 10; k++) { const u = (t * 0.08 + k / 10) % 1; ctx.globalAlpha = 0.5 * (1 - u); ctx.fillStyle = cols[k % 6][0]; ctx.fillText(k % 2 ? '★' : '♪', W * ((k * 0.097 + 0.05) % 1), fy - 40 - u * H * 0.6); }
      ctx.globalAlpha = 1; ctx.textAlign = 'start';
    } else if (skin === 'kristall') {
      // Eispalast mit gläsernen Flügeln und Funkeln
      g(['#04162a', '#0a2c4e', '#0e3a62']);
      const fy = H * 0.82;
      const ig = ctx.createLinearGradient(0, fy, 0, H); ig.addColorStop(0, 'rgba(180,230,255,0.25)'); ig.addColorStop(1, 'rgba(180,230,255,0.05)'); ctx.fillStyle = ig; ctx.fillRect(0, fy, W, H - fy);
      ctx.strokeStyle = 'rgba(190,240,255,0.12)'; ctx.lineWidth = 1;
      for (let k = 0; k < 9; k++) { const x = W * k / 8; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x - 30, H * 0.3); ctx.lineTo(x + 20, H * 0.55); ctx.lineTo(x - 10, fy); ctx.stroke(); }
      const sc = Math.max(0.5, Math.min(1.05, H / 720));
      [[0.13, 1, 0], [0.87, 1, 1], [0.3, 0.65, 0], [0.7, 0.65, 1]].forEach(([fx, f, flip]) => {
        ctx.globalAlpha = f < 1 ? 0.45 : 0.8;
        grandPiano(W * fx, fy + 4, sc * f, 'rgba(170,225,250,0.55)', 'rgba(210,245,255,0.35)', '#ffffff', flip);
        // Spiegelung
        ctx.save(); ctx.globalAlpha *= 0.3; ctx.translate(0, 2 * (fy + 4)); ctx.scale(1, -1); grandPiano(W * fx, fy + 4, sc * f, 'rgba(170,225,250,0.5)', 'rgba(210,245,255,0.3)', '#ffffff', flip); ctx.restore();
      });
      ctx.globalAlpha = 1;
      if (!drawSkin.glints) drawSkin.glints = Array.from({ length: 40 }, () => ({ x: Math.random(), y: Math.random() * 0.8, p: Math.random() * 6 }));
      drawSkin.glints.forEach(q => { const a = Math.max(0, Math.sin(t * 2 + q.p)); if (a < 0.2) return; const x = q.x * W, y = q.y * H, r = 2 + a * 5; ctx.strokeStyle = `rgba(230,250,255,${a * 0.8})`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke(); });
    } else if (skin === 'neonpiano') {
      g(['#07031a', '#140a35', '#22104a']);
      starsAt(0.4);
      ['#ff5ec4', '#00e5ff', '#ffd34e', '#7cff6b'].forEach((c, k) => {
        ctx.strokeStyle = c; ctx.globalAlpha = 0.18; ctx.lineWidth = 3;
        ctx.beginPath();
        for (let x = 0; x <= W; x += 12) ctx.lineTo(x, H * (0.2 + k * 0.12) + Math.sin(x / 60 + t * 1.5 + k) * 18 * Math.sin(t * 0.7 + k));
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
    } else {   // galaxie
      g(['#05030f', '#160b33', '#2a0f4d']);
      const gx = W * 0.5, gy = H * 0.35;
      for (let k = 0; k < 240; k++) {
        const a = k * 0.22 + t * 0.05, r = k * 1.2;
        ctx.fillStyle = k % 3 ? 'rgba(180,140,255,0.4)' : 'rgba(255,170,220,0.45)';
        [0, Math.PI].forEach(off => { ctx.beginPath(); ctx.arc(gx + Math.cos(a + off) * r * 1.6, gy + Math.sin(a + off) * r * 0.5, 1.4, 0, Math.PI * 2); ctx.fill(); });
      }
      starsAt(0.9);
    }
  }

  Cosmetics.preview.rhythm = (c, w, h, skin, t = 3) => {
    const o = [ctx, W, H];
    ctx = c; W = w; H = h;
    try {
      if (skin === 'standard') { const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#eef1ff'); g.addColorStop(1, '#d9defc'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); }
      else drawSkin(skin, t);
      // angedeutete Spuren und Steine
      const n = 4, lw = w * 0.14, x0 = (w - lw * n) / 2;
      for (let i = 0; i < n; i++) { ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x0 + i * lw + 2, 0, lw - 4, h); }
      ['#ff6b6b', '#ffb02e', '#3ec4a6', '#6d93ff'].forEach((col, i) => { ctx.fillStyle = col; ctx.fillRect(x0 + i * lw + 5, h * (0.2 + 0.17 * i), lw - 10, 10); });
    } finally { [ctx, W, H] = o; }
  };

  function drawCountdown() {
    if (!s.paused || !s.countdown) return;
    ctx.fillStyle = 'rgba(15,20,35,0.45)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `bold 120px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(s.countdown), W / 2, H / 2 - 20);
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText('Finger auf die Tasten …', W / 2, H / 2 + 60);
    ctx.textBaseline = 'alphabetic';
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, Math.max(h, 1), r);
    else ctx.rect(x, y, w, Math.max(h, 1));
  }

  function hexAlpha(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
  }

  // Tempo mit einer Nachkommastelle, die beim fließenden Schnellerwerden mitläuft
  function showTempo(t) {
    const T = s.warp && s.levelStart ? s.warp.tempo(t - s.levelStart) : s.tempo || START_TEMPO[cfg.speed], x = driftK() && !s.practice ? (T * 100).toFixed(1).replace('.', ',') + ' %' : pct1(T);
    if (x !== s.tempoText) $('th-tempo').textContent = s.tempoText = x;
  }

  function updateHud() {
    $('th-score').textContent = s.score;
    $('th-combo').textContent = s.combo;
    showTempo(Sound.now());
    $('th-lives').textContent = App.livesText(s.lives, s.maxLives);
  }

  // Pause: Audio-Uhr anhalten (Musik, Steine und Zeit stehen still).
  // Weiter: 3-Sekunden-Countdown, dann läuft alles genau dort weiter.
  function pause(on) {
    if (!s || s.over || !s.running) return;
    if (on && (!s.paused || s.countdown)) {
      s.paused = true;
      s.countdown = null;
      clearInterval(s.cdTimer);
      Sound.hold();
      s.pressed = {};
      App.showOverlay('rhythm', '⏸️ Pause', 'Musik und Spiel sind angehalten. Weiter mit Esc oder dem Knopf – es gibt einen Countdown von 3 Sekunden.',
        () => pause(false), () => gameOver(true));
    } else if (!on && s.paused && !s.countdown) {
      App.hideOverlay('rhythm');
      s.countdown = 3;
      s.cdTimer = setInterval(() => {
        if (!s || s.over) { clearInterval(s && s.cdTimer); return; }
        s.countdown--;
        if (s.countdown <= 0) {
          clearInterval(s.cdTimer);
          s.countdown = null;
          s.paused = false;
          Sound.release();
        }
      }, 1000);
    }
  }

  function stopMusic() {
    stopOrchestra(); stopSong();
    if (s) s.ready = null;   // Lieder aus dem Speicher
    if (s && s.channel) { try { s.channel.disconnect(); } catch (e) {} s.channel = null; }
    if (s) clearInterval(s.cdTimer);
    Sound.release();
  }

  function pct(a, b) { return Genau.text(Genau.of(a, b)); }

  function gameOver(quit) {
    if (s.over) return;
    s.over = true; if (keyboard) keyboard.releaseAll();
    if (!quit) setTimeout(() => Sound.gameover(), 250);
    cancelAnimationFrame(rafId);
    stopMusic();
    App.setKeyHandler(null);
    App.setKeyUpHandler(null);
    App.hideOverlay('rhythm');
    const c = s.counts;
    const hits = c.perfect + c.good + c.ok;
    const total = hits + c.miss;
    const hitRate = Genau.of(hits, total + c.stray);   // „Daneben“ zählt mit
    const played = Math.max(1, Sound.now() - s.playStart);
    // Gar keine Taste gedrückt: erklären statt bewerten
    if (!quit && !hits && !c.stray) {
      Games.open('rhythm');
      App.modal('<h2>🎵 Du musst mitspielen!</h2><p>Du hast keine Taste gedrückt, deshalb sind alle Herzen weg. So geht es:</p><ul class="how-list"><li>Die Steine fallen von oben nach unten.</li><li>Unten in jeder Spur steht eine Taste.</li><li>Drücke diese Taste, wenn der Stein auf der Linie ist.</li></ul><p class="muted">Diese Runde zählt nicht.</p>',
        [{ label: '↻ Noch einmal', esc: true }, { label: '🧭 Zeig es mir Schritt für Schritt', cls: 'primary', fn: () => Tour.start('rhythm') }]);
      return;
    }
    const songs = [...new Set(s.list.slice(0, Math.max(1, s.listPos)).map(e => e.title))];
    Results.show({
      aborted: quit,
      mode: 'rhythm',
      title: s.practice ? `🧪 Übung beendet – ${s.practice.loop} ${s.practice.loop === 1 ? "Durchgang" : "Durchgänge"}` : quit ? 'Spiel beendet' : `Alle Herzen weg – Level ${s.level} erreicht! 🎵`,
      detail: `Level ${s.level}`,
      stats: [
        ['Punkte', s.score, 'score'], ['Level erreicht', s.level], ['Treffer', Genau.text(hitRate), 'hitRate'],
        ['Perfekt', `${c.perfect} (${pct(c.perfect, total)})`], ['Gut', `${c.good} (${pct(c.good, total)})`], ['Knapp', `${c.ok} (${pct(c.ok, total)})`],
        ['Verpasst', `${c.miss} (${pct(c.miss, total)})`], ['Daneben gedrückt', c.stray], ['Beste Kombo', s.maxCombo],
        ['Steine insgesamt', total], ['Tasten-Faktor', `${s.lanes.length} Tasten · ×${String(keyFactor()).replace('.', ',')}`]
      ].concat(cfg.holds ? [['Lange Töne gehalten', c.holdOk], ['Zu früh losgelassen', c.holdBroken]] : []).concat((cfg.chords && cfg.chords !== 'off') || c.chordOk ? [['Doppel-Töne getroffen', c.chordOk]] : []).concat(c.self ? [['Selbst gespielt', `${c.self} Töne`]] : []),
      metrics: { score: s.score, hitRate },
      extra: Object.assign({ level: s.practice ? 0 : s.level, perfect: c.perfect, keys: hits, self: c.self }, s.lives === Infinity ? { easy: true } : {}),
      problems: Results.problemList(s.problems, n => n + '× verpasst'),
      settings: cfg.summary.concat([['Gespielte Lieder', songs.join(', ')], ['Musik', s.list.filter(e => songs.includes(e.title)).map(e => e.credit).join(' | ')]]),
      seconds: played,
      again: () => start()
    });
  }

  // nur für automatische Tests: aktueller Spielstand
  window.__rhythmState = () => s;

  App.onLeave('rhythm', () => {
    if (s && !s.over) { s.over = true; cancelAnimationFrame(rafId); stopMusic(); if (keyboard) keyboard.releaseAll(); }
  });
})();
