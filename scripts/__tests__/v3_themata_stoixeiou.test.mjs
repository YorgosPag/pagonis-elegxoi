import test from 'node:test';
import assert from 'node:assert/strict';
import { themataStoixeion, plithosThematon, protasi, entoliProtasis, PROTASEIS_ANA_TYPO } from '../../public/v3/themata_stoixeiou.js';

const G1 = '0aBcDeFgHiJkLmNoPqRsT1', G2 = '1aBcDeFgHiJkLmNoPqRsT2', G3 = '2aBcDeFgHiJkLmNoPqRsT3';
const th = (guid, typos, stoixeia, extra = {}) => ({ guid, typos, katastasi: 'Ανοιχτό', stoixeia, kanonas: { kodikos: 'ΣΥΓΚΡ-01' }, ...extra });
const A = th('a', 'Σύγκρουση', [G1, G2]), B = th('b', 'IDS', [G1]), C = th('c', 'Έλεγχος', [G3], { katastasi: 'Κλειστό' });

test('ΕΠΙΛ-ΘΕΜ-01: θέματα ανά GlobalId, με σειρά επιλογής· κλειστά κρύβονται· δέχεται και {thema, opseis}', () => {
  const o = themataStoixeion([A, { thema: B, opseis: [] }, C], [G2, G1, G3]);
  assert.deepEqual(o.map(x => x.gid), [G2, G1, G3]);
  assert.deepEqual(o[0].themata.map(t => t.guid), ['a']);
  assert.deepEqual(o[1].themata.map(t => t.guid), ['a', 'b']);
  assert.deepEqual(o[2].themata, [], 'το κλειστό δεν μπαίνει');
  assert.equal(themataStoixeion([C], [G3], { kleista: true })[0].themata.length, 1);
  assert.equal(plithosThematon(o), 2, 'το θέμα a μετρά μία φορά');
});
test('ΕΠΙΛ-ΘΕΜ-01: άκυρα GlobalId και διπλά αγνοούνται· τίποτα χωρίς θέματα', () => {
  assert.deepEqual(themataStoixeion([A], ['x', G1, G1, 5]).map(x => x.gid), [G1]);
  assert.deepEqual(themataStoixeion(null, null), []);
});
test('ΕΠΙΛ-ΘΕΜ-01: πρόταση ανά τύπο· ο κωδικός κανόνα νικά· άγνωστος τύπος = γενική', () => {
  assert.equal(protasi(A).entoli, 'metakinisi'); assert.equal(protasi(B).entoli, null);
  assert.equal(protasi(th('d', 'Έλεγχος', [G1], { kanonas: { kodikos: 'ΕΠΙΠΛ-ΔΙΠΛΟ-01' } })).entoli, 'diagrafi');
  assert.equal(protasi(th('e', 'Παρατήρηση', [G1])).id, 'anoigma');
  assert.equal(protasi(A, { anaTypo: { 'Σύγκρουση': { id: 'x', keimeno: 'y', entoli: null } } }).id, 'x', 'παράμετρος');
  assert.ok(Object.isFrozen(PROTASEIS_ANA_TYPO));
});
test('ΕΠΙΛ-ΘΕΜ-01: η εντολή γράφεται μόνο με πρόταση-εντολή· η μετακίνηση θέλει μετατόπιση· καμία αλλαγή μοντέλου', () => {
  const f = { gid: G1, ifc: 'IfcWall', n: 'Τοίχος', ly: 'Ισόγειο' };
  const dia = entoliProtasis(protasi(th('d', 'Διαγραφή', [G1])), f);
  assert.equal(dia.entoli, 'diagrafi'); assert.equal(dia.guid, G1);
  assert.equal(entoliProtasis(protasi(A), f), null, 'χωρίς μετατόπιση: καμία εντολή');
  const met = entoliProtasis(protasi(A), f, { metatopisi: { dx: 0.1, dy: 0, dz: 0 } });
  assert.equal(met.entoli, 'metakinisi'); assert.equal(met.metatopisi.dx, 0.1);
  assert.equal(entoliProtasis(protasi(B), f), null, 'IDS: καμία εντολή μοντέλου');
  assert.equal(entoliProtasis(protasi(A), null), null);
});
