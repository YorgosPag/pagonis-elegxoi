// Κλικ σε γραμμή καρτέλας της σελίδας μελέτης (public/meleti.html) → ποια στοιχεία τονίζονται στο 3D (v3). Τρέχει ο ίδιος
// ο κώδικας της σελίδας μαζί με το public/v3/fantasma_meletis.js και το πραγματικό three. Μόνο συνθετικά δεδομένα, με τη
// δομή των πραγματικών: οι τοίχοι ζουν μόνο στο IFC, τα έπιπλα μόνο στις στρώσεις της μελέτης.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../../public/v3/vendor/three/build/three.module.min.js';
import { fantasma3d, ADIAFANEIA_ALLON, LEITOURGIA_IFC } from '../../public/v3/fantasma_meletis.js';

const grammes = readFileSync(new URL('../../public/meleti.html', import.meta.url), 'utf8').split('\n');
/** Οι γραμμές της σελίδας από αυτήν που αρχίζει με `apo` ως πριν από αυτήν που αρχίζει με `eos` (ή μόνο η πρώτη). */
function kommati(apo, eos) {
  const a = grammes.findIndex(g => g.startsWith(apo));
  assert.ok(a >= 0, `γραμμή «${apo}»`);
  if (!eos) return grammes[a];
  const b = grammes.findIndex((g, n) => n > a && g.startsWith(eos));
  assert.ok(b > a, `γραμμή «${eos}»`);
  return grammes.slice(a, b).join('\n');
}
const KODIKAS = [
  kommati('const esc='), kommati('let CURI=null;const GEO={}').match(/const GEO=\{\};/)[0],
  kommati('const reg='), kommati('const NM=new Map()', 'const FND='),
  kommati('const gidsRefs='), kommati('const epilogiIfc='), kommati('const MHN_IFC='), kommati('const anoigmaIfc='), kommati('const anoigma3d='),
  kommati('const act3dV3='), kommati('function act3d(').split('if(g&&g.f){setMode(true)')[0] + '}',
  kommati('const GOS={}', 'const TABS={'), kommati('const TABS={', 'const bbOf='), kommati('const bbOf=', 'function isoPlan('),
  kommati('function goRow(', 'const tabs='),
].join('\n');

const orth = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const PLAISIO = { x0: 0, y0: 0, k: 100, stathmi: 0 };
/** Στοιχείο του IFC από κουτί σελίδας (εκ.). */
const feat = (gid, ifc, mat, [x0, y0, x1, y1], h0 = 0, h1 = 275) => ({ gid, ifc, mat, bb: [x0 / 100, h0 / 100, -y1 / 100, x1 / 100, h1 / 100, -y0 / 100] });

const YLIKA = {
  ΣΚΥΡΟΔΕΜΑ: 'Οπλισμένο σκυρόδεμα', ΟΡΘΟBLOCK: 'Εξωτερική τοιχοποιία 25', ΜΕΣΟΤΟΙΧΙΑ: 'Μεσοτοιχία 25',
  ΚΟΙΝΟΧΡΗΣΤΟ: 'Τοίχος 25 προς κλιμακοστάσιο', ΤΟΥΒΛΟ_10: 'Εσωτερικός τοίχος 10', ETICS: 'Θερμοπρόσοψη',
  ΣΤΗΘΑΙΟ: 'Στηθαίο / κιγκλίδωμα', ΕΣΩΤ_25: 'Εσωτερικός τοίχος 25',
};
/** «Προς απόφαση»: μία γραμμή ανά είδος εγγραφής → [είδος, κείμενο, GlobalId που τονίζονται, τίτλοι στρώσεων]· χωρίς τίποτα = μήνυμα. */
const APOFASH = [
  ['προέλευση δεδομένων', 'Παράγεται από το IFC (ERGO-A-M3.ifc, sha1 0a1b2c3d4e5f): καμία αλλαγή με το χέρι.', [], []],
  ['πόρτα χωρίς φορά', 'Λείπει: πόρτα ΠΟΡΤΑ_1: OperationType λείπει — πρόταση: η φορά από τον κανόνα', ['D-1'], []],
  ['δίφυλλη πόρτα, το κείμενο λέει το ένα φύλλο', 'Λείπει: πόρτα ΠΟΡΤΑ_2: OperationType λείπει', ['D-2'], []],
  ['έπιπλο', 'Θέση για ΤΡΑΠΕΖΙ_1', [], ['Ε01 — Τραπέζι']],
  ['εξώστης', 'εξώστης: πλακάκι', ['F-EXO', 'R-KAG'], []],
  ['δωμάτιο που λείπει', 'Λείπει: δωμάτιο ΧΟΛ: δεν υπάρχει στο IFC (η σελίδα το ζητά)', [], []],
  ['πλάκες έξω από τον κύριο εξώστη', 'Λείπει: εξώστης: πλάκες που δεν ακουμπούν στον κύριο εξώστη δεν μετρούν (1,2 τ.μ.)', [], []],
  ['οικοδομική γραμμή', 'Λείπει: οικοδομική γραμμή: δεν υπάρχει στο IFC (εκτός σχεδίου)', [], []],
  ['στοιχείο μελέτης που λείπει', 'Λείπει: στοιχεία μελέτης: λείπει Pagonis_MeletiAkinitou.Ekdosi (IfcSpace του ακινήτου)', [], []],
  ['κιγκλίδωμα που λείπει', 'Λείπει: κιγκλίδωμα εξώστη: δεν βρέθηκε IfcRailing', [], []],
  ['άλλος όροφος', 'Λείπει: επίπεδο σε όροφο 6: δεν σχεδιάζεται ακόμη', [], []],
];

/** Τοίχοι γύρω από όλο το διαμέρισμα: το κουτί κάθε υλικού περιέχει και τα έπιπλα. */
const TOIXOI = [
  ['ΣΚΥΡΟΔΕΜΑ', 'W-SK1', [0, 0, 25, 100]], ['ΣΚΥΡΟΔΕΜΑ', 'W-SK2', [975, 700, 1000, 800]],
  ['ΟΡΘΟBLOCK', 'W-OR1', [25, 0, 1000, 25]], ['ΟΡΘΟBLOCK', 'W-OR2', [0, 100, 25, 800]],
  ['ΜΕΣΟΤΟΙΧΙΑ', 'W-ME1', [25, 775, 975, 800]], ['ΚΟΙΝΟΧΡΗΣΤΟ', 'W-KO1', [975, 25, 1000, 700]],
  ['ΤΟΥΒΛΟ_10', 'W-T1', [500, 25, 510, 775]], ['ΤΟΥΒΛΟ_10', 'W-T2', [25, 400, 500, 410]], ['ΕΣΩΤ_25', 'W-E1', [510, 400, 975, 425]],
];
const ETICS = [0, -10, 1000, 0], STHTHAIO = [0, -160, 1000, -155], EXOSTIS = [0, -160, 1000, -10];

function dedomena() {
  return {
    mat: Object.fromEntries(Object.entries(YLIKA).map(([k, t]) => [k, { t, n: 'σημείωση', fc: '#fff' }])),
    walls: TOIXOI.map(([m, global_id, b]) => ({ m, global_id, p: orth(...b) })),
    etics: [ETICS], parapets: [STHTHAIO],
    rooms: [{ name: 'ΣΑΛΟΝΙ', area: 20, hk: '275', zwnh: 'κύρια', global_id: 'S-1', p: orth(25, 25, 500, 400) }],
    epipla: [{ n: 'ΤΡΑΠΕΖΙ_1', kwd: 'Ε01', perigrafh: 'Τραπέζι', p: orth(100, 100, 200, 200), y0: 0, y1: 75 }],
    zwnes: [], lintels: [],
    portes_syskeywn: [{ n: 'πόρτα ΨΥΓΕΙΟ', p: orth(300, 300, 360, 305) }],   // δεν είναι πόρτα του κτιρίου
    anoigmata: [{ n: 'ΠΟΡΤΑ_1', code: 'Π1', sec: orth(500, 100, 510, 190), hl: 220, global_id: 'D-1' },
      ...[1, 2].map(n => ({ n: `ΠΟΡΤΑ_2 φύλλο ${n}`, code: 'Π2', sec: orth(500, 200 + 60 * n, 510, 260 + 60 * n), hl: 220, global_id: 'D-2' }))],
    koufwmata: [['Π1', 'ΣΑΛΟΝΙ', 'Πόρτα', '90 × 220', '']],
    krisimes: [['Πέρασμα', 90, 80, 'κανονισμός', [200, 151, 500, 151]], ['Χωρίς θέση', 90, 80, 'κανονισμός', null]],
    apofash: APOFASH.map(a => a[1]),
  };
}
function stoixeiaIfc() {
  return [
    ...TOIXOI.map(([, gid, b]) => feat(gid, 'IfcWall', 'ΥΛΙΚΟ_ΤΟΙΧΟΥ', b)),
    feat('C-ETICS', 'IfcCovering.CLADDING', 'ETICS_EPS_10', ETICS),
    feat('C-ALOUM', 'IfcCovering.CLADDING', 'ΜΕΤ_ΑΛΟΥΜΙΝΙΟ', [0, -12, 1000, 0]),   // επένδυση πάνω στη θερμοπρόσοψη, όχι ETICS
    feat('R-KAG', 'IfcRailing', 'ΓΥΑΛΙ', STHTHAIO, 0, 100),
    feat('R-YDR', 'IfcRailing', 'ΥΔΡΟΡΡΟΗ', [0, -160, 10, -150]),
    feat('F-EXO', 'IfcSlab', 'ΣΚΥΡΟΔΕΜΑ', EXOSTIS, -20, 0),
    feat('F-OROF', 'IfcSlab', 'ΣΚΥΡΟΔΕΜΑ', [-900, -160, 2000, 1500], -20, 0),   // πλάκα όλου του ορόφου
    feat('D-1', 'IfcDoor', 'ΞΥΛΟ', [500, 100, 510, 190], 0, 220),
    feat('D-2', 'IfcDoor', 'ΞΥΛΟ', [500, 260, 510, 380], 0, 220),
  ];
}

/** Η σελίδα με το 3D ανοιχτό. patise(κλειδί) → {ifc: GlobalId που τονίζονται, stroseis: τίτλοι που τονίζονται, …}. */
function selida({ D = dedomena(), feats = stoixeiaIfc() } = {}) {
  let epilogi = [], leitourgia = 'skiasi';
  const minimata = [];
  const V3S = {
    trexonOrofos: '1', stoixeia: () => feats, minima: t => minimata.push(t), sxediase() {},
    emfanisi(t) { if (t !== undefined) leitourgia = t; return leitourgia; },
    kamera: { katastasi: () => null, orise() {} },
    epilogi: {
      vres: g => feats.flatMap((f, id) => (f.gid === g ? [{ orofos: '1', id }] : [])),
      polla: l => { epilogi = l; }, estiasi() {}, epilegmena: () => epilogi, katharise: () => { epilogi = []; },
    },
  };
  const omada = new THREE.Group(); omada.scale.setScalar(0.01);
  const V3P = {};
  const stoixeia = new Map();
  const document = { getElementById: id => stoixeia.get(id) ?? stoixeia.set(id, { hidden: true, textContent: '', setAttribute() {}, querySelectorAll: () => [], scrollIntoView() {} }).get(id) };
  const s = new Function('D', 'V3S', 'V3P', 'document', `
    const INFO=[],mode3=true,TDOCK=true,HASB=true,EXO_ALLOI=[],KATASKEVI=()=>false,EXO=${JSON.stringify(orth(...EXOSTIS))},EXO_EMB=15,STA='+3,00';
    const svg={querySelectorAll:()=>[]};const neo3=m=>!!m,naiV3=()=>true,setMode=()=>{},show=()=>{},unIso=()=>{};
    ${KODIKAS}
    return {INFO,reg,TABS,GOS,goRow};`)(D, V3S, V3P, document);
  const mesh = (titlos, l, [x0, y0, x1, y1], h) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, h, y1 - y0), new THREE.MeshLambertMaterial());
    m.position.set((x0 + x1) / 2, h / 2, -(y0 + y1) / 2); m.userData = { i: s.reg(titlos, []), l }; omada.add(m); return m;
  };
  const meroi = [
    mesh('Ε01 — Τραπέζι', 'epipla', [100, 100, 200, 200], 75), mesh('Ε02 — Κρεβάτι', 'epipla', [600, 500, 760, 700], 50),
    mesh('ΣΑΛΟΝΙ', 'dapeda', [25, 25, 500, 400], 1), mesh('Κρίσιμη απόσταση', 'krisimes', [200, 150, 500, 152], 1),
  ];
  omada.updateMatrixWorld(true);
  const f = fantasma3d({ THREE, v3: V3S, plaisio: PLAISIO, orofos: '1', omada, doc: null });
  V3P.fantasma = x => (x ? f.deixe(x) : f.katharise());
  for (const k of Object.keys(s.TABS)) s.TABS[k]();   // γεμίζει τις γραμμές όλων των καρτελών
  return {
    f, GOS: s.GOS,
    patise(k) {
      minimata.length = 0; s.goRow(k);
      const entona = meroi.filter(m => m.material.opacity === 1 && leitourgia === LEITOURGIA_IFC);
      return {
        ifc: epilogi.map(e => feats[e.id].gid).sort(), stroseis: entona.map(m => s.INFO[m.userData.i][0]), minimata: [...minimata], leitourgia,
        imidiafana: meroi.filter(m => m.material.opacity <= ADIAFANEIA_ALLON).length, hint: document.getElementById('hint').textContent,
      };
    },
    epilogi: () => epilogi, leitourgia: () => leitourgia,
  };
}

// υλικό → μόνο αυτά τα στοιχεία του IFC· κανένα έπιπλο, καμία πόρτα
const PINAKAS = [
  ['ΣΚΥΡΟΔΕΜΑ', ['W-SK1', 'W-SK2']], ['ΟΡΘΟBLOCK', ['W-OR1', 'W-OR2']], ['ΜΕΣΟΤΟΙΧΙΑ', ['W-ME1']], ['ΚΟΙΝΟΧΡΗΣΤΟ', ['W-KO1']],
  ['ΤΟΥΒΛΟ_10', ['W-T1', 'W-T2']], ['ETICS', ['C-ETICS']], ['ΣΤΗΘΑΙΟ', ['R-KAG']], ['ΕΣΩΤ_25', ['W-E1']],
];
for (const [yliko, gids] of PINAKAS) {
  test(`Υλικά, «${YLIKA[yliko]}»: τονίζονται μόνο τα δικά του στοιχεία, όλα τα έπιπλα ημιδιάφανα`, () => {
    const r = selida().patise('m:' + yliko);
    assert.deepEqual(r.ifc, gids);
    assert.deepEqual(r.stroseis, []);
    assert.equal(r.imidiafana, 4);
    assert.equal(r.leitourgia, LEITOURGIA_IFC);
    assert.deepEqual(r.minimata, []);
  });
  test(`Υλικά, «${YLIKA[yliko]}» χωρίς στοιχεία στο μοντέλο: μήνυμα, κανένας τονισμός`, () => {
    const s = selida({ feats: stoixeiaIfc().filter(f => !gids.includes(f.gid)) });
    const r = s.patise('m:' + yliko);
    assert.deepEqual([r.ifc, r.stroseis, r.imidiafana], [[], [], 0]);
    assert.deepEqual(r.minimata, [`«${YLIKA[yliko]}»: δεν βρέθηκε στο 3D`]);
  });
}

test('Υλικά, υλικό χωρίς κανέναν τοίχο στη μελέτη: μήνυμα', () => {
  const D = dedomena(); D.walls = D.walls.filter(w => w.m !== 'ΚΟΙΝΟΧΡΗΣΤΟ');
  const r = selida({ D }).patise('m:ΚΟΙΝΟΧΡΗΣΤΟ');
  assert.deepEqual([r.ifc, r.stroseis, r.minimata.length], [[], [], 1]);
});

test('Χώροι: τονίζεται ο χώρος, όχι τα έπιπλά του', () => {
  const r = selida().patise('r0');
  assert.deepEqual([r.stroseis, r.ifc, r.minimata], [['ΣΑΛΟΝΙ'], [], []]);
});
test('Χώροι, εξώστης: η πλάκα του και το κιγκλίδωμα, όχι η πλάκα του ορόφου ή η υδρορροή', () => {
  const r = selida().patise('rB');
  assert.deepEqual([r.ifc, r.stroseis], [['F-EXO', 'R-KAG'], []]);
});
test('Έπιπλα: το έπιπλο της γραμμής, όχι τα άλλα', () => {
  const s = selida();
  const k = Object.keys(s.GOS).find(x => s.GOS[x].t.includes('Τραπέζι'));
  assert.ok(k, 'γραμμή επίπλου');
  const r = s.patise(k);
  assert.deepEqual([r.stroseis, r.ifc, r.minimata], [['Ε01 — Τραπέζι'], [], []]);
});
test('Κρίσιμες αποστάσεις: η γραμμή της απόστασης, όχι τα έπιπλα δίπλα της· χωρίς θέση μήνυμα', () => {
  const s = selida();
  assert.deepEqual(s.patise('c0').stroseis, ['Κρίσιμη απόσταση']);
  const r = s.patise('c1');
  assert.deepEqual([r.stroseis, r.ifc, r.minimata.length], [[], [], 1]);
});
test('Κουφώματα: η πόρτα του IFC, όλα τα άλλα ημιδιάφανα', () => {
  const r = selida().patise('k:Π1');
  assert.deepEqual([r.ifc, r.stroseis, r.imidiafana, r.leitourgia], [['D-1'], [], 4, LEITOURGIA_IFC]);
});
for (const [n, [eidos, , gids, stroseis]] of APOFASH.entries()) {
  const tipota = !gids.length && !stroseis.length;
  test(`Προς απόφαση, ${eidos}: ${tipota ? 'κανένας τονισμός και μήνυμα' : 'μόνο το στοιχείο της'}`, () => {
    const s = selida(), r = s.patise('a' + n);
    assert.deepEqual([r.ifc, r.stroseis], [gids, stroseis]);
    assert.equal(r.minimata.length, tipota ? 1 : 0);
    if (tipota) assert.equal(r.imidiafana, 0);
  });
}

test('επαναφορά: φεύγει η επιλογή που έβαλε η γραμμή, όχι νεότερη του χρήστη', () => {
  const s = selida();
  s.patise('m:ETICS'); s.f.katharise();
  assert.deepEqual([s.epilogi(), s.leitourgia()], [[], 'skiasi']);
  const v = selida(); v.patise('m:ETICS');
  v.epilogi().splice(0, 1, { orofos: '1', id: 0 }); v.f.katharise();
  assert.deepEqual(v.epilogi(), [{ orofos: '1', id: 0 }]);
});
