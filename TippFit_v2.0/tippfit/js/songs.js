// =====================================================================
// LIEDER FÜR "TAKT-TASTEN"
// Alle Melodien sind gemeinfrei (Volkslieder bzw. Komponisten, die vor
// über 70 Jahren gestorben sind) oder selbst komponiert. Es gibt keine
// fertigen Aufnahmen, also auch keine Rechte von Interpreten oder
// Plattenfirmen. Aus der Melodie hier entstehen die Steine.
// v2.9: Was man bei Liedern mit Original-Vorlage hört, steht als
// mehrstimmiger Satz in js/arrangements.js (gespielt von js/orchestra.js).
// notes + chords allein klingen nur noch bei den eigenen Stücken.
//
// Schreibweise: NOTE/DAUER  (Dauer in Schlägen, z. B. C4/1, E4/0.5, R/1 = Pause)
// "|" trennt Takte und dient nur der Übersicht.
// chords: ein Akkord pro Takt ("-" = kein Akkord, "G C" = halber Takt je Akkord)
// =====================================================================

const SONGS = [
  {
    id: 'entchen', title: 'Alle meine Entchen', source: 'Volkslied (traditionell), gemeinfrei',
    bpm: 104, beatsPerBar: 4,
    notes: 'C4/1 D4/1 E4/1 F4/1 | G4/2 G4/2 | A4/1 A4/1 A4/1 A4/1 | G4/4 | A4/1 A4/1 A4/1 A4/1 | G4/4 | ' +
           'F4/1 F4/1 F4/1 F4/1 | E4/2 E4/2 | D4/1 D4/1 D4/1 D4/1 | C4/4',
    chords: 'C C F C F C F C G C'
  },
  {
    id: 'jakob', title: 'Bruder Jakob', source: 'Volkslied (traditionell, Frankreich), gemeinfrei',
    bpm: 108, beatsPerBar: 4,
    notes: 'C4/1 D4/1 E4/1 C4/1 | C4/1 D4/1 E4/1 C4/1 | E4/1 F4/1 G4/2 | E4/1 F4/1 G4/2 | ' +
           'G4/0.5 A4/0.5 G4/0.5 F4/0.5 E4/1 C4/1 | G4/0.5 A4/0.5 G4/0.5 F4/0.5 E4/1 C4/1 | C4/1 G3/1 C4/2 | C4/1 G3/1 C4/2',
    chords: 'C C C C C C C C'
  },
  {
    id: 'haenschen', title: 'Hänschen klein', source: 'Volkslied (traditionell), gemeinfrei',
    bpm: 116, beatsPerBar: 4,
    notes: 'G4/1 E4/1 E4/2 | F4/1 D4/1 D4/2 | C4/1 D4/1 E4/1 F4/1 | G4/1 G4/1 G4/2 | ' +
           'G4/1 E4/1 E4/2 | F4/1 D4/1 D4/2 | C4/1 E4/1 G4/1 G4/1 | C4/4 | ' +
           'D4/1 D4/1 D4/1 D4/1 | D4/1 E4/1 F4/2 | E4/1 E4/1 E4/1 E4/1 | E4/1 F4/1 G4/2 | ' +
           'G4/1 E4/1 E4/2 | F4/1 D4/1 D4/2 | C4/1 E4/1 G4/1 G4/1 | C4/4',
    chords: 'C G C C C G C_G C G G C C C G C_G C'
  },
  {
    id: 'freude', title: 'Ode an die Freude', source: 'Ludwig van Beethoven (1824), gemeinfrei',
    bpm: 100, beatsPerBar: 4,
    notes: 'E4/1 E4/1 F4/1 G4/1 | G4/1 F4/1 E4/1 D4/1 | C4/1 C4/1 D4/1 E4/1 | E4/1.5 D4/0.5 D4/2 | ' +
           'E4/1 E4/1 F4/1 G4/1 | G4/1 F4/1 E4/1 D4/1 | C4/1 C4/1 D4/1 E4/1 | D4/1.5 C4/0.5 C4/2 | ' +
           'D4/1 D4/1 E4/1 C4/1 | D4/1 E4/0.5 F4/0.5 E4/1 C4/1 | D4/1 E4/0.5 F4/0.5 E4/1 D4/1 | C4/1 D4/1 G3/2 | ' +
           'E4/1 E4/1 F4/1 G4/1 | G4/1 F4/1 E4/1 D4/1 | C4/1 C4/1 D4/1 E4/1 | D4/1.5 C4/0.5 C4/2',
    chords: 'C G C G C G C G_C G G_C G C_G C G C G_C'
  },
  {
    id: 'elise', title: 'Für Elise (Anfang)', source: 'Ludwig van Beethoven (um 1810), gemeinfrei',
    bpm: 132, beatsPerBar: 3, pickup: 1,
    notes: 'E5/0.5 D#5/0.5 | E5/0.5 D#5/0.5 E5/0.5 B4/0.5 D5/0.5 C5/0.5 | A4/1.5 C4/0.5 E4/0.5 A4/0.5 | ' +
           'B4/1.5 E4/0.5 G#4/0.5 B4/0.5 | C5/1.5 E4/0.5 E5/0.5 D#5/0.5 | E5/0.5 D#5/0.5 E5/0.5 B4/0.5 D5/0.5 C5/0.5 | ' +
           'A4/1.5 C4/0.5 E4/0.5 A4/0.5 | B4/1.5 E4/0.5 C5/0.5 B4/0.5 | A4/3',
    chords: '- Am E Am - Am E Am'
  },
  {
    id: 'groove', title: 'TippFit-Groove', source: 'eigene Komposition für TippFit (frei verwendbar)',
    bpm: 112, beatsPerBar: 4,
    notes: 'A4/1 C5/1 D5/1 E5/1 | D5/0.5 C5/0.5 A4/1 G4/2 | A4/1 C5/1 D5/1 G5/1 | E5/3 R/1 | ' +
           'E5/1 D5/1 C5/1 D5/1 | E5/0.5 D5/0.5 C5/1 A4/2 | G4/1 A4/1 C5/1 D5/1 | A4/3 R/1 | ' +
           'A4/0.5 A4/0.5 C5/1 A4/0.5 A4/0.5 D5/1 | E5/1 G5/1 E5/2 | D5/0.5 D5/0.5 C5/1 D5/0.5 D5/0.5 E5/1 | A4/4',
    chords: 'Am F C G Am F G Am Am C G Am'
  },
  {
    id: 'turca', title: 'Türkischer Marsch (Anfang)', source: 'Wolfgang Amadeus Mozart (1783), gemeinfrei',
    bpm: 104, beatsPerBar: 2, pickup: 1,
    notes: 'B4/0.25 A4/0.25 G#4/0.25 A4/0.25 | C5/0.5 R/0.5 D5/0.25 C5/0.25 B4/0.25 C5/0.25 | ' +
           'E5/0.5 R/0.5 F5/0.25 E5/0.25 D#5/0.25 E5/0.25 | B5/0.25 A5/0.25 G#5/0.25 A5/0.25 B5/0.25 A5/0.25 G#5/0.25 A5/0.25 | ' +
           'C6/1 A5/0.5 C6/0.5 | B5/0.5 A5/0.5 G5/0.5 A5/0.5 | B5/0.5 A5/0.5 G5/0.5 A5/0.5 | B5/0.5 A5/0.5 G5/0.5 F#5/0.5 | E5/2',
    chords: 'Am Am E Am Am Em Em Em'
  },
  {
    id: 'turbo', title: 'Tasten-Turbo', source: 'eigene Komposition für TippFit (frei verwendbar)',
    bpm: 120, beatsPerBar: 4,
    notes: 'A4/0.5 C5/0.25 E5/0.25 A5/0.5 E5/0.5 C5/0.25 E5/0.25 A5/0.25 C6/0.25 B5/0.5 A5/0.5 | ' +
           'F4/0.5 A4/0.25 C5/0.25 F5/0.5 C5/0.5 A4/0.25 C5/0.25 F5/0.25 A5/0.25 G5/0.5 F5/0.5 | ' +
           'C5/0.5 E5/0.25 G5/0.25 C6/0.5 G5/0.5 E5/0.25 G5/0.25 C6/0.25 E6/0.25 D6/0.5 C6/0.5 | ' +
           'G4/0.5 B4/0.25 D5/0.25 G5/0.5 D5/0.5 B4/0.25 D5/0.25 G5/0.25 B5/0.25 A5/0.5 G5/0.5 | ' +
           'A4/0.5 C5/0.25 E5/0.25 A5/0.5 E5/0.5 C5/0.25 E5/0.25 A5/0.25 C6/0.25 B5/0.5 A5/0.5 | ' +
           'F4/0.5 A4/0.25 C5/0.25 F5/0.5 C5/0.5 A4/0.25 C5/0.25 F5/0.25 A5/0.25 G5/0.5 F5/0.5 | ' +
           'E4/0.25 G#4/0.25 B4/0.25 E5/0.25 G#5/0.25 B5/0.25 E6/0.5 D6/0.25 B5/0.25 G#5/0.25 E5/0.25 B4/0.5 G#4/0.5 | ' +
           'A4/1 E5/1 A5/2',
    chords: 'Am F C G Am F E Am'
  }
];


// weitere gemeinfreie Melodien und eigene Kompositionen
SONGS.push(
  {
    id: 'stern', title: 'Funkel, funkel, kleiner Stern', source: 'Volkslied (Frankreich, 18. Jh.), gemeinfrei',
    bpm: 100, beatsPerBar: 4,
    notes: 'C4/1 C4/1 G4/1 G4/1 | A4/1 A4/1 G4/2 | F4/1 F4/1 E4/1 E4/1 | D4/1 D4/1 C4/2 | ' +
           'G4/1 G4/1 F4/1 F4/1 | E4/1 E4/1 D4/2 | G4/1 G4/1 F4/1 F4/1 | E4/1 E4/1 D4/2 | ' +
           'C4/1 C4/1 G4/1 G4/1 | A4/1 A4/1 G4/2 | F4/1 F4/1 E4/1 E4/1 | D4/1 D4/1 C4/2',
    chords: 'C F_C F_C G_C C_F C_G C_F C_G C F_C F_C G_C'
  },
  {
    id: 'nachtmusik', title: 'Eine kleine Nachtmusik (Anfang)', source: 'Wolfgang Amadeus Mozart (1787), gemeinfrei',
    bpm: 112, beatsPerBar: 4,
    notes: 'G4/1 R/0.5 D4/0.5 G4/1 R/0.5 D4/0.5 | G4/0.5 D4/0.5 G4/0.5 B4/0.5 D5/2 | ' +
           'C5/1 R/0.5 A4/0.5 C5/1 R/0.5 A4/0.5 | C5/0.5 A4/0.5 F#4/0.5 A4/0.5 D4/2 | ' +
           'G4/1 R/0.5 D4/0.5 G4/1 R/0.5 D4/0.5 | G4/0.5 D4/0.5 G4/0.5 B4/0.5 D5/2 | ' +
           'C5/1 R/0.5 A4/0.5 C5/1 R/0.5 A4/0.5 | C5/0.5 A4/0.5 F#4/0.5 A4/0.5 G4/2',
    chords: 'G G D D G G D D_G'
  },
  {
    id: 'bergkoenig', title: 'In der Halle des Bergkönigs', source: 'Edvard Grieg (1875), gemeinfrei',
    bpm: 120, beatsPerBar: 2,
    notes: 'A4/0.5 B4/0.5 C5/0.5 D5/0.5 | E5/0.5 C5/0.5 E5/1 | D#5/0.5 B4/0.5 D#5/1 | D5/0.5 A#4/0.5 D5/1 | ' +
           'A4/0.5 B4/0.5 C5/0.5 D5/0.5 | E5/0.5 C5/0.5 E5/0.5 A5/0.5 | G5/0.5 E5/0.5 C5/0.5 E5/0.5 | G5/2 | ' +
           'A4/0.5 B4/0.5 C5/0.5 D5/0.5 | E5/0.5 C5/0.5 E5/1 | D#5/0.5 B4/0.5 D#5/1 | D5/0.5 A#4/0.5 D5/1 | ' +
           'A4/0.5 B4/0.5 C5/0.5 D5/0.5 | E5/0.5 C5/0.5 E5/0.5 A5/0.5 | G5/0.5 E5/0.5 C5/0.5 E5/0.5 | A4/2',
    chords: 'Am Am E E Am Am C G Am Am E E Am Am C Am'
  },
  {
    id: 'kanon', title: 'Kanon (Thema)', source: 'Johann Pachelbel (um 1700), gemeinfrei',
    bpm: 84, beatsPerBar: 4,
    notes: 'E5/2 D5/2 | C5/2 B4/2 | A4/2 G4/2 | A4/2 B4/2 | ' +
           'C5/1 E5/1 G5/1 E5/1 | B4/1 D5/1 G5/1 D5/1 | A4/1 C5/1 E5/1 C5/1 | G4/1 B4/1 E5/1 B4/1 | ' +
           'F4/1 A4/1 C5/1 A4/1 | C5/1 E5/1 G5/1 E5/1 | F4/1 A4/1 C5/1 A4/1 | G4/1 B4/1 D5/1 B4/1 | C5/4',
    chords: 'C_G Am_Em F_C F_G C G Am Em F C F G C'
  },
  {
    id: 'rock', title: 'Tasten-Rock', source: 'eigene Komposition für TippFit (frei verwendbar)',
    bpm: 126, beatsPerBar: 4,
    notes: 'E4/0.5 E4/0.5 G4/0.5 E4/0.5 A4/0.5 E4/0.5 G4/1 | E4/0.5 E4/0.5 G4/0.5 E4/0.5 B4/0.5 A4/0.5 G4/1 | ' +
           'E4/0.5 E4/0.5 G4/0.5 E4/0.5 A4/0.5 E4/0.5 G4/1 | D5/1 B4/1 A4/1 G4/1 | ' +
           'G4/0.5 G4/0.5 B4/0.5 G4/0.5 C5/0.5 G4/0.5 B4/1 | A4/0.5 A4/0.5 C5/0.5 A4/0.5 D5/0.5 C5/0.5 B4/1 | ' +
           'E5/1 D5/0.5 B4/0.5 A4/1 G4/1 | E4/3 R/1',
    chords: 'Em Em Em D_G G Am Em Em'
  },
  // v2.4: zwei Hymnen, instrumental (ohne Text)
  {
    id: 'deutschland', title: 'Deutschlandhymne', source: 'Joseph Haydn (1797), gemeinfrei – instrumental, ohne Text',
    bpm: 80, beatsPerBar: 4, pickup: 2,
    notes: 'F4/1.5 G4/0.5 | A4/1 G4/1 Bb4/1 A4/1 | G4/0.5 E4/0.5 F4/1 D5/1 C5/1 | Bb4/1 A4/1 G4/1 A4/0.5 F4/0.5 | C5/2 F4/1.5 G4/0.5 | ' +
           'A4/1 G4/1 Bb4/1 A4/1 | G4/0.5 E4/0.5 F4/1 D5/1 C5/1 | Bb4/1 A4/1 G4/1 A4/0.5 F4/0.5 | C5/2 G4/1 A4/1 | ' +
           'G4/0.5 E4/0.5 C4/1 Bb4/1 A4/1 | G4/0.5 E4/0.5 C4/1 C5/1 Bb4/1 | A4/1.5 A4/0.5 B4/1 B4/0.5 C5/0.5 | C5/2 F5/1.5 E5/0.5 | ' +
           'E5/0.5 D5/0.5 C5/1 D5/1.5 C5/0.5 | C5/0.5 Bb4/0.5 A4/1 G4/1.5 A4/0.25 Bb4/0.25 | C5/0.5 D5/0.5 Bb4/0.5 G4/0.5 F4/1 A4/0.5 G4/0.5 | F4/2 F5/1.5 E5/0.5 | ' +
           'E5/0.5 D5/0.5 C5/1 D5/1.5 C5/0.5 | C5/0.5 Bb4/0.5 A4/1 G4/1.5 A4/0.25 Bb4/0.25 | C5/0.5 D5/0.5 Bb4/0.5 G4/0.5 F4/1 A4/0.5 G4/0.5 | F4/4',
    chords: 'F_C C_F Bb_C F F_C C_F Bb_C F C C F_G C C_Bb F_C Bb_C F C_Bb F_C Bb_C F'
  },
  {
    id: 'bayern', title: 'Bayernhymne', source: 'Konrad Max Kunz (1860), gemeinfrei – instrumental, ohne Text',
    bpm: 88, beatsPerBar: 4,
    notes: 'F4/2 D4/1 Bb4/1 | A4/1.5 G4/0.5 F4/2 | F4/2 D4/1 G4/1 | F4/1.5 Eb4/0.5 D4/2 | D4/2 G4/1 E4/1 | F4/1.5 G4/0.5 A4/2 | C5/1.5 Bb4/0.5 A4/1 G4/1 | F4/3 R/1 | ' +
           'F4/2 C4/1 Eb4/1 | D4/1 G4/1 F4/2 | Bb4/2 A4/1 G4/1 | C5/1.5 A4/0.5 F4/2 | F4/2 D4/1 Bb4/1 | Bb4/1.5 A4/0.5 G4/2 | F4/1 G4/1 A4/1 Bb4/0.5 C5/0.5 | Bb4/3 R/1 | ' +
           'F4/2 C4/1 Eb4/1 | D4/1 G4/1 F4/2 | Bb4/2 A4/1 G4/1 | C5/1.5 A4/0.5 F4/2 | F4/2 D4/1 Bb4/1 | Bb4/1.5 A4/0.5 G4/2 | F4/1 G4/1 A4/1 Bb4/0.5 C5/0.5 | Bb4/4',
    chords: 'Bb F Bb_Eb Bb Gm_C F F_C F F Bb Eb_F F Bb Eb Bb_F Bb F Bb Eb_F F Bb Eb Bb_F Bb'
  }
);

const CHORDS = {
  C: ['C3', 'E3', 'G3'], G: ['G2', 'B2', 'D3'], F: ['F2', 'A2', 'C3'],
  Am: ['A2', 'C3', 'E3'], E: ['E2', 'G#2', 'B2'], Dm: ['D3', 'F3', 'A3'],
  D: ['D3', 'F#3', 'A3'], Em: ['E2', 'G2', 'B2'],
  Bb: ['Bb2', 'D3', 'F3'], Eb: ['Eb3', 'G3', 'Bb3'], Gm: ['G2', 'Bb2', 'D3']
};

function noteToFreq(name) {
  const m = /^([A-G])(#|b)?(\d)$/.exec(name);
  if (!m) return 0;
  const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]];
  const midi = (parseInt(m[3], 10) + 1) * 12 + base + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Wandelt ein Lied in eine Liste {beat, dur, note, freq} um
function parseSong(song) {
  const out = [];
  let beat = 0;
  for (const tok of song.notes.split(/\s+/)) {
    if (!tok || tok === '|') continue;
    const [note, d] = tok.split('/');
    const dur = parseFloat(d);
    if (note !== 'R') out.push({ beat, dur, note, freq: noteToFreq(note) });
    beat += dur;
  }
  return { notes: out, totalBeats: beat };
}

// ---------- Schwierigkeit ----------
// Grundlage: Steine pro Sekunde bei 100 % Tempo. Grenzen hier anpassbar.
const DIFF_TIERS = [
  { tier: 1, label: 'leicht', icon: '🟢', max: 1.6 },
  { tier: 2, label: 'mittel', icon: '🟡', max: 2.5 },
  { tier: 3, label: 'schwer', icon: '🟠', max: 3.8 },
  { tier: 4, label: 'extrem schwer', icon: '🔴', max: Infinity }
];
function tierOf(nps) { return DIFF_TIERS.find(t => nps < t.max) || DIFF_TIERS[3]; }
function songNps(song) {
  if (song._nps) return song._nps;
  const { notes, totalBeats } = parseSong(song);
  song._nps = notes.length / (totalBeats * 60 / song.bpm);
  return song._nps;
}
function songTier(song) { return tierOf(songNps(song)); }
function tierBadge(t) { return t ? `${t.icon} ${t.label}` : '⚪ wird berechnet'; }
