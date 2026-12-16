// =====================================================================
// TASTATURFARBEN: Farbe pro Finger (Bildschirm-Tastatur, Takt-Spuren, PDF)
// Standard: kleiner Finger grün, Ringfinger gelb, Mittelfinger blau,
// Zeigefinger rot. Vorlagen wählbar oder jede Farbe einzeln einstellbar,
// dazu „rechte Hand heller/dunkler“, damit man links und rechts unterscheidet.
// =====================================================================

const KeyColors = (() => {
  const IDS = ['L5', 'L4', 'L3', 'L2', 'R2', 'R3', 'R4', 'R5'];
  const sym = (p, r, m, i) => ({ L5: p, L4: r, L3: m, L2: i, R2: i, R3: m, R4: r, R5: p });
  const PRESETS = {
    standard:  { name: 'Standard (grün · gelb · blau · rot)', c: sym('#7ccf6b', '#f5d04a', '#6aa3f0', '#f07a6a'), shift: -12 },
    pastell:   { name: 'Pastell (alle Finger verschieden)', c: { L5: '#f49ab9', L4: '#f8c46d', L3: '#a9d96c', L2: '#6fcfd2', R2: '#84aef6', R3: '#bd9cf0', R4: '#f6a77c', R5: '#e397dc' }, shift: 0 },
    kraeftig:  { name: 'Kräftig', c: sym('#2fb344', '#f2c200', '#2f6fe0', '#e5352b'), shift: -10 },
    regenbogen:{ name: 'Regenbogen', c: { L5: '#e5484d', L4: '#f5a524', L3: '#f2d33b', L2: '#46c96b', R2: '#2bb5c9', R3: '#3a6ff7', R4: '#8b5cf6', R5: '#d946ef' }, shift: 0 },
    farbsicher:{ name: 'Gut unterscheidbar (auch bei Farbschwäche)', c: sym('#009e73', '#f0e442', '#0072b2', '#d55e00'), shift: -10 },
    hand:      { name: 'Nach Hand: links blau, rechts orange', c: sym('#5b8def', '#7aa2f3', '#9ab8f6', '#bccff9'), right: sym('#f59e42', '#f7b366', '#f9c88b', '#fbdcb0'), shift: 0 },
    grau:      { name: 'Einfarbig (für Profis)', c: sym('#c9d1dc', '#c9d1dc', '#c9d1dc', '#c9d1dc'), shift: 0 }
  };
  const NAMES = { L5: 'kleiner Finger', L4: 'Ringfinger', L3: 'Mittelfinger', L2: 'Zeigefinger' };

  function get() { return Object.assign({ preset: 'standard', shift: null, custom: null }, Store.get('keycolors', {})); }

  // Farbe heller (+) oder dunkler (−) machen, Wert in Prozent
  function tone(hex, pct) {
    const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const f = pct / 100;
    [r, g, b] = [r, g, b].map(v => Math.round(f >= 0 ? v + (255 - v) * f : v * (1 + f)));
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }

  // Die tatsächlichen Farben aller Finger
  function colors(cfg = get()) {
    const p = PRESETS[cfg.preset] || PRESETS.standard;
    if (cfg.preset === 'custom' && cfg.custom) return Object.assign({}, cfg.custom);
    const shift = cfg.shift === null || cfg.shift === undefined ? p.shift : cfg.shift;
    const out = {};
    for (const id of IDS) {
      const base = id[0] === 'R' && p.right ? p.right[id] : p.c[id];
      out[id] = id[0] === 'R' && shift ? tone(base, shift) : base;
    }
    return out;
  }

  function apply() {
    const c = colors();
    const root = document.documentElement.style;
    for (const id of IDS) { root.setProperty('--f-' + id, c[id]); FINGER_COLORS[id] = c[id]; }
  }

  function save(cfg) { Store.set('keycolors', cfg); apply(); render(); }

  // ---------- Einstellungen ----------
  function render() {
    const box = document.getElementById('kc-box');
    if (!box) return;
    const cfg = get(), c = colors(cfg);
    const p = PRESETS[cfg.preset];
    const shift = cfg.shift === null || cfg.shift === undefined ? (p ? p.shift : 0) : cfg.shift;
    document.getElementById('kc-preset').value = cfg.preset;
    document.getElementById('kc-shift').value = shift;
    document.getElementById('kc-shift-v').textContent = shift === 0 ? 'gleich' : shift > 0 ? `${shift} % heller` : `${-shift} % dunkler`;
    document.getElementById('kc-shift-row').classList.toggle('hidden', cfg.preset === 'custom');
    document.getElementById('kc-fingers').innerHTML = ['L5', 'L4', 'L3', 'L2'].map(l => {
      const r = 'R' + l[1];
      return `<div class="kc-row"><span>${NAMES[l]}</span>
        <label title="links"><input type="color" data-f="${l}" value="${c[l]}"> links</label>
        <label title="rechts"><input type="color" data-f="${r}" value="${c[r]}"> rechts</label></div>`;
    }).join('');
    document.querySelectorAll('#kc-fingers input[type=color]').forEach(inp => inp.addEventListener('input', () => {
      const now = colors();
      now[inp.dataset.f] = inp.value;
      Store.set('keycolors', { preset: 'custom', shift: 0, custom: now });
      apply();
      document.getElementById('kc-preset').value = 'custom';
      document.getElementById('kc-shift-row').classList.add('hidden');
      if (window.__kcKb) window.__kcKb.refresh && window.__kcKb.refresh();
    }));
  }

  function init() {
    apply();
    const sel = document.getElementById('kc-preset');
    if (!sel) return;
    sel.innerHTML = Object.entries(PRESETS).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join('') + '<option value="custom">Eigene Farben</option>';
    sel.addEventListener('change', () => {
      const cfg = get();
      if (sel.value === 'custom') save({ preset: 'custom', shift: 0, custom: colors(cfg) });
      else save({ preset: sel.value, shift: null, custom: cfg.custom });
    });
    document.getElementById('kc-shift').addEventListener('input', e => { const cfg = get(); cfg.shift = +e.target.value; save(cfg); });
    document.getElementById('kc-reset').addEventListener('click', () => save({ preset: 'standard', shift: null, custom: null }));
    render();
  }

  return { init, apply, colors, PRESETS };
})();
