// Incluo rankings: a small robots.txt reader. Copyright (c) 2026 Marcelo Paiva. SPDX-License-Identifier: MIT
// Follows the groups for our agent name, or "*" when none names us. Longest matching rule wins, Allow wins a tie (RFC 9309).
export const AGENT = 'IncluoBot';

export async function robots(origin, fetcher = fetch) {
  let text = '';
  try {
    const r = await fetcher(new URL('/robots.txt', origin), { headers: { 'user-agent': AGENT }, signal: AbortSignal.timeout(15000) });
    if (r.status >= 500) return { allowed: () => false, delay: 0, reason: 'robots.txt unavailable' }; // RFC 9309: treat a server error as disallow all
    if (r.ok) text = await r.text();
  } catch { return { allowed: () => false, delay: 0, reason: 'robots.txt unreachable' }; }
  return parse(text);
}

export function parse(text, agent = AGENT) {
  const groups = []; let cur = null, lastWasAgent = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim(); const m = line.match(/^([a-z-]+)\s*:\s*(.*)$/i); if (!m) continue;
    const key = m[1].toLowerCase(), val = m[2].trim();
    if (key === 'user-agent') { if (!lastWasAgent) groups.push(cur = { agents: [], rules: [], delay: 0 }); cur.agents.push(val.toLowerCase()); lastWasAgent = true; continue; }
    lastWasAgent = false; if (!cur) continue;
    if (key === 'allow' || key === 'disallow') { if (val || key === 'allow') cur.rules.push({ allow: key === 'allow', path: val }); }
    else if (key === 'crawl-delay') cur.delay = Math.min(30, Number(val) || 0);
  }
  const mine = groups.filter((g) => g.agents.some((a) => a !== '*' && agent.toLowerCase().includes(a)));
  const use = mine.length ? mine : groups.filter((g) => g.agents.includes('*'));
  const rules = use.flatMap((g) => g.rules);
  const re = (p) => new RegExp('^' + p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$'));
  return {
    delay: Math.max(0, ...use.map((g) => g.delay)),
    allowed(url) {
      const u = new URL(url); const path = u.pathname + u.search; let best = null;
      for (const r of rules) if (re(r.path).test(path) && (!best || r.path.length > best.path.length || (r.path.length === best.path.length && r.allow))) best = r;
      return !best || best.allow;
    },
  };
}
