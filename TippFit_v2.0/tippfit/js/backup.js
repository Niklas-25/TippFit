// =====================================================================
// SICHERUNGS-ERINNERUNG UND SPEICHER-SCHUTZ (neu in Version 18)
// Auf Schul-PCs wird der Browser-Speicher oft beim Abmelden gelöscht.
//  • Die Startseite erinnert ans Sichern, wenn die letzte Sicherung
//    älter als DAYS Tage ist (oder es noch nie eine gab) und seitdem geübt wurde.
//  • Der Browser wird gebeten, den Speicher nicht automatisch zu leeren
//    (navigator.storage.persist – manche Browser fragen dabei nach).
// =====================================================================

const Backup = (() => {
  const DAYS = 7, MIN_ROUNDS = 10;
  const $ = id => document.getElementById(id);

  function last() {
    const lb = Store.get('lastBackup', null);
    return lb && Sanitize.validDate(lb.date) ? lb : null;
  }
  function due() {
    if (typeof Profile !== 'undefined' && !Profile.has()) return false;
    const n = History.count();
    if (n < MIN_ROUNDS) return false;
    const lb = last();
    if (!lb) return true;
    return (Date.now() - Date.parse(lb.date)) / 864e5 >= DAYS && n > (lb.rounds || 0);
  }
  function snoozed() { const z = Store.get('backupSnooze', 0); return typeof z === 'number' && Date.now() < z; }

  // Hinweis auf der Startseite ein- oder ausblenden
  function refresh() {
    const el = $('backup-banner');
    if (!el) return;
    const show = due() && !snoozed();
    el.classList.toggle('hidden', !show);
    if (!show) { el.innerHTML = ''; return; }
    const lb = last(), n = History.count();
    const days = lb ? Math.floor((Date.now() - Date.parse(lb.date)) / 864e5) : 0;
    const text = lb
      ? `Deine letzte Sicherung ist <b>${days} Tage</b> alt, seitdem hast du <b>${n - (lb.rounds || 0)} Runden</b> geübt.`
      : `Du hast deinen Fortschritt <b>noch nie gesichert</b> (${n} Runden).`;
    const inf = Info.pair('Auf Schul-PCs kann der Browser alles beim Abmelden löschen – mit einer Sicherungsdatei bleibt dein Fortschritt erhalten. Die Datei kannst du auf einem anderen Rechner wieder einspielen.');
    el.innerHTML = `<span class="bb-icon">💾</span><div class="bb-text"><span><b>Fortschritt sichern nicht vergessen!</b>${inf.btn}</span>
      <small>${text}</small>${inf.box}</div>
      <div class="bb-actions"><button class="btn small primary" data-bb="save">💾 Jetzt sichern</button><button class="btn small secondary" data-bb="later">Morgen erinnern</button></div>`;
    el.querySelector('[data-bb=save]').onclick = () => Account.download();
    el.querySelector('[data-bb=later]').onclick = () => { Store.set('backupSnooze', Date.now() + 864e5); refresh(); };
  }

  // Nach dem Einspielen einer Datei gilt diese Datei als letzte Sicherung
  function markImported(exported) {
    Store.set('lastBackup', { date: Sanitize.validDate(exported) ? exported : new Date().toISOString(), rounds: History.count() });
  }

  // Browser bitten, den Speicher dauerhaft zu behalten
  function persist() {
    try {
      if (navigator.storage && navigator.storage.persisted && navigator.storage.persist) {
        navigator.storage.persisted().then(p => { if (!p) return navigator.storage.persist(); }).catch(() => {});
      }
    } catch (e) { /* älterer Browser */ }
  }

  // Wird von Store.set aufgerufen, wenn der Speicher voll ist (einmal pro Sitzung)
  function storageFull() {
    const show = () => App.modal(`<h3>⚠️ Der Speicher ist voll</h3>
      <p>TippFit konnte gerade nicht alles speichern, weil der Browser-Speicher voll ist.</p>
      <p>Bitte sichere jetzt deinen Fortschritt als Datei. Damit geht nichts verloren, auch wenn der Browser Daten löschen muss.</p>`,
      [{ label: 'Später', esc: true }, { label: '💾 Jetzt sichern', cls: 'primary', fn: () => Account.download() }]);
    if (App.isModalOpen()) setTimeout(show, 1500); else show();
  }

  return { refresh, due, persist, markImported, storageFull };
})();
