// =====================================================================
// v2.9: ORCHESTER FÜR DIE EINGEBAUTEN LIEDER (Takt-Tasten)
// ---------------------------------------------------------------------
// Spielt mehrstimmige Sätze (js/arrangements.js) mit echten, einzeln
// aufgenommenen Instrumenten-Tönen. Die Töne liegen als kleine MP3-Stücke
// in js/klang/*.js und werden erst geladen, wenn ein Lied sie braucht –
// auch ohne Internet und direkt per Doppelklick (file://).
// Quelle: „VSCO 2 Community Edition“ von Versilian Studios (CC0 1.0),
// Klavier: Simon Dalzell / Ivy Audio. Siehe js/klang/LIZENZ.txt.
// Aufbau: Ton → Lautstärke → Platz im Raum → Hall → Begrenzer → Lied-Kanal
// Klappt das Laden nicht, spielt Takt-Tasten den einfachen Klang wie früher.
// =====================================================================

const Klang = (() => {
  // pan: Platz im Raum (−1 links … 1 rechts), rel: Ausklingen in s, hall: Anteil Hall
  const INST = {
    vln: { pan: -0.45, rel: 0.1, hall: 0.34 }, vlnS: { pan: -0.45, rel: 0.09, hall: 0.3 }, vlnP: { pan: -0.4, rel: 0.4, hall: 0.3 },
    vla: { pan: 0.2, rel: 0.1, hall: 0.34 }, vlaS: { pan: 0.2, rel: 0.09, hall: 0.3 },
    vcl: { pan: 0.4, rel: 0.1, hall: 0.3 }, vclS: { pan: 0.4, rel: 0.1, hall: 0.26 }, vclP: { pan: 0.35, rel: 0.5, hall: 0.24 },
    kb: { pan: 0.5, rel: 0.1, hall: 0.2 }, kbP: { pan: 0.45, rel: 0.5, hall: 0.18 },
    fl: { pan: -0.12, rel: 0.07, hall: 0.36 }, kl: { pan: -0.05, rel: 0.06, hall: 0.34 },
    fg: { pan: 0.12, rel: 0.06, hall: 0.32 }, fgS: { pan: 0.12, rel: 0.08, hall: 0.3 },
    hrn: { pan: -0.3, rel: 0.09, hall: 0.42 }, trp: { pan: 0.12, rel: 0.07, hall: 0.38 },
    tbn: { pan: 0.28, rel: 0.08, hall: 0.36 }, tub: { pan: 0.35, rel: 0.09, hall: 0.28 },
    pk: { pan: 0, rel: 0.8, hall: 0.3 }, bk: { pan: 0.05, rel: 1.2, hall: 0.3 },
    kla: { pan: 0, rel: 0.12, hall: 0.2 },
    // v3.1: Konzertflügel in zwei Anschlagstärken (S leise, L laut); „flg“ sucht sich den passenden Ton selbst aus
    flgS: { pan: 0, rel: 0.1, hall: 0.17 }, flgL: { pan: 0, rel: 0.1, hall: 0.17 }, gls: { pan: -0.2, rel: 0.6, hall: 0.36 }
  };
  const raw = {}, ready = {}, loading = {};
  let ir = null, irRate = 0;

  // ruft jede Datei in js/klang auf
  function add(name, data) { raw[name] = data; }

  function loadScript(name) {
    return new Promise((ok, bad) => {
      if (raw[name]) { ok(); return; }
      const el = document.createElement('script');
      el.src = `js/klang/${name}.js`;
      el.onload = () => raw[name] ? ok() : bad(new Error('Klang fehlt: ' + name));
      el.onerror = () => { el.remove(); bad(new Error('Klang fehlt: ' + name)); };
      document.head.appendChild(el);
    });
  }

  function decode(ac, b64) {
    const bin = atob(b64), u = new Uint8Array(bin.length);
    for (let i = 0; i < u.length; i++) u[i] = bin.charCodeAt(i);
    return new Promise((ok, bad) => { const p = ac.decodeAudioData(u.buffer, ok, bad); if (p && p.catch) p.catch(bad); });
  }

  // MP3 setzt vor den Ton etwas Stille: bis zum ersten hörbaren Wert überspringen
  function firstSound(d, rate) {
    const n = Math.min(d.length, Math.round(rate * 0.12));
    for (let i = 0; i < n; i++) if (Math.abs(d[i]) > 0.004) return Math.max(0, i - 8) / rate;
    return 0;
  }

  // Lange Töne: eine Stelle in der Mitte nahtlos (überblendet) wiederholen, damit sie beliebig lang klingen
  function makeLoop(buf) {
    const d = buf.getChannelData(0), r = buf.sampleRate, x = Math.round(0.45 * r);
    const end = Math.min(d.length - Math.round(0.08 * r), Math.round(2.68 * r)), start = end - Math.round(1.35 * r);
    if (start - x < 0) return null;
    for (let i = 0; i < x; i++) {
      const k = (i + 1) / x;
      d[end - x + i] = d[end - x + i] * Math.cos(k * Math.PI / 2) + d[start - x + i] * Math.sin(k * Math.PI / 2);
    }
    return { a: start / r, b: end / r };
  }

  function loadInst(ac, name) {
    if (ready[name]) return Promise.resolve(ready[name]);
    if (!loading[name]) {
      loading[name] = loadScript(name).then(() => Promise.all(raw[name].n.map(async ([m, gain, b64]) => {
        const buf = await decode(ac, b64);
        return { m, gain, buf, from: firstSound(buf.getChannelData(0), buf.sampleRate), loop: raw[name].loop ? makeLoop(buf) : null };
      }))).then(list => { ready[name] = list; raw[name].n = null; delete loading[name]; return list; },
        e => { delete loading[name]; throw e; });
    }
    return loading[name];
  }

  // Hall eines kleinen Konzertsaals: abklingendes, dunkler werdendes Rauschen
  function hall(ac) {
    if (ir && irRate === ac.sampleRate) return ir;
    const r = ac.sampleRate, n = Math.round(r * 1.9), b = ac.createBuffer(2, n, r);
    let seed = 1234567;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; };
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      let lp = 0, sum = 0;
      for (let i = 0; i < n; i++) {
        const t = i / r, a = Math.min(1, t / 0.018) * Math.exp(-t * 3.4);
        const k = 0.5 * Math.exp(-t * 1.6) + 0.06;
        lp += (rnd() - lp) * k;
        d[i] = lp * a; sum += d[i] * d[i];
      }
      const g = 1 / Math.sqrt(sum);
      for (let i = 0; i < n; i++) d[i] *= g;
    }
    irRate = r;
    return (ir = b);
  }

  const has = song => typeof ARRANGE !== 'undefined' && !!ARRANGE[song.id];

  // Alle Instrumente eines Satzes laden (arr: {gain, events} aus js/arrangements.js oder js/klavier.js)
  function load(ac, arr) {
    return Promise.all([...new Set(arr.events.flatMap(e => e.i === 'flg' ? ['flgS', 'flgL'] : [e.i]))].map(i => loadInst(ac, i)));
  }

  // Flügel: leise Töne klingen dunkler, laute heller. Statt eines Filters je Ton gibt es wenige feste Stufen
  // (Anschlag × Platz auf der Klaviatur: tiefe Töne links, hohe rechts).
  const TOUCH = [{ to: 0.32, i: 'flgS', hz: 1500 }, { to: 0.46, i: 'flgS', hz: 2600 }, { to: 0.6, i: 'flgS', hz: 6000 }, { to: 0.76, i: 'flgL', hz: 4200 }, { to: 0.88, i: 'flgL', hz: 7500 }, { to: 9, i: 'flgL', hz: 0 }];

  // Lied ab Zeit t0 spielen. Die Töne werden in kleinen Portionen vorgeplant (schont langsame Rechner).
  // v3.2: spb darf auch eine Funktion sein (Schlag → Zeit), wenn das Lied unterwegs schneller wird. Töne mit „own“ spielt
  // nicht das Orchester, sondern der Mensch an der Tastatur (player.sound).
  function play(ac, arr, spb, t0, dest) {
    const when = typeof spb === 'function' ? spb : b => t0 + b * spb;
    const ev = arr.events, chains = {};
    const lim = ac.createDynamicsCompressor();
    lim.threshold.value = -9; lim.knee.value = 8; lim.ratio.value = 6; lim.attack.value = 0.004; lim.release.value = 0.2;
    const master = ac.createGain(); master.gain.value = arr.gain;
    const conv = ac.createConvolver(); conv.normalize = false; conv.buffer = hall(ac);
    const wet = ac.createGain(); wet.gain.value = 0.9;
    conv.connect(wet).connect(master); master.connect(lim).connect(dest);
    function chain(i) {
      if (chains[i]) return chains[i];
      const g = ac.createGain(), send = ac.createGain();
      send.gain.value = INST[i].hall;
      let out = g;
      if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = INST[i].pan; g.connect(p); out = p; }
      out.connect(master); g.connect(send).connect(conv);
      return (chains[i] = g);
    }
    // Flügel: eigener Weg je Anschlagstufe und Tonlage
    function grand(e, step) {
      const zone = e.m < 48 ? 0 : e.m < 60 ? 1 : e.m < 72 ? 2 : 3, key = 'flg' + step + zone;
      if (chains[key]) return chains[key];
      const g = ac.createGain(), send = ac.createGain(), T = TOUCH[step];
      let out = g;
      if (T.hz) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = T.hz * [0.6, 0.85, 1.1, 1.5][zone]; f.Q.value = 0.3; g.connect(f); out = f; }
      send.gain.value = INST[T.i].hall; out.connect(send).connect(conv);
      if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = [-0.3, -0.12, 0.1, 0.28][zone]; out.connect(p); out = p; }
      out.connect(master);
      return (chains[key] = g);
    }
    let next = 0;
    function note(e, from) {
      const step = e.i === 'flg' ? TOUCH.findIndex(x => e.v < x.to) : -1, iName = step < 0 ? e.i : TOUCH[step].i;
      const inst = ready[iName], cf = INST[iName];
      let best = inst[0];
      for (const x of inst) if (Math.abs(x.m - e.m) < Math.abs(best.m - e.m)) best = x;
      const at = from === undefined ? when(e.b) : from, dur = Math.max(0.06, when(e.b + e.d * e.leg) - Math.max(at, when(e.b)));
      const src = ac.createBufferSource(), g = ac.createGain();
      const rate = e.i === 'bk' ? 1 : Math.pow(2, (e.m - best.m) / 12);
      src.buffer = best.buf;
      src.playbackRate.value = rate;
      const v = (step < 0 ? e.v : 0.16 + 1.05 * e.v * e.v) * best.gain;
      let end = at + dur, stop = end + cf.rel * 5;
      if (best.loop) { src.loop = true; src.loopStart = best.loop.a; src.loopEnd = best.loop.b; }
      else stop = Math.min(stop, at + (best.buf.duration - best.from) / rate);
      g.gain.setValueAtTime(v, at);
      // lange Töne atmen: leicht anschwellen und wieder zurück
      if (best.loop && dur > 1) { g.gain.setValueAtTime(v * 0.88, at); g.gain.linearRampToValueAtTime(v * 1.04, at + dur * 0.45); g.gain.linearRampToValueAtTime(v * 0.86, end); }
      if (stop > end) g.gain.setTargetAtTime(0, end, cf.rel);
      src.connect(g).connect(step < 0 ? chain(e.i) : grand(e, step));
      src.start(at, best.from);
      src.stop(stop);
      // Taste zu früh losgelassen: Ton klingt gleich aus
      return () => { const t = Math.max(ac.currentTime, at); g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.06); };
    }
    function pump(until) { while (next < ev.length && when(ev[next].b) < until) { const e = ev[next++]; if (!e.own) note(e); } return next < ev.length; }
    let timer = null;
    const player = {
      pump, sound: note,
      start() { if (pump(ac.currentTime + 4)) timer = setInterval(() => { if (!pump(ac.currentTime + 4)) player.stop(); }, 400); return player; },
      stop() { clearInterval(timer); timer = null; }
    };
    return player;
  }

  return { add, has, load, play, INST };
})();
