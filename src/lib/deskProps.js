// The LED desk lamp and the ribbed mug
import * as THREE from 'three';

const v = (x, y) => new THREE.Vector2(x, y);

// Flat base with touch controls, one slim post, and a light bar on a hinge.
// `at` is the middle of the light bar, relative to the lamp's own position.
export function buildLamp({ std, slab, canvasTexture, env }) {
  const group = new THREE.Group();
  const metal = std('#1b1c1f', 0.42, 0.55, { envMap: env, envMapIntensity: 0.75 });
  const light = new THREE.MeshBasicMaterial({ color: '#ffe3b8', toneMapped: false });
  const add = (parent, geometry, material, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    m.userData.noShadow = true; // the light starts right at the lamp
    parent.add(m);
    return m;
  };
  const pin = (r, length) => new THREE.CylinderGeometry(r, r, length, 32).rotateX(Math.PI / 2);

  const BASE = 0.14;
  const POST = 2.72;
  add(group, slab(1.3, 0.95, BASE, 0.09, 0.022), metal);
  add(group, slab(0.62, 0.02, 0.05, 0.008, 0.002), light, 0.16, 0.045, 0.468); // night light in the front edge
  const icons = canvasTexture(320, 64, g => {
    g.strokeStyle = g.fillStyle = '#fff';
    g.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.arc(32 + i * 64, 32, 17, 0, 7);
      g.stroke();
      g.beginPath();
      if (i === 0) g.fillRect(30.5, 22, 3, 12);
      else g.arc(32 + i * 64, 32, 2 + i * 1.6, 0, 7);
      g.fill();
    }
  });
  add(group, new THREE.PlaneGeometry(0.6, 0.12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: icons, transparent: true, opacity: 0.55, depthWrite: false }), 0.27, BASE + 0.002, 0.3);

  const px = -0.38;
  add(group, new THREE.CylinderGeometry(0.15, 0.15, 0.03, 40), metal, px, BASE + 0.012);
  add(group, pin(0.085, 0.25), metal, px, BASE + 0.09);
  add(group, new THREE.BoxGeometry(0.2, POST - BASE - 0.12, 0.075), metal, px, (POST + BASE) / 2 + 0.03);
  add(group, pin(0.1, 0.27), metal, px, POST);

  const LONG = 2.55;
  const bar = new THREE.Group();
  bar.position.set(px, POST + 0.05, 0);
  bar.rotation.set(-0.62, -0.3, 0.25, 'YZX'); // light side turned a little towards the viewer
  add(bar, slab(LONG, 0.32, 0.075, 0.05, 0.016), metal, LONG / 2 - 0.12);
  add(bar, slab(LONG - 0.42, 0.17, 0.02, 0.02, 0.004), light, LONG / 2 + 0.02, -0.006);
  group.add(bar);
  group.updateMatrixWorld(true);
  const at = bar.localToWorld(new THREE.Vector3(LONG / 2, -0.05, 0));
  return { group, light, at };
}

// Fluted all the way round, with a smooth lip and a squared handle
export function buildMugBody({ std, env }) {
  const glaze = std('#141518', 0.36, 0, { envMap: env, envMapIntensity: 0.6 });
  const RIBS = 46;
  const outside = new THREE.LatheGeometry(
    [v(0, 0), v(0.29, 0), v(0.3, 0.025), v(0.335, 0.045), v(0.362, 0.085), v(0.374, 0.14), v(0.378, 0.2), v(0.4, 0.55), v(0.418, 0.87), v(0.419, 0.9), v(0.42, 0.915), v(0.42, 0.935)],
    RIBS * 8
  );
  const p = outside.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const depth = 0.013 * THREE.MathUtils.smoothstep(y, 0.03, 0.14) * (1 - THREE.MathUtils.smoothstep(y, 0.88, 0.914));
    const k = 1 - (depth * (1 - Math.abs(Math.sin((Math.atan2(p.getX(i), p.getZ(i)) * RIBS) / 2)))) / Math.max(0.1, Math.hypot(p.getX(i), p.getZ(i)));
    p.setX(i, p.getX(i) * k);
    p.setZ(i, p.getZ(i) * k);
  }
  outside.computeVertexNormals();
  const inside = new THREE.LatheGeometry([v(0.42, 0.935), v(0.416, 0.948), v(0.404, 0.953), v(0.392, 0.947), v(0.387, 0.93), v(0.365, 0.4), v(0.33, 0.1), v(0, 0.08)], 80);

  const s = new THREE.Shape();
  s.moveTo(0.4, 0.82);
  s.quadraticCurveTo(0.415, 0.755, 0.48, 0.752);
  s.lineTo(0.665, 0.752);
  s.quadraticCurveTo(0.738, 0.752, 0.735, 0.68);
  s.lineTo(0.704, 0.225);
  s.quadraticCurveTo(0.698, 0.155, 0.63, 0.162);
  s.lineTo(0.46, 0.18);
  s.quadraticCurveTo(0.4, 0.185, 0.372, 0.13);
  s.lineTo(0.376, 0.36);
  s.quadraticCurveTo(0.41, 0.262, 0.5, 0.26);
  s.lineTo(0.585, 0.254);
  s.quadraticCurveTo(0.618, 0.252, 0.621, 0.29);
  s.lineTo(0.645, 0.628);
  s.quadraticCurveTo(0.648, 0.668, 0.61, 0.668);
  s.lineTo(0.53, 0.668);
  s.quadraticCurveTo(0.44, 0.66, 0.402, 0.53);
  const handle = new THREE.ExtrudeGeometry(s, { depth: 0.045, bevelThickness: 0.034, bevelSize: 0.032, bevelOffset: -0.032, bevelSegments: 6, curveSegments: 12 }).translate(0, 0, -0.0225);
  return [outside, inside, handle].map(g => new THREE.Mesh(g, glaze));
}
