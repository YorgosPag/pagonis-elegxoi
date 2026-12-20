// ΣΥΝ-01 (#56), φάση 3: εξαγωγή .bcfzip (BCF 3.0) με όλα τα θέματα. Το zip ξαναδιαβάζεται εδώ με δικό του αναγνώστη
// (central directory, CRC-32, ονόματα UTF-8), ώστε το τεστ να μην εξαρτάται από εξωτερικό εργαλείο.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { arxeiaBcf, bcfzip, crc32, projectXml, versionXml, zipStore } from '../../public/v3/bcfzip.js';
import { themaDiorthosis } from '../../public/v3/themata_bcf.js';
import { themaApoEvrima } from '../../public/v3/themata.js';

const G1 = '2O2Fr$t4X7Zf8NOew3FLOH', G3 = '1aB2cD3eF4gH5iJ6kL7mN8';
const GUID = '3f2b8c1e-5d4a-4b6f-9a7e-0c1d2e3f4a5b', GOPSI = '9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a';
const GEV = '11111111-2222-4333-8444-555555555555', GERGO = '66666666-7777-4888-9999-aaaaaaaaaaaa';
const PNG = 'data:image/png;base64,iVBORw0KGgo=';
const opsi = {
  v: 1, onoma: 'Θέμα', gramma: null, orofos: '5', leitourgia: 'upto',
  tomi: { orizontia: false, ypsos: 1.2, anapodiOrizontias: false, katheti: null, metra: null, anapodi: false, kouti: null },
  oria: { min: [0, 0, 0], max: [10, 3, 10] }, apostasi_stoxou: 12,
  bcf: {
    perspective_camera: { camera_view_point: { x: 1, y: -2, z: 3 }, camera_direction: { x: 0, y: 1, z: 0 }, camera_up_vector: { x: 0, y: 0, z: 1 }, field_of_view: 50, aspect_ratio: 1.5 },
    clipping_planes: [], components: { visibility: { default_visibility: true, exceptions: [{ ifc_guid: G3 }] } },
  },
};
const thema3d = themaDiorthosis({
  titlos: 'Μετακίνηση φρεατίου', entoli: 'Μετακίνησε το φρεάτιο.', stoixeia: [G1], opsi, stigmiotypo: PNG,
  syggrafeas: 'Γιώργος', ypefthynos: 'Α', guid: GUID, guidOpsis: GOPSI, dimiourgia: '2026-12-20T10:00:00.000Z',
});
const evrima = themaApoEvrima({
  eidos: 'σύγκρουση', titlos: 'Δοκός × σωλήνας', kanonas: { kodikos: 'ΣΥΓ-01', arthro: 'Σύγκρουση δομικού / Η/Μ' },
  ypefthynos: 'Η/Μ', syggrafeas: 'Έλεγχος', stoixeia: [G1, G3], guid: GEV, dimiourgia: '2026-12-19T09:00:00.000Z',
});

/** Ελάχιστος αναγνώστης zip (μόνο STORE): central directory → {onoma: Uint8Array}, με έλεγχο CRC και τοπικών κεφαλίδων. */
function diavaseZip(z) {
  const v = new DataView(z.buffer, z.byteOffset, z.byteLength), dec = new TextDecoder('utf-8', { fatal: true });
  const e = z.length - 22;
  assert.equal(v.getUint32(e, true), 0x06054b50, 'τέλος central directory');
  const n = v.getUint16(e + 10, true), megethos = v.getUint32(e + 12, true);
  let p = v.getUint32(e + 16, true);
  assert.equal(p + megethos, e);
  const out = new Map();
  for (let i = 0; i < n; i++) {
    assert.equal(v.getUint32(p, true), 0x02014b50);
    assert.equal(v.getUint16(p + 8, true) & 0x0800, 0x0800, 'σημαία UTF-8');
    assert.equal(v.getUint16(p + 10, true), 0, 'STORE');
    const crc = v.getUint32(p + 16, true), size = v.getUint32(p + 20, true), ln = v.getUint16(p + 28, true), off = v.getUint32(p + 42, true);
    const onoma = dec.decode(z.subarray(p + 46, p + 46 + ln));
    assert.equal(v.getUint32(off, true), 0x04034b50);
    assert.equal(v.getUint16(off + 26, true), ln);
    const d = z.subarray(off + 30 + ln, off + 30 + ln + size);
    assert.equal(crc32(d), crc, `CRC ${onoma}`);
    out.set(onoma, d);
    p += 46 + ln;
  }
  return out;
}
const keimeno = d => new TextDecoder().decode(d);

test('crc32: γνωστές τιμές (IEEE 802.3)', () => {
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
  assert.equal(crc32(new Uint8Array(0)), 0);
});

test('bcfzip: bcf.version, extensions.xml, project.bcfp και φάκελος ανά θέμα (3D + εύρημα)', () => {
  const z = bcfzip([thema3d, evrima], { ergo: { guid: GERGO, onoma: 'Κολοκύθα & Σμύρνης' } });
  const a = diavaseZip(z);
  assert.deepEqual([...a.keys()], [
    'bcf.version', 'extensions.xml', 'project.bcfp',
    `${GUID}/markup.bcf`, `${GUID}/${GOPSI}.bcfv`, `${GUID}/${GOPSI}.png`,
    `${GEV}/markup.bcf`,
  ]);
  assert.equal(keimeno(a.get('bcf.version')), versionXml());
  assert.match(keimeno(a.get('bcf.version')), /<Version VersionId="3\.0"\/>/);
  assert.match(keimeno(a.get('project.bcfp')), /<Project ProjectId="66666666-7777-4888-9999-aaaaaaaaaaaa">\n  <Name>Κολοκύθα &amp; Σμύρνης<\/Name>/);
  assert.match(projectXml({ guid: '66666666-7777-4888-9999-aaaaaaaaaaaa', onoma: 'Α\u000BΒ\uD800Γ' }), /<Name>ΑΒΓ<\/Name>/, 'χωρίς χαρακτήρες που απαγορεύει το XML 1.0');
  const ext = keimeno(a.get('extensions.xml'));
  assert.match(ext, /<TopicLabel>ΘΕΜ-01<\/TopicLabel>/);
  assert.match(ext, /<TopicLabel>ΣΥΓ-01<\/TopicLabel>/);
  assert.match(keimeno(a.get(`${GEV}/markup.bcf`)), /<Priority>Κρίσιμο<\/Priority>/);
  assert.match(keimeno(a.get(`${GUID}/markup.bcf`)), /<Snapshot>9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a\.png<\/Snapshot>/);
  // PNG αποκωδικοποιημένο από base64 (υπογραφή PNG), όχι το data URL ως κείμενο
  assert.deepEqual([...a.get(`${GUID}/${GOPSI}.png`)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
});

test('bcfzip: ίδια είσοδος → ίδια bytes (σταθερή ημερομηνία)· χωρίς έργο δεν γράφεται project.bcfp', () => {
  const a = bcfzip([evrima]), b = bcfzip([evrima]);
  assert.deepEqual(a, b);
  assert.deepEqual([...diavaseZip(a).keys()], ['bcf.version', 'extensions.xml', `${GEV}/markup.bcf`]);
  const c = bcfzip([evrima], { imerominia: new Date('2026-12-20T10:20:30Z') });
  const v = new DataView(c.buffer);
  assert.equal(v.getUint16(10, true), (10 << 11) | (20 << 5) | 15);
  assert.equal(v.getUint16(12, true), ((2026 - 1980) << 9) | (12 << 5) | 20);
});

test('bcfzip: κενή λίστα = έγκυρο πακέτο μόνο με version και extensions', () => {
  assert.deepEqual([...diavaseZip(bcfzip([])).keys()], ['bcf.version', 'extensions.xml']);
});

test('bcfzip: άκυρο θέμα, διπλό guid ή μη πίνακας ⇒ σφάλμα (κανένα θέμα δεν χάνεται σιωπηλά)', () => {
  assert.throws(() => bcfzip([{ ...evrima, kanonas: null }]), /μη έγκυρο θέμα στη θέση 0/);
  assert.throws(() => bcfzip([evrima, { ...thema3d, opseis: [] }]), /μη έγκυρο θέμα 3D στη θέση 1/);
  assert.throws(() => bcfzip([evrima, evrima]), /διπλό θέμα/);
  assert.throws(() => bcfzip(null), /πίνακας/);
  assert.throws(() => projectXml({ guid: 'x' }), /guid έργου/);
});

test('zipStore: απορρίπτει επικίνδυνα ή διπλά ονόματα (zip slip)', () => {
  const d = new Uint8Array([1]);
  for (const onoma of ['../x', '/x', 'a\\b', '']) assert.throws(() => zipStore([{ onoma, dedomena: d }]), /μη έγκυρο όνομα/);
  assert.throws(() => zipStore([{ onoma: 'a', dedomena: d }, { onoma: 'a', dedomena: d }]), /διπλό αρχείο/);
});

test('arxeiaBcf: ελληνικά ονόματα αρχείων γράφονται UTF-8 και διαβάζονται ίδια', () => {
  const z = zipStore([{ onoma: 'φάκελος/αρχείο.txt', dedomena: new TextEncoder().encode('ναι') }]);
  assert.equal(keimeno(diavaseZip(z).get('φάκελος/αρχείο.txt')), 'ναι');
  assert.equal(arxeiaBcf([evrima]).length, 3);
});
