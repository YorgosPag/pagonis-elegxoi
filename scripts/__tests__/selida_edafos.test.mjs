// ΕΔΑΦ-01 στην αληθινή σελίδα (Chromium, φανταστικά δεδομένα): με «Μόνο» στον κάτω όροφο φορτώνει και το πακέτο του
// εδάφους, η αριστερή μπάρα έχει ομάδα «Έδαφος» με χωριστά φίλτρα, και η επιλογή τηρείται όταν αλλάζει ο όροφος.
// Οι όροφοι των ψεύτικων δεδομένων είναι 1 και 2: ποιον συνοδεύει το έδαφος το λέει το ευρετήριο (synoda, arxika_epipeda).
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
const FYS = 'ΕΔΑΦΟΣ_ΦΥΣΙΚΟ', DIA = 'ΕΔΑΦΟΣ_ΔΙΑΜΟΡΦΩΜΕΝΟ';

function vasiMeEdafos() {
  const vasi = pseytikiVasi(), kl = `montela/${PROEPILOGI}`;
  const ylika = [FYS, DIA].map((layer, i) => ({ layer, layer_rgb: ['#a07040', '#70b060'][i], yliko_rgb: '#808080', tzami: false, kleisto: true }));
  const b = glb([{ n: 'ΕΔΑΦΟΣ_1', y: 0, bb: [-8, -0.2, -12, 8, 0.4, 2] }, { n: 'ΕΔΑΦΟΣ_2', y: 1, bb: [-8, -0.2, -12, 8, 0, 2] }], ylika);
  const sha = createHash('sha256').update(b).digest('hex'), ix = JSON.parse(vasi[`${kl}/index`]);
  vasi[`${kl}/ed`] = JSON.stringify({ sha, b64: b.toString('base64') });
  ix.orofoi.unshift({ id: 'ed', onoma: 'Έδαφος', stathmes: {}, bbox: [-8, -0.2, -12, 8, 0.4, 2], trigwna: 24, sha256: sha });
  ix.materials.push(...ylika);
  Object.assign(ix, { synoda: [{ paketo: 'ed', me: ['1'] }], arxika_epipeda: { [FYS]: [], [DIA]: ['1'] } });
  vasi[`${kl}/index`] = JSON.stringify(ix);
  return vasi;
}

test('«Μόνο» στον κάτω όροφο: ομάδα «Έδαφος», διαμορφωμένο ανοιχτό, φυσικό κλειστό, η επιλογή τηρείται', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: vasiMeEdafos(), query: '?provoli=3d', allagi });
  const koumpi = ly => s.trexe(`const b = document.querySelector('#v3layers [data-l3="${ly}"]'); return b && [b.getAttribute('aria-pressed'), b.disabled, b.textContent.trim()];`);
  const orofos = async f => { await s.trexe(`await __v3.orofos('${f}', 'one');`); await s.perimene(`__v3.trexonOrofos === '${f}'`); };
  try {
    await s.perimene(`window.__v3 && __v3.stoixeia('1')?.length > 1 && document.querySelector('#v3layers [data-l3]')`);
    await orofos('1');
    assert.deepEqual(await s.trexe('return __v3.oratoiOrofoi();'), ['ed', '1']);
    assert.match(await s.trexe(`return document.querySelector('#v3layers .v3-ep-omada[data-omada="G"] .v3-ep-ck').textContent;`), /Έδαφος \(2\)/);
    assert.deepEqual([await koumpi(FYS), await koumpi(DIA)], [['false', false, 'Φυσικό έδαφος'], ['true', false, 'Διαμορφωμένο έδαφος']]);
    assert.equal(await s.trexe(`return document.querySelector('.v3-kryfa').hidden;`), true, 'καμία ένδειξη «Κρυμμένα» στην αρχική εικόνα');
    await s.klik(`#v3layers [data-l3="${FYS}"]`);
    await s.klik(`#v3layers [data-l3="${DIA}"]`);
    await orofos('2');
    assert.deepEqual(await s.trexe('return __v3.oratoiOrofoi();'), ['2']);
    assert.equal((await koumpi(FYS))[1], true, 'όροφος χωρίς έδαφος: ανενεργό φίλτρο');
    await orofos('1');
    assert.deepEqual([(await koumpi(FYS))[0], (await koumpi(DIA))[0]], ['true', 'false']);
  } finally { await s.kleise(); }
});
