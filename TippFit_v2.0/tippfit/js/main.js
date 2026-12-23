// =====================================================================
// HAUPTPROGRAMM: Startseite, Einstellungen, Name – und alles starten
// =====================================================================

(() => {
  const $ = id => document.getElementById(id);

  function renderHome() {
    Profile.refreshChip();
    Shop.refreshChip();
    const name = Store.get('name', '');
    $('hello').textContent = name ? `Hallo, ${name.split(' ')[0]}! 👋` : 'Hallo! 👋';
    const k = Profile.klasse();
    $('hero-class').textContent = k ? 'Klasse ' + k : '';
    $('hero-class').classList.toggle('hidden', !k || !name);
    $('hero-profile-btn').textContent = name ? `${Profile.avatar()} Mein Profil` : '✏️ Namen eintragen – dann geht es los!';
    $('hero-import-btn').classList.toggle('hidden', !!name);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    $('qs-today').textContent = formatMinutes(History.practiceSeconds(today));
    $('qs-total').textContent = formatMinutes(History.practiceSeconds());
    try { $('weak-teaser').textContent = Weak.teaser(); } catch (e) { /* noch keine Daten */ }
    const bestApm = Math.max(History.best('speed', 'apm') || 0, History.best('lesson', 'apm') || 0);
    $('qs-apm').textContent = bestApm || '–';
    $('qs-streak').textContent = History.streak();
    // Rekorde auf den Karten
    document.querySelectorAll('[data-rec]').forEach(el => {
      const m = el.dataset.rec, info = MODES[m];
      const b = History.best(m, info.main);
      if (m === 'story') { const c = Story.counts(); el.textContent = c.ends ? `📖 ${c.ends} von ${c.all} Enden` : ''; return; }
      el.textContent = b === null ? '' : `🏆 Rekord: ${m === 'flight' ? b.toLocaleString('de-DE') : b}${info.metrics[info.main].unit || ''}`;
    });
    $('tip-text').innerHTML = randomItem(TIPS);
    renderPath();
    Achievements.renderHome($('home-ach'));
    Backup.refresh();
  }

  // Lernweg: ein Kreis pro Lektion (grün = mit 2+ Sternen geschafft)
  function renderPath() {
    const prog = Lessons.progress();
    let next = LEVELS.findIndex(l => !prog[l.id] || prog[l.id].stars < 2);
    if (next < 0) next = LEVELS.length - 1;
    const done = LEVELS.filter(l => prog[l.id] && prog[l.id].stars >= 2).length;
    $('path').innerHTML = LEVELS.map((l, i) => {
      const st = prog[l.id] ? prog[l.id].stars : 0;
      const cls = `step s${st}${i === next ? ' next' : ''}`;
      return (i ? `<div class="line${st >= 2 ? ' done' : ''}"></div>` : '') +
        `<button type="button" class="${cls}" data-lesson="${i}" title="Lektion ${i + 1}: ${l.name} (${levelKeysLabel(i)})" aria-label="Lektion ${i + 1}: ${l.name}, ${st >= 2 ? 'geschafft' : i === next ? 'als Nächstes dran' : 'noch offen'}">${st >= 2 ? '✓' : i + 1}</button>`;
    }).join('');
    $('path').querySelectorAll('[data-lesson]').forEach(el => el.addEventListener('click', () => Lessons.start(+el.dataset.lesson)));
    $('path-info').textContent = `${done} von ${LEVELS.length} Lektionen geschafft · als Nächstes: Lektion ${next + 1} (${LEVELS[next].name})`;
    $('path-next').onclick = () => Lessons.start(next);
  }

  function updateNameDisplay() {
    Profile.refreshChip();
  }

  function initSettings() {
    const st = Settings.get();
    const music = $('set-music'), sfx = $('set-sfx');
    music.value = st.music; sfx.value = st.sfx;
    const show = () => { $('set-music-v').textContent = music.value + ' %'; $('set-sfx-v').textContent = sfx.value + ' %'; };
    show();
    music.addEventListener('input', () => { Settings.set({ music: +music.value }); Sound.applyVolumes(); show(); });
    music.addEventListener('change', () => Sound.testMusic());
    sfx.addEventListener('input', () => { Settings.set({ sfx: +sfx.value }); Sound.applyVolumes(); show(); });
    sfx.addEventListener('change', () => Sound.pop());
    $('set-test').addEventListener('click', () => { Sound.testMusic(); setTimeout(() => Sound.pop(), 800); });
    initPickers();
    renderChoices();
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => Settings.applyTheme());
    $('set-reset').addEventListener('click', () => {
      const WORD = 'LÖSCHEN';
      App.modal(`<h2>🗑️ Wirklich alles löschen?</h2>
        <p>Das löscht in diesem Browser <b>alles</b>: Name, Profilbild, alle Runden, Rekorde, Lektionen, Erfolge, Münzen, Käufe,
          Einstellungen, eigene Texte und eigene Lieder. TippFit sieht danach aus wie beim ersten Öffnen.</p>
        <p class="muted">Tipp: Vorher unter 👤 Profil → „Fortschritt sichern“ eine Sicherungsdatei speichern.</p>
        <label class="opt-title" for="reset-confirm">Zum Bestätigen tippe <b class="reset-word">${WORD}</b> in dieses Feld:</label>
        <input id="reset-confirm" class="field reset-field" autocomplete="off" spellcheck="false" placeholder="${WORD}">`,
        [{ label: 'Abbrechen', cls: 'secondary', esc: true },
         { label: '🗑️ Endgültig alles löschen', cls: 'danger', fn: () => {
           if ($('reset-confirm').value.trim().toUpperCase() !== WORD) return;
           wipeAll();
         } }],
        () => {
          const inp = $('reset-confirm'), btn = document.querySelector('#modal .actions .btn.danger');
          const upd = () => { const ok = inp.value.trim().toUpperCase() === WORD; btn.disabled = !ok; inp.classList.toggle('ok', ok); };
          inp.addEventListener('input', upd); upd(); inp.focus();
        });
    });
  }

  // Alles löschen: alle TippFit-Einträge im Browser-Speicher + eigene Lieder, dann neu laden
  function wipeAll() {
    KeyStats.reload();   // noch nicht gespeicherte Tastendaten verwerfen
    try {
      const keys = [];
      for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('tippfit_')) keys.push(k); }
      keys.forEach(k => localStorage.removeItem(k));
      sessionStorage.clear();
    } catch (e) { /* Speicher gesperrt */ }
    const done = () => location.reload();
    try {
      const req = indexedDB.deleteDatabase('tippfit_songs');
      req.onsuccess = req.onerror = req.onblocked = done;
      setTimeout(done, 1500);
    } catch (e) { done(); }
  }

  // Soundpakete und Designs
  // Durch Erfolge freischaltbare werden immer gezeigt (gesperrte mit 🔒),
  // Shop-Artikel erscheinen erst, wenn man sie gekauft hat.
  // Die Liste der Designs steht in storage.js (THEMES)
  const openPicker = { packs: false, theme: false };
  function lockInfo(type, id) {
    const u = UNLOCKS.find(x => x.type === type && x.id === id);
    return u && !Achievements.isUnlocked(type, id) ? `🔒 ab ${u.at} Erfolgen` : '';
  }
  // Shop-Artikel, die man (noch) nicht gekauft hat, werden ausgeblendet
  const visible = (type, id) => !Shop.isShopItem(type, id) || Shop.ownsRef(type, id);
  function renderChoices() {
    const st = Settings.get();
    const packs = Sound.PACKS();
    const curPack = packs[st.sfxPack] ? packs[st.sfxPack].name : 'Klassik';
    const curTheme = (THEMES.find(t => t[0] === st.theme) || THEMES[0])[1];
    const tb = (id, icon, label, cur, key) => {
      const b = $(id), open = openPicker[key];
      b.innerHTML = `<span class="pt-icon">${icon}</span><span class="pt-text"><b>${label}</b><small>Jetzt: ${escapeHTML(cur)}</small></span><span class="pt-arrow">${open ? '▲ zuklappen' : '▼ hier tippen'}</span>`;
      b.setAttribute('aria-expanded', open);
      b.classList.toggle('open', open);
    };
    tb('set-packs-btn', '🔊', 'Soundpaket wählen (Effekte + Musik)', curPack, 'packs');
    tb('set-theme-btn', '🎨', 'Farbschema wählen', curTheme.replace(/^\S+\s/, ''), 'theme');
    $('set-packs').classList.toggle('hidden', !openPicker.packs);
    $('set-theme').classList.toggle('hidden', !openPicker.theme);

    $('set-packs').innerHTML = Object.entries(packs).filter(([id]) => visible('sound', id)).map(([id, p]) => {
      const lock = lockInfo('sound', id);
      const shop = Shop.isShopItem('sound', id) ? ' 🛒' : '';
      return `<button class="pack ${st.sfxPack === id ? 'sel' : ''} ${lock ? 'locked' : ''}" data-pack="${id}">${lock ? '🔒' : '🔊'} ${p.name}${shop}<small>${lock || (st.sfxPack === id ? '✔ ausgewählt' : 'anhören & wählen')}</small></button>`;
    }).join('');
    $('set-packs').querySelectorAll('[data-pack]').forEach(b => b.onclick = () => {
      const id = b.dataset.pack;
      Sound.preview(id);
      if (!lockInfo('sound', id)) { Settings.set({ sfxPack: id }); renderChoices(); }
    });
    $('set-theme').innerHTML = THEMES.filter(([id]) => visible('theme', id)).map(([id, label]) => {
      const lock = lockInfo('theme', id);
      const shop = Shop.isShopItem('theme', id) ? ' 🛒' : '';
      return `<button class="pack ${st.theme === id ? 'sel' : ''} ${lock ? 'locked' : ''}" data-theme-id="${id}">${label}${shop}<small>${lock || (st.theme === id ? '✔ ausgewählt' : '')}</small></button>`;
    }).join('');
    $('set-theme').querySelectorAll('[data-theme-id]').forEach(b => b.onclick = () => {
      const id = b.dataset.themeId;
      if (lockInfo('theme', id)) { Sound.error(); return; }
      Settings.set({ theme: id }); Settings.applyTheme(); renderChoices(); if (typeof BGExtras !== 'undefined') BGExtras.render($('bg-extras'));
    });
  }
  // v15: Animationen im Menü an / aus / wie am Computer
  function initMotion() {
    const box = $('set-motion'); if (!box) return;
    const sync = () => box.querySelectorAll('input').forEach(i => { i.checked = i.value === (Settings.get().motion || 'on'); });
    sync();
    box.querySelectorAll('input').forEach(i => i.addEventListener('change', () => { Settings.set({ motion: i.value }); Settings.applyTheme(); }));
  }
  setTimeout(initMotion);
  // v21: Hintergrund & Leistung (Sparmodus, Hintergrund in Spielen, Lebendiger Himmel, Extras des Designs)
  function initBgSettings() {
    const seg = (id, key, fn) => {
      const box = $(id); if (!box) return;
      box.querySelectorAll('input').forEach(i => {
        i.checked = String(Settings.get()[key]) === i.value;
        i.onchange = () => fn ? fn(i.value, () => { box.querySelectorAll('input').forEach(x => { x.checked = String(Settings.get()[key]) === x.value; }); }) : (Settings.set({ [key]: i.value }), Settings.applyTheme(), syncBg());
      });
    };
    const syncBg = () => {
      const st = Settings.get();
      $('perf-box').classList.toggle('hidden', st.perf !== 'on');
      $('bgrun-warn').classList.toggle('hidden', st.bgInGame !== 'on');
      $('set-perf-detail').value = st.perfDetail; $('set-perf-detail-v').textContent = st.perfDetail + ' %';
    };
    seg('set-perf', 'perf');
    seg('set-livesky', 'liveSky');
    seg('set-perf-fps', 'perfFps', v => { Settings.set({ perfFps: +v }); Settings.applyTheme(); });
    seg('set-bgrun', 'bgInGame', (v, resync) => {
      if (v === 'off') { Settings.set({ bgInGame: 'off' }); syncBg(); return; }
      App.modal('<h2>⚠️ Hintergrund in Spielen weiterlaufen lassen?</h2><p>Bewegte Hintergründe können beim Tippen <b>ablenken</b>: Die Augen wandern zur Animation statt zum Text, und das kann Fehler kosten.</p><p>Empfohlen ist „anhalten“. Du kannst es jederzeit wieder umstellen.</p>',
        [{ label: 'Abbrechen', esc: true, fn: () => resync() }, { label: 'Trotzdem weiterlaufen lassen', cls: 'danger', fn: () => { Settings.set({ bgInGame: 'on' }); syncBg(); resync(); } }]);
    });
    const det = $('set-perf-detail');
    det.oninput = () => { $('set-perf-detail-v').textContent = det.value + ' %'; };
    det.onchange = () => { Settings.set({ perfDetail: +det.value }); Settings.applyTheme(); };
    syncBg();
    if (typeof BGExtras !== 'undefined') BGExtras.render($('bg-extras'));
  }

  window.initBgSettings = initBgSettings;
  function initPickers() {
    $('set-packs-btn').addEventListener('click', () => { openPicker.packs = !openPicker.packs; Sound.click(); renderChoices(); });
    $('set-theme-btn').addEventListener('click', () => { openPicker.theme = !openPicker.theme; Sound.click(); renderChoices(); });
  }

  // Eigene Lieder verwalten
  // v2.4: je Lied – für welche Spiele, welche Takt-Erkennung (erweitert), fehlende Datei neu wählen
  const jobText = job => `⏳ Takt wird erkannt … ${Math.round(job.p * 100)} %`;
  // Fortschritt: nur die Prozentzahl ändern, nicht die ganze Liste neu zeichnen
  function songProgress() {
    if (document.body.dataset.screen !== 'settings') return;
    const job = SongLib.job, el = job && $('song-list').querySelector(`[data-job="${job.id}"]`);
    if (el) el.textContent = jobText(job); else renderSongs();
  }
  function renderSongs() {
    const list = SongLib.list(), job = SongLib.job, queued = SongLib.queued;
    const E = SongLib.ENGINES, opts = sel => Object.keys(E).map(e => `<option value="${e}"${e === sel ? ' selected' : ''}>${E[e]}${e === SongLib.DEFAULT_ENGINE ? ' (Standard)' : ''}</option>`).join('');
    for (const g of ['rhythm', 'orbit']) { const el = $('beat-engine-' + g); if (el) el.innerHTML = opts(SongLib.globalEngine(g)); }
    if ($('engine-info')) $('engine-info').innerHTML = Object.keys(E).map(e => `<li><b>${E[e]}:</b> ${escapeHTML(SongLib.ENGINE_INFO[e])}</li>`).join('');
    const state = m => {
      if (m.missing) return '<span class="badge warn">📂 Musikdatei fehlt</span>';
      if (job && job.id === m.id) return `<span class="badge" data-job="${escapeHTML(m.id)}">${jobText(job)}</span>`;
      const r = SongLib.rate(m, 'rhythm'), ro = SongLib.rate(m, 'orbit');
      if (!r && !ro) return `<span class="badge">⏳ ${queued.includes(m.id) ? 'wartet auf die Takt-Erkennung' : 'wird bewertet'}</span>`;
      return `<span class="badge">${r ? '🎵 ' + tierBadge(tierOf(r.nps)) + ' · ' : ''}${(r || ro).bpm ? (r || ro).bpm + ' BPM' : ''}${ro && ro.orbit ? ' · 🪐 Stufe ' + ro.orbit : ''}</span>`;
    };
    // v2.5: Bestwerte je Lied
    const best = m => {
      const b = SongLib.bestOf(m.id), out = [];
      if (b.rhythm) out.push(`🎵 bestes Lied-Level: ${b.rhythm.pct} % getroffen · ${b.rhythm.score.toLocaleString('de-DE')} Punkte`);
      if (b.orbit) out.push(`🪐 ${'⭐'.repeat(b.orbit.stars || 0)}${b.orbit.max > 100 ? ` · ⚡ frei bis ${b.orbit.max} %` : ''}${b.orbit.topSpeed > 100 ? ` · geschafft mit ${b.orbit.topSpeed} %` : ''}`);
      return out.length ? `<small class="song-best">🏆 ${out.join(' &nbsp;·&nbsp; ')}</small>` : '';
    };
    const off = m => { const v = m.offset || 0; return (v > 0 ? '+' : '') + v + ' ms'; };
    const openAdv = new Set([...$('song-list').querySelectorAll('.song-adv[open]')].map(d => d.dataset.adv));   // aufgeklappte bleiben offen
    $('song-list').innerHTML = list.length ? list.map(m => {
      const use = m.use || {}, id = escapeHTML(m.id);
      return `<li class="song-item${m.missing ? ' missing' : ''}"><div class="song-main"><b>${escapeHTML(m.title || 'Ohne Titel')}</b>${m.artist ? ' – ' + escapeHTML(m.artist) : ''} ${state(m)}
      <small>${escapeHTML(SongLib.creditOf(m))}</small>${best(m)}
      <div class="song-use" role="group" aria-label="Spiele für ${escapeHTML(m.title || 'dieses Lied')}">
        <label class="chip-check"><input type="checkbox" data-use="rhythm" data-id="${id}"${use.rhythm === false ? '' : ' checked'}> 🎵 Takt-Tasten</label>
        <label class="chip-check"><input type="checkbox" data-use="orbit" data-id="${id}"${use.orbit === false ? '' : ' checked'}> 🪐 Planeten-Tanz</label>
      </div>
      ${m.missing ? `<p class="hint">Dieses Lied kommt aus einer Sicherung. Wähle die Musikdatei noch einmal aus – oder entferne das Lied.</p>` : `<details class="song-adv" data-adv="${id}"${openAdv.has(m.id) ? ' open' : ''}><summary>⚙️ erweitert</summary>
        ${['rhythm', 'orbit'].map(g => { const cur = m.eng && m.eng[g]; return `<label>Takt-Erkennung für ${g === 'rhythm' ? '🎵 Takt-Tasten' : '🪐 Planeten-Tanz'}:
          <select class="field" data-engine="${id}" data-game="${g}">
            <option value="auto"${!cur ? ' selected' : ''}>wie oben eingestellt (${E[SongLib.globalEngine(g)]})</option>
            ${Object.keys(E).map(e => `<option value="${e}"${cur === e ? ' selected' : ''}>${E[e]}</option>`).join('')}
          </select></label>`; }).join('')}
        <p class="hint">Tipp: Spiel das Lied mit mehreren Versionen und nimm die, bei der es am besten zur Musik passt.</p>
        <div class="slider-row song-off"><label for="off-${id}">⏱️ Feinabgleich nur für dieses Lied</label><input type="range" id="off-${id}" data-off="${id}" min="-150" max="150" step="5" value="${m.offset || 0}" aria-describedby="offh-${id}"><b data-offv="${id}">${off(m)}</b></div>
        <p class="hint" id="offh-${id}">Kommen die Steine bei diesem Lied immer etwas zu früh? Dann nach rechts (+), sonst nach links (−). Gilt für Takt-Tasten und Planeten-Tanz und kommt zum Feinabgleich für alle Lieder (unter 🎧 Ton-Abgleich) dazu.</p></details>`}
      </div><div class="song-btns">${m.missing ? `<button class="btn small primary" data-attach="${id}">📂 Datei neu wählen</button>` : `<button class="btn small secondary" data-prev="${id}" aria-label="${escapeHTML(m.title || 'Lied')} vorhören">▶ Vorhören</button>`}<button class="btn small danger" data-del="${id}">Entfernen</button></div></li>`;
    }).join('') : '<li><small>Noch keine eigenen Lieder.</small></li>';
    const L = $('song-list');
    L.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
      if (!confirm('Dieses Lied entfernen?')) return;
      await SongLib.remove(b.dataset.del);
      renderSongs();
    });
    L.querySelectorAll('[data-prev]').forEach(b => b.onclick = () => SongPreview.open(b.dataset.prev));
    L.querySelectorAll('[data-off]').forEach(r => {
      r.oninput = () => { const v = +r.value; L.querySelector(`[data-offv="${r.dataset.off}"]`).textContent = (v > 0 ? '+' : '') + v + ' ms'; };
      r.onchange = async () => { const m = SongLib.get(r.dataset.off); if (m) await SongLib.update(m.id, { offset: +r.value || undefined }); };
    });
    L.querySelectorAll('[data-use]').forEach(c => c.onchange = async () => {
      const m = SongLib.get(c.dataset.id); if (!m) return;
      const use = Object.assign({ rhythm: true, orbit: true }, m.use, { [c.dataset.use]: c.checked });
      await SongLib.update(m.id, { use });
    });
    L.querySelectorAll('[data-engine]').forEach(sel => sel.onchange = async () => {
      const m = SongLib.get(sel.dataset.engine); if (!m) return;
      const eng = Object.assign({}, m.eng); if (sel.value === 'auto') delete eng[sel.dataset.game]; else eng[sel.dataset.game] = sel.value;
      await SongLib.update(m.id, { eng: Object.keys(eng).length ? eng : undefined });
      renderSongs();
    });
    L.querySelectorAll('[data-attach]').forEach(b => b.onclick = () => {
      const inp = document.createElement('input');
      inp.type = 'file'; inp.accept = 'audio/*';
      inp.onchange = async () => {
        const f = inp.files[0]; if (!f) return;
        try { await SongLib.attach(b.dataset.attach, f); renderSongs(); }
        catch (e) { alert('Die Datei konnte nicht gelesen werden (' + e.message + ').'); }
      };
      inp.click();
    });
    App.refocus();
  }
  function initSongs() {
    // v2.5: Feinabgleich für alle eigenen Lieder (im Ton-Abgleich)
    const sv = () => { const v = Settings.get().syncSong || 0; $('set-syncsong').value = v; $('set-syncsong-v').textContent = (v > 0 ? '+' : '') + v + ' ms'; };
    sv();
    $('set-syncsong').addEventListener('input', e => { Settings.set({ syncSong: Math.round(+e.target.value) }); sv(); });
    $('syncsong-reset').addEventListener('click', () => { Settings.set({ syncSong: 0 }); sv(); });
    for (const g of ['rhythm', 'orbit']) $('beat-engine-' + g).addEventListener('change', e => {
      Settings.set({ [g === 'rhythm' ? 'beatEngine' : 'beatEngineOrbit']: e.target.value });
      SongLib.engineChanged();
      renderSongs();
    });
    window.addEventListener('songlib-progress', songProgress);
    $('song-add').addEventListener('click', async () => {
      const f = $('song-file').files[0];
      const msg = $('song-msg');
      if (!f) { msg.textContent = 'Bitte zuerst eine Musikdatei auswählen.'; return; }
      if (!$('song-title').value.trim() || !$('song-artist').value.trim()) { msg.textContent = 'Bitte Titel und Künstler:in angeben (für die Quellenangabe).'; return; }
      msg.textContent = 'Wird gespeichert …';
      try {
        await SongLib.add(f, { title: $('song-title').value.trim(), artist: $('song-artist').value.trim(), link: $('song-link').value.trim(), credit: $('song-credit').value.trim() });
        msg.textContent = '✅ Gespeichert. Der Takt wird jetzt im Hintergrund erkannt – du kannst währenddessen weitermachen, auch spielen. Wenn es fertig ist, kommt ein kurzer Hinweis.';
        ['song-file', 'song-title', 'song-artist', 'song-link', 'song-credit'].forEach(id => { $(id).value = ''; });
        delete $('song-credit').dataset.touched;   // beim nächsten Lied wieder automatisch vorschlagen
        renderSongs();
      } catch (e) {
        msg.textContent = '❌ Die Datei konnte nicht gelesen oder gespeichert werden (' + e.message + ').';
      }
    });
    $('song-title').addEventListener('input', fillCredit);
    $('song-artist').addEventListener('input', fillCredit);
    $('song-link').addEventListener('input', fillCredit);
  }
  // ---------- Eigene Texte ----------
  function renderTexts() {
    const list = CustomTexts.list();
    const tierSel = t => `<label class="text-tier">Schwierigkeit: <select class="field" data-ttier="${t.id}">` +
      `<option value="0"${t.tier ? '' : ' selected'}>automatisch (${TEXT_TIERS[textTierAuto(t.text)]})</option>` +
      [1, 2, 3, 4].map(k => `<option value="${k}"${t.tier === k ? ' selected' : ''}>${TEXT_TIERS[k]}</option>`).join('') + '</select></label>';
    $('text-list').innerHTML = list.length ? list.map(t => `<li><div><b>✏️ ${escapeHTML(t.title)}</b>
      <small>${escapeHTML(t.text.slice(0, 140))}${t.text.length > 140 ? ' …' : ''} (${t.text.length} Zeichen)</small>${t.source ? `<small>📚 Quelle: ${escapeHTML(t.source)}</small>` : ''}${tierSel(t)}</div>
      <button class="btn small danger" data-tdel="${t.id}">Entfernen</button></li>`).join('') : '<li><small>Noch keine eigenen Texte.</small></li>';
    $('text-list').querySelectorAll('[data-ttier]').forEach(sel => sel.onchange = () => { CustomTexts.setTier(sel.dataset.ttier, +sel.value); renderTexts(); });
    $('text-list').querySelectorAll('[data-tdel]').forEach(b => b.onclick = () => {
      if (!confirm('Diesen Text entfernen?')) return;
      CustomTexts.remove(b.dataset.tdel);
      renderTexts();
    });
  }
  function initTexts() {
    const autoTier = () => {
      const body = CustomTexts.clean($('text-body').value);
      $('text-tier').options[0].textContent = body.length >= 80 ? `automatisch: ${TEXT_TIERS[textTierAuto(body)]}` : 'automatisch (wird berechnet)';
    };
    $('text-body').addEventListener('input', () => { const n = CustomTexts.clean($('text-body').value).length; $('text-count').textContent = n ? `· ${n} Zeichen${n < 80 ? ' (noch ' + (80 - n) + ')' : ' ✔'}` : ''; autoTier(); });
    // .txt-Datei laden (nur Text; UTF-8, sonst Windows-Zeichensatz)
    $('text-file-btn').addEventListener('click', () => $('text-file').click());
    $('text-file').addEventListener('change', async e => {
      const f = e.target.files[0]; e.target.value = '';
      if (!f) return;
      const msg = $('text-file-msg');
      if (!/\.txt$/i.test(f.name)) { msg.innerHTML = '<b style="color:var(--danger)">Bitte nur .txt-Dateien auswählen.</b>'; Sound.error(); return; }
      if (f.size > 200000) { msg.innerHTML = '<b style="color:var(--danger)">Die Datei ist zu groß (höchstens 200 KB).</b>'; return; }
      const buf = await f.arrayBuffer();
      let txt = new TextDecoder('utf-8').decode(buf);
      if (txt.includes('\uFFFD')) txt = new TextDecoder('windows-1252').decode(buf);
      txt = txt.replace(/^\uFEFF/, '');
      $('text-body').value = txt;
      $('text-body').dispatchEvent(new Event('input'));
      if (!$('text-title').value.trim()) $('text-title').focus();
      msg.textContent = `✅ „${f.name}“ geladen. Jetzt Überschrift (und Quelle) eintragen und speichern.`;
    });
    $('text-add').addEventListener('click', () => {
      const title = $('text-title').value.trim(), body = CustomTexts.clean($('text-body').value);
      const msg = $('text-msg');
      if (title.length < 3) { msg.textContent = '❌ Bitte eine Überschrift eintragen.'; Sound.error(); return; }
      if (body.length < 80) { msg.textContent = `❌ Der Text ist noch zu kurz (${body.length} von mindestens 80 Zeichen).`; Sound.error(); return; }
      const tier = +$('text-tier').value;
      CustomTexts.add(title, body, $('text-source').value.trim(), tier);
      $('text-title').value = ''; $('text-body').value = ''; $('text-source').value = ''; $('text-count').textContent = ''; $('text-tier').value = '0'; autoTier();
      msg.textContent = `✅ Gespeichert (${TEXT_TIERS[tier || textTierAuto(body)]}) – du findest den Text beim Tempo-Test unter „Eigene Texte“.`;
      renderTexts();
    });
  }

  // Vorschlag für die Quellenangabe im NCS-Format
  function fillCredit() {
    const c = $('song-credit');
    if (c.dataset.touched) return;
    const t = $('song-title').value.trim(), a = $('song-artist').value.trim(), l = $('song-link').value.trim();
    c.value = t && a ? `Music: ${t} by ${a}` + (/ncs|nocopyrightsounds/i.test(l) || /ncs/i.test(a) ? ' provided by NoCopyrightSounds' : '') + '.' + (l ? ` Watch: ${l}` : '') : '';
  }

  // Navigation oben: Während einer laufenden Runde erst pausieren und nachfragen
  // Spiel-Bildschirme und ihre Namen stehen in storage.js (MODES[…].screen / .the)
  function go(target) {
    const cur = App.current();
    if (target === cur || !GAME_SCREENS.includes(cur)) { App.show(target); return; }
    const p = document.querySelector(`[data-pause=${cur}]`);
    const hook = App.pauseHook(cur);
    if (hook && hook.leave && hook.leave()) return;   // laufende Prüfung: keine Pause, nur Abgeben
    if (p) p.click();   // Spiel anhalten wie mit dem Pause-Knopf
    if (hook) hook.pause();
    const name = (Object.values(MODES).find(m => m.screen === cur) || {}).the || 'das Spiel';
    App.modal(`<h2>⏸ Pause</h2><p>Möchtest du ${name} wirklich verlassen?</p>
      <p class="muted">Das Spiel ist angehalten. Wenn du es verlässt, wird die laufende Runde nicht gespeichert.</p>`,
      [{ label: '🚪 Ja, verlassen', cls: 'danger', fn: () => App.show(target) },
       { label: '▶ Nein, weiterspielen', cls: 'primary', esc: true, fn: () => { if (hook) hook.resume(); } }]);
  }

  // v20: Inhaltsverzeichnis der Einstellungen – springt zum Bereich und zeigt, wo man gerade ist
  function initToc() {
    const toc = $('set-toc');
    toc.querySelectorAll('a').forEach(a => a.addEventListener('click', e => {
      e.preventDefault();
      const t = document.querySelector(a.getAttribute('href'));
      if (t) t.scrollIntoView({ behavior: Settings.motionOff() ? 'auto' : 'smooth', block: 'start' });
    }));
    const secs = [...document.querySelectorAll('#screen-settings .set-sec')];
    const spy = () => {
      if (App.current() !== 'settings') return;
      let cur = secs[0];
      for (const s of secs) if (s.getBoundingClientRect().top < 160) cur = s;
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) cur = secs[secs.length - 1];
      toc.querySelectorAll('a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + cur.id));
    };
    addEventListener('scroll', spy, { passive: true });
    setTimeout(spy);
  }

  // v20: Vorschau-Fenster (aus dem Shop): gewünschte Seite zeigen, nichts ist anklickbar
  function showPreview() {
    const sc = PREVIEW.screen;
    if (sc === 'setup') Games.open(MODES[PREVIEW.game] ? PREVIEW.game : 'balloon');
    else if (['home', 'progress', 'achievements', 'profile', 'shop', 'settings', 'lesson-select'].includes(sc)) App.show(sc);
    App.setKeyHandler(null);
    const bb = $('backup-banner'); if (bb) bb.classList.add('hidden');
  }

  function init() {
    Store.onFail = () => Backup.storageFull();
    Backup.persist();
    Settings.applyTheme();
    document.querySelectorAll('[data-go]').forEach(btn => btn.addEventListener('click', e => { e.preventDefault(); go(btn.dataset.go); }));
    $('qs-streak-btn').addEventListener('click', () => Calendar.open());
    $('hero-import-btn').addEventListener('click', () => Account.pick());

    KeyColors.init();
    new ScreenKeyboard(document.getElementById('kc-kb'));
    Profile.init();
    Shop.init();
    App.refreshName = updateNameDisplay;
    updateNameDisplay();

    App.onEnter('home', renderHome);
    App.onEnter('progress', Progress.render);
    App.onEnter('achievements', Achievements.renderPage);
    App.onEnter('settings', () => { openPicker.packs = openPicker.theme = false; renderChoices(); renderSongs(); renderTexts(); Layout.renderSettings($('layout-settings')); NavBar.renderSettings($('nav-settings')); initBgSettings(); });
    initToc();
    initTexts();
    $('song-credit').addEventListener('input', e => { if (e.target.value.trim()) e.target.dataset.touched = '1'; else delete e.target.dataset.touched; });
    initSongs();
    SongLib.refresh();
    window.addEventListener('songlib-rated', () => renderSongs());
    Achievements.check();

    initSettings();
    Calibration.init();
    Games.init();
    Results.init();
    Progress.init();
    Lessons.init();
    Weak.init();
    Garage.init();
    Hangar.init();
    Nav.init();
    Layout.init();
    NavBar.init(); KbdHint.init(); FitText.init(); ProfileUX.init(); Tilt.init(); GameNav.init();
    renderHome();
    // v17: Einführung beim ersten Öffnen; Vorschau-Links ohne Code-Änderung:
    // index.html#willkommen (Einführung), #finale (Finale mit eigenen Werten), #finale-demo (Finale mit Beispielwerten)
    $('set-welcome').addEventListener('click', () => Welcome.open());
    $('set-tour').addEventListener('click', () => { App.show('home'); setTimeout(Nav.tour, 250); });
    const hash = location.hash;
    if (hash === '#finale' || hash === '#finale-demo') Finale.open({ preview: true, demo: hash === '#finale-demo' });
    else if (hash === '#willkommen') Welcome.open();
    else if (!PREVIEW) Welcome.maybeShow();
    if (PREVIEW) showPreview();
    window.addEventListener('hashchange', () => {
      if (location.hash === '#finale' || location.hash === '#finale-demo') Finale.open({ preview: true, demo: location.hash === '#finale-demo' });
      else if (location.hash === '#willkommen') Welcome.open();
    });
  }

  init();
})();
