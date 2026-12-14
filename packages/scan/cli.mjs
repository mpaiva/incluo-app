#!/usr/bin/env node
// Incluo scanner, command line. Copyright (c) 2026 Marcelo Paiva. SPDX-License-Identifier: MIT
import { writeFile, readFile } from 'node:fs/promises';
import { scan } from './scan.mjs';
import { scanGrade, GRADE_SCALE } from './grade.mjs';
import { summarize, siteKey, emptyHistory, addEntry, diffEntries, HISTORY_FORMAT } from './history.mjs';

const args = process.argv.slice(2);
const flag = (name, short) => { const i = args.findIndex((a) => a === '--' + name || a === '-' + short); if (i < 0) return undefined; const v = args[i + 1]; args.splice(i, 2); return v; };
if (args.includes('--version') || args.includes('-v')) {
  console.log(JSON.parse(await readFile(new URL('./package.json', import.meta.url), 'utf8')).version);
  process.exit(0);
}
if (!args.length || args.includes('--help') || args.includes('-h')) {
  console.log(`Incluo scanner: check a whole website for accessibility barriers.

Usage
  npx incluo <site> [--max 200] [--out a11y-scan.json] [--history site-history.json] [--chrome]

Options
  --max, -m   Most pages to scan (1 to 1000, default 200)
  --out, -o   Where to save the results (default a11y-scan.json)
  --history   Add this scan to a history file and compare it with the last one
  --chrome    Use your installed Google Chrome instead of downloading Chromium

Examples
  npx incluo example.com
  npx incluo https://example.com/shop --max 50
  npx incluo example.com --history example-history.json

What it does
  Visits pages on that one site only, in a fresh browser with no saved logins,
  checks each page with axe-core and collects cognitive accessibility signals.
  Saves the results to a11y-scan.json. Open https://incluo.org/
  and load the file in the Data section to see the report and the fix packet.
  Nothing is sent anywhere. Scan only sites you own or may test.`);
  process.exit(args.length ? 0 : 1);
}
const useChrome = args.includes('--chrome'); if (useChrome) args.splice(args.indexOf('--chrome'), 1);
const max = flag('max', 'm') ?? 200;
const out = flag('out', 'o') ?? 'a11y-scan.json';
const histFile = flag('history');
const site = args.find((a) => !a.startsWith('-'));
const ac = new AbortController();
process.on('SIGINT', () => { if (ac.signal.aborted) process.exit(130); console.warn('\nStopping after this page. Press Ctrl+C again to quit now.'); ac.abort(); });
try {
  const result = await scan({ url: site, max, signal: ac.signal, launch: useChrome ? { channel: 'chrome' } : undefined });
  if (!result.pages.length) { console.error('Incluo: no pages could be scanned. Check the address, including http or https, and that the site is reachable.'); process.exit(1); }
  await writeFile(out, JSON.stringify(result));
  const issues = result.pages.reduce((n, p) => n + p.violations.length, 0);
  console.log(`\nSaved ${out}: ${result.pages.length} pages, ${issues} rule failures across them.`);
  printGrade(result);
  if (histFile) await saveHistory(histFile, summarize(result));
  console.log('Next: open https://incluo.org/ and load this file in the Data section.');
} catch (e) {
  console.error('Incluo: ' + e.message);
  process.exit(1);
}

// The grade counts failures against WCAG 2.0 to 2.2, Levels A and AA: what the website checks by default.
// Pick other laws and standards on the website and the grade there can differ.
function printGrade(result) {
  const AA = /^wcag2(1|2)?a{1,2}$/;
  const byRule = new Map();
  for (const p of result.pages) for (const v of p.violations) {
    if (!(v.tags || []).some((t) => AA.test(t))) continue;
    const r = byRule.get(v.id) || { impact: v.impact, pages: new Set() };
    r.pages.add(p.url); byRule.set(v.id, r);
  }
  const review = result.pages.reduce((n, p) => n + (Array.isArray(p.incomplete) ? p.incomplete.length : +p.incomplete || 0), 0);
  const g = scanGrade({ pages: result.pages.length, issues: [...byRule.values()], review });
  if (!g) return;
  const tty = process.stdout.isTTY && !process.env.NO_COLOR;
  const hue = { A: 32, B: 32, C: 36, D: 33, F: 31 }[g.letter];
  const paint = (t, code) => (tty ? `\x1b[${code}m${t}\x1b[0m` : t);
  const scale = GRADE_SCALE.map((s) => (s.letter === g.letter ? paint(`[${s.letter}]`, `1;${hue}`) : ` ${s.letter} `)).join(' ');
  console.log(`\n  ${paint(`Grade ${g.letter}`, `1;${hue}`)} · ${g.name}`);
  console.log(`  ${scale}   (A needs a person, F is worst)`);
  console.log(`  ${g.reason}`);
  console.log(`  ${g.note}`);
  console.log('  Graded against WCAG 2.2 A and AA. The website report lets you pick the laws and standards that apply to you.');
}

// Keep a history file per site, and say what changed since the last scan in it.
async function saveHistory(file, entry) {
  if (!entry) return;
  let h = null;
  try { h = JSON.parse(await readFile(file, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') { console.error(`Incluo: ${file} is not a history file (${e.message}). It was left as it was.`); return; } }
  const site = siteKey(entry.start);
  if (h && (h.format !== HISTORY_FORMAT || h.site !== site)) { console.error(`Incluo: ${file} holds the history of ${h.site || 'something else'}, not ${site}. It was left as it was.`); return; }
  const prev = (h?.history || []).filter((e) => e.scannedAt < entry.scannedAt).at(-1);
  await writeFile(file, JSON.stringify(addEntry(h || emptyHistory(site), entry), null, 1));
  if (!prev) { console.log(`\n  Started ${file}. The next scan with --history will show what changed.`); return; }
  const d = diffEntries(prev, entry), rules = (n) => `${n} rule${n === 1 ? '' : 's'}`;
  const els = (n) => `${n} failing element${n === 1 ? '' : 's'}`;
  console.log(`\n  Since ${prev.scannedAt.slice(0, 10)} (grade ${prev.grade.letter}, ${els(prev.instances)}): now grade ${entry.grade.letter}, ${els(entry.instances)}.`);
  console.log(`  Fixed ${rules(d.fixed.length)}, new ${rules(d.added.length)}, still open ${rules(d.open.length)}.`);
  for (const r of d.fixed) console.log(`    fixed  ${r.id}`);
  for (const r of d.added) console.log(`    new    ${r.id} (${r.impact}, ${r.count} on ${r.pages} page${r.pages === 1 ? '' : 's'})`);
  if (prev.pages !== entry.pages) console.log(`  Note: this scan covered ${entry.pages} pages, the last one ${prev.pages}, so counts may not compare.`);
  console.log(`  Saved to ${file}.`);
}
