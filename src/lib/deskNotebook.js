// An open notebook in blue pebbled leather, with a pen-drawn first draft, and the pencil lying on it. Everything on the pages is drawn here.
import * as THREE from 'three';
import { loadFont } from './deskProps';
import handwriting from '@fontsource/reenie-beanie/files/reenie-beanie-latin-400-normal.woff2?url';

const W = 2.3; // both pages
const D = 1.55;
const PX = 900; // texture pixels per scene unit
const INK = '#23252b';

export const loadHandwriting = () => loadFont('Desk hand', handwriting);

function drawPages(g, w, h) {
  let seed = 7;
  const wob = n => (((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5) * 2 * n;
  g.fillStyle = '#f0e9da';
  g.fillRect(0, 0, w, h);
  const half = w / 2;
  g.fillStyle = 'rgb(96 108 98 / 0.42)';
  for (let y = 105; y < h - 70; y += 62) [70, half + 60].forEach(x => g.fillRect(x, y, half - 130, 3));
  // the pages turn darker where they dip into the spine
  const dip = g.createLinearGradient(half - 130, 0, half + 130, 0);
  dip.addColorStop(0, 'rgb(70 50 30 / 0)');
  dip.addColorStop(0.5, 'rgb(50 35 20 / 0.55)');
  dip.addColorStop(1, 'rgb(70 50 30 / 0)');
  g.fillStyle = dip;
  g.fillRect(half - 130, 0, 260, h);

  g.strokeStyle = g.fillStyle = INK;
  g.lineCap = g.lineJoin = 'round';
  const line = (x1, y1, x2, y2, width = 8) => { // a hand never draws quite straight
    g.lineWidth = width * 1.35;
    g.beginPath();
    g.moveTo(x1 + wob(4), y1 + wob(4));
    g.quadraticCurveTo((x1 + x2) / 2 + wob(9), (y1 + y2) / 2 + wob(9), x2 + wob(4), y2 + wob(4));
    g.stroke();
  };
  const box = (x, y, bw, bh, width) => {
    line(x - 5, y, x + bw + 4, y, width);
    line(x + bw, y - 5, x + bw, y + bh + 5, width);
    line(x + bw + 5, y + bh, x - 4, y + bh, width);
    line(x, y + bh + 4, x, y - 5, width);
  };
  const cross = (x, y, bw, bh) => { box(x, y, bw, bh, 7); line(x, y, x + bw, y + bh, 5); line(x + bw, y, x, y + bh, 5); };
  const ring = (x, y, r, width = 7) => {
    g.lineWidth = width;
    g.beginPath();
    g.ellipse(x, y, r + wob(3), r + wob(3), wob(1), 0.2, 6.75);
    g.stroke();
  };
  const arrow = (x1, y1, x2, y2) => {
    line(x1, y1, x2, y2, 7);
    const a = Math.atan2(y2 - y1, x2 - x1);
    [2.6, -2.6].forEach(t => line(x2, y2, x2 + Math.cos(a + t) * 34, y2 + Math.sin(a + t) * 34, 7));
  };
  const text = (s, x, y, size, tilt = -0.02) => {
    g.save();
    g.translate(x, y);
    g.rotate(tilt);
    g.font = `${size}px "Desk hand", cursive`;
    g.lineWidth = size / 30;
    g.fillText(s, 0, 0);
    g.strokeText(s, 0, 0); // a slightly heavier pen
    g.restore();
  };

  // Left page: the idea in words
  text('InnoKid', 90, 225, 205);
  line(90, 270, 610, 256, 10);
  line(120, 296, 560, 284, 7);
  text('draft 1', 690, 215, 105, -0.05);
  ['one clear action', 'big & easy to tap', 'show the next step'].forEach((s, i) => {
    const y = 450 + i * 150;
    box(95, y - 62, 58, 58, 8);
    if (i < 2) { line(104, y - 38, 124, y - 12, 10); line(124, y - 12, 172, y - 84, 10); }
    text(s, 200, y, 112);
  });
  ['open', 'pick', 'do', 'done'].forEach((s, i) => {
    const x = 85 + i * 232;
    box(x, 940, 168, 120, 8);
    text(s, x + 18, 1026, 80, 0);
    if (i < 3) arrow(x + 178, 1000, x + 222, 1000);
  });
  line(860, 1080, 850, 1160, 6);
  line(850, 1160, 170, 1165, 6);
  arrow(170, 1165, 168, 1082);
  text('again!', 420, 1280, 105);

  // Right page: two screens and the notes around them
  const phone = (x, y) => {
    box(x, y, 300, 590, 11);
    line(x + 110, y + 28, x + 190, y + 28, 9);
    line(x + 6, y + 505, x + 294, y + 505, 7);
    [60, 150, 240].forEach(dx => ring(x + dx, y + 548, 20));
  };
  const a = half + 130;
  const b = half + 570;
  text('home', a + 50, 165, 105);
  text('detail', b + 45, 165, 105);
  phone(a, 215);
  ring(a + 60, 310, 32);
  line(a + 115, 298, a + 250, 298);
  line(a + 115, 326, a + 200, 326, 6);
  cross(a + 32, 375, 236, 130);
  [0, 1].forEach(i => [0, 1].forEach(j => box(a + 32 + i * 126, 535 + j * 82, 110, 66, 7)));
  phone(b, 215);
  cross(b + 28, 285, 244, 190);
  line(b + 32, 515, b + 230, 515, 9);
  [552, 584].forEach(y => line(b + 32, y, b + 262, y, 5));
  box(b + 40, 620, 220, 68, 9);
  for (let i = 0; i < 9; i++) line(b + 52 + i * 23, 680, b + 68 + i * 23, 630, 5); // shaded button
  arrow(a + 312, 440, b - 14, 440);
  text('4 choices', a - 40, 1015, 105);
  arrow(a + 140, 925, a + 120, 715);
  text('1 button', b + 20, 1015, 105);
  arrow(b + 175, 925, b + 160, 706);
}

// Height map of pebbled leather that repeats without a seam: rounded cells with creases between them
function drawLeather(g, w, h) {
  const N = 13;
  let seed = 5;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const dots = Array.from({ length: N * N }, () => [rnd() * 0.8 + 0.1, rnd() * 0.8 + 0.1]);
  const img = g.createImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = (x / w) * N;
      const v = (y / h) * N;
      const cx = Math.floor(u);
      const cy = Math.floor(v);
      let near = 9;
      let next = 9;
      for (let j = cy - 1; j <= cy + 1; j++)
        for (let i = cx - 1; i <= cx + 1; i++) {
          const [a, b] = dots[((j + N) % N) * N + ((i + N) % N)];
          const d = Math.hypot(i + a - u, j + b - v);
          if (d < near) { next = near; near = d; } else if (d < next) next = d;
        }
      const k = (y * w + x) * 4;
      img.data[k] = img.data[k + 1] = img.data[k + 2] = 255 * Math.min(1, (next - near) * 2.2) ** 0.6;
      img.data[k + 3] = 255;
    }
  g.putImageData(img, 0, 0);
}

export function buildNotebook({ std, slab, canvasTexture, anisotropy }) {
  const group = new THREE.Group();
  const cover = new THREE.Mesh(slab(W + 0.17, D + 0.17, 0.04, 0.12, 0.014), std('#17428f', 0.78));
  const leather = canvasTexture(256, 256, drawLeather);
  leather.colorSpace = THREE.NoColorSpace;
  leather.wrapS = leather.wrapT = THREE.RepeatWrapping;
  leather.repeat.set(2.6, 2.6);
  leather.anisotropy = anisotropy;
  cover.material.bumpMap = leather;
  cover.material.bumpScale = 1.1;
  // How high the paper lies: it swells next to the spine, then settles towards the edges
  const top = x => {
    const t = Math.min(1, Math.abs(x) / (W / 2));
    return 0.062 + 0.06 * (1 - Math.exp(-t * 16)) * (1 - 0.75 * t);
  };
  // Points across both pages, closer together where the outer corners are rounded
  const R0 = 0.07;
  const half = Array.from({ length: 37 }, (_, i) => (i / 36) * (W / 2 - R0)).concat([0.3, 0.55, 0.75, 0.9, 0.97, 1].map(t => W / 2 - R0 + t * R0));
  const across = [...half.slice(1).reverse().map(x => -x), ...half];
  const edge = x => D / 2 - R0 + Math.sqrt(Math.max(0, R0 * R0 - Math.max(0, Math.abs(x) - W / 2 + R0) ** 2));
  const outline = new THREE.Shape([new THREE.Vector2(-W / 2, 0.038), new THREE.Vector2(W / 2, 0.038)]);
  [...across].reverse().forEach(x => outline.lineTo(x, top(x)));
  const body = new THREE.ExtrudeGeometry(outline, { depth: D, bevelEnabled: false }).translate(0, 0, -D / 2);
  const q = body.attributes.position;
  for (let i = 0; i < q.count; i++) q.setZ(i, Math.sign(q.getZ(i)) * edge(q.getX(i)));
  const block = new THREE.Mesh(body, std('#d8cfbc', 0.95));
  const sheet = new THREE.PlaneGeometry(W, D, across.length - 1, 1).rotateX(-Math.PI / 2);
  const p = sheet.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = across[i % across.length];
    const z = Math.sign(p.getZ(i)) * edge(x);
    p.setXYZ(i, x, top(x) + 0.002, z);
    sheet.attributes.uv.setXY(i, x / W + 0.5, 0.5 - z / D);
  }
  sheet.computeVertexNormals();
  const map = canvasTexture(Math.round(W * PX), Math.round(D * PX), drawPages);
  map.anisotropy = anisotropy; // seen at a low angle, so this is what keeps the writing sharp
  const pages = new THREE.Mesh(sheet, std('#ffffff', 0.92, 0, { map }));
  block.userData.noShadow = pages.userData.noShadow = true;
  group.add(cover, block, pages);

  const pencil = new THREE.Group();
  const R = 0.034;
  const rod = (r1, r2, length, x, material, sides = 6) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, length, sides).rotateZ(-Math.PI / 2), material);
    m.position.x = x;
    pencil.add(m);
  };
  const flat = { flatShading: true };
  rod(R, R, 0.8, 0, std('#d59a35', 0.45, 0, flat));
  rod(0.011, R, 0.11, 0.455, std('#dcb88a', 0.8), 24);
  rod(0.001, 0.011, 0.036, 0.528, std('#1b1b1d', 0.5), 16);
  rod(R * 1.04, R * 1.04, 0.07, -0.43, std('#b9b4a8', 0.35, 0.8), 24);
  rod(R * 0.95, R * 0.95, 0.06, -0.49, std('#c4726a', 0.85), 24);
  pencil.position.set(0.6, 0.128, 0.56);
  pencil.rotation.set(0, 0.1, -0.022, 'YXZ');
  group.add(pencil);
  return group;
}
