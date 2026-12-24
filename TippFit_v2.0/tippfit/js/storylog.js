// =====================================================================
// v3.1: GETIPPTER TEXT DER GESCHICHTEN
// Hält für jede Szene fest, was wirklich getippt wurde – mit allen Fehlern.
// Zu sehen am Ende der Runde und im Lernnachweis (PDF) als Kontrolle für die Lehrkraft.
//
// Eine Szene: { n: Nummer, w: getippte Entscheidung, k: 1 = angeklickt, z: 1 = nicht zu Ende getippt, t: [Stücke] }
// Ein Stück: 'Text' (richtig) · ['f', 'richtig', 'vorher falsch'] (verbessert) · ['w', 'getippt', 'richtig wäre'] (falsch geblieben)
// =====================================================================
const StoryLog = (() => {
  const add = (list, x) => { const l = list.length - 1; if (typeof x === 'string' && typeof list[l] === 'string') list[l] += x; else if (x !== '') list.push(x); };
  // Ansicht „im Text“: bad[i] = falsch gedrückte Tasten an dieser Stelle
  function inline(text, bad, end) {
    const out = [];
    for (let i = 0; i < end; i++) add(out, bad[i] ? ['f', text[i], bad[i]] : text[i]);
    if (bad[end]) add(out, ['w', bad[end], text[end] || '']);   // hier wurde abgebrochen
    return out;
  }
  // Ansicht „in eigener Zeile“: typed = geschriebene Wörter, miss = erste falsche Fassung eines verbesserten Worts
  function below(words, typed, miss, buf) {
    const out = [];
    typed.forEach((w, i) => { if (i) add(out, ' '); add(out, w === words[i] ? (miss[i] ? ['f', w, miss[i]] : w) : ['w', w, words[i]]); });
    if (buf) { const i = typed.length; if (i) add(out, ' '); add(out, words[i].startsWith(buf) ? buf : ['w', buf, words[i]]); }
    return out;
  }
  function counts(scenes) {
    const c = { chars: 0, fixed: 0, wrong: 0 };
    for (const s of scenes) for (const p of s.t) { c.chars += (typeof p === 'string' ? p : p[1]).length; if (p[0] === 'f' && typeof p !== 'string') c.fixed++; if (p[0] === 'w' && typeof p !== 'string') c.wrong++; }
    return c;
  }
  // aus dem Speicher oder einer Sicherungsdatei: alles prüfen
  function unpack(str) {
    let a; try { a = JSON.parse(str); } catch (e) { return null; }
    if (!Array.isArray(a)) return null;
    const S = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
    const out = a.slice(0, 80).filter(x => x && Array.isArray(x.t)).map(x => ({ n: Number.isInteger(x.n) ? x.n : 0, w: S(x.w, 60), k: x.k ? 1 : 0, z: x.z ? 1 : 0,
      t: x.t.slice(0, 3000).map(p => typeof p === 'string' ? p.slice(0, 5000) : Array.isArray(p) && (p[0] === 'f' || p[0] === 'w') ? [p[0], S(p[1], 80), S(p[2], 80)] : '').filter(p => p !== '') }));
    return out.length ? { scenes: out } : null;
  }
  const vis = t => t === ' ' ? '_' : t;   // ein einzelnes Leerzeichen sichtbar machen
  function html(scenes) {
    const c = counts(scenes), sm = (cls, over, t) => `<span class="sl ${cls}"><small aria-hidden="true">${escapeHTML(vis(over))}</small>${escapeHTML(vis(t))}<span class="sr-only"> (${cls === 'sl-f' ? 'zuerst getippt' : 'richtig wäre'}: ${escapeHTML(over === ' ' ? 'Leerzeichen' : over)}) </span></span>`;
    return `<div class="sl-legend"><span>${sm('sl-f', 'x', 'a')} verbessert (${c.fixed}): oben steht, was zuerst getippt wurde</span><span>${sm('sl-w', 'a', 'x')} falsch geblieben (${c.wrong}): oben steht, was richtig wäre</span></div><div class="sl-text">` +
      scenes.map(s => `<p><b class="sl-n">${s.n}</b> ${s.t.map(p => typeof p === 'string' ? escapeHTML(p) : sm('sl-' + p[0], p[2], p[1])).join('')}${s.z ? ' <i class="sl-stop">(hier beendet)</i>' : ''}</p>${s.w ? `<p class="sl-way">➜ ${escapeHTML(s.w)}${s.k ? ' <small>(angeklickt)</small>' : ''}</p>` : ''}`).join('') + '</div>';
  }
  return { inline, below, counts, unpack, html, vis };
})();
