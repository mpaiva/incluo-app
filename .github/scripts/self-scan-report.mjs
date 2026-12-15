// Turns a scan of incluo.org into a report on one GitHub issue, so the site's owner
// gets it by email. Each run adds a comment; the issue body keeps the last summary
// so the next run can say what changed.
//
// node .github/scripts/self-scan-report.mjs <scan.json>
// Env: GITHUB_TOKEN, GITHUB_REPOSITORY, NOTIFY (login to mention), RUN_URL, ONLY_IF_CHANGED ("1" = skip when nothing changed)
import { readFile, writeFile, appendFile } from 'node:fs/promises';
import { summarize, diffEntries } from '../../packages/scan/history.mjs';
import { GRADE_SCALE } from '../../packages/scan/grade.mjs';

const TITLE = 'Incluo self-scan of incluo.org';
const MARK = /<!-- incluo-summary: (.*?) -->/s;
const { GITHUB_TOKEN: token, GITHUB_REPOSITORY: repo, NOTIFY: notify = '', RUN_URL: runUrl = '', ONLY_IF_CHANGED: onlyIfChanged = '' } = process.env;

const scan = JSON.parse(await readFile(process.argv[2], 'utf8'));
const entry = summarize(scan);
if (!entry) { console.error('No pages were scanned.'); process.exit(1); }

const api = async (path, opts = {}) => {
  const r = await fetch(`https://api.github.com/repos/${repo}${path}`, {
    ...opts,
    headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'content-type': 'application/json', ...opts.headers },
  });
  if (!r.ok) throw new Error(`${opts.method || 'GET'} ${path}: ${r.status} ${await r.text()}`);
  return r.status === 204 ? null : r.json();
};

// Find the report issue (open or closed) that this workflow made before.
let issue = null;
for (let page = 1; !issue && page <= 10; page++) {
  const list = await api(`/issues?state=all&creator=${encodeURIComponent('github-actions[bot]')}&per_page=100&page=${page}`);
  issue = list.find((i) => i.title === TITLE && !i.pull_request) || null;
  if (list.length < 100) break;
}
let prev = null;
try { prev = issue && JSON.parse(issue.body.match(MARK)?.[1] || 'null'); } catch { prev = null; }

// Every failing rule, all tags (the grade counts only WCAG A and AA; the rest is listed too).
const all = new Map();
for (const p of scan.pages) for (const v of p.violations || []) {
  const r = all.get(v.id) || { id: v.id, impact: v.impact || 'minor', help: v.help || v.id, url: v.helpUrl || '', count: 0, pages: new Set(), examples: [], aa: v.id in entry.rules };
  r.count += v.nodes?.length || 1; r.pages.add(p.url);
  for (const n of v.nodes || []) if (r.examples.length < 3) r.examples.push({ page: p.url, target: [].concat(n.target).join(' '), html: n.html });
  all.set(v.id, r);
}
const IMP = ['critical', 'serious', 'moderate', 'minor'];
const rules = [...all.values()].sort((a, b) => IMP.indexOf(a.impact) - IMP.indexOf(b.impact) || b.count - a.count);
const changed = !prev || prev.grade.letter !== entry.grade.letter || JSON.stringify(Object.keys(prev.rules).sort()) !== JSON.stringify(Object.keys(entry.rules).sort()) || prev.instances !== entry.instances || prev.other !== rules.filter((r) => !r.aa).map((r) => r.id).sort().join(',');

if (onlyIfChanged === '1' && prev && !changed) { console.log('Nothing changed since the last report, so no new comment.'); process.exit(0); }

const g = GRADE_SCALE.find((s) => s.letter === entry.grade.letter);
const pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const code = (s) => '`' + String(s).replace(/`/g, "'").replace(/\s+/g, ' ').slice(0, 160) + '`';
const L = [];
L.push(`## ${rules.length ? '' : '✅ '}Grade ${entry.grade.letter}${g ? ` · ${g.name}` : ''}`);
L.push('', `Scanned ${pl(entry.pages, 'page')} of ${entry.start} on ${entry.scannedAt.slice(0, 16).replace('T', ' ')} UTC with axe-core ${entry.engine}.`);
L.push(rules.length ? `${pl(rules.length, 'rule')} failed, ${pl(rules.reduce((n, r) => n + r.count, 0), 'element')} in all.` : 'No rule failed on any page.');
if (prev) {
  const d = diffEntries(prev, entry);
  L.push('', `**Since ${prev.scannedAt.slice(0, 10)}** (grade ${prev.grade.letter}, ${pl(prev.instances, 'failing element')}): ${d.fixed.length} fixed, ${d.added.length} new, ${d.open.length} still open (WCAG A and AA rules).`);
  for (const r of d.fixed) L.push(`- fixed: ${r.id}`);
  for (const r of d.added) L.push(`- new: ${r.id} (${r.impact}, ${r.count} on ${pl(r.pages, 'page')})`);
}
if (rules.length) {
  L.push('', '| Rule | Impact | Elements | Pages | Counts toward grade |', '|---|---|---:|---:|---|');
  for (const r of rules) L.push(`| [${r.id}](${r.url}) ${r.help.replace(/\|/g, '/')} | ${r.impact} | ${r.count} | ${r.pages.size} | ${r.aa ? 'yes (WCAG A/AA)' : 'no (AAA or best practice)'} |`);
  L.push('', '<details><summary>Examples</summary>', '');
  for (const r of rules) { L.push(`**${r.id}**`); for (const e of r.examples) L.push(`- ${e.page} · ${code(e.target)}: ${code(e.html)}`); L.push(''); }
  L.push('</details>');
}
L.push('', `Full results: download **incluo-self-scan** from [this run](${runUrl}) and load the JSON at https://incluo.org/ (Data section) for the full report and fix packet.`);
if (notify) L.push('', `@${notify}`);
const comment = L.join('\n');

const keep = { ...entry, other: rules.filter((r) => !r.aa).map((r) => r.id).sort().join(',') };
const body = `Incluo scans its own website after each deploy and once a week, and posts the report here. Each report is a comment below; GitHub emails it to watchers of this repository.\n\nLatest: grade ${entry.grade.letter}, ${pl(rules.length, 'failing rule')}, ${entry.scannedAt.slice(0, 10)}.\n\n<!-- incluo-summary: ${JSON.stringify(keep)} -->`;

if (!issue) issue = await api('/issues', { method: 'POST', body: JSON.stringify({ title: TITLE, body }) });
else await api(`/issues/${issue.number}`, { method: 'PATCH', body: JSON.stringify({ body, state: 'open' }) });
const c = await api(`/issues/${issue.number}/comments`, { method: 'POST', body: JSON.stringify({ body: comment }) });
console.log(`Report posted: ${c.html_url}`);
await writeFile('self-scan-report.md', comment);
if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, comment + '\n');
