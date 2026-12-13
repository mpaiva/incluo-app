# roll-call-scan

Scan a whole website for accessibility barriers, from one command.

```sh
npx roll-call-scan example.com
```

It follows the sitemap and same-site links, renders each page in Chromium, and checks it with axe-core against WCAG 2.0, 2.1 and 2.2 (Levels A to AAA) plus best practices. It also collects cognitive accessibility signals (W3C COGA) and checks that motion stops when the visitor asks for less. Results are saved to `a11y-scan.json`.

Load that file in **Roll Call** at https://mpaiva.github.io/incluo-app/ to see the report, which laws and standards are affected worldwide, and a fix packet for Claude, Codex or any AI assistant.

## Options

| Option | What it does |
| --- | --- |
| `--max`, `-m` | Most pages to scan, 1 to 1000. Default 200. |
| `--out`, `-o` | Where to save the results. Default `a11y-scan.json`. |
| `--chrome` | Use your installed Google Chrome instead of downloading Chromium. |

The first run downloads Playwright's Chromium (about 150 MB), unless you use `--chrome`.

## Use it in code

```js
import { scan } from 'roll-call-scan';
const result = await scan({ url: 'example.com', max: 50 });
```

## Good to know

- Needs Node 18 or newer.
- Visits only the site you name, in a fresh browser with no saved logins. Never follows a redirect to another site.
- Nothing is sent anywhere. Scan only sites you own or may test.
- An automated scan finds only part of the barriers. A person still needs to check the rest.

MIT License. By Marcelo Paiva. Part of [Roll Call](https://github.com/mpaiva/incluo-app).
