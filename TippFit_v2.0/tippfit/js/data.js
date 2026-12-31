// =====================================================================
// LEKTIONEN, WÖRTER, TEXTE
// Hier kannst du als Lehrkraft am einfachsten etwas anpassen.
//
// LEVELS: Reihenfolge der Lektionen. Sie folgt dem üblichen Aufbau im
// Tastschreib-Unterricht: Grundstellung -> obere Reihe -> untere Reihe ->
// (je Reihe zuerst die Zeigefinger, dann Mittel-, Ring- und kleine Finger) ->
// Umlaute -> Großschreibung -> Satzzeichen -> Ziffern, mit regelmäßigen
// Wiederholungen. "add" = neue Tasten der Lektion.
// type: keys (neue Tasten), review (Wiederholung), shift (Großschreibung),
//       text (Großschreibung/Satzzeichen im Text), digits (Ziffern)
// =====================================================================

const LEVELS = [
  { id: 'l01', type: 'keys',   name: 'Grundstellung',               add: 'asdfjklö' },
  { id: 'l02', type: 'keys',   name: 'Mittelfinger oben',           add: 'ei' },
  { id: 'l03', type: 'keys',   name: 'Zeigefinger zur Mitte',       add: 'gh' },
  { id: 'l04', type: 'keys',   name: 'Zeigefinger oben',            add: 'ru' },
  { id: 'w01', type: 'review', name: 'Wiederholung 1',              add: '' },
  { id: 'l05', type: 'keys',   name: 'Zeigefinger oben zur Mitte',  add: 'tz' },
  { id: 'l08', type: 'keys',   name: 'Zeigefinger unten',           add: 'nm' },
  { id: 'l06', type: 'keys',   name: 'Ringfinger oben',             add: 'wo' },
  { id: 'w02', type: 'review', name: 'Wiederholung 2',              add: '' },
  { id: 'l10', type: 'keys',   name: 'Kleine Finger oben',          add: 'qp' },
  { id: 'l09', type: 'keys',   name: 'Zeigefinger unten zur Mitte', add: 'vb' },
  { id: 'l07', type: 'keys',   name: 'Mittelfinger unten',          add: 'c,' },
  { id: 'w03', type: 'review', name: 'Wiederholung 3',              add: '' },
  { id: 'l11', type: 'keys',   name: 'Ringfinger unten',            add: 'x.' },
  { id: 'l12', type: 'keys',   name: 'Kleine Finger unten',         add: 'y-' },
  { id: 'l13', type: 'keys',   name: KEYBOARD === 'ch' ? 'Umlaute' : 'Umlaute und ß', add: KEYBOARD === 'ch' ? 'äü' : 'äüß' },
  { id: 'w04', type: 'review', name: 'Wiederholung 4 (alle Buchstaben)', add: '' },
  { id: 'g01', type: 'shift',  name: 'Großbuchstaben linke Hand (⇧ rechts)',  add: 'QWERTASDFGYXCVB' },
  { id: 'g02', type: 'shift',  name: 'Großbuchstaben rechte Hand (⇧ links)',  add: KEYBOARD === 'ch' ? 'ZUIOPHJKLNM' : 'ZUIOPÜHJKLÖÄNM' },
  { id: 'g03', type: 'text',   name: 'Großschreibung im Satz',      add: '' },
  { id: 's01', type: 'text',   name: 'Satzzeichen ? ! : ;',          add: '?!:;' },
  { id: 'z01', type: 'digits', name: 'Ziffern 1 bis 5',             add: '12345' },
  { id: 'z02', type: 'digits', name: 'Ziffern 6 bis 0',             add: '67890' },
  { id: 'a01', type: 'text',   name: 'Abschluss: ganze Texte',      add: '' },
  // Für Fortgeschrittene: erscheinen erst, wenn alle Lektionen davor ⭐⭐ haben
  { id: 'x01', type: 'special', adv: true, name: 'Anführungszeichen und Klammern', add: `"'()` },
  { id: 'x02', type: 'special', adv: true, name: 'E-Mail und Internet',            add: '@_/' },
  { id: 'x03', type: 'special', adv: true, name: 'Rechnen',                        add: '+=*%' },
  { id: 'x04', type: 'special', adv: true, name: 'Geld, Paragraf und Co.',         add: '€$§&#' },
  { id: 'x05', type: 'special', adv: true, name: 'Zeichen zum Programmieren',      add: '<>{}[]' },
  { id: 'x06', type: 'special', adv: true, name: 'Meisterprüfung: alles gemischt', add: '' }
];
// Der eigentliche Lehrgang (Lernweg, Erfolge, Lernnachweis) – ohne die Zusatzlektionen
const BASE_LEVELS = LEVELS.filter(l => !l.adv);

// Alle Zeichen, die bis einschließlich Lektion "levelIndex" bekannt sind.
function charsUpTo(levelIndex) {
  let s = '';
  for (let i = 0; i <= levelIndex; i++) s += LEVELS[i].add;
  return s;
}

// Nur Kleinbuchstaben-Tasten bis zu einer Lektion (für die Tastenauswahl)
function lowerKeysUpTo(levelIndex) {
  return [...new Set(charsUpTo(levelIndex))].filter(c => PICKABLE.includes(c)).join('');
}

function levelKeysLabel(i) {
  const l = LEVELS[i];
  if (l.type === 'review') return 'Wiederholung';
  if (l.type === 'shift') return [...l.add].slice(0, 5).join(' ') + ' …';
  if (!l.add) return 'Texte';
  return l.add.split('').join(' ');
}

// Tasten, die man in der Tastenauswahl an-/abwählen kann (Kleinbuchstaben-Ebene)
const PICKABLE = 'qwertzuiopüasdfghjklöäyxcvbnm,.-' + (KEYBOARD === 'ch' ? '' : 'ß') + '1234567890';

// ---------------------------------------------------------------------
// WÖRTER (für Ballon-Spiel und Lektionen; werden passend zu den gewählten
// Tasten automatisch herausgefiltert). Einfach weitere Wörter ergänzen!
// ---------------------------------------------------------------------
const WORDS = [...new Set((
  // nur Grundreihe
  'das als lass fass falls all dass ja salsa saal da alles ' +
  'fad lad las aal aas kalk skala ala lasso klass ödland falk jaja lass dals öl kajak alaska asas ' +
  // seltene Buchstaben: x, y, q
  'hexe hexen extra luxus boxer boxen axt äxte fix max lexikon text texte mix mixer mixen taxi taxis box export import exakt extrem maximal pixel reflex exot praxis experte examen explosion saxofon fax index matrix nixe faxen ' +
  'typ typen baby babys yoga pony ponys party partys system hobby hobbys handy handys olympia zylinder pyramide gymnastik synchron rhythmus zypresse symbol hydrant dynamo physik yeti curry teddy ' +
  'quelle quer quark qualle quadrat quiz quatsch quaken quittung bequem aquarium quietschen qualm quartett ' +
  // + e i g h
  'die sie eis seil dies alle fiel elf seife hilf heil sage lege fliege gleis hasel kiel sieg ' +
  'leise eile feile heide hage hai hagel kegel segel igel geld feld held hell fies lied lies liegt ' +
  'leih fege hefe ekel esel lage fahl hals haff sah geh ging ' +
  // + r u t z w o
  'rad rede auf aus rauf raus reise ruder dauer sauer regel laus rufe frage lauf ruf hier ihr er ' +
  'tag tee zeit satz zug tal tafel heute ziege luft rate tasse gut stuhl tür zahl ' +
  'wo wer was wie wald wolle oft tor rot ort wort ruhe dort wolke woche sofort ' +
  'rose rest reis rutsche turm torte treue tiger tier teil traum tauschen strauß zelt zettel zoo ' +
  'wasser wetter wurst wiese wolf welt weit weg wir wort woher ufer uhr ruder rudel ' +
  'dorf rost seite saft rasse sorte stoff stift fisch tisch ' +
  'roller ritter retten rodeln essen fressen lesen raten rufen laufen reiten turnen ' +
  // + c , n m v b
  'ich doch auch licht dach koch sicht nicht noch nach acht recht leicht ' +
  'nein neu nun nase nie nacht wenn denn mit mal maus mama heim nummer name dame mond ' +
  'von vor viel vier bus bein bunt blume brot bald baum gabel boot ball band bank berg ' +
  'brief brille bruder bitte bild buch bauch biene bonbon besen beton blatt blau braun ' +
  'nebel nudel nest nichts morgen mittag minute monat mantel markt mutter mann menschen ' +
  'vogel vater vase vulkan verein viele vorne wolken winter wind warm wandern ' +
  'computer comic camping clown chor chef ' +
  'kino kind kinder klasse kreide kerze kette kuchen kugel kamm kamera kanu ' +
  'lampe lehrer leben lernen linie liste loch lust luft land ' +
  'malen machen meer milch melone mauer muschel musik nadel ' +
  'garten gabel gemüse geschenk gitarre glocke gras groß gurke ' +
  'hand hose hund hut haus heft hemd honig hunger hütte ' +
  'insel idee igel ' +
  'jacke jahr junge januar juni juli ' +
  'onkel oma opa ostern ozean ' +
  'pinsel pferd pilz pizza planet puppe park paket pause ' +
  'quark qualle quer quiz quelle quatsch ' +
  'regen regal reise rucksack ' +
  'sonne sand schal schaf schuh schnee schere spiel sport stern stadt straße stunde ' +
  'tanne teller tomate tante tasche tor tunnel ' +
  'xylofon taxi text hexe boxen mix ' +
  'yoga baby handy pony party hobby ' +
  'zahn zebra zimmer zucker zwerg zwiebel zirkus ' +
  // + äöüß
  'über für müde grün süß spaß straße fuß groß bär käse mädchen hände ' +
  'bäcker brötchen büro bücher fähre fröhlich füller gemüse hähnchen hügel kälte könig ' +
  'löwe löffel märchen möhre mütze nüsse öl ostsee rätsel schüler schlüssel ' +
  'tür vögel wärme würfel zähne äpfel blätter bäume stühle gläser früh spät ' +
  // Verben und Adjektive
  'spielen singen springen schwimmen schreiben rechnen basteln kochen backen helfen ' +
  'lachen weinen schlafen träumen tanzen malen bauen suchen finden fragen antworten ' +
  'schnell langsam laut leise hell dunkel warm kalt nass trocken lustig traurig mutig ' +
  'klein lang kurz neu alt jung stark leicht schwer bunt weich hart rund spitz ' +
  'heute morgen gestern immer nie oft manchmal hier dort oben unten links rechts ' +
  'und oder aber weil wenn dann noch schon sehr viel wenig ganz gern ' +
  // Wörter mit Großbuchstaben (Nomen)
  'Haus Hund Katze Schule Tisch Stuhl Lehrer Lehrerin Tafel Buch Heft Pause Sonne Regen Wind ' +
  'Baum Wald Auto Fahrrad Mama Papa Oma Opa Freund Freundin Fußball Musik Kino Pizza Apfel Banane ' +
  'Wasser Milch Brot Zimmer Fenster Klasse Montag Dienstag Mittwoch Donnerstag Freitag ' +
  'Samstag Sonntag Sommer Herbst Winter Frühling Ferien Garten Blume Vogel Pferd Maus ' +
  'Tastatur Computer Finger Zeit Ende Idee Insel Igel Lama Löwe Ball Tag Ziel Rad Feld Glas ' +
  'Hase Seil Saal Rose Kuchen Torte Bus Zug Schiff Flugzeug Rakete Planet Stern Mond ' +
  'Erde Meer Strand Berg Fluss See Stadt Dorf Straße Brücke Turm Burg Schloss Ritter Drache ' +
  'Hexe Zauberer Pirat Schatz Karte Kompass Abenteuer Reise Koffer Zelt Feuer Wolke Gewitter ' +
  'Schnee Eis Nebel Jacke Mütze Schal Schuh Hose Kleid Pullover Uhr Handy Tablet Spiel ' +
  'Würfel Puzzle Lego Roboter Bleistift Füller Radiergummi Lineal Schere Kleber Pinsel ' +
  'Farbe Bild Lied Gitarre Klavier Trommel Flöte Chor Theater Zirkus Clown Zoo Elefant ' +
  'Giraffe Affe Tiger Zebra Krokodil Pinguin Delfin Wal Hai Fisch Frosch Biene Käfer ' +
  'Schmetterling Spinne Schnecke Eule Fuchs Bär Wolf Reh Eichhörnchen Hamster Kaninchen ' +
  // lange und knifflige Wörter (meist „extrem schwer“)
  'schulranzen geburtstagstorte schokoladenkuchen fahrradhelm schwimmbecken regenschirm weihnachtsbaum ' +
  'quietschente xylofon rhythmus pyjama portemonnaie schifffahrt gummibärchen zwetschgenkuchen taschenlampe ' +
  'kühlschrank straßenbahn feuerwehrauto sonnenblumenkerne staubsauger hubschrauber achterbahn klettergerüst ' +
  'sternschnuppe tintenfisch nilpferd schildkröte waschbär zahnbürste zitronenlimonade matschhose purzelbaum ' +
  'kartoffelsalat apfelschorle schnürsenkel joghurtbecher pfefferminztee quizfrage boxhandschuh tschüss ' +
  'glückwunsch verkehrsschild bücherregal frühstücksbrot mittagspause hausaufgaben klassenzimmer turnschuhe ' +
  'schwimmflügel dschungel chamäleon computerspiel zwölf schlittschuh zauberwürfel kreuzworträtsel ' +
  'ritterrüstung vulkanausbruch gewitterwolke regenbogenfarben schneeflocke eiszapfen flaschenpost ' +
  'schatzkiste piratenschiff leuchtturm seepferdchen quadrat yacht typisch physik pflaumenmus ' +
  'Fußballtrikot Schokoladeneis Zirkuszelt Quatschkopf Xylofonspieler Bücherwurm Tannenzapfen'
).trim().split(/\s+/))];

// ---------- Schwierigkeit der Wörter ----------
// 1 = leicht, 2 = mittel, 3 = schwer, 4 = extrem schwer.
// Bewertet werden Länge, seltene Tasten (q x y c ä ö ü ß v j p), schwierige
// Buchstabenfolgen (sch, tz, ck, pf …), doppelte Buchstaben und Großschreibung.
const WORD_TIERS = ['', '🟢 leicht', '🟡 mittel', '🟠 schwer', '🔴 extrem schwer'];
function wordScore(w) {
  let sc = w.length;
  sc += [...w.toLowerCase()].filter(c => 'qxycäöüßvjp'.includes(c)).length * 1.2;
  sc += (w.match(/sch|tsch|pf|tz|ck|chs|qu/gi) || []).length * 0.8;
  sc += (w.match(/(.)\1/g) || []).length * 0.5;
  if (w[0] !== w[0].toLowerCase()) sc += 1;
  return sc;
}
function wordTier(w) {
  const sc = wordScore(w);
  return sc <= 5 ? 1 : sc <= 8 ? 2 : sc <= 11.5 ? 3 : 4;
}

// ---------------------------------------------------------------------
// TEXTE für den Tempo-Test und die Abschluss-Lektion.
// Jeder Text behandelt ein Thema. Ist ein Text fertig, beginnt der nächste.
// ---------------------------------------------------------------------
const TEXTS = [
  { title: 'Die Klassenfahrt',
    text: 'Am Montag fährt unsere Klasse für drei Tage an die Nordsee. Wir packen am Abend vorher unsere Koffer und dürfen ein Kuscheltier mitnehmen. Im Bus singen wir Lieder und spielen Wortspiele, bis endlich das Meer zu sehen ist. In der Jugendherberge schlafen wir zu sechst in einem Zimmer mit Etagenbetten. Wer oben schlafen darf, wird ausgelost. Am ersten Nachmittag laufen wir an den Strand, suchen Muscheln und bauen eine große Sandburg mit Wassergraben. Am zweiten Tag zeigt uns eine Wattführerin das Wattenmeer. Es gehört seit 2009 zum Weltnaturerbe der UNESCO, weil es dort so viele Tiere und Pflanzen gibt. Etwa alle sechs Stunden wechseln Ebbe und Flut. Bei Ebbe zieht sich das Wasser weit zurück, und wir können barfuß über den nassen Meeresboden gehen. Die Führerin erklärt uns, dass man nie allein ins Watt gehen darf, weil die Flut schneller zurückkommt, als man denkt. Überall sehen wir kleine Sandhäufchen. Sie stammen vom Wattwurm, der im Boden lebt und den Sand nach Nahrung durchsucht. Wir entdecken auch Krebse, Schnecken und Herzmuscheln. Am Abend sind alle müde, aber glücklich. Am letzten Abend gibt es eine Disco, und sogar unsere Lehrerin tanzt mit. Auf der Rückfahrt schlafen viele im Bus ein.' },
  { title: 'Mein Haustier',
    text: 'Seit einem Jahr haben wir zwei Kaninchen. Sie heißen Flocke und Krümel. Flocke hat weißes Fell mit einem grauen Fleck am Ohr, Krümel ist braun und etwas kleiner. Zwei Tiere haben wir, weil Kaninchen nicht gern allein leben. In der Natur wohnen sie in großen Gruppen und brauchen Artgenossen zum Kuscheln und Spielen. Jeden Morgen bekommen die beiden frisches Wasser und eine große Portion Heu. Heu ist für Kaninchen besonders wichtig, denn ihre Zähne wachsen ihr ganzes Leben lang nach. Beim Kauen von Heu und Gras werden die Zähne gleichmäßig abgenutzt. Dazu gibt es frisches Grünfutter, zum Beispiel Löwenzahn, Petersilie oder Salat. Möhren sind lecker, enthalten aber viel Zucker. Deshalb gibt es sie nur ab und zu als kleine Belohnung. Unsere Kaninchen wohnen in einem großen Gehege im Garten, in dem sie rennen, Haken schlagen und sich verstecken können. Ein kleiner Käfig wäre viel zu eng. Einmal in der Woche mache ich den Stall sauber und streue frisches Stroh hinein. Das ist nicht immer lustig, aber es gehört dazu. Zweimal im Jahr fahren wir mit Flocke und Krümel zur Tierärztin. Sie prüft die Zähne und gibt eine Impfung. Kaninchen können acht bis zwölf Jahre alt werden. Wenn ich von der Schule komme, hoppeln die beiden schon zum Gitter und warten auf mich.' },
  { title: 'Die Fußball-AG',
    text: 'Jeden Donnerstag nach dem Unterricht treffen wir uns in der Sporthalle zur Fußball-AG. Bevor es losgeht, binden wir die Schuhe fest und stellen unsere Trinkflaschen an die Bank. Zuerst laufen wir uns ein paar Runden warm und dehnen die Beine. Ohne Aufwärmen verletzt man sich leichter, sagt unser Trainer. Danach üben wir Pässe mit der Innenseite des Fußes, weil der Ball so am genauesten rollt. Später kommen Kopfbälle, Dribbeln um Hütchen und Torschüsse dazu. Wer im Tor steht, übt, den Ball sicher zu fangen und weit abzuwerfen. Beim Fußball spielen zwei Mannschaften mit je elf Personen gegeneinander, eine davon ist die Torhüterin oder der Torhüter. Nur sie dürfen den Ball im eigenen Strafraum mit den Händen berühren. Ein Spiel der Erwachsenen dauert zweimal fünfundvierzig Minuten, bei Kindern ist die Spielzeit kürzer. Unser Trainer sagt immer, dass ein gutes Team wichtiger ist als ein einzelner Star. Wer den Ball abgibt, hilft der ganzen Mannschaft. Fair Play bedeutet, dass man sich an die Regeln hält, dem Gegner nach einem Foul aufhilft und nach dem Spiel die Hand gibt. Am Ende jeder Stunde spielen wir ein kurzes Turnier mit vier Mannschaften. Im Frühling wollen wir an einem Turnier gegen andere Schulen teilnehmen. Dafür trainieren wir jetzt besonders fleißig.' },
  { title: 'Die vier Jahreszeiten',
    text: 'Bei uns gibt es vier Jahreszeiten: Frühling, Sommer, Herbst und Winter. Viele denken, dass es im Sommer warm ist, weil die Erde dann näher an der Sonne steht. Das stimmt aber nicht. Der wahre Grund ist, dass die Erdachse schräg steht. Während die Erde in einem Jahr um die Sonne wandert, ist mal die Nordhalbkugel und mal die Südhalbkugel stärker zur Sonne geneigt. Im Sommer scheint die Sonne bei uns steiler auf den Boden und länger am Tag, deshalb wird es wärmer. Wenn bei uns Sommer ist, ist in Australien Winter. Im Frühling werden die Tage länger, und die ersten Blumen blühen. Schneeglöckchen und Krokusse sind oft die ersten. Die Vögel bauen Nester und singen schon früh am Morgen. Im Sommer ist es warm, und wir gehen ins Freibad oder essen ein Eis im Schatten. Um den 21. Juni ist der längste Tag des Jahres. Im Herbst färben sich die Blätter gelb, orange und rot. Das grüne Blattgrün wird abgebaut, und die anderen Farben, die schon im Blatt stecken, werden sichtbar. Danach fallen die Blätter ab, und der Baum spart über den Winter Wasser und Kraft. Im Winter ist es kalt, und manchmal fällt Schnee. Um den 21. Dezember ist der kürzeste Tag. Manche Tiere halten Winterschlaf, zum Beispiel der Igel. Andere Tiere, wie viele Zugvögel, fliegen in den warmen Süden.' },
  { title: 'Müll richtig trennen',
    text: 'In Deutschland trennen wir unseren Müll, damit wertvolle Stoffe wieder verwendet werden können. Das nennt man Recycling. In unserer Klasse gibt es deshalb mehrere Mülleimer. In die gelbe Tonne oder den gelben Sack kommen Verpackungen aus Kunststoff, Metall und Verbundstoffen, zum Beispiel Joghurtbecher, Konservendosen und Getränkekartons. In die blaue Tonne gehört Papier, also alte Zeitungen, Hefte, Pappe und Kartons. Aus Altpapier wird wieder neues Papier hergestellt, dafür müssen weniger Bäume gefällt werden. In die Biotonne gehören Obstschalen, Gemüsereste, Kaffeesatz und Gartenabfälle. Daraus entstehen Kompost und manchmal sogar Biogas. Was in keine andere Tonne passt, kommt in den Restmüll, zum Beispiel benutzte Taschentücher oder Staubsaugerbeutel. Altglas bringen wir zum Glascontainer und trennen es nach Farben: Weißglas, Grünglas und Braunglas. Blaues oder rotes Glas kommt zum Grünglas. Batterien gehören auf keinen Fall in den Hausmüll, weil sie giftige Stoffe enthalten können. Man kann sie kostenlos in Sammelboxen im Supermarkt abgeben. Für viele Getränkeflaschen und Dosen bezahlt man Pfand und bekommt das Geld zurück, wenn man sie zurückbringt. Welche Tonne genau wofür gedacht ist, kann je nach Stadt etwas anders sein. Am besten ist aber Müll, der gar nicht erst entsteht, zum Beispiel durch eine Brotdose statt Alufolie.' },
  { title: 'Bienen sind wichtig',
    text: 'Bienen fliegen von Blüte zu Blüte und sammeln Nektar und Blütenstaub, den man auch Pollen nennt. Dabei bleibt Pollen an ihrem pelzigen Körper hängen und wird zur nächsten Blüte getragen. Diesen Vorgang nennt man Bestäubung. Nur bestäubte Blüten können Früchte und Samen bilden. So können Äpfel, Kirschen, Erdbeeren und viele andere Früchte wachsen. Ohne Bienen und andere Insekten gäbe es viel weniger Obst und Gemüse. Eine Honigbiene lebt in einem großen Volk. Im Sommer gehören zehntausende Bienen dazu. Es gibt eine Königin, die Eier legt, viele Arbeiterinnen und einige männliche Bienen, die Drohnen heißen. Die Arbeiterinnen haben je nach Alter verschiedene Aufgaben. Junge Bienen putzen die Waben und füttern die Larven, ältere Bienen fliegen hinaus und sammeln Nahrung. Hat eine Biene eine gute Futterquelle gefunden, zeigt sie den anderen mit einem Tanz, in welcher Richtung und wie weit entfernt die Blüten liegen. Aus dem Nektar machen die Bienen Honig, den sie in den Waben als Vorrat für den Winter lagern. Neben der Honigbiene gibt es in Deutschland über 500 Arten von Wildbienen, zum Beispiel Hummeln und Mauerbienen. Viele von ihnen sind gefährdet, weil ihnen Blumen und Nistplätze fehlen. Wir können helfen, indem wir bunte Wildblumen säen und ein Insektenhotel bauen.' },
  { title: 'Ein Tag im Weltall',
    text: 'Die Internationale Raumstation ISS kreist in etwa 400 Kilometern Höhe um die Erde. Sie ist ungefähr so groß wie ein Fußballfeld und wurde aus vielen einzelnen Teilen im All zusammengebaut. Die Station fliegt mit rund 28.000 Kilometern pro Stunde und umrundet die Erde in etwa neunzig Minuten. Deshalb erleben die Menschen an Bord jeden Tag ungefähr sechzehn Sonnenaufgänge. Weil die Station ständig um die Erde herumfällt, fühlen sich alle an Bord schwerelos. Sie schweben durch die Räume und halten sich an Griffen fest. Zum Schlafen kriechen die Astronautinnen und Astronauten in einen Schlafsack, der an der Wand befestigt ist, damit sie nicht herumtreiben. Das Essen ist meistens getrocknet oder in Tüten verpackt. Krümel wären gefährlich, weil sie in die Geräte fliegen könnten. Wasser ist auf der Station sehr kostbar. Ein großer Teil wird aufbereitet und wiederverwendet. In der Schwerelosigkeit werden Muskeln und Knochen schwächer, weil sie kaum belastet werden. Darum treiben alle an Bord jeden Tag etwa zwei Stunden Sport auf besonderen Laufbändern und Trainingsgeräten. Den Rest des Tages arbeiten sie an Experimenten, zum Beispiel mit Pflanzen, Kristallen oder dem eigenen Körper. Abends schauen viele aus dem Fenster auf die Erde. Von oben sehen sie Wolken, Wüsten, Meere und nachts die Lichter der Städte.' },
  { title: 'In der Bücherei',
    text: 'Einmal im Monat besuchen wir mit unserer Klasse die Stadtbücherei. Dort gibt es Regale voller Bücher, Comics, Zeitschriften, Hörbücher und Spiele. Mit unserem Leseausweis dürfen wir alles kostenlos ausleihen. Meistens behält man die Medien vier Wochen, das ist aber in jeder Bücherei ein bisschen anders. Wer mehr Zeit braucht, kann die Leihfrist verlängern, wenn niemand anderes das Buch vorbestellt hat. Damit man ein Buch schnell findet, hat jedes einen kleinen Aufkleber auf dem Rücken. Darauf steht die Signatur, eine Art Adresse im Regal. Sachbücher sind nach Themen geordnet, etwa Tiere, Technik oder Geschichte. Romane stehen meist nach dem Nachnamen der Autorin oder des Autors im Alphabet. Am Computer in der Bücherei kann man im Katalog suchen und sehen, ob ein Buch gerade da ist. Viele Büchereien verleihen auch E-Books, die man auf ein Tablet oder einen E-Reader lädt. Nach der Leihfrist verschwinden sie von allein wieder. Die Bibliothekarin hat uns erklärt, wie man Bücher richtig behandelt: nicht knicken, nicht beim Essen lesen und nie mit nassen Händen anfassen. Ich lese am liebsten Abenteuergeschichten und Sachbücher über Tiere. Mein Freund mag Comics und Rätselbücher. In der Leseecke gibt es bunte Sitzsäcke. Dort dürfen wir uns hinsetzen und schon einmal in unsere neuen Bücher hineinschauen.' },
  { title: 'Pfannkuchen backen',
    text: 'Pfannkuchen schmecken fast allen, und man kann sie ganz leicht selbst machen. Für etwa acht Stück brauchst du 250 Gramm Mehl, einen halben Liter Milch, drei Eier und eine Prise Salz. Wer es süß mag, nimmt noch einen Esslöffel Zucker dazu. Bevor du anfängst, wäschst du dir gründlich die Hände und legst alle Zutaten und Geräte bereit. Zuerst gibst du das Mehl in eine große Schüssel. Dann rührst du nach und nach die Milch unter, damit keine Klümpchen entstehen. Am besten geht das mit einem Schneebesen. Zum Schluss kommen die Eier und das Salz dazu. Den Teig lässt du nun etwa eine Viertelstunde ruhen. In dieser Zeit quillt das Mehl auf, und die Pfannkuchen werden später schön weich. Danach erhitzt du ein wenig Öl oder Butter in einer Pfanne. Am Herd hilft dir am besten ein Erwachsener, denn heißes Fett kann spritzen. Mit einer Kelle gibst du etwas Teig in die Pfanne und schwenkst sie, bis der Boden dünn bedeckt ist. Wenn die Unterseite goldbraun ist und sich der Rand löst, wendest du den Pfannkuchen mit einem Pfannenwender. Nach einer weiteren Minute ist er fertig. Pfannkuchen kann man mit Apfelmus, Marmelade oder Zimt und Zucker essen. Herzhaft schmecken sie mit Käse, Spinat oder Tomaten. Nach dem Essen räumen alle zusammen auf und spülen das Geschirr.' },
  { title: 'Die Fahrradprüfung',
    text: 'In der vierten Klasse machen viele Kinder in Deutschland die Fahrradprüfung. Oft kommt dafür die Polizei an die Schule und übt mit uns im Schonraum, also auf einem abgesperrten Übungsplatz. Vorher lernen wir im Unterricht die wichtigsten Verkehrszeichen und Vorfahrtsregeln. Ein Stoppschild ist achteckig und rot, ein Vorfahrtsschild ist ein gelbes Quadrat, das auf der Spitze steht. Wir üben, wie man sicher losfährt, wie man richtig abbiegt und wie man an einem parkenden Auto vorbeifährt. Vor dem Abbiegen schaut man über die Schulter nach hinten und gibt mit dem ausgestreckten Arm ein Handzeichen. Wer links abbiegen möchte, muss besonders gut aufpassen und den Gegenverkehr durchlassen. Auch das Fahrrad wird geprüft. Ein verkehrssicheres Fahrrad hat zwei voneinander unabhängige Bremsen und eine helltönende Klingel. Vorne braucht es ein weißes Licht und einen weißen Rückstrahler, hinten ein rotes Licht und einen roten Rückstrahler. Dazu kommen gelbe Rückstrahler an den Pedalen und Reflektoren an den Speichen oder reflektierende Streifen an den Reifen. Einen Helm schreibt das Gesetz nicht vor, aber er schützt den Kopf bei einem Sturz sehr gut. Kinder bis acht Jahre müssen auf dem Gehweg fahren, bis zehn Jahre dürfen sie es noch. Wer die Prüfung bestanden hat, bekommt einen Fahrradführerschein und ist stolz darauf.' },
  { title: 'Wale im Ozean',
    text: 'Wale leben im Meer, sind aber keine Fische, sondern Säugetiere wie wir. Sie atmen mit einer Lunge und müssen deshalb immer wieder an die Wasseroberfläche. Dort stoßen sie die verbrauchte Luft durch das Blasloch auf dem Kopf aus. Das sieht aus wie eine Fontäne. Wale bringen lebende Junge zur Welt, die von der Mutter mit Milch gesäugt werden. Fische dagegen atmen mit Kiemen und legen meist Eier. Man unterscheidet zwei große Gruppen: Bartenwale und Zahnwale. Bartenwale haben keine Zähne, sondern Barten. Das sind Hornplatten im Maul, mit denen sie winzige Krebse, die Krill heißen, aus dem Wasser filtern. Zu den Bartenwalen gehört der Blauwal. Er wird bis zu dreißig Meter lang und ist das größte Tier, das je auf der Erde gelebt hat. Allein sein Herz wiegt mehr als zwei erwachsene Menschen zusammen. Zahnwale jagen mit ihren Zähnen Fische und Tintenfische. Dazu gehören der Pottwal, der Orca und auch die Delfine. Viele Zahnwale orientieren sich mit Klicklauten. Das Echo verrät ihnen, wo sich Beute oder Hindernisse befinden. Buckelwale sind berühmt für ihre langen Gesänge, die man unter Wasser kilometerweit hören kann. Früher wurden Wale stark gejagt, und einige Arten waren fast ausgestorben. Heute sind die meisten geschützt. Gefahren drohen ihnen aber noch durch Fischernetze, Schiffslärm und Plastikmüll im Meer.' },
  { title: 'Freundschaft',
    text: 'Ein guter Freund oder eine gute Freundin hört zu, wenn man traurig ist. Gemeinsam kann man lachen, spielen und neue Dinge ausprobieren. Freunde müssen nicht immer dieselben Hobbys haben. Oft ist es gerade spannend, wenn jemand anders denkt und andere Ideen mitbringt. Wichtig ist, dass man sich aufeinander verlassen kann. Wer ein Geheimnis anvertraut bekommt, erzählt es nicht weiter. Manchmal streiten sich auch Freunde. Das ist ganz normal und kein Grund, die Freundschaft zu beenden. Hilfreich ist es, ruhig zu bleiben und zu sagen, was einen stört, ohne den anderen zu beleidigen. Statt einen Vorwurf zu machen, sagt man besser, wie man sich fühlt, zum Beispiel: Ich fühle mich ausgeschlossen, wenn ihr ohne mich spielt. Danach hört man sich die Sicht des anderen an. Oft stellt sich heraus, dass es nur ein Missverständnis war. Wer einen Fehler gemacht hat, entschuldigt sich ehrlich. Nach einem Streit verträgt man sich wieder, und die Freundschaft kann sogar stärker werden. Freundschaft bedeutet auch, sich für andere einzusetzen. Wenn jemand in der Klasse geärgert oder ausgelacht wird, schauen gute Freunde nicht weg. Sie stellen sich dazu, holen Hilfe bei einer Lehrkraft oder fragen einfach, ob alles in Ordnung ist. Auch neue Kinder in der Klasse freuen sich, wenn jemand sie in der Pause anspricht. Eine Freundschaft ist wie eine Pflanze: Sie wächst, wenn man sie pflegt.' },
  { title: 'Der Schulgarten',
    text: 'Hinter unserer Schule gibt es einen kleinen Garten mit vier Beeten, einem Komposthaufen und einer Regentonne. Jede Gruppe aus unserer Klasse kümmert sich um ein eigenes Beet. Im Frühling lockern wir zuerst die Erde mit einer Grabegabel und entfernen das Unkraut. Dann säen wir Radieschen, Erbsen, Möhren und Sonnenblumen. Radieschen wachsen besonders schnell. Schon nach vier bis sechs Wochen können wir die ersten ernten. Möhren brauchen viel länger, dafür sind sie im Herbst groß und süß. In trockenen Wochen gießen wir die Pflanzen morgens mit Wasser aus der Regentonne. Regenwasser ist gut für die Pflanzen und spart Leitungswasser. Beim Umgraben finden wir viele Regenwürmer. Sie sind sehr nützlich, denn sie fressen abgestorbene Pflanzenteile und lockern den Boden mit ihren Gängen. So kommen Luft und Wasser besser an die Wurzeln. Auf den Komposthaufen werfen wir Laub, Rasenschnitt und Gemüsereste. Nach einigen Monaten ist daraus dunkle, krümelige Erde geworden, die wir wieder auf die Beete verteilen. Für die Insekten haben wir einen Streifen mit Wildblumen angelegt. Dort summen im Sommer Bienen, Hummeln und Schmetterlinge. Im Sommer werden die Sonnenblumen größer als wir. Im Herbst ernten wir Kürbisse und kochen daraus gemeinsam eine leckere Suppe für die ganze Klasse.' },
  { title: 'Sicher im Internet',
    text: 'Im Internet kann man viel lernen, spielen und mit anderen in Kontakt bleiben. Trotzdem sollte man vorsichtig sein, denn nicht jeder meint es dort gut. Persönliche Daten wie die eigene Adresse, die Telefonnummer oder den Namen der Schule gibt man nicht an Fremde weiter. Auch Fotos sollte man sich genau überlegen, bevor man sie hochlädt. Was einmal im Netz steht, lässt sich oft nicht mehr vollständig löschen, weil andere es kopieren können. Ein gutes Passwort ist lang und schwer zu erraten. Es sollte für jedes Konto ein anderes sein. Niemals verrät man sein Passwort, auch nicht der besten Freundin. Nicht alles, was im Internet steht, ist wahr. Manche Nachrichten sind erfunden, Bilder können bearbeitet sein, und Videos werden manchmal aus dem Zusammenhang gerissen. Deshalb vergleicht man am besten mehrere Quellen und fragt sich, wer eine Information veröffentlicht hat. Vorsicht ist auch bei Gewinnspielen und Nachrichten geboten, die zu schön klingen, um wahr zu sein. Dahinter stecken oft Betrüger, die an Daten oder Geld kommen wollen. In Chats und Spielen kann es passieren, dass jemand gemein wird oder Dinge schreibt, die einem Angst machen. Dann sollte man nicht antworten, einen Screenshot machen, die Person blockieren und sich einem Erwachsenen anvertrauen. Wer sich unsicher ist, fragt lieber einmal mehr nach.' },
  { title: 'Ein Ausflug in den Zoo',
    text: 'Am Wandertag fahren wir mit der Bahn in den Zoo. Am Eingang bekommt jede Gruppe einen Plan mit Aufgaben, die wir unterwegs lösen sollen. Zuerst besuchen wir die Elefanten, die gerade von einer Tierpflegerin gebadet werden. Ein Elefant trinkt an einem Tag viele Eimer Wasser, und mit seinem Rüssel kann er riechen, greifen und sich sogar duschen. Der Rüssel ist aus Nase und Oberlippe zusammengewachsen. Bei den Pinguinen ist gerade Fütterungszeit. Die Pfleger werfen ihnen frische Fische zu, und die Vögel schwimmen blitzschnell durch das Becken. Pinguine können nicht fliegen, dafür sind sie hervorragende Schwimmer. In freier Natur leben sie fast nur auf der Südhalbkugel, also nicht am Nordpol, wie viele denken. Im Affenhaus schauen uns die Orang-Utans neugierig an. Orang-Utan bedeutet übersetzt Waldmensch. Sie leben in den Regenwäldern von Borneo und Sumatra und sind stark bedroht, weil dort viel Wald abgeholzt wird. Ein Zoo hat heute mehrere Aufgaben. Er soll Menschen über Tiere informieren, bedrohte Arten züchten und Forschung ermöglichen. Viele Zoos unterstützen auch Schutzprojekte in den Heimatländern der Tiere. Mittags machen wir auf dem Spielplatz Picknick. Am Nachmittag vergleichen wir unsere Antworten. Unsere Gruppe hat alle Fragen richtig und gewinnt einen kleinen Preis. Auf der Heimfahrt erzählen alle von ihrem Lieblingstier.' },
  { title: 'Wie ein Gewitter entsteht',
    text: 'An heißen Sommertagen erwärmt die Sonne den Boden und die Luft darüber. Warme, feuchte Luft ist leichter als kalte und steigt schnell nach oben. In großer Höhe ist es kalt, und der Wasserdampf wird zu winzigen Wassertröpfchen. So entstehen erst kleine Quellwolken, die immer weiter in die Höhe wachsen. Eine Gewitterwolke kann über zehn Kilometer hoch werden. Oben ist sie so kalt, dass sich Eiskristalle und kleine Hagelkörner bilden. In der Wolke gibt es starke Auf- und Abwinde. Die Eisteilchen stoßen ständig zusammen und laden sich dabei elektrisch auf. Oben sammeln sich vor allem positive, unten vor allem negative Ladungen. Wird der Unterschied zu groß, gleicht er sich mit einem Blitz aus. Ein Blitz erhitzt die Luft für einen kurzen Moment auf etwa 30.000 Grad Celsius. Das ist heißer als die Oberfläche der Sonne. Die Luft dehnt sich dabei explosionsartig aus, und wir hören den Donner. Weil Licht viel schneller ist als Schall, sehen wir den Blitz zuerst. Zählt man die Sekunden bis zum Donner und teilt sie durch drei, weiß man ungefähr, wie viele Kilometer das Gewitter entfernt ist. Bei Gewitter sollte man nicht auf freiem Feld stehen, nicht unter einzelnen Bäumen Schutz suchen und schnell aus dem Wasser gehen. Sicher ist man in Gebäuden und auch in einem Auto mit Metalldach.' },
  { title: 'Ritter im Mittelalter',
    text: 'Das Mittelalter dauerte ungefähr von 500 bis 1500 nach Christus, also etwa tausend Jahre. In dieser Zeit lebten in Europa Ritter. Ein Junge, der Ritter werden wollte, kam oft schon mit sieben Jahren als Page auf eine fremde Burg. Dort diente er dem Burgherrn und der Burgherrin, lernte gute Manieren, Reiten und manchmal auch Lesen. Mit etwa vierzehn Jahren wurde er Knappe. Nun begleitete er einen Ritter, pflegte dessen Pferd und Waffen und übte jeden Tag den Kampf mit Schwert und Lanze. Mit ungefähr einundzwanzig Jahren konnte er selbst zum Ritter ernannt werden. Ein Ritter sollte tapfer, treu und hilfsbereit sein, vor allem gegenüber Schwachen. Die Rüstung war schwer. Zuerst trugen Ritter Kettenhemden aus tausenden kleinen Eisenringen. Später kamen Plattenrüstungen dazu, die den ganzen Körper bedeckten. Auf dem Schild war oft ein Wappen zu sehen, an dem man den Ritter erkennen konnte, auch wenn sein Gesicht unter dem Helm verborgen war. Bei Turnieren zeigten die Ritter ihr Können vor vielen Zuschauern. Das Leben auf einer Burg war aber nicht so gemütlich, wie man denkt. Im Winter war es kalt und zugig, und es gab kein fließendes Wasser. Mit der Erfindung von Feuerwaffen und dem Wachsen der Städte verloren die Ritter langsam an Bedeutung.' },
  { title: 'Der tropische Regenwald',
    text: 'Der tropische Regenwald wächst in der Nähe des Äquators, zum Beispiel in Südamerika, Afrika und Südostasien. Der größte ist der Regenwald am Amazonas. Dort ist es das ganze Jahr über warm, und es regnet fast jeden Tag. Jahreszeiten wie bei uns gibt es nicht. Der Wald ist in mehrere Stockwerke aufgebaut. Ganz oben ragen einzelne Urwaldriesen heraus, die über fünfzig Meter hoch werden können. Darunter bilden die Baumkronen ein dichtes Dach, in dem Affen, Faultiere, Papageien und unzählige Insekten leben. In der Mitte wachsen kleinere Bäume, Lianen und Pflanzen, die auf anderen Bäumen sitzen. Auf dem Boden ist es dunkel, weil nur wenig Sonnenlicht durch das Blätterdach dringt. Obwohl die Regenwälder nur einen kleinen Teil der Erde bedecken, leben dort nach Schätzungen mehr als die Hälfte aller Tier- und Pflanzenarten. Viele davon sind noch gar nicht entdeckt. Einige Pflanzen aus dem Regenwald werden für Medikamente genutzt. Außerdem speichern die Bäume große Mengen Kohlenstoff und sind deshalb wichtig für unser Klima. Leider werden jedes Jahr große Flächen abgeholzt oder abgebrannt, um Weiden für Rinder, Felder für Soja oder Plantagen für Palmöl anzulegen. Wir können helfen, indem wir weniger Papier verschwenden und auf Produkte mit Siegeln für nachhaltigen Anbau achten.' },
  { title: 'Die Olympischen Spiele',
    text: 'Die ersten Olympischen Spiele, von denen wir wissen, fanden vor fast dreitausend Jahren in Griechenland statt. Als Beginn gilt das Jahr 776 vor Christus. Die Spiele wurden in Olympia zu Ehren des Gottes Zeus gefeiert und alle vier Jahre wiederholt. Damals gab es nur wenige Wettkämpfe, zum Beispiel einen Wettlauf über eine Strecke von etwa 190 Metern, die Stadion hieß. Später kamen Ringen, Weitsprung, Diskus- und Speerwurf sowie Wagenrennen dazu. Mitmachen durften nur freie griechische Männer. Die Sieger bekamen keine Medaille, sondern einen Kranz aus Zweigen des Olivenbaums und wurden in ihrer Heimat wie Helden gefeiert. Während der Spiele sollte in Griechenland Frieden herrschen. Nach über tausend Jahren wurden die antiken Spiele beendet. Erst im Jahr 1896 fanden in Athen wieder Olympische Spiele statt. Der Franzose Pierre de Coubertin hatte sich dafür eingesetzt. Seit 1924 gibt es auch Winterspiele mit Sportarten wie Skifahren und Eiskunstlauf. Heute treten Sportlerinnen und Sportler aus über zweihundert Ländern an. Das Symbol der Spiele sind fünf ineinander verschlungene Ringe in Blau, Gelb, Schwarz, Grün und Rot. Sie stehen für die Verbindung der Kontinente. Vor jeden Spielen wird in Olympia das olympische Feuer mit einem Hohlspiegel und Sonnenlicht entzündet und mit einer Fackel bis ins Stadion getragen.' },
  { title: 'Vom Korn zum Brot',
    text: 'Brot gehört in Deutschland zu den wichtigsten Lebensmitteln, und es gibt hier über tausend verschiedene Brotsorten. Doch bis ein Brot im Regal liegt, ist es ein weiter Weg. Im Herbst säen die Bauern Winterweizen oder Roggen auf ihren Feldern. Die kleinen Pflanzen keimen noch vor dem Winter und überstehen die Kälte. Im Frühling wachsen sie schnell in die Höhe. An der Spitze jedes Halms bildet sich eine Ähre mit vielen Körnern. Im Sommer, meistens im Juli oder August, ist das Getreide reif und goldgelb. Dann fährt ein Mähdrescher über das Feld. Er schneidet die Halme ab und trennt die Körner von Stroh und Spreu. Das Stroh wird zu Ballen gepresst und zum Beispiel als Einstreu für Tiere genutzt. Die Körner bringt man zur Mühle. Dort werden sie zwischen Walzen zu Mehl gemahlen. Für helles Mehl wird nur das Innere des Korns verwendet. Vollkornmehl enthält dagegen das ganze Korn mit der Schale und hat deshalb mehr Ballaststoffe und Vitamine. Beim Bäcker wird aus Mehl, Wasser, Salz und Hefe oder Sauerteig ein Teig geknetet. Die Hefe bildet beim Gehen ein Gas, das den Teig locker macht und viele kleine Löcher erzeugt. Für Roggenbrot verwendet man meistens Sauerteig. Nach dem Formen kommt der Teig in den heißen Ofen. Nach etwa einer Stunde duftet das frische Brot in der ganzen Backstube.' },
  // v15: Texte rund um Computer und EDV (zum Mitlernen)
  { title: 'Wie ein Computer arbeitet', edv: true,
    text: 'Jeder Computer arbeitet nach dem gleichen einfachen Prinzip, das man EVA nennt: Eingabe, Verarbeitung, Ausgabe. Bei der Eingabe gelangen Daten in den Computer, zum Beispiel über die Tastatur, die Maus, ein Mikrofon oder eine Kamera. Bei der Verarbeitung rechnet der Computer mit diesen Daten. Bei der Ausgabe zeigt er das Ergebnis, etwa auf dem Bildschirm, über die Lautsprecher oder mit einem Drucker. Das wichtigste Bauteil für die Verarbeitung ist der Prozessor, abgekürzt CPU. Er führt pro Sekunde Milliarden einfacher Rechenschritte aus und wird deshalb oft das Gehirn des Computers genannt. Damit der Prozessor schnell arbeiten kann, braucht er den Arbeitsspeicher, auch RAM genannt. Darin liegen alle Programme und Daten, die gerade benutzt werden. Der Arbeitsspeicher ist sehr schnell, vergisst aber alles, sobald der Strom ausgeschaltet wird. Für das dauerhafte Speichern gibt es deshalb Massenspeicher wie eine SSD oder eine Festplatte. Dort bleiben Fotos, Texte und Programme auch ohne Strom erhalten. Eine SSD arbeitet ohne bewegliche Teile und ist viel schneller als eine klassische Festplatte. Alle Bauteile stecken auf einer großen Platine, dem Mainboard, das sie miteinander verbindet. Die Grafikkarte berechnet die Bilder für den Bildschirm, und das Netzteil versorgt alles mit Strom. Auch ein Smartphone ist im Grunde ein kleiner Computer mit genau diesen Bauteilen.' },
  { title: 'Bits und Bytes', edv: true,
    text: 'Computer können nur zwei Zustände unterscheiden: Strom an oder Strom aus. Diese beiden Zustände schreibt man als 1 und 0. Eine einzelne solche Stelle nennt man Bit. Das Wort kommt aus dem Englischen und steht für binary digit, also zweiwertige Ziffer. Mit einem Bit lassen sich nur zwei Dinge darstellen, zum Beispiel ja oder nein. Nimmt man mehrere Bits zusammen, wächst die Zahl der Möglichkeiten schnell. Mit zwei Bits gibt es vier Kombinationen, mit drei Bits schon acht. Acht Bits bilden zusammen ein Byte. Ein Byte kann 256 verschiedene Werte annehmen, nämlich alle Zahlen von 0 bis 255. Das reicht, um jedem Buchstaben, jeder Ziffer und jedem Satzzeichen eine eigene Nummer zu geben. Der Buchstabe A hat zum Beispiel die Nummer 65. Ein einfacher Text braucht also ungefähr ein Byte pro Zeichen. Für Umlaute wie ä, ö und ü oder für Emojis braucht der heute übliche Zeichensatz Unicode meist zwei bis vier Bytes. Weil Dateien schnell groß werden, gibt es größere Einheiten. Ein Kilobyte sind 1000 Byte, ein Megabyte eine Million Byte und ein Gigabyte eine Milliarde Byte. Manche Programme rechnen stattdessen mit 1024 als Schritt, deshalb weichen die angezeigten Größen manchmal etwas voneinander ab. Eine Seite reiner Text hat nur wenige Kilobyte. Ein Handyfoto hat dagegen oft einige Megabyte, und ein Film kann mehrere Gigabyte groß sein.' },
  { title: 'Die Geschichte des Computers', edv: true,
    text: 'Schon vor tausenden Jahren benutzten Menschen Hilfsmittel zum Rechnen, zum Beispiel den Abakus, ein Rechenbrett mit verschiebbaren Kugeln. Im 17. Jahrhundert bauten Erfinder wie Wilhelm Schickard und Gottfried Wilhelm Leibniz die ersten mechanischen Rechenmaschinen mit Zahnrädern. Leibniz beschäftigte sich auch mit dem Zweiersystem aus 0 und 1, das heute jeder Computer verwendet. Den ersten funktionsfähigen, frei programmierbaren Rechner der Welt stellte Konrad Zuse im Jahr 1941 in Berlin fertig. Seine Z3 arbeitete mit elektrischen Schaltern, die man Relais nennt. In den USA ging einige Jahre später der Großrechner ENIAC in Betrieb. Er füllte einen ganzen Raum, wog etwa 27 Tonnen und enthielt rund 18.000 Elektronenröhren, die viel Strom verbrauchten und oft ausfielen. Eine große Wende brachte der Transistor, der 1947 erfunden wurde. Er ist viel kleiner, schneller und zuverlässiger als eine Röhre. Später gelang es, viele Transistoren zusammen auf einem winzigen Chip aus Silizium unterzubringen. Ab den 1970er und 1980er Jahren wurden Computer so klein und günstig, dass sie als Personal Computer, kurz PC, in Büros und Wohnzimmer einzogen. In den 1990er Jahren verbreitete sich das Internet. Heute steckt in einem einzigen Smartphone ein Chip mit Milliarden Transistoren. Es rechnet millionenfach schneller als die Computer, mit denen Menschen 1969 zum Mond geflogen sind.' },
  { title: 'Wie das Internet funktioniert', edv: true,
    text: 'Das Internet ist ein riesiges Netz aus Millionen von Computern, die weltweit miteinander verbunden sind. Wenn du eine Internetseite aufrufst, schickt dein Gerät eine Anfrage an einen Server, also einen Computer, auf dem die Seite gespeichert ist. Die Daten werden dabei nicht am Stück verschickt, sondern in viele kleine Datenpakete zerlegt. Jedes Paket bekommt die Adresse des Absenders und des Empfängers mit auf den Weg. Diese Adressen heißen IP-Adressen und bestehen aus Zahlen. Unterwegs leiten spezielle Geräte, die Router, die Pakete von Netz zu Netz weiter. Dabei können verschiedene Pakete sogar unterschiedliche Wege nehmen. Am Ziel werden sie wieder in der richtigen Reihenfolge zusammengesetzt. Fehlt ein Paket, wird es einfach noch einmal angefordert. Weil sich niemand lange Zahlenreihen merken möchte, gibt es das Domain Name System, kurz DNS. Es funktioniert wie ein Telefonbuch und übersetzt einen Namen wie beispiel.de in die passende IP-Adresse. Zu Hause verbindet dich meistens ein WLAN-Router per Funk mit dem Internet. Von dort laufen die Daten über Kupfer- oder Glasfaserkabel weiter. Über große Entfernungen und zwischen den Kontinenten reisen die meisten Daten nicht über Satelliten, sondern durch Kabel, die auf dem Meeresboden liegen. In Glasfasern werden die Daten als Lichtsignale übertragen. Deshalb dauert der Weg um die halbe Welt oft nur Bruchteile einer Sekunde.' },
  { title: 'Starke Passwörter', edv: true,
    text: 'Ein Passwort schützt deine Konten vor fremden Zugriffen, ähnlich wie ein Schlüssel deine Haustür. Ist das Passwort zu einfach, können Angreifer es mit Programmen erraten, die in kurzer Zeit Millionen Möglichkeiten ausprobieren. Besonders unsicher sind Wörter aus dem Wörterbuch, Namen von Haustieren, Geburtstage und Folgen wie 123456 oder qwertz. Ein starkes Passwort ist vor allem lang. Es sollte mindestens zwölf Zeichen haben und Groß- und Kleinbuchstaben, Ziffern und Sonderzeichen enthalten. Leicht merken kann man sich eine Passphrase aus mehreren zufälligen Wörtern, zum Beispiel Tomate Wolke Fahrrad Gitarre, am besten noch mit einer Zahl dazwischen. Eine andere Methode ist ein Merksatz. Aus dem Satz Mein Hund Bello frisst jeden Morgen 2 Würstchen wird mit den Anfangsbuchstaben MHBfjM2W. Ganz wichtig ist, für jedes Konto ein eigenes Passwort zu verwenden. Wird ein Dienst gehackt, probieren Betrüger die gestohlenen Passwörter nämlich auch bei anderen Diensten aus. Damit man sich nicht alle Passwörter merken muss, gibt es Passwortmanager. Sie speichern alle Zugangsdaten verschlüsselt und sind selbst mit einem einzigen, sehr starken Hauptpasswort geschützt. Zusätzliche Sicherheit bietet die Zwei-Faktor-Anmeldung. Dabei braucht man außer dem Passwort noch einen zweiten Nachweis, zum Beispiel einen Code auf dem Handy. Und natürlich gilt: Ein Passwort verrät man niemandem.' },
  { title: 'Phishing erkennen', edv: true,
    text: 'Beim Phishing versuchen Betrüger, an deine Passwörter, Kontodaten oder andere persönliche Informationen zu kommen. Das Wort ist eine Anspielung auf das englische Wort für Angeln: Die Täter werfen einen Köder aus und hoffen, dass jemand anbeißt. Meist kommt der Köder als E-Mail, SMS oder Chatnachricht. Sie sieht aus, als stamme sie von einer Bank, einem Paketdienst, einem Onlineshop oder einem Spiel. Darin steht zum Beispiel, dass dein Konto gesperrt wird oder dass ein Paket nicht zugestellt werden konnte. Du sollst schnell auf einen Link klicken und dich anmelden. Der Link führt aber auf eine gefälschte Seite, die dem Original täuschend ähnlich sieht. Wer dort seine Daten eingibt, schickt sie direkt an die Betrüger. Es gibt einige Warnzeichen. Phishing-Nachrichten machen oft Druck und drohen mit Folgen, wenn man nicht sofort handelt. Häufig fehlt eine persönliche Anrede, oder es gibt Rechtschreibfehler. Die Absenderadresse sieht auf den zweiten Blick merkwürdig aus. Fährt man am Computer mit der Maus über einen Link, ohne zu klicken, sieht man, wohin er wirklich führt. Seriöse Firmen fragen niemals per E-Mail nach Passwörtern oder Geheimzahlen. Im Zweifel öffnest du die Seite des Anbieters selbst über den Browser oder fragst bei der Firma nach. Anhänge von unbekannten Absendern öffnest du nicht, denn sie können Schadsoftware enthalten. Verdächtige Nachrichten löschst du am besten einfach.' },
  { title: 'E-Mails richtig schreiben', edv: true,
    text: 'In Schule, Ausbildung und Beruf schreibt man viele E-Mails. Eine gute E-Mail ist kurz, klar und höflich. Das beginnt schon beim Betreff. Er sollte in wenigen Worten sagen, worum es geht, zum Beispiel Frage zur Hausaufgabe in Mathe. So erkennt die Person sofort, ob die Nachricht wichtig ist, und findet sie später leichter wieder. In das Feld An kommt die Person, an die sich die Nachricht richtet. Im Feld CC, das für Kopie steht, stehen Personen, die nur informiert werden sollen. Alle Empfänger sehen, wer eine Kopie bekommen hat. Bei BCC, der Blindkopie, bleiben die Adressen für die anderen unsichtbar. Das ist sinnvoll, wenn man eine Nachricht an viele Menschen schickt, die sich nicht kennen. Eine E-Mail an eine Lehrkraft oder eine Firma beginnt mit einer Anrede wie Sehr geehrte Frau Becker. Danach folgt der eigentliche Text in ganzen Sätzen, mit Absätzen und ohne Abkürzungen aus dem Chat. Wer nur in Großbuchstaben schreibt, wirkt so, als würde er schreien. Am Ende stehen ein Gruß wie Mit freundlichen Grüßen und der eigene Name. Wenn du eine Datei mitschicken möchtest, fügst du sie als Anhang hinzu und erwähnst sie im Text. Große Dateien verkleinert man vorher oder teilt sie über einen Link. Bevor du auf Senden klickst, liest du alles noch einmal in Ruhe durch. Eine verschickte E-Mail lässt sich nämlich nicht zurückholen.' },
  { title: 'Die Tastatur und das Zehnfingersystem', edv: true,
    text: 'Die Anordnung der Buchstaben auf unserer Tastatur ist über hundertfünfzig Jahre alt. Sie stammt von den ersten Schreibmaschinen. In den 1870er Jahren entwickelte der Amerikaner Christopher Latham Sholes eine Maschine, deren obere Buchstabenreihe mit Q, W, E, R, T und Y begann. Eine verbreitete Erklärung lautet, dass häufige Buchstabenpaare auseinander gelegt wurden, damit sich die Typenhebel beim schnellen Schreiben nicht verhaken. In Deutschland, Österreich und der Schweiz benutzen wir die QWERTZ-Tastatur. Hier sind Z und Y vertauscht, weil das Z in der deutschen Sprache viel häufiger vorkommt. Außerdem gibt es eigene Tasten für ä, ö, ü und ß. Beim Zehnfingersystem hat jeder Finger seine festen Tasten. In der Grundstellung liegen die linken Finger auf A, S, D und F, die rechten auf J, K, L und Ö. Die Daumen ruhen auf der Leertaste. Auf den Tasten F und J sind kleine Erhebungen. So findet man die Grundstellung, ohne hinzuschauen. Von dort aus greifen die Finger nach oben und unten und kehren immer wieder zurück. Wer blind tippt, schaut auf den Bildschirm statt auf die Tasten. Dadurch bemerkt man Fehler sofort und wird mit etwas Übung viel schneller als mit zwei Fingern. Gute Schreibkräfte schaffen über 300 Anschläge pro Minute. Das Wichtigste beim Lernen ist aber nicht das Tempo, sondern die Genauigkeit. Die Geschwindigkeit kommt dann fast von allein.' },
  { title: 'Dateien und Ordner', edv: true,
    text: 'Auf einem Computer werden alle Informationen in Dateien gespeichert. Ein Aufsatz, ein Foto, ein Lied und ein Programm sind jeweils Dateien. Jede Datei hat einen Namen und meist eine Endung nach einem Punkt. Die Endung verrät, um welche Art von Datei es sich handelt und mit welchem Programm man sie öffnen kann. Die Endung docx steht für ein Textdokument, xlsx für eine Tabelle, pdf für ein Dokument, das überall gleich aussieht, jpg und png für Bilder und mp3 für Musik. Damit man seine Dateien wiederfindet, ordnet man sie in Ordnern. Ordner können weitere Unterordner enthalten, so entsteht eine Baumstruktur. Für die Schule bietet sich zum Beispiel ein Ordner pro Fach an, darin Unterordner für einzelne Themen oder Schuljahre. Auch ein guter Dateiname spart viel Zeit beim Suchen. Er sollte kurz sagen, was in der Datei steckt. Statt Dokument1 schreibt man besser Referat Bienen Klasse 7. Wer Dateien mit Datum versieht, stellt es am besten an den Anfang und schreibt Jahr, Monat und Tag, zum Beispiel 2025-03-14. Dann sortiert der Computer die Dateien automatisch in der richtigen zeitlichen Reihenfolge. Sonderzeichen wie Schrägstriche, Doppelpunkte oder Fragezeichen sind in Dateinamen nicht erlaubt oder machen Probleme. Gelöschte Dateien landen zunächst im Papierkorb und können von dort zurückgeholt werden, solange er nicht geleert wurde. Wichtige Dateien sollte man außerdem regelmäßig sichern.' },
  { title: 'Datensicherung', edv: true,
    text: 'Stell dir vor, dein Laptop fällt herunter, wird gestohlen oder startet plötzlich nicht mehr. Ohne Sicherung wären alle Fotos, Referate und Notizen für immer verloren. Deshalb ist eine Datensicherung, auf Englisch Backup, so wichtig. Dabei kopiert man wichtige Dateien regelmäßig auf einen anderen Speicher. Festplatten und SSDs halten nicht ewig und können ohne Vorwarnung kaputtgehen. Auch Viren können Daten zerstören. Eine besonders gemeine Art von Schadsoftware verschlüsselt alle Dateien und verlangt dann Geld für die Freigabe. Wer eine aktuelle Sicherung hat, kann solchen Erpressern gelassen begegnen. Fachleute empfehlen die sogenannte 3-2-1-Regel. Man hat von wichtigen Daten mindestens drei Kopien. Diese liegen auf mindestens zwei verschiedenen Speichermedien, zum Beispiel auf dem Computer und einer externen Festplatte. Und mindestens eine Kopie wird an einem anderen Ort aufbewahrt, etwa bei den Großeltern oder verschlüsselt in einem Cloudspeicher im Internet. So überstehen die Daten sogar einen Brand oder einen Wasserschaden. Viele Betriebssysteme können Sicherungen automatisch anlegen, man muss die Funktion nur einschalten. Die externe Festplatte sollte nach dem Sichern wieder abgesteckt werden, damit Schadsoftware sie nicht erreicht. Ab und zu prüft man außerdem, ob sich die gesicherten Dateien wirklich wiederherstellen lassen. Ein Backup, das im Ernstfall nicht funktioniert, hilft nämlich niemandem.' },
  { title: 'Künstliche Intelligenz', edv: true,
    text: 'Künstliche Intelligenz, kurz KI, ist ein Bereich der Informatik. Gemeint sind Computerprogramme, die Aufgaben lösen, für die Menschen normalerweise nachdenken müssen. Dazu gehören das Erkennen von Bildern und Sprache, das Übersetzen von Texten oder das Schreiben von Antworten in einem Chat. Viele heutige KI-Systeme werden nicht Schritt für Schritt programmiert, sondern lernen aus Beispielen. Man nennt das maschinelles Lernen. Will man einer KI beibringen, Katzen auf Fotos zu erkennen, zeigt man ihr sehr viele Bilder mit und ohne Katzen. Das Programm sucht dabei selbst nach Mustern, etwa nach spitzen Ohren und Schnurrhaaren. Je mehr gute Beispiele es bekommt, desto besser wird es. Sprachmodelle, die in Chatprogrammen stecken, haben aus riesigen Mengen Text gelernt, welche Wörter gut aufeinander folgen. Dadurch können sie erstaunlich flüssige Texte schreiben. Sie verstehen die Welt aber nicht so wie ein Mensch und machen Fehler. Manchmal erfinden sie Tatsachen, Quellen oder Zahlen, die überzeugend klingen, aber falsch sind. Deshalb sollte man wichtige Angaben immer mit anderen Quellen überprüfen. KI kann auch Bilder, Stimmen und Videos erzeugen, die echt aussehen. Darum ist es wichtig, kritisch zu bleiben. Persönliche Daten oder Fotos von anderen gibt man in solche Programme besser nicht ein. Richtig eingesetzt ist KI ein nützliches Werkzeug, das Menschen bei vielen Aufgaben unterstützen kann.' },
  { title: 'Gesund am Computer arbeiten', edv: true,
    text: 'Wer viel am Computer sitzt, sollte auf eine gesunde Haltung achten. Sonst drohen Verspannungen, Rückenschmerzen und müde Augen. Man nennt die Wissenschaft von der passenden Gestaltung des Arbeitsplatzes Ergonomie. Der Stuhl wird so eingestellt, dass beide Füße flach auf dem Boden stehen und die Knie etwa einen rechten Winkel bilden. Der Rücken lehnt an der Lehne, die Schultern bleiben locker. Die Unterarme liegen ungefähr waagerecht, und die Hände sind beim Tippen in einer Linie mit den Unterarmen, ohne stark abzuknicken. Der Bildschirm steht gerade vor dir, etwa eine Armlänge entfernt, also ungefähr fünfzig bis siebzig Zentimeter. Seine Oberkante sollte auf Augenhöhe oder etwas darunter liegen, damit man leicht nach unten blickt und den Kopf nicht in den Nacken legen muss. Fenster liegen am besten seitlich, damit nichts blendet oder sich im Bildschirm spiegelt. Auch die Augen brauchen Pausen. Eine bekannte Faustregel heißt 20-20-20: Alle zwanzig Minuten schaut man für etwa zwanzig Sekunden in die Ferne, ungefähr sechs Meter weit. Beim konzentrierten Arbeiten blinzelt man seltener, deshalb hilft bewusstes Blinzeln gegen trockene Augen. Mindestens einmal pro Stunde sollte man aufstehen, sich strecken und ein paar Schritte gehen. Ein Glas Wasser in der Nähe ist ebenfalls eine gute Idee. Mit dem Zehnfingersystem und richtiger Haltung bleibt das Tippen auch nach langer Zeit angenehm.' },
  { title: 'Meine Daten gehören mir', edv: true,
    text: 'Persönliche Daten sind alle Angaben, mit denen man einen Menschen erkennen kann. Dazu gehören der Name, die Adresse, das Geburtsdatum, die Telefonnummer, Fotos und auch der Standort des Handys. Viele Apps und Internetseiten sammeln solche Daten, um Werbung passend auszuwählen oder ihre Angebote zu verbessern. Damit dabei nicht alles erlaubt ist, gilt in der Europäischen Union seit dem 25. Mai 2018 die Datenschutz-Grundverordnung, kurz DSGVO. Sie legt fest, dass Firmen nur Daten sammeln dürfen, wenn es dafür einen guten Grund oder eine Einwilligung gibt. Jeder Mensch hat außerdem Rechte. Man darf zum Beispiel fragen, welche Daten über einen gespeichert sind, falsche Angaben berichtigen lassen und in vielen Fällen verlangen, dass Daten gelöscht werden. In Deutschland müssen Jugendliche bei vielen Onlinediensten mindestens sechzehn Jahre alt sein, um selbst in die Verarbeitung ihrer Daten einzuwilligen. Sonst müssen die Eltern zustimmen. Besonders vorsichtig sollte man mit Fotos sein. Jeder Mensch hat ein Recht am eigenen Bild. Bevor du ein Foto veröffentlichst, auf dem andere zu sehen sind, fragst du sie deshalb um Erlaubnis. Auch du selbst kannst viel tun. Prüfe in den Einstellungen von Apps, welche Berechtigungen sie haben, und schalte unnötige Freigaben wie den Standort aus. Überlege bei jedem Formular, ob eine Angabe wirklich nötig ist. Je weniger man von sich preisgibt, desto besser sind die eigenen Daten geschützt.' },
  { title: 'Rechnen mit Tabellen', edv: true,
    text: 'Eine Tabellenkalkulation ist ein Programm, mit dem man Zahlen in Tabellen ordnen und automatisch berechnen kann. Bekannte Programme sind zum Beispiel Microsoft Excel und LibreOffice Calc. Das Arbeitsblatt besteht aus Zeilen und Spalten. Die Spalten sind mit Buchstaben benannt, die Zeilen mit Zahlen. Dort, wo sich eine Spalte und eine Zeile kreuzen, liegt eine Zelle. Jede Zelle hat eine eindeutige Adresse, zum Beispiel A1 oder C7. In eine Zelle kann man Text, Zahlen oder Formeln schreiben. Eine Formel beginnt immer mit einem Gleichheitszeichen. Schreibt man in eine Zelle =A1+A2, rechnet das Programm die Werte der beiden Zellen zusammen. Statt Zahlen verwendet man also Zellbezüge. Der große Vorteil: Ändert sich eine Zahl, wird das Ergebnis sofort neu berechnet. Für häufige Aufgaben gibt es fertige Funktionen. In der deutschen Version addiert =SUMME(B2:B10) alle Zahlen von Zelle B2 bis B10. Mit =MITTELWERT erhält man den Durchschnitt, mit =MAX und =MIN den größten und den kleinsten Wert. So kann man zum Beispiel das Taschengeld eines Monats verwalten. In eine Spalte schreibt man die Ausgaben, in eine andere die Einnahmen, und unten zeigt eine Formel, wie viel Geld noch übrig ist. Aus den Zahlen lassen sich mit wenigen Klicks Diagramme erstellen, etwa ein Balken- oder Kreisdiagramm. Damit werden Ergebnisse auf einen Blick verständlich. Firmen nutzen Tabellen für Rechnungen, Lagerlisten und Pläne.' },
  { title: 'Schadsoftware und Viren', edv: true,
    text: 'Schadsoftware ist ein Sammelbegriff für Programme, die auf einem Gerät Schaden anrichten oder heimlich Daten stehlen. Oft spricht man einfach von Viren, obwohl es viele verschiedene Arten gibt. Ein Computervirus hängt sich an andere Dateien an und verbreitet sich, wenn diese geöffnet werden. Ein Wurm verbreitet sich sogar selbstständig über Netzwerke. Ein Trojaner tarnt sich als nützliches Programm, etwa als kostenloses Spiel, und öffnet im Hintergrund eine Hintertür für Angreifer. Spionageprogramme zeichnen auf, was man tippt, und können so Passwörter verraten. Besonders gefährlich ist Erpressungssoftware, die Dateien verschlüsselt und Geld für die Freigabe verlangt. Schadsoftware gelangt meistens durch Unachtsamkeit auf ein Gerät. Typische Wege sind Anhänge in E-Mails, Downloads von unseriösen Seiten oder unbekannte USB-Sticks. Zum Schutz helfen einige einfache Regeln. Das Betriebssystem und alle Programme sollten immer aktuell sein, denn Updates schließen bekannte Sicherheitslücken. Ein Virenschutzprogramm erkennt viele Schädlinge, bevor sie Schaden anrichten. Apps lädt man nur aus offiziellen Stores oder direkt von den Herstellern herunter. Man klickt nicht auf Links in seltsamen Nachrichten und öffnet keine unerwarteten Anhänge. Und falls doch einmal etwas passiert, rettet eine aktuelle Datensicherung die wichtigsten Dateien. Bei einem Verdacht trennt man das Gerät vom Internet und holt sich Hilfe.' }
];

// Freischaltung der Texte im Tempo-Test: Anzahl geschaffter Tempo-Tests.
// Die ersten sechs Texte sind sofort frei. Werte hier anpassbar.
// Seit Version 15 hat jeder Text mindestens 1200 Anschläge.
// Die EDV-Texte (ab Nr. 21): die ersten drei sind sofort frei, die anderen kommen nach und nach dazu.
const TEXT_UNLOCKS = [0, 0, 0, 0, 0, 0, 2, 4, 6, 8, 10, 12, 15, 18, 21, 25, 30, 35, 40, 50,
  0, 0, 7, 1, 3, 5, 0, 9, 11, 14, 17, 20, 23, 27, 31];
TEXTS.forEach((t, i) => {
  t.id = 't' + String(i + 1).padStart(2, '0');
  t.unlock = TEXT_UNLOCKS[i] !== undefined ? TEXT_UNLOCKS[i] : 50;
});

// Kurze Einzelsätze (für Lektionen)
const SENTENCES = TEXTS.flatMap(t => t.text.match(/[^.!?]+[.!?]/g).map(s => s.trim())).filter(s => s.length < 90 && s.length > 15 && !/[=()+]/.test(s));
// Ausschnitt aus einem langen Text: ganze Sätze bis höchstens max Zeichen
function textExcerpt(text, max = 420) {
  const sents = text.match(/[^.!?]+[.!?]/g) || [text];
  let out = '';
  for (const s of sents) { if (out && (out + s).length > max) break; out += s; }
  return out.trim();
}

const TIPS = [
  'Lege deine Zeigefinger auf <kbd>F</kbd> und <kbd>J</kbd> – dort fühlst du kleine Erhebungen.',
  'Schau beim Tippen auf den Bildschirm, nicht auf die Tasten. Das fühlt sich erst langsam an, macht dich aber schnell.',
  'Genauigkeit vor Tempo: Wer sauber tippt, wird von ganz allein schneller.',
  'Die Leertaste drückst du mit dem Daumen.',
  'Großbuchstaben: Die Umschalttaste drückst du immer mit dem kleinen Finger der anderen Hand.',
  'Kurze Pausen helfen: Lieber jeden Tag 10 Minuten als einmal pro Woche eine Stunde.',
  'Sitz gerade, die Unterarme liegen locker und die Finger sind leicht gebogen.',
  'Nach jedem Anschlag kehrt der Finger zurück in die Grundstellung.',
  'Unter „Erfolge“ siehst du, was du als Nächstes freischalten kannst.'
];

// Wörter, die nur aus erlaubten Zeichen bestehen.
// capitals = true: Wörter mit Großbuchstaben sind erlaubt, wenn ihr Kleinbuchstabe gewählt ist.
function wordsFor(chars, capitals) {
  // Mit Großbuchstaben: Wörter, die man groß schreibt, kommen nur richtig (groß) vor
  const big = capitals ? (wordsFor.big = wordsFor.big && wordsFor.n === WORDS.length ? wordsFor.big : (wordsFor.n = WORDS.length, new Set(WORDS.filter(w => w[0] !== w[0].toLowerCase()).map(w => w.toLowerCase())))) : null;
  return WORDS.filter(w => !(big && big.has(w)) && [...w].every(c => {
    if (chars.includes(c)) return true;
    return capitals && c !== c.toLowerCase() && chars.includes(c.toLowerCase());
  }));
}

// Zufälliges Zeichen aus der Auswahl, mit Großbuchstaben (falls gewünscht)
function randomChar(chars, capitals) {
  const c = randomItem([...chars]);
  if (capitals && c.toUpperCase() !== c && c !== 'ß' && Math.random() < 0.35) return c.toUpperCase();
  return c;
}

function randomItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------- Eigene Texte (in den Einstellungen eingetragen) ----------
// Werden im Browser gespeichert und sind immer freigeschaltet.
const CustomTexts = {
  list() { const l = Store.get('customTexts', []); return KEYBOARD === 'ch' ? l.map(t => Object.assign({}, t, { text: swiss(t.text) })) : l; },
  _raw() { return Store.get('customTexts', []); },
  // Zeichen, die man schwer tippen kann, in einfache umwandeln
  clean(t) {
    return Typeable.tidy(t).replace(/[„“”«»‟]/g, '"').replace(/[‚‘’‛‹›`´]/g, "'").replace(/[‐‑‒–—―−]/g, '-').replace(/…/g, '...').replace(/[•·]/g, '-')
      .replace(/\s+/g, ' ').trim();
  },
  MAX: 20000,   // längste erlaubte Länge eines eigenen Textes (auch in der Sicherungsdatei)
  add(title, text, source, tier) {
    const l = this._raw();
    const t = { id: 'c' + Date.now().toString(36), title: this.clean(title), text: this.clean(text), source: this.clean(source || ''), unlock: 0, custom: true };
    if (tier >= 1 && tier <= 4) t.tier = tier;      // sonst automatisch
    l.push(t);
    return Store.set('customTexts', l) !== false;
  },
  setTier(id, tier) {
    Store.set('customTexts', this._raw().map(t => {
      if (t.id !== id) return t;
      const c = Object.assign({}, t); if (tier >= 1 && tier <= 4) c.tier = tier; else delete c.tier;
      return c;
    }));
  },
  remove(id) { Store.set('customTexts', this._raw().filter(t => t.id !== id)); }
};
// ---------- Schwierigkeit der Texte ----------
// Punktzahl aus: Wortlänge, Anteil sehr langer Wörter, Großbuchstaben, Ziffern/Sonderzeichen,
// Umlaute/ß, seltene Buchstaben (q, x, y, c) und Satzlänge. Grenzen: an den 35 eingebauten Texten geeicht.
const TEXT_TIERS = ['', '🟢 leicht', '🟡 mittel', '🟠 schwer', '🔴 extrem schwer'];
const TEXT_TIER_LIMITS = [5.8, 6.9, 7.9];
function textScore(text) {
  const n = Math.max(1, text.length);
  const wl = text.split(/\s+/).map(w => w.replace(/[^A-Za-zÄÖÜäöüß]/g, '').length).filter(x => x);
  if (!wl.length) return 99;
  const cnt = re => (text.match(re) || []).length / n;
  const avgW = wl.reduce((a, b) => a + b, 0) / wl.length;
  const long = wl.filter(x => x >= 11).length / wl.length;
  const sents = Math.max(1, text.split(/[.!?]+\s/).filter(x => x.trim()).length);
  const sl = text.split(/\s+/).filter(Boolean).length / sents;
  return (avgW - 4.5) * 1.6 + long * 12 + cnt(/[A-ZÄÖÜ]/g) * 40 + cnt(/[^A-Za-zÄÖÜäöüß\s.,]/g) * 90 +
    cnt(/[äöüÄÖÜß]/g) * 30 + cnt(/[qxyQXYcC]/g) * 40 + Math.max(0, sl - 8) * 0.12;
}
function textTierAuto(text) {
  const s = textScore(text);
  return s < TEXT_TIER_LIMITS[0] ? 1 : s < TEXT_TIER_LIMITS[1] ? 2 : s < TEXT_TIER_LIMITS[2] ? 3 : 4;
}
// eigene Texte: selbst gewählte Stufe (1–4) oder automatisch
function textTier(t) { return (t.tier >= 1 && t.tier <= 4) ? t.tier : textTierAuto(t.text); }
TEXTS.forEach(t => { t.tier = textTierAuto(t.text); });
function allTexts() { return TEXTS.concat(CustomTexts.list().map(t => Object.assign({ unlock: 0, custom: true }, t))); }
