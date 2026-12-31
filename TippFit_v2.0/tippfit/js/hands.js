// =====================================================================
// HÄNDE ÜBER DER BILDSCHIRM-TASTATUR
// Zwei gezeichnete Hände liegen halb durchsichtig auf der Tastatur und
// zeigen, welcher Finger wohin geht. Sie gleiten von oben herein, legen sich
// auf die Grundstellung und strecken dann den richtigen Finger zur Taste.
// Die Buchstaben stehen noch einmal über den Händen, damit man sie immer sieht.
// =====================================================================
class Hands {
  constructor(kb) {
    this.kb = kb;
    this.box = kb.host.querySelector('.keyboard');
    this.box.classList.add('has-hands');
    this.svg = this.el('svg', { class: 'hands-svg', 'aria-hidden': 'true', focusable: 'false' });
    this.box.appendChild(this.svg);
    this.id = 'h' + Math.random().toString(36).slice(2, 7);
    this.fingers = {};
    this.lift = 0; this.drop = 0;        // drop: 1 = Hände sind noch oben außerhalb
    this.calm = Settings.motionOff();
    this.measure();
    this.home(true);
    if (window.ResizeObserver) { this.ro = new ResizeObserver(() => { this.measure(); this.home(true); if (this.ch) this.point(this.ch, true); }); this.ro.observe(this.box); }
  }
  el(tag, attr, host) { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attr) e.setAttribute(k, attr[k]); if (host) host.appendChild(e); return e; }
  // Mitte einer Taste in Bildpunkten
  at(k, fx = 0.5, fy = 0.5) { const e = this.kb.keys[k]; if (!e) return null; return { x: e.offsetLeft + e.offsetWidth * fx, y: e.offsetTop + e.offsetHeight * fy }; }
  measure() {
    const f = this.at('f'), g = this.at('g');
    this.w = this.box.offsetWidth; this.h = this.box.offsetHeight;
    if (!f || !g || !this.w) return;
    this.u = g.x - f.x;                       // Abstand zweier Tasten
    this.rh = this.at('v').y - f.y;           // Abstand zweier Reihen
    const u = this.u, H = this.rh * 2.15, homeY = f.y;
    const mk = (id, key, kx, ky, w) => { const h = this.at(key); this.fingers[id] = Object.assign(this.fingers[id] || {}, { id, key, hx: h.x, hy: h.y + this.rh * 0.1, kx: kx, ky: homeY + ky * u, w: w * u }); };
    // Fingergrundgelenke: enger beieinander als die Spitzen, Mittelfinger am weitesten vorn
    const l = this.at('d').x + u * 0.62, r = this.at('k').x - u * 0.62;
    mk('L5', 'a', l - 1.62 * u, 1.92, 0.47); mk('L4', 's', l - 0.86 * u, 1.62, 0.53); mk('L3', 'd', l - 0.06 * u, 1.52, 0.56); mk('L2', 'f', l + 0.76 * u, 1.68, 0.55);
    mk('R2', 'j', r - 0.76 * u, 1.68, 0.55); mk('R3', 'k', r + 0.06 * u, 1.52, 0.56); mk('R4', 'l', r + 0.86 * u, 1.62, 0.53); mk('R5', 'ö', r + 1.62 * u, 1.92, 0.47);
    const sp = this.kb.keys[' '], sx = sp.offsetLeft, sw = sp.offsetWidth, sy = sp.offsetTop + sp.offsetHeight * 0.42;
    const thumb = (id, x, kx, ky) => { this.fingers[id] = Object.assign(this.fingers[id] || {}, { id, key: ' ', hx: x, hy: sy, kx, ky: homeY + ky * u, w: 0.6 * u, thumb: true }); };
    thumb('LT', Math.min(sx + sw * 0.42, l + 2.3 * u), l + 0.95 * u, 3.25); thumb('RT', Math.max(sx + sw * 0.58, r - 2.3 * u), r - 0.95 * u, 3.25);
    this.palm = { L: { x: l - 0.42 * u, y: homeY + 3.1 * u }, R: { x: r + 0.42 * u, y: homeY + 3.1 * u } };
    this.svg.setAttribute('viewBox', `0 0 ${this.w} ${this.h}`);
    this.svg.style.height = this.h + 'px';
    this.build();
  }
  build() {
    const s = this.svg, id = this.id; s.innerHTML = '';
    const d = this.el('defs', {}, s);
    d.innerHTML = `<linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe0c8"/><stop offset=".55" stop-color="#f3c19c"/><stop offset="1" stop-color="#e2a57f"/></linearGradient>
      <linearGradient id="${id}m" x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop offset="0" stop-color="#fff"/><stop offset=".72" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
      <mask id="${id}k" maskUnits="userSpaceOnUse" x="${-this.u}" y="${-this.h * 2}" width="${this.w + this.u * 2}" height="${this.h * 3.1}"><rect x="${-this.u}" y="${-this.h * 2}" width="${this.w + this.u * 2}" height="${this.h * 2.72}" fill="#fff"/><rect x="${-this.u}" y="${this.h * 0.715}" width="${this.w + this.u * 2}" height="${this.h * 0.36}" fill="url(#${id}m2)"/></mask>
      <linearGradient id="${id}m2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>`;
    const outer = this.el('g', { mask: `url(#${id}k)` }, s);
    this.group = this.el('g', { class: 'hands-group' }, outer);
    this.side = {};
    for (const S of ['L', 'R']) {
      const g = this.el('g', {}, this.group);
      const shadow = this.el('g', { class: 'hd-shadow' }, g), line = this.el('g', { class: 'hd-line' }, g), fill = this.el('g', { fill: `url(#${id}s)` }, g), deco = this.el('g', { class: 'hd-deco' }, g);
      const ids = S === 'L' ? ['LT', 'L5', 'L4', 'L3', 'L2'] : ['RT', 'R5', 'R4', 'R3', 'R2'];
      const o = this.side[S] = { g, ids, palm: [this.el('path', {}, shadow), this.el('path', {}, line), this.el('path', {}, fill)] };
      for (const f of ids) {
        const F = this.fingers[f];
        F.paths = [this.el('path', {}, shadow), this.el('path', {}, line), this.el('path', {}, fill)];
        F.shine = this.el('path', { class: 'hd-shine' }, deco);
        F.crease = this.el('path', { class: 'hd-crease' }, deco);
        F.nail = this.el('path', { class: 'hd-nail' }, deco);
        F.glow = this.el('circle', { class: 'hd-glow' }, deco);
      }
      o.vein = this.el('path', { class: 'hd-crease' }, deco);
    }
    // Buchstaben noch einmal über den Händen
    const t = this.el('g', { class: 'hd-letters' }, s);
    for (const k in this.kb.keys) {
      if (k.length !== 1 || k === ' ') continue;
      const p = this.at(k); if (!p) continue;
      const e = this.el('text', { x: p.x, y: p.y, 'font-size': Math.round(this.rh * 0.36) }, t);
      e.textContent = upperKey(k);
    }
  }
  // Umriss eines Fingers vom Grundgelenk zur Spitze
  shape(F) {
    const u = this.u, x0 = F.kx, y0 = F.ky, x3 = F.x, y3 = F.y - (F.up || 0) * u * 0.22;
    const dx = x3 - x0, dy = y3 - y0, len = Math.hypot(dx, dy) || 1, side = F.id[0] === 'L' ? -1 : 1;
    // leicht gebogen: kurze Wege beugen das Gelenk stärker
    const rest = this.u * (F.thumb ? 1.5 : 1.75), bend = Math.max(-0.1, Math.min(0.5, (rest - len) / rest)) * u * 0.9 + u * 0.06;
    const nx = -dy / len, ny = dx / len, out = F.thumb ? -side : side;
    const sgn = Math.sign(nx * out) || 1;
    const c1 = { x: x0 + dx * 0.38 + nx * sgn * bend, y: y0 + dy * 0.38 + ny * sgn * bend }, c2 = { x: x0 + dx * 0.74 + nx * sgn * bend * 0.7, y: y0 + dy * 0.74 + ny * sgn * bend * 0.7 };
    const P = t => { const a = 1 - t; return { x: a * a * a * x0 + 3 * a * a * t * c1.x + 3 * a * t * t * c2.x + t * t * t * x3, y: a * a * a * y0 + 3 * a * a * t * c1.y + 3 * a * t * t * c2.y + t * t * t * y3 }; };
    const N = 16, L = [], R = [], mid = [];
    const width = t => F.w * (0.5 + 0.06 * Math.exp(-Math.pow((t - 0.42) / 0.09, 2)) + 0.05 * Math.exp(-Math.pow((t - 0.74) / 0.07, 2)) - 0.1 * t) * (1 + 0.12 * (1 - t));
    let last = null;
    for (let i = 0; i <= N; i++) {
      const t = i / N, p = P(t), q = P(Math.min(1, t + 0.02)), o = P(Math.max(0, t - 0.02));
      const a = Math.atan2(q.y - o.y, q.x - o.x), w = width(t);
      L.push([p.x + Math.sin(a) * w, p.y - Math.cos(a) * w]); R.push([p.x - Math.sin(a) * w, p.y + Math.cos(a) * w]); mid.push(p); last = { p, a, w };
    }
    const f = n => n.toFixed(1), pt = p => f(p[0]) + ' ' + f(p[1]);
    let d = 'M' + pt(L[0]); for (let i = 1; i <= N; i++) d += 'L' + pt(L[i]);
    const tipw = last.w; d += `A${f(tipw)} ${f(tipw * 1.08)} ${f(last.a * 180 / Math.PI)} 0 1 ${pt(R[N])}`;
    for (let i = N - 1; i >= 0; i--) d += 'L' + pt(R[i]);
    d += 'Z';
    F.paths.forEach(e => e.setAttribute('d', d));
    // Glanz, Gelenkfalten, Nagel
    F.shine.setAttribute('d', 'M' + mid.slice(3, N).map(p => f(p.x - F.w * 0.13) + ' ' + f(p.y)).join('L'));
    F.shine.setAttribute('stroke-width', f(F.w * 0.2));
    const cr = (i, k) => { const m = mid[i], a = Math.atan2(mid[i + 1].y - m.y, mid[i + 1].x - m.x), w = F.w * k; return `M${f(m.x + Math.sin(a) * w)} ${f(m.y - Math.cos(a) * w)}Q${f(m.x + Math.cos(a) * F.w * 0.12)} ${f(m.y + Math.sin(a) * F.w * 0.12)} ${f(m.x - Math.sin(a) * w)} ${f(m.y + Math.cos(a) * w)}`; };
    F.crease.setAttribute('d', cr(7, 0.3) + cr(8, 0.24) + cr(12, 0.26));
    const ca = Math.cos(last.a), sa = Math.sin(last.a), nl = F.w * 0.4, nw = F.w * 0.27, bx = last.p.x + ca * F.w * 0.12, by = last.p.y + sa * F.w * 0.12;
    const q = (a, b) => f(bx + ca * a - sa * b) + ' ' + f(by + sa * a + ca * b);
    F.nail.setAttribute('d', `M${q(-nl * 0.55, -nw)}Q${q(-nl * 0.85, 0)} ${q(-nl * 0.55, nw)}L${q(nl * 0.35, nw * 0.95)}Q${q(nl * 0.95, 0)} ${q(nl * 0.35, -nw * 0.95)}Z`);
    F.glow.setAttribute('cx', f(last.p.x)); F.glow.setAttribute('cy', f(last.p.y)); F.glow.setAttribute('r', f(F.w * 0.78));
  }
  palmShape(S) {
    const u = this.u, m = S === 'L' ? 1 : -1, p = this.palm[S], F = this.fingers, k = S === 'L' ? ['L5', 'L4', 'L3', 'L2'] : ['R5', 'R4', 'R3', 'R2'];
    const pts = [[F[k[0]].kx - m * 0.24 * u, F[k[0]].ky - 0.02 * u], [F[k[1]].kx, F[k[1]].ky - 0.12 * u], [F[k[2]].kx, F[k[2]].ky - 0.12 * u], [F[k[3]].kx + m * 0.26 * u, F[k[3]].ky + 0.02 * u],
      [F[k[3]].kx + m * 0.34 * u, F[k[3]].ky + 0.9 * u], [p.x + m * 1.15 * u, p.y + 0.55 * u], [p.x + m * 0.92 * u, p.y + 2.2 * u], [p.x + m * 0.8 * u, p.y + 4 * u], [p.x - m * 0.8 * u, p.y + 4 * u], [p.x - m * 0.95 * u, p.y + 1.9 * u], [p.x - m * 1.38 * u, p.y - 0.1 * u]];
    const f = n => n.toFixed(1), n = pts.length; let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
    for (let i = 0; i < n; i++) { const a = pts[(i - 1 + n) % n], b = pts[i], c = pts[(i + 1) % n], e = pts[(i + 2) % n]; d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`; }
    this.side[S].palm.forEach(e => e.setAttribute('d', d + 'Z'));
    this.side[S].vein.setAttribute('d', k.slice(1).map(i => { const q = F[i]; return `M${f(q.kx - 0.16 * u)} ${f(q.ky + 0.2 * u)}Q${f(q.kx)} ${f(q.ky + 0.08 * u)} ${f(q.kx + 0.16 * u)} ${f(q.ky + 0.2 * u)}`; }).join(''));
  }
  // Ziel eines Fingers setzen
  go(id, x, y, on) { const F = this.fingers[id]; if (!F) return; F.tx = x; F.ty = y; F.on = !!on; F.from = { x: F.x, y: F.y }; }
  home(jump) {
    this.ch = null;
    for (const id in this.fingers) { const F = this.fingers[id]; this.go(id, F.hx, F.hy, false); if (jump || F.x === undefined) { F.x = F.hx; F.y = F.hy; F.vx = F.vy = 0; } }
    this.run();
  }
  // Richtigen Finger zur Taste strecken, alle anderen zurück in die Grundstellung
  point(ch, jump) {
    if (ch === undefined || ch === null || !this.u) return;
    this.home(); this.ch = ch;
    const { base, shift, altgr } = keyFor(ch), f = fingerOf(base); if (!f) return;
    if (f === 'TH') { const id = this.thumbSide === 'L' ? 'LT' : 'RT', T = this.fingers[id]; this.go(id, T.hx, T.hy + this.rh * 0.08, true); }
    else { const p = this.at(base); if (p) { this.go(f, p.x, p.y + this.rh * 0.1, true); if (f[0] === 'L') this.thumbSide = 'R'; else this.thumbSide = 'L'; } }
    if (shift) { const l = f[0] === 'L', p = this.at(l ? 'ShiftR' : 'ShiftL', l ? 0.28 : 0.6); this.go(l ? 'R5' : 'L5', p.x, p.y + this.rh * 0.08, true); }
    if (altgr) { const p = this.at('AltGr'); if (p) this.go('RT', p.x, p.y, true); }
    if (jump) for (const id in this.fingers) { const F = this.fingers[id]; F.x = F.tx; F.y = F.ty; }
    this.run();
  }
  press() { for (const id in this.fingers) { const F = this.fingers[id]; if (F.on) F.tap = 1; } this.run(); }
  // Hände von oben auf die Grundstellung gleiten lassen
  enter() { this.drop = this.calm ? 0 : 1; this.home(true); this.run(); }
  run() { if (this.raf || this.dead) return; this.last = performance.now(); this.raf = requestAnimationFrame(t => this.frame(t)); }
  frame(t) {
    this.raf = 0; if (this.dead || !this.svg.isConnected) return;
    const dt = Math.min(0.04, (t - this.last) / 1000 || 0.016); this.last = t;
    let busy = false;
    for (const id in this.fingers) {
      const F = this.fingers[id]; if (F.tx === undefined) continue;
      if (this.calm) { F.x = F.tx; F.y = F.ty; F.up = 0; F.tap = 0; }
      else {
        // gedämpfte Feder, unterwegs hebt sich der Finger leicht
        const k = 210, c = 25;
        F.vx = (F.vx || 0) + ((F.tx - F.x) * k - (F.vx || 0) * c) * dt; F.vy = (F.vy || 0) + ((F.ty - F.y) * k - (F.vy || 0) * c) * dt;
        F.x += F.vx * dt; F.y += F.vy * dt;
        const dist = Math.hypot(F.tx - F.x, F.ty - F.y);
        if (F.tap) { F.tap -= dt * 7; if (F.tap < 0) F.tap = 0; }
        F.up = Math.min(1, dist / this.u) - Math.sin((F.tap || 0) * Math.PI) * 0.5;
        if (dist > 0.3 || Math.hypot(F.vx, F.vy) > 4 || F.tap) busy = true; else { F.x = F.tx; F.y = F.ty; F.up = 0; }
      }
      this.shape(F);
      F.glow.classList.toggle('on', F.on); if (F.on) F.glow.style.stroke = `var(--f-${F.thumb ? 'TH' : id})`;
    }
    this.palmShape('L'); this.palmShape('R');
    if (this.drop > 0) { this.drop = Math.max(0, this.drop - dt / 1.1); busy = true; }
    const e = this.drop, k = e * e * (3 - 2 * e);
    this.group.setAttribute('transform', `translate(0 ${(-k * this.h * 1.15).toFixed(1)})`);
    this.group.style.opacity = (1 - k * 0.7).toFixed(2);
    if (busy) this.run();
  }
  remove() { this.dead = true; cancelAnimationFrame(this.raf); if (this.ro) this.ro.disconnect(); this.svg.remove(); this.box.classList.remove('has-hands'); }
}

// Bild für die Auswertung: Beide Hände liegen eine Taste daneben und rutschen zurück auf die Grundstellung.
// dx: 1 = eine Taste zu weit rechts, -1 = zu weit links
function handSlipHTML(dx) {
  const K = ['⇪', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ö', 'Ä'], C = 38, side = dx > 0 ? 'rechts' : 'links', back = dx > 0 ? 'links' : 'rechts';
  const keys = K.map((k, i) => { const home = i === 4 || i === 7;
    return `<rect x="${i * C + 2}" y="4" width="${C - 4}" height="56" rx="6" fill="${home ? '#c9f0d6' : '#f4f7fb'}" stroke="${home ? '#157347' : '#8a97aa'}" stroke-width="${home ? 2.5 : 1.2}"/>` +
      `<text x="${i * C + C / 2}" y="20" text-anchor="middle" font-size="15" font-weight="700" fill="#101722">${k}</text>` + (home ? `<rect x="${i * C + C / 2 - 6}" y="24" width="12" height="2.5" fill="#101722"/>` : ''); }).join('');
  // Finger: außen kürzer, in der Mitte länger; dazu Handfläche und Daumen
  const hand = (from, thumb) => { const x = i => (from + i) * C + C / 2, top = [50, 45, 44, 47], len = thumb > 0 ? top : top.slice().reverse();
    const f = len.map((y, i) => `M${x(i)} ${y}V104`).join(''), a = x(0), b = x(3), t = thumb > 0 ? b : a;
    const d = `${f}M${t} 116L${t + thumb * 30} 92`, palm = `<path d="M${a - 11} 96H${b + 11}V120Q${(a + b) / 2} 140 ${a - 11} 120Z"`;
    return `<path d="${d}" stroke="#7a4a2b" stroke-width="24" stroke-linecap="round" fill="none"/>${palm} fill="#f3c19c" stroke="#7a4a2b" stroke-width="3"/><path d="${d}" stroke="#f3c19c" stroke-width="20" stroke-linecap="round" fill="none"/>`; };
  return `<figure class="slip-pic"><svg viewBox="0 0 ${K.length * C} 138" style="--slip:${dx * C}px" role="img" aria-label="Beide Hände liegen eine Taste zu weit ${side} und rutschen zurück: Zeigefinger auf F und J">${keys}` +
    `<g class="slip-hands">${hand(1, 1)}${hand(7, -1)}</g></svg><figcaption>So lagen die Hände: eine Taste zu weit ${side}. Rutsche eine Taste nach <b>${back}</b>, bis die Zeigefinger die kleinen Striche auf F und J fühlen.</figcaption></figure>`;
}
