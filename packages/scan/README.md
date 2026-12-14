# incluo

Scan a whole website for accessibility barriers, from one command.

```sh
npx incluo example.com
```

It follows the sitemap and same-site links, renders each page in Chromium, and checks it with axe-core against WCAG 2.0, 2.1 and 2.2 (Levels A to AAA) plus best practices. It also collects cognitive accessibility signals (W3C COGA) and checks that motion stops when the visitor asks for less. Results are saved to `a11y-scan.json`.

Load that file in **Incluo** at https://incluo.org/ to see the report, which laws and standards are affected worldwide, and a fix packet for Claude, Codex or any AI assistant.

## Options

| Option | What it does |
| --- | --- |
| `--max`, `-m` | Most pages to scan, 1 to 1000. Default 200. |
| `--out`, `-o` | Where to save the results. Default `a11y-scan.json`. |
| `--history` | Add this scan to a history file, such as `example-history.json`, and print what changed since the last scan in it: rules fixed, new and still open. |
| `--chrome` | Use your installed Google Chrome instead of downloading Chromium. |

The first run downloads Playwright's Chromium (about 150 MB), unless you use `--chrome`.

## Grade

After a scan the command prints a grade from A to F, counted against WCAG 2.2 Levels A and AA. A clean scan gets a B: automated rules catch only part of the barriers, so an A is left for a person who has finished the manual checks. C means serious barriers on a few pages or only moderate and minor ones, D means critical barriers or serious ones on more than a quarter of the pages, and F means critical barriers on more than a quarter of the pages.

## History

Each scan with `--history site-history.json` adds a short summary to that file, oldest first, and compares it with the scan before. The website and the desktop app keep the same summaries on your computer and show them under the report as **Progress over time**. The format is documented at the top of `history.mjs`:

```json
{ "format": "incluo.history", "v": 1, "site": "example.com", "history": [
  { "scannedAt": "2026-12-13T19:00:00.000Z", "start": "https://example.com/", "pages": 120, "review": 34, "engine": "4.10.2",
    "grade": { "letter": "C", "rank": 2 }, "impact": { "critical": 0, "serious": 12, "moderate": 40, "minor": 3 }, "instances": 240,
    "rules": { "color-contrast": { "impact": "serious", "help": "Elements must meet minimum color contrast ratio thresholds", "pages": 12, "count": 80 } } }
] }
```

Only WCAG 2.x Level A and AA rules are counted, so every entry is graded the same way. `impact` counts the pages reached at each impact.

## Use it in code

```js
import { scan } from 'incluo';
const result = await scan({ url: 'example.com', max: 50 });

import { summarize, addEntry, diffEntries, siteKey, emptyHistory } from 'incluo/history';
const entry = summarize(result); // one history entry
```

## Good to know

- Needs Node 18 or newer.
- Visits only the site you name, in a fresh browser with no saved logins. Never follows a redirect to another site.
- Nothing is sent anywhere. Scan only sites you own or may test.
- An automated scan finds only part of the barriers. A person still needs to check the rest.

MIT License. By Marcelo Paiva. Part of [Incluo](https://github.com/mpaiva/incluo-app).
