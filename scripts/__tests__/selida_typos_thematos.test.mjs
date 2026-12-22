// ΘΕΜ-ΤΥΠΟΣ-01 (#390 / #394) στην αληθινή σελίδα, σε Chromium: η φόρμα «Νέο θέμα» του πάνελ «Θέματα» έχει «Τύπος» με τις
// τιμές της TYPOI_XEIROKINITON (v3/themata.js, BCF TopicType), προεπιλογή την πρώτη· η επιλογή φτάνει στο θέμα και η κάρτα
// δείχνει «Τύπος · #αριθμός», ποτέ «ΘΕΜ-01».
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';
import { TYPOI_XEIROKINITON } from '../../public/v3/themata.js';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 240_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const FORTOSE = `window.__v3 && document.querySelector('#v3msg').hidden && __v3.oratoiOrofoi().length`;
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);

test('νέο θέμα: «Τύπος» από την TYPOI_XEIROKINITON (προεπιλογή η πρώτη) → typos στο θέμα, κάρτα «Τύπος · #…», όχι «ΘΕΜ-01»', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi({ klasi: true, dedomena3d: true }), query: '?provoli=3d', allagi });
  const pedio = () => s.trexe(`const e = document.querySelector('#v3thtp');
    return { times: [...e.options].map(o => o.value), keimena: [...e.options].map(o => o.textContent), timi: e.value,
      etiketa: document.querySelector('label[for=v3thtp]')?.textContent, mesaStiForma: !!e.closest('#v3thf'), krymmeno: e.parentElement.hidden };`);
  const neaForma = () => s.trexe(`__v3.epilogi.polla([{ orofos: '1', id: 0 }], 'nea'); document.querySelector('#v3thn').click(); return !document.querySelector('#v3thf').hidden;`);
  try {
    await s.perimene(FORTOSE);
    await s.perimene(`document.querySelector('#v3thtp') && document.querySelector('#v3thtp').options.length > 0`, 'το «Τύπος» γέμισε από το module');
    assert.deepEqual(await pedio(), { times: [...TYPOI_XEIROKINITON], keimena: [...TYPOI_XEIROKINITON], timi: TYPOI_XEIROKINITON[0],
      etiketa: 'Τύπος', mesaStiForma: true, krymmeno: false }, 'μία λίστα (v3/themata.js), προεπιλογή η πρώτη, με <label>');

    assert.equal(await neaForma(), true, 'η φόρμα άνοιξε με επιλεγμένο στοιχείο');
    await s.trexe(`document.querySelector('#v3tht').value = 'Σύγκρουση δοκού με αεραγωγό';
      const e = document.querySelector('#v3thtp'); e.value = 'Σύγκρουση'; e.dispatchEvent(new Event('change', { bubbles: true }));
      document.querySelector('#v3thf').requestSubmit(); return true;`);
    await s.perimene(`[...document.querySelectorAll('#v3thl .v3-themata-kanonas')].length > 0`, 'η κάρτα του νέου θέματος');
    const kartes = await s.trexe(`return [...document.querySelectorAll('#v3thl .v3-themata-kanonas')].map(e => e.textContent);`);
    assert.equal(kartes.length, 1);
    assert.match(kartes[0], /^Σύγκρουση( · #\d+)?$/, 'η κάρτα δείχνει τύπο (και αριθμό)');
    assert.ok(!kartes.some(k => /ΘΕΜ-01/.test(k)), 'ποτέ «ΘΕΜ-01» στα χειροποίητα');

    // μετά την αποθήκευση η φόρμα ξαναγυρίζει στην προεπιλογή
    assert.equal(await neaForma(), true);
    assert.equal((await pedio()).timi, TYPOI_XEIROKINITON[0]);
    assert.deepEqual(s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k)), []);
  } finally { await s.kleise(); }
});
