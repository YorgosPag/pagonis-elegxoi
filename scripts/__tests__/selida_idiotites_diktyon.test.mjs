// ΙΔΙΟΤ-ΔΙΚΤ-01 (ADR-0031) στην αληθινή σελίδα (Chromium, φανταστικά δεδομένα): η κάρτα ενός σωλήνα από συνοδό πακέτο
// δείχνει τις ιδιότητές του στα ελληνικά, ολόκληρες, και δεν κατεβάζει τα δεδομένα κανενός ορόφου.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { PROEPILOGI } from '../../public/proepilogi.js';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { glb, pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
const HM = 'ΗΜ_ΥΔΡΕΥΣΗ_ΚΡΥΟ', GID = '1001BBBBBBBBBBBBBBBBBB', ADEIO = '1002BBBBBBBBBBBBBBBBBB';
const ORATO = '#info .k5-ifc';

function vasiMePaketo() {
  const vasi = pseytikiVasi({ klasi: true, dedomena3d: true }), kl = `montela/${PROEPILOGI}`, ix = JSON.parse(vasi[`${kl}/index`]);
  const ylika = [{ layer: HM, layer_rgb: '#3070d0', yliko_rgb: '#3070d0', tzami: false, kleisto: true }];
  const b = glb([
    { n: 'ΣΩΛΗΝΑΣ_1', gid: GID, ifc: 'IfcPipeSegment.RIGIDSEGMENT', typos: 'PVC-U', mat: 'PVC-U', y: 0, bb: [-4, 0.5, -9, 4, 0.6, -8.9],
      idiotites: { psets: { PGE_Diktyo: { Klisi_keimeno: '1:50', D_exoteriki_mm: 110, Egkrisi: 'Πρόταση, περιμένει απόφαση' } }, qtos: { Qto_PipeSegmentBaseQuantities: { Length: 8 } } } },
    { n: 'ΣΩΛΗΝΑΣ_2', gid: ADEIO, y: 0, bb: [-4, 0.7, -9, 4, 0.8, -8.9] }], ylika);
  const sha = createHash('sha256').update(b).digest('hex');
  vasi[`${kl}/hm`] = JSON.stringify({ sha, b64: b.toString('base64') });
  ix.orofoi.push({ id: 'hm', onoma: 'Η/Μ', stathmes: {}, bbox: [-4, 0.5, -9, 4, 0.8, -8.9], trigwna: 24, sha256: sha });
  ix.materials.push(...ylika);
  ix.synoda = [{ paketo: 'hm', me: ['1', '2'], epipeda: [HM] }];
  vasi[`${kl}/index`] = JSON.stringify(ix);
  return vasi;
}

test('κάρτα σωλήνα από συνοδό πακέτο: ελληνικές ιδιότητες, καμία λήψη δεδομένων ορόφου', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: vasiMePaketo(), query: '?provoli=3d', allagi });
  const epilexe = id => s.trexe(`__v3.epilogi.polla([{ orofos: 'hm', id: ${id} }], 'nea'); return true;`);
  const lipseis = () => s.zitithikan.filter(p => decodeURIComponent(p).includes('/orofoi/')).length;
  try {
    await s.perimene(`window.__v3 && __v3.stoixeia('2')?.length > 1 && document.querySelector('#v3layers [data-l3="${HM}"]')`);
    await s.klik(`#v3layers [data-l3="${HM}"]`);
    await s.perimene(`__v3.stoixeia('hm').length === 2`);
    const prin = lipseis();
    await epilexe(0);
    await s.perimene(`document.querySelectorAll('${ORATO} details').length === 3`);
    const g = await s.trexe(`return [...document.querySelectorAll('${ORATO} dt')].map(dt => [dt.textContent, dt.nextElementSibling.textContent.replace(/\\u00a0/g, ' ')]);`);
    assert.deepEqual(g, [['Έγκριση', 'Πρόταση, περιμένει απόφαση'], ['Κλάση IFC', 'Σωλήνας'], ['Όνομα', 'ΣΩΛΗΝΑΣ_1'], ['Τύπος', 'PVC-U'],
      ['Εξωτερική διάμετρος', '110 χιλ.'], ['Κλίση', '1:50'], ['Μήκος', '8 μ.']]);
    assert.ok(await s.trexe(`return [...document.querySelectorAll('${ORATO} details')].every(d => d.open);`), 'όλες οι ομάδες ανοιχτές');
    // ολόκληρες τιμές: κανένα κελί δεν κόβει το κείμενό του
    assert.ok(await s.trexe(`return [...document.querySelectorAll('${ORATO} dd')].every(d => d.scrollWidth <= d.clientWidth + 1 && getComputedStyle(d).textOverflow !== 'ellipsis');`));
    await epilexe(1);
    await s.perimene(`document.querySelectorAll('${ORATO} dt').length === 1`);
    assert.equal(lipseis(), prin, 'η κάρτα δεν ζήτησε δεδομένα ορόφου');
  } finally { await s.kleise(); }
});
