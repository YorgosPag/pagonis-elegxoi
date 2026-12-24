// ΜΕΤ-ΣΕΛ (pagonis-bim#305, απόφαση 5/5): εντολή «Μετακίνηση» της σελίδας. Τεστ μονάδας: κούμπωμα, αίτημα JSON (σχήμα του
// pagonis-bim, entoles_koina/aitima.py), όριο επιβεβαίωσης (απόφαση 3/5: 4,99 περνά, 5,01 ρωτά) και ότι η ακύρωση = καμία
// αποστολή. Ψεύτικο DOM (EventTarget της node), χωρίς browser και χωρίς three.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  PROEPILOGES_METAKINISIS, parametroiMetakinisis, ifcSeThree, threeSeIfc, koutiIfc, strongylo, egkyriMetatopisi, metro, xreiazetaiEpivevaiosi,
  diavaseMetra, morfiMetron, keimenoMetakinisis, endeixiApostasis, keimenoEpivevaiosisOriou, koumpomaVima, koumpomaAkmes, koumpoma,
  stoxoiAxona, parametrosStonAxona, apostasiApoTmima,
} from '../../public/v3/metakinisi.js';
import {
  ENTOLES, TYPOI_ENTOLON, egkyriEntoli, entoliApoStoixeio, keimenoEpivevaiosis, pediaThematos, metaEfarmogi,
  aitimataMetakinisis, aitimataApoThemata, egkyroAitimaMetakinisis,
} from '../../public/v3/entoles.js';
import { egkyroThema3d, themaEntolis, arxeiaThematos } from '../../public/v3/themata_bcf.js';
import { TYPOI, TYPOI_XEIROKINITON, extensionsXml } from '../../public/v3/themata.js';
import { metakinisiUI, KEIMENA_METAKINISIS } from '../../public/v3/metakinisi_ui.js';

const G1 = '2O2Fr$t4X7Zf8NOew3FLOH', G2 = '0K7w_3XnL1qB9sZ2yV4mTa';
const GUID = '3f2b8c1e-5d4a-4b6f-9a7e-0c1d2e3f4a5b', GOPSI = '9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a';
const PNG = 'data:image/png;base64,iVBORw0KGgo=';
const opsi = () => ({
  v: 1, onoma: 'Θέμα', gramma: null, orofos: '1', leitourgia: 'upto',
  tomi: { orizontia: true, ypsos: 1.2, anapodiOrizontias: false, katheti: null, metra: null, anapodi: false, kouti: null },
  oria: { min: [0, 0, 0], max: [10, 3, 10] }, apostasi_stoxou: 12,
  bcf: {
    orthogonal_camera: { camera_view_point: { x: 1, y: -2, z: 3 }, camera_direction: { x: 0, y: 0, z: -1 }, camera_up_vector: { x: 0, y: 1, z: 0 }, view_to_world_scale: 8, aspect_ratio: 1.5 },
    clipping_planes: [],
    components: { visibility: { default_visibility: true, exceptions: [] } },
  },
});
const TOIXOS = { gid: G1, ifc: 'IfcWall', n: 'Τοίχος 10', ly: '1' };
const DOKOS = { gid: [G2, G1], ifc: 'IfcBeam.BEAM', n: 'Δ1', ly: '2' };
const D = { dx: 0.1, dy: 0, dz: 0 };
const entoliMet = (f = TOIXOS, metatopisi = D, epivevaiothike) => entoliApoStoixeio(f, { entoli: 'metakinisi', orofos: '1ος όροφος', metatopisi, epivevaiothike });
const neo = (entoli = entoliMet(), allagi = {}) => themaEntolis({
  entoli, opsi: opsi(), stigmiotypo: PNG, syggrafeas: 'Γιώργος', guid: GUID, guidOpsis: GOPSI, dimiourgia: '2026-12-23T10:00:00.000Z', ...allagi,
});

// --- παράμετροι
test('παράμετροι: προεπιλογές (βήμα 1 cm, όριο 5 m, ανοχή 1e-6 m)· ό,τι λείπει ή είναι άκυρο = προεπιλογή', () => {
  const P = parametroiMetakinisis();
  assert.equal(P.vima_m, 0.01);
  assert.equal(P.orio_epivevaiosis_m, 5);
  assert.equal(P.anoxi_thesis_m, 1e-6);
  assert.equal(P.koumpoma_akmes, true);
  assert.deepEqual(P.xromata, PROEPILOGES_METAKINISIS.xromata);
  const Q = parametroiMetakinisis({ vima_m: 0.05, orio_epivevaiosis_m: 2, koumpoma_akmes: false, xromata: { X: '#ff0000', Y: 'πράσινο', agnosto: '#000000' } });
  assert.deepEqual([Q.vima_m, Q.orio_epivevaiosis_m, Q.koumpoma_akmes, Q.xromata.X, Q.xromata.Y, Q.xromata.agnosto], [0.05, 2, false, '#ff0000', PROEPILOGES_METAKINISIS.xromata.Y, undefined]);
  assert.equal(parametroiMetakinisis({ vima_m: -1 }).vima_m, 0.01, 'αρνητικό βήμα = προεπιλογή');
  assert.equal(parametroiMetakinisis({ vima_m: NaN }).vima_m, 0.01);
  assert.equal(parametroiMetakinisis({ vima_m: 0 }).vima_m, 0, '0 = χωρίς βήμα (επιτρέπεται)');
  assert.ok(Object.isFrozen(P));
});

test('άξονες: IFC (Z πάνω) ↔ σκηνή three (y πάνω, IFC Y = −z)· κουτί GLB → κουτί IFC', () => {
  assert.deepEqual(ifcSeThree([1, 2, 3]), [1, 3, -2]);
  assert.deepEqual(threeSeIfc([1, 3, -2]), [1, 2, 3]);
  assert.ok(Object.is(ifcSeThree([0, 0, 0])[2], 0), 'όχι −0');
  assert.deepEqual(koutiIfc([0, 0, -4, 2, 3, -1]), { min: [0, 1, 0], max: [2, 4, 3] });
  assert.equal(koutiIfc([0, 0, 0]), null);
  assert.equal(koutiIfc(null), null);
});

// --- μετατόπιση, αριθμοί, κείμενα
test('μετατόπιση: στρογγύλεμα στην ανοχή 1e-6 m, μηδενική = τίποτα, σκουπίδια = null (ΚΑΜΙΑ απόρριψη λόγω μεγέθους)', () => {
  assert.deepEqual(egkyriMetatopisi({ dx: 0.1 + 0.2, dy: 0, dz: -0 }), { dx: 0.3, dy: 0, dz: 0 });
  assert.deepEqual(egkyriMetatopisi({ dx: 1.0000004, dy: 0, dz: 0 }), { dx: 1, dy: 0, dz: 0 });
  assert.equal(egkyriMetatopisi({ dx: 4e-7, dy: 0, dz: 0 }), null, 'κάτω από την ανοχή = καμία μετακίνηση');
  assert.equal(egkyriMetatopisi({ dx: 0, dy: 0, dz: 0 }), null);
  assert.equal(egkyriMetatopisi({ dx: '0,1', dy: 0, dz: 0 }), null);
  assert.equal(egkyriMetatopisi({ dx: NaN, dy: 0, dz: 0 }), null);
  assert.equal(egkyriMetatopisi({ dx: 1 }), null, 'λείπουν άξονες');
  assert.deepEqual(egkyriMetatopisi({ dx: 500, dy: 0, dz: 0 }), { dx: 500, dy: 0, dz: 0 }, '500 m: δεκτό (μόνο επιβεβαίωση)');
  assert.equal(egkyriMetatopisi({ dx: 1e7, dy: 0, dz: 0 }), null, 'πέρα από το όριο αριθμού = σκουπίδια');
  assert.equal(metro({ dx: 3, dy: 4, dz: 0 }), 5);
  assert.equal(strongylo(-1e-9), 0);
});

test('αριθμοί: «0,10» / «-1.5» / κενό = 0· ό,τι άλλο = null· μορφή «0,10» με κόμμα', () => {
  assert.equal(diavaseMetra('0,10'), 0.1);
  assert.equal(diavaseMetra(' -1.5 '), -1.5);
  assert.equal(diavaseMetra('+2'), 2);
  assert.equal(diavaseMetra(',5'), 0.5);
  assert.equal(diavaseMetra('−0,25'), -0.25, 'σύμβολο πλην (U+2212)');
  assert.equal(diavaseMetra(''), 0);
  assert.equal(diavaseMetra('   '), 0);
  for (const s of ['abc', '1,2,3', '1e3', '0x10', '1.2.3', '-', null, undefined, {}]) assert.equal(diavaseMetra(s), null, String(s));
  assert.equal(morfiMetron(0), '0');
  assert.equal(morfiMetron(0.1), '0,10');
  assert.equal(morfiMetron(1), '1,00');
  assert.equal(morfiMetron(-0.125), '-0,125');
  assert.equal(morfiMetron(0.1 + 0.2), '0,30');
});

test('περιγραφή για τον άνθρωπο (απόφαση 4/5): «Μετακίνηση dx=0,10 dy=0 dz=0 m»· ένδειξη απόστασης', () => {
  assert.equal(keimenoMetakinisis(D), 'Μετακίνηση dx=0,10 dy=0 dz=0 m');
  assert.equal(endeixiApostasis(D), 'Δ = 0,10 m');
  assert.equal(endeixiApostasis({ dx: 0.3, dy: 0.4, dz: 0 }), 'Δ = 0,50 m (dx 0,30 · dy 0,40)');
  assert.equal(endeixiApostasis(null), 'Δ = 0 m');
});

// --- όριο επιβεβαίωσης
test('όριο επιβεβαίωσης (απόφαση 3/5): 4,99 m περνά, 5,01 m ρωτά, 5,00 m ακριβώς δεν ρωτά· το όριο είναι παράμετρος', () => {
  assert.equal(xreiazetaiEpivevaiosi({ dx: 4.99, dy: 0, dz: 0 }), false);
  assert.equal(xreiazetaiEpivevaiosi({ dx: 5.01, dy: 0, dz: 0 }), true);
  assert.equal(xreiazetaiEpivevaiosi({ dx: 5, dy: 0, dz: 0 }), false, 'αυστηρά «πάνω από»');
  assert.equal(xreiazetaiEpivevaiosi({ dx: 5.0000004, dy: 0, dz: 0 }), false, 'στην ανοχή 1e-6 m = 5,00');
  assert.equal(xreiazetaiEpivevaiosi({ dx: 3, dy: 4, dz: 0.1 }), true, 'μέτρο του διανύσματος, όχι ανά άξονα');
  assert.equal(xreiazetaiEpivevaiosi({ dx: -5.01, dy: 0, dz: 0 }), true, 'και προς τα αρνητικά');
  assert.equal(xreiazetaiEpivevaiosi({ dx: 2.5, dy: 0, dz: 0 }, { orio_epivevaiosis_m: 2 }), true);
  assert.equal(xreiazetaiEpivevaiosi({ dx: 0, dy: 0, dz: 0 }), false);
  const k = keimenoEpivevaiosisOriou({ dx: 50, dy: 0, dz: 0 });
  assert.match(k, /^Σίγουρα 50,00 m;/);
  assert.match(k, /Μετακίνηση dx=50,00 dy=0 dz=0 m/);
});

// --- κούμπωμα
test('κούμπωμα σε βήμα (1 cm): 0,0137 → 0,01· 0,016 → 0,02· βήμα 0 = ελεύθερα (στην ανοχή)', () => {
  assert.equal(koumpomaVima(0.0137), 0.01);
  assert.equal(koumpomaVima(0.016), 0.02);
  assert.equal(koumpomaVima(-0.0149), -0.01);
  assert.equal(koumpomaVima(1.2345, 0.05), 1.25);
  assert.equal(koumpomaVima(0.12345678, 0), 0.123457);
  assert.equal(koumpomaVima(0.1 * 3), 0.3, 'χωρίς θόρυβο κινητής υποδιαστολής');
  assert.equal(koumpomaVima(NaN), 0);
});

test('κούμπωμα σε άκρες άλλων στοιχείων: ο πλησιέστερος στόχος εντός ανοχής, ακριβώς στόχος − άκρη', () => {
  // στοιχείο από 0 έως 2 (στον άξονα)· άλλο στοιχείο αρχίζει στο 2,53
  assert.deepEqual(koumpomaAkmes(0.5, [0, 2], [2.53], 0.05), { t: 0.53, stoxos: 2.53, akri: 2 }, 'η άκρη max πάει στον στόχο');
  assert.deepEqual(koumpomaAkmes(2.5, [0, 2], [2.53], 0.05), { t: 2.53, stoxos: 2.53, akri: 0 }, 'η άκρη min πάει στον στόχο');
  assert.equal(koumpomaAkmes(0.4, [0, 2], [2.53], 0.05), null, 'μακριά: τίποτα');
  assert.deepEqual(koumpomaAkmes(1, [0, 2], [0.98, 3.04], 0.05).stoxos, 0.98, 'πλησιέστερος κερδίζει');
  assert.equal(koumpomaAkmes(1, [0, 2], [3], 0), null, 'ανοχή 0 = χωρίς έλξη');
  // συνδυασμένο: ακμή πρώτα, αλλιώς βήμα
  assert.deepEqual(koumpoma(0.51, { akres: [0, 2], stoxoi: [2.537], anoxi: 0.05 }), { t: 0.537, eidos: 'akmi', stoxos: 2.537 });
  assert.deepEqual(koumpoma(0.51, { akres: [0, 2], stoxoi: [2.537], anoxi: 0.05, koumpoma_akmes: false }), { t: 0.51, eidos: 'vima' });
  assert.deepEqual(koumpoma(0.4137, { akres: [0, 2], stoxoi: [2.537], anoxi: 0.05 }), { t: 0.41, eidos: 'vima' });
  assert.deepEqual(koumpoma(0.4137, { vima_m: 0 }), { t: 0.4137, eidos: 'eleythero' });
});

test('στόχοι κουμπώματος: μόνο κοντινά στοιχεία (επικάλυψη στους άλλους άξονες), ταξινομημένοι, χωρίς διπλούς', () => {
  const kouti = { min: [0, 0, 0], max: [2, 0.25, 3] };
  const alla = [
    { min: [2.5, 0, 0], max: [4, 0.25, 3] },        // δίπλα στον X
    { min: [2.5, 0, 0], max: [4, 0.25, 3] },        // διπλό
    { min: [-1, 50, 0], max: [1, 51, 3] },          // μακριά στον Y
    { min: [0.5, -1, 0], max: [1.5, 1, 3.2] },      // επικάλυψη
    null,
  ];
  assert.deepEqual(stoxoiAxona(kouti, alla, 0), [0.5, 1.5, 2.5, 4]);
  assert.deepEqual(stoxoiAxona(kouti, alla, 2), [0, 3, 3.2]);
  assert.deepEqual(stoxoiAxona(kouti, alla, 0, 100), [-1, 0.5, 1, 1.5, 2.5, 4], 'μεγάλη περιοχή: και το μακρινό');
  assert.deepEqual(stoxoiAxona(null, alla, 0), []);
  assert.deepEqual(stoxoiAxona(kouti, alla, 3), []);
});

test('σύρσιμο σε άξονα: πλησιέστερο σημείο ακτίνας–άξονα· ακτίνα παράλληλη = null· απόσταση από τμήμα οθόνης', () => {
  // άξονας X από την αρχή· ακτίνα κατακόρυφη που περνά από x = 2,5
  assert.ok(Math.abs(parametrosStonAxona([0, 0, 0], [1, 0, 0], [2.5, 10, 0], [0, -1, 0]) - 2.5) < 1e-12);
  // ακτίνα λοξή που περνά από (1, 0, 0)
  assert.ok(Math.abs(parametrosStonAxona([0, 0, 0], [1, 0, 0], [1, 5, 5], [0, -1, -1]) - 1) < 1e-12);
  assert.equal(parametrosStonAxona([0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 0, 0]), null);
  assert.equal(apostasiApoTmima([5, 3], [0, 0], [10, 0]), 3);
  assert.equal(apostasiApoTmima([-4, 3], [0, 0], [10, 0]), 5, 'πέρα από το άκρο: απόσταση από το άκρο');
  assert.equal(apostasiApoTmima([1, 1], [0, 0], [0, 0]), Math.SQRT2);
});

// --- εντολή, θέμα BCF, αίτημα JSON
test('εντολή «Μετακίνηση»: τύπος BCF «Μετακίνηση», κανόνας ΜΕΤ-01· όχι στη φόρμα «Νέο θέμα»', () => {
  assert.equal(ENTOLES.metakinisi.typos, 'Μετακίνηση');
  assert.equal(ENTOLES.metakinisi.kanonas.kodikos, 'ΜΕΤ-01');
  assert.ok(TYPOI.includes('Μετακίνηση'));
  assert.ok(TYPOI_ENTOLON.includes('Μετακίνηση'));
  assert.ok(!TYPOI_XEIROKINITON.includes('Μετακίνηση'));
  assert.ok(extensionsXml().includes('<TopicType>Μετακίνηση</TopicType>'));
});

test('εντολή μετακίνησης: μετατόπιση υποχρεωτική και μη μηδενική· η διαγραφή δεν παίρνει μετατόπιση', () => {
  const e = entoliMet();
  assert.deepEqual(e, {
    entoli: 'metakinisi', guid: G1, guids: [G1], klasi: 'IfcWall', onoma: 'Τοίχος 10', orofos: '1ος όροφος', fero: false,
    metatopisi: { dx: 0.1, dy: 0, dz: 0 }, epivevaiothike: false,
  });
  assert.equal(entoliMet(TOIXOS, { dx: 0, dy: 0, dz: 0 }), null);
  assert.equal(entoliMet(TOIXOS, null), null);
  assert.equal(egkyriEntoli({ ...e, epivevaiothike: 'ναι' }), null);
  assert.equal(egkyriEntoli({ ...entoliApoStoixeio(TOIXOS), metatopisi: D }), null, 'διαγραφή με μετατόπιση = άκυρη');
  assert.ok(egkyriEntoli(entoliApoStoixeio(TOIXOS)), 'η διαγραφή μένει όπως ήταν');
  assert.equal(entoliMet(TOIXOS, D, true).epivevaiothike, true);
  assert.deepEqual(entoliMet(DOKOS).guids, [G2, G1], 'ενωμένα κομμάτια: όλα');
  const k = keimenoEpivevaiosis(e);
  assert.match(k, /Μετακίνηση dx=0,10 dy=0 dz=0 m/);
  assert.match(k, /Δεν μετακινείται τίποτα τώρα/);
});

test('θέμα BCF «Μετακίνηση»: στοιχείο (Components IfcGuid), κάμερα (Viewpoint), περιγραφή «Μετακίνηση dx=0,10 dy=0 dz=0 m»· ταξίδι από τη βάση', () => {
  const t = neo();
  assert.ok(t);
  assert.equal(t.thema.typos, 'Μετακίνηση');
  assert.equal(t.thema.katastasi, 'Ανοιχτό');
  assert.equal(t.thema.kanonas.kodikos, 'ΜΕΤ-01');
  assert.equal(t.thema.titlos, 'Μετακίνηση: IfcWall · Τοίχος 10 · 1ος όροφος');
  assert.equal(t.thema.perigrafi.split('\n')[0], 'Μετακίνηση dx=0,10 dy=0 dz=0 m');
  assert.deepEqual(t.thema.stoixeia, [G1]);
  assert.deepEqual(t.entoli.metatopisi, { dx: 0.1, dy: 0, dz: 0 });
  const arxeia = arxeiaThematos(t);
  assert.match(arxeia.find(a => a.onoma.endsWith('markup.bcf')).keimeno, /TopicType="Μετακίνηση" TopicStatus="Ανοιχτό"/);
  assert.match(arxeia.find(a => a.onoma.endsWith('.bcfv')).keimeno, /<Component IfcGuid="2O2Fr\$t4X7Zf8NOew3FLOH"\/>/);
  assert.ok(arxeia.some(a => a.onoma.endsWith('.bcfv') && /CameraViewPoint|OrthogonalCamera/.test(a.keimeno)), 'κάμερα στην όψη');
  const piso = egkyroThema3d(JSON.parse(JSON.stringify(t)));
  assert.deepEqual(piso.entoli, t.entoli, 'η μετατόπιση μένει μετά τη βάση');
  // φέρον: Κρίσιμο / Στατική, όπως η διαγραφή
  const f = pediaThematos(entoliMet(DOKOS, { dx: 0, dy: 0, dz: 0.2 }, false));
  assert.deepEqual([f.sovarotita, f.ypefthynos], ['Κρίσιμο', 'S']);
  // επιβεβαιωμένη μεγάλη μετακίνηση: γραμμή στην περιγραφή
  assert.match(pediaThematos(entoliMet(TOIXOS, { dx: 50, dy: 0, dz: 0 }, true)).perigrafi, /Επιβεβαιώθηκε/);
});

test('αίτημα JSON (σχήμα pagonis-bim): { entoli, guid, parametroi: { dx, dy, dz }, themaId }, ένα ανά GlobalId, μέτρα', () => {
  const t = neo();
  const a = aitimataMetakinisis(t);
  assert.deepEqual(a, [{ entoli: 'metakinisi', guid: G1, parametroi: { dx: 0.1, dy: 0, dz: 0 }, themaId: GUID }]);
  assert.deepEqual(JSON.parse(JSON.stringify(a)), a, 'καθαρό JSON');
  assert.deepEqual(egkyroAitimaMetakinisis(a[0]), a[0]);
  // ενωμένα κομμάτια: ένα αίτημα ανά guid, ίδια μετατόπιση, ίδιο themaId
  const d = aitimataMetakinisis(neo(entoliMet(DOKOS, { dx: 0, dy: -0.25, dz: 0 })));
  assert.deepEqual(d.map(x => x.guid), [G2, G1]);
  assert.ok(d.every(x => x.themaId === GUID && x.parametroi.dy === -0.25));
  // επιβεβαιωμένο πάνω από το όριο: σημαία για το script (να μη ρωτήσει ξανά)
  const e = aitimataMetakinisis(neo(entoliMet(TOIXOS, { dx: 50, dy: 0, dz: 0 }, true)));
  assert.deepEqual(e[0].parametroi, { dx: 50, dy: 0, dz: 0, epivevaiothike: true });
  // όχι για διαγραφή, όχι για κλειστό / «Προς έλεγχο» θέμα
  const diag = themaEntolis({ entoli: entoliApoStoixeio(TOIXOS), opsi: opsi(), syggrafeas: 'Γ', guid: GUID, guidOpsis: GOPSI, dimiourgia: '2026-12-23T10:00:00.000Z' });
  assert.deepEqual(aitimataMetakinisis(diag), []);
  assert.deepEqual(aitimataMetakinisis({ ...t, thema: { ...t.thema, katastasi: 'Προς έλεγχο' } }), []);
  assert.deepEqual(aitimataMetakinisis(null), []);
  assert.deepEqual(aitimataApoThemata([t, diag, null]), a);
  // μετά την εφαρμογή: «Προς έλεγχο», όπως η διαγραφή
  assert.equal(metaEfarmogi(t, { ekdosi: 7, syggrafeas: 'ΜΕΤ-01' }).sxolio.keimeno, 'Εφαρμόστηκε στο v7.');
  // μεταλλάξεις του ελέγχου αιτήματος
  assert.equal(egkyroAitimaMetakinisis({ ...a[0], guid: 'όχι' }), null);
  assert.equal(egkyroAitimaMetakinisis({ ...a[0], themaId: '' }), null);
  assert.equal(egkyroAitimaMetakinisis({ ...a[0], parametroi: { dx: 0, dy: 0, dz: 0 } }), null);
  assert.equal(egkyroAitimaMetakinisis({ ...a[0], parametroi: { ...a[0].parametroi, peristrofi: 1 } }), null);
  assert.equal(egkyroAitimaMetakinisis({ ...a[0], perigrafi: 'x' }), null, 'κανένα ελεύθερο κείμενο στο αίτημα');
});

// --- ψεύτικο DOM
class Stoixeio extends EventTarget {
  constructor(egg, tag) { super(); Object.assign(this, { egg, tagName: tag.toUpperCase(), style: {}, dataset: {}, paidia: [], attrs: {}, parentElement: null, className: '', textContent: '', title: '', type: '', value: '', hidden: false }); }
  append(...c) { for (const x of c) { x.parentElement = this; this.paidia.push(x); } }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  remove() { if (this.parentElement) this.parentElement.paidia = this.parentElement.paidia.filter(c => c !== this); this.parentElement = null; }
  get ownerDocument() { return this.egg; }
}
const neoEggrafo = () => { const egg = { defaultView: null, createElement: t => new Stoixeio(egg, t) }; return egg; };
const perimene = () => new Promise(r => setImmediate(r));

function stisimo({ ep = [TOIXOS], syn = true, apantisi = true, gizmo = null, parametroi } = {}) {
  const egg = neoEggrafo(), doxeio = egg.createElement('div');
  const s = { ep, syn, apantisi, grammena: [], rotiseis: [], minimata: [] };
  s.ui = metakinisiUI(doxeio, {
    epilegmena: () => s.ep, syndedemenos: () => s.syn, orofos: () => '1ος όροφος',
    grapse: async e => { s.grammena.push(e); return true; }, epivevaiosi: k => { s.rotiseis.push(k); return s.apantisi; }, minima: m => s.minimata.push(m),
    gizmo, parametroi,
  });
  s.doxeio = doxeio;
  s.grapse = (dx, dy = '0', dz = '0') => { Object.assign(s.ui.pedia.dx, { value: dx }); s.ui.pedia.dy.value = dy; s.ui.pedia.dz.value = dz; s.ui.pedia.dx.dispatchEvent(new Event('input')); };
  return s;
}

test('κουμπί «Μετακίνηση»: ανενεργό με λόγο· άνοιγμα πάνελ· dx/dy/dz → αποστολή εντολής χωρίς ερώτηση κάτω από το όριο', async () => {
  const s = stisimo({ ep: [], syn: false });
  const k = s.ui.koumpi;
  assert.equal(k.textContent, KEIMENA_METAKINISIS.koumpi);
  assert.equal(k.getAttribute('aria-disabled'), 'true');
  assert.equal(k.title, 'Χρειάζεται σύνδεση.');
  k.dispatchEvent(new Event('click'));
  assert.equal(s.ui.anoixto(), false, 'ανενεργό: δεν ανοίγει');

  assert.deepEqual([s.ui.panel.hidden, s.ui.panel.style.display], [true, 'none'], 'κρυμμένο πάνελ: ούτε χώρο (το inline στυλ νικά το [hidden])');
  s.syn = true; s.ep = [TOIXOS]; s.ui.ananeosi();
  assert.equal(k.getAttribute('aria-disabled'), 'false');
  k.dispatchEvent(new Event('click'));
  assert.equal(s.ui.anoixto(), true);
  assert.deepEqual([s.ui.panel.hidden, s.ui.panel.style.display], [false, 'flex']);
  assert.equal(k.getAttribute('aria-expanded'), 'true');

  s.grapse('0,10');
  assert.equal(s.ui.endeixi.textContent, 'Δ = 0,10 m');
  assert.equal(await s.ui.apostoli(), true);
  assert.equal(s.rotiseis.length, 0, 'κάτω από το όριο: καμία ερώτηση');
  assert.deepEqual(s.grammena, [entoliMet()]);
  assert.deepEqual(s.minimata, [KEIMENA_METAKINISIS.egine]);
  assert.equal(s.ui.anoixto(), false, 'μετά την αποστολή κλείνει');
});

test('ακύρωση = ΚΑΜΙΑ αποστολή: κουμπί «Ακύρωση», Esc, αλλαγή επιλογής, ξανά κλικ στο κουμπί', async () => {
  const kliseis = [];
  const gizmo = { arxi: () => true, thesi: () => {}, telos: () => kliseis.push(1) };
  const s = stisimo({ gizmo });
  // 1. κουμπί «Ακύρωση»
  s.ui.anoixe(); s.grapse('1');
  s.ui.panel.paidia.find(p => p.className.split(/\s+/).includes('v3-metakinisi-akyrosi')).dispatchEvent(new Event('click'));
  assert.equal(s.ui.anoixto(), false);
  // 2. Esc
  s.ui.anoixe(); s.grapse('1');
  let prevented = false;
  assert.equal(s.ui.pliktro({ key: 'Escape', preventDefault() { prevented = true; } }), true);
  assert.ok(prevented);
  assert.equal(s.ui.anoixto(), false);
  // 3. αλλαγή επιλογής
  s.ui.anoixe(); s.grapse('1');
  s.ep = [DOKOS]; s.ui.ananeosi();
  assert.equal(s.ui.anoixto(), false);
  // 4. ξανά κλικ στο κουμπί (toggle)
  s.ep = [TOIXOS]; s.ui.ananeosi();
  s.ui.anoixe(); s.grapse('1');
  s.ui.koumpi.dispatchEvent(new Event('click'));
  assert.equal(s.ui.anoixto(), false);
  await perimene();
  assert.equal(s.grammena.length, 0, 'τίποτα δεν στάλθηκε');
  assert.equal(kliseis.length, 4, 'το φάντασμα φεύγει κάθε φορά');
  assert.ok(s.minimata.every(m => m === KEIMENA_METAKINISIS.akyrothike));
  assert.equal(await s.ui.apostoli(), false, 'κλειστό πάνελ: τίποτα');
  assert.equal(s.ui.pliktro({ key: 'Escape' }), false, 'Esc με κλειστό πάνελ: όχι δικό μας');
});

test('όριο επιβεβαίωσης στο κουμπί: 4,99 m χωρίς ερώτηση· 5,01 m ρωτά· «Όχι» = τίποτα, το πάνελ μένει· «Ναι» = epivevaiothike', async () => {
  const s = stisimo();
  s.ui.anoixe(); s.grapse('4,99');
  assert.equal(await s.ui.apostoli(), true);
  assert.equal(s.rotiseis.length, 0);
  assert.equal(s.grammena[0].epivevaiothike, false);

  s.ui.anoixe(); s.grapse('5,01');
  assert.equal(s.ui.endeixi.dataset.panoOriou, '1');
  s.apantisi = false;
  assert.equal(await s.ui.apostoli(), false);
  assert.equal(s.rotiseis.length, 1);
  assert.match(s.rotiseis[0], /^Σίγουρα 5,01 m;/);
  assert.equal(s.grammena.length, 1, '«Όχι» = καμία αποστολή');
  assert.equal(s.ui.anoixto(), true, 'το πάνελ μένει για διόρθωση');

  s.apantisi = true;
  assert.equal(await s.ui.apostoli(), true);
  assert.deepEqual(s.grammena[1].metatopisi, { dx: 5.01, dy: 0, dz: 0 });
  assert.equal(s.grammena[1].epivevaiothike, true);

  // όριο ως παράμετρος
  const q = stisimo({ parametroi: { orio_epivevaiosis_m: 1 } });
  q.ui.anoixe(); q.grapse('1,5');
  assert.equal(await q.ui.apostoli(), true);
  assert.equal(q.rotiseis.length, 1);
});

test('άκυρα πεδία: μη αριθμός ή μηδέν = μήνυμα, καμία αποστολή· Enter στέλνει· gizmo ↔ πεδία', async () => {
  const theseis = [];
  let allagi = null;
  const gizmo = { arxi: (f, o) => { allagi = o.allagi; assert.equal(o.parametroi.vima_m, 0.01); return true; }, thesi: m => theseis.push(m), telos: () => {} };
  const s = stisimo({ gizmo });
  s.ui.anoixe();
  s.grapse('abc');
  assert.equal(s.ui.endeixi.textContent, KEIMENA_METAKINISIS.lathos);
  assert.equal(await s.ui.apostoli(), false);
  s.grapse('0');
  assert.equal(await s.ui.apostoli(), false);
  assert.deepEqual(s.minimata, [KEIMENA_METAKINISIS.lathos, KEIMENA_METAKINISIS.miden]);
  assert.equal(s.grammena.length, 0);

  s.grapse('', '-0,25', '');
  assert.deepEqual(theseis.at(-1), { dx: 0, dy: -0.25, dz: 0 }, 'πληκτρολόγιο → φάντασμα');
  allagi({ dx: 0.3, dy: 0, dz: 0.02 });
  assert.deepEqual([s.ui.pedia.dx.value, s.ui.pedia.dy.value, s.ui.pedia.dz.value], ['0,30', '0', '0,02'], 'σύρσιμο → πεδία');
  assert.equal(s.ui.pliktro({ key: 'Enter', preventDefault() {} }), true);
  await perimene(); await perimene();
  assert.deepEqual(s.grammena[0].metatopisi, { dx: 0.3, dy: 0, dz: 0.02 });
});

test('αποτυχία εγγραφής = μήνυμα αποτυχίας, το πάνελ μένει ανοιχτό· katastrofi καθαρίζει', async () => {
  const egg = neoEggrafo(), doxeio = egg.createElement('div'), minimata = [];
  const ui = metakinisiUI(doxeio, {
    epilegmena: () => [TOIXOS], syndedemenos: () => true, grapse: async () => { throw new Error('βάση'); }, epivevaiosi: () => true, minima: m => minimata.push(m),
  });
  ui.anoixe(); ui.pedia.dz.value = '0,5';
  assert.equal(await ui.apostoli(), false);
  assert.deepEqual(minimata, [KEIMENA_METAKINISIS.apetyxe]);
  assert.equal(ui.anoixto(), true);
  assert.equal(ui.koumpi.getAttribute('aria-disabled'), 'false');
  ui.katastrofi();
  assert.equal(doxeio.paidia.length, 0);
});
