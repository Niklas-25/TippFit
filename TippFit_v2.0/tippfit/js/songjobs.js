// =====================================================================
// v2.4: Takt-Erkennung im Hintergrund – Anzeige
//  • Solange ein Lied untersucht wird, steht unten am Rand ein kleiner Fortschrittsbalken
//    (nicht in den Einstellungen – dort steht der Fortschritt direkt beim Lied).
//  • Ist es fertig, kommt ein kleiner Hinweis. Während eines Spiels wartet der Hinweis,
//    bis man wieder im Menü ist – er stört also nie beim Tippen.
// =====================================================================

(() => {
  const GAMES = ['balloon', 'reaction', 'rhythm', 'speed', 'lesson', 'race', 'words', 'orbit', 'flight', 'story', 'results'];
  const pending = [];
  let pill = null, toast = null;
  const inGame = () => GAMES.includes(document.body.dataset.screen);

  function ensurePill() {
    if (pill) return pill;
    pill = document.createElement('div');
    pill.id = 'song-job';
    pill.className = 'song-job hidden';
    pill.innerHTML = '<span class="sj-txt" aria-hidden="true"></span><span class="sj-bar" aria-hidden="true"><i></i></span><span class="sr-only" role="status"></span>';
    pill.title = 'Zu den eigenen Liedern';
    pill.tabIndex = 0;
    const go = () => { if (!inGame()) { App.show('settings'); setTimeout(() => { const el = document.getElementById('set-songs'); if (el) el.scrollIntoView({ block: 'start' }); }, 60); } };
    pill.addEventListener('click', go);
    pill.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    document.body.appendChild(pill);
    return pill;
  }
  let lastAnnounced = -1;
  function renderPill() {
    const job = SongLib.job, el = ensurePill();
    const show = !!job && document.body.dataset.screen !== 'settings';
    el.classList.toggle('hidden', !show);
    if (!job) { lastAnnounced = -1; return; }
    const pct = Math.round(job.p * 100), more = SongLib.queued.length;
    el.querySelector('i').style.width = pct + '%';
    el.querySelector('.sj-txt').textContent = `🎵 Takt-Erkennung: ${job.title} · ${pct} %${more ? ` (+${more})` : ''}`;
    // Vorleseprogramme: nur in 25-%-Schritten ansagen, nicht bei jedem Prozent
    const step = Math.floor(pct / 25);
    if (step !== lastAnnounced) { lastAnnounced = step; el.querySelector('.sr-only').textContent = `Takt-Erkennung für ${job.title}: ${step * 25} Prozent`; }
  }

  function showToast(item) {
    if (toast) toast.remove();
    toast = document.createElement('div');
    toast.className = 'bg-toast song-toast';
    toast.setAttribute('role', 'status');
    const m = item.meta, t = SongLib.tier(m, 'rhythm'), r = SongLib.rate(m, 'rhythm') || SongLib.rate(m, 'orbit') || {};
    toast.innerHTML = item.error
      ? `<b>⚠️ „${escapeHTML(m.title || 'Eigenes Lied')}“ konnte nicht untersucht werden</b><span>${escapeHTML(item.error)}</span><div><button class="btn small" data-a="ok">OK</button></div>`
      : `<b>✅ „${escapeHTML(m.title || 'Eigenes Lied')}“ ist bereit</b><span>Takt erkannt${r.bpm ? `: ${r.bpm} BPM` : ''}${t ? ` · ${tierBadge(t)}` : ''}. ${m.use && m.use.rhythm === false ? '' : 'Du findest es bei Takt-Tasten'}${m.use && m.use.orbit === false ? '' : (m.use && m.use.rhythm === false ? 'Du findest es' : ' und') + ' im Planeten-Tanz (ganz unten)'}.</span>
         <div>${m.use && m.use.rhythm === false ? '' : '<button class="btn small primary" data-a="rhythm">🎵 Takt-Tasten</button>'}<button class="btn small secondary" data-a="ok">OK</button></div>`;
    document.body.appendChild(toast);
    toast.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'rhythm' && typeof Games !== 'undefined') { const g = document.querySelector('[data-setup="rhythm"]'); if (g) g.click(); }
      closeToast();
    });
    const tt = toast; setTimeout(() => { if (toast === tt) closeToast(); }, 15000);
  }
  function closeToast() { if (toast) { toast.remove(); toast = null; } flush(); }
  function flush() {
    if (toast || inGame() || !pending.length || (App.isModalOpen && App.isModalOpen())) return;
    showToast(pending.shift());
  }

  window.addEventListener('songlib-progress', renderPill);
  window.addEventListener('songlib-done', e => { pending.push(e.detail); flush(); });
  // Bildschirm gewechselt (z. B. vom Spiel zurück ins Menü) → Anzeige anpassen, wartende Hinweise zeigen
  // Im Spiel stört der Hinweis – dann schließen (der Inhalt stand ja schon da)
  new MutationObserver(() => { renderPill(); if (toast && inGame()) { toast.remove(); toast = null; } flush(); }).observe(document.body, { attributes: true, attributeFilter: ['data-screen'] });
  // nach dem Schließen eines Fensters: kurz später noch einmal schauen (günstig, nur wenn etwas wartet)
  setInterval(() => { if (pending.length) flush(); }, 2000);
})();
