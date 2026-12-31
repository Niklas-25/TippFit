// v2.5: Vorhören – spielt eine Stelle aus dem Lied, an der etwas passiert (der „Drop“),
// und zeigt dazu die Steine, wie sie bei Takt-Tasten fallen würden. Nur zum Anschauen: nichts zum Drücken.
const SongPreview = (() => {
  const LEN = 12, TRAVEL = 1.6, LANES = ['a', 's', 'd', 'f', 'j', 'k', 'l', 'ö'];
  let cur = null;

  function stop() {
    if (!cur) return;
    const c = cur; cur = null;
    cancelAnimationFrame(c.raf);
    try { const t = Sound.now(); c.gain.gain.setTargetAtTime(0, t, 0.08); c.src.stop(t + 0.4); } catch (e) {}
    setTimeout(() => { try { c.gain.disconnect(); } catch (e) {} }, 600);
  }

  async function open(id) {
    stop();
    const m = SongLib.get(id);
    if (!m || m.missing) return;
    const engine = SongLib.engineFor(m, 'rhythm');
    App.modal(`<h2>🎧 Vorhören: ${escapeHTML(m.title || 'Eigenes Lied')}</h2>
      <p class="hint">Eine Stelle, an der in der Musik viel passiert – mit den Steinen von Takt-Tasten (${escapeHTML(SongLib.engineName(engine))}, mittlere Stufe). Nur zum Anschauen, hier musst du nichts drücken.</p>
      <canvas id="sp-cv" class="sp-cv" aria-hidden="true"></canvas>
      <p id="sp-msg" class="sp-msg" role="status">Lied wird geladen …</p>`,
      [{ label: '✖ Schließen', esc: true }], () => {});
    App.onModalClose(stop);
    const tok = {}; cur = { tok, raf: 0, gain: null, src: null };
    const say = t => { const el = document.getElementById('sp-msg'); if (el) el.textContent = t; };
    try {
      const buf = await SongLib.loadBuffer(id);
      if (!cur || cur.tok !== tok) return;
      say('Takt wird erkannt …');
      const an = await SongLib.analyze(id, buf, { engine, game: 'rhythm', progress: p => say(`Takt wird erkannt … ${Math.round(p * 100)} %`) });
      if (!cur || cur.tok !== tok) return;
      const { a, b } = SongLib.dropAt(an, buf.duration, LEN);
      const ev = SongLib.events(an, 5, buf.duration, { render: engine }).filter(o => o.t >= a - TRAVEL && o.t < b);
      const zs = ev.map(o => o.z).sort((x, y) => x - y), n = 4;
      const notes = ev.map(o => ({ t: o.t, lane: Math.min(n - 1, Math.floor(zs.indexOf(o.z) / Math.max(1, zs.length) * n)), pair: !!o.pair }));
      const ac = Sound.audio();
      if (!ac) { say('Dein Browser kann hier keine Musik abspielen.'); return; }
      const gain = ac.createGain(); gain.connect(Sound.songChannel());
      const src = ac.createBufferSource(); src.buffer = buf; src.connect(gain);
      const A = Sound.now() + 0.25;
      gain.gain.setValueAtTime(0, A); gain.gain.linearRampToValueAtTime(1, A + 0.5);
      gain.gain.setValueAtTime(1, A + LEN - 1.2); gain.gain.linearRampToValueAtTime(0, A + LEN);
      src.start(A, a, LEN);
      Object.assign(cur, { gain, src });
      const mm = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
      say(`▶ Läuft: ${mm(a)} bis ${mm(b)} · ${notes.filter(x => x.t >= a).length} Steine in ${LEN} Sekunden`);
      const cv = document.getElementById('sp-cv');
      const draw = () => {
        if (!cur || cur.tok !== tok || !cv.isConnected) return;
        const now = Sound.now() - A + a;   // Liedzeit
        const dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
        if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
        const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
        const css = getComputedStyle(document.documentElement);
        const fg = css.getPropertyValue('--text').trim() || '#1b2433', acc = css.getPropertyValue('--primary').trim() || '#5b6cff';
        c.clearRect(0, 0, W, H);
        const lw = Math.min(90, W / n), x0 = (W - lw * n) / 2, hitY = H - 34;
        c.globalAlpha = 0.12; c.fillStyle = fg;
        for (let i = 0; i < n; i++) if (i % 2 === 0) c.fillRect(x0 + i * lw, 0, lw, H);
        c.globalAlpha = 0.6; c.fillRect(x0, hitY, lw * n, 3); c.globalAlpha = 1;
        c.font = '700 15px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        for (let i = 0; i < n; i++) { c.fillStyle = fg; c.fillText(LANES[[2, 3, 4, 5][i]], x0 + (i + 0.5) * lw, H - 14); }
        for (const o of notes) {
          const dt = o.t - now; if (dt < -0.25 || dt > TRAVEL) continue;
          const y = hitY - (dt / TRAVEL) * (hitY - 10);
          c.globalAlpha = dt < 0 ? Math.max(0, 1 + dt * 4) : 1;
          c.fillStyle = o.pair ? '#f5a524' : acc;
          const r = 8, x = x0 + o.lane * lw + 6, w = lw - 12, h = 22, yy = y - h / 2;
          c.beginPath(); c.moveTo(x + r, yy); c.arcTo(x + w, yy, x + w, yy + h, r); c.arcTo(x + w, yy + h, x, yy + h, r); c.arcTo(x, yy + h, x, yy, r); c.arcTo(x, yy, x + w, yy, r); c.fill();
        }
        c.globalAlpha = 1;
        // Fortschritt
        const p = Math.max(0, Math.min(1, (now - a) / LEN));
        c.fillStyle = acc; c.fillRect(0, 0, W * p, 4);
        if (now < b + 0.2) cur.raf = requestAnimationFrame(draw);
        else say('✔ Vorschau zu Ende. Im Spiel geht es mit dem ganzen Lied los.');
      };
      cur.raf = requestAnimationFrame(draw);
    } catch (e) {
      say('Das hat nicht geklappt: ' + (e && e.message || 'Lied konnte nicht geladen werden.'));
    }
  }
  return { open, stop };
})();
