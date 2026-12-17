// =====================================================================
// v2.3: WEITERE WÖRTER für Wort-Sprint, Ballon-Spiel, Lektionen und
// Schwachstellen-Training (Alltagswortschatz, nach Themen sortiert).
// Die Schwierigkeit (leicht bis extrem schwer) wird automatisch berechnet.
// Doppelte Wörter werden beim Laden aussortiert.
// =====================================================================
(() => {
  const MORE = {
    'Haus und Wohnen':
      'Haus Wohnung Zimmer Küche Bad Flur Keller Dachboden Garage Garten Balkon Terrasse Treppe Stufe Geländer Tür Fenster Wand Decke Boden Dach ' +
      'Schornstein Kamin Ofen Heizung Heizkörper Steckdose Schalter Lampe Leuchte Glühbirne Kerze Vorhang Gardine Teppich Fliese Tapete Regal ' +
      'Schrank Kleiderschrank Kommode Schublade Tisch Stuhl Sessel Sofa Couch Bett Matratze Kissen Decke Bettdecke Laken Bettwäsche Spiegel Uhr ' +
      'Wecker Bild Rahmen Vase Pflanze Blumentopf Gießkanne Schlüssel Schloss Klingel Briefkasten Hausnummer Nachbar Nachbarin Miete Vermieter ' +
      'Umzug Karton Möbel Kiste Korb Eimer Besen Schaufel Staubsauger Wischmopp Lappen Schwamm Bürste Putzmittel Spülmittel Waschmaschine Trockner ' +
      'Bügeleisen Wäsche Wäscheleine Klammer Mülleimer Abfall Tonne Sack Toilette Waschbecken Dusche Badewanne Handtuch Seife Zahnbürste Zahnpasta ' +
      'Kamm Haarbürste Föhn Rasierer Wasserhahn Abfluss Rohr Leitung Zaun Tor Hecke Rasen Beet Komposthaufen Schuppen Werkzeug Hammer Nagel ' +
      'Schraube Schraubenzieher Zange Säge Bohrer Dübel Leiter Farbe Pinsel Rolle Kleber Klebeband Schere Faden Nadel Knopf Stecker Kabel Batterie ' +
      'Taschenlampe Feuerlöscher Rauchmelder Wohnzimmer Schlafzimmer Kinderzimmer Arbeitszimmer Esszimmer Gästezimmer Abstellraum Waschküche ' +
      'Hauswand Haustür Gartentür Hinterhof Innenhof Vorgarten Dachrinne Fensterbank Türklinke Lichtschalter Deckenlampe Stehlampe Nachttisch ' +
      'Bücherregal Schreibtisch Bürostuhl Hocker Bank Truhe Garderobe Kleiderbügel Schuhregal Fußmatte Türschild Hausflur Treppenhaus Aufzug ' +
      'Fahrstuhl Dachfenster Wintergarten Gartenhaus Gartenschlauch Rasenmäher Harke Spaten Schubkarre Blumenkasten Sonnenschirm Liegestuhl Grill ' +
      'Gartenstuhl ',
    'Essen und Trinken':
      'Essen Trinken Frühstück Mittagessen Abendessen Brot Brötchen Toast Butter Marmelade Honig Käse Wurst Schinken Ei Milch Joghurt Quark Sahne ' +
      'Müsli Haferflocken Cornflakes Kaffee Tee Kakao Saft Wasser Sprudel Limonade Apfel Birne Banane Orange Zitrone Mandarine Kiwi Traube Erdbeere ' +
      'Himbeere Heidelbeere Kirsche Pflaume Pfirsich Aprikose Melone Ananas Mango Feige Dattel Nuss Walnuss Haselnuss Erdnuss Mandel Kartoffel ' +
      'Möhre Karotte Gurke Tomate Paprika Zwiebel Knoblauch Salat Spinat Brokkoli Blumenkohl Rosenkohl Kohl Weißkohl Rotkohl Lauch Sellerie ' +
      'Radieschen Rettich Kürbis Zucchini Aubergine Erbse Bohne Linse Mais Reis Nudel Spaghetti Suppe Eintopf Soße Braten Schnitzel Frikadelle ' +
      'Bratwurst Würstchen Hähnchen Fleisch Fisch Lachs Thunfisch Forelle Hering Garnele Kuchen Torte Keks Plätzchen Waffel Pfannkuchen Eis Pudding ' +
      'Schokolade Bonbon Gummibärchen Lutscher Kaugummi Zucker Salz Pfeffer Essig Senf Ketchup Mayonnaise Gewürz Kräuter Petersilie Schnittlauch ' +
      'Dill Basilikum Zimt Vanille Mehl Hefe Teig Pizza Nudelauflauf Lasagne Pommes Burger Sandwich Brezel Croissant Semmel Vollkornbrot Teller ' +
      'Schüssel Tasse Becher Glas Flasche Kanne Topf Pfanne Deckel Löffel Gabel Messer Teelöffel Kochlöffel Schneebesen Sieb Reibe Brett ' +
      'Schneidebrett Backofen Herd Mikrowelle Kühlschrank Gefrierschrank Toaster Wasserkocher Kaffeemaschine Spülmaschine Rezept Zutat Portion ' +
      'Mahlzeit Imbiss Snack Nachtisch Vorspeise Hauptspeise Beilage Restaurant Kellner Kellnerin Speisekarte Rechnung Trinkgeld Bäckerei Metzgerei ' +
      'Supermarkt Markt Einkauf Einkaufswagen Kasse Quittung Kühltheke Obstsalat Gemüsesuppe Tomatensoße Kartoffelbrei Bratkartoffeln Rührei ' +
      'Spiegelei Erdbeermarmelade Apfelsaft Orangensaft Mineralwasser Kräutertee Pfefferminztee Milchreis Grießbrei Apfelkuchen Käsekuchen ' +
      'Schokoladenkuchen Butterbrot Pausenbrot Brotdose Trinkflasche Picknick Grillfest Lieblingsessen Hunger Durst Appetit Geschmack lecker süß ' +
      'sauer salzig bitter scharf knusprig saftig frisch reif roh gekocht gebraten gebacken heiß warm kalt satt hungrig durstig kochen backen ' +
      'braten grillen schneiden schälen rühren mischen würzen probieren schmecken essen trinken frühstücken naschen spülen abwaschen abtrocknen ' +
      'decken servieren bestellen bezahlen einkaufen ',
    'Familie und Menschen':
      'Familie Mutter Vater Mama Papa Eltern Kind Kinder Sohn Tochter Bruder Schwester Geschwister Baby Oma Opa Großmutter Großvater Großeltern ' +
      'Enkel Enkelin Onkel Tante Cousin Cousine Neffe Nichte Ehemann Ehefrau Freund Freundin Freunde Nachbarschaft Mensch Person Leute Mann Frau ' +
      'Junge Mädchen Herr Dame Gast Besuch Besucher Fremder Erwachsener Jugendlicher Kleinkind Zwilling Geburtstag Hochzeit Feier Fest Party ' +
      'Geschenk Überraschung Einladung Kuchenteller Kerzen Luftballon Girlande Gratulation Glückwunsch Familienfest Ausflug Urlaub Ferien ' +
      'Wochenende Feiertag Ostern Weihnachten Silvester Neujahr Advent Adventskranz Weihnachtsbaum Tannenbaum Osterei Osterhase Fasching Karneval ' +
      'Laterne Martinstag Nikolaus Kindergarten Kita Spielplatz Rutsche Schaukel Wippe Sandkasten Klettergerüst Spielzeug Puppe Teddybär ' +
      'Kuscheltier Bauklotz Ball Murmel Kreisel Drachen Bilderbuch Malbuch Buntstift Wachsmaler Knete Puzzle Brettspiel Würfel Karte Kartenspiel ' +
      'Spielfigur Versteckspiel Fangen Seilspringen Hüpfekästchen Rollschuh Roller Dreirad Laufrad Kinderwagen Windel Schnuller Fläschchen Lätzchen ' +
      'Wiege Gitterbett Name Vorname Nachname Alter Adresse Telefonnummer Geburtsort Herkunft Heimat Sprache Muttersprache Liebe Freundschaft ' +
      'Streit Versöhnung Vertrauen Hilfe Rücksicht Respekt Geduld Mut Angst Freude Trauer Wut Ärger Glück Pech Hoffnung Sorge Stolz Scham Neid ' +
      'Dankbarkeit Gefühl Laune Stimmung Lachen Weinen Lächeln Umarmung Kuss lieben mögen helfen teilen schenken danken bitten entschuldigen ' +
      'verzeihen trösten streiten vertragen besuchen einladen feiern gratulieren spielen kuscheln lachen weinen lächeln umarmen erzählen zuhören ' +
      'fragen antworten rufen flüstern schreien singen tanzen ',
    'Schule und Lernen':
      'Schule Grundschule Gymnasium Realschule Gesamtschule Klasse Klassenzimmer Schulhof Pause Pausenhof Turnhalle Aula Mensa Bibliothek Lehrer ' +
      'Lehrerin Schüler Schülerin Direktor Direktorin Hausmeister Sekretariat Unterricht Stunde Schulstunde Fach Stundenplan Deutsch Mathe ' +
      'Mathematik Englisch Französisch Spanisch Latein Biologie Chemie Physik Geschichte Erdkunde Geografie Kunst Musik Sport Religion Ethik ' +
      'Informatik Sachkunde Hausaufgabe Hausaufgaben Aufgabe Übung Test Klassenarbeit Prüfung Note Zeugnis Zensur Lob Tadel Diktat Aufsatz Referat ' +
      'Vortrag Projekt Gruppenarbeit Partnerarbeit Tafel Kreide Schwamm Whiteboard Beamer Heft Schulheft Buch Schulbuch Arbeitsblatt Mappe Ordner ' +
      'Block Zettel Papier Stift Bleistift Füller Kuli Kugelschreiber Filzstift Textmarker Radiergummi Spitzer Lineal Geodreieck Zirkel ' +
      'Taschenrechner Federmappe Mäppchen Ranzen Schulranzen Rucksack Schultasche Brotzeit Wörterbuch Atlas Globus Landkarte Karte Lernen Wissen ' +
      'Frage Antwort Fehler Lösung Ergebnis Rechnung Zahl Ziffer Plus Minus Summe Bruch Prozent Dreieck Viereck Quadrat Rechteck Kreis Kugel Würfel ' +
      'Linie Punkt Winkel Fläche Umfang Meter Zentimeter Millimeter Kilometer Gramm Kilogramm Liter Sekunde Minute Stunde Tag Woche Monat Jahr ' +
      'Jahrhundert Buchstabe Wort Satz Text Seite Zeile Absatz Kapitel Überschrift Titel Gedicht Geschichte Märchen Roman Comic Zeitung Zeitschrift ' +
      'Brief Postkarte Notiz Liste Tabelle Grafik Diagramm Experiment Versuch Beobachtung Forschung lernen lehren üben wiederholen schreiben lesen ' +
      'rechnen zählen malen zeichnen basteln kleben ausschneiden falten messen vergleichen erklären verstehen begreifen merken vergessen wissen ' +
      'denken überlegen nachdenken raten prüfen korrigieren verbessern abschreiben vorlesen buchstabieren unterstreichen markieren beantworten ' +
      'melden zuhören aufpassen mitmachen nachfragen ',
    'Tiere':
      'Tier Haustier Hund Katze Kater Kaninchen Hase Meerschweinchen Hamster Maus Ratte Wellensittich Papagei Goldfisch Aquarium Pferd Pony Esel ' +
      'Kuh Rind Bulle Kalb Schwein Ferkel Schaf Lamm Ziege Huhn Hahn Küken Ente Gans Truthahn Taube Spatz Amsel Meise Rotkehlchen Elster Krähe Rabe ' +
      'Specht Eule Uhu Falke Adler Bussard Habicht Storch Reiher Schwan Möwe Pinguin Strauß Flamingo Pfau Kolibri Wolf Fuchs Bär Luchs Reh Hirsch ' +
      'Wildschwein Dachs Igel Eichhörnchen Maulwurf Biber Otter Marder Wiesel Fledermaus Löwe Tiger Leopard Gepard Elefant Nashorn Nilpferd Giraffe ' +
      'Zebra Kamel Dromedar Affe Gorilla Schimpanse Känguru Koala Panda Faultier Ameisenbär Gürteltier Krokodil Alligator Schlange Eidechse ' +
      'Schildkröte Frosch Kröte Molch Salamander Fisch Hai Wal Delfin Robbe Seehund Walross Qualle Krake Tintenfisch Seestern Krabbe Krebs Hummer ' +
      'Muschel Schnecke Wurm Regenwurm Käfer Marienkäfer Biene Hummel Wespe Hornisse Ameise Fliege Mücke Libelle Schmetterling Raupe Puppe Spinne ' +
      'Heuschrecke Grille Zecke Floh Laus Motte Glühwürmchen Feder Flügel Schnabel Kralle Pfote Tatze Fell Mähne Schwanz Rüssel Horn Geweih Huf ' +
      'Schuppe Flosse Kieme Panzer Stachel Nest Höhle Bau Stall Käfig Gehege Weide Futter Napf Leine Halsband Hundehütte Tierarzt Tierärztin ' +
      'Tierheim Zoo Bauernhof bellen miauen schnurren wiehern muhen grunzen meckern gackern krähen zwitschern summen brummen fauchen knurren heulen ' +
      'quaken fressen füttern streicheln reiten ',
    'Pflanzen und Natur':
      'Natur Pflanze Baum Busch Strauch Blume Blüte Blatt Zweig Ast Stamm Rinde Wurzel Knospe Samen Kern Frucht Beere Pilz Moos Farn Gras Halm ' +
      'Unkraut Klee Gänseblümchen Löwenzahn Rose Tulpe Narzisse Sonnenblume Lilie Nelke Veilchen Margerite Mohnblume Kornblume Schneeglöckchen ' +
      'Krokus Maiglöckchen Lavendel Efeu Kaktus Palme Eiche Buche Birke Linde Ahorn Kastanie Tanne Fichte Kiefer Lärche Weide Pappel Erle Esche ' +
      'Eibe Wald Wiese Feld Acker Weinberg Obstgarten Hecke Lichtung Waldrand Moor Sumpf Teich See Fluss Bach Quelle Wasserfall Ufer Strand Küste ' +
      'Meer Ozean Welle Insel Halbinsel Bucht Hafen Berg Gipfel Hügel Tal Schlucht Felsen Stein Kiesel Sand Erde Lehm Ton Staub Matsch Pfütze Höhle ' +
      'Vulkan Gletscher Wüste Oase Dschungel Regenwald Savanne Steppe Prärie Landschaft Horizont Himmel Sonne Mond Stern Planet Komet Weltall Wolke ' +
      'Regen Schnee Hagel Nebel Tau Reif Frost Eis Gewitter Blitz Donner Sturm Wind Orkan Tornado Regenbogen Sonnenschein Wetter Klima Temperatur ' +
      'Grad Hitze Kälte Wärme Frühling Sommer Herbst Winter Jahreszeit Morgen Mittag Nachmittag Abend Nacht Mitternacht Sonnenaufgang ' +
      'Sonnenuntergang Dämmerung Schatten Licht Dunkelheit Umwelt Naturschutz Tierschutz Klimaschutz Recycling Mülltrennung Energie Solarenergie ' +
      'Windkraft Windrad Wasserkraft Umweltschutz Luft Sauerstoff Kohlendioxid wachsen blühen welken sprießen keimen gießen pflanzen säen ernten ' +
      'pflücken jäten mähen düngen schneien regnen hageln donnern blitzen stürmen frieren tauen scheinen leuchten wehen fließen strömen plätschern ' +
      'rauschen sonnig wolkig bewölkt regnerisch neblig windig stürmisch frostig eisig sonnig klar trüb nass trocken feucht schwül mild kühl ',
    'Körper und Gesundheit':
      'Körper Kopf Haar Haare Gesicht Stirn Auge Augenbraue Wimper Nase Ohr Mund Lippe Zahn Zunge Kinn Wange Hals Nacken Schulter Arm Ellenbogen ' +
      'Hand Finger Daumen Zeigefinger Mittelfinger Ringfinger Fingernagel Handgelenk Brust Bauch Nabel Rücken Hüfte Po Bein Knie Oberschenkel Wade ' +
      'Fuß Ferse Zeh Knöchel Haut Muskel Knochen Skelett Gelenk Herz Lunge Magen Darm Leber Niere Blut Ader Gehirn Nerv Atem Puls Stimme Gesundheit ' +
      'Krankheit Schnupfen Husten Fieber Erkältung Grippe Kopfschmerzen Bauchschmerzen Zahnschmerzen Halsschmerzen Allergie Wunde Pflaster Verband ' +
      'Salbe Tablette Medizin Arznei Spritze Impfung Thermometer Arzt Ärztin Zahnarzt Zahnärztin Krankenhaus Praxis Apotheke Krankenwagen Notarzt ' +
      'Rettung Krankenpfleger Krankenschwester Sprechstunde Wartezimmer Termin Rezept Brille Kontaktlinse Hörgerät Rollstuhl Krücke Gips Schlaf ' +
      'Traum Müdigkeit Erholung Pause Bewegung Sport Ernährung Vitamin Hygiene Händewaschen Zahnpflege Dusche Sauberkeit gesund krank müde wach fit ' +
      'schwach stark dünn dick groß klein jung alt blass rot verletzt heilen schlafen träumen aufwachen aufstehen gähnen niesen husten schwitzen ' +
      'frieren atmen schlucken kauen blinzeln sehen hören riechen schmecken fühlen tasten spüren schmerzen bluten weh tun sich ausruhen sich ' +
      'erholen ',
    'Kleidung':
      'Kleidung Hose Jeans Shorts Rock Kleid Bluse Hemd Pullover Pulli Strickjacke Jacke Mantel Weste Anzug Krawatte Gürtel Schal Mütze Hut Kappe ' +
      'Handschuh Socke Strumpf Strumpfhose Unterhose Unterhemd Schlafanzug Nachthemd Bademantel Badeanzug Badehose Bikini Trainingsanzug Sportschuh ' +
      'Turnschuh Schuh Stiefel Gummistiefel Sandale Hausschuh Pantoffel Regenjacke Regenschirm Sonnenbrille Uhr Armband Kette Ring Ohrring Brosche ' +
      'Tasche Handtasche Rucksack Geldbörse Portemonnaie Reißverschluss Knopf Kragen Ärmel Tasche Saum Stoff Wolle Baumwolle Seide Leder Größe ' +
      'Farbe Muster Streifen Karo Punkt rot blau grün gelb orange lila violett rosa pink braun schwarz weiß grau beige türkis silber golden bunt ' +
      'hell dunkel kariert gestreift gepunktet anziehen ausziehen umziehen tragen passen waschen bügeln falten nähen stricken flicken ',
    'Stadt und Verkehr':
      'Stadt Großstadt Kleinstadt Dorf Gemeinde Hauptstadt Innenstadt Altstadt Stadtteil Viertel Vorort Straße Gasse Weg Allee Platz Marktplatz ' +
      'Kreuzung Kreisverkehr Ampel Zebrastreifen Bürgersteig Gehweg Radweg Fahrbahn Spur Brücke Tunnel Unterführung Autobahn Landstraße Parkplatz ' +
      'Parkhaus Tankstelle Werkstatt Bahnhof Hauptbahnhof Haltestelle Bushaltestelle Gleis Bahnsteig Fahrkarte Ticket Fahrplan Abfahrt Ankunft ' +
      'Verspätung Anschluss Umsteigen Flughafen Flugzeug Pilot Pilotin Flug Startbahn Koffer Gepäck Reisepass Ausweis Passkontrolle Zoll Hafen ' +
      'Schiff Fähre Boot Segelboot Ruderboot Kanu Kajak Auto Wagen Bus Straßenbahn Bahn Zug Schnellzug Lokomotive Waggon Taxi Lastwagen Lieferwagen ' +
      'Traktor Bagger Kran Feuerwehr Feuerwehrauto Polizei Polizeiauto Krankenwagen Fahrrad Rad Roller Motorrad Mofa Helm Klingel Lenker Sattel ' +
      'Pedal Reifen Kette Bremse Motor Lenkrad Sicherheitsgurt Kofferraum Scheinwerfer Blinker Hupe Scheibenwischer Nummernschild Führerschein ' +
      'Fahrschule Verkehr Stau Unfall Umleitung Baustelle Schild Verkehrsschild Stoppschild Vorfahrt Geschwindigkeit Tempo Strafzettel Rathaus ' +
      'Bürgeramt Post Bank Geldautomat Kirche Moschee Synagoge Tempel Museum Theater Kino Oper Konzerthaus Stadion Schwimmbad Hallenbad Freibad ' +
      'Sporthalle Park Stadtpark Friedhof Brunnen Denkmal Turm Hochhaus Gebäude Fabrik Lager Büro Geschäft Laden Kaufhaus Einkaufszentrum Apotheke ' +
      'Drogerie Buchhandlung Bäckerei Metzgerei Friseur Blumenladen Kiosk Restaurant Hotel Pension Jugendherberge Campingplatz Zelt Schlafsack ' +
      'Reise Urlaub Ausflug Wanderung Rundfahrt Stadtrundfahrt Sehenswürdigkeit Stadtplan Wegweiser Richtung Norden Süden Osten Westen links rechts ' +
      'geradeaus oben unten vorne hinten nah fern weit Ausland Inland Grenze Land Kontinent Europa Afrika Asien Amerika Australien Antarktis fahren ' +
      'reisen fliegen laufen gehen rennen radeln wandern segeln rudern schwimmen tauchen parken tanken bremsen hupen überholen abbiegen anhalten ' +
      'aussteigen einsteigen umsteigen ankommen abfahren abfliegen landen starten packen auspacken buchen übernachten besichtigen fotografieren ',
    'Arbeit und Berufe':
      'Arbeit Beruf Job Ausbildung Lehre Studium Praktikum Bewerbung Lebenslauf Vorstellungsgespräch Chef Chefin Kollege Kollegin Team Firma ' +
      'Betrieb Unternehmen Büro Werkstatt Fabrik Labor Gehalt Lohn Geld Euro Cent Münze Schein Konto Steuer Rente Urlaubstag Feierabend Schicht ' +
      'Überstunde Besprechung Termin Kalender Akte Formular Unterschrift Vertrag Kunde Kundin Auftrag Lieferung Paket Bestellung Lager Ware Preis ' +
      'Angebot Rabatt Kassenzettel Verkäufer Verkäuferin Kassierer Kassiererin Bäcker Bäckerin Koch Köchin Metzger Friseurin Gärtner Gärtnerin ' +
      'Bauer Bäuerin Landwirt Landwirtin Tischler Tischlerin Schreiner Elektriker Elektrikerin Klempner Installateur Maler Malerin Maurer ' +
      'Dachdecker Mechaniker Mechanikerin Schlosser Schneider Schneiderin Polizist Polizistin Feuerwehrmann Feuerwehrfrau Soldat Soldatin Pilot ' +
      'Kapitän Matrose Lokführer Busfahrer Busfahrerin Taxifahrer Briefträger Postbote Bibliothekar Bibliothekarin Erzieher Erzieherin Lehrkraft ' +
      'Professor Professorin Forscher Forscherin Wissenschaftler Wissenschaftlerin Ingenieur Ingenieurin Architekt Architektin Programmierer ' +
      'Programmiererin Informatiker Informatikerin Journalist Journalistin Reporter Fotograf Fotografin Künstler Künstlerin Musiker Musikerin ' +
      'Sänger Sängerin Schauspieler Schauspielerin Tänzer Tänzerin Autor Autorin Schriftsteller Übersetzer Dolmetscher Anwalt Anwältin Richter ' +
      'Richterin Apotheker Apothekerin Tierpfleger Pfleger Pflegerin Hebamme Sekretär Sekretärin Kaufmann Kauffrau Bankkaufmann Steuerberater ' +
      'Hausmeisterin Reinigungskraft Handwerker Handwerkerin Meister Meisterin Lehrling Azubi arbeiten schaffen verdienen sparen ausgeben kaufen ' +
      'verkaufen bezahlen liefern bestellen planen organisieren telefonieren schreiben drucken kopieren scannen ablegen sortieren unterschreiben ' +
      'bewerben einstellen kündigen anfangen aufhören reparieren bauen herstellen produzieren verpacken prüfen kontrollieren beraten verhandeln ' +
      'entscheiden leiten ',
    'Computer und Technik':
      'Computer Rechner Laptop Notebook Tablet Smartphone Handy Telefon Bildschirm Monitor Tastatur Taste Maus Mauspad Drucker Scanner Lautsprecher ' +
      'Kopfhörer Mikrofon Kamera Webcam Ladekabel Ladegerät Akku Stecker Anschluss Festplatte Speicher Arbeitsspeicher Prozessor Grafikkarte Lüfter ' +
      'Gehäuse Netzteil Platine Chip Router Modem Netzwerk Internet Netz Funk Signal Empfang Verbindung Datei Ordner Dokument Programm Anwendung ' +
      'App Software Hardware Betriebssystem Browser Webseite Startseite Suchmaschine Suche Link Adresse Passwort Kennwort Benutzername Konto Profil ' +
      'Anmeldung Abmeldung Nachricht Mail Postfach Anhang Betreff Empfänger Absender Chat Video Foto Bild Datei Download Upload Update Sicherung ' +
      'Backup Virus Schadsoftware Firewall Daten Datenschutz Speicherplatz Wolke Cloud Server Code Programmierung Algorithmus Befehl Fehler Absturz ' +
      'Neustart Menü Fenster Symbol Taskleiste Desktop Mauszeiger Cursor Klick Doppelklick Textfeld Schaltfläche Knopf Schieberegler Einstellung ' +
      'Lautstärke Helligkeit Akkuladung Bildschirmschoner Sperrbildschirm Tastenkürzel Leertaste Eingabetaste Rücktaste Umschalttaste ' +
      'Feststelltaste Tabulator Pfeiltaste Funktionstaste Zahlenblock Roboter Maschine Gerät Technik Erfindung Batterie Strom Spannung Schaltung ' +
      'Sensor Display Lautsprecherbox Fernseher Fernbedienung Radio Spielkonsole Controller Spiel Level Punktestand Rekord Highscore Spieler ' +
      'Spielerin speichern laden öffnen schließen löschen kopieren einfügen ausschneiden drucken suchen finden klicken tippen wischen scrollen ' +
      'zoomen markieren verschieben umbenennen installieren deinstallieren aktualisieren starten beenden anmelden abmelden einloggen ausloggen ' +
      'senden empfangen teilen hochladen herunterladen verbinden trennen laden aufladen programmieren hacken surfen streamen chatten posten liken ' +
      'folgen digital online offline drahtlos kabellos schnell langsam sicher unsicher geheim privat öffentlich ',
    'Freizeit, Sport und Musik':
      'Freizeit Hobby Spiel Sport Fußball Handball Basketball Volleyball Tennis Tischtennis Badminton Hockey Eishockey Golf Rugby Baseball ' +
      'Leichtathletik Turnen Gymnastik Schwimmen Tauchen Surfen Segeln Rudern Reiten Radfahren Laufen Joggen Wandern Klettern Bergsteigen Skifahren ' +
      'Snowboard Schlittschuh Schlitten Rodeln Eislaufen Inliner Skateboard Tanzen Ballett Judo Karate Boxen Ringen Fechten Bogenschießen Yoga ' +
      'Training Trainer Trainerin Mannschaft Verein Spieler Torwart Torhüterin Schiedsrichter Schiedsrichterin Tor Treffer Punkt Sieg Niederlage ' +
      'Unentschieden Spielstand Halbzeit Verlängerung Elfmeter Ecke Freistoß Abseits Foul Pfiff Pokal Medaille Urkunde Meisterschaft Turnier ' +
      'Wettkampf Rennen Ziel Start Ziellinie Rekord Stoppuhr Ball Schläger Netz Korb Seil Matte Reck Barren Ringe Kasten Sprungbrett Trikot ' +
      'Turnschuh Sporthose Schwimmbrille Taucherbrille Flossen Musik Lied Song Melodie Rhythmus Takt Ton Note Notenblatt Chor Band Orchester ' +
      'Konzert Bühne Instrument Klavier Gitarre Geige Cello Flöte Blockflöte Trompete Posaune Saxofon Klarinette Trommel Schlagzeug Harfe Akkordeon ' +
      'Mundharmonika Xylofon Triangel Lautstärke Kopfhörer Lieblingslied Tanz Theater Film Serie Kino Fernsehen Buch Roman Hörspiel Hörbuch Podcast ' +
      'Zeitschrift Comic Malen Zeichnen Basteln Handarbeit Stricken Häkeln Nähen Fotografieren Gärtnern Kochen Backen Angeln Camping Picknick ' +
      'Ausflug Freibad Zoo Tierpark Freizeitpark Achterbahn Karussell Riesenrad Zirkus Clown Zauberer Jongleur Akrobat Spielabend Brettspiel Schach ' +
      'Dame Mühle Domino Würfelspiel Rätsel Kreuzworträtsel Quiz trainieren üben spielen gewinnen verlieren siegen kämpfen werfen fangen schießen ' +
      'treten köpfen dribbeln passen springen hüpfen klettern turnen tauchen joggen tanzen singen musizieren trommeln pfeifen klatschen jubeln ' +
      'anfeuern ',
    'kleine Wörter':
      'ich du er sie es wir ihr mich dich sich uns euch mir dir ihm ihn ihnen mein dein sein unser euer meine deine seine ihre unsere eure der die ' +
      'das den dem des ein eine einer einem einen kein keine nicht nie nichts etwas alles viel viele wenig wenige mehr meist oft selten immer ' +
      'manchmal heute gestern morgen jetzt bald dann danach vorher nachher später früher sofort gleich noch schon erst wieder hier dort da drin ' +
      'draußen oben unten vorn hinten links rechts mitten überall nirgends irgendwo woher wohin wo wer was wie warum weshalb wann welche welcher ' +
      'welches wem wen wessen und oder aber denn doch sondern weil dass ob wenn als bis seit während damit obwohl nachdem bevor sobald falls also ' +
      'sonst trotzdem deshalb darum außerdem auch nur sogar fast ganz sehr zu so ja nein vielleicht gern gerne leider bitte danke hallo tschüss mit ' +
      'ohne für gegen um durch über unter neben zwischen vor hinter an auf in aus bei nach von zum zur vom beim im am ins ans aufs durchs fürs ab ' +
      'je pro per bis ob bloß eben halt mal wohl zwar eher genau etwa rund knapp kaum beinahe ziemlich wirklich echt total völlig recht allein ' +
      'zusammen gemeinsam einzeln zuerst zuletzt endlich plötzlich langsam schnell leise laut weg hin her heim fort zurück vorbei voraus entlang ' +
      'hinauf hinunter herein heraus hinüber herüber darauf daran darin damit dafür dagegen davon dazu dabei dahin daher deswegen inzwischen ' +
      'jedenfalls übrigens nämlich ebenfalls gleichfalls niemals jemals immerhin bisher seitdem neulich nachts morgens mittags abends tagsüber ' +
      'montags sonntags täglich wöchentlich jährlich stündlich einmal zweimal dreimal null eins zwei drei vier fünf sechs sieben acht neun zehn elf ' +
      'zwölf dreizehn vierzehn fünfzehn sechzehn siebzehn achtzehn neunzehn zwanzig dreißig vierzig fünfzig sechzig siebzig achtzig neunzig hundert ' +
      'tausend Million Milliarde erste zweite dritte vierte fünfte letzte halb Hälfte Viertel Drittel Dutzend Paar paar beide jeder jede jedes alle ' +
      'manche einige mehrere andere anderer anderes solche diese dieser dieses jene jener selbst selber niemand jemand jedermann man ',
    'Zeit und Kalender':
      'Zeit Uhrzeit Datum Kalender Termin Moment Augenblick Sekunde Minute Viertelstunde Stunde Vormittag Tag Woche Monat Quartal Jahr Jahrzehnt ' +
      'Jahrtausend Zukunft Vergangenheit Gegenwart Anfang Ende Mitte Beginn Schluss Montag Dienstag Mittwoch Donnerstag Freitag Samstag Sonnabend ' +
      'Sonntag Januar Februar März April Mai Juni Juli August September Oktober November Dezember Werktag Wochentag Ruhetag Ferientag Schultag ' +
      'Arbeitstag Geburtsdatum Jubiläum Jahrestag Frist Wartezeit Mittagspause Kaffeepause Frühschicht Spätschicht Nachtschicht Zeitplan ' +
      'Stundenzeiger Minutenzeiger Sekundenzeiger Sanduhr Sonnenuhr Armbanduhr Kuckucksuhr Wanduhr Weckzeit pünktlich unpünktlich rechtzeitig ' +
      'verspätet früh spät heutig gestrig morgig damalig jetzig künftig bisherig ',
    'Verben':
      'sein haben werden können müssen dürfen sollen wollen mögen machen tun geben nehmen bringen holen legen stellen setzen liegen stehen sitzen ' +
      'hängen kommen gehen laufen fahren bleiben ziehen drücken schieben heben tragen halten lassen finden suchen verlieren gewinnen sehen schauen ' +
      'gucken blicken hören horchen lauschen sagen sprechen reden erzählen berichten fragen antworten rufen nennen heißen zeigen erklären ' +
      'beschreiben glauben meinen denken wissen kennen lernen lehren verstehen vergessen erinnern merken bemerken beachten achten wählen ' +
      'entscheiden beginnen anfangen aufhören enden schließen öffnen warten hoffen wünschen brauchen benutzen nutzen verwenden versuchen probieren ' +
      'schaffen gelingen klappen passieren geschehen entstehen verschwinden erscheinen wirken scheinen bedeuten gehören fehlen stimmen gelten ' +
      'passen reichen dauern kosten zahlen leihen borgen mieten tauschen wechseln ändern verändern bewegen drehen wenden schwingen werfen schmeißen ' +
      'fangen greifen packen fassen berühren streicheln kitzeln kratzen beißen schlagen stoßen treten springen fallen stürzen stolpern rutschen ' +
      'gleiten fliegen schweben steigen sinken klettern kriechen krabbeln schleichen eilen hetzen bummeln schlendern spazieren marschieren wohnen ' +
      'leben sterben wachsen altern kümmern sorgen pflegen schützen retten helfen unterstützen begleiten führen folgen treffen begegnen grüßen ' +
      'winken nicken lächeln lachen kichern grinsen weinen schluchzen seufzen stöhnen jammern meckern schimpfen loben danken bitten betteln bieten ' +
      'anbieten bekommen erhalten kriegen schicken senden schreiben lesen malen zeichnen rechnen zählen messen wiegen schätzen raten zielen treffen ' +
      'bauen basteln schneiden kleben nähen reparieren putzen waschen spülen wischen fegen saugen räumen aufräumen ordnen sortieren stapeln füllen ' +
      'leeren gießen schütten kippen mischen rühren kneten formen drucken stempeln kopieren falten knicken reißen brechen zerbrechen biegen dehnen ' +
      'strecken wickeln binden knoten schnüren öffnen verschließen sperren verstecken entdecken erforschen untersuchen beobachten vergleichen ' +
      'erfinden entwickeln gestalten planen vorbereiten üben trainieren verbessern schaffen erreichen erledigen beenden vollenden ging gingen ' +
      'gegangen kam kamen gekommen sah sahen gesehen gab gaben gegeben nahm nahmen genommen fand fanden gefunden lief liefen gelaufen fuhr fuhren ' +
      'gefahren war waren gewesen hatte hatten gehabt wurde wurden geworden konnte konnten gekonnt musste mussten gemusst durfte wollte sollte ' +
      'mochte machte gemacht sagte gesagt fragte gefragt spielte gespielt lernte gelernt schrieb schrieben geschrieben las lasen gelesen sprach ' +
      'sprachen gesprochen trank getrunken aß gegessen schlief geschlafen stand gestanden saß gesessen lag gelegen dachte gedacht wusste gewusst ' +
      'brachte gebracht rief gerufen half geholfen traf getroffen sprang gesprungen schwamm geschwommen flog geflogen fiel gefallen hielt gehalten ' +
      'ließ gelassen zog gezogen trug getragen warf geworfen sang gesungen begann begonnen gewann gewonnen verlor verloren vergaß vergessen ' +
      'verstand verstanden bekam bekommen blieb geblieben stieg gestiegen schnitt geschnitten gehe gehst geht komme kommst kommt sehe siehst sieht ' +
      'gebe gibst gibt nehme nimmst nimmt lese liest spreche sprichst spricht laufe läufst läuft fahre fährst fährt habe hast hat bin bist ist sind ' +
      'seid kann kannst muss musst darf darfst will willst soll sollst mag magst weiß weißt werde wirst wird ',
    'Adjektive':
      'gut schlecht schön hässlich neu alt jung groß klein lang kurz hoch tief breit schmal dick dünn schwer leicht hart weich glatt rau spitz ' +
      'stumpf rund eckig gerade krumm schief flach steil voll leer offen zu ganz kaputt heil sauber schmutzig dreckig ordentlich unordentlich nass ' +
      'trocken warm kalt heiß kühl hell dunkel laut leise schnell langsam früh spät nah fern weit eng teuer billig günstig reich arm stark schwach ' +
      'mutig ängstlich feige tapfer klug schlau dumm weise witzig lustig komisch ernst traurig fröhlich glücklich froh zufrieden unzufrieden wütend ' +
      'sauer böse lieb nett freundlich unfreundlich höflich frech brav artig wild ruhig still unruhig nervös entspannt gelassen müde munter wach ' +
      'fleißig faul ehrlich gerecht ungerecht fair streng locker geduldig ungeduldig hilfsbereit großzügig geizig neugierig interessant langweilig ' +
      'spannend aufregend gefährlich sicher vorsichtig leichtsinnig richtig falsch wahr möglich unmöglich wichtig unwichtig nötig nützlich ' +
      'praktisch einfach schwierig kompliziert leicht bekannt unbekannt berühmt beliebt fremd eigen gleich ähnlich anders verschieden bunt farbig ' +
      'durchsichtig glänzend matt sauer süß frisch alt modern altmodisch typisch normal seltsam merkwürdig sonderbar besonders wunderbar herrlich ' +
      'toll super prima klasse genial fantastisch großartig schrecklich furchtbar fürchterlich schlimm übel ekelhaft angenehm unangenehm bequem ' +
      'gemütlich gesellig einsam allein beschäftigt frei fertig bereit pünktlich genau ungefähr deutlich klar unklar sichtbar unsichtbar natürlich ' +
      'künstlich echt unecht lebendig tot gesund wertvoll kostbar kostenlos selbstständig unabhängig freiwillig ehrgeizig zuverlässig vernünftig ' +
      'verantwortlich aufmerksam rücksichtsvoll sportlich musikalisch kreativ sparsam ordentlich gründlich sorgfältig schlampig flink geschickt ' +
      'ungeschickt kräftig zart sanft grob fein scharf mild salzig stürmisch heimlich öffentlich geheim berühmt sonnig schattig luftig staubig ' +
      'sandig steinig felsig grasig hügelig bergig waldig eisig frostig neblig matschig rutschig glitschig klebrig flauschig kuschelig weich ' +
      'stachelig haarig wollig seidig samtig hölzern eisern golden silbern gläsern steinern ',
    'Gefühle und Gedanken':
      'Gedanke Idee Meinung Ansicht Wunsch Traum Ziel Plan Absicht Entscheidung Wahl Möglichkeit Chance Gelegenheit Problem Schwierigkeit Lösung ' +
      'Grund Ursache Folge Wirkung Sinn Zweck Bedeutung Wert Wahrheit Lüge Geheimnis Rätsel Zufall Schicksal Erfolg Misserfolg Fehler Irrtum ' +
      'Erfahrung Erinnerung Gedächtnis Fantasie Vorstellung Gefühl Empfindung Laune Spaß Vergnügen Langeweile Neugier Interesse Begeisterung ' +
      'Aufregung Spannung Überraschung Erstaunen Schreck Furcht Panik Sorge Kummer Schmerz Leid Trost Mitleid Mitgefühl Zuneigung Sympathie ' +
      'Freundlichkeit Höflichkeit Ehrlichkeit Gerechtigkeit Fairness Mut Feigheit Geduld Ungeduld Fleiß Faulheit Ordnung Chaos Ruhe Stille Lärm ' +
      'Frieden Krieg Freiheit Sicherheit Gefahr Risiko Schutz Glück Unglück Zufriedenheit Erleichterung Sehnsucht Heimweh Fernweh Eifersucht Wut ' +
      'Zorn Ärger Enttäuschung Hoffnung Zuversicht Selbstvertrauen Selbstbewusstsein Verantwortung Pflicht Recht Regel Gesetz Verbot Erlaubnis ' +
      'Versprechen Wette Vorteil Nachteil Unterschied Gemeinsamkeit Beispiel Ausnahme Hinweis Tipp Rat Ratschlag Warnung Bitte Dank Entschuldigung ' +
      'Lob Kritik Kompliment Witz Scherz Spott Humor ',
    'Gesellschaft und Alltag':
      'Gesellschaft Staat Land Bundesland Regierung Parlament Wahl Stimme Partei Politik Politiker Politikerin Bürgermeister Bürgermeisterin ' +
      'Gericht Gesetz Polizei Feuerwehr Behörde Amt Antrag Formular Ausweis Pass Führerschein Gebühr Steuer Versicherung Vertrag Miete Rechnung ' +
      'Mahnung Überweisung Kontoauszug Bankkarte Kreditkarte Geldbeutel Kleingeld Wechselgeld Sparschwein Taschengeld Spende Verein Mitglied ' +
      'Mitgliedschaft Ehrenamt Nachbarschaftshilfe Gemeinschaft Gruppe Kreis Clique Treffen Versammlung Sitzung Konferenz Veranstaltung Ausstellung ' +
      'Messe Markt Flohmarkt Wochenmarkt Jahrmarkt Kirmes Volksfest Umzug Festzug Feuerwerk Zeitung Nachrichten Meldung Bericht Artikel Schlagzeile ' +
      'Interview Umfrage Sendung Programm Werbung Plakat Anzeige Prospekt Brief Paket Päckchen Briefmarke Umschlag Absender Empfänger Postleitzahl ' +
      'Ort Wohnort Straßenname Hausnummer Telefonat Anruf Rückruf Anrufbeantworter Sprachnachricht Kurznachricht Gespräch Unterhaltung Diskussion ' +
      'Streitgespräch Verhandlung Einigung Kompromiss Abstimmung Mehrheit Minderheit Umwelt Klimawandel Energiewende Stromverbrauch Wasserverbrauch ' +
      'Müllabfuhr Altpapier Altglas Pfand Pfandflasche Mehrweg Einweg Verpackung Plastiktüte Stoffbeutel Nachhaltigkeit Fahrgemeinschaft Carsharing ' +
      'Bahncard Monatskarte Schülerausweis Bibliotheksausweis Mitgliedsausweis Eintrittskarte Kinokarte Konzertkarte Sitzplatz Stehplatz ' +
      'Warteschlange Schlange Eingang Ausgang Notausgang Treppenhaus Rolltreppe Fahrstuhl Toilette Garderobe Information Auskunft Fundbüro ' +
      'Kundendienst Beschwerde Umtausch Garantie Quittung Kassenbon ',
    'Verben mit Vorsilben':
      'abgeben abholen ablegen abnehmen abschalten abschließen absagen abwarten anfangen ankommen anmachen anrufen ansehen anziehen anpassen ' +
      'anschalten aufbauen aufmachen aufpassen aufräumen aufschreiben aufstehen aufwachen ausmachen ausprobieren aussuchen ausschalten aussteigen ' +
      'austrinken ausziehen beibringen beitreten bekommen beginnen begreifen behalten behaupten beruhigen beschäftigen beschließen beschweren ' +
      'besorgen bestehen bestellen besuchen betreten bewegen bewerten bezahlen eingeben einkaufen einladen einpacken einschalten einschlafen ' +
      'einsteigen eintragen einziehen empfehlen empfangen entdecken entfernen entlassen entscheiden entschuldigen entspannen enttäuschen entwickeln ' +
      'erfahren erfinden erholen erkennen erklären erlauben erleben erledigen ermöglichen erraten erreichen erschrecken ersetzen erwarten erzählen ' +
      'festhalten feststellen fortsetzen freuen herstellen herausfinden hinlegen hinsetzen loslassen mitbringen mitkommen mitmachen mitnehmen ' +
      'nachdenken nachmachen nachschauen umdrehen umfallen umziehen unterbrechen unterhalten unterrichten unterscheiden unterschreiben untersuchen ' +
      'verabreden verabschieden verbinden verbieten verbrauchen verbringen verdienen vereinbaren vergleichen verhindern verkaufen verlassen ' +
      'verletzen verlieben verpassen verraten versprechen verstecken versuchen verteilen vertrauen verwechseln verzeihen vorbereiten vorlesen ' +
      'vorschlagen vorstellen wegfahren weggehen wegwerfen weitermachen wiederholen zubereiten zuhören zumachen zurückgeben zurückkommen ' +
      'zusammenarbeiten zusammenfassen zustimmen zuschauen ',
    'Mehrzahl':
      'Häuser Wohnungen Zimmer Küchen Türen Fenster Wände Dächer Treppen Gärten Bäume Blumen Blätter Äste Wurzeln Wälder Wiesen Felder Berge Täler ' +
      'Flüsse Seen Meere Inseln Steine Felsen Wolken Sterne Planeten Tiere Hunde Katzen Pferde Kühe Schweine Schafe Ziegen Hühner Enten Gänse Vögel ' +
      'Fische Mäuse Hasen Bären Wölfe Füchse Löwen Affen Elefanten Schlangen Frösche Käfer Bienen Ameisen Spinnen Schmetterlinge Menschen Leute ' +
      'Männer Frauen Kinder Jungen Mädchen Eltern Brüder Schwestern Freunde Freundinnen Lehrer Lehrerinnen Schüler Schülerinnen Nachbarn Gäste ' +
      'Bücher Hefte Stifte Blätter Seiten Wörter Sätze Texte Briefe Bilder Fotos Lieder Spiele Bälle Puppen Autos Busse Züge Räder Schiffe Boote ' +
      'Flugzeuge Straßen Wege Brücken Städte Dörfer Länder Schulen Klassen Stunden Tage Wochen Monate Jahre Minuten Sekunden Zahlen Punkte Tore ' +
      'Fehler Fragen Antworten Aufgaben Hände Füße Finger Zehen Augen Ohren Nasen Zähne Haare Beine Arme Köpfe Tische Stühle Betten Schränke Regale ' +
      'Lampen Teller Tassen Gläser Flaschen Löffel Gabeln Messer Töpfe Äpfel Birnen Bananen Kartoffeln Tomaten Gurken Möhren Eier Brote Brötchen ' +
      'Kuchen Kekse Nüsse Beeren Kirschen Erdbeeren Trauben Schuhe Socken Hosen Jacken Hemden Kleider Mützen Handschuhe Taschen Schlüssel Computer ' +
      'Tasten Dateien Ordner Programme Nachrichten Geräte Kabel Akkus ',
    'Zusammengesetzte Wörter':
      'Haustür Hausaufgabe Hausschuh Hausnummer Haustier Kinderzimmer Kinderbuch Kinderwagen Kinderarzt Spielzeugauto Spielplatz Spielregel ' +
      'Spielfeld Fußballplatz Fußballspiel Fußballschuh Handball Handtuch Handschuh Handbremse Handwerk Tischdecke Tischtennisball Stuhlbein ' +
      'Bettdecke Kopfkissen Kopfhörer Kopfschmerz Zahnbürste Zahnpasta Zahnarztpraxis Haarbürste Haarspange Haargummi Sonnenbrille Sonnencreme ' +
      'Sonnenschirm Sonnenblume Mondlicht Sternenhimmel Regenschirm Regenjacke Regenwolke Regenwasser Schneemann Schneeball Schneeflocke ' +
      'Schneesturm Eiswürfel Eiszapfen Eisdiele Eisbecher Eisbär Wintermantel Winterreifen Sommerferien Sommertag Herbstlaub Frühlingsblume ' +
      'Gartenzaun Gartenarbeit Blumenwiese Blumenstrauß Baumhaus Baumstamm Waldweg Wanderweg Radweg Fahrradhelm Fahrradschloss Fahrradkorb ' +
      'Autoschlüssel Autobahn Autofahrt Busfahrt Zugfahrt Bahnfahrt Schiffsreise Flugreise Reisebüro Reisetasche Reiseführer Urlaubsfoto Urlaubsort ' +
      'Strandkorb Strandtuch Sandburg Muschelschale Seestern Leuchtturm Hafenstadt Großstadt Stadtplan Stadtbibliothek Stadtmauer Marktstand ' +
      'Wochenmarkt Supermarktkasse Einkaufsliste Einkaufstasche Geldschein Geldbeutel Sparbuch Taschengeld Geburtstagskuchen Geburtstagsfeier ' +
      'Geburtstagsgeschenk Weihnachtsmarkt Weihnachtsgeschenk Osternest Faschingskostüm Klassenfahrt Klassenzimmer Klassenarbeit Klassensprecher ' +
      'Schulhof Schulweg Schulbus Schultag Schulfest Schulgarten Pausenbrot Pausenglocke Stundenplan Lieblingsfach Mathebuch Matheaufgabe ' +
      'Deutschheft Englischbuch Wörterbuch Bilderbuch Tagebuch Notizbuch Kochbuch Telefonbuch Bleistiftspitzer Farbkasten Malkasten Wasserfarbe ' +
      'Zeichenblock Turnbeutel Sportunterricht Sportplatz Sportverein Schwimmbad Schwimmbecken Schwimmflügel Sprungturm Badehose Badetuch ' +
      'Wasserball Wasserglas Wasserflasche Wasserhahn Wasserkocher Kaffeetasse Teekanne Teebeutel Kühlschranktür Küchentisch Küchenmesser ' +
      'Brotmesser Frühstücksei Mittagspause Abendbrot Nachttischlampe Schlafzimmertür Badezimmer Wohnzimmerlampe Fernsehsendung Fernbedienung ' +
      'Computerspiel Computermaus Bildschirmfoto Handyhülle Ladekabel Kopfhörerbuchse Passwortmanager Tastaturkürzel Leertaste Druckerpapier ' +
      'Briefumschlag Briefkasten Postbote Paketdienst Lieferwagen Feuerwehrauto Polizeiwache Krankenhausbett Arzttermin Tierarztpraxis Hundeleine ' +
      'Katzenfutter Vogelhaus Vogelnest Hühnerstall Pferdestall Kuhstall Bauernhof Obstbaum Apfelbaum Kirschbaum Weihnachtsbaum Tannenzweig ' +
      'Kastanienbaum Eichenblatt Löwenzahnblüte Gänseblümchenwiese Marienkäferpunkt Schmetterlingsflügel Bienenstock Ameisenhaufen Spinnennetz ' +
      'Froschteich Ententeich Gartenteich Fischteich Goldfischglas ',
    'Länder und Orte':
      'Deutschland Österreich Schweiz Frankreich Italien Spanien Portugal England Irland Schottland Niederlande Holland Belgien Luxemburg Dänemark ' +
      'Schweden Norwegen Finnland Island Polen Tschechien Ungarn Griechenland Türkei Kroatien Rumänien Bulgarien Russland Ukraine Amerika Kanada ' +
      'Mexiko Brasilien Argentinien Chile Peru China Japan Korea Indien Thailand Vietnam Ägypten Marokko Kenia Australien Neuseeland Berlin Hamburg ' +
      'München Köln Frankfurt Stuttgart Dresden Leipzig Bremen Hannover Wien Zürich Bern Paris London Rom Madrid Lissabon Prag Athen Ostsee Nordsee ' +
      'Alpen Rhein Donau Elbe Bodensee Schwarzwald Harz Atlantik Pazifik Mittelmeer ',
    'Weitere Alltagswörter':
      'Ding Sache Teil Stück Art Sorte Form Größe Gewicht Länge Breite Höhe Tiefe Menge Anzahl Rest Hälfte Ganze Mitte Seite Ecke Kante Rand Spitze ' +
      'Loch Lücke Riss Fleck Spur Weg Ziel Platz Raum Ort Stelle Lage Richtung Abstand Entfernung Nähe Ferne Inhalt Thema Grundlage Anleitung ' +
      'Hinweisschild Gebrauchsanweisung Bedienung Taste Griff Henkel Deckel Verschluss Etikett Aufkleber Stempel Zettelkasten Pinnwand ' +
      'Kalenderblatt Terminkalender Notizzettel Einkaufszettel Wunschzettel Glückwunschkarte Ansichtskarte Fotoalbum Bilderrahmen Spieluhr ' +
      'Schmuckkästchen Werkzeugkasten Nähkasten Erste Hilfe Verbandskasten Taschentuch Papiertaschentuch Küchenrolle Toilettenpapier Zahnseide ' +
      'Duschgel Shampoo Haarshampoo Bodylotion Creme Lippenstift Parfüm Waschpulver Weichspüler Müllbeutel Gefrierbeutel Alufolie Frischhaltefolie ' +
      'Backpapier Streichholz Feuerzeug Kerzenständer Teelicht Laterne Fackel Lagerfeuer Grillkohle Brennholz Holz Metall Eisen Stahl Kupfer Gold ' +
      'Silber Plastik Kunststoff Gummi Glas Porzellan Keramik Beton Ziegel Marmor Papier Pappe Karton Wolle Leder Stoff Seil Schnur Draht Kette ',
    'Steigerungen':
      'besser beste schlechter größer größte kleiner kleinste länger längste kürzer höher höchste tiefer breiter schmaler dicker dünner schwerer ' +
      'leichter härter weicher wärmer kälter heißer kühler heller dunkler lauter leiser schneller schnellste langsamer früher später näher weiter ' +
      'teurer billiger stärker schwächer klüger jünger älter neuer schöner lieber mehr meisten weniger wenigsten öfter netter lustiger fröhlicher ' +
      'ruhiger wichtiger einfacher schwieriger ',
    'Verbformen':
      'spiele spielst spielt spielen lerne lernst lernt lernen mache machst macht frage fragst fragt sage sagst sagt kaufe kaufst kauft koche ' +
      'kochst kocht backe backst backt male malst malt tanze tanzt singe singst singt schreibe schreibst schreibt rechne rechnest rechnet arbeite ' +
      'arbeitest arbeitet warte wartest wartet finde findest findet suche suchst sucht brauche brauchst braucht kenne kennst kennt denke denkst ' +
      'denkt wohne wohnst wohnt höre hörst hört schaue schaust schaut helfe hilfst hilft esse isst trinke trinkst trinkt schlafe schläfst schläft ' +
      'rufe rufst ruft renne rennst rennt springe springst springt schwimme schwimmst schwimmt fliege fliegst fliegt bleibe bleibst bleibt treffe ' +
      'triffst trifft werfe wirfst wirft fange fängst fängt halte hältst hält trage trägst trägt wasche wäschst wäscht öffne öffnest öffnet ' +
      'schließe schließt beginne beginnst beginnt verstehe verstehst versteht vergesse vergisst erkläre erklärst erklärt erzähle erzählst erzählt ' +
      'bezahle bezahlst bezahlt besuche besuchst besucht spielte spielten lernte lernten machte machten kaufte kauften wohnte wohnten hörte hörten ' +
      'wartete warteten arbeitete arbeiteten rannte rannten dachte dachten brachte brachten kannte kannten gelernt gekauft gewohnt gehört gewartet ' +
      'gearbeitet gerannt gekannt gebacken gekocht gemalt getanzt gesagt geöffnet geschlossen begonnen verstanden erklärt erzählt bezahlt besucht ' +
      'geholfen getroffen geworfen gefangen gehalten gewaschen geschwommen gesprungen geflogen geblieben gegessen getrunken geschlafen geschrieben ' +
      'gelesen gesprochen gesehen gegeben genommen gefunden gelaufen gefahren ',
    'Natur und Wetter mehr':
      'Sonnenstrahl Mondschein Sternschnuppe Polarstern Morgenrot Abendrot Wolkenbruch Nieselregen Platzregen Regentropfen Schneedecke Glatteis ' +
      'Raureif Hitzewelle Kältewelle Wetterbericht Wettervorhersage Thermometer Luftdruck Windrichtung Windstärke Sturmflut Hochwasser ' +
      'Überschwemmung Dürre Waldbrand Erdbeben Lawine Erdrutsch Flussufer Meeresgrund Meeresspiegel Wellenreiten Strandgut Treibholz Seetang ' +
      'Sanddüne Wattenmeer Ebbe Flut Gezeiten Strömung Brandung Klippe Steilküste Fjord Gebirge Bergkette Bergsee Bergwiese Almhütte Gipfelkreuz ' +
      'Talsohle Hochebene Flachland Tiefland Ackerland Weideland Kornfeld Maisfeld Rapsfeld Sonnenblumenfeld Obstwiese Streuobstwiese Laubwald ' +
      'Nadelwald Mischwald Urwald Baumkrone Blätterdach Unterholz Waldboden Moospolster Pilzkorb Beerenstrauch Brombeere Johannisbeere Stachelbeere ' +
      'Preiselbeere Holunder Hagebutte Eichel Bucheckern Tannenzapfen Kiefernnadel Harz Borke Jahresring Baumstumpf ',
    'Tiere mehr':
      'Hundewelpe Katzenbaby Fohlen Lämmchen Zicklein Ferkelchen Entenküken Kaulquappe Larve Made Engerling Assel Tausendfüßler Ohrwurm ' +
      'Nacktschnecke Weinbergschnecke Blattlaus Wanze Stubenfliege Schmeißfliege Pferdebremse Gottesanbeterin Feuersalamander Blindschleiche ' +
      'Ringelnatter Kreuzotter Zauneidechse Laubfrosch Erdkröte Wasserfrosch Grasfrosch Bachforelle Karpfen Hecht Barsch Aal Stör Lachsforelle ' +
      'Scholle Kabeljau Makrele Sardine Sardelle Tunfisch Schwertfisch Rochen Seeigel Seeanemone Koralle Krill Plankton Pottwal Orca Blauwal ' +
      'Buckelwal Narwal Seelöwe Pelikan Kormoran Kranich Wildgans Graugans Stockente Haubentaucher Eisvogel Zaunkönig Buchfink Grünfink Distelfink ' +
      'Stieglitz Gimpel Dompfaff Kleiber Star Drossel Lerche Nachtigall Kuckuck Wiedehopf Kauz Waldkauz Schleiereule Steinadler Seeadler Fischadler ' +
      'Rotmilan Mäusebussard Turmfalke Wanderfalke Uhu Murmeltier Gämse Steinbock Alpaka Lama Yak Bison Elch Rentier Eisfuchs Schneehase Robbenbaby ' +
      'Walbaby ',
    'Haushalt und Technik mehr':
      'Staubtuch Staubwedel Putzeimer Schrubber Kehrblech Handfeger Fensterputzer Spülbürste Topflappen Ofenhandschuh Schürze Kochmütze Messbecher ' +
      'Küchenwaage Nudelholz Ausstechform Backblech Kuchenform Springform Muffinform Eierbecher Salzstreuer Pfeffermühle Zuckerdose Brotkorb ' +
      'Obstschale Butterdose Käseglocke Thermoskanne Isolierflasche Lunchbox Vesperdose Steckdosenleiste Verlängerungskabel Mehrfachstecker ' +
      'Glühlampe Energiesparlampe Lichterkette Schreibtischlampe Bügelbrett Wäschekorb Wäscheständer Kleiderhaken Schuhlöffel Schuhcreme Regenrinne ' +
      'Fallrohr Gartenpforte Pflasterstein Gehwegplatte Laternenpfahl Briefkastenschlüssel Hausschlüssel Fahrradschlüssel Schlüsselbund ' +
      'Schlüsselanhänger Taschenmesser Kompass Fernglas Lupe Mikroskop Teleskop Taschenrechner Lineal Zeichendreieck Winkelmesser Kreisel ',
    'Alltag kurz':
      'Abend Ader Akte Alarm Anker Antrieb Anzahl Apparat Armut Ast Atlas Aussicht Autor Backe Bad Bahn Ballon Band Bart Bau Bauch Becken Beet Berg ' +
      'Beruf Besen Bett Beutel Biene Birne Blick Blitz Block Blut Bogen Bohne Boot Brei Brief Brille Brot Bude Burg Busch Butter Dach Damm Dampf ' +
      'Daumen Deich Delle Dose Draht Duft Dunst Durst Ecke Ehre Eile Eimer Ende Engel Erbe Ernte Esel Fach Faden Fahne Falle Farbe Fass Feder Fee ' +
      'Feind Feld Fell Fest Feuer Film Fisch Flasche Fleck Fluss Flut Folie Form Frost Fuchs Funke Gabel Gang Gans Garn Gast Geist Geld Gift Glanz ' +
      'Glas Glocke Gold Gras Grube Gruß Gurt Hafen Hagel Hahn Hai Haken Halle Hals Hand Harfe Haufen Haut Heft Heim Held Helm Hemd Herd Herz Heu ' +
      'Hof Hose Huhn Hupe Hut Insel Jacke Jagd Kahn Kamm Kante Kappe Kasse Keks Kelle Kern Kette Kiel Kind Kino Kiste Klang Klee Kleid Knie Knopf ' +
      'Koch Kohle Kopf Korb Korn Kost Kraft Kranz Kreis Krug Kuss Lack Lager Lamm Lampe Land Lanze Last Laub Lauf Leben Leder Leim Licht Lied Liste ' +
      'Loch Lohn Los Luft Lust Magen Mahl Mal Mantel Mappe Markt Maske Mast Mauer Maul Meer Mehl Miete Milch Mond Moor Moos Most Motte Mühle Mund ' +
      'Muster Mut Nabel Nacht Nagel Name Narbe Natur Nebel Nest Netz Nudel Nuss Obst Ofen Ohr Onkel Paar Pech Pelz Pfad Pfahl Pfanne Pfau Pferd ' +
      'Pflaume Pilz Platte Post Preis Pult Pumpe Puppe Quark Quelle Rabe Rad Rahmen Rand Rang Rasen Rat Raum Reh Reif Reis Rest Riese Rind Ring ' +
      'Rock Rohr Rolle Rost Rücken Ruder Ruf Ruhe Saal Saat Sack Saft Sage Salat Salbe Salz Samen Sand Satz Sau Schal Schaum Schiff Schild Schirm ' +
      'Schlaf Schloss Schnee Schrank Schuh Schuld Schutz Seil Seite Senf Sieb Silbe Sinn Socke Sofa Sohle Sonne Spaß Speck Spiel Spur Stab Stadt ' +
      'Stall Stamm Staub Stein Stern Stiel Stier Stirn Stock Stoff Strand Strauch Strom Stube Stuhl Sturm Suppe Tag Tal Tanne Tante Tanz Tasse Tat ' +
      'Tau Teich Teig Teil Tisch Topf Tor Torte Traum Treppe Tritt Tropfen Tuch Turm Ufer Uhr Vase Vers Vogel Volk Waage Wache Waffel Wagen Wahl ' +
      'Wald Wand Ware Watte Welle Welt Werk Wert Wiese Wind Wolle Wort Wunde Wurm Wurst Zahl Zahn Zange Zaun Zehe Zeit Zelt Ziege Ziel Zimmer Zoo ' +
      'Zucker Zug Zunge Zweig Zwerg '
  };
  const have = new Set(WORDS);
  Object.values(MORE).join(' ').split(/\s+/).forEach(w => { if (w && !have.has(w)) { have.add(w); WORDS.push(w); } });
})();
