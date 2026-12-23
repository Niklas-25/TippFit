// =====================================================================
// v21: EXTRAS einzelner Designs in den Einstellungen (Hintergrund & Leistung)
// Ein Design meldet seine Einstellungen mit BGExtras.add('id', 'Titel', host => …) an.
// Gezeigt werden die Extras des gerade aktiven Designs.
// =====================================================================
const BGExtras = (() => {
  const list = {};
  function add(id, title, fn) { list[id] = { title, fn }; }
  function current() { return document.documentElement.dataset.theme; }
  function render(host) {
    if (!host) return;
    const t = current(), x = list[t];
    if (!x) {
      const names = Object.keys(list).map(k => { const th = THEMES.find(z => z[0] === k); return th ? th[1] : k; });
      host.innerHTML = names.length ? `<p class="hint">Eigene Einstellungen haben die Designs ${names.join(', ')}. Sie erscheinen hier, sobald eines davon aktiv ist.</p>` : '';
      return;
    }
    host.innerHTML = `<div class="bgx-extra"><h4>${x.title}</h4><div class="bgx-extra-body"></div></div>`;
    try { x.fn(host.querySelector('.bgx-extra-body')); } catch (e) { console.warn(e); }
  }
  // kleine Bausteine für die Extras
  const ui = {
    slider(host, label, key, min, max, step, def, fmt = v => v, onChange) {
      const val = Store.get(key, def);
      const id = 'bx-' + key.replace(/\W/g, '');
      host.insertAdjacentHTML('beforeend', `<div class="slider-row"><label for="${id}">${label}</label><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"><span id="${id}-v">${fmt(val)}</span></div>`);
      const el = document.getElementById(id);
      el.oninput = () => { document.getElementById(id + '-v').textContent = fmt(+el.value); Store.set(key, +el.value); if (onChange) onChange(+el.value); };
    },
    seg(host, label, key, opts, def, onChange) {
      const val = Store.get(key, def), name = 'bx-' + key.replace(/\W/g, '');
      host.insertAdjacentHTML('beforeend', `<div class="opt-title" id="${name}-l">${label}</div><div class="seg" role="radiogroup" aria-labelledby="${name}-l">${opts.map(([v, l]) => `<label><input type="radio" name="${name}" value="${v}" ${String(v) === String(val) ? 'checked' : ''}> ${l}</label>`).join('')}</div>`);
      host.querySelectorAll(`input[name="${name}"]`).forEach(i => i.onchange = () => { Store.set(key, i.value); if (onChange) onChange(i.value); });
    }
  };
  return { add, render, ui };
})();
