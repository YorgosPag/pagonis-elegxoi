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
const FYS = 'ΕΔΑΦΟΣ_ΦΥΣΙΚΟ', DIA = 'ΕΔΑΦΟΣ_ΔΙΑΜΟΡΦΩΜΕΝΟ', HM = 'ΗΜ_ΥΔΡΕΥΣΗ_ΚΡΥΟ';

function vasiMeEdafos() {
  const vasi = pseytikiVasi(), kl = `montela/${PROEPILOGI}`;
  const ylika = [FYS, DIA].map((layer, i) => ({ layer, layer_rgb: ['#a07040', '#70b060'][i], yliko_rgb: '#808080', tzami: false, kleisto: true }));
  const b = glb([{ n: 'ΕΔΑΦΟΣ_1', y: 0, bb: [-8, -0.2, -12, 8, 0.4, 2] }, { n: 'ΕΔΑΦΟΣ_2', y: 1, bb: [-8, -0.2, -12, 8, 0, 2] }], ylika);
  const sha = createHash('sha256').update(b).digest('hex'), ix = JSON.parse(vasi[`${kl}/index`]);
  vasi[`${kl}/ed`] = JSON.stringify({ sha, b64: b.toString('base64') });
  ix.orofoi.unshift({ id: 'ed', onoma: 'Έδαφος', stathmes: {}, bbox: [-8, -0.2, -12, 8, 0.4, 2], trigwna: 24, sha256: sha });
  ix.materials.push(...ylika);
  // ΟΜΑΔ-03: οκνό πακέτο Η/Μ, με μέτρηση στο ευρετήριο
  const yhm = [{ layer: HM, layer_rgb: '#3070d0', yliko_rgb: '#3070d0', tzami: false, kleisto: true }];
  const bh = glb([{ n: 'ΣΩΛΗΝΑΣ_1', y: 0, bb: [-4, 0.5, -9, 4, 0.6, -8.9] }], yhm), shah = createHash('sha256').update(bh).digest('hex');
  vasi[`${kl}/hm`] = JSON.stringify({ sha: shah, b64: bh.toString('base64') });
  ix.orofoi.push({ id: 'hm', onoma: 'Η/Μ', stathmes: {}, bbox: [-4, 0.5, -9, 4, 0.6, -8.9], trigwna: 12, sha256: shah });
  ix.materials.push(...yhm);
  ix.metriseis_epipedon = { [HM]: { emvadon_m2: 2.5 } };
  Object.assign(ix, { synoda: [{ paketo: 'ed', me: ['1'] }, { paketo: 'hm', me: ['1', '2'], epipeda: [HM] }], arxika_epipeda: { [FYS]: [], [DIA]: ['1'] } });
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
    await s.klik('#v3layers [data-ep="kanena"]');
    await s.klik('#v3layers [data-ep="ola"]');
    assert.deepEqual([(await koumpi(FYS))[0], (await koumpi(DIA))[0]], ['false', 'true'], '«Όλα»: η αρχική κατάσταση');
    await s.klik(`#v3layers [data-mono-l3="${FYS}"]`);
    assert.deepEqual([(await koumpi(FYS))[0], (await koumpi(DIA))[0]], ['true', 'false']);
    await s.klik(`#v3layers [data-mono-l3="${FYS}"]`);
    assert.deepEqual([(await koumpi(FYS))[0], (await koumpi(DIA))[0]], ['false', 'true'], '«Πίσω»');
    await s.klik('#v3layers [data-ep="prin"]');
    assert.equal((await koumpi(FYS))[0], 'true', '«Προηγούμενη προβολή»');
    assert.equal(await s.trexe('return __v3.eswteriko.FL.has("hm");'), false, 'το «Όλα» δεν κατεβάζει κλειστό πακέτο');
  } finally { await s.kleise(); }
});

test('ΟΜΑΔ-03: το πακέτο Η/Μ δεν κατεβαίνει ούτε με «Όλο»· κατεβαίνει όταν ανοίξει το φίλτρο του', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: vasiMeEdafos(), query: '?provoli=3d', allagi });
  const fortomena = () => s.trexe('return [...__v3.eswteriko.FL.keys()].sort();');
  try {
    await s.perimene(`window.__v3 && __v3.oratoiOrofoi().length === 3 && __v3.stoixeia('2').length > 1 && document.querySelector('#v3layers [data-l3="${HM}"]')`);
    assert.deepEqual([await s.trexe('return __v3.leitourgia;'), await fortomena()], ['all', ['1', '2', 'ed']]);
    const b = await s.trexe(`const b = document.querySelector('#v3layers [data-l3="${HM}"]'); return [b.disabled, b.getAttribute('aria-pressed'), b.textContent];`);
    assert.deepEqual(b.slice(0, 2), [false, 'false']); assert.match(b[2], /Κρύο νερό.*2,50 μ²/);
    await s.klik(`#v3layers [data-l3="${HM}"]`);
    await s.perimene(`__v3.stoixeia('hm').length === 1 && document.querySelector('#v3layers [data-l3="${HM}"]').getAttribute('aria-pressed') === 'true'`);
    assert.deepEqual(await fortomena(), ['1', '2', 'ed', 'hm']);
    assert.equal(await s.trexe(`return document.querySelector('#v3layers [data-ypo="Ύδρευση"]').getAttribute('aria-checked');`), 'true');
  } finally { await s.kleise(); }
});
