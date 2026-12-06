// Periodensystem-Daten: Ordnungszahl, Symbol, deutscher Name, Kategorie, Gitterposition
// Positionen: Zeile 0..6 = Perioden 1..7, Zeile 8/9 = Lanthanoide/Actinoide (Zeile 7 = Lücke)

export const CATEGORY_COLORS = {
  h:   0x7aa6c8, // Wasserstoff (Stahlblau)
  ng:  0x38c6e8, // Edelmetalle / Adelige Gase (Cyan)
  am:  0xe07018, // Alkali (Orange)
  ae:  0xe8b62c, // Erdalkali (Goldgelb)
  tm:  0xcdd24a, // Übergangsmetalle (Gelbgrün)
  pt:  0xd8a92f, // Post-Transitionsmetalle (Gold)
  mt:  0x7cc242, // Metalloide (Grün)
  nm:  0x3f8fd2, // Nichtmetalle (Blau)
  hal: 0xd4489b, // Halogene (Magenta)
  la:  0x17b3a0, // Lanthanoide (Türkis)
  ac:  0x5fae62, // Actinoide (Grün)
  unk: 0xd8d8d8, // Unbekannte Eigenschaften (Hellgrau)
};

// CPK-Färbung (https://en.wikipedia.org/wiki/CPK_coloring) – primäre Kugelfarbe,
// Kategorie-Farbe nur als Fallback für Elemente ohne CPK-Eintrag.
export const CPK_COLORS = {
  H: 0xFFFFFF, He: 0xD9FFFF, Li: 0xCC80FF, Be: 0xC2FF00, B: 0xFFB5B5, C: 0x202020,
  N: 0x2060FF, O: 0xEE2010, F: 0x00FF00, Ne: 0xB3E3F5, Na: 0xAB5CF2, Mg: 0x8AFF00,
  Al: 0xBFA6A6, Si: 0xF0C8A0, P: 0x8020FF, S: 0xFFFF00, Cl: 0x00BB00, Ar: 0x80D1E3,
  K: 0x8F40D4, Ca: 0x3DFF00, Sc: 0xE6E6E6, Ti: 0xBFC2C7, V: 0xA6A6AB, Cr: 0x8A99C7,
  Mn: 0x9C7AC7, Fe: 0xD0D0D0, Co: 0xD0D0D0, Ni: 0xD0D0D0, Cu: 0xD0D0D0, Zn: 0x7D80B0,
  Ga: 0xC28F8F, Ge: 0x668F8F, As: 0xBD80E3, Se: 0xFFA100, Br: 0x008800, Kr: 0x5CB8D1,
  Rb: 0x702EB0, Sr: 0x00FF00, Y: 0x94FFFF, Zr: 0x94E0E0, Nb: 0x73C2C9, Mo: 0x54B5B5,
  Tc: 0x3B9E9E, Ru: 0x248F8F, Rh: 0x0A7D8C, Pd: 0x006985, Ag: 0xC0C0C0, Cd: 0xFFD98F,
  In: 0xA67573, Sn: 0x668080, Sb: 0x9E63B5, Te: 0xD47A00, I: 0x005500, Xe: 0x429EB0,
  Cs: 0x57178F, Ba: 0x00C900, La: 0x70D4FF, Ce: 0xFFFFC7, Pr: 0xD9FFC7, Nd: 0xC7FFC7,
  Pm: 0xA3FFC7, Sm: 0x8FFFC7, Eu: 0x61FFC7, Gd: 0x45FFC7, Tb: 0x30FFC7, Dy: 0x1FFFC7,
  Ho: 0x00FF9C, Er: 0x00E675, Tm: 0x00D452, Yb: 0x00BF38, Lu: 0x00AB24, Hf: 0x4DC2FF,
  Ta: 0x4DA6FF, W: 0x2194D6, Re: 0x267DAB, Os: 0x266696, Ir: 0x175487, Pt: 0xD0D0E0,
  Au: 0xFFD123, Hg: 0xB8B8D0, Tl: 0xA6544D, Pb: 0x575961, Bi: 0x9E4FB5, Po: 0xAB5C00,
  At: 0x754F45, Rn: 0x428296, Fr: 0x420066, Ra: 0x007D00, Ac: 0x70ABFA, Th: 0x00BAFF,
  Pa: 0x00A1FF, U: 0x008FFF, Np: 0x0080FF, Pu: 0x006BFF, Am: 0x545CF2, Cm: 0x785CE3,
  Bk: 0x8A4FE3, Cf: 0xA136D4, Es: 0xB31FD4, Fm: 0xB31FBA, Md: 0xB30DA6, No: 0xBD0D87,
  Lr: 0xC70066, Rf: 0xCC0059, Db: 0xD1004F, Sg: 0xD90045, Bh: 0xE00038, Hs: 0xE6002E,
  Mt: 0xEB0026, Ds: 0xFF1493, Rg: 0xFF1493, Cn: 0xFF1493, Nh: 0xFF1493, Fl: 0xFF1493,
  Mc: 0xFF1493, Lv: 0xFF1493, Ts: 0xFF1493, Og: 0xFF1493,
};

const NAMES = {
  1: 'Wasserstoff', 2: 'Helium', 3: 'Lithium', 4: 'Beryllium', 5: 'Bor', 6: 'Kohlenstoff',
  7: 'Stickstoff', 8: 'Sauerstoff', 9: 'Fluor', 10: 'Neon', 11: 'Natrium', 12: 'Magnesium',
  13: 'Aluminium', 14: 'Silicium', 15: 'Phosphor', 16: 'Schwefel', 17: 'Chlor', 18: 'Argon',
  19: 'Kalium', 20: 'Calcium', 21: 'Scandium', 22: 'Titan', 23: 'Vanadium', 24: 'Chrom',
  25: 'Mangan', 26: 'Eisen', 27: 'Kobalt', 28: 'Nickel', 29: 'Kupfer', 30: 'Zink',
  31: 'Gallium', 32: 'Germanium', 33: 'Arsen', 34: 'Selen', 35: 'Brom', 36: 'Krypton',
  37: 'Rubidium', 38: 'Strontium', 39: 'Yttrium', 40: 'Zirkonium', 41: 'Niob', 42: 'Molybdän',
  43: 'Technetium', 44: 'Ruthenium', 45: 'Rhodium', 46: 'Palladium', 47: 'Silber', 48: 'Cadmium',
  49: 'Indium', 50: 'Zinn', 51: 'Antimon', 52: 'Tellur', 53: 'Iod', 54: 'Xenon',
  55: 'Cäsium', 56: 'Barium', 57: 'Lanthan', 58: 'Cer', 59: 'Praseodym', 60: 'Neodym',
  61: 'Promethium', 62: 'Samarium', 63: 'Europium', 64: 'Gadolinium', 65: 'Terbium',
  66: 'Dysprosium', 67: 'Holmium', 68: 'Erbium', 69: 'Thulium', 70: 'Ytterbium', 71: 'Lutetium',
  72: 'Hafnium', 73: 'Tantal', 74: 'Wolfram', 75: 'Rhenium', 76: 'Osmium', 77: 'Iridium',
  78: 'Platin', 79: 'Gold', 80: 'Quecksilber', 81: 'Thallium', 82: 'Blei', 83: 'Wismut',
  84: 'Polonium', 85: 'Astat', 86: 'Radon', 87: 'Francium', 88: 'Radium', 89: 'Actinium',
  90: 'Thorium', 91: 'Protactinium', 92: 'Uran', 93: 'Neptunium', 94: 'Plutonium',
  95: 'Americium', 96: 'Curium', 97: 'Berkelium', 98: 'Californium', 99: 'Einsteinium',
  100: 'Fermium', 101: 'Mendelevium', 102: 'Nobelium', 103: 'Lawrencium', 104: 'Rutherfordium',
  105: 'Dubnium', 106: 'Seaborgium', 107: 'Bohrium', 108: 'Hassium', 109: 'Meitnerium',
  110: 'Darmstadtium', 111: 'Röntgenium', 112: 'Copernicium', 113: 'Nihonium', 114: 'Flerovium',
  115: 'Moscovium', 116: 'Livermorium', 117: 'Tennessine', 118: 'Oganesson',
};

function categoryOf(z) {
  if (z === 1) return 'h';
  if ([2, 10, 18, 36, 54, 86].includes(z)) return 'ng';
  if ([3, 11, 19, 37, 55, 87].includes(z)) return 'am';
  if ([4, 12, 20, 38, 56, 88].includes(z)) return 'ae';
  if ((z >= 21 && z <= 30) || (z >= 39 && z <= 48) || (z >= 72 && z <= 80) || (z >= 104 && z <= 112)) return 'tm';
  if ([5, 14, 32, 33, 51, 52].includes(z)) return 'mt';
  if ([6, 7, 8, 15, 16, 34].includes(z)) return 'nm';
  if ([9, 17, 35, 53, 85].includes(z)) return 'hal';
  if ([13, 31, 49, 50, 81, 82, 83].includes(z)) return 'pt';
  if (z >= 57 && z <= 71) return 'la';
  if (z >= 89 && z <= 103) return 'ac';
  return 'unk';
}

export function gridPos(z) {
  if (z === 1) return { row: 0, col: 0 };
  if (z === 2) return { row: 0, col: 17 };
  if (z <= 10) { const i = z - 3; return { row: 1, col: i < 2 ? i : i + 10 }; }
  if (z <= 18) { const i = z - 11; return { row: 2, col: i < 2 ? i : i + 10 }; }
  if (z <= 36) return { row: 3, col: z - 19 };
  if (z <= 54) return { row: 4, col: z - 37 };
  if (z <= 56) return { row: 5, col: z - 55 };
  if (z <= 71) return { row: 8, col: 2 + (z - 57) };
  if (z <= 86) return { row: 5, col: 3 + (z - 72) };
  if (z <= 88) return { row: 6, col: z - 87 };
  if (z <= 103) return { row: 9, col: 2 + (z - 89) };
  return { row: 6, col: 3 + (z - 104) };
}

const SYMBOLS = {};
// Symbole (explizit, damit Reihenfolge/Rechtschreibung sicher ist)
const symList = ['H','He','Li','Be','B','C','N','O','F','Ne','Na','Mg','Al','Si','P','S','Cl','Ar','K','Ca','Sc','Ti','V','Cr','Mn','Fe','Co','Ni','Cu','Zn','Ga','Ge','As','Se','Br','Kr','Rb','Sr','Y','Zr','Nb','Mo','Tc','Ru','Rh','Pd','Ag','Cd','In','Sn','Sb','Te','I','Xe','Cs','Ba','La','Ce','Pr','Nd','Pm','Sm','Eu','Gd','Tb','Dy','Ho','Er','Tm','Yb','Lu','Hf','Ta','W','Re','Os','Ir','Pt','Au','Hg','Tl','Pb','Bi','Po','At','Rn','Fr','Ra','Ac','Th','Pa','U','Np','Pu','Am','Cm','Bk','Cf','Es','Fm','Md','No','Lr','Rf','Db','Sg','Bh','Hs','Mt','Ds','Rg','Cn','Nh','Fl','Mc','Lv','Ts','Og'];
symList.forEach((s, i) => { SYMBOLS[i + 1] = s; });

export const ELEMENTS = [];
for (let z = 1; z <= 118; z++) {
  const cat = categoryOf(z);
  ELEMENTS.push({
    z,
    symbol: SYMBOLS[z],
    name: NAMES[z],
    category: cat,
    color: CPK_COLORS[SYMBOLS[z]] ?? CATEGORY_COLORS[cat],
    ...gridPos(z),
  });
}

// Besetzte Zellen (für den Umriss): alle Elemente + zwei Platzhalter-Panel
export const PLACEHOLDERS = [
  { row: 5, col: 2, top: '57 – 71', bottom: 'La – Lu' },
  { row: 6, col: 2, top: '89 – 103', bottom: 'Ac – Lr' },
];

export const OCCUPIED = new Set();
for (const el of ELEMENTS) OCCUPIED.add(el.row + ',' + el.col);
for (const p of PLACEHOLDERS) OCCUPIED.add(p.row + ',' + p.col);