// =====================================================================
// v23: BÜCHER DER BIBLIOTHEK – kurze Sachtexte und ausgedachte Geschichten
// (je etwa 500 Wörter). Kategorie bestimmt Einband-Farbe und Bild.
// Alle Texte sind für TippFit geschrieben.
// =====================================================================
const LIBRARY_BOOKS = [
  { cat: 'space', title: 'Die Reise durch unser Sonnensystem', by: 'Prof. Stella Nova', art: 'planets', text: `Stell dir vor, du sitzt in einem Raumschiff und startest von der Erde aus zu einer Rundreise durch unser Sonnensystem. Im Zentrum steht die Sonne, ein riesiger Ball aus heißem Gas. Sie ist so groß, dass etwa 1,3 Millionen Erden in sie hineinpassen würden. In ihrem Inneren verschmelzen Wasserstoffkerne zu Helium, und dabei wird die Energie frei, die uns Licht und Wärme schenkt.

Unser erster Halt ist Merkur, der kleinste Planet und der Sonne am nächsten. Auf seiner Tagseite wird es über 400 Grad heiß, auf der Nachtseite fällt die Temperatur auf minus 170 Grad. Eine schützende Lufthülle hat er praktisch nicht. Weiter geht es zur Venus. Sie ist fast so groß wie die Erde, aber dort möchte niemand wohnen: Eine dicke Wolkendecke aus Kohlendioxid und Schwefelsäure hält die Hitze gefangen. Mit rund 470 Grad ist die Venus sogar heißer als Merkur.

Dann kommt unsere Erde, der einzige bekannte Ort mit Leben. Sie hat genau den richtigen Abstand zur Sonne, damit Wasser flüssig bleiben kann. Ihr Begleiter, der Mond, sorgt für Ebbe und Flut und stabilisiert die Neigung der Erdachse. Ohne ihn hätten wir wohl viel wildere Jahreszeiten.

Der vierte Planet ist der Mars, der rote Planet. Seine Farbe stammt von Eisenoxid, also Rost, im Staub. Auf dem Mars steht der Olympus Mons, der höchste bekannte Vulkan im Sonnensystem, fast dreimal so hoch wie der Mount Everest. Forschungsroboter haben Spuren gefunden, dass dort früher Wasser floss.

Hinter dem Mars liegt der Asteroidengürtel, eine Zone mit unzähligen Gesteinsbrocken. Danach beginnen die Riesen. Jupiter ist der größte Planet überhaupt. Er besteht hauptsächlich aus Gas und besitzt einen Sturm, den Großen Roten Fleck, der schon seit über 300 Jahren tobt und größer ist als die ganze Erde. Jupiter hat Dutzende Monde, darunter Europa, unter deren Eiskruste ein Ozean vermutet wird.

Saturn ist berühmt für seine prächtigen Ringe. Sie bestehen aus Milliarden Eis- und Gesteinsstücken, manche so klein wie Staubkörner, andere so groß wie Häuser. Saturn ist so leicht, dass er in einer riesigen Badewanne schwimmen würde, denn seine mittlere Dichte ist geringer als die von Wasser.

Weit draußen kreisen Uranus und Neptun, die Eisriesen. Uranus ist so stark gekippt, dass er quasi auf der Seite um die Sonne rollt. Neptun ist tiefblau und hat die schnellsten Winde im Sonnensystem, mit über 2000 Kilometern pro Stunde.

Noch weiter entfernt liegen Zwergplaneten wie Pluto und die eisige Kuipergürtel-Region. Licht von der Sonne braucht bis zu Pluto etwa fünfeinhalb Stunden, zur Erde nur gut acht Minuten. Wenn du also das nächste Mal in den Nachthimmel blickst, denk daran: Du schaust auf eine riesige, kreisende Familie, und wir wohnen mittendrin.` },

  { cat: 'space', title: 'Wie ein Stern lebt und stirbt', by: 'Dr. Orion Weber', art: 'star', text: `Sterne sehen am Nachthimmel aus, als wären sie für immer da. Doch auch Sterne werden geboren, leben sehr lange und sterben irgendwann. Ihr Leben beginnt in gewaltigen Wolken aus Gas und Staub, die man Nebel nennt. Ein bekanntes Beispiel ist der Orionnebel, den man in klaren Winternächten sogar mit einem Fernglas erkennen kann.

In einem solchen Nebel ziehen sich durch die Schwerkraft einzelne Bereiche zusammen. Je dichter das Gas wird, desto heißer wird es in seinem Kern. Erreicht die Temperatur etwa zehn Millionen Grad, beginnt die Kernfusion: Wasserstoff verschmilzt zu Helium. In diesem Moment ist ein Stern geboren. Der Druck der Strahlung von innen und die Schwerkraft, die nach innen zieht, halten sich nun die Waage.

Wie lange ein Stern lebt, hängt vor allem von seiner Masse ab. Das klingt zunächst seltsam, denn man könnte meinen, große Sterne hätten mehr Brennstoff und würden länger leben. Tatsächlich verbrauchen sie ihren Vorrat aber viel schneller. Ein Stern wie unsere Sonne leuchtet etwa zehn Milliarden Jahre lang. Ein Riesenstern mit der zwanzigfachen Sonnenmasse ist dagegen schon nach wenigen Millionen Jahren am Ende.

Ist der Wasserstoff im Kern aufgebraucht, verändert sich der Stern. Unsere Sonne wird sich in etwa fünf Milliarden Jahren zu einem Roten Riesen aufblähen. Ihre äußeren Schichten werden so weit wachsen, dass Merkur und Venus verschluckt werden. Danach stößt sie ihre Hülle sanft ab, und es entsteht ein farbenprächtiger planetarischer Nebel. Übrig bleibt ein Weißer Zwerg: ein heißer Rest, ungefähr so groß wie die Erde, aber unglaublich dicht. Ein Teelöffel seines Materials würde auf der Erde mehrere Tonnen wiegen.

Viel dramatischer endet das Leben der ganz großen Sterne. Wenn ihr Kern nichts mehr zum Verschmelzen hat, bricht er in Sekundenbruchteilen in sich zusammen. Die äußeren Schichten prallen zurück, und der Stern explodiert in einer Supernova. Für einige Wochen kann eine einzige Supernova heller leuchten als eine ganze Galaxie mit Milliarden Sternen.

Was nach einer Supernova übrig bleibt, ist entweder ein Neutronenstern oder ein Schwarzes Loch. Ein Neutronenstern hat etwa den Durchmesser einer Großstadt, enthält aber mehr Masse als die Sonne. Manche drehen sich hunderte Male pro Sekunde und senden dabei Strahlen aus wie ein Leuchtturm. Man nennt sie Pulsare. Ein Schwarzes Loch ist noch extremer: Seine Schwerkraft ist so stark, dass nicht einmal Licht entkommen kann.

Das Schönste an diesem Kreislauf ist, dass nichts verloren geht. Bei Supernovae werden Elemente wie Eisen, Gold und Kalzium ins All geschleudert. Aus diesem Staub entstehen neue Sterne, Planeten und am Ende auch Lebewesen. Das Eisen in deinem Blut und das Kalzium in deinen Knochen wurden also einst im Inneren eines Sterns erzeugt. Man kann mit Recht sagen: Wir alle bestehen aus Sternenstaub.` },

  { cat: 'space', title: 'Leben auf der Raumstation', by: 'Kommandantin Mira Lund', art: 'station', text: `In rund vierhundert Kilometern Höhe rast die Internationale Raumstation um die Erde. Sie ist ungefähr so groß wie ein Fußballfeld und umrundet unseren Planeten in etwa neunzig Minuten. Für die Menschen an Bord bedeutet das: Sie erleben jeden Tag sechzehn Sonnenaufgänge und sechzehn Sonnenuntergänge. Damit der Körper trotzdem weiß, wann Schlafenszeit ist, richtet sich die Mannschaft nach einer festen Uhrzeit.

Das Auffälligste am Leben im All ist die Schwerelosigkeit. Eigentlich ist die Schwerkraft dort oben gar nicht verschwunden. Die Station fällt nur ständig um die Erde herum, und alles darin fällt mit. Deshalb schweben die Astronautinnen und Astronauten. Wer schlafen möchte, zieht sich in einen kleinen Schlafsack, der an der Wand befestigt ist, damit man nachts nicht durch die Gänge treibt.

Auch das Essen ist eine Herausforderung. Krümel würden durch die Luft fliegen und könnten in Geräte oder Augen geraten. Darum gibt es Tortillas statt Brot. Getränke werden aus Beuteln mit Strohhalm getrunken. Salz und Pfeffer sind flüssig, denn als Pulver würden sie davonschweben. Viele Mahlzeiten sind getrocknet und werden mit heißem Wasser wieder genießbar gemacht. Ab und zu bringt ein Versorgungsflug frisches Obst mit, und das ist für alle an Bord ein kleines Fest.

Ohne Training würde der Körper im All schnell schwächer. Muskeln und Knochen werden nicht mehr belastet und bauen ab. Deshalb trainiert die Besatzung täglich etwa zwei Stunden auf einem Laufband mit Haltegurten, auf einem Fahrrad ohne Sattel und an einem besonderen Kraftgerät. Auch das Herz muss sich umstellen: Weil Blut nicht mehr nach unten sackt, sammelt sich mehr Flüssigkeit im Kopf. Viele bekommen in den ersten Tagen ein rundes Gesicht und eine verstopfte Nase.

Wasser ist an Bord kostbar. Ein ausgeklügeltes System sammelt fast jeden Tropfen: Feuchtigkeit aus der Atemluft, Schweiß und sogar Urin werden gereinigt und wieder zu Trinkwasser aufbereitet. Was zunächst eklig klingt, ist in Wahrheit sauberer als manches Leitungswasser auf der Erde.

Die Hauptaufgabe der Station ist die Forschung. Dort oben wachsen Pflanzen ohne Oben und Unten, Flammen brennen kugelrund, und Kristalle bilden sich viel gleichmäßiger als auf der Erde. Ärztinnen und Ärzte untersuchen, wie sich der menschliche Körper verändert, um eines Tages längere Reisen, etwa zum Mars, sicher zu machen.

Und dann gibt es noch den Blick aus der Kuppel, einem Fenster mit sieben Scheiben. Von dort sieht man Gewitter über Afrika, die grünen Schleier der Polarlichter und nachts die leuchtenden Städte. Viele, die dort oben waren, erzählen später dasselbe: Aus dem All sieht man keine Grenzen. Man sieht nur einen einzigen, zerbrechlichen blauen Planeten, auf den wir gemeinsam aufpassen müssen.` },

  { cat: 'history', title: 'Die Erfindung des Buchdrucks', by: 'Henrike Mainz', art: 'press', text: `Bevor Johannes Gutenberg im fünfzehnten Jahrhundert in Mainz seine Druckerpresse baute, war jedes Buch in Europa ein kleines Kunstwerk und ein großer Schatz. Mönche und Schreiber kopierten Texte mühsam mit der Hand. Für eine einzige Bibel brauchte ein geübter Schreiber oft mehr als ein Jahr. Bücher waren deshalb so teuer, dass nur Klöster, Fürsten und reiche Kaufleute sie besaßen. Manche wurden sogar mit Ketten an Lesepulten befestigt, damit niemand sie stehlen konnte.

Gutenbergs geniale Idee bestand aus mehreren Teilen. Zuerst entwickelte er bewegliche Lettern aus Metall. Jeder Buchstabe wurde einzeln gegossen, und zwar mit einem Handgießinstrument, mit dem man in kurzer Zeit viele gleiche Buchstaben herstellen konnte. Die Lettern ließen sich zu Wörtern, Zeilen und ganzen Seiten zusammensetzen und nach dem Druck wieder auseinandernehmen und neu verwenden.

Als Zweites brauchte er eine Farbe, die am Metall haftete und gleichmäßig auf Papier überging. Die damals übliche wasserhaltige Tinte perlte einfach ab. Gutenberg mischte deshalb eine ölhaltige Druckfarbe, ähnlich wie sie Maler verwendeten. Drittens baute er eine Presse, deren Vorbild die Weinpressen der Gegend waren. Mit einer großen Spindel wurde das Papier kräftig und gleichmäßig auf die eingefärbten Lettern gedrückt.

Um das Jahr 1455 war sein berühmtestes Werk fertig: die zweiundvierzigzeilige Bibel, benannt nach der Anzahl der Zeilen pro Spalte. Etwa einhundertachtzig Exemplare wurden gedruckt, einige auf Pergament, die meisten auf Papier. Heute existieren noch knapp fünfzig davon, und sie gehören zu den wertvollsten Büchern der Welt.

Die Erfindung verbreitete sich rasend schnell. Schon um das Jahr 1500 gab es in über zweihundert europäischen Städten Druckereien, und Millionen Bücher waren gedruckt worden. Bücher wurden günstiger, und immer mehr Menschen lernten lesen. Wissen, das vorher in wenigen Klöstern verschlossen war, gelangte nun in Schulen, Werkstätten und Wohnstuben.

Der Buchdruck veränderte die Welt auf vielen Ebenen. Gelehrte konnten ihre Entdeckungen schneller austauschen, was die Wissenschaft enorm beschleunigte. Flugblätter verbreiteten Neuigkeiten und Meinungen, und während der Reformation trugen gedruckte Schriften Martin Luthers Gedanken in kurzer Zeit durch ganz Deutschland. Auch die deutsche Sprache wurde dadurch einheitlicher, weil Drucker eine Schreibweise wählen mussten, die möglichst viele Menschen verstanden.

Gutenberg selbst wurde mit seiner Erfindung übrigens nicht reich. Er hatte sich viel Geld geliehen und verlor nach einem Rechtsstreit einen großen Teil seiner Werkstatt an seinen Geldgeber. Erst spät erhielt er eine Art Ehrenrente vom Erzbischof von Mainz.

Wenn du heute eine Taste drückst und ein Buchstabe auf dem Bildschirm erscheint, stehst du in einer langen Tradition. Von der Bleiletter über die Schreibmaschine bis zur Computertastatur ging es immer um dasselbe: Gedanken in Buchstaben festzuhalten und mit anderen zu teilen.` },

  { cat: 'history', title: 'Alltag im alten Rom', by: 'Marcus T. Lehmann', art: 'column', text: `Rom war vor etwa zweitausend Jahren die größte Stadt der Welt. Zur Zeit der Kaiser lebten dort vermutlich rund eine Million Menschen. Wer durch die Straßen ging, hörte ein Gewirr aus Sprachen, roch Garküchen und Gerberei und musste aufpassen, nicht von Lastenträgern angerempelt zu werden. Tagsüber waren Wagen in der Innenstadt meist verboten, deshalb rumpelten die Karren vor allem nachts über das Pflaster, und viele Römer beschwerten sich über den Lärm.

Die meisten Menschen wohnten in mehrstöckigen Mietshäusern, den sogenannten Insulae. Unten befanden sich Läden und Werkstätten, darüber Wohnungen. Je höher man wohnte, desto ärmer war man meistens, denn oben gab es kein fließendes Wasser, und bei einem Brand kam man schwer heraus. Wohlhabende Familien lebten dagegen in einer Domus, einem Stadthaus mit Innenhof, Wasserbecken und bemalten Wänden.

Ein typischer Tag begann früh. Mit dem ersten Licht standen die Menschen auf, aßen ein einfaches Frühstück aus Brot, Käse oder Oliven und gingen ihrer Arbeit nach. Viele Kinder besuchten eine Elementarschule, wo sie auf Wachstafeln mit einem Griffel schreiben und rechnen lernten. Der Lehrer war oft streng, und die Schule fand manchmal einfach unter einem Vordach am Marktplatz statt.

Am Nachmittag ging man in die Thermen. Diese öffentlichen Bäder waren viel mehr als ein Ort zum Waschen. Es gab ein Kaltwasserbecken, einen lauwarmen Raum und ein heißes Bad, beheizt durch eine Fußbodenheizung, die Hypokaustum hieß. Man traf Freunde, trieb Sport, ließ sich massieren oder las in der kleinen Bibliothek, die zu großen Thermen gehörte. Der Eintritt war sehr günstig, sodass fast alle Einwohner hingehen konnten.

Für Wasser sorgten Aquädukte, kilometerlange Leitungen mit leichtem Gefälle. Sie brachten frisches Quellwasser aus den Bergen in die Stadt, zu Brunnen, Bädern und den Häusern der Reichen. Manche dieser Bauwerke stehen noch heute und zeigen, wie gut die römischen Ingenieure rechnen konnten.

Zur Unterhaltung strömten die Menschen in den Circus Maximus, wo Wagenrennen stattfanden. Bis zu zweihunderttausend Zuschauer jubelten dort ihren Mannschaften zu, die nach Farben benannt waren: Rot, Weiß, Blau und Grün. Fans stritten sich über ihre Lieblingsfahrer fast so leidenschaftlich wie heute über Fußballvereine. Im Kolosseum fanden dagegen die Spiele der Gladiatoren statt, die für uns heute grausam wirken.

Am Abend gab es die Hauptmahlzeit, die Cena. Arme Leute aßen einen Getreidebrei mit Gemüse. Bei Reichen lag man auf Speisesofas und genoss viele Gänge, gewürzt mit Garum, einer kräftigen Fischsauce. Viele unserer Wörter stammen übrigens aus dem Latein der Römer, zum Beispiel Mauer von murus, Fenster von fenestra und Straße von strata. So lebt ein Stück des alten Roms in unserer Sprache bis heute weiter.` },

  { cat: 'history', title: 'Die ersten Flugpioniere', by: 'Lilli Wind', art: 'plane', text: `Schon seit Jahrtausenden träumen Menschen vom Fliegen. In alten Sagen bastelt sich Ikarus Flügel aus Federn und Wachs, kommt der Sonne zu nahe und stürzt ins Meer. Der Künstler und Erfinder Leonardo da Vinci zeichnete um das Jahr 1500 Flugmaschinen mit schlagenden Flügeln, die allerdings nie abhoben. Bis aus dem Traum Wirklichkeit wurde, sollten noch Jahrhunderte vergehen.

Im Jahr 1783 stiegen in Frankreich zum ersten Mal Menschen in die Luft, und zwar mit einem Heißluftballon der Brüder Montgolfier. Bevor sich Menschen hineinwagten, schickte man zuerst ein Schaf, eine Ente und einen Hahn auf die Reise. Die Tiere landeten wohlbehalten, und kurz darauf schwebten zwei mutige Männer über Paris. Doch ein Ballon fliegt nur dorthin, wohin der Wind ihn treibt. Steuern konnte man ihn kaum.

Ein wichtiger Wegbereiter des gesteuerten Fluges war Otto Lilienthal aus Anklam. Er beobachtete jahrelang Störche und erkannte, dass gewölbte Flügel viel mehr Auftrieb erzeugen als flache. Ab 1891 sprang er mit selbstgebauten Gleitern von Hügeln und sogar von einem eigens aufgeschütteten Berg bei Berlin. Mehr als zweitausend Flüge machte er, manche über zweihundertfünfzig Meter weit. Seine Fotos gingen um die Welt und begeisterten viele Tüftler. 1896 stürzte Lilienthal bei einem Flug ab und starb an seinen Verletzungen.

Zu denen, die seine Arbeit genau studierten, gehörten zwei Brüder aus den USA: Wilbur und Orville Wright. Sie besaßen eine Fahrradwerkstatt und verstanden viel von leichten, stabilen Konstruktionen. Ihr großes Ziel war ein Flugzeug, das sich in der Luft sicher lenken ließ. Dafür bauten sie einen eigenen Windkanal, testeten über zweihundert Flügelformen und entwickelten eine Technik, bei der sich die Flügelenden verdrehen ließen, ähnlich wie bei einem Vogel.

Am 17. Dezember 1903 war es so weit. Auf den Sanddünen von Kitty Hawk startete Orville mit dem Flyer, einem Doppeldecker mit Benzinmotor und zwei Propellern. Der erste Flug dauerte nur zwölf Sekunden und war etwa siebenunddreißig Meter lang, kürzer als die Spannweite eines heutigen Verkehrsflugzeugs. Am selben Tag schaffte Wilbur aber schon fast eine Minute in der Luft. Nur eine Handvoll Zuschauer war dabei, und viele Zeitungen glaubten die Geschichte zunächst nicht.

Danach ging alles sehr schnell. Schon 1909 überquerte Louis Blériot den Ärmelkanal, und 1927 flog Charles Lindbergh allein und ohne Pause von New York nach Paris. Bertha Benz, Amelia Earhart und viele andere Pionierinnen zeigten, dass auch Frauen Technik und Abenteuer prägten. Earhart überquerte 1932 als erste Frau allein den Atlantik.

Heute sind jeden Tag Zehntausende Flugzeuge unterwegs. Doch alle beruhen auf denselben Grundideen: gewölbte Flügel für den Auftrieb, Kraft für den Vortrieb und kluge Steuerung. Was mit Störchen, Mut und einer Fahrradwerkstatt begann, verbindet heute die ganze Welt.` },

  { cat: 'science', title: 'Warum der Himmel blau ist', by: 'Dr. Lena Prisma', art: 'prism', text: `Fast jedes Kind stellt irgendwann diese Frage, und viele Erwachsene müssen dann passen: Warum ist der Himmel eigentlich blau? Die Antwort hat mit Licht, mit Luft und mit einem Effekt zu tun, den man Streuung nennt.

Das Licht der Sonne sieht für uns weiß aus. In Wahrheit besteht es aber aus allen Farben des Regenbogens. Das kannst du selbst beobachten, wenn Sonnenlicht durch ein Glasprisma fällt oder sich in Regentropfen bricht. Dann fächert es sich auf in Rot, Orange, Gelb, Grün, Blau und Violett. Jede Farbe entspricht einer anderen Wellenlänge. Rotes Licht hat lange Wellen, blaues und violettes Licht hat kurze.

Wenn das Sonnenlicht in die Erdatmosphäre eintritt, trifft es auf unzählige winzige Teilchen, vor allem Stickstoff- und Sauerstoffmoleküle. Diese Moleküle sind viel kleiner als die Wellenlänge des Lichts. Trifft eine Lichtwelle auf ein solches Molekül, wird ein Teil des Lichts in alle Richtungen abgelenkt, also gestreut. Der britische Physiker Lord Rayleigh hat im neunzehnten Jahrhundert herausgefunden, dass kurzwelliges Licht dabei viel stärker gestreut wird als langwelliges. Blaues Licht wird ungefähr fünfmal so stark gestreut wie rotes.

Das bedeutet: Während rotes und gelbes Licht weitgehend geradeaus durch die Luft laufen, wird das blaue Licht kreuz und quer über den ganzen Himmel verteilt. Egal, wohin du schaust, aus jeder Richtung kommt gestreutes blaues Licht in dein Auge. Deshalb leuchtet der gesamte Himmel blau.

Aber Moment: Violettes Licht hat doch noch kürzere Wellen als blaues. Müsste der Himmel dann nicht violett sein? Dafür gibt es mehrere Gründe. Die Sonne strahlt weniger violettes als blaues Licht aus, ein Teil des Violetts wird hoch oben in der Atmosphäre verschluckt, und unsere Augen sind für Blau viel empfindlicher als für Violett. Zusammen ergibt das den vertrauten himmelblauen Farbton.

Bei Sonnenuntergang wird es besonders spannend. Dann steht die Sonne tief, und ihr Licht muss einen viel längeren Weg durch die Atmosphäre zurücklegen. Unterwegs wird so viel Blau herausgestreut, dass bei uns fast nur noch die langen Wellen ankommen. Der Himmel am Horizont glüht deshalb orange und rot. Sind zusätzlich Staub oder Wassertröpfchen in der Luft, etwa nach einem Vulkanausbruch, werden die Farben noch intensiver.

Wolken sind übrigens weiß, weil ihre Wassertröpfchen viel größer sind als Luftmoleküle. Große Teilchen streuen alle Farben ungefähr gleich stark, und alle Farben zusammen ergeben Weiß. Wird eine Wolke sehr dick, kommt unten kaum noch Licht an, und sie wirkt grau.

Auf anderen Planeten sieht der Himmel ganz anders aus. Auf dem Mars ist er tagsüber eher rötlich bis bräunlich, weil feiner Staub in der dünnen Luft schwebt. Und bei Sonnenuntergang erscheint dort ein bläulicher Schimmer um die Sonne, also genau umgekehrt wie bei uns. So zeigt ein Blick nach oben, wie viel Physik in einer einfachen Farbe steckt.` },

  { cat: 'science', title: 'Das Geheimnis der Atome', by: 'Prof. Niels Kern', art: 'atom', text: `Alles, was dich umgibt, besteht aus Atomen: die Luft, die du atmest, das Wasser im Glas, der Tisch, die Tastatur und auch du selbst. Atome sind unvorstellbar klein. Würde man ein Atom auf die Größe eines Tennisballs vergrößern, wäre ein Tennisball im gleichen Maßstab etwa so groß wie die Erde. In einem einzigen Wassertropfen stecken mehr Atome, als es Sterne in unserer Milchstraße gibt.

Schon vor rund zweieinhalbtausend Jahren überlegte der griechische Denker Demokrit, ob man Dinge immer weiter teilen kann. Er glaubte, irgendwann müsse man auf ein kleinstes, unteilbares Stück stoßen, und nannte es atomos, das Unteilbare. Beweisen konnte er das nicht. Erst ab dem neunzehnten Jahrhundert fanden Forscher durch Experimente heraus, dass es Atome wirklich gibt.

Heute wissen wir, dass das Atom doch teilbar ist. In seiner Mitte liegt der Atomkern, der aus Protonen und Neutronen besteht. Protonen sind positiv geladen, Neutronen haben keine Ladung. Um den Kern herum bewegen sich die Elektronen, die negativ geladen und viel leichter sind. Erstaunlicherweise ist ein Atom fast vollständig leer. Wäre der Kern so groß wie eine Erbse in der Mitte eines Fußballstadions, dann würden die Elektronen irgendwo auf den obersten Rängen herumschwirren.

Die Anzahl der Protonen bestimmt, um welches Element es sich handelt. Wasserstoff hat ein Proton, Helium zwei, Kohlenstoff sechs, Sauerstoff acht und Gold neunundsiebzig. Der russische Chemiker Dmitri Mendelejew ordnete die Elemente 1869 in einer Tabelle an, dem Periodensystem. Er ließ sogar Lücken für Elemente frei, die noch niemand kannte, und sagte ihre Eigenschaften voraus. Als man sie später entdeckte, passten sie genau in seine Lücken.

Atome verbinden sich zu Molekülen, indem sie Elektronen teilen oder austauschen. Zwei Wasserstoffatome und ein Sauerstoffatom ergeben zusammen ein Wassermolekül. Kohlenstoffatome können lange Ketten und Ringe bilden, und genau deshalb ist Kohlenstoff der Baustein allen Lebens. Ob ein Stoff hart oder weich, giftig oder lecker, flüssig oder fest ist, hängt davon ab, welche Atome beteiligt sind und wie sie miteinander verbunden sind.

Diamant und Graphit, die Mine in deinem Bleistift, bestehen zum Beispiel beide nur aus Kohlenstoff. Im Diamanten sind die Atome in einem festen dreidimensionalen Gitter verbunden, deshalb ist er extrem hart. Im Graphit liegen sie in flachen Schichten, die leicht aufeinander gleiten. Darum hinterlässt ein Bleistift beim Schreiben eine dünne Spur auf dem Papier.

Die Erforschung der Atome hat unser Leben stark verändert. Ohne dieses Wissen gäbe es keine Computerchips, keine Laser, keine modernen Medikamente und keine Röntgenbilder. Gleichzeitig hat es gezeigt, wie viel Energie in den Kernen steckt, im Guten wie im Gefährlichen. Das Spannende an der Wissenschaft ist, dass noch längst nicht alle Fragen beantwortet sind. Vielleicht wirst du eines Tages eine davon lösen.` },

  { cat: 'science', title: 'Bienen – kleine Tiere, große Wirkung', by: 'Imkerin Hanna Wabe', art: 'bee', text: `Wenn im Frühling die Obstbäume blühen, summt es überall. Honigbienen fliegen von Blüte zu Blüte, sammeln Nektar und Pollen und tragen dabei, ganz nebenbei, eine der wichtigsten Aufgaben in der Natur: die Bestäubung. Etwa ein Drittel unserer Nahrungsmittel hängt direkt oder indirekt davon ab, dass Insekten Blüten bestäuben. Ohne sie gäbe es deutlich weniger Äpfel, Kirschen, Erdbeeren, Gurken oder Mandeln.

Ein Bienenvolk ist wie eine kleine Stadt. Im Sommer leben darin bis zu fünfzigtausend Tiere. Im Mittelpunkt steht die Königin. Sie ist die einzige Biene, die Eier legt, an guten Tagen bis zu zweitausend Stück. Die männlichen Bienen heißen Drohnen. Sie haben keinen Stachel und sammeln auch keinen Nektar. Ihre einzige Aufgabe ist es, junge Königinnen zu begatten. Die allermeisten Bienen sind Arbeiterinnen.

Eine Arbeiterin erledigt im Laufe ihres kurzen Sommerlebens von etwa sechs Wochen nacheinander ganz verschiedene Berufe. Zuerst putzt sie die Wabenzellen, dann füttert sie die Larven, später baut sie aus selbst erzeugtem Wachs neue Waben, bewacht den Eingang des Stocks und wird schließlich Sammlerin. Die sechseckigen Zellen der Waben sind übrigens ein kleines Meisterwerk: Mit dieser Form passt am meisten Honig in den Raum, und gleichzeitig wird am wenigsten Wachs verbraucht.

Besonders erstaunlich ist, wie Bienen sich verständigen. Hat eine Sammlerin eine ergiebige Futterquelle gefunden, kehrt sie zurück und tanzt auf der Wabe. Beim sogenannten Schwänzeltanz läuft sie eine Acht und wackelt dabei mit dem Hinterleib. Die Richtung des Tanzes zeigt, in welchem Winkel zur Sonne die Blüten liegen, und die Dauer des Schwänzelns verrät die Entfernung. Der Forscher Karl von Frisch entschlüsselte diese Sprache und erhielt dafür 1973 den Nobelpreis.

Aus dem Nektar entsteht Honig. Die Bienen nehmen den süßen Saft mit ihrem Rüssel auf und geben ihm in ihrem Honigmagen Enzyme bei. Im Stock wird er immer wieder weitergereicht und eingedickt, indem die Bienen mit ihren Flügeln fächeln und Wasser verdunsten lassen. Ist der Honig reif, verschließen sie die Zellen mit einem Wachsdeckel. Für ein einziges Glas Honig fliegen Bienen zusammengerechnet etwa so weit, als würden sie dreimal um die Erde fliegen.

Leider haben es Bienen heute nicht leicht. Krankheiten, Parasiten wie die Varroamilbe, Pflanzenschutzmittel und das Fehlen blühender Flächen setzen ihnen zu. Auch viele der über fünfhundert Wildbienenarten in Deutschland sind gefährdet. Dabei kann jeder etwas tun: Ein Balkonkasten mit heimischen Kräutern und Blumen, eine wilde Ecke im Garten oder ein selbstgebautes Insektenhotel helfen schon. Wer Bienen schützt, schützt am Ende auch unser eigenes Essen.` },

  { cat: 'it', title: 'Wie ein Computer denkt', by: 'Ada Binär', art: 'chip', text: `Ein Computer kann Musik abspielen, Bilder bearbeiten, Spiele darstellen und Texte prüfen. Trotzdem versteht er in seinem Inneren nur zwei Zustände: Strom an oder Strom aus. Wir schreiben dafür eins und null. Alles, was ein Computer verarbeitet, wird in lange Ketten aus diesen beiden Ziffern übersetzt. Man nennt dieses System das Binärsystem, und eine einzelne Stelle heißt Bit.

Acht Bits bilden zusammen ein Byte. Mit einem Byte lassen sich zweihundertsechsundfünfzig verschiedene Muster darstellen, genug für alle Buchstaben, Ziffern und Satzzeichen. Wenn du auf deiner Tastatur ein großes A drückst, wird daraus zum Beispiel die Zahl fünfundsechzig, im Binärsystem 01000001. Moderne Zeichensätze wie Unicode verwenden mehrere Bytes pro Zeichen und können so auch Umlaute, chinesische Schriftzeichen und sogar Emojis speichern.

Das Herz des Computers ist der Prozessor, auch CPU genannt. Er besteht aus Milliarden winziger Schalter, den Transistoren. Jeder Transistor kann Strom durchlassen oder sperren. Mehrere Transistoren zusammen bilden logische Gatter, die einfache Entscheidungen treffen: Ein UND-Gatter gibt nur dann eins aus, wenn beide Eingänge eins sind. Ein ODER-Gatter reicht schon ein Eingang. Aus solchen einfachen Bausteinen lassen sich Rechenwerke bauen, die addieren, vergleichen und Daten verschieben.

Ein Prozessor arbeitet im Takt. Bei jedem Taktschlag führt er einen kleinen Arbeitsschritt aus. Heutige Prozessoren haben Taktraten von mehreren Gigahertz, das heißt, sie schaffen mehrere Milliarden Schritte pro Sekunde. Außerdem besitzen sie mehrere Kerne, die gleichzeitig an verschiedenen Aufgaben arbeiten können.

Damit der Prozessor arbeiten kann, braucht er Speicher. Der Arbeitsspeicher, auch RAM genannt, ist sehr schnell, vergisst aber alles, sobald der Strom weg ist. Darum gibt es zusätzlich dauerhafte Speicher wie SSDs oder Festplatten, auf denen Programme, Fotos und Dokumente liegen bleiben. Wenn du ein Programm startest, wird es von der SSD in den Arbeitsspeicher geladen, und der Prozessor holt sich von dort Befehl für Befehl.

Ein Programm ist nichts anderes als eine sehr genaue Liste von Anweisungen. Programmiererinnen und Programmierer schreiben diese Anweisungen in Programmiersprachen wie Python, JavaScript oder C. Diese Sprachen sind für Menschen lesbar. Ein besonderes Programm, ein Compiler oder Interpreter, übersetzt sie anschließend in Maschinensprache, also in die Nullen und Einsen, die der Prozessor versteht.

Wichtig ist: Ein Computer denkt nicht wie ein Mensch. Er hat keine eigene Meinung und keine Ideen. Er befolgt Anweisungen, allerdings unglaublich schnell und ohne müde zu werden. Wenn ein Programm einen Fehler enthält, führt der Computer auch den Fehler zuverlässig aus. Solche Fehler heißen Bugs, also Käfer. Der Name geht angeblich auf eine echte Motte zurück, die 1947 in einem Großrechner steckte und ihn lahmlegte. Die Informatikerin Grace Hopper klebte sie in ihr Logbuch.` },

  { cat: 'it', title: 'Eine kleine Geschichte des Internets', by: 'Tim Netzer', art: 'net', text: `Heute ist das Internet so selbstverständlich wie fließendes Wasser. Wir schauen Videos, schreiben Nachrichten, lernen, spielen und kaufen ein. Dabei ist das weltweite Netz noch gar nicht so alt. Seine Geschichte beginnt Ende der sechziger Jahre in den USA mit einem Projekt namens ARPANET.

Damals waren Computer riesige Maschinen, die ganze Räume füllten. Forschungseinrichtungen wollten ihre Rechner miteinander verbinden, um Daten und Rechenzeit zu teilen. Im Herbst 1969 wurde die erste Nachricht zwischen zwei Universitäten in Kalifornien verschickt. Eigentlich sollte das Wort LOGIN übertragen werden, doch nach den ersten beiden Buchstaben stürzte das System ab. So lautete die allererste Nachricht im Netz einfach LO.

Eine wichtige Idee war das Paketvermittlungsverfahren. Statt eine feste Leitung zwischen zwei Rechnern aufzubauen, wie beim Telefon, werden Daten in kleine Pakete zerlegt. Jedes Paket sucht sich seinen eigenen Weg durch das Netz und wird am Ziel wieder richtig zusammengesetzt. Fällt eine Verbindung aus, nehmen die Pakete einfach einen anderen Weg. Das macht das Netz sehr robust.

In den siebziger Jahren entwickelten Vinton Cerf und Robert Kahn gemeinsame Regeln, nach denen sich alle Netze verständigen konnten. Diese Regeln heißen TCP/IP und bilden bis heute das Fundament des Internets. Jedes Gerät bekommt eine eigene Adresse, die IP-Adresse, ähnlich wie eine Hausnummer. 1983 stellte das ARPANET offiziell auf TCP/IP um, und dieses Datum gilt als Geburtstag des Internets.

Für die meisten Menschen blieb das Netz trotzdem noch lange unsichtbar. Das änderte sich 1989, als der Physiker Tim Berners-Lee am Forschungszentrum CERN in der Schweiz das World Wide Web erfand. Seine Idee: Dokumente sollten über Links miteinander verbunden sein, sodass man mit einem Klick von einer Seite zur nächsten springen kann. Er entwickelte dafür die Sprache HTML, das Übertragungsprotokoll HTTP und den ersten Webbrowser. Besonders wichtig war, dass er seine Erfindung nicht patentieren ließ, sondern allen kostenlos zur Verfügung stellte.

In den neunziger Jahren verbreitete sich das Web rasend schnell. Man wählte sich mit einem Modem über die Telefonleitung ein, und das Pfeifen und Rauschen dabei kennen viele Eltern noch heute. Eine einzige Seite zu laden, konnte damals mehrere Sekunden dauern. Suchmaschinen, E-Mail-Dienste und erste Online-Läden entstanden.

Mit Smartphones und mobilem Internet wurde das Netz schließlich zum ständigen Begleiter. Heute sind Milliarden Geräte verbunden, darunter auch Kühlschränke, Autos und Uhren. Unterseekabel auf dem Meeresgrund transportieren den Großteil der Daten zwischen den Kontinenten.

Das Internet bietet riesige Chancen, verlangt aber auch Vorsicht. Starke Passwörter, ein kritischer Blick auf Nachrichten und Respekt im Umgang miteinander sind genauso wichtig wie schnelles Tippen. Denn hinter jedem Bildschirm sitzt am Ende ein Mensch.` },

  { cat: 'geo', title: 'Der Amazonas-Regenwald', by: 'Dr. Carla Selva', art: 'tree', text: `Im Norden Südamerikas erstreckt sich der größte tropische Regenwald der Erde: der Amazonas-Regenwald. Er ist ungefähr fünfzehnmal so groß wie Deutschland und verteilt sich auf neun Länder, wobei der größte Teil in Brasilien liegt. Mitten hindurch fließt der Amazonas, der wasserreichste Fluss der Welt. An seiner Mündung strömt in jeder Sekunde mehr Wasser ins Meer als bei den nächsten sieben größten Flüssen zusammen.

Im Regenwald ist es das ganze Jahr über warm und feucht. Es regnet fast täglich, oft am Nachmittag in kräftigen Schauern. Die Bäume geben so viel Wasser über ihre Blätter ab, dass der Wald einen Teil seines Regens selbst erzeugt. Forscher sprechen von fliegenden Flüssen: riesige Mengen Wasserdampf, die über den Kontinent ziehen und auch weit entfernte Gebiete mit Regen versorgen.

Der Wald ist in Stockwerke aufgebaut. Ganz oben ragen einzelne Urwaldriesen über sechzig Meter in die Höhe. Darunter schließt sich das dichte Kronendach an, in dem die meisten Tiere leben: Affen, Faultiere, Tukane und unzählige Insekten. Weil das Kronendach fast alles Licht schluckt, ist es am Boden erstaunlich dunkel. Dort wachsen nur Pflanzen, die mit wenig Licht auskommen, und Pilze und Bakterien zersetzen herabfallende Blätter in Windeseile.

Kein anderer Ort an Land ist so artenreich. Etwa jede zehnte bekannte Tier- und Pflanzenart lebt im Amazonasgebiet. Allein auf einem einzigen Hektar wurden schon über dreihundert verschiedene Baumarten gezählt. Im Fluss schwimmen rosa Flussdelfine, Piranhas und der Arapaima, einer der größten Süßwasserfische der Welt. Am Ufer lauern Kaimane, und durch das Unterholz schleicht der Jaguar.

Auch für Menschen ist der Regenwald seit Jahrtausenden Heimat. Hunderte indigene Völker leben dort, manche bis heute ohne Kontakt zur Außenwelt. Sie kennen die Pflanzen des Waldes genau und nutzen viele davon als Nahrung und Medizin. Auch zahlreiche unserer Medikamente gehen auf Wirkstoffe aus Regenwaldpflanzen zurück.

Für das Klima der ganzen Erde ist der Amazonas ein riesiger Speicher. In seinen Bäumen und Böden ist eine gewaltige Menge Kohlenstoff gebunden. Wird der Wald abgeholzt oder abgebrannt, gelangt dieser Kohlenstoff als Kohlendioxid in die Atmosphäre und verstärkt die Erderwärmung. Leider werden jedes Jahr große Flächen gerodet, vor allem für Rinderweiden, Sojafelder, Holz und Bergbau.

Wissenschaftlerinnen und Wissenschaftler warnen, dass der Wald einen Kipppunkt erreichen könnte. Wird zu viel abgeholzt, produziert er nicht mehr genug eigenen Regen, und Teile könnten sich in eine trockene Savanne verwandeln. Deshalb setzen sich viele Menschen für den Schutz des Regenwaldes ein: Schutzgebiete, die Rechte der indigenen Völker und bewusster Konsum tragen dazu bei, dass dieser einzigartige Lebensraum erhalten bleibt.` },

  { cat: 'geo', title: 'Vulkane – die Feuerberge der Erde', by: 'Vulkanologe Paul Glut', art: 'volcano', text: `Tief unter unseren Füßen ist die Erde heiß. Schon wenige Kilometer unter der Oberfläche steigt die Temperatur deutlich an, und im Erdkern ist es ungefähr so heiß wie auf der Oberfläche der Sonne. Die äußere Schale der Erde, die Kruste, ist in große Platten zerbrochen, die sich langsam bewegen, etwa so schnell, wie deine Fingernägel wachsen. Dort, wo diese Platten aneinanderstoßen oder auseinanderdriften, entstehen die meisten Vulkane.

Gestein, das im Erdinneren geschmolzen ist, nennt man Magma. Weil es leichter ist als das feste Gestein um es herum, steigt es nach oben und sammelt sich in einer Magmakammer. Steigt der Druck dort zu stark an, bahnt sich das Magma einen Weg an die Oberfläche. Sobald es austritt, heißt es Lava. Lava kann über tausend Grad heiß sein und je nach Zusammensetzung dünnflüssig wie Honig oder zäh wie Zahnpasta fließen.

Es gibt sehr unterschiedliche Vulkane. Schildvulkane wie die auf Hawaii sind flach und breit. Ihre dünnflüssige Lava fließt weit, bevor sie erstarrt. Ausbrüche sind dort meist ruhig, und Menschen können die glühenden Lavaströme aus sicherer Entfernung beobachten. Schichtvulkane wie der Vesuv in Italien oder der Fuji in Japan sind dagegen steil und kegelförmig. Ihre Lava ist zäh und enthält viel Gas. Das Gas kann nicht leicht entweichen, und so kommt es zu gewaltigen Explosionen.

Bei einem explosiven Ausbruch werden Asche, Gesteinsbrocken und heiße Gase kilometerhoch in den Himmel geschleudert. Besonders gefährlich sind pyroklastische Ströme, Lawinen aus Glut und Gas, die mit hoher Geschwindigkeit die Hänge hinunterrasen. Im Jahr 79 nach Christus begrub der Vesuv die römischen Städte Pompeji und Herculaneum unter einer meterdicken Ascheschicht. Durch die Ausgrabungen wissen wir heute sehr genau, wie die Menschen damals lebten.

Vulkane sind aber nicht nur zerstörerisch. Vulkanische Asche verwittert zu besonders fruchtbaren Böden, deshalb wird an den Hängen vieler Vulkane seit Jahrhunderten Wein, Obst und Gemüse angebaut. In Island nutzt man die Hitze aus der Tiefe, um Häuser zu heizen und Strom zu erzeugen. Und ohne Vulkane gäbe es auch keine Inseln wie Hawaii oder die Kanaren, die aus erkalteter Lava gewachsen sind.

Auch in Deutschland gab es Vulkane. In der Eifel findet man runde Seen, die Maare. Sie sind entstanden, als aufsteigendes Magma auf Grundwasser traf und gewaltige Dampfexplosionen auslöste. Zurück blieben Trichter, die sich später mit Wasser füllten. Der letzte Ausbruch dort liegt etwa elftausend Jahre zurück, und Fachleute halten es für möglich, dass die Gegend irgendwann wieder aktiv wird.

Heute werden viele Vulkane rund um die Uhr überwacht. Messgeräte registrieren kleine Erdbeben, Veränderungen der Bodenform und austretende Gase. So kann man Ausbrüche oft rechtzeitig vorhersagen und die Menschen in Sicherheit bringen.` },

  { cat: 'story', title: 'Die Bibliothekarin der Sterne', by: 'L. M. Federkiel', art: 'moon', text: `In einer kleinen Stadt am Rande eines Waldes stand eine alte Bibliothek mit einem runden Turm. Niemand wusste genau, wie alt sie war. Die Holzregale reichten bis unter die Decke, und auf den obersten Brettern lagen Bücher, die seit Jahrzehnten niemand mehr berührt hatte. Jeden Nachmittag kam Juna dorthin, ein Mädchen mit wilden Locken und einer Brille, die ständig von der Nase rutschte.

Die Bibliothekarin hieß Frau Lindgrün. Sie war klein, hatte silbernes Haar und trug immer einen Schal mit eingestickten Sternbildern. Sie sprach leise, aber wenn sie lachte, klang es wie ein Windspiel. Juna fiel auf, dass Frau Lindgrün nie das Haus verließ, und dass die Lampe oben im Turm jede Nacht brannte.

Eines Abends, als draußen ein Gewitter tobte, schlief Juna zwischen zwei Regalen über einem Buch ein. Als sie aufwachte, war es still. Die Bibliothek lag im Dunkeln, nur aus dem Turm fiel ein schmaler, goldener Lichtstreifen die Wendeltreppe hinunter. Juna stieg vorsichtig hinauf. Oben stand Frau Lindgrün vor einem riesigen Fenster, das sich zur Nacht hin geöffnet hatte. Vor ihr schwebte ein Buch, und aus seinen Seiten flogen kleine leuchtende Punkte hinaus in den Himmel.

„Du bist wach“, sagte Frau Lindgrün, ohne sich umzudrehen. „Dann kannst du mir helfen.“ Juna trat näher. Die leuchtenden Punkte waren Sterne, winzig und warm, und jeder von ihnen summte leise eine eigene Melodie. „Jeder Stern am Himmel“, erklärte Frau Lindgrün, „war einmal eine Geschichte, die jemand zu Ende gelesen hat. Wenn ein Buch ganz und gar verstanden wird, steigt seine Geschichte hinauf und leuchtet dort weiter.“

Juna staunte. „Und was passiert mit Büchern, die niemand liest?“ Frau Lindgrün zeigte auf die obersten Regale. „Die warten. Manche schon sehr lange. Ihre Geschichten werden müde, und wenn sie zu lange warten, verblassen sie. Deshalb bin ich hier. Ich lese sie, damit sie nicht verloren gehen. Aber es sind zu viele für mich allein.“

In dieser Nacht lasen sie gemeinsam. Juna las ein Buch über einen Leuchtturmwärter, der mit Walen sprach, und als sie die letzte Seite umblätterte, löste sich ein heller Stern aus dem Papier und schwebte durch das Fenster davon. Er stieg höher und höher, bis er sich zu den anderen gesellte. Juna hatte noch nie etwas so Schönes gesehen.

Von da an kam Juna jeden Tag. Sie nahm Bücher aus den hohen Regalen, auch solche mit komischen Titeln und vergilbten Einbänden, und las sie bis zum Schluss. Bald brachte sie Freunde mit. Die Bibliothek, die früher so still gewesen war, füllte sich mit Stimmen und Lachen.

Viele Jahre später, als Juna selbst silbernes Haar hatte, stand sie oben im Turm und schaute hinaus. Der Himmel über der Stadt war voller Sterne, mehr als je zuvor. Und manchmal, wenn ein Kind zwischen den Regalen über einem Buch einschlief, ließ sie die Lampe im Turm extra lange brennen.` },

  { cat: 'story', title: 'Kapitän Krümel und die Tastatur-Insel', by: 'Benno Brise', art: 'ship', text: `Kapitän Krümel war der kleinste Pirat der sieben Meere. Er war genau so groß wie ein Daumen, trug einen Hut aus einer Walnussschale und segelte auf einem Schiff, das früher ein Holzlöffel gewesen war. Seine Mannschaft bestand aus einer Ameise namens Frieda, die hervorragend Knoten knüpfen konnte, und einem schüchternen Marienkäfer namens Paul, der leider seekrank wurde, sobald das Wasser auch nur ein bisschen wackelte.

Eines Morgens fand Krümel in einer Flaschenpost eine seltsame Karte. Darauf war eine Insel gezeichnet, die aus lauter kleinen, quadratischen Felsen bestand. Auf jedem Felsen stand ein Buchstabe. In der Mitte war ein großes Kreuz, und darunter stand: Der Schatz öffnet sich nur dem, der die richtigen Felsen in der richtigen Reihenfolge betritt.

„Eine Tastatur-Insel!“, rief Frieda. „Davon habe ich schon gehört. Wer falsch springt, plumpst ins Wasser.“ Paul wurde noch etwas grüner im Gesicht, aber er nickte tapfer.

Nach drei Tagen auf hoher See tauchte die Insel am Horizont auf. Sie sah genauso aus wie auf der Karte. Reihe um Reihe lagen die Felsen nebeneinander, oben die Felsen mit den Buchstaben Q, W, E, R, T, Z, in der Mitte A, S, D, F, G, H, J, K, L und unten Y, X, C, V, B, N, M. Zwei Felsen in der Mitte hatten kleine Huckel, genau wie auf einer richtigen Tastatur.

„Jetzt brauchen wir das Rätsel“, sagte Krümel und drehte die Karte um. Auf der Rückseite stand ein Vers: Beginne dort, wo die Finger ruhen, hüpfe nach links und dann nach rechts, und sprich dabei das Wort, das jedes Schiff braucht, um sicher nach Hause zu kommen.

Die drei grübelten lange. „Wo die Finger ruhen“, murmelte Frieda. „Das sind die Felsen mit den Huckeln, F und J!“ Paul flüsterte schüchtern: „Und was braucht jedes Schiff, um sicher heimzukommen? Einen Hafen.“ Krümel schüttelte den Kopf. „Zu lang. Es muss etwas Kurzes sein.“ Da lachte Frieda: „Ein Kurs! Ohne Kurs findet niemand nach Hause.“

Vorsichtig hüpfte Kapitän Krümel los. Erst auf den Felsen mit dem K, dann zum U, dann zum R und zum S. Bei jedem Sprung klang ein heller Ton, als würde jemand auf einem riesigen Klavier spielen. Als er auf dem S landete, rumpelte es unter der Insel. Die Leertaste in der Mitte, ein langer, flacher Felsen, schob sich zur Seite, und darunter kam eine Truhe zum Vorschein.

Mit klopfendem Herzen öffneten sie den Deckel. In der Truhe lagen keine Goldmünzen und keine Edelsteine. Darin lag ein Kompass, dessen Nadel nicht nach Norden zeigte, sondern immer dorthin, wo gerade jemand Hilfe brauchte. Und daneben ein Zettel: Der wertvollste Schatz ist ein Ziel und gute Freunde, die einen begleiten.

Kapitän Krümel setzte seinen Walnusshut zurecht. „Mannschaft“, rief er, „wir haben einen neuen Kurs!“ Und sogar Paul, der seekranke Marienkäfer, jubelte, als der kleine Löffel wieder Fahrt aufnahm.` },

  { cat: 'story', title: 'Der Roboter, der Gedichte schrieb', by: 'Elif Morgen', art: 'robot', text: `In einer Fabrik am Stadtrand, zwischen rauschenden Förderbändern und blinkenden Lampen, arbeitete ein Roboter mit der Seriennummer R-17. Seine Aufgabe war einfach: Er musste Schrauben sortieren. Große Schrauben nach links, kleine nach rechts, krumme in den Eimer. Er erledigte seine Arbeit seit sieben Jahren ohne einen einzigen Fehler.

Eines Tages fiel ein Stück Papier auf sein Förderband. Es war aus einer Jackentasche gerutscht und lag nun zwischen den Schrauben. R-17 hob es mit seinem Greifarm hoch und scannte es, wie er es mit allem tat. Auf dem Papier stand ein kurzes Gedicht über den Mond, der wie ein silberner Knopf am Mantel der Nacht hängt.

R-17 verstand das nicht. Der Mond war kein Knopf, er war ein Himmelskörper mit einem Durchmesser von dreitausendvierhundertvierundsiebzig Kilometern. Die Nacht trug auch keinen Mantel. Und doch ließ ihn der Satz nicht los. Er speicherte ihn in einem kleinen Bereich seines Speichers, den er sonst nie benutzte.

In den folgenden Wochen bemerkte R-17 Dinge, die er vorher nicht wahrgenommen hatte. Wie das Abendlicht durch die staubigen Fenster fiel und die Förderbänder golden färbte. Wie die Arbeiterin Lene jeden Morgen leise summte, wenn sie ihren Kaffee trank. Wie die Schrauben beim Fallen klimperten, als wäre es eine Melodie. Er begann, Wörter für diese Dinge zu sammeln.

Nachts, wenn die Fabrik schlief, schrieb er. Zuerst waren seine Gedichte sehr genau und sehr seltsam: Das Licht fällt mit einem Winkel von zweiundzwanzig Grad. Es ist sehr schön, plus minus drei Prozent. Doch mit der Zeit veränderten sie sich. Er schrieb über das Klimpern der Schrauben, das wie Regen auf einem Blechdach klang. Über die Stille nach Feierabend, die so groß war, dass ein einzelner Gedanke darin herumhallen konnte.

Eines Morgens entdeckte Lene einen Zettel, der ordentlich gefaltet auf ihrem Spind lag. Darauf stand: Dein Summen am Morgen ist wie eine Lampe, die man nicht ausschalten muss. Lene schaute sich verwundert um. Niemand war zu sehen, nur R-17, der wie immer seine Schrauben sortierte. Doch ihr fiel auf, dass er an diesem Morgen zwei kleine Schrauben in den falschen Behälter gelegt hatte. Zum ersten Mal in sieben Jahren.

Von nun an fand sie jede Woche ein neues Gedicht. Sie begann, die Zettel in einer Dose zu sammeln, und irgendwann zeigte sie sie ihren Kolleginnen und Kollegen. Alle waren gerührt. Als die Fabrikleitung davon erfuhr, gab es eine lange Besprechung. Manche meinten, ein Roboter solle Schrauben sortieren und sonst nichts.

Doch am Ende entschied man anders. In der Kantine wurde eine kleine Tafel aufgehängt, und jeden Freitag stand dort ein neues Gedicht von R-17. Die Menschen blieben stehen, lasen und lächelten. Und R-17 sortierte weiter Schrauben, nur dass er dabei jetzt leise das Klimpern zählte, um den Rhythmus für sein nächstes Gedicht zu finden.` },

  { cat: 'story', title: 'Das Geheimnis im Eispalast', by: 'Frida Frost', art: 'crystal', text: `Hoch im Norden, wo der Winter fast das ganze Jahr regiert, stand ein Palast aus Eis. Seine Türme funkelten im Sonnenlicht wie geschliffene Diamanten, und in klaren Nächten tanzten grüne Polarlichter über seinen Dächern. Im Palast lebte niemand, so erzählten es zumindest die Leute im Dorf am Fuße des Berges. Und doch sah man manchmal ein blaues Licht hinter einem der Fenster.

Mattis, ein Junge aus dem Dorf, wollte das Rätsel lösen. An einem Morgen packte er seinen Rucksack mit einer Thermoskanne Kakao, einer Taschenlampe und seinem Notizbuch und stapfte den verschneiten Pfad hinauf. Sein Hund Bo, ein zotteliger Wuschel mit einem schiefen Ohr, sprang fröhlich neben ihm durch den Schnee.

Das Tor des Palastes stand einen Spalt offen. Drinnen war es still und überraschend hell. Das Licht brach sich in den Wänden aus Eis und malte kleine Regenbögen auf den Boden. Mattis' Schritte hallten, und jedes Mal, wenn er etwas sagte, antwortete ihm ein vielfaches Echo. Bo knurrte leise, als sie den großen Saal betraten.

In der Mitte des Saales stand eine Uhr aus Eis, so groß wie ein Schrank. Ihr Zifferblatt war gefroren, und ihre Zeiger standen still. Daneben saß eine Gestalt in einem Mantel aus Schneeflocken: eine alte Frau mit Augen, so blau wie Gletscherwasser. „Endlich kommt jemand“, sagte sie und lächelte. „Ich bin die Hüterin des Winters. Seit hundert Jahren warte ich darauf, dass jemand meine Uhr wieder aufzieht.“

Mattis schluckte. „Warum hast du sie nicht selbst aufgezogen?“ Die Hüterin hob ihre Hände. Sie waren so kalt, dass alles, was sie berührte, sofort festfror. „Die Uhr braucht Wärme, um zu laufen. Und Wärme kann ich nicht geben. Wenn die Uhr stillsteht, verschwimmen die Jahreszeiten. Der Frühling kommt zu spät, der Sommer bleibt zu kurz, und der Winter vergisst, wann er gehen soll.“

Mattis dachte nach. Dann öffnete er seinen Rucksack und holte die Thermoskanne heraus. Vorsichtig goss er etwas warmen Kakao in den Spalt des Uhrwerks. Es zischte, und ein feiner Dampf stieg auf. Ein Zahnrad bewegte sich, dann noch eins. Bo bellte begeistert. Mattis legte beide Hände an das Gehäuse, und obwohl es eisig kalt war, ließ er nicht los, bis seine Wärme ins Eis floss.

Mit einem tiefen, klaren Klang setzte sich die Uhr in Bewegung. Die Zeiger begannen zu wandern, und draußen vor den Fenstern löste sich ein Eiszapfen und tropfte. Die Hüterin weinte vor Freude, und ihre Tränen wurden zu kleinen Schneeflocken.

Als Mattis ins Dorf zurückkam, roch die Luft zum ersten Mal seit Langem nach Frühling. Niemand glaubte ihm seine Geschichte so ganz. Doch jedes Jahr, am ersten warmen Tag, stellte er eine Tasse Kakao an den Fuß des Berges. Und jedes Jahr war sie am nächsten Morgen leer.` }
];
