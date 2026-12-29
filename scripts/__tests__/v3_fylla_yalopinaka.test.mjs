// Υαλοπίνακας με πολλά τζάμια: κάθε τζάμι παίρνει μέρος της αδιαφάνειας, όλα μαζί δείχνουν όσο το ένα. Φτιαχτά πλέγματα, χωρίς browser.
// Τα εικονοστοιχεία τα ελέγχει το selida_fylla_yalopinaka.test.mjs.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const THREE = await import('three');
const { adiafaneiaFyllou, fyllaYlikou, offsetFyllou } = await import('../../public/v3/fylla_yalopinaka.js');
const { offsetStrosis } = await import('../../public/v3/logiki.js');
const { ADIAFANEIA_TZAMIOU } = await import('../../public/v3/stathera_ylikou.js');
const { emfanisi } = await import('../../public/v3/emfanisi.js');
const { KatastasiStoixeion } = await import('../../public/v3/ylika.js');
const { skiniApomonosis } = await import('../../public/v3/parathyro_apomonosis.js');
const { elegktisKinisis } = await import('../../public/v3/arthroseis.js');
const { Gegonota } = await import('../../public/v3/gegonota.js');

const konta = (a, b, ti = '') => assert.ok(Math.abs(a - b) < 1e-9, `${ti} ${a} ≠ ${b}`);

test('n τζάμια στη σειρά κρύβουν όσο το ένα, και στις δύο όψεις τους', () => {
  for (const a of [0.08, 0.32, 0.35]) for (const n of [1, 2, 3, 4]) {
    konta((1 - adiafaneiaFyllou(a, n)) ** n, 1 - a, `${a} σε ${n}`);
    konta((1 - adiafaneiaFyllou(a, n)) ** (2 * n), (1 - a) ** 2, 'μπροστινή και πίσω όψη');
  }
  assert.equal(Math.round(adiafaneiaFyllou(0.32, 3) * 1000), 121);
  assert.equal(adiafaneiaFyllou(0.32), 0.32);
  assert.equal(adiafaneiaFyllou(0.32, undefined), 0.32, 'παλιό πλέγμα χωρίς πλήθος');
});

test('το πλήθος έρχεται από το υλικό του GLB· παλιό, άκυρο ή αδιαφανές υλικό = ένα', () => {
  assert.equal(fyllaYlikou({ tzami: true, fylla: 3 }), 3);
  for (const e of [undefined, {}, { tzami: true }, { tzami: true, fylla: 1 }, { tzami: true, fylla: 0 }, { tzami: true, fylla: 'x' }, { tzami: false, fylla: 3 }]) assert.equal(fyllaYlikou(e), 1);
});

test('το τζάμι μένει μπροστά από τον αποστάτη που ακουμπά· το μονό δεν αλλάζει', () => {
  const vasi = offsetStrosis('ΤΖΑΜΙ_Χ'), apostatis = offsetStrosis('ΚΟΥΦ_Χ');
  assert.equal(offsetFyllou(vasi, 1), vasi);
  const o = offsetFyllou(vasi, 3);
  assert.ok(o.polygonOffsetUnits <= apostatis.polygonOffsetUnits - 2 && o.polygonOffsetUnits > 0, 'και πίσω από τις ακμές');
  assert.deepEqual([o.polygonOffset, o.polygonOffsetFactor], [true, vasi.polygonOffsetFactor]);
});

/** Κουτιά [z0, z1] ενός στοιχείου (αριθμός fid) σε ένα πλέγμα με τα userData του πυρήνα. */
function plegma(fid, koutia, d) {
  const pos = [], ix = [];
  for (const [z0, z1] of koutia) {
    const g = new THREE.BoxGeometry(1, 1, z1 - z0).translate(0, 0, (z0 + z1) / 2), n = pos.length / 3;
    pos.push(...g.getAttribute('position').array); ix.push(...[...g.index.array].map(i => i + n));
  }
  const g = new THREE.BufferGeometry(), f = new THREE.Float32BufferAttribute(new Array(pos.length / 3).fill(fid), 1);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('_feature_id_0', f); g.setAttribute('fid', f); g.setIndex(ix);
  const vasiko = new THREE.MeshLambertMaterial({ transparent: d.tzami, side: THREE.DoubleSide });
  const m = new THREE.Mesh(g, vasiko);
  m.userData = { ly: 'ΚΟΥΦΩΜΑΤΑ', omalo: false, kleisto: !d.tzami, ids: [fid], vasiko, ...d };
  return m;
}
/** Στοιχείο 0: τριπλό τζάμι και δύο αποστάτες. Στοιχείο 1: παλιό κούφωμα με ένα σώμα. */
const yalopinakes = () => [
  plegma(0, [[0, 0.004], [0.016, 0.02], [0.032, 0.036]], { tzami: true, fylla: 3 }),
  plegma(0, [[0.004, 0.016], [0.02, 0.032]], { tzami: false, fylla: 1 }),
  plegma(1, [[0, 0.036]], { tzami: true }),
];

test('σκίαση, X-ray και στυλ: το τριπλό μοιράζει την αδιαφάνεια, ο αποστάτης μένει αδιαφανής, το παλιό όπως ήταν', () => {
  const meshes = yalopinakes(), rec = { id: '1', group: new THREE.Group(), meshes, feats: [{}, {}], kat: new KatastasiStoixeion(2) };
  rec.akmes = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial());
  const ctx = {
    THREE, ev: new Gegonota(), r: {}, FL: new Map([['1', rec]]), xena: new Map(), proSxediasi: [], anaFortosi: [], renderer: { clippingPlanes: [] },
    scene: new THREE.Scene(), camera: new THREE.OrthographicCamera(), canvas: { clientHeight: 600 }, xromaEpilogis: { value: new THREE.Color() },
    oratoi: () => ['1'], oratotita: { apomonosi: false }, zitaSxediasi() {}, xromata: () => ({}),
  };
  const e = emfanisi(ctx), alfa = () => meshes.map(m => m.material.opacity);
  const thelo = (a, apostatis) => alfa().forEach((x, i) => konta(x, [adiafaneiaFyllou(a, 3), apostatis, a][i], `πλέγμα ${i}`));
  ctx.emfanisi = e;
  e.efarmogi(); thelo(ADIAFANEIA_TZAMIOU, 1);
  assert.deepEqual(meshes.map(m => m.material.depthWrite), [false, true, false]);
  e.api('xray'); thelo(0.08, 0.16);
  ctx.styl = { tzami: { adiafaneia: 0.35 }, akmes: { xroma: '#000000', adiafaneia: 1 } };
  e.api('skiasi'); thelo(0.35, 1);
});

test('το παράθυρο απομόνωσης παίρνει ολόκληρο τον υαλοπίνακα, με την ίδια αδιαφάνεια', () => {
  const FL = new Map([['1', { id: '1', feats: [{ gid: 'Y' }, { gid: 'P' }], meshes: yalopinakes() }]]);
  const yl = id => skiniApomonosis(FL, [{ orofos: '1', id }], { akmes: false }).scene.children.filter(o => o.isMesh).map(o => o.material);
  const [tz, ap, ...alla] = yl(0);
  assert.equal(alla.length, 0);
  konta(tz.opacity, adiafaneiaFyllou(ADIAFANEIA_TZAMIOU, 3));
  assert.deepEqual([ap.opacity, ap.transparent], [1, false]);
  assert.ok(tz.polygonOffsetUnits < ap.polygonOffsetUnits);
  const [palio] = yl(1);
  assert.deepEqual([palio.opacity, palio.polygonOffsetUnits], [ADIAFANEIA_TZAMIOU, 1]);
});

test('το άνοιγμα φύλλου γυρίζει τζάμια και αποστάτη μαζί', () => {
  const meshes = yalopinakes().slice(0, 2);
  const arthrosi = { gid: 'F', typos: 'peristrofi', axonas: { simeio: [-0.5, 0, 0], katefthynsi: [0, 1, 0] }, oria: { kato: 0, pano: Math.PI / 2 } };
  elegktisKinisis({ THREE, meshes, kinita: [{ index: 0, arthrosi }] }).thesi(1);
  for (const m of meshes) {
    const p = m.geometry.getAttribute('position');
    assert.ok([...Array(p.count).keys()].every(i => Math.abs(p.getX(i) + 0.5) < 0.05), 'όλες οι κορυφές γύρισαν 90° γύρω από την άκρη');
  }
});
