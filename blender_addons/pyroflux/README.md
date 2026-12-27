# PyroFlux

Echtzeit-Simulation von Feuer, Rauch und Explosionen auf der GPU, direkt in Blender, mit eigenem Node-Editor.
Eigenständige Nachbildung der Arbeitsweise von EmberGen, ohne Code oder Dateien von JangaFX.
PyroFlux steht in keiner Verbindung zu JangaFX.

- **Blender:** ab 5.2 LTS
- **GPU:** Vulkan, OpenGL 4.3 oder Metal. Es werden keine zusätzlichen Pakete installiert.
- **Plan, Recherche und Stand:** [docs/PLAN.md](docs/PLAN.md)

## Installation

```
blender --command extension build --source-dir blender_addons/pyroflux
```

Das erzeugt `pyroflux-0.5.0.zip`. In Blender: *Edit > Preferences > Get Extensions > Pfeil oben rechts > Install from Disk*.

## Erste Schritte

1. Im 3D-Viewport `N` drücken und den Reiter **PyroFlux** öffnen.
2. **Add Effect** wählen: *Campfire*, *Candle*, *Gas Torch*, *Explosion* oder *Smoke*. Es entstehen Domain, Emitter und ein Node-Baum. In Blenders
   Startszene vorher den Würfel löschen, sonst brennt das Feuer in seinem Inneren.
3. *Simulation > Auto-Tune* klicken. Das misst die Grafikkarte und stellt die höchste Auflösung ein, die *Target Rate*
   noch erreicht.
4. **Start** drücken, dann **Open Node Editor**. Alle Werte wirken sofort.

## Node-Editor

```
Object Shape ─ Emitter ──┐
             Force ──────┤
Shape ─ Collider ────────┼─ Simulation ───────────┬─ Output
Combustion, Dissipation, ┤                        │
Motion, Sparks ──────────┘   Fire Color ─ Shading ┘
```

- **Emitter:** Temperature, Fuel, Smoke, Pressure, Velocity, Noise. **Combustion:** Zündung, Abbrand, Hitze, Ruß.
- Jede Zahl hat einen Eingang für Modulatoren: Oscillator, Flicker, Envelope (ADSR), Time, Math, Map Range, Value.
- `M` schaltet einen Node stumm, damit sind einzelne Emitter oder Kräfte schnell aus und wieder an.
- Verbundene Nodes ersetzen die Werte der Domain. Das Seitenpanel bearbeitet dieselben Werte. Ein Objekt, das in einem
  Node steht, gehorcht nur dem Node.

## Aussehen der Flammen

Brennstoff verbrennt erst dort, wo er sich mit Luft mischt. Frisches Gas leuchtet dabei blau, weiter oben entsteht
Ruß, der gelb bis rot glüht, beim Abkühlen dunkler wird und verdeckt, was hinter ihm liegt.

| Einstellung | Node | Wirkung |
|---|---|---|
| *Needs Air* | Combustion | 1: dünne Flammenhäute mit dunklem Kern. 0: brennt überall zugleich, wie Sprengstoff |
| *Blue Base* | Combustion | verzögert den Ruß, der Fuß der Flamme bleibt blau |
| *Flame Gain* | Combustion | Menge an Ruß. Fast 0 ergibt eine blaue Gasflamme |
| *Mixing* | Combustion | wie schnell sich Gas und Luft mischen, in $\mathrm{cm^2/s}$. Kerze etwa 1, Lagerfeuer 4, Hausbrand 40 |
| *Radiation* | Combustion | Abkühlung durch das Glühen, färbt die Spitzen orange und rot |
| *Self Absorption* | Combustion | dichte Flammen kühlen nur außen, dunkler Ruß umhüllt die Glut. Wichtig für Explosionen. Für große Feuer kleinere Werte: 6 m etwa 6, 20 m etwa 2 bis 4 |
| *Fuel Glow*, *Fuel* | Shading, Fire Color | Stärke und Farbe des blauen Leuchtens |
| *Flame Opacity* | Shading | Tiefe und scharfe Kanten. Kleine Flammen brauchen höhere Werte: Kerze 60, Lagerfeuer 40, Explosion 8 |
| *Glow Contrast* | Shading | wie viel heller heißer Ruß glüht als kühler |

- **Wird die Flamme weiß oder blass,** ist sie überbelichtet: *Exposure* oder *Flame Intensity* senken.
- **Farbdarstellung:** *Set Up Cycles* wählt *Filmic* mit *High Contrast*, solange die Szene noch auf Blenders Vorgabe
  *AgX* steht. AgX lässt helle Flammen blass und rosa wirken.
- **Echte Größe:** Die Kerze ist in Lebensgröße, ihre Domain 10 cm hoch. Je Kerze eine eigene Domain verwenden, denn
  ein Voxel sollte höchstens $0{,}8\,\mathrm{mm}$ groß sein.
- **Szenen aus 0.3** sehen mit 0.4 anders aus, weil anders verbrannt wird. Preset neu anwenden oder die Werte oben
  einstellen. Fertige Bakes behalten ihre Form, bekommen aber das neue Material.

## Feuer später starten

- **Ganze Simulation:** *Start Frame* oben im Reiter **PyroFlux** auf das gewünschte Bild setzen. Davor ist die Domain leer, es wird
  nichts gerechnet, gespeichert oder beleuchtet. 0 heißt: von Anfang an.
- **Einzelner Emitter:** *Emit* im Emitter-Node (oder im Seitenpanel) mit Keyframes ein- und ausschalten. Maus über das
  Häkchen, `I` drücken. *Delay* und Stöße einer Explosion zählen ab dem Einschalten. So zündet ein Feuer nach dem anderen.
- Keyframes wirken in *Playback > Timeline*, in Bakes und in Bildfolgen. In *Live* läuft die Zeit unabhängig von der
  Zeitleiste.

## Explosionen

Eine Explosion ist eine Wolke aus Brennstoff, die zündet. Verbrannter Brennstoff wird zu heißem Gas und braucht Platz,
das treibt die Wolke auseinander. Druck am Emitter ist nicht mehr nötig.

| Einstellung | Node | Wirkung |
|---|---|---|
| *Fuel* | Emitter | bestimmt die Größe der Explosion, zusammen mit der Größe des Emitters |
| *Blast* | Combustion | Gas je verbranntem Brennstoff. Eine Wolke wächst auf etwa das $(1 + \text{Blast} \cdot \text{Fuel})$-Fache ihres Volumens |
| *Hot Core* | Emitter | heißer Anteil des Emitters. Klein: Die Zündung läuft von innen nach außen. 1: Alles zündet zugleich |
| *Burn Rate* | Combustion | hoch: harter Knall. Niedrig: langsam aufwallender Feuerball |
| *Noise* | Emitter | ungleich verteilter Brennstoff, macht den Feuerball zerklüftet |

Beispiel: *Fuel* 5 und *Blast* 4 ergeben das 21-fache Volumen, also etwa den $\sqrt[3]{21} \approx 2{,}8$-fachen Radius. Bei
*Blast* 0 brennt derselbe Brennstoff ohne Druckwelle ab.

## Rendern

Die laufende Simulation liegt als echtes Volume-Objekt in der Szene. Dichte, Farben und Flammenstärke aus den Nodes
steuern sein Material.

Das Add-on ist auf **Cycles** ausgelegt. *Add Effect* und *Set Up Cycles* stellen die Szene passend ein.

| Renderer | Ergebnis |
|---|---|
| Solid-Ansicht | schnelle farbige Vorschau des Add-ons, Objekte mitten in den Flammen verdeckt sie nur ungefähr |
| Cycles | Flammen, Rauch und Funken, das Feuer beleuchtet die Szene |
| EEVEE, Material Preview | läuft mit, wird aber nicht mehr eigens abgestimmt |
| Workbench, fertiges Bild | nur graue Dichte, denn Workbench kennt weder Materialien von Volumen noch Leuchten |

### Feuer als Lichtquelle

Das Feuer beleuchtet seine Umgebung von selbst, Hilfslampen sind nicht nötig. *Light From* im Shading-Node bestimmt wie:

| *Light From* | Wirkung |
|---|---|
| *Automatic* | Vorgabe. In Cycles leuchtet die Flamme selbst. Lampen nur bei Domains unter 50 cm (Kerzen), in EEVEE oder wenn *Light Strength* nicht 1 ist |
| *Flame* | immer die Flamme selbst: genau und schnell, auch für Flächen mitten im Feuer |
| *Lamps* | unsichtbare Lampen in der Collection *… Light* folgen den Flammen. Weniger Rauschen bei winzigen Flammen, sonst deutlich langsamer und nur eine Näherung |

- *Flame Intensity* macht Flamme und Licht gemeinsam heller, auch nach dem Bake.
- *Light Detail* und *Light Strength* wirken nur auf Lampen. Für Kerzen reichen 16 Lampen.
- Beim Bake werden Lampen zu Keyframes und brauchen dann kein Add-on mehr.
- **Belichtung:** Eine Flamme ist viel heller als alles, was sie beleuchtet. Bei Nacht deshalb wie ein Fotograf belichten:
  *Render Properties > Color Management > Exposure* anheben. Bei 0 ist die Flamme selbst richtig belichtet, für den
  Raum um sie herum sind 2 bis 6 nötig, dann brennt ihr Kern aus.
- Nur mit Lampen: Nach dem Bake Farben oder *Smoke Density* geändert, oder ein Bake aus einer älteren Version?
  **Update Fire Light** liest die Volumen neu ein.
- Farbe wie bei echtem Feuer: im Fire-Color-Node *Blackbody* einschalten.
- Freier Nebel in der Szene (Volume Scatter in der World) wird vom Feuer nur verrauscht beleuchtet.

### Cycles schnell halten

1. **Render with the Graphics Card** in *Render and Export* drücken. Das wählt das schnellste Backend und nur die
   Grafikkarte. Ein zusätzlich angehakter Prozessor bremst sie.
2. **Set Up Cycles** drücken, auch in Szenen aus älteren Versionen. Das stellt 256 Samples, *Noise Threshold* 0,03,
   Denoising auf der Grafikkarte, einen Volumen-Bounce und *Persistent Data* ein. Selbst gewählte Werte für Samples und
   Threshold bleiben.
3. Das Panel meldet, was unnötig bremst.

Bis 0.4 war Cycles mit Feuer sehr langsam, obwohl die Karte voll ausgelastet schien: Das Material enthielt einen
Light-Path-Node, und Cycles berechnet dann die Grenzen des Volumens für jeden Schattenstrahl neu, statt sie einmal
vorzubereiten. Vermutlich wartet die Karte dabei vor allem auf Speicherzugriffe und bleibt deshalb kühl. Wer das Material
selbst umbaut, sollte diesen Node meiden.

### Hinweise

- **Render Image** rendert genau den aktuellen Zustand. F12 zeigt den zuletzt übergebenen, meist weniger als eine
  Sekunde alt.
- **Bake and Render Animation** schreibt erst alle Frames als VDB und rendert dann mit der eingestellten Engine.
- Funken sind in EEVEE und Cycles dünne, glühende Striche. *Width* und *Trail* im Sparks-Node bestimmen Dicke und Länge.
- Ruckelt die Rendered-Ansicht, *Render and Export > Detail* auf *Half* stellen. Bei Pause wird wieder voll aufgelöst.

- Blender hält übergebene Volumen im Arbeitsspeicher, bis *Preferences > System > Memory Cache Limit* erreicht ist
  (Vorgabe 4096 MB). Der RAM-Verbrauch steigt also anfangs und bleibt dann stehen.

## Hindernisse

Jede sichtbare Fläche in der Domain ist ein Hindernis: Meshes, Kurven, Text, Metaballs und Instanzen, auch bewegt oder
verformt. Ein Objekt, das die Domain oder den Emitter umschließt, gilt als hohl, zum Beispiel ein Raum. Ein Docht oder
Holzscheit mitten im Emitter bleibt massiv.

- Ausnehmen: Objekt auswählen, *Active Object > Ignore*. Objekte mit Anzeige als *Wire* oder *Bounds* zählen nicht.
- Brennendes Objekt: Rolle *Emitter* und **Also Obstacle** einschalten.
- Wände, die dünner als ein Voxel sind, werden auf eine Voxelschicht verdickt. Drähte und Krümel, die in zwei
  Richtungen kleiner als ein Voxel sind, werden ausgelassen.
- Viele Kopien desselben Meshes sind günstig, wenn sie gleichmäßig skaliert sind: Sie teilen sich ein Distanzfeld.
  Ungleichmäßig skalierte Kopien brauchen je ein eigenes.

## Kraftfelder

- Eigene: *Forces > Add Force* oder Force-Node mit Line, Point, Toroidal, Noise, Drag und Wind.
- Blenders Felder wirken direkt: Wind, Force, Vortex, Turbulence, Drag, Harmonic und Charge, samt Falloff, Mindest- und
  Höchstabstand. Der Falloff ist immer kugelförmig. *Blender Fields* regelt ihren Einfluss.
- **Only in Smoke** steht auf 1: Die Kraft bewegt Rauch und Feuer. Bei 0 bewegt sie die gesamte Luft.
- **Speed Limit** verhindert, dass eine Kraft die Strömung endlos beschleunigt. Bei Blenders Feldern ist die Stärke
  zugleich die Höchstgeschwindigkeit in m/s.
- Luft strömt in Ruhe in die Domain und wird erst darin schneller. Ein eigener Wind mit 3 m/s erreicht in der Mitte
  einer 2 m breiten Domain etwa 2,4 m/s, einer mit 8 m/s etwa 5 m/s. Für mehr Wirkung die Stärke erhöhen.

## Windows 11 mit GeForce RTX 5060 Ti 16 GB

1. Aktuellen NVIDIA-Studio-Treiber installieren.
2. *Preferences > System > Backend* auf **Vulkan** lassen, das ist in Blender 5.3 unter Windows der Standard. Bei
   Problemen auf OpenGL wechseln.
3. *Render and Export > Render with the Graphics Card* drücken. Von Hand: *Preferences > System > Cycles Render Devices* auf
   **OptiX**, nur die Karte anhaken, nicht den Prozessor, und in der Szene *Device* auf *GPU Compute*.
4. **Auto-Tune** ausführen, nach jedem Wechsel von Preset oder Domaingröße erneut. *Target Rate* 30 ist ein guter Start.
   Die Simulation belegt höchstens $45\,\%$ des Speichers, der Rest bleibt für Cycles und Windows.

Lange Rechenaufträge sind in Stücke geteilt, damit Windows den Grafiktreiber nicht wegen Zeitüberschreitung zurücksetzt.

Zu langsam? *Target Rate* erhöhen und neu abstimmen, dann *Viewport Resolution* senken, dann *Smoke Advection* auf
*Linear*. Beim Kompilieren der Shader meldet Blender `Push constants have a minimum supported size of 128 bytes`. Der
Hinweis ist harmlos, Blender weicht auf einen Uniform-Buffer aus.

Füllt sich die ganze Domain mit Feuer, im Combustion-Node *Expansion* senken, bei Explosionen *Blast* oder *Fuel*. Bei
kleinen Flammen reichen Werte bis 5.

Steigt der Speicher unter Vulkan ohne Ende, auf OpenGL wechseln. Mit dem Software-Treiber *llvmpipe* wächst er in
Blender 5.3.1 auch ohne dieses Add-on, sobald der Viewport neu gezeichnet wird. Auf echten Karten ist das nicht geprüft.

## Tests

```
blender --background --factory-startup --python blender_addons/pyroflux/tests/run_tests.py -- SolverTests
```

Weitere Klassen: `NodeTests`, `SceneTests`, `FieldTests`, `LightTests`, `AddonTests`, `RenderTests`. Ohne Namen laufen alle.

Mit dem Software-Treiber *llvmpipe* unter Vulkan die Tests von `SolverTests` in kleinen Gruppen starten, zum Beispiel
`-- SolverTests.test_forces`. Der Treiber gibt die Descriptor-Sets eines laufenden Prozesses nicht frei und bricht nach etwa
60 000 Rechenschritten ab. Grafikkarten melden einen vollen Pool, dann räumt Blender auf.
