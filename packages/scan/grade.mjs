// Incluo grade: one honest letter for a scan. Copyright (c) 2026 Marcelo Paiva. SPDX-License-Identifier: MIT
// Shared by the website report, the desktop app (the same page) and the command line.
//
// Automated rules find only part of the barriers on a site, so a scan alone tops out at B.
// A is kept for a clean scan that a person has also checked by hand (keyboard, screen reader, the manual criteria).
// Below B, the letter follows the worst impact found and how many of the scanned pages it reaches:
//   F  critical barriers on more than a quarter of the pages
//   D  any critical barrier, or serious barriers on more than a quarter of the pages
//   C  serious barriers on fewer pages, or only moderate and minor barriers
//   B  no failures from the automated rules
export const GRADE_SCALE = [
  { letter: 'A', name: 'Verified', short: 'Needs a person', hint: 'Clean scan plus a full manual review. A scan alone cannot give an A.' },
  { letter: 'B', name: 'Clean automated scan', short: 'Clean scan', hint: 'No failures from the automated rules.' },
  { letter: 'C', name: 'Needs work', short: 'Needs work', hint: 'Serious barriers on a few pages, or only moderate and minor ones.' },
  { letter: 'D', name: 'Poor', short: 'Poor', hint: 'Critical barriers, or serious ones on more than a quarter of the pages.' },
  { letter: 'F', name: 'Failing', short: 'Failing', hint: 'Critical barriers on more than a quarter of the pages.' },
];
export const GRADE_WIDE = 0.25;

// pages: number of pages scanned. issues: the failing rules in scope, each { impact, pages } where pages lists the page addresses it was found on.
// review: items axe-core flagged for a human to decide. manual: criteria in scope that no automated rule tests (optional).
export function scanGrade({ pages, issues, review = 0, manual = 0 }) {
  if (!pages) return null;
  const reach = (...impacts) => { const s = new Set(); for (const i of issues) if (impacts.includes(i.impact)) for (const p of i.pages) s.add(p); return s.size; };
  const crit = reach('critical'), ser = reach('serious'), rest = reach('moderate', 'minor');
  const of = (n) => (n === pages && pages > 1 ? (pages === 2 ? 'both pages' : `all ${pages} pages`) : `${n} of ${pages} page${pages === 1 ? '' : 's'}`);
  const wide = (n) => n / pages > GRADE_WIDE;
  let letter, reason;
  if (wide(crit)) { letter = 'F'; reason = `Critical barriers on ${of(crit)}. Critical means some people cannot use the page at all.`; }
  else if (crit) { letter = 'D'; reason = `Critical barriers on ${of(crit)}${ser ? `, serious ones on ${of(ser)}` : ''}.`; }
  else if (wide(ser)) { letter = 'D'; reason = `Serious barriers on ${of(ser)}. No critical ones.`; }
  else if (ser) { letter = 'C'; reason = `Serious barriers on ${of(ser)}. No critical ones.`; }
  else if (issues.length) { letter = 'C'; reason = `Only moderate and minor barriers, on ${of(rest)}.`; }
  else { letter = 'B'; reason = `The automated rules found no failures on the ${pages === 1 ? 'page' : pages + ' pages'} scanned.`; }
  const left = [review ? `${review} item${review === 1 ? '' : 's'} flagged for human review` : '', manual ? `${manual} criteria with no automated test` : ''].filter(Boolean);
  const note = 'A scan alone cannot earn an A. ' + (left.length ? `Still to check by hand: ${left.join(' and ')}.` : 'A person still needs to check with a keyboard and a screen reader.');
  const step = GRADE_SCALE.find((g) => g.letter === letter);
  return { letter, name: step.name, reason, note, rank: GRADE_SCALE.indexOf(step) };
}
