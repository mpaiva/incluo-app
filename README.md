# Incluo

**Make the web work for everyone.**

Incluo audits a whole website for accessibility barriers, explains which laws and standards are affected around the world, and turns the results into a fix packet you can hand to Claude, Codex or any AI assistant.

By Marcelo Paiva.

![Incluo: Make the web work for everyone. A website address field and a Start scan button.](docs/screenshot.png)

## What it does

- **Scans the whole site.** Follows the sitemap and same-site links, renders each page in a real browser and checks it with axe-core against WCAG 2.0, 2.1 and 2.2, Levels A to AAA, plus best practices.
- **Checks cognitive accessibility.** Collects signals for the W3C COGA objectives, such as long sentences, time limits and unclear links.
- **Checks motion.** Finds animation that keeps running when the visitor asks for reduced motion.
- **Maps the law.** Shows 23 laws and standards, from the ADA and Section 508 to the European Accessibility Act and EN 301 549, and which ones your results touch.
- **Explains ACRs and VPATs.** Which report fits which country.
- **Lists manual checks.** An automated scan finds only part of the barriers. Incluo says what a person still needs to test.
- **Finds experts.** A map of IAAP Certified Professionals in Web Accessibility (CPWA) by country. Counts only, no names.
- **Writes a fix packet.** One Markdown file with every issue, where it is and how to fix it, ready for any AI assistant.

## Three ways to use it

### 1. The website

Open **https://incluo.org/**. Load a scan file, see the report, download the fix packet. Nothing is uploaded.

### 2. The desktop app

Download from [Releases](https://github.com/mpaiva/incluo-app/releases/latest):

| System | File |
| --- | --- |
| macOS (Apple silicon and Intel) | `Incluo-mac.dmg` |
| Windows | `Incluo-Setup.exe` |
| Linux | `Incluo.AppImage` |

Type an address and press **Start scan**. The first scan downloads Chromium (about 150 MB).

The app is not code-signed yet:

- **macOS:** right-click the app, choose **Open**, then **Open** again.
- **Windows:** on the SmartScreen warning, choose **More info**, then **Run anyway**.
- **Linux:** make the file executable: `chmod +x Incluo.AppImage`.

When a new version is out, the app shows a bar at the top with a **Download** button that opens the release page. Install it over the old one. The app checks once at launch by asking GitHub for the latest release; it sends nothing about you or your scans. To turn the check off, start the app with `INCLUO_NO_UPDATE_CHECK=1`.

### 3. One command

Needs Node 18 or newer.

```sh
npx incluo example.com
```

This saves `a11y-scan.json`. Load it in the website or the app. Options: `--max 50` for fewer pages, `--chrome` to use your installed Chrome. See [packages/scan](packages/scan).

## Ask an AI to fix it

Every report ends with a fix packet, `a11y-fix-packet.md`. Give it to the AI assistant you already use: Claude, ChatGPT or Codex, Copilot, Cursor and others.

Or press **Ask Claude** in Incluo and paste your own Anthropic API key. The request goes straight from your browser to Anthropic. Incluo has no server and never sees your key. The key is forgotten when you close the page unless you tick **Remember the key**.

## Privacy

- No accounts, no analytics, no trackers, no server.
- Fonts and libraries are served from the site itself.
- Scan results stay on your computer.
- The desktop app makes one request at launch, to GitHub, to see whether a newer version exists.
- The experts map shows how many CPWAs each country has, never who they are.

## Honest limits

- An automated scan finds roughly a third to a half of WCAG issues. It is a starting point, not proof of conformance.
- COGA signals are hints for a person to review, not failures.
- The report's grade (A to F) reflects this. A clean scan gets a B. An A needs a person to finish the manual checks, so a scan alone never earns one. Below B, the letter follows the worst impact found and how many pages it reaches (rules in `packages/scan/grade.mjs`).
- Scan only sites you own or have permission to test.

## Build from source

```sh
git clone https://github.com/mpaiva/incluo-app && cd incluo-app

# Website: writes site/dist/index.html
SKIP=1 python3 site/build.py

# Command line
cd packages/scan && npm ci && node cli.mjs example.com --max 5 && cd ../..

# Desktop app
cd apps/desktop && npm ci && npm start     # run
npm run dist                               # package for this system
```

Releases are built by GitHub Actions when a `v*` tag is pushed. See [.github/workflows](.github/workflows). To release:

1. Set `version` in `apps/desktop/package.json` (for example `0.2.0`) and merge it to `main`.
2. Tag that commit with the same version and push the tag: `git tag v0.2.0 && git push origin v0.2.0`.

The workflow stops if the tag and the app version differ, then builds the three installers and publishes the release. Apps already installed see it at their next launch.

## Licenses

- Code: [MIT](LICENSE).
- Words and design, including the app icon: [CC BY 4.0](LICENSE-CONTENT.md). Credit "Incluo by Marcelo Paiva".
- Third-party parts keep their own licenses: axe-core (MPL 2.0), three.js (MIT), Playwright (Apache 2.0), Barlow and IBM Plex Mono (OFL 1.1).

## Contribute

Incluo is open source and welcomes help from everyone, not only developers:

- **Tried it and got stuck?** [Open an issue](https://github.com/mpaiva/incluo-app/issues/new/choose) and tell us where.
- **Use assistive technology?** Tell us what works and what doesn't in Incluo itself.
- **Know the accessibility law in your country?** Help keep the Laws section right.
- **Write code?** Start with a [good first issue](https://github.com/mpaiva/incluo-app/labels/good%20first%20issue).

Read [CONTRIBUTING.md](CONTRIBUTING.md) to get started. Everyone follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## Security

See [SECURITY.md](SECURITY.md). Report security problems privately through **Security > Report a vulnerability**.
