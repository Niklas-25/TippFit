// =====================================================================
// PAUSENHINWEIS: Nach 45 Minuten echter Übungszeit am Stück lädt eine
// Figur freundlich zu einer Pause ein: tief ein- und ausatmen, dann
// steht sie auf und geht kurz vom Computer weg.
// Es zählt nur die Zeit, in der wirklich getippt wurde. Wer 10 Minuten
// nichts macht, hatte seine Pause schon, dann beginnt die Zeit neu.
// =====================================================================
const Breather = (() => {
  const LIMIT = 45 * 60, GAP = 10 * 60e3, AGAIN = 15 * 60;
  const load = () => { try { return JSON.parse(sessionStorage.getItem('tf_breather')) || {}; } catch (e) { return {}; } };
  const save = o => { try { sessionStorage.setItem('tf_breather', JSON.stringify(o)); } catch (e) { /* gesperrt */ } mem = o; };
  let mem = null;

  // nach jeder Runde: Übungszeit dazuzählen; true = Zeit für eine Pause
  function add(sec, now = Date.now()) {
    const o = mem || load();
    if (!o.last || now - sec * 1000 - o.last > GAP) { o.sum = 0; o.next = LIMIT; }
    o.sum = (o.sum || 0) + sec; o.last = now;
    const due = o.sum >= (o.next || LIMIT);
    if (due) o.next = o.sum + AGAIN;
    save(o);
    return due;
  }

  const FIGURE = `<svg class="br-svg" viewBox="0 0 320 170" role="img" aria-label="Eine Figur atmet tief ein und aus und geht dann vom Computer weg">
    <rect x="0" y="150" width="320" height="4" rx="2" class="br-floor"/>
    <g class="br-desk"><rect x="58" y="96" width="92" height="7" rx="3"/><rect x="66" y="103" width="6" height="47"/><rect x="136" y="103" width="6" height="47"/><rect x="74" y="58" width="44" height="30" rx="4"/><rect x="93" y="88" width="6" height="8"/></g>
    <rect class="br-screen" x="78" y="62" width="36" height="22" rx="2"/>
    <g class="br-chair"><rect x="160" y="112" width="38" height="6" rx="3"/><rect x="194" y="78" width="6" height="38" rx="3"/><rect x="177" y="118" width="5" height="32"/></g>
    <g class="br-door"><rect x="280" y="70" width="32" height="80" rx="3"/><circle cx="286" cy="112" r="2.4"/></g>
    <g class="br-man"><g class="br-legs"><path class="br-leg a" d="M178 110 L178 148"/><path class="br-leg b" d="M178 110 L178 148"/></g>
      <g class="br-body"><path class="br-arm" d="M178 78 L160 96"/><rect class="br-chest" x="167" y="66" width="22" height="46" rx="11"/><circle class="br-head" cx="178" cy="50" r="13"/><circle class="br-eye" cx="173" cy="49" r="1.7"/><path class="br-mouth" d="M170 55 q3 3 6 0"/></g></g>
    <g class="br-air"><circle cx="152" cy="50" r="4"/><circle cx="142" cy="46" r="3"/><circle cx="134" cy="50" r="2.2"/></g></svg>`;

  function show() {
    const min = Math.round(((mem || load()).sum || LIMIT) / 60);
    App.modal(`<div class="breather">${FIGURE}<h2>🌿 Zeit für eine kleine Pause</h2>
      <p>Du hast schon <b>${min} Minuten</b> getippt. Das ist richtig stark!</p>
      <p>Atme tief ein … und langsam wieder aus. Steh kurz auf, schüttle deine Hände aus und schau aus dem Fenster. Danach geht das Tippen leichter.</p></div>`,
      [{ label: 'Ich spiele noch kurz weiter', cls: 'secondary' }, { label: '🚶 Pause machen', cls: 'primary', esc: true, fn: () => { save({ sum: 0, next: LIMIT, last: Date.now() }); App.show('home'); } }]);
  }
  // Aufruf auf der Ergebnisseite; das Fenster kommt erst, wenn kein anderes offen ist
  function afterRound(sec) {
    if (!add(sec)) return;
    let n = 0;
    const t = setInterval(() => { if (++n > 60 || GAME_SCREENS.includes(App.current())) clearInterval(t); else if (!App.isModalOpen()) { clearInterval(t); show(); } }, 1200);
  }
  return { add, show, afterRound };
})();
