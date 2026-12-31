// =====================================================================
// GEMEINSAMES FÜR ALLE SPIELE
// 1. Übungszeit: Wer 15 Sekunden keine Taste drückt, für den hält die
//    „innere Uhr“ an. Das Spiel selbst läuft dabei ganz normal weiter.
// 2. Tasten-Hämmern: Wer wild auf die Tasten schlägt, verliert die Runde
//    sofort, und sie wird nicht gespeichert.
// 3. Rückfrage des Browsers („Diese Seite wirklich verlassen?“), solange
//    eine Runde läuft.
// 4. Handy und Tablet ohne Tastatur: Tasten auf dem Bildschirm antippen.
// =====================================================================
const Play = (() => {
  const IDLE = 15000;
  let active = 0, last = 0, presses = 0, hits = [], tapped = false, dead = false;

  // ---------- Läuft das Bild flüssig? (Hinweis auf der Ergebnisseite) ----------
  let fpsRaf = 0, ticks = 0, slowTicks = 0, fpsLast = 0;
  function watchFps(now) {
    if (!GAME_SCREENS.includes(App.current())) { fpsRaf = 0; return; }
    if (fpsLast && !document.hidden && now - fpsLast < 1000) { ticks++; if (now - fpsLast > 40) slowTicks++; }
    fpsLast = now; fpsRaf = requestAnimationFrame(watchFps);
  }
  const slow = () => ticks >= 150 && slowTicks / ticks > 0.4;

  function begin() { ticks = 0; slowTicks = 0; fpsLast = 0; if (!fpsRaf) fpsRaf = requestAnimationFrame(watchFps); start0(); }
  function start0() { active = 0; last = performance.now(); presses = 0; hits = []; tapped = false; dead = false; }
  function note(now = performance.now()) { active += Math.min(IDLE, now - last); last = now; presses++; }
  const activeSeconds = () => (active + Math.min(IDLE, performance.now() - last)) / 1000;
  // Übungszeit einer Runde ohne die Zeit, in der niemand getippt hat
  const practice = sec => Math.min(sec, activeSeconds());
  document.addEventListener('keydown', e => { if (GAME_SCREENS.includes(App.current()) && !App.isModalOpen()) note(); }, true);

  // ---------- Hämmern erkennen ----------
  // Es zählen nur falsche Tasten. Wer schnell und richtig tippt, wird nie gestoppt, und auch wer sich oft vertippt, nicht:
  // Dafür braucht es rund 8 falsche Tasten je Sekunde über 3,5 Sekunden oder 6 je Sekunde über 10 Sekunden,
  // und mindestens drei Viertel aller Tasten müssen falsch sein.
  function hit(ok) {
    if (dead) return true;
    const t = performance.now(); hits.push([t, ok ? 0 : 1]);
    while (hits.length && t - hits[0][0] > 10000) hits.shift();
    if (ok) return false;
    let n = 0, bad = 0;
    for (let i = hits.length - 1; i >= 0 && t - hits[i][0] <= 3500; i--) { n++; bad += hits[i][1]; }
    let all = 0; for (const h of hits) all += h[1];
    if ((bad >= 28 && bad / n >= 0.75) || (all >= 60 && all / hits.length >= 0.75)) { stop(); return true; }
    return false;
  }
  function stop() {
    dead = true;
    const screen = App.current();
    setTimeout(() => {
      if (App.current() !== screen) return;
      if (Games.get(screen)) Games.open(screen); else App.show(screen === 'lesson' ? 'lesson-select' : 'home');
      Sound.gameover();
      App.modal(`<div class="mash-box"><div class="mash-icon" aria-hidden="true">🛑</div><h2>Runde verloren: Tasten-Hämmern</h2>
        <p>Du hast sehr schnell auf viele falsche Tasten gedrückt. So eine Runde zählt nicht und wird <b>nicht gespeichert</b>.</p>
        <p class="muted">Schau dir den nächsten Buchstaben an und drücke genau diese Taste. Lieber langsam und richtig.</p></div>`,
        [{ label: 'Verstanden', cls: 'primary', esc: true }], box => {
          // kurz gesperrt, damit das Fenster nicht gleich mit weggehämmert wird
          const b = box.querySelector('.actions .btn'); b.disabled = true; box.classList.add('modal-stop');
          setTimeout(() => { b.disabled = false; b.focus({ preventScroll: true }); }, 1800);
        });
    });
  }

  // ---------- Rückfrage beim Verlassen ----------
  const running = () => GAME_SCREENS.includes(App.current()) && presses >= 5 && !dead;
  window.addEventListener('beforeunload', e => { if (running() && !window.TF_LEAVE) { e.preventDefault(); e.returnValue = ''; } });

  // ---------- Handy und Tablet ----------
  const handy = () => matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
  if (handy()) document.documentElement.classList.add('handy');
  let shift = false;
  function tapDown(kb, k, el) {
    if (k === 'ShiftL' || k === 'ShiftR') { shift = !shift; kb.host.classList.toggle('tap-shift', shift); return null; }
    if (k === 'Backspace' || k === ' ') return send(k);
    if (k.length !== 1) return null;
    let ch = k;
    if (shift) { ch = Object.keys(SHIFT_MAP).find(c => SHIFT_MAP[c] === k) || upperKey(k); shift = false; kb.host.classList.remove('tap-shift'); }
    return send(ch);
  }
  function send(ch) { tapped = true; note(); App.press(ch); return ch; }

  // ---------- Anleitung: Jedes Spiel meldet hier, welche Taste gerade dran ist ----------
  const peek = {};
  const spot = (canvas, x, y, w, h) => { const r = canvas.getBoundingClientRect(); return { left: r.left + x, top: r.top + y, width: w, height: h }; };

  return { slow, peek, spot, begin, hit, practice, activeSeconds, running, handy, tapDown, tapped: () => tapped, stopped: () => dead, IDLE };
})();
