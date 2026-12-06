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
import { ELEMENTS, PLACEHOLDERS, OCCUPIED } from './elements.js';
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
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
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

// ---- Ausgangszoom: Setzkasten füllt das Bildschirmformat ----
// Distanz wird aus dem Fenster-Seitenverhältnis berechnet, damit der Kasten
// (Breite 18 Zellen × KASTEN_SCALE) die Bildbreite füllt. Bis der Nutzer
// selbst zoomt/rotiert, wird bei Fensteränderungen neu eingerahmt.
const CASE_HALF_W = (8.5 + 0.5 + 0.4) * KASTEN_SCALE;             // inkl. Umriss + Puffer
const CASE_MID_Y = ((cellY(0) + CS / 2) + (cellY(8) - CS / 2)) / 2 * KASTEN_SCALE;
const CASE_HALF_H = ((cellY(0) + CS / 2) - (cellY(8) - CS / 2)) / 2 * KASTEN_SCALE + 0.7;
let benutzerInteragiert = false;
controls.addEventListener('start', () => { benutzerInteragiert = true; });

function passeKameraEin() {
  const aspect = window.innerWidth / window.innerHeight;
  const tanV = Math.tan((camera.fov / 2) * Math.PI / 180);
  const dH = CASE_HALF_W / (tanV * aspect);   // Breite füllen
  const dV = CASE_HALF_H / tanV;              // Höhe sicherstellen
  const dist = Math.max(dH, dV) * 1.1;        // kleiner Rand
  camera.position.set(0, CASE_MID_Y + 0.5, dist);
  controls.target.set(0, CASE_MID_Y, 0);
  controls.update();
}
passeKameraEin();

// ---- Info-Panel mittig in die dreizeilige Vertiefung des Setzkastens ----
// Freie Zone der Silhouette: Spalten 2–12 in Zeile 0–2; die Panel-Mitte
// wird auf diesen Weltpunkt projiziert (CSS: translate(-50%, -50%)).
const uiEl = document.getElementById('ui');
function verankereUI() {
  const v = new THREE.Vector3(
    ((cellX(2) + cellX(12)) / 2) * KASTEN_SCALE,
    ((cellY(0) + PITCH / 2) + (cellY(2) - PITCH / 2)) / 2 * KASTEN_SCALE,
    0,
  );
  camera.updateMatrixWorld();
  v.project(camera);
  const r = renderer.domElement.getBoundingClientRect();
  uiEl.style.left = `${r.left + ((v.x + 1) / 2) * r.width}px`;
  uiEl.style.top = `${r.top + ((1 - v.y) / 2) * r.height}px`;
}
verankereUI();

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

// ---- Nebel-Hintergrund: Equirect-Textur (assets/nebel.webp) auf einer Kugel ----
// Wie im Drohne-Projekt: Textur auf einer großen Kugel (von innen sichtbar),
// die sich mit 1 Umdrehung pro 12 Minuten (= 0.5°/s) um die Kugelachse dreht.
const SKY_SPIN = (Math.PI * 2) / (12 * 60); // rad pro Sekunde
const skyTex = new THREE.TextureLoader().load('assets/nebel.webp');
skyTex.colorSpace = THREE.SRGBColorSpace;
skyTex.wrapS = THREE.RepeatWrapping;
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(180, 64, 40),
  // fog:false, damit der Nebel nicht im Szenennebel untergeht
  new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, depthWrite: false, fog: false }),
);
sky.renderOrder = -1; // zuerst zeichnen, danach decken alle Objekte korrekt ab
scene.add(sky);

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
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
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
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.92), new THREE.MeshBasicMaterial({ map: makePlaceholderTexture(p) }));
  m.position.set(cellX(p.col), cellY(p.row), -0.1);
  kasten.add(m);
}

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
  if (molecule) scene.remove(molecule.group);
  molecule = buildMolecule(m.varianten[formId]);
  molecule.group.scale.setScalar(m.skala || 1.1);
  molecule.group.position.copy(MOLECULE_POS);
  molecule.group.rotation.x = 0.1;
  molecule.group.add(molLight);
  scene.add(molecule.group);
}

// Alle Kugeln entfernen und Fächer komplett neu füllen (bei Molekül-/Variantenwechsel)
function baueBaeckerNeu() {
  dragged = null;
  highlighted = null;
  hovered = null;
  controls.enabled = true;
  tweens.length = 0;
  for (const b of [...balls]) removeBall(b);
  usedSlots.clear();
  for (const el of ELEMENTS) {
    usedSlots.set(el.z, BALL_OFFS.map(() => false));
    for (let s = 0; s < BALL_OFFS.length; s++) makeBall(el, takeSlot(el.z));
  }
}

// Molekül-/Varianten-Dropdowns aus den geladenen Daten befüllen (neue Moleküle erscheinen automatisch)
function befuelleDropdowns() {
  const molSel = document.getElementById('molekSel');
  molSel.innerHTML = '';
  for (const [id, m] of Object.entries(molekulDaten.molekuele)) {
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

// ---- Interaktion: Drag & Drop ----
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const dragTarget = new THREE.Vector3();
const dragLocal = new THREE.Vector3();
const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -DRAG_PLANE_Z);
let dragged = null;
let hovered = null;
let highlighted = null;

const tweens = [];
function tweenPos(obj, to, dur, onDone) {
  tweens.push({ obj, from: obj.position.clone(), to: to.clone(), t: 0, dur, onDone });
}
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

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

function findCandidate(b) {
  raycaster.setFromCamera(pointer, camera);
  const bp = b.getWorldPosition(new THREE.Vector3()).project(camera);
  let best = null, bestD = 0.09;
  const v = new THREE.Vector3();
  for (const node of molecule.sockets) {
    if (node.filledBy || node.element !== b.userData.symbol) continue;
    v.copy(node.localPos);
    molecule.group.localToWorld(v);
    v.project(camera);
    const d = Math.hypot(v.x - bp.x, v.y - bp.y);
    if (d < bestD) { bestD = d; best = node; }
  }
  return best;
}

function setHighlight(node) {
  if (highlighted === node) return;
  if (highlighted) molecule.setHighlight(highlighted, false);
  highlighted = node;
  if (highlighted) molecule.setHighlight(highlighted, true);
}

renderer.domElement.addEventListener('pointermove', (e) => {
  setPointer(e);
  if (dragged) {
    raycaster.setFromCamera(pointer, camera);
    raycaster.ray.intersectPlane(dragPlane, dragTarget);
    setHighlight(findCandidate(dragged));
    return;
  }
  const b = pickBall();
  if (b !== hovered) {
    if (hovered) hovered.scale.setScalar(1);
    hovered = b;
    if (hovered) hovered.scale.setScalar(1.1);
    renderer.domElement.style.cursor = hovered ? 'grab' : 'default';
  }
});

renderer.domElement.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || !molecule) return;
  setPointer(e);
  const b = pickBall();
  if (!b) return;
  if (b.userData.socket) detach(b);
  b.userData.dragging = true;
  dragged = b;
  // Schwierigkeit: alle freien Sockets des Elements leuchten beim Ziehen auf
  molecule.setElementTargets(b.userData.symbol, true);
  controls.enabled = false;
  renderer.domElement.style.cursor = 'grabbing';
  try { renderer.domElement.setPointerCapture(e.pointerId); } catch { /* synthetische Pointer */ }
});

renderer.domElement.addEventListener('pointerup', (e) => {
  if (!dragged) return;
  const b = dragged;
  dragged = null;
  b.userData.dragging = false;
  controls.enabled = true;
  renderer.domElement.style.cursor = 'default';
  setPointer(e);
  const cand = findCandidate(b);
  setHighlight(null);
  // Ziel-Glow beim Ziehen beenden (leere Sockets werden wieder silbergrau)
  molecule.setElementTargets(b.userData.symbol, false);
  if (cand) {
    b.userData.fromMolecule = false;
    molecule.group.attach(b);
    tweenPos(b, cand.localPos, 0.35, () => {
      cand.filledBy = b;
      b.userData.socket = cand;
      molecule.setFilled(cand, true);
      // Fach wieder auffüllen: alten Platz freigeben, neue Kugel an freier Slot
      freeSlot(b.userData.z, b.userData.slot);
      makeBall(EL_BY_Z.get(b.userData.z), takeSlot(b.userData.z));
      updateCounter();
    });
  } else {
    // Rückkehr nach Hause; wenn die Kugel aus dem Molekül kam, verschwindet sie
    // (ihr Fach wurde beim Verbauen bereits aufgefüllt)
    const wasFrom = b.userData.fromMolecule;
    tweenPos(b, b.userData.home, 0.55, () => { if (wasFrom) removeBall(b); });
  }
});

// ---- UI ----
const counterEl = document.getElementById('counter');
function updateCounter() {
  if (!molecule) return;
  const filled = molecule.sockets.filter((s) => s.filledBy).length;
  counterEl.textContent = `${filled} / ${molecule.sockets.length}`;
}

document.getElementById('resetBtn').addEventListener('click', () => {
  if (!molecule) return;
  for (const node of molecule.sockets) {
    const b = node.filledBy;
    if (!b) continue;
    detach(b);
    tweenPos(b, b.userData.home, 0.55, () => removeBall(b));
  }
});

// ---- Loop ----
const clock = new THREE.Clock();
function tick() {
  requestAnimationFrame(tick);
  const dt = Math.min(clock.getDelta(), 0.1);
  const t = clock.elapsedTime;

  // Hintergrund-Kugel dreht sich: volle Umdrehung in 12 Minuten
  sky.rotation.y += SKY_SPIN * dt;

  // Molekül schwebt und rotiert
  if (molecule) {
    molecule.group.rotation.y += dt * 0.22;
    molecule.group.position.y = MOLECULE_POS.y + Math.sin(t * 0.7) * 0.12;
  }

  // Drag-Following (dragTarget ist Welt-Koordinate -> in Kasten-lokal umrechnen)
  if (dragged) {
    dragLocal.copy(dragTarget);
    kasten.worldToLocal(dragLocal);
    dragged.position.lerp(dragLocal, 1 - Math.pow(0.0001, dt));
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
  composer.render();
}
tick();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
  if (!benutzerInteragiert) passeKameraEin(); // Ausgangszoom bleibt bildfüllend
  verankereUI();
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
  scene, camera, renderer, balls, controls,
  get molecule() { return molecule; },
  get dragged() { return dragged; },
  screenPos(obj) {
    const v = new THREE.Vector3();
    obj.getWorldPosition(v);
    v.project(camera);
    const r = renderer.domElement.getBoundingClientRect();
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
  },
};