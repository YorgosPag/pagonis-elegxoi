// ΟΜΑΔ-08, ΟΜΑΔ-09 στην αληθινή σελίδα (Chromium, φανταστικά δεδομένα): επίπεδο δικτύου που το μοντέλο το γράφει σχεδόν άσπρο παίρνει το
// χρώμα του καταλόγου στο 3D («Επίπεδα» και «Υλικά», σκιασμένη και ρεαλιστική), στη λίστα, στην κάρτα και στο γέμισμα της τομής του.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { PROEPILOGI } from '../../public/proepilogi.js';
import { XROMATA_DIKTYON } from '../../public/v3/xromata_diktyon.js';
import { anoixeSelida, klasiko3D, vresChromium } from './selida_chromium.mjs';
import { glb, pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
const HM = 'ΗΜ_ΙΣΧΥΡΑ_ΠΡΙΖΕΣ', ASPRO = '#f8f8f8';
const KOUTI = [2, 0.5, -4, 4, 1.5, -2];   // φανταστικό, μεγάλο, σε ελεύθερο χώρο του 1ου: η τομή στο +1,00 το κόβει στη μέση

function vasiMePrizes() {
  const vasi = pseytikiVasi({ klasi: true }), kl = `montela/${PROEPILOGI}`, ix = JSON.parse(vasi[`${kl}/index`]);
  const ylika = [{ layer: HM, layer_rgb: ASPRO, yliko_rgb: ASPRO, tzami: false, kleisto: true }];
  const b = glb([{ n: 'ΠΡΙΖΑ_1', gid: '1003BBBBBBBBBBBBBBBBBB', ly: HM, ifc: 'IfcOutlet.POWEROUTLET', y: 0, bb: KOUTI }], ylika);
  const sha = createHash('sha256').update(b).digest('hex');
  vasi[`${kl}/hm`] = JSON.stringify({ sha, b64: b.toString('base64') });
  ix.orofoi.push({ id: 'hm', onoma: 'Η/Μ', stathmes: {}, bbox: KOUTI, trigwna: 12, sha256: sha });
  ix.materials.push(...ylika); ix.layers[HM] = ASPRO;
  ix.synoda = [{ paketo: 'hm', me: ['1', '2'], epipeda: [HM] }];
  vasi[`${kl}/index`] = JSON.stringify(ix);
  return vasi;
}

test('πρίζα που το μοντέλο τη γράφει άσπρη: ίδιο χρώμα σε 3D, λίστα, κάρτα και τομή, και στα «Υλικά»', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: vasiMePrizes(), query: '?provoli=3d', allagi });
  const hexRgb = `const hex = c => '#' + c.match(/\\d+/g).slice(0, 3).map(v => (+v).toString(16).padStart(2, '0')).join('');`;
  const plegma = () => s.trexe(`return '#' + __v3.eswteriko.FL.get('hm').meshes[0].userData.vasiko.color.getHexString();`);
  const deigma = e => s.trexe(`${hexRgb} return hex(getComputedStyle(document.querySelector(${JSON.stringify(e)})).backgroundColor);`);
  const XROMA = XROMATA_DIKTYON[HM];
  try {
    await s.perimene(`window.__v3 && __v3.stoixeia('2')?.length > 1 && document.querySelector('#v3layers [data-l3="${HM}"]')`);
    await s.klik(`#v3layers [data-l3="${HM}"]`);
    await s.perimene(`__v3.stoixeia('hm').length === 1 && __v3.eswteriko.FL.get('hm').meshes.length === 1`);
    assert.equal(await deigma(`#v3layers [data-l3="${HM}"] .k-ep-xr`), XROMA, 'λίστα');
    await s.trexe(`__v3.xromatismos('layer'); return true;`);
    assert.equal(await plegma(), XROMA, '3D, «Επίπεδα»');
    await s.trexe(`__v3.xromatismos('yliko'); return true;`);
    assert.equal(await plegma(), XROMA, '3D, «Υλικά», σκιασμένη');
    await s.trexe(`__v3.emfanisi('realistiki'); return true;`);
    assert.equal(await s.trexe(`const m = __v3.eswteriko.FL.get('hm').meshes[0].material; return m.type + ' #' + m.color.getHexString();`), `MeshStandardMaterial ${XROMA}`, '3D, «Υλικά», ρεαλιστική');
    await s.trexe(`__v3.emfanisi('skiasi'); return true;`);

    // τομή στο +1,00, από πάνω: το pixel στη μέση του κομμένου στοιχείου
    await klasiko3D(s);
    await s.trexe(`__v3.xromatismos('yliko'); __v3.tomi.orise({ orizontia: true, ypsos: null }); return __v3.omalaEtoima();`);
    await s.klik('#v3top'); await new Promise(r => setTimeout(r, 1500));
    const pixel = await s.trexe(`return new Promise(ok => { __v3.sxediase(); requestAnimationFrame(() => {   // ίδιο καρέ με τη σχεδίαση: ο καμβάς δεν έχει καθαριστεί
      const { renderer, camera } = __v3.eswteriko, gl = renderer.getContext(), b = new Uint8Array(4);
      camera.updateMatrixWorld();
      const v = camera.position.clone().set(3, 1, -3).project(camera);
      gl.readPixels(Math.round((v.x + 1) / 2 * gl.drawingBufferWidth), Math.round((v.y + 1) / 2 * gl.drawingBufferHeight), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b);
      ok([b[0], b[1], b[2]]); }); });`);
    const kanalia = [1, 3, 5].map(i => parseInt(XROMA.slice(i, i + 2), 16));
    assert.ok(pixel.every((v, i) => Math.abs(v - kanalia[i]) <= 2), `γέμισμα τομής: ${pixel} ≠ ${kanalia}`);
    await s.trexe(`__v3.epilogi.polla([{ orofos: 'hm', id: 0 }], 'nea'); return true;`);
    await s.perimene(`document.querySelector('#info .sw')`);
    assert.equal(await deigma('#info .sw'), XROMA, 'κάρτα');
    assert.deepEqual(s.konsola.filter(x => !/GPU stall|GL Driver|GPU-process/i.test(x)), [], 'κανένα σφάλμα shader');
  } finally { await s.kleise(); }
});
