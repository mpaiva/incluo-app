# Incluo Top 50

Weekly accessibility rankings of 50 widely used websites, published at [incluo.org/rankings](https://incluo.org/rankings/).

## How it works

- **The list** is in [`sites.json`](sites.json): 50 sites chosen from public popularity rankings (Tranco, Similarweb) and spread across regions. Edit it to change the list.
- **The pages.** Each site is scanned on its home page plus up to 9 key pages from its navigation, one per section of the site first. They are picked once, saved in `sites.json` under `pages`, and reused every week so the weeks compare fairly. Only visible links count, login and account pages are left out, and query strings are dropped. A site is ranked in a week only when at least 5 of its pages were scanned. Delete a site's `pages` to pick them again.
- **The checks** are the Incluo scanner's own (`packages/scan`): axe-core rules for WCAG 2.0 to 2.2, A and AA, in a fresh desktop browser with no login.
- **The grade** is the same A to F as every Incluo report (`packages/scan/grade.mjs`).
- **The order.** By grade, then by barrier load: each failing rule counts 10 if critical, 5 if serious, 2 if moderate, 1 if minor, times the share of sampled pages it was found on. See [`score.mjs`](score.mjs).
- **Polite crawling.** robots.txt is read and obeyed for `IncluoBot` (or `*`), including Crawl-delay. One page at a time per site with at least 3 seconds between pages, at most 10 pages a site a week. The browser's user agent ends in `IncluoBot/1.0 (+https://incluo.org/rankings/)`. A site that blocks us is listed as not ranked, never worked around.

## Files

- `data/sites/<id>.json`: every scan of a site, in the same history format as the app (`packages/scan/history.mjs`).
- `data/reports/<id>.json`: the full report of a site's latest scan: for every failing rule, the pages and the elements it failed on (up to 25 a page), their code and how to fix them. Replaced on every scan.
- `data/rankings.json`: the leaderboard the website is built from, rebuilt after each run by `rank.mjs`.

## Running it

The [Rankings workflow](../.github/workflows/rankings.yml) runs every Monday at 06:17 UTC, commits the results and rebuilds the website. Run it by hand from the Actions tab, optionally for a few site ids, or with "pick" to only choose page samples.

Locally:

```sh
cd packages/scan && npm ci && cd ../..
node rankings/run.mjs --pick            # choose the page samples that are missing
node rankings/run.mjs --only bbc,ikea   # scan a few sites
node rankings/run.mjs                   # scan all 50, about 4 at a time
```

Set `INCLUO_CHROME=/path/to/chrome` to use a browser you already have.
