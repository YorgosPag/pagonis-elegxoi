// ΘΕΜ-01 (#61), φάση 1: θέμα διόρθωσης από το 3D = BCF 3.0 Topic + Viewpoint + Comment, φωνή, προσαρμογέας του v3.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  EKDOSI_THEMATOS_3D, KATASTASI_EGKRISIS, arxeiaThematos, egkyroThema3d, mporeiNaOrisei, prosthikiSxoliou, themaDiorthosis, viewpointXml,
} from '../../public/v3/themata_bcf.js';
import { markupXml, etiketaThematos } from '../../public/v3/themata.js';
import { ENDEIXI_PAROXOS, ENDEIXI_TOPIKA, anagnorisiFonis, enoseKeimeno, ypostirixiFonis } from '../../public/v3/foni.js';
import { prosarmogeasV3 } from '../../public/v3/prosarmogeas_v3.js';

const G1 = '2O2Fr$t4X7Zf8NOew3FLOH', G2 = '0K7w_3XnL1qB9sZ2yV4mTa', G3 = '1aB2cD3eF4gH5iJ6kL7mN8';
const GUID = '3f2b8c1e-5d4a-4b6f-9a7e-0c1d2e3f4a5b', GOPSI = '9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a', GSX = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const PNG = 'data:image/png;base64,iVBORw0KGgo=';

const opsi = (kamera = 'orth') => ({
  v: 1, onoma: 'Θέμα', gramma: null, orofos: '5', leitourgia: 'upto',
  tomi: { orizontia: true, ypsos: 1.2, anapodiOrizontias: false, katheti: null, metra: null, anapodi: false, kouti: null },
  oria: { min: [0, 0, 0], max: [10, 3, 10] }, apostasi_stoxou: 12,
  bcf: {
    ...(kamera === 'orth'
      ? { orthogonal_camera: { camera_view_point: { x: 1, y: -2, z: 3 }, camera_direction: { x: 0, y: 0, z: -1 }, camera_up_vector: { x: 0, y: 1, z: 0 }, view_to_world_scale: 8, aspect_ratio: 1.5 } }
      : { perspective_camera: { camera_view_point: { x: 1, y: -2, z: 3 }, camera_direction: { x: 0, y: 1, z: 0 }, camera_up_vector: { x: 0, y: 0, z: 1 }, field_of_view: 50, aspect_ratio: 1.5 } }),
    clipping_planes: [{ location: { x: 0, y: 0, z: 1.2 }, direction: { x: 0, y: 0, z: 1 } }],
    components: { visibility: { default_visibility: true, exceptions: [{ ifc_guid: G3 }] } },
  },
});
const neo = (allagi = {}) => themaDiorthosis({
  titlos: 'Μετακίνηση φρεατίου ΣΤ-Λ3', entoli: 'Μετακίνησε το φρεάτιο 30 εκ. ανατολικά <ώστε> να μη χτυπά το δοκάρι & τον τοίχο.',
  stoixeia: [G1, G2, G1], opsi: opsi(), stigmiotypo: PNG, syggrafeas: 'Γιώργος', ypefthynos: 'Α', akinito: 'A-DI-2.03',
  guid: GUID, guidOpsis: GOPSI, dimiourgia: '2026-12-20T10:00:00.000Z', ...allagi,
});

// xs:sequence του visinfo.xsd / markup.xsd (buildingSMART/BCF-XML, release_3_0)
const SEIRA_VIS = ['Components', 'OrthogonalCamera', 'PerspectiveCamera', 'Lines', 'ClippingPlanes', 'Bitmaps'];
const SEIRA_COMP = ['Selection', 'Visibility', 'Coloring'];
const SEIRA_KAM = ['CameraViewPoint', 'CameraDirection', 'CameraUpVector', 'ViewToWorldScale', 'FieldOfView', 'AspectRatio'];
const SEIRA_TOPIC = ['ReferenceLinks', 'Title', 'Priority', 'Index', 'Labels', 'CreationDate', 'CreationAuthor', 'ModifiedDate', 'ModifiedAuthor',
  'DueDate', 'AssignedTo', 'Stage', 'Description', 'BimSnippet', 'DocumentReferences', 'RelatedTopics', 'Comments', 'Viewpoints'];
const SEIRA_COMMENT = ['Date', 'Author', 'Comment', 'Viewpoint', 'ModifiedDate', 'ModifiedAuthor'];
const SEIRA_VP = ['Viewpoint', 'Snapshot', 'Index'];
const paidia = (s, n) => [...s.matchAll(new RegExp(`^ {${n}}<([A-Za-z]+)[ >/]`, 'gm'))].map(m => m[1]);
const stiSeira = (onomata, seira) => onomata.every((x, i) => seira.includes(x) && (i === 0 || seira.indexOf(onomata[i - 1]) <= seira.indexOf(x)));

test('νέα εντολή διόρθωσης: στοιχεία (μοναδικά), όψη, στιγμιότυπο, ακίνητο· Ανοιχτό, κανόνας ΘΕΜ-01', () => {
  const t = neo();
  assert.equal(t.v, EKDOSI_THEMATOS_3D);
  assert.deepEqual(t.thema.stoixeia, [G1, G2]);
  assert.equal(t.thema.katastasi, 'Ανοιχτό');
  assert.equal(t.thema.typos, 'Πρόβλημα');
  assert.equal(t.thema.sovarotita, 'Σημαντικό');
  assert.equal(t.thema.kanonas.kodikos, 'ΘΕΜ-01');
  assert.equal(t.opseis.length, 1);
  assert.equal(t.opseis[0].guid, GOPSI);
  assert.equal(t.opseis[0].stigmiotypo, PNG);
  assert.equal(t.akinito, 'A-DI-2.03');
  assert.deepEqual(egkyroThema3d(t), t, 'ό,τι βγαίνει ξαναπερνά τον έλεγχο ίδιο');
});

test('μεταλλάξεις: θέμα χωρίς στοιχείο ή χωρίς όψη ΔΕΝ περνά', () => {
  assert.equal(neo({ stoixeia: [] }), null, 'χωρίς στοιχείο');
  assert.equal(neo({ stoixeia: undefined }), null, 'χωρίς λίστα στοιχείων');
  assert.equal(neo({ stoixeia: ['ΦΡΕΑΤΙΟ_ΣΤ-Λ3'] }), null, 'στοιχείο χωρίς IfcGuid');
  assert.equal(neo({ opsi: null }), null, 'χωρίς όψη');
  assert.equal(neo({ opsi: { ...opsi(), bcf: { ...opsi().bcf, orthogonal_camera: undefined } } }), null, 'όψη χωρίς κάμερα');
  assert.equal(neo({ titlos: '  ' }), null, 'χωρίς τίτλο');
  assert.equal(neo({ ypefthynos: 'Χ' }), null, 'άγνωστη ειδικότητα');
  assert.equal(neo({ sovarotita: 'Τεράστιο' }), null, 'άγνωστη σοβαρότητα');
  assert.equal(neo({ stigmiotypo: 'data:image/jpeg;base64,AAAA' }), null, 'στιγμιότυπο όχι PNG');
  assert.equal(neo({ stigmiotypo: 'data:image/png;base64,' + 'A'.repeat(1_000_001) }), null, 'στιγμιότυπο πάνω από το όριο');
  const t = neo();
  assert.equal(egkyroThema3d({ ...t, opseis: [] }), null, 'αφαιρέθηκε η όψη');
  assert.equal(egkyroThema3d({ ...t, thema: { ...t.thema, stoixeia: [] } }), null, 'αφαιρέθηκαν τα στοιχεία');
  assert.equal(egkyroThema3d({ ...t, opseis: [t.opseis[0], t.opseis[0]] }), null, 'διπλή όψη');
  assert.equal(egkyroThema3d({ ...t, v: 2 }), null, 'άλλη έκδοση');
  const kakiOrat = opsi(); kakiOrat.bcf.components.visibility.exceptions = [{ ifc_guid: 'όχι-ifc' }];
  assert.equal(neo({ opsi: kakiOrat }), null, 'ορατότητα με στοιχείο χωρίς IfcGuid');
  assert.ok(neo({ stigmiotypo: null }), 'χωρίς στιγμιότυπο: επιτρέπεται');
});

test('δικαίωμα: χωρίς πρόσβαση τίποτα· «Κλειστό» (έγκριση) μόνο όποιος εγκρίνει (μετάλλαξη: λάθος δικαίωμα)', () => {
  assert.equal(KATASTASI_EGKRISIS, 'Κλειστό');
  assert.equal(mporeiNaOrisei('Σε εξέλιξη', {}), false);
  assert.equal(mporeiNaOrisei('Κλειστό', { egkrinei: true }), false, 'έγκριση χωρίς πρόσβαση στο έργο');
  assert.equal(mporeiNaOrisei('Σε εξέλιξη', { prosvasi: true }), true);
  assert.equal(mporeiNaOrisei('Προς έλεγχο', { prosvasi: true }), true);
  assert.equal(mporeiNaOrisei('Κλειστό', { prosvasi: true }), false);
  assert.equal(mporeiNaOrisei('Κλειστό', { prosvasi: true, egkrinei: 'ναι' }), false, 'μόνο το true μετρά');
  assert.equal(mporeiNaOrisei('Κλειστό', { prosvasi: true, egkrinei: true }), true);
  // έξοδος από το «Κλειστό» = ακύρωση της έγκρισης: μόνο όποιος εγκρίνει
  assert.equal(mporeiNaOrisei('Ανοιχτό', { prosvasi: true, apo: 'Κλειστό' }), false, 'Κλειστό → Ανοιχτό χωρίς έγκριση');
  assert.equal(mporeiNaOrisei('Σε εξέλιξη', { prosvasi: true, egkrinei: 'ναι', apo: 'Κλειστό' }), false);
  assert.equal(mporeiNaOrisei('Ανοιχτό', { prosvasi: true, egkrinei: true, apo: 'Κλειστό' }), true, 'Κλειστό → Ανοιχτό με έγκριση');
  assert.equal(mporeiNaOrisei('Προς έλεγχο', { prosvasi: true, apo: 'Σε εξέλιξη' }), true);
  // άγνωστη κατάσταση = όχι, ακόμη και με πρόσβαση και έγκριση
  for (const k of ['Άγνωστη', '', null, undefined, 'κλειστό']) assert.equal(mporeiNaOrisei(k, { prosvasi: true, egkrinei: true }), false, String(k));
});

test('viewpoint.bcfv: σειρά του visinfo.xsd, Selection = στοιχεία, Visibility, ορθή κάμερα, ClippingPlanes', () => {
  const x = viewpointXml({ guid: GOPSI, opsi: opsi(), epilegmena: [G1, G2, G1] });
  assert.match(x, /^<\?xml version="1.0" encoding="UTF-8"\?>\n<VisualizationInfo Guid="9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a">/);
  assert.deepEqual(paidia(x, 1), ['Components', 'OrthogonalCamera', 'ClippingPlanes']);
  assert.ok(stiSeira(paidia(x, 1), SEIRA_VIS));
  assert.deepEqual(paidia(x, 2).slice(0, 2), ['Selection', 'Visibility']);
  assert.ok(stiSeira(paidia(x, 2).slice(0, 2), SEIRA_COMP));
  const sel = x.slice(x.indexOf('<Selection>'), x.indexOf('</Selection>'));
  assert.deepEqual([...sel.matchAll(/IfcGuid="([^"]+)"/g)].map(m => m[1]), [G1, G2], 'μοναδικά');
  assert.match(x, /<Visibility DefaultVisibility="true">\n {3}<Exceptions>\n {4}<Component IfcGuid="1aB2cD3eF4gH5iJ6kL7mN8"\/>/);
  const kam = x.slice(x.indexOf('<OrthogonalCamera>'), x.indexOf('</OrthogonalCamera>'));
  const kamPaidia = [...kam.matchAll(/^ {2}<([A-Za-z]+)>/gm)].map(m => m[1]);
  assert.deepEqual(kamPaidia, ['CameraViewPoint', 'CameraDirection', 'CameraUpVector', 'ViewToWorldScale', 'AspectRatio']);
  assert.ok(stiSeira(kamPaidia, SEIRA_KAM));
  assert.match(kam, /<CameraViewPoint>\n {3}<X>1<\/X>\n {3}<Y>-2<\/Y>\n {3}<Z>3<\/Z>/);
  assert.match(x, /<ClippingPlane>\n {3}<Location>[\s\S]*<Z>1.2<\/Z>[\s\S]*<Direction>/);
  assert.equal((x.match(/<[A-Za-z]+[ >]/g) || []).length, (x.match(/<\/[A-Za-z]+>|\/>/g) || []).length, 'ισορροπημένες ετικέτες');
});

test('viewpoint.bcfv: προοπτική κάμερα με FieldOfView· χωρίς τομή ούτε επιλογή, μόνο τα υποχρεωτικά', () => {
  const o = opsi('persp'); o.bcf.clipping_planes = []; o.bcf.components.visibility.exceptions = [];
  const x = viewpointXml({ guid: GOPSI, opsi: o });
  assert.deepEqual(paidia(x, 1), ['Components', 'PerspectiveCamera']);
  assert.deepEqual(paidia(x, 2), ['Visibility', 'CameraViewPoint', 'CameraDirection', 'CameraUpVector', 'FieldOfView', 'AspectRatio']);
  assert.match(x, /<Visibility DefaultVisibility="true">\n {2}<\/Visibility>/);
  assert.match(x, /<FieldOfView>50<\/FieldOfView>/);
  assert.doesNotMatch(x, /Selection|Exceptions|ClippingPlanes/);
});

test('viewpoint.bcfv: ποτέ αρχείο εκτός σχήματος (μεταλλάξεις)', () => {
  assert.throws(() => viewpointXml({ guid: 'ΟΧΙ', opsi: opsi() }), /όψη/);
  assert.throws(() => viewpointXml({ guid: GOPSI, opsi: null }), /όψη/);
  assert.throws(() => viewpointXml({ guid: GOPSI, opsi: opsi(), epilegmena: ['ΦΡΕΑΤΙΟ_ΣΤ-Λ3'] }), /IfcGuid/);
  const p = opsi('persp'); p.bcf.perspective_camera.field_of_view = 180;
  assert.throws(() => viewpointXml({ guid: GOPSI, opsi: p }), /κάμερα/);
  const a = opsi(); a.bcf.orthogonal_camera.aspect_ratio = -1;
  assert.throws(() => viewpointXml({ guid: GOPSI, opsi: a }), /κάμερα/);
});

test('gid = λίστα (ενωμένα κομμάτια, #147): κάθε GlobalId ένα Component· ποτέ λίστα ως IfcGuid', async () => {
  const x = viewpointXml({ guid: GOPSI, opsi: opsi(), epilegmena: [[G1, G2], G1] });
  const sel = x.slice(x.indexOf('<Selection>'), x.indexOf('</Selection>'));
  assert.deepEqual([...sel.matchAll(/IfcGuid="([^"]+)"/g)].map(m => m[1]), [G1, G2]);
  assert.doesNotMatch(x, /IfcGuid="[^"]*,/, 'καμία λίστα με κόμματα');
  assert.throws(() => viewpointXml({ guid: GOPSI, opsi: opsi(), epilegmena: [[G1, 'ΟΧΙ_GUID']] }), /IfcGuid/);
  assert.deepEqual(neo({ stoixeia: [[G1, G2], G2] }).thema.stoixeia, [G1, G2]);
  const v3 = {
    epilogi: { epilegmena: () => [{ orofos: '5', id: 0 }, { orofos: '5', id: 1 }, { orofos: '5', id: 2 }] },
    stoixeia: () => [{ gid: [G1, G2] }, { gid: [] }, { gid: G3 }],
  };
  assert.deepEqual(prosarmogeasV3(v3).epilegmena(), { gid: [G1, G2, G3], xoris_gid: 1 });
  // Visibility: η όψη δέχεται ΕΝΑ GlobalId ανά εξαίρεση (logiki.egkyriOpsi)· λίστα = μη έγκυρη όψη, όχι λίστα στο αρχείο
  const o = opsi(); o.bcf.components.visibility.exceptions = [{ ifc_guid: [G1, G2] }];
  assert.throws(() => viewpointXml({ guid: GOPSI, opsi: o }), /όψη/);
});

test('συζήτηση: νέο σχόλιο (BCF Comment), το παλιό θέμα δεν αλλάζει· σχόλιο σε όψη που δεν υπάρχει δεν περνά', () => {
  const t = neo();
  const t2 = prosthikiSxoliou(t, { keimeno: 'Έγινε στη ΔΟΚΙΜΗ.', syggrafeas: 'Λωρίδα Β', opsi: GOPSI, guid: GSX, imerominia: '2026-12-20T11:00:00Z' });
  assert.equal(t.sxolia.length, 0);
  assert.deepEqual(t2.sxolia, [{ guid: GSX, syggrafeas: 'Λωρίδα Β', imerominia: '2026-12-20T11:00:00Z', keimeno: 'Έγινε στη ΔΟΚΙΜΗ.', opsi: GOPSI }]);
  assert.equal(prosthikiSxoliou(t, { keimeno: 'x', syggrafeas: 'y', opsi: GSX, guid: GSX, imerominia: '2026-12-20T11:00:00Z' }), null);
  assert.equal(prosthikiSxoliou(t, { keimeno: ' ', syggrafeas: 'y', guid: GSX, imerominia: '2026-12-20T11:00:00Z' }), null);
  assert.equal(prosthikiSxoliou(t, { keimeno: 'x', syggrafeas: 'y', guid: GSX, imerominia: '20/12/2026' }), null);
});

test('markup.bcf: Comments και Viewpoints ΜΕΣΑ στο Topic, στη σειρά του markup.xsd, με αναφορές αρχείων', () => {
  const t = prosthikiSxoliou(neo(), { keimeno: 'Ναι <αλλά> & …', syggrafeas: 'Λωρίδα Β', opsi: GOPSI, guid: GSX, imerominia: '2026-12-20T11:00:00Z' });
  const [markup, bcfv, png] = arxeiaThematos(t);
  assert.equal(markup.onoma, `${GUID}/markup.bcf`);
  assert.equal(bcfv.onoma, `${GUID}/${GOPSI}.bcfv`);
  assert.deepEqual(png, { onoma: `${GUID}/${GOPSI}.png`, dataUrl: PNG });
  const x = markup.keimeno, topic = paidia(x, 2);
  assert.ok(stiSeira(topic, SEIRA_TOPIC), topic.join(','));
  assert.deepEqual(topic.slice(-3), ['Description', 'Comments', 'Viewpoints']);
  assert.match(x, /<Description>Μετακίνησε το φρεάτιο 30 εκ\. ανατολικά &lt;ώστε&gt; να μη χτυπά το δοκάρι &amp; τον τοίχο\.<\/Description>/);
  const sx = paidia(x, 4).slice(0, 4);
  assert.deepEqual(sx, ['Date', 'Author', 'Comment', 'Viewpoint']);
  assert.ok(stiSeira(sx, SEIRA_COMMENT));
  assert.match(x, /<Comment>Ναι &lt;αλλά&gt; &amp; …<\/Comment>\n {4}<Viewpoint Guid="9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a"\/>/);
  const vp = x.slice(x.indexOf('<Viewpoints>'));
  const vpPaidia = [...vp.matchAll(/^ {4}<([A-Za-z]+)>/gm)].map(m => m[1]);
  assert.deepEqual(vpPaidia, ['Viewpoint', 'Snapshot', 'Index']);
  assert.ok(stiSeira(vpPaidia, SEIRA_VP));
  assert.match(vp, /<ViewPoint Guid="9d8c7b6a-[^"]+">\n {4}<Viewpoint>9d8c7b6a-[^<]+\.bcfv<\/Viewpoint>\n {4}<Snapshot>9d8c7b6a-[^<]+\.png<\/Snapshot>\n {4}<Index>0<\/Index>/);
  assert.match(bcfv.keimeno, /<Selection>\n {3}<Component IfcGuid="2O2Fr\$t4X7Zf8NOew3FLOH"\/>/);
});

test('markup.bcf: χωρίς στιγμιότυπο δεν αναφέρεται .png· χωρίς όψεις/σχόλια μένει όπως στο ΣΥΝ-01', () => {
  const t = neo({ stigmiotypo: null });
  const arxeia = arxeiaThematos(t);
  assert.equal(arxeia.length, 2);
  assert.doesNotMatch(arxeia[0].keimeno, /Snapshot/);
  assert.equal(markupXml(t.thema), markupXml(t.thema, {}));
  assert.doesNotMatch(markupXml(t.thema), /Comments|Viewpoints/);
  assert.throws(() => markupXml(t.thema, { sxolia: [{ guid: GSX, syggrafeas: 'x', imerominia: '2026-12-20T11:00:00Z', keimeno: 'x', opsi: GOPSI }] }), /σχόλιο/);
  assert.throws(() => markupXml(t.thema, { opseis: [{ guid: 'όχι' }] }), /όψη/);
  assert.throws(() => arxeiaThematos({ ...t, opseis: [] }), /χωρίς στοιχείο ή όψη/);
});

// ---- φωνή (Web Speech API) με ψεύτικο SpeechRecognition

function pseytikoSR({ topika = true } = {}) {
  const ftiaxtikan = [];
  class SR {
    constructor() { ftiaxtikan.push(this); this.xekinise = 0; this.stamatise = 0; if (topika) this.processLocally = false; }
    start() { this.xekinise++; }
    stop() { this.stamatise++; this.onend?.(); }
  }
  return { SR, ftiaxtikan };
}
const apotelesma = (...k) => ({ resultIndex: 0, results: k.map(([t, telikο]) => Object.assign([{ transcript: t }], { isFinal: telikο })) });

test('φωνή: χωρίς υποστήριξη → null (το κουμπί κρύβεται, χωρίς σφάλμα)', () => {
  assert.equal(ypostirixiFonis({}), null);
  assert.equal(ypostirixiFonis(undefined), null);
  assert.equal(anagnorisiFonis({ parathyro: {} }), null);
  const { SR } = pseytikoSR();
  assert.equal(ypostirixiFonis({ webkitSpeechRecognition: SR }), SR, 'Chrome / Edge / Safari με πρόθεμα');
});

test('φωνή: ελληνικά, τοπικά όπου γίνεται, ενδιάμεσο + τελικό κείμενο, ένδειξη για τον ήχο', () => {
  const { SR, ftiaxtikan } = pseytikoSR();
  const keimena = []; let teli = 0;
  const f = anagnorisiFonis({ parathyro: { SpeechRecognition: SR }, oteKeimeno: k => keimena.push(k), oteTelos: () => teli++ });
  f.arxise();
  const r = ftiaxtikan[0];
  assert.equal(r.lang, 'el-GR');
  assert.equal(r.processLocally, true);
  assert.equal(f.topika, true);
  assert.equal(f.endeixi, ENDEIXI_TOPIKA);
  r.onresult(apotelesma(['μετακίνησε το', true], ['φρεάτιο', false]));
  assert.deepEqual(keimena.at(-1), { telika: 'μετακίνησε το', endiamesa: 'φρεάτιο' });
  f.stamata();
  assert.equal(r.stamatise, 1);
  assert.equal(teli, 1);
});

test('φωνή: όπου δεν γίνεται τοπικά, ξαναδοκιμάζει ΜΙΑ φορά μέσω του παρόχου και το λέει η ένδειξη', () => {
  const { SR, ftiaxtikan } = pseytikoSR();
  const sfalmata = []; let teli = 0;
  const f = anagnorisiFonis({ parathyro: { SpeechRecognition: SR }, oteSfalma: m => sfalmata.push(m), oteTelos: () => teli++ });
  f.arxise();
  ftiaxtikan[0].onerror({ error: 'language-not-supported' });
  ftiaxtikan[0].onend();
  assert.equal(ftiaxtikan.length, 2);
  assert.equal(ftiaxtikan[1].processLocally, false);
  assert.equal(ftiaxtikan[1].xekinise, 1);
  assert.equal(f.topika, false);
  assert.equal(f.endeixi, ENDEIXI_PAROXOS);
  assert.equal(teli, 0, 'το τέλος της πρώτης προσπάθειας δεν μετρά');
  assert.deepEqual(sfalmata, []);
  ftiaxtikan[1].onerror({ error: 'not-allowed' });
  assert.deepEqual(sfalmata, ['Δεν δόθηκε άδεια για το μικρόφωνο.']);
  assert.equal(ftiaxtikan.length, 2, 'όχι δεύτερη ξαναδοκιμή');
});

test('φωνή: φυλλομετρητής χωρίς processLocally → πάροχος από την αρχή', () => {
  const { SR, ftiaxtikan } = pseytikoSR({ topika: false });
  const f = anagnorisiFonis({ parathyro: { webkitSpeechRecognition: SR } });
  f.arxise();
  assert.equal('processLocally' in ftiaxtikan[0], false);
  assert.equal(f.endeixi, ENDEIXI_PAROXOS);
});

test('φωνή: το νέο κείμενο μπαίνει στο τέλος του υπάρχοντος', () => {
  assert.equal(enoseKeimeno('Μετακίνησε', ' το φρεάτιο '), 'Μετακίνησε το φρεάτιο');
  assert.equal(enoseKeimeno('', 'κάτι'), 'κάτι');
  assert.equal(enoseKeimeno('κάτι ', ''), 'κάτι');
  assert.equal(enoseKeimeno(null, undefined), '');
});

// ---- προσαρμογέας του v3

test('προσαρμογέας v3: IfcGuid των επιλεγμένων (μοναδικά), μέτρηση χωρίς GlobalId, όψη, μετάβαση, στιγμιότυπο', async () => {
  const klisi = [];
  const v3 = {
    epilogi: { epilegmena: () => [{ orofos: '5', id: 0 }, { orofos: '5', id: 1 }, { orofos: '6', id: 0 }, { orofos: '6', id: 1 }] },
    stoixeia: o => (o === '5' ? [{ gid: G1 }, { gid: G2 }] : [{ gid: G1 }, {}]),
    opsi: { pare: onoma => (klisi.push(['pare', onoma]), opsi()), anoixe: async (o, omala) => (klisi.push(['anoixe', omala]), { ok: true }) },
    stigmiotypo: typos => (klisi.push(['stigmiotypo', typos]), PNG),
  };
  const p = prosarmogeasV3(v3);
  assert.deepEqual(p.epilegmena(), { gid: [G1, G2], xoris_gid: 1 });
  assert.equal(p.opsi().onoma, 'Θέμα');
  assert.deepEqual(await p.pigaineSeOpsi(opsi()), { ok: true });
  assert.equal(p.stigmiotypo(), PNG);
  assert.deepEqual(klisi, [['pare', 'Θέμα'], ['anoixe', true], ['stigmiotypo', 'image/png']]);
  const t = themaDiorthosis({ titlos: 'x', stoixeia: p.epilegmena().gid, opsi: p.opsi(), stigmiotypo: p.stigmiotypo(), syggrafeas: 'Γ', ypefthynos: 'S' });
  assert.ok(t, 'ό,τι δίνει ο προσαρμογέας φτιάχνει έγκυρο θέμα');
});

test('ΘΕΜ-ΤΥΠΟΣ-01 (#390): τύπος θέματος στη φόρμα, badge «τύπος · #αριθμός», κωδικός κανόνα μόνο από έλεγχο', () => {
  for (const typos of ['Πρόβλημα', 'Σύγκρουση', 'Αίτημα', 'Παρατήρηση']) assert.equal(neo({ typos }).thema.typos, typos);
  assert.equal(neo({ typos: undefined }).thema.typos, 'Πρόβλημα', 'προεπιλογή: Πρόβλημα');
  assert.equal(neo({ typos: 'Έλεγχος' }), null, 'ο τύπος «Έλεγχος» είναι μόνο των αυτόματων θεμάτων');
  assert.equal(neo({ typos: 'ΛΑΘΟΣ' }), null);
  const t = neo({ typos: 'Αίτημα' }).thema;
  assert.equal(etiketaThematos(t, '#382'), 'Αίτημα · #382');
  assert.equal(etiketaThematos(t), 'Αίτημα', 'χωρίς αριθμό: μόνο ο τύπος· ποτέ «ΘΕΜ-01»');
  const apoElegxo = { typos: 'Έλεγχος', kanonas: { kodikos: 'Κ-101', arthro: 'Ελάχιστο ύψος', syndesmoi: [] } };
  assert.equal(etiketaThematos(apoElegxo, '#7'), 'Έλεγχος · #7 · Κ-101');
  const palio = { ...t, typos: 'Θέμα μοντέλου' };
  assert.equal(etiketaThematos(palio, '#9'), 'Πρόβλημα · #9', 'τα υπάρχοντα θέματα εμφανίζονται ως «Πρόβλημα»');
  assert.ok(egkyroThema3d({ ...neo(), thema: { ...neo().thema, typos: 'Θέμα μοντέλου' } }), 'τα παλιά θέματα δεν χάνονται');
});

test('ΘΕΜ-ΤΥΠΟΣ-01 (#390): η εξαγωγή .bcfzip γράφει σωστό TopicType', () => {
  const markup = t => arxeiaThematos(t).find(a => a.onoma.endsWith('markup.bcf')).keimeno;
  assert.match(markup(neo({ typos: 'Σύγκρουση' })), /TopicType="Σύγκρουση"/);
  assert.match(markup(neo({ typos: 'Παρατήρηση' })), /TopicType="Παρατήρηση"/);
  const palio = neo(); palio.thema.typos = 'Θέμα μοντέλου';
  assert.match(markup(palio), /TopicType="Πρόβλημα"/);
  assert.doesNotMatch(markup(palio), /Θέμα μοντέλου/);
});
