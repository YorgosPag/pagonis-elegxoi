// 3D-ΚΟΥΦ-02 (ADR-0036): κουφώματα σε δύο επίπεδα λεπτομέρειας, πάνω στα πλέγματα του ορόφου. Με τα πραγματικά modules του 3D
// (κατάσταση, ακμές, τομή, μέτρηση, κίνηση), σε συνθετικά κουτιά, χωρίς WebGL. Ελαφρύ = ένα κουτί, αναλυτικό = δύο στο ίδιο περίγραμμα.
import './v3_three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const THREE = await import('three');
const { koufomata3d, PROEPILOGES_KOUFOMATON_3D } = await import('../../public/v3/koufomata3d.js');
const { epipedoPlegmatos } = await import('../../public/v3/epipeda_koufomaton.js');
const { KANALI, KatastasiStoixeion, cacheKampylon, omaliSkiasi, simeiaKosmou, stoixeiaPlegmatos } = await import('../../public/v3/ylika.js');
const { akmesStoixeion } = await import('../../public/v3/akmes.js');
const { emfanisi } = await import('../../public/v3/emfanisi.js');
const { gemisma } = await import('../../public/v3/gemisma.js');
const { oratotita } = await import('../../public/v3/oratotita.js');
const { geometriaStoixeiou } = await import('../../public/v3/metrisi3d.js');
const { koutiaOrofou } = await import('../../public/v3/koutia_thesis.js');
const { valeEvretirio } = await import('../../public/v3/evretirio_aktinas.js');
const A = await import('../../public/v3/arthroseis.js');
const { Gegonota } = await import('../../public/v3/gegonota.js');

const SHA = 'a'.repeat(64), KONTA = 0, MAKRIA = 1, TOIXOS = 2, KOUTI = 12;   // τρίγωνα ενός κουτιού
/** Κουτιά [[στοιχείο, x από, x ως], …] σε ένα πλέγμα, με δείκτες. */
function plegma(koutia, yliko = {}) {
  const pos = [], fid = [], ix = [];
  for (const [f, a, b] of koutia) {
    const g = new THREE.BoxGeometry(b - a, 1, 0.1).translate((a + b) / 2, 0.5, 0), n = pos.length / 3;
    pos.push(...g.getAttribute('position').array);
    for (let i = 0; i < g.getAttribute('position').count; i++) fid.push(f);
    ix.push(...[...g.index.array].map(i => i + n));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('_feature_id_0', new THREE.Float32BufferAttribute(fid, 1));
  g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
  m.material.userData = { layer: 'ΚΟΥΦΩΜΑΤΑ', kleisto: true, yliko_rgb: '#445566', ...yliko };
  return m;
}
/** Το αναλυτικό αρχείο: δύο κουτιά ανά κούφωμα, άλλη σειρά στοιχείων, και ένα στοιχείο που ο όροφος δεν έχει. */
function glbKonta() {
  const scene = new THREE.Group();
  scene.add(plegma([[1, 0, 0.4], [1, 0.6, 1], [0, 10, 10.4], [0, 10.6, 11], [2, 20, 21]]));
  return { scene, parser: { json: { meshes: [{ extras: { features: [{ gid: 'G-MAKRIA' }, { gid: 'G-KONTA' }, { gid: 'G-ALLO' }] } }] } } };
}

function stisimo({ konta = true, glb = glbKonta, parametroi, poiotita } = {}) {
  const ev = new Gegonota(), gegonota = [], oura = [];
  ev.on('koufomataLod', e => gegonota.push(e));
  const feats = [
    { gid: 'G-KONTA', bb: [0, 0, -0.05, 1, 1, 0.05] }, { gid: 'G-MAKRIA', bb: [10, 0, -0.05, 11, 1, 0.05] }, { gid: 'G-T', bb: [30, 0, -0.05, 31, 1, 0.05] }];
  const rec = { id: '1', group: new THREE.Group(), kat: new KatastasiStoixeion(3), feats, meshes: [] };
  const thesi = { x: 0 };   // η κάμερα: τόσα χιλιοστά ανά px όσα μέτρα απέχει το κούφωμα
  const ctx = {
    THREE, ev, r: {}, parametroi, FL: new Map([['1', rec]]), xena: new Map(), proSxediasi: [], anaFortosi: [], katastrafike: () => false,
    poiotita3d: poiotita && { katigoria: poiotita, simeiose() {}, xorisAkmes: () => false },
    renderer: { clippingPlanes: [] }, scene: new THREE.Scene(), camera: new THREE.OrthographicCamera(), canvas: { clientHeight: 600 }, xromaEpilogis: { value: new THREE.Color() },
    oratoi: () => ['1'], oratoiOrofoi: () => ['1'], SEIRA: ['1'], idx: {}, synoda: [], flo: id => ({ id, ...(konta && { koufomata_konta: { sha256: SHA } }) }), kare: 0, zitaSxediasi() { ctx.kare++; },
    otanIremei: f => oura.push(f), metaKinisi() { ctx.kiniseis = (ctx.kiniseis || 0) + 1; }, zitithike: [],
    fortoseKonta: async (id, sha) => { ctx.zitithike.push([id, sha]); return glb(); },
    valeYliko(o, id) {
      const e = o.material.userData;
      o.userData = { ly: e.layer, tzami: false, kleisto: !!e.kleisto, orofos: id, elafry: e.layer === 'ΚΟΥΦΩΜΑΤΑ', ids: stoixeiaPlegmatos(o.geometry), vasiko: o.material };
      valeEvretirio(o, { elaxistaTrigwna: 0 });
    },
  };
  for (const o of [plegma([[KONTA, 0, 1], [MAKRIA, 10, 11]]), plegma([[TOIXOS, 30, 31]], { layer: 'ΤΟΙΧΟΠΟΙΙΕΣ' })]) {
    o.geometry.setAttribute('fid', o.geometry.getAttribute('_feature_id_0')); ctx.valeYliko(o, '1'); rec.meshes.push(o); rec.group.add(o);
  }
  ctx.scene.add(rec.group); rec.group.updateMatrixWorld(true);
  ctx.oratotita = oratotita(ctx); ctx.emfanisi = emfanisi(ctx); ctx.gemisma = gemisma(ctx);
  ctx.emfanisi.mAnaPx = p => Math.abs(p.x - thesi.x) / 1000 + 1e-6;
  ctx.oratotita.plegmata(rec);
  const k = koufomata3d(ctx);
  /** Ένα καρέ, και μετά ηρεμία ώσπου να μη μένει δουλειά. */
  const iremia = async () => { for (const f of ctx.proSxediasi) f(0); for (let i = 0; i < 20; i++) { oura.splice(0).forEach(f => f()); await new Promise(r => setImmediate(r)); } };
  return { ctx, rec, k, gegonota, thesi, iremia, oura };
}
/** Τρίγωνα που σχεδιάζονται ανά στοιχείο, ανά πλέγμα. */
const trigona = (rec, id) => rec.meshes.filter(o => o.visible).map(o => { const { fid, deiktes } = simeiaKosmou(o); return [...deiktes].filter((i, j) => j % 3 === 0 && fid[i] === id).length; }).filter(Boolean);
const aktina = (rec, x) => new THREE.Raycaster(new THREE.Vector3(x, 0.52, 5), new THREE.Vector3(0, 0, -1)).intersectObjects(rec.meshes.filter(o => o.visible), false)
  .map(h => h.object.geometry.getAttribute('_feature_id_0').getX(h.face.a));

test('όροφος χωρίς αναλυτικά κουφώματα στο ευρετήριο: δεν ζητά τίποτα, δεν αλλάζει τίποτα', async () => {
  const { ctx, rec, k, iremia, oura } = stisimo({ konta: false });
  ctx.proSxediasi[0](0); assert.equal(oura.length, 0);
  await iremia();
  assert.deepEqual([ctx.zitithike, rec.meshes.length, k.api.katastasi('1')], [[], 2, 'adrani']);
});

test('κάθε κούφωμα σχεδιάζεται σε ΕΝΑ επίπεδο: αναλυτικό από κοντά, ελαφρύ από μακριά, και αλλάζει όταν κινηθεί η κάμερα', async () => {
  const { ctx, rec, k, gegonota, thesi, iremia } = stisimo();
  await iremia();
  assert.deepEqual(ctx.zitithike, [['1', SHA]]);
  assert.deepEqual(gegonota.map(e => e.katastasi), ['fortonei', 'etoimo']);
  assert.equal(rec.meshes.length, 3, 'το αναλυτικό μπήκε στα πλέγματα του ορόφου');
  assert.deepEqual([trigona(rec, KONTA), trigona(rec, MAKRIA), trigona(rec, TOIXOS)], [[2 * KOUTI], [KOUTI], [KOUTI]]);
  thesi.x = 10.5; await iremia();
  assert.deepEqual([trigona(rec, KONTA), trigona(rec, MAKRIA)], [[KOUTI], [2 * KOUTI]]);
  assert.deepEqual(k.api.konta('1'), [MAKRIA]);
  thesi.x = 500; await iremia();
  assert.deepEqual([trigona(rec, KONTA), trigona(rec, MAKRIA)], [[KOUTI], [KOUTI]]);
  assert.equal(rec.meshes[2].visible, false, 'πλέγμα χωρίς τρίγωνα: καμία κλήση σχεδίασης');
  assert.equal(ctx.zitithike.length, 1, 'μία λήψη');
  const { kare } = ctx; await iremia();
  assert.equal(ctx.kare, kare, 'τίποτα δεν άλλαξε: κανένα νέο καρέ');
});

test('όσο κινείται η εικόνα δεν αλλάζει τίποτα· με κρυμμένα τα ελαφριά πλέγματα της κίνησης ούτε στην ηρεμία', async () => {
  const { ctx, rec, thesi, iremia, oura } = stisimo();
  await iremia();
  thesi.x = 10.5; for (let i = 0; i < 5; i++) ctx.proSxediasi[0](i);
  assert.deepEqual([oura.length, trigona(rec, KONTA)], [1, [2 * KOUTI]], 'ένας έλεγχος σε αναμονή, όχι ένας ανά καρέ');
  ctx.elafry = true; await iremia(); ctx.elafry = false;
  assert.deepEqual(trigona(rec, KONTA), [2 * KOUTI]);
});

test('στοιχεία του ορόφου: η ακτίνα βρίσκει μόνο ό,τι φαίνεται· κρυφό κούφωμα κρύβεται και στα δύο επίπεδα', async () => {
  const { ctx, rec, thesi, iremia } = stisimo();
  await iremia();
  assert.deepEqual([...new Set(aktina(rec, 0.2))], [KONTA]);
  assert.deepEqual(aktina(rec, 0.5), [], 'ανάμεσα στα δύο μέρη του αναλυτικού: το ελαφρύ δεν είναι από κάτω');
  assert.deepEqual([...new Set(aktina(rec, 10.5))], [MAKRIA]);
  ctx.oratotita.vale({ orofos: '1', id: KONTA }, false);
  assert.equal(rec.kat.get(KONTA, KANALI.kryfo), true);
  thesi.x = 500; await iremia(); thesi.x = 0; await iremia();
  assert.deepEqual(trigona(rec, KONTA), [KOUTI], 'κρυφό: δεν γίνεται αναλυτικό');
});

test('ακμές, μέτρηση, κουτιά και γέμισμα τομής ακολουθούν το επίπεδο', async () => {
  const { ctx, rec, thesi, iremia } = stisimo();
  ctx.emfanisi.efarmogi();
  const akmes = id => { const f = rec.akmes.geometry.getAttribute('fid').array; return [...f].filter((x, i) => i % 2 === 0 && x === id).length; };
  assert.equal(akmes(KONTA), 12);
  await iremia();
  assert.ok(ctx.kiniseis >= 1, 'ζήτησε ανανέωση όπως μετά από κίνηση');
  assert.equal(ctx.emfanisi.ananeosi(rec), true);
  assert.deepEqual([akmes(KONTA), akmes(MAKRIA), akmes(TOIXOS)], [24, 12, 12]);
  const cache = new WeakMap();
  assert.equal(geometriaStoixeiou(rec, KONTA, cache).akmes.length, 24);
  assert.deepEqual(koutiaOrofou(rec)[KONTA].map(x => +x.toFixed(4)), rec.feats[KONTA].bb, 'ίδιο κουτί στα δύο επίπεδα');
  ctx.gemisma.kommena(rec, [new THREE.Plane(new THREE.Vector3(0, -1, 0), 0.5)]);
  const gemato = () => [...rec.gemisma.klista.get(KONTA).values()].reduce((s, m) => s + m.varia.length + m.elafria.length, 0) / 3;
  assert.equal(gemato(), 2 * KOUTI);
  thesi.x = 500; await iremia();
  assert.equal(ctx.gemisma.ananeosi(rec), true);
  assert.equal(gemato(), KOUTI);
  ctx.emfanisi.ananeosi(rec);
  assert.equal(akmes(KONTA), 12);
  assert.equal(geometriaStoixeiou(rec, KONTA, cache).akmes.length, 12);
});

test('ανοιχτό φύλλο: το αναλυτικό έρχεται ανοιχτό, κινείται μαζί με το ελαφρύ και κλείνει ακριβώς στη θέση του μοντέλου', async () => {
  const { rec, iremia } = stisimo();
  const arthrosi = A.apoPedioArth({ arth: [{ JointType: 'REVOLUTE', AxisLocation: [0, 0, 0], AxisDirection: [0, 1, 0], LowerLimit: 0, UpperLimit: Math.PI / 2, Mode: 'ANOIGMA' }] })[0].arthrosi;
  const allos = A.elegktisKinisis({ THREE, meshes: rec.meshes, kinita: [{ index: KONTA, arthrosi: { ...arthrosi, gid: 'b' } }] });   // δεύτερος ελεγκτής στο ίδιο φύλλο, κλειστός
  const e = A.elegktisKinisis({ THREE, meshes: rec.meshes, kinita: [{ index: KONTA, arthrosi }] });
  const kouti = (o, id) => { const { thesi: t, fid } = simeiaKosmou(o), b = new THREE.Box3(), v = new THREE.Vector3(); fid.forEach((f, i) => { if (f === id) b.expandByPoint(v.fromArray(t, i * 3)); }); return [...b.min.toArray(), ...b.max.toArray()].map(x => +x.toFixed(3) + 0); };
  const kleisto = kouti(rec.meshes[0], KONTA);
  e.thesi(1);
  await iremia();
  const [elafry, , konta] = rec.meshes;
  assert.notDeepEqual(kouti(elafry, KONTA), kleisto);
  assert.deepEqual(kouti(konta, KONTA), kouti(elafry, KONTA));
  assert.deepEqual(kouti(konta, MAKRIA), kouti(elafry, MAKRIA));
  e.thesi(0.5); assert.deepEqual(kouti(konta, KONTA), kouti(elafry, KONTA));
  e.thesi(0); assert.deepEqual(kouti(konta, KONTA), kleisto);
  allos.thesi(1); assert.notDeepEqual(kouti(konta, KONTA), kleisto); assert.deepEqual(kouti(konta, KONTA), kouti(elafry, KONTA), 'και ο άλλος ελεγκτής, από την κλειστή θέση');
});

test('όριο ταυτόχρονων: παράμετρος, μικρότερο στην «Ελαφριά»', async () => {
  assert.ok(PROEPILOGES_KOUFOMATON_3D.megistoKontaElafria < PROEPILOGES_KOUFOMATON_3D.megistoKonta);
  for (const [poiotita, posa] of [['pliris', 2], ['elafria', 1]]) {
    const { ctx, k, iremia } = stisimo({ poiotita, parametroi: { megistoKonta: 2, megistoKontaElafria: 1 } });
    ctx.emfanisi.mAnaPx = p => 0.001 + p.x / 1e6;
    await iremia();
    assert.equal(k.api.konta('1').length, posa, poiotita);
  }
});

test('σφάλμα φόρτωσης ή sha256: ο όροφος μένει όπως είναι και δεν ξαναζητά', async () => {
  const { ctx, rec, k, gegonota, iremia } = stisimo({ glb: () => { throw new Error('κακό sha256'); } });
  const { warn } = console; console.warn = () => {};
  try { await iremia(); await iremia(); } finally { console.warn = warn; }
  assert.equal(k.api.katastasi('1'), 'sfalma');
  assert.equal(gegonota.at(-1).mynima, 'κακό sha256');
  assert.deepEqual([rec.meshes.length, trigona(rec, KONTA), ctx.zitithike.length], [2, [KOUTI], 1]);
});

test('το 3D έκλεισε όσο ερχόταν το αρχείο: δεν μπαίνει τίποτα, η γεωμετρία ελευθερώνεται', async () => {
  let dose, eleftheres = 0;
  const g = glbKonta(); g.scene.children[0].geometry.addEventListener('dispose', () => { eleftheres++; });
  const { rec, k, iremia } = stisimo({ glb: () => new Promise(r => { dose = () => r(g); }) });
  await iremia(); k.katastrofi(); dose(); await iremia();
  assert.deepEqual([rec.meshes.length, eleftheres], [2, 1]);
});

test('καμπύλες: μετά την αλλαγή επιπέδου η ανάλυσή τους ακολουθεί τα τρίγωνα που έμειναν', () => {
  const kolona = x => new THREE.CylinderGeometry(0.3, 0.3, 1, 24).translate(x, 0, 0), a = kolona(0), b = kolona(5), n = a.getAttribute('position').count;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...a.getAttribute('position').array, ...b.getAttribute('position').array], 3));
  g.setAttribute('fid', new THREE.Float32BufferAttribute([...Array(n).fill(0), ...Array(n).fill(1)], 1));
  g.setIndex([...a.index.array, ...[...b.index.array].map(i => i + n)]);
  assert.equal(omaliSkiasi(g), true);
  const e = epipedoPlegmatos(new THREE.Mesh(g)), akmes = c => akmesStoixeion(g.getAttribute('position').array, g.index.array, Int32Array.from(g.getAttribute('fid').array), undefined, c).fid.length;
  const olo = akmes(cacheKampylon(g));
  assert.equal(e.vale(id => id === 1), true);
  assert.equal(e.vale(id => id === 1), false, 'ίδιο επίπεδο: καμία δουλειά');
  assert.equal(akmes(cacheKampylon(g)), olo / 2);
  assert.equal(akmes({}), olo / 2, 'ίδιο με ανάλυση από την αρχή');
  e.vale(() => true); assert.equal(akmes(cacheKampylon(g)), olo);
});

test('ο πυρήνας: από τη δική της πηγή αν τη δίνει η σελίδα, αλλιώς με το κλειδί «konta_<όροφος>» από την πηγή των ορόφων', () => {
  const p = readFileSync(new URL('../../public/v3/pyrinas.js', import.meta.url), 'utf8');
  for (const s of ['ctx.koufomata = koufomata3d(ctx)', 'ctx.koufomata?.katastrofi()', 'r.fortosiKonta ? r.fortosiKonta(id) : r.fortosi(kleidiKonta(id))', 'ctx.valeYliko(o, id, n.kat)']) assert.ok(p.includes(s), s);
});
