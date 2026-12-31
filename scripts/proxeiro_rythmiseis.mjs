// Οι ρυθμίσεις του προχείρου (ADR-0044) από το config.json και ο προσωρινός φάκελος της ασύγχρονης δουλειάς του.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { RIZA, fakelosErgou } from './koina.mjs';
import { prothemaPrososrinou } from './orfanoi_fakeloi.mjs';
import { diavaseConfig } from './rythmiseis.mjs';

/** Το "proxeiro" του έργου, ακατέργαστο (το ελέγχει το proxeiro_paketo.mjs), ή null. Άγνωστο έργο: σφάλμα του fakelosErgou. */
export function proxeiroErgou(ergo) {
  fakelosErgou(ergo);
  return diavaseConfig(RIZA).erga[ergo].proxeiro ?? null;
}

/** Τρέχει τη fn με προσωρινό φάκελο, που σβήνεται όταν τελειώσει η υπόσχεσή της. */
export async function mePrososrinoAsync(fn) {
  const f = mkdtempSync(join(tmpdir(), prothemaPrososrinou()));
  try { return await fn(f); } finally { rmSync(f, { recursive: true, force: true }); }
}
