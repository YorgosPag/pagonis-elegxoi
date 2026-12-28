// 3D-ΚΑΤ-01 (ADR-0037): ποια ομάδα πάει σε ποια σελίδα, το ευρετήριο κάθε σελίδας, κτίριο ανά στοιχείο και πακέτο, και το φίλτρο της
// γεωμετρίας. Φανταστικό μοντέλο. Η αληθινή σελίδα σε Chromium: selida_kataskevi.test.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import './v3_three.mjs';
import { arxikosOrofos, euretirioKtiriou, krataKataskevis, ktirioPaketou, ktirioStoixeiou, orofoiKataskevis } from '../../public/kataskevi-koina.js';
import { KATASKEVI, SELIDES_OMADON, TELEIOMENO, euretirioSelidas } from '../../public/v3/selides_3d.js';
import { LOIPA, OMADES } from '../../public/v3/taxinomisi_epipedon.js';
import { HM, KAL, KYRIA, fantastikoMontelo } from './kataskevi_fantastika.mjs';

const { idx } = fantastikoMontelo();
const ids = e => e.orofoi.map(o => o.id);

test('κάθε ομάδα επιπέδων έχει τη σελίδα της· τα καλούπια μόνο στην κατασκευή', () => {
  assert.deepEqual(Object.keys(SELIDES_OMADON).sort(), [...OMADES, LOIPA].map(o => o.id).sort());
  for (const [k, s] of Object.entries(SELIDES_OMADON)) assert.ok(s.length && s.every(x => [TELEIOMENO, KATASKEVI].includes(x)), k);
  assert.deepEqual(Object.keys(SELIDES_OMADON).filter(k => SELIDES_OMADON[k].includes(KATASKEVI)), ['A', 'K']);
  assert.deepEqual(SELIDES_OMADON.K, [KATASKEVI]);
});

test('τελειωμένο κτίριο: χωρίς τα πακέτα και τα επίπεδα των καλουπιών, όλα τα άλλα όπως ήταν', () => {
  const prin = JSON.stringify(idx), e = euretirioSelidas(idx, TELEIOMENO);
  assert.equal(JSON.stringify(idx), prin, 'το αρχικό δεν αλλάζει');
  assert.deepEqual(ids(e), ['0', '1', 'hm']);
  assert.deepEqual(e.synoda.map(s => s.paketo), ['hm']);
  assert.deepEqual([...new Set(e.materials.map(m => m.layer))], ['ΦΕΡΩΝ', 'ΚΟΥΦΩΜΑΤΑ', 'ΣΚΑΛΕΣ', HM]);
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
  assert.ok(!e.materials.some(m => ['ΚΟΥΦΩΜΑΤΑ', HM].includes(m.layer)));
  assert.deepEqual(euretirioSelidas({ orofoi: [{ id: '0' }, { id: 'ed' }] }, KATASKEVI).orofoi, [{ id: '0' }], 'ούτε το έδαφος');
});

test('ένα κτίριο: δικά του πακέτα, κάμερα στο καλούπι του, στοιχεία από το όνομα', () => {
  const e = euretirioKtiriou(idx, 'T2');
  assert.deepEqual(ids(e), ['0', '1', 'kal_T2_0']);
  assert.deepEqual(e.orofoi[0].bbox, e.orofoi[2].bbox);
  assert.deepEqual(e.orofoi[1].bbox, idx.orofoi[1].bbox, 'χωρίς καλούπι: το κουτί του ορόφου');
  assert.deepEqual(orofoiKataskevis(e).map(o => [o.id, o.kaloupi]), [['0', true], ['1', false]]);
  assert.deepEqual([arxikosOrofos(orofoiKataskevis(e), '1'), arxikosOrofos(orofoiKataskevis(e), 'x'), arxikosOrofos([], '1')], ['1', '0', null]);
  // ελληνικό όνομα κτιρίου, λατινικό πρόθεμα
  const AB = ['Α', 'Β'];
  assert.deepEqual(['ΚΟΛΩΝΑ_1', 'B_ΚΟΛΩΝΑ_1', 'Β_ΠΛΑΚΑ', 'ΒΑΣΗ_1'].map(n => ktirioStoixeiou({ n }, AB)), ['Α', 'Β', 'Β', 'Α']);
  assert.deepEqual([ktirioPaketou({ epipeda: ['ΚΑΛΟΥΠΙ_ΔΕΣΙΜΟ_Β'] }, AB), ktirioPaketou({ epipeda: ['ΚΑΛΟΥΠΙ_ΔΕΣΙΜΟ'] }, AB)], ['Β', null]);
  const krata = krataKataskevis(['T1', 'T2'], 'T2');
  assert.deepEqual([['T2_ΚΟΛΩΝΑ', 'ΦΕΡΩΝ', 'IfcColumn'], ['ΚΟΛΩΝΑ', 'ΦΕΡΩΝ', 'IfcColumn'], ['T2_ΠΑΤΗΜΑ', 'ΣΚΑΛΕΣ', 'IfcCovering.FLOORING'], ['T2_ΠΑΡΑΘΥΡΟ', 'ΚΟΥΦΩΜΑΤΑ', 'IfcWindow'], ['Κύριο ξύλο', KYRIA('T2'), 'IfcMember']]
    .map(([n, ly, ifc]) => krata({ n, ly, ifc })), [true, false, false, false, true]);
  assert.equal(krataKataskevis([], null)({ n: 'T2_ΚΟΛΩΝΑ', ly: 'ΦΕΡΩΝ' }), true, 'μοντέλο χωρίς δηλωμένα κτίρια: όλος ο φέρων');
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
