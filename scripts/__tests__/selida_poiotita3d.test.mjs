// «Ποιότητα 3D» στην αληθινή σελίδα: αυτόματη ελαφριά χωρίς ακμές στο «Όλο», ένας όροφος με ακμές, «Γραμμές», εξαγωγή πλήρης, επιλογή που θυμάται.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PROEPILOGI } from '../../public/proepilogi.js';
import { anoixeSelida, iremia3D } from './selida_chromium.mjs';
import { EPILOGES, PUBLIC } from './selida_meleti_ypodoxi.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
const FORTOSE = `window.__v3 && document.querySelector('#v3msg').hidden && __v3.stoixeia('1').length && __v3.stoixeia('2').length`;

test('Ποιότητα 3D: αυτόματη ελαφριά, ένας όροφος, γραμμές, εξαγωγή, πλήρης μετά από ανανέωση', EPILOGES, async () => {
  const vasi = pseytikiVasi(), kl = `montela/${PROEPILOGI}/index`, ix = JSON.parse(vasi[kl]);
  for (const o of ix.orofoi) o.trigwna = 200_000;   // ένας όροφος χωρά με ακμές, οι δύο όχι
  vasi[kl] = JSON.stringify(ix);
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, query: '?provoli=3d', allagi, poiotita: null });
  /** Ανά όροφο: null = οι ακμές δεν φτιάχτηκαν, αλλιώς αν φαίνονται. */
  const akmes = async () => { await iremia3D(s); return s.trexe(`await __v3.akmesEtoimes(); return ['1', '2'].map(id => { const r = __v3.eswteriko.FL.get(id); return r.akmes ? r.akmes.visible && r.group.visible : null; });`); };
  const etiketa = () => s.trexe(`return document.querySelector('.v3-poiotita').selectedOptions[0].textContent;`);
  const simeiosi = () => s.trexe(`const e = document.querySelector('.v3-poiotita-simeiosi'); return e.hidden ? null : e.textContent;`);
  try {
    await s.perimene(FORTOSE);
    assert.equal(await etiketa(), 'Αυτόματα (ελαφριά)', 'το Chromium των τεστ έχει γραφικά λογισμικού');
    assert.deepEqual(await akmes(), [null, null], '«Όλο»: δεν υπολογίζονται καν');
    assert.equal(await simeiosi(), 'χωρίς γραμμές για ταχύτητα');
    await s.trexe(`await __v3.orofos('1', 'one'); return 1;`);
    assert.deepEqual(await akmes(), [true, null], 'ένας όροφος: μόνο οι δικές του');
    assert.equal(await simeiosi(), null);
    await s.trexe(`await __v3.orofos('1', 'all'); return 1;`);
    assert.deepEqual(await akmes(), [false, null]);
    const png = await s.trexe(`const p = __v3.exagogi.png(); const x = await p; return [x.bytes.length > 0, __v3.poiotita3d().katigoria];`);
    assert.deepEqual(png, [true, 'elafria']);
    assert.deepEqual(await akmes(), [false, false], 'η εξαγωγή τις έφτιαξε όλες, και η οθόνη έμεινε ελαφριά');
    assert.equal(await simeiosi(), 'χωρίς γραμμές για ταχύτητα');
    await s.trexe(`__v3.emfanisi('grammes'); return 1;`);
    assert.deepEqual(await akmes(), [true, true], '«Γραμμές»: μένουν');
    assert.equal(await simeiosi(), null);
    await s.trexe(`__v3.emfanisi('skiasi'); const e = document.querySelector('.v3-poiotita'); e.value = 'pliris'; e.dispatchEvent(new Event('change')); return 1;`);
    assert.deepEqual([await akmes(), await etiketa()], [[true, true], 'Πλήρης']);
    await s.trexe('setTimeout(() => location.reload(), 0); return 1;');
    await s.perimene(`!window.__v3`, 'ανανέωση');
    await s.perimene(FORTOSE);
    assert.deepEqual([await etiketa(), await akmes()], ['Πλήρης', [true, true]]);
  } finally { await s.kleise(); }
});
