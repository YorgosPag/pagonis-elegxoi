// 3D-ΟΡΟΦ-05 στην αληθινή σελίδα (Chromium, φανταστικά δεδομένα): η κάτοψη λέει τη στέγη «2», το ευρετήριο 3D «st» με κενές
// στάθμες, και ένα οκνό πακέτο συνοδεύει μόνο αυτήν. Το κουμπί ορόφου πάει το 3D στη στέγη, και η τομή δουλεύει εκεί.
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
const HM = 'ΗΜ_ΑΕΡΙΣΜΟΣ_ΣΩΛΗΝΕΣ', kl = `montela/${PROEPILOGI}`;

function vasiMeStegi() {
  const vasi = pseytikiVasi(), ix = JSON.parse(vasi[`${kl}/index`]), stegi = ix.orofoi.find(o => o.id === '2');
  vasi[`${kl}/st`] = vasi[`${kl}/2`]; delete vasi[`${kl}/2`];
  Object.assign(stegi, { id: 'st', onoma: 'Στέγη', stathmes: {} });
  const y = [{ layer: HM, layer_rgb: '#3070d0', yliko_rgb: '#3070d0', tzami: false, kleisto: true }];
  const pano = stegi.bbox[4], b = glb([{ n: 'ΣΩΛΗΝΑΣ_1', y: 0, bb: [-4, pano, -9, 4, pano + 0.5, -8.9] }], y), sha = createHash('sha256').update(b).digest('hex');
  vasi[`${kl}/hm`] = JSON.stringify({ sha, b64: b.toString('base64') });
  ix.orofoi.push({ id: 'hm', onoma: 'Η/Μ', stathmes: {}, bbox: [-4, pano, -9, 4, pano + 0.5, -8.9], trigwna: 12, sha256: sha });
  ix.materials.push(...y);
  ix.synoda = [{ paketo: 'hm', me: ['st'], epipeda: [HM] }];
  vasi[`${kl}/index`] = JSON.stringify(ix);
  return { vasi, kato: stegi.bbox[1] };
}

test('κουμπί στέγης: τίτλος, «Μόνο» / «Ως εδώ» / «Όλο», οριζόντια τομή και το πακέτο που τη συνοδεύει', EPILOGES, async () => {
  const { vasi, kato } = vasiMeStegi(), s = await anoixeSelida({ publicRiza: PUBLIC, vasi, query: '?provoli=3d', allagi });
  const pata = sel => s.trexe(`document.querySelector('${sel}').click(); return true;`);
  const titlos = () => s.trexe(`return document.querySelector('#v3name').textContent;`);
  const orofoi = l => s.perimene(`__v3.oratoiOrofoi().join() === '${l}'`);
  try {
    await s.perimene(`window.__v3 && __v3.stoixeia('st')?.length > 1 && document.querySelector('#v3layers [data-l3="${HM}"]')`);
    await pata('#floors button[data-f="2"]');
    await s.perimene(`__v3.trexonOrofos === 'st'`);
    assert.equal(await titlos(), 'Στέγη');
    await pata('#v3modes [data-m="one"]'); await orofoi('st');
    const tomi = () => s.trexe(`const t = __v3.tomi.katastasi(), b = document.querySelector('#v3cuts [data-c="h"]'); return { klidomeno: b.disabled, patimeno: b.getAttribute('aria-pressed'), n: t.epipeda.length, y: t.epipeda.length ? +t.ypsos.apolyto.toFixed(6) : null };`);
    assert.deepEqual(await tomi(), { klidomeno: false, patimeno: 'false', n: 0, y: null }, 'όλη η στέγη φαίνεται, η τομή διαθέσιμη');
    await pata('#v3cuts [data-c="h"]');
    assert.deepEqual(await tomi(), { klidomeno: false, patimeno: 'true', n: 1, y: +(kato + 1).toFixed(6) });
    await pata(`#v3layers [data-l3="${HM}"]`); await orofoi('st,hm');
    await pata('#v3modes [data-m="upto"]'); await orofoi('1,st,hm');
    await pata('#v3modes [data-m="all"]'); await orofoi('1,st,hm');
    await pata('#v3modes [data-m="one"]'); await pata('#floors button[data-f="1"]'); await orofoi('1');
    assert.equal(await titlos(), '1ος όροφος');
  } finally { await s.kleise(); }
});
