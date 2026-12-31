// =====================================================================
// v21: HINTERGRUND-ENGINE für aufwendige, bewegte Designs (Canvas/WebGL)
// ---------------------------------------------------------------------
// Jedes Design meldet sich mit BG.register('id', { … }) an:
//   init(S)            einmal beim Start und nach Größenänderung
//   draw(S)            jedes Bild (S.t = Sekunden, S.dt = Zeit seit letztem Bild)
//   pointer(S, typ, p) Maus/Finger auf dem Hintergrund (p.x, p.y, p.bg = freie Fläche?)
//   cursor(S, x, y, bg) Mauszeiger über der freien Fläche (z. B. Schaufel, Schwamm)
//   word(S, wort)      ein gerade getipptes Wort (z. B. fliegt ins Schwarze Loch)
//   screen(S, name)    Bildschirm gewechselt
//   front: true        zusätzlich eine vordere Ebene (über den Kacheln, nie anklickbar)
//   replace: true      ersetzt die alte Szene aus scenes.js, noFX: alte Partikel weg
//   fps: 30            gewünschte Bilder pro Sekunde
//   stage: '🎮 Spielen' v23: Knopf „Bühne frei“ – Kacheln schieben sich nach oben weg, das ganze Bild
//                      wird Spielfläche (auch: ganz nach unten scrollen und weiter scrollen). stageChange(S, an)
// Sparmodus (Einstellungen): weniger Teilchen (S.q zwischen 0,15 und 1) und weniger Bilder pro Sekunde.
// In Spielen steht der Hintergrund still – außer man schaltet es ausdrücklich um.
// =====================================================================

const BG = (() => {
  const GAMES = ['balloon', 'reaction', 'rhythm', 'speed', 'lesson', 'race', 'words', 'orbit', 'flight', 'story'];
  const reg = {};
  let cur = null, raf = 0, cfgCache = null;
  const TAU = Math.PI * 2;

  // ---------- Einstellungen (zwischengespeichert, damit nicht jedes Bild localStorage liest) ----------
  function cfg() { if (!cfgCache) cfgCache = Settings.get(); return cfgCache; }
  function refresh() { cfgCache = null; thrift = 1; applyAttrs(); }
  function applyAttrs() {
    const s = cfg(), r = document.documentElement;
    r.dataset.perf = s.perf === 'on' ? 'on' : 'off';
    r.dataset.bgrun = s.bgInGame === 'on' ? 'on' : 'off';
  }
  const perfOn = () => cfg().perf === 'on';
  function q() { return perfOn() ? Math.max(0.15, Math.min(1, (cfg().perfDetail ?? 50) / 100)) : 1; }
  function fpsCap() { return perfOn() ? Math.max(10, (cfg().perfFps || 30) * (thrift < 0.8 ? 0.67 : 1)) : 60; }
  // Sparmodus: Das große Bild wird gröber gezeichnet (das kostet am meisten). Reicht das nicht, geht thrift schrittweise weiter herunter.
  let thrift = 1;
  function dpr() { return perfOn() ? Math.min(window.devicePixelRatio || 1, 0.4 + q() * 0.5) * thrift : Math.min(window.devicePixelRatio || 1, 1.5); }
  const inGame = () => GAMES.includes(document.body.dataset.screen);
  const runInGame = () => cfg().bgInGame === 'on';
  const motionOff = () => Settings.motionOff();
  // live: Szenen zum Selbermachen (Labor) laufen auf der freien Bühne auch bei „Animationen aus“, denn dort startet jede Bewegung von Hand und lässt sich anhalten
  const liveNow = () => !!(cur && cur.def.live && document.body.classList.contains('bg-stage'));
  function frozen() { return (inGame() && !runInGame()) || (motionOff() && !liveNow()) || document.body.dataset.screen === 'story'; }   // v3.1: im Tipp-Abenteuer liegt die Bühne davor

  // ---------- Werkzeuge für die Szenen ----------
  const U = {
    TAU,
    rnd: (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a),
    pick: a => a[Math.floor(Math.random() * a.length)],
    lerp: (a, b, k) => a + (b - a) * k,
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
    ease: k => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2,
    // weiches 1D-Rauschen (für Wind, Wellen, Flackern)
    noise(x, seed = 0) {
      const i = Math.floor(x), f = x - i, h = n => { const s = Math.sin((n + seed * 57.13) * 127.1) * 43758.5453; return s - Math.floor(s); };
      const u = f * f * (3 - 2 * f);
      return h(i) * (1 - u) + h(i + 1) * u;
    },
    seeded(seed) { let s = (seed * 9301 + 49297) % 233280 || 1; return () => (s = (s * 9301 + 49297) % 233280) / 233280; },
    // weicher Leuchtpunkt (vorgerendert)
    glow(color, size = 64) {
      const key = color + size;
      if (U._glow[key]) return U._glow[key];
      const c = document.createElement('canvas'); c.width = c.height = size;
      const g = c.getContext('2d'), r = size / 2, gr = g.createRadialGradient(r, r, 0, r, r, r);
      // v25: zur gleichen Farbe mit Deckkraft 0 auslaufen (nicht zu Schwarz – das gab graue Ränder um Sonnen)
      gr.addColorStop(0, color); gr.addColorStop(1, U.clear(color));
      g.fillStyle = gr; g.fillRect(0, 0, size, size);
      return (U._glow[key] = c);
    },
    _glow: {},
    clear(color) {
      const m = /rgba?\(([^,]+),([^,]+),([^,)]+)/.exec(String(color).replace(/\s/g, ''));
      if (m) return `rgba(${m[1]},${m[2]},${m[3]},0)`;
      if (/^#[\da-f]{6}$/i.test(color)) { const [r, g, b] = U.hexToRgb(color); return `rgba(${r},${g},${b},0)`; }
      return 'rgba(255,255,255,0)';
    },
    rr(ctx, x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); },
    hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; },
    mix(a, b, k) { const A = U.hexToRgb(a), B = U.hexToRgb(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; },
    // Mondphase 0 … 1 (0 = Neumond, 0,5 = Vollmond)
    moonPhase(d = new Date()) { const p = ((d.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5) / 29.530588853; return p - Math.floor(p); },
    sound() { return typeof Sound !== 'undefined' && Settings.get().sfx > 0 ? Sound : null; }
  };

  // Kacheln der Oberfläche (für Schnee auf Kacheln, Glas, Verziehen …)
  const BOXSEL = '.panel, .menu-card, .qs, .hero-main';
  function boxes(max = 40) {
    const out = [], H = innerHeight;
    const scr = document.querySelector('.screen.active');
    if (!scr) return out;
    // v2.0: im Bühnen-Modus sind alle Kacheln ausgeblendet (unsichtbar, aber evtl. noch halb im Bild)
    if (document.body.classList.contains('bg-stage')) return out;
    const tb = document.querySelector('.topbar');
    if (tb) { const r = tb.getBoundingClientRect(); out.push({ el: tb, x: r.left, y: r.top, w: r.width, h: r.height, r: 0, top: true }); }
    for (const el of scr.querySelectorAll(BOXSEL)) {
      if (out.length >= max) break;
      if (el.parentElement && el.parentElement.closest(BOXSEL)) continue;
      if (el.closest('.hidden, .hb-off')) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 60 || r.height < 30 || r.bottom < 0 || r.top > H) continue;
      const rad = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
      out.push({ el, x: r.left, y: r.top, w: r.width, h: r.height, r: rad });
    }
    return out;
  }

  // Wörter, die gerade getippt wurden (für Schwarzes Loch, Bibliothek, Schultafel …)
  const typed = [];
  let wordBuf = '';
  function fallbackWords() {
    const base = (typeof WORDS !== 'undefined' && WORDS.length) ? WORDS : ['tippen', 'finger', 'schnell', 'taste', 'super', 'weiter'];
    return base.filter(w => w.length >= 4 && w.length <= 9);
  }
  function someWord() {
    if (typed.length && Math.random() < 0.7) return U.pick(typed);
    return U.pick(fallbackWords());
  }
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key.length === 1 && /[\p{L}\p{N}]/u.test(e.key)) { wordBuf = (wordBuf + e.key).slice(-24); return; }
    if (e.key === ' ' || e.key === 'Enter') {
      const w = wordBuf; wordBuf = '';
      if (w.length >= 2) {
        typed.push(w); if (typed.length > 40) typed.shift();
        if (cur && cur.def.word && !frozen()) { try { cur.def.word(cur.S, w); } catch (x) {} }
      }
    } else if (e.key === 'Backspace') wordBuf = wordBuf.slice(0, -1);
  }, true);

  // ---------- Freie Fläche erkennen (kein Knopf, keine Kachel) ----------
  let bgCache = new WeakMap(), bgCacheT = 0;
  const INTERACTIVE = 'button, a, input, select, textarea, label, summary, [role=button], .topbar, #modal, .modal-box, .caps-warn, details, video, .bg-tools';
  function isBg(el) {
    if (!el || !el.closest) return false;
    const now = performance.now();
    if (now - bgCacheT > 1500) { bgCache = new WeakMap(); bgCacheT = now; }
    if (bgCache.has(el)) return bgCache.get(el);
    let ok = true;
    if (el.closest(INTERACTIVE)) ok = false;
    else for (let e = el; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
      if (e.tagName === 'CANVAS' && !e.classList.contains('bgx')) { ok = false; break; }
      const cs = getComputedStyle(e);
      const bgc = cs.backgroundColor;
      if ((bgc && bgc !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(bgc)) || cs.backgroundImage !== 'none') { ok = false; break; }
    }
    bgCache.set(el, ok);
    return ok;
  }

  // ---------- Ebenen ----------
  function makeCanvas(host, cls) {
    const cv = document.createElement('canvas');
    cv.className = 'bgx ' + cls;
    cv.setAttribute('aria-hidden', 'true');
    host.prepend(cv);
    return cv;
  }
  function sizeLayer(cv, ctx, w, h, d) {
    cv.width = Math.max(1, Math.round(w * d)); cv.height = Math.max(1, Math.round(h * d));
    if (ctx && ctx.setTransform) ctx.setTransform(d, 0, 0, d, 0, 0);
  }

  function register(id, def) { reg[id] = def; }
  // Zusatzschicht für eine vorhandene Szene (wird nach der Szene gezeichnet und bekommt Maus/Finger zuerst)
  function layer(id, L) {
    const d = reg[id]; if (!d) return;
    const w = Object.create(d);
    w.init = function (S) { if (d.init) d.init.call(d, S); try { L.init && L.init(S); } catch (e) {} };
    w.draw = function (S) { d.draw.call(d, S); try { L.draw(S); } catch (e) { console.warn('BG layer', e); } };
    w.pointer = function (S, type, p) { let r; try { r = L.pointer && L.pointer(S, type, p); } catch (e) {} if (r) return true; return d.pointer ? d.pointer.call(d, S, type, p) : undefined; };
    w.cursor = function (S, x, y) { let c = ''; try { c = L.cursor ? L.cursor(S, x, y) : ''; } catch (e) {} return c || (d.cursor ? d.cursor.call(d, S, x, y) : ''); };
    w.stageChange = function (S, on) { if (d.stageChange) d.stageChange.call(d, S, on); try { L.stageChange && L.stageChange(S, on); } catch (e) {} };
    w.destroy = function (S) { if (d.destroy) d.destroy.call(d, S); try { L.destroy && L.destroy(S); } catch (e) {} };
    if (d.resize) w.resize = function (S) { d.resize.call(d, S); try { L.resize && L.resize(S); } catch (e) {} };
    reg[id] = w;
  }
  function defFor(theme) {
    const d = reg[theme];
    if (!d) return null;
    if (d.enabled && !d.enabled()) return null;
    return d;
  }

  function mount(theme) {
    stop();
    const def = defFor(theme);
    if (!def) return false;
    const back = document.getElementById('theme-fx'), frontBox = document.getElementById('theme-fx-front');
    if (!back) return false;
    const S = Object.assign(Object.create(U), {
      id: theme, def, t: def.t0 ?? 30, dt: 0, q: q(), mouse: { x: -999, y: -999, down: false, bg: false, inside: false },
      data: {}, w: innerWidth, h: innerHeight
    });
    S.cv = makeCanvas(back, 'bgx-back');
    if (def.gl) {
      S.gl = S.cv.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: false, preserveDrawingBuffer: false });
      if (!S.gl) { S.cv.remove(); S.cv = makeCanvas(back, 'bgx-back'); S.ctx = S.cv.getContext('2d'); S.noGL = true; }
      // 2D-Ebene darüber (für Wörter, Funken …)
      if (def.overlay) { S.ov = makeCanvas(back, 'bgx-over'); back.appendChild(S.ov); S.octx = S.ov.getContext('2d'); }
    } else S.ctx = S.cv.getContext('2d');
    if (def.front && frontBox) { S.fcv = makeCanvas(frontBox, 'bgx-front'); S.fctx = S.fcv.getContext('2d'); }
    S.shake = shake;
    S.boxes = boxes;
    S.stage = false;
    stageButton(def.stage);
    // freie Ränder links/rechts neben dem Inhalt (für Bilder, die man sehen und anklicken soll)
    S.margins = () => {
      const scr = document.querySelector('.screen.active');
      let l = S.w, r = 0;
      if (scr) for (const el of scr.children) { const b = el.getBoundingClientRect(); if (b.width > 40 && b.height > 10) { l = Math.min(l, b.left); r = Math.max(r, b.right); } }
      if (r <= 0) { l = S.w * 0.15; r = S.w * 0.85; }
      return { l: Math.max(0, l), r: Math.max(0, S.w - r), x0: l, x1: r };
    };
    S.someWord = someWord;
    S.typed = typed;
    S.load = (k, d) => Store.get('bgx_' + k, d);
    S.save = (k, v) => Store.set('bgx_' + k, v);
    S.frozen = frozen;
    S.cache = (key, w, h, paint) => {
      S._cache = S._cache || {};
      const c = S._cache[key];
      if (c && c.width === Math.round(w * S.dpr) && c.height === Math.round(h * S.dpr)) return c;
      const cv = document.createElement('canvas');
      cv.width = Math.round(w * S.dpr); cv.height = Math.round(h * S.dpr);
      const g = cv.getContext('2d'); g.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
      paint(g, w, h);
      return (S._cache[key] = cv);
    };
    cur = { def, S, last: 0, drawnFrozen: false, slow: 0, frames: 0 };
    resize();
    try { def.init && def.init(S); } catch (e) { console.warn('BG init', theme, e); }
    S.inited = true;
    raf = requestAnimationFrame(frame);
    return true;
  }
  function resize() {
    if (!cur) return;
    const S = cur.S;
    S.w = innerWidth; S.h = innerHeight; S.dpr = S.gl ? Math.min(1, dpr()) * (cur.def.glScale || 1) : dpr(); S.q = q();
    S._cache = {};
    sizeLayer(S.cv, S.ctx, S.w, S.h, S.dpr);
    if (S.ov) sizeLayer(S.ov, S.octx, S.w, S.h, dpr());
    if (S.fcv) sizeLayer(S.fcv, S.fctx, S.w, S.h, dpr());
    cur.drawnFrozen = false;
    if (S.inited && cur.def.resize) { try { cur.def.resize(S); } catch (e) {} }
    else if (S.inited && cur.def.init) { try { cur.def.init(S); } catch (e) {} }
  }
  let resizeT = 0;
  addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(resize, 120); });

  let tick = 0;
  // Sparmodus: Der Browser wird nur so oft geweckt, wie wirklich gezeichnet wird (statt 60-mal pro Sekunde)
  let napT = 0;
  function next() {
    if (!perfOn()) { raf = requestAnimationFrame(frame); return; }
    const fps = Math.min((cur && cur.def.fps) || 30, fpsCap());
    napT = setTimeout(() => { raf = requestAnimationFrame(frame); }, Math.max(0, 1000 / fps - 14));
  }
  // … und die kleinen CSS-Bewegungen (Schneeflocken, Blasen …) laufen im selben Takt mit, statt eigene Bilder zu verlangen
  let held = new Map(), heldAt = 0;
  function stepCss(now, ms) {
    if (!perfOn()) { if (held.size) letGo(); return; }
    if (now - heldAt > 1500) {
      heldAt = now;
      for (const a of held.keys()) if (!a.effect || !a.effect.target || !a.effect.target.isConnected) held.delete(a);
      for (const id of ['theme-fx', 'theme-fx-front']) {
        const box = document.getElementById(id);
        if (!box || !box.getAnimations) continue;
        for (const a of box.getAnimations({ subtree: true })) if (a.animationName && !held.has(a) && a.playState === 'running' && a.effect.getTiming().iterations === Infinity) { a.pause(); held.set(a, 1); }
      }
    }
    if (ms) for (const a of held.keys()) a.currentTime = (+a.currentTime || 0) + ms;
  }
  function letGo() {
    for (const a of held.keys()) { const el = a.effect && a.effect.target; if (el && el.isConnected) { const old = el.style.animation; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = old; } }
    held.clear(); heldAt = 0;
  }
  function frame(now) {
    next();
    if (!cur) return;
    const gap = now - tick; tick = now;
    const S = cur.S;
    if (!S.cv.isConnected) { stop(); return; }
    if (document.hidden) return;
    const fr = frozen();
    if (fr) { if (cur.drawnFrozen) { cur.last = now; return; } cur.drawnFrozen = true; }
    else cur.drawnFrozen = false;
    const fps = Math.min(cur.def.fps || 30, fpsCap());
    if (!fr && now - cur.last < 1000 / fps - (perfOn() ? 9 : 3)) return;
    const dt = cur.last ? Math.min(0.1, (now - cur.last) / 1000) : 1 / fps;
    cur.last = now;
    S.dt = fr ? 0 : dt; S.t += S.dt; S.q = q(); S.frozenNow = fr;
    stepCss(now, S.dt * 1000);
    const t0 = performance.now();
    try { cur.def.draw(S); cur.errs = 0; } catch (e) { console.warn('BG draw', S.id, e); if ((cur.errs = (cur.errs || 0) + 1) > 8) { stop(); return; } }
    measure(performance.now() - t0, fps, gap, fr);
  }

  // Merkt, wenn ein Rechner die Animation nicht schafft → einmal Sparmodus vorschlagen
  // Gemessen wird der Abstand zwischen zwei Bildern (gap), nicht nur die Rechenzeit: Das Malen selbst passiert später.
  function measure(ms, fps, gap, fr) {
    if (!cur || fr || gap > 1500) return;
    cur.frames++; cur.span = (cur.span || 0) + gap;
    if (ms > Math.max(20, 900 / fps) || gap > Math.max(48, 1500 / fps)) cur.slow++;
    if (cur.frames < 150 && cur.span < 8000) return;
    if (cur.frames >= 20 && cur.slow > cur.frames * 0.4) {
      if (!perfOn()) { if (!Store.get('perfHint', false)) hint(); }
      else if (thrift > 0.55) { thrift *= 0.75; resize(); }
    }
    cur.frames = 0; cur.slow = 0; cur.span = 0;
  }
  function hint() {
    Store.set('perfHint', true);
    const el = document.createElement('div');
    el.className = 'bg-toast';
    el.innerHTML = '<b>🐢 Der Hintergrund ruckelt?</b><span>Der Sparmodus zeichnet Hintergründe gröber und mit weniger Bewegung. Reicht das nicht, hilft „Animationen aus“ in den Einstellungen immer.</span><div><button class="btn small" data-a="on">Sparmodus an</button><button class="btn small secondary" data-a="no">Nein, danke</button></div>';
    document.body.appendChild(el);
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'on') { Settings.set({ perf: 'on' }); Settings.applyTheme(); }
      el.remove();
    });
    setTimeout(() => el.remove(), 20000);
  }

  // ---------- v23: „Bühne frei“ ----------
  // v24: Den Knopf gibt es bei jedem Farbschema („Hintergrund ansehen“); Szenen mit eigener Spielfläche
  // geben eine eigene Beschriftung mit (def.stage).
  const STAGE_DEF = '🖼 Hintergrund ansehen';
  function stageButton(label) {
    let b = document.getElementById('bg-stage-btn');
    if (!b) {
      b = document.createElement('button'); b.id = 'bg-stage-btn'; b.type = 'button'; b.className = 'bg-stage-btn';
      b.setAttribute('aria-pressed', 'false');
      document.body.appendChild(b);
      b.addEventListener('click', () => setStage(!document.body.classList.contains('bg-stage')));
    }
    label = typeof label === 'string' ? label : STAGE_DEF;
    b.dataset.label = label;
    if (!document.body.classList.contains('bg-stage')) stageLabel(b, label);
    b.title = 'Kacheln nach oben wegschieben und das ganze Hintergrundbild zeigen (Esc = zurück)';
  }
  // kompakter Knopf: nur das Symbol, der Text klappt beim Darüberfahren oder mit der Tab-Taste auf
  function stageLabel(b, label) {
    const parts = Array.from(label), ic = parts[0], rest = parts.slice(1).join('').trim();
    b.innerHTML = `<span class="sb-ic" aria-hidden="true">${ic}</span><span class="sb-lb">${rest}</span>`;
    b.setAttribute('aria-label', rest);
  }
  function setStage(on, silent) {
    const S = cur && cur.S;
    if (!on && !document.body.classList.contains('bg-stage')) { if (S) S.stage = false; return; }
    if (on && inGame()) return;
    const scr = document.querySelector('.screen.active');
    if (scr) [...scr.children].forEach((el, i) => { el.style.transitionDelay = on ? (i * 0.05) + 's' : ((scr.children.length - i) * 0.03) + 's'; });
    if (on) window.scrollTo({ top: 0 });
    document.body.classList.toggle('bg-stage', !!on);
    document.querySelectorAll('main > .screen').forEach(x => { x.inert = !!on; });   // Unsichtbares ist auch mit der Tab-Taste nicht erreichbar
    const b = document.getElementById('bg-stage-btn');
    if (b) { stageLabel(b, on ? '⬇ Kacheln zurück' : b.dataset.label); b.classList.toggle('open', !!on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
    if (on && b) setTimeout(() => { try { b.focus({ preventScroll: true }); } catch (e) {} }, 60);
    if (S) { S.stage = !!on; if (!silent && cur.def.stageChange) { try { cur.def.stageChange(S, !!on); } catch (e) {} } }
    bgCache = new WeakMap();
  }
  let wheelAcc = 0, wheelT = 0, wheelArmed = false;
  window.addEventListener('wheel', e => {
    if (inGame() || (App.isModalOpen && App.isModalOpen()) || /^(setup|results|lesson)$/.test(document.body.dataset.screen || '')) return;
    // v2.0: Szenen mit eigenem Zoom (Sonnensystem) bekommen das Mausrad auf der Bühne selbst
    if (cur && cur.S.stage && cur.def.wheel && isBg(e.target) && !frozen()) { try { cur.def.wheel(cur.S, e); } catch (x) {} return; }
    const now = performance.now(), gap = now - wheelT; wheelT = now;
    if (!document.body.classList.contains('bg-stage')) {
      const bottom = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
      // Schutz: schnelles Herunterscrollen endet unten. Erst eine neue Bewegung nach kurzer Pause
      // (unten angekommen, ~1 s Ruhe) öffnet die Bühne.
      if (gap > 600) { wheelAcc = 0; wheelArmed = bottom && gap >= 950; }
      if (!bottom) wheelArmed = false;
      if (e.deltaY > 0 && bottom && wheelArmed) { wheelAcc += e.deltaY; if (wheelAcc > 380) { wheelAcc = 0; wheelArmed = false; setStage(true); } }
    } else if (e.deltaY < 0) { if (gap > 600) wheelAcc = 0; wheelAcc += -e.deltaY; if (wheelAcc > 260) { wheelAcc = 0; setStage(false); } }
  }, { passive: true });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('bg-stage')) setStage(false); });
  // Jeder Klick im Menüband und jeder Seitenwechsel holt die Kacheln zurück
  document.addEventListener('click', e => { if (document.body.classList.contains('bg-stage') && e.target.closest && e.target.closest('.topbar')) setStage(false); }, true);
  new MutationObserver(() => { if (document.body.classList.contains('bg-stage')) setStage(false); }).observe(document.body, { attributes: true, attributeFilter: ['data-screen'] });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => stageButton()); else setTimeout(() => stageButton());

  function stop() {
    cancelAnimationFrame(raf); clearTimeout(napT); raf = 0;
    if (cur) {
      const S = cur.S;
      try { cur.def.destroy && cur.def.destroy(S); } catch (e) {}
      [S.cv, S.ov, S.fcv].forEach(c => c && c.remove());
      document.body.style.cursor = '';
      setStage(false, true);
      stageButton();
    }
    cur = null;
  }

  // ---------- Bildschirm wackeln (z. B. T-Rex-Schritte) ----------
  let shakeT = 0;
  function shake(px = 4, ms = 160) {
    if (frozen() || inGame() || motionOff()) return;
    const el = document.getElementById('app'); if (!el) return;
    const t0 = performance.now();
    cancelAnimationFrame(shakeT);
    const step = now => {
      const k = (now - t0) / ms;
      if (k >= 1) { el.style.transform = ''; return; }
      const a = px * (1 - k);
      el.style.transform = `translate(${(Math.random() * 2 - 1) * a}px, ${(Math.random() * 2 - 1) * a}px)`;
      shakeT = requestAnimationFrame(step);
    };
    shakeT = requestAnimationFrame(step);
  }

  // ---------- Maus / Finger ----------
  function pt(e) { return { x: e.clientX, y: e.clientY, bg: isBg(e.target), e }; }
  document.addEventListener('pointerdown', e => {
    if (!cur || frozen() || e.button !== 0) return;
    const p = pt(e), S = cur.S;
    S.mouse.down = true; S.mouse.x = p.x; S.mouse.y = p.y; S.mouse.bg = p.bg;
    if (cur.def.pointer) {
      let used = false;
      try { used = cur.def.pointer(S, 'down', p); } catch (x) {}
      if (used) { e.preventDefault(); if (getSelection) getSelection().removeAllRanges(); }
    }
  });
  document.addEventListener('pointermove', e => {
    if (!cur) return;
    const S = cur.S, p = pt(e);
    S.mouse.vx = p.x - S.mouse.x; S.mouse.vy = p.y - S.mouse.y;
    S.mouse.x = p.x; S.mouse.y = p.y; S.mouse.bg = p.bg; S.mouse.inside = true;
    if (frozen()) return;
    if (cur.def.pointer) { try { cur.def.pointer(S, 'move', p); } catch (x) {} }
    if (cur.def.cursor) {
      let c = '';
      if (p.bg) { try { c = cur.def.cursor(S, p.x, p.y) || ''; } catch (x) {} }
      if (document.body.style.cursor !== c) document.body.style.cursor = c;
    }
  }, { passive: true });
  const up = e => {
    if (!cur) return;
    const S = cur.S; S.mouse.down = false;
    if (cur.def.pointer && !frozen()) { try { cur.def.pointer(S, 'up', pt(e)); } catch (x) {} }
  };
  document.addEventListener('pointerup', up);
  document.addEventListener('pointercancel', up);
  document.addEventListener('pointerleave', () => { if (cur) cur.S.mouse.inside = false; });

  // Bildschirmwechsel an die Szene melden
  setTimeout(() => {
    if (typeof App === 'undefined' || !App.show || App.show._bg) return;
    const orig = App.show;
    App.show = function (name) {
      if (cur && cur.S.stage) setStage(false);
      const r = orig.apply(this, arguments);
      if (cur) {
        cur.drawnFrozen = false;
        if (cur.def.screen) { try { cur.def.screen(cur.S, name); } catch (e) {} }
      }
      return r;
    };
    App.show._bg = true;
  });

  // Einstellungen ändern → Werte neu lesen
  setTimeout(() => {
    const os = Settings.set.bind(Settings);
    Settings.set = part => { os(part); refresh(); };
    applyAttrs();
  });

  return {
    register, layer, mount, stop, setStage, defFor, refresh, q, fpsCap, frozen, inGame, runInGame, isBg, boxes, someWord, shake, U,
    has: id => !!reg[id], list: () => Object.keys(reg), current: () => cur && cur.S
  };
})();
