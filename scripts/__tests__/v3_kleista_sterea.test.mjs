// Στερεό που δεν κλείνει δεν μπαίνει στο stencil της τομής, και γεμίζει με πολύγωνα μόνο πάνω στο επίπεδο. Φτιαχτά κουτιά.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const THREE = await import('three');
const { denKleinoun, leipeiMiaPlevra } = await import('../../public/v3/kleista_sterea.js');
const { trigonaVroxon } = await import('../../public/v3/perigramma_tomis.js');
const { tomiEpipedou } = await import('../../public/v3/tomi_iso.js');
const { anoixtaStoixeia } = await import('../../public/v3/logiki.js');
const { gemisma } = await import('../../public/v3/gemisma.js');
const { KatastasiStoixeion } = await import('../../public/v3/ylika.js');

const KATO = 3, PANO = Object.freeze({ x: 0, y: -1, z: 0 });
/** Κουτί: xoris = όψεις που λείπουν, anapodes = όψεις με αντίθετη φορά (σειρά BoxGeometry: +x, −x, +y, −y, +z, −z). */
function kouti(a, b, c, { xoris = [], anapodes = [] } = {}) {
  const g = new THREE.BoxGeometry(a, b, c), ix = Array.from(g.index.array), d = [];
  for (let o = 0; o < 6; o++) {
    if (xoris.includes(o)) continue;
    for (let t = o * 6; t < o * 6 + 6; t += 3) d.push(ix[t], ...(anapodes.includes(o) ? [ix[t + 2], ix[t + 1]] : [ix[t + 1], ix[t + 2]]));
  }
  return { thesi: g.getAttribute('position').array, d, fid: new Float32Array(24) };
}
const den = k => denKleinoun(k.thesi, k.d, k.fid).size === 1;
const olesOi = [0, 1, 2, 3, 4, 5];

test('κλειστό: κάθε ακμή ισορροπεί, και όταν ολόκληρο το στερεό είναι ανάποδο', () => {
  assert.equal(den(kouti(4, 3, 2)), false);
  assert.equal(den(kouti(4, 3, 2, { anapodes: olesOi })), false);
});

test('δεν κλείνει: όψη που λείπει, μικρή τρύπα, μία όψη με αντίθετη φορά', () => {
  assert.ok(den(kouti(4, 3, 2, { xoris: [KATO] })));
  const mikri = kouti(4, 3, 2); mikri.d.splice(0, 3);
  assert.ok(den(mikri));
  assert.ok(den(kouti(4, 3, 2, { anapodes: [4] })));
  // απέναντι όψεις που λείπουν: το διανυσματικό εμβαδό είναι 0, άρα ο παλιός έλεγχος το έβγαζε κλειστό
  const solinas = kouti(4, 3, 2, { xoris: [2, 3] });
  assert.deepEqual(anoixtaStoixeia(solinas.thesi, solinas.d, solinas.fid, 0.001), []);
  assert.ok(den(solinas));
});

test('δύο στοιχεία στο ίδιο πλέγμα: ξεχωρίζουν· το −0 είναι 0', () => {
  const a = kouti(1, 1, 1), b = kouti(1, 1, 1, { xoris: [0] });
  const thesi = [...a.thesi, ...b.thesi], fid = [...a.fid, ...b.fid.map(() => 7)], d = [...a.d, ...b.d.map(i => i + 24)];
  assert.deepEqual([...denKleinoun(thesi, d, fid)], [7]);
  const t = [0, 0, 0, 1, 0, 0, 0, 1, 0, -0, 0, -0];
  assert.equal(denKleinoun(t, [0, 1, 2, 3, 2, 1], [1, 1, 1, 1]).size, 0);
});

test('πλάκα χωρίς κάτω όψη, κατακόρυφη τομή: γεμίζει όλο το πάχος, μόνο αν έχει όγκο', () => {
  const p = kouti(4, 0.2, 3, { xoris: [KATO] }), epipedo = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0.3);
  const t = tomiEpipedou(p.thesi, p.d, epipedo), tr = trigonaVroxon(t, epipedo.normal, true);
  assert.deepEqual(trigonaVroxon(t, epipedo.normal), []);
  let emvado = 0;
  for (let i = 0; i < tr.length; i += 9) {
    const [a, b, c] = [0, 3, 6].map(k => new THREE.Vector3(...tr.slice(i + k, i + k + 3)));
    emvado += b.sub(a).cross(c.sub(a)).length() / 2;
    for (const k of [0, 3, 6]) assert.ok(Math.abs(tr[i + k] - 0.3) < 1e-6);
  }
  assert.ok(Math.abs(emvado - 0.2 * 3) < 1e-6);
});

test('δεν ενώνονται: γωνία από φύλλα, δωμάτιο χωρίς τέταρτο τοίχο, λίγα σημεία, ευθεία που κόβει το σχήμα', () => {
  assert.equal(leipeiMiaPlevra([[0, 0, 0], [4, 0, 0], [4, 0, 4], [3.9, 0, 4]], PANO), false, 'λοξή ευθεία');
  assert.equal(leipeiMiaPlevra([[0, 0, 0], [4, 0, 0], [4, 0, 4], [0, 0, 4]], PANO), false, 'πολύ παχύ');
  assert.equal(leipeiMiaPlevra([[0, 0, 0], [4, 0, 0], [4, 0, 0.2]], PANO), false);
  assert.equal(leipeiMiaPlevra([[0, 0, 0], [1, 0, 0], [1, 0, 0.1], [-1, 0, 0.1], [-1, 0, 0.2], [0, 0, 0.2]], PANO), false, 'κόβει άλλη πλευρά');
  assert.equal(leipeiMiaPlevra([[0, 0, 0], [4, 0, 0], [4, 0, 0.2], [0, 0, 0.2]], PANO), true);
});

test('gemisma: στοιχείο με λάθος φορά σε μία όψη μένει έξω από το stencil· ό,τι βάφεται είναι πάνω στο επίπεδο', () => {
  const k = kouti(4, 3, 2, { anapodes: [4] }), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(k.thesi, 3)); geo.setAttribute('fid', new THREE.BufferAttribute(k.fid, 1)); geo.setIndex(k.d);
  const o = new THREE.Mesh(geo, new THREE.MeshLambertMaterial());
  o.userData = { kleisto: true, orofos: '0', ids: [0], vasiko: { userData: {} } }; o.updateMatrixWorld(true);
  const rec = { id: '0', group: new THREE.Group(), meshes: [o], kat: new KatastasiStoixeion(1), feats: [{ bb: [-2, -1.5, -1, 2, 1.5, 1] }] };
  const g = gemisma({ r: {}, xromaEpilogis: { value: new THREE.Color() }, camera: new THREE.OrthographicCamera(), emfanisi: { api: () => 'skiasi' } });
  g.vale(rec); g.kommena(rec, [new THREE.Plane(new THREE.Vector3(0, -1, 0), 0.4)]);
  assert.equal(rec.gemisma.ola, 0, 'κανένα τρίγωνο στο stencil');
  const y = rec.perigramma.ana[0].gemisma.geometry.getAttribute('position');
  assert.ok(y.count >= 6);
  for (let i = 0; i < y.count; i++) assert.ok(Math.abs(y.getY(i) - 0.4) < 1e-6);
  g.katastrofi();
});
