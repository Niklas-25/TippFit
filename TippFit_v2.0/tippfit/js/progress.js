// =====================================================================
// MEIN FORTSCHRITT: persönliche Rekorde, Lernkurve, letzte Runden,
// Sichern/Laden des Fortschritts als Datei
// =====================================================================

const Progress = (() => {
  let chartMode = 'speed';
  let chartRangeSel = Store.get('chart_range', 'month');
  let chartOff = 0;
  const $ = id => document.getElementById(id);

  function render() {
    // Rekorde
    $('records').innerHTML = Object.entries(MODES).filter(([, i]) => !i.hidden).map(([m, info]) => {
      const list = History.forMode(m);
      const fmt = (v, d) => v === null ? '–' : (typeof v === 'number' ? v : v.v).toLocaleString('de-DE') + (d.unit || '');
      const rows = Object.entries(info.metrics).map(([k, d]) =>
        `<small>${d.label}: <b>${fmt(History.avg(m, k, list), d)}</b></small>`).join('');
      const secs = list.reduce((a, s) => a + (s.seconds || 0), 0);
      const md = info.metrics[info.main];
      const a = History.avg(m, info.main, list), best = History.best(m, info.main, list);
      // Tendenz: jetziger Schnitt gegen den Schnitt vor 10 Runden
      let trend = '';
      if (a && list.length >= 15) {
        const old = History.avg(m, info.main, list.slice(0, -10));
        const diff = (a.v - old.v) * (md.better === 'low' ? -1 : 1);
        const rel = diff / Math.max(1, Math.abs(old.v));
        trend = rel > 0.01 ? '<span class="trend up" title="besser als vor 10 Runden">▲</span>' : rel < -0.01 ? '<span class="trend down" title="schlechter als vor 10 Runden">▼</span>' : '<span class="trend same" title="gleich wie vor 10 Runden">=</span>';
      }
      return `<div class="panel record-card">
        <h4>${info.icon} ${info.label}</h4>
        <div class="big">${fmt(a, md)} ${trend}</div>
        <small class="avg-note">${a ? `Ø deiner letzten ${a.n} Runde${a.n > 1 ? 'n' : ''}` : 'noch keine Runde'}</small>
        ${rows}
        <small>🏆 Bestwert: <b>${fmt(best, md)}</b></small>
        <small>${list.length} Runden · ${formatMinutes(secs)}</small>
      </div>`;
    }).join('');

    // Diagramm-Reiter: zuerst einen Modus mit Daten wählen
    if (!History.forMode(chartMode).length) {
      const withData = Object.keys(MODES).find(m => !MODES[m].hidden && History.forMode(m).length);
      if (withData) chartMode = withData;
    }
    $('chart-tabs').innerHTML = Object.entries(MODES).filter(([, i]) => !i.hidden).map(([m, info]) =>
      `<button data-mode="${m}" class="${m === chartMode ? 'active' : ''}">${info.icon} ${info.label}</button>`).join('');
    $('chart-tabs').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { chartMode = b.dataset.mode; chartOff = 0; render(); }));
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
    renderChart($('progress-chart'), cd);

    // Tabelle der letzten Runden
    const last = History.all().slice(-15).reverse();
    $('history-table').innerHTML = last.length
      ? '<tr><th>Datum</th><th>Modus</th><th>Ergebnis</th><th>Dauer</th><th></th></tr>' + last.map(s => {
          const info = MODES[s.mode];
          const res = Object.entries(info.metrics).map(([k, d]) => s.metrics[k] !== undefined ? `${d.label}: ${escapeHTML(s.metrics[k])}${d.unit || ''}` : '').filter(Boolean).join(' · ');
          return `<tr><td>${formatDateTime(s.date)}</td><td>${info.icon} ${info.label}</td><td>${res}</td><td>${Results.formatDuration(s.seconds || 0)}</td>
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

  return { init, render };
})();
