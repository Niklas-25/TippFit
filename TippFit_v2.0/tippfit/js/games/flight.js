// =====================================================================
// v3.0: PAPIERFLIEGER
// Der Text läuft ohne Pause. Jeder richtige Buchstabe gibt Auftrieb, Fehler
// kosten Höhe. Je schneller man tippt, desto schneller fliegt der Flieger.
// Gleichmäßiges Tippen trägt weiter als Hetzen. Gewertet wird die Strecke.
// Alle 250 Meter kommt eine neue Landschaft, der Gegenwind wird langsam stärker.
// Den Flieger gestaltet man in der Flieger-Werkstatt (js/hangar.js).
// =====================================================================
const Flight = (() => {
  let canvas, ctx, keyboard, W = 0, H = 0, cfg = null, s = null, rafId = null;
  const $ = id => document.getElementById(id), FONT = '"Atkinson Hyperlegible", system-ui, sans-serif', TAU = Math.PI * 2;
  const ZONE = 250;   // Meter je Landschaft
  const NAMES = { schule: 'Schulhof', wiese: 'Dorfwiese', stadt: 'Großstadt', meer: 'Auf dem Meer', insel: 'Palmeninsel', berge: 'Hochgebirge', wueste: 'Wüste', winter: 'Winterland', wald: 'Zauberwald',
    nachtwald: 'Glühwürmchen-Wald', wolken: 'Über den Wolken', weltall: 'Weltall', vulkan: 'Vulkan', sakura: 'Kirschblüten', candy: 'Süßigkeitenland', heft: 'Im Schulheft', neon: 'Neon-Stadt' };
  // Gefühl: Sinken, Verlust je Fehler, wie schnell der Gegenwind wächst
  const FEEL = { still: { sink: 3, err: 1.2, grow: 0.02, low: 10, wait: 6 }, leicht: { sink: 4.2, err: 2.5, grow: 0.06 }, normal: { sink: 5.5, err: 4, grow: 0.085 }, sturm: { sink: 7, err: 6.5, grow: 0.13 } };

  Games.register('flight', {
    title: 'Papierflieger', icon: '✈️', usesKeys: false,
    lead: 'Tippe den Text, ohne anzuhalten. Jeder richtige Buchstabe hält deinen Papierflieger in der Luft, <b>je schneller du tippst, desto schneller fliegt er</b>. ' +
          'Gleichmäßiges Tippen gibt extra Auftrieb, Fehler kosten Höhe. <b>Goldene Wörter</b> ohne Fehler schenken dir einen Aufwind. ' +
          'Alle 250 Meter beginnt eine neue Landschaft, und der Gegenwind wird langsam stärker. Wie weit kommst du?',
    options: [
      { id: 'feel', type: 'seg', label: 'Wetter', def: 'normal', choices: [['still', '☀️ windstill'], ['leicht', '🌤️ sanfte Brise'], ['normal', '🍃 frischer Wind'], ['sturm', '⛈️ Sturm']],
        note: 'Windstill ist für den Anfang: Der Flieger bleibt auch bei langsamem Tippen oben. Bei Sturm sinkt der Flieger schneller und Fehler kosten mehr Höhe.' },
      { id: 'texts', type: 'seg', label: 'Texte', def: 'mix', choices: [['mix', '🎲 gemischt'], ['edv', '💻 EDV'], ['wissen', '🌍 Allgemeinwissen'], ['kids', '🐣 Grundschule']] },
      { id: 'capitals', type: 'check', label: 'Großbuchstaben und Satzzeichen', short: 'Großbuchstaben', def: true },
      { id: 'skin', type: 'select', label: 'Flugroute', def: 'reise', choices: () => Cosmetics.choices('flight'),
        note: 'Die Weltreise ist jedes Mal anders. Weitere Routen schaltest du mit geflogenen Metern frei oder kaufst sie im 🪙 Münz-Shop.' },
      { id: 'hangar', type: 'button', label: '🛠️ Meinen Flieger in der Werkstatt gestalten', fn: () => App.show('hangar') },
      'kb', 'finger'
    ],
    start
  });

  function setup() {
    if (canvas) return;
    canvas = $('flight-canvas'); ctx = canvas.getContext('2d'); keyboard = new ScreenKeyboard($('flight-kb'));
    window.addEventListener('resize', resize);
    window.addEventListener('blur', () => { if (s && !s.over && App.current() === 'flight') pause(true); });
    document.querySelector('[data-pause=flight]').addEventListener('click', () => pause(true));
  }
  function resize() {
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1), r = canvas.getBoundingClientRect(); if (!r.width) return;
    W = r.width; H = r.height; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // ---------- Texte ----------
  function nextText() {
    let pool = RACE_TEXTS.filter(r => r[2].length <= 260 && (r[3] === 'kids') === (cfg.texts === 'kids') && (cfg.texts === 'edv' ? r[0] === '💻' : cfg.texts === 'wissen' ? r[0] !== '💻' : true));
    if (!pool.length) pool = RACE_TEXTS;
    let seen = Store.get('flightSeen', []), fresh = pool.filter(r => !seen.includes(r[1]));
    if (!fresh.length) { seen = seen.filter(t => !pool.some(r => r[1] === t)); fresh = pool; }
    const p = randomItem(fresh); seen.push(p[1]); Store.set('flightSeen', seen.slice(-450));
    return { icon: p[0], title: p[1], text: Exam.prepare(p[2], cfg.capitals), src: p };
  }
  // goldene Wörter: etwa jedes neunte, mindestens 4 Buchstaben
  function goldRanges(text) {
    const out = [], re = /[A-Za-zÄÖÜäöüß]{4,}/g; let m, n = 0, next = 4 + Math.floor(Math.random() * 5);
    while ((m = re.exec(text))) if (++n >= next) { out.push([m.index, m.index + m[0].length]); next = n + 4 + Math.floor(Math.random() * 5); }
    return out;
  }
  function loadText() {
    s.cur = s.next || nextText(); s.next = nextText();
    s.text = s.cur.text + ' '; s.pos = 0; s.bad = []; s.gold = goldRanges(s.cur.text);
    const box = $('flight-text'); box.innerHTML = '';
    s.spans = [...s.text].map((ch, i) => { const e = document.createElement('span'); e.textContent = ch; if (isGold(i)) e.className = 'gold'; box.appendChild(e); return e; });
    const nx = document.createElement('span'); nx.className = 'next-text'; nx.textContent = s.next.text; box.appendChild(nx);
    box.scrollTop = 0; paintCur();
    $('flight-topic').innerHTML = `<span>${s.cur.icon}</span> <b>${escapeHTML(s.cur.title)}</b> <small>${escapeHTML(typeof raceCatLabel === 'function' ? raceCatLabel(s.cur.src) : 'Wissen')}</small>`;
  }
  const isGold = i => s.gold.some(([a, b]) => i >= a && i < b);
  function paintCur(wrong) {
    const e = s.spans[s.pos]; if (!e) return;
    e.className = 'current' + (wrong ? ' wrong' : '') + (isGold(s.pos) ? ' gold' : '');
    const box = $('flight-text'), y = e.offsetTop - s.spans[0].offsetTop, lh = e.offsetHeight || 30;
    const want = Math.max(0, y - lh * 0.6); if (y > box.scrollTop + lh * 1.6 || y < box.scrollTop) box.scrollTop = want;
    const ch = s.text[s.pos]; if (cfg.kb) keyboard.setTarget(ch); if (cfg.finger) $('flight-finger').innerHTML = fingerHintHTML(ch);
  }

  // ---------- Start ----------
  function start(config) {
    cfg = config || cfg; setup();
    const skin = Cosmetics.get('flight', cfg.skin), all = Object.keys(NAMES);
    const best = Math.max(History.best('speed', 'apm') || 0, History.best('flight', 'apm') || 0, History.best('race', 'apm') || 0);
    s = {
      feel: FEEL[cfg.feel] || FEEL.normal, skin, route: skin === 'reise' ? ['schule'].concat(shuffle(all.filter(z => z !== 'schule'))) : [skin],
      pace: Math.max((FEEL[cfg.feel] || {}).low || 45, Math.min(260, best * 0.8)), alt: 42, dist: 0, v: 0, phase: 'ready', t: 0, air: 0, last: performance.now(), scroll: 0,
      chars: 0, errors: 0, problems: {}, stamps: [], streak: 0, words: 0, goldHit: 0, goldAll: 0, bestStreak: 0, wordBad: false, wordAt: 0,
      trail: [], tn: 0, fx: [], objs: [], loop: 0, boost: 0, therm: 0, topV: 0, maxAlt: 42, profile: [], zone: 0, fade: 0, plane: Hangar.get(), best: Hangar.bestDist(), done: {}, even: [], over: false, paused: false
    };
    App.show('flight');
    $('flight-kb').classList.toggle('hidden', !cfg.kb); $('flight-finger').classList.toggle('hidden', !cfg.finger);
    App.hideOverlay('flight'); resize(); loadText(); hud(); s.zoneShow = 0;
    App.setKeyHandler(onKey); cancelAnimationFrame(rafId); rafId = requestAnimationFrame(loop);
  }

  // Für die Schritt-für-Schritt-Anleitung (js/tour.js): Welche Taste ist dran, und wo steht sie?
  Play.peek.flight = () => (s && !s.over && s.phase !== 'land' ? { key: s.text[s.pos], ready: true, hits: s.chars, el: s.spans[s.pos] } : null);

  // ---------- Tippen ----------
  // Tempo aus den letzten Anschlägen (Anschläge je Minute); eine Pause lässt es sofort sinken
  function pace(now) {
    const a = s.stamps; if (a.length < 2) return a.length ? 60 : 0;
    const n = Math.min(14, a.length), span = Math.max(now - a[a.length - n], 1);
    return Math.min(1200, (n - 1) / span * 60000);
  }
  // Gleichmäßigkeit 0…1 aus den Abständen der letzten Anschläge
  function evenness() {
    const a = s.stamps.slice(-13); if (a.length < 7) return 0.5;
    const d = []; for (let i = 1; i < a.length; i++) d.push(Math.min(1500, a[i] - a[i - 1]));
    const m = d.reduce((x, y) => x + y, 0) / d.length, sd = Math.sqrt(d.reduce((x, y) => x + (y - m) * (y - m), 0) / d.length);
    return Math.max(0, Math.min(1, 1.25 - sd / Math.max(m, 1)));
  }
  function onKey(key) {
    if (key === 'Escape') { pause(!s.paused); return; }
    if (s.paused || s.over || s.phase === 'land' || key.length !== 1) return;
    const now = performance.now(), want = s.text[s.pos];
    if (Play.hit(key === want)) return;
    KeyStats.key('flight', want, key);
    if (key !== want) {
      s.errors++; s.problems[want] = (s.problems[want] || 0) + 1; s.bad[s.pos] = true; s.wordBad = true; s.streak = 0; s.boost = 0;
      if (s.phase === 'fly') { s.alt -= s.feel.err; s.shake = 0.35; add('−' + String(s.feel.err).replace('.', ',') + ' m Höhe', '#e5484d'); }
      paintCur(true); if (cfg.kb) keyboard.flash(key, false); Sound.error(); return;
    }
    if (s.phase === 'ready') { s.phase = 'fly'; s.air = 0; Sound.noise({ bus: 'sfx', dur: 0.35, vol: 0.12, highpass: 700 }); }
    s.stamps.push(now); if (s.stamps.length > 40) s.stamps.shift();
    s.chars++; s.lastCh = key; if (cfg.kb) keyboard.flash(key, true);
    // Auftrieb: bei eigenem Tempo hält sich der Flieger, gleichmäßiges Tippen trägt besser
    const ev = evenness(); s.even.push(ev);
    const lift = s.feel.sink / (s.pace / 60) * (0.88 + 0.34 * ev) * (s.boost > 0 ? 1.15 : 1);
    s.alt += lift * (s.alt > 80 ? Math.max(0.1, (100 - s.alt) / 22) : 1);
    s.spans[s.pos].className = (s.bad[s.pos] ? 'had-error' : 'done') + (isGold(s.pos) ? ' gold' : '');
    s.pos++;
    const wordEnd = !/[A-Za-zÄÖÜäöüß]/.test(s.text[s.pos] || ' ') && /[A-Za-zÄÖÜäöüß]/.test(key);
    if (wordEnd) endWord();
    if (key === ' ') { s.wordBad = false; s.wordAt = s.pos; if (typeof ThemeFX !== 'undefined') ThemeFX.correct(); }
    if (s.pos >= s.text.length) loadText(); else paintCur();
  }
  function endWord() {
    s.words++;
    const clean = !s.wordBad, m = s.text.slice(s.wordAt, s.pos).match(/[A-Za-zÄÖÜäöüß]+$/), w = m ? m[0] : '';
    const g = s.gold.find(x => x[1] === s.pos);
    if (g) s.goldAll++;
    if (clean) {
      s.streak++; s.bestStreak = Math.max(s.bestStreak, s.streak);
      if (g) { s.goldHit++; s.alt = Math.min(98, s.alt + 11); s.therm = 1.1; add('Aufwind! +11 m', '#b97700'); Sound.tone({ bus: 'sfx', freq: 660, slideTo: 990, dur: 0.16, type: 'triangle', vol: 0.14 }); }
      if (s.streak && s.streak % 20 === 0) { s.loop = 1; s.boost = 5; add(`${s.streak} Wörter ohne Fehler: Rückenwind!`, '#1f6fd8'); Sound.level(); Secrets.hit('looping'); }
      wish(w);
    } else s.streak = 0;
    s.wordBad = false;
  }

  // ---------- Überraschungen ----------
  const add = (text, col) => { s.fx.push({ text, col, life: 1.5 }); if (s.fx.length > 3) s.fx.shift(); };
  // Wörter aus dem Text, die am Himmel erscheinen
  const WISH = [[/^katzen?$|^kater$/, '🐈'], [/^hunde?s?$/, '🐕'], [/^sonne/, '🌞'], [/^mond(e|es|s)?$/, '🌝'], [/^(vogel|vögel)$/, '🐦'], [/^schiffe?s?$/, '⛵'], [/^autos?$/, '🚗'], [/^(zug|züge)$/, '🚂'], [/^fische?n?$/, '🐟'],
    [/^elefant/, '🐘'], [/^herz(en|ens)?$/, '💗'], [/^musik$/, '🎶'], [/^(ball|bälle|fußball)$/, '⚽'], [/^b(aum|äume)$/, '🌳'], [/^(eis)$/, '🍦'], [/^kuchen$/, '🍰'], [/^kaffee$/, '☕'], [/^b(uch|ücher)$/, '📚'], [/^computers?$/, '🖥️'], [/^roboter$/, '🤖'],
    [/^(maus|mäuse)$/, '🐁'], [/^blumen?$/, '🌻'], [/^bienen?$/, '🐝'], [/^schmetterling/, '🦋'], [/^regen$/, '🌧️'], [/^schnee$/, '❄️'], [/^sterne?n?$/, '⭐'], [/^raketen?$/, '🚀'], [/^planeten?$/, '🪐'], [/^erde$/, '🌍'], [/^pferde?n?$/, '🐎'], [/^bären?$/, '🐻'],
    [/^wal(e|en)?$/, '🐋'], [/^haie?n?$/, '🦈'], [/^delfine?$/, '🐬'], [/^pinguine?$/, '🐧'], [/^affen?$/, '🐒'], [/^löwen?$/, '🦁'], [/^könig(e|in)?$/, '👑'], [/^gold$/, '🪙'], [/^geld$/, '💶'], [/^brot(e)?$/, '🍞'], [/^käse$/, '🧀'], [/^schokolade$/, '🍫'], [/^(apfel|äpfel)$/, '🍎'],
    [/^wasser$/, '💧'], [/^feuer$/, '🔥'], [/^uhr(en)?$/, '⏰'], [/^telefon(e)?$|^handys?$/, '📱'], [/^kamera/, '📷'], [/^spinnen?$/, '🕷️'], [/^schildkröte/, '🐢'], [/^frosch|^frösche$/, '🐸'], [/^fahrr(ad|äder)$/, '🚲'], [/^ballons?$|^luftballon/, '🎈'], [/^gitarren?$/, '🎸'], [/^zeitung/, '🗞️'],
    [/^e-mails?$|^briefe?$|^mails?$/, '✉️'], [/^schlüssel$/, '🗝️'], [/^diamant/, '💎'], [/^berge?n?$/, '🏔️'], [/^h(aus|äuser)$/, '🏠'], [/^schulen?$/, '🏫'], [/^tomaten?$/, '🍅'], [/^kartoffeln?$/, '🥔'], [/^nudeln$/, '🍝'], [/^milch$/, '🥛'], [/^e(i|ier)$/, '🥚'], [/^h(uhn|ühner)$/, '🐔'], [/^kühe?$|^kuh$/, '🐄']];
  function wish(w) {
    const x = WISH.find(([re]) => re.test(w.toLowerCase())); if (!x || s.objs.filter(o => o.wish).length > 2) return;
    s.objs.push({ wish: true, em: x[1], x: 1.08, y: 0.12 + Math.random() * 0.5, v: -0.16 - Math.random() * 0.08, size: 40, wob: Math.random() * 6 });
    const f = Store.get('flight_wish', []); if (Array.isArray(f) && !f.includes(x[1])) { f.push(x[1]); Store.set('flight_wish', f.slice(0, 200)); if (f.length >= 10) Secrets.hit('wort10'); }
    Secrets.hit('wort');
  }
  const once = (k, fn) => { if (!s.done[k]) { s.done[k] = true; fn(); } };
  const push = o => s.objs.push(Object.assign({ x: -0.12, y: 0.2, v: 0.14, size: 52, wob: Math.random() * 6 }, o));
  function surprises(apm) {
    const z = zoneId();
    if ((z === 'weltall' || z === 'nachtwald') && s.dist % ZONE > 90) once('ufo' + s.zone, () => { if (Math.random() < 0.6) { push({ em: '🛸', y: 0.16, v: 0.11, beam: true }); Secrets.hit('ufo'); } });
    if (s.air > 150) once('ente', () => { push({ em: '🦆', y: 0.3, v: 0.2, flip: true, say: 'Quak! Platz da!' }); Secrets.hit('ente'); });
    if (s.dist > 120) once('pig' + s.zone, () => { if (Math.random() < 0.035) { push({ em: '🐖', y: 0.24, v: 0.1, wings: true, flip: true }); Secrets.hit('schwein'); } });
    if (new Date().getMonth() === 11 && s.dist > 220) once('sled', () => { push({ em: '🛷', y: 0.14, v: 0.15, flip: false, say: 'Ho ho ho!' }); Secrets.hit('advent'); });
    if (s.dist >= 404) once('404', () => { s.objs.push({ sign: 'Fehler 404:\nWolke nicht gefunden', x: 1.1, y: 0.2, scroll: 1, v: 0, size: 1 }); Secrets.hit('m404'); });
    if (s.dist >= 1903) once('1903', () => { push({ biplane: true, y: 0.22, v: 0.09, say: '1903: 12 Sekunden, 37 Meter!' }); Secrets.hit('m1903'); });
    if (apm > Math.max(200, s.pace * 1.45) && s.chars > 40 && s.stamps.length >= 14) once('knall', () => { s.boom = 1; s.boost = 4; add('Überschall!', '#7a3df0'); Sound.noise({ bus: 'sfx', dur: 0.5, vol: 0.3, lowpass: 500 }); Secrets.hit('knall'); });
    if (s.best > 60 && s.dist > s.best) once('rec', () => { add('Neuer Rekord!', '#b97700'); s.confetti = 1; Sound.fanfare(); });
  }

  // ---------- Ablauf ----------
  const zoneId = (n = s.zone) => s.route[n % s.route.length];
  // Gegenwind: am Anfang ruhig, alle 30 Sekunden stärker (nach sechs Minuten langsamer, aber ohne Obergrenze).
  // Er wächst mit der Zeit und nicht mit der Strecke: So kommt weiter, wer schneller tippt.
  function wind() { const z = s.air / 30, g = s.feel.grow; return 0.62 + g * Math.min(12, z) + g * 4 * Math.log(1 + Math.max(0, z - 12) / 6); }
  function loop(now) {
    if (s.over) return;
    // „real“ ist die echte Zeit (für Anschläge/Min und Übungszeit), dt begrenzt nur die Bewegung bei langsamen Rechnern
    const real = Math.min(1, (now - s.last) / 1000), dt = Math.min(0.05, real); s.last = now;
    if (!s.paused) { step(dt, now, real); if (s.over) return; draw(); }
    rafId = requestAnimationFrame(loop);
  }
  function step(dt, now, real = dt) {
    s.t += dt;
    const apm = s.phase === 'fly' ? pace(now) : 0;
    if (s.phase === 'fly') {
      s.air += real;
      // wer deutlich besser wird, bekommt auch mehr Wind – so bleibt es für alle spannend
      const avg = s.chars / Math.max(1, s.air) * 60; if (s.air > 15) s.pace = Math.max(s.pace, Math.min(700, avg * 0.8));
      // wer länger als zwei Sekunden nichts tippt, verliert den Schwung und sinkt immer schneller
      const idle = Math.max(0, (now - s.stamps[s.stamps.length - 1]) / 1000 - (s.feel.wait || 2));
      s.alt -= s.feel.sink * wind() * dt * (s.air < 2 ? 0.3 : 1) * (1 + Math.min(4, idle * 0.7));
      s.alt = Math.min(98, s.alt); s.maxAlt = Math.max(s.maxAlt, s.alt);
      const want = 2.5 + apm / 16 + (s.boost > 0 ? 3 : 0); s.v += (want - s.v) * Math.min(1, dt * 1.6); s.topV = Math.max(s.topV, s.v);
      s.dist += s.v * dt;
      if (Math.floor(s.dist / ZONE) > s.zone) { s.zone++; s.fade = 1; s.zoneShow = 3; if (s.skin === 'reise' && s.zone >= s.route.length) s.route = s.route.concat(shuffle(Object.keys(NAMES))); add(s.skin === 'reise' ? NAMES[zoneId()] : `${s.zone * ZONE} Meter!`, '#1f6fd8'); Sound.level(); }
      if (s.dist - (s.lastP || -99) >= 5) { s.lastP = s.dist; s.profile.push([s.dist, s.alt]); }
      surprises(apm);
      if (s.alt <= 0) { s.alt = 0; s.phase = 'land'; s.landAt = 1.7; App.setKeyHandler(k => { if (k === 'Escape') pause(!s.paused); }); Sound.noise({ bus: 'sfx', dur: 0.6, vol: 0.15, lowpass: 900 }); }
    } else if (s.phase === 'land') { s.v = Math.max(0, s.v - dt * 9); s.dist += s.v * dt * 0.5; s.landAt -= dt; if (s.landAt <= 0) { finish(false); return; } }
    s.scroll += s.v * dt * 26;
    for (const k of ['boost', 'therm', 'shake', 'zoneShow']) if (s[k] > 0) s[k] -= dt;
    for (const k of ['loop', 'boom', 'confetti']) if (s[k] > 0) s[k] -= dt / (k === 'loop' ? 1.5 : k === 'boom' ? 0.8 : 2.5);
    s.fade = Math.max(0, s.fade - dt / 1.2);
    s.fx.forEach(f => { f.life -= dt; }); s.fx = s.fx.filter(f => f.life > 0);
    s.objs.forEach(o => { o.x += o.v * dt - (o.scroll ? s.v * dt * 26 * 0.6 / Math.max(W, 1) : 0); }); s.objs = s.objs.filter(o => o.x > -0.3 && o.x < 1.35);
    s.tAcc = (s.tAcc || 0) + dt; if (s.phase === 'fly' && s.tAcc > 0.045) { s.tAcc = 0; s.trail.unshift({ w: s.scroll, h: s.alt, i: ++s.tn, b: s.t, ch: s.lastCh }); if (s.trail.length > 34) s.trail.pop(); }
    if (!s.hudAt || now - s.hudAt > 180) { s.hudAt = now; hud(apm); }
  }
  function hud(apm = 0) {
    $('fl-dist').textContent = Math.floor(s.dist).toLocaleString('de-DE') + ' m'; $('fl-speed').textContent = Math.round(s.v * 3.6) + ' km/h'; $('fl-apm').textContent = apm ? Math.round(apm) : '–'; $('fl-streak').textContent = s.streak;
    App.setLevel('flight', s.zone + 1, (s.dist % ZONE) / ZONE, `${s.skin === 'reise' ? NAMES[zoneId()] : 'Etappe ' + (s.zone + 1)} · Höhe ${Math.max(0, Math.round(s.alt))} m · Gegenwind ${Math.round(wind() * 100)} %`);
  }

  // ---------- Zeichnen ----------
  const planeY = alt => H * 0.84 - (H * 0.72) * alt / 100;
  function draw() {
    const still = Settings.motionOff(), t = still ? 1 : s.t, sx = still ? 0 : s.scroll;
    ctx.save();
    if (s.shake > 0 && !still) ctx.translate(Math.sin(s.t * 70) * 3 * s.shake * 2, 0);
    Scenery.draw(ctx, W, H, zoneId(), { x: sx, t });
    if (s.fade > 0 && s.zone > 0 && !still) Scenery.draw(ctx, W, H, zoneId(s.zone - 1), { x: sx, t, alpha: s.fade });
    ctx.restore();
    const px = W * 0.34, py = planeY(s.alt), k = Math.max(0.62, Math.min(1.15, H / 300));
    // Aufwind
    if (s.therm > 0 && !still) { ctx.save(); ctx.globalAlpha = Math.min(1, s.therm) * 0.75; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.lineCap = 'round'; for (let i = 0; i < 6; i++) { const y = (H + 30) - ((s.t * 260 + i * 60) % (H + 40)); ctx.beginPath(); ctx.moveTo(px - 50 + i * 20, y + 20); ctx.quadraticCurveTo(px - 42 + i * 20, y + 8, px - 50 + i * 20, y); ctx.stroke(); } ctx.restore(); }
    // Rekord-Fähnchen
    if (s.best > 60) { const x = px + (s.best - s.dist) * 26; if (x > -60 && x < W + 60) { ctx.fillStyle = '#7a4a2a'; ctx.fillRect(x - 2, H * 0.52, 5, H * 0.4); ctx.fillStyle = '#ffd21f'; ctx.beginPath(); ctx.moveTo(x + 3, H * 0.52); ctx.lineTo(x + 66, H * 0.565); ctx.lineTo(x + 3, H * 0.61); ctx.fill(); label(`Rekord ${s.best} m`, x + 34, H * 0.49, 13); } }
    // Fahrtwind
    if (!still && s.v > 13) { ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; for (let i = 0; i < 9; i++) { const l = 30 + s.v * 3, x = W - ((s.t * (500 + s.v * 40) + i * 173) % (W + l)), y = H * (0.08 + 0.1 * ((i * 7) % 9)); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + l, y); ctx.stroke(); } }
    s.objs.forEach(o => object(o, t));
    // Schatten, Spur, Flieger
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(px, H * 0.93, 38 * k * (1 - s.alt / 180), 5, 0, 0, TAU); ctx.fill();
    if (!still && s.trail.length > 1) Hangar.drawTrail(ctx, s.trail.map(p => ({ x: px - 22 * k - (sx - p.w) * 1.35, y: planeY(p.h), a: Math.min(1, (s.t - p.b) / 1.5), i: p.i, ch: p.ch })), s.plane, t);
    const slope = s.trail.length > 6 ? (s.trail[0].h - s.trail[6].h) : 0; let rot = still ? 0 : Math.max(-0.42, Math.min(0.42, -slope * 0.035)), ox = 0, oy = 0;
    if (s.phase === 'land') rot = Math.max(0, 0.16 - (1.7 - s.landAt) * 0.2);
    if (s.loop > 0 && !still) { const a = (1 - s.loop) * TAU, r = H * 0.15, d = py > r * 2 + 40 ? -1 : 1; ox = Math.sin(a) * r; oy = d * (1 - Math.cos(a)) * r; rot = d * a; }
    Hangar.drawPlane(ctx, px + ox, Math.max(26, py + oy + (still ? 0 : Math.sin(s.t * 2.2) * 2.5)), s.plane, { scale: k, rot, t });
    if (s.boom > 0 && !still) { ctx.strokeStyle = `rgba(255,255,255,${s.boom})`; ctx.lineWidth = 9 * s.boom; ctx.beginPath(); ctx.ellipse(px, py, 40 + (1 - s.boom) * 170, 60 + (1 - s.boom) * 210, 0, 0, TAU); ctx.stroke(); }
    if (s.confetti > 0 && !still) for (let i = 0; i < 46; i++) { ctx.fillStyle = `hsl(${i * 47 % 360},90%,60%)`; ctx.fillRect(Scenery.rnd(i) * W, ((1 - s.confetti) * 1.3 - Scenery.rnd(i, 1) * 0.4) * H, 7, 5); }
    // Höhenmesser am linken Rand
    const bh = H * 0.72, by = H * 0.12; ctx.fillStyle = 'rgba(20,28,44,.62)'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(12, by - 6, 18, bh + 12, 9); else ctx.rect(12, by - 6, 18, bh + 12); ctx.fill();
    const low = s.alt < 20; ctx.fillStyle = low ? '#ff6b5e' : s.alt > 55 ? '#4be08a' : '#ffd21f'; const f = Math.max(0.02, s.alt / 100); ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(16, by + bh * (1 - f), 10, bh * f, 5); else ctx.rect(16, by + bh * (1 - f), 10, bh * f); ctx.fill();
    if (s.fx.length) s.fx.forEach((q, i) => { ctx.globalAlpha = Math.min(1, q.life * 2); const up = py > 58 * k + 90; label(q.text, px + 20, py + (up ? -1 : 1) * (58 * k + (s.fx.length - 1 - i) * 30), 17, q.col); ctx.globalAlpha = 1; });
    if (s.phase === 'fly' && low && s.air > 3) label('Achtung, du sinkst! Weitertippen!', W / 2, H * 0.1, 18, '#c4242b');
    if (s.phase === 'ready') { label(s.plane.name ? `„${s.plane.name}“ ist startklar` : 'Startklar!', W / 2, H * 0.16, 24); label('Mit dem ersten richtigen Buchstaben hebst du ab.', W / 2, H * 0.16 + 34, 16); }
    if (s.phase === 'land') label(`Gelandet nach ${Math.floor(s.dist).toLocaleString('de-DE')} m`, W / 2, H * 0.3, 26);
  }
  function label(text, x, y, size, col = '#1b2433') {
    ctx.font = `bold ${size}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(text).width + size, h = size * 1.6; x = Math.max(w / 2 + 36, Math.min(W - w / 2 - 6, x));
    ctx.fillStyle = 'rgba(255,255,255,.93)'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2); else ctx.rect(x - w / 2, y - h / 2, w, h); ctx.fill(); ctx.fillStyle = col; ctx.fillText(text, x, y + 1);
  }
  function object(o, t) {
    const x = o.x * W, y = o.y * H + Math.sin(t * 2 + (o.wob || 0)) * 7;
    if (o.sign) { ctx.fillStyle = '#7a4a2a'; ctx.fillRect(x - 3, y + 24, 6, H * 0.92 - y - 24); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1b2433'; ctx.lineWidth = 3; ctx.beginPath(); ctx.rect(x - 105, y - 30, 210, 56); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#1b2433'; ctx.font = `bold 16px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; o.sign.split('\n').forEach((l, i) => ctx.fillText(l, x, y - 12 + i * 21)); return; }
    if (o.biplane) Hangar.drawPlane(ctx, x, y, { model: 'doppel', paper: 'pack', color: 'weiss', sticker: 'keine', trail: 'keine', name: '' }, { scale: 0.9, t, plain: true });
    else {
      if (o.beam) { const g = ctx.createLinearGradient(0, y, 0, y + 90); g.addColorStop(0, 'rgba(160,255,190,.55)'); g.addColorStop(1, 'rgba(160,255,190,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 9, y + 8); ctx.lineTo(x + 9, y + 8); ctx.lineTo(x + 34, y + 90); ctx.lineTo(x - 34, y + 90); ctx.fill(); }
      ctx.save(); ctx.translate(x, y); if (o.flip) ctx.scale(-1, 1); ctx.font = `${o.size}px "Segoe UI Emoji", "Noto Color Emoji", serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#1b2433';
      if (o.wings) { ctx.fillStyle = 'rgba(255,255,255,.95)'; const f = Math.sin(t * 10) * 0.5; ctx.save(); ctx.translate(4, -12); ctx.rotate(-0.8 + f); ctx.beginPath(); ctx.ellipse(0, -14, 8, 20, 0, 0, TAU); ctx.fill(); ctx.restore(); }
      ctx.fillStyle = '#1b2433'; ctx.fillText(o.em, 0, 0); ctx.restore();
    }
    if (o.say && x > 40 && x < W - 40) label(o.say, x, y - 44, 14);
  }
  // Vorschau für den Shop und die Hintergrund-Auswahl
  Cosmetics.preview.flight = (c, w, h, skin, t = 2) => { const z = skin === 'reise' ? 'wolken' : skin, g = Hangar.get(), k = Math.min(w / 200, h / 110); Scenery.draw(c, w, h, z, { x: t * 40, t }); Hangar.drawTrail(c, Hangar.fakeTrail(w * 0.5, h * 0.45, w * 0.5, t, k), g, t); Hangar.drawPlane(c, w * 0.6, h * 0.45, g, { scale: k, t }); };

  // ---------- Pause und Ende ----------
  function pause(on) {
    if (!s || s.over) return;
    if (on && !s.paused) { s.paused = true; s.pausedAt = performance.now(); App.showOverlay('flight', 'Pause', 'Dein Flieger wartet in der Luft. Weiter mit Esc oder dem Knopf.', () => pause(false), () => finish(true), 'Weiter', 'Landen'); }
    else if (!on && s.paused) { const d = performance.now() - s.pausedAt; s.stamps = s.stamps.map(x => x + d); s.paused = false; s.last = performance.now(); App.hideOverlay('flight'); }
  }
  // Flugkurve als kleines Bild (SVG) mit den überflogenen Landschaften
  function profileSVG(dist) {
    const p = s.profile; if (p.length < 4) return '';
    const w = 640, h = 150, x = d => 34 + d / Math.max(dist, 1) * (w - 44), y = a => 118 - Math.max(0, a) / 100 * 104, step = Math.max(1, Math.floor(p.length / 160)), pts = p.filter((q, i) => i % step === 0).concat([[dist, 0]]);
    let z = ''; for (let i = 0; i <= Math.floor(dist / ZONE); i++) { const a = x(i * ZONE), b = x(Math.min(dist, (i + 1) * ZONE)); z += `<rect x="${a.toFixed(1)}" y="10" width="${(b - a).toFixed(1)}" height="108" fill="currentColor" opacity="${i % 2 ? 0.05 : 0.11}"/>`; if (b - a > 74) z += `<text x="${((a + b) / 2).toFixed(1)}" y="136" text-anchor="middle" font-size="12" fill="currentColor">${escapeHTML(s.skin === 'reise' ? NAMES[zoneId(i)] : (i + 1) * ZONE + ' m')}</text>`; }
    return `<figure class="flight-prof"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Flugkurve: Höhe über die Strecke von ${dist} Metern">${z}<text x="4" y="20" font-size="11" fill="currentColor">hoch</text><text x="4" y="117" font-size="11" fill="currentColor">tief</text><polyline points="${pts.map(q => x(q[0]).toFixed(1) + ',' + y(q[1]).toFixed(1)).join(' ')}" fill="none" stroke="var(--primary)" stroke-width="3" stroke-linejoin="round"/></svg><figcaption>Deine Flugkurve</figcaption></figure>`;
  }
  function finish(quit) {
    if (s.over) return; s.over = true;
    cancelAnimationFrame(rafId); App.setKeyHandler(null); App.hideOverlay('flight');
    const dist = Math.floor(s.dist), min = Math.max(s.air, 1) / 60, apm = Math.round(s.chars / min), acc = Genau.of(s.chars, s.chars + s.errors);
    const even = s.even.length ? Math.round(s.even.reduce((a, b) => a + b, 0) / s.even.length * 100) : 0, zones = s.zone + 1;
    Results.show({
      aborted: quit, mode: 'flight', title: quit ? `Sicher gelandet nach ${dist.toLocaleString('de-DE')} m` : `${dist.toLocaleString('de-DE')} Meter geflogen! ✈️`, detail: `${dist.toLocaleString('de-DE')} m`,
      hero: profileSVG(dist),
      stats: [['Strecke', dist.toLocaleString('de-DE') + ' m', 'dist'], ['Anschläge/Min', apm, 'apm'], ['Genauigkeit', Genau.text(acc), 'acc'], ['Gleichmäßigkeit', even + ' %'], ['Höchsttempo', Math.round(s.topV * 3.6) + ' km/h'],
        ['Landschaften', zones], ['Goldene Wörter', `${s.goldHit} von ${s.goldAll}`], ['Längste Serie ohne Fehler', s.bestStreak + ' Wörter'], ['Tippfehler', s.errors]],
      metrics: { dist, apm, acc }, extra: { keys: s.chars, words: s.words, gold: s.goldHit, zones, streak: s.bestStreak, even, top: Math.round(s.topV * 3.6), storm: cfg.feel === 'sturm' },
      problems: Results.problemList(s.problems), settings: cfg.summary.concat(s.plane.name ? [['Flieger', s.plane.name]] : []), seconds: s.air, again: () => start()
    });
  }
  App.onLeave('flight', () => { if (s && !s.over) { s.over = true; cancelAnimationFrame(rafId); } });
  return { NAMES, ZONE };
})();
