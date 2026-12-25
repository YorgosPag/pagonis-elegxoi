// ADR-0017: το παράθυρο «Υπόβαθρο & πηγή» δείχνει ολόκληρη την ομάδα «Υπόβαθρο» και σε οθόνη κινητού.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { anoixeSelida } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';
import { metatopisiNaXora } from '../../public/v3/grammi_ergaleion.js';

test('μετατόπιση: καμία όταν χωρά, προς τα αριστερά όταν προεξέχει, ποτέ πέρα από την αριστερή άκρη', () => {
  assert.equal(metatopisiNaXora(100, 200, 0, 300), 0);
  assert.equal(metatopisiNaXora(200, 350, 0, 300), -50);
  assert.equal(metatopisiNaXora(20, 400, 0, 300), -20);
});

for (const platos of [1400, 390])
  test(`πλάτος ${platos}: κάθε επιλογή υποβάθρου φαίνεται ολόκληρη και πατιέται`, async () => {
    const s = await anoixeSelida({ publicRiza: resolve('public'), vasi: pseytikiVasi(), query: '?provoli=2d', platos });
    try {
      await s.perimene(`document.querySelector('#v3pop #ypovathro .k-seg [data-yp]')`, 'μπήκε το υπόβαθρο στο παράθυρο');
      const r = await s.trexe(`
        document.querySelector('#v3pop-k').click();
        await Promise.all(document.querySelector('#v3pop').getAnimations().map(a => a.finished));
        const koumpia = [...document.querySelectorAll('#ypovathro .k-seg-epilogi')];
        const kryfa = koumpia.filter(b => { const r = b.getBoundingClientRect();
          return ![r.left + 2, r.right - 2].every(x => b.contains(document.elementFromPoint(x, r.top + r.height / 2))); });
        const allo = koumpia.find(b => !b.disabled && b.getAttribute('aria-pressed') === 'false');
        const yp = allo.dataset.yp; allo.click();
        return { plithos: koumpia.length, kryfa: kryfa.map(b => b.textContent), yp,
          patimena: [...document.querySelectorAll('#ypovathro [aria-pressed="true"]')].map(b => b.dataset.yp) };`);
      assert.equal(r.plithos, 3);
      assert.deepEqual(r.kryfa, []);
      assert.deepEqual(r.patimena, [r.yp]);
    } finally { await s.kleise(); }
  });
