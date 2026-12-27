// ΟΜΑΔ-08 στην αληθινή σελίδα (Chromium, φανταστικά δεδομένα): επίπεδο δικτύου που το μοντέλο το γράφει σχεδόν άσπρο παίρνει το
// χρώμα του καταλόγου στο 3D, στη λίστα και στην κάρτα, και στα «Υλικά» φαίνεται πάνω στο χαρτί.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { PROEPILOGI } from '../../public/proepilogi.js';
import { ORIO_GRAFIKON, antithesi } from '../../public/v3/sxediasi.js';
import { XROMATA_DIKTYON } from '../../public/v3/xromata_diktyon.js';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { glb, pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
const HM = 'ΗΜ_ΙΣΧΥΡΑ_ΠΡΙΖΕΣ', ASPRO = '#f8f8f8';

function vasiMePrizes() {
  const vasi = pseytikiVasi({ klasi: true }), kl = `montela/${PROEPILOGI}`, ix = JSON.parse(vasi[`${kl}/index`]);
  const ylika = [{ layer: HM, layer_rgb: ASPRO, yliko_rgb: ASPRO, tzami: false, kleisto: true }];
  const b = glb([{ n: 'ΠΡΙΖΑ_1', gid: '1003BBBBBBBBBBBBBBBBBB', ly: HM, ifc: 'IfcOutlet.POWEROUTLET', y: 0, bb: [-4, 0.5, -9, 4, 0.6, -8.9] }], ylika);
  const sha = createHash('sha256').update(b).digest('hex');
  vasi[`${kl}/hm`] = JSON.stringify({ sha, b64: b.toString('base64') });
  ix.orofoi.push({ id: 'hm', onoma: 'Η/Μ', stathmes: {}, bbox: [-4, 0.5, -9, 4, 0.6, -8.9], trigwna: 12, sha256: sha });
  ix.materials.push(...ylika); ix.layers[HM] = ASPRO;
  ix.synoda = [{ paketo: 'hm', me: ['1', '2'], epipeda: [HM] }];
  vasi[`${kl}/index`] = JSON.stringify(ix);
  return vasi;
}

test('πρίζα που το μοντέλο τη γράφει άσπρη: ίδιο χρώμα σε 3D, λίστα και κάρτα, και ορατή στα «Υλικά»', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: vasiMePrizes(), query: '?provoli=3d', allagi });
  const hexRgb = `const hex = c => '#' + c.match(/\\d+/g).slice(0, 3).map(v => (+v).toString(16).padStart(2, '0')).join('');`;
  const plegma = () => s.trexe(`return '#' + __v3.eswteriko.FL.get('hm').meshes[0].userData.vasiko.color.getHexString();`);
  const deigma = e => s.trexe(`${hexRgb} return hex(getComputedStyle(document.querySelector(${JSON.stringify(e)})).backgroundColor);`);
  const XROMA = XROMATA_DIKTYON[HM];
  try {
    await s.perimene(`window.__v3 && __v3.stoixeia('2')?.length > 1 && document.querySelector('#v3layers [data-l3="${HM}"]')`);
    await s.klik(`#v3layers [data-l3="${HM}"]`);
    await s.perimene(`__v3.stoixeia('hm').length === 1 && __v3.eswteriko.FL.get('hm').meshes.length === 1`);
    assert.equal(await deigma(`#v3layers [data-l3="${HM}"] .sw`), XROMA, 'λίστα');
    await s.trexe(`__v3.xromatismos('layer'); return true;`);
    assert.equal(await plegma(), XROMA, '3D, «Επίπεδα»');
    await s.trexe(`__v3.xromatismos('yliko'); return true;`);
    const xarti = await s.trexe(`${hexRgb} const d = document.createElement('i'); d.style.color = 'var(--paper)'; document.body.append(d); const x = hex(getComputedStyle(d).color); d.remove(); return x;`);
    const yliko = await plegma();
    assert.ok(antithesi(yliko, xarti) >= ORIO_GRAFIKON, `3D, «Υλικά»: ${yliko} πάνω σε ${xarti}`);
    await s.trexe(`__v3.epilogi.polla([{ orofos: 'hm', id: 0 }], 'nea'); return true;`);
    await s.perimene(`document.querySelector('#info .sw')`);
    assert.equal(await deigma('#info .sw'), XROMA, 'κάρτα');
  } finally { await s.kleise(); }
});
