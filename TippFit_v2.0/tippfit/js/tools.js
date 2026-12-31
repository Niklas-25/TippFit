// =====================================================================
// KLEINE WERKZEUGE, die überall gebraucht werden
//  • Genau: Genauigkeit mit 2 Nachkommastellen – 100 % gibt es nur ohne Fehler
//  • plainLetters: Buchstaben mit Akzent in Grundbuchstaben umwandeln (Ş → S, é → e), ä ö ü ß bleiben
//  • upperKey: groß schreiben, ohne dass aus ß ein SS wird
//  • Typeable: welche Zeichen kann man auf der deutschen Tastatur tippen?
// =====================================================================

// Welche Tastatur? 'de' Deutschland, 'at' Österreich (gleiche Tasten), 'ch' Schweiz (kein ß, andere Sonderzeichen).
// Einstellbar unter Einstellungen; ein Wechsel lädt die Seite neu.
const KEYBOARD = (() => { const k = typeof Settings !== 'undefined' ? Settings.get().keyboardLayout : 'de'; return ['de', 'at', 'ch'].includes(k) ? k : 'de'; })();
// Schweizer Tastatur: In der Schweiz schreibt man ss statt ß
const swiss = t => (KEYBOARD === 'ch' ? String(t).replace(/ß/g, 'ss').replace(/ẞ/g, 'SS') : t);

const Genau = {
  // Anteil richtig in Prozent (0–100, zwei Nachkommastellen, abgerundet)
  of(ok, total) {
    if (!(total > 0)) return 0;
    if (ok >= total) return 100;
    return Math.max(0, Math.min(99.99, Math.floor(ok / total * 10000 + 1e-6) / 100));
  },
  num: v => (Math.round(v * 100) / 100).toFixed(2).replace('.', ','),
  text(v) { return typeof v === 'number' && isFinite(v) ? Genau.num(v) + ' %' : '–'; }
};

const plainLetters = (() => {
  const SPECIAL = { 'ł': 'l', 'Ł': 'L', 'ø': 'o', 'Ø': 'O', 'æ': 'ae', 'Æ': 'Ae', 'œ': 'oe', 'Œ': 'Oe', 'ð': 'd', 'Ð': 'D', 'đ': 'd', 'Đ': 'D', 'þ': 'th', 'Þ': 'Th', 'ı': 'i', 'ẞ': 'ß', 'ħ': 'h', 'ŋ': 'n' };
  return t => String(t).normalize('NFC').replace(/[^\x00-\x7FäöüÄÖÜß]/g, c => {
    if (SPECIAL[c]) return SPECIAL[c];
    const b = c.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return b !== c && /^[A-Za-z]+$/.test(b) ? b : c;
  });
})();

const upperKey = c => (c === 'ß' ? 'ß' : String(c).toUpperCase());

const Typeable = {
  RE: /[A-Za-zÄÖÜäöüß0-9 .,;:\-_!?"'()\/\\&%$§=+*#<>^°@€\[\]{}|~µ²³]/,
  // Zeichen eines Textes, die es auf der Tastatur nicht gibt (jedes nur einmal)
  odd(t) { return [...new Set([...String(t)].filter(c => !Typeable.RE.test(c)))]; },
  // Verbundene Buchstaben auflösen, Unsichtbares löschen, zerlegte Umlaute zusammensetzen
  tidy(t) {
    return plainLetters(String(t).normalize('NFC')
      .replace(/ﬀ/g, 'ff').replace(/ﬁ/g, 'fi').replace(/ﬂ/g, 'fl').replace(/ﬃ/g, 'ffi').replace(/ﬄ/g, 'ffl').replace(/[ﬅﬆ]/g, 'st')
      .replace(/[\u00AD\u200B-\u200F\u2028-\u202E\u2060-\u2064\uFE00-\uFE0F\uFEFF]/g, '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g, ''));
  },
  // Name, Klasse: Buchstaben, Ziffern, Leerzeichen und . < > - _ (keine Emojis)
  name: (t, max = 40) => plainLetters(t).replace(/[^A-Za-zÄÖÜäöüß0-9 .<>_-]/g, '').replace(/\s+/g, ' ').slice(0, max)
};
