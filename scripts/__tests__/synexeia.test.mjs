// Πότε σταματά ένα ανέβασμα που δεν χωρά σε έναν γύρο (ADR-0040). Οι γύροι από άκρη σε άκρη: sygxronismos.test.mjs.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { synexizetai, xronometro } from '../synexeia.mjs';

test('με μέτρο την πιο αργή παρτίδα: στα 300 δευτερόλεπτα χωράνε έξι των 42, και η έβδομη δεν αρχίζει', () => {
  let tora = 10_000, n = 0;
  const x = xronometro(300_000, () => tora);
  while (n < 13 && (!n || x.xoraei(x.argoteri.eggrafi))) { x.metra('eggrafi', () => { tora += 42_000; }); n++; }
  assert.deepEqual([n, tora < 300_000], [6, true]);
  x.metra('eggrafi', () => { tora += 1; });
  assert.equal(x.argoteri.eggrafi, 42_000, 'μετρά η πιο αργή, όχι η τελευταία');
});

test('χωρίς όριο (με το χέρι) δεν σταματά ποτέ· κάθε είδος δουλειάς έχει δικό του μέτρο', () => {
  for (const orio of [NaN, 0, undefined]) assert.equal(xronometro(orio, () => 1e9).xoraei(1e9), true);
  let tora = 0;
  const x = xronometro(1000, () => tora);
  assert.equal(x.metra('mikri', () => { tora += 5; return 'ό,τι έδωσε'; }), 'ό,τι έδωσε');
  assert.throws(() => x.metra('eggrafi', () => { throw new Error('σφάλμα'); }), /σφάλμα/);
  assert.deepEqual(x.argoteri, { mikri: 5 });
  assert.deepEqual([synexizetai('6 από 13').message, synexizetai('x').synexizetai], ['συνεχίζεται, 6 από 13', true]);
});
