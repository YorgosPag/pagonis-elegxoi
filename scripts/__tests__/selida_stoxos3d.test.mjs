// Σύνδεσμος προς το 3D στην αληθινή σελίδα (Chromium, φανταστικά δεδομένα): θέση μέσα στο στοιχείο με περίγραμμα, τομή που κάνει στην
// άκρη και γυρίζει (ADR-0029), και στοιχείο σε κλειστό επίπεδο που δεν έχει κατέβει ακόμη.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { PROEPILOGI } from '../../public/proepilogi.js';
import { ftiaxeSyndesmoStoixeiou } from '../../public/v3/syndesmos_stoixeiou.js';
import { meThesi3d } from '../../public/v3/thesi_syndesmou.js';
import { anoixeSelida, iremia3D, vresChromium } from './selida_chromium.mjs';
import { glb, pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
const KOLONA = '0Pgh2x0'.padEnd(22, 'Q'), SOLINAS = '1001'.padEnd(22, 'B'), HM = 'ΗΜ_ΥΔΡΕΥΣΗ_ΚΡΥΟ';
const lathi = s => s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k));
const query = (gid, thesi = null) => { const h = meThesi3d(ftiaxeSyndesmoStoixeiou(PROEPILOGI, [gid]), thesi); return h.slice(h.indexOf('?')); };
/** Κόβει κάποιο επίπεδο της κάρτας γραφικών την επιλογή; */
const KOVETAI = `(() => { const b = __v3.epilogi.kouti(); return b && __v3.eswteriko.renderer.clippingPlanes.some(p => [0, 3].some(x => [1, 4].some(y => [2, 5].some(z =>
  p.normal.x * b[x] + p.normal.y * b[y] + p.normal.z * b[z] + p.constant < -1e-6)))); })()`;

test('σύνδεσμος με θέση: απομόνωση, περίγραμμα στη θέση, τομή που δεν κόβει το στοιχείο και γυρίζει με το «Δείξε όλα»', EPILOGES, async () => {
  // κολόνα του 2ου ορόφου: x −1..1, y του IFC 4..6, z 3..6· η θέση είναι ένα «σκαλί» πάνω από την τομή του ορόφου (+1,00)
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi({ dedomena3d: true }), query: query(KOLONA, [-1, 4, 5, 1, 4.3, 5.2]), allagi });
  try {
    await s.perimene('window.__v3 && __v3.stoxos.simadi', 'το σημάδι στη θέση του συνδέσμου');
    const k = await s.trexe(`return { simadi: __v3.stoxos.simadi, kovetai: ${KOVETAI}, epilogi: __v3.epilogi.epilegmena().map(x => x.orofos) };`);
    assert.deepEqual(k.simadi.map(v => +v.toFixed(3)), [-1, 5, -4.3, 1, 5.2, -4]);
    assert.equal(k.kovetai, false);
    assert.deepEqual(k.epilogi, ['2']);
    await s.trexe('__v3.epilogi.deixeOla();');
    await s.perimene('!__v3.stoxos.simadi', 'σβήνει μαζί με την απομόνωση');
    assert.equal(await s.trexe('return __v3.tomi.katastasi().ypsos.sxetiko;'), 1, 'η τομή γύρισε στο ύψος του ορόφου');
    assert.deepEqual(lathi(s), []);
  } finally { await s.kleise(); }
});

test('σύνδεσμος ιδιοκτησίας: μένει μόνο αυτή, χωρίς επιλογή και χωρίς να κόβεται, και το «Δείξε όλα» τα φέρνει όλα', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi({ akinita: true }), query: `?ergo=${PROEPILOGI}&provoli=3d#akinito=K-QQ-1.01`, allagi });
  try {
    await s.perimene('window.__v3 && __v3.oratotita.katastasi().mono', 'η απομόνωση');
    const k = await s.trexe(`const kr = (f, id) => __v3.oratotita.komvos({ orofos: f, id }); return { orofoi: __v3.oratoiOrofoi(), diki: [0, 1, 2].map(i => kr('1', i)), alli: [0, 1, 2].map(i => kr('2', i)),
      epilegmena: __v3.epilogi.epilegmena().length, provoli: __v3.emfanisi() };`);
    assert.deepEqual(k, { orofoi: ['1', '2'], diki: ['true', 'true', 'true'], alli: ['false', 'false', 'false'], epilegmena: 0, provoli: 'xray' });
    await iremia3D(s);
    const kadro = await s.trexe(`const k = __v3.eswteriko.camera, m = k.projectionMatrix.clone().multiply(k.matrixWorldInverse), p = k.position.clone(), l = [];
      for (const f of [0, 1, 2].map(i => __v3.stoixeia('1')[i].bb)) for (const x of [f[0], f[3]]) for (const y of [f[1], f[4]]) for (const z of [f[2], f[5]]) { p.set(x, y, z).applyMatrix4(m); l.push(Math.abs(p.x), Math.abs(p.y)); }
      return Math.max(...l);`);
    assert.ok(kadro <= 1, `όλη η ιδιοκτησία μέσα στο κάδρο: ${kadro}`);
    await s.trexe('__v3.oratotita.vale({}, true);');
    assert.equal(await s.trexe(`return __v3.oratotita.komvos({ orofos: '2', id: 0 });`), 'true');
    assert.deepEqual(lathi(s), []);
  } finally { await s.kleise(); }
});

test('στοιχείο σε κλειστό επίπεδο που δεν έχει κατέβει: ο σύνδεσμος το κατεβάζει και το δείχνει', EPILOGES, async () => {
  const vasi = pseytikiVasi(), kl = `montela/${PROEPILOGI}`, ix = JSON.parse(vasi[`${kl}/index`]);
  const ylika = [{ layer: HM, layer_rgb: '#3070d0', yliko_rgb: '#3070d0', tzami: false, kleisto: true }];
  const b = glb([{ n: 'ΣΩΛΗΝΑΣ_1', gid: SOLINAS, y: 0, bb: [-4, 0.5, -9, 4, 0.6, -8.9] }], ylika), sha = createHash('sha256').update(b).digest('hex');
  vasi[`${kl}/hm`] = JSON.stringify({ sha, b64: b.toString('base64') });
  ix.orofoi.push({ id: 'hm', onoma: 'Η/Μ', stathmes: {}, bbox: [-4, 0.5, -9, 4, 0.6, -8.9], trigwna: 12, sha256: sha });
  ix.materials.push(...ylika);
  ix.synoda = [{ paketo: 'hm', me: ['1', '2'], epipeda: [HM] }];
  vasi[`${kl}/index`] = JSON.stringify(ix);
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, query: query(SOLINAS), allagi });
  try {
    await s.perimene(`window.__v3 && __v3.epilogi.epilegmena().some(x => x.orofos === 'hm')`, 'ο σωλήνας επιλεγμένος');
    await s.perimene(`__v3.oratoiOrofoi().includes('hm')`, 'το πακέτο του φαίνεται');
    assert.equal(await s.trexe(`return ${KOVETAI};`), false);
    assert.deepEqual(lathi(s), []);
  } finally { await s.kleise(); }
});
