// ΘΕΜ-ΕΙΔ (Γιώργος 22/12/2026): ονόματα ειδικοτήτων (Αρχιτεκτονικό / Στατικό / Η/Μ, κωδικοί ίδιοι στη βάση και στο BCF) και
// πρόταση ειδικότητας νέου θέματος από την κλάση IFC των επιλεγμένων στοιχείων.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { eidikotitaStoixeiou, protasiEidikotitas } from '../../public/v3/protasi_eidikotitas.js';
import { EIDIKOTITES, ONOMATA_EIDIKOTITON, onomaEidikotitas } from '../../public/v3/themata.js';

test('ονόματα: κάθε κωδικός έχει όνομα· οι κωδικοί ΔΕΝ αλλάζουν (βάση, BCF AssignedTo)', () => {
  assert.deepEqual(EIDIKOTITES, ['Α', 'S', 'Η/Μ']);
  assert.deepEqual(EIDIKOTITES.map(onomaEidikotitas), ['Αρχιτεκτονικό', 'Στατικό', 'Η/Μ']);
  assert.deepEqual(Object.keys(ONOMATA_EIDIKOTITON).sort(), [...EIDIKOTITES].sort());
  assert.equal(onomaEidikotitas('Χ'), 'Χ', 'άγνωστος κωδικός = ο ίδιος');
});

test('στατικό: υποστυλώματα, δοκοί (και σενάζ), πλάκες, θεμέλια, πάσσαλοι, οπλισμοί', () => {
  for (const ifc of ['IfcColumn', 'IfcBeam', 'IfcSlab', 'IfcFooting', 'IfcPile', 'IfcReinforcingBar', 'IFCCOLUMN', 'IfcSlab.FLOOR'])
    assert.equal(eidikotitaStoixeiou({ ifc }), 'S', ifc);
  assert.equal(eidikotitaStoixeiou({ ifc: 'IfcBeam', n: 'Σενάζ Σ1' }), 'S');
  assert.equal(eidikotitaStoixeiou({ klasi: 'IfcColumn', onoma: 'Κ1' }), 'S', 'στοιχείο πλαισίου θέματος');
  assert.equal(eidikotitaStoixeiou({ ifc: ['', 'IfcFooting'] }), 'S', 'πίνακας κλάσεων του GLB: η πρώτη μη κενή');
});

test('IfcMember: στατικό μόνο με φέροντα ρόλο· τοίχος: στατικό μόνο φέρων (LoadBearing ή ΦΕΡ_)', () => {
  assert.equal(eidikotitaStoixeiou({ klasi: 'IfcMember.STRUT' }), 'S');
  assert.equal(eidikotitaStoixeiou({ klasi: 'IfcMember.RAFTER' }), 'S');
  assert.equal(eidikotitaStoixeiou({ klasi: 'IfcMember.MULLION' }), 'Α', 'ορθοστάτης κουφώματος');
  assert.equal(eidikotitaStoixeiou({ ifc: 'IfcMember' }), 'Α', 'χωρίς ρόλο: τίποτα δεν μαντεύεται');
  assert.equal(eidikotitaStoixeiou({ ifc: 'IfcMember', yliko: 'ΦΕΡ_ΧΑΛΥΒΑΣ' }), 'S');
  assert.equal(eidikotitaStoixeiou({ ifc: 'IfcWall' }), 'Α');
  assert.equal(eidikotitaStoixeiou({ ifc: 'IfcWall', fero: true }), 'S', 'Pset LoadBearing = true');
  assert.equal(eidikotitaStoixeiou({ ifc: 'IfcWall', fero: 'true' }), 'Α', 'μόνο το true μετρά');
  assert.equal(eidikotitaStoixeiou({ ifc: 'IfcWallStandardCase', yliko: 'φερ_οπλισμενο_σκυροδεμα' }), 'S', 'πρόθεμα χωρίς διάκριση πεζών');
  assert.equal(eidikotitaStoixeiou({ klasi: 'IfcWall', onoma: 'ΦΕΡ_Τοιχίο 25' }), 'S');
  assert.equal(eidikotitaStoixeiou({ ifc: 'IfcWall', yliko: 'ΤΟΙΧ_ΤΟΥΒΛΟ' }), 'Α');
});

test('Η/Μ: όλο το δέντρο IfcDistributionElement· αλλιώς αρχιτεκτονικό', () => {
  for (const ifc of ['IfcFlowTerminal', 'IfcFlowSegment', 'IfcFlowFitting', 'IfcDistributionElement', 'IfcLightFixture', 'IfcSanitaryTerminal',
    'IfcPipeSegment', 'IfcDuctFitting', 'IfcOutlet', 'IfcPump', 'IfcBoiler', 'IfcSensor', 'IfcElectricDistributionBoard', 'IfcAirTerminal'])
    assert.equal(eidikotitaStoixeiou({ ifc }), 'Η/Μ', ifc);
  for (const x of [{ ifc: 'IfcDoor' }, { ifc: 'IfcWindow' }, { klasi: 'IfcCovering.FLOORING' }, { ifc: 'IfcStair' }, { ifc: 'IfcBuildingElementProxy' }, {}, null, { ifc: '' }])
    assert.equal(eidikotitaStoixeiou(x), 'Α', JSON.stringify(x));
});

test('πρόταση: καμία επιλογή = null· μία ειδικότητα = χωρίς «(πρόταση)»· μικτή = η πιο συχνή, με mikto', () => {
  assert.equal(protasiEidikotitas([]), null);
  assert.equal(protasiEidikotitas(null), null);
  assert.deepEqual(protasiEidikotitas([{ ifc: 'IfcColumn' }, { ifc: 'IfcBeam' }]), { eidikotita: 'S', mikto: false, plithos: { 'Α': 0, S: 2, 'Η/Μ': 0 } });
  assert.deepEqual(protasiEidikotitas([{ ifc: 'IfcPipeSegment' }, { ifc: 'IfcPipeFitting' }, { ifc: 'IfcSlab' }]),
    { eidikotita: 'Η/Μ', mikto: true, plithos: { 'Α': 0, S: 1, 'Η/Μ': 2 } });
  assert.equal(protasiEidikotitas([{ ifc: 'IfcDoor' }]).eidikotita, 'Α');
  assert.equal(protasiEidikotitas([{ ifc: 'IfcColumn' }, { ifc: 'IfcLamp' }]).eidikotita, 'S', 'ισοπαλία: η σειρά Α, S, Η/Μ');
  assert.equal(protasiEidikotitas([{ ifc: 'IfcColumn' }, { ifc: 'IfcDoor' }]).eidikotita, 'Α', 'ισοπαλία με αρχιτεκτονικό: Α');
});

test('πακέτο: εξάγονται από το index.js· καθαρή λογική χωρίς καθολικά της σελίδας', () => {
  const idx = readFileSync(new URL('../../public/v3/index.js', import.meta.url), 'utf8');
  assert.match(idx, /export \{ protasiEidikotitas, eidikotitaStoixeiou \} from '\.\/protasi_eidikotitas\.js';/);
  assert.match(idx, /export \{ ONOMATA_EIDIKOTITON, onomaEidikotitas(, [\w, ]+)? \} from '\.\/themata\.js';/);
});
