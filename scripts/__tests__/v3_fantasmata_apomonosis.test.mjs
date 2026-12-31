// Απομόνωση με ημιδιάφανα: το υπόλοιπο κτίριο βάφεται μία φορά ανά σημείο της οθόνης, όσες στρώσεις κι αν έχει, και δεν κρύβει το
// απομονωμένο. Πρώτο πέρασμα μόνο βάθος, δεύτερο χρώμα, και τα δύο μετά από ό,τι φαίνεται κανονικά.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const THREE = await import('three');
const { emfanisi } = await import('../../public/v3/emfanisi.js');
const { Gegonota } = await import('../../public/v3/gegonota.js');
const { KatastasiStoixeion } = await import('../../public/v3/ylika.js');

function neo() {
  const plegma = (omalo, exeiKryfa) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial());
    Object.assign(o.userData, { omalo, exeiKryfa, vasiko: o.material });
    return o;
  };
  const r = { id: '1', kat: new KatastasiStoixeion(2), meshes: [plegma(false, true), plegma(true, true), plegma(false, false)], group: new THREE.Group() };
  const ctx = { r: {}, FL: new Map([['1', r]]), oratotita: { apomonosi: true }, ev: new Gegonota(), xorisAkmes: true, xromaEpilogis: { value: new THREE.Color() }, zitaSxediasi() {} };
  const e = emfanisi(ctx);
  e.prosorini('xray');
  return { e, r, ctx };
}
const tou = (r, o) => r.fantasmata.filter(m => m.userData.apo === o).sort((a, b) => a.renderOrder - b.renderOrder);

test('κάθε κρυμμένο πλέγμα: πρώτα μόνο βάθος, μετά χρώμα που δεν γράφει βάθος', () => {
  const { r } = neo();
  for (const o of r.meshes) {
    const [a, b] = tou(r, o);
    assert.deepEqual([a, b].map(m => [m.material.colorWrite, m.material.depthWrite, m.material.transparent]), [[false, true, true], [true, false, true]]);
    assert.ok(a.renderOrder < b.renderOrder && a.renderOrder > 2, 'μετά τις ακμές, τα τζάμια, τους χώρους και το γέμισμα της τομής');
    assert.equal(a.geometry, b.geometry);
    assert.equal(a.material.customProgramCacheKey(), b.material.customProgramCacheKey(), 'ίδιος shader, άρα ίδιο βάθος');
    assert.equal(a.material.flatShading, b.material.flatShading);
    assert.deepEqual([a.visible, b.visible], [o.userData.exeiKryfa, o.userData.exeiKryfa]);
  }
});

test('θέμα, ομαλή σκίαση και τέλος της απομόνωσης ισχύουν και στα δύο περάσματα', () => {
  const { e, r, ctx } = neo();
  e.thema({ fonto: '#ffffff', melani: '#000000', fantasma: '#123456' });
  assert.deepEqual([...new Set(r.fantasmata.map(m => m.material.color.getHexString()))], ['123456']);
  assert.deepEqual(tou(r, r.meshes[0]).map(m => m.material.flatShading), [true, true]);
  e.omalo(r, r.meshes[0]);
  const [a, b] = tou(r, r.meshes[0]);
  assert.deepEqual([a.material.flatShading, b.material.flatShading, a.material.colorWrite, b.material.colorWrite], [false, false, false, true]);
  ctx.oratotita.apomonosi = false; e.efarmogi();
  assert.ok(r.fantasmata.every(m => !m.visible));
});
