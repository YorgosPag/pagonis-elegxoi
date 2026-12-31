// ADR-0021, σημείο 6, στην αληθινή σελίδα σε Chromium: στο μενού «Επίπεδα 3D» κανένα όνομα δεν βγαίνει έξω από το κουμπί του,
// άρα δεν πέφτει πάνω στο «Μόνο» δίπλα, και κανένα κουμπί της ίδιας γραμμής δεν πατά πάνω σε άλλο.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 120_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };

// Και με φαρδύτερη εφεδρική γραμματοσειρά: όταν το Inter δεν φορτώσει, τα ονόματα τυλίγονται, δεν ξεχειλίζουν.
for (const [platos, font] of [[1400, ''], [390, ''], [1400, 'Verdana, "DejaVu Sans", sans-serif']]) {
  test(`«Επίπεδα 3D» στα ${platos} px${font && ', εφεδρική γραμματοσειρά'}: ονόματα μέσα στα κουμπιά, κουμπιά χωρίς επικάλυψη`, EPILOGES, async () => {
    const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi({ klasi: true }), platos, query: '?provoli=3d' });
    try {
      await s.perimene(`document.querySelector('#v3layers .k-ep-gr') && document.querySelector('#v3msg').hidden`);
      if (platos < 700) await s.klik('#lyt');   // στο κινητό το μενού ανοίγει κλειστό
      const r = await s.trexe(`
        if (${JSON.stringify(font)}) document.documentElement.style.setProperty('--font', ${JSON.stringify(font)});
        for (const b of ${JSON.stringify(font)} ? document.querySelectorAll('#v3layers button') : []) b.style.fontFamily = 'var(--font)';
        const lathi = [];
        const grammes = [...document.querySelectorAll('#v3layers .k-ep-kef, #v3layers .k-ep-gr')].filter(g => g.getClientRects().length);
        for (const g of grammes) {
          const k = [...g.querySelectorAll(':scope > button')];
          for (const b of k) {
            const t = document.createRange(); t.selectNodeContents(b);
            const orio = (b.querySelector('.k-ep-on') || b).getBoundingClientRect().right;
            const e = Math.round(t.getBoundingClientRect().right - orio);
            if (e > 0) lathi.push('ξεχειλίζει ' + e + ' px: ' + b.textContent);
          }
          for (let i = 1; i < k.length; i++) {
            const e = Math.round(k[i - 1].getBoundingClientRect().right - k[i].getBoundingClientRect().left);
            if (e > 0) lathi.push('επικάλυψη ' + e + ' px: ' + k[i - 1].textContent + ' / ' + k[i].textContent);
          }
        }
        return { grammes: grammes.length, lathi };`);
      assert.ok(r.grammes >= 4, `γραμμές στο μενού: ${r.grammes}`);
      assert.deepEqual(r.lathi, []);
      // «μερικά κρυμμένα»: η λέξη πάει σε δική της σειρά, το όνομα κρατά το πλάτος του
      const stena = await s.trexe(`
        const kk = [...document.querySelectorAll('#v3layers [data-l3], #v3layers [data-fk]')].filter(b => b.getClientRects().length), pl = b => b.querySelector('.k-ep-on').getBoundingClientRect().width;
        const prin = kk.map(b => { b.setAttribute('aria-checked', 'true'); return pl(b); });
        for (const b of kk) b.setAttribute('aria-checked', 'mixed');
        if (!kk.length || !getComputedStyle(kk[0], '::after').content.includes('κρυμμένα')) return ['χωρίς σήμα'];
        return kk.map((b, i) => [b.textContent, prin[i], pl(b)]).filter(([, a, b]) => b < a - 1);`);
      assert.deepEqual(stena, []);
    } finally { await s.kleise(); }
  });
}
