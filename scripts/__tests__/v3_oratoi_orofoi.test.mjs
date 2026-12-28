// Τι φαίνεται τώρα (oratoi_orofoi.js): ίδια απάντηση με πριν, χωρίς να μεγαλώνει η δουλειά με κάθε οκνό πακέτο του ευρετηρίου.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const { oratotita } = await import('../../public/v3/oratotita.js');
const { oratoiTora } = await import('../../public/v3/oratoi_orofoi.js');
const { egkyraSynoda } = await import('../../public/v3/synodeutika.js');

function neo(paketa) {
  const okna = Array.from({ length: paketa }, (_, i) => ({ paketo: `hm_${i}`, me: ['0', '1'], epipeda: [`ΗΜ_ΔΙΚΤΥΟ_${i}`, `ΗΜ_ΑΛΛΟ_${i}`] }));
  const SEIRA = ['0', '1', '2', 'ed', ...okna.map(s => s.paketo)], FL = new Map(), fores = { n: 0 };
  // κάθε υπολογισμός των ορόφων διαβάζει μία φορά τη λειτουργία
  const ctx = { r: {}, idx: {}, SEIRA, FL, orofos: '0', mazi: [], anaFortosi: [], zitaSxediasi() {}, ev: { emit() {} }, get leitourgia() { fores.n++; return ctx.tropos; }, tropos: 'all',
    synoda: egkyraSynoda([{ paketo: 'ed', me: ['0'] }, ...okna], SEIRA) };
  Object.assign(ctx, oratoiTora(ctx, SEIRA));
  ctx.oratotita = oratotita(ctx);
  return { ctx, fores };
}

test('κλειστά πακέτα δεν φαίνονται· φαίνονται όταν ανοίξει επίπεδό τους ή όταν είναι ήδη στη μνήμη', () => {
  const { ctx } = neo(3);
  assert.deepEqual(ctx.oratoi(), ['0', '1', '2', 'ed']);
  ctx.oratotita.vale({ ly: 'ΗΜ_ΑΛΛΟ_1' }, true);
  assert.deepEqual([ctx.oratoi(), ctx.oratoiOrofoi()], [['0', '1', '2', 'ed', 'hm_1'], ['0', '1', '2', 'ed']]);
  ctx.FL.set('hm_2', {});
  assert.deepEqual(ctx.oratoi(), ['0', '1', '2', 'ed', 'hm_1', 'hm_2']);
  ctx.tropos = 'one'; ctx.orofos = '2';
  assert.deepEqual([ctx.oratoi(), ctx.meOsaAnoiksan(['0'])], [['2'], ['0', 'ed', 'hm_1', 'hm_2']]);
});

test('η δουλειά ανά ερώτηση δεν μεγαλώνει με τα πακέτα', () => {
  const metra = n => { const { ctx, fores } = neo(n); ctx.oratoi(); fores.n = 0; ctx.oratoi(); const m = fores.n; fores.n = 0; ctx.oratotita.api.komvos({ ly: 'ΗΜ_ΑΛΛΟ_1' }); return [m, fores.n]; };
  assert.deepEqual(metra(100), metra(2));
  assert.equal(metra(100)[0], 1);
});
