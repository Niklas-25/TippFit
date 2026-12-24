// =====================================================================
// v3.0: TIPP-ABENTEUER
// Eine Geschichte abtippen und an jeder Kreuzung selbst entscheiden, wie es weitergeht.
// Auch die Entscheidung wird getippt (oder angeklickt). Zwei Ansichten wie im Tempo-Test:
// „im Text“ (über die Vorlage schreiben) und „in eigener Zeile“ (die eigene Zeile steht darunter).
// Gefundene Enden sammelt das Enden-Album. Die Geschichten stehen in js/stories*.js.
// =====================================================================
const Story = (() => {
  let ctx = null, canvas = null, keyboard = null, W = 0, H = 0, SH = 0, cfg = null, s = null, rafId = null, lastRun = null;
  const $ = id => document.getElementById(id);
  const FRIENDS = ['Mika', 'Toni', 'Robin', 'Luca', 'Sascha', 'Charlie', 'Noa', 'Kim'];
  const cleanName = n => String(n || '').replace(/[^A-Za-zÄÖÜäöüß-]/g, '').slice(0, 14);
  const defName = () => { const n = cleanName(String(Store.get('name', '') || '').trim().split(/\s+/)[0]); return n.length > 1 ? n : 'Alex'; };

  // ---------- Fortschritt: gefundene Enden, gesehene Szenen, Lesezeichen ----------
  function progress() {
    const p = Store.get('story_progress', {}) || {}, out = {};
    for (const st of Stories.LIST) { const x = p[st.id] || {}, e = {}; for (const k in x.ends || {}) if (st.ends.includes(k)) e[k] = x.ends[k]; out[st.id] = { ends: e, seen: (Array.isArray(x.seen) ? x.seen : []).filter(k => st.nodes[k]), went: (Array.isArray(x.went) ? x.went : []).filter(w => { const [k, i] = String(w).split(':'); return st.nodes[k] && st.nodes[k].c[+i]; }) }; }
    return out;
  }
  function note(id, key, isEnd) {
    const p = progress(), x = p[id]; let neu = false;
    if (!x.seen.includes(key)) x.seen.push(key);
    if (isEnd && !x.ends[key]) { x.ends[key] = new Date().toISOString(); neu = true; }
    Store.set('story_progress', p); return neu;
  }
  // genommene Entscheidung merken (v3.1)
  function noteWay(id, key, i) { const p = progress(), w = key + ':' + i; if (!p[id].went.includes(w)) { p[id].went.push(w); Store.set('story_progress', p); } }
  function counts() {
    const p = progress(); let ends = 0, all = 0, full = 0, started = 0, scenes = 0, ways = 0;
    for (const st of Stories.LIST) { const n = Object.keys(p[st.id].ends).length; ends += n; all += st.ends.length; if (n === st.ends.length) full++; if (n) started++; scenes += p[st.id].seen.length; ways += p[st.id].went.length; }
    return { ends, all, full, started, scenes, ways, stories: Stories.LIST.length };
  }
  const saves = () => { const v = Store.get('story_saves', {}); return v && typeof v === 'object' ? v : {}; };
  function saveOf(id) {
    const v = saves()[id], st = Stories.get(id); if (!v || !st || !st.nodes[v.node] || st.nodes[v.node].end || !Array.isArray(v.log) || !Array.isArray(v.flags)) return null;
    return v;
  }
  function setSave(id, v) { const a = saves(); if (v) a[id] = v; else delete a[id]; Store.set('story_saves', a); }

  // ---------- Spielmenü ----------
  Games.register('story', {
    title: 'Tipp-Abenteuer', icon: '📖', usesKeys: false,
    lead: 'Tippe eine Geschichte ab und bestimme selbst, wie sie weitergeht. An jeder Kreuzung <b>tippst du deine Entscheidung</b>. ' +
          `Es gibt ${Stories.LIST.length} Geschichten mit zusammen ${Stories.LIST.reduce((a, x) => a + x.ends.length, 0)} verschiedenen Enden. Welche findest du?`,
    options: [
      { id: 'story', type: 'custom', label: 'Geschichte', def: Stories.LIST[0].id, render: picker, sum: c => (Stories.get(c.story) || Stories.LIST[0]).title },
      { id: 'hero', type: 'custom', label: 'Name der Hauptfigur', def: '', render: heroField, sum: c => cleanName(c.hero) || defName() },
      { id: 'view', type: 'seg', label: 'Schreiben', def: 'inline', choices: [['inline', '📖 im Text'], ['below', '✍️ in eigener Zeile']],
        note: '„Im Text“: Du schreibst direkt über die Vorlage, bei einem Fehler wartet der Cursor auf die richtige Taste. „In eigener Zeile“: Dein Text steht unter der Vorlage. Fehler verbesserst du mit ⌫ oder schreibst einfach weiter.' },
      { id: 'capitals', type: 'check', label: 'Großbuchstaben und Satzzeichen', short: 'Großbuchstaben', def: true },
      { id: 'skin', type: 'select', label: 'Buch', def: 'buch', choices: () => Cosmetics.choices('story'), note: 'Weitere Bücher bekommst du für gefundene Enden oder im 🪙 Münz-Shop.' },
      { id: 'karte', type: 'button', label: '🗺️ Wegekarte: an einer Kreuzung einsteigen', fn: st => wayMap(st && st.story) },
      { id: 'album', type: 'button', label: '🗂️ Enden-Album ansehen', fn: () => album() },
      'kb', 'finger'
    ],
    start
  });
  // Titelbilder der Geschichten (einmal malen, dann merken)
  const COVER = { schule: 'geist', drache: 'huhn', raumschiff: 'uff', pokal: 'hund', zeit: 'dino', insel: 'schiff', computer: 'start', finale: 'ball', chaos: 'zirkus', maerchen: 'oma', berg: 'kompass', traum: 'flug' }, covers = {};
  function cover(id) { if (!covers[id]) { covers[id] = document.createElement('canvas'); covers[id].width = 380; covers[id].height = 190; Stage.thumb(covers[id], id, COVER[id] || Stories.get(id).start, 2.2); } return covers[id]; }
  function picker(g, state, save) {
    if (!Stories.get(state.story)) state.story = Stories.LIST[0].id;
    const p = progress(), draw = () => {
      const cur = Stories.get(state.story), sv = saveOf(cur.id);
      g.innerHTML = `<span class="opt-title">Welche Geschichte?</span><div class="st-pick" role="radiogroup" aria-label="Geschichte">` + Stories.LIST.map(st => {
        const n = Object.keys(p[st.id].ends).length, on = st.id === state.story;
        return `<button type="button" role="radio" aria-checked="${on}" tabindex="${on ? 0 : -1}" class="st-card${on ? ' on' : ''}" data-st="${st.id}"><canvas width="380" height="190" aria-hidden="true" data-cover="${st.id}"></canvas><b>${escapeHTML(st.title)}</b><small>${escapeHTML(st.genre)} · ${'●'.repeat(st.tier)}${'○'.repeat(3 - st.tier)}<span class="sr-only"> Schwierigkeit ${st.tier} von 3</span></small><span class="st-n${n === st.ends.length ? ' full' : ''}">${n === st.ends.length ? '🏆 ' : ''}${n}/${st.ends.length} Enden${saveOf(st.id) ? ' · 🔖' : ''}</span></button>`;
      }).join('') + `</div><p class="st-about"><b>${cur.icon} ${escapeHTML(cur.title)}:</b> ${escapeHTML(cur.about)}</p>` +
      (sv ? `<label class="check-row"><input type="checkbox" id="st-resume" ${state.fresh ? '' : 'checked'}> 🔖 An meinem Lesezeichen weiterlesen (Szene ${sv.log.length + 1}, mit ${escapeHTML(sv.name || 'Alex')})</label>` : '');
      g.querySelectorAll('canvas').forEach(cv => cv.getContext('2d').drawImage(cover(cv.dataset.cover), 0, 0, cv.width, cv.height));
      const all = [...g.querySelectorAll('.st-card')];
      const choose = (i, focus) => { state.story = all[i].dataset.st; state.fresh = false; save(); draw(); if (focus) g.querySelector('.st-card.on').focus(); };
      all.forEach((b, i) => { b.onclick = () => { Sound.click(); choose(i, true); }; b.onkeydown = e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); choose((i + d + all.length) % all.length, true); } }; });
      const r = g.querySelector('#st-resume'); if (r) r.onchange = () => { state.fresh = !r.checked; save(); };
    };
    draw();
  }
  function heroField(g, state, save) {
    g.innerHTML = `<label class="opt-title" for="st-hero">Wie heißt die Hauptfigur?</label><input id="st-hero" class="field" maxlength="14" autocomplete="off" placeholder="${escapeHTML(defName())}" value="${escapeHTML(cleanName(state.hero))}" style="max-width:260px">`;
    g.querySelector('input').addEventListener('input', e => { const v = cleanName(e.target.value); if (v !== e.target.value) e.target.value = v; state.hero = v; save(); });
  }

  // ---------- Start ----------
  function setup() {
    if (canvas) return;
    canvas = $('story-canvas'); ctx = canvas.getContext('2d'); keyboard = new ScreenKeyboard($('story-kb'));
    let rt = null; window.addEventListener('resize', () => { resize(); clearTimeout(rt); rt = setTimeout(() => { if (s && !s.over && App.current() === 'story' && s.phase === 'text') layout(); }, 150); });
    document.querySelector('[data-pause=story]').addEventListener('click', () => pause(true));
    $('story-choices').addEventListener('click', e => { const b = e.target.closest('[data-ch]'); if (b && s && s.phase === 'choice' && !s.paused) decide(s.opts[+b.dataset.ch], true); });
    $('res-hero').addEventListener('click', e => { const b = e.target.closest('[data-story]'); if (!b || !lastRun) return; ({ read: readRun, pdf: pdfRun, own: ownEnd, album, map: () => wayMap(lastRun.st.id), again: () => { Games.open('story'); } })[b.dataset.story](); });
  }
  function resize() {
    if (!canvas) return; const r = canvas.getBoundingClientRect(); if (!r.width) return;
    // höchstens rund 2,6 Millionen Bildpunkte (Sparmodus: 1 Million), damit es auch auf großen Bildschirmen flüssig läuft
    const most = document.documentElement.dataset.perf === 'on' ? 1e6 : 2.6e6, dpr = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(most / (r.width * r.height)));
    W = Math.round(r.width * dpr); H = Math.round(r.height * dpr); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    // die Bühne endet knapp unter der Oberkante des Buchs, der Boden läuft dahinter weiter
    SH = Math.min(H, Math.max(H * 0.3, (document.querySelector('#screen-story .hud').getBoundingClientRect().top + window.scrollY - r.top + 6) * dpr)); if (s) s.drawn = 0;
  }
  function start(config) {
    cfg = config || cfg; setup(); cancelAnimationFrame(rafId);
    const st = Stories.get(cfg.story) || Stories.LIST[0], at = cfg.at && st.nodes[cfg.at] && !st.nodes[cfg.at].end ? StoryMap.path(st, progress()[st.id].seen.concat(cfg.at), cfg.at) : null, sv = cfg.fresh || at ? null : saveOf(st.id);
    cfg.at = null;   // nur für diesen Start
    const name = sv ? sv.name : cleanName(cfg.hero) || defName();
    s = {
      st, name, freund: sv ? sv.freund : randomItem(FRIENDS.filter(f => f.toLowerCase() !== name.toLowerCase())), flags: sv ? sv.flags.slice() : [], log: sv ? sv.log.map(x => Object.assign({}, x)) : [], resumed: !!sv,
      typedLog: [], chars: 0, errors: 0, problems: {}, corr: 0, typeTime: 0, lastKey: 0, scenes: 0, choices: 0, phase: 'text', paused: false, over: false, t: 0, last: performance.now(), stage: 0, nos: 0, below: cfg.view === 'below'
    };
    App.show('story');
    $('screen-story').classList.toggle('with-kb', !!cfg.kb); $('story-kb').classList.toggle('hidden', !cfg.kb); $('story-finger').classList.toggle('hidden', !cfg.finger);
    $('story-book').dataset.skin = Cosmetics.get('story', cfg.skin); $('st-title').textContent = `${st.icon} ${st.title}`;
    App.hideOverlay('story'); resize(); App.setKeyHandler(onKey);
    if (at) enterAt(at); else if (sv && s.log.length) logNote('🔖', `Weiter ab: „${s.log[s.log.length - 1].choice}“`); else logNote('', '');
    if (!at) scene(sv ? sv.node : st.start); s.last = performance.now(); rafId = requestAnimationFrame(loop);
  }
  const typable = t => cfg.capitals ? t : t.toLowerCase().replace(/"/g, '').replace(/[?!:;]/g, '.').replace(/\.\./g, '.');
  function logNote(ic, text) { $('story-log').innerHTML = text ? `<span aria-hidden="true">${ic}</span> ${escapeHTML(text)}` : ''; }

  // Einstieg über die Wegekarte: den bekannten Weg bis zur Kreuzung nacherzählen, dann gleich entscheiden lassen
  function enterAt(at) {
    for (const p of at.steps) { const n = s.st.nodes[p.key], c = n.c[p.i]; s.log.push({ key: p.key, text: Stories.fill(n.t, { name: s.name, freund: s.freund, flags: s.flags }), choice: c.w }); c.set.forEach(f => { if (!s.flags.includes(f)) s.flags.push(f); }); }
    scene(at.key, true); logNote('🗺️', 'Eingestiegen über die Wegekarte. Wohin diesmal?'); s.log.push({ key: s.key, text: s.full, choice: '' }); showChoices();
  }

  // ---------- Eine Szene ----------
  function scene(key, known) {
    const n = s.st.nodes[key]; s.key = key; s.node = n; s.phase = 'text'; if (!known) s.scenes++; s.stage = 0; s.prev = s.shown; s.shown = key; s.fade = s.prev && s.prev !== key ? 1 : 0;
    s.full = Stories.fill(n.t, { name: s.name, freund: s.freund, flags: s.flags }); s.text = typable(s.full);
    s.pos = known ? s.text.length : 0; s.bad = []; s.miss = []; s.known = !!known; s.buf = ''; s.wi = 0; s.words = s.text.split(' '); s.typed = known ? s.words.slice() : []; if (known) s.wi = s.words.length; s.fresh = true;
    $('story-choices').classList.add('hidden'); $('story-choices').innerHTML = ''; $('story-text').classList.remove('dim');
    $('story-live').textContent = s.full; layout(); hud();
    if (s.top != null) window.scrollTo(0, s.top); s.top = null;   // zurück dorthin, wo du vor der Kreuzung warst
  }
  // Anzeige aufbauen: im Text oder Zeile für Zeile mit eigener Zeile darunter
  function layout() {
    const box = $('story-text'); box.classList.toggle('below', s.below); box.innerHTML = '';
    if (!s.below) {
      s.spans = [...s.text].map((ch, i) => { const e = document.createElement('span'); e.textContent = ch; e.className = i < s.pos ? (s.bad[i] ? 'had-error' : 'done') : ''; box.appendChild(e); return e; });
      paint(); return;
    }
    box.innerHTML = s.words.map((w, i) => `<span class="mw" data-i="${i}">${escapeHTML(w)}</span>`).join(' ');
    const rows = []; let top = null; box.querySelectorAll('.mw').forEach((e, i) => { if (top === null || Math.abs(e.offsetTop - top) > 6) { rows.push([]); top = e.offsetTop; } rows[rows.length - 1].push(i); });
    s.rows = rows; box.innerHTML = rows.map((r, k) => `<div class="st-pair" data-r="${k}"><div class="st-line">${r.map(i => `<span data-w="${i}">${escapeHTML(s.words[i])}</span>`).join(' ')}</div><div class="st-own"></div></div>`).join('');
    s.pairs = [...box.querySelectorAll('.st-pair')]; rows.forEach((r, k) => ownRow(k)); paint();
  }
  const mark = (typed, want) => [...typed].map((ch, i) => `<span${ch === want[i] ? '' : ' class="wrong"'}>${escapeHTML(ch)}</span>`).join('');
  function ownRow(k) {
    const r = s.rows[k]; if (!r) return; let h = '';
    for (const i of r) { if (i < s.wi) h += `<span class="ow${s.typed[i] === s.words[i] ? '' : ' bad'}">${mark(s.typed[i], s.words[i])}</span> `; else if (i === s.wi) h += mark(s.buf, s.words[i]) + '<span class="caret"></span>'; }
    s.pairs[k].querySelector('.st-own').innerHTML = h || '&nbsp;';
  }
  const rowOf = i => s.rows.findIndex(r => r.includes(i));
  // getippter Text dieser Szene für den Lernnachweis (js/storylog.js)
  function keepTyped(z) {
    if (s.known) return;
    const t = s.below ? StoryLog.below(s.words, s.typed, s.miss, s.buf) : StoryLog.inline(s.text, s.bad, s.pos);
    if (t.length) s.typedLog.push({ n: s.log.length + (z ? 1 : 0), w: '', k: 0, z: z ? 1 : 0, t });
  }
  function nextChar() {
    if (!s.below) return s.text[s.pos];
    const w = s.words[s.wi] || ''; if (!w.startsWith(s.buf)) return 'Backspace'; return s.buf.length < w.length ? w[s.buf.length] : ' ';
  }
  function hint(ch) {
    if (cfg.kb) keyboard.setTarget(ch || null);
    if (cfg.finger) $('story-finger').innerHTML = !ch ? '' : ch === 'Backspace' ? '⌫ Mit der Rücktaste verbessern oder einfach weiterschreiben.' : fingerHintHTML(ch);
  }
  // auf kleinen Bildschirmen: die Seite rollt mit, damit die aktuelle Stelle sichtbar bleibt
  function follow(e) { const r = e.getBoundingClientRect(); if (r.bottom > innerHeight - 24 || r.top < 80) { if (s.top == null) s.top = window.scrollY; window.scrollBy(0, r.top - innerHeight * 0.45); } }
  function paint(wrong) {
    const box = $('story-text');
    if (!s.below) {
      const e = s.spans[s.pos]; if (e) { e.className = 'current' + (wrong ? ' wrong' : ''); const y = e.offsetTop - s.spans[0].offsetTop, lh = e.offsetHeight || 30; if (y > box.scrollTop + box.clientHeight - lh * 2.2 || y < box.scrollTop) box.scrollTop = Math.max(0, y - lh); if (s.pos) follow(e); }
    } else {
      const k = rowOf(s.wi); s.pairs.forEach((p, i) => p.classList.toggle('cur', i === k)); ownRow(k);
      const p = s.pairs[k]; if (p) box.scrollTop = Math.max(0, p.offsetTop - s.pairs[0].offsetTop - p.offsetHeight * 0.6); if (p && s.wi) follow(p);
    }
    hint(nextChar());
  }

  // ---------- Tippen ----------
  // Zeit läuft nur beim Tippen: Lesepausen (über 5 Sekunden) zählen nicht mit
  function clock() { const now = performance.now(); s.typeTime += s.fresh ? 0.25 : Math.min(5, (now - s.lastKey) / 1000); s.fresh = false; s.lastKey = now; }
  function onKey(key) {
    if (!s || s.over) return;
    if (key === 'Escape') { pause(!s.paused); return; }
    if (s.paused) return;
    if (s.phase === 'choice') { choiceKey(key); return; }
    if (s.phase !== 'text') return;
    if (s.below) { belowKey(key); return; }
    if (key.length !== 1) return;
    clock(); const want = s.text[s.pos]; KeyStats.key('story', want, key);
    if (key !== want) { wrong(want, key); s.bad[s.pos] = ((s.bad[s.pos] || '') + key).slice(-4); paint(true); return; }
    right(key); s.spans[s.pos].className = s.bad[s.pos] ? 'had-error' : 'done'; s.pos++;
    if (s.pos >= s.text.length) endOfText(); else paint();
  }
  function wrong(want, key) { s.errors++; s.problems[want] = (s.problems[want] || 0) + 1; if (cfg.kb) keyboard.flash(key, false); Sound.error(); }
  function right(key) { s.chars++; if (cfg.kb) keyboard.flash(key, true); if (key === ' ' && typeof ThemeFX !== 'undefined') ThemeFX.correct(); if (s.chars % 12 === 0) hud(); }
  function belowKey(key) {
    const w = s.words[s.wi];
    if (key === 'Backspace') { if (s.buf) { s.buf = s.buf.slice(0, -1); s.corr++; paint(); } return; }
    if (key.length !== 1) return;
    if (key === ' ' && !s.buf) return;   // doppelte Leerzeichen
    clock();
    if (key === ' ') {
      if (s.buf.length < w.length) { KeyStats.key('story', w[s.buf.length], ' '); wrong(w[s.buf.length], ' '); } else right(' ');
      s.typed[s.wi] = s.buf; const k = rowOf(s.wi); s.wi++; s.buf = ''; ownRow(k);
      if (s.wi >= s.words.length) { endOfText(); return; } paint(); return;
    }
    if (s.buf.length >= w.length + 8) return;
    const want = w[s.buf.length] || ' '; KeyStats.key('story', want, key); s.buf += key;
    if (key === want) right(key); else { wrong(want, key); if (!s.miss[s.wi]) s.miss[s.wi] = s.buf; }
    if (s.wi === s.words.length - 1 && s.buf === w) { s.typed[s.wi] = s.buf; const k = rowOf(s.wi); s.wi++; s.buf = ''; ownRow(k); endOfText(); return; }
    paint();
  }
  function endOfText() {
    const isEnd = !!s.node.end, neu = note(s.st.id, s.key, isEnd); hint(null); hud();
    s.log.push({ key: s.key, text: s.full, choice: '' }); keepTyped();
    if (isEnd) { window.scrollTo(0, 0); s.isNew = neu; setSave(s.st.id, null); s.phase = 'end'; s.stage = 0; if (neu) Sound.fanfare(); else Sound.level(); if (Object.keys(progress()[s.st.id].ends).length === s.st.ends.length) Secrets.hit('buchwurm'); setTimeout(() => { if (s && s.phase === 'end' && !s.over) finish(false); }, 1500); return; }
    showChoices();
  }

  // ---------- Kreuzung ----------
  const low = t => t.toLowerCase();
  const MAGIC = { abrakadabra: 'zauber', simsalabim: 'zauber', hokuspokus: 'zauber', pizza: 'pizza', nein: 'nein', hallo: 'autor', autor: 'autor' };
  function showChoices(magic) {
    s.phase = 'choice'; if (s.top == null) s.top = window.scrollY; s.choice = ''; s.fresh = true; $('story-text').classList.add('dim');
    const p = progress()[s.st.id];
    s.opts = s.node.c.filter(c => !c.not.some(f => s.flags.includes(f))).map(c => ({ c, open: magic || c.need.every(f => s.flags.includes(f)), i: s.node.c.indexOf(c) })); s.opts.forEach(o => { o.badge = StoryMap.badge(StoryMap.way(s.st, p, s.key, o.i)); });
    const n = s.opts.filter(o => o.open).length;
    $('story-choices').innerHTML = `<h3 class="st-q">Wie geht es weiter? <small>Tippe deine Entscheidung${n > 1 ? ' oder klicke sie an' : ''}.</small></h3><div class="st-opts">` + s.opts.map((o, i) => o.open
      ? `<button type="button" class="st-opt" data-ch="${i}"><span class="st-word">${escapeHTML(o.c.w)}</span><small>${escapeHTML(o.c.info)}</small><span class="st-badge ${o.badge.cls}">${o.badge.text}</span>${o.badge.more ? `<i class="st-seen">${escapeHTML(o.badge.more)}</i>` : ''}</button>`
      : '<div class="st-opt locked"><span class="st-word">🔒 Noch ein Weg</span><small>Dafür hättest du vorher etwas anderes tun müssen.</small></div>').join('') + '</div>';
    $('story-choices').classList.remove('hidden'); $('story-live').textContent = 'Wie geht es weiter? ' + s.opts.filter(o => o.open).map(o => `${o.c.w}: ${o.c.info}, ${o.badge.text.slice(2)}`).join('. ');
    $('story-choices').scrollIntoView({ block: 'nearest' }); paintChoice();
  }
  const openOpts = () => s.opts.filter(o => o.open);
  function paintChoice() {
    let hits = 0, next = null;
    document.querySelectorAll('#story-choices [data-ch]').forEach(b => {
      const o = s.opts[+b.dataset.ch], w = o.c.w, on = s.choice && low(w).startsWith(s.choice), k = on ? s.choice.length : 0; if (on) { hits++; next = w[k]; }
      b.classList.toggle('match', !!on); b.classList.toggle('off', !!s.choice && !on); b.querySelector('.st-word').innerHTML = `<mark>${escapeHTML(w.slice(0, k))}</mark>${on ? '<span class="caret"></span>' : ''}${escapeHTML(w.slice(k))}`;
    });
    hint(hits === 1 && next ? (cfg.capitals ? next : low(next)) : null);
    if (cfg.finger && hits !== 1) $('story-finger').innerHTML = s.choice && !hits ? `✨ ${escapeHTML(s.choice)}` : 'Tippe die ersten Buchstaben deiner Entscheidung.';
  }
  function choiceKey(key) {
    if (key === 'Backspace') { s.choice = s.choice.slice(0, -1); paintChoice(); return; }
    if (key.length !== 1 || (key === ' ' && !s.choice)) return;
    const v = s.choice + low(key), opt = openOpts().filter(o => low(o.c.w).startsWith(v)), mag = Object.keys(MAGIC).filter(m => m.startsWith(v));
    if (!opt.length && !mag.length) { if (cfg.kb) keyboard.flash(key, false); Sound.error(); return; }
    clock(); s.choice = v; right(key); paintChoice();
    if (MAGIC[v]) { magicWord(MAGIC[v]); return; }
    const full = opt.find(o => low(o.c.w) === v); if (full) decide(full);
  }
  // kleine Überraschungen an der Kreuzung
  function magicWord(kind) {
    s.choice = ''; Secrets.hit(kind); s.nos += kind === 'nein' ? 1 : 0;
    if (kind === 'zauber') { logNote('🎩', openOpts().length < s.opts.length ? 'Es macht puff, und alle verschlossenen Wege stehen offen.' : 'Es macht puff. Ein Kaninchen schaut aus dem Rand, schüttelt den Kopf und geht wieder.'); showChoices(true); return; }
    if (kind === 'pizza') logNote('🍕', `Es klingelt mitten in der Geschichte. "Eine Pizza für ${s.name}?" Sie ist noch warm. Gut gestärkt geht es weiter.`);
    if (kind === 'nein') logNote('🙅', ['Die Geschichte wartet. Sie hat Zeit.', 'Die Geschichte setzt sich hin und holt ein Butterbrot heraus.', 'Die Geschichte seufzt. "Dann such dir wenigstens aus, wohin du nicht willst."'][Math.min(2, s.nos - 1)]);
    if (kind === 'autor') logNote('✍️', `Oh, hallo ${s.name}! Normalerweise redet niemand mit mir. Ich darf nichts verraten. Aber alle Wege hier führen irgendwohin.`);
    paintChoice();
  }
  function decide(o, clicked) {
    if (!o || !o.open || s.phase !== 'choice') return;
    noteWay(s.st.id, s.key, o.i); { const l = s.typedLog[s.typedLog.length - 1]; if (l && !s.known) { l.w = o.c.w; l.k = clicked ? 1 : 0; } }
    s.choices++; s.log[s.log.length - 1].choice = o.c.w; o.c.set.forEach(f => { if (!s.flags.includes(f)) s.flags.push(f); });
    const next = randomItem(o.c.to); s.phase = 'wait';
    document.querySelectorAll('#story-choices [data-ch]').forEach(b => b.classList.toggle('taken', s.opts[+b.dataset.ch] === o)); Sound.level();
    if (!s.st.nodes[next].end) setSave(s.st.id, { node: next, flags: s.flags, log: s.log, name: s.name, freund: s.freund });
    s.nextKey = next; s.nextAt = 0.55; hint(null);
  }

  // ---------- Bühnenbild ----------
  function loop(now) {
    if (!s || s.over) return;
    const dt = Math.min(0.05, (now - s.last) / 1000); s.last = now;
    if (!s.paused) {
      s.t += dt; s.stage += dt; s.fade = Math.max(0, (s.fade || 0) - dt / 0.8);
      if (s.phase === 'wait') { s.nextAt -= dt; if (s.nextAt <= 0) { logNote('➜', `Du hast gewählt: ${s.log[s.log.length - 1].choice}`); scene(s.nextKey); } }
      // ruhige Bühne: 30 Bilder je Sekunde reichen
      if (!s.drawn || now - s.drawn > 32) { s.drawn = now; draw(); }
    }
    rafId = requestAnimationFrame(loop);
  }
  function draw() {
    const still = Settings.motionOff(), sh = SH;
    Stage.frame(canvas, { story: s.st.id, key: s.shown, t: s.t, still, sh, prev: s.prev, fade: s.fade });
    if (s.node.end && s.phase === 'end') {   // das Ende wird enthüllt
      const p = still ? 1 : Math.min(1, s.stage / 0.6), k = 1 + (1 - p) * 0.6; ctx.fillStyle = `rgba(10,14,26,${0.55 * p})`; ctx.fillRect(0, 0, W, H);
      if (!still) { ctx.save(); ctx.translate(W / 2, sh * 0.44); ctx.rotate(s.t * 0.25); ctx.fillStyle = 'rgba(255,225,130,.22)'; for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-16, -W); ctx.lineTo(16, -W); ctx.fill(); } ctx.restore(); }
      ctx.globalAlpha = p; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.font = `${Math.round(sh * 0.26 * k)}px "Segoe UI Emoji", "Noto Color Emoji", serif`; ctx.fillText(s.node.end.icon, W / 2, sh * 0.44);
      ctx.font = `bold ${Math.round(Math.min(sh * 0.1, W * 0.05))}px "Atkinson Hyperlegible", sans-serif`; ctx.fillText(s.node.end.name, W / 2, sh * 0.72); ctx.globalAlpha = 1;
    }
  }
  // Vorschau für den Shop: ein aufgeschlagenes Buch im jeweiligen Stil
  const BOOK = { buch: ['#fffdf6', '#2a2a2a'], heft: ['#ffffff', '#1f3f8f'], pergament: ['#f0dcae', '#4a3216'], tafel: ['#24543c', '#f4fff6'], nacht: ['#141c36', '#f6ecc4'], comic: ['#fff36b', '#161616'], konsole: ['#07120a', '#6dff8c'], zeitung: ['#ece7da', '#1c1c1c'], samt: ['#5a1230', '#ffe9c9'], gold: ['#fff4cf', '#5e4200'], karte: ['#ead2a0', '#3f2a12'], bauplan: ['#12407a', '#eaf4ff'] };
  Cosmetics.preview.story = (c, w, h, skin, t = 2) => {
    const [bg, fg] = BOOK[skin] || BOOK.buch, st = Stories.LIST[Math.floor(t / 4) % Stories.LIST.length]; c.fillStyle = '#6b4a34'; c.fillRect(0, 0, w, h); c.fillStyle = bg; c.fillRect(w * 0.05, h * 0.08, w * 0.9, h * 0.84); c.save(); c.beginPath(); c.rect(w * 0.08, h * 0.13, w * 0.84, h * 0.34); c.clip(); c.translate(w * 0.08, h * 0.13); Stage.thumbInto(c, Math.round(w * 0.84), Math.round(h * 0.34), st.id, COVER[st.id] || st.start, t); c.restore();
    if (skin === 'heft') { c.strokeStyle = '#c3d6f0'; c.lineWidth = 1; for (let y = h * 0.5; y < h * 0.9; y += h * 0.075) { c.beginPath(); c.moveTo(w * 0.05, y); c.lineTo(w * 0.95, y); c.stroke(); } }
    c.fillStyle = fg; c.font = `bold ${Math.round(h * 0.085)}px ${skin === 'konsole' ? 'monospace' : skin === 'comic' ? '"Comic Sans MS", cursive' : 'Georgia, serif'}`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('Es war einmal ...', w * 0.1, h * 0.59); c.globalAlpha = 0.65; c.fillRect(w * 0.1, h * 0.69, w * 0.76, Math.max(2, h * 0.02)); c.fillRect(w * 0.1, h * 0.77, w * 0.62, Math.max(2, h * 0.02)); c.fillRect(w * 0.1, h * 0.85, w * 0.7, Math.max(2, h * 0.02)); c.globalAlpha = 1;
  };
  function hud() {
    $('st-scene').textContent = s.log.length + (s.phase === 'text' ? 1 : 0); const apm = s.typeTime > 4 ? Math.round(s.chars / s.typeTime * 60) : 0;
    $('st-apm').textContent = apm || '–'; $('st-acc').textContent = s.chars ? Math.round(s.chars / (s.chars + s.errors) * 100) + ' %' : '–';
    $('st-ends').textContent = `${Object.keys(progress()[s.st.id].ends).length}/${s.st.ends.length}`;
  }

  // ---------- Pause und Ende ----------
  function pause(on) {
    if (!s || s.over || s.phase === 'end') return;
    if (on && !s.paused) { s.paused = true; s.fresh = true; App.showOverlay('story', 'Pause', 'Dein Lesezeichen liegt bei der letzten Kreuzung. Du kannst später dort weiterlesen.', () => pause(false), () => finish(true), 'Weiter', 'Beenden'); }
    else if (!on && s.paused) { s.paused = false; s.last = performance.now(); App.hideOverlay('story'); }
  }
  function finish(quit) {
    if (s.over) return; if (s.phase === 'text') keepTyped(true); s.over = true; cancelAnimationFrame(rafId); App.setKeyHandler(null); App.hideOverlay('story');
    const min = Math.max(s.typeTime, 1) / 60, apm = Math.round(s.chars / min), acc = s.chars + s.errors ? Math.round(s.chars / (s.chars + s.errors) * 100) : 0, st = s.st, e = quit ? null : s.node.end, p = progress()[st.id], got = Object.keys(p.ends).length;
    lastRun = { st, name: s.name, end: e, log: s.log.slice(), typed: s.typedLog, date: new Date() };
    const btns = `<div class="btn-row st-res-btns">${s.log.length ? '<button class="btn secondary" data-story="read">📜 Meine Geschichte lesen</button><button class="btn secondary" data-story="pdf">📄 Geschichte als PDF</button>' : ''}<button class="btn secondary" data-story="map">🗺️ Anders abbiegen</button>${e ? '<button class="btn secondary" data-story="own">✍️ Eigenen Schluss schreiben</button>' : ''}<button class="btn secondary" data-story="album">🗂️ Enden-Album</button></div>`;
    Results.show({
      aborted: quit, mode: 'story', title: quit ? 'Lesezeichen gesetzt 🔖' : `Ende: ${e.name}`, detail: quit ? st.title : `${st.title}: ${e.name}`,
      hero: `<div class="st-res${e ? '' : ' quit'}"><div class="st-res-ic" aria-hidden="true">${e ? e.icon : '🔖'}</div><div><b>${escapeHTML(st.title)}</b><p>${e ? (s.isNew ? `<b class="st-new">Neues Ende entdeckt!</b> ` : 'Dieses Ende kanntest du schon. ') + `Du hast jetzt <b>${got} von ${st.ends.length}</b> Enden gefunden.` + (got < st.ends.length ? ' Beim nächsten Mal biegst du vielleicht anders ab.' : ' Das sind alle!') : 'Beim nächsten Mal geht es an der letzten Kreuzung weiter.'}</p>${btns}</div></div>`,
      stats: [['Anschläge/Min', apm, 'apm'], ['Genauigkeit', acc + ' %', 'acc'], ['Szenen', s.log.length], ['Entscheidungen', s.log.filter(x => x.choice).length], ['Enden dieser Geschichte', `${got} von ${st.ends.length}`], ['Tippfehler', s.errors]].concat(s.below ? [['Verbesserungen (⌫)', s.corr]] : []),
      metrics: { apm, acc }, extra: { keys: s.chars, words: Math.round(s.chars / 5), story: st.id, end: e ? s.key : '', scenes: s.scenes, neu: !!(e && s.isNew) },
      review: s.typedLog.length ? StoryLog.html(s.typedLog) : '', reviewTitle: '📝 Das hast du getippt', typedLog: s.typedLog.length ? { scenes: s.typedLog } : null,
      problems: Results.problemList(s.problems), settings: cfg.summary.filter(x => x[0] !== 'Enden-Album'), seconds: s.typeTime, again: () => start()
    });
  }

  // ---------- Meine Geschichte, eigener Schluss, Album ----------
  function readRun() {
    const r = lastRun, own = r.own ? `<p class="st-owntext"><b>Mein eigener Schluss:</b> ${escapeHTML(r.own)}</p>` : '';
    App.modal(`<h2>${r.st.icon} ${escapeHTML(r.st.title)}</h2><p class="muted">Mit ${escapeHTML(r.name)} · ${r.date.toLocaleDateString('de-DE')}</p><div class="st-read">${r.log.map(x => `<p>${escapeHTML(x.text)}</p>${x.choice ? `<p class="st-chosen">➜ ${escapeHTML(x.choice)}</p>` : ''}`).join('')}${r.end ? `<p class="st-fin">${r.end.icon} Ende: ${escapeHTML(r.end.name)}</p>` : ''}${own}</div>`, [{ label: '📄 Als PDF', fn: pdfRun }, { label: 'Schließen', cls: 'primary', esc: true }]);
  }
  // die eingebaute PDF-Schrift kennt nur westeuropäische Zeichen (keine Emojis)
  const latin = t => String(t).replace(/[„“”]/g, '"').replace(/[‚‘’]/g, "'").replace(/[–—]/g, '-').replace(/…/g, '...').replace(/€/g, 'Euro').replace(/[^\n\x20-\x7e\xa0-\xff]/g, '');
  function pdfRun() {
    const r = lastRun, doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' }); let y = 26;
    const put = (t, size, style, col, gap, indent = 0) => { doc.setFont('times', style); doc.setFontSize(size); doc.setTextColor(...col); const lh = size * 0.52; t = latin(t); for (const l of doc.splitTextToSize(t, 166 - indent)) { if (y > 278) { doc.addPage(); y = 24; } doc.text(l, 22 + indent, y); y += lh; } y += gap; };
    put(r.st.title, 24, 'bold', [30, 40, 60], 2); put(`${r.st.genre} mit ${r.name}, getippt am ${r.date.toLocaleDateString('de-DE')} mit TippFit`, 10.5, 'italic', [110, 116, 130], 6);
    r.log.forEach(x => { put(x.text, 12.5, 'normal', [25, 25, 30], x.choice ? 1.5 : 4); if (x.choice) put('> ' + x.choice, 11.5, 'bolditalic', [40, 90, 190], 4, 8); });
    if (r.end) put('Ende: ' + r.end.name, 14, 'bold', [30, 40, 60], 4); if (r.own) { put('Mein eigener Schluss', 12, 'bold', [40, 90, 190], 1); put(r.own, 12.5, 'normal', [25, 25, 30], 2); }
    doc.save('TippFit_Geschichte_' + r.st.id + '.pdf');
  }
  // ---------- Wegekarte ----------
  function wayMap(id) {
    const st = Stories.get(id) || Stories.LIST[0], name = cleanName((lastRun && lastRun.st === st && lastRun.name) || (cfg && cfg.hero)) || defName();
    StoryMap.show(st, progress()[st.id], { name, paint: (cv, key) => Stage.thumb(cv, st.id, key), go: key => Games.launch('story', { state: { story: st.id }, cfg: { at: key } }) });
  }
  const ownList = () => { const l = Store.get('story_own', []); return Array.isArray(l) ? l : []; };
  function ownEnd() {
    const r = lastRun; let text = r.own || '';   // das Fenster ist beim Speichern schon zu, deshalb laufend merken
    App.modal(`<h2>✍️ Wie wäre es ausgegangen?</h2><p class="muted">Schreibe deinen eigenen Schluss. Er steht dann im PDF und im Enden-Album.</p><label class="sr-only" for="st-own-in">Eigener Schluss</label><textarea id="st-own-in" class="field st-own-in" maxlength="1500" rows="6">${escapeHTML(r.own || '')}</textarea>`,
      [{ label: 'Abbrechen', esc: true }, { label: 'Speichern', cls: 'primary', fn: () => {
        const v = text.trim().slice(0, 1500); if (!v) return;
        const l = ownList().filter(x => x.id !== r.ownId); r.own = v; r.ownId = r.ownId || Date.now().toString(36); l.push({ id: r.ownId, story: r.st.id, end: r.end ? r.end.name : '', text: v, date: new Date().toISOString() }); Store.set('story_own', l.slice(-30)); Secrets.toast('<span aria-hidden="true">✍️</span><span><b>Dein Schluss ist gespeichert.</b><small>Du findest ihn im Enden-Album.</small></span>');
      } }], () => { const x = $('st-own-in'); if (x) { x.oninput = () => { text = x.value; }; x.focus(); } });
  }
  function album() {
    const p = progress(), c = counts(), own = ownList();
    App.modal(`<h2>🗂️ Enden-Album</h2><p>Du hast <b>${c.ends} von ${c.all}</b> Enden gefunden.</p>` + Stories.LIST.map(st => {
      const x = p[st.id], n = Object.keys(x.ends).length, m = own.filter(o => o.story === st.id);
      return `<details class="st-alb"${n ? '' : ''}><summary><span>${st.icon}</span> <b>${escapeHTML(st.title)}</b> <small>${n}/${st.ends.length} Enden · ${Math.round(x.seen.length / Object.keys(st.nodes).length * 100)} % der Szenen</small></summary><ul>` +
        st.ends.map(k => { const e = st.nodes[k].end, ok = x.ends[k]; return `<li class="${ok ? 'on' : ''}"><span>${ok ? e.icon : '❔'}</span><span><b>${ok ? escapeHTML(e.name) : 'Noch nicht gefunden'}</b><small>${ok ? 'gefunden am ' + new Date(ok).toLocaleDateString('de-DE') : 'Tipp: ' + escapeHTML(e.hint)}</small></span></li>`; }).join('') + '</ul>' +
        m.map(o => `<p class="st-owntext"><b>Eigener Schluss${o.end ? ' zu „' + escapeHTML(String(o.end)) + '“' : ''}:</b> ${escapeHTML(String(o.text))}</p>`).join('') + '</details>';
    }).join(''), [{ label: 'Schließen', cls: 'primary', esc: true }]);
  }
  App.onLeave('story', () => { if (s && !s.over) { s.over = true; cancelAnimationFrame(rafId); } });
  return { progress, counts, album, wayMap, cleanName, MAGIC, state: () => s };
})();
