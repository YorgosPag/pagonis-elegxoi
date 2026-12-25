// 3D-ΚΟΥΦ-01 (#51): ο οδηγός LOD κουφωμάτων του πυρήνα, σε συνθετικά δεδομένα (χωρίς browser και χωρίς πραγματικό GLB).
import './v3_three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';

const THREE = await import('three');
const { koufomata3d, spaseAnaFeature, OFFSET_KONTA } = await import('../../public/v3/koufomata3d.js');
const L = await import('../../public/v3/logiki.js');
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
  assert.deepEqual([meshes[0].material.polygonOffsetFactor, meshes[0].material.polygonOffsetUnits], [...OFFSET_KONTA], 'ΑΚΜΕΣ-ΚΟΥΦ-01: μόνο units');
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

// ΑΚΜΕΣ-ΚΟΥΦ-01 (#500, Refs #484): μοντέλο του polygonOffset όπως στο v3_akmes_offset (FOV 38°, 24 bit, 900 px).
test('ΑΚΜΕΣ-ΚΟΥΦ-01: σε ξυστή γωνία το κοντινό πλαίσιο πίσω από τα φιλαράκια ΔΕΝ περνά μπροστά τους· συμπτωματικά μένει μπροστά από το μακρινό', () => {
  const n = 0.1, f = 2000, r = 2 ** -24, H = 900, fov = 38 * Math.PI / 180, rad = t => t * Math.PI / 180;
  const mAnaPx = d => d * 2 * Math.tan(fov / 2) / H;
  const pisw = ([fa, u], d, th) => fa * mAnaPx(d) * Math.tan(th) + u * r * d * d * (f - n) / (f * n);   // + = πίσω
  const fil = L.OFFSET_ROLOU.vasi;   // φιλαράκια ρολού (μακρινό GLB)
  // πλαίσιο Δ πίσω από τα φιλαράκια: περνά όταν (φιλαράκια πίσω) − (πλαίσιο πίσω) ≥ Δ
  const perna = (konta, d, th, delta) => pisw(fil, d, th) - pisw(konta, d, th) >= delta;
  assert.ok(perna([-4, -4], 6, rad(85), 0.05), 'έλεγχος του σεναρίου: με factor −4 περνούσε πλαίσιο 5 εκ. πίσω (6 μ., 85°)');
  assert.equal(OFFSET_KONTA[0], L.OFFSET_KLISIS, 'ίδια κλίση με τις όψεις του μακρινού');
  for (const d of [2, 6, 12]) for (const t of [0, 60, 80, 85, 88]) {
    assert.ok(!perna(OFFSET_KONTA, d, rad(t), 0.02), `d ${d}, θ ${t}°: πλαίσιο 2 εκ. πίσω μένει κρυμμένο`);
    for (const rolos of Object.keys(L.OFFSET_ROLOU)) assert.ok(pisw(OFFSET_KONTA, d, rad(t)) < pisw(L.OFFSET_ROLOU[rolos], d, rad(t)), `συμπτωματικό με «${rolos}»: το κοντινό μπροστά (d ${d}, θ ${t}°)`);
  }
});

test('ΠΑΡ-01: το υλικό των κοντινών παίρνει αδιαφάνεια και χρώμα από τις κοινές σταθερές υλικού', async () => {
  const { YLIKO_KONTA } = await import('../../public/v3/koufomata3d.js');
  const S = await import('../../public/v3/stathera_ylikou.js');
  assert.ok(Object.isFrozen(YLIKO_KONTA));
  assert.deepEqual(YLIKO_KONTA, { adiafaneiaTzamiou: S.ADIAFANEIA_TZAMIOU, xromaXoris: S.XROMA_XORIS_YLIKO });
  assert.deepEqual([S.ADIAFANEIA_TZAMIOU, S.XROMA_XORIS_YLIKO], [0.32, '#999999'], 'οι σημερινές προεπιλογές μένουν ίδιες');
});

test('elaxistoMs (ctx.parametroi): ο έλεγχος απόστασης τρέχει το πολύ μία φορά σε τόσα ms', async () => {
  for (const [p, fortonei] of [[undefined, false], [{ elaxistoMs: 50 }, true]]) {
    const { ctx } = neoCtx();
    ctx.parametroi = p;
    koufomata3d(ctx);
    ctx.proSxediasi[0](100); await perimene();   // 100 ms μετά την αρχή
    assert.equal(ctx.zitithike !== undefined, fortonei, `παράμετροι ${JSON.stringify(p)}`);
  }
});
