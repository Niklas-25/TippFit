// =====================================================================
// TEMPO-TEST
// Fester Zeitraum, Sätze abtippen. Fehler werden rot markiert.
// Die Rücktaste (Korrektur) kann erlaubt oder verboten werden.
// Folgefehler zählen nicht: Wer einen Buchstaben auslässt oder zu viel tippt, bekommt dafür genau
// einen Fehler – die Schreibmarke rückt von selbst an die richtige Stelle (siehe „Mitlaufen“).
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
      { id: 'duration', type: 'seg', label: 'Dauer', def: '120',
        choices: [['120', '2 min'], ['180', '3 min'], ['300', '5 min'], ['600', '10 min'], ['custom', '✏️ eigene']],
        note: 'Mindestens 2 Minuten: Bei kürzeren Tests entscheidet oft der Zufall und nicht dein Können.' },
      { id: 'customMin', type: 'number', label: 'Eigene Zeit in Minuten (2 bis 60)', short: 'Eigene Zeit', unit: 'min',
        def: 4, min: 2, max: 60, step: 0.5, showIf: st => st.duration === 'custom' },
      { id: 'context', type: 'seg', label: 'Wie viele fertige Zeilen bleiben zum Nachlesen stehen?', short: 'Zeilen zum Nachlesen', def: '1',
        choices: [['0', 'keine'], ['1', '1 Zeile'], ['2', '2 Zeilen']], showIf: st => st.view === 'below' },
      { id: 'backspace', type: 'seg', label: 'Korrekturtaste (Rücktaste ⌫)', short: 'Rücktaste', def: 'forbidden',
        choices: [['forbidden', '🚫 verboten'], ['allowed', '✅ erlaubt']],
        note: 'Verboten: Fehler bleiben stehen, man tippt weiter. Erlaubt: Fehler dürfen korrigiert werden – das kostet Zeit. „In eigener Zeile“ kannst du dafür auch in deine Zeile klicken oder mit ← → zur Fehlerstelle springen.' },
      { id: 'examSize', type: 'seg', label: 'Schriftgröße im Schreibfeld', short: 'Schrift', def: 'normal', summary: false,
        choices: [['normal', 'normal'], ['gross', 'groß'], ['sehrgross', 'sehr groß']], showIf: st => st.view === 'exam' },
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
    const kids = TEXTS.filter(t => t.kids), free = TEXTS.filter(t => isUnlocked(t) && !t.kids);
    out.push(['group', '🐣 Grundschule (ganz leicht)']); kids.forEach(t => out.push([t.id, `🐣 ${t.title}${extra(t)}`]));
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
    const kid = Level.kid(), pool = allTexts().filter(isUnlocked).filter(t => !t.kids);
    const out = kid ? [['random', '🎲 Zufälliger leichter Text (Grundschule)']] : [['random', `🎲 Zufälliger Text, alle Stufen (${free} von ${TEXTS.length} freigeschaltet${own.length ? ' + ' + own.length + ' eigene' : ''})`]];
    if (!kid) out.push(['random-kids', `🐣 Zufällig: Grundschule (${TEXTS.filter(t => t.kids).length})`]);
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
    let pool = allTexts().filter(isUnlocked).filter(t => !!t.kids === !!(first && first.kids));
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
    let st = at;
    n.body.split(' ').forEach(w => { s.words.push({ w, start: st, end: st + w.length }); st += w.length + 1; });
  }
  // Der letzte geladene Text ist erreicht → den nächsten laden
  function keepAhead(pos) { while (pos >= s.topics[s.topics.length - 1].at) loadNext(); showPart(pos); }

  // ---------- Ausschnitt des Textes ----------
  // Auf der Seite steht nur ein Stück des Textes: 2.000 Zeichen vor und 2.000 hinter der Schreibmarke
  // (auf langsamen Rechnern je 700). Sonst wird das Tippen bei langen Texten träge.
  const sp = i => s.spans[i - s.base];
  function showPart(pos) {
    const box = $('speed-text'), reach = s.slow ? 700 : 2000;
    const have = s.base + s.spans.length;
    if (have < s.text.length && have < pos + reach) {
      const frag = document.createDocumentFragment();
      for (let i = have; i < Math.min(s.text.length, pos + reach + 300); i++) {
        const el = document.createElement('span'); el.textContent = s.text[i];
        frag.appendChild(el); s.spans.push(el);
      }
      box.appendChild(frag);
    }
    if (pos - s.base > reach + 300) {   // vorne ganze Zeilen entfernen, damit sich der Umbruch nicht ändert
      let n = pos - s.base - reach;
      const top = s.spans[n].offsetTop;
      while (n < s.spans.length && s.spans[n].offsetTop === top) n++;
      if (n >= pos - s.base - 200) return;
      const h = s.spans[n].offsetTop - s.spans[0].offsetTop;
      const st = box.scrollTop;
      s.spans.splice(0, n).forEach(el => el.remove());
      s.base += n;
      box.scrollTop = Math.max(0, st - h);
      if (s.markFrom >= 0) { s.markFrom = Math.max(s.base, s.markFrom); s.markTo = Math.max(s.base, s.markTo); }
    }
  }
  // Dauert die Verarbeitung der Tasten zu lange, wird der Ausschnitt kleiner
  function tempo(t0) {
    const d = performance.now() - t0;
    s.lag = (s.lag || 0) * 0.8 + d * 0.2;
    if (!s.slow && s.lag > 14) s.slow = true;
  }

  function prepareHost() {
    if (keyboard) return;
    keyboard = new ScreenKeyboard($('speed-kb'));
    $('speed-input').addEventListener('mousedown', e => { e.preventDefault(); blindClick(e); });
    $('speed-exam').addEventListener('mousedown', e => { e.preventDefault(); examClick(e); });
    $('sh-quit').addEventListener('click', () => { if (s && s.exam && s.startTime !== null && !s.done) confirmHandIn(); else if (s && s.startTime !== null && App.current() === 'speed') finish(true); else App.show('home'); });
  }

  function start(config) {
    cfg = config || cfg;
    prepareHost();
    const duration = cfg.duration === 'custom'
      ? Math.round(Math.min(60, Math.max(2, parseFloat(cfg.customMin) || 4)) * 60)
      : Math.max(120, parseInt(cfg.duration, 10) || 120);
    const exam = cfg.view === 'exam';
    if (exam) {
      const t = examTextOf(cfg);
      if (!t) { needText(); return; }
      return startExam(t, duration);
    }
    const chosen = cfg.text && !/^random/.test(cfg.text) && allTexts().some(t => t.id === cfg.text && isUnlocked(t)) ? cfg.text : null;
    const wantTier = /^random-[1-4]$/.test(cfg.text || '') ? +cfg.text.slice(-1) : 0;
    let rpool = allTexts().filter(isUnlocked).filter(t => cfg.text === 'random-kids' || Level.kid() ? t.kids || t.custom : !t.kids);
    if (!rpool.length) rpool = allTexts().filter(isUnlocked);
    if (wantTier && rpool.some(t => textTier(t) === wantTier)) rpool = rpool.filter(t => textTier(t) === wantTier);
    s = {
      duration, text: '', topics: [], spans: [], base: 0, words: [], next: textFeed(duration, cfg.capitals, chosen || shuffle(rpool)[0].id), chosen, readyAt: performance.now() + 300, pos: 0,
      hist: [], rec: [], sent: 0, errs: 0, firstWrong: -1, pend: null, fixedAt: [], slow: Settings.get().perf === 'on',
      keystrokes: 0, wrongStrokes: 0, backspaces: 0, corrected: 0, markFrom: -1,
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
    if (s.blind) setupBlind(); else sp(0).className = 'current';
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

  // Für die Schritt-für-Schritt-Anleitung (js/tour.js): Welche Taste ist dran, und wo steht sie?
  Play.peek.speed = () => (s && !s.exam && !s.done && s.text ? { key: s.text[s.pos === undefined ? s.cur : s.pos], ready: true, hits: s.keystrokes - s.wrongStrokes, el: $('speed-text').querySelector('.current') } : null);

  // Abschrift vom Blatt: kein Text am Bildschirm, nur das Schreibfeld. Tastatur und Finger-Hinweis immer aus.
  // draft = angefangene Abschrift nach einem Neustart fortsetzen (siehe saveDraft)
  function startExam(t, duration, draft) {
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
    $('speed-exam').dataset.size = cfg.examSize || 'normal';
    if (draft) {
      Object.assign(s, { buf: draft.buf, cur: draft.buf.length, keystrokes: draft.keystrokes, backspaces: draft.backspaces, breaks: (draft.breaks || 0) + 1, gone: (draft.gone || 0) + Math.max(0, Math.round((Date.now() - draft.at) / 1000)), before: draft.elapsed });
      $('speed-wait').textContent = 'Tippe einfach weiter – die Zeit läuft mit dem ersten Tastendruck weiter.';
      $('sh-time').textContent = Math.ceil(duration - draft.elapsed);
    } else $('speed-wait').textContent = 'Beginne zu tippen, dann läuft die Zeit.';
    fitExam();
    renderExam();
    App.setKeyHandler(onKey);
  }
  // Das Schreibfeld passt immer ganz ins Fenster (auch bei großer Schrift oder starkem Zoom)
  function fitExam() {
    const box = $('speed-exam'); if (!s || !s.exam || s.done) return;
    const free = innerHeight - (box.getBoundingClientRect().top + scrollY) - 20;
    box.style.maxHeight = box.style.minHeight = '';
    if (free < 700) { const h = Math.max(150, free); box.style.maxHeight = h + 'px'; box.style.minHeight = Math.min(h, 340) + 'px'; }
  }
  window.addEventListener('resize', () => { if (s && s.exam && !s.done && App.current() === 'speed') { fitExam(); s.drawn = null; renderExam(); } });

  // ---------- Zwischenspeichern der Abschrift ----------
  // Alle 3 Sekunden wird der Stand gemerkt. Nach Absturz, Stromausfall oder Neuladen kann man weiterschreiben.
  // Die Unterbrechung steht im Ergebnis, damit die Lehrkraft sie sieht.
  function saveDraft(now) {
    if (!s || !s.exam || s.done || s.startTime === null) return;
    const t = performance.now();
    if (!now && (s.savedBuf === s.buf || t - (s.savedAt || 0) < 3000)) return;
    s.savedAt = t; s.savedBuf = s.buf;
    Store.set('examDraft', { v: 1, name: App.playerName(), at: Date.now(), text: s.examText.id, cfg: { capitals: cfg.capitals, backspace: cfg.backspace, duration: cfg.duration, customMin: cfg.customMin, examSize: cfg.examSize, view: 'exam', examText: cfg.examText },
      duration: s.duration, elapsed: (t - s.startTime) / 1000, buf: s.buf, keystrokes: s.keystrokes, backspaces: s.backspaces, breaks: s.breaks || 0, gone: s.gone || 0 });
  }
  function clearDraft() { Store.remove('examDraft'); }
  window.addEventListener('pagehide', () => saveDraft(true));
  // Beim Start der App: angefangene Abschrift anbieten (nur derselben Person, höchstens einen Tag lang)
  function offerDraft() {
    const d = Store.get('examDraft', null);
    if (!d || typeof d.buf !== 'string') return false;
    const t = allTexts().find(x => x.id === d.text);
    if (!t || Date.now() - d.at > 864e5 || d.elapsed >= d.duration) { clearDraft(); return false; }
    if (d.name !== App.playerName()) return false;
    const left = Results.formatDuration(Math.max(1, Math.round(d.duration - d.elapsed)));
    App.modal(`<h2>📄 Angefangene Abschrift gefunden</h2><p>„${escapeHTML(t.title)}“ wurde unterbrochen (${d.buf.length} Zeichen geschrieben, noch <b>${left}</b> Zeit). Nichts ist verloren.</p>
      <p class="muted">Dass es eine Unterbrechung gab, steht später im Ergebnis.</p>`,
      [{ label: '🗑️ Verwerfen', cls: 'secondary', fn: () => App.modal('<h2>Abschrift wirklich verwerfen?</h2><p>Der geschriebene Text ist dann weg.</p>', [{ label: 'Behalten', cls: 'primary', esc: true, fn: () => offerDraft() }, { label: 'Ja, verwerfen', cls: 'danger', fn: clearDraft }]) },
       { label: '▶ Weiterschreiben', cls: 'primary', fn: () => { cfg = Object.assign({ summary: Games.summaryOf ? Games.summaryOf('speed', d.cfg) : [] }, d.cfg); prepareHost(); startExam(t, d.duration, d); } }]);
    return true;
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
      s.startTime = performance.now() - (s.before || 0) * 1000;   // nach einer Unterbrechung: bisherige Schreibzeit zählt mit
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
    inlineKey(key);
  }

  // ---------- Mitlaufen: Folgefehler erkennen (Ansicht „Im Text“) ----------
  // Zu jedem Anschlag steht in s.hist, was er verändert hat (für die Rücktaste). s.rec sammelt, welche Taste
  // an welcher Stelle erwartet wurde. Passen nach einem Fehler die letzten Anschläge zu einer verschobenen
  // Stelle, wurde etwas ausgelassen oder zu viel getippt: Die Marke rückt dorthin, es bleibt bei einem Fehler.
  const KEEP = 14;   // so viele Anschläge können noch umgedeutet werden, erst dann kommen sie in die Tasten-Statistik
  function mark(i, cls, h) {
    const el = sp(i); if (!el) return;
    if (h) h.marks.push([i, el.className]);
    el.className = cls;
  }
  function inlineKey(key) {
    const t0 = performance.now();
    if (key === 'Backspace') {
      if (cfg.backspace !== 'allowed') {
        $('sh-bs-label').animate([{ color: 'var(--danger)' }, { color: '' }], 600);
        Sound.error();
        return;
      }
      if (!s.hist.length || s.startTime === null) return;
      s.backspaces++;
      const h = s.hist.pop(), r = s.rec[s.rec.length - 1];
      if (r && s.rec.length > s.sent && r.k !== r.e && !r.extra) { s.pend = r; s.fixedAt[r.p] = true; }   // der früheste gelöschte Fehler zählt
      else if (r && s.rec.length <= s.sent && r.k !== r.e) s.fixedAt[r.p] = true;
      if (h.errs < s.errs) s.fixed = (s.fixed || 0) + 1;
      sp(s.pos).className = '';
      for (const [i, c] of h.marks.reverse()) { const el = sp(i); if (el) el.className = c; }
      if (h.rec) s.rec.splice(h.recAt, s.rec.length, ...h.rec);
      s.rec.length = Math.min(s.rec.length, h.recN);
      s.sent = Math.min(s.sent, s.rec.length);
      s.pos = h.pos; s.errs = h.errs; s.firstWrong = h.firstWrong; s.buf = s.buf.slice(0, -1);
      sp(s.pos).className = 'current';
      scroll(); showNext(); updateErrors();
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
    if (s.pend || s.fixed) settle();
    const expected = s.text[s.pos], ok = key === expected;
    const h = { pos: s.pos, errs: s.errs, firstWrong: s.firstWrong, recN: s.rec.length, marks: [] };
    s.hist.push(h);
    s.buf += key; s.keystrokes++;
    s.rec.push({ e: expected, k: key, t: performance.now(), p: s.pos });
    mark(s.pos, ok ? 'done' : 'wrong', h);
    s.pos++;
    if (!ok) {
      s.errs++;
      if (s.firstWrong < 0) s.firstWrong = s.rec.length - 1;
      const a = s.rec[s.rec.length - 2];   // zwei vertauschte Buchstaben sind ein Fehler
      if (a && a.k !== a.e && a.k === expected && key === a.e && !a.swap) { s.errs--; s.rec[s.rec.length - 1].swap = true; }
      Sound.error();
    }
    if (cfg.kb) keyboard.flash(key, ok);
    if (s.firstWrong >= 0) resync(h);
    // vier richtige Anschläge in Folge: Der Fehler ist abgeschlossen
    if (s.firstWrong >= 0 && s.rec.length >= 4 && s.rec.slice(-4).every(r => r.k === r.e)) s.firstWrong = -1;
    send(s.rec.length - KEEP);
    if (s.hist.length > (s.slow ? 600 : 1900)) s.hist.splice(0, 100);
    keepAhead(s.pos);
    sp(s.pos).className = 'current';
    scroll();
    showNext();
    updateErrors();
    tempo(t0);
  }
  // Passt das zuletzt Getippte besser an eine andere Stelle? d > 0: d Zeichen ausgelassen, d < 0: d Zeichen zu viel
  function resync(h) {
    const B = s.buf, n = B.length, R = s.rec.length;
    if (R - s.firstWrong < 2) return;
    let now = 0; while (now < 6 && now < n && B[n - 1 - now] === s.text[s.pos - 1 - now]) now++;
    if (now >= 2) return;
    const fits = d => { let k = 0; while (k < 12 && k < n && B[n - 1 - k] === s.text[s.pos + d - 1 - k]) k++; return k; };
    const try1 = d => {
      const need = Math.abs(d) === 1 ? 2 : Math.abs(d) <= 3 ? 3 : 5;
      if (s.pos + d < 1) return false;
      const m = fits(d);
      return m >= need && m > now + 1 ? m : 0;
    };
    let best = 0, tail = 0;
    for (let x = 1; x <= 90 && !best; x++) for (const d of x <= 12 ? [x, -x] : [x]) { const m = try1(d); if (m) { best = d; tail = m; break; } }
    if (!best) return;
    const after = R - s.firstWrong;   // Anschläge seit dem ersten Fehler
    const keep = Math.min(tail, best > 0 ? after : after + best);   // so viele davon gehören an die neue Stelle
    if (keep < 1) return;
    const at = R - keep, from = best > 0 ? at : at + best;
    h.recAt = Math.max(0, R - 1 - 40); h.rec = s.rec.slice(h.recAt, R - 1).map(r => Object.assign({}, r));
    const wrongBefore = s.rec.slice(Math.max(from, 0)).reduce((x, r) => x + (r.k !== r.e && !r.swap ? 1 : 0), 0);
    if (best > 0) {
      const gap = s.pos - keep;   // hier fehlt etwas
      for (let i = gap; i < gap + best; i++) mark(i, 'wrong miss', h);
      const words = s.text.slice(gap, gap + best).split(' ').length - 1;
      s.errs += (best <= 3 ? best : words >= Exam.SLIP ? 1 : Math.max(1, words)) - wrongBefore;
      if (best <= 2) s.rec[at].miss = s.text.slice(gap, gap + best);
      for (let i = 0; i < keep; i++) { const r = s.rec[at + i]; r.p = gap + best + i; r.e = s.text[r.p]; delete r.swap; mark(r.p, 'done', h); }
    } else {
      const p0 = s.rec[from].p;
      for (let i = from; i < at; i++) { s.rec[i].extra = true; s.rec[i].e = s.rec[i].k; delete s.rec[i].swap; }
      s.errs += -best - wrongBefore;
      for (let i = p0; i < s.pos; i++) mark(i, '', h);
      for (let i = 0; i < keep; i++) { const r = s.rec[at + i]; r.p = p0 + i; r.e = s.text[r.p]; delete r.swap; mark(r.p, i ? 'done' : 'done extra', h); }
    }
    s.pos += best;
    s.firstWrong = -1;
  }
  // Anschläge, die feststehen, an die Tasten-Statistik weitergeben (Folgefehler nicht)
  function send(until) {
    for (; s.sent < until; s.sent++) {
      const r = s.rec[s.sent];
      if (r.miss) for (const c of r.miss) { KeyStats.miss('speed', c); problem(c); }
      if (!r.extra) judge(r);
    }
  }
  function problem(c) { s.problems[c] = (s.problems[c] || 0) + 1; }
  function judge(r) {
    if (r.k === r.e) { KeyStats.key('speed', r.e, r.k, r.t); return; }
    if (r.k === s.text[r.p + 1]) KeyStats.miss('speed', r.e);         // Zeichen ausgelassen
    else if (r.k !== s.text[r.p - 1]) KeyStats.key('speed', r.e, r.k, r.t);   // sonst: verwechselt (oder doppelt gedrückt)
    problem(r.e);
  }
  // Nach der Rücktaste: Der gelöschte Fehler war ein echter Fehler, was danach kam, nur seine Folge
  function settle() {
    if (s.pend) { if (s.rec.length >= s.sent) judge(s.pend); s.pend = null; }
    if (s.fixed) { s.corrected++; s.fixed = 0; }
  }

  // Die aktuelle Zeile bleibt immer die zweite sichtbare Zeile.
  // Gemessen wird mit getBoundingClientRect relativ zum ersten Zeichen – das funktioniert in allen Browsern gleich.
  function scroll() {
    const box = $('speed-text');
    const lineH = parseFloat(getComputedStyle(box).lineHeight) || 40;
    const top0 = s.spans[0].getBoundingClientRect().top;
    const cur = sp(s.pos).getBoundingClientRect().top;
    const lineIndex = Math.round((cur - top0) / lineH);
    box.scrollTop = Math.max(0, (lineIndex - 1) * lineH);
    const topic = s.topics.filter(t => t.at <= s.pos).pop();
    if (topic) $('sh-topic').textContent = topic.title;
  }

  function correctCount() { return Math.max(0, s.buf.length - s.errs); }
  function updateErrors() { $('sh-errors').textContent = Math.max(0, s.errs); }

  function tick() {
    if (s.pausedAt !== null) return;
    const elapsed = (performance.now() - s.startTime) / 1000;
    const left = Math.max(0, s.duration - elapsed);
    $('sh-time').textContent = Math.ceil(left);
    $('sh-apm').textContent = Math.round((s.blind || s.exam ? s.buf.length : correctCount()) / Math.max(elapsed, 1) * 60);
    if (s.exam) saveDraft();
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
  // Welches Textwort gehört zu welchem getippten Wort? Ein ausgelassenes, doppeltes oder dazwischen
  // eingefügtes Wort bringt die Anzeige nicht durcheinander. Berechnet wird nur ab der Stelle, die sich geändert hat.
  const far = (a, b) => a === b ? 0 : lev(a, b) / Math.max(a.length, b.length, 1);
  function blindState() {
    const parts = [], start = [];
    { const re = /[^ ]+/g; let m; while ((m = re.exec(s.buf))) { parts.push(m[0]); start.push(m.index); } }
    if (!parts.length || s.buf.endsWith(' ')) { parts.push(''); start.push(s.buf.length); }
    const old = s.al || { parts: [], map: [], next: [] }, map = [], next = [];
    let i = 0;
    while (i < parts.length - 2 && i < old.parts.length - 2 && parts[i] === old.parts[i] && parts[i + 1] === old.parts[i + 1]) { map.push(old.map[i]); next.push(old.next[i]); i++; }
    const W = s.words, w = c => W[Math.min(c, W.length - 1)].w;
    for (; i < parts.length; i++) {
      const j = i ? next[i - 1] : 0, a = parts[i], b = parts[i + 1];
      if (i === parts.length - 1) { map.push(Math.min(j, W.length - 1)); next.push(j); break; }
      const nb = b === undefined || i + 1 === parts.length - 1 ? null : b;
      let best = j, cost = 0.9 + (nb ? far(nb, w(j)) : 0.6), extra = true;   // zusätzliches Wort
      for (let c = j; c < Math.min(W.length - 1, j + 40); c++) {
        const near = c - j <= 3;
        if (!near && !(a === w(c) && nb === w(c + 1))) continue;
        const k = far(a, w(c)) + (c > j ? 0.35 + 0.05 * (c - j) : 0) + (nb ? far(nb, w(c + 1)) : 0);
        if (k < cost - 1e-9 || (extra && k <= cost)) { cost = k; best = c; extra = false; }
      }
      map.push(best); next.push(extra ? j : best + 1);
    }
    return (s.al = { parts, start, map, next });
  }
  // Zeilen werden immer frisch aus der Lage der Zeichen bestimmt (passt auch nach Größenänderung)
  const lineTop = i => s.spans[Math.max(0, Math.min(i - s.base, s.spans.length - 1))].offsetTop;
  function renderBlind() {
    if (s.cur === undefined || s.cur > s.buf.length) s.cur = s.buf.length;
    let st = blindState();
    const endWord = s.words[st.map[st.map.length - 1]];
    keepAhead(endWord.start);
    const { parts, start, map } = st, lh = s.lineH, box = $('speed-text');
    const top0 = lineTop(s.base), lineNo = i => Math.round((lineTop(i) - top0) / lh);
    const curLine = lineNo(endWord.start), first = Math.max(0, curLine - s.ctx);
    box.scrollTop = Math.max(0, first * lh);
    // Wort, an dem gerade geschrieben wird (steht die Marke weiter oben, dann das Wort dort)
    let wi = parts.length - 1;
    while (wi > 0 && start[wi] > s.cur) wi--;
    const here = s.words[map[wi]], pos = here.start + Math.max(0, Math.min(s.cur - start[wi], here.w.length));
    // Zeile, in der gerade geschrieben wird, im Text hervorheben
    let from = here.start, to = here.start;
    const ct = lineTop(here.start), end = s.base + s.spans.length - 1;
    while (from > s.base && lineTop(from - 1) === ct) from--;
    while (to < end && lineTop(to + 1) === ct) to++;
    if (s.markFrom !== from || s.markTo !== to) {
      const cls = (a, b, c) => { for (let i = Math.max(s.base, a); i <= Math.min(end, b); i++) sp(i).className = c; };
      if (s.markFrom >= 0) { cls(s.markFrom, s.markTo, ''); cls(Math.min(s.markFrom, from) - 400, Math.max(s.markTo, to), ''); }
      cls(from - 400, from - 1, 'past-line');
      cls(from, to, 'cur-line');
      s.markFrom = from; s.markTo = to;
    }
    const topic = s.topics.filter(t => t.at <= here.start).pop();
    if (topic) $('sh-topic').textContent = topic.title;
    // untere Zeile(n): was man selbst getippt hat – ohne Rot, ohne Fehler-Ton. Zu lange Zeilen brechen um.
    const rows = Array(curLine - first + 1).fill(null);
    for (let i = parts.length - 1; i >= 0; i--) {
      const L = lineNo(s.words[map[i]].start);
      if (L < first) break;
      const r = rows[Math.min(L - first, rows.length - 1)];
      if (r) r[0] = start[i]; else rows[Math.min(L - first, rows.length - 1)] = [start[i], 0];
    }
    // jede Zeile reicht bis zum Anfang der nächsten (kein Zeichen geht verloren, auch keine zusätzlichen Leerzeichen)
    let stop = s.buf.length;
    for (let r = rows.length - 1; r >= 0; r--) if (rows[r]) { rows[r][1] = stop; stop = rows[r][0]; }
    // Zeilen als einzelne Zeichen – so kann man mit Maus oder Pfeiltasten an jede Stelle springen
    const cur = s.cur, CARET = '<span class="caret"></span>';
    s.minCur = (rows.find(r => r) || [s.buf.length])[0];
    $('speed-input').innerHTML = rows.map((r, ri) => {
      const last = ri === rows.length - 1;
      if (!r) return `<div class="in-row${last ? ' cur' : ''}">${last && cur === s.buf.length ? CARET : ''}&nbsp;</div>`;
      const [a, b] = r, mine = cur >= a && (cur < b || (cur === b && last));
      let h = '';
      for (let i = a; i < b; i++) h += (i === cur ? CARET : '') + `<span data-i="${i}">${escapeHTML(s.buf[i])}</span>`;
      if (cur === b && last) h += CARET;
      return `<div class="in-row${mine ? ' cur' : ''}" data-end="${last ? b : Math.max(a, b - 1)}">${h || '&nbsp;'}</div>`;
    }).join('');
    const caret = $('speed-input').querySelector('.caret');
    if (caret && caret.getBoundingClientRect().bottom > innerHeight - 8) caret.scrollIntoView({ block: 'center' });
    if (cfg.kb) keyboard.setTarget(s.text[pos]);
    if (cfg.finger) $('speed-finger').innerHTML = fingerHintHTML(s.text[pos] || ' ');
  }
  // „Richtig verbessert“: Stelle im Text merken, an der ein falsches Zeichen gelöscht wird (d = Platz im getippten Text)
  // oder an der ein fehlendes Zeichen nachgetragen wird (add). Gezählt wird am Ende, wenn dort das Richtige steht.
  function noteFix(d, add) {
    if (!add && s.buf[d] === ' ') return;
    const { parts, start, map } = blindState();
    let p = parts.length - 1; while (p > 0 && start[p] > d) p--;
    const x = d - start[p], t = s.words[map[p]];
    if (x < 0) return;
    if (add ? add === t.w[x] && parts[p][x] !== add : s.buf[d] !== t.w[x]) s.fixedAt[t.start + Math.min(x, t.w.length)] = true;
  }
  function blindKey(key) {
    const t0 = performance.now();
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
      renderBlind(); tempo(t0);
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
    // Doppelte Leerzeichen hintereinander ignorieren. Mitten im Text geht die Leertaste immer:
    // vor einem Leerzeichen trennt sie das neue Wort ab, das man dort einfügt.
    if (key === ' ' && (before === '' || before.endsWith(' '))) return;
    if (!atEnd && key !== ' ') noteFix(s.cur, key);
    s.buf = before + key + after; s.cur++;
    s.keystrokes++;
    if (cfg.kb) keyboard.flash(key, true);
    renderBlind(); tempo(t0);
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
  // Auswertung für „Im Text“ und „In eigener Zeile“: dieselbe wie in der Abschrift (Wort für Wort, Folgefehler
  // zählen nicht). Dazu das Protokoll für das PDF: [getippt, ok/fixed/wrong, erwartet].
  function evaluateRun() {
    const typed = s.blind ? s.buf.replace(/^ +| +(?= )/g, '') : s.buf;
    const ev = Exam.evaluate(typed, s.text), log = [];
    const startOf = j => (s.words[j] ? s.words[j].start : -1);
    let fixed = 0;
    const right = (ch, at) => { const f = at >= 0 && s.fixedAt[at]; if (f) { fixed++; s.fixedAt[at] = false; } log.push([ch, f ? 'fixed' : 'ok', ch]); };
    ev.tokens.forEach((t, k) => {
      if (k) right(' ', -1);
      let at = startOf(t.j);
      if (t.k === 'ok') [...t.s].forEach((c, i) => right(c, at < 0 ? -1 : at + i));
      else if (t.k === 'extra') [...t.s].forEach(c => log.push([c, 'wrong', '~']));
      else if (t.k === 'skip') [...Exam.short(t.c, 60)].forEach(c => log.push(['_', 'wrong', c]));
      else t.parts.forEach(p => {
        if (p.t === 'ok') { [...p.s].forEach(c => right(c, at < 0 ? -1 : at++)); return; }
        if (p.t === 'ext') { [...p.s].forEach(c => log.push([c, 'wrong', '~'])); return; }
        const miss = p.t === 'mis';
        [...p.c].forEach((c, i) => { log.push([miss ? '_' : p.s[i], 'wrong', c]); if (at >= 0) at++; });
      });
    });
    return Object.assign(ev, { log, fixed });
  }
  // Fehler aus der Auswertung in Problem-Tasten und Tasten-Statistik übernehmen (ohne Zeiten)
  function learnFrom(ev, mode) {
    ev.tokens.forEach(t => { if (t.k === 'ok') KeyStats.hits(mode, t.s); else if (t.k === 'w') t.parts.forEach(p => {
      if (p.t === 'ok') { KeyStats.hits(mode, p.s); return; }
      if (p.t === 'ext') return;
      [...p.c].forEach((c, i) => {
        if (c !== ' ') problem(c);
        if (p.t === 'mis') KeyStats.miss(mode, c); else if (p.s && p.s.length === p.c.length) KeyStats.confusion(mode, c, p.s[i]);
      });
    }); });
  }
  // Wurde wirklich ein Text getippt? Mindestens 6 verschiedene richtige Wörter – sonst gibt es keine Bestwerte,
  // Münzen und Erfolge (die Übungszeit zählt trotzdem). Zählt nur, wenn der Text selbst geschrieben oder nicht wiederzuerkennen ist.
  function tooLittle(ev, custom) {
    const seen = new Set();
    ev.tokens.forEach(t => { if (t.k === 'ok') t.s.split(' ').forEach(w => { const x = w.toLowerCase().replace(/[^a-zäöüß]/g, ''); if (x.length >= 2 && /[aeiouäöüy]/.test(x) && new Set(x).size >= 2) seen.add(x); }); });
    return seen.size < 6 && (custom || ev.match < 0.5);
  }
  const isCustom = id => { const t = allTexts().find(x => x.id === id); return !!(t && t.custom); };

  // Pause (z. B. beim Klick oben ins Menü): Zeit anhalten
  const examRunning = () => !!(s && s.exam && s.startTime !== null && !s.done && App.current() === 'speed');
  App.registerPause('speed', {
    // In der Prüfung gibt es keine Pause: Ein Klick ins Menü fragt nur, ob abgegeben werden soll. Die Zeit läuft weiter.
    leave() { if (!examRunning()) return false; confirmHandIn(); return true; },
    pause() { if (s && s.startTime !== null && s.pausedAt === null) s.pausedAt = performance.now(); },
    resume() { if (s && s.pausedAt !== null) { s.startTime += performance.now() - s.pausedAt; s.pausedAt = null; } }
  });

  // Prüfung läuft: Der Browser fragt nach, bevor der Tab geschlossen oder neu geladen wird
  window.addEventListener('beforeunload', e => { if (examRunning() && !window.TF_LEAVE) { e.preventDefault(); e.returnValue = ''; } });

  // letzte Runde mit demselben (ersten) Text
  function previousRun(textId) {
    const list = History.forMode('speed').filter(r => r.extra && r.extra.textId === textId);
    return list.length ? list[list.length - 1] : null;
  }

  function signed(n) { return (n > 0 ? '+' : n < 0 ? '−' : '±') + String(Math.abs(n)).replace('.', ','); }
  // Kleine Unterschiede sind Zufall: unter 8 % heißt es „etwa gleich“
  const change = (now, old) => old > 0 && Math.abs(now - old) / old < 0.08 ? `etwa gleich (${signed(now - old)})` : signed(now - old);

  function finish(aborted) {
    if (s.done) return;
    s.done = true;
    clearInterval(timerId);
    if (App.isModalOpen()) App.closeModal();   // z. B. „Abschrift abgeben?“ ist offen, wenn die Zeit abläuft
    App.setKeyHandler(null);
    if (s.exam) { clearDraft(); finishExam(aborted); return; }
    const elapsed = Math.min(s.duration, (performance.now() - s.startTime) / 1000);
    const minutes = Math.max(elapsed, 1) / 60;
    if (!s.blind) { settle(); send(s.rec.length); }
    const ev = evaluateRun();
    if (s.blind) learnFrom(ev, 'speed');
    const correct = ev.correctChars, remaining = ev.errors;
    if (s.blind) s.corrected = ev.fixed;
    s.wrongStrokes = remaining + s.corrected;
    const acc = Genau.of(Math.max(0, s.keystrokes - s.wrongStrokes), s.keystrokes);
    if (s.blind) s.pos = s.words[s.al ? s.al.map[s.al.map.length - 1] : 0].start + 1;
    const apm = Math.round(correct / minutes);
    const allowed = cfg.backspace === 'allowed';
    const first = s.topics[0];
    const typedTopics = s.topics.filter(t => t.at < s.pos).map(t => t.title);
    const prev = previousRun(first.id);
    const custom = s.topics.some(t => t.at < s.pos && isCustom(t.id)), weakText = tooLittle(ev, custom), slips = Exam.handShifts(ev.tokens);

    const stats = [
      ['Anschläge/Min', apm, 'apm'], ['Wörter/Min (ca.)', Math.round(apm / 5)], ['Genauigkeit', Genau.text(acc), 'acc'],
      ['Fehler im Text am Ende', remaining]
    ];
    if (allowed) stats.push(['Fehler insgesamt', s.wrongStrokes]);
    if (allowed) stats.push(['Richtig verbessert', s.corrected]);
    if (prev) stats.push(['Anschläge/Min seit letztem Mal', change(apm, prev.metrics.apm)]);

    const settings = cfg.summary.filter(([k]) => k !== 'Eigene Zeit')
      .map(([k, v]) => k === 'Dauer' && cfg.duration === 'custom' ? [k, 'eigene: ' + Results.formatDuration(s.duration)] : [k, v]);
    settings.unshift(['Text', (s.chosen ? 'ausgewählt: ' : 'zufällig: ') + typedTopics.join(', ')]);
    const sources = [...new Set(s.topics.filter(t => t.at < s.pos && t.source).map(t => `„${t.title}“: ${t.source}`))];
    if (sources.length) settings.splice(1, 0, ['Quelle', sources.join(' · ')]);
    if (s.blind) settings.push(['Tippen', `in eigener Zeile (Abschreiben), ${s.ctx} Zeile${s.ctx === 1 ? '' : 'n'} zum Nachlesen`]);
    settings.push(['Folgefehler', 'zählen nicht: ein ausgelassener oder zusätzlicher Buchstabe ist genau 1 Fehler, ein ausgelassenes Wort auch']);
    if (custom) settings.unshift(['✏️ Eigener Text', 'dieser Text wurde selbst eingegeben']);
    if (weakText) settings.push(['Wertung', 'ohne Bestwert, Münzen und Erfolge – weniger als 6 verschiedene Wörter erkannt']);
    if (allowed) settings.push(['Rücktaste benutzt', s.backspaces + '×']);
    if (prev) {
      const d = new Date(prev.date).toLocaleDateString('de-DE');
      settings.push(['Vergleich', `„${first.title}“ am ${d}: ${prev.metrics.apm} Anschl./Min, ${Genau.text(prev.metrics.acc)} – ` +
        `heute ${change(apm, prev.metrics.apm)} Anschl./Min, ${signed(Math.round((acc - prev.metrics.acc) * 100) / 100)} %-Punkte`]);
    } else {
      settings.push(['Vergleich', `erstes Mal mit „${first.title}“`]);
    }
    Results.show({
      mode: 'speed',
      title: aborted ? 'Tempo-Test abgebrochen' : 'Tempo-Test geschafft! ⏱️',
      aborted,
      stats,
      metrics: { apm, acc },
      extra: Object.assign({ keys: correct, textId: first.id, chosen: !!s.chosen, remaining }, custom ? { own: true } : {}, weakText ? { noScore: true } : {}),
      notice: [weakText ? '📝 In diesem Text wurden weniger als 6 verschiedene Wörter erkannt. Die Übungszeit zählt, Bestwert, Münzen und Erfolge gibt es dafür nicht.' : '',
        slips.length ? `✋ <b>Deine Hände waren wahrscheinlich verrutscht</b> (an ${slips.length} Stelle${slips.length === 1 ? '' : 'n'}). Die Fehler zählen trotzdem.${handSlipHTML(slips[0].dx)}` : ''].filter(Boolean),
      problems: Results.problemList(s.problems),
      settings,
      seconds: elapsed,
      typedLog: ev.log,
      again: () => start()
    });
  }

  function finishExam(aborted) {
    const elapsed = s.startTime === null ? 0 : Math.min(s.duration, (performance.now() - s.startTime) / 1000);
    const ev = Exam.evaluate(s.buf, s.text);
    const fqv = Exam.quote(ev);
    learnFrom(ev, 'exam');
    const minutes = Math.max(elapsed, 1) / 60;
    const apm = Math.round(ev.correctChars / minutes);
    const acc = Genau.of(Math.max(0, ev.strokes - ev.errors), ev.strokes);
    const fq = Genau.num(ev.errors ? Math.max(0.01, fqv) : 0);
    const custom = isCustom(s.examText.id), weakText = tooLittle(ev, custom), odd = ev.words >= 8 && ev.match < 0.5, shifts = Exam.handShifts(ev.tokens);
    // „Abgeben“ vor Ablauf der Zeit ist kein Abbruch
    const handedIn = aborted && elapsed >= 10;
    const tl = s.examText.title;
    // Keine Note und keine Bewertung – nur Anschläge, Fehler und Fehlerquote
    const stats = [];
    const settings = [
      ...(custom ? [['✏️ Eigener Text', 'dieser Text wurde selbst eingegeben']] : []),
      ['Text', `„${tl}“ (Abschrift vom Blatt)` + (ev.rounds > 1.02 ? ` – ${ev.rounds.toFixed(1).replace('.', ',')}× geschrieben` : '')],
      ...(s.examText.source ? [['Quelle', s.examText.source]] : []),
      ['Dauer', Results.formatDuration(s.duration) + (elapsed < s.duration - 1 ? `, abgegeben nach ${Results.formatDuration(Math.round(elapsed))}` : '')],
      ['Rücktaste', cfg.backspace === 'allowed' ? `erlaubt (${s.backspaces}× benutzt)` : 'verboten'],
      ['Großbuchstaben', cfg.capitals !== false ? 'ja' : 'nein'],
      ['Hilfen', 'Tastatur und Finger-Hinweis aus (Prüfung)'],
      ['Fehler', 'jedes falsche, fehlende oder überzählige Zeichen 1 Fehler, zwei vertauschte Buchstaben 1 Fehler'],
      ['Folgefehler', `zählen nicht. Ausgelassene oder zusätzliche Wörter je 1 Fehler, ab ${Exam.SLIP} Wörtern am Stück (in der Zeile verrutscht) zusammen 1 Fehler`],
      ...(shifts.length ? [['✋ Hinweis', `an ${shifts.length} Stelle${shifts.length === 1 ? '' : 'n'} war wahrscheinlich die Hand verrutscht (Fehler sind mitgezählt)`]] : []),
      ...(s.breaks ? [['⚠️ Unterbrechung', `${s.breaks}× neu gestartet, zusammen ${Results.formatDuration(s.gone)} Pause`]] : []),
      ...(odd ? [['⚠️ Bitte ansehen', `nur ${Math.round(ev.match * 100)} % der Wörter passen zum Prüfungstext`]] : []),
      ...(weakText ? [['Wertung', 'ohne Bestwert, Münzen und Erfolge – weniger als 6 verschiedene Wörter erkannt']] : []),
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
      extra: { keys: ev.correctChars, textId: s.examText.id, chosen: true, remaining: ev.errors, exam: { errors: ev.errors, strokes: ev.strokes, fq: +fqv.toFixed(2) }, ...(custom ? { own: true } : {}), ...(weakText ? { noScore: true } : {}) },
      notice: odd ? `⚠️ Nur ${Math.round(ev.match * 100)} % der Wörter passen zum Prüfungstext. Bitte die Korrektur ansehen – vielleicht wurde ein anderer Text geschrieben.` : '',
      problems: Results.problemList(s.problems),
      settings,
      seconds: elapsed,
      typedLog: review,
      review: Exam.reviewHTML(ev.tokens),
      again: () => start()
    });
  }

  window.SpeedTest = { offerDraft };

  App.onLeave('speed', () => { clearInterval(timerId); if (s && !s.done && !s.exam && !s.blind && s.rec) { settle(); send(s.rec.length); } $('screen-speed').classList.remove('blind', 'exam'); });
})();
