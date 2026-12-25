// ADR-0018, σημείο 6, στην αληθινή σελίδα σε Chromium: στο μενού «Επίπεδα 3D» κανένα όνομα δεν βγαίνει έξω από το κουμπί του,
// άρα δεν πέφτει πάνω στο «Μόνο» δίπλα, και κανένα κουμπί της ίδιας γραμμής δεν πατά πάνω σε άλλο.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 120_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };

for (const platos of [1400, 390]) {
  test(`«Επίπεδα 3D» στα ${platos} px: ονόματα μέσα στα κουμπιά, κουμπιά χωρίς επικάλυψη`, EPILOGES, async () => {
    const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi({ klasi: true }), platos, query: '?provoli=3d' });
    try {
      await s.perimene(`document.querySelector('#v3layers .v3-ep-gr') && document.querySelector('#v3msg').hidden`);
      const r = await s.trexe(`
        // χωρίς το δίχτυ ασφαλείας overflow-wrap: έτσι φαίνεται και η λέξη που θα έσπαγε στη μέση
        const st = document.createElement('style'); st.textContent = '#v3layers .v3-ep-on{overflow-wrap:normal !important}'; document.head.append(st);
        const lathi = [];
        const grammes = [...document.querySelectorAll('#v3layers .v3-ep-kef, #v3layers .v3-ep-gr')].filter(g => g.getClientRects().length);
        for (const g of grammes) {
          const k = [...g.querySelectorAll(':scope > button')];
          for (const b of k) {
            const t = document.createRange(); t.selectNodeContents(b);
            const orio = (b.querySelector('.v3-ep-on') || b).getBoundingClientRect().right;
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
    } finally { await s.kleise(); }
  });
}
