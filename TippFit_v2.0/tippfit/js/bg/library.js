// =====================================================================
// v23: DESIGN „BIBLIOTHEK“ – eine alte Bibliothek zum Hineinschauen
// ---------------------------------------------------------------------
// Ein Raum in Zentralperspektive: Regalwände links, rechts und hinten,
// eine Galerie mit Geländer, ein hohes Bogenfenster mit Lichtstrahlen,
// Kronleuchter, Lesetische mit grünen Lampen und lesende Leute.
//   • Klick auf ein Buch im Regal → es wird herausgezogen und geöffnet
//   • Klick auf das Buch einer lesenden Person → „geklaut“ (die Person
//     wundert sich und holt sich später ein neues)
//   • Klick auf das leere Buch auf dem Schreibpult → eigenes Buch zum
//     Hineinschreiben (wird im Konto gespeichert)
// Das geöffnete Buch (LibReader) kann blättern, sich selbst vorlesen,
// verschmiert, zerrissen und per Ziehen weggeworfen werden.
// Texte: js/bg/library-texts.js
// =====================================================================

const LibReader = (() => {
  const CAT = { space: ['Weltall', '#1d3557'], history: ['Geschichte', '#7a2e1d'], science: ['Naturwissenschaft', '#1f5f4a'], it: ['EDV & Computer', '#2b3a67'], geo: ['Geografie', '#5d4a1a'], story: ['Geschichten', '#5b2a5e'],
    bio: ['Biografien', '#6a4c1e'], lang: ['Sprache & Schrift', '#3d5a40'], art: ['Kunst & Musik', '#7a2048'], sport: ['Sport & Körper', '#1f6f8b'],
    mystery: ['Rätsel & Krimis', '#2f2f3f'], food: ['Essen & Alltag', '#8a4b14'], myth: ['Sagen & Fabeln', '#4b3a7a'], travel: ['Reisen & Entdeckungen', '#2e6b5e'] };
  // kleine Bilder für Titelseiten (eigene Zeichnungen als SVG)
  const ART = {
    planets: '<circle cx="60" cy="60" r="20" fill="#f4b740"/><ellipse cx="60" cy="60" rx="38" ry="9" fill="none" stroke="#7a5a2a" stroke-width="3" transform="rotate(-18 60 60)"/><circle cx="18" cy="30" r="6" fill="#c0503a"/><circle cx="104" cy="94" r="8" fill="#3a6ea5"/><circle cx="98" cy="22" r="3" fill="#7a5a2a"/>',
    star: '<path d="M60 10 L71 45 L108 45 L78 67 L89 102 L60 80 L31 102 L42 67 L12 45 L49 45 Z" fill="#f4c542" stroke="#7a5a2a" stroke-width="3"/><circle cx="60" cy="60" r="8" fill="#fff6d0"/>',
    station: '<rect x="50" y="48" width="20" height="24" fill="#8a8f99" stroke="#3a3f49" stroke-width="2"/><rect x="8" y="52" width="38" height="16" fill="#3a6ea5" stroke="#1d3557" stroke-width="2"/><rect x="74" y="52" width="38" height="16" fill="#3a6ea5" stroke="#1d3557" stroke-width="2"/><line x1="46" y1="60" x2="50" y2="60" stroke="#3a3f49" stroke-width="3"/><line x1="70" y1="60" x2="74" y2="60" stroke="#3a3f49" stroke-width="3"/><circle cx="60" cy="40" r="6" fill="#c8ccd4" stroke="#3a3f49" stroke-width="2"/>',
    press: '<rect x="30" y="20" width="60" height="12" fill="#6b4423"/><rect x="56" y="32" width="8" height="30" fill="#8a8f99"/><rect x="24" y="62" width="72" height="10" fill="#6b4423"/><rect x="20" y="72" width="80" height="30" fill="#8a5a33"/><text x="60" y="94" font-family="Georgia" font-size="16" text-anchor="middle" fill="#f2e6c8">A B C</text>',
    column: '<rect x="30" y="18" width="60" height="10" fill="#d8cfbd" stroke="#7a6a50" stroke-width="2"/><rect x="38" y="28" width="44" height="66" fill="#e8dfcc" stroke="#7a6a50" stroke-width="2"/><line x1="50" y1="30" x2="50" y2="92" stroke="#b8ab90" stroke-width="2"/><line x1="60" y1="30" x2="60" y2="92" stroke="#b8ab90" stroke-width="2"/><line x1="70" y1="30" x2="70" y2="92" stroke="#b8ab90" stroke-width="2"/><rect x="28" y="94" width="64" height="10" fill="#d8cfbd" stroke="#7a6a50" stroke-width="2"/>',
    plane: '<path d="M14 64 L104 56 L110 62 L104 68 L14 62 Z" fill="#c0503a" stroke="#5a2a1a" stroke-width="2"/><rect x="44" y="36" width="10" height="48" fill="#e8dfcc" stroke="#5a2a1a" stroke-width="2"/><rect x="66" y="40" width="8" height="40" fill="#e8dfcc" stroke="#5a2a1a" stroke-width="2"/><circle cx="110" cy="62" r="4" fill="#5a2a1a"/>',
    prism: '<path d="M60 18 L100 92 L20 92 Z" fill="#dbe9f4" stroke="#4a5a7a" stroke-width="3"/><line x1="2" y1="62" x2="40" y2="58" stroke="#fff6d0" stroke-width="4"/><path d="M80 58 L118 40 M80 60 L118 52 M80 62 L118 64 M80 64 L118 76 M80 66 L118 88" stroke-width="4" stroke="#e63946"/><path d="M80 60 L118 52" stroke="#f4a261" stroke-width="4"/><path d="M80 62 L118 64" stroke="#2a9d8f" stroke-width="4"/><path d="M80 64 L118 76" stroke="#3a6ea5" stroke-width="4"/><path d="M80 66 L118 88" stroke="#7b2cbf" stroke-width="4"/>',
    atom: '<circle cx="60" cy="60" r="8" fill="#c0503a"/><ellipse cx="60" cy="60" rx="44" ry="14" fill="none" stroke="#2b3a67" stroke-width="3"/><ellipse cx="60" cy="60" rx="44" ry="14" fill="none" stroke="#2b3a67" stroke-width="3" transform="rotate(60 60 60)"/><ellipse cx="60" cy="60" rx="44" ry="14" fill="none" stroke="#2b3a67" stroke-width="3" transform="rotate(-60 60 60)"/><circle cx="104" cy="60" r="4" fill="#3a6ea5"/>',
    bee: '<ellipse cx="60" cy="66" rx="28" ry="20" fill="#f4c542" stroke="#3a2a0a" stroke-width="3"/><rect x="50" y="47" width="7" height="38" fill="#3a2a0a"/><rect x="66" y="47" width="7" height="38" fill="#3a2a0a"/><ellipse cx="48" cy="40" rx="16" ry="11" fill="#dbe9f4" stroke="#4a5a7a" stroke-width="2" opacity=".9"/><ellipse cx="72" cy="40" rx="16" ry="11" fill="#dbe9f4" stroke="#4a5a7a" stroke-width="2" opacity=".9"/><circle cx="90" cy="64" r="8" fill="#3a2a0a"/>',
    chip: '<rect x="30" y="30" width="60" height="60" rx="6" fill="#2b3a67" stroke="#121a33" stroke-width="3"/><rect x="44" y="44" width="32" height="32" fill="#4a6aa5"/><g stroke="#8a8f99" stroke-width="4">' + [38, 50, 62, 74, 86].map(v => `<line x1="${v - 4}" y1="18" x2="${v - 4}" y2="30"/><line x1="${v - 4}" y1="90" x2="${v - 4}" y2="102"/><line x1="18" y1="${v - 4}" x2="30" y2="${v - 4}"/><line x1="90" y1="${v - 4}" x2="102" y2="${v - 4}"/>`).join('') + '</g><text x="60" y="66" font-family="monospace" font-size="12" text-anchor="middle" fill="#fff">0101</text>',
    net: '<g stroke="#2b3a67" stroke-width="3">' + [[20, 30, 60, 60], [60, 60, 100, 26], [60, 60, 96, 96], [60, 60, 22, 92], [20, 30, 100, 26], [22, 92, 96, 96]].map(([a, b, c, d]) => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}"/>`).join('') + '</g>' + [[20, 30], [60, 60], [100, 26], [96, 96], [22, 92]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#3a6ea5" stroke="#121a33" stroke-width="2"/>`).join(''),
    tree: '<rect x="54" y="64" width="12" height="42" fill="#6b4423"/><circle cx="60" cy="46" r="30" fill="#2d6a4f"/><circle cx="38" cy="56" r="18" fill="#40916c"/><circle cx="82" cy="56" r="18" fill="#40916c"/><circle cx="60" cy="28" r="16" fill="#52b788"/><path d="M8 106 Q40 96 60 104 T114 102" stroke="#3a6ea5" stroke-width="5" fill="none"/>',
    volcano: '<path d="M10 104 L48 40 L72 40 L110 104 Z" fill="#6b4a3a" stroke="#3a2a1a" stroke-width="3"/><path d="M48 40 L56 56 L60 46 L66 58 L72 40 Z" fill="#e85d04"/><path d="M60 40 Q50 18 62 10 Q72 22 64 40" fill="#9a9a9a" opacity=".8"/><circle cx="50" cy="18" r="8" fill="#b0b0b0" opacity=".7"/>',
    moon: '<path d="M78 16 A44 44 0 1 0 104 78 A36 36 0 1 1 78 16 Z" fill="#f4e3a1" stroke="#7a6a50" stroke-width="2"/><circle cx="26" cy="24" r="3" fill="#f4c542"/><circle cx="100" cy="30" r="2" fill="#f4c542"/><circle cx="16" cy="70" r="2" fill="#f4c542"/>',
    ship: '<path d="M14 72 L106 72 L92 96 L28 96 Z" fill="#8a5a33" stroke="#3a2a1a" stroke-width="3"/><line x1="60" y1="18" x2="60" y2="72" stroke="#3a2a1a" stroke-width="4"/><path d="M62 22 L96 62 L62 62 Z" fill="#f2e6c8" stroke="#7a6a50" stroke-width="2"/><path d="M58 28 L30 62 L58 62 Z" fill="#f2e6c8" stroke="#7a6a50" stroke-width="2"/><path d="M60 18 L76 24 L60 30 Z" fill="#c0503a"/><path d="M4 104 Q30 96 60 104 T116 104" stroke="#3a6ea5" stroke-width="4" fill="none"/>',
    robot: '<rect x="34" y="30" width="52" height="40" rx="8" fill="#8a8f99" stroke="#3a3f49" stroke-width="3"/><circle cx="50" cy="48" r="7" fill="#f4c542"/><circle cx="70" cy="48" r="7" fill="#f4c542"/><rect x="48" y="58" width="24" height="5" fill="#3a3f49"/><line x1="60" y1="30" x2="60" y2="16" stroke="#3a3f49" stroke-width="3"/><circle cx="60" cy="14" r="5" fill="#c0503a"/><rect x="40" y="74" width="40" height="30" rx="5" fill="#a8adb7" stroke="#3a3f49" stroke-width="3"/><path d="M84 84 Q104 70 98 54" stroke="#3a3f49" stroke-width="4" fill="none"/><path d="M92 52 l12 -4 -6 10z" fill="#2b3a67"/>',
    crystal: '<path d="M60 8 L82 40 L72 108 L48 108 L38 40 Z" fill="#cfe9f7" stroke="#3d8fc4" stroke-width="3"/><path d="M60 8 L60 108 M38 40 L82 40" stroke="#3d8fc4" stroke-width="2"/><path d="M24 60 L34 46 L40 70 L30 92 Z" fill="#e6f5ff" stroke="#3d8fc4" stroke-width="2"/><path d="M96 60 L86 46 L80 70 L90 92 Z" fill="#e6f5ff" stroke="#3d8fc4" stroke-width="2"/>',
    note: '<path d="M44 86 L44 26 L96 16 L96 76" fill="none" stroke="#3a2a1a" stroke-width="5"/><ellipse cx="34" cy="88" rx="13" ry="10" fill="#3a2a1a"/><ellipse cx="86" cy="78" rx="13" ry="10" fill="#3a2a1a"/><path d="M44 38 L96 28" stroke="#3a2a1a" stroke-width="5"/>',
    key: '<circle cx="36" cy="60" r="20" fill="none" stroke="#c9a227" stroke-width="8"/><path d="M56 60 L108 60 M92 60 L92 76 M102 60 L102 72" stroke="#c9a227" stroke-width="8" stroke-linecap="round"/>',
    coin: '<circle cx="50" cy="66" r="32" fill="#e0b84a" stroke="#8a6a1a" stroke-width="3"/><circle cx="50" cy="66" r="24" fill="none" stroke="#8a6a1a" stroke-width="2"/><circle cx="80" cy="46" r="26" fill="#d8dde3" stroke="#6a7078" stroke-width="3"/><text x="80" y="54" font-family="Georgia" font-size="22" text-anchor="middle" fill="#6a7078">1</text>',
    cup: '<path d="M26 44 L86 44 L80 96 Q56 104 32 96 Z" fill="#8a5a33" stroke="#3a2a1a" stroke-width="3"/><path d="M86 54 Q104 56 100 72 Q96 84 82 82" fill="none" stroke="#3a2a1a" stroke-width="5"/><path d="M42 36 Q36 26 44 16 M58 36 Q52 24 60 12 M72 36 Q66 26 74 16" stroke="#9a9a9a" stroke-width="3" fill="none"/><ellipse cx="56" cy="46" rx="28" ry="5" fill="#4a2a14"/>',
    clock: '<circle cx="60" cy="62" r="42" fill="#f2e6c8" stroke="#8a6a1a" stroke-width="6"/><path d="M60 62 L60 34 M60 62 L80 72" stroke="#3a2a1a" stroke-width="5" stroke-linecap="round"/><circle cx="60" cy="62" r="4" fill="#3a2a1a"/><g fill="#3a2a1a">' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => `<circle cx="${60 + 34 * Math.sin(i * Math.PI / 6)}" cy="${62 - 34 * Math.cos(i * Math.PI / 6)}" r="2.5"/>`).join('') + '</g>',
    compass: '<circle cx="60" cy="60" r="44" fill="#f2e6c8" stroke="#5a4a30" stroke-width="4"/><path d="M60 22 L70 60 L60 98 L50 60 Z" fill="#c0503a"/><path d="M60 60 L70 60 L60 98 L50 60 Z" fill="#3a3f49"/><path d="M22 60 L98 60" stroke="#5a4a30" stroke-width="2"/><text x="60" y="18" font-family="Georgia" font-size="12" text-anchor="middle" fill="#5a4a30">N</text>',
    pen: '<path d="M90 14 L104 28 L44 88 L26 94 L32 76 Z" fill="#f2e6c8" stroke="#5a4a30" stroke-width="3"/><path d="M26 94 L32 76 L44 88 Z" fill="#3a2a1a"/><path d="M10 108 Q40 98 70 106 T112 104" stroke="#5a4a30" stroke-width="2" fill="none"/>'
  };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  let el = null, st = null;

  function build() {
    if (el) return;
    el = document.createElement('div');
    el.id = 'lib-reader'; el.className = 'lib-reader hidden';
    el.innerHTML = `<div class="lib-aloud hidden" aria-live="polite"></div>
      <div class="lib-stage"><div class="lib-book" tabindex="-1">
        <div class="lib-page lib-left"><div class="lib-in"></div><canvas class="lib-smear"></canvas><canvas class="lib-stain"></canvas><span class="lib-pno"></span></div>
        <div class="lib-page lib-right"><div class="lib-in"></div><canvas class="lib-smear"></canvas><canvas class="lib-stain"></canvas><span class="lib-pno"></span></div>
        <div class="lib-spine"></div>
      </div></div>
      <div class="lib-bar">
        <button type="button" data-l="prev" title="Zurückblättern (←)">◀</button>
        <span class="lib-pos"></span><span class="lib-count hidden" aria-live="polite"></span>
        <button type="button" data-l="next" title="Weiterblättern (→)">▶</button>
        <button type="button" data-l="aloud" class="lib-read">🔊 Vorlesen</button>
        <button type="button" data-l="speed" title="Vorlese-Tempo">🚶</button>
        <button type="button" data-l="voice" title="Mit Stimme vorlesen (wenn der Browser eine deutsche Stimme hat)">🗣 Stimme aus</button>
        <button type="button" data-l="smear" class="lib-ro" aria-pressed="false">🖐 Verschmieren</button>
        <button type="button" data-l="clean" class="lib-ro lib-gh" aria-pressed="false">🧽 Flecken wegwischen</button>
        <button type="button" data-l="tear" class="lib-ro">✂ Seite rausreißen</button>
        <button type="button" data-l="addpage" class="lib-wo">➕ Neue Seiten</button>
        <button type="button" data-l="close" class="lib-close">✖ Verlassen</button>
      </div>
      <p class="lib-tip">Tipp: Buch am Rand packen und wegziehen = wegwerfen · ← → blättern · Esc = verlassen</p>`;
    document.body.appendChild(el);
    el.querySelectorAll('[data-l]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); act(b.dataset.l); }));
    el.addEventListener('pointerdown', down);
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('resize', () => { if (st) layout(true); });
    document.addEventListener('keydown', e => {
      if (!st || el.classList.contains('hidden')) return;
      if (e.target && /TEXTAREA|INPUT/.test(e.target.tagName)) { if (e.key === 'Escape') { e.preventDefault(); close(); } return; }
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); flip(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); flip(-1); }
    }, true);
  }

  // ---------- Öffnen ----------
  // book = {title, by, text, art, cat, color} · journal = true für das eigene Buch
  function open(book, opts = {}) {
    build();
    stopAloud();
    st = { book, journal: !!opts.journal, onClose: opts.onClose, spread: 0, pages: [], smearOn: false, cleanOn: false, smears: {}, stains: {}, stainOn: !!opts.stains, torn: 0, speed: 1, voice: false };
    el.classList.toggle('journal', st.journal);
    el.classList.toggle('old', !!opts.old);
    el.classList.remove('hidden', 'closing');
    const bk = el.querySelector('.lib-book');
    bk.style.transform = ''; bk.style.transition = '';
    bk.style.setProperty('--cover', book.color || (CAT[book.cat] || CAT.story)[1]);
    el.querySelector('[data-l=smear]').classList.remove('on'); el.querySelector('[data-l=clean]').classList.remove('on'); el.classList.remove('smearing', 'cleaning');
    layout();
    requestAnimationFrame(() => el.classList.add('open'));
    playSound('open');
  }
  function openJournal(onClose) {
    const j = journal();
    open({ title: 'Mein Buch', by: '', cat: 'story', color: '#6b2d2d' }, { journal: true, onClose });
    if (!j.pages.some(p => p.trim())) setTimeout(() => { const t = el.querySelector('.lib-left textarea'); if (t) t.focus(); }, 300);
  }
  function journal() {
    const j = Store.get('library_journal', null);
    return j && Array.isArray(j.pages) ? j : { pages: ['', ''], updated: null };
  }
  function saveJournal(pages) { return Store.set('library_journal', { pages: pages.map(String), updated: new Date().toISOString() }); }

  // Das eigene Buch hat 12 Seiten und fasst rund 10.000 Zeichen. Ist eine Seite voll, läuft der Text auf der
  // nächsten weiter. Ist die letzte Seite voll, ist das Buch zu Ende. Nichts wird still abgeschnitten.
  const JMAX = 10000, JPAGES = 12;
  const jlen = () => st.pages.reduce((a, p) => a + p.length, 0);
  function jinfo(full) {
    const n = jlen(), end = full || n >= JMAX, e = el.querySelector('.lib-count');
    e.textContent = end ? '📕 Das Buch ist zu Ende' : `${n.toLocaleString('de-DE')} von ${JMAX.toLocaleString('de-DE')} Zeichen`;
    e.classList.toggle('full', end);
  }
  function jinput(t) {
    const i = +t.dataset.p; let caret = t.selectionStart, full = false;
    const before = st.pages[i] || '';
    st.pages[i] = t.value;
    const cut = n => { st.pages[i] = st.pages[i].slice(0, Math.max(0, caret - n)) + st.pages[i].slice(caret); caret = Math.max(0, caret - n); full = true; };
    const over = jlen() - JMAX, grown = t.value.length - before.length;
    if (over > 0 && grown > 0) cut(Math.min(over, grown));
    // Passt der Text auf die Seite? Gemessen wird in einem unsichtbaren Feld gleicher Größe.
    const m = t.cloneNode(false); m.removeAttribute('data-p'); m.setAttribute('aria-hidden', 'true'); m.tabIndex = -1;
    m.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;pointer-events:none'; m.style.width = t.clientWidth + 'px'; m.style.height = t.clientHeight + 'px';
    t.parentNode.appendChild(m);
    const fits = x => { m.value = x; return m.scrollHeight <= m.clientHeight + 2; };
    let cp = i, cc = caret;   // Seite und Stelle der Schreibmarke nach dem Umbruch
    const flow = () => {
      const pages = st.pages.slice(), last = Math.max(JPAGES, pages.length) - 1;
      cp = i; cc = caret;
      for (let k = i; !fits(pages[k] || ''); k++) {
        if (k >= last) return null;
        const x = pages[k]; let lo = 0, hi = x.length;
        while (lo < hi) { const c = (lo + hi + 1) >> 1; if (fits(x.slice(0, c))) lo = c; else hi = c - 1; }
        const sp = Math.max(x.lastIndexOf(' ', lo), x.lastIndexOf('\n', lo)), at = sp > lo - 40 && sp > 0 ? sp + 1 : Math.max(1, lo);
        pages[k] = x.slice(0, at);
        const rest = x.slice(at), nx = pages[k + 1] || '';
        pages[k + 1] = rest + (nx && !/\s$/.test(rest) ? ' ' : '') + nx;
        if (cp === k && cc >= at) { cp = k + 1; cc -= at; }
      }
      while (pages.length % 2) pages.push('');
      return pages;
    };
    let out = flow();
    if (!out && grown > 0) {   // letzte Seite voll: das eben Geschriebene passt nicht mehr, so viel wie möglich bleibt
      const ins = Math.min(grown, caret), base = st.pages[i], c0 = caret; let lo = 0, hi = ins;
      while (lo < hi) { const c = (lo + hi + 1) >> 1; st.pages[i] = base.slice(0, c0 - ins + c) + base.slice(c0); if (flow()) lo = c; else hi = c - 1; }
      caret = c0; st.pages[i] = base; cut(ins - lo); out = flow() || st.pages;
    }
    m.remove();
    if (out) st.pages = out;
    clearTimeout(st.saveT); st.saveT = setTimeout(() => saveJournal(st.pages), 400);
    el.querySelectorAll('textarea.lib-write').forEach(x => { const v = st.pages[+x.dataset.p] || ''; if (x.value !== v) x.value = v; });
    if (cp !== i) {   // Schreibstelle ist auf eine spätere Seite gewandert
      const to = cp, pos = cc;
      const go = () => { const x = el.querySelector(`textarea.lib-write[data-p="${to}"]`); if (x) { x.focus(); x.setSelectionRange(pos, pos); } };
      if (el.querySelector(`textarea.lib-write[data-p="${to}"]`)) go(); else { st.flipping = false; flip(Math.floor(to / st.per) - st.spread); go(); }
    } else if (t.selectionStart !== caret) t.setSelectionRange(caret, caret);
    jinfo(full);
    if (full && !st.endTold) { st.endTold = true; App.modal('<h2>📕 Dein Buch ist zu Ende</h2><p>Du hast ein ganzes Buch vollgeschrieben – herzlichen Glückwunsch! Alles ist gespeichert. Wenn du etwas löschst, kannst du dort weiterschreiben.</p>', [{ label: 'OK', cls: 'primary', esc: true }]); }
  }

  // ---------- Seiten aufteilen ----------
  const single = () => innerWidth < 760;
  function layout(keep) {
    const bk = el.querySelector('.lib-book');
    const barH = 120, maxH = Math.min(innerHeight - barH - 40, 900), maxW = innerWidth * 0.94;
    const per = single() ? 1 : 2, ratio = 0.68;
    let ph = maxH, pw = ph * ratio;
    if (pw * per > maxW) { pw = maxW / per; ph = pw / ratio; }
    bk.style.width = pw * per + 'px'; bk.style.height = ph + 'px';
    el.classList.toggle('single', per === 1);
    const fs = Math.max(13, Math.min(19, pw / 26));
    bk.style.setProperty('--fs', fs + 'px');
    if (st.journal) {
      st.pages = journal().pages.slice();
      if (st.pages.length % 2) st.pages.push('');
    } else if (!keep || !st.pages.length || st.lastW !== pw) {
      st.pages = paginate(st.book, pw, ph, fs);
      st.lastW = pw;
      st.smears = {}; st.stains = {};
    }
    st.per = per;
    st.spread = Math.min(st.spread, Math.max(0, Math.ceil(st.pages.length / per) - 1));
    render();
  }
  // Seite 0: Titelseite mit Bild; dann Text Wort für Wort, bis die Seite voll ist
  function paginate(book, pw, ph, fs) {
    const m = document.createElement('div');
    m.className = 'lib-page lib-measure';
    m.style.cssText = `position:absolute;left:-9999px;top:0;width:${pw}px;height:${ph}px;visibility:hidden;--fs:${fs}px`;
    m.innerHTML = '<div class="lib-in"></div>';
    document.body.appendChild(m);
    const inner = m.firstChild;
    const paras = book.text.split(/\n\s*\n/).map(p => p.trim().split(/\s+/));
    const pages = [{ title: true }];
    let cur = [], idx = 0;   // cur = Liste von Absätzen [{cont, words:[[i,w]]}]
    const html = list => list.map(p => `<p${p.cont ? ' class="cont"' : ''}>${p.words.map(([i, w]) => `<span class="w" data-i="${i}">${esc(w)}</span>`).join(' ')}</p>`).join('');
    const fits = () => inner.scrollHeight <= inner.clientHeight + 1;
    for (const para of paras) {
      cur.push({ cont: false, words: [] });
      for (const w of para) {
        const P = cur[cur.length - 1];
        P.words.push([idx, w]);
        inner.innerHTML = html(cur);
        if (!fits()) {
          P.words.pop();
          if (!P.words.length) cur.pop();
          pages.push({ html: html(cur) });
          cur = [{ cont: true, words: [[idx, w]] }];
        }
        idx++;
      }
    }
    if (cur.length) pages.push({ html: html(cur) + '<p class="lib-end">✦ Ende ✦</p>' });
    m.remove();
    return pages;
  }

  function pageHTML(i) {
    const p = st.pages[i];
    if (st.journal) return `<textarea class="lib-write" data-p="${i}" spellcheck="true" placeholder="${i === 0 ? 'Schreib hier, was du willst – eine Geschichte, ein Tagebuch, Ideen … Alles wird gespeichert.' : 'Weiterschreiben …'}">${esc(p || '')}</textarea>`;
    if (!p) return '<div class="lib-empty">⁂</div>';
    if (p.torn) return '<div class="lib-empty lib-tornmark">Hier wurde eine Seite herausgerissen.</div>';
    if (p.title) {
      const b = st.book, c = CAT[b.cat] || CAT.story;
      return `<div class="lib-title"><small>${c[0]}</small><svg viewBox="0 0 120 120" width="46%" aria-hidden="true">${ART[b.art] || ART.pen}</svg><h3>${esc(b.title)}</h3>${b.by ? `<p>von ${esc(b.by)}</p>` : ''}<span class="lib-orn">❦</span></div>`;
    }
    return p.html;
  }
  function render() {
    const per = st.per, a = st.spread * per;
    const L = el.querySelector('.lib-left'), R = el.querySelector('.lib-right');
    L.querySelector('.lib-in').innerHTML = pageHTML(a);
    L.querySelector('.lib-pno').textContent = a + 1;
    R.classList.toggle('hidden', per === 1);
    if (per === 2) { R.querySelector('.lib-in').innerHTML = pageHTML(a + 1); R.querySelector('.lib-pno').textContent = a + 2; }
    [L, R].forEach((pg, k) => { restoreSmear(pg, a + k); drawStains(pg, a + k); });
    const total = Math.max(1, Math.ceil(st.pages.length / per));
    el.querySelector('.lib-pos').textContent = `${st.spread + 1} / ${total}`;
    el.querySelector('[data-l=prev]').disabled = st.spread === 0;
    el.querySelector('[data-l=next]').disabled = st.spread >= total - 1 && (!st.journal || st.pages.length >= JPAGES);
    el.querySelector('.lib-count').classList.toggle('hidden', !st.journal);
    if (st.journal) jinfo(false);
    if (st.journal) el.querySelectorAll('textarea.lib-write').forEach(t => {
      t.addEventListener('input', () => jinput(t));
      t.addEventListener('pointerdown', e => e.stopPropagation());
    });
  }

  // ---------- Blättern ----------
  function flip(dir) {
    if (!st || st.flipping) return;
    const per = st.per, total = Math.ceil(st.pages.length / per);
    let to = st.spread + dir;
    if (st.journal && to >= total && st.pages.length < JPAGES) { st.pages.push('', ''); saveJournal(st.pages); }
    else if (to < 0 || to >= total) return false;
    const bk = el.querySelector('.lib-book');
    const side = dir > 0 ? el.querySelector(per === 2 ? '.lib-right' : '.lib-left') : el.querySelector('.lib-left');
    const leaf = side.cloneNode(true);
    leaf.classList.add('lib-leaf', dir > 0 ? 'fwd' : 'back');
    leaf.querySelectorAll('textarea').forEach(t => t.setAttribute('readonly', ''));
    bk.appendChild(leaf);
    st.flipping = true;
    st.spread = to; render();
    playSound('flip');
    requestAnimationFrame(() => requestAnimationFrame(() => leaf.classList.add('go')));
    setTimeout(() => { leaf.remove(); st.flipping = false; }, 620);
    return true;
  }

  // ---------- Vorlesen: Wörter erscheinen groß über dem Buch, das Buch blättert selbst ----------
  let aloudT = 0;
  const SPEEDS = [['🐢', 520], ['🚶', 330], ['🐇', 210]];
  function startAloud() {
    if (st.journal) {
      // eigenes Buch: Text der Seiten in Wörter aufteilen
      st.aloudWords = null;
    }
    st.aloud = true;
    el.querySelector('[data-l=aloud]').classList.add('on');
    el.querySelector('[data-l=aloud]').textContent = '⏸ Vorlesen';
    el.querySelector('.lib-aloud').classList.remove('hidden');
    st.wordPos = 0;
    stepAloud();
  }
  function visibleWords() {
    if (st.journal) {
      const a = st.spread * st.per, txt = [st.pages[a], st.per === 2 ? st.pages[a + 1] : ''].join(' ');
      return txt.split(/\s+/).filter(Boolean).map(w => ({ w, node: null }));
    }
    return [...el.querySelectorAll('.lib-page:not(.lib-leaf) .w')].map(n => ({ w: n.textContent, node: n }));
  }
  function stepAloud() {
    clearTimeout(aloudT);
    if (!st || !st.aloud) return;
    const words = visibleWords();
    el.querySelectorAll('.w.on').forEach(n => n.classList.remove('on'));
    if (st.wordPos >= words.length) {
      st.wordPos = 0;
      if (flip(1)) { aloudT = setTimeout(stepAloud, 750); return; }
      stopAloud(); el.querySelector('.lib-aloud').textContent = '✦ Ende ✦'; el.querySelector('.lib-aloud').classList.remove('hidden');
      setTimeout(() => el && el.querySelector('.lib-aloud').classList.add('hidden'), 1800);
      return;
    }
    const cur = words[st.wordPos];
    // Die Anzeige wartet auf die Stimme: Ein neuer Satz beginnt erst, wenn der alte zu Ende gesprochen ist
    if (st.voice && Speak.busy() && st.wordPos && /[.!?“:]$/.test(words[st.wordPos - 1].w)) { aloudT = setTimeout(stepAloud, 150); return; }
    if (cur.node) cur.node.classList.add('on');
    const from = Math.max(0, st.wordPos - 3), ctx = words.slice(from, st.wordPos + 4);
    el.querySelector('.lib-aloud').innerHTML = ctx.map((x, i) => from + i === st.wordPos ? `<b>${esc(x.w)}</b>` : `<span>${esc(x.w)}</span>`).join(' ');
    // Stimme: am Satzanfang den ganzen Satz sprechen
    if (st.voice && 'speechSynthesis' in window && (st.wordPos === 0 || /[.!?“:]$/.test(words[st.wordPos - 1].w))) {
      let end = st.wordPos; while (end < words.length - 1 && !/[.!?]$/.test(words[end].w)) end++;
      Speak.say(words.slice(st.wordPos, end + 1).map(x => x.w).join(' '), { whole: true, replace: false, rate: [0.8, 1, 1.25][st.speed] });   // hinten anstellen: kein Satz wird abgeschnitten
    }
    st.wordPos++;
    const w = cur.w, extra = /[.!?]$/.test(w) ? 2.2 : /[,;:]$/.test(w) ? 1.5 : 1;
    aloudT = setTimeout(stepAloud, SPEEDS[st.speed][1] * extra * (0.6 + Math.min(14, w.length) / 18));
  }
  function stopAloud() {
    clearTimeout(aloudT);
    Speak.stop();
    if (!st || !el) return;
    st.aloud = false;
    const b = el.querySelector('[data-l=aloud]'); b.classList.remove('on'); b.textContent = '🔊 Vorlesen';
    el.querySelector('.lib-aloud').classList.add('hidden');
    el.querySelectorAll('.w.on').forEach(n => n.classList.remove('on'));
  }

  // ---------- Knöpfe ----------
  function act(a) {
    if (!st) return;
    if (a === 'prev') { const was = st.aloud; stopAloud(); flip(-1); if (was) startAloud(); }
    if (a === 'next') { const was = st.aloud; stopAloud(); flip(1); if (was) startAloud(); }
    if (a === 'aloud') st.aloud ? stopAloud() : startAloud();
    if (a === 'speed') { st.speed = (st.speed + 1) % 3; el.querySelector('[data-l=speed]').textContent = SPEEDS[st.speed][0]; }
    if (a === 'voice') {
      st.voice = !st.voice;
      const ok = 'speechSynthesis' in window;
      el.querySelector('[data-l=voice]').textContent = !ok ? '🗣 keine Stimme' : st.voice ? '🗣 Stimme an' : '🗣 Stimme aus';
      if (!st.voice) Speak.stop();
    }
    if (a === 'smear' || a === 'clean') {
      const on = a === 'smear' ? !st.smearOn : !st.cleanOn;
      st.smearOn = a === 'smear' && on; st.cleanOn = a === 'clean' && on;
      for (const k of ['smear', 'clean']) { const b = el.querySelector(`[data-l=${k}]`), v = k === 'smear' ? st.smearOn : st.cleanOn; b.classList.toggle('on', v); b.setAttribute('aria-pressed', String(v)); }
      el.classList.toggle('smearing', st.smearOn); el.classList.toggle('cleaning', st.cleanOn);
    }
    if (a === 'tear') tear();
    if (a === 'addpage' && st.pages.length >= JPAGES) { jinfo(st.pages.every(x => x.trim())); el.querySelector('.lib-count').textContent = `📕 Mehr als ${JPAGES} Seiten hat das Buch nicht`; }
    else if (a === 'addpage') { st.pages.push('', ''); saveJournal(st.pages); st.spread = Math.ceil(st.pages.length / st.per) - 1; render(); playSound('flip'); }
    if (a === 'close') close();
  }

  // Seite rausreißen: Seite fliegt mit gezackter Kante davon, im Buch bleibt ein Rest
  function tear() {
    if (st.journal) return;
    const per = st.per, a = st.spread * per;
    const idx = per === 2 ? a + 1 : a, page = el.querySelector(per === 2 ? '.lib-right' : '.lib-left');
    if (!st.pages[idx] || st.pages[idx].torn || st.pages[idx].title) { if (per === 2 && st.pages[a] && !st.pages[a].torn && !st.pages[a].title) return tearAt(a, el.querySelector('.lib-left')); return; }
    tearAt(idx, page);
  }
  function tearAt(idx, page) {
    const r = page.getBoundingClientRect();
    const fly = page.cloneNode(true);
    fly.classList.add('lib-torn');
    fly.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;margin:0;z-index:10002`;
    let pts = []; for (let y = 0; y <= 100; y += 5) pts.push(`${(y / 5) % 2 ? 3 : 0}% ${y}%`);
    fly.style.clipPath = `polygon(${pts.join(',')}, 100% 100%, 100% 0%)`;
    document.body.appendChild(fly);
    const vx = (Math.random() < 0.5 ? -1 : 1) * (300 + Math.random() * 400), rot = (Math.random() - 0.5) * 120;
    fly.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${vx * 0.3}px,-60px) rotate(${rot * 0.3}deg)`, opacity: 1, offset: 0.25 }, { transform: `translate(${vx}px,${innerHeight}px) rotate(${rot}deg)`, opacity: 0.2 }], { duration: 1400, easing: 'cubic-bezier(.3,.1,.7,1)' }).onfinish = () => fly.remove();
    st.pages[idx] = { torn: true };
    st.torn++;
    playSound('tear');
    render();
  }

  // ---------- Verschmieren (Tinte mit dem Finger verwischen) ----------
  function smearCanvas(page) {
    const cv = page.querySelector('.lib-smear'), r = page.getBoundingClientRect();
    if (cv.width !== Math.round(r.width) || cv.height !== Math.round(r.height)) { cv.width = Math.round(r.width); cv.height = Math.round(r.height); }
    return cv;
  }
  function smearAt(x, y, dx, dy) {
    const page = document.elementsFromPoint(x, y).find(n => n.classList && n.classList.contains('lib-page') && !n.classList.contains('lib-leaf'));
    if (!page) return;
    const cv = smearCanvas(page), c = cv.getContext('2d'), r = page.getBoundingClientRect();
    const px = x - r.left, py = y - r.top;
    const g = c.createRadialGradient(px, py, 0, px, py, 18);
    g.addColorStop(0, 'rgba(40,28,18,.18)'); g.addColorStop(1, 'rgba(40,28,18,0)');
    c.fillStyle = g; c.beginPath(); c.arc(px, py, 18, 0, Math.PI * 2); c.fill();
    const pi = st.spread * st.per + (page.classList.contains('lib-right') ? 1 : 0);
    (st.smears[pi] = st.smears[pi] || { img: null, words: {} });
    st.smears[pi].img = cv.toDataURL();
    // v24: Wörter verrutschen nicht mehr – die Tinte verläuft nur an Ort und Stelle (unscharf, blasser)
    for (const n of document.elementsFromPoint(x, y)) if (n.classList && n.classList.contains('w')) {
      const k = n.dataset.i, o = st.smears[pi].words[k] || { b: 0 };
      o.b = Math.min(3, o.b + 0.3); st.smears[pi].words[k] = o; styleWord(n, o);
    }
  }
  const styleWord = (n, o) => { n.style.color = 'transparent'; n.style.textShadow = `0 0 ${(0.5 + o.b * 1.4).toFixed(1)}px rgba(43,29,16,${Math.max(0.3, 1 - o.b * 0.22).toFixed(2)})`; };

  // ---------- v24: Flecken (Geisterschloss) – manche wischbar, manche für immer ----------
  function hashStr(t) { let h = 7; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0; return h; }
  function stainsFor(pi) {
    if (!st.stainOn || !st.pages[pi] || st.pages[pi].title || st.pages[pi].torn || !st.pages[pi].html) return [];
    if (st.stains[pi]) return st.stains[pi];
    let h = hashStr(st.book.title + '#' + pi); const r = () => { h = (h * 1103515245 + 12345) >>> 0; return (h >>> 8) / 16777216; };
    const n = r() < 0.12 ? 0 : r() < 0.45 ? 1 : 2, L = [];
    for (let i = 0; i < n; i++) L.push({ x: 0.18 + r() * 0.64, y: 0.15 + r() * 0.65, r: 0.07 + r() * 0.07, perm: r() < 0.35, a: 1, seed: Math.floor(r() * 1e6) });
    return (st.stains[pi] = L);
  }
  function blot(c, x, y, R, seed, col, alpha) {
    let h = seed; const r = () => { h = (h * 1103515245 + 12345) >>> 0; return (h >>> 8) / 16777216; };
    c.save(); c.globalAlpha = alpha; c.fillStyle = col;
    c.beginPath(); const n = 18; for (let k = 0; k <= n; k++) { const a = k / n * Math.PI * 2, rr = R * (0.75 + r() * 0.4); k ? c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.85) : c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.85); } c.closePath(); c.fill();
    for (let k = 0; k < 7; k++) { const a = r() * Math.PI * 2, d = R * (0.9 + r() * 0.7), rr = R * (0.08 + r() * 0.16); c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, rr, 0, Math.PI * 2); c.fill(); }
    c.restore();
  }
  function drawStains(page, pi) {
    const cv = page.querySelector('.lib-stain'); if (!cv) return;
    const r = page.getBoundingClientRect(); if (cv.width !== Math.round(r.width) || cv.height !== Math.round(r.height)) { cv.width = Math.round(r.width); cv.height = Math.round(r.height); }
    const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height);
    for (const s of stainsFor(pi)) {
      const x = s.x * cv.width, y = s.y * cv.height, R = s.r * cv.width;
      if (s.perm) { blot(c, x, y, R, s.seed, '#2a160a', 0.96); blot(c, x - R * 0.15, y - R * 0.1, R * 0.6, s.seed + 1, '#4a2a14', 0.5); c.fillStyle = 'rgba(42,22,10,.9)'; c.fillRect(x + R * 0.2, y + R * 0.6, R * 0.08, R * 0.9); }
      else if (s.a > 0) { blot(c, x, y, R * 1.1, s.seed, '#6d7356', 0.93 * s.a); blot(c, x + R * 0.2, y - R * 0.1, R * 0.7, s.seed + 3, '#8a8a62', 0.6 * s.a); for (let k = 0; k < 25; k++) { c.fillStyle = `rgba(60,70,40,${0.5 * s.a})`; c.fillRect(x + Math.sin(s.seed + k * 7) * R, y + Math.cos(s.seed + k * 3) * R * 0.8, 2, 2); } }
    }
  }
  function cleanAt(x, y) {
    const page = document.elementsFromPoint(x, y).find(n => n.classList && n.classList.contains('lib-page') && !n.classList.contains('lib-leaf'));
    if (!page) return;
    const r = page.getBoundingClientRect(), pi = st.spread * st.per + (page.classList.contains('lib-right') ? 1 : 0);
    let hitPerm = false, changed = false;
    for (const s of stainsFor(pi)) {
      const d = Math.hypot(x - r.left - s.x * r.width, y - r.top - s.y * r.height);
      if (d > s.r * r.width * 1.3 + 10) continue;
      if (s.perm) hitPerm = true; else if (s.a > 0) { s.a = Math.max(0, s.a - 0.035); changed = true; if (s.a === 0) playSound('flip'); }
    }
    if (changed) drawStains(page, pi);
    if (hitPerm && !st.permMsg) { st.permMsg = true; const a = el.querySelector('.lib-aloud'); a.textContent = 'Dieser Tintenfleck ist uralt – der geht nie wieder weg. 👻'; a.classList.remove('hidden'); setTimeout(() => { if (st && !st.aloud) a.classList.add('hidden'); }, 2600); }
  }
  function restoreSmear(page, pi) {
    const cv = page.querySelector('.lib-smear'); const sm = st.smears[pi];
    const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height);
    if (!sm) return;
    if (sm.img) { const im = new Image(); im.onload = () => { smearCanvas(page); c.drawImage(im, 0, 0); }; im.src = sm.img; }
    for (const k in sm.words) { const n = page.querySelector(`.w[data-i="${k}"]`); if (n) styleWord(n, sm.words[k]); }
  }

  // ---------- Ziehen und Wegwerfen ----------
  let drag = null;
  function down(e) {
    if (!st || e.button !== 0 || e.target.closest('button, textarea, .lib-bar')) return;
    const bk = el.querySelector('.lib-book');
    if (!bk.contains(e.target)) { if (e.target === el || e.target.classList.contains('lib-stage')) close(); return; }
    if (st.smearOn) { drag = { smear: true, x: e.clientX, y: e.clientY }; e.preventDefault(); return; }
    if (st.cleanOn) { drag = { clean: true }; cleanAt(e.clientX, e.clientY); e.preventDefault(); return; }
    drag = { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, vx: 0, vy: 0, t: performance.now(), moved: false };
    e.preventDefault();
  }
  function move(e) {
    if (!drag) return;
    if (drag.smear) { smearAt(e.clientX, e.clientY, e.clientX - drag.x, e.clientY - drag.y); drag.x = e.clientX; drag.y = e.clientY; return; }
    if (drag.clean) { cleanAt(e.clientX, e.clientY); return; }
    const now = performance.now(), dt = Math.max(1, now - drag.t);
    // v2.0: Drall = wie stark die Bewegung zuletzt eine Kurve beschrieben hat
    const nvx = e.clientX - drag.x, nvy = e.clientY - drag.y, nl = Math.hypot(nvx, nvy);
    if (nl > 1.5) { if (drag.pvx !== undefined) { const c = (drag.pvx * nvy - drag.pvy * nvx) / ((Math.hypot(drag.pvx, drag.pvy) * nl) || 1); drag.curl = (drag.curl || 0) * 0.8 + c; } drag.pvx = nvx; drag.pvy = nvy; }
    drag.vx = drag.vx * 0.6 + (e.clientX - drag.x) / dt * 0.4 * 16; drag.vy = drag.vy * 0.6 + (e.clientY - drag.y) / dt * 0.4 * 16;
    drag.x = e.clientX; drag.y = e.clientY; drag.t = now;
    const dx = drag.x - drag.x0, dy = drag.y - drag.y0;
    if (Math.hypot(dx, dy) > 8) drag.moved = true;
    if (drag.moved) { stopAloud(); const bk = el.querySelector('.lib-book'); bk.style.transition = 'none'; bk.style.transform = `translate(${dx}px,${dy}px) rotate(${dx * 0.03}deg)`; el.classList.add('dragging'); }
  }
  function up() {
    if (!drag) return;
    const d = drag; drag = null;
    if (d.smear || d.clean) return;
    el.classList.remove('dragging');
    const bk = el.querySelector('.lib-book');
    const dx = d.x - d.x0, dy = d.y - d.y0, speed = Math.hypot(d.vx, d.vy);
    if (d.moved && (Math.hypot(dx, dy) > Math.min(innerWidth, innerHeight) * 0.28 || speed > 18)) throwBook(dx, dy, d.vx, d.vy, d.curl || 0);
    else if (d.moved) { bk.style.transition = 'transform .35s cubic-bezier(.2,1.4,.4,1)'; bk.style.transform = ''; }
  }
  function throwBook(x, y, vx, vy, curl = 0) {
    const bk = el.querySelector('.lib-book');
    const spin = Math.max(-1.6, Math.min(1.6, curl * 0.7));
    let px = x, py = y, rot = x * 0.03, vr = (vx || 1) * 0.35 + spin * 9;
    vx = vx || (x > 0 ? 20 : -20); vy = vy || -10;
    const v0x = vx * 60, v0y = vy * 60;
    el.classList.add('closing');
    playSound('whoosh');
    let fr = 0; const cover = getComputedStyle(bk).getPropertyValue('--cover').trim() || '#6b2d2d';
    const step = () => {
      vy += 1.4; px += vx; py += vy; rot += vr; fr++;
      const sc = Math.max(0.3, 1 - Math.abs(py) / innerHeight * 0.5) * Math.max(0.35, 1 - fr * 0.04);
      bk.style.transform = `translate(${px}px,${py}px) rotate(${rot}deg) scale(${sc})`;
      const r = bk.getBoundingClientRect();
      // v24: nach kurzer Zeit übernimmt der Hintergrund – das Buch fliegt sichtbar durch den Raum und landet am Boden
      if (fr > 14 || r.top > innerHeight || r.right < -50 || r.left > innerWidth + 50 || r.bottom < -400) {
        const ex = { x: r.left + r.width / 2, y: r.top + r.height / 2, vx: vx * 60, vy: vy * 60, rot: rot * Math.PI / 180, vr: vr * 60 * Math.PI / 180, w: Math.min(r.width, 420), h: Math.min(r.height, 300), col: cover, v0x, v0y, spin };
        close(true, ex); return;
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function close(thrown, exit) {
    if (!st) return;
    stopAloud();
    if (st.journal) { clearTimeout(st.saveT); el.querySelectorAll('textarea.lib-write').forEach(t => { st.pages[+t.dataset.p] = t.value; }); saveJournal(st.pages); }
    const cb = st.onClose, info = { thrown: !!thrown, torn: st.torn, exit: exit || null };
    st = null;
    el.classList.remove('open', 'smearing', 'cleaning', 'dragging', 'old');
    el.classList.add('hidden');
    if (!thrown) playSound('close');
    if (cb) try { cb(info); } catch (e) {}
  }

  // ---------- Geräusche (leise, im Browser erzeugt) ----------
  function playSound(k) {
    const S = typeof BG !== 'undefined' ? BG.U.sound() : null;
    if (!S) return;
    if (k === 'flip') S.noise({ dur: 0.18, vol: 0.05, bus: 'sfx', band: 3000, q: 0.6 });
    if (k === 'open' || k === 'close') S.noise({ dur: 0.1, vol: 0.06, bus: 'sfx', lowpass: 900 });
    if (k === 'tear') { for (let i = 0; i < 6; i++) setTimeout(() => S.noise({ dur: 0.05, vol: 0.07, bus: 'sfx', band: 2400 + i * 300, q: 1.5 }), i * 35); }
    if (k === 'whoosh') S.noise({ dur: 0.35, vol: 0.05, bus: 'sfx', band: 700, q: 0.7 });
    if (k === 'thud') S.tone({ freq: 90, slideTo: 50, dur: 0.18, type: 'sine', vol: 0.2 });
  }

  return { open, openJournal, isOpen: () => !!st, CAT, ART };
})();

// =====================================================================
// v2.0: BookThrow – Wurfphysik in echter Zentralperspektive (auch fürs Geisterschloss)
//   • Wurfstärke bestimmt die Weite; ein sanfter, gerader Wurf fliegt kaum
//   • Drall (Kurve beim Ziehen) lässt das Buch seitlich abbiegen
//   • Wände/Rückwand: Abprall – und Bücher fallen aus dem Regal
//   • Größe skaliert mit der Tiefe
// =====================================================================
const BookThrow = (() => {
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // Raum aus der Rückwand ableiten: Seitenwand-Kanten laufen von (0,h) zur Rückwand-Ecke (bx0,by1)
  function room(w, h, bx0, by1, by0) {
    const t = (w / 2) / bx0, hy = h + t * (by1 - h), f = h - hy, Z1 = f / (by1 - hy), Wr = (w / 2) / f;
    const Hc = 1 + (hy - by0) * Z1 / f;
    return { w, h, hy, f, Z1, Wr, Hc, bx0, by1,
      P(X, Y, Z) { return { x: w / 2 + f * X / Z, y: hy + f * (1 - Y) / Z, s: f / Z }; },
      floorAt(x, y) { const Z = f / Math.max(1, y - hy); return { X: (x - w / 2) * Z / f, Z }; },
      floorXL(y) { return bx0 * (h - y) / (h - by1); } };
  }
  function launch(R, ex, extra) {
    const Z = 1.06, sc = Z / R.f;
    const x = clamp(ex.x, 20, R.w - 20), y = clamp(ex.y, R.hy + 30, R.h - 10);
    const vx0 = ex.v0x !== undefined ? ex.v0x : ex.vx || 0, vy0 = ex.v0y !== undefined ? ex.v0y : ex.vy || 0;
    const fwd = Math.max(0, -vy0) + Math.abs(vx0) * 0.2;
    return Object.assign({
      X: clamp((x - R.w / 2) * sc, -R.Wr + 0.1, R.Wr - 0.1), Y: clamp(1 - (y - R.hy) * sc, 0.25, R.Hc - 0.25), Z,
      vX: vx0 * sc * 0.7, vY: clamp(-vy0 * sc * 0.35, -1.5, 2.2) + 0.3, vZ: fwd * sc + 0.12,
      spin: clamp(ex.spin || 0, -1.6, 1.6), rot: ex.rot || 0, vr: clamp(ex.vr || 0, -14, 14), tum: 0,
      vt: (Math.abs(ex.spin || 0) * 5 + 2.5) * (Math.random() < 0.5 ? -1 : 1), bw: 0.11, bh: 0.075, rest: false, k: 0
    }, extra || {});
  }
  function step(R, b, dt, cb = {}) {
    if (b.rest) return;
    b.k += dt;
    const air = b.Y > 0.001 || b.vY > 0;
    if (air) { b.vY -= 4.5 * dt; b.vX += b.spin * Math.max(0.3, b.vZ) * 1.3 * dt; b.spin *= Math.pow(0.5, dt); }
    const fr = Math.pow(air ? 0.85 : 0.03, dt);
    b.vX *= fr; b.vZ *= fr;
    b.X += b.vX * dt; b.Y += b.vY * dt; b.Z += b.vZ * dt;
    b.rot += b.vr * dt; if (air) b.tum += b.vt * dt; else { b.vr *= Math.pow(0.03, dt); b.tum = Math.round(b.tum / Math.PI) * Math.PI; }
    const m = b.bw * 0.6;
    if (Math.abs(b.X) > R.Wr - m) { const side = b.X > 0 ? 1 : -1, sp = Math.abs(b.vX); b.X = side * (R.Wr - m); b.vX = -b.vX * 0.45; b.vZ *= 0.75; b.spin *= -0.4; b.vr = -b.vr * 0.6; if (sp > 0.25 && cb.wall) cb.wall(side, b, sp); }
    if (b.Z > R.Z1 - 0.03) { const sp = b.vZ; b.Z = R.Z1 - 0.03; b.vZ = -Math.abs(b.vZ) * 0.18; b.vX *= 0.6; if (sp > 0.25 && cb.back) cb.back(b, sp); }
    if (b.Z < 0.82) { b.Z = 0.82; b.vZ = Math.abs(b.vZ) * 0.3; }
    if (b.Y > R.Hc - 0.05) { b.Y = R.Hc - 0.05; b.vY = -Math.abs(b.vY) * 0.3; }
    if (b.Y < 0) { b.Y = 0; if (b.vY < -0.8) { b.vY = -b.vY * 0.3; b.vX *= 0.7; b.vZ *= 0.7; b.vr *= 0.6; if (cb.bounce) cb.bounce(b, b.vY); } else b.vY = 0; }
    if ((b.Y <= 0 && b.vY === 0 && Math.hypot(b.vX, b.vZ) < 0.05) || b.k > 7) { b.Y = 0; b.rest = true; if (cb.land) cb.land(b); }
  }
  // paint(ctx, W, H) malt das Buch mittig; liegt es am Boden, wird es flach (perspektivisch gestaucht) gezeigt
  function draw(ctx, R, b, paint) {
    const p = R.P(b.X, b.Y, b.Z), sh = R.P(b.X, 0, b.Z), W = b.bw * p.s, H = b.bh * p.s, flat = b.Y < 0.015;
    ctx.fillStyle = `rgba(0,0,0,${0.38 * clamp(1 - b.Y / 1.4, 0.12, 1)})`; ctx.beginPath(); ctx.ellipse(sh.x + W * 0.05, sh.y + W * 0.04, W * 0.62, W * 0.22, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(p.x, p.y - (flat ? W * 0.06 : 0));
    if (flat) { ctx.scale(1, 0.46); ctx.rotate(b.rot); }
    else { ctx.rotate(b.rot); ctx.scale(1, Math.max(0.12, Math.abs(Math.cos(b.tum)))); }
    paint(ctx, W, H, flat);
    ctx.restore();
    return sh.y;
  }
  function plainBook(col) {
    return (ctx, W, H, flat) => {
      if (flat) { ctx.fillStyle = '#d9cba6'; ctx.fillRect(-W / 2 + 2, -H / 2 + 3, W, H); }
      ctx.fillStyle = col; ctx.fillRect(-W / 2, -H / 2, W, H);
      ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillRect(-W / 2, -H / 2, W * 0.1, H);
      ctx.fillStyle = 'rgba(214,172,92,.75)'; ctx.fillRect(-W / 2 + W * 0.18, -H * 0.3, W * 0.7, Math.max(1, H * 0.06)); ctx.fillRect(-W / 2 + W * 0.18, H * 0.24, W * 0.7, Math.max(1, H * 0.06));
      ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(-W / 2, -H / 2, W, H * 0.3);
    };
  }
  return { room, launch, step, draw, plainBook };
})();

// =====================================================================
// Die Szene
// =====================================================================
(() => {
  if (typeof BG === 'undefined') return;
  const { TAU, rnd, lerp, clamp, noise, seeded, glow, pick } = BG.U;
  const BOOKS = typeof LIBRARY_BOOKS !== 'undefined' ? LIBRARY_BOOKS : [];
  const SPINES = ['#6b1f1f', '#1f3a5f', '#2d4a2b', '#5a3a1a', '#3d2352', '#7a5a1a', '#4a1f2e', '#1f4a4a', '#5e2d14', '#2b2b4a', '#704214', '#3a4d1f'];
  const SKIN = ['#f1c7a5', '#d9a47c', '#a86f4c', '#7a4a2c', '#f6d5bb'];
  const HAIR = ['#2b1a10', '#6b3a1a', '#c98a3a', '#e8d090', '#1a1a1a', '#8a8a8a', '#a33a1a'];
  const CLOTH = ['#2f4a6b', '#6b2f3a', '#3a5a3a', '#5a4a7a', '#7a5a2a', '#2a2a3a', '#8a3a5a'];

  // ---------- Raum ausmessen (Zentralperspektive) ----------
  function layout(w, h) {
    const L = {};
    L.back = { x0: w * 0.31, x1: w * 0.69, y0: h * 0.13, y1: h * 0.6 };
    const B = L.back;
    // Regalbretter an den Seitenwänden: Anteil f von oben (0) bis unten (1)
    L.shelfF = [0.06, 0.2, 0.34, 0.48, 0.62, 0.76, 0.9];
    L.sideY = (side, f, x) => {   // y einer Regal-Linie an Stelle x der Seitenwand
      const k = side < 0 ? x / B.x0 : (w - x) / (w - B.x1);
      return lerp(lerp(0, h, f), lerp(B.y0, B.y1, f), clamp(k, 0, 1));
    };
    const r = seeded(11);
    L.books = [];
    for (const side of [-1, 1]) {
      for (let s = 0; s < L.shelfF.length - 1; s++) {
        let x = 4;
        while (x < B.x0 - 6) {
          const depth = x / B.x0;                       // 0 vorn … 1 hinten
          const bw = lerp(30, 6, Math.pow(depth, 0.8)) * (0.7 + r() * 0.6);
          if (r() < 0.05) { x += bw * 1.6; continue; }
          const tall = 0.72 + r() * 0.24;
          const X0 = side < 0 ? x : w - x - bw, X1 = X0 + bw;
          L.books.push({ side, s, X0, X1, tall, col: SPINES[Math.floor(r() * SPINES.length)], band: r() < 0.6, idx: L.books.length, depth });
          x += bw + 0.6;
        }
      }
    }
    // Rückwand: Regale links und rechts vom Fenster
    L.win = { x0: w * 0.445, x1: w * 0.555, y0: B.y0 + (B.y1 - B.y0) * 0.1, y1: B.y1 - (B.y1 - B.y0) * 0.08 };
    L.backBooks = [];
    const rows = 6, rh = (B.y1 - B.y0) / rows;
    for (const [a, b] of [[B.x0 + 4, L.win.x0 - 10], [L.win.x1 + 10, B.x1 - 4]]) {
      for (let k = 0; k < rows; k++) {
        if (k === 2) continue;   // Galerie
        let x = a;
        while (x < b - 3) { const bw = 3 + r() * 4; L.backBooks.push({ x, y: B.y0 + k * rh + rh * (0.25 + r() * 0.15), w: bw, h: rh * (0.6 - r() * 0.15), col: SPINES[Math.floor(r() * SPINES.length)] }); x += bw + 0.5; }
      }
    }
    L.galleryY = B.y0 + rh * 2.6;
    L.rh = rh;
    const u = Math.min(w, h * 1.5) / 1000;
    L.u = u;
    // v2.0: echte Perspektive – Maßstab einer Figur hängt nur von ihrem Fußpunkt ab
    const R = L.R = BookThrow.room(w, h, B.x0, B.y1, B.y0);
    L.K = 0.0032 * Math.min(1.25, Math.max(0.75, w / h / 1.6));
    L.sc = y => Math.max(0.2, (y - R.hy) * L.K);
    const rugHalf = y => lerp(w * 0.03, w * 0.15, clamp((y - B.y1) / (h - B.y1), 0, 1));
    // Lesetische stehen auf dem Boden, zwischen Regalwand und Teppich
    L.tables = [];
    for (const side of [-1, 1]) {
      const fy = lerp(B.y1, h, 0.56), xl = R.floorXL(fy), xr = w / 2 - rugHalf(fy) - 10;
      const sc = L.sc(fy), tw = Math.min(220 * sc, (xr - xl - 16) * 0.95), ts = tw / 220;
      const cx = side < 0 ? (xl + 8 + xr) / 2 : w - (xl + 8 + xr) / 2;
      L.tables.push({ x: cx, fy, s: ts, w: tw, y: fy - 70 * ts });
    }
    // Pult vorn rechts (Vordergrund)
    L.desk = { x: w * 0.86, y: h * 0.93, w: 260 * u };
    // Treppe zur Galerie an der Rückwand rechts, Tür oben links
    L.stair = { x0: B.x1 - (B.x1 - B.x0) * 0.04, x1: Math.max(L.win.x1 + 14, B.x1 - (B.x1 - B.x0) * 0.33), y0: B.y1, y1: L.galleryY };
    L.door = { x: B.x0 + (B.x1 - B.x0) * 0.07, y: L.galleryY, w: rh * 0.9, h: rh * 1.45 };
    // Regallücken, die die Bibliothekarin erreichen kann (sie steht an der Wand)
    L.gaps = [];
    const rg = seeded(77);
    for (const side of [-1, 1]) for (let s2 = 3; s2 < L.shelfF.length - 1; s2++) {
      for (let k = 0; k < 2; k++) {
        const X0b = lerp(B.x0 * 0.35, B.x0 * 0.85, rg()), depth = X0b / B.x0, bw = lerp(30, 6, Math.pow(depth, 0.8)) * 0.9;
        const X0 = side < 0 ? X0b : w - X0b - bw, X1 = X0 + bw;
        // Bücher an dieser Stelle entfernen → echte Lücke
        L.books = L.books.filter(b => !(b.side === side && b.s === s2 && b.X1 > X0 - 0.5 && b.X0 < X1 + 0.5));
        const fy = side < 0 ? lerp(h, B.y1, (X0 + X1) / 2 / B.x0) : lerp(h, B.y1, (w - (X0 + X1) / 2) / (w - B.x1));
        const top = L.sideY(side, L.shelfF[s2], (X0 + X1) / 2), bot = L.sideY(side, L.shelfF[s2 + 1], (X0 + X1) / 2);
        const reach = fy - 118 * L.sc(fy);
        if (top < reach - 60 || bot > fy) continue;
        L.gaps.push({ side, s: s2, X0, X1, depth, fy, col: SPINES[Math.floor(rg() * SPINES.length)], tall: 0.75 + rg() * 0.2, filled: false });
      }
    }
    L.books.forEach((b, i) => { b.idx = i; });
    return L;
  }

  // ---------- Leute ----------
  function makePeople(L, r) {
    const P = [];
    L.tables.forEach((t, ti) => {
      for (let k = 0; k < 2; k++) {
        const x = t.x + (k - 0.5) * t.w * 0.5;
        P.push({ kind: 'sit', table: ti, x, y: t.y - 4 * t.s, s: t.s, skin: SKIN[Math.floor(r() * SKIN.length)], hair: HAIR[Math.floor(r() * HAIR.length)], cloth: CLOTH[Math.floor(r() * CLOTH.length)],
          book: SPINES[Math.floor(r() * SPINES.length)], bookIdx: Math.floor(r() * 100), state: 'read', timer: rnd(2, 6), turn: 0, glasses: r() < 0.4, long: r() < 0.5, ph: r() * 10 });
      }
    });
    return P;
  }

  function bookPoly(L, b) {
    const top0 = L.sideY(b.side, L.shelfF[b.s], b.X0), bot0 = L.sideY(b.side, L.shelfF[b.s + 1], b.X0);
    const top1 = L.sideY(b.side, L.shelfF[b.s], b.X1), bot1 = L.sideY(b.side, L.shelfF[b.s + 1], b.X1);
    const gap0 = bot0 - top0, gap1 = bot1 - top1;
    const y0a = bot0 - gap0 * 0.08 - gap0 * 0.86 * b.tall, y1a = bot1 - gap1 * 0.08 - gap1 * 0.86 * b.tall, yb0 = bot0 - gap0 * 0.08, yb1 = bot1 - gap1 * 0.08;
    b.pp = { y0a, y1a, yb0, yb1 };
    b.poly = [[b.X0, y0a], [b.X1, y1a], [b.X1, yb1], [b.X0, yb0]];
    b.box = { x0: b.X0, x1: b.X1, y0: Math.min(y0a, y1a), y1: Math.max(yb0, yb1) };
  }
  // ---------- Den Raum malen (einmal, im Zwischenspeicher) ----------
  function paintRoom(g, w, h, L) {
    const B = L.back;
    // Decke
    let gr = g.createLinearGradient(0, 0, 0, B.y0); gr.addColorStop(0, '#120a05'); gr.addColorStop(1, '#2a180c');
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(B.x1, B.y0); g.lineTo(B.x0, B.y0); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(90,55,25,.55)'; g.lineWidth = 3;
    for (let i = 0; i <= 8; i++) { const fx = i / 8; g.beginPath(); g.moveTo(w * fx, 0); g.lineTo(lerp(B.x0, B.x1, fx), B.y0); g.stroke(); }
    for (let k = 1; k < 5; k++) { const f = Math.pow(k / 5, 1.6), y = lerp(0, B.y0, f), xl = lerp(0, B.x0, f), xr = lerp(w, B.x1, f); g.beginPath(); g.moveTo(xl, y); g.lineTo(xr, y); g.stroke(); }
    // Boden: Dielen
    gr = g.createLinearGradient(0, B.y1, 0, h); gr.addColorStop(0, '#3a2414'); gr.addColorStop(1, '#5e3b20');
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, h); g.lineTo(w, h); g.lineTo(B.x1, B.y1); g.lineTo(B.x0, B.y1); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(20,10,4,.45)'; g.lineWidth = 1.2;
    for (let i = 0; i <= 26; i++) { const fx = i / 26; g.beginPath(); g.moveTo(lerp(-w * 0.6, w * 1.6, fx), h); g.lineTo(lerp(B.x0, B.x1, fx), B.y1); g.stroke(); }
    for (let k = 1; k < 14; k++) { const f = Math.pow(k / 14, 2.1), y = lerp(B.y1, h, f), xl = lerp(B.x0, -w * 0.6, f), xr = lerp(B.x1, w * 1.6, f); g.globalAlpha = 0.5; g.beginPath(); g.moveTo(xl, y); g.lineTo(xr, y); g.stroke(); g.globalAlpha = 1; }
    // Teppich
    const cw0 = w * 0.06, cw1 = w * 0.3;
    g.fillStyle = '#5a1515'; g.beginPath(); g.moveTo(w / 2 - cw1 / 2, h); g.lineTo(w / 2 + cw1 / 2, h); g.lineTo(w / 2 + cw0 / 2, B.y1 + 2); g.lineTo(w / 2 - cw0 / 2, B.y1 + 2); g.closePath(); g.fill();
    g.strokeStyle = '#b8862e'; g.lineWidth = 2;
    for (const k of [0.08, 0.92]) { g.beginPath(); g.moveTo(w / 2 + (k - 0.5) * cw1, h); g.lineTo(w / 2 + (k - 0.5) * cw0, B.y1 + 2); g.stroke(); }
    // Seitenwände mit Regalen
    for (const side of [-1, 1]) {
      const xe = side < 0 ? B.x0 : B.x1, xo = side < 0 ? 0 : w;
      gr = g.createLinearGradient(xo, 0, xe, 0); gr.addColorStop(0, '#24150b'); gr.addColorStop(1, '#170d06');
      g.fillStyle = gr; g.beginPath(); g.moveTo(xo, 0); g.lineTo(xe, B.y0); g.lineTo(xe, B.y1); g.lineTo(xo, h); g.closePath(); g.fill();
    }
    // Bücher an den Seitenwänden
    for (const b of L.books) {
      bookPoly(L, b);
      const { y0a, y1a, yb0, yb1 } = b.pp;
      const shade = 1 - b.depth * 0.55;
      g.fillStyle = b.col; g.globalAlpha = 1;
      g.beginPath(); b.poly.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill();
      g.fillStyle = `rgba(0,0,0,${0.55 - shade * 0.5})`; g.fill();
      if (b.band && b.X1 - b.X0 > 5) { g.fillStyle = 'rgba(214,172,92,.55)'; for (const f of [0.15, 0.82]) { const ya = lerp(y0a, yb0, f), yb = lerp(y1a, yb1, f); g.beginPath(); g.moveTo(b.X0 + 1, ya); g.lineTo(b.X1 - 1, yb); g.lineTo(b.X1 - 1, yb + 2.5 * shade); g.lineTo(b.X0 + 1, ya + 2.5 * shade); g.fill(); } }
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(b.side < 0 ? b.X1 - 1 : b.X0, Math.min(y0a, y1a), 1, Math.max(yb0, yb1) - Math.min(y0a, y1a));
    }
    for (const b of L.gaps) { bookPoly(L, b); g.fillStyle = '#0c0603'; g.beginPath(); b.poly.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); }
    // Regalbretter
    for (const side of [-1, 1]) for (const f of L.shelfF) {
      const xo = side < 0 ? 0 : w, xe = side < 0 ? B.x0 : B.x1;
      g.fillStyle = '#4a2c17'; g.beginPath(); g.moveTo(xo, L.sideY(side, f, xo) - 2); g.lineTo(xe, L.sideY(side, f, xe) - 1); g.lineTo(xe, L.sideY(side, f, xe) + 3); g.lineTo(xo, L.sideY(side, f, xo) + 16); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(160,110,60,.5)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(xo, L.sideY(side, f, xo) - 2); g.lineTo(xe, L.sideY(side, f, xe) - 1); g.stroke();
    }
    // senkrechte Regal-Pfosten (perspektivisch)
    for (const side of [-1, 1]) for (const fx of [0.02, 0.3, 0.55, 0.75, 0.9]) {
      const x = side < 0 ? B.x0 * fx : w - (w - B.x1) * fx, wd = lerp(22, 4, fx);
      g.fillStyle = '#2e1a0c'; g.fillRect(x - wd / 2, L.sideY(side, 0.02, x), wd, L.sideY(side, 0.98, x) - L.sideY(side, 0.02, x));
    }
    // Rückwand
    gr = g.createLinearGradient(0, B.y0, 0, B.y1); gr.addColorStop(0, '#22140a'); gr.addColorStop(1, '#2e1c0e');
    g.fillStyle = gr; g.fillRect(B.x0, B.y0, B.x1 - B.x0, B.y1 - B.y0);
    for (const b of L.backBooks) { g.fillStyle = b.col; g.fillRect(b.x, b.y, b.w, b.h); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(b.x, b.y, b.w, b.h); }
    const rh = (B.y1 - B.y0) / 6;
    g.fillStyle = '#3a2210'; for (let k = 1; k <= 6; k++) g.fillRect(B.x0, B.y0 + k * rh - 3, B.x1 - B.x0, 3);
    // Galerie-Boden (das Geländer kommt später, vor die Leute)
    const gy = L.galleryY;
    g.fillStyle = '#2a180c'; g.fillRect(B.x0, gy - rh * 0.55, B.x1 - B.x0, rh * 0.55);
    g.fillStyle = '#3e2410'; g.fillRect(B.x0, gy, B.x1 - B.x0, 6);
    // Tür auf der Galerie
    const Dd = L.door;
    g.fillStyle = '#0e0703'; g.beginPath(); g.moveTo(Dd.x - Dd.w / 2, gy); g.lineTo(Dd.x - Dd.w / 2, gy - Dd.h + Dd.w / 2); g.arc(Dd.x, gy - Dd.h + Dd.w / 2, Dd.w / 2, Math.PI, 0); g.lineTo(Dd.x + Dd.w / 2, gy); g.fill();
    g.strokeStyle = '#6b4423'; g.lineWidth = 3; g.stroke();
    g.fillStyle = 'rgba(255,200,120,.12)'; g.fillRect(Dd.x - Dd.w / 2 + 3, gy - Dd.h * 0.5, Dd.w - 6, Dd.h * 0.5);
    // Fenster mit Bogen
    const W = L.win, cx = (W.x0 + W.x1) / 2, rr = (W.x1 - W.x0) / 2;
    g.save(); g.beginPath(); g.moveTo(W.x0, W.y1); g.lineTo(W.x0, W.y0 + rr); g.arc(cx, W.y0 + rr, rr, Math.PI, 0); g.lineTo(W.x1, W.y1); g.closePath();
    gr = g.createLinearGradient(0, W.y0, 0, W.y1); gr.addColorStop(0, '#f6d9a0'); gr.addColorStop(0.6, '#e9b97a'); gr.addColorStop(1, '#c98a52');
    g.fillStyle = gr; g.fill(); g.clip();
    g.fillStyle = 'rgba(120,90,60,.35)'; g.beginPath(); g.ellipse(cx - rr * 0.3, W.y1 - (W.y1 - W.y0) * 0.1, rr * 0.9, (W.y1 - W.y0) * 0.12, 0, 0, TAU); g.fill();
    g.restore();
    g.strokeStyle = '#2a170a'; g.lineWidth = 4; g.beginPath(); g.moveTo(W.x0, W.y1); g.lineTo(W.x0, W.y0 + rr); g.arc(cx, W.y0 + rr, rr, Math.PI, 0); g.lineTo(W.x1, W.y1); g.closePath(); g.stroke();
    g.lineWidth = 2; g.beginPath(); g.moveTo(cx, W.y0); g.lineTo(cx, W.y1); for (let k = 1; k < 5; k++) { const y = W.y0 + rr + (W.y1 - W.y0 - rr) * k / 5; g.moveTo(W.x0, y); g.lineTo(W.x1, y); } g.stroke();
    // Leiter links
    const lx = B.x0 * 0.42;
    g.strokeStyle = '#6b4423'; g.lineWidth = 5 * L.u + 1;
    g.beginPath(); g.moveTo(lx - 10, L.sideY(-1, 0.1, lx)); g.lineTo(lx - 34 * L.u, L.sideY(-1, 0.99, lx) + 10); g.moveTo(lx + 22 * L.u, L.sideY(-1, 0.1, lx + 22 * L.u)); g.lineTo(lx, L.sideY(-1, 0.99, lx) + 6); g.stroke();
    g.lineWidth = 3 * L.u + 1;
    for (let k = 1; k < 12; k++) { const f = k / 12; g.beginPath(); g.moveTo(lerp(lx - 10, lx - 34 * L.u, f), lerp(L.sideY(-1, 0.1, lx), L.sideY(-1, 0.99, lx) + 10, f)); g.lineTo(lerp(lx + 22 * L.u, lx, f), lerp(L.sideY(-1, 0.1, lx + 22 * L.u), L.sideY(-1, 0.99, lx) + 6, f)); g.stroke(); }
    // Treppe zur Galerie (an der Rückwand)
    const St = L.stair, nS = 12;
    g.fillStyle = '#1e1008'; g.beginPath(); g.moveTo(St.x0 + 6, St.y0); g.lineTo(St.x1 - 4, St.y1); g.lineTo(St.x1 - 4, St.y1 + 8); g.lineTo(St.x0 + 6, St.y0 + 2); g.fill();
    for (let k = 0; k < nS; k++) {
      const xa = lerp(St.x0, St.x1, k / nS), xb = lerp(St.x0, St.x1, (k + 1) / nS), ya = lerp(St.y0, St.y1, k / nS), yb = lerp(St.y0, St.y1, (k + 1) / nS);
      g.fillStyle = '#5a3418'; g.fillRect(Math.min(xa, xb), yb, Math.abs(xb - xa) + 1, ya - yb);
      g.fillStyle = '#7a4a24'; g.fillRect(Math.min(xa, xb), yb, Math.abs(xb - xa) + 1, 2);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(Math.min(xa, xb), yb + (ya - yb) * 0.6, Math.abs(xb - xa) + 1, (ya - yb) * 0.4);
    }
    g.fillStyle = '#3a200e'; g.beginPath(); g.moveTo(St.x0 + 4, St.y0); g.lineTo(St.x1, St.y1); g.lineTo(St.x1 + 6, St.y1 + 6); g.lineTo(St.x0 + 10, St.y0); g.fill();
    // Kanten der Wände
    g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 2; g.strokeRect(B.x0, B.y0, B.x1 - B.x0, B.y1 - B.y0);
  }
  // Geländer der Galerie + Treppengeländer (vor den Leuten oben)
  function paintRail(g, w, h, L) {
    const B = L.back, gy = L.galleryY, rh = L.rh, St = L.stair, top = gy - rh * 0.5;
    g.fillStyle = '#3e2410'; g.fillRect(B.x0, gy, B.x1 - B.x0, 6); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(B.x0, gy + 6, B.x1 - B.x0, 3);
    g.strokeStyle = '#7a4f28'; g.lineWidth = 1.6;
    // Galerie: Handlauf mit Öffnung, wo die Treppe ankommt
    const gapA = St.x1 - 4, gapB = St.x1 + rh * 0.55;
    g.beginPath(); g.moveTo(B.x0, top); g.lineTo(gapA, top); g.moveTo(gapB, top); g.lineTo(B.x1, top); g.stroke();
    for (let x = B.x0 + 4; x < B.x1; x += 7) { if (x > gapA && x < gapB) continue; g.beginPath(); g.moveTo(x, top); g.lineTo(x, gy); g.stroke(); }
    g.fillStyle = '#5a3418'; for (const x of [gapA, gapB]) { g.fillRect(x - 2, top - 3, 4, gy - top + 3); g.beginPath(); g.arc(x, top - 4, 3, 0, TAU); g.fill(); }
    // Treppengeländer (vorne an der Treppe)
    g.lineWidth = 2; g.beginPath(); g.moveTo(St.x0 + 2, St.y0 - rh * 0.55); g.lineTo(St.x1 - 2, St.y1 - rh * 0.5); g.stroke();
    g.lineWidth = 1.3; for (let k = 0; k <= 12; k++) { const x = lerp(St.x0, St.x1, k / 12), y = lerp(St.y0, St.y1, k / 12); g.beginPath(); g.moveTo(x, y - rh * (0.55 - 0.05 * k / 12)); g.lineTo(x, y); g.stroke(); }
    g.fillStyle = '#5a3418'; g.fillRect(St.x0 - 2, St.y0 - rh * 0.62, 5, rh * 0.62);
  }
  function paintVignette(g, w, h) {
    const v = g.createRadialGradient(w / 2, h * 0.45, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.8);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.62)');
    g.fillStyle = v; g.fillRect(0, 0, w, h);
  }

  // ---------- Möbel und Leute (jedes Bild) ----------
  function table(ctx, t) {
    const u = t.s, w = t.w, d = 34 * u, x0 = t.x - w / 2;
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(t.x, t.fy, w * 0.55, 10 * u, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#3a2210'; ctx.fillRect(x0 + 8 * u, t.y, 10 * u, 70 * u); ctx.fillRect(x0 + w - 18 * u, t.y, 10 * u, 70 * u);
    ctx.fillStyle = '#5a3418'; ctx.beginPath(); ctx.moveTo(x0 + 14 * u, t.y - d); ctx.lineTo(x0 + w - 14 * u, t.y - d); ctx.lineTo(x0 + w, t.y); ctx.lineTo(x0, t.y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3e230f'; ctx.fillRect(x0, t.y, w, 12 * u);
    ctx.strokeStyle = 'rgba(200,140,80,.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0, t.y); ctx.lineTo(x0 + w, t.y); ctx.stroke();
  }
  function lamp(ctx, x, y, u, t) {
    const fl = 0.92 + 0.08 * noise(t * 2, x);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.55 * fl; ctx.drawImage(glow('rgba(255,210,120,.8)', 128), x - 90 * u, y - 70 * u, 180 * u, 150 * u); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#b8862e'; ctx.fillRect(x - 2 * u, y - 30 * u, 4 * u, 30 * u); ctx.fillRect(x - 12 * u, y - 4 * u, 24 * u, 4 * u);
    ctx.fillStyle = '#1f6b3a'; ctx.beginPath(); ctx.moveTo(x - 22 * u, y - 26 * u); ctx.quadraticCurveTo(x, y - 46 * u, x + 22 * u, y - 26 * u); ctx.lineTo(x + 18 * u, y - 24 * u); ctx.lineTo(x - 18 * u, y - 24 * u); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,230,160,.9)'; ctx.fillRect(x - 16 * u, y - 25 * u, 32 * u, 2 * u);
  }
  // Person hinter dem Tisch (Oberkörper), hält ein Buch
  function person(ctx, p, t) {
    const s = p.s * 1.05, x = p.x, y = p.y;
    const bob = Math.sin(t * 0.8 + p.ph) * 1.2 * s;
    const look = p.state === 'surprised' ? -6 * s : p.state === 'search' ? Math.sin(t * 3 + p.ph) * 5 * s : Math.sin(t * 0.4 + p.ph) * 1.5 * s;
    // Stuhllehne
    ctx.fillStyle = '#2e1a0c'; ctx.fillRect(x - 26 * s, y - 92 * s, 52 * s, 60 * s); ctx.fillStyle = '#4a2a14'; ctx.fillRect(x - 22 * s, y - 88 * s, 44 * s, 10 * s);
    // Körper
    ctx.fillStyle = p.cloth; ctx.beginPath(); ctx.moveTo(x - 24 * s, y); ctx.quadraticCurveTo(x - 26 * s, y - 52 * s + bob, x, y - 56 * s + bob); ctx.quadraticCurveTo(x + 26 * s, y - 52 * s + bob, x + 24 * s, y); ctx.closePath(); ctx.fill();
    // Kopf
    const hx = x + look * 0.4, hy = y - 70 * s + bob;
    if (p.long) { ctx.fillStyle = p.hair; ctx.beginPath(); ctx.ellipse(hx, hy + 6 * s, 15 * s, 20 * s, 0, 0, TAU); ctx.fill(); }
    ctx.fillStyle = p.skin; ctx.beginPath(); ctx.ellipse(hx, hy, 12 * s, 14 * s, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = p.hair; ctx.beginPath(); ctx.ellipse(hx, hy - 7 * s, 13 * s, 9 * s, 0, Math.PI, TAU); ctx.fill();
    // Gesicht: Augen schauen ins Buch (nach unten) oder erschrocken
    ctx.fillStyle = '#2a1a10';
    const ey = p.state === 'surprised' ? hy - 2 * s : hy + 2 * s;
    if (p.state === 'surprised') { ctx.beginPath(); ctx.arc(hx - 4 * s, ey, 2 * s, 0, TAU); ctx.arc(hx + 4 * s, ey, 2 * s, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(hx, hy + 8 * s, 2.5 * s, 3 * s, 0, 0, TAU); ctx.fill(); }
    else { ctx.fillRect(hx - 6 * s, ey, 4 * s, 1.3 * s); ctx.fillRect(hx + 2 * s, ey, 4 * s, 1.3 * s); }
    if (p.glasses) { ctx.strokeStyle = 'rgba(30,20,10,.8)'; ctx.lineWidth = 1.1 * s; ctx.beginPath(); ctx.arc(hx - 4 * s, ey + 0.5 * s, 3.4 * s, 0, TAU); ctx.moveTo(hx + 7.4 * s, ey + 0.5 * s); ctx.arc(hx + 4 * s, ey + 0.5 * s, 3.4 * s, 0, TAU); ctx.stroke(); }
    // Arme + Buch
    const by = y - 26 * s + bob, bw = 30 * s, bh = 20 * s;
    ctx.strokeStyle = p.cloth; ctx.lineWidth = 8 * s; ctx.lineCap = 'round';
    if (p.book) {
      ctx.beginPath(); ctx.moveTo(x - 18 * s, y - 40 * s + bob); ctx.lineTo(x - bw * 0.8, by + 4 * s); ctx.moveTo(x + 18 * s, y - 40 * s + bob); ctx.lineTo(x + bw * 0.8, by + 4 * s); ctx.stroke();
      // offenes Buch, leicht schräg
      ctx.fillStyle = p.book; ctx.beginPath(); ctx.moveTo(x - bw, by - bh * 0.5); ctx.lineTo(x, by - bh * 0.35); ctx.lineTo(x + bw, by - bh * 0.5); ctx.lineTo(x + bw, by + bh * 0.5); ctx.lineTo(x, by + bh * 0.62); ctx.lineTo(x - bw, by + bh * 0.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#efe3c4'; ctx.beginPath(); ctx.moveTo(x - bw + 2 * s, by - bh * 0.42); ctx.lineTo(x, by - bh * 0.28); ctx.lineTo(x + bw - 2 * s, by - bh * 0.42); ctx.lineTo(x + bw - 2 * s, by + bh * 0.4); ctx.lineTo(x, by + bh * 0.52); ctx.lineTo(x - bw + 2 * s, by + bh * 0.4); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(90,70,40,.5)'; ctx.lineWidth = 0.8;
      for (let k = 0; k < 4; k++) { const yy = by - bh * 0.2 + k * bh * 0.16; ctx.beginPath(); ctx.moveTo(x - bw + 6 * s, yy); ctx.lineTo(x - 4 * s, yy + 1.5 * s); ctx.moveTo(x + 4 * s, yy + 1.5 * s); ctx.lineTo(x + bw - 6 * s, yy); ctx.stroke(); }
      if (p.turn > 0) {   // Seite umblättern
        const k = 1 - p.turn, cx = Math.cos(k * Math.PI);
        ctx.fillStyle = '#f7ecd2'; ctx.beginPath(); ctx.moveTo(x, by - bh * 0.28); ctx.lineTo(x + cx * (bw - 2 * s), by - bh * 0.42 - Math.sin(k * Math.PI) * 8 * s); ctx.lineTo(x + cx * (bw - 2 * s), by + bh * 0.4 - Math.sin(k * Math.PI) * 8 * s); ctx.lineTo(x, by + bh * 0.52); ctx.closePath(); ctx.fill();
      }
      p.hit = { x0: x - bw - 4 * s, x1: x + bw + 4 * s, y0: by - bh - 4 * s, y1: by + bh + 4 * s };
    } else {
      // Hände hoch vor Schreck oder suchend
      const up = p.state === 'surprised' ? 1 : 0.4;
      ctx.beginPath(); ctx.moveTo(x - 18 * s, y - 40 * s); ctx.lineTo(x - 30 * s, y - 40 * s - 30 * s * up); ctx.moveTo(x + 18 * s, y - 40 * s); ctx.lineTo(x + 30 * s, y - 40 * s - 30 * s * up); ctx.stroke();
      p.hit = null;
      // Sprechblase
      const txt = p.state === 'surprised' ? '!?' : '?';
      ctx.fillStyle = 'rgba(255,250,235,.95)'; ctx.beginPath(); ctx.ellipse(hx + 24 * s, hy - 28 * s, 14 * s, 11 * s, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(hx + 14 * s, hy - 22 * s); ctx.lineTo(hx + 8 * s, hy - 12 * s); ctx.lineTo(hx + 20 * s, hy - 20 * s); ctx.fill();
      ctx.fillStyle = '#5a1515'; ctx.font = `700 ${Math.round(14 * s)}px Georgia, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, hx + 24 * s, hy - 28 * s);
    }
  }
  // v2.0: Spaziergänger – je nach Laufrichtung von vorn, von hinten oder seitlich
  function walker(ctx, p, t) {
    const s = p.s, x = p.x, y = p.y, mv = p.moving ? 1 : 0, ph = t * 7 + p.ph, step = Math.sin(ph) * mv;
    const view = p.view;   // 'front' | 'back' | 'side'
    ctx.save(); ctx.globalAlpha = p.a === undefined ? 1 : p.a;
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(x, y, 15 * s, 4 * s, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#1e1e28'; ctx.lineWidth = 6 * s; ctx.lineCap = 'round';
    if (view === 'side') { ctx.beginPath(); ctx.moveTo(x, y - 40 * s); ctx.lineTo(x + step * 9 * s, y - 1 * s); ctx.moveTo(x, y - 40 * s); ctx.lineTo(x - step * 9 * s, y - 1 * s); ctx.stroke(); }
    else { const a = Math.max(0, step) * 5 * s, b = Math.max(0, -step) * 5 * s; ctx.beginPath(); ctx.moveTo(x - 5 * s, y - 40 * s); ctx.lineTo(x - 5 * s, y - a); ctx.moveTo(x + 5 * s, y - 40 * s); ctx.lineTo(x + 5 * s, y - b); ctx.stroke(); }
    // Mantel
    ctx.fillStyle = p.cloth; ctx.beginPath(); ctx.moveTo(x - 13 * s, y - 36 * s); ctx.lineTo(x + 13 * s, y - 36 * s); ctx.lineTo(x + 11 * s, y - 80 * s); ctx.quadraticCurveTo(x, y - 84 * s, x - 11 * s, y - 80 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x - 13 * s, y - 40 * s, 26 * s, 3 * s);
    // Arme schwingen
    ctx.strokeStyle = p.cloth; ctx.lineWidth = 5 * s;
    const sw = (view === 'side' ? 7 : 3) * s * step;
    ctx.beginPath(); ctx.moveTo(x - 11 * s, y - 76 * s); ctx.lineTo(x - 14 * s - (view === 'side' ? sw : 0), y - 50 * s + (view === 'side' ? 0 : sw)); ctx.moveTo(x + 11 * s, y - 76 * s); ctx.lineTo(x + 14 * s + (view === 'side' ? sw : 0), y - 50 * s - (view === 'side' ? 0 : sw)); ctx.stroke();
    // Kopf
    const hx = x, hy = y - 93 * s;
    ctx.fillStyle = p.skin; ctx.beginPath(); ctx.arc(hx, hy, 11 * s, 0, TAU); ctx.fill();
    ctx.fillStyle = p.hair;
    if (view === 'back') { ctx.beginPath(); ctx.arc(hx, hy - 1 * s, 11.5 * s, 0, TAU); ctx.fill(); if (p.long) { ctx.beginPath(); ctx.moveTo(hx - 11 * s, hy); ctx.lineTo(hx - 10 * s, hy + 18 * s); ctx.lineTo(hx + 10 * s, hy + 18 * s); ctx.lineTo(hx + 11 * s, hy); ctx.fill(); } }
    else {
      ctx.beginPath(); ctx.arc(hx, hy - 3 * s, 11.5 * s, Math.PI * 1.02, TAU * 0.99); ctx.fill();
      if (p.long) { ctx.fillRect(hx - 12 * s, hy - 4 * s, 4 * s, 18 * s); if (view === 'front') ctx.fillRect(hx + 8 * s, hy - 4 * s, 4 * s, 18 * s); }
      ctx.fillStyle = '#2a1a10';
      if (view === 'front') { ctx.beginPath(); ctx.arc(hx - 4 * s, hy + 1 * s, 1.4 * s, 0, TAU); ctx.arc(hx + 4 * s, hy + 1 * s, 1.4 * s, 0, TAU); ctx.fill(); ctx.strokeStyle = '#7a3a2a'; ctx.lineWidth = 1 * s; ctx.beginPath(); ctx.arc(hx, hy + 4 * s, 3 * s, 0.2, Math.PI - 0.2); ctx.stroke(); }
      else { ctx.beginPath(); ctx.arc(hx + p.dir * 6 * s, hy + 1 * s, 1.4 * s, 0, TAU); ctx.fill(); }
    }
    if (p.book) { ctx.fillStyle = p.book; const bx = view === 'side' ? x + p.dir * 4 * s : x + 9 * s; ctx.fillRect(bx, y - 72 * s, (view === 'side' ? 10 * p.dir : 7) * s, 22 * s); p.hit = { x0: x - 24 * s, x1: x + 24 * s, y0: y - 108 * s, y1: y }; }
    else p.hit = null;
    if (!p.book && p.surprise > 0) { ctx.fillStyle = 'rgba(255,250,235,.95)'; ctx.font = `700 ${Math.round(16 * s + 6)}px Georgia, serif`; ctx.textAlign = 'center'; ctx.fillText('!?', x, y - 116 * s); }
    ctx.restore();
  }
  function desk(ctx, D, u, t, hover) {
    const x = D.x, y = D.y, w = D.w;
    ctx.fillStyle = '#2e1a0c'; ctx.fillRect(x - w / 2 + 10 * u, y, 16 * u, 200 * u); ctx.fillRect(x + w / 2 - 26 * u, y, 16 * u, 200 * u);
    ctx.fillStyle = '#4e2c14'; ctx.beginPath(); ctx.moveTo(x - w / 2 + 20 * u, y - 46 * u); ctx.lineTo(x + w / 2 - 20 * u, y - 46 * u); ctx.lineTo(x + w / 2, y); ctx.lineTo(x - w / 2, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3a200e'; ctx.fillRect(x - w / 2, y, w, 18 * u);
    // leeres Buch mit sanftem Leuchten
    const bx = x - 10 * u, by = y - 22 * u, bw = 70 * u, bh = 40 * u, pulse = 0.6 + 0.4 * Math.sin(t * 1.6);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (hover ? 0.75 : 0.4) * pulse; ctx.drawImage(glow('rgba(255,225,150,.9)', 128), bx - 110 * u, by - 90 * u, 220 * u, 170 * u); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#6b2d2d'; ctx.beginPath(); ctx.moveTo(bx - bw - 4 * u, by - bh * 0.4); ctx.lineTo(bx, by - bh * 0.3); ctx.lineTo(bx + bw + 4 * u, by - bh * 0.4); ctx.lineTo(bx + bw + 6 * u, by + bh * 0.55); ctx.lineTo(bx, by + bh * 0.62); ctx.lineTo(bx - bw - 6 * u, by + bh * 0.55); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f6ecd4'; ctx.beginPath(); ctx.moveTo(bx - bw, by - bh * 0.36); ctx.quadraticCurveTo(bx - bw / 2, by - bh * 0.5, bx, by - bh * 0.24); ctx.quadraticCurveTo(bx + bw / 2, by - bh * 0.5, bx + bw, by - bh * 0.36); ctx.lineTo(bx + bw + 2 * u, by + bh * 0.48); ctx.quadraticCurveTo(bx + bw / 2, by + bh * 0.36, bx, by + bh * 0.55); ctx.quadraticCurveTo(bx - bw / 2, by + bh * 0.36, bx - bw - 2 * u, by + bh * 0.48); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(120,90,50,.4)'; ctx.beginPath(); ctx.moveTo(bx, by - bh * 0.24); ctx.lineTo(bx, by + bh * 0.55); ctx.stroke();
    // eigene Zeilen andeuten, wenn schon etwas geschrieben wurde
    const j = Store.get('library_journal', null);
    if (j && j.pages && j.pages.some(p => p && p.trim())) { ctx.strokeStyle = 'rgba(40,30,80,.55)'; ctx.lineWidth = 1; for (let k = 0; k < 5; k++) { const yy = by - bh * 0.1 + k * bh * 0.11; ctx.beginPath(); ctx.moveTo(bx - bw + 10 * u, yy); ctx.lineTo(bx - 12 * u - (k === 4 ? 30 * u : 0), yy); ctx.stroke(); } }
    // Federkiel im Tintenfass
    const ix = x + w / 2 - 50 * u, iy = y - 20 * u;
    ctx.fillStyle = '#141420'; ctx.beginPath(); ctx.ellipse(ix, iy, 12 * u, 6 * u, 0, 0, TAU); ctx.fill(); ctx.fillRect(ix - 12 * u, iy - 14 * u, 24 * u, 14 * u); ctx.fillStyle = '#2a2a40'; ctx.beginPath(); ctx.ellipse(ix, iy - 14 * u, 12 * u, 5 * u, 0, 0, TAU); ctx.fill();
    const sw = Math.sin(t * 0.7) * 0.05;
    ctx.save(); ctx.translate(ix, iy - 14 * u); ctx.rotate(0.45 + sw); ctx.fillStyle = '#f2eee6'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-14 * u, -40 * u, 2 * u, -78 * u); ctx.quadraticCurveTo(12 * u, -40 * u, 2 * u, 0); ctx.fill(); ctx.strokeStyle = 'rgba(120,110,100,.6)'; ctx.beginPath(); ctx.moveTo(1 * u, 0); ctx.lineTo(2 * u, -76 * u); ctx.stroke(); ctx.restore();
    // Kerze
    const cx = x - w / 2 + 40 * u, cy = y - 30 * u, fl = 1 + 0.12 * Math.sin(t * 13) + 0.08 * noise(t * 5, 3);
    ctx.fillStyle = '#efe6cf'; ctx.fillRect(cx - 5 * u, cy - 36 * u, 10 * u, 36 * u);
    ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(glow('rgba(255,180,80,.6)', 128), cx - 60 * u, cy - 104 * u, 120 * u, 120 * u); ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#ffd070'; ctx.beginPath(); ctx.ellipse(cx, cy - 45 * u, 4 * u * fl, 10 * u * fl, Math.sin(t * 3) * 0.1, 0, TAU); ctx.fill();
    D.hit = { x0: bx - bw - 10 * u, x1: bx + bw + 10 * u, y0: by - bh - 10 * u, y1: by + bh + 10 * u };
    if (hover) { ctx.fillStyle = 'rgba(255,240,200,.95)'; ctx.font = `600 ${Math.round(13 + 3 * u)}px Georgia, serif`; ctx.textAlign = 'center'; ctx.fillText('✒ Dein eigenes Buch', bx, by - bh - 16 * u); }
  }
  function chandelier(ctx, x, y, r, t, u) {
    const sw = Math.sin(t * 0.5) * 2 * u;
    ctx.strokeStyle = '#1a0f06'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + sw, y); ctx.stroke();
    ctx.strokeStyle = '#8a6a2a'; ctx.lineWidth = 3 * u + 1; ctx.beginPath(); ctx.ellipse(x + sw, y + 8 * u, r, r * 0.25, 0, 0, TAU); ctx.stroke();
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * TAU, cx = x + sw + Math.cos(a) * r, cy = y + 8 * u + Math.sin(a) * r * 0.25;
      ctx.fillStyle = '#efe6cf'; ctx.fillRect(cx - 2 * u, cy - 10 * u, 4 * u, 10 * u);
      const fl = 1 + 0.15 * noise(t * 6 + k, 2);
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.7; ctx.drawImage(glow('rgba(255,190,90,.7)', 64), cx - 18 * u * fl, cy - 32 * u * fl, 36 * u * fl, 36 * u * fl); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.18; ctx.drawImage(glow('rgba(255,200,120,.8)', 128), x - r * 3, y - r * 1.5, r * 6, r * 4); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }

  const inBox = (b, x, y) => b && x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1;
  function bookFor(i) { return BOOKS.length ? BOOKS[((i % BOOKS.length) + BOOKS.length) % BOOKS.length] : { title: 'Ein leeres Buch', by: '', text: '…', cat: 'story', art: 'pen' }; }
  function hitTest(S, x, y) {
    const D = S.data;
    if (inBox(D.L.desk.hit, x, y)) return { type: 'desk' };
    for (const p of D.people) if (p.book && inBox(p.hit, x, y)) return { type: 'person', p };
    for (const p of D.pass || []) if (p.book && inBox(p.hit, x, y)) return { type: 'person', p };
    for (const b of D.L.books) if (!D.taken.has(b.idx) && b.box && x >= b.box.x0 && x <= b.box.x1 && y >= b.box.y0 && y <= b.box.y1) return { type: 'shelf', b };
    // v2.2: auch das hintere Regal am Fenster – dünne Buchrücken bekommen etwas Spielraum
    const bb = D.L.backBooks; let best = null, bd = 1e9;
    for (let i = 0; i < bb.length; i++) { const b = bb[i]; if (D.backTaken.has(i) || y < b.y - 1 || y > b.y + b.h + 1) continue; const d = Math.abs(x - (b.x + b.w / 2)); if (d < b.w / 2 + 2.5 && d < bd) { bd = d; best = { type: 'back', b, i }; } }
    if (best) return best;
    // v2.2: Bücher auf dem Boden lassen sich aufheben (immer nur eins)
    if (!D.held) for (const f of D.floor) if (f.sx !== undefined && Math.hypot(x - f.sx, y - (f.sy - 4)) < Math.max(16, 30 * D.L.sc(f.sy))) return { type: 'floor', f };
    return null;
  }

  // v24: Bibliothekarin – erschrickt über Bücher am Boden, sammelt sie ein und räumt sie zurück ins Regal
  function librarian(ctx, B, t) {
    const s = B.s, x = B.x, y = B.y, walk = B.st === 'go' || B.st === 'enter' || B.st === 'shelfgo' || B.st === 'leave', step = walk ? Math.sin(t * 7) : 0;
    const bend = B.st === 'pick' ? Math.sin(Math.min(1, B.k / 0.7) * Math.PI) : 0, reach = B.st === 'put' ? Math.sin(Math.min(1, B.k / 1) * Math.PI) : 0;
    ctx.save(); ctx.translate(x, y); ctx.scale(B.dir * s, s);
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 0, 22, 5, 0, 0, TAU); ctx.fill();
    // Beine + Schuhe
    ctx.strokeStyle = '#d8c8b0'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-4, -34); ctx.lineTo(-4 + step * 7, -3); ctx.moveTo(4, -34); ctx.lineTo(4 - step * 7, -3); ctx.stroke();
    ctx.fillStyle = '#3a1a10'; ctx.beginPath(); ctx.ellipse(-2 + step * 7, -2, 6, 3, 0, 0, TAU); ctx.ellipse(6 - step * 7, -2, 6, 3, 0, 0, TAU); ctx.fill();
    // Oberkörper (beugt sich beim Aufheben)
    ctx.save(); ctx.translate(0, -40); ctx.rotate(bend * 0.9);
    ctx.fillStyle = '#4a2a52'; ctx.beginPath(); ctx.moveTo(-16, 10); ctx.lineTo(16, 10); ctx.lineTo(11, -12); ctx.lineTo(-11, -12); ctx.closePath(); ctx.fill();   // Rock-Ansatz
    ctx.fillStyle = '#7a4a8a'; ctx.beginPath(); ctx.moveTo(-12, -8); ctx.quadraticCurveTo(-14, -42, 0, -46); ctx.quadraticCurveTo(14, -42, 12, -8); ctx.closePath(); ctx.fill();   // Strickjacke
    ctx.fillStyle = '#f3ead8'; ctx.beginPath(); ctx.moveTo(-3, -44); ctx.lineTo(3, -44); ctx.lineTo(1, -14); ctx.lineTo(-1, -14); ctx.fill();
    ctx.fillStyle = '#e8c84a'; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(4, -36 + k * 8, 1.3, 0, TAU); ctx.fill(); }
    // Kopf
    const shock = B.st === 'shock';
    if (B.back) {   // von hinten: nur Haare, Dutt und Nacken
      ctx.fillStyle = '#f1d2b8'; ctx.fillRect(-3, -48, 6, 5);
      ctx.fillStyle = '#c8c8d0'; ctx.beginPath(); ctx.ellipse(0, -57, 9.5, 11, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(0, -66, 6, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(120,120,130,.6)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(0, -66, 3.5, 0.5, 4); ctx.stroke();
      stack(ctx, B, -28);   // v2.2: Stapel bleibt auch von hinten sichtbar (seitlich unter dem Arm)
      ctx.strokeStyle = '#7a4a8a'; ctx.lineWidth = 5;
      if (B.st === 'put') { ctx.beginPath(); ctx.moveTo(6, -38); ctx.lineTo(10, -40 - reach * 36); ctx.moveTo(-6, -38); ctx.lineTo(-9, -24); ctx.stroke(); }
      else { ctx.beginPath(); ctx.moveTo(-9, -38); ctx.lineTo(-11, -16); ctx.moveTo(9, -38); ctx.lineTo(11, -16); ctx.stroke(); }
      ctx.restore(); ctx.restore();
      bubble(ctx, B, x, y, s);
      return;
    }
    ctx.fillStyle = '#f1d2b8'; ctx.beginPath(); ctx.ellipse(1, -56, 9, 10.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#c8c8d0'; ctx.beginPath(); ctx.ellipse(-1, -61, 10, 7, 0, Math.PI, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(-5, -67, 5.5, 0, TAU); ctx.fill();   // Dutt
    ctx.fillStyle = '#1a1010';
    if (shock) { ctx.beginPath(); ctx.arc(4, -57, 1.8, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(5, -50, 2.2, 3, 0, 0, TAU); ctx.fill(); }
    else { ctx.fillRect(3, -57.5, 3, 1.2); ctx.strokeStyle = '#7a3a2a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(3, -50.5); ctx.lineTo(7, -51); ctx.stroke(); }
    ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(4.5, -56.5, 3.2, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(1.3, -56.5); ctx.lineTo(-6, -58); ctx.stroke();   // Brille
    // Arme + Bücherstapel
    ctx.strokeStyle = '#7a4a8a'; ctx.lineWidth = 5;
    if (shock) { ctx.beginPath(); ctx.moveTo(-8, -38); ctx.lineTo(-10, -62); ctx.moveTo(8, -38); ctx.lineTo(12, -62); ctx.stroke(); }
    else if (B.st === 'put') { ctx.beginPath(); ctx.moveTo(6, -38); ctx.lineTo(16, -40 - reach * 34); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-6, -38); ctx.lineTo(8, -24); ctx.stroke(); }
    else { ctx.beginPath(); ctx.moveTo(-6, -38); ctx.lineTo(10, -24); ctx.moveTo(6, -38); ctx.lineTo(14, -28 + bend * 20); ctx.stroke(); }
    stack(ctx, B, 4);
    ctx.restore(); ctx.restore();
    bubble(ctx, B, x, y, s);
  }
  // Bücherstapel im Arm (höchstens 10 – bei vielen Büchern werden die Bücher dünner gezeichnet)
  function stack(ctx, B, x0) {
    const n = B.carry.length; if (!n) return;
    const th = n > 6 ? 3.6 : 5;
    B.carry.forEach((c, i) => {
      const off = ((i * 7) % 5 - 2) * 0.8;
      ctx.fillStyle = c; ctx.fillRect(x0 + off, -26 - i * th, 18, th);
      ctx.fillStyle = 'rgba(239,227,196,.9)'; ctx.fillRect(x0 + 1 + off, -26 - i * th + th * 0.55, 16, 1);
      ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 0.6; ctx.strokeRect(x0 + off, -26 - i * th, 18, th);
    });
  }
  function bubble(ctx, B, x, y, s) {
    if (B.say && B.sayT > 0) {
      ctx.save(); ctx.globalAlpha = Math.min(1, B.sayT); ctx.font = `600 ${Math.round(12 + 6 * s)}px Georgia, serif`;
      const tw = ctx.measureText(B.say).width + 20, bx = x - tw / 2, by = y - 100 * s - 34;
      ctx.fillStyle = 'rgba(255,250,235,.96)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx, by, tw, 28, 12) : ctx.rect(bx, by, tw, 28); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - 4, by + 28); ctx.lineTo(x, by + 36); ctx.lineTo(x + 6, by + 28); ctx.fill();
      ctx.fillStyle = '#4a1a10'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(B.say, x, by + 14); ctx.restore();
    }
  }
  // Globus und Bücherwagen (Deko mit Tiefe)
  function globe(ctx, x, y, s, t) {
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x, y, 22 * s, 6 * s, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#3a200e'; ctx.lineWidth = 4 * s; ctx.beginPath(); ctx.moveTo(x - 16 * s, y); ctx.lineTo(x, y - 40 * s); ctx.lineTo(x + 16 * s, y); ctx.moveTo(x, y - 40 * s); ctx.lineTo(x, y - 52 * s); ctx.stroke();
    const cy = y - 74 * s, r = 22 * s;
    ctx.fillStyle = '#2f5a7a'; ctx.beginPath(); ctx.arc(x, cy, r, 0, TAU); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(x, cy, r, 0, TAU); ctx.clip(); ctx.fillStyle = '#a89a5a';
    for (let k = 0; k < 3; k++) { const a = (t * 0.15 + k * 2.1) % TAU, px = x + Math.sin(a) * r * 0.8; if (Math.cos(a) < -0.1) continue; ctx.beginPath(); ctx.ellipse(px, cy - r * 0.3 + k * r * 0.3, r * 0.3 * Math.cos(a) + 2, r * 0.22, 0.3, 0, TAU); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.beginPath(); ctx.arc(x - r * 0.35, cy - r * 0.35, r * 0.45, 0, TAU); ctx.fill(); ctx.restore();
    ctx.strokeStyle = '#b8862e'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.arc(x, cy, r + 3 * s, -2.2, 1.4); ctx.stroke();
  }
  function cart(ctx, x, y, s, books) {
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x, y, 40 * s, 6 * s, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#4a2a14'; ctx.fillRect(x - 36 * s, y - 50 * s, 72 * s, 5 * s); ctx.fillRect(x - 36 * s, y - 24 * s, 72 * s, 5 * s);
    ctx.fillStyle = '#2e1a0c'; ctx.fillRect(x - 36 * s, y - 50 * s, 4 * s, 44 * s); ctx.fillRect(x + 32 * s, y - 50 * s, 4 * s, 44 * s);
    ctx.fillStyle = '#111'; for (const dx of [-30, 30]) { ctx.beginPath(); ctx.arc(x + dx * s, y - 4 * s, 4 * s, 0, TAU); ctx.fill(); }
    let bx = x - 32 * s; for (let i = 0; i < books.length && bx < x + 30 * s; i++) { const bw = 6 * s, bh = (16 + (i * 7) % 8) * s; ctx.fillStyle = books[i]; ctx.fillRect(bx, y - 50 * s - bh, bw, bh); bx += bw + 1; }
  }

  BG.register('library', {
    replace: true, noFX: true, fps: 30,
    // Wege: Boden ↔ Treppe ↔ Galerie
    route(S, who, tx, ty, lvl) {
      const L = S.data.L, St = L.stair, B = L.back, path = [], back = B.y1 + 12;
      if (who.lvl === 'g' && lvl !== 'g') { path.push({ x: St.x1 + 6, y: St.y1, m: 'g' }, { x: St.x0, y: St.y0 + 4, m: 's' }, { x: St.x0 - 6, y: back, m: 'f' }); }
      if (who.lvl !== 'g' && lvl === 'g') { path.push({ x: St.x0 - 6, y: back, m: 'f' }, { x: St.x0, y: St.y0 + 4, m: 'f' }, { x: St.x1 + 6, y: St.y1, m: 's' }); }
      path.push({ x: tx, y: ty, m: lvl === 'g' ? 'g' : 'f' });
      who.path = path;
    },
    // ein Schritt entlang des Weges; true = angekommen
    follow(S, who, dt, speed) {
      const L = S.data.L, P = who.path;
      if (!P || !P.length) { who.moving = false; return true; }
      const q = P[0], dx = q.x - who.x, dy = q.y - who.y, d = Math.hypot(dx, dy);
      const sc = who.lvl === 'f' ? L.sc(who.y) : L.sc(L.back.y1);
      const v = speed * sc * dt;
      who.moving = true;
      if (Math.abs(dx) > 0.5) who.dir = dx > 0 ? 1 : -1;
      who.view = q.m === 's' ? 'side' : Math.abs(dx) > Math.abs(dy) * 1.3 ? 'side' : dy < 0 ? 'back' : 'front';
      if (d <= v) { who.x = q.x; who.y = q.y; who.lvl = q.m === 's' ? (q.y <= L.stair.y1 + 1 ? 'g' : 'f') : q.m; P.shift(); if (!P.length) { who.moving = false; return true; } return false; }
      who.x += dx / d * v; who.y += dy / d * v;
      if (q.m === 's') who.lvl = 's';
      return false;
    },
    spawnPasser(S) {
      const L = S.data.L, B = L.back, w = S.w, h = S.h, r = Math.random();
      const p = { kind: 'walk', ph: rnd(0, 6), dir: 1, skin: pick(SKIN), hair: pick(HAIR), cloth: pick(CLOTH), long: Math.random() < 0.5, book: Math.random() < 0.7 ? pick(SPINES) : null, bookIdx: Math.floor(rnd(0, 100)), a: 1, state: 'go', plan: [] };
      const back = B.y1 + rnd(16, 34);
      if (r < 0.4) {   // durch den Mittelgang herein, hinten stöbern, wieder hinaus
        p.x = w * rnd(0.46, 0.54); p.y = h + 140; p.lvl = 'f';
        const bx = rnd(B.x0 + 30, B.x1 - 30);
        p.plan = [['go', bx, back, 'f'], ['look', rnd(2, 4)], ['go', w * rnd(0.46, 0.54), h + 160, 'f'], ['gone']];
      } else if (r < 0.75) {   // herein, die Treppe hinauf und oben durch die Tür
        p.x = w * rnd(0.46, 0.54); p.y = h + 140; p.lvl = 'f';
        p.plan = [['go', rnd(B.x1 - 60, B.x1 - 30), back, 'f'], ['go', L.door.x + 4, L.galleryY, 'g'], ['fade']];
      } else {   // aus der Galerie-Tür, die Treppe hinab und hinaus
        p.x = L.door.x; p.y = L.galleryY; p.lvl = 'g'; p.a = 0; p.fadeIn = true;
        p.plan = [['go', w * rnd(0.46, 0.54), back + 20, 'f'], ['go', w * rnd(0.46, 0.54), h + 160, 'f'], ['gone']];
      }
      S.data.pass.push(p);
    },
    stepPasser(S, p, dt) {
      if (p.fadeIn) { p.a = Math.min(1, p.a + dt * 1.5); if (p.a >= 1) p.fadeIn = false; }
      if (p.surprise > 0) p.surprise -= dt;
      const c = p.plan[0]; if (!c) return false;
      if (c[0] === 'go') { if (!p.path) this.route(S, p, c[1], c[2], c[3]); if (this.follow(S, p, dt, 52)) { p.path = null; p.plan.shift(); } }
      else if (c[0] === 'look') { p.moving = false; p.view = 'back'; c[1] -= dt; if (c[1] < 0) p.plan.shift(); }
      else if (c[0] === 'fade') { p.moving = false; p.view = 'back'; p.a -= dt * 1.5; if (p.a <= 0) return false; }
      else if (c[0] === 'gone') return false;
      p.s = p.lvl === 'f' ? S.data.L.sc(p.y) : S.data.L.sc(S.data.L.back.y1);
      return true;
    },
    // ---- Bibliothekarin: immer da, räumt auf und füllt Lücken ----
    keeper(S, dt) {
      const D = S.data, L = D.L, B = D.keeper, St = L.stair;
      B.k += dt; B.sayT -= dt;
      const say = txt => { B.say = txt; B.sayT = 2.6; };
      const sideStand = b => { const cx = (b.X0 + b.X1) / 2, fy = b.side < 0 ? lerp(S.h, L.back.y1, cx / L.back.x0) : lerp(S.h, L.back.y1, (S.w - cx) / (S.w - L.back.x1)); return { x: cx - b.side * 16 * L.sc(fy), y: fy + 8 }; };
      const walk = (x, y, lvl) => { if (!B.path) this.route(S, B, x, y, lvl); if (this.follow(S, B, dt, B.st === 'collect' ? 75 : 46)) { B.path = null; return true; } return false; };
      const ready = D.floor.filter(f => S.t - f.t0 > 4);
      if (B.st === 'patrol') {
        if (ready.length && B.lvl === 'f' && B.again) { B.st = 'collect'; B.k = 0; B.path = null; }
        else if (ready.length && B.lvl === 'f') { B.st = 'shock'; B.k = 0; B.path = null; B.view = 'front'; say(pick(['Um Himmels willen! 😱', 'Meine Bücher!! 😱', 'Wer war DAS?! 😱'])); const sn = BG.U.sound(); if (sn && sn.tone) sn.tone({ freq: 880, slideTo: 1320, dur: 0.25, type: 'triangle', vol: 0.05 }); }
        else if (B.k > B.wait) {
          const open = L.gaps.filter(g => !g.filled);
          if (open.length && Math.random() < 0.75) { B.st = 'fill'; B.gap = pick(open); B.path = null; B.carry = [B.gap.col]; }
          else { B.path = null; B.tx = rnd(L.back.x0 + 30, L.back.x1 - 30); B.st = 'stroll'; }
          B.k = 0;
        } else if (!B.moving) B.view = 'back';
      } else if (B.st === 'stroll') { if (walk(B.tx, L.back.y1 + 14, 'f')) { B.st = 'patrol'; B.k = 0; B.wait = rnd(5, 10); B.view = 'back'; } }
      else if (B.st === 'shock') { if (B.k > 1.8) { B.st = 'collect'; B.k = 0; } }
      else if (B.st === 'collect') {
        const f = D.floor.slice().sort((a, b) => Math.hypot(a.sx - B.x, a.sy - B.y) - Math.hypot(b.sx - B.x, b.sy - B.y))[0];
        if (!f) { B.again = false; B.st = 'return'; B.k = 0; B.path = null; if (B.carry.length) say('So. Und jetzt zurück ins Regal.'); }
        else if (B.items.length >= 10) { B.again = true; B.st = 'return'; B.k = 0; B.path = null; say(pick(['Puh, erst mal diese zehn wegräumen …', 'Mehr kann ich nicht tragen!', 'Einen Moment, ich komme gleich wieder.'])); }
        else { if (!B.tgt || B.tgt !== f) { B.tgt = f; B.path = null; } if (walk(f.sx, f.sy + 2, 'f')) { B.st = 'pick'; B.k = 0; } }
      } else if (B.st === 'pick') {
        if (B.k > 0.35 && B.tgt && D.floor.indexOf(B.tgt) < 0) B.tgt = null;   // jemand war schneller
        if (B.k > 0.35 && B.tgt) { const i = D.floor.indexOf(B.tgt); if (i >= 0) D.floor.splice(i, 1); B.carry.push(B.tgt.col); B.items.push(B.tgt); B.tgt = null; if (Math.random() < 0.5) say(pick(['Tz, tz, tz …', 'Bücher gehören ins Regal!', 'Also wirklich …', 'Hach je.'])); }
        if (B.k > 0.75) { B.st = 'collect'; B.k = 0; }
      } else if (B.st === 'return') {
        const it = B.items[B.items.length - 1];
        if (!it) { B.st = 'patrol'; B.k = 0; B.wait = rnd(4, 8); B.carry = []; if (B.said !== S.t) say('Ordnung muss sein! 📚'); this.route(S, B, rnd(L.back.x0 + 40, L.back.x1 - 40), L.back.y1 + 14, 'f'); B.st = 'stroll'; B.tx = B.path[B.path.length - 1].x; return; }
        let tx, ty, lvl = 'f';
        if (it.shelf !== undefined && L.books[it.shelf]) { const p2 = sideStand(L.books[it.shelf]); tx = p2.x; ty = p2.y; }
        else if (it.back !== undefined && L.backBooks[it.back]) { const bb = L.backBooks[it.back]; tx = bb.x; if (bb.y < L.galleryY) { lvl = 'g'; ty = L.galleryY; } else ty = L.back.y1 + 12; }
        else { B.items.pop(); B.carry.pop(); return; }
        if (walk(tx, ty, lvl)) { B.st = 'put'; B.k = 0; B.view = 'back'; }
      } else if (B.st === 'put') {
        if (B.k > 0.9) {
          if (B.gap) { B.gap.filled = true; D.filledG.add(L.gaps.indexOf(B.gap)); B.gap = null; B.carry = []; say(pick(['Da gehört es hin. 📚', 'Endlich vollständig!', 'Schön ordentlich.'])); B.st = 'stroll'; B.tx = rnd(L.back.x0 + 30, L.back.x1 - 30); B.path = null; }
          else { const it = B.items.pop(); B.carry.pop(); if (it.shelf !== undefined) D.taken.delete(it.shelf); if (it.back !== undefined) D.backTaken.delete(it.back); B.st = 'return'; }
          B.k = 0; const sn = BG.U.sound(); if (sn && sn.tone) sn.tone({ freq: 220, dur: 0.08, type: 'triangle', vol: 0.04 });
        }
      } else if (B.st === 'fill') {
        const p2 = sideStand(B.gap); if (walk(p2.x, p2.y, 'f')) { B.st = 'put'; B.k = 0; B.view = 'back'; }
      }
      if (B.st !== 'put' && B.st !== 'shock' && B.st !== 'patrol' && !B.moving && B.view === undefined) B.view = 'front';
      B.back = B.view === 'back' && B.st !== 'shock';
      B.s = (B.lvl === 'f' ? L.sc(B.y) : L.sc(L.back.y1)) * 1.32;
    },
    // ---- Wurf-Ereignisse: Abprall und herausfallende Bücher ----
    knockSide(S, side, body, sp) {
      const D = S.data, L = D.L, R = L.R, p = R.P(body.X, body.Y, body.Z), rad = 0.14 * p.s;
      const cand = L.books.filter(b => b.side === side && !D.taken.has(b.idx) && b.box).map(b => ({ b, d: Math.hypot((b.box.x0 + b.box.x1) / 2 - p.x, (b.box.y0 + b.box.y1) / 2 - p.y) })).filter(c => c.d < rad).sort((a, b) => a.d - b.d).slice(0, 1 + Math.floor(sp * 0.8));
      for (const { b } of cand) {
        D.taken.add(b.idx);
        const cx = (b.box.x0 + b.box.x1) / 2, cy = (b.box.y0 + b.box.y1) / 2, X = side * (R.Wr - 0.06), Z = clamp(R.f * X / (cx - S.w / 2 || 1), 1, R.Z1), Y = clamp(1 - (cy - R.hy) * Z / R.f, 0.05, R.Hc - 0.1);
        (D.newFly || (D.newFly = [])).push(Object.assign(BookThrow.launch(R, { x: 0, y: 0 }), { X, Y, Z, vX: -side * rnd(0.3, 0.9), vY: rnd(0, 0.5), vZ: rnd(-0.25, 0.25), vr: rnd(-6, 6), rot: Math.PI / 2, spin: 0, col: b.col, shelf: b.idx, bw: 0.07, bh: 0.05 }));
      }
      this.sfx(S, 'bump', sp);
    },
    knockBack(S, body, sp) {
      const D = S.data, L = D.L, R = L.R, p = R.P(body.X, body.Y, body.Z), rad = 0.12 * p.s;
      const cand = L.backBooks.map((b, i) => ({ b, i, d: Math.hypot(b.x + b.w / 2 - p.x, b.y + b.h / 2 - p.y) })).filter(c => c.d < rad && !D.backTaken.has(c.i)).sort((a, b) => a.d - b.d).slice(0, 2 + Math.floor(sp));
      for (const { b, i } of cand) {
        D.backTaken.add(i);
        const Z = R.Z1 - 0.06, X = (b.x + b.w / 2 - S.w / 2) * Z / R.f, Y = clamp(1 - (b.y + b.h / 2 - R.hy) * Z / R.f, 0.05, R.Hc - 0.1);
        (D.newFly || (D.newFly = [])).push(Object.assign(BookThrow.launch(R, { x: 0, y: 0 }), { X, Y, Z, vX: rnd(-0.3, 0.3), vY: rnd(0, 0.4), vZ: -rnd(0.3, 0.8), vr: rnd(-6, 6), rot: Math.PI / 2, spin: 0, col: b.col, back: i, bw: 0.06, bh: 0.045 }));
      }
      this.sfx(S, 'bump', sp);
    },
    sfx(S, k, v) {
      const sn = BG.U.sound(); if (!sn) return;
      if (k === 'bump' && sn.noise) sn.noise({ dur: 0.12, vol: Math.min(0.16, 0.05 + v * 0.03), bus: 'sfx', lowpass: 500 });
      if (k === 'land' && sn.noise) sn.noise({ dur: 0.18, vol: 0.1, bus: 'sfx', lowpass: 300 });
    },
    init(S) {
      const D = S.data;
      D.L = layout(S.w, S.h);
      const L = D.L;
      D.people = makePeople(L, seeded(5));
      D.dust = Array.from({ length: Math.round(110 * S.q) + 20 }, () => ({ u: rnd(0, 1), v: rnd(0, 1), s: rnd(0.6, 2), p: rnd(0, 6) }));
      D.taken = D.taken || new Set(); D.backTaken = D.backTaken || new Set(); D.filledG = D.filledG || new Set();
      L.gaps.forEach((g, i) => { g.filled = D.filledG.has(i); });
      D.held = null; D.floor = []; D.fly = []; D.puff = []; D.pass = []; D.passNext = rnd(3, 7); D.refill = 0;
      // auf dem Boden liegende Bücher nach dem Größenwechsel zurück ins Regal
      D.taken.clear(); D.backTaken.clear();
      D.keeper = { x: L.back.x0 + 40, y: L.back.y1 + 14, lvl: 'f', dir: 1, st: 'patrol', k: 0, wait: rnd(3, 6), carry: [], items: [], say: '', sayT: 0, view: 'back', path: null };
      D.cartBooks = Array.from({ length: 9 }, () => pick(SPINES));
      D.anim = null; D.hover = null;
    },
    resize(S) { this.init(S); },
    draw(S) {
      const { ctx, w, h, t } = S, dt = Math.min(S.dt, 0.05), D = S.data, L = D.L, u = L.u, R = L.R;
      if (!S.mouse.bg) D.hover = null;
      ctx.drawImage(S.cache('room', w, h, g => paintRoom(g, w, h, L)), 0, 0, w, h);
      // herausgenommene Bücher: dunkle Lücke; aufgefüllte Lücken: neues Buch
      const poly = pts => { ctx.beginPath(); pts.forEach(([x, y], k) => k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); };
      for (const i of D.taken) { const b = L.books[i]; if (!b || !b.poly) continue; ctx.fillStyle = '#0c0603'; poly(b.poly); ctx.fill(); }
      for (const i of D.backTaken) { const b = L.backBooks[i]; if (b) { ctx.fillStyle = '#0c0603'; ctx.fillRect(b.x, b.y, b.w, b.h); } }
      for (const g of L.gaps) if (g.filled && g.poly) { ctx.fillStyle = g.col; poly(g.poly); ctx.fill(); ctx.fillStyle = `rgba(0,0,0,${0.05 + g.depth * 0.28})`; ctx.fill(); }
      // ab und zu leiht sich jemand ein Buch aus → neue Lücke
      D.refill += dt; if (D.refill > 70) { D.refill = 0; const f = L.gaps.filter(g => g.filled); if (f.length > L.gaps.length / 2) { const g = pick(f); g.filled = false; D.filledG.delete(L.gaps.indexOf(g)); } }
      // Lichtstrahlen aus dem Fenster und Staub
      const Wn = L.win, x0 = Wn.x0, x1 = Wn.x1;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const fl = 0.85 + 0.15 * noise(t * 0.2, 1);
      const gr = ctx.createLinearGradient(0, Wn.y0, 0, h); gr.addColorStop(0, `rgba(255,220,150,${0.22 * fl})`); gr.addColorStop(1, 'rgba(255,200,120,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x0, Wn.y0 + 10); ctx.lineTo(x1, Wn.y0 + 10); ctx.lineTo(w * 0.72, h); ctx.lineTo(w * 0.3, h); ctx.closePath(); ctx.fill(); ctx.clip();
      for (const d of D.dust) {
        d.u += Math.sin(t * 0.3 + d.p) * 0.0004; d.v += 0.0005 * Math.sin(t * 0.2 + d.p * 2) + 0.00018; if (d.v > 1) d.v = 0;
        const y = lerp(Wn.y0, h, d.v), xl = lerp(x0, w * 0.3, d.v), xr = lerp(x1, w * 0.72, d.v), x = lerp(xl, xr, ((d.u % 1) + 1) % 1);
        ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 2 + d.p); ctx.fillStyle = '#ffe8b0'; ctx.beginPath(); ctx.arc(x, y, d.s, 0, TAU); ctx.fill();
      }
      ctx.restore();
      chandelier(ctx, w * 0.5, L.back.y0 + 26 * u, 18 * u, t + 1, u * 0.5);
      // Passanten + Bibliothekarin bewegen
      D.passNext -= dt;
      if (D.passNext < 0 && D.pass.length < 3) { this.spawnPasser(S); D.passNext = rnd(9, 20); }
      D.pass = D.pass.filter(p => this.stepPasser(S, p, dt));
      this.keeper(S, dt);
      const K = D.keeper;
      // hinten: Galerie und Treppe (hinter dem Geländer)
      for (const p of D.pass) if (p.lvl !== 'f') walker(ctx, p, t);
      if (K.lvl !== 'f') librarian(ctx, K, t);
      ctx.drawImage(S.cache('rail', w, h, g => paintRail(g, w, h, L)), 0, 0, w, h);
      // geworfene / herausgefallene Bücher simulieren
      const cb = {
        wall: (side, b, sp) => this.knockSide(S, side, b, sp),
        back: (b, sp) => this.knockBack(S, b, sp),
        bounce: () => this.sfx(S, 'bump', 0.5),
        land: b => { b.t0 = S.t; D.floor.push(b); if (D.floor.length > 24) { const o = D.floor.shift(); if (o.shelf !== undefined) D.taken.delete(o.shelf); if (o.back !== undefined) D.backTaken.delete(o.back); } const q = R.P(b.X, 0, b.Z); for (let i = 0; i < 8; i++) D.puff.push({ x: q.x + rnd(-14, 14), y: q.y, vx: rnd(-40, 40), vy: rnd(-30, -5), a: 0.5 }); this.sfx(S, 'land'); }
      };
      D.fly = D.fly.filter(b => { BookThrow.step(R, b, dt, cb); return !b.rest; });
      if (D.newFly) { D.fly.push(...D.newFly); D.newFly = null; }
      // Alles auf dem Boden nach Tiefe sortiert zeichnen (Fußpunkt = Tiefe)
      const items = [];
      L.tables.forEach((tb, i) => {
        items.push({ y: tb.fy, f: () => {
          for (const p of D.people) if (p.kind === 'sit' && p.table === i) {
            p.timer -= dt;
            if (p.state === 'read') { if (p.turn > 0) p.turn = Math.max(0, p.turn - dt * 1.6); if (p.timer < 0) { p.turn = 1; p.timer = rnd(4, 9); } }
            else if (p.state === 'surprised' && p.timer < 0) { p.state = 'search'; p.timer = rnd(8, 14); }
            else if (p.state === 'search' && p.timer < 0) { p.book = pick(SPINES); p.bookIdx = Math.floor(rnd(0, 100)); p.state = 'read'; p.timer = rnd(4, 8); }
            person(ctx, p, t);
          }
          table(ctx, tb);
          lamp(ctx, tb.x + (i ? -1 : 1) * tb.w * 0.36, tb.y - 14 * tb.s, tb.s, t);
        } });
      });
      const gy = lerp(L.back.y1, h, 0.16), gs = L.sc(gy);
      items.push({ y: gy, f: () => globe(ctx, R.floorXL(gy) + 46 * gs, gy, gs, t) });
      const cy2 = lerp(L.back.y1, h, 0.22), cs = L.sc(cy2);
      items.push({ y: cy2, f: () => cart(ctx, w - R.floorXL(cy2) - 60 * cs, cy2, cs, D.cartBooks) });
      for (const p of D.pass) if (p.lvl === 'f') items.push({ y: p.y, f: () => walker(ctx, p, t) });
      if (K.lvl === 'f') items.push({ y: K.y, f: () => librarian(ctx, K, t) });
      const paint = b => BookThrow.plainBook(b.col);
      for (const b of D.floor) { const q = R.P(b.X, 0, b.Z); b.sx = q.x; b.sy = q.y; items.push({ y: q.y, f: () => BookThrow.draw(ctx, R, b, paint(b)) }); }
      for (const b of D.fly) { const q = R.P(b.X, 0, b.Z); items.push({ y: q.y, f: () => BookThrow.draw(ctx, R, b, paint(b)) }); }
      items.sort((a, b) => a.y - b.y).forEach(it => it.f());
      D.puff = D.puff.filter(q => { q.x += q.vx * dt; q.y += q.vy * dt; q.a -= dt * 0.8; if (q.a <= 0) return false; ctx.globalAlpha = q.a; ctx.fillStyle = '#c8b48a'; ctx.beginPath(); ctx.arc(q.x, q.y, 3, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; return true; });
      // großer Kronleuchter hängt vorn im Raum (vor allem anderen)
      chandelier(ctx, w * 0.5, L.back.y0 * 0.7, 46 * u, t, u);
      desk(ctx, L.desk, u, t, D.hover && D.hover.type === 'desk');
      ctx.drawImage(S.cache('vig', w, h, g => paintVignette(g, w, h)), 0, 0, w, h);
      // Hervorhebung unter der Maus
      const hv = D.hover;
      if (hv && hv.type === 'shelf') { const b = hv.b; ctx.strokeStyle = '#ffe3a0'; ctx.lineWidth = 2; poly(b.poly); ctx.stroke(); if (!D.held) tip(ctx, bookFor(b.idx).title, (b.box.x0 + b.box.x1) / 2, b.box.y0 - 8); }
      if (hv && hv.type === 'back') { const b = hv.b; ctx.strokeStyle = '#ffe3a0'; ctx.lineWidth = 2; ctx.strokeRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2); if (!D.held) tip(ctx, bookFor(1000 + hv.i).title, b.x + b.w / 2, b.y - 6); }
      if (hv && hv.type === 'floor') { const f = hv.f, r = Math.max(14, 26 * L.sc(f.sy)); ctx.strokeStyle = '#ffe3a0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(f.sx, f.sy - 3, r, r * 0.45, 0, 0, TAU); ctx.stroke(); tip(ctx, '✋ Aufheben', f.sx, f.sy - 14); }
      if (D.held) {
        const m = S.mouse, hx = m.inside ? m.x : w / 2, hy = m.inside ? m.y : h / 2;
        ctx.save(); ctx.translate(hx + 14, hy + 10); ctx.rotate(-0.25 + Math.sin(t * 3) * 0.04);
        ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(-12, -6, 28, 20);
        ctx.fillStyle = D.held.col; ctx.fillRect(-14, -9, 28, 20); ctx.fillStyle = 'rgba(239,227,196,.95)'; ctx.fillRect(-14, 7, 28, 3); ctx.fillStyle = 'rgba(214,172,92,.8)'; ctx.fillRect(-14, -3, 28, 2);
        ctx.restore();
        tip(ctx, '📚 Aufs Regal klicken = zurückstellen · Boden = ablegen', hx, hy - 12);
      }
      if (hv && hv.type === 'person' && hv.p.hit) { const hb = hv.p.hit; ctx.strokeStyle = '#ffe3a0'; ctx.lineWidth = 2; ctx.strokeRect(hb.x0, hb.y0, hb.x1 - hb.x0, hb.y1 - hb.y0); tip(ctx, '🤫 Buch stibitzen', (hb.x0 + hb.x1) / 2, hb.y0 - 8); }
      // Buch fliegt aus dem Regal nach vorn
      const A = D.anim;
      if (A) {
        A.k += dt / 0.45;
        const k = Math.min(1, A.k), e = k * k * (3 - 2 * k);
        const sx = lerp(A.x, w / 2, e), sy = lerp(A.y, h / 2, e), sc = lerp(1, 6, e);
        ctx.save(); ctx.translate(sx, sy); ctx.rotate(lerp(0, -0.25, e)); ctx.fillStyle = A.col; ctx.fillRect(-A.w * sc / 2, -A.h * sc / 2, A.w * sc, A.h * sc);
        ctx.fillStyle = 'rgba(214,172,92,.7)'; ctx.fillRect(-A.w * sc / 2, -A.h * sc * 0.32, A.w * sc, 3 * sc); ctx.restore();
        if (k >= 1 && !A.opened) { A.opened = true; D.anim = null; A.open(); }
      }
    },
    cursor(S, x, y) { const hv = hitTest(S, x, y); S.data.hover = hv; return S.data.held ? 'grabbing' : hv ? (hv.type === 'floor' ? 'grab' : 'pointer') : ''; },
    // v2.2: aufgehobenes Buch zurück an seinen Platz (oder in eine Lücke)
    reshelve(S, f) {
      const D = S.data, L = D.L;
      if (f.shelf !== undefined) D.taken.delete(f.shelf);
      else if (f.back !== undefined) D.backTaken.delete(f.back);
      else { const g = L.gaps.find(g => !g.filled); if (g) { g.filled = true; g.col = f.col; D.filledG.add(L.gaps.indexOf(g)); } }
      const K = D.keeper; if (K && K.sayT <= 0 && Math.random() < 0.6) { K.say = pick(['Oh, danke schön! 😊', 'Wie aufmerksam!', 'Sehr ordentlich! 📚']); K.sayT = 2.4; }
      const s = BG.U.sound(); if (s && s.tone) s.tone({ freq: 392, slideTo: 523, dur: 0.12, type: 'triangle', vol: 0.05 });
    },
    pointer(S, type, p) {
      if (type !== 'down' || !p.bg || LibReader.isOpen() || S.data.anim) return false;
      const D = S.data, hv = hitTest(S, p.x, p.y);
      if (D.held) {   // Buch in der Hand: Regal → zurückstellen, sonst auf den Boden legen
        const f = D.held; D.held = null;
        if ((hv && (hv.type === 'shelf' || hv.type === 'back')) || p.y < D.L.back.y1) this.reshelve(S, f);
        else { const q = D.L.R.floorAt(p.x, p.y); f.X = clamp(q.X, -D.L.R.Wr + 0.1, D.L.R.Wr - 0.1); f.Z = clamp(q.Z, 1, D.L.R.Z1 - 0.05); f.t0 = S.t; f.rest = true; D.floor.push(f); this.sfx(S, 'land'); }
        return true;
      }
      if (!hv) return false;
      if (hv.type === 'floor') { const i = D.floor.indexOf(hv.f); if (i >= 0) { D.floor.splice(i, 1); D.held = hv.f; const s = BG.U.sound(); if (s && s.tone) s.tone({ freq: 300, dur: 0.06, type: 'triangle', vol: 0.04 }); } return true; }
      if (hv.type === 'back') {
        const b = hv.b, i = hv.i; D.backTaken.add(i);
        D.anim = { k: 0, x: b.x + b.w / 2, y: b.y + b.h / 2, w: b.w, h: b.h, col: b.col,
          open: () => LibReader.open(Object.assign({ color: b.col }, bookFor(1000 + i)), { onClose: info => {
            if (info && info.thrown) { const ex = info.exit || { x: S.w / 2, y: S.h / 2, vx: 0, vy: -900, rot: 0, vr: 6 }; D.fly.push(BookThrow.launch(D.L.R, ex, { col: b.col, back: i })); }
            else D.backTaken.delete(i);
          } }) };
        return true;
      }
      const onClose = from => info => {
        if (info && info.thrown) {
          const ex = info.exit || { x: S.w / 2, y: S.h / 2, vx: 0, vy: -900, rot: 0, vr: 6 };
          D.fly.push(BookThrow.launch(D.L.R, ex, { col: from.col, shelf: from.shelf }));
        }
        else if (from.shelf !== undefined) D.taken.delete(from.shelf);
      };
      if (hv.type === 'desk') { LibReader.openJournal(); return true; }
      if (hv.type === 'person') {
        const pp = hv.p, col = pp.book, idx = pp.bookIdx;
        pp.book = null; pp.state = 'surprised'; pp.timer = 2.5; pp.surprise = 2.5;
        const s = BG.U.sound(); if (s) s.tone({ freq: 660, slideTo: 990, dur: 0.15, type: 'triangle', vol: 0.05 });
        LibReader.open(Object.assign({ color: col }, bookFor(idx)), { onClose: onClose({ col }) });
        return true;
      }
      if (hv.type === 'shelf') {
        const b = hv.b; D.taken.add(b.idx);
        D.anim = { k: 0, x: (b.box.x0 + b.box.x1) / 2, y: (b.box.y0 + b.box.y1) / 2, w: b.box.x1 - b.box.x0, h: b.box.y1 - b.box.y0, col: b.col,
          open: () => LibReader.open(Object.assign({ color: b.col }, bookFor(b.idx)), { onClose: onClose({ col: b.col, shelf: b.idx }) }) };
        return true;
      }
      return false;
    }
  });
  function tip(ctx, text, x, y) {
    ctx.font = '600 13px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    const tw = ctx.measureText(text).width + 16;
    ctx.fillStyle = 'rgba(30,18,8,.88)'; BG.U.rr(ctx, x - tw / 2, y - 22, tw, 22, 8); ctx.fill();
    ctx.fillStyle = '#ffe8b0'; ctx.fillText(text, x, y - 4);
  }
})();
