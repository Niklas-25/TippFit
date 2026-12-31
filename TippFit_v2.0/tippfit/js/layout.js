// =====================================================================
// VERSION 20: LAYOUT DER STARTSEITE – Vorlagen und Baukasten
// Die Startseite besteht aus Blöcken (Begrüßung, Zahlen, Spiele, Lernweg …).
// Jeder Block hat: Breite w (1–12 Spalten), Höhe h (0 = automatisch, sonst Zeilen à 80 px),
// Größe des Inhalts (s/m/l) und kann ausgeblendet werden. Die Reihenfolge ist die Liste.
// Gespeichert unter „layout“: { preset, custom: [Blöcke], pagew, density }
// =====================================================================

const Layout = (() => {
  const BLOCKS = {
    hello: { name: '👋 Begrüßung', desc: 'Hallo, Profil-Knopf' },
    stats: { name: '📊 Zahlen', desc: 'Heute, insgesamt, Bestwert, Serie' },
    modes: { name: '🎮 Spiele & Lektionen', desc: 'Alle Spiele und Tests', must: true },
    path: { name: '🧭 Lernweg', desc: 'Welche Lektion ist dran?' },
    weak: { name: '🎯 Schwächentraining', desc: 'Übt deine schwierigen Tasten' },
    ach: { name: '🏅 Erfolge', desc: 'Nächste Ziele' },
    tip: { name: '💡 Tipp', desc: 'Ein Tipp zum Tippen' }
  };
  // Schmaler wäre der Inhalt nicht mehr lesbar
  const MIN_W = { modes: 6, path: 5, hello: 4, stats: 4 };
  const B = (id, w, size = 'm', h = 0, hidden = false) => ({ id, w, h, size, hidden });
  const PRESETS = {
    standard: { name: '⭐ Standard', desc: 'Aufgeräumt: oben Begrüßung und Zahlen, dann die Spiele.',
      blocks: [B('hello', 8, 's'), B('stats', 4, 's'), B('modes', 12, 'm'), B('path', 8, 'm'), B('weak', 4, 'm'), B('ach', 8, 's'), B('tip', 4, 's')] },
    kompakt: { name: '🧩 Kompakt', desc: 'Alles auf einen Blick – Spiele als Liste, wenig Text.',
      blocks: [B('hello', 6, 's'), B('stats', 6, 's'), B('modes', 12, 's'), B('path', 8, 's'), B('weak', 4, 's'), B('ach', 12, 's', 0, true), B('tip', 12, 's', 0, true)] },
    fokus: { name: '🎯 Fokus', desc: 'Nur Spiele und Lernweg. Nichts lenkt ab.',
      blocks: [B('modes', 12, 'l'), B('path', 12, 'm'), B('hello', 12, 's', 0, true), B('stats', 12, 's', 0, true), B('weak', 12, 's', 0, true), B('ach', 12, 's', 0, true), B('tip', 12, 's', 0, true)] },
    spalten: { name: '📰 Zwei Spalten', desc: 'Links Infos, rechts die Spiele – gut für breite Bildschirme.',
      blocks: [B('hello', 4, 's'), B('modes', 8, 'm', 6), B('stats', 4, 's'), B('weak', 4, 's'), B('path', 12, 'm'), B('ach', 8, 's'), B('tip', 4, 's')] },
    spiele: { name: '🕹️ Spiele groß', desc: 'Große Spielkarten zuerst, darunter Zahlen und Ziele.',
      blocks: [B('modes', 12, 'l'), B('stats', 12, 's'), B('path', 8, 's'), B('weak', 4, 's'), B('ach', 12, 's'), B('hello', 12, 's', 0, true), B('tip', 12, 's', 0, true)] }
  };
  const WIDTHS = [['narrow', 'Schmal'], ['normal', 'Normal'], ['wide', 'Breit'], ['full', 'Ganze Breite']];
  const $ = id => document.getElementById(id);

  function cfg() {
    const c = Object.assign({ preset: 'standard', custom: null, pagew: 'normal', density: 'normal' }, Store.get('layout', {}) || {});
    if (!PRESETS[c.preset] && c.preset !== 'custom') c.preset = 'standard';
    if (!WIDTHS.some(w => w[0] === c.pagew)) c.pagew = 'normal';
    return c;
  }
  function save(c) { Store.set('layout', c); }
  // Blöcke prüfen: unbekannte weg, fehlende anhängen, Werte begrenzen (auch für alte/fremde Daten)
  function clean(list) {
    const out = [], seen = new Set();
    for (const b of Array.isArray(list) ? list : []) {
      if (!b || !BLOCKS[b.id] || seen.has(b.id)) continue;
      seen.add(b.id);
      out.push({ id: b.id, w: Math.max(MIN_W[b.id] || 3, Math.min(12, Math.round(+b.w) || 12)), h: Math.max(0, Math.min(10, Math.round(+b.h) || 0)),
        size: ['s', 'm', 'l'].includes(b.size) ? b.size : 'm', hidden: !!b.hidden && !BLOCKS[b.id].must });
    }
    for (const id in BLOCKS) if (!seen.has(id)) out.push(B(id, 12, 'm', 0, true));
    return out;
  }
  function blocks(c = cfg()) { return clean(c.preset === 'custom' && c.custom ? c.custom : PRESETS[c.preset].blocks); }

  // ---------- Anwenden ----------
  function apply() {
    const c = cfg();
    document.documentElement.dataset.pagew = c.pagew;
    document.documentElement.dataset.density = c.density;
    const grid = $('home-grid');
    if (!grid) return;
    blocks(c).forEach((b, i) => {
      const el = grid.querySelector(`[data-block="${b.id}"]`);
      if (!el) return;
      el.style.order = i;
      el.style.setProperty('--w', b.w);
      el.style.gridRow = b.h ? `span ${b.h}` : '';
      el.dataset.size = b.size;
      el.classList.toggle('hb-off', b.hidden);
    });
    if (editing) decorate();
  }

  // ---------- Baukasten ----------
  let editing = false, work = null;
  function edit() {
    const c = cfg();
    work = blocks(c);
    editing = true;
    App.show('home');
    document.body.classList.add('lay-edit');
    decorate();
    renderBar();
    window.scrollTo(0, 0);
  }
  function commit() {
    const c = cfg();
    c.preset = 'custom'; c.custom = clean(work);
    save(c);
    apply();
  }
  function stop(keep = true) {
    if (!editing) return;
    if (keep) commit();
    editing = false; work = null;
    document.body.classList.remove('lay-edit');
    document.querySelectorAll('#home-grid .hb-tools, #home-grid .hb-size').forEach(e => e.remove());
    document.querySelectorAll('#home-grid .hb').forEach(e => { e.draggable = false; });
    $('lay-bar').classList.add('hidden');
    apply();
  }
  function renderBar() {
    const bar = $('lay-bar');
    const off = work.filter(b => b.hidden);
    bar.innerHTML = `<div class="lay-bar-main"><b>🛠️ Baukasten</b>
        <span>Block am Griff <b>⠿</b> ziehen = verschieben · an der Ecke <b>◢</b> ziehen = breiter/schmaler und höher/niedriger · <b>S M L</b> = Inhalt kleiner oder größer.</span></div>
      <div class="lay-bar-tray">${off.length ? '<small>Ausgeblendet – zum Einblenden klicken:</small>' + off.map(b => `<button class="chip" data-show="${b.id}">＋ ${BLOCKS[b.id].name}</button>`).join('') : '<small>Alle Blöcke sind sichtbar. Mit 👁 blendest du einen aus.</small>'}</div>
      <div class="lay-bar-btns">
        <select class="field" id="lay-from" title="Mit einer Vorlage neu anfangen"><option value="">Vorlage laden …</option>${Object.entries(PRESETS).map(([k, p]) => `<option value="${k}">${p.name}</option>`).join('')}</select>
        <button class="btn small secondary" id="lay-reset">↺ Zurück auf Standard</button>
        <button class="btn small secondary" id="lay-cancel">Abbrechen</button>
        <button class="btn small primary" id="lay-done">✓ Fertig</button>
      </div>`;
    bar.classList.remove('hidden');
    bar.querySelectorAll('[data-show]').forEach(b => b.onclick = () => { const x = work.find(w => w.id === b.dataset.show); x.hidden = false; live(); });
    $('lay-from').onchange = e => { if (e.target.value) { work = clean(PRESETS[e.target.value].blocks); live(); } };
    $('lay-reset').onclick = () => { work = clean(PRESETS.standard.blocks); live(); };
    $('lay-cancel').onclick = () => stop(false);
    $('lay-done').onclick = () => { stop(true); if (typeof Sound !== 'undefined') Sound.click && Sound.click(); };
  }
  // Während des Bearbeitens nur anzeigen (gespeichert wird mit „Fertig“)
  function live() {
    const grid = $('home-grid');
    work.forEach((b, i) => {
      const el = grid.querySelector(`[data-block="${b.id}"]`);
      el.style.order = i; el.style.setProperty('--w', b.w); el.style.gridRow = b.h ? `span ${b.h}` : ''; el.dataset.size = b.size; el.classList.toggle('hb-off', b.hidden);
    });
    decorate(); renderBar();
  }
  function decorate() {
    const grid = $('home-grid');
    grid.querySelectorAll('.hb-tools, .hb-size').forEach(e => e.remove());
    for (const b of work) {
      const el = grid.querySelector(`[data-block="${b.id}"]`);
      if (!el) continue;
      el.draggable = true;
      el.insertAdjacentHTML('beforeend', `<div class="hb-tools"><span class="hb-drag" title="Ziehen zum Verschieben">⠿</span><b>${BLOCKS[b.id].name}</b>
        <span class="hb-dims">${b.w}/12${b.h ? ' · ' + b.h + ' Zeilen' : ''}</span>
        <span class="hb-btns">
          <button data-mv="-1" title="nach vorne">◀</button><button data-mv="1" title="nach hinten">▶</button>
          ${['s', 'm', 'l'].map(z => `<button data-sz="${z}" class="${b.size === z ? 'on' : ''}" title="Inhalt ${{ s: 'klein', m: 'mittel', l: 'groß' }[z]}">${z.toUpperCase()}</button>`).join('')}
          ${BLOCKS[b.id].must ? '' : '<button data-hide title="Ausblenden">👁</button>'}
        </span></div><div class="hb-size" title="Ziehen: Breite und Höhe ändern">◢</div>`);
      const tools = el.querySelector('.hb-tools');
      tools.querySelectorAll('[data-mv]').forEach(x => x.onclick = e => { e.stopPropagation(); move(b.id, +x.dataset.mv); });
      tools.querySelectorAll('[data-sz]').forEach(x => x.onclick = e => { e.stopPropagation(); b.size = x.dataset.sz; live(); });
      const hb = tools.querySelector('[data-hide]'); if (hb) hb.onclick = e => { e.stopPropagation(); b.hidden = true; live(); };
      resizer(el, b);
    }
  }
  function move(id, d) {
    const vis = work.filter(b => !b.hidden);
    const i = vis.findIndex(b => b.id === id), j = i + d;
    if (j < 0 || j >= vis.length) return;
    const a = work.indexOf(vis[i]), c = work.indexOf(vis[j]);
    [work[a], work[c]] = [work[c], work[a]];
    live();
  }
  function resizer(el, b) {
    const h = el.querySelector('.hb-size');
    h.onpointerdown = e => {
      e.preventDefault(); e.stopPropagation();
      el.draggable = false;
      h.setPointerCapture(e.pointerId);
      const grid = $('home-grid'), gr = grid.getBoundingClientRect(), r = el.getBoundingClientRect();
      const gap = parseFloat(getComputedStyle(grid).columnGap) || 16;
      const col = (gr.width + gap) / 12, row = 80 + gap;
      el.classList.add('hb-resizing');
      h.onpointermove = ev => {
        const w = Math.max(MIN_W[b.id] || 3, Math.min(12, Math.round((ev.clientX - r.left + gap) / col)));
        const hh = Math.max(0, Math.min(10, Math.round((ev.clientY - r.top + gap) / row)));
        if (w !== b.w || hh !== b.h) { b.w = w; b.h = hh <= 1 ? 0 : hh; el.style.setProperty('--w', b.w); el.style.gridRow = b.h ? `span ${b.h}` : ''; el.querySelector('.hb-dims').textContent = `${b.w}/12${b.h ? ' · ' + b.h + ' Zeilen' : ''}`; }
      };
      h.onpointerup = () => { h.onpointermove = h.onpointerup = null; el.classList.remove('hb-resizing'); el.draggable = true; live(); };
    };
  }
  // Ziehen und Ablegen: vor oder hinter den Block, über dem man loslässt
  let dragId = null;
  function initDrag() {
    const grid = $('home-grid');
    grid.addEventListener('dragstart', e => {
      if (!editing) return;
      const el = e.target.closest && e.target.closest('.hb'); if (!el) return;
      dragId = el.dataset.block; el.classList.add('hb-dragging');
      e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', dragId); } catch (x) {}
    });
    grid.addEventListener('dragend', () => { grid.querySelectorAll('.hb').forEach(x => x.classList.remove('hb-dragging', 'hb-before', 'hb-after')); dragId = null; });
    grid.addEventListener('dragover', e => {
      if (!editing || !dragId) return;
      const el = e.target.closest('.hb'); if (!el || el.dataset.block === dragId) return;
      e.preventDefault();
      const r = el.getBoundingClientRect(), after = (e.clientX - r.left) / r.width > 0.5;
      grid.querySelectorAll('.hb').forEach(x => x.classList.remove('hb-before', 'hb-after'));
      el.classList.add(after ? 'hb-after' : 'hb-before');
    });
    grid.addEventListener('drop', e => {
      if (!editing || !dragId) return;
      const el = e.target.closest('.hb'); if (!el) return;
      e.preventDefault();
      const r = el.getBoundingClientRect(), after = (e.clientX - r.left) / r.width > 0.5;
      const from = work.findIndex(b => b.id === dragId), item = work.splice(from, 1)[0];
      let to = work.findIndex(b => b.id === el.dataset.block); if (after) to++;
      work.splice(to, 0, item);
      live();
    });
    // im Baukasten keine Spiele starten
    grid.addEventListener('click', e => { if (editing && !e.target.closest('.hb-tools')) { e.preventDefault(); e.stopPropagation(); } }, true);
  }

  // ---------- Einstellungen → Layout ----------
  // Mini-Skelett einer Vorlage (zur Auswahl)
  function thumb(list) {
    return `<div class="lay-thumb">${clean(list).filter(b => !b.hidden).map(b => `<i class="lt-${b.id}" style="grid-column:span ${b.w};${b.h ? `grid-row:span ${Math.min(4, Math.ceil(b.h / 2))}` : ''}"></i>`).join('')}</div>`;
  }
  function renderSettings(host) {
    if (!host) return;
    const c = cfg();
    const card = (id, name, desc, list) => `<button class="lay-card ${c.preset === id ? 'sel' : ''}" data-lay="${id}">${thumb(list)}<b>${name}</b><small>${desc}</small></button>`;
    host.innerHTML = `<div class="lay-cards">${Object.entries(PRESETS).map(([k, p]) => card(k, p.name, p.desc, p.blocks)).join('')}
        ${card('custom', '🛠️ Eigenes Layout', c.custom ? 'Dein selbst gebautes Layout.' : 'Noch nicht gebaut – starte mit dem Baukasten.', c.custom || PRESETS.standard.blocks)}</div>
      <div class="lay-actions"><button class="btn primary" id="lay-edit">🛠️ Baukasten öffnen</button><small class="muted">Startet mit dem gerade gewählten Layout als Skelett-Vorlage.</small></div>
      <div class="set-row"><div class="opt-row"><b>↔️ Seitenbreite (alle Seiten)</b><div class="seg" id="lay-w">${WIDTHS.map(([v, l]) => `<label><input type="radio" name="lay-w" value="${v}" ${c.pagew === v ? 'checked' : ''}> ${l}</label>`).join('')}</div></div>
      <div class="opt-row"><b>↕️ Abstände</b><div class="seg" id="lay-d">${[['normal', 'Normal'], ['compact', 'Eng']].map(([v, l]) => `<label><input type="radio" name="lay-d" value="${v}" ${c.density === v ? 'checked' : ''}> ${l}</label>`).join('')}</div></div></div>`;
    host.querySelectorAll('[data-lay]').forEach(b => b.onclick = () => {
      const x = cfg();
      if (b.dataset.lay === 'custom' && !x.custom) { edit(); return; }
      x.preset = b.dataset.lay; save(x); apply(); renderSettings(host);
    });
    $('lay-edit').onclick = edit;
    host.querySelectorAll('[name=lay-w]').forEach(r => r.onchange = () => { const x = cfg(); x.pagew = r.value; save(x); apply(); });
    host.querySelectorAll('[name=lay-d]').forEach(r => r.onchange = () => { const x = cfg(); x.density = r.value; save(x); apply(); });
  }

  function init() {
    initDrag();
    apply();
    App.onLeave('home', () => { if (editing) stop(true); });
  }
  return { init, apply, edit, stop, renderSettings, PRESETS, BLOCKS, clean, cfg, isEditing: () => editing };
})();
