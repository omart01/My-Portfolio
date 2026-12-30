// Omar's desk: laptop, coffee and pen holder modelled in code, an LED lamp,
// trailing vines and walnut top, in front of a slatted wood wall lit from below by a hidden warm strip.
// render() draws a frame and returns where the lamp glows on the wall, where the things to press are, and where the
// page-shaped rectangle on the laptop's display lands in CSS pixels (TL, TR, BR, BL), so live HTML can be warped onto it.
// snapshot() + read() take over while the notebook is being read: the desk becomes a still picture and only the book is drawn.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildBemo } from './bemo';
import { buildLamp, buildMugBody, buildNameplate, buildPencil, loadEngraving } from './deskProps';
import { BOOK, SHEETS, buildBook } from './book';
import { loadHandwriting, loadType } from './bookPages';
import { buildVines } from './deskVines';

const READING_LIGHT = 74;
const SCREEN = '#06070a'; // the idle display, seen only at its very edge
const FOV = 30;
const CLOSE = { side: -0.34, up: 0.17, away: 7 }; // the camera's place in front of Bemo's face, in his own size
const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const LID_OPEN = THREE.MathUtils.degToRad(110);
const W = 3.55; // laptop width, depth
const D = 2.513;
const SW = 3.42; // display
const SH = 2.2;
const NOTCH = [0.32, 0.085];
const CORNER = 0.09; // top corners of the display
const SZ = 0.21 + SH / 2; // display centre, measured from the hinge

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

// Lets the page draw a frame between two heavy steps
const breathe = () => new Promise(r => requestAnimationFrame(() => setTimeout(r)));

// A small light that only reaches one object. It lives in that object's own shader, so no other pixel pays for it.
function nearLight(material, color, range) {
  const uniforms = { nearAt: { value: new THREE.Vector3() }, nearColor: { value: new THREE.Color(color) }, nearGain: { value: 0 } };
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec3 nearAt; varying vec3 vNear;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvNear = (viewMatrix * vec4(modelMatrix[3].xyz + nearAt, 1.0)).xyz - mvPosition.xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 nearColor; uniform float nearGain; varying vec3 vNear;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float nearD = length(vNear);
        float nearFade = clamp(1.0 - pow(nearD / ${range.toFixed(2)}, 4.0), 0.0, 1.0);
        totalEmissiveRadiance += diffuseColor.rgb * nearColor * nearGain * RECIPROCAL_PI * nearFade * nearFade * max(dot(normal, vNear / nearD), 0.0) / max(nearD * nearD, 0.01);`);
  };
  return uniforms;
}

const glowTexture = stops =>
  canvasTexture(256, 256, (g, w) => {
    const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    stops.forEach(([o, c]) => r.addColorStop(o, c));
    g.fillStyle = r;
    g.fillRect(0, 0, w, w);
  });

// Rounded rectangle in x/y; corners: [top, bottom] radii
function roundRect(w, h, top, bottom = top) {
  const x = w / 2;
  const y = h / 2;
  const q = Math.PI / 2;
  const s = new THREE.Shape();
  s.moveTo(-x + bottom, -y);
  s.lineTo(x - bottom, -y);
  if (bottom) s.absarc(x - bottom, -y + bottom, bottom, -q, 0);
  s.lineTo(x, y - top);
  if (top) s.absarc(x - top, y - top, top, 0, q);
  s.lineTo(-x + top, y);
  if (top) s.absarc(-x + top, y - top, top, q, 2 * q);
  s.lineTo(-x, -y + bottom);
  if (bottom) s.absarc(-x + bottom, -y + bottom, bottom, 2 * q, 3 * q);
  return s;
}
// A flat slab lying on y = 0 with rounded corners (r) and softened edges (e)
function slab(w, d, h, r, e, segments = 12) {
  const g = new THREE.ExtrudeGeometry(roundRect(w - 2 * e, d - 2 * e, Math.max(0.001, r - e)), {
    depth: h - 2 * e, bevelThickness: e, bevelSize: e, bevelSegments: segments > 6 ? 4 : 2, curveSegments: segments
  });
  return g.translate(0, 0, e).rotateX(-Math.PI / 2);
}

// MacBook Air keyboard: [width in keys, legend, legend above it]
const F = ['☀', '☀', '⊞', '⌕', '●', '☾', '◂◂', '▸||', '▸▸', '◂', '◂)', '◂))'];
const chars = t => [...t].map(c => [1, c]);
const pairs = t => t.split(' ').map(c => [1, c[1], c[0]]);
const KEY_ROWS = [
  [[1.5, 'esc'], ...F.map((c, i) => [1, `F${i + 1}`, c]), [1, 'id']],
  [...pairs('~` !1 @2 #3 $4 %5 ^6 &7 *8 (9 )0 _- +='), [1.5, 'delete']],
  [[1.5, 'tab'], ...chars('QWERTYUIOP'), ...pairs('{[ }] |\\')],
  [[1.75, 'caps lock'], ...chars('ASDFGHJKL'), ...pairs(':; "\''), [1.75, 'return']],
  [[2.25, 'shift'], ...chars('ZXCVBNM'), ...pairs('<, >. ?/'), [2.25, 'shift']],
  [[1, 'fn'], [1, 'control', '⌃'], [1, 'option', '⌥'], [1.25, 'command', '⌘'], [5, ''], [1.25, 'command', '⌘'], [1, 'option', '⌥']]
];
const PITCH = 0.2224;
const GAP = 0.018;
const ROW = 0.2164;

function buildKeyboard() {
  const KW = 14.5 * PITCH;
  const KD = 6 * ROW;
  const parts = [];
  const px = 640; // texture pixels per unit
  const legends = canvasTexture(Math.round(KW * px), Math.round(KD * px), g => {
    g.fillStyle = '#fff';
    const text = (t, x, y, size, align = 'center', weight = 500) => {
      g.font = `${weight} ${size * px}px "Helvetica Neue", Arial, "Segoe UI Symbol", sans-serif`;
      g.textAlign = align;
      g.fillText(t, x * px, y * px);
    };
    g.textBaseline = 'middle';
    const key = (x, z, w, d) => parts.push(slab(w, d, 0.018, 0.024, 0.005, 4).translate(x + w / 2 - KW / 2, 0, z + d / 2 - KD / 2));
    KEY_ROWS.forEach((row, r) => {
      let x = GAP / 2;
      const z = r * ROW + GAP / 2;
      const d = ROW - GAP;
      row.forEach(([units, label, above], c) => {
        const w = units * PITCH - GAP;
        const mid = x + w / 2;
        key(x, z, w, d);
        if (label === 'id') {
          g.strokeStyle = 'rgb(255 255 255 / 0.22)';
          g.lineWidth = 0.006 * px;
          g.beginPath();
          g.arc(mid * px, (z + d / 2) * px, 0.062 * px, 0, 7);
          g.stroke();
        } else if (/^F\d/.test(label)) {
          text(above + '\uFE0E', mid, z + d * 0.38, 0.05);
          text(label, mid, z + d * 0.78, 0.026);
        } else if (label.length > 1) {
          const left = c < row.length / 2;
          text(label, left ? x + 0.022 : x + w - 0.022, z + d * 0.8, 0.036, left ? 'left' : 'right');
          if (above) text(above, left ? x + w - 0.045 : x + 0.045, z + d * 0.32, 0.05);
        } else if (above) {
          text(above, mid, z + d * 0.3, 0.06);
          text(label, mid, z + d * 0.7, 0.06);
        } else text(label, mid, z + d * 0.52, 0.082);
        x += units * PITCH;
      });
      if (r === 5) {
        const half = (ROW - GAP - 0.012) / 2;
        const low = z + half + 0.012;
        [['◂', x, low], ['▴', x + PITCH, z], ['▾', x + PITCH, low], ['▸', x + 2 * PITCH, low]].forEach(([t, ax, az]) => {
          key(ax, az, PITCH - GAP, half);
          text(t, ax + (PITCH - GAP) / 2, az + half / 2, 0.045);
        });
      }
    });
  });
  legends.anisotropy = 8;
  const g = new THREE.Group();
  const keys = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshPhysicalMaterial({ color: '#07080b', roughness: 0.7, specularIntensity: 0.12 }));
  parts.forEach(p => p.dispose());
  const print = new THREE.Mesh(new THREE.PlaneGeometry(KW, KD).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: legends, color: '#aeb4bf', transparent: true, depthWrite: false }));
  print.position.y = 0.0195;
  print.userData.noShadow = true;
  g.add(keys, print);
  return { group: g, width: KW, depth: KD };
}

// MacBook Air in midnight; proportions measured from the real one (304 × 215 mm)
function buildLaptop(env) {
  const g = new THREE.Group();
  // Anodised midnight: mostly diffuse, or the warm lights would turn it into copper
  const midnight = (color, roughness) => new THREE.MeshPhysicalMaterial({ color, roughness, metalness: 0.2, specularIntensity: 0.5, envMap: env, envMapIntensity: 0.5 });
  const alu = midnight('#222c3d', 0.5);
  const flat = (shape, material, y, z, up = 1) => {
    const m = new THREE.Mesh(new THREE.ShapeGeometry(shape, 16).rotateX((-up * Math.PI) / 2), material);
    m.position.set(0, y, z);
    m.userData.noShadow = true;
    return m;
  };
  const top = 0.108;
  const base = new THREE.Mesh(toCreasedNormals(slab(W, D, 0.09, 0.13, 0.022), 0.6), alu);
  base.position.y = top - 0.09;
  const foot = new THREE.Mesh(slab(W - 0.07, D - 0.07, 0.02, 0.1, 0.004), std('#08090b', 0.9));
  g.add(base, foot);

  const kb = buildKeyboard();
  const kz = -0.446;
  g.add(flat(roundRect(kb.width + 0.03, kb.depth + 0.03, 0.035), midnight('#0e1522', 0.7), top + 0.001, kz));
  kb.group.position.set(0, top, kz);
  g.add(kb.group);

  const pz = 0.735;
  g.add(flat(roundRect(1.506, 0.934, 0.052), std('#12151b', 0.7), top + 0.0012, pz));
  g.add(flat(roundRect(1.494, 0.922, 0.047), midnight('#253043', 0.42), top + 0.0026, pz));
  const scoop = new THREE.Mesh(slab(0.63, 0.05, 0.03, 0.024, 0.006), std('#14181f', 0.5, 0.6)); // thumb cut-out
  scoop.position.set(0, top - 0.0285, D / 2 - 0.022);
  g.add(scoop);

  const lid = new THREE.Group(); // origin on the hinge; lies along +z when closed
  lid.position.set(0, top + 0.006, -D / 2 + 0.02);
  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 2.78, 20).rotateZ(Math.PI / 2), std('#0c0e12', 0.6, 0.4));
  hinge.position.set(0, 0.012, 0.012);
  const shell = new THREE.Mesh(toCreasedNormals(slab(W, D - 0.02, 0.046, 0.13, 0.014), 0.6), alu);
  shell.position.set(0, 0.002, D / 2);
  const glass = new THREE.MeshBasicMaterial({ color: '#060608', toneMapped: false });
  // seen from below, a shape's top edge (+y) points to the free end of the lid
  const bezel = flat(roundRect(W - 0.036, D - 0.056, 0.115), glass, 0.0012, D / 2, -1);
  const display = flat(roundRect(SW, SH, CORNER, 0.01), new THREE.MeshBasicMaterial({ color: 0, toneMapped: false }), -0.001, SZ, -1);
  const notch = flat(roundRect(NOTCH[0], NOTCH[1], 0, 0.022), glass, -0.0025, SZ + SH / 2 - NOTCH[1] / 2, -1);
  const mark = new THREE.Mesh(
    new THREE.PlaneGeometry(0.44, 0.44).rotateX(-Math.PI / 2).rotateY(Math.PI),
    std('#050608', 0.18, 0.9, {
      transparent: true,
      envMap: env,
      envMapIntensity: 0.5,
      map: canvasTexture(256, 256, c => {
        c.scale(256 / 24, 256 / 24);
        c.fillStyle = '#fff';
        c.fill(new Path2D('M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701'));
      })
    })
  );
  mark.position.set(0, 0.0495, D / 2);
  mark.userData.noShadow = true;
  lid.add(hinge, shell, bezel, display, notch, mark);
  g.add(lid);
  return { group: g, lid, display };
}

function buildMug(env) {
  const g = new THREE.Group();
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.383, 48).rotateX(-Math.PI / 2), std('#2a1408', 0.12));
  coffee.position.y = 0.83;
  g.add(...buildMugBody({ std, env }), coffee);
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

// Wooden slats with a warm LED strip hidden behind the desk's back edge. The strip's light is computed in the
// shader, so it costs no real lights. The wall dissolves towards the top of the view into the page's own wall.
const WALL_Z = -3.75;
function buildWall(wood) {
  const uniforms = { map: { value: wood }, power: { value: 0 }, bulb: { value: 0 }, viewH: { value: 1 }, lamp: { value: new THREE.Vector3() } };
  const material = new THREE.ShaderMaterial({
    transparent: true,
    uniforms,
    vertexShader: `varying vec3 p; varying vec3 n; varying float id;
      void main(){
        mat4 m = modelMatrix;
        id = -1.0;
        #ifdef USE_INSTANCING
          m = m * instanceMatrix;
          id = float(gl_InstanceID);
        #endif
        vec4 q = m * vec4(position, 1.0);
        p = q.xyz; n = normalize(mat3(m) * normal);
        gl_Position = projectionMatrix * viewMatrix * q;
      }`,
    fragmentShader: `uniform sampler2D map; uniform float power, bulb, viewH; uniform vec3 lamp;
      varying vec3 p; varying vec3 n; varying float id;
      void main(){
        float y = max(p.y, 0.0) + 0.12;
        vec3 led = vec3(1.0, 0.47, 0.15);
        float back = step(id, -0.5);
        float side = abs(n.x);
        float tone = 0.9 + 0.2 * fract(sin(id * 12.9898) * 43758.5);
        vec3 wood = texture2D(map, vec2(p.y * 0.11 + id * 0.37, p.x * 0.11 + id * 0.173)).rgb;
        wood = pow(wood, vec3(1.5)) * vec3(0.5, 0.36, 0.26) * tone;
        // behind and between the slats the strip is seen almost directly; the fronts only catch what spills over
        float gap = 1.25 * exp(-y * 1.35) + 0.3 * exp(-y * 0.5);
        float front = 0.3 * exp(-y * 1.2) + 0.13 * exp(-y * 0.4);
        vec3 c = mix(wood * led * mix(front, gap * 1.5, side) * 2.6, led * gap * 0.55, back) * power;
        vec2 d = (p.xy - lamp.xy) * vec2(0.6, 1.0);
        c += mix(wood, vec3(0.02), back) * vec3(1.0, 0.7, 0.42) * 0.75 * exp(-dot(d, d) * 0.32) * bulb;
        c += mix(wood, vec3(0.0), back) * 0.035;
        float top = 1.0 - smoothstep(0.6, 0.98, gl_FragCoord.y / viewH);
        gl_FragColor = vec4(c, top);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const STEP = 0.27;
  const COUNT = 110;
  const H = 9;
  const slats = new THREE.InstancedMesh(new THREE.BoxGeometry(0.17, H, 0.16), material, COUNT);
  const m = new THREE.Matrix4();
  for (let i = 0; i < COUNT; i++) slats.setMatrixAt(i, m.makeTranslation((i - (COUNT - 1) / 2) * STEP, H / 2 - 0.4, WALL_Z));
  const backing = new THREE.Mesh(new THREE.PlaneGeometry(COUNT * STEP, H), material);
  backing.position.set(0, H / 2 - 0.4, WALL_Z - 0.08);
  slats.renderOrder = -2; // slats first, so the board behind them is only drawn where it shows
  backing.renderOrder = -1;
  return { group: new THREE.Group().add(backing, slats), uniforms };
}

// Scanned walnut: Poly Haven (CC0), see public/desk
const DESK = `${import.meta.env.BASE_URL}desk/`;
async function loadAssets(maxAnisotropy) {
  const tex = new THREE.TextureLoader();
  const wood = (name, color) =>
    tex.loadAsync(`${DESK}wood-${name}.webp`).then(t => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(5, 2); // whole boards of about 90 cm
      t.anisotropy = Math.min(8, maxAnisotropy);
      if (color) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    });
  const [map, roughnessMap] = await Promise.all([
    wood('color', true), wood('rough'),
    loadHandwriting(), loadEngraving(), loadType()
  ]);
  return { wood: { map, roughnessMap } };
}

// The lamp's switch: a rocker on the cable. Its dot glows brighter while the lamp is off, so it can be found in the dark.
function buildSwitch(env) {
  const group = new THREE.Group();
  const flat = (w, d, r, height, material) => {
    const e = 0.015;
    const geometry = new THREE.ExtrudeGeometry(roundRect(w, d, r), { depth: height - 2 * e, bevelThickness: e, bevelSize: e, bevelOffset: -e, bevelSegments: 4, curveSegments: 12 });
    return new THREE.Mesh(geometry.rotateX(-Math.PI / 2).translate(0, e, 0), material);
  };
  const body = flat(0.56, 0.27, 0.13, 0.09, std('#26272b', 0.5, 0.1, { envMap: env, envMapIntensity: 0.8 }));
  const rocker = new THREE.Group();
  rocker.position.y = 0.075;
  const key = flat(0.34, 0.17, 0.05, 0.06, std('#46474d', 0.4, 0.1, { envMap: env, envMapIntensity: 0.9 }));
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.024, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffa04d', toneMapped: false }));
  dot.position.set(0.1, 0.062, 0);
  dot.userData.noShadow = true;
  rocker.add(key, dot);
  group.add(body, rocker);
  const cable = new THREE.Mesh(new THREE.BufferGeometry(), std('#141416', 0.6));
  const route = points => {
    cable.geometry.dispose();
    cable.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0.026, z))), 64, 0.024, 8);
  };
  return { group, rocker, dot, dotColor: dot.material.color.clone(), cable, route };
}

// onStep(0…1) reports how much of the desk is ready
export async function createDesk(canvas, onStep = () => {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.debug.checkShaderErrors = false; // asking for errors makes the page wait for the graphics card
  const small = window.matchMedia('(pointer: coarse)').matches;

  const assets = await loadAssets(renderer.capabilities.getMaxAnisotropy()).catch(e => {
    renderer.dispose();
    throw e;
  });
  onStep(0.3);

  await breathe();
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 60);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  scene.environment = env;
  scene.environmentIntensity = 0.16;
  await breathe();

  // Desk top: its back edge meets the page's wall, its front runs under the camera
  const desk = new THREE.Mesh(new THREE.BoxGeometry(44, 0.3, 18), std('#80604a', 0.8, 0, assets.wood));
  desk.position.set(0, -0.15, 5.6);
  desk.receiveShadow = true;
  scene.add(desk);

  onStep(0.4);
  const laptop = buildLaptop(env);
  await breathe();
  const mug = buildMug(env);
  const pens = buildPens();
  const lamp = buildLamp({ std, slab, canvasTexture, env });
  const knob = buildSwitch(env);
  await breathe();
  const anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  const book = buildBook({ std, slab, canvasTexture, anisotropy });
  const pencil = buildPencil(std);
  const plate = buildNameplate({ std, canvasTexture, wood: assets.wood.map, anisotropy, name: 'OMAR KHALED', role: 'PRODUCT DESIGNER AT CYSHIELD' });
  const vines = buildVines({ std, canvasTexture, anisotropy });
  const bemo = buildBemo({ std, roundRect, env });
  const wall = buildWall(assets.wood.map);
  onStep(0.5);
  await breathe();
  scene.add(wall.group);
  const things = [laptop.group, mug.group, pens, lamp.group, vines.group, bemo.group, knob.group, knob.cable, pencil, plate, book.group];
  things.forEach(o => {
    o.traverse(m => {
      if (!m.isMesh) return;
      m.castShadow = m !== mug.steam && !m.userData.noShadow;
      m.receiveShadow = m !== mug.steam && (m.castShadow || o === book.group);
    });
    scene.add(o);
  });

  // Soft contact shadows
  const blobTex = glowTexture([[0, 'rgb(0 0 0 / 0.75)'], [0.55, 'rgb(0 0 0 / 0.4)'], [1, 'rgb(0 0 0 / 0)']]);
  const blobMat = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, toneMapped: false });
  const blob = (parent, w, d) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), blobMat);
    m.position.y = 0.006;
    parent.add(m);
    return m;
  };
  blob(laptop.group, W * 1.3, D * 1.35);
  blob(mug.group, 1.25, 1.25);
  blob(pens, 1.3, 1.3);
  blob(lamp.group, 1.9, 1.4);
  blob(bemo.group, 1.7, 1.1);
  blob(plate, 2.6, 0.75);
  const bookBlob = blob(book.group, BOOK.width * 1.3, BOOK.height * 1.25);
  bookBlob.material = blobMat.clone();

  // Lamp light on the desk, and the page's cool beam from the top right
  const spot = new THREE.SpotLight('#ffc78a', 200, 0, 0.98, 0.75, 2);
  spot.castShadow = true;
  spot.shadow.mapSize.setScalar(small ? 1024 : 2048);
  spot.shadow.camera.near = 0.8; // starts below the light bar
  spot.shadow.bias = -0.0004;
  spot.shadow.normalBias = 0.02;
  spot.shadow.radius = 5;
  scene.add(spot, spot.target);
  const beam = new THREE.DirectionalLight('#7f9cff', 0.7);
  beam.position.set(8, 7, -3);
  scene.add(beam);
  // The lamp is behind the nameplate, so the room's bounced light is added on its front
  let plateGain = 1;
  const plateLights = plate.children.map(m => nearLight(m.material, '#ffe4cc', 6));
  plateLights.forEach(l => l.nearAt.value.set(-0.5, 1.3, 1.9));
  const leafLights = [vines.leaf, vines.stem].map(m => nearLight(m, '#ffdcae', 7));
  leafLights.forEach(l => l.nearAt.value.set(0, -1.1, 1.8));
  const screenLight = new THREE.PointLight('#a9b8ff', 0, 9, 2);
  screenLight.position.set(0, 1.25, -0.4);
  scene.add(screenLight);

  let w = 1;
  let h = 1;
  let startDist = 12;
  let rw = SW; // the page-shaped rectangle on the display
  let rh = SH;
  let shadowLid = -1;
  let bemoYaw = 0;
  let bemoAt = [0, 0, 0];
  const look = [0, 0];
  let lampOn = true;
  let bulb = 1; // the lamp's own brightness, easing towards on or off
  let lastTime = 0;

  // Where a point of the scene is in CSS pixels, and how big one scene unit is there
  const onScreen = (v, scale = 1) => {
    const away = camera.position.distanceTo(v);
    v.project(camera);
    return [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h, (h / (2 * TAN * away)) * scale];
  };
  // The notebook: lying on the desk, or held up in front of the camera
  const UP = new THREE.Vector3(0, 1, 0);
  const pose = () => ({ at: new THREE.Vector3(), turn: new THREE.Quaternion(), scale: 1 });
  const deskPose = pose();
  const readPose = pose();
  let single = false; // one page at a time
  let peeked = 0;
  const layBook = () => {
    book.group.position.copy(deskPose.at);
    book.group.quaternion.copy(deskPose.turn);
    book.group.scale.setScalar(deskPose.scale);
  };
  const setLamp = on => {
    lampOn = on;
    bemo.show(on ? ['smile', 1.6] : ['wow', 0.9], ['calm', 0.1]);
  };
  const bulbColor = lamp.light.color.clone();
  const frosted = new THREE.Color('#3d3a36'); // the strip when it is off
  const startTarget = new THREE.Vector3();
  const startDir = new THREE.Vector3();
  const endTarget = new THREE.Vector3();
  const endDir = new THREE.Vector3();
  const target = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const pt = new THREE.Vector3();
  const idle = new THREE.Color(SCREEN);

  // Drawing resolution, relative to the best this screen gets
  let quality = 1;
  let sharp = false; // reading: only the book is drawn, so it can afford every pixel
  const setQuality = (q = quality, reading = sharp) => {
    quality = q;
    sharp = reading;
    renderer.setPixelRatio(sharp ? Math.min(window.devicePixelRatio || 1, 2) * Math.max(q, 0.75) : Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75) * q);
    renderer.setSize(w, h, false);
    wall.uniforms.viewH.value = renderer.domElement.height;
  };

  const resize = (nw, nh) => {
    w = nw;
    h = nh;
    const a = w / h;
    setQuality(quality);
    camera.aspect = a;
    camera.updateProjectionMatrix();
    rh = a > SW / SH ? SW / a : SH;
    rw = rh * a;
    const tall = a < 0.95; // phones, portrait tablets: closer grouping so everything stays in frame
    startDist = Math.max(11.6, (tall ? 4.9 : 10.2) / (2 * TAN * a));
    startTarget.set(0, tall ? (a > 0.6 ? 0.85 : 1.4) : 1.1, -0.4);
    startDir.set(0, 0.36, 1).normalize();
    mug.group.position.set(tall ? 1.36 : 3.36, 0, tall ? 2.1 : 1.35);
    mug.group.rotation.y = tall ? -1.2 : -0.9;
    bemo.group.position.set(tall ? 0.38 : 2.32, 0, tall ? 2.25 : 1.35);
    bemo.group.scale.setScalar(tall ? 0.72 : 0.74);
    bemoYaw = tall ? -0.3 : -0.45;
    deskPose.at.set(tall ? -1.02 : -3.02, 0, tall ? 2.3 : 1.2);
    deskPose.turn.setFromAxisAngle(UP, tall ? 0.2 : 0.3);
    deskPose.scale = tall ? 0.7 : 1.06;
    pencil.position.set(tall ? -1.36 : -1.98, 0.034, tall ? 3.45 : 2.02);
    pencil.rotation.y = tall ? 0.12 : 0.62;
    pencil.scale.setScalar(tall ? 0.8 : 1);
    single = tall;
    // tall screens have no room beside the laptop, so there the nameplate stays in front of it
    plate.position.set(tall ? 0.1 : 3.1, 0, tall ? 3.3 : -1.7);
    plate.rotation.y = tall ? 0 : -0.06;
    plate.scale.setScalar(tall ? 0.76 : 1);
    plateGain = tall ? 1 : 1.5; // beside the laptop it is out of the lamp's reach
    const s = tall ? [-1.8, 0.75] : [-2.12, -0.42];
    knob.group.position.set(s[0], 0, s[1]);
    knob.group.rotation.y = tall ? 1.35 : 0.5;
    knob.group.scale.setScalar(tall ? 0.95 : 1);
    knob.route(tall ? [s, [-1.86, 0.3], [-2.0, -0.6], [-1.6, -2.1]] : [s, [-2.45, -0.28], [-2.75, -0.7], [-2.5, -1.2], [-2.6, -1.7]]);
    pens.position.set(tall ? -2.2 : -4.3, 0, tall ? -2.6 : -1.7);
    lamp.group.position.set(tall ? -1.3 : -2.85, 0, tall ? -2.3 : -1.95);
    // the vines start at whatever the camera sees as its top edge, at their depth
    const depth = tall ? -2.2 : -1.7;
    camera.position.copy(startTarget).addScaledVector(startDir, startDist);
    camera.lookAt(startTarget);
    camera.updateMatrixWorld();
    const edge = (x, y) => {
      pt.set(x, y, 0.5).unproject(camera).sub(camera.position);
      return pt.multiplyScalar((depth - camera.position.z) / pt.z).add(camera.position).clone();
    };
    const corner = edge(1, 1);
    vines.group.position.z = depth;
    vines.place({ top: corner.y, half: corner.x, height: corner.y - edge(1, -1).y }, tall);
    spot.position.copy(lamp.at).add(lamp.group.position);
    spot.target.position.set(tall ? 0.2 : 0.1, 0, tall ? 0.9 : 0.6);
    wall.uniforms.lamp.value.copy(spot.position);
    shadowLid = -1;
    // the whole display and its notch and corners in page pixels, for the live screen lying on top of it
    const unit = w / rw;
    return { notch: [NOTCH[0] * unit, NOTCH[1] * unit], corner: CORNER * unit, full: [SW * unit, SH * unit] };
  };

  // near = 1: a close-up of Bemo in the dark, the same shot as his portrait on the loading screen (scripts/bemo-portrait.mjs)
  const render = ({ lid, down, dolly, on, power, near = 0, peek, px, py, time }) => {
    beam.intensity = 0.22 + 0.2 * near; // a trace stays so dark objects keep their edges
    bemo.stage(near);
    const step = Math.min(0.05, Math.max(0, time - lastTime));
    lastTime = time;
    bulb += ((lampOn ? 1 : 0) - bulb) * (1 - Math.exp(-step * 11)); // a warm bulb takes a moment
    const switching = Math.abs((lampOn ? 1 : 0) - bulb) > 0.004;
    if (!switching) bulb = lampOn ? 1 : 0;
    const lit = power * bulb;
    leafLights.forEach(l => (l.nearGain.value = 2.2 * power + 4.6 * lit));
    const lowering = vines.update(time, step, down);
    knob.rocker.rotation.z = 0.32 * (0.5 - bulb); // pressed down on the side that is active
    knob.dot.material.color.copy(knob.dotColor).multiplyScalar(1 - 0.55 * bulb);
    wall.uniforms.bulb.value = lit;
    plateLights.forEach(l => (l.nearGain.value = (1.5 * power + 9 * lit) * plateGain));
    spot.intensity = 200 * lit;
    wall.uniforms.power.value = power;
    lamp.light.color.lerpColors(frosted, bulbColor, lit);
    laptop.lid.rotation.x = -LID_OPEN * lid;
    layBook();
    if (book.pose(peek)) renderer.shadowMap.needsUpdate = true;
    const peeking = peek !== peeked;
    peeked = peek;
    if (Math.abs(lid - shadowLid) > 0.002) {
      renderer.shadowMap.needsUpdate = true;
      shadowLid = lid;
    }
    look[0] = THREE.MathUtils.clamp((px - (bemoAt[0] / w) * 2 + 1) * 0.9, -1, 1) * (1 - near);
    look[1] = THREE.MathUtils.clamp((py - (bemoAt[1] / h) * 2 + 1) * 0.9, -1, 1) * (1 - near);
    const life = bemo.update(time, look, bemoYaw);
    if (life.turning) renderer.shadowMap.needsUpdate = true;
    laptop.display.material.color.copy(idle).multiplyScalar(on);
    screenLight.intensity = on * 0.9;
    mug.steam.material.uniforms.t.value = time;

    // End pose: straight in front of the display, exactly far enough for the rectangle to fill the view
    endTarget.set(0, laptop.lid.position.y + SZ * Math.sin(LID_OPEN), laptop.lid.position.z + SZ * Math.cos(LID_OPEN));
    endDir.set(0, -Math.cos(LID_OPEN), Math.sin(LID_OPEN));
    target.lerpVectors(startTarget, endTarget, Math.min(1, dolly * 1.6) ** 0.9 * (2 - Math.min(1, dolly * 1.6) ** 0.9));
    dir.lerpVectors(startDir, endDir, dolly).normalize();
    const endDist = rh / (2 * TAN);
    camera.position.copy(target).addScaledVector(dir, startDist * (endDist / startDist) ** dolly);
    if (near > 0) {
      const s = bemo.group.scale.x;
      const turn = bemoYaw + CLOSE.side;
      pt.copy(bemo.group.position);
      pt.y += 0.47 * s;
      target.lerp(pt, near);
      pt.x += Math.sin(turn) * Math.cos(CLOSE.up) * CLOSE.away * s;
      pt.y += Math.sin(CLOSE.up) * CLOSE.away * s;
      pt.z += Math.cos(turn) * Math.cos(CLOSE.up) * CLOSE.away * s;
      camera.position.lerp(pt, near);
    }
    camera.lookAt(target);
    camera.updateMatrixWorld();
    mug.steam.rotation.y = -mug.group.rotation.y;
    scene.updateMatrixWorld();
    renderer.render(scene, camera);

    // where the lamp's light falls on the wall, for the page's own glow
    pt.set(spot.position.x, spot.position.y - 0.2, -3.4).project(camera);
    const lampAt = [((pt.x + 1) / 2) * w, ((1 - pt.y) / 2) * h, startDist / camera.position.distanceTo(target)];

    // where the things you can press are
    bemoAt = onScreen(bemo.middle.getWorldPosition(pt), bemo.group.scale.x);
    const spots = { lampAt, bemoAt, knobAt: onScreen(pt.copy(knob.group.position), knob.group.scale.x), shadeAt: onScreen(pt.copy(spot.position)), lit, bookAt: onScreen(pt.copy(deskPose.at), deskPose.scale), busy: life.busy || switching || lowering || peeking };

    if (on <= 0) return { ...spots, quad: null };
    const quad = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, y]) => {
      pt.set((x * rw) / 2, -0.002, SZ + (y * rh) / 2).applyMatrix4(laptop.lid.matrixWorld).project(camera);
      return [((pt.x + 1) / 2) * w, ((1 - pt.y) / 2) * h];
    });
    return { ...spots, quad };
  };

  // The desk without its notebook, painted onto 2D canvases (any size). Called with the settings of the last render.
  const snapshot = (canvases, settings) => {
    alone(false);
    book.group.visible = false;
    renderer.shadowMap.needsUpdate = true;
    render(settings);
    canvases.forEach(([c, k]) => {
      c.width = Math.round(canvas.width * k);
      c.height = Math.round(canvas.height * k);
      c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height);
    });
    book.group.visible = true;
  };
  const alone = on => scene.children.forEach(o => { if (!o.isLight && o !== book.group && o !== spot.target) o.visible = !on; });

  // Draw only the notebook. lift: 0 on the desk … 1 in front of the camera. Returns the open book's size in CSS pixels.
  const lampSpot = new THREE.Vector3();
  const lampAim = new THREE.Vector3();
  const reading = { spot: new THREE.Vector3(), color: new THREE.Color('#fff0dc') };
  const lampColor = spot.color.clone();
  const right = new THREE.Vector3();
  const up = new THREE.Vector3();
  const back = new THREE.Vector3();
  const basis = new THREE.Matrix4();
  const tilt = new THREE.Quaternion();
  const read = ({ lift, at, side }) => {
    alone(true);
    camera.matrixWorld.extractBasis(right, up, back);
    const wide = single ? BOOK.page : 2 * BOOK.width;
    const roomX = (w - (single ? 28 : 160)) / w;
    const roomY = (h - (single ? 190 : 150)) / h;
    const dist = Math.max(wide / (2 * TAN * camera.aspect * roomX), BOOK.height / (2 * TAN * roomY));
    readPose.at.copy(camera.position).addScaledVector(back, -dist).addScaledVector(up, 2 * TAN * dist * (single ? 0.012 : 0.022));
    basis.makeBasis(right, back, pt.copy(up).negate());
    readPose.turn.setFromRotationMatrix(basis).multiply(tilt.setFromAxisAngle(pt.set(1, 0, 0), single ? -0.05 : -0.13));

    const g = book.group;
    g.position.lerpVectors(deskPose.at, readPose.at, lift);
    g.position.y += Math.sin(Math.PI * lift) * 0.35;
    g.quaternion.slerpQuaternions(deskPose.turn, readPose.turn, lift);
    g.scale.setScalar(THREE.MathUtils.lerp(deskPose.scale, 1, lift));
    bookBlob.material.opacity = Math.max(0, 1 - lift * 5);
    book.pose(at, single ? side : 0);
    const soon = Math.min(1, lift * 1.8); // the change of light is over before the book fills the view
    book.shade(soon);

    // the lamp's light becomes a calm reading light over the reader's left shoulder
    lampSpot.copy(lamp.at).add(lamp.group.position);
    lampAim.set(single ? 0.2 : 0.1, 0, single ? 0.9 : 0.6);
    reading.spot.copy(readPose.at).addScaledVector(back, 3.4).addScaledVector(up, 1.9).addScaledVector(right, -1.7);
    spot.position.lerpVectors(lampSpot, reading.spot, lift);
    spot.target.position.lerpVectors(lampAim, readPose.at, lift);
    spot.color.lerpColors(lampColor, reading.color, lift);
    spot.intensity = THREE.MathUtils.lerp(200 * bulb, READING_LIGHT, soon);
    renderer.shadowMap.needsUpdate = true;
    scene.updateMatrixWorld();
    renderer.render(scene, camera);
    return [(wide / (2 * TAN * dist)) * h, (BOOK.height / (2 * TAN * dist)) * h];
  };

  // Put the notebook back: the next render() draws the whole desk again
  const putBack = () => {
    alone(false);
    bookBlob.material.opacity = 1;
    book.shade(0);
    spot.position.copy(lamp.at).add(lamp.group.position);
    spot.target.position.set(single ? 0.2 : 0.1, 0, single ? 0.9 : 0.6);
    spot.color.copy(lampColor);
    renderer.shadowMap.needsUpdate = true;
  };
  const writeBook = (onPage = () => {}) => book.write(single, small ? 900 : 1035, async map => {
    renderer.initTexture(map);
    onPage();
    await breathe();
  });

  const dispose = () => {
    scene.traverse(o => {
      o.geometry?.dispose();
      if (o.material) {
        for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) o.material[k]?.dispose();
        o.material.dispose();
      }
    });
    env.dispose();
    spot.shadow.map?.dispose();
    renderer.dispose();
  };

  // Get everything onto the graphics card in small steps, long before the desk is on screen
  const all = [...scene.children];
  for (const [i, o] of all.entries()) {
    await renderer.compileAsync(o, camera, scene);
    onStep(0.5 + (0.35 * (i + 1)) / all.length);
    await breathe();
  }
  const textures = new Set();
  scene.traverse(o => o.material && ['map', 'normalMap', 'roughnessMap', 'metalnessMap'].forEach(k => o.material[k] && textures.add(o.material[k])));
  let sent = 0;
  for (const t of textures) {
    await t.image.decode?.().catch(() => {});
    renderer.initTexture(t);
    onStep(0.85 + (0.15 * ++sent) / textures.size);
    await breathe();
  }

  return { resize, render, snapshot, read, putBack, writeBook, dispose, setQuality, setLamp, bemo, camera, sheets: SHEETS, isSingle: () => single };
}
