// =====================================================================
// SICHERUNGS-ERINNERUNG UND SPEICHER-SCHUTZ
// Auf Schul-PCs wird der Browser-Speicher oft beim Abmelden gelöscht.
//  • Startseite und Ergebnis-Seite erinnern schon ab der ersten Runde, solange es noch keine Sicherung gibt.
//    Danach wieder nach 10 neuen Runden oder wenn die Sicherung älter als 7 Tage ist.
//  • Der Browser wird gebeten, den Speicher nicht automatisch zu leeren
//    (navigator.storage.persist – manche Browser fragen dabei nach).
//  • Beim Start: Geht Speichern überhaupt? Steht die Uhr richtig?
// =====================================================================

const Backup = (() => {
  const DAYS = 7, NEW_ROUNDS = 10;
  const $ = id => document.getElementById(id);

  function last() {
    const lb = Store.get('lastBackup', null);
    return lb && Sanitize.validDate(lb.date) ? lb : null;
  }
  // Runden, die in keiner Sicherungsdatei stehen
  function open() { const lb = last(); return Math.max(0, History.total() - (lb ? lb.rounds || 0 : 0)); }
  function due() {
    if (typeof Profile !== 'undefined' && !Profile.has()) return false;
    const n = open();
    if (!n) return false;
    const lb = last();
    return !lb || n >= NEW_ROUNDS || (Date.now() - Date.parse(lb.date)) / 864e5 >= DAYS;
  }
  function snoozed() { const z = Store.get('backupSnooze', 0); return typeof z === 'number' && Date.now() < z; }

  // Hinweis auf der Startseite ein- oder ausblenden
  function refresh() {
    const el = $('backup-banner');
    if (!el) return;
    const show = due() && !snoozed();
    el.classList.toggle('hidden', !show);
    if (!show) { el.innerHTML = ''; return; }
    const lb = last(), n = open();
    const days = lb ? Math.floor((Date.now() - Date.parse(lb.date)) / 864e5) : 0;
    const text = lb
      ? `Deine letzte Sicherung ist <b>${days === 0 ? 'von heute' : days === 1 ? '1 Tag' : days + ' Tage'}</b>${days ? ' alt' : ''}, seitdem hast du <b>${n} Runde${n === 1 ? '' : 'n'}</b> geübt.`
      : `Du hast deinen Fortschritt <b>noch nie gesichert</b> (${n} Runde${n === 1 ? '' : 'n'}).`;
    const inf = Info.pair('Auf Schul-PCs kann der Browser alles beim Abmelden löschen – mit einer Sicherungsdatei bleibt dein Fortschritt erhalten. Die Datei kannst du auf einem anderen Rechner wieder einspielen.');
    el.innerHTML = `<span class="bb-icon">💾</span><div class="bb-text"><span><b>Fortschritt sichern nicht vergessen!</b>${inf.btn}</span>
      <small>${text}</small>${inf.box}</div>
      <div class="bb-actions"><button class="btn small primary" data-bb="save">💾 Jetzt sichern</button><button class="btn small secondary" data-bb="later">Morgen erinnern</button></div>`;
    el.querySelector('[data-bb=save]').onclick = () => Account.download();
    el.querySelector('[data-bb=later]').onclick = () => { Store.set('backupSnooze', Date.now() + 864e5); refresh(); };
  }

  // Kleine Zeile auf der Ergebnis-Seite
  function resultHint(el) {
    const show = due() && !snoozed() && !Store.blocked;
    el.classList.toggle('hidden', !show);
    if (!show) { el.innerHTML = ''; return; }
    const n = open();
    el.innerHTML = `💾 ${n} Runde${n === 1 ? ' steht' : 'n stehen'} noch in keiner Sicherung. <button class="btn small secondary">Jetzt sichern</button>`;
    el.querySelector('button').onclick = () => Account.download();
  }

  // Nach dem Einspielen einer Datei gilt diese Datei als letzte Sicherung
  function markImported(exported) {
    Store.set('lastBackup', { date: Sanitize.validDate(exported) ? exported : new Date().toISOString(), rounds: History.total() });
  }

  // Browser bitten, den Speicher dauerhaft zu behalten
  function persist() {
    try {
      if (navigator.storage && navigator.storage.persisted && navigator.storage.persist) {
        navigator.storage.persisted().then(p => { if (!p) return navigator.storage.persist(); }).catch(() => {});
      }
    } catch (e) { /* älterer Browser */ }
  }

  // Wird von Store.set aufgerufen, wenn der Speicher voll ist (höchstens alle 2 Minuten)
  let shown = 0;
  function later(show) { if (App.isModalOpen() || GAME_SCREENS.includes(App.current())) setTimeout(() => later(show), 1500); else show(); }
  function storageFull() {
    if (Store.blocked || Date.now() - shown < 120000) return;
    shown = Date.now();
    later(() => App.modal(`<h3>⚠️ Der Speicher ist voll</h3>
      <p>Der Speicher des Browsers ist voll. TippFit hat alte Runden schon platzsparend abgelegt, trotzdem konnte gerade etwas nicht gespeichert werden.</p>
      <p>Lösche eigene Strecken oder Texte, die du nicht mehr brauchst, und sichere deinen Fortschritt als Datei.</p>`,
      [{ label: 'Später', esc: true }, { label: '💾 Fortschritt sichern', cls: 'primary', fn: () => Account.download() }]));
  }
  // Nach einer Runde: Mussten alte Runden weichen? Dann anbieten, sie als Datei zu behalten.
  function afterRound() {
    if (History.dropped) {
      const rounds = History.dropped.rounds; History.dropped = null;
      later(() => App.modal(`<h3>📦 Platz geschaffen</h3>
        <p>Der Speicher des Browsers ist voll. Die ältesten <b>${rounds.length.toLocaleString('de-DE')} Runden</b> (bis ${new Date(rounds[rounds.length - 1].date).toLocaleDateString('de-DE')}) werden nicht mehr einzeln angezeigt.
        <b>Münzen, Erfolge, Rekorde und Übungszeit bleiben vollständig erhalten.</b></p>
        <p>Du kannst diese Runden als Datei behalten und später wieder einspielen (👤 Profil → Fortschritt einspielen).</p>`,
        [{ label: 'Nicht nötig', esc: true }, { label: '📥 Runden herunterladen', cls: 'primary', fn: () => Account.downloadRounds(rounds) }]));
    }
  }

  // Beim Start: gesperrter Speicher oder falsche Uhr
  function startCheck() {
    if (Store.blocked) {
      const b = document.createElement('div');
      b.className = 'blocked-bar'; b.setAttribute('role', 'status');
      b.innerHTML = '<span>🔒 <b>Dieser Browser darf nichts speichern.</b> Du kannst alles benutzen, aber beim Schließen ist dein Fortschritt weg. Sichere ihn vorher als Datei oder erlaube „Cookies und Website-Daten“.</span><button class="btn small primary">💾 Sichern</button>';
      b.querySelector('button').onclick = () => Account.download();
      document.querySelector('main').prepend(b);
    }
    const now = Date.now(), all = History.all(), newest = all.length ? Date.parse(all[all.length - 1].date) : 0;
    const wrong = now < Date.UTC(2026, 10, 1) ? 'zu weit in der Vergangenheit' : now > Date.UTC(2045, 0, 1) ? 'zu weit in der Zukunft' : newest > now + 864e5 ? 'vor deiner letzten Runde' : '';
    if (wrong) later(() => App.modal(`<h3>🕰️ Die Uhr dieses PCs geht falsch</h3>
      <p>Der PC zeigt <b>${new Date().toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })}</b>. Das liegt ${wrong}.</p>
      <p>Runden mit falschem Datum können später nicht in ein anderes Gerät eingespielt werden, und Tagesziel und Serie stimmen nicht. Bitte lass die Uhr stellen (Lehrkraft fragen), bevor du übst.</p>`,
      [{ label: 'Verstanden', cls: 'primary', esc: true }]));
  }

  return { refresh, due, open, persist, markImported, storageFull, afterRound, resultHint, startCheck };
})();
