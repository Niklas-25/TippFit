// =====================================================================
// WORT-SPRINT
// Wörter (ohne Satz-Sinn) erscheinen in zwei Zeilen. Getippt wird in ein
// Eingabefeld darunter. Die Leertaste schickt das Wort ab: richtig = grün,
// falsch = rot. Das aktuelle Wort kann man jederzeit verbessern.
// Auswertung: Wörter pro Minute (5 Anschläge = 1 Wort), Anschläge,
// Genauigkeit, richtige und falsche Wörter.
// =====================================================================

(() => {
  let keyboard;
  let cfg = null, s = null, timerId = null;
  const $ = id => document.getElementById(id);

  Games.register('words', {
    title: 'Wort-Sprint', icon: '🔤', usesKeys: true, minKeys: 4, defaultPreset: 'upto-0',
    lead: 'Tippe die Wörter oben in das Feld darunter. Mit der <b>Leertaste</b> schickst du ein Wort ab: richtig wird es grün, falsch rot. ' +
          'Das aktuelle Wort kannst du jederzeit mit ⌫ verbessern. Die Zeit startet mit dem ersten Buchstaben.',
    options: [
      { id: 'duration', type: 'seg', label: 'Dauer', def: '60',
        choices: [['30', '30 s'], ['60', '1 min'], ['120', '2 min'], ['300', '5 min']] },
      { id: 'length', type: 'seg', label: 'Wörter', short: 'Wortlänge', def: 'mix',
        choices: [['short', '🐣 kurze'], ['mix', '🎲 gemischt'], ['long', '🦒 lange'], ['hard', '🔥 sehr schwierige']],
        note: '„Sehr schwierige“: lange und knifflige Wörter mit seltenen Buchstaben (q, x, y, ä, ö, ü, ß, sch, pf …). Es kommen nur Wörter mit deinen gewählten Tasten.' },
      'capitals', 'kb', 'finger',
      { id: 'info', type: 'custom', label: 'Wörter', summary: false, sum: null, render: (g, st) => { g.innerHTML = '<p class="opt-info" id="words-info" role="status"></p>'; } }
    ],
    syncState: st => wordsInfo(st),
    start,
    // Der Wort-Sprint übt echte Wörter: Mit zu wenigen Buchstaben gibt es kaum welche
    validate: st => { const n = wordsFor(st.keys, !!st.capitals).length; return n >= MIN_WORDS ? null : `Mit diesen Tasten gibt es ${n ? `nur <b>${n} ${n === 1 ? 'Wort' : 'Wörter'}</b>` : 'noch <b>keine Wörter</b>'}. Wähle mehr Buchstaben, am besten auch Selbstlaute (a, e, i, o, u).`; }
  });
  const MIN_WORDS = 12;

  // Hinweis im Menü: Wie viele passende Wörter gibt es mit diesen Tasten?
  function wordsInfo(st) {
    const el = $('words-info'); if (!el) return;
    const all = wordsFor(st.keys || '', !!st.capitals), fit = FIT[st.length] ? all.filter(FIT[st.length]).length : all.length;
    const what = { short: 'kurze', long: 'lange', hard: 'sehr schwierige' }[st.length];
    el.innerHTML = all.length < MIN_WORDS ? `⚠️ Mit diesen Tasten gibt es ${all.length ? 'nur ' + all.length : 'keine'} Wörter. Wähle mehr Buchstaben, dann kann es losgehen.`
      : what && fit < 12 ? `ℹ️ Mit diesen Tasten gibt es nur ${fit} ${what} Wörter. Darum kommen auch andere vor. Mit mehr Tasten wirkt die Auswahl besser.`
      : `📚 ${(what ? fit : all.length).toLocaleString('de-DE')} ${what ? what + ' ' : ''}Wörter mit deinen Tasten`;
  }
  const FIT = { short: w => w.length <= 5, long: w => w.length >= 7, hard: w => wordTier(w) >= 4 || w.length >= 10 };

  // ---------- Wortliste ----------
  const VOW = 'aeiouäöü';
  // Kunstwörter aus den erlaubten Buchstaben, falls es zu wenige echte Wörter gibt
  function fakeWord(chars, len) {
    const v = [...chars].filter(c => VOW.includes(c)), k = [...chars].filter(c => /[a-zß]/.test(c) && !VOW.includes(c));
    const letters = [...chars].filter(c => /[a-zäöüß]/.test(c));
    if (!letters.length) return 'fj';
    let w = '';
    for (let i = 0; i < len; i++) {
      const wantVowel = v.length && k.length ? i % 2 === 1 : null;
      w += randomItem(wantVowel === null ? letters : wantVowel ? v : k);
    }
    return w;
  }
  function wordPool(chars, capitals, length) {
    let pool = wordsFor(chars, capitals);
    const fit = {
      short: w => w.length <= 5,
      mix: () => true,
      long: w => w.length >= 7,
      hard: w => wordTier(w) >= 4 || w.length >= 10
    }[length] || (() => true);
    let p = pool.filter(fit);
    if (length === 'hard' && p.length < 12) p = pool.filter(w => wordTier(w) >= 3 || w.length >= 8);
    if (p.length < 12) p = p.concat(pool.filter(w => !p.includes(w)));
    if (!capitals) p = p.filter(w => w === w.toLowerCase());
    return p;
  }
  function makeWords(n) {
    const out = [];
    const range = { short: [2, 4], mix: [2, 8], long: [7, 10], hard: [9, 13] }[cfg.length] || [2, 8];
    for (let i = 0; i < n; i++) {
      let w;
      if (s.pool.length >= 12) {
        do { w = randomItem(s.pool); } while (out.length && w === out[out.length - 1] && s.pool.length > 1);
      } else w = fakeWord(s.chars, range[0] + Math.floor(Math.random() * (range[1] - range[0] + 1)));
      out.push(w);
    }
    return out;
  }

  // Rückfrage mit angehaltener Uhr
  function ask(title, text, label, fn) {
    pauseHook.pause();
    App.modal(`<h2>${title}</h2><p>${text}</p>`, [{ label, fn }, { label: '▶ Weitertippen', cls: 'primary', esc: true, fn: () => pauseHook.resume() }]);
  }
  function quitAsk() {
    if (!s || s.startTime === null || s.done) { App.show('home'); return; }
    ask('⏸ Runde beenden?', elapsed() < 30 ? 'Die Runde ist noch kürzer als 30 Sekunden und wird nicht gespeichert.' : 'Du bekommst dann die Auswertung bis hierher.', '✖ Beenden', () => finish(true));
  }

  // Für die Schritt-für-Schritt-Anleitung (js/tour.js): Welche Taste ist dran, und wo steht sie?
  Play.peek.words = () => {
    if (!s || s.done) return null;
    const w = s.words[s.idx] || '', v = $('words-input').value;
    return { key: v === w ? ' ' : w.startsWith(v) ? w[v.length] : 'Backspace', ready: true, hits: s.keystrokes, el: $('words-input') };
  };

  // ---------- Start ----------
  function start(config) {
    cfg = config || cfg;
    if (!keyboard) {
      keyboard = new ScreenKeyboard($('words-kb'));
      $('words-input').addEventListener('keydown', onInputKey);
      $('words-input').addEventListener('input', onInput);
      $('words-input').addEventListener('paste', e => e.preventDefault());
      $('wh-quit').addEventListener('click', quitAsk);
      $('wh-restart').addEventListener('click', () => { if (s && s.startTime !== null && !s.done) ask('Neue Runde anfangen?', 'Die laufende Runde wird dabei verworfen.', '↻ Neue Runde', () => start()); else start(); });
      // Wechsel in ein anderes Fenster oder einen anderen Tab hält die Zeit an (wie in den anderen Spielen)
      window.addEventListener('blur', () => { if (s && s.startTime !== null && !s.done && !s.pausedAt && App.current() === 'words') blurPause(); });
    }
    clearInterval(timerId);   // „Neu“ mitten in der Runde: die alte Uhr anhalten
    const chars = cfg.keys;
    s = {
      duration: parseInt(cfg.duration, 10) || 60, chars, pool: wordPool(chars, !!cfg.capitals, cfg.length),
      words: [], idx: 0, results: [], startTime: null, pausedAt: null, done: false,
      keystrokes: 0, corrections: 0, problems: {}, wrongList: []
    };
    s.words = makeWords(120);
    // v2.4: erst anzeigen, dann füllen – ein verstecktes Feld behielt sonst manchmal die
    // Scroll-Position der letzten Runde, und oben standen andere Wörter als die gesuchten
    App.show('words');
    renderWords();
    requestAnimationFrame(() => { if (s && !s.results.length) { $('words-text').scrollTop = 0; mark(); } });
    $('words-kb').classList.toggle('hidden', !cfg.kb);
    $('words-finger').classList.toggle('hidden', !cfg.finger);
    $('wh-time').textContent = formatClock(s.duration);
    $('wh-wpm').textContent = '–';
    $('wh-ok').textContent = 0; $('wh-bad').textContent = 0;
    const inp = $('words-input');
    inp.value = ''; inp.disabled = false; inp.classList.remove('bad');
    $('words-wait').classList.remove('hidden');
    if (Play.handy()) inp.inputMode = 'none';   // unsere Tastatur statt der des Geräts
    setTimeout(() => inp.focus(), 50);
    showHint();
    App.setKeyHandler(null);
  }
  const formatClock = sec => { const t = Math.max(0, Math.ceil(sec)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };

  function renderWords() {
    const box = $('words-text');
    box.innerHTML = s.words.map((w, i) => `<span class="w" data-i="${i}">${escapeHTML(w)}</span>`).join(' ');
    s.spans = [...box.querySelectorAll('.w')];
    box.scrollTop = 0;
    mark();
  }
  // aktuelles Wort markieren und die Zeilen weiterschieben (immer aktuelle + nächste Zeile sichtbar)
  function mark() {
    const sp = s.spans[s.idx];
    if (!sp) return;
    s.spans.forEach((x, i) => x.classList.toggle('cur', i === s.idx));
    const box = $('words-text');
    const lineTop = sp.offsetTop - s.spans[0].offsetTop;
    if (box.scrollTop !== lineTop) box.scrollTop = lineTop;
  }

  // ---------- Tippen ----------
  function onInput() {
    if (!s || s.done) return;
    const inp = $('words-input');
    // Tablets und Handys melden die Leertaste nur im Feld selbst: Wort abschicken
    if (inp.value.includes(' ')) { const w = inp.value.split(' ')[0]; inp.value = ''; if (w && s.startTime !== null) { submit(w); inp.classList.remove('bad'); showHint(); return; } }
    if (s.startTime === null && inp.value.length) {
      s.startTime = performance.now();
      timerId = setInterval(tick, 200);
      $('words-wait').classList.add('hidden');
    }
    const target = s.words[s.idx];
    const ok = target.startsWith(inp.value);
    inp.classList.toggle('bad', !ok);
    s.spans[s.idx].classList.toggle('typo', !ok);
    showHint();
  }
  function onInputKey(e) {
    if (!s || s.done) return;
    if (s.pausedAt) { e.preventDefault(); return; }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); quitAsk(); return; }
    if (e.key === 'Enter') { e.preventDefault(); return; }
    if (e.key === 'Backspace') { s.corrections++; return; }
    if (e.key.length === 1 && e.key !== ' ') {
      s.keystrokes++;
      const want = s.words[s.idx][$('words-input').selectionStart];
      if (want) KeyStats.key('words', want, e.key);
      if (cfg.kb) keyboard.flash(e.key, want === e.key);
      if (Play.hit(want === e.key)) return;
      return;
    }
    if (e.key === ' ') {
      e.preventDefault();
      const inp = $('words-input');
      const typed = inp.value;
      if (!typed.length || s.startTime === null) return;
      submit(typed);
      inp.value = ''; inp.classList.remove('bad');
      showHint();
    }
  }
  function submit(typed) {
    const target = s.words[s.idx];
    const ok = typed === target;
    s.results.push({ w: target, typed, ok });
    const sp = s.spans[s.idx];
    sp.classList.remove('cur', 'typo');
    sp.classList.add(ok ? 'ok' : 'bad');
    if (!ok) {
      s.wrongList.push({ w: target, typed });
      // erste falsche Stelle als Problem-Taste zählen
      let k = 0; while (k < target.length && typed[k] === target[k]) k++;
      const ch = target[k];
      if (ch) s.problems[ch] = (s.problems[ch] || 0) + 1;
    } else if (typeof ThemeFX !== 'undefined') ThemeFX.correct();
    s.idx++;
    if (s.idx > s.words.length - 40) {   // Nachschub
      const more = makeWords(80);
      const box = $('words-text');
      box.insertAdjacentHTML('beforeend', ' ' + more.map((w, i) => `<span class="w" data-i="${s.words.length + i}">${escapeHTML(w)}</span>`).join(' '));
      s.words = s.words.concat(more);
      s.spans = [...box.querySelectorAll('.w')];
    }
    $('wh-ok').textContent = s.results.filter(r => r.ok).length;
    $('wh-bad').textContent = s.results.filter(r => !r.ok).length;
    mark();
  }
  function showHint() {
    const inp = $('words-input');
    const target = s.words[s.idx] || '';
    const next = inp.value.length >= target.length ? ' ' : target[inp.value.length];
    if (cfg.kb) keyboard.setTarget(target.startsWith(inp.value) ? next : 'Backspace');
    if (cfg.finger) $('words-finger').innerHTML = target.startsWith(inp.value) ? fingerHintHTML(next) : '⌫ Ups – verbessere das Wort mit der Rücktaste.';
  }

  // ---------- Zeit ----------
  function counts() {
    let ok = 0, bad = 0;
    for (const r of s.results) {
      if (r.ok) ok += r.w.length + 1;   // Leerzeichen zählt mit
      else bad += Math.max(r.w.length, r.typed.length) + 1;
    }
    return { ok, bad };
  }
  function elapsed() { return s.startTime === null ? 0 : ((s.pausedAt || performance.now()) - s.startTime) / 1000; }
  function tick() {
    if (!s || s.done || s.pausedAt) return;
    const e = elapsed(), left = s.duration - e;
    $('wh-time').textContent = formatClock(Math.max(0, left));
    $('wh-time').parentElement.classList.toggle('hurry', left <= 10);
    $('wh-wpm').textContent = e > 3 ? Math.round(counts().ok / 5 / (e / 60)) : '–';
    if (left <= 0) finish(false);
  }
  const pauseHook = {
    pause() { if (s && s.startTime !== null && !s.done && !s.pausedAt) s.pausedAt = performance.now(); },
    resume() { if (s && s.pausedAt) { s.startTime += performance.now() - s.pausedAt; s.pausedAt = null; setTimeout(() => $('words-input').focus(), 30); } }
  };
  App.registerPause('words', pauseHook);
  // Nach einem Klick neben das Feld geht es beim nächsten Buchstaben einfach weiter
  document.addEventListener('keydown', e => {
    if (App.current() !== 'words' || App.isModalOpen() || !s || s.done || document.activeElement === $('words-input')) return;
    if (e.ctrlKey || e.metaKey || e.key.length !== 1 && e.key !== 'Backspace' && e.key !== 'Escape') return;
    if (e.key === ' ' && document.activeElement && document.activeElement.tagName === 'BUTTON') return;
    const inp = $('words-input'); inp.focus({ preventScroll: true }); inp.setSelectionRange(inp.value.length, inp.value.length);
    if (e.key === 'Escape') { e.preventDefault(); quitAsk(); return; }
    onInputKey(e);
  }, true);
  App.onTap('words', ch => {
    const inp = $('words-input'); if (!s || s.done) return;
    onInputKey({ key: ch, preventDefault() {}, stopPropagation() {} });
    if (ch === 'Backspace') { inp.value = inp.value.slice(0, -1); onInput(); } else if (ch !== ' ' && !Play.stopped()) { inp.value += ch; onInput(); }
  });
  function blurPause() {
    pauseHook.pause();
    if (App.isModalOpen()) return;   // z. B. „Hilfe“ ist offen
    App.modal('<h2>⏸ Pause</h2><p>Du warst in einem anderen Fenster. Die Zeit ist angehalten.</p>',
      [{ label: '✖ Beenden', fn: () => finish(true) }, { label: '▶ Weiter', cls: 'primary', esc: true, fn: () => pauseHook.resume() }]);
  }

  // ---------- Auswertung ----------
  function finish(aborted) {
    if (s.done) return;
    s.done = true;
    clearInterval(timerId);
    $('words-input').disabled = true;
    const sec = Math.min(s.duration, elapsed());
    const min = Math.max(sec, 1) / 60;
    const { ok, bad } = counts();
    const wpm = Math.round(ok / 5 / min);
    const acc = Genau.of(ok, ok + bad);
    const okW = s.results.filter(r => r.ok).length, badW = s.results.length - okW;
    const best = History.best('words', 'wpm');
    const wrong = s.wrongList.slice(0, 30).map(x => `${x.w} (getippt: ${x.typed})`).join(', ');
    Results.show({
      mode: 'words',
      title: aborted ? 'Wort-Sprint abgebrochen' : 'Wort-Sprint geschafft! 🔤',
      aborted,
      hero: `<div class="wpm-hero"><div class="wpm-big"><b>${wpm}</b><span>WPM</span><small>Wörter pro Minute</small></div>
        <div class="wpm-rows">
          <div><span>Anschläge</span><b><i class="ok">${ok}</i> | <i class="bad">${bad}</i></b></div>
          <div><span>Genauigkeit</span><b>${Genau.text(acc)}</b></div>
          <div><span>Richtige Wörter</span><b class="ok">${okW}</b></div>
          <div><span>Falsche Wörter</span><b class="bad">${badW}</b></div>
          ${best ? `<div><span>Dein Rekord</span><b>${Math.max(best, wpm)} WPM</b></div>` : ''}
        </div></div>`,
      stats: [['Wörter/Min (WPM)', wpm, 'wpm'], ['Anschläge/Min', Math.round(ok / min), 'apm'], ['Genauigkeit', Genau.text(acc), 'acc'],
        ['Richtige Wörter', okW], ['Falsche Wörter', badW], ['Anschläge richtig | falsch', `${ok} | ${bad}`], ['Verbesserungen (⌫)', s.corrections]],
      metrics: { wpm, apm: Math.round(ok / min), acc },
      extra: { keys: ok, words: okW, wrong: badW },
      problems: Results.problemList(s.problems),
      settings: cfg.summary.concat([['Wertung', '1 Wort = 5 Anschläge (wie bei Tipp-Tests üblich), Leerzeichen zählen mit'],
        ['Falsche Wörter', wrong || 'keine 🎉']]),
      seconds: sec,
      again: () => start()
    });
  }

  App.onLeave('words', () => { clearInterval(timerId); });
})();
