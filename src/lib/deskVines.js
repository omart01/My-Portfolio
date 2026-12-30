// Trailing pothos hanging into the picture from its top edge. Each vine is one stem and one batch of leaves,
// so it can come down and sway on its own.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// x across the picture (-1…1) and how far down it reaches (share of the height): [wide screens, tall screens]
const VINES = [
  { x: [0.95, 0.93], reach: [0.58, 0.27] },
  { x: [0.83, 0.74], reach: [0.44, 0.19] },
  { x: [0.7, 0.5], reach: [0.24, 0.11] },
  { x: [0.55, 0.25], reach: [0.13, 0.05] },
  { x: [0.89, 0.86], reach: [0.27, 0.14] },
  { x: [-0.95, -0.94], reach: [0.5, 0.24] },
  { x: [-0.84, -0.78], reach: [0.29, 0.13] },
  { x: [-0.7, -0.55], reach: [0.13, 0.06] },
  { x: [-0.9, -0.88], reach: [0.17, 0.09] }
];
const LONG = 4.7;

let seed = 11;
const rnd = (a = 0, b = 1) => a + (((seed = (seed * 16807) % 2147483647) / 2147483647) * (b - a));

// One heart-shaped leaf, 1 unit long: attached at 0,0, tip at y = 1, folded along its middle and curling at the tip
function leafGeometry() {
  const ROWS = 11;
  const COLS = 8;
  const pos = [];
  const uv = [];
  const index = [];
  for (let r = 0; r <= ROWS; r++)
    for (let c = 0; c <= COLS; c++) {
      const s = r / ROWS;
      const u = (c / COLS) * 2 - 1;
      const a = Math.abs(u);
      const x = u * 0.5 * (1 - s) ** 0.8 * (0.62 + 1.9 * s - s * s);
      const y = s - 0.24 * Math.sin(Math.PI * Math.min(1, a * 1.05) ** 0.9) * (1 - s) ** 3;
      pos.push(x, y, 0.3 * Math.abs(x) - 0.3 * s * s + 0.022 * Math.sin(s * 10 + u * 2) * a);
      uv.push(x + 0.5, (y + 0.25) / 1.25);
    }
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const i = r * (COLS + 1) + c;
      index.push(i, i + 1, i + COLS + 1, i + 1, i + COLS + 2, i + COLS + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

function drawLeaf(g, w, h) {
  const X = x => (x + 0.5) * w;
  const Y = y => h - ((y + 0.25) / 1.25) * h;
  g.fillStyle = '#46702f';
  g.fillRect(0, 0, w, h);
  // side veins fan out from the middle and bend towards the tip
  const vein = (side, s, reach) => {
    g.beginPath();
    g.moveTo(X(0), Y(s));
    g.quadraticCurveTo(X(side * 0.26 * reach), Y(s + 0.02), X(side * 0.5 * reach), Y(s + 0.26));
  };
  // cream and yellow marbling, brushed along the veins
  g.lineCap = 'round';
  for (let i = 0; i < 230; i++) {
    g.strokeStyle = ['#8fa04a', '#b9bd74', '#d8d3a0', '#33592a', '#2c4f26', '#55803a'][Math.floor(rnd(0, 6))];
    g.globalAlpha = rnd(0.12, 0.5);
    g.lineWidth = rnd(2, 15);
    const side = rnd() < 0.5 ? -1 : 1;
    const s = rnd(-0.2, 0.85);
    const x0 = rnd(0, 0.34);
    const l = rnd(0.04, 0.17);
    g.beginPath();
    g.moveTo(X(side * x0), Y(s + x0 * 0.5));
    g.quadraticCurveTo(X(side * (x0 + l * 0.6)), Y(s + x0 * 0.5 + l * 0.25), X(side * (x0 + l)), Y(s + x0 * 0.5 + l * 0.75));
    g.stroke();
  }
  g.globalAlpha = 1;
  [-1, 1].forEach(side => {
    for (let s = -0.02; s < 0.85; s += 0.095) {
      vein(side, s, 1);
      g.strokeStyle = 'rgb(30 58 26 / 0.32)';
      g.lineWidth = 7;
      g.stroke();
      vein(side, s, 1);
      g.strokeStyle = 'rgb(176 190 124 / 0.32)';
      g.lineWidth = 2.5;
      g.stroke();
    }
  });
  g.strokeStyle = '#a9b878';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(X(0), Y(-0.02));
  g.lineTo(X(0), Y(1));
  g.stroke();
}

export function buildVines({ std, canvasTexture, anisotropy }) {
  const group = new THREE.Group();
  const map = canvasTexture(384, 480, drawLeaf);
  map.anisotropy = anisotropy;
  const leaf = std('#ffffff', 0.34, 0, { map, side: THREE.DoubleSide });
  const stem = std('#7f9a4a', 0.7);
  const shape = leafGeometry();
  const m = new THREE.Matrix4();
  const tint = new THREE.Color();

  const vines = VINES.map((v, n) => {
    const hang = new THREE.Group();
    const length = Math.min(LONG, v.reach[0] * 7.4 + 0.9);
    const lean = rnd(-0.16, 0.16);
    const points = Array.from({ length: 10 }, (_, i) => {
      const t = i / 9;
      return new THREE.Vector3(lean * t + rnd(-0.07, 0.07) * Math.min(1, t * 4), -length * t, 0.16 * Math.sin(t * 5 + n) * t);
    });
    const path = new THREE.CatmullRomCurve3(points);
    const parts = [new THREE.TubeGeometry(path, 60, 0.012, 5)];
    const count = Math.round(length / 0.2);
    const leaves = new THREE.InstancedMesh(shape, leaf, count);
    for (let i = 0; i < count; i++) {
      const t = Math.min(1, (i + 0.6) / count);
      const from = path.getPointAt(t);
      const side = i % 2 ? 1 : -1;
      const out = new THREE.Vector3(side * rnd(0.35, 0.95), -rnd(0.55, 1), rnd(-0.1, 0.45)).normalize();
      const at = from.clone().add(new THREE.Vector3(side * rnd(0.05, 0.15), rnd(-0.03, 0.07), rnd(0.02, 0.14)));
      parts.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(from, new THREE.Vector3((from.x + at.x) / 2, at.y + 0.05, (from.z + at.z) / 2), at), 5, 0.007, 4));
      const front = new THREE.Vector3(rnd(-0.45, 0.45), rnd(0.05, 0.6), 1);
      const across = new THREE.Vector3().crossVectors(out, front).normalize();
      front.crossVectors(across, out).normalize();
      const size = rnd(0.32, 0.47) * (1 - 0.45 * t * t);
      m.makeBasis(across, out, front).scale(new THREE.Vector3(size, size, size)).setPosition(at);
      leaves.setMatrixAt(i, m);
      leaves.setColorAt(i, tint.setHSL(rnd(0.16, 0.27), rnd(0.12, 0.42), rnd(0.45, 0.88)));
    }
    const stems = new THREE.Mesh(mergeGeometries(parts), stem);
    leaves.userData.noShadow = stems.userData.noShadow = true;
    leaves.frustumCulled = false;
    hang.add(leaves, stems);
    group.add(hang);
    return { ...v, hang, length, top: 0, shown: 0, speed: rnd(2.2, 3.6), phase: n * 1.7 };
  });

  // edges: { top, half } of what the camera sees at the vines' depth
  const place = ({ top, half, height }, tall) =>
    vines.forEach(v => {
      const k = tall ? 1 : 0;
      v.hang.position.x = v.x[k] * half;
      v.top = top - v.reach[k] * height + v.length;
    });

  // down: 0 = above the picture, 1 = hanging in it; returns true while they are still coming down
  const update = (time, dt, down) => {
    let moving = false;
    vines.forEach(v => {
      const step = (down - v.shown) * (1 - Math.exp(-dt * v.speed));
      v.shown += step;
      if (Math.abs(down - v.shown) > 0.002) moving = true;
      v.hang.position.y = v.top + (1 - v.shown) * (v.length + 0.6);
      v.hang.rotation.z = Math.sin(time * 0.7 + v.phase) * 0.013 + Math.sin(time * 2.6 + v.phase) * 0.05 * v.shown * (1 - v.shown);
      v.hang.rotation.x = Math.sin(time * 0.53 + v.phase * 2) * 0.012;
    });
    return moving;
  };
  return { group, leaf, stem, place, update };
}
