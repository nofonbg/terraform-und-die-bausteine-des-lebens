// Erzeugt molekuele.json (Molekül-Datenbank) aus den Geometrie-Generatoren.
//Aufruf: node tools/export-molekuele.mjs
// Neu erzeugen nach Änderungen an src/molecule.js; neue Moleküle hier ergänzen
// oder direkt in molekuele.json pflegen (wird beim Start der Szene geladen).
import { writeFileSync } from 'node:fs';
import { ringGeometrie, ketteGeometrie } from '../src/molecule.js';

// Wasser: Bindungslänge 0.96 Å, Winkel 104.5° -> H = (±0.757, -0.588, 0)
const wasser = {
  name: 'Wasser',
  formel: 'H2O',
  skala: 2.2,
  varianten: {
    struktur: {
      name: 'H–O–H',
      atome: [
        { id: 'O1', element: 'O', pos: [0, 0, 0] },
        { id: 'H1', element: 'H', pos: [0.757, -0.588, 0] },
        { id: 'H2', element: 'H', pos: [-0.757, -0.588, 0] },
      ],
      bindungen: [
        { a: 'O1', b: 'H1', ordnung: 1 },
        { a: 'O1', b: 'H2', ordnung: 1 },
      ],
    },
  },
};

const daten = {
  beschreibung: 'Molekül-Datenbank für den Molekül-Baukasten. Wird beim Start (1. Rendering der Szene) geladen; weitere Moleküle hier eintragen.',
  molekuele: {
    zucker: {
      name: 'Zucker',
      formel: 'C6H12O6',
      skala: 1.1,
      varianten: {
        ring: { name: 'Ring (Pyranose)', ...ringGeometrie() },
        kette: { name: 'Offene Kette (C=O)', ...ketteGeometrie() },
      },
    },
    wasser,
  },
};

writeFileSync(new URL('../molekuele.json', import.meta.url), JSON.stringify(daten, null, 2) + '\n');
console.log('molekuele.json geschrieben:', Object.keys(daten.molekuele).join(', '));