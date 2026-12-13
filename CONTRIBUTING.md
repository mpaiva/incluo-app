# Contributing to Roll Call

Roll Call is open source, and it gets better with every person who helps. You don't need to write code to make a difference. If you test websites, know the accessibility law in your country, speak another language, or just tried the app and got stuck, we want to hear from you.

Thank you for helping make the web work for everyone.

## Ways to help

### No code needed

- **Tell us where you got stuck.** If a step was confusing, a word was unclear or something didn't work, [open an issue](https://github.com/mpaiva/incluo-app/issues/new/choose). That is the most useful thing a new visitor can do.
- **Report a barrier in Roll Call itself.** A tool that checks accessibility has to be accessible. If you use a screen reader, magnifier, switch, voice control or keyboard only, tell us what works and what doesn't.
- **Check the law for your country.** The Laws section lists 23 laws and standards. If one is out of date, missing or wrong for your country, send a correction with a link to the official source.
- **Review the COGA links.** Roll Call links WCAG criteria and axe-core rules to the W3C cognitive accessibility (COGA) objectives. Those links are our own reading. People with COGA experience can tell us where they're wrong.
- **Improve the words.** Roll Call aims for plain language. Point out jargon, long sentences or anything that reads like a legal verdict.
- **Translate.** Roll Call is English only today. If you'd like to help translate it, open an issue first so we can plan how translations fit in.
- **Spread the word.** Share it with people who build websites, and tell us how they use it.

### With code

- Look for issues labelled [good first issue](https://github.com/mpaiva/incluo-app/labels/good%20first%20issue) or [help wanted](https://github.com/mpaiva/incluo-app/labels/help%20wanted).
- For anything bigger than a small fix, open an issue first and say what you plan. It saves you work if the idea needs to change.
- Fork the repository, make a branch, and open a pull request. The pull request form lists the checks to run.

## Ground rules

- **Accessibility first.** Every change must keep the page usable with a keyboard, a screen reader, zoom to 400%, reduced motion and high contrast. Contrast is 7:1 for text.
- **Plain language.** Short sentences, common words, no jargon without an explanation.
- **Honest claims.** An automated scan finds only part of the barriers. Never word anything as proof that a site conforms.
- **Privacy.** No analytics, trackers or third-party requests in the page.
- **Be kind.** Everyone here follows the [Code of Conduct](CODE_OF_CONDUCT.md).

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

## Licenses for what you contribute

By sending a contribution, you agree it is shared under the same licenses as the project: code under the [MIT License](LICENSE), and words and design under [CC BY 4.0](LICENSE-CONTENT.md).

## Security problems

Please don't report security problems in a public issue. See [SECURITY.md](SECURITY.md) for how to report them privately.
