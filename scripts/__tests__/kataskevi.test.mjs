// 3D-ΚΑΤ-01 (ADR-0038): ποια ομάδα πάει σε ποια σελίδα, το ευρετήριο κάθε σελίδας, κτίριο ανά στοιχείο και πακέτο, και το φίλτρο της
// γεωμετρίας. Φανταστικό μοντέλο. Η αληθινή σελίδα σε Chromium: selida_kataskevi.test.mjs.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import './v3_three.mjs';
import { STADIA, STADIO, einaiDiakosmitiko, fainetaiDiakosmitiko } from '../../public/kataskevi-diakosmitika.js';
import { epilegmenoiOrofoi, meTonOrofo, timiOrofon } from '../../public/kataskevi-orofoi.js';
import { agnostoKtirio, arxikoKtirio, arxikosOrofos, euretirioKtiriou, koutiKtiriou, krataKaiMetra, krataKataskevis, ktirioPaketou, mikraEpipeda, orofoiKataskevis, xromaKataskevis } from '../../public/kataskevi-koina.js';
import { KATASKEVI, SELIDES_OMADON, TELEIOMENO, euretirioSelidas } from '../../public/v3/selides_3d.js';
import { LOIPA, OMADES } from '../../public/v3/taxinomisi_epipedon.js';
import { KATIGORIES } from '../../public/leptomereies-koina.js';
import { KATIGORIES_KATASKEVIS, syndesmosFyllou } from '../../public/v3/syndesmos_kataskevis.js';
import { diavaseSyndesmoStoixeiou, ftiaxeSyndesmoStoixeiou } from '../../public/v3/syndesmos_stoixeiou.js';
import { ktiriaIfc, seiresKtirion } from '../ifc_ktiria.mjs';
import { etoimase } from '../montela_etoimasia.mjs';
import { glb } from './selida_pseytika.mjs';
import { DIAK, HM, KAL, KYRIA, METALLIKA, fantastikoMontelo, xorisKaloupi } from './kataskevi_fantastika.mjs';

const { idx } = fantastikoMontelo();
const ids = e => e.orofoi.map(o => o.id);

test('κάθε ομάδα επιπέδων έχει τη σελίδα της· τα καλούπια μόνο στην κατασκευή', () => {
  assert.deepEqual(Object.keys(SELIDES_OMADON).sort(), [...OMADES, LOIPA].map(o => o.id).sort());
  for (const [k, s] of Object.entries(SELIDES_OMADON)) assert.ok(s.length && s.every(x => [TELEIOMENO, KATASKEVI].includes(x)), k);
  assert.deepEqual(Object.keys(SELIDES_OMADON).filter(k => SELIDES_OMADON[k].includes(KATASKEVI)), ['A', 'K', 'M']);
  assert.deepEqual(SELIDES_OMADON.K, [KATASKEVI]);
});

test('τελειωμένο κτίριο: χωρίς τα πακέτα και τα επίπεδα των καλουπιών, όλα τα άλλα όπως ήταν', () => {
  const prin = JSON.stringify(idx), e = euretirioSelidas(idx, TELEIOMENO);
  assert.equal(JSON.stringify(idx), prin, 'το αρχικό δεν αλλάζει');
  assert.deepEqual(ids(e), ['0', '1', 'hm']);
  assert.deepEqual(e.synoda.map(s => s.paketo), ['hm']);
  assert.deepEqual([...new Set(e.materials.map(m => m.layer))], ['ΦΕΡΩΝ', 'ΚΟΥΦΩΜΑΤΑ', 'ΣΚΑΛΕΣ', 'ΕΡΚΕΡ', HM]);
  assert.equal(e.layers, idx.layers, 'τα χρώματα: το ίδιο αντικείμενο με της σελίδας');
  assert.equal(euretirioSelidas(e, TELEIOMENO), e, 'χωρίς καλούπια δεν αλλάζει τίποτα');
  assert.deepEqual([e.xoroi, e.koufomata, e.pigi], [idx.xoroi, idx.koufomata, idx.pigi]);
  // χωρίς δηλωμένα πακέτα: το έδαφος μένει συνοδό· επίπεδο καλουπιού μέσα στο αρχείο ορόφου δεν μένει χωρίς κουμπί
  const palio = euretirioSelidas({ orofoi: [{ id: '0' }, { id: 'ed' }], layers: { [KAL('T1')]: '#000' }, materials: [{ layer: KAL('T1') }] }, TELEIOMENO);
  assert.deepEqual([ids(palio), palio.synoda, palio.materials.length], [['0', 'ed'], undefined, 1]);
  assert.equal(euretirioSelidas(null, TELEIOMENO), null);
});

test('κατασκευή: μόνο φέρων και καλούπια, κανένα αρχείο άλλης ομάδας', () => {
  const e = euretirioSelidas(idx, KATASKEVI);
  assert.deepEqual(ids(e), ['0', '1', 'kal_T1_0', 'kal_T2_0']);
  assert.ok(!('xoroi' in e) && !('koufomata' in e));
  assert.ok(!e.materials.some(m => m.layer === HM) && e.materials.some(m => m.layer === 'ΕΡΚΕΡ'), 'τα επίπεδα του ορόφου μένουν: έχουν και φέροντα');
  assert.deepEqual(euretirioSelidas({ orofoi: [{ id: '0' }, { id: 'ed' }] }, KATASKEVI).orofoi, [{ id: '0' }], 'ούτε το έδαφος');
});

test('ένα κτίριο: δικά του πακέτα, κάμερα στο καλούπι του', () => {
  const e = euretirioKtiriou(idx, 'T2');
  assert.deepEqual(ids(e), ['0', '1', 'kal_T2_0']);
  assert.deepEqual(e.orofoi[0].bbox, e.orofoi[2].bbox);
  assert.deepEqual(e.orofoi[1].bbox, idx.orofoi[1].bbox, 'χωρίς καλούπι: το κουτί του ορόφου');
  assert.deepEqual(orofoiKataskevis(e).map(o => [o.id, o.kaloupi]), [['0', true], ['1', false]]);
  assert.deepEqual([arxikosOrofos(orofoiKataskevis(e), '1'), arxikosOrofos(orofoiKataskevis(e), 'x'), arxikosOrofos([], '1')], ['1', '0', null]);
  const AB = ['Α', 'Β'];
  assert.deepEqual([ktirioPaketou({ epipeda: ['ΚΑΛΟΥΠΙ_ΔΕΣΙΜΟ_Β'] }, AB), ktirioPaketou({ epipeda: ['ΚΑΛΟΥΠΙ_ΔΕΣΙΜΟ'] }, AB), ktirioPaketou({ ktirio: 'A', epipeda: ['ΚΑΛΟΥΠΙ_ΔΕΣΙΜΟ_Β'] }, AB)], ['Β', null, 'Α']);
});

test('άνοιγμα χωρίς παραμέτρους: το πρώτο κτίριο που έχει καλούπι, στον όροφο που το έχει', () => {
  const x = xorisKaloupi(idx, 'T1'), orofos = (i, k, o = null) => arxikosOrofos(orofoiKataskevis(euretirioKtiriou(i, k)), o);
  assert.deepEqual([arxikoKtirio(idx, null), arxikoKtirio(x, null), orofos(x, 'T2')], ['T1', 'T2', '0']);
  const pano = { ...x, synoda: x.synoda.map(s => (s.paketo === 'kal_T2_0' ? { ...s, me: ['1'] } : s)) };   // το καλούπι όχι στον πρώτο όροφο
  assert.deepEqual([arxikoKtirio(pano, null), orofos(pano, 'T2')], ['T2', '1']);
  assert.deepEqual([arxikoKtirio(x, 'T1'), arxikoKtirio(x, null, '1'), arxikoKtirio(x, 'x')], ['T1', 'T2', 'T2'], 'ό,τι ζητά η διεύθυνση προηγείται');
  assert.equal(arxikoKtirio({ ...idx, synoda: idx.synoda.map(s => (s.paketo === 'kal_T2_0' ? { ...s, me: ['1'] } : s)) }, null, '1'), 'T2', 'το κτίριο που έχει καλούπι σε αυτόν τον όροφο');
  assert.deepEqual([arxikoKtirio(xorisKaloupi(x, 'T2'), null), arxikoKtirio({ orofoi: [{ id: '0' }], synoda: [] }, null)], ['T1', null], 'πουθενά καλούπι');
});

test('κάδρο: ο όροφος χωρίς καλούπι παίρνει το κουτί όσων φαίνονται, ο όροφος με καλούπι κρατά του καλουπιού', () => {
  const e = euretirioKtiriou(idx, 'T2'), kaloupiou = e.orofoi[0].bbox, k = krataKaiMetra(e, f => f.n !== 'ξένο');
  for (const id of ['0', '1']) assert.deepEqual([['ξένο', 0], ['α', 12], ['β', 14]].map(([n, x], i) => k({ n, bb: [x, 3, 0, x + 1, 5, 1] }, i, id)), [false, true, true]);
  assert.deepEqual([e.orofoi[0].bbox, e.orofoi[1].bbox], [kaloupiou, [12, 3, 0, 15, 5, 1]]);
  assert.notDeepEqual(idx.orofoi[1].bbox, e.orofoi[1].bbox, 'το κοινό ευρετήριο δεν αλλάζει');
});

test('πολλοί όροφοι: διεύθυνση, κλικ που προσθέτει ή βγάζει, ένας μένει πάντα', () => {
  const l = ['-1', '0', '1', 'st'].map(id => ({ id }));
  assert.deepEqual(['1', '1,-1', 'ola', '1,x', '', null, 'x'].map(t => epilegmenoiOrofoi(l, t).join()), ['1', '-1,1', '-1,0,1,st', '1', '', '', '']);
  assert.deepEqual([[], ['1', '0'], ['st', '1', '0', '-1']].map(ids => timiOrofon(l, ids)), [null, '0,1', 'ola']);
  assert.equal(timiOrofon(l.slice(0, 1), ['-1']), '-1', 'κτίριο με έναν όροφο: όχι «ola»');
  assert.deepEqual([['0', '1'], ['0,1', '0'], ['0', '0'], ['-1,0,1', 'st'], ['ola', '0']].map(([t, id]) => meTonOrofo(l, t, id)), ['0,1', '1', '0', 'ola', '-1,1,st']);
  assert.deepEqual([arxikosOrofos(l, 'st,0'), arxikosOrofos(l, '0,1,2'), arxikosOrofos(l, '-1,0,1,st'), arxikosOrofos(l, '7,8')], ['0,st', '0,1', 'ola', '-1'], 'όσοι υπάρχουν, αλλιώς ο πρώτος');
  const pano = { ...xorisKaloupi(idx, 'T1'), synoda: idx.synoda.filter(s => s.paketo !== 'kal_T1_0').map(s => (s.paketo === 'kal_T2_0' ? { ...s, me: ['1'] } : s)) };
  assert.equal(arxikoKtirio(pano, null, '0,1'), 'T2', 'το κτίριο με καλούπι σε έναν από τους ζητούμενους');
});

test('όλο το κτίριο: μόνο όταν ζητηθεί, κάδρο με όλους τους ορόφους πάνω στο κτίριο, μικρά κομμάτια του καλουπιού', () => {
  const e = euretirioKtiriou(idx, 'T2'), l = orofoiKataskevis(e), k = e.orofoi[2].bbox;
  assert.deepEqual([arxikosOrofos(l, 'ola'), arxikosOrofos(l, null), arxikosOrofos(l.slice(0, 1), 'ola'), arxikoKtirio(idx, null, 'ola')], ['ola', '0', '0', 'T1']);
  assert.deepEqual(koutiKtiriou(e, ['1']), idx.orofoi[1].bbox, 'μόνο οι όροφοι που φαίνονται');
  assert.deepEqual(koutiKtiriou(e), [k[0], Math.min(...e.orofoi.map(o => o.bbox[1])), k[2], k[3], idx.orofoi[1].bbox[4], k[5]]);
  const xoris = euretirioKtiriou(xorisKaloupi(idx, 'T1'), 'T1');
  assert.deepEqual([koutiKtiriou(xoris)[0], koutiKtiriou(xoris)[3]], [idx.orofoi[0].bbox[0], idx.orofoi[0].bbox[3]], 'χωρίς καλούπι: ό,τι λέει το ευρετήριο');
  const layers = Object.fromEntries(['ΚΑΛΟΥΠΙ_ΜΑΔΕΡΙΑ_ΣΦΗΝΕΣ_Β', 'ΚΑΛΟΥΠΙ_ΜΕΤΑΛΛΙΚΑ_ΚΛΕΙΔΙΑ_ΝΤΙΖΕΣ_Α', 'ΚΑΛΟΥΠΙ_ΔΕΣΙΜΟ', 'ΚΑΛΟΥΠΙ_ΚΥΡΙΑ_ΞΥΛΑ_Β', 'ΦΕΡΩΝ'].map(x => [x, '#000']));
  assert.deepEqual(mikraEpipeda({ layers }), Object.keys(layers).slice(0, 3));
});

test('στήριξη: μία εκδοχή ανά όροφο, προεπιλογή λατάκια· όπου λείπει η ζητούμενη, αυτή που υπάρχει', () => {
  const { idx: x } = fantastikoMontelo('dokimi', { metallika: ['T2'] }), paketa = (i, k, st) => euretirioKtiriou(i, k, st).synoda.map(s => s.paketo);
  assert.deepEqual([paketa(x, 'T2'), paketa(x, 'T2', 'metallika'), paketa(x, 'T1', 'metallika')], [['kal_T2_0'], ['kal_T2_0_m'], ['kal_T1_0']]);
  assert.deepEqual(ids(euretirioKtiriou(x, 'T2', 'metallika')), ['0', '1', 'kal_T2_0_m'], 'το άλλο πακέτο ούτε στο ευρετήριο');
  const o = (k, st) => orofoiKataskevis(euretirioKtiriou(x, k, st)).map(({ kaloupi, ekdoxi, ekdoxes }) => [kaloupi, ekdoxi, ekdoxes]);
  assert.deepEqual(o('T2', 'metallika'), [[true, 'metallika', ['lataki', 'metallika']], [false, null, []]]);
  assert.deepEqual(o('T1', 'metallika')[0], [true, 'lataki', ['lataki']]);
  const mono = { ...x, orofoi: x.orofoi.filter(i => i.id !== 'kal_T2_0'), synoda: x.synoda.filter(s => s.paketo !== 'kal_T2_0') };
  assert.deepEqual(paketa(mono, 'T2'), ['kal_T2_0_m'], 'μόνο μεταλλικά: φαίνονται');
  // το κανονικό 3D δεν δείχνει καμία από τις δύο
  const t = euretirioSelidas(x, TELEIOMENO);
  assert.deepEqual([ids(t), t.materials.some(m => m.layer.startsWith('ΚΑΛΟΥΠΙ')), METALLIKA(KAL('T2'))], [['0', '1', 'hm'], false, 'ΚΑΛΟΥΠΙ_ΜΕΤΑΛΛΙΚΑ_ΚΟΛΟΝΕΣ_T2']);
});

test('διακοσμητικά όψεων: ίδια πακέτα και στις δύο σελίδες, του κτιρίου, χωρίς να μετρούν ως καλούπι', () => {
  const { idx: x } = fantastikoMontelo('dokimi', { metallika: ['T2'], diakosmitika: ['T2'] }), D = ['diak_T2_0', 'diak_sk_T2_0', 'diak_T2_1', 'diak_sk_T2_1'];
  assert.deepEqual(euretirioSelidas(x, TELEIOMENO).synoda.map(s => s.paketo), [...D, 'hm']);
  const e = euretirioKtiriou(x, 'T2', 'metallika');
  assert.deepEqual(e.synoda.map(s => s.paketo), ['kal_T2_0_m', ...D], 'η στήριξη διαλέγει μόνο καλούπι');
  assert.deepEqual(euretirioKtiriou(x, 'T1').synoda.map(s => s.paketo), ['kal_T1_0']);
  assert.deepEqual(orofoiKataskevis(e).map(o => [o.id, o.kaloupi, o.ekdoxi, o.ekdoxes]), [['0', true, 'metallika', ['lataki', 'metallika']], ['1', false, null, []]]);
  assert.deepEqual(e.orofoi.map(o => [o.id, o.bbox]).slice(0, 2), euretirioKtiriou(fantastikoMontelo('dokimi', { metallika: ['T2'] }).idx, 'T2', 'metallika').orofoi.map(o => [o.id, o.bbox]).slice(0, 2), 'ίδιο κάδρο');
  assert.equal(arxikoKtirio(xorisKaloupi(xorisKaloupi(x, 'T1'), 'T2'), null), 'T2', 'το μεταλλικό καλούπι, όχι τα διακοσμητικά');
  assert.ok(krataKataskevis(x, 'T2')({ n: 'x', ly: DIAK('ΣΚΕΛΕΤΟΣ', 'T2'), ifc: 'IfcMember' }, 0, 'diak_sk_T2_0'));
  assert.equal(xromaKataskevis({ layer: DIAK('ΣΟΒΑΣ', 'T2'), yliko: 'Σκυρόδεμα' }), null);
});

test('στάδια διακοσμητικών: πρώτα ο σκελετός, η τελική επιφάνεια κλειστή· ποτέ σανίδα ή σοβάς πάνω από ό,τι ζητήθηκε', () => {
  const eidi = ['ΣΟΒΑΣ', 'ΤΣΙΜΕΝΤΟΣΑΝΙΔΑ', 'ΣΚΕΛΕΤΟΣ', 'ΑΓΚΥΡΙΑ', 'ΝΕΟ'], ti = (s, k) => eidi.filter(e => fainetaiDiakosmitiko(k ? DIAK(e, k) : `ΔΙΑΚΟΣΜΗΤΙΚΑ_${e}`, s));
  assert.equal(STADIO, 'skeletos');
  for (const k of ['Β', 'T2', null]) assert.deepEqual(Object.keys(STADIA).map(s => ti(s, k)), [['ΣΚΕΛΕΤΟΣ', 'ΑΓΚΥΡΙΑ', 'ΝΕΟ'], ['ΤΣΙΜΕΝΤΟΣΑΝΙΔΑ', 'ΣΚΕΛΕΤΟΣ', 'ΑΓΚΥΡΙΑ', 'ΝΕΟ'], ['ΣΟΒΑΣ'], []], k);
  assert.deepEqual(['ΔΙΑΚΟΣΜΗΤΙΚΑ', 'ΔΙΑΚΟΣΜΗΤΙΚΑ_ΣΟΒΑΣ_Β', KAL('T1')].map(einaiDiakosmitiko), [false, true, false], 'τα εσωτερικά μένουν στη δική τους ομάδα');
});

test('σκυρόδεμα από τον πίνακα υλικών του ADR-0037, ξύλα στο χρώμα του επιπέδου τους', () => {
  const { gemisma } = globalThis.PINAKAS_SXEDION.ylika.skyr, KOKKINO = '#c83c3c';
  for (const [layer, yliko] of [['ΦΕΡΩΝ', 'ΦΕΡ_ΣΚΥΡΟΔΕΜΑ'], ['ΦΕΡΩΝ', undefined], ['ΕΡΚΕΡ', 'Οπλισμένο σκυρόδεμα'], ['ΣΤΕΓΗ', 'Concrete C25/30']]) assert.equal(xromaKataskevis({ layer, yliko, layer_rgb: KOKKINO, yliko_rgb: KOKKINO }), gemisma, `${layer} ${yliko}`);
  assert.equal(xromaKataskevis({ layer: KAL('T1'), yliko: 'ΞΥΛΟ', layer_rgb: '#d9a441' }), null);
  assert.equal(xromaKataskevis({ layer: 'ΕΡΚΕΡ', yliko: 'ΔΑΠ_ΠΛΑΚΑΚΙ', layer_rgb: KOKKINO, yliko_rgb: '#ccccc7' }), '#ccccc7', 'όχι σκυρόδεμα: ούτε γκρι ούτε το χρώμα του επιπέδου');
  for (const f of ['kataskevi.js', 'kataskevi-koina.js']) assert.doesNotMatch(readFileSync(new URL(`../../public/${f}`, import.meta.url), 'utf8'), /#[0-9a-f]{6}\b/i, `${f}: χρώμα γραμμένο στον κώδικα`);
});

test('φέρον από την κλάση IFC: κάθε πλάκα, δοκάρι, κολόνα και τοιχίο φαίνεται, σε όποιο επίπεδο κι αν είναι', () => {
  const epipeda = [...OMADES.filter(o => o.id !== 'K').flatMap(o => o.epipeda), 'ΑΓΝΩΣΤΟ', ''], krata = krataKataskevis({ orofoi: [{ id: '0' }] }, null);
  const oxi = (ifc, alla = {}) => epipeda.filter(ly => !krata({ n: 'x', ly, ifc, ...alla }, 0, '0'));
  for (const k of ['IfcSlab', 'IfcSlab.FLOOR', 'IfcSlab.ROOF', 'IfcBeam.BEAM', 'IfcBeam.LINTEL', 'IfcColumn.COLUMN', 'IfcFooting', 'IfcPile', 'IfcStairFlight.WINDER', 'IfcWall.SHEAR']) assert.deepEqual(oxi(k), [], k);
  assert.deepEqual([oxi('IfcWall', { fero: true }), oxi('IfcWall.PARAPET', { mat: 'Οπλισμένο σκυρόδεμα' }), oxi('IfcWall', { mat: 'Concrete C25/30' })], [[], [], []], 'τοιχίο');
  // στοιχείο χωρίς πεδίο ifc: η κλάση είναι στη διαδρομή του
  assert.ok(krata({ ly: 'ΣΤΕΓΗ', p: 'ΥΠΟΓΕΙΟ/IfcSlab/ΠΛΑΚΑ' }, 0, '0'));
  assert.ok(!krata({ ly: 'ΣΚΑΛΕΣ', p: 'ΥΠΟΓΕΙΟ/IfcCovering/ΠΑΤΗΜΑ' }, 0, '0'));
  // ό,τι δεν είναι φέρον μένει έξω
  for (const [ly, ifc, alla] of [['ΤΟΙΧΟΠΟΙΙΕΣ', 'IfcWall.STANDARD', { mat: 'ΤΟΥΒΛΟ' }], ['ΕΡΚΕΡ', 'IfcWall.STANDARD', { mat: 'ΤΟΥΒΛΟ' }], ['ΦΕΡΩΝ', 'IfcWall', { fero: false }], ['ΚΟΥΦΩΜΑΤΑ', 'IfcWindow'], ['ΣΚΑΛΕΣ', 'IfcCovering.FLOORING'], ['ΚΟΥΦΩΜΑΤΑ', 'IfcMember']]) assert.ok(!krata({ ly, ifc, ...alla }, 0, '0'), `${ly} ${ifc}`);
  assert.ok(krata({ ly: 'ΣΚΑΛΕΣ', ifc: 'IfcBuildingElementPart' }, 0, '0'), 'τα σκαλιά');
});

test('κτίριο κάθε στοιχείου: από το IFC μέσα από το ευρετήριο, όχι από το όνομα', () => {
  const ktiria = ['Α', 'Β'].map(ktirio => ({ ktirio })), ix = { pigi: { ktiria }, orofoi: [{ id: '0', ktiria: [['A', 2], ['B', 1], [null, 1]] }, { id: '1' }] };
  const f = { n: 'B_ΚΟΛΩΝΑ', ly: 'ΦΕΡΩΝ', ifc: 'IfcColumn' }, menei = (k, o) => [0, 1, 2, 3].map(i => krataKataskevis(ix, k)(f, i, o));
  assert.deepEqual([menei('Α', '0'), menei('Β', '0')], [[true, true, false, true], [false, false, true, true]], 'ελληνικό και λατινικό γράμμα το ίδιο· χωρίς κτίριο σε όλα');
  assert.deepEqual([menei('Β', '1'), agnostoKtirio(ix, '1'), agnostoKtirio(ix, '0')], [[true, true, true, true], true, false], 'δεν το γράφει: φαίνεται όλος ο φέρων, και η σελίδα το λέει');
  assert.equal(agnostoKtirio({ orofoi: [{ id: '0' }] }, '0'), false, 'ένα κτίριο: δεν χρειάζεται');
});

const G = n => `${'0'.repeat(21)}${n}`;
const IFC = `ISO-10303-21;
DATA;
#1=IFCSITE('${G('S')}',$,'x',$,$,$,$,$,$,$,$,$,$,$);
#2=IFCBUILDING('${G('A')}',$,'A',$,$,$,$,$,$,$,$,$);
#3=IFCBUILDING('${G('B')}',$,'B',$,$,$,$,$,$,$,$,$);
#4=IFCBUILDINGSTOREY('${G('C')}',$,'00',$,$,$,$,$,$,0.);
#5=IFCBUILDINGSTOREY('${G('D')}',$,'00',$,$,$,$,$,$,0.);
#10=IFCSLAB('${G('1')}',$,'B_ όνομα; που παραπλανά',$,$,$,$,$,.FLOOR.);
#11=IFCSTAIR('${G('2')}',$,'x',$,$,$,$,$,$);
#12=IFCSTAIRFLIGHT('${G('3')}',$,'x',$,$,$,$,$,$,$,$,$,$);
#13=IFCWALL('${G('4')}',$,'x',$,$,$,$,$,$);
#20=IFCRELAGGREGATES('${G('5')}',$,$,$,#1,(#2,#3));
#21=IFCRELAGGREGATES('${G('6')}',$,$,$,#2,(#4));
#22=IFCRELAGGREGATES('${G('7')}',$,$,$,#3,(#5));
#23=IFCRELAGGREGATES('${G('8')}',$,$,$,#11,(#12));
#24=IFCRELCONTAINEDINSPATIALSTRUCTURE('${G('9')}',$,$,$,(#10),#4);
#25=IFCRELCONTAINEDINSPATIALSTRUCTURE('${G('E')}',$,$,$,(#11),#5);
#26=IFCRELCONTAINEDINSPATIALSTRUCTURE('${G('F')}',$,$,$,(#13),#1);
ENDSEC;`;
test('ανέβασμα: το κτίριο βγαίνει από τη χωρική δομή του IFC και γράφεται στο ευρετήριο, τα GLB μένουν ίδια', () => {
  const k = ktiriaIfc(Buffer.from(IFC));
  assert.deepEqual([1, 2, 3, 4].map(n => k.get(G(n)) ?? null), ['A', 'B', 'B', null], 'μέρος σκάλας: μέσα από τη σκάλα· στο οικόπεδο: κανένα');
  assert.throws(() => ktiriaIfc(Buffer.from('όχι')), /IFC/);
  assert.equal(seiresKtirion([{ gid: 'xeno' }, {}], k), null);
  const f = mkdtempSync(join(tmpdir(), 'kataskevi-'));
  try {
    const b = glb([1, 2, 3, 4].map(n => ({ gid: G(n), n: 'x', y: 0, bb: [0, 0, 0, 1, 1, 1] })), [{ layer: 'ΦΕΡΩΝ', layer_rgb: '#000', yliko_rgb: '#000' }]), sha256 = createHash('sha256').update(b).digest('hex');
    writeFileSync(join(f, 'montelo_3d_0.glb'), b);
    writeFileSync(join(f, 'montelo_3d_index.json'), JSON.stringify({ orofoi: [{ id: '0', sha256 }] }));
    const xoris = etoimase(f).dedomena, me = etoimase(f, { ktiria: k }).dedomena;
    assert.deepEqual(JSON.parse(me.index).orofoi, [{ id: '0', sha256, ktiria: [['A', 1], ['B', 2], [null, 1]] }]);
    assert.equal(me['0'], xoris['0']);
    assert.equal(JSON.parse(xoris.index).orofoi[0].ktiria, undefined);
  } finally { rmSync(f, { recursive: true, force: true }); }
});

test('σύνδεσμοι: φύλλο καλουπιών → «3D Κατασκευής» με κτίριο και όροφο, κάθε άλλο φύλλο → το τελειωμένο κτίριο', () => {
  const g = [G(1), G(2)], sto3d = [{ ktirio: 'Α', orofos: '1', stoixeia: g }], kal = { katigoria: 'kaloupia', ktiria: ['Α', 'Β'], sto3d };
  const u = new URL(syndesmosFyllou('dokimi', kal, [G(1)]), 'https://paradeigma.example');
  assert.deepEqual([u.pathname, Object.fromEntries(u.searchParams), diavaseSyndesmoStoixeiou(u.hash)], ['/kataskevi.html', { ergo: 'dokimi', ktirio: 'Α', orofos: '1' }, [G(1)]]);
  const sk = x => Object.fromEntries(new URL(x, 'https://paradeigma.example').searchParams);
  assert.deepEqual(sk(syndesmosFyllou('dokimi', kal, [G(9)])), { ergo: 'dokimi' }, 'δεν ξέρει πού: η σελίδα το ψάχνει');
  assert.deepEqual(sk(syndesmosFyllou('dokimi', { ...kal, ktiria: ['Β'] }, [G(9)])), { ergo: 'dokimi', ktirio: 'Β' });
  for (const k of Object.keys(KATIGORIES).filter(x => x !== 'kaloupia')) assert.equal(syndesmosFyllou('dokimi', { ...kal, katigoria: k }, g), ftiaxeSyndesmoStoixeiou('dokimi', g), k);
  assert.ok(KATIGORIES_KATASKEVIS.every(k => Object.hasOwn(KATIGORIES, k)));
  assert.equal(syndesmosFyllou('dokimi', kal, ['x']), null);
});

test('φίλτρο γεωμετρίας: μένουν τα τρίγωνα όσων κρατά η σελίδα, με νέα αρίθμηση', async () => {
  const THREE = await import('three'), { krataStoixeia } = await import('../../public/v3/filtro_stoixeion.js');
  const plegma = fid => {   // ένα τρίγωνο ανά στοιχείο, x = ο αριθμός του
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(Int16Array.from(fid.flatMap(i => [i, 0, 0, i, 1, 0, i, 0, 1])), 3));
    g.setAttribute('_feature_id_0', new THREE.BufferAttribute(Uint8Array.from(fid.flatMap(i => [i, i, i])), 1));
    g.setIndex(fid.flatMap((_, k) => [3 * k, 3 * k + 1, 3 * k + 2]));
    return new THREE.Mesh(g, new THREE.MeshBasicMaterial());
  };
  const skini = new THREE.Group(), feats = [0, 1, 2, 3].map(i => ({ n: String(i) }));
  const [a, b, c] = [plegma([0, 1, 2]), plegma([1]), plegma([3])];
  skini.add(a, b, c);
  assert.equal(krataStoixeia(skini, feats, () => true), feats, 'όλα μένουν: καμία αλλαγή');
  const nea = krataStoixeia(skini, feats, f => f.n !== '1');
  assert.deepEqual(nea.map(f => f.n), ['0', '2', '3']);
  assert.deepEqual(skini.children, [a, c], 'άδειο πλέγμα δεν μένει στη σκηνή');
  const lista = (m, k) => { const x = m.geometry.getAttribute(k); return Array.from({ length: x.count }, (_, i) => x.getX(i)); };
  assert.deepEqual([lista(a, '_feature_id_0'), lista(a, 'position'), [...a.geometry.index.array]], [[0, 0, 0, 1, 1, 1], [0, 0, 0, 2, 2, 2], [0, 1, 2, 3, 4, 5]]);
  assert.deepEqual(lista(c, '_feature_id_0'), [2, 2, 2]);
  assert.ok(!a.geometry.getAttribute('normal'));
});

test('προβολέας χωρίς ρύθμιση = τελειωμένο κτίριο, άρα κάθε σελίδα με 3D περνά από τον πίνακα', () => {
  assert.match(readFileSync(new URL('../../public/v3/pyrinas.js', import.meta.url), 'utf8'), /const idx = euretirioSelidas\(r\.euretirio, r\.selida \?\? TELEIOMENO\);/);
});
