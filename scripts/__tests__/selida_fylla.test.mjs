// ΦΥΛ-ΚΟΥΤΙΑ-01 (#528) στην αληθινή σελίδα, σε Chromium, με ψεύτικα δεδομένα: φύλλο κουφώματος με μεντεσέδες ΜΕΣΑ στο πάχος
// (όπως στο GLB του έργου, χωρίς fora) ανοίγει με το fyllaOrofon πάνω στον v3 της σελίδας· κλείνει ξανά στη θέση του IFC.
// Πριν από τη διόρθωση όλα τα φύλλα έπεφταν στα choris και το «Άνοιγμα φύλλων» δεν κινούσε τίποτα.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 240_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);

/** Οι κορυφές (κόσμος) του φύλλου του ορόφου 1, από τα πλέγματα του v3: [minX, maxX, minZ, maxZ]. */
const ORIA_FYLLOU = `
  const T = await import('three');
  const rec = __v3.eswteriko.FL.get('1'), i = rec.feats.findIndex(f => f.gid === 'fyllo-1' || (Array.isArray(f.gid) && f.gid[0] === 'fyllo-1'));
  const o = [Infinity, -Infinity, Infinity, -Infinity], v = new T.Vector3();
  for (const m of rec.meshes) {
    const g = m.geometry, id = g.getAttribute('fid') || g.getAttribute('_feature_id_0'), pos = g.getAttribute('position');
    if (!id || !pos) continue;
    m.updateMatrixWorld(true);
    for (let k = 0; k < pos.count; k++) {
      if (Math.round(id.getX(k)) !== i) continue;
      v.fromBufferAttribute(pos, k).applyMatrix4(m.matrixWorld);
      o[0] = Math.min(o[0], v.x); o[1] = Math.max(o[1], v.x); o[2] = Math.min(o[2], v.z); o[3] = Math.max(o[3], v.z);
    }
  }
  return o;`;

test('ΦΥΛ-ΚΟΥΤΙΑ-01: φύλλο με μεντεσέδες μέσα στο πάχος (μορφή GLB, χωρίς fora) ανοίγει στη σελίδα και ξανακλείνει', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi({ fylla: true }), query: '?provoli=3d', allagi });
  try {
    await s.perimene(`window.__v3 && document.querySelector('#v3msg').hidden && __v3.eswteriko?.FL?.get('1')?.meshes?.length`);
    await s.trexe(`const [T, M] = await Promise.all([import('three'), import('./v3/fylla_ifc.js')]); window.__FYL = M.fyllaOrofon({ THREE: T, v3: __v3 });`);
    assert.ok(await s.trexe(`return __FYL.plithos();`) >= 1, 'το φύλλο βρέθηκε');
    assert.deepEqual(await s.trexe(`return __FYL.choris().filter(x => x.orofos === '1');`), [], 'κανένα φύλλο του ορόφου 1 στα choris');
    const kleisto = await s.trexe(ORIA_FYLLOU);
    assert.ok(kleisto[1] - kleisto[0] < 0.1, `κλειστό: πάχος κατά x ${kleisto[1] - kleisto[0]}`);
    const kinithikan = await s.trexe(`return __FYL.thesi(90);`);
    assert.ok(kinithikan.includes('fyllo-1'), `κινήθηκε το φύλλο: ${JSON.stringify(kinithikan)}`);
    const anoixto = await s.trexe(ORIA_FYLLOU);
    assert.ok(anoixto[1] - anoixto[0] > 0.5, `ανοιχτό 90°: το πλάτος του φύλλου πάει κατά x (${anoixto[1] - anoixto[0]})`);
    assert.ok(anoixto[3] - anoixto[2] < 0.1, `ανοιχτό 90°: κατά z μένει μόνο το πάχος (${anoixto[3] - anoixto[2]})`);
    await s.trexe(`__FYL.thesi(0);`);
    const ksana = await s.trexe(ORIA_FYLLOU);
    ksana.forEach((x, k) => assert.ok(Math.abs(x - kleisto[k]) < 1e-3, `ξανά κλειστό στη θέση του IFC (${k}: ${x} ≠ ${kleisto[k]})`));
  } finally { await s.kleise(); }
});
