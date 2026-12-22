// Pósters de respaldo con el mismo motor (?poster=<id>). Uso: node posters.mjs <url> <carpeta>
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
const [base, outDir = 'site/img'] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const jobs = [['inicio', 1200, 900, ''], ['inicio', 800, 600, '-800'], ['pisada', 1200, 900, ''], ['huella', 900, 1200, '']];
for (const [id, w, h, suf] of jobs) {
  const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage();
  p.on('pageerror', (e) => console.log('pageerror', e.message));
  await p.goto(`${base}?poster=${id}`);
  await p.waitForFunction(() => document.documentElement.dataset.model === 'ready', null, { timeout: 30000 });
  const data = await p.evaluate(() => document.querySelector('.stage3d').toDataURL('image/webp', 0.8));
  writeFileSync(id === 'huella' ? `${outDir}/huella.webp` : `${outDir}/escena-${id}${suf}.webp`, Buffer.from(data.split(',')[1], 'base64'));
}
console.log('pósters ok'); await b.close();
