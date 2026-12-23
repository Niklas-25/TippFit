// =====================================================================
// VERSION 20: BEDIENUNG
//  • Menüband: der aktive Bereich ist markiert
//  • ❓ Hilfe: „Was finde ich wo?“ und eine kurze Tour durch das Menüband
//  • ⓘ-Knöpfe: Hinweistexte sind eingeklappt und erscheinen erst auf Klick
// =====================================================================

const Info = (() => {
  let n = 0;
  // Knopf + eingeklappter Text. Der Knopf kommt neben die Überschrift, der Text darunter.
  function pair(html) {
    const id = 'info-' + (++n);
    return { btn: `<button type="button" class="info-i" data-info="${id}" aria-expanded="false" aria-controls="${id}" title="Mehr Infos">i</button>`,
      box: `<div class="info-txt" id="${id}">${html}</div>` };
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('.info-i');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const box = document.getElementById(b.dataset.info);
    if (!box) return;
    const open = !box.classList.contains('open');
    box.classList.toggle('open', open);
    b.setAttribute('aria-expanded', open);
  });
  return { pair };
})();

const Nav = (() => {
  // Welcher Reiter gehört zu welchem Bildschirm?
  // v2.2: Spiele, Lektionen und Spielmenü haben ein eigenes Feld mit dem Namen des Spiels
  const TAB = { home: 'home', 'lesson-select': 'game', setup: 'game', lesson: 'game', weak: 'game', results: 'game',
    balloon: 'game', reaction: 'game', rhythm: 'game', race: 'game', speed: 'game', words: 'game', orbit: 'game', flight: 'game', story: 'game',
    progress: 'progress', achievements: 'achievements', shop: 'shop', garage: 'shop', hangar: 'shop', settings: 'settings', profile: 'profile' };
  let lastGame = null;
  function gameTab(screen) {
    const b = document.getElementById('nav-game'); if (!b) return;
    let id = null, icon = '🎮', title = '';
    if (screen === 'setup' && typeof Games !== 'undefined') id = Games.currentId();
    else if (['balloon', 'reaction', 'rhythm', 'race', 'speed', 'words', 'orbit', 'flight', 'story'].includes(screen)) id = screen;
    else if (screen === 'results') id = lastGame;
    if (id && typeof Games !== 'undefined' && Games.get(id)) { const g = Games.get(id); icon = g.icon; title = g.title; lastGame = id; }
    else if (screen === 'lesson-select' || screen === 'lesson' || (screen === 'results' && lastGame === 'lessons')) { icon = '📘'; title = 'Lektionen'; lastGame = 'lessons'; }
    else if (screen === 'weak' || (screen === 'results' && lastGame === 'weak')) { icon = '🎯'; title = 'Schwächentraining'; lastGame = 'weak'; }
    const show = TAB[screen] === 'game' && !!title;
    b.hidden = !show;
    if (show) { b.querySelector('.ni').textContent = icon; b.querySelector('.lbl').textContent = title; b.dataset.game = lastGame || ''; b.title = title + ' – zum Spielmenü'; }
  }
  function mark(screen) {
    gameTab(screen);
    const t = TAB[screen] || '';
    document.querySelectorAll('.topbar [data-tab]').forEach(b => {
      const on = b.dataset.tab === t;
      b.classList.toggle('active', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
  }

  const AREAS = [
    ['home', '🏠', 'Start', 'Lektionen und alle Spiele. Hier fängst du an – der Lernweg zeigt, welche Lektion als Nächstes dran ist.'],
    ['progress', '📈', 'Fortschritt', 'Deine Lernkurve (jede Runde oder Tagesschnitt), Bestwerte und die letzten Runden. Hier sicherst du auch deinen Fortschritt.'],
    ['achievements', '🏅', 'Erfolge', 'Abzeichen für Ausdauer, Tempo und Genauigkeit. Viele schalten neue Designs und Sounds frei.'],
    ['shop', '🛍️', 'Shop', 'Mit 🪙 Münzen kaufst du Profilbilder, Designs, Soundeffekte, Spiel-Hintergründe und Teile für Auto und Papierflieger – mit Vorschau vor dem Kauf.'],
    ['settings', '⚙️', 'Einstellungen', 'Ton, Design, Layout der Startseite, Tastatur-Farben, eigene Lieder und Texte.'],
    ['profile', '👤', 'Profil', 'Name, Klasse, Profilbild, Statistik, Kalender, die Garage für dein Rennauto und die Werkstatt für deinen Papierflieger.']
  ];
  function help() {
    App.modal(`<h2>❓ Was finde ich wo?</h2>
      <p class="muted" style="text-align:center;margin:0">Oben im Menüband sind alle Bereiche. Der Bereich, in dem du gerade bist, ist weiß hinterlegt.</p>
      <div class="help-map">${AREAS.map(([id, ic, t, d]) => `<button class="help-card" data-help-go="${id}"><span class="hi">${ic}</span><span><b>${t}</b><small>${d}</small></span></button>`).join('')}</div>
      <p class="muted" style="font-size:.9rem;margin:10px 0 0">💡 Kleine <span class="info-i" style="pointer-events:none">i</span>-Knöpfe neben Überschriften zeigen eine Erklärung, wenn du sie anklickst. Mit <kbd>Esc</kbd> hältst du jedes Spiel an.</p>`,
      [{ label: '🧭 Kurze Tour', cls: 'secondary', fn: tour }, { label: '👋 Einführung', cls: 'secondary', fn: () => { Welcome.open(); } }, { label: 'Schließen', cls: 'primary', esc: true }],
      box => box.querySelectorAll('[data-help-go]').forEach(b => b.onclick = () => { App.closeModal(); App.show(b.dataset.helpGo); }));
  }

  // ---------- Tour: Schritt für Schritt durch das Menüband ----------
  const STEPS = [
    ['.nav-main [data-tab=home]', '🏠 Start', 'Hier sind die Lektionen und alle Spiele. Klick auf ein Spiel, stell es ein und drück unten auf „Los geht\'s!“.'],
    ['.nav-main [data-tab=progress]', '📈 Fortschritt', 'Hier siehst du, wie du besser wirst – jede Runde als Punkt im Diagramm.'],
    ['.nav-main [data-tab=achievements]', '🏅 Erfolge', 'Abzeichen sammeln! Manche schalten neue Designs frei.'],
    ['.nav-main [data-tab=shop]', '🛍️ Shop', 'Für gutes Üben bekommst du 🪙 Münzen. Hier gibst du sie aus – jedes Design kannst du vorher ansehen.'],
    ['.nav-side [data-tab=settings]', '⚙️ Einstellungen', 'Ton, Design und sogar das Layout der Startseite kannst du hier selbst bestimmen.'],
    ['.nav-side [data-tab=profile]', '👤 Dein Profil', 'Name, Klasse, Profilbild und deine Statistik.'],
    ['#nav-help', '❓ Hilfe', 'Wenn du etwas nicht findest: einfach hier klicken.']
  ];
  let tourEls = null;
  function tourEnd() { if (tourEls) { tourEls.forEach(e => e.remove()); tourEls = null; } document.removeEventListener('keydown', tourKey, true); }
  function tourKey(e) { if (e.key === 'Escape') { e.stopPropagation(); tourEnd(); } }
  function tour() {
    tourEnd();
    const shade = document.createElement('div'); shade.className = 'tour-shade';
    const bub = document.createElement('div'); bub.className = 'tour-bubble'; bub.setAttribute('role', 'dialog'); bub.setAttribute('aria-label', 'Kurze Tour');
    document.body.append(shade, bub); tourEls = [shade, bub];
    document.addEventListener('keydown', tourKey, true);
    let i = 0;
    const step = () => {
      const [sel, t, txt] = STEPS[i];
      const el = document.querySelector(sel);
      if (!el || !el.offsetParent) { if (++i < STEPS.length) return step(); return tourEnd(); }
      const r = el.getBoundingClientRect();
      Object.assign(shade.style, { left: r.left - 6 + 'px', top: r.top - 6 + 'px', width: r.width + 12 + 'px', height: r.height + 12 + 'px' });
      bub.innerHTML = `<h4>${t}</h4><p>${txt}</p><div class="tour-foot"><span class="tour-dots">${i + 1} / ${STEPS.length}</span>
        <span><button class="btn small secondary" data-t="x">Beenden</button> <button class="btn small primary" data-t="n">${i === STEPS.length - 1 ? 'Fertig ✓' : 'Weiter ▶'}</button></span></div>`;
      const bw = 340, left = Math.max(10, Math.min(innerWidth - bw - 10, r.left + r.width / 2 - bw / 2));
      Object.assign(bub.style, { left: left + 'px', top: r.bottom + 16 + 'px' });
      bub.querySelector('[data-t=x]').onclick = tourEnd;
      bub.querySelector('[data-t=n]').onclick = () => { if (++i < STEPS.length) step(); else { tourEnd(); Store.set('tourDone', true); } };
      bub.querySelector('[data-t=n]').focus();
    };
    step();
  }

  function init() {
    const orig = App.show;
    App.show = function (name) { const r = orig.apply(this, arguments); mark(name); if (tourEls) tourEnd(); return r; };
    mark(App.current());
    const h = document.getElementById('nav-help');
    if (h) h.addEventListener('click', help);
    window.addEventListener('resize', () => { if (tourEls) tourEnd(); });
  }
  return { init, help, tour, mark };
})();
