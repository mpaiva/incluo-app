// Incluo rankings: pick a site's fixed page sample once. Copyright (c) 2026 Marcelo Paiva. SPDX-License-Identifier: MIT
// Loads the home page and takes up to 9 same-site links that a visitor can see, from the header, navigation and footer first,
// one per section of the site so the sample covers different kinds of pages. Sites with few sections (Wikipedia is nearly all
// /wiki/) are topped up with other visible links. Addresses are saved without query strings or tracking tags, in sites.json,
// and reused every week.
import { launch } from '../packages/scan/scan.mjs';

// Pages a visitor without an account can't use, or that only make sense with one.
const AVOID = /(log-?in|log-?out|sign-?in|sign-?out|sign-?up|register|account|favou?rites|wish-?list|saved|cart|basket|checkout|download|print|share|subscribe|unsubscribe|oauth|redirect|\/ad[sv]?\/)/i;

export async function pickPages(home, { allowed = () => true, userAgent, count = 9, log = console.log, ...opts } = {}) {
  const browser = await launch({ log, ...opts });
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: false, serviceWorkers: 'block', ...(userAgent ? { userAgent } : {}) });
    const page = await context.newPage();
    await page.goto(home, { waitUntil: 'load', timeout: 45000 });
    await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    const start = new URL(page.url()); start.hash = '';
    // Only links a visitor can see now: menus that are folded away hold deep pages of one section (Apple's Mac flyout).
    const links = await page.$$eval('a[href]', (as) => as.filter((a) => a.getClientRects().length && getComputedStyle(a).visibility !== 'hidden')
      .map((a) => ({ href: a.href, chrome: !!a.closest('header, nav, footer, [role=banner], [role=navigation], [role=contentinfo]') })));
    const ordered = [...links.filter((l) => l.chrome), ...links.filter((l) => !l.chrome)];
    const candidates = [], seen = new Set([start.href]);
    for (const { href } of ordered) {
      let u; try { u = new URL(href); } catch { continue; }
      u.hash = ''; u.search = '';
      if (u.origin !== start.origin || seen.has(u.href) || u.pathname === start.pathname || AVOID.test(u.pathname) || !allowed(u.href)) continue;
      seen.add(u.href); candidates.push(u);
    }
    // One per section first, then fill up with whatever is left, in page order.
    const picked = [], sections = new Set();
    for (const u of candidates) {
      if (picked.length >= count) break;
      const section = u.pathname.split('/').filter(Boolean)[0] || '';
      if (!sections.has(section)) { sections.add(section); picked.push(u.href); }
    }
    for (const u of candidates) { if (picked.length >= count) break; if (!picked.includes(u.href)) picked.push(u.href); }
    return { start: start.href, pages: picked };
  } finally { await browser.close(); }
}
