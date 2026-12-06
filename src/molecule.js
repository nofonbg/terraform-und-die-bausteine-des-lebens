// Molekül-Gerüste: Datengetrieben aus molekuele.json.
// Diese Datei enthält
//   1. die Geometrie-Generatoren ringGeometrie() / ketteGeometrie() –
//      reine Daten (Atome + Bindungen), Quelle für tools/export-molekuele.mjs
//   2. buildMolecule(def) – die 3D-Darstellung beliebiger Molekül-Daten
// Bindungsdarstellung: Einfach (1 Stab), Doppel (2 parallele Stäbe),
// Dreifach (3 parallele Stäbe).
import * as THREE from 'three';

const R = 1.35; // Ringradius

function rad(angleDeg) {
  const a = (angleDeg * Math.PI) / 180;
  return { d: new THREE.Vector3(Math.cos(a), Math.sin(a), 0), t: new THREE.Vector3(-Math.sin(a), Math.cos(a), 0) };
}

function rot(d, t, deg) {
  const a = (deg * Math.PI) / 180;
  return d.clone().multiplyScalar(Math.cos(a)).addScaledVector(t, Math.sin(a));
}

const p3 = (v) => [v.x, v.y, v.z];

// ---- Geometrie: β-D-Glucopyranose (Pyranose-Ring, nur Einfachbindungen) ----
export function ringGeometrie() {
  const atome = [];
  const bindungen = [];
  const add = (id, element, pos) => atome.push({ id, element, pos: p3(pos) });

  // Ringatome: C1, O5, C5, C4, C3, C2 (im Uhrzeigersinn), leichter Pucker
  const ringSpec = [
    ['C1', 'C', 90, 0.14], ['O5', 'O', 30, -0.14], ['C5', 'C', -30, 0.14],
    ['C4', 'C', -90, -0.14], ['C3', 'C', -150, 0.14], ['C2', 'C', 150, -0.14],
  ];

  const ringPos = {};
  for (const [id, el, ang, pucker] of ringSpec) {
    const { d, t } = rad(ang);
    const p = d.clone().multiplyScalar(R).setZ(pucker);
    ringPos[id] = { pos: p, d, t };
    add(id, el, p);
  }

  // Ringbindungen (Einfachbindungen)
  const ringOrder = ['C1', 'O5', 'C5', 'C4', 'C3', 'C2'];
  for (let i = 0; i < 6; i++) bindungen.push({ a: ringOrder[i], b: ringOrder[(i + 1) % 6], ordnung: 1 });

  // OH-Gruppen an C1..C4 + je 1 C-H und 1 O-H
  for (const [cid, oid, hid1, hid2, zsign] of [
    ['C1', 'O1', 'H1a', 'H1b', 1], ['C2', 'O2', 'H2a', 'H2b', -1],
    ['C3', 'O3', 'H3a', 'H3b', 1], ['C4', 'O4', 'H4a', 'H4b', -1],
  ]) {
    const { pos, d, t } = ringPos[cid];
    const oPos = pos.clone().addScaledVector(d, 1.3).add(new THREE.Vector3(0, 0, 0.15 * zsign));
    add(oid, 'O', oPos);
    bindungen.push({ a: cid, b: oid, ordnung: 1 });
    const hOH = oPos.clone().addScaledVector(d, 0.85).addScaledVector(t, 0.25 * zsign).add(new THREE.Vector3(0, 0, 0.3 * zsign));
    add(hid2, 'H', hOH);
    bindungen.push({ a: oid, b: hid2, ordnung: 1 });
    const hC = pos.clone().add(new THREE.Vector3(0, 0, -0.85 * zsign));
    add(hid1, 'H', hC);
    bindungen.push({ a: cid, b: hid1, ordnung: 1 });
  }

  // C5 -> C6 (CH2OH) + C5-H
  {
    const { pos, d, t } = ringPos.C5;
    const c6 = pos.clone().addScaledVector(d, 1.35).add(new THREE.Vector3(0, 0, 0.25));
    add('C6', 'C', c6);
    bindungen.push({ a: 'C5', b: 'C6', ordnung: 1 });
    const h5 = pos.clone().add(new THREE.Vector3(0, 0, -0.9));
    add('H5a', 'H', h5);
    bindungen.push({ a: 'C5', b: 'H5a', ordnung: 1 });

    const od = rot(d, t, 50);
    const o6 = c6.clone().addScaledVector(od, 1.25).add(new THREE.Vector3(0, 0, -0.15));
    add('O6', 'O', o6);
    bindungen.push({ a: 'C6', b: 'O6', ordnung: 1 });
    const h6c = o6.clone().addScaledVector(od, 0.85).add(new THREE.Vector3(0, 0, 0.3));
    add('H6c', 'H', h6c);
    bindungen.push({ a: 'O6', b: 'H6c', ordnung: 1 });
    const h6a = c6.clone().addScaledVector(t, 1.0).add(new THREE.Vector3(0, 0, 0.35));
    const h6b = c6.clone().addScaledVector(t, -1.0).add(new THREE.Vector3(0, 0, -0.35));
    add('H6a', 'H', h6a);
    add('H6b', 'H', h6b);
    bindungen.push({ a: 'C6', b: 'H6a', ordnung: 1 }, { a: 'C6', b: 'H6b', ordnung: 1 });
  }

  return { atome, bindungen };
}

// ---- Geometrie: offene Kettenform (Aldehyd, echte Doppelbindung C1=O1) ----
export function ketteGeometrie() {
  const atome = [];
  const bindungen = [];
  const add = (id, element, pos) => atome.push({ id, element, pos: p3(pos) });

  // C1..C6 als Zickzack-Kette
  const L = 1.25;
  const posC = (i) => new THREE.Vector3((i - 2.5) * L, i % 2 ? 0.34 : -0.34, 0);
  const C = [];
  for (let i = 0; i < 6; i++) { C.push(posC(i)); add('C' + (i + 1), 'C', C[i]); }
  for (let i = 0; i < 5; i++) bindungen.push({ a: 'C' + (i + 1), b: 'C' + (i + 2), ordnung: 1 });

  // C1: Aldehyd-Gruppe – Doppelbindung C1=O1 + C1-H
  const O1 = C[0].clone().add(new THREE.Vector3(-0.72, 1.02, 0.05));
  add('O1', 'O', O1);
  bindungen.push({ a: 'C1', b: 'O1', ordnung: 2 });
  const H1 = C[0].clone().add(new THREE.Vector3(-0.62, -1.1, -0.05));
  add('H1', 'H', H1);
  bindungen.push({ a: 'C1', b: 'H1', ordnung: 1 });

  // C2..C5: OH-Gruppe (zur Seite gewechselt) + C-H auf der Gegenseite
  for (let i = 1; i <= 4; i++) {
    const c = C[i];
    const s = i % 2 === 1 ? -1 : 1;
    const o = c.clone().add(new THREE.Vector3(0.25 * s, 1.35 * s, 0));
    add('O' + (i + 1), 'O', o);
    bindungen.push({ a: 'C' + (i + 1), b: 'O' + (i + 1), ordnung: 1 });
    const hoh = o.clone().add(new THREE.Vector3(0.5 * s, 0.75 * s, 0.12));
    add('H' + (i + 1) + 'o', 'H', hoh);
    bindungen.push({ a: 'O' + (i + 1), b: 'H' + (i + 1) + 'o', ordnung: 1 });
    const hc = c.clone().add(new THREE.Vector3(-0.1 * s, -1.25 * s, 0));
    add('H' + (i + 1) + 'c', 'H', hc);
    bindungen.push({ a: 'C' + (i + 1), b: 'H' + (i + 1) + 'c', ordnung: 1 });
  }

  // C6: terminale CH2OH-Gruppe
  {
    const c6 = C[5];
    const o6 = c6.clone().add(new THREE.Vector3(1.05, 0.78, 0.05));
    add('O6', 'O', o6);
    bindungen.push({ a: 'C6', b: 'O6', ordnung: 1 });
    const h6o = o6.clone().add(new THREE.Vector3(0.8, 0.5, 0.1));
    add('H6o', 'H', h6o);
    bindungen.push({ a: 'O6', b: 'H6o', ordnung: 1 });
    const h6a = c6.clone().add(new THREE.Vector3(0.25, -1.3, -0.05));
    const h6b = c6.clone().add(new THREE.Vector3(1.32, -0.3, 0.05));
    add('H6a', 'H', h6a);
    add('H6b', 'H', h6b);
    bindungen.push({ a: 'C6', b: 'H6a', ordnung: 1 }, { a: 'C6', b: 'H6b', ordnung: 1 });
  }

  return { atome, bindungen };
}

// ---- 3D-Darstellung aus Molekül-Daten ({ atome, bindungen }) ----
export function buildMolecule(def) {
  const group = new THREE.Group();

  const nodes = new Map();
  for (const a of def.atome) {
    nodes.set(a.id, { id: a.id, element: a.element, localPos: new THREE.Vector3(a.pos[0], a.pos[1], a.pos[2]), filledBy: null });
  }

  // Äste glühen erst, wenn ein ENDKNOTEN gefüllt ist (unbesetzt = dunkles Metall)
  const BOND_DIM = 0.12, BOND_LIT = 1.7;
  const TARGET_GLOW = 1.4;   // Glow aller Ziel-Sockets beim Ziehen einer Kugel
  let targetEl = null;       // Element, dessen freie Sockets gerade als Ziel leuchten
  const UP = new THREE.Vector3(0, 1, 0);
  const bondList = [];

  // Bindungsordnung: Anzahl paralleler Stäbe + deren Dicke/Versatz
  const ORDER_SPEC = {
    1: { offsets: [0], radius: 0.055 },
    2: { offsets: [-0.08, 0.08], radius: 0.042 },
    3: { offsets: [-0.11, 0, 0.11], radius: 0.032 },
  };

  for (const bd of def.bindungen) {
    const { a, b, ordnung = 1 } = bd;
    const pa = nodes.get(a).localPos, pb = nodes.get(b).localPos;
    const dir = pb.clone().sub(pa);
    const len = dir.length();
    dir.normalize();
    // Parallele zur Bindung (für Mehrfachbindungen in der Molekülebene)
    const perp = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 0, 1));
    if (perp.lengthSq() < 1e-6) perp.set(1, 0, 0);
    perp.normalize();
    const spec = ORDER_SPEC[ordnung] || ORDER_SPEC[1];
    const mat = new THREE.MeshStandardMaterial({
      color: 0xff8c2a, emissive: 0xff7a10, emissiveIntensity: BOND_DIM, roughness: 0.4, metalness: 0.2,
    });
    for (const off of spec.offsets) {
      const geo = new THREE.CylinderGeometry(spec.radius, spec.radius, len, 10);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(pa).addScaledVector(dir, 0.5).addScaledVector(perp, off);
      mesh.quaternion.setFromUnitVectors(UP, dir);
      group.add(mesh);
    }
    bondList.push({ a, b, mat });
  }

  // Knoten -> zugehörige Äste
  const bondsByNode = new Map();
  for (const bd of bondList) {
    for (const id of [bd.a, bd.b]) {
      if (!bondsByNode.has(id)) bondsByNode.set(id, []);
      bondsByNode.get(id).push(bd);
    }
  }

  function refreshBonds(node) {
    for (const bd of bondsByNode.get(node.id) || []) {
      const anyFilled = !!(nodes.get(bd.a).filledBy || nodes.get(bd.b).filledBy);
      bd.mat.emissiveIntensity = anyFilled ? BOND_LIT : BOND_DIM;
    }
  }

  const nodeGeo = new THREE.SphereGeometry(0.085, 16, 12);
  const sockets = [];
  for (const node of nodes.values()) {
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xffb45e, emissive: 0xffa040, emissiveIntensity: 0.3, roughness: 0.3, metalness: 0.1,
    });
    const core = new THREE.Mesh(nodeGeo, coreMat);
    core.position.copy(node.localPos);
    group.add(core);

    // Aufnahmering: silbergrau; orange erst beim Füllen (oder als Ziel-Glow)
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xb4bac3, emissive: 0xff8c1a, emissiveIntensity: 0, roughness: 0.32, metalness: 0.85,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 10, 28), ringMat);
    ring.position.copy(node.localPos);
    group.add(ring);

    node.ring = ring;
    node.ringMat = ringMat;
    node.coreMat = coreMat;
    sockets.push(node);
  }

  // Drag-Feedback: der nächste kompatible Socket leuchtet besonders stark
  function setHighlight(node, on) {
    if (!node || node.filledBy) return;
    if (on) {
      node.ringMat.emissiveIntensity = 2.6;
      node.ring.scale.setScalar(1.25);
    } else {
      node.ring.scale.setScalar(1);
      node.ringMat.emissiveIntensity = targetEl && node.element === targetEl ? TARGET_GLOW : 0;
    }
  }

  // Beim Ziehen einer Kugel leuchten ALLE freien Sockets ihres Elements auf
  function setElementTargets(symbol, on) {
    targetEl = on ? symbol : null;
    for (const node of sockets) {
      if (node.filledBy) continue;
      node.ringMat.emissiveIntensity = on && node.element === symbol ? TARGET_GLOW : 0;
    }
  }

  function setFilled(node, filled) {
    node.ring.scale.setScalar(filled ? 1.3 : 1);
    // gefüllt: orange (aktuelle Farbe) – leer: silbergrau
    node.ringMat.color.set(filled ? 0xff9a3c : 0xb4bac3);
    node.ringMat.emissiveIntensity = filled ? 2.0 : (targetEl && node.element === targetEl ? TARGET_GLOW : 0);
    node.coreMat.emissiveIntensity = filled ? 1.0 : 0.3;
    refreshBonds(node);
  }

  return { group, sockets, setHighlight, setFilled, setElementTargets };
}