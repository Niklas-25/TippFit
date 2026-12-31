// =====================================================================
// KONTO MITNEHMEN: gesamten Fortschritt als Datei sichern und wieder einspielen
// (Runden, Rekorde, Lektionen, Erfolge, Münzen/Käufe, Profil, alle Einstellungen, eigene Texte und Strecken)
// Eigene Lieder: nur Titel und Einstellungen – die Musikdateien wären zu groß.
//  • Sichern fragt nach, ob die Datei wirklich da ist. Erst dann gilt der Fortschritt als gesichert.
//  • Ersetzen löscht das Konto in diesem Browser: extra Bestätigung und vorher automatische Rücksicherung.
//  • Zusammenführen: Das Konto in diesem Browser bestimmt Name, Bild und Einstellungen.
//  • Sichern und abmelden: für geteilte PCs (danach ist der Browser leer).
// =====================================================================

const Account = (() => {
  let input = null;
  const plural = (n, one, many) => `${n.toLocaleString('de-DE')} ${n === 1 ? one : many}`;
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

  function saveFile(data, prefix) {
    const text = JSON.stringify(data), a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const name = (data.name || App.playerName() || 'Gast').replace(/[^\wäöüÄÖÜß-]+/g, '_');
    a.download = `TippFit_${prefix}_${name}_${today()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 20000);
    return { file: a.download, text };
  }

  // „Ist die Datei da?“ – der Browser verrät einer Webseite nicht, ob das Herunterladen geklappt hat
  function download(after) {
    const rounds = History.count(), data = History.exportData(), { file, text } = saveFile(data, 'Konto');
    const songs = data.songNames && data.songNames.length ? `<div class="song-warn"><b>🎵 Eigene Lieder</b><p>Titel, Quelle und Einstellungen deiner ${data.songNames.length} Lieder sind in der Datei. Die Musikdateien selbst (MP3, OGG …) sind zu groß dafür: Nimm sie selbst mit, z. B. auf einem USB-Stick, und wähle sie auf dem anderen Rechner unter ⚙️ Einstellungen → 🎵 Eigene Lieder mit „📂 Datei neu wählen“ aus.</p></div>` : '';
    App.modal(`<h3>💾 Ist die Datei da?</h3>
      <p>TippFit hat die Datei <b>${escapeHTML(file)}</b> an den Browser gegeben. Schau bitte kurz nach: oben rechts bei den Downloads oder im Ordner „Downloads“.</p>
      <p class="muted">Manche Schul-PCs sperren das Herunterladen. TippFit kann das nicht selbst erkennen.</p>`,
      [{ label: '✗ Nein, keine Datei', fn: () => failed(text, after) },
       { label: '✓ Ja, die Datei ist da', cls: 'primary', fn: () => {
         Store.set('lastBackup', { date: new Date().toISOString(), rounds });
         if (typeof Backup !== 'undefined') Backup.refresh();
         if (typeof after === 'function') { after(); return; }
         App.modal(`<h3>✅ Fortschritt gesichert</h3>
           <p>So nimmst du dein Konto mit: Datei auf einen USB-Stick, in die Schul-Cloud oder per E-Mail mitnehmen, dann auf dem anderen Gerät TippFit öffnen und
           unter 👤 Profil auf <b>📂 Fortschritt einspielen</b> klicken.</p>${songs}`, [{ label: 'Alles klar', cls: 'primary', esc: true }]);
       } }]);
  }
  // Ersatzweg: Sicherung als Text kopieren
  function failed(text, after) {
    App.modal(`<h3>📋 Anderer Weg: Sicherung als Text</h3>
      <p>Kopiere den Text und füge ihn in ein leeres Dokument ein (Editor, Word, E-Mail an dich selbst). Zum Einspielen: 👤 Profil → <b>Sicherung als Text einfügen</b>.</p>
      <textarea id="acc-text" class="field acc-text" readonly rows="5" aria-label="Sicherung als Text"></textarea>
      <p id="acc-copied" class="muted" role="status"></p>`,
      [{ label: 'Abbrechen', esc: true }, { label: '🔁 Noch einmal herunterladen', fn: () => download(after) },
       { label: '📋 Alles kopieren', cls: 'primary', keep: true, fn: () => copy() }], () => {
        const t = document.getElementById('acc-text'); t.value = text; t.focus(); t.select();
      });
    const copy = () => {
      const t = document.getElementById('acc-text'), say = m => { document.getElementById('acc-copied').innerHTML = m; };
      t.focus(); t.select();
      const ok = () => { say('✅ Kopiert. Füge den Text jetzt irgendwo ein und speichere ihn. <button class="btn small ok" id="acc-ok">Fertig, ist gespeichert</button>');
        document.getElementById('acc-ok').onclick = () => { Store.set('lastBackup', { date: new Date().toISOString(), rounds: History.count() }); Backup.refresh(); App.closeModal(); if (typeof after === 'function') after(); }; };
      const old = () => { let r = false; try { r = document.execCommand('copy'); } catch (e) { /* nicht erlaubt */ } if (r) ok(); else say('Bitte selbst kopieren: Strg + A, dann Strg + C.'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, old); else old();
    };
  }

  // Eigene Lieder (Musikdateien) reisen nicht mit – Hinweis, welche fehlen
  function songWarn(names) {
    const here = new Set(SongLib.list().map(m => [m.title || 'Ohne Titel', m.artist || ''].filter(Boolean).join(' – ')));
    names = (Array.isArray(names) ? names : []).filter(n => typeof n === 'string' && !here.has(n));
    if (!names.length) return '';
    const list = names.slice(0, 8).map(n => `<li>${escapeHTML(n)}</li>`).join('') + (names.length > 8 ? `<li>… und ${names.length - 8} weitere</li>` : '');
    return `<div class="song-warn"><b>⚠️ Eigene Lieder werden nicht mitgenommen</b>
      <p>Diese Lieder gab es auf dem anderen Rechner, hier fehlen die Musikdateien:</p><ul>${list}</ul>
      <p>Füge sie unter ⚙️ Einstellungen → <b>🎵 Eigene Lieder</b> wieder hinzu. Bis dahin spielt Takt-Tasten die eingebauten Lieder.</p></div>`;
  }

  function pick() {
    if (!input) {
      input = document.createElement('input');
      input.type = 'file'; input.accept = '.json,.txt,application/json'; input.className = 'hidden';
      input.addEventListener('change', () => { if (input.files[0]) read(input.files[0]); input.value = ''; });
      document.body.appendChild(input);
    }
    input.click();
  }
  function paste() {
    App.modal(`<h3>📋 Sicherung als Text einfügen</h3><p>Füge hier den ganzen Text ein, den du beim Sichern kopiert hast.</p>
      <textarea id="acc-paste" class="field acc-text" rows="6" spellcheck="false" aria-label="Text der Sicherung"></textarea>`,
      [{ label: 'Abbrechen', esc: true }, { label: '📂 Einspielen', cls: 'primary', fn: () => parse(document.getElementById('acc-paste').value) }],
      () => document.getElementById('acc-paste').focus());
  }

  const unreadable = why => App.modal(`<h3>❌ Datei nicht lesbar</h3><p>${why || 'Bitte wähle eine TippFit-Datei (endet auf <b>.json</b>), die du vorher mit „💾 Fortschritt sichern“ heruntergeladen hast.'}</p>`, [{ label: 'OK', cls: 'primary', esc: true }]);

  function read(file) {
    const reader = new FileReader();
    reader.onload = () => parse(reader.result);
    reader.onerror = () => unreadable('Der Browser konnte die Datei nicht öffnen. Vielleicht wurde sie verschoben, gelöscht oder der USB-Stick ist nicht mehr da. Wähle sie bitte noch einmal aus.');
    reader.readAsText(file);
  }
  function parse(text) {
    let data;
    try { data = JSON.parse(String(text).trim().replace(/^\uFEFF/, '')); if (!data || data.app !== 'TippFit' || !Array.isArray(data.history)) throw 0; }
    catch (e) { unreadable(); return; }
    const check = Checksum.verify(data);
    if (check === 'bad') {
      App.modal(`<h3>⛔ Datei wurde verändert</h3><p>Diese Sicherungsdatei wurde nach dem Speichern verändert (zum Beispiel in einem Texteditor).
        Damit Rekorde, Münzen und Lernnachweise echt bleiben, wird sie nicht eingespielt.</p>
        <p class="muted">Nimm die Original-Datei, so wie TippFit sie heruntergeladen hat.</p>`, [{ label: 'OK', cls: 'primary', esc: true }]);
      return;
    }
    if (data.kind === 'runden') confirmRounds(data); else confirmImport(data, check === 'none');
  }

  const full = () => App.modal(`<h3>⚠️ Nicht genug Platz</h3><p>Der Speicher des Browsers reicht für diese Datei nicht aus. <b>Es wurde nichts verändert</b>, dein bisheriger Stand ist noch da.</p>
    <p class="muted">Tipp: Lösche eigene Strecken oder Texte, die du nicht mehr brauchst, oder nimm einen anderen Browser.</p>`, [{ label: 'OK', cls: 'primary', esc: true }]);

  // Datei mit älteren Runden (entsteht nur, wenn der Speicher voll war)
  function confirmRounds(data) {
    App.modal(`<h3>📥 Ältere Runden einspielen</h3><p>Die Datei enthält ${plural(data.history.length, 'Runde', 'Runden')} von <b>${escapeHTML(Sanitize.str(data.name, 40) || 'ohne Namen')}</b>.
      Sie erscheinen wieder einzeln in deiner Liste. Münzen, Erfolge und Übungszeit zählen dabei nicht doppelt.</p>`,
      [{ label: 'Abbrechen', esc: true }, { label: '📥 Einspielen', cls: 'primary', fn: () => {
        let r; try { r = History.importData(data, 'merge'); } catch (e) { full(); return; }
        refreshAll();
        App.modal(`<h3>${r.dropped ? '⚠️ Speicher noch zu voll' : '✅ Runden sind wieder da'}</h3><p>${r.dropped ? `${plural(r.dropped, 'alte Runde passt', 'alte Runden passen')} nicht mehr einzeln in den Speicher und ${r.dropped === 1 ? 'zählt' : 'zählen'} weiter nur in der Summe. Heb die Datei gut auf.` : `${plural(r.added, 'Runde', 'Runden')} übernommen.`}</p>`, [{ label: 'OK', cls: 'primary', esc: true }]);
      } }]);
  }

  function refreshAll() {
    Settings.applyTheme(); Sound.applyVolumes(); Achievements.check(); Profile.refreshChip(); Shop.refreshChip(); Backup.refresh();
    if (App.current() === 'profile') App.show('profile');
  }

  const info = (data, old) => `<div class="import-card"><span class="import-av">${escapeHTML(Sanitize.str(data.avatar, 8) || '👤')}</span><div>
      <b>${escapeHTML(Sanitize.str(data.name, 40).trim() || 'ohne Namen')}${Sanitize.str(data.klasse, 20) ? ' · Klasse ' + escapeHTML(Sanitize.str(data.klasse, 20)) : ''}</b>
      <small>${plural(data.history.length, 'Runde', 'Runden')} · ${Object.keys(Sanitize.obj(data.achievements) || {}).length} Erfolge · gesichert am ${data.exported && Sanitize.validDate(data.exported) ? new Date(data.exported).toLocaleDateString('de-DE') : '?'}</small></div></div>` +
    (old ? `<p class="muted">ℹ️ Diese Sicherung stammt aus einer älteren TippFit-Version (ohne Prüfsumme). Die Runden werden übernommen,
      im Lernnachweis (PDF) steht bei ihnen aber „aus älterer Sicherung, nicht geprüft“.</p>` : '');

  async function doImport(data, mode, old, fresh) {
    let r;
    try { r = History.importData(data, mode, { unverified: !!old }); }
    catch (e) { if (e && e.code === 'full') full(); else unreadable('Beim Einspielen ist ein Fehler aufgetreten. <b>Dein bisheriger Stand ist unverändert.</b>'); return; }
    // v2.4: Lieder aus der Sicherung (ohne Musikdatei) übernehmen
    let songsIn = 0;
    try { if (typeof SongLib !== 'undefined') { if (mode === 'replace' && Array.isArray(data.songMetas)) await SongLib.keepOnly(data.songMetas); songsIn = await SongLib.importMetas(data.songMetas); } } catch (e) { /* Lieder sind Zugabe */ }
    const missing = typeof SongLib !== 'undefined' ? SongLib.list().filter(m => m.missing).length : 0;
    const songNote = missing ? `<div class="song-warn"><b>🎵 ${missing} eigene${missing === 1 ? 's Lied' : ' Lieder'} – Musikdatei neu wählen</b>
      <p>Titel, Quelle und Einstellungen sind da${songsIn ? '' : ' (schon von früher)'}. Die Musikdateien selbst reisen nicht mit: Wähle sie unter ⚙️ Einstellungen → <b>🎵 Eigene Lieder</b> mit „📂 Datei neu wählen“ aus – oder entferne Lieder, die du nicht mehr brauchst.</p></div>` : '';
    if (mode === 'replace' || fresh) Backup.markImported(data.exported);
    refreshAll();
    const first = Profile.name().split(' ')[0], notes = [];
    if (r.dropped) notes.push(`Der Speicher ist knapp: Die ältesten ${plural(r.dropped, 'Runde ist', 'Runden sind')} nur noch als Summe gespeichert. Münzen, Erfolge und Übungszeit sind vollständig.`);
    if (r.wrongDate) notes.push(`${plural(r.wrongDate, 'Runde hat', 'Runden haben')} ein <b>falsches Datum</b> und ${r.wrongDate === 1 ? 'wurde' : 'wurden'} nicht übernommen. Dort war die Uhr des PCs falsch gestellt.`);
    if (r.rejected) notes.push(`${plural(r.rejected, 'Runde', 'Runden')} mit unmöglichen oder fehlerhaften Werten ${r.rejected === 1 ? 'wurde' : 'wurden'} nicht übernommen.`);
    if (r.tracksLeft) notes.push(`${plural(r.tracksLeft, 'eigene Strecke passt', 'eigene Strecken passen')} nicht mehr: Es gehen höchstens ${MAX_TRACKS.toLocaleString('de-DE')}. Lösche Strecken im Baukasten und führe die Datei noch einmal zusammen.`);
    if (r.unpaid && r.unpaid.length) notes.push(`Dieselben Münzen gibt es nur einmal: ${r.unpaid.slice(0, 6).map(i => `<b>${escapeHTML(i.label || i.ref)}</b>`).join(', ')}${r.unpaid.length > 6 ? ` und ${r.unpaid.length - 6} weitere` : ''} ${r.unpaid.length === 1 ? 'wurde' : 'wurden'} zurückgegeben. Du kannst sie wieder kaufen, sobald deine Münzen reichen.`);
    const what = mode === 'replace' ? 'Münzen, Erfolge, Profilbild und alle Einstellungen sind wieder da.' : 'Name, Profilbild und Einstellungen sind die von diesem Browser geblieben. Runden, Lektionen, Erfolge, Münzen, Texte und Strecken sind zusammengelegt.';
    App.modal(`<h3>✅ ${mode === 'replace' ? 'Willkommen zurück' : 'Zusammengeführt'}${first ? ', ' + escapeHTML(first) : ''}!</h3>
      <p>${plural(r.added, 'Runde', 'Runden')} übernommen. ${what}</p>
      ${notes.length ? `<ul class="import-help">${notes.map(n => `<li>⚠️ ${n}</li>`).join('')}</ul>` : ''}${Array.isArray(data.songMetas) ? songNote : songWarn(data.songNames)}
      ${mode === 'merge' && !fresh ? '<p><b>Sichere den gemeinsamen Stand am besten gleich</b>, denn so steht er noch in keiner Datei.</p>' : ''}`,
      [{ label: mode === 'merge' && !fresh ? 'Später' : 'Los geht’s', cls: mode === 'merge' && !fresh ? 'secondary' : 'primary', esc: true, fn: () => App.show(App.current() === 'profile' ? 'profile' : 'home') }]
        .concat(mode === 'merge' && !fresh ? [{ label: '💾 Jetzt sichern', cls: 'primary', fn: () => download() }] : []));
  }

  // Ersetzen löscht das Konto in diesem Browser: vorher Rücksicherung, dann noch einmal bestätigen
  function confirmReplace(data, old) {
    const { file } = saveFile(History.exportData(), 'Ruecksicherung'), who = Profile.name() || 'ohne Namen';
    App.modal(`<h3>♻️ Konto wirklich ersetzen?</h3>
      <p>Das Konto <b>${escapeHTML(who)}</b> mit ${plural(History.total(), 'Runde', 'Runden')} wird in diesem Browser <b>gelöscht</b>. Danach ist hier nur noch das Konto <b>${escapeHTML(Sanitize.str(data.name, 40).trim() || 'ohne Namen')}</b>.</p>
      <p>Zur Sicherheit hat TippFit das bisherige Konto gerade heruntergeladen: <b>${escapeHTML(file)}</b>.</p>
      <label class="check-row"><input type="checkbox" id="acc-sure"> Ja, das bisherige Konto darf gelöscht werden.</label>`,
      [{ label: 'Abbrechen', cls: 'secondary', esc: true }, { label: '♻️ Löschen und ersetzen', cls: 'danger', fn: () => doImport(data, 'replace', old) }], () => {
        const c = document.getElementById('acc-sure'), b = document.querySelector('#modal .actions .btn.danger');
        b.disabled = true; c.onchange = () => { b.disabled = !c.checked; }; c.focus();
      });
  }

  // old = Datei aus einer älteren Version ohne Prüfsumme: Runden werden als „nicht geprüft“ markiert
  function confirmImport(data, old) {
    const fileName = Sanitize.str(data.name, 40).trim() || 'ohne Namen', here = Profile.name(), hereRounds = History.total();
    if (!hereRounds && !here) {
      App.modal(`<h3>📂 Fortschritt einspielen</h3>${info(data, old)}<p>Soll dieser Stand in diesem Browser eingespielt werden?</p>`,
        [{ label: 'Abbrechen', esc: true }, { label: '📂 Einspielen', cls: 'primary', fn: () => doImport(data, 'replace', old, true) }]);
      return;
    }
    const same = here && here.toLowerCase() === fileName.toLowerCase();
    const merge = () => {
      if (same || !here) { doImport(data, 'merge', old); return; }
      const { file } = saveFile(History.exportData(), 'Ruecksicherung');
      App.modal(`<h3>⚠️ Zwei verschiedene Namen</h3>
        <p>Hier übt <b>${escapeHTML(here)}</b>, die Datei gehört <b>${escapeHTML(fileName)}</b>. Zusammenführen ist nur richtig, wenn beide dieselbe Person sind.</p>
        <p>Jede Runde behält den Namen, unter dem sie gespielt wurde. Im Lernstandsbericht steht, welche Konten wann zusammengeführt wurden.</p>
        <p class="muted">Der Stand von vorher wurde als <b>${escapeHTML(file)}</b> heruntergeladen. Damit kannst du es rückgängig machen (Einspielen → Ersetzen).</p>`,
        [{ label: 'Abbrechen', cls: 'primary', esc: true }, { label: '🔀 Trotzdem zusammenführen', cls: 'secondary', fn: () => doImport(data, 'merge', old) }]);
    };
    App.modal(`<h3>📂 Fortschritt einspielen</h3>${info(data, old)}
      <p>In diesem Browser ist schon ${here ? `das Profil <b>${escapeHTML(here)}</b>` : 'ein Fortschritt'} gespeichert (${plural(hereRounds, 'Runde', 'Runden')}).</p>
      <ul class="import-help"><li><b>Zusammenführen:</b> Runden, Lektionen, Erfolge und Käufe aus beiden werden zusammengelegt. Name, Bild und Einstellungen bleiben die von diesem Browser${same ? ' – richtig, wenn es dein eigenes Profil ist.' : '.'}</li>
      <li><b>Ersetzen:</b> Das Konto in diesem Browser wird gelöscht und du bekommst genau den Stand aus der Datei${same ? '' : ' – richtig an einem fremden oder geteilten Schul-PC'}. Vorher wird eine Rücksicherung heruntergeladen.</li></ul>`,
      [{ label: 'Abbrechen', esc: true }, { label: '🔀 Zusammenführen', cls: same ? 'primary' : 'secondary', fn: merge },
       { label: '♻️ Ersetzen …', cls: same ? 'secondary' : 'primary', fn: () => confirmReplace(data, old) }]);
  }

  // Für geteilte PCs: Konto als Datei sichern, dann diesen Browser leeren
  function logout() {
    if (!Profile.has() && !History.total()) { App.modal('<h3>🚪 Abmelden</h3><p>Hier ist noch kein Konto angelegt.</p>', [{ label: 'OK', cls: 'primary', esc: true }]); return; }
    const songs = typeof SongLib !== 'undefined' ? SongLib.list().length : 0;
    download(() => App.modal(`<h3>🚪 Jetzt abmelden?</h3>
      <p>Das Konto <b>${escapeHTML(Profile.name() || 'ohne Namen')}</b> verschwindet aus diesem Browser. Mit deiner Datei holst du es überall wieder zurück.</p>
      ${songs ? `<p>⚠️ Auch deine ${plural(songs, 'eigenes Lied', 'eigenen Lieder')} ${songs === 1 ? 'wird' : 'werden'} hier gelöscht. Die Musikdateien stehen nicht in der Sicherung.</p>` : ''}`,
      [{ label: 'Angemeldet bleiben', cls: 'secondary', esc: true }, { label: '🚪 Abmelden', cls: 'primary', fn: wipe }]));
  }

  // Alles löschen: alle TippFit-Einträge im Browser-Speicher + eigene Lieder, dann neu laden
  function wipe() {
    window.TF_LEAVE = true;
    if (typeof KeyStats !== 'undefined') KeyStats.reload();   // noch nicht gespeicherte Tastendaten verwerfen
    try { Store.keys().forEach(k => localStorage.removeItem('tippfit_' + k)); sessionStorage.clear(); } catch (e) { /* Speicher gesperrt */ }
    let gone = false;
    const done = () => { if (!gone) { gone = true; location.reload(); } };
    try {
      if (typeof SongLib !== 'undefined' && SongLib.close) SongLib.close();
      const req = indexedDB.deleteDatabase('tippfit_songs');
      req.onsuccess = req.onerror = done;
      setTimeout(done, 1500);
    } catch (e) { done(); }
  }

  // Speicher voll: Runden zusätzlich als Datei herunterladen (lassen sich wieder einspielen)
  function downloadRounds(rounds) { return saveFile(History.exportRounds(rounds || History.all()), 'Runden').file; }

  return { download, pick, paste, read, parse, confirmImport, logout, wipe, downloadRounds };
})();
