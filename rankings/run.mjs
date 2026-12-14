#!/usr/bin/env node
// Incluo rankings: scan the Top 50. Copyright (c) 2026 Marcelo Paiva. SPDX-License-Identifier: MIT
//
// node rankings/run.mjs                 scan every site, then rebuild data/rankings.json
// node rankings/run.mjs --only bbc,ikea scan just these sites
// node rankings/run.mjs --pick          only pick the page samples that are missing, and scan nothing
//
// Polite by design: robots.txt is read first and obeyed (and its Crawl-delay), each site gets at most 10 pages a week,
// one page at a time with a pause between pages, and the browser names itself IncluoBot with a link that explains the project.
// Several sites run at once, but never two pages of the same site.
import { readFile, writeFile } from 'node:fs/promises';
import { scan, launch } from '../packages/scan/scan.mjs';
import { robots, AGENT } from './robots.mjs';
import { pickPages } from './pick.mjs';
import { summarize, addEntry } from './history.mjs';
import { saveReport } from './report.mjs';
import { buildRankings } from './rank.mjs';

const here = (p) => new URL(p, import.meta.url);
const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf('--' + name); return i < 0 ? undefined : args[i + 1]; };
const only = opt('only')?.split(',');
const pickOnly = args.includes('--pick');
const parallel = Math.max(1, Number(opt('parallel') || 4));
const PAUSE = 3000;
// INCLUO_CHROME: use this browser binary instead of Playwright's own Chromium (handy for local runs).
const browser = process.env.INCLUO_CHROME ? { executablePath: process.env.INCLUO_CHROME } : undefined;

const sitesFile = opt('sites') ? new URL(opt('sites'), 'file://' + process.cwd() + '/') : here('sites.json');
const list = JSON.parse(await readFile(sitesFile, 'utf8'));
const todo = list.sites.filter((s) => !only || only.includes(s.id));
const b = await launch({ launch: browser }); const version = b.version(); await b.close();
const userAgent = `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${version} Safari/537.36 ${AGENT}/1.0 (+https://incluo.org/rankings/)`;
const scannedAt = new Date().toISOString();
const done = { ok: 0, failed: [] };

async function one(site) {
  const say = (m) => console.log(`[${site.id}] ${m}`);
  const rules = await robots(new URL(site.url).origin);
  if (!rules.allowed(site.url)) return fail(site, rules.reason || 'robots.txt asks crawlers to stay off the home page');
  if (!site.pages) {
    try {
      const p = await pickPages(site.url, { allowed: (u) => rules.allowed(u), userAgent, log: say, launch: browser });
      if (new URL(p.start).origin !== new URL(site.url).origin) say(`home page moved to ${p.start}; update its url in sites.json`);
      else { site.pages = p.pages; say(`picked ${p.pages.length} pages`); }
    } catch (e) { say('could not pick pages: ' + e.message.split('\n')[0]); }
  }
  if (pickOnly) return;
  const urls = [site.url, ...(site.pages || [])].filter((u) => rules.allowed(u));
  try {
    const result = await scan({ url: site.url, urls, delay: Math.max(PAUSE, rules.delay * 1000), userAgent, log: say, warn: say, launch: browser });
    if (!result.pages.length) return fail(site, 'no page could be scanned (blocked, timed out or redirected)');
    result.scannedAt = scannedAt;
    const entry = summarize(result);
    await saveReport(here(`data/reports/${site.id}.json`).pathname, result);
    await addEntry(here(`data/sites/${site.id}.json`).pathname, entry, site.id);
    done.ok++; say(`grade ${entry.grade.letter}, ${entry.pages} pages, ${Object.keys(entry.rules).length} failing rules`);
  } catch (e) { return fail(site, e.message.split('\n')[0]); }
}

async function fail(site, error) {
  console.log(`[${site.id}] not scanned: ${error}`);
  done.failed.push(site.id);
  if (!pickOnly) await addEntry(here(`data/sites/${site.id}.json`).pathname, { scannedAt, start: site.url, pages: 0, error }, site.id);
}

const queue = [...todo];
await Promise.all(Array.from({ length: Math.min(parallel, queue.length) }, async () => { while (queue.length) await one(queue.shift()); }));
await writeFile(sitesFile, JSON.stringify(list, null, 2).replace(/\{\n\s+"id"[^}]+\}/g, (m) => m.replace(/\n\s*/g, ' ').replace(/\[ /g, '[').replace(/ \]/g, ']')) + '\n');
if (!pickOnly) {
  const r = await buildRankings();
  console.log(`\nScanned ${done.ok} of ${todo.length}. Ranked ${r.ranked} sites for the week of ${r.week}.${done.failed.length ? ' Not scanned: ' + done.failed.join(', ') + '.' : ''}`);
} else console.log(`\nPicked page samples. ${done.failed.length ? 'Could not reach: ' + done.failed.join(', ') + '.' : ''}`);
