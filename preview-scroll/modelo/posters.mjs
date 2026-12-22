// Renderiza los 6 pósters de respaldo con el mismo motor de la página (?poster=N).
// Uso: node posters.mjs <url-de-la-preview> [carpeta-salida]   (Node, playwright-core y Chrome instalado)
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
const base = process.argv[2];
const outDir = process.argv[3] || 'site/img';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await (await b.newContext({ viewport: { width: 1200, height: 900 } })).newPage();
p.on('pageerror', (e) => console.log('pageerror', e.message));
for (let n = 0; n < 6; n++) {
  await p.goto(`${base}?poster=${n}`);
  await p.waitForFunction(() => document.documentElement.dataset.model === 'ready', null, { timeout: 30000 });
  const data = await p.evaluate(() => document.querySelector('.stage3d').toDataURL('image/webp', 0.82));
  writeFileSync(`${outDir}/escena-${n + 1}.webp`, Buffer.from(data.split(',')[1], 'base64'));
}
console.log('pósters ok'); await b.close();
