// ΦΩΣ-ΑΕΡΑΣ-01: χρωματισμός των χώρων στο 3D (fos_aeras_3d.js): lazy, χρώμα ανά χώρο, X-ray και επαναφορά, φίλτρο, κλικ,
// άλλος χρωματισμός. Συνθετικά κουτιά, χωρίς browser· η εμφάνιση στη σελίδα ελέγχεται στο selida_fos_aeras.test.mjs.
import './v3_three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { SHA_PSI, SHA_X, aerismos, fotismos, gid } from './fos_aeras_pseytika.mjs';

const THREE = await import('three');
const { fosAeras3d } = await import('../../public/v3/fos_aeras_3d.js');
const { xoroi3d } = await import('../../public/v3/xoroi3d.js');
const { Gegonota } = await import('../../public/v3/gegonota.js');
const { enose, KATASTASEIS } = await import('../../public/v3/fos_aeras.js');

const S = gid('SALONI'), L = gid('LOUTRO'), K = gid('SKALA'), A = gid('APOTHIKI'), X = gid('XORIS');
// 1ος: σαλόνι και λουτρό δίπλα δίπλα (x), δωμάτιο χωρίς εγγραφή ΠΙΣΩ από το σαλόνι (z)· αποθήκη και σκάλα στον 2ο
const DOMATIA = [{ gid: S, f: '1', n: 'Σαλόνι', bb: [0, 0, 0, 1, 1, 1] }, { gid: L, f: '1', n: 'Λουτρό', bb: [2, 0, 0, 3, 1, 1] }, { gid: X, f: '1', n: 'Άλλο', bb: [0, 0, -3, 1, 1, -2] }, { gid: A, f: '2', n: 'Αποθήκη', bb: [0, 3, 0, 1, 4, 1] }];
const XOROI = [{ gid: gid('AKINITO'), f: '1', n: 'Ακίνητο', bb: [0, 0, 0, 5, 1, 1] }, { gid: K, f: '2', n: 'Σκάλα', bb: [2, 3, 0, 3, 4, 1] }];

/** Όπως η εξαγωγή: ένα πλέγμα ανά όροφο, με _feature_id_0 ανά κορυφή. */
function gltf(feats) {
  const scene = new THREE.Group();
  for (const f of new Set(feats.map(x => x.f))) {
    const thesi = [], fid = [], ix = [];
    feats.forEach((x, i) => {
      if (x.f !== f) return;
      const [a, b, c, d, e, g] = x.bb, k = new THREE.BoxGeometry(d - a, e - b, g - c).translate((a + d) / 2, (b + e) / 2, (c + g) / 2), n0 = thesi.length / 3;
      thesi.push(...k.attributes.position.array); fid.push(...Array(k.attributes.position.count).fill(i)); ix.push(...[...k.index.array].map(v => v + n0));
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(thesi, 3)); g.setAttribute('_feature_id_0', new THREE.Float32BufferAttribute(fid, 1)); g.setIndex(ix);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial()); m.material.userData = { layer: 'ΧΩΡΟΙ_ΑΚΙΝΗΤΩΝ' };
    scene.add(m);
  }
  return { scene, parser: { json: { meshes: [{ extras: { features: feats } }] } } };
}

function neo({ dilosi = true, pigi = null, stoixeio = null } = {}) {
  const json = JSON.stringify(enose(fotismos(), aerismos()).dedomena), sha = createHash('sha256').update(json).digest('hex');
  const ev = new Gegonota(), log = [], FL = new Map([['1', { group: new THREE.Group() }], ['2', { group: new THREE.Group() }]]);
  const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 100); camera.position.set(0.5, 0.5, 20); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
  let emf = 'skiasi', oratoi = ['1', '2'];
  const ctx = {
    THREE, ev, FL, camera, log, renderer: { clippingPlanes: [] }, oratoi: () => oratoi, zitaSxediasi() {}, xromaEpilogis: { value: new THREE.Color('#ff8800') },
    ndc: (x, y) => new THREE.Vector2(x, y), aktina: () => (stoixeio ? [stoixeio] : []),
    idx: { xoroi: { sha256: 'x', layers: { ΧΩΡΟΙ_ΑΚΙΝΗΤΩΝ: '#5aa0e6' } }, domatia: { sha256: 'd' }, pigi: { ktiria: [{ ktirio: 'Χ', sha256: SHA_X }, { ktirio: 'Ψ', sha256: SHA_PSI }] },
      ...(dilosi ? { fos_aeras: { sha256: sha, meletes: { fotismos: '2026-01-31', aerismos: '2026-01-31' }, xoroi: 4 } } : {}) },
    r: { fortosi: pigi ?? (async id => { log.push(id); return { sha, json }; }) },
    fortoseXorous: async (s, k = 'xoroi') => { log.push(k); return gltf(k === 'xoroi' ? XOROI : DOMATIA); },
    emfanisi: { api: t => { if (t) emf = t; return emf; }, get diafanes() { return emf === 'xray'; } },
    kanones: { api: { katharise: () => log.push('kanones:katharise') } },
    valeOrofo: async (f, l) => { log.push(`orofos:${f}:${l}`); oratoi = [f]; ev.emit('orofoi', {}); },
    ploigisi: { estiasi: (o, omala, b) => log.push(`estiasi:${b.min.x}:${b.max.y}`) },
  };
  const skini = new THREE.Scene(); for (const r of FL.values()) skini.add(r.group);
  ctx.xoroi = xoroi3d(ctx); ctx.fosAeras = fosAeras3d(ctx);
  return { ctx, fa: ctx.fosAeras, log, skini, emf: () => emf, ndcTou: (x, y) => [(x - 0.5) / 10, (y - 0.5) / 10] };
}
const strogg = m => Object.fromEntries([...m].map(([k, v]) => [k, Math.round(v * 100) / 100]));

test('χωρίς μελέτη στο ευρετήριο: κανένα σχήμα, καμία ανάγνωση, τα κλικ μένουν στην επιλογή', async () => {
  const { fa, log } = neo({ dilosi: false });
  assert.deepEqual([fa.energo, fa.sximata(), await fa.vale('ola'), fa.klik(0, 0), log], [false, [], false, false, []]);
});

test('lazy: τα σχήματα φαίνονται χωρίς φόρτωση· με την επιλογή βάφονται οι χώροι και των δύο GLB, σε X-ray', async () => {
  const { ctx, fa, log, emf } = neo(), gegonota = [];
  ctx.ev.on('fos_aeras', e => gegonota.push([e.sxima, e.ypomnima.length]));
  assert.equal(fa.sximata().length, 7); assert.deepEqual(log, []);
  assert.equal(await fa.vale('ola'), true);
  assert.deepEqual(log.sort(), ['domatia', 'fos_aeras', 'kanones:katharise', 'xoroi']);
  assert.equal(emf(), 'xray');
  assert.deepEqual(gegonota, [['ola', 0], ['ola', 5]]);
  assert.deepEqual(fa.ypomnima().map(g => [g.thesi, g.plithos]), [['ektos', 1], ['prosoxi', 1], ['den_elegxthike', 1], ['entaxei', 1], ['xoris_stoixeia', 1]]);
  // το δωμάτιο χωρίς εγγραφή γκρίζο· ο χώρος του ακινήτου (που περιέχει τα δωμάτια) δεν ζωγραφίζεται
  assert.deepEqual(strogg(fa.adiafaneies()), Object.fromEntries([[K, 'entaxei'], [S, 'ektos'], [L, 'prosoxi'], [X, 'xoris_stoixeia'], [A, 'den_elegxthike']].map(([g, k]) => [g, KATASTASEIS[k].adiafaneia])));
  const m = ctx.FL.get('1').group.children.find(g => g.name === 'fos_aeras_1').children[0], t = m.geometry.getAttribute('color'), c = new THREE.Color(KATASTASEIS.ektos.xroma);
  assert.deepEqual([t.itemSize, ...[t.getX(0), t.getY(0), t.getZ(0), t.getW(0)].map(v => v.toFixed(3))], [4, ...[c.r, c.g, c.b, 0.7].map(v => v.toFixed(3))]);
  assert.ok(m.material.vertexColors && m.material.transparent && !m.material.depthWrite);
});

test('άλλο σχήμα χωρίς νέα φόρτωση· το κλείσιμο γυρίζει την προβολή και κρύβει τους χώρους', async () => {
  const { ctx, fa, log, emf } = neo();
  await fa.vale('ola'); log.length = 0;
  await fa.vale('fysiko_fos');
  assert.deepEqual(log, ['kanones:katharise']);
  assert.deepEqual(fa.ypomnima().map(g => [g.thesi, g.plithos]), [['ektos', 1], ['entaxei', 1], ['den_apaiteitai', 2], ['xoris_stoixeia', 1]]);
  fa.katharise();
  assert.deepEqual([fa.sxima(), emf(), fa.ypomnima(), ctx.FL.get('1').group.children.find(g => g.name === 'fos_aeras_1').visible], [null, 'skiasi', [], false]);
  await fa.vale('ola'); ctx.emfanisi.api('grammes'); fa.katharise();
  assert.equal(emf(), 'grammes', 'προβολή που διάλεξε ο χρήστης στο μεταξύ μένει');
});

test('φίλτρο κατάστασης: οι άλλοι σβήνουν· δεύτερο πάτημα το αναιρεί· το επίπεδο «Χώροι» δεν ζωγραφίζεται από πάνω', async () => {
  const { ctx, fa } = neo();
  const xoroi = () => ctx.FL.get('1').group.children.find(g => g.name === 'xoroi_1').visible;
  ctx.xoroi.vale('ΧΩΡΟΙ_ΑΚΙΝΗΤΩΝ', true); await ctx.xoroi.fortose(); assert.equal(xoroi(), true);
  await fa.vale('ola'); assert.equal(xoroi(), false);
  fa.filtro('ektos');
  assert.deepEqual([fa.adiafaneies().get(S), fa.adiafaneies().get(L)], [KATASTASEIS.ektos.adiafaneia, 0.12]);
  fa.filtro('ektos');
  assert.equal(fa.adiafaneies().get(L), KATASTASEIS.prosoxi.adiafaneia);
  fa.katharise(); assert.equal(xoroi(), true, 'και ξαναφαίνεται μετά');
});

test('κλικ: σε X-ray ο χώρος, με δεύτερο κλικ ο επόμενος από πίσω· με Ctrl ή στο κενό πάει στην επιλογή στοιχείων', async () => {
  const { ctx, fa, skini, ndcTou } = neo({ stoixeio: { apostasi: 1 } });
  await fa.vale('ola'); skini.updateMatrixWorld(true);
  const p = ndcTou(0.5, 0.5);
  assert.equal(fa.klik(...p), true); assert.equal(fa.epilegmenos(), S);
  assert.ok(ctx.FL.get('1').group.children.find(g => g.name === 'fos_aeras_1').children.some(o => o.isLineSegments), 'περίγραμμα, όχι μόνο χρώμα');
  fa.klik(...p); assert.equal(fa.epilegmenos(), X, 'ο επόμενος σε βάθος');
  fa.klik(...p); assert.equal(fa.epilegmenos(), S, 'και πάλι από την αρχή');
  assert.equal(fa.klik(...p, { ctrlKey: true }), false);
  assert.equal(fa.klik(...ndcTou(9, 9)), false); assert.equal(fa.epilegmenos(), null, 'στο κενό καθαρίζει');
  ctx.emfanisi.api('skiasi');
  assert.equal(fa.klik(...p), false, 'χωρίς X-ray το στοιχείο που είναι μπροστά κερδίζει');
  ctx.emfanisi.api('xray'); ctx.renderer.clippingPlanes = [new THREE.Plane(new THREE.Vector3(1, 0, 0), -2)];
  assert.equal(fa.klik(...p), false, 'ό,τι έκοψε η τομή δεν πατιέται');
  ctx.renderer.clippingPlanes = []; fa.filtro('prosoxi');
  assert.equal(fa.klik(...p), false, 'χώρος εκτός φίλτρου δεν πατιέται');
});

test('από τη λίστα: πάει στον όροφο του χώρου αν δεν φαίνεται, και εστιάζει', async () => {
  const { ctx, fa, log } = neo();
  await fa.vale('ola'); ctx.valeOrofo('1', 'one'); log.length = 0;
  assert.equal(await fa.epilexe(A, { estiase: true }), true);
  assert.deepEqual(log, ['orofos:2:one', 'estiasi:-2:6']);
  assert.equal(await fa.epilexe('άγνωστο'), false);
});

test('άλλος χρωματισμός (κανόνες, IDS) κλείνει τον χρωματισμό χώρων· το άδειο υπόμνημα όχι', async () => {
  const { ctx, fa } = neo();
  await fa.vale('ola');
  ctx.ev.emit('kanones', { ypomnima: [] }); assert.equal(fa.sxima(), 'ola');
  ctx.ev.emit('kanones', { ypomnima: [{}] }); assert.equal(fa.sxima(), null);
});

test('σφάλμα φόρτωσης: μήνυμα, η προβολή γυρίζει, νέα δοκιμή επιτρέπεται', async () => {
  let fores = 0;
  const { ctx, fa, emf } = neo({ pigi: async () => { fores++; throw new Error('δίκτυο'); } }), sf = [];
  ctx.ev.on('fos_aeras', e => sf.push(e.sfalma));
  assert.equal(await fa.vale('ola'), false);
  assert.deepEqual([fa.sxima(), emf(), fa.sfalma(), sf.at(-1)], [null, 'skiasi', 'δίκτυο', 'δίκτυο']);
  await fa.vale('ola'); assert.equal(fores, 2);
});
