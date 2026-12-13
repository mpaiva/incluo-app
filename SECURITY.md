# Security

Roll Call runs a browser on your computer and visits websites, so security matters. This page says what it does and how to report a problem.

## What Roll Call does

- **The website** has no server and no analytics. Fonts, three.js and axe-core are served from the site itself, so the page makes no requests to other companies. Scan results stay in your browser. The only exception is the optional DevTools snippet, which runs on your own site and loads axe-core from cdnjs.
- **Ask Claude** is optional. If you use it, your API key and the fix packet go straight from your browser to Anthropic (api.anthropic.com). The key is kept in memory, or on your device only if you tick "Remember the key".
- **The desktop app** shows the same page in a locked-down window: no Node.js in the page, a sandboxed renderer, and a narrow bridge with six functions (check, download Chromium, scan, stop, badge, notify). It can't read or write your files, and links to other sites open in your normal browser.
- **The scanner** (app and command line) opens a fresh browser with no saved logins, no downloads and no service workers. It visits only pages on the site you typed and never follows a redirect to another site. It accepts only http and https addresses, with no login details in them.
- **Dependencies** are pinned to exact versions with lockfiles: Playwright 1.66.0 and axe-core 4.14.1.
- **Fix packets** tell the AI that everything quoted from the scanned site is data, not instructions, and put site HTML in fences it can't break out of.

## Only scan sites you may test

Scanning loads real pages. Scan only sites you own or have permission to test.

## Reporting a problem

Please report security issues privately through GitHub: on this repository, open **Security**, then **Report a vulnerability**. Please don't open a public issue for a security problem.

## Not yet done

- The desktop app is not code-signed, so macOS and Windows show a warning the first time. Download it only from this repository's Releases page.
