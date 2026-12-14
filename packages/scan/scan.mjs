// Incluo scanner. Copyright (c) 2026 Marcelo Paiva.
// SPDX-License-Identifier: MIT
// Crawls one website with Playwright and checks every page with axe-core (WCAG 2.0 to 2.2, A to AAA, plus best practices),
// collects cognitive accessibility (W3C COGA) signals, and checks that motion stops when the visitor asks for less.
import { chromium } from 'playwright';
import { AxeBuilder } from '@axe-core/playwright';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag2aaa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const SKIP = /\.(pdf|jpe?g|png|gif|svg|webp|zip|xml|docx?|xlsx?|pptx?|mp4|mp3)$/i;

// Signals for cognitive accessibility (W3C COGA, Making Content Usable). Hints for a human review, not pass or fail.
const COGA = (doc = document, win = window) => {
  const seen = (e) => e.getClientRects().length > 0 && win.getComputedStyle(e).visibility !== 'hidden';
  const text = ((doc.querySelector('main') || doc.body).innerText || '').slice(0, 60000);
  const sentences = text.split(/[.!?]+\s+|\n+/).map((s) => s.trim().split(/\s+/).filter(Boolean).length).filter((n) => n >= 4);
  const fields = [...doc.querySelectorAll('input, select, textarea')].filter((f) => !/^(hidden|submit|button|checkbox|radio|file|range|color|image|reset)$/.test(f.type) && seen(f));
  const personal = fields.filter((f) => /name|mail|phone|tel|address|street|city|zip|postal|country|login|pass|card|birth/i.test([f.name, f.id, f.type, f.getAttribute('aria-label'), f.placeholder].join(' ')));
  const labels = [...doc.querySelectorAll('a[href], button')].filter(seen).map((e) => (e.innerText || e.getAttribute('aria-label') || '').trim().toLowerCase());
  return {
    words: text.split(/\s+/).filter(Boolean).length,
    sentences: sentences.length,
    avgSentence: sentences.length ? Math.round((sentences.reduce((a, b) => a + b, 0) / sentences.length) * 10) / 10 : 0,
    longSentences: sentences.filter((n) => n > 25).length,
    headings: doc.querySelectorAll('h1, h2, h3, h4, h5, h6, [role=heading]').length,
    search: !!doc.querySelector('input[type=search], [role=search], [role=searchbox], input[name=q], input[name*=search i]'),
    help: labels.some((t) => /\b(help|support|contact|faq|feedback|ajuda|ayuda|aide|hilfe|contato|contacto|kontakt|suporte|soporte)\b/.test(t)),
    fields: fields.length,
    personalNoAutocomplete: personal.filter((f) => !f.getAttribute('autocomplete') || f.getAttribute('autocomplete') === 'off').length,
    placeholderOnly: fields.filter((f) => f.placeholder && !(f.labels && f.labels.length) && !f.getAttribute('aria-label') && !f.getAttribute('aria-labelledby') && !f.title).length,
    autoplay: doc.querySelectorAll('video[autoplay], audio[autoplay], marquee, blink').length,
    endlessMotion: doc.getAnimations ? doc.getAnimations().filter((a) => a.playState === 'running' && a.effect && a.effect.getComputedTiming().iterations === Infinity).length : 0,
    captcha: !!doc.querySelector('iframe[src*=recaptcha], iframe[src*=hcaptcha], iframe[src*=turnstile], .g-recaptcha, .h-captcha, [data-sitekey]'),
    timedRefresh: !!doc.querySelector('meta[http-equiv=refresh i]'),
  };
};

// Reduced motion: after the page is asked for less motion, count the animations that still loop or run longer than 5 seconds and move something.
// It sees CSS and Web Animations only. Motion drawn by scripts, canvas or video needs a person to check.
const MOVING = () => {
  const moves = /^(transform|translate|rotate|scale|left|right|top|bottom|inset|margin|backgroundPosition|offsetDistance|offsetPath)/;
  return (document.getAnimations ? document.getAnimations() : []).filter((a) => {
    if (a.playState !== 'running' || !a.effect) return false;
    const t = a.effect.getComputedTiming();
    if (t.iterations !== Infinity && !(t.activeDuration > 5000)) return false;
    if (a.effect.target && !a.effect.target.getClientRects().length) return false;
    return a.effect.getKeyframes().some((k) => Object.keys(k).some((p) => moves.test(p)));
  }).length;
};


// Accept "example.com" as well as "https://example.com". Only http and https, with no login details in the address.
export function toUrl(input) {
  const raw = String(input || '').trim();
  const u = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw);
  if (!/^https?:$/.test(u.protocol) || u.username || u.password || !u.hostname.includes('.') && u.hostname !== 'localhost' && !/^\d+(\.\d+){3}$/.test(u.hostname)) throw new Error('Use a web address like example.com or https://example.com, with no login details in it.');
  return u;
}

// Downloads Playwright's Chromium once, the first time it is needed.
export function installBrowser({ log = console.log, nodeBin = process.execPath, env = process.env } = {}) {
  const cli = createRequire(import.meta.url).resolve('playwright/cli');
  return new Promise((resolve, reject) => {
    const p = spawn(nodeBin, [cli, 'install', 'chromium'], { env, stdio: ['ignore', 'pipe', 'pipe'] });
    p.stdout.on('data', (d) => log(String(d).trimEnd()));
    p.stderr.on('data', (d) => log(String(d).trimEnd()));
    p.on('error', reject);
    p.on('exit', (code) => (code === 0 ? resolve() : reject(new Error('Could not download Chromium (exit ' + code + ').'))));
  });
}

export async function launch(opts = {}) {
  try { return await chromium.launch(opts.launch); }
  catch (e) {
    if (!/Executable doesn't exist|install/i.test(e.message)) throw e;
    (opts.log || console.log)('First run: downloading Chromium for scanning (about 150 MB). This happens once.');
    await installBrowser(opts);
    return chromium.launch(opts.launch);
  }
}

// urls: scan exactly these pages on the start site, in order, and follow no links (the rankings use a fixed sample).
// delay: milliseconds to wait between pages. userAgent: how the browser introduces itself.
export async function scan({ url, max = 200, urls, delay = 0, userAgent, log = console.log, warn = console.warn, onPage, signal, ...opts } = {}) {
  const start = toUrl(url);
  const MAX = Math.min(1000, Math.max(1, Math.floor(Number(urls ? urls.length : max) || 200)));
  const browser = await launch({ log, ...opts });
  try {
    // A fresh browser: no saved logins, no downloads, no service workers.
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: false, serviceWorkers: 'block', ...(userAgent ? { userAgent } : {}) });
    const page = await context.newPage();
    const queue = [start.href];
    const seen = new Set(queue);
    const fixed = Array.isArray(urls);
    const pages = [];
    const add = (href) => {
      try {
        const u = new URL(href, start);
        u.hash = '';
        if (!/^https?:$/.test(u.protocol) || u.origin !== start.origin || SKIP.test(u.pathname) || seen.has(u.href)) return;
        seen.add(u.href);
        queue.push(u.href);
      } catch {}
    };
    if (fixed) for (const u of urls) add(u);
    // Seed from sitemap.xml when the site has one
    if (!fixed) try {
      const res = await context.request.get(new URL('/sitemap.xml', start).href);
      if (res.ok()) for (const m of (await res.text()).matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)) add(m[1]);
    } catch {}
    const rules = new Set();
    while (queue.length && pages.length < MAX && !signal?.aborted) {
      const url = queue.shift();
      if (delay && pages.length) await new Promise((r) => setTimeout(r, delay));
      try {
        // Wait for the page to load, then up to 15 seconds for the network to go quiet. Pages that never go quiet (live news, video,
        // analytics that keep polling) are scanned as they are rather than skipped.
        const resp = await page.goto(url, { waitUntil: 'load', timeout: 45000 });
        await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
        if (!resp || !(resp.headers()['content-type'] || '').includes('text/html')) continue;
        // Never scan a page the site redirected to on another domain.
        if (new URL(page.url()).origin !== start.origin) { warn('skip ' + url + ' (redirected to another site)'); continue; }
        const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
        const coga = await page.evaluate(COGA).catch(() => null);
        if (coga) {
          await page.emulateMedia({ reducedMotion: 'reduce' });
          await page.waitForTimeout(300);
          coga.reducedMotionIgnored = await page.evaluate(MOVING).catch(() => null);
          await page.emulateMedia({ reducedMotion: null });
        }
        pages.push({
          url, title: await page.title(), incomplete: r.incomplete.length, engine: r.testEngine.version, coga,
          violations: r.violations.map((v) => ({
            id: v.id, impact: v.impact, help: v.help, helpUrl: v.helpUrl, tags: v.tags, count: v.nodes.length,
            nodes: v.nodes.slice(0, 25).map((n) => ({ target: n.target, html: n.html.slice(0, 400), failureSummary: n.failureSummary })),
          })),
        });
        if (!fixed) for (const href of await page.$$eval('a[href]', (as) => as.map((a) => a.href))) add(href);
        for (const v of pages[pages.length - 1].violations) rules.add(v.id);
        // Progress line: pages done/limit, the page, distinct failing rules so far, and pages found but not scanned yet.
        log(`${pages.length}/${MAX} ${url} · ${rules.size} issue${rules.size === 1 ? '' : 's'} · ${queue.length} more found`);
        onPage?.(pages.length, MAX, url);
      } catch (e) { warn('skip ' + url + ' (' + e.message.split('\n')[0] + ')'); }
    }
    return { tool: 'incluo', start: start.href, scannedAt: new Date().toISOString(), pages };
  } finally { await browser.close(); }
}
