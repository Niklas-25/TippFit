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

const Store = {
  get(key, fallback) {
    if (PREVIEW && PREVIEW_MEM.has(key)) return JSON.parse(PREVIEW_MEM.get(key));
    try {
      const v = localStorage.getItem('tippfit_' + key);
      return v === null ? fallback : JSON.parse(v);
    } catch (e) {
      return fallback;
    }
  },
  // Gibt true zurück, wenn gespeichert wurde. Ist der Speicher voll, wird Store.onFail einmal aufgerufen
  // (main.js zeigt dann einen Hinweis), statt den Fehler still zu verschlucken.
  set(key, value) {
    if (key === 'history' || key === 'historyArchive') History.forget();
    if (PREVIEW) { PREVIEW_MEM.set(key, JSON.stringify(value)); return true; }
    try { localStorage.setItem('tippfit_' + key, JSON.stringify(value)); return true; }
    catch (e) {
      if (!Store._failed && typeof Store.onFail === 'function') { Store._failed = true; try { Store.onFail(key, e); } catch (x) {} }
      return false;
    }
  },
  remove(key) {
    if (key === 'history' || key === 'historyArchive') History.forget();
    if (PREVIEW) { PREVIEW_MEM.set(key, 'null'); return; }
    try { localStorage.removeItem('tippfit_' + key); } catch (e) {}
  },
  onFail: null, _failed: false
};

// ---------- Einstellungen ----------
const Settings = {
  defaults: { theme: 'system', music: 50, sfx: 70, sfxPack: 'classic', latency: 0, dailyGoal: 20, bgm: 'off', motion: 'on', perf: 'off', perfDetail: 50, perfFps: 30, bgInGame: 'off', liveSky: 'off', beatEngine: 'quasar53', beatEngineOrbit: 'quasar53', syncSong: 0 },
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
const METRIC_LIMITS = { acc: 100, hitRate: 100, apm: 1500, wpm: 300, reaction: 60000, score: 1e8, level: 100000, dist: 1e6 };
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

  return { num, str, plain, obj, round, dates, validDate };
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
// Ältere Runden kommen platzsparend ins Archiv ('historyArchive'): ohne diese Einzelheiten, aber mit allen
// Werten, die für Rekorde, Erfolge, Münzen, Kalender und Freischaltungen gebraucht werden.
// Bis Version 17 wurden alte Runden gelöscht – dadurch sanken Münzen und große Erfolge waren unerreichbar.
const HISTORY_DETAIL = 1500;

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
    for (const k of Object.keys(pb).slice(0, 200)) { const x = S.obj(pb[k]); if (!x || !id.test(k) || k in Object.prototype) continue; const o = S.obj(here[k]) || {}; here[k] = { pct: Math.max(num(o.pct, 100), num(x.pct, 100)), tempo: Math.max(num1(o.tempo), num1(x.tempo)) }; }
    Store.set('piano_best', here);
  }
  if (S.obj(data.secrets)) Store.set('secrets', Object.assign(S.dates(data.secrets, k => id.test(k)), keep ? Store.get('secrets', {}) : {}));
  if (Array.isArray(data.flightWish)) Store.set('flight_wish', [...new Set((keep ? Store.get('flight_wish', []) : []).concat(data.flightWish.filter(x => typeof x === 'string' && x.length <= 8 && !/[<>&"']/.test(x))))].slice(0, 200));
}

const History = {
  _cache: null,
  forget() { this._cache = null; },

  // Archiv-Format: [id, Modus, Datum (Sekunden), Dauer, Messwerte, Extras, Sterne, Rekorde, Detail, ungeprüft]
  pack(s) {
    const ex = {};
    for (const k in (s.extra || {})) { const v = s.extra[k]; if (typeof v === 'number' || typeof v === 'boolean' || (typeof v === 'string' && v.length <= 40)) ex[k] = v; }
    return [s.id, s.mode, Math.round(Date.parse(s.date) / 1000), s.seconds || 0, s.metrics || {}, ex,
      s.stars === undefined ? null : s.stars, (s.newRecords && s.newRecords.length) ? s.newRecords : 0, s.detail || '', s.unverified ? 1 : 0];
  },
  unpack(a) {
    if (!Array.isArray(a) || !MODES[a[1]]) return null;
    const s = { id: a[0], mode: a[1], date: new Date(a[2] * 1000).toISOString(), seconds: a[3], metrics: a[4] || {}, extra: a[5] || {},
      newRecords: Array.isArray(a[7]) ? a[7] : [], detail: a[8] || '', stats: [], settings: [], problems: [], archived: true };
    if (a[6] !== null && a[6] !== undefined) s.stars = a[6];
    if (a[9]) s.unverified = true;
    return s;
  },
  _load() {
    if (!this._cache) {
      const arch = Store.get('historyArchive', []), rec = Store.get('history', []);
      this._cache = (Array.isArray(arch) ? arch.map(a => this.unpack(a)).filter(Boolean) : []).concat(Array.isArray(rec) ? rec : []);
    }
    return this._cache;
  },
  // Speichert die ganze Liste (sortiert, alt → neu): ältere Runden ins Archiv, die neuesten mit Einzelheiten
  _save(list) {
    const cut = Math.max(0, list.length - HISTORY_DETAIL);
    const ok = Store.set('historyArchive', list.slice(0, cut).map(s => this.pack(s))) & Store.set('history', list.slice(cut));
    this._cache = null;
    return !!ok;
  },

  // Alle Runden (auch archivierte), alt → neu. Archivierte haben archived: true und keine Einzelheiten.
  all() { return this._load().slice(); },
  // Anzahl ohne Kopie (schnell)
  count() { return this._load().length; },
  forMode(mode) { return this._load().filter(s => s.mode === mode); },

  // Bestwert eines Messwerts in einem Modus (oder null)
  best(mode, metric, list) {
    const better = MODES[mode].metrics[metric].better;
    const vals = (list || this.forMode(mode)).map(s => s.metrics[metric]).filter(v => typeof v === 'number' && v > 0);
    if (!vals.length) return null;
    return better === 'low' ? Math.min(...vals) : Math.max(...vals);
  },

  // Durchschnitt der letzten n Runden (Standard 100) – wächst mit dem Üben, alte Runden fallen heraus
  avg(mode, metric, list, n = 100) {
    const vals = (list || this.forMode(mode)).map(s => s.metrics[metric]).filter(v => typeof v === 'number' && v > 0).slice(-n);
    if (!vals.length) return null;
    const a = vals.reduce((x, y) => x + y, 0) / vals.length;
    return { v: a >= 100 ? Math.round(a) : Math.round(a * 10) / 10, n: vals.length };
  },

  // Speichert eine Runde. Gibt die Messwerte zurück, die ein neuer persönlicher Rekord sind.
  add(session) {
    const list = this.all();
    const before = list.filter(s => s.mode === session.mode);
    const newRecords = [];
    for (const m in MODES[session.mode].metrics) {
      const v = session.metrics[m];
      if (typeof v !== 'number' || v <= 0) continue;
      const old = this.best(session.mode, m, before);
      const better = MODES[session.mode].metrics[m].better;
      if (old !== null && (better === 'low' ? v < old : v > old)) newRecords.push(m);
    }
    session.id = Date.now() + '-' + Math.random().toString(36).slice(2, 7);
    session.newRecords = newRecords;
    list.push(session);
    this._save(list);
    return newRecords;
  },

  // Übungszeit in Sekunden (optional ab einem Zeitpunkt)
  practiceSeconds(since) {
    return this._load().filter(s => !since || new Date(s.date) >= since).reduce((a, s) => a + (s.seconds || 0), 0);
  },

  // Wie viele Tage in Folge (bis heute oder gestern) wurde geübt?
  streak() {
    const days = new Set(this._load().map(s => new Date(s.date).toDateString()));
    let d = new Date();
    if (!days.has(d.toDateString())) d.setDate(d.getDate() - 1);
    let n = 0;
    while (days.has(d.toDateString())) { n++; d.setDate(d.getDate() - 1); }
    return n;
  },

  exportData() {
    const data = {
      app: 'TippFit', version: 4, exported: new Date().toISOString(),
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
      // Einstellungen (ohne Ton-Verzögerung – die hängt vom Gerät ab)
      settings: (() => { const st = Settings.get(); return { theme: st.theme, sfxPack: st.sfxPack, music: st.music, sfx: st.sfx, dailyGoal: st.dailyGoal, beatEngine: st.beatEngine, beatEngineOrbit: st.beatEngineOrbit, syncSong: st.syncSong }; })(),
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
  // Gibt { added, rejected } zurück.
  importData(data, mode = 'merge', opts = {}) {
    if (!data || data.app !== 'TippFit' || !Array.isArray(data.history)) throw new Error('Keine TippFit-Datei');
    const S = Sanitize;
    // Erst alles prüfen, dann erst etwas im Browser ändern
    const incoming = [];
    let rejected = 0;
    for (const raw of data.history) {
      const s = S.round(raw);
      if (!s) { rejected++; continue; }
      if (opts.unverified) s.unverified = true;
      incoming.push(s);
    }
    if (typeof KeyStats !== 'undefined') KeyStats.save();   // Beim Zusammenführen auch die letzten Anschläge behalten
    if (mode === 'replace') this.clear(true);
    const list = this.all();
    const ids = new Set(list.map(s => s.id));
    let added = 0;
    for (const s of incoming) if (!ids.has(s.id)) { list.push(s); ids.add(s.id); added++; }
    list.sort((a, b) => new Date(a.date) - new Date(b.date));
    this._save(list);

    const lessonIds = new Set(typeof LEVELS !== 'undefined' ? LEVELS.map(l => l.id) : []);
    const lessons = Store.get('lessonProgress', {});
    const inLessons = S.obj(data.lessons) || {};
    for (const k in inLessons) {
      if (!lessonIds.has(k) && k !== 'training') continue;    // altes Format (Version 2) oder unbekannt
      const n = S.obj(inLessons[k]);
      if (!n || !Number.isInteger(n.stars) || n.stars < 0 || n.stars > 3 || (n.apm !== undefined && !S.num(n.apm, 0, METRIC_LIMITS.apm))) continue;
      const o = lessons[k];
      if (!o || n.stars > o.stars || (n.stars === o.stars && n.apm > o.apm)) lessons[k] = S.plain(n);
    }
    Store.set('lessonProgress', lessons);
    // bei Erfolgen und Käufen zählt das frühere Datum; nur Erfolge und Artikel, die es wirklich gibt
    const minDate = (a, b) => { const out = Object.assign({}, a); for (const k in b) if (!out[k] || b[k] < out[k]) out[k] = b[k]; return out; };
    const achIds = new Set(typeof Achievements !== 'undefined' ? Achievements.LIST.map(a => a.id) : []);
    Store.set('achievements', minDate(Store.get('achievements', {}), S.dates(data.achievements, k => achIds.has(k))));
    const shopIds = new Set(typeof Shop !== 'undefined' ? Shop.ITEMS.map(i => i.id) : []);
    if (data.purchases) Store.set('purchases', minDate(Store.get('purchases', {}), S.dates(data.purchases, k => shopIds.has(k))));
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
        if (!cur || cur.pct < r.pct) here[k] = Object.assign({}, here[k], { rhythm: { pct: Math.round(r.pct), score: Math.max(0, Math.min(1e7, Math.round(+r.score || 0))), tempo: Math.max(10, Math.min(400, Math.round((+r.tempo || 100) * 10) / 10)), date: S.validDate(r.date) ? r.date : new Date().toISOString() } });
      }
      Store.set('song_best', here);
    }
    // v23: eigene Strecken aus dem Baukasten (alte Winkel-Strecke aus Version 22 wird umgewandelt)
    const inTracks = (Array.isArray(data.orbitTracks) ? data.orbitTracks.slice(0, 30) : []).concat(S.obj(data.orbitCustom) ? [data.orbitCustom] : []);
    if (inTracks.length && typeof Orbit !== 'undefined') {
      const list = mode === 'replace' ? [] : Orbit.tracks().slice();
      for (const raw of inTracks) {
        const o = S.obj(raw);
        if (!o) continue;
        let t; try { t = Orbit.cleanTrack(o); } catch (e) { continue; }
        if (list.some(x => x.id === t.id || (x.name === t.name && JSON.stringify(x.steps) === JSON.stringify(t.steps)))) continue;
        list.push(t);
      }
      Store.set('orbit_tracks', list.slice(0, 30));
    }
    // v23: eigenes Buch der Bibliothek (beim Zusammenführen werden neue Seiten hinten angehängt)
    const lj = S.obj(data.libraryJournal);
    if (lj && Array.isArray(lj.pages)) {
      const pages = lj.pages.slice(0, 200).map(x => typeof x === 'string' ? x.slice(0, 3000) : '');
      const here = Store.get('library_journal', null), mine = here && Array.isArray(here.pages) ? here.pages : [];
      let out;
      if (mode === 'replace' || !mine.some(x => x.trim())) out = pages;
      else { out = mine.slice(); const have = new Set(mine.filter(x => x.trim())); pages.forEach(x => { if (x.trim() && !have.has(x)) out.push(x); }); }
      if (out.length % 2) out.push('');
      Store.set('library_journal', { pages: out.slice(0, 200), updated: S.validDate(lj.updated) ? lj.updated : new Date().toISOString() });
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
        const ok = {};
        if (THEMES.some(t => t[0] === st.theme)) ok.theme = st.theme;
        if (typeof st.sfxPack === 'string' && typeof Sound !== 'undefined' && Sound.PACKS()[st.sfxPack]) ok.sfxPack = st.sfxPack;
        if (S.num(st.music, 0, 100)) ok.music = st.music;
        if (S.num(st.sfx, 0, 100)) ok.sfx = st.sfx;
        if (S.num(st.dailyGoal, 10, 120)) ok.dailyGoal = st.dailyGoal;
        const ENG = ['v1', 'v2', 'pulsar', 'nova41', 'nova42', 'nova43', 'quasar53', 'quasar54'], up = e => e === 'quasar51' || e === 'quasar52' ? 'quasar53' : e;
        if (ENG.includes(up(st.beatEngine))) ok.beatEngine = up(st.beatEngine);
        if (ENG.includes(up(st.beatEngineOrbit))) ok.beatEngineOrbit = up(st.beatEngineOrbit);
        if (Number.isFinite(st.syncSong) && Math.abs(st.syncSong) <= 150) ok.syncSong = Math.round(st.syncSong);
        Settings.set(ok);
      }
      const gs = S.obj(data.gameSettings);
      if (gs) for (const m in gs) if (Object.prototype.hasOwnProperty.call(MODES, m) && S.obj(gs[m])) Store.set('setup_' + m, S.plain(gs[m]));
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
    if (Array.isArray(data.customTexts)) {
      const own = Store.get('customTexts', []);
      data.customTexts.forEach(t => {
        if (!S.obj(t) || typeof t.id !== 'string' || !/^[\w-]{1,30}$/.test(t.id) || typeof t.text !== 'string' || own.some(o => o.id === t.id)) return;
        const c = { id: t.id, title: CustomTexts.clean(S.str(t.title, 100)) || 'Eigener Text', text: CustomTexts.clean(S.str(t.text, 20000)), source: CustomTexts.clean(S.str(t.source, 300)), unlock: 0, custom: true };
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
    if (typeof KeyStats !== 'undefined') KeyStats.reload();
    return { added, rejected };
  },

  // all = true: auch Profil, Käufe und Einstellungen (beim „Ersetzen“ eines Kontos)
  clear(all) {
    ['history', 'historyArchive', 'lessons', 'lessonProgress', 'achievements', 'typedLogs', 'keystats', 'letterCount', 'finaleShown', 'raceSeen', 'orbit_progress', 'orbit_songprog', 'song_best', 'piano_best', 'story_progress', 'story_saves', 'secrets', 'flight_wish'].forEach(k => Store.remove(k));
    if (all) ['purchases', 'name', 'klasse', 'avatar', 'seenAch', 'garage', 'hangar', 'story_own', 'orbit_custom', 'orbit_tracks', 'library_journal', 'customTexts', 'weak_int', 'lessonOptions', 'bgx_dayLoc']
      .concat(Object.keys(MODES).map(m => 'setup_' + m)).forEach(k => Store.remove(k));
    this._cache = null;
  }
};
// Änderungen aus einem anderen Tab übernehmen
window.addEventListener('storage', e => { if (!e.key || e.key.startsWith('tippfit_history')) History.forget(); });

function formatMinutes(sec) {
  const m = Math.round(sec / 60);
  if (m < 60) return m + ' min';
  return Math.floor(m / 60) + ' h ' + (m % 60) + ' min';
}

function formatDateTime(d) {
  d = new Date(d);
  return d.toLocaleDateString('de-DE') + ', ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr';
}
