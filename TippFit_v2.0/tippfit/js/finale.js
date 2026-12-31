// =====================================================================
// DAS GROSSE FINALE (v17)
// Erscheint einmal, sobald ALLE Erfolge freigeschaltet sind: Feuerwerk,
// Rückblick mit vielen Statistiken und ein Abschlusstext.
// Danach jederzeit auf der Erfolge-Seite wieder aufrufbar.
//
// Ausprobieren, ohne etwas zu verändern (es wird nichts gespeichert):
//   index.html#finale        → Finale mit den eigenen Werten
//   index.html#finale-demo   → Finale mit Beispielwerten
// (Einfach in der Adresszeile hinten anhängen und Enter drücken.)
// =====================================================================

const Finale = (() => {
  let box = null, raf = null, rockets = [], sparks = [], lastLaunch = 0, cv = null, ctx = null;

  const COLORS = ['#ff5d73', '#ffd166', '#06d6a0', '#4cc9f0', '#b388ff', '#ff9f1c', '#f15bb5', '#ffffff'];
  function launch(W, H, x) {
    rockets.push({ x: x ?? W * (0.15 + Math.random() * 0.7), y: H + 10, vx: (Math.random() - 0.5) * 60, vy: -(H * (0.9 + Math.random() * 0.45)), c: COLORS[Math.floor(Math.random() * COLORS.length)], t: 0, fuse: 0.9 + Math.random() * 0.5 });
  }
  function burst(r) {
    const k = 60 + Math.floor(Math.random() * 50), ring = Math.random() < 0.35, c2 = COLORS[Math.floor(Math.random() * COLORS.length)];
    for (let i = 0; i < k; i++) {
      const a = (i / k) * Math.PI * 2 + Math.random() * 0.1, sp = ring ? 230 : 60 + Math.random() * 220;
      sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, c: i % 3 ? r.c : c2, life: 1.4 + Math.random() * 0.8, max: 2.2 });
    }
    if (typeof Sound !== 'undefined' && Sound.audio && Settings.get().sfx !== false) {
      try { Sound.tone({ freq: 90 + Math.random() * 40, dur: 0.35, type: 'triangle', vol: 0.12, slideTo: 40 }); } catch (e) {}
    }
  }
  function frame(now) {
    if (!box) return;
    const dpr = window.devicePixelRatio || 1, W = innerWidth, H = innerHeight;
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const dt = Math.min(0.05, (now - (frame.last || now)) / 1000); frame.last = now;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(8, 6, 24, 0.22)'; ctx.fillRect(0, 0, W, H);
    if (now - lastLaunch > 520 + Math.random() * 600) { launch(W, H); lastLaunch = now; }
    ctx.globalCompositeOperation = 'lighter';
    for (const r of rockets) {
      r.t += dt; r.x += r.vx * dt; r.y += r.vy * dt; r.vy += H * 0.9 * dt;
      ctx.fillStyle = r.c; ctx.beginPath(); ctx.arc(r.x, r.y, 2.5, 0, Math.PI * 2); ctx.fill();
      if (r.t > r.fuse || r.vy > 0) { r.done = true; burst(r); }
    }
    rockets = rockets.filter(r => !r.done);
    for (const p of sparks) {
      p.life -= dt; p.vx *= 0.985; p.vy = p.vy * 0.985 + 120 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 1.2));
      ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    sparks = sparks.filter(p => p.life > 0);
    raf = requestAnimationFrame(frame);
  }
  function salvo(n = 7) { const W = innerWidth, H = innerHeight; for (let i = 0; i < n; i++) setTimeout(() => box && launch(W, H, W * (0.1 + 0.8 * i / (n - 1))), i * 120); }

  function text(s) {
    const first = s.first ? new Date(s.first) : null, last = s.last ? new Date(s.last) : new Date();
    const span = first ? Math.max(1, Math.round((last - first) / 86400000) + 1) : 0;
    const vor = (s.name || 'Du').split(' ')[0];
    return { vor, span, first };
  }

  function html(s, opt) {
    const S = Stats, t = text(s);
    const pages = Math.round(s.keys / 1800);
    const timeline = [
      s.first && ['🚀', S.fmtDate(s.first), 'Deine allererste Runde in TippFit.'],
      s.firstAch && ['🏅', S.fmtDate(s.firstAch), 'Dein erster Erfolg.'],
      s.maxDay && ['🏆', S.fmtDate(s.maxDay.date), `Dein fleißigster Tag: ${S.dur(s.maxDay.sec)} geübt.`],
      s.streakEnd && s.bestStreak > 1 && ['🔥', S.fmtDate(s.streakEnd), `Ende deiner längsten Serie: ${S.n(s.bestStreak)} Übungstage.`],
      s.lastAch && ['💎', S.fmtDate(s.lastAch), `Dein neuester Erfolg. Alle ${S.n(s.ach >= s.achAll ? s.achAll : s.achBasic)} geschafft!`]
    ].filter(Boolean);
    return `
      ${opt.preview ? `<div class="fin-ribbon">👀 Vorschau${s.demo ? ' mit Beispielwerten' : ' mit deinen Werten'} – es wird nichts gespeichert</div>` : ''}
      <header class="fin-head fin-in">
        <div class="fin-trophy">🏆</div>
        <h1>Geschafft, ${escapeHTML(t.vor)}!</h1>
        <p class="fin-lead">Du hast <b>alle ${S.n(s.ach >= s.achAll ? s.achAll : s.achBasic)} Erfolge</b> freigeschaltet. Das schaffen nur ganz wenige. Zeit für einen Blick zurück.${s.ach < s.achAll ? ' <b>💎 Ab jetzt warten die Legenden auf dich.</b>' : ''}</p>
      </header>
      <section class="fin-story fin-in">
        <p>${t.first ? `Am <b>${S.fmtDate(s.first)}</b> hast du deine erste Runde gespielt. Seitdem sind <b>${S.n(t.span)} Tage</b> vergangen.` : ''}
        An <b>${S.n(s.days)} Tagen</b> hast du geübt, insgesamt <b>${S.dur(s.seconds)}</b> in <b>${S.n(s.rounds)} Runden</b>.
        Deine Finger haben dabei <b>${S.n(s.keys)} richtige Anschläge</b> getippt. Das ist so viel Text wie etwa <b>${S.n(pages)} Buchseiten</b>.</p>
      </section>
      <section class="fin-in"><h2>📊 Deine Zahlen</h2>${S.tilesHTML(s)}</section>
      <section class="fin-in"><h2>🏆 Deine Rekorde</h2>${S.recordsHTML(s)}</section>
      <section class="fin-in"><h2>🎮 So hast du geübt</h2>${S.habitsHTML(s)}</section>
      <section class="fin-in"><h2>🔤 Deine Buchstaben</h2>${S.lettersHTML(s)}</section>
      <section class="fin-in"><h2>🧭 Deine Reise</h2><ol class="fin-time">${timeline.map(([i, d, x]) => `<li><span>${i}</span><div><b>${d}</b><p>${x}</p></div></li>`).join('')}</ol></section>
      <section class="fin-letter fin-in">
        <h2>💌 Schau mal zurück</h2>
        <p>Weißt du noch, wie es am Anfang war? Du hast die Tasten F und J gesucht, jeder Buchstabe hat gedauert, und zehn Finger fühlten sich nach viel zu vielen an.</p>
        <p>Heute fliegen deine Finger über die Tastatur, ohne dass du hinschauen musst. Das hat dir niemand geschenkt. Das hast du dir erarbeitet: Tag für Tag, Runde für Runde, ${S.n(s.keys)} Anschläge lang.</p>
        <p>Diese Fähigkeit bleibt dir. In der Schule, in der Ausbildung, im Beruf und überall, wo du schreibst, wirst du schneller und sicherer sein als viele andere. Sei stolz auf dich, denn du hast etwas wirklich Großes geschafft.</p>
        <p class="fin-sign">Herzlichen Glückwunsch!<br><span>Niklas Schweyer</span></p>
      </section>
      <div class="fin-actions">
        <button class="btn secondary" data-fin="boom">🎆 Noch mehr Feuerwerk</button>
        <button class="btn primary" data-fin="close">Schließen</button>
      </div>`;
  }

  function open(opt = {}) {
    if (box) close();
    const s = Stats.compute(!!opt.demo);
    box = document.createElement('div');
    box.id = 'finale';
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Finale: alle Erfolge geschafft');
    box.innerHTML = `<canvas class="fin-cv"></canvas><div class="fin-scroll"><div class="fin-card">${html(s, opt)}</div></div>`;
    document.body.appendChild(box);
    cv = box.querySelector('.fin-cv'); ctx = cv.getContext('2d');
    rockets = []; sparks = []; lastLaunch = 0; frame.last = 0;
    raf = requestAnimationFrame(frame);
    setTimeout(() => salvo(9), 200);
    box.querySelector('[data-fin=close]').onclick = close;
    box.querySelector('[data-fin=boom]').onclick = () => salvo(11);
    box.addEventListener('keydown', e => { if (e.key === 'Escape') close(); else App.trapTab(box, e); });
    // Abschnitte blenden beim Scrollen nacheinander auf
    const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('shown'); io.unobserve(e.target); } }), { root: box.querySelector('.fin-scroll'), threshold: 0.12 }) : null;
    box.querySelectorAll('.fin-in').forEach((el, i) => { if (io) io.observe(el); else el.classList.add('shown'); if (i < 2) setTimeout(() => el.classList.add('shown'), 150 + i * 350); });
    box.querySelector('[data-fin=close]').focus({ preventScroll: true });
    if (typeof Sound !== 'undefined' && Sound.level) try { Sound.level(); } catch (e) {}
  }
  function close() {
    cancelAnimationFrame(raf); raf = null;
    if (box) box.remove();
    box = null;
    if (/^#finale/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
  }

  // Wird nach jeder Runde aufgerufen: alle Erfolge da und Finale noch nie gezeigt → zeigen
  function maybeShow() {
    // zuerst: alle normalen Erfolge geschafft (dann öffnen sich die Legenden), später noch einmal: auch alle Legenden
    if (!Achievements.allBasic()) return;
    const key = Store.get('finaleShown', null) ? 'legendsShown' : 'finaleShown';
    if (Store.get(key, null) || (key === 'legendsShown' && Achievements.count() < Achievements.LIST.length)) return;
    Store.set(key, new Date().toISOString());
    setTimeout(() => open(), 1800);
  }

  return { open, close, maybeShow, isOpen: () => !!box };
})();
