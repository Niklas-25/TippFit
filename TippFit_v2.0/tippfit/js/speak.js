// =====================================================================
// VORLESEN mit der Stimme des Computers (ohne Internet, nur auf Wunsch).
// Damit keine Wörter verschluckt werden:
//  • Es wird immer nur EIN kurzes Stück gesprochen, das nächste wartet, bis es zu Ende ist.
//  • Nach dem Abbrechen braucht der Browser eine kleine Pause, sonst fehlt der Anfang.
//  • Das gesprochene Stück bleibt gemerkt (manche Browser brechen sonst mitten im Wort ab).
// =====================================================================
const Speak = (() => {
  const ok = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  let queue = [], now = null, timer = null, voice = null;
  function pickVoice() {
    if (!ok) return null;
    const v = speechSynthesis.getVoices().filter(x => /^de\b|^de[-_]/i.test(x.lang));
    voice = v.find(x => x.localService) || v[0] || null;
    return voice;
  }
  if (ok) { pickVoice(); try { speechSynthesis.addEventListener('voiceschanged', pickVoice); } catch (e) {} }
  // langsam für Anfänger, normal für Geübte
  const rate = () => (typeof Level !== 'undefined' && (Level.kid() || Level.stage() < 2) ? 0.75 : 0.95);
  function next() {
    if (now || !queue.length) return;
    const j = queue.shift();
    const u = new SpeechSynthesisUtterance(j.text);
    u.lang = 'de-DE'; u.rate = j.rate || rate(); u.volume = 1;
    if (voice || pickVoice()) u.voice = voice;
    now = u;
    const done = () => { if (now !== u) return; clearTimeout(timer); now = null; if (j.then) j.then(); setTimeout(next, 60); };
    u.onend = done; u.onerror = done;
    // Notbremse, falls der Browser das Ende nie meldet
    timer = setTimeout(done, 4000 + j.text.length * 220);
    try { speechSynthesis.resume(); speechSynthesis.speak(u); } catch (e) { done(); }
  }
  // Text in kurze Stücke teilen (Satzende, Komma)
  const pieces = t => (String(t).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().match(/[^.!?:;,]+[.!?:;,]*/g) || []).map(x => x.trim()).filter(x => /[\p{L}\p{N}]/u.test(x));
  function stop() { queue = []; clearTimeout(timer); now = null; if (ok) try { speechSynthesis.cancel(); } catch (e) {} }
  // replace: das Bisherige abbrechen und sofort Neues sagen
  function say(text, o = {}) {
    if (!ok) return false;
    const list = o.whole ? [String(text)] : pieces(text);
    if (!list.length) return false;
    const busy = now || speechSynthesis.speaking || speechSynthesis.pending;
    if (o.replace !== false && busy) { stop(); }
    queue.push(...list.map((t, i) => ({ text: t, rate: o.rate, then: i === list.length - 1 ? o.then : null })));
    if (o.replace !== false && busy) setTimeout(next, 130); else next();
    return true;
  }
  const NAMES = { ' ': 'Leertaste', ',': 'Komma', '.': 'Punkt', '-': 'Bindestrich', ';': 'Strichpunkt', ':': 'Doppelpunkt', '!': 'Ausrufezeichen', '?': 'Fragezeichen', 'ß': 'scharfes S', '@': 'at', '_': 'Unterstrich', '/': 'Schrägstrich', '+': 'plus', '=': 'gleich', '*': 'mal', '%': 'Prozent', '€': 'Euro', '"': 'Anführungszeichen', "'": 'Apostroph', '(': 'Klammer auf', ')': 'Klammer zu', 'y': 'Ypsilon' };
  const letter = c => NAMES[c] || (c !== c.toLowerCase() ? 'großes ' + c : c);
  window.addEventListener('pagehide', stop);
  return { ok, say, stop, letter, busy: () => !!now || queue.length > 0 };
})();
