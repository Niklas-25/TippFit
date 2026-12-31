// =====================================================================
// GRUNDSCHULE: kurze, einfache Texte (Sätze bis etwa 6 Wörter)
// Sie erscheinen nur, wenn im Profil Klasse 1 bis 4 steht oder wenn man sie
// auswählt (Tipp-Rennen, Papierflieger, Tempo-Test).
// =====================================================================
RACE_CATS.kids = ['🐣', 'Grundschule', 'Leichte Texte'];
raceAdd('kids', [
  ['Der Hund', 'Der Hund bellt laut. Er will raus. Wir gehen in den Park.'],
  ['Die Katze', 'Die Katze schläft. Sie liegt auf dem Sofa. Ich bin ganz leise.'],
  ['Im Zoo', 'Heute sind wir im Zoo. Der Affe klettert. Der Bär isst Fisch.'],
  ['Der Ball', 'Mein Ball ist rot. Ich werfe ihn hoch. Du fängst ihn.'],
  ['Regen', 'Es regnet. Ich ziehe Stiefel an. Dann hüpfe ich in die Pfütze.'],
  ['Schnee', 'Es schneit. Wir bauen einen Schneemann. Er hat eine lange Nase.'],
  ['Mein Rad', 'Mein Rad ist blau. Ich fahre schnell. Der Helm sitzt fest.'],
  ['Der Apfel', 'Der Apfel ist grün. Er schmeckt sauer. Ich esse ihn auf.'],
  ['In der Schule', 'Die Glocke läutet. Wir gehen in die Klasse. Heute malen wir.'],
  ['Die Pause', 'Jetzt ist Pause. Wir spielen Fangen. Ich laufe ganz schnell.'],
  ['Der Frosch', 'Der Frosch sitzt am Teich. Er quakt laut. Dann springt er ins Wasser.'],
  ['Mein Bett', 'Ich bin müde. Mama liest vor. Dann mache ich das Licht aus.'],
  ['Der Baum', 'Der Baum ist hoch. Ein Vogel wohnt dort. Er singt am Morgen.'],
  ['Pizza', 'Wir backen Pizza. Ich lege Käse darauf. Das duftet gut.'],
  ['Der Fisch', 'Der Fisch schwimmt im See. Er ist klein und bunt. Er mag keine Hektik.'],
  ['Das Pferd', 'Das Pferd steht auf der Wiese. Es frisst Gras. Ich darf es streicheln.'],
  ['Der Zug', 'Der Zug kommt. Wir steigen ein. Ich sitze am Fenster.'],
  ['Am Meer', 'Wir sind am Meer. Die Wellen rauschen. Ich baue eine Burg aus Sand.'],
  ['Der Igel', 'Der Igel hat Stacheln. Er sucht Laub. Im Winter schläft er lange.'],
  ['Der Mond', 'Der Mond scheint hell. Die Sterne funkeln. Alle Kinder schlafen.'],
  ['Die Biene', 'Die Biene fliegt zur Blume. Sie sammelt Saft. Daraus wird Honig.'],
  ['Der Drache', 'Mein Drache fliegt hoch. Der Wind ist stark. Ich halte die Schnur fest.'],
  ['Der Bus', 'Der Bus ist gelb. Er hält an der Ecke. Alle Kinder steigen ein.'],
  ['Mein Bruder', 'Mein Bruder ist klein. Er lacht viel. Wir spielen oft zusammen.'],
  ['Die Schnecke', 'Die Schnecke ist langsam. Sie trägt ihr Haus. Sie mag nasses Gras.'],
  ['Der Clown', 'Der Clown hat eine rote Nase. Er fällt hin. Wir lachen laut.'],
  ['Im Garten', 'Oma hat einen Garten. Dort wachsen Bohnen. Ich gieße die Blumen.'],
  ['Der Bagger', 'Der Bagger gräbt ein Loch. Er ist sehr stark. Ich schaue gern zu.'],
  ['Eis essen', 'Es ist heiß. Wir kaufen Eis. Ich nehme Erdbeere und Vanille.'],
  ['Der Pirat', 'Der Pirat hat ein Schiff. Er sucht einen Schatz. Die Karte ist alt.'],
  ['Die Eule', 'Die Eule ist nachts wach. Sie hat große Augen. Sie fliegt ganz leise.'],
  ['Schwimmen', 'Ich lerne schwimmen. Das Wasser ist warm. Bald kann ich es allein.'],
  ['Der Roboter', 'Mein Roboter kann laufen. Er piept und blinkt. Er heißt Robi.'],
  ['Laterne', 'Meine Laterne leuchtet. Wir singen Lieder. Es ist schon dunkel.'],
  ['Der Dino', 'Der Dino war riesig. Er fraß Blätter. Heute gibt es ihn nicht mehr.'],
  ['Mein Heft', 'Mein Heft ist neu. Ich schreibe meinen Namen. Die Schrift ist schön.'],
  ['Der Wald', 'Im Wald ist es kühl. Ein Reh schaut uns an. Wir bleiben stehen.'],
  ['Kuchen', 'Heute gibt es Kuchen. Ich habe Geburtstag. Alle singen für mich.'],
  ['Der Hase', 'Der Hase hat lange Ohren. Er hoppelt über das Feld. Er mag Klee.'],
  ['Die Feder', 'Ich finde eine Feder. Sie ist weich und weiß. Sie gehört einer Gans.']
]);
RACE_TEXTS.sort((a, b) => a[2].length - b[2].length);

const KIDS_TEXTS = [
  { title: 'Ein Tag auf dem Bauernhof', text: 'Heute fahren wir zum Bauernhof. Der Hof liegt am Wald. Ein Hund begrüßt uns. Er wedelt mit dem Schwanz. Im Stall stehen drei Kühe. Eine Kuh hat ein Kalb. Das Kalb ist noch klein. Es trinkt Milch. Dann gehen wir zu den Hühnern. Sie scharren im Sand. Ich finde ein Ei. Es ist noch warm. Der Bauer zeigt uns den Traktor. Er ist grün und sehr laut. Ich darf auf dem Sitz sitzen. Zum Schluss essen wir Brot mit Käse. Das Brot ist frisch. Am Abend fahren wir heim. Ich bin müde und froh. Morgen erzähle ich es meiner Klasse.' },
  { title: 'Der kleine Drache Fips', text: 'Fips ist ein kleiner Drache. Er wohnt in einer Höhle. Fips kann kein Feuer spucken. Es kommt nur Rauch heraus. Darüber ist er traurig. Eines Tages trifft er eine Maus. Die Maus friert sehr. Fips pustet warmen Rauch. Jetzt ist der Maus wieder warm. Sie tanzt vor Freude. Du bist der beste Drache, sagt sie. Fips wird ganz rot. Am Abend kommen viele Mäuse. Alle wollen sich wärmen. Sie bringen Nüsse und Käse mit. Fips ist nicht mehr traurig. Er muss kein Feuer spucken. Er hat jetzt viele Freunde.' },
  { title: 'Im Schwimmbad', text: 'Am Samstag gehen wir baden. Papa packt die Tasche. Ich nehme meine Brille mit. Das Wasser ist blau. Zuerst dusche ich. Dann gehe ich langsam ins Becken. Das Wasser ist kühl. Mama schwimmt neben mir. Ich mache lange Züge. Nach einer Bahn mache ich Pause. Dann rutsche ich. Die Rutsche ist hoch. Es geht ganz schnell. Unten spritzt es laut. Alle lachen. Später essen wir Pommes. Sie sind salzig und warm. Danach spielen wir mit dem Ball. Am Ende sind meine Finger ganz schrumpelig. Ich komme bald wieder.' },
  { title: 'Die vier Jahreszeiten', text: 'Ein Jahr hat vier Zeiten. Im Frühling blühen die Blumen. Die Vögel bauen Nester. Es wird langsam warm. Im Sommer scheint die Sonne. Wir gehen baden und essen Eis. Die Tage sind lang. Im Herbst fallen die Blätter. Sie sind rot und gelb. Der Wind weht stark. Wir lassen Drachen steigen. Im Winter ist es kalt. Manchmal fällt Schnee. Wir bauen einen Schneemann. Die Nächte sind lang und dunkel. Dann beginnt alles von vorn. Ich mag jede Zeit. Am liebsten mag ich den Sommer. Welche Zeit magst du?' },
  { title: 'Mia sucht ihre Katze', text: 'Mia hat eine Katze. Sie heißt Minka. Heute ist Minka weg. Mia sucht im Haus. Sie schaut unter das Bett. Dort liegt nur ein Schuh. Sie schaut in den Schrank. Dort hängt nur ein Mantel. Mia geht in den Garten. Sie ruft laut nach Minka. Da hört sie ein Miau. Es kommt von oben. Minka sitzt auf dem Baum. Sie traut sich nicht herunter. Mia holt ihren Opa. Opa hat eine Leiter. Er steigt langsam hoch. Er nimmt Minka auf den Arm. Jetzt sind beide wieder unten. Mia drückt ihre Katze fest. Minka schnurrt.' },
  { title: 'Wir backen Kekse', text: 'Heute backen wir Kekse. Oma hat die Zutaten. Wir brauchen Mehl und Zucker. Dazu kommen Butter und ein Ei. Ich rühre den Teig. Das ist schwer. Dann rollen wir ihn aus. Ich steche Sterne aus. Oma sticht Herzen aus. Die Kekse kommen in den Ofen. Jetzt müssen wir warten. Es duftet schon gut. Nach zehn Minuten sind sie fertig. Vorsicht, das Blech ist heiß. Wir lassen alles kühl werden. Dann male ich mit Zuckerguss. Ein Stern wird blau. Ein Herz wird rot. Zum Schluss probieren wir. Die Kekse schmecken lecker.' }
];
KIDS_TEXTS.forEach((t, i) => TEXTS.push(Object.assign(t, { id: 'g' + String(i + 1).padStart(2, '0'), unlock: 0, tier: 1, kids: true })));
