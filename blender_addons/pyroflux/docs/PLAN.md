# 10-Punkte-Plan: EmberGen-Funktionalität in Blender

Stand: 27.12.2026, Version 0.5.0

## Ausgangslage

### Was EmberGen ausmacht

Quelle ist, wenn nicht anders angegeben, die [Node List](https://docs.jangafx.com/embergen/pages/references/node_list.html).

- **Solver:** Smoke, Fuel, Temperature, Flames und Velocity auf einem Voxelgitter. Der Druck wird mit
  Multigrid-V-Zyklen gelöst und kann die Lösung des letzten Schritts wiederverwenden.
- **Verbrennung:** Fuel zündet ab einer Temperatur, erzeugt Hitze, Flammen und Gasdruck. Unter der
  Extinktionstemperatur werden Flammen zu Rauch.
- **Geschwindigkeit:** Alles bleibt auf der GPU, auch das Rendering. Bei EmberGen 1.x ist das Gitter dicht, laut
  JangaFX schafft Version 2 durch dünn besetzte Gitter
  [etwa 10- bis 15-mal so viele Voxel](https://jangafx.com/roadmap/embergen/future-features).
- **Referenzwert:** Eine RTX 2080 Ti rechnete 2019 $512^3$ Voxel „nahe Echtzeit“ (Aussage von JangaFX,
  [Reddit](https://redlib.hackliberty.org/r/Simulated/comments/e69w4k/playing_around_with_fire_and_smoke_simulations/f9q7sd8/?context=3)).

### Wie Blender das ermöglicht

- Das Modul [`gpu`](https://docs.blender.org/api/current/gpu.html) führt Compute-Shader aus. Blender übersetzt
  dasselbe GLSL für [OpenGL, Vulkan und Metal](https://developer.blender.org/docs/features/gpu/glsl_cross_compilation/).
- Python erteilt nur Befehle, pro Schritt etwa 150 bis 200. Die Rechenzeit fällt auf der GPU an, deshalb ist
  Python kein Engpass, solange keine Daten zurückgelesen werden.
- CUDA oder eine eigene C++-Bibliothek wären pro Betriebssystem zu bauen und an einen Hersteller gebunden. Darum
  nutzt das Add-on ausschließlich Blenders eigenes Modul.

## Die 10 Punkte

### 1. Architektur festlegen ✅

`core/` enthält den Solver ohne Bezug zu Szene oder UI. `snapshot.py` übersetzt die Szene in reine Daten,
`runtime.py` steuert die Echtzeit, `export.py` schreibt Dateien. `nodes.py` ist der Node-Editor mit derselben
Verdrahtung wie in EmberGen. Objekte geben Ort und Form vor, die Nodes alle Werte. Ohne Node-Baum gelten die Werte an
den Objekten.

### 2. Strömungslöser ✅

Gelöst werden die inkompressiblen Euler-Gleichungen mit Quellterm:

$$\frac{\partial \mathbf{u}}{\partial t} + (\mathbf{u}\cdot\nabla)\mathbf{u} = -\frac{1}{\rho}\nabla p + \mathbf{f}, \qquad \nabla\cdot\mathbf{u} = s$$

- Versetztes Gitter (MAC) gegen Schachbrettmuster im Druck
- Advektion semi-Lagrange, wahlweise MacCormack mit Begrenzer
- Druck über $\nabla^2 p = \nabla\cdot\mathbf{u}^* - s$ mit Multigrid und Rot-Schwarz-Gauß-Seidel
- Auf den groben Gittern zählt jede Zellfläche mit ihrem offenen Anteil $a \in [0, 1]$, und die Korrektur wird nicht durch
  Wände interpoliert. Ohne beides divergiert der Löser an dünnen Wänden: im Ofen des Belastungstests um den Faktor
  $2{,}4$ pro Zyklus

### 3. Verbrennung ✅

Mit Brennstoff $F$, Temperatur $T$, glühendem Ruß $\Phi$ und Rauch $S$ brennt pro Sekunde der Anteil $k\,b/F$ mit

$$b = \sigma\!\left(\frac{T}{T_\text{Zünd}}\right)\frac{F}{1 + (2aF)^2}$$

- $\sigma$ steigt von $0{,}8$ bis $1{,}2\,T_\text{Zünd}$ weich von 0 auf 1. $a$ ist *Needs Air*: Reiner Brennstoff brennt
  langsam, am schnellsten geht es bei $F = \frac{1}{2a}$, also an der Grenze zur Luft. So entstehen Flammenhäute statt
  gefüllter Wolken.
- Hitze und Ruß: $T \mathrel{+}= h\,\Delta F$ und
  $\Phi \mathrel{+}= g\,\Delta F\left[1 - \beta + \beta\,\min(0{,}1 + 15\,\Phi,\,1)\right]$. Ruß wächst auf Ruß, mit *Blue Base* $\beta$ bleibt
  frisches Gas deshalb zuerst rußfrei und blau.
- Mehr als etwa $2600\,\mathrm{K}$ erreicht die Verbrennung an Luft nicht, egal wie viel Brennstoff da ist. Der Zuwachs
  ist $\left(2600\,\mathrm{K} - T\right)\left(1 - e^{-h\,\Delta F / (2600\,\mathrm{K} - T)}\right)$.
- Strahlung $\dot T = -c\,\varepsilon\,T^4$, exakt gelöst: $T' = T\left(1 + 3c\,\varepsilon\,\Delta t\,T^3\right)^{-1/3}$ mit $T$ in $1000\,\mathrm{K}$
- $\varepsilon = \frac{1}{6}\sum_{i=1}^{6} e^{-\tau_i}$ ist der Teil der Strahlung, der das Feuer verlässt, geschätzt aus der optischen Tiefe von
  Ruß und Rauch in sechs Richtungen (*Self Absorption*). Dünne Flammen kühlen überall, ein dichter Feuerball nur an der
  Oberfläche. Außen wird er dunkel, innen bleibt er heiß und leuchtet durch die Risse.
- Mischung von $T$, $F$ und $\Phi$ durch Diffusion in physikalischen Einheiten, dazu ein kleiner Anteil, der mit der
  Geschwindigkeit wächst und die Wirbel unterhalb der Voxelgröße ersetzt

**Explosionen** treibt der Brennstoff selbst an. Verbrennt in einem Schritt die Menge $\Delta F$, dehnt sich das Gas mit *Blast*
$B$ um den Anteil $B\,\Delta F$ aus. Das geht als Divergenz $\nabla\cdot\mathbf{u} = \frac{B\,\Delta F}{\Delta t}$ in den Drucklöser. Der noch unverbrannte
Brennstoff wird dabei verdünnt, $F' = \frac{F - \Delta F}{1 + B\,\Delta F}$, sonst entstünde er aus dem Nichts. Daraus folgt für eine Wolke mit Anfangswert $F_0$

$$\frac{V}{V_0} = 1 + B\,F_0$$

Gemessen mit $B = 5$: $F_0 = 1, 2, 4$ ergibt das $5{,}3$-, $10{,}7$- und $22{,}8$-fache Volumen statt $6$, $11$ und $21$. Je Schritt ist
$\Delta F \le \frac{1}{B}$, das Volumen verdoppelt sich also höchstens.

Unter $T_\text{Ext}$ wird $\Phi$ zu $S$. Beide Dissipationsarten von EmberGen (× und −) sind vorhanden.

### 4. Kräfte ✅

Auftrieb $\mathbf{f} = \left(\beta\,T - w\,S\right) g\,\hat{\mathbf{z}}$ mit $T$ in $1000\,\mathrm{K}$, Vorticity Confinement
$\mathbf{f} = \varepsilon\,(\mathbf{N}\times\boldsymbol{\omega})$, Turbulenz und Shredding. Dazu Kraftobjekte:
Line, Point, Toroidal, Noise, Drag und Wind, sowie sieben von Blenders eigenen Kraftfeldern.

Luft, die durch offene Seiten einströmt, ist in Ruhe. Sonst schaukelt sich ein Querwind auf, den nichts bremst:
im Test bis $2\,\mathrm{m/s}$ ohne jede Kraft, mit der Regel höchstens $0{,}02\,\mathrm{m/s}$.

Eine Kraft $\mathbf{f} = f(r)\,\hat{\mathbf{r}}$ auf die gesamte Luft ist wirbelfrei ($\nabla\times\mathbf{f} = 0$). Die
Druckprojektion hebt sie auf, sie bliebe also ohne sichtbare Wirkung. Deshalb wirken Kräfte standardmäßig nur dort, wo
Rauch oder Feuer ist. Gegen endlose Beschleunigung nähert sich die Strömung der Grenze $v_\text{max}$:

$$v(t + \Delta t) = v_\text{max} + \left(v(t) - v_\text{max}\right) e^{-f\,\Delta t / v_\text{max}}$$

### 5. Emitter und Collider ✅

Fünf Grundformen und beliebige Meshes über Distanzfelder, auch verformt. Rauschen, Druck, Anfangsgeschwindigkeit,
Übertragung der Objektbewegung und Bursts.

Alle sichtbaren Flächen der Szene sind Hindernisse, ohne dass man sie auswählen muss. Die Distanzfelder berechnet die
GPU aus den Dreiecken, das Vorzeichen folgt aus der Windungszahl
$w(\mathbf{p}) = \frac{1}{4\pi}\sum_i \Omega_i(\mathbf{p})$. Meshes mit mehr als $24\,000$ Dreiecken werden vorher
vereinfacht. Ruhende Objekte werden nicht neu berechnet.

### 6. Leistung ✅ (Messung auf echter GPU offen)

- Kacheln aus $8^3$ Voxeln ohne Inhalt werden bei Rauch-Advektion, Licht und Raymarching übersprungen
- Emitter, Collider und Kräfte rechnen nur in ihrem Umfeld
- Zurückgelesen wird nur der Bereich mit Rauch, und nur für die Renderer: höchstens die Hälfte der Zeit bei
  offener Rendered-Ansicht, sonst ein Fünftel. 16-Bit-Texturen, Speicher für Extras erst bei Bedarf

Speicherbedarf: rund $58\,\mathrm{Byte}$ je Voxel, mit allen Optionen rund $76\,\mathrm{Byte}$. Für $256^3$ sind das
$0{,}9$ bis $1{,}2\,\mathrm{GiB}$, für $512^3$ $7{,}3$ bis $9{,}6\,\mathrm{GiB}$.

**Zielsystem Windows 11, RTX 5060 Ti 16 GB** ([4608 Kerne, $448\,\mathrm{GB/s}$](https://www.pugetsystems.com/parts/Video-Card/NVIDIA-GeForce-RTX-5060-Ti-16GB-16282/)):
Auto-Tune liest den Speicher über `nvidia-smi` aus, weil es die Karte auch mit 8 GB gibt, misst den Löser mit der
aktuellen Szene und wählt danach die Auflösung. Feste Vorgaben wären ohne Messung auf dieser Karte geraten.
[Vulkan](https://developer.blender.org/docs/release_notes/5.3/eevee/) ist in Blender 5.3 unter Windows Standard.

### 7. Echtzeit-Rendering im Viewport ✅

Raymarching mit Lichtvolumen: Lampen der Szene mit Schatten, Umgebungslicht, Feuerschein auf dem Rauch,
Farbverlauf oder Schwarzkörper, Funken. Die Tiefe wird geschrieben, damit Szenenobjekte das Volumen verdecken.

**Farbe der Flamme:** Mit $t = \frac{T - T_\text{min}}{T_\text{max} - T_\text{min}} \in [0, 1]$, Farbverlauf $\mathbf{c}(t)$ und Kontrast $\gamma$ strahlt
ein Voxel pro Meter

$$\mathbf{j} = I\left[\Phi\,t^{\gamma}\,\mathbf{c}(t) + q\,\mathbf{c}_\text{Gas}\,b\,\min(4b, 1)\,e^{-10\,\Phi}\right], \qquad \kappa = \rho\,S + \kappa_\Phi\,\Phi$$

Der zweite Teil ist das blaue Leuchten der Verbrennung selbst. Es kommt aus brennstoffreichem Gas vor der Rußzone. Der Ruß
verschluckt über $\kappa_\Phi$ auch Licht, das gibt der Flamme Tiefe. Vorschau, Material und Lampen rechnen mit derselben Formel.

**Funken** sind Kanten in einem Mesh, eine je Funke und Bild. Geometry Nodes blenden das aktuelle Bild ein und geben den
Kanten eine Dicke. Der Bake braucht dafür weder Zusatzdateien noch das Add-on.

**Alle Renderer:** Der Draw-Callback schreibt den aktuellen Zustand als VDB in den temporären Ordner, der Timer weist die
Datei einem Volume-Objekt zu. Dessen Material rechnet dieselben Farben wie die Vorschau. Mittlere Helligkeit (Rot) im
Vergleich, linear gemessen mit Version 0.3:

| Szene | Vorschau | EEVEE | Cycles |
|---|---|---|---|
| Lagerfeuer ohne Funken | 0,0197 | 0,0194 | 0,0197 |
| Rauch mit Sonne | 0,0037 | 0,0037 | 0,0045 |

**Feuer als Lichtquelle (Cycles):** Ab 0.5 leuchtet das Volumen selbst, ohne Lampen. Das Licht stimmt damit auch auf Flächen
mitten in den Flammen. Bis 0.4 ersetzten Lampen das Licht, und ein Light-Path-Node blendete das Volumen für diffuse Strahlen
aus. Dieser Node war die Bremse: Ist er im Material, verwirft Cycles für alle Strahlen außer denen der Kamera die
vorberechneten Grenzen des Volumens und schätzt sie je Oktalbaum-Zelle mit vier vollen Shader-Auswertungen neu
(`intern/cycles/kernel/integrator/shade_volume.h`). Dazu kamen 192 Lampen mit Schattenstrahlen durch den Rauch, 4096 Samples
und ein zweiter Volumen-Bounce.

Rechenzeit für gleiches Rauschen, Version 0.5 gegen 0.4, nur auf dem Prozessor gemessen:

| Szene | ganzes Bild | nur Flächen |
|---|---|---|
| Feuer im Ofen, Kamera A und B | $37\,\%$ und $26\,\%$ | $49\,\%$ und $24\,\%$ |
| Brennendes Haus, Kamera A und B | $51\,\%$ und $41\,\%$ | $45\,\%$ und $41\,\%$ |
| Explosion, Kamera B | $40\,\%$ | $27\,\%$ |

Dazu kommen ein statt zwei Volumen-Bounces (Rauchszene: $56\,\%$ der Zeit, $6\,\%$ dunkler), *Persistent Data* (3,4 statt 4,2 s
je Bild am Haus, gleiches Bild) und 256 statt 4096 Samples mit Denoising.

Alles zusammen, ein ganzes Bild mit den Einstellungen von *Set Up Cycles* der jeweiligen Version ($192 \times 108$ Pixel, Prozessor,
gebackene Volumen, Abweichung vom Referenzbild mit 1500 Samples als RMSE der Anzeigewerte):

| Szene, Bild 40, Kamera A | 0.4 | 0.5 | Gewinn | Abweichung 0.4 und 0.5 |
|---|---|---|---|---|
| Feuer im Ofen | 28,7 s | 6,3 s | $4{,}6\times$ | 0,012 und 0,014 |
| Brennendes Haus | 53,2 s | 6,4 s | $8{,}3\times$ | 0,027 und 0,025 |

Auf einer Grafikkarte ist das noch nicht gemessen.

**Lampen** bleiben für Domains unter 50 cm, für EEVEE und für eigene Lichtstärken. Ein Strahl trifft eine Kerzenflamme sonst
zu selten, denn Cycles sampelt leuchtende Volumen nicht gezielt, ein Strahl muss die Flamme zufällig
treffen. Deshalb teilt `lights.py` die Flamme in Gruppen, und jede wird zu einer Kugellampe. Strahlt das Volumen $j$ pro
Meter ab, gilt für die Leistung einer Lampe am Ort $\mathbf{x}_L$

$$P = \frac{4\pi}{\bar T(\mathbf{x}_L)} \int j\,\bar T\,\mathrm{d}V, \qquad \bar T(\mathbf{x}) = \frac{1}{4\pi}\oint e^{-\tau(\mathbf{x},\,\omega)}\,\mathrm{d}\omega$$

$\bar T$ ist der Teil des Lichts, der den Rauch verlässt, berechnet über die 26 Lebedev-Richtungen. Er entscheidet, wo die
Lampen sitzen: Bei einem Feuerball kommt fast alles Licht aus der Außenschicht. Eine Lampe mit Radius $r$ ragt aus dem Rauch
heraus, deshalb wird $\bar T(\mathbf{x}_L)$ für jede Lampe ab dem Abstand $\frac{2}{3}r$ neu verfolgt. An Hindernissen endet der Radius,
sonst schiene die Lampe durch dünne Wände. Das Material blendet das eigene Licht des
Volumens für diffuse Strahlen aus, damit nichts doppelt zählt. Rauch, Spiegelungen und Kamera sehen weiter die Flamme.

Eine Lampe sammelt nur Flammen ein, die sie auch sieht. Zellen hinter einer Wand suchen unter den 16 nächsten Lampen eine
in Sichtweite. Finden sie keine, bekommen sie die schwächste Lampe, sobald ihr Feuer heller ist als deren Gruppe. An
Hindernissen sind die Zellen höchstens zwei Voxel groß, damit keine auf beiden Seiten einer Wand liegt. Vorher trugen
Lampen vor der Hauswand das Licht des Feuers im Zimmer nach draußen.

Licht auf den Flächen der Testszenen, die nur das Feuer beleuchtet, verglichen mit reiner Pfadverfolgung (80 bis 150 gegen
600 bis 1500 Samples, 192 Lampen, gebackene Volumen aus Version 0.4). Die Blöcke sind $10 \times 10$ Pixel groß, gezählt sind die mit
$90\,\%$ des Lichts:

| Szene | Licht gesamt | Median der Blöcke | mittlere Hälfte der Blöcke | gesamt ohne Prüfung der Wände |
|---|---|---|---|---|
| Feuer im Ofen, Bild 40 | $95\,\%$ | $95\,\%$ | $81$ bis $113\,\%$ | $101\,\%$ |
| Brennendes Haus, Bild 40 | $110\,\%$ | $91\,\%$ | $70$ bis $119\,\%$ | $266\,\%$ |
| Explosion, Bild 30 | $92\,\%$ | $99\,\%$ | $84$ bis $111\,\%$ | $86\,\%$ |

- Flächen innerhalb des Volumens fehlen in dieser Tabelle. Mit ihnen geben die Lampen nur $74$ bis $81\,\%$ (Ofen) und $69\,\%$
  (Explosion) des Lichts ab. Auch deshalb sind sie nicht mehr die Vorgabe.
- Die Lampen folgen denen des Bildes davor, deshalb schwanken die Werte je nach Verlauf um etwa $10\,\%$.
- Das sind Mittelwerte. Direkt an einer Wand neben den Flammen können einzelne Stellen deutlich zu hell oder dunkel sein.
- Im dichten Feuerball schwankt das Licht an einem Punkt von Bild zu Bild um etwa $10\,\%$ mehr als in Wirklichkeit, am
  Haus um $4\,\%$ (gemessen mit Version 0.3). Mehr Lampen machen es ruhiger.
- Der Gewinn ist bei kleinen Feuern am größten: Am Lagerfeuer rauschten beleuchtete Flächen bei 64 Samples ohne Lampen
  etwa siebenmal so stark. Das galt je Sample. Bei gleicher Rechenzeit ist die Flamme selbst in den großen Szenen besser.

### 8. Integration in Blender ✅

Regeln, damit das Add-on stabil läuft:

- GPU-Arbeit im Live-Betrieb nur im Draw-Callback, Szenendaten nur außerhalb davon
- Keine gespeicherten Verweise auf Blender-Daten, denn
  [Undo kann sie ungültig machen](https://docs.blender.org/api/dev/info_gotchas_crashes.html). Gemerkt wird nur `session_uid`
- Keine Threads, denn Blenders Python-Schnittstelle ist dafür nicht ausgelegt
- Ein Fehler beendet die Simulation mit Meldung, statt sich bei jedem Neuzeichnen zu wiederholen
- Kein `NodeTree.update()`: Blender ruft es beim Registrieren auf, wenn die Sockets vorhandener Bäume noch keinen Typ
  haben, und stürzt ab
- `unregister()` entfernt Timer, Handler und Shader vollständig
- Paket als [Extension](https://docs.blender.org/manual/en/5.0/advanced/extensions/getting_started.html) mit
  Manifest und begründeter Berechtigung

### 9. Export ✅

OpenVDB (Dichte, Temperatur, Flamme, Brennstoff, Geschwindigkeit) mit fertigem Material. Lampen, falls verwendet, werden zu Keyframes.
Vor *Start Frame* entstehen keine Volumen.
Bildsequenz und Flipbook als PNG oder EXR, mit den Pässen Combined, Smoke und Emissive.

### 10. Qualitätssicherung und Ausbau 🔶

85 automatische Tests decken Physik, Kraftfelder, Hindernisse, Nodes, alle drei Renderer, Export und Animation ab. Sie laufen unter Blender 5.2.0 und
5.3.1. Die Oberfläche wurde unter 5.3.1 mit OpenGL und Vulkan geprüft, allerdings nur mit einem Software-Treiber. Offen, nach Nutzen geordnet:

1. Messung auf der RTX 5060 Ti unter Windows, danach AMD, Intel und Apple
2. Dünn besetztes Gitter wie in EmberGen 2. Bisher ist der Speicher dicht belegt und Druck und Geschwindigkeit
   werden überall gerechnet
3. Upscaling, nahtlose Schleifen, Hourglass-Filter
4. Partikel als Emitter samt Alembic-Export, Vorticles, Vektorfelder
5. Weitere Pässe (Six-Point, Normalen, Bewegungsvektoren), farbiger Rauch, Volume Processing

### Belastungstest

Fünf Szenen mit steigender Schwierigkeit, gerechnet mit einem Software-Treiber auf vier CPU-Kernen. Die Zeiten sagen
deshalb nichts über eine Grafikkarte aus. In keiner Szene traten ungültige Werte (NaN) auf.

| Szene | Voxel | Hindernisse | Besonderheit |
|---|---|---|---|
| Kerzen | $208 \times 112 \times 160$ | 40 | Flammen von 2 cm Höhe |
| Ofen | $160 \times 128 \times 288$ | 133 | Rost, Scheite, dünne Wände, enge Spalte |
| Hausbrand | $176 \times 160 \times 224$ | 93 | sechs Brandherde, Fenster, Loch im Dach |
| Wald | $224 \times 160 \times 128$ | 194 | 29 Kraftfelder, davon 15 von Blender |
| Explosion | $256 \times 192 \times 176$ | 138 | zwei fliegende Autos, eines brennt, 70 Trümmer |

Gefunden und behoben: kleine Emitter zündeten nicht, der Drucklöser divergierte an dünnen Wänden, Dochte und Drähte
erstickten die Flamme, ein Wald aus Kopien brauchte 283 statt 6 Distanzfelder, ab dem 513. Objekt fielen Hindernisse
ohne Meldung weg.

Für Version 0.4 wurden alle fünf Szenen mit der neuen Verbrennung neu gerechnet, beleuchtet nur vom Feuer:

| Szene | Voxel | Besonderheit |
|---|---|---|
| Kerzen | $4 \times 80 \times 80 \times 160$ | eigene Domain je Kerze, $0{,}6\,\mathrm{mm}$ je Voxel, Docht als Hindernis |
| Ofen | $128 \times 112 \times 240$ | Flammen zwischen Scheiten |
| Hausbrand | $160 \times 128 \times 192$ | Rußflammen vor Fassaden |
| Wald | $176 \times 128 \times 96$ | jetzt mit Feuer am Boden statt nur Rauch |
| Explosion | $224 \times 160 \times 160$ | dunkle Rußwolken, heiße Risse |

Gefunden und behoben: Der Docht galt als hohler Raum und füllte sich mit Hitze, Funken waren in Cycles unsichtbar, kleine
Lampen brannten helle Flecken in Fassaden, Flammen endeten vor Scheiten in Voxelstufen, und schnelle Flammen sprangen
durch Wände, weil die Rückverfolgung der Advektion bis zu 8 Voxel weit reicht. Sie endet jetzt an der ersten Wand.
Außerdem beult *Noise* einen Emitter weit über seine Form hinaus aus, am Ofen bis vor die Außenwand. Teile hinter einer
Wand geben jetzt nichts mehr ab.

Für Version 0.5 läuft die Explosion ohne Druck, nur über Brennstoff. Dabei gefunden und behoben: Neben bewegten Hindernissen
stieg die Temperatur bis über $5000\,\mathrm{K}$, obwohl die Verbrennung bei $2600\,\mathrm{K}$ endet. Zellen, die ein Hindernis
gerade erst bedeckt hatte, enthielten noch heißes Gas, und die Korrektur an Wänden rechnete es bis zum Vierfachen hoch.
Der Fehler steckte auch in 0.4. Jetzt zählen dort nur freie Zellen, die Höchsttemperatur der Szene ist $2594\,\mathrm{K}$.

## Funktionsvergleich

| EmberGen | PyroFlux |
|---|---|
| Simulation, Combustion, Dissipation, Projection | ✅ Sauerstoff nur angenähert (*Needs Air*), ohne Masken |
| Emitter: Volume | ✅ |
| Emitter: Particles | 🔶 nur sichtbare Funken, sie speisen nichts in die Simulation ein |
| Collider | ✅ ohne Reibung und Abprallen |
| Force: Line, Point, Toroidal, Noise | ✅ mit Chaos, Maske nur nach Rauch und Feuer |
| – | ✅ Blenders Felder Wind, Force, Vortex, Turbulence, Drag, Harmonic, Charge |
| Force: Vorticles, Vector Field | ❌ |
| Shapes | 🔶 Kugel, Box, Zylinder, Kegel, Torus, Mesh |
| Modulators | ✅ Oscillator, Flicker, Envelope, Time, Math, Map Range, Value. ❌ MIDI |
| Import, Camera | ✅ über Blender |
| Shading | 🔶 ohne Schärfung und Emissive Masking |
| Export: VDB, Bilder, Flipbook | ✅ |
| Export: Alembic-Partikel | ❌ |
| Volume Processing, Loop, Upscaling | ❌ |
| Node-Editor | ✅ ohne Node-Gruppen |
