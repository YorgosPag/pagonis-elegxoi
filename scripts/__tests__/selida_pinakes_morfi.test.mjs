// ADR-0021, βήμα 3, στις δύο αληθινές σελίδες σε Chromium: κάθε πίνακας δεδομένων είναι .k-pinakas, με κεφαλίδα χωρίς σκούρο φόντο,
// σειρές 32 px, αριθμούς δεξιά και μία μορφή επιλεγμένης σειράς (γραμμή --focus). Στο κινητό οι πίνακες της μελέτης στοιβάζονται.
// Εξαίρεση: ο πίνακας των ελέγχων (#ov) είναι πλέγμα κουμπιών, όχι πίνακας δεδομένων.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida } from './selida_chromium.mjs';
import { anoixeMeleti, EPILOGES } from './selida_meleti_ypodoxi.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');

/** Μία σειρά σε κάθε καρτέλα της μελέτης (συνθετικά), με μεγάλο κείμενο ώστε να φαίνεται αν κόβεται. */
const MAKRY = 'συνθετική περιγραφή με πολλές λέξεις ώστε το κείμενο να τυλίγεται σε δεύτερη και τρίτη γραμμή μέσα στο κελί του πίνακα';
const MELETI = {
  epipla: [{ kwd: 'Σ-Ε1', n: 'Ε1', perigrafh: MAKRY, xwros: 'Δωμάτιο Σ', p: [[1520, 2020], [1600, 2020], [1600, 2100], [1520, 2100]], y0: 0, y1: 45, tag: [] }],
  koufwmata: [['Σ-Κ1', 'Δωμάτιο Σ', MAKRY, '120 × 220', 'σημείωση']],
  krisimes: [[MAKRY, 95, 90, 'δοκιμή', [1520, 2200, 1615, 2200]]],
  apofash: [MAKRY],
};

/** Κάθε ορατός πίνακας εκτός #ov: κλάση, φόντο κεφαλίδας, ύψος σειράς, στοίχιση αριθμών, και αν κάτι βγαίνει από το κελί του. */
const METRISI = `return [...document.querySelectorAll('table')].filter(t => t.getClientRects().length && !t.closest('#ov')).map(t => {
  const st = e => getComputedStyle(e), th = t.querySelector('thead th'), k = [...t.querySelectorAll('.k-arithmos')];
  return { t: t.id || t.closest('[id]')?.id || t.parentElement.className, klasi: t.classList.contains('k-pinakas'), fonto: th ? st(th).backgroundColor : 'rgba(0, 0, 0, 0)',
    ypsos: Math.min(...[...t.rows].filter(r => r.getClientRects().length).map(r => r.getBoundingClientRect().height)),
    arithmoi: k.length, dexia: k.every(e => st(e).textAlign === 'right' && st(e).fontVariantNumeric.includes('tabular-nums')),
    kommena: [...t.querySelectorAll('td')].filter(e => e.scrollHeight > e.clientHeight + 1).map(e => e.textContent) };
});`;
const elegxos = (l, plithos) => {
  assert.equal(l.length, plithos, JSON.stringify(l.map(x => x.t)));
  for (const x of l) assert.deepEqual([x.klasi, x.fonto, x.ypsos >= 32, x.dexia, x.kommena], [true, 'rgba(0, 0, 0, 0)', true, true, []], `${x.t}: ${JSON.stringify(x)}`);
};
/** Η επιλεγμένη σειρά: φόντο --hover και αριστερή γραμμή --focus. */
const EPILEGMENI = sel => `const p = document.createElement('i'); p.style.cssText = 'background:var(--hover);color:var(--focus)'; document.body.append(p);
  const c = getComputedStyle(p), r = document.querySelector('${sel}'), apot = [getComputedStyle(r).backgroundColor === c.backgroundColor, [r, r.cells[0]].filter(e => getComputedStyle(e).boxShadow.startsWith(c.color)).length === 1]; p.remove(); return apot;`;

for (const platos of [1400, 390]) {
  test(`σελίδα ελέγχων ${platos} px: οι πίνακες ορόφου και διαμερισμάτων με μία μορφή`, EPILOGES, async () => {
    const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi({ akinita: true }), platos, ypsos: 900 });
    try {
      // η στήλη «3D» μπαίνει όταν φορτωθεί το module της, και τότε ο πίνακας ξαναγράφεται ολόκληρος
      await s.perimene(`document.querySelectorAll('#ftab2 tbody .v3-mesa-akinito').length === 2`, 'ο πίνακας των διαμερισμάτων γράφτηκε, με τη στήλη «3D»');
      await s.trexe(`document.querySelector('#ftab').closest('[data-tab]').style.display = 'block';`);
      const l = await s.trexe(METRISI);
      elegxos(l, 2);
      assert.ok(l.every(x => x.arithmoi >= 2), 'στήλες αριθμών');
      const st3d = await s.trexe(`const r = document.querySelector('#ftab2').rows; return [r[0], r[1]].map(x => getComputedStyle(x.lastElementChild).textAlign);`);
      assert.equal(st3d[0], st3d[1], 'η στήλη «3D» στοιχισμένη με την κεφαλίδα της');
      assert.equal(await s.trexe(`const k = document.querySelector('#ftab2').parentElement; return k.scrollWidth <= k.clientWidth;`), true, 'ο πίνακας χωρά χωρίς οριζόντια κύλιση');
      assert.deepEqual(await s.trexe(`document.querySelector('#ftab2 tbody tr').classList.add('on'); ${EPILEGMENI('#ftab2 tr.on')}`), [true, true]);
    } finally { await s.kleise(); }
  });

  test(`σελίδα μελέτης ${platos} px: όλες οι καρτέλες, το πάνελ και η πινακίδα με μία μορφή`, EPILOGES, async () => {
    const s = await anoixeMeleti(platos, MELETI);
    try {
      const n = await s.trexe(`return document.querySelectorAll('#tabs button').length;`);
      assert.equal(n, 6);
      for (let i = 0; i < n; i++) {
        await s.trexe(`document.querySelectorAll('#tabs button')[${i}].click();`);
        const l = await s.trexe(METRISI);
        if (platos < 600) for (const x of l) if (x.t === 'tbl') { assert.ok(x.klasi); x.dexia = true; }   // στοιβαγμένος: ετικέτα και τιμή στη σειρά, όχι στήλη
        elegxos(l.filter(x => Number.isFinite(x.ypsos)), 3);
      }
      await s.trexe(`document.querySelector('#tabs button').click(); document.querySelector('#tbl tr[data-go]').click();`);
      assert.deepEqual(await s.trexe(EPILEGMENI('#tbl tr[aria-selected=true]')), [true, true]);
      const etiketa = await s.trexe(`return getComputedStyle(document.querySelector('#tbl td'), '::before').content;`);
      assert.equal(etiketa, platos < 600 ? '"Χώρος"' : 'none', 'στο κινητό κάθε τιμή έχει δίπλα το όνομα της στήλης');
      assert.equal(await s.trexe('return document.documentElement.scrollWidth <= innerWidth;'), true, 'η σελίδα δεν κυλά οριζόντια');
    } finally { await s.kleise(); }
  });
}
