// Incluo rankings: how sites are ordered. Copyright (c) 2026 Marcelo Paiva. SPDX-License-Identifier: MIT
// First by grade (the same A to F grade as every Incluo report). Within a grade, by barrier load: each failing WCAG A/AA rule
// counts its impact weight times the share of sampled pages it was found on, so a critical barrier on every page weighs 10
// and a minor one on half the pages weighs 0.5. Lower load ranks higher.
export const WEIGHT = { critical: 10, serious: 5, moderate: 2, minor: 1 };

export function load(entry) {
  if (!entry?.pages) return null;
  const sum = Object.values(entry.rules || {}).reduce((n, r) => n + (WEIGHT[r.impact] || 1) * Math.min(1, r.pages / entry.pages), 0);
  return Math.round(sum * 10) / 10;
}

export const compare = (a, b) => a.grade.rank - b.grade.rank || a.load - b.load || a.name.localeCompare(b.name);
