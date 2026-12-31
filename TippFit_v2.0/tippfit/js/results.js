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
    const session = {
      mode: opts.mode,
      title: opts.title,
      detail: opts.detail || '',
      name: App.playerName(),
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
    const saved = session.seconds >= 3 && !tooShort;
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
    note.classList.toggle('hidden', !tooShort);
    if (tooShort) note.textContent = `⏹️ Nach ${session.seconds} s abgebrochen – Runden, die vor ${MIN_ABORT} Sekunden abgebrochen werden, ` +
      'erscheinen nicht im Fortschritt und haben keinen PDF-Nachweis.';

    const box = $('res-notice'), notes = (Array.isArray(opts.notice) ? opts.notice : opts.notice ? [opts.notice] : []).slice();
    const lv = saved ? Level.changed() : ''; if (lv) notes.push(lv);
    if (lost) notes.unshift('⚠️ <b>Diese Runde konnte nicht dauerhaft gespeichert werden</b>, weil der Speicher des Browsers voll ist. Sichere deinen Fortschritt jetzt als Datei, dort ist sie dabei.');
    box.innerHTML = notes.map(n => `<div>${n}</div>`).join('');
    box.classList.toggle('hidden', !notes.length);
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
      achBox.innerHTML = (newAch.length ? '<b>🏅 Neue Erfolge:</b> ' + newAch.map(a => `<span class="ach-chip">${a.icon} ${escapeHTML(a.title)}</span>`).join('') +
        Achievements.unlockNote(newAch.length) : '') +
        (newSkins.length ? '<div><b>🎨 Neuer Hintergrund freigeschaltet:</b> ' + newSkins.map(t => `<span class="ach-chip">${escapeHTML(t)}</span>`).join('') + '</div>' : '');
      achBox.classList.remove('hidden');
      if (!newRecords.length) Sound.fanfare();
    } else achBox.classList.add('hidden');

    $('res-stats').innerHTML = opts.stats.map(([label, value, m]) => {
      const best = m && !hiddenMode && newRecords.includes(m);
      return `<div class="stat${best ? ' best' : ''}"><b>${escapeHTML(value)}</b><small>${escapeHTML(label)}${best ? ' 🏆' : ''}</small></div>`;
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
