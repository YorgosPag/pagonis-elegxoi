// ADR-0021, βήμα 4, στις δύο αληθινές σελίδες σε Chromium: μία μορφή για μενού, μικρά πάνελ, παράθυρα και πεδία με λίστα, ένα βέλος
// «ανοίγει / κλείνει» παντού, και κανένα σύμβολο κειμένου ή emoji στη θέση εικονιδίου.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida } from './selida_chromium.mjs';
import { anoixeMeleti, EPILOGES } from './selida_meleti_ypodoxi.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');

/** Ορατά κουμπιά και σύνδεσμοι με σύμβολο στη θέση εικονιδίου. Το «✓» και το «!» της κατάστασης είναι μέσα στο .ic, όχι εικονίδιο. */
const SYMVOLA = `return [...document.querySelectorAll('button, a, summary')].filter(e => e.getClientRects().length && !e.querySelector('.ic, .chip')
  && /[\\u2190-\\u21FF\\u2300-\\u23FF\\u25A0-\\u27BF\\u2900-\\u297F\\u2B00-\\u2BFF\\u22EF×−\\u{1F300}-\\u{1FAFF}]/u.test(e.textContent)).map(e => (e.id || e.className) + ': ' + e.textContent.trim());`;
/** Κάθε ορατό <details> και κουμπί μενού έχει το κοινό βέλος (μάσκα)· επιστρέφει όσα δεν το έχουν. */
const VELI = `const maska = (e, p) => getComputedStyle(e, p).maskImage.startsWith('url(');
  return [...[...document.querySelectorAll('summary')].filter(e => e.getClientRects().length && !(maska(e, '::before') && getComputedStyle(e).listStyleType === 'none')),
    ...[...document.querySelectorAll('.k-menou-velos, .k-velos')].filter(e => e.getClientRects().length && !maska(e))].map(e => e.outerHTML.slice(0, 80));`;
/** Λίστες επιλογής χωρίς .k-pedio (η σκούρα γραμμή «Επιλογή» του 3D έχει ακόμη δικό της ντύσιμο). */
const LISTES = `return [...document.querySelectorAll('select')].filter(e => !e.matches('.k-pedio') && !e.closest('.v3-grammi-epilogis')).map(e => e.id || e.outerHTML.slice(0, 80));`;
/** Γωνία και σκιά του αναδυόμενου, δίπλα στις τιμές των tokens, και αν χωρά στο παράθυρο. */
const ANADYOMENO = sel => `const p = document.createElement('i'); p.style.cssText = 'border-radius:var(--r-md);box-shadow:var(--sk-2)'; document.body.append(p);
  const t = getComputedStyle(p), e = document.querySelector('${sel}'), s = getComputedStyle(e), sk2 = t.boxShadow, gonia = t.borderRadius; p.style.boxShadow = 'var(--sk-3)';
  const sk3 = getComputedStyle(p).boxShadow; p.remove(); const r = e.getBoundingClientRect();
  return { orato: !!r.width, gonia: s.borderRadius === gonia, skia: [sk2, sk3].includes(s.boxShadow), xora: r.left >= 0 && r.right <= document.documentElement.clientWidth };`;
const SOSTO = { orato: true, gonia: true, skia: true, xora: true };
const katharo = async (s, pou) => {
  for (const [ti, js] of [['σύμβολα', SYMVOLA], ['βέλη', VELI], ['λίστες', LISTES]]) assert.deepEqual(await s.trexe(js), [], `${pou}: ${ti}`);
};
const esc = `document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));`;

for (const platos of [1400, 390]) {
  test(`σελίδα ελέγχων ${platos} px: μενού, πάνελ, παράθυρα και εικονίδια με μία μορφή`, EPILOGES, async () => {
    const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi({ akinita: true }), platos, ypsos: 900 });
    try {
      await s.perimene(`document.querySelector('#v3pop-k') && document.querySelector('#lyt .v3-eik') && !document.querySelector('#k2estiasi').disabled`, 'η γραμμή εργαλείων στολίστηκε');
      await katharo(s, 'κάτοψη');
      assert.ok(await s.trexe(`return document.querySelector('#lyt .v3-et').getBoundingClientRect().width > 20;`), 'το «Επίπεδα» δείχνει τη λέξη του, και στο κινητό');

      // μενού δεξιού κλικ: κλείνει με Esc και γυρίζει την εστίαση
      // κλικ και έλεγχος στο ίδιο βήμα: μια κύλιση που αναγγέλλεται μετά το κλικ κλείνει (σωστά) το μενού
      assert.deepEqual(await s.trexe(`document.querySelector('#k2bar').scrollIntoView(); await new Promise(r => setTimeout(r, 300));
        const x = [...document.querySelectorAll('path[data-k]')].find(e => e.getBoundingClientRect().width > 20), b = x.getBoundingClientRect();
        x.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: b.left + b.width / 2, clientY: Math.min(b.top + b.height / 2, innerHeight - 150) }));
        ${ANADYOMENO('#k2menou')}`), SOSTO, 'άνοιξε το μενού του δεξιού κλικ');
      assert.equal(await s.trexe(`${esc} return document.querySelector('#k2menou').hidden;`), true);

      await s.trexe(`document.querySelector('#v3pop-k').click();`);
      assert.deepEqual(await s.trexe(ANADYOMENO('#v3pop')), SOSTO);
      assert.deepEqual(await s.trexe(`${esc} return [document.querySelector('#v3pop').hidden, document.activeElement.id];`), [true, 'v3pop-k']);

      // ερώτηση σε <dialog>, όχι prompt(): λάθος τιμή μένει ανοιχτό με μήνυμα, σωστή τιμή κλείνει και αποθηκεύεται, «Άκυρο» κλείνει
      const rotise = timi => s.trexe(`document.querySelector('#klimmm').value = '${timi}'; document.querySelector('#klimf').requestSubmit();
        const d = document.querySelector('#klimd'); return [d.open, d.open && !!document.querySelector('#klimdm').textContent, document.querySelector('#klime').textContent.includes('≈')];`);
      await s.trexe(`document.querySelector('#klimv').click();`);
      assert.deepEqual(await s.trexe(ANADYOMENO('#klimd')), SOSTO);
      assert.deepEqual(await rotise('99999'), [true, true, true]);
      assert.deepEqual(await rotise('40'), [false, false, false], 'με βαθμονόμηση η κλίμακα δεν είναι πια «≈»');
      await s.trexe(`document.querySelector('#klimv').click();`);
      assert.deepEqual(await rotise('0'), [false, false, true], '0 = επαναφορά');
      assert.equal(await s.trexe(`document.querySelector('#klimv').click(); document.querySelector('#klimx').click(); return document.querySelector('#klimd').open;`), false);

      await s.trexe(`document.querySelector('#vd').showModal();`);
      assert.deepEqual(await s.trexe(ANADYOMENO('#vd')), SOSTO);
      await katharo(s, 'παράθυρο εκδόσεων');
      await s.trexe(`document.querySelector('#vd').close(); document.querySelector('button[data-p="3d"]').click();`);
      await s.perimene(`document.querySelector('.v3-grammi-epilogis .v3-eik') && document.querySelector('.v3-mesa-anthropaki .v3-eik')`, 'το 3D άνοιξε');
      await katharo(s, '3D');
    } finally { await s.kleise(); }
  });

  test(`σελίδα μελέτης ${platos} px: μενού, πάνελ και εικονίδια με μία μορφή`, EPILOGES, async () => {
    const s = await anoixeMeleti(platos);
    try {
      await s.perimene(`document.querySelector('#backx .v3-eik') && document.querySelector('#zin .v3-eik')`, 'η γραμμή εργαλείων στολίστηκε');
      await s.trexe(`document.querySelector('#sunb').click();`);
      await katharo(s, '3D με ήλιο');
      await s.trexe(`document.querySelector('.v3-ea-trexon').click();`);
      assert.deepEqual(await s.trexe(ANADYOMENO('.v3-ea-panel')), SOSTO);
      await s.trexe(`document.querySelector('#v4').click();`);
      await katharo(s, 'αναπτύγματα');
    } finally { await s.kleise(); }
  });
}
