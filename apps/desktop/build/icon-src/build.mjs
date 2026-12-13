// Renders the icon drawings into every file the app and the website use.
// Big sizes use master.svg; 48 and 64 px use mid.svg (bigger dots, thicker lines); 16 to 32 px use small.svg
// (no dot grid, a bold rim and bold scan arcs) so the icon still reads in a menu or a browser tab.
// Run: python3 gen.py && node build.mjs   (needs Playwright's Chromium)
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'); // from apps/desktop's dependencies
import { readFile, writeFile } from 'node:fs/promises';

const here = new URL('./', import.meta.url);
const svg = {};
for (const n of ['master', 'mid', 'small']) svg[n] = await readFile(new URL(`${n}.svg`, here), 'utf8');
const pick = (px) => (px <= 32 ? 'small' : px <= 64 ? 'mid' : 'master');

const browser = await chromium.launch();
const page = await browser.newPage();
const png = async (px, name = pick(px)) => {
  await page.setViewportSize({ width: px, height: px });
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg[name].replace(/width="1024" height="1024"/, `width="${px}" height="${px}"`)}</body></html>`);
  return page.locator('svg').screenshot({ omitBackground: true });
};

// macOS .icns: a list of PNG images tagged by size.
const ICNS = [['icp4', 16], ['icp5', 32], ['ic11', 32, 'small'], ['icp6', 64], ['ic12', 64, 'mid'], ['ic07', 128], ['ic13', 256], ['ic08', 256], ['ic14', 512], ['ic09', 512], ['ic10', 1024]];
const parts = [];
for (const [type, px, name] of ICNS) {
  const data = await png(px, name);
  const head = Buffer.alloc(8); head.write(type, 0, 'ascii'); head.writeUInt32BE(data.length + 8, 4);
  parts.push(head, data);
}
const body = Buffer.concat(parts), top = Buffer.alloc(8); top.write('icns', 0, 'ascii'); top.writeUInt32BE(body.length + 8, 4);
await writeFile(new URL('../icon.icns', here), Buffer.concat([top, body]));

// Windows .ico with PNG entries.
const ICO = [16, 24, 32, 48, 64, 128, 256], imgs = [];
for (const px of ICO) imgs.push(await png(px));
const dir = Buffer.alloc(6 + 16 * ICO.length); dir.writeUInt16LE(0, 0); dir.writeUInt16LE(1, 2); dir.writeUInt16LE(ICO.length, 4);
let off = dir.length;
ICO.forEach((px, i) => { const e = 6 + 16 * i; dir[e] = px % 256; dir[e + 1] = px % 256; dir.writeUInt16LE(1, e + 4); dir.writeUInt16LE(32, e + 6); dir.writeUInt32LE(imgs[i].length, e + 8); dir.writeUInt32LE(off, e + 12); off += imgs[i].length; });
await writeFile(new URL('../icon.ico', here), Buffer.concat([dir, ...imgs]));

await writeFile(new URL('../icon.png', here), await png(1024));
await writeFile(new URL('../../../../site/src/icon.png', here), await png(256));
await writeFile(new URL('../../../../site/src/icon-32.png', here), await png(32));
await browser.close();
console.log('icons written');
