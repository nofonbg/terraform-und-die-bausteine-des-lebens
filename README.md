# Molekül-Baukasten

[![Lizenz: CC BY-NC-SA 4.0](https://img.shields.io/badge/Lizenz-CC%20BY--NC--SA%204.0-lightgrey?logo=creativecommons&logoColor=black)](LICENSE) [![Live-Demo](https://img.shields.io/badge/Live--Demo-nofonbg.github.io-2563eb?logo=githubpages&logoColor=white)](https://nofonbg.github.io/terraform-und-die-bausteine-des-lebens/)

Futuristischer Periodensystem-Setzkasten in three.js:

### Ein Terraformer stattet Planeten und Monde mit den Bausteinen des Lebens aus.

[![Molekül-Baukasten](docs/terraformer.jpg)](docs/terraformer.jpg)

- **Setzkasten** in der Silhouette des Periodensystems,
  jede Elementzelle als offenes Fach mit Kugeln in den **CPK-Symbolfarben**
  (https://en.wikipedia.org/wiki/CPK_coloring), 
- **Molekül-Gerüste** – im Info-Panel wählbar, Daten kommen aus `molekuele.json`
  (wird beim Start bzw. Neustart geladen, bevor die Szene aufgebaut wird;
  neue Moleküle dort eintragen → erscheinen automatisch in der Dropdownliste;
  die Liste ist **nach Größe sortiert** – Atomzahl aufsteigend, O₂ bis
  C₆H₁₂O₆, bei gleicher Zahl JSON-Reihenfolge):
  - **Zucker** (C₆H₁₂O₆) mit zwei Varianten:
    - Ring (Pyranose): β-D-Glucopyranose, chemisch korrekt nur Einfachbindungen
    - Offene Kette (C=O): Kettenform mit echter **Doppelbindung** an der Aldehyd-Gruppe (C1=O1)
  - **Wasser** (H₂O): H–O–H (3 Platzhalter)
  - Lebenswichtige Weiterentwicklung (Progression anorganisch → organisch):
    - **Sauerstoff** (O₂): Doppelbindung (2 Platzhalter)
    - **Kohlendioxid** (CO₂): linear, zwei C=O-Doppelbindungen (3 Platzhalter)
    - **Methan** (CH₄): tetraedrisch (5 Platzhalter)
    - **Ammoniak** (NH₃): trigonal-pyramidal (4 Platzhalter)
    - **Glycin** (C₂H₅NO₂): kleinste Aminosäure NH₂–CH₂–COOH (10 Platzhalter)

  Die Darstellung unterstützt Einfach- (1 Stab), Doppel- (2 parallele Stäbe) und
  Dreifachbindungen (3 parallele Stäbe). 
- **Interaktion (Magazin-Modus)**: Ein Klick auf ein Fach **lädt das Magazin**
  mit dem Element – inklusive der Anzahl Atome, die das Molekül noch braucht
  (z. B. Wasserstoff ×12 für Zucker). Danach genügt ein **Klick auf die
  Platzhalter**, um jeweils ein Atom aus dem Magazin zu setzen; die Ringe bleiben
  bei der Auswahl silbergrau (sie färben sich erst beim Füllen orange), der
  Platzhalter unter dem Cursor wächst als Hover-Feedback.
  - **Magazin-Chip links oben**: Element-Symbol in CPK-Farbe, Name und Restmenge
  - **Cursor-Badge**: Element-Symbol folgt dem Mauszeiger (nativer Cursor wird
    ausgeblendet, solange das Magazin geladen ist)
  - **Falsche Zuordnung erlaubt – beliebig oft**: Klickt man einen falschen
    Platzhalter an, fliegt das Atom hin, **blitzt rot auf** und wird anschließend
    wieder entfernt. **Vorrang-Regel gegen Überlappung**: Das Molekülgerüst ragt über die
    Kasten-Reihen – ein Fach-Klick gewinnt immer dann, wenn die Fach-Kugel
    tatsächlich unter dem Zeiger liegt; nur bei direktem Treffer auf einen
    Platzhalter-Ring gehört der Klick dem Platzhalter (der großzügige
    Screen-Space-Radius der Platzhalter verschluckt sonst Fach-Klicks)
  - **Platzhalter werden reserviert**, sobald ein Atom auf dem Weg dorthin ist –
    Mehrfachklicks auf denselben Platzhalter können keinen Platzhalter "verbrauchen"
  - Auch **fertig belegte Elemente** lassen sich regulär wählen (Magazin
    dann ×0) – welcher Vorrat gebraucht wird, merkt sich der Spieler selbst
  - **Minimieren-Schalter** (–/+) in der Kopfzeile der Dialogbox: blendet
    alles außer der Kopfzeile aus und wieder ein
  - Klick auf ein angeheftetes Atom löst es; **nach jedem Verbauen füllt sich
    das Fach wieder** (unendlicher Vorrat). „Zurücksetzen" holt alles zurück
    und entleert das Magazin – und setzt auch die **Mond-Überblendung auf 0**
    (alle Molekülarten zählen wieder als ungelöst, die Abschluss-Box kann
    nach erneutem Lösen aller Arten wieder erscheinen).
- **Kamerasteuerung**: linkes Ziehen = drehen, **rechtes oder mittleres
  Ziehen = verschieben (Panning)**, Mausrad = zoomen – im Dialogbox als
  **Steuerungs-Tabelle** (3 Spalten, 3 Reihen): links das Maus-Symbol-Icon
  (`assets/links.png`, `rechts.png`, `rad.png`, per CSS-Filter in Panel-Cyan
  eingefärbt), in der Mitte der zentrierte Text, rechts das jeweilige
  **Touch-Symbol** (inline-SVG in Panel-Cyan: Ein Finger = drehen, zwei Finger
  = verschieben, Kneifen = zoomen) – als Font-Awesome-Symbole
  (`rotate`, `up-down-left-right`, `up-right-and-down-left-from-center`;
  Font Awesome Free 6.7.2 by @fontawesome – [CC BY 4.0](https://fontawesome.com/license/free))
- **Touch-/iPad-Unterstützung**: ein Finger = drehen, **zwei Finger =
  verschieben (Pinch-Zoom funktioniert ebenfalls)**. 
- **Erfolgsmeldung**: Sind alle Platzhalter gefüllt, erscheint ein Hinweis mit
  „Molekül vollständig!" **vor der gesamten Szene** (Pop-Animation + Glow-Puls).
- **Missions-Box**: Beim allerersten Start erscheint groß das Briefing
  („Hallo Terraformer, …") im Stil des Info-Panels, nur mit größerer Schrift;
  der Button **„Mission angenommen"** blendet sie aus und legt ein
  `localStorage`-Flag an (bei weiteren Starts kommt sie nicht mehr). Die
  **„Mission"-Blase** im Kopf des Info-Panels – direkt unter dem Badge
  „Periodensystem", im gleichen blauen Stil – holt das Briefing jederzeit
  zurück.
- **Mond-Überblendung**: Jede einmalig gelöste Molekülart mischt die neue
  Mondtextur (`assets/erde.jpg`) weich auf die
  Mondoberfläche. Der Anteil wird aus dem JSON berechnet:
  **70 % × (gelöste Arten ÷ alle Moleküle)**, maximal 70 % – wächst die
  Molekülanzahl, sinkt der Beitrag pro Lösung automatisch. Gezählt wird pro
  Molekülart (Set), das Wiederholen ändert nichts.
- **Mond-Flug**: Nach kurzer Pause mit der Erfolgsmeldung wandert das
  fertige Molekül auf einer geschwungenen Bézier-Bahn **zum Mond** (oben
  links) und dockt vor ihm – dabei wird es auf eine einheitliche
  „Größe" normiert (egal ob 3 oder 24 Atome) und der Szenennebel
  wird am Molekül deaktiviert (sonst wäre es im Mond-Entfernt unsichtbar).
  Kurze Standzeit vor dem Mond, dann **löst sich das Molekül auf**: die
  Atome treiben in zufällige Richtungen auseinander und blenden aus, das
  Gerüst verschwindet restlos. **Reset** oder **Molekülwechsel** holt alles
  unverzüglich zurück (Position, Skala, Nebel, Sichtbarkeit).
- **Abschluss-Box**: Sind **alle** im JSON definierten Molekülarten einmalig
  gelöst, erscheint nach dem Mond-Flug das letzte Briefing im Stil der
  Missions-Box („Hi Terraformer, … vielversprechende Ergebnisse … Weiterziehen")
  mit dem Button **„Weiterziehen"**. Wie bei der Missions-Box wird sie nur
  einmal gezeigt (`localStorage`-Flag `finaleGesehen`).
- **Nebel-Hintergrund**: `assets/nebel.jpg` (aus Space_Nebula_C.exr verkleinert,
  4096×2048, < 0.4 MB; im mobilen Tier `nebel-klein.jpg`, 2048×1024) als
  Equirect-Textur auf einer Kugel (von innen sichtbar),
  die sich mit **1 Umdrehung pro 12 Minuten** um eine **um 30° gegen die
  Lotrechte gekippte Drehachse** dreht (wie die Erdachse – der Himmel wandert
  schräg über das Bild; `SKY_TILT` / `SKY_ACHSE` in `src/main.js`) –
  gleiche Technik wie im Drohne-Projekt (`/Users/norbertforster/Sites/drohne`).
  Die Textur ist um die waagerechte Achse gespiegelt (`flipY = false`), damit
  die farbigen Nebel-Bänder im oberen Bildbereich vorbeiziehen.
- **Mond**: `assets/mond.jpg` als Textur auf einer Kugel (r = 9, weit hinten
  links), die sich mit **1 Umdrehung pro 10 Minuten** selbst dreht. Die
  sichtbare Silhouette ist exakt **50 px vom oberen und linken Bildrand**
  eingerahmt – dieselbe Distanz, die das Info-Panel vom oberen und rechten
  Rand hält (`platziereMond()` rechnet die Weltposition aus der
  Kameraprojektion, bei jedem Resize neu). Unbeleuchtetes Basic-Material
  ohne Szenennebel – wie ein fotografischer Mond.

## Mobile Devices

Für kleine Geräte (Smartphones/Tablets) schaltet die App automatisch auf
reduzierte Qualität – erkannt per `matchMedia('(pointer: coarse)')` oder
Screen-Kante < 768 px (`MOBILE_TIER` in `src/main.js`):

1. **Pixel-Ratio-Cap 1.5** 
2. **Kein `backdrop-filter`-Blur** 
3. **Antialiasing nur bei dPR < 2** 
4. **Textur-Anisotropie max. 4** 
5. **Kleine Himmelstextur** `assets/nebel-klein.jpg` (2048×1024, ~35 KB)
   statt `nebel.jpg` (4096×2048, ~184 KB)

## Adaptive Performance-Regelung (Laufzeit-Fallback)

Die Performance-Erkennung ist eine Startschätzung; wenn die Bildrate trotzdem
wegkippt (thermisches Throttling, schwache GPU), greift zur Laufzeit ein
Drei-Stufen-Regler (`perfRegler` in `src/main.js`), gemessen über die
mittlere rAF-Rate pro Sekunde:

| Stufe | Trigger | Maßnahme |
|---|---|---|
| 0 | Start | Basis-Konfiguration |
| 1 | < 45 fps über 2 s | Pixel-Ratio eine Kappe runter (volle Frame-Rate bleibt) |
| 2 | weiterhin < 45 fps | Pixel-Ratio minimal + exaktes 30-FPS-Pacing (jeden 2. Vsync rendern; Animationen sind dt-basiert und laufen zeitlich unverändert weiter) |

Rückbau erst bei > 55 fps über 5 s durchgehend, eine Stufe pro Durchlauf,
nach jeder Stufenänderung 3 s Mess-Pause (Hysterese gegen Flackern).

## Starten

```bash
npm install        # einmalig (three, esbuild)
npm run build      # bundle nach dist/bundle.js
npm start          # statischer Server auf http://localhost:8080
```

Für Entwicklung mit Auto-Rebuild parallel: `npm run watch`.

## Struktur

| Datei                        | Inhalt                                              |
| ---------------------------- | --------------------------------------------------- |
| `molekuele.json`             | Molekül-Datenbank (wird beim Start geladen)          |
| `tools/export-molekuele.mjs` | erzeugt `molekuele.json` aus den Geometrie-Generatoren |
| `tools/loese-alle.js`        | Console-Skript: löst automatisch alle Moleküle (Demo) |
| `src/elements.js`            | 118 Elemente: Namen, Kategorien, Farben, Rasterpositionen |
| `src/molecule.js`            | Geometrie-Generatoren + 3D-Darstellung aus Molekül-Daten |
| `src/main.js`                | Szene, Setzkasten, Umriss, Interaktion, Post-FX     |
| `server.js`                  | Minimal-Static-Server (ohne Abhängigkeiten)         |
| `assets/favicon.svg`         | Favicon: Glycin als Ball-and-Stick in CPK-Farben    |
| `assets/favicon-32.png`, `favicon-180.png` | PNG-Fallbacks (Browser ohne SVG-Icons, iOS-Startbildschirm) |

## Lizenz

**CC BY-NC-SA 4.0 – Namensnennung, nicht-kommerziell, gleiche Lizenz**
(vollständiger Text der Lizenz in [`LICENSE`](LICENSE), Übersicht auf
deutsch: https://creativecommons.org/licenses/by-nc-sa/4.0/de)

Das eigene Werk darf geteilt, genutzt und bearbeitet werden, sofern gilt:

1. **Namensnennung** – `© 2026 Norbert Forster, CC BY-NC-SA 4.0`
2. **Nicht kommerziell** – keine Verwendung zu kommerziellen Zwecken
3. **Weitergabe unter denselben Bedingungen** – Abwandlungen tragen
   dieselbe Lizenz

Enthaltene Fremdteile behalten ihre eigenen Lizenzen: [three.js](https://threejs.org/)
(npm-Paket `three`) samt der eingebundenen Addons `OrbitControls`, `EffectComposer`,
`RenderPass`, `UnrealBloomPass`, `OutputPass`, `RoomEnvironment` und `BufferGeometryUtils`
stammen aus dem [three.js](https://threejs.org/)-Projekt (MIT-Lizenz, kommerzielle
Nutzung durch diese Bibliothek also unberührt).

Verwendete externe Bildquellen (Texturen, von sketchupfree.com):

- [`assets/nebel.jpg`](assets/nebel.jpg) (Himmel-/Nebel-Hintergrund; Mobile-Version
  `nebel-klein.jpg` davon abgeleitet):
  [„Dri Ambient Light Map G Universe Space Starry Sky EXR"](https://sketchupfree.com/sketchup-online/architectural-details-and-miscellaneous/vehicles-people-and-misc/hdri-environment-sketchup-models/dri-ambient-light-map-g-universe-space-starry-sky-exr-12508/)
- [`assets/mond.jpg`](assets/mond.jpg) (Mond-Oberfläche):
  [„HD Moon HDR Map Moon Surface Map Moon Crater Map"](https://sketchupfree.com/sketchup-textures/other-textures-sketchup-textures/other-miscellaneous-items/hd-moon-hdr-map-moon-surface-map-moon-crater-map/)