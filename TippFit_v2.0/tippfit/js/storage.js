// =====================================================================
// SPEICHERN (nur im Browser dieses Rechners, nichts geht ins Internet)
//  - Einstellungen, Name
//  - Verlauf aller Runden -> daraus persönliche Rekorde und Lernkurve
//  - Sichern/Laden als Datei, um den Fortschritt mitzunehmen
// =====================================================================

// v20: Vorschau-Modus (Shop zeigt die App in einem kleinen, gesperrten Fenster: index.html?preview&theme=…&screen=…).
// Dort wird NICHTS gespeichert – Änderungen landen nur im Arbeitsspeicher dieses Fensters.
const PREVIEW = (() => {
  try {
    const q = new URLSearchParams(location.search);
    return q.has('preview') ? { theme: q.get('theme') || '', screen: q.get('screen') || 'home', game: q.get('game') || 'balloon' } : null;
  } catch (e) { return null; }
})();
const PREVIEW_MEM = new Map();

// Darf diese Seite überhaupt speichern? (Cookies/Website-Daten gesperrt → nur im Arbeitsspeicher weiterarbeiten)
const STORE_BLOCKED = (() => {
  if (PREVIEW) return false;
  try {
    const L = window.localStorage; if (!L) return true;
    try { L.setItem('tippfit_probe', '1'); L.removeItem('tippfit_probe'); return false; }
    catch (e) { return L.length === 0; }   // leer und trotzdem nicht beschreibbar = gesperrt; sonst ist er nur voll
  } catch (e) { return true; }
})();

const Store = {
  mem: PREVIEW || STORE_BLOCKED ? PREVIEW_MEM : null,
  blocked: STORE_BLOCKED,
  raw(key) { try { return localStorage.getItem('tippfit_' + key); } catch (e) { return null; } },
  // fallback bestimmt auch die Art: Steht statt einer Liste oder eines Objekts etwas anderes im Speicher, ist der
  // Eintrag kaputt. Er wird dann einmal als Kopie („kaputt_…“) aufgehoben und der Ersatzwert benutzt.
  get(key, fallback) {
    let v = null;
    if (Store.mem && Store.mem.has(key)) { try { v = JSON.parse(Store.mem.get(key)); } catch (e) { v = null; } }
    else if (!Store.blocked) {
      const t = Store.raw(key);
      if (t === null) return fallback;
      try { v = JSON.parse(t); } catch (e) { Store.broken(key, t); return fallback; }
      if (v === null) return fallback;
      if (Array.isArray(fallback) ? !Array.isArray(v) : fallback && typeof fallback === 'object' && (typeof v !== 'object' || Array.isArray(v))) { Store.broken(key, t); return fallback; }
      return v;
    }
    return v === null || v === undefined ? fallback : v;
  },
  broken(key, text) {
    if (Store.mem || Store.raw('kaputt_' + key) !== null) return;
    try { localStorage.setItem('tippfit_kaputt_' + key, text); } catch (e) { /* kein Platz für die Kopie */ }
  },
  // Emojis und andere besondere Zeichen umschreiben (\uXXXX): Sonst braucht der ganze Text in manchen Browsern doppelt so viel Platz
  text: v => JSON.stringify(v).replace(/[\u0100-\uffff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')),
  // Schreibt ohne Rückfragen. false = passt nicht hinein
  write(key, value) {
    if (key === 'history' || key === 'historyArchive') History.forget();
    if (Store.mem) { Store.mem.set(key, JSON.stringify(value)); return true; }
    try { localStorage.setItem('tippfit_' + key, Store.text(value)); return true; } catch (e) { return false; }
  },
  // Gibt true zurück, wenn gespeichert wurde. Ist der Speicher voll, werden zuerst alte Runden platzsparender
  // abgelegt und es wird noch einmal versucht. Hilft das nicht, meldet Store.onFail das Problem.
  // Während einer Anleitung wird nichts gespeichert (siehe js/tour.js)
  frozen: null,
  set(key, value) {
    if (Store.frozen && Store.frozen(key)) return true;
    if (Store.write(key, value)) return true;
    if (typeof History !== 'undefined' && key !== 'history' && key !== 'historyArchive' && History.makeRoom() && Store.write(key, value)) return true;
    Store.full = true;
    if (typeof Store.onFail === 'function') { try { Store.onFail(key); } catch (x) {} }
    return false;
  },
  remove(key) {
    if (Store.frozen && Store.frozen(key)) return;
    if (key === 'history' || key === 'historyArchive') History.forget();
    if (Store.mem) { Store.mem.set(key, 'null'); return; }
    try { localStorage.removeItem('tippfit_' + key); } catch (e) {}
  },
  // Alle TippFit-Einträge (für Rücksicherung vor dem Einspielen und fürs Abmelden)
  keys() {
    if (Store.mem) return [...Store.mem.keys()];
    const out = [];
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('tippfit_')) out.push(k.slice(8)); } } catch (e) {}
    return out;
  },
  snapshot() { const o = {}; Store.keys().forEach(k => { o[k] = Store.mem ? Store.mem.get(k) : Store.raw(k); }); return o; },
  restore(snap) {
    Store.keys().forEach(k => { if (!(k in snap)) Store.remove(k); });
    let ok = true;
    if (Store.mem) for (const k in snap) Store.mem.set(k, snap[k]);
    else {
      for (const k of ['history', 'historyArchive']) try { localStorage.removeItem('tippfit_' + k); } catch (e) {}   // erst Platz schaffen
      for (const k in snap) try { localStorage.setItem('tippfit_' + k, snap[k]); } catch (e) { ok = false; }
    }
    History.forget();
    return ok;
  },
  onFail: null, full: false
};

// ---------- Einstellungen ----------
const Settings = {
  defaults: { theme: 'system', music: 50, sfx: 70, sfxPack: 'classic', latency: 0, dailyGoal: 20, bgm: 'off', motion: 'on', perf: 'off', perfDetail: 50, perfFps: 30, bgInGame: 'off', liveSky: 'off', beatEngine: 'quasar53', beatEngineOrbit: 'quasar53', syncSong: 0, kids: 'auto', clickGuard: 400, autoLevel: 'on', keyboardLayout: 'de', maxTempo: 'open', readAid: 'off', announce: 'sr' },
  // Animationen im Menü: 'on' (Standard), 'off' oder 'system' (wie „Bewegung reduzieren“ im Betriebssystem)
  motionOff() { const m = this.get().motion; return m === 'off' || (m === 'system' && matchMedia('(prefers-reduced-motion: reduce)').matches); },
  get() {
    const st = Store.get('settings', {});
    // ab Version 13 ist die Hintergrundmusik zuerst aus (einmalig auch für bestehende Konten)
    if (st.bgm && !st.bgmV13) { st.bgm = 'off'; st.bgmV13 = true; Store.set('settings', st); }
    // v2.6: Die neue Takt-Erkennung 🌀 Quasar 5.1 wird einmalig Standard (statt Nova 4.2)
    if (!st.engV26) { if (!st.beatEngine || st.beatEngine === 'nova42') st.beatEngine = 'quasar53'; if (!st.beatEngineOrbit || st.beatEngineOrbit === 'nova42') st.beatEngineOrbit = 'quasar53'; st.engV26 = true; Store.set('settings', st); }
    // v2.7: Quasar 5.1 und 5.2 KI wurden zu 🌀 Quasar 5.3 (überarbeitet, ohne KI)
    for (const k of ['beatEngine', 'beatEngineOrbit']) if (st[k] === 'quasar51' || st[k] === 'quasar52') { st[k] = 'quasar53'; Store.set('settings', st); }
    const out = Object.assign({}, this.defaults, st);
    if (PREVIEW) Object.assign(out, { music: 0, sfx: 0, bgm: 'off' }, PREVIEW.theme ? { theme: PREVIEW.theme } : {});
    return out;
  },
  set(part) { Store.set('settings', Object.assign(this.get(), part, 'bgm' in part ? { bgmV13: true } : {})); },
  applyTheme() {
    let t = this.get().theme;
    if (!THEMES.some(x => x[0] === t)) t = 'system';
    // freischaltbare Designs nur, wenn sie freigeschaltet sind
    if (!(PREVIEW && PREVIEW.theme)) {
      if (typeof Achievements !== 'undefined' && !Achievements.isUnlocked('theme', t)) t = 'system';
      if (typeof Shop !== 'undefined' && !Shop.ownsRef('theme', t)) t = 'system';
    }
    if (t === 'system') t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    const root = document.documentElement, mo = this.motionOff() ? 'off' : 'on';
    const same = root.dataset.theme === t && root.dataset.fxTheme === t && !!root.dataset.motion && root.dataset.motion !== mo;
    root.dataset.theme = t;
    root.dataset.motion = mo;
    if (typeof Readable !== 'undefined') Readable.apply();   // Schriftfarben passend zum Design
    // v2.0: Nur „Animation an/aus“ geändert → Bild NICHT neu aufbauen (kein harter Schnitt):
    // die Hintergrund-Engine friert das aktuelle Bild ein, CSS-Animationen pausieren und Störendes blendet weich aus.
    if (same) return;
    root.dataset.fxTheme = t;
    if (typeof ThemeFX !== 'undefined') ThemeFX.apply(t);
  }
};

// ---------- Designs (Farbschemata) ----------
// [id, Name, dunkel?] – dunkle Designs: die Spiele zeichnen dann helle Schrift.
// Neue Designs nur hier eintragen (Einstellungen, Shop-Vorschau und Spiele lesen diese Liste).
const THEMES = [
  ['system', '🖥️ Wie das System'], ['light', '☀️ Hell'], ['dark', '🌙 Dunkel', true],
  ['nature', '🌿 Natur'], ['ocean', '🌊 Ozean'], ['wald', '🌲 Wald'], ['candy', '🍭 Süßigkeitenland'], ['bronze', '🥉 Bronze'],
  ['vulkan', '🌋 Vulkan-Glut', true], ['neon', '💜 Neon', true], ['silver', '🥈 Silber'], ['gold', '🥇 Gold'],
  ['sakura', '🌸 Kirschblüte'], ['desert', '🏜️ Wüste'], ['galaxy', '🌌 Galaxie', true], ['aurora', '🌠 Polarlicht', true], ['arcade', '🕹️ Retro-Arcade', true], ['rainbow', '🌈 Regenbogen'],
  ['chalk', '🟩 Schultafel', true], ['autumn', '🍂 Herbststurm'], ['gameboy', '👾 8-Bit'], ['comic', '💥 Comic'], ['terminal', '💻 Hacker-Terminal', true], ['biotech', '🧬 Cyber-Dschungel', true],
  ['paper', '📄 Papierkunst'], ['fireice', '🔥 Feuer & Eis'], ['cyber', '🌃 Cyberpunk', true], ['synthwave', '🌅 Synthwave', true],
  ['storm', '⛈️ Gewitter', true], ['winter', '❄️ Wintersturm', true], ['icepalace', '🧊 Eispalast'], ['lab', '🧪 Labor', true], ['deepsea', '🪼 Tiefsee', true], ['ghost', '👻 Geisterschloss', true], ['steampunk', '⚙️ Steampunk', true], ['lava', '☄️ Lava-Ausbruch', true],
  ['knights', '🏰 Ritterburg'], ['blackhole', '🕳️ Schwarzes Loch', true], ['dino', '🦖 Dino-Zeit'], ['citynight', '🌆 Stadt bei Nacht', true], ['jprain', '⛩️ Japanischer Regen', true],
  ['honey', '🐝 Bienengarten'], ['library', '📚 Bibliothek', true], ['pixelspace', '👾 Pixel-Weltraum', true], ['atlantis', '🔱 Atlantis', true], ['fluid', '💧 Magic Fluid', true], ['solar', '🪐 Sonnensystem (3D)', true], ['daylight', '🌤️ Tageszeit (live)']
];
const DARK_THEMES = THEMES.filter(t => t[2]).map(t => t[0]);

// ---------- Welche Werte gibt es pro Modus? ----------
// better: 'high' = mehr ist besser, 'low' = weniger ist besser
// max: größter möglicher Wert (Prüfung beim Einspielen einer Sicherungsdatei)
// screen / the: Bildschirm des Spiels und wie es im Satz heißt („Möchtest du … verlassen?“)
const MODES = {
  lesson:   { label: 'Lektionen',      icon: '📘', main: 'apm', screen: 'lesson', the: 'die Lektion',
              metrics: { apm: { label: 'Anschläge/Min', better: 'high' }, acc: { label: 'Genauigkeit', unit: ' %', better: 'high' } } },
  balloon:  { label: 'Ballon-Spiel',   icon: '🎈', main: 'score', screen: 'balloon', the: 'das Ballon-Spiel',
              metrics: { score: { label: 'Punkte', better: 'high' }, apm: { label: 'Anschläge/Min', better: 'high' }, acc: { label: 'Genauigkeit', unit: ' %', better: 'high' } } },
  reaction: { label: 'Blitz-Reaktion', icon: '⚡', main: 'reaction', screen: 'reaction', the: 'die Blitz-Reaktion',
              metrics: { reaction: { label: 'Ø Reaktionszeit', unit: ' ms', better: 'low' }, acc: { label: 'Genauigkeit', unit: ' %', better: 'high' } } },
  reactwords: { label: 'Blitz-Wörter', icon: '⚡', main: 'score',
              metrics: { score: { label: 'Punkte', better: 'high' }, level: { label: 'Level', better: 'high' }, apm: { label: 'Anschläge/Min', better: 'high' }, acc: { label: 'Genauigkeit', unit: ' %', better: 'high' } } },
  rhythm:   { label: 'Takt-Tasten',    icon: '🎵', main: 'score', screen: 'rhythm', the: 'Takt-Tasten',
              metrics: { score: { label: 'Punkte', better: 'high' }, hitRate: { label: 'Treffer', unit: ' %', better: 'high' } } },
  race:     { label: 'Tipp-Rennen',    icon: '🏎️', main: 'level', screen: 'race', the: 'das Tipp-Rennen',
              metrics: { level: { label: 'Level', better: 'high' }, apm: { label: 'Anschläge/Min', better: 'high' }, acc: { label: 'Genauigkeit', unit: ' %', better: 'high' } } },
  speed:    { label: 'Tempo-Test',     icon: '⏱️', main: 'apm', screen: 'speed', the: 'den Tempo-Test',
              metrics: { apm: { label: 'Anschläge/Min', better: 'high' }, acc: { label: 'Genauigkeit', unit: ' %', better: 'high' } } },
  weak:     { label: 'Schwächentraining', icon: '🎯', main: 'apm', hidden: true,
              metrics: { apm: { label: 'Anschläge/Min', better: 'high' }, acc: { label: 'Genauigkeit', unit: ' %', better: 'high' } } },
  orbit:    { label: 'Planeten-Tanz',  icon: '🪐', main: 'score', screen: 'orbit', the: 'den Planeten-Tanz',
              metrics: { score: { label: 'Punkte', better: 'high' }, acc: { label: 'Treffer', unit: ' %', better: 'high' }, level: { label: 'Level', better: 'high' } } },
  words:    { label: 'Wort-Sprint',    icon: '🔤', main: 'wpm', screen: 'words', the: 'den Wort-Sprint',
              metrics: { wpm: { label: 'Wörter/Min', better: 'high' }, apm: { label: 'Anschläge/Min', better: 'high' }, acc: { label: 'Genauigkeit', unit: ' %', better: 'high' } } },
  // v3.0
  flight:   { label: 'Papierflieger',  icon: '✈️', main: 'dist', screen: 'flight', the: 'den Papierflieger',
              metrics: { dist: { label: 'Strecke', unit: ' m', better: 'high' }, apm: { label: 'Anschläge/Min', better: 'high' }, acc: { label: 'Genauigkeit', unit: ' %', better: 'high' } } },
  story:    { label: 'Tipp-Abenteuer', icon: '📖', main: 'apm', screen: 'story', the: 'das Tipp-Abenteuer',
              metrics: { apm: { label: 'Anschläge/Min', better: 'high' }, acc: { label: 'Genauigkeit', unit: ' %', better: 'high' } } }
};
// Grenzen je Messwert: was ein Mensch überhaupt schaffen kann (Weltrekord ≈ 1000 Anschläge/Min)
const METRIC_LIMITS = { acc: 100, hitRate: 100, apm: 1500, wpm: 300, reaction: 60000, score: 1e12, level: 100000, dist: 1e6 };
// Messwert als Text: Prozente immer mit 2 Nachkommastellen, große Zahlen mit Punkt
function metricText(mode, key, v) {
  if (typeof v !== 'number' || !isFinite(v)) return '–';
  const d = MODES[mode].metrics[key] || {};
  return d.unit === ' %' ? Genau.text(v) : v.toLocaleString('de-DE') + (d.unit || '');
}
// Zählt eine Runde für Bestwerte? (nicht: ohne Wertung, oder leicht eingestellt mit unendlich vielen Herzen)
const fairRound = s => !(s.extra && (s.extra.noScore || s.extra.easy));
const GAME_SCREENS = Object.values(MODES).filter(m => m.screen).map(m => m.screen);

// ---------- Prüfen von Daten aus einer Sicherungsdatei ----------
const Sanitize = (() => {
  const BAD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
  const num = (v, lo, hi) => typeof v === 'number' && isFinite(v) && v >= lo && v <= hi;
  const str = (v, max) => typeof v === 'string' ? v.slice(0, max) : '';
  // Nur einfache JSON-Werte (Zahl, Text, Ja/Nein, Listen, Objekte) – begrenzt in Länge und Tiefe
  function plain(v, depth = 0) {
    if (v === null || typeof v === 'boolean') return v;
    if (typeof v === 'number') return isFinite(v) ? v : undefined;
    if (typeof v === 'string') return v.slice(0, 20000);
    if (depth > 5 || typeof v !== 'object') return undefined;
    if (Array.isArray(v)) return v.slice(0, 5000).map(x => plain(x, depth + 1)).filter(x => x !== undefined);
    const o = {};
    for (const k of Object.keys(v).slice(0, 5000)) {
      if (BAD_KEYS.has(k)) continue;
      const x = plain(v[k], depth + 1);
      if (x !== undefined) o[k] = x;
    }
    return o;
  }
  const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
  const validDate = v => { const t = typeof v === 'string' ? Date.parse(v) : NaN; return isFinite(t) && t > Date.UTC(2015, 0, 1) && t < Date.now() + 864e5; };

  // Eine Runde prüfen. Gibt eine bereinigte Kopie zurück oder null (Runde wird nicht übernommen).
  function round(s) {
    if (!obj(s) || !Object.prototype.hasOwnProperty.call(MODES, s.mode)) return null;
    if (!validDate(s.date)) return null;
    if (!num(s.seconds, 0, 6 * 3600)) return null;
    const m = obj(s.metrics);
    if (!m) return null;
    const metrics = {};
    for (const k in MODES[s.mode].metrics) {
      if (m[k] === undefined || m[k] === null) continue;
      if (!num(m[k], 0, METRIC_LIMITS[k] || 1e8)) return null;
      metrics[k] = m[k];
    }
    const extra = plain(obj(s.extra) || {});
    for (const k of ['keys', 'hits', 'level', 'wins', 'perfect', 'words', 'remaining', 'gold', 'zones', 'streak', 'self']) {
      if (extra[k] !== undefined && !num(extra[k], 0, 1e7)) return null;
    }
    // Nicht mehr Anschläge, als in dieser Zeit möglich sind (über 1000 Anschläge pro Minute schafft niemand)
    const maxKeys = s.seconds * 17 + 20;
    if ((extra.keys || 0) > maxKeys || (extra.hits || 0) > maxKeys) return null;
    if ((metrics.apm || 0) > 0 && s.seconds >= 10 && extra.keys !== undefined && metrics.apm > (extra.keys / s.seconds) * 60 * 3 + 60) return null;
    const out = {
      id: typeof s.id === 'string' && /^[\w.-]{1,40}$/.test(s.id) ? s.id : 'imp-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      mode: s.mode, title: str(s.title, 120), detail: str(s.detail, 200), name: str(s.name, 60), klasse: str(s.klasse, 30),
      date: new Date(Date.parse(s.date)).toISOString(), seconds: s.seconds, metrics,
      stats: Array.isArray(s.stats) ? plain(s.stats) : [], settings: Array.isArray(s.settings) ? plain(s.settings) : [],
      problems: Array.isArray(s.problems) ? plain(s.problems) : [], extra,
      newRecords: Array.isArray(s.newRecords) ? s.newRecords.filter(k => typeof k === 'string' && Object.prototype.hasOwnProperty.call(MODES[s.mode].metrics, k)) : []
    };
    if (s.stars !== undefined && s.stars !== null) { if (!Number.isInteger(s.stars) || s.stars < 0 || s.stars > 3) return null; out.stars = s.stars; }
    if (s.archived) out.archived = true;
    if (s.unverified) out.unverified = true;
    return out;
  }

  // Objekt {schlüssel: Datum} – nur erlaubte Schlüssel und echte Datumswerte
  function dates(v, allowed) {
    const o = {}, src = obj(v) || {};
    for (const k in src) if (!BAD_KEYS.has(k) && allowed(k) && validDate(src[k])) o[k] = src[k];
    return o;
  }

  // Flaches Objekt: nur Zahlen, Ja/Nein und kurze Texte ohne HTML-Zeichen
  function flat(v) {
    const o = {}, src = obj(v) || {};
    for (const k of Object.keys(src).slice(0, 200)) { const x = src[k]; if (/^[\w-]{1,40}$/.test(k) && !BAD_KEYS.has(k) && (typeof x === 'boolean' || num(x, -1e9, 1e9) || (typeof x === 'string' && x.length <= 100 && !/[<>&"']/.test(x)))) o[k] = x; }
    return o;
  }
  // Einstellungen: wie plain, aber Texte mit HTML-Zeichen fallen weg
  function safe(v) {
    const f = x => {
      if (typeof x === 'string') return x.length > 1 && /[<>&"]/.test(x) ? undefined : x;
      if (Array.isArray(x)) return x.map(f).filter(y => y !== undefined);
      if (obj(x)) { const o = {}; for (const k in x) { const y = f(x[k]); if (y !== undefined && !/[<>&]./.test(k)) o[k] = y; } return o; }
      return x;
    };
    return f(plain(v));
  }

  return { num, str, plain, obj, round, dates, validDate, flat, safe };
})();

// ---------- Prüfsumme für Sicherungsdateien ----------
// Erkennt, ob eine Sicherungsdatei nachträglich (z. B. im Texteditor) verändert wurde.
// Hinweis: Der Schlüssel steht im Quelltext – wer programmieren kann, kann ihn nachbauen.
// Gegen „schnell mal die Zahlen in der Datei ändern“ reicht das aber.
const Checksum = (() => {
  const SALT = 'TippFit|Sicherung|v4|Prüfsumme';
  function hash(str) {   // cyrb53 (zwei 32-Bit-Hälften)
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
  }
  function sign(data) { return hash(SALT + JSON.stringify(data)); }
  // 'ok' = unverändert, 'bad' = verändert, 'none' = Datei aus einer älteren Version (ohne Prüfsumme)
  function verify(data) {
    if (!data || typeof data.check !== 'string') return 'none';
    const rest = Object.assign({}, data);
    delete rest.check;
    return sign(rest) === data.check ? 'ok' : 'bad';
  }
  return { sign, verify, hash };
})();

// ---------- Verlauf ----------
// Die neuesten HISTORY_DETAIL Runden werden mit allen Einzelheiten gespeichert (Problem-Tasten, Einstellungen, PDF).
// Ältere Runden kommen platzsparend ins Archiv ('historyArchive'): Name, Datum, Dauer und alle Messwerte bleiben,
// also alles, was für Rekorde, Erfolge, Münzen, Kalender und Freischaltungen gebraucht wird.
// Wird der Speicher voll, geht es stufenweise weiter (siehe _save): weniger Runden mit Einzelheiten, und erst
// ganz zuletzt fallen die ältesten Runden heraus. Ihre Übungszeit, Anschläge, Münzen und Tage stehen dann in 'historySum'.
const HISTORY_DETAIL = 1000;
const MAX_TRACKS = 1024;   // eigene Strecken im Planeten-Tanz
// Einstellungen und Anzeigen, die nicht in „settings“ stehen, aber mit in die Sicherung gehören
const PREF_KEYS = /^(navbar|layout|keycolors|lessonOptions|profile_(widgets|open|box)|chart_range|weak_int|perfHint|welcomeDone|introSeen|tourDone|toursDone|gripSeen|raceSeen|flightSeen|finaleShown|legendsShown|unlockKeep|tutorDone|autoLevel|scan_\w+|bgx_(?!dayOffset_tmp$|dayWx$)\w+)$/;
const STREAK_REST = 2;   // so viele Tage Pause sind in einer Serie erlaubt
// Tempo zählt überall nur mit mindestens 90 % Genauigkeit als Bestwert
const tempoOk = (s, metric) => (metric !== 'apm' && metric !== 'wpm') || typeof s.metrics.acc !== 'number' || s.metrics.acc >= 90;
const HISTORY_STEPS = [HISTORY_DETAIL, 500, 200, 50];

// v3.0: Tipp-Abenteuer, Geheimnisse und Wörter am Himmel aus einer Sicherungsdatei (geprüft, beim Zusammenführen vereinigt)
function importV30(data, mode) {
  const S = Sanitize, id = /^[\w-]{1,30}$/, keep = mode !== 'replace';
  const sp = S.obj(data.storyProgress);
  if (sp) {
    const here = keep ? Store.get('story_progress', {}) : {};
    for (const st of Object.keys(sp).slice(0, 200)) {
      const x = S.obj(sp[st]); if (!id.test(st) || !x || st in Object.prototype) continue;
      const h = S.obj(here[st]) || { ends: {}, seen: [] };
      h.ends = Object.assign(S.dates(x.ends, k => id.test(k)), S.obj(h.ends) || {});
      h.seen = [...new Set((Array.isArray(h.seen) ? h.seen : []).concat((Array.isArray(x.seen) ? x.seen : []).filter(k => typeof k === 'string' && id.test(k))))].slice(0, 200);
      h.went = [...new Set((Array.isArray(h.went) ? h.went : []).concat((Array.isArray(x.went) ? x.went : []).filter(k => typeof k === 'string' && /^[\w-]{1,30}:\d{1,2}$/.test(k))))].slice(0, 300);
      // v3.3: „w“ = alle Wege sind gemerkt; fehlt es auf einer Seite, ergänzt js/games/story.js die Lücken beim nächsten Lesen
      if (x.w === 1 && (h.w === 1 || !here[st])) h.w = 1; else delete h.w;
      here[st] = h;
    }
    Store.set('story_progress', here);
  }
  const sv = S.obj(data.storySaves);
  if (sv) {
    const here = keep ? Store.get('story_saves', {}) : {};
    for (const st of Object.keys(sv).slice(0, 200)) {
      const x = S.obj(sv[st]); if (!id.test(st) || !x || here[st] || st in Object.prototype || typeof x.node !== 'string' || !id.test(x.node) || !Array.isArray(x.log) || !Array.isArray(x.flags)) continue;
      const nm = v => S.str(v, 14).replace(/[^A-Za-zÄÖÜäöüß-]/g, '') || 'Alex';
      here[st] = { node: x.node, name: nm(x.name), freund: nm(x.freund), flags: x.flags.filter(f => typeof f === 'string' && id.test(f)).slice(0, 30),
        log: x.log.filter(S.obj).slice(0, 60).map(l => ({ key: S.str(l.key, 30), text: S.str(l.text, 2000), choice: S.str(l.choice, 60) })) };
    }
    Store.set('story_saves', here);
  }
  if (Array.isArray(data.storyOwn)) {
    const own = keep ? Store.get('story_own', []) : [];
    data.storyOwn.slice(0, 30).forEach(o => { if (S.obj(o) && typeof o.id === 'string' && id.test(o.id) && !own.some(x => x.id === o.id) && S.str(o.text, 1500)) own.push({ id: o.id, story: S.str(o.story, 30), end: S.str(o.end, 80), text: S.str(o.text, 1500), date: S.validDate(o.date) ? o.date : new Date().toISOString() }); });
    Store.set('story_own', own.slice(-30));
  }
  // v3.1: ganz gespielte Klavierstücke
  const pb = S.obj(data.pianoBest);
  if (pb) {
    const here = keep ? Store.get('piano_best', {}) : {}, num = (v, m) => typeof v === 'number' && v >= 0 && v <= m ? Math.round(v) : 0, num1 = v => num(v * 10, 6000) / 10;
    for (const k of Object.keys(pb).slice(0, 200)) { const x = S.obj(pb[k]); if (!x || !id.test(k) || k in Object.prototype) continue; const o = S.obj(here[k]) || {}; here[k] = { pct: Math.max(num(o.pct * 100, 10000), num(x.pct * 100, 10000)) / 100, tempo: Math.max(num1(o.tempo), num1(x.tempo)) }; }
    Store.set('piano_best', here);
  }
  if (S.obj(data.secrets)) Store.set('secrets', Object.assign(S.dates(data.secrets, k => id.test(k)), keep ? Store.get('secrets', {}) : {}));
  if (Array.isArray(data.flightWish)) Store.set('flight_wish', [...new Set((keep ? Store.get('flight_wish', []) : []).concat(data.flightWish.filter(x => typeof x === 'string' && x.length <= 8 && !/[<>&"']/.test(x))))].slice(0, 200));
}

const History = {
  _cache: null,
  _memo: {}, unsaved: false, dropped: null,
  forget() { if (!this.unsaved) { this._cache = null; this._memo = {}; } },

  // Namen und Klassen der Runden (im Archiv steht nur die Nummer)
  _names: null,
  _nameId(s) {
    if (!s.name && !s.klasse) return -1;
    if (!this._names) this._names = Store.get('roundNames', []);
    const t = (s.name || '') + '\t' + (s.klasse || '');
    let i = this._names.indexOf(t);
    if (i < 0) { i = this._names.length; this._names.push(t); Store.write('roundNames', this._names); }
    return i;
  },

  // Archiv-Format: [id, Modus, Datum (Sekunden), Dauer, Messwerte, Extras, Sterne, Rekorde, Detail, ungeprüft, Name]
  pack(s) {
    if (s._p) return s._p;   // schon im Archiv-Format gelesen
    const ex = {};
    for (const k in (s.extra || {})) { const v = s.extra[k]; if (typeof v === 'number' || typeof v === 'boolean' || (typeof v === 'string' && v.length <= 40)) ex[k] = v; }
    if (s.extra && Array.isArray(s.extra.weak)) ex.weak = s.extra.weak.slice(0, 12).map(w => ({ title: String(w.title || '').slice(0, 60), secs: w.secs || 0, errors: w.errors || 0 }));   // für den Bericht des Schwächentrainings
    return [s.id, s.mode, Math.round(Date.parse(s.date) / 1000), s.seconds || 0, s.metrics || {}, ex,
      s.stars === undefined ? null : s.stars, (s.newRecords && s.newRecords.length) ? s.newRecords : 0, s.detail || '', s.unverified ? 1 : 0, this._nameId(s)];
  },
  unpack(a) {
    if (!Array.isArray(a) || !MODES[a[1]]) return null;
    const s = { id: a[0], mode: a[1], date: new Date(a[2] * 1000).toISOString(), seconds: a[3], metrics: a[4] || {}, extra: a[5] || {},
      newRecords: Array.isArray(a[7]) ? a[7] : [], detail: a[8] || '', stats: [], settings: [], problems: [], archived: true };
    if (a[6] !== null && a[6] !== undefined) s.stars = a[6];
    if (a[9]) s.unverified = true;
    if (a[10] >= 0) { if (!this._names) this._names = Store.get('roundNames', []); const n = (this._names[a[10]] || '').split('\t'); s.name = n[0] || ''; s.klasse = n[1] || ''; }
    Object.defineProperty(s, '_p', { value: a, enumerable: false });
    return s;
  },
  _load() {
    if (!this._cache) {
      const arch = Store.get('historyArchive', []), rec = Store.get('history', []);
      this._cache = arch.map(a => this.unpack(a)).filter(Boolean).concat(rec.filter(r => r && MODES[r.mode] && r.metrics && typeof r.metrics === 'object'));
      this._memo = {};
    }
    return this._cache;
  },
  // Ergebnis einer Berechnung über alle Runden merken, bis sich der Verlauf ändert
  memo(key, fn) { this._load(); if (!(key in this._memo)) this._memo[key] = fn(this._cache); return this._memo[key]; },

  // Speichert die ganze Liste (sortiert, alt → neu). Reihenfolge, wenn der Platz nicht reicht:
  //  1. weniger Runden mit allen Einzelheiten  2. getippte Texte älterer Runden weg  3. die ältesten Runden zusammenfassen
  // Zwischendurch geht nichts verloren: Klappt ein Schritt nicht, bleibt der alte Stand stehen.
  _save(list) {
    this.dropped = null; this.unsaved = false;
    const packed = new Map(), pk = s => { let p = packed.get(s); if (!p) packed.set(s, p = this.pack(s)); return p; };
    const put = (l, detail) => {
      const cut = Math.max(0, l.length - detail), A = l.slice(0, cut).map(pk), H = l.slice(cut);
      if (Store.mem) { Store.write('historyArchive', A); Store.write('history', H); return true; }
      const oldA = Store.raw('historyArchive'), oldH = Store.raw('history'), back = (k, t) => { try { if (t === null) localStorage.removeItem('tippfit_' + k); else localStorage.setItem('tippfit_' + k, t); } catch (e) {} };
      if (Store.write('historyArchive', A)) { if (Store.write('history', H)) return true; back('historyArchive', oldA); }
      if (Store.write('history', H)) { if (Store.write('historyArchive', A)) return true; back('history', oldH); }
      return false;
    };
    let ok = HISTORY_STEPS.some(d => put(list, d));
    if (!ok) { Store.remove('typedLogs'); ok = put(list, 50); }
    if (!ok) {
      // älteste Runden zusammenfassen – immer ganze Tage, damit Tagesziele und Tages-Münzen stimmen
      const before = this.batches();
      for (const part of [0.1, 0.25, 0.45, 0.7, 0.9]) {
        let n = Math.floor(list.length * part);
        if (n < 1 || n >= list.length) continue;
        const day = s => new Date(s.date).toDateString();
        const d = day(list[n]); while (n > 0 && day(list[n - 1]) === d) n--;
        if (n < 1) continue;
        const gone = list.slice(0, n), batch = this._batch(gone);
        if (!this._setBatches(before.concat(batch))) continue;
        if (put(list.slice(n), 50)) { ok = true; this.dropped = { batch, rounds: gone }; Store.full = true; break; }
        this._setBatches(before);
      }
    }
    this._cache = null; this._memo = {};
    if (!ok) { this._cache = list; this.unsaved = true; Store.full = true; }   // bis zum Schließen im Arbeitsspeicher weiterführen
    return ok;
  },
  // Zusammenfassung von Runden, die herausfallen. h = kurze Prüfwerte ihrer Nummern (damit sie nie doppelt zählen)
  _hash: id => (parseInt(Checksum.hash(String(id)).slice(0, 8), 16) % 60466176).toString(36).padStart(5, '0'),
  _batch(rounds) {
    const per = {}, b = { id: 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), from: rounds[0].date, to: rounds[rounds.length - 1].date, n: rounds.length, sec: 0, keys: 0, coins: 0, days: 0, best: {}, h: '' };
    for (const r of rounds) {
      if (fairRound(r)) for (const m in r.metrics) { const v = r.metrics[m], k = r.mode + '.' + m, def = MODES[r.mode].metrics[m]; if (def && v > 0 && (b.best[k] === undefined || (def.better === 'low' ? v < b.best[k] : v > b.best[k]))) b.best[k] = v; }
      b.sec += r.seconds || 0; b.keys += (r.extra && r.extra.keys) || 0; b.coins += typeof Shop !== 'undefined' ? Shop.coinsOf(r) : 0;
      const d = new Date(r.date).toDateString(); per[d] = (per[d] || 0) + (r.seconds || 0);
      b.h += this._hash(r.id);
    }
    b.coins = Math.round(b.coins * 10) / 10;
    b.days = Object.values(per).filter(x => x >= (typeof Shop !== 'undefined' ? Shop.RULES.DAY_MINUTES : 20) * 60).length;
    return b;
  },
  _sig: batches => Checksum.hash('Summe|' + JSON.stringify(batches)),
  batches() { const S = Store.get('historySum', {}); return Array.isArray(S.batches) && S.sig === this._sig(S.batches) ? S.batches : []; },
  _setBatches(b) { return b.length ? Store.write('historySum', { batches: b, sig: this._sig(b) }) : (Store.remove('historySum'), true); },
  sum() {
    return this.memo('sum', () => {
      const o = { n: 0, sec: 0, keys: 0, coins: 0, days: 0, best: {} };
      this.batches().forEach(b => {
        for (const k of ['n', 'sec', 'keys', 'coins', 'days']) o[k] += +b[k] || 0;
        for (const k in (b.best || {})) { const [m, x] = k.split('.'), def = MODES[m] && MODES[m].metrics[x]; if (def && (o.best[k] === undefined || (def.better === 'low' ? b.best[k] < o.best[k] : b.best[k] > o.best[k]))) o.best[k] = b.best[k]; }
      });
      return o;
    });
  },
  // Runden, die wieder einzeln da sind (Datei eingespielt), aus der Zusammenfassung herausrechnen – so zählt nichts doppelt
  _dedupe(list) {
    const B = this.batches().map(b => Object.assign({}, b));
    if (!B.length) return;
    const seen = new Set();
    B.forEach((b, n) => {      // dieselben Runden in zwei Zusammenfassungen (von zwei Rechnern): nur anteilig zählen
      const all = String(b.h || '').match(/.{5}/g) || [], fresh = all.filter(x => !seen.has(x));
      if (n && fresh.length < all.length) { const f = all.length ? fresh.length / all.length : 0; ['sec', 'keys', 'coins', 'days'].forEach(k => { b[k] = Math.round(b[k] * f * 10) / 10; }); b.n = fresh.length; b.h = fresh.join(''); }
      fresh.forEach(x => seen.add(x));
    });
    const by = new Map(list.map(r => [this._hash(r.id), r]));
    const out = B.filter(b => {
      const hs = String(b.h || '').match(/.{5}/g) || [], here = hs.filter(x => by.has(x)).map(x => by.get(x));
      if (!here.length) return b.n > 0;
      const g = this._batch(here), rest = hs.filter(x => !by.has(x));
      ['sec', 'keys', 'coins', 'days'].forEach(k => { b[k] = Math.max(0, Math.round((b[k] - g[k]) * 10) / 10); });
      b.n = rest.length; b.h = rest.join('');
      return b.n > 0;
    });
    this._setBatches(out); this._memo = {};
  },
  // Platz schaffen (von Store.set aufgerufen, wenn etwas anderes nicht mehr hineinpasst)
  makeRoom() {
    if (this._making || this.unsaved) return false;
    const rec = Store.get('history', []), step = HISTORY_STEPS.find(d => d < rec.length);
    if (!step) return false;
    this._making = true;
    const list = this.all(), cut = Math.max(0, list.length - step), oldA = Store.raw('historyArchive');
    let ok = Store.write('historyArchive', list.slice(0, cut).map(s => this.pack(s)));
    if (ok && !Store.write('history', list.slice(cut))) { ok = false; try { localStorage.setItem('tippfit_historyArchive', oldA || '[]'); } catch (e) {} }
    this._making = false; this._cache = null;
    return ok;
  },

  // Alle Runden (auch archivierte), alt → neu. Archivierte haben archived: true und keine Einzelheiten.
  all() { return this._load().slice(); },
  // Anzahl ohne Kopie (schnell)
  count() { return this._load().length; },
  // Anzahl aller je gespielten Runden (auch die, die wegen vollem Speicher nur noch zusammengefasst sind)
  total() { return this.count() + this.sum().n; },
  forMode(mode) { return this._load().filter(s => s.mode === mode); },

  // Bestwert eines Messwerts in einem Modus (oder null)
  best(mode, metric, list) {
    const better = MODES[mode].metrics[metric].better;
    const vals = (list || this.forMode(mode)).filter(s => fairRound(s) && tempoOk(s, metric)).map(s => s.metrics[metric]).filter(v => typeof v === 'number' && v > 0);
    const old = this.sum().best[mode + '.' + metric];
    if (old > 0) vals.push(old);
    if (!vals.length) return null;
    return better === 'low' ? Math.min(...vals) : Math.max(...vals);
  },

  // Durchschnitt der letzten n Runden (Standard 100) – wächst mit dem Üben, alte Runden fallen heraus
  avg(mode, metric, list, n = 100) {
    const vals = (list || this.forMode(mode)).filter(fairRound).map(s => s.metrics[metric]).filter(v => typeof v === 'number' && v > 0).slice(-n);
    if (!vals.length) return null;
    const a = vals.reduce((x, y) => x + y, 0) / vals.length;
    return { v: MODES[mode].metrics[metric].unit === ' %' ? Math.floor(a * 100 + 1e-6) / 100 : a >= 100 ? Math.round(a) : Math.round(a * 10) / 10, n: vals.length };
  },

  // Speichert eine Runde. Gibt die Messwerte zurück, die ein neuer persönlicher Rekord sind.
  add(session) {
    const list = this.all();
    const before = list.filter(s => s.mode === session.mode);
    const newRecords = [];
    if (fairRound(session)) for (const m in MODES[session.mode].metrics) {
      const v = session.metrics[m];
      if (typeof v !== 'number' || v <= 0 || !tempoOk(session, m)) continue;
      const old = this.best(session.mode, m, before);
      const better = MODES[session.mode].metrics[m].better;
      if (old !== null && (better === 'low' ? v < old : v > old)) newRecords.push(m);
    }
    session.id = Date.now() + '-' + Math.random().toString(36).slice(2, 7);
    session.newRecords = newRecords;
    list.push(session);
    this._goalDay(session, list);
    this._save(list);
    return newRecords;
  },

  // Tagesziel des Tages merken: Wer sich später ein höheres Ziel setzt, verliert geschaffte Tage nicht
  _goalDay(session, list) {
    const d = new Date(session.date), k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const goals = Store.get('goalDays', {}), now = Math.max(5, Math.min(120, Settings.get().dailyGoal || 20)), day = d.toDateString();
    let sec = 0;
    for (let i = list.length - 1; i >= 0 && new Date(list[i].date).toDateString() === day; i--) if (list[i] !== session) sec += list[i].seconds || 0;
    if (goals[k] && sec >= goals[k] * 60) return;   // schon geschafft: dabei bleibt es
    if (goals[k] !== now) { goals[k] = now; Store.set('goalDays', goals); }
  },

  // Übungszeit in Sekunden (optional ab einem Zeitpunkt)
  practiceSeconds(since) {
    if (!since) return this.memo('sec', l => l.reduce((a, s) => a + (s.seconds || 0), 0)) + this.sum().sec;
    return this._load().filter(s => new Date(s.date) >= since).reduce((a, s) => a + (s.seconds || 0), 0);
  },

  // Wie viele Tage in Folge (bis heute oder gestern) wurde geübt?
  streak() {
    const days = new Set(this._load().map(s => new Date(s.date).toDateString()));
    const d = new Date();
    let n = 0;
    // Bis zu 2 Tage Pause unterbrechen die Serie nicht (Wochenende, Krankheit); gezählt werden nur die Übungstage
    for (let gap = 0; gap <= STREAK_REST; d.setDate(d.getDate() - 1)) { if (days.has(d.toDateString())) { n++; gap = 0; } else gap++; }
    return n;
  },
  // Runden ohne Namen nachträglich zuordnen (Name wurde erst später eingetragen)
  nameRounds(name, klasse) {
    const list = this.all(); let n = 0;
    list.forEach((s, i) => { if (!s.name) { list[i] = Object.assign({}, s, { name, klasse }); n++; } });
    if (n) this._save(list);
    return n;
  },

  // Nur Runden (für die Datei „Ältere Runden“, wenn der Speicher voll ist)
  exportRounds(rounds) {
    const data = { app: 'TippFit', kind: 'runden', version: 5, exported: new Date().toISOString(), name: Store.get('name', ''), klasse: Store.get('klasse', ''), history: rounds };
    data.check = Checksum.sign(data);
    return data;
  },

  exportData() {
    const data = {
      app: 'TippFit', version: 5, exported: new Date().toISOString(),
      name: Store.get('name', ''), klasse: Store.get('klasse', ''), avatar: Store.get('avatar', '🦊'),
      history: this.all(), lessons: Store.get('lessonProgress', {}), achievements: Store.get('achievements', {}),
      customTexts: Store.get('customTexts', []), typedLogs: Store.get('typedLogs', {}),
      // nur die Namen der eigenen Lieder (die Musikdateien selbst sind zu groß) – für einen Hinweis beim Einspielen
      songNames: (typeof SongLib !== 'undefined' ? SongLib.list() : []).map(m => [m.title || 'Ohne Titel', m.artist || ''].filter(Boolean).join(' – ')),
      // v2.4: Angaben der eigenen Lieder (ohne Musikdatei) – auf dem neuen Rechner nur noch die Datei neu wählen
      songMetas: typeof SongLib !== 'undefined' ? SongLib.exportMetas() : [],
      orbitSongs: Store.get('orbit_songprog', {}),
      songBest: Store.get('song_best', {}), pianoBest: Store.get('piano_best', {}),
      purchases: Store.get('purchases', {}), seenAch: Store.get('seenAch', ''), garage: Store.get('garage', null), hangar: Store.get('hangar', null), keystats: Store.get('keystats', null), letterCount: (typeof KeyStats !== 'undefined' ? (KeyStats.save(), Store.get('letterCount', null)) : null),
      // alle Einstellungen (nur die Ton-Verzögerung nicht – die hängt vom Gerät ab)
      settings: (() => { const st = Object.assign({}, Settings.get()); delete st.latency; return st; })(),
      prefs: Object.fromEntries(Store.keys().filter(k => PREF_KEYS.test(k)).map(k => [k, Store.get(k, null)]).filter(x => x[1] !== null)),
      goalDays: Store.get('goalDays', {}), mergeLog: Store.get('mergeLog', []), historySum: this.batches(),
      // v22: Sterne im Planeten-Tanz und eigene Strecken
      orbitProgress: Store.get('orbit_progress', {}), storyProgress: Store.get('story_progress', {}), storySaves: Store.get('story_saves', {}), storyOwn: Store.get('story_own', []), secrets: Store.get('secrets', {}), flightWish: Store.get('flight_wish', []), orbitTracks: typeof Orbit !== 'undefined' ? Orbit.tracks() : Store.get('orbit_tracks', []),
      // v23: eigenes Buch aus der Bibliothek
      libraryJournal: Store.get('library_journal', null),
      gameSettings: Object.fromEntries(Object.keys(MODES).map(m => [m, Store.get('setup_' + m, null)]).filter(x => x[1]))
    };
    data.check = Checksum.sign(data);
    return data;
  },

  // mode = 'merge' (Runden zusammenführen) oder 'replace' (dieser Browser bekommt genau den Stand der Datei)
  // Alles aus der Datei wird geprüft: falsche oder unmögliche Werte werden nicht übernommen.
  // Klappt das Speichern nicht, wird der alte Stand zurückgeholt und ein Fehler gemeldet (err.code = 'full').
  // Gibt { added, rejected, wrongDate, dropped, tracksLeft } zurück.
  importData(data, mode = 'merge', opts = {}) {
    if (!data || data.app !== 'TippFit' || !Array.isArray(data.history)) throw new Error('Keine TippFit-Datei');
    if (typeof KeyStats !== 'undefined') KeyStats.save();   // Beim Zusammenführen auch die letzten Anschläge behalten
    const snap = Store.snapshot(), fail = Store.onFail;
    let lost = null;
    Store.onFail = k => { lost = k; };
    try {
      const res = this._import(data, mode, opts);
      if (this.unsaved || lost) { const e = new Error('Speicher voll'); e.code = 'full'; throw e; }
      return res;
    } catch (e) {
      this.unsaved = false;
      Store.restore(snap);
      if (typeof KeyStats !== 'undefined') KeyStats.reload();
      throw e;
    } finally { Store.onFail = fail; }
  },
  _import(data, mode, opts) {
    const S = Sanitize;
    // Erst alles prüfen, dann erst etwas im Browser ändern
    const incoming = [];
    let rejected = 0, wrongDate = 0;
    for (const raw of data.history) {
      const s = S.round(raw);
      if (!s) { if (S.obj(raw) && !S.validDate(raw.date) && S.round(Object.assign({}, raw, { date: new Date().toISOString() }))) wrongDate++; else rejected++; continue; }
      if (opts.unverified) s.unverified = true;
      incoming.push(s);
    }
    const mineName = Store.get('name', ''), mineClass = Store.get('klasse', ''), mineRounds = this.count();
    if (mode === 'replace') this.clear(true);
    const list = this.all();
    const ids = new Set(list.map(s => s.id));
    let added = 0;
    for (const s of incoming) if (!ids.has(s.id)) { list.push(s); ids.add(s.id); added++; }
    list.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    // Zusammengefasste alte Runden der Datei
    const inB = (Array.isArray(data.historySum) ? data.historySum : []).slice(0, 200).filter(b => S.obj(b) && typeof b.id === 'string' && /^[\w-]{1,30}$/.test(b.id) && S.num(b.n, 0, 1e6) && S.num(b.sec, 0, 1e9) && S.num(b.keys, 0, 1e9) && S.num(b.coins, 0, 1e7) && S.num(b.days, 0, 1e5) && typeof b.h === 'string' && /^[0-9a-z]*$/.test(b.h))
      .map(b => ({ id: b.id, from: S.validDate(b.from) ? b.from : data.exported, to: S.validDate(b.to) ? b.to : data.exported, n: b.n, sec: b.sec, keys: b.keys, coins: b.coins, days: b.days, h: b.h,
        best: Object.fromEntries(Object.entries(S.obj(b.best) || {}).filter(([k, v]) => { const [m, x] = k.split('.'); return MODES[m] && MODES[m].metrics[x] && S.num(v, 0, METRIC_LIMITS[x] || 1e8); })) }));
    const oldB = this.batches(), have = new Set(oldB.map(b => b.id));
    if (inB.length) this._setBatches(oldB.concat(inB.filter(b => !have.has(b.id))));
    this._memo = {};
    this._dedupe(list);
    this._save(list);
    const dropped = this.dropped ? this.dropped.rounds.length : 0;
    if (data.kind === 'runden') return { added, rejected, wrongDate, dropped, tracksLeft: 0 };
    // Wer wurde wann eingespielt? Steht im Lernstandsbericht.
    const cleanLog = l => (Array.isArray(l) ? l : []).filter(x => S.obj(x) && S.validDate(x.date)).slice(-100).map(x => ({ date: x.date, mode: x.mode === 'replace' ? 'replace' : 'merge', name: S.str(x.name, 60), klasse: S.str(x.klasse, 30), rounds: S.num(x.rounds, 0, 1e6) ? x.rounds : 0, into: S.str(x.into, 60), intoClass: S.str(x.intoClass, 30), had: S.num(x.had, 0, 1e6) ? x.had : 0 }));
    const log = cleanLog(Store.get('mergeLog', [])).concat(cleanLog(data.mergeLog)).filter((x, i, a) => a.findIndex(y => y.date === x.date && y.name === x.name) === i).sort((a, b) => (a.date < b.date ? -1 : 1));
    log.push({ date: new Date().toISOString(), mode, name: S.str(data.name, 60), klasse: S.str(data.klasse, 30), rounds: added, into: mode === 'merge' ? mineName : '', intoClass: mode === 'merge' ? mineClass : '', had: mode === 'merge' ? mineRounds : 0 });
    Store.set('mergeLog', log.slice(-100));

    const lessonIds = new Set(typeof LEVELS !== 'undefined' ? LEVELS.map(l => l.id) : []);
    const lessons = Store.get('lessonProgress', {});
    const inLessons = S.obj(data.lessons) || {};
    for (const k in inLessons) {
      if (!lessonIds.has(k) && k !== 'training') continue;    // altes Format (Version 2) oder unbekannt
      const n = S.obj(inLessons[k]);
      if (!n || !Number.isInteger(n.stars) || n.stars < 0 || n.stars > 3 || (n.apm !== undefined && !S.num(n.apm, 0, METRIC_LIMITS.apm)) || (n.acc !== undefined && !S.num(n.acc, 0, 100))) continue;
      const o = lessons[k];
      if (!o || n.stars > o.stars || (n.stars === o.stars && n.apm > o.apm)) lessons[k] = S.flat(n);
    }
    Store.set('lessonProgress', lessons);
    // bei Erfolgen und Käufen zählt das frühere Datum; nur Erfolge und Artikel, die es wirklich gibt
    const minDate = (a, b) => { const out = Object.assign({}, a); for (const k in b) if (!out[k] || b[k] < out[k]) out[k] = b[k]; return out; };
    const achIds = new Set(typeof Achievements !== 'undefined' ? Achievements.LIST.map(a => a.id) : []);
    Store.set('achievements', minDate(Store.get('achievements', {}), S.dates(data.achievements, k => achIds.has(k))));
    const shopIds = new Set(typeof Shop !== 'undefined' ? Shop.ITEMS.map(i => i.id) : []);
    // v22: Planeten-Tanz (Sterne je Level: höchster Wert zählt)
    importV30(data, mode);
    const op = S.obj(data.orbitProgress);
    if (op) {
      const here = mode === 'replace' ? {} : Store.get('orbit_progress', {});
      for (const k in op) {
        const v = S.obj(op[k]);
        if (!/^\d{1,3}$/.test(k) || +k < 1 || +k > 200 || !v || !Number.isInteger(v.stars) || v.stars < 1 || v.stars > 3) continue;
        if (!here[k] || here[k].stars < v.stars) here[k] = { stars: v.stars, date: S.validDate(v.date) ? v.date : new Date().toISOString() };
      }
      Store.set('orbit_progress', here);
    }
    // v2.4: Sterne bei eigenen Liedern im Planeten-Tanz (höchster Wert zählt)
    const os = S.obj(data.orbitSongs);
    if (os) {
      const here = mode === 'replace' ? {} : Store.get('orbit_songprog', {});
      for (const k in os) {
        const v = S.obj(os[k]);
        if (!/^c[a-z0-9]{3,16}$/.test(k) || !v || !Number.isInteger(v.stars) || v.stars < 1 || v.stars > 3) continue;
        const SP = [100, 110, 120, 130, 140, 150, 165, 180, 200], old = here[k] || { stars: 0 };
        const e = here[k] = Object.assign({}, old);
        if (old.stars < v.stars) { e.stars = v.stars; e.date = S.validDate(v.date) ? v.date : new Date().toISOString(); }
        // v2.5: Tempo-Stufen und Sterne je Tempo
        if (SP.includes(v.max)) e.max = Math.max(e.max || 100, v.max);
        if (SP.includes(v.topSpeed)) e.topSpeed = Math.max(e.topSpeed || 0, v.topSpeed);
        const b = S.obj(v.best);
        if (b) { e.best = Object.assign({}, e.best); for (const sp of SP) if (Number.isInteger(b[sp]) && b[sp] >= 1 && b[sp] <= 3 && (e.best[sp] || 0) < b[sp]) e.best[sp] = b[sp]; }
      }
      Store.set('orbit_songprog', here);
    }
    // v2.5: Bestwerte je eigenem Lied (Takt-Tasten)
    const sb = S.obj(data.songBest);
    if (sb) {
      const here = mode === 'replace' ? {} : Store.get('song_best', {});
      for (const k in sb) {
        const v = S.obj(sb[k]), r = v && S.obj(v.rhythm);
        if (!/^c[a-z0-9]{3,16}$/.test(k) || !r || !Number.isFinite(r.pct) || r.pct < 0 || r.pct > 100) continue;
        const cur = here[k] && here[k].rhythm;
        if (!cur || cur.pct < r.pct) here[k] = Object.assign({}, here[k], { rhythm: { pct: Math.round(r.pct * 100) / 100, score: Math.max(0, Math.min(1e7, Math.round(+r.score || 0))), tempo: Math.max(10, Math.min(400, Math.round((+r.tempo || 100) * 10) / 10)), date: S.validDate(r.date) ? r.date : new Date().toISOString() } });
      }
      Store.set('song_best', here);
    }
    // v23: eigene Strecken aus dem Baukasten (alte Winkel-Strecke aus Version 22 wird umgewandelt)
    const inTracks = (Array.isArray(data.orbitTracks) ? data.orbitTracks.slice(0, 5000) : []).concat(S.obj(data.orbitCustom) ? [data.orbitCustom] : []);
    let tracksLeft = 0;
    if (inTracks.length && typeof Orbit !== 'undefined') {
      const list = mode === 'replace' ? [] : Orbit.tracks().slice(), keys = new Set(list.map(x => x.id)), same = new Set(list.map(x => x.name + JSON.stringify(x.steps)));
      for (const raw of inTracks) {
        const o = S.obj(raw);
        if (!o) continue;
        let t; try { t = Orbit.cleanTrack(o); } catch (e) { continue; }
        const sk = t.name + JSON.stringify(t.steps);
        if (keys.has(t.id) || same.has(sk)) continue;
        if (list.length >= MAX_TRACKS) { tracksLeft++; continue; }
        keys.add(t.id); same.add(sk); list.push(t);
      }
      Orbit.storeTracks(list);
    }
    // v23: eigenes Buch der Bibliothek (beim Zusammenführen werden neue Seiten hinten angehängt)
    const lj = S.obj(data.libraryJournal);
    if (lj && Array.isArray(lj.pages)) {
      const pages = lj.pages.slice(0, 400).map(x => typeof x === 'string' ? x.slice(0, 10000) : '');
      const here = Store.get('library_journal', null), mine = here && Array.isArray(here.pages) ? here.pages : [];
      let out;
      if (mode === 'replace' || !mine.some(x => x.trim())) out = pages;
      else { out = mine.slice(); const have = new Set(mine.filter(x => x.trim())); // dieselbe Seite, auf einem Rechner weitergeschrieben: die längere Fassung behalten statt sie doppelt anzuhängen
        pages.forEach((x, i) => {
          if (!x.trim() || have.has(x)) return;
          const near = [i, ...out.keys()].find(n => { const a = (out[n] || '').trim(), b = x.trim(); return a.length > 12 && (b.startsWith(a) || a.startsWith(b)); });
          if (near !== undefined) { if (x.length > out[near].length) out[near] = x; } else out.push(x);
        }); }
      if (out.length % 2) out.push('');
      Store.set('library_journal', { pages: out.slice(0, 400), updated: S.validDate(lj.updated) ? lj.updated : new Date().toISOString() });
    }
    const lc = S.obj(data.letterCount);
    if (lc && S.obj(lc.chars)) {   // v17: Buchstaben-Zählung (je Zeichen der größere Wert)
      const chars = {};
      for (const k in lc.chars) if (k.length <= 2 && S.num(lc.chars[k], 0, 1e9)) chars[k] = lc.chars[k];
      const inc = { chars, err: S.num(lc.err, 0, 1e9) ? lc.err : 0, since: S.validDate(lc.since) ? lc.since : new Date().toISOString() };
      const here = Store.get('letterCount', null);
      if (!here || !here.chars || mode === 'replace') Store.set('letterCount', inc);
      else { for (const k in inc.chars) here.chars[k] = Math.max(here.chars[k] || 0, inc.chars[k]); here.err = Math.max(here.err || 0, inc.err); Store.set('letterCount', here); }
    }
    const take = mode === 'replace' || !Store.get('name', '');
    if (take) {
      const name = S.str(data.name, 40).trim();
      if (name) Store.set('name', name);
      Store.set('klasse', S.str(data.klasse, 20).trim());
      const avatars = typeof Shop !== 'undefined' ? Shop.ITEMS.filter(i => i.type === 'avatar').map(i => i.ref) : [];
      if (avatars.includes(data.avatar)) Store.set('avatar', data.avatar);
      const st = S.obj(data.settings);
      if (st) {
        const ok = {}, one = (k, list) => { if (list.includes(st[k])) ok[k] = st[k]; }, num = (k, lo, hi) => { if (S.num(st[k], lo, hi)) ok[k] = st[k]; };
        one('theme', THEMES.map(t => t[0]));
        if (typeof st.sfxPack === 'string' && typeof Sound !== 'undefined' && Sound.PACKS()[st.sfxPack]) ok.sfxPack = st.sfxPack;
        num('music', 0, 100); num('sfx', 0, 100); num('dailyGoal', 5, 120); num('perfDetail', 0, 100); num('perfFps', 5, 120); num('clickGuard', 0, 2000);
        const ENG = ['v1', 'v2', 'pulsar', 'nova41', 'nova42', 'nova43', 'quasar53', 'quasar54'], up = e => e === 'quasar51' || e === 'quasar52' ? 'quasar53' : e;
        if (ENG.includes(up(st.beatEngine))) ok.beatEngine = up(st.beatEngine);
        if (ENG.includes(up(st.beatEngineOrbit))) ok.beatEngineOrbit = up(st.beatEngineOrbit);
        if (Number.isFinite(st.syncSong) && Math.abs(st.syncSong) <= 150) ok.syncSong = Math.round(st.syncSong);
        // alle übrigen Schalter: kurze Wörter, Zahlen, Ja/Nein
        for (const k in S.flat(st)) if (!(k in ok) && k !== 'latency' && !['theme', 'sfxPack', 'beatEngine', 'beatEngineOrbit', 'syncSong', 'music', 'sfx', 'dailyGoal', 'perfDetail', 'perfFps', 'clickGuard'].includes(k) && (!(k in Settings.defaults) || typeof Settings.defaults[k] === typeof st[k])) ok[k] = st[k];
        Settings.set(ok);
      }
      const pf = S.obj(data.prefs);
      if (pf) for (const k in pf) if (PREF_KEYS.test(k)) { const v = S.safe(pf[k]); if (v !== undefined && v !== null) Store.set(k, v); }
      const gs = S.obj(data.gameSettings);
      if (gs) for (const m in gs) if (Object.prototype.hasOwnProperty.call(MODES, m) && S.obj(gs[m])) Store.set('setup_' + m, S.safe(gs[m]));
      if (typeof data.seenAch === 'string') Store.set('seenAch', S.str(data.seenAch, 200));
      const g = S.obj(data.garage);
      if (g) {
        const ga = {};
        for (const k of ['body', 'c1', 'c2', 'parts', 'pattern', 'numFont', 'flame']) if (typeof g[k] === 'string' && /^[\w-]{1,30}$/.test(g[k])) ga[k] = g[k];
        if (Number.isInteger(g.num) && g.num >= 0 && g.num <= 99) ga.num = g.num;
        Store.set('garage', ga);
      }
      const h = S.obj(data.hangar);
      if (h) {
        const ha = {};
        for (const k of ['model', 'paper', 'color', 'sticker', 'trail']) if (typeof h[k] === 'string' && /^[\w-]{1,30}$/.test(h[k])) ha[k] = h[k];
        if (typeof h.name === 'string') ha.name = h.name.replace(/[^A-Za-zÄÖÜäöüß0-9 .-]/g, '').slice(0, 14);
        if (typeof h.art === 'string' && /^[0-9ab]{160}$/.test(h.art)) ha.art = h.art;
        Store.set('hangar', ha);
      }
      const ks = S.obj(data.keystats);
      if (ks) Store.set('keystats', S.plain(ks));
    }
    const gd = S.obj(data.goalDays);
    if (gd) { const here = Store.get('goalDays', {}); for (const k of Object.keys(gd).slice(-4000)) if (/^\d{4}-\d\d-\d\d$/.test(k) && S.num(gd[k], 5, 120) && !(here[k] <= gd[k])) here[k] = gd[k]; Store.set('goalDays', here); }
    if (Array.isArray(data.customTexts)) {
      const own = Store.get('customTexts', []);
      data.customTexts.forEach(t => {
        if (!S.obj(t) || typeof t.id !== 'string' || !/^[\w-]{1,30}$/.test(t.id) || typeof t.text !== 'string' || own.some(o => o.id === t.id || o.text === CustomTexts.clean(S.str(t.text, CustomTexts.MAX)))) return;
        const c = { id: t.id, title: CustomTexts.clean(S.str(t.title, 100)) || 'Eigener Text', text: CustomTexts.clean(S.str(t.text, CustomTexts.MAX)), source: CustomTexts.clean(S.str(t.source, 300)), unlock: 0, custom: true };
        if (Number.isInteger(t.tier) && t.tier >= 1 && t.tier <= 4) c.tier = t.tier;
        if (c.text.length >= 20) own.push(c);
      });
      Store.set('customTexts', own);
    }
    const tl = S.obj(data.typedLogs);
    if (tl) {
      const ok = {};
      for (const k in tl) { const x = S.obj(tl[k]); if (x && /^[\w.-]{1,40}$/.test(k) && ['c', 's', 'e'].every(f => typeof x[f] === 'string' && x[f].length <= 50000)) ok[k] = { c: x.c, s: x.s, e: x.e }; }
      const merged = Object.assign({}, ok, Store.get('typedLogs', {}));
      const keys = Object.keys(merged);
      while (keys.length > 25) delete merged[keys.shift()];   // wie beim Speichern: nur die letzten 25
      Store.set('typedLogs', merged);
    }
    // Käufe ganz am Ende: Erst jetzt steht fest, wie viele Münzen da sind
    let unpaid = [];
    if (data.purchases) {
      const inc = S.dates(data.purchases, k => shopIds.has(k));
      if (mode === 'replace' || typeof Shop === 'undefined') Store.set('purchases', minDate(Store.get('purchases', {}), inc)); else unpaid = Shop.mergePurchases(inc);
    }
    if (typeof KeyStats !== 'undefined') KeyStats.reload();
    if (typeof Achievements !== 'undefined' && !(data.prefs && data.prefs.unlockKeep)) Achievements.keepOld(Object.keys(S.obj(data.achievements) || {}).length);
    return { unpaid, added, rejected, wrongDate, dropped, tracksLeft };
  },

  // all = true: wirklich alles, auch Profil, Käufe und jede Einstellung (beim „Ersetzen“ eines Kontos)
  clear(all) {
    if (all) Store.keys().forEach(k => Store.remove(k));
    else ['history', 'historyArchive', 'historySum', 'roundNames', 'lessons', 'lessonProgress', 'achievements', 'typedLogs', 'keystats', 'letterCount', 'finaleShown', 'raceSeen', 'orbit_progress', 'orbit_songprog', 'song_best', 'piano_best', 'story_progress', 'story_saves', 'secrets', 'flight_wish', 'goalDays', 'mergeLog', 'examDraft'].forEach(k => Store.remove(k));
    this.unsaved = false; this.dropped = null; this._names = null; this._cache = null; this._memo = {};
  }
};
// Änderungen aus einem anderen Tab übernehmen
window.addEventListener('storage', e => { if (!e.key || e.key.startsWith('tippfit_history') || e.key === 'tippfit_roundNames') { History._names = null; History.forget(); }
  // Anderes Konto in einem anderen Tab (gelöscht, ersetzt, abgemeldet): hier neu laden, sonst landen Runden beim falschen Kind
  if (!PREVIEW && ((e.key === null) || (e.key === 'tippfit_name' && e.oldValue && e.newValue !== e.oldValue))) { window.TF_LEAVE = true; clearTimeout(History._reload); History._reload = setTimeout(() => location.reload(), 600); }
});

function formatMinutes(sec) {
  const m = Math.round(sec / 60);
  if (m < 60) return m + ' min';
  return Math.floor(m / 60) + ' h ' + (m % 60) + ' min';
}

function formatDateTime(d) {
  d = new Date(d);
  return d.toLocaleDateString('de-DE') + ', ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr';
}
