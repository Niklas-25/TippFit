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
  const MAC = /Mac|iPhone|iPad/.test(navigator.platform || '');

  function show(name) {
    const changed = currentScreen !== name;
    if (changed) (leaveHandlers[currentScreen] || []).forEach(f => f());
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
    if (GAME_SCREENS.includes(name) && typeof Play !== 'undefined') { Play.begin(); if (typeof Ansage !== 'undefined') Ansage.start(); }
    announce(name);
    if (changed) guard();
  }
  // Seitenwechsel ansagen: Titel des Fensters und Fokus auf die Überschrift (für Vorleseprogramme und Tastatur)
  function announce(name) {
    const h = $('screen-' + name).querySelector('h1, h2'), text = h ? h.textContent.replace(/^[^\p{L}\p{N}]+/u, '').trim() : '';
    const mode = Object.values(MODES).find(m => m.screen === name);
    document.title = (name === 'home' ? '' : mode ? mode.label + ' – ' : text ? text + ' – ' : '') + 'TippFit';
    if (h && !GAME_SCREENS.includes(name) && document.readyState === 'complete') { h.tabIndex = -1; h.focus({ preventScroll: true }); }
  }
  // Doppelklick-Schutz: Kurz nach einem Seitenwechsel wirkt kein Mausklick (einstellbar unter Einstellungen → Lernen).
  // Der Mauszeiger bleibt normal, und die Tastatur funktioniert sofort – die Seite wirkt nicht eingefroren.
  let guardUntil = 0;
  function guard() { const ms = +Settings.get().clickGuard || 0; guardUntil = clickAt && performance.now() - clickAt < 60 ? performance.now() + ms : 0; }
  let clickAt = 0;
  document.addEventListener('click', e => {
    if (!e.isTrusted || !e.detail) return;      // per Tastatur ausgelöst: detail = 0
    if (performance.now() < guardUntil) { e.preventDefault(); e.stopPropagation(); return; }
    clickAt = performance.now();
  }, true);

  // mehrere Beobachter je Bildschirm möglich (z. B. Ton-Abgleich und Profi-Abgleich in den Einstellungen)
  function onLeave(name, fn) { (leaveHandlers[name] = leaveHandlers[name] || []).push(fn); }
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
    el.innerHTML = `<div class="overlay-box" role="dialog" aria-modal="true" aria-labelledby="ov-${game}"><h3 id="ov-${game}">${title}</h3><div>${text}</div><div class="actions">
      ${onQuit ? `<button class="btn secondary" data-a="quit">${quitLabel}</button>` : ''}
      ${onGo ? `<button class="btn primary" data-a="go">${goLabel}</button>` : ''}</div></div>`;
    if (onGo) el.querySelector('[data-a=go]').onclick = onGo;
    if (onQuit) el.querySelector('[data-a=quit]').onclick = onQuit;
    el.classList.remove('hidden');
    // Hauptknopf vorwählen: Enter macht sofort weiter. Ganz kurz gesperrt, damit ein gerade getippter Anschlag nichts auslöst.
    overlayAt = performance.now();
    const b = el.querySelector('[data-a=go]') || el.querySelector('[data-a=quit]');
    if (b && !modalOpen) b.focus({ preventScroll: true });
  }
  let overlayAt = 0;
  const openOverlay = () => { const o = document.querySelector(`[data-overlay=${currentScreen}]`); return o && !o.classList.contains('hidden') ? o : null; };
  function hideOverlay(game) {
    const el = document.querySelector(`[data-overlay=${game}]`);
    if (el) { if (el.contains(document.activeElement)) document.activeElement.blur(); el.classList.add('hidden'); }
  }

  // Großes Hinweisfenster über allem. buttons: [{label, cls, fn}] – jeder Knopf schließt das Fenster.
  let modalOpen = false;
  function modal(html, buttons, onShown) {
    const box = $('modal-box');
    box.className = 'modal-box';
    if (closeHook) { const h = closeHook; closeHook = null; try { h(); } catch (e) {} }
    if (!modalOpen) opener = document.activeElement;
    box.innerHTML = html + '<div class="actions">' +
      buttons.map((b, i) => `<button class="btn ${b.cls || 'secondary'}" data-mb="${i}"${b.esc ? ' data-esc' : ''}>${b.label}</button>`).join('') + '</div>';
    buttons.forEach((b, i) => box.querySelector(`[data-mb="${i}"]`).onclick = () => { if (!b.keep) closeModal(); if (b.fn) b.fn(); });   // keep: Fenster bleibt offen
    // Name des Fensters für Vorleseprogramme = seine Überschrift
    const h = box.querySelector('h1, h2, h3');
    if (h) { h.id = 'modal-title'; $('modal').setAttribute('aria-labelledby', 'modal-title'); $('modal').removeAttribute('aria-label'); }
    else { $('modal').removeAttribute('aria-labelledby'); $('modal').setAttribute('aria-label', 'Hinweis'); }
    $('modal').classList.remove('hidden');
    modalOpen = true;
    if (onShown) onShown(box);
    const first = box.querySelector('.actions [data-esc]') || box.querySelector('.actions .btn:last-child');
    if (first && !box.contains(document.activeElement)) first.focus({ preventScroll: true });   // außer das Fenster hat schon selbst ein Feld angewählt
    box.scrollTop = 0;
  }
  // v20: onClose – z. B. Animationen einer Vorschau anhalten, wenn das Fenster zugeht
  let closeHook = null;
  function onModalClose(fn) { closeHook = fn; }
  function closeModal() {
    if (!modalOpen) return;
    $('modal').classList.add('hidden'); modalOpen = false;
    if (closeHook) { const h = closeHook; closeHook = null; try { h(); } catch (e) {} }
    // Fokus zurück an die Stelle, von der aus das Fenster geöffnet wurde. In einem laufenden Spiel nur in
    // Eingabefelder – sonst würde beim Weitertippen aus Versehen ein Knopf ausgelöst.
    const el = opener; opener = null;
    if (el && el !== document.body && el.isConnected && (!GAME_SCREENS.includes(currentScreen) || el.tagName === 'INPUT')) el.focus({ preventScroll: true });
    else if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  }
  let opener = null;

  // Tab bleibt im geöffneten Fenster (am Ende geht es wieder von vorne los)
  const FOCUSABLE = 'a[href], button, input, select, textarea, summary, [tabindex]';
  function trapTab(box, e) {
    if (e.key !== 'Tab') return;
    const list = [...box.querySelectorAll(FOCUSABLE)].filter(x => !x.disabled && x.tabIndex >= 0 && x.getClientRects().length);
    if (!list.length) { e.preventDefault(); return; }
    const i = list.indexOf(document.activeElement), last = list.length - 1;
    if (i < 0 || (e.shiftKey ? i === 0 : i === last)) { e.preventDefault(); list[e.shiftKey ? last : 0].focus(); }
  }

  // Viele Seiten zeichnen sich nach einem Klick neu – der angeklickte Knopf ist dann ein anderes Element und
  // die Tastatur-Bedienung würde oben auf der Seite neu anfangen. Darum: gleichen Knopf wieder ansteuern.
  let lastFocus = null;
  const sameKey = el => el.tagName + JSON.stringify(Object.assign({}, el.dataset)) + (el.name || '') + (el.type === 'radio' ? el.value : '');
  document.addEventListener('focusin', e => {
    const el = e.target, key = sameKey(el), up = [];
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      if (a.id) up.push([a.id, [...a.getElementsByTagName(el.tagName)].filter(x => sameKey(x) === key).indexOf(el)]);
    }
    lastFocus = { el, id: el.id, tag: el.tagName, key, up, screen: currentScreen };
  });
  document.addEventListener('pointerdown', e => { if (!e.target.closest || !e.target.closest(FOCUSABLE + ', label')) lastFocus = null; }, true);
  function refocus() {
    const f = lastFocus, now = document.activeElement;
    if (!f || f.el.isConnected || (now && now !== document.body) || f.screen !== currentScreen || GAME_SCREENS.includes(currentScreen)) return;
    let el = f.id ? $(f.id) : null, box = null;
    for (const [id, n] of f.up) {
      if (el) break;
      const a = $(id); if (!a) continue;
      box = box || a;
      const same = [...a.getElementsByTagName(f.tag)].filter(x => sameKey(x) === f.key);
      el = same[n] || same[0];
    }
    if ((!el || el.disabled) && box) el = [...box.querySelectorAll(FOCUSABLE)].find(x => !x.disabled && x.tabIndex >= 0 && x.getClientRects().length);
    if (el && !(modalOpen && !$('modal').contains(el))) el.focus({ preventScroll: true });
  }
  ['click', 'change'].forEach(t => document.addEventListener(t, () => { setTimeout(refocus); setTimeout(refocus, 250); }));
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
    if (modalOpen) {
      if (e.key === 'Escape') {
        // Esc = Abbrechen. Gibt es nur einen Knopf, wird er ausgelöst; bei mehreren ohne „Abbrechen“ geht das Fenster nur zu.
        const all = $('modal-box').querySelectorAll('.actions .btn'), b = $('modal-box').querySelector('.actions [data-esc]') || (all.length === 1 ? all[0] : null);
        if (b) b.click(); else closeModal();
      } else trapTab($('modal'), e);
      return;
    }
    // Pause-Fenster im Spiel: Enter und Leertaste lösen den gewählten Knopf aus, Tab bleibt im Fenster
    const ov = openOverlay();
    if (ov && ['Enter', ' ', 'Tab'].includes(e.key)) {
      if (e.key === 'Tab') { trapTab(ov, e); return; }
      if (performance.now() - overlayAt < 350 || e.repeat) { e.preventDefault(); return; }
      if (ov.contains(document.activeElement) && document.activeElement.tagName === 'BUTTON') return;
      e.preventDefault();
      const b = ov.querySelector('[data-a=go]') || ov.querySelector('[data-a=quit]'); if (b) b.click();
      return;
    }
    if (!keyHandler) return;
    // Firefox: Alt und F10 springen sonst in die Menüleiste und schlucken die nächsten Buchstaben
    if ((e.key === 'Alt' || e.key === 'F10') && !keyHandler.menu) { e.preventDefault(); return; }
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
    // Sonderzeichen mit Alt Gr (Windows, Linux) oder der Wahltaste (Mac) sind normale Zeichen
    const special = e.getModifierState('AltGraph') || (MAC && e.altKey && e.key.length === 1 && !e.metaKey);
    if (!special && (e.ctrlKey || e.metaKey || e.altKey)) return;
    // Akzent-Tasten (´ ` ^) sind „tot“: Sie warten auf den nächsten Buchstaben. Es zählt nur dieser Buchstabe, ohne Akzent.
    if (e.key === 'Dead' || e.isComposing) { if (keyHandler && !keyHandler.menu) e.preventDefault(); return; }
    const key = e.key.length === 1 && !special ? plainLetters(e.key) : e.key;
    // v2.6: Enter (und bei Aufklapp-Überschriften auch die Leertaste) auf Knöpfen/Links/„Weitere Einstellungen“ normal auslösen
    const tg = e.target && e.target.tagName;
    if (tg === 'SUMMARY' && (e.key === 'Enter' || e.key === ' ')) return;
    // Menü-Seiten (keyHandler.menu, z. B. das Spielmenü): dort löst auch die Leertaste Knöpfe aus
    if (keyHandler.menu && e.key === ' ' && e.target.closest && e.target.closest('button, a, [role=checkbox], [role=button]')) return;
    if (e.key === 'Enter' && (tg === 'BUTTON' || tg === 'A')) return;
    if (e.key === 'Enter') { e.preventDefault(); if (keyHandler.enter && !e.repeat) keyHandler.enter(e); return; }
    if (e.key.length === 1 || e.key === 'Escape' || e.key === 'Backspace') {
      e.preventDefault();       // verhindert z. B. Scrollen mit der Leertaste
      if (e.repeat && e.key !== 'Backspace') return;   // gedrückt halten zählt nicht mehrfach
      keyHandler(key.length === 1 || e.key.length !== 1 ? key : e.key, e);
    } else if (keyHandler.nav && ['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Delete'].includes(e.key)) {
      e.preventDefault();       // Cursor-Tasten nur für Modi, die sie wollen (Tempo-Test)
      keyHandler(e.key, e);
    }
  });
  document.addEventListener('keyup', e => {
    if (keyHandler && e.key === 'Alt') e.preventDefault();
    if (keyUpHandler && e.key.length === 1) keyUpHandler(e.key, e);
  });

  // Angetippte Taste der Bildschirm-Tastatur (nur Handy und Tablet, siehe js/play.js)
  const tapHooks = {};
  function onTap(name, fn) { tapHooks[name] = fn; }
  function press(ch) {
    if (modalOpen || openOverlay()) return;
    if (tapHooks[currentScreen]) tapHooks[currentScreen](ch); else if (keyHandler) keyHandler(ch, null);
  }
  function release(ch) { if (keyUpHandler && ch.length === 1) keyUpHandler(ch, null); }
  // Kurz nach dem Ende einer Runde: Wer noch weitertippt, rollt sonst mit der Leertaste das Ergebnis weg oder drückt einen Knopf
  let keysOffUntil = 0;
  function pauseKeys(ms) { keysOffUntil = performance.now() + ms; }
  document.addEventListener('keydown', e => { if (performance.now() < keysOffUntil && !e.ctrlKey && !e.metaKey && (e.key.length === 1 || e.key === 'Enter' || e.key === 'Backspace')) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);

  // Levelbalken unter dem HUD: Level, Anteil bis zum nächsten Level (0..1), Text rechts
  function setLevel(game, level, frac, text) {
    const el = $(game + '-lvl');
    if (!el) return;
    el.querySelector('b').textContent = 'Level ' + level;
    el.querySelector('.bar div').style.width = Math.round(Math.max(0, Math.min(1, frac)) * 100) + '%';
    el.querySelector('small').textContent = text || '';
  }

  function livesText(lives, max) {
    if (lives === Infinity) return '💚 ∞';
    const l = Math.max(0, lives);
    return '❤️'.repeat(l) + '🤍'.repeat(Math.max(0, max - l));
  }

  // Kleiner Hinweis unten rechts, verschwindet nach ein paar Sekunden
  function toast(msg, ms = 7000) {
    const el = document.createElement('div');
    el.className = 'bg-toast'; el.setAttribute('role', 'status'); el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), ms);
  }

  return {
    setLevel, livesText, press, release, onTap, pauseKeys, openOverlay,
    toast,
    show, onLeave, onEnter, alsoOnEnter, registerPause, onModalClose, trapTab, refocus, pauseHook: name => pauseHooks[name], modal, closeModal, isModalOpen: () => modalOpen, setKeyHandler, setKeyUpHandler, playerName, playerClass, showOverlay, hideOverlay,
    current: () => currentScreen,
    refreshName: () => {}
  };
})();
