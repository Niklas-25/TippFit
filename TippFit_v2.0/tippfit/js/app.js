// =====================================================================
// APP-KERN: Bildschirmwechsel, Tastatureingaben, Pause-Fenster
// (wird vor den Spielen geladen, damit diese sich anmelden können)
// =====================================================================

const App = (() => {
  let currentScreen = 'home';
  let keyHandler = null, keyUpHandler = null;
  const leaveHandlers = {};
  const enterHandlers = {};
  const $ = id => document.getElementById(id);

  function show(name) {
    if (currentScreen !== name && leaveHandlers[currentScreen]) leaveHandlers[currentScreen]();
    keyHandler = null;
    keyUpHandler = null;
    document.querySelectorAll('.screen').forEach(el => el.classList.remove('active'));
    $('screen-' + name).classList.add('active');
    currentScreen = name;
    document.body.dataset.screen = name;
    if (enterHandlers[name]) enterHandlers[name]();
    (extraEnter[name] || []).forEach(f => { try { f(); } catch (e) { console.warn(e); } });   // v2.2: zusätzliche Beobachter
    if (document.activeElement && document.activeElement.blur && document.activeElement.tagName !== 'BODY') document.activeElement.blur();
    window.scrollTo(0, 0);
  }

  function onLeave(name, fn) { leaveHandlers[name] = fn; }
  // Spiele ohne Pause-Knopf (Tempo-Test, Lektion) melden hier, wie man sie anhält
  const pauseHooks = {};
  function registerPause(name, hook) { pauseHooks[name] = hook; }
  function onEnter(name, fn) { enterHandlers[name] = fn; }
  const extraEnter = {};
  function alsoOnEnter(name, fn) { (extraEnter[name] = extraEnter[name] || []).push(fn); }
  function setKeyHandler(fn) { keyHandler = fn; }
  function setKeyUpHandler(fn) { keyUpHandler = fn; }

  function playerName() {
    return (Store.get('name', '') || '').trim() || 'Gast';
  }
  function playerClass() {
    return (Store.get('klasse', '') || '').trim();
  }

  // Pause-/Hinweisfenster über einem Spiel
  function showOverlay(game, title, text, onGo, onQuit, goLabel = 'Weiter', quitLabel = 'Beenden') {
    const el = document.querySelector(`[data-overlay=${game}]`);
    el.innerHTML = `<div class="overlay-box"><h3>${title}</h3><div>${text}</div><div class="actions">
      ${onQuit ? `<button class="btn secondary" data-a="quit">${quitLabel}</button>` : ''}
      ${onGo ? `<button class="btn primary" data-a="go">${goLabel}</button>` : ''}</div></div>`;
    if (onGo) el.querySelector('[data-a=go]').onclick = onGo;
    if (onQuit) el.querySelector('[data-a=quit]').onclick = onQuit;
    el.classList.remove('hidden');
  }
  function hideOverlay(game) {
    const el = document.querySelector(`[data-overlay=${game}]`);
    if (el) el.classList.add('hidden');
  }

  // Großes Hinweisfenster über allem. buttons: [{label, cls, fn}] – jeder Knopf schließt das Fenster.
  let modalOpen = false;
  function modal(html, buttons, onShown) {
    const box = $('modal-box');
    box.className = 'modal-box';
    if (closeHook) { const h = closeHook; closeHook = null; try { h(); } catch (e) {} }
    box.innerHTML = html + '<div class="actions">' +
      buttons.map((b, i) => `<button class="btn ${b.cls || 'secondary'}" data-mb="${i}"${b.esc ? ' data-esc' : ''}>${b.label}</button>`).join('') + '</div>';
    buttons.forEach((b, i) => box.querySelector(`[data-mb="${i}"]`).onclick = () => { closeModal(); if (b.fn) b.fn(); });
    $('modal').classList.remove('hidden');
    modalOpen = true;
    if (onShown) onShown(box);
    const first = box.querySelector('.actions [data-esc]') || box.querySelector('.actions .btn:last-child');
    if (first) first.focus({ preventScroll: true });
    box.scrollTop = 0;
  }
  // v20: onClose – z. B. Animationen einer Vorschau anhalten, wenn das Fenster zugeht
  let closeHook = null;
  function onModalClose(fn) { closeHook = fn; }
  function closeModal() { $('modal').classList.add('hidden'); modalOpen = false; if (closeHook) { const h = closeHook; closeHook = null; try { h(); } catch (e) {} } }
  // Klick neben das Fenster = wie „Abbrechen/Schließen“
  setTimeout(() => {
    const m = $('modal');
    if (m) m.addEventListener('click', e => {
      if (e.target !== m) return;
      const b = $('modal-box').querySelector('.actions [data-esc]');
      if (b) b.click();
    });
  });

  // Warnung, solange die Feststelltaste (Caps Lock) an ist – ist sie aus, sieht man nichts
  const capsBox = document.createElement('div');
  capsBox.id = 'caps-warn'; capsBox.className = 'caps-warn hidden'; capsBox.setAttribute('role', 'alert');
  capsBox.innerHTML = '<b>⇪ Feststelltaste ist an!</b><span>Alles wird GROSS geschrieben. Drück einmal auf ⇪ (links neben A), um sie auszuschalten.</span>';
  const capsFrame = document.createElement('div'); capsFrame.className = 'caps-frame hidden';
  document.body.appendChild(capsBox); document.body.appendChild(capsFrame);
  const capsCheck = e => { if (!e.getModifierState) return; const on = e.getModifierState('CapsLock'); capsBox.classList.toggle('hidden', !on); capsFrame.classList.toggle('hidden', !on); };
  ['keydown', 'keyup'].forEach(t => document.addEventListener(t, capsCheck, true));
  document.addEventListener('mousedown', capsCheck, true);

  // Alle Tastendrücke landen hier und werden an den aktiven Modus weitergegeben
  document.addEventListener('keydown', e => {
    if (modalOpen) { if (e.key === 'Escape') { const b = $('modal-box').querySelector('.actions [data-esc]') || $('modal-box').querySelector('.actions .btn:last-child'); if (b) b.click(); } return; }
    if (!keyHandler) return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
    if (e.ctrlKey || e.metaKey || (e.altKey && !e.getModifierState('AltGraph'))) return;
    if (e.key === 'Dead' || e.isComposing) return;
    // v2.6: Enter (und bei Aufklapp-Überschriften auch die Leertaste) auf Knöpfen/Links/„Weitere Einstellungen“ normal auslösen
    const tg = e.target && e.target.tagName;
    if (tg === 'SUMMARY' && (e.key === 'Enter' || e.key === ' ')) return;
    if (e.key === 'Enter' && (tg === 'BUTTON' || tg === 'A')) return;
    if (e.key === 'Enter') { e.preventDefault(); return; }
    if (e.key.length === 1 || e.key === 'Escape' || e.key === 'Backspace') {
      e.preventDefault();       // verhindert z. B. Scrollen mit der Leertaste
      if (e.repeat && e.key !== 'Backspace') return;   // gedrückt halten zählt nicht mehrfach
      keyHandler(e.key, e);
    } else if (keyHandler.nav && ['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Delete'].includes(e.key)) {
      e.preventDefault();       // Cursor-Tasten nur für Modi, die sie wollen (Tempo-Test)
      keyHandler(e.key, e);
    }
  });
  document.addEventListener('keyup', e => {
    if (keyUpHandler && e.key.length === 1) keyUpHandler(e.key, e);
  });

  // Levelbalken unter dem HUD: Level, Anteil bis zum nächsten Level (0..1), Text rechts
  function setLevel(game, level, frac, text) {
    const el = $(game + '-lvl');
    if (!el) return;
    el.querySelector('b').textContent = 'Level ' + level;
    el.querySelector('.bar div').style.width = Math.round(Math.max(0, Math.min(1, frac)) * 100) + '%';
    el.querySelector('small').textContent = text || '';
  }

  function livesText(lives, max) {
    const l = Math.max(0, lives);
    return '❤️'.repeat(l) + '🤍'.repeat(Math.max(0, max - l));
  }

  return {
    setLevel, livesText,
    show, onLeave, onEnter, alsoOnEnter, registerPause, onModalClose, pauseHook: name => pauseHooks[name], modal, closeModal, isModalOpen: () => modalOpen, setKeyHandler, setKeyUpHandler, playerName, playerClass, showOverlay, hideOverlay,
    current: () => currentScreen,
    refreshName: () => {}
  };
})();
