// ΚΙΝ-01 (ADR-0014): ο κοινός μηχανισμός αρθρώσεων — περιστροφή, ολίσθηση, τύλιγμα, πηγές από το IFC, κίνηση πλεγμάτων.
// Συνθετικά δεδομένα (ADR-0007), πραγματικό three του vendor, χωρίς browser.
import './v3_three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';

const THREE = await import('three');
const A = await import('../../public/v3/arthroseis.js');

const konta = (a, b, e = 1e-6) => a.every((x, i) => Math.abs(x - b[i]) < e);
const assertKonta = (a, b, m) => assert.ok(konta(a, b), `${m || ''} ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
const kali = r => { assert.ok(r.ok, r.logos); return r.arthrosi; };

test('έλεγχος: κανονικοποιεί κατεύθυνση, όρια και τιμή· απορρίπτει ελλιπή', () => {
  const a = kali(A.elegxosArthrosis({ typos: 'olisthisi', axonas: { simeio: [0, 0, 0], katefthynsi: [0, 0, 5] }, oria: { kato: 0.8, pano: 0 }, timi: 7 }));
  assert.deepEqual(a.axonas.katefthynsi, [0, 0, 1]);
  assert.deepEqual(a.oria, { kato: 0, pano: 0.8 });
  assert.equal(a.timi, 1);
  assert.match(A.elegxosArthrosis({ typos: 'pidima' }).logos, /άγνωστος τύπος/);
  assert.match(A.elegxosArthrosis({ typos: 'peristrofi', axonas: { simeio: [0, 0, 0], katefthynsi: [0, 0, 0] }, oria: { kato: 0, pano: 1 } }).logos, /μηδενική/);
  assert.match(A.elegxosArthrosis({ typos: 'peristrofi', axonas: { simeio: [0, 0, 0], katefthynsi: [0, 1, 0] } }).logos, /όρια/);
  assert.match(A.elegxosArthrosis({ typos: 'olisthisi', axonas: { simeio: [0, 0, 0], katefthynsi: [1, 0, 0] }, oria: { kato: -1, pano: 0 } }).logos, /αρνητικό/);
});

test('μεταβλητή: 0 = κλειστό (η θέση του IFC), 1 = τέρμα ανοιχτό, και με αρνητικό όριο', () => {
  const a = kali(A.elegxosArthrosis({ typos: 'peristrofi', axonas: { simeio: [0, 0, 0], katefthynsi: [0, 1, 0] }, oria: { kato: -Math.PI / 2, pano: 0 } }));
  assert.equal(A.metavliti(a, 0), 0);
  assert.equal(A.metavliti(a, 1), -Math.PI / 2);
  assert.equal(A.metavliti(a, 0.5), -Math.PI / 4);
  assert.equal(A.metavliti(a, 9), -Math.PI / 2);
});

test('περιστροφή: σημείο και πίνακας 4×4 δίνουν το ίδιο (Rodrigues = THREE.Matrix4)', () => {
  const a = kali(A.elegxosArthrosis({ typos: 'peristrofi', axonas: { simeio: [1, 0, 2], katefthynsi: [0, 1, 0] }, oria: { kato: 0, pano: Math.PI / 2 } }));
  // Γύρω από τον Y (πάνω) κατά +90°: το (2,0,2) [x = +1 από τον άξονα] πάει στο (1,0,1) [z = −1]
  assertKonta(A.thesiSimeiou(a, 1, [2, 0, 2]), [1, 0, 1]);
  const M = new THREE.Matrix4().fromArray(A.pinakas(a, 0.37));
  const p = new THREE.Vector3(3, 0.4, -1).applyMatrix4(M);
  assertKonta([p.x, p.y, p.z], A.thesiSimeiou(a, 0.37, [3, 0.4, -1]));
  assert.equal(A.pinakas({ ...a, typos: 'tyligma' }, 1), null);
});

test('ολίσθηση: μετατόπιση κατά την κατεύθυνση, ανάλογα με την τιμή', () => {
  const a = kali(A.elegxosArthrosis({ typos: 'olisthisi', axonas: { simeio: [0, 0, 0], katefthynsi: [-1, 0, 0] }, oria: { kato: 0, pano: 0.8 } }));
  assertKonta(A.thesiSimeiou(a, 0.5, [1, 1, 1]), [0.6, 1, 1]);
  assertKonta(A.pinakas(a, 1).slice(12, 15), [-0.8, 0, 0]);
});

test('τύλιγμα (ρολό): τα φυλλαράκια ανεβαίνουν και σταματούν στη γραμμή του κουτιού', () => {
  // Κουτί στο ύψος 2· ρολό κατεβασμένο ως το 0. Άνοιγμα 50 % = ανεβαίνει 1 μ.
  const a = kali(A.elegxosArthrosis({ typos: 'tyligma', axonas: { simeio: [0, 2, 0], katefthynsi: [0, 1, 0] }, oria: { kato: 0, pano: 2 } }));
  assertKonta(A.thesiSimeiou(a, 0.5, [0.3, 0, 0]), [0.3, 1, 0]);
  assertKonta(A.thesiSimeiou(a, 0.5, [0.3, 1.6, 0]), [0.3, 2, 0], 'πάνω από το 1 → μέσα στο κουτί');
  assertKonta(A.thesiSimeiou(a, 1, [0.3, 0, 0]), [0.3, 2, 0]);
  assertKonta(A.thesiSimeiou(a, 0, [0.3, 0, 0]), [0.3, 0, 0], 'κλειστό = θέση IFC');
});

test('πηγή μεντεσέδων (#492): άξονας κάτω→πάνω μεντεσές, 90° προεπιλογή, φορά', () => {
  const a = kali(A.apoAxonaMentesedon({ p0: [0, 0.25, 1.8], p1: [0, 1.75, 1.8] }, { gid: 'GID-F' }));
  assert.equal(a.gid, 'GID-F'); assert.equal(a.pigi, 'mentesedes');
  assertKonta(a.axonas.katefthynsi, [0, 1, 0]);
  assert.equal(a.oria.pano, Math.PI / 2);
  assert.equal(kali(A.apoAxonaMentesedon({ p0: [0, 0, 0], p1: [0, 1, 0] }, { moires: 45, fora: -1 })).oria.kato, -Math.PI / 4);
  assert.equal(A.apoAxonaMentesedon({ p0: [0, 0, 0] }).ok, false);
});

test('πηγή Pset PAGONIS_Arthrosi (πεδίο arth της εξαγωγής): μοίρες → rad, τύποι URDF/USD', () => {
  const r = A.arthroseisStoixeiou({
    gid: ['GID-SYRTARI'],
    arth: [{ JointType: 'PRISMATIC', AxisLocation: [0, 0.5, 0], AxisDirection: [0, 0, -1], LowerLimit: 0, UpperLimit: 0.45 },
      { JointType: 'REVOLUTE', AxisLocation: [0, 0, 0], AxisDirection: [0, 1, 0], LowerLimit: 0, UpperLimit: 110, DefaultValue: 0.2 }],
  });
  assert.equal(r.choris, null);
  assert.deepEqual(r.arthroseis.map(a => a.typos), ['olisthisi', 'peristrofi']);
  assert.equal(r.arthroseis[0].gid, 'GID-SYRTARI');
  assert.ok(Math.abs(r.arthroseis[1].oria.pano - 110 * Math.PI / 180) < 1e-12);
  assert.equal(r.arthroseis[1].timi, 0.2);
  assert.match(A.arthroseisStoixeiou({ arth: [{ JointType: 'SCREW' }] }).choris, /άγνωστος τύπος/);
});

test('χωρίς πηγή στο IFC: τίποτα δεν μαντεύεται', () => {
  const r = A.arthroseisStoixeiou({ n: 'ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ', gid: 'X' });
  assert.deepEqual(r.arthroseis, []);
  assert.match(r.choris, /PAGONIS_Arthrosi|OperationType/);
});

// Πλαίσιο φύλλου: πλάτος κατά +X του κόσμου, φορά ανοίγματος −Z, πάνω +Y· κάτω-αριστερή γωνία στο (2,0,5), 0,9 × 2,1.
const PLAISIO = { arxi: [2, 0, 5], x: [1, 0, 0], y: [0, 0, -1], z: [0, 1, 0], platos: 0.9, ypsos: 2.1 };
const elefthero = [2.9, 1, 5];   // ελεύθερη (δεξιά) ακμή του φύλλου, κλειστό

test('OperationType πόρτας: SINGLE_SWING_LEFT → μεντεσέδες στο x = 0, ανοίγει προς τη φορά (+y τοπικό)', () => {
  const [r] = A.protypaApoOperationType('SINGLE_SWING_LEFT', PLAISIO, { gid: 'D1' });
  const a = kali(r);
  assertKonta(a.axonas.simeio, [2, 0, 5]);
  const anoixto = A.thesiSimeiou(a, 1, elefthero);
  assertKonta(anoixto, [2, 1, 5 - 0.9], 'η ελεύθερη ακμή πάει 0,9 μ. προς τη φορά ανοίγματος');
  // δεξιά: μεντεσέδες στο x = 1, η ελεύθερη ακμή (αριστερή) πάει επίσης προς +y τοπικό
  const d = kali(A.protypaApoOperationType('SINGLE_SWING_RIGHT', PLAISIO)[0]);
  assertKonta(d.axonas.simeio, [2.9, 0, 5]);
  assertKonta(A.thesiSimeiou(d, 1, [2, 1, 5]), [2.9, 1, 5 - 0.9]);
});

test('OperationType: δίφυλλη, συρόμενη, ρολό, ανοιγόμενο-ανακλινόμενο, σταθερό, άγνωστο', () => {
  assert.equal(A.protypaApoOperationType('DOUBLE_PANEL_SINGLE_SWING', PLAISIO).length, 2);
  const s = kali(A.protypaApoOperationType('SLIDING_TO_LEFT', PLAISIO)[0]);
  assert.equal(s.typos, 'olisthisi'); assertKonta(A.thesiSimeiou(s, 1, [2.5, 1, 5]), [1.6, 1, 5]);
  const rolo = kali(A.protypaApoOperationType('ROLLINGUP', PLAISIO)[0]);
  assert.equal(rolo.typos, 'tyligma'); assertKonta(A.thesiSimeiou(rolo, 0.5, [2.5, 0, 5]), [2.5, 1.05, 5]);
  const tt = A.protypaApoOperationType('TILTANDTURNRIGHTHAND', PLAISIO);
  assert.deepEqual(tt.map(r => kali(r).leitourgia), ['ANOIGMA', 'ANAKLISI']);
  const anakl = kali(A.protypaApoOperationType('TILTANDTURNRIGHTHAND', PLAISIO, { leitourgia: 'ANAKLISI' })[0]);
  const pano = A.thesiSimeiou(anakl, 1, [2.5, 2.1, 5]);
  assert.ok(pano[2] < 5 && pano[1] < 2.1, 'η ανάκλιση γέρνει την πάνω ακμή προς τη φορά ανοίγματος');
  assert.deepEqual(A.protypaApoOperationType('FIXEDCASEMENT', PLAISIO), []);
  assert.match(A.protypaApoOperationType('MAGIKO', PLAISIO)[0].logos, /άγνωστο/);
  assert.match(A.protypaApoOperationType('SIDEHUNGLEFTHAND', {})[0].logos, /πλαίσιο/);
  assert.equal(A.arthroseisStoixeiou({ gid: 'W', operationType: 'SIDEHUNGLEFTHAND', plaisio: PLAISIO }).arthroseis.length, 1);
});

/** Πλέγμα με ένα κουτί ανά feature (8 κορυφές), attribute fid, κόμβος μετατοπισμένος ώστε να δοκιμάζεται ο μετασχηματισμός. */
function plegma(bbs) {
  const pos = [], fid = [];
  bbs.forEach((b, i) => { for (const x of [b[0], b[3]]) for (const y of [b[1], b[4]]) for (const z of [b[2], b[5]]) { pos.push(x - 10, y, z + 3); fid.push(i); } });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('fid', new THREE.Float32BufferAttribute(fid, 1));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
  m.position.set(10, 0, -3); m.updateMatrixWorld(true);
  return m;
}
const kosmos = (mesh, index) => {
  const fa = mesh.geometry.getAttribute('fid'), p = mesh.geometry.getAttribute('position'), out = [];
  for (let i = 0; i < fa.count; i++) if (fa.getX(i) === index) { const v = new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld); out.push([v.x, v.y, v.z]); }
  return out;
};

test('ελεγκτής: κινεί μόνο τα κινητά features, επαναφέρει ακριβώς, χωρίς συσσώρευση σφάλματος', () => {
  const mesh = plegma([[0, 0, 0, 0.9, 2, 0.04], [5, 0, 0, 6, 1, 1]]);
  const arxika = [kosmos(mesh, 0), kosmos(mesh, 1)];
  const a = kali(A.elegxosArthrosis({ gid: 'GID-F', typos: 'peristrofi', axonas: { simeio: [0, 0, 0], katefthynsi: [0, 1, 0] }, oria: { kato: 0, pano: Math.PI / 2 } }));
  const e = A.elegktisKinisis({ THREE, meshes: [mesh], kinita: [{ index: 0, arthrosi: a }] });
  assert.ok(e.exeiPlegma(0) && !e.exeiPlegma(1));
  assert.deepEqual(e.thesi(1), [{ gid: 'GID-F', timi: 1 }]);
  const anoixto = kosmos(mesh, 0);
  assert.ok(anoixto.some(p => konta(p, [0, 0, -0.9], 1e-5)), 'η ακμή x = 0,9 πήγε στο z = −0,9');
  assert.deepEqual(kosmos(mesh, 1), arxika[1], 'το ακίνητο feature δεν άλλαξε');
  for (let i = 0; i < 50; i++) e.thesi(Math.random());
  e.thesi(0);
  kosmos(mesh, 0).forEach((p, i) => assertKonta(p, arxika[0][i], 'επαναφορά', 1e-5));
  assert.equal(e.timi('GID-F'), 0);
  assert.ok(mesh.geometry.boundingBox, 'ενημερώθηκε το κουτί για την επιλογή (raycast)');
});

test('ελεγκτής: φίλτρο ανά άρθρωση (π.χ. μόνο το κύριο φύλλο)', () => {
  const mesh = plegma([[0, 0, 0, 1, 1, 0.1], [2, 0, 0, 3, 1, 0.1]]);
  const ol = d => kali(A.elegxosArthrosis({ gid: `G${d}`, typos: 'olisthisi', axonas: { simeio: [0, 0, 0], katefthynsi: [1, 0, 0] }, oria: { kato: 0, pano: 1 } }));
  const e = A.elegktisKinisis({ THREE, meshes: [mesh], kinita: [{ index: 0, arthrosi: ol(0) }, { index: 1, arthrosi: ol(1) }] });
  assert.deepEqual(e.thesi(1, { filtro: k => k.arthrosi.gid === 'G1' }).map(k => k.gid), ['G1']);
  assert.equal(e.timi('G0'), 0); assert.equal(e.timi('G1'), 1);
});
