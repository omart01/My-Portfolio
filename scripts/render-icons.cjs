// Renders scripts/app-icons.html to public/icons/<name>.webp.
// Usage: node scripts/render-icons.cjs <dir containing app-icons.html + claude.path + openai.path>
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const dir = path.resolve(process.argv[2] || __dirname);
  const out = path.resolve(__dirname, '../public/icons');
  require('fs').mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 300, height: 1500 } });
  await p.goto('file://' + dir + '/app-icons.html');
  await p.waitForSelector('body[data-ready]');
  for (const id of ['figma', 'claude', 'framer', 'chatgpt', 'mobbin']) {
    await p.locator('#' + id).screenshot({ path: path.join(dir, id + '.png'), omitBackground: true });
  }
  await b.close();
})();
