// =====================================================================
// PROFIL: Name (nötig für Lernnachweise), Klasse (freiwillig), Bild – und die letzten Runden
// Ohne Namen kann keine Runde gestartet werden. Name und Klasse werden
// nur hier geändert (oben rechts auf den Namen klicken).
// =====================================================================

const Profile = (() => {
  const $ = id => document.getElementById(id);
  const PAGE = 20;
  let shown = PAGE, filter = 'all', pendingStart = null;


  function name() { return (Store.get('name', '') || '').trim(); }
  function klasse() { return (Store.get('klasse', '') || '').trim(); }
  function avatar() { return Store.get('avatar', '🦊'); }
  function has() { return name().length >= 2; }

  // Vor jeder Runde aufrufen: Ohne Namen erinnert ein Fenster daran. Spielen geht auch ohne, der Name wird erst für
  // einen Nachweis gebraucht. must = ohne Namen geht es nicht weiter (Prüfung).
  let nameless = false;
  function require(startFn, must) {
    if (has() || (nameless && !must)) return true;
    if (!must) { askName(() => { if (startFn) startFn(); }, () => { nameless = true; if (startFn) startFn(); }); return false; }
    pendingStart = startFn || null;
    App.show('profile');
    const m = $('prof-msg');
    m.className = 'prof-msg warn';
    m.textContent = '✋ Bevor es losgeht: Wie heißt du? Ein Vorname oder Spitzname reicht. Er steht später auf deinen Lernnachweisen.';
    $('prof-name').focus();
    return false;
  }

  // Fenster „Wie heißt du?“ mit Eingabefeld
  function askName(ok, skip, why) {
    const store = box => {
      const n = Typeable.name(box.querySelector('#ask-name').value).trim(), k = Typeable.name(box.querySelector('#ask-class').value, 12).trim();
      if (n.length < 2) { box.querySelector('#ask-msg').textContent = 'Bitte gib mindestens 2 Buchstaben ein.'; box.querySelector('#ask-name').focus(); return; }
      setName(n, k); App.closeModal(); if (ok) ok();
    };
    let box = null;
    App.modal(`<h2>👋 Wie heißt du?</h2><p>${why || 'Ein Vorname oder Spitzname reicht. Er steht später auf deinen Lernnachweisen und bleibt nur auf diesem Computer.'}</p>
      <div class="ask-name"><label>Dein Name <input id="ask-name" class="field" maxlength="40" placeholder="Vorname oder Spitzname" autocomplete="off"></label>
      <label>Klasse (freiwillig) <input id="ask-class" class="field" maxlength="12" autocomplete="off"></label></div><p id="ask-msg" class="ask-msg" role="alert"></p>`,
      [{ label: skip ? 'Ohne Namen spielen' : 'Abbrechen', cls: 'secondary', fn: skip }, { label: '✅ Speichern', cls: 'primary', keep: true, fn: () => store(box) }], b => {
        box = b; b.querySelectorAll('input').forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); store(b); } }));
        b.querySelector('#ask-name').value = name(); b.querySelector('#ask-class').value = klasse(); b.querySelector('#ask-name').focus();
      });
  }
  // Name speichern; Runden, die vorher ohne Namen gespielt wurden, bekommen ihn auch
  function setName(n, k) {
    const first = !has();
    if (!Store.set('name', n)) return false;
    Store.set('klasse', k); if (first) History.nameRounds(n, k);
    refreshChip(); return true;
  }
  // Für Nachweise: ohne Namen erst fragen
  function forProof(fn) { if (has()) return fn(); askName(fn, null, 'Auf einem Nachweis muss ein Name stehen. Ein Vorname oder Spitzname reicht.'); }

  function refreshChip() {
    $('player-name-display').textContent = has() ? name() + (klasse() ? ' · ' + klasse() : '') : 'Profil anlegen';
    $('player-avatar').textContent = has() ? avatar() : '👤';
  }

  // Beim Verlassen eines Feldes still speichern (nur, wenn der Name gültig ist)
  function autoSave() {
    const n = Typeable.name($('prof-name').value).trim(), k = Typeable.name($('prof-class').value, 12).trim();
    if (n.length < 2 || (n === name() && k === klasse())) return;
    setName(n, k);
    if (!pendingStart) { $('prof-msg').className = 'prof-msg ok'; $('prof-msg').textContent = '✅ Gespeichert.'; }
  }

  function save() {
    const first = !has();
    const n = Typeable.name($('prof-name').value).trim();
    const k = Typeable.name($('prof-class').value, 12).trim();
    $('prof-name').value = n; $('prof-class').value = k;
    const m = $('prof-msg');
    if (n.length < 2) {
      m.className = 'prof-msg warn';
      m.textContent = 'Bitte gib deinen Namen ein (mindestens 2 Buchstaben).';
      Sound.error();
      return;
    }
    if (!setName(n, k)) { m.className = 'prof-msg warn'; m.textContent = '⚠️ Konnte nicht gespeichert werden: Der Speicher des Browsers ist voll.'; return; }
    m.className = 'prof-msg ok';
    m.textContent = Store.blocked ? '✅ Übernommen, bis du den Browser schließt (Speichern ist hier gesperrt).' : '✅ Gespeichert!';
    Sound.pop();
    // Beim ersten Mal gleich den nächsten Schritt zeigen
    if (first && !pendingStart && !Object.keys(Lessons.progress()).length) {
      m.insertAdjacentHTML('beforeend', ' <button type="button" class="btn primary" id="prof-first">▶ Lektion 1 starten</button> <button type="button" class="btn secondary" id="prof-tour">🧭 Zeig mir alles Schritt für Schritt</button>');
      $('prof-first').onclick = () => Lessons.start(0);
      $('prof-tour').onclick = () => { if (window.Tour) Tour.start('schueler'); else App.show('home'); };
      $('prof-first').focus();
    }
    if (pendingStart) { const f = pendingStart; pendingStart = null; setTimeout(f, 400); }
  }

  // Profilbilder: nur gekaufte (und die drei Start-Bilder) – weitere gibt es im Münz-Shop
  function renderAvatars() {
    const own = Shop.ITEMS.filter(i => i.type === 'avatar' && Shop.owns(i));
    const total = Shop.ITEMS.filter(i => i.type === 'avatar').length;
    $('prof-avatars').innerHTML = own.map(i => `<button class="avatar-btn ${i.ref === avatar() ? 'sel' : ''}" data-av="${i.ref}"><span>${i.ref}</span></button>`).join('') +
      `<button class="avatar-btn shop-link" data-go-shop title="Weitere Profilbilder kaufen"><span>🛒</span><small>${own.length}/${total}</small></button>`;
    $('prof-avatars').querySelectorAll('[data-av]').forEach(b => b.onclick = () => {
      Store.set('avatar', b.dataset.av);
      $('prof-avatar-big').textContent = b.dataset.av;
      refreshChip();
      renderAvatars();
      Sound.click();
    });
    $('prof-avatars').querySelector('[data-go-shop]').onclick = () => App.show('shop');
  }

  // ---------- Letzte Runden ----------
  function mainValue(r) {
    const info = MODES[r.mode];
    if (!info) return '';
    const v = r.metrics[info.main];
    if (info.main === 'level') return r.metrics.apm !== undefined ? `${escapeHTML(r.metrics.apm)} <small>Anschläge/Min</small>` : '';
    return v === undefined ? '' : `${escapeHTML(metricText(r.mode, info.main, v))} <small>${info.metrics[info.main].label}</small>`;
  }

  // kleine Level-Info für jede Runde (Spiele: Level, Lektionen: Nummer, Tempo-Test: Dauer)
  function levelPill(r) {
    const ex = r.extra || {};
    if (ex.level) return `<span class="pill lvl">📶 Level ${escapeHTML(ex.level)}</span>`;
    if (r.mode === 'lesson' && ex.lessonId) {
      const i = LEVELS.findIndex(l => l.id === ex.lessonId);
      if (i >= 0) return `<span class="pill lvl">📘 Lektion ${i + 1}</span>`;
    }
    if (r.mode === 'flight' && ex.zones) return `<span class="pill lvl">🗺️ ${escapeHTML(String(ex.zones))} Landschaft${ex.zones === 1 ? '' : 'en'}</span>`;
    if (r.mode === 'story' && r.detail) return `<span class="pill lvl">${escapeHTML(r.detail)}</span>`;
    if (r.mode === 'speed' || r.mode === 'words') return `<span class="pill lvl">⏱️ ${Results.formatDuration(r.seconds || 0)}</span>`;
    return '';
  }

  function renderRounds() {
    const all = History.all().slice().reverse();
    const list = filter === 'all' ? all : all.filter(r => r.mode === filter);
    const modes = ['all'].concat(Object.keys(MODES).filter(m => all.some(r => r.mode === m)));
    $('prof-filter').innerHTML = modes.map(m => `<button class="chip ${m === filter ? 'sel' : ''}" data-f="${m}">${m === 'all' ? '🗂️ Alle' : MODES[m].icon + ' ' + MODES[m].label}</button>`).join('');
    $('prof-filter').querySelectorAll('[data-f]').forEach(b => b.onclick = () => { filter = b.dataset.f; shown = PAGE; renderRounds(); });
    $('prof-count').textContent = `${History.total()} Runde${History.total() === 1 ? '' : 'n'} gespielt${History.sum().n ? ` (davon ${History.sum().n} ältere nur als Summe)` : ''} · ${formatMinutes(History.practiceSeconds())} geübt · ${Achievements.count()} Erfolge`;
    if (!list.length) {
      $('prof-rounds').innerHTML = '<p class="empty">Noch keine Runden – leg los! 🚀</p>';
      $('prof-more').classList.add('hidden');
      return;
    }
    $('prof-rounds').innerHTML = list.slice(0, shown).map(r => {
      const info = MODES[r.mode] || { icon: '❓', label: r.mode };
      const d = new Date(r.date);
      const acc = r.metrics.acc !== undefined ? `<span class="pill">🎯 ${Genau.text(r.metrics.acc)}</span>` : '';
      const stars = Number.isInteger(r.stars) && r.stars >= 0 && r.stars <= 3 ? `<span class="pill">${'⭐'.repeat(r.stars)}</span>` : '';
      const flags = (r.unverified ? '<span class="pill warn" title="Aus einer älteren Sicherungsdatei ohne Prüfsumme übernommen">⚠️ nicht geprüft</span>' : '') +
        (r.archived ? '<span class="pill" title="Ältere Runde: nur die Ergebnisse sind gespeichert – das PDF zeigt keine Einstellungen und Problem-Tasten">🗄️ Archiv</span>' : '');
      const rec = r.newRecords && r.newRecords.length ? '<span class="pill gold">🏆 Rekord</span>' : '';
      const lvl = levelPill(r);
      const detail = r.detail && !/^Level \d+$/.test(r.detail) ? r.detail : '';
      return `<div class="round-card m-${r.mode}">
        <div class="round-icon">${info.icon}</div>
        <div class="round-body">
          <b>${escapeHTML(info.label)}${detail ? ' – ' + escapeHTML(detail) : ''}</b>
          <small>${d.toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' })}, ${d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr · ${Results.formatDuration(r.seconds || 0)}</small>
          <div class="round-pills">${lvl}<span class="pill main">${mainValue(r)}</span>${acc}${stars}${rec}${flags}</div>
        </div>
        <button class="btn small ok" data-pdf="${escapeHTML(r.id)}">📄 PDF</button>
      </div>`;
    }).join('');
    $('prof-rounds').querySelectorAll('[data-pdf]').forEach(b => b.onclick = () => {
      const r = History.all().find(x => x.id === b.dataset.pdf);
      if (r) PDF.session(Object.assign({}, r, { typedLog: typedLogFor(r.id) }));
    });
    $('prof-more').classList.toggle('hidden', list.length <= shown);
  }

  // ---------- Getippter Text der letzten Tempo-Tests (für das PDF) ----------
  // Tipp-Abenteuer (s = 'S'): js/storylog.js.
  // Abschrift vom Blatt: getippter Text (c) und Vorlage (e), Kennzeichen s = 'X'. Die Korrektur wird daraus neu berechnet.
  function storeTypedLog(id, log) {
    if (!id || !log || !(log.length || log.tokens || log.scenes)) return;
    const all = Store.get('typedLogs', {});
    all[id] = log.scenes ? { c: JSON.stringify(log.scenes), s: 'S', e: '' } : log.tokens ? { c: log.typed, s: 'X', e: log.src } : { c: log.map(x => x[0]).join(''), s: log.map(x => x[1][0]).join(''), e: log.map(x => x[2]).join('') };
    const ids = Object.keys(all);
    while (ids.length > 25) delete all[ids.shift()];   // nur die letzten 25 aufheben
    Store.set('typedLogs', all);
  }
  function typedLogFor(id) {
    const x = Store.get('typedLogs', {})[id];
    if (!x) return null;
    if (x.s === 'S') return StoryLog.unpack(x.c);   // v3.1: Geschichte, Szene für Szene
    if (x.s === 'X') return { tokens: Exam.evaluate(x.c, x.e).tokens };
    const st = { o: 'ok', f: 'fixed', w: 'wrong' };
    return [...x.c].map((c, i) => [c, st[x.s[i]], x.e[i]]);
  }

  // ---------- Tagesziel ----------
  function renderGoal() {
    const g = Settings.get().dailyGoal || 20;
    $('prof-goal').value = g;
    $('prof-goal').style.setProperty('--fill', ((g - 5) / 115 * 100) + '%');
    $('prof-goal-chips').innerHTML = [5, 10, 15, 20, 30, 45, 60, 90, 120].map(m => `<button class="goal-chip${m === g ? ' on' : ''}" data-m="${m}">${m < 60 ? m + ' Min.' : String(m / 60).replace('.', ',') + ' Std.'}</button>`).join('');
    $('prof-goal-minus').disabled = g <= 5; $('prof-goal-plus').disabled = g >= 120;
    $('prof-goal-v').textContent = g < 60 ? `${g} Min.` : `${Math.floor(g / 60)} Std.${g % 60 ? ' ' + (g % 60) + ' Min.' : ''}`;
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const done = Math.floor(History.practiceSeconds(today) / 60);
    $('prof-goal-info').textContent = done >= g ? `✅ Heute schon geschafft (${done} Min.)!` : `Heute: ${done} von ${g} Minuten. Im Kalender wird ein Tag kräftig gefärbt, sobald du dein Ziel erreichst.`;
  }

  function render() {
    $('prof-name').value = name();
    $('prof-class').value = klasse();
    $('prof-avatar-big').textContent = avatar();
    $('prof-hello').textContent = has() ? `Hallo, ${name().split(' ')[0]}!` : 'Willkommen bei TippFit!';
    if (!pendingStart) { $('prof-msg').className = 'prof-msg'; $('prof-msg').textContent = ''; }
    $('prof-rounds-file').classList.toggle('hidden', !Store.full && !History.sum().n);   // nur bei vollem Speicher
    renderAvatars();
    renderGoal();
    if (typeof Garage !== 'undefined') Garage.render();
    if (typeof Hangar !== 'undefined') Hangar.render();
    shown = PAGE;
    renderRounds();
    if (typeof Stats !== 'undefined') Stats.renderProfile();
  }

  function init() {
    $('prof-save').addEventListener('click', save);
    ['prof-name', 'prof-class'].forEach(id => $(id).addEventListener('change', autoSave));
    ['prof-name', 'prof-class'].forEach(id => $(id).addEventListener('keydown', e => { if (e.key === 'Enter') save(); }));
    $('prof-more').addEventListener('click', () => { shown += PAGE; renderRounds(); });
    const setGoal = m => { Settings.set({ dailyGoal: Math.max(5, Math.min(120, m)) }); renderGoal(); };
    $('prof-goal').addEventListener('input', () => setGoal(+$('prof-goal').value));
    $('prof-goal-minus').addEventListener('click', () => setGoal((Settings.get().dailyGoal || 20) - 5));
    $('prof-goal-plus').addEventListener('click', () => setGoal((Settings.get().dailyGoal || 20) + 5));
    $('prof-goal-chips').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) setGoal(+b.dataset.m); });
    $('prof-cal').addEventListener('click', () => Calendar.open());
    $('prof-export').addEventListener('click', () => Account.download());
    $('prof-import').addEventListener('click', () => Account.pick());
    $('prof-logout').addEventListener('click', () => Account.logout());
    $('prof-paste').addEventListener('click', () => Account.paste());
    $('prof-rounds-file').addEventListener('click', () => Account.downloadRounds());
    // Zeichen, die es auf der Tastatur nicht gibt (Emojis …), gar nicht erst annehmen
    ['prof-name', 'prof-class'].forEach(id => $(id).addEventListener('input', e => {
      if (e.isComposing) return;
      const v = e.target.value, c = Typeable.name(v, e.target.maxLength);
      if (c === v) return;
      e.target.value = c;
      $('prof-msg').className = 'prof-msg warn'; $('prof-msg').textContent = 'Erlaubt sind Buchstaben, Ziffern, Leerzeichen und . - _ < >';
    }));
    $('prof-report').addEventListener('click', () => PDF.report30());
    App.onEnter('profile', render);
    App.onLeave('profile', () => { pendingStart = null; });
    refreshChip();
  }

  return { init, name, klasse, avatar, has, require, askName, forProof, refreshChip, storeTypedLog, typedLogFor };
})();
