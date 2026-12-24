# SPDX-License-Identifier: GPL-3.0-or-later

import bpy

GERMAN = {
    # Panels
    "Aperture Shape": "Blendenform",
    "Bokeh Character": "Bokeh-Charakter",
    "Swirl and Aberrations": "Swirl und Abbildungsfehler",
    "Chromatic Aberration": "Chromatische Aberration",
    "Anamorphic": "Anamorphot",
    "Tilt, Shift and Split Diopter": "Tilt, Shift und Split Diopter",
    "Output and Switch Off": "Ausgabe und Ausschalten",
    # Steps
    "1. Choose a Lens": "1. Objektiv wählen",
    "2. Set Up the Camera": "2. Kamera einstellen",
    "Adjust the look:": "3. Look anpassen:",
    "Aperture (f)": "Blende (f)",
    "Set like original: %s mm, f/%s": "Wie Original: %s mm, f/%s",
    "Like original: %s mm, f/%s": "Original: %s mm, f/%s",
    "Blur (Depth of Field)": "Unschärfe",
    "Focus on": "Scharf auf",
    "Sharp at": "Scharf bei",
    "Background blur: %s": "Hintergrund-Unschärfe: %s",
    "very strong": "sehr stark",
    "strong": "stark",
    "medium": "mittel",
    "weak": "schwach",
    "Tip: lower f, longer lens or closer focus":
        "Tipp: f kleiner, mehr mm oder näher ran",
    "No blur: depth of field is off": "Keine Unschärfe: oben ausgeschaltet",
    "Diffusion Filter": "Diffusionsfilter",
    "Lens Flares": "Lens Flares",
    # Labels
    "Focal Length": "Brennweite",
    "Lens Shift X": "Shift X",
    "Lens Shift Y": "Shift Y",
    "Output": "Ausgabe",
    "Lens": "Objektiv",
    "Shape": "Form",
    "Blade Count": "Lamellen",
    "Blade Curvature": "Rundung",
    "Rotation": "Drehung",
    "Soap Bubble Rim": "Seifenblase",
    "Rim Width": "Randbreite",
    "Apodization": "Apodisation",
    "Donut": "Donut",
    "Onion Rings": "Zwiebelringe",
    "Ring Count": "Anzahl Ringe",
    "Dust": "Staub",
    "Dust Scale": "Staub-Skalierung",
    "Cat's Eye": "Katzenauge",
    "Compensate Light Loss": "Lichtausgleich",
    "Swirl": "Swirl",
    "Spherical": "Sphärisch",
    "Coma": "Koma",
    "Field Curvature": "Bildfeldwölbung",
    "Barrel / Pincushion": "Verzeichnung",
    "Vignette": "Vignette",
    "Longitudinal": "Longitudinal",
    "Green / Magenta": "Grün / Magenta",
    "Lateral": "Lateral",
    "Squeeze": "Stauchung",
    "Waterfall": "Wasserfall",
    "Tilt X": "Tilt X",
    "Tilt Y": "Tilt Y",
    "Diopter": "Dioptrien",
    "Position": "Position",
    "Angle": "Winkel",
    "Softness": "Weichheit",
    "Strength": "Stärke",
    "Size": "Größe",
    "Ghosts": "Geisterbilder",
    "Count": "Anzahl",
    "Ghost Spread": "Verteilung",
    "Dispersion": "Dispersion",
    "Coating": "Vergütung",
    "Color Variation": "Farbvariation",
    "Seed": "Startwert",
    "Starburst": "Blendenstern",
    "Spike Length": "Strahlenlänge",
    "Streak": "Streifen",
    "Length": "Länge",
    "Color": "Farbe",
    "Halo": "Halo",
    "Radius": "Radius",
    "Veiling Glare": "Streulicht",
    "Sample Share": "Sample-Anteil",
    "Missing": "Fehlt",
    "Enabled": "Aktiv",
    # Enum items
    "Iris": "Lamellenblende",
    "Heart": "Herz",
    "Star": "Stern",
    "Cross": "Kreuz",
    "Snowflake": "Schneeflocke",
    "Flower": "Blüte",
    "Image": "Bild",
    "Image and Flares": "Bild und Flares",
    "Image only": "Nur Bild",
    "Flares only": "Nur Flares",
    "Night": "Nacht",
    "Figure in front of city lights": "Figur vor Stadtlichtern",
    "Chart": "Testtafel",
    "Regular grid of light points": "Regelmäßiges Raster aus Lichtpunkten",
    # Messages
    "No camera": "Keine Kamera",
    "Cycles is disabled": "Cycles ist deaktiviert",
    "No image loaded": "Kein Bild geladen",
    "Flares need a light source": "Flares brauchen eine Lichtquelle",
    "Select a lamp, then click Add Selected": "Lampe auswählen, dann hinzufügen",
    "Select the object that should be in focus first":
        "Zuerst das Objekt auswählen, das scharf sein soll",
    "Bokeh Lab only works with Cycles": "Bokeh Lab funktioniert nur mit Cycles",
    "GPU rendering of custom cameras needs OptiX. Use OptiX or the CPU":
        "GPU-Rendering eigener Kameras braucht OptiX. Bitte OptiX oder CPU verwenden",
    "The image is black or could not be read":
        "Das Bild ist schwarz oder konnte nicht gelesen werden",
    "Select lamps, glowing objects or empties first":
        "Zuerst Lampen, leuchtende Objekte oder Empties auswählen",
    "This light creates lens flares": "Dieses Licht erzeugt Lens Flares",
    "Strength of the flares of this light": "Stärke der Flares dieses Lichts",
    "Choose the look of a lens. Focal length, aperture and focus stay the same":
        "Look eines Objektivs wählen. Brennweite, Blende und Fokus bleiben gleich",
    # Operators
    "Enable Bokeh Lab": "Bokeh Lab aktivieren",
    "Replace the lens of the active camera with a simulated one":
        "Ersetzt das Objektiv der aktiven Kamera durch ein simuliertes",
    "Disable": "Deaktivieren",
    "Return to the previous camera type. The lens settings are kept":
        "Zurück zum vorherigen Kameratyp. Die Objektiv-Einstellungen bleiben erhalten",
    "Reset Look": "Look zurücksetzen",
    "Discard your changes and load the look of the selected lens again":
        "Verwirft deine Änderungen und lädt den Look des gewählten Objektivs neu",
    "Use Original Values": "Originalwerte übernehmen",
    "Set focal length and aperture of the camera to the values of the real lens. This changes the "
    "framing":
        "Stellt Brennweite und Blende der Kamera auf die Werte des echten Objektivs. Das ändert "
        "den Bildausschnitt",
    "Focus on Selected Object": "Auf Auswahl scharfstellen",
    "Keep the selected object in focus, even if it or the camera moves":
        "Hält das ausgewählte Objekt scharf, auch wenn es oder die Kamera sich bewegt",
    "Save Lens": "Objektiv speichern",
    "Save the current lens as your own preset":
        "Speichert das aktuelle Objektiv als eigene Vorlage",
    "Delete Lens": "Objektiv löschen",
    "Delete the selected own preset": "Löscht die gewählte eigene Vorlage",
    "Own lens": "Eigenes Objektiv",
    "Load Aperture Image": "Blendenbild laden",
    "Use a black and white image as aperture. White lets light through":
        "Verwendet ein Schwarz-Weiß-Bild als Blende. Weiß lässt Licht durch",
    "Add Selected": "Auswahl hinzufügen",
    "Use the selected lamps, glowing objects or empties as sources of lens flares. Place an "
    "empty in front of the sun of an HDRI":
        "Verwendet die ausgewählten Lampen, leuchtenden Objekte oder Empties als Quellen für Lens "
        "Flares. Für die Sonne einer HDRI ein Empty davor platzieren",
    "Remove Source": "Quelle entfernen",
    "Remove this light source from the lens flares": "Entfernt diese Lichtquelle aus den Flares",
    "Refresh Sources": "Quellen aktualisieren",
    "Read the size of the light sources again, e.g. after changing a lamp":
        "Liest die Größe der Lichtquellen neu ein, z. B. nach dem Ändern einer Lampe",
    "New Lens Design": "Neues Linsendesign",
    "Random arrangement of the ghosts": "Zufällige Anordnung der Geisterbilder",
    "Create Test Scene": "Testszene erstellen",
    "New scene with light points in front of and behind the focus plane":
        "Neue Szene mit Lichtpunkten vor und hinter der Schärfeebene",
    # Preset names
    "Neutral": "Neutral",
    "Modern Prime": "Modern 50 mm",
    "Swirly 58 mm": "Swirl 58 mm",
    "Petzval 85 mm": "Petzval 85 mm",
    "Soap Bubble 100 mm": "Seifenblasen",
    "Mirror 500 mm": "Spiegel 500 mm",
    "Smooth Portrait (STF)": "Weich (STF)",
    "Aspherical Zoom": "Asphärisch",
    "Fast 50 mm f/0.95": "Lichtstark f/0.95",
    "Anamorphic 2x Blue": "Anamorph Blau",
    "Anamorphic 1.5x Gold": "Anamorph Gold",
    "Uncoated Vintage": "Vintage",
    "Science Fiction": "Science-Fiction",
    "Toy Camera": "Spielzeugkamera",
    "Dreamy Soft Focus": "Weichzeichner",
    "Tilt (Miniature)": "Tilt (Miniatur)",
    "Split Diopter": "Split Diopter",
    "Heart Bokeh": "Herz-Bokeh",
    "Star Bokeh": "Stern-Bokeh",
    "Snowflake Bokeh": "Schneeflocken",
    # Preset descriptions
    "Perfect thin lens": "Perfekte dünne Linse",
    "Well corrected lens: rounded blades, mild cat's eye":
        "Gut korrigiertes Objektiv: runde Lamellen, leichtes Katzenauge",
    "Double Gauss like the Helios 44-2: strong swirl":
        "Doppelgauß wie das Helios 44-2: starker Swirl",
    "Historic portrait lens: sharp center, heavily swirling corners":
        "Historisches Porträtobjektiv: scharfe Mitte, stark wirbelnde Ecken",
    "Triplet like the Trioplan: bubbles with a bright rim":
        "Triplet wie das Trioplan: Blasen mit hellem Rand",
    "Catadioptric lens: donut bokeh": "Spiegelobjektiv: Donut-Bokeh",
    "Apodization filter: bokeh without edges": "Apodisationsfilter: Bokeh ohne Kanten",
    "Molded aspheres: onion rings and polygonal bokeh":
        "Gepresste Asphären: Zwiebelringe und eckiges Bokeh",
    "Extreme speed: green and magenta fringes, glow":
        "Extreme Lichtstärke: grüne und magentafarbene Säume, Glühen",
    "Oval bokeh, blue streaks, waterfall background":
        "Ovales Bokeh, blaue Streifen, Wasserfall-Hintergrund",
    "Warm streaks and gentle ovals": "Warme Streifen und sanfte Ovale",
    "Flares, haze and warm ghosts": "Flares, Dunst und warme Geisterbilder",
    "Many ghosts, long spikes and a halo": "Viele Geisterbilder, lange Strahlen und ein Halo",
    "Plastic lens: strong colour fringes and dark corners":
        "Plastiklinse: starke Farbsäume und dunkle Ecken",
    "Spherical aberration and diffusion filter": "Sphärische Aberration und Diffusionsfilter",
    "Tilted focus plane": "Gekippte Schärfeebene",
    "One side of the image focuses closer": "Eine Bildseite fokussiert näher",
    "Heart shaped aperture": "Herzförmige Blende",
    "Star shaped aperture": "Sternförmige Blende",
    "Snowflake shaped aperture": "Schneeflockenförmige Blende",
    # Tooltips of the shader parameters
    "Focal length in millimeters. Drives the lens of the Blender camera so that viewport and "
    "render match":
        "Brennweite in Millimetern. Steuert die Brennweite der Blender-Kamera, damit Viewport und "
        "Render übereinstimmen",
    "Horizontal lens shift, drives the shift of the Blender camera":
        "Horizontaler Shift, steuert den Shift der Blender-Kamera",
    "Vertical lens shift, drives the shift of the Blender camera":
        "Vertikaler Shift, steuert den Shift der Blender-Kamera",
    "Shape of the aperture and therefore of every bokeh ball and ghost":
        "Form der Blende und damit aller Bokeh-Scheiben und Geisterbilder",
    "Number of aperture blades, points of the star or petals. Below 3 the iris is circular":
        "Anzahl der Lamellen, Sternzacken oder Blütenblätter. Unter 3 ist die Blende rund",
    "Curvature of the blades. 1 is a circle, negative values bend the blades inwards":
        "Krümmung der Lamellen. 1 ist ein Kreis, negative Werte biegen sie nach innen",
    "Rotation of the aperture": "Drehung der Blende",
    "Black and white image used as aperture (shape Image)":
        "Schwarz-Weiß-Bild als Blende (Form Bild)",
    "Exposure correction of the aperture image, set automatically":
        "Belichtungskorrektur des Blendenbilds, wird automatisch gesetzt",
    "Share of light concentrated in the edge of the bokeh. Creates soap bubbles without softening "
    "the focus plane":
        "Anteil des Lichts am Rand des Bokehs. Erzeugt Seifenblasen, ohne die Schärfeebene "
        "weichzuzeichnen",
    "Width of the bright edge": "Breite des hellen Rands",
    "Radial gradient filter that lets the bokeh fade out smoothly (STF / APD lenses)":
        "Radialer Verlaufsfilter, der das Bokeh weich auslaufen lässt (STF-/APD-Objektive)",
    "Blocked center of a mirror lens, creates donut bokeh":
        "Verdeckte Mitte eines Spiegelobjektivs, erzeugt Donut-Bokeh",
    "Onion rings caused by molded aspherical elements":
        "Zwiebelringe durch gepresste asphärische Linsen",
    "Number of onion rings": "Anzahl der Zwiebelringe",
    "Dust, scratches and smears that become visible inside the bokeh balls":
        "Staub, Kratzer und Schlieren, die in den Bokeh-Scheiben sichtbar werden",
    "Scale of the dust texture": "Skalierung der Staubtextur",
    "Mechanical vignetting. The barrel clips the bokeh towards the corners into lemon shapes":
        "Mechanische Vignettierung. Der Tubus beschneidet das Bokeh zu den Ecken hin zu "
        "Zitronenformen",
    "Compensates the light loss caused by the cat's eye":
        "Gleicht den Lichtverlust durch das Katzenauge aus",
    "Astigmatism that stretches the background tangentially. Together with cat's eye it creates "
    "the Helios swirl. Also softens the corners":
        "Astigmatismus, der den Hintergrund tangential streckt. Zusammen mit dem Katzenauge "
        "entsteht der Helios-Swirl. Macht auch die Ecken weicher",
    "Spherical aberration. Positive: hard-edged background, creamy foreground. Negative: the "
    "other way round. Adds glow to the focus plane":
        "Sphärische Aberration. Positiv: harte Kanten im Hintergrund, cremiger Vordergrund. "
        "Negativ: umgekehrt. Fügt der Schärfeebene ein Glühen hinzu",
    "Comet shaped highlights towards the corners": "Kometenförmige Lichter zu den Ecken hin",
    "Bends the focus plane. Positive values move the focus towards the camera in the corners":
        "Krümmt die Schärfeebene. Positive Werte holen den Fokus in den Ecken näher heran",
    "Positive: barrel, negative: pincushion": "Positiv: tonnenförmig, negativ: kissenförmig",
    "Additional light falloff towards the corners": "Zusätzlicher Helligkeitsabfall zu den Ecken",
    "Longitudinal chromatic aberration. Colors focus at different distances, which gives bokeh "
    "coloured fringes that flip in front of and behind the focus plane":
        "Longitudinale chromatische Aberration. Farben fokussieren in verschiedenen Abständen. Das "
        "Bokeh bekommt Farbsäume, die vor und hinter der Schärfeebene wechseln",
    "0: red / blue (simple lens), 1: green / magenta (fast achromatic lens)":
        "0: Rot / Blau (einfache Linse), 1: Grün / Magenta (lichtstarkes achromatisches Objektiv)",
    "Lateral chromatic aberration. Colour fringes that grow towards the corners, also in focus":
        "Laterale chromatische Aberration. Farbsäume, die zu den Ecken hin wachsen, auch im Fokus",
    "Anamorphic squeeze, 2 yields the classic oval bokeh":
        "Anamorphotische Stauchung, 2 ergibt das klassische ovale Bokeh",
    "Horizontal and vertical lines focus at different distances (waterfall background)":
        "Horizontale und vertikale Linien fokussieren verschieden weit (Wasserfall-Hintergrund)",
    "Tilts the focus plane sideways (Scheimpflug)":
        "Kippt die Schärfeebene seitlich (Scheimpflug)",
    "Tilts the focus plane up or down (Scheimpflug)":
        "Kippt die Schärfeebene nach oben oder unten (Scheimpflug)",
    "Split diopter in 1/m. A half lens that focuses one side of the image closer":
        "Split Diopter in 1/m. Eine halbe Linse, die eine Bildseite näher fokussiert",
    "Position of the edge of the split diopter": "Position der Kante des Split Diopters",
    "Rotation of the split diopter": "Drehung des Split Diopters",
    "Softness of the edge of the split diopter": "Weichheit der Kante des Split Diopters",
    "Diffusion filter (Pro-Mist). Share of light that is scattered into a glow":
        "Diffusionsfilter (Pro-Mist). Anteil des Lichts, der zu einem Glühen gestreut wird",
    "Radius of the glow relative to the image diagonal":
        "Radius des Glühens relativ zur Bilddiagonale",
    "Overall strength of all flares. Physically plausible lights usually need values around 1":
        "Gesamtstärke aller Flares. Physikalisch plausible Lichter brauchen meist Werte um 1",
    "Internal reflections in the shape of the aperture": "Interne Reflexionen in Form der Blende",
    "Number of ghosts": "Anzahl der Geisterbilder",
    "Size of the ghosts": "Größe der Geisterbilder",
    "How far the ghosts are spread along the axis through the image center":
        "Wie weit die Geisterbilder entlang der Achse durch die Bildmitte verteilt sind",
    "Rainbow edges of the ghosts": "Regenbogenränder der Geisterbilder",
    "Color of the lens coating": "Farbe der Linsenvergütung",
    "Random color variation between the ghosts": "Zufällige Farbunterschiede der Geisterbilder",
    "Another seed is another lens design": "Ein anderer Startwert ist ein anderes Linsendesign",
    "Diffraction spikes. Their number follows the aperture blades":
        "Beugungsstrahlen. Ihre Anzahl folgt den Blendenlamellen",
    "Length of the spikes": "Länge der Strahlen",
    "Anamorphic streak": "Anamorphotischer Lichtstreifen",
    "Length of the streak": "Länge des Streifens",
    "Rotation of the streak": "Drehung des Streifens",
    "Color of the streak": "Farbe des Streifens",
    "Rainbow ring around the light": "Regenbogenring um das Licht",
    "Radius of the halo": "Radius des Halos",
    "Veiling glare, washes out the image around the light":
        "Streulicht, das das Bild um das Licht herum aufhellt",
    "Share of render samples spent on flares": "Anteil der Render-Samples für Flares",
    "Render flares separately for compositing": "Flares getrennt für das Compositing rendern",
}


def register(name):
    table = {}
    for source, target in GERMAN.items():
        table["*", source] = target
        table["Operator", source] = target
    # Which code Blender uses for German depends on the version.
    bpy.app.translations.register(name, {"de_DE": table, "de": table})


def unregister(name):
    bpy.app.translations.unregister(name)
