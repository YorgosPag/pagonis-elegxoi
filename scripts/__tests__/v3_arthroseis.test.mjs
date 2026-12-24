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

test('ΚΙΝ-01 βήμα 3 (#513): ρολό (IfcShadingDevice ROLLERSHUTTER) από το PAGONIS_Arthrosi — 0 / 50 / 100 % τύλιγμα στο κουτί', () => {
  // Όπως το γράφει το pagonis-bim (glb-arthroseis, #338): JointType «ROLL», άξονας σε κόσμο, όρια IfcLengthMeasure σε μέτρα
  // (όχι μοίρες)· η γραμμή τυλίγματος είναι το κουτί του ρολού, ύψος 2 μ. πάνω από το κατώφλι (y = 0 → y = 2).
  const r = A.arthroseisStoixeiou({
    gid: 'GID-ROLO',
    arth: [{ JointType: 'ROLL', AxisLocation: [0, 2, 0], AxisDirection: [0, 1, 0], LowerLimit: 0, UpperLimit: 2 }],
  });
  assert.equal(r.choris, null);
  const a = r.arthroseis[0];
  assert.equal(a.typos, 'tyligma');
  assert.equal(a.gid, 'GID-ROLO');
  assert.deepEqual(a.oria, { kato: 0, pano: 2 }, 'το όριο μένει σε μέτρα (IfcLengthMeasure), δεν γίνεται rad όπως η περιστροφή');
  assertKonta(A.thesiSimeiou(a, 0, [0.3, 0, 0]), [0.3, 0, 0], '0 % = κλειστό, θέση IFC (ρολό κατεβασμένο)');
  assertKonta(A.thesiSimeiou(a, 0.5, [0.3, 0, 0]), [0.3, 1, 0], '50 % = μισό τυλιγμένο στο κουτί');
  assertKonta(A.thesiSimeiou(a, 1, [0.3, 0, 0]), [0.3, 2, 0], '100 % = πλήρως τυλιγμένο στο κουτί');
});

test('ΚΙΝ-01 βήμα 3 (#513): πατζούρι (SHUTTER) από το PAGONIS_Arthrosi — περιστροφή ή ολίσθηση, όχι τύλιγμα', () => {
  // Πατζούρι με μεντεσέδες (περιστροφή, μοίρες → rad) ή συρόμενο (ολίσθηση, μέτρα): το ίδιο γενικό μονοπάτι του #492/#513 βήμα 1.
  const peristrofi = A.arthroseisStoixeiou({
    gid: 'GID-PATZOURI-1',
    arth: [{ JointType: 'REVOLUTE', AxisLocation: [0, 0, 0], AxisDirection: [0, 1, 0], LowerLimit: 0, UpperLimit: 90 }],
  }).arthroseis[0];
  assert.equal(peristrofi.typos, 'peristrofi');
  assert.ok(Math.abs(peristrofi.oria.pano - Math.PI / 2) < 1e-12, 'οι μοίρες του πατζουριού γίνονται rad, όπως κάθε περιστροφή');
  const olisthisi = A.arthroseisStoixeiou({
    gid: 'GID-PATZOURI-2',
    arth: [{ JointType: 'PRISMATIC', AxisLocation: [0, 0, 0], AxisDirection: [1, 0, 0], LowerLimit: 0, UpperLimit: 0.6 }],
  }).arthroseis[0];
  assert.equal(olisthisi.typos, 'olisthisi');
  assert.deepEqual(olisthisi.oria, { kato: 0, pano: 0.6 }, 'το όριο ολίσθησης μένει σε μέτρα, όχι rad');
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

test('OperationType (#696): εκφυλισμένο πλαίσιο (x ∥ z) → αποτυχία με λόγο, όχι σιωπηλό +1', () => {
  const [r] = A.protypaApoOperationType('SINGLE_SWING_LEFT', { ...PLAISIO, x: [0, 1, 0] });
  assert.equal(r.ok, false);
  assert.equal(r.logos, A.LOGOS_XORIS_FORA_PLAISIOU);
  assert.equal(A.arthroseisStoixeiou({ gid: 'D', operationType: 'SINGLE_SWING_LEFT', plaisio: { ...PLAISIO, x: [0, 1, 0] } }).choris, A.LOGOS_XORIS_FORA_PLAISIOU);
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

// ─── ΦΥΛ-ΣΦΑΛΜΑ-01 (#550): η γεωμετρία ξαναφτιάχνεται μετά τη δημιουργία του ελεγκτή ───────────────────────────────────────
/** Όπως στο GLB: θέσεις Int16 normalized (KHR_mesh_quantization), fid ψευδώνυμο, πλέγμα κάτω από γονέα με μετατόπιση,
 *  περιστροφή και κλίμακα. Η κλίμακα του πλέγματος (≈ 11,5 στο αληθινό) φέρνει το [−1, 1] στα μέτρα. */
function plegmaGlb(bbs) {
  const S = 8, pos = [], fid = [];
  bbs.forEach((b, i) => { for (const x of [b[0], b[3]]) for (const y of [b[1], b[4]]) for (const z of [b[2], b[5]]) { pos.push(x / S, y / S, z / S); fid.push(i); } });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(Int16Array.from(pos, v => Math.round(v * 32767)), 3, true));
  const f = new THREE.BufferAttribute(Uint16Array.from(fid), 1);
  g.setAttribute('_feature_id_0', f); g.setAttribute('fid', f);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial()); m.scale.setScalar(S);
  const goneas = new THREE.Group(); goneas.position.set(-37.6, 1.4, 27.5); goneas.rotation.set(-Math.PI / 2, 0, 0.3); goneas.add(m);
  goneas.updateMatrixWorld(true);
  return m;
}
/** Ό,τι κάνει το omaliSkiasi (ylika.js) στη γεωμετρία: ΝΕΑ attributes με τις κορυφές σε άλλη σειρά και διπλές, νέοι κάθετοι. */
function xanaftiaxe(g) {
  const n = g.getAttribute('position').count, pigi = [];
  for (let i = n - 1; i >= 0; i--) pigi.push(i, i);   // ανάποδα και διπλά
  const nea = new Map();
  for (const [onoma, a] of Object.entries(g.attributes)) {
    if (!nea.has(a)) { const x = new a.array.constructor(pigi.length * a.itemSize); pigi.forEach((p, i) => { for (let k = 0; k < a.itemSize; k++) x[i * a.itemSize + k] = a.array[p * a.itemSize + k]; }); nea.set(a, new THREE.BufferAttribute(x, a.itemSize, a.normalized)); }
    g.setAttribute(onoma, nea.get(a));
  }
  g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from({ length: pigi.length * 3 }, (_, i) => (i % 3 === 0 ? 127 : 0)), 3, true));
}
const kosmosOla = mesh => { const p = mesh.geometry.getAttribute('position'), f = mesh.geometry.getAttribute('fid'), out = new Map();
  for (let i = 0; i < p.count; i++) { const id = Math.round(f.getX(i)), v = new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld);
    if (!out.has(id)) out.set(id, []); out.get(id).push([v.x, v.y, v.z]); }
  for (const l of out.values()) l.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  return out; };
const koutiTou = l => [0, 1, 2].flatMap(k => [Math.min(...l.map(p => p[k])), Math.max(...l.map(p => p[k]))]);

test('ΦΥΛ-ΣΦΑΛΜΑ-01: φύλλο σε μετατοπισμένο/περιστραμμένο γονέα, γεωμετρία που ξαναφτιάχνεται (ομαλή σκίαση) — μόνο το φύλλο γυρίζει γύρω από τον μεντεσέ, το κλείσιμο επαναφέρει', () => {
  // φύλλο, πλάκα, τοίχος, και φύλλο στην άκρη του κουτιού κβάντισης (±8 μ.) που ανοίγει ΕΞΩ από αυτό
  const mesh = plegmaGlb([[0, 0, 0, 0.8, 2.1, 0.04], [-3, 0, -2, 3, 0.2, 2], [1, 0, 0, 1.2, 2.5, 0.2], [6.2, 0, 7.9, 7, 2.1, 7.94]]);
  const arx = kosmosOla(mesh);
  const pano = new THREE.Vector3(0, 1, 0).transformDirection(mesh.matrixWorld);
  const fyllo = (index, x, z) => {   // μεντεσές στην ακμή (x, z) του φύλλου (τοπικά), κατακόρυφος άξονας κατά τον γονέα
    const menteses = new THREE.Vector3(x / 8, 0, z / 8).applyMatrix4(mesh.matrixWorld);
    return { index, menteses, arthrosi: kali(A.elegxosArthrosis({ gid: `F${index}`, typos: 'peristrofi', axonas: { simeio: menteses.toArray(), katefthynsi: pano.toArray() }, oria: { kato: 0, pano: Math.PI / 2 } })) };
  };
  const fylla = [fyllo(0, 0, 0), fyllo(3, 7, 7.9)];
  const e = A.elegktisKinisis({ THREE, meshes: [mesh], kinita: fylla });
  e.thesi(0);                         // όπως το angXtisimo: ο ελεγκτής φτιάχνεται πριν την ομαλή σκίαση
  xanaftiaxe(mesh.geometry);          // …και μετά, σε αδράνεια, η γεωμετρία ξαναφτιάχνεται
  const E = 2e-3;                     // ακρίβεια Int16 × κλίμακα
  const elegxe = (timi, minima) => {
    const twra = kosmosOla(mesh);
    for (const id of [1, 2]) assert.ok(konta(koutiTou(twra.get(id)), koutiTou(arx.get(id)), E), `${minima}: το στοιχείο ${id} δεν κινήθηκε`);
    for (const { index, menteses, arthrosi } of fylla) {
      const k = koutiTou(twra.get(index)), kAn = koutiTou(arx.get(index).map(p => A.thesiSimeiou(arthrosi, timi, p)));
      assert.ok(konta(k, kAn, E), `${minima}: φύλλο ${index}: άκαμπτη περιστροφή γύρω από τον μεντεσέ ${JSON.stringify(k)} ≠ ${JSON.stringify(kAn)}`);
      for (const q of twra.get(index)) assert.ok(new THREE.Vector3(...q).distanceTo(menteses) < 2.3, `${minima}: καμία κορυφή μακριά από τον μεντεσέ`);
    }
  };
  e.thesi(1); elegxe(1, 'ανοιχτό');
  assert.equal(arx.get(0).length * 2, kosmosOla(mesh).get(0).length, 'οι διπλές κορυφές κινούνται κι αυτές');
  const n = mesh.geometry.getAttribute('normal'), f = mesh.geometry.getAttribute('fid');
  for (let i = 0; i < n.count; i++) if (f.getX(i) === 0) { const v = new THREE.Vector3().fromBufferAttribute(n, i).transformDirection(mesh.matrixWorld);
    const w = new THREE.Vector3(1, 0, 0).transformDirection(mesh.matrixWorld).applyAxisAngle(pano, Math.PI / 2); assert.ok(v.distanceTo(w) < 0.02, 'οι κάθετοι του φύλλου γύρισαν μαζί του'); break; }
  e.thesi(0); elegxe(0, 'κλειστό');
  // Ξανά, με τη γεωμετρία να αλλάζει ΕΝΩ τα φύλλα είναι ανοιχτά
  e.thesi(0.5); xanaftiaxe(mesh.geometry);
  e.thesi(1); elegxe(1, 'ανοιχτό μετά από 2η αλλαγή');
  e.thesi(0); elegxe(0, 'κλειστό μετά από 2η αλλαγή');
  assert.ok(e.exeiPlegma(0) && e.exeiPlegma(3));
});
