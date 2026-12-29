// The little robot on the desk. Its face is a 40 × 34 dot display: every expression is a function that says which
// dots are lit, and each dot eases towards its new value, so faces melt into one another.
import * as THREE from 'three';

const GX = 40;
const GY = 34;
const EYE = 6.1; // half the distance between the eyes, in dots

// Eye shapes. x points outwards from the middle of the face, y points down; both measured from the eye's centre.
const oval = (x, y, w, h) => Math.abs(x / w) ** 2.8 + Math.abs(y / h) ** 2.8 < 1;
const bar = (x, y, half, slope) => Math.abs(x) < half && Math.abs(y - slope * x) < 1.05;
const arch = (x, y, half, lift) => Math.abs(x) < half && Math.abs(y + lift - (lift * 2 * x * x) / (half * half)) < 1.1;

// (x, y) from the middle of the face; e = outward x from the nearer eye; open = 0…1 while blinking
const FACES = {
  calm: (x, y, e, open) => oval(e, y, 3.3, 4.9 * open),
  smile: (x, y, e, open) => (oval(e, y + 1, 3.3, 4.6 * open) && y < 1.6) || (Math.abs(x) < 4 && Math.abs(y - 6.2 + (x * x) / 14) < 0.9),
  joy: (x, y, e) => arch(e, y, 4.2, 1.6) || (Math.abs(x) < 3.6 && y > 4.4 && y < 7.6 - (x * x) / 5),
  wink: (x, y, e, open) => (x < 0 ? oval(e, y, 3.3, 4.9 * open) : arch(e, y, 4.2, 1.4)) || (Math.abs(x) < 3.4 && Math.abs(y - 7 + (x * x) / 9) < 0.9),
  wow: (x, y, e) => oval(e, y + 1, 4, 5.8) || Math.hypot(x, y - 8.4) < 1.7,
  doubt: (x, y, e, open) => bar(e, y + 4.6, 3.8, -0.36) || (oval(e, y - 1, 3.1, 4.4 * open) && y > -0.4),
  angry: (x, y, e) => bar(e, y + 4.6, 4.8, -0.5) || (oval(e, y, 3.7, 4.6) && y > -0.6 - 0.36 * e) || arch(x, y - 8.2, 4, 1.4),
  asleep: (x, y, e) => Math.abs(e) < 4 && Math.abs(y - 1) < 0.9
};
const CUP = ['..........#...', '...#.....#....', '....#....#....', '...#......#...', '...#.....#....', '..............', '###########...', '##############', '###########..#', '###########..#', '#############.', '.#########....', '..#######.....'];
const ASK = ['.###.', '#...#', '....#', '..##.', '..#..', '.....', '..#..'];
const at = (art, x, y) => art[Math.round(y)]?.[Math.round(x)] === '#';
FACES.coffee = (x, y, e, open, time) => {
  const drift = y < -1 ? Math.round(Math.sin(time * 3 + y)) * 0.8 : 0;
  return at(CUP, x + 11 + drift, y + 6) || at(ASK, x - 6, y + 1);
};

export function buildBot({ std, roundRect, env }) {
  const group = new THREE.Group();
  const shell = (color, roughness) => std(color, roughness, 0.1, { envMap: env, envMapIntensity: 0.55 });
  const dark = shell('#2b2c30', 0.5);
  const squircle = (w, h, n) =>
    new THREE.Shape(Array.from({ length: 88 }, (_, i) => {
      const a = (i / 88) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      return new THREE.Vector2((Math.sign(c) * Math.abs(c) ** (2 / n) * w) / 2, (Math.sign(s) * Math.abs(s) ** (2 / n) * h) / 2);
    }));
  const block = (shape, depth, edge, material, x, y, z) => {
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: depth - 2 * edge, bevelThickness: edge, bevelSize: edge, bevelOffset: -edge, bevelSegments: 5, curveSegments: 16 }), material);
    m.position.set(x, y, z + edge);
    return m;
  };

  // Stand
  const foot = block(roundRect(0.62, 0.5, 0.15), 0.06, 0.02, dark, 0, 0, 0);
  foot.geometry.rotateX(-Math.PI / 2);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.3, 28), dark);
  neck.position.y = 0.18;
  group.add(foot, neck);

  // Head: body, camera pill, display
  const head = new THREE.Group();
  head.position.y = 0.74;
  const front = 0.17;
  head.add(block(squircle(1.4, 0.955, 3.7), 0.36, 0.07, dark, 0, 0, -0.19));
  head.add(block(roundRect(0.315, 0.78, 0.155), 0.07, 0.03, shell('#35363b', 0.45), -0.477, 0, front - 0.02));
  const lensAt = new THREE.Vector3(-0.477, 0.25, front + 0.05);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.02, 40).rotateX(Math.PI / 2), std('#0a0a0c', 0.35, 0.3));
  ring.position.copy(lensAt);
  const lens = new THREE.Mesh(new THREE.SphereGeometry(0.076, 32, 16).scale(1, 1, 0.35), new THREE.MeshPhysicalMaterial({ color: '#05060c', roughness: 0.08, envMap: env, envMapIntensity: 1.6 }));
  lens.position.copy(lensAt).z += 0.008;
  const led = new THREE.Mesh(new THREE.CircleGeometry(0.021, 24), new THREE.MeshBasicMaterial({ color: '#b4ff14', toneMapped: false }));
  led.position.set(-0.477, 0.105, front + 0.052);
  head.add(ring, lens, led);
  head.add(block(squircle(0.95, 0.82, 4), 0.07, 0.03, std('#08080a', 0.3, 0.2, { envMap: env, envMapIntensity: 0.7 }), 0.222, 0, front - 0.02));

  const cells = new Uint8Array(GX * GY);
  const dots = new THREE.DataTexture(cells, GX, GY, THREE.RedFormat);
  dots.needsUpdate = true;
  const face = new THREE.Mesh(
    new THREE.ShapeGeometry(squircle(0.88, 0.75, 4)),
    new THREE.ShaderMaterial({
      uniforms: { dots: { value: dots } },
      vertexShader: 'varying vec2 u; void main(){ u = position.xy / vec2(0.88, 0.75) + 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D dots; varying vec2 u;
        void main(){
          vec2 g = u * vec2(${GX}.0, ${GY}.0);
          float px = fwidth(g.x);
          float r = length(fract(g) - 0.5);
          // round dots up close; when they get smaller than the pixels, their average brightness instead
          float dot = mix(1.0 - smoothstep(0.42 - px * 0.5, 0.42 + px * 0.5, r), 0.62, smoothstep(0.35, 0.75, px));
          float lit = texture2D(dots, u).r;
          float edge = pow(abs(u.x * 2.0 - 1.0), 4.0) + pow(abs(u.y * 2.0 - 1.0), 4.0);
          float glare = smoothstep(0.62, 0.95, edge) * smoothstep(0.72, 0.95, u.y) * 0.1;
          gl_FragColor = vec4(vec3(0.006) + glare + vec3(0.95, 0.97, 1.0) * lit * dot, 1.0);
          #include <colorspace_fragment>
        }`
    })
  );
  face.position.set(0.222, 0, front + 0.0515);
  head.add(face);
  group.add(head);
  [ring, lens, led, face].forEach(m => (m.userData.noShadow = true));

  // ---- behaviour ----
  let mood = 'calm';
  let moodEnds = 0;
  let queue = [];
  let hover = false;
  let pokes = [];
  let now = 0;
  let awake = 0; // last time something happened
  let slept = false;
  let hop = 0; // vertical spring
  let hopSpeed = 0;
  let shake = 0;
  let blinkAt = 2;
  let twinkle = 0; // which happy reaction comes next
  let yaw = 0;
  let pitch = 0;
  let eyeX = 0;
  let eyeY = 0;
  const lit = new Float32Array(GX * GY);

  const show = (...steps) => { // [mood, seconds], …
    queue = steps;
    moodEnds = 0;
  };
  const wake = () => {
    if (slept) show(['wow', 0.7], ['calm', 0.1]);
    slept = false;
    awake = now;
  };
  const poke = () => {
    wake();
    pokes = [...pokes.filter(t => now - t < 3), now];
    hopSpeed = 1.5;
    if (pokes.length > 4) {
      shake = 1;
      show(['angry', 2.2], ['doubt', 1.6]);
    } else show([['joy', 1.5], ['wink', 1.4], ['wow', 1.1]][twinkle++ % 3]);
  };

  // look = [-1…1, -1…1] towards the pointer (right, down); returns true while something on it is moving
  const update = (time, look, baseYaw) => {
    const dt = Math.min(0.05, Math.max(0, time - now));
    if (!now) awake = time; // awake on arrival
    now = time;
    const idle = now - awake;
    if (moodEnds <= now) {
      if (queue.length) {
        const [next, seconds] = queue.shift();
        mood = next;
        moodEnds = now + seconds;
      } else if (hover) mood = 'smile';
      else if (idle > 17) {
        mood = 'asleep';
        slept = true;
      } else if (idle > 8 && idle < 12.5) mood = 'coffee';
      else mood = 'calm';
    }

    const asleep = mood === 'asleep';
    const ease = 1 - Math.exp(-dt * 7);
    const toYaw = baseYaw + (asleep ? 0 : look[0] * 0.32);
    const toPitch = asleep ? 0.12 : -0.13 + look[1] * 0.16;
    yaw += (toYaw - yaw) * ease;
    pitch += (toPitch - pitch) * ease;
    const quick = 1 - Math.exp(-dt * 12);
    const still = asleep || mood === 'coffee';
    eyeX += ((still ? 0 : look[0] * 4.4) - eyeX) * quick;
    eyeY += ((still ? 0 : look[1] * 3.2) - eyeY) * quick;
    hopSpeed += (-hop * 190 - hopSpeed * 11) * dt;
    hop += hopSpeed * dt;
    shake = Math.max(0, shake - dt * 1.3);
    head.rotation.set(pitch - hop * 1.2, yaw + Math.sin(now * 38) * shake * 0.09, asleep ? 0.05 : 0);
    head.position.y = 0.74 + hop;

    if (now > blinkAt + 0.16) blinkAt = now + 2 + Math.random() * 3.5;
    const open = now > blinkAt ? Math.max(0.12, Math.abs((now - blinkAt) / 0.08 - 1)) : 1;
    led.material.color.set('#b4ff14').multiplyScalar(asleep ? 0.35 + 0.25 * Math.sin(now * 1.6) : 1);

    const draw = FACES[mood];
    const fade = 1 - Math.exp(-dt * 20);
    let busy = false;
    for (let j = 0; j < GY; j++)
      for (let i = 0; i < GX; i++) {
        const x = i + 0.5 - GX / 2 - eyeX;
        const y = GY / 2 - j - 0.5 - eyeY; // texture rows run upwards
        const k = j * GX + i;
        const to = draw(x, y, Math.abs(x) - EYE, open, now) ? 1 : 0;
        const d = to - lit[k];
        if (d > 0.01 || d < -0.01) {
          lit[k] += d * fade;
          busy = true;
        } else lit[k] = to;
        cells[k] = lit[k] * 255;
      }
    if (busy) dots.needsUpdate = true;
    const turning = Math.abs(toYaw - yaw) + Math.abs(toPitch - pitch) > 0.004 || Math.abs(hop) > 0.0008 || shake > 0;
    return { busy: busy || turning, turning };
  };

  return { group, head, update, poke, wake, show, setHover: on => { hover = on; if (on) wake(); } };
}
