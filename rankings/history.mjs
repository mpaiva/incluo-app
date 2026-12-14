// Incluo rankings: read and write a ranked site's history file. Copyright (c) 2026 Marcelo Paiva. SPDX-License-Identifier: MIT
// The format and the summary come from packages/scan/history.mjs, so a ranked site's history opens like any scan history.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { addEntry as add, emptyHistory } from '../packages/scan/history.mjs';
export { summarize } from '../packages/scan/history.mjs';

// Weekly scans are small, so keep about 20 years of them.
export async function addEntry(file, entry, site) {
  let doc;
  try { doc = JSON.parse(await readFile(file, 'utf8')); } catch { doc = emptyHistory(site); }
  doc = add(doc, entry, 1000);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(doc, null, 1) + '\n');
  return doc;
}
