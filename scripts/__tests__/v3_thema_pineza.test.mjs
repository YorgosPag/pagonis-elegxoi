// ΘΕΜ-ΠΙΝΕΖΑ (#231): θέμα σε ΟΠΟΙΟΔΗΠΟΤΕ σημείο της κάτοψης (κενό, γραμμή DWG), χωρίς στοιχείο από κάτω, όπως οι πινέζες του
// ACC / BIMcollab και τα θέματα BCF 3.0 με viewpoint χωρίς Components. Καθαρή λογική μόνο, χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  egkyroSimeioKatopsis, grammiKatopsis, mikosKatopsis, grammesKatopsisBcf, themaDiorthosis, egkyroThema3d, arxeiaThematos, viewpointXml,
} from '../../public/v3/themata_bcf.js';
import { eggrafiApoThema, themaApoEggrafi } from '../../public/v3/themata_vasi.js';
import { stoixeiaMenou, epomenoEnergo } from '../../public/v3/grigoro_thema.js';
import { karfitsesApoThemata, thesiApoKatopsi, ypsosOrofouApoFlo } from '../../public/v3/karfitses.js';
import { karfitsesKatopsis, svgKarfitson } from '../../public/v3/themata_katopsis.js';
import { grammesPlaisiou, syntomoPlaisio } from '../../public/v3/plaisio_thematos.js';
import { arxeiaBcf } from '../../public/v3/bcfzip.js';
import { somaIssue, keimenoTelegram, keimenoKatopsis } from '../gefyra_thematon.mjs';

const opsi = () => ({
  v: 1, onoma: 'Θέμα', gramma: null, orofos: '2', leitourgia: 'upto',
  tomi: { orizontia: true, ypsos: 1.2, anapodiOrizontias: false, katheti: null, metra: null, anapodi: false, kouti: null },
  oria: { min: [0, 0, 0], max: [10, 3, 10] }, apostasi_stoxou: 12,
  bcf: {
    orthogonal_camera: { camera_view_point: { x: 1, y: -2, z: 3 }, camera_direction: { x: 0, y: 0, z: -1 }, camera_up_vector: { x: 0, y: 1, z: 0 }, view_to_world_scale: 8, aspect_ratio: 1.5 },
    clipping_planes: [], components: { visibility: { default_visibility: true, exceptions: [] } },
  },
});
const GUID = '3f2b8c1e-5d4a-4b6f-9a7e-0c1d2e3f4a5b', GOPSI = '9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a';
const G1 = '2O2Fr$t4X7Zf8NOew3FLOH';
const neo = (x = {}) => themaDiorthosis({ titlos: 'Τοίχος εδώ', entoli: 'Νέος τοίχος 10 εκ.', stoixeia: [], opsi: opsi(), syggrafeas: 'Γιώργος',
  ypefthynos: 'Α', guid: GUID, guidOpsis: GOPSI, dimiourgia: '2026-12-21T10:00:00.000Z', ...x });
const A = { x: 1, y: 2, orofos: '2' }, AB = { ...A, b: { x: 5, y: 2 } };

test('σημείο κάτοψης με δεύτερο άκρο: Α→Β στο χιλιοστό, ίδιο Β = απλό σημείο, άκυρο Β = άκυρο σημείο', () => {
  assert.deepEqual(egkyroSimeioKatopsis({ ...A, b: { x: 5.00049, y: -0.0001 } }), { x: 1, y: 2, orofos: '2', b: { x: 5, y: 0 } });
  assert.ok(Object.is(egkyroSimeioKatopsis({ ...A, b: { x: 3, y: -0.0001 } }).b.y, 0), 'ποτέ «−0»');
  assert.deepEqual(egkyroSimeioKatopsis({ ...A, b: { x: 1.0004, y: 2 } }), A, 'Β = Α στο χιλιοστό: όχι γραμμή');
  assert.deepEqual(egkyroSimeioKatopsis({ ...A, b: null }), A);
  for (const b of [{ x: 1 }, { x: 'α', y: 2 }, { x: 1, y: Infinity }, { x: 2e6, y: 0 }, 7, 'b']) {
    assert.equal(egkyroSimeioKatopsis({ ...A, b }), null, JSON.stringify(b));
  }
  assert.equal(mikosKatopsis(AB), 4);
  assert.equal(mikosKatopsis({ ...A, b: { x: 4, y: 6 } }), 5);
  assert.equal(mikosKatopsis(A), null);
  assert.equal(mikosKatopsis(null), null);
});

test('δύο κλικ → γραμμή: ίδιος όροφος μόνο, ίδιο σημείο → απλό σημείο', () => {
  assert.deepEqual(grammiKatopsis(A, { x: 5, y: 2, orofos: 2 }), AB);
  assert.equal(grammiKatopsis(A, { x: 5, y: 2, orofos: '3' }), null, 'άλλος όροφος');
  assert.deepEqual(grammiKatopsis(A, { ...A }), A);
  assert.equal(grammiKatopsis(null, A), null);
  assert.equal(grammiKatopsis(A, { x: 'α', y: 1, orofos: '2' }), null);
});

test('θέμα σε σημείο χωρίς στοιχείο: περνά, γυρίζει από τη βάση ίδιο, ίδια εγγραφή (κανένα νέο πεδίο της βάσης)', () => {
  const t = neo({ katopsi: AB });
  assert.ok(t);
  assert.deepEqual(t.thema.stoixeia, []);
  assert.deepEqual(t.katopsi, AB);
  const e = eggrafiApoThema(t, 'uid-1');
  assert.deepEqual(Object.keys(e).sort(), ['json', 'katastasi', 'uid', 'ypefthynos'], 'το Β ζει μέσα στο json: κανόνες της βάσης αμετάβλητοι');
  assert.deepEqual(themaApoEggrafi(GUID, e).katopsi, AB);
  assert.deepEqual(egkyroThema3d(JSON.parse(JSON.stringify(t))), t);
  assert.equal(neo({ katopsi: { ...A, b: { x: 'α', y: 0 } } }), null, 'άκυρο Β = άκυρο θέμα (όχι σιωπηλή απώλεια)');
  assert.equal(neo(), null, 'χωρίς σημείο και χωρίς στοιχείο: δεν δείχνει πού');
  // θέματα στοιχείων: αμετάβλητα
  const st = neo({ stoixeia: [G1] });
  assert.equal('katopsi' in st, false);
});

test('μενού δεξιού κλικ στην κάτοψη: «Νέο θέμα εδώ» ενεργό και χωρίς στοιχείο· 3D (χωρίς σημείο) όπως πριν', () => {
  const keno = stoixeiaMenou({ stoxos: false, simeio: true });
  assert.deepEqual(keno.map(x => [x.id, x.etiketa, x.energo]), [
    ['neo-thema-edo', 'Νέο θέμα εδώ', true], ['neo-thema-grammi', 'Νέο θέμα από εδώ ως…', true], ['estiasi', 'Εστίαση σε όλα', true],
  ]);
  assert.equal(epomenoEnergo(keno, -1, 1), 0, 'το πρώτο ενεργό είναι το «Νέο θέμα εδώ»');
  assert.deepEqual(stoixeiaMenou({ stoxos: true, simeio: true }).map(x => [x.id, x.energo]),
    [['neo-thema', true], ['neo-thema-edo', true], ['neo-thema-grammi', true], ['estiasi', true]]);
  assert.deepEqual(stoixeiaMenou({ stoxos: false }).map(x => [x.id, x.energo]), [['neo-thema', false], ['estiasi', true]]);
  assert.deepEqual(stoixeiaMenou({ stoxos: true }).map(x => [x.id, x.energo]), [['neo-thema', true], ['estiasi', true]]);
});

test('καρφίτσα κάτοψης: στο Α, διακεκομμένη γραμμή ως το Β, σταθερό πάχος· χωρίς Β όπως πριν', () => {
  const k = karfitsesKatopsis([neo({ katopsi: AB })], '2');
  assert.deepEqual(k.map(p => [p.apo, p.x, p.y, p.b]), [['katopsi', 1, 2, { x: 5, y: 2 }]]);
  const s = svgKarfitson(k, 0.02);
  assert.match(s, /translate\(1 -2\)/);
  assert.match(s, /<line class="k2-grammi" x1="0" y1="0" x2="4" y2="0" [^>]*stroke-dasharray="8 4" vector-effect="non-scaling-stroke"\/>/);
  assert.ok(s.indexOf('k2-grammi') < s.indexOf('<path'), 'η γραμμή πίσω από την καρφίτσα');
  assert.equal((s.match(/data-k2s="1"/g) || []).length, 2, 'και ο κύκλος του Β κλιμακώνεται στο ζουμ');
  const enas = svgKarfitson(karfitsesKatopsis([neo({ katopsi: A })], '2'), 0.02);
  assert.ok(!enas.includes('k2-grammi'));
  assert.equal(karfitsesKatopsis([neo({ katopsi: AB })], '3').length, 0, 'άλλος όροφος');
  // y της κάτοψης προς τα πάνω → y του SVG προς τα κάτω
  assert.match(svgKarfitson(karfitsesKatopsis([neo({ katopsi: { ...A, b: { x: 1, y: 5 } } })], '2'), 1), /x2="0" y2="-3"/);
});

test('καρφίτσα 3D από σημείο κάτοψης: (x, ύψος ορόφου, −y)· τα στοιχεία έχουν προτεραιότητα· φίλτρο ορόφων', () => {
  assert.equal(ypsosOrofouApoFlo({ stathmes: { tomi: 7.1 }, bbox: [0, 6, 0, 1, 9, 1] }), 7.1);
  assert.equal(ypsosOrofouApoFlo({ bbox: [0, 6, 0, 1, 9, 1] }), 7);
  assert.equal(ypsosOrofouApoFlo({ stathmes: { tomi: null } }), null);
  assert.equal(ypsosOrofouApoFlo(undefined), null);
  const ypsos = o => (o === '2' ? 7.1 : null);
  assert.deepEqual(thesiApoKatopsi(A, ypsos), [1, 7.1, -2]);
  assert.deepEqual(thesiApoKatopsi({ x: 1, y: 0, orofos: '2' }, ypsos).map(v => Object.is(v, -0)), [false, false, false]);
  assert.equal(thesiApoKatopsi({ ...A, orofos: '9' }, ypsos), null, 'άγνωστο ύψος: καμία καρφίτσα');
  assert.equal(thesiApoKatopsi(A, null), null);

  const simeio = neo({ katopsi: AB });
  const stoixeio = neo({ guid: '11111111-2222-4333-8444-555555555555', stoixeia: [G1], katopsi: A });
  const vres = g => (g === G1 ? [{ orofos: 2, id: 0 }] : []);
  const bbGia = () => [10, 6, -20, 12, 9, -18];
  const k = karfitsesApoThemata([simeio, stoixeio], vres, bbGia, { orofoi: ['2'], ypsosOrofou: ypsos, katastaseis: null });
  assert.deepEqual(k.map(p => [p.guid, p.thesi, p.orofoi]), [[GUID, [1, 7.1, -2], ['2']], [stoixeio.thema.guid, [11, 9.3, -19], ['2']]]);
  assert.equal(karfitsesApoThemata([simeio], vres, bbGia, { orofoi: ['3'], ypsosOrofou: ypsos, katastaseis: null }).length, 0, 'κρυφός όροφος');
  assert.equal(karfitsesApoThemata([simeio], vres, bbGia, { katastaseis: null }).length, 0, 'χωρίς ύψος ορόφου: όπως πριν, καμία');
});

test('BCF: viewpoint χωρίς Selection· γραμμή Α→Β ως Lines σε άξονες IFC, στη σειρά του visinfo.xsd', () => {
  const t = neo({ katopsi: AB });
  const xoris = arxeiaThematos(t).find(a => a.onoma.endsWith('.bcfv')).keimeno;
  assert.ok(!xoris.includes('<Selection>') && !xoris.includes('<Lines>'), 'χωρίς ύψος ορόφου: καμία γραμμή');
  assert.match(xoris, /<Visibility DefaultVisibility="true">/);
  const ypsos = o => (o === '2' ? 7.1 : null);
  assert.deepEqual(grammesKatopsisBcf(t, ypsos), [{ apo: { x: 1, y: 2, z: 7.1 }, eos: { x: 5, y: 2, z: 7.1 } }]);
  assert.deepEqual(grammesKatopsisBcf(neo({ katopsi: A }), ypsos), []);
  assert.deepEqual(grammesKatopsisBcf(t, () => NaN), []);
  const me = arxeiaThematos(t, { ypsosOrofou: ypsos }).find(a => a.onoma.endsWith('.bcfv')).keimeno;
  assert.match(me, /<Lines>\n  <Line>\n   <StartPoint>\n    <X>1<\/X>\n    <Y>2<\/Y>\n    <Z>7.1<\/Z>\n   <\/StartPoint>\n   <EndPoint>\n    <X>5<\/X>/);
  const seira = ['<Components>', '<OrthogonalCamera>', '<Lines>', '</VisualizationInfo>'].map(x => me.indexOf(x));
  assert.deepEqual([...seira].sort((a, b) => a - b), seira, 'xs:sequence: Components, κάμερα, Lines, ClippingPlanes');
  assert.ok(!me.includes('<Selection>'));
  assert.throws(() => viewpointXml({ guid: GOPSI, opsi: opsi(), grammes: [{ apo: { x: 1, y: 2 }, eos: { x: 1, y: 2, z: 3 } }] }), /γραμμή/);
  // όλο το .bcfzip περνά την επιλογή
  const zip = arxeiaBcf([t], { ypsosOrofou: ypsos }).find(a => a.onoma.endsWith('.bcfv'));
  assert.ok(new TextDecoder().decode(zip.dedomena).includes('<Lines>'));
});

test('πλαίσιο: «Προέλευση: Κάτοψη · σημείο» όταν δεν υπάρχει στοιχείο από κάτω', () => {
  const p = { apo: 'katopsi', orofos: '2ΟΣ', stoixeia: [], simeio: { x: 1, y: 2 } };
  assert.deepEqual(grammesPlaisiou(p).find(g => g.k === 'Προέλευση'), { k: 'Προέλευση', v: 'Κάτοψη · σημείο · x 1,00 · y 2,00 μ.' });
  assert.equal(syntomoPlaisio(p), '2ΟΣ · Κάτοψη · σημείο');
  assert.equal(grammesPlaisiou({ ...p, apo: '3d', simeio: null }).find(g => g.k === 'Προέλευση').v, '3D', '3D: όπως πριν');
});

test('γέφυρα: issue και Telegram χωρίς στοιχεία, με το σημείο / τη γραμμή της κάτοψης', () => {
  assert.equal(keimenoKatopsis(A), 'x 1,00 · y 2,00 μ. · όροφος 2');
  assert.equal(keimenoKatopsis({ x: -1.5, y: 0, orofos: '2', b: { x: 2.5, y: 0 } }), 'x −1,50 · y 0,00 → x 2,50 · y 0,00 μ. (μήκος 4,00 μ.) · όροφος 2');
  assert.equal(keimenoKatopsis(null), '');
  const t = themaApoEggrafi(GUID, eggrafiApoThema(neo({ katopsi: AB }), 'uid1'));
  const soma = somaIssue({ ergo: 'dokimi', guid: GUID, t });
  assert.ok(soma.includes('| Γραμμή κάτοψης | x 1,00 · y 2,00 → x 5,00 · y 2,00 μ. (μήκος 4,00 μ.) · όροφος 2 |'), soma);
  assert.ok(soma.includes('**Στοιχεία (GlobalId)**: κανένα — θέμα σε σημείο της κάτοψης'));
  const tg = keimenoTelegram({ ergo: 'dokimi', guid: GUID, t, issue: { n: 3 } });
  assert.ok(tg.includes('· γραμμή κάτοψης 4,00 μ.\n') && !tg.includes('0 στοιχεία'), tg);
  const t1 = themaApoEggrafi(GUID, eggrafiApoThema(neo({ katopsi: A }), 'uid1'));
  assert.ok(somaIssue({ ergo: 'dokimi', guid: GUID, t: t1 }).includes('| Σημείο κάτοψης | x 1,00 · y 2,00 μ. · όροφος 2 |'));
  assert.ok(keimenoTelegram({ ergo: 'dokimi', guid: GUID, t: t1, issue: { n: 3 } }).includes('· σημείο κάτοψης\n'));
  // θέμα στοιχείων: όπως πριν
  const ts = themaApoEggrafi(GUID, eggrafiApoThema(neo({ stoixeia: [G1] }), 'uid1'));
  assert.ok(somaIssue({ ergo: 'dokimi', guid: GUID, t: ts }).includes('**Στοιχεία (GlobalId)**: 1'));
  assert.ok(!somaIssue({ ergo: 'dokimi', guid: GUID, t: ts }).includes('κάτοψης |'));
  assert.ok(keimenoTelegram({ ergo: 'dokimi', guid: GUID, t: ts, issue: { n: 3 } }).includes('· 1 στοιχεία\n'));
});
