// Ο υαλοπίνακας με τρία τζάμια στα εικονοστοιχεία της αληθινής σελίδας (Chromium, φτιαχτά δεδομένα): ίδιο χρώμα με το ένα σώμα σε κάθε
// προβολή και γωνία, αδιαφανής αποστάτης χωρίς τρεμόπαιγμα. Χωρίς το πλήθος στο υλικό σκουραίνει: ο έλεγχος πιάνει το πρόβλημα.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { PROEPILOGI } from '../../public/proepilogi.js';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { glb, pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 240_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
const sha = x => createHash('sha256').update(x).digest('hex');
const LY = 'ΚΟΥΦΩΜΑΤΑ', TZAMI = { layer: LY, layer_rgb: '#3c78c8', yliko: 'ΤΖΑΜΙ_Χ', yliko_rgb: '#88aacc', tzami: true, kleisto: false };
const APOSTATIS = { layer: LY, layer_rgb: '#3c78c8', yliko: 'ΚΟΥΦ_Χ', yliko_rgb: '#b8babd', tzami: false, kleisto: true };
const FONTO = { layer: LY, layer_rgb: '#c86432', yliko: 'ΤΟΙΧ_Χ', yliko_rgb: '#c86432', tzami: false, kleisto: true };
// Τζάμι 1 × 1 μ. στο z = 0, η έξω όψη στο +0,036. Κάτω, ύψος 6 εκ., ο αποστάτης· πίσω του ένα χρωματιστό φόντο
const bb = (z0, z1, y0 = 0, y1 = 1) => [20, y0, z0, 21, y1, z1];
const tzamia = y => [[0, 0.004], [0.016, 0.02], [0.032, 0.036]].map(z => ({ y, bb: bb(...z) }));
const apostates = [[0.004, 0.016], [0.02, 0.032]].map(z => ({ y: 1, bb: bb(...z, 0.05, 0.11) }));
const pisw = { n: 'ΦΟΝΤΟ', gid: 'fonto', y: 2, bb: [18, -2, -1, 23, 3, -0.9] };
const yalopinakas = (n, [proto, ...meri]) => ({ n, gid: n, ifc: 'IfcPlate', ...proto, meri });
const PAKETA = {
  ena: [[yalopinakas('ΤΖ_1', [{ y: 0, bb: bb(0, 0.036) }]), pisw], [TZAMI, APOSTATIS, FONTO]],
  tria: [[yalopinakas('ΤΖ_3', [...tzamia(0), ...apostates]), pisw], [{ ...TZAMI, fylla: 3 }, APOSTATIS, FONTO]],
  xoris: [[yalopinakas('ΤΖ_X', [...tzamia(0), ...apostates]), pisw], [TZAMI, APOSTATIS, FONTO]],
};

function vasi() {
  const v = pseytikiVasi({ klasi: true }), kl = `montela/${PROEPILOGI}`, ix = JSON.parse(v[`${kl}/index`]);
  ix.synoda = [];
  for (const [id, [stoixeia, ylika]] of Object.entries(PAKETA)) {
    const b = glb(stoixeia, ylika);
    v[`${kl}/${id}`] = JSON.stringify({ sha: sha(b), b64: b.toString('base64') });
    ix.orofoi.push({ id, onoma: id, stathmes: {}, bbox: [18, -2, -1, 23, 3, 0.036], trigwna: 36, sha256: sha(b) });
    ix.synoda.push({ paketo: id, me: ['1', '2'], epipeda: [LY] });
  }
  v[`${kl}/index`] = JSON.stringify(ix);
  return v;
}

/** Σχεδιάζει μόνο το πακέτο από μια δική του κάμερα και διαβάζει τα εικονοστοιχεία γύρω από ένα σημείο: μέσος όρος και διασπορά ανά κανάλι. */
const VOITHOI = `
  window.__kare = (paketo, apo, pros) => {
    const { FL, scene, camera, renderer } = __v3.eswteriko, c = camera.clone(), palia = [];
    scene.traverse(o => { if (o.isLineSegments && o.visible) { o.visible = false; palia.push(o); } });
    for (const x of FL.values()) x.group.visible = x.id === paketo;
    c.position.set(...apo); c.up.set(0, 1, 0); c.near = 0.05; c.far = 50; c.zoom = 1; c.clearViewOffset(); c.lookAt(...pros); c.updateProjectionMatrix(); c.updateMatrixWorld(true);
    renderer.setRenderTarget(null); renderer.render(scene, c);
    palia.forEach(o => { o.visible = true; });
    return c;
  };
  window.__sto = (paketo, apo, simeio, r = 3) => {
    const c = __kare(paketo, apo, simeio), gl = __v3.eswteriko.renderer.getContext(), n = 2 * r + 1, b = new Uint8Array(4 * n * n), v = c.position.clone().set(...simeio).project(c);
    gl.readPixels(Math.round((v.x + 1) / 2 * gl.drawingBufferWidth) - r, Math.round((v.y + 1) / 2 * gl.drawingBufferHeight) - r, n, n, gl.RGBA, gl.UNSIGNED_BYTE, b);
    return [0, 1, 2].map(k => { const t = b.filter((_, i) => i % 4 === k); return { mesos: t.reduce((s, x) => s + x) / t.length, evros: Math.max(...t) - Math.min(...t) }; });
  };`;
const GONIES = { eythia: [20.5, 0.6, 2], loxa: [22.2, 1.2, 1.6], poly_loxa: [23, 0.6, 0.9], apo_mesa: [20.5, 0.6, -0.8] };

test('τρία τζάμια = ένα τζάμι στα εικονοστοιχεία, σε κάθε προβολή και γωνία', EPILOGES, async t => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: vasi(), query: '?provoli=3d', allagi });
  try {
    await s.perimene(`window.__v3 && ['ena', 'tria', 'xoris'].every(p => __v3.eswteriko.FL.get(p)?.meshes.length)`);
    await s.trexe('__v3.apodosi.prosarmogi(false); return __v3.omalaEtoima();');
    await s.trexe(VOITHOI);
    assert.deepEqual(await s.trexe(`return ['ena', 'tria'].map(p => __v3.eswteriko.FL.get(p).feats.length);`), [2, 2], 'ένα στοιχείο ο υαλοπίνακας, και το φόντο');
    const sto = (p, apo, simeio) => s.trexe(`return __sto('${p}', ${JSON.stringify(apo)}, ${JSON.stringify(simeio)});`);
    const diafora = (a, b) => Math.max(...a.map((x, i) => Math.abs(x.mesos - b[i].mesos)));
    for (const tropos of ['skiasi', 'realistiki', 'xray']) {
      await s.trexe(`__v3.emfanisi('${tropos}'); return true;`);
      for (const [gonia, apo] of Object.entries(GONIES)) {
        const [ena, tria, xoris] = [await sto('ena', apo, [20.5, 0.6, 0.018]), await sto('tria', apo, [20.5, 0.6, 0.018]), await sto('xoris', apo, [20.5, 0.6, 0.018])];
        const m = x => x.map(k => Math.round(k.mesos)).join(',');
        t.diagnostic(`${tropos} ${gonia}: ένα ${m(ena)} · τρία ${m(tria)} · χωρίς πλήθος ${m(xoris)}`);
        assert.ok(diafora(ena, tria) <= 4, `${tropos} ${gonia}: ${m(ena)} / ${m(tria)}`);
        if (tropos === 'skiasi') assert.ok(diafora(ena, xoris) > 12, `χωρίς το πλήθος πρέπει να διαφέρει: ${m(ena)} / ${m(xoris)}`);
      }
    }
    // αποστάτης: φαίνεται αδιαφανής, και η όψη του μένει ομοιόμορφη όσο γυρίζει η κάμερα (καμία πάλη βάθους με το τζάμι που ακουμπά)
    for (const tropos of ['skiasi', 'realistiki']) {
      await s.trexe(`__v3.emfanisi('${tropos}'); return true;`);
      let evros = 0;
      for (let i = 0; i < 20; i++) {
        const w = -1.1 + i * 0.11, p = await sto('tria', [20.5 + Math.sin(w) * 1.2, 0.3, 0.036 + Math.cos(w) * 1.2], [20.5, 0.08, 0.032]);
        evros = Math.max(evros, ...p.map(k => k.evros));
      }
      const [a, b] = [await sto('tria', [20.5, 0.3, 1.2], [20.5, 0.08, 0.032]), await sto('ena', [20.5, 0.3, 1.2], [20.5, 0.08, 0.032])];
      t.diagnostic(`${tropos} αποστάτης: μέγιστο εύρος ${evros}, διαφορά από το σκέτο τζάμι ${diafora(a, b).toFixed(1)}`);
      assert.ok(diafora(a, b) > 12, 'ο αποστάτης ξεχωρίζει');
      assert.ok(evros <= 6, `τρεμόπαιγμα: εύρος ${evros}`);
    }
    // η ακτίνα του κλικ: τζάμι ή αποστάτης, πρώτο στοιχείο ο ίδιος υαλοπίνακας, και πίσω του μόνο το φόντο. Επιλεγμένος, χρωματίζεται ολόκληρος
    await s.trexe(`__v3.emfanisi('skiasi'); __kare('tria', [20.5, 0.6, 2], [20.5, 0.6, 0]); return true;`);
    const aktina = y => s.trexe(`const v = (...x) => __v3.eswteriko.camera.position.clone().set(...x);
      return [...new Set(__v3.eswteriko.aktina(null, v(20.5, ${y}, 2), v(0, 0, -1)).map(h => h.orofos + ':' + h.id))];`);
    for (const y of [0.6, 0.08]) assert.deepEqual(await aktina(y), ['tria:0', 'tria:1'], `ύψος ${y}`);
    const shmeia = [[20.5, 0.6, 0.032], [20.5, 0.08, 0.032]], dyo = () => Promise.all(shmeia.map(x => sto('tria', [20.5, 0.6, 1.5], x)));
    const prin = await dyo();
    await s.trexe(`await __v3.epilogi.stoixeio('tria', 0); return true;`);
    const meta = await dyo();
    prin.forEach((p, i) => assert.ok(diafora(p, meta[i]) > 8, `επιλογή, ${i ? 'αποστάτης' : 'τζάμι'}: ${diafora(p, meta[i])}`));
    // χρόνος ανά καρέ, με αναμονή της κάρτας (readPixels). Μόνο καταγραφή: στο CI σχεδιάζει ο επεξεργαστής, γι' αυτό λίγα καρέ, ένα ανά κλήση
    const ms = { ena: [], tria: [] };
    for (let i = 0; i < 5; i++) for (const p of ['ena', 'tria']) ms[p].push(await s.trexe(`const t0 = performance.now(); __sto('${p}', [20.5, 0.6, 2], [20.5, 0.6, 0], 0); return performance.now() - t0;`));
    const mesi = x => x.sort((a, b) => a - b)[2].toFixed(0);
    t.diagnostic(`διάμεσος καρέ με επεξεργαστή: ένα ${mesi(ms.ena)} ms · τρία ${mesi(ms.tria)} ms`);
    assert.deepEqual(s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k)), []);
  } finally { await s.kleise(); }
});
