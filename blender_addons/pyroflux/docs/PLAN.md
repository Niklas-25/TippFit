# 10-Punkte-Plan: EmberGen-Funktionalität in Blender

Stand: 24.12.2026, Version 0.1.0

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
`runtime.py` steuert die Echtzeit, `export.py` schreibt Dateien. Statt eines Node-Editors dienen Blender-Objekte als
Domain, Emitter, Collider und Force. So funktionieren Gizmos, Keyframes, Driver und Constraints ohne Zusatzcode.

### 2. Strömungslöser ✅

Gelöst werden die inkompressiblen Euler-Gleichungen mit Quellterm:

$$\frac{\partial \mathbf{u}}{\partial t} + (\mathbf{u}\cdot\nabla)\mathbf{u} = -\frac{1}{\rho}\nabla p + \mathbf{f}, \qquad \nabla\cdot\mathbf{u} = s$$

- Versetztes Gitter (MAC) gegen Schachbrettmuster im Druck
- Advektion semi-Lagrange, wahlweise MacCormack mit Begrenzer
- Druck über $\nabla^2 p = \nabla\cdot\mathbf{u}^* - s$ mit Multigrid und Rot-Schwarz-Gauß-Seidel

### 3. Verbrennung ✅

Mit Brennstoff $F$, Temperatur $T$, Flamme $\Phi$ und Rauch $S$ gilt für $T > T_\text{Zünd}$:

$$\Delta F = F\left(1 - e^{-k\,\Delta t}\right), \quad T \mathrel{+}= h\,\Delta F, \quad \Phi \mathrel{+}= g\,\Delta F, \quad s = e\,\Phi$$

Unter $T_\text{Ext}$ wird $\Phi$ zu $S$. Beide Dissipationsarten von EmberGen (× und −) sind vorhanden.

### 4. Kräfte ✅

Auftrieb $\mathbf{f} = \left(\beta\,T - w\,S\right) g\,\hat{\mathbf{z}}$ mit $T$ in $1000\,\mathrm{K}$, Vorticity Confinement
$\mathbf{f} = \varepsilon\,(\mathbf{N}\times\boldsymbol{\omega})$, Turbulenz und Shredding. Dazu Kraftobjekte:
Line, Point, Toroidal, Noise, Drag und Wind.

### 5. Emitter und Collider ✅

Fünf Grundformen und beliebige Meshes über Distanzfelder, auch verformt. Rauschen, Druck, Anfangsgeschwindigkeit,
Übertragung der Objektbewegung und Bursts.

### 6. Leistung ✅ (Messung auf echter GPU offen)

- Kacheln aus $8^3$ Voxeln ohne Inhalt werden bei Rauch-Advektion, Licht und Raymarching übersprungen
- Emitter, Collider und Kräfte rechnen nur in ihrem Umfeld
- Kein Zurücklesen im Live-Betrieb, 16-Bit-Texturen, Speicher für Extras erst bei Bedarf

Speicherbedarf: rund $58\,\mathrm{Byte}$ je Voxel, mit allen Optionen rund $76\,\mathrm{Byte}$. Für $256^3$ sind das
$0{,}9$ bis $1{,}2\,\mathrm{GiB}$, für $512^3$ $7{,}3$ bis $9{,}6\,\mathrm{GiB}$.

### 7. Echtzeit-Rendering im Viewport ✅

Raymarching mit Lichtvolumen: Lampen der Szene mit Schatten, Umgebungslicht, Feuerschein auf dem Rauch,
Farbverlauf oder Schwarzkörper, Funken. Die Tiefe wird geschrieben, damit Szenenobjekte das Volumen verdecken.

### 8. Integration in Blender ✅

Regeln, damit das Add-on stabil läuft:

- GPU-Arbeit im Live-Betrieb nur im Draw-Callback, Szenendaten nur außerhalb davon
- Keine gespeicherten Verweise auf Blender-Daten, denn
  [Undo kann sie ungültig machen](https://docs.blender.org/api/dev/info_gotchas_crashes.html). Gemerkt wird nur `session_uid`
- Keine Threads, denn Blenders Python-Schnittstelle ist dafür nicht ausgelegt
- Ein Fehler beendet die Simulation mit Meldung, statt sich bei jedem Neuzeichnen zu wiederholen
- `unregister()` entfernt Timer, Handler und Shader vollständig
- Paket als [Extension](https://docs.blender.org/manual/en/5.0/advanced/extensions/getting_started.html) mit
  Manifest und begründeter Berechtigung

### 9. Export ✅

OpenVDB (Dichte, Temperatur, Flamme, Brennstoff, Geschwindigkeit) mit fertigem Material für Cycles und EEVEE.
Bildsequenz und Flipbook als PNG oder EXR, mit den Pässen Combined, Smoke und Emissive.

### 10. Qualitätssicherung und Ausbau 🔶

21 automatische Tests decken Physik, Export, Registrierung und Animation ab. Sie laufen unter Blender 5.2.0 und
5.3.1. Die Oberfläche wurde unter 5.3.1 mit OpenGL und Vulkan geprüft, allerdings nur mit einem Software-Treiber. Offen, nach Nutzen geordnet:

1. Messung und Abstimmung auf NVIDIA, AMD, Intel und Apple
2. Dünn besetztes Gitter wie in EmberGen 2. Bisher ist der Speicher dicht belegt und Druck und Geschwindigkeit
   werden überall gerechnet
3. Upscaling, nahtlose Schleifen, Hourglass-Filter
4. Partikel als Emitter samt Alembic-Export, Vorticles, Vektorfelder
5. Weitere Pässe (Six-Point, Normalen, Bewegungsvektoren), farbiger Rauch, Sauerstoffmodell, Volume Processing

## Funktionsvergleich

| EmberGen | PyroFlux |
|---|---|
| Simulation, Combustion, Dissipation, Projection | ✅ ohne Diffusion, Sauerstoff und Masken |
| Emitter: Volume | ✅ |
| Emitter: Particles | 🔶 nur sichtbare Funken, sie speisen nichts in die Simulation ein |
| Collider | ✅ ohne Reibung und Abprallen |
| Force: Line, Point, Toroidal, Noise | ✅ ohne Chaos und Masking |
| Force: Vorticles, Vector Field | ❌ |
| Shapes | 🔶 Kugel, Box, Zylinder, Kegel, Torus, Mesh |
| Modulators, Import, Camera | ✅ über Blenders Keyframes, Driver, Importer und Kamera |
| Shading | 🔶 ohne Schärfung und Emissive Masking |
| Export: VDB, Bilder, Flipbook | ✅ |
| Export: Alembic-Partikel | ❌ |
| Volume Processing, Loop, Upscaling | ❌ |
| Node-Editor | ❌ bewusst durch Objekte ersetzt |
