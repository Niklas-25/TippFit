// =====================================================================
// TEMPO-TEST
// Fester Zeitraum, Sätze abtippen. Fehler werden rot markiert.
// Die Rücktaste (Korrektur) kann erlaubt oder verboten werden.
// =====================================================================

(() => {
  let keyboard;
  let cfg = null, s = null, timerId = null;
  const $ = id => document.getElementById(id);

  Games.register('speed', {
    title: 'Tempo-Test', icon: '⏱️', usesKeys: false,
    lead: 'Tippe den Text so schnell und genau wie möglich ab. Die Zeit startet mit dem ersten Tastendruck. ' +
          'Fehler werden rot markiert.',
    options: [
      { id: 'view', type: 'seg', label: 'Wo wird getippt?', short: 'Tippen', def: 'inline',
        choices: [['inline', '✍️ Im Text (Fehler sofort sichtbar)'], ['below', '📝 In eigener Zeile (wie Abschreiben)'], ['exam', '📄 Abschrift vom Blatt (Prüfung)']],
        note: '„In eigener Zeile“: Oben steht der Text und läuft Zeile für Zeile mit, getippt wird darunter. Fehler sieht und hört man erst in der Auswertung. ' +
          '„Abschrift vom Blatt“: Der Text steht nur auf dem ausgedruckten Blatt, am Bildschirm gibt es nur das Schreibfeld. Ohne Tastatur und Finger-Hinweis. Die Auswertung zeigt die Fehler mit Korrekturzeichen und die Fehlerquote – für Tipp-Tests und Prüfungen.' },
      { id: 'text', type: 'select', label: 'Text', def: 'random', choices: textChoices, summary: false, showIf: st => st.view !== 'exam',
        note: 'Die Texte sind nach Schwierigkeit sortiert: 🟢 leicht, 🟡 mittel, 🟠 schwer, 🔴 extrem schwer. Neue Texte schaltest du mit jedem geschafften Tempo-Test frei. Ist ein Text fertig, geht es nahtlos mit einem Text derselben Stufe weiter.' },
      { id: 'examText', type: 'select', label: 'Text zum Abschreiben (muss gewählt werden)', def: '', choices: examChoices, summary: false, showIf: st => st.view === 'exam',
        note: 'Alle schreiben denselben Text vom Blatt ab. Wer vor dem Ende fertig ist, fängt wieder von vorne an.' },
      { id: 'examPrint', type: 'button', label: '🖨️ Blatt zum Abschreiben drucken (PDF)', title: 'Vorlage für die Schülerinnen und Schüler', showIf: st => st.view === 'exam',
        fn: st => printExam(st) },
      { id: 'duration', type: 'seg', label: 'Dauer', def: '60',
        choices: [['30', '30 s'], ['60', '1 min'], ['120', '2 min'], ['300', '5 min'], ['600', '10 min'], ['custom', '✏️ eigene']] },
      { id: 'customMin', type: 'number', label: 'Eigene Zeit in Minuten (0,5 bis 60)', short: 'Eigene Zeit', unit: 'min',
        def: 3, min: 0.5, max: 60, step: 0.5, showIf: st => st.duration === 'custom' },
      { id: 'context', type: 'seg', label: 'Wie viele fertige Zeilen bleiben zum Nachlesen stehen?', short: 'Zeilen zum Nachlesen', def: '1',
        choices: [['0', 'keine'], ['1', '1 Zeile'], ['2', '2 Zeilen']], showIf: st => st.view === 'below' },
      { id: 'backspace', type: 'seg', label: 'Korrekturtaste (Rücktaste ⌫)', short: 'Rücktaste', def: 'forbidden',
        choices: [['forbidden', '🚫 verboten'], ['allowed', '✅ erlaubt']],
        note: 'Verboten: Fehler bleiben stehen, man tippt weiter. Erlaubt: Fehler dürfen korrigiert werden – das kostet Zeit. „In eigener Zeile“ kannst du dafür auch in deine Zeile klicken oder mit ← → zur Fehlerstelle springen.' },
      { id: 'capitals', type: 'check', label: 'Großbuchstaben und Satzzeichen (?, !, :)', short: 'Großbuchstaben', def: true },
      { id: 'kb', type: 'check', label: 'Bildschirm-Tastatur zeigen', short: 'Tastatur-Hilfe', def: false, showIf: st => st.view !== 'exam' },
      { id: 'finger', type: 'check', label: 'Finger-Hinweis zeigen', short: 'Finger-Hinweis', def: false, showIf: st => st.view !== 'exam' }
    ],
    noHint: st => st.view === 'exam',
    start
  });

  // ---------- Abschrift-Prüfung ----------
  function examChoices() {
    const own = CustomTexts.list();
    const out = [['', '– bitte einen Text wählen –']];
    if (own.length) { out.push(['group', '✏️ Eigene Texte']); own.forEach(t => out.push([t.id, '✏️ ' + t.title])); }
    tierGroups(out, t => ` (${t.text.length} Zeichen)`);
    const locked = TEXTS.filter(t => !isUnlocked(t));
    if (locked.length) { out.push(['group', '🔒 Noch gesperrt']); locked.forEach(t => out.push([t.id, '🔒 ' + t.title, true])); }
    return out;
  }
  function examTextOf(st) {
    const t = allTexts().find(x => x.id === st.examText && isUnlocked(x));
    return t || null;
  }
  function needText() {
    App.modal('<h2>📄 Bitte zuerst einen Text wählen</h2><p>Bei der Abschrift vom Blatt muss ein Text ausgewählt werden – genau dieser Text steht auf dem ausgedruckten Blatt. Eine zufällige Auswahl gibt es hier nicht.</p>',
      [{ label: 'OK', cls: 'primary', fn: () => App.show('setup') }]);
  }
  function printExam(st) {
    const t = examTextOf(st);
    if (!t) { needText(); return; }
    PDF.examSheet({ title: t.title, source: t.source || '', text: Exam.prepare(t.text, st.capitals !== false) });
  }

  // ---------- Texte und Freischaltung ----------
  function testsDone() { return History.forMode('speed').length; }
  function isUnlocked(t) { return testsDone() >= t.unlock; }

  const dot = t => TEXT_TIERS[textTier(t)].split(' ')[0];
  // freigeschaltete Texte nach Stufe gruppiert
  function tierGroups(out, extra = () => '') {
    const free = TEXTS.filter(isUnlocked);
    [1, 2, 3, 4].forEach(k => {
      const g = free.filter(t => textTier(t) === k);
      if (!g.length) return;
      out.push(['group', TEXT_TIERS[k].replace(/^(\S+) (.)/, (m, d, c) => d + ' ' + c.toUpperCase())]);
      g.forEach(t => out.push([t.id, `${dot(t)} ${t.title}${extra(t)}`]));
    });
  }
  function textChoices() {
    const done = testsDone();
    const free = TEXTS.filter(isUnlocked).length;
    const own = CustomTexts.list();
    const pool = allTexts().filter(isUnlocked);
    const out = [['random', `🎲 Zufälliger Text, alle Stufen (${free} von ${TEXTS.length} freigeschaltet${own.length ? ' + ' + own.length + ' eigene' : ''})`]];
    [1, 2, 3, 4].forEach(k => {
      const n = pool.filter(t => textTier(t) === k).length;
      if (n) out.push(['random-' + k, `🎲 Zufällig: nur ${TEXT_TIERS[k]} (${n})`]);
    });
    if (own.length) {
      out.push(['group', '✏️ Eigene Texte']);
      own.forEach(t => out.push([t.id, `✏️ ${dot(t)} ${t.title}`]));
    }
    tierGroups(out);
    const locked = TEXTS.filter(t => !isUnlocked(t)).sort((a, b) => a.unlock - b.unlock);
    if (locked.length) {
      out.push(['group', '🔒 Noch gesperrt']);
      locked.forEach(t => out.push([t.id, `🔒 ${dot(t)} ${t.title} – noch ${t.unlock - done} Tempo-Test${t.unlock - done === 1 ? '' : 's'}`, true]));
    }
    return out;
  }

  // Textvorrat: Die Texte kommen einzeln, nahtlos hintereinander. Geladen wird immer nur einer im Voraus
  // (wer Text 1 tippt, hat Text 2 schon da; bei Text 2 kommt Text 3 dazu) – das schont schwache Rechner.
  function textFeed(duration, capitals, firstId) {
    const first = allTexts().find(t => t.id === firstId);
    // weiter mit Texten derselben Stufe (wenn es davon mindestens 2 gibt)
    let pool = allTexts().filter(isUnlocked);
    const same = pool.filter(t => textTier(t) === textTier(first));
    if (same.length >= 2) pool = same;
    let bag = shuffle(pool.filter(t => t !== first)), last = null, chars = 0;
    // v2.3: lange Texte bei kurzer Testzeit als Auszug aus ganzen Abschnitten (nie mitten im Satz,
    // nie mit dem Schluss-Abschnitt beginnend). Geschichten beginnen immer am Anfang.
    const excerpt = t => {
      const want = Math.max(600, duration * 14 - chars);
      if (!t.parts || t.text.length <= want * 1.3) return { body: t.text, cut: false };
      const n = t.parts.length;
      const from = t.story ? 0 : Math.floor(Math.random() * Math.max(1, n - 1));
      let body = '';
      for (let i = from; i < n && body.length < want; i++) body += (body ? ' ' : '') + t.parts[i];
      return { body, cut: body.length < t.text.length };
    };
    return () => {
      if (last && !bag.length) {   // alle dran gewesen: neu mischen, aber nicht zweimal derselbe hintereinander
        bag = shuffle(pool);
        if (bag.length > 1 && bag[0] === last) bag.push(bag.shift());
      }
      const t = last ? bag.shift() : first, ex = excerpt(t);
      last = t; chars += ex.body.length + 1;
      return { body: Exam.prepare(ex.body, capitals), title: t.title + (ex.cut ? ' (Auszug)' : ''), id: t.id, source: t.source || '' };
    };
  }
  // nächsten Text hinten anhängen: Zeichen, Wörter und Startposition (für die Themen-Anzeige)
  function loadNext() {
    const n = s.next(), at = s.text.length ? s.text.length + 1 : 0, add = (at ? ' ' : '') + n.body;
    s.topics.push({ at, title: n.title, id: n.id, source: n.source });
    s.text += add;
    const frag = document.createDocumentFragment();
    for (const ch of add) {
      const sp = document.createElement('span');
      sp.textContent = ch;
      frag.appendChild(sp);
      s.spans.push(sp);
    }
    $('speed-text').appendChild(frag);
    let st = at;
    n.body.split(' ').forEach(w => { s.words.push({ w, start: st, end: st + w.length }); st += w.length + 1; });
  }
  // Der letzte geladene Text ist erreicht → den nächsten laden
  function keepAhead(pos) { while (pos >= s.topics[s.topics.length - 1].at) loadNext(); }

  function start(config) {
    cfg = config || cfg;
    if (!keyboard) {
      keyboard = new ScreenKeyboard($('speed-kb'));
      $('speed-input').addEventListener('mousedown', e => { e.preventDefault(); blindClick(e); });
      $('speed-exam').addEventListener('mousedown', e => { e.preventDefault(); examClick(e); });
      $('sh-quit').addEventListener('click', () => { if (s && s.exam && s.startTime !== null && !s.done) confirmHandIn(); else if (s && s.startTime !== null && App.current() === 'speed') finish(true); else App.show('home'); });
    }
    const duration = cfg.duration === 'custom'
      ? Math.round(Math.min(60, Math.max(0.5, parseFloat(cfg.customMin) || 3)) * 60)
      : parseInt(cfg.duration, 10);
    const exam = cfg.view === 'exam';
    if (exam) {
      const t = examTextOf(cfg);
      if (!t) { needText(); return; }
      return startExam(t, duration);
    }
    const chosen = cfg.text && !/^random/.test(cfg.text) && allTexts().some(t => t.id === cfg.text && isUnlocked(t)) ? cfg.text : null;
    const wantTier = /^random-[1-4]$/.test(cfg.text || '') ? +cfg.text.slice(-1) : 0;
    let rpool = allTexts().filter(isUnlocked);
    if (wantTier && rpool.some(t => textTier(t) === wantTier)) rpool = rpool.filter(t => textTier(t) === wantTier);
    s = {
      duration, text: '', topics: [], spans: [], words: [], next: textFeed(duration, cfg.capitals, chosen || shuffle(rpool)[0].id), chosen, readyAt: performance.now() + 300, pos: 0, typed: [], typedChar: [], fixedAt: [],
      keystrokes: 0, wrongStrokes: 0, backspaces: 0, corrected: 0,
      problems: {}, startTime: null, pausedAt: null,
      blind: cfg.view === 'below', ctx: parseInt(cfg.context, 10) || 0, buf: '', cur: 0, minCur: 0
    };
    const box = $('speed-text');
    box.innerHTML = ''; box.style.height = '';
    box.scrollTop = 0;
    loadNext();
    keepAhead(0);
    App.show('speed');
    $('screen-speed').classList.remove('exam');
    $('sh-quit').textContent = '✖ Abbrechen (Esc)';
    $('screen-speed').classList.toggle('blind', s.blind);
    $('speed-input').classList.toggle('hidden', !s.blind);
    if (s.blind) setupBlind(); else s.spans[0].className = 'current';
    $('speed-kb').classList.toggle('hidden', !cfg.kb);
    $('speed-finger').classList.toggle('hidden', !cfg.finger);
    $('speed-wait').classList.remove('hidden');
    $('sh-time').textContent = duration;
    $('sh-apm').textContent = 0;
    $('sh-errors').textContent = s.blind ? 'am Ende' : 0;
    $('sh-topic').textContent = s.topics[0].title;
    $('sh-bs-label').innerHTML = cfg.backspace === 'allowed' ? '⌫ Korrektur <b>erlaubt</b>' : '⌫ Korrektur <b>verboten</b>';
    showNext();
    App.setKeyHandler(onKey);
  }

  // Abschrift vom Blatt: kein Text am Bildschirm, nur das Schreibfeld. Tastatur und Finger-Hinweis immer aus.
  function startExam(t, duration) {
    const text = Exam.prepare(t.text, cfg.capitals !== false);
    s = {
      exam: true, examText: t, duration, text, topics: [{ at: 0, title: t.title, id: t.id, source: t.source || '' }], chosen: t.id,
      readyAt: performance.now() + 300, buf: '', cur: 0, keystrokes: 0, backspaces: 0, problems: {}, startTime: null, pausedAt: null
    };
    App.show('speed');
    const scr = $('screen-speed');
    scr.classList.remove('blind'); scr.classList.add('exam');
    $('speed-input').classList.add('hidden');
    $('speed-kb').classList.add('hidden');
    $('speed-finger').classList.add('hidden');
    $('speed-wait').classList.remove('hidden');
    $('speed-text').innerHTML = '';
    $('sh-time').textContent = duration;
    $('sh-apm').textContent = 0;
    $('sh-errors').textContent = 'am Ende';
    $('sh-topic').textContent = t.title;
    $('sh-quit').textContent = '✅ Abgeben';
    $('sh-bs-label').innerHTML = cfg.backspace === 'allowed' ? '⌫ Korrektur <b>erlaubt</b>' : '⌫ Korrektur <b>verboten</b>';
    renderExam();
    App.setKeyHandler(onKey);
  }
  // Abgeben vor Ablauf der Zeit nur mit Rückfrage (damit ein versehentliches Esc nichts beendet)
  function confirmHandIn() {
    if (s.asking) return;
    s.asking = true;
    App.modal('<h2>📄 Abschrift abgeben?</h2><p>Die Zeit läuft weiter. Nach dem Abgeben kannst du nicht mehr weiterschreiben.</p>',
      [{ label: 'Weiterschreiben', cls: 'secondary', esc: true, fn: () => { s.asking = false; if (!s.done) App.setKeyHandler(onKey); } },
       { label: '✅ Jetzt abgeben', cls: 'primary', fn: () => { s.asking = false; if (!s.done) finish(true); } }]);
  }
  function renderExam() {
    const box = $('speed-exam');
    const b = s.buf, c = Math.min(s.cur, b.length);
    // jedes Zeichen einzeln, damit man (wenn Korrektur erlaubt ist) mit der Maus an eine Stelle klicken kann
    const ch = i => `<span data-i="${i}">${escapeHTML(b[i])}</span>`;
    const d = s.drawn, atEnd = c === b.length;
    s.drawn = { n: b.length, atEnd };
    if (d && d.atEnd && atEnd && d.n && b.length && Math.abs(d.n - b.length) === 1) {
      // Normalfall: hinten ein Zeichen mehr oder weniger – nur dieses ändern (bleibt auch bei langen Prüfungen schnell)
      const caret = box.lastElementChild;
      if (b.length > d.n) caret.insertAdjacentHTML('beforebegin', ch(b.length - 1)); else caret.previousElementSibling.remove();
    } else {
      let h = '';
      for (let i = 0; i < b.length; i++) h += (i === c ? '<span class="caret"></span>' : '') + ch(i);
      if (c >= b.length) h += '<span class="caret"></span>';
      box.innerHTML = h + (b.length ? '' : '<span class="exam-ph">Hier schreiben – die Zeit startet mit dem ersten Tastendruck. Am Zeilenende kein Enter: einfach mit der Leertaste weiterschreiben.</span>');
    }
    box.classList.toggle('editable', cfg.backspace === 'allowed' && s.startTime !== null);
    const caret = box.querySelector('.caret');
    if (caret) { const r = caret.offsetTop; if (r > box.scrollTop + box.clientHeight - 60 || r < box.scrollTop) box.scrollTop = Math.max(0, r - box.clientHeight + 80); }
  }
  // Klick in den eigenen Text setzt den Cursor dorthin (nur wenn Korrektur erlaubt ist)
  function examClick(e) {
    if (!s || !s.exam || s.done || s.startTime === null || cfg.backspace !== 'allowed') return;
    const el = e.target.closest('[data-i]');
    if (el) { const r = el.getBoundingClientRect(); s.cur = +el.dataset.i + (e.clientX > r.left + r.width / 2 ? 1 : 0); }
    else {
      // neben die Zeile geklickt: nächstes Zeichen in dieser Zeile suchen
      let best = null, bd = Infinity;
      $('speed-exam').querySelectorAll('[data-i]').forEach(sp => {
        const r = sp.getBoundingClientRect();
        if (e.clientY < r.top - 2 || e.clientY > r.bottom + 2) return;
        const d = Math.min(Math.abs(e.clientX - r.left), Math.abs(e.clientX - r.right));
        if (d < bd) { bd = d; best = { i: +sp.dataset.i, after: e.clientX > r.left + r.width / 2 }; }
      });
      s.cur = best ? best.i + (best.after ? 1 : 0) : s.buf.length;
    }
    s.cur = Math.max(0, Math.min(s.buf.length, s.cur));
    renderExam();
  }
  function examKey(key) {
    if (s.startTime !== null && performance.now() - s.startTime >= s.duration * 1000) { finish(false); return; }   // Zeit ist um
    const editOk = cfg.backspace === 'allowed';
    if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(key)) {
      if (!editOk || s.startTime === null) return;
      s.cur = key === 'ArrowLeft' ? s.cur - 1 : key === 'ArrowRight' ? s.cur + 1 : key === 'Home' ? 0 : s.buf.length;
      s.cur = Math.max(0, Math.min(s.buf.length, s.cur));
      renderExam(); return;
    }
    if (key === 'Backspace' || key === 'Delete') {
      if (!editOk) { $('sh-bs-label').animate([{ color: 'var(--danger)' }, { color: '' }], 600); return; }
      if (s.startTime === null) return;
      if (key === 'Backspace') { if (s.cur <= 0) return; s.buf = s.buf.slice(0, s.cur - 1) + s.buf.slice(s.cur); s.cur--; }
      else { if (s.cur >= s.buf.length) return; s.buf = s.buf.slice(0, s.cur) + s.buf.slice(s.cur + 1); }
      s.backspaces++; renderExam(); return;
    }
    if (key.length !== 1) return;
    if (performance.now() < s.readyAt) return;
    if (s.startTime === null) {
      s.startTime = performance.now();
      $('speed-wait').classList.add('hidden');
      timerId = setInterval(tick, 200);
    }
    const before = s.buf.slice(0, s.cur), after = s.buf.slice(s.cur);
    // In der Prüfung sind auch doppelte Leerzeichen möglich (sie zählen dann als Fehler)
    s.buf = before + key + after; s.cur++;
    s.keystrokes++;
    renderExam();
  }

  function showNext() {
    const ch = s.text[s.pos];
    if (cfg.kb) keyboard.setTarget(ch);
    if (cfg.finger) $('speed-finger').innerHTML = fingerHintHTML(ch);
  }

  onKey.nav = true;
  function onKey(key) {
    if (key === 'Escape') {
      // Abbruch: nach dem Start gibt es eine Auswertung (unter 30 s wird sie nicht gespeichert)
      if (s.exam && s.startTime !== null) { confirmHandIn(); return; }
      if (s.startTime !== null) finish(true); else App.show('home');
      return;
    }
    if (s.exam) { examKey(key); return; }
    if (s.blind) { blindKey(key); return; }
    if (key === 'Backspace') {
      if (cfg.backspace !== 'allowed') {
        $('sh-bs-label').animate([{ color: 'var(--danger)' }, { color: '' }], 600);
        Sound.error();
        return;
      }
      if (s.pos === 0 || s.startTime === null) return;
      s.backspaces++;
      s.spans[s.pos].className = '';
      s.pos--;
      if (s.typed[s.pos] === false) { s.corrected++; s.fixedAt[s.pos] = true; }
      s.typed[s.pos] = undefined;
      s.spans[s.pos].className = 'current';
      scroll();
      showNext();
      updateErrors();
      return;
    }
    if (key.length !== 1) return;
    // Tastendrücke direkt nach dem Start ignorieren (z. B. vom Klick auf „Los geht's“)
    if (performance.now() < s.readyAt) return;
    if (s.startTime === null) {
      s.startTime = performance.now();
      $('speed-wait').classList.add('hidden');
      timerId = setInterval(tick, 200);
    }
    const expected = s.text[s.pos];
    const ok = key === expected;
    KeyStats.key('speed', expected, key);
    s.keystrokes++;
    s.typed[s.pos] = ok;
    s.typedChar[s.pos] = key;
    if (!ok) {
      s.wrongStrokes++;
      s.problems[expected] = (s.problems[expected] || 0) + 1;
      Sound.error();
    }
    s.spans[s.pos].className = ok ? 'done' : 'wrong';
    if (cfg.kb) keyboard.flash(key, ok);
    s.pos++;
    keepAhead(s.pos);
    s.spans[s.pos].className = 'current';
    scroll();
    showNext();
    updateErrors();
  }

  // Die aktuelle Zeile bleibt immer die zweite sichtbare Zeile.
  // Gemessen wird mit getBoundingClientRect relativ zum ersten Zeichen – das funktioniert in allen Browsern gleich.
  function scroll() {
    const box = $('speed-text');
    const lineH = parseFloat(getComputedStyle(box).lineHeight) || 40;
    const top0 = s.spans[0].getBoundingClientRect().top;
    const cur = s.spans[s.pos].getBoundingClientRect().top;
    const lineIndex = Math.round((cur - top0) / lineH);
    box.scrollTop = Math.max(0, (lineIndex - 1) * lineH);
    const topic = s.topics.filter(t => t.at <= s.pos).pop();
    if (topic) $('sh-topic').textContent = topic.title;
  }

  function correctCount() { return s.typed.filter(x => x === true).length; }
  function updateErrors() { $('sh-errors').textContent = s.typed.filter(x => x === false).length; }

  function tick() {
    if (s.pausedAt !== null) return;
    const elapsed = (performance.now() - s.startTime) / 1000;
    const left = Math.max(0, s.duration - elapsed);
    $('sh-time').textContent = Math.ceil(left);
    $('sh-apm').textContent = Math.round((s.blind || s.exam ? s.buf.length : correctCount()) / Math.max(elapsed, 1) * 60);
    if (left <= 0) finish(false);
  }

  // ---------- Modus „In eigener Zeile“ (Abschreiben) ----------
  // Getippt wird frei in eine eigene Zeile. Wo man im Text ist, zählt TippFit über die Wörter
  // (Leerzeichen). Ausgewertet wird am Ende Wort für Wort – ein vergessener Buchstabe
  // verschiebt also nicht den ganzen restlichen Text.
  function setupBlind() {
    const box = $('speed-text');
    s.lineH = parseFloat(getComputedStyle(box).lineHeight) || 40;
    box.style.height = `calc(${(s.ctx + 2) * s.lineH}px + 40px)`;
    s.markFrom = -1;
    renderBlind();
    // Schrift kann später fertig laden (anderer Zeilenumbruch) – dann neu ausrichten
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (s && s.blind && !s.done) { s.markFrom = -1; renderBlind(); } });
  }
  // Welches Textwort gehört zu welchem getippten Wort? (Wird nach jedem fertigen Wort neu
  // abgeglichen – ein ausgelassenes oder doppeltes Wort bringt die Anzeige nicht durcheinander.)
  function blindState() {
    const parts = s.buf.split(' ');
    const map = [];
    let j = -1;
    for (let i = 0; i < parts.length - 1; i++) {
      let best = j + 1, bestCost = Infinity;
      for (let c = j + 1; c <= Math.min(s.words.length - 1, j + 3); c++) {
        const w = s.words[c].w, a = parts[i];
        const cost = (a === w ? 0 : lev(a, w) / Math.max(a.length, w.length, 1)) + (c - j - 1) * 0.6;
        if (cost < bestCost) { bestCost = cost; best = c; }
      }
      if (bestCost > 0.9) best = j + 1;
      j = Math.min(best, s.words.length - 1);
      map.push(j);
    }
    map.push(Math.min(j + 1, s.words.length - 1));
    return { parts, k: map[map.length - 1], map };
  }
  // Zeilen werden immer frisch aus der Lage der Zeichen bestimmt (passt auch nach Größenänderung)
  const lineTop = i => s.spans[Math.min(i, s.spans.length - 1)].offsetTop;
  function renderBlind() {
    const { parts, k } = blindState();
    const w = s.words[k];
    keepAhead(w.start);
    const top0 = lineTop(0), lh = s.lineH;
    const lineNo = i => Math.round((lineTop(i) - top0) / lh);
    const curLine = lineNo(w.start);
    const box = $('speed-text');
    box.scrollTop = Math.max(0, (curLine - s.ctx) * lh);
    // Anfang und Ende der aktuellen Zeile suchen
    let from = w.start, to = w.start;
    const ct = lineTop(w.start);
    while (from > 0 && lineTop(from - 1) === ct) from--;
    while (to < s.spans.length - 1 && lineTop(to + 1) === ct) to++;
    if (s.markFrom !== from) {
      if (s.markFrom >= 0) for (let i = Math.max(0, s.markFrom - 400); i <= Math.min(s.spans.length - 1, s.markTo + 400); i++) s.spans[i].className = i < from ? 'past-line' : '';
      for (let i = Math.max(0, from - 400); i < from; i++) s.spans[i].className = 'past-line';
      for (let i = from; i <= to; i++) s.spans[i].className = 'cur-line';
      s.markFrom = from; s.markTo = to;
    }
    const topic = s.topics.filter(t => t.at <= w.start).pop();
    if (topic) $('sh-topic').textContent = topic.title;
    // untere Zeile(n): was man selbst getippt hat – ohne Rot, ohne Fehler-Ton
    const first = Math.max(0, curLine - s.ctx);
    const rows = [];
    for (let L = first; L <= curLine; L++) rows.push(null);
    const { map } = blindState();
    const pStart = []; { let o = 0; parts.forEach(p => { pStart.push(o); o += p.length + 1; }); }
    for (let i = parts.length - 1; i >= 0; i--) {
      const L = lineNo(s.words[map[i]].start);
      if (L < first) break;
      const r = rows[L - first];
      if (L - first < rows.length) rows[L - first] = r ? [pStart[i], r[1]] : [pStart[i], pStart[i] + parts[i].length];
    }
    // Zeilen als einzelne Zeichen – so kann man mit Maus oder Pfeiltasten an jede Stelle springen
    const cur = s.cur;
    s.minCur = (rows.find(r => r) || [s.buf.length])[0];
    $('speed-input').innerHTML = rows.map((r, ri) => {
      const last = ri === rows.length - 1;
      if (!r) return `<div class="in-row${last ? ' cur' : ''}">${last && cur === s.buf.length ? '<span class="caret"></span>' : ''}&nbsp;</div>`;
      const end = last ? s.buf.length : r[1];
      let h = '';
      for (let i = r[0]; i < end; i++) h += (i === cur ? '<span class="caret"></span>' : '') + `<span data-i="${i}">${s.buf[i] === ' ' ? ' ' : escapeHTML(s.buf[i])}</span>`;
      if (cur === end && (last || cur < s.buf.length)) h += '<span class="caret"></span>';
      return `<div class="in-row${last ? ' cur' : ''}" data-end="${end}">${h}</div>`;
    }).join('');
    const pos = w.start + Math.min(parts[parts.length - 1].length, w.w.length);
    if (cfg.kb) keyboard.setTarget(s.text[pos]);
    if (cfg.finger) $('speed-finger').innerHTML = fingerHintHTML(s.text[pos] || ' ');
  }
  // „Richtig verbessert“: Stelle im Text merken, an der ein falsches Zeichen gelöscht wird (d = Platz im getippten Text)
  // oder an der ein fehlendes Zeichen nachgetragen wird (add). Gezählt wird am Ende, wenn dort das Richtige steht.
  function noteFix(d, add) {
    if (!add && s.buf[d] === ' ') return;
    const p = s.buf.slice(0, d).split(' ').length - 1;
    const x = d - (d ? s.buf.lastIndexOf(' ', d - 1) + 1 : 0);
    const { parts, map } = blindState(), t = s.words[map[p]];
    if (add ? add === t.w[x] && parts[p][x] !== add : s.buf[d] !== t.w[x]) s.fixedAt[t.start + Math.min(x, t.w.length)] = true;
  }
  function blindKey(key) {
    if (s.cur === undefined || s.cur > s.buf.length) s.cur = s.buf.length;
    const editOk = cfg.backspace === 'allowed';
    if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(key)) {
      if (!editOk || s.startTime === null) return;
      const n = s.buf.length;
      s.cur = key === 'ArrowLeft' ? s.cur - 1 : key === 'ArrowRight' ? s.cur + 1 : key === 'Home' ? s.minCur : n;
      s.cur = Math.max(s.minCur || 0, Math.min(n, s.cur));
      renderBlind();
      return;
    }
    if (key === 'Backspace' || key === 'Delete') {
      if (!editOk) { $('sh-bs-label').animate([{ color: 'var(--danger)' }, { color: '' }], 600); return; }
      if (!s.buf.length || s.startTime === null) return;
      if (key === 'Backspace') { if (s.cur <= (s.minCur || 0)) return; noteFix(s.cur - 1); s.buf = s.buf.slice(0, s.cur - 1) + s.buf.slice(s.cur); s.cur--; }
      else { if (s.cur >= s.buf.length) return; noteFix(s.cur); s.buf = s.buf.slice(0, s.cur) + s.buf.slice(s.cur + 1); }
      s.backspaces++;
      renderBlind();
      return;
    }
    if (key.length !== 1) return;
    if (performance.now() < s.readyAt) return;
    if (s.startTime === null) {
      s.startTime = performance.now();
      $('speed-wait').classList.add('hidden');
      timerId = setInterval(tick, 200);
    }
    const atEnd = s.cur >= s.buf.length;
    const before = s.buf.slice(0, s.cur), after = s.buf.slice(s.cur);
    if (key === ' ' && (before === '' || before.endsWith(' ') || after.startsWith(' '))) return;   // doppelte Leerzeichen ignorieren
    if (!atEnd && key !== ' ') noteFix(s.cur, key);
    s.buf = before + key + after; s.cur++;
    s.keystrokes++;
    if (cfg.kb) keyboard.flash(key, true);
    renderBlind();
  }
  // Klick in die eigene Zeile setzt den Cursor dorthin
  function blindClick(e) {
    if (!s || !s.blind || s.done || s.startTime === null || cfg.backspace !== 'allowed') return;
    const ch = e.target.closest('[data-i]');
    if (ch) { const r = ch.getBoundingClientRect(); s.cur = +ch.dataset.i + (e.clientX > r.left + r.width / 2 ? 1 : 0); }
    else { const row = e.target.closest('[data-end]'); s.cur = row ? +row.dataset.end : s.buf.length; }
    s.cur = Math.max(s.minCur || 0, Math.min(s.buf.length, s.cur));
    renderBlind();
  }

  // Zeichen-Abstand (Levenshtein) zweier Wörter
  function lev(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }
  // Getippte Wörter den Textwörtern zuordnen (fehlende/zusätzliche Wörter werden erkannt)
  function blindEvaluate() {
    const typed = s.buf.split(' ').filter((w, i, arr) => w.length || i < arr.length - 1);
    if (typed.length && typed[typed.length - 1] === '') typed.pop();
    const src = s.words.slice(0, Math.min(s.words.length, typed.length + 3)).map(w => w.w);
    const n = typed.length, m = src.length;
    const cost = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
    const how = Array.from({ length: n + 1 }, () => new Int8Array(m + 1));
    for (let j = 1; j <= m; j++) { cost[0][j] = j; how[0][j] = 2; }
    for (let i = 1; i <= n; i++) { cost[i][0] = i; how[i][0] = 1; }
    for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
      const a = typed[i - 1], b = src[j - 1];
      const sub = a === b ? 0 : Math.min(1.5, lev(a, b) / Math.max(a.length, b.length, 1) * 1.6);
      let c = cost[i - 1][j - 1] + sub, h = 0;
      if (cost[i - 1][j] + 1 < c) { c = cost[i - 1][j] + 1; h = 1; }   // zusätzliches Wort
      if (cost[i][j - 1] + 1 < c) { c = cost[i][j - 1] + 1; h = 2; }   // Wort ausgelassen
      cost[i][j] = c; how[i][j] = h;
    }
    // Das letzte (evtl. unfertige) Wort darf am Ende stehen: bestes Ende im Text suchen
    let bj = 0;
    for (let j = 0; j <= m; j++) if (cost[n][j] < cost[n][bj] || (cost[n][j] === cost[n][bj] && j > bj)) bj = j;
    const pairs = [];
    let i = n, j = bj;
    while (i > 0 || j > 0) {
      const h = i > 0 && j > 0 ? how[i][j] : (i > 0 ? 1 : 2);
      if (h === 0) { pairs.push([typed[i - 1], src[j - 1]]); i--; j--; }
      else if (h === 1) { pairs.push([typed[i - 1], null]); i--; }
      else { pairs.push([null, src[j - 1]]); j--; }
    }
    pairs.reverse();
    let correct = 0, errors = 0, wi = -1;
    const log = [];
    const last = pairs.length - 1;
    const right = (ch, at) => { const f = s.fixedAt[at]; if (f) s.corrected++; log.push([ch, f ? 'fixed' : 'ok', ch]); };
    pairs.forEach(([a, b], k) => {
      const sep = k < last;
      if (b !== null) wi++;
      const at = wi >= 0 ? s.words[wi].start : 0;
      if (a !== null && b !== null) {
        const partial = k === last && b.startsWith(a);   // letztes Wort noch nicht fertig
        const e = partial ? 0 : lev(a, b);
        correct += Math.max(0, Math.max(a.length, b.length) - e); errors += e;
        [...a].forEach((ch, x) => { if (ch === b[x]) right(ch, at + x); else { log.push([ch, 'wrong', b[x] || '~']); s.problems[b[x] || ch] = (s.problems[b[x] || ch] || 0) + 1; } });
        if (!partial) for (let x = a.length; x < b.length; x++) log.push(['_', 'wrong', b[x]]);
      } else if (a !== null) {
        errors += a.length; [...a].forEach(ch => log.push([ch, 'wrong', '~']));
      } else {
        errors += b.length; [...b].forEach(ch => log.push(['_', 'wrong', ch]));
      }
      if (sep) { right(' ', b !== null ? s.words[wi].end : -1); correct++; }
    });
    return { correct, errors, log, words: pairs.filter(p => p[0] !== null && p[1] !== null && p[0] === p[1]).length, total: pairs.length };
  }

  // Pause (z. B. beim Klick oben ins Menü): Zeit anhalten
  const examRunning = () => !!(s && s.exam && s.startTime !== null && !s.done && App.current() === 'speed');
  App.registerPause('speed', {
    // In der Prüfung gibt es keine Pause: Ein Klick ins Menü fragt nur, ob abgegeben werden soll. Die Zeit läuft weiter.
    leave() { if (!examRunning()) return false; confirmHandIn(); return true; },
    pause() { if (s && s.startTime !== null && s.pausedAt === null) s.pausedAt = performance.now(); },
    resume() { if (s && s.pausedAt !== null) { s.startTime += performance.now() - s.pausedAt; s.pausedAt = null; } }
  });

  // Prüfung läuft: Der Browser fragt nach, bevor der Tab geschlossen oder neu geladen wird
  window.addEventListener('beforeunload', e => { if (examRunning()) { e.preventDefault(); e.returnValue = ''; } });

  // Was wurde getippt? ok = gleich richtig, fixed = falsch, aber verbessert, wrong = bis zum Ende falsch
  function typedLog() {
    const out = [];
    for (let i = 0; i < s.pos; i++) {
      if (s.typed[i] === undefined) continue;
      const st = s.typed[i] === false ? 'wrong' : (s.fixedAt[i] ? 'fixed' : 'ok');
      out.push([st === 'wrong' ? s.typedChar[i] : s.text[i], st, s.text[i]]);
    }
    return out;
  }

  // letzte Runde mit demselben (ersten) Text
  function previousRun(textId) {
    const list = History.forMode('speed').filter(r => r.extra && r.extra.textId === textId);
    return list.length ? list[list.length - 1] : null;
  }

  function signed(n) { return (n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(n); }

  function finish(aborted) {
    if (s.done) return;
    s.done = true;
    clearInterval(timerId);
    if (App.isModalOpen()) App.closeModal();   // z. B. „Abschrift abgeben?“ ist offen, wenn die Zeit abläuft
    App.setKeyHandler(null);
    if (s.exam) { finishExam(aborted); return; }
    const elapsed = Math.min(s.duration, (performance.now() - s.startTime) / 1000);
    const minutes = Math.max(elapsed, 1) / 60;
    let correct, remaining, acc, blindLog = null;
    if (s.blind) {
      const ev = blindEvaluate();
      correct = ev.correct; remaining = ev.errors; s.wrongStrokes = ev.errors; blindLog = ev.log;
      acc = correct + ev.errors ? Math.round((correct / (correct + ev.errors)) * 100) : 0;
      s.pos = s.words[Math.min(s.words.length - 1, s.buf.split(' ').length - 1)].start + 1;
    } else {
      correct = correctCount();
      remaining = s.typed.filter(x => x === false).length;
      acc = s.keystrokes ? Math.round(((s.keystrokes - s.wrongStrokes) / s.keystrokes) * 100) : 0;
    }
    const apm = Math.round(correct / minutes);
    const allowed = cfg.backspace === 'allowed';
    const first = s.topics[0];
    const typedTopics = s.topics.filter(t => t.at < s.pos).map(t => t.title);
    const prev = previousRun(first.id);

    const stats = s.blind ? [
      ['Anschläge/Min', apm, 'apm'], ['Wörter/Min (ca.)', Math.round(apm / 5)], ['Genauigkeit', acc + ' %', 'acc'],
      ['Fehler (Zeichen)', remaining]
    ] : [
      ['Anschläge/Min', apm, 'apm'], ['Wörter/Min (ca.)', Math.round(apm / 5)], ['Genauigkeit', acc + ' %', 'acc'],
      ['Fehler im Text am Ende', remaining], ['Tippfehler insgesamt', s.wrongStrokes]
    ];
    if (allowed) stats.push(['Richtig verbessert', s.corrected]);
    if (prev) stats.push(['Anschläge/Min seit letztem Mal', signed(apm - prev.metrics.apm)]);

    const settings = cfg.summary.filter(([k]) => k !== 'Eigene Zeit')
      .map(([k, v]) => k === 'Dauer' && cfg.duration === 'custom' ? [k, 'eigene: ' + Results.formatDuration(s.duration)] : [k, v]);
    settings.unshift(['Text', (s.chosen ? 'ausgewählt: ' : 'zufällig: ') + typedTopics.join(', ')]);
    const sources = [...new Set(s.topics.filter(t => t.at < s.pos && t.source).map(t => `„${t.title}“: ${t.source}`))];
    if (sources.length) settings.splice(1, 0, ['Quelle', sources.join(' · ')]);
    if (s.blind) settings.push(['Tippen', `in eigener Zeile (Abschreiben), ${s.ctx} Zeile${s.ctx === 1 ? '' : 'n'} zum Nachlesen – Fehler werden Wort für Wort gezählt`]);
    if (allowed) settings.push(['Rücktaste benutzt', s.backspaces + '×']);
    if (prev) {
      const d = new Date(prev.date).toLocaleDateString('de-DE');
      settings.push(['Vergleich', `„${first.title}“ am ${d}: ${prev.metrics.apm} Anschl./Min, ${prev.metrics.acc} % – ` +
        `heute ${signed(apm - prev.metrics.apm)} Anschl./Min, ${signed(acc - prev.metrics.acc)} %-Punkte`]);
    } else {
      settings.push(['Vergleich', `erstes Mal mit „${first.title}“`]);
    }
    Results.show({
      mode: 'speed',
      title: aborted ? 'Tempo-Test abgebrochen' : 'Tempo-Test geschafft! ⏱️',
      aborted,
      stats,
      metrics: { apm, acc },
      extra: { keys: correct, textId: first.id, chosen: !!s.chosen, remaining },
      problems: Results.problemList(s.problems),
      settings,
      seconds: elapsed,
      typedLog: blindLog || typedLog(),
      again: () => start()
    });
  }

  function finishExam(aborted) {
    const elapsed = s.startTime === null ? 0 : Math.min(s.duration, (performance.now() - s.startTime) / 1000);
    const ev = Exam.evaluate(s.buf, s.text);
    const fqv = Exam.quote(ev);
    // Problem-Tasten aus den Fehlern (falsche und fehlende Zeichen)
    ev.tokens.forEach(t => { if (t.k === 'w') t.parts.forEach(p => { if (p.t === 'sub' || p.t === 'mis') [...p.c].forEach(ch => { if (ch !== ' ') s.problems[ch] = (s.problems[ch] || 0) + 1; }); }); });
    const minutes = Math.max(elapsed, 1) / 60;
    const apm = Math.round(ev.correctChars / minutes);
    const acc = ev.strokes ? Math.max(0, Math.round(100 - fqv)) : 0;
    const fq = fqv.toFixed(2).replace('.', ',');
    // für die Tasten-Datenbank: Verwechslungen aus der Abschrift (gleich lange Ersetzungen)
    ev.tokens.forEach(t => { if (t.k === 'w') t.parts.forEach(p => {
      if (p.t === 'ok') KeyStats.hits('exam', p.s);
      else if (p.t === 'sub' && p.s && p.c && p.s.length === p.c.length) [...p.c].forEach((c, i) => KeyStats.confusion('exam', c, p.s[i]));
    }); });
    // „Abgeben“ vor Ablauf der Zeit ist kein Abbruch
    const handedIn = aborted && elapsed >= 10;
    const tl = s.examText.title;
    // Keine Note und keine Bewertung – nur Anschläge, Fehler und Fehlerquote
    const stats = [];
    const settings = [
      ['Text', `„${tl}“ (Abschrift vom Blatt)` + (ev.rounds > 1.02 ? ` – ${ev.rounds.toFixed(1).replace('.', ',')}× geschrieben` : '')],
      ...(s.examText.source ? [['Quelle', s.examText.source]] : []),
      ['Dauer', Results.formatDuration(s.duration) + (elapsed < s.duration - 1 ? `, abgegeben nach ${Results.formatDuration(Math.round(elapsed))}` : '')],
      ['Rücktaste', cfg.backspace === 'allowed' ? `erlaubt (${s.backspaces}× benutzt)` : 'verboten'],
      ['Großbuchstaben', cfg.capitals !== false ? 'ja' : 'nein'],
      ['Hilfen', 'Tastatur und Finger-Hinweis aus (Prüfung)'],
      ['Fehler', 'jedes falsche, fehlende oder überzählige Zeichen 1 Fehler, zwei vertauschte Buchstaben 1 Fehler'],
      ['Folgefehler', 'zählen nicht: Auslassungen und Wiederholungen (auch ganze Zeilen) sind je 1 Fehler'],
      ['Fehlerquote', 'Fehler × 100 : Anschläge']
    ];
    const hero = `<div class="exam-hero"><div class="exam-facts three"><div><b>${ev.strokes}</b><small>Anschläge</small></div><div><b>${ev.errors}</b><small>Fehler</small></div>` +
      `<div><b>${fq} %</b><small>Fehlerquote</small></div></div></div>`;
    const review = { tokens: ev.tokens, typed: s.buf, src: s.text };
    Results.show({
      mode: 'speed',
      title: (aborted && !handedIn) ? 'Abschrift abgebrochen' : 'Abschrift abgegeben 📄',
      detail: `Abschrift „${tl}“`,
      aborted: aborted && !handedIn,
      hero,
      stats,
      metrics: { apm, acc },
      extra: { keys: ev.correctChars, textId: s.examText.id, chosen: true, remaining: ev.errors, exam: { errors: ev.errors, strokes: ev.strokes, fq: +fqv.toFixed(2) } },
      problems: Results.problemList(s.problems),
      settings,
      seconds: elapsed,
      typedLog: review,
      review: Exam.reviewHTML(ev.tokens),
      again: () => start()
    });
  }

  App.onLeave('speed', () => { clearInterval(timerId); $('screen-speed').classList.remove('blind', 'exam'); });
})();
