// =====================================================================
// GUT LESBAR IN JEDEM DESIGN
// Jedes Design hat eigene Farben. Damit Schrift überall gut zu lesen ist, werden die Farben für Schrift und
// farbige Flächen hier ausgerechnet (Kontrast mindestens 4,5 : 1, wie es die Regeln für barrierefreie Seiten
// verlangen) und als --fill-1, --on-fill, --ok-text … an die Seite gegeben.
// Dazu: Menüleiste passt sich an, wenn der Platz nicht reicht, Info-Knöpfe bekommen einen Namen, Lesehilfe.
// =====================================================================
const Readable = (() => {
  const OWN = ['--fill-1', '--fill-2', '--on-fill', '--veil', '--veil-2', '--ok-fill', '--on-ok', '--bad-fill', '--on-bad', '--ok-soft', '--ok-text', '--bad-text', '--warn-text',
    '--muted', '--primary-text', '--primary-dark', '--gold-text', '--panel-glass', '--on-primary', '--on-primary-shadow', '--key-off-text'];
  const DARK = [20, 22, 28], WHITE = [255, 255, 255], BLACK = [0, 0, 0];
  const lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const lum = c => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const css = c => `rgb(${c.map(v => Math.round(v)).join(', ')})`;
  let probe = null;
  function parse(v) {
    v = String(v || '').trim();
    let m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v);
    if (m) { const h = m[1].length === 3 ? [...m[1]].map(x => x + x).join('') : m[1]; return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); }
    if (!v) return null;
    if (!probe) probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    probe.clearRect(0, 0, 1, 1); probe.fillStyle = '#000'; probe.fillStyle = v; probe.fillRect(0, 0, 1, 1);
    return [...probe.getImageData(0, 0, 1, 1).data].slice(0, 3);
  }
  // Farbe so weit heller oder dunkler machen, bis sie auf allen Untergründen gut zu lesen ist
  function adjust(c, bgs, need = 4.6) {
    const ok = x => bgs.every(b => ratio(x, b) >= need);
    if (ok(c)) return c;
    let best = null;
    for (const to of [BLACK, WHITE]) for (let k = 0.04; k <= 1.001; k += 0.04) { const x = mix(c, to, Math.min(1, k)); if (ok(x)) { if (!best || k < best.k) best = { x, k }; break; } }
    if (best) return best.x;
    const worst = t => Math.min(...bgs.map(b => ratio(t, b)));
    return worst(BLACK) > worst(WHITE) ? BLACK : WHITE;
  }
  // Fläche und Schrift dazu: helle oder dunkle Schrift, je nachdem, was die Farbe weniger verändert
  function surface(cols, need = 4.8) {
    const tryOn = on => { const out = cols.map(c => adjust(c, [on], need)); return { on, out, d: out.reduce((a, x, i) => a + Math.hypot(...x.map((v, k) => v - cols[i][k])), 0) }; };
    const w = tryOn(WHITE), d = tryOn(DARK);
    return w.d <= d.d + 12 ? w : d;
  }

  // Kopfzeile und Begrüßung: Viele Designs haben dort einen eigenen Farbverlauf. Er bleibt, wird aber so weit
  // heller oder dunkler gemacht, dass eine einzige Schriftfarbe an jeder Stelle gut zu lesen ist.
  function band(el) {
    const st = el.style, SOLID = /rgb\((\d+), (\d+), (\d+)\)/g;
    ['background-image', 'background-color', 'color', '--on-fill', '--veil', '--veil-2'].forEach(k => st.removeProperty(k));
    const old = st.transition; st.transition = 'none';
    const cs = getComputedStyle(el), img = cs.backgroundImage, col = cs.backgroundColor;
    const stops = [...(img.match(SOLID) || (img === 'none' && col.match(SOLID)) || [])].map(x => x.match(/\d+/g).map(Number));
    st.transition = old;
    if (!stops.length) return;
    const F = surface(stops, document.documentElement.dataset.theme === 'synthwave' ? 7 : 5.2), light = F.on === WHITE; let i = 0;
    if (img !== 'none') st.setProperty('background-image', img.replace(SOLID, () => css(F.out[i++]))); else st.setProperty('background-color', css(F.out[0]));
    st.setProperty('--on-fill', css(F.on)); st.setProperty('color', css(F.on));
    st.setProperty('--veil', light ? 'rgba(0, 0, 0, .16)' : 'rgba(255, 255, 255, .28)'); st.setProperty('--veil-2', light ? 'rgba(0, 0, 0, .28)' : 'rgba(255, 255, 255, .45)');
  }

  // keep: Farben, die das Design gerade selbst gesetzt hat (Tageszeit) – die werden hier nur nachgebessert
  function apply(keep) {
    const root = document.documentElement, st = root.style;
    OWN.forEach(k => { if (!keep || !(k in keep)) st.removeProperty(k); });
    const cs = getComputedStyle(root), get = (k, d) => parse(cs.getPropertyValue(k)) || d;
    const panel = get('--panel', WHITE), panel2 = get('--panel-2', panel), bg = get('--bg', panel), text = get('--text', DARK);
    const p1 = get('--primary', [58, 111, 247]), p2 = get('--primary-2', p1), pSoft = get('--primary-soft', panel2);
    const ok = get('--ok', [34, 160, 107]), bad = get('--danger', [229, 72, 77]), badSoft = get('--danger-soft', panel2), warn = get('--warn', [245, 165, 36]);
    const set = (k, c) => st.setProperty(k, typeof c === 'string' ? c : css(c));
    const F = surface([p1, p2]); set('--fill-1', F.out[0]); set('--fill-2', F.out[1]); set('--on-fill', F.on); set('--on-primary', F.on);
    const light = F.on === WHITE;
    set('--on-primary-shadow', 'none');
    set('--veil', light ? 'rgba(0, 0, 0, .16)' : 'rgba(255, 255, 255, .28)'); set('--veil-2', light ? 'rgba(0, 0, 0, .28)' : 'rgba(255, 255, 255, .45)');
    const O = surface([ok]); set('--ok-fill', O.out[0]); set('--on-ok', O.on);
    const B = surface([bad]); set('--bad-fill', B.out[0]); set('--on-bad', B.on);
    // Hellgrüner Kasten für Erreichtes: aus der Kastenfarbe des Designs, damit die normale Schrift darauf lesbar bleibt
    let okSoft = mix(panel, ok, 0.17); for (let k = 0.17; k > 0 && ratio(text, okSoft) < 5.5; k -= 0.03) okSoft = mix(panel, ok, k);
    set('--ok-soft', okSoft);
    const off = get('--key-off', panel2); set('--key-off-text', adjust(get('--key-off-text', text), [off, mix(off, BLACK, 0.12)], 5));   // nicht gewählte Tasten im Spielmenü
    const boxes = [panel, panel2];
    set('--ok-text', adjust(ok, [...boxes, okSoft]));
    set('--bad-text', adjust(bad, [...boxes, badSoft]));
    set('--warn-text', adjust(warn, boxes));
    set('--muted', adjust(get('--muted', text), [...boxes, okSoft, pSoft, bg]));
    set('--primary-text', adjust(p1, [...boxes, pSoft]));
    set('--primary-dark', adjust(p1, [WHITE], root.dataset.theme === 'synthwave' ? 6.2 : 4.6));   // dort liegen Bildzeilen über allem
    set('--gold-text', adjust([201, 154, 46], [...boxes, pSoft]));
    set('--panel-glass', `rgba(${panel.map(v => Math.round(v)).join(', ')}, .84)`);
    document.querySelectorAll('.topbar, .hero-main').forEach(band);
    root.dataset.read = Settings.get().readAid === 'on' ? 'on' : 'off';
    fitBar();
  }

  // ---------- Menüleiste: Reicht die Breite nicht, fallen erst Untertitel weg, dann Beschriftungen ----------
  let fitT = 0;
  function fitBar() { cancelAnimationFrame(fitT); fitT = requestAnimationFrame(fitNow); }
  function fitNow() {
    const bar = document.querySelector('.topbar'), root = document.documentElement; if (!bar) return;
    delete root.dataset.tight;
    if (!['top', 'bottom', undefined].includes(root.dataset.nav)) return;
    const over = () => bar.scrollWidth > bar.clientWidth + 2 || document.querySelector('.nav-side').getBoundingClientRect().right > innerWidth + 1;
    for (let i = 1; i <= 5 && over(); i++) root.dataset.tight = i;
  }
  window.addEventListener('resize', fitBar);

  // ---------- Namen für Knöpfe, die nur ein Zeichen zeigen ----------
  function nameButtons() {
    document.querySelectorAll('.info-i:not([aria-label])').forEach(b => {
      const box = b.parentElement, t = box ? [...box.childNodes].filter(n => n !== b).map(n => n.textContent).join(' ').replace(/[^\p{L}\p{N} .,:?!–-]/gu, ' ').replace(/\s+/g, ' ').trim() : '';
      b.setAttribute('aria-label', 'Mehr Infos' + (t ? ' zu: ' + t.replace(/:$/, '').slice(0, 70) : ''));
    });
  }
  document.addEventListener('DOMContentLoaded', () => { nameButtons(); fitBar(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitBar); });
  document.addEventListener('focusin', nameButtons);

  return { apply, fitBar, ratio, adjust, surface, parse };
})();

// ---------- Ansagen beim Tippen ----------
// Vorleseprogramme bekommen das nächste Wort und jeden Fehler gesagt. Mit „Stimme“ liest die App selbst vor.
const Ansage = (() => {
  let el = null, last = '';
  const mode = () => Settings.get().announce || 'sr';
  const NAMES = { ' ': 'Leertaste', '.': 'Punkt', ',': 'Komma', '-': 'Bindestrich', '?': 'Fragezeichen', '!': 'Ausrufezeichen', ':': 'Doppelpunkt', ';': 'Strichpunkt', '"': 'Anführungszeichen', "'": 'Apostroph', '(': 'Klammer auf', ')': 'Klammer zu' };
  const key = c => NAMES[c] || (c && c.toLowerCase() !== c && c !== 'ß' ? 'großes ' + c : c);
  function say(t) {
    if (mode() === 'off' || !t) return;
    if (!el) { el = document.createElement('div'); el.className = 'sr-only'; el.id = 'ansage'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'assertive'); document.body.appendChild(el); }
    el.textContent = t === last ? t + '\u00a0' : t; last = el.textContent;
    if (mode() === 'voice' && typeof Speak !== 'undefined' && Speak.say) Speak.say(t);
  }
  // Das Wort ab der Schreibstelle (steht als einzelne Buchstaben auf dem Schirm)
  function nextWord() {
    const c = document.querySelector('.screen.active .current'); if (!c) return '';
    let t = '', n = c;
    while (n && n.textContent === ' ') n = n.nextElementSibling;
    while (n && t.length < 40) { const x = n.textContent; if (x === ' ' || /\s/.test(x)) break; t += x; n = n.nextElementSibling; }
    return t.replace(/[↵⏎]/g, '');
  }
  const SCREENS = ['lesson', 'speed', 'race', 'flight'];
  let wait = 0;
  function start() { clearTimeout(wait); wait = setTimeout(() => { if (SCREENS.includes(App.current())) { const w = nextWord(); if (w) say('Schreibe: ' + w); } }, 900); }
  // nach jeder Taste (kommt aus der Tasten-Statistik, die alle Spiele benutzen)
  function typed(want, got) {
    if (mode() === 'off' || !SCREENS.includes(App.current())) return;
    if (want !== got) { say(`Falsch. Gesucht: ${key(want)}`); return; }
    if (want === ' ' || want === '\n') { clearTimeout(wait); wait = setTimeout(() => say(nextWord()), 40); }
  }
  return { say, typed, start, nextWord };
})();

// Schrift auf einer Spielfläche: heller oder dunkler Rand, damit sie auf jedem Hintergrundbild zu lesen ist
const edgeText = (() => {
  const memo = {};
  return (c, text, x, y, w = 4) => {
    const f = String(c.fillStyle), e = memo[f] || (memo[f] = Readable.ratio(Readable.parse(f), [255, 255, 255]) > Readable.ratio(Readable.parse(f), [13, 16, 34]) ? 'rgba(255, 255, 255, .92)' : 'rgba(13, 16, 34, .9)');
    c.save(); c.lineJoin = 'round'; c.lineWidth = w; c.strokeStyle = e; c.strokeText(text, x, y); c.restore();
    c.fillText(text, x, y);
  };
})();
