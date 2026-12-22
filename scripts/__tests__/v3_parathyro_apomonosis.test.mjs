// 3D-ΑΠΟΜ-01 (#341): απομόνωση της επιλογής σε μικρό παράθυρο 3D — καθαρή λογική (σύνολο, κομμάτι γεωμετρίας, πλαισίωση,
// καρφίτσωμα, όρια παραθύρου) και η σκηνή από ήδη φορτωμένα πλέγματα (χωρίς WebGL, χωρίς DOM, χωρίς δίκτυο).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const THREE = await import('three');
const {
  omadopoiisi, kleidiaSynolou, idioSynolo, stoixeiaKomvou, apoGid, trigonaStoixeion, sympiesi, plaisiosi, enosiKoution,
  epomenoSynolo, periorismos, arxikiThesi, titlosApomonosis, kommatiPlegmatos, skiniApomonosis, apoKleidia, parathyroApomonosis,
  MEGETHOS_PROEPILOGIS, ELAXISTO, FOV_APOMONOSIS,
} = await import('../../public/v3/parathyro_apomonosis.js');

// σκάλα = σύνολο (gid S) με κεφαλή 0 και μέρη: σκαλοπάτια 1, 2 και κάγκελο (υπο-σύνολο K, κεφαλή 3, ράβδοι 4, 5)· 6 τοίχος μόνος
const FEATS = [
  { n: 'Σκάλα', gid: 'S' },
  { n: 'Σκαλί', gid: 'a1', goneas: 'S' },
  { n: 'Σκαλί', gid: 'a2', goneas: 'S' },
  { n: 'Κάγκελο', gid: 'K', goneas: 'S' },
  { n: 'Ράβδος', gid: 'r1', goneas: 'K' },
  { n: 'Ράβδος', gid: 'r2', goneas: 'K' },
  { n: 'Σκαλί', gid: ['w1', 'w2'] },   // ίδιο όνομα με τα σκαλιά: ΔΕΝ μετρά (Κ-099)
];

test('omadopoiisi / kleidiaSynolou / idioSynolo: μοναδικά, ταξινομημένα, χωρίς άκυρα', () => {
  const m = omadopoiisi([{ orofos: 1, id: 5 }, { orofos: '1', id: 2 }, { orofos: '1', id: 5 }, { orofos: '0', id: '3' }, { orofos: '1', id: -1 }, { orofos: '1', id: 1.5 }, null, { id: 2 }]);
  assert.deepEqual([...m], [['1', [2, 5]], ['0', [3]]]);
  assert.deepEqual([...omadopoiisi([{ orofos: '1', id: 9 }, { orofos: '1', id: 2 }], (o, id) => id < 5)], [['1', [2]]]);
  assert.deepEqual(kleidiaSynolou([{ orofos: '1', id: 5 }, { orofos: '0', id: 3 }]), ['0#3', '1#5']);
  assert.ok(idioSynolo([{ orofos: '1', id: 5 }, { orofos: '0', id: 3 }], [{ orofos: '0', id: 3 }, { orofos: 1, id: 5 }, { orofos: '1', id: 5 }]));
  assert.ok(!idioSynolo([{ orofos: '1', id: 5 }], [{ orofos: '2', id: 5 }]));
  assert.ok(idioSynolo([], []));
  assert.deepEqual(apoKleidia(['1#4', '0#12']), [{ orofos: '1', id: 4 }, { orofos: '0', id: 12 }]);
});

test('stoixeiaKomvou: σύνολο του δέντρου → κεφαλή και όλα τα μέρη σε κάθε βάθος· στοιχείο → μόνο αυτό', () => {
  assert.deepEqual(stoixeiaKomvou(FEATS, 2, 'S').map(x => x.id).sort(), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(stoixeiaKomvou(FEATS, 2, 'K').map(x => x.id).sort(), [3, 4, 5]);
  assert.deepEqual(stoixeiaKomvou(FEATS, 2, 4), [{ orofos: '2', id: 4 }]);
  assert.deepEqual(stoixeiaKomvou(FEATS, 2, 99), []);
  assert.deepEqual(stoixeiaKomvou(FEATS, 2, 'άγνωστο'), []);
  assert.deepEqual(stoixeiaKomvou(FEATS, 2, ''), []);
});

test('apoGid: GlobalId → στοιχεία με αυτό το gid (και σε λίστα gid) + όλα τα μέρη αν είναι σύνολο, σε όλους τους ορόφους· ποτέ από όνομα', () => {
  const orofoi = [{ id: '1', feats: FEATS }, { id: '2', feats: [{ gid: 'r1' }, { gid: 'x' }] }];
  assert.deepEqual(apoGid(orofoi, 'K'), [{ orofos: '1', id: 3 }, { orofos: '1', id: 4 }, { orofos: '1', id: 5 }]);
  assert.deepEqual(apoGid(orofoi, ['r1', 'w2']), [{ orofos: '1', id: 4 }, { orofos: '1', id: 6 }, { orofos: '2', id: 0 }]);
  assert.deepEqual(apoGid(orofoi, 'Σκαλί'), []);
  assert.deepEqual(apoGid(orofoi, ''), []);
  assert.deepEqual(apoGid(null, 'S'), []);
});

test('trigonaStoixeion: τρίγωνα των ids, με δείκτες και χωρίς', () => {
  //            κορυφές: 0 1 2 | 3 4 5 | 6 7 8
  const fid = Float32Array.from([0, 0, 0, 3, 3, 3, 7, 7, 7]);
  assert.deepEqual([...trigonaStoixeion(fid, null, [3])], [3, 4, 5]);
  assert.deepEqual([...trigonaStoixeion(fid, null, new Set([0, 7]))], [0, 1, 2, 6, 7, 8]);
  const index = Uint16Array.from([6, 7, 8, 0, 1, 2, 3, 4, 5, 6, 8, 7]);
  assert.deepEqual([...trigonaStoixeion(fid, index, [7])], [6, 7, 8, 6, 8, 7]);
  assert.deepEqual([...trigonaStoixeion(fid, index, [])], []);
  assert.deepEqual([...trigonaStoixeion(Float32Array.from([2.9999, 3.0001, 3]), null, [3])], [0, 1, 2], 'fid με θόρυβο float');
});

test('sympiesi: κάθε κορυφή μία φορά, νέοι δείκτες σε μικρό πίνακα', () => {
  const { pigi, index } = sympiesi(Uint32Array.from([6, 7, 8, 6, 8, 9]));
  assert.deepEqual(pigi, [6, 7, 8, 9]);
  assert.deepEqual([...index], [0, 1, 2, 0, 2, 3]);
});

test('plaisiosi: όλη η σφαίρα του κουτιού χωρά στο πεδίο (κάθετο και οριζόντιο), από την κατεύθυνση που δίνεται', () => {
  const kouti = [0, 0, 0, 2, 4, 2];
  for (const aspect of [0.5, 1, 1.2, 2]) {
    const p = plaisiosi(kouti, { aspect, kateythynsi: [0, 0, 5], perithorio: 1 });
    assert.deepEqual(p.stoxos, [1, 2, 1]);
    const r = Math.hypot(2, 4, 2) / 2, fv = (FOV_APOMONOSIS * Math.PI) / 360, fh = Math.atan(Math.tan(fv) * aspect);
    assert.ok(Math.abs(p.aktina - r) < 1e-12);
    assert.ok(r / p.apostasi <= Math.sin(fv) + 1e-9 && r / p.apostasi <= Math.sin(fh) + 1e-9, `aspect ${aspect}`);
    assert.ok(Math.abs(r / p.apostasi - Math.sin(Math.min(fv, fh))) < 1e-9, 'ακριβώς στο όριο χωρίς περιθώριο');
    assert.deepEqual(p.thesi.map(v => +v.toFixed(9)), [1, 2, +(1 + p.apostasi).toFixed(9)], 'κάμερα πάνω στην κατεύθυνση +z');
    assert.ok(p.near > 0 && p.near < p.apostasi - r && p.far > p.apostasi + r);
  }
  const iso = plaisiosi(kouti);
  assert.ok(iso.thesi[0] > 1 && iso.thesi[1] > 2 && iso.thesi[2] > 1, 'προεπιλογή: ισομετρική από πάνω');
  assert.deepEqual(plaisiosi(kouti, { kateythynsi: [0, 0, 0] }).thesi, iso.thesi, 'μηδενική κατεύθυνση → ισομετρική');
  assert.ok(plaisiosi([1, 1, 1, 1, 1, 1]).aktina >= 0.25, 'σημείο: ελάχιστη ακτίνα');
  assert.equal(plaisiosi(null), null);
  assert.equal(plaisiosi([0, 0, 0, -1, 1, 1]), null);
  assert.equal(plaisiosi([0, 0, 0, NaN, 1, 1]), null);
  assert.ok(plaisiosi(kouti, { perithorio: 1.1 }).apostasi > plaisiosi(kouti, { perithorio: 1 }).apostasi);
});

test('enosiKoution: ένωση, τα άκυρα αγνοούνται', () => {
  assert.deepEqual(enosiKoution([[0, 0, 0, 1, 1, 1], null, [2, -1, 0, 3, 0.5, 4], [0, 0]]), [0, -1, 0, 3, 1, 4]);
  assert.equal(enosiKoution([]), null);
});

test('epomenoSynolo (καρφίτσωμα): καρφωμένο κρατά· ξεκάρφωτο ακολουθεί, εκτός από άδεια ή ίδια επιλογή', () => {
  const A = [{ orofos: '1', id: 4 }], B = [{ orofos: 1, id: '7' }, { orofos: '2', id: 0 }];
  assert.deepEqual(epomenoSynolo({ karfitsomeno: true, trexon: A, epilogi: B }), { synolo: A, allaxe: false });
  assert.deepEqual(epomenoSynolo({ karfitsomeno: false, trexon: A, epilogi: B }), { synolo: [{ orofos: '1', id: 7 }, { orofos: '2', id: 0 }], allaxe: true });
  assert.deepEqual(epomenoSynolo({ karfitsomeno: false, trexon: A, epilogi: [] }), { synolo: A, allaxe: false }, 'άδεια επιλογή: μένει το τελευταίο');
  assert.equal(epomenoSynolo({ trexon: A, epilogi: [{ orofos: 1, id: 4 }] }).allaxe, false, 'ίδιο σύνολο: καμία ανακατασκευή');
  assert.equal(epomenoSynolo().allaxe, false);
});

test('periorismos / arxikiThesi: μέγεθος ανάμεσα σε ελάχιστο και οθόνη, η κεφαλίδα πάντα μέσα', () => {
  const W = 1000, H = 700;
  assert.deepEqual(periorismos({ x: 100, y: 50, w: 360, h: 300 }, { W, H }), { x: 100, y: 50, w: 360, h: 300 });
  assert.deepEqual(periorismos({ x: -50, y: -9, w: 10, h: 10 }, { W, H }), { x: 0, y: 0, w: ELAXISTO.w, h: ELAXISTO.h });
  assert.deepEqual(periorismos({ x: 990, y: 699, w: 360, h: 300 }, { W, H }), { x: 640, y: 672, w: 360, h: 300 });
  assert.deepEqual(periorismos({ x: 0, y: 0, w: 5000, h: 5000 }, { W, H }), { x: 0, y: 0, w: W, h: H });
  assert.deepEqual(periorismos({ x: 10.4, y: 10.6, w: 300.5, h: 200.2 }, { W: 100, H: 100 }), { x: 0, y: 11, w: ELAXISTO.w, h: ELAXISTO.h }, 'μικρή οθόνη: το ελάχιστο');
  assert.deepEqual(arxikiThesi({ left: 20, top: 30, width: 800, height: 600 }), { x: 20 + 800 - MEGETHOS_PROEPILOGIS.w - 12, y: 42, ...MEGETHOS_PROEPILOGIS });
  assert.equal(titlosApomonosis(1), 'Απομόνωση · 1 στοιχείο');
  assert.equal(titlosApomonosis(4), 'Απομόνωση · 4 στοιχεία');
});

// πλέγμα ορόφου όπως το φτιάχνει ο πυρήνας: ενωμένα στοιχεία, fid ανά κορυφή, matrixWorld (εδώ μετατόπιση +10 στο x)
function plegma(fids, { tzami = false, xroma = '#336699', index = true } = {}) {
  const g = new THREE.BufferGeometry(), P = [], F = [], I = [];
  fids.forEach((f, t) => { P.push(t, 0, 0, t + 1, 0, 0, t, 1, 0); F.push(f, f, f); I.push(t * 3, t * 3 + 1, t * 3 + 2); });
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.computeVertexNormals();
  g.setAttribute('_feature_id_0', new THREE.Float32BufferAttribute(F, 1));
  g.setAttribute('fid', g.getAttribute('_feature_id_0'));
  if (index) g.setIndex(I);
  const vasiko = new THREE.MeshLambertMaterial({ color: xroma });
  const m = new THREE.Mesh(g, vasiko);
  m.position.x = 10; m.updateMatrixWorld(true);
  m.userData = { tzami, ids: [...new Set(fids)], vasiko, orofos: '1' };
  return m;
}

test('kommatiPlegmatos: μόνο τα τρίγωνα των ids, σε συντεταγμένες κόσμου, νέα γεωμετρία· το αρχικό δεν αλλάζει', () => {
  const o = plegma([0, 3, 3, 7]);
  const prin = o.geometry.getAttribute('position').array.slice();
  const k = kommatiPlegmatos(o, new Set([3]));
  assert.equal(k.index.count, 6);
  assert.equal(k.getAttribute('position').count, 6);
  assert.deepEqual([...new Set(k.getAttribute('fid').array)], [3]);
  assert.deepEqual(k.boundingBox.min.toArray(), [11, 0, 0]);
  assert.deepEqual(k.boundingBox.max.toArray(), [13, 1, 0]);
  assert.ok(k.getAttribute('normal'));
  assert.deepEqual(o.geometry.getAttribute('position').array, prin);
  assert.notEqual(k.getAttribute('position').array, o.geometry.getAttribute('position').array);
  assert.equal(kommatiPlegmatos(o, new Set([99])), null);
  assert.equal(kommatiPlegmatos(plegma([5, 5], { index: false }), new Set([5])).index.count, 6, 'μη δεικτοδοτημένο');
});

test('skiniApomonosis: μόνο τα επιλεγμένα, με το χρώμα και τη διαφάνεια του κύριου 3D, κουτί για την πλαισίωση, αποδέσμευση', () => {
  const FL = new Map([
    ['1', { feats: FEATS, meshes: [plegma([0, 1, 6, 6]), plegma([4, 4], { tzami: true, xroma: '#9cc3dc' }), plegma([2])] }],
    ['2', { feats: [{}, {}], meshes: [plegma([0, 1])] }],
  ]);
  const s = skiniApomonosis(FL, [{ orofos: '1', id: 1 }, { orofos: '1', id: 4 }, { orofos: '1', id: 99 }, { orofos: '9', id: 0 }], { xromata: { melani: '#000000' } });
  assert.equal(s.plithos, 2, 'ό,τι δεν υπάρχει πετιέται');
  assert.equal(s.trigona, 3);
  const meli = s.scene.children.filter(c => c.isMesh);
  assert.equal(meli.length, 2, 'το τρίτο πλέγμα (μόνο το 2) δεν μπαίνει');
  assert.equal(meli[0].material.color.getHexString(), '336699');
  assert.equal(meli[1].material.transparent, true);
  assert.equal(meli[1].material.opacity, 0.32);
  assert.notEqual(meli[0].material, FL.get('1').meshes[0].userData.vasiko, 'δικό του υλικό');
  assert.equal(s.scene.children.filter(c => c.isLineSegments).length, 1, 'ακμές μόνο στο αδιαφανές');
  assert.deepEqual(s.kouti, [10, 0, 0, 12, 1, 0], 'ένωση: σκαλί (x 11–12) και ράβδος (x 10–12), σε συντεταγμένες κόσμου');
  let dispose = 0;
  for (const m of meli) { m.geometry.addEventListener('dispose', () => dispose++); m.material.addEventListener('dispose', () => dispose++); }
  s.apothesi();
  assert.equal(dispose, 4);
  assert.equal(s.scene.children.length, 0);
  const keni = skiniApomonosis(FL, []);
  assert.equal(keni.kouti, null);
  assert.equal(keni.plithos, 0);
  keni.apothesi();
});

test('το module δεν κατεβάζει τίποτα και δεν αγγίζει καθολικά της σελίδας: χωρίς document πετά καθαρό σφάλμα', () => {
  assert.throws(() => parathyroApomonosis({ eswteriko: {} }, {}), /document/);
});
