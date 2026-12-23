// =====================================================================
// v3.0: GEHEIMNISSE in „Papierflieger“ und „Tipp-Abenteuer“
// Secrets.hit('id') merkt sich einen Fund und zeigt kurz eine Meldung (nur beim ersten Mal).
// Die Funde stehen unter 🏅 Erfolge → 🤫 Geheimnisse. Wie man sie findet, wird dort nur angedeutet.
// =====================================================================
const Secrets = (() => {
  // [id, Zeichen, Name, Andeutung]
  const LIST = [
    ['ufo', '🛸', 'Wir sind nicht allein', 'Nachts und im Weltall fliegt manchmal jemand mit.'],
    ['ente', '🦆', 'Kapitän Ente', 'Wer lange fliegt, wird irgendwann überholt.'],
    ['schwein', '🐷', 'Wenn Schweine fliegen', 'Manche Dinge passieren nur alle Jubeljahre.'],
    ['knall', '💥', 'Überschall', 'Tippe so schnell, dass es kracht.'],
    ['looping', '➰', 'Looping', 'Viele Wörter ohne einen einzigen Fehler.'],
    ['m404', '🪧', 'Wolke nicht gefunden', 'Eine Zahl, die jeder aus dem Internet kennt.'],
    ['m1903', '🛩️', 'Zwölf Sekunden Geschichte', 'In diesem Jahr flog das erste Motorflugzeug.'],
    ['wort', '🗣️', 'Wort wird wahr', 'Manche Wörter aus dem Text tauchen am Himmel auf.'],
    ['wort10', '🪄', 'Wortzauber', 'Lass zehn verschiedene Dinge am Himmel auftauchen.'],
    ['lilienthal', '🎞️', 'Der erste Gleitflieger', 'Gib deinem Flieger den Namen eines Flugpioniers.'],
    ['ikarus', '🪶', 'Zu nah an der Sonne', 'Ein Name aus der griechischen Sage.'],
    ['geist', '👻', 'Kaum zu sehen', 'Welcher Flieger ist halb durchsichtig?'],
    ['disco', '🪩', 'Tanzflieger', 'Ein Name mit viel Musik und bunten Lichtern.'],
    ['riese', '🐘', 'Riesenflieger', 'Groß, größer … wie heißt er wohl?'],
    ['zwerg', '🐜', 'Zwergenflieger', 'Klein, kleiner … wie heißt er wohl?'],
    ['advent', '🛷', 'Schlitten am Himmel', 'Den gibt es nur im Dezember.'],
    ['zauber', '🎩', 'Zauberwort', 'Tippe an einer Kreuzung der Geschichte ein Zauberwort.'],
    ['pizza', '🍕', 'Lieferung!', 'Hunger? Bestell an einer Kreuzung der Geschichte etwas.'],
    ['nein', '🙅', 'Keine Lust', 'Weigere dich an einer Kreuzung.'],
    ['autor', '✍️', 'Hallo da draußen', 'Sprich an einer Kreuzung die Person an, die die Geschichte erzählt.'],
    ['buchwurm', '🐛', 'Bücherwurm', 'Finde alle Enden einer Geschichte.']
  ];
  const known = id => LIST.some(x => x[0] === id);
  const found = () => { const f = Store.get('secrets', {}) || {}, o = {}; for (const k in f) if (known(k)) o[k] = f[k]; return o; };
  const count = () => Object.keys(found()).length;
  let box = null, timer = null;
  function toast(html, ms = 4200) {
    if (!box) { box = document.createElement('div'); box.className = 'tf-toast'; box.setAttribute('role', 'status'); document.body.appendChild(box); }
    box.innerHTML = html; box.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => box.classList.remove('on'), ms);
  }
  function hit(id) {
    const f = found(); if (f[id] || !known(id)) return false;
    f[id] = new Date().toISOString(); Store.set('secrets', f);
    const x = LIST.find(y => y[0] === id);
    toast(`<span aria-hidden="true">${x[1]}</span><span><b>Geheimnis gefunden: ${escapeHTML(x[2])}</b><small>${count()} von ${LIST.length}</small></span>`);
    Sound.level();
    return true;
  }
  function panelHTML() {
    const f = found();
    return `<div class="panel ach-cat"><h3>🤫 Alle Geheimnisse <small>${count()}/${LIST.length}</small></h3><p class="muted">In „Papierflieger“ und „Tipp-Abenteuer“ ist einiges versteckt. Hier stehen nur Andeutungen.</p><div class="unlocks">` +
      LIST.map(([id, ic, name, hint]) => `<div class="unlock ${f[id] ? 'on' : ''}"><span>${f[id] ? ic : '❔'}</span><b>${f[id] ? escapeHTML(name) : '???'}</b><small>${escapeHTML(hint)}</small></div>`).join('') + '</div></div>';
  }
  return { LIST, hit, found, count, toast, panelHTML };
})();
