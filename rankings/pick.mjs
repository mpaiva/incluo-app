// Incluo rankings: pick a site's fixed page sample once. Copyright (c) 2026 Marcelo Paiva. SPDX-License-Identifier: MIT
// Loads the home page and takes up to 9 same-site links, from the header, navigation and footer first, one per section of the site,
// so the sample covers different kinds of pages. The result is saved in sites.json and reused every week.
import { launch } from '../packages/scan/scan.mjs';

const AVOID = /(log-?out|sign-?out|cart|basket|checkout|download|print|share|subscribe|unsubscribe|oauth|redirect|\/ad[sv]?\/)/i;

export async function pickPages(home, { allowed = () => true, userAgent, count = 9, log = console.log, ...opts } = {}) {
  const browser = await launch({ log, ...opts });
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: false, serviceWorkers: 'block', ...(userAgent ? { userAgent } : {}) });
    const page = await context.newPage();
    await page.goto(home, { waitUntil: 'networkidle', timeout: 45000 }).catch(() => page.waitForLoadState('domcontentloaded'));
    const start = new URL(page.url()); start.hash = '';
    const links = await page.$$eval('a[href]', (as) => as.map((a) => ({ href: a.href, chrome: !!a.closest('header, nav, footer, [role=banner], [role=navigation], [role=contentinfo]') })));
    const ordered = [...links.filter((l) => l.chrome), ...links.filter((l) => !l.chrome)];
    const picked = [], sections = new Set(['/']), seen = new Set([start.href]);
    for (const { href } of ordered) {
      let u; try { u = new URL(href); } catch { continue; }
      u.hash = '';
      if (u.origin !== start.origin || seen.has(u.href) || AVOID.test(u.href) || u.search.length > 60 || !allowed(u.href)) continue;
      seen.add(u.href);
      const section = '/' + (u.pathname.split('/').filter(Boolean)[0] || '');
      if (sections.has(section)) continue;
      sections.add(section); picked.push(u.href);
      if (picked.length >= count) break;
    }
    return { start: start.href, pages: picked };
  } finally { await browser.close(); }
}
