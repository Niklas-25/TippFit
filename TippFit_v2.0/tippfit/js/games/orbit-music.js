// =====================================================================
// v23: MUSIK FÜR DEN PLANETEN-TANZ
// ---------------------------------------------------------------------
// Ein kleiner Synthesizer im Browser (keine Audiodateien):
//   Schlagzeug (Bass-Drum, Clap, Hi-Hats, Becken, Wirbel), Bass,
//   Flächen-Akkorde mit „Pumpen“ (Sidechain), Arpeggio, Lead-Melodie
//   mit Echo und Hall. Sechs eigene Stücke (eines pro Welt), jeweils
//   mit Akkordfolge, Bass-Figur und zwei Melodie-Teilen (A und B).
// Aufbau eines Levels: Einzählen → Intro (Beat, Bass, Fläche) →
//   ab Takt 2 Arpeggio → ab Takt 4 Melodie (A, B, A, B …), alle 8 Takte
//   ein Schlagzeug-Wirbel und ein Becken. Am Ziel ein Schluss-Akkord.
// Die Treffer spielen Akkordtöne, die zur Musik passen.
// =====================================================================

const OrbitMusic = (() => {
  const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10];
  const midi = m => 440 * Math.pow(2, (m - 69) / 12);

  // ---------- Die Stücke ----------
  // key = MIDI-Ton der Stufe 1 (Melodie-Lage), prog = Akkorde als Tonleiter-Stufe (0 = I),
  // kick/clap/bass: 8 Achtel pro Takt; hat/arp: 16 Sechzehntel pro Takt.
  // Melodie: ein Zeichen pro Achtel – Stufe 1–7, „'“ = Oktave höher, „,“ = tiefer, „-“ = halten, „.“ = Pause.
  const SONGS = {
    sonne: { name: 'Sonnenaufgang', key: 72, minor: false, prog: [0, 4, 5, 3], lead: 'pluck',
      kick: 'x...x...', clap: '..x...x.', hat: '..c...c...c...cc', bass: 'R..R..RO', arp: '0.1.2.1.0.1.2.3.',
      A: "5 - 3 - 5 6 5 - | 7, - 2 - 5 - 4 3 | 3 - 1 - 3 4 3 2 | 1 - - - . 6, 1 2",
      B: "1' - 7 - 6 - 5 - | 5 - 4 - 2 - 5 - | 6 - 5 - 3 - 1 - | 4 - 3 - 2 - . -" },
    wellen: { name: 'Meeresrauschen', key: 74, minor: false, prog: [0, 5, 3, 4], lead: 'bell',
      kick: 'x.x.x.x.', clap: '..x...x.', hat: '..o...o...o...o.', bass: '.R.R.R.O', arp: '0213021302130213',
      A: "3 - 2 1 2 - 3 5 | 3 - - 2 1 - 6, - | 1 - 2 3 4 - 3 2 | 2 - - - 5, - 7, -",
      B: "5 - 6 5 3 - 2 1 | 6, - 1 - 3 - 2 - | 1 - 4 - 3 - 2 1 | 2 - 3 - 4 - 5 -" },
    wirbel: { name: 'Wirbelsturm', key: 69, minor: true, prog: [0, 5, 2, 6], lead: 'saw',
      kick: 'x.x.x.x.', clap: '..x...x.', hat: 'c.cc.cc.c.cc.cco', bass: 'R..R..R.', arp: '0.2.1.2.0.2.1.3.',
      A: "5 - 1' - 7 - 5 - | 6 - - 5 3 - 1 - | 3 - 5 - 7 - 5 3 | 2 - - - 7, - 2 -",
      B: "1' - 1' 7 5 - 3 - | 4 - 3 4 6 - 5 - | 5 - 3 - 1 - 3 5 | 7 - 5 - 2' - 7 -" },
    tempo: { name: 'Hase gegen Schildkröte', key: 76, minor: true, prog: [0, 3, 6, 2], lead: 'square',
      kick: 'x.x.x.x.', clap: '..x...x.', hat: 'ccocccocccocccoc', bass: 'RRORRROR', arp: '',
      A: "1 1 . 3 . 5 4 3 | 4 - 3 4 6 - 4 - | 7, - 2 - 4 - 2 7, | 3 - - 2 1 - . -",
      B: "5 - 5 6 5 - 3 - | 6 - 6 7 6 - 4 - | 4 - 4 5 4 - 2 - | 3 - 2 - 1 - 7, -" },
    tausch: { name: 'Links-rechts-Funk', key: 77, minor: false, prog: [0, 3, 5, 4], lead: 'square',
      kick: 'x..x..x.', clap: '..x...x.', hat: 'c.ccc.ccc.ccc.co', bass: 'R..RO.5.', arp: '..0...1...2...1.',
      A: "1' - 6 5 . 5 6 1' | 2' - 1' 6 4 - . - | 6 - 5 3 . 3 5 6 | 5 - - - 7 - 5 -",
      B: "3 4 5 - 5 - 6 5 | 4 - 4 - 2 - 4 - | 3 - 3 - 1 - 3 - | 2 - 3 - 4 - 5 -" },
    sterne: { name: 'Sternenstaub', key: 71, minor: true, prog: [0, 4, 5, 3], lead: 'saw',
      kick: 'x.x.x.x.', clap: '..x...x.', hat: '..o...o...o...oc', bass: 'RRRRRRRR', arp: '0121012101210121',
      A: "5 - 3 - 1 - 3 5 | 5 - 2 - 7, - 2 - | 3 - 1 - 6, - 1 3 | 4 - - - 6 - 5 4",
      B: "1' - 7 - 5 - 3 - | 2 - 5 - 7 - 5 - | 3 - 6 - 1' - 6 - | 4 - 6 - 1' - 7 -" }
  };

  // Melodie-Text → Noten {step (Achtel 0–31), m (MIDI), len (Achtel)}
  function parseMel(txt, key, scale) {
    const toks = txt.replace(/\|/g, ' ').trim().split(/\s+/);
    const out = [];
    toks.forEach((tk, i) => {
      if (tk === '-') { if (out.length && out[out.length - 1].end === i) { out[out.length - 1].len++; out[out.length - 1].end++; } return; }
      if (tk === '.') return;
      const d = parseInt(tk, 10), up = (tk.match(/'/g) || []).length, down = (tk.match(/,/g) || []).length;
      const m = key + scale[(d - 1) % 7] + 12 * Math.floor((d - 1) / 7) + 12 * (up - down);
      out.push({ step: i, m, len: 1, end: i + 1 });
    });
    return out;
  }
  for (const id in SONGS) {
    const S = SONGS[id];
    S.scale = S.minor ? MIN : MAJ;
    S.melA = parseMel(S.A, S.key, S.scale); S.melB = parseMel(S.B, S.key, S.scale);
  }
  // Akkord (Dreiklang) einer Stufe als Halbtöne über der Tonart
  function chord(S, deg) {
    const sc = S.scale, at = k => sc[k % 7] + 12 * Math.floor(k / 7);
    return [at(deg), at(deg + 2), at(deg + 4)];
  }

  // ---------- Mischpult ----------
  let noiseBuf = null;
  function noiseBuffer(ac) {
    if (noiseBuf && noiseBuf.sampleRate === ac.sampleRate) return noiseBuf;
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return noiseBuf;
  }
  function impulse(ac, sec) {
    const len = Math.round(ac.sampleRate * sec), b = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    return b;
  }

  function create(ac, out, songId) {
    const S = SONGS[songId] || SONGS.sonne;
    const g = n => { const x = ac.createGain(); x.gain.value = n; return x; };
    const master = g(0.9); master.connect(out);
    // sanfter Begrenzer, damit nichts übersteuert
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.18;
    comp.connect(master);
    const rev = ac.createConvolver(); rev.buffer = impulse(ac, 2.4);
    const revOut = g(0.32); rev.connect(revOut); revOut.connect(comp);
    const delay = ac.createDelay(2), fb = g(0.34), dlp = ac.createBiquadFilter(), dOut = g(0.28);
    dlp.type = 'lowpass'; dlp.frequency.value = 2600;
    delay.connect(dlp); dlp.connect(fb); fb.connect(delay); dlp.connect(dOut); dOut.connect(comp);
    const drums = g(0.85); drums.connect(comp);
    const pump = g(1); pump.connect(comp);                 // Bass + Fläche „atmen“ mit der Bass-Drum
    const padBus = g(1); padBus.connect(pump); const padRev = g(0.5); padBus.connect(padRev); padRev.connect(rev);
    const bassBus = g(1); bassBus.connect(pump);
    const lead = g(1); lead.connect(comp); const leadFx = g(0.55); lead.connect(leadFx); leadFx.connect(delay); leadFx.connect(rev);
    const arpBus = g(0.8); arpBus.connect(comp); const arpFx = g(0.4); arpBus.connect(arpFx); arpFx.connect(delay);
    const hitBus = g(1); hitBus.connect(comp); const hitFx = g(0.5); hitBus.connect(hitFx); hitFx.connect(rev);
    const nb = noiseBuffer(ac);

    // ----- Klangerzeuger -----
    function voice(dest, { f, t, dur, type = 'sawtooth', vol = 0.1, a = 0.005, d = 0.12, sus = 0.6, r = 0.12, cut, env = 1, q = 0.7, n = 1, spread = 10, sub = 0 }) {
      const amp = ac.createGain();
      amp.gain.setValueAtTime(0.0001, t);
      amp.gain.linearRampToValueAtTime(vol, t + a);
      amp.gain.setTargetAtTime(vol * sus, t + a, d / 3);
      amp.gain.setValueAtTime(vol * sus, t + Math.max(a, dur));
      amp.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(a, dur) + r);
      let node = amp;
      if (cut) {
        const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = q;
        fl.frequency.setValueAtTime(cut * env, t); fl.frequency.setTargetAtTime(cut, t + 0.005, Math.max(0.03, d / 2));
        fl.connect(amp); node = fl;
      }
      amp.connect(dest);
      const stop = t + Math.max(a, dur) + r + 0.05;
      for (let i = 0; i < n; i++) {
        const o = ac.createOscillator(); o.type = type; o.frequency.value = f;
        o.detune.value = n > 1 ? (i / (n - 1) - 0.5) * 2 * spread : 0;
        const og = g(1 / Math.sqrt(n)); o.connect(og); og.connect(node); o.start(t); o.stop(stop);
      }
      if (sub) { const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = f / 2; const og = g(sub); o.connect(og); og.connect(amp); o.start(t); o.stop(stop); }
    }
    function noise(dest, t, dur, vol, { hp, lp, bp, q = 1, a = 0.001, sweep } = {}) {
      const src = ac.createBufferSource(); src.buffer = nb;
      const amp = ac.createGain();
      amp.gain.setValueAtTime(0.0001, t); amp.gain.linearRampToValueAtTime(vol, t + a); amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      let node = src;
      const filt = (type, f) => { const x = ac.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; node.connect(x); node = x; return x; };
      if (hp) filt('highpass', hp);
      if (lp) filt('lowpass', lp);
      if (bp) { const x = filt('bandpass', bp); if (sweep) { x.frequency.setValueAtTime(bp, t); x.frequency.exponentialRampToValueAtTime(sweep, t + dur); } }
      node.connect(amp); amp.connect(dest);
      src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.05);
    }
    const kick = (t, v = 1) => {
      const o = ac.createOscillator(), a = ac.createGain();
      o.frequency.setValueAtTime(165, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.11);
      a.gain.setValueAtTime(0.95 * v, t); a.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
      o.connect(a); a.connect(drums); o.start(t); o.stop(t + 0.35);
      noise(drums, t, 0.012, 0.25 * v, { hp: 3000 });
    };
    const clap = (t, v = 1) => { for (let i = 0; i < 3; i++) noise(drums, t + i * 0.011, 0.03, 0.32 * v, { bp: 1300, q: 1.2 }); noise(drums, t + 0.03, 0.2, 0.22 * v, { bp: 1500, q: 0.9 }); };
    const snare = (t, v = 1) => { noise(drums, t, 0.14, 0.3 * v, { bp: 2200, q: 0.7 }); voice(drums, { f: 190, t, dur: 0.02, type: 'triangle', vol: 0.25 * v, d: 0.04, sus: 0.1, r: 0.06 }); };
    const hat = (t, open, v = 1) => noise(drums, t, open ? 0.2 : 0.04, (open ? 0.1 : 0.075) * v, { hp: open ? 7000 : 8500 });
    const crash = t => noise(drums, t, 1.6, 0.14, { hp: 4500 });
    const riser = (t, dur) => noise(drums, t, dur, 0.09, { bp: 500, sweep: 7000, q: 2, a: dur * 0.9 });
    const stick = (t, hi) => voice(drums, { f: hi ? 1760 : 1320, t, dur: 0.01, type: 'square', vol: 0.09, d: 0.02, sus: 0.05, r: 0.04, cut: 4000 });

    const LEAD = {
      pluck:  (f, t, dur) => voice(lead, { f, t, dur, type: 'square', vol: 0.06, a: 0.003, d: 0.22, sus: 0.25, r: 0.18, cut: 2400, env: 2.2, n: 2, spread: 7 }),
      bell:   (f, t, dur) => { voice(lead, { f, t, dur, type: 'sine', vol: 0.12, a: 0.002, d: 0.5, sus: 0.3, r: 0.35 }); voice(lead, { f: f * 2, t, dur: dur * 0.5, type: 'triangle', vol: 0.03, a: 0.002, d: 0.2, sus: 0.1, r: 0.2 }); },
      saw:    (f, t, dur) => voice(lead, { f, t, dur, type: 'sawtooth', vol: 0.055, a: 0.012, d: 0.25, sus: 0.7, r: 0.16, cut: 2800, env: 1.6, n: 3, spread: 14 }),
      square: (f, t, dur) => voice(lead, { f, t, dur, type: 'square', vol: 0.05, a: 0.006, d: 0.2, sus: 0.55, r: 0.12, cut: 2200, env: 1.8, n: 2, spread: 9 })
    };

    // ----- Ablauf -----
    let lastPump = -1, hitNo = 0;
    const lim = (m, lo, hi) => { while (m < lo) m += 12; while (m > hi) m -= 12; return m; };
    function chordAt(bar) { return chord(S, S.prog[((bar % S.prog.length) + S.prog.length) % S.prog.length]); }

    // b = Schlag (Sechzehntel-genau), at = Audio-Zeit, spb = Sekunden pro Schlag, info = {count, end}
    function step(b, at, spb, info) {
      const s16 = Math.round(b * 4), bar = Math.floor(s16 / 16), i16 = ((s16 % 16) + 16) % 16, i8 = i16 / 2;
      const onBeat = i16 % 4 === 0, on8 = i16 % 2 === 0;
      delay.delayTime.setValueAtTime(Math.min(1.9, spb * 0.75), at);   // Echo im punktierten Achtel
      if (info.count) {   // Einzählen: Klick + Anschwellen
        if (onBeat) stick(at, i16 === 0);
        if (b === -4) { riser(at, spb * 4); chordAt(0).forEach(iv => voice(padBus, { f: midi(lim(S.key - 12 + iv, 52, 70)), t: at, dur: spb * 3.8, type: 'sawtooth', vol: 0.016, a: spb * 3, d: 0.3, sus: 1, r: 0.3, cut: 1300, n: 2, spread: 12 })); }
        return;
      }
      const ch = chordAt(bar), rootSemi = ch[0];
      const lvl = bar < 2 ? 0 : bar < 4 ? 1 : 2;   // Intro → Groove → mit Melodie
      // Pumpen
      if (onBeat && at > lastPump) {
        pump.gain.cancelScheduledValues(at); pump.gain.setValueAtTime(0.3, at); pump.gain.linearRampToValueAtTime(1, at + spb * 0.55); lastPump = at;
      }
      // Schlagzeug
      if (on8 && S.kick[i8] === 'x') kick(at);
      if (on8 && S.clap[i8] === 'x' && lvl >= 1) clap(at, 0.9);
      const h = S.hat[i16];
      if (h === 'c' && (lvl >= 1 || onBeat)) hat(at, false, i16 % 4 === 2 ? 1 : 0.7);
      if (h === 'o' && lvl >= 1) hat(at, true);
      if (bar % 8 === 7 && i16 >= 12 && lvl >= 1) snare(at, 0.4 + (i16 - 12) * 0.18);   // Wirbel vor dem nächsten Teil
      if (bar % 8 === 7 && i16 === 0) riser(at, spb * 4);
      if (bar > 0 && bar % 8 === 0 && i16 === 0) crash(at);
      // Bass
      if (on8) {
        const bt = S.bass[i8], bm = lim(S.key + rootSemi - 24, 36, 50);
        if (bt && bt !== '.' && bt !== '-') {
          const m = bt === 'O' ? bm + 12 : bt === '5' ? bm + 7 : bm;
          voice(bassBus, { f: midi(m), t: at, dur: spb * 0.38, type: 'sawtooth', vol: 0.13, a: 0.004, d: 0.12, sus: 0.55, r: 0.06, cut: 520, env: 3.2, q: 2, sub: 0.7 });
        }
      }
      // Fläche: ganzer Takt
      if (i16 === 0) ch.forEach(iv => voice(padBus, { f: midi(lim(S.key - 12 + iv, 52, 70)), t: at, dur: spb * 3.85, type: 'sawtooth', vol: 0.018, a: 0.08, d: 0.4, sus: 0.85, r: 0.35, cut: 1500, env: 1.4, n: 2, spread: 12 }));
      // Arpeggio
      if (lvl >= 1 && S.arp && S.arp[i16] && S.arp[i16] !== '.') {
        const k = +S.arp[i16], m = S.key + (k === 3 ? ch[0] + 12 : ch[k]);
        voice(arpBus, { f: midi(lim(m, 64, 86)), t: at, dur: spb * 0.16, type: 'triangle', vol: 0.05, a: 0.002, d: 0.1, sus: 0.2, r: 0.1, cut: 3500, env: 1.5 });
      }
      // Melodie (Teil A und B im Wechsel, je 4 Takte)
      if (lvl >= 2 && on8) {
        const phrase = Math.floor((bar - 4) / 4), mel = phrase % 2 === 0 ? S.melA : S.melB;
        const pos = ((bar - 4) % 4) * 8 + i8;
        const nt = mel.find(x => x.step === pos);
        if (nt) LEAD[S.lead](midi(nt.m), at, nt.len * spb * 0.5 * 0.92);
      }
    }
    // Ton zum Treffer: Akkordtöne nach oben, passt immer zur Musik
    function hit(b, at, perfect) {
      const bar = Math.floor(Math.round(b * 4) / 16), ch = chordAt(bar);
      const seq = [0, 1, 2, 3, 2, 1], k = seq[hitNo++ % seq.length];
      const m = lim(S.key + 12 + (k === 3 ? ch[0] + 12 : ch[k]), 79, 98);
      voice(hitBus, { f: midi(m), t: at, dur: 0.05, type: 'sine', vol: 0.11, a: 0.002, d: 0.3, sus: 0.15, r: 0.3 });
      voice(hitBus, { f: midi(m) * 3, t: at, dur: 0.02, type: 'sine', vol: perfect ? 0.025 : 0.012, a: 0.001, d: 0.1, sus: 0.05, r: 0.12 });
    }
    // Schluss: Akkord, Becken, kleiner Lauf nach oben
    function outro(b, at, spb) {
      const ch = chordAt(Math.floor(b / 4));
      crash(at); kick(at);
      ch.concat([ch[0] + 12]).forEach((iv, i) => {
        voice(padBus, { f: midi(lim(S.key - 12 + iv, 52, 76)), t: at, dur: spb * 6, type: 'sawtooth', vol: 0.022, a: 0.02, d: 0.6, sus: 0.8, r: 1.2, cut: 2200, n: 2, spread: 12 });
        LEAD[S.lead](midi(lim(S.key + iv, 68, 92)), at + i * spb * 0.25, spb * 2);
      });
      voice(bassBus, { f: midi(lim(S.key + ch[0] - 24, 36, 50)), t: at, dur: spb * 4, type: 'sawtooth', vol: 0.12, a: 0.005, d: 0.4, sus: 0.6, r: 0.8, cut: 500, sub: 0.7 });
    }
    function stop(fade = 0.25) {
      const t = ac.currentTime;
      try { master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(0.0001, t + fade); } catch (e) {}
      setTimeout(() => { try { master.disconnect(); } catch (e) {} }, fade * 1000 + 100);
    }
    return { step, hit, outro, stop, song: S };
  }

  return { create, SONGS, parseMel };
})();
