// ΟΨ-ΧΡΩΜ-01 στην αληθινή σελίδα (Chromium, φανταστικά δεδομένα): το χρώμα όψης φτάνει στα pixel από προεπιλογή και στη ρεαλιστική,
// σβήνει στα χρώματα ανά επίπεδο, και ο κανόνας του χρήστη πάει από πάνω. Δεδομένα από άλλο IFC: δεν μπαίνουν και η σελίδα το λέει.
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
const sha = x => createHash('sha256').update(x).digest('hex');
const LY = 'ΘΕΡΜΟΠΡΟΣΟΨΗ', GKRI = '#c8c8c8', GID = '1003CCCCCCCCCCCCCCCCCC', KOUTI = [2, 0.5, -4, 4, 1.5, -2], IFC = 'd'.repeat(64);

function vasi(montelo = [IFC], alla = {}) {
  const v = pseytikiVasi({ klasi: true }), kl = `montela/${PROEPILOGI}`, ix = JSON.parse(v[`${kl}/index`]);
  const ylika = [{ layer: LY, layer_rgb: GKRI, yliko_rgb: GKRI, tzami: false, kleisto: true }];
  const b = glb([{ n: 'ΟΨΗ_1', gid: GID, ly: LY, ifc: 'IfcCovering.CLADDING', y: 0, bb: KOUTI }], ylika);
  v[`${kl}/opsi`] = JSON.stringify({ sha: sha(b), b64: b.toString('base64') });
  ix.orofoi.push({ id: 'opsi', onoma: 'Όψη', stathmes: {}, bbox: KOUTI, trigwna: 12, sha256: sha(b) });
  ix.materials.push(...ylika); ix.layers[LY] = GKRI;
  ix.synoda = [{ paketo: 'opsi', me: ['1', '2'], epipeda: [LY] }];
  ix.pigi = { ...ix.pigi, ktiria: [{ sha256: IFC }] };
  const json = JSON.stringify({ sxima: 'xromata_opseon/1', montelo, xromata: [{ id: 'a', onoma: 'Α', xroma: '#00b040' }, { id: 'b', onoma: 'Β', xroma: '#e00000' }], orofoi: { opsi: { [GID]: 0 } }, ...alla });
  ix.xromata_opseon = { sha256: sha(json) };
  v[`${kl}/xromata_opseon`] = JSON.stringify({ sha: sha(json), json });
  v[`${kl}/index`] = JSON.stringify(ix);
  return v;
}

/** Το pixel σε ένα σημείο της σκηνής (από προεπιλογή το κέντρο του στοιχείου), με όλα τα άλλα σβηστά: ποιο κανάλι ξεχωρίζει (η σκίαση αλλάζει μόνο την ένταση). */
const xroma = async (s, simeio = [3, 1, -3]) => {
  const [r, g, b] = await s.trexe(`return new Promise(ok => { for (const x of __v3.eswteriko.FL.values()) x.group.visible = x.id === 'opsi';
    __v3.sxediase(); requestAnimationFrame(() => {
      const { renderer, camera } = __v3.eswteriko, gl = renderer.getContext(), p = new Uint8Array(4);
      camera.updateMatrixWorld();
      const v = camera.position.clone().set(${simeio.join(', ')}).project(camera);
      gl.readPixels(Math.round((v.x + 1) / 2 * gl.drawingBufferWidth), Math.round((v.y + 1) / 2 * gl.drawingBufferHeight), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p);
      ok([p[0], p[1], p[2]]); }); });`);
  return g > r + 40 && g > b + 20 ? 'prasino' : r > g + 40 && r > b + 40 ? 'kokkino' : `allo ${[r, g, b]}`;
};
const anoixe = async v => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: v, query: '?provoli=3d', allagi });
  await s.perimene(`window.__v3 && __v3.stoixeia('2')?.length > 1 && __v3.stoixeia('opsi')?.length === 1 && __v3.eswteriko.FL.get('opsi')?.meshes.length === 1`);
  return s;
};

test('χρώμα όψης στα pixel: προεπιλογή και ρεαλιστική, όχι ανά επίπεδο, και ο κανόνας από πάνω', EPILOGES, async () => {
  const s = await anoixe(vasi());
  try {
    assert.equal(await s.trexe(`return __v3.xromataOpseon.etoimo;`), true);
    await s.trexe(`return __v3.omalaEtoima();`);
    assert.equal(await xroma(s), 'prasino', 'προεπιλογή');
    await s.trexe(`__v3.emfanisi('realistiki'); return true;`);
    assert.equal(await xroma(s), 'prasino', 'ρεαλιστική');
    await s.trexe(`__v3.emfanisi('skiasi'); __v3.xromatismos('layer'); return true;`);
    assert.match(await xroma(s), /^allo/, 'χρώματα ανά επίπεδο');
    await s.trexe(`__v3.xromatismos('yliko'); __v3.kanones.vale({ onoma: 'Κ', kanones: [{ etiketa: 'Κ', synthikes: [{ idiotita: 'onoma', telestis: 'isa', timi: 'ΟΨΗ_1' }], xroma: '#e00000' }] }); return true;`);
    assert.equal(await xroma(s), 'kokkino', 'κανόνας του χρήστη');
    await s.trexe(`__v3.kanones.katharise(); return true;`);
    assert.equal(await xroma(s), 'prasino', 'ο κανόνας έφυγε');
    assert.deepEqual(s.konsola.filter(x => !/GPU stall|GL Driver|GPU-process/i.test(x)), [], 'κανένα σφάλμα shader');
  } finally { await s.kleise(); }
});

test('ζώνη σε μέρος όψης: μόνο στο ύψος της και μόνο στην όψη της, στην προεπιλογή και στη ρεαλιστική', EPILOGES, async () => {
  // νότια όψη (y = 2 στο IFC, z = −2 στη σκηνή), πάνω μισό
  const s = await anoixe(vasi([IFC], { zones: { opsi: { [GID]: [{ xroma: 1, min: [1.9, 1.98, 1], max: [4.1, 2.6, 1.6], n: [0, -1, 0] }] } } }));
  try {
    assert.equal(await s.trexe(`return __v3.xromataOpseon.etoimo;`), true);
    await s.trexe(`return __v3.omalaEtoima();`);
    const k = await s.trexe(`return __v3.eswteriko.camera.position.toArray();`);
    assert.ok(k[2] > -2 && k[1] > 1.5, `η κάμερα βλέπει τη νότια όψη από ψηλά: ${k}`);
    const plai = k[0] > 4 ? 4 : k[0] < 2 ? 2 : null;
    for (const tropos of ['skiasi', 'realistiki']) {
      await s.trexe(`__v3.emfanisi('${tropos}'); return true;`);
      assert.equal(await xroma(s, [3, 1.25, -2]), 'kokkino', `${tropos}: μέσα στη ζώνη`);
      assert.equal(await xroma(s, [3, 0.75, -2]), 'prasino', `${tropos}: κάτω από τη ζώνη`);
      assert.equal(await xroma(s, [3, 1.5, -2.3]), 'prasino', `${tropos}: η πάνω όψη`);
      if (plai !== null) assert.equal(await xroma(s, [plai, 1.25, -2.3]), 'prasino', `${tropos}: η πλαϊνή όψη`);
    }
    assert.deepEqual(s.konsola.filter(x => !/GPU stall|GL Driver|GPU-process/i.test(x)), [], 'κανένα σφάλμα shader');
  } finally { await s.kleise(); }
});

test('χρώματα από άλλο IFC: το 3D μένει όπως ήταν και η σελίδα το λέει', EPILOGES, async () => {
  const s = await anoixe(vasi(['e'.repeat(64)]));
  try {
    assert.equal(await s.trexe(`return __v3.xromataOpseon.etoimo;`), false);
    assert.equal(await s.trexe(`return __v3.xromataOpseon.katastasi().sfalma;`), 'alloMontelo');
    assert.ok(s.konsola.some(x => x.includes('άλλο IFC')), 'γράφεται και στην κονσόλα');
    assert.match(await xroma(s), /^allo/);
  } finally { await s.kleise(); }
});
