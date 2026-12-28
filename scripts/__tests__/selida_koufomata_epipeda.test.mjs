// 3D-ΚΟΥΦ-02 στην αληθινή σελίδα, σε Chromium: συνθετικό κτίριο με 120 κουφώματα, μία φορά με όλη τη λεπτομέρεια μέσα στους ορόφους (όπως
// ως τώρα) και μία με ελαφριά στους ορόφους και αναλυτικά σε χωριστό αρχείο. Μετρά λήψη, τρίγωνα και χρόνο ως το πρώτο καρέ με όλο το
// κτίριο. Ελέγχει ότι από κοντά φαίνεται το αναλυτικό, και από μακριά κανένα.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { PROEPILOGI } from '../../public/proepilogi.js';
import { anoixeSelida, iremia3D } from './selida_chromium.mjs';
import { EPILOGES, PUBLIC } from './selida_meleti_ypodoxi.mjs';
import { glb, pseytikiVasi } from './selida_pseytika.mjs';

const ANA_OROFO = 60, KOMMATIA = 80, KOUTI = 12;   // κουφώματα ανά όροφο, κουτιά ενός αναλυτικού, τρίγωνα ενός κουτιού
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;")
  : p === '/v3/pyrinas.js' ? k.replace('ctx.info = { calls, triangles };', '$& (window.__kare ??= []).push([Math.round(performance.now()), triangles]);') : k);

function ktirio(dyoEpipeda) {
  const vasi = pseytikiVasi(), kl = `montela/${PROEPILOGI}/index`, index = JSON.parse(vasi[kl]);
  let arxi = 0, konta = 0;   // bytes που χρειάζεται το άνοιγμα, και όσα έρχονται μόνο από κοντά
  const vale = (kleidi, b) => { const sha = createHash('sha256').update(b).digest('hex'); vasi[`montela/${PROEPILOGI}/${kleidi}`] = JSON.stringify({ sha, b64: b.toString('base64') }); return sha; };
  for (const o of index.orofoi) {
    const h = o.stathmes.L, elafria = [], analytika = [];
    for (let i = 0; i < ANA_OROFO; i++) {
      const x = -5 + (i % 10), z = -10 + Math.floor(i / 10) * 1.8, koino = { n: `ΚΟΥΦΩΜΑ_${o.id}_${i}`, gid: `koufoma-${o.id}-${i}`, ifc: 'IfcWindow', y: 1 };
      elafria.push({ ...koino, bb: [x, h + 1, z, x + 0.8, h + 2, z + 0.1] });
      for (let k = 0; k < KOMMATIA; k++) { const a = x + 0.8 * k / KOMMATIA; analytika.push({ ...koino, bb: [a, h + 1, z, a + 0.8 / KOMMATIA, h + 2, z + 0.1] }); }
    }
    const toixos = { n: `ΤΟΙΧΟΣ_${o.id}`, y: 0, bb: [-5, h, -10.3, 5, h + 3, -10.1] };
    const b = glb([toixos, ...(dyoEpipeda ? elafria : analytika)], index.materials);
    arxi += b.length;
    Object.assign(o, { sha256: vale(o.id, b), trigwna: KOUTI * (1 + ANA_OROFO * (dyoEpipeda ? 1 : KOMMATIA)) });
    if (!dyoEpipeda) continue;
    const a = glb(analytika, index.materials);
    konta += a.length;
    o.koufomata_konta = { arxeio: `montelo_3d_${o.id}_konta.glb`, sha256: vale(`konta_${o.id}`, a), bytes: a.length };
  }
  vasi[kl] = JSON.stringify(index);
  return { vasi, arxi, konta };
}

async function anoigma(dyoEpipeda) {
  const { vasi, arxi, konta } = ktirio(dyoEpipeda), s = await anoixeSelida({ publicRiza: PUBLIC, vasi, query: '?provoli=3d', allagi });
  /** Τρίγωνα κουφωμάτων του 1ου που σχεδιάζονται, μαζί και του κουφώματος `gid`. */
  const trigona = gid => s.trexe(`const r = __v3.eswteriko.FL.get('1'); let ola = 0, tou = 0;
    for (const o of r.meshes) { if (!o.visible || o.userData.ly !== 'ΚΟΥΦΩΜΑΤΑ') continue; const g = o.geometry, f = g.getAttribute('fid'); for (let i = 0; i < g.index.count; i += 3) { ola++; if (r.feats[Math.round(f.getX(g.index.getX(i)))]?.gid === '${gid}') tou++; } }
    return [ola, tou];`);
  const kamera = (thesi, stoxos) => s.trexe(`__v3.kamera.orise(${JSON.stringify({ provoli: 'prooptiki', thesi, stoxos })}, false); return 1;`);
  try {
    await s.perimene(`window.__v3 && document.querySelector('#v3msg').hidden && __v3.oratoiOrofoi().length === 2 && window.__kare?.length`);
    await s.trexe('return __v3.omalaEtoima();'); await iremia3D(s);
    const r = { arxi, konta, kare: await s.trexe('return __kare.slice();') };
    r.oloi = Math.max(...r.kare.map(k => k[1]));
    if (dyoEpipeda) {
      await kamera([60, 40, 60], [0, 3, -5]); await iremia3D(s);
      r.makria = [await trigona('koufoma-1-0'), await s.trexe(`return __v3.koufomata.katastasi('1');`)];
      await kamera([-4.6, 1.5, -11.5], [-4.6, 1.5, -10]);
      await s.perimene(`__v3.koufomata.katastasi('1') === 'etoimo'`, 'τα αναλυτικά ήρθαν'); await iremia3D(s);
      r.apoKonta = await trigona('koufoma-1-0');
      await kamera([60, 40, 60], [0, 3, -5]);
      // Ο έλεγχος αποστάσεων τρέχει 0,6 έως 1,2 δευτ. μετά το τελευταίο καρέ (HREMIA_MS), αργότερα από την ηρεμία του iremia3D:
      // περιμένει την ίδια την κατάσταση. Αν τα αναλυτικά έμεναν, η αναμονή λήγει και το τεστ πέφτει.
      await s.perimene(`!__v3.eswteriko.FL.get('1').meshes.some(o => o.visible && o.userData.ly === 'ΚΟΥΦΩΜΑΤΑ' && o.geometry.index.count > 3 * ${ANA_OROFO * KOUTI})`, 'από μακριά πάλι ελαφριά');
      await iremia3D(s);
      r.piso = await trigona('koufoma-1-0');
    }
    r.lathi = s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k));
    return r;
  } finally { await s.kleise(); }
}

test('κουφώματα σε δύο επίπεδα: λιγότερα στο άνοιγμα, ίδια λεπτομέρεια από κοντά', EPILOGES, async t => {
  const prin = await anoigma(false), meta = await anoigma(true);
  for (const [o, r] of [['πριν', prin], ['μετά', meta]]) t.diagnostic(`${o}: ορόφοι ${r.arxi} bytes, αναλυτικά ${r.konta} bytes μόνο από κοντά, μέγιστα τρίγωνα καρέ στο άνοιγμα ${r.oloi}, πρώτο τέτοιο καρέ στα ${r.kare.find(k => k[1] === r.oloi)[0]} ms`);
  assert.ok(meta.arxi * 10 < prin.arxi, `${meta.arxi} / ${prin.arxi}`);
  assert.ok(meta.oloi * 5 < prin.oloi, `${meta.oloi} / ${prin.oloi}`);
  const ELAFRIA = [ANA_OROFO * KOUTI, KOUTI];
  assert.deepEqual(meta.makria[0], ELAFRIA);
  assert.equal(meta.makria[1], 'adrani', 'από μακριά δεν ζητήθηκε καν το αρχείο');
  assert.equal(meta.apoKonta[1], KOMMATIA * KOUTI, 'από κοντά: μόνο το αναλυτικό, όχι και τα δύο');
  assert.deepEqual(meta.piso, ELAFRIA, 'από μακριά πάλι ελαφριά');
  assert.deepEqual([prin.lathi, meta.lathi], [[], []]);
});
