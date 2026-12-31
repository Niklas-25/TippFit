// =====================================================================
// v2.0: SPIELE-EINFÜHRUNG – was trainiert welches Spiel?
// Erscheint an mehreren Stellen: im Willkommens-Rundgang, auf den Spielkarten
// im Menü und beim ersten Öffnen eines Spiels als kleine Einführungskarte.
// =====================================================================
const GameIntro = (() => {
  const INFO = {
    lesson: { skill: 'Grundlagen', icon: '📘', text: 'Hier lernst du jede Taste mit dem richtigen Finger – Reihe für Reihe.', tip: 'Zeigefinger auf F und J, nicht auf die Tasten schauen.' },
    balloon: { skill: 'Treffsicherheit', icon: '🎈', text: 'Trainiert, Buchstaben blind und fehlerfrei zu finden – auch unter Zeitdruck.', tip: 'Lieber sicher treffen als hektisch tippen: Fehler kosten mehr als Tempo.' },
    reaction: { skill: 'Reaktion', icon: '⚡', text: 'Trainiert, wie schnell deine Finger eine Taste finden, ohne zu suchen.', tip: 'Nach jedem Anschlag die Finger zurück auf die Grundreihe.' },
    rhythm: { skill: 'Rhythmus', icon: '🎵', text: 'Trainiert gleichmäßiges Tippen im Takt. Ein ruhiger Rhythmus ist das Geheimnis von flüssigem, fehlerarmem Schreiben.', tip: 'Hör auf den Beat und tippe genau auf der Linie – nicht zu früh!' },
    orbit: { skill: 'Griffwege', icon: '🪐', text: 'Trainiert die Wege der Finger: von der Grundreihe zur Nachbartaste und wieder zurück (z. B. j → h → j).', tip: 'Ideal für den Anfang: wenige Tasten, viele Wiederholungen – so speichern die Finger den Weg.' },
    race: { skill: 'Ausdauer', icon: '🏎️', text: 'Trainiert ganze Sätze am Stück, Tempo und Ausdauer.', tip: 'Gleichmäßig bleiben gewinnt mehr Rennen als kurze Sprints.' },
    speed: { skill: 'Messen', icon: '⏱️', text: 'Misst dein aktuelles Tempo (Anschläge pro Minute) und deine Genauigkeit.', tip: 'Mach den Test ab und zu – dann siehst du deinen Fortschritt.' },
    words: { skill: 'Tempo', icon: '🔤', text: 'Trainiert Speed: ganze Wörter schnell und richtig tippen, die Leertaste schickt ab.', tip: 'Denk in Wörtern statt in Buchstaben – so wirst du richtig schnell.' },
    flight: { skill: 'Gleichmaß', icon: '✈️', text: 'Trainiert fließendes Schreiben ohne Pausen: Der Text läuft einfach weiter, und ein ruhiges, gleichmäßiges Tempo trägt am weitesten.', tip: 'Schau beim Tippen schon auf das nächste Wort, dann entstehen keine Lücken.' },
    story: { skill: 'Texte schreiben', icon: '📖', text: 'Trainiert echte Texte mit Großbuchstaben, Satzzeichen und wörtlicher Rede. Und du entscheidest, wie es weitergeht.', tip: 'Nimm dir Zeit: Hier gewinnt nicht das Tempo, sondern die Neugier.' }
  };
  const seen = id => !!(Store.get('introSeen', {}) || {})[id];
  const mark = id => { const s = Store.get('introSeen', {}) || {}; s[id] = 1; Store.set('introSeen', s); };

  // 1) Spielkarten im Menü: „🎯 trainiert …“
  function cards() {
    document.querySelectorAll('.menu-card').forEach(c => {
      const id = c.dataset.setup || (c.dataset.go === 'lesson-select' ? 'lesson' : null), I = INFO[id];
      if (!I || c.querySelector('.mc-train')) return;
      const sm = c.querySelector('small'); if (!sm) return;
      const t = document.createElement('span'); t.className = 'mc-train'; t.textContent = '🎯 trainiert: ' + I.skill;
      sm.after(t); c.title = I.text;
    });
  }
  // 2) Einstellungsseite des Spiels: Zeile + beim ersten Mal eine Einführungskarte
  function setup(id) {
    const I = INFO[id]; if (!I) return;
    const lead = document.getElementById('setup-lead'); if (!lead) return;
    const body = lead.querySelector('.sl-body');
    if (body && !body.querySelector('.sl-train')) body.insertAdjacentHTML('beforeend', `<span class="sl-train">🎯 <b>Das trainierst du:</b> ${I.text}</span>`);
    document.querySelectorAll('.gi-card').forEach(e => e.remove());
    if (seen(id) || Tour.active()) return;
    const head = document.querySelector('#screen-setup .setup-head'); if (!head) return;
    const card = document.createElement('div'); card.className = 'gi-card'; card.setAttribute('role', 'note'); card.setAttribute('aria-label', 'Einführung');
    card.innerHTML = `<div class="gi-ic" aria-hidden="true">${I.icon}</div><div class="gi-tx"><b>Neu hier? Kurz erklärt: ${I.skill}</b><p>${I.text}</p><p class="gi-tip">💡 ${I.tip}</p></div><button type="button" class="btn small primary gi-ok">Verstanden 👍</button><button type="button" class="btn small secondary gi-show">🧭 Zeig es mir</button>`;
    head.after(card);
    card.querySelector('.gi-show').onclick = () => { mark(id); Tour.start(id); };
    card.querySelector('.gi-ok').onclick = () => { mark(id); card.classList.add('out'); setTimeout(() => card.remove(), 300); const st = document.getElementById('setup-start') || document.querySelector('#screen-setup .btn.primary'); if (st) st.focus(); };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', cards); else setTimeout(cards);
  return { INFO, cards, setup, reset() { Store.set('introSeen', {}); } };
})();
