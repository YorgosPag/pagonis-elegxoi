import test from 'node:test';
import assert from 'node:assert/strict';
import './v3_three.mjs';
const { egkyraEvrimataEpikalypseon, evrimataStoixeiou } = await import('../../public/v3/evrimata_stoixeiou.js');
const { egkyroApotelesmaIds } = await import('../../public/v3/ids_plirotita.js');

const G1 = '0aBcDeFgHiJkLmNoPqRsT1', G2 = '1aBcDeFgHiJkLmNoPqRsT2', G3 = '2aBcDeFgHiJkLmNoPqRsT3';
const SHA_A = 'a'.repeat(64), SHA_B = 'b'.repeat(64);

const ids = egkyroApotelesmaIds({
  ekdosi_sxhmatos: 1,
  pigi_ifc: { arxeio: 'ergo.ifc', sha256: SHA_A },
  prodiagrafes: [{ kodikos: 'ΙΔΙΟΤ-01', onoma: 'Πυροπροστασία', apaitiseis: [{ kodikos: 'FireRating', perigrafi: 'Κλάση πυραντίστασης' }] }],
  stoixeia: {
    [G1]: { klasi: 'IfcWall', onoma: 'Τοίχος', katastasi: 'apotyxia', elleipseis: [{ prodiagrafi: 'ΙΔΙΟΤ-01', apaitisi: 'FireRating', aitia_el: 'Λείπει η τιμή.' }] },
    [G2]: { klasi: 'IfcWall', onoma: 'Τοίχος Β', katastasi: 'epityxia', elleipseis: [] },
  },
});

const epikEggrafo = ({ evrimata = [], sha = SHA_A } = {}) => ({ ekdosi_sxhmatos: 1, pigi_ifc: { arxeio: 'ergo.ifc', sha256: sha }, evrimata });

test('egkyraEvrimataEpikalypseon: σύγκρουση a/b και κούφωμα/στοιχεία· αγνοεί μη-IFC κλειδιά και άσχετη έκδοση σχήματος', () => {
  const d = egkyraEvrimataEpikalypseon(epikEggrafo({ evrimata: [
    { bcf_guid: 'bcf-1', sha256_ifc: SHA_A, titlos: 'Τοίχος σε κολόνα', a: { global_id: G1 }, b: { global_id: G2 } },
    { bcf_guid: 'bcf-2', sha256_ifc: SHA_A, titlos: 'Κούφωμα εκτός ορίου', koufoma: { global_id: G3 }, stoixeia: [{ global_id: G1 }] },
    { bcf_guid: 'bcf-3', a: { global_id: '#123' }, b: { global_id: 'όχι-ifc-guid' } },
    null, 'σκουπίδι',
  ] }));
  assert.equal(d.evrimata.length, 2);
  assert.deepEqual(d.evrimata[0].gids, [G1, G2]);
  assert.deepEqual(d.evrimata[1].gids, [G3, G1]);
  assert.equal(d.pigiIfc.sha256, SHA_A);
  assert.equal(egkyraEvrimataEpikalypseon({ ekdosi_sxhmatos: 2, evrimata: [] }), null);
  assert.equal(egkyraEvrimataEpikalypseon(null), null);
});

test('evrimataStoixeiou: ελλείψεις IDS ανά GlobalId· κανένα για στοιχείο χωρίς ελλείψεις ή εκτός επιλογής', () => {
  const o = evrimataStoixeiou(ids, null, [G1, G2]);
  assert.equal(o.length, 1);
  assert.equal(o[0].pigi, 'ids'); assert.equal(o[0].gid, G1);
  assert.match(o[0].keimeno, /Λείπει η τιμή/);
  assert.deepEqual(evrimataStoixeiou(ids, null, []), []);
  assert.deepEqual(evrimataStoixeiou(null, null, [G1]), []);
});

test('evrimataStoixeiou: εύρημα επικάλυψης εμφανίζεται για κάθε κοινό GlobalId της επιλογής, με ίδια έκδοση μοντέλου', () => {
  const epik = egkyraEvrimataEpikalypseon(epikEggrafo({ evrimata: [
    { bcf_guid: 'bcf-1', sha256_ifc: SHA_A, titlos: 'Τοίχος σε κολόνα', a: { global_id: G1 }, b: { global_id: G2 } },
  ] }));
  const o = evrimataStoixeiou(null, epik, [G1, G2, G3], { sha256Montelou: SHA_A });
  assert.equal(o.length, 2);
  assert.ok(o.every(e => e.pigi === 'epikalypsi' && e.palaiotita === 'idia' && e.keimeno === ''));
  assert.deepEqual(o.map(e => e.gid).sort(), [G1, G2]);
});

test('evrimataStoixeiou: διαφορετική έκδοση μοντέλου → προειδοποίηση παλαιότητας· χωρίς sha256_ifc → άγνωστη', () => {
  const epik = egkyraEvrimataEpikalypseon(epikEggrafo({ evrimata: [
    { bcf_guid: 'bcf-1', sha256_ifc: SHA_A, a: { global_id: G1 }, b: { global_id: G2 } },
    { bcf_guid: 'bcf-2', koufoma: { global_id: G3 }, stoixeia: [{ global_id: G1 }] },
  ] }));
  const o = evrimataStoixeiou(null, epik, [G1], { sha256Montelou: SHA_B });
  const alli = o.find(e => e.bcfGuid === 'bcf-1'), agnosti = o.find(e => e.bcfGuid === 'bcf-2');
  assert.equal(alli.palaiotita, 'alli'); assert.match(alli.keimeno, /διαφορετική έκδοση/);
  assert.equal(agnosti.palaiotita, 'agnosti'); assert.equal(agnosti.keimeno, '');
});

test('evrimataStoixeiou: εύρημα με bcf_guid ήδη παρακολουθούμενο ως θέμα δεν εμφανίζεται ξανά', () => {
  const epik = egkyraEvrimataEpikalypseon(epikEggrafo({ evrimata: [
    { bcf_guid: 'bcf-1', sha256_ifc: SHA_A, a: { global_id: G1 }, b: { global_id: G2 } },
  ] }));
  assert.deepEqual(evrimataStoixeiou(null, epik, [G1, G2], { bcfGuidsThematon: ['bcf-1'] }), []);
  assert.equal(evrimataStoixeiou(null, epik, [G1, G2], { bcfGuidsThematon: ['κάτι-άλλο'] }).length, 2);
});

test('evrimataStoixeiou: χωρίς δεδομένα επικάλυψης (δεν έχει μεταφερθεί ακόμη στη βάση) → κανένα εύρημα, όχι σφάλμα', () => {
  assert.deepEqual(evrimataStoixeiou(ids, null, [G1]).filter(e => e.pigi === 'epikalypsi'), []);
});
