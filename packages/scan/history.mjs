// Incluo scan history: a small, stable record of each finished scan, so a site can be compared over time.
// Copyright (c) 2026 Marcelo Paiva. SPDX-License-Identifier: MIT
// Shared by the website report, the desktop app (the same page), the command line and the scheduled rankings.
//
// A history file holds every scan of one site, oldest first:
//   { "format": "incluo.history", "v": 1, "site": "example.com", "history": [entry, ...] }
// An entry is the summary of one scan, never the full results:
//   {
//     "scannedAt": "2026-12-13T19:00:00.000Z",  when the scan finished (from the results)
//     "start":     "https://www.example.com/",  where the crawl began
//     "pages":     120,                         pages scanned
//     "review":    34,                          items axe-core flagged for a person to decide
//     "engine":    "4.10.2",                    axe-core version, when known
//     "grade":     { "letter": "C", "rank": 2 },  from scanGrade, see grade.mjs
//     "impact":    { "critical": 0, "serious": 12, "moderate": 40, "minor": 3 },  pages reached at each impact
//     "instances": 240,                         failing elements, all rules counted
//     "rules":     { "<axe rule id>": { "impact": "serious", "help": "...", "pages": 12, "count": 80 } }
//   }
// Only rules tagged for WCAG 2.0, 2.1 or 2.2 Level A or AA are counted, whatever standards a person picks in the report,
// so every entry is graded the same way and two scans compare fairly. Fields may be added in later versions; none will change meaning within v1.
import { scanGrade } from './grade.mjs';

export const HISTORY_FORMAT = 'incluo.history';
export const HISTORY_VERSION = 1;
export const HISTORY_IMPACTS = ['critical', 'serious', 'moderate', 'minor'];
const HISTORY_AA = /^wcag2(1|2)?a{1,2}$/;

// One key per site: the host in lower case, without a leading "www.".
export function siteKey(url) {
  let host;
  try { host = new URL(/^[a-z][\w+.-]*:\/\//i.test(url) ? url : 'https://' + url).hostname; } catch { return null; }
  return host ? host.toLowerCase().replace(/^www\./, '') : null;
}

// results: what the scanner saves ({ start, scannedAt, pages: [{ url, incomplete, violations, engine }] }).
export function summarize(results) {
  const pages = (results?.pages || []).filter((p) => p && Array.isArray(p.violations));
  if (!pages.length) return null;
  const rules = {}, reach = new Map();
  let instances = 0;
  for (const p of pages) for (const v of p.violations) {
    if (!(v.tags || []).some((t) => HISTORY_AA.test(t))) continue;
    const impact = HISTORY_IMPACTS.includes(v.impact) ? v.impact : 'minor';
    const n = +v.count || (Array.isArray(v.nodes) ? v.nodes.length : 0) || 1;
    const r = (rules[v.id] ||= { impact, help: String(v.help || v.description || v.id), pages: 0, count: 0 });
    const seen = reach.get(v.id) || new Set();
    if (!seen.has(p.url)) { seen.add(p.url); r.pages++; }
    reach.set(v.id, seen);
    r.count += n; instances += n;
  }
  const review = pages.reduce((n, p) => n + (Array.isArray(p.incomplete) ? p.incomplete.length : +p.incomplete || 0), 0);
  const g = scanGrade({ pages: pages.length, issues: Object.keys(rules).map((id) => ({ impact: rules[id].impact, pages: [...reach.get(id)] })), review });
  const impact = {};
  for (const k of HISTORY_IMPACTS) { const s = new Set(); for (const id in rules) if (rules[id].impact === k) for (const u of reach.get(id)) s.add(u); impact[k] = s.size; }
  return {
    scannedAt: String(results.scannedAt || results.timestamp || new Date().toISOString()),
    start: String(results.start || pages[0].url),
    pages: pages.length,
    review,
    engine: pages.find((p) => p.engine)?.engine || '',
    grade: { letter: g.letter, rank: g.rank },
    impact,
    instances,
    rules,
  };
}

// An empty history file for a site.
export function emptyHistory(site) { return { format: HISTORY_FORMAT, v: HISTORY_VERSION, site, history: [] }; }

// Add an entry, keep the list oldest first. An entry with the same scannedAt replaces the old one (loading the same results twice).
// keep: most entries to hold. The first scan is always kept, so progress is measured from where the site started.
export function addEntry(file, entry, keep = 100) {
  const h = (file?.history || []).filter((e) => e.scannedAt !== entry.scannedAt);
  h.push(entry);
  h.sort((a, b) => Date.parse(a.scannedAt) - Date.parse(b.scannedAt));
  while (h.length > Math.max(2, keep)) h.splice(1, 1);
  return { ...emptyHistory(file?.site || siteKey(entry.start)), ...file, history: h };
}

// Compare two entries rule by rule. fixed: gone from the later scan. added: new in it. open: in both, with the change in failing elements.
// Sorted worst impact first, then by size.
export function diffEntries(prev, next) {
  const order = (a, b) => HISTORY_IMPACTS.indexOf(a.impact) - HISTORY_IMPACTS.indexOf(b.impact) || b.count - a.count;
  const pr = prev?.rules || {}, nr = next?.rules || {};
  const fixed = [], added = [], open = [];
  for (const id in pr) if (!(id in nr)) fixed.push({ id, ...pr[id] });
  for (const id in nr) {
    if (!(id in pr)) added.push({ id, ...nr[id] });
    else open.push({ id, ...nr[id], was: pr[id].count, wasPages: pr[id].pages, change: nr[id].count - pr[id].count });
  }
  return { fixed: fixed.sort(order), added: added.sort(order), open: open.sort(order) };
}
