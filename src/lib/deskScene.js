// The desk under the wall: laptop, coffee, pen holder and lamp, modelled in code (no downloads).
// render() draws a frame and returns where the lamp glows on the wall and where the page-shaped rectangle on the
// laptop's display lands in CSS pixels (TL, TR, BR, BL), so live HTML can be warped onto it.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const PAPER = '#f1f0ed';
const FOV = 30;
const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const LID_OPEN = THREE.MathUtils.degToRad(110);
const W = 3.55; // laptop width, depth
const D = 2.46;
const SW = 3.4; // display
const SH = 2.17;
const SZ = 0.17 + SH / 2; // display centre, measured from the hinge

const std = (color, roughness, metalness = 0, extra) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Walnut boards: long, slightly wavy grain lines over warm brown.
function woodTexture() {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const t = canvasTexture(2048, 1024, (g, w, h) => {
    const rows = 4;
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const l = 25 + rnd() * 6;
      g.save();
      g.beginPath();
      g.rect(0, r * rh, w, rh);
      g.clip();
      g.fillStyle = `hsl(${20 + rnd() * 5} 38% ${l}%)`;
      g.fillRect(0, r * rh, w, rh);
      const amp = 4 + rnd() * 10;
      const ph = rnd() * 6;
      for (let i = 0; i < 260; i++) {
        const y = r * rh + rnd() * rh;
        g.strokeStyle = rnd() > 0.45 ? `rgb(30 14 6 / ${0.05 + rnd() * 0.2})` : `rgb(205 150 100 / ${0.03 + rnd() * 0.08})`;
        g.lineWidth = 0.6 + rnd() * 2.4;
        g.beginPath();
        // whole number of waves across the board, so the texture tiles
        for (let x = 0; x <= w; x += 64) {
          const k = (x / w) * Math.PI * 2;
          g.lineTo(x, y + Math.sin(k + ph) * amp + Math.sin(k * 3 + ph * 2 + y * 0.01) * amp * 0.35);
        }
        g.stroke();
      }
      g.restore();
      g.fillStyle = 'rgb(10 5 2 / 0.75)';
      g.fillRect(0, r * rh, w, 2);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

const glowTexture = stops =>
  canvasTexture(256, 256, (g, w) => {
    const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    stops.forEach(([o, c]) => r.addColorStop(o, c));
    g.fillStyle = r;
    g.fillRect(0, 0, w, w);
  });

function buildLaptop() {
  const g = new THREE.Group();
  const alu = std('#b9bcc2', 0.36, 0.9);
  const base = new THREE.Mesh(new RoundedBoxGeometry(W, 0.152, D, 5, 0.06), alu);
  base.position.y = 0.084;
  g.add(base);
  const top = 0.161;

  const well = new THREE.Mesh(new RoundedBoxGeometry(3.06, 0.01, 1.1, 2, 0.004), new THREE.MeshPhysicalMaterial({ color: '#030304', roughness: 0.9, specularIntensity: 0.1 }));
  well.position.set(0, top, -0.46);
  g.add(well);
  // keys: 14 columns × 6 rows, with a wide space bar in the last row
  const keys = [];
  for (let r = 0; r < 6; r++)
    for (let c = 0; c < 14; c++) {
      if (r === 5 && c >= 4 && c <= 8) continue;
      keys.push([-1.41 + c * 0.217, -0.905 + r * 0.178]);
    }
  const key = new THREE.InstancedMesh(new RoundedBoxGeometry(0.19, 0.03, 0.152, 2, 0.012), new THREE.MeshPhysicalMaterial({ color: '#08090b', roughness: 0.75, specularIntensity: 0.22 }), keys.length);
  const m = new THREE.Matrix4();
  keys.forEach(([x, z], i) => key.setMatrixAt(i, m.makeTranslation(x, top + 0.012, z)));
  g.add(key);
  const space = new THREE.Mesh(new RoundedBoxGeometry(1.058, 0.03, 0.152, 2, 0.012), key.material);
  space.position.set(-1.41 + 6 * 0.217, top + 0.012, -0.905 + 5 * 0.178);
  g.add(space);
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.86).rotateX(-Math.PI / 2), std('#a9acb3', 0.3, 0.85));
  pad.position.set(0, top + 0.004, 0.68);
  pad.userData.noShadow = true;
  g.add(pad);

  const lid = new THREE.Group(); // origin on the hinge; lies along +z when closed
  lid.position.set(0, 0.165, -D / 2 + 0.02);
  const shell = new THREE.Mesh(new RoundedBoxGeometry(W, 0.055, D - 0.02, 5, 0.026), alu);
  shell.position.set(0, 0.03, D / 2);
  const bezel = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.06, D - 0.09).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#08080a', toneMapped: false }));
  bezel.position.set(0, 0.0015, D / 2);
  const display = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0, toneMapped: false }));
  display.position.set(0, -0.001, SZ);
  lid.add(shell, bezel, display);
  g.add(lid);
  return { group: g, lid, display };
}

function buildMug() {
  const g = new THREE.Group();
  const clay = std('#e9e6df', 0.42);
  const v = (x, y) => new THREE.Vector2(x, y);
  const body = new THREE.Mesh(
    new THREE.LatheGeometry([v(0, 0), v(0.33, 0), v(0.385, 0.03), v(0.41, 0.1), v(0.42, 0.5), v(0.42, 0.9), v(0.408, 0.925), v(0.388, 0.9), v(0.38, 0.5), v(0.36, 0.12), v(0, 0.1)], 72),
    clay
  );
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.05, 20, 48, Math.PI * 1.12), clay);
  handle.position.set(0.41, 0.49, 0);
  handle.rotation.z = -Math.PI * 0.56;
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.386, 48).rotateX(-Math.PI / 2), std('#2a1408', 0.12));
  coffee.position.y = 0.8;
  g.add(body, handle, coffee);
  const steam = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 1.9),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { t: { value: 0 } },
      vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 u; uniform float t;
        float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        void main(){
          float sway = (n(vec2(u.y * 2.2 - t * 0.35, 3.0)) - 0.5) * 0.55 * u.y;
          float x = (u.x - 0.5 + sway) * 2.0;
          float body = exp(-x * x * mix(26.0, 7.0, u.y));
          float wisp = smoothstep(0.32, 0.8, n(vec2(x * 3.5, u.y * 3.0 - t * 0.55)) * 0.65 + n(vec2(x * 7.0, u.y * 6.0 - t * 0.8)) * 0.35);
          gl_FragColor = vec4(1.0, 0.95, 0.88, body * wisp * smoothstep(0.0, 0.12, u.y) * (1.0 - smoothstep(0.35, 1.0, u.y)) * 0.55);
        }`
    })
  );
  steam.position.y = 1.72;
  g.add(steam);
  return { group: g, steam };
}

function buildPens() {
  const g = new THREE.Group();
  const v = (x, y) => new THREE.Vector2(x, y);
  g.add(new THREE.Mesh(new THREE.LatheGeometry([v(0, 0), v(0.4, 0), v(0.42, 0.03), v(0.42, 1.03), v(0.405, 1.045), v(0.385, 1.03), v(0.385, 0.06), v(0, 0.06)], 64), std('#2a2c33', 0.5, 0.35)));
  [
    ['#10b981', 0.2, 0.05, 0.16, -0.05, 1.75],
    ['#e9e6df', -0.16, 0.12, -0.19, -0.08, 1.9],
    ['#d99a3d', 0.02, -0.2, 0.03, 0.17, 1.6],
    ['#15161a', -0.12, -0.12, -0.1, 0.1, 1.82],
    ['#6366f1', 0.14, 0.2, 0.1, -0.17, 1.68]
  ].forEach(([color, x, z, rz, rx, len]) => {
    const pen = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, len, 20), std(color, 0.45));
    body.position.y = len / 2;
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.046, 0.07, 20), std('#c9ccd4', 0.3, 0.8));
    tip.position.y = len + 0.035;
    pen.add(body, tip);
    pen.position.set(x * 0.7, 0.08, z * 0.7);
    pen.rotation.set(rx, 0, -rz);
    g.add(pen);
  });
  return g;
}

function buildLamp() {
  const g = new THREE.Group();
  const paint = std('#e4e1da', 0.45, 0, { side: THREE.DoubleSide });
  const steel = std('#9ea2ab', 0.3, 0.9);
  const a = new THREE.Vector3(0, 0.1, 0);
  const b = new THREE.Vector3(-0.45, 2.25, -0.25);
  const c = new THREE.Vector3(1.05, 3.55, 0.2);
  const rod = (p, q) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, p.distanceTo(q), 20), steel);
    m.position.copy(p).add(q).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize());
    return m;
  };
  const v = (x, y) => new THREE.Vector2(x, y);
  g.add(new THREE.Mesh(new THREE.LatheGeometry([v(0, 0), v(0.66, 0), v(0.68, 0.03), v(0.66, 0.08), v(0.1, 0.12), v(0, 0.12)], 72), paint));
  g.add(rod(a, b), rod(b, c));
  const joint = new THREE.Mesh(new THREE.SphereGeometry(0.085, 28, 20), steel);
  joint.position.copy(b);
  g.add(joint);
  const head = new THREE.Group(); // opens downwards
  head.add(new THREE.Mesh(new THREE.LatheGeometry([v(0, 0.36), v(0.13, 0.36), v(0.17, 0.3), v(0.2, 0.12), v(0.34, -0.12), v(0.56, -0.42), v(0.575, -0.45)], 72), paint));
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 28, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.6, 2.1) }));
  bulb.position.y = -0.2;
  head.add(bulb);
  // warm inside of the shade, lit by the bulb
  const inner = new THREE.Mesh(
    new THREE.LatheGeometry([v(0, 0.33), v(0.12, 0.33), v(0.16, 0.28), v(0.19, 0.11), v(0.33, -0.13), v(0.55, -0.425)], 72),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 0.92, 0.5), side: THREE.DoubleSide })
  );
  inner.userData.noShadow = true;
  head.add(inner);
  head.position.copy(c);
  head.rotation.z = 0.34;
  head.rotation.x = -0.5;
  g.add(head);
  return { group: g, head, bulb, inner };
}

export function createDesk(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 60);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  scene.environment = env;
  scene.environmentIntensity = 0.16;

  // Desk top: its back edge meets the page's wall, its front runs under the camera
  const wood = woodTexture();
  wood.repeat.set(3, 2);
  const desk = new THREE.Mesh(new THREE.BoxGeometry(44, 0.3, 18), std('#ffffff', 0.5, 0, { map: wood }));
  desk.position.set(0, -0.15, 5.6);
  desk.receiveShadow = true;
  scene.add(desk);

  const laptop = buildLaptop();
  const mug = buildMug();
  const pens = buildPens();
  const lamp = buildLamp();
  const things = [laptop.group, mug.group, pens, lamp.group];
  things.forEach(o => {
    o.traverse(m => {
      if (!m.isMesh) return;
      m.castShadow = m !== mug.steam && m !== lamp.bulb && !m.userData.noShadow;
      m.receiveShadow = m.castShadow;
    });
    scene.add(o);
  });
  lamp.head.children[0].castShadow = false; // the light sits inside the shade

  // Soft contact shadows
  const blobTex = glowTexture([[0, 'rgb(0 0 0 / 0.75)'], [0.55, 'rgb(0 0 0 / 0.4)'], [1, 'rgb(0 0 0 / 0)']]);
  const blobMat = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, toneMapped: false });
  const blob = (parent, w, d) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), blobMat);
    m.position.y = 0.006;
    parent.add(m);
  };
  blob(laptop.group, W * 1.3, D * 1.35);
  blob(mug.group, 1.25, 1.25);
  blob(pens, 1.3, 1.3);
  blob(lamp.group, 1.9, 1.9);

  // Lamp light on the desk, and the page's cool beam from the top right
  const spot = new THREE.SpotLight('#ffc78a', 200, 0, 0.98, 0.75, 2);
  spot.castShadow = true;
  spot.shadow.mapSize.set(2048, 2048);
  spot.shadow.camera.near = 0.5;
  spot.shadow.bias = -0.0004;
  spot.shadow.normalBias = 0.02;
  spot.shadow.radius = 5;
  scene.add(spot, spot.target);
  const beam = new THREE.DirectionalLight('#7f9cff', 0.7);
  beam.position.set(8, 7, -3);
  scene.add(beam);
  const screenLight = new THREE.PointLight('#f4f1ea', 0, 9, 2);
  screenLight.position.set(0, 1.25, -0.4);
  scene.add(screenLight);

  let w = 1;
  let h = 1;
  let startDist = 12;
  let rw = SW; // the page-shaped rectangle on the display
  let rh = SH;
  let shadowLid = -1;
  const bulbColor = lamp.bulb.material.color.clone();
  const innerColor = lamp.inner.material.color.clone();
  const startTarget = new THREE.Vector3();
  const startDir = new THREE.Vector3();
  const endTarget = new THREE.Vector3();
  const endDir = new THREE.Vector3();
  const target = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const pt = new THREE.Vector3();
  const paper = new THREE.Color(PAPER);

  const resize = (nw, nh) => {
    w = nw;
    h = nh;
    const a = w / h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(w, h, false);
    camera.aspect = a;
    camera.updateProjectionMatrix();
    rh = a > SW / SH ? SW / a : SH;
    rw = rh * a;
    const tall = a < 0.95; // phones, portrait tablets: closer grouping so everything stays in frame
    startDist = Math.max(11.6, (tall ? 4.9 : 8.6) / (2 * TAN * a));
    startTarget.set(0, tall ? 1.5 : 1.3, -0.4);
    startDir.set(tall ? 0 : 0.1, tall ? 0.5 : 0.4, 1).normalize();
    mug.group.position.set(tall ? 1.35 : 2.75, 0, tall ? 2.1 : 0.75);
    mug.group.rotation.y = -0.5;
    pens.position.set(tall ? 1.5 : 2.95, 0, tall ? -2.35 : -1.55);
    lamp.group.position.set(tall ? -1.75 : -3.35, 0, tall ? -2.2 : -1.5);
    lamp.group.updateMatrixWorld(true);
    lamp.bulb.getWorldPosition(spot.position);
    spot.target.position.set(tall ? 0.2 : 0.1, 0, tall ? 0.9 : 0.6);
    shadowLid = -1;
  };

  const render = ({ lid, dolly, on, power, beam: beamLeft, px, py, time }) => {
    beam.intensity = 0.22 + 0.48 * beamLeft; // a trace stays so dark objects keep their edges
    spot.intensity = 200 * power;
    lamp.inner.material.color.copy(innerColor).multiplyScalar(0.08 + 0.92 * power);
    lamp.bulb.material.color.copy(bulbColor).multiplyScalar(0.12 + 0.88 * power);
    laptop.lid.rotation.x = -LID_OPEN * lid;
    if (Math.abs(lid - shadowLid) > 0.002) {
      renderer.shadowMap.needsUpdate = true;
      shadowLid = lid;
    }
    laptop.display.material.color.copy(paper).multiplyScalar(on);
    screenLight.intensity = on * 1.6;
    mug.steam.material.uniforms.t.value = time;

    // End pose: straight in front of the display, exactly far enough for the rectangle to fill the view
    endTarget.set(0, laptop.lid.position.y + SZ * Math.sin(LID_OPEN), laptop.lid.position.z + SZ * Math.cos(LID_OPEN));
    endDir.set(0, -Math.cos(LID_OPEN), Math.sin(LID_OPEN));
    const calm = 1 - dolly;
    target.lerpVectors(startTarget, endTarget, Math.min(1, dolly * 1.6) ** 0.9 * (2 - Math.min(1, dolly * 1.6) ** 0.9));
    dir.lerpVectors(startDir, endDir, dolly).normalize();
    dir.x += px * 0.07 * calm;
    dir.y += py * 0.04 * calm;
    dir.normalize();
    const endDist = rh / (2 * TAN);
    camera.position.copy(target).addScaledVector(dir, startDist * (endDist / startDist) ** dolly);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    mug.steam.rotation.y = -mug.group.rotation.y;
    scene.updateMatrixWorld();
    renderer.render(scene, camera);

    // where the lamp's light falls on the wall, for the page's own glow
    pt.set(spot.position.x, spot.position.y - 0.2, -3.4).project(camera);
    const lampAt = [((pt.x + 1) / 2) * w, ((1 - pt.y) / 2) * h, startDist / camera.position.distanceTo(target)];

    if (on <= 0) return { lampAt, quad: null };
    const quad = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, y]) => {
      pt.set((x * rw) / 2, -0.002, SZ + (y * rh) / 2).applyMatrix4(laptop.lid.matrixWorld).project(camera);
      return [((pt.x + 1) / 2) * w, ((1 - pt.y) / 2) * h];
    });
    return { lampAt, quad };
  };

  const dispose = () => {
    scene.traverse(o => {
      o.geometry?.dispose();
      if (o.material) {
        o.material.map?.dispose();
        o.material.dispose();
      }
    });
    env.dispose();
    spot.shadow.map?.dispose();
    renderer.dispose();
  };

  return { resize, render, dispose };
}
