// =====================================================================
// v21: NEUE DESIGNS – Teil 2 (WebGL und live)
// Schwarzes Loch, Magic Fluid (mit Flüssigglas-Kacheln), Tageszeit (live)
// =====================================================================
(() => {
  if (typeof BG === 'undefined') return;
  const { TAU, rnd, pick, lerp, clamp, noise, glow } = BG.U;

  // ---------- kleine WebGL-Hilfen ----------
  const VS = 'attribute vec2 aPos; varying vec2 vUv; void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }';
  function glKit(gl) {
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    function sh(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
    function prog(fs) {
      const p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, 'precision highp float;\n' + fs));
      gl.bindAttribLocation(p, 0, 'aPos'); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i).name.replace(/\[0\]$/, ''); u[name] = gl.getUniformLocation(p, name); }
      return { p, u, use() { gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); return u; } };
    }
    return { prog, draw() { gl.drawArrays(gl.TRIANGLES, 0, 6); } };
  }

  // =====================================================================
  // SCHWARZES LOCH – echte Lichtablenkung (Strahlen werden um das Loch
  // gebogen), leuchtende Akkretionsscheibe mit Doppler-Helligkeit,
  // Photonenring. Die Kacheln werden sanft zum Loch gezogen, getippte
  // Wörter spiralen hinein.
  // =====================================================================
  const BH_FS = `
uniform vec2 uRes; uniform float uT; uniform int uSteps; uniform vec2 uCam;
float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float a = hash(vec3(i, 0.0)), b = hash(vec3(i + vec2(1.0, 0.0), 0.0)), c = hash(vec3(i + vec2(0.0, 1.0), 0.0)), d = hash(vec3(i + 1.0, 0.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
vec3 sky(vec3 d){
  vec3 col = vec3(0.01, 0.01, 0.02);
  vec3 p = d * 160.0; vec3 c = floor(p); float h = hash(c);
  if (h > 0.982) { vec3 f = fract(p) - 0.5; float s = smoothstep(0.16, 0.0, length(f)); col += s * mix(vec3(1.0, 0.82, 0.6), vec3(0.7, 0.82, 1.0), hash(c + 3.0)) * (h - 0.982) * 70.0; }
  float n = n2(d.xy * 2.5 + d.z * 1.7) * n2(d.yz * 4.0 + 1.3);
  col += vec3(0.10, 0.06, 0.16) * n * n * 1.5;
  return col;
}
vec4 disk(vec3 p, vec3 rd){
  float r = length(p.xz);
  if (r < 2.4 || r > 11.0) return vec4(0.0);
  float a = atan(p.z, p.x);
  float sw = a + uT * 2.2 / pow(r, 1.5);
  float n = n2(vec2(r * 2.0, sw * 3.0)) * 0.55 + n2(vec2(r * 7.0, sw * 9.0)) * 0.3 + n2(vec2(r * 18.0, sw * 2.0)) * 0.15;
  float prof = smoothstep(2.4, 3.1, r) * smoothstep(11.0, 6.0, r);
  float temp = clamp((r - 2.4) / 8.0, 0.0, 1.0);
  vec3 c = mix(vec3(1.0, 0.96, 0.88), vec3(1.0, 0.62, 0.22), smoothstep(0.0, 0.4, temp));
  c = mix(c, vec3(0.55, 0.12, 0.04), smoothstep(0.4, 1.0, temp));
  vec3 vdir = normalize(vec3(-p.z, 0.0, p.x));
  float v = sqrt(0.5 / r);
  float D = 1.0 / max(0.25, 1.0 + dot(vdir, rd) * v * 1.7);
  float I = prof * (0.35 + n) * pow(D, 3.0) * 2.4 / (0.35 + temp * 2.2);
  return vec4(c * I, clamp(prof * (0.5 + 0.5 * n), 0.0, 0.97));
}
void main(){
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  float el = uCam.x, yaw = uCam.y;
  vec3 ro = vec3(sin(yaw) * cos(el), sin(el), -cos(yaw) * cos(el)) * 15.0;
  vec3 fw = normalize(-ro), rt = normalize(cross(vec3(0.0, 1.0, 0.0), fw)), up = cross(fw, rt);
  vec3 v = normalize(fw * 1.3 + uv.x * rt + uv.y * up);
  vec3 p = ro, col = vec3(0.0); float al = 0.0;
  vec3 hc = cross(p, v); float h2 = dot(hc, hc);
  bool hole = false;
  for (int i = 0; i < 220; i++) {
    if (i >= uSteps) break;
    float r = length(p);
    float dt = clamp(0.07 * r, 0.03, 1.0);
    vec3 np = p + v * dt;
    v += -1.5 * h2 * p / pow(r, 5.0) * dt;
    if (p.y * np.y < 0.0) {
      vec3 ip = p + (np - p) * (p.y / (p.y - np.y));
      vec4 d = disk(ip, normalize(v));
      col += (1.0 - al) * d.rgb * d.a; al += (1.0 - al) * d.a;
    }
    p = np;
    if (r < 1.0) { hole = true; break; }
    if (r > 40.0 || al > 0.985) break;
  }
  if (!hole) col += (1.0 - al) * sky(normalize(v));
  col = 1.0 - exp(-col * 1.25);
  col = pow(col, vec3(0.88));
  gl_FragColor = vec4(col, 1.0);
}`;
  BG.register('blackhole', {
    replace: true, noFX: true, gl: true, overlay: true, glScale: 0.6, fps: 30,
    init(S) {
      S.data.words = S.data.words || []; S.data.warp = 0; S.data.moved = S.data.moved || new Set(); S.data.bt = 0;
      if (S.gl && !S.data.P) { try { const K = glKit(S.gl); S.data.K = K; S.data.P = K.prog(BH_FS); } catch (e) { console.warn('BH shader', e); S.data.fail = true; } }
      S.data.dust = Array.from({ length: 30 }, () => ({ a: rnd(0, TAU), r: rnd(0.3, 0.9), v: rnd(0.2, 0.6) }));
      // v24: Kacheln werden verschlungen, wenn ~20 s die Maus ruht
      S.data.idle = 0; S.data.eat = S.data.eat || []; S.data.gone = S.data.gone || []; S.data.nextEat = 0;
      S.data.wv = S.data.wv || 0;
      if (!S.data.keyHook) { S.data.keyHook = () => { S.data.idle = 0; }; for (const ev of ['keydown', 'wheel', 'touchstart', 'scroll']) document.addEventListener(ev, S.data.keyHook, { capture: true, passive: true }); }
    },
    eatOK() { return ['home', 'progress', 'achievements', 'shop'].includes(document.body.dataset.screen || 'home'); },
    // v2.0: realistischer Einfall – die Kachel umkreist das Loch auf einer flachen Bahn
    // (vorn / hinten), schrumpft und verschwindet am Ereignishorizont.
    styleEat(e, S) {
      const k = e.k, el = e.el, cx = S.w / 2, cy = S.h / 2, RH = Math.min(S.h * 0.2, S.w * 0.16);
      if (e.r0 === undefined) { e.r0 = Math.max(RH * 1.2, Math.hypot(e.cx - cx, e.cy - cy)); e.a0 = Math.atan2(e.cy - cy, e.cx - cx); }
      const ease = x => x * x * (3 - 2 * x);
      const r = RH * 0.9 + (e.r0 - RH * 0.9) * Math.pow(1 - k, 1.6);
      const a = e.a0 + e.dir * TAU * 2.2 * Math.pow(k, 1.5);
      const q = lerp(1, 0.3, ease(Math.min(1, k * 2.5)));
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * q;
      const behind = Math.sin(a) < 0 && k > 0.2;
      const sc = Math.max(0.03, Math.pow(1 - k, 1.25)) * (behind ? 0.88 : 1), sx = sc * (1 + 0.35 * k * Math.abs(Math.sin(a))), sy = sc * (1 - 0.25 * k);
      const rot = e.dir * k * k * 200;
      el.style.translate = `${(x - e.cx).toFixed(1)}px ${(y - e.cy).toFixed(1)}px`;
      el.style.scale = `${sx.toFixed(3)} ${sy.toFixed(3)}`;
      el.style.rotate = `${rot.toFixed(1)}deg`;
      el.style.opacity = (1 - Math.pow(k, 4)).toFixed(3);
      el.style.filter = k > 0.05 ? (behind ? `brightness(${(1 - k * 0.45).toFixed(2)})` : `brightness(${(1 + k * 0.7).toFixed(2)}) sepia(${(k * 0.5).toFixed(2)})`) : '';
      // hinter dem Loch: der Teil im Schatten wird ausgeblendet
      if (behind) {
        const w = el.offsetWidth, h = el.offsetHeight, th = -rot * Math.PI / 180, vx = cx - x, vy = cy - y;
        const lx = (vx * Math.cos(th) - vy * Math.sin(th)) / sx + w / 2, ly = (vx * Math.sin(th) + vy * Math.cos(th)) / sy + h / 2;
        const m = `radial-gradient(${(RH / sx).toFixed(0)}px ${(RH / sy).toFixed(0)}px at ${lx.toFixed(0)}px ${ly.toFixed(0)}px, transparent 97%, #000 100%)`;
        el.style.maskImage = m; el.style.webkitMaskImage = m;
      } else if (el.style.maskImage) { el.style.maskImage = ''; el.style.webkitMaskImage = ''; }
    },
    clearEat(el) { el.style.maskImage = ''; el.style.webkitMaskImage = ''; el.style.translate = ''; el.style.scale = ''; el.style.rotate = ''; el.style.opacity = ''; el.style.filter = ''; el.style.visibility = ''; el.removeAttribute('aria-hidden'); el.removeAttribute('inert'); },
    restoreAll(S, anim) {
      const D = S.data;
      if (!anim) { for (const e of D.eat.concat(D.gone)) this.clearEat(e.el); D.eat = []; D.gone = []; this.bhBar(S); return; }
      for (const e of D.gone) { e.el.style.visibility = ''; e.el.removeAttribute('aria-hidden'); e.el.removeAttribute('inert'); e.back = true; e.k = 1; D.eat.push(e); }
      D.gone = []; D.eat.forEach(e => { e.back = true; e.grab = false; }); D.idle = 0; this.bhBar(S);
      const s = BG.U.sound(); if (s && s.tone) [330, 440, 660].forEach((f, i) => s.tone({ freq: f, dur: 0.25, type: 'triangle', vol: 0.05, at: s.now ? s.now() + i * 0.08 : undefined }));
    },
    bhBar(S) {
      const D = S.data; let bar = document.getElementById('bg-tools');
      if (!D.gone.length) { if (bar && bar.classList.contains('bh-tools')) bar.remove(); return; }
      if (!bar) { bar = document.createElement('div'); bar.id = 'bg-tools'; bar.className = 'bg-tools bh-tools'; document.body.appendChild(bar); }
      const n = D.gone.length, txt = `🕳️ ${n} ${n === 1 ? 'Kachel' : 'Kacheln'} verschlungen – zurückholen`;
      let b = bar.querySelector('button');
      if (!b) { b = document.createElement('button'); b.type = 'button'; b.addEventListener('click', () => this.restoreAll(BG.current(), true)); bar.appendChild(b); }
      if (b.textContent !== txt) { b.textContent = txt; b.setAttribute('aria-label', `${n} vom Schwarzen Loch verschluckte Kacheln zurückholen`); }
    },
    eatStep(S) {
      const D = S.data, dt = Math.min(S.dt, 0.05);
      if (!this.eatOK()) { if (D.eat.length || D.gone.length) this.restoreAll(S, false); return; }
      D.idle += dt;
      if (D.idle > 12 && !S.mouse.down && !document.querySelector('#modal.open, .modal.open')) {
        D.nextEat -= dt;
        if (D.nextEat <= 0) {
          D.nextEat = rnd(1.2, 2.4);
          const busy = new Set(D.eat.concat(D.gone).map(e => e.el));
          const cand = S.boxes(40).filter(b => !b.top && !busy.has(b.el) && b.w * b.h < S.w * S.h * 0.25 && b.y + b.h > 0 && b.y < S.h);
          if (cand.length) {
            const b = pick(cand), prev = (b.el.style.translate || '0px 0px').split(' ').map(parseFloat);
            D.eat.push({ el: b.el, k: 0, cx: b.x + b.w / 2 - (prev[0] || 0), cy: b.y + b.h / 2 - (prev[1] || 0), dir: Math.random() < 0.5 ? -1 : 1, v: rnd(0.16, 0.24) });
            D.warp = 1;
          }
        }
      }
      // v2.2: Bewegung allein rettet nichts – die Kachel muss mit der Maus gefangen und gegen den Sog zurückgezogen werden
      D.eat = D.eat.filter(e => {
        if (!e.el.isConnected) return false;
        if (e.back) { e.k -= dt * 0.9; if (e.k <= 0) { this.clearEat(e.el); return false; } }
        else if (e.grab) { if (!S.mouse.down) e.grab = false; else e.k = Math.min(0.97, e.k + dt * e.v * 0.3 * (0.4 + e.k * 1.6)); }   // schwer: der Sog zieht weiter
        else { e.k += dt * e.v * (0.4 + e.k * 1.6); }
        if (e.k >= 1) { // verschlungen ist verschlungen – nur der Knopf holt es zurück
          e.el.style.visibility = 'hidden'; e.el.setAttribute('aria-hidden', 'true'); e.el.setAttribute('inert', ''); if (document.activeElement && e.el.contains(document.activeElement)) document.activeElement.blur();
          D.gone.push(e); this.bhBar(S); const s = BG.U.sound(); if (s && s.tone) s.tone({ freq: 70, dur: 0.5, type: 'sine', vol: 0.08 }); return false;
        }
        this.styleEat(e, S); return true;
      });
    },
    word(S, w) {
      if (!w || S.data.words.length > 14) return;
      const a = rnd(0, TAU), R = Math.hypot(S.w, S.h) * 0.55;
      S.data.words.push({ txt: w, a, r: R, r0: R, rot: rnd(-0.3, 0.3) });
      S.data.warp = 1;
    },
    pointer(S, type, p) {
      const D = S.data;
      if (type === 'move') { D.idle = 0; const g = D.eat.find(e => e.grab); if (g) { // zurückziehen: Bewegung weg vom Loch rettet die Kachel
          const d0 = Math.hypot(p.x - S.mouse.vx - S.w / 2, p.y - S.mouse.vy - S.h / 2), d1 = Math.hypot(p.x - S.w / 2, p.y - S.h / 2);
          g.k = Math.max(0, g.k - Math.max(0, d1 - d0) / 700 - Math.hypot(S.mouse.vx, S.mouse.vy) / 8000);
          if (g.k <= 0) { this.clearEat(g.el); D.eat.splice(D.eat.indexOf(g), 1); const s = BG.U.sound(); if (s && s.tone) s.tone({ freq: 520, dur: 0.2, type: 'triangle', vol: 0.05 }); }
        } return; }
      if (type !== 'down') return;
      D.idle = 0;
      if (!p.bg && p.e) { const e = D.eat.find(e => !e.back && e.el.contains(p.e.target)); if (e) {
        e.grab = true; const stop = ev => { ev.stopPropagation(); ev.preventDefault(); };
        document.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => document.removeEventListener('click', stop, true), 600);
        return true; } }
      if (p.bg) { this.word(S, S.someWord()); return true; }
    },
    screen(S) { this.unwarp(S); this.restoreAll(S, false); },
    unwarp(S) { S.data.wv = 0; const busy = new Set((S.data.eat || []).map(e => e.el)); for (const el of S.data.moved || []) if (!busy.has(el)) { el.style.translate = ''; el.style.scale = ''; } if (S.data.moved) S.data.moved.clear(); },
    destroy(S) { this.unwarp(S); this.restoreAll(S, false); if (S.data.keyHook) for (const ev of ['keydown', 'wheel', 'touchstart', 'scroll']) document.removeEventListener(ev, S.data.keyHook, { capture: true }); S.data.keyHook = null; },
    draw(S) {
      const { w, h, t, dt } = S, D = S.data, cx = w / 2, cy = h / 2;
      const yaw = S.mouse.inside ? (S.mouse.x / w - 0.5) * 0.25 : Math.sin(t * 0.05) * 0.1;
      D.yaw = D.yaw == null ? yaw : lerp(D.yaw, yaw, 0.03);
      if (S.gl && D.P) {
        const gl = S.gl, u = D.P.use();
        gl.viewport(0, 0, S.cv.width, S.cv.height);
        gl.uniform2f(u.uRes, S.cv.width, S.cv.height); gl.uniform1f(u.uT, t);
        gl.uniform1i(u.uSteps, Math.round(80 + 120 * S.q)); gl.uniform2f(u.uCam, 0.11 + Math.sin(t * 0.07) * 0.02, D.yaw);
        D.K.draw();
      } else {
        const ctx = S.ctx; ctx.fillStyle = '#020205'; ctx.fillRect(0, 0, w, h);
        const R = Math.min(w, h) * 0.12;
        ctx.globalCompositeOperation = 'lighter';
        ctx.save(); ctx.translate(cx, cy); ctx.scale(1, 0.18);
        const g = ctx.createRadialGradient(0, 0, R * 1.2, 0, 0, R * 4.5); g.addColorStop(0, 'rgba(255,240,210,.95)'); g.addColorStop(0.3, 'rgba(255,150,50,.7)'); g.addColorStop(1, 'rgba(120,20,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * 4.5, 0, TAU); ctx.fill(); ctx.restore();
        const g2 = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.7); g2.addColorStop(0, 'rgba(255,220,170,.9)'); g2.addColorStop(1, 'rgba(255,120,40,0)');
        ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(cx, cy, R * 1.7, 0, TAU); ctx.fill();
        ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill();
      }
      // Wörter fallen spiralförmig hinein
      const o = S.octx; if (!o) return;
      o.clearRect(0, 0, w, h);
      D.warp = Math.max(0, D.warp - dt * 0.6);
      o.textAlign = 'center'; o.textBaseline = 'middle';
      D.words = D.words.filter(wd => {
        const k = wd.r / wd.r0;
        wd.r -= (30 + 9000 / Math.max(20, wd.r)) * dt;
        wd.a += (0.15 + 90 / Math.max(30, wd.r)) * dt;
        if (wd.r < 18) return false;
        const x = cx + Math.cos(wd.a) * wd.r, y = cy + Math.sin(wd.a) * wd.r * 0.55;
        o.save(); o.translate(x, y); o.rotate(wd.a + Math.PI / 2 + wd.rot * k);
        o.scale(Math.max(0.15, k) * (1 + (1 - k) * 0.6), Math.max(0.1, k));
        o.globalAlpha = clamp(k * 3, 0, 1);
        o.font = 'bold 26px system-ui';
        o.fillStyle = `rgb(255,${Math.round(150 + 105 * k)},${Math.round(80 + 175 * k)})`;
        o.shadowColor = 'rgba(255,170,80,.9)'; o.shadowBlur = 12;
        o.fillText(wd.txt, 0, 0); o.restore();
        return true;
      });
      // v2.0: Solange du aktiv bist, bleiben die Kacheln ruhig. Erst nach ein paar Sekunden
      // Ruhe verzieht das Loch das Menü sanft – danach beginnt es, Kacheln zu verschlingen.
      if (!S.frozenNow) this.eatStep(S);
      const want = S.frozenNow || !this.eatOK() ? 0 : clamp((D.idle - 5) / 5, 0, 1);
      D.wv = want > D.wv ? Math.min(want, D.wv + dt * 0.35) : Math.max(want, D.wv - dt * 3);
      if (D.wv > 0.002) {
        const maxd = Math.hypot(w, h) * 0.6, busy = new Set(D.eat.concat(D.gone).map(e => e.el)), e2 = D.wv * D.wv * (3 - 2 * D.wv);
        for (const b of S.boxes(30)) {
          if (b.top || busy.has(b.el)) continue;
          const prev = (b.el.style.translate || '0px 0px').split(' ').map(parseFloat);
          const bx = b.x + b.w / 2 - (prev[0] || 0), by = b.y + b.h / 2 - (prev[1] || 0);
          const dx = cx - bx, dy = cy - by, d = Math.hypot(dx, dy) || 1, f = clamp(1 - d / maxd, 0, 1);
          const m = 34 * e2 * f;
          b.el.style.translate = `${(dx / d * m).toFixed(1)}px ${(dy / d * m).toFixed(1)}px`;
          b.el.style.scale = `${(1 - 0.05 * e2 * f).toFixed(3)} ${(1 - 0.03 * e2 * f).toFixed(3)}`;
          D.moved.add(b.el);
        }
      } else if (D.moved.size) { const busy = new Set(D.eat.concat(D.gone).map(e => e.el)); for (const el of D.moved) if (!busy.has(el)) { el.style.translate = ''; el.style.scale = ''; } D.moved.clear(); }
    },
    resize(S) { this.init(S); }
  });

  // =====================================================================
  // MAGIC FLUID – echte Strömungssimulation (Navier-Stokes auf der
  // Grafikkarte). Maus bewegt die Flüssigkeit, gedrückt halten = Strahl.
  // Die Kacheln sind „Flüssigglas“: an ihren Kanten wird das Bild darunter
  // wirklich gebrochen (Linsen-Effekt mit Farbsaum), kein CSS-Blur.
  // =====================================================================
  const FL = {
    advect: `uniform sampler2D uVel, uSrc; uniform vec2 uTex; uniform float uDt, uDiss; varying vec2 vUv;
      void main(){ vec2 c = vUv - uDt * texture2D(uVel, vUv).xy * uTex; gl_FragColor = uDiss * texture2D(uSrc, c); }`,
    div: `uniform sampler2D uVel; uniform vec2 uTex; varying vec2 vUv;
      void main(){ float L = texture2D(uVel, vUv - vec2(uTex.x, 0.0)).x, R = texture2D(uVel, vUv + vec2(uTex.x, 0.0)).x;
        float B = texture2D(uVel, vUv - vec2(0.0, uTex.y)).y, T = texture2D(uVel, vUv + vec2(0.0, uTex.y)).y;
        gl_FragColor = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0); }`,
    curl: `uniform sampler2D uVel; uniform vec2 uTex; varying vec2 vUv;
      void main(){ float L = texture2D(uVel, vUv - vec2(uTex.x, 0.0)).y, R = texture2D(uVel, vUv + vec2(uTex.x, 0.0)).y;
        float B = texture2D(uVel, vUv - vec2(0.0, uTex.y)).x, T = texture2D(uVel, vUv + vec2(0.0, uTex.y)).x;
        gl_FragColor = vec4(0.5 * (R - L - T + B), 0.0, 0.0, 1.0); }`,
    vort: `uniform sampler2D uVel, uCurl; uniform vec2 uTex; uniform float uC, uDt; varying vec2 vUv;
      void main(){ float L = texture2D(uCurl, vUv - vec2(uTex.x, 0.0)).x, R = texture2D(uCurl, vUv + vec2(uTex.x, 0.0)).x;
        float B = texture2D(uCurl, vUv - vec2(0.0, uTex.y)).x, T = texture2D(uCurl, vUv + vec2(0.0, uTex.y)).x, C = texture2D(uCurl, vUv).x;
        vec2 f = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L)); f /= length(f) + 0.0001; f *= uC * C; f.y *= -1.0;
        vec2 v = texture2D(uVel, vUv).xy + f * uDt; gl_FragColor = vec4(clamp(v, -1000.0, 1000.0), 0.0, 1.0); }`,
    press: `uniform sampler2D uP, uDiv; uniform vec2 uTex; varying vec2 vUv;
      void main(){ float L = texture2D(uP, vUv - vec2(uTex.x, 0.0)).x, R = texture2D(uP, vUv + vec2(uTex.x, 0.0)).x;
        float B = texture2D(uP, vUv - vec2(0.0, uTex.y)).x, T = texture2D(uP, vUv + vec2(0.0, uTex.y)).x;
        gl_FragColor = vec4((L + R + B + T - texture2D(uDiv, vUv).x) * 0.25, 0.0, 0.0, 1.0); }`,
    grad: `uniform sampler2D uP, uVel; uniform vec2 uTex; varying vec2 vUv;
      void main(){ float L = texture2D(uP, vUv - vec2(uTex.x, 0.0)).x, R = texture2D(uP, vUv + vec2(uTex.x, 0.0)).x;
        float B = texture2D(uP, vUv - vec2(0.0, uTex.y)).x, T = texture2D(uP, vUv + vec2(0.0, uTex.y)).x;
        vec2 v = texture2D(uVel, vUv).xy - vec2(R - L, T - B); gl_FragColor = vec4(v, 0.0, 1.0); }`,
    scale: `uniform sampler2D uSrc; uniform float uK; varying vec2 vUv; void main(){ gl_FragColor = uK * texture2D(uSrc, vUv); }`,
    splat: `uniform sampler2D uSrc; uniform float uAsp, uRad; uniform vec2 uPt; uniform vec3 uCol; varying vec2 vUv;
      void main(){ vec2 p = vUv - uPt; p.x *= uAsp; vec3 s = exp(-dot(p, p) / uRad) * uCol; gl_FragColor = vec4(texture2D(uSrc, vUv).xyz + s, 1.0); }`,
    show: `uniform sampler2D uDye; uniform vec2 uRes; uniform float uScale; uniform int uN; uniform vec4 uB[12]; uniform float uR[12]; varying vec2 vUv;
      float sdb(vec2 p, vec4 b, float r){ vec2 c = b.xy + b.zw * 0.5; vec2 q = abs(p - c) - b.zw * 0.5 + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
      vec3 dye(vec2 uv){ vec3 c = texture2D(uDye, uv).rgb; c = 1.0 - exp(-c * 2.3); float l = dot(c, vec3(0.299, 0.587, 0.114)); return max(vec3(0.0), mix(vec3(l), c, 1.45)); }
      vec3 glowAt(vec2 uv){ vec2 o = 6.0 / uRes; return (texture2D(uDye, uv + vec2(o.x, 0.0) * 3.0).rgb + texture2D(uDye, uv - vec2(o.x, 0.0) * 3.0).rgb + texture2D(uDye, uv + vec2(0.0, o.y) * 3.0).rgb + texture2D(uDye, uv - vec2(0.0, o.y) * 3.0).rgb) * 0.25; }
      void main(){
        vec2 css = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uScale, size = uRes / uScale;
        vec3 base = vec3(0.024, 0.024, 0.06) + vec3(0.03, 0.02, 0.06) * (1.0 - vUv.y);
        vec3 col = base + dye(vUv) + (1.0 - exp(-glowAt(vUv) * 1.2)) * 0.35;
        for (int i = 0; i < 12; i++) {
          if (i >= uN) break;
          vec4 b = uB[i]; float r = uR[i];
          float d = sdb(css, b, r);
          if (d > 22.0) continue;
          if (d > 0.0) { float sh = sdb(css - vec2(0.0, 8.0), b, r); col *= 1.0 - 0.35 * smoothstep(22.0, 0.0, sh); continue; }
          vec2 e = vec2(1.0, 0.0);
          vec2 n = normalize(vec2(sdb(css + e.xy, b, r) - sdb(css - e.xy, b, r), sdb(css + e.yx, b, r) - sdb(css - e.yx, b, r)) + 1e-5);
          float t = clamp(-d / 26.0, 0.0, 1.0);
          float bend = pow(1.0 - t, 2.2) * 30.0;
          vec2 off = n * bend / size; off.y = -off.y;
          vec3 g = vec3(dye(vUv + off * 1.0).r, dye(vUv + off * 1.15).g, dye(vUv + off * 1.3).b);
          col = (base + g) * 0.42 + vec3(0.035, 0.035, 0.06);
          float rim = smoothstep(2.5, 0.0, abs(d + 1.2));
          float lit = 0.3 + 0.7 * max(0.0, dot(n, normalize(vec2(-0.6, -0.8))));
          col += rim * lit * 0.55 + pow(1.0 - t, 5.0) * 0.10;
          col += vec3(1.0) * 0.06 * smoothstep(0.0, 1.0, 1.0 - (css.y - b.y) / max(1.0, b.w * 0.35)) * step(css.y - b.y, b.w * 0.35) * (1.0 - t) ;
          break;
        }
        gl_FragColor = vec4(col, 1.0);
      }`
  };
  function hsv(h, s, v) { const f = n => { const k = (n + h * 6) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); }; return [f(5), f(3), f(1)]; }
  BG.register('fluid', {
    replace: true, noFX: true, gl: true, glScale: 1, fps: 60,
    init(S) {
      const gl = S.gl, D = S.data;
      D.splats = []; D.rt = 0;
      if (!gl || D.fail) return;
      try {
        if (!D.K) {
          D.K = glKit(gl);
          D.P = {}; for (const k in FL) D.P[k] = D.K.prog(FL[k]);
          const hf = gl.getExtension('OES_texture_half_float'); gl.getExtension('OES_texture_half_float_linear');
          const fl = gl.getExtension('OES_texture_float'); gl.getExtension('OES_texture_float_linear');
          D.type = hf ? hf.HALF_FLOAT_OES : fl ? gl.FLOAT : null;
          if (!D.type) throw new Error('keine Gleitkomma-Texturen');
        }
        const asp = S.w / S.h, sim = Math.round(96 + 32 * S.q), dye = Math.round(256 + 384 * S.q);
        const res = n => asp >= 1 ? [Math.round(n * asp), n] : [n, Math.round(n / asp)];
        const mk = (w2, h2) => {
          const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w2, h2, 0, gl.RGBA, D.type, null);
          const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
          if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Framebuffer');
          gl.viewport(0, 0, w2, h2); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
          return { tex, fb, w: w2, h: h2 };
        };
        const dbl = (w2, h2) => { let a = mk(w2, h2), b = mk(w2, h2); return { get r() { return a; }, get w() { return b; }, swap() { const x = a; a = b; b = x; }, W: w2, H: h2 }; };
        const [sw, sh] = res(sim), [dw, dh] = res(dye);
        D.vel = dbl(sw, sh); D.dye = dbl(dw, dh); D.pr = dbl(sw, sh); D.dv = mk(sw, sh); D.cu = mk(sw, sh);
        D.ok = true; document.documentElement.dataset.fluidgl = 'on';
        for (let i = 0; i < 5; i++) this.randomSplat(S);
      } catch (e) { console.warn('Fluid', e); D.fail = true; D.ok = false; delete document.documentElement.dataset.fluidgl; }
    },
    destroy() { delete document.documentElement.dataset.fluidgl; },
    cfg() { return { own: Store.get('bgx_fluidOwn', 60) / 100, rand: Store.get('bgx_fluidRandom', 40) / 100, life: Store.get('bgx_fluidLife', 8), size: Store.get('bgx_fluidSize', 35) / 60 }; },
    randomSplat(S) {
      const k = this.cfg().size, c = hsv(Math.random(), 1, 1), a = rnd(0, TAU), f = rnd(400, 900) * k;
      S.data.splats.push({ x: rnd(0.1, 0.9), y: rnd(0.1, 0.9), dx: Math.cos(a) * f, dy: Math.sin(a) * f, c: c.map(v => v * 0.8), r: 0.0035 * k * k });
    },
    pointer(S, type, p) {
      const D = S.data, c = this.cfg();
      if (type === 'down' && p.bg) { D.jet = true; D.jc = hsv(Math.random(), 1, 1); D.jd = [0, 1]; return true; }
      if (type === 'up') D.jet = false;
      if (type === 'move' && c.own > 0) {
        const dx = S.mouse.vx || 0, dy = S.mouse.vy || 0;
        if (Math.abs(dx) + Math.abs(dy) < 0.5) return;
        if (D.jet) { const l = Math.hypot(dx, dy); D.jd = [dx / l, -dy / l]; }
        D.hue = ((D.hue || Math.random()) + 0.002) % 1;
        const col = hsv(D.hue, 1, 1).map(v => v * 0.34 * c.own);
        D.splats.push({ x: p.x / S.w, y: 1 - p.y / S.h, dx: dx / S.w * 5000 * c.own * c.size, dy: -dy / S.h * 5000 * c.own * c.size, c: col, r: 0.0025 * c.size * c.size });
      }
    },
    splat(S, s) {
      const gl = S.gl, D = S.data, P = D.P.splat, u = P.use(), asp = S.w / S.h;
      gl.uniform1f(u.uAsp, asp); gl.uniform2f(u.uPt, s.x, s.y); gl.uniform1f(u.uRad, s.r * (asp > 1 ? asp : 1));
      gl.uniform1i(u.uSrc, 0);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, D.vel.r.tex);
      gl.uniform3f(u.uCol, s.dx, s.dy, 0); this.to(S, D.vel.w); D.K.draw(); D.vel.swap();
      gl.bindTexture(gl.TEXTURE_2D, D.dye.r.tex);
      gl.uniform3f(u.uCol, s.c[0], s.c[1], s.c[2]); this.to(S, D.dye.w); D.K.draw(); D.dye.swap();
    },
    to(S, t) { const gl = S.gl; if (t) { gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.viewport(0, 0, t.w, t.h); } else { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, S.cv.width, S.cv.height); } },
    tex(S, unit, t) { const gl = S.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t.tex); return unit; },
    draw(S) {
      const D = S.data;
      if (!D.ok) { const ctx = S.ctx || null; if (ctx) { ctx.fillStyle = '#06060f'; ctx.fillRect(0, 0, S.w, S.h); } return; }
      const gl = S.gl, P = D.P, dt = Math.min(S.dt || 1 / 60, 1 / 30), c = this.cfg();
      gl.disable(gl.BLEND);
      // zufällige Farbtropfen
      D.rt += dt * c.rand * 1.2;
      while (D.rt > 1) { D.rt -= 1; this.randomSplat(S); }
      if (D.jet && S.mouse.down) { const jc = D.jc.map(v => v * 0.35); D.splats.push({ x: S.mouse.x / S.w, y: 1 - S.mouse.y / S.h, dx: D.jd[0] * 1400 * c.size, dy: D.jd[1] * 1400 * c.size, c: jc, r: 0.0015 * c.size * c.size }); }
      for (const s of D.splats.splice(0, 40)) this.splat(S, s);
      D.splats.length = 0;
      const vt = [1 / D.vel.W, 1 / D.vel.H];
      let u;
      // Wirbel
      u = P.curl.use(); gl.uniform2f(u.uTex, ...vt); gl.uniform1i(u.uVel, this.tex(S, 0, D.vel.r)); this.to(S, D.cu); D.K.draw();
      u = P.vort.use(); gl.uniform2f(u.uTex, ...vt); gl.uniform1i(u.uVel, this.tex(S, 0, D.vel.r)); gl.uniform1i(u.uCurl, this.tex(S, 1, D.cu)); gl.uniform1f(u.uC, 22); gl.uniform1f(u.uDt, dt); this.to(S, D.vel.w); D.K.draw(); D.vel.swap();
      u = P.div.use(); gl.uniform2f(u.uTex, ...vt); gl.uniform1i(u.uVel, this.tex(S, 0, D.vel.r)); this.to(S, D.dv); D.K.draw();
      u = P.scale.use(); gl.uniform1f(u.uK, 0.8); gl.uniform1i(u.uSrc, this.tex(S, 0, D.pr.r)); this.to(S, D.pr.w); D.K.draw(); D.pr.swap();
      u = P.press.use(); gl.uniform2f(u.uTex, ...vt); gl.uniform1i(u.uDiv, this.tex(S, 1, D.dv));
      const it = Math.round(8 + 14 * S.q);
      for (let i = 0; i < it; i++) { gl.uniform1i(u.uP, this.tex(S, 0, D.pr.r)); this.to(S, D.pr.w); D.K.draw(); D.pr.swap(); }
      u = P.grad.use(); gl.uniform2f(u.uTex, ...vt); gl.uniform1i(u.uP, this.tex(S, 0, D.pr.r)); gl.uniform1i(u.uVel, this.tex(S, 1, D.vel.r)); this.to(S, D.vel.w); D.K.draw(); D.vel.swap();
      // Transport
      u = P.advect.use(); gl.uniform2f(u.uTex, ...vt); gl.uniform1f(u.uDt, dt);
      gl.uniform1i(u.uVel, this.tex(S, 0, D.vel.r)); gl.uniform1i(u.uSrc, this.tex(S, 0, D.vel.r)); gl.uniform1f(u.uDiss, Math.pow(0.35, dt)); this.to(S, D.vel.w); D.K.draw(); D.vel.swap();
      gl.uniform1i(u.uVel, this.tex(S, 0, D.vel.r)); gl.uniform1i(u.uSrc, this.tex(S, 1, D.dye.r)); gl.uniform1f(u.uDiss, Math.pow(0.02, dt / Math.max(1, c.life))); this.to(S, D.dye.w); D.K.draw(); D.dye.swap();
      // Anzeige mit Flüssigglas-Kacheln
      D.bt = (D.bt || 0) - dt;
      // v2.4: das eingefrorene Bild im Spiel bekommt frische Kacheln (sonst blieben die leeren Glas-Rahmen der Startseite stehen)
      if (S.frozenNow) D.bt = 0;
      if (D.bt <= 0) { D.bx = S.boxes(12).filter(b => !b.top).slice(0, 12); D.bt = 0.1; }
      u = P.show.use();
      gl.uniform1i(u.uDye, this.tex(S, 0, D.dye.r)); gl.uniform2f(u.uRes, S.cv.width, S.cv.height); gl.uniform1f(u.uScale, S.cv.width / S.w);
      const B = new Float32Array(48), R = new Float32Array(12);
      (D.bx || []).forEach((b, i) => { B.set([b.x, b.y, b.w, b.h], i * 4); R[i] = Math.min(b.r || 0, b.w / 2, b.h / 2); });
      gl.uniform1i(u.uN, (D.bx || []).length); gl.uniform4fv(u.uB, B); gl.uniform1fv(u.uR, R);
      this.to(S, null); D.K.draw();
    },
    resize(S) { const D = S.data; D.ok = false; D.vel = D.dye = null; this.init(S); }
  });
  if (typeof BGExtras !== 'undefined') BGExtras.add('fluid', '💧 Magic Fluid', host => {
    BGExtras.ui.slider(host, 'Wie stark bewegt deine Maus die Flüssigkeit?', 'bgx_fluidOwn', 0, 100, 5, 60, v => v ? v + ' %' : 'aus');
    BGExtras.ui.slider(host, 'Wie viel entsteht von allein (zufällig)?', 'bgx_fluidRandom', 0, 100, 5, 40, v => v ? v + ' %' : 'nichts');
    BGExtras.ui.slider(host, 'Wie groß sind die Farbwolken?', 'bgx_fluidSize', 10, 100, 5, 35, v => v <= 25 ? v + ' % · klein' : v <= 60 ? v + ' % · mittel' : v + ' % · groß');
    BGExtras.ui.slider(host, 'Wie lange bleibt die Farbe sichtbar?', 'bgx_fluidLife', 1, 30, 1, 8, v => v + ' s');
    host.insertAdjacentHTML('beforeend', '<p class="hint">Tipp: Auf der freien Fläche gedrückt halten und ziehen erzeugt einen Farbstrahl. Die Kacheln brechen das Licht wie echtes Glas.</p>');
  });

  // =====================================================================
  // TAGESZEIT (live) – Himmel, Sonne, Mond und sogar die Kacheln folgen
  // dem echten Sonnenstand. Mit Wetter (optional) von open-meteo.com.
  // =====================================================================
  const RAD = Math.PI / 180;
  function sunPos(date, lat, lon) {
    const d = (date.getTime() / 864e5) + 2440587.5 - 2451545.0;
    const g = (357.529 + 0.98560028 * d) * RAD, q = 280.459 + 0.98564736 * d;
    const L = (q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * RAD, e = (23.439 - 0.00000036 * d) * RAD;
    const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(e) * Math.sin(L));
    const gmst = (18.697374558 + 24.06570982441908 * d) % 24, lst = (gmst * 15 + lon) * RAD, H = lst - ra;
    const la = lat * RAD, alt = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(H));
    const az = Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(la) - Math.sin(la) * Math.cos(H));
    return { el: alt / RAD, az: ((az / RAD) + 360) % 360 };
  }
  const SKY = [ // Sonnenhöhe → [oben, Horizont]
    [-18, '#04061a', '#0c1430'], [-10, '#0a1238', '#22305e'], [-4, '#1c2a64', '#c0607a'], [0, '#3a4a8a', '#ff8a4a'],
    [4, '#4a74c0', '#ffb070'], [10, '#3f86dc', '#cfe6ff'], [30, '#2f7ce0', '#bfe2ff'], [90, '#2a74d8', '#b8deff']
  ];
  const hex = c => BG.U.hexToRgb(c);
  const mixc = (a, b, k) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * clamp(k, 0, 1)).toString(16).padStart(2, '0')).join(''); };
  function skyAt(el) {
    for (let i = 1; i < SKY.length; i++) if (el <= SKY[i][0]) { const a = SKY[i - 1], b = SKY[i], k = (el - a[0]) / (b[0] - a[0]); return [mixc(a[1], b[1], k), mixc(a[2], b[2], k)]; }
    return [SKY[0][1], SKY[0][2]];
  }
  function dayLoc() { return Store.get('bgx_dayLoc', { lat: 51.2, lon: 10.4, name: 'Mitte Deutschlands' }); }
  const WEATHER_TXT = c => c == null ? '' : c === 0 ? 'klar' : c <= 3 ? 'teils bewölkt' : c <= 48 ? 'neblig' : c <= 67 ? 'Regen' : c <= 77 ? 'Schnee' : c <= 82 ? 'Schauer' : c <= 86 ? 'Schneeschauer' : 'Gewitter';
  async function fetchWeather(force) {
    if (Store.get('bgx_dayWeather', 'off') !== 'on') return null;
    const loc = dayLoc(), cache = Store.get('bgx_dayWx', null);
    if (!force && cache && Date.now() - cache.at < 30 * 60e3 && cache.lat === loc.lat && cache.lon === loc.lon) return cache;
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat.toFixed(2)}&longitude=${loc.lon.toFixed(2)}&current=cloud_cover,precipitation,weather_code,wind_speed_10m`;
      const r = await fetch(url, { cache: 'no-store' }); if (!r.ok) throw new Error(r.status);
      const j = await r.json(), c = j.current || {};
      const wx = { at: Date.now(), lat: loc.lat, lon: loc.lon, cloud: c.cloud_cover ?? 30, rain: c.precipitation ?? 0, code: c.weather_code ?? 0, wind: c.wind_speed_10m ?? 10 };
      Store.set('bgx_dayWx', wx); return wx;
    } catch (e) { return cache || null; }
  }
  const DAY_VARS = ['--bg', '--panel', '--panel-2', '--text', '--muted', '--border', '--primary', '--primary-2', '--primary-soft', '--kb-bg', '--key-off', '--key-off-text', '--shadow', '--danger', '--danger-soft', '--ok', '--day-top1', '--day-top2'];
  BG.register('daylight', {
    replace: true, noFX: true, fps: 30,
    init(S) {
      const D = S.data; D.clouds = D.clouds || []; D.stars = Array.from({ length: 140 }, () => ({ x: rnd(0, 1), y: rnd(0, 0.7), p: rnd(0, 6), s: rnd(0.6, 1.8) }));
      D.rain = []; D.vt = 0; D.wx = Store.get('bgx_dayWx', null);
      fetchWeather().then(w => { if (w) D.wx = w; });
      D.wxTimer = setInterval(() => fetchWeather().then(w => { if (w) D.wx = w; }), 15 * 60e3);
    },
    destroy(S) {
      clearInterval(S.data.wxTimer);
      const st = document.documentElement.style; DAY_VARS.forEach(v => st.removeProperty(v)); st.removeProperty('color-scheme');
      const i = DARK_THEMES.indexOf('daylight'); if (i >= 0) DARK_THEMES.splice(i, 1);
    },
    now(S) { return new Date(Date.now() + (S.data.offset || 0) * 3600e3); },
    applyVars(S, el, warm) {
      const day = clamp((el + 5) / 12, 0, 1), dark = day < 0.5;
      const st = document.documentElement.style;
      const V = dark ? {
        '--bg': mixc('#060a1c', '#1a2448', day * 2), '--panel': mixc('#121a32', '#1c2646', day * 2), '--panel-2': mixc('#161f3c', '#222c52', day * 2),
        '--text': '#eef2ff', '--muted': '#a4aed0', '--border': '#2c3864', '--primary': mixc('#7aa0ff', '#ff9a5a', warm), '--primary-2': '#ffcf6a', '--primary-soft': '#26305a',
        '--kb-bg': '#0a0f22', '--key-off': '#222a4a', '--key-off-text': '#8a94bc', '--shadow': '0 6px 22px rgba(0,0,0,.35)', '--danger': '#ff6b70', '--danger-soft': '#45242a', '--ok': '#3ccf8e'
      } : {
        '--bg': mixc('#ffe8d6', '#eaf4ff', clamp((el - 2) / 12, 0, 1)), '--panel': mixc('#fff6ee', '#ffffff', 1 - warm), '--panel-2': mixc('#fff0e2', '#f4f8ff', 1 - warm),
        '--text': '#1a2a3a', '--muted': '#5a6a7a', '--border': mixc('#f4d4bc', '#cfe0f2', 1 - warm), '--primary': mixc('#e8702a', '#2a8cf0', 1 - warm), '--primary-2': '#ff9a3a', '--primary-soft': mixc('#ffe2cc', '#dcecff', 1 - warm),
        '--kb-bg': '#1a2a3a', '--key-off': '#dfe8f2', '--key-off-text': '#6a7a8a', '--shadow': '0 6px 20px rgba(20,60,120,.12)', '--danger': '#e5484d', '--danger-soft': '#ffe4e5', '--ok': '#22a06b'
      };
      const [top, hor] = skyAt(el); V['--day-top1'] = top; V['--day-top2'] = hor;
      const sig = JSON.stringify(V); if (S.data.sig === sig) return; S.data.sig = sig;
      for (const k in V) st.setProperty(k, V[k]);
      st.setProperty('color-scheme', dark ? 'dark' : 'light');
      const i = DARK_THEMES.indexOf('daylight');
      if (dark && i < 0) DARK_THEMES.push('daylight'); if (!dark && i >= 0) DARK_THEMES.splice(i, 1);
      Readable.apply(V);   // Schriftfarben passend zur Uhrzeit
    },
    draw(S) {
      const { ctx, w, h, t, dt } = S, D = S.data, loc = dayLoc(), now = this.now(S), sp = sunPos(now, loc.lat, loc.lon), el = sp.el;
      D.sun = sp;
      const warm = Math.exp(-Math.pow((el - 2) / 7, 2));
      D.vt -= dt; if (D.vt <= 0) { this.applyVars(S, el, warm); D.vt = 5; }
      const [top, hor] = skyAt(el), horizon = h * 0.78;
      const g = ctx.createLinearGradient(0, 0, 0, horizon); g.addColorStop(0, top); g.addColorStop(1, hor); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      // Sterne
      const night = clamp((-el - 4) / 8, 0, 1);
      if (night > 0) { for (const s of D.stars) { ctx.globalAlpha = night * (0.5 + 0.5 * Math.sin(t * 1.5 + s.p)); ctx.fillStyle = '#fff'; ctx.fillRect(s.x * w, s.y * h, s.s, s.s); } ctx.globalAlpha = 1; }
      // Sonne: Azimut 60°…300° über die Breite, Höhe nach oben
      const sx = clamp((sp.az - 60) / 240, -0.1, 1.1) * w, sy = horizon - (el / 62) * horizon * 0.95;
      if (el > -8) {
        const sr = 26 + warm * 10;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = clamp((el + 8) / 8, 0, 1);
        ctx.drawImage(glow(warm > 0.3 ? 'rgba(255,150,60,.7)' : 'rgba(255,250,220,.6)', 128), sx - sr * 6, sy - sr * 6, sr * 12, sr * 12);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = warm > 0.3 ? mixc('#fff4d0', '#ff8a3a', warm) : '#fffbe8'; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.fill();
        ctx.globalAlpha = 1;
      }
      // Mond (echte Phase)
      if (el < 4) {
        const mx = w - sx, my = h * 0.2 + Math.abs(sx / w - 0.5) * h * 0.2, mr = 22, ph = BG.U.moonPhase(now);
        ctx.globalAlpha = clamp((4 - el) / 8, 0, 1);
        ctx.drawImage(glow('rgba(230,235,255,.35)', 64), mx - 70, my - 70, 140, 140);
        ctx.fillStyle = '#f2f0e6'; ctx.beginPath(); ctx.arc(mx, my, mr, 0, TAU); ctx.fill();
        const off = 2 * mr * (ph < 0.5 ? ph * 2 : (1 - ph) * 2) * (ph < 0.5 ? -1 : 1);
        ctx.save(); ctx.beginPath(); ctx.arc(mx, my, mr + 0.5, 0, TAU); ctx.clip(); ctx.fillStyle = top; ctx.globalAlpha *= 0.92; ctx.beginPath(); ctx.arc(mx + off, my, mr + 1, 0, TAU); ctx.fill(); ctx.restore();
        ctx.globalAlpha = 1;
      }
      // Wolken je nach Wetter
      const wx = D.wx, cover = wx ? wx.cloud / 100 : 0.3, want = Math.round(2 + cover * 10 * Math.max(0.4, S.q));
      while (D.clouds.length < want) { const wd = rnd(180, 380); D.clouds.push({ x: D.clouds.length ? -wd : rnd(0, w), y: rnd(0.04, 0.4) * h, wd, v: rnd(6, 14) * (wx ? 0.6 + wx.wind / 20 : 1), seed: Math.floor(rnd(1, 999)) }); }
      if (D.clouds.length > want) D.clouds.length = want;
      const lightK = clamp((el + 6) / 16, 0.12, 1), cTop = mixc('#3a4260', mixc('#ffd0b0', '#ffffff', 1 - warm), lightK), cBot = mixc('#20263a', mixc('#c07a7a', '#c8d4e4', 1 - warm), lightK);
      const grey = wx && (wx.rain > 0 || wx.code >= 51) ? 0.45 : 0;
      for (const c of D.clouds) {
        c.x += c.v * dt; if (c.x > w + 20) { c.x = -c.wd; c.y = rnd(0.04, 0.4) * h; }
        const key = 'c' + c.seed + cTop + grey;
        const img = S.cache(key, c.wd, c.wd * 0.5, g2 => {
          const r = BG.U.seeded(c.seed);
          for (let i = 0; i < 12; i++) { const x = c.wd * (0.15 + 0.7 * r()), y = c.wd * 0.5 * (0.45 + 0.25 * r()), r2 = c.wd * (0.08 + 0.12 * r()); const gr = g2.createRadialGradient(x, y - r2 * 0.4, 1, x, y, r2); gr.addColorStop(0, mixc(cTop, '#7a8090', grey)); gr.addColorStop(0.7, mixc(cBot, '#5a6070', grey)); gr.addColorStop(1, BG.U.clear(mixc(cBot, '#5a6070', grey))); g2.fillStyle = gr; g2.beginPath(); g2.arc(x, y, r2, 0, TAU); g2.fill(); }
        });
        ctx.drawImage(img, c.x, c.y, c.wd, c.wd * 0.5);
      }
      if (S._cache && Object.keys(S._cache).length > 60) S._cache = {};
      // Landschaft (vom Himmel eingefärbt)
      const land = mixc('#0a1020', mixc('#5a3a4a', '#4f8a4a', 1 - warm), lightK), land2 = mixc('#060a14', mixc('#3a2a3a', '#3f7a3a', 1 - warm), lightK);
      ctx.fillStyle = land; ctx.beginPath(); ctx.moveTo(0, horizon);
      for (let x = 0; x <= w + 8; x += 8) ctx.lineTo(x, horizon - 40 * (0.6 * noise(x * 0.004, 2) + 0.4 * noise(x * 0.012, 5)));
      ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.fill();
      ctx.fillStyle = land2; ctx.beginPath(); ctx.moveTo(0, h);
      for (let x = 0; x <= w + 8; x += 8) ctx.lineTo(x, horizon + 30 - 30 * noise(x * 0.006, 9));
      ctx.lineTo(w, h); ctx.fill();
      // Fenster leuchten nachts in kleinen Häusern
      for (let i = 0; i < 5; i++) { const x = w * (0.1 + i * 0.2), y = horizon + 30 - 30 * noise(x * 0.006, 9); ctx.fillStyle = land2; ctx.fillRect(x - 14, y - 22, 28, 24); ctx.beginPath(); ctx.moveTo(x - 18, y - 22); ctx.lineTo(x, y - 38); ctx.lineTo(x + 18, y - 22); ctx.fill(); if (night > 0.2) { ctx.fillStyle = `rgba(255,210,120,${night})`; ctx.fillRect(x - 6, y - 14, 6, 6); } }
      // Regen / Schnee
      if (wx && (wx.rain > 0 || (wx.code >= 51 && wx.code <= 86))) {
        const snow = wx.code >= 71 && wx.code <= 86, n = Math.round((snow ? 120 : 200) * S.q) + 20;
        while (D.rain.length < n) D.rain.push({ x: rnd(0, w), y: rnd(0, h), v: snow ? rnd(40, 80) : rnd(600, 900) });
        ctx.strokeStyle = 'rgba(200,215,235,.4)'; ctx.fillStyle = '#fff'; ctx.beginPath();
        for (const r of D.rain) { r.y += r.v * dt; if (r.y > h) { r.y = -10; r.x = rnd(0, w); } if (snow) { r.x += Math.sin(t + r.v) * 0.4; ctx.moveTo(r.x + 2, r.y); ctx.arc(r.x, r.y, 2, 0, TAU); } else { ctx.moveTo(r.x, r.y); ctx.lineTo(r.x - 2, r.y - 16); } }
        snow ? ctx.fill() : ctx.stroke();
        if (wx.code >= 95 && Math.random() < 0.004) { ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(0, 0, w, h); }
      } else D.rain.length = 0;
    },
    resize(S) { }
  });
  // Größere Städte stehen hier, damit die Ortssuche ohne Internet geht
  const CITIES = { "Berlin": [52.52, 13.41], "Hamburg": [53.55, 9.99], "München": [48.14, 11.58], "Köln": [50.94, 6.96], "Frankfurt am Main": [50.11, 8.68], "Stuttgart": [48.78, 9.18], "Düsseldorf": [51.23, 6.78], "Leipzig": [51.34, 12.37], "Dortmund": [51.51, 7.47], "Essen": [51.46, 7.01], "Bremen": [53.08, 8.8], "Dresden": [51.05, 13.74], "Hannover": [52.37, 9.74], "Nürnberg": [49.45, 11.08], "Duisburg": [51.43, 6.76], "Bochum": [51.48, 7.22], "Wuppertal": [51.26, 7.15], "Bielefeld": [52.02, 8.53], "Bonn": [50.74, 7.1], "Münster": [51.96, 7.63], "Mannheim": [49.49, 8.47], "Karlsruhe": [49.01, 8.4], "Augsburg": [48.37, 10.9], "Wiesbaden": [50.08, 8.24], "Braunschweig": [52.27, 10.52], "Kiel": [54.32, 10.14], "Chemnitz": [50.83, 12.92], "Aachen": [50.78, 6.08], "Halle": [51.48, 11.97], "Magdeburg": [52.13, 11.62], "Freiburg": [47.99, 7.85], "Lübeck": [53.87, 10.69], "Erfurt": [50.98, 11.03], "Mainz": [49.99, 8.25], "Rostock": [54.09, 12.14], "Kassel": [51.31, 9.48], "Saarbrücken": [49.24, 7.0], "Potsdam": [52.39, 13.06], "Oldenburg": [53.14, 8.21], "Osnabrück": [52.28, 8.05], "Heidelberg": [49.4, 8.69], "Darmstadt": [49.87, 8.65], "Regensburg": [49.02, 12.1], "Würzburg": [49.79, 9.95], "Ingolstadt": [48.77, 11.42], "Ulm": [48.4, 9.99], "Heilbronn": [49.14, 9.22], "Göttingen": [51.53, 9.93], "Pforzheim": [48.89, 8.7], "Reutlingen": [48.49, 9.2], "Tübingen": [48.52, 9.06], "Koblenz": [50.36, 7.6], "Trier": [49.75, 6.64], "Jena": [50.93, 11.59], "Schwerin": [53.64, 11.41], "Flensburg": [54.79, 9.44], "Konstanz": [47.66, 9.18], "Ravensburg": [47.78, 9.61], "Bamberg": [49.9, 10.9], "Bayreuth": [49.95, 11.58], "Passau": [48.57, 13.46], "Kempten": [47.73, 10.32], "Cottbus": [51.76, 14.33], "Zwickau": [50.72, 12.5], "Gera": [50.88, 12.08], "Siegen": [50.88, 8.02], "Fulda": [50.55, 9.68], "Gießen": [50.58, 8.68], "Kaiserslautern": [49.44, 7.77], "Wien": [48.21, 16.37], "Graz": [47.07, 15.44], "Linz": [48.31, 14.29], "Salzburg": [47.8, 13.04], "Innsbruck": [47.27, 11.39], "Klagenfurt": [46.62, 14.31], "Bregenz": [47.5, 9.75], "Zürich": [47.37, 8.54], "Genf": [46.2, 6.14], "Basel": [47.56, 7.59], "Bern": [46.95, 7.45], "Lausanne": [46.52, 6.63], "Luzern": [47.05, 8.31], "St. Gallen": [47.42, 9.37], "Luxemburg": [49.61, 6.13], "Bozen": [46.5, 11.35] };
  if (typeof BGExtras !== 'undefined') BGExtras.add('daylight', '🌤️ Tageszeit (live)', host => {
    const loc = dayLoc();
    host.insertAdjacentHTML('beforeend', `<p class="hint" id="day-status">Ort: <b>${loc.name}</b></p>
      <div class="day-loc"><input type="text" id="day-city" placeholder="Stadt, z. B. Hamburg" maxlength="40"><button class="btn small secondary" id="day-find">Ort suchen</button><button class="btn small secondary" id="day-geo">📍 Mein Standort</button></div>`);
    BGExtras.ui.seg(host, 'Echtes Wetter (Wolken, Regen, Schnee) laden?', 'bgx_dayWeather', [['off', 'Nein'], ['on', 'Ja']], 'off', v => { if (v === 'on') fetchWeather(true).then(status); else status(); });
    host.insertAdjacentHTML('beforeend', '<p class="hint">🔒 Für das Wetter wird nur der ungefähre Ort (Koordinaten, auf 2 Stellen gerundet) an open-meteo.com geschickt – kein Name, kein Konto. Kleinere Orte werden ebenfalls dort gesucht; dabei geht nur der eingetippte Ortsname hinaus. Ohne Wetter wird nur die Uhrzeit benutzt, ganz ohne Internet.</p>');
    BGExtras.ui.slider(host, 'Uhrzeit vorspulen (nur zum Ausprobieren)', 'bgx_dayOffset_tmp', -12, 12, 0.5, 0, v => (v > 0 ? '+' : '') + v + ' h', v => { const c = BG.current(); if (c && c.id === 'daylight') { c.data.offset = v; c.data.vt = 0; } });
    Store.set('bgx_dayOffset_tmp', 0);
    function status() {
      const c = BG.current(), l = dayLoc(), wx = Store.get('bgx_dayWx', null), useWx = Store.get('bgx_dayWeather', 'off') === 'on';
      const s = sunPos(new Date(), l.lat, l.lon);
      const el = document.getElementById('day-status');
      if (el) el.innerHTML = `Ort: <b>${l.name}</b> · Sonne ${s.el > 0 ? 'steht ' + Math.round(s.el) + '° hoch' : 'ist untergegangen (' + Math.round(s.el) + '°)'}${useWx && wx ? ` · Wetter: ${WEATHER_TXT(wx.code)}, ${wx.cloud} % Wolken` : ''}`;
      if (c && c.id === 'daylight' && wx && useWx) c.data.wx = wx; else if (c && c.id === 'daylight' && !useWx) c.data.wx = null;
    }
    const setLoc = (lat, lon, name) => { Store.set('bgx_dayLoc', { lat: Math.round(lat * 100) / 100, lon: Math.round(lon * 100) / 100, name }); fetchWeather(true).then(status); status(); };
    host.querySelector('#day-find').onclick = async () => {
      const q = host.querySelector('#day-city').value.trim(); if (!q) return;
      const st = document.getElementById('day-status');
      const key = x => x.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z]/g, '');
      const hit = Object.keys(CITIES).find(c => key(c) === key(q)) || (key(q).length > 2 && Object.keys(CITIES).find(c => key(c).startsWith(key(q))));
      if (hit) { setLoc(CITIES[hit][0], CITIES[hit][1], hit); return; }
      if (Store.get('bgx_dayWeather', 'off') !== 'on') { st.textContent = 'Diesen Ort kenne ich nicht. Nimm die nächste größere Stadt – oder schalte unten das Wetter ein, dann wird der Ort im Internet gesucht.'; return; }
      try {
        const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=de`);
        const j = await r.json(), x = j.results && j.results[0];
        if (!x) { st.textContent = 'Diesen Ort habe ich nicht gefunden.'; return; }
        setLoc(x.latitude, x.longitude, x.name + (x.country_code ? ' (' + x.country_code + ')' : ''));
      } catch (e) { st.textContent = 'Keine Internetverbindung – der Ort bleibt, wie er war.'; }
    };
    host.querySelector('#day-geo').onclick = () => {
      if (!navigator.geolocation) return;
      navigator.geolocation.getCurrentPosition(p => setLoc(p.coords.latitude, p.coords.longitude, 'Mein Standort'), () => { document.getElementById('day-status').textContent = 'Standort wurde nicht freigegeben.'; }, { maximumAge: 3600e3, timeout: 10000 });
    };
    status();
  });
})();
