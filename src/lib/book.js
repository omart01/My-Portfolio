// The leather notebook: a real book that can be closed, opened and leafed through.
// One number, `at`, says how far it is opened: 0 closed, 1 the cover turned, 2 the first sheet turned, and so on.
// The spine lies along z at x = 0; closed, the book lies on its back cover with everything at x > 0.
import * as THREE from 'three';
import { COUNT, PAGE_H, PAGE_W, drawCover, drawLeather, paint } from './bookPages';

const PW = 1.15; // page
const PD = (PW * PAGE_H) / PAGE_W;
const CW = PW + 0.07; // cover
const CD = PD + 0.14;
const T = 0.12; // all pages together
const C = 0.032; // one cover
const COLS = 40;
const ROWS = 8;
const ROUND = 0.07; // outer page corners
export const SHEETS = (COUNT - 2) / 2;
export const BOOK = { width: CW, height: CD, page: PW };

const clamp01 = v => Math.min(1, Math.max(0, v));
const smooth = v => v * v * (3 - 2 * v);
const mix = (a, b, t) => a + (b - a) * t;

// Columns across a page, closer together at the spine and at the rounded corners
const S = Array.from({ length: COLS + 1 }, (_, i) => {
  const u = i / COLS;
  return 1 - (1 - u ** 1.35) ** 1.25;
});
const depthAt = s => PD / 2 - ROUND + Math.sqrt(Math.max(0, ROUND ** 2 - Math.max(0, s * PW - PW + ROUND) ** 2));

// A surface of COLS × ROWS cells whose points are moved by hand
function surface(back) {
  const g = new THREE.BufferGeometry();
  const count = (COLS + 1) * (ROWS + 1);
  const uv = new Float32Array(count * 2);
  const index = [];
  for (let c = 0; c <= COLS; c++)
    for (let r = 0; r <= ROWS; r++) {
      const k = c * (ROWS + 1) + r;
      const z = ((r / ROWS) * 2 - 1) * depthAt(S[c]);
      uv[k * 2] = back ? 1 - S[c] : S[c];
      uv[k * 2 + 1] = 0.5 - z / PD;
      if (c < COLS && r < ROWS) {
        const a = k, b = k + 1, d = k + ROWS + 1, e = d + 1;
        index.push(...(back ? [a, d, b, d, e, b] : [a, b, d, d, b, e]));
      }
    }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
}

export function buildBook({ std, slab, canvasTexture, anisotropy }) {
  const group = new THREE.Group(); // where the book is
  const inner = new THREE.Group(); // slides so that whatever is open stays centred
  group.add(inner);

  const leather = std('#17428f', 0.78);
  const grain = canvasTexture(256, 256, drawLeather);
  grain.colorSpace = THREE.NoColorSpace;
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.repeat.set(2.6, 2.6);
  grain.anisotropy = anisotropy;
  leather.bumpMap = grain;
  leather.bumpScale = 1.1;

  const board = () => new THREE.Mesh(slab(CW, CD, C, 0.09, 0.011).translate(CW / 2, 0, 0), leather);
  const backBoard = board();
  const front = new THREE.Group(); // hinged at the spine
  front.add(board());
  const title = canvasTexture(768, Math.round((768 * CD) / CW), drawCover);
  title.anisotropy = anisotropy;
  const foil = new THREE.Mesh(new THREE.PlaneGeometry(CW, CD).rotateX(-Math.PI / 2), std('#ffffff', 0.5, 0, { map: title, transparent: true, depthWrite: false }));
  foil.userData.noShadow = true;
  foil.position.set(CW / 2, C + 0.002, 0);
  front.add(foil);
  const spine = new THREE.Mesh(slab(T + 2 * C, CD - 0.02, 0.04, 0.02, 0.012).translate(0, -0.02, 0), leather);
  inner.add(backBoard, front, spine);

  // Every page starts blank; the drawings follow once the desk is up
  const blank = canvasTexture(4, 4, (g, w, h) => {
    g.fillStyle = '#f0e9da';
    g.fillRect(0, 0, w, h);
  });
  const papers = Array.from({ length: COUNT }, () => std('#ffffff', 0.94, 0, { map: blank }));
  const lining = (i, y, flip) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(PW + 0.02, PD + 0.02).rotateZ(flip ? Math.PI : 0).rotateX(flip ? Math.PI / 2 : -Math.PI / 2), papers[i]);
    m.position.set((PW + 0.02) / 2, y, 0);
    m.userData.noShadow = true;
    return m;
  };
  front.add(lining(0, -0.002, true));
  inner.add(lining(COUNT - 1, C + 0.002, false));
  const sheets = Array.from({ length: SHEETS }, (_, i) => {
    const sides = [new THREE.Mesh(surface(false), papers[2 * i + 1]), new THREE.Mesh(surface(true), papers[2 * i + 2])];
    sides.forEach(m => { m.frustumCulled = false; });
    inner.add(...sides);
    return sides;
  });

  // The sheets that aren't on top, seen only as an edge: one block on each side
  const edgeColor = std('#d8cfbc', 0.95);
  const blocks = [1, -1].map(side => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((COLS + 1) * 4 * 3), 3).setUsage(THREE.DynamicDrawUsage));
    const index = [];
    for (let c = 0; c < COLS; c++) {
      const a = c * 4, b = a + 4; // 0 top back, 1 top front, 2 bottom back, 3 bottom front
      [[a, a + 1, b], [b, a + 1, b + 1], [a + 1, a + 3, b + 1], [b + 1, a + 3, b + 3], [a, b, a + 2], [b, b + 2, a + 2]]
        .forEach(t => index.push(...(side > 0 ? t : [t[0], t[2], t[1]])));
    }
    const e = COLS * 4;
    [[e, e + 1, e + 2], [e + 2, e + 1, e + 3]].forEach(t => index.push(...(side > 0 ? t : [t[0], t[2], t[1]])));
    g.setIndex(index);
    const m = new THREE.Mesh(g.toNonIndexed(), edgeColor);
    m.userData.shape = g;
    m.frustumCulled = false;
    inner.add(m);
    return m;
  });

  let open = 0; // how far the cover is turned
  let lead = 1; // 1: the free edge leads to the left, 0: to the right
  let last = -1;

  // Height of paper lying on a stack (its share of all the sheets): flat outside, dipping towards the spine
  const lie = (s, share) => {
    const stack = T * share;
    const gutter = mix(stack, T * 0.2, open);
    return C + mix(gutter, stack, 1 - Math.exp(-s * 14)) + 0.035 * open * Math.exp(-s * 5) * (1 - Math.exp(-s * 20));
  };

  const px = new Float32Array(COLS + 1);
  const py = new Float32Array(COLS + 1);
  const bend = (sides, t, from, to) => {
    const pos = sides.map(m => m.geometry.attributes.position);
    const nor = sides.map(m => m.geometry.attributes.normal);
    for (let r = 0; r <= ROWS; r++) {
      const v = (r / ROWS) * 2 - 1;
      const turn = clamp01(t + 0.05 * v * Math.sin(Math.PI * t)); // the near corner goes first
      const K = 0.6;
      let x = 0;
      let y = 0;
      // it only comes down to the other stack once it is clear of its own
      const settle = mix(smooth(clamp01(turn / 0.7)), smooth(clamp01((turn - 0.3) / 0.7)), lead);
      for (let c = 0; c <= COLS; c++) {
        if (c) {
          const s = (S[c] + S[c - 1]) / 2;
          const ahead = smooth(clamp01(turn * (1 + K) - K * (1 - s)));
          const behind = 1 - smooth(clamp01((1 - turn) * (1 + K) - K * (1 - s)));
          const angle = Math.PI * mix(behind, ahead, lead);
          const d = (S[c] - S[c - 1]) * PW;
          x += Math.cos(angle) * d;
          y += Math.sin(angle) * d;
        }
        px[c] = x;
        py[c] = y + mix(lie(S[c], from), lie(S[c], to), settle) + 0.004;
      }
      for (let c = 0; c <= COLS; c++) {
        const a = Math.max(0, c - 1);
        const b = Math.min(COLS, c + 1);
        const dx = px[b] - px[a];
        const dy = py[b] - py[a];
        const l = Math.hypot(dx, dy) || 1;
        const k = c * (ROWS + 1) + r;
        const z = v * depthAt(S[c]);
        pos[0].setXYZ(k, px[c], py[c], z);
        nor[0].setXYZ(k, -dy / l, dx / l, 0);
        pos[1].setXYZ(k, px[c] + (dy / l) * 0.0015, py[c] - (dx / l) * 0.0015, z);
        nor[1].setXYZ(k, dy / l, -dx / l, 0);
      }
    }
    [...pos, ...nor].forEach(a => { a.needsUpdate = true; });
  };

  const stack = (mesh, side, share) => {
    mesh.visible = share > 0;
    if (!mesh.visible) return;
    const p = mesh.userData.shape.attributes.position;
    for (let c = 0; c <= COLS; c++) {
      const x = side * S[c] * PW;
      const y = lie(S[c], share) - 0.003;
      const z = depthAt(S[c]);
      p.setXYZ(c * 4, x, y, -z);
      p.setXYZ(c * 4 + 1, x, y, z);
      p.setXYZ(c * 4 + 2, x, C, -z);
      p.setXYZ(c * 4 + 3, x, C, z);
    }
    const flat = mesh.geometry;
    const to = flat.attributes.position;
    mesh.userData.shape.index.array.forEach((from, i) => to.setXYZ(i, p.getX(from), p.getY(from), p.getZ(from)));
    to.needsUpdate = true;
    flat.computeVertexNormals();
  };

  // at: how far it is opened. side: which page is centred when only one fits (-1 left … 1 right, 0 both).
  // Returns true if anything moved.
  const pose = (at, side = 0) => {
    inner.position.x = -mix(CW / 2, (side * PW) / 2, clamp01(at));
    if (at === last) return false;
    const now = Math.floor(Math.min(at, SHEETS + 0.999)); // the sheet being turned
    if (last >= 0) {
      const forward = at > last ? 1 : 0;
      const resting = at % 1 < 0.02 || at % 1 > 0.98 || last % 1 < 0.02;
      lead = resting ? forward : lead + (forward - lead) * 0.12;
    }
    last = at;
    open = smooth(clamp01(at));
    front.position.y = mix(C + T, C, open);
    front.rotation.z = Math.PI * open;
    spine.position.set(mix(0.004, 0, open), mix(C + T / 2, 0.008, open), 0);
    spine.rotation.z = (Math.PI / 2) * (1 - open);
    sheets.forEach((sides, i) => {
      const near = i + 1 - now;
      const seen = Math.abs(near) <= 1 && at > 0.01;
      sides.forEach(m => { m.visible = seen; });
      const t = clamp01(at - i - 1);
      sides.forEach(m => { m.castShadow = t > 0 && t < 1; });
      if (seen) bend(sides, t, (SHEETS - i) / SHEETS, (i + 1) / SHEETS);
    });
    // a sheet leaves its stack as soon as it lifts and joins the other when it has landed
    const turned = clamp01(at - now);
    stack(blocks[0], 1, now < 1 ? 1 : (SHEETS - now + (turned === 0 ? 1 : 0)) / SHEETS);
    stack(blocks[1], -1, now < 1 ? 0 : (now - 1 + (turned > 0.995 ? 1 : 0)) / SHEETS);
    return true;
  };

  // Write the pages. `ready` is called with each finished texture, so it can go to the graphics card one at a time.
  let written = null;
  const write = async (big, width, ready) => {
    if (written === big) return;
    written = big;
    for (let i = 0; i < COUNT; i++) {
      const map = canvasTexture(width, Math.round((width * PAGE_H) / PAGE_W), paint(i, big));
      map.anisotropy = anisotropy;
      if (papers[i].map !== blank) papers[i].map.dispose();
      papers[i].map = map;
      await ready(map);
      if (written !== big) return; // the layout changed meanwhile
    }
  };

  pose(0);
  // Under the reading light the same leather needs a deeper dye to look the same
  const [dye, deep] = [leather.color.clone(), new THREE.Color('#0b2459')];
  const shade = k => leather.color.lerpColors(dye, deep, k);

  return { group, pose, write, shade };
}
