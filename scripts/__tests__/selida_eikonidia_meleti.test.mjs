// ΣΧΕΔ-ΕΝΙΑΙΟ-14 (ADR-0017, σημείο 7): ίδια εντολή = ίδιο εικονίδιο και στην ΑΛΗΘΙΝΗ σελίδα μελέτης, από το κοινό μητρώο εντολών.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { test } from 'node:test';
import { anoixeMeleti, EPILOGES } from './selida_meleti_ypodoxi.mjs';

/** επιλογέας → [εντολή του μητρώου, το όνομα που ακούει ο αναγνώστης οθόνης] */
const KOUMPIA = {
  '.views #v2': ['katopsi', 'Κάτοψη'], '.views #v3': ['3d', '3D'], '.views #v4': ['anaptygmata', 'Αναπτύγματα'],
  '#tdockb': ['pinakes', 'Πίνακες'], '#tdock2': ['pinakes', 'Δίπλα στην κάτοψη'], '.v3-fylla-grammi [data-proxy]': ['pinakes', 'Πίνακες'],
  '#tclose': ['kleisimo', 'Κλείσιμο συρταριού πινάκων'], '.v3-fylla-kleisimo': ['kleisimo', 'Κλείσιμο πάνελ'],
  '#zfit': ['zoom-olo', 'Όλο το σχέδιο'], '#meas': ['metrisi', 'Μέτρηση με έλξεις'],
  '#opn': ['anoigma-fyllon', 'Άνοιγμα φύλλων'], '#wvel': ['anaptygmata', 'Ανάπτυγμα'], '#wvfit': ['geniki-opsi', 'Γενική'],
  '#sunb': ['ilios', 'Ήλιος'], '#nightb': ['nyxta', 'Νύχτα'], '#isob': ['telos-apomonosis', 'Τέλος απομόνωσης'],
  '[data-provoli="prooptiki"]': ['kamera', 'Προοπτικό'],
};

for (const platos of [1500, 390]) {
  test(`σελίδα μελέτης ${platos} px: ένα εικονίδιο ανά κουμπί, όνομα, και η λειτουργία μένει`, EPILOGES, async () => {
    const s = await anoixeMeleti(platos);
    const eikona = async n => { if (process.env.EIKONA) writeFileSync(`${process.env.EIKONA}_${platos}_${n}.png`, await s.eikona()); };
    try {
      await s.perimene(`document.querySelector('.v3-fylla-grammi [data-proxy] .v3-eik')`, 'το μητρώο στόλισε τα κουμπιά');
      for (const [epilogeas, [entoli, onoma]] of Object.entries(KOUMPIA)) {
        const k = await s.trexe(`const b = document.querySelector(${JSON.stringify(epilogeas)});
          return b && { entoli: b.dataset.entoli, svg: b.querySelectorAll('svg').length, onoma: b.getAttribute('aria-label') ?? b.textContent.trim() };`);
        assert.deepEqual(k, { entoli, svg: 1, onoma }, epilogeas);
      }
      const megala = await s.trexe(`return [...document.querySelectorAll('[data-entoli] > svg')].filter(i => i.getBoundingClientRect().width > 24).map(i => i.parentElement.id || i.parentElement.className);`);
      assert.deepEqual(megala, [], 'εικονίδια σε κανονικό μέγεθος');
      assert.equal(await s.trexe(`return document.querySelector('canvas#v3')?.dataset.entoli ?? null;`), null, 'ο καμβάς δεν είναι κουμπί');
      // τα κρυφά μένουν κρυφά
      assert.deepEqual(await s.trexe(`return ['#isob', '#tclose'].filter(e => document.querySelector(e).getClientRects().length);`), []);
      await eikona('3d');
      const patimeno = e => s.trexe(`return document.querySelector('${e}').getAttribute('aria-pressed');`);
      await s.klik('.views #v4');
      assert.equal(await patimeno('#v4'), 'true');
      assert.deepEqual(await s.trexe(`await new Promise(r => setTimeout(r, 50)); const b = document.querySelector('#back2d'); return [b.dataset.entoli, b.textContent.trim(), b.querySelectorAll('svg').length];`), ['katopsi', 'Κάτοψη', 1]);
      // ο κανόνας «#elev svg» της σελίδας (σχέδια σε όλο το πλάτος) δεν πιάνει το εικονίδιο, ούτε το κλικ πάνω του
      assert.deepEqual(await s.trexe(`const i = document.querySelector('#back2d svg'), c = getComputedStyle(i); return [c.width, c.height, c.pointerEvents];`), ['16px', '16px', 'none']);
      await eikona('anaptygmata');
      await s.klik('#back2d');
      assert.equal(await patimeno('#v2'), 'true');
      await eikona('katopsi');
      await s.klik('#meas');
      assert.equal(await patimeno('#meas'), 'true');
    } finally { await s.kleise(); }
  });
}
