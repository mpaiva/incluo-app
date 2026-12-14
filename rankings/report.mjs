// Incluo rankings: the full report of a ranked site's latest scan. Copyright (c) 2026 Marcelo Paiva. SPDX-License-Identifier: MIT
// The history file keeps only totals per rule. This keeps where each rule failed: the page, the element, its code and how to fix it.
// Only the latest scan is kept, so data/reports/<id>.json is replaced every week. Rules are the ones the history counts (WCAG 2 A and AA).
import { writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { HISTORY_IMPACTS } from '../packages/scan/history.mjs';

const AA = /^wcag2(1|2)?a{1,2}$/;
// Long query strings in a snippet are tracking tags and one-visit tokens: noise for a reader, and no business of ours to publish.
const tidy = (html) => String(html || '').replace(/\?[^"'\s<>]{20,}/g, '?…');
// "wcag143" is success criterion 1.4.3.
const criteria = (tags) => tags.map((t) => t.match(/^wcag(\d)(\d)(\d+)$/)).filter(Boolean).map((m) => m.slice(1).join('.'));
// axe nests selectors for elements inside frames and shadow roots.
const selector = (target) => [target].flat(Infinity).join(' ');

export function buildReport(result, scannedAt = result.scannedAt) {
  const rules = {};
  for (const p of result.pages) for (const v of p.violations) {
    if (!(v.tags || []).some((t) => AA.test(t))) continue;
    const r = (rules[v.id] ||= { id: v.id, impact: HISTORY_IMPACTS.includes(v.impact) ? v.impact : 'minor', help: v.help, helpUrl: v.helpUrl, criteria: criteria(v.tags), count: 0, pages: [] });
    r.count += v.count;
    r.pages.push({ url: p.url, title: p.title, count: v.count, nodes: v.nodes.map((n) => ({ target: selector(n.target), html: tidy(n.html), fix: n.failureSummary || '' })) });
  }
  const order = (a, b) => HISTORY_IMPACTS.indexOf(a.impact) - HISTORY_IMPACTS.indexOf(b.impact) || b.pages.length - a.pages.length || (a.id < b.id ? -1 : 1);
  return { format: 'incluo.report', v: 1, start: result.start, scannedAt, pages: result.pages.map((p) => p.url), rules: Object.values(rules).sort(order) };
}

export async function saveReport(file, result) {
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(buildReport(result)) + '\n');
}
