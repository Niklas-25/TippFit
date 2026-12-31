// =====================================================================
// VERSION 20: BEDIENUNG
//  • Menüband: der aktive Bereich ist markiert
//  • ❓ Hilfe: „Was finde ich wo?“ und die Schritt-für-Schritt-Anleitungen (js/tour.js)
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
    App.modal(`<h2>❓ Hilfe</h2>
      ${Tour.helpHTML()}
      <h3 class="help-h">🗺️ Was finde ich wo?</h3>
      <p class="muted" style="text-align:center;margin:0">Oben im Menüband sind alle Bereiche. Der Bereich, in dem du gerade bist, ist weiß hinterlegt.</p>
      <div class="help-map">${AREAS.map(([id, ic, t, d]) => `<button class="help-card" data-help-go="${id}"><span class="hi">${ic}</span><span><b>${t}</b><small>${d}</small></span></button>`).join('')}</div>
      <p class="muted" style="font-size:.9rem;margin:10px 0 0">⌨️ <b>Anschläge pro Minute</b> sind hier die richtig getippten Zeichen je Minute, auch Leerzeichen. Die Umschalttaste zählt nicht extra. Bei der Abschrift (Prüfung) zählen alle getippten Zeichen, Fehler stehen getrennt daneben. In Schulbüchern wird manchmal anders gezählt.</p>
      <p class="muted" style="font-size:.9rem;margin:10px 0 0">💡 Kleine <span class="info-i" style="pointer-events:none">i</span>-Knöpfe neben Überschriften zeigen eine Erklärung, wenn du sie anklickst. Mit <kbd>Esc</kbd> hältst du jedes Spiel an. <button type="button" class="link-btn" data-teacher>Für Lehrkräfte</button></p>`,
      [{ label: '👋 Einführung', cls: 'secondary', fn: () => { Welcome.open(); } }, { label: 'Schließen', cls: 'primary', esc: true }],
      box => { Tour.bind(box); box.querySelectorAll('[data-help-go]').forEach(b => b.onclick = () => { App.closeModal(); App.show(b.dataset.helpGo); }); });
  }

  function init() {
    const orig = App.show;
    App.show = function (name) { const r = orig.apply(this, arguments); mark(name); return r; };
    mark(App.current());
    const h = document.getElementById('nav-help');
    if (h) h.addEventListener('click', help);
    window.addEventListener('resize', () => { });
  }
  return { init, help, mark };
})();
