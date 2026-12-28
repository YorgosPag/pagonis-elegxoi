// ΙΔΙΟΤ-ΟΝΟΜΑΤΑ-01: ελληνικά ονόματα κλάσεων, ιδιοτήτων και ορόφων, μία πηγή αλήθειας.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './v3_three.mjs';

const {
  onomaKlasis, onomaIdiotitas, omadopoiisiIdiotiton, onomataPinaka, orofoiKataStathmi, onomaOrofou, sygkrisiOrofon, einaiTexniki, ONOMATA_KLASEON, KATIGORIA_LOIPA,
} = await import('../../public/v3/onomata_ifc.js');
const { pinakasIdiotiton, diathesimesIdiotites } = await import('../../public/v3/idiotites_ifc.js');
const { synoloKataTimi, ETOIMA } = await import('../../public/v3/kanones_xromatos.js');

// Όχι το index του μοντέλου όπως είναι: η μορφή που φτιάχνει η σελίδα για το onomata_ifc, με τη στάθμη στη θέση 2
// του bbox (stathmes.L, αλλιώς bbox[1] του index, όπου ο Y είναι προς τα πάνω).
const OROFOI_SELIDAS = { orofoi: [
  { id: 'e', onoma: '1ος όροφος', bbox: [0, 0, 3, 10, 10, 6] }, { id: 'a', onoma: 'Δώμα', bbox: [0, 0, 6, 10, 10, 7] },
  { id: 'b', onoma: 'Ισόγειο', bbox: [0, 0, 0, 10, 10, 3] }, { id: 'x', onoma: 'Χωρίς στάθμη' },
] };

test('κλάσεις: ελληνικό όνομα, PredefinedType δίπλα, άγνωστη κλάση → όνομα IFC', () => {
  assert.equal(onomaKlasis('IfcWall'), 'Τοίχος');
  assert.equal(onomaKlasis('IfcSlab', 'FLOOR'), 'Πλάκα · Δάπεδο');
  assert.equal(onomaKlasis('IfcSlab', 'ΑΓΝΩΣΤΟ'), 'Πλάκα');
  assert.equal(onomaKlasis('IfcBuildingElementProxy'), 'Βοηθητικό στοιχείο');
  assert.equal(onomaKlasis('IfcΑγνωστη'), 'IfcΑγνωστη');
  assert.equal(onomaKlasis(null), '');
  for (const k of ['IfcWall', 'IfcSlab', 'IfcBeam', 'IfcColumn', 'IfcDoor', 'IfcWindow', 'IfcStair', 'IfcRailing', 'IfcCovering', 'IfcSpace', 'IfcBuildingElementProxy']) assert.ok(ONOMATA_KLASEON[k], k);
});

test('κάθε κλάση IFC που αναφέρεται στα τεστ και στον κώδικα του έργου έχει ελληνικό όνομα', () => {
  const ifc = new Set();
  for (const f of ['v3_idiotites_ifc', 'v3_idiotites_dedomena', 'v3_kanones_xromatos']) {
    for (const m of readFileSync(new URL(`./${f}.test.mjs`, import.meta.url), 'utf8').matchAll(/'(Ifc(?:Wall|Slab|Beam|Column|Door|Window|Stair|Railing|Covering|Space|BuildingElementProxy|Roof|Member|Footing))'/g)) ifc.add(m[1]);
  }
  for (const k of ifc) assert.notEqual(onomaKlasis(k), k, `λείπει ελληνικό όνομα για ${k}`);
});

test('ιδιότητες: κατηγορία → όνομα (μονάδα), τεχνικό όνομα στο titlos', () => {
  const a = onomaIdiotitas('Qto_WallBaseQuantities.NetVolume');
  assert.deepEqual([a.etiketa, a.titlos, a.monada, a.kategoria, a.metafrasmeno], ['Τοίχοι → Καθαρός όγκος (m³)', 'Qto_WallBaseQuantities · NetVolume', 'm³', 'Τοίχοι', true]);
  assert.equal(onomaIdiotitas('Pset_WallCommon.LoadBearing').etiketa, 'Τοίχοι → Φέρων');
  assert.equal(onomaIdiotitas('Qto_SpaceBaseQuantities.GrossFloorArea').etiketa, 'Χώροι → Μικτό εμβαδό δαπέδου (m²)');
  assert.equal(onomaIdiotitas('PGH_Χώρος_ακινήτου.Κωδικός_ακινήτου').etiketa, 'Ακίνητο → Κωδικός');
  for (const o of ['PGE_Statika', 'PGE_Statika_2']) assert.deepEqual([onomaIdiotitas(`${o}.Oplismos`).etiketa, onomaIdiotitas(`${o}.Oplismos`).titlos], ['Στατικά → Οπλισμός', `${o} · Oplismos`]);
  assert.equal(onomaIdiotitas('klasi').etiketa, 'Βασικά → Κλάση IFC');
  assert.equal(onomaIdiotitas('Μοντέλο.Υλικό').kategoria, 'Μοντέλο');
});

test('ό,τι δεν μεταφράζεται εμφανίζεται με το όνομα του IFC στα «Λοιπά», δεν κρύβεται', () => {
  const a = onomaIdiotitas('Pset_WallCommon.ΑγνωστηΙδιοτητα'), b = onomaIdiotitas('Κάτι.Άλλο');
  for (const x of [a, b]) { assert.equal(x.kategoria, KATIGORIA_LOIPA); assert.equal(x.metafrasmeno, false); assert.equal(x.texniko, false); }
  assert.equal(a.etiketa, 'Pset_WallCommon · ΑγνωστηΙδιοτητα');
  assert.equal(b.etiketa, 'Κάτι · Άλλο');
});

test('εσωτερικά πεδία: κρυμμένα εκτός αν ζητηθούν («Τεχνικά πεδία»)', () => {
  assert.ok(einaiTexniki('PGH_C4D'));
  assert.ok(einaiTexniki('Κάτι', 'PGH_Στοιχείο'));
  assert.ok(einaiTexniki('Κάτι', 'Αύξων_εξαγωγής'));
  assert.ok(!einaiTexniki('Pset_WallCommon', 'LoadBearing'));
  const dia = [
    { diadromi: 'klasi', plithos: 5, eidos: 'keimeno' }, { diadromi: 'Pset_WallCommon.LoadBearing', plithos: 3, eidos: 'logiki' },
    { diadromi: 'Qto_WallBaseQuantities.NetVolume', plithos: 3, eidos: 'arithmos' }, { diadromi: 'PGH_C4D.Κάτι', plithos: 1, eidos: 'keimeno' },
    { diadromi: 'Κάτι.Αύξων_εξαγωγής', plithos: 1, eidos: 'arithmos' }, { diadromi: 'Ξένο.Πεδίο', plithos: 2, eidos: 'keimeno' },
    { diadromi: 'PGH_Χώρος_ακινήτου.Κωδικός_ακινήτου', plithos: 4, eidos: 'keimeno' },
  ];
  const g = omadopoiisiIdiotiton(dia);
  assert.deepEqual(g.map(x => x.kategoria), ['Βασικά', 'Ακίνητο', 'Τοίχοι', 'Λοιπά']);
  assert.deepEqual(g.find(x => x.kategoria === 'Τοίχοι').idiotites.map(x => x.onoma), ['Καθαρός όγκος', 'Φέρων']);
  assert.equal(g.flatMap(x => x.idiotites).length, 5);
  const t = omadopoiisiIdiotiton(dia, { texnika: true });
  assert.equal(t.flatMap(x => x.idiotites).length, 7);
  assert.ok(g.every(x => x.idiotites.every(i => i.diadromi && i.titlos)), 'η διαδρομή (κανόνας) μένει ο τεχνικός');
});

test('πίνακας ιδιοτήτων στοιχείου: ελληνικά ονόματα, τεχνικά πεδία κρυμμένα, tooltip με το όνομα IFC', () => {
  const s = { klasi: 'IfcWall', onoma: 'Τ1', psets: { Pset_WallCommon: { LoadBearing: true }, PGH_C4D: { Χ: 1 } }, qtos: { Qto_WallBaseQuantities: { NetVolume: 2.5 } } };
  const p = onomataPinaka(pinakasIdiotiton(s));
  assert.equal(p.length, 3);   // Βασικά, Τοίχοι Pset, Τοίχοι Qto· το PGH_C4D κρυμμένο
  const w = p.find(o => o.eidos === 'pset');
  assert.equal(w.onoma, 'Τοίχοι · Pset_WallCommon');
  assert.deepEqual([w.grammes[0].onoma, w.grammes[0].titlos, w.grammes[0].keimeno], ['Φέρων', 'Pset_WallCommon · LoadBearing', 'Ναι']);
  assert.equal(p.find(o => o.eidos === 'qto').grammes[0].onoma, 'Καθαρός όγκος (m³)');
  assert.equal(onomataPinaka(pinakasIdiotiton(s), { texnika: true }).length, 4);
});

test('όροφοι: η στάθμη διαβάζεται από τη θέση 2 του bbox, όχι από τη θέση 1 (σύμβαση με τη σελίδα)', () => {
  // Οι θέσεις 1 και 2 δίνουν αντίθετη σειρά: μόνο η ανάγνωση της θέσης 2 βγάζει α πριν από β.
  const ix = { orofoi: [{ id: 'b', onoma: 'Β', bbox: [0, 0, 5, 0, 0, 0] }, { id: 'a', onoma: 'Α', bbox: [0, 9, 1, 0, 0, 0] }] };
  assert.deepEqual(orofoiKataStathmi(ix).map(o => [o.id, o.stathmi]), [['a', 1], ['b', 5]]);
  assert.deepEqual(orofoiKataStathmi({ orofoi: [{ id: 'k', bbox: [0, 3] }] }).map(o => o.stathmi), [null]);
});

test('όροφοι: κατά στάθμη, όχι αλφαβητικά· όνομα από το index· άγνωστοι στο τέλος', () => {
  assert.deepEqual(orofoiKataStathmi(OROFOI_SELIDAS).map(o => o.id), ['b', 'e', 'a', 'x']);
  assert.equal(onomaOrofou('b', OROFOI_SELIDAS), 'Ισόγειο');
  assert.equal(onomaOrofou('zz', OROFOI_SELIDAS), 'zz');
  const c = sygkrisiOrofon(OROFOI_SELIDAS);
  assert.deepEqual(['Δώμα', '1ος όροφος', 'Ισόγειο', 'Άγνωστος'].sort(c), ['Ισόγειο', '1ος όροφος', 'Δώμα', 'Άγνωστος']);
  assert.deepEqual(['a', 'e', 'b'].sort(c), ['b', 'e', 'a']);
  assert.deepEqual(orofoiKataStathmi(null), []);
});

test('υπόμνημα: ελληνικά ονόματα κλάσεων και ορόφων κατά στάθμη, ο κανόνας κρατά την τεχνική τιμή', () => {
  const st = [...Array(3).fill({ klasi: 'IfcWall' }), ...Array(2).fill({ klasi: 'IfcSlab' }), { klasi: 'IfcBuildingElementProxy' }];
  const s = synoloKataTimi(st, 'klasi', { onoma: 'Κλάση IFC', metafrasi: onomaKlasis });
  assert.deepEqual(s.kanones.map(k => k.etiketa), ['Τοίχος', 'Πλάκα', 'Βοηθητικό στοιχείο']);
  assert.deepEqual(s.kanones.map(k => k.synthikes[0].timi), ['IfcWall', 'IfcSlab', 'IfcBuildingElementProxy']);
  const or = ['Δώμα', '1ος όροφος', 'Ισόγειο', 'Ισόγειο', 'Ισόγειο'].map(o => ({ psets: { Μοντέλο: { Όροφος: o } } }));
  const k = synoloKataTimi(or, 'Μοντέλο.Όροφος', { seira: sygkrisiOrofon(OROFOI_SELIDAS) });
  assert.deepEqual(k.kanones.map(x => x.etiketa), ['Ισόγειο', '1ος όροφος', 'Δώμα']);
  assert.ok(ETOIMA.find(e => e.id === 'klasi').onomata === 'klasi' && ETOIMA.find(e => e.id === 'orofos').onomata === 'orofos');
});

test('diathesimesIdiotites: η διαδρομή του κανόνα δεν αλλάζει από τα ελληνικά ονόματα', () => {
  const d = new Map([['1', { stoixeia: { a: { klasi: 'IfcWall', psets: { Pset_WallCommon: { LoadBearing: true } } } } }]]);
  assert.deepEqual(diathesimesIdiotites(d).map(x => x.diadromi), ['klasi', 'Pset_WallCommon.LoadBearing']);
});

test('onomaKlasis: «Κλάση.PREDEFINED» σε ένα κείμενο, όπως στα πραγματικά δεδομένα (ζωντανή 45.27)', () => {
  assert.equal(onomaKlasis('IfcWall.STANDARD'), 'Τοίχος · Κανονικός');
  assert.equal(onomaKlasis('IfcCovering.CLADDING'), 'Επένδυση · Επένδυση όψης');
  assert.equal(onomaKlasis('IfcCovering.FLOORING'), 'Επένδυση · Δάπεδο (επίστρωση)');
  assert.equal(onomaKlasis('IfcCovering.MOLDING'), 'Επένδυση · Κορνίζα');
  assert.equal(onomaKlasis('IfcSlab.FLOOR'), 'Πλάκα · Δάπεδο');
  assert.equal(onomaKlasis('IfcMember.BEAM'), 'Μέλος · Δοκός');
  assert.equal(onomaKlasis('IfcMember.COLUMN'), 'Μέλος · Υποστύλωμα');
  assert.equal(onomaKlasis('IfcBeam.BEAM'), 'Δοκός', 'ίδιο όνομα δεν διπλασιάζεται');
  assert.equal(onomaKlasis('IfcShadingDevice.SHUTTER'), 'Σκίαστρο · Παντζούρι');
  assert.equal(onomaKlasis('IfcLightFixture.POINTSOURCE'), 'Φωτιστικό · Σημειακή πηγή');
  // USERDEFINED / NOTDEFINED → μόνο το όνομα της κλάσης
  assert.equal(onomaKlasis('IfcMember.USERDEFINED'), 'Μέλος');
  assert.equal(onomaKlasis('IfcBuildingElementPart.NOTDEFINED'), 'Τμήμα δομικού στοιχείου');
  assert.equal(onomaKlasis('IfcPlate.USERDEFINED'), 'Πλάκα συναρμολόγησης');
  // άγνωστη κλάση: μένει όλο το όνομα του IFC
  assert.equal(onomaKlasis('IfcΑγνωστη.STANDARD'), 'IfcΑγνωστη.STANDARD');
  // καμία τιμή του υπομνήματος δεν μένει με «Ifc…»
  for (const k of ['IfcWall.STANDARD', 'IfcMember.USERDEFINED', 'IfcCovering.CLADDING', 'IfcBuildingElementPart.USERDEFINED'])
    assert.doesNotMatch(onomaKlasis(k), /Ifc|\./, k);
});
