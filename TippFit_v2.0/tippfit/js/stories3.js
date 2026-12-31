// =====================================================================
// v3.0: weitere Geschichten für das „Tipp-Abenteuer“ (Anleitung: siehe js/stories.js)
// =====================================================================
Stories.add('chaos', '🙃', 'Der Tag, an dem alles schiefging', 'Tagebuch', 1, 'Liebes Tagebuch, du glaubst nicht, was heute passiert ist. Ich auch nicht.', 'zimmer', `
@start zimmer
Liebes Tagebuch, heute ist {Montag|Dienstag|Donnerstag}, und ich habe verschlafen. Mein Wecker lag im Kühlschrank, warum auch immer. In zwanzig Minuten muss ich ein Referat über Pinguine halten. Mein Toast brennt, der Hund hat meinen linken Schuh, und draußen hupt jemand.
> Toast löschen | erst die Küche retten | toast
> Hund jagen | ohne Schuh kein Referat | hund
> Dem Hupen folgen | vielleicht ist es der Bus | hupe
@toast zimmer
Ich habe den Toast mit Orangensaft gelöscht. Das ging gut. Weniger gut war, dass der Saft im Toaster landete und der Toaster jetzt Musik macht. Es klingt wie ein Akkordeon unter Wasser. Meine Schwester filmt alles.
> Mittanzen | jetzt ist es auch egal | viral
> Toaster mitnehmen | als Ausrede für die Schule | bus +toaster
@viral neon * 📹 Der Toaster-Tanz | Mach mit, wenn es ohnehin schon peinlich ist.
Das Video hatte mittags tausend Aufrufe und abends eine Million. Heute hat der Toaster einen Manager, und ich tanze offiziell im Hintergrund. Das Referat habe ich im Fernsehen gehalten. Die Pinguine fanden es gut, soweit man das bei Pinguinen sagen kann.
@hund wiese
Der Hund rannte durch den Garten, durch die Hecke und durch das Wohnzimmer von Frau Petersen, die gerade frühstückte. Ich hinterher, mit nur einem Schuh und vielen Entschuldigungen. Am Ende saß er im Park vor einem Loch. Aus dem Loch schauten sehr viele linke Schuhe.
> Schuhe zurückgeben | allen in der Straße | schuhe
> Tiefer graben | was ist da noch | graben
> Einen anderen nehmen | Hauptsache zwei | clown
@schuhe stadt * 👞 Die Schuh-Versöhnung | Bring zurück, was jemand anders gestohlen hat.
Ich ging von Tür zu Tür. Zweiundvierzig Schuhe, zweiundvierzig überraschte Gesichter. Herr Aydin hatte Frau Krause seit neun Jahren verdächtigt, jetzt tranken sie zusammen Tee. Am Abend gab es ein Straßenfest. Das Referat hatte ich vergessen. Der Hund bekam trotzdem eine Wurst.
@graben hoehle * 🦴 Ein sehr alter Hund | Unter dem Schatz liegt noch ein Schatz.
Unter den Schuhen war Erde, unter der Erde war ein Knochen, und der Knochen hörte nicht mehr auf. Es war ein Mammut. Die ganze Universität kam mit Pinseln. Im Museum steht es jetzt mit einem Schild: gefunden von einem Hund. Mein Name steht auch da, etwas kleiner.
@clown schule
Ich nahm einen roten Schuh, Größe {48|50|52}. Beim Laufen machte er flapp. Vor der Schule stand ein Bus vom Zirkus, und eine Dame mit Zylinder rief: "Da bist du ja endlich! In fünf Minuten geht es los!" Sie meinte eindeutig mich.
> Mitgehen | was kann schon passieren | zirkus
> Zum Referat | die Pinguine warten | referat
@zirkus candy * 🎪 Manege frei | Lass dich verwechseln.
Ich fiel über den Schuh, über einen Eimer und über einen echten Pinguin. Das Publikum tobte. Nach der Vorstellung erzählte mir der Pinguin alles, was ich für mein Referat wissen musste, jedenfalls verstand ich es so. Der Zirkus kommt im Sommer wieder. Ich habe schon zugesagt.
@hupe stadt
Es war nicht der Bus. Es war ein Eiswagen, und zwar ohne jemanden am Steuer. Er rollte ganz langsam die Straße hinunter und spielte dabei ein fröhliches Lied. Hinten stand die Klappe offen, und Vanille tropfte auf die Straße.
> Hineinspringen | jemand muss bremsen | eiswagen
> Waffel holen | man muss Prioritäten setzen | eis
> Bus nehmen | da vorn kommt er ja | bus
@eiswagen stadt
Ich sprang. Ich landete im Erdbeereis. Die Bremse fand ich nicht, aber den Hebel für die Sahne. Hinter mir rannte der Eisverkäufer, hinter ihm die halbe Stadt, und alle riefen etwas anderes. Vor mir kam die Kreuzung mit dem großen Brunnen.
> In den Brunnen | weich und nass | brunnen
> Sahne auf die Straße | das bremst bestimmt | sahne
@brunnen insel * ⛲ Der Brunnen der Geschmäcker | Lenke dorthin, wo es platscht.
Platsch! Seitdem schmeckt das Wasser im Stadtbrunnen nach Erdbeere, und niemand kann erklären, warum es nicht aufhört. Es kommen Leute aus der ganzen Welt. Der Eisverkäufer hat mir verziehen und einen Becher nach mir benannt. Er heißt: Unfall mit Sahne.
@sahne winter * ⛷️ Skigebiet Hauptstraße | Bremse mit Nachtisch.
Vierhundert Liter Sahne später stand der Wagen still. Die Hauptstraße war weiß, und die ersten Kinder holten ihre Schlitten. Mitten im {Mai|Juni|Juli}! Der Unterricht fiel aus, der Bürgermeister fuhr Slalom, und ich kam als letzte Person ins Ziel, aber mit Kirsche obendrauf.
@eis candy * 🍦 Frühstück der Sieger | Setze die richtigen Prioritäten.
Schokolade, Pistazie, Zitrone. Ich saß auf dem Bordstein, die Sonne schien, und zum ersten Mal an diesem Tag war alles ruhig. Der Eiswagen rollte gegen einen Heuballen und blieb stehen. Niemandem ist etwas passiert. Manchmal, liebes Tagebuch, regeln sich die Dinge von selbst.
@bus stadt
Im Bus war nur noch ein Platz frei, neben einer alten Dame mit einem riesigen Koffer. [toaster: Der Toaster auf meinem Schoß spielte leise Akkordeon.] Der Koffer bewegte sich. "Keine Sorge", sagte sie und lächelte, "das sind nur meine Pinguine. Wir wollen zum Bahnhof."
> Dame helfen | der Koffer ist schwer | bahnhof
> Um einen Pinguin bitten | nur für eine Stunde | referat +pinguin
> Schnell aussteigen | hier ist die Schule | referat
@bahnhof winter * 🐧 Bis zum Südpol | Begleite jemanden ein kleines Stück. Oder ein großes.
Am Bahnhof fehlten ihr noch zwei Hände. Im Zug fehlten sie immer noch, auf dem Schiff ebenfalls. Jetzt schreibe ich dir vom Südpol, liebes Tagebuch. Es ist kalt, es ist wunderschön, und mein Referat wird sehr, sehr ausführlich. Bitte sag Mama Bescheid.
@referat klasse
Ich stand vor der Klasse, nass, klebrig und außer Atem. [pinguin: Neben mir stand ein echter Pinguin und verbeugte sich.] [!pinguin: Meine Zettel waren weg, und in meinem Kopf war nur noch das Wort Pinguin.] Alle schauten mich an. Frau Lindner nickte. "Bitte, {name}. Wir sind gespannt."
> Einfach erzählen | alles, was heute war | wahrheit
> Pinguin spielen | mit vollem Körpereinsatz | watscheln
> Pinguin reden lassen | er weiß es am besten | pinguin ?pinguin
@wahrheit klasse * 🗣️ Die Wahrheit in zehn Minuten | Kein Zettel, kein Problem.
Ich erzählte vom Wecker im Kühlschrank, vom Toast und vom Hupen. Zuerst lachten alle, dann hörten alle zu. Über Pinguine sagte ich genau einen Satz: Sie frieren nur deshalb nicht, weil sie zusammenrücken. Dafür gab es eine Zwei plus. Und in der Pause rückten alle ein Stück zusammen.
@watscheln winter * 🎭 Voller Einsatz | Zeig es, wenn dir die Worte fehlen.
Ich watschelte. Ich rutschte auf dem Bauch durch die Bankreihen. Ich brütete vier Minuten lang schweigend auf einem Radiergummi. Es war totenstill, dann stand die erste Reihe auf und klatschte. Frau Lindner schrieb ins Klassenbuch: Kunst. Die Theatergruppe hat mich noch am selben Tag angerufen.
@pinguin klasse * 🎓 Doktor Pinguin | Überlasse das Wort jemandem vom Fach.
Der Pinguin räusperte sich, ging zur Tafel und zeichnete eine makellose Weltkarte. Dann hielt er einen Vortrag, von dem niemand ein Wort verstand und trotzdem alle etwas lernten. Wir bekamen eine Eins. Seine Note steht jetzt in meinem Zeugnis. Er hat eine bessere Handschrift als ich.
`);

Stories.add('maerchen', '🐺', 'Der Wolf hat frei', 'Märchen in Reimen', 2, 'Alle warten auf den Wolf. Der Wolf hat heute keine Lust. Und jetzt?', 'wald', `
@start wald
Im Märchenwald, am Rand der Welt, da hat der Wolf sich krank gestellt. "Ich hab genug", so sprach er matt, "von Großmama und Pflasterstadt. Ich bleib im Bett, ich lese was. Wer will, der übernimmt den Spaß." Da stehst du nun im Morgenrot, und alles gerät aus dem Lot.
> Wolf ersetzen | jemand muss es tun | ersatz
> Wolf besuchen | mit heißer Suppe | besuch
> Rotkäppchen warnen | sie wartet vergeblich | kappe
@ersatz wald
Der Pelz ist groß, er kratzt, er zwickt, die Ohren sind schief angestrickt. Du übst ein Knurren, tief und rau, dann klingst du wölfisch, fast genau. [!gewarnt: Da kommt das Mädchen angehüpft, das Käppchen fest am Kinn verknüpft.][gewarnt: Das Mädchen schaut dir dabei zu und prüft dich streng vom Ohr zum Schuh.] "Du bist nicht er", sagt sie sogleich. "Die Pfoten sind doch viel zu weich."
> Weiter knurren | nicht aus der Rolle fallen | knurren
> Alles zugeben | sie ist ja nicht dumm | team
> Zur Großmutter rennen | schneller als sie | oma
@knurren stadion * 🎬 Bühnenreif | Bleib in deiner Rolle, egal was kommt.
Du knurrst und fauchst, du scharrst im Moos, du lässt die Rolle nicht mehr los. Die Rehe klatschen, laut und lang, ein Käuzchen ruft: "Was für ein Klang!" Nun spielst du jeden Samstag hier, mal bist du Baum, mal bist du Tier. Und in der ersten Reihe sitzt der echte Wolf, der Tränen schwitzt.
@team wald
[!gewarnt: "Der Wolf hat frei? Na, das ist fein! Dann muss ich heute auch nicht rein."][gewarnt: "Ganz ohne Wolf? Na, meinetwegen! Ich hab auch gar nichts mehr dagegen."] Sie stellt den Korb auf einen Stein und lädt dich gleich zum Kuchen ein. "Ich kenn den Weg seit hundert Jahr'n, ich würde gern mal Skateboard fahr'n. Was machen wir mit diesem Tag, an dem mal niemand petzen mag?"
> Skateboard bauen | aus Brettern und Pilzen | skate
> Märchen tauschen | einmal woanders mitspielen | tausch
@skate stadt * 🛹 Rollkäppchen | Hilf jemandem, etwas ganz Neues zu lernen.
Vier Pilze rund, ein Brett aus Holz, so rollt sie los, das Kinn voll Stolz. Hinab den Hang, am Bach vorbei, die Zwerge jubeln: "Eins, zwei, drei!" Großmutter wartet, steht am Tor und macht ihr einen Kickflip vor. Seitdem heißt sie im ganzen Land: Rollkäppchen, schnell und kopfsteingewandt.
@tausch schloss
Ihr klopft beim Nachbarmärchen an. Dort schläft seit langem Frau und Mann, die Hecke wächst, der Koch, er schnarcht, die Königin hat ausgeharkt. Und oben liegt, ganz ohne Wecker, Dornröschen neben altem Bäcker. "Soll ich sie küssen?", fragst du leis. "Bloß nicht", sagt Käppchen, "wer das weiß!"
> Topf schlagen | laut, aber anständig | topf
> Kaffee kochen | der Duft wird es richten | kaffee
> Schlafen lassen | sie sehen so zufrieden aus | schlaf
@topf schloss * 🥁 Aufwachen! | Es geht auch ohne Kuss.
Du schlägst den Topf, es dröhnt, es kracht, das ganze Schloss ist aufgewacht. "Na endlich", gähnt die Königstochter, "wer hat denn hier den Tee gekochter?" Der Reim ist schlecht, der Tag ist gut, sie tanzt im Schlafrock und mit Hut. Und keiner muss, so soll es sein, hier küssen, ohne ein "Na, fein".
@kaffee schloss * ☕ Röstaroma | Ein guter Duft kommt durch jede Hecke.
Der Kaffee dampft, er zieht durchs Haus, da streckt der Koch die Füße aus. Der König schnuppert, zuckt und spricht: "Mit Milch, doch Zucker bitte nicht." So endet hier der lange Traum mit einem Hauch von braunem Schaum. Aus Hecke wird ein Gartentor: Ein Kaffeehaus steht jetzt davor.
@schlaf nachtwald * 😴 Psst | Lass alle einfach in Ruhe.
Ihr deckt sie zu, ihr löscht das Licht, ihr stört die Schlafenden heut nicht. Dann legt ihr selbst euch auf das Moos, die Nacht ist lang, der Mond ist groß. Und hundert Jahre, das vergeht. Als ihr erwacht, da ist es spät. Doch ausgeruht, so ausgeruht war niemand je. Das tat mal gut.
@oma zimmer
Du kommst zuerst, du klopfst, du lauschst, weil drinnen etwas mächtig rauscht. Großmutter sitzt im Schaukelstuhl, sie trägt ein Headset und ist cool. "Komm rein, mein Kind, und mach schon zu, ich brauch noch eine zweite Crew! Wir fliegen gleich zum Endgegner los, und unser Team ist nicht sehr groß."
> Mitspielen | gib mir einen Controller | zocken
> Kuchen backen | sie hat sicher Hunger | backen
@zocken neon * 🎮 Großmutter, warum bist du so gut | Unterschätze niemanden im Schaukelstuhl.
"Warum sind deine Finger flink?" "Damit ich schneller bin, du Fink." "Warum ist denn dein Rang so hoch?" "Ich übe seit den Achtzigern noch." Um Mitternacht, nach langem Streit, ist auch der letzte Boss so weit. Er gibt euch auf und bittet dann, ob er wohl mit euch spielen kann.
@backen candy * 🥮 Der Kuchen für alle | Ein voller Bauch macht friedlich.
Du rührst den Teig, du heizt den Herd, bald riecht es so, wie sich's gehört. Da klopft der Jäger, klopft der Zwerg, da klopft die Riesin aus dem Berg. Ganz hinten steht, noch blass und stumm, der Wolf und schaut verlegen drum. "Komm rein", sagt Oma, "setz dich her. Von heut an fürchtet keiner mehr."
@besuch hoehle
Der Wolf liegt da im Nachtgewand, ein Taschentuch in jeder Hand. "Ich bin nicht krank", gibt er dann zu. "Ich finde einfach keine Ruh. Seit Jahren bin ich stets gemein, nur weil es heißt, das muss so sein. Ich wäre lieber, weißt du was? Ein Gärtner. Oder etwas Glas."
> Glas verstehen | wie meint er das | glas
> Garten anlegen | gleich hinter der Höhle | garten
> Neues Ende schreiben | man kann es doch ändern | schreiben
@glas candy * 🪟 Durchsichtig | Frag nach, wenn etwas komisch klingt.
"Ein Fenster", sagt er, "klar und rein. Durch Glas kommt Licht in jeden Stein." So lernt er Glaser, Jahr um Jahr, und baut aus Scherben wunderbar für Aschenputtel, ganz diskret, den zweiten Schuh, falls was verdreht. Und bricht mal eins, dann lacht er still: "Das kommt, wenn man zu tanzen will."
@garten wiese * 🌷 Sieben kleine Beete | Hilf beim Umschulen.
Ihr grabt und pflanzt, ihr gießt und sät, vom Morgenrot bis abends spät. Bald wachsen Rüben, Kraut und Lauch, und sieben Geißlein helfen auch. Sie trauten erst der Sache nicht, nun ernten sie bei Sonnenlicht. Der Wolf steht da im Blumenhut und sagt: "Mir geht es richtig gut."
@schreiben heft
Du holst ein Blatt, du holst den Stift, der Wolf sagt an, was ihn betrifft. "Es war einmal", so fängt es an, "ein Wolf, der nichts als lesen kann." Doch während du die Zeilen schreibst, bemerkst du, dass du selber bleibst: Du stehst schon drin, in Tinte, schwarz, und an den Fingern klebt noch Harz.
> Punkt setzen | und raus aus dem Buch | punkt
> Weiterschreiben | es wird gerade gut | weiter
@punkt zimmer * 🖋️ Schlusspunkt | Wer schreibt, bestimmt, wann Schluss ist.
Ein kleiner Punkt, ein letzter Strich, da spuckt das Buch dich aus, und dich empfängt dein Zimmer, still und warm. Du hältst ein Büchlein unterm Arm. Darauf ein Wolf mit Brille, der dir freundlich winkt. Und hinterher, da steht in Tinte, kaum zu sehn: "Besuch mich bald. Es war sehr schön."
@weiter heft * 📚 Unendlich lang | Es muss ja nicht jede Geschichte enden.
Du schreibst und schreibst, der Wolf, er lacht, ihr schreibt den Tag, ihr schreibt die Nacht. Ein Kapitel führt zum andern hin, und jedes hat ein Fünkchen Sinn. Und wer dies liest und wer dies tippt, der merkt, dass es noch weiter gibt: Denn jede Taste, die du drückst, hat dieses Märchen mitgeschmückt.
@kappe wald
Du warnst das Mädchen: "Hör mir zu, der Wolf, der liegt in sel'ger Ruh!" Sie runzelt kurz die Stirn und spricht: "Kein Wolf? Dann geht das Märchen nicht. Wer frisst denn dann? Wer wird bestraft? Der Jäger hat sich schon geschafft und wartet hinterm Haus bereit. Wir haben nicht viel Märchenzeit."
> Jäger ablenken | mit einer Frage | jaeger
> Selbst einspringen | als Wolf | ersatz +gewarnt
> Schluss erfinden | ganz ohne Wolf | team +gewarnt
@jaeger wald * 🌲 Der Förster | Gib jemandem eine bessere Aufgabe.
"Herr Jäger", rufst du, "sagen Sie, wie heißt der Baum da? Nur die Knie sind mir bekannt an diesem Stamm." Da strahlt der Mann. Und er beginnt sodann und redet bis zum Abendstern von Eichen, denn die hat er gern. Die Flinte hängt er an den Ast. Seitdem ist er im Wald nur Gast.
`);

Stories.add('berg', '🏔️', 'Die Hütte im Schneesturm', 'Echtes Abenteuer', 2, 'Kein Netz, kein Weg und in vier Stunden wird es dunkel. Jetzt zählt jede Entscheidung.', 'berge', `
@start winter
Der Sturm kam schneller als im Wetterbericht. Eben sah man noch das Tal, jetzt sieht man kaum die eigenen Handschuhe. {freund} zeigt auf die Karte: "Die Hütte ist zwei Kilometer weiter oben. Zurück zur Straße sind es sechs." Der Wind zerrt an dem Papier.
> Zur Hütte | kurz, aber steil | aufstieg
> Zur Straße | lang, aber bekannt | abstieg
> Schutz suchen | hier und sofort | schutz
@aufstieg berge
Schritt für Schritt geht es nach oben. Die Markierungen an den Felsen sind halb zugeschneit. An einer Gabelung ist das Schild umgeknickt. Links führt der Weg an der Wand entlang, rechts über ein flaches, weißes Feld, das verdächtig glatt aussieht.
> An der Wand | langsam, aber fest | wand
> Über das Feld | das spart eine halbe Stunde | feld
> Schild aufrichten | wohin zeigte es | schild
@feld winter
Nach zwanzig Schritten knackt es. Ihr bleibt stehen. Es ist kein Feld, es ist ein See. Unter dem Schnee läuft ein feiner Riss von deinem linken Fuß bis zum anderen Ufer. {freund} flüstert: "Nicht bewegen." Der Wind ist auf einmal ganz still.
> Flach hinlegen | das Gewicht verteilen | robben
> Losrennen | schneller als der Riss | rennen
@robben winter * 🧊 Zentimeter für Zentimeter | Ruhe rettet, wenn der Boden knackt.
Ihr legt euch auf den Bauch und schiebt euch zurück, Zentimeter für Zentimeter. Es dauert eine Ewigkeit. Am Ufer liegt ihr nebeneinander im Schnee und lacht, bis euch die Tränen gefrieren. Eine Stunde später brennt in der Hütte ein Feuer. Den See nennt ihr seitdem: Nie wieder.
@rennen winter * 🧦 Nasse Socken | Eile ist auf Eis kein guter Rat.
Ihr rennt, das Eis bricht, und das Wasser reicht euch zum Glück nur bis zu den Knien. Es ist trotzdem das Kälteste, was es gibt. Die Bergwacht findet euch eine Stunde später hüpfend am Ufer. Es gibt Decken, Tee und einen sehr langen Vortrag. Den Vortrag könnt ihr heute noch auswendig.
@schild berge
Du drehst das Schild, bis die Bruchstellen zusammenpassen. Hütte: links. Darunter hat jemand etwas in das Holz geritzt: "Wer das liest, stellt es bitte wieder auf. Danke. Rosa, 1956." Ihr klemmt es mit Steinen fest. Es dauert zehn Minuten, und danach zeigt es wieder in die richtige Richtung.
> Links gehen | wie Rosa es sagt | wand +rosa
@wand berge
An der Wand gibt es ein altes Seil. Es ist vereist, aber es hält. Der Pfad ist schmal wie ein Bücherregal. Auf halbem Weg hört ihr ein Meckern. Auf dem Vorsprung unter euch steht eine junge Gämse und kommt nicht mehr hoch. Das Licht wird schon schwächer.
> Gämse helfen | mit dem Seil | gaemse
> Weitergehen | es wird bald dunkel | huette
@gaemse berge * 🐐 Ein Bock mehr | Hilf, auch wenn die Zeit drängt.
Ihr legt eine Schlinge, zieht, rutscht, zieht noch einmal. Dann steht sie oben, schüttelt sich und läuft los. Nach ein paar Metern bleibt sie stehen und schaut zurück. Sie wartet. Im dichten Schnee führt sie euch einen Weg, der auf keiner Karte steht, genau bis vor die Hüttentür.
@huette zimmer
Die Hütte ist klein, dunkel und wunderbar trocken. Im Ofen liegt Holz, auf dem Regal steht eine Dose Suppe. [rosa: An der Wand hängt ein Foto: eine Frau mit Zöpfen, darunter steht Rosa.] Daneben findet ihr ein altes Funkgerät. Als {freund} am Knopf dreht, knackt es, und eine Stimme sagt: "Ist da jemand?"
> Antworten | sag, wer ihr seid | funk
> Erst Feuer machen | ihr zittert beide | feuer
> Foto umdrehen | du bist neugierig | rosa ?rosa
@funk winter
"Hier ist die Wetterstation am Gipfel", sagt die Stimme. "Ich heiße Jonte und sitze seit neun Tagen allein. Mein Generator ist kaputt, und ich habe noch Batterie für eine Stunde." Dann rauscht es. Der Gipfel ist nur vierhundert Meter entfernt, aber es sind vierhundert Meter Sturm.
> Hinaufsteigen | mit Seil und Werkzeug | gipfel
> Anleitung geben | Reparatur per Funk | anleitung
> Hilfe rufen | das müssen Profis machen | bergwacht
@gipfel berge * ⛰️ Vierhundert Meter zu viel | Nicht jeder mutige Plan ist ein guter Plan.
Ihr bindet euch aneinander und zählt die Schritte. Nach hundert Metern seht ihr eure eigenen Hände nicht mehr. Jetzt hilft nur noch der Notruf 112. Zwei Stunden später gräbt euch die Bergwacht aus dem Schnee und holt auch Jonte ab. "Bei Sturm bleibt man in der Hütte", sagt die Retterin streng. "Wer helfen will, ruft an." Ihr nickt sehr lange.
@anleitung zimmer * 📻 Schraube für Schraube | Mit klaren Worten kann man auch reparieren.
"Links neben dem Tank sitzt eine Schraube", sagst du langsam und deutlich. "Eine halbe Drehung." Es ist wie bei einem guten Text: ein Schritt nach dem anderen, und kein Wort zu viel. Nach vierzig Minuten brummt es im Hörer. Jonte lacht. So schön hat noch nie ein Motor geklungen.
@bergwacht wolken * 🚁 Die richtige Nummer | Wissen, wann man andere holen muss, ist auch Mut.
Ihr gebt alles weiter: Ort, Lage, Zahl der Personen. In einer Wolkenlücke kommt der Hubschrauber, erst zur Station, dann zu euch. "Vorbildliche Meldung", sagt der Pilot. "Kurz und vollständig." Aus der Luft sieht der Berg aus wie ein schlafendes Tier. Ihr winkt ihm zu.
@feuer zimmer * 🔥 Eine Nacht am Ofen | Sorge zuerst für dich, dann für den Rest.
Erst qualmt es, dann knistert es, dann wird es warm. Ihr teilt die Suppe, trocknet eure Socken und erzählt euch Dinge, die man nur in einer Hütte im Schneesturm erzählt. Am Morgen ist alles still und weiß. Ihr legt neues Holz in den Ofen, für die Nächsten.
@rosa heft * 💌 Rosas Rezept | Ein Schild, ein Foto, eine Rückseite.
Auf der Rückseite steht: "Suppe hinter dem Ofen, Schokolade unter der dritten Diele." Die Schokolade ist von {1998|2003|2011}, also wurde sie immer wieder ersetzt. Ihr esst die Hälfte. Im Frühling steigt ihr noch einmal hinauf und legt eine neue Tafel hinein. Und ein Foto von euch beiden.
@abstieg wald
Sechs Kilometer sind lang, wenn man seine Füße nicht sieht. Nach der Hälfte erreicht ihr den Wald. Hier ist der Wind schwächer, aber der Weg ist verschwunden. {freund} hält den Kompass schief. Rechts hört ihr Wasser rauschen, geradeaus schimmert etwas Gelbes.
> Bach folgen | Wasser fließt ins Tal | bach
> Zum Licht gehen | es bewegt sich ein bisschen | licht
> Kompass prüfen | erst denken, dann gehen | kompass
@bach wald * 🏞️ Dem Wasser nach | Wasser nimmt gern die steilste Abkürzung.
Der Bach macht Bögen und kleine Fälle, dann steht ihr vor einem großen. Weiter geht es nicht, zurück ist es zu glatt. Ihr bleibt sitzen, pfeift sechsmal in der Minute und wartet. Spät am Abend findet euch die Bergwacht. "Einem Bach folgt man nicht", schimpft der Retter. "Der endet fast immer in einer Schlucht." Dann gibt es heißen Tee.
@licht nachtwald * 🏮 Das alte Paar | Folge einem Schimmer zwischen den Bäumen.
Das Licht ist eine Laterne, und daran hängt eine alte Frau auf Schneeschuhen. "Ihr seid heute schon die Dritten", sagt sie. In ihrem Haus gibt es Apfelstrudel und einen Mann, der seit vierzig Jahren dieselbe Geschichte vom Yeti erzählt. Beim Abschied zwinkert sie. "Die Geschichte stimmt übrigens."
@kompass wald * 🧭 Norden ist da, wo du denkst | Prüfe dein Werkzeug, bevor du ihm glaubst.
Der Kompass zeigt auf {freund}s Jackentasche. Darin steckt ein Magnet vom Kühlschrank, in Form einer Ananas. Ohne Ananas zeigt die Nadel plötzlich ganz woanders hin. Ihr wärt im Kreis gelaufen. Um sechs seid ihr zu Hause. Die Ananas bekommt Hausarrest.
@schutz winter
Hinter einem Felsen ist es fast windstill. Der Schnee liegt hier fest und tief. {freund} hat im Rucksack eine Rettungsdecke, eine halbe Tafel Schokolade und ein Buch über Pilze. "Wir könnten eine Höhle graben", sagst du. Aus dem Nebel kommt ein tiefes, langes Brummen.
> Schneehöhle graben | das hält warm | iglu
> Dem Brummen antworten | vielleicht ist es ein Mensch | yeti
> Buch verbrennen | Pilze haben sie doch schon | buch
@iglu winter * 🏠 Hotel Schneeflocke | Man kann sich ein Dach auch graben.
Nach einer Stunde habt ihr einen Raum mit Bank, Regal und Luftloch. Draußen tobt es, drinnen flackert eine Kerze, und es sind fast null Grad, also herrlich. Als am Morgen die Suchhunde kommen, bittet ihr sie höflich herein. Einer bleibt sofort liegen. Fünf Sterne, sagt sein Blick.
@yeti winter * 👣 Größe 73 | Sei höflich, auch wenn du nichts siehst.
Du brummst zurück, so freundlich, wie man eben brummen kann. Aus dem Nebel tritt etwas sehr Großes, sehr Weißes. Es schaut euch an, seufzt und setzt sich in den Wind, damit ihr dahinter Schutz habt. Die ganze Nacht. Am Morgen ist nur noch eine Mulde da. Ihr erzählt es niemandem. Ein Versprechen ist ein Versprechen.
@buch hoehle * 🍄 Seite 112 | Lies erst, bevor du etwas ins Feuer wirfst.
Vor dem Anzünden blätterst du noch einmal. Auf Seite 112 steht: "Unter dem großen Felsen am Nordhang liegt der Eingang zur alten Pilzhöhle." Du schaust auf den großen Felsen. Du schaust nach Norden. Zehn Minuten später sitzt ihr im Trockenen. Bücher retten Leben, am besten ungebraten.
`);

Stories.add('traum', '🎏', 'Ein Traum aus Papier', 'Traumreise', 1, 'Du faltest einen Papierflieger, und er nimmt dich mit. Hier gelten andere Regeln.', 'heft', `
@start heft
Du sitzt über deinem Heft und faltest aus der letzten leeren Seite einen Papierflieger. Er ist ein bisschen schief. Als du ihn anpustest, pustet er zurück. Dann wächst er, oder du schrumpfst, das ist schwer zu sagen. "Steig ein", raschelt er. "Aber zieh die Schuhe aus."
> Schuhe ausziehen | ordentlich hinstellen | flug
> Schuhe anlassen | es könnte kalt werden | schwer
> Den Flieger umfalten | lieber ein Schiff | schiff
@schwer heft
Mit Schuhen seid ihr zu schwer. Der Flieger schleift über das Heft und zieht eine lange, blaue Linie hinter sich her. Die Linie beginnt zu wackeln. Sie wird ein Weg, dann ein Zaun und schließlich ein Pferd, das ein wenig krumm gezeichnet ist und sich räuspert.
> Pferd radieren | es sieht unglücklich aus | radieren
> Pferd reiten | es wirkt sehr schnell | reiten
> Pferd verbessern | mit einem spitzen Stift | malen
@radieren heft * 🧽 Leere Seite | Vorsicht mit dem Radiergummi.
Du radierst das Pferd, aus Versehen auch den Zaun und dann den Rand der Welt. Es wird sehr weiß und sehr still. Eine leere Seite ist aber nichts Trauriges, merkst du. Sie wartet nur. Du setzt den Stift an, und diesmal fängt alles mit einer kleinen Sonne an.
@reiten wiese * 🐎 Krumm, aber schnell | Nicht jedes Pferd braucht vier gleich lange Beine.
Das Pferd hat drei lange Beine und ein kurzes, deshalb läuft es im Kreis. Der Kreis wird größer und größer, bis ihr einmal um die ganze Welt galoppiert seid. Mittags seid ihr zurück. "Gerade Pferde", sagt es zum Abschied, "sehen nicht halb so viel."
@malen sakura * 🎨 Das schönste Pferd der Mappe | Nimm dir Zeit für andere.
Du gibst ihm eine Mähne aus Wellen, Augen wie Tinte und zum Schluss, weil noch Platz ist, zwei Flügel. Es schaut sich im glatten Wasser an und sagt lange nichts. Seitdem steht es in keinem Heft mehr. Aber an manchen Morgen liegt eine blaue Feder auf deinem Tisch.
@flug wolken
Barfuß fliegt es sich leicht. Unter euch liegen Felder aus kariertem Papier, und darüber ziehen Wolken, in denen Wörter schwimmen. Eine heißt {Quark|Firlefanz|Pustekuchen}, eine heißt Morgen, und eine ganz dunkle heißt Mathearbeit. Der Flieger fragt: "Wo möchtest du hin?"
> In die süße Wolke | sie duftet nach Vanille | candy
> In die dunkle Wolke | man muss sich ihr stellen | dunkel
> Immer höher | bis es nicht mehr geht | hoch
@candy candy
Hinter der Wolke liegt ein Land aus Zucker. Die Berge sind Schokolade, die Flüsse Limonade, und an der Grenze steht ein Bär aus Gummi mit einer sehr ernsten Mütze. "Etwas zu verzollen?", fragt er. "Kummer, Sorgen, Zahnbürsten?"
> Zahnbürste zeigen | ehrlich bleiben | zahn
> Kummer abgeben | einen kleinen hast du dabei | kummer
> Bär probieren | nur ein kleines Stück | baer
@zahn candy * 🪥 Der meistgesuchte Gegenstand | Ehrlichkeit am Zoll zahlt sich aus.
Der Bär wird blass, und das ist bei einem roten Bären bemerkenswert. "Eine echte! Wir haben alle solche Zahnschmerzen!" Du wirst Putzmeister im Zuckerland, mit Orden und Schleife. Nach einer Woche lächeln sogar die Lebkuchen wieder. Man nennt dich dort: die minzige Hoheit.
@kummer candy * 💧 Kandierter Kummer | Lass etwas Schweres an der Grenze.
Du legst ihn auf den Tisch. Er ist kleiner, als du dachtest. Der Bär wiegt ihn, wälzt ihn in Zucker und gibt ihn dir zurück. "Jetzt kannst du ihn lutschen, wenn du willst. Dann wird er jedes Mal kleiner." Du steckst ihn in die Tasche. Er schmeckt nach Zitrone und ein wenig nach Mut.
@baer candy * 🐻 Entschuldigung, Bär | Man isst keine Beamten.
Du nimmst nur ein winziges Stück vom Ohr. "Das war mein Dienstohr", sagt der Bär beleidigt. Zur Strafe musst du eine Woche lang seine Mütze tragen und Stempel verteilen. Am dritten Tag macht es Spaß. Am siebten wirst du befördert. Das Ohr ist übrigens nachgewachsen, in Grün.
@dunkel nachtwald
Drinnen ist es dunkel und riecht nach Tinte. Zahlen fliegen herum wie Fledermäuse. In der Mitte sitzt eine Aufgabe, riesig und mit drei Unbekannten. Du gehst näher heran. Von Nahem sieht man, dass sie zittert. "Bitte nicht durchstreichen", sagt sie leise.
> Aufgabe trösten | sie kann nichts dafür | trost
> Aufgabe lösen | Schritt für Schritt | loesen
> Zahlen fangen | sie sehen lustig aus | zahlen
@trost sakura * 🫂 Die kleinste Unbekannte | Auch schwierige Dinge haben Gefühle.
Du setzt dich neben sie. Nach einer Weile verrät sie dir ihre Unbekannten: x ist Angst, y ist Müdigkeit, und z ist nur ein ganz normales Z. Als du aufwachst, liegt die Mathearbeit vor dir. Du musst lächeln. "Hallo", flüsterst du. Es wird keine Eins, aber es wird gut.
@loesen halle * 🗝️ Aufgelöst | Aus dem größten Knoten wird ein Faden.
Erst die Klammern, dann mal, dann plus. Mit jedem Schritt wird die Aufgabe kleiner, heller und freundlicher, bis auf deiner Hand nur noch eine Zahl sitzt. Es ist die Sieben. Sie verbeugt sich. Dahinter geht eine Tür auf, und da ist Morgen, richtiger Morgen, mit Kakao.
@zahlen nachtwald * 🦇 Zahlenfänger | Sammle, was dir um den Kopf fliegt.
Die Acht lässt sich am leichtesten fangen, die Eins ist zu dünn, und die Null rollt ständig weg. Am Ende hast du alle zehn in einem Glas. Sie summen. Wenn du heute rechnen musst, hältst du das Glas ans Ohr, und irgendeine verrät dir immer etwas. Meistens die Drei. Die ist eine Petze.
@hoch weltall
Es wird kühler, dann dunkel, dann glitzert es. Hier oben hängen all die Papierflieger, die jemals aus einem Fenster geworfen wurden und nie wiederkamen. Sie leuchten. "Das sind keine Sterne", raschelt dein Flieger. "Das waren nie Sterne. Aber sag es nicht weiter."
> Bei ihnen bleiben | noch eine Weile | stern
> Botschaft schreiben | auf die Flügel | botschaft
> Zurückfliegen | es ist spät geworden | landung
@stern weltall * ⭐ Ein Stern mehr | Bleib oben, bis es hell wird.
Du legst dich auf den Flügel, und ihr leuchtet ein bisschen mit. Unten schaut jemand aus dem Fenster und zeigt nach oben. "Der ist neu", sagt die Person. Du wünschst ihr etwas Schönes. So funktioniert das nämlich, von hier oben aus: Die Sterne wünschen, und die Menschen gehen in Erfüllung.
@botschaft wolken * ✉️ Luftpost | Schreib etwas auf, das weit fliegen soll.
Du schreibst: "Wer das findet, hat heute Glück." Dann lässt du den kleinsten Flieger los. Er segelt über drei Länder und landet auf dem Balkon eines Menschen, der genau das heute gebraucht hat. Du erfährst nie, wer es war. Aber am Abend landet ein Flieger bei dir. Darauf steht nur: Danke.
@landung zimmer * 🛬 Sanfte Landung | Zu Hause ist auch ein Ziel.
Ihr kreist über der Stadt, über deiner Straße, über deinem Tisch. Dann liegt da ein ganz normaler Papierflieger neben einem Heft. Du gähnst. Unter deinem Fuß kitzelt etwas. Es ist Wolke, nur ein winziger Rest, und deine Schuhe stehen ordentlich am Fensterbrett. Von außen.
@schiff meer
Knick für Knick wird aus dem Flieger ein Schiff, und aus dem Tintenfleck auf Seite neun ein Meer. Am Horizont steht eine Waschmaschine. "Das ist das Kap der einzelnen Socken", erklärt das Schiff. "Dort finden sie alle hin." Neben euch taucht ein Wal auf, der gebügelt aussieht.
> Socken besuchen | da fehlen dir einige | socken
> Wal begrüßen | er wirkt gut erzogen | wal
> Schiff wasserfest machen | Papier und Meer, das ist heikel | wachs
@socken insel * 🧦 Insel der einzelnen Socken | Endlich erfährst du, wo sie alle sind.
Hier leben sie, die Verschwundenen: gestreift, gepunktet, mit und ohne Loch. Sie sind nicht traurig, im Gegenteil. "Zu zweit war es immer so eng", sagt deine grüne aus der dritten Klasse. Ihr feiert bis zum Abend. Du nimmst keine mit nach Hause, aber ab jetzt trägst du verschiedene, aus Respekt.
@wal tiefsee * 🐋 Der gebügelte Wal | Höflichkeit öffnet auch große Münder.
"Guten Tag", sagst du. "Guten Tag", sagt der Wal, "Sie dürfen gern hereinkommen, ich habe aufgeräumt." In seinem Bauch gibt es Teppiche, eine Lampe und eine Bibliothek mit allen Büchern, die je ins Meer gefallen sind. Die Seiten sind wellig, aber das passt ja. Du liest, bis es an deinem Fenster hell wird.
@wachs meer * 🖍️ Buntstift hält dicht | Denk vor der großen Fahrt an die kleinen Dinge.
Du malst das ganze Schiff mit Wachsstiften an, jeden Winkel, in jeder Farbe. Jetzt perlt das Wasser ab, und ihr seht aus wie ein schwimmender Regenbogen. Ihr fahrt so weit, bis das Heft zu Ende ist. Auf der letzten Seite steht: Fortsetzung im nächsten Heft. Zum Glück hast du noch eins.
`);
