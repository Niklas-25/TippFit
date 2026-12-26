// =====================================================================
// v3.1: KLAVIER FÜR TAKT-TASTEN
// ---------------------------------------------------------------------
// 1. Klavierstücke in voller Länge, Ton für Ton nach den Noten. Die Noten
//    liegen klein verpackt in js/noten/<id>.js und werden erst geladen,
//    wenn ein Stück gespielt wird (auch ohne Internet, per file://).
//    Komponisten seit über 70 Jahren tot, Notensatz: Mutopia Project, nur
//    Ausgaben mit CC0 (gemeinfrei). Siehe js/noten/LIZENZ.txt.
//    v3.3: 45 bekannte Melodien (Klassik, Volkslieder, Winter und Feste) mit
//    eigens geschriebenem Klaviersatz für beide Hände (by: 'TippFit').
// 2. Steine dazu: passend zur Schwierigkeit (Standard, je Level dichter),
//    „Zwischentöne“ (alles, was spielbar bleibt) oder
//    „an die Noten halten“ (jeder Melodieton ein Stein, gleicher Ton =
//    gleiche Taste). Immer gilt: kein Ton = kein Stein.
// 3. Jedes eingebaute Lied als Klavierfassung (Einstellung „Klang“).
// Gespielt wird auf einem Konzertflügel (js/klang/flgS.js und flgL.js).
// =====================================================================

const Klavier = (() => {
  const Q = 48;                       // Zeit-Raster je Viertel
  // u: Schlag in Vierteln · bar: Schläge im Takt · pick: Auftakt in Vierteln · tm: Tempo [ab Viertel, Viertel je Minute]
  // len: Länge in s · nps: Steine je s (Schwierigkeit) · by/ref: Notensatz (Mutopia oder eigener Satz) · g: Gruppe in der Auswahl (hit, volk, fest)
  const LIST = [
    {id: 'prelude20', title: 'Prélude in c-Moll (op. 28 Nr. 20)', comp: 'Frédéric Chopin', u: 1, bar: 4, pick: 0, tm: [[0,44]], len: 68, n: 286, by: 'Magnus Lewis-Smith', ref: '472', nps: 0.89, npsN: 0.89},
    {id: 'gymnopedie3', title: 'Gymnopédie Nr. 3', comp: 'Erik Satie', u: 1, bar: 3, pick: 0, tm: [[0,72]], len: 148, n: 326, by: 'Evin Robertson', ref: '39', nps: 0.92, npsN: 0.8},
    {id: 'mondschein', title: 'Mondscheinsonate, 1. Satz (gekürzt)', comp: 'Ludwig van Beethoven', u: 1, bar: 4, pick: 0, tm: [[0,56],[208,53.2],[210,49.3],[212,43.7],[214,37]], len: 231, n: 843, by: 'TippFit', ref: '', nps: 0.97, npsN: 0.98, g: 'hit'},
    {id: 'gymnopedie1', title: 'Gymnopédie Nr. 1', comp: 'Erik Satie', u: 1, bar: 3, pick: 0, tm: [[0,76]], len: 185, n: 455, by: 'Evin Robertson', ref: '37', nps: 0.99, npsN: 0.93, g: 'hit'},
    {id: 'brautchor', title: 'Treulich geführt (Brautchor aus Lohengrin)', comp: 'Richard Wagner', u: 1, bar: 2, pick: 0, tm: [[0,76],[92,72.2],[93,66.9],[94,59.3],[95,50.2]], len: 77, n: 407, by: 'TippFit', ref: '', nps: 1.3, npsN: 1.41, g: 'hit'},
    {id: 'mond', title: 'Der Mond ist aufgegangen', comp: 'Johann Abraham Peter Schulz', u: 1, bar: 4, pick: 1, tm: [[0,84],[136,79.8],[138,73.9],[140,65.5],[142,55.4]], len: 105, n: 601, by: 'TippFit', ref: '', nps: 1.32, npsN: 1.2, g: 'volk'},
    {id: 'fremde', title: 'Von fremden Ländern und Menschen', comp: 'Robert Schumann', u: 1, bar: 2, pick: 0, tm: [[0,60]], len: 88, n: 448, by: 'Ying-Chun Liu', ref: '354', nps: 1.33, npsN: 2.14},
    {id: 'amazing', title: 'Amazing Grace', comp: 'Volkslied (USA)', u: 1, bar: 3, pick: 1, tm: [[0,88],[138,83.6],[139.5,77.4],[141,68.6],[142.5,58.1]], len: 100, n: 442, by: 'TippFit', ref: '', nps: 1.35, npsN: 1.27, g: 'hit'},
    {id: 'pastorale', title: 'Pastorale (op. 100 Nr. 3)', comp: 'Friedrich Burgmüller', u: 1.5, bar: 2, pick: 0, tm: [[0,92]], len: 71, n: 389, by: 'Bas Wassink', ref: '218', nps: 1.41, npsN: 2.23},
    {id: 'stillenacht', title: 'Stille Nacht, heilige Nacht', comp: 'Franz Xaver Gruber', u: 1.5, bar: 2, pick: 0, tm: [[0,78],[102,74.1],[103.5,68.6],[105,60.8],[106.5,51.5]], len: 84, n: 350, by: 'TippFit', ref: '', nps: 1.45, npsN: 1.64, g: 'fest'},
    {id: 'prelude4', title: 'Prélude in e-Moll (op. 28 Nr. 4)', comp: 'Frédéric Chopin', u: 1, bar: 4, pick: 1, tm: [[0,58]], len: 103, n: 600, by: 'Magnus Lewis-Smith', ref: '468', nps: 1.48, npsN: 0.76},
    {id: 'odufroehliche', title: 'O du fröhliche', comp: 'Weihnachtslied (aus Sizilien)', u: 1, bar: 4, pick: 0, tm: [[0,104],[120,98.8],[122,91.5],[124,81.1],[126,68.6]], len: 75, n: 468, by: 'TippFit', ref: '', nps: 1.54, npsN: 1.2, g: 'fest'},
    {id: 'clair', title: 'Clair de Lune', comp: 'Claude Debussy', u: 1.5, bar: 3, pick: 0, tm: [[0,72]], len: 269, n: 1494, by: 'Keith OHara', ref: '1778', nps: 1.55, npsN: 1.68, g: 'hit'},
    {id: 'syne', title: 'Nehmt Abschied, Brüder (Auld Lang Syne)', comp: 'Volkslied (Schottland)', u: 1, bar: 4, pick: 1, tm: [[0,100],[120,95],[122,88],[124,78],[126,66]], len: 78, n: 450, by: 'TippFit', ref: '', nps: 1.56, npsN: 1.43, g: 'hit'},
    {id: 'aennchen', title: 'Ännchen von Tharau', comp: 'Friedrich Silcher', u: 1, bar: 3, pick: 0, tm: [[0,104],[138,98.8],[139.5,91.5],[141,81.1],[142.5,68.6]], len: 84, n: 525, by: 'TippFit', ref: '', nps: 1.62, npsN: 1.43, g: 'volk'},
    {id: 'wiegenlied', title: 'Guten Abend, gut’ Nacht (Wiegenlied)', comp: 'Johannes Brahms', u: 1, bar: 3, pick: 1, tm: [[0,84],[138,79.8],[139.5,73.9],[141,65.5],[142.5,55.4]], len: 105, n: 506, by: 'TippFit', ref: '', nps: 1.64, npsN: 1.46, g: 'hit'},
    {id: 'voeglein', title: 'Wenn ich ein Vöglein wär', comp: 'Volkslied', u: 1, bar: 3, pick: 0, tm: [[0,100],[102,95],[103.5,88],[105,78],[106.5,66]], len: 66, n: 405, by: 'TippFit', ref: '', nps: 1.68, npsN: 1.51, g: 'volk'},
    {id: 'gott', title: 'Großer Gott, wir loben dich', comp: 'Kirchenlied (Wien 1774)', u: 1, bar: 3, pick: 0, tm: [[0,112],[138,106.4],[139.5,98.6],[141,87.4],[142.5,73.9]], len: 78, n: 571, by: 'TippFit', ref: '', nps: 1.72, npsN: 1.44, g: 'volk'},
    {id: 'waelder', title: 'Bunt sind schon die Wälder', comp: 'Johann Friedrich Reichardt', u: 1.5, bar: 2, pick: 0, tm: [[0,96],[102,91.2],[103.5,84.5],[105,74.9],[106.5,63.4]], len: 68, n: 364, by: 'TippFit', ref: '', nps: 1.81, npsN: 1.76, g: 'volk'},
    {id: 'traeumerei', title: 'Träumerei', comp: 'Robert Schumann', u: 1, bar: 4, pick: 1, tm: [[0,68]], len: 86, n: 344, by: 'Ying-Chun Liu', ref: '504', nps: 1.82, npsN: 1.65, g: 'hit'},
    {id: 'winterade', title: 'Winter, ade!', comp: 'Volkslied', u: 1, bar: 3, pick: 0, tm: [[0,112],[138,106.4],[139.5,98.6],[141,87.4],[142.5,73.9]], len: 78, n: 507, by: 'TippFit', ref: '', nps: 1.82, npsN: 1.54, g: 'volk'},
    {id: 'pathetique2', title: 'Pathétique, 2. Satz (Adagio cantabile)', comp: 'Ludwig van Beethoven', u: 0.5, bar: 4, pick: 0, tm: [[0,33]], len: 265, n: 1629, by: 'Chris Sawer', ref: '295', nps: 1.85, npsN: 2.49, g: 'hit'},
    {id: 'altfranz', title: 'Altfranzösisches Lied', comp: 'Pjotr Iljitsch Tschaikowsky', u: 1, bar: 2, pick: 0.5, tm: [[0,69]], len: 56, n: 188, by: 'David McNamara', ref: '2080', nps: 1.87, npsN: 1.71},
    {id: 'tannenbaum', title: 'O Tannenbaum', comp: 'Volkslied', u: 1, bar: 3, pick: 1, tm: [[0,100],[102,95],[103.5,88],[105,78],[106.5,66]], len: 67, n: 439, by: 'TippFit', ref: '', nps: 1.88, npsN: 2.07, g: 'fest'},
    {id: 'heide', title: 'Sah ein Knab’ ein Röslein stehn (Heidenröslein)', comp: 'Heinrich Werner', u: 1.5, bar: 2, pick: 0, tm: [[0,96],[78,91.2],[79.5,84.5],[81,74.9],[82.5,63.4]], len: 53, n: 272, by: 'TippFit', ref: '', nps: 1.9, npsN: 1.98, g: 'volk'},
    {id: 'tochterzion', title: 'Tochter Zion, freue dich', comp: 'Georg Friedrich Händel', u: 1, bar: 4, pick: 0, tm: [[0,112],[152,106.4],[154,98.6],[156,87.4],[158,73.9]], len: 87, n: 715, by: 'TippFit', ref: '', nps: 1.9, npsN: 1.49, g: 'fest'},
    {id: 'freudek', title: 'Ode an die Freude (Klavierfassung)', comp: 'Ludwig van Beethoven', u: 1, bar: 4, pick: 0, tm: [[0,116],[184,110.2],[186,102.1],[188,90.5],[190,76.6]], len: 100, n: 867, by: 'TippFit', ref: '', nps: 1.91, npsN: 1.85, g: 'hit'},
    {id: 'schwanensee', title: 'Schwanensee (Thema)', comp: 'Pjotr Iljitsch Tschaikowsky', u: 1, bar: 4, pick: 0, tm: [[0,92],[88,87.4],[90,81],[92,71.8],[94,60.7]], len: 63, n: 532, by: 'TippFit', ref: '', nps: 1.91, npsN: 1.66, g: 'hit'},
    {id: 'lindenbaum', title: 'Am Brunnen vor dem Tore (Der Lindenbaum)', comp: 'Franz Schubert', u: 1, bar: 3, pick: 0.5, tm: [[0,92],[156,87.4],[157.5,81],[159,71.8],[160.5,60.7]], len: 107, n: 707, by: 'TippFit', ref: '', nps: 1.92, npsN: 1.77, g: 'volk'},
    {id: 'greensleeves', title: 'Greensleeves', comp: 'Volkslied (England)', u: 1, bar: 3, pick: 1, tm: [[0,126],[186,119.7],[187.5,110.9],[189,98.3],[190.5,83.2]], len: 93, n: 584, by: 'TippFit', ref: '', nps: 1.93, npsN: 1.59, g: 'hit'},
    {id: 'gondel', title: 'Venezianisches Gondellied (op. 30 Nr. 6)', comp: 'Felix Mendelssohn Bartholdy', u: 1.5, bar: 2, pick: 0, tm: [[0,66]], len: 148, n: 579, by: 'Ryan Prince', ref: '1741', nps: 1.95, npsN: 1.34},
    {id: 'troldhaugen', title: 'Hochzeitstag auf Troldhaugen', comp: 'Edvard Grieg', u: 1, bar: 4, pick: 0, tm: [[0,120],[224,90],[388,120]], len: 366, n: 3826, by: 'David Whipple', ref: '781', nps: 1.97, npsN: 2.86},
    {id: 'hochzeit', title: 'Hochzeitsmarsch (Sommernachtstraum, Thema)', comp: 'Felix Mendelssohn Bartholdy', u: 1, bar: 4, pick: 0, tm: [[0,126],[140,119.7],[142,110.9],[144,98.3],[146,83.2]], len: 71, n: 671, by: 'TippFit', ref: '', nps: 1.98, npsN: 1.92, g: 'hit'},
    {id: 'mai', title: 'Der Mai ist gekommen', comp: 'Justus Wilhelm Lyra', u: 1, bar: 3, pick: 1, tm: [[0,112],[138,106.4],[139.5,98.6],[141,87.4],[142.5,73.9]], len: 79, n: 570, by: 'TippFit', ref: '', nps: 1.98, npsN: 2.1, g: 'volk'},
    {id: 'ballade', title: 'Ballade (op. 100 Nr. 15)', comp: 'Friedrich Burgmüller', u: 1.5, bar: 1, pick: 0, tm: [[0,126]], len: 80, n: 780, by: 'Bas Wassink', ref: '227', nps: 2.01, npsN: 3.13},
    {id: 'intermezzo', title: 'Intermezzo in A-Dur (op. 118 Nr. 2)', comp: 'Johannes Brahms', u: 1, bar: 3, pick: 1, tm: [[0,72]], len: 310, n: 1675, by: 'Aron Fay', ref: '535', nps: 2.01, npsN: 1.55},
    {id: 'brahmswalzer', title: 'Walzer in As-Dur (op. 39 Nr. 15)', comp: 'Johannes Brahms', u: 1, bar: 3, pick: 0, tm: [[0,108]], len: 73, n: 720, by: 'Brian D. Rude', ref: '794', nps: 2.02, npsN: 2.58},
    {id: 'donau', title: 'An der schönen blauen Donau (Hauptthema)', comp: 'Johann Strauss (Sohn)', u: 1, bar: 3, pick: 1, tm: [[0,168],[282,159.6],[283.5,147.8],[285,131],[286.5,110.9]], len: 104, n: 1018, by: 'TippFit', ref: '', nps: 2.06, npsN: 2.17, g: 'hit'},
    {id: 'geburtstag', title: 'Zum Geburtstag viel Glück', comp: 'Mildred und Patty Hill', u: 1, bar: 3, pick: 1, tm: [[0,126],[114,119.7],[115.5,110.9],[117,98.3],[118.5,83.2]], len: 59, n: 457, by: 'TippFit', ref: '', nps: 2.06, npsN: 2.14, g: 'fest'},
    {id: 'menuettgm', title: 'Menuett in g-Moll', comp: 'Christian Petzold (aus dem Notenbüchlein für Anna Magdalena Bach)', u: 1, bar: 3, pick: 0, tm: [[0,120]], len: 96, n: 398, by: 'Allen Garvin', ref: '76', nps: 2.08, npsN: 2.39},
    {id: 'kuckuck', title: 'Der Kuckuck und der Esel', comp: 'Carl Friedrich Zelter', u: 1, bar: 4, pick: 1, tm: [[0,144],[136,136.8],[138,126.7],[140,112.3],[142,95]], len: 61, n: 847, by: 'TippFit', ref: '', nps: 2.08, npsN: 2.2, g: 'volk'},
    {id: 'kinderlein', title: 'Ihr Kinderlein, kommet', comp: 'Johann Abraham Peter Schulz', u: 1, bar: 2, pick: 0.5, tm: [[0,92],[124,87.4],[125,81],[126,71.8],[127,60.7]], len: 85, n: 642, by: 'TippFit', ref: '', nps: 2.08, npsN: 2.08, g: 'fest'},
    {id: 'arabesque', title: 'Arabesque Nr. 1', comp: 'Claude Debussy', u: 1, bar: 4, pick: 0, tm: [[0,112]], len: 227, n: 1454, by: 'Keith OHara', ref: '1777', nps: 2.09, npsN: 2.89},
    {id: 'clementi3', title: 'Sonatine in C-Dur, 3. Satz (op. 36 Nr. 1)', comp: 'Muzio Clementi', u: 1.5, bar: 1, pick: 0, tm: [[0,96]], len: 65, n: 473, by: 'Brian D. Rude', ref: '804', nps: 2.1, npsN: 4},
    {id: 'loreley', title: 'Loreley (Ich weiß nicht, was soll es bedeuten)', comp: 'Friedrich Silcher', u: 1.5, bar: 2, pick: 0.5, tm: [[0,96],[90,91.2],[91.5,84.5],[93,74.9],[94.5,63.4]], len: 61, n: 307, by: 'TippFit', ref: '', nps: 2.11, npsN: 2.12, g: 'volk'},
    {id: 'land', title: 'Kein schöner Land', comp: 'Anton Wilhelm von Zuccalmaglio', u: 1, bar: 3, pick: 1.5, tm: [[0,96],[102,91.2],[103.5,84.5],[105,74.9],[106.5,63.4]], len: 70, n: 454, by: 'TippFit', ref: '', nps: 2.12, npsN: 2.06, g: 'volk'},
    {id: 'voegel', title: 'Alle Vögel sind schon da', comp: 'Volkslied', u: 1, bar: 4, pick: 0, tm: [[0,126],[136,119.7],[138,110.9],[140,98.3],[142,83.2]], len: 69, n: 679, by: 'TippFit', ref: '', nps: 2.14, npsN: 1.9, g: 'volk'},
    {id: 'kanonk', title: 'Kanon in D (Klavierfassung)', comp: 'Johann Pachelbel', u: 1, bar: 4, pick: 0, tm: [[0,58],[76,55.1],[78,51],[80,45.2],[82,38.3]], len: 86, n: 421, by: 'TippFit', ref: '', nps: 2.16, npsN: 1.96, g: 'hit'},
    {id: 'augustin', title: 'O du lieber Augustin', comp: 'Volkslied (Wien)', u: 1, bar: 3, pick: 0, tm: [[0,152],[186,144.4],[187.5,133.8],[189,118.6],[190.5,100.3]], len: 76, n: 690, by: 'TippFit', ref: '', nps: 2.25, npsN: 2.46, g: 'volk'},
    {id: 'morgen', title: 'Morgenstimmung (Peer Gynt, Thema)', comp: 'Edvard Grieg', u: 1.5, bar: 2, pick: 0, tm: [[0,88],[99,83.6],[100.5,77.4],[102,68.6],[103.5,58.1]], len: 73, n: 397, by: 'TippFit', ref: '', nps: 2.26, npsN: 2.44, g: 'hit'},
    {id: 'menuettg', title: 'Menuett in G-Dur', comp: 'Christian Petzold (aus dem Notenbüchlein für Anna Magdalena Bach)', u: 1, bar: 3, pick: 0, tm: [[0,126]], len: 91, n: 408, by: 'Allen Garvin', ref: '75', nps: 2.28, npsN: 2.8, g: 'hit'},
    {id: 'mapleleaf', title: 'Maple Leaf Rag', comp: 'Scott Joplin', u: 1, bar: 2, pick: 0.5, tm: [[0,92]], len: 188, n: 2566, by: 'Chris Sawer', ref: '23', nps: 2.28, npsN: 4.21, g: 'hit'},
    {id: 'korobeiniki', title: 'Korobeiniki', comp: 'Volkslied (Russland)', u: 1, bar: 4, pick: 0, tm: [[0,138],[152,131.1],[154,121.4],[156,107.6],[158,91.1]], len: 70, n: 759, by: 'TippFit', ref: '', nps: 2.28, npsN: 2.63, g: 'hit'},
    {id: 'holzsoldaten', title: 'Marsch der Holzsoldaten', comp: 'Pjotr Iljitsch Tschaikowsky', u: 1, bar: 2, pick: 0, tm: [[0,126]], len: 45, n: 318, by: 'Anonymous', ref: '1806', nps: 2.3, npsN: 2.8},
    {id: 'jingle', title: 'Jingle Bells', comp: 'James Lord Pierpont', u: 1, bar: 4, pick: 0, tm: [[0,184],[248,174.8],[250,161.9],[252,143.5],[254,121.4]], len: 84, n: 1363, by: 'TippFit', ref: '', nps: 2.36, npsN: 2.33, g: 'fest'},
    {id: 'pathetique3', title: 'Pathétique, 3. Satz (Rondo)', comp: 'Ludwig van Beethoven', u: 2, bar: 2, pick: 1.5, tm: [[0,196]], len: 257, n: 2385, by: 'Chris Sawer', ref: '296', nps: 2.38, npsN: 4.48},
    {id: 'januar', title: 'Januar: Am Kamin (Die Jahreszeiten)', comp: 'Pjotr Iljitsch Tschaikowsky', u: 1, bar: 3, pick: 0, tm: [[0,76]], len: 244, n: 1529, by: 'Till Rettig', ref: '1171', nps: 2.38, npsN: 2.63},
    {id: 'gedanken', title: 'Die Gedanken sind frei', comp: 'Volkslied', u: 1, bar: 3, pick: 1, tm: [[0,132],[186,125.4],[187.5,116.2],[189,103],[190.5,87.1]], len: 89, n: 730, by: 'TippFit', ref: '', nps: 2.38, npsN: 2.26, g: 'volk'},
    {id: 'nunade', title: 'Nun ade, du mein lieb Heimatland', comp: 'Volkslied', u: 1, bar: 2, pick: 0.5, tm: [[0,88],[80,83.6],[81,77.4],[82,68.6],[83,58.1]], len: 58, n: 519, by: 'TippFit', ref: '', nps: 2.41, npsN: 2.93, g: 'volk'},
    {id: 'regentropfen', title: 'Regentropfen-Prélude (op. 28 Nr. 15)', comp: 'Frédéric Chopin', u: 1, bar: 4, pick: 0, tm: [[0,80]], len: 267, n: 1517, by: 'Magnus Lewis-Smith', ref: '471', nps: 2.47, npsN: 2.13, g: 'hit'},
    {id: 'flohwalzer', title: 'Flohwalzer', comp: 'überliefert', u: 1, bar: 4, pick: 0, tm: [[0,176],[160,167.2],[162,154.9],[164,137.3],[166,116.2]], len: 58, n: 557, by: 'TippFit', ref: '', nps: 2.48, npsN: 2.87, g: 'hit'},
    {id: 'jagd', title: 'Die Jagd (op. 100 Nr. 9)', comp: 'Friedrich Burgmüller', u: 1.5, bar: 2, pick: 0.5, tm: [[0,186]], len: 62, n: 551, by: 'Bas Wassink', ref: '220', nps: 2.49, npsN: 4.01},
    {id: 'tarantella', title: 'Tarantella (op. 102 Nr. 3)', comp: 'Felix Mendelssohn Bartholdy', u: 1.5, bar: 2, pick: 0, tm: [[0,160]], len: 106, n: 1267, by: 'Stelios Samelis', ref: '589', nps: 2.53, npsN: 4.46},
    {id: 'moment3', title: 'Moment musical Nr. 3', comp: 'Franz Schubert', u: 1, bar: 2, pick: 0, tm: [[0,84]], len: 111, n: 1058, by: 'Claude Chaudron', ref: '1023', nps: 2.56, npsN: 2.81},
    {id: 'inv8', title: 'Invention Nr. 8 in F-Dur', comp: 'Johann Sebastian Bach', u: 1, bar: 3, pick: 0, tm: [[0,100]], len: 60, n: 596, by: 'Allen Garvin', ref: '61', nps: 2.59, npsN: 5},
    {id: 'unschuld', title: 'Unschuld (op. 100 Nr. 5)', comp: 'Friedrich Burgmüller', u: 1, bar: 3, pick: 0, tm: [[0,108]], len: 53, n: 336, by: 'Bas Wassink', ref: '214', nps: 2.59, npsN: 4.68},
    {id: 'elisek', title: 'Für Elise (ganzes Stück)', comp: 'Ludwig van Beethoven', u: 0.5, bar: 3, pick: 0.5, tm: [[0,70]], len: 161, n: 1041, by: 'Stelios Samelis', ref: '931', nps: 2.6, npsN: 3.43, g: 'hit'},
    {id: 'arabeske', title: 'Arabeske (op. 100 Nr. 2)', comp: 'Friedrich Burgmüller', u: 1, bar: 2, pick: 0, tm: [[0,140]], len: 47, n: 357, by: 'Bas Wassink', ref: '203', nps: 2.61, npsN: 3.88},
    {id: 'februar', title: 'Februar: Karneval (Die Jahreszeiten)', comp: 'Pjotr Iljitsch Tschaikowsky', u: 1, bar: 2, pick: 0, tm: [[0,120]], len: 169, n: 1813, by: 'Till Rettig', ref: '1398', nps: 2.64, npsN: 4.32},
    {id: 'bergkoenigk', title: 'In der Halle des Bergkönigs (Klavierfassung)', comp: 'Edvard Grieg', u: 1, bar: 4, pick: 0, tm: [[0,116],[4,117.1],[8,118.1],[12,119.2],[16,120.2],[20,121.3],[24,122.3],[28,123.4],[32,124.5],[36,125.5],[40,126.6],[44,127.6],[48,128.7],[52,129.7],[56,130.8],[60,131.9],[64,132.9],[68,134],[72,135],[76,136.1],[80,137.1],[84,138.2],[88,139.3],[92,140.3],[96,141.4],[100,142.4],[104,143.5],[108,144.6],[112,145.6],[116,146.7],[120,147.7],[124,148.8],[128,149.8],[132,150.9],[136,152],[140,153],[144,154.1],[148,155.1],[152,156.2],[156,157.2],[160,158.3],[164,159.4],[168,160.4],[172,161.5],[176,162.5],[180,163.6],[184,164.6],[188,165.7],[192,166.8],[196,167.8],[200,168.9],[204,169.9],[208,171],[212,172],[216,173.1],[220,174.2],[224,175.2],[228,176.3],[232,177.3],[236,178.4],[240,179.4],[244,180.5],[248,181.6],[252,182.6],[256,183.7],[260,184.7],[264,185.8],[268,186.9],[272,187.9],[276,189],[280,190],[284,191.1],[288,192.1],[292,193.2],[296,194.3],[300,195.3],[304,196.4],[308,197.4],[312,198.5],[316,199.5],[320,200.6],[324,201.7],[328,202.7],[332,203.8],[336,204.8],[340,205.9],[344,206.9],[348,208]], len: 134, n: 1453, by: 'Coyau', ref: '1888', nps: 2.65, npsN: 4.05, g: 'hit'},
    {id: 'cancan', title: 'Can-Can (Orpheus in der Unterwelt)', comp: 'Jacques Offenbach', u: 1, bar: 2, pick: 0, tm: [[0,152],[188,144.4],[189,133.8],[190,118.6],[191,100.3]], len: 76, n: 1178, by: 'TippFit', ref: '', nps: 2.69, npsN: 3.7, g: 'hit'},
    {id: 'entertainer', title: 'The Entertainer', comp: 'Scott Joplin', u: 1, bar: 2, pick: 0, tm: [[0,76]], len: 240, n: 2621, by: 'Chris Sawer', ref: '263', nps: 2.71, npsN: 3.31, g: 'hit'},
    {id: 'lied19', title: 'Lied ohne Worte (op. 19 Nr. 1)', comp: 'Felix Mendelssohn Bartholdy', u: 1, bar: 4, pick: 0, tm: [[0,76]], len: 158, n: 1084, by: 'Nora Widdecke', ref: '', nps: 2.74, npsN: 3.4},
    {id: 'bachc', title: 'Präludium in C-Dur (Wohltemperiertes Klavier)', comp: 'Johann Sebastian Bach', u: 1, bar: 4, pick: 0, tm: [[0,66]], len: 127, n: 549, by: 'Tobias Erbsland', ref: '5', nps: 2.76, npsN: 4.3, g: 'hit'},
    {id: 'mussidenn', title: 'Muss i denn zum Städtele hinaus', comp: 'Friedrich Silcher', u: 1, bar: 2, pick: 0.5, tm: [[0,92],[110,87.4],[111,81],[112,71.8],[113,60.7]], len: 75, n: 740, by: 'TippFit', ref: '', nps: 2.76, npsN: 3.42, g: 'volk'},
    {id: 'wandern', title: 'Das Wandern ist des Müllers Lust', comp: 'Carl Friedrich Zöllner', u: 1, bar: 2, pick: 0.5, tm: [[0,104],[108,98.8],[109,91.5],[110,81.1],[111,68.6]], len: 66, n: 728, by: 'TippFit', ref: '', nps: 2.78, npsN: 3.17, g: 'volk'},
    {id: 'kurpfalz', title: 'Ein Jäger aus Kurpfalz', comp: 'Volkslied', u: 1, bar: 2, pick: 0.5, tm: [[0,108],[124,102.6],[125,95],[126,84.2],[127,71.3]], len: 72, n: 794, by: 'TippFit', ref: '', nps: 2.78, npsN: 2.78, g: 'volk'},
    {id: 'butzemann', title: 'Es tanzt ein Bi-Ba-Butzemann', comp: 'Volkslied', u: 1, bar: 2, pick: 0.5, tm: [[0,112],[110,106.4],[111,98.6],[112,87.4],[113,73.9]], len: 62, n: 765, by: 'TippFit', ref: '', nps: 2.8, npsN: 2.9, g: 'volk'},
    {id: 'horch', title: 'Horch, was kommt von draußen rein', comp: 'Volkslied', u: 1, bar: 2, pick: 0, tm: [[0,104],[124,98.8],[125,91.5],[126,81.1],[127,68.6]], len: 74, n: 828, by: 'TippFit', ref: '', nps: 2.82, npsN: 2.9, g: 'volk'},
    {id: 'clementi1', title: 'Sonatine in C-Dur, 1. Satz (op. 36 Nr. 1)', comp: 'Muzio Clementi', u: 1, bar: 4, pick: 0, tm: [[0,152]], len: 120, n: 666, by: 'Brian D. Rude', ref: '804', nps: 2.85, npsN: 3.73},
    {id: 'inv13', title: 'Invention Nr. 13 in a-Moll', comp: 'Johann Sebastian Bach', u: 1, bar: 4, pick: 0, tm: [[0,76]], len: 79, n: 564, by: 'Allen Garvin', ref: '59', nps: 2.89, npsN: 3.83},
    {id: 'tuerkisch', title: 'Türkischer Marsch (ganzes Stück)', comp: 'Wolfgang Amadeus Mozart', u: 1, bar: 2, pick: 1, tm: [[0,124]], len: 208, n: 2700, by: 'Rune Zedeler and Chris Sawer', ref: '108', nps: 2.95, npsN: 5.28, g: 'hit'},
    {id: 'fruehling', title: 'Der Frühling (Die vier Jahreszeiten, Thema)', comp: 'Antonio Vivaldi', u: 1, bar: 4, pick: 0.5, tm: [[0,104],[88,98.8],[90,91.5],[92,81.1],[94,68.6]], len: 57, n: 565, by: 'TippFit', ref: '', nps: 2.98, npsN: 3.37, g: 'hit'},
    {id: 'fuchs', title: 'Fuchs, du hast die Gans gestohlen', comp: 'Volkslied', u: 1, bar: 2, pick: 0, tm: [[0,108],[108,102.6],[109,95],[110,84.2],[111,71.3]], len: 63, n: 709, by: 'TippFit', ref: '', nps: 2.98, npsN: 2.81, g: 'volk'},
    {id: 'revolution', title: 'Revolutionsetüde (op. 10 Nr. 12)', comp: 'Frédéric Chopin', u: 1, bar: 4, pick: 0, tm: [[0,144]], len: 139, n: 2082, by: 'Roland Goretzki', ref: '743', nps: 3, npsN: 4.57, g: 'hit'},
    {id: 'unruhe', title: 'Unruhe (op. 100 Nr. 18)', comp: 'Friedrich Burgmüller', u: 1, bar: 2, pick: 0, tm: [[0,120]], len: 45, n: 412, by: 'Bas Wassink', ref: '230', nps: 3.11, npsN: 5.85},
    {id: 'impromptu2', title: 'Impromptu in Es-Dur (op. 90 Nr. 2)', comp: 'Franz Schubert', u: 1, bar: 3, pick: 0, tm: [[0,179.2],[487,145.6],[493,179.2],[799,192.6],[802,206.1],[805,219.5],[808,233],[811,246.4],[814,259.8],[817,273.3],[844,224],[847,145.6]], len: 280, n: 3143, by: 'Ph. Raynaud', ref: '1551', nps: 3.25, npsN: 7.25},
    {id: 'fantaisie', title: 'Fantaisie-Impromptu', comp: 'Frédéric Chopin', u: 1, bar: 4, pick: 0, tm: [[0,157.9],[160,56.4],[168,84.6],[328,157.9],[540,112.8]], len: 270, n: 3014, by: 'Guy D. Lederfein', ref: '1693', nps: 3.31, npsN: 6.31, g: 'hit'},
    {id: 'prelude999', title: 'Kleines Präludium in c-Moll (BWV 999)', comp: 'Johann Sebastian Bach', u: 1, bar: 3, pick: 0, tm: [[0,84]], len: 91, n: 509, by: 'Jakob Bagterp', ref: '60', nps: 3.57, npsN: 5.57},
    {id: 'minutenwalzer', title: 'Minutenwalzer (op. 64 Nr. 1)', comp: 'Frédéric Chopin', u: 3, bar: 1, pick: 0, tm: [[0,258]], len: 97, n: 1370, by: 'Magnus Lewis-Smith', ref: '483', nps: 3.72, npsN: 6.97, g: 'hit'}
  ];
  const raw = {}, done = {}, loading = {};
  const byId = Object.fromEntries(LIST.map(x => [x.id, x]));

  // ruft jede Datei in js/noten auf
  function add(id, data) { raw[id] = data; }

  // Lied-Angaben in der Form der eingebauten Lieder
  LIST.forEach(x => {
    x.piano = true;
    x.bpm = x.tm[0][1] / x.u;
    x.beatsPerBar = x.bar;
    x.pickup = x.pick / x.u;
    x.source = x.by === 'TippFit' ? `${x.comp}, Melodie gemeinfrei · Klaviersatz: eigens für TippFit geschrieben (CC0) · Klang: Splendid Grand Piano (gemeinfrei)`
      : `${x.comp}, gemeinfrei · Noten: Mutopia Project${x.ref ? ' Nr. ' + x.ref : ''}, gesetzt von ${x.by} (CC0) · Klang: Splendid Grand Piano (gemeinfrei)`;
  });

  function load(id) {
    if (raw[id] || done[id]) return Promise.resolve();
    if (!loading[id]) loading[id] = new Promise((ok, bad) => {
      const el = document.createElement('script');
      el.src = `js/noten/${id}.js`;
      el.onload = () => raw[id] ? ok() : bad(new Error('Noten fehlen: ' + id));
      el.onerror = () => { el.remove(); bad(new Error('Noten fehlen: ' + id)); };
      document.head.appendChild(el);
    }).then(() => { delete loading[id]; }, e => { delete loading[id]; throw e; });
    return loading[id];
  }

  // Viertel → Sekunden bei 100 % Tempo (mit Tempowechseln)
  function clock(tm) {
    const seg = []; let t = 0;
    tm.forEach(([q, b], i) => { if (i) t += (q - tm[i - 1][0]) * 60 / tm[i - 1][1]; seg.push([q, t, 60 / b]); });
    return q => { let s = seg[0]; for (const x of seg) if (x[0] <= q + 1e-9) s = x; else break; return s[1] + (q - s[0]) * s[2]; };
  }

  // Noten auspacken: {q: Viertel, t/d: Sekunden, m: Tonhöhe, v: Anschlag 0–1, h: 0 rechte / 1 linke Hand}
  function piece(id) {
    if (done[id]) return done[id];
    const x = byId[id], sec = clock(x.tm), n36 = c => parseInt(c, 36), notes = [];
    let p = 0;
    for (const s of raw[id].split(';')) {
      const [dt, d, mv] = s.split(','), mh = n36(mv.slice(0, -1));
      p += n36(dt);
      const q = p / Q, t = sec(q);
      notes.push({ q, t, d: sec(q + n36(d) / Q) - t, m: mh >> 1, h: mh & 1, v: Math.min(1, n36(mv.slice(-1)) / 32) });
    }
    raw[id] = null;
    const end = notes.reduce((a, n) => Math.max(a, n.t + Math.min(n.d, 3)), 0), lastQ = notes[notes.length - 1].q;
    // Schläge für die Hilfslinien
    const beats = [];
    for (let q = x.pick % x.u; q <= lastQ + 1e-6; q += x.u) beats.push(sec(q));
    return (done[id] = { notes, end, beats, sec, lastQ });
  }

  // Kurzfassung: endet auf einem Taktanfang nach etwa 1 Minute, möglichst dort, wo die Melodie gerade ausruht
  function cutAt(id) {
    const x = byId[id], P = piece(id);
    if (P.cut !== undefined) return P.cut;
    if (P.end <= 85) return (P.cut = Infinity);
    const bar = x.bar * x.u; let best = null;
    for (let q = x.pick; q < P.lastQ; q += bar) {
      const t = P.sec(q);
      if (t < 48 || t > 80) continue;
      const before = P.notes.filter(n => n.h === 0 && n.t < t - 0.01).slice(-1)[0], rest = before ? t - before.t : 0;
      const eight = Math.round((q - x.pick) / bar) % 8 === 0 ? 0.5 : 0;
      const score = rest / (bar * 60 / x.tm[0][1]) + eight - Math.abs(t - 64) / 60;
      if (!best || score > best.s) best = { s: score, t };
    }
    return (P.cut = best ? best.t : Infinity);
  }

  // Spieldaten fürs Orchester: Töne in „Schlägen“ des Grundtempos (Tempowechsel sind schon eingerechnet)
  function arr(id, short) {
    const x = byId[id], P = piece(id), k = x.bpm / 60, cut = short ? cutAt(id) : Infinity;
    const list = P.notes.filter(n => n.t < cut - 0.01);
    const ev = list.map(n => ({ i: 'flg', h: n.h, m: n.m, b: n.t * k, d: Math.min(n.d, cut + 1.2 - n.t) * k, v: n.v, leg: 1 }));
    return { gain: 1.3, events: ev, end: list.reduce((a, n) => Math.max(a, n.t + Math.min(n.d, 2.5)), 0) * k, beats: P.beats.filter(b => b < cut + 0.01).map(b => b * k) };
  }

  // Alle Zeitpunkte, an denen etwas klingt (Töne eines Akkords zusammengefasst; Vorschläge zählen zum Hauptton)
  function onsets(id, short) {
    const x = byId[id], P = piece(id), cut = short ? cutAt(id) : Infinity, out = [];
    for (const n of P.notes) {
      if (n.t >= cut - 0.01) break;
      let o = out[out.length - 1];
      if (!o || n.t - o.t > 0.045) {
        const p = (n.q - x.pick) / x.u, inBar = ((p % x.bar) + x.bar) % x.bar, near = (v, m) => Math.abs(v - Math.round(v / m) * m) < 0.03;
        o = { t: n.t, q: n.q, w: near(p, x.bar) ? 4 : near(p, 1) ? 3 : near(p, 0.5) ? 2 : near(p, 0.25) || near(p, 1 / 3) ? 1 : 0.5, inBar, r: null, l: null, v: 0 };
        out.push(o);
      }
      const k = n.h ? 'l' : 'r';
      if (!o[k] || n.m > o[k].m) o[k] = n;
      o.v = Math.max(o.v, n.v);
    }
    return out;
  }

  // Welche Töne werden Steine? Ergebnis: [{t, m (Tonhöhe), d, both, left}] – immer genau auf einem Ton
  // at: Stelle im Stück (s) → echte Zeit (s), damit der Abstand auch stimmt, wenn das Lied schneller wird
  // v3.2: rich („Zwischentöne“) = jeder Ton beider Hände, solange er spielbar bleibt. Sonst so viele Melodietöne, wie zur
  // Schwierigkeit (tier 1–4) und zum Level passen; Läufe bleiben vollständig oder werden gleichmäßig ausgedünnt.
  function pick(id, { level = 1, notes = false, short = false, tempo = 1, at = null, rich = false, tier = 2 } = {}) {
    const all = onsets(id, short), x = byId[id], real = at || (t => t / tempo);
    const item = o => ({ t: o.t, m: (o.r || o.l).m, d: (o.r || o.l).d, both: !!(o.r && o.l), left: !o.r, w: o.w });
    if (notes && !rich) {
      // an die Noten halten: jeder Ton der Oberstimme; in Pausen der rechten Hand spielt die linke weiter
      const R = all.filter(o => o.r), barT = x.bar * 60 / x.bpm, out = [];
      let i = 0;
      for (const o of all) {
        if (o.r) { out.push(item(o)); continue; }
        while (i < R.length && R[i].t < o.t) i++;
        const a = i ? R[i - 1].t : -9, b = i < R.length ? R[i].t : 1e9;
        if (b - a > barT * 1.01 && o.t - a > barT * 0.3) out.push(item(o));
      }
      return out;
    }
    const gap = rich ? 0.11 : Math.max(0.15, [0.36, 0.32, 0.27, 0.23][Math.max(1, Math.min(4, tier)) - 1] - 0.024 * (level - 1));
    const gapL = rich ? 0.14 : Math.max(0.3, 0.5 - 0.02 * (level - 1));   // Begleitung füllt nur die Pausen der Melodie
    const T = all.map(o => real(o.t)), keep = new Set();
    const free = (i, g) => {
      for (let k = i - 1; k >= 0 && T[i] - T[k] < g - 1e-6; k--) if (keep.has(k)) return false;
      for (let k = i + 1; k < T.length && T[k] - T[i] < g - 1e-6; k++) if (keep.has(k)) return false;
      return true;
    };
    const order = all.map((o, i) => ({ i, r: !!o.r, s: o.w + o.v * 0.3 })).sort((a, b) => b.r - a.r || b.s - a.s || a.i - b.i);
    for (const o of order) if (free(o.i, o.r ? gap : gapL)) keep.add(o.i);
    return all.filter((o, i) => keep.has(i)).map(item);
  }

  // Gleicher Ton = gleiche Taste: tiefe Töne links, hohe rechts; häufige Töne bekommen mehr Platz
  function pitchLanes(ms, lanes) {
    const cnt = {}; ms.forEach(m => { cnt[m] = (cnt[m] || 0) + 1; });
    const ks = Object.keys(cnt).map(Number).sort((a, b) => a - b), map = {};
    if (ks.length <= lanes) ks.forEach((m, i) => { map[m] = ks.length === 1 ? lanes >> 1 : Math.round(i * (lanes - 1) / (ks.length - 1)); });
    else {
      let sum = 0; const tot = ks.reduce((a, m) => a + Math.sqrt(cnt[m]), 0);
      for (const m of ks) { const c = Math.sqrt(cnt[m]); map[m] = Math.min(lanes - 1, Math.floor((sum + c / 2) / tot * lanes)); sum += c; }
    }
    return m => map[m];
  }

  // ---------- eingebaute Lieder als Klavierfassung ----------
  const DROP = { pk: 1, bk: 1 };
  function version(song) {
    if (song._kla) return song._kla;
    let ev;
    if (typeof ARRANGE !== 'undefined' && ARRANGE[song.id]) ev = arrangeSong(song).events.filter(e => !DROP[e.i]);
    else {
      // eigene Stücke: Melodie + Begleitung aus den Akkorden (Bass auf dem Schlag, Akkord auf „und“)
      const { notes } = parseSong(song), pu = song.pickup || 0;
      ev = notes.map(n => ({ m: noteToMidi(n.note), b: n.beat, d: n.dur, v: 0.8, leg: 1 }));
      song.chords.split(/\s+/).forEach((bar, b) => {
        const parts = bar.split('_'), len = song.beatsPerBar / parts.length;
        parts.forEach((name, p) => {
          const ch = CHORDS[name]; if (!ch) return;
          const at = pu + b * song.beatsPerBar + p * len, ms = ch.map(noteToMidi);
          for (let k = 0; k < len; k++) {
            ev.push({ m: ms[k % 2 ? 2 : 0] - 12, b: at + k, d: 0.9, v: 0.5, leg: 1 });
            ms.forEach(m => ev.push({ m, b: at + k + 0.5, d: 0.4, v: 0.32, leg: 1 }));
          }
        });
      });
    }
    // gleiche Töne mehrerer Instrumente nur einmal anschlagen, höchstens 8 Töne auf einmal
    const at = {};
    for (const e of ev) {
      let m = e.m; while (m > 100) m -= 12; while (m < 26) m += 12;
      const k = Math.round(e.b * 48), g = at[k] || (at[k] = new Map()), o = g.get(m);
      if (o) { o.v = Math.max(o.v, e.v); o.d = Math.max(o.d, e.d); } else g.set(m, { i: 'flg', m, b: e.b, d: e.d, v: e.v, leg: 1.05 });
    }
    const events = Object.values(at).flatMap(g => { const l = [...g.values()].sort((a, b) => b.v - a.v).slice(0, 8), hi = Math.max(...l.map(x => x.m)); l.forEach(x => { x.v = Math.min(1, x.v * (x.m === hi ? 0.95 : 0.72)); }); return l; });
    events.sort((a, b) => a.b - b.b);
    return (song._kla = { gain: 1.3, events });
  }

  // ---------- Bestwerte (ganz gespielte Stücke) ----------
  const best = () => Store.get('piano_best', {});
  function record(id, pct, tempo) {
    const all = best(), o = all[id] || {};
    all[id] = { pct: Math.max(o.pct || 0, pct), tempo: Math.max(o.tempo || 0, tempo) };
    Store.set('piano_best', all);
  }

  // Wie viele Stücke sind schon ganz gespielt? (g: nur eine Gruppe)
  const played = g => { const b = best(); return LIST.filter(x => (!g || x.g === g) && b[x.id] && b[x.id].pct > 0).length; };

  return { LIST, played, add, load, get: id => byId[id], piece, cutAt, arr, onsets, pick, pitchLanes, version, best, record, clock };
})();
