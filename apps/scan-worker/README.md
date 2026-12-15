# Incluo online scanner

The service behind **Start scan** on [incluo.org](https://incluo.org/). It runs at `https://scan.incluo.org` as a Cloudflare Worker.

- Chromium runs in [Cloudflare Browser Rendering](https://developers.cloudflare.com/browser-run/), driven by `@cloudflare/playwright`.
- Each page is checked by `crawl()` from [packages/scan/crawl.mjs](../../packages/scan/crawl.mjs), the same crawl, axe-core rules, COGA and motion signals as the `incluo` command and the desktop app. axe-core 4.14.1 runs in the page itself (the app uses `@axe-core/playwright`, which also checks inside frames).
- Up to 10 pages a scan (`MAX_PAGES`), 30 seconds per page load, 150 seconds a scan.

## API

`POST /scan` with `{"url": "example.com", "max": 10, "fresh": false}`, from `https://incluo.org` (CORS). The answer streams JSON lines:

```
{"log": "1/10 https://example.com/ · 3 issues · 12 more found"}
{"result": { ...the scan, the format the website loads... }, "cached": false}
```

or `{"error": "..."}`, with status 400, 403, 429 or 503 when it refuses before starting.

## Safety

- **Public internet only** ([src/guard.mjs](src/guard.mjs)). http and https on ports 80 and 443, no login details, no `localhost`, `.local`, `.internal` and similar names. Every name is looked up over DNS over HTTPS and all its addresses must be public (no private, loopback, link-local, cloud metadata, carrier NAT, multicast or documentation ranges, IPv4 or IPv6). The check runs on every request the browser makes, not only the address typed, and redirects to another site are never scanned.
- **Limits.** 2 new scans a minute per IP (Workers rate limiting), 10 a day per IP and 200 a day in all (KV counters, deleted after a day). Cached reports don't count.
- **Cache.** A report is kept in KV for 6 hours, keyed by address and page limit. `fresh: true` (the site's Scan again) skips it.

## Run it

```sh
npm ci
npm test                 # address checks, no network
CI=1 npx wrangler dev    # local Chromium; CI=1 adds --no-sandbox when running as root
```

Deploys from `.github/workflows/scan-worker.yml` on every push to `main` that touches it. The workflow needs the `CLOUDFLARE_API_TOKEN` secret and creates the `incluo-scan-cache` KV namespace on first run.
