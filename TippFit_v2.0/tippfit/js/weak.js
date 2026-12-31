// =====================================================================
// SCHWÄCHENTRAINING
// Wertet die Tasten-Datenbank (js/keystats.js) aus allen Spielen und Tests aus,
// zeigt die erkannten Schwächen verständlich an und baut daraus eine gezielte Übung.
// Kein Lernnachweis, keine Erfolge, keine Lernkurve – aber die Zeit zählt als Übungszeit,
// es gibt Münzen, und ein PDF-Protokoll zeigt, was wie lange trainiert wurde.
// =====================================================================

// Übungen einer Trainingsrunde (in sehr alten Einträgen steht dort nur Text – die werden übersprungen)
function weakList(r) { const w = r.extra && r.extra.weak; return Array.isArray(w) ? w.filter(x => x && typeof x === 'object') : []; }

const Weak = (() => {
  const $ = id => document.getElementById(id);
  const INTENSITY = [['1', '⚡ Kurz', 'ca. 3 Minuten'], ['2', '💪 Normal', 'ca. 6 Minuten'], ['3', '🔥 Intensiv', 'ca. 10 Minuten']];
  let sel = null;          // ausgewählte Schwächen (ids)
  let last = null;         // letzte Analyse

  const letters = () => Lessons.knownLetters().filter(c => /[a-zäöüß]/.test(c));   // nur Buchstaben, die man schon kennt
  const known = w => { const k = _k || (_k = new Set(letters())); return [...w.toLowerCase()].every(c => k.has(c) || _x.includes(c)); };
  let _k = null, _x = [];
  const base = c => keyFor(c).base;
  const home = c => HOME_KEYS[fingerOf(base(c))] || 'f';
  const big = c => c === ' ' ? '␣' : upperKey(c);
  const finger = c => (FINGERS[fingerOf(base(c))] || {}).dat || '';
  const rep = (x, n) => Array(n).fill(x);
  function lineOf(arr, max = 105) { let out = ''; for (const w of arr) { if ((out + ' ' + w).length > max) break; out += (out ? ' ' : '') + w; } return out; }
  function wordsWithAll(chars, n, fallbackAny = true) {
    _x = chars; const all = WORDS.filter(w => /^[a-zäöüß]+$/.test(w) && w.length <= 9 && known(w));
    let pool = all.filter(w => chars.every(c => w.includes(c)));
    if (pool.length < 5 && fallbackAny) pool = all.filter(w => chars.some(c => w.includes(c)));
    if (pool.length < 3) return null;
    return shuffle(pool.slice()).concat(shuffle(pool.slice())).slice(0, n);
  }
  function sentencesWith(chars, n) {
    const p = shuffle(SENTENCES.filter(s => known(s.replace(/[^A-Za-zÄÖÜäöüß]/g, '')) && chars.some(c => s.toLowerCase().includes(c)) && !/[0-9]/.test(s))
      .map(s => [s, chars.reduce((a, c) => a + s.toLowerCase().split(c).length - 1, 0)]).sort((a, b) => b[1] - a[1]).slice(0, 12).map(x => x[0]));
    return p.slice(0, n).join(' ');
  }

  // ---------- Übungsteile je Schwäche ----------
  function partsFor(w, f) {
    _k = null; _x = (w.keys || []).map(base);
    const out = [];
    const add = (title, text, tip) => { if (text && text.trim()) out.push({ title, text: text.trim(), tip, wid: w.id, wtitle: w.title }); };
    const ok = c => PICKABLE.includes(c);
    if (w.pairs) {
      const pairs = w.pairs.map(([e, g]) => [base(e), base(g)]).filter(([e, g]) => ok(e) && ok(g) && e !== g).slice(0, 3);
      if (!pairs.length && w.keys) return partsFor({ id: w.id, title: w.title, kind: 'errkeys', keys: w.keys }, f);
      pairs.forEach(([e, g], i) => {
        if (i >= f + 1) return;
        const he = home(e), hg = home(g);
        const drill = [...rep(he + e + he, 3), ...rep(hg + g + hg, 2), ...rep(e + g + e, 2), ...rep(g + e + g, 2), ...rep(e + e + g, 1), ...rep(he + e + e + he, 2)];
        const tips = {
          finger: `${big(e)} mit dem ${finger(e)} – ${big(g)} mit dem ${finger(g)}. Langsam, jeder Finger bleibt bei seiner Taste.`,
          row: `Gleicher Finger, andere Reihe: Nach ${big(e)} geht der Finger immer zurück auf ${big(he)}. Genau so weit greifen wie nötig.`,
          hand: `${big(e)} ist ${fingerOf(e)[0] === 'L' ? 'links' : 'rechts'}, ${big(g)} ist ${fingerOf(g)[0] === 'L' ? 'links' : 'rechts'}. Sprich leise mit: „links – rechts“.`,
          neighbor: `Ziel genau: ${big(e)} liegt neben ${big(g)}. Lieber langsam und richtig als schnell daneben.`,
          shift: `Groß: Umschalttaste mit dem kleinen Finger der anderen Hand festhalten.`
        };
        add(`Griff spüren: ${big(e)} und ${big(g)}`, lineOf(drill), tips[w.kind] || '');
        add(`Wörter mit ${big(e)} und ${big(g)}`, lineOf(wordsWithAll([e, g], 18) || []), 'Achte bei jedem Wort auf den richtigen Finger.');
      });
      if (f >= 2) add('Im Satz', sentencesWith(pairs.map(p => p[0]), f === 3 ? 2 : 1), 'Jetzt im ganzen Satz – ruhig und gleichmäßig.');
    } else if (w.kind === 'shift') {
      const caps = shuffle(WORDS.filter(w2 => /^[A-ZÄÖÜ][a-zäöüß]+$/.test(w2) && w2.length <= 8 && known(w2))).slice(0, 24);
      const left = caps.filter(x => fingerOf(base(x[0]))[0] === 'L'), right = caps.filter(x => fingerOf(base(x[0]))[0] === 'R');
      add('Großbuchstaben links', lineOf(left.length >= 4 ? left : caps), 'Buchstabe links ➜ rechte Umschalttaste (rechter kleiner Finger).');
      add('Großbuchstaben rechts', lineOf(right.length >= 4 ? right : caps), 'Buchstabe rechts ➜ linke Umschalttaste (linker kleiner Finger).');
      if (f >= 2) add('Satzanfänge und Nomen', sentencesWith([' '], f === 3 ? 3 : 2), 'Satzanfang und Nomen schreibt man groß.');
    } else if (w.kind === 'bigram') {
      const bis = (w.bigrams || []).map(b => b.toLowerCase()).filter(b => [...b].every(ok)).slice(0, 2 + f);
      bis.forEach((b, i) => {
        if (i >= f + 1) return;
        const ws = wordsWithAll([b], 14, false) || [];
        add(`Übergang ${b}`, lineOf([...rep(b, 4), ...rep(b + b[1], 2), ...rep(b[0] + b, 2), ...ws]), `Den Übergang ${b} flüssig tippen: beide Finger liegen schon bereit, bevor du anschlägst.`);
      });
      if (f >= 2) { const ws = shuffle(WORDS.filter(x => /^[a-zäöüß]+$/.test(x) && known(x) && bis.some(b => x.includes(b)))).slice(0, 16); add('Alle Übergänge gemischt', lineOf(ws)); }
    } else if (w.kind === 'space' || w.kind === 'space2') {
      const short = shuffle(WORDS.filter(x => /^[a-zäöüß]+$/.test(x) && x.length >= 2 && x.length <= 4 && known(x))).slice(0, 26);
      add('Wort fertig – dann Leertaste', lineOf(short), 'Erst das Wort ganz zu Ende tippen, dann mit dem Daumen die Leertaste. Gleichmäßiger Takt!');
      if (f >= 2) add('Längere Wörter', lineOf(shuffle(WORDS.filter(x => /^[a-zäöüß]+$/.test(x) && x.length >= 6 && x.length <= 10 && known(x))).slice(0, 14)));
      if (f >= 3) add('Im Satz', sentencesWith(['e'], 2));
    } else {
      const keys = (w.keys || []).map(base).filter(ok).slice(0, 5);
      if (!keys.length) return out;
      const lp = Lessons.makeTraining(keys).slice(0, f + 1);
      const name = w.kind === 'slow' ? 'Sicher greifen' : 'Fehler-Tasten';
      lp.forEach(p => add(`${name}: ${p.title.replace(/^.*?: /, '')}`, p.text, p.tip || (w.kind === 'slow' ? 'Nicht hetzen: Der Griff soll von allein gehen. Schau nicht auf die Finger.' : '')));
    }
    return out;
  }

  // Dauer aus dem eigenen Tempo (Mittel der letzten Runden mit freiem Tippen)
  function timeFor(a, f) {
    const v = History.all().filter(r => ['lesson', 'speed', 'weak', 'race', 'words'].includes(r.mode)).slice(-10).map(r => (r.metrics && (r.metrics.apm || r.metrics.wpm * 5)) || 0).filter(x => x > 5).sort((x, y) => x - y);
    const list = a.list.filter(w => sel && sel.includes(w.id)), apm = v.length ? v[Math.floor(v.length / 2)] : 80;
    const n = list.reduce((x, w) => x + partsFor(w, f).reduce((y, p) => y + p.text.length, 0), 0);
    return n ? `etwa ${Math.max(1, Math.round(n / apm))} min` : '';
  }

  // ---------- Bildschirm ----------
  function errColor(r) { return r === 0 ? '#9ad77b' : r > 0.12 ? '#e5484d' : r > 0.07 ? '#f5a524' : r > 0.035 ? '#f7d35c' : r > 0 ? '#9ad77b' : '#cfd6e0'; }
  function heatmap(a) {
    const rows = KB_ROWS.slice(0, 4).map(row => row.map(k => {
      if (typeof k !== 'string') return `<span class="hm-k wide" style="flex:${k.w}"></span>`;
      const e = a.keys[k] || { n: 0, err: 0 }, E = a.keys[k.toUpperCase()] || { n: 0, err: 0 };
      const n = e.n + e.err + E.n + E.err, err = e.err + E.err, r = n ? err / n : 0;
      return `<span class="hm-k" style="background:${n >= 5 ? errColor(r) : 'var(--panel-2)'}" title="${escapeHTML(k === 'ß' ? 'ß' : k.toUpperCase())}: ${Math.round(n)} Anschläge, ${Math.round(err)} Fehler">${escapeHTML(k === 'ß' ? 'ß' : k.toUpperCase())}${n >= 5 && r > 0.035 ? `<small>${Math.round(r * 100)}%</small>` : ''}</span>`;
    }).join('')).map((r, i) => `<div class="hm-row r${i}">${r}</div>`).join('');
    return `<div class="heatmap">${rows}</div><div class="hm-legend"><span><i style="background:var(--panel-2);border:1px solid var(--border)"></i>zu wenige Daten</span><span><i style="background:#9ad77b"></i>sicher</span><span><i style="background:#f7d35c"></i>ab und zu daneben</span><span><i style="background:#f5a524"></i>öfter daneben</span><span><i style="background:#e5484d"></i>oft daneben</span></div>`;
  }
  function fingerBars(a) {
    const order = ['L5', 'L4', 'L3', 'L2', 'R2', 'R3', 'R4', 'R5'];
    return `<div class="fbars">${order.map(f => {
      const o = a.fingers[f] || { n: 0, err: 0 }, n = o.n + o.err, r = n ? o.err / n : 0;
      return `<div class="fbar" title="${FINGERS[f].name}: ${Math.round(r * 1000) / 10} % Fehler bei ${Math.round(n)} Anschlägen"><div class="fb-col"><div style="height:${Math.min(100, r * 700)}%;background:${errColor(r)}"></div></div><small>${{ L5: 'L klein', L4: 'L Ring', L3: 'L Mitte', L2: 'L Zeige', R2: 'R Zeige', R3: 'R Mitte', R4: 'R Ring', R5: 'R klein' }[f]}</small><b>${n >= 10 ? (Math.round(r * 1000) / 10).toLocaleString('de-DE') + ' %' : '–'}</b></div>`;
    }).join('')}</div>`;
  }
  function trainedSummary() {
    const list = History.forMode('weak');
    const per = {};
    list.forEach(r => weakList(r).forEach(w => { per[w.title] = (per[w.title] || 0) + w.secs; }));
    const total = list.reduce((a, r) => a + (r.seconds || 0), 0);
    return { list, per, total };
  }

  function render() {
    const a = last = KeyStats.analyze();
    const box = $('weak-body');
    const ts = trainedSummary();
    const histHTML = ts.list.length ? `<div class="panel"><h3>📒 Bisher trainiert <small class="muted">${ts.list.length} Trainings · ${formatMinutes(ts.total)}</small></h3>
      <div class="weak-hist">${Object.entries(ts.per).sort((x, y) => y[1] - x[1]).map(([t, sec]) => `<span class="pill">${escapeHTML(t)}: <b>${formatMinutes(sec)}</b></span>`).join('')}</div>
      <div class="btn-row"><button class="btn ok small" id="weak-pdf">📄 Trainingsprotokoll (PDF)</button></div></div>` : '';
    if (!a.ready) {
      box.innerHTML = `<div class="panel weak-empty"><div class="big">🔍</div><h3>Noch zu wenige Daten</h3>
        <p>Die App sammelt bei jedem Spiel und Test unauffällig, welche Tasten dir schwerfallen. Für eine gute Auswertung braucht sie etwa <b>150 Anschläge</b>.</p>
        <div class="goal-bar"><div style="width:${Math.min(100, a.total / 1.5)}%"></div></div><p class="muted">${Math.round(a.total)} von 150 Anschlägen</p>
        <div class="btn-row"><button class="btn primary" data-go2="lesson-select">📘 Zu den Lektionen</button> <button class="btn secondary" data-go2="home">🎮 Zu den Spielen</button></div></div>` + histHTML;
    } else {
      if (!sel || !sel.every(id => a.list.some(w => w.id === id))) sel = a.list.slice(0, 3).map(w => w.id);
      const inten = Store.get('weak_int', '2');
      box.innerHTML = `
        <div class="weak-cols">
          <div class="panel"><h3>🗺️ Deine Fehler-Landkarte</h3><p class="muted">Aus ${Math.round(a.total).toLocaleString('de-DE')} Anschlägen in allen Spielen und Tests (neuere zählen mehr).</p>${heatmap(a)}</div>
          <div class="panel"><h3>🖐️ Fehler je Finger</h3>${fingerBars(a)}<p class="muted">Gerechnet wird mit dem Finger, der zur Taste gehört. Ob du wirklich diesen Finger nimmst, kann nur ein Mensch sehen. Lass ab und zu jemanden zuschauen.</p></div>
        </div>
        <div class="panel"><h3>🔎 Das hat die App bei dir erkannt</h3>
          ${a.list.length ? `<p class="muted">Wähle aus, woran du arbeiten willst (die wichtigsten sind schon ausgewählt).</p>
          <div class="weak-list">${a.list.map((w, i) => `<label class="weak-card ${sel.includes(w.id) ? 'on' : ''}">
            <input type="checkbox" data-w="${w.id}" ${sel.includes(w.id) ? 'checked' : ''}>
            <span class="wc-icon">${w.icon}</span><span class="wc-body"><b>${escapeHTML(w.title)}${i === 0 ? (w.mild ? ' <em>größte Auffälligkeit</em>' : ' <em>größte Baustelle</em>') : ''}</b><small>${escapeHTML(w.detail)}</small></span></label>`).join('')}</div>`
            : '<p>🎉 Keine Schwächen gefunden – stark! Trotzdem trainieren? Dann übst du deine langsamsten Tasten: <b>' + slowest(a).map(k => escapeHTML(big(k))).join(' ') + '</b></p>'}
        </div>
        <div class="panel weak-start">
          <div><h3>⏱️ Wie lange?</h3><div class="seg" id="weak-int">${INTENSITY.map(([v, l, d]) => `<button class="${v === inten ? 'sel' : ''}" data-v="${v}">${l}<small>${timeFor(a, +v) || d}</small></button>`).join('')}</div></div>
          <button class="btn primary big" id="weak-go" ${a.list.length || slowest(a).length ? '' : 'disabled'}>🎯 Training starten</button>
        </div>` + histHTML +
        `<p class="muted center"><button class="btn tiny ghost" id="weak-reset">Tasten-Daten zurücksetzen</button></p>`;
      box.querySelectorAll('[data-w]').forEach(c => c.onchange = () => {
        sel = [...box.querySelectorAll('[data-w]:checked')].map(x => x.dataset.w);
        c.closest('.weak-card').classList.toggle('on', c.checked);
        $('weak-go').disabled = !sel.length;
        box.querySelectorAll('#weak-int [data-v]').forEach(b => { b.querySelector('small').textContent = timeFor(a, +b.dataset.v) || '–'; });
      });
      box.querySelectorAll('#weak-int [data-v]').forEach(b => b.onclick = () => { Store.set('weak_int', b.dataset.v); render(); });
      $('weak-go').onclick = () => start();
      $('weak-reset').onclick = () => App.modal('<h2>Tasten-Daten zurücksetzen?</h2><p>Die Auswertung beginnt dann von vorne. Deine Runden, Münzen und das Trainingsprotokoll bleiben erhalten.</p>',
        [{ label: 'Abbrechen', esc: true }, { label: 'Zurücksetzen', cls: 'danger', fn: () => { KeyStats.reset(); sel = null; render(); } }]);
    }
    box.querySelectorAll('[data-go2]').forEach(b => b.onclick = () => App.show(b.dataset.go2));
    const pdf = $('weak-pdf'); if (pdf) pdf.onclick = () => PDF.weakLog();
  }

  // Die langsamsten Buchstaben (für alle, bei denen sonst nichts auffällt)
  const slowest = a => Object.entries(a.keys).filter(([k, e]) => /^[a-zäöüß]$/.test(k) && PICKABLE.includes(k) && e.msN >= 5).sort((x, y) => y[1].ms / y[1].msN - x[1].ms / x[1].msN).slice(0, 4).map(x => x[0]);
  function start() {
    const a = last || KeyStats.analyze();
    const f = parseInt(Store.get('weak_int', '2'), 10) || 2;
    const chosen = a.list.length ? a.list.filter(w => sel.includes(w.id)) : [{ id: 'slow', kind: 'slow', title: 'Langsamste Tasten', keys: slowest(a) }];
    let parts = [];
    chosen.forEach(w => { parts = parts.concat(partsFor(w, f)); });
    if (f === 3 && chosen.length > 1) {
      const keys = [...new Set(chosen.flatMap(w => (w.keys || []).map(base)).filter(c => /[a-zäöüß]/.test(c)))].slice(0, 6);
      const ws = keys.length ? Lessons.wordsWith(letters(), keys, 18) : null;
      if (ws) parts.push({ title: 'Zum Schluss: alles gemischt', text: lineOf(ws), tip: 'Alles zusammen – zeig, was du gelernt hast!', wid: 'mix', wtitle: 'Gemischt' });
    }
    if (!parts.length) return;
    Lessons.startCustom({
      title: '🎯 Schwächentraining', parts, back: 'weak',
      finish: res => done(res, chosen)
    });
  }

  function done(res, chosen) {
    const per = {};
    res.parts.forEach((p, i) => { if (res.partSecs[i]) { const k = p.wid; per[k] = per[k] || { id: k, title: p.wtitle, secs: 0, errors: 0 }; per[k].secs += res.partSecs[i]; per[k].errors += res.partErr[i] || 0; } });
    const weak = Object.values(per).map(x => Object.assign(x, { secs: Math.round(x.secs) }));
    const good = res.acc >= 95;
    Results.show({
      mode: 'weak', aborted: !!res.aborted,
      title: res.aborted ? 'Training beendet – die Zeit zählt trotzdem 👍' : good ? 'Stark trainiert! 💪' : 'Gut gemacht – Übung macht den Meister! 🎯',
      detail: chosen.map(w => w.title).join(', '),
      hero: `<div class="weak-res">${weak.map(w => `<div><b>${escapeHTML(w.title)}</b><small>${Results.formatDuration(w.secs)} · ${w.errors} Fehler</small></div>`).join('')}</div>`,
      stats: [['Anschläge/Min', res.apm], ['Genauigkeit', Genau.text(res.acc)], ['Fehler', res.errors], ['Zeichen', res.chars]],
      metrics: { apm: res.apm, acc: res.acc },
      extra: { keys: res.chars, weak },
      problems: Results.problemList(res.problems),
      problemsNote: 'Keine Fehler – super konzentriert! 👏',
      settings: [['Übung', 'Schwächentraining'], ['Schwerpunkte', chosen.map(w => w.title).join(', ')], ['Länge', (INTENSITY.find(x => x[0] === String(Store.get('weak_int', '2'))) || INTENSITY[1])[1]]],
      seconds: res.seconds,
      again: () => { sel = chosen.map(w => w.id); start(); },
      next: { label: '🔎 Neue Auswertung', fn: () => App.show('weak') }
    });
  }

  function init() { App.onEnter('weak', render); }
  // Kurzinfo für die Menükarte
  function teaser() {
    const a = KeyStats.analyze();
    if (!a.ready) return `Sammelt gerade Daten … (${Math.round(a.total)} / 150 Anschläge)`;
    if (!a.list.length) return 'Keine deutlichen Schwächen – stark!';
    return `${a.list.length} Schwäche${a.list.length > 1 ? 'n' : ''} erkannt: ${a.list.slice(0, 2).map(w => w.title).join(', ')}${a.list.length > 2 ? ' …' : ''}`;
  }
  return { init, render, teaser, partsFor };
})();
