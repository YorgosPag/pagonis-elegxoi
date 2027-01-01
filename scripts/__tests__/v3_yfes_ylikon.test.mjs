// Υφή ανά υλικό του IFC: ποιο υλικό παίρνει υφή, η κατεύθυνση των γραμμών και τι μπαίνει στον shader. Χωρίς browser, φτιαχτά δεδομένα.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const THREE = await import('three');
const { KatastasiStoixeion, meKatastasi } = await import('../../public/v3/ylika.js');
const { YFES_YLIKON, meYfi, mikosAnaKoryfi, valeMikos, yfiYlikou } = await import('../../public/v3/yfes_ylikon.js');

test('η υφή έρχεται από το υλικό· ο πίνακας του έργου προσθέτει, αλλάζει ή σβήνει γραμμή', () => {
  for (const y of Object.keys(YFES_YLIKON)) assert.equal(yfiYlikou(y), 'inox', y);
  for (const y of [undefined, null, '', 'ΜΕΤ_ΚΑΓΚΕΛΑ', 'constructor', 'toString']) assert.equal(yfiYlikou(y), null, String(y));
  const p = { ΜΕΤ_ΔΟΚΙΜΗ: 'inox', ΜΕΤ_ΑΝΟΞΕΙΔΩΤΟ: null, ΜΕΤ_ΑΛΛΟ: 'άγνωστη υφή' };
  assert.deepEqual(['ΜΕΤ_ΔΟΚΙΜΗ', 'ΜΕΤ_ΑΝΟΞΕΙΔΩΤΟ', 'ΜΕΤ_ΑΛΛΟ', 'ΜΕΤ_ΑΛΟΥΜΙΝΙΟ_ΟΨΗ_INOX'].map(y => yfiYlikou(y, p)), ['inox', null, null, 'inox']);
});

/** Πλέγμα από κουτιά [πλάτος, ύψος, βάθος, x, στοιχείο], με «fid» όπως στον viewer. */
function kouti(l) {
  const thesi = [], fid = [], deiktes = [];
  for (const [w, h, d, x, f] of l) {
    const g = new THREE.BoxGeometry(w, h, d).translate(x, 0, 0), n = thesi.length / 3;
    thesi.push(...g.getAttribute('position').array); deiktes.push(...[...g.index.array].map(i => i + n));
    for (let i = 0; i < g.getAttribute('position').count; i++) fid.push(f);
  }
  return { thesi: new Float32Array(thesi), fid: new Int32Array(fid), deiktes };
}
const axonas = (m, i) => [0, 1, 2].map(k => Math.round(Math.abs(m[i * 3 + k]) * 1000) / 1000);

test('οι γραμμές πάνε κατά το μήκος κάθε κομματιού, και σε δύο κομμάτια του ίδιου στοιχείου', () => {
  const k = kouti([[3, 0.1, 0.05, 0, 0], [0.04, 1, 0.04, 5, 0], [0.05, 0.05, 2, 9, 1]]), m = mikosAnaKoryfi(k.thesi, k.fid, k.deiktes);
  assert.deepEqual([0, 24, 48].map(i => axonas(m, i)), [[1, 0, 0], [0, 1, 0], [0, 0, 1]]);
  for (let i = 0; i < 24; i++) assert.deepEqual(axonas(m, i), [1, 0, 0]);
  const kyvos = kouti([[1, 1, 1, 0, 0]]);
  assert.ok(mikosAnaKoryfi(kyvos.thesi, kyvos.fid, kyvos.deiktes).every(Number.isFinite), 'κύβος: καμία άκυρη τιμή');
});

test('το μήκος μετριέται στον κόσμο, με τον μετασχηματισμό του πλέγματος', () => {
  const k = kouti([[3, 0.1, 0.05, 0, 0]]), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(k.thesi, 3)); g.setAttribute('fid', new THREE.BufferAttribute(Float32Array.from(k.fid), 1)); g.setIndex(k.deiktes);
  const o = new THREE.Mesh(g); o.rotation.z = Math.PI / 2;
  valeMikos(o);
  assert.deepEqual(axonas(g.getAttribute('mikos').array, 0), [0, 1, 0]);
});

test('ο shader: κάθε σημείο αντικατάστασης υπάρχει, δικό του πρόγραμμα, και οι κανόνες μένουν από πάνω', () => {
  for (const [realistiki, tipos, lib] of [[false, 'MeshLambertMaterial', 'lambert'], [true, 'MeshStandardMaterial', 'physical']]) {
    const xroma = { value: new THREE.Color() }, ftiaxe = () => meKatastasi(new THREE[tipos](), new KatastasiStoixeion(1), xroma), aplo = ftiaxe(), m = meYfi(ftiaxe(), { value: 1 }, { realistiki });
    const sh = { uniforms: {}, vertexShader: THREE.ShaderLib[lib].vertexShader, fragmentShader: THREE.ShaderLib[lib].fragmentShader };
    m.onBeforeCompile(sh, {});
    assert.match(sh.vertexShader, /vYfi = vec3/); assert.match(sh.fragmentShader, /yfi \+=/);
    assert.match(sh.fragmentShader, realistiki ? /if \(!yfiNai\) metalnessFactor = 0\.0/ : /yfiOuranos/);
    assert.match(sh.fragmentShader, /yfiNai = [^;]*uXarti\.w < 0\.5 && v3kat\.a < 0\.002 && v3vasi <= 16/);
    assert.notEqual(m.customProgramCacheKey(), aplo.customProgramCacheKey());
  }
});
