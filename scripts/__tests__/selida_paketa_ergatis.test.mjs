// ADR-0042, στην αληθινή σελίδα σε Chromium: το μοντέλο αποκωδικοποιείται στον worker, από χάρτη και από παλιά κλειδιά, και τα στάδια φαίνονται.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { PROEPILOGI } from '../../public/proepilogi.js';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';
import { monoSympiesmena } from './sympiesmeni_vasi.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
// κάθε μεγάλο atob στο νήμα της σελίδας μετριέται: το μοντέλο δεν πρέπει να περνά από εκεί
const allagi = (p, k) => (p === '/index.html' ? k.replace('<head>', '<head><script>window.__atob = 0; { const a = window.atob; window.atob = x => { if (x.length > 1000) __atob += x.length; return a(x); }; }</script>') : k);

for (const [onoma, vasi] of [['χάρτης και συμπιεσμένα', () => monoSympiesmena(pseytikiVasi(), PROEPILOGI)], ['παλιά κλειδιά', () => pseytikiVasi()]]) {
  test(`${onoma}: αποκωδικοποίηση στον worker, στάδια στο ?xronoi=1`, EPILOGES, async t => {
    const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: vasi(), query: '?provoli=3d&xronoi=1', allagi });
    const xronoi = () => s.trexe(`return document.querySelector('#xronoi').textContent;`);
    try {
      await s.perimene(`/στάδιο φορτώθηκαν όλα όσα φαίνονται/.test(document.querySelector('#xronoi')?.textContent) && /στάδιο πρώτο καρέ με κτίριο/.test(document.querySelector('#xronoi').textContent)`, 'το κτίριο φάνηκε');
      const k = await xronoi();
      t.diagnostic(k);
      assert.match(k, /στάδιο πακέτο index: ζητήθηκε από τη βάση/); assert.match(k, /στάδιο πακέτο index: ήρθε, \d+ KB/);
      assert.equal(await s.trexe('return __atob;'), 0, 'κανένα μεγάλο atob στο νήμα της σελίδας');
      assert.ok(s.zitithikan.includes('/paketa_ergatis.js'));
      assert.deepEqual(s.konsola.filter(x => !/GPU stall|GL Driver|GPU-process/i.test(x)), []);
    } finally { await s.kleise(); }
  });
}
