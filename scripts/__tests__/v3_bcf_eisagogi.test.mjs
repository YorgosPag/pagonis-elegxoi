// ΘΕΜ-BCF-ΕΙΣ-01 (#406): εισαγωγή .bcfzip (BCF 3.0 / 2.1) στα ίδια θέματα. Round-trip με την εξαγωγή (bcfzip.js), zip με
// DEFLATE (όπως Revit / BIMcollab / Solibri: φτιάχνεται εδώ με zlib), BCF 2.1 γραμμένο με το χέρι, κακά / κακόβουλα αρχεία.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deflateRawSync } from 'node:zlib';
import { bcfzip, zipStore, crc32 } from '../../public/v3/bcfzip.js';
import { eisagogiBcf, diavaseZip, diavaseXml, opsiApoViewpoint, SfalmaBcf, APOSTASI_STOXOU_BCF } from '../../public/v3/bcf_eisagogi.js';
import { themaDiorthosis, prosthikiSxoliou, egkyroThema3d } from '../../public/v3/themata_bcf.js';
import { themaApoEvrima, egkyroThema } from '../../public/v3/themata.js';

const G1 = '2O2Fr$t4X7Zf8NOew3FLOH', G3 = '1aB2cD3eF4gH5iJ6kL7mN8';
const GUID = '3f2b8c1e-5d4a-4b6f-9a7e-0c1d2e3f4a5b', GOPSI = '9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a';
const GEV = '11111111-2222-4333-8444-555555555555', GSX = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const PNG = 'data:image/png;base64,iVBORw0KGgo=';
const enc = new TextEncoder();
const opsi = {
  v: 1, onoma: 'Θέμα', gramma: null, orofos: '5', leitourgia: 'upto',
  tomi: { orizontia: false, ypsos: 1.2, anapodiOrizontias: false, katheti: null, metra: null, anapodi: false, kouti: null },
  oria: { min: [0, 0, 0], max: [10, 3, 10] }, apostasi_stoxou: 12,
  bcf: {
    perspective_camera: { camera_view_point: { x: 1, y: -2, z: 3 }, camera_direction: { x: 0, y: 1, z: 0 }, camera_up_vector: { x: 0, y: 0, z: 1 }, field_of_view: 50, aspect_ratio: 1.5 },
    clipping_planes: [{ location: { x: 0, y: 0, z: 1.2 }, direction: { x: 0, y: 0, z: 1 } }],
    components: { visibility: { default_visibility: false, exceptions: [{ ifc_guid: G3 }, { ifc_guid: G1 }] } },
  },
};
const thema3d = prosthikiSxoliou(themaDiorthosis({
  titlos: 'Μετακίνηση φρεατίου & «σωλήνα» <Α>', entoli: 'Μετακίνησε το φρεάτιο.\nΓραμμή 2.', stoixeia: [G1], opsi, stigmiotypo: PNG,
  syggrafeas: 'Γιώργος', ypefthynos: 'S', guid: GUID, guidOpsis: GOPSI, dimiourgia: '2026-12-20T10:00:00.000Z', typos: 'Σύγκρουση',
}), { keimeno: 'Έγινε;', syggrafeas: 'Μηχανικός', opsi: GOPSI, guid: GSX, imerominia: '2026-12-21T08:30:00.000Z' });
const evrima = themaApoEvrima({
  eidos: 'σύγκρουση', titlos: 'Δοκός × σωλήνας', kanonas: { kodikos: 'ΣΥΓ-01', arthro: 'Σύγκρουση δομικού / Η/Μ', syndesmoi: ['https://example.org/k'] },
  ypefthynos: 'Η/Μ', syggrafeas: 'Έλεγχος', stoixeia: [G1, G3], guid: GEV, dimiourgia: '2026-12-19T09:00:00.000Z',
});
const EP = { orofos: '5' };

/** zip με DEFLATE (μέθοδος 8), όπως τα .bcfzip άλλων προγραμμάτων. lathosCrc: χαλάει το CRC του πρώτου αρχείου. */
function zipDeflate(arxeia, { lathosCrc = false, flags = 0x0800 } = {}) {
  const topika = [], kentrika = [];
  let thesi = 0;
  arxeia.forEach(({ onoma, dedomena }, i) => {
    const on = enc.encode(onoma), d = typeof dedomena === 'string' ? enc.encode(dedomena) : dedomena;
    const s = deflateRawSync(d), crc = (crc32(d) ^ (lathosCrc && i === 0 ? 1 : 0)) >>> 0;
    const k = new Uint8Array(30 + on.length), v = new DataView(k.buffer);
    v.setUint32(0, 0x04034b50, true); v.setUint16(4, 20, true); v.setUint16(6, flags, true); v.setUint16(8, 8, true);
    v.setUint32(14, crc, true); v.setUint32(18, s.length, true); v.setUint32(22, d.length, true); v.setUint16(26, on.length, true);
    k.set(on, 30);
    const c = new Uint8Array(46 + on.length), w = new DataView(c.buffer);
    w.setUint32(0, 0x02014b50, true); w.setUint16(4, 20, true); w.setUint16(6, 20, true); w.setUint16(8, flags, true); w.setUint16(10, 8, true);
    w.setUint32(16, crc, true); w.setUint32(20, s.length, true); w.setUint32(24, d.length, true); w.setUint16(28, on.length, true); w.setUint32(42, thesi, true);
    c.set(on, 46);
    topika.push(k, s); kentrika.push(c); thesi += k.length + s.length;
  });
  const mk = kentrika.reduce((a, c) => a + c.length, 0), telos = new Uint8Array(22), t = new DataView(telos.buffer);
  t.setUint32(0, 0x06054b50, true); t.setUint16(8, arxeia.length, true); t.setUint16(10, arxeia.length, true); t.setUint32(12, mk, true); t.setUint32(16, thesi, true);
  const out = new Uint8Array(thesi + mk + 22);
  let i = 0;
  for (const m of [...topika, ...kentrika, telos]) { out.set(m, i); i += m.length; }
  return out;
}
const VERSION = v => `<?xml version="1.0" encoding="UTF-8"?>\n<Version VersionId="${v}"/>\n`;

test('round-trip: bcfzip → eisagogiBcf δίνει πίσω το ίδιο θέμα, συζήτηση, στιγμιότυπο, κάμερα, τομές, ορατότητα', async () => {
  const r = await eisagogiBcf(bcfzip([thema3d, evrima]), EP);
  assert.equal(r.ekdosi, '3.0');
  assert.deepEqual(r.aporrifthikan, []);
  assert.equal(r.themata.length, 2);
  const [a, b] = r.themata;
  assert.deepEqual(egkyroThema3d(a), a, 'έγκυρο θέμα 3D');
  assert.deepEqual(a.thema, thema3d.thema);
  assert.deepEqual(a.sxolia, thema3d.sxolia);
  assert.equal(a.opseis.length, 1);
  assert.equal(a.opseis[0].guid, GOPSI);
  assert.equal(a.opseis[0].stigmiotypo, PNG);
  assert.deepEqual(a.opseis[0].opsi.bcf, thema3d.opseis[0].opsi.bcf);
  assert.equal(a.opseis[0].opsi.orofos, '5');
  assert.equal(a.opseis[0].opsi.leitourgia, 'all');
  assert.equal(a.opseis[0].opsi.apostasi_stoxou, APOSTASI_STOXOU_BCF);
  assert.equal(a.opseis[0].opsi.onoma, thema3d.thema.titlos);
  // Το εύρημα (χωρίς όψη) γυρίζει ως σκέτο θέμα, ίδιο με το αρχικό εκτός από τα στοιχεία: η εξαγωγή γράφει μόνο markup
  // χωρίς viewpoint, και στο BCF τα στοιχεία ζουν μόνο στο Selection του viewpoint.
  assert.deepEqual(b, { ...evrima, stoixeia: [] });
  assert.deepEqual(r.proeidopoiiseis, [{ guid: GEV, minima: 'χωρίς έγκυρη όψη: μπήκε ως θέμα χωρίς 3D' }]);
  // και ξαναεξάγεται χωρίς σφάλμα (ίδια μορφή με την είσοδο του bcfzip)
  assert.ok(bcfzip(r.themata).length > 0);
});

test('round-trip: ορθογώνια κάμερα και «Θέμα μοντέλου» (εξάγεται ως Πρόβλημα)', async () => {
  const orth = { ...opsi, bcf: { ...opsi.bcf, perspective_camera: undefined, orthogonal_camera: { ...opsi.bcf.perspective_camera, field_of_view: undefined, view_to_world_scale: 25 } } };
  delete orth.bcf.perspective_camera;
  const t = themaDiorthosis({ titlos: 'Ορθό', stoixeia: [G1], opsi: orth, syggrafeas: 'Γ', ypefthynos: 'Α', guid: GUID, guidOpsis: GOPSI, dimiourgia: '2026-12-20T10:00:00.000Z' });
  const palio = egkyroThema3d({ ...t, thema: { ...t.thema, typos: 'Θέμα μοντέλου' } });
  const [a] = (await eisagogiBcf(bcfzip([palio]), EP)).themata;
  assert.equal(a.opseis[0].opsi.bcf.orthogonal_camera.view_to_world_scale, 25);
  assert.equal(a.opseis[0].opsi.bcf.perspective_camera, undefined);
  assert.equal(a.thema.typos, 'Πρόβλημα');
});

test('zip με DEFLATE (Revit / BIMcollab / Solibri) διαβάζεται ίδιο με το STORE', async () => {
  const store = await diavaseZip(bcfzip([thema3d]));
  const z = zipDeflate([...store].map(([onoma, dedomena]) => ({ onoma, dedomena })));
  const r = await eisagogiBcf(z, EP);
  assert.deepEqual(r.themata, (await eisagogiBcf(bcfzip([thema3d]), EP)).themata);
  assert.deepEqual(await diavaseZip(z), store);
});

test('BCF 2.1 (Viewpoints / Comment στο Markup, Labels χωρίς περιτύλιγμα, GUID με {}), αγγλικές τιμές, ξένος υπεύθυνος, χωρίς ζώνη ώρας', async () => {
  const T = 'C0FFEE00-1234-4ABC-9DEF-0123456789AB', V = 'ABCDEF01-2345-4678-9ABC-DEF012345678', K = '0BADF00D-0000-4000-8000-000000000001';
  const markup = `<?xml version="1.0" encoding="utf-8"?>
<Markup xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <Topic Guid="${T}" TopicType="Clash" TopicStatus="In Progress">
    <ReferenceLink>https://example.org/a</ReferenceLink>
    <ReferenceLink>file:///C:/x</ReferenceLink>
    <Title><![CDATA[Δοκός <> σωλήνας]]></Title>
    <Priority>Critical</Priority>
    <Labels>Δομικά</Labels>
    <CreationDate>2020-05-01T10:00:00</CreationDate>
    <CreationAuthor>someone@example.org</CreationAuthor>
    <AssignedTo>mep@example.org</AssignedTo>
    <Description>Γραμμή &amp; &#x3A9; &#937;</Description>
  </Topic>
  <Comment Guid="{${K}}">
    <Date>2020-05-02T11:00:00+02:00</Date>
    <Author>BIMcollab</Author>
    <Comment>Ok</Comment>
    <Viewpoint Guid="${V}"/>
  </Comment>
  <Viewpoints Guid="${V}">
    <Viewpoint>viewpoint.bcfv</Viewpoint>
    <Snapshot>snapshot.jpg</Snapshot>
  </Viewpoints>
</Markup>`;
  const vp = `<?xml version="1.0"?>
<VisualizationInfo Guid="${V}">
  <Components>
    <Selection><Component IfcGuid="${G1}"/><Component IfcGuid="xx"/></Selection>
    <Visibility DefaultVisibility="true"/>
  </Components>
  <PerspectiveCamera>
    <CameraViewPoint><X>1</X><Y>2</Y><Z>3</Z></CameraViewPoint>
    <CameraDirection><X>0</X><Y>1</Y><Z>0</Z></CameraDirection>
    <CameraUpVector><X>0</X><Y>0</Y><Z>1</Z></CameraUpVector>
    <FieldOfView>60</FieldOfView>
  </PerspectiveCamera>
</VisualizationInfo>`;
  const z = zipDeflate([
    { onoma: 'bcf.version', dedomena: VERSION('2.1') },
    { onoma: `${T}/`, dedomena: '' },
    { onoma: `${T}/markup.bcf`, dedomena: markup },
    { onoma: `${T}/viewpoint.bcfv`, dedomena: vp },
    { onoma: `${T}/snapshot.jpg`, dedomena: new Uint8Array([0xff, 0xd8, 0xff]) },
  ]);
  const r = await eisagogiBcf(z, { orofos: '1', ypefthynos: 'Η/Μ' });
  assert.equal(r.ekdosi, '2.1');
  assert.deepEqual(r.aporrifthikan, []);
  const [a] = r.themata;
  const t = a.thema;
  assert.equal(t.guid, T.toLowerCase());
  assert.equal(t.typos, 'Σύγκρουση');
  assert.equal(t.katastasi, 'Σε εξέλιξη');
  assert.equal(t.sovarotita, 'Κρίσιμο');
  assert.equal(t.ypefthynos, 'Η/Μ', 'ξένος υπεύθυνος → προεπιλογή');
  assert.equal(t.titlos, 'Δοκός <> σωλήνας');
  assert.equal(t.perigrafi, 'Γραμμή & Ω Ω');
  assert.equal(t.dimiourgia, '2020-05-01T10:00:00.000Z');
  assert.deepEqual(t.kanonas, { kodikos: 'Δομικά', arthro: 'Δομικά', syndesmoi: ['https://example.org/a'] });
  assert.deepEqual(t.stoixeia, [G1]);
  assert.equal(a.opseis[0].guid, V.toLowerCase());
  assert.equal(a.opseis[0].stigmiotypo, null);
  assert.equal(a.opseis[0].opsi.bcf.perspective_camera.aspect_ratio, 1, 'BCF 2.1 χωρίς AspectRatio');
  assert.deepEqual(a.sxolia, [{ guid: K.toLowerCase(), syggrafeas: 'BIMcollab', imerominia: '2020-05-02T11:00:00+02:00', keimeno: 'Ok', opsi: V.toLowerCase() }]);
  const m = r.proeidopoiiseis.map(p => p.minima).join('\n');
  assert.match(m, /ο υπεύθυνος «mep@example\.org» άγνωστο/);
  assert.match(m, /file:\/\/\/C:\/x/);
  assert.match(m, /δεν είναι PNG/);
  assert.match(m, /1 επιλεγμένα στοιχεία χωρίς έγκυρο IfcGuid/);
  assert.ok(r.proeidopoiiseis.every(p => p.guid === T.toLowerCase()));
});

test('BCF μέσα σε φάκελο του zip διαβάζεται· άγνωστη έκδοση, χωρίς bcf.version ή όχι zip ⇒ σφάλμα', async () => {
  const store = await diavaseZip(bcfzip([evrima]));
  const mesa = zipStore([...store].map(([onoma, dedomena]) => ({ onoma: `Εξαγωγή/${onoma}`, dedomena })));
  assert.deepEqual((await eisagogiBcf(mesa, EP)).themata, [{ ...evrima, stoixeia: [] }]);
  await assert.rejects(eisagogiBcf(zipStore([{ onoma: 'bcf.version', dedomena: enc.encode(VERSION('4.0')) }]), EP), /άγνωστη έκδοση BCF «4\.0»/);
  await assert.rejects(eisagogiBcf(zipStore([{ onoma: 'x.txt', dedomena: enc.encode('x') }]), EP), /λείπει το bcf\.version/);
  await assert.rejects(eisagogiBcf(enc.encode('όχι zip, απλό κείμενο αρκετά μεγάλο'), EP), SfalmaBcf);
  await assert.rejects(eisagogiBcf(bcfzip([evrima]), {}), /όροφος/);
  await assert.rejects(eisagogiBcf(bcfzip([evrima]), { orofos: '1', ypefthynos: 'Χ' }), /υπεύθυνος/);
});

test('diavaseZip: κακό CRC, επικίνδυνα ονόματα (zip slip), κρυπτογράφηση, διπλά ονόματα ⇒ σφάλμα', async () => {
  const v = { onoma: 'bcf.version', dedomena: VERSION('3.0') };
  await assert.rejects(diavaseZip(zipDeflate([v], { lathosCrc: true })), /λάθος CRC «bcf\.version»/);
  for (const onoma of ['../x', 'a/../../x', '/etc/x', 'a\\b', 'C:/x', './x']) {
    await assert.rejects(diavaseZip(zipDeflate([v, { onoma, dedomena: 'x' }])), /μη ασφαλές όνομα/, onoma);
  }
  await assert.rejects(diavaseZip(zipDeflate([v], { flags: 0x0801 })), /κρυπτογραφημένο/);
  await assert.rejects(diavaseZip(zipDeflate([v, v])), /διπλό αρχείο/);
  // κομμένη / χαλασμένη συμπίεση
  const z = zipDeflate([{ onoma: 'a', dedomena: 'αβγ'.repeat(200) }]);
  z[30 + 1 + 2] ^= 0xff;
  await assert.rejects(diavaseZip(z), SfalmaBcf);
});

test('diavaseZip: zip bomb — αρχείο που αποσυμπιέζεται σε περισσότερα από όσα δηλώνει κόβεται', async () => {
  const z = zipDeflate([{ onoma: 'a', dedomena: new Uint8Array(100_000) }]);
  const dv = new DataView(z.buffer), kentriko = z.length - 22 - (46 + 1);
  dv.setUint32(22, 10, true); dv.setUint32(kentriko + 24, 10, true);   // δηλώνει 10 bytes
  await assert.rejects(diavaseZip(z), /μεγαλύτερο από όσο δηλώνει/);
});

test('θέματα που δεν διαβάζονται απορρίπτονται με λόγο· τα υπόλοιπα μπαίνουν (καμία σιωπηλή απώλεια)', async () => {
  const store = await diavaseZip(bcfzip([evrima]));
  const kako = (onoma, markup) => [{ onoma: `${onoma}/markup.bcf`, dedomena: enc.encode(markup) }];
  const z = zipStore([
    ...[...store].map(([onoma, dedomena]) => ({ onoma, dedomena })),
    ...kako('a1', '<Markup><Topic Guid="όχι-guid"><Title>x</Title></Topic></Markup>'),
    ...kako('a2', '<Markup><Topic Guid="22222222-2222-4222-8222-222222222222"><CreationDate>2020-01-01T00:00:00Z</CreationDate></Topic></Markup>'),
    ...kako('a3', '<Markup><Topic Guid="33333333-3333-4333-8333-333333333333"><Title>x &foo; y</Title></Topic></Markup>'),
    ...kako('a4', '<!DOCTYPE x [<!ENTITY a "b">]><Markup/>'),
    ...kako('a5', `<Markup><Topic Guid="${GEV.toUpperCase()}"><Title>Διπλό</Title><CreationDate>2020-01-01T00:00:00Z</CreationDate></Topic></Markup>`),
    ...kako('a6', '<Markup><Topic Guid="66666666-6666-4666-8666-666666666666"><Title>x</Title></Topic></Markup>'),
  ]);
  const r = await eisagogiBcf(z, EP);
  assert.deepEqual(r.themata, [{ ...evrima, stoixeia: [] }]);
  const logoi = Object.fromEntries(r.aporrifthikan.map(a => [a.fakelos, a.logos]));
  assert.match(logoi.a1, /μη έγκυρο Guid/);
  assert.match(logoi.a2, /τίτλο/);
  assert.match(logoi.a3, /άγνωστη οντότητα XML &foo;/);
  assert.match(logoi.a4, /DOCTYPE/);
  assert.match(logoi.a5, /διπλό θέμα/);
  assert.match(logoi.a6, /CreationDate/);
  assert.equal(r.aporrifthikan.length, 6);
});

test('όψη: χωρίς κάμερα ή με λάθος συντεταγμένες ⇒ θέμα χωρίς 3D με προειδοποίηση· λείπει αρχείο ⇒ προειδοποίηση', async () => {
  assert.equal(opsiApoViewpoint('<VisualizationInfo Guid="x"/>', EP).opsi, null);
  assert.match(opsiApoViewpoint('<VisualizationInfo><PerspectiveCamera><CameraViewPoint><X>a</X></CameraViewPoint></PerspectiveCamera></VisualizationInfo>', EP).logos, /κάμερα/);
  assert.throws(() => opsiApoViewpoint('<Markup/>', EP), /VisualizationInfo/);
  const store = await diavaseZip(bcfzip([thema3d]));
  store.delete(`${GUID}/${GOPSI}.bcfv`);
  const r = await eisagogiBcf(zipStore([...store].map(([onoma, dedomena]) => ({ onoma, dedomena }))), EP);
  assert.deepEqual(r.themata, [egkyroThema({ ...thema3d.thema, stoixeia: [] })]);   // τα στοιχεία ζούσαν στο viewpoint που λείπει
  const m = r.proeidopoiiseis.map(p => p.minima);
  assert.ok(m.includes(`λείπει το αρχείο όψης «${GOPSI}.bcfv»`));
  assert.ok(m.includes('σχόλιο έδειχνε όψη που δεν μπήκε: κρατήθηκε χωρίς όψη'));
  assert.ok(m.includes('1 σχόλια δεν μπήκαν (μόνο τα θέματα 3D έχουν συζήτηση)'));
});

test('diavaseXml: attributes με > και εισαγωγικά, CDATA, σχόλια, namespace, οντότητες· κακό XML ⇒ σφάλμα', () => {
  const r = diavaseXml('\uFEFF<?xml version="1.0"?><!-- σχ --><bcf:A x=\'1 > 0\' y="&quot;&lt;&#65;"><B>κ<![CDATA[<&>]]>λ</B><C/></bcf:A>');
  assert.equal(r.n, 'A');
  assert.deepEqual(r.a, { x: '1 > 0', y: '"<A' });
  assert.equal(r.c[0].t, 'κ<&>λ');
  assert.equal(r.c[1].n, 'C');
  for (const kako of ['<A><B></A>', '<A>', '<A></A><B/>', '<A x=1/>', '<A>&#xD800;</A>', '<A>&amp</A>', '']) assert.throws(() => diavaseXml(kako), SfalmaBcf, kako);
});
