# Contributing to Roll Call

Thank you for helping make the web work for everyone. Issues and pull requests are welcome.

## Ground rules

- **Accessibility first.** Every change must keep the page usable with a keyboard, a screen reader, zoom to 400%, reduced motion and high contrast. Contrast is 7:1 for text.
- **Plain language.** Short sentences, common words, no jargon without an explanation.
- **Honest claims.** An automated scan finds only part of the barriers. Never word anything as proof that a site conforms.
- **Privacy.** No analytics, trackers or third-party requests in the page.

## Layout

| Folder | What it is |
| --- | --- |
| `site/src/` | Page sources: `body.html`, `head.css`, and the scripts. `site/build.py` joins them into `site/dist/index.html`. |
| `packages/scan/` | The scanner and the `roll-call-scan` command, published to npm. |
| `apps/desktop/` | The Electron desktop app. It shows the built page and runs the scanner. |

## Build and try it

```sh
# Website
SKIP=1 python3 site/build.py        # writes site/dist/index.html; open it in a browser

# Command line
cd packages/scan && npm ci && node cli.mjs example.com --max 5

# Desktop app
cd apps/desktop && npm ci && npm start
```

`SKIP=1` skips a check that the page's own scan results, stored in `site/src/self.json`, still match the claims in its footer. Re-run the page's own scan before a release.

## Before you open a pull request

- Run axe-core on the built page in light and dark themes, at 1280 and 320 pixels wide, with every panel open.
- Tab through what you changed and check the focus is always visible.
- Check what you changed with reduced motion turned on.
