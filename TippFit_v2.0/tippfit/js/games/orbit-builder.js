// =====================================================================
// v23: STRECKEN-BAUKASTEN für den Planeten-Tanz
// ---------------------------------------------------------------------
// Kästen aneinanderreihen: Jeder Kasten ist der Abstand bis zum nächsten
// Feld (¼ bis 1¾ Schläge) – daraus ergibt sich die Form des Weges von
// selbst. Dazu Sonderfelder (Wirbel, schneller, langsamer, Tausch).
// Strecken werden im Browser gespeichert (bis zu 1.024), wandern mit der
// Konto-Sicherung mit und lassen sich als Datei herunterladen und wieder
// einspielen (*.tippfit-strecke.json).
// =====================================================================

const OrbitBuilder = (() => {
  const FR = { 0.25: '¼', 0.5: '½', 0.75: '¾', 1: '1', 1.25: '1¼', 1.5: '1½', 1.75: '1¾' };
  const BLOCKS = [
    [1, '▬', 'geradeaus'], [0.5, '↱', 'enge Kurve'], [1.5, '↰', 'weite Kurve'],
    [0.25, '◿', 'schräg, sehr kurz'], [0.75, '◸', 'schräg, kurz'], [1.25, '◹', 'schräg, lang'], [1.75, '◺', 'schräg, sehr lang']
  ];
  const MODLIST = [['', '○', 'normal'], ['swirl', '↻', 'Wirbel'], ['fast', '🐇', 'schneller'], ['slow', '🐢', 'langsamer'], ['swap', '🔀', 'Tausch']];
  let tr = null, sel = -1, pending = '', raf = 0, listen = null;
  // Rückgängig: Stand vor jeder Änderung (die letzten 60)
  let undo = [];
  const mark = () => { undo.push(JSON.stringify({ steps: tr.steps, sel })); if (undo.length > 60) undo.shift(); };
  function back() {
    const x = undo.pop(); if (!x) return msg('Es gibt nichts mehr rückgängig zu machen.');
    const o = JSON.parse(x); tr.steps = o.steps; sel = Math.min(o.sel, tr.steps.length - 1); refresh(); msg('↩ Letzter Schritt rückgängig gemacht.');
  }
  const full = () => tr.steps.length >= Orbit.MAX_STEPS;
  const sayFull = () => msg(`Die Strecke ist voll: Mehr als ${Orbit.MAX_STEPS} Kästen gehen nicht. Lösche welche, um neue zu setzen.`, true);

  const fresh = () => ({ id: null, name: 'Meine Strecke', bpm: 90, style: 'sonne', w: 'jhj hjh', steps: [[1, ''], [1, ''], [0.5, ''], [1.5, ''], [1, ''], [1, ''], [0.5, ''], [1.5, '']] });

  function open(edit) {
    tr = edit ? JSON.parse(JSON.stringify(edit)) : (tr || fresh());
    sel = -1; pending = ''; undo = [];
    const O = Orbit;
    App.modal(`<h2>🧱 Strecken-Baukasten</h2>
      <p class="ob-lead">Reihe Kästen aneinander – jeder Kasten ist der Abstand bis zum nächsten Feld. Kurze Abstände werden zu engen Kurven, lange zu weiten. Daraus entsteht der Rhythmus.</p>
      <div class="ob-top">
        <label>Name <input class="field" id="ob-name" maxlength="40"></label>
        <label>Tempo <input type="range" id="ob-bpm" min="50" max="180" step="2"> <b id="ob-bpmv"></b></label>
        <label>Musik <select class="field" id="ob-style">${Object.entries(O.STYLES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
        <label>Griff-Muster <select class="field" id="ob-w">${Object.entries(O.PATTERNS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
      </div>
      <div class="ob-main">
        <div class="ob-view"><canvas id="ob-canvas"></canvas><span class="ob-info" id="ob-info"></span></div>
        <div class="ob-side">
          <div class="ob-h">➕ Kasten anhängen</div>
          <div class="ob-pal">${BLOCKS.map(([b, ic, t]) => `<button type="button" class="ob-block" data-b="${b}" title="${t}"><span>${ic}</span><b>${FR[b]}</b><small>${t}</small></button>`).join('')}</div>
          <div class="ob-h">✨ Sonderfeld <small id="ob-modhint">für den nächsten Kasten</small></div>
          <div class="ob-mods">${MODLIST.map(([m, ic, t]) => `<button type="button" class="ob-mod" data-m="${m}" style="--mc:${m ? O.MODS[m].col : '#94a3b8'}">${ic} ${t}</button>`).join('')}</div>
          <div class="ob-tools">
            <button type="button" class="btn small secondary" data-t="left" title="Ausgewählten Kasten nach links">◀</button>
            <button type="button" class="btn small secondary" data-t="right" title="Ausgewählten Kasten nach rechts">▶</button>
            <button type="button" class="btn small secondary" data-t="undo" title="Letzten Schritt rückgängig machen (Strg + Z)">↩ Rückgängig</button>
            <button type="button" class="btn small secondary" data-t="del">⌫ Löschen</button>
            <button type="button" class="btn small secondary" data-t="rep">⧉ Letzte 4 wiederholen</button>
            <button type="button" class="btn small secondary" data-t="clear">🗑 Alle</button>
            <button type="button" class="btn small secondary" data-t="listen">🔊 Anhören</button>
            <button type="button" class="btn small secondary" data-t="new">✨ Neue Strecke</button>
          </div>
        </div>
      </div>
      <div class="ob-strip" id="ob-strip" aria-label="Kästen der Strecke"></div>
      <details class="ob-saved"><summary>📂 Meine Strecken (<span id="ob-count"></span>) · Datei einspielen</summary>
        <ul id="ob-list"></ul>
        <button type="button" class="btn small secondary ob-file" id="ob-filebtn">⬆ Strecke aus Datei einspielen</button><input type="file" id="ob-file" accept=".json,application/json" hidden>
        <span class="hint">Dateien kommen aus „⬇ Herunterladen“ – so kannst du Strecken mit anderen tauschen.</span>
      </details>
      <p id="ob-msg" class="ob-msg"></p>`,
    [{ label: 'Schließen', esc: true }, { label: '⬇ Herunterladen' }, { label: '💾 Speichern' }, { label: '▶ Speichern & spielen', cls: 'primary' }], box => {
      box.classList.add('orb-builder');
      const q = s => box.querySelector(s);
      const acts = box.querySelectorAll('.actions .btn');
      acts[1].onclick = () => download();
      acts[2].onclick = () => { if (save()) msg('💾 Gespeichert – du findest die Strecke beim Start-Level unter „Eigene Strecken“.'); };
      acts[3].onclick = () => { if (!save()) return; App.closeModal(); const st = Store.get('setup_orbit', {}); st.level = 'own:' + tr.id; Store.set('setup_orbit', st); Games.open('orbit'); setTimeout(() => { const b = document.getElementById('setup-start'); if (b) b.click(); }, 50); };
      q('#ob-name').value = tr.name; q('#ob-bpm').value = tr.bpm; q('#ob-style').value = tr.style; q('#ob-w').value = tr.w;
      q('#ob-name').oninput = e => { tr.name = e.target.value; };
      q('#ob-bpm').oninput = e => { tr.bpm = +e.target.value; refresh(); };
      q('#ob-style').onchange = e => { tr.style = e.target.value; };
      q('#ob-w').onchange = e => { tr.w = e.target.value; refresh(); };
      box.querySelectorAll('.ob-block').forEach(b => b.onclick = () => add(+b.dataset.b));
      box.querySelectorAll('.ob-mod').forEach(b => b.onclick = () => setMod(b.dataset.m));
      box.querySelectorAll('[data-t]').forEach(b => b.onclick = () => tool(b.dataset.t));
      q('#ob-filebtn').onclick = () => q('#ob-file').click();
      q('#ob-file').onchange = e => { importFile(e.target.files[0]); e.target.value = ''; };
      box.onkeydown = e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && e.target.id !== 'ob-name') { e.preventDefault(); back(); } };
      App.onModalClose(() => { cancelAnimationFrame(raf); listen = null; box.onkeydown = null; });
      refresh(); list();
    });
  }

  function msg(t, bad) { const el = document.getElementById('ob-msg'); if (el) { el.innerHTML = t; el.classList.toggle('warn', !!bad); } }
  function add(b) {
    if (full()) return sayFull();
    mark();
    const st = [b, pending];
    if (sel >= 0) { tr.steps.splice(sel + 1, 0, st); sel++; } else tr.steps.push(st);
    pending = '';
    refresh();
    const strip = document.getElementById('ob-strip'); if (strip && sel < 0) strip.scrollLeft = strip.scrollWidth;
  }
  function setMod(m) {
    if (sel >= 0) { mark(); tr.steps[sel][1] = m; }
    else pending = m;
    refresh();
  }
  function tool(t) {
    const S = tr.steps;
    if (t === 'undo') return back();
    if (t === 'rep' && S.length + Math.min(4, S.length) > Orbit.MAX_STEPS) return sayFull();
    if ((t === 'del' || t === 'rep') && S.length || (t === 'left' && sel > 0) || (t === 'right' && sel >= 0 && sel < S.length - 1)) mark();
    if (t === 'del') { if (sel >= 0) { S.splice(sel, 1); sel = Math.min(sel, S.length - 1); } else S.pop(); }
    if (t === 'left' && sel > 0) { [S[sel - 1], S[sel]] = [S[sel], S[sel - 1]]; sel--; }
    if (t === 'right' && sel >= 0 && sel < S.length - 1) { [S[sel + 1], S[sel]] = [S[sel], S[sel + 1]]; sel++; }
    if (t === 'rep') S.push(...S.slice(-4).map(x => x.slice()));
    if (t === 'clear') { if (!S.length) return; mark(); S.length = 0; sel = -1; }
    if (t === 'listen') return play();
    if (t === 'new') { tr = fresh(); sel = -1; undo = []; fill(); msg('✨ Neue Strecke angefangen.'); }
    refresh();
  }
  function fill() {
    const box = document.getElementById('modal-box');
    box.querySelector('#ob-name').value = tr.name; box.querySelector('#ob-bpm').value = tr.bpm; box.querySelector('#ob-style').value = tr.style; box.querySelector('#ob-w').value = tr.w;
    refresh();
  }
  function level() { return Orbit.trackLevel(Object.assign({}, tr, { id: tr.id || 'neu' })); }

  function refresh() {
    const box = document.getElementById('modal-box');
    if (!box || !box.classList.contains('orb-builder')) return;
    box.querySelector('#ob-bpmv').textContent = tr.bpm + ' BPM';
    box.querySelectorAll('.ob-mod').forEach(b => b.classList.toggle('on', (sel >= 0 ? (tr.steps[sel] || [])[1] || '' : pending) === b.dataset.m));
    box.querySelector('#ob-modhint').textContent = sel >= 0 ? `für Kasten ${sel + 1}` : 'für den nächsten Kasten';
    const strip = box.querySelector('#ob-strip');
    strip.innerHTML = tr.steps.map(([b, m], i) => `<button type="button" class="ob-chip${i === sel ? ' sel' : ''}" data-i="${i}" style="--w:${b}${m ? ';--mc:' + Orbit.MODS[m].col : ''}"><b>${FR[b]}</b>${m ? `<i>${Orbit.MODS[m].icon}</i>` : ''}<small>${i + 1}</small></button>`).join('') +
      (tr.steps.length ? '' : '<span class="hint">Noch leer – klick rechts auf einen Kasten.</span>');
    strip.querySelectorAll('.ob-chip').forEach(c => c.onclick = () => { const i = +c.dataset.i; sel = sel === i ? -1 : i; refresh(); });
    const secs = tr.steps.reduce((a, s) => a + s[0], 0) * 60 / tr.bpm;
    box.querySelector('#ob-info').textContent = `${tr.steps.length} von ${Orbit.MAX_STEPS} Kästen · ca. ${Math.round(secs)} s`;
    const n = Orbit.MAX_STEPS - tr.steps.length; box.querySelector('#ob-info').classList.toggle('low', n < 20);
    box.querySelectorAll('.ob-block').forEach(b => { b.disabled = n <= 0; });
    box.querySelector('[data-t=undo]').disabled = !undo.length;
    draw();
  }

  // Vorschau: ganze Strecke einpassen
  function draw(hl) {
    const cv = document.getElementById('ob-canvas');
    if (!cv) return;
    const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    if (!r.width) return;
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const w = r.width, h = r.height;
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0b0a24'); g.addColorStop(1, '#1a1240'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    if (tr.steps.length < 1) return;
    const tiles = Orbit.build(level(), Store.get('setup_orbit', {}));
    const xs = tiles.map(t => t.x), ys = tiles.map(t => t.y);
    const x0 = Math.min(...xs) - 0.8, x1 = Math.max(...xs) + 0.8, y0 = Math.min(...ys) - 0.8, y1 = Math.max(...ys) + 0.8;
    const U = Math.min(60, w / (x1 - x0), h / (y1 - y0));
    const ox = (w - (x1 - x0) * U) / 2 - x0 * U, oy = (h - (y1 - y0) * U) / 2 - y0 * U;
    c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = 'rgba(143,162,255,.28)'; c.lineWidth = U * 0.45;
    c.beginPath(); tiles.forEach((t, i) => i ? c.lineTo(ox + t.x * U, oy + t.y * U) : c.moveTo(ox + t.x * U, oy + t.y * U)); c.stroke();
    tiles.forEach((t, i) => {
      const X = ox + t.x * U, Y = oy + t.y * U, sz = U * t.size * 0.95, M = t.mod && Orbit.MODS[t.mod];
      const isSel = sel >= 0 && i === sel + 1;
      c.save(); c.translate(X, Y); c.rotate((t.inDir % 90) * Math.PI / 180);
      c.fillStyle = M ? M.col : (i === 0 ? '#ff5d73' : '#2a2f5a'); c.strokeStyle = isSel ? '#ffffff' : M ? M.col : '#8fa2ff'; c.lineWidth = isSel ? 3 : 1.5;
      Orbit.roundRect(c, -sz / 2, -sz / 2, sz, sz, sz * 0.18); c.fill(); c.stroke(); c.restore();
      if (hl === i) { c.fillStyle = '#4cc9f0'; c.beginPath(); c.arc(X, Y, U * 0.25, 0, Math.PI * 2); c.fill(); }
      if (t.key && U > 16) { c.fillStyle = '#fff'; c.font = `700 ${Math.round(U * 0.38)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t.key, X, Y + 1); }
      if (t.end) { c.strokeStyle = '#ffd166'; c.lineWidth = 2; c.beginPath(); c.arc(X, Y, sz * 0.4, 0, Math.PI * 2); c.stroke(); }
    });
  }

  // Probehören: Klick auf jedem Feld, ein Punkt läuft mit
  function play() {
    const ac = Sound.audio(); if (!ac) return;
    cancelAnimationFrame(raf);
    const tiles = Orbit.build(level(), Store.get('setup_orbit', {}));
    const t0 = ac.currentTime + 0.3, d0 = tiles[0].d;
    for (let i = 0; i < 4; i++) Sound.tone({ freq: i ? 990 : 1320, dur: 0.05, type: 'square', vol: 0.05, at: t0 + i * d0 });
    const start = t0 + 4 * d0;
    tiles.forEach((t, i) => { if (i) Sound.tone({ freq: t.mod ? 1568 : 1047, dur: 0.12, type: 'triangle', vol: 0.12, at: start + t.T }); });
    listen = { start, tiles };
    const step = () => {
      if (!listen) return;
      const now = ac.currentTime - listen.start;
      let k = 0; while (k + 1 < tiles.length && tiles[k + 1].T <= now) k++;
      draw(now < 0 ? 0 : k);
      if (now < tiles[tiles.length - 1].T + 0.5) raf = requestAnimationFrame(step); else { listen = null; draw(); }
    };
    raf = requestAnimationFrame(step);
  }

  function save() {
    tr.name = (tr.name || '').trim() || 'Meine Strecke';
    try { const clean = Orbit.cleanTrack(tr); if (!Orbit.saveTrack(clean)) { makeRoom(clean); return false; } tr.id = clean.id; list(); return true; }
    catch (e) { msg('⚠️ ' + e.message, true); return false; }
  }
  function download() {
    let clean;
    try { clean = Orbit.cleanTrack(tr); } catch (e) { msg('⚠️ ' + e.message, true); return; }
    const out = { tippfit: 'planeten-strecke', version: 1, name: clean.name, bpm: clean.bpm, style: clean.style, w: clean.w, steps: clean.steps };
    const blob = new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (clean.name.replace(/[^\wäöüÄÖÜß-]+/g, '_') || 'strecke') + '.tippfit-strecke.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    msg('⬇ Datei gespeichert. Mit „⬆ Strecke aus Datei einspielen“ kommt sie wieder rein – auch auf einem anderen Gerät.');
  }
  function importFile(f) {
    if (!f) return;
    if (f.size > 200000) { msg('⚠️ Die Datei ist zu groß für eine Strecke.', true); return; }
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const o = JSON.parse(rd.result);
        const clean = Orbit.cleanTrack(Object.assign({}, o, { id: null }));
        if (!Orbit.saveTrack(clean)) { makeRoom(clean); return; }
        tr = JSON.parse(JSON.stringify(clean)); sel = -1; undo = [];
        fill(); list();
        msg(`⬆ „${escapeHTML(tr.name)}“ eingespielt und gespeichert (${tr.steps.length} Felder).`);
      } catch (e) { msg('⚠️ Diese Datei ist keine gültige Strecke: ' + escapeHTML(e.message), true); }
    };
    rd.readAsText(f);
  }
  // Alle Plätze belegt: eine Strecke aussuchen, die gelöscht wird
  function makeRoom(clean) {
    const box = document.getElementById('modal-box'), L = Orbit.tracks();
    let el = box.querySelector('.ob-room'); if (el) el.remove();
    el = document.createElement('div'); el.className = 'ob-room'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Platz schaffen');
    el.innerHTML = `<p><b>Alle ${MAX_TRACKS.toLocaleString('de-DE')} Plätze sind belegt.</b> Welche Strecke soll für „${escapeHTML(clean.name)}“ gelöscht werden?</p>
      <select class="field" aria-label="Strecke, die gelöscht wird">${L.map(t => `<option value="${t.id}">${escapeHTML(t.name)} (${t.steps.length} Felder · ${t.bpm} BPM)</option>`).join('')}</select>
      <button type="button" class="btn small danger" data-r="ok">🗑 Löschen und neue speichern</button> <button type="button" class="btn small secondary" data-r="no">Abbrechen</button>`;
    box.querySelector('#ob-msg').after(el);
    const S = el.querySelector('select'); S.value = L[L.length - 1].id; S.focus();
    el.querySelector('[data-r=no]').onclick = () => el.remove();
    el.querySelector('[data-r=ok]').onclick = () => { Orbit.deleteTrack(S.value); el.remove(); if (Orbit.saveTrack(clean)) { tr = JSON.parse(JSON.stringify(clean)); sel = -1; undo = []; fill(); list(); msg(`💾 „${escapeHTML(clean.name)}“ gespeichert.`); } };
  }
  function list() {
    const ul = document.getElementById('ob-list');
    if (!ul) return;
    const L = Orbit.tracks();
    document.getElementById('ob-count').textContent = `${L.length} von ${MAX_TRACKS.toLocaleString('de-DE')}`;
    ul.innerHTML = L.length ? L.map(t => `<li><span><b>${escapeHTML(t.name)}</b> <small>${t.steps.length} Felder · ${t.bpm} BPM</small></span>
      <span><button type="button" class="btn small secondary" data-e="${t.id}">✏️ Bearbeiten</button>
      <button type="button" class="btn small secondary" data-x="${t.id}" title="Löschen">🗑</button></span></li>`).join('') : '<li class="hint">Noch keine Strecke gespeichert.</li>';
    ul.querySelectorAll('[data-e]').forEach(b => b.onclick = () => {
      tr = JSON.parse(JSON.stringify(L.find(t => t.id === b.dataset.e))); sel = -1; undo = [];
      fill(); msg(`✏️ „${escapeHTML(tr.name)}“ geladen.`);
    });
    ul.querySelectorAll('[data-x]').forEach(b => b.onclick = () => {
      const t = L.find(x => x.id === b.dataset.x);
      if (!confirm(`„${t.name}“ wirklich löschen?`)) return;
      Orbit.deleteTrack(t.id); if (tr.id === t.id) tr.id = null; list();
    });
  }
  // Neue Strecke anfangen (aus der Liste heraus)
  return { open, fresh: () => { tr = fresh(); } };
})();
