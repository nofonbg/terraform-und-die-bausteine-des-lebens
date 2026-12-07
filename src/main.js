// Molekül-Baukasten: Futuristischer Periodensystem-Setzkasten (three.js)
// - Setzkasten-Silhouette wie Bild 1 (Periodensystem-Umriss), Zellen als Fächer
// - Kugeln in den Symbolfarben der Elemente (wie Bild 2)
// - Orange leuchtendes Glucose-Gerüst (C6H12O6) vor dem Kasten
// - Kugeln per Drag & Drop entnehmen und an passende Sockets anheften
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ELEMENTS, PLACEHOLDERS, OCCUPIED, CPK_COLORS } from './elements.js';
import { buildMolecule } from './molecule.js';

// ---- Layout-Konstanten ----
const PITCH = 1.0;          // Zellabstand (Raster)
const CS = 0.92;            // Außenmaß einer Zelle
const T = 0.07;             // Wandstärke
const D = 0.75;             // Fächertiefe
const Y0 = 1.5;             // unterste Zellreihe (row 9)
const BALL_R = 0.21;
const KASTEN_SCALE = 1.3;       // Gesamtskalierung des Setzkastens (Labels bleiben lesbar)
const MOLECULE_POS = new THREE.Vector3(0, 7.6, 8.5); // größerer Abstand zum Kasten
const DRAG_PLANE_Z = MOLECULE_POS.z;

function cellX(col) { return (col - 8.5) * PITCH; }
function cellY(row) { return Y0 + (9 - row) * PITCH; }

// deterministischer Zufall pro Element
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- Renderer / Scene / Kamera ----
const container = document.getElementById('app');

// Mobiles Tier: Touch-Gerät oder kleiner Screen → reduzierte Qualität
// (niedererer Pixel-Ratio-Cap, kleinere Himmelstextur). Zum Testen erzwingbar:
//   ?qualitaet=mobil  bzw.  ?qualitaet=desktop
const qParam = new URLSearchParams(location.search).get('qualitaet');
const MOBILE_TIER = qParam
  ? qParam === 'mobil'
  : window.matchMedia('(pointer: coarse)').matches
    || Math.min(window.innerWidth, window.innerHeight) < 768;

// Antialiasing nur unterhalb dPR 2: bei hoher Pixeldichte kaum sichtbar,
// MSAA auf großen Framepuffern aber teuer (v. a. mobil)
const renderer = new THREE.WebGLRenderer({ antialias: window.devicePixelRatio < 2 });
// Füllrate skaliert mit der Pixelzahl: auf kleinen Screens Cap 2 → 1.5
renderer.setPixelRatio(Math.min(window.devicePixelRatio, MOBILE_TIER ? 1.5 : 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x04070c);
scene.fog = new THREE.FogExp2(0x04070c, 0.016);

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 300);
camera.position.set(0, 8.5, 33);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 7.6, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 4;
controls.maxDistance = 55;
controls.maxPolarAngle = 1.48;
// Panning auch mit mittlerer Maustaste (rechts = verschieben ist Default);
// zoomen läuft über das Mausrad
controls.mouseButtons.MIDDLE = THREE.MOUSE.PAN;

// ---- Ausgangszoom: Kasten füllt die Breite und steht unten am Rand ----
// Distanz wird aus dem Fenster-Seitenverhältnis berechnet, damit der Kasten
// (Breite 18 Zellen × KASTEN_SCALE) die Bildbreite füllt. Die Kamera wird
// so hochgefahren, dass der Kasten knapp über dem unteren Bildschirmrand
// steht; oben bleibt Platz für Molekül und Himmel. Bis der Nutzer selbst
// zoomt/rotiert, wird bei Fensteränderungen neu eingerahmt.
const CASE_HALF_W = (8.5 + 0.5 + 0.4) * KASTEN_SCALE;             // inkl. Umriss + Puffer
const CASE_TOP_Y = (cellY(0) + CS / 2) * KASTEN_SCALE;
const CASE_BOTTOM_Y = (cellY(9) - CS / 2) * KASTEN_SCALE - 0.5;   // unterste Reihe (Ac–Lr) inkl. Umriss
const CASE_HALF_H = (CASE_TOP_Y - CASE_BOTTOM_Y) / 2;
const CASE_FRONT_Z = 0.49;          // Vorderkante des Kastens (nach KASTEN_SCALE)
let benutzerInteragiert = false;
controls.addEventListener('start', () => { benutzerInteragiert = true; });

// ---- Ankerpunkte (Kasten-Ebene, nach KASTEN_SCALE) ----
// Molekül: Mitte über Sc…Zn (Spalten 2–11), eine halbe Reihe darüber
const ANKER_MOLEKUEL = new THREE.Vector3(
  ((cellX(2) + cellX(11)) / 2) * KASTEN_SCALE,
  (cellY(3) + PITCH / 2) * KASTEN_SCALE,
  CASE_FRONT_Z,
);
// Info-Panel: reine CSS-Positionierung (50 px oben/rechts, responsiv) –
// kein 3D-Anker mehr nötig

function passeKameraEin() {
  const aspect = window.innerWidth / window.innerHeight;
  const tanV = Math.tan((camera.fov / 2) * Math.PI / 180);
  const dH = CASE_HALF_W / (tanV * aspect);   // Breite füllen
  const dV = CASE_HALF_H / tanV;              // Höhe sicherstellen
  const dist = Math.max(dH, dV) * 1.1;        // kleiner Rand
  // Ziel so wählen, dass die Kastenunterkante knapp über dem unteren
  // Bildschirmrand liegt (knapper Bodenabstand)
  const targetY = CASE_BOTTOM_Y + tanV * dist;
  camera.position.set(0, targetY + 0.5, dist);
  controls.target.set(0, targetY, 0);
  controls.update();
  verankereMolecule();
}

// Das Molekül schwebt weiter vorne (z = DRAG_PLANE_Z) und wirkt dadurch
// größer/versetzt: y/x werden perspektivisch so gesetzt, dass die
// Bildschirmprojektion genau auf ANKER_MOLEKUEL (halbe Reihe über Sc…Zn)
// fällt – optisch schwebt es dort, auch bei unterschiedlichen Fenstern.
function verankereMolecule() {
  const k = (camera.position.z - DRAG_PLANE_Z) / (camera.position.z - CASE_FRONT_Z);
  MOLECULE_POS.x = ANKER_MOLEKUEL.x * k;
  MOLECULE_POS.y = camera.position.y + (ANKER_MOLEKUEL.y - camera.position.y) * k;
  // Headroom: die Leerfläche über dem Gerüst auf die Hälfte verkürzen, die
  // andere Hälfte bleibt als Rand oben frei (Platz für größere Moleküle).
  if (!molecule) return;
  molecule.group.position.copy(MOLECULE_POS);
  molecule.group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(molecule.group);
  const p = new THREE.Vector3(
    (box.min.x + box.max.x) / 2, box.max.y, (box.min.z + box.max.z) / 2,
  );
  camera.updateMatrixWorld();
  p.project(camera);
  const r = renderer.domElement.getBoundingClientRect();
  const gapPx = ((1 - p.y) / 2) * r.height;   // Leerfläche bis Bildschirmoberkante
  const worldPerPx = (2 * Math.tan((camera.fov / 2) * Math.PI / 180) *
    (camera.position.z - MOLECULE_POS.z)) / r.height;
  if (gapPx > 0) {
    // Headroom: die Leerfläche über dem Gerüst auf die Hälfte verkürzen, die
    // andere Hälfte bleibt als Rand oben frei (Platz für größere Moleküle).
    MOLECULE_POS.y += 0.5 * gapPx * worldPerPx;
  } else {
    // Breite Fenster (z. B. 1366×768, Landscape-Handy): das Gerüst ragt über
    // die Bildschirmoberkante hinaus – so weit nach unten ziehen, dass oben
    // einknapper Rand bleibt (Sonst wären obere Atome unerreichbar).
    MOLECULE_POS.y -= (12 - gapPx) * worldPerPx;
  }
}
passeKameraEin();

// Reflections-Environment (für Metall-Look)
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.4;

// ---- Licht ----
scene.add(new THREE.HemisphereLight(0x8fb8d8, 0x0a0c10, 0.45));
const key = new THREE.DirectionalLight(0xdfeaff, 1.0);
key.position.set(6, 14, 10);
scene.add(key);
const rimCyan = new THREE.PointLight(0x28c8ff, 40, 60, 2);
rimCyan.position.set(-12, 9, 7);
scene.add(rimCyan);
const rimMagenta = new THREE.PointLight(0xd4489b, 22, 45, 2);
rimMagenta.position.set(12, 5, 6);
scene.add(rimMagenta);

// ---- materials ----
// Fach-Wand-Stil per URL umschaltbar: ?box=blau | ?box=silber (Standard: dunkelblau, opak)
const BOX_STYLES = {
  blau:   { color: 0x1c3050, metalness: 0.7, roughness: 0.45 },  // Dunkelblau
  silber: { color: 0x4a525b, metalness: 0.85, roughness: 0.35 }, // dunkles Silbergrau
};
const boxStyle = BOX_STYLES[new URLSearchParams(location.search).get('box')]
  || BOX_STYLES.blau;
const metalMat = new THREE.MeshStandardMaterial(boxStyle);
const outlineMat = new THREE.MeshStandardMaterial({ color: 0x0a141c, emissive: 0x2fd6ff, emissiveIntensity: 1.3, metalness: 0.5, roughness: 0.4 });

// ---- Setzkasten-Gruppe ----
// Wände, Umriss, Labels, Platzhalter und Kugeln hängen an dieser Gruppe und
// werden gemeinsam skaliert – so bleibt der Kasten größer, die Labels lesbar.
const kasten = new THREE.Group();
kasten.scale.setScalar(KASTEN_SCALE);
scene.add(kasten);

// ---- Nebel-Hintergrund: Equirect-Textur (assets/nebel.jpg) auf einer Kugel ----
// Wie im Drohne-Projekt: Textur auf einer großen Kugel (von innen sichtbar),
// die sich mit 1 Umdrehung pro 12 Minuten (= 0.5°/s) um die Kugelachse dreht.
const SKY_SPIN = (Math.PI * 2) / (12 * 60); // rad pro Sekunde
// Drehungsachse der Universumskugel: 30° gegen die Lotrechte gekippt
// (wie die Erdachse) – die Nebelbänder wandern dann schräg über den Himmel.
const SKY_TILT = THREE.MathUtils.degToRad(30);
const SKY_ACHSE = new THREE.Vector3(Math.sin(SKY_TILT), Math.cos(SKY_TILT), 0);
// Mobiles Tier bekommt die halbe Auflösung (2048×1024 statt 4096×2048):
// weniger Textur-Bandbreite und VRAM auf Smartphones
const skyTex = new THREE.TextureLoader().load(
  MOBILE_TIER ? 'assets/nebel-klein.jpg' : 'assets/nebel.jpg',
);
skyTex.colorSpace = THREE.SRGBColorSpace;
skyTex.wrapS = THREE.RepeatWrapping;
skyTex.flipY = false; // um die waagerechte Achse spiegeln: Farbbänder oben
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(180, 64, 40),
  // fog:false, damit der Nebel nicht im Szenennebel untergeht
  new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, depthWrite: false, fog: false }),
);
sky.renderOrder = -1; // zuerst zeichnen, danach decken alle Objekte korrekt ab
scene.add(sky);

// ---- Mond: Kugel mit Foto-Textur, oben links ----
// Steht weit entfernt (r = 180-Himmel liegt dahinter), unbeleuchtet (Basic-
// Material) und ohne Szenennebel. Eigene langsame Rotation wie der Himmel.
// Die Sichtbarkeitssilhouette (die sichtbare Scheibe der Kugel) wird exakt
// MOND_INSET_PX vom oberen und linken Bildrand eingerahmt – dieselbe Distanz,
// die das Info-Panel (#ui) vom oberen und rechten Rand hält. Die bisherige
// Tiefe (Abstand zur Kamera) bleibt erhalten, die scheinbare Größe ändert
// sich also nicht; bei jedem Resize wird neu gerechnet, damit der Rand-
// abstand pixelgenau bleibt.
const MOON_SPIN = (Math.PI * 2) / (10 * 60); // 1 Umdrehung pro 10 Minuten
const MOND_RADIUS = 9;
const moonTex = new THREE.TextureLoader().load('assets/mond.jpg');
moonTex.colorSpace = THREE.SRGBColorSpace;
const mond = new THREE.Mesh(
  new THREE.SphereGeometry(MOND_RADIUS, 48, 32),
  new THREE.MeshBasicMaterial({ map: moonTex, fog: false }),
);
mond.position.set(-49.5, 47.5, -108); // Starttiefe, wird von platziereMond() gehalten
mond.rotation.z = 0.09; // leichte Achsenneigung
scene.add(mond);

const MOND_INSET_PX = 50; // wie #ui in index.html (oben/rechts)
function platziereMond() {
  const rechteck = renderer.domElement.getBoundingClientRect();
  const W = rechteck.width, H = rechteck.height;
  const tanV = Math.tan((camera.fov / 2) * Math.PI / 180);
  // Scheinbarer Radius der Silhouetten-Kante – exakt für eine Kugel:
  // f · r / √(d² − r²), mit f = Brennenne in px
  const d = camera.position.distanceTo(mond.position);
  const fPx = (H / 2) / tanV;
  const rPx = fPx * MOND_RADIUS / Math.sqrt(Math.max(d * d - MOND_RADIUS ** 2, 1));
  // Gewünschtes Silhouetten-Zentrum in px: vom Rand aus Radius + 50 px
  const xNdc = ((MOND_INSET_PX + rPx) / W) * 2 - 1;
  const yNdc = 1 - ((MOND_INSET_PX + rPx) / H) * 2;
  // Strahl durch diesen NDC-Punkt (Kamera-Raum: Blickachse = −z) → Welt
  const dir = new THREE.Vector3(xNdc * tanV * (W / H), yNdc * tanV, -1)
    .applyQuaternion(camera.quaternion).normalize();
  mond.position.copy(camera.position).addScaledVector(dir, d);
  mond.updateMatrixWorld(true);
}
platziereMond();

// ---- Mond-Überblendung: jede gelöste Molekülart mischt assets/erde.jpg ----
// Anteil = 70 % × (gelöste Molekülarten / alle Moleküle im JSON), maximal 70 %.
// Wachsen die Moleküle im JSON, sinkt der Beitrag pro Lösung automatisch.
const MOND_BLEND_MAX = 0.7;
const mondHautTex = new THREE.TextureLoader().load('assets/erde.jpg');
mondHautTex.colorSpace = THREE.SRGBColorSpace;
let mondHaut = null;          // zweite Kugel knapp über der Mondoberfläche
let mondBlendIst = 0;         // aktuell sichtbarer Überblendungsanteil (0..0.7)
let mondBlendZiel = 0;
const geloesteMolekuele = new Set(); // Arten, die bereits vollständig gebaut wurden
let finaleAusstehend = false;       // alle Molekülarten gelöst → Abschluss-Box nach dem Mond-Flug zeigen

function sichereMondHaut() {
  if (mondHaut) return;
  mondHaut = new THREE.Mesh(
    mond.geometry,
    new THREE.MeshBasicMaterial({
      map: mondHautTex, transparent: true, opacity: 0, fog: false, depthWrite: false,
    }),
  );
  mondHaut.scale.setScalar(1.003); // knapp über der Originaloberfläche
  mond.add(mondHaut);              // erbt Rotation + Neigung des Mondes
}

function aktualisiereMondBlend() {
  const gesamt = Object.keys(molekulDaten.molekuele).length;
  mondBlendZiel = Math.min(
    MOND_BLEND_MAX,
    MOND_BLEND_MAX * (geloesteMolekuele.size / gesamt),
  );
}

// ---- Staub-Partikel (Atmosphäre) ----
// Keine Partikel vor der Setzkasten-Fläche, damit keine Sterne durch die Fächer zu leuchten scheinen.
{
  const n = 350;
  const pos = new Float32Array(n * 3);
  const rnd = mulberry32(42);
  for (let i = 0; i < n; i++) {
    const x = (rnd() - 0.5) * 40, y = rnd() * 14, z = (rnd() - 0.5) * 16 + 3;
    if (z > -0.6 && Math.abs(x) < 13 && y > 0.5 && y < 14.5) { i--; continue; }
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0x66d9ff, size: 0.06, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(pts);
}

// ---- Setzkasten: Wände (gemergt) ----
{
  const geos = [];
  const box = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); geos.push(g); };
  for (const el of ELEMENTS) {
    const x = cellX(el.col), y = cellY(el.row);
    box(CS, CS, 0.06, x, y, -D / 2 + 0.03);            // Rückwand
    box(CS, T, D, x, y + CS / 2 - T / 2, 0);           // oben
    box(CS, T, D, x, y - CS / 2 + T / 2, 0);           // unten
    box(T, CS - 2 * T, D, x - CS / 2 + T / 2, y, 0);   // links
    box(T, CS - 2 * T, D, x + CS / 2 - T / 2, y, 0);   // rechts
  }
  // Die beiden Platzhalter-Zellen (57-71 / 89-103) bekommen denselben
  // Kastenbau wie echte Elemente – sonst sieht man von hinten durch.
  for (const p of PLACEHOLDERS) {
    const x = cellX(p.col), y = cellY(p.row);
    box(CS, CS, 0.06, x, y, -D / 2 + 0.03);
    box(CS, T, D, x, y + CS / 2 - T / 2, 0);
    box(CS, T, D, x, y - CS / 2 + T / 2, 0);
    box(T, CS - 2 * T, D, x - CS / 2 + T / 2, y, 0);
    box(T, CS - 2 * T, D, x + CS / 2 - T / 2, y, 0);
  }
  const walls = new THREE.Mesh(mergeGeometries(geos), metalMat);
  kasten.add(walls);
}

// ---- Umriss der Periodensystem-Silhouette (leuchtend) ----
// Nur Kanten, keine Flächen: die Silhouette liegt doppelt als dünner Strang
// vorne und hinten auf, an den Ecken verbindet sie eine Kante along z –
// so wird die 3D-Struktur als Drahtrahmen deutlich.
{
  const geos = [];
  const TH = 0.055;
  const seg = (w, h, x, y) => {
    for (const z of [D / 2 + 0.02, -D / 2 - 0.02]) {
      const g = new THREE.BoxGeometry(w, h, TH);
      g.translate(x, y, z);
      geos.push(g);
    }
  };
  for (const key of OCCUPIED) {
    const [row, col] = key.split(',').map(Number);
    const x = cellX(col), y = cellY(row);
    if (!OCCUPIED.has(row + ',' + (col + 1))) seg(TH, PITCH + 0.06, x + PITCH / 2, y);
    if (!OCCUPIED.has(row + ',' + (col - 1))) seg(TH, PITCH + 0.06, x - PITCH / 2, y);
    if (!OCCUPIED.has((row - 1) + ',' + col)) seg(PITCH + 0.06, TH, x, y + PITCH / 2);
    if (!OCCUPIED.has((row + 1) + ',' + col)) seg(PITCH + 0.06, TH, x, y - PITCH / 2);
  }
  // Eck-Verbinder: an jeder Knickstelle der Silhouette läuft eine dünne Kante
  // von der Vorder- zur Rückseite. Ein Raster-Eckpunkt (geteilt von bis zu 4
  // Zellen) ist genau dann eine Ecke, wenn 1 oder 3 der Zellen besetzt sind
  // oder zwei diagonal gelegene (getrennte Silhouetten-Enden).
  const occ = (r, c) => OCCUPIED.has(r + ',' + c);
  for (let r = -1; r <= 9; r++) {
    for (let c = -1; c <= 17; c++) {
      const tl = occ(r, c), tr = occ(r, c + 1), bl = occ(r + 1, c), br = occ(r + 1, c + 1);
      const n = tl + tr + bl + br;
      const diagonal = (tl && br && !tr && !bl) || (tr && bl && !tl && !br);
      if (n === 1 || n === 3 || diagonal) {
        const g = new THREE.BoxGeometry(TH, TH, D + 0.09);
        g.translate(cellX(c) + PITCH / 2, cellY(r) - PITCH / 2, 0);
        geos.push(g);
      }
    }
  }
  kasten.add(new THREE.Mesh(mergeGeometries(geos), outlineMat));
}

// ---- Beschriftungen (Canvas-Texturen) ----
function makeLabelTexture(el) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 168;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(7,12,19,0.95)';
  g.fillRect(0, 0, 512, 168);
  g.strokeStyle = '#2fd6ff';
  g.lineWidth = 6;
  g.strokeRect(3, 3, 506, 162);
  g.fillStyle = '#7fd8ff';
  g.font = '700 40px system-ui, sans-serif';
  g.textAlign = 'right';
  g.fillText(String(el.z), 494, 56);
  g.textAlign = 'left';
  g.fillStyle = '#ffffff';
  g.font = '700 92px system-ui, sans-serif';
  g.fillText(el.symbol, 24, 134);
  const w = g.measureText(el.symbol).width;
  g.fillStyle = '#bfe3f5';
  g.font = '500 40px system-ui, sans-serif';
  g.fillText(el.name, 24 + w + 22, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  // Anisotropie deckeln: max. 4 – auf Mobil-GPUs ist higher Aniso teuer,
  // die Labels stehen fast frontal zur Kamera
  tex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
  return tex;
}

const labelGeo = new THREE.PlaneGeometry(0.92, 0.30);
for (const el of ELEMENTS) {
  const m = new THREE.Mesh(labelGeo, new THREE.MeshBasicMaterial({ map: makeLabelTexture(el), transparent: true }));
  m.position.set(cellX(el.col), cellY(el.row) - 0.30, D / 2 + 0.015);
  kasten.add(m);
}

// ---- Platzhalter-Panel (57-71 / 89-103) ----
function makePlaceholderTexture(p) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#dfe3e6';
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#20262c';
  g.textAlign = 'center';
  g.font = '700 44px system-ui, sans-serif';
  g.fillText(p.top, 128, 112);
  g.font = '500 36px system-ui, sans-serif';
  g.fillText(p.bottom, 128, 170);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
for (const p of PLACEHOLDERS) {
  // Karte sitzt bündig an der Rückwand des Fachs (Innenbreite CS-2T = 0.78)
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.76), new THREE.MeshBasicMaterial({ map: makePlaceholderTexture(p) }));
  m.position.set(cellX(p.col), cellY(p.row), -D / 2 + 0.065);
  kasten.add(m);
}

// ---- Gerippte Schläuche (Terraform-Zuleitung) ----
// Verbinden die beiden Platzhalter-Karten mit den unteren Reihen des Kastens:
// "57 – 71" → obere untere Reihe (La–Lu, row 8), "89 – 103" → untere Reihe
// (Ac–Lr, row 9). Jeder Schlauch kommt von der Unterkante seiner Karte,
// führt hinter den Kasten nach unten und dockt mit einem Flansch links an
// der Zielimme an (vor der Neon-Umrisslinie, auf halber Fächertiefe).
// Farbe = CPK-Farbe des Zielatoms (Lanthan bzw. Actinium).
const HOSE_R = 0.085;
const dockMat = new THREE.MeshStandardMaterial({ color: 0x9aa4ae, roughness: 0.3, metalness: 0.95 });

function makeRibbedHose(pts, farbe) {
  const hoseMat = new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.8, metalness: 0.15 });
  const ribMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(farbe).lerp(new THREE.Color(0xffffff), 0.18),
    roughness: 0.65, metalness: 0.2,
  });
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, 'centripetal');
  const group = new THREE.Group();
  group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 120, HOSE_R, 12, false), hoseMat));
  // Rippen: Ringe senkrecht zur Führungslinie, aufgehellt in der Schlauchfarbe
  const count = Math.max(2, Math.floor(curve.getLength() / 0.16));
  const ribs = new THREE.InstancedMesh(new THREE.TorusGeometry(HOSE_R + 0.03, 0.042, 8, 18), ribMat, count);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const unit = new THREE.Vector3(1, 1, 1);
  const Z = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    q.setFromUnitVectors(Z, curve.getTangentAt(t));
    m4.compose(curve.getPointAt(t), q, unit);
    ribs.setMatrixAt(i, m4);
  }
  group.add(ribs);
  // Dock-Flansch am Ende (Achse entlang der Landungsrichtung) …
  const dockP = curve.getPointAt(1);
  const dockT = curve.getTangentAt(1);
  const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.09, 20), dockMat);
  flange.position.copy(dockP).addScaledVector(dockT, -0.03);
  flange.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dockT);
  group.add(flange);
  // … und Anschlussstutzen an der Karten-Unterkante
  const startP = curve.getPointAt(0);
  const startT = curve.getTangentAt(0);
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.14, 16), dockMat);
  nozzle.position.copy(startP).addScaledVector(startT, -0.05);
  nozzle.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), startT);
  group.add(nozzle);
  kasten.add(group);
}

const DOCK_X = cellX(2) - CS / 2 + 0.05;   // leicht in die linke Wand der Zielimme
// Schlauch 1: Karte "57 – 71" (row 5) → La–Lu-Reihe (row 8), links andocken
makeRibbedHose([
  [cellX(2), cellY(5) - 0.40, -0.30],
  [cellX(2), cellY(5) - 0.78, -0.62],
  [cellX(2), cellY(7) + 0.4, -0.62],
  [cellX(2) - 0.1, cellY(8), -0.62],
  [cellX(1) - 0.05, cellY(8), -0.55],
  [cellX(1) - 0.2, cellY(8), 0.22],
  [DOCK_X, cellY(8), 0.22],
], CPK_COLORS.La);
// Schlauch 2: Karte "89 – 103" (row 6) → Ac–Lr-Reihe (row 9), weiter hinten
// und weiter links geführt, damit sich die beiden Schläuche nicht kreuzen
makeRibbedHose([
  [cellX(2) + 0.1, cellY(6) - 0.40, -0.30],
  [cellX(2) + 0.1, cellY(6) - 0.78, -0.90],
  [cellX(2) + 0.1, cellY(8) - 0.1, -0.90],
  [cellX(2), cellY(9), -0.90],
  [cellX(0) + 0.5, cellY(9), -0.85],
  [cellX(0) + 0.5, cellY(9), 0.22],
  [DOCK_X, cellY(9), 0.22],
], CPK_COLORS.Ac);

// ---- Kugeln (Pyramid-Stapel im Fach, CPK-Symbolfarbe, ohne Leuchteffekt) ----
// Jedes Fach hat 4 Kugel-Plätze; wird eine Kugel verbaut, füllt das Fach nach.
const BALL_OFFS = [
  [-0.17, -0.15, -0.13], [0.17, -0.15, -0.13], [0.0, -0.15, 0.16],
  [0.0, 0.20, 0.01],
];
const ballGeo = new THREE.SphereGeometry(BALL_R, 28, 20);
const balls = [];
const EL_BY_Z = new Map(ELEMENTS.map((e) => [e.z, e]));

const usedSlots = new Map();
for (const el of ELEMENTS) usedSlots.set(el.z, BALL_OFFS.map(() => false));
function takeSlot(z) {
  const used = usedSlots.get(z);
  for (let i = 0; i < used.length; i++) if (!used[i]) { used[i] = true; return i; }
  return 0;
}
function freeSlot(z, slot) { usedSlots.get(z)[slot] = false; }

function makeBall(el, slot) {
  const rnd = mulberry32(el.z * 7919 + slot * 104729);
  const off = BALL_OFFS[slot];
  const mat = new THREE.MeshStandardMaterial({
    color: el.color, roughness: 0.35, metalness: 0.9,
    emissive: 0x000000, emissiveIntensity: 0, envMapIntensity: 0.4,
  });
  const b = new THREE.Mesh(ballGeo, mat);
  const home = new THREE.Vector3(
    cellX(el.col) + off[0] + (rnd() - 0.5) * 0.03,
    cellY(el.row) + off[1] + (rnd() - 0.5) * 0.03,
    off[2],
  );
  b.position.copy(home);
  b.userData = { z: el.z, symbol: el.symbol, home, slot, socket: null, dragging: false, fromMolecule: false };
  kasten.add(b);
  balls.push(b);
  return b;
}

function removeBall(b) {
  kasten.remove(b);
  const i = balls.indexOf(b);
  if (i >= 0) balls.splice(i, 1);
}

for (const el of ELEMENTS) {
  for (let s = 0; s < BALL_OFFS.length; s++) {
    takeSlot(el.z);
    makeBall(el, s);
  }
}

// ---- Molekül-Gerüst (Moleküle werden beim Start aus molekuele.json geladen) ----
const molLight = new THREE.PointLight(0xff8c1a, 12, 10, 2);
let molekulDaten = null;   // Inhalt von molekuele.json
let molekId = null;        // aktuell gewähltes Molekül
let formId = null;         // aktuell gewählte Variante des Moleküls
let molecule = null;

function baueMolecule() {
  const m = molekulDaten.molekuele[molekId];
  if (!m.varianten[formId]) formId = Object.keys(m.varianten)[0];
  mondFlug = null; // neuer Flug für das neue Molekül
  if (molecule) scene.remove(molecule.group);
  molecule = buildMolecule(m.varianten[formId]);
  molecule.group.scale.setScalar(m.skala || 1.1);
  molecule.group.position.copy(MOLECULE_POS);
  molecule.group.rotation.x = 0.1;
  molecule.group.add(molLight);
  scene.add(molecule.group);
  verankereMolecule(); // Headroom-Korrektur für die neue Skelett-Größe
}

// Alle Kugeln entfernen und Fächer komplett neu füllen (bei Molekül-/Variantenwechsel)
function baueBaeckerNeu() {
  leereMagazin(); // Magazin hängt am alten Molekül -> zurücksetzen
  highlighted = null;
  hovered = null;
  tweens.length = 0;
  for (const b of [...balls]) removeBall(b);
  usedSlots.clear();
  for (const el of ELEMENTS) {
    usedSlots.set(el.z, BALL_OFFS.map(() => false));
    for (let s = 0; s < BALL_OFFS.length; s++) makeBall(el, takeSlot(el.z));
  }
}

// Molekül-/Varianten-Dropdowns aus den geladenen Daten befüllen (neue Moleküle erscheinen automatisch).
// Reihenfolge im Molekül-Dropdown: nach Größe (Atomzahl) aufsteigend – kleinster
// Anfang (O₂) bis größtes Ende (C₆H₁₂O₆); bei gleicher Atomzahl bleibt die
// JSON-Reihenfolge erhalten (stabiles Sort).
function befuelleDropdowns() {
  const molSel = document.getElementById('molekSel');
  molSel.innerHTML = '';
  const atomzahl = (m) => Math.max(...Object.values(m.varianten).map((v) => v.atome.length));
  const eintraege = Object.entries(molekulDaten.molekuele)
    .sort(([, a], [, b]) => atomzahl(a) - atomzahl(b));
  for (const [id, m] of eintraege) {
    const o = document.createElement('option');
    o.value = id;
    o.textContent = m.name; // nur der Name, Formel bleibt in den Daten
    molSel.appendChild(o);
  }
  molSel.value = molekId;
  setzeVariantenDropdown();
}

function setzeVariantenDropdown() {
  const m = molekulDaten.molekuele[molekId];
  const formSel = document.getElementById('formSel');
  formSel.innerHTML = '';
  for (const [id, v] of Object.entries(m.varianten)) {
    const o = document.createElement('option');
    o.value = id;
    o.textContent = v.name;
    formSel.appendChild(o);
  }
  formSel.value = formId;
  // Variante nur zeigen, wenn es mehrere gibt (Label + Spaltenbreite anpassen)
  const viele = Object.keys(m.varianten).length > 1;
  formSel.closest('label').style.display = viele ? '' : 'none';
  formSel.closest('.ui-grid').style.gridTemplateColumns = viele ? '' : '1fr';
}

function wechsleMolekül(id) {
  molekId = id;
  formId = null;
  baueMolecule();
  setzeVariantenDropdown();
  baueBaeckerNeu();
  updateCounter();
}

function wechsleVariante(id) {
  formId = id;
  baueMolecule();
  baueBaeckerNeu();
  updateCounter();
}

document.getElementById('molekSel').addEventListener('change', (e) => wechsleMolekül(e.target.value));
document.getElementById('formSel').addEventListener('change', (e) => wechsleVariante(e.target.value));

// ---- Post-Processing (Bloom für Futuristik-Glow) ----
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.28, 0.35, 1.15);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// ---- Interaktion: Fach anklicken = Magazin laden, Socket anklicken = Atom setzen ----
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let hovered = null;
let highlighted = null;
let magazin = null;      // { z, symbol, count } – wird per Fach-Klick geladen
let erfolgGezeigt = false; // Erfolgsmeldung nur einmal pro vollständigem Molekül
let downAt = null;       // Klick von Orbit-Rotationen unterscheiden

// ---- Touch-Gesten (iPad & Co.): Kamera-Zwei-Finger-Gesten von Klicks trennen ----
// Sobald ein zweiter Finger den Bildschirm berührt, ist die Geste ein
// Kamera-Kommando (Pan/Pinch) und darf NIEMALS als Klick auf ein Fach oder
// einen Platzhalter gewertet werden. Nach Ende einer Zwei-Finger-Geste folgt
// eine kurze Sperrfrist gegen „versehentliche" Klicks.
const TOUCH_GESTEN_SPRE = 300; // ms Sperre nach Zwei-Finger-Geste
const aktiveTouchZeiger = new Set();
let touchGesteAktiv = false;
let touchSperreBis = 0;

// Zwei-Finger-Geste auf Touchgeräten (iPad & Co.): OrbitControls macht aus
// zwei Fingern automatisch Pan/Pinch. Fürs Spiel gilt: sobald ein zweiter
// Finger den Bildschirm berührt, wird die Geste als Kamera-Kommando markiert
// (das erste pointerdown wird verworfen) und nach Ende der Geste folgt eine
// kurze Sperrfrist gegen versehentliche Klicks.
function touchDown(e) {
  if (e.pointerType !== 'touch') return false;
  if (!e.isPrimary) return true; // Zweiter Finger: OrbitControls übernimmt
  if (Date.now() < touchSperreBis) return true;
  aktiveTouchZeiger.clear();
  aktiveTouchZeiger.add(e.pointerId);
  touchGesteAktiv = false;
  return false;
}
function touchMove(e) {
  if (e.pointerType !== 'touch') return;
  if (aktiveTouchZeiger.has(e.pointerId)) return;
  if (aktiveTouchZeiger.size === 0) return;
  if (aktiveTouchZeiger.size === 1) {
    aktiveTouchZeiger.add(e.pointerId); // Zweiter Finger gesetzt → Gesten-Modus
    touchGesteAktiv = true;
    downAt = null; // laufenden Fach-Klick verwerfen
  }
}
function touchUp(e) {
  if (e.pointerType !== 'touch') return;
  aktiveTouchZeiger.delete(e.pointerId);
  if (touchGesteAktiv && aktiveTouchZeiger.size === 0) {
    touchGesteAktiv = false;
    touchSperreBis = Date.now() + TOUCH_GESTEN_SPRE; // Klick-Sperre nach Gesten
  }
}

const tweens = [];
function tweenPos(obj, to, dur, onDone) {
  tweens.push({ obj, from: obj.position.clone(), to: to.clone(), t: 0, dur, onDone });
}
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// ---- Mond-Flug: nach der Erfolgsmeldung wandert das Molekül zum Mond ----
// Phasen: 'warten' (kurze Pause mit Erfolgsmeldung) → 'flug' (Bézier-Kurve
// zum Mond, dabei Umskalierung) → 'gedockt' (kurze Pause vor dem Mond)
// → 'flux' (löst sich auf: Atome treiben auseinander, Gerüst blendet aus)
// → 'fort' (unsichtbar; Reset/Molekülwechsel stellt alles wieder her)
let mondFlug = null;

// Im Mond-Entfernt ist das Szenennebel (FogExp2) tödlich – beim Flug
// abschalten und beim Abbrechen wieder anstellen
function molekuelFog(aktiv) {
  molecule.group.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) { m.fog = aktiv; m.needsUpdate = true; }
  });
}

function starteMondFlug() {
  const start = molecule.group.position.clone();
  // Dock-Position: frei vor dem Mond (blickseitig), damit es gut sichtbar ist
  const richtung = camera.position.clone().sub(mond.position).normalize();
  const ziel = mond.position.clone().addScaledVector(richtung, 13.5);
  // Kontrollpunkt: Mitte, leicht zum Betrachter und nach oben gebogen
  const ctrl = start.clone().lerp(ziel, 0.5).add(new THREE.Vector3(0, 6, 16));
  molekuelFog(false);
  // Zielgröße normieren: Souvenir soll vor dem Mond (r = 9) immer ähnlich
  // groß wirken – egal ob Wasser (3 Atome) oder Zucker (24 Atome)
  const sphere = new THREE.Box3().setFromObject(molecule.group).getBoundingSphere(new THREE.Sphere());
  const lokalR = sphere.radius / molecule.group.scale.x;
  const zielSkala = THREE.MathUtils.clamp(5.5 / lokalR, 0.35, 3.5);
  mondFlug = {
    phase: 'flug', t: 0, dauer: 4.5,
    start, ctrl, ziel,
    skala: molecule.group.scale.x, zielSkala,
  };
  document.getElementById('erfolg').hidden = true; // Overlay weicht dem Flug
}

function stoppeMondFlug() {
  if (!mondFlug || !molecule) { mondFlug = null; return; }
  const skala = mondFlug.skala || molecule.group.scale.x;
  mondFlug = null;
  molekuelFog(true);
  stelleAufloesungZurueck();
  molecule.group.visible = true;
  molecule.group.position.copy(MOLECULE_POS);
  molecule.group.scale.setScalar(skala);
}

// ---- Auflösung: nach dem Docken löst sich das Molekül vor dem Mond auf ----
// Die Element-Materialien sind mit den Kasten-Kugeln geteilt und dürfen
// nicht direkt ausgeblendet werden – deshalb werden sie für die Auflösung
// pro Mesh geklont und danach wieder zurückgebaut.
function flussMaterialien(aktiv) {
  molecule.group.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    if (aktiv) {
      if (o.userData.matOrig) return; // bereits geklont
      const orig = Array.isArray(o.material) ? o.material : [o.material];
      o.userData.matOrig = o.material;
      const klone = orig.map((m) => { const k = m.clone(); k.transparent = true; return k; });
      o.material = Array.isArray(o.material) ? klone : klone[0];
    } else if (o.userData.matOrig) {
      const klone = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of klone) m.dispose();
      o.material = o.userData.matOrig;
      delete o.userData.matOrig;
    }
  });
}

function starteAufloesung() {
  flussMaterialien(true);
  molecule.group.traverse((o) => {
    if (!o.isMesh || !o.userData.socket) return; // nur gefüllte Atome treiben auseinander
    o.userData.flussOrig = o.position.clone();
    o.userData.flussDir = new THREE.Vector3(
      Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
  });
  mondFlug = { phase: 'flux', t: 0, dauer: 2.2, skala: mondFlug.skala };
}

function wendeAufloesungAn(k) {
  molecule.group.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) m.opacity = 1 - k;
    if (o.userData.flussOrig) {
      o.position.copy(o.userData.flussOrig).addScaledVector(o.userData.flussDir, 2.5 * k);
    }
  });
}

function stelleAufloesungZurueck() {
  flussMaterialien(false);
  molecule.group.traverse((o) => {
    if (!o.userData.flussOrig) return;
    o.position.copy(o.userData.flussOrig);
    delete o.userData.flussOrig;
    delete o.userData.flussDir;
  });
}

function beendeAufloesung() {
  stelleAufloesungZurueck();
  molecule.group.visible = false; // Restlos verschwunden
  mondFlug = { phase: 'fort', skala: mondFlug.skala };
  // Alle Molekülarten geschafft: Abschluss-Box einblenden (nur einmal)
  if (finaleAusstehend && !localStorage.getItem('finaleGesehen')) {
    finaleAusstehend = false;
    localStorage.setItem('finaleGesehen', '1');
    document.getElementById('fertig').hidden = false;
  }
}

function setPointer(e) {
  const r = renderer.domElement.getBoundingClientRect();
  pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
}

function pickBall() {
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(balls, false)[0];
  return hit ? hit.object : null;
}

function detach(b) {
  const node = b.userData.socket;
  if (!node) return;
  node.filledBy = null;
  molecule.setFilled(node, false);
  b.userData.socket = null;
  b.userData.fromMolecule = true;
  kasten.attach(b); // Weltposition bleibt erhalten, Heimkehr-Tween zielt auf Kasten-lokal
  updateCounter();
}

// Freier Socket in Zeiger-Nähe (Screen-Space); optional auf ein Element begrenzt
function findSocketAtPointer(sym) {
  if (!molecule) return null;
  let best = null, bestD = 0.07;
  const v = new THREE.Vector3();
  for (const node of molecule.sockets) {
    // filledBy: belegt; reserved: ein Atom ist schon auf dem Weg dorthin
    if (node.filledBy || node.reserved) continue;
    if (sym && node.element !== sym) continue;
    v.copy(node.localPos);
    molecule.group.localToWorld(v);
    v.project(camera);
    const d = Math.hypot(v.x - pointer.x, v.y - pointer.y);
    if (d < bestD) { bestD = d; best = node; }
  }
  return best;
}

// Liegt der Zeiger direkt auf einem freien Platzhalter-Ring (echte Mesh-
// Intersection, nicht nur Nähe)? Das Molekülgerüst überlappt die Kasten-
// Reihen – der großzügige Socket-Radius von findSocketAtPointer darf
// Fach-Klicks dabei nicht verschlucken: wird tatsächlich ein Ring getroffen,
// gehört der Klick dem Socket, sonst (nur Nähe) einer eventuellen Kugel.
function ringUnterZeiger() {
  if (!molecule) return false;
  raycaster.setFromCamera(pointer, camera);
  const rings = [];
  for (const n of molecule.sockets) {
    if (n.ring && !n.filledBy && !n.reserved) rings.push(n.ring);
  }
  return raycaster.intersectObjects(rings, false).length > 0;
}

function setHighlight(node) {
  if (highlighted === node) return;
  if (highlighted) molecule.setHighlight(highlighted, false);
  highlighted = node;
  if (highlighted) molecule.setHighlight(highlighted, true);
}

// ---- Magazin: Chip links oben + Symbol-Badge am Cursor ----
const magEl = document.getElementById('magazin');
const magSymEl = document.getElementById('magSym');
const magTextEl = document.getElementById('magText');
const cursorBadgeEl = document.getElementById('cursorBadge');

// Auf dunklen Elementfarben (C, N, S, Fe …) wäre die dunkle Standardschrift
// unlesbar – dort wechselt sie zu Weiß. Schwelle nach Helligkeitsempfinden.
function suitableTextColor(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const helligkeit = 0.299 * r + 0.587 * g + 0.114 * b; // ITU-R BT.601
  return helligkeit < 140 ? '#ffffff' : '#06121a';
}

function aktualisiereMagazinUI() {
  if (!magazin) {
    magEl.hidden = true;
    cursorBadgeEl.hidden = true;
    document.body.classList.remove('magazinAktiv');
    return;
  }
  const el = EL_BY_Z.get(magazin.z);
  const hex = `#${el.color.toString(16).padStart(6, '0')}`;
  const schrift = suitableTextColor(hex);
  magEl.hidden = false;
  magSymEl.textContent = magazin.symbol;
  magSymEl.style.background = hex;
  magSymEl.style.color = schrift;
  magTextEl.innerHTML = `${el.name} <b>×${magazin.count}</b>`;
  cursorBadgeEl.hidden = false;
  cursorBadgeEl.textContent = magazin.symbol;
  cursorBadgeEl.style.background = hex;
  cursorBadgeEl.style.color = schrift;
  document.body.classList.add('magazinAktiv');
}

function ladeMagazin(z, symbol) {
  if (magazin) molecule.setElementTargets(magazin.symbol, false);
  // So viel Atome wie noch frei: ein Klick auf ein Fach lädt den ganzen Bedarf.
  // Auch fertig belegte Elemente dürfen regulär gewählt werden (×0) – der
  // Spieler merkt sich selbst, was das Molekül noch braucht.
  const count = molecule.sockets.filter(
    (s) => !s.filledBy && !s.reserved && s.element === symbol).length;
  magazin = { z, symbol, count };
  if (count > 0) molecule.setElementTargets(symbol, true);
  aktualisiereMagazinUI();
}

function leereMagazin() {
  if (magazin && molecule) molecule.setElementTargets(magazin.symbol, false);
  magazin = null;
  aktualisiereMagazinUI();
}

// Ein Atom aus dem Magazin fliegt aus dem Fach zum geklickten Socket
function setzeAtom(node) {
  if (node.filledBy || node.reserved) return;
  node.reserved = true; // Socket blockieren: kein zweites Atom darf ihn anpeilen
  let b = balls.find((x) => !x.userData.socket && !x.userData.inFlight && x.userData.z === magazin.z);
  let neu = false;
  if (!b) {
    // Alle Fach-Kugeln sind gerade in der Luft: Ersatzkugel starten
    // (wird nicht aus einem Slot entfernt, also auch nicht nachgefüllt)
    b = makeBall(EL_BY_Z.get(magazin.z), 0);
    neu = true;
  }
  b.userData.inFlight = true;
  b.userData.fromMolecule = false;
  molecule.group.attach(b);
  tweenPos(b, node.localPos, 0.35, () => {
    b.userData.inFlight = false;
    node.reserved = false;
    node.filledBy = b;
    b.userData.socket = node;
    molecule.setFilled(node, true);
    if (!neu) {
      // Fach wieder auffüllen: alten Platz freigeben, neue Kugel an freier Slot
      freeSlot(b.userData.z, b.userData.slot);
      makeBall(EL_BY_Z.get(b.userData.z), takeSlot(b.userData.z));
    }
    updateCounter();
  });
  magazin.count--;
  if (magazin.count <= 0) leereMagazin();
  else aktualisiereMagazinUI();
}

// Falsche Zuordnung: das Atom fliegt an den fremden Ring, blitzt rot auf
// und wird anschließend wieder entfernt (das Magazin bleibt geladen)
function falscheZuordnung(node) {
  if (node.filledBy || node.reserved) return;
  node.reserved = true;
  let b = balls.find((x) => !x.userData.socket && !x.userData.inFlight && x.userData.z === magazin.z);
  let neu = false;
  if (!b) {
    b = makeBall(EL_BY_Z.get(magazin.z), 0);
    neu = true;
  }
  b.userData.inFlight = true;
  molecule.group.attach(b);
  tweenPos(b, node.localPos, 0.35, () => {
    // inFlight bleibt bis zur vollständigen Entfernung gesetzt: Während
    // Aufblitzen und Rückflug ist die Kugel "besetzt" und darf nicht noch
    // einmal von einer weiteren (falschen) Zuordnung mitgenommen werden –
    // sonst würde sie mitten im Flug zurück in den Kasten gezerrt.
    flashKugel(b, () => {
      if (!balls.includes(b)) return; // Kugel schon entfernt (z. B. Molekülwechsel)
      node.reserved = false;
      kasten.attach(b); // zurück in Kasten-Koordinaten, Heim-Tween zielt auf home
      tweenPos(b, b.userData.home, 0.5, () => {
        removeBall(b);
        if (!neu) {
          // Fach wieder vollständig auffüllen
          freeSlot(b.userData.z, b.userData.slot);
          makeBall(EL_BY_Z.get(b.userData.z), takeSlot(b.userData.z));
        }
      });
    });
  });
}

// Rotes Aufblitzen der Kugel (Material ist pro Kugel, hier ungefährlich)
function flashKugel(b, done) {
  const mat = b.material;
  mat.emissive.set(0xff2222);
  let n = 0;
  const blink = () => {
    mat.emissiveIntensity = n % 2 === 0 ? 1.8 : 0;
    n++;
    if (n < 6) setTimeout(blink, 110);
    else {
      mat.emissive.set(0x000000);
      mat.emissiveIntensity = 0;
      done();
    }
  };
  blink();
}

renderer.domElement.addEventListener('pointermove', (e) => {
  setPointer(e);
  touchMove(e); // Zwei-Finger-Geste erkennen → laufenden Klick verwerfen
  if (magazin) {
    cursorBadgeEl.style.left = `${e.clientX}px`;
    cursorBadgeEl.style.top = `${e.clientY}px`;
  }
  // Gleiche Vorrang-Regel wie beim Klick: Fach-Kugel am Zeiger hat Vorrang
  // vor einem nur in der Nähe liegenden Socket (Ring-Treffer gewinnt)
  const b0 = pickBall();
  let node = magazin ? findSocketAtPointer(magazin.symbol) : null;
  if (node && b0 && !ringUnterZeiger()) node = null;
  if (node !== highlighted) setHighlight(node);
  const b = node ? null : b0;
  if (b !== hovered) {
    if (hovered) hovered.scale.setScalar(1);
    hovered = b;
    if (hovered) hovered.scale.setScalar(1.1);
  }
  if (!document.body.classList.contains('magazinAktiv')) {
    renderer.domElement.style.cursor = (node || hovered) ? 'pointer' : 'default';
  }
});

renderer.domElement.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  if (touchDown(e)) return; // Sperre nach Zwei-Finger-Geste aktiv → kein Klick
  downAt = { x: e.clientX, y: e.clientY };
});

renderer.domElement.addEventListener('pointerup', (e) => {
  touchUp(e); // Zwei-Finger-Geste beendet → kurze Klick-Sperre setzen
  if (e.button !== 0 || !downAt || !molecule) { downAt = null; return; }
  const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
  downAt = null;
  if (moved > 6) return; // Orbit-Rotation, kein Klick
  setPointer(e);
  // Was tatsächlich unter dem Zeiger liegt, entscheidet: Eine Fach-Kugel am
  // Zeiger hat Vorrang, auch wenn ein freier Socket in der Nähe liegt – das
  // Molekülgerüst überlappt die Kasten-Reihen und der großzügige Socket-
  // Radius würde sonst Fach-Klicks als (falsche) Sockettreffer verschlucken.
  // Nur bei direktem Ring-Treffer gewinnt der Socket.
  const b = pickBall();
  let node = magazin ? findSocketAtPointer(null) : null;
  if (node && b && !ringUnterZeiger()) node = null;
  // 1) Freien Socket anklicken -> Atom aus dem Magazin setzen;
  //    fremdes Element: Aufblitzen + Entfernen (falsche Zuordnung erlaubt,
  //    auch wenn das Magazin ×0 ist – die Auswahl muss jederzeit möglich sein)
  if (node && magazin) {
    if (node.element === magazin.symbol) {
      if (magazin.count > 0) setzeAtom(node); // richtig: nur bei vorhandenem Bedarf
    } else {
      falscheZuordnung(node);
    }
    return;
  }
  // 2) Kugel anklicken: angeheftet = lösen, im Fach = Magazin laden
  if (!b) return;
  if (b.userData.socket) {
    detach(b);
    tweenPos(b, b.userData.home, 0.55, () => removeBall(b));
    return;
  }
  ladeMagazin(b.userData.z, b.userData.symbol);
});

// ---- UI ----
const counterEl = document.getElementById('counter');
function updateCounter() {
  if (!molecule) return;
  const filled = molecule.sockets.filter((s) => s.filledBy).length;
  counterEl.textContent = `${filled} / ${molecule.sockets.length}`;
}

// Minimieren-Schalter: Panel auf die Kopfzeile schrumpfen / wieder ausklappen
const minBtn = document.getElementById('minBtn');
minBtn.addEventListener('click', () => {
  const minimiert = document.getElementById('ui').classList.toggle('minimiert');
  minBtn.textContent = minimiert ? '+' : '–';
  minBtn.title = minimiert ? 'Maximieren' : 'Minimieren';
});

// Missions-Box: beim allerersten Start zeigen, danach nur über den Link
const missionBox = document.getElementById('mission');
if (!localStorage.getItem('missionGesehen')) missionBox.hidden = false;
document.getElementById('missionBtn').addEventListener('click', () => {
  missionBox.hidden = true;
  localStorage.setItem('missionGesehen', '1');
});
document.getElementById('missionLink').addEventListener('click', (e) => {
  e.preventDefault();
  missionBox.hidden = false;
});
// Abschluss-Box: Button schließt sie (Endstatus ist in localStorage gemerkt)
document.getElementById('fertigBtn').addEventListener('click', () => {
  document.getElementById('fertig').hidden = true;
});

document.getElementById('resetBtn').addEventListener('click', () => {
  if (!molecule) return;
  leereMagazin();
  stoppeMondFlug(); // ggf. Flug abbrechen: Molekül zurück an seinen Platz
  erfolgGezeigt = false;
  document.getElementById('erfolg').hidden = true;
  // Mond-Überblendung komplett zurücksetzen: alle Arten zählen wieder als
  // ungelöst, die Haut fährt weich auf opacity 0; der Abschluss-Zyklus
  // (Abschluss-Box nach allen Lösungen) beginnt von vorn
  geloesteMolekuele.clear();
  finaleAusstehend = false;
  localStorage.removeItem('finaleGesehen');
  aktualisiereMondBlend();
  for (const node of molecule.sockets) {
    node.reserved = false;
    const b = node.filledBy;
    if (!b) continue;
    detach(b);
    tweenPos(b, b.userData.home, 0.55, () => removeBall(b));
  }
});

// ---- Adaptive Performance-Regelung (Fallback für schwache Geräte) ----
// MOBILE_TIER ist eine statische Startschätzung; diese Regelung korrigiert
// sie zur Laufzeit, wenn die gemessene Bildrate wegkippt (thermisches
// Throttling, schwache GPU, alter Browser):
//   Stufe 0: Basis-Konfiguration (60 fps)
//   Stufe 1: Pixel-Ratio eine Kappe runter – hält volle Frame-Rate und
//            damit Input-Frische beim Atome-Ziehen (Füllrate ist auf
//            Mobil-GPUs der dominante Kostenblock)
//   Stufe 2: Pixel-Ratio minimal + exaktes 30-FPS-Pacing (jeden zweiten
//            Vsync rendern). Alle Animationen sind dt-basiert, die Welt
//            bleibt zeitlich identisch – nur gröber gesampelt; für die
//            langsamen Ambient-Bewegungen (Himmel 0,5°/s, Mond 0,6°/s) ist
//            30 vs. 60 fps nicht unterscheidbar.
// Rückbau mit Hysterese: erst > 55 fps über 5 s durchgehend → eine Stufe
// zurück (nach jeder Stufenänderung 3 s Mess-Pause), damit nicht um die
// Schwelle herum geflackert wird. Abschaltbar: ?adaptive=0
const adaptiveAn = new URLSearchParams(location.search).get('adaptive') !== '0';
const PR_KAPPEN = MOBILE_TIER ? [1.5, 1.25, 1.0] : [2, 1.5, 1.0];
let perfStufe = 0;
let pacing30 = false;
let letzteFps = 60;

function wendePerfStufeAn() {
  const cap = PR_KAPPEN[Math.min(perfStufe, PR_KAPPEN.length - 1)];
  const pr = Math.min(window.devicePixelRatio, cap);
  renderer.setPixelRatio(pr);          // resizep den Zeichen-Buffer (ohne CSS)
  composer.setPixelRatio(pr);          // Render-Targets + Bloom-Pass mitziehen
  pacing30 = perfStufe >= 2;
}

let fpsFrames = 0;
let fpsMessStart = performance.now();
let niedrigSek = 0, hochSek = 0, cooldownBis = 0;
function perfRegler(jetzt) {
  if (!adaptiveAn) return;
  fpsFrames++;
  const dauer = jetzt - fpsMessStart;
  if (dauer < 1000) return;
  // FPS = mittlere rAF-Rate (Vsync-Takt). Auch im Pacing-Modus zeigt sie,
  // ob die Last noch in den Takt passt: renders, die länger als ein Frame
  // dauern, verschieben die nachfolgenden rAF-Intervalle messbar
  letzteFps = Math.round((fpsFrames * 1000) / dauer);
  fpsFrames = 0;
  fpsMessStart = jetzt;
  if (jetzt < cooldownBis) { niedrigSek = hochSek = 0; return; }
  if (letzteFps < 45) { niedrigSek++; hochSek = 0; }
  else if (letzteFps > 55) { hochSek++; niedrigSek = 0; }
  else { niedrigSek = hochSek = 0; } // zone dazwischen: keine Wirkung
  if (niedrigSek >= 2 && perfStufe < PR_KAPPEN.length - 1) {
    perfStufe++; wendePerfStufeAn();
    niedrigSek = hochSek = 0; cooldownBis = jetzt + 3000;
  } else if (hochSek >= 5 && perfStufe > 0) {
    perfStufe--; wendePerfStufeAn();
    niedrigSek = hochSek = 0; cooldownBis = jetzt + 3000;
  }
}

// ---- Loop ----
const clock = new THREE.Clock();
let frameNr = 0;
let rendersGesamt = 0;
function tick() {
  requestAnimationFrame(tick);
  const dt = Math.min(clock.getDelta(), 0.1);
  const t = clock.elapsedTime;

  // Hintergrund-Kugel dreht sich: volle Umdrehung in 12 Minuten – um die
  // 30°-gekippte Achse (SKY_ACHSE) statt um die Lotrechte
  sky.rotateOnAxis(SKY_ACHSE, SKY_SPIN * dt);
  // Mond rotiert langsam mit (eigene Achse, 10 Minuten pro Umdrehung)
  mond.rotation.y += MOON_SPIN * dt;

  // Mond-Überblendung weich zum Zielanteil nachziehen (ca. 5 s bis Vollständigkeit)
  if (mondHaut && mondBlendIst !== mondBlendZiel) {
    const schritt = (MOND_BLEND_MAX / 5) * dt;
    mondBlendIst += THREE.MathUtils.clamp(mondBlendZiel - mondBlendIst, -schritt, schritt);
    mondHaut.material.opacity = mondBlendIst;
  }

  // Molekül schwebt und rotiert – oder fliegt nach der Erfolgsmeldung zum Mond
  if (molecule) {
    molecule.group.rotation.y += dt * 0.22;
    if (mondFlug && mondFlug.phase === 'flug') {
      mondFlug.t += dt;
      const k = ease(Math.min(1, mondFlug.t / mondFlug.dauer));
      // Quadratische Bézier-Kurve: start → ctrl → ziel
      const a = mondFlug.start.clone().lerp(mondFlug.ctrl, k);
      const b = mondFlug.ctrl.clone().lerp(mondFlug.ziel, k);
      molecule.group.position.copy(a.lerp(b, k));
      molecule.group.scale.setScalar(
        THREE.MathUtils.lerp(mondFlug.skala, mondFlug.zielSkala, k)); // auf Souvenir-Größe
      if (mondFlug.t >= mondFlug.dauer) mondFlug = { phase: 'gedockt', rest: 2.5, skala: mondFlug.skala };
    } else if (mondFlug && mondFlug.phase === 'warten') {
      mondFlug.rest -= dt;
      if (mondFlug.rest <= 0) starteMondFlug();
      else molecule.group.position.y = MOLECULE_POS.y + Math.sin(t * 0.7) * 0.12;
    } else if (mondFlug && mondFlug.phase === 'gedockt') {
      // kurze Pause vor dem Mond, dann Auflösung starten
      mondFlug.rest -= dt;
      if (mondFlug.rest <= 0) starteAufloesung();
    } else if (mondFlug && mondFlug.phase === 'flux') {
      mondFlug.t += dt;
      const k = Math.min(1, mondFlug.t / mondFlug.dauer);
      wendeAufloesungAn(k);
      if (k >= 1) beendeAufloesung();
    } else if (!mondFlug) {
      molecule.group.position.y = MOLECULE_POS.y + Math.sin(t * 0.7) * 0.12;
    }
    // 'fort': unsichtbar am Mond – RESET oder Molekülwechsel stellt wieder her
  }

  // Erfolgsmeldung, sobald alle Sockets gefüllt sind
  if (molecule && molecule.sockets.length > 0 && molecule.sockets.every((n) => n.filledBy)) {
    if (!erfolgGezeigt) {
      erfolgGezeigt = true;
      document.getElementById('erfolg').hidden = false;
      mondFlug = { phase: 'warten', rest: 1.6 }; // nach kurzer Pause: Flug zum Mond
      // Jede Molekülart nur einmal zählen: Mond-Überblendung wächst
      if (!geloesteMolekuele.has(molekId)) {
        geloesteMolekuele.add(molekId);
        sichereMondHaut();
        aktualisiereMondBlend();
        // Sind alle Molekülarten des JSON gelöst, folgt nach dem Mond-Flug
        // die Abschluss-Box (einmalig, wie die Missions-Box)
        if (geloesteMolekuele.size === Object.keys(molekulDaten.molekuele).length) {
          finaleAusstehend = true;
        }
      }
    }
  } else if (erfolgGezeigt) {
    // Ein Atom wurde wieder gelöst: Flug abbrechen und alles zurücksetzen
    erfolgGezeigt = false;
    document.getElementById('erfolg').hidden = true;
    if (mondFlug) stoppeMondFlug();
  }

  // Tweens
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i];
    tw.t += dt;
    const k = ease(Math.min(1, tw.t / tw.dur));
    tw.obj.position.lerpVectors(tw.from, tw.to, k);
    if (tw.t >= tw.dur) { tweens.splice(i, 1); if (tw.onDone) tw.onDone(); }
  }

  controls.update();
  // 30-FPS-Pacing (Stufe 2): exakt jeden zweiten Vsync rendern – Updates
  // laufen weiterhin in jedem rAF (billig, dt-basiert), nur die teure
  // Composer-Renderung wird halbiert
  frameNr++;
  if (!pacing30 || frameNr % 2 === 0) { composer.render(); rendersGesamt++; }
  perfRegler(performance.now());
}
tick();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
  if (!benutzerInteragiert) passeKameraEin(); // Ausgangszoom bleibt bildfüllend
  platziereMond(); // Mond-Randabstand pixelgenau halten
});

// ---- Aufbau: Moleküldaten laden, erst dann wird das Gerüst gebaut ----
// molekuele.json ist die einzige Quelle für Moleküle; neue Einträge erscheinen
// automatisch in der Dropdownliste.
(async function init() {
  const res = await fetch('molekuele.json');
  molekulDaten = await res.json();
  molekId = Object.keys(molekulDaten.molekuele)[0];
  baueMolecule();
  befuelleDropdowns();
  updateCounter();
})();

// Debug-/Test-Handle (für automatisierte Checks)
window.__mk = {
  scene, camera, renderer, balls, controls, sky, SKY_ACHSE,
  get molecule() { return molecule; },
  get magazin() { return magazin; },
  perf: {
    get stufe() { return perfStufe; },
    get pacing30() { return pacing30; },
    get fps() { return letzteFps; },
    get pixelRatio() { return renderer.getPixelRatio(); },
    get adaptiveAn() { return adaptiveAn; },
    get renders() { return rendersGesamt; },
  },
  screenPos(obj) {
    const v = new THREE.Vector3();
    obj.getWorldPosition(v);
    v.project(camera);
    const r = renderer.domElement.getBoundingClientRect();
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
  },
};