// =====================================================================
// NIVEAU: Die App erkennt, wie gut jemand schon tippt, und passt die
// Einstellungen der Spiele Schritt für Schritt an (abschaltbar).
//
// Jeder beginnt auf Stufe 1. Nach jeder Runde wird geschaut: War sie deutlich
// besser als die Stufe verlangt, gibt es einen Punkt, war sie viel zu schwer,
// einen Abzug. Erst nach mehreren guten Runden geht es EINE Stufe hoch,
// nach mehreren schweren Runden eine Stufe herunter. Der Stand wird immer aus
// dem Verlauf berechnet (kein gespeicherter Wert, den man ändern könnte).
// =====================================================================
const Level = (() => {
  // Anschläge pro Minute, ab denen die Stufe passt
  const NEED = [0, 25, 50, 80, 120, 170, 230];
  const MAX = NEED.length - 1;
  const TEXT_MODES = { lesson: 1, speed: 1, race: 1, words: 1, story: 1, weak: 1, flight: 1 };   // hier bestimmt man das Tempo selbst
  const UP = 4, DOWN = -3;

  function apmOf(r) {
    const m = r.metrics || {}, x = r.extra || {};
    if (x.checkApm) return x.checkApm;
    if (r.mode === 'words' && m.wpm) return m.wpm * 5;
    if (m.apm) return m.apm;
    return x.keys && r.seconds ? x.keys / r.seconds * 60 : 0;
  }
  // Ein Schritt: st = {stage, p, n}
  function step(st, r) {
    const secs = r.seconds || 0, acc = (r.metrics || {}).acc;
    if (secs < 8 || r.mode === 'rhythm' && secs < 20) return;
    if (TEXT_MODES[r.mode]) {
      if (secs < 25) return;
      const apm = apmOf(r), next = NEED[st.stage + 1];
      if (st.stage < MAX && apm >= next && acc >= 90) st.p += apm >= (NEED[st.stage + 2] || next * 1.3) && acc >= 94 ? 2 : 1;
      else if (st.stage && (apm < NEED[st.stage] * 0.7 || acc < 80)) st.p -= 1;
      else st.p *= 0.85;
      st.n++;
    } else {
      // Spiele mit festem Tempo: sofort verloren = zu schwer, lange und genau durchgehalten = zu leicht
      const x = r.extra || {};
      if (secs < 40 && !x.easy) st.p -= 1;
      else if (secs >= 150 && acc >= 92) st.p += 0.5;
      else st.p *= 0.95;
      st.n++;
    }
    if (st.p >= UP && st.n >= 2 && st.stage < MAX) { st.stage++; st.p = 0; st.n = 0; }
    else if (st.p <= DOWN) { if (st.stage) st.stage--; st.p = 0; st.n = 0; }
  }
  function replay(list) { const st = { stage: 0, p: 0, n: 0 }; for (const r of list) if (r && r.metrics) step(st, r); return st; }
  const stage = () => History.memo('level', l => replay(l)).stage;
  const on = () => Settings.get().autoLevel !== 'off';

  // Klasse 1 bis 4 (oder in den Einstellungen gewählt): einfachere Texte und aufgeräumte Spielmenüs
  function kid() {
    const k = Settings.get().kids;
    if (k === 'on' || k === 'off') return k === 'on';
    const m = /^\s*(?:klasse\s*)?(\d{1,2})/i.exec(App.playerClass());
    return !!m && +m[1] >= 1 && +m[1] <= 4;
  }

  // Bis zu welcher Lektion kennt jemand alle Tasten? (Index für die Vorlage „Lektion 1 – …“)
  function knownLesson() {
    const p = Lessons.progress(), all = LEVELS.findIndex(l => l.id === 'w04') - 1;
    if (stage() >= 4) return all;      // tippt ganze Texte flüssig: kennt alle Buchstaben
    let last = 0;
    for (let i = 0; i <= all; i++) {
      const l = LEVELS[i], ok = p[l.id] && p[l.id].stars >= 2;
      if (l.type === 'keys') { if (!ok) break; last = i; }
    }
    return last;
  }

  // ---------- Einstellungen der Spiele je Stufe ----------
  const row = (...v) => v;
  const TABLE = {
    balloon:  { speed: row('snail', 'veryslow', 'veryslow', 'slow', 'medium', 'medium', 'fast'), lives: row('inf', '5', '5', '5', '5', '4', '3'), finger: row(1, 1, 1, 1, 0, 0, 0), kb: row(1, 1, 1, 1, 1, 0, 0) },
    reaction: { speed: row('snail', 'veryslow', 'slow', 'slow', 'medium', 'fast', 'fast'), lives: row('inf', '5', '5', '5', '5', '4', '3'), finger: row(1, 1, 1, 1, 0, 0, 0), kb: row(1, 1, 1, 1, 1, 0, 0) },
    rhythm:   { speed: row('veryslow', 'veryslow', 'slow', 'slow', 'medium', 'medium', 'fast'), lives: row('inf', '5', '5', '5', '5', '4', '3'), finger: row(1, 1, 1, 0, 0, 0, 0) },
    orbit:    { diff: row('easy', 'easy', 'normal', 'normal', 'normal', 'normal', 'normal') },
    race:     { rival: row('snail', 'veryslow', 'slow', 'medium', 'fast', 'fast', 'ghost'), penalty: row('0', '0.5', '1', '1', '1', '1', '2'), finger: row(1, 1, 1, 1, 0, 0, 0), kb: row(1, 1, 1, 1, 1, 0, 0) },
    flight:   { feel: row('still', 'still', 'leicht', 'leicht', 'normal', 'normal', 'sturm'), finger: row(1, 1, 1, 1, 0, 0, 0), kb: row(1, 1, 1, 1, 1, 0, 0) },
    words:    { length: row('short', 'short', 'mix', 'mix', 'mix', 'long', 'hard'), finger: row(1, 1, 1, 1, 0, 0, 0), kb: row(1, 1, 1, 1, 1, 0, 0) },
    story:    { finger: row(1, 1, 1, 1, 0, 0, 0), kb: row(1, 1, 1, 1, 1, 0, 0) },
    lesson:   { hands: row(1, 1, 1, 0, 0, 0, 0), finger: row(1, 1, 1, 1, 1, 0, 0), kb: row(1, 1, 1, 1, 1, 1, 0) }
  };
  const KEY_GAMES = { balloon: 1, reaction: 1, words: 1 };

  // Werte dieser Stufe für ein Spiel (nur Optionen, die es dort wirklich gibt)
  function values(id, st = stage()) {
    const t = TABLE[id], out = {};
    if (!t) return out;
    for (const k in t) out[k] = t[k][st] === 1 ? true : t[k][st] === 0 ? false : t[k][st];
    if (kid() && (id === 'race' || id === 'flight')) { out.capitals = false; out.texts = 'kids'; }
    if (kid() && id === 'story') out.capitals = false;
    return out;
  }
  const sig = id => stage() + (KEY_GAMES[id] ? '/' + knownLesson() : '') + (kid() ? 'k' : '');

  // Beim Öffnen eines Spiels: Einstellungen anpassen, wenn sich das Niveau geändert hat.
  // Gibt {dir, stage, changes:[…]} zurück oder null. fresh = noch nie geöffnet
  function apply(id, state, defs, setKeys, fresh) {
    if (!on() || !TABLE[id]) return null;
    const now = sig(id), was = state.lv;
    if (was === now) return null;
    const old = was === undefined ? null : parseInt(was, 10), v = values(id), changes = [];
    for (const d of defs) {
      if (!(d.id in v) || String(state[d.id]) === String(v[d.id])) continue;
      if (d.choices && !d.choices.some(c => String(c[0]) === String(v[d.id]))) continue;
      // nur die Tasten haben sich geändert: Tempo und Herzen bleiben, wie sie sind
      if (old !== null && old === stage() && was.endsWith('k') === now.endsWith('k')) continue;
      state[d.id] = v[d.id];
      const c = d.choices && d.choices.find(x => String(x[0]) === String(v[d.id]));
      changes.push(`${d.short || d.label.replace(/\s*\(.*\)$/, '')}: ${c ? c[1] : v[d.id] ? 'an' : 'aus'}`);
    }
    if (KEY_GAMES[id] && (fresh || /^upto-/.test(state.preset || ''))) {
      const p = 'upto-' + Math.max(id === 'reaction' ? 1 : 0, knownLesson());
      if (state.preset !== p) { setKeys(p); changes.push('Tasten: ' + [...state.keys].join(' ')); }
    }
    state.lv = now;
    return { dir: old === null || old === stage() ? 0 : stage() > old ? 1 : -1, stage: stage(), changes, fresh };
  }
  const label = (s = stage()) => `Stufe ${s + 1} von ${MAX + 1}`;
  function banner(r) {
    if (!r || !r.changes.length) return '';
    const head = r.fresh && !r.stage ? '🌱 Für den Anfang ganz leicht eingestellt' : r.dir > 0 ? '🎚️ Du bist besser geworden! Die Einstellungen sind jetzt etwas schwerer'
      : r.dir < 0 ? '🎚️ Etwas leichter eingestellt, damit es wieder gut klappt' : '🎚️ An dein Niveau angepasst';
    return `<b>${head}</b> <span class="muted">(${label(r.stage)})</span><br><small>${r.changes.map(escapeHTML).join(' · ')}. Du kannst alles ändern. Ganz ausschalten: ⚙️ Einstellungen → Lernen.</small>`;
  }
  // Nach einer Runde: Hat sich die Stufe geändert? (für den Hinweis auf der Ergebnisseite)
  let before = null;
  const remember = () => { before = stage(); };
  function changed() {
    if (before === null || !on()) return '';
    const now = stage(), d = now - before; before = null;
    if (!d) return '';
    return d > 0 ? `🎚️ <b>Neue Stufe: ${now + 1} von ${MAX + 1}!</b> Du bist besser geworden. Beim nächsten Öffnen werden die Spiele ein kleines bisschen schwerer.`
      : `🎚️ Die Spiele werden beim nächsten Öffnen etwas leichter eingestellt (${label(now)}), damit es wieder gut klappt.`;
  }
  return { stage, on, kid, values, apply, banner, label, knownLesson, remember, changed, replay, MAX, NEED };
})();
