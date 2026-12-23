// =====================================================================
// KONTO MITNEHMEN: gesamten Fortschritt als Datei sichern und wieder einspielen
// (Runden, Rekorde, Lektionen, Erfolge, Münzen/Käufe, Profil, Einstellungen, eigene Texte)
// Eigene Lieder sind nicht enthalten – die Musikdateien wären zu groß.
// =====================================================================

const Account = (() => {
  let input = null;

  function download() {
    const data = History.exportData();
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    const name = (App.playerName() || 'Gast').replace(/[^\wäöüÄÖÜß-]+/g, '_');
    a.download = `TippFit_Konto_${name}_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    Store.set('lastBackup', { date: new Date().toISOString(), rounds: History.count() });
    if (typeof Backup !== 'undefined') Backup.refresh();
    App.modal(`<h3>💾 Fortschritt gesichert</h3>
      <p>Die Datei <b>${escapeHTML(a.download)}</b> liegt jetzt in deinem Download-Ordner.</p>
      <p>So nimmst du dein Konto mit: Datei auf einen USB-Stick, in die Schul-Cloud oder per E-Mail mitnehmen, dann auf dem anderen Gerät TippFit öffnen und
      unter 👤 Profil auf <b>📂 Fortschritt einspielen</b> klicken.</p>${data.songNames && data.songNames.length ? `<div class="song-warn"><b>🎵 Eigene Lieder</b><p>Titel, Quelle und Einstellungen deiner ${data.songNames.length} Lieder sind in der Datei. Die Musikdateien selbst (MP3, OGG …) sind zu groß dafür: Nimm sie selbst mit, z. B. auf einem USB-Stick, und wähle sie auf dem anderen Rechner unter ⚙️ Einstellungen → 🎵 Eigene Lieder mit „📂 Datei neu wählen“ aus.</p></div>` : ''}`, [{ label: 'Alles klar', cls: 'primary' }]);
  }

  // Eigene Lieder (Musikdateien) reisen nicht mit – Hinweis, welche fehlen
  function songWarn(names, when) {
    names = Array.isArray(names) ? names : [];
    if (when === 'import') {
      const here = new Set(SongLib.list().map(m => [m.title || 'Ohne Titel', m.artist || ''].filter(Boolean).join(' – ')));
      names = names.filter(n => !here.has(n));
    }
    if (!names.length) return '';
    const list = names.slice(0, 8).map(n => `<li>${escapeHTML(n)}</li>`).join('') + (names.length > 8 ? `<li>… und ${names.length - 8} weitere</li>` : '');
    return `<div class="song-warn"><b>⚠️ Eigene Lieder werden nicht mitgenommen</b>
      <p>${when === 'import' ? 'Diese Lieder gab es auf dem anderen Rechner, hier fehlen die Musikdateien:' : 'Die Musikdateien sind zu groß für die Datei. Auf dem anderen Rechner fehlen deshalb:'}</p><ul>${list}</ul>
      <p>${when === 'import' ? 'Füge sie' : 'Nimm die Musikdateien (MP3, OGG, WAV) selbst mit, z. B. auf einem USB-Stick, und füge sie dort'} unter ⚙️ Einstellungen → <b>🎵 Eigene Lieder</b> wieder hinzu. Bis dahin spielt Takt-Tasten die eingebauten Lieder.</p></div>`;
  }

  function pick() {
    if (!input) {
      input = document.createElement('input');
      input.type = 'file'; input.accept = '.json,application/json'; input.className = 'hidden';
      input.addEventListener('change', () => { if (input.files[0]) read(input.files[0]); input.value = ''; });
      document.body.appendChild(input);
    }
    input.click();
  }

  function read(file) {
    const reader = new FileReader();
    reader.onload = () => {
      let data;
      try { data = JSON.parse(reader.result); if (!data || data.app !== 'TippFit' || !Array.isArray(data.history)) throw 0; }
      catch (e) { App.modal('<h3>❌ Datei nicht lesbar</h3><p>Bitte wähle eine TippFit-Datei (endet auf <b>.json</b>), die du vorher mit „💾 Fortschritt sichern“ heruntergeladen hast.</p>', [{ label: 'OK', cls: 'primary' }]); return; }
      const check = Checksum.verify(data);
      if (check === 'bad') {
        App.modal(`<h3>⛔ Datei wurde verändert</h3><p>Diese Sicherungsdatei wurde nach dem Speichern verändert (zum Beispiel in einem Texteditor).
          Damit Rekorde, Münzen und Lernnachweise echt bleiben, wird sie nicht eingespielt.</p>
          <p class="muted">Nimm die Original-Datei, so wie TippFit sie heruntergeladen hat.</p>`, [{ label: 'OK', cls: 'primary' }]);
        return;
      }
      confirmImport(data, check === 'none');
    };
    reader.readAsText(file);
  }

  // old = Datei aus einer älteren Version ohne Prüfsumme: Runden werden als „nicht geprüft“ markiert
  function confirmImport(data, old) {
    const fileName = Sanitize.str(data.name, 40).trim() || 'ohne Namen';
    const here = Profile.name(), hereRounds = History.all().length;
    const ach = Object.keys(Sanitize.obj(data.achievements) || {}).length;
    const info = `<div class="import-card"><span class="import-av">${escapeHTML(Sanitize.str(data.avatar, 8) || '👤')}</span><div>
      <b>${escapeHTML(fileName)}${Sanitize.str(data.klasse, 20) ? ' · Klasse ' + escapeHTML(Sanitize.str(data.klasse, 20)) : ''}</b>
      <small>${data.history.length} Runden · ${ach} Erfolge · gesichert am ${data.exported && Sanitize.validDate(data.exported) ? new Date(data.exported).toLocaleDateString('de-DE') : '?'}</small></div></div>` +
      (old ? `<p class="muted">ℹ️ Diese Sicherung stammt aus einer älteren TippFit-Version (ohne Prüfsumme). Die Runden werden übernommen,
        im Lernnachweis (PDF) steht bei ihnen aber „aus älterer Sicherung, nicht geprüft“.</p>` : '');
    const done = async mode => {
      const { added, rejected } = History.importData(data, mode, { unverified: !!old });
      // v2.4: Lieder aus der Sicherung (ohne Musikdatei) übernehmen
      let songsIn = 0;
      try { if (typeof SongLib !== 'undefined') { if (mode === 'replace' && Array.isArray(data.songMetas)) await SongLib.keepOnly(data.songMetas); songsIn = await SongLib.importMetas(data.songMetas); } } catch (e) { /* egal */ }
      const missing = typeof SongLib !== 'undefined' ? SongLib.list().filter(m => m.missing).length : 0;
      const songNote = missing ? `<div class="song-warn"><b>🎵 ${missing} eigene${missing === 1 ? 's Lied' : ' Lieder'} – Musikdatei neu wählen</b>
        <p>Titel, Quelle und Einstellungen sind da${songsIn ? '' : ' (schon von früher)'}. Die Musikdateien selbst reisen nicht mit: Wähle sie unter ⚙️ Einstellungen → <b>🎵 Eigene Lieder</b> mit „📂 Datei neu wählen“ aus – oder entferne Lieder, die du nicht mehr brauchst.</p></div>` : '';
      Backup.markImported(data.exported);
      Settings.applyTheme();
      Sound.applyVolumes();
      Achievements.check();
      Profile.refreshChip(); Shop.refreshChip();
      App.modal(`<h3>✅ Willkommen zurück${Sanitize.str(data.name, 40).trim() ? ', ' + escapeHTML(Sanitize.str(data.name, 40).trim().split(' ')[0]) : ''}!</h3>
        <p>Dein Fortschritt ist eingespielt (${added} Runde${added === 1 ? '' : 'n'} übernommen). Münzen, Erfolge, Profilbild und Einstellungen sind wieder da.</p>
        ${rejected ? `<p class="muted">⚠️ ${rejected} Runde${rejected === 1 ? '' : 'n'} mit unmöglichen oder fehlerhaften Werten ${rejected === 1 ? 'wurde' : 'wurden'} nicht übernommen.</p>` : ''}${Array.isArray(data.songMetas) ? songNote : songWarn(data.songNames, 'import')}`,
        [{ label: 'Los geht’s', cls: 'primary', fn: () => App.show(App.current() === 'profile' ? 'profile' : 'home') }]);
      if (App.current() === 'profile') App.show('profile');
    };
    if (!hereRounds && !here) {
      App.modal(`<h3>📂 Fortschritt einspielen</h3>${info}<p>Soll dieser Stand in diesem Browser eingespielt werden?</p>`,
        [{ label: 'Abbrechen', esc: true }, { label: '📂 Einspielen', cls: 'primary', fn: () => done('replace') }]);
      return;
    }
    const same = here && here.toLowerCase() === fileName.toLowerCase();
    App.modal(`<h3>📂 Fortschritt einspielen</h3>${info}
      <p>In diesem Browser ist schon ${here ? `das Profil <b>${escapeHTML(here)}</b>` : 'ein Fortschritt'} gespeichert (${hereRounds} Runden).</p>
      <ul class="import-help"><li><b>Zusammenführen:</b> Runden aus beiden werden zusammengelegt${same ? ' – richtig, wenn es dein eigenes Profil ist.' : '.'}</li>
      <li><b>Ersetzen:</b> Dieser Browser bekommt genau den Stand aus der Datei. Der bisherige Stand hier wird gelöscht, auch eigene Texte und Lieder, die nicht in der Datei stehen${same ? '' : ' – richtig an einem fremden oder geteilten Schul-PC'}.</li></ul>`,
      [{ label: 'Abbrechen', esc: true }, { label: '🔀 Zusammenführen', cls: same ? 'primary' : 'secondary', fn: () => done('merge') },
       { label: '♻️ Ersetzen', cls: same ? 'secondary' : 'primary', fn: () => done('replace') }]);
  }

  return { download, pick, read, confirmImport };
})();
