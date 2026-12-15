// Copies the built website and the scanner into app/, so the desktop app runs exactly what the site and the CLI run.
import { cp, mkdir, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root = new URL('../../../', import.meta.url);
const app = new URL('../app/', import.meta.url);
const build = fileURLToPath(new URL('site/build.py', root));
const pythons = process.platform === 'win32' ? ['python', 'py', 'python3'] : ['python3', 'python'];
let built = false;
for (const py of pythons) {
  try { execFileSync(py, [build], { stdio: 'inherit' }); built = true; break; }
  catch (e) { if (e.code !== 'ENOENT') throw e; }
}
if (!built) throw new Error('Python 3 is needed to build the page. Install it from python.org.');
await rm(app, { recursive: true, force: true });
await mkdir(app, { recursive: true });
await cp(new URL('site/dist/', root), app, { recursive: true });
await cp(new URL('packages/scan/scan.mjs', root), new URL('scan.mjs', app));
await cp(new URL('packages/scan/crawl.mjs', root), new URL('crawl.mjs', app));
console.log('app/ ready');
