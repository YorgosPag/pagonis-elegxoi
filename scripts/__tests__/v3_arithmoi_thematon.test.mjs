// ΘΕΜ-ΑΡ (Γιώργος 22/12/2026): ο αριθμός του issue για κάρτα και καρφίτσα, από το themata_ar/<έργο> (μόνο ανάγνωση στη σελίδα).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RIZA_ARITHMON, akroasiArithmon, arithmoiApoTimi, etiketaArithmou } from '../../public/v3/arithmoi_thematon.js';
import { readFileSync } from 'node:fs';

const G = '11111111-1111-4111-8111-111111111111', G2 = '22222222-2222-4222-8222-222222222222';

test('ΘΕΜ-ΑΡ: μόνο έγκυρα guid και θετικοί ακέραιοι· ετικέτα «#n» ή κενό', () => {
  assert.deepEqual([...arithmoiApoTimi({ [G]: 336, [G2]: '7', 'oxi-guid': 5, '33333333-3333-4333-8333-333333333333': 0 })], [[G, 336]]);
  for (const v of [null, undefined, 5, 'x', []]) assert.equal(arithmoiApoTimi(v).size, 0);
  assert.equal(etiketaArithmou(336), '#336');
  for (const n of [undefined, null, 0, -1, 1.5, '336']) assert.equal(etiketaArithmou(n), '');
});

test('ΘΕΜ-ΑΡ: ακρόαση στο themata_ar/<έργο>· άρνηση της βάσης = κενός χάρτης, χωρίς σφάλμα· ακύρωση', () => {
  const kliseis = [], allages = [];
  let ok, lathos, akyrothike = false;
  const fb = { ref: d => { kliseis.push(d); return d; }, onValue: (r, a, b) => { ok = a; lathos = b; return () => { akyrothike = true; }; } };
  const off = akroasiArithmon({ fb, ergo: 'kolokytha', allagi: m => allages.push([...m]) });
  assert.deepEqual(kliseis, [`${RIZA_ARITHMON}/kolokytha`]);
  ok({ val: () => ({ [G]: 12 }) });
  lathos(new Error('permission_denied'));
  assert.deepEqual(allages, [[[G, 12]], []]);
  off();
  assert.ok(akyrothike);
  const idx = readFileSync(new URL('../../public/v3/index.js', import.meta.url), 'utf8');
  assert.match(idx, /export \{ akroasiArithmon, arithmoiApoTimi, etiketaArithmou \} from '\.\/arithmoi_thematon\.js';/);
});
