# Incluo rankings pages: incluo.org/rankings/ and one page per site. Copyright (c) 2026 Marcelo Paiva. SPDX-License-Identifier: MIT
# Static HTML from rankings/data, written at build time. No script is needed to read them.
import json, os, shutil, datetime
from html import escape as e

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, '..', 'rankings')
GRADES = {'A': 'Verified', 'B': 'Clean automated scan', 'C': 'Needs work', 'D': 'Poor', 'F': 'Failing'}
IMPACTS = ['critical', 'serious', 'moderate', 'minor']

def day(iso):
    d = datetime.date.fromisoformat(iso[:10])
    return f'{d.strftime("%B")} {d.day}, {d.year}'

# The grade card from the scan report (#grade in body.html, renderGrade in core.js), drawn at build time.
# The wording follows packages/scan/grade.mjs; keep the two in step.
SCALE = [('A', 'Needs a person'), ('B', 'Clean scan'), ('C', 'Needs work'), ('D', 'Poor'), ('F', 'Failing')]

def grade_reason(entry, rep):
    pages = entry['pages']; imp = entry['impact']
    crit, ser = imp['critical'], imp['serious']
    if rep:  # exact: pages with any moderate or minor failure
        rest = len({p['url'] for r in rep['rules'] if r['impact'] in ('moderate', 'minor') for p in r['pages']})
    else:
        rest = max(imp['moderate'], imp['minor'])
    of = lambda n: ('both pages' if pages == 2 else f'all {pages} pages') if n == pages and pages > 1 else f'{n} of {plural(pages, "page")}'
    wide = lambda n: n / pages > 0.25
    if wide(crit): return f'Critical barriers on {of(crit)}. Critical means some people cannot use the page at all.'
    if crit: return f'Critical barriers on {of(crit)}' + (f', serious ones on {of(ser)}' if ser else '') + '.'
    if wide(ser) or ser: return f'Serious barriers on {of(ser)}. No critical ones.'
    if entry['rules']: return f'Only moderate and minor barriers, on {of(rest)}.'
    return f'The automated rules found no failures on the {"page" if pages == 1 else str(pages) + " pages"} scanned.'

def grade_card(entry, rep):
    letter = entry['grade']['letter']; rank = entry['grade']['rank']
    dash = (len(SCALE) - rank) / len(SCALE) * 212.06
    review = entry.get('review') or 0
    note = 'A scan alone cannot earn an A. ' + (f'Still to check by hand: {plural(review, "item")} flagged for human review.' if review else 'A person still needs to check with a keyboard and a screen reader.')
    scale = ''.join(f'<li{" aria-current=\"true\"" if i == rank else ""}{" class=\"manual\"" if i == 0 else ""}><b>{l}</b><span>{t}</span></li>' for i, (l, t) in enumerate(SCALE))
    return f'''<div class="grade" data-g="{letter}" role="group" aria-labelledby="gname">
<div class="gring" aria-hidden="true"><svg viewBox="0 0 100 100"><g transform="rotate(135 50 50)" fill="none"><circle class="gk" cx="50" cy="50" r="37" stroke-dasharray=".8 4.043"/><circle class="gt" cx="50" cy="50" r="45" stroke-dasharray="212.06 282.74"/><circle class="gc" cx="50" cy="50" r="45" stroke-dasharray="{dash:.2f} 282.74"/></g></svg><b>{letter}</b></div>
<div class="gtext"><p class="gkick">Grade</p><p class="gname" id="gname"><span class="vh">Grade </span>{letter}<span aria-hidden="true"> · </span><span class="vh">, </span>{GRADES[letter]}</p><p class="gwhy">{e(grade_reason(entry, rep))}</p></div>
<p class="gnote">{e(note)}</p>
<ol class="gscale" aria-label="Grade scale, best to worst">{scale}</ol>
</div>'''

def plural(n, word):
    return f'{n} {word}{"" if n == 1 else "s"}'

def change(r):
    if not r['rank']: return '<span class="chg">Not ranked</span>'
    if r['prevRank'] is None: return '<span class="chg new">New</span>'
    d = r['prevRank'] - r['rank']
    if d > 0: return f'<span class="chg up"><span aria-hidden="true">▲ </span>Up {d}</span>'
    if d < 0: return f'<span class="chg down"><span aria-hidden="true">▼ </span>Down {-d}</span>'
    return '<span class="chg same">Same</span>'

def grade(letter, big=False):
    if not letter: return '<span class="gb none">None</span>'
    return f'<span class="gb{" big" if big else ""}" data-g="{letter}"><b>{letter}</b><span class="vh"> grade, </span><span class="gn">{GRADES[letter]}</span></span>'

def spark(trend, n, w=120, h=32, big=False):
    pts = [(i, t['rank']) for i, t in enumerate(trend) if t['rank']]
    if not pts: return ''
    span = max(1, len(trend) - 1)
    x = lambda i: 4 + (w - 8) * (i / span if len(trend) > 1 else .5)
    y = lambda r: 4 + (h - 8) * ((r - 1) / max(1, n - 1))
    path = ' '.join(f'{"M" if k == 0 else "L"}{x(i):.1f},{y(r):.1f}' for k, (i, r) in enumerate(pts))
    li, lr = pts[-1]
    grid = ''.join(f'<line x1="0" x2="{w}" y1="{y(r):.1f}" y2="{y(r):.1f}"/>' for r in (1, n)) if big else ''
    return f'<svg class="spark{" big" if big else ""}" viewBox="0 0 {w} {h}" width="{w}" height="{h}" aria-hidden="true" focusable="false"><g class="gl">{grid}</g><path d="{path}"/><circle cx="{x(li):.1f}" cy="{y(lr):.1f}" r="{4 if big else 2.5}"/></svg>'

def trend_text(trend):
    ranked = [t for t in trend if t['rank']]
    if len(ranked) < 2: return 'First week ranked.' if ranked else 'No ranked weeks yet.'
    return f'Rank {ranked[0]["rank"]} in the week of {day(ranked[0]["week"])}, rank {ranked[-1]["rank"]} now, over {len(ranked)} weeks.'

GAUGE = {'A': 1, 'B': .8, 'C': .6, 'D': .4, 'F': .2}

def gauge(text, label, part, g=''):
    """A round gauge like the ones on the main page. The drawing is decoration, the text says it all."""
    arc = f'<circle class="gv" cx="50" cy="50" r="45" stroke-dasharray="{212.06 * max(0, min(1, part)):.2f} 282.74"/>' if part > 0 else ''
    return f'''<div class="g"{f' data-g="{g}"' if g else ""}><svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><g transform="rotate(135 50 50)" fill="none"><circle class="gk" cx="50" cy="50" r="37" stroke-dasharray=".8 4.043"/><circle class="gt" cx="50" cy="50" r="45" stroke-dasharray="212.06 282.74"/>{arc}</g></svg><b>{text}</b> <span>{label}</span></div>'''

def arc(count, at=None):
    """The arc timeline: one dot per ranked site, best on the left, this page's site lit."""
    y = lambda t: 100 * (.8 - 1.2 * t * (1 - t))
    dots = ''.join(f'<i{" class=on" if i + 1 == at else ""} style="left:{100 * t:.2f}%;top:{y(t):.2f}%"></i>' for i in range(count) for t in [i / max(1, count - 1)])
    return f'<div class="arc" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false"><path d="M0 80Q50 20 100 80"/></svg>{dots}</div>'

def step(way, r, up):
    """Previous or next ranked site. At either end it stays in place, marked as unavailable, like the main page's arrows."""
    word = {'prev': 'Previous', 'next': 'Next'}[way]
    icon = f'<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="{"M10 2 4 8l6 6" if way == "prev" else "m6 2 6 6-6 6"}"/></svg>'
    if not r: return f'<a class="step {way}" role="link" aria-disabled="true">{icon}<span class="st"><span class="w">{word}</span> <span class="to">{"Top of the list" if way == "prev" else "End of the list"}</span></span></a>'
    return f'<a class="step {way}" rel="{way}" href="{up}{e(r["id"])}/">{icon}<span class="st"><span class="w">{word}</span> <span class="to">{r["rank"]}. {e(r["name"])}</span></span></a>'

def bar(left, mid, right, label='Ranked sites'):
    return f'<nav class="cmd space" aria-label="{label}"><div class="gz">{left}</div>{mid}<div class="gz">{right}</div></nav>'

def index_bar(ranked, n):
    if not ranked: return ''
    by = lambda gs: sum(1 for r in ranked if r['grade'] in gs)
    k = len(ranked)
    mid = f'<div class="mid">{arc(k)}<p class="now-at"><b>Top 50</b> <span>{k} of {n} sites ranked</span></p></div>' + step('next', ranked[0], '').replace('>Next<', '>Start with<').replace(' rel="next"', '')
    return bar(gauge(f'{k}/{n}', 'Ranked', k / n) + gauge(by('ABC'), 'C or better', by('ABC') / k, 'C'), mid, gauge(by('D'), 'Poor (D)', by('D') / k, 'D') + gauge(by('F'), 'Failing (F)', by('F') / k, 'F'))

def site_bar(r, ranked):
    k = len(ranked)
    if not r['rank']:
        return bar('', f'<div class="mid">{arc(k)}<p class="now-at"><b>{e(r["name"])}</b> <span>Not ranked</span></p></div><a class="step next" href="../"><svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="m6 2 6 6-6 6"/></svg><span class="st"><span class="w">Go to</span> <span class="to">The Top 50 list</span></span></a>', '')
    i = r['rank'] - 1
    mid = step('prev', ranked[i - 1] if i else None, '../') + f'<div class="mid">{arc(k, r["rank"])}<p class="now-at"><b>{e(r["name"])}</b> <span>Rank {r["rank"]} of {k} · Grade {r["grade"]}</span></p></div>' + step('next', ranked[i + 1] if i + 1 < k else None, '../')
    return bar(gauge(f'{r["rank"]}/{k}', 'Rank', (k - i) / k) + gauge(r['grade'], GRADES[r['grade']].replace('Clean automated scan', 'Clean scan'), GAUGE[r['grade']], r['grade']), mid,
               gauge(r['rules'], 'Failing rules', min(1, r['rules'] / 20), r['grade']) + gauge(f'{r["impact"]["critical"]}/{r["pages"]}', 'Critical pages', r['impact']['critical'] / r['pages'], 'F'))

def shell(title, desc, body, depth, tokens, css, foot=''):
    up = '../' * depth
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<meta name="author" content="Marcelo Paiva">
<link rel="icon" type="image/png" sizes="32x32" href="{up}icon-32.png">
<link rel="icon" type="image/png" sizes="256x256" href="{up}icon.png">
<link rel="apple-touch-icon" href="{up}icon.png">
<link rel="license" href="https://creativecommons.org/licenses/by/4.0/">
<style>
@font-face{{font-family:'Barlow';font-weight:400;font-display:swap;src:url({up}vendor/fonts/barlow-latin-400-normal.woff2) format('woff2')}}
@font-face{{font-family:'Barlow';font-weight:500;font-display:swap;src:url({up}vendor/fonts/barlow-latin-500-normal.woff2) format('woff2')}}
@font-face{{font-family:'Barlow';font-weight:700;font-display:swap;src:url({up}vendor/fonts/barlow-latin-700-normal.woff2) format('woff2')}}
@font-face{{font-family:'IBM Plex Mono';font-weight:400;font-display:swap;src:url({up}vendor/fonts/ibm-plex-mono-latin-400-normal.woff2) format('woff2')}}
@font-face{{font-family:'IBM Plex Mono';font-weight:500;font-display:swap;src:url({up}vendor/fonts/ibm-plex-mono-latin-500-normal.woff2) format('woff2')}}
{tokens}
{css}
</style>
</head>
<body>
<a class="skip" href="#main">Skip to main content</a>
<header class="bar space">
  <div class="wrap">
    <a class="mark" href="{up}"><b>Incluo</b><span class="vh">, home</span></a>
    <nav aria-label="Site"><ul><li><a href="{up}">Scan a site</a></li><li><a href="{up}rankings/"{' aria-current="page"' if depth == 1 else ''}>Top 50 rankings</a></li></ul></nav>
  </div>
</header>
<main id="main">
{body}
</main>
<footer class="foot">
  <div class="wrap">
    <p>Rankings come from automated rules (axe-core, WCAG 2.2 A and AA) on a small fixed sample of pages. Automated rules find only part of the barriers, and no ranking replaces testing with disabled people. It says how a site did on these checks, not whether it is legally compliant.</p>
    <p>Incluo, by Marcelo Paiva. Code under the MIT License, words and design under <a rel="license" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. <a href="https://github.com/mpaiva/incluo-app/tree/main/rankings">How the rankings are made, and the raw data</a>.</p>
  </div>
</footer>
{foot}
</body>
</html>
'''

def path_of(url):
    return '/' + url.split('//', 1)[-1].partition('/')[2]

def full_report(rep, total):
    """Every failing rule of the latest scan, with the pages and elements it failed on. Native details, no script."""
    out = []
    for k, r in enumerate(rep['rules']):
        pages = ''
        for j, p in enumerate(sorted(r['pages'], key=lambda p: -p['count'])):
            items = ''.join(f'''<li><p class="sel"><span class="lab">Element</span> <code>{e(n["target"])}</code></p>
<p class="sel"><span class="lab">Code</span> <code>{e(n["html"])}</code></p>
<p class="fix">{e(n["fix"])}</p></li>''' for n in p['nodes'])
            more = f'<p class="more">Showing the first {len(p["nodes"])} of {p["count"]} failing elements on this page.</p>' if p['count'] > len(p['nodes']) else ''
            pages += f'''<details{" open" if k == 0 and j == 0 else ""}><summary><span class="pg">{e(path_of(p["url"]))}</span> <span class="ct">{plural(p["count"], "element")}</span></summary>
<div class="in"><p><a href="{e(p["url"])}">{e(p["title"] or p["url"])}</a></p>{more}<ol>{items}</ol></div></details>'''
        sc = f'WCAG {", ".join(r["criteria"])} · ' if r['criteria'] else ''
        out.append(f'''<article class="viol" id="rule-{e(r["id"])}" aria-labelledby="rule-{e(r["id"])}-h">
<h3 id="rule-{e(r["id"])}-h">{e(r["help"])}</h3>
<p class="meta"><span class="imp" data-i="{e(r["impact"])}">{e(r["impact"].capitalize())}</span> {sc}{e(r["id"])} · {plural(r["count"], "element")} on {len(r["pages"])} of {plural(total, "page")}</p>
<p><a href="{e(r["helpUrl"])}">Why it matters and how to fix it<span class="vh">: {e(r["help"])}</span></a></p>
{pages}</article>''')
    return f'''<section aria-labelledby="report"><h2 id="report" class="h3">Full report</h2>
<p>Where each rule failed in the latest scan, worst first. Open a page to see its failing elements, up to 25 for each rule.</p>
{"".join(out)}
<p><a href="report.json" download="{e(rep["id"])}-report.json">Download the full report (JSON)</a></p></section>'''

def build(dist, head_css):
    tokens = head_css.split('*{box-sizing')[0]
    css = open(os.path.join(HERE, 'src', 'rankings.css')).read()
    sites = json.load(open(os.path.join(DATA, 'sites.json')))['sites']
    path = os.path.join(DATA, 'data', 'rankings.json')
    R = json.load(open(path)) if os.path.exists(path) else {'week': None, 'weeks': [], 'ranked': 0, 'sites': [dict(s, rank=None, prevRank=None, grade=None, load=None, pages=0, rules=None, impact=None, trend=[]) for s in sites]}
    out = os.path.join(dist, 'rankings')
    os.makedirs(out, exist_ok=True)
    rows = R['sites']; n = len(rows); ranked = [r for r in rows if r['rank']]; unranked = [r for r in rows if not r['rank']]
    when = f'the week of {day(R["week"])}' if R['week'] else None
    counts = {g: sum(1 for r in ranked if r['grade'] == g) for g in 'BCDF'}
    figs = ''.join(f'<div role="listitem" data-g="{g}"><b>{counts[g]}</b><span>{GRADES[g]} ({g})</span></div>' for g in 'BCDF')
    if ranked:
        trs = ''.join(f'''<tr>
<td class="num rk">{r["rank"]}</td><td>{change(r)}</td>
<th scope="row"><a href="{e(r["id"])}/">{e(r["name"])}</a><span class="host">{e(r["url"].split("//")[1].rstrip("/"))}</span></th>
<td>{e(r["region"])}</td><td>{grade(r["grade"])}</td><td class="num">{r["load"]:g}</td><td class="num">{r["rules"]}</td>
<td class="num">{r["impact"]["critical"]} of {r["pages"]}</td>
<td class="tr">{spark(r["trend"], n)}<span class="vh">{trend_text(r["trend"])}</span></td>
</tr>''' for r in ranked)
        table = f'''<div class="scroll" role="region" aria-labelledby="cap" tabindex="0"><table class="rank">
<caption id="cap">Top 50 accessibility rankings, {when}. Best first.</caption>
<thead><tr><th scope="col">Rank</th><th scope="col">Since last week</th><th scope="col">Site</th><th scope="col">Region</th><th scope="col">Grade</th><th scope="col">Barrier load <span class="unit">(lower is better)</span></th><th scope="col">Failing rules</th><th scope="col">Pages with critical barriers</th><th scope="col">Rank over time</th></tr></thead>
<tbody>{trs}</tbody></table></div>'''
    else:
        table = '<p class="empty">The first weekly scan has not run yet. Rankings appear here after it does.</p>'
    miss = ''
    if unranked:
        failed = [r for r in unranked if r.get('tried')]
        waiting = [r for r in unranked if not r.get('tried')]
        li = lambda r: f'<li><a href="{e(r["id"])}/">{e(r["name"])}</a>{": " + e(r["error"]) if r.get("error") else ""}</li>'
        if failed:
            miss += f'<section aria-labelledby="miss"><h2 id="miss" class="h3">Not ranked this week</h2><p>These sites could not be scanned well enough to rank. Usually they block automated browsers, their robots.txt asks crawlers to stay away (Incluo respects that), or too few of their pages loaded.</p><ul class="cols">{"".join(li(r) for r in failed)}</ul></section>'
        if waiting:
            miss += f'<section aria-labelledby="wait"><h2 id="wait" class="h3">Not scanned yet</h2><ul class="cols">{"".join(li(r) for r in waiting)}</ul></section>'
    body = f'''<section class="hero space" aria-labelledby="h1">
  <div class="wrap">
    <p class="kicker">Incluo Top 50</p>
    <h1 id="h1">How accessible are the websites the world uses most?</h1>
    <p class="lede">Every week Incluo checks 50 of the most visited websites, from every region, against the Web Content Accessibility Guidelines. Each site gets the same A to F grade as any Incluo report, and a place in the ranking.</p>
    <p class="meta">{("Latest scan: " + when + ". " + str(len(ranked)) + " of " + str(n) + " sites ranked.") if when else "Scans run every Monday."}</p>
    {f'<div class="figs" role="list" aria-label="Sites by grade">{figs}</div>' if ranked else ''}
  </div>
</section>
<div class="wrap body">
<section aria-labelledby="cap-h"><h2 id="cap-h" class="vh">Rankings</h2>{table}</section>
{miss}
<section aria-labelledby="how" class="how">
  <h2 id="how" class="h3">How the ranking works</h2>
  <ul>
    <li><b>The list.</b> 50 widely used websites, chosen from public popularity rankings such as Tranco and Similarweb, and spread across regions so it is not only American sites.</li>
    <li><b>The pages.</b> Each site's home page plus up to 9 key pages from its main navigation, picked once and kept the same every week, so the weeks compare fairly. A site is ranked only in weeks when at least 5 of its pages could be scanned.</li>
    <li><b>The checks.</b> axe-core rules for WCAG 2.0 to 2.2, levels A and AA, in a fresh desktop browser with no login. These are the same rules as an Incluo scan.</li>
    <li><b>The order.</b> First by grade. Within a grade, by barrier load: each failing rule counts 10 if critical, 5 if serious, 2 if moderate and 1 if minor, times the share of sampled pages it was found on. Lower is better.</li>
    <li><b>Polite by design.</b> Incluo reads each site's robots.txt and follows it, scans one page at a time with a pause between pages, and names itself IncluoBot. A site that blocks it is listed as not ranked.</li>
    <li><b>No A grades.</b> A scan alone cannot earn an A. An A needs a person to check by hand, so the best a site can get here is B.</li>
  </ul>
  <p>Run a site? <a href="../">Scan it with Incluo</a> for the full list of barriers and a fix packet for your AI assistant.</p>
</section>
</div>'''
    open(os.path.join(out, 'index.html'), 'w').write(shell('Incluo Top 50: accessibility rankings', 'Weekly accessibility rankings of 50 of the most used websites in the world, by Incluo.', body, 1, tokens, css, index_bar(ranked, n)))
    for r in rows: site_page(out, r, n, tokens, css, ranked)

def site_page(out, r, n, tokens, css, ranked):
    d = os.path.join(out, r['id']); os.makedirs(d, exist_ok=True)
    hp = os.path.join(DATA, 'data', 'sites', r['id'] + '.json')
    hist = json.load(open(hp))['history'] if os.path.exists(hp) else []
    if hist: shutil.copy(hp, os.path.join(d, 'history.json'))
    good = [h for h in hist if h.get('pages')]
    last = good[-1] if good else None; prev = good[-2] if len(good) > 1 else None
    host = r['url'].split('//')[1].rstrip('/')
    if r['rank']:
        status = f'<p class="meta">Rank <b>{r["rank"]}</b> of {n}, {change(r)}. Scanned {day(r["scannedAt"])}.</p>'
    else:
        status = f'<p class="meta">Not ranked {"this week" if hist else "yet"}.{" " + e(r["error"]) + "." if r.get("error") else ""}</p>'
    parts = []
    if last:
        # The report belongs to one scan. Show it only when it is the scan on this page.
        rp = os.path.join(DATA, 'data', 'reports', r['id'] + '.json')
        rep = json.load(open(rp)) if os.path.exists(rp) else None
        if rep and (rep['scannedAt'] != last['scannedAt'] or not rep['rules']): rep = None
        imp = ''.join(f'<div data-i="{i}"><b>{last["impact"][i]}</b><span>Pages with {i} barriers</span></div>' for i in IMPACTS)
        parts.append(f'''<section aria-labelledby="now"><h2 id="now" class="h3">Latest scan</h2>
{grade_card(last, rep)}
<div class="figs small now-figs">{imp}</div>
<p>{plural(last["pages"], "page")} scanned, {plural(len(last["rules"]), "failing WCAG A and AA rule")}, {plural(last["instances"], "failing element")}, and {plural(last["review"], "item")} axe-core could not decide and left for a person to check. Barrier load {r["load"] if r["load"] is not None else "not scored"}.</p></section>''')
        old = set(prev['rules']) if prev else set()
        rules = sorted(last['rules'].items(), key=lambda kv: (IMPACTS.index(kv[1]['impact']) if kv[1]['impact'] in IMPACTS else 9, -kv[1]['pages'], kv[0]))
        name = lambda k, v: f'<a href="#rule-{e(k)}">{e(v.get("help") or k)}</a>' if rep else e(v.get('help') or k)
        trs = ''.join(f'<tr><th scope="row">{name(k, v)}<span class="host">{e(k)}</span></th><td><span class="imp" data-i="{e(v["impact"] or "")}">{e((v["impact"] or "").capitalize())}</span></td><td class="num">{v["pages"]} of {last["pages"]}</td><td class="num">{v["count"]}</td><td>{"" if not prev else ("Still open" if k in old else "New")}</td></tr>' for k, v in rules)
        if trs:
            parts.append(f'''<section aria-labelledby="rules"><h2 id="rules" class="h3">Failing rules</h2><div class="scroll" role="region" aria-label="Failing rules table" tabindex="0"><table>
<thead><tr><th scope="col">Rule</th><th scope="col">Impact</th><th scope="col">Pages</th><th scope="col">Elements</th><th scope="col">{"Since the scan before" if prev else '<span class="vh">Status</span>'}</th></tr></thead><tbody>{trs}</tbody></table></div></section>''')
        if rep:
            shutil.copy(rp, os.path.join(d, 'report.json'))
            parts.append(full_report(dict(rep, id=r['id']), last['pages']))
        elif rules:
            parts.append('<section aria-labelledby="report"><h2 id="report" class="h3">Full report</h2><p>The failing elements on each page were not saved for this scan. They will be listed here after the next weekly scan.</p></section>')
        if prev:
            fixed = [k for k in prev['rules'] if k not in last['rules']]
            if fixed:
                parts.append('<section aria-labelledby="fixed"><h2 id="fixed" class="h3">Fixed since the scan before</h2><ul>' + ''.join(f'<li>{e(prev["rules"][k].get("help") or k)} <span class="host">{e(k)}</span></li>' for k in fixed) + '</ul></section>')
    weeks = [t for t in r['trend'] if t['rank']]
    if weeks:
        trs = ''.join(f'<tr><th scope="row">{day(t["week"])}</th><td class="num">{t["rank"]}</td><td>{grade(t["grade"])}</td><td class="num">{t["load"]:g}</td><td class="num">{t["rules"]}</td><td class="num">{t["pages"]}</td></tr>' for t in reversed(weeks))
        parts.append(f'''<section aria-labelledby="hist"><h2 id="hist" class="h3">Over time</h2>
<figure class="chart">{spark(r["trend"], n, 640, 160, True)}<figcaption>Rank each week, 1 at the top. {trend_text(r["trend"])} The table has every week.</figcaption></figure>
<div class="scroll" role="region" aria-label="Week by week table" tabindex="0"><table><thead><tr><th scope="col">Week of</th><th scope="col">Rank</th><th scope="col">Grade</th><th scope="col">Barrier load</th><th scope="col">Failing rules</th><th scope="col">Pages</th></tr></thead><tbody>{trs}</tbody></table></div>
<p><a href="history.json" download="{e(r["id"])}-history.json">Download the full history (JSON)</a></p></section>''')
    sample = [r['url']] + next((s.get('pages') or [] for s in json.load(open(os.path.join(DATA, 'sites.json')))['sites'] if s['id'] == r['id']), [])
    parts.append('<section aria-labelledby="sample"><h2 id="sample" class="h3">Pages in the sample</h2><p>The same pages are scanned every week.</p><ul class="urls">' + ''.join(f'<li><a href="{e(u)}">{e(u)}</a></li>' for u in sample) + '</ul></section>')
    body = f'''<section class="hero space slim" aria-labelledby="h1"><div class="wrap">
<p class="kicker"><a href="../">Incluo Top 50</a> · {e(r["region"])}</p>
<h1 id="h1">{e(r["name"])} <span class="host">{e(host)}</span></h1>
{status}
</div></section>
<div class="wrap body">{"".join(parts)}</div>'''
    open(os.path.join(d, 'index.html'), 'w').write(shell(f'{r["name"]} accessibility ranking, Incluo Top 50', f'How {r["name"]} does on automated accessibility checks, week by week.', body, 2, tokens, css, site_bar(r, ranked)))
