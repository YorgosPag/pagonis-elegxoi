// ΜΕΛ-ΕΠΙΛ-01 (#497): κλικ σε έπιπλο των στρώσεων της μελέτης πάνω στον v3 → επιλέγεται το έπιπλο (και τονίζεται).
// ΜΕΛ-ΑΝΑΠΤ-01 (#493): το πλαίσιο του v3 κρύβεται / δείχνεται από το deixe(), ώστε τα Αναπτύγματα να μένουν μόνα τους.
// Πραγματικό three (το ίδιο του v3), ψεύτικος καμβάς και ψεύτικο DOM: χωρίς WebGL, χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../../public/v3/vendor/three/build/three.module.min.js';
import { deseEpilogiStroseon, einaiOrato, tonise, vresStoixeioStroseon, XROMA_TONISMOU } from '../../public/v3/epilogi_stroseon.js';
import { plaisioMeleti3d } from '../../public/v3/meleti3d_selida.js';

const RECT = { left: 0, top: 0, width: 200, height: 100 };

/** Ομάδα στρώσεων όπως της σελίδας: κουτιά σε εκ. (z = −y), κλίμακα 1/100, με userData.i. */
function omadaStroseon() {
  const riza = new THREE.Group();
  const kouti = (i, x, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(100, 100, 100), new THREE.MeshLambertMaterial({ color: '#c8b49a' }));
    m.position.set(x, 50, z); m.userData.i = i; riza.add(m); return m;
  };
  const trapezi = kouti(7, 0, 0), karekla = kouti(8, 300, 0);
  riza.scale.setScalar(0.01);
  return { riza, trapezi, karekla };
}
/** Κάμερα από ψηλά, να κοιτά το (0, 0.5, 0) του κόσμου· το κουτί «7» είναι στο κέντρο του καμβά. */
function kamera() {
  const c = new THREE.PerspectiveCamera(50, RECT.width / RECT.height, 0.1, 100);
  c.position.set(0, 6, 0.01); c.lookAt(0, 0.5, 0); c.updateMatrixWorld(true);
  return c;
}
const apoEkso = (riza, camera) => { riza.updateMatrixWorld(true); return { THREE, camera, riza }; };

test('κλικ στο κέντρο του καμβά επιστρέφει το έπιπλο από κάτω (δείκτης πληροφορίας) · κλικ στο κενό τίποτα', () => {
  const { riza } = omadaStroseon(), camera = kamera();
  riza.updateMatrixWorld(true);
  const h = vresStoixeioStroseon({ THREE, camera, riza, clientX: 100, clientY: 50, rect: RECT });
  assert.equal(h?.i, 7);
  assert.equal(vresStoixeioStroseon({ THREE, camera, riza, clientX: 2, clientY: 2, rect: RECT }), null);
  assert.equal(vresStoixeioStroseon({ THREE, camera, riza: null, clientX: 100, clientY: 50, rect: RECT }), null);
});

test('κρυφό έπιπλο (φίλτρο στρώσης) ή κρυφός πρόγονος δεν επιλέγεται', () => {
  const { riza, trapezi } = omadaStroseon(), camera = kamera();
  trapezi.visible = false;
  riza.updateMatrixWorld(true);
  assert.equal(vresStoixeioStroseon({ THREE, camera, riza, clientX: 100, clientY: 50, rect: RECT }), null);
  trapezi.visible = true; riza.visible = false;
  assert.equal(einaiOrato(trapezi), false);
  assert.equal(vresStoixeioStroseon({ THREE, camera, riza, clientX: 100, clientY: 50, rect: RECT }), null);
});

test('τονισμός: το επιλεγμένο έπιπλο παίρνει emissive και επανέρχεται', () => {
  const { riza, trapezi, karekla } = omadaStroseon();
  const ksana = tonise(riza, 7);
  assert.equal(trapezi.material.emissive.getHex(), XROMA_TONISMOU);
  assert.equal(karekla.material.emissive.getHex(), 0);
  ksana();
  assert.equal(trapezi.material.emissive.getHex(), 0);
});

function psevtikosKamvas() {
  const akroates = new Map();
  return {
    addEventListener: (t, f, c) => akroates.set(t, [f, c]),
    removeEventListener: t => akroates.delete(t),
    getBoundingClientRect: () => RECT,
    akroates,
    steile: (t, e) => akroates.get(t)?.[0]({ isPrimary: true, button: 0, ...e }),
  };
}

test('δέσιμο: κλικ (όχι σύρσιμο) καλεί otan(i) και τονίζει· σύρσιμο, δεξί κουμπί ή ανενεργό δεν επιλέγουν', () => {
  const { riza, trapezi } = omadaStroseon(), camera = kamera(), cv = psevtikosKamvas(), epilogi = [];
  let anergi = false;
  const afairese = deseEpilogiStroseon(cv, { pare: () => apoEkso(riza, camera), otan: i => epilogi.push(i), anergi: () => anergi });
  assert.equal(cv.akroates.get('pointerup')[1], true, 'φάση σύλληψης: κανένας άλλος ακροατής του v3 δεν το κόβει');
  cv.steile('pointerdown', { clientX: 100, clientY: 50 }); cv.steile('pointerup', { clientX: 102, clientY: 51 });
  assert.deepEqual(epilogi, [7]);
  assert.equal(trapezi.material.emissive.getHex(), XROMA_TONISMOU);
  cv.steile('pointerdown', { clientX: 100, clientY: 50 }); cv.steile('pointerup', { clientX: 150, clientY: 50 });
  cv.steile('pointerdown', { clientX: 100, clientY: 50, button: 2 }); cv.steile('pointerup', { clientX: 100, clientY: 50, button: 2 });
  anergi = true;
  cv.steile('pointerdown', { clientX: 100, clientY: 50 }); cv.steile('pointerup', { clientX: 100, clientY: 50 });
  assert.deepEqual(epilogi, [7], 'ούτε σύρσιμο, ούτε δεξί κουμπί, ούτε ανενεργό');
  afairese();
  assert.equal(cv.akroates.size, 0);
  assert.equal(trapezi.material.emissive.getHex(), 0, 'η αφαίρεση επαναφέρει τον τονισμό');
});

function psevtikoDoc() {
  const ftiaxe = tag => ({ tag, children: [], hidden: false, style: {}, attrs: {}, textContent: '', dataset: {},
    append(...x) { this.children.push(...x); }, setAttribute(k, v) { this.attrs[k] = v; } });
  return { createElement: ftiaxe };
}

test('πλαίσιο: ο v3 με τις στρώσεις της μελέτης δίνει στη σελίδα επιλογή επίπλου (otanEpilogi), και deixe(false) κρύβει το πλαίσιο (#493)', async () => {
  const { riza } = omadaStroseon(), camera = kamera(), cv = psevtikosKamvas(), epilogi = [];
  const doc = psevtikoDoc(), goneas = doc.createElement('div');
  const v3 = { styl: s => s, tomi: {}, stroseis: { vale: () => () => {} },
    eswteriko: { camera, renderer: { domElement: cv } } };
  const p = plaisioMeleti3d(doc, { goneas, kwd: 'X', mnimi: null, meleti: { mono: 1 }, plaisio: { x0: 0, y0: 0, ana_metro: 100, stathmi: 0 },
    three: async () => THREE, stroseis: () => riza, otanEpilogi: i => epilogi.push(i),
    anoixe: async () => ({ ok: true, v3, xoroiFeats: [], euretirio: {} }) });
  await p.deixe(true);
  const pl = goneas.children[0];
  assert.equal(pl.hidden, false);
  cv.steile('pointerdown', { clientX: 100, clientY: 50 }); cv.steile('pointerup', { clientX: 100, clientY: 50 });
  assert.deepEqual(epilogi, [7]);
  p.deixe(false);
  assert.equal(pl.hidden, true, 'Αναπτύγματα: ο v3 κρύβεται');
  p.deixe(true);
  assert.equal(pl.hidden, false, 'ξανά 3D: ο v3 δείχνεται, χωρίς δεύτερο άνοιγμα');
});
