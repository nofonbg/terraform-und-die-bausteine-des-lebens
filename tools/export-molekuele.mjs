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

// Lebenswichtige Weiterentwicklung: Sauerstoff, CO2, Methan, Ammoniak, Glycin.
// Alle Geometrien in Ångström (Bindungslängen/Winkel real, nur der
// Anschauung wegen teils leicht vereinfacht).

// O=O: Bindungslänge 1.21 Å, Doppelbindung
const sauerstoff = {
  name: 'Sauerstoff',
  formel: 'O2',
  skala: 2.8,
  varianten: {
    doppelbindung: {
      name: 'O=O',
      atome: [
        { id: 'O1', element: 'O', pos: [-0.605, 0, 0] },
        { id: 'O2', element: 'O', pos: [0.605, 0, 0] },
      ],
      bindungen: [{ a: 'O1', b: 'O2', ordnung: 2 }],
    },
  },
};

// O=C=O: linear, C=O 1.16 Å
const kohlendioxid = {
  name: 'Kohlendioxid',
  formel: 'CO2',
  skala: 2.4,
  varianten: {
    linear: {
      name: 'O=C=O',
      atome: [
        { id: 'O1', element: 'O', pos: [-1.16, 0, 0] },
        { id: 'C1', element: 'C', pos: [0, 0, 0] },
        { id: 'O2', element: 'O', pos: [1.16, 0, 0] },
      ],
      bindungen: [
        { a: 'C1', b: 'O1', ordnung: 2 },
        { a: 'C1', b: 'O2', ordnung: 2 },
      ],
    },
  },
};

// CH4: tetraedrisch, C–H 1.09 Å; Richtungen (±1,±1,±1)/√3
const methan = {
  name: 'Methan',
  formel: 'CH4',
  skala: 2.4,
  varianten: {
    tetraeder: {
      name: 'Tetraedrisch',
      atome: [
        { id: 'C1', element: 'C', pos: [0, 0, 0] },
        { id: 'H1', element: 'H', pos: [0.629, 0.629, 0.629] },
        { id: 'H2', element: 'H', pos: [0.629, -0.629, -0.629] },
        { id: 'H3', element: 'H', pos: [-0.629, 0.629, -0.629] },
        { id: 'H4', element: 'H', pos: [-0.629, -0.629, 0.629] },
      ],
      bindungen: [
        { a: 'C1', b: 'H1', ordnung: 1 },
        { a: 'C1', b: 'H2', ordnung: 1 },
        { a: 'C1', b: 'H3', ordnung: 1 },
        { a: 'C1', b: 'H4', ordnung: 1 },
      ],
    },
  },
};

// NH3: trigonal-pyramidal, N–H 1.012 Å, H–N–H 107°
const ammoniak = {
  name: 'Ammoniak',
  formel: 'NH3',
  skala: 2.4,
  varianten: {
    pyramide: {
      name: 'Trigonal-pyramidal',
      atome: [
        { id: 'N1', element: 'N', pos: [0, 0, 0] },
        { id: 'H1', element: 'H', pos: [0.939, -0.377, 0] },
        { id: 'H2', element: 'H', pos: [-0.47, -0.377, 0.813] },
        { id: 'H3', element: 'H', pos: [-0.47, -0.377, -0.813] },
      ],
      bindungen: [
        { a: 'N1', b: 'H1', ordnung: 1 },
        { a: 'N1', b: 'H2', ordnung: 1 },
        { a: 'N1', b: 'H3', ordnung: 1 },
      ],
    },
  },
};

// Glycin NH2–CH2–COOH: kleinste Aminosäure (10 Atome, 9 Bindungen)
const glycin = {
  name: 'Glycin',
  formel: 'C2H5NO2',
  skala: 1.5,
  varianten: {
    struktur: {
      name: 'NH2–CH2–COOH',
      atome: [
        { id: 'C1', element: 'C', pos: [0, 0, 0] },            // Cα
        { id: 'N1', element: 'N', pos: [-1.4, 0.5, 0] },       // Aminogruppe
        { id: 'C2', element: 'C', pos: [1.5, 0, 0] },          // Carboxyl-C
        { id: 'O1', element: 'O', pos: [1.5, 1.23, 0] },       // C=O
        { id: 'O2', element: 'O', pos: [2.7, -0.65, 0.1] },    // –OH
        { id: 'H1', element: 'H', pos: [-1.9, 1.4, 0.05] },
        { id: 'H2', element: 'H', pos: [-2.35, 0.2, -0.35] },
        { id: 'H3', element: 'H', pos: [0.2, -0.7, 0.8] },
        { id: 'H4', element: 'H', pos: [-0.55, 0.35, -0.85] },
        { id: 'H5', element: 'H', pos: [3.55, -0.2, 0.1] },
      ],
      bindungen: [
        { a: 'N1', b: 'C1', ordnung: 1 },
        { a: 'C1', b: 'C2', ordnung: 1 },
        { a: 'C2', b: 'O1', ordnung: 2 },
        { a: 'C2', b: 'O2', ordnung: 1 },
        { a: 'O2', b: 'H5', ordnung: 1 },
        { a: 'N1', b: 'H1', ordnung: 1 },
        { a: 'N1', b: 'H2', ordnung: 1 },
        { a: 'C1', b: 'H3', ordnung: 1 },
        { a: 'C1', b: 'H4', ordnung: 1 },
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
    sauerstoff,
    kohlendioxid,
    methan,
    ammoniak,
    glycin,
  },
};

writeFileSync(new URL('../molekuele.json', import.meta.url), JSON.stringify(daten, null, 2) + '\n');
console.log('molekuele.json geschrieben:', Object.keys(daten.molekuele).join(', '));