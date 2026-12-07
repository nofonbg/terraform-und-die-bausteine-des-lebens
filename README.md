# Molekül-Baukasten

Futuristischer Periodensystem-Setzkasten in three.js:

- **Setzkasten** in der Silhouette des Periodensystems (Umriss als leuchtende Neon-Kontur),
  jede Elementzelle als offenes Fach in **Dunkelblau** (Standard, opak; per `?box=silber`
  auch dunkles Silbergrau) mit Kugeln in den **CPK-Symbolfarben**
  (https://en.wikipedia.org/wiki/CPK_coloring), metallischer Glanz, ohne Leuchteffekt,
  mit Beschriftungsetikett (Ordnungszahl, Symbol, deutscher Name).
  Die beiden **Platzhalter-Zellen** (57–71 La–Lu, 89–103 Ac–Lr) sind vollständig
  gebaute Fächer (Wände + Rückwand) mit hellgrauer Karte bündig an der Rückwand –
  von hinten gibt es keine Durchblick-Löcher.
  Zwei **gerippte Schläuche** verbinden die Platzhalter-Karten mit den unteren
  Reihen: jeder kommt von der Unterkante seiner Karte (Anschlussstutzen), führt
  hinter den Kasten nach unten und dockt mit einem Metall-Flansch links an der
  Zielimme an – 57–71 an der La–Lu-Reihe, 89–103 an der Ac–Lr-Reihe.
  Die Schläuche tragen die CPK-Farbe ihres Zielatoms: hellblau (Lanthan)
  bzw. blau (Actinium); Rippen leicht aufgehellt, Flansche/Stutzen aus Metall.
  Staubpartikel bleiben von der Kastenfläche fern, damit nichts „durch" die Fächer zu leuchten scheint.
- **Molekül-Gerüste** – im Info-Panel wählbar, Daten kommen aus `molekuele.json`
  (wird beim Start bzw. Neustart geladen, bevor die Szene aufgebaut wird;
  neue Moleküle dort eintragen → erscheinen automatisch in der Dropdownliste;
  die Liste ist **nach Größe sortiert** – Atomzahl aufsteigend, O₂ bis
  C₆H₁₂O₆, bei gleicher Zahl JSON-Reihenfolge):
  - **Zucker** (C₆H₁₂O₆) mit zwei Varianten:
    - Ring (Pyranose): β-D-Glucopyranose, chemisch korrekt nur Einfachbindungen
    - Offene Kette (C=O): Kettenform mit echter **Doppelbindung** an der Aldehyd-Gruppe (C1=O1)
  - **Wasser** (H₂O): H–O–H (3 Sockets)
  - Lebenswichtige Weiterentwicklung (Progression anorganisch → organisch):
    - **Sauerstoff** (O₂): Doppelbindung (2 Sockets)
    - **Kohlendioxid** (CO₂): linear, zwei C=O-Doppelbindungen (3 Sockets)
    - **Methan** (CH₄): tetraedrisch (5 Sockets)
    - **Ammoniak** (NH₃): trigonal-pyramidal (4 Sockets)
    - **Glycin** (C₂H₅NO₂): kleinste Aminosäure NH₂–CH₂–COOH (10 Sockets)

  Die Darstellung unterstützt Einfach- (1 Stab), Doppel- (2 parallele Stäbe) und
  Dreifachbindungen (3 parallele Stäbe). Leere Aufnahmeringe sind **silbergrau**;
  erst beim Füllen werden sie orange und die angrenzenden Bindungen leuchten auf.
  `molekuele.json` wird per `node tools/export-molekuele.mjs` (Neu-)erzeugt –
  die Generatoren für Zucker liegen in `src/molecule.js`.
- **Interaktion (Magazin-Modus)**: Ein Klick auf ein Fach **lädt das Magazin**
  mit dem Element – inklusive der Anzahl Atome, die das Molekül noch braucht
  (z. B. Wasserstoff ×12 für Zucker). Danach genügt ein **Klick auf die
  Sockets**, um jeweils ein Atom aus dem Magazin zu setzen; die Ringe bleiben
  bei der Auswahl silbergrau (sie färben sich erst beim Füllen orange), der
  Socket unter dem Cursor wächst als Hover-Feedback.
  - **Magazin-Chip links oben**: Element-Symbol in CPK-Farbe, Name und Restmenge
  - **Cursor-Badge**: Element-Symbol folgt dem Mauszeiger (nativer Cursor wird
    ausgeblendet, solange das Magazin geladen ist)
  - **Falsche Zuordnung erlaubt – beliebig oft**: Klickt man einen fremden
    Socket, fliegt das Atom hin, **blitzt rot auf** und wird anschließend
    wieder entfernt (das Magazin bleibt geladen, der Zähler ändert sich
    nicht). Funktioniert auch mit **×0-Magazin** (z. B. ungebrauchtes
    Element) und jederzeit wiederholbar: Die Kugel bleibt während Aufblitzen
    und Rückflug "besetzt" und wird von keiner neuen Zuordnung mehr
    mitgenommen (kein Zurück-zerren mitten im Flug, keine Geist-Kugeln).
    **Vorrang-Regel gegen Überlappung**: Das Molekülgerüst ragt über die
    Kasten-Reihen – ein Fach-Klick gewinnt immer dann, wenn die Fach-Kugel
    tatsächlich unter dem Zeiger liegt; nur bei direktem Treffer auf einen
    Platzhalter-Ring gehört der Klick dem Socket (der großzügige
    Screen-Space-Radius der Sockets verschluckt sonst Fach-Klicks)
  - **Sockets werden reserviert**, sobald ein Atom auf dem Weg dorthin ist –
    Mehrfachklicks auf denselben Socket können keinen Socket "verbrauchen"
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
- **Touch-/iPad-Unterstützung**: eine Finger = drehen, **zwei Finger =
  verschieben (Pinch-Zoom funktioniert ebenfalls)** – die Spielfläche hat
  `touch-action: none`. Damit ein Zwei-Finger-Geste nie als Klick auf ein Fach
  oder einen Platzhalter gezählt wird: sobald ein zweiter Finger den Bildschirm
  berührt, wird die Geste als Kamera-Kommando markiert (das erste `pointerdown`
  wird verworfen), nach Ende der Geste gilt eine kurze Sperrfrist gegen
  „versehentliche" Klicks. Die Spielfläche ignoriert zusätzlich nicht-primäre
  Zeiger (`!event.isPrimary`), damit Zwei-Finger-Bewegungen die Maus-Logik
  nicht stören.
- **Erfolgsmeldung**: Sind alle Sockets gefüllt, erscheint eine card mit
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
  „Souvenir-Größe" normiert (egal ob 3 oder 24 Atome) und der Szenennebel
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
- OrbitControls (Drehen/Zoomen), Bloom-Glow, Staubpartikel.
- Setzkasten als skalierte Gruppe (`KASTEN_SCALE = 1.3`) – größere Zellen bei
  lesbaren Labels; das Molekülgerüst hängt deutlich weiter vorn
  (`MOLECULE_POS.z = 8.5`, ca. 5 Einheiten Abstand zur Kastenfront),
  damit die Arme den Kasten nicht „durchstreichen".
- **Bildaufbau**: Der Setzkasten füllt die Bildschirmbreite und steht knapp
  über dem unteren Bildschirmrand (`passeKameraEin()` rahmt neu ein, bis der
  Nutzer selbst zoomt/rotiert). Das Molekülgerüst schwebt perspektivisch genau
  eine halbe Reihe über den Atomen **Sc…Zn** (vor der dreizeiligen Vertiefung).
  Das Info-Panel sitzt fest **50 px vom oberen und rechten Bildrand** und
  skaliert mit (`width: min(430px, calc(100vw − 100px))`, `box-sizing:
  border-box`) – reine CSS-Positionierung, damit es in jedem Browser/
  Viewport identisch aussieht. Es ist auch **höhen-responsive**: Padding,
  Typo und Icon-Größen laufen über `clamp()` mit `vh`-Anteil und schrumpfen
  stetig nach unten; unter 620 px Höhe greift eine Zusatzstufe (kompakteres
  Padding, Texthinweis blendet aus), `max-height: calc(100vh − 100px)` mit
  Scrollung hält die Box immer im Bild. Über dem
  Skelett wird die Leerfläche zur Hälfte genutzt (`Box3`-Messung beim Bauen/
  Resize), die andere Hälfte bleibt als Rand oben frei – Platz für noch
  größere Moleküle als Zucker. Ragt das Gerüst bei breiten Fenstern (z. B.
  1366×768 oder Landscape-Handy) über die Bildschirmoberkante, wird es umgekehrt
  so weit nach unten gezogen, dass oben ein knapper Rand bleibt – alle Sockets
  bleiben sichtbar und anklickbar.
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

## Mobiles Qualitäts-Tier

Für kleine Geräte (Smartphones/Tablets) schaltet die App automatisch auf
reduzierte Qualität – erkannt per `matchMedia('(pointer: coarse)')` oder
Screen-Kante < 768 px (`MOBILE_TIER` in `src/main.js`):

1. **Pixel-Ratio-Cap 1.5** statt 2 (Füllrate skaliert mit der Pixelzahl:
   −44 % Pixel auf kleinen Screens)
2. **Kein `backdrop-filter`-Blur** im Info-Panel (`#ui`) bei Touch-Geräten /
   schmalen Viewports – Blur über Live-WebGL wird jeden Frame recomposited;
   stattdessen dichterockerer Hintergrund (0.94)
3. **Antialiasing nur bei dPR < 2** – MSAA auf großen Framepuffern ist teuer,
   bei hoher Pixeldichte kaum sichtbar
4. **Textur-Anisotropie max. 4** (statt GPU-Maximum) für die Element-Labels
5. **Kleine Himmelstextur** `assets/nebel-klein.jpg` (2048×1024, ~35 KB)
   statt `nebel.jpg` (4096×2048, ~184 KB)

Zum Testen auf dem Desktop erzwingbar: `?qualitaet=mobil` bzw.
`?qualitaet=desktop` an die URL hängen. Messwerte Vor/Nach:
`Quellen/performance-*.md`.

## Adaptive Performance-Regelung (Laufzeit-Fallback)

Die Tier-Erkennung ist eine Startschätzung; wenn die Bildrate trotzdem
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
Diagnose: `window.__mk.perf` (stufe, fps, pixelRatio, pacing30, renders).
Abschaltbar: `?adaptive=0`. Messprotokoll mit Lasttest-Trace:
`Quellen/performance-adaptiv.md`.

## Starten

```bash
npm install        # einmalig (three, esbuild)
npm run build      # bundle nach dist/bundle.js
npm start          # statischer Server auf http://localhost:8080
```

Für Entwicklung mit Auto-Rebuild parallel: `npm run watch`.

### Alle Moleküle automatisch lösen (Demo)

`tools/loese-alle.js` baut nacheinander alle im JSON definierten Moleküle
(mit synthetischen Klicks über das Test-Handle `window.__mk`) und meldet in
der Browser-Konsole den Fortschritt plus die finale Mond-Überblendung.
Aufruf: Seiten-DevTools öffnen (F12 / Cmd+Opt+I), Dateiinhalt in die Konsole
kopieren, Enter drücken. Mehrfachausführen ist ungefährlich (pro Molekülart
zählt nur die erste Lösung).

Ablauf: zuerst wird die Missions-Box gezeigt und läuft **3 Sekunden mit
eingeblendeten Fortschrittsbalken**, dann geschlossen – damit die beiden
Dropdown-Listen (MOLEKÜL / GERÜST) sichtbar sind. Das Info-Panel bleibt
**offen**, damit die Molekülart während des Laufs sichtbar ist. Gelöst wird
in **Größen-Reihenfolge** (Atomzahl aufsteigend: O₂ → H₂O → CO₂ → NH₃ →
CH₄ → Glycin → C₆H₁₂O₆ – dieselbe Sortierung wie im Dropdown). Pro Molekül
werden die Atomarten **gruppiert** – jede Art wird erst vollständig verbaut,
bevor die nächste gewählt wird (ein Fach-Klick lädt den ganzen Bedarf dieser
Art). Die Mond-Sequenz (Erfolg → Flug → Docken → Auflösung) wird als ganzes
abgewartet, bevor das nächste Molekül angewählt wird. Am Ende wird die
Abschluss-Box („Hi Terraformer“) eingeblendet und stehen gelassen.
Laufzeit für alle 7 Moleküle: rund 100 s.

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