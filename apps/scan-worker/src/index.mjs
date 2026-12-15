// Incluo scan service: scans a site for incluo.org. Copyright (c) 2026 Marcelo Paiva. SPDX-License-Identifier: MIT
//
// GET /quota answers {"left": 7, "limit": 10}: the visitor's new scans left today.
// POST /scan with {"url": "example.com", "max": 10, "fresh": false}. The answer is a stream of JSON lines:
//   {"quota": {"left": 6, "limit": 10}}                               first, after a new scan is counted
//   {"log": "1/10 https://example.com/ · 3 issues · 12 more found"}   one per page, the same lines the command prints
//   {"result": {...scan...}, "cached": false}                         the scan, in the format the website loads
//   {"error": "..."}                                                  when it could not scan
// Chromium runs in Cloudflare Browser Rendering. The crawl, rules and signals are the incluo command's (packages/scan/crawl.mjs).
import { launch } from '@cloudflare/playwright';
import axeSource from 'axe-core/axe.min.js';
import { crawl, toUrl, TAGS } from '../../../packages/scan/crawl.mjs';
import { makeGuard, plainCheck } from './guard.mjs';

const num = (v, d) => (Number.isFinite(+v) && +v > 0 ? Math.floor(+v) : d);
const today = () => new Date().toISOString().slice(0, 10);
const enc = new TextEncoder();

// Runs axe-core in the page and keeps only what the report uses, so little data crosses back to the Worker.
async function analyze(page) {
  if (!(await page.evaluate(() => !!window.axe).catch(() => false))) await page.evaluate(axeSource);
  return page.evaluate(async (tags) => {
    const r = await window.axe.run(document, { runOnly: { type: 'tag', values: tags }, resultTypes: ['violations'] });
    return {
      engine: r.testEngine.version, incomplete: r.incomplete.length,
      violations: r.violations.map((v) => ({
        id: v.id, impact: v.impact, help: v.help, helpUrl: v.helpUrl, tags: v.tags, count: v.nodes.length,
        nodes: v.nodes.slice(0, 25).map((n) => ({ target: n.target, html: n.html.slice(0, 400), failureSummary: n.failureSummary })),
      })),
    };
  }, TAGS);
}

function cors(req, env) {
  const origin = req.headers.get('origin') || '';
  const allowed = String(env.ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  const h = { 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400', vary: 'origin' };
  if (allowed.includes(origin)) h['access-control-allow-origin'] = origin;
  return h;
}
const answer = (req, env, status, body) => new Response(JSON.stringify(body) + '\n', { status, headers: { ...cors(req, env), 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store' } });
const fail = (req, env, status, error) => answer(req, env, status, { error });

// Counts in KV are approximate (KV is eventually consistent), which is fine for a daily cap.
// Returns the count after this scan, or false when the limit is reached.
async function bump(kv, key, limit) {
  const n = +(await kv.get(key)) || 0;
  if (n >= limit) return false;
  await kv.put(key, String(n + 1), { expirationTtl: 60 * 60 * 26 });
  return n + 1;
}
const visitor = (req) => req.headers.get('cf-connecting-ip') || 'unknown';
async function quota(req, env, used) {
  const limit = num(env.DAILY_PER_VISITOR, 10);
  if (used == null) used = +(await env.CACHE.get(`n:ip:${today()}:${visitor(req)}`)) || 0;
  return { left: Math.max(0, limit - used), limit };
}

export async function handle(req, env, ctx, deps = {}) {
  const url = new URL(req.url);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req, env) });
  if (url.pathname === '/' && req.method === 'GET') return new Response('Incluo scan service. Scan from https://incluo.org/.\n', { headers: { 'content-type': 'text/plain' } });
  if (url.pathname === '/quota' && req.method === 'GET') return answer(req, env, 200, await quota(req, env));
  if (url.pathname !== '/scan' || req.method !== 'POST') return fail(req, env, 404, 'Not found.');
  const origin = req.headers.get('origin');
  if (origin && !cors(req, env)['access-control-allow-origin']) return fail(req, env, 403, 'Scans can be started from incluo.org only.');

  let body;
  try { body = JSON.parse(await req.text()); } catch { return fail(req, env, 400, 'Send the address as JSON: {"url": "example.com"}.'); }
  let start;
  try { start = toUrl(body.url); } catch (e) { return fail(req, env, 400, e.message); }
  start.hash = '';
  const MAX = num(env.MAX_PAGES, 10);
  const max = Math.min(MAX, num(body.max, MAX));
  const fetchImpl = deps.fetch || fetch;
  const guard = makeGuard(fetchImpl, env.DOH || undefined);
  if (!plainCheck(start.href) || !(await guard(start.href))) {
    return fail(req, env, 400, 'Incluo can scan public websites only. Use an address on the internet, like example.com, on the usual web ports.');
  }

  // Repeat scans of the same address within a few hours come from the cache and cost nothing.
  const key = `scan:v1:${max}:${start.href}`;
  if (!body.fresh) {
    const hit = await env.CACHE.get(key);
    if (hit) return answer(req, env, 200, { result: JSON.parse(hit), cached: true, quota: await quota(req, env) });
  }

  const ip = visitor(req);
  if (env.PER_MINUTE) {
    const { success } = await env.PER_MINUTE.limit({ key: ip });
    if (!success) return fail(req, env, 429, 'Too many scans at once. Wait a minute, then try again.');
  }
  const used = await bump(env.CACHE, `n:ip:${today()}:${ip}`, num(env.DAILY_PER_VISITOR, 10));
  if (!used) {
    return fail(req, env, 429, 'You have used today’s free scans. Try again tomorrow, or scan every page with the desktop app or the incluo command.');
  }
  if (!(await bump(env.CACHE, `n:all:${today()}`, num(env.DAILY_TOTAL, 200)))) {
    return fail(req, env, 503, 'The online scanner has reached its limit for today. Try again tomorrow, or scan with the desktop app or the incluo command.');
  }

  const { readable, writable } = new TransformStream();
  const out = writable.getWriter();
  const send = (o) => out.write(enc.encode(JSON.stringify(o) + '\n')).catch(() => {});
  const stop = new AbortController();
  req.signal?.addEventListener?.('abort', () => stop.abort()); // the visitor closed the page or pressed Stop
  const limit = setTimeout(() => stop.abort(), num(env.TIME_LIMIT_SECONDS, 150) * 1000);

  send({ quota: await quota(req, env, used) });
  const work = (async () => {
    let browser;
    try {
      try { browser = await (deps.launch || launch)(env.BROWSER, { keep_alive: 30000 }); }
      catch (e) { console.error('launch', e); await send({ error: 'The online scanner is busy right now. Try again in a minute.' }); return; }
      const json = await crawl({
        browser, analyze, url: start.href, max, signal: stop.signal, allow: guard, timeout: 30000, idle: 5000,
        userAgent: env.USER_AGENT || undefined,
        sitemap: async (where) => {
          if (!(await guard(where))) return null;
          const res = await fetchImpl(where, { redirect: 'follow' }).catch(() => null);
          if (!res?.ok) return null;
          const text = await res.text();
          return text.slice(0, 2_000_000);
        },
        log: (line) => send({ log: line }),
        warn: (line) => send({ log: line }),
      });
      if (!json.pages.length) { await send({ error: 'No pages could be scanned. Check the address and that the site is up and open to visitors.' }); return; }
      json.source = 'incluo.org';
      ctx.waitUntil(env.CACHE.put(key, JSON.stringify(json), { expirationTtl: num(env.CACHE_SECONDS, 21600) }));
      await send({ result: json, cached: false });
    } catch (e) {
      console.error('scan', e);
      await send({ error: 'The scan stopped with an error: ' + String(e.message || e).split('\n')[0] });
    } finally {
      clearTimeout(limit);
      await browser?.close().catch(() => {});
      await out.close().catch(() => {});
    }
  })();
  ctx.waitUntil(work);
  return new Response(readable, { headers: { ...cors(req, env), 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
}

export default { fetch: (req, env, ctx) => handle(req, env, ctx) };
