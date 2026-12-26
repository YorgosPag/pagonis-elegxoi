// ΣΧΕΔ-ΕΝΙΑΙΟ-28 (ADR-0017, κινητό πρώτα): στην ΑΛΗΘΙΝΗ σελίδα ελέγχων, σε κινητό, το πάτημα «Θέματα» / «Ιδιότητες» φέρνει το πάνελ στην
// οθόνη· στο κλείσιμο και στον υπολογιστή η σελίδα δεν κουνιέται. Το ορθογώνιο της επιλογής είναι κρυφό όσο δεν σέρνει κανείς.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { fainetaiArketa, kylisiStinProvoli } from '../../public/v3/kylisi_provolis.js';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 120_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
// Το module της κύλισης έρχεται με το πάτημα· εδώ αργεί επίτηδες, όπως σε φορτωμένη μηχανή ή αργό δίκτυο. Τεστ που περιμένει
// σταθερό χρόνο αντί για τη συνθήκη κοκκινίζει έτσι πάντα, όχι μια στο τόσο.
const KATHYSTERISI_MS = 700;
const allagi = (p, k) => (p === '/v3/kylisi_provolis.js' ? `await new Promise(r => setTimeout(r, ${KATHYSTERISI_MS}));\n${k}` : k);

test('kylisiStinProvoli: κυλά μόνο σε ανοιχτό πάνελ έξω από την οθόνη· κλειστό ή ορατό δεν κουνά τη σελίδα· αποσύνδεση', () => {
  const kliseis = [], koumpi = new EventTarget();
  let r = { top: 1108, bottom: 1615, height: 507 };
  const win = { innerHeight: 844, AbortController, requestAnimationFrame: f => f() };
  const stoxos = { ownerDocument: { defaultView: win }, getBoundingClientRect: () => r, scrollIntoView: o => kliseis.push(o.block) };
  const telos = kylisiStinProvoli({ koumpia: [koumpi, null], stoxos, thesi: 'nearest' }), klik = () => koumpi.dispatchEvent(new Event('click'));
  klik(); assert.deepEqual(kliseis, ['nearest'], 'ανοιχτό, έξω από την οθόνη');
  r = { top: 0, bottom: 0, height: 0 }; klik(); assert.equal(kliseis.length, 1, 'κλειστό');
  r = { top: 200, bottom: 700, height: 500 }; klik(); assert.equal(kliseis.length, 1, 'ήδη ορατό');
  r = { top: 1108, bottom: 1615, height: 507 }; telos(); klik(); assert.equal(kliseis.length, 1, 'μετά την αποσύνδεση');
});

for (const platos of [390, 1400]) {
  test(`σελίδα ελέγχων ${platos} px: το πάνελ που ανοίγει φαίνεται`, EPILOGES, async () => {
    const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), platos, ypsos: 844, allagi });
    try {
      await s.perimene(`document.querySelector('.v3bar .k-perissotera')`, 'η γραμμή εργαλείων συνδέθηκε');
      await s.klik('[data-p="3d"]');
      await s.perimene(`document.querySelector('#v3msg').hidden && document.querySelector('.v3-plaisio-epilogis') && !document.querySelector('#v3thk').hidden`);
      assert.equal(await s.trexe(`return document.querySelector('.v3-plaisio-epilogis').getClientRects().length;`), 0, 'κανένα άδειο πλαίσιο στο 3D');
      const panel = () => s.trexe(`const r = document.querySelector('#k5pan').getBoundingClientRect(); return { top: r.top, bottom: r.bottom, y: scrollY };`);
      const patima = async k => {
        await s.trexe(`const d = document.querySelector('.v3bar .k-perissotera'); if (d.getClientRects().length && d.getAttribute('aria-expanded') !== 'true') d.click();
          document.querySelector('${k}').scrollIntoView({ block: 'center', behavior: 'instant' });`);
        const y = await s.trexe('return scrollY;');
        await s.klik(k);
        // Το ίδιο module με της σελίδας: όταν φορτώσει, το πάτημα έχει ήδη ζητήσει το καρέ του και η κύλιση, αν χρειάζεται, έχει γίνει
        // ως το δεύτερο. Έτσι ελέγχεται και το «δεν κυλά», που δεν έχει συνθήκη να περιμένεις.
        await s.trexe(`await import(new URL('v3/kylisi_provolis.js', location.href)); for (let i = 0; i < 2; i++) await new Promise(r => requestAnimationFrame(r));`);
        return y;
      };
      for (const k of ['#v3thk', '#k5anoixe']) {
        if (await s.trexe(`return document.querySelector('#k5pan').getClientRects().length > 0;`)) await s.trexe(`document.querySelector('#k5kleise').click();`);
        const y = await patima(k), p = await panel();
        assert.ok(p.bottom > p.top && fainetaiArketa(p, 844), `${k}: το πάνελ φαίνεται ${JSON.stringify(p)}`);
        if (platos === 1400) assert.equal(p.y, y, `${k}: στον υπολογιστή δεν κυλά`);
        else assert.notEqual(p.y, y, `${k}: στο κινητό κύλησε ως το πάνελ`);
        if (process.env.EIKONA) writeFileSync(`${process.env.EIKONA}_${platos}_${k.slice(1)}.png`, await s.eikona());
      }
    } finally { await s.kleise(); }
  });
}
