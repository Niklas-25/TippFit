// =====================================================================
// ERGEBNIS-SEITE (für alle Modi gleich)
// Speichert die Runde im Verlauf, zeigt Rekorde, Lernkurve und
// bietet den PDF-Lernnachweis an.
// =====================================================================

const Results = (() => {
  let lastSession = null;
  let againFn = null, extraFn = null, trainFn = null;
  const $ = id => document.getElementById(id);

  // Aus {zeichen: anzahl} eine sortierte Liste machen
  function problemList(map, labelFn) {
    return Object.entries(map || {})
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([key, n]) => ({ key, label: labelFn ? labelFn(n) : n + '× falsch' }));
  }

  /*
    opts = {
      mode, title, stars (optional),
      stats: [[Beschriftung, Wert, metrikName?], ...],
      metrics: { apm: 123, acc: 97, ... }   -> für Rekorde und Lernkurve
      problems: [{key, label}],
      problemsNote: 'Text, falls es keine Problem-Tasten gibt' (optional)
      settings: [[Name, Wert], ...],
      seconds: Übungszeit,
      again: Funktion, extra: {label, fn}
    }
  */
  function show(opts) {
    if (Tour.active()) { App.show('home'); return; }   // Anleitung: zählt nicht
    if (Play.stopped()) return;   // weggehämmerte Runde: zählt nicht
    opts = Object.assign({}, opts, { seconds: Play.practice(opts.seconds || 0), extra: Object.assign({}, opts.extra), metrics: Object.assign({}, opts.metrics), settings: (opts.settings || []).slice() });
    if (opts.settings.some(([k, v]) => k === 'Tastatur-Hilfe' && v === 'nein')) opts.extra.blind = 1;   // ohne Bildschirm-Tastatur gespielt
    if (Play.tapped()) { opts.extra.touch = true; opts.settings.push(['Eingabe', 'auf dem Bildschirm angetippt (Handy oder Tablet), nicht mit einer Tastatur']); }
    const extraNotes = [];
    // Mehr, als ein Mensch schaffen kann (z. B. mit einem Tipp-Programm): kein Bestwert, keine Münzen
    for (const k of ['apm', 'wpm']) if (opts.metrics[k] > METRIC_LIMITS[k]) { opts.metrics[k] = METRIC_LIMITS[k]; opts.extra.noScore = true; if (!extraNotes.length) extraNotes.push('🤖 So schnell kann niemand tippen. Diese Runde zählt nicht für Bestwerte, Münzen und Erfolge.'); }
    if (opts.metrics.score >= METRIC_LIMITS.score) {
      opts.metrics.score = METRIC_LIMITS.score;
      extraNotes.push('👑 <b>Unglaublich! Du hast das Ende der Punkte erreicht.</b> Mehr geht nicht. Dafür gibt es eine Schatzkiste voller Münzen!');
    }
    const session = {
      mode: opts.mode,
      title: opts.title,
      detail: opts.detail || '',
      name: Profile.has() ? App.playerName() : '',
      klasse: App.playerClass(),
      date: new Date().toISOString(),
      seconds: Math.round(opts.seconds || 0),
      metrics: opts.metrics,
      stats: opts.stats.map(([l, v, m]) => [l, String(v), m || null]),
      settings: opts.settings || [],
      problems: opts.problems || [],
      stars: opts.stars,
      extra: opts.extra || {}
    };
    const hadBefore = History.forMode(opts.mode).length > 0;
    // Abbrüche unter 30 Sekunden zählen nicht (kein Speichern, kein PDF).
    // Wer innerhalb der Zeit verliert (Herzen weg), wird aber immer gewertet.
    const MIN_ABORT = 30;
    const tooShort = opts.aborted && session.seconds < MIN_ABORT;
    // Fast nichts getippt: Das ist keine Runde (z. B. Tempo-Test mit einer einzigen Taste)
    const least = { speed: 30, words: 30, weak: 20, race: 5, flight: 5 }[opts.mode] || 1;
    const empty = !tooShort && (opts.extra.keys !== undefined || opts.extra.hits !== undefined) && Math.max(opts.extra.keys || 0, opts.extra.hits || 0) < least;
    // Tempo-Test mit fast nur falschen Tasten: willkürlich gehämmert (nicht in der Prüfung, dort entscheidet die Lehrkraft)
    const mashed = opts.mode === 'speed' && !opts.extra.exam && session.metrics.acc < 35 && !empty;
    const saved = session.seconds >= 3 && !tooShort && !empty && !mashed;
    Level.remember();
    const skinsBefore = Cosmetics.snapshot();
    const newRecords = saved ? History.add(session) : [];
    const lost = saved && History.unsaved;   // Speicher voll: Runde zählt nur bis zum Schließen des Browsers
    if (saved) Backup.afterRound();
    const newSkins = saved ? Cosmetics.newSince(skinsBefore) : [];
    if (saved && opts.typedLog) Profile.storeTypedLog(session.id, opts.typedLog);
    const balanceBefore = Shop.earned() - (saved ? Shop.forRound(session) : 0);
    session.newRecords = newRecords;
    const newAch = saved ? Achievements.check() : [];
    const coins = saved ? Math.round((Shop.earned() - balanceBefore) * 10) / 10 : 0;
    $('res-coins').classList.toggle('hidden', !(coins > 0));
    $('res-coins').textContent = `🪙 +${String(coins).replace('.', ',')} Münzen für diese Runde` + (newAch.length ? ' (inklusive Erfolge)' : '') + ` · Kontostand: ${Shop.balance()}`;
    Shop.refreshChip();
    lastSession = saved ? Object.assign({}, session, { typedLog: opts.typedLog || null }) : null;
    $('res-pdf').classList.toggle('hidden', !saved);
    const note = $('res-short');
    note.classList.toggle('hidden', !tooShort && !empty && !mashed);
    if (mashed) note.textContent = '🛑 Fast alle Tasten waren falsch. So eine Runde zählt nicht und wird nicht gespeichert. Tippe lieber langsam und richtig.';
    if (empty) note.textContent = `⏹️ Es wurde${least === 1 ? ' keine Taste' : `n weniger als ${least} Tasten`} richtig getippt. Darum zählt diese Runde nicht und erscheint nicht im Fortschritt.`;
    if (tooShort) note.textContent = `⏹️ Nach ${session.seconds} s abgebrochen – Runden, die vor ${MIN_ABORT} Sekunden abgebrochen werden, ` +
      'erscheinen nicht im Fortschritt und haben keinen PDF-Nachweis.';

    const box = $('res-notice'), notes = (Array.isArray(opts.notice) ? opts.notice : opts.notice ? [opts.notice] : []).slice();
    const lv = saved ? Level.changed() : ''; if (lv) notes.push(lv);
    notes.unshift(...extraNotes);
    if (saved && Play.slow() && Settings.get().perf !== 'on') notes.push('🐢 Das Bild lief bei dieser Runde nicht flüssig. Mit sparsamen Hintergründen fühlt sich das Spiel besser an. <button type="button" class="btn small primary" data-perf>Sparmodus einschalten</button>');
    if (saved && !Profile.has()) notes.push('✏️ Diese Runde hat noch keinen Namen. Für einen Lernnachweis brauchst du einen. <button type="button" class="btn small secondary" data-name>Namen eintragen</button>');
    if (lost) notes.unshift('⚠️ <b>Diese Runde konnte nicht dauerhaft gespeichert werden</b>, weil der Speicher des Browsers voll ist. Sichere deinen Fortschritt jetzt als Datei, dort ist sie dabei.');
    box.innerHTML = notes.map(n => `<div>${n}</div>`).join('');
    box.classList.toggle('hidden', !notes.length);
    const bp = box.querySelector('[data-perf]'), bn = box.querySelector('[data-name]');
    if (bp) bp.onclick = () => { Settings.set({ perf: 'on' }); Settings.applyTheme(); bp.parentNode.textContent = '✅ Der Sparmodus ist an. Ändern kannst du das unter Einstellungen → Hintergrund.'; };
    if (bn) bn.onclick = () => Profile.askName(() => { bn.parentNode.textContent = '✅ Der Name ist gespeichert.'; if (lastSession) { lastSession.name = App.playerName(); lastSession.klasse = App.playerClass(); } });
    if (saved) Breather.afterRound(session.seconds);
    if (saved) Backup.resultHint($('res-backup')); else $('res-backup').classList.add('hidden');

    $('res-title').textContent = opts.title;
    $('res-hero').innerHTML = opts.hero || '';
    $('res-hero').classList.toggle('hidden', !opts.hero);
    $('res-review-body').innerHTML = opts.review || '';
    $('res-review').querySelector('h3').textContent = opts.reviewTitle || '📝 Korrektur';
    $('res-review').classList.toggle('hidden', !opts.review);
    $('res-stars').textContent = opts.stars === undefined ? '' : '⭐'.repeat(opts.stars) + '☆'.repeat(3 - opts.stars);

    const rec = $('res-record');
    const hiddenMode = !!MODES[opts.mode].hidden;   // z. B. Schwächentraining: ohne Rekorde, Lernkurve und Lernnachweis
    $('res-pdf').classList.toggle('hidden', !saved || hiddenMode);
    $('res-chart').parentElement.classList.toggle('hidden', hiddenMode);
    if (!saved || hiddenMode) {
      rec.classList.add('hidden');
    } else if (newRecords.length) {
      rec.textContent = '🏆 Neuer persönlicher Rekord: ' + newRecords.map(m => MODES[opts.mode].metrics[m].label).join(', ') + '!';
      rec.classList.remove('hidden');
      Sound.fanfare();
    } else if (!hadBefore && saved) {
      rec.textContent = '🎉 Deine erste Runde in diesem Modus – ab jetzt siehst du deine Lernkurve.';
      rec.classList.remove('hidden');
    } else {
      rec.classList.add('hidden');
    }
    const achBox = $('res-achievements');
    if (newAch.length || newSkins.length) {
      // Viele Erfolge auf einmal: aufklappbar, damit das Ergebnis sichtbar bleibt
      const chips = newAch.map(a => `<span class="ach-chip">${a.icon} ${escapeHTML(a.title)}</span>`).join('');
      achBox.innerHTML = (newAch.length > 3 ? `<details><summary>🏅 <b>${newAch.length} neue Erfolge</b> (anzeigen)</summary>${chips}</details>` + Achievements.unlockNote(newAch.length)
        : newAch.length ? `<b>🏅 ${newAch.length === 1 ? 'Neuer Erfolg' : 'Neue Erfolge'}:</b> ` + chips + Achievements.unlockNote(newAch.length) : '') +
        (newSkins.length ? '<div><b>🎨 Neuer Hintergrund freigeschaltet:</b> ' + newSkins.map(t => `<span class="ach-chip">${escapeHTML(t)}</span>`).join('') + '</div>' : '');
      achBox.classList.remove('hidden');
      if (!newRecords.length) Sound.fanfare();
    } else achBox.classList.add('hidden');

    $('res-stats').innerHTML = opts.stats.map(([label, value, m]) => {
      const best = m && !hiddenMode && newRecords.includes(m);
      return `<div class="stat${best ? ' best' : ''}"${/^Anschläge\/Min/.test(label) ? ' title="richtige Zeichen pro Minute, die Umschalttaste zählt nicht extra"' : ''}><b>${escapeHTML(value)}</b><small>${escapeHTML(label)}${best ? ' 🏆' : ''}</small></div>`;
    }).join('');

    $('res-problems').innerHTML = session.problems.length
      ? '<p>Diese Tasten solltest du noch üben:</p>' +
        session.problems.map(p => `<span class="pkey" title="${escapeHTML(p.label)}">${p.key === ' ' ? '␣' : escapeHTML(p.key)} <small>${escapeHTML(p.label)}</small></span>`).join('')
      : `<p>${opts.problemsNote || 'Keine Problem-Tasten – klasse! 👏'}</p>`;

    $('res-settings').innerHTML = [['Übungszeit', formatDuration(session.seconds)], ...session.settings]
      .map(([k, v]) => `<li><b>${escapeHTML(k)}:</b> ${escapeHTML(v)}</li>`).join('');

    $('res-chart-title').textContent = `📈 Deine Lernkurve – ${MODES[opts.mode].label}`;
    if (!hiddenMode) renderChart($('res-chart'), chartData(opts.mode));

    // v24: „Nochmal“ führt bei Spielen ins Spielmenü (die Einstellungsseite mit „Los geht's“)
    const menuId = opts.menu || (opts.mode === 'reactwords' ? 'reaction' : opts.mode);
    const toMenu = typeof Games !== 'undefined' && Games.get(menuId);
    againFn = toMenu ? () => Games.open(menuId) : opts.again;
    $('res-again').textContent = toMenu ? '↻ Nochmal (zum Spielmenü)' : '↻ Nochmal';
    // Problem-Tasten dieser Runde gleich gezielt üben
    const trainKeys = [...new Set(session.problems.map(p => String(p.key).toLowerCase()).filter(k => k.length === 1 && PICKABLE.includes(k)))].slice(0, 6);
    $('res-train').classList.toggle('hidden', !trainKeys.length);
    trainFn = trainKeys.length ? () => Lessons.startTraining(trainKeys) : null;
    extraFn = opts.next ? opts.next.fn : null;
    $('res-extra').classList.toggle('hidden', !opts.next);
    if (opts.next) $('res-extra').textContent = opts.next.label;
    // Der sinnvollste nächste Schritt ist der farbige Knopf und steht auch oben: weiter, Fehler-Tasten üben oder noch einmal
    const main = opts.focus === 'next' && opts.next ? 'res-extra' : opts.focus === 'train' && trainKeys.length ? 'res-train' : 'res-again';
    ['res-again', 'res-extra', 'res-train'].forEach(id => { $(id).classList.toggle('primary', id === main); $(id).classList.toggle('secondary', id !== main); });
    const top = $('res-top');
    top.textContent = $(main).textContent; top.onclick = () => $(main).click();
    top.classList.toggle('hidden', !opts.focus);
    App.show('results');
    App.pauseKeys(1500);
  }

  function formatDuration(sec) {
    const m = Math.floor(sec / 60), s = sec % 60;
    return m ? `${m} min ${s} s` : `${s} s`;
  }

  function init() {
    $('res-again').addEventListener('click', () => againFn && againFn());
    $('res-extra').addEventListener('click', () => extraFn && extraFn());
    $('res-train').addEventListener('click', () => trainFn && trainFn());
    $('res-pdf').addEventListener('click', () => lastSession && PDF.session(lastSession));
  }

  return { init, show, problemList, formatDuration };
})();
