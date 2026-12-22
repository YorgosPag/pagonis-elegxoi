// 3D-ΚΟΥΦ-01 (#51): ο οδηγός LOD κουφωμάτων του πυρήνα, σε συνθετικά δεδομένα (χωρίς browser και χωρίς πραγματικό GLB).
import './v3_three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';

const THREE = await import('three');
const { koufomata3d, spaseAnaFeature } = await import('../../public/v3/koufomata3d.js');
const { Gegonota } = await import('../../public/v3/gegonota.js');

const SHA = 'a'.repeat(64);

function trigonaMeFid(fids) {   // ένα τρίγωνο ανά feature
  const g = new THREE.BufferGeometry(), pos = [], fid = [];
  fids.forEach((f, i) => { pos.push(i, 0, 0, i + 1, 0, 0, i, 1, 0); fid.push(f, f, f); });
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('_feature_id_0', new THREE.Float32BufferAttribute(fid, 1));
  return g;
}
const gltfKonta = gids => {
  const m = new THREE.Mesh(trigonaMeFid(gids.map((_, i) => i)), new THREE.MeshBasicMaterial());
  m.material.userData = { layer_rgb: '#336699' };
  const scene = new THREE.Group(); scene.add(m);
  return { scene, parser: { json: { meshes: [{ extras: { features: gids.map(gid => ({ gid })) } }] } } };
};

function neoCtx({ fortosiKonta = true, gltf = () => gltfKonta(['G1', 'G2']), mpx = id => (id === 0 ? 0.003 : 0.02) } = {}) {
  const ev = new Gegonota(), giaEmit = [];
  ev.on('koufomataLod', e => giaEmit.push(e));
  const feats = [{ gid: 'G1', bb: [0, 0, 0, 1, 1, 1] }, { gid: 'G2', bb: [10, 0, 0, 11, 1, 1] }];
  const rec = { id: '1', group: new THREE.Group(), kat: {}, feats, meshes: [{ userData: { ly: 'ΚΟΥΦΩΜΑΤΑ', ids: [0, 1] } }, { userData: { ly: 'ΤΟΙΧΟΠΟΙΙΕΣ', ids: [5] } }] };
  const ctx = {
    THREE, ev, r: fortosiKonta ? { fortosiKonta: async () => null } : {}, FL: new Map([['1', rec]]), proSxediasi: [], katastrafike: () => false,
    oratoi: () => ['1'], flo: id => ({ id, koufomata_konta: { sha256: SHA } }), zitaSxediasi() { this.kare = (this.kare || 0) + 1; },
    emfanisi: { mAnaPx: p => (p.x < 5 ? mpx(0) : mpx(1)) },   // το πρώτο κούφωμα κοντά, το δεύτερο μακριά
    fortoseKonta: async (id, sha) => { ctx.zitithike = [id, sha]; return gltf(); },
  };
  return { ctx, rec, giaEmit };
}
const perimene = () => new Promise(r => setTimeout(r, 10));

test('χωρίς r.fortosiKonta ο οδηγός δεν κάνει τίποτα και δεν φορτώνει', async () => {
  const { ctx, rec } = neoCtx({ fortosiKonta: false });
  const k = koufomata3d(ctx);
  ctx.proSxediasi[0](1000); await perimene();
  assert.equal(ctx.zitithike, undefined);
  assert.equal(k.api.katastasi('1'), 'adrani');
  assert.equal(rec.group.children.length, 0);
});

test('lazy: φορτώνει όταν πλησιάσει κούφωμα, δείχνει μόνο το κοντινό με GlobalId, και το μακρινό μένει στη θέση του', async () => {
  const { ctx, rec, giaEmit } = neoCtx();
  const k = koufomata3d(ctx);
  ctx.proSxediasi[0](1000); await perimene();
  assert.deepEqual(ctx.zitithike, ['1', SHA]);
  assert.equal(k.api.katastasi('1'), 'etoimo');
  assert.deepEqual(giaEmit.map(e => e.katastasi), ['fortonei', 'etoimo']);
  ctx.proSxediasi[0](2000);   // τώρα υπάρχουν τα κοντινά: υπολογίζεται η ορατότητα
  const meshes = rec.group.children[0].children;
  assert.equal(meshes.length, 2);
  assert.deepEqual(meshes.map(m => m.visible), [true, false]);
  assert.equal(meshes[0].material.polygonOffset, true);
  assert.ok(ctx.kare > 0);
});

test('ο έλεγχος δεν τρέχει ανά καρέ (πνίγεται στα 150 ms)', async () => {
  const { ctx } = neoCtx(); koufomata3d(ctx);
  ctx.proSxediasi[0](1000); ctx.proSxediasi[0](1050);
  await perimene();
  let n = 0; const f = ctx.fortoseKonta; ctx.fortoseKonta = async (...a) => { n++; return f(...a); };
  ctx.proSxediasi[0](1060);
  assert.equal(n, 0);
});

test('σφάλμα φόρτωσης ⇒ μένει μακρινό, η σελίδα δεν σπάει, κανένα πλέγμα', async () => {
  const { ctx, rec, giaEmit } = neoCtx({ gltf: () => { throw new Error('κακό sha256'); } });
  const k = koufomata3d(ctx), warn = console.warn; console.warn = () => {};
  try { ctx.proSxediasi[0](1000); await perimene(); } finally { console.warn = warn; }
  assert.equal(k.api.katastasi('1'), 'sfalma');
  assert.equal(giaEmit.at(-1).mynima, 'κακό sha256');
  assert.equal(rec.group.children.length, 0);
  assert.doesNotThrow(() => ctx.proSxediasi[0](5000));   // δεν ξαναδοκιμάζει
});

test('κατάρρευση του viewer: καθαρίζει τα πλέγματα και δεν ξαναφορτώνει', async () => {
  const { ctx, rec } = neoCtx(); const k = koufomata3d(ctx);
  ctx.proSxediasi[0](1000); await perimene();
  k.katastrofi();
  assert.equal(rec.group.children.length, 0);
  assert.equal(k.api.katastasi('1'), 'adrani');
  ctx.zitithike = undefined; ctx.proSxediasi[0](9000); await perimene();
  assert.equal(ctx.zitithike, undefined);
});

test('spaseAnaFeature: ένα BufferGeometry ανά feature, με κοινά attributes', () => {
  const g = trigonaMeFid([0, 1, 1]);
  const apo = spaseAnaFeature(THREE, g);
  assert.deepEqual([...apo.keys()], [0, 1]);
  assert.equal(apo.get(0).index.count, 3);
  assert.equal(apo.get(1).index.count, 6);
  assert.equal(apo.get(1).getAttribute('position'), g.getAttribute('position'));
});

test('ο πυρήνας το συνδέει lazy και το καθαρίζει στην katastrofi', async () => {
  const { readFileSync } = await import('node:fs');
  const p = readFileSync(new URL('../../public/v3/pyrinas.js', import.meta.url), 'utf8');
  for (const s of ["import { koufomata3d } from './koufomata3d.js'", "typeof r.fortosiKonta === 'function'", 'ctx.koufomata?.katastrofi()', 'ctx.fortoseKonta = ']) assert.ok(p.includes(s), s);
});
