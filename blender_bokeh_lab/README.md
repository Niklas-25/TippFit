# Bokeh Lab

Blender-Add-on für charaktervolle Objektive in **Cycles**: Swirl, Seifenblasen, Donuts, Anamorphoten,
chromatische Aberrationen und Lens Flares. Alle Effekte entstehen beim Rendern im Kamera-Shader (OSL),
nicht nachträglich im Compositor. Sie reagieren deshalb auf Tiefe, Verdeckung und Bildposition.

![Sechs Objektive in derselben Szene](docs/lenses.jpg)

## Voraussetzungen

- Blender **4.5 LTS bis 5.3** (getestet mit 4.5.18, 5.0.1, 5.2.6 und 5.3.1 unter Linux, CPU)
- Cycles auf der **CPU** oder einer **NVIDIA-GPU mit OptiX**. CUDA, HIP, Metal und oneAPI unterstützen
  eigene Kameras in Blender nicht. EEVEE ebenfalls nicht.
- OptiX ist ungetestet, weil in der Entwicklungsumgebung keine GPU zur Verfügung stand.

## Installation

1. Paket bauen: `blender --command extension build --source-dir bokeh_lab`
   (oder den Ordner `bokeh_lab` als ZIP packen)
2. In Blender: *Edit > Preferences > Get Extensions > Pfeil oben rechts > Install from Disk*

## Schnellstart

Kamera auswählen, in der 3D-Ansicht `N` drücken, Tab **Bokeh Lab** öffnen und auf *Bokeh Lab aktivieren*
klicken. Dieselben Panels gibt es in den Kamera-Eigenschaften. Danach führt das Panel in drei Schritten
von oben nach unten:

![Bokeh Lab in Blender](docs/ui.jpg)

**1. Objektiv wählen.** Auf das Vorschaubild klicken und ein Objektiv aussuchen. Es wirkt sofort und ändert
nur den *Look*, nie die Kamera. Der Pfeil daneben verwirft eigene Änderungen, *+* speichert ein eigenes
Objektiv.

**2. Kamera einstellen.**

| Einstellung | Wirkung |
| --- | --- |
| Brennweite | Bildausschnitt. Mehr Millimeter: näher dran und mehr Unschärfe |
| Blende (f) | Kleine Zahl: viel Unschärfe. Große Zahl: alles scharf |
| Wie Original | Übernimmt Brennweite und Blende des echten Objektivs, z. B. 58 mm und f/2 |
| Scharf auf / Scharf bei | Objekt oder Abstand, der scharf sein soll |
| Auf Auswahl scharfstellen | Erst das Objekt in der Szene auswählen, dann klicken |
| Hintergrund-Unschärfe | Sagt, ob das Bokeh stark genug ist, und gibt sonst einen Tipp |

**3. Look anpassen.** Hier lässt sich jeder Effekt einzeln regeln. Detailregler erscheinen erst, wenn ihr
Effekt eingeschaltet ist.

Für **Lens Flares** eine Lampe oder ein leuchtendes Objekt auswählen und unter *Lens Flares* auf
*Auswahl hinzufügen* klicken. Zum Ausprobieren gibt es eine fertige Testszene, solange Bokeh Lab für die
Kamera noch nicht aktiv ist.

## Alle Objektive

Gleiche Szene, gleiche Kamera: 85 mm, f/1.4, Fokus auf 2 m.

![Alle 20 Objektive](docs/all_lenses.jpg)

## Effekte

| Bereich | Effekte |
| --- | --- |
| Blende | Lamellen (rund bis konkav), Herz, Stern, Kreuz, Schneeflocke, Blüte, eigenes Bild |
| Bokeh-Charakter | Seifenblasen-Rand, Apodisation (STF), Donut (Spiegelobjektiv), Zwiebelringe, Staub |
| Abbildungsfehler | Katzenauge, Swirl, sphärische Aberration, Koma, Bildfeldwölbung, Verzeichnung, Vignette |
| Farbe | longitudinale (LoCA) und laterale chromatische Aberration, spektral gesampelt |
| Anamorphot | Stauchung, Wasserfall-Hintergrund, Lichtstreifen |
| Schärfeebene | Tilt (Scheimpflug), Split Diopter |
| Licht | Geisterbilder, Blendenstern, Streifen, Halo, Streulicht, Diffusionsfilter (Pro-Mist) |

20 Objektive sind enthalten, eigene lassen sich speichern. Die Vorlagen bilden den *Charakter* bekannter
Objektivtypen nach. Sie sind keine Vermessung realer Exemplare.

## Wie es funktioniert

Grundlage ist eine dünne Linse. Ein Strahl zum Bildpunkt mit der Steigung $\vec{s}_0$ durch den Punkt
$\vec{p}$ der Pupille ($|\vec{p}| \le 1$) hat bei Fokusabstand $F$ und Blendenradius $A$ die Steigung

$$\vec{s} = \vec{s}_0 - \vec{p}\,\frac{A}{F}, \qquad A = \frac{f}{2N}$$

Mit $B = A/F$ (Unschärferadius eines unendlich fernen Punkts), der Bildhöhe $h$ ($h = 1$ in der Ecke)
und der tangentialen Richtung $\hat{t}$ kommen die Abbildungsfehler hinzu:

| Effekt | Zusatzterm |
| --- | --- |
| Swirl (Astigmatismus) | $-\,\hat{t}\,(\vec{p}\cdot\hat{t})\,B\,k\,h^2$ |
| Sphärische Aberration | $+\,\vec{p}\,B\,\frac{k}{3}\left(\rho^2 - \frac{2}{3}\right)$ |
| Longitudinale CA | $\frac{1}{F} \rightarrow \frac{1}{F}\left(1 + k\,g(\lambda)\right)$ |
| Laterale CA | $\vec{s}_0 \rightarrow \vec{s}_0\left(1 + k\,\tau(\lambda)\right)$ |
| Bildfeldwölbung | $\frac{1}{F} \rightarrow \frac{1}{F}\left(1 + k\,h^2\right)$ |
| Tilt | $\frac{1}{F} \rightarrow \frac{1}{F}\left(1 + \vec{k}\cdot\vec{s}_0\right)$ |

Alle Fehler skalieren mit $B$. Ein Objektiv behält seinen Look also bei jeder Brennweite, Blendenzahl und
Szenengröße. Das Katzenauge ist die Schnittfläche zweier Kreise im Abstand $k\,h$.

**Flares** sucht der Shader nicht per Zufall. Ein Teil der Samples (Standard: 15 %) wird direkt auf die
Lichtquellen gerichtet und mit dem analytischen Flare-Kernel $K$ und dem Raumwinkel $\Omega$ des Lichts
gewichtet:

$$L_\text{Flare}(\vec{X}) = K(\vec{X}, \vec{s}_L)\;\Omega\;L_\text{Licht}$$

Die Strahlen laufen durch die echte Szene. Flares verschwinden daher hinter Objekten, übernehmen die Farbe
des Lichts, funktionieren auch bei Lichtern knapp außerhalb des Bilds und rauschen kaum.

## Gut zu wissen

- **Brennweite und Shift** werden im Bokeh-Lab-Panel eingestellt (Shift unter *Tilt, Shift und Split
  Diopter*). Die Felder der Blender-Kamera sind per
  Driver daran gekoppelt (lila).
- **Lampen** sind für Kamerastrahlen in Cycles unsichtbar. Als Flare-Quelle erhalten sie eine kleine
  leuchtende Hülle, die nur die Kamera sieht. Die Beleuchtung ändert sich nicht, die Lampe
  erscheint aber zusätzlich als Bokeh-Scheibe. Nach Änderungen an Größe oder Typ der Lampe
  *Quellen aktualisieren* anklicken.
- **HDRI-Sonne:** ein Empty in Richtung der Sonne platzieren, die Größe des Empty an die Sonne anpassen
  und als Quelle hinzufügen.
- **Compositing:** Unter *Ausgabe und Ausschalten* lassen sich Bild und Flares getrennt rendern. Die Summe ergibt das
  Gesamtbild.
- **Animation:** Alle Parameter können Keyframes bekommen.
- **Renderfarm:** Der kompilierte Shader steckt in der Kamera. Fertige Dateien rendern auch ohne das
  Add-on. Bei Wechsel zwischen 4.5 und 5.x muss die Datei einmal mit Add-on geöffnet und gespeichert
  werden, weil Blender die Blendengröße seit 5.0 in einer anderen Einheit liefert.
- **Rauschen:** Farbfehler, Diffusionsfilter und kleine helle Lichter brauchen mehr Samples. Der Denoiser
  funktioniert wie gewohnt.

## Grenzen

- Der *Vector*-Pass und Window-Texturkoordinaten funktionieren mit eigenen Kameras in Blender nicht.
- Tiefe, Normalen und Cryptomatte enthalten auch Flare-Samples. Für saubere Pässe *Ausgabe: Nur Bild*
  verwenden.
- Bei schnellen Kameraschwenks mit Motion Blur werden Flares schwächer, weil sie auf die Lichtposition in
  der Bildmitte der Belichtung zielen.
- Lens-Shift stimmt mit Blender überein, solange *Sensor Fit* auf *Auto* steht oder der längeren Bildseite
  entspricht.
- Höchstens 8 Flare-Quellen pro Kamera.
- Blenders eigene Lamellen-Einstellung wird ignoriert, das Seitenverhältnis der Blende wirkt zusätzlich
  zur Stauchung.

## Tests

```sh
tests/run.sh /pfad/zu/blender                 # alle Gruppen parallel
tests/run.sh /pfad/zu/blender flares addon    # einzelne Gruppen
```

Die Tests rendern kleine Bilder und messen unter anderem: Übereinstimmung mit Blenders
Perspektivkamera, Energieerhaltung aller Effekte, Größe und Form der Bokeh-Scheiben, Farbsäume vor und
hinter dem Fokus, Verdeckung der Flares, Helligkeit der Lampen-Hüllen und Rendern ohne installiertes Add-on.

## Lizenz

GPL-3.0-or-later
