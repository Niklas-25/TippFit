// =====================================================================
// v2.9: MEHRSTIMMIGE SÄTZE für die eingebauten Lieder mit Original-Vorlage
// ---------------------------------------------------------------------
// Vorlagen sind gemeinfrei; die Sätze sind für TippFit eingerichtet.
// Die Steine kommen weiter nur aus der Melodie in js/songs.js – hier steht,
// was man dazu HÖRT. Eigene Stücke (Groove, Turbo, Rock) stehen hier nicht
// und klingen deshalb wie bisher.
//
// Eine Stimme: { i: Instrument(e), v: Lautstärke, n: Noten } oder
//   { i, v, mel: [von, bis] } = Melodie des Liedes (Schläge ab Liedanfang)
//   o: Oktaven höher/tiefer, at: Beginn in Schlägen, leg: gehaltener Anteil,
//   s: Instrument für kurze Noten (bis 0,5 Schläge), z. B. kurzer Bogenstrich
// Noten wie in songs.js, Akkorde mit „+“: C4+E4+G4/1
// Instrumente: vln Geigen, vla Bratschen, vcl Celli, kb Kontrabass (S = kurz
//   gestrichen, P = gezupft), fl Flöte, kl Klarinette, fg Fagott, hrn Horn,
//   trp Trompete, tbn Posaune, tub Tuba, pk Pauke, bk Becken, kla Klavier,
//   gls Glockenspiel
// =====================================================================

const ARRANGE = (() => {
  const rep = (n, t) => Array(n).fill(t).join(' ');

  // ---------- Deutschlandhymne: Streichquartett wie bei Haydn, dann volles Orchester ----------
  const D1 = {
    a: 'C4/1.5 C4/0.5 | F4/1 E4/1 F4/1 F4/1 | C4/1 C4/1 F4/1 F4/1 | D4/1 C4/1 C4/1 C4/0.5 B3/0.5 | E4/2',
    t: 'A3/1.5 G3/0.5 | C4/1 C4/1 Bb3/1 C4/1 | Bb3/1 A3/1 Bb3/1 C4/1 | G3/1 A3/1 Bb3/1 A3/0.5 G3/0.5 | G3/2',
    b: 'F3/1.5 E3/0.5 | F3/1 C3/1 D3/1 A2/1 | C3/1 F2/1 Bb2/1 A2/1 | G2/1 F2/1 E2/1 F2/0.5 G2/0.5 | C3/2'
  };
  const D2 = {
    a: 'E4/1 F4/1 | C4/1 G3/1 G4/1 F4/1 | C4/1 G3/1 G4/1 G4/1 | F4/1.5 D4/0.5 D4/1 F4/1 | E4/2',
    t: 'C4/1 C4/1 | Bb3/1 E3/1 E4/1 C4/1 | Bb3/1 E3/1 E4/1 C4/1 | C4/1.5 C4/0.5 G3/1 D4/1 | G3/1 Bb3/1',
    b: 'C3/1 C3/1 | C3/1 C3/1 C3/1 F3/1 | C3/1 C3/1 C3/1 E3/1 | F3/1.5 F#3/0.5 G3/1 G2/1 | C3/1 Bb2/1'
  };
  const D3 = {
    a: 'A4/2 | F4/1 F4/1 F4/1.5 F4/0.5 | G4/1 F4/1 E4/2 | F4/1 D4/1 C4/1 E4/1 | C4/2',
    t: 'C4/2 | D4/1 C4/1 Bb3/1.5 A3/0.5 | D4/1 C4/1 Bb3/2 | A3/0.5 Bb3/0.5 G3/1 A3/1 Bb3/1 | A3/2',
    b: 'A2/2 | Bb2/1 A2/1 Bb2/1.5 F2/0.5 | G2/1 A2/1 C3/2 | F2/0.5 D3/0.5 Bb2/1 C3/1 C3/1 | F2/2'
  };

  // ---------- Bayernhymne: feierlicher Bläsersatz mit Streichern ----------
  const B1 = {
    a: 'D4/2 Bb3/1 F4/1 | Eb4/2 C4/2 | D4/2 Bb3/1 Eb4/1 | D4/1.5 C4/0.5 Bb3/2 | Bb3/2 E4/1 C4/1 | C4/2 F4/2 | F4/1.5 F4/0.5 F4/1 E4/1 | C4/3 R/1',
    t: 'Bb3/2 F3/1 D4/1 | C4/2 A3/2 | Bb3/2 F3/1 Bb3/1 | Bb3/1.5 A3/0.5 F3/2 | G3/2 Bb3/1 Bb3/1 | A3/2 C4/2 | C4/1.5 D4/0.5 C4/1 Bb3/1 | A3/3 R/1',
    b: 'Bb2/2 Bb2/1 D3/1 | C3/2 F2/2 | Bb2/2 Bb2/1 Eb3/1 | F3/1.5 F2/0.5 Bb2/2 | G2/2 C3/1 C3/1 | F2/2 F3/2 | A2/1.5 Bb2/0.5 C3/1 C3/1 | F2/3 R/1'
  };
  const B2 = end => ({
    a: 'Eb4/2 A3/1 C4/1 | Bb3/1 Eb4/1 D4/2 | G4/2 F4/1 E4/1 | F4/2 C4/2 | D4/2 Bb3/1 F4/1 | G4/2 Eb4/1 Db4/1 | D4/1 Eb4/1 Eb4/2 | F4/' + end,
    t: 'A3/2 F3/1 A3/1 | F3/1 Bb3/1 Bb3/2 | D4/2 C4/1 C4/1 | C4/2 A3/2 | Bb3/2 F3/1 Ab3/1 | Bb3/2 Bb3/1 Bb3/1 | Bb3/1 Bb3/1 C4/2 | D4/' + end,
    b: 'F2/2 F2/1 F2/1 | Bb2/1 Eb3/1 Bb2/2 | G2/2 A2/1 Bb2/1 | A2/2 F3/1 Eb3/1 | D3/2 Bb2/1 D3/1 | Eb3/2 Eb3/1 E3/1 | F3/1 Eb3/1 F2/2 | Bb2/' + end
  });

  // ---------- Ode an die Freude ----------
  const F1 = {   // Begleitung zu „Freude, schöner Götterfunken“ (4 Takte, Ganzschluss)
    a: 'C4/1 C4/1 B3/1 C4/1 | B3/1 B3/1 C4/1 B3/1 | A3/1 A3/1 B3/1 C4/1 | B3/1.5 G3/0.5 G3/2',
    t: 'G3/1 G3/1 G3/1 G3/1 | G3/1 G3/1 G3/1 G3/1 | E3/1 E3/1 G3/1 G3/1 | F3/1.5 E3/0.5 E3/2',
    b: 'C3/1 C3/1 D3/1 E3/1 | E3/1 D3/1 C3/1 G2/1 | A2/1 A2/1 G2/1 C3/1 | G2/1.5 C3/0.5 C3/2'
  };
  const F2 = {   // „Deine Zauber binden wieder“
    a: 'B3/1 B3/1 C4/1 G3/1 | B3/1 C4/1 C4/1 G3/1 | B3/1 C4/1 B3/1 B3/1 | A3/1 A3/1 D3/2',
    t: 'G3/1 G3/1 G3/1 E3/1 | G3/1 G3/1 G3/1 E3/1 | G3/1 G3/1 G#3/1 G#3/1 | E3/1 F#3/1 B2/2',
    b: 'G2/1 G2/1 G2/1 G2/1 | G2/1 G2/1 G2/1 G2/1 | G2/1 G2/1 E3/1 E2/1 | A2/1 D3/1 G2/2'
  };

  // ---------- Begleitfiguren für die Kinderlieder ----------
  const V = { C: ['C3', 'E3', 'G3', 'C4'], F: ['F2', 'F3', 'A3', 'C4'], G: ['G2', 'D3', 'G3', 'B3'], G7: ['G2', 'F3', 'G3', 'B3'], Am: ['A2', 'E3', 'A3', 'C4'] };
  // je halber Takt ein Akkord („C“ = ganzer Takt); fig: Reihenfolge der Akkordtöne in Achteln
  const figure = (chords, fig) => chords.split(' ').map(bar => {
    const h = bar.split('_'), two = h.length > 1 ? h : [h[0], h[0]];
    return two.map(c => fig.map(k => `${V[c][k]}/0.5`).join(' ')).join(' ');
  }).join(' | ');
  // Bass auf 1 und 3, Akkord auf 2 und 4
  const bassOn = chords => chords.split(' ').map(bar => { const h = bar.split('_'); return `${V[h[0]][0]}/1 R/1 ${h[1] ? V[h[1]][0] : V[h[0]][0] === 'C3' ? 'G2' : V[h[0]][0] === 'F2' ? 'C3' : 'D3'}/1 R/1`; }).join(' | ');
  const chordOff = chords => chords.split(' ').map(bar => { const h = bar.split('_'), c = x => V[x].slice(1).join('+'); return `R/1 ${c(h[0])}/1 R/1 ${c(h[1] || h[0])}/1`; }).join(' | ');
  const pad = chords => chords.split(' ').map(bar => { const h = bar.split('_'); return h.map(c => `${V[c].slice(1).join('+')}/${4 / h.length}`).join(' '); }).join(' | ');

  const ENT = 'C C F C F C G7 C G7 C', STE = 'C F_C F_C G7_C C_F C_G C_F C_G C F_C F_C G7_C';
  const HAE = 'C G7 C C C G7 C_G7 C G7 G7 C C C G7 C_G7 C';

  return {
    deutschland: { gain: 0.8, parts: [
      // 1. Zeile: Streichquartett
      { i: 'vln', v: 0.95, mel: [0, 16] }, { i: 'vla', v: 0.55, n: D1.a }, { i: 'vcl', v: 0.5, n: D1.t }, { i: 'vcl', v: 0.75, n: D1.b },
      // Wiederholung: Holzbläser, Hörner und Kontrabass dazu
      { i: 'vln', v: 0.95, mel: [16, 32] }, { i: 'fl', v: 0.4, o: 1, mel: [16, 32] }, { i: 'kl', v: 0.45, mel: [16, 32] },
      { i: ['vla', 'hrn'], v: 0.5, at: 16, n: D1.a }, { i: ['vcl', 'hrn'], v: 0.42, at: 16, n: D1.t }, { i: ['vcl', 'fg'], v: 0.65, at: 16, n: D1.b }, { i: 'kb', v: 0.6, o: -1, at: 16, n: D1.b },
      // Mittelteil: Holzbläser und Hörner über ruhigem Bass
      { i: 'kl', v: 0.75, mel: [32, 48] }, { i: 'vln', v: 0.6, mel: [32, 48] }, { i: 'fl', v: 0.35, o: 1, mel: [40, 48] },
      { i: ['hrn', 'vla'], v: 0.45, at: 32, n: D2.a }, { i: ['hrn', 'vcl'], v: 0.42, at: 32, n: D2.t }, { i: ['vcl', 'fg'], v: 0.6, at: 32, n: D2.b }, { i: 'kb', v: 0.55, o: -1, at: 32, n: D2.b },
      { i: 'pk', v: 0.35, at: 46, n: 'C3/1 C3/0.5 C3/0.5' },
      // „Blüh im Glanze“: Blechbläser
      { i: 'vln', v: 0.95, mel: [48, 64] }, { i: 'trp', v: 0.6, mel: [48, 64] }, { i: 'fl', v: 0.4, o: 1, mel: [48, 64] },
      { i: ['hrn', 'vla'], v: 0.55, at: 48, n: D3.a }, { i: ['tbn', 'vcl'], v: 0.5, at: 48, n: D3.t }, { i: ['tbn', 'vcl'], v: 0.55, at: 48, n: D3.b }, { i: ['kb', 'tub'], v: 0.6, at: 48, o: [-1, 0], n: D3.b },
      { i: 'pk', v: 0.5, at: 48, n: 'F2/2 | R/4 | R/2 C3/1 C3/1 | F2/1 R/1 C3/1 C3/1 | F2/2' },
      // letzte Wiederholung: volles Orchester
      { i: 'vln', v: 1, mel: [64, 82] }, { i: 'vln', v: 0.55, o: 1, mel: [64, 82] }, { i: 'trp', v: 0.8, mel: [64, 82] }, { i: 'fl', v: 0.45, o: 1, mel: [64, 82] },
      { i: ['hrn', 'vla', 'trp'], v: [0.65, 0.6, 0.35], at: 64, n: D3.a.replace(/C4\/2$/, 'C4/4') }, { i: ['tbn', 'vcl'], v: 0.6, at: 64, n: D3.t.replace(/A3\/2$/, 'A3/4') },
      { i: ['tbn', 'vcl'], v: 0.65, at: 64, n: D3.b.replace(/F2\/2$/, 'F2/4') }, { i: ['kb', 'tub'], v: 0.75, at: 64, o: [-1, 0], n: D3.b.replace(/F2\/2$/, 'F2/4') },
      { i: 'pk', v: 0.7, at: 64, n: 'F2/2 | Bb2/1 R/1 Bb2/1 R/1 | R/2 C3/1 C3/1 | F2/1 R/1 C3/1 C3/0.5 C3/0.5 | F2/4' },
      { i: 'bk', v: 0.4, at: 64, n: 'C4/4 | R/12 C4/2' }
    ] },

    bayern: { gain: 0.8, parts: [
      { i: 'hrn', v: 0.75, mel: [0, 32] }, { i: 'kl', v: 0.55, mel: [0, 32] }, { i: 'vln', v: 0.55, mel: [0, 32] },
      { i: ['hrn', 'vla'], v: 0.5, n: B1.a }, { i: ['tbn', 'vcl'], v: 0.42, n: B1.t }, { i: ['vcl', 'tub'], v: 0.55, n: B1.b }, { i: 'kb', v: 0.55, o: -1, n: B1.b },
      { i: 'vln', v: 0.95, mel: [32, 64] }, { i: 'fl', v: 0.42, o: 1, mel: [32, 64] }, { i: 'trp', v: 0.35, mel: [48, 64] },
      { i: ['hrn', 'vla'], v: 0.55, at: 32, n: B2('3 R/1').a }, { i: ['tbn', 'vcl'], v: 0.48, at: 32, n: B2('3 R/1').t }, { i: ['vcl', 'tub'], v: 0.6, at: 32, n: B2('3 R/1').b }, { i: 'kb', v: 0.55, o: -1, at: 32, n: B2('3 R/1').b },
      { i: 'pk', v: 0.4, at: 60, n: 'Bb2/1 R/1 Bb2/0.5 Bb2/0.5 F2/1' },
      // Wiederholung mit allen
      { i: 'trp', v: 0.8, mel: [64, 96] }, { i: 'vln', v: 0.95, mel: [64, 96] }, { i: 'vln', v: 0.5, o: 1, mel: [64, 96] }, { i: 'fl', v: 0.42, o: 1, mel: [64, 96] },
      { i: ['hrn', 'vla', 'trp'], v: [0.7, 0.55, 0.3], at: 64, n: B2('4').a }, { i: ['tbn', 'vcl'], v: 0.6, at: 64, n: B2('4').t }, { i: ['tbn', 'vcl', 'tub'], v: 0.62, at: 64, n: B2('4').b }, { i: 'kb', v: 0.65, o: -1, at: 64, n: B2('4').b },
      { i: 'pk', v: 0.6, at: 64, n: 'F2/2 R/2 | Bb2/1 R/1 Bb2/1 R/1 | R/4 | F2/2 R/2 | Bb2/2 R/2 | R/4 | F2/1 R/1 F2/1 F2/0.5 F2/0.5 | Bb2/4' },
      { i: 'bk', v: 0.38, at: 64, n: 'C4/4 | R/24 | C4/4' }
    ] },

    // Wie in der 9. Sinfonie: erst nur Celli und Bässe, dann kommen immer mehr dazu
    freude: { gain: 0.8, parts: [
      { i: 'vcl', v: 1, o: -1, mel: [0, 16] }, { i: 'kb', v: 0.8, o: -2, mel: [0, 16] },
      { i: 'vla', v: 0.9, mel: [16, 32] }, { i: 'vcl', v: 0.7, o: -1, mel: [16, 32] },
      { i: 'fg', v: 0.6, at: 16, n: 'C4/1 G3/1 B3/1 C4/1 | G3/1 B3/1 C4/1 B3/1 | A3/1 E3/1 G3/1 G3/1 | F3/1.5 E3/0.5 E3/2' }, { i: 'kb', v: 0.5, o: -1, at: 16, n: F1.b },
      { i: 'vln', v: 0.9, mel: [32, 48] }, { i: 'kl', v: 0.5, mel: [32, 48] }, { i: 'vla', v: 0.6, at: 32, n: F2.a }, { i: ['vcl', 'hrn'], v: 0.5, at: 32, n: F2.t }, { i: ['vcl', 'fg'], v: 0.6, at: 32, n: F2.b }, { i: 'kb', v: 0.5, o: -1, at: 32, n: F2.b },
      { i: 'pk', v: 0.4, at: 46, n: 'G2/0.5 G2/0.5 G2/0.5 G2/0.5' },
      { i: 'trp', v: 0.75, mel: [48, 64] }, { i: 'vln', v: 0.8, mel: [48, 64] }, { i: 'vln', v: 0.7, o: 1, mel: [48, 64] }, { i: 'fl', v: 0.45, o: 1, mel: [48, 64] },
      { i: ['hrn', 'vla'], v: 0.65, at: 48, n: F1.a }, { i: ['tbn', 'vcl'], v: 0.6, at: 48, n: F1.t }, { i: ['tbn', 'vcl', 'tub'], v: 0.62, at: 48, n: F1.b }, { i: 'kb', v: 0.65, o: -1, at: 48, n: F1.b },
      { i: 'pk', v: 0.6, at: 48, n: 'C3/1 C3/1 G2/1 C3/1 | C3/1 G2/1 C3/1 G2/1 | R/2 G2/1 C3/1 | G2/1.5 C3/0.5 C3/2' }, { i: 'bk', v: 0.35, at: 48, n: 'C4/4' }
    ] },

    // Klavier wie im Original: gebrochene Akkorde der linken Hand
    elise: { gain: 1, parts: [
      { i: 'kla', v: 0.8, leg: 1.3, mel: [0, 25] },
      { i: 'kla', v: 0.6, leg: 3, at: 1, n: 'R/3 | A2/0.5 E3/0.5 A3/0.5 R/1.5 | E2/0.5 E3/0.5 G#3/0.5 R/1.5 | A2/0.5 E3/0.5 A3/0.5 R/1.5 | R/3 | A2/0.5 E3/0.5 A3/0.5 R/1.5 | E2/0.5 E3/0.5 G#3/0.5 R/1.5 | A2/0.5 E3/0.5 A3/2' }
    ] },

    turca: { gain: 1, parts: [
      { i: 'kla', v: 0.85, leg: 0.95, mel: [0, 17] },
      { i: 'kla', v: 0.55, leg: 0.7, at: 1, n: 'A3/0.5 C4+E4/0.5 C4+E4/0.5 C4+E4/0.5 | A3/0.5 C4+E4/0.5 C4+E4/0.5 C4+E4/0.5 | A3/0.5 C4+E4/0.5 A3/0.5 C4+E4/0.5 | A3/0.5 C4+E4/0.5 C4+E4/0.5 C4+E4/0.5 | ' +
        'E3/0.5 B3+E4/0.5 B3+E4/0.5 B3+E4/0.5 | E3/0.5 B3+E4/0.5 B3+E4/0.5 B3+E4/0.5 | E3/0.5 B3+E4/0.5 B2/0.5 A3+B3+D#4/0.5 | E3+G3+B3/2' }
    ] },

    // Streicher: Anfang einstimmig in Oktaven wie im Original, Wiederholung mit klopfender Begleitung
    nachtmusik: { gain: 0.9, parts: [
      { i: 'vln', s: 'vlnS', v: 0.95, mel: [0, 32] }, { i: 'vla', s: 'vlaS', v: 0.6, mel: [0, 32] },
      { i: 'vln', v: 0.55, n: 'G3+D4+B4/1 R/15 | G3+D4+B4/1' },
      { i: 'vcl', s: 'vclS', v: 0.75, o: -1, mel: [0, 16] }, { i: 'kb', v: 0.55, o: -2, mel: [0, 6], leg: 0.7 }, { i: 'kb', v: 0.55, n: 'R/6 D2/2 | C3/1 R/0.5 A2/0.5 C3/1 R/0.5 A2/0.5 | C3/0.5 A2/0.5 F#2/0.5 A2/0.5 D2/2', leg: 0.8 },
      { i: 'vlaS', v: 0.42, at: 16, n: rep(16, 'B3+D4/0.5') + ' ' + rep(12, 'A3+C4/0.5') + ' B3+D4/2' },
      { i: 'vclS', v: 0.7, at: 16, n: rep(4, 'G2/1') + ' G2/0.5 R/0.5 G2/0.5 R/0.5 B2/0.5 R/0.5 G2/0.5 R/0.5 | ' + rep(6, 'D3/1').replace(/D3\/1$/, 'D2/1') + ' R/2' },
      { i: ['vcl', 'kb'], v: 0.65, at: 30, n: 'G2/2' }
    ] },

    // Leise und tief (Fagott, gezupfte Bässe), dann übernehmen die Geigen, am Ende alle
    bergkoenig: { gain: 0.95, parts: [
      { i: 'fgS', v: 0.8, o: -1, mel: [0, 16] }, { i: 'vclP', v: 0.75, o: -1, mel: [0, 16] },
      { i: 'kbP', v: 0.85, n: 'A1/1 E2/1 | A1/1 E2/1 | B1/1 F#2/1 | Bb1/1 F2/1 | A1/1 E2/1 | A1/1 E2/1 | C2/1 G2/1 | C2/1 G1/1' },
      { i: 'vlnS', v: 0.85, mel: [16, 30] }, { i: 'vlnP', v: 0.5, mel: [16, 30] }, { i: 'vlaS', v: 0.45, mel: [16, 30], o: -1 }, { i: 'fl', v: 0.3, o: 1, leg: 0.6, mel: [24, 30] },
      { i: ['vclS', 'kbP'], v: [0.7, 0.8], at: 16, o: [0, -1], n: 'A2/1 E2/1 | A2/1 E2/1 | B2/1 F#2/1 | Bb2/1 F2/1 | A2/1 E2/1 | A2/1 E2/1 | C3/1 G2/1' },
      { i: ['hrn', 'vlaS'], v: 0.42, at: 16, leg: 0.6, n: 'R/0.5 C4+E4/0.5 R/0.5 C4+E4/0.5 | R/0.5 C4+E4/0.5 R/0.5 C4+E4/0.5 | R/0.5 B3+D#4/0.5 R/0.5 B3+D#4/0.5 | R/0.5 Bb3+D4/0.5 R/0.5 Bb3+D4/0.5 | R/0.5 C4+E4/0.5 R/0.5 C4+E4/0.5 | R/0.5 C4+E4/0.5 R/0.5 C4+E4/0.5 | R/0.5 C4+E4+G4/0.5 R/0.5 C4+E4+G4/0.5' },
      { i: 'trp', v: 0.45, leg: 0.8, mel: [24, 30] }, { i: 'pk', v: 0.55, at: 24, n: 'A2/1 E2/1 | A2/1 E2/1 | C3/1 R/0.5 E2/0.5 | A2/2' },
      { i: ['vln', 'trp'], v: 0.7, at: 30, n: 'A4/2' }, { i: ['hrn', 'vla', 'tbn'], v: 0.5, at: 30, n: 'C4+E4/2' }, { i: ['vcl', 'tbn', 'tub'], v: 0.65, at: 30, n: 'A2/2' }, { i: 'kb', v: 0.7, at: 30, n: 'A1/2' }, { i: 'bk', v: 0.4, at: 30, n: 'C4/2' }
    ] },

    // Drei Geigenstimmen über dem Bass, der immer gleich weiterläuft
    kanon: { gain: 0.85, parts: [
      { i: 'vln', v: 0.95, mel: [0, 52] },
      { i: 'vcl', v: 0.7, n: 'C3/2 G2/2 | A2/2 E2/2 | F2/2 C2/2 | F2/2 G2/2' }, { i: 'vlnP', v: 0.35, at: 0, n: 'R/1 E4+G4/1 R/1 D4+G4/1 | R/1 C4+E4/1 R/1 B3+E4/1 | R/1 A3+C4/1 R/1 G3+C4/1 | R/1 A3+C4/1 R/1 B3+D4/1' },
      { i: 'vln', v: 0.55, at: 16, n: 'E5/4 | D5/4 | C5/4 | B4/4 | A4/4 | G4/4 | A4/4 | B4/4 | G4/4' }, { i: 'vla', v: 0.55, at: 16, n: 'C4/4 | B3/4 | A3/4 | G3/4 | F3/4 | E4/4 | F4/4 | D4/4 | E4/4' },
      { i: 'vcl', v: 0.7, at: 16, n: 'C3/2 G2/2 | G2/2 D3/2 | A2/2 E2/2 | E2/2 B2/2 | F2/2 C3/2 | C3/2 G2/2 | F2/2 A2/2 | G2/2 G2/2 | C2/4' },
      { i: 'kb', v: 0.5, at: 16, n: 'C2/4 | G1/4 | A1/4 | E2/4 | F1/4 | C2/4 | F1/4 | G1/4 | C2/4' }
    ] },

    // Volks- und Kinderlieder: kleine Besetzung
    entchen: { gain: 0.95, parts: [
      { i: 'kl', v: 0.85, mel: [0, 40] }, { i: 'fl', v: 0.45, o: 1, mel: [16, 40] },
      { i: 'kla', v: 0.42, leg: 1.1, n: figure(ENT, [0, 2, 1, 2]).replace(/(\S+ ){7}\S+$/, 'C3+E3+G3+C4/4') }, { i: 'kbP', v: 0.7, o: -1, n: bassOn(ENT) }
    ] },
    // als echter Kanon: das Fagott folgt der Klarinette zwei Takte später
    jakob: { gain: 0.95, parts: [
      { i: 'kl', v: 0.85, mel: [0, 32] }, { i: 'fg', v: 0.65, o: -1, at: 8, mel: [0, 24] }, { i: 'fl', v: 0.4, o: 1, at: 16, mel: [0, 16] },
      { i: 'kbP', v: 0.75, o: -1, n: rep(8, 'C3/1 R/1 G2/1 R/1') }, { i: 'vlnP', v: 0.4, n: rep(8, 'R/1 E4+G4/1 R/1 E4+G4/1') }, { i: 'gls', v: 0.35, o: 2, mel: [24, 32] }
    ] },
    haenschen: { gain: 0.95, parts: [
      { i: 'fl', v: 0.7, o: 1, mel: [0, 32] }, { i: 'kl', v: 0.75, mel: [0, 64] }, { i: 'vln', v: 0.55, mel: [32, 64] }, { i: 'fl', v: 0.5, o: 1, mel: [48, 64] },
      { i: 'kbP', v: 0.75, o: -1, n: bassOn(HAE) }, { i: 'vclP', v: 0.45, n: chordOff(HAE) }, { i: 'kla', v: 0.28, n: chordOff(HAE), leg: 0.6 }
    ] },
    stern: { gain: 0.95, parts: [
      { i: 'gls', v: 0.6, o: 1, mel: [0, 48] }, { i: 'kla', v: 0.7, leg: 1.1, mel: [0, 48] }, { i: 'fl', v: 0.4, o: 1, mel: [32, 48] },
      { i: 'kla', v: 0.38, leg: 1.2, n: figure(STE, [0, 2, 3, 2]) }, { i: ['vla'], v: 0.28, n: pad(STE) }, { i: 'vcl', v: 0.4, n: STE.split(' ').map(b => { const h = b.split('_'); return h.map(c => `${V[c][0]}/${4 / h.length}`).join(' '); }).join(' | ') }
    ] }
  };
})();

// Satz → sortierte Liste {b: Schlag, d: Dauer, m: Tonhöhe (MIDI), i: Instrument, v: Lautstärke, leg}
function noteToMidi(name) { return Math.round(69 + 12 * Math.log2(noteToFreq(name) / 440)); }
function arrangeSong(song) {
  const A = ARRANGE[song.id];
  if (A.done) return A.done;
  const mel = parseSong(song), events = [];
  const DRY = { kla: 1, vlnP: 1, vclP: 1, kbP: 1, gls: 1, pk: 1, bk: 1 };
  for (const p of A.parts) {
    const insts = [].concat(p.i), list = [];
    if (p.mel) for (const n of mel.notes) { if (n.beat >= p.mel[0] - 1e-6 && n.beat < p.mel[1] - 1e-6) list.push({ b: n.beat + (p.at || 0), d: n.dur, m: noteToMidi(n.note) }); }
    else {
      let b = p.at || 0;
      for (const tok of p.n.split(/\s+/)) {
        if (!tok || tok === '|') continue;
        const [ns, d] = tok.split('/'), dur = parseFloat(d);
        if (ns !== 'R') for (const x of ns.split('+')) list.push({ b, d: dur, m: noteToMidi(x) });
        b += dur;
      }
    }
    insts.forEach((inst, k) => {
      const oct = Array.isArray(p.o) ? p.o[k] : p.o || 0, v = Array.isArray(p.v) ? p.v[k] : p.v;
      for (const n of list) {
        const short = p.s && n.d <= 0.5, i = short ? p.s : inst, beat = (n.b - (song.pickup || 0)) / song.beatsPerBar;
        // die „Eins“ etwas kräftiger
        const acc = Math.abs(beat - Math.round(beat)) < 1e-6 ? 1.06 : 0.97;
        events.push({ b: n.b, d: n.d, m: n.m + 12 * oct, i, v: v * acc, leg: p.leg || (DRY[i] ? 1.4 : 0.97) });
      }
    });
  }
  events.sort((x, y) => x.b - y.b);
  return (A.done = { gain: A.gain, events });
}
