// 3D-ΕΛΑΦ-07, στην αληθινή σελίδα σε Chromium: ό,τι δεν εξαρτάται από τα δεδομένα των ελέγχων ζητείται πριν έρθουν.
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
// η απάντηση της βάσης για τα δεδομένα των ελέγχων μένει πίσω ώσπου να πει το τεστ __afise()
const allagi = (p, k) => (p === '/index.html' ? k.replace('<head>', `<head><script>{ const f = window.fetch, pyli = new Promise(ok => { window.__afise = ok; });
  window.fetch = async (u, ...a) => { if (String(u).startsWith('/__vasi/erga/')) await pyli; return f(u, ...a); }; }</script>`) : k);
const mexri = async (f, ti) => { for (let i = 0; i < 300; i++) { if (f()) return; await new Promise(r => setTimeout(r, 100)); } assert.fail(`δεν έγινε: ${ti}`); };

for (const [query, me3d] of [['?provoli=3d&xronoi=1', true], ['?xronoi=1', false]]) {
  test(`${query}: ευρετήριο και worker πριν από τα δεδομένα, κώδικας 3D μόνο όταν ανοίγει 3D`, EPILOGES, async t => {
    const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: monoSympiesmena(pseytikiVasi(), PROEPILOGI), query, allagi });
    const zitise = x => s.zitithikan.includes(x);
    try {
      await mexri(() => zitise(`/__vasi/montela/${PROEPILOGI}/xartis`) && zitise('/paketa_ergatis.js') && (!me3d || zitise('/v3/pyrinas.js')), 'όσα δεν περιμένουν τα δεδομένα');
      assert.equal(zitise(`/__vasi/erga/${PROEPILOGI}`), false, 'τα δεδομένα δεν έχουν απαντήσει ακόμη');
      if (!me3d) assert.equal(zitise('/v3/pyrinas.js'), false, 'χωρίς 3D στον σύνδεσμο ο κώδικάς του δεν κατεβαίνει');
      await s.trexe('__afise();');
      await s.perimene(`!document.querySelector('#prov').hidden`, 'το κουμπί της προβολής', 60_000);
      if (me3d) await s.perimene(`/στάδιο πρώτο καρέ με κτίριο/.test(document.querySelector('#xronoi')?.textContent)`, 'το κτίριο', 90_000);
      await s.perimene(`/στάδιο worker: αναμονή \\d+ ms, δουλειά \\d+ ms, επιστροφή \\d+ ms/.test(document.querySelector('#xronoi')?.textContent)`, 'οι χρόνοι του worker', 30_000);
      const k = await s.trexe(`return document.querySelector('#xronoi').textContent;`);
      t.diagnostic(k);
      assert.match(k, /στάδιο η καρτέλα/);
      assert.deepEqual(s.konsola.filter(x => !/GPU stall|GL Driver|GPU-process/i.test(x)), []);
    } finally { await s.kleise(); }
  });
}
