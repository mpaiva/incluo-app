// Incluo scanner. Copyright (c) 2026 Marcelo Paiva.
// SPDX-License-Identifier: MIT
// Crawls one website with Playwright and checks every page with axe-core (WCAG 2.0 to 2.2, A to AAA, plus best practices),
// collects cognitive accessibility (W3C COGA) signals, and checks that motion stops when the visitor asks for less.
import { chromium } from 'playwright';
import { AxeBuilder } from '@axe-core/playwright';
import { crawl, toUrl, TAGS } from './crawl.mjs';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

export { toUrl, TAGS };

// Downloads Playwright's Chromium once, the first time it is needed.
export function installBrowser({ log = console.log, nodeBin = process.execPath, env = process.env } = {}) {
  const cli = createRequire(import.meta.url).resolve('playwright/cli');
  return new Promise((resolve, reject) => {
    const p = spawn(nodeBin, [cli, 'install', 'chromium'], { env, stdio: ['ignore', 'pipe', 'pipe'] });
    p.stdout.on('data', (d) => log(String(d).trimEnd()));
    p.stderr.on('data', (d) => log(String(d).trimEnd()));
    p.on('error', reject);
    p.on('exit', (code) => (code === 0 ? resolve() : reject(new Error('Could not download Chromium (exit ' + code + ').'))));
  });
}

export async function launch(opts = {}) {
  try { return await chromium.launch(opts.launch); }
  catch (e) {
    if (!/Executable doesn't exist|install/i.test(e.message)) throw e;
    (opts.log || console.log)('First run: downloading Chromium for scanning (about 150 MB). This happens once.');
    await installBrowser(opts);
    return chromium.launch(opts.launch);
  }
}

// Scans a site with a local Chromium. Options are crawl()'s (see crawl.mjs), plus launch: Playwright launch options.
export async function scan({ log = console.log, ...opts } = {}) {
  toUrl(opts.url); // a bad address fails before a browser starts
  const browser = await launch({ log, ...opts });
  try {
    return await crawl({
      ...opts, log, browser,
      analyze: async (page) => {
        const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
        return { violations: r.violations, incomplete: r.incomplete.length, engine: r.testEngine.version };
      },
    });
  } finally { await browser.close(); }
}
