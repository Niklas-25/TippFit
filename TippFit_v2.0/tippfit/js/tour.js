// =====================================================================
// SCHRITT-FÜR-SCHRITT-ANLEITUNGEN
// • Es geht immer nur an der leuchtenden Stelle weiter, alles andere ist gesperrt. „Überspringen“ beendet jederzeit.
// • Jedes Spiel hat eine eigene Anleitung. Sie benutzt das echte Spiel, nur langsamer: Die Zeit hält an, bis die
//   gezeigte Taste gedrückt ist. Danach kommt ein kurzes Stück allein.
// • Nichts davon wird gespeichert: keine Runden, keine Münzen, keine Einstellungen.
// =====================================================================
const Tour = (() => {
  const $ = id => document.getElementById(id);
  const realNow = performance.now.bind(performance), realRaf = window.requestAnimationFrame.bind(window);

  // ---------- Zeit im Spiel verlangsamen und anhalten ----------
  const Clock = {
    on: false, rate: 1, base: 0, from: 0,
    now() { return Clock.base + (realNow() - Clock.from) * Clock.rate; },
    install() {
      if (Clock.on) return; Clock.on = true; Clock.rate = 1; Clock.base = Clock.from = realNow();
      performance.now = Clock.now;
      window.requestAnimationFrame = cb => realRaf(() => cb(performance.now()));
    },
    set(r) { if (!Clock.on || r === Clock.rate) return; Clock.base = Clock.now(); Clock.from = realNow(); Clock.rate = r; },
    remove() { if (!Clock.on) return; Clock.on = false; delete performance.now; window.requestAnimationFrame = realRaf; }
  };
  const MUSIC = ['rhythm', 'orbit'];
  function freeze(on, slow = 1) {
    if (MUSIC.includes(App.current())) { if (on !== Sound.isHeld()) { if (on) Sound.hold(); else Sound.release(); } Clock.set(on ? 0 : 1); }
    else Clock.set(on ? 0 : slow);
  }

  // ---------- Ablauf ----------
  let run = null;     // laufende Anleitung: { steps, i, name, tick, … }
  let shade, bub, ring;
  const active = () => !!run;

  function start(id) {
    const list = id === 'schueler' ? pupil() : id === 'lehrer' ? teacher() : game(id);
    if (!list) return;
    end(true);
    App.closeModal();
    run = { id, steps: list, i: -1, timer: 0, play: null };
    Store.frozen = k => k !== 'toursDone';
    Clock.install();
    shade = document.createElement('div'); shade.className = 'tour-shade';
    ring = document.createElement('div'); ring.className = 'tour-ring'; ring.hidden = true;
    bub = document.createElement('div'); bub.className = 'tour-bubble tour-v2'; bub.setAttribute('role', 'dialog'); bub.setAttribute('aria-label', 'Anleitung');
    document.body.append(shade, ring, bub);
    document.body.classList.add('touring');
    BLOCK.forEach(t => window.addEventListener(t, block, { capture: true, passive: false }));
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('click', onClick, true);
    window.addEventListener('click', afterClick);
    run.loop = true; realRaf(tick);
    next();
  }
  function end(silent) {
    if (!run) return;
    const was = run; run = null;
    BLOCK.forEach(t => window.removeEventListener(t, block, { capture: true }));
    window.removeEventListener('keydown', onKey, true); window.removeEventListener('click', onClick, true); window.removeEventListener('click', afterClick);
    [shade, ring, bub].forEach(e => e.remove());
    document.body.classList.remove('touring');
    if (Sound.isHeld()) Sound.release();
    if (App.isModalOpen()) App.closeModal();
    if (GAME_SCREENS.includes(App.current()) || !silent) App.show('home');
    Clock.remove();
    Store.frozen = null; History.forget();
    if (typeof Lessons !== 'undefined' && !silent) App.show('home');
    return was;
  }
  function skip() { end(); App.toast('Anleitung beendet. Du findest sie immer unter ❓ Hilfe.'); }
  function finish() {
    const id = run.id; end();
    const d = Store.get('toursDone', {}) || {}; d[id] = 1; Store.set('toursDone', d);
    Sound.level();
    if (id === 'lehrer') { App.modal('<h2>✅ Das war der Überblick</h2><p>Alles Weitere steht in der ausführlichen Anleitung. Sie liegt als Datei <b>ANLEITUNG.html</b> neben der App und lässt sich drucken.</p>', [{ label: '📄 Anleitung öffnen', fn: manual }, { label: 'Fertig', cls: 'primary', esc: true }]); return; }
    const g = GAMES.includes(id), nx = id === 'schueler' ? { label: '📘 Lektion 1 starten', cls: 'primary', fn: () => Lessons.start(0) } : id === 'lesson' ? { label: '📘 Lektion 1 starten', cls: 'primary', fn: () => Lessons.start(0) } : { label: '▶ Jetzt richtig spielen', cls: 'primary', fn: () => Games.open(id) };
    App.modal(`<h2>🎉 Geschafft!</h2><p>${g ? `Jetzt weißt du, wie <b>${escapeHTML(NAME[id])}</b> geht.` : 'Jetzt kennst du dich in TippFit aus.'} Das war nur zum Üben und zählt noch nicht.</p>`,
      [{ label: '❓ Andere Anleitung', fn: () => Nav.help() }, { label: 'Zur Startseite', esc: true }, nx]);
  }

  function next() {
    if (!run) return;
    run.i++;
    const st = run.steps[run.i];
    if (!st) { finish(); return; }
    run.step = st; run.target = null; run.play = null; run.seen = false; run.since = realNow(); run.said = '';
    ring.hidden = true;
    if (st.pre) st.pre();
    if (!run || run.step !== st) return;
    if (!GAME_SCREENS.includes(App.current())) freeze(false, 1);   // außerhalb der Spiele läuft die Zeit normal
    if (st.play) { startPlay(st); return; }
    find(st);
  }
  // Das Ziel suchen; es darf bis zu 4 Sekunden dauern, bis es da ist (Seite baut sich auf, Lied lädt)
  function find(st) {
    if (!run || run.step !== st) return;
    if (!st.s) { run.target = null; paint(st); return; }
    const el = typeof st.s === 'function' ? st.s() : [...document.querySelectorAll(st.s)].find(e => e.getClientRects().length && e.offsetWidth);
    if (!el) {
      if (realNow() - run.since > (st.wait || (st.opt ? 250 : 4000))) { next(); return; }
      setTimeout(() => find(st), 60); return;
    }
    run.target = el;
    if (el.closest('.overlay, #modal')) el.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    const r = el.getBoundingClientRect();
    if (r.top < 70 || r.bottom > innerHeight - 40) el.scrollIntoView({ block: r.height > innerHeight * 0.6 ? 'start' : 'center', behavior: 'instant' });
    if (r.height > innerHeight * 0.6) window.scrollBy(0, -90);
    paint(st);
  }
  const dots = () => { const n = run.steps.length; return `<span class="tour-bar" aria-hidden="true"><i style="width:${Math.round((run.i + 1) / n * 100)}%"></i></span><span class="tour-dots">Schritt ${run.i + 1} von ${n}</span>`; };
  function paint(st) {
    const click = st.do === 'click';
    say(`<h4>${st.t}</h4><p>${st.x}</p>${click ? `<p class="tour-do">👆 ${st.hint || 'Klicke jetzt auf die leuchtende Stelle.'}</p>` : ''}`, !click);
    place();
    if (click && run.target) { const f = run.target.matches('button, a, input, select') ? run.target : run.target.querySelector('button, input, a') || run.target; f.focus({ preventScroll: true }); }
    else { const b = bub.querySelector('[data-t=n]'); if (b) b.focus({ preventScroll: true }); }
  }
  function say(html, nextBtn) {
    if (run.said === html + nextBtn) return; run.said = html + nextBtn;
    const last = run.i === run.steps.length - 1;
    bub.innerHTML = `<div class="tour-say" aria-live="polite">${html}</div><div class="tour-foot">${dots()}<span class="tour-btns"><button type="button" class="btn small secondary" data-t="x">Überspringen</button>${nextBtn ? ` <button type="button" class="btn small primary" data-t="n">${last ? 'Fertig ✓' : 'Weiter ▶'}</button>` : ''}</span></div>`;
  }

  // ---------- Kasten und Lichtkegel an die richtige Stelle ----------
  const hitArea = (a, b) => Math.max(0, Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top));
  function place(rect, avoid = []) {
    let r = rect || (run.target ? run.target.getBoundingClientRect() : null);
    if (r) r = { left: r.left, top: r.top, width: r.width, height: r.height };
    const pad = 7;
    if (r && r.width) Object.assign(shade.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px', opacity: 1 });
    else Object.assign(shade.style, { left: '50%', top: '-40px', width: '0px', height: '0px' });
    const w = bub.offsetWidth, h = bub.offsetHeight, W = innerWidth, H = innerHeight, g = 18;
    let spots = [];
    if (r && r.width) {
      const cx = Math.max(10, Math.min(W - w - 10, r.left + r.width / 2 - w / 2)), cy = Math.max(10, Math.min(H - h - 10, r.top + r.height / 2 - h / 2));
      spots = [[cx, r.top + r.height + g], [cx, r.top - h - g], [r.left + r.width + g, cy], [r.left - w - g, cy]];
    }
    spots.push([W - w - 14, 80], [14, 80], [W - w - 14, H - h - 14], [14, H - h - 14], [(W - w) / 2, (H - h) / 2]);
    if (!r && !avoid.length) spots.unshift([(W - w) / 2, Math.max(20, (H - h) / 2.4)]);
    const no = avoid.concat(r && r.width ? [r] : []);
    let best = null;
    spots.forEach(([x, y], i) => {
      const out = Math.max(0, 8 - x) + Math.max(0, x + w - W + 8) + Math.max(0, 8 - y) + Math.max(0, y + h - H + 8);
      const cost = out * 400 + no.reduce((a, q) => a + hitArea({ left: x, top: y, width: w, height: h }, q) * (q === r ? 40 : 1), 0) + i;
      if (!best || cost < best.cost) best = { x, y, cost };
    });
    bub.style.left = Math.max(8, Math.min(W - w - 8, best.x)) + 'px'; bub.style.top = Math.max(8, Math.min(H - h - 8, best.y)) + 'px';
  }
  function tick() {
    if (!run) return;
    realRaf(tick);
    if (run.play) { playTick(); return; }
    if (run.step && run.target && run.target.isConnected) {
      const r = run.target.getBoundingClientRect(), k = [r.left, r.top, r.width, r.height, innerWidth, innerHeight].map(Math.round).join();
      if (k !== run.lastK) { run.lastK = k; place(); }
    }
  }

  // ---------- Alles sperren außer der leuchtenden Stelle ----------
  const BLOCK = ['pointerdown', 'mousedown', 'touchstart', 'dblclick', 'dragstart', 'contextmenu'];
  const inBub = e => bub.contains(e.target);
  function allowed(e) {
    if (!(e.target instanceof Element)) return false;
    if (inBub(e)) return true;
    const st = run.step;
    if (run.play) { if (e.target.closest('.kb-key')) return !run.play.wait || !!e.target.closest('.kb-key.target'); return e.target === document.activeElement || !!e.target.closest('.overlay:not(.hidden)'); }
    return st && st.do === 'click' && run.target && run.target.contains(e.target);
  }
  function block(e) { if (e.type === 'touchstart' || !allowed(e)) { if (allowed(e)) return; e.stopPropagation(); if (e.cancelable && e.type !== 'touchstart') e.preventDefault(); } }
  function nudge() { bub.classList.remove('nudge'); void bub.offsetWidth; bub.classList.add('nudge'); }
  function onClick(e) {
    const b = e.target.closest && e.target.closest('.tour-bubble [data-t]');
    if (b) { e.stopPropagation(); e.preventDefault(); if (b.dataset.t === 'x') skip(); else next(); return; }
    if (allowed(e)) { run.clicked = run.step; return; }
    e.stopPropagation(); e.preventDefault(); nudge();
  }
  function afterClick(e) { if (run && run.step && run.step.do === 'click' && run.clicked === run.step && !inBub(e)) { run.clicked = null; const st = run.step; setTimeout(() => { if (run && run.step === st) next(); }, st.after || 120); } }

  function onKey(e) {
    if (!run) return;
    const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (['Shift', 'CapsLock', 'AltGraph', 'Alt', 'Control', 'Meta', 'Dead'].includes(e.key)) return;
    if (e.ctrlKey || e.metaKey || /^F\d/.test(e.key)) return;
    if (e.key === 'Escape') { stop(); skip(); return; }
    if (e.key === 'Tab') {
      stop();
      const f = [...bub.querySelectorAll('button')], t = run.target;
      if (run.step.do === 'click' && t) f.unshift(...(t.matches('button, a, input, select') ? [t] : t.querySelectorAll('button, a, input, select')));
      const i = f.indexOf(document.activeElement); f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus(); return;
    }
    if (run.play) { playKey(e, stop); return; }
    if (e.key === 'Enter' || e.key === ' ') {
      const a = document.activeElement, ok = bub.contains(a) || (run.step.do === 'click' && run.target && run.target.contains(a));
      if (e.repeat) { stop(); return; }
      if (!ok) { stop(); nudge(); return; }
      e.stopImmediatePropagation();   // nur der gewählte Knopf reagiert, nicht das Spiel dahinter
      return;
    }
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown'].includes(e.key)) return;
    stop(); nudge();
  }

  // ---------- Im Spiel: erst gemeinsam (Zeit hält an), dann allein ----------
  const KEYNAME = { ' ': 'die Leertaste', Backspace: 'die Rücktaste ⌫' };
  function startPlay(st) {
    const P = run.play = { st, free: st.play === 'free', n: st.n, base: null, wait: null, until: realNow() + 300, bad: 0 };
    if (document.activeElement && App.current() !== 'words') document.activeElement.blur();
    if (App.current() === 'words') $('words-input').focus();
    freeze(false, P.free ? 0.65 : 0.5);
    shade.style.opacity = 0;
    say(P.free ? `<h4>${st.t}</h4><p>${st.x}</p>` : `<h4>${st.t}</h4><p>${st.x}</p>`, false); place(null, zones());
  }
  // Was der Kasten nicht verdecken soll: Text, Tastatur, Hinweis
  function zones() { return [...document.querySelectorAll('.screen.active :is(.type-text, .words-box, .keyboard, .finger-hint, .story-choices)')].filter(e => e.getClientRects().length).map(e => e.getBoundingClientRect()); }
  function doneText() { const P = run.play, k = Math.max(0, P.n - (P.hits - P.base)); return `<b>Noch ${k} ${k === 1 ? 'Taste' : 'Tasten'}.</b>`; }
  function playTick() {
    const P = run.play, st = P.st, scr = App.current(), pk = Play.peek[scr] ? Play.peek[scr]() : null, t = realNow();
    if (!GAME_SCREENS.includes(scr)) { next(); return; }
    if (scr === 'words' && document.activeElement !== $('words-input') && !App.isModalOpen()) $('words-input').focus();
    if (pk) { if (P.base === null) P.base = pk.hits; P.hits = pk.hits; }
    if (P.base !== null && P.hits - P.base >= P.n || st.till && st.till(pk)) { if (!P.wait) { if (t > P.until) { ring.hidden = true; freeze(true); next(); } return; } }
    if (P.free) { say(`<h4>${st.t}</h4><p>${st.x}</p><p>${P.base === null ? '' : doneText()}</p>`, false); if (t > (P.pl || 0)) { P.pl = t + 500; place(null, zones()); } return; }
    if (P.wait || !pk || t < P.until) return;
    if (!pk.ready) { freeze(false, 1.5); return; }   // Wartezeit abkürzen
    // Jetzt ist eine Taste dran: Zeit anhalten und zeigen
    freeze(true); P.wait = pk.key; P.bad = 0;
    show(pk);
  }
  function show(pk) {
    const P = run.play, f = pk.key === 'Backspace' ? '⌫ mit dem <b>rechten kleinen Finger</b>' : fingerHintHTML(pk.key), what = KEYNAME[pk.key] || `<kbd>${escapeHTML(pk.key)}</kbd>`;
    say(`<h4>${P.st.t}</h4><p>${P.st.x}</p><p class="tour-do">⌨️ Drücke jetzt ${what}</p><p>${f}</p>${P.bad ? `<p class="tour-bad">Das war eine andere Taste. Schau auf die markierte Taste unten.</p>` : ''}<p class="tour-left">${doneText()} Die Zeit wartet auf dich.</p>`, false);
    const r = pk.el ? pk.el.getBoundingClientRect() : pk.rect;
    shade.style.opacity = 1; place(r, zones());
    const kb = document.querySelector('.screen.active .kb-key.target') || keyOf(pk.key);
    if (kb && kb.getClientRects().length) { const q = kb.getBoundingClientRect(); ring.hidden = false; Object.assign(ring.style, { left: q.left - 5 + 'px', top: q.top - 5 + 'px', width: q.width + 10 + 'px', height: q.height + 10 + 'px' }); } else ring.hidden = true;
  }
  const keyOf = c => [...document.querySelectorAll('.screen.active .kb-key')].find(k => c === ' ' ? /leer/i.test(k.textContent) : k.textContent.trim().toLowerCase() === String(c).toLowerCase());
  function playKey(e, stop) {
    const P = run.play;
    if (P.free) { if (e.key.length !== 1 && e.key !== 'Backspace') stop(); return; }
    if (!P.wait || e.repeat) { stop(); return; }
    if (e.key !== P.wait) {
      stop(); P.bad++; Sound.click(); nudge();
      const pk = Play.peek[App.current()] && Play.peek[App.current()](); if (pk) show(pk);
      return;
    }
    go();
  }
  function go() { const P = run.play; P.wait = null; P.until = realNow() + 320; shade.style.opacity = 0; ring.hidden = true; realRaf(() => freeze(false, 0.5)); }
  // Angetippte Taste (Handy, Tablet) kommt nicht als Tastendruck an
  window.addEventListener('pointerup', e => { if (run && run.play && run.play.wait && e.target.closest && e.target.closest('.kb-key.target')) go(); }, true);

  // ---------- Feste, leichte Einstellungen für die Anleitung ----------
  const BASE = { capitals: false, kb: true, finger: true, lives: 'inf', keys: 'dfjk' };
  const SET = {
    balloon: { content: 'letters', speed: 'slow' },
    reaction: { content: 'letters', speed: 'snail' },
    rhythm: { quelle: 'tippfit', songT: 'entchen', song: 'entchen', v32: true, speed: 'veryslow', holds: false, chords: 'off', rich: false, drift: false, selbst: true, klang: 'einfach', keys: 'fj' },
    orbit: { level: '1', diff: 'easy', tempo: 'normal', keys: 'jh', korder: 'jh' },
    race: { rival: 'snail', lives: '5', penalty: '0', texts: 'kids' },
    flight: { feel: 'still', texts: 'kids' },
    story: { view: 'inline', fresh: true },
    speed: { view: 'inline', text: 'random-kids', duration: '120', backspace: 'forbidden' },
    words: { duration: '60', length: 'short', keys: 'asdfjklöei' }
  };
  const settings = id => Object.assign({}, BASE, SET[id]);

  // ---------- Die Anleitungen ----------
  const GAMES = ['lesson', 'balloon', 'reaction', 'rhythm', 'orbit', 'race', 'flight', 'story', 'speed', 'words'];
  const NAME = { lesson: 'die Lektionen', balloon: 'Ballon-Spiel', reaction: 'Blitz-Reaktion', rhythm: 'Takt-Tasten', orbit: 'Planeten-Tanz', race: 'Tipp-Rennen', flight: 'Papierflieger', story: 'Tipp-Abenteuer', speed: 'Tempo-Test', words: 'Wort-Sprint' };
  const optG = id => `#setup-options .opt-group:has([name="opt-${id}"])`, optV = (id, v) => `#setup-options label:has([name="opt-${id}"][value="${v}"])`;
  const kbOf = id => `#${id}-kb`, lives = p => ({ s: `#${p}-lives`, t: '❤️ Deine Herzen', x: 'Machst du Fehler, verlierst du Herzen. Sind alle weg, ist die Runde vorbei. Jetzt beim Üben hast du <b>unendlich viele</b>.' });
  const hold = ms => () => { freeze(false, 1); run.hold = true; const st = run.step; const t0 = realNow(); st.s2 = st.s2 || st.s; st.s = () => { if (realNow() - t0 < ms) return null; freeze(true); return document.querySelector(st.s2); }; };
  const guided = (n, x, t = '👣 Wir machen es zusammen') => ({ play: 'guided', n, t, x });
  const free = (n, x = 'Jetzt läuft die Zeit, aber langsam. Fehler machen nichts.') => ({ play: 'free', n, t: '💪 Jetzt du allein', x });
  const setupIn = (id, mid) => [
    { pre: () => App.show('home'), s: `.menu-card[data-setup=${id}]`, t: `${Games.get(id).icon} ${NAME[id]}`, x: 'Auf der Startseite hat jedes Spiel eine Karte.', do: 'click', hint: 'Klicke auf die leuchtende Karte.' },
    { s: '#setup-lead', t: '📋 Hier steht, wie es geht', x: 'Vor jedem Spiel kommt diese Seite. Oben steht kurz erklärt, was du tun musst.' },
    ...mid,
    { s: '#setup-start', t: '▶ Los geht’s', x: 'Wenn alles eingestellt ist, startest du hier. Statt zu klicken kannst du auch <kbd>Enter</kbd> drücken.', do: 'click', hint: 'Klicke auf „Los geht’s!“.' }
  ];
  const pause = scr => ({ s: `#screen-${scr} [data-pause]`, t: '⏸ Pause', x: 'Brauchst du eine Pause? Klicke hier oder drücke die Taste <kbd>Esc</kbd> ganz oben links. Dann hält alles an.' });
  const TEXTS = {
    lesson: () => [
      { pre: () => App.show('home'), s: '.menu-card[data-go=lesson-select]', t: '📘 Lektionen', x: 'Hier lernst du alle Tasten, eine nach der anderen. Damit fängst du an.', do: 'click', hint: 'Klicke auf die leuchtende Karte.' },
      { s: '#lesson-list', t: '🪜 Eine Lektion nach der anderen', x: 'Jede Karte ist eine Lektion. Fang mit Lektion 1 an. Für gutes Tippen bekommst du Sterne ⭐.' },
      { s: () => document.querySelector('#lesson-list .lesson-card:not(.training-card)'), t: '1️⃣ Lektion 1', x: 'Hier lernst du die <b>Grundstellung</b>: Da liegen deine Finger immer.', do: 'click', hint: 'Klicke auf Lektion 1.' },
      { s: '#lesson-kb', t: '🖐️ Deine Hände', x: 'Lege die <b>Zeigefinger</b> auf <kbd>F</kbd> und <kbd>J</kbd>. Dort fühlst du kleine Striche. Die anderen Finger liegen daneben, die Daumen auf der Leertaste. Mach es jetzt auf deiner Tastatur nach.' },
      { s: '#lh-grip', t: '🎬 Griff zeigen', x: 'Mit diesem Knopf zeigen dir zwei Hände, wie sich deine Finger bewegen.', do: 'click', hint: 'Klicke auf „Griff zeigen“.' },
      { s: '#modal-box .btn.primary', t: '👀 Schau kurz zu', x: 'So bewegen sich die Finger. Du kannst dir das jederzeit ansehen. Dann geht es weiter.', do: 'click', hint: 'Klicke auf „Los geht’s“.' },
      { s: '#lesson-text', t: '📄 Dieser Text wird getippt', x: 'Der gelb markierte Buchstabe ist dran. Tippe immer genau diesen.' },
      { s: '#lesson-finger', t: '☝️ Welcher Finger?', x: 'Hier steht immer, welchen Finger du nimmst.' },
      guided(12, 'Schau auf den Bildschirm, nicht auf deine Finger.'),
      free(12, 'Tippe weiter. Lieber langsam und richtig als schnell und falsch.'),
      { s: '#lh-errors', t: '🔎 Fehler', x: 'Hier siehst du deine Fehler. Eine falsche Taste ist nicht schlimm: Tippe einfach die richtige, dann geht es weiter.' }
    ],
    balloon: () => [...setupIn('balloon', [
      { s: optG('speed'), t: '🐢 Tempo', x: 'Hier stellst du ein, wie schnell die Ballons steigen. Am Anfang ist langsam am besten.', opt: true },
      { s: optG('lives'), t: '❤️ Herzen', x: 'So viele Ballons dürfen dir davonfliegen.', opt: true },
      { s: '#setup-keys-panel', t: '⌨️ Welche Tasten?', x: 'Farbige Tasten kommen im Spiel vor. Du kannst sie anklicken und so an- oder ausschalten. Wähle nur Tasten, die du schon kennst.' }
    ]),
      { pre: hold(1500), s: '#balloon-canvas', t: '🎈 Das Spielfeld', x: 'Hier steigen gleich Ballons auf. Auf jedem steht ein Buchstabe.' },
      lives('bh'),
      guided(5, 'Der Ballon steigt langsam. Tippe seinen Buchstaben, dann platzt er.'),
      free(8, 'Tippe zuerst den Ballon, der am höchsten ist. Er fliegt sonst davon.'), pause('balloon')
    ],
    reaction: () => [...setupIn('reaction', [
      { s: optG('speed'), t: '⏱️ Zeit am Anfang', x: 'So lange hast du für jeden Buchstaben Zeit. 🐌 ist am leichtesten.', opt: true },
      { s: optG('lives'), t: '❤️ Herzen', x: 'So oft darfst du zu langsam sein.', opt: true },
      { s: '#setup-keys-panel', t: '⌨️ Welche Tasten?', x: 'Nur die farbigen Tasten kommen vor.' }
    ]),
      { pre: hold(2600), s: '#reaction-canvas', t: '⚡ Das Spielfeld', x: 'Hier taucht ein Buchstabe auf. Der Ring darum wird kürzer: Das ist deine Zeit.' },
      lives('rh'),
      guided(5, 'Warte, bis der Buchstabe da ist. Dann tippe ihn.'),
      free(7, 'Nicht zu früh drücken! Erst schauen, dann tippen.'), pause('reaction')
    ],
    rhythm: () => [...setupIn('rhythm', [
      { s: '#setup-options .opt-group', t: '🎵 Welche Musik?', x: 'Hier wählst du ein Lied aus. In dieser Anleitung spielen wir „Alle meine Entchen“ mit nur zwei Tasten.' },
      { s: optG('speed'), t: '🐢 Start-Tempo', x: 'So schnell ist das Lied am Anfang. Langsam ist leichter.', opt: true }
    ]),
      { s: '[data-overlay=rhythm] [data-a=go]', t: '🎼 Das Lied', x: 'Hier steht, welches Lied kommt.', do: 'click', hint: 'Klicke auf „Los geht’s!“.' },
      { pre: hold(1200), s: '#rhythm-canvas', t: '⬇️ Steine fallen von oben', x: 'Jeder Stein gehört zu einem Ton. Unten steht, zu welcher Taste er gehört. Drücke die Taste, wenn der Stein <b>unten auf der Linie</b> ist.' },
      guided(6, 'Der Stein ist genau auf der Linie. Das ist der richtige Moment!'),
      free(8, 'Jetzt läuft die Musik weiter. Warte, bis der Stein unten ankommt, und drücke dann.'), pause('rhythm')
    ],
    orbit: () => [...setupIn('orbit', [
      { s: '#setup-options .opt-group', t: '🪐 Level', x: 'Fang mit Level 1 an. Schaffst du es, wird das nächste frei.' },
      { s: '#setup-keys-panel', t: '⌨️ Deine Tasten', x: 'Hier brauchst du nur zwei bis vier Tasten. In dieser Anleitung sind es <kbd>J</kbd> und <kbd>H</kbd>.' }
    ]),
      { s: '[data-overlay=orbit] [data-a=go]', t: '🚀 Gleich geht es los', x: 'Zuerst zählt die Musik vier Schläge vor.', do: 'click', hint: 'Klicke auf „Los geht’s!“.' },
      { pre: hold(900), s: '#orbit-canvas', t: '🔵🔴 Zwei Planeten', x: 'Ein Planet steht, der andere kreist um ihn. Drücke die Taste auf dem <b>nächsten Feld</b>, wenn der kreisende Planet darüber ist.' },
      guided(6, 'Der Planet ist genau über dem Feld. Jetzt!'),
      free(8, 'Hör auf den Takt: Schlag, Schlag, Schlag. Drücke immer im gleichen Abstand.'), pause('orbit')
    ],
    race: () => [...setupIn('race', [
      { s: optG('rival'), t: '🐌 Dein Gegner', x: 'So schnell fährt das andere Auto. Nimm am Anfang den langsamsten.', opt: true },
      { s: optG('lives'), t: '❤️ Herzen', x: 'So viele Rennen darfst du verlieren.', opt: true }
    ]),
      { pre: hold(700), s: '#race-canvas', t: '🏁 Die Rennstrecke', x: 'Dein Auto steht am Start. Erst zählt die Ampel 3 – 2 – 1.' },
      { s: '#race-text', t: '📄 Dein Satz', x: 'Jeder richtige Buchstabe bringt dein Auto ein Stück nach vorn. Bei einem Fehler bleibt es stehen, bis du die richtige Taste drückst.' },
      guided(8, 'Dein Auto fährt mit jeder richtigen Taste.'),
      free(14, 'Tippe gleichmäßig weiter. Vergiss die Leertaste zwischen den Wörtern nicht!'), pause('race')
    ],
    flight: () => [...setupIn('flight', [
      { s: optG('feel'), t: '☀️ Wetter', x: 'Bei Windstille fliegt es sich am leichtesten.', opt: true }
    ]),
      { pre: hold(900), s: '#flight-canvas', t: '✈️ Dein Papierflieger', x: 'Solange du tippst, fliegt er. Wartest du zu lange, sinkt er und landet.' },
      { s: '#flight-text', t: '📄 Der Text', x: 'Er hört nie auf. Tippe einfach weiter, Wort für Wort.' },
      guided(10, 'Mit dem ersten Buchstaben hebt der Flieger ab.'),
      free(16, 'Ruhig und gleichmäßig tippen trägt am weitesten.'), pause('flight')
    ],
    story: () => [...setupIn('story', [
      { s: '#setup-options .opt-group', t: '📚 Welche Geschichte?', x: 'Hier suchst du dir eine Geschichte aus. Jede hat viele verschiedene Enden.' }
    ]),
      { pre: hold(900), s: '#story-text', t: '📄 Die Geschichte', x: 'Tippe den Text ab. Über dem Text siehst du das Bild dazu.' },
      guided(8, 'Du kannst dir Zeit lassen. Hier gibt es keine Uhr, die abläuft.'),
      free(14, 'Tippe weiter in deinem Tempo.'),
      { pre: () => { freeze(false, 1); Play.peek.story.skip(); }, s: '#story-choices', t: '🔀 Eine Kreuzung', x: 'Den Rest des Textes überspringen wir hier. Am Ende jeder Szene entscheidest <b>du</b>, wie es weitergeht: Tippe eines der Wörter ab.' },
      { play: 'guided', n: 99, till: pk => !pk || !pk.choice, t: '✍️ Tippe deine Entscheidung', x: 'Wir nehmen das erste Wort. Beim Spielen kannst du frei wählen.' }, pause('story')
    ],
    speed: () => [...setupIn('speed', [
      { s: optG('duration'), t: '⏱️ Dauer', x: 'So lange wird getippt. Mindestens zwei Minuten, damit das Ergebnis stimmt.', opt: true },
      { s: optG('backspace'), t: '⌫ Verbessern', x: 'Hier stellst du ein, ob du Fehler löschen darfst.', opt: true }
    ]),
      { pre: hold(900), s: '#speed-text', t: '📄 Der Text', x: 'Tippe diesen Text ab. Die Zeit startet erst mit deinem ersten Buchstaben.' },
      { s: '#sh-apm', t: '⚡ Anschläge pro Minute', x: 'Das ist dein Tempo: So viele Tasten würdest du in einer Minute schaffen.' },
      guided(10, 'Tippst du falsch, geht es trotzdem weiter. Der Fehler wird rot.'),
      free(16, 'So geht es weiter, bis die Zeit um ist.')
    ],
    words: () => [...setupIn('words', [
      { s: optG('length'), t: '🔤 Welche Wörter?', x: 'Kurze Wörter sind am Anfang am besten.', opt: true },
      { s: '#setup-keys-panel', t: '⌨️ Welche Tasten?', x: 'Die Wörter bestehen nur aus den farbigen Tasten.' }
    ]),
      { pre: hold(700), s: '#words-text', t: '📄 Die Wörter', x: 'Das markierte Wort ist dran.' },
      { s: '#words-input', t: '✍️ Hier schreibst du', x: 'Tippe das Wort. Drücke danach die <b>Leertaste</b>: Dann kommt das nächste.' },
      guided(9, 'Wort tippen, dann Leertaste.'),
      free(14, 'Wort für Wort. Mit ⌫ kannst du verbessern, solange du die Leertaste noch nicht gedrückt hast.')
    ]
  };
  function game(id) { return TEXTS[id] ? TEXTS[id]() : null; }

  function pupil() {
    const tab = (id, t, x) => ({ s: `.topbar [data-tab=${id}]`, t, x, do: 'click', hint: 'Klicke auf das leuchtende Feld.' });
    return [
      { pre: () => App.show('home'), t: '👋 Hallo! Ich zeige dir alles.', x: 'Wir gehen in kleinen Schritten vor. Du kannst immer nur dort klicken, wo es leuchtet. So kann nichts schiefgehen. Mit „Überspringen“ hörst du auf.' },
      { s: '.topbar', t: '🧭 Das Menü', x: 'Oben ist das Menü. Von hier kommst du überall hin.' },
      tab('progress', '📈 Fortschritt', 'Hier siehst du, wie du besser wirst.'),
      { s: '#screen-progress h2', t: '📈 Deine Seite', x: 'Nach jeder Runde kommt hier ein Punkt dazu. Bald siehst du eine Kurve nach oben.' },
      tab('achievements', '🏅 Erfolge', 'Hier sammelst du Abzeichen.'),
      { s: '#screen-achievements h2', t: '🏅 Abzeichen', x: 'Manche bekommst du fürs Dranbleiben, manche für Tempo, manche für genaues Tippen.' },
      tab('shop', '🛍️ Shop', 'Beim Üben bekommst du Münzen 🪙. Hier gibst du sie aus.'),
      { s: '#shop-tabs', t: '🎨 Neue Farben und Bilder', x: 'Du kannst alles ansehen, bevor du es kaufst. Echtes Geld brauchst du nie.' },
      tab('settings', '⚙️ Einstellungen', 'Hier änderst du Ton und Farben.'),
      { s: '#set-toc', t: '⚙️ Was willst du ändern?', x: 'Klicke später auf einen Bereich, zum Beispiel „Ton“. Ausprobieren ist erlaubt.' },
      tab('profile', '👤 Dein Profil', 'Hier stehen dein Name und dein Bild.'),
      { s: '#prof-export', t: '💾 Fortschritt sichern', x: 'Ganz wichtig: TippFit merkt sich alles nur auf <b>diesem</b> Computer. Mit diesem Knopf bekommst du eine Datei zum Mitnehmen.' },
      { s: '#nav-help', t: '❓ Hilfe', x: 'Hier findest du alle Anleitungen wieder. Zu jedem Spiel gibt es eine eigene.' },
      ...TEXTS.lesson().map(x => x), ...TEXTS.balloon()
    ];
  }

  function teacher() {
    return [
      { pre: () => App.show('home'), t: '👩‍🏫 Überblick für Lehrkräfte', x: 'Etwa drei Minuten: Lernweg, Prüfung, eigene Texte, Lernnachweis und Sicherung. Es wird nichts gespeichert.' },
      { s: '#path, .menu-card[data-go=lesson-select]', t: '🧭 Lernweg', x: 'Die Lektionen bauen aufeinander auf. Ab 94 % Genauigkeit gibt es zwei Sterne, dann wird die nächste empfohlen.' },
      { pre: () => Games.open('speed'), s: () => document.querySelector(optG('view')), t: '📝 Abschrift vom Blatt', x: 'Der Tempo-Test hat drei Arten. „Vom Blatt“ ist die Prüfung: Am Bildschirm steht nur ein leeres Schreibfeld, der Text liegt gedruckt daneben.' },
      { s: optV('view', 'exam'), t: '📝 Prüfung auswählen', x: 'Damit erscheinen die Einstellungen für die Prüfung.', do: 'click' },
      { s: () => { const b = [...document.querySelectorAll('#setup-options .opt-group')].find(g => /drucken/.test(g.textContent)); return b; }, t: '🖨️ Blatt drucken', x: 'Erst einen Text wählen, dann hier das Blatt für die Klasse drucken.' },
      { s: optG('duration'), t: '⏱️ Zeit', x: 'Feste Zeiten oder eine eigene Zeit von 2 bis 60 Minuten.', opt: true },
      { t: '✅ Auswertung', x: 'Ausgelassene, zusätzliche und falsche Buchstaben zählen je ein Mal; was danach nur verschoben ist, zählt nicht mit. Ein ausgelassenes Wort ist ein Fehler, eine verrutschte Zeile (ab fünf Wörtern am Stück) auch nur einer. War eine Hand verrutscht, steht das als Hinweis dabei. Das Ergebnis lässt sich als PDF sichern. <b>Bitte immer selbst nachsehen.</b>' },
      { pre: () => App.show('settings'), s: '#set-texts', t: '📚 Eigene Texte', x: 'Hier geben Sie eigene Texte ein, bis 20.000 Zeichen. Sie stehen danach in der Textauswahl und in der Prüfung.', wait: 1500 },
      { s: '#set-learn', t: '🎓 Lernen', x: 'Niveau-Anpassung, Klasse 1 bis 4, Schweizer Tastatur, Lesehilfe, Ansagen und der Schutz vor Doppelklicks.' },
      { pre: () => App.show('profile'), s: '#prof-report', t: '📊 Lernstandsbericht', x: 'PDF über 30 Tage: Übungszeit, Lektionen, Ergebnisse. Darin steht auch, welche Runden unter welchem Namen gespielt und wann Konten zusammengeführt wurden.' },
      { s: '#prof-logout', t: '🚪 Sichern und abmelden', x: 'An gemeinsam genutzten Rechnern: Das Kind nimmt seine Datei mit, und der Rechner ist frei für das nächste.' },
      { t: '🔒 Datenschutz', x: 'TippFit sendet nichts ins Internet. Alles liegt nur in diesem Browser. Eine Übersicht über die ganze Klasse gibt es deshalb nicht.' }
    ];
  }

  // ---------- Hilfe ----------
  function manual() { window.open('ANLEITUNG.html', '_blank', 'noopener'); }
  function teacherPage() {
    App.modal(`<h2>👩‍🏫 Für Lehrkräfte</h2><p>Der Überblick zeigt in etwa drei Minuten die Prüfung, eigene Texte und den Lernnachweis. Die Anleitung zum Drucken enthält zusätzlich Tipps für die erste Stunde und Hinweise für die Schul-IT.</p>`,
      [{ label: 'Schließen', esc: true }, { label: '📄 Anleitung zum Drucken', fn: manual }, { label: '🧭 Überblick starten', cls: 'primary', fn: () => start('lehrer') }]);
  }
  function helpHTML() {
    const d = Store.get('toursDone', {}) || {}, cur = App.current(), now = cur === 'setup' ? Games.currentId() : cur === 'lesson-select' ? 'lesson' : null;
    const list = now ? [now, ...GAMES.filter(x => x !== now)] : GAMES;
    const ic = id => id === 'lesson' ? '📘' : Games.get(id).icon, nm = id => id === 'lesson' ? 'Lektionen' : NAME[id];
    return `<h3 class="help-h">🧭 Schritt für Schritt zeigen</h3><button type="button" class="btn primary help-all" data-tour="schueler">👋 Alles von Anfang an${d.schueler ? ' ✓' : ''}</button>
      <div class="help-tours">${list.map(id => `<button type="button" class="chip${id === now ? ' on' : ''}" data-tour="${id}">${ic(id)} ${nm(id)}${d[id] ? ' ✓' : ''}</button>`).join('')}</div>`;
  }
  const bind = box => { box.querySelectorAll('[data-tour]').forEach(b => b.onclick = () => { App.closeModal(); start(b.dataset.tour); }); const t = box.querySelector('[data-teacher]'); if (t) t.onclick = teacherPage; };

  return { start, end, active, settings, helpHTML, bind, manual, teacherPage, GAMES, NAME, state: () => run };
})();
window.Tour = Tour;
