# PyroFlux

Echtzeit-Simulation von Feuer, Rauch und Explosionen auf der GPU, direkt im 3D-Viewport von Blender.
Eigenständige Nachbildung der Arbeitsweise von EmberGen, ohne Code oder Dateien von JangaFX.
PyroFlux steht in keiner Verbindung zu JangaFX.

- **Blender:** ab 5.2 LTS
- **GPU:** Vulkan, OpenGL 4.3 oder Metal. Es werden keine zusätzlichen Pakete installiert.
- **Plan, Recherche und Stand:** [docs/PLAN.md](docs/PLAN.md)

## Installation

```
blender --command extension build --source-dir blender_addons/pyroflux
```

Das erzeugt `pyroflux-0.1.0.zip`. In Blender: *Edit > Preferences > Get Extensions > Pfeil oben rechts > Install from Disk*.

## Erste Schritte

1. Im 3D-Viewport `N` drücken und den Reiter **PyroFlux** öffnen.
2. **Add Effect** wählen, zum Beispiel *Campfire*. Es entstehen eine Domain und ein Emitter.
3. **Start** drücken. Alle Werte wirken sofort und lassen sich mit Keyframes animieren.
4. Für das finale Bild unter **Export** auf **Bake VDB** klicken. Das Add-on legt ein Volume-Objekt mit fertigem
   Material an, das Cycles und EEVEE rendern.

| Aufgabe | Bedienung |
|---|---|
| Mesh als Emitter oder Hindernis | Objekt auswählen, *Active Object > Emitter / Collider* |
| Wind, Wirbel, Turbulenz | *Forces > Add Force*, das Empty platzieren und drehen |
| Synchron zur Animation | *Timeline* statt *Live* wählen und die Timeline abspielen |
| Bildsequenz oder Flipbook | Szenenkamera setzen, dann *Export* |
| Leistung messen | *Simulation > Benchmark*, Ergebnis in ms und MVox/s |

Zu langsam? Zuerst *Resolution* senken, dann *Viewport Resolution*, dann *Smoke Advection* auf *Linear*.
Beim Kompilieren der Shader meldet Blender `Push constants have a minimum supported size of 128 bytes`. Der Hinweis
ist harmlos, Blender weicht auf einen Uniform-Buffer aus.

## Tests

```
blender --background --factory-startup --python blender_addons/pyroflux/tests/run_tests.py
```
