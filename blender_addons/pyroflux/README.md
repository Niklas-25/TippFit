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

Das erzeugt `pyroflux-0.4.0.zip`. In Blender: *Edit > Preferences > Get Extensions > Pfeil oben rechts > Install from Disk*.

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

Das Feuer beleuchtet seine Umgebung von selbst, Hilfslampen sind nicht nötig. Das Add-on legt dafür unsichtbare Lampen
in die Collection *… Light*. Sie folgen in jedem Bild der Lage, Größe, Farbe und Leistung der Flammen und berücksichtigen,
wie viel Licht der Rauch verschluckt. Beim Bake werden sie zu Keyframes und brauchen dann kein Add-on mehr.

| Einstellung im Shading-Node | Wirkung |
|---|---|
| *Light the Scene* | Feuerlicht ein oder aus. Aus heißt: Cycles muss das Licht der Flamme selbst suchen, das rauscht stark |
| *Light Detail* | Anzahl der Lampen, Vorgabe 192. Bei dichtem Rauch machen mehr Lampen das Licht ruhiger, für Kerzen reichen 16 |
| *Light Strength* | 1 ist so hell wie die sichtbare Flamme, andere Werte sind Geschmackssache |
| *Flame Intensity* | macht Flamme und Licht gemeinsam heller, auch nach dem Bake |

- **Belichtung:** Eine Flamme ist viel heller als alles, was sie beleuchtet. Bei Nacht deshalb wie ein Fotograf belichten:
  *Render Properties > Color Management > Exposure* anheben. Bei 0 ist die Flamme selbst richtig belichtet, für den
  Raum um sie herum sind 2 bis 6 nötig, dann brennt ihr Kern aus.
- Nach dem Bake Farben oder *Smoke Density* geändert, oder ein Bake aus einer älteren Version? **Update Fire Light** liest
  die Volumen neu ein.
- Farbe wie bei echtem Feuer: im Fire-Color-Node *Blackbody* einschalten.
- Freier Nebel in der Szene (Volume Scatter in der World) wird vom Feuer nur verrauscht beleuchtet.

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
3. *Preferences > System > Cycles Render Devices* auf **OptiX** stellen, in der Szene *Device* auf *GPU Compute*.
4. **Auto-Tune** ausführen, nach jedem Wechsel von Preset oder Domaingröße erneut. *Target Rate* 30 ist ein guter Start.
   Die Simulation belegt höchstens $45\,\%$ des Speichers, der Rest bleibt für Cycles und Windows.

Lange Rechenaufträge sind in Stücke geteilt, damit Windows den Grafiktreiber nicht wegen Zeitüberschreitung zurücksetzt.

Zu langsam? *Target Rate* erhöhen und neu abstimmen, dann *Viewport Resolution* senken, dann *Smoke Advection* auf
*Linear*. Beim Kompilieren der Shader meldet Blender `Push constants have a minimum supported size of 128 bytes`. Der
Hinweis ist harmlos, Blender weicht auf einen Uniform-Buffer aus.

Füllt sich die ganze Domain mit Feuer, im Combustion-Node *Expansion* senken. Bei kleinen Flammen reichen Werte bis 5.

Steigt der Speicher unter Vulkan ohne Ende, auf OpenGL wechseln. Mit dem Software-Treiber *llvmpipe* wächst er in
Blender 5.3.1 auch ohne dieses Add-on, sobald der Viewport neu gezeichnet wird. Auf echten Karten ist das nicht geprüft.

## Tests

```
blender --background --factory-startup --python blender_addons/pyroflux/tests/run_tests.py -- SolverTests
```

Weitere Klassen: `NodeTests`, `SceneTests`, `FieldTests`, `LightTests`, `AddonTests`, `RenderTests`. Ohne Namen laufen alle.
