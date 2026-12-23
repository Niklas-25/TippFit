// =====================================================================
// TON-ABGLEICH: misst, wie spät der Ton aus dem Lautsprecher kommt,
// und verschiebt die Steine bei Takt-Tasten entsprechend.
// =====================================================================

const Calibration = (() => {
  const $ = id => document.getElementById(id);
  const GAP = 0.75, COUNT = 10;
  let running = null, endTimer = null;

  function show() {
    const v = Settings.get().latency || 0;
    $('set-latency').value = v;
    $('set-latency-v').textContent = (v > 0 ? '+' : '') + v + ' ms';
  }
  function setLatency(v) { Settings.set({ latency: Math.round(v) }); show(); }

  // Klicks planen; flash = Punkt blinkt (mit eingestellter Verzögerung)
  let flashTimers = [];
  function stopAll() {
    flashTimers.forEach(clearTimeout); flashTimers = [];
    if (Sound.soloTag() === 'calib') Sound.stopSolo();
    $('calib-check').textContent = '🔁 Prüfen';
    $('calib-dot').classList.remove('on');
  }
  function clicks(withFlash) {
    const ac = Sound.audio();
    if (!ac) return null;
    stopAll();
    const so = Sound.startSolo('calib');
    so.onStop = () => { flashTimers.forEach(clearTimeout); flashTimers = []; $('calib-check').textContent = '🔁 Prüfen'; };
    const t0 = ac.currentTime + 0.8;
    const times = [];
    for (let i = 0; i < COUNT; i++) {
      const t = t0 + i * GAP;
      times.push(t);
      Sound.tone({ freq: i % 4 === 0 ? 1320 : 990, dur: 0.05, type: 'square', vol: 0.25, at: t, dest: so.bus });
      if (withFlash) {
        const lat = (Settings.get().latency || 0) / 1000;
        flashTimers.push(setTimeout(() => { $('calib-dot').classList.add('on'); setTimeout(() => $('calib-dot').classList.remove('on'), 110); },
          (t - ac.currentTime + lat) * 1000));
      }
    }
    flashTimers.push(setTimeout(() => { if (Sound.soloTag() === 'calib') Sound.stopSolo(); }, (times[times.length - 1] - ac.currentTime + 0.8) * 1000));
    return times;
  }

  function start() {
    if (running) return;
    if (typeof CalibPro !== 'undefined') CalibPro.stop();
    stopAll();
    const times = clicks(false);
    if (!times) return;
    const presses = [];
    running = { times, presses };
    $('calib-msg').textContent = '🎧 Hör genau hin und drück bei jedem Klick die Leertaste …';
    App.setKeyHandler(key => {
      if (key !== ' ') return;
      const t = Sound.now();
      presses.push(t);
      $('calib-dot').classList.add('on'); setTimeout(() => $('calib-dot').classList.remove('on'), 90);
    });
    clearTimeout(endTimer);   // Reste eines abgebrochenen Durchgangs dürfen den neuen nicht beenden
    endTimer = setTimeout(finish, (times[times.length - 1] - Sound.now() + 0.6) * 1000);
  }

  function finish() {
    if (!running) return;
    const { times, presses } = running;
    running = null;
    App.setKeyHandler(null);
    // zu jedem Klick (außer den ersten zwei zum Einfinden) den nächsten Tastendruck suchen
    const diffs = [];
    times.slice(2).forEach(t => {
      let best = null;
      for (const p of presses) if (Math.abs(p - t) < GAP / 2 && (best === null || Math.abs(p - t) < Math.abs(best - t))) best = p;
      if (best !== null) diffs.push((best - t) * 1000);
    });
    if (diffs.length < 4) { $('calib-msg').textContent = '❌ Zu wenige Tastendrücke erkannt. Bitte noch einmal versuchen.'; return; }
    diffs.sort((a, b) => a - b);
    const median = diffs[Math.floor(diffs.length / 2)];
    setLatency(Math.max(-150, Math.min(400, median)));
    $('calib-msg').textContent = `✅ Gemessen: ${Math.round(median)} ms. Eingestellt! Mit „Prüfen“ kannst du es kontrollieren.`;
  }

  function init() {
    show();
    $('set-latency').addEventListener('input', e => setLatency(+e.target.value));
    $('calib-start').addEventListener('click', start);
    $('calib-check').addEventListener('click', () => {
      if (Sound.soloTag() === 'calib' && !running) { stopAll(); $('calib-msg').textContent = 'Prüfung gestoppt.'; return; }
      if (running) { running = null; App.setKeyHandler(null); }
      if (typeof CalibPro !== 'undefined') CalibPro.stop();
      clicks(true);
      $('calib-check').textContent = '⏹ Prüfen stoppen';
      $('calib-msg').textContent = 'Passen Blinken und Klick zusammen? Sonst den Regler verschieben. Nochmal klicken = stoppen.';
    });
    $('calib-reset').addEventListener('click', () => { setLatency(0); $('calib-msg').textContent = 'Verzögerung auf 0 ms gesetzt.'; });
    App.onLeave('settings', () => { if (running) { running = null; App.setKeyHandler(null); } stopAll(); Sound.stopSolo(); });
    if (typeof CalibPro !== 'undefined') CalibPro.init();
  }
  function stop() { if (running) { running = null; App.setKeyHandler(null); } stopAll(); }
  return { init, show, setLatency, stop };
})();

// =====================================================================
// PROFI-ABGLEICH: Dauer-Metronom, jeder Leertasten-Druck wird als Strich
// auf einer Treffer-Leiste (±200 ms) gezeigt. Vorschlag = getrimmter
// Mittelwert der letzten 40 Drücke. Dazu ein Sicht-Test mit fallenden
// Steinen, bei dem man mit ←/→ auf die Millisekunde nachstellen kann.
// =====================================================================

const CalibPro = (() => {
  const $ = id => document.getElementById(id);
  const RANGE = 200, KEEP = 40, FALL = 1.2;
  let st = null;          // { mode, bpm, beat0, next, taps:[], timer, raf }

  const lat = () => (Settings.get().latency || 0);
  const period = () => 60 / st.bpm;
  function bpm() { const r = document.querySelector('input[name="cpro-bpm"]:checked'); return r ? +r.value : 120; }

  // Getrimmter Mittelwert: obere und untere 10 % (mind. je 1 ab 10 Werten) weglassen
  function stats(arr) {
    if (!arr.length) return null;
    const s = arr.slice().sort((a, b) => a - b);
    const cut = s.length >= 10 ? Math.max(1, Math.floor(s.length * 0.1)) : 0;
    const m = s.slice(cut, s.length - cut);
    const mean = m.reduce((a, b) => a + b, 0) / m.length;
    const sd = Math.sqrt(m.reduce((a, b) => a + (b - mean) ** 2, 0) / m.length);
    return { mean, sd, n: arr.length };
  }

  function schedule() {
    if (!st) return;
    const ac = Sound.audio(); if (!ac) return;
    while (st.next < ac.currentTime + 0.3) {
      const i = Math.round((st.next - st.beat0) / period());
      Sound.tone({ freq: i % 4 === 0 ? 1568 : 1046.5, dur: 0.04, type: 'square', vol: 0.22, at: st.next, attack: 0.001, dest: st.so.bus });
      st.next += period();
    }
  }

  function start(mode) {
    stop(true);
    const ac = Sound.audio(); if (!ac) { $('cpro-stats').textContent = '❌ Ton kann nicht abgespielt werden.'; return; }
    if (typeof Calibration !== 'undefined' && Calibration.stop) Calibration.stop();
    const so = Sound.startSolo('calibpro');
    st = { mode, bpm: bpm(), so, taps: [], beat0: ac.currentTime + 0.6 };
    st.next = st.beat0;
    so.onStop = () => { if (st && st.so === so) stop(true); };
    st.timer = setInterval(schedule, 40); schedule();
    const h = (key, e) => {
      if (!st) return;
      if (key === ' ') tap();
      else if (key === 'Escape') stop();
      else if (key === 'ArrowLeft' || key === 'ArrowRight') {
        const d = (key === 'ArrowLeft' ? -1 : 1) * (e && e.shiftKey ? 5 : 1);
        Calibration.setLatency(Math.max(-150, Math.min(400, lat() + d)));
        paintStats();
      }
    };
    h.nav = true;
    App.setKeyHandler(h);
    $('cpro-tap').textContent = mode === 'tap' ? '⏹ Stopp' : '🥁 Klopf-Test';
    $('cpro-visual').textContent = mode === 'visual' ? '⏹ Stopp' : '👀 Sicht-Test';
    $('cpro-hint').textContent = mode === 'tap'
      ? 'Drück bei jedem Klick die Leertaste – ganz locker, mindestens 20-mal. Esc beendet.'
      : 'Lande die Steine genau auf dem Klick? Mit ← / → um 1 ms verschieben (mit Umschalt um 5 ms). Leertaste misst zusätzlich.';
    paintStats();
    const loop = () => { if (!st) return; draw(); st.raf = requestAnimationFrame(loop); };
    loop();
  }

  function stop(silent) {
    if (!st) return;
    const s = st; st = null;
    clearInterval(s.timer); cancelAnimationFrame(s.raf);
    if (Sound.soloTag() === 'calibpro') Sound.stopSolo();
    App.setKeyHandler(null);
    $('cpro-tap').textContent = '🥁 Klopf-Test';
    $('cpro-visual').textContent = '👀 Sicht-Test';
    last = s;
    if (!silent) { paintStats(); draw(); }
  }
  let last = null;

  function tap() {
    const t = Sound.now(), p = period();
    if (t < st.beat0 - p / 2) return;
    const k = Math.round((t - st.beat0) / p);
    const raw = (t - (st.beat0 + k * p)) * 1000;        // ms nach dem Klick (aus Sicht des Rechners)
    if (Math.abs(raw) > p * 1000 * 0.45) return;
    st.taps.push({ raw, at: performance.now() });
    if (st.taps.length > 200) st.taps.shift();
    paintStats();
  }

  function cur() { return st || last; }
  function suggestion() {
    const s = cur(); if (!s) return null;
    return stats(s.taps.slice(-KEEP).map(x => x.raw));
  }

  function paintStats() {
    const r = suggestion(), L = lat();
    const box = $('cpro-stats');
    if (!r) { box.innerHTML = `Eingestellt: <b>${L > 0 ? '+' : ''}${L} ms</b> · noch keine Drücke`; $('cpro-apply').disabled = true; return; }
    const sug = Math.round(Math.max(-150, Math.min(400, r.mean)));
    const q = r.sd < 15 ? '🎯 sehr gleichmäßig' : r.sd < 30 ? '👍 gleichmäßig' : r.sd < 50 ? '🙂 etwas unruhig' : '⚠️ sehr unruhig – nochmal in Ruhe';
    box.innerHTML = `Drücke: <b>${r.n}</b>${r.n < 20 ? ' (mind. 20 empfohlen)' : ''} · Streuung: <b>±${Math.round(r.sd)} ms</b> ${q}<br>` +
      `Eingestellt: <b>${L > 0 ? '+' : ''}${L} ms</b> · Vorschlag: <b class="cpro-ok">${sug > 0 ? '+' : ''}${sug} ms</b>`;
    $('cpro-apply').disabled = r.n < 8;
  }

  function draw() {
    const cv = $('cpro-cv'); if (!cv) return;
    const dpr = window.devicePixelRatio || 1;
    const W = cv.clientWidth, H = cv.clientHeight;
    if (!W) return;
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const css = getComputedStyle(document.documentElement);
    const C = n => css.getPropertyValue(n).trim() || '#888';
    const txt = C('--text'), mut = C('--muted'), pri = C('--primary'), ok = '#2fbf71';
    ctx.clearRect(0, 0, W, H);
    ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'center';
    const s = cur(), L = lat();

    // --- Treffer-Leiste unten ---
    const bx = 20, bw = W - 40, by = H - 46, bh = 18;
    const X = ms => bx + bw / 2 + Math.max(-1, Math.min(1, ms / RANGE)) * bw / 2;
    [[200, 'rgba(220,60,60,.25)'], [100, 'rgba(230,180,40,.3)'], [40, 'rgba(60,190,110,.35)']].forEach(([r, col]) => {
      ctx.fillStyle = col; ctx.fillRect(X(-r), by, X(r) - X(-r), bh);
    });
    ctx.fillStyle = txt; ctx.fillRect(X(0) - 1, by - 6, 2, bh + 12);
    ctx.fillStyle = mut;
    [-200, -100, 0, 100, 200].forEach(v => ctx.fillText((v > 0 ? '+' : '') + v, X(v), by + bh + 15));
    ctx.textAlign = 'left'; ctx.fillText('zu früh', bx, by - 8);
    ctx.textAlign = 'right'; ctx.fillText('zu spät', bx + bw, by - 8);
    ctx.textAlign = 'center';
    if (s) {
      const taps = s.taps.slice(-KEEP), now = performance.now();
      taps.forEach((tp, i) => {
        const age = (now - tp.at) / 1000;
        ctx.globalAlpha = i === taps.length - 1 ? 1 : Math.max(0.25, 0.85 - age * 0.05);
        ctx.fillStyle = i === taps.length - 1 ? pri : txt;
        ctx.fillRect(X(tp.raw - L) - 1.5, by - 3, 3, bh + 6);
      });
      ctx.globalAlpha = 1;
      const r = suggestion();
      if (r) {   // Dreieck = Mittelwert
        const mx = X(r.mean - L);
        ctx.fillStyle = pri; ctx.beginPath(); ctx.moveTo(mx, by - 4); ctx.lineTo(mx - 7, by - 16); ctx.lineTo(mx + 7, by - 16); ctx.fill();
      }
    }

    // --- oben: Puls bzw. fallende Steine ---
    const top = 10, bottom = by - 30, lineY = bottom - 10;
    const ac = Sound.audio();
    if (!st || !ac) {
      ctx.fillStyle = mut; ctx.font = '15px system-ui, sans-serif';
      ctx.fillText(s ? 'Gestoppt – Ergebnis siehe unten.' : 'Wähle ein Tempo und starte einen Test.', W / 2, (top + bottom) / 2);
      return;
    }
    const p = period();
    // sichtbare Zeit = Tonzeit + Verzögerung (wie bei Takt-Tasten)
    const t = ac.currentTime - L / 1000;
    if (st.mode === 'tap') {
      const k = Math.floor((t - st.beat0) / p), ph = (t - st.beat0) / p - k;
      const pulse = t >= st.beat0 ? Math.max(0, 1 - ph * 4) : 0;
      const R = 26 + pulse * 18, cx = W / 2, cy = (top + bottom) / 2;
      ctx.fillStyle = pri; ctx.globalAlpha = 0.25 + pulse * 0.75;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = txt; ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.fillText(st.bpm + ' BPM', cx, cy + 5);
    } else {
      ctx.strokeStyle = ok; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(30, lineY); ctx.lineTo(W - 30, lineY); ctx.stroke();
      const lanes = 4, lw = (W - 60) / lanes;
      for (let k = Math.ceil((t - st.beat0) / p - 0.25); k < (t - st.beat0 + FALL) / p; k++) {
        if (k < 0) continue;
        const bt = st.beat0 + k * p, d = bt - t;       // Sekunden bis zur Landung
        const y = lineY - (d / FALL) * (lineY - top);
        const lane = k % lanes, x = 30 + lane * lw + lw / 2;
        const landed = d <= 0;
        ctx.globalAlpha = landed ? Math.max(0, 1 + d * 5) : 1;
        ctx.fillStyle = landed ? ok : pri;
        const w = Math.min(70, lw - 16), h = 18;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x - w / 2, Math.min(y, lineY) - h / 2, w, h, 6); else ctx.rect(x - w / 2, Math.min(y, lineY) - h / 2, w, h);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = mut; ctx.font = '12px system-ui, sans-serif';
      ctx.fillText(`Verzögerung ${L > 0 ? '+' : ''}${L} ms  ·  ← / → = 1 ms  ·  Umschalt = 5 ms`, W / 2, lineY + 18);
    }
  }

  function init() {
    if (!$('cpro')) return;
    $('cpro-open').addEventListener('click', () => {
      const box = $('cpro'), open = box.classList.toggle('hidden') === false;
      $('cpro-open').textContent = open ? '▲ Profi-Abgleich schließen' : '🎯 Profi-Abgleich öffnen';
      if (!open) stop(true);
      else { paintStats(); draw(); }
    });
    $('cpro-tap').addEventListener('click', () => { if (st && st.mode === 'tap') stop(); else start('tap'); });
    $('cpro-visual').addEventListener('click', () => { if (st && st.mode === 'visual') stop(); else start('visual'); });
    $('cpro-apply').addEventListener('click', () => {
      const r = suggestion(); if (!r) return;
      const v = Math.round(Math.max(-150, Math.min(400, r.mean)));
      Calibration.setLatency(v);
      paintStats(); draw();
      $('cpro-hint').textContent = `✅ ${v > 0 ? '+' : ''}${v} ms übernommen. Jetzt im Sicht-Test prüfen und bei Bedarf mit ← / → nachstellen.`;
    });
    document.querySelectorAll('input[name="cpro-bpm"]').forEach(r => r.addEventListener('change', () => { if (st) start(st.mode); }));
    App.onLeave('settings', () => stop(true));
  }
  return { init, stop: () => stop(true), isRunning: () => !!st, _state: () => st };
})();
