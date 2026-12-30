// Renders Bemo's portrait for the loading screen (public/desk/bemo.webp) from the real 3D model, and prints where his face
// is in it. Run it again when his model or the CLOSE camera in deskScene.js changes:
//   npx vite --port 5199 &   then   node scripts/bemo-portrait.mjs
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');

const SIZE = 1000; // the shot covers a square, 100vh wide; the portrait is its middle part
const HALF = 0.21;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1400, height: SIZE }, deviceScaleFactor: 2 });
await page.route('**/blank', r => r.fulfill({ contentType: 'text/html', body: '<canvas></canvas>' }));
await page.goto('http://localhost:5199/blank');
const { image, face } = await page.evaluate(async ([SIZE, HALF]) => {
  const { createDesk } = await import('/src/lib/deskScene.js');
  const canvas = document.querySelector('canvas');
  const desk = await createDesk(canvas);
  const W = SIZE * 1.4;
  desk.resize(W, SIZE);
  const { bemo, camera } = desk;
  const shot = { lid: 1, down: 0, dolly: 0, on: 0, power: 0, near: 1, peek: 0, px: 0, py: 0, time: 1 };
  bemo.group.parent.children.forEach(o => { if (!o.isLight && o !== bemo.group) o.visible = false; });
  bemo.face.visible = false; // the loading screen draws his face itself
  bemo.group.children.forEach(o => { if (o.isMesh) o.visible = false; }); // contact shadow
  desk.render(shot);
  const cut = document.createElement('canvas');
  cut.width = cut.height = Math.round(canvas.height * HALF * 2);
  cut.getContext('2d').drawImage(canvas, (canvas.width - cut.width) / 2, (canvas.height - cut.height) / 2, cut.width, cut.height, 0, 0, cut.width, cut.height);
  const [fw, fh] = bemo.faceSize;
  const face = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, y]) => {
    const p = bemo.face.position.clone().set((x * fw) / 2, (y * fh) / 2, 0).applyMatrix4(bemo.face.matrixWorld).project(camera);
    return [((p.x * 1.4) / 2) / (2 * HALF) + 0.5, -p.y / 2 / (2 * HALF) + 0.5].map(v => +v.toFixed(4));
  });
  return { image: cut.toDataURL('image/webp', 0.9), face };
}, [SIZE, HALF]);
writeFileSync(new URL('../public/desk/bemo.webp', import.meta.url), Buffer.from(image.split(',')[1], 'base64'));
console.log(`portrait: ${HALF * 200}vh square; face corners:`, JSON.stringify(face));
await browser.close();
