// Incluo rankings: turn every site's history into the leaderboard. Copyright (c) 2026 Marcelo Paiva. SPDX-License-Identifier: MIT
// Writes data/rankings.json, which the website build reads. Runs are grouped by the week they started in (UTC, weeks start Monday).
import { readFile, writeFile } from 'node:fs/promises';
import { load, compare } from './score.mjs';

const here = (p) => new URL(p, import.meta.url);
// A grade on one or two pages says little about a site, so a week counts only when at least this many pages were scanned.
export const MIN_PAGES = 5;
const enough = (e) => e?.pages >= MIN_PAGES && e.grade;
const week = (iso) => { const d = new Date(iso); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };

export async function buildRankings() {
  const { sites } = JSON.parse(await readFile(here('sites.json'), 'utf8'));
  const hist = {};
  for (const s of sites) {
    try { hist[s.id] = JSON.parse(await readFile(here(`data/sites/${s.id}.json`), 'utf8')).history; } catch { hist[s.id] = []; }
  }
  // The last good scan of each site in each week.
  const byWeek = new Map();
  for (const s of sites) for (const e of hist[s.id]) {
    if (!enough(e)) continue;
    const w = week(e.scannedAt); if (!byWeek.has(w)) byWeek.set(w, new Map());
    byWeek.get(w).set(s.id, e);
  }
  const weeks = [...byWeek.keys()].sort();
  const ranks = new Map(); // week -> id -> rank
  for (const w of weeks) {
    const rows = [...byWeek.get(w)].map(([id, e]) => ({ id, name: sites.find((s) => s.id === id).name, grade: e.grade, load: load(e) })).sort(compare);
    ranks.set(w, new Map(rows.map((r, i) => [r.id, i + 1])));
  }
  const last = weeks.at(-1), prev = weeks.at(-2);
  const rows = sites.map((s) => {
    const e = last && byWeek.get(last).get(s.id);
    const lastTry = hist[s.id].at(-1);
    return {
      id: s.id, name: s.name, url: s.url, region: s.region, country: s.country,
      rank: e ? ranks.get(last).get(s.id) : null,
      prevRank: prev ? ranks.get(prev).get(s.id) ?? null : null,
      grade: e?.grade?.letter ?? null, load: e ? load(e) : null, pages: e?.pages ?? 0,
      rules: e ? Object.keys(e.rules).length : null, impact: e?.impact ?? null, scannedAt: e?.scannedAt ?? null,
      error: e ? undefined : lastTry?.error || (lastTry?.pages ? `only ${lastTry.pages} page${lastTry.pages === 1 ? ' was' : 's were'} found and scanned, and ranking needs at least ${MIN_PAGES}` : undefined),
      tried: !!lastTry,
      trend: weeks.map((w) => { const x = byWeek.get(w).get(s.id); return { week: w, rank: ranks.get(w).get(s.id) ?? null, grade: x?.grade?.letter ?? null, load: x ? load(x) : null, pages: x?.pages ?? 0, rules: x ? Object.keys(x.rules).length : null, scannedAt: x?.scannedAt ?? null }; }),
    };
  }).sort((a, b) => (a.rank ?? 1e9) - (b.rank ?? 1e9) || a.name.localeCompare(b.name));
  const out = { updatedAt: new Date().toISOString(), week: last ?? null, weeks, ranked: rows.filter((r) => r.rank).length, sites: rows };
  await writeFile(here('data/rankings.json'), JSON.stringify(out, null, 1) + '\n');
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) { const r = await buildRankings(); console.log(`Ranked ${r.ranked} of ${r.sites.length} sites for the week of ${r.week}.`); }
