#!/usr/bin/env node
// Roll Call scanner, command line. Copyright (c) 2026 Marcelo Paiva. SPDX-License-Identifier: MIT
import { writeFile, readFile } from 'node:fs/promises';
import { scan } from './scan.mjs';

const args = process.argv.slice(2);
const flag = (name, short) => { const i = args.findIndex((a) => a === '--' + name || a === '-' + short); if (i < 0) return undefined; const v = args[i + 1]; args.splice(i, 2); return v; };
if (args.includes('--version') || args.includes('-v')) {
  console.log(JSON.parse(await readFile(new URL('./package.json', import.meta.url), 'utf8')).version);
  process.exit(0);
}
if (!args.length || args.includes('--help') || args.includes('-h')) {
  console.log(`Roll Call scanner: check a whole website for accessibility barriers.

Usage
  npx roll-call-scan <site> [--max 200] [--out a11y-scan.json] [--chrome]

Options
  --max, -m   Most pages to scan (1 to 1000, default 200)
  --out, -o   Where to save the results (default a11y-scan.json)
  --chrome    Use your installed Google Chrome instead of downloading Chromium

Examples
  npx roll-call-scan example.com
  npx roll-call-scan https://example.com/shop --max 50

What it does
  Visits pages on that one site only, in a fresh browser with no saved logins,
  checks each page with axe-core and collects cognitive accessibility signals.
  Saves the results to a11y-scan.json. Open https://mpaiva.github.io/incluo-app/
  and load the file in the Data section to see the report and the fix packet.
  Nothing is sent anywhere. Scan only sites you own or may test.`);
  process.exit(args.length ? 0 : 1);
}
const useChrome = args.includes('--chrome'); if (useChrome) args.splice(args.indexOf('--chrome'), 1);
const max = flag('max', 'm') ?? 200;
const out = flag('out', 'o') ?? 'a11y-scan.json';
const site = args.find((a) => !a.startsWith('-'));
const ac = new AbortController();
process.on('SIGINT', () => { if (ac.signal.aborted) process.exit(130); console.warn('\nStopping after this page. Press Ctrl+C again to quit now.'); ac.abort(); });
try {
  const result = await scan({ url: site, max, signal: ac.signal, launch: useChrome ? { channel: 'chrome' } : undefined });
  if (!result.pages.length) { console.error('Roll Call: no pages could be scanned. Check the address, including http or https, and that the site is reachable.'); process.exit(1); }
  await writeFile(out, JSON.stringify(result));
  const issues = result.pages.reduce((n, p) => n + p.violations.length, 0);
  console.log(`\nSaved ${out}: ${result.pages.length} pages, ${issues} rule failures across them.`);
  console.log('Next: open https://mpaiva.github.io/incluo-app/ and load this file in the Data section.');
} catch (e) {
  console.error('Roll Call: ' + e.message);
  process.exit(1);
}
