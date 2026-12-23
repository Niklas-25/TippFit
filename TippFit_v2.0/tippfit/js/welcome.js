// =====================================================================
// WILLKOMMEN (v17): kurze Einführung beim allerersten Öffnen.
// Kann jederzeit übersprungen werden. Unter ⚙️ Einstellungen → Darstellung
// lässt sie sich noch einmal ansehen (oder mit index.html#willkommen).
// =====================================================================

const Welcome = (() => {
  let box = null, step = 0;

  const SLIDES = [
    { art: '👋', title: 'Willkommen bei TippFit!',
      body: `<p>Hier lernst du, <b>mit zehn Fingern</b> zu tippen: Schritt für Schritt in Lektionen und mit vielen Spielen.</p>
        <p>Diese kurze Einführung zeigt dir in einer Minute, wie alles funktioniert. Du kannst sie jederzeit überspringen.</p>` },
    { art: '🦊', title: 'Dein Profil',
      body: `<p>Als Erstes legst du ein <b>Profil</b> an: deinen Namen, wenn du magst deine Klasse, und ein Profilbild.</p>
        <p>Dein Fortschritt wird in diesem Browser gespeichert. Mit <b>💾 Fortschritt sichern</b> nimmst du ihn auf einen anderen Rechner mit.</p>` },
    { art: '📘', title: 'Starte mit den Lektionen',
      body: `<p>In den <b>Lektionen</b> lernst du die Tasten nach und nach kennen. Deine Zeigefinger liegen immer auf <b>F</b> und <b>J</b>. Diese Tasten haben kleine Erhebungen zum Ertasten.</p>
        <div class="wl-keys"><span>A</span><span>S</span><span>D</span><span class="home">F</span><span style="visibility:hidden"></span><span class="home">J</span><span>K</span><span>L</span><span>Ö</span></div>
        <p>Das Wichtigste: <b>Nicht auf die Tasten schauen!</b> Am Anfang bist du langsamer, aber genau so wirst du später richtig schnell.</p>` },
    { art: '🎮', title: 'Spielen und üben',
      body: `<div class="wl-list">
          <div><b>🪐 Planeten-Tanz</b>🎯 Griffwege: Finger von der Grundreihe zur Nachbartaste und zurück – ideal für den Anfang</div>
          <div><b>🎵 Takt-Tasten</b>🎯 Rhythmus: gleichmäßig im Takt tippen</div>
          <div><b>🎈 Ballon-Spiel</b>🎯 Treffsicherheit: Buchstaben blind finden</div>
          <div><b>⚡ Blitz-Reaktion</b>🎯 Reaktion: Tasten blitzschnell finden</div>
          <div><b>🔤 Wort-Sprint</b>🎯 Tempo: ganze Wörter schnell und richtig</div>
          <div><b>🏎️ Tipp-Rennen</b>🎯 Ausdauer: ganze Sätze am Stück</div>
          <div><b>⏱️ Tempo-Test</b>🎯 Messen: wie schnell bist du gerade?</div>
        </div>
        <p>Jedes Spiel trainiert etwas anderes. Beim ersten Öffnen erklärt dir eine kleine Karte, worauf es ankommt. Die Spiele werden mit jedem Level schwerer, ganz ohne Ende.</p>` },
    { art: '🏆', title: 'Erfolge und Belohnungen',
      body: `<p>Für fast alles gibt es <b>Erfolge</b>: viele leichte für den Anfang und richtig große für echte Profis.</p>
        <p>Mit Erfolgen schaltest du neue <b>Designs</b> und <b>Soundpakete</b> frei. Mit <b>🪙 Münzen</b> kaufst du Profilbilder und gestaltest im <b>Showroom</b> dein eigenes Rennauto.</p>` },
    { art: '📈', title: 'Deinen Fortschritt sehen',
      body: `<p>Unter <b>Mein Fortschritt</b> siehst du, wie du dich verbesserst. Im <b>Profil</b> findest du dein <b>Tagesziel</b>, den <b>Übungskalender</b> und deine <b>Statistik</b>.</p>
        <p>Nach jeder Runde kannst du einen <b>Lernnachweis als PDF</b> herunterladen, zum Beispiel für deine Lehrkraft.</p>` },
    { art: '💌', title: 'Ein Wort zum Schluss', last: true,
      body: `<div class="wl-letter">
        <p>Schön, dass du da bist! Zehn-Finger-Schreiben ist eine Fähigkeit, die dich dein ganzes Leben begleitet: in der Schule, in der Ausbildung und im Beruf.</p>
        <p>Am Anfang fühlt es sich langsam an, und das ist völlig normal. Jeder Profi hat genau so angefangen. Übe lieber jeden Tag ein paar Minuten als einmal stundenlang, schau nicht auf die Tasten und sei geduldig mit dir.</p>
        <p>Du wirst staunen, wie schnell deine Finger den Weg von allein finden. Ich drücke dir die Daumen, und die anderen acht Finger gleich mit!</p>
        <p class="wl-sign">Viel Spaß und viel Erfolg!<br><span>Niklas Schweyer</span></p></div>` }
  ];

  function render() {
    const sl = SLIDES[step];
    box.innerHTML = `<div class="wl-card" role="dialog" aria-modal="true" aria-label="Einführung">
      <div class="wl-top"><div class="wl-dots">${SLIDES.map((x, i) => `<i class="${i === step ? 'on' : ''}"></i>`).join('')}</div>
        ${sl.last ? '<span></span>' : '<button class="wl-skip" data-wl="skip">Überspringen ✕</button>'}</div>
      <div class="wl-slide" key="${step}"><div class="wl-art">${sl.art}</div><h2>${sl.title}</h2>${sl.body}</div>
      <div class="wl-nav">
        ${step ? '<button class="btn secondary" data-wl="back">◀ Zurück</button>' : '<span></span>'}
        <small class="muted">${step + 1} von ${SLIDES.length}</small>
        <button class="btn primary" data-wl="next">${sl.last ? "Los geht's! 🚀" : 'Weiter ▶'}</button>
      </div></div>`;
    box.querySelectorAll('[data-wl]').forEach(b => b.onclick = () => act(b.dataset.wl));
    const nx = box.querySelector('[data-wl=next]'); if (nx) nx.focus({ preventScroll: true });
  }
  function act(a) {
    if (a === 'skip') return finish();
    if (a === 'back') { step = Math.max(0, step - 1); return render(); }
    if (a === 'next') { if (SLIDES[step].last) return finish(); step++; render(); }
  }
  function finish() {
    Store.set('welcomeDone', new Date().toISOString());
    close();
    if (typeof Profile !== 'undefined' && !Profile.has()) App.show('profile');
  }
  function close() {
    if (box) box.remove();
    box = null;
    document.removeEventListener('keydown', onKey, true);
    if (location.hash === '#willkommen') history.replaceState(null, '', location.pathname + location.search);
  }
  function onKey(e) {
    if (!box) return;
    if (e.key === 'Tab') { App.trapTab(box, e); return; }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); act('next'); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); act('back'); }
  }
  function open() {
    if (box) return;
    step = 0;
    box = document.createElement('div');
    box.id = 'welcome';
    document.body.appendChild(box);
    document.addEventListener('keydown', onKey, true);
    render();
  }
  // beim allerersten Öffnen: noch kein Name, keine Runden, Einführung noch nicht gesehen
  function maybeShow() {
    if (Store.get('welcomeDone', null)) return;
    if ((typeof Profile !== 'undefined' && Profile.has()) || History.all().length) { Store.set('welcomeDone', 'alt'); return; }
    open();
  }
  return { open, close, maybeShow, isOpen: () => !!box };
})();
