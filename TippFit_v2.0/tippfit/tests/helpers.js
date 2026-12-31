// Lädt TippFit-Skripte in eine abgeschirmte Umgebung (ohne Browser).
// Es wird nur so viel vom Browser nachgebaut, wie die Rechenlogik braucht.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');

function fakeStorage() {
  const m = new Map();
  return {
    get length() { return m.size; },
    key: i => [...m.keys()][i] ?? null,
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: k => { m.delete(k); },
    clear: () => m.clear(),
    _map: m
  };
}

function load(files) {
  // tools.js wird fast überall gebraucht (Genauigkeit, erlaubte Zeichen)
  if (files.includes('js/storage.js') && !files.includes('js/tools.js')) { files = files.slice(); files.splice(files.indexOf('js/storage.js') + 1, 0, 'js/tools.js'); }
  const noop = () => {};
  const el = () => ({ style: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false }, dataset: {}, appendChild: noop,
    addEventListener: noop, setAttribute: noop, querySelector: () => null, querySelectorAll: () => [], getContext: () => null, remove: noop });
  const document = { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: el,
    addEventListener: noop, documentElement: el(), body: el(), fonts: null };
  const ctx = {
    console, Math, Date, JSON, Object, Array, String, Number, Boolean, Set, Map, Error, isFinite, parseInt, parseFloat, Promise,
    setTimeout, clearTimeout, setInterval: () => 0, clearInterval: noop,
    localStorage: fakeStorage(), sessionStorage: fakeStorage(), document,
    matchMedia: () => ({ matches: false, addEventListener: noop }),
    navigator: {}, performance: { now: () => Date.now() }
  };
  ctx.window = ctx;
  ctx.addEventListener = noop;
  vm.createContext(ctx);
  // Kleine Platzhalter für Teile, die nur mit Bildschirm Sinn haben (js/play.js, js/readable.js)
  if (!files.includes('js/play.js')) ctx.Play = { peek: {}, spot: () => ({}), hit: () => false, handy: () => false };
  if (!files.includes('js/readable.js')) ctx.Readable = { apply: noop, parse: () => [0, 0, 0], ratio: () => 5 };
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
  ctx.get = expr => vm.runInContext(expr, ctx);
  return ctx;
}

// Eine gültige Runde für Tests
function round(over = {}) {
  return Object.assign({
    id: 'r' + Math.random().toString(36).slice(2, 9), mode: 'speed', date: new Date(Date.now() - 36e5).toISOString(), seconds: 120,
    metrics: { apm: 150, acc: 96 }, extra: { keys: 300, textId: 't1' }, stats: [['Anschläge/Min', '150', 'apm']], settings: [], problems: [], newRecords: []
  }, over);
}

module.exports = { load, round, ROOT };
