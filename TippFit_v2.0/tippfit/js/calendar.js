// =====================================================================
// ÜBUNGSKALENDER (Heatmap): ein Kästchen pro Tag
//   schwarz            = nicht geübt
//   schwache Farbe     = ein bisschen geübt
//   kräftige Farbe ✓   = Tagesziel erreicht (oder mehr)
//   goldener Rahmen 🏅 = an diesem Tag wurde ein Erfolg erreicht
// Die Farbe kommt aus dem aktuellen Design (Vulkan = Feuerrot …).
// Ist sie zu dunkel, um sich von Schwarz abzuheben, wird Grün verwendet.
// =====================================================================

const Calendar = (() => {
  const FALLBACK = '#22c55e';
  const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  let view = null, selected = null;

  const key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  function goal() { return Math.max(10, Math.min(120, Settings.get().dailyGoal || 20)); }

  // Übungszeit, Runden und Erfolge je Tag
  function days() {
    const out = {};
    const get = k => out[k] || (out[k] = { sec: 0, rounds: 0, modes: {}, ach: [] });
    for (const r of History.all()) {
      const d = get(key(new Date(r.date)));
      d.sec += r.seconds || 0; d.rounds++;
      d.modes[r.mode] = (d.modes[r.mode] || 0) + 1;
    }
    const got = Store.get('achievements', {});
    for (const id in got) {
      const a = Achievements.LIST.find(x => x.id === id);
      if (a) get(key(new Date(got[id]))).ach.push(a);
    }
    return out;
  }

  // ---------- Farben ----------
  function rgb(c) {
    const m = c.trim().match(/^#([0-9a-f]{6})$/i);
    if (m) return [0, 2, 4].map(i => parseInt(m[1].substr(i, 2), 16));
    const n = c.match(/\d+(\.\d+)?/g);
    return n ? n.slice(0, 3).map(Number) : [34, 197, 94];
  }
  function lum([r, g, b]) {
    const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  }
  function color() {
    const p = getComputedStyle(document.documentElement).getPropertyValue('--primary') || FALLBACK;
    const c = rgb(p);
    // Kontrast zu Schwarz: (L + 0.05) / 0.05 – unter 4 ist ein „voller“ Tag schlecht von „nichts“ zu unterscheiden
    return (lum(c) + 0.05) / 0.05 < 4 ? { c: rgb(FALLBACK), fallback: true } : { c, fallback: false };
  }
  function shade(c, f) { return `rgb(${c.map(v => Math.round(v * f)).join(',')})`; }
  function textOn(c, f) { return lum(c.map(v => v * f)) > 0.35 ? '#111' : '#fff'; }

  // ---------- Darstellung ----------
  function monthHTML(data) {
    const { c, fallback } = color();
    const y = view.getFullYear(), m = view.getMonth();
    const first = new Date(y, m, 1), last = new Date(y, m + 1, 0);
    const offset = (first.getDay() + 6) % 7;   // Montag zuerst
    const today = key(new Date());
    const goals = Store.get('goalDays', {}), now = goal();
    let cells = '', monthSec = 0, monthDays = 0, goalDays = 0;
    for (let i = 0; i < offset; i++) cells += '<div class="cal-cell empty"></div>';
    for (let d = 1; d <= last.getDate(); d++) {
      const k = key(new Date(y, m, d)), info = data[k];
      const sec = info ? info.sec : 0;
      const ratio = Math.min(1, sec / ((goals[k] || now) * 60));   // das Ziel, das an diesem Tag galt
      const future = k > today;
      let bg = '#000', fg = '#777', mark = '';
      if (sec > 0) {
        const f = ratio >= 1 ? 1 : 0.28 + 0.5 * ratio;
        bg = shade(c, f); fg = textOn(c, f);
        if (ratio >= 1) mark = '<i>✓</i>';
        monthSec += sec; monthDays++; if (ratio >= 1) goalDays++;
      }
      const ach = info && info.ach.length;
      const title = `${d}. ${MONTHS[m]}: ${sec ? formatMinutes(sec) + ' geübt' : 'nicht geübt'}${ach ? ` · 🏅 ${info.ach.length} Erfolg${info.ach.length > 1 ? 'e' : ''}` : ''}`;
      cells += `<button class="cal-cell ${future ? 'future' : ''} ${ach ? 'ach' : ''} ${k === today ? 'today' : ''} ${k === selected ? 'sel' : ''}" data-day="${k}"
        style="background:${future ? 'transparent' : bg};color:${fg}" title="${title}" aria-label="${title}">${d}${mark}${ach ? '<em>🏅</em>' : ''}</button>`;
    }
    const legend = [0, 0.3, 0.7, 1].map((r, i) => {
      const f = r >= 1 ? 1 : r ? 0.28 + 0.5 * r : 0;
      return `<span><b style="background:${r ? shade(c, f) : '#000'}"></b>${['nichts', 'etwas', 'fast', 'Ziel ✓'][i]}</span>`;
    }).join('') + '<span><b class="ach-swatch"></b>Erfolg</span>';
    return `
      <div class="cal-total">
        <div><b>${formatMinutes(monthSec)}</b><small>geübt im ${MONTHS[m]}</small></div>
        <div><b>${monthDays}</b><small>Übungstage</small></div>
        <div><b>${goalDays}×</b><small>Tagesziel erreicht</small></div>
      </div>
      <div class="cal-head">
        <button class="btn small secondary" data-cal="-1" aria-label="Voriger Monat">◀</button>
        <b>${MONTHS[m]} ${y}</b>
        <button class="btn small secondary" data-cal="1" aria-label="Nächster Monat" ${y === new Date().getFullYear() && m === new Date().getMonth() ? 'disabled' : ''}>▶</button>
      </div>
      <div class="cal-grid">${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(w => `<div class="cal-wd">${w}</div>`).join('')}${cells}</div>
      <div class="cal-legend">${legend}</div>
      ${fallback ? '<p class="picker-info">Hinweis: Die Farbe deines Designs ist zu dunkel für den Kalender – darum wird hier Grün verwendet.</p>' : ''}
      <div class="cal-detail" id="cal-detail">${detailHTML(data)}</div>`;
  }

  function detailHTML(data) {
    if (!selected) return '<small class="muted">Tipp: Klick auf einen Tag zeigt, was du dort geübt hast.</small>';
    const d = new Date(selected + 'T12:00'), info = data[selected];
    const head = `<b>${d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</b>`;
    if (!info) return head + '<br><small>An diesem Tag wurde nicht geübt.</small>';
    const modes = Object.entries(info.modes).map(([m, n]) => `${MODES[m] ? MODES[m].icon + ' ' + MODES[m].label : m} (${n}×)`).join(', ');
    const dayGoal = Store.get('goalDays', {})[selected] || goal(), pct = Math.floor((info.sec / (dayGoal * 60)) * 100);
    return `${head}<br><small>${formatMinutes(info.sec)} geübt (${pct} % vom Tagesziel an diesem Tag: ${dayGoal} Min.) · ${info.rounds} Runde${info.rounds > 1 ? 'n' : ''}: ${modes || '–'}</small>` +
      (info.ach.length ? `<div class="cal-ach">${info.ach.map(a => `<span class="pill gold">${a.icon} ${escapeHTML(a.title)}</span>`).join(' ')}</div>` : '');
  }

  function render(box) {
    const data = days();
    box.querySelector('#cal-body').innerHTML = monthHTML(data);
    box.querySelectorAll('[data-cal]').forEach(b => b.onclick = () => {
      view = new Date(view.getFullYear(), view.getMonth() + +b.dataset.cal, 1);
      Sound.click(); render(box);
    });
    box.querySelectorAll('[data-day]').forEach(b => b.onclick = () => { selected = b.dataset.day; render(box); });
  }

  function open() {
    view = new Date(); view.setDate(1);
    selected = key(new Date());
    App.modal(`<h2>📅 Mein Übungskalender</h2>
      <p class="muted">Tagesziel: <b>${goal()} Minuten</b> (ändern im 👤 Profil) · aktuell <b>${History.streak()}</b> Übungstage in Serie (bis zu 2 Tage Pause sind erlaubt)</p>
      <div id="cal-body"></div>`, [{ label: '🎯 Tagesziel ändern', fn: () => App.show('profile') }, { label: 'Schließen', cls: 'primary', esc: true }], render);
  }

  return { open, days, key };
})();
