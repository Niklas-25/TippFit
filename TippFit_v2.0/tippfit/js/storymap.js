// =====================================================================
// v3.1: WEGE UND WEGEKARTE FÜR DAS TIPP-ABENTEUER
// Merkt sich, welche Entscheidung an welcher Kreuzung schon genommen wurde, zeigt das an jedem Weg an
// und lässt dich an jeder besuchten Kreuzung wieder einsteigen, um gezielt anders abzubiegen.
// =====================================================================
const StoryMap = (() => {
  // alle Enden, die von hier aus erreichbar sind (Bedingungen zählen nicht)
  function endsFrom(st, key) {
    st._ends = st._ends || {};
    if (st._ends[key]) return st._ends[key];
    const seen = new Set([key]), todo = [key], ends = [];
    while (todo.length) { const n = st.nodes[todo.pop()]; if (n.end) ends.push(n.key); n.c.forEach(c => c.to.forEach(t => { if (!seen.has(t)) { seen.add(t); todo.push(t); } })); }
    return (st._ends[key] = ends);
  }
  // Stand eines Weges: schon genommen? wie viele Enden dahinter sind gefunden?
  // Spielstände vor 3.1 kennen nur gesehene Szenen: dort zählt ein Weg als genommen, wenn sein Ziel bekannt ist.
  function way(st, p, key, i) {
    const c = st.nodes[key].c[i], old = !p.went.some(w => w.startsWith(key + ':'));
    const ends = [...new Set(c.to.flatMap(t => endsFrom(st, t)))], got = ends.filter(e => p.ends[e]).length;
    const direct = c.to.length === 1 && st.nodes[c.to[0]].end && p.ends[c.to[0]] ? st.nodes[c.to[0]].end : null;
    return { taken: old ? p.seen.includes(key) && c.to.some(t => p.seen.includes(t)) : p.went.includes(key + ':' + i), known: c.to.every(t => p.seen.includes(t)), got, all: ends.length, direct };
  }
  function badge(w) {
    const rest = w.all - w.got, more = w.direct ? `führt zu: ${w.direct.icon} ${w.direct.name}` : !rest ? `alle ${w.all} Enden dahinter gefunden` : `dahinter noch ${rest} ${rest === 1 ? 'neues Ende' : 'neue Enden'}`;
    return w.taken ? { cls: rest ? 'done more' : 'done', text: '✓ schon gewählt', more } : { cls: 'new', text: '✨ neuer Weg', more: w.known ? 'führt in eine Szene, die du schon kennst' : rest ? more : '' };
  }
  const openWay = (c, flags) => !c.not.some(f => flags.includes(f)) && c.need.every(f => flags.includes(f));

  // Weg vom Anfang bis zu einer besuchten Kreuzung, nur über bekannte Szenen. Von mehreren Wegen gewinnt der,
  // der an der Kreuzung die meisten Türen öffnet (z. B. weil man unterwegs die Lampe mitgenommen hat).
  function path(st, seen, key) {
    const ok = new Set(seen.concat(st.start));
    for (const strict of [true, false]) {
      const done = new Set(), todo = [{ key: st.start, flags: [], steps: [] }], hits = [];
      while (todo.length && done.size < 4000) {
        const x = todo.shift(), id = x.key + '|' + x.flags.slice().sort().join(); if (done.has(id)) continue; done.add(id);
        if (x.key === key) { hits.push(x); continue; }
        st.nodes[x.key].c.forEach((c, i) => { if (strict && !openWay(c, x.flags)) return; for (const t of c.to) if (ok.has(t) && !st.nodes[t].end) todo.push({ key: t, flags: [...new Set(x.flags.concat(c.set))], steps: x.steps.concat({ key: x.key, i }) }); });
      }
      const n = h => st.nodes[key].c.filter(c => openWay(c, h.flags)).length;
      if (hits.length) return hits.reduce((a, b) => n(b) > n(a) ? b : a);
    }
    return null;
  }

  // Alle besuchten Kreuzungen in Lesereihenfolge
  function crossings(st, p) {
    const order = [], seen = new Set(), todo = [st.start];
    while (todo.length) { const k = todo.shift(); if (seen.has(k)) continue; seen.add(k); order.push(k); st.nodes[k].c.forEach(c => todo.push(...c.to)); }
    return order.filter(k => p.seen.includes(k) && !st.nodes[k].end).map(k => {
      const r = path(st, p.seen, k); if (!r) return null;
      const ways = st.nodes[k].c.map((c, i) => Object.assign({ c, i, hidden: c.not.some(f => r.flags.includes(f)), open: openWay(c, r.flags) }, way(st, p, k, i))).filter(w => !w.hidden);
      return { key: k, path: r, ways, fresh: ways.filter(w => w.open && !w.taken).length, left: ways.filter(w => w.open && w.got < w.all).length };
    }).filter(Boolean);
  }

  // Fenster mit der Karte. go(key) steigt an der Kreuzung ein, paint(canvas, key) malt das kleine Bühnenbild.
  function show(st, p, { go, paint, back, name = 'Alex' }) {
    const list = crossings(st, p), got = Object.keys(p.ends).length, open = list.reduce((a, x) => a + x.fresh, 0);
    const card = x => `<li class="sm-card${x.fresh ? ' fresh' : ''}"><canvas width="360" height="150" data-k="${x.key}" aria-hidden="true"></canvas><div class="sm-body"><p>${escapeHTML(Stories.fill(st.nodes[x.key].t, { flags: x.path.flags, name, freund: 'Mika', rnd: () => 0 }).split(/(?<=[.!?]"?) /).slice(0, 1).join(' '))}</p><ul>${
      x.ways.map(w => { const b = badge(w); return w.open ? `<li class="${b.cls}"><b>${escapeHTML(w.c.w)}</b> <small>${b.text}${b.more ? ' · ' + escapeHTML(b.more) : ''}</small></li>` : '<li class="locked"><b>🔒 Noch ein Weg</b> <small>dafür musst du vorher etwas anderes tun</small></li>'; }).join('')
    }</ul><button type="button" class="btn${x.fresh ? ' primary' : ' secondary'}" data-at="${x.key}">Hier weiter ▶<span class="sr-only"> an der Kreuzung mit den Wegen ${x.ways.filter(w => w.open).map(w => escapeHTML(w.c.w)).join(', ')}</span></button></div></li>`;
    const sorted = list.slice().sort((a, b) => (b.fresh > 0) - (a.fresh > 0) || (b.left > 0) - (a.left > 0));
    App.modal(`<h2>🗺️ Wegekarte: ${escapeHTML(st.title)}</h2><p>${list.length ? `<b>${got} von ${st.ends.length}</b> Enden gefunden, ${open ? `<b>${open}</b> ${open === 1 ? 'Weg ist' : 'Wege sind'} noch neu` : 'alle Wege an deinen Kreuzungen hast du schon genommen'}. Steig an einer Kreuzung ein und biege anders ab, ohne von vorne zu tippen.` : 'Hier erscheinen die Kreuzungen, an denen du schon warst. Tippe die Geschichte einmal an, dann geht es los.'}</p><ol class="sm-list">${sorted.map(card).join('')}</ol>`,
      [back ? { label: '← Zurück', fn: back } : null, { label: 'Schließen', cls: 'primary', esc: true }].filter(Boolean), () => {
        document.querySelectorAll('.sm-list canvas').forEach(cv => paint(cv, cv.dataset.k));
        document.querySelectorAll('.sm-list [data-at]').forEach(b => { b.onclick = () => { App.closeModal(); go(b.dataset.at); }; });
      });
  }
  return { endsFrom, way, badge, path, crossings, show, openWay };
})();
