// public/v3/zones_ui.js: λίστα συγκρούσεων ζωνών λειτουργίας και ένδειξη στο 3D, με ψεύτικο DOM, ψεύτικο THREE και ψεύτικο v3.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './v3_three.mjs';

const {
  PROEPILOGES_ENDEIXIS, akritaOrofon, evrimataOrofon, grammesEndeixis, grammiOmadas, grammiZonis, omadesZonon, synopsiZonon, syndeseZones,
  trigonaOrofou, xromaToken,
} = await import('../../public/v3/zones_ui.js');
const { syndeseKiniseis } = await import('../../public/v3/kiniseis_ui.js');
const T3 = await import('three');

const PORTA_D = { n: 'ΠΟΡΤΑ_Δ', ifc: 'IfcDoor.DOOR', gid: 'GID-PD', bb: [3, 0, 0.1, 3.9, 2.1, 0.15],
  arth: [{ JointType: 'REVOLUTE', AxisLocation: [3, 0, 0.15], AxisDirection: [0, -1, 0], LowerLimit: 0, UpperLimit: 90 }] };
const TOIXOS_FOREAS = { n: 'ΤΟΙΧΟΣ_ΠΟΡΤΑΣ', ifc: 'IfcWall.STANDARD', gid: 'GID-TF', bb: [0, 0, 0, 6, 2.8, 0.2] };
const KATHETOS = { n: 'ΤΟΙΧΟΣ_ΚΑΘΕΤΟΣ', ifc: 'IfcWallStandardCase.STANDARD', gid: 'GID-TK', bb: [3.5, 0, 0.2, 3.6, 2.8, 2.5] };
const orofos = (id, feats) => ({ id, feats });

// ψεύτικο DOM: όσα χρειάζεται το module (createElement, append, after, querySelector, toggle)
const stoixeio = tag => {
  const el = {
    tag, hidden: false, open: false, textContent: '', paidia: [], akroates: {},
    append(...l) { el.paidia.push(...l); },
    replaceChildren(...l) { el.paidia = l; },
    after(x) { el.meta = x; },
    addEventListener(k, f) { el.akroates[k] = f; },
    querySelector: s => el.paidia.find(p => p.tag === s) ?? null,
  };
  return el;
};
const selida = ({ token = '' } = {}) => {
  const kinEpipla = stoixeio('div');
  const egg = {
    createElement: stoixeio,
    documentElement: {},
    defaultView: { getComputedStyle: () => ({ getPropertyValue: k => (k === '--bad' ? token : '') }) },
    querySelector: s => (s === '#kinEpipla' ? kinEpipla : s === '#zonesLeit' ? (kinEpipla.meta ?? null) : null),
  };
  return { egg, kinEpipla };
};
// ψεύτικο THREE: κρατά τα σημεία και τις ρυθμίσεις του υλικού
const THREE = {
  Vector3: class { constructor(...v) { this.v = v; } },
  BufferGeometry: class { setFromPoints(p) { this.p = p; return this; } dispose() { this.dispose_ = true; } },
  LineBasicMaterial: class { constructor(o) { Object.assign(this, o); } dispose() { this.dispose_ = true; } },
  LineSegments: class { constructor(g, m) { this.geometry = g; this.material = m; } },
};
const psevtikoV3 = FL => {
  const v3 = { klisis: [], vgalthikan: 0 };
  return Object.assign(v3, {
    eswteriko: { FL },
    stroseis: { vale: o => { v3.stroseis.lista = [...(v3.stroseis.lista || []), o]; return () => { v3.vgalthikan++; }; } },
    epilogi: { polla: (l, tropos, apo) => { v3.klisis.push(['polla', l, tropos, apo]); }, estiasi: () => { v3.klisis.push(['estiasi-epilogis']); return true; } },
    kamera: { estiasi: () => { v3.klisis.push(['estiasi']); } },
  });
};

test('evrimataOrofon: το εύρημα ζώνη × τοίχος ανά όροφο, με τη ζώνη του κινητού· χωρίς τον τοίχο κανένα', () => {
  const l = evrimataOrofon([orofos('Ο1', [PORTA_D, TOIXOS_FOREAS, KATHETOS]), orofos('Ο2', []), null]);
  assert.equal(l.length, 1);
  assert.equal(l[0].orofos, 'Ο1');
  assert.deepEqual([l[0].a, l[0].b], [0, 2]);
  assert.ok(l[0].zoni?.polygono?.length > 2);
  assert.match(grammiZonis(l[0]), /^Ο1 · ΣΥΓΚΡΟΥΣΗ ΖΩΝΗΣ: .*ΠΟΡΤΑ_Δ.*ΤΟΙΧΟΣ_ΚΑΘΕΤΟΣ/);
  // μετάλλαξη: χωρίς τον κάθετο τοίχο, κανένα εύρημα
  assert.deepEqual(evrimataOrofon([orofos('Ο1', [PORTA_D, TOIXOS_FOREAS])]), []);
});

test('evrimataOrofon: η μνήμη κρατά το αποτέλεσμα ανά όροφο (ίδια εγγραφή = ένας υπολογισμός)', () => {
  const mnimi = new WeakMap(), rec = orofos('Ο1', [PORTA_D, TOIXOS_FOREAS, KATHETOS]);
  evrimataOrofon([rec], { mnimi });
  const r = mnimi.get(rec);
  assert.ok(r);
  evrimataOrofon([rec], { mnimi });
  assert.equal(mnimi.get(rec), r);
});

test('synopsiZonon: ενικός / πληθυντικός', () => {
  assert.equal(synopsiZonon([{}]), 'Ζώνες λειτουργίας: 1 σύγκρουση');
  assert.equal(synopsiZonon([{}, {}]), 'Ζώνες λειτουργίας: 2 συγκρούσεις');
});

test('grammesEndeixis: κλειστό περίγραμμα κάτω (με ανύψωση) και πάνω· άκυρη ζώνη = τίποτα', () => {
  const zoni = { polygono: [[0, 0], [1, 0], [1, 1]], y: [0, 2] };
  const s = grammesEndeixis(zoni);
  assert.equal(s.length, 2 * 2 * 3);   // 2 ύψη × 3 πλευρές × 2 άκρα
  assert.deepEqual(s[0], [0, PROEPILOGES_ENDEIXIS.anypsosi, 0]);
  assert.deepEqual(s[5], [0, PROEPILOGES_ENDEIXIS.anypsosi, 0]);   // η τελευταία πλευρά κλείνει στην πρώτη κορυφή
  assert.deepEqual(s[6], [0, 2, 0]);
  assert.equal(grammesEndeixis(zoni, { anypsosi: 0.1 })[0][1], 0.1);
  assert.deepEqual(grammesEndeixis(null), []);
  assert.deepEqual(grammesEndeixis({ polygono: [[0, 0]], y: [0, 1] }), []);
});

test('xromaToken: από το token της σελίδας, αλλιώς το εφεδρικό', () => {
  assert.equal(xromaToken(selida({ token: ' #ff0000 ' }).egg), '#ff0000');
  assert.equal(xromaToken(selida().egg), PROEPILOGES_ENDEIXIS.efedriko);
  assert.equal(xromaToken(null, { efedriko: '#123456' }), '#123456');
});

test('syndeseZones: λίστα από κουμπιά· κλικ = επιλογή των δύο στοιχείων και εστίαση· ένδειξη μόνο με ανοιχτή λίστα', async () => {
  const { egg, kinEpipla } = selida({ token: '#abcdef' });
  const v3 = psevtikoV3(new Map([['Ο1', orofos('Ο1', [PORTA_D, TOIXOS_FOREAS, KATHETOS])]]));
  const enimerose = syndeseZones(THREE, v3, egg);
  const d = kinEpipla.meta;
  assert.equal(d.tag, 'details');
  assert.equal(d.id, 'zonesLeit');
  assert.equal(d.hidden, true);
  enimerose();
  assert.equal(d.hidden, false);
  assert.equal(d.querySelector('summary').textContent, 'Ζώνες λειτουργίας: 1 σύγκρουση');
  const li = d.querySelector('ul').paidia;
  assert.equal(li.length, 1);
  const b = li[0].paidia[0];
  assert.equal(b.tag, 'button');
  assert.equal(b.type, 'button');   // native κουμπί: Enter / Space από το πληκτρολόγιο
  assert.match(b.textContent, /ΠΟΡΤΑ_Δ/);
  assert.equal(v3.stroseis.lista, undefined);   // κλειστή λίστα: καμία ένδειξη
  await b.onclick();
  assert.deepEqual(v3.klisis, [['polla', [{ orofos: 'Ο1', id: 0 }, { orofos: 'Ο1', id: 2 }], 'nea', 'zones'], ['estiasi-epilogis']]);
  // άνοιγμα της λίστας: ένδειξη με το χρώμα του token, πάνω από τα άλλα
  d.open = true; d.akroates.toggle();
  assert.equal(v3.stroseis.lista.length, 1);
  const o = v3.stroseis.lista[0];
  assert.equal(o.material.color, '#abcdef');
  assert.equal(o.material.depthTest, false);
  assert.ok(o.geometry.p.length > 0);
  // κλείσιμο: η ένδειξη φεύγει και αποδεσμεύεται
  d.open = false; d.akroates.toggle();
  assert.equal(v3.vgalthikan, 1);
  assert.equal(o.geometry.dispose_, true);
  assert.equal(o.material.dispose_, true);
});

test('syndeseZones: χωρίς ευρήματα η λίστα κρύβεται· παράμετροι της ένδειξης', () => {
  const { egg, kinEpipla } = selida();
  const v3 = psevtikoV3(new Map([['Ο1', orofos('Ο1', [PORTA_D, TOIXOS_FOREAS, KATHETOS])]]));
  const enimerose = syndeseZones(THREE, v3, egg, { endeixi: { efedriko: '#010203', adiafaneia: 1 } });
  const d = kinEpipla.meta;
  d.open = true;
  enimerose();
  const o = v3.stroseis.lista[0];
  assert.equal(o.material.color, '#010203');
  assert.equal(o.material.transparent, false);
  v3.eswteriko.FL = new Map();   // ξεφόρτωσε ο όροφος
  enimerose();
  assert.equal(d.hidden, true);
  assert.equal(v3.vgalthikan, 1);
});

test('syndeseZones: χωρίς θέση στη σελίδα δεν κάνει τίποτα', () => {
  assert.equal(syndeseZones(THREE, psevtikoV3(new Map()), { querySelector: () => null, createElement: stoixeio })(), undefined);
  assert.equal(syndeseZones(THREE, psevtikoV3(new Map()), null)(), undefined);
});

test('syndeseKiniseis: δένει και τη λίστα ζωνών στην ίδια ενημέρωση του orofoi', async () => {
  const selidaKin = () => { const x = selida(); x.kinEpipla.querySelector = () => null; x.kinEpipla.querySelectorAll = () => []; return x; };
  const { egg, kinEpipla } = selidaKin();
  const ele = { pros() {}, stoxos: () => 0, metaXtisimo() {}, choris: () => [], plithos: () => 0 };
  const v3 = psevtikoV3(new Map([['Ο1', orofos('Ο1', [PORTA_D, TOIXOS_FOREAS, KATHETOS])]]));
  const { enimerose } = await syndeseKiniseis(THREE, v3, egg, {
    raf: () => {}, meiomeni: () => true,
    moduls: Promise.resolve([{ skiastraOrofon: () => ele }, { epiplaOrofon: () => ele }]),
  });
  const d = kinEpipla.meta;
  assert.equal(d.hidden, false);
  v3.eswteriko.FL = new Map();
  enimerose();
  assert.equal(d.hidden, true);
  // ένα module ζωνών που δεν φορτώνει δεν σπάει τα κουμπιά
  const { enimerose: e2 } = await syndeseKiniseis(THREE, v3, selidaKin().egg, {
    raf: () => {}, meiomeni: () => true, zones: Promise.reject(new Error('δοκιμή')),
    moduls: Promise.resolve([{ skiastraOrofon: () => ele }, { epiplaOrofon: () => ele }]),
  });
  assert.equal(typeof e2, 'function');
});

// Παράθυρο με δύο μεντεσέδες μέσα σε πλαίσιο που το κουτί του γεμίζει και το άνοιγμα.
const plaisio = [
  { n: 'ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ_1', ifc: 'IfcMember.USERDEFINED', gid: 'GID-F', goneas: 'GID-P', bb: [0, 1, 0, 0.6, 1.5, 0.06] },
  { n: 'ΜΕΝΤΕΣΕΣ_ΚΑΤΩ', ifc: 'IfcDiscreteAccessory.USERDEFINED', gid: 'GID-MK', goneas: 'GID-P', bb: [-0.02, 1.05, 0.05, 0, 1.1, 0.08] },
  { n: 'ΜΕΝΤΕΣΕΣ_ΕΠΑΝΩ', ifc: 'IfcDiscreteAccessory.USERDEFINED', gid: 'GID-ME', goneas: 'GID-P', bb: [-0.02, 1.4, 0.05, 0, 1.45, 0.08] },
  { n: 'ΣΕΝΑΖ', ifc: 'IfcBeam.USERDEFINED', gid: 'GID-S', bb: [-0.2, 0.5, -0.2, 0.8, 2, 0.04] },
];
// ποδιά (κουτί) στο fid 3, με μετατόπιση στο matrixWorld
const plegmaPodias = () => {
  const g = new T3.BoxGeometry(1, 0.4, 0.24);
  g.setAttribute('fid', new T3.BufferAttribute(new Float32Array(g.getAttribute('position').count).fill(3), 1));
  const o = new T3.Mesh(g);
  o.position.set(0.3, 0.7, -0.08); o.updateMatrixWorld(true);
  o.userData = { ids: [3] };
  return o;
};

test('trigonaOrofou: τα τρίγωνα των στοιχείων στον κόσμο· άλλο στοιχείο = τίποτα', () => {
  const t = trigonaOrofou([plegmaPodias()], [3, 7]);
  assert.deepEqual([...t.keys()], [3]);
  assert.equal(t.get(3).length, 12 * 9);
  const y = t.get(3).filter((_, i) => i % 3 === 1);
  assert.ok(Math.abs(Math.min(...y) - 0.5) < 1e-6 && Math.abs(Math.max(...y) - 0.9) < 1e-6);
});

test('στοιχείο γύρω από το φύλλο: με πλέγμα κρίνεται, χωρίς πλέγμα μένει στη λίστα με τον λόγο', () => {
  const me = { ...orofos('Ο1', plaisio), meshes: [plegmaPodias()] }, xoris = orofos('Ο1', plaisio);
  assert.deepEqual([evrimataOrofon([me]), akritaOrofon([me])], [[], []]);
  assert.deepEqual(evrimataOrofon([xoris]), []);
  const { egg, kinEpipla } = selida();
  syndeseZones(THREE, psevtikoV3(new Map([['Ο1', xoris]])), egg)();
  const d = kinEpipla.meta;
  assert.equal(d.hidden, false);
  assert.equal(d.querySelector('summary').textContent, 'Ζώνες λειτουργίας: 0 συγκρούσεις · 1 χωρίς κρίση');
  assert.match(d.querySelector('ul').paidia[0].paidia[0].textContent, /^Ο1 · ΣΕΝΑΖ: .*δεν κρίθηκε$/);
});

test('ίδιο ζεύγος ονομάτων: μία γραμμή με πλήθος, και κάθε πάτημα εστιάζει στο επόμενο', async () => {
  const metatopise = (f, dx) => ({ ...f, gid: `${f.gid}-${dx}`, bb: f.bb.map((v, i) => (i % 3 ? v : v + dx)),
    ...(f.arth ? { arth: f.arth.map(a => ({ ...a, AxisLocation: [a.AxisLocation[0] + dx, ...a.AxisLocation.slice(1)] })) } : {}) });
  const omada = [PORTA_D, KATHETOS], feats = [...omada, ...omada.map(f => metatopise(f, 10)), { ...metatopise(PORTA_D, 20), n: 'ΠΟΡΤΑ_Ε' }, metatopise(KATHETOS, 20)];
  const v3 = psevtikoV3(new Map([['Ο1', orofos('Ο1', feats)]]));
  const { egg, kinEpipla } = selida();
  syndeseZones(THREE, v3, egg)();
  const d = kinEpipla.meta, l = d.querySelector('ul').paidia.map(li => li.paidia[0]);
  assert.equal(d.querySelector('summary').textContent, 'Ζώνες λειτουργίας: 3 συγκρούσεις');
  assert.equal(l.length, 2);
  assert.match(l[0].textContent, /ΚΑΘΕΤΟΣ» · 2 φορές$/);
  assert.match(l[1].textContent, /ΠΟΡΤΑ_Ε.* εκ\.\)$/);
  await l[0].onclick();
  assert.match(l[0].textContent, / εκ\.\) · 1 από 2$/);
  await l[0].onclick(); await l[0].onclick();
  assert.deepEqual(v3.klisis.filter(k => k[0] === 'polla').map(k => k[1].map(x => x.id)), [[0, 1], [2, 3], [0, 1]]);
});

test('omadesZonon / grammiOmadas: άλλος όροφος ή κανόνας = άλλη ομάδα', () => {
  const e = { orofos: 'Ο1', kanonas: 'κ', onomata: ['Α', 'Β'], t: 'τ (5 εκ.)' };
  assert.deepEqual(omadesZonon([e, { ...e, orofos: 'Ο2' }, e, { ...e, kanonas: 'λ' }]).map(o => o.length), [2, 1, 1]);
  assert.equal(grammiOmadas([e]), 'Ο1 · τ (5 εκ.)');
  assert.equal(grammiOmadas([e, e]), 'Ο1 · τ · 2 φορές');
});
