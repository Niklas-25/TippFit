// =====================================================================
// VERSION 2.2: Menüleiste (Lage, Größe, fest beim Scrollen), Kartenstil,
// Hinweis bei Bildschirm-Tastaturen und Texte, die in ihren Kästen bleiben.
// Gespeichert unter „navbar“: { pos, fixed, size (0–100), cards }
// =====================================================================

const NavBar = (() => {
  const DEF = { pos: 'top', fixed: true, size: 30, cards: 'classic' };
  const POS = [['top', '⬆️ oben'], ['bottom', '⬇️ unten'], ['left', '⬅️ links'], ['right', '➡️ rechts']];
  const STEPS = [['s', 'Klein', 10], ['m', 'Mittel', 30], ['l', 'Groß', 60]];
  const CARDS = [['classic', 'Klassisch', 'wie bisher'], ['modern', 'Modern', 'runder, weiche Schatten'], ['simple', 'Schlicht', 'flach mit feinem Rand'],
    ['flat', 'Ohne Schatten', 'ganz ruhig'], ['deep', 'Starker Schatten', 'Karten schweben'], ['3d', '3D', 'wie Tasten zum Drücken']];
  const SIDE_MIN = 980;            // darunter wird aus der Seitenleiste automatisch eine Leiste oben
  const $ = id => document.getElementById(id);
  let hinted = false, lastEff = null, ro = null;

  function cfg() {
    const c = Object.assign({}, DEF, Store.get('navbar', {}) || {});
    if (!POS.some(p => p[0] === c.pos)) c.pos = DEF.pos;
    if (!CARDS.some(p => p[0] === c.cards)) c.cards = DEF.cards;
    c.size = Math.max(0, Math.min(100, Math.round(+c.size))); if (!isFinite(c.size)) c.size = DEF.size;
    c.fixed = c.fixed !== false;
    return c;
  }
  function save(c) { Store.set('navbar', c); }
  const side = p => p === 'left' || p === 'right';
  function effective(c) { return side(c.pos) && innerWidth < SIDE_MIN ? 'top' : c.pos; }

  function apply() {
    const c = cfg(), root = document.documentElement, pos = effective(c);
    root.dataset.nav = pos;
    root.dataset.navfix = side(pos) || c.fixed ? '1' : '0';
    root.dataset.cards = c.cards;
    const k = c.size / 100;
    root.style.setProperty('--nav-k', k.toFixed(3));
    root.style.setProperty('--nav-z', (0.75 + 0.85 * k).toFixed(3));
    // unten: Leiste hinter den Inhalt stellen (auch für die Tab-Reihenfolge)
    const tb = document.querySelector('.topbar'), main = $('app');
    if (tb && main) {
      const after = !!(main.compareDocumentPosition(tb) & Node.DOCUMENT_POSITION_FOLLOWING);
      if (pos === 'bottom' && !after) main.after(tb);
      if (pos !== 'bottom' && after) main.before(tb);
    }
    if (side(c.pos) && pos !== c.pos && lastEff !== pos && !hinted) {
      hinted = true;
      toast('↔️ Für die Seitenleiste ist das Fenster gerade zu schmal – das Menü steht deshalb oben. Bei einem breiteren Fenster kommt es wieder an die Seite.');
    }
    lastEff = pos;
    measure();
  }
  // Maße der Leiste als CSS-Variablen (für Abstände, klebende Leisten und Knöpfe am Rand)
  function measure() {
    const tb = document.querySelector('.topbar'), root = document.documentElement;
    if (!tb) return;
    const r = tb.getBoundingClientRect(), pos = root.dataset.nav, fix = root.dataset.navfix === '1';
    const v = { t: 0, b: 0, l: 0, r: 0 };
    if (pos === 'top' && fix) v.t = r.height;
    if (pos === 'bottom' && fix) v.b = r.height;
    if (pos === 'left') v.l = r.width;
    if (pos === 'right') v.r = r.width;
    for (const k in v) root.style.setProperty('--nav-' + k, Math.round(v[k]) + 'px');
    root.style.setProperty('--nav-h', Math.round(r.height) + 'px');
  }
  function toast(msg) {
    const el = document.createElement('div');
    el.className = 'bg-toast nav-toast'; el.setAttribute('role', 'status');
    el.innerHTML = `<b>${msg}</b><div><button type="button" class="btn small secondary">OK</button></div>`;
    el.querySelector('button').onclick = () => el.remove();
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 9000);
  }

  function renderSettings(host) {
    if (!host) return;
    const c = cfg();
    const radios = (name, list, val) => list.map(([v, l]) => `<label><input type="radio" name="${name}" value="${v}" ${val === v ? 'checked' : ''}> ${l}</label>`).join('');
    const step = (STEPS.find(s => s[2] === c.size) || [])[0] || '';
    host.innerHTML = `
      <div class="set-row">
        <div class="opt-row"><b id="nv-pos-l">📍 Lage der Menüleiste</b><div class="seg" role="radiogroup" aria-labelledby="nv-pos-l">${radios('nv-pos', POS, c.pos)}</div>
          <small class="muted">Links und rechts bleibt die Leiste immer sichtbar. Ist das Fenster zu schmal, rückt sie automatisch nach oben.</small></div>
        <div class="opt-row ${side(c.pos) ? 'hidden' : ''}" id="nv-fix-row"><b id="nv-fix-l">📌 Beim Scrollen</b><div class="seg" role="radiogroup" aria-labelledby="nv-fix-l">${radios('nv-fix', [['1', 'bleibt sichtbar'], ['0', 'scrollt mit']], c.fixed ? '1' : '0')}</div></div>
      </div>
      <div class="set-row">
        <div class="opt-row"><b id="nv-size-l">🔍 Größe</b><div class="seg" role="radiogroup" aria-labelledby="nv-size-l">${radios('nv-size', STEPS.map(s => [s[0], s[1]]), step)}</div>
          <div class="slider-row"><label for="nv-slider">stufenlos</label><input type="range" id="nv-slider" min="0" max="100" value="${c.size}" aria-describedby="nv-size-hint"><span id="nv-slider-v">${c.size} %</span></div>
          <small class="muted" id="nv-size-hint">Als Seitenleiste höchstens ein Drittel der Fensterbreite.</small></div>
      </div>
      <div class="opt-row"><b id="nv-cards-l">🃏 Aussehen der Karten</b>
        <div class="nv-cards" role="radiogroup" aria-labelledby="nv-cards-l">${CARDS.map(([v, l, d]) => `<label class="nv-card" data-cards-demo="${v}"><input type="radio" name="nv-cards" value="${v}" ${c.cards === v ? 'checked' : ''}><span class="nv-demo"></span><b>${l}</b><small>${d}</small></label>`).join('')}</div></div>`;
    const upd = f => { const x = cfg(); f(x); save(x); apply(); };
    host.querySelectorAll('[name=nv-pos]').forEach(r => r.onchange = () => { upd(x => x.pos = r.value); $('nv-fix-row').classList.toggle('hidden', side(r.value)); });
    host.querySelectorAll('[name=nv-fix]').forEach(r => r.onchange = () => upd(x => x.fixed = r.value === '1'));
    host.querySelectorAll('[name=nv-size]').forEach(r => r.onchange = () => { const s = STEPS.find(q => q[0] === r.value); upd(x => x.size = s[2]); $('nv-slider').value = s[2]; $('nv-slider-v').textContent = s[2] + ' %'; });
    const sl = $('nv-slider');
    sl.oninput = () => {
      const v = +sl.value; $('nv-slider-v').textContent = v + ' %';
      host.querySelectorAll('[name=nv-size]').forEach(r => { r.checked = (STEPS.find(q => q[0] === r.value) || [])[2] === v; });
      upd(x => x.size = v);
    };
    host.querySelectorAll('[name=nv-cards]').forEach(r => r.onchange = () => upd(x => x.cards = r.value));
  }

  function init() {
    apply();
    let t = 0;
    addEventListener('resize', () => { clearTimeout(t); t = setTimeout(apply, 120); });
    const tb = document.querySelector('.topbar');
    if (tb && 'ResizeObserver' in window) { ro = new ResizeObserver(() => measure()); ro.observe(tb); }
  }
  return { init, apply, cfg, renderSettings, effective };
})();

// ---------------------------------------------------------------------
// Bildschirm-Tastatur erkannt? Auf Touch-Geräten ein gelber Hinweis, bis
// eine echte Taste gedrückt wurde. Bildschirm-Tastaturen melden meist
// keyCode 229 bzw. key „Unidentified“. Kommt bei jedem Neuladen wieder.
// ---------------------------------------------------------------------
const KbdHint = (() => {
  let box = null, done = false;
  function touchy() { return matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints || 0) > 0 && !matchMedia('(pointer: fine)').matches; }
  function show() {
    if (box || done) return;
    box = document.createElement('div');
    box.className = 'kbd-hint'; box.setAttribute('role', 'status');
    box.innerHTML = `<div><b>⌨️ Bitte eine echte Tastatur anschließen</b>
      <span>TippFit ist für das 10-Finger-Schreiben auf einer richtigen Tastatur gemacht. Bildschirm-Tastaturen passen nicht dazu: Finger, Tastengefühl und Tempo sind dort ganz anders. Zum Ausprobieren kannst du die Tasten der gezeigten Tastatur antippen. Das steht dann auch in der Auswertung.</span></div>
      <button type="button" class="kbd-hint-x" aria-label="Hinweis zur Tastatur schließen" title="Schließen">✕</button>`;
    box.querySelector('button').onclick = hide;
    document.body.appendChild(box);
  }
  function hide() { done = true; if (box) { box.remove(); box = null; } }
  function init() {
    if (!touchy()) return;
    show();
    document.addEventListener('keydown', e => {
      if (done) return;
      const virtual = e.keyCode === 229 || e.key === 'Unidentified' || e.key === 'Process' || !e.key;
      if (!virtual) hide();
    }, true);
  }
  return { init, hide };
})();

// ---------------------------------------------------------------------
// Texte bleiben in ihren Kästen: erst Umbruch zwischen Wörtern (CSS),
// dann etwas kleinere Schrift, zuletzt „…“ mit dem ganzen Text beim Darüberfahren.
// ---------------------------------------------------------------------
const FitText = (() => {
  const SEL = '#player-name-display, .menu-card b, .hb-head h3, .qs b, .qs small, .shop-card > b, .ach-card b, .pill, .nav-main .lbl, .nav-icon .lbl, .lay-card b, .page-title, .prof-name, .setup-bar b';
  let busy = false, t = 0;
  function fit(el) {
    if (!el.isConnected || !el.offsetParent || getComputedStyle(el).display === 'inline') return;
    el.style.fontSize = ''; el.classList.remove('fit-cut');
    if (el.scrollWidth <= el.clientWidth + 1) { if (el.dataset.fitTitle) { el.removeAttribute('title'); delete el.dataset.fitTitle; } return; }
    const base = parseFloat(getComputedStyle(el).fontSize) || 16;
    let fs = base;
    while (el.scrollWidth > el.clientWidth + 1 && fs > base * 0.9) { fs -= base * 0.04; el.style.fontSize = fs.toFixed(1) + 'px'; }
    if (el.scrollWidth > el.clientWidth + 1) {
      el.classList.add('fit-cut');
      if (!el.title || el.dataset.fitTitle) { el.title = el.textContent.trim(); el.dataset.fitTitle = '1'; }
    } else if (el.dataset.fitTitle) { el.removeAttribute('title'); delete el.dataset.fitTitle; }
  }
  function run() {
    if (busy) return; busy = true;
    try { document.querySelectorAll(SEL).forEach(fit); } finally { busy = false; }
  }
  function soon() { clearTimeout(t); t = setTimeout(run, 150); }
  function init() {
    addEventListener('resize', soon);
    if (typeof App !== 'undefined' && App.alsoOnEnter) ['home', 'profile', 'shop', 'achievements', 'progress', 'settings', 'setup'].forEach(s => App.alsoOnEnter(s, soon));
    new MutationObserver(soon).observe($q('.topbar') || document.body, { childList: true, subtree: true, characterData: true });
    soon(); setTimeout(run, 800);
  }
  const $q = s => document.querySelector(s);
  return { init, run };
})();

// ---------------------------------------------------------------------
// Profil: aufklappbare Bereiche (Zustand wird gemerkt) und eine kleine
// Schaukasten-Box rechts in der Kopfzeile, deren Inhalt man selbst wählt.
// ---------------------------------------------------------------------
const ProfileUX = (() => {
  const OPEN_DEF = { avatar: true, stats: false, garage: false, hangar: false, rounds: false, 'st-rec': true, 'st-hab': true, 'st-let': true };
  const BOX = [['keys', '⌨️ ASDF JKLÖ'], ['pattern', '▦ Muster'], ['avatar', '🙂 Profilbild'], ['best', '⚡ Bestwert'], ['streak', '🔥 Serie'], ['time', '⏳ Übungszeit'], ['ach', '🏅 Erfolge']];
  const $ = id => document.getElementById(id);
  const openState = () => Object.assign({}, OPEN_DEF, Store.get('profile_open', {}) || {});
  const boxState = () => { const v = Store.get('profile_box', null); return Array.isArray(v) ? v.filter(k => BOX.some(b => b[0] === k)) : ['keys']; };

  function setOpen(panel, id, open) {
    panel.classList.toggle('pc-closed', !open);
    const b = panel.querySelector(':scope > h3 .pc-tog');
    if (b) b.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  function collapsibles() {
    const scr = $('screen-profile'); if (!scr) return;
    const map = [['stats', '.stats-panel'], ['garage', '.garage-panel'], ['hangar', '.hangar-panel']];
    const panels = [...scr.querySelectorAll(':scope > .panel')];
    panels.forEach(p => {
      if (p.dataset.pc) return;
      let id = (map.find(([, s]) => p.matches(s)) || [])[0];
      if (!id && p.querySelector('#prof-avatars')) id = 'avatar';
      if (!id && p.querySelector('#prof-rounds')) id = 'rounds';
      if (!id) return;
      p.dataset.pc = id; p.classList.add('pc');
      const h = p.querySelector(':scope > h3'); if (!h) return;
      const body = document.createElement('div'); body.className = 'pc-body'; body.id = 'pc-body-' + id;
      while (h.nextSibling) body.appendChild(h.nextSibling);
      p.appendChild(body);
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'pc-tog'; btn.setAttribute('aria-controls', body.id);
      btn.innerHTML = `<span class="pc-t">${h.innerHTML}</span><span class="pc-arrow" aria-hidden="true">▾</span>`;
      h.textContent = ''; h.appendChild(btn);
      btn.addEventListener('click', () => {
        const st = openState(), now = p.classList.contains('pc-closed');
        st[id] = now; Store.set('profile_open', st); setOpen(p, id, now);
        if (now && id === 'stats' && typeof Stats !== 'undefined') Stats.renderProfile();
      });
      setOpen(p, id, openState()[id] !== false);
    });
  }
  // Unterbereiche der Statistik („Meine Rekorde“, „Wie ich übe“, „Meine Buchstaben“)
  function statSections() {
    const box = $('prof-stats'); if (!box || box.dataset.pcDone === box.innerHTML.length + '') return;
    const st = openState(), keys = ['st-rec', 'st-hab', 'st-let'];
    const hs = [...box.querySelectorAll(':scope > h4.st-h')];
    hs.forEach((h, i) => {
      const key = keys[i] || 'st-' + i, det = document.createElement('details');
      det.className = 'st-sec'; det.dataset.k = key; if (st[key] !== false) det.open = true;
      const sum = document.createElement('summary'); sum.className = 'st-h'; sum.innerHTML = h.innerHTML;
      det.appendChild(sum);
      let n = h.nextSibling; h.replaceWith(det);
      while (n && !(n.nodeType === 1 && n.matches('h4.st-h'))) { const nx = n.nextSibling; det.appendChild(n); n = nx; }
      det.addEventListener('toggle', () => { const s = openState(); s[key] = det.open; Store.set('profile_open', s); });
    });
    box.dataset.pcDone = box.innerHTML.length + '';
  }

  // Profil-Kopf wie die Begrüßung auf der Startseite: „ASDF JKLÖ“ als Schriftzug im Hintergrund.
  // Dazu kleine Fenster (Profilbild, Bestwert …), frei verschiebbar und in der Größe veränderbar –
  // nur innerhalb des Kopfes, mit leichtem Einrasten, immer hinter dem Text.
  const WDEF = { avatar: { x: 64, y: 12, w: 13, h: 40 }, best: { x: 79, y: 12, w: 18, h: 24 }, streak: { x: 79, y: 40, w: 18, h: 24 },
    time: { x: 60, y: 62, w: 18, h: 26 }, ach: { x: 79, y: 68, w: 18, h: 24 } };
  const SNAP = 2, clampN = (v, a, b) => Math.max(a, Math.min(b, v)), snap = v => Math.round(v / SNAP) * SNAP;
  const wState = () => Object.assign({}, Store.get('profile_widgets', {}) || {});
  function wPos(id) { const st = wState()[id], d = WDEF[id]; return st && isFinite(st.x) ? st : Object.assign({}, d); }
  function wSave(id, p) { const st = wState(); st[id] = p; Store.set('profile_widgets', st); }
  function place(el, p) { el.style.left = p.x + '%'; el.style.top = p.y + '%'; el.style.width = p.w + '%'; el.style.height = p.h + '%'; }
  function fit(p) { p.w = clampN(p.w, 8, 60); p.h = clampN(p.h, 14, 90); p.x = clampN(p.x, 0, 100 - p.w); p.y = clampN(p.y, 0, 100 - p.h); return p; }

  function widgetHTML(id, s, n) {
    if (id === 'avatar') return `<span class="pw-av">${escapeHTML($('prof-avatar-big') ? $('prof-avatar-big').textContent : '🙂')}</span>`;
    const F = { best: ['⚡', s && s.best && s.best.apm ? n(s.best.apm) : '–', 'Anschläge/Min'], streak: ['🔥', n(s ? s.bestStreak || 0 : 0), 'Tage Serie'],
      time: ['⏳', s ? Stats.dur(s.seconds || 0) : '–', 'Übungszeit'], ach: ['🏅', s ? `${n(s.ach || 0)}/${n(s.achTotal || 0)}` : '–', 'Erfolge'] }[id];
    return `<span class="pw-i" aria-hidden="true">${F[0]}</span><b>${F[1]}</b><small>${F[2]}</small>`;
  }
  const NAMES = { avatar: 'Profilbild', best: 'Bestwert', streak: 'Serie', time: 'Übungszeit', ach: 'Erfolge' };

  function drag(el, id, hero, mode, e) {
    e.preventDefault(); e.stopPropagation();
    const r = hero.getBoundingClientRect(), p0 = wPos(id), sx = e.clientX, sy = e.clientY;
    el.setPointerCapture(e.pointerId); el.classList.add('pw-drag'); document.body.classList.add('pw-dragging');
    const mv = ev => {
      const dx = (ev.clientX - sx) / r.width * 100, dy = (ev.clientY - sy) / r.height * 100;
      const p = Object.assign({}, p0);
      if (mode === 'move') { p.x = snap(p0.x + dx); p.y = snap(p0.y + dy); } else { p.w = snap(p0.w + dx); p.h = snap(p0.h + dy); }
      place(el, fit(p)); el._p = p;
    };
    const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.classList.remove('pw-drag'); document.body.classList.remove('pw-dragging'); if (el._p) wSave(id, el._p); };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }

  function showcase() {
    const hero = document.querySelector('#screen-profile .profile-hero'); if (!hero) return;
    const old = $('prof-show'); if (old) old.remove();
    hero.classList.add('ph');
    if (!hero.querySelector('.ph-deco')) hero.insertAdjacentHTML('afterbegin', '<div class="ph-deco" aria-hidden="true">ASDF JKLÖ</div><div class="ph-layer" id="ph-layer"></div>');
    let tools = $('prof-tools');
    if (!tools) {
      tools = document.createElement('div'); tools.id = 'prof-tools'; tools.className = 'prof-tools';
      tools.innerHTML = `<span class="pt-l" id="pt-l">Im Kopf zeigen:</span><div class="pt-btns" role="group" aria-labelledby="pt-l">${BOX.map(([k, l]) => `<button type="button" data-ps="${k}" aria-pressed="false">${l}</button>`).join('')}</div>
        <button type="button" class="pt-reset" id="pt-reset" title="Fenster wieder an ihren Standardplatz">↺ Anordnung</button>
        <small class="pt-hint">Fenster ziehen zum Verschieben, Ecke ◢ für die Größe. Ohne Maus: Fenster anwählen, Pfeiltasten verschieben, Umschalt + Pfeiltasten ändern die Größe.</small>`;
      hero.after(tools);
      tools.addEventListener('click', e => {
        if (e.target.closest('#pt-reset')) { Store.set('profile_widgets', {}); showcase(); return; }
        const b = e.target.closest('[data-ps]'); if (!b) return;
        let v = boxState(); v = v.includes(b.dataset.ps) ? v.filter(k => k !== b.dataset.ps) : v.concat(b.dataset.ps);
        Store.set('profile_box', v); showcase();
      });
    }
    const on = boxState();
    tools.querySelectorAll('[data-ps]').forEach(b => b.setAttribute('aria-pressed', on.includes(b.dataset.ps) ? 'true' : 'false'));
    hero.classList.toggle('ph-keys', on.includes('keys'));
    hero.classList.toggle('ph-pattern', on.includes('pattern'));
    let s = null; try { s = typeof Stats !== 'undefined' ? Stats.compute() : null; } catch (e) { s = null; }
    const n = v => (typeof Stats !== 'undefined' ? Stats.n(v) : String(v));
    const layer = $('ph-layer'); layer.innerHTML = '';
    for (const id of Object.keys(WDEF)) {
      if (!on.includes(id)) continue;
      const el = document.createElement('div');
      el.className = 'pw pw-' + id; el.tabIndex = 0; el.setAttribute('role', 'group');
      el.setAttribute('aria-label', `${NAMES[id]} – Fenster. Pfeiltasten verschieben, Umschalt und Pfeiltasten ändern die Größe.`);
      el.innerHTML = `<div class="pw-c">${widgetHTML(id, s, n)}</div><span class="pw-rs" aria-hidden="true">◢</span>`;
      place(el, fit(wPos(id)));
      el.addEventListener('pointerdown', e => { if (e.button) return; drag(el, id, hero, e.target.closest('.pw-rs') ? 'size' : 'move', e); });
      el.addEventListener('keydown', e => {
        const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!k) return;
        e.preventDefault(); e.stopPropagation();
        const p = wPos(id);
        if (e.shiftKey) { p.w += k[0] * SNAP; p.h += k[1] * SNAP; } else { p.x += k[0] * SNAP; p.y += k[1] * SNAP; }
        place(el, fit(p)); wSave(id, p);
      });
      layer.appendChild(el);
    }
  }

  function render() { collapsibles(); statSections(); showcase(); }
  function init() {
    collapsibles();
    if (typeof App !== 'undefined' && App.alsoOnEnter) App.alsoOnEnter('profile', () => setTimeout(render, 0));
    const ps = $('prof-stats');
    if (ps) new MutationObserver(() => statSections()).observe(ps, { childList: true });
  }
  return { init, render };
})();

// ---------------------------------------------------------------------
// 3D-Karten: leichte Neigung zur Maus und Glanz (nur bei Kartenstil „3D“
// und eingeschalteten Animationen).
// ---------------------------------------------------------------------
const Tilt = (() => {
  const SEL = '.panel, .menu-card, .qs, .shop-card, .ach-card, .mode-card, .lay-card, .hero-main, .profile-hero, .shop-hero';
  const BIG = '.hero-main, .profile-hero, .shop-hero, .panel';
  let cur = null;
  const active = () => document.documentElement.dataset.cards === '3d' && document.documentElement.dataset.motion !== 'off';
  function reset(el) { if (!el) return; el.classList.remove('tilt-on'); ['--rx', '--ry', '--mx', '--my'].forEach(v => el.style.removeProperty(v)); }
  function init() {
    if (!matchMedia('(pointer: fine)').matches) return;
    document.addEventListener('pointermove', e => {
      let el = active() && e.target.closest ? e.target.closest(SEL) : null;
      if (el && el.parentElement && el.parentElement.closest('.menu-card, .shop-card, .qs')) el = el.parentElement.closest('.menu-card, .shop-card, .qs');
      if (el !== cur) { reset(cur); cur = el; }
      if (!el) return;
      const r = el.getBoundingClientRect(), u = (e.clientX - r.left) / r.width, v = (e.clientY - r.top) / r.height;
      const max = el.matches(BIG) ? 1.6 : 7;
      el.classList.add('tilt-on');
      el.style.setProperty('--ry', ((u - 0.5) * 2 * max).toFixed(2) + 'deg');
      el.style.setProperty('--rx', ((0.5 - v) * 2 * max).toFixed(2) + 'deg');
      el.style.setProperty('--mx', (u * 100).toFixed(1) + '%');
      el.style.setProperty('--my', (v * 100).toFixed(1) + '%');
    }, { passive: true });
    document.addEventListener('pointerleave', () => { reset(cur); cur = null; });
  }
  return { init };
})();

// Feld „Spiel“ in der Menüleiste: führt zurück ins Spielmenü des aktuellen Spiels
const GameNav = (() => {
  const PLAY = ['balloon', 'reaction', 'rhythm', 'race', 'speed', 'words', 'orbit', 'flight', 'story', 'lesson'];
  function init() {
    const b = document.getElementById('nav-game'); if (!b) return;
    b.addEventListener('click', () => {
      const scr = App.current(), g = b.dataset.game;
      if (PLAY.includes(scr) || scr === 'setup' || scr === 'lesson-select' || scr === 'weak') return;   // man ist schon dort
      if (g === 'lessons') App.show('lesson-select');
      else if (g === 'weak') App.show('weak');
      else if (g && Games.get(g)) Games.open(g);
    });
  }
  return { init };
})();
