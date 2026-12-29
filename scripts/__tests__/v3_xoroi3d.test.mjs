// 3D-ΜΕΣΑ-01, βήμα 2: οι χώροι του χωριστού GLB (xoroi3d.js) — lazy, κρυφοί στην αρχή, ανά όροφο, σφάλμα sha256.
// Συνθετικά δεδομένα, χωρίς browser και χωρίς πραγματικό GLB.
import './v3_three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';

const THREE = await import('three');
const { xoroi3d, orofosMesh, einaiEpipedoXoron } = await import('../../public/v3/xoroi3d.js');
const { Gegonota } = await import('../../public/v3/gegonota.js');
const { onomaEpipedou, taxinomise } = await import('../../public/v3/taxinomisi_epipedon.js');
const { eikonidioEpipedou } = await import('../../public/v3/eikonidia_ifc.js');

const SHA = 'b'.repeat(64);
const FEATS = [
  { kod: 'K-QQ-1.01', n: 'ΣΑΛΟΝΙ', ifc: 'IfcSpace', f: '1', bb: [0, 3, -8, 6, 5.9, -3] },
  { kod: 'K-QQ-2.01', n: 'ΣΑΛΟΝΙ', ifc: 'IfcSpace', f: '2', bb: [0, 6, -8, 6, 8.9, -3] },
  { kod: 'K-1', n: 'ΚΛΙΜΑΚΟΣΤΑΣΙΟ', ifc: 'IfcSpace', f: '1', bb: [7, 3, -8, 9, 5.9, -6] },
];
function mesh(fid, layer) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3));
  g.setAttribute('_feature_id_0', new THREE.Float32BufferAttribute([fid, fid, fid], 1));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial()); m.material.userData = { layer };
  return m;
}
const gltf = () => {
  const scene = new THREE.Group();
  scene.add(mesh(0, 'ΧΩΡΟΙ_ΑΚΙΝΗΤΩΝ'), mesh(1, 'ΧΩΡΟΙ_ΑΚΙΝΗΤΩΝ'), mesh(2, 'ΧΩΡΟΙ_ΣΚΑΛΩΝ'));
  return { scene, parser: { json: { meshes: [{ extras: { features: FEATS } }] } } };
};
function neoCtx({ xoroi = { sha256: SHA, layers: { ΧΩΡΟΙ_ΑΚΙΝΗΤΩΝ: '#5aa0e6', ΧΩΡΟΙ_ΣΚΑΛΩΝ: '#8c8c8c' }, diafaneia: { ΧΩΡΟΙ_ΑΚΙΝΗΤΩΝ: 0.75 }, orato: false }, fortosi = async () => gltf() } = {}) {
  const ev = new Gegonota(), gegonota = [];
  ev.on('xoroi', e => gegonota.push(e.katastasi));
  const FL = new Map([['1', { group: new THREE.Group() }], ['2', { group: new THREE.Group() }]]);
  const ctx = {
    THREE, ev, FL, idx: { xoroi }, r: { fortosi: async () => null }, oratoi: () => ['1'], zitaSxediasi() {},
    fortoseXorous: async sha => { ctx.kliseis = (ctx.kliseis || 0) + 1; ctx.sha = sha; return fortosi(); },
  };
  return { ctx, gegonota };
}
const perimene = () => new Promise(r => setTimeout(r, 10));

test('einaiEpipedoXoron / orofosMesh', () => {
  assert.ok(einaiEpipedoXoron('ΧΩΡΟΙ_ΣΚΑΛΩΝ'));
  assert.ok(!einaiEpipedoXoron('ΤΟΙΧΟΠΟΙΙΕΣ'));
  assert.equal(orofosMesh(mesh(1, 'x'), FEATS), '2');
  assert.equal(orofosMesh(new THREE.Mesh(new THREE.BufferGeometry()), FEATS), null);
});

test('χωρίς index.xoroi: ανενεργό, κανένα επίπεδο, καμία φόρτωση', async () => {
  const { ctx } = neoCtx({ xoroi: null });
  const x = xoroi3d(ctx);
  assert.equal(x.energo, false);
  assert.deepEqual(x.epipeda(), []);
  assert.equal(x.vale('ΧΩΡΟΙ_ΑΚΙΝΗΤΩΝ', true), false);
  assert.equal(await x.fortose(), false);
  assert.equal(ctx.kliseis, undefined);
});

test('lazy: τίποτα στην αρχή· φορτώνει μία φορά όταν ανάψει επίπεδο, με το sha του ευρετηρίου', async () => {
  const { ctx, gegonota } = neoCtx();
  const x = xoroi3d(ctx);
  assert.equal(x.katastasi(), 'adrani');
  assert.equal(ctx.kliseis, undefined, 'δεν φορτώνει χωρίς αίτημα');
  assert.equal(x.orato('ΧΩΡΟΙ_ΑΚΙΝΗΤΩΝ'), false, 'κρυφό στην αρχή');
  x.vale('ΧΩΡΟΙ_ΑΚΙΝΗΤΩΝ', true); x.vale('ΧΩΡΟΙ_ΣΚΑΛΩΝ', true); await perimene();
  assert.equal(ctx.kliseis, 1);
  assert.equal(ctx.sha, SHA);
  assert.equal(x.katastasi(), 'etoimo');
  assert.deepEqual(gegonota, ['fortonei', 'etoimo']);
});

test('ανά όροφο: παιδί του group του ορόφου, ορατό μόνο αν ο όροφος φαίνεται και το επίπεδο είναι αναμμένο', async () => {
  const { ctx } = neoCtx();
  const x = xoroi3d(ctx);
  x.vale('ΧΩΡΟΙ_ΑΚΙΝΗΤΩΝ', true); await perimene();
  const g1 = ctx.FL.get('1').group.children[0], g2 = ctx.FL.get('2').group.children[0];
  assert.equal(g1.name, 'xoroi_1'); assert.equal(g2.name, 'xoroi_2');
  assert.equal(g1.visible, true); assert.equal(g2.visible, false, 'ο όροφος 2 δεν φαίνεται');
  assert.deepEqual(g1.children.map(m => [m.userData.ly, m.visible]), [['ΧΩΡΟΙ_ΑΚΙΝΗΤΩΝ', true], ['ΧΩΡΟΙ_ΣΚΑΛΩΝ', false]]);
  assert.ok(g1.children[0].material.transparent);
  assert.ok(Math.abs(g1.children[0].material.opacity - 0.25) < 1e-9);
  assert.equal(g1.children[0].material.depthWrite, false);
  ctx.oratoi = () => ['1', '2']; ctx.ev.emit('orofoi', {});
  assert.equal(g2.visible, true);
  x.vale('ΧΩΡΟΙ_ΑΚΙΝΗΤΩΝ', false);
  assert.equal(g1.visible, false);
});

test('featsOrofou: οι χώροι του ορόφου με fid, [] πριν φορτωθούν', async () => {
  const { ctx } = neoCtx();
  const x = xoroi3d(ctx);
  assert.deepEqual(x.featsOrofou('1'), []);
  await x.fortose();
  assert.deepEqual(x.featsOrofou('1').map(f => [f.kod, f.fid]), [['K-QQ-1.01', 0], ['K-1', 2]]);
  assert.deepEqual(x.featsOrofou(2).map(f => f.kod), ['K-QQ-2.01']);
  assert.deepEqual(x.orofoi().sort(), ['1', '2']);
});

test('σφάλμα (π.χ. λάθος sha256): κατάσταση sfalma, τίποτα στη σκηνή, νέα δοκιμή επιτρέπεται', async () => {
  let fores = 0;
  const { ctx, gegonota } = neoCtx({ fortosi: async () => { fores++; if (fores === 1) throw new Error('χώροι: το αρχείο δεν ταιριάζει (sha256)'); return gltf(); } });
  const x = xoroi3d(ctx);
  assert.equal(await x.fortose(), false);
  assert.equal(x.katastasi(), 'sfalma');
  assert.match(String(x.sfalma().message), /sha256/);
  assert.equal(ctx.FL.get('1').group.children.length, 0);
  assert.equal(await x.fortose(), true);
  assert.deepEqual(gegonota, ['fortonei', 'sfalma', 'fortonei', 'etoimo']);
});

test('χώροι εξωστών: ελληνικό όνομα και εικονίδιο, στην ομάδα «Χώροι» δίπλα στους ημιυπαίθριους, κλειστοί στην αρχή όπως οι άλλοι', () => {
  const ly = 'ΧΩΡΟΙ_ΕΞΩΣΤΩΝ', [omada] = taxinomise(['ΧΩΡΟΙ_ΣΚΑΛΩΝ', ly, 'ΧΩΡΟΙ_ΗΜΙΥΠΑΙΘΡΙΟΙ'], new Map());
  assert.deepEqual([omada.id, omada.epipeda], ['X', ['ΧΩΡΟΙ_ΗΜΙΥΠΑΙΘΡΙΟΙ', ly, 'ΧΩΡΟΙ_ΣΚΑΛΩΝ']]);
  assert.equal(onomaEpipedou(ly), 'Χώροι εξωστών');
  assert.equal(eikonidioEpipedou(ly), eikonidioEpipedou('ΧΩΡΟΙ_ΗΜΙΥΠΑΙΘΡΙΟΙ'));
  const { ctx } = neoCtx({ xoroi: { sha256: SHA, layers: { [ly]: '#5aa0e6' }, orato: false } }), x = xoroi3d(ctx);
  assert.deepEqual([x.epipeda(), x.orato(ly), ctx.kliseis], [[ly], false, undefined]);
});

test('index.xoroi.orato = true: κρυφοί στην αρχή, η επαναφορά δεν φορτώνει και δεν ανάβει τίποτα', async () => {
  const { ctx } = neoCtx({ xoroi: { sha256: SHA, layers: { ΧΩΡΟΙ_ΕΞΩΣΤΩΝ: '#ccd9bf' }, orato: true } }), x = xoroi3d(ctx);
  assert.deepEqual([x.oratoi(), x.orato('ΧΩΡΟΙ_ΕΞΩΣΤΩΝ')], [[], false]);
  x.orise(x.oratoi());
  assert.equal(x.katastasi(), 'adrani', 'καμία λήψη');
});
