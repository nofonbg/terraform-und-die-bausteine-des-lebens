# Molekül-Baukasten

Futuristischer Periodensystem-Setzkasten in three.js:

- **Setzkasten** in der Silhouette des Periodensystems (Umriss als leuchtende Neon-Kontur),
  jede Elementzelle als offenes Fach in **Dunkelblau** (Standard, opak; per `?box=silber`
  auch dunkles Silbergrau) mit Kugeln in den **CPK-Symbolfarben**
  (https://en.wikipedia.org/wiki/CPK_coloring), metallischer Glanz, ohne Leuchteffekt,
  mit Beschriftungsetikett (Ordnungszahl, Symbol, deutscher Name).
  Staubpartikel bleiben von der Kastenfläche fern, damit nichts „durch" die Fächer zu leuchten scheint.
- **Molekül-Gerüste** – im Info-Panel wählbar, Daten kommen aus `molekuele.json`
  (wird beim Start bzw. Neustart geladen, bevor die Szene aufgebaut wird;
  neue Moleküle dort eintragen → erscheinen automatisch in der Dropdownliste):
  - **Zucker** (C₆H₁₂O₆) mit zwei Varianten:
    - Ring (Pyranose): β-D-Glucopyranose, chemisch korrekt nur Einfachbindungen
    - Offene Kette (C=O): Kettenform mit echter **Doppelbindung** an der Aldehyd-Gruppe (C1=O1)
  - **Wasser** (H₂O): H–O–H (3 Sockets)

  Die Darstellung unterstützt Einfach- (1 Stab), Doppel- (2 parallele Stäbe) und
  Dreifachbindungen (3 parallele Stäbe). Leere Aufnahmeringe sind **silbergrau**;
  erst beim Füllen werden sie orange und die angrenzenden Bindungen leuchten auf.
  `molekuele.json` wird per `node tools/export-molekuele.mjs` (Neu-)erzeugt –
  die Generatoren für Zucker liegen in `src/molecule.js`.
- **Interaktion**: Kugeln per Drag & Drop aus dem Fach entnehmen; beim Ziehen
  leuchten **alle freien Sockets des Elements** auf (der nächste besonders stark),
  dort loslassen heftet die Kugel ein – das erhöht den Schwierigkeitsgrad.
  **Nach jedem erfolgreichen Verbauen füllt sich das Fach wieder** (unendlicher Vorrat).
  Angeheftete Kugeln erneut ziehen = lösen (die Rückkehr-Kugel verschwindet dann,
  ihr Fach ist bereits nachgefüllt). „Zurücksetzen" holt alles zurück.
- OrbitControls (Drehen/Zoomen), Bloom-Glow, Staubpartikel.
- Setzkasten als skalierte Gruppe (`KASTEN_SCALE = 1.3`) – größere Zellen bei
  lesbaren Labels; das Molekülgerüst hängt deutlich weiter vorn
  (`MOLECULE_POS.z = 8.5`, ca. 5 Einheiten Abstand zur Kastenfront),
  damit die Arme den Kasten nicht „durchstreichen".
- **Nebel-Hintergrund**: `assets/nebel.webp` (aus Space_Nebula_C.exr verkleinert,
  4096×2048, < 0.4 MB) als Equirect-Textur auf einer Kugel (von innen sichtbar),
  die sich mit **1 Umdrehung pro 12 Minuten** um die Kugelachse dreht –
  gleiche Technik wie im Drohne-Projekt (`/Users/norbertforster/Sites/drohne`).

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
| `src/elements.js`            | 118 Elemente: Namen, Kategorien, Farben, Rasterpositionen |
| `src/molecule.js`            | Geometrie-Generatoren + 3D-Darstellung aus Molekül-Daten |
| `src/main.js`                | Szene, Setzkasten, Umriss, Interaktion, Post-FX     |
| `server.js`                  | Minimal-Static-Server (ohne Abhängigkeiten)         |