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

// Πλαίσιο «Θέματα επιλογής» με ψεύτικο DOM (ΕΠΙΛ-ΘΕΜ-01, #578 σημείο 4)
import { zografiseEpilogi } from '../../public/v3/themata_stoixeiou.js';
const psevtikoDoc = () => ({ createElement: tag => ({ tag, children: [], hidden: false, style: {}, dataset: {}, textContent: '',
  append(...x) { this.children.push(...x); }, replaceChildren() { this.children = []; } }) });
const keimena = k => k.children.map(c => c.textContent || c.children.map(x => x.textContent).join(' | '));

test('πλαίσιο επιλογής: εμφάνιση με θέματα, απόκρυψη χωρίς επιλογή ή χωρίς θέματα', () => {
  const doc = psevtikoDoc(), k = doc.createElement('div');
  const T = { ...A, sovarotita: 'Κρίσιμο', titlos: 'Τοίχος πάνω στην κολόνα' };
  assert.equal(zografiseEpilogi(doc, k, themataStoixeion([T, B], [G1, G2])), 2);
  assert.equal(k.hidden, false);
  assert.match(keimena(k)[0], /Θέματα επιλογής: 2/);
  assert.ok(keimena(k).some(t => t.includes('Κρίσιμο · Τοίχος πάνω στην κολόνα') && t.includes('εφαρμόζεται μόνο μετά από έγκριση')));
  assert.ok(k.children.some(c => c.dataset?.gid === G1 && c.dataset.thema === 'a'));
  assert.equal(zografiseEpilogi(doc, k, themataStoixeion([T], [G3])), 0, 'στοιχείο χωρίς θέματα');
  assert.equal(k.hidden, true); assert.equal(k.children.length, 0, 'το παλιό περιεχόμενο φεύγει');
  assert.equal(zografiseEpilogi(doc, k, themataStoixeion([T], [])), 0, 'καμία επιλογή');
  assert.equal(k.hidden, true);
});
test('πλαίσιο επιλογής: πρόταση χωρίς εντολή δεν γράφει «μετά από έγκριση»· παράμετρος anaTypo', () => {
  const doc = psevtikoDoc(), k = doc.createElement('div');
  zografiseEpilogi(doc, k, themataStoixeion([B], [G1]));
  assert.ok(!keimena(k).join('').includes('μετά από έγκριση'));
  zografiseEpilogi(doc, k, themataStoixeion([B], [G1]), { anaTypo: { IDS: { id: 'x', keimeno: 'δική μου πρόταση', entoli: null } } });
  assert.ok(keimena(k).join('').includes('δική μου πρόταση'));
});

// Εφαρμογή με έγκριση (#578 σημείο 1)
import { efarmoseProtasi, KEIMENA_EFARMOGIS } from '../../public/v3/themata_stoixeiou.js';
const FEAT = { gid: G1, ifc: 'IfcWall', n: 'Τοίχος', ly: 'Ισόγειο' };
const arg = (extra = {}) => { const log = []; return { log, a: { syndedemenos: true, epivevaiosi: async k => { log.push(['rota', k]); return true; }, grapse: async e => { log.push(['grapse', e.entoli]); return true; }, ...extra } }; };

test('εφαρμογή: χωρίς σύνδεση / χωρίς εντολή / χωρίς επιβεβαίωση δεν γράφεται τίποτα', async () => {
  let r = arg({ syndedemenos: false });
  assert.deepEqual((await efarmoseProtasi(protasi(th('d', 'Διαγραφή', [G1])), FEAT, r.a)).logos, KEIMENA_EFARMOGIS.xorisSyndesi);
  r = arg(); assert.equal((await efarmoseProtasi(protasi(B), FEAT, r.a)).ok, false, 'IDS: καμία εντολή');
  r = arg({ epivevaiosi: async () => false });
  const x = await efarmoseProtasi(protasi(th('d', 'Διαγραφή', [G1])), FEAT, r.a);
  assert.equal(x.ok, false); assert.equal(x.logos, KEIMENA_EFARMOGIS.akyro); assert.ok(!r.log.some(l => l[0] === 'grapse'));
});
test('εφαρμογή: διαγραφή με επιβεβαίωση γράφει ΜΙΑ φορά· η μετακίνηση ζητά πρώτα μετατόπιση', async () => {
  let r = arg();
  const x = await efarmoseProtasi(protasi(th('d', 'Διαγραφή', [G1])), FEAT, r.a);
  assert.equal(x.ok, true); assert.deepEqual(r.log.map(l => l[0]), ['rota', 'grapse']);
  r = arg(); assert.equal((await efarmoseProtasi(protasi(A), FEAT, r.a)).logos, KEIMENA_EFARMOGIS.akyro, 'χωρίς μετατόπιση ακυρώνεται'); assert.equal(r.log.length, 0);
  r = arg({ zitaMetatopisi: async () => ({ dx: 0.1, dy: 0, dz: 0 }) });
  assert.equal((await efarmoseProtasi(protasi(A), FEAT, r.a)).ok, true); assert.deepEqual(r.log.at(-1), ['grapse', 'metakinisi']);
  r = arg({ grapse: async () => { throw new Error('x'); } });
  assert.equal((await efarmoseProtasi(protasi(th('d', 'Διαγραφή', [G1])), FEAT, r.a)).logos, KEIMENA_EFARMOGIS.apetyxe);
});
test('εφαρμογή: το κουμπί υπάρχει μόνο με efarmogi και μόνο σε πρόταση-εντολή· δεν καλείται μόνο του', () => {
  const doc = psevtikoDoc(), k = doc.createElement('div'), klisis = [];
  const om = themataStoixeion([A, B], [G1]);
  zografiseEpilogi(doc, k, om);
  assert.ok(!k.children.some(c => c.children.some(x => x.tag === 'button')));
  zografiseEpilogi(doc, k, om, { efarmogi: (pr, gid) => klisis.push([pr.entoli, gid]) });
  const koumpia = k.children.flatMap(c => c.children).filter(x => x.tag === 'button');
  assert.equal(koumpia.length, 1, 'μόνο η σύγκρουση (μετακίνηση), όχι το IDS'); assert.equal(klisis.length, 0);
  koumpia[0].onclick(); assert.deepEqual(klisis, [['metakinisi', G1]]);
});
