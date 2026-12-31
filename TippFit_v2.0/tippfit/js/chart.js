// =====================================================================
// LERNKURVE als SVG-Diagramm (ohne externe Bibliothek)
// =====================================================================

// Bereitet die Daten eines Modus für ein Diagramm auf (letzte n Runden)
// Runden für die Lernkurve: ohne „zählt nicht“-Runden. Bei Lektionen nur der Prüfsatz am Ende, der immer gleich ist –
// sonst sähe jede schwerere Lektion wie ein Rückschritt aus.
function chartRounds(mode) {
  const l = History.forMode(mode).filter(s => !(s.extra && s.extra.noScore));
  if (mode !== 'lesson') return l;
  const c = l.filter(s => s.extra && s.extra.checkApm);
  return c.length ? c.map(s => Object.assign({}, s, { metrics: Object.assign({}, s.metrics, { apm: s.extra.checkApm, acc: s.extra.checkAcc }), detail: (s.detail || '') + ' · Prüfsatz' })) : l;
}
function chartData(mode, n = 30) {
  const info = MODES[mode];
  const list = chartRounds(mode).slice(-n);
  const second = Object.keys(info.metrics).find(m => m !== info.main && info.metrics[m].unit === ' %');
  return {
    mode,
    main: { key: info.main, label: info.metrics[info.main].label, unit: info.metrics[info.main].unit || '', better: info.metrics[info.main].better },
    second: second ? { key: second, label: info.metrics[second].label } : null,
    points: list.map(s => ({
      date: new Date(s.date),
      main: s.metrics[info.main] || 0,
      second: second ? s.metrics[second] || 0 : null,
      metrics: s.metrics, seconds: s.seconds || 0, detail: s.detail || '', keys: (s.extra && s.extra.keys) || 0
    }))
  };
}

// Lernkurve für einen Zeitraum: Tag/Woche = jede Runde, Monat = Tagesschnitt,
// Jahr = Wochenschnitt, Gesamt = Wochen- oder Monatsschnitt (je nach Länge)
const CHART_RANGES = [['day', 'Tag'], ['week', 'Woche'], ['month', 'Monat'], ['year', 'Jahr'], ['all', 'Gesamt']];
// Zeitraum als Kalender-Abschnitt: off = 0 ist der aktuelle Tag/Woche/Monat/Jahr, off = 1 der vorherige usw.
function chartPeriod(range, off = 0) {
  const a = new Date(); a.setHours(0, 0, 0, 0);
  let b;
  if (range === 'day') { a.setDate(a.getDate() - off); b = new Date(a); b.setDate(a.getDate() + 1); }
  else if (range === 'week') { a.setDate(a.getDate() - (a.getDay() + 6) % 7 - 7 * off); b = new Date(a); b.setDate(a.getDate() + 7); }
  else if (range === 'month') { a.setDate(1); a.setMonth(a.getMonth() - off); b = new Date(a); b.setMonth(a.getMonth() + 1); }
  else if (range === 'year') { a.setMonth(0, 1); a.setFullYear(a.getFullYear() - off); b = new Date(a); b.setFullYear(a.getFullYear() + 1); }
  else return { from: 0, to: Infinity, label: 'Gesamt' };
  const f = d => d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
  const kw = d => { const t = new Date(d); t.setDate(t.getDate() + 3 - (t.getDay() + 6) % 7); const y1 = new Date(t.getFullYear(), 0, 4); return 1 + Math.round(((t - y1) / 864e5 - 3 + (y1.getDay() + 6) % 7) / 7); };
  const last = new Date(b); last.setDate(b.getDate() - 1);
  const label = range === 'day' ? (off === 0 ? 'Heute, ' : off === 1 ? 'Gestern, ' : '') + a.toLocaleDateString('de-DE', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })
    : range === 'week' ? `KW ${kw(a)}: ${f(a)} – ${f(last)}${a.getFullYear() !== new Date().getFullYear() ? a.getFullYear() : ''}`
    : range === 'month' ? a.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })
    : String(a.getFullYear());
  return { from: a.getTime(), to: b.getTime(), label };
}
// v20: opts.each = jede Runde als eigener Punkt (zeitgenau), dazu eine Linie mit dem Tagesschnitt
function chartRange(mode, range, off = 0, opts = {}) {
  const base = chartData(mode, Infinity);
  const DAY = 864e5, now = Date.now();
  const per = chartPeriod(range, off);
  let pts = base.points.filter(p => p.date.getTime() >= per.from && p.date.getTime() < per.to);
  const fmtD = d => d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
  const group = (keyOf, labelOf) => {
    const m = new Map();
    pts.forEach(p => { const k = keyOf(p.date); if (!m.has(k)) m.set(k, []); m.get(k).push(p); });
    return [...m.values()].map(g => {
      const avg = f => Math.round(g.reduce((a, p) => a + (p[f] || 0), 0) / g.length * 10) / 10;
      // Durchschnitt jedes Messwerts (nur Runden, in denen er vorkommt), Bestwert, Übungszeit
      const metrics = {};
      Object.keys(MODES[mode].metrics).forEach(k => {
        const v = g.map(p => p.metrics && p.metrics[k]).filter(x => typeof x === 'number' && x > 0);
        if (v.length) { const f = MODES[mode].metrics[k].unit === ' %' ? 100 : 10; metrics[k] = Math.floor(v.reduce((a, b) => a + b, 0) / v.length * f) / f; }
      });
      const mains = g.map(p => p.main).filter(v => v > 0);
      const better = MODES[mode].metrics[MODES[mode].main].better;
      return { date: g[0].date, main: avg('main'), second: base.second ? avg('second') : null, n: g.length, label: labelOf(g[0].date),
        metrics, seconds: g.reduce((a, p) => a + (p.seconds || 0), 0), keys: g.reduce((a, p) => a + (p.keys || 0), 0),
        best: mains.length ? (better === 'low' ? Math.min(...mains) : Math.max(...mains)) : null,
        days: new Set(g.map(p => p.date.toDateString())).size, from: g[0].date, to: g[g.length - 1].date };
    });
  };
  const weekStart = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; };
  let unit = 'Runde';
  if (opts.each && range !== 'day' && pts.length) {
    const raw = pts;
    const from = range === 'all' ? raw[0].date.getTime() - DAY / 2 : per.from;
    const to = range === 'all' ? Math.max(raw[raw.length - 1].date.getTime() + DAY / 2, from + DAY) : per.to;
    // Schnitt je Tag (Woche/Monat) bzw. je Woche (Jahr/Gesamt) als ruhige Linie
    const byWeek = range === 'year' || range === 'all';
    const avg = group(d => byWeek ? weekStart(d).getTime() : d.toDateString(), fmtD).map(g => {
      const mid = byWeek ? weekStart(g.date).getTime() + 3.5 * DAY : new Date(g.date.getFullYear(), g.date.getMonth(), g.date.getDate(), 12).getTime();
      return Object.assign(g, { t: Math.min(to, Math.max(from, mid)) });
    });
    pts = raw.map(p => Object.assign({}, p, { label: p.date.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) + ' ' + p.date.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) }));
    return Object.assign(base, { points: pts, unit: 'Runde', period: per, timeAxis: { from, to, range }, avg, avgUnit: byWeek ? 'Woche' : 'Tag' });
  }
  if (range === 'day') pts = pts.map(p => Object.assign({}, p, { label: p.date.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) }));
  else if (range === 'week') pts = pts.map(p => Object.assign({}, p, { label: p.date.toLocaleDateString('de-DE', { weekday: 'short' }) + ' ' + fmtD(p.date) }));
  else if (range === 'month') { pts = group(d => d.toDateString(), fmtD); unit = 'Tag'; }
  else {
    const span = pts.length ? (now - pts[0].date.getTime()) / DAY : 0;
    if (range === 'all' && span > 400) { pts = group(d => d.getFullYear() * 12 + d.getMonth(), d => d.toLocaleDateString('de-DE', { month: 'short', year: '2-digit' })); unit = 'Monat'; }
    else { pts = group(d => weekStart(d).getTime(), d => 'KW ' + fmtD(weekStart(d))); unit = 'Woche'; }
  }
  return Object.assign(base, { points: pts, unit, period: per });
}

function renderChart(host, data) {
  const pts = data.points;
  if (pts.length === 0) {
    host.innerHTML = data.empty || '<p class="hint">Noch keine Runden in diesem Modus. Spiel eine Runde, dann erscheint hier deine Lernkurve.</p>';
    return;
  }
  const W = 760, H = 260, L = 50, R = data.second ? 46 : 16, T = 16, B = 34;
  const iw = W - L - R, ih = H - T - B;
  const vals = pts.map(p => p.main);
  let max = Math.max(...vals), min = Math.min(...vals);
  if (max - min < 10) { const mid = (max + min) / 2; max = mid + 5; min = Math.max(0, mid - 5); }
  const pad = (max - min) * 0.15;
  max += pad; min = Math.max(0, min - pad);
  const ta = data.timeAxis;
  const xt = t => L + ((t - ta.from) / (ta.to - ta.from)) * iw;
  const x = ta ? i => xt(pts[i].date.getTime()) : i => L + (pts.length === 1 ? iw / 2 : (i / (pts.length - 1)) * (data.stale ? iw - 70 : iw));
  const y = v => T + ih - ((v - min) / (max - min)) * ih;
  const y2 = v => T + ih - (v / 100) * ih;

  let svg = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Lernkurve">`;
  // Gitter + Achsenbeschriftung
  for (let i = 0; i <= 4; i++) {
    const v = min + ((max - min) * i) / 4;
    const yy = y(v);
    svg += `<line x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}" stroke="var(--border)" stroke-width="1"/>`;
    svg += `<text x="${L - 8}" y="${yy + 4}" text-anchor="end">${Math.round(v)}</text>`;
    if (data.second) svg += `<text x="${W - R + 8}" y="${y2(i * 25) + 4}">${i * 25}%</text>`;
  }
  // x-Achse: bei Zeitachse gleichmäßige Datums-Marken, sonst Datum bei einigen Punkten
  if (ta) {
    const DAY = 864e5, span = ta.to - ta.from;
    const stepD = ta.range === 'week' ? 1 : span <= 32 * DAY ? (span <= 10 * DAY ? 1 : 5) : span <= 380 * DAY ? 30.44 : 91;
    const start = new Date(ta.from); start.setHours(12, 0, 0, 0);
    for (let k = 0; ; k++) {
      let d;
      if (stepD >= 30) { d = new Date(start.getFullYear(), start.getMonth() + k * Math.round(stepD / 30.44), 1, 12); }
      else d = new Date(start.getTime() + k * stepD * DAY);
      const t = d.getTime();
      if (t > ta.to) break;
      if (t < ta.from) continue;
      const lab = ta.range === 'week' ? d.toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit' })
        : stepD >= 30 ? d.toLocaleDateString('de-DE', { month: 'short', year: span > 380 * DAY ? '2-digit' : undefined }) : d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
      svg += `<line x1="${xt(t)}" x2="${xt(t)}" y1="${T}" y2="${T + ih}" stroke="var(--border)" stroke-dasharray="2 4"/><text x="${xt(t)}" y="${H - 10}" text-anchor="middle">${lab}</text>`;
    }
  }
  const step = ta ? Infinity : Math.max(1, Math.ceil(pts.length / 6));
  if (!ta) pts.forEach((p, i) => {
    if ((i % step === 0 && pts.length - 1 - i >= step / 2) || i === pts.length - 1) {
      svg += `<text x="${x(i)}" y="${H - 10}" text-anchor="middle">${p.label || p.date.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })}</text>`;
    }
  });
  // Zeitachse: Genauigkeit und Hauptwert als Schnitt-Linie, jede Runde als kleiner Punkt
  if (ta) {
    const av = data.avg || [];
    if (data.second && av.length) svg += `<path d="${av.map((g, k) => `${k ? 'L' : 'M'}${xt(g.t)},${y2(g.second)}`).join(' ')}" fill="none" stroke="var(--ok)" stroke-width="2" stroke-dasharray="5 4"/>`;
    const dr = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.main)}`).join(' ');
    svg += `<path d="${dr}" fill="none" stroke="var(--primary)" stroke-width="1.2" opacity=".3"/>`;
    const wide = ta.range === 'year' || ta.range === 'all';
    const r = wide || pts.length > 300 ? 2.4 : pts.length > 120 ? 3 : 4;
    pts.forEach((p, i) => { svg += `<circle class="cpt" data-i="${i}" cx="${x(i)}" cy="${y(p.main)}" r="${r}" fill="var(--primary)" ${wide ? 'opacity=".6"' : 'stroke="var(--panel)" stroke-width="1.2"'}></circle>`; });
    if (av.length > 1) {
      const da = av.map((g, k) => `${k ? 'L' : 'M'}${xt(g.t)},${y(g.main)}`).join(' ');
      svg += `<path d="${da} L${xt(av[av.length - 1].t)},${T + ih} L${xt(av[0].t)},${T + ih} Z" fill="var(--primary)" opacity="0.08"/>`;
      svg += `<path d="${da}" fill="none" stroke="var(--primary-2)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
    }
  }
  // Genauigkeit (gestrichelt)
  if (data.second && !ta) {
    const d2 = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y2(p.second)}`).join(' ');
    svg += `<path d="${d2}" fill="none" stroke="var(--ok)" stroke-width="2" stroke-dasharray="5 4"/>`;
  }
  // Hauptwert mit Fläche
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.main)}`).join(' ');
  if (!ta && pts.length > 1) {
    svg += `<path d="${d} L${x(pts.length - 1)},${T + ih} L${x(0)},${T + ih} Z" fill="var(--primary)" opacity="0.1"/>`;
  }
  // Lange Pausen (mehr als 2 Wochen ohne Runde) sind gestrichelt: Dazwischen liegt viel Zeit
  const PAUSE = 14 * 864e5, tOf = p => (p.to || p.date).getTime();
  if (!ta) {
    let solid = '', gaps = '';
    pts.forEach((p, i) => {
      const at = `${x(i)},${y(p.main)}`;
      if (i && p.date.getTime() - tOf(pts[i - 1]) > PAUSE) { gaps += `M${x(i - 1)},${y(pts[i - 1].main)} L${at} `; solid += `M${at} `; }
      else solid += `${i ? 'L' : 'M'}${at} `;
    });
    svg += `<path d="${solid}" fill="none" stroke="var(--primary)" stroke-width="3" stroke-linejoin="round"/>`;
    if (gaps) svg += `<path d="${gaps}" fill="none" stroke="var(--primary)" stroke-width="2.4" stroke-dasharray="7 7"/>`;
    // Die letzte Runde ist schon länger her: gestrichelt weiter bis zum Rand
    if (data.stale) svg += `<path d="M${x(pts.length - 1)},${y(pts[pts.length - 1].main)} L${W - 4},${y(pts[pts.length - 1].main)}" fill="none" stroke="var(--primary)" stroke-width="2.4" stroke-dasharray="7 7"/>`;
  }
  if (!ta) pts.forEach((p, i) => {
    const last = i === pts.length - 1;
    svg += `<circle class="cpt" data-i="${i}" cx="${x(i)}" cy="${y(p.main)}" r="${last ? 6 : 4}" fill="${last ? 'var(--primary-2)' : 'var(--primary)'}" stroke="var(--panel)" stroke-width="2"></circle>`;
  });
  // Hilfslinie und unsichtbare Streifen zum Drüberfahren (ganze Höhe, damit es leicht zu treffen ist)
  svg += `<line class="chart-guide" x1="0" x2="0" y1="${T}" y2="${T + ih}" stroke="var(--muted)" stroke-dasharray="3 3" opacity="0"/>`;
  pts.forEach((p, i) => {
    const xa = i ? (x(i - 1) + x(i)) / 2 : L, xb = i < pts.length - 1 ? (x(i) + x(i + 1)) / 2 : W - R;
    svg += `<rect class="chart-hit" data-i="${i}" x="${xa}" y="${T}" width="${Math.max(1, xb - xa)}" height="${ih}" fill="transparent"/>`;
  });
  svg += '</svg>';
  let legend = `<div class="chart-legend"><span><i style="background:var(--primary)"></i>${data.main.label}${data.main.better === 'low' ? ' (weniger ist besser)' : ''}${min > 0 ? ` · Achse beginnt bei ${Math.round(min)}` : ''}</span>`;
  if (data.second) legend += `<span><i style="background:var(--ok)"></i>${data.second.label} (rechte Achse)</span>`;
  if (data.unit && data.unit !== 'Runde') legend += `<span>Jeder Punkt = Durchschnitt ${{ Tag: 'eines Tages', Woche: 'einer Woche', Monat: 'eines Monats' }[data.unit]}</span>`;
  if (ta) legend = `<div class="chart-legend"><span><i class="dot" style="background:var(--primary)"></i>jede Runde: ${data.main.label}${min > 0 ? ` (Achse beginnt bei ${Math.round(min)})` : ''}</span><span><i style="background:var(--primary-2)"></i>Schnitt je ${data.avgUnit}</span>${data.second ? `<span><i style="background:var(--ok)"></i>${data.second.label} (Schnitt, rechte Achse)</span>` : ''}<span>${pts.length} Runde${pts.length === 1 ? '' : 'n'}</span>`;
  if (data.stale) legend += `<span>╌╌ ${data.stale}</span>`;
  legend += '</div>';
  host.innerHTML = `<div class="chart-wrap">${svg}<div class="chart-tip hidden" role="tooltip"></div></div>` + legend;
  chartHover(host, data, x, y);
}

// Schöne Infobox beim Drüberfahren: Übungszeit, alle Messwerte, bei Monat/Jahr die Durchschnitte
function chartTipHTML(data, p, prev) {
  const info = MODES[data.mode];
  const fmt = (v, unit) => unit === ' %' ? Genau.text(v) : (Math.round(v * 10) / 10).toLocaleString('de-DE') + (unit || '');
  const grp = !!p.n;
  const head = !grp ? p.date.toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' }) + ' · ' + p.date.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr'
    : data.unit === 'Tag' ? p.date.toLocaleDateString('de-DE', { weekday: 'long', day: '2-digit', month: 'long' })
    : data.unit === 'Woche' ? (() => { const a = new Date(p.date); a.setHours(0, 0, 0, 0); a.setDate(a.getDate() - (a.getDay() + 6) % 7); const e = new Date(a); e.setDate(a.getDate() + 6); const f = d => d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }); return `Woche Mo ${f(a)} – So ${f(e)}`; })()
    : p.date.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
  const rows = [];
  Object.entries(info.metrics).forEach(([k, d]) => {
    const v = p.metrics && p.metrics[k];
    if (typeof v !== 'number' || !(v > 0)) return;
    let delta = '';
    if (k === info.main && prev && prev.main > 0) {
      const dv = (p.main - prev.main) * (d.better === 'low' ? -1 : 1);
      if (Math.abs(dv) >= 0.5) delta = `<em class="${dv > 0 ? 'up' : 'down'}">${dv > 0 ? '▲' : '▼'} ${fmt(Math.abs(p.main - prev.main), d.unit)}</em>`;
    }
    rows.push(`<tr class="${k === info.main ? 'main' : ''}"><td>${grp ? 'Ø ' : ''}${d.label}</td><td><b>${fmt(v, d.unit)}</b>${delta}</td></tr>`);
  });
  if (grp && p.best != null) rows.push(`<tr><td>🏆 Bester Wert</td><td><b>${fmt(p.best, info.metrics[info.main].unit)}</b></td></tr>`);
  const meta = [];
  if (p.seconds) meta.push(`⏱️ <b>${formatMinutes(p.seconds)}</b> geübt`);
  if (grp) meta.push(`🔁 <b>${p.n}</b> Runde${p.n > 1 ? 'n' : ''}`);
  if (grp && data.unit !== 'Tag' && p.days) meta.push(`📅 an <b>${p.days}</b> Tag${p.days > 1 ? 'en' : ''}`);
  if (grp && p.seconds && p.n > 1) meta.push(`Ø <b>${formatMinutes(p.seconds / p.n)}</b> pro Runde`);
  if (p.keys) meta.push(`⌨️ <b>${p.keys.toLocaleString('de-DE')}</b> Anschläge`);
  if (!grp && p.detail) meta.push(escapeHTML(p.detail));
  return `<div class="ct-head">${info.icon} ${head}</div>${grp ? `<div class="ct-sub">Durchschnitt ${{ Tag: 'des Tages', Woche: 'der Woche', Monat: 'des Monats' }[data.unit] || ''}</div>` : ''}
    <table>${rows.join('')}</table><div class="ct-meta">${meta.map(m => `<span>${m}</span>`).join('')}</div>`;
}
function chartHover(host, data, x, y) {
  const wrap = host.querySelector('.chart-wrap'), svg = wrap.querySelector('svg'), tip = wrap.querySelector('.chart-tip'), guide = svg.querySelector('.chart-guide');
  const pts = data.points;
  let cur = -1;
  const show = (i, ev) => {
    if (i !== cur) {
      cur = i;
      tip.innerHTML = chartTipHTML(data, pts[i], pts[i - 1]);
      svg.querySelectorAll('.cpt').forEach(c => c.classList.toggle('on', +c.dataset.i === i));
      guide.setAttribute('x1', x(i)); guide.setAttribute('x2', x(i)); guide.setAttribute('opacity', '0.6');
    }
    tip.classList.remove('hidden');
    // Position: neben dem Punkt, innerhalb des Diagramms
    const sr = svg.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
    const sx = sr.width / svg.viewBox.baseVal.width;
    const px = sr.left - wr.left + x(i) * sx, py = sr.top - wr.top + y(pts[i].main) * sx;
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    let left = px + 14; if (left + tw > wr.width) left = px - tw - 14; if (left < 0) left = Math.max(0, (wr.width - tw) / 2);
    let top = py - th / 2; top = Math.max(0, Math.min(top, wr.height - th));
    tip.style.left = left + 'px'; tip.style.top = top + 'px';
  };
  const hide = () => { cur = -1; tip.classList.add('hidden'); guide.setAttribute('opacity', '0'); svg.querySelectorAll('.cpt.on').forEach(c => c.classList.remove('on')); };
  svg.querySelectorAll('.chart-hit').forEach(r => {
    r.addEventListener('pointerenter', e => show(+r.dataset.i, e));
    r.addEventListener('pointermove', e => show(+r.dataset.i, e));
    r.addEventListener('click', e => show(+r.dataset.i, e));
  });
  svg.addEventListener('pointerleave', hide);
}
