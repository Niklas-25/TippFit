// =====================================================================
// MEIN FORTSCHRITT: persönliche Rekorde, Lernkurve, letzte Runden,
// Sichern/Laden des Fortschritts als Datei
// =====================================================================

const Progress = (() => {
  let chartMode = 'speed';
  let chartRangeSel = Store.get('chart_range', 'month');
  let chartOff = 0;
  const $ = id => document.getElementById(id);

  // Was genau war das? Prüfung, Lektion mit Nummer, Name des Textes …
  function roundTitle(s) {
    const ex = s.extra || {};
    if (ex.exam) return '📝 Prüfung: Abschrift vom Blatt';
    if (s.mode === 'lesson' && ex.lessonId) { const i = LEVELS.findIndex(l => l.id === ex.lessonId); if (i >= 0) return `Lektion ${i + 1}: ${LEVELS[i].name}`; }
    return s.detail && !/^Level \d+$/.test(s.detail) ? s.detail : '';
  }

  // Beim Öffnen den letzten Zeitraum zeigen, in dem wirklich geübt wurde
  function jumpToData() {
    chartOff = 0;
    const list = History.forMode(chartMode);
    if (!list.length || chartRangeSel === 'all') return;
    const t = new Date(list[list.length - 1].date).getTime();
    while (chartOff < 400 && chartPeriod(chartRangeSel, chartOff).from > t) chartOff++;
  }

  function render() {
    // Rekorde
    $('records').innerHTML = Object.entries(MODES).filter(([, i]) => !i.hidden).map(([m, info]) => {
      const list = History.forMode(m);
      const fmt = (v, k) => v === null ? '–' : metricText(m, k, typeof v === 'number' ? v : v.v);
      const rows = Object.entries(info.metrics).map(([k, d]) =>
        `<small>${d.label}: <b>${fmt(History.avg(m, k, list, 10), k)}</b></small>`).join('');
      const secs = list.reduce((a, s) => a + (s.seconds || 0), 0);
      const md = info.metrics[info.main];
      const a = History.avg(m, info.main, list, 10), a100 = History.avg(m, info.main, list), first = list.length >= 20 ? History.avg(m, info.main, list.slice(-100).slice(0, 10)) : null, best = History.best(m, info.main, list);
      // Tendenz: jetziger Schnitt gegen den Schnitt vor 10 Runden
      let trend = '';
      if (a && list.length >= 15) {
        const old = History.avg(m, info.main, list.slice(0, -10), 10);
        const diff = (a.v - old.v) * (md.better === 'low' ? -1 : 1);
        const rel = diff / Math.max(1, Math.abs(old.v));
        trend = rel > 0.01 ? '<span class="trend up" title="besser als vor 10 Runden">▲</span>' : rel < -0.01 ? '<span class="trend down" title="schlechter als vor 10 Runden">▼</span>' : '<span class="trend same" title="gleich wie vor 10 Runden">=</span>';
      }
      return `<div class="panel record-card">
        <h4>${info.icon} ${info.label}</h4>
        <div class="big">${fmt(a, info.main)} ${trend}</div>
        <small class="avg-note">${a ? `Ø deiner letzten ${a.n} Runde${a.n > 1 ? 'n' : ''}` : 'noch keine Runde'}</small>
        ${a100 && a100.n > 10 ? `<small>Ø der letzten ${a100.n}: <b>${fmt(a100, info.main)}</b>${first ? ` · früher ${fmt(first, info.main)} → jetzt ${fmt(a, info.main)}` : ''}</small>` : ''}
        ${rows}
        <small>🏆 Bestwert: <b>${fmt(best, info.main)}</b></small>
        <small>${list.length} Runde${list.length === 1 ? '' : 'n'} · ${formatMinutes(secs)}</small>
      </div>`;
    }).join('');

    // Diagramm-Reiter: zuerst einen Modus mit Daten wählen
    if (!History.forMode(chartMode).length) {
      const withData = Object.keys(MODES).find(m => !MODES[m].hidden && History.forMode(m).length);
      if (withData) { chartMode = withData; jumpToData(); }
    }
    $('chart-tabs').innerHTML = Object.entries(MODES).filter(([, i]) => !i.hidden).map(([m, info]) =>
      `<button data-mode="${m}" class="${m === chartMode ? 'active' : ''}">${info.icon} ${info.label}</button>`).join('');
    $('chart-tabs').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { chartMode = b.dataset.mode; jumpToData(); render(); }));
    $('chart-range').innerHTML = CHART_RANGES.map(([r, l]) => `<button data-r="${r}" class="${r === chartRangeSel ? 'active' : ''}">${l}</button>`).join('');
    $('chart-range').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { chartRangeSel = b.dataset.r; chartOff = 0; Store.set('chart_range', chartRangeSel); render(); }));
    // v22: wieder Durchschnittswerte (Monat = je Tag, Jahr = je Woche) statt jeder einzelnen Runde
    const cd = chartRange(chartMode, chartRangeSel, chartOff);
    // Blättern: vorheriger / nächster Tag, Woche, Monat, Jahr
    const nav = $('chart-nav');
    const first = History.forMode(chartMode)[0];
    const canBack = chartRangeSel !== 'all' && first && new Date(first.date).getTime() < cd.period.from;
    nav.classList.toggle('hidden', chartRangeSel === 'all');
    nav.innerHTML = `<button class="btn small secondary" data-nav="-1" ${canBack ? '' : 'disabled'} aria-label="früher">◀</button>
      <b>${escapeHTML(cd.period.label)}</b>
      <button class="btn small secondary" data-nav="1" ${chartOff > 0 ? '' : 'disabled'} aria-label="später">▶</button>
      ${chartOff > 0 ? '<button class="btn small ghost" data-nav="0">Heute</button>' : ''}`;
    nav.querySelectorAll('[data-nav]').forEach(b => b.onclick = () => { const d = +b.dataset.nav; chartOff = d === 0 ? 0 : Math.max(0, chartOff - d); render(); });
    const names = { day: 'an diesem Tag', week: 'in dieser Woche', month: 'in diesem Monat', year: 'in diesem Jahr', all: '' };
    cd.empty = `<p class="hint">Keine Runden ${names[chartRangeSel]} in diesem Modus. Blättere mit ◀ zurück oder wähle einen anderen Zeitraum.</p>`;
    // Seit der letzten Runde sind mehr als 2 Wochen vergangen: Die Linie läuft gestrichelt weiter
    const all = History.forMode(chartMode), lastT = all.length ? new Date(all[all.length - 1].date).getTime() : 0, ago = Math.floor((Date.now() - lastT) / 864e5);
    if (lastT && ago > 14 && (chartRangeSel === 'all' || (lastT >= cd.period.from && lastT < cd.period.to))) cd.stale = `seitdem keine Runde (letzte am ${new Date(lastT).toLocaleDateString('de-DE')}, vor ${ago} Tagen)`;
    renderChart($('progress-chart'), cd);

    // Tabelle der letzten Runden
    const last = History.all().slice(-15).reverse();
    $('history-table').innerHTML = last.length
      ? '<tr><th>Datum</th><th>Modus</th><th>Ergebnis</th><th>Dauer</th><th></th></tr>' + last.map(s => {
          const info = MODES[s.mode];
          const res = Object.entries(info.metrics).map(([k, d]) => s.metrics[k] !== undefined ? `${d.label}: ${metricText(s.mode, k, s.metrics[k])}` : '').filter(Boolean).join(' · ');
          return `<tr><td>${formatDateTime(s.date)}</td><td>${info.icon} ${info.label}${roundTitle(s) ? `<br><small>${escapeHTML(roundTitle(s))}</small>` : ''}</td><td>${res}</td><td>${Results.formatDuration(s.seconds || 0)}</td>
            <td><button class="btn small secondary" data-pdf="${escapeHTML(s.id)}" title="Lernnachweis dieser Runde">📄</button></td></tr>`;
        }).join('')
      : '<tr><td>Noch keine Runden gespielt.</td></tr>';
    $('history-table').querySelectorAll('[data-pdf]').forEach(b => b.addEventListener('click', () => {
      const s = History.all().find(x => x.id === b.dataset.pdf);
      if (s) PDF.session(Object.assign({ newRecords: [], typedLog: Profile.typedLogFor(s.id) }, s));
    }));
  }

  function init() {
    $('pr-export').addEventListener('click', () => Account.download());
    $('pr-import').addEventListener('click', () => Account.pick());
    $('pr-file').addEventListener('change', e => { if (e.target.files[0]) Account.read(e.target.files[0]); e.target.value = ''; });
    $('pr-pdf').addEventListener('click', () => PDF.overview());
  }

  function enter() { jumpToData(); render(); }

  return { init, render, enter };
})();
