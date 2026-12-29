// The desk under the wall: laptop, coffee and pen holder modelled in code, plus a scanned lamp,
// plants and walnut top, in front of a slatted wood wall lit from below by a hidden warm strip.
// render() draws a frame and returns where the lamp glows on the wall and where the page-shaped rectangle on the
// laptop's display lands in CSS pixels (TL, TR, BR, BL), so live HTML can be warped onto it.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildBemo } from './bemo';

export const PAPER = '#f1f0ed';
const FOV = 30;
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
        vec2 d = (p.xy - lamp.xy) * vec2(0.8, 1.0);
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

function buildPlant(geometry, material, scale, turn) {
  const g = new THREE.Group();
  const v = (x, y) => new THREE.Vector2(x, y);
  const pot = new THREE.Mesh(
    new THREE.LatheGeometry([v(0, 0), v(0.44, 0), v(0.47, 0.03), v(0.6, 0.98), v(0.6, 1.03), v(0.57, 1.05), v(0.54, 1.02), v(0.53, 0.9), v(0, 0.9)], 56),
    std('#26272c', 0.55, 0.1)
  );
  const leaves = new THREE.Mesh(geometry, material);
  leaves.scale.setScalar(scale);
  leaves.position.y = 0.88;
  leaves.rotation.y = turn;
  g.add(pot, leaves);
  return g;
}

// Scanned lamp, leaves and walnut: Poly Haven (CC0), see public/desk
function unpack(part) {
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Int16Array(bytes(part.position)), 3, true));
  g.setAttribute('normal', new THREE.BufferAttribute(new Int16Array(bytes(part.normal)), 3, true));
  g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(bytes(part.uv)), 2, true));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(part.index)), 1));
  return g;
}

const DESK = `${import.meta.env.BASE_URL}desk/`;
async function loadAssets(maxAnisotropy) {
  const tex = new THREE.TextureLoader();
  const skin = (name, color) =>
    tex.loadAsync(`${DESK}${name}.webp`).then(t => {
      t.flipY = false;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 4;
      if (color) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    });
  const wood = (name, color) =>
    tex.loadAsync(`${DESK}wood-${name}.webp`).then(t => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(5, 2); // whole boards of about 90 cm
      t.anisotropy = Math.min(8, maxAnisotropy);
      if (color) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    });
  const [map, roughnessMap, shape, lampColor, lampNormal, lampArm, plant, leafColor, leafNormal, leafRough] = await Promise.all([
    wood('color', true), wood('rough'),
    import('./lampGeometry'), skin('lamp-color', true), skin('lamp-normal'), skin('lamp-arm'),
    import('./plantGeometry'), skin('leaf-color', true), skin('leaf-normal'), skin('leaf-rough')
  ]);
  const body = new THREE.Mesh(
    unpack(shape.default.body),
    new THREE.MeshStandardMaterial({ map: lampColor, normalMap: lampNormal, roughnessMap: lampArm, metalnessMap: lampArm, aoMap: lampArm, metalness: 1, roughness: 1, side: THREE.DoubleSide })
  );
  body.material.normalScale.y = -1; // glTF tangent space without stored tangents
  const bulb = new THREE.Mesh(unpack(shape.default.bulb), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.6, 2.1) }));
  const leaf = new THREE.MeshStandardMaterial({ map: leafColor, normalMap: leafNormal, roughnessMap: leafRough, color: new THREE.Color(1.35, 1.6, 1.3), side: THREE.DoubleSide });
  leaf.normalScale.y = -1;
  return { wood: { map, roughnessMap }, leaves: unpack(plant.default), leaf, lamp: new THREE.Group().add(body, bulb), bulb };
}

function setupLamp(model, bulb) {
  const body = model.children[0];
  const g = new THREE.Group();
  model.scale.setScalar(5);
  model.rotation.y = THREE.MathUtils.degToRad(-150); // turned towards the viewer, so the lit inside shows
  g.add(model);
  model.traverse(m => (m.userData.noShadow = true)); // the light starts inside it
  g.updateMatrixWorld(true);
  const at = new THREE.Box3().setFromObject(bulb).getCenter(new THREE.Vector3());
  const inner = nearLight(body.material, '#ffbf80', 1.6); // lights the inside of the shade
  inner.nearAt.value.copy(at).y -= 0.12;
  return { group: g, bulb, inner, at };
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

export async function createDesk(canvas) {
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

  const laptop = buildLaptop(env);
  await breathe();
  const mug = buildMug();
  const pens = buildPens();
  const lamp = setupLamp(assets.lamp, assets.bulb);
  const knob = buildSwitch(env);
  const plantRight = buildPlant(assets.leaves, assets.leaf, 3.3, 0.4);
  const plantLeft = buildPlant(assets.leaves, assets.leaf, 4.2, 2.6);
  const bemo = buildBemo({ std, roundRect, env });
  const wall = buildWall(assets.wood.map);
  await breathe();
  scene.add(wall.group);
  const things = [laptop.group, mug.group, pens, lamp.group, plantRight, plantLeft, bemo.group, knob.group, knob.cable];
  things.forEach(o => {
    o.traverse(m => {
      if (!m.isMesh) return;
      m.castShadow = m !== mug.steam && m !== lamp.bulb && !m.userData.noShadow;
      m.receiveShadow = m.castShadow;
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
  };
  blob(laptop.group, W * 1.3, D * 1.35);
  blob(mug.group, 1.25, 1.25);
  blob(pens, 1.3, 1.3);
  blob(lamp.group, 0.9, 0.9);
  blob(bemo.group, 1.7, 1.1);
  blob(plantRight, 1.9, 1.9);
  blob(plantLeft, 1.9, 1.9);

  // Lamp light on the desk, and the page's cool beam from the top right
  const spot = new THREE.SpotLight('#ffc78a', 200, 0, 0.98, 0.75, 2);
  spot.castShadow = true;
  spot.shadow.mapSize.setScalar(small ? 1024 : 2048);
  spot.shadow.camera.near = 0.8; // starts outside the shade
  spot.shadow.bias = -0.0004;
  spot.shadow.normalBias = 0.02;
  spot.shadow.radius = 5;
  scene.add(spot, spot.target);
  const beam = new THREE.DirectionalLight('#7f9cff', 0.7);
  beam.position.set(8, 7, -3);
  scene.add(beam);
  // the LED strip catching the leaves from behind
  const strip = nearLight(assets.leaf, '#ff8a3c', 3);
  strip.nearAt.value.set(0, 0.42, -1.1);
  const screenLight = new THREE.PointLight('#f4f1ea', 0, 9, 2);
  screenLight.position.set(0, 1.25, -0.4);
  scene.add(screenLight);

  let w = 1;
  let h = 1;
  let startDist = 12;
  let rw = SW; // the page-shaped rectangle on the display
  let rh = SH;
  let shadowLid = -1;
  let bemoYaw = 0;
  let sawLid = false; // Bemo has noticed the laptop opening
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
  const setLamp = on => {
    lampOn = on;
    bemo.show(on ? ['smile', 1.6] : ['wow', 0.9], ['calm', 0.1]);
  };
  const bulbColor = lamp.bulb.material.color.clone();
  const startTarget = new THREE.Vector3();
  const startDir = new THREE.Vector3();
  const endTarget = new THREE.Vector3();
  const endDir = new THREE.Vector3();
  const target = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const pt = new THREE.Vector3();
  const paper = new THREE.Color(PAPER);

  // Drawing resolution, relative to the best this screen gets
  let quality = 1;
  const setQuality = q => {
    quality = q;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75) * q);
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
    startDist = Math.max(11.6, (tall ? 4.9 : 8.6) / (2 * TAN * a));
    startTarget.set(0, tall ? 1.5 : 1.3, -0.4);
    startDir.set(0, tall ? 0.36 : 0.26, 1).normalize();
    mug.group.position.set(tall ? 1.35 : 2.75, 0, tall ? 2.1 : 0.75);
    mug.group.rotation.y = -0.5;
    bemo.group.position.set(tall ? -1.15 : -2.6, 0, tall ? 2.2 : 1);
    bemo.group.scale.setScalar(tall ? 0.72 : 0.74);
    bemoYaw = tall ? 0.12 : 0.34;
    const s = tall ? [0.12, 2.4] : [-2.12, -0.42];
    knob.group.position.set(s[0], 0, s[1]);
    knob.group.rotation.y = tall ? 0.12 : 0.5;
    knob.group.scale.setScalar(tall ? 0.95 : 1);
    knob.route(tall ? [s, [-0.35, 2.2], [-0.8, 1.72], [-1.5, 1.6], [-2.3, 1.2], [-2.6, 0.5], [-1.6, -2.3]] : [s, [-2.45, -0.28], [-2.75, -0.7], [-2.5, -1.3], [-2.95, -1.8]]);
    pens.position.set(tall ? 1.5 : 2.95, 0, tall ? -2.35 : -1.55);
    lamp.group.position.set(tall ? -1.5 : -3.0, 0, tall ? -2.4 : -1.9);
    plantRight.position.set(tall ? 2.35 : 4.75, 0, tall ? -2.7 : -1.9);
    plantLeft.position.set(tall ? -2.75 : -5.0, 0, tall ? -2.75 : -2.5);
    plantLeft.scale.setScalar(tall ? 0.75 : 1); // keeps its leaves clear of the screen
    spot.position.copy(lamp.at).add(lamp.group.position);
    spot.target.position.set(tall ? 0.2 : 0.1, 0, tall ? 0.9 : 0.6);
    wall.uniforms.lamp.value.copy(spot.position);
    shadowLid = -1;
    // the display's notch and corners in page pixels, for the live page lying on top of it
    const unit = w / rw;
    return { notch: [NOTCH[0] * unit, Math.max(0, NOTCH[1] - (SH - rh) / 2) * unit], corner: rw > SW - 0.01 ? CORNER * unit : 0 };
  };

  const render = ({ lid, dolly, on, power, beam: beamLeft, px, py, time }) => {
    beam.intensity = 0.22 + 0.48 * beamLeft; // a trace stays so dark objects keep their edges
    const step = Math.min(0.05, Math.max(0, time - lastTime));
    lastTime = time;
    bulb += ((lampOn ? 1 : 0) - bulb) * (1 - Math.exp(-step * 11)); // a warm bulb takes a moment
    const switching = Math.abs((lampOn ? 1 : 0) - bulb) > 0.004;
    if (!switching) bulb = lampOn ? 1 : 0;
    const lit = power * bulb;
    knob.rocker.rotation.z = 0.32 * (0.5 - bulb); // pressed down on the side that is active
    knob.dot.material.color.copy(knob.dotColor).multiplyScalar(1 - 0.55 * bulb);
    wall.uniforms.bulb.value = lit;
    spot.intensity = 200 * lit;
    strip.nearGain.value = 2.6 * power;
    wall.uniforms.power.value = power;
    lamp.inner.nearGain.value = 5 * lit;
    lamp.bulb.material.color.copy(bulbColor).multiplyScalar(0.12 + 0.88 * lit);
    laptop.lid.rotation.x = -LID_OPEN * lid;
    if (Math.abs(lid - shadowLid) > 0.002) {
      renderer.shadowMap.needsUpdate = true;
      shadowLid = lid;
    }
    // Bemo follows the pointer, but the laptop opening is more interesting
    if (lid > 0.05 && lid < 0.95) {
      if (!sawLid) bemo.show(['wow', 0.8], ['smile', 1.6]);
      sawLid = true;
    } else if (lid === 0) sawLid = false;
    const glance = lid > 0.05 && lid < 0.95 ? 1 : 0;
    look[0] = glance ? 0.9 : THREE.MathUtils.clamp((px - (bemoAt[0] / w) * 2 + 1) * 0.9, -1, 1);
    look[1] = glance ? -0.1 : THREE.MathUtils.clamp((py - (bemoAt[1] / h) * 2 + 1) * 0.9, -1, 1);
    const life = bemo.update(time, look, bemoYaw);
    if (life.turning) renderer.shadowMap.needsUpdate = true;
    laptop.display.material.color.copy(paper).multiplyScalar(on);
    screenLight.intensity = on * 1.6;
    mug.steam.material.uniforms.t.value = time;

    // End pose: straight in front of the display, exactly far enough for the rectangle to fill the view
    endTarget.set(0, laptop.lid.position.y + SZ * Math.sin(LID_OPEN), laptop.lid.position.z + SZ * Math.cos(LID_OPEN));
    endDir.set(0, -Math.cos(LID_OPEN), Math.sin(LID_OPEN));
    target.lerpVectors(startTarget, endTarget, Math.min(1, dolly * 1.6) ** 0.9 * (2 - Math.min(1, dolly * 1.6) ** 0.9));
    dir.lerpVectors(startDir, endDir, dolly).normalize();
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

    // where the things you can press are
    bemoAt = onScreen(bemo.middle.getWorldPosition(pt), bemo.group.scale.x);
    const spots = { lampAt, bemoAt, knobAt: onScreen(pt.copy(knob.group.position), knob.group.scale.x), shadeAt: onScreen(pt.copy(spot.position)), lit, busy: life.busy || switching };

    if (on <= 0) return { ...spots, quad: null };
    const quad = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, y]) => {
      pt.set((x * rw) / 2, -0.002, SZ + (y * rh) / 2).applyMatrix4(laptop.lid.matrixWorld).project(camera);
      return [((pt.x + 1) / 2) * w, ((1 - pt.y) / 2) * h];
    });
    return { ...spots, quad };
  };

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
  for (const o of [...scene.children]) {
    await renderer.compileAsync(o, camera, scene);
    await breathe();
  }
  const textures = new Set();
  scene.traverse(o => o.material && ['map', 'normalMap', 'roughnessMap', 'metalnessMap'].forEach(k => o.material[k] && textures.add(o.material[k])));
  for (const t of textures) {
    await t.image.decode?.().catch(() => {});
    renderer.initTexture(t);
    await breathe();
  }

  return { resize, render, dispose, setQuality, setLamp, bemo };
}
