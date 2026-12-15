// Optional local export. Run "npm run export" from src after building index.html.
const { chromium } = require('playwright-core');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');

async function render() {
  const root = path.resolve(__dirname, '..');
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || 'msedge',
    headless: true,
    args: ['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']
  });
  try {
    const page = await browser.newPage({ viewport: { width: 3840, height: 2160 } });
    page.on('pageerror', error => console.error(error));
    await page.goto(pathToFileURL(path.join(root, 'index.html')).href);
    await page.waitForFunction(() => uni.envGlass.value !== null);
    await page.keyboard.press('h');
    for (const [key, filename] of [['1', '操场雪景.jpg'], ['5', '教学楼长阶.jpg'], ['6', '正门.jpg'], ['7', '西门.jpg'], ['8', '单杠.jpg']]) {
      await page.keyboard.press(key);
      await page.waitForTimeout(750);
      await page.screenshot({ path: path.join(root, filename), quality: 96 });
    }
    const download = page.waitForEvent('download');
    const exporter = fs.readFileSync(path.join(__dirname, 'export.js'), 'utf8');
    await page.evaluate('(' + exporter + ')()');
    await (await download).saveAs(path.join(root, '延边二中.glb'));
  } finally {
    await browser.close();
  }
}
render().catch(error => { console.error(error); process.exitCode = 1; });
