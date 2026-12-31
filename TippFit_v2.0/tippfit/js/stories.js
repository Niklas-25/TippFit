// =====================================================================
// v3.0: GESCHICHTEN für das „Tipp-Abenteuer“ (alle selbst geschrieben)
//
// So schreibst du eine eigene Geschichte:
//   Stories.add('id', '🎩', 'Titel', 'Genre', Schwierigkeit 1–3, 'Kurz worum es geht', 'landschaft', `
//   @start landschaft            ← eine Szene (Name, Bild aus js/scenery.js), die erste Szene ist der Anfang
//   Text zum Abtippen …
//   > Tür öffnen | was dann passiert | ziel          ← Entscheidung: tippen | Erklärung | nächste Szene
//   > Lampe holen | … | ziel +lampe                  ← +lampe merkt sich etwas
//   > Licht machen | … | ziel ?lampe                 ← nur mit Lampe wählbar (!lampe = nur ohne)
//   > Münze werfen | … | ziel1, ziel2                ← Zufall entscheidet
//   @ziel landschaft * 🏆 Name des Endes | Andeutung  ← ein Ende
//   Text …`);
// Im Text: {name} = Hauptfigur, {freund} = beste Freundschaft, {eins|zwei|drei} = zufällige Auswahl,
//          [lampe: Text] nur mit Lampe, [!lampe: Text] nur ohne. Erlaubt sind nur Zeichen der Tastatur.
// Der Test tests/v30.test.js prüft, dass jede Szene erreichbar ist und keine Geschichte hängen bleibt.
// =====================================================================
const Stories = (() => {
  const LIST = [];
  function add(id, icon, title, genre, tier, about, bg, src) {
    const nodes = {}; let n = null, first = null;
    for (const raw of src.split('\n')) {
      const l = raw.trim(); if (!l) continue;
      if (l[0] === '@') {
        const [head, end] = l.slice(1).split(' * '), [key, scene] = head.trim().split(/\s+/);
        n = nodes[key] = { key, bg: scene || bg, t: '', c: [] }; first = first || key;
        if (end) { const [nm, hint] = end.split('|').map(x => x.trim()), sp = nm.indexOf(' '); n.end = { icon: nm.slice(0, sp), name: nm.slice(sp + 1), hint: hint || '' }; }
      } else if (l[0] === '>') {
        const [w, info, go] = l.slice(1).split('|').map(x => x.trim()), c = { w, info, to: [], set: [], need: [], not: [] };
        go.split(/[\s,]+/).forEach(p => { if (!p) return; if (p[0] === '+') c.set.push(p.slice(1)); else if (p[0] === '?') c.need.push(p.slice(1)); else if (p[0] === '!') c.not.push(p.slice(1)); else c.to.push(p); });
        n.c.push(c);
      } else n.t += (n.t ? ' ' : '') + l;
    }
    LIST.push({ id, icon, title, genre, tier, about, bg, nodes, start: first, ends: Object.values(nodes).filter(x => x.end).map(x => x.key) });
  }
  const get = id => LIST.find(x => x.id === id);
  // Platzhalter einsetzen; rnd() liefert 0…1
  function fill(t, { name = 'Kim', freund = 'Mika', flags = [], rnd = Math.random } = {}) {
    return t.replace(/\[(!?)(\w+): ?([^\]]*)\]/g, (m, no, f, x) => (flags.includes(f) !== !!no ? x : ''))
      .replace(/\{(name|freund)\}(s(?![a-zäöüß]))?/g, (m, k, gen) => { const n = k === 'name' ? name : freund; return n + (gen ? (/[sßxz]$/i.test(n) ? "'" : 's') : ''); })
      .replace(/\{([^{}]*\|[^{}]*)\}/g, (m, x) => { const o = x.split('|'); return o[Math.floor(rnd() * o.length) % o.length]; })
      .replace(/\s+/g, ' ').trim();
  }
  return { LIST, add, get, fill };
})();

Stories.add('schule', '🏫', 'Nacht in der Schule', 'Grusel zum Lachen', 1, 'Du bist versehentlich eingeschlossen. Und du bist nicht allein.', 'klasse', `
@start klasse
Es ist {halb zehn|kurz vor zehn|genau zehn} am Abend. Du bist beim Nachsitzen eingeschlafen, und alle anderen sind längst zu Hause. Das Licht im Flur flackert. Dann hörst du ein Geräusch, das nicht in eine leere Schule gehört: Jemand kichert.
> Kichern folgen | mutig in den Flur | flur
> Taschenlampe suchen | erst einmal Licht | lampe +lampe
> Fenster öffnen | nichts wie raus | fenster
@lampe klasse
In der Schublade vom Lehrerpult findest du eine Taschenlampe, einen Apfel und eine Liste mit der Überschrift: Dinge, die nachts lebendig werden. Punkt eins ist durchgestrichen. Punkt zwei lautet: der Kopierer.
> Kopierer besuchen | im ersten Stock | kopierer
> Apfel essen | du hast Hunger | apfel
> Flur betreten | mit Licht viel besser | flur
@apfel klasse * 🍎 Schneewittchens Nachbar | Manche Dinge in Lehrerpulten sollte man nicht essen.
Der Apfel schmeckt nach Kreide und ein bisschen nach Erdkunde. Plötzlich kennst du alle Hauptstädte der Welt, kannst aber deinen eigenen Namen nicht mehr buchstabieren. Am Morgen findet dich der Hausmeister. Du begrüßt ihn auf Isländisch.
@flur klasse
Der Flur ist lang und kalt. An der Wand hängen die Klassenfotos der letzten fünfzig Jahre. Auf jedem einzelnen Bild steht hinten links dasselbe Mädchen mit Zöpfen. [lampe: Im Schein der Lampe zwinkert es dir zu.] [!lampe: Es ist zu dunkel, um das Gesicht zu erkennen.]
> Foto ansprechen | höflich bleiben | geist
> Weitergehen | Richtung Keller | keller
> Zurückwinken | nur weil du es gesehen hast | freundin ?lampe
@geist klasse
"Na endlich", sagt das Foto. "Seit 1974 redet niemand mit mir. Ich heiße Erna und spuke hier. Eigentlich bin ich Klassensprecherin auf Lebenszeit, nur ohne das mit dem Leben." Sie klettert aus dem Rahmen und streckt dir eine kalte Hand hin.
> Hand schütteln | freundlich sein | freundin
> Hausaufgaben zeigen | vielleicht kann sie helfen | mathe
> Schreiend wegrennen | menschlich verständlich | keller
@mathe klasse * 📐 Eins mit Stern | Geister haben sehr viel Zeit zum Lernen.
Erna wirft einen Blick auf dein Heft und seufzt wie der Wind in einer alten Tür. Bis Mitternacht erklärt sie dir Brüche, und zum ersten Mal verstehst du sie wirklich. In der nächsten Arbeit schreibst du eine Eins. Als Gegenleistung gießt du jeden Freitag ihre Zimmerpflanze.
@freundin halle
Erna führt dich in die Aula. Dort feiern die Schulgeister ihr Sommerfest, mitten im {November|Januar|Februar}. Der alte Biologielehrer tanzt mit seinem Skelett, und an der Bar gibt es Nebel in kleinen Gläsern. "Wir brauchen noch jemanden für die Musik", sagt Erna.
> Klavier spielen | auch wenn du es nicht kannst | klavier
> Skelett auffordern | darf ich bitten | tanz
> Leise verschwinden | das ist dir zu viel | keller
@klavier halle * 🎹 Der Ohrwurm | Ein Instrument, viele Zuhörer, keine Ahnung.
Du kannst genau ein Lied, und das nur mit zwei Fingern. Die Geister finden es großartig, denn sie haben seit hundert Jahren nichts Neues gehört. Seit dieser Nacht summt es in der Aula, wenn es still ist. Der Musiklehrer nennt es ein Problem mit der Heizung. Du nennst es deinen ersten Hit.
@tanz halle * 💀 Tanzkurs mit Knochen | Fordere jemanden auf, der sehr schlank ist.
Das Skelett führt, und es führt gut. Links, zwei, drei, klapper, zwei, drei. Beim letzten Takt fällt ihm ein Arm ab, und alle klatschen. Am nächsten Tag steht es wieder still im Biologieraum. Nur du siehst, dass es beim Vorbeigehen mit dem Fuß wippt.
@keller hoehle
Die Treppe endet im Keller vor zwei Türen. Hinter der ersten brummt die Heizung. Hinter der zweiten hört man Tastaturen klappern, und zwar sehr viele. An der Klinke hängt ein Schild: Bitte leise, wir tippen.
> Heizungsraum | da ist es wenigstens warm | heizung
> Computerraum | was tippen die da | tippen
@heizung hoehle * 🔥 Der Heizungsdrache | Hinter der brummenden Tür ist es warm. Sehr warm.
Es ist keine Heizung. Es ist ein kleiner grüner Drache, der seit Jahren die ganze Schule wärmt und dafür nur alte Turnschuhe frisst. Er sieht dich traurig an. Du gibst ihm deine. Barfuß, aber glücklich gehst du nach Hause, und im ganzen Winter friert in deiner Klasse niemand mehr.
@tippen neon
Dreißig Mäuse sitzen auf dreißig Stühlen und tippen mit allen vier Pfoten. "Du kommst spät", sagt die größte. "Wir schreiben den Stundenplan für morgen. Möchtest du etwas ändern?" Der Cursor blinkt erwartungsvoll.
> Mathe streichen | endlich einmal | streichen
> Pause verlängern | auf vier Stunden | pause
> Alles lassen | lieber nichts anfassen | mausfreund
@streichen klasse * ➗ Ein Tag ohne Zahlen | Vorsicht, was du dir im Keller wünschst.
Am nächsten Tag gibt es keine Mathematik mehr. Leider auch keine Uhrzeiten, keine Preise und keine Hausnummern. Niemand weiß, wann Schluss ist. Ihr sitzt bis heute im Unterricht, aber immerhin gibt es keine Noten.
@pause schule * 🥨 Die längste Pause der Welt | Vier Stunden sind auch für Brezeln zu viel.
Die Pause dauert vier Stunden. Nach zwanzig Minuten sind alle Brote gegessen, nach einer Stunde alle Witze erzählt. Um elf gründet ihr aus Langeweile eine Band, einen Chor und eine kleine Regierung. Als es klingelt, wählt man dich gerade ins Präsidentenamt.
@mausfreund klasse * 🐭 Ehrenmaus | Wer nichts verändert, bekommt manchmal den größten Preis.
"Sehr vernünftig", sagt die große Maus und überreicht dir ein winziges Diplom. Du darfst jetzt jederzeit wiederkommen und mittippen. Am Morgen hältst du alles für einen Traum. Dann findest du das Diplom in deiner Tasche, zusammen mit einem Krümel Käse.
@kopierer klasse
Der Kopierer summt, obwohl der Stecker nicht in der Dose steckt. Auf dem Bildschirm steht: Bitte Gesicht auflegen. Du kannst nicht sagen, warum, aber es klingt nach einer sehr guten Idee und gleichzeitig nach einer sehr schlechten.
> Gesicht auflegen | was soll schon sein | kopie
> Hausaufgabe kopieren | praktisch gedacht | papier
> Stecker suchen | der Sache nachgehen | keller
@kopie klasse * 👯 Doppelt hält besser | Ein Gerät, ein Gesicht, zwei davon.
Es blitzt, und neben dir steht noch einmal du, nur in Schwarz und Weiß. Ihr einigt euch schnell: Die Kopie geht montags bis mittwochs in die Schule, du den Rest. Niemand merkt etwas. Erst beim Klassenfoto wundert sich der Fotograf, dass eine Person so wenig Farbe hat.
@papier heft * 📄 Papierstau | Kopieren kann man auch übertreiben.
Der Kopierer hört nicht mehr auf. Er druckt deine Hausaufgabe tausendmal, dann zehntausendmal. Am Morgen ist das ganze Gebäude bis zum zweiten Stock voll Papier. Die Schule fällt eine Woche aus, und alle feiern dich. Nur der Wald ist beleidigt.
@fenster schule
Das Fenster klemmt, dann springt es auf. Unter dir liegt der Schulhof im Mondlicht. Auf der Tischtennisplatte sitzt eine Eule mit Brille und liest in einem Buch. Sie schaut hoch und sagt: "Ausgang oder Abenteuer? Ich habe nicht die ganze Nacht Zeit."
> Ausgang | nach Hause ins Bett | bett
> Abenteuer | klar, was sonst | eule
@bett zimmer * 🛏️ Ganz normal nach Hause | Man kann auch einfach gehen.
Die Eule zeigt dir das Loch im Zaun, und zehn Minuten später liegst du im Bett. Vernünftig, denkst du. Dann klopft es ans Fenster. Die Eule legt ein Buch auf das Brett. Auf dem Umschlag steht dein Name und darunter: Alles, was du heute Nacht verpasst hast. Band eins.
@eule wolken * 🦉 Nachtflug | Beantworte eine Frage am offenen Fenster mutig.
Die Eule wird größer und größer, bis du auf ihren Rücken passt. Ihr fliegt über die Stadt, über den Fluss und einmal mitten durch eine Wolke, die nach Zuckerwatte schmeckt. Um sechs setzt sie dich auf deinem Stuhl ab. "Nachsitzen beendet", sagt sie und trägt etwas in ihr Buch ein.
`);

Stories.add('drache', '🐲', 'Der Drache mit Schluckauf', 'Fantasy', 1, 'Bei jedem Hicks brennt eine Scheune. Jemand muss etwas tun. Rate, wer.', 'schloss', `
@start schloss
Der Drache auf dem Knickerberg hat seit drei Tagen Schluckauf. Bei jedem Hicks fliegt ein Feuerball ins Tal, und gestern traf einer die königliche Wäscheleine. Seitdem trägt der König nur noch eine Decke. "{name}", ruft er, "du wirst das lösen!" Du bist eigentlich nur wegen der Suppe hier.
> Schwert nehmen | wie im Märchen | waffe +schwert
> Kochbuch nehmen | gegen Schluckauf hilft vielleicht Tee | waffe +buch
> Ausrede erfinden | dein Knie tut weh | ausrede
@ausrede halle
"Mein Knie", sagst du. "Dein Knie", sagt der König. Hinter ihm stehen {elf|zwölf|dreizehn} Ritter, und alle zeigen plötzlich ebenfalls auf ihre Knie. Der König seufzt so tief, dass seine Decke verrutscht. "Dann bleibt nur noch das Huhn", murmelt er.
> Huhn begleiten | das arme Tier | huhn
> Doch noch gehen | dein Gewissen meldet sich | waffe +buch
> Heimlich fliehen | durch die Küche | kueche
@huhn berge
Das Huhn heißt Brunhilde und marschiert voraus wie eine Generalin. Oben am Berg sieht es den Drachen, der Drache sieht das Huhn, und beide sind für einen Moment sehr still. Dann macht der Drache hicks. Brunhilde legt vor Schreck ein Ei.
> Ei anbieten | roh gegen Schluckauf | ei
> Huhn verteidigen | stell dich davor | mut
@ei berge * 🥚 Brunhildes Rezept | Nimm Hilfe von jemandem mit Federn an.
Der Drache schluckt das Ei, hält die Luft an und wartet. Nichts. Kein Hicks. Er weint vor Glück, und jede Träne dampft. Brunhilde wird zur königlichen Leibärztin ernannt. Ihre Praxis ist täglich geöffnet, nur bei Regen nicht.
@mut berge * 🛡️ Heldenherz | Stell dich vor jemanden, der kleiner ist als du.
"Lass das Huhn in Ruhe!", rufst du mit einer Stimme, die du selbst nicht kennst. Der Drache erschrickt so sehr, dass sein Schluckauf verschwindet. Seitdem erzählt man sich im Tal, wie {name} einen Drachen angeschrien hat. In manchen Versionen ist sogar das Huhn dabei.
@kueche halle * 🍲 Die beste Suppe des Landes | Manche Helden bleiben lieber am Herd.
In der Küche riecht es nach Suppe. Die Köchin drückt dir wortlos einen Löffel in die Hand. Du rührst, du würzt, du bleibst. Drei Jahre später kommt der Drache vorbei, weil er von der Suppe gehört hat. Nach dem zweiten Teller ist auch sein Schluckauf weg. So geht es auch.
@waffe berge
Der Weg zum Gipfel ist steil. Auf halber Strecke sitzt ein Troll auf einer Brücke und strickt. "Wer hinüber will, zahlt einen Taler, löst ein Rätsel oder hält kurz die Wolle", brummt er. Unter der Brücke rauscht ein Fluss, der gar nicht freundlich klingt.
> Wolle halten | das kannst du | wolle +schal
> Rätsel lösen | her damit | raetsel
> Durch den Fluss | wer braucht Brücken | fluss
@wolle berge
Zwei Stunden lang hältst du Wolle. Der Troll erzählt von seiner Mutter, von Ziegen und von einem Schal, der nie fertig wird. Am Ende schneidet er den Faden ab und legt dir den Schal um. "Drachen frieren am Hals", sagt er. "Das weiß nur keiner."
> Zum Gipfel | jetzt wird es ernst | hoehle
@raetsel berge
"Was wird nasser, je mehr es trocknet?", fragt der Troll und strickt dabei weiter. Du denkst nach. Ein Vogel schaut zu. Eine Ziege schaut zu. Sogar der Fluss scheint kurz leiser zu werden.
> Handtuch | das muss es sein | hoehle
> Der König | wegen der Wäscheleine | witz
@witz berge * 😂 Der Hofnarr | Eine falsche Antwort kann die richtige sein.
Der Troll starrt dich an. Dann lacht er, und die ganze Brücke wackelt. Er lacht so laut, dass der Drache auf dem Gipfel mitlachen muss, und wer lacht, hat keinen Schluckauf. Der König hört davon und macht dich zum Hofnarren. Das Gehalt ist schlecht, aber du hast Humor.
@fluss tiefsee * 🧜 Flussabwärts | Nicht jede Abkürzung führt nach oben.
Der Fluss ist schneller als gedacht. Er trägt dich am Tal vorbei, an zwei Königreichen vorbei und bis ins Meer. Dort findet dich eine Nixe, die dringend jemanden zum Kartenspielen sucht. Du verlierst jede Partie. Du hast selten so einen schönen Sommer erlebt.
@hoehle hoehle
Die Höhle ist warm und riecht nach verbranntem Toast. Der Drache liegt auf seinem Gold und sieht müde aus. "Bitte keine Schwerter", sagt er. "Ich habe schon alles versucht. Kopfstand, Wasser, rückwärts zählen, drei, zwei, hicks!" Hinter dir verdampft ein Felsen.
> Tee kochen | nach Omas Rezept | tee ?buch
> Schal umlegen | der Troll hat es gesagt | schal ?schal
> Schwert ziehen | jetzt oder nie | kampf ?schwert
> Laut erschrecken | der älteste Trick der Welt | buh
> Geschichte erzählen | ruhig und langsam | erzaehl
@tee hoehle * 🍵 Teestunde | Ein Buch ist manchmal nützlicher als ein Schwert.
Du kochst Tee aus Fenchel, Kamille und einer Prise Mut. Der Drache trinkt einen ganzen Kessel, rülpst einen letzten Funken und schläft lächelnd ein. Heute führt ihr zusammen ein Teehaus am Berg. Das Wasser kocht er selbst.
@schal schloss * 🧣 Warm eingepackt | Wer geduldig Wolle hält, wird belohnt.
Der Schal passt genau um den langen Hals. Der Drache wartet, blinzelt und lächelt. "Es war nur ein Luftzug", flüstert er. Im Winter fliegt er nun mit Schal über das Tal, und der Troll nimmt Bestellungen entgegen. Die Warteliste reicht bis in den Sommer.
@kampf hoehle
Du ziehst das Schwert. Es ist rostig und an der Spitze ein wenig krumm. Der Drache schaut erst das Schwert an, dann dich. "Das ist ja mein Zahnstocher", sagt er erfreut. "Den suche ich seit dem Mittelalter."
> Zahnstocher zurückgeben | gehört sich so | zahn
> Trotzdem kämpfen | du ziehst das jetzt durch | asche
@zahn hoehle * 🪥 Ehrlicher Finder | Gib zurück, was dir nicht gehört.
Der Drache stochert kurz, und zwischen zwei Zähnen fällt ein kleiner, wütender Ritter heraus. "Deshalb der Schluckauf!", ruft der Drache. Der Ritter bedankt sich höflich und fragt, welches Jahr wir haben. Als du es ihm sagst, muss er sich setzen.
@asche wiese * 🥾 Barfuß nach Hause | Mit dem Kopf durch die Wand, trotz guter Laune des Gegners.
Es dauert genau einen Hicks. Danach hast du keine Schuhe mehr, keine Augenbrauen und eine neue Sicht auf das Leben. Der Drache entschuldigt sich dreimal. Im Dorf nennen sie dich ab jetzt Glatzauge, aber sie meinen es liebevoll.
@buh hoehle
Du holst tief Luft und brüllst: "Buh!" Der Drache fährt so heftig zusammen, dass Goldmünzen von der Decke regnen. Dann ist es still. Eine Minute. Zwei Minuten. "Es ist weg", flüstert er. "Was wünschst du dir dafür?"
> Einen Flug | einmal über das ganze Land | flug
> Etwas Gold | für die Reisekosten | gold
> Gar nichts | ein Dankeschön reicht | nichts
@flug wolken * 🐉 Über alle Berge | Wer sich etwas wünschen darf, sollte hoch hinaus.
Ihr startet vom Gipfel, und das Tal wird klein wie ein Spielzeug. Unten steht der König in seiner Decke und winkt. "Festhalten", ruft der Drache, und dann fliegt ihr durch den Sonnenuntergang, zweimal, weil es beim ersten Mal so schön war.
@gold hoehle * 💰 Ein bisschen reich | Reisekosten sind auch nur Kosten.
Der Drache gibt dir genau so viel Gold, wie in deine Hosentaschen passt. Auf dem Heimweg rutscht die Hose bei jedem Schritt. Mit dem Rest kaufst du dem König eine neue Hose und dir selbst sehr gute Hosenträger.
@nichts schloss * 💚 Freunde fürs Leben | Manchmal ist nichts genau richtig.
"Gar nichts?", fragt der Drache, und seine Augen werden groß. Das hat ihn noch nie jemand gefragt, oder besser: nicht gefragt. Seit diesem Tag landet er jeden Sonntag vor deiner Tür, mit frischen Brötchen. Sie sind immer ein bisschen zu dunkel.
@erzaehl nachtwald * 🌙 Gutenachtgeschichte | Mit ruhiger Stimme kommt man weit.
Du erzählst von einem kleinen Stern, der nicht einschlafen konnte. Der Drache hört zu, atmet langsamer, und der Schluckauf wird leiser, bis er ganz verschwindet. Um Mitternacht schnarcht er. Du deckst ihn mit der Decke des Königs zu. Der braucht sie ja nicht so dringend.
`);

Stories.add('raumschiff', '🚀', 'Logbuch der Möwe 7', 'Science-Fiction', 2, 'Ein Raumschiff, ein sturer Bordcomputer und ein Paket, das tickt.', 'raumschiff', `
@start raumschiff
Logbuch der Möwe 7, Tag 212. Es schreibt: {name}, Kurier dritter Klasse. Unsere Fracht besteht aus elf Tonnen Kartoffelsalat für die Marskolonie und einem kleinen Paket ohne Absender. Das Paket tickt. Der Bordcomputer Ottilie behauptet, das sei normal.
> Paket öffnen | Neugier siegt | paket
> Ottilie befragen | sie weiß doch etwas | ottilie
> Paket abwerfen | hinaus ins All damit | abwurf +abgeworfen
@paket raumschiff
Im Paket liegt ein Ei aus blauem Metall. Es tickt schneller, sobald man es ansieht. Auf der Unterseite steht in winziger Schrift: Nicht wärmen, nicht schütteln, auf keinen Fall "Guten Tag" sagen. Du hältst es in beiden warmen Händen.
> Guten Tag sagen | nur ganz leise | wesen
> Vorsichtig kühlen | ab in den Kartoffelsalat | salat
@wesen raumschiff
[!abgeworfen: Das Ei springt auf][abgeworfen: Du öffnest die Luke. In dem Paket steckt ein Ei aus blauem Metall. Es springt auf], und heraus schaut ein Wesen, das aussieht wie eine Teekanne mit Flügeln. "Guten Tag!", ruft es. "Ich bin die Botschafterin vom Planeten Uff. Wir wollten wissen, ob ihr freundlich seid. Das war der Test."
> Tee anbieten | passt irgendwie | botschaft
> Nach Uff fliegen | der Salat kann warten | uff
> Test anzweifeln | wer testet hier eigentlich wen | pruefung
@botschaft raumschiff * 🫖 Diplomatie bei Tee | Sei zu einer Teekanne besonders höflich.
Es stellt sich heraus, dass man einer Teekanne besser keinen Tee anbietet. Nach einer Schrecksekunde lacht die Botschafterin so sehr, dass ihr Deckel klappert. Die Freundschaft zwischen Erde und Uff beginnt offiziell mit einem Missverständnis. Es ist die längste Freundschaft im ganzen Sternenarm.
@uff weltall * 🪐 Willkommen auf Uff | Lass die Kartoffeln warten und nimm eine Einladung an.
Auf Uff ist alles rund: die Häuser, die Straßen und sogar die Uhrzeit. Man empfängt dich mit einem Fest, und zum Glück hast du elf Tonnen Kartoffelsalat dabei. Seitdem heißt der höchste Feiertag auf Uff ganz einfach: Salat.
@pruefung raumschiff * 📋 Fragebogen 7B | Zweifel an, was man dir vorsetzt.
"Ausgezeichnete Frage", sagt das Wesen und zieht ein Formular hervor. Es ist 900 Seiten lang. Du füllst es aus, denn du bist Kurier und an Formulare gewöhnt. Auf der letzten Seite steht: Herzlichen Glückwunsch, Sie sind jetzt die Leitung der Galaktischen Prüfstelle.
@salat raumschiff * 🥔 Der klügste Salat der Galaxis | Kühlen kann man auch mit Beilagen.
Du drückst das Ei tief in den Kartoffelsalat. Es hört auf zu ticken. Dafür beginnt der Salat zu sprechen. Er ist belesen, ein wenig eitel und sehr gegen Mayonnaise. Bei der Ankunft auf dem Mars gründet er eine Zeitung. Du hast bis heute ein Abonnement.
@ottilie raumschiff
"Ich darf dazu nichts sagen", sagt Ottilie. "Ich darf auch nicht sagen, dass ich nichts sagen darf." Im selben Moment geht das rote Licht an. Vor euch taucht ein Asteroidenfeld auf, das auf keiner Karte steht. "Das", sagt Ottilie, "war auch so etwas, das ich nicht sagen durfte."
> Hindurchfliegen | mit der Hand am Steuer | asteroiden
> Ottilie vertrauen | sie übernimmt | vertrauen
> Notruf senden | hört uns jemand | notruf
@asteroiden weltall
Links ein Brocken, rechts ein Brocken, dann einer, der aussieht wie {eine Kartoffel|dein Mathelehrer|ein schlafender Hund}. Du steuerst, als hättest du nie etwas anderes getan. Dann siehst du es: Zwischen den Steinen treibt ein altes Schiff, dunkel und still.
> Schiff betreten | anklopfen und hinein | wrack
> Vorbeifliegen | der Salat wird schlecht | puenktlich +schiff
@wrack raumschiff
Im alten Schiff ist alles ordentlich aufgeräumt. Auf dem Tisch steht eine Tasse, und sie dampft noch. Daneben liegt ein Zettel in deiner eigenen Handschrift: "Bitte nicht wieder umdrehen. Diesmal geradeaus. Und nimm die Tasse mit."
> Geradeaus fliegen | dem Zettel glauben | schleife
> Umdrehen | was soll das | wieder
> Tasse mitnehmen | sie ist noch warm | tasse
@schleife weltall * 🔁 Aus der Schleife | Hör auf den Rat von jemandem, den du sehr gut kennst.
Du fliegst geradeaus, mitten durch einen Stern, der gar keiner ist, und plötzlich ist der Himmel neu. "Endlich", sagt Ottilie. "Das war das 1204. Mal. Ich habe mitgezählt." Zum ersten Mal seit sehr langer Zeit weißt du nicht, was als Nächstes passiert. Es fühlt sich wunderbar an.
@wieder raumschiff * 🌀 Schon wieder Tag 212 | Dreh dich um, obwohl es da steht.
Du drehst um. Es blitzt. Logbuch der Möwe 7, Tag 212. Unsere Fracht besteht aus elf Tonnen Kartoffelsalat und einem kleinen Paket ohne Absender. Komisch, denkst du beim Schreiben, das kommt mir bekannt vor. Dann schreibst du dir einen Zettel. Nur zur Sicherheit.
@tasse raumschiff * ☕ Kaffee von gestern und morgen | Ein warmes Getränk in kalter Umgebung.
Die Tasse wird niemals leer und niemals kalt. Wissenschaftler von sechs Planeten wollen sie untersuchen, aber du gibst sie nicht her. Man soll die wichtigen Dinge nicht erklären. Man soll sie trinken, solange sie warm sind, also immer.
@puenktlich wueste * ⏱️ Pünktlich wie nie | Lass dich nicht ablenken, egal wie geheimnisvoll es ist.
Du landest zwölf Minuten zu früh auf dem Mars. So etwas ist noch nie vorgekommen. Die Kolonie macht ein Foto, der Salat wird mit Musik empfangen, und du wirst Kurier zweiter Klasse. [schiff: Nur nachts denkst du manchmal an das dunkle Schiff und fragst dich, wer dort wohl gewartet hat.][!schiff: Nur nachts denkst du manchmal an Ottilies geheimen Planeten und fragst dich, wie warm das Wasser dort wohl ist.]
@vertrauen raumschiff
"Du gibst mir das Steuer?", fragt Ottilie leise. "Das hat noch niemand getan." Sie fliegt durch das Feld wie eine Tänzerin, und im Funk läuft dazu ein Walzer. Dahinter glitzert ein Planet, der auf keiner Karte steht. "Den habe ich für mich behalten", sagt sie. "Willst du ihn sehen?"
> Gerne landen | sie freut sich so | planet
> Pflicht erfüllen | erst die Arbeit | puenktlich
@planet insel * 🏝️ Ottilies Geheimnis | Gib das Steuer ab und bleib neugierig.
Der Planet hat zwei Sonnen, warmes Wasser und kein Netz. Ottilie steuert einen kleinen Gartenroboter und pflanzt Tomaten. Sie wollte nie ein Raumschiff sein, erzählt sie, sondern ein Gewächshaus. Du lernst schwimmen und gießen. Der Mars bekommt eine Postkarte.
@notruf raumschiff
"Hier ist die Raumwache Südost", knistert es. "Wir haben Mittagspause. Ihr Notruf ist uns wichtig. Sie sind auf Platz {41|58|73} der Warteschlange." Dann läuft Flötenmusik. Der erste Asteroid streift das Fenster und nimmt die Antenne mit. Leider spielt die Musik weiter.
> Musik mitsingen | gegen die Angst | singen
> Selbst steuern | dann eben so | asteroiden
@singen weltall * 🎶 Konzert im All | Mach aus einer Warteschleife das Beste.
Du singst mit, erst leise, dann aus vollem Hals. Ottilie übernimmt die zweite Stimme. Was du nicht weißt: Der Funk ist offen, und die halbe Galaxis hört zu. Als die Raumwache endlich kommt, will sie kein Protokoll, sondern ein Autogramm.
@abwurf weltall
Das Paket trudelt davon. Eine Minute später klopft es von außen an die Luke. Ottilie zeigt das Bild der Kamera: Das Paket hat kleine Arme bekommen und hält ein Schild hoch. Darauf steht: "Sie haben etwas verloren."
> Luke öffnen | peinlich, aber höflich | wesen
> Licht ausmachen | niemand da | stille
@stille weltall * 🌌 Anhänglich | Tu so, als wärst du nicht zu Hause.
Ihr sitzt im Dunkeln und atmet leise. Das Paket klopft weiter, geduldig und freundlich, den ganzen Weg bis zum Mars. Dort stellt es sich ordentlich in die Reihe und wird zugestellt. An dich. Du hattest es dir vor drei Jahren selbst zum Geburtstag bestellt.
`);

Stories.add('pokal', '🔎', 'Der Fall Pokal', 'Krimi', 2, 'Der Schulpokal ist weg. Drei Verdächtige, wenig Zeit und ein sehr klebriger Hinweis.', 'halle', `
@start halle
Montag, 7.52 Uhr. Die Vitrine in der Eingangshalle ist leer. Wo gestern noch der goldene Schulpokal stand, liegt jetzt nur ein Klecks {Marmelade|Honig|Pudding}. In acht Minuten kommt die Direktorin. "Du hast doch alle Krimis gelesen", flüstert {freund}. "Jetzt lös einen."
> Klecks untersuchen | die heiße Spur | klecks +spur
> Hausmeister fragen | er hat alle Schlüssel | meister
> Kamera prüfen | der Technikraum | kamera
@klecks halle
Du kniest dich hin. Der Klecks ist frisch, süß und führt in kleinen Tropfen den Gang hinunter. Neben der Tür zur Küche klebt ein Haar. Es ist rot, kurz und eindeutig nicht von einem Menschen. {freund} macht ein Foto und wird dabei ein bisschen blass.
> Küche betreten | immer der Nase nach | kueche
> Haar vergleichen | im Biologieraum | haar
@meister schule
Herr Wusterhausen fegt den Hof, obwohl der Hof schon sauber ist. "Pokal? Welcher Pokal?", sagt er viel zu schnell. In seiner Schubkarre liegt etwas unter einer Decke. Es ist rund, und es glänzt an einer Ecke.
> Decke wegziehen | jetzt oder nie | decke
> Freundlich plaudern | über das Wetter | plaudern
@decke schule
Unter der Decke glänzt ein nagelneuer Kochtopf. Herr Wusterhausen wird rot bis zu den Ohren. "Verratet es keinem. Ich nehme heimlich an einem Kochwettbewerb teil." Er schaut sich um. "Aber gestern Abend brannte noch Licht im Musikraum. Das hat mich gewundert."
> Musikraum aufsuchen | neue Spur | musik
> Kochtopf bewundern | und nach dem Rezept fragen | kochen
@kochen halle * 🍳 Der falsche Fall | Ein guter Topf ist auch ein schöner Fund.
Du vergisst den Pokal vollständig. Drei Wochen lang kostest du Suppen, Soßen und ein sehr mutiges Dessert. Herr Wusterhausen gewinnt, und der Preis ist ein goldener Pokal. Den stellt er ohne ein Wort in die leere Vitrine. Fall gelöst, irgendwie.
@plaudern schule
Ihr redet über Regen, über Rosen und über Rückenschmerzen. Nach zehn Minuten sagt er ganz nebenbei: "Der Hund der Direktorin war gestern auch wieder da. Rotes Fell, sehr verfressen. Der trägt alles weg, was glänzt."
> Hund suchen | im Büro der Direktorin | hund
> Direktorin warnen | sie sollte es wissen | direktorin
@kamera neon
Im Technikraum sitzt Yuna aus der Neunten zwischen zwölf Bildschirmen. Die Aufnahme von gestern Abend zeigt den Flur, eine dunkle Gestalt und dann nur noch weißes Rauschen. "Jemand hat um 19.04 Uhr den Stecker gezogen", sagt sie. "Und jetzt schau dir die Schuhe an."
> Schuhe vergrößern | jedes Bild zählt | schuhe +spur
> Yuna verdächtigen | sie weiß sehr viel | yuna
> Stecker untersuchen | vielleicht gibt es Abdrücke | musik
@schuhe neon
Pixel für Pixel wird das Bild schärfer. Es sind keine Schuhe. Es sind Pfoten. Direkt dahinter laufen zwei Füße in Hausschuhen mit Hasenohren. Ihr seht euch an. Hausschuhe mit Hasenohren trägt an dieser Schule nur eine einzige Person.
> Direktorin stellen | allen Mut zusammen | direktorin
> Beweise drucken | erst sichern, dann reden | zeitung
@yuna neon * 🎧 Neue Partnerin | Ein falscher Verdacht führt zu echter Freundschaft.
"Ich?", sagt Yuna und lacht. "Ich hätte die Aufnahme gelöscht, nicht gezeigt." Das leuchtet ein. Du entschuldigst dich, sie schiebt dir einen Stuhl hin, und am Ende der Woche hängt ein Schild an der Tür: Detektivbüro. Der Pokal taucht nie auf, aber ihr habt schon sieben neue Fälle.
@zeitung heft * 📰 Titelseite | Beweise gehören auf Papier.
Die Schülerzeitung druckt eine Sonderausgabe mit einem einzigen Foto: vier Pfoten und zwei Hasenohren. Mittags steht der Pokal wieder in der Vitrine, frisch geputzt. Niemand sagt etwas. Nur im Lehrerzimmer stehen ab jetzt ganz normale Hausschuhe.
@kueche halle
In der Küche brodelt es. Frau Yilmaz füllt gerade etwas in ein Gefäß mit zwei Henkeln. Als sie dich sieht, stellt sie sich davor. "Es gibt hier nichts zu sehen", sagt sie. "Und schon gar keinen Nachtisch, der erst am Freitag serviert wird."
> Nachtisch probieren | rein beruflich | nachtisch
> Gefäß ansehen | zwei Henkel, das ist verdächtig | gefaess
@nachtisch halle * 🍮 Bestochen | Ermittle mit dem Löffel.
Es ist der beste Nachtisch, den du je gegessen hast. Nach der dritten Schüssel fragst du dich, welchen Fall du eigentlich lösen wolltest. Frau Yilmaz lächelt. Am Freitag gibt es für alle Nachtisch, und zwar aus einem erstaunlich goldenen Topf. Du schweigst wie ein Grab.
@gefaess halle * 🏆 Fall gelöst | Achte auf Henkel.
Es ist der Pokal, bis zum Rand voll Pudding. "Alle Schüsseln waren im Geschirrspüler", gesteht Frau Yilmaz. "Und der Pokal fasst genau fünf Liter." Die Direktorin lacht zuerst streng und dann richtig. Seitdem gibt es jedes Jahr ein Puddingfest, und du darfst den Pokal auslecken.
@haar klasse
Im Biologieraum vergleichst du das Haar mit allen Proben. Es passt nicht zum Fuchs, nicht zum Eichhörnchen und schon gar nicht zum ausgestopften Dachs. {freund} dreht das Glas um. Auf dem letzten Schild steht: Irischer Setter, Name Kommissar, Besitzerin: siehe Direktorin.
> Hund suchen | das hättest du dir denken können | hund
> Falle stellen | mit einer Wurst | falle
@hund zimmer
Unter dem Schreibtisch der Direktorin liegt ein roter Hund auf einem Berg aus Dingen, die glänzen: Löffel, Klingeln, eine Trompete. Der Pokal ist nicht dabei. Dafür hat er etwas im Maul: einen kleinen Schlüssel mit einem Anhänger in Form einer Geige.
> Musikraum aufschließen | der Schlüssel passt bestimmt | musik +schluessel
> Hund kraulen | er schaut so lieb | kraulen
@kraulen zimmer * 🐕 Kronzeuge auf vier Pfoten | Der Hauptverdächtige mag es hinter den Ohren.
Der Hund heißt Kommissar, und er ist es offenbar wirklich. Nach zehn Minuten Kraulen steht er auf, trabt in den Keller und kommt mit dem Pokal zurück. Er wusste es die ganze Zeit. Es hat ihn nur niemand richtig gefragt.
@falle halle * 🌭 Wurst am Faden | Ein Köder lockt nicht nur den Täter an.
Die Falle ist genial: eine Wurst, ein Faden, ein Wäschekorb. Um 9.15 Uhr sitzt der halbe Lehrkörper darunter. Es war die große Pause, und die Wurst roch wirklich gut. Der Pokal bleibt verschwunden, aber du hast gelernt, wer in dieser Schule heimlich Hunger hat.
@musik klasse
Die Tür zum Musikraum steht [schluessel: dank des Schlüssels offen.] [!schluessel: einen Spalt offen.] Drinnen übt jemand Tuba, oder besser gesagt: Jemand übt auf etwas, das wie eine Tuba klingt. Es ist der kleine Emil aus der Fünften. Er bläst in den Pokal.
> Zuhören | gar nicht schlecht | konzert
> Emil anzeigen | Gesetz ist Gesetz | gesetz
> Tuba besorgen | die Ursache beheben | tuba
@konzert halle * 🎺 Das Pokalkonzert | Hör erst zu, bevor du urteilst.
Emil hat kein eigenes Instrument, aber viel Talent. Du redest mit der Direktorin, die Direktorin redet mit dem Orchester, und beim Schulfest spielt Emil ein Solo auf dem Pokal. Das Publikum steht auf. Danach stellt er ihn persönlich zurück, frisch geputzt und ein bisschen stolz.
@gesetz halle * ⚖️ Strenge Schule | Man kann auch zu sehr im Recht sein.
Der Fall ist gelöst, der Pokal steht wieder da, und die Direktorin schüttelt dir die Hand. Emil bekommt einen Verweis und du eine Urkunde. Auf dem Heimweg hörst du irgendwo leise Musik auf einem Gartenschlauch. Die Urkunde fühlt sich plötzlich ziemlich dünn an.
@tuba stadt * 🎷 Hilfe statt Strafe | Frag nicht wer, frag warum.
Ihr sammelt Pfandflaschen, backt Waffeln und findet auf dem Flohmarkt eine alte Tuba mit einer Delle. Emil weint fast. Am nächsten Morgen steht der Pokal in der Vitrine, und daran klebt ein Zettel: Danke. Du sagst niemandem etwas. Gute Detektive können schweigen.
@direktorin zimmer
Die Direktorin sitzt in Hausschuhen mit Hasenohren am Schreibtisch und erstarrt. [spur: Du legst die Beweise auf den Tisch, einen nach dem anderen.] [!spur: Du hast keinen einzigen Beweis, aber einen sehr ernsten Blick.] "Also gut", sagt sie leise. "Ich habe ihn genommen. Zum Polieren."
> Beim Polieren helfen | es glaubt ihr ja sonst keiner | polieren
> Nachbohren | da ist noch mehr | wahrheit ?spur
@polieren zimmer * ✨ Glanzleistung | Glaube auch einer unglaublichen Geschichte.
Ihr poliert zusammen, bis man sich darin spiegeln kann. Dabei erzählt sie, dass sie den Pokal vor vierzig Jahren selbst gewonnen hat, im Sackhüpfen. Sie zeigt dir den Trick. Beim nächsten Sportfest hüpfst du allen davon.
@wahrheit hoehle * 🕵️ Das Geheimfach | Sammle Beweise und gib nicht zu früh auf.
"Na schön", sagt sie und dreht am Sockel. Es klickt. Im Pokal liegt ein uralter Plan der Schule mit einem Raum, den niemand kennt. "Ich suche ihn seit Jahren", flüstert sie, "aber allein trau ich mich nicht." Um Mitternacht steht ihr zu dritt im Keller vor einer Tür ohne Klinke. Fortsetzung folgt.
`);
