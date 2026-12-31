// =====================================================================
// BILDSCHIRM-TASTATUR (deutsches QWERTZ-Layout) + FINGERZUORDNUNG
// Wird als Hilfe in den Spielen und als Tastenauswahl benutzt.
// =====================================================================

// KEYBOARD ('de', 'at' oder 'ch') steht in js/tools.js: In der Schweiz liegen die Sonderzeichen anders, und es gibt kein ß.
const CH = KEYBOARD === 'ch';
const FINGERS = {
  L5: { name: 'linker kleiner Finger',  dat: 'linken kleinen Finger',  keys: '^§1qay<' },
  L4: { name: 'linker Ringfinger',      dat: 'linken Ringfinger',      keys: '2wsx' },
  L3: { name: 'linker Mittelfinger',    dat: 'linken Mittelfinger',    keys: '3edc' },
  L2: { name: 'linker Zeigefinger',     dat: 'linken Zeigefinger',     keys: '45rtfgvb' },
  R2: { name: 'rechter Zeigefinger',    dat: 'rechten Zeigefinger',    keys: '67zuhjnm' },
  R3: { name: 'rechter Mittelfinger',   dat: 'rechten Mittelfinger',   keys: '8ik,' },
  R4: { name: 'rechter Ringfinger',     dat: 'rechten Ringfinger',     keys: '9ol.' },
  R5: { name: 'rechter kleiner Finger', dat: 'rechten kleinen Finger', keys: '0ß´pü+öä#-' + (CH ? `'¨$` : '') },
  TH: { name: 'Daumen',                 dat: 'Daumen',                 keys: ' ' }
};
if (CH) FINGERS.L5.keys = '§1qay<', FINGERS.R5.keys = "0'^pü¨öä$-";

const FINGER_COLORS = {
  L5: '#f49ab9', L4: '#f8c46d', L3: '#a9d96c', L2: '#6fcfd2',
  R2: '#84aef6', R3: '#bd9cf0', R4: '#f6a77c', R5: '#e397dc', TH: '#d9dee6'
};

// Zeichen, die man mit Umschalt (Shift) erreicht -> Grundtaste
const SHIFT_MAP = CH ? {
  '°': '§', '+': '1', '"': '2', '*': '3', '%': '5', '&': '6', '/': '7',
  '(': '8', ')': '9', '=': '0', '?': "'", '`': '^', '!': '¨', '£': '$',
  '>': '<', ';': ',', ':': '.', '_': '-'
} : {
  '°': '^', '!': '1', '"': '2', '§': '3', '$': '4', '%': '5', '&': '6', '/': '7',
  '(': '8', ')': '9', '=': '0', '?': 'ß', '`': '´', '*': '+', "'": '#',
  '>': '<', ';': ',', ':': '.', '_': '-'
};
// Zeichen, die man mit Alt Gr (rechts neben der Leertaste) erreicht
const ALTGR_MAP = CH ? { '@': '2', '#': '3', '€': 'e', '|': '7', '[': 'ü', ']': '¨', '{': 'ä', '}': '$', '\\': '<', '~': '^' }
  : { '@': 'q', '€': 'e', '{': '7', '[': '8', ']': '9', '}': '0', '\\': 'ß', '~': '+', '|': '<', 'µ': 'm', '²': '2', '³': '3' };

const KB_ROWS = [
  [CH ? '§' : '^', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', CH ? "'" : 'ß', CH ? '^' : '´', { k: 'Backspace', l: '⌫', w: 2, f: 'R5' }],
  [{ k: 'Tab', l: 'Tab', w: 1.5, f: 'L5' }, 'q', 'w', 'e', 'r', 't', 'z', 'u', 'i', 'o', 'p', 'ü', CH ? '¨' : '+', { k: 'Enter', l: '⏎', w: 1.5, f: 'R5' }],
  [{ k: 'Caps', l: '⇪', w: 1.75, f: 'L5' }, 'a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'ö', 'ä', CH ? '$' : '#', { k: 'Enter2', l: '', w: 1.25, f: 'R5' }],
  [{ k: 'ShiftL', l: '⇧', w: 1.25, f: 'L5' }, '<', 'y', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '-', { k: 'ShiftR', l: '⇧', w: 2.75, f: 'R5' }],
  [{ k: 'spacer1', l: '', w: 4, f: null }, { k: ' ', l: 'Leertaste', w: 7, f: 'TH' }, { k: 'AltGr', l: 'Alt Gr', w: 1.6, f: 'TH' }, { k: 'spacer2', l: '', w: 2.4, f: null }]
];

const HOME_KEYS = { L5: 'a', L4: 's', L3: 'd', L2: 'f', R2: 'j', R3: 'k', R4: 'l', R5: 'ö', TH: ' ' };

// Reihenfolge der Tasten auf der Tastatur (für die Spuren im Takt-Tasten-Spiel)
const KEY_ORDER = KB_ROWS.flat().map(k => (typeof k === 'string' ? k : k.k));

function fingerOf(baseKey) {
  for (const id in FINGERS) if (FINGERS[id].keys.includes(baseKey)) return id;
  return null;
}

function keyFor(ch) {
  if (SHIFT_MAP[ch]) return { base: SHIFT_MAP[ch], shift: true };
  if (ALTGR_MAP[ch]) return { base: ALTGR_MAP[ch], shift: false, altgr: true };
  const lower = ch.toLowerCase();
  if (lower !== ch) return { base: lower, shift: true };
  return { base: ch, shift: false };
}

// Liegt die gedrückte Taste genau eine Taste neben der gewünschten (gleiche Reihe)? 1 = zu weit rechts, -1 = zu weit links, sonst 0
function keyShift(expected, typed) {
  if (!expected || !typed || expected === ' ' || typed === ' ') return 0;
  const a = keyFor(expected).base, b = keyFor(typed).base;
  for (const row of KB_ROWS) { const i = row.indexOf(a), j = row.indexOf(b); if (i >= 0) return j >= 0 && Math.abs(i - j) === 1 ? j - i : 0; }
  return 0;
}

function escapeHTML(t) {
  return String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

// "f mit dem linken Zeigefinger" (+ Hinweis zur Umschalttaste)
function fingerHintHTML(ch) {
  if (ch === undefined || ch === null) return '';
  const { base, shift, altgr } = keyFor(ch);
  const f = fingerOf(base);
  if (!f) return '';
  const label = ch === ' ' ? 'Leertaste' : `<kbd>${escapeHTML(ch)}</kbd>`;
  let html = `<span class="dot" style="background:var(--f-${f})"></span>${label} mit dem <b>${FINGERS[f].dat}</b>`;
  if (shift) {
    const otherHand = f.startsWith('L') ? 'rechten' : 'linken';
    html += ` – und <kbd>⇧</kbd> mit dem ${otherHand} kleinen Finger`;
  }
  if (altgr) html += ` (Taste <kbd>${escapeHTML(upperKey(base))}</kbd>), dabei <kbd>Alt Gr</kbd> mit dem <b>rechten Daumen</b> festhalten`;
  return html;
}

class ScreenKeyboard {
  // options.picker: true = Auswahl-Tastatur (graue Tasten, klickbar)
  constructor(host, options = {}) {
    this.host = host;
    this.picker = !!options.picker;
    this.onToggle = options.onToggle || null;
    this.keys = {};
    this.targets = [];
    this.build();
  }

  build() {
    this.host.innerHTML = '';
    const kb = document.createElement('div');
    kb.className = 'keyboard' + (this.picker ? ' picker' : '');
    for (const row of KB_ROWS) {
      const r = document.createElement('div');
      r.className = 'kb-row';
      for (const item of row) {
        const def = typeof item === 'string'
          ? { k: item, l: item === 'ß' ? 'ß' : item.toUpperCase(), w: 1, f: fingerOf(item) }
          : item;
        const el = document.createElement('div');
        el.className = 'kb-key';
        el.style.flexGrow = def.w;
        el.textContent = def.l;
        if (def.f) el.style.background = `var(--f-${def.f})`;
        else el.style.visibility = 'hidden';
        if (def.k === 'f' || def.k === 'j') el.classList.add('home');
        if (this.picker && PICKABLE.includes(def.k)) {
          el.classList.add('selectable');
          el.title = 'An- oder abwählen';
          el.setAttribute('role', 'checkbox');
          el.setAttribute('aria-checked', 'false');
          el.setAttribute('aria-label', 'Taste ' + def.l);
          el.addEventListener('click', () => this.onToggle && this.onToggle(def.k));
        }
        this.keys[def.k] = el;
        r.appendChild(el);
      }
      kb.appendChild(r);
    }
    if (!this.picker) {
      const legend = document.createElement('div');
      legend.className = 'kb-legend';
      for (const id of ['L5', 'L4', 'L3', 'L2', 'R2', 'R3', 'R4', 'R5']) {
        const s = document.createElement('span');
        s.style.setProperty('--c', `var(--f-${id})`);
        s.textContent = FINGERS[id].name.replace(' Finger', '').replace('finger', '');
        legend.appendChild(s);
      }
      kb.appendChild(legend);
    }
    this.host.appendChild(kb);
    if (!this.picker && typeof Play !== 'undefined' && Play.handy()) this.tappable(kb);
  }
  // Handy und Tablet: Tasten lassen sich antippen (mehrere Finger gleichzeitig möglich)
  tappable(kb) {
    kb.classList.add('tappable');
    const down = {}, keyOf = t => { for (const k in this.keys) if (this.keys[k] === t) return k; return null; };
    kb.addEventListener('pointerdown', e => {
      const k = keyOf(e.target.closest('.kb-key')); if (k === null) return;
      e.preventDefault(); down[e.pointerId] = Play.tapDown(this, k);
    });
    const up = e => { const ch = down[e.pointerId]; delete down[e.pointerId]; if (ch) App.release(ch); };
    kb.addEventListener('pointerup', up); kb.addEventListener('pointercancel', up);
  }

  // Auswahl-Tastatur: gewählte Tasten farbig, andere grau
  showSelected(chars) {
    for (const k of PICKABLE) if (this.keys[k]) { this.keys[k].classList.toggle('on', chars.includes(k)); this.keys[k].setAttribute('aria-checked', chars.includes(k) ? 'true' : 'false'); }
  }
  // v24: einzelne Tasten besonders färben / nummerieren (z. B. Planeten-Tanz: 2. Taste am selben Finger dunkler)
  // marks = {taste: {bg, fg, ord}}
  mark(marks) {
    this.clearMarks();
    for (const k in marks) {
      const el = this.keys[k]; if (!el) continue;
      const m = marks[k];
      if (m.bg) { el.style.setProperty('background', m.bg, 'important'); el.dataset.marked = '1'; }
      if (m.fg) el.style.color = m.fg;
      if (m.ord) el.dataset.ord = m.ord;
    }
  }
  clearMarks() {
    for (const k in this.keys) {
      const el = this.keys[k];
      if (!el.dataset.marked && !el.dataset.ord) continue;
      const f = typeof k === 'string' && k.length === 1 ? fingerOf(k) : null;
      el.style.removeProperty('background'); if (f) el.style.background = `var(--f-${f})`;
      el.style.color = ''; delete el.dataset.marked; delete el.dataset.ord;
    }
  }
  // v24: Taste sichtbar „drücken“ (kurz eingedrückt), ohne richtig/falsch
  press(ch) {
    if (typeof ch !== 'string' || ch.length !== 1) return;
    const el = this.keys[keyFor(ch).base]; if (!el) return;
    el.classList.add('pressed'); clearTimeout(el._pt); el._pt = setTimeout(() => el.classList.remove('pressed'), 140);
  }

  // v24: Taste bleibt eingedrückt, solange sie gehalten wird (Takt-Tasten); Sicherheit: nach 3 s wieder hoch
  hold(ch) {
    if (typeof ch !== 'string' || ch.length !== 1) return;
    const el = this.keys[keyFor(ch).base]; if (!el) return;
    el.classList.add('pressed'); clearTimeout(el._pt); el._pt = setTimeout(() => el.classList.remove('pressed'), 3000);
  }
  release(ch) {
    if (typeof ch !== 'string' || ch.length !== 1) return;
    const el = this.keys[keyFor(ch).base]; if (!el) return;
    clearTimeout(el._pt); el._pt = setTimeout(() => el.classList.remove('pressed'), 60);
  }
  releaseAll() { for (const k in this.keys) { const el = this.keys[k]; if (el && el.classList) { clearTimeout(el._pt); el.classList.remove('pressed'); } } }

  // Markiert die Taste(n), die als Nächstes gedrückt werden sollen
  setTarget(ch) {
    for (const el of this.targets) el.classList.remove('target');
    this.targets = [];
    if (ch === undefined || ch === null) return;
    const { base, shift, altgr } = keyFor(ch);
    if (altgr && this.keys.AltGr) this.targets.push(this.keys.AltGr);
    if (this.keys[base]) this.targets.push(this.keys[base]);
    if (shift) {
      const f = fingerOf(base) || '';
      this.targets.push(this.keys[f.startsWith('L') ? 'ShiftR' : 'ShiftL']);
    }
    for (const el of this.targets) el.classList.add('target');
  }

  flash(ch, ok) {
    const el = this.keys[keyFor(ch).base];
    if (!el) return;
    const cls = ok ? 'pressed-ok' : 'pressed-bad';
    el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), 180);
  }
}
