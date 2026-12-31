// Schweizer Tastatur: In allen Wörtern und Texten steht ss statt ß (die Taste gibt es dort nicht).
if (KEYBOARD === 'ch') {
  const arr = (a, f) => { for (let i = 0; i < a.length; i++) a[i] = f(a[i]); };
  arr(WORDS, swiss); arr(SENTENCES, swiss);
  TEXTS.forEach(t => { t.text = swiss(t.text); if (t.parts) t.parts = t.parts.map(swiss); });
  if (typeof RACE_TEXTS !== 'undefined') RACE_TEXTS.forEach(r => { r[2] = swiss(r[2]); });
  // Geschichten: alle Texte in den Szenen und Kreuzungen
  const deep = o => { for (const k in o) { if (typeof o[k] === 'string') o[k] = swiss(o[k]); else if (o[k] && typeof o[k] === 'object') deep(o[k]); } };
  if (typeof Stories !== 'undefined') deep(Stories.LIST);
}
