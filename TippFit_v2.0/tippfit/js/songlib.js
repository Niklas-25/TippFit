// =====================================================================
// EIGENE LIEDER (Musikdateien) für Takt-Tasten
// Die Dateien werden im Browser gespeichert (IndexedDB) – nur auf diesem
// Rechner. Die Steine werden automatisch aus der Musik berechnet.
// =====================================================================

const SongLib = (() => {
  const DB = 'tippfit_songs';
  let db = null;
  let metas = [];          // Liste für die Auswahl (wird beim Start geladen)
  const analysisCache = {};

  function open() {
    if (db) return Promise.resolve(db);
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error('Kein IndexedDB'));
      const req = indexedDB.open(DB, 2);
      req.onupgradeneeded = () => {
        const d = req.result, have = n => d.objectStoreNames.contains(n);
        if (!have('files')) d.createObjectStore('files');
        if (!have('meta')) d.createObjectStore('meta', { keyPath: 'id' });
        if (!have('ana')) d.createObjectStore('ana');   // v2.4: fertige Takt-Analysen (Spiele starten sofort)
      };
      // Ein anderer Tab will die Datenbank löschen: hier schließen, sonst hängt er
      req.onsuccess = () => { db = req.result; db.onversionchange = () => { db.close(); db = null; }; resolve(db); };
      req.onerror = () => reject(req.error);
    });
  }

  function close() { if (db) { db.close(); db = null; } }

  function tx(store, mode, fn) {
    return open().then(d => new Promise((resolve, reject) => {
      const t = d.transaction(store, mode);
      const r = fn(t.objectStore(store));
      t.oncomplete = () => resolve(r && r.result);
      t.onerror = () => reject(t.error);
    }));
  }

  function refresh() {
    return open().then(d => new Promise(resolve => {
      const r = d.transaction('meta').objectStore('meta').getAll();
      r.onsuccess = () => { metas = r.result.sort((a, b) => a.created.localeCompare(b.created)); metas.forEach(migrate); resolve(metas); rateMissing(); };
      r.onerror = () => resolve(metas);
    })).catch(() => metas);
  }

  // Schwierigkeit eines eigenen Liedes – auf derselben Skala wie die eingebauten Lieder
  // (Töne pro Sekunde bei 100 % Tempo, Grenzen in DIFF_TIERS). Gemessen an 16 Testliedern:
  //  • Dichte: Steine pro Sekunde Musik im hohen Level (wie viel in der Musik passiert),
  //  • Tempo: schnellere Lieder sind schwerer (√-Kurve), über 150 BPM deutlich schwerer,
  //    bei „halb erkanntem“ Tempo (kräftige Zwischenschläge unter 92 BPM) zählt das doppelte Tempo,
  //  • Wackelndes Tempo (live gespielt, Rubato) macht das Treffen schwerer.
  const refined = an => typeof Quasar54 !== 'undefined' ? Quasar54.refine(an) : an;   // Quasar 5.4: eigenes Schlag-Raster
  function rateInfo(an, duration, render) {
    if (!an || !an.beats || an.beats.length < 4) return { nps: 1.6, bpm: 0 };
    if (render === 'quasar54') an = refined(an);
    const active = an.beats.filter(b => b.e >= 0.015 && b.t > 0.25 && b.t < duration - 0.25).length;
    const span = Math.max(4, active * an.beatLen);
    const evs = events(an, 8, duration, { holds: false, render });
    const dens = evs.length / span;
    const bpm = 60 / an.beatLen;
    const feel = an.engine !== 'v2' && an.engine !== 'v3' && bpm < 92 && an.halfMedian >= an.median * 0.5 ? bpm * 2 : bpm;
    const speed = Math.pow(Math.max(50, Math.min(220, feel)) / 110, 0.55) * (feel > 150 ? Math.pow(feel / 150, 1.5) : 1);
    const wobble = 1 + Math.min(0.3, (an.stability || 0) * 3);
    // v2.4: Planeten-Tanz – Schwierigkeit nach Tempo und Tempo-Wechseln (eigene Skala 1–5)
    const bp = an.beats.map(b => b.bpm || bpm), chg = bp.filter((v, i) => i && Math.abs(v / bp[i - 1] - 1) > 0.06).length;
    const orbit = Math.max(1, Math.min(5, Math.round((bpm - 60) / 30 + Math.min(1.5, chg / 4) + (an.stability || 0) * 8)));
    if (render === 'quasar54' && an.onsets && typeof Quasar54 !== 'undefined') { const q = Quasar54.rating(an, duration); if (q) return { nps: q.nps, bpm: Math.round(bpm), orbit }; }
    let nps = Math.round(0.81 * dens * speed * wobble * 100) / 100;
    // v2.6: viele sehr schnelle Folgen (Abstand unter 0,16 s) → „extrem schwer“
    if (an.engine === 'v3') { let fast = 0; for (let i = 1; i < evs.length; i++) if (evs[i].t - evs[i - 1].t < 0.16) fast++; if (fast > evs.length * 0.12) nps = Math.max(nps, 3.9); }
    return { nps, bpm: Math.round(bpm), orbit };
  }

  // ---------- v2.5: Versionen der Takt-Erkennung ----------
  // 🌟 Pulsar = die erste Erkennung (bis 2.3). 💫 Nova = die gründliche Erkennung aus 2.4;
  // die Nova-Versionen teilen sich dieselbe Analyse und setzen nur die Steine anders:
  //   4.1 = wie in 2.4 (Bass + Schläge, wenig Zwischentöne), 4.2 = mehr Zwischentöne (Standard),
  //   4.3 = sehr voll: auch Melodie, Gesang, Synthie; viele Steine, gleichzeitige Töne auf beide Hände.
  // Gewählt wird je Spiel (Takt-Tasten / Planeten-Tanz): global in den Einstellungen,
  // je Lied unter „erweitert“, und für eine Runde im Spielmenü.
  // v2.8: 🌀 Quasar 5.4 – dieselbe Analyse wie 5.3, eigenes Raster und eigene Stein-Auswahl (js/quasar54.js)
  // v2.7: 🌀 Quasar 5.3 – findet jeden echten Anschlag, Steine folgen dem Lied (ersetzt Quasar 5.1 und 5.2 KI)
  const ENGINES = { pulsar: '🌟 Pulsar', nova41: '💫 Nova 4.1', nova42: '✨ Nova 4.2', nova43: '🌠 Nova 4.3', quasar53: '🌀 Quasar 5.3', quasar54: '🌀 Quasar 5.4' };
  const ENGINE_INFO = {
    pulsar: 'die erste Erkennung (bis Version 2.3), schnell und einfach',
    nova41: 'gründlich, folgt Tempo-Wechseln und dem Bass, wenig Zwischentöne',
    nova42: 'wie Nova 4.1, aber mit deutlich mehr Zwischentönen',
    nova43: 'sehr voll: auch Melodie, Gesang und Synthie – viele Steine, gleichzeitige Töne auf beide Hände verteilt',
    quasar53: 'die beste (Standard): findet jeden echten Anschlag (Bassdrum, Snare, Bass, Melodie, Gesang) – ohne Ton kein Stein; die Steine folgen dem Lied: ruhige Stellen ruhig, Drops voll; Erkennung dauert etwas länger',
    quasar54: 'neu: wie 5.3, aber mit weniger Steinen und gleichmäßiger verteilter Schwierigkeit; besser bei Swing, leisen Liedern und Liedern mit Pausen; schon mit 5.3 erkannte Lieder sind sofort bereit'
  };
  const DEFAULT_ENGINE = 'quasar53';
  const GAMES_E = ['rhythm', 'orbit'];
  const anaOf = e => e === 'pulsar' ? 'v1' : e.startsWith('quasar') ? 'v3' : 'v2';
  const engOfAna = a => a === 'v1' ? 'pulsar' : a === 'v3' ? 'quasar53' : 'nova42';
  const RATE_V = 5;   // Version der Bewertung für Pulsar
  const RV = e => (e === 'pulsar' ? RATE_V : e === 'quasar54' ? 'q5-4-1' : e.startsWith('quasar') ? 'q5-3-' + e : 'b2-2-' + e) + '|p1';   // … für Nova und Quasar
  const norm = e => e === 'v1' ? 'pulsar' : e === 'v2' ? 'nova41' : e === 'quasar51' || e === 'quasar52' ? 'quasar53' : ENGINES[e] ? e : null;   // 2.7: Quasar 5.1/5.2 → 5.3
  function globalEngine(game = 'rhythm') {
    const st = typeof Settings !== 'undefined' ? Settings.get() : {};
    const e = game === 'orbit' ? st.beatEngineOrbit : st.beatEngine;
    return e === 'v2' ? DEFAULT_ENGINE : norm(e) || DEFAULT_ENGINE;   // „v2“ war bis 2.4 der Standard
  }
  // override: Wahl im Spielmenü für eine Runde ('auto' = wie eingestellt)
  function engineFor(meta, game = 'rhythm', override) {
    if (override && norm(override)) return norm(override);
    const own = meta && meta.eng && norm(meta.eng[game]);
    return own || globalEngine(game);
  }
  // alte Angaben (bis 2.4) übernehmen: engine 'v1'/'v2' gilt für beide Spiele; Bewertung → rates
  function migrate(m) {
    if (!m.eng && (m.engine === 'v1' || m.engine === 'v2')) m.eng = { rhythm: norm(m.engine), orbit: norm(m.engine) };
    delete m.engine;
    if (!m.rates) m.rates = {};
    if (typeof m.nps === 'number' && (m.rv === 'b2-1' || m.rv === RATE_V)) {
      const e = m.rv === RATE_V ? 'pulsar' : 'nova41';
      if (!m.rates[e]) m.rates[e] = { nps: m.nps, bpm: m.bpm, orbit: m.orbit, rv: RV(e) };
    }
    delete m.nps; delete m.rv; delete m.bpm; delete m.orbit;
    return m;
  }
  // Bewertung (Schwierigkeit, BPM, Planeten-Stufe) für ein Spiel – null, solange sie fehlt
  function rate(meta, game = 'rhythm', override) {
    if (!meta || meta.missing || !meta.rates) return null;
    const e = engineFor(meta, game, override), r = meta.rates[e];
    return r && r.rv === RV(e) && typeof r.nps === 'number' ? r : null;
  }
  function tier(meta, game, override) { const r = rate(meta, game, override); return r ? tierOf(r.nps) : null; }
  function uses(meta, game) { return !meta.missing && (!meta.use || meta.use[game] !== false); }
  // Auswahl fürs Spielmenü
  // Im Alltag reichen zwei: „genau“ und „einfacher“. Die älteren Erkennungen stehen unter „erweitert“.
  const SIMPLE = { quasar53: '🎯 genau', quasar54: '🙂 einfacher (weniger Steine)' };
  const engineName = e => SIMPLE[e] || ENGINES[e];
  const engineChoices = game => [['auto', `wie eingestellt (${engineName(globalEngine(game))})`]].concat(Object.keys(SIMPLE).map(e => [e, SIMPLE[e]]),
    [['group', 'Ältere Erkennungen']], Object.keys(ENGINES).filter(e => !SIMPLE[e]).map(e => [e, ENGINES[e]]));
  // Welche Versionen braucht ein Lied (je Spiel die eingestellte)?
  const needed = m => [...new Set(GAMES_E.map(g => engineFor(m, g)))];
  const missingRates = m => needed(m).filter(e => !(m.rates && m.rates[e] && m.rates[e].rv === RV(e)));

  // ---------- v2.4: Takt-Erkennung im Hintergrund (Warteschlange) ----------
  // Man kann währenddessen alles andere machen, auch spielen. Fortschritt: SongLib.job,
  // Ereignisse „songlib-progress“ und „songlib-done“ (dann zeigt js/songjobs.js einen Hinweis).
  const queue = [];
  let job = null;
  function enqueue(id) { if (!queue.includes(id) && !(job && job.id === id)) queue.push(id); runQueue(); }
  async function runQueue() {
    if (job || !queue.length) return;
    const id = queue.shift(), m = metas.find(x => x.id === id);
    if (!m || m.missing) { runQueue(); return; }
    const want = missingRates(m), anas = [...new Set(want.map(anaOf))];
    if (!anas.length) { runQueue(); return; }
    if (m.duration > MAX_SEC + 60) { await reject(id, TOO_LONG); runQueue(); return; }
    job = { id, title: m.title || 'Eigenes Lied', p: 0, engine: want[0] };
    const tell = () => window.dispatchEvent(new CustomEvent('songlib-progress', { detail: job }));
    tell();
    try {
      const buf = await loadBuffer(id);
      const bad = soundCheck(buf); if (bad) throw new SongError(bad);
      const got = {}; let noTrack = '';
      for (let k = 0; k < anas.length; k++) {
        const an = await analyze(id, buf, { engine: engOfAna(anas[k]), progress: p => { if (job) { job.p = (k + p) / anas.length; tell(); } } });
        // alle Versionen, die diese Analyse nutzen, gleich mit bewerten (dann geht Umschalten sofort)
        for (const e of Object.keys(ENGINES).filter(x => anaOf(x) === anas[k])) {
          got[e] = Object.assign(rateInfo(an, buf.duration, e), { rv: RV(e) });
          // Planeten-Tanz: Die Stufe kommt aus den Tasten pro Sekunde der fertigen Strecke
          try { const t = trackRate(m, an, buf.duration, e); if (t) { got[e].orbit = t.stage; got[e].kps = t.kps; } else got[e].orbit = 0; }
          catch (err) { got[e].orbit = 0; }
          await new Promise(r => setTimeout(r, 0));   // Seite bleibt bedienbar
        }
        // Reichen die Steine für ein Spiel? (gemessen im dichtesten Level)
        const own = engineFor(m, 'rhythm'), e0 = anaOf(own) === anas[k] ? own : null;
        if (e0 && stonesPerMin(an, buf.duration, e0) < MIN_STONES) throw new SongError(FEW_STONES);
        const eo = engineFor(m, 'orbit'); if (got[eo] && !got[eo].orbit) noTrack = eo;
      }
      // v2.5: in die aktuelle Angabe schreiben – wurde inzwischen ein anderes Lied hinzugefügt, ist die Liste neu geladen
      // (sonst ging die Bewertung verloren); wurde das Lied entfernt, nichts mehr speichern
      const live = metas.find(x => x.id === id);
      if (!live) await dropAnalyses(id);   // Lied inzwischen gelöscht: auch keine Reste behalten, kein „ist bereit“
      else {
        live.rates = Object.assign({}, live.rates, got);
        if (noTrack) live.use = Object.assign({ rhythm: true }, live.use, { orbit: false });
        await tx('meta', 'readwrite', st => st.put(live));
      }
      if (live) window.dispatchEvent(new CustomEvent('songlib-done', { detail: { meta: live, engine: job.engine } }));
      window.dispatchEvent(new Event('songlib-rated'));
    } catch (e) {
      // Lied lässt sich nicht erkennen: ganz entfernen und groß Bescheid sagen
      if (metas.some(x => x.id === id) && !(e && e.name === 'StoreError')) await reject(id, e instanceof SongError ? e.message : NO_BEAT);
    }
    job = null; tell();
    runQueue();
  }
  // Lieder ohne (passende) Bewertung im Hintergrund neu bewerten
  function rateMissing() { metas.filter(x => !x.missing && missingRates(x).length).forEach(x => enqueue(x.id)); }

  // ---------- Nur brauchbare Lieder annehmen ----------
  class SongError extends Error {}
  const MIN_SEC = 15, MAX_SEC = 15 * 60, MIN_STONES = 20;   // kürzestes und längstes Lied, Steine pro Minute
  const TOO_LONG = 'Das Lied ist länger als 15 Minuten. Schneide es kürzer oder nimm ein anderes.';
  const NO_BEAT = 'In diesem Lied wurde kein Takt gefunden.';
  const FEW_STONES = 'In diesem Lied gibt es zu wenig Töne im Takt. Es kämen kaum Steine zum Tippen.';
  const mmss = x => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`;

  // Länge laut Datei, ohne alles einzulesen (0 = unbekannt)
  function headerLength(blob) {
    return new Promise(resolve => {
      const a = document.createElement('audio'), url = URL.createObjectURL(blob);
      let t = 0;
      const end = v => { clearTimeout(t); a.onloadedmetadata = a.onerror = null; a.removeAttribute('src'); URL.revokeObjectURL(url); resolve(isFinite(v) && v > 0 ? v : 0); };
      t = setTimeout(() => end(0), 6000);
      a.preload = 'metadata'; a.onloadedmetadata = () => end(a.duration); a.onerror = () => end(0);
      a.src = url;
    });
  }
  // Stille oder zu kurz? Gibt den Grund zurück (oder '')
  function soundCheck(audio) {
    if (audio.duration < MIN_SEC) return `Das Lied ist mit ${Math.max(1, Math.round(audio.duration))} ${audio.duration < 1.5 ? "Sekunde" : "Sekunden"} zu kurz. Es muss mindestens ${MIN_SEC} Sekunden lang sein.`;
    const d = audio.getChannelData(0), d2 = audio.numberOfChannels > 1 ? audio.getChannelData(1) : d, step = Math.max(1, Math.floor(d.length / 400000));
    let loud = 0, n = 0;
    for (let i = 0; i < d.length; i += step) { n++; if (Math.abs(d[i]) > 0.004 || Math.abs(d2[i]) > 0.004) loud++; }
    return loud < n * 0.02 ? 'In dieser Datei ist fast nichts zu hören.' : '';
  }
  // Steine pro Minute im dichtesten Level
  function stonesPerMin(an, duration, render) {
    if (!an || !an.beats || an.beats.length < 4) return 0;
    return events(render === 'quasar54' ? refined(an) : an, 8, duration, { holds: false, render }).length / Math.max(0.25, duration / 60);
  }
  // Strecke für den Planeten-Tanz probeweise bauen: Tasten pro Sekunde → Stufe 1 bis 5
  const STAGES = [1.5, 2, 2.6, 3.3];
  function trackRate(m, an, duration, render) {
    if (typeof Orbit === 'undefined' || !Orbit.songLevel) return null;
    const cfg = Object.assign({ keys: 'jhfg' }, typeof Store !== 'undefined' ? Store.get('setup_orbit', {}) : {}, { diff: 'normal' });
    const lv = Orbit.songLevel(m, render === 'quasar54' ? refined(an) : an, duration, cfg, { render, rate: 1 }), t = Orbit.build(lv, cfg);
    if (!t || t.length < 12) return null;
    const kps = (t.length - 1) / Math.max(1, t[t.length - 1].T - t[0].T);
    return { kps: Math.round(kps * 100) / 100, stage: 1 + STAGES.filter(x => kps >= x).length };
  }
  // Datei einlesen und prüfen. Lange MP3s werden nach 15 Minuten abgeschnitten.
  async function readSong(file) {
    if (!file.size) throw new SongError('Die Datei ist leer.');
    let blob = file, cut = false;
    const len = await headerLength(file);
    if (len > MAX_SEC + 1) {
      if (!/\.mp3$/i.test(file.name || '') && !/mpeg|mp3/i.test(file.type || '')) throw new SongError(TOO_LONG);
      blob = file.slice(0, Math.floor(file.size * MAX_SEC / len), file.type || 'audio/mpeg'); cut = true;
    } else if (!len && file.size > 60e6) throw new SongError(TOO_LONG);
    const buf = await blob.arrayBuffer();
    let audio;
    try { audio = await Sound.audio().decodeAudioData(buf.slice(0)); }
    catch (e) { throw new SongError('Das ist keine Musikdatei. Nimm MP3, OGG oder WAV.'); }
    if (audio.duration > MAX_SEC + 60) throw new SongError(TOO_LONG);
    if (!cut && len && audio.duration < len * 0.85 - 1) throw new SongError(`Die Datei ist beschädigt: Von ${mmss(len)} Minuten lassen sich nur ${mmss(audio.duration)} abspielen.`);
    const bad = soundCheck(audio); if (bad) throw new SongError(bad);
    // Kurzer Fingerabdruck der Datei, um doppelte Lieder zu erkennen
    const b = new Uint8Array(buf), st = Math.max(1, Math.floor(b.length / 20000)); let h = 2166136261;
    for (let i = 0; i < b.length; i += st) h = Math.imul(h ^ b[i], 16777619) >>> 0;
    return { buf, audio, cut, fp: `${b.length}-${h.toString(36)}` };
  }
  // Lied wieder aus allen Listen nehmen und Bescheid sagen (die Meldung wartet, bis kein Spiel läuft)
  async function reject(id, reason) {
    const m = metas.find(x => x.id === id);
    try { await remove(id); } catch (e) { metas = metas.filter(x => x.id !== id); }
    window.dispatchEvent(new CustomEvent('songlib-done', { detail: { meta: m || {}, rejected: reason } }));
    window.dispatchEvent(new Event('songlib-rated'));
  }

  async function add(file, info) {
    // prüfen, ob die Datei brauchbar ist – die Takt-Erkennung läuft danach im Hintergrund
    const { buf, audio, cut, fp } = await readSong(file);
    const twin = metas.find(m => !m.missing && (m.fp ? m.fp === fp : m.size === buf.byteLength && m.duration === Math.round(audio.duration)));
    if (twin) throw new SongError(`Dieses Lied hast du schon: „${twin.title || 'Ohne Titel'}“.`);
    const id = 'c' + Date.now().toString(36);
    info = Object.assign({}, info); for (const k of ['title', 'artist']) if (info[k]) info[k] = String(info[k]).slice(0, 120);
    const meta = Object.assign({ id, created: new Date().toISOString(), duration: Math.round(audio.duration), size: buf.byteLength, fp, use: { rhythm: true, orbit: true } }, cut ? { cut: true } : {}, info);
    await tx('files', 'readwrite', s => s.put(new Blob([buf], { type: file.type || 'audio/mpeg' }), id));
    await tx('meta', 'readwrite', s => s.put(meta));
    await refresh();
    return meta;
  }
  // Datei zu einem Lied neu wählen (z. B. nach dem Einspielen einer Sicherung)
  async function attach(id, file) {
    const m = metas.find(x => x.id === id); if (!m) throw new Error('Lied nicht gefunden');
    const { buf, audio, fp } = await readSong(file);
    await tx('files', 'readwrite', s => s.put(new Blob([buf], { type: file.type || 'audio/mpeg' }), id));
    await dropAnalyses(id);
    delete m.missing; m.duration = Math.round(audio.duration); m.size = buf.byteLength; m.fp = fp; m.rates = {};
    await tx('meta', 'readwrite', s => s.put(m));
    await refresh();
    return m;
  }
  async function update(id, patch) {
    const m = metas.find(x => x.id === id); if (!m) return;
    Object.assign(m, patch);
    await tx('meta', 'readwrite', s => s.put(m));
    rateMissing();
    window.dispatchEvent(new Event('songlib-rated'));
  }
  // Einstellung „Takt-Erkennung“ geändert → alle betroffenen Lieder neu bewerten (im Hintergrund)
  function engineChanged() { rateMissing(); window.dispatchEvent(new Event('songlib-rated')); }

  async function dropAnalyses(id) {
    Object.keys(analysisCache).filter(k => k.startsWith(id + '|')).forEach(k => delete analysisCache[k]);
    try {
      await open().then(d => new Promise(resolve => {
        const t = d.transaction('ana', 'readwrite'), st = t.objectStore('ana'), r = st.openCursor();
        r.onsuccess = () => { const c = r.result; if (!c) return; if (String(c.key).startsWith(id + '|')) c.delete(); c.continue(); };
        t.oncomplete = resolve; t.onerror = resolve;
      }));
    } catch (e) { /* egal */ }
  }
  async function remove(id) {
    await tx('files', 'readwrite', s => s.delete(id));
    await tx('meta', 'readwrite', s => s.delete(id));
    await dropAnalyses(id);
    const qi = queue.indexOf(id); if (qi >= 0) queue.splice(qi, 1);
    await refresh();
  }

  // ---------- v2.5: „Drop“ finden – die Stelle, an der die Musik am stärksten einsetzt ----------
  // Lautstärke je Schlag (e, sonst Stärke s), 8 Schläge danach minus 8 davor (+ etwas Lautstärke danach).
  // Rückgabe: Abschnitt {a, b} in Sekunden, beginnt 2 Schläge vor dem Einsatz.
  // v2.7 (Quasar 5.3): Drop-Suche am Lautstärke- und Bassverlauf (10 Werte/s).
  // Ein Drop ist der Moment, in dem nach einem Aufbau (Bass weg, Lautstärke fällt oder steigt an) Bass und
  // Lautstärke schlagartig voll einsetzen – meist nach einem schon kräftigen Teil. Bewertet je Schlag:
  // Bass-Sprung (3 s danach gegen 2,5 s davor) + Lautstärke-Sprung + wie voll das Lied vorher schon war.
  // Unter den fast gleich starken Stellen (≥ 90 % der stärksten) gilt die erste – der erste große Drop.
  function dropCands(an, duration) {
    const E = an && an.env, B = (an && an.beats) || [];
    if (!E || !E.lo || !E.e || E.e.length < 200 || B.length < 24) return null;
    const fps = E.fps || 10, n = E.e.length, dur = duration || n / fps;
    const lp = E.lo.slice().sort((x, y) => x - y)[Math.floor(n * 0.95)] || 1;
    const sm = (a, w) => { const c = [0]; for (let i = 0; i < a.length; i++) c.push(c[i] + a[i]); return a.map((_, i) => { const lo = Math.max(0, i - w), hi = Math.min(a.length, i + w + 1); return (c[hi] - c[lo]) / (hi - lo); }); };
    const LO = sm(E.lo.map(v => v / lp), 1), EE = sm(Array.from(E.e), 1);
    const mean = (a, t0, t1) => { let s = 0, c = 0; for (let i = Math.max(0, Math.round(t0 * fps)); i < Math.min(n, Math.round(t1 * fps)); i++) { s += a[i]; c++; } return c ? s / c : 0; };
    const cand = [];
    for (const b of B) {
      const t = b.t; if (t < 6 || t > dur - 8) continue;
      const A = mean(LO, t, t + 3), AE = mean(EE, t, t + 3), Bf = mean(LO, t - 2.5, t), BE = mean(EE, t - 2.5, t), pre = mean(EE, t - 16, t - 5);
      cand.push({ t, A, AE, sc: (A - Bf) + (AE - BE) + 0.5 * Math.min(pre, AE) });
    }
    if (!cand.length) return null;
    // Spitzen mindestens 6 s auseinander
    const pk = []; for (const c of cand.slice().sort((x, y) => y.sc - x.sc)) { if (pk.every(p => Math.abs(p.t - c.t) > 6)) pk.push(c); if (pk.length >= 12) break; }
    return { pk, LO, EE, mean, beatLen: an.beatLen || 0.5 };
  }
  function findDrop(an, duration) {
    const dc = dropCands(an, duration); if (!dc) return null;
    const { pk, LO, EE, mean } = dc, best = pk[0];
    if (best.sc < 0.45) return null;                                            // kein deutlicher Drop im Lied
    // unter den fast gleich starken die erste
    const d = pk.filter(p => p.sc >= 0.9 * best.sc).sort((x, y) => x.t - y.t)[0];
    const an_ = { beatLen: dc.beatLen };
    // Beginn des Aufbaus: der letzte volle Moment vor dem Drop (höchstens 16 s davor)
    let build = d.t - 16 * an_.beatLen;
    for (let t = d.t - 1; t >= Math.max(0, d.t - 16); t -= 0.1) { if (mean(EE, t - 0.3, t + 0.3) >= 0.7 * d.AE && mean(LO, t - 0.3, t + 0.3) >= 0.5 * d.A) { build = t; break; } }
    return { t: d.t, build, score: d.sc };
  }
  // alle kräftigen Drops (für das Wackeln im Planeten-Tanz): mindestens 75 % des stärksten und deutlich (≥ 1)
  function findDrops(an, duration) {
    const dc = dropCands(an, duration); if (!dc || dc.pk[0].sc < 1) return [];
    return dc.pk.filter(p => p.sc >= Math.max(1, 0.75 * dc.pk[0].sc)).sort((x, y) => x.t - y.t).map(p => ({ t: p.t, score: p.sc }));
  }
  function dropAt(an, duration, len = 12) {
    const B = (an && an.beats) || [], bl = (an && an.beatLen) || 0.5, n = B.length;
    const dur = duration || (n ? B[n - 1].t + 1 : 0);
    const clamp = a => { a = Math.max(0, Math.min(a, dur - len)); return { a, b: Math.min(dur, a + len) }; };
    const fd = findDrop(an, dur);
    if (fd) return Object.assign(clamp(fd.t - Math.min(len * 0.35, Math.max(2 * bl, fd.t - fd.build))), { drop: fd.t, build: fd.build });
    if (n < 24) return clamp(dur * 0.35);
    const v = B.map(x => typeof x.e === 'number' ? x.e : x.s || 0);
    const cs = [0]; v.forEach(x => cs.push(cs[cs.length - 1] + x));
    const mean = (i, j) => (cs[j] - cs[i]) / Math.max(1, j - i);
    let best = -1e9, bi = Math.floor(n * 0.35);
    for (let i = 8; i <= n - 12; i++) {
      if (B[i].t < 6 || B[i].t > dur - len) continue;
      const after = mean(i, Math.min(n, i + 8)), before = mean(i - 8, i);
      const sc = after - before + 0.5 * after - (B[i].t / dur > 0.85 ? 0.1 : 0);
      if (sc > best) { best = sc; bi = i; }
    }
    return clamp(B[bi].t - 2 * bl);
  }

  // ---------- v2.5: Bestwerte je Lied ----------
  // Takt-Tasten: beste Treffer-Quote eines ganz gespielten Lied-Levels; Planeten-Tanz: Sterne (orbit_songprog)
  function recordBest(id, game, r) {
    const all = Store.get('song_best', {}), e = all[id] = Object.assign({}, all[id]), cur = e[game];
    if (!cur || r.pct > cur.pct || (r.pct === cur.pct && r.score > cur.score)) { e[game] = Object.assign({}, r, { date: new Date().toISOString() }); Store.set('song_best', all); return true; }
    return false;
  }
  function bestOf(id) {
    const b = Store.get('song_best', {})[id] || {}, o = Store.get('orbit_songprog', {})[id] || null;
    return { rhythm: b.rhythm || null, orbit: o };
  }

  // ---------- v2.4: Lieder in der Sicherung („Fortschritt sichern“) ----------
  // Mitgenommen werden nur die Angaben (Titel, Quelle, Einstellungen) – nicht die Musikdatei.
  // Beim Einspielen erscheinen fehlende Lieder mit „Datei neu wählen“.
  const META_KEYS = ['id', 'created', 'title', 'artist', 'link', 'credit', 'duration', 'size', 'eng', 'use', 'offset'];
  function exportMetas() { return metas.map(m => Object.fromEntries(META_KEYS.filter(k => m[k] !== undefined).map(k => [k, m[k]]))); }
  async function importMetas(list) {
    if (!Array.isArray(list)) return 0;
    let n = 0;
    const str = (v, max) => typeof v === 'string' ? v.slice(0, max) : undefined;
    for (const raw of list.slice(0, 200)) {
      if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string' || !/^c[a-z0-9]{3,16}$/.test(raw.id)) continue;
      const sameName = metas.find(x => (x.title || '') === (raw.title || '') && (x.artist || '') === (raw.artist || ''));
      if (metas.some(x => x.id === raw.id) || sameName) continue;
      const m = { id: raw.id, created: typeof raw.created === 'string' && !isNaN(Date.parse(raw.created)) ? raw.created : new Date().toISOString(),
        title: str(raw.title, 120) || 'Eigenes Lied', artist: str(raw.artist, 120) || '', link: str(raw.link, 400) || '', credit: str(raw.credit, 600) || '',
        duration: Number.isFinite(raw.duration) ? Math.max(0, Math.min(36000, Math.round(raw.duration))) : 0,
        size: Number.isFinite(raw.size) ? raw.size : 0,
        eng: (() => { const o = {}; for (const g of GAMES_E) { const e = norm(raw.eng && raw.eng[g]) || norm(raw.engine); if (e) o[g] = e; } return Object.keys(o).length ? o : undefined; })(),
        offset: Number.isFinite(raw.offset) ? Math.max(-150, Math.min(150, Math.round(raw.offset))) : undefined, rates: {},
        use: { rhythm: !(raw.use && raw.use.rhythm === false), orbit: !(raw.use && raw.use.orbit === false) }, missing: true };
      await tx('meta', 'readwrite', s => s.put(m));
      n++;
    }
    if (n) await refresh();
    return n;
  }

  // Konto ersetzt: nur die Lieder behalten, die auch in der Sicherung stehen (gleiche Kennung oder gleicher Titel)
  async function keepOnly(list) {
    const has = m => list.some(r => r && (r.id === m.id || ((r.title || '') === (m.title || '') && (r.artist || '') === (m.artist || ''))));
    for (const m of metas.filter(x => !has(x))) await remove(m.id);
  }

  async function loadBuffer(id) {
    let blob;
    try { blob = await tx('files', 'readonly', s => s.get(id)); } catch (e) { throw Object.assign(new Error('Der Speicher ist gerade nicht erreichbar.'), { name: 'StoreError' }); }
    if (!blob) throw new SongError('Die Musikdatei ist nicht mehr da.');
    return Sound.audio().decodeAudioData(await blob.arrayBuffer());
  }

  // Filter im Browser (Web Audio, offline): Tiefpass = Bassdrum/Bass, Hochpass = Snare/Hi-Hat/Melodie
  async function filtered(buffer, type, freq) {
    try {
      const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      const off = new Off(1, buffer.length, buffer.sampleRate);
      const src = off.createBufferSource();
      src.buffer = buffer;
      let node = src;
      for (let k = 0; k < 2; k++) {   // zweimal = steilere Flanke
        const f = off.createBiquadFilter();
        f.type = type; f.frequency.value = freq; f.Q.value = 0.7;
        node.connect(f); node = f;
      }
      node.connect(off.destination);
      src.start();
      return (await off.startRendering()).getChannelData(0);
    } catch (e) { return null; }
  }
  const bassOf = buffer => filtered(buffer, 'lowpass', 150);

  // ---------- Takt-Erkennung (Version 5) ----------
  // 1. Frequenzanalyse (FFT, 100 Bilder pro Sekunde) in ~35 Bändern von 30 Hz bis 11 kHz.
  // 2. „Spektraler Fluss“: Wo wird es in einem Band plötzlich lauter? Getrennt für
  //    Bass (Bassdrum, Bass), Mitten (Snare, Gitarre, Stimme) und Höhen (Hi-Hat).
  // 3. Tempo: Selbstähnlichkeit (Autokorrelation) des Flusses + „Kamm“ über die Vielfachen
  //    (Takt, zwei Takte …). Die besten Kandidaten – auch doppelt/halb so schnell – werden
  //    jeweils komplett durch das Lied verfolgt; gewählt wird der, dessen Schläge am
  //    deutlichsten auf echten Anschlägen liegen. So gibt es keine 2:3-Fehler mehr
  //    (vorher z. B. 87 statt 130 BPM – die Steine lagen dann neben dem Takt).
  // 4. Schlag-Verfolgung (dynamische Programmierung) mit dem gewählten Tempo.
  // 5. Bassdrum-/Snare-Anschläge werden auf die Millisekunde genau im Signal gesucht.
  const FPS = 100, NFFT = 1024;
  const nextTick = () => new Promise(r => setTimeout(r, 0));

  function fftTables(N) {
    const rev = new Uint32Array(N), bits = Math.log2(N);
    for (let i = 0; i < N; i++) { let r = 0; for (let b = 0; b < bits; b++) r = (r << 1) | ((i >> b) & 1); rev[i] = r; }
    const cos = new Float32Array(N / 2), sin = new Float32Array(N / 2);
    for (let i = 0; i < N / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / N); sin[i] = -Math.sin(2 * Math.PI * i / N); }
    return { N, rev, cos, sin };
  }
  function fft(re, im, T) {
    const N = T.N;
    for (let i = 0; i < N; i++) { const j = T.rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let size = 2; size <= N; size <<= 1) {
      const half = size >> 1, step = N / size;
      for (let i = 0; i < N; i += size) {
        for (let j = 0, k = 0; j < half; j++, k += step) {
          const a = i + j, b = a + half;
          const tr = re[b] * T.cos[k] - im[b] * T.sin[k], ti = re[b] * T.sin[k] + im[b] * T.cos[k];
          re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        }
      }
    }
  }

  // Spektrum: log. Bandenergie je Bild, dazu Lautstärke (RMS) und Klangfarbe (Schwerpunkt)
  async function spectrum(buffer) {
    const c0 = buffer.getChannelData(0), c1 = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : null;
    const down = buffer.sampleRate >= 32000 ? 2 : 1, sr = buffer.sampleRate / down;
    const len = Math.floor(c0.length / down), x = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      let v = 0;
      for (let k = 0; k < down; k++) { const j = i * down + k; v += c1 ? (c0[j] + c1[j]) * 0.5 : c0[j]; }
      x[i] = v / down;
    }
    const N = NFFT, hop = sr / FPS, T = fftTables(N);
    const nF = Math.max(3, Math.floor((len - N) / hop) + 1);
    // Bänder (etwa ein Drittel Oktave), jedes mindestens ein FFT-Bin breit
    const bands = [];
    let lo = Math.max(1, Math.round(30 / sr * N));
    for (let f = 30 * 1.26; ; f *= 1.26) {
      const hi = Math.min(N / 2, Math.max(lo + 1, Math.round(Math.min(f, 11000) / sr * N)));
      if (hi > lo) { bands.push({ lo, hi, c: (lo + hi) / 2 * sr / N }); lo = hi; }
      if (f >= 11000 || lo >= N / 2) break;
    }
    const B = bands.length, S = new Float32Array(nF * B), rms = new Float32Array(nF), cen = new Float32Array(nF);
    const win = new Float32Array(N); for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);
    const re = new Float32Array(N), im = new Float32Array(N), mag = new Float32Array(N / 2);
    for (let t = 0; t < nF; t++) {
      const st = Math.round(t * hop);
      let e = 0;
      for (let i = 0; i < N; i++) { const v = x[st + i] || 0; e += v * v; re[i] = v * win[i]; im[i] = 0; }
      rms[t] = Math.sqrt(e / N);
      fft(re, im, T);
      for (let k = 1; k < N / 2; k++) mag[k] = Math.sqrt(re[k] * re[k] + im[k] * im[k]) / (N / 4);
      let cw = 0, cs = 1e-9;
      for (let b = 0; b < B; b++) {
        let m = 0; for (let k = bands[b].lo; k < bands[b].hi; k++) m += mag[k] * mag[k];
        m = Math.sqrt(m / (bands[b].hi - bands[b].lo));
        S[t * B + b] = Math.log1p(100 * m);
        cw += b * m; cs += m;
      }
      cen[t] = cw / cs;
      if (t % 1500 === 1499) await nextTick();   // Seite bleibt bedienbar
    }
    return { S, nF, B, bands, rms, cen, sr, x, frameTime: f => (f * hop + N / 2) / sr };
  }

  // Positiver spektraler Fluss in den Bändern [from, to) – Vergleich mit dem Maximum der Nachbarbänder
  // im vorigen Bild, damit Vibrato und gleitende Töne keine falschen Anschläge erzeugen
  function bandFlux(sp, from, to) {
    const { S, nF, B } = sp, f = new Float32Array(nF);
    for (let t = 1; t < nF; t++) {
      let s = 0;
      for (let b = from; b < to; b++) {
        const p = (t - 1) * B;
        const prev = Math.max(S[p + b], b > 0 ? S[p + b - 1] : 0, b + 1 < B ? S[p + b + 1] : 0);
        const d = S[t * B + b] - prev;
        if (d > 0) s += d;
      }
      f[t] = s;
    }
    return f;
  }
  const pct = (arr, q) => { const a = Float32Array.from(arr).sort(); return a[Math.min(a.length - 1, Math.floor(a.length * q))] || 1e-9; };
  function normalize(f, q = 0.98) { const r = pct(f, q) || 1e-9; const o = new Float32Array(f.length); for (let i = 0; i < f.length; i++) o[i] = Math.min(1.5, f[i] / r); return o; }

  // Anschläge (Spitzen im Fluss) finden: über einer gleitenden Schwelle, lokales Maximum, Mindestabstand
  function peaks(fl, opts) {
    const n = fl.length, W = Math.round(FPS * 0.25), pre = 3, minGap = Math.round(FPS * (opts.minGap || 0.08));
    const cs = new Float64Array(n + 1); for (let i = 0; i < n; i++) cs[i + 1] = cs[i] + fl[i];
    const out = []; let last = -1e9;
    for (let i = 2; i < n - 2; i++) {
      const a = Math.max(0, i - W), b = Math.min(n, i + W), mean = (cs[b] - cs[a]) / (b - a);
      if (fl[i] < mean * (opts.k || 1.4) + (opts.floor || 0.12)) continue;
      let isMax = true;
      for (let k = -pre; k <= pre; k++) if (k && fl[i + k] > fl[i]) { isMax = false; break; }
      if (!isMax) continue;
      if (i - last < minGap) { if (out.length && fl[i] > out[out.length - 1].s) out.pop(); else continue; }
      out.push({ f: i, s: fl[i] }); last = i;
    }
    return out;
  }
  // Anschlag auf die Millisekunde: steilster Anstieg der Lautstärke im (gefilterten) Signal
  function refine(data, sr, t, back = 0.05, fwd = 0.03) {
    if (!data) return t;
    const WIN = Math.round(sr * 0.003), STEP = Math.max(1, Math.round(sr * 0.0005));
    const c = Math.round(t * sr), from = Math.max(0, c - Math.round(sr * back)), to = Math.min(data.length - WIN - 1, c + Math.round(sr * fwd));
    let prev = -1, best = 0, bt = -1;
    for (let p = from; p < to; p += STEP) {
      let e = 0; for (let j = 0; j < WIN; j++) e += data[p + j] * data[p + j];
      e = Math.sqrt(e / WIN);
      if (prev >= 0 && e - prev > best) { best = e - prev; bt = p + WIN; }
      prev = e;
    }
    return bt >= 0 ? bt / sr : t;
  }

  // Autokorrelation (normiert) für Verzögerungen 0..maxLag
  function autocorr(on, maxLag) {
    const n = on.length, ac = new Float32Array(maxLag + 1);
    for (let lag = 1; lag <= maxLag; lag++) { let s = 0; for (let i = 0; i + lag < n; i++) s += on[i] * on[i + lag]; ac[lag] = s / (n - lag); }
    return ac;
  }
  const acAt = (ac, l) => { const i = Math.floor(l), f = l - i; return i + 1 < ac.length ? ac[i] * (1 - f) + ac[i + 1] * f : 0; };

  // Schlag-Verfolgung (dynamische Programmierung nach Ellis): jeder Schlag sucht seinen Vorgänger
  // etwa eine Periode vorher auf einem kräftigen Anschlag; Abweichungen vom Tempo kosten Punkte.
  function track(on, period, tight = 100) {
    const n = on.length, score = new Float32Array(n), back = new Int32Array(n).fill(-1);
    const lo = Math.max(1, Math.round(period * 0.75)), hi = Math.round(period * 1.33);
    for (let t = 0; t < n; t++) {
      let bv = -Infinity, bi = -1;
      for (let tau = Math.max(0, t - hi); tau <= t - lo; tau++) {
        const pen = Math.log((t - tau) / period), v = score[tau] - tight * pen * pen;
        if (v > bv) { bv = v; bi = tau; }
      }
      score[t] = on[t] + (bi >= 0 ? Math.max(bv, 0) : 0);
      back[t] = bi >= 0 && bv > 0 ? bi : -1;
    }
    let end = Math.max(0, n - Math.round(period * 1.5));
    for (let t = end; t < n; t++) if (score[t] > score[end]) end = t;
    const fr = [];
    for (let t = end; t >= 0; t = back[t]) { fr.push(t); if (back[t] < 0) break; }
    fr.reverse();
    // Anfang und Ende mit dem Raster auffüllen (z. B. ruhiges Intro)
    while (fr.length && fr[0] - period >= 0) fr.unshift(fr[0] - period);
    while (fr.length && fr[fr.length - 1] + period < n - 1) fr.push(fr[fr.length - 1] + period);
    return fr;
  }

  // v2.4: Analyse holen – aus dem Speicher (sofort) oder neu berechnen (Version 1 oder 2)
  // Analysen je Erkennung (Pulsar „v1“ / Nova „v2“) – bleiben beim Umschalten gespeichert
  // (Nova-Analyse b2-2: wie b2-1, dazu die Melodie-Stärke an jedem Rasterpunkt)
  const anaKey = (id, a) => id + '|' + a + '|' + (a === 'v2' ? 'b2-2' : a === 'v3' ? 'q5-3' : 'v' + RATE_V);
  async function analyze(id, buffer, opts = {}) {
    const e = opts.engine || engineFor(metas.find(m => m.id === id), opts.game || 'rhythm'), an = await analyzeRaw(id, buffer, opts, anaOf(e));
    return e === 'quasar54' ? refined(an) : an;
  }
  async function analyzeRaw(id, buffer, opts, engine) {
    const key = anaKey(id, engine);
    if (analysisCache[key]) return analysisCache[key];
    try { const saved = await tx('ana', 'readonly', st => st.get(key)); if (saved && saved.beats) { analysisCache[key] = saved; return saved; } } catch (e) { /* kein Speicher */ }
    if (!buffer) buffer = await loadBuffer(id);
    const res = engine === 'v3' && typeof Quasar !== 'undefined' ? await Quasar.analyze(buffer, { progress: opts.progress })
      : engine === 'v2' && typeof Beat2 !== 'undefined' ? await Beat2.analyze(buffer, opts.progress) : await analyzeV1(buffer);
    if (res.dbg) delete res.dbg;
    analysisCache[key] = res;
    try { await tx('ana', 'readwrite', st => st.put(res, key)); } catch (e) { /* zu groß o. Ä. – dann eben nur im Arbeitsspeicher */ }
    return res;
  }

  async function analyzeV1(buffer) {
    const sp = await spectrum(buffer);
    const { nF, bands, rms, cen, sr } = sp;
    const lowTo = bands.findIndex(b => b.c > 160), midTo = bands.findIndex(b => b.c > 2500);
    const fLow = normalize(bandFlux(sp, 0, lowTo)), fMid = normalize(bandFlux(sp, lowTo, midTo)), fHigh = normalize(bandFlux(sp, midTo, sp.B));
    const fAll = normalize(bandFlux(sp, 0, sp.B));
    await nextTick();
    // Taktgefühl: Bass (Bassdrum/Bass) zählt stärker, dann Snare/Mitten, Hi-Hat am wenigsten
    const raw = new Float32Array(nF);
    for (let i = 0; i < nF; i++) raw[i] = fLow[i] + 0.7 * fMid[i] + 0.3 * fHigh[i] + 0.5 * fAll[i];
    const nov = new Float32Array(nF);
    for (let i = 0; i < nF; i++) nov[i] = 0.25 * (raw[i - 1] || 0) + 0.5 * raw[i] + 0.25 * (raw[i + 1] || 0);
    // gleitenden Mittelwert abziehen (±0,4 s), dann auf Streuung 1 bringen
    const on = new Float32Array(nF);
    { const W = 40, cs = new Float64Array(nF + 1); for (let i = 0; i < nF; i++) cs[i + 1] = cs[i] + nov[i];
      for (let i = 0; i < nF; i++) { const a = Math.max(0, i - W), b = Math.min(nF, i + W + 1); on[i] = Math.max(0, nov[i] - (cs[b] - cs[a]) / (b - a)); }
      let sd = 0; for (let i = 0; i < nF; i++) sd += on[i] * on[i]; sd = Math.sqrt(sd / nF) || 1; for (let i = 0; i < nF; i++) on[i] /= sd; }

    // ---- Tempo-Kandidaten ----
    const minP = FPS * 60 / 220, maxP = FPS * 60 / 50;
    const onZ = new Float32Array(nF); { let m = 0; for (let i = 0; i < nF; i++) m += on[i]; m /= nF; for (let i = 0; i < nF; i++) onZ[i] = on[i] - m; }
    const ac = autocorr(onZ, Math.ceil(maxP * 4) + 2);
    const comb = l => acAt(ac, l) + 0.5 * acAt(ac, 2 * l) + 0.33 * acAt(ac, 3 * l) + 0.25 * acAt(ac, 4 * l);
    const cand = [];
    for (let l = Math.ceil(minP) + 1; l < maxP - 1; l++) {
      const c = comb(l);
      if (c > comb(l - 1) && c >= comb(l + 1)) {
        // Feinjustierung des Maximums (Parabel)
        const a = comb(l - 1), b = c, d = comb(l + 1), den = a - 2 * b + d;
        cand.push({ p: l + (den < 0 ? Math.max(-0.5, Math.min(0.5, 0.5 * (a - d) / den)) : 0), c });
      }
    }
    cand.sort((a, b) => b.c - a.c);
    const tries = [];
    const addTry = p => { if (p >= FPS * 60 / 230 && p <= FPS * 60 / 45 && !tries.some(q => Math.abs(q / p - 1) < 0.03)) tries.push(p); };
    cand.slice(0, 6).forEach(c => { addTry(c.p); addTry(c.p * 2); addTry(c.p / 2); });
    if (!tries.length) tries.push(FPS * 60 / 120);
    // Jeder Kandidat wird durch das ganze Lied verfolgt und bewertet:
    //  • Raster: Wie viel der Anschläge (nach Stärke gewichtet) liegt auf seinem 16tel-Raster?
    //    Ein falsches Tempo (2:3, 4:5 …) lässt viele Anschläge neben dem Raster liegen.
    //  • Gleichmäßigkeit: Ein falsches Tempo muss „springen“, um Anschläge zu treffen.
    //  • Kraft: Wie deutlich liegen die Schläge auf Anschlägen?
    // Danach wird innerhalb der Oktav-Familie (halb/doppelt so schnell) das spielbare Tempo gewählt.
    const onPos = (f, w = 2) => { let m = 0; const c = Math.round(f); for (let k = -w; k <= w; k++) m = Math.max(m, on[c + k] || 0); return m; };
    let meanOn = 0; for (let i = 0; i < nF; i++) meanOn += on[i]; meanOn = meanOn / nF || 1;
    const rawN = normalize(raw);
    const strong = peaks(rawN, { k: 1.3, floor: 0.1, minGap: 0.05 });
    const strongF = strong.filter(o => o.s >= 0.25).map(o => o.f);
    if (!strongF.length) strongF.push(-1e9);
    const loudF = pct(rms, 0.9) || 1e-6;
    const level = f => { let m = 0, c = 0; for (let k = -3; k <= 3; k++) { const v = rms[Math.round(f) + k]; if (v !== undefined) { m += v; c++; } } return c ? m / c / loudF : 0; };
    const results = [];
    for (const p of tries) {
      const fr = track(on, p);
      if (fr.length < 4) continue;
      let sb = 0, sm = 0, reg = 0;
      for (let i = 0; i + 1 < fr.length; i++) {
        sb += onPos(fr[i]);
        const L = fr[i + 1] - fr[i];
        if (Math.abs(L / p - 1) < 0.1) reg++;
        sm += onPos(fr[i] + L / 2, 1);
      }
      const k = fr.length - 1;
      sb /= k; sm /= k; reg /= k;
      const bpm = 60 * FPS / p;
      // Raster-Erklärung: liegen die kräftigen Anschläge auf 16teln oder Triolen dieses Schlags?
      // (Abstand in Anteilen eines Schlags, damit schnelle und langsame Tempi fair verglichen werden)
      let gw3 = 0, gt = 0, j = 0;
      for (const o of strong) {
        while (j + 1 < fr.length && fr[j + 1] <= o.f) j++;
        if (j + 1 >= fr.length || o.f < fr[0]) continue;
        const frac = (o.f - fr[j]) / (fr[j + 1] - fr[j]);
        const d = Math.min(Math.abs(frac * 4 - Math.round(frac * 4)) / 4, Math.abs(frac * 3 - Math.round(frac * 3)) / 3);
        gw3 += o.s * Math.exp(-0.5 * (d / 0.035) ** 2); gt += o.s;
      }
      const grid3 = gt ? gw3 / gt : 0;
      // Trefferquote: Anteil der Schläge, die genau (±30 ms) auf einem deutlichen Anschlag liegen
      let hit = 0, cnt = 0, q = 0;
      for (const f of fr) {
        if (level(f) < 0.05) continue;   // Stille zählt nicht
        cnt++;
        while (q + 1 < strongF.length && strongF[q + 1] <= f) q++;
        if (Math.abs(strongF[q] - f) <= 3 || (strongF[q + 1] !== undefined && Math.abs(strongF[q + 1] - f) <= 3)) hit++;
      }
      const hr = cnt ? hit / cnt : 0;
      // Gesamtwertung: kräftige Schläge, Anschläge im Raster, gleichmäßige Abstände, Schläge treffen Anschläge
      const score = (sb / meanOn) * Math.pow(grid3, 2) * Math.pow(reg, 1.5) * Math.pow(hr, 3);
      results.push({ p, fr, score, bpm, sb, sm });
      await nextTick();
    }
    results.sort((a, b) => b.score - a.score);
    // Metrik-Familie des Besten: Kandidaten im Verhältnis 2, 3 oder 4 –
    // sie beschreiben denselben Takt (Achtel, Schlag, halber Takt, Takt). Ein Verhältnis wie 2:3 gehört
    // NICHT dazu: das wäre ein falsches Raster.
    let best = results[0] || { p: FPS * 60 / 120, fr: track(on, FPS * 60 / 120), bpm: 120, sb: 1, sm: 0 };
    if (results.length) {
      const related = (x, y) => { const r = x.p > y.p ? x.p / y.p : y.p / x.p; return [2, 3, 4].some(k => Math.abs(r / k - 1) < 0.03); };
      const pool = results.filter(r => r.score >= best.score * 0.25);
      const fam = [best];
      for (const r of pool) if (r !== best && related(best, r)) fam.push(r);
      fam.sort((a, b) => a.bpm - b.bpm);
      // Grundschlag: der stärkste gut spielbare (70–185 BPM) …
      const playable = fam.filter(r => r.bpm >= 70 && r.bpm <= 185).sort((a, b) => b.score - a.score);
      let pick = playable[0] || fam.find(r => r.bpm >= 70) || fam[fam.length - 1];
      // … doppelt so schnell, wenn die Zwischenschläge fast so kräftig sind wie die Schläge
      for (;;) {
        const faster = fam.find(r => Math.abs(r.p * 2 / pick.p - 1) < 0.03);
        if (faster && faster.bpm <= 185 && pick.sm >= pick.sb * 0.75) pick = faster; else break;
      }
      best = pick;
    }
    const frames = best.fr;

    // ---- Anschläge: Bass (Bassdrum, Bass) und helle Anschläge (Snare, Hi-Hat, Melodie) ----
    const bassData = await bassOf(buffer);
    const full = buffer.getChannelData(0);
    const cenAt = t => cen[Math.max(0, Math.min(nF - 1, Math.round(t * FPS - NFFT / 2 / sr * FPS)))] || 0;
    const fT = f => sp.frameTime(f);
    // Bild → Zeit liegt etwas nach dem Anschlag (das Fenster ist 46 ms lang): auf die Millisekunde nachjustieren
    const kicks = peaks(fLow, { k: 1.4, floor: 0.14, minGap: 0.1 }).map(o => { const t = refine(bassData || full, buffer.sampleRate, fT(o.f) - 0.012); return { t: refine(full, buffer.sampleRate, t, 0.02, 0.006), s: Math.round(o.s * 1000) / 1000 }; });
    const hiFl = new Float32Array(nF); for (let i = 0; i < nF; i++) hiFl[i] = Math.max(fMid[i], fHigh[i] * 0.9);
    const hits = peaks(hiFl, { k: 1.5, floor: 0.16, minGap: 0.07 }).map(o => ({ t: refine(full, buffer.sampleRate, fT(o.f) - 0.012, 0.04, 0.02), s: Math.round(o.s * 1000) / 1000 }));
    kicks.forEach(k => { k.z = cenAt(k.t); }); hits.forEach(h => { h.z = cenAt(h.t); });
    // v2.1: feinere Anschläge für „Zwischentöne“ (Melodie, Akkorde, leise Schläge) mit ihrer Lautstärke
    const melFl = new Float32Array(nF); for (let i = 0; i < nF; i++) melFl[i] = fMid[i] + 0.6 * fHigh[i] + 0.35 * fLow[i];
    const notes = peaks(normalize(melFl), { k: 1.12, floor: 0.07, minGap: 0.06 }).map(o => {
      const t = refine(full, buffer.sampleRate, fT(o.f) - 0.012, 0.04, 0.02);
      return { t, s: Math.round(o.s * 1000) / 1000, e: Math.round(level(o.f) * 1000) / 1000, z: cenAt(t) };
    });

    // ---- Schläge ----
    const peak = (f, w = 2) => { let m = 0; for (let k = -w; k <= w; k++) m = Math.max(m, raw[Math.round(f) + k] || 0); return m; };
    // Schlagzeit: auf einen echten Anschlag in der Nähe (±35 ms) ziehen, sonst Raster
    const allOn = kicks.concat(hits).sort((a, b) => a.t - b.t);
    const snapT = (t, w = 0.035) => { let bt = t, bd = w; for (const o of allOn) { const d = Math.abs(o.t - t); if (d < bd) { bd = d; bt = o.t; } if (o.t > t + w) break; } return bt; };
    const beats = frames.map((f, i) => {
      const nx = frames[i + 1];
      return {
        t: snapT(fT(f)), s: peak(f), e: level(f), z: cen[Math.round(f)] || 0, i,
        sub: nx !== undefined ? [0.25, 0.5, 0.75].map(q => { const g = f + (nx - f) * q; return { t: snapT(fT(g), 0.025), q, s: peak(g, 1), z: cen[Math.round(g)] || 0 }; }) : []
      };
    });
    // Reihenfolge absichern (Nachziehen darf Schläge nicht vertauschen)
    for (let i = 1; i < beats.length; i++) if (beats[i].t <= beats[i - 1].t + 0.05) beats[i].t = fT(frames[i]);
    const sorted = beats.map(b => b.s).sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)] || 0.1;
    const halfS = beats.flatMap(b => b.sub.filter(x => x.q === 0.5).map(x => x.s)).sort((a, b) => a - b);
    const halfMedian = halfS[Math.floor(halfS.length / 2)] || median;
    const beatLen = beats.length > 1 ? (beats[beats.length - 1].t - beats[0].t) / (beats.length - 1) : best.p / FPS;
    // Wie gleichmäßig ist das Tempo? (Streuung der Schlagabstände, 0 = Metronom)
    const ivs = []; for (let i = 1; i < frames.length; i++) ivs.push(frames[i] - frames[i - 1]);
    const mIv = ivs.reduce((a, b) => a + b, 0) / (ivs.length || 1);
    const stability = ivs.length ? Math.sqrt(ivs.reduce((a, b) => a + (b - mIv) ** 2, 0) / ivs.length) / mIv : 0;
    const result = { v: 5, bpm: Math.round(60 / beatLen), beatLen, beats, median, halfMedian, kicks, hits, notes, stability: Math.round(stability * 1000) / 1000 };
    return result;
  }

  // Welche Schläge werden in welchem Level zu Steinen?
  //  Grundregel: AUF JEDEN SCHLAG KOMMT EIN STEIN (nur bei echter Stille nicht).
  //  Sehr schnelle Lieder (über 150 BPM) und „sehr langsam“: jeder zweite Schlag.
  //  ab Level 3: zusätzlich deutlich hörbare halbe Schläge (Achtel)
  //  ab Level 5: mehr halbe Schläge, ab Level 8 auch kräftige Sechzehntel
  //  Lange Töne: Wenn nach einem Schlag die Musik weiterklingt, aber kein neuer Ton kommt,
  //  wird daraus ein Halte-Stein über bis zu 2 Schläge.
  // v4: Steine auf ECHTEN Anschlägen. Das Beat-Raster sagt nur, WO im Takt etwas sinnvoll ist
  // (Schlag, halber Schlag, Viertel) – die Zeit kommt vom tatsächlichen Bass-/Snare-Anschlag.
  //  1. Jeder Schlag: Bassdrum in der Nähe (±35 ms) → Stein genau darauf. Sonst Snare/Hi-Hat,
  //     sonst (Musik läuft, aber kein klarer Ton) das Raster.
  //  2. Bass-Schläge zwischen den Schlägen (Synkopen) ab Level 2, wenn sie auf einem halben Schlag liegen.
  //  3. Zwischentöne (Snare/Hi-Hat/Melodie) auf halben Schlägen ab Level 3, auf Vierteln ab Level 7 –
  //     nur wenn sie kräftig sind und genau auf diese Stelle fallen (sonst wirkt es unrhythmisch).
  //  4. Mindestabstand je nach Level (im gespielten Tempo) – das Kräftigere gewinnt.
  // ---------- v2.4: Steine für die Takt-Erkennung Version 2 ----------
  // Grundregeln (Wunsch aus dem Unterricht):
  //  • Steine NUR auf hörbaren Tönen – nie „irgendwo dazwischen“. Jeder Stein liegt auf einem echten
  //    Anschlag UND auf dem Raster des Takts (Schlag, halber Schlag, Viertel – oder Triolen).
  //  • Der Bass kommt immer, wenn man ihn hört (auch in leisen Stellen).
  //  • Zwischentöne (Melodie, Schlagzeug): je lauter die Stelle, desto mehr. In leisen Stellen weniger,
  //    und wo nur der Bass spielt, gar keine.
  //  • Mit jedem Level dürfen die Steine dichter liegen (Mindestabstand im gespielten Tempo).
  function eventsV2(an, level, duration, opts = {}) {
    const tempo = opts.tempo || 1, B = an.beats;
    if (!B || B.length < 2) return [];
    // v2.5: Nova 4.1 (wie 2.4), 4.2 (mehr Zwischentöne), 4.3 (sehr voll, Melodie/Gesang, Doppel-Töne)
    const R = opts.render === 'nova42' || opts.render === 'nova43' ? opts.render : 'nova41';
    const n43 = R === 'nova43';
    const gapMin = (level <= 1 ? 0.36 : level === 2 ? 0.3 : level === 3 ? 0.25 : level === 4 ? 0.21 : level <= 6 ? 0.17 : level <= 8 ? 0.14 : 0.12) * tempo
      * (n43 ? 0.85 : R === 'nova42' && level === 2 ? 0.88 : 1);
    const beatAt = t => { let lo = 0, hi = B.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (B[m].t <= t) lo = m; else hi = m - 1; } return lo; };
    // Dreier-Gefühl (Shuffle/Triolen)?
    let nTri = 0, nBin = 0;
    for (const h of an.hits) { const i = beatAt(h.t), b = B[i], nb = B[i + 1]; if (!nb || h.s < 0.4) continue; const f = (h.t - b.t) / (nb.t - b.t); if (Math.abs(f - 1 / 3) < 0.06 || Math.abs(f - 2 / 3) < 0.06) nTri++; else if (Math.abs(f - 0.5) < 0.06 || Math.abs(f - 0.25) < 0.04 || Math.abs(f - 0.75) < 0.04) nBin++; }
    const tri = nTri > nBin * 2.5 && nTri > B.length * 0.3;
    const subsFor = lv => tri ? (lv >= 3 ? [0, 1 / 3, 2 / 3] : [0, 2 / 3]) : (lv >= 6 ? [0, 0.25, 0.5, 0.75] : lv >= 2 ? [0, 0.5] : [0]);
    // Lage im Raster: [Schlag-Index + Anteil] oder null, wenn der Ton zwischen den Rasterpunkten liegt
    const place = (t, subs, tol = 0.04) => {
      const i = beatAt(t), b = B[i], nb = B[i + 1] || { t: b.t + an.beatLen };
      const L = nb.t - b.t, frac = (t - b.t) / L;
      let best = null;
      for (const q of subs.concat([1])) { const d = Math.abs(frac - q) * L; if (d < Math.min(tol, L * 0.12) && (!best || d < best.d)) best = { d, pos: i + q, g: b.t + q * L }; }
      // Zeit des Steins: genau auf dem Ton, wenn er fast auf dem Raster liegt – sonst auf dem Rasterpunkt
      if (best) best.t = best.d <= 0.02 ? t : best.g;
      return best;
    };
    const inSong = t => t >= 0.25 && t <= duration - 0.25;
    const cands = [];
    // 1. Bass: jeder hörbare Bass-Ton auf dem Raster
    const subsB = subsFor(level);
    for (const k of an.kicks) {
      if (!inSong(k.t) || k.e < 0.025 || k.s < 0.3) continue;
      const pl = place(k.t, subsB);
      if (!pl) continue;
      const onBeat = Number.isInteger(pl.pos);
      cands.push({ t: pl.t, z: k.z, s: k.s, beat: pl.pos, kind: 'k', prio: (onBeat ? 4 : 3) + k.s });
    }
    // 2. Schläge: Steht auf dem Schlag ein hörbarer Ton (Schlagzeug, Melodie), kommt dort auch ein Stein hin
    const near = (list, t, w) => { let lo = 0, hi = list.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (list[m].t < t) lo = m + 1; else hi = m; } let best = null, bd = w; for (let k = Math.max(0, lo - 2); k <= Math.min(list.length - 1, lo + 2); k++) { const d = Math.abs(list[k].t - t); if (d <= bd) { best = list[k]; bd = d; } } return best; };
    B.forEach((b, i) => {
      if (!inSong(b.t) || b.e < 0.025) return;
      const o = near(an.hits, b.t, 0.04) || near(an.notes, b.t, 0.04);
      if (o && o.s >= 0.35) cands.push({ t: Math.abs(o.t - b.t) <= 0.02 ? o.t : b.t, z: o.z, s: o.s, beat: i, kind: 'h', prio: 3.2 + o.s * 0.5 });
    });
    // 3. Zwischentöne (Einstellung „Zwischentöne“): echte Töne auf halben/viertel Schlägen.
    //    Wie viele, hängt von der Lautstärke ab; in leisen Stellen braucht ein Ton mehr echte Kraft (a).
    const richSubs = tri ? [1 / 3, 2 / 3] : (level >= 4 ? [0.25, 0.5, 0.75] : [0.5]);
    // Raster und Schwellen je Version:
    //  4.1: wenig (nur mit „Zwischentöne“ mehr)
    //  4.2: Level 1–2 einige Achtel, ab 4 alle gut hörbaren Achtel, ab 7 Sechzehntel
    //  4.3: alle Töne (auch Melodie/Gesang), ab Level 4 Sechzehntel, leise Töne zählen eher
    const sixteenth = tri ? [1 / 3, 2 / 3] : [0.25, 0.5, 0.75], eighth = tri ? [2 / 3] : [0.5];
    const subsN = R === 'nova41' ? (opts.rich ? richSubs : (level >= 3 ? [0.5] : []))
      : R === 'nova42' ? (level >= 7 || (opts.rich && level >= 4) ? sixteenth : eighth)
      : (level >= 4 ? sixteenth : eighth);
    const pool = R === 'nova41' && !opts.rich ? an.hits : an.hits.concat(an.notes);
    for (const o of pool) {
      if (!inSong(o.t) || o.e < (n43 ? 0.03 : 0.04)) continue;
      const pl = place(o.t, subsN, 0.035);
      if (!pl || Number.isInteger(pl.pos)) continue;
      const loud = Math.min(1, o.e);
      let needS, needA;
      if (R === 'nova41') { needS = opts.rich ? Math.max(0.32, 0.8 - 0.45 * loud - 0.02 * (level - 1)) : 0.7; needA = opts.rich ? 0.22 + 0.25 * (1 - loud) : 0.3; }
      else if (R === 'nova42') {
        const melody = an.notes.includes(o);   // Melodie-Töne nur, wenn sie deutlich sind
        needS = (level <= 2 ? Math.max(0.45, 0.68 - 0.25 * loud) : Math.max(0.3, 0.62 - 0.3 * loud - 0.02 * level)) + (melody && !opts.rich ? 0.15 : 0);
        needA = 0.2 + 0.2 * (1 - loud) + (melody && !opts.rich ? 0.08 : 0);
      } else { needS = Math.max(0.24, 0.55 - 0.3 * loud - 0.02 * level); needA = 0.16 + 0.16 * (1 - loud); }
      if (o.s < needS || o.a < needA) continue;
      cands.push({ t: pl.t, z: o.z, s: o.s, beat: pl.pos, kind: 'n', prio: 1 + o.s * 0.5 + loud * 0.5 + (pl.pos % 0.5 === 0 ? 0.4 : 0), loud });
    }
    // 3b. v2.5 (Nova 4.2/4.3): auch Rasterpunkte, an denen die Musik hörbar neu ansetzt, ohne dass ein
    //     einzelner Anschlag gefunden wurde (z. B. Synthie-Flächen, Gesang, gebundene Melodie).
    if (R !== 'nova41') {
      B.forEach((b, i) => {
        if (!inSong(b.t) || b.e < 0.03 || !b.sub) return;
        const loud = Math.min(1, b.e);
        const thr = n43 ? Math.max(0.12, 0.36 - 0.22 * loud - 0.01 * level) : (level <= 2 ? 0.6 : Math.max(0.24, 0.5 - 0.25 * loud - 0.01 * level));
        // Melodie-Stärke m (ab Analyse b2-2): 4.2 nur deutliche Ansätze, 4.3 auch leisere
        const thrM = n43 ? Math.max(0.16, 0.38 - 0.15 * loud) : (level <= 2 ? 0.9 : Math.max(0.36, 0.6 - 0.2 * loud));
        for (const x of b.sub) {
          if (!subsN.some(q => Math.abs(q - x.q) < 0.01) || (x.s < thr && !((x.m || 0) >= thrM))) continue;
          const st = Math.max(x.s, (x.m || 0) * 0.6);
          cands.push({ t: x.t, z: x.z, s: st, beat: i + x.q, kind: 'n', prio: 0.8 + st * 0.5 + loud * 0.4 + (x.q === 0.5 ? 0.3 : 0), loud });
        }
      });
    }
    // 4. Mindestabstand – das Wichtigste zuerst (Bass auf dem Schlag > Bass > Schlag > Zwischenton).
    //    Laute Stellen dürfen etwas dichter sein, leise etwas lockerer.
    cands.sort((a, b) => b.prio - a.prio);
    const taken = [], times = [];
    const gapFor = c => c.kind === 'n' ? gapMin * (1.15 - 0.3 * (c.loud || 0)) : gapMin;
    const free = c => { const g = gapFor(c); let lo = 0, hi = times.length; while (lo < hi) { const m = (lo + hi) >> 1; if (times[m] < c.t - g) lo = m + 1; else hi = m; } return !(lo < times.length && times[lo] < c.t + g); };
    const rejected = [];
    for (const c of cands) if (free(c)) { taken.push(c); let i = 0; while (i < times.length && times[i] < c.t) i++; times.splice(i, 0, c.t); } else rejected.push(c);
    taken.sort((a, b) => a.t - b.t);
    // 4.3: Klingen Bass und ein heller Ton gleichzeitig, wird daraus ein Doppel-Ton (links + rechts) –
    // das ist leichter als zwei Steine schnell hintereinander. Nicht zwei Doppel-Töne direkt nacheinander.
    if (n43 && level >= 2) {
      let lastPair = -9;
      for (const c of taken) {
        if (c.end || c.t - lastPair < 0.45 * tempo) continue;
        const d = rejected.find(x => Math.abs(x.t - c.t) <= 0.03 && x.kind !== c.kind && Math.abs((x.z || 0) - (c.z || 0)) > 0.8 && x.s >= 0.4);
        if (d) { c.pair = { z: d.z }; lastPair = c.t; }
      }
    }
    // 5. Lange Töne: Nach einem kräftigen Ton klingt die Musik weiter, aber bis zum nächsten Stein kommt
    //    kein neuer Anschlag → Halte-Stein (höchstens 2 Schläge).
    if (opts.holds && level >= 2) {
      for (let j = 0; j + 1 < taken.length; j++) {
        const ev = taken[j], nx = taken[j + 1], bi = Math.floor(ev.beat);
        if (!Number.isInteger(ev.beat) || ev.s < 0.6 || bi % 3) continue;
        const gap = nx.t - ev.t, bl = (B[bi + 1] ? B[bi + 1].t - B[bi].t : an.beatLen);
        if (gap < bl * 1.6 || gap > bl * 2.6) continue;
        const mid = B[bi + 1];
        if (!mid || mid.e < 0.25) continue;
        ev.end = ev.t + Math.min(gap - gapMin, bl * 2) * 0.85;
      }
    }
    return taken.map(({ prio, loud, ...o }) => o);
  }

  // ---------- v2.7: 🌀 Quasar 5.3 – Steine auf echten Anschlägen, nach dem Lied ----------
  // Grundregeln (Wünsche aus dem Unterricht):
  //  • Kein Ton = kein Stein: Jeder Stein sitzt auf einem sicher erkannten Anschlag (Verlässlichkeit p,
  //    siehe js/quasar.js) und zur Zeit dieses Anschlags. Lückenfüller auf leeren Schlägen gibt es nicht.
  //  • Im Takt: Der Anschlag muss auf dem Raster liegen (Schlag, Achtel, Sechzehntel – schon ab Level 1 –
  //    oder Triolen). Töne daneben (Vorschläge, Verzierungen) fallen weg.
  //  • Wie bei Pulsar zählt zuerst, was man am deutlichsten hört – aber nicht der Schlag an sich, sondern
  //    die Betonung im Lied: Bassdrum, Snare, Bass-Töne, Melodie- und Gesangs-Einsätze. So bilden die Steine
  //    die Figur des Liedes ab (Synkopen, Pausen, Wirbel), statt gleichmäßig durchzulaufen.
  //  • Das Lied bestimmt die Dichte: leise/ruhige Stellen wenige Steine mit großen Abständen, Aufbau dichter,
  //    Drop voll. Höhere Level nehmen mehr der weniger betonten Anschläge dazu und erlauben engere Abstände.
  //  • Nie unter 0,1 s (gespielt) und nicht dauernd schnell hintereinander.
  //  • „Zwischentöne“: mehr der leiseren Anschläge (z. B. Hi-Hats, Melodie zwischen den Schlägen), engere
  //    Abstände und Doppel-Töne für beide Hände.
  const Q_GAP = [0.15, 0.15, 0.14, 0.13, 0.12, 0.115, 0.11, 0.105, 0.1, 0.1];   // gespielte Sekunden je Level
  const Q_ACC = [0.34, 0.34, 0.3, 0.27, 0.24, 0.21, 0.18, 0.15, 0.12, 0.1];   // nötige Betonung (Anteil am Stärksten in der Nähe)
  const Q_PMIN = [0.7, 0.7, 0.7, 0.7, 0.7, 0.64, 0.64, 0.62, 0.62, 0.6];   // nötige Sicherheit, dass dort wirklich ein Ton ist
  function instOf(an, t) {
    let best = null, bs = 0;
    for (const name in an.streams || {}) {
      const L = an.streams[name]; let lo = 0, hi = L.length - 1;
      while (lo < hi) { const m = (lo + hi) >> 1; if (L[m].t < t - 0.035) lo = m + 1; else hi = m; }
      for (let k = lo; k < L.length && L[k].t <= t + 0.035; k++) { const sc = L[k].s * (name === 'hat' ? 0.6 : 1); if (sc > bs) { bs = sc; best = { name, e: L[k] }; } }
    }
    return best;
  }
  function eventsV3(an, level, duration, opts = {}) {
    const tempo = opts.tempo || 1, B = an.beats, ON = an.onsets;
    if (!B || B.length < 2) return [];
    if (!ON) return eventsV2(an, level, duration, Object.assign({}, opts, { render: 'nova43' }));
    const rich = !!opts.rich, nB = B.length, lv = Math.max(1, Math.min(9, level));
    const gapS = Math.max(0.1, Q_GAP[lv] * (rich ? 0.85 : 1)) * tempo;          // Sekunden im Lied
    const beatAt = t => { let lo = 0, hi = nB - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (B[m].t <= t) lo = m; else hi = m - 1; } return lo; };
    const lenOf = i => (B[i + 1] ? B[i + 1].t - B[i].t : an.beatLen);
    // Lautstärke-Verlauf (0,1 s) → wie voll ist die Stelle? (0 = sehr leise, 1 = so laut wie die lauten Teile)
    const E = an.env && an.env.e || [], loudAt = t => { const i = Math.round(t * 10); let m = 0, c = 0; for (let k = i - 5; k <= i + 5; k++) if (E[k] !== undefined) { m += E[k]; c++; } return c ? Math.max(0, Math.min(1, (m / c - 0.35) / 0.55)) : 0.7; };
    // 1. Kandidaten: sichere Anschläge auf dem Raster
    const cands = [];
    for (const o of ON) {
      if (o.p < Q_PMIN[lv] || o.t < 0.25 || o.t > duration - 0.25) continue;
      let i = beatAt(o.t); const L = lenOf(i); if (o.t < B[i].t - 0.05) continue;
      const f = (o.t - B[i].t) / L;
      const grid = [0, 0.25, 0.5, 0.75, 1, 1 / 3, 2 / 3];
      let q = -1, bd = 1e9; for (const g of grid) { const d = Math.abs(f - g) * L; if (d < bd) { bd = d; q = g; } }
      if (bd > Math.min(0.035, L * 0.09)) continue;
      if (q === 1) { if (i + 1 >= nB) continue; i++; q = 0; }
      const lab = instOf(an, o.t), inst = lab ? lab.name : o.lo > 0.5 ? 'bass' : o.hi > 0.45 ? 'hat' : 'keys';
      const loud = loudAt(o.t);
      // Stärke: Deutlichkeit (gegen die Umgebung) × Verlässlichkeit × Lautstärke der Stelle
      const str = Math.min(1.6, 0.35 + o.x * 0.55) * (0.55 + 0.45 * o.p) * (0.45 + 0.55 * Math.min(1, (o.a || 0.5) / 0.85));
      const w = inst === 'hat' ? 0.7 : 1;
      cands.push({ t: o.t, beat: i + q, q, z: lab && (inst === 'bass' || inst === 'keys' || inst === 'voc') ? lab.e.z : o.z, inst, sal: str * w, loud, L, d: lab ? lab.e.d || 0 : 0, parts: lab });
    }
    // 2. Betonung: Wie stark ist ein Anschlag im Vergleich zum stärksten in seiner Nähe (±1 Schlag)?
    cands.sort((a, b) => a.t - b.t);
    for (let k = 0; k < cands.length; k++) {
      const c = cands[k]; let m = c.sal;
      for (let j = k - 1; j >= 0 && cands[j].t > c.t - c.L; j--) m = Math.max(m, cands[j].sal);
      for (let j = k + 1; j < cands.length && cands[j].t < c.t + c.L; j++) m = Math.max(m, cands[j].sal);
      c.acc = c.sal / m;
    }
    // Wie dicht ist das Lied hier? (Anschläge je Schlag in ±2 Takten) – Aufbau-Wirbel und volle Drops dürfen dichter werden
    const dens = k => { const c = cands[k]; let n = 0; for (let j = k; j >= 0 && cands[j].t > c.t - 8 * c.L; j--) n++; for (let j = k + 1; j < cands.length && cands[j].t < c.t + 8 * c.L; j++) n++; return n / 16; };
    const accNeed = Q_ACC[lv] * (rich ? 0.6 : 1);
    const pool = [];
    for (let k = 0; k < cands.length; k++) {
      const c = cands[k];
      // leise Stellen: nur die betontesten Anschläge
      const need = accNeed + (1 - c.loud) * 0.25;
      if (c.acc < need) continue;
      if (!rich && c.inst === 'hat' && c.acc < 0.9) continue;          // Hi-Hats nur, wenn sie die Figur tragen
      c.dn = dens(k);
      c.prio = c.sal * (0.6 + 0.4 * c.acc) + (c.q === 0 ? 0.08 : c.q === 0.5 ? 0.04 : 0) + 0.15 * c.loud;
      pool.push(c);
    }
    // 3. Mindestabstand – das Wichtigste zuerst; leise Stellen größere Abstände (ruhige Phasen)
    pool.sort((a, b) => b.prio - a.prio);
    const gapOf = c => gapS * (1 + 0.9 * (1 - c.loud)) * (c.dn > 2.2 ? 0.9 : 1);
    const taken = [], times = [];
    const free = (t, g) => { let lo = 0, hi = times.length; while (lo < hi) { const m = (lo + hi) >> 1; if (times[m] < t - g) lo = m + 1; else hi = m; } return !(lo < times.length && times[lo] < t + g - 1e-6); };
    for (const c of pool) {
      const g = Math.max(0.1 * tempo, gapOf(c));
      if (!free(c.t, g)) continue;
      taken.push(c); let lo = 0, hi = times.length; while (lo < hi) { const m = (lo + hi) >> 1; if (times[m] < c.t) lo = m + 1; else hi = m; } times.splice(lo, 0, c.t);
    }
    taken.sort((a, b) => a.t - b.t);
    // 4. Nicht dauernd schnell: höchstens maxRun sehr kurze Abstände (unter 0,18 s gespielt) hintereinander
    const short = 0.18 * tempo, maxRun = level <= 4 ? 2 : level <= 7 ? 3 : 4;
    for (let guard = 0; guard < 3000; guard++) {
      let run = 0, start = 0, hit = -1;
      for (let k = 1; k < taken.length; k++) {
        if (taken[k].t - taken[k - 1].t < short) { if (!run) start = k - 1; run++; if (run > maxRun) { hit = start; break; } } else run = 0;
      }
      if (hit < 0) break;
      let wi = -1; for (let k = hit + 1; k <= hit + maxRun + 1 && k < taken.length; k++) if (wi < 0 || taken[k].prio < taken[wi].prio) wi = k;
      taken.splice(wi, 1);
    }
    // 5. Lange Töne (Bass, Akkord, Gesang klingt weiter, bis zum nächsten Stein kein Anschlag) → Halte-Stein
    if (opts.holds && level >= 2) {
      for (let j = 0; j + 1 < taken.length; j++) {
        const c = taken[j], nx = taken[j + 1];
        if (c.q !== 0 || !(c.inst === 'bass' || c.inst === 'keys' || c.inst === 'voc') || c.d < Math.max(0.45 * tempo, c.L * 1.2)) continue;
        const gap = nx.t - c.t;
        if (gap < c.L * 1.45) continue;
        c.end = c.t + Math.min(c.d, gap - gapS * 1.5, c.L * 2.5) * 0.9;
        if (c.end - c.t < 0.3 * tempo) delete c.end;
      }
    }
    // 6. Mit „Zwischentönen“: tief und hoch gleichzeitig kräftig → Doppel-Ton auf beide Hände
    if (rich && level >= 3) {
      let lastPair = -9;
      const S = an.streams || {}, at = (name, t) => { const L = S[name] || []; for (const e of L) { if (e.t > t + 0.03) break; if (e.t >= t - 0.03 && e.s >= 0.55 && (e.a || 0) >= 0.15) return e; } return null; };
      for (const c of taken) {
        if (c.end || c.t - lastPair < 0.6 * tempo || c.loud < 0.5) continue;
        const lowP = at('kick', c.t) || at('bass', c.t), hi = at('voc', c.t) || at('keys', c.t) || at('snare', c.t);
        if (lowP && hi && Math.abs(hi.z - lowP.z) > 1.5) { c.pair = { z: c.inst === 'kick' || c.inst === 'bass' ? hi.z : lowP.z }; lastPair = c.t; }
      }
    }
    return taken.map(c => { const o = { t: c.t, z: c.z, s: Math.min(2, c.sal), beat: c.beat, inst: c.inst }; if (c.end) o.end = c.end; if (c.pair) o.pair = c.pair; return o; });
  }

  function events(an, level, duration, opts = {}) {
    if (!an.beats) return [];
    if (opts.render === 'quasar54' && an.onsets && typeof Quasar54 !== 'undefined') return Quasar54.events(an, level, duration, opts);
    if (an.engine === 'v2') return eventsV2(an, level, duration, opts);
    if (an.engine === 'v3') return eventsV3(an, level, duration, opts);
    if (!an.kicks) return eventsGrid(an, level, duration, opts);
    const tempo = opts.tempo || 1;
    const B = an.beats, bl = an.beatLen;
    const every = (bl / tempo < 0.4 || opts.sparse) ? 2 : 1;
    // Mindestabstand im gespielten Tempo: Level 1–2 nur Schläge, ab 3 halbe Schläge möglich, ab 7 Viertel
    const gapMin = (level <= 2 ? 0.4 : level <= 4 ? 0.24 : level <= 6 ? 0.19 : 0.13) * tempo;
    const used = new Set();
    const nearest = (list, t, w) => {
      let lo = 0, hi = list.length - 1;
      while (lo < hi) { const m = (lo + hi) >> 1; if (list[m].t < t) lo = m + 1; else hi = m; }
      let best = null, bd = w;
      for (let k = Math.max(0, lo - 2); k <= Math.min(list.length - 1, lo + 2); k++) {
        const d = Math.abs(list[k].t - t);
        if (d <= bd && !used.has(list[k])) { best = list[k]; bd = d; }
      }
      return best;
    };
    const beatAt = t => { let lo = 0, hi = B.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (B[m].t <= t) lo = m; else hi = m - 1; } return lo; };
    const silentAt = t => { const b = B[beatAt(t)]; return !b || b.e < 0.015; };
    const cands = [];
    // 1. Schläge
    B.forEach((b, i) => {
      if (b.t < 0.25 || b.t > duration - 0.25 || b.e < 0.015) return;
      const main = i % every === 0;
      if (!main && level < 3) return;
      const k = nearest(an.kicks, b.t, 0.035);
      if (k) { used.add(k); cands.push({ t: k.t, z: k.z, s: b.s, beat: i, kind: 'k', prio: main ? 3 + k.s : 1.6 + k.s }); return; }
      const h = nearest(an.hits, b.t, 0.035);
      if (h && h.s >= 0.3) { used.add(h); cands.push({ t: h.t, z: h.z, s: b.s, beat: i, kind: 'h', prio: main ? 2.5 + h.s : 1.4 + h.s }); return; }
      cands.push({ t: b.t, z: b.z, s: b.s, beat: i, kind: 'g', prio: main ? 2 : 1 });
    });
    // Lage im Takt: Abstand zur nächsten erlaubten Unterteilung (in Sekunden)
    const place = (t, subs) => {
      const i = beatAt(t), b = B[i], nb = B[i + 1];
      if (!b || !nb) return null;
      const frac = (t - b.t) / (nb.t - b.t);
      let best = null;
      for (const q of subs) { const d = Math.abs(frac - q) * (nb.t - b.t); if (d < 0.045 && (!best || d < best.d)) best = { d, q, i }; }
      return best;
    };
    const dbl = an.halfMedian >= an.median * 0.6;
    // v12: Shuffle/Triolen erkennen – liegen die Zwischentöne eher auf 1/3 und 2/3 des Schlags als auf der Hälfte?
    let nTri = 0, nBin = 0;
    for (const h of an.hits) { const i = beatAt(h.t), b = B[i], nb = B[i + 1]; if (!b || !nb || h.s < 0.4) continue; const f = (h.t - b.t) / (nb.t - b.t); if (Math.abs(f - 1 / 3) < 0.07 || Math.abs(f - 2 / 3) < 0.07) nTri++; else if (Math.abs(f - 0.5) < 0.07 || Math.abs(f - 0.25) < 0.05 || Math.abs(f - 0.75) < 0.05) nBin++; }
    const tri = nTri > nBin * 2.5 && nTri > B.length * 0.3;
    if (opts.debug) opts.debug.tri = [nTri, nBin, B.length, tri];
    const SUB_LOW = tri ? [2 / 3] : [0.5], SUB_MID = tri ? [1 / 3, 2 / 3] : [0.5], SUB_HIGH = tri ? [1 / 3, 2 / 3] : [0.25, 0.5, 0.75];
    const isMain = q => q === 0.5 || q === 2 / 3;
    // 2. Bass-Synkopen
    if (level >= 2 && every === 1) for (const k of an.kicks) {
      if (used.has(k) || k.t < 0.25 || k.t > duration - 0.25 || silentAt(k.t)) continue;
      const pl = place(k.t, level >= 6 ? SUB_HIGH : SUB_LOW);
      if (pl && k.s >= (dbl ? 0.3 : 0.45)) { used.add(k); cands.push({ t: k.t, z: k.z, s: k.s, beat: pl.i + pl.q, kind: 'k', prio: 1.8 + k.s }); }
    }
    // 3. Zwischentöne
    // Level 3–4: höchstens auf jedem zweiten Schlag ein Zwischenton (sanfter Einstieg)
    let lastSub = -9;
    // v12: etwas mehr Zwischentöne – Level 2 vereinzelt (nur sehr deutliche), Level 3 jeder zweite Schlag, ab Level 4 jeder Schlag möglich
    if (level >= 2 && every === 1 || dbl && level >= 2) for (const h of an.hits) {
      if (used.has(h) || h.t < 0.25 || h.t > duration - 0.25 || silentAt(h.t)) continue;
      const pl = place(h.t, level >= 7 ? SUB_HIGH : level >= 5 ? SUB_MID : SUB_LOW);
      if (!pl) continue;
      const need = isMain(pl.q) ? (level >= 5 ? 0.26 : level === 2 && !dbl ? 0.6 : dbl ? 0.36 : 0.42) : 0.55;
      const spacing = level === 2 ? 4 : level === 3 ? 2 : 1;
      if (!dbl && pl.i - lastSub < spacing) continue;
      if (h.s >= need) { used.add(h); lastSub = pl.i; cands.push({ t: h.t, z: h.z, s: h.s, beat: pl.i + pl.q, kind: 'h', prio: 1 + h.s }); }
    }
    // 3b. v2.1 „Zwischentöne“ (Einstellung): weitere echte Töne aus der Musik – je lauter die Stelle,
    //     desto mehr Töne (wie beim echten Mitspielen). Leise Stellen bleiben ruhig.
    const loudAt = t => { const b = B[beatAt(t)]; return b ? Math.max(0, Math.min(1, b.e)) : 0; };
    if (opts.rich) {
      const pool = (an.notes || []).concat(an.hits.filter(h => !used.has(h)), an.kicks.filter(k => !used.has(k)));
      const subs = tri ? [1 / 3, 2 / 3] : [0.25, 0.5, 0.75];
      for (const o of pool) {
        if (o.t < 0.25 || o.t > duration - 0.25 || silentAt(o.t)) continue;
        const loud = Math.max(loudAt(o.t), Math.min(1, o.e || 0));
        if (loud < 0.12) continue;
        const need = Math.max(0.16, 0.62 - 0.42 * loud - 0.015 * (level - 1));
        const pl = place(o.t, subs);
        if (o.s < (pl ? need : need + 0.22)) continue;
        cands.push({ t: o.t, z: o.z, s: o.s, beat: pl ? pl.i + pl.q : beatAt(o.t) + 0.5, kind: 'n', prio: 0.6 + o.s * 0.5 + loud * 0.3, rich: loud });
      }
    }
    // 4. Mindestabstand: zuerst die wichtigsten Steine setzen
    //    (mit Zwischentönen enger, je lauter die Musik – aber nie unspielbar dicht)
    cands.sort((a, b) => b.prio - a.prio);
    const taken = [];
    const gapFor = c => !opts.rich ? gapMin : Math.max(0.12 * tempo, gapMin * (0.85 - 0.35 * loudAt(c.t)));
    const free = c => { const g = gapFor(c); for (const o of taken) if (Math.abs(o.t - c.t) < g) return false; return true; };
    for (const c of cands) if (free(c)) taken.push(c);
    taken.sort((a, b) => a.t - b.t);
    // 5. Lange Töne: nach einem kräftigen Schlag klingt die Musik weiter, die nächsten Schläge sind leise
    if (opts.holds && level >= 2) {
      for (let j = 0; j < taken.length; j++) {
        const ev = taken[j];
        if (!Number.isInteger(ev.beat) || ev.kind === 'h') continue;
        const i = ev.beat, n1 = B[i + 1], n2 = B[i + 2];
        if (!n1 || !n2 || B[i].s < an.median) continue;
        const weak = x => x.s < an.median * 0.45 && x.e > 0.25;
        let end = null;
        if (weak(n1) && n2.s < an.median * 0.7 && !(i % 7)) end = ev.t + (n2.t - ev.t) * 0.85;
        else if (weak(n1) && every === 1 && !(i % 3)) end = ev.t + (n1.t - ev.t) * 0.8;
        if (end === null || (taken[j + 1] && taken[j + 1].t < end + gapMin * 0.5 && taken[j + 1].prio >= 2.5)) continue;
        ev.end = end;
        while (taken[j + 1] && taken[j + 1].t < end + gapMin * 0.5) taken.splice(j + 1, 1);
      }
    }
    return taken.map(({ prio, rich, ...o }) => o);
  }

  // ältere Regel (Raster), falls eine Analyse ohne Anschläge vorliegt
  function eventsGrid(an, level, duration, opts = {}) {
    const out = [];
    const every = (an.beatLen / (opts.tempo || 1) < 0.4 || opts.sparse) ? 2 : 1;   // gemessen am gespielten Tempo
    const silent = b => b.e < 0.015;
    let skipUntil = -1;
    an.beats.forEach((b, i) => {
      if (b.t < 0.25 || b.t > duration - 0.25 || silent(b)) return;
      if (i < skipUntil) return;
      if (i % every === 0) {
        const ev = { t: b.t, z: b.z, s: b.s, beat: i };
        // Halte-Stein: die nächsten Schläge sind leise Anschläge, die Musik klingt aber weiter
        if (opts.holds && level >= 2 && i + 2 < an.beats.length && b.s >= an.median) {
          const n1 = an.beats[i + 1], n2 = an.beats[i + 2];
          const weak = x => x.s < an.median * 0.45 && x.e > 0.25;
          if (weak(n1) && n2.s < an.median * 0.7 && !(i % 7)) {
            ev.end = b.t + (n2.t - b.t) * 0.85;
            skipUntil = i + 2;
          } else if (weak(n1) && every === 1 && !(i % 3)) {
            ev.end = b.t + (n1.t - b.t) * 0.8;
            skipUntil = i + 1;
          }
        }
        out.push(ev);
      } else if (level >= 3) {
        out.push({ t: b.t, z: b.z, s: b.s, beat: i });   // schnelle Lieder: ab Level 3 jeder Schlag
      }
      if (skipUntil > i) return;
      for (const x of b.sub) {
        let take = false;
        // „Doppeltes Tempo“: Sind die halben Schläge fast so kräftig wie die Schläge, sind es eigentlich
        // auch Schläge (das Tempo wurde halb so schnell erkannt) – dann gehören sie früh dazu.
        const dbl = an.halfMedian >= an.median * 0.6;
        if (x.q === 0.5) take = every === 1 && ((level >= 5 && x.s >= an.halfMedian * 1.1) || (level >= 3 && x.s >= an.halfMedian * 1.8) ||
          (dbl && x.s >= an.halfMedian * 0.5 && (level >= 2 || an.beatLen >= 0.8)));
        else take = level >= 8 && x.s >= an.median * 1.2;
        if (take) out.push({ t: x.t, z: x.z, s: x.s, beat: i + x.q });
      }
    });
    return out;
  }

  // ---------- Langsamer abspielen, ohne dass die Musik tiefer klingt ----------
  // WSOLA: kurze Stücke (46 ms) werden überlappend neu zusammengesetzt; jedes Stück wird so
  // verschoben, dass es zur vorherigen Wellenform passt. Ergebnis wird pro Tempo zwischengespeichert.
  const stretchCache = {};
  async function stretch(id, buffer, tempo) {
    if (Math.abs(tempo - 1) < 0.01) return buffer;
    const key = id + '@' + tempo.toFixed(2);
    if (stretchCache[key]) return stretchCache[key];
    // Lange Stücke (46 ms) mit 75 % Überlappung = weicher, runder Klang (auch im Bass).
    // Die Stückmitte im Eingang liegt genau bei (Ausgangszeit × Tempo) – so gibt es keine Verschiebung.
    const N = 2048, Hs = N / 4, SEEK = 512, OV = N - Hs;
    const chs = buffer.numberOfChannels, inLen = buffer.length, PAD = N + SEEK;
    const outLen = Math.floor(inLen / tempo) + N;
    const ac = Sound.audio();
    const out = ac.createBuffer(chs, outLen, buffer.sampleRate);
    // Eingang vorne und hinten mit Stille auffüllen (Stücke dürfen über den Rand ragen)
    const ins = [], outs = [];
    for (let c = 0; c < chs; c++) { const x = new Float32Array(inLen + 2 * PAD); x.set(buffer.getChannelData(c), PAD); ins.push(x); outs.push(out.getChannelData(c)); }
    const mono = chs > 1 ? ins[0].map((v, i) => (v + ins[1][i]) / 2) : ins[0];
    const win = new Float32Array(N);
    for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);
    const norm = new Float32Array(outLen);
    const corr = (p, q, step) => { let sc = 0, ea = 1e-9, eb = 1e-9; for (let i = 0; i < OV; i += step) { const a = mono[p + i], b = mono[q + i]; sc += a * b; ea += a * a; eb += b * b; } return sc / Math.sqrt(ea * eb); };
    let prevPos = -1, k = 0;
    for (let o = 0; o + N < outLen; o += Hs, k++) {
      const nominal = PAD + Math.round((o + N / 2) * tempo - N / 2);
      if (nominal + N + SEEK >= inLen + 2 * PAD) break;
      let pos = nominal;
      if (prevPos >= 0) {
        // natürliche Fortsetzung des vorigen Stücks: grob suchen, dann genau
        const target = prevPos + Hs;
        let best = -Infinity;
        for (let d = -SEEK; d <= SEEK; d += 8) { const sc = corr(nominal + d, target, 8); if (sc > best) { best = sc; pos = nominal + d; } }
        const c0 = pos;
        for (let d = -7; d <= 7; d++) { const sc = corr(c0 + d, target, 2); if (sc > best) { best = sc; pos = c0 + d; } }
      }
      for (let c = 0; c < chs; c++) { const a = ins[c], bb = outs[c]; for (let i = 0; i < N; i++) bb[o + i] += a[pos + i] * win[i]; }
      for (let i = 0; i < N; i++) norm[o + i] += win[i];
      prevPos = pos;
      if (k % 300 === 299) await new Promise(r => setTimeout(r, 0));   // Seite bleibt bedienbar
    }
    for (let c = 0; c < chs; c++) { const bb = outs[c]; for (let i = 0; i < outLen; i++) if (norm[i] > 1e-3) bb[i] /= norm[i]; }
    stretchCache[key] = out;
    return out;
  }

  function creditOf(meta) {
    if (meta.credit && meta.credit.trim()) return meta.credit.trim();
    return `Music: ${meta.title || 'Unbekannt'} by ${meta.artist || 'Unbekannt'}` + (meta.link ? `. Quelle: ${meta.link}` : '');
  }

  return { close, dropAt, findDrop, findDrops, recordBest, bestOf, refresh, add, attach, update, remove, loadBuffer, analyze, events, rateInfo, stretch, creditOf, tier, rate, uses, engineFor, globalEngine, engineChanged, ENGINES, ENGINE_INFO, SIMPLE, engineName, DEFAULT_ENGINE, engineChoices, reject, SongError, stonesPerMin, trackRate, mmss,
    exportMetas, importMetas, keepOnly, enqueue, get job() { return job; }, get queued() { return queue.slice(); },
    list: () => metas, playable: game => metas.filter(m => uses(m, game)), get: id => metas.find(m => m.id === id) };
})();
