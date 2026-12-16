// =====================================================================
// LEKTIONEN
// Jede Lektion besteht aus mehreren Teilen, z. B.:
//   reiner Griff (ded kik), umgekehrter Griff (ede iki), Griffwechsel,
//   Silben, Wörter, Wortreihen bzw. Sätze und Texte.
// Bei einem Fehler bleibt der Cursor stehen, bis die richtige Taste kommt.
// =====================================================================

const Lessons = (() => {
  let keyboard;
  let s = null;
  const $ = id => document.getElementById(id);
  const opts = () => Store.get('lessonOptions', { kb: true, finger: true });

  function progress() { return Store.get('lessonProgress', {}); }

  function init() {
    keyboard = new ScreenKeyboard($('lesson-kb'));
    $('lh-quit').addEventListener('click', () => { if (s && s.custom) quitCustom(); else App.show('lesson-select'); });
    const o = opts();
    $('lo-kb').checked = o.kb;
    $('lo-finger').checked = o.finger;
    const save = () => Store.set('lessonOptions', { kb: $('lo-kb').checked, finger: $('lo-finger').checked });
    $('lo-kb').addEventListener('change', save);
    $('lo-finger').addEventListener('change', save);
    App.onEnter('lesson-select', renderList);
  }

  function renderList() {
    const prog = progress();
    const list = $('lesson-list');
    list.innerHTML = '';
    const weak = weakKeys();
    if (weak.length) {
      const t = document.createElement('button');
      t.className = 'lesson-card training-card';
      t.style.setProperty('--c', '#f4a340');
      t.innerHTML = `<div class="num">🎯 Mein Schwächen-Training</div>
        <div class="keys">${weak.map(k => escapeHTML(k.toUpperCase())).join(' ')}</div>
        <div class="best">Deine häufigsten Fehler-Tasten der letzten Runden – gezielt üben</div>`;
      t.addEventListener('click', () => startTraining(weak));
      list.appendChild(t);
    }
    LEVELS.forEach((l, i) => {
      const p = prog[l.id];
      const first = l.add ? keyFor(l.add[0]).base : 'f';
      const color = l.type === 'review' ? '#9aa7ba' : FINGER_COLORS[fingerOf(first)] || '#3a6ff7';
      const btn = document.createElement('button');
      btn.className = 'lesson-card';
      btn.style.setProperty('--c', color);
      btn.innerHTML = `<div class="num">Lektion ${i + 1} · ${escapeHTML(l.name)}</div>
        <div class="keys">${escapeHTML(levelKeysLabel(i))}</div>
        <div class="best">${p ? '⭐'.repeat(p.stars) + '☆'.repeat(3 - p.stars) + ` · ${p.apm} A/min · ${p.acc} %` : 'noch nicht geübt'}</div>`;
      btn.addEventListener('click', () => start(i));
      list.appendChild(btn);
    });
  }

  // ---------- Bausteine für Übungstexte ----------
  const homeOf = c => HOME_KEYS[fingerOf(keyFor(c).base)] || 'f';
  const rep = (str, n) => Array(n).fill(str);
  // Weg von der Grundtaste über die obere Reihe zur Ziffer
  const PATH = { 1: 'aq', 2: 'sw', 3: 'de', 4: 'fr', 5: 'ft', 6: 'jz', 7: 'ju', 8: 'ki', 9: 'lo', 0: 'öp' };
  const line = (arr, max = 95) => { let out = ''; for (const w of arr) { if ((out + ' ' + w).length > max) break; out += (out ? ' ' : '') + w; } return out; };

  function syllables(known, newKeys, n) {
    const out = [];
    for (let i = 0; i < n; i++) {
      let g = '';
      const len = 2 + Math.floor(Math.random() * 4);
      for (let j = 0; j < len; j++) g += Math.random() < 0.45 && newKeys.length ? randomItem(newKeys) : randomItem(known);
      out.push(g);
    }
    return out;
  }

  function wordsWith(known, newKeys, n) {
    const words = wordsFor(known.join(''), false);
    const withNew = newKeys.length ? words.filter(w => newKeys.some(c => w.includes(c))) : words;
    const pool = withNew.length >= 4 ? withNew : words;
    if (pool.length < 3) return null;
    const out = [];
    for (let i = 0; i < n; i++) out.push(randomItem(pool));
    return out;
  }

  // Liefert die Teile einer Lektion: [{title, text}]
  function makeParts(levelIndex) {
    const l = LEVELS[levelIndex];
    const known = [...lowerKeysUpTo(levelIndex)].filter(c => /[a-zäöüß,.\-]/.test(c));
    const parts = [];
    const add = (title, arr, tip) => { const t = Array.isArray(arr) ? line(arr) : arr; if (t) parts.push({ title, text: t, tip }); };

    if (l.type === 'keys') {
      const nk = [...l.add];
      if (levelIndex === 0) {
        add('Reiner Griff: jede Taste einzeln', nk.flatMap(c => [c + c + c]).concat(nk.flatMap(c => [c + c + c])));
        add('Umgekehrter Griff: von außen nach innen', ['asdf', 'ölkj', 'fdsa', 'jklö', 'asdf', 'ölkj', 'fdsa', 'jklö', 'fj', 'dk', 'sl', 'aö', 'fj', 'dk', 'sl', 'aö']);
        add('Griffwechsel: linke und rechte Hand', ['fjf', 'jfj', 'dkd', 'kdk', 'sls', 'lsl', 'aöa', 'öaö', 'fdj', 'jkf', 'dsl', 'lka', 'fjdk', 'slaö']);
      } else {
        add('Reiner Griff: Grundtaste – neue Taste – Grundtaste', nk.flatMap(c => rep(homeOf(c) + c + homeOf(c), 3)).concat(nk.flatMap(c => rep(homeOf(c) + c + c + homeOf(c), 2))));
        add('Umgekehrter Griff: neue Taste – Grundtaste – neue Taste', nk.flatMap(c => rep(c + homeOf(c) + c, 3)).concat(nk.flatMap(c => [c + homeOf(c), homeOf(c) + c, c + homeOf(c)])));
        const mix = [];
        for (let i = 0; i < 14; i++) {
          const pool = nk.concat(nk.map(homeOf)).concat(['f', 'j']);
          let g = randomItem(nk);
          const len = 2 + Math.floor(Math.random() * 3);
          while (g.length < len) g += randomItem(pool);
          mix.push(shuffle([...g]).join(''));
        }
        add('Griffwechsel: neue Tasten im Wechsel', mix);
      }
      add('Silben mit allen bekannten Tasten', syllables(known, nk, 16));
      const w = wordsWith(known, nk, 12);
      add('Wörter', w || syllables(known, nk, 16));
      const w2 = wordsWith(known, [], 14);
      add('Wortreihen zum Festigen', w2 ? w2.flatMap(x => [x]) : syllables(known, nk, 16));
    } else if (l.type === 'review') {
      // Tasten der letzten drei Lektionen noch einmal
      const recent = [];
      for (let i = levelIndex - 1; i >= 0 && recent.length < 6; i--) if (LEVELS[i].type === 'keys') recent.push(...LEVELS[i].add);
      add('Griffe der letzten Lektionen', recent.flatMap(c => [homeOf(c) + c + homeOf(c), c + homeOf(c) + c]));
      add('Silben', syllables(known, recent, 16));
      add('Wörter mit den neuen Tasten', wordsWith(known, recent, 14) || syllables(known, recent, 16));
      add('Wörter gemischt', wordsWith(known, [], 14) || syllables(known, [], 16));
      add('Wortreihen', wordsWith(known, [], 14) || syllables(known, [], 16));
    } else if (l.type === 'shift') {
      // Reihenfolge: erst Grundreihe, dann oben, dann unten
      const rowOf = c => 'asdfghjklöä'.includes(c.toLowerCase()) ? 0 : 'qwertzuiopü'.includes(c.toLowerCase()) ? 1 : 2;
      const caps = [...l.add].sort((a, b) => rowOf(a) - rowOf(b));
      const left = l.id === 'g01';
      const side = left ? 'rechte' : 'linke';
      const pinky = left ? 'ö' : 'a';      // dieser kleine Finger geht zur Umschalttaste
      const tipShift = `Der kleine Finger der ${side}n Hand rutscht von ${pinky.toUpperCase()} schräg nach unten auf ⇧ und hält sie fest. Erst dann drückt die andere Hand den Buchstaben. Danach sofort zurück auf ${pinky.toUpperCase()}.`;
      add('Der Weg zur Umschalttaste: Grundreihe', caps.filter(c => rowOf(c) === 0).flatMap(c => rep(pinky + c, 3)), tipShift);
      add('Der Weg zur Umschalttaste: obere und untere Reihe', caps.filter(c => rowOf(c) > 0).flatMap(c => rep(pinky + c, 3)), tipShift);
      add('Hin und zurück: Großbuchstabe zwischen zwei Grundtasten', caps.map(c => c.toLowerCase() + c + c.toLowerCase()),
        `Immer gleich: ${side} ⇧ festhalten – Buchstabe – loslassen. Die Hand mit dem Buchstaben bleibt in der Grundstellung.`);
      add(`Umschalttaste (${side} Hand) + Buchstabe`, caps.flatMap(c => [c + c.toLowerCase() + c.toLowerCase()]));
      add('Großbuchstaben im Wechsel', shuffle(caps).flatMap(c => [c, c.toLowerCase() + c]).slice(0, 30));
      const nouns = WORDS.filter(w => caps.includes(w[0]) && [...w.slice(1)].every(ch => PICKABLE.includes(ch)));
      add('Nomen mit großem Anfangsbuchstaben', shuffle(nouns).slice(0, 14), 'Regel: Buchstabe mit der linken Hand → rechte ⇧. Buchstabe mit der rechten Hand → linke ⇧.');
      add('Noch mehr Nomen', shuffle(nouns).slice(0, 14));
      const lowerW = wordsFor(known.join(''), false);
      add('Groß und klein gemischt', shuffle(shuffle(nouns).slice(0, 7).concat(shuffle(lowerW).slice(0, 7))));
    } else if (l.type === 'digits') {
      const d = [...l.add];
      // Der Weg von der Grundtaste über die obere Reihe zur Ziffer
      const tipPath = 'Die Ziffern liegen zwei Reihen über der Grundstellung. Der Finger geht den Weg über die obere Taste (z. B. a → q → 1) und kommt danach zurück. Die anderen Finger bleiben liegen.';
      add('Der Weg nach oben: Grundtaste – obere Taste – Ziffer', d.flatMap(c => rep(PATH[c] + c, 3)), tipPath);
      add('Hin und zurück: hoch zur Ziffer und wieder runter', d.flatMap(c => rep(PATH[c] + c + PATH[c][1] + PATH[c][0], 2)),
        'Nach der Ziffer geht der Finger den gleichen Weg zurück: 1 → q → a.');
      add('Abkürzung: Grundtaste – Ziffer – Grundtaste', d.flatMap(c => rep(homeOf(c) + c + homeOf(c), 3)),
        'Jetzt ohne Zwischenhalt: der Finger springt direkt zur Ziffer und zurück.');
      add('Umgekehrter Griff: Ziffer – Grundtaste – Ziffer', d.flatMap(c => rep(c + homeOf(c) + c, 2)));
      const nums = [];
      for (let i = 0; i < 16; i++) { let n = ''; const len = 1 + Math.floor(Math.random() * 4); for (let j = 0; j < len; j++) n += randomItem(d); nums.push(n); }
      add('Zahlen', nums);
      const nz = d.filter(x => x !== '0' && x !== '1');
      const r = () => randomItem(nz);
      add('Zahlen im Satz', l.id === 'z01'
        ? `Wir haben ${r()}${r()} Kinder in der Klasse. Der Bus kommt in ${r()} Minuten. Ich habe ${r()} Hefte und ${r()}${r()} Stifte.`
        : `Das Spiel endet ${r()}:${r()} und dauert ${r()}0 Minuten. Im Jahr 20${r()}${r()} fahren wir ans Meer. Die Seite ${r()}${r()}${r()} ist spannend.`);
      const allDigits = [...charsUpTo(levelIndex)].filter(c => /[0-9]/.test(c));
      add('Ziffern gemischt', Array.from({ length: 14 }, () => { let n = ''; const len = 2 + Math.floor(Math.random() * 3); for (let j = 0; j < len; j++) n += randomItem(allDigits); return n; }));
    } else if (l.id === 'g03') {
      const sents = shuffle(SENTENCES.filter(x => !/[?!:;0-9]/.test(x)));
      add('Nomen schreibt man groß', shuffle(WORDS.filter(w => w[0] !== w[0].toLowerCase())).slice(0, 14));
      add('Satz 1', sents[0]);
      add('Satz 2', sents[1]);
      add('Satz 3', sents[2]);
      add('Satz 4', sents[3]);
    } else if (l.id === 's01') {
      add('Satzzeichen mit der Umschalttaste', ['ja?', 'nein!', 'so:', 'also;', 'wer?', 'los!', 'wo?', 'toll!', 'hier:', 'dort;', 'was?', 'super!']);
      add('Fragen', 'Wie geht es dir? Kommst du mit? Wo ist mein Heft? Wann beginnt die Pause?');
      add('Ausrufe', 'Pass auf! Das ist toll! Los geht es! Hurra, wir haben gewonnen!');
      add('Doppelpunkt und Semikolon', 'Wir brauchen: Mehl, Milch und Eier. Es regnet; wir bleiben drinnen. Achtung: frisch gestrichen!');
    } else {
      // Abschluss: ganze Texte
      for (const t of shuffle(TEXTS).slice(0, 3)) add('Text: ' + t.title, textExcerpt(t.text));
    }
    return parts;
  }

  // ---------- Schwächen-Training ----------
  // Sammelt die Problem-Tasten der letzten 30 Runden (alle Modi) und baut daraus eine eigene Übung.
  function weakKeys(n = 6) {
    const count = {};
    History.all().slice(-30).forEach(r => (r.problems || []).forEach(p => {
      if (!p || typeof p.key !== 'string' || p.key.length !== 1) return;
      const k = p.key.toLowerCase();
      if (!PICKABLE.includes(k)) return;
      const m = /(\d+)\s*×/.exec(p.label || '');
      count[k] = (count[k] || 0) + (m ? +m[1] : 1);
    }));
    return Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, n).map(e => e[0]);
  }
  function makeTraining(keys) {
    const parts = [];
    const add = (title, arr, tip) => { const t = Array.isArray(arr) ? line(arr) : arr; if (t) parts.push({ title, text: t, tip }); };
    const letters = [...PICKABLE].filter(c => /[a-zäöüß,.\-]/.test(c));
    const digits = keys.filter(c => PATH[c]);
    if (digits.length) add('Der Weg zur Ziffer', digits.flatMap(c => rep(PATH[c] + c, 2)), 'Über die obere Taste hoch zur Ziffer – und zurück in die Grundstellung.');
    // Grundtasten selbst werden mit der Taste der anderen Hand geübt (fjf, dkd …)
    const MIRROR = { a: 'ö', s: 'l', d: 'k', f: 'j', g: 'f', h: 'j', j: 'f', k: 'd', l: 's', 'ö': 'a', 'ä': 'ö' };
    const anc = c => homeOf(c) === c || MIRROR[c] && 'asdfghjklöä'.includes(c) ? MIRROR[c] || 'f' : homeOf(c);
    add('Reiner Griff: Grundtaste – Taste – Grundtaste', keys.flatMap(c => rep(anc(c) + c + anc(c), 3)),
      'Langsam und genau! Schau auf den Bildschirm, nicht auf die Finger. Tempo kommt von selbst.');
    add('Umgekehrter Griff: Taste – Grundtaste – Taste', keys.flatMap(c => rep(c + anc(c) + c, 2)));
    const wk = keys.filter(c => !PATH[c]);
    const w1 = wk.length ? wordsWith(letters, wk, 14) : null;
    if (w1) { add('Wörter mit deinen Problem-Tasten', w1); add('Noch mehr Wörter', wordsWith(letters, wk, 14)); }
    const w3 = wk.length ? wordsWith(letters, wk, 10) : null;
    if (w3 && digits.length) add('Wörter und Zahlen gemischt', shuffle(w3.concat(digits.map(d => d + randomItem(digits) + randomItem(digits)))));
    else if (w3) add('Zum Schluss: alles gemischt', w3);
    else if (digits.length) add('Zahlen', Array.from({ length: 14 }, () => Array.from({ length: 2 + Math.floor(Math.random() * 3) }, () => randomItem(digits)).join('')));
    return parts;
  }
  function startTraining(keys) {
    keys = keys || weakKeys();
    if (!keys.length) return;
    if (!Profile.require(() => startTraining(keys))) return;
    const o = opts();
    const parts = makeTraining(keys);
    s = { levelIndex: -1, training: keys, parts, part: 0, pos: 0, errors: 0, chars: 0, problems: {},
      startTime: null, opts: o, totalChars: parts.reduce((a, p) => a + p.text.length, 0), doneChars: 0 };
    $('lh-title').textContent = `🎯 Schwächen-Training: ${keys.map(k => k.toUpperCase()).join(' ')}`;
    App.show('lesson');
    $('lesson-kb').classList.toggle('hidden', !o.kb);
    $('lesson-finger').classList.toggle('hidden', !o.finger);
    loadPart();
    App.setKeyHandler(onKey);
  }

  // Eigene Übung (z. B. Schwächentraining): conf = { title, parts: [{title, text, tip, wid}], back, finish(res) }
  function startCustom(conf) {
    if (!Profile.require(() => startCustom(conf))) return;
    const o = opts();
    s = { levelIndex: -1, custom: conf, parts: conf.parts, part: 0, pos: 0, errors: 0, chars: 0, problems: {}, partSecs: [], partErr: [],
      startTime: null, opts: o, totalChars: conf.parts.reduce((a, p) => a + p.text.length, 0), doneChars: 0 };
    $('lh-title').textContent = conf.title;
    App.show('lesson');
    $('lesson-kb').classList.toggle('hidden', !o.kb);
    $('lesson-finger').classList.toggle('hidden', !o.finger);
    loadPart();
    App.setKeyHandler(onKey);
  }

  // Abbruch einer eigenen Übung: ab 30 Sekunden zählt die Zeit trotzdem (bis zum aktuellen Teil)
  function quitCustom() {
    const secs = s.startTime === null ? 0 : (performance.now() - s.startTime) / 1000;
    if (secs < 30) { App.setKeyHandler(null); App.show(s.custom.back || 'home'); return; }
    if (s.partStart !== null && s.partSecs[s.part] === undefined) { s.partSecs[s.part] = (performance.now() - s.partStart) / 1000; s.partErr[s.part] = s.partErrors; }
    App.setKeyHandler(null);
    const apm = Math.round(s.chars / (secs / 60)), acc = s.chars + s.errors ? Math.round(s.chars / (s.chars + s.errors) * 100) : 0;
    s.custom.finish({ aborted: true, seconds: secs, apm, acc, errors: s.errors, chars: s.chars, problems: s.problems, parts: s.parts, partSecs: s.partSecs, partErr: s.partErr });
  }

  // ---------- Üben ----------
  function start(levelIndex) {
    if (!Profile.require(() => start(levelIndex))) return;
    const o = opts();
    const parts = makeParts(levelIndex);
    s = {
      levelIndex, parts, part: 0, pos: 0, errors: 0, chars: 0, problems: {},
      startTime: null, opts: o, totalChars: parts.reduce((a, p) => a + p.text.length, 0), doneChars: 0
    };
    $('lh-title').textContent = `Lektion ${levelIndex + 1}: ${LEVELS[levelIndex].name}`;
    App.show('lesson');
    $('lesson-kb').classList.toggle('hidden', !o.kb);
    $('lesson-finger').classList.toggle('hidden', !o.finger);
    loadPart();
    App.setKeyHandler(onKey);
  }

  function loadPart() {
    const p = s.parts[s.part];
    s.text = p.text;
    s.pos = 0;
    s.errorAt = new Set();
    s.partStart = null; s.partErrors = 0;
    $('lesson-part').textContent = `Teil ${s.part + 1} von ${s.parts.length}: ${p.title}`;
    $('lesson-tip').textContent = p.tip ? '💡 ' + p.tip : '';
    $('lesson-tip').classList.toggle('hidden', !p.tip);
    const box = $('lesson-text');
    box.innerHTML = '';
    s.spans = [...s.text].map(ch => {
      const sp = document.createElement('span');
      sp.textContent = ch;
      box.appendChild(sp);
      return sp;
    });
    render();
  }

  function onKey(key) {
    if (s && s.pausedAt && blurPaused) { blurPaused = false; pauseHook.resume(); }   // falls das Fenster ohne „focus“ zurückkam
    if (key === 'Escape') { if (s.custom) quitCustom(); else App.show('lesson-select'); return; }
    if (key.length !== 1) return;
    if (s.startTime === null) s.startTime = performance.now();
    if (s.partStart === null) s.partStart = performance.now();
    const expected = s.text[s.pos];
    KeyStats.key(s.custom ? 'weak' : 'lesson', expected, key);
    if (key === expected) {
      if (s.opts.kb) keyboard.flash(key, true);
      s.pos++; s.chars++; s.doneChars++;
      if (key === ' ' && typeof ThemeFX !== 'undefined') ThemeFX.correct();
      if (s.pos >= s.text.length) {
        if (s.partSecs) { s.partSecs[s.part] = (performance.now() - s.partStart) / 1000; s.partErr[s.part] = s.partErrors; }
        if (s.part + 1 < s.parts.length) { s.part++; Sound.level(); loadPart(); return; }
        finish();
        return;
      }
    } else {
      s.errors++; s.partErrors = (s.partErrors || 0) + 1;
      s.errorAt.add(s.pos);
      s.problems[expected] = (s.problems[expected] || 0) + 1;
      if (s.opts.kb) keyboard.flash(key, false);
      Sound.error();
    }
    render();
  }

  function render() {
    s.spans.forEach((sp, i) => {
      sp.className = i < s.pos ? (s.errorAt.has(i) ? 'done had-error' : 'done') : i === s.pos ? 'current' : '';
    });
    const next = s.text[s.pos];
    keyboard.setTarget(next);
    $('lesson-finger').innerHTML = fingerHintHTML(next);
    const pct = Math.round((s.doneChars / s.totalChars) * 100);
    $('lh-progress').textContent = pct + ' %';
    $('lh-bar').style.width = pct + '%';
    $('lh-errors').textContent = s.errors;
  }

  // Pause beim Klick oben ins Menü: Zeit anhalten
  const pauseHook = {
    pause() { if (s && s.startTime !== null && !s.pausedAt) s.pausedAt = performance.now(); },
    resume() { if (s && s.pausedAt) { const d = performance.now() - s.pausedAt; s.startTime += d; if (s.partStart !== null) s.partStart += d; s.pausedAt = null; } }
  };
  App.registerPause('lesson', pauseHook);
  // v18: Wechsel in ein anderes Fenster oder einen anderen Tab hält die Zeit an (zählt nicht als Tippzeit)
  let blurPaused = false;
  window.addEventListener('blur', () => {
    if (App.current() !== 'lesson' || !s || s.startTime === null || s.pausedAt) return;
    pauseHook.pause(); blurPaused = true;
  });
  window.addEventListener('focus', () => {
    if (!blurPaused) return;
    blurPaused = false;
    if (App.current() === 'lesson' && !App.isModalOpen()) pauseHook.resume();
  });

  function finish() {
    App.setKeyHandler(null);
    const seconds = Math.max(1, (performance.now() - s.startTime) / 1000);
    const apm = Math.round(s.chars / (seconds / 60));
    const acc = Math.round((s.chars / (s.chars + s.errors)) * 100);
    const stars = acc >= 98 ? 3 : acc >= 94 ? 2 : acc >= 88 ? 1 : 0;
    if (s.custom) { s.custom.finish({ seconds, apm, acc, errors: s.errors, chars: s.chars, problems: s.problems, parts: s.parts, partSecs: s.partSecs, partErr: s.partErr }); return; }
    if (s.training) {
      const keys = s.training;
      Results.show({
        mode: 'lesson',
        title: acc >= 94 ? 'Schwächen-Training geschafft! 💪' : 'Weiter so – übe die Tasten noch einmal',
        stars,
        detail: `Schwächen-Training: ${keys.map(k => k.toUpperCase()).join(' ')}`,
        stats: [['Anschläge/Min', apm, 'apm'], ['Genauigkeit', acc + ' %', 'acc'], ['Fehler', s.errors], ['Zeichen', s.chars], ['Teile', s.parts.length]],
        metrics: { apm, acc },
        extra: { keys: s.chars, lessonId: 'training', stars },
        problems: Results.problemList(s.problems),
        settings: [['Übung', 'Schwächen-Training (Problem-Tasten der letzten Runden)'], ['Tasten', keys.join(' ')],
          ['Tastatur-Hilfe', s.opts.kb ? 'ja' : 'nein'], ['Finger-Hinweis', s.opts.finger ? 'ja' : 'nein']],
        seconds,
        again: () => startTraining(keys),
        next: null
      });
      return;
    }
    const lvl = LEVELS[s.levelIndex];
    const prog = progress();
    const old = prog[lvl.id];
    if (!old || stars > old.stars || (stars === old.stars && apm > old.apm)) {
      prog[lvl.id] = { stars, apm, acc };
      Store.set('lessonProgress', prog);
    }
    const idx = s.levelIndex;
    const hasNext = idx + 1 < LEVELS.length;
    const firstPass = stars >= 2 && (!old || old.stars < 2);
    Results.show({
      mode: 'lesson',
      title: stars >= 2 ? `Lektion ${idx + 1} geschafft! 🎉` : stars === 1 ? 'Gut! Noch einmal für mehr Sterne?' : 'Übe diese Lektion noch einmal',
      stars,
      detail: `Lektion ${idx + 1}: ${lvl.name}`,
      stats: [['Anschläge/Min', apm, 'apm'], ['Genauigkeit', acc + ' %', 'acc'], ['Fehler', s.errors], ['Zeichen', s.chars], ['Teile', s.parts.length]],
      metrics: { apm, acc },
      extra: { keys: s.chars, lessonId: lvl.id, stars },
      problems: Results.problemList(s.problems),
      settings: [
        ['Lektion', `${idx + 1}: ${lvl.name}`],
        ['Übungsteile', s.parts.map(p => p.title.replace(/:.*/, '')).join(', ')],
        ['Tastatur-Hilfe', s.opts.kb ? 'ja' : 'nein'],
        ['Finger-Hinweis', s.opts.finger ? 'ja' : 'nein'],
        ['Fehler', 'Cursor wartet, bis die richtige Taste gedrückt wird']
      ],
      seconds,
      again: () => start(idx),
      next: hasNext && stars >= 2 ? { label: 'Nächste Lektion →', fn: () => start(idx + 1) } : null
    });
    if (firstPass && lvl.add) setTimeout(() => showNewKeys(idx), 700);
  }

  // ---------- Gelernte Tasten ----------
  // Eine Lektion gilt als abgeschlossen ab 2 Sternen (wie im Lernweg).
  function done(i) { const p = progress()[LEVELS[i].id]; return !!p && p.stars >= 2; }
  function learnedKeys() {
    const set = new Set();
    LEVELS.forEach((l, i) => { if (done(i) && (l.type === 'keys' || l.type === 'digits')) [...l.add].forEach(c => set.add(c)); });
    return set;
  }
  function lessonFor(ch) { return LEVELS.findIndex(l => (l.type === 'keys' || l.type === 'digits') && l.add.includes(ch)); }

  // Hinweis vor einem Spiel: Sind Tasten dabei, deren Lektion noch fehlt? Gibt {html, first} oder null zurück.
  function missingHint(keys, capitals, allLetters) {
    const learned = learnedKeys();
    const byLesson = {};
    const list = allLetters ? [...charsUpTo(LEVELS.findIndex(l => l.id === 'w04'))] : [...keys];
    for (const c of new Set(list.map(x => x.toLowerCase()))) {
      if (c === ' ' || learned.has(c)) continue;
      const i = lessonFor(c);
      if (i < 0) continue;
      (byLesson[i] = byLesson[i] || []).push(c);
    }
    const rows = Object.keys(byLesson).map(Number).sort((a, b) => a - b)
      .map(i => `<li><b>${byLesson[i].map(c => `<span class="kchip">${escapeHTML(c)}</span>`).join(' ')}</b> → Lektion ${i + 1}: ${escapeHTML(LEVELS[i].name)}</li>`);
    const shiftIdx = LEVELS.findIndex(l => l.type === 'shift');
    if (capitals && shiftIdx >= 0 && !done(shiftIdx)) rows.push(`<li><b><span class="kchip">⇧</span> Großbuchstaben</b> → Lektion ${shiftIdx + 1}: ${escapeHTML(LEVELS[shiftIdx].name)}</li>`);
    if (!rows.length) return null;
    const idxs = Object.keys(byLesson).map(Number);
    if (capitals && shiftIdx >= 0 && !done(shiftIdx)) idxs.push(shiftIdx);
    return { html: `<ul class="hint-list">${rows.join('')}</ul>`, first: Math.min(...idxs) };
  }

  // Animation nach einer geschafften Lektion: die neuen Tasten erscheinen auf der Tastatur
  function showNewKeys(idx) {
    const lvl = LEVELS[idx];
    const isShift = lvl.type === 'shift';
    const newKeys = [...new Set([...lvl.add].map(c => c.toLowerCase()))];
    const before = new Set(); LEVELS.slice(0, idx).forEach(l => { if (l.type === 'keys' || l.type === 'digits') [...l.add].forEach(c => before.add(c)); });
    App.modal(`<div class="newkeys">
      <div class="newkeys-burst">🎉</div>
      <h2>Neue Tasten gelernt!</h2>
      <p>Lektion ${idx + 1}: <b>${escapeHTML(lvl.name)}</b></p>
      <div class="newkeys-chips">${isShift ? '<span class="kchip big">⇧</span>' : newKeys.map(c => `<span class="kchip big">${escapeHTML(c === ' ' ? '␣' : c.toUpperCase())}</span>`).join('')}</div>
      <div id="newkeys-kb"></div>
      <p class="muted">Grau: noch nicht gelernt · Farbig: kannst du schon · Leuchtend: neu dazu</p>
    </div>`, [{ label: 'Super, weiter! ▶', cls: 'primary' }], () => {
      const kb = new ScreenKeyboard(document.getElementById('newkeys-kb'), { picker: true });
      kb.showSelected([...before].join(''));
      const targets = isShift ? ['ShiftL', 'ShiftR'] : newKeys;
      targets.forEach((k, i) => setTimeout(() => {
        const el = kb.keys[k];
        if (!el) return;
        el.classList.add('on', 'new-key');
        Sound.pop();
      }, 600 + i * 450));
      setTimeout(() => Sound.fanfare(), 700 + targets.length * 450);
    });
  }

  return { init, start, startTraining, startCustom, makeTraining, wordsWith, weakKeys, progress, learnedKeys, missingHint, showNewKeys };
})();
