// =====================================================================
// GEMEINSAME EINSTELLUNGSSEITE FÜR ALLE SPIELE
// Jedes Spiel meldet sich mit Games.register(...) an und beschreibt,
// welche Optionen es hat. Diese Seite baut daraus die Auswahl.
// =====================================================================

const Games = (() => {
  const registry = {};
  let current = null;       // id des Spiels, das gerade eingestellt wird
  let state = null;         // gewählte Optionen
  let picker = null;
  const $ = id => document.getElementById(id);

  // Optionen, die es (fast) überall gibt
  const COMMON = {
    capitals: { type: 'check', label: 'Großbuchstaben (mit Umschalttaste)', short: 'Großbuchstaben', def: false },
    kb:       { type: 'check', label: 'Bildschirm-Tastatur zeigen', short: 'Tastatur-Hilfe', def: true },
    finger:   { type: 'check', label: 'Finger-Hinweis zeigen („f mit dem linken Zeigefinger“)', short: 'Finger-Hinweis', def: true }
  };

  function register(id, def) { registry[id] = def; }
  function get(id) { return registry[id]; }

  function optionDefs(game) {
    return game.options.map(o => {
      const d = typeof o === 'string' ? Object.assign({ id: o }, COMMON[o]) : Object.assign({}, o);
      if (typeof d.choices === 'function') d.choices = d.choices();
      return d;
    });
  }

  // ---------- Tasten-Vorlagen ----------
  function presetList() {
    const game = registry[current];
    if (game && game.presets) return game.presets;
    const list = [];
    LEVELS.forEach((l, i) => {
      if (l.type !== 'keys' && l.type !== 'digits') return;
      list.push({ value: 'upto-' + i, label: i === 0 ? 'Lektion 1 (Grundstellung)' : `Lektion 1 – ${i + 1} (bis ${l.name})` });
    });
    LEVELS.forEach((l, i) => {
      if (l.type !== 'keys' && l.type !== 'digits') return;
      list.push({ value: 'only-' + i, label: `Nur Lektion ${i + 1}: ${levelKeysLabel(i)}` });
    });
    return list;
  }

  function presetChars(value) {
    const game = registry[current];
    if (game && game.presets) { const p = game.presets.find(x => x.value === value); return p ? p.keys : ''; }
    const [kind, n] = value.split('-');
    const i = parseInt(n, 10);
    if (kind === 'only') return [...LEVELS[i].add].filter(c => PICKABLE.includes(c)).join('');
    return lowerKeysUpTo(i);
  }

  function presetLabel(value) {
    const p = presetList().find(x => x.value === value);
    return p ? p.label : 'Eigene Auswahl';
  }

  // Beschriftung ohne HTML – als Name für Vorleseprogramme
  const plain = t => escapeHTML(String(t).replace(/<[^>]*>/g, '')).replace(/"/g, '&quot;');

  // ---------- Seite aufbauen ----------
  function open(id) {
    const game = registry[id];
    current = id;
    const defaults = { preset: 'upto-0', keys: presetChars('upto-0') };
    if (game.defaultPreset) { defaults.preset = game.defaultPreset; defaults.keys = presetChars(game.defaultPreset); }
    if (game.defaultKeys) { defaults.preset = 'custom'; defaults.keys = game.defaultKeys; }
    for (const o of optionDefs(game)) defaults[o.id] = o.def;
    const old = Store.get('setup_' + id, {});
    state = Object.assign(defaults, old);
    // Die Reihenfolge der Lektionen kann sich ändern: Eine Vorlage gilt nur, wenn sie noch zu den Tasten passt
    if (game.usesKeys && /^(upto|only)-/.test(state.preset)) { const i = +state.preset.split('-')[1]; if (!LEVELS[i] || sortKeys(presetChars(state.preset)) !== sortKeys(state.keys)) state.preset = 'custom'; }

    // Einstellungen an das Niveau anpassen (js/level.js)
    const lvNote = Level.apply(id, state, optionDefs(game), p => { state.preset = p; state.keys = limitKeys(presetChars(p)); }, !Object.keys(old).length);
    if (lvNote) state.lvNote = Level.banner(lvNote);
    $('setup-level').innerHTML = state.lvNote || ''; $('setup-level').classList.toggle('hidden', !state.lvNote);
    delete state.lvNote;

    $('setup-title').textContent = `${game.icon} ${game.title}`;
    $('setup-lead').innerHTML = `<span class="sl-icon">${game.icon}</span><span class="sl-body"><b>So geht's:</b> ${game.lead}</span>`;
    if (typeof GameIntro !== 'undefined') GameIntro.setup(id);

    // linke Spalte: Optionen
    const box = $('setup-options');
    box.innerHTML = '';
    // v2.6: selten gebrauchte Optionen (advanced: true) eingeklappt unter „⚙️ Weitere Einstellungen“
    let adv = null;
    const advBox = () => {
      if (adv) return adv;
      const d = document.createElement('details');
      d.className = 'opt-adv';
      d.innerHTML = '<summary>⚙️ Weitere Einstellungen</summary><div class="opt-adv-body"></div>';
      adv = d.querySelector('.opt-adv-body');
      return adv;
    };
    for (const o of optionDefs(game)) {
      const g = document.createElement('div');
      g.className = 'opt-group';
      if (o.type === 'check') {
        g.innerHTML = `<label class="check-row"><input type="checkbox" ${state[o.id] ? 'checked' : ''}> ${o.label}</label>`;
        g.querySelector('input').addEventListener('change', e => { state[o.id] = e.target.checked; save(); });
      } else if (o.type === 'seg') {
        g.innerHTML = `<span class="opt-title">${o.label}</span><div class="seg" role="radiogroup" aria-label="${plain(o.label)}">` +
          o.choices.map(([v, l, locked]) => `<label${locked ? ' class="locked"' : ''}><input type="radio" name="opt-${o.id}" value="${v}" ${String(state[o.id]) === String(v) && !locked ? 'checked' : ''}${locked ? ' disabled' : ''}> ${l}</label>`).join('') + '</div>';
        if (o.choices.some(c => c[2] && String(c[0]) === String(state[o.id]))) { state[o.id] = o.def; const d = g.querySelector(`input[value="${o.def}"]`); if (d) d.checked = true; }
        g.querySelectorAll('input').forEach(inp => inp.addEventListener('change', () => { state[o.id] = inp.value; save(); }));
      } else if (o.type === 'select') {
        g.innerHTML = `<span class="opt-title">${o.label}</span><select class="field" aria-label="${plain(o.label)}">` +
          selectOptions(o.choices, state[o.id]) + '</select>';
        g.querySelector('select').addEventListener('change', e => { state[o.id] = e.target.value; save(); });
        // gesperrte Auswahl (z. B. noch nicht freigeschalteter Text) nicht übernehmen
        const cur = o.choices.find(c => String(c[0]) === String(state[o.id]));
        if (!cur || cur[2] || cur[0] === 'group') { state[o.id] = o.def; g.querySelector('select').value = o.def; }
      } else if (o.type === 'button') {
        g.innerHTML = (o.title ? `<span class="opt-title">${o.title}</span>` : '') + `<button class="btn secondary" type="button">${o.label}</button>`;
        g.querySelector('button').addEventListener('click', () => o.fn(state));
      } else if (o.type === 'custom') {   // v23: eigenes Feld (z. B. Tastenwahl im Planeten-Tanz)
        o.render(g, state, save);
      } else if (o.type === 'range') {   // v3.2: Regler
        const show = v => String(v).replace('.', ',') + ' ' + o.unit;
        g.innerHTML = `<span class="opt-title">${o.label}</span><div class="slider-row"><input type="range" aria-label="${plain(o.label)}" min="${o.min}" max="${o.max}" step="${o.step}" value="${state[o.id]}" aria-valuetext="${show(state[o.id])}"><span>${show(state[o.id])}</span></div>`;
        g.querySelector('input').addEventListener('input', e => { state[o.id] = +e.target.value; e.target.setAttribute('aria-valuetext', show(state[o.id])); e.target.nextElementSibling.textContent = show(state[o.id]); save(); });
      } else if (o.type === 'number') {
        g.innerHTML = `<span class="opt-title">${o.label}</span><input class="field" type="number" aria-label="${plain(o.label)}" min="${o.min}" max="${o.max}" step="${o.step || 1}" value="${state[o.id]}" style="max-width:140px">`;
        g.querySelector('input').addEventListener('input', e => {
          const v = parseFloat(String(e.target.value).replace(',', '.'));
          if (!isNaN(v)) { state[o.id] = Math.min(o.max, Math.max(o.min, v)); save(); }
        });
      }
      g.dataset.opt = o.id;
      if (o.showIf) g.dataset.showIf = '1';
      // v20: Hinweise eingeklappt hinter einem ⓘ-Knopf neben der Überschrift
      if (o.note) {
        const inf = Info.pair(o.note);
        const head = g.querySelector('.opt-title') || g.querySelector('.check-row');
        if (head) head.insertAdjacentHTML('beforeend', inf.btn); else g.insertAdjacentHTML('afterbegin', inf.btn);
        g.insertAdjacentHTML('beforeend', inf.box);
      }
      (o.advanced ? advBox() : box).appendChild(g);
    }
    if (adv) box.appendChild(adv.parentNode);
    if (Level.kid() && box.children.length) {   // Klasse 1–4: nur „Los geht's“, alles andere eingeklappt
      const d = document.createElement('details'); d.className = 'opt-adv';
      d.innerHTML = '<summary>⚙️ Etwas ändern</summary><div class="opt-adv-body"></div>';
      d.lastElementChild.append(...box.children); box.appendChild(d);
    }
    refreshVisibility();
    barSummary();   // v2.2: auch Spiele ohne Tastenauswahl zeigen ihren eigenen Namen in der Leiste

    // rechte Spalte: Tastenauswahl
    const keysPanel = $('setup-keys-panel');
    keysPanel.classList.toggle('hidden', !game.usesKeys);
    document.querySelector('#screen-setup .setup-grid').style.gridTemplateColumns = game.usesKeys ? '' : '1fr';
    $('pick-all').classList.toggle('hidden', !!game.maxKeys);
    if (game.usesKeys) {
      const sel = $('setup-preset');
      sel.innerHTML = '<option value="custom">Eigene Auswahl</option>' +
        presetList().map(p => `<option value="${p.value}">${p.label}</option>`).join('');
      sel.value = state.preset;
      if (sel.value !== state.preset) { state.preset = 'custom'; sel.value = 'custom'; }
      sel.onchange = () => {
        state.preset = sel.value;
        randOff();
        if (sel.value !== 'custom') state.keys = limitKeys(presetChars(sel.value));
        refreshPicker();
      };
      picker = new ScreenKeyboard($('setup-picker'), { picker: true, onToggle: toggleKey });
      $('picker-info').innerHTML = pickerInfo(game);
      $('setup-random-box') && $('setup-random-box').classList.toggle('hidden', !!game.noRandom);
      setupRandom(game);
      refreshPicker();
    }

    App.show('setup');
    // Tastendrücke auf dieser Seite wählen Tasten an/ab
    const pickKey = key => {
      if (!game.usesKeys) return;
      const k = key.toLowerCase();
      if (PICKABLE.includes(k)) toggleKey(k);
    };
    pickKey.menu = true;
    pickKey.enter = () => startCurrent();   // Enter startet das Spiel
    App.setKeyHandler(pickKey);
    if (!App.isModalOpen()) $('setup-start').focus({ preventScroll: true });
  }

  // ---------- Zufällige Tasten ----------
  const RAND_POOL = 'qwertzuiopüasdfghjklöäyxcvbnm,.-';
  function rollKeys() {
    const game = registry[current];
    const hand = state.randHand || 'B';
    const max = Math.min(game.maxKeys || 16, hand === 'B' ? 32 : 16);
    const n = Math.max(game.minKeys || 1, Math.min(max, +state.randN || 6));
    const side = c => (fingerOf(c) || 'L')[0];
    // nur Tasten aus geschafften Lektionen (ab ⭐⭐)
    const learned = Lessons.learnedKeys();
    let pool = [...RAND_POOL].filter(c => learned.has(c) && (hand === 'B' || side(c) === hand));
    const minNeed = Math.max(game.minKeys || 1, 2);
    if (pool.length < minNeed) {
      // noch zu wenig gelernt: Grundstellung der Hand nehmen
      pool = [...'asdfjklö'].filter(c => hand === 'B' || side(c) === hand);
      state.randNote = 'Du hast noch keine passende Lektion geschafft – darum nur Tasten der Grundstellung.';
    } else state.randNote = pool.length < n ? `Du kennst auf dieser Seite erst ${pool.length} Tasten aus den Lektionen – mehr kommen mit jeder geschafften Lektion.` : '';
    const pick = (arr, k) => shuffle(arr).slice(0, k);
    let keys;
    if (hand === 'B') {
      // beide Hände: ungefähr gleich viele Tasten links und rechts
      const l = pool.filter(c => side(c) === 'L'), r = pool.filter(c => side(c) === 'R');
      const nl = Math.ceil(n / 2) - (Math.random() < 0.5 && n % 2 ? 1 : 0);
      keys = pick(l, nl).concat(pick(r, n - nl));
    } else keys = pick(pool, n);
    state.keys = sortKeys(keys.join(''));
    state.preset = 'custom';
    $('setup-preset').value = 'custom';
  }
  function setupRandom(game) {
    const max = Math.min(game.maxKeys || 16, 16), min = Math.max(2, game.minKeys || 1);
    if (!state.randHand) state.randHand = 'B';
    if (!state.randN) state.randN = Math.min(max, 6);
    $('rand-n').innerHTML = Array.from({ length: max - min + 1 }, (_, i) => min + i).map(v => `<option ${v === +state.randN ? 'selected' : ''}>${v}</option>`).join('');
    $('rand-n').onchange = e => { state.randN = +e.target.value; save(); };
    document.querySelectorAll('#rand-hand input').forEach(i => { i.checked = i.value === state.randHand; i.onchange = () => { state.randHand = i.value; save(); }; });
    $('rand-each').checked = !!state.randEach;
    $('rand-each').onchange = e => { state.randEach = e.target.checked; save(); };
    $('rand-go').onclick = () => { rollKeys(); Sound.click(); refreshPicker(); $('rand-note').textContent = state.randNote || ''; };
    $('rand-note').textContent = '';
  }

  function limitKeys(chars) {
    const max = registry[current].maxKeys;
    return max ? chars.slice(0, max) : chars;
  }

  function toggleKey(k) {
    const game = registry[current];
    if (state.keys.includes(k)) {
      state.keys = state.keys.replace(k, '');
    } else {
      if (game.maxKeys && state.keys.length >= game.maxKeys) {
        $('picker-info').innerHTML = `<b style="color:var(--danger)">Höchstens ${game.maxKeys} Tasten – wähle zuerst eine andere ab.</b>`;
        Sound.error();
        return;
      }
      state.keys += k;
    }
    state.preset = 'custom';
    $('setup-preset').value = 'custom';
    randOff();
    Sound.click();
    // v24: Spiel darf auf die Auswahl reagieren (Planeten-Tanz: Partner-Taste vorschlagen)
    const note = game.afterToggle ? game.afterToggle(state, k, state.keys.includes(k)) : null;
    refreshPicker();
    $('picker-info').innerHTML = note || pickerInfo(game);
  }
  function pickerInfo(game) {
    if (game.pickerInfo) return game.pickerInfo;
    return game.maxKeys
      ? `Wähle bis zu ${game.maxKeys} Tasten – jede Taste wird eine Spur. Klicke Tasten an oder drücke sie auf deiner Tastatur.`
      : 'Klicke Tasten an oder drücke sie auf deiner Tastatur, um sie an- oder abzuwählen.';
  }
  // Wer selbst Tasten oder eine Vorlage wählt, will nicht mehr würfeln
  function randOff() { if (state.randEach) { state.randEach = false; $('rand-each').checked = false; $('rand-note').textContent = '🎲 Neu würfeln ist aus – es gilt deine Auswahl.'; } }

  function sortKeys(chars) {
    return [...new Set(chars)].sort((a, b) => KEY_ORDER.indexOf(a) - KEY_ORDER.indexOf(b)).join('');
  }

  function refreshPicker() {
    state.keys = sortKeys(state.keys);
    picker.showSelected(state.keys);
    const game = registry[current];
    if (game && game.decorate) game.decorate(picker, state);
    else picker.clearMarks && picker.clearMarks();
    $('setup-picked').textContent = state.keys ? [...state.keys].join(' ') : '– noch keine Taste gewählt –';
    save();
  }

  function save() { const g = registry[current]; if (g && g.syncState) g.syncState(state); Store.set('setup_' + current, state); refreshVisibility(); barSummary(); }
  // v20: Zusammenfassung in der „Los geht's“-Leiste
  function barSummary() {
    const el = $('setup-sum'), game = registry[current];
    if (!el || !game) return;
    const keys = game.usesKeys ? (state.keys ? `<span class="ss-keys">${[...state.keys].map(k => `<kbd>${escapeHTML(k)}</kbd>`).join('')}</span>` : '<span class="ss-warn">⚠️ Noch keine Taste gewählt</span>') : '';
    el.innerHTML = `<b>${game.icon} ${escapeHTML(game.title)}</b>${keys}`;
  }

  // Optionen mit showIf nur zeigen, wenn sie gerade passen (z. B. „eigene Zeit“)
  function refreshVisibility() {
    const game = registry[current];
    if (!game) return;
    for (const o of optionDefs(game)) {
      if (!o.showIf) continue;
      const el = document.querySelector(`#setup-options [data-opt="${o.id}"]`);
      if (el) el.classList.toggle('hidden', !o.showIf(state));
    }
  }

  // Kurze Beschreibung der Einstellungen für Ergebnis-Seite und PDF
  function summary(id, cfg) {
    const game = registry[id];
    const rows = [];
    if (game.usesKeys) {
      rows.push(['Tasten', (cfg.preset !== 'custom' ? presetLabel(cfg.preset) + ': ' : '') + [...cfg.keys].join(' ')]);
    }
    for (const o of optionDefs(game)) {
      let v = cfg[o.id];
      if (o.showIf && !o.showIf(cfg)) continue;
      if (o.summary === false || o.type === 'button') continue;
      if (o.type === 'custom') { if (o.sum) rows.push([o.short || o.label, o.sum(cfg)]); continue; }
      if (o.type === 'check') v = v ? 'ja' : 'nein';
      else if (o.type === 'number' || o.type === 'range') v = String(v).replace('.', ',') + (o.unit ? ' ' + o.unit : '');
      else { const c = o.choices.find(([val]) => String(val) === String(v)); v = c ? c[1] : v; }
      v = String(v).replace(/^[^\p{L}\p{N}]+/u, '');   // Symbole wie 🐢 entfernen (für das PDF)
      rows.push([o.short || o.label.replace(/\s*\(.*\)$/, '').replace(/„.*“/, '').trim(), v]);
    }
    return rows;
  }

  function init() {
    $('pick-home').addEventListener('click', () => { randOff(); state.keys = limitKeys('asdfjklö'); state.preset = 'custom'; $('setup-preset').value = 'custom'; refreshPicker(); });
    $('pick-all').addEventListener('click', () => { randOff(); state.keys = limitKeys('qwertzuiopüasdfghjklöäyxcvbnmß'); state.preset = 'custom'; $('setup-preset').value = 'custom'; refreshPicker(); });
    $('pick-none').addEventListener('click', () => { randOff(); state.keys = ''; state.preset = 'custom'; $('setup-preset').value = 'custom'; refreshPicker(); });
    $('setup-start').addEventListener('click', () => startCurrent());
    document.querySelectorAll('[data-setup]').forEach(b => b.addEventListener('click', () => open(b.dataset.setup)));
  }

  // Spiel direkt starten, mit den zuletzt gewählten Einstellungen und Zusätzen
  function launch(id, extra) { open(id); Object.assign(state, extra.state || {}); startCurrent(true, extra.cfg); }

  function startCurrent(skipHint, extra) {
    const game = registry[current];
    const tour = window.Tour && Tour.active() ? Tour.settings(current) : null;   // Anleitung: fest eingestellt und ohne Rückfragen
    if (tour) { extra = tour; skipHint = true; }
    else if (!Profile.require(() => startCurrent(skipHint, extra), current === 'speed' && state.view === 'exam')) return;
    if (game.usesKeys && state.randEach && skipHint !== true) { rollKeys(); refreshPicker(); }
    if (game.usesKeys && !tour) {
      const min = game.minKeys || 1;
      if (state.keys.length < min) {
        $('picker-info').innerHTML = `<b style="color:var(--danger)">Bitte wähle mindestens ${min} Taste${min > 1 ? 'n' : ''}.</b>`;
        Sound.error();
        return;
      }
    }
    // v23: Spiel prüft seine eigenen Einstellungen (z. B. zweite Taste gewählt?)
    const bad = game.validate ? game.validate(state) : null;
    if (bad) { App.modal(`<h2>⚠️ Fast fertig</h2><p>${bad}</p>`, [{ label: 'OK', cls: 'primary', esc: true }]); Sound.error(); return; }
    // Hinweis, falls Tasten dabei sind, deren Lektion noch nicht geschafft ist (kann weggeklickt werden)
    if (skipHint !== true && !(game.noHint && game.noHint(state))) {
      const hk = game.hintKeys ? game.hintKeys(state) : null;   // v22: Spiele mit festen Tasten (Planeten-Tanz)
      const hint = Lessons.missingHint(hk !== null ? hk : game.usesKeys ? state.keys : '', !!state.capitals, hk === null && !game.usesKeys);
      if (hint) {
        App.modal(`<h2>💡 Kleiner Hinweis</h2>
          <p>${game.usesKeys ? 'Einige der gewählten Tasten' : hk !== null ? 'Einige Tasten in diesem Spiel' : 'In diesem Spiel kommen alle Buchstaben vor. Einige davon'} hast du in den Lektionen noch nicht geübt:</p>
          ${hint.html}
          <p class="muted">Du kannst trotzdem spielen. Am meisten lernst du aber, wenn du vorher die Lektion abschließt.</p>`,
          [{ label: `📘 Zu Lektion ${hint.first + 1}`, fn: () => Lessons.start(hint.first) },
           { label: 'Trotzdem spielen ▶', cls: 'primary', fn: () => startCurrent(true) }]);
        return;
      }
    }
    if (game.syncState) game.syncState(state);
    const cfg = Object.assign({}, state, extra);
    cfg.summary = summary(current, cfg);
    App.setKeyHandler(null);
    game.start(cfg);
  }

  return { register, get, open, launch, init, summaryOf: summary, presetChars, currentId: () => current };
})();

// Optionen für <select>; Einträge ['group', 'Name'] beginnen eine Gruppe
function selectOptions(choices, current) {
  let html = '', open = false;
  for (const [v, l, locked] of choices) {
    if (v === 'group') { html += (open ? '</optgroup>' : '') + `<optgroup label="${escapeHTML(l)}">`; open = true; continue; }
    html += `<option value="${escapeHTML(v)}" ${String(current) === String(v) ? 'selected' : ''} ${locked ? 'disabled' : ''}>${escapeHTML(l)}</option>`;
  }
  return html + (open ? '</optgroup>' : '');
}
