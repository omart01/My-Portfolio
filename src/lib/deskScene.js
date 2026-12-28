// The desk under the wall: laptop, coffee and pen holder modelled in code, plus a scanned lamp,
// plants and walnut top, in front of a slatted wood wall lit from below by a hidden warm strip.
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

// Wooden slats with a warm LED strip hidden behind the desk's back edge. The strip's light is computed in the
// shader, so it costs no real lights. The wall dissolves towards the top of the view into the page's own wall.
const WALL_Z = -3.75;
function buildWall(wood) {
  const uniforms = { map: { value: wood }, power: { value: 0 }, viewH: { value: 1 }, lamp: { value: new THREE.Vector3() } };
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
    fragmentShader: `uniform sampler2D map; uniform float power, viewH; uniform vec3 lamp;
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
        c += mix(wood, vec3(0.02), back) * vec3(1.0, 0.7, 0.42) * 0.75 * exp(-dot(d, d) * 0.32) * power;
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
  backing.renderOrder = -2;
  slats.renderOrder = -1;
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
  const [map, normalMap, roughnessMap, shape, lampColor, lampNormal, lampArm, plant, leafColor, leafNormal, leafRough] = await Promise.all([
    wood('color', true), wood('normal'), wood('rough'),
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
  return { wood: { map, normalMap, roughnessMap }, leaves: unpack(plant.default), leaf, lamp: new THREE.Group().add(body, bulb), bulb };
}

function setupLamp(model, bulb) {
  const g = new THREE.Group();
  model.scale.setScalar(5);
  model.rotation.y = THREE.MathUtils.degToRad(-150); // turned towards the viewer, so the lit inside shows
  g.add(model);
  model.traverse(m => (m.userData.noShadow = true)); // the light starts inside it
  g.updateMatrixWorld(true);
  const at = new THREE.Box3().setFromObject(bulb).getCenter(new THREE.Vector3());
  const inner = new THREE.PointLight('#ffbf80', 0, 1.6, 2); // lights the inside of the shade
  inner.position.copy(at);
  inner.position.y -= 0.12;
  g.add(inner);
  return { group: g, bulb, inner, at };
}

export async function createDesk(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const assets = await loadAssets(renderer.capabilities.getMaxAnisotropy()).catch(e => {
    renderer.dispose();
    throw e;
  });

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 60);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  scene.environment = env;
  scene.environmentIntensity = 0.16;

  // Desk top: its back edge meets the page's wall, its front runs under the camera
  const desk = new THREE.Mesh(new THREE.BoxGeometry(44, 0.3, 18), std('#80604a', 0.8, 0, assets.wood));
  desk.position.set(0, -0.15, 5.6);
  desk.receiveShadow = true;
  scene.add(desk);

  const laptop = buildLaptop();
  const mug = buildMug();
  const pens = buildPens();
  const lamp = setupLamp(assets.lamp, assets.bulb);
  const plantRight = buildPlant(assets.leaves, assets.leaf, 3.3, 0.4);
  const plantLeft = buildPlant(assets.leaves, assets.leaf, 4.2, 2.6);
  const wall = buildWall(assets.wood.map);
  scene.add(wall.group);
  const things = [laptop.group, mug.group, pens, lamp.group, plantRight, plantLeft];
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
  blob(plantRight, 1.9, 1.9);
  blob(plantLeft, 1.9, 1.9);

  // Lamp light on the desk, and the page's cool beam from the top right
  const spot = new THREE.SpotLight('#ffc78a', 200, 0, 0.98, 0.75, 2);
  spot.castShadow = true;
  spot.shadow.mapSize.set(2048, 2048);
  spot.shadow.camera.near = 0.8; // starts outside the shade
  spot.shadow.bias = -0.0004;
  spot.shadow.normalBias = 0.02;
  spot.shadow.radius = 5;
  scene.add(spot, spot.target);
  const beam = new THREE.DirectionalLight('#7f9cff', 0.7);
  beam.position.set(8, 7, -3);
  scene.add(beam);
  const strip = new THREE.DirectionalLight('#ff8a3c', 0); // the LED strip catching edges from behind
  strip.position.set(0, 1.6, -6);
  scene.add(strip);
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
    lamp.group.position.set(tall ? -1.5 : -3.0, 0, tall ? -2.4 : -1.9);
    plantRight.position.set(tall ? 2.35 : 4.75, 0, tall ? -2.7 : -1.9);
    plantLeft.position.set(tall ? -2.75 : -5.0, 0, tall ? -2.75 : -2.5);
    plantLeft.scale.setScalar(tall ? 0.75 : 1); // keeps its leaves clear of the screen
    wall.uniforms.viewH.value = renderer.domElement.height;
    spot.position.copy(lamp.at).add(lamp.group.position);
    spot.target.position.set(tall ? 0.2 : 0.1, 0, tall ? 0.9 : 0.6);
    wall.uniforms.lamp.value.copy(spot.position);
    shadowLid = -1;
  };

  const render = ({ lid, dolly, on, power, beam: beamLeft, px, py, time }) => {
    beam.intensity = 0.22 + 0.48 * beamLeft; // a trace stays so dark objects keep their edges
    spot.intensity = 200 * power;
    strip.intensity = 1.5 * power;
    wall.uniforms.power.value = power;
    lamp.inner.intensity = 5 * power;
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
        for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) o.material[k]?.dispose();
        o.material.dispose();
      }
    });
    env.dispose();
    spot.shadow.map?.dispose();
    renderer.dispose();
  };

  return { resize, render, dispose };
}
