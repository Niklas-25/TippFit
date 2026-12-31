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
  // Hilfen: Tastatur, Finger-Hinweis, Hände, Vorlesen. Mit steigendem Niveau schaltet die App sie nach und nach ab (abschaltbar).
  function opts() {
    const o = Object.assign({ kb: true, finger: true, hands: true, voice: false }, Store.get('lessonOptions', {}));
    if (Level.on() && o.lv !== Level.stage()) {
      const first = o.lv === undefined, v = Level.values('lesson'), ch = [];
      for (const k in v) if (o[k] !== v[k]) { o[k] = v[k]; ch.push({ kb: 'Bildschirm-Tastatur', finger: 'Finger-Hinweis', hands: 'Hände' }[k] + (v[k] ? ' an' : ' aus')); }
      o.note = ch.length && !(first && !Level.stage()) ? `🎚️ <b>An dein Niveau angepasst</b> (${Level.label()}): ${ch.join(' · ')}. ${Level.stage() > (o.lv || 0) ? 'So lernst du, die Tasten auswendig zu finden.' : ''} Du kannst die Hilfen jederzeit wieder einschalten.` : '';
      o.lv = Level.stage();
      Store.set('lessonOptions', o);
    }
    return o;
  }

  function progress() { return Store.get('lessonProgress', {}); }

  function init() {
    keyboard = new ScreenKeyboard($('lesson-kb'));
    $('lh-quit').addEventListener('click', askQuit);
    $('lh-grip').addEventListener('click', () => { if (s && s.levelIndex >= 0) { pauseHook.pause(); showGrip(s.levelIndex, () => pauseHook.resume()); } });
    const save = () => Store.set('lessonOptions', Object.assign(opts(), { kb: $('lo-kb').checked, finger: $('lo-finger').checked, hands: $('lo-hands').checked, voice: $('lo-voice').checked, note: '' }));
    ['kb', 'finger', 'hands', 'voice'].forEach(k => $('lo-' + k).addEventListener('change', save));
    if (!Speak.ok) $('lo-voice').closest('label').classList.add('hidden');
    App.onLeave('lesson', () => { Speak.stop(); saveDraft(); logOpen(); if (hands) { hands.remove(); hands = null; } });
    window.addEventListener('pagehide', () => { if (App.current() === 'lesson') { saveDraft(); logOpen(); } });
    App.onEnter('lesson-select', renderList);
  }

  function renderList() {
    const o = opts();
    ['kb', 'finger', 'hands', 'voice'].forEach(k => { $('lo-' + k).checked = !!o[k]; });
    $('lo-note').innerHTML = o.note || ''; $('lo-note').classList.toggle('hidden', !o.note);
    const prog = progress(), dr = draft(), advOpen = advUnlocked();
    const list = $('lesson-list');
    list.innerHTML = '';
    const weak = weakKeys();
    if (weak.length) {
      const t = document.createElement('button');
      t.className = 'lesson-card training-card';
      t.style.setProperty('--c', '#f4a340');
      t.innerHTML = `<div class="num">🎯 Mein Schwächen-Training</div>
        <div class="keys">${weak.map(k => escapeHTML(upperKey(k))).join(' ')}</div>
        <div class="best">Deine häufigsten Fehler-Tasten der letzten Runden – gezielt üben</div>`;
      t.addEventListener('click', () => startTraining(weak));
      list.appendChild(t);
    }
    LEVELS.forEach((l, i) => {
      if (l.adv && !advOpen) return;      // Zusatzlektionen erst, wenn alle anderen ⭐⭐ haben
      const p = prog[l.id];
      const first = l.add ? keyFor(l.add[0]).base : 'f';
      const color = l.type === 'review' ? '#9aa7ba' : l.adv ? '#d9a521' : FINGER_COLORS[fingerOf(first)] || '#3a6ff7';
      const btn = document.createElement('button');
      btn.className = 'lesson-card';
      btn.style.setProperty('--c', color);
      btn.innerHTML = `<div class="num">${l.adv ? '🎓 ' : ''}Lektion ${i + 1} · ${escapeHTML(l.name)}</div>
        <div class="keys">${escapeHTML(levelKeysLabel(i))}</div>
        <div class="best">${p ? '⭐'.repeat(p.stars) + '☆'.repeat(3 - p.stars) + ` · ${escapeHTML(p.apm)} A/min · ${Genau.text(+p.acc)}` : 'noch nicht geübt'}${dr && dr.id === l.id ? `<br><b>⏸ angefangen: weiter bei Teil ${dr.part + 1} von ${dr.parts.length}</b>` : ''}</div>`;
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
    // reihum aus einem gemischten Stapel: erst wenn alle dran waren, kommt ein Wort noch einmal
    const out = [];
    let bag = [];
    while (out.length < n) {
      if (!bag.length) { bag = shuffle(pool); if (bag[bag.length - 1] === out[out.length - 1]) bag.reverse(); }
      out.push(bag.pop());
    }
    return out;
  }

  // Prüfsatz am Ende jeder Lektion: immer derselbe kurze Text aus den Tasten der Grundstellung.
  // Nur so lässt sich das Tempo von Lektion zu Lektion fair vergleichen (Lernkurve, W7).
  const CHECK = 'das ja als lass das fall ja all das als da lass ja fall';
  const advUnlocked = () => { const p = progress(); return BASE_LEVELS.every(l => p[l.id] && p[l.id].stars >= 2); };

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
      const tipShift = `Der kleine Finger der ${side}n Hand rutscht von ${upperKey(pinky)} schräg nach unten auf ⇧ und hält sie fest. Erst dann drückt die andere Hand den Buchstaben. Danach sofort zurück auf ${upperKey(pinky)}.`;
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
    } else if (l.type === 'special') {
      const sp = SPECIAL[l.id];
      if (l.add) {
        const cs = [...l.add], h = c => HOME_KEYS[fingerOf(keyFor(c).base)] || 'f';
        add('Der Weg zum Zeichen', cs.flatMap(c => rep(h(c) + c + h(c), 3)), sp.tip);
        add('Zeichen im Wechsel', shuffle(cs.concat(cs, cs, cs)).map((c, i) => i % 2 ? c + h(c) : h(c) + c));
      }
      shuffle(sp.lines).slice(0, 4).forEach((t, i) => add(`Im Einsatz ${i + 1}`, t));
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
    if (parts.length) parts.push({ title: 'Prüfsatz (bei jeder Lektion gleich)', text: CHECK, tip: 'Dieser kurze Satz ist immer derselbe. So siehst du in der Lernkurve, wie du schneller wirst. Tippe ruhig und genau.', check: true });
    return parts.map(p => Object.assign(p, { text: swiss(p.text) }));
  }
  const SPECIAL = {
    x01: { tip: 'Anführungszeichen und Klammern liegen auf den Ziffern: mit der Umschalttaste der anderen Hand.', lines: ['Sie rief: "Komm schnell her!" Er sagte: "Ich bin gleich da."', 'Das Fest (am Samstag) beginnt um acht Uhr (bitte pünktlich).', 'Das Wort "Computer" kommt vom lateinischen "computare" (rechnen).', 'Wie geht\'s? Mir geht\'s gut (meistens). So steht\'s im "Tagblatt".', '"Hast du das gelesen?", fragte sie. "Klar!", sagte er (und lachte).'] },
    x02: { tip: KEYBOARD === 'ch' ? 'Das @ tippst du mit Alt Gr und 2: Der rechte Daumen hält Alt Gr fest.' : 'Das @ tippst du mit Alt Gr und Q: Der rechte Daumen hält Alt Gr fest, der linke kleine Finger drückt Q.', lines: ['info@beispiel.de und team_blau@schule.example sind Adressen.', 'Schreib an klasse_7b@beispiel.de oder an mail@beispiel.org.', 'Die Seite heißt www.beispiel.de/hilfe/tippen und ist frei.', 'Speichere die Datei unter bilder/ausflug_berg/foto_01.jpg ab.', 'Vor dem @ steht der Name, nach dem @ steht der Anbieter.'] },
    x03: { tip: 'Plus und Minus liegen beim rechten kleinen Finger, das Gleichheitszeichen auf der 0.', lines: ['12 + 8 = 20 und 7 * 6 = 42 und 90 - 15 = 75', '50 % von 80 = 40, 10 % von 250 = 25, 25 % von 200 = 50', '3 * 4 + 5 = 17, aber 3 + 4 * 5 = 23. Punkt vor Strich!', '=A1+B1 addiert zwei Zellen, =A1*B1 nimmt sie mal.', 'Der Akku ist bei 65 %, in 20 min sind es + 30 % = 95 %.'] },
    x04: { tip: 'Das € tippst du mit Alt Gr und E: Der rechte Daumen hält Alt Gr fest.', lines: ['Das Heft kostet 2,50 €, der Stift 1,20 €. Zusammen 3,70 €.', 'In § 1 und § 2 stehen die Regeln. § 3 gilt für Gäste.', 'Müller & Sohn verkaufen Brot & Kuchen für 5 € oder 6 $.', 'Der Beitrag mit #sommer und #urlaub hat 100 Klicks.', '1 € sind ungefähr 1,10 $. Der Kurs ändert sich jeden Tag.'] },
    x05: { tip: 'Eckige und geschweifte Klammern: Alt Gr mit dem rechten Daumen festhalten, dann die Ziffer.', lines: ['<h1>Hallo</h1> <p>Das ist ein Absatz.</p>', 'liste = [1, 2, 3]; summe = liste[0] + liste[1];', 'if (a < b) { print("kleiner"); } else { print("größer"); }', 'let punkte = { anna: 12, ben: 15 }; punkte["anna"] = 20;', '<ul> <li>eins</li> <li>zwei</li> </ul>'] },
    x06: { lines: ['Bestellung Nr. 4711: 3 * 2,50 € = 7,50 € (inkl. 19 % MwSt.) - Danke!', 'Schick die Datei (max. 5 MB) bis 18:30 Uhr an team_rot@beispiel.de!', '"Wer übt, gewinnt!" - das gilt zu 100 %, sagt Frau König & ihr Team.', 'Passwort-Tipp: 12 Zeichen, z. B. mit #, %, & und § - aber nie "1234"!', 'Termin: 24.05. um 9:15 Uhr, Raum B/12 (1. Stock), Kosten: 8 €.', 'if (note <= 2) { text = "Super!"; } else { text = "Weiter üben!"; }'] }
  };

  // ---------- Angefangene Lektion ----------
  // Nach jedem Teil wird gespeichert: Wer aufhört oder neu lädt, macht beim angefangenen Teil weiter.
  const draft = () => { const d = Store.get('lessonDraft', null); return d && Array.isArray(d.parts) && d.parts.every(p => p && typeof p.text === 'string') && LEVELS.some(l => l.id === d.id) && d.part > 0 && d.part < d.parts.length ? d : null; };
  function saveDraft() {
    if (!s || s.levelIndex < 0 || s.done || !s.part) return;
    const b = s.base;    // Stand am Anfang des laufenden Teils
    Store.set('lessonDraft', { id: LEVELS[s.levelIndex].id, parts: s.parts, part: s.part, chars: b.chars, errors: b.errors, secs: b.secs, problems: b.problems, check: s.check || null });
  }
  // Übungszeit, die noch in keiner Runde steckt, zählt ab 30 Sekunden als abgebrochene Runde (ohne Bestwerte)
  function logOpen() {
    if (!s || s.levelIndex < 0 || s.done || s.startTime === null) return;
    const secs = ((s.pausedAt || performance.now()) - s.startTime) / 1000 - s.logged.secs, keys = s.sitChars - s.logged.keys, bad = s.sitErrors - s.logged.bad;
    if (secs < 30 || keys < 5) return;
    s.logged = { secs: s.logged.secs + secs, keys: s.sitChars, bad: s.sitErrors };
    const l = LEVELS[s.levelIndex], apm = Math.round(keys / (secs / 60)), acc = Genau.of(keys, keys + bad);
    History.add({ mode: 'lesson', title: 'Lektion unterbrochen', detail: `Lektion ${s.levelIndex + 1}: ${l.name} (bis Teil ${s.part + 1})`, name: App.playerName(), klasse: App.playerClass(), date: new Date().toISOString(),
      seconds: Math.round(secs), metrics: { apm, acc }, stats: [['Anschläge/Min', String(apm), 'apm'], ['Genauigkeit', Genau.text(acc), 'acc'], ['Fehler', String(bad), null]], settings: [], problems: Results.problemList(s.problems), extra: { keys, lessonId: l.id, noScore: true, part: true } });
    Backup.afterRound();
  }
  function askQuit() {
    if (!s) return App.show('lesson-select');
    if (s.custom) return quitCustom();
    if (s.startTime === null || s.training) { App.show('lesson-select'); return; }
    pauseHook.pause();
    App.modal(`<h2>⏸ Wirklich aufhören?</h2><p>${s.part ? `Dein Stand bleibt gespeichert: Beim nächsten Mal geht es bei <b>Teil ${s.part + 1} von ${s.parts.length}</b> weiter.` : 'Du bist noch in Teil 1. Beim nächsten Mal beginnt die Lektion von vorne.'} Deine Übungszeit zählt ab 30 Sekunden trotzdem.</p>`,
      [{ label: '🚪 Aufhören', cls: 'secondary', fn: () => App.show('lesson-select') }, { label: '▶ Weiter üben', cls: 'primary', esc: true, fn: () => { pauseHook.resume(); App.setKeyHandler(onKey); } }]);
  }

  // ---------- Griff zeigen: Hände legen sich auf die Tastatur und gehen den Weg zur neuen Taste ----------
  function showGrip(i, then) {
    const l = LEVELS[i];
    let H = null, timer = null, stop = false;
    const steps = [];
    const lower = c => c.toLowerCase();
    steps.push([null, i === 0 ? 'Die Finger legen sich auf die <b>Grundstellung</b>: links <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> <kbd>F</kbd>, rechts <kbd>J</kbd> <kbd>K</kbd> <kbd>L</kbd> <kbd>Ö</kbd>. Auf <kbd>F</kbd> und <kbd>J</kbd> fühlst du kleine Erhebungen.' : 'Zuerst liegen alle Finger auf der <b>Grundstellung</b>. Fühle <kbd>F</kbd> und <kbd>J</kbd>.', 2600]);
    const list = l.type === 'shift' ? [...l.add].slice(0, 4) : [...l.add];
    for (const c of list) {
      const f = fingerOf(keyFor(c).base), hk = HOME_KEYS[f];
      if (i === 0) { steps.push([c, fingerHintHTML(c), 1300, true]); continue; }
      const way = l.type === 'digits' ? [PATH[c][1]] : [];
      const text = l.type === 'shift' ? fingerHintHTML(c) + '. Erst ⇧ festhalten, dann den Buchstaben.' : `${fingerHintHTML(c)}: von <kbd>${escapeHTML(upperKey(hk))}</kbd> zu <kbd>${escapeHTML(upperKey(c))}</kbd> und wieder zurück.`;
      for (let k = 0; k < 2; k++) { for (const w of way) steps.push([w, text, 600]); steps.push([c, text, 1300, true]); steps.push([null, text, 900]); }
    }
    steps.push([null, 'Die anderen Finger bleiben immer liegen. <b>Jetzt du!</b>', 2500]);
    App.modal(`<h2>🖐️ So gehen deine Finger</h2><p class="muted">Lektion ${i + 1}: ${escapeHTML(l.name)}</p><p class="grip-say" id="grip-say" aria-live="polite"></p><div id="grip-kb" class="grip-kb"></div>`,
      [{ label: '↻ Noch einmal', keep: true, fn: () => run(0) }, { label: "▶ Los geht's", cls: 'primary', esc: true }], box => {
        box.classList.add('grip-box');
        const kb = new ScreenKeyboard(document.getElementById('grip-kb'));
        H = new Hands(kb); H.kbRef = kb; H.enter();
        const voice = opts().voice;
        run = n => {
          clearTimeout(timer); if (stop) return;
          if (n >= steps.length) return;
          const [c, text, ms, press] = steps[n], say = document.getElementById('grip-say');
          if (n === 0) H.enter();
          if (say && say.dataset.t !== text) { say.dataset.t = text; say.innerHTML = text; if (voice) Speak.say(text); }
          if (c === null) H.home(); else H.point(c);
          kb.setTarget(c === null ? undefined : c);
          if (press) setTimeout(() => { if (!stop) { H.press(); kb.press(c); } }, 520);
          timer = setTimeout(() => run(n + 1), voice ? Math.max(ms, 1500) : ms);
        };
        run(0);
      });
    App.onModalClose(() => { stop = true; clearTimeout(timer); Speak.stop(); if (H) H.remove(); if (then) then(); });
  }
  let run = () => {};
  let hands = null;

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
    const letters = knownLetters(keys);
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
    else if (wk.length) { add('Silben mit Tasten, die du schon kennst', syllables(letters, wk, 16)); add('Zum Schluss: noch einmal gemischt', syllables(letters, wk, 16)); }
    else if (digits.length) add('Zahlen', Array.from({ length: 14 }, () => Array.from({ length: 2 + Math.floor(Math.random() * 3) }, () => randomItem(digits)).join('')));
    return parts;
  }
  // Buchstaben, die in Übungen vorkommen dürfen: gelernte, dazu die Übungstasten selbst.
  // Wer noch keine Lektion geschafft hat, bekommt die Grundstellung.
  function knownLetters(keys) {
    const all = [...PICKABLE].filter(c => /[a-zäöüß,.\-]/.test(c)), k = learnedKeys();
    if (all.filter(c => k.has(c)).length < 4) [...'asdfjklö'].forEach(c => k.add(c));
    (keys || []).forEach(c => k.add(c));
    return all.filter(c => k.has(c));
  }
  function startTraining(keys) {
    keys = keys || weakKeys();
    if (!keys.length) return;
    if (!Profile.require(() => startTraining(keys))) return;
    const o = opts();
    const parts = makeTraining(keys);
    s = { levelIndex: -1, training: keys, parts, part: 0, pos: 0, errors: 0, chars: 0, problems: {},
      startTime: null, opts: o, totalChars: parts.reduce((a, p) => a + p.text.length, 0), doneChars: 0 };
    $('lh-title').textContent = `🎯 Schwächen-Training: ${keys.map(upperKey).join(' ')}`;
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
    const apm = Math.round(s.chars / (secs / 60)), acc = Genau.of(s.chars, s.chars + s.errors);
    s.custom.finish({ aborted: true, seconds: secs, apm, acc, errors: s.errors, chars: s.chars, problems: s.problems, parts: s.parts, partSecs: s.partSecs, partErr: s.partErr });
  }

  // ---------- Üben ----------
  function start(levelIndex, fresh) {
    if (window.Tour && Tour.active()) { begin(levelIndex, null); return; }
    if (!Profile.require(() => start(levelIndex, fresh))) return;
    const id = LEVELS[levelIndex].id, d = draft();
    if (d && d.id === id && !fresh) {
      App.modal(`<h2>⏸ Weitermachen?</h2><p>Du hast diese Lektion schon angefangen und bist bei <b>Teil ${d.part + 1} von ${d.parts.length}</b>: ${escapeHTML(d.parts[d.part].title || '')}</p>`,
        [{ label: '↻ Von vorne', fn: () => { Store.remove('lessonDraft'); start(levelIndex, true); } }, { label: `▶ Weiter bei Teil ${d.part + 1}`, cls: 'primary', fn: () => begin(levelIndex, d) }]);
      return;
    }
    begin(levelIndex, null);
  }
  function begin(levelIndex, d) {
    const o = opts();
    const parts = d ? d.parts : makeParts(levelIndex);
    const before = d ? parts.slice(0, d.part).reduce((a, p) => a + p.text.length, 0) : 0;
    s = {
      levelIndex, parts, part: d ? d.part : 0, pos: 0, errors: d ? d.errors : 0, chars: d ? d.chars : 0, problems: d ? Object.assign({}, d.problems) : {},
      startTime: null, opts: o, totalChars: parts.reduce((a, p) => a + p.text.length, 0), doneChars: before,
      preSecs: d ? d.secs : 0, sitChars: 0, sitErrors: 0, logged: { secs: 0, keys: 0, bad: 0 }, check: d ? d.check : null
    };
    s.base = { chars: s.chars, errors: s.errors, secs: s.preSecs, problems: Object.assign({}, s.problems) };
    $('lh-title').textContent = `Lektion ${levelIndex + 1}: ${LEVELS[levelIndex].name}`;
    App.show('lesson');
    $('lesson-kb').classList.toggle('hidden', !o.kb);
    $('lesson-finger').classList.toggle('hidden', !o.finger);
    loadPart();
    App.setKeyHandler(onKey);
    // Beim ersten Mal zeigen die Hände den neuen Griff
    const l = LEVELS[levelIndex], seen = Store.get('gripSeen', {}) || {};
    if (l.add && !d && !seen[l.id] && !(window.Tour && Tour.active())) { seen[l.id] = 1; Store.set('gripSeen', seen); showGrip(levelIndex); }
  }

  function setupHands() {
    const want = s.opts.kb && s.opts.hands;
    if (hands && !want) { hands.remove(); hands = null; }
    if (!hands && want) { hands = new Hands(keyboard); hands.enter(); }
    $('lh-grip').classList.toggle('hidden', !(s.levelIndex >= 0 && LEVELS[s.levelIndex].add));
  }
  // Vorlesen: ganze Wörter am Wortanfang, bei Griffübungen jede neue Taste einzeln. Weiter geht es erst mit dem Tippen.
  function speakAt() {
    if (!s.opts.voice || !Speak.ok) return;
    const p = s.parts[s.part], t = s.text, i = s.pos, c = t[i];
    if (c === undefined) return;
    if (p.words === undefined) { const w = t.split(' '); p.words = w.filter(x => wordSet().has(x.replace(/[.,!?;:"]/g, ''))).length >= w.length * 0.6; }
    if (p.words) { if (c !== ' ' && (i === 0 || t[i - 1] === ' ')) Speak.say(t.slice(i).split(' ')[0].replace(/^["(]+|["),;:]+$/g, ''), { whole: true }); }
    else if (i === 0 || t[i - 1] !== c) Speak.say(Speak.letter(c), { whole: true });
  }
  let _ws = null;
  const wordSet = () => _ws || (_ws = new Set(WORDS.concat(TEXTS.slice(0, 35).flatMap(t => t.text.replace(/[.,!?;:"]/g, '').split(' ')))));

  // Für die Schritt-für-Schritt-Anleitung (js/tour.js): Welche Taste ist dran, und wo steht sie?
  Play.peek.lesson = () => (s && s.text && s.pos < s.text.length ? { key: s.text[s.pos], ready: true, hits: s.chars, el: s.spans[s.pos] } : null);
  function loadPart() {
    const p = s.parts[s.part];
    if (!s.partInit) { s.partInit = true; setupHands(); $('lesson-shift').classList.add('hidden'); }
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
    s.recent = [];
    render();
    speakAt();
  }

  // Beide Hände verrutscht? Dann sind fast alle letzten Fehler die Taste gleich daneben, immer auf derselben Seite.
  function checkShift(expected, key) {
    s.recent.push(key === expected ? 0 : keyShift(expected, key) || 9);
    if (s.recent.length > 8) s.recent.shift();
    const side = [1, -1].find(d => s.recent.filter(x => x === d).length >= 5);
    if (!side) return;
    s.recent = [];
    s.slips = (s.slips || 0) + 1; s.slipDx = side;
    const box = $('lesson-shift');
    box.innerHTML = `<b>🖐️ Deine Hände sind verrutscht!</b><span>Du triffst immer die Taste <b>${side > 0 ? 'rechts' : 'links'} daneben</b>. Rutsche mit beiden Händen eine Taste nach <b>${side > 0 ? 'links' : 'rechts'}</b>: Die Zeigefinger liegen auf <kbd>F</kbd> und <kbd>J</kbd>, dort fühlst du die kleinen Striche.</span>`;
    box.classList.remove('hidden');
    s.shiftHint = s.chars;
    if (!s.opts.kb) { $('lesson-kb').classList.remove('hidden'); }
    if (hands) hands.home();
    if (s.opts.voice) Speak.say('Deine Hände sind verrutscht. Lege die Zeigefinger auf F und J.');
  }

  function onKey(key) {
    if (s && s.pausedAt && blurPaused) { blurPaused = false; pauseHook.resume(); }   // falls das Fenster ohne „focus“ zurückkam
    if (key === 'Escape') { askQuit(); return; }
    if (key.length !== 1) return;
    if (s.startTime === null) s.startTime = performance.now();
    if (s.partStart === null) s.partStart = performance.now();
    const expected = s.text[s.pos];
    if (Play.hit(key === expected)) return;
    KeyStats.key(s.custom ? 'weak' : 'lesson', expected, key);
    checkShift(expected, key);
    if (s.sitChars !== undefined) { if (key === expected) s.sitChars++; else s.sitErrors++; }
    if (key === expected) {
      if (hands) hands.press();
      if (s.shiftHint !== undefined && s.chars - s.shiftHint > 10) { $('lesson-shift').classList.add('hidden'); s.shiftHint = undefined; if (!s.opts.kb) $('lesson-kb').classList.add('hidden'); }
      if (s.opts.kb) keyboard.flash(key, true);
      s.pos++; s.chars++; s.doneChars++;
      if (key === ' ' && typeof ThemeFX !== 'undefined') ThemeFX.correct();
      if (s.pos >= s.text.length) {
        if (s.partSecs) { s.partSecs[s.part] = (performance.now() - s.partStart) / 1000; s.partErr[s.part] = s.partErrors; }
        if (s.parts[s.part].check) s.check = { apm: Math.round(s.text.length / Math.max(1, (performance.now() - s.partStart) / 60000)), acc: Genau.of(s.text.length, s.text.length + s.partErrors) };
        if (s.part + 1 < s.parts.length) {
          s.part++;
          if (s.base) { s.base = { chars: s.chars, errors: s.errors, secs: s.preSecs + (performance.now() - s.startTime) / 1000, problems: Object.assign({}, s.problems) }; saveDraft(); }
          Sound.level(); loadPart(); return;
        }
        finish();
        return;
      }
    } else {
      s.errors++; s.partErrors = (s.partErrors || 0) + 1;
      s.errorAt.add(s.pos);
      s.problems[expected] = (s.problems[expected] || 0) + 1;
      if (s.opts.kb) keyboard.flash(key, false);
      Sound.error();
      layoutHint(expected, key);
      render();
      return;
    }
    render();
    speakAt();
  }
  // Andere Tastatur eingestellt? (ö ergibt ein Zeichen, das dort auf der deutschen Tastatur nicht liegt)
  let layoutAsked = false;
  function layoutHint(want, got) {
    const en = { 'ö': ';', 'ä': "'", 'ü': '[', 'z': 'y', 'y': 'z', 'ß': '-', '-': '/' }, chs = KEYBOARD !== 'ch' && want === 'ß' && got === "'";
    s.layoutBad = en[want] === got && /[öäüß]/.test(want) ? (s.layoutBad || 0) + 1 : s.layoutBad || 0;
    if (layoutAsked || !(s.layoutBad >= 3 || chs)) return;
    layoutAsked = true; pauseHook.pause();
    App.modal(chs ? '<h2>⌨️ Schweizer Tastatur?</h2><p>Auf dieser Taste liegt bei dir kein ß. In den <b>Einstellungen → Lernen</b> kannst du „Schweiz“ wählen. Dann passen Tastaturbild und Lektionen zu deiner Tastatur, und statt ß wird ss geschrieben.</p>'
      : '<h2>⌨️ Deine Tastatur ist auf Englisch gestellt</h2><p>Du drückst die richtige Taste, aber der Computer schreibt ein anderes Zeichen. Stelle die Sprache der Tastatur auf Deutsch um: unter Windows mit <kbd>⊞ Windows</kbd> + <kbd>Leertaste</kbd>, am Mac oben rechts in der Menüleiste.</p>',
      [{ label: 'Verstanden', cls: 'primary', esc: true, fn: () => { pauseHook.resume(); App.setKeyHandler(onKey); } }]);
  }

  function render() {
    s.spans.forEach((sp, i) => {
      sp.className = i < s.pos ? (s.errorAt.has(i) ? 'done had-error' : 'done') : i === s.pos ? 'current' : '';
    });
    const next = s.text[s.pos];
    keyboard.setTarget(next);
    if (hands) hands.point(next);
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
    Speak.stop();
    s.done = true;
    const sitting = Math.max(1, (performance.now() - s.startTime) / 1000);   // nur diese Sitzung
    const seconds = sitting + (s.preSecs || 0);                               // ganze Lektion
    const apm = Math.round(s.chars / (seconds / 60));
    const acc = Genau.of(s.chars, s.chars + s.errors);
    const stars = acc >= 98 ? 3 : acc >= 94 ? 2 : acc >= 88 ? 1 : 0;
    if (s.custom) { s.custom.finish({ seconds, apm, acc, errors: s.errors, chars: s.chars, problems: s.problems, parts: s.parts, partSecs: s.partSecs, partErr: s.partErr }); return; }
    if (s.training) {
      const keys = s.training;
      Results.show({
        mode: 'lesson',
        title: acc >= 94 ? 'Schwächen-Training geschafft! 💪' : 'Weiter so – übe die Tasten noch einmal',
        stars,
        detail: `Schwächen-Training: ${keys.map(upperKey).join(' ')}`,
        stats: [['Anschläge/Min', apm, 'apm'], ['Genauigkeit', Genau.text(acc), 'acc'], ['Fehler', s.errors], ['Zeichen', s.chars], ['Teile', s.parts.length]],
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
    const slip = s.slips ? `✋ <b>Deine Hände waren ${s.slips === 1 ? 'einmal' : s.slips + '-mal'} verrutscht.</b> Die Fehler zählen trotzdem.${handSlipHTML(s.slipDx)}` : '';
    const prog = progress();
    const old = prog[lvl.id];
    if (!old || stars > old.stars || (stars === old.stars && apm > old.apm)) {
      prog[lvl.id] = { stars, apm, acc };
      Store.set('lessonProgress', prog);
    }
    Store.remove('lessonDraft');
    const idx = s.levelIndex;
    const hasNext = idx + 1 < LEVELS.length && (!LEVELS[idx + 1].adv || advUnlocked());
    // Wer zweimal nicht auf 94 % kommt, darf trotzdem weitergehen
    const tries = History.forMode('lesson').filter(r => r.extra && r.extra.lessonId === lvl.id && !r.extra.part).length + 1;
    const stuck = stars < 2 && tries >= 2;
    const allDone = lvl.id === 'a01' && stars >= 2 && advUnlocked() && !(old && old.stars >= 2);
    const firstPass = stars >= 2 && (!old || old.stars < 2);
    Results.show({
      mode: 'lesson',
      title: stars >= 2 ? `Lektion ${idx + 1} geschafft! 🎉` : stuck ? 'Gut geübt! Jetzt am besten die Fehler-Tasten' : stars === 1 ? 'Gut! Noch einmal für mehr Sterne?' : 'Übe diese Lektion noch einmal',
      focus: stars >= 2 ? 'next' : stuck ? 'train' : 'again',
      notice: [allDone ? '🎓 <b>Du hast den ganzen Lehrgang geschafft!</b> Ab jetzt gibt es in der Liste sechs Zusatzlektionen für Fortgeschrittene: @, €, Klammern und mehr.' : stuck ? '💡 Du hast diese Lektion schon mehrmals geübt. Mit „Fehler-Tasten üben“ trainierst du genau die Tasten, die noch haken. Du darfst auch schon weitergehen.' : null, slip].filter(Boolean),
      stars,
      detail: `Lektion ${idx + 1}: ${lvl.name}`,
      stats: [['Anschläge/Min', apm, 'apm'], ['Genauigkeit', Genau.text(acc), 'acc'], ['Fehler', s.errors], ['Zeichen', s.chars], ['Teile', s.parts.length]],
      metrics: { apm, acc },
      extra: { keys: s.sitChars - s.logged.keys, lessonId: lvl.id, stars, checkApm: s.check ? s.check.apm : undefined, checkAcc: s.check ? s.check.acc : undefined },
      problems: Results.problemList(s.problems),
      settings: [
        ['Lektion', `${idx + 1}: ${lvl.name}`],
        ['Übungsteile', s.parts.map(p => p.title.replace(/:.*/, '')).join(', ')],
        ['Tastatur-Hilfe', s.opts.kb ? 'ja' : 'nein'],
        ['Finger-Hinweis', s.opts.finger ? 'ja' : 'nein'],
        ['Hände', s.opts.hands ? 'ja' : 'nein'],
        ...(s.check ? [['Prüfsatz', `${s.check.apm} Anschläge/Min, ${Genau.text(s.check.acc)}`]] : []),
        ...(s.preSecs ? [['Dauer der ganzen Lektion', Results.formatDuration(Math.round(seconds))]] : []),
        ['Fehler', 'Cursor wartet, bis die richtige Taste gedrückt wird']
      ],
      seconds: sitting - s.logged.secs,
      again: () => start(idx, true),
      next: hasNext && (stars >= 2 || stuck) ? { label: 'Nächste Lektion →', fn: () => start(idx + 1) } : null
    });
    if (firstPass && lvl.add) setTimeout(() => showNewKeys(idx), 700);
  }

  // ---------- Gelernte Tasten ----------
  // Eine Lektion gilt als abgeschlossen ab 2 Sternen (wie im Lernweg).
  function done(i) { const p = progress()[LEVELS[i].id]; return !!p && p.stars >= 2; }
  function learnedKeys() {
    const set = new Set();
    LEVELS.forEach((l, i) => { if (done(i) && (l.type === 'keys' || l.type === 'digits')) [...l.add].forEach(c => set.add(c)); });
    // Wer ganze Texte flüssig tippt, kennt alle Buchstaben, auch ohne die Lektionen
    if (Level.stage() >= 4) [...charsUpTo(LEVELS.findIndex(l => l.id === 'w04'))].forEach(c => set.add(c));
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
    if (capitals && shiftIdx >= 0 && !done(shiftIdx) && Level.stage() < 4) rows.push(`<li><b><span class="kchip">⇧</span> Großbuchstaben</b> → Lektion ${shiftIdx + 1}: ${escapeHTML(LEVELS[shiftIdx].name)}</li>`);
    if (!rows.length) return null;
    const idxs = Object.keys(byLesson).map(Number);
    if (capitals && shiftIdx >= 0 && !done(shiftIdx) && Level.stage() < 4) idxs.push(shiftIdx);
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
      <div class="newkeys-chips">${isShift ? '<span class="kchip big">⇧</span>' : newKeys.map(c => `<span class="kchip big">${escapeHTML(c === ' ' ? '␣' : upperKey(c))}</span>`).join('')}</div>
      <div id="newkeys-kb"></div>
      <p class="muted">Grau: noch nicht gelernt · Farbig: kannst du schon · Leuchtend: neu dazu</p>
    </div>`, [{ label: 'Super, weiter! ▶', cls: 'primary' }], () => {
      const kb = new ScreenKeyboard(document.getElementById('newkeys-kb'), { picker: true });
      kb.showSelected([...before].join(''));
      const targets = isShift ? ['ShiftL', 'ShiftR'] : newKeys.map(k => keyFor(k).base);
      targets.forEach((k, i) => setTimeout(() => {
        const el = kb.keys[k];
        if (!el) return;
        el.classList.add('on', 'new-key');
        Sound.pop();
      }, 600 + i * 450));
      setTimeout(() => Sound.fanfare(), 700 + targets.length * 450);
    });
  }

  return { init, start, startTraining, startCustom, makeTraining, wordsWith, weakKeys, knownLetters, advUnlocked, showGrip, draft, progress, learnedKeys, missingHint, showNewKeys };
})();
