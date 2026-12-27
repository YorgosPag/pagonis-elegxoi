// 3D-ΕΛΑΦ-03 (ADR-0036): το 3D ανοίγει χωρίς να παγώνει. (α) Ακμές και ομαλή σκίαση από την ουρά του φόντου: ίδιες με του νήματος της
// σελίδας, και όταν ο worker λείπει ή πέφτει. (β) Κίνηση φύλλου ή ρολού: οι ακμές ακολουθούν ΚΑΙ χωρίς αντίγραφο τομής. (γ) Το αντίγραφο
// της τομής φτιάχνεται στην πρώτη τομή, μόνο όπου κόβει. Συνθετικά στοιχεία, χωρίς WebGL.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import './v3_three.mjs';

const THREE = await import('three');
const A = await import('../../public/v3/arthroseis.js');
const { emfanisi } = await import('../../public/v3/emfanisi.js');
const { gemisma } = await import('../../public/v3/gemisma.js');
const { KatastasiStoixeion, omaliSkiasi } = await import('../../public/v3/ylika.js');
const { buffers, ergasies } = await import('../../public/v3/akmes_ergasies.js');
const { fontoErgasion } = await import('../../public/v3/akmes_fonto.js');
const { shaderEtoimoi } = await import('../../public/v3/shader_etoimoi.js');
const { idAkmon } = await import('../../public/v3/akmes_id.js');
const { ouraOmalisFonto } = await import('../../public/v3/omali_fonto.js');

const H = 2, TOIXOS = 0, STOIVA = 1, FYLLO = 2, KOLONA = 3;
const arthrosi = A.apoPedioArth({ arth: [{ JointType: 'ROLL', AxisLocation: [0, H, 0], AxisDirection: [0, 1, 0], LowerLimit: 0, UpperLimit: H, DefaultValue: 0, Mode: 'ANOIGMA' }] })[0].arthrosi;
const vapse = (o, id) => {
  o.geometry.setAttribute('fid', new THREE.BufferAttribute(new Float32Array(o.geometry.getAttribute('position').count).fill(id), 1));
  o.userData = { kleisto: true, orofos: '0', ids: [id], vasiko: o.material }; o.material.userData = { yliko_rgb: '#cc0000' };
  o.updateMatrixWorld(true); return o;
};
/** Τοίχος, στοίβα ρολού, φυλλαράκι που τυλίγεται, στρογγυλή κολόνα (για την ομαλή σκίαση). */
function orofos() {
  const yl = () => new THREE.MeshLambertMaterial({ flatShading: true });
  const toixos = vapse(new THREE.Mesh(new THREE.BoxGeometry(1, 3, 1).translate(-5, 1.5, 0), yl()), TOIXOS);
  const stoiva = vapse(new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.4, 0.1).translate(0.5, H + 0.2, 0), yl(), 4), STOIVA);
  const fyllo = vapse(new THREE.Mesh(new THREE.BoxGeometry(1, 0.4, 0.1).translate(5, 0.7, 0), yl()), FYLLO);
  const kolona = vapse(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 3, 16).translate(9, 1.5, 0), yl()), KOLONA);
  const sto = A.elegktisStoivas({ THREE, mesh: stoiva, arthrosi, vima: 0.5 }); sto.thesi(0);
  const rec = { id: '0', group: new THREE.Group(), meshes: [toixos, stoiva, fyllo, kolona], kat: new KatastasiStoixeion(4),
    feats: [{ bb: [-5.5, 0, -0.5, -4.5, 3, 0.5] }, { bb: [0, 0, -0.05, 1, H, 0.05] }, { bb: [4.5, 0.5, -0.05, 5.5, 0.9, 0.05] }, { bb: [8.7, 0, -0.3, 9.3, 3, 0.3] }] };
  return { rec, sto, kin: A.elegktisKinisis({ THREE, meshes: [fyllo], kinita: [{ index: FYLLO, gid: 'GID-F', arthrosi }] }) };
}
/** Ψεύτικος worker: ίδιες δουλειές με το akmes_ergatis.js, ασύγχρονα, με πραγματική μεταφορά των buffers. */
function ergatis(E = ergasies(), stal = []) {
  const w = { onmessage: null, terminate() { w.telos = true; }, postMessage(m, tr) {
    const d = structuredClone(m, { transfer: tr }); stal.push(d);
    setImmediate(() => { if (w.telos) return; let r; try { const g = E[d.eidos](d.x); let v; do v = g.next(); while (!v.done); r = { id: d.id, ap: v.value }; } catch (e) { r = { id: d.id, sfalma: e.message }; } w.onmessage({ data: structuredClone(r, { transfer: [...buffers(r)] }) }); });
  } };
  return w;
}
function ctxNeo(rec, fonto) {
  const ctx = { r: {}, xromaEpilogis: { value: new THREE.Color('#ff8800') }, camera: new THREE.OrthographicCamera(), canvas: { clientHeight: 600 }, oratotita: { apomonosi: false }, ev: { emit() {} },
    FL: new Map(rec ? [['0', rec]] : []), fonto, sxediaseis: 0, zitaSxediasi() { ctx.sxediaseis++; } };
  ctx.emfanisi = emfanisi(ctx);
  return ctx;
}
const pinakes = g => Object.fromEntries(Object.entries(g.attributes).map(([k, a]) => [k, Array.from(a.array)]));
const DROMOI = {
  worker: () => fontoErgasion({ ftiaxe: () => ergatis() }),
  'χωρίς worker': () => fontoErgasion({ parametroi: { meErgati: false }, idle: f => setImmediate(f) }),
  'worker που δεν φορτώνει': () => fontoErgasion({ idle: f => setImmediate(f), ftiaxe: () => { const w = { terminate() {}, postMessage() { setImmediate(() => w.onerror({ message: 'δεν βρέθηκε' })); } }; return w; } }),
};

for (const [onoma, dromos] of Object.entries(DROMOI)) test(`ακμές από το φόντο (${onoma}): ίδιες με του νήματος της σελίδας, στο άνοιγμα και μετά από κίνηση`, async t => {
  t.mock.method(console, 'warn', () => {});
  const a = orofos(), b = orofos(), palio = ctxNeo(a.rec, null), neo = ctxNeo(b.rec, dromos());
  t.after(() => neo.fonto.katastrofi());
  palio.emfanisi.efarmogi(); neo.emfanisi.efarmogi();
  assert.ok(a.rec.akmes); assert.equal(b.rec.akmes, undefined, 'η σελίδα δεν περιμένει');
  await neo.emfanisi.akmesEtoimes();
  assert.ok(b.rec.akmes.visible && b.rec.akmes.parent === b.rec.group); assert.deepEqual(pinakes(b.rec.akmes.geometry), pinakes(a.rec.akmes.geometry));
  assert.equal(b.rec.gemisma, undefined, 'ποτέ τομή: κανένα αντίγραφο, και οι ακμές ανανεώνονται');
  const akmes = b.rec.akmes;
  for (const thesi of [0.5, 1, 0]) {
    for (const x of [a, b]) { x.sto.thesi(thesi); x.kin.thesi(thesi / 2); }
    palio.emfanisi.ananeosi(a.rec); assert.equal(neo.emfanisi.ananeosi(b.rec), false, 'έρχονται μετά');
    await neo.emfanisi.akmesEtoimes();
    assert.equal(b.rec.akmes, akmes, 'ίδιο αντικείμενο'); assert.deepEqual(pinakes(akmes.geometry), pinakes(a.rec.akmes.geometry), `θέση ${thesi}`);
  }
  assert.ok(neo.sxediaseis >= 5);
});

test('δεύτερη κίνηση: ταξιδεύει μόνο το πλέγμα που κινήθηκε· κίνηση όσο υπολογίζονται οι ακμές: ξαναζητούνται', async () => {
  const { rec, sto } = orofos(), stal = [], ctx = ctxNeo(rec, fontoErgasion({ ftiaxe: () => ergatis(undefined, stal) }));
  ctx.emfanisi.efarmogi();
  sto.thesi(0.5);   // ο worker έχει ήδη την κλειστή θέση
  await ctx.emfanisi.akmesEtoimes();
  assert.equal(stal.length, 2); assert.equal(rec.ekdosiAkmon, A.ekdosiOrofou(rec));
  sto.thesi(1); ctx.emfanisi.ananeosi(rec); ctx.emfanisi.ananeosi(rec); await ctx.emfanisi.akmesEtoimes();
  assert.equal(stal.length, 3, 'ένα αίτημα'); assert.deepEqual(stal[2].x.meri.map(m => !!m), [false, true, false, false]);
  ctx.fonto.katastrofi();
});

test('στιγμιότυπο πριν έρθουν οι ακμές: γίνονται τότε, και το αποτέλεσμα του worker δεν τις χαλάει', async () => {
  const { rec } = orofos(), ctx = ctxNeo(rec, fontoErgasion({ ftiaxe: () => ergatis() }));
  ctx.emfanisi.efarmogi(); ctx.emfanisi.akmesTora();
  assert.ok(rec.akmes.visible); const prin = pinakes(rec.akmes.geometry);
  await ctx.emfanisi.akmesEtoimes(); assert.deepEqual(pinakes(rec.akmes.geometry), prin);
  assert.equal(rec.group.children.filter(o => o.isLineSegments).length, 1);
  ctx.fonto.katastrofi();
});

test('ώσπου να έρθουν οι ακμές, «Γραμμές» και «Συρματόπλεγμα» δείχνουν όψεις, όχι κενή οθόνη', async () => {
  for (const tropos of ['grammes', 'syrma']) {
    const { rec } = orofos(), ctx = ctxNeo(rec, fontoErgasion({ ftiaxe: () => ergatis() })), o = rec.meshes[0];
    ctx.emfanisi.api(tropos);
    assert.ok(o.material.visible); if (tropos === 'grammes') assert.equal(ctx.emfanisi.uniforms.uXarti.value.w, 2);
    await ctx.emfanisi.akmesEtoimes();
    assert.equal(o.material.visible, tropos === 'grammes'); if (tropos === 'grammes') assert.equal(ctx.emfanisi.uniforms.uXarti.value.w, 1);
    ctx.fonto.katastrofi();
  }
});

test('ουρά: όσο φορτώνουν όροφοι περιμένει· μία δουλειά τη φορά· σφάλμα μιας δουλειάς δεν σταματά τις επόμενες· τέλος = τίποτα', async () => {
  let fortonei = true; const stal = [], f = fontoErgasion({ anamoni: () => fortonei, ftiaxe: () => ergatis(undefined, stal) });
  const kouti = () => { const g = new THREE.BoxGeometry(); return { thesi: g.getAttribute('position').array.slice(), deiktes: Uint32Array.from(g.index.array), fid: new Int32Array(24) }; };
  const p = [f.vale('omali', kouti), f.vale('δεν υπάρχει', kouti), f.vale('omali', () => { throw new Error('δεδομένα'); }), f.vale('omali', () => null), f.vale('omali', kouti)].map(x => x.then(v => v, e => `σφάλμα: ${e.message}`));
  await new Promise(r => setImmediate(r)); assert.equal(stal.length, 0);
  fortonei = false; f.xekina(); assert.equal(stal.length, 1);
  const ap = await Promise.all(p);
  assert.deepEqual(ap[0], { ap: null, maska: null }); assert.match(ap[1], /σφάλμα/); assert.equal(ap[2], 'σφάλμα: δεδομένα'); assert.equal(ap[3], null); assert.equal(stal.length, 3); assert.ok(f.meErgati);
  f.katastrofi(); f.vale('omali', kouti); assert.equal(stal.length, 3);
});

test('ομαλή σκίαση από το φόντο: ίδια γεωμετρία, και σε κουρτίνα που είναι τυλιγμένη', async () => {
  const a = orofos(), b = orofos(), energa = [];
  for (const x of [a, b]) x.kin.thesi(1);
  a.rec.meshes.forEach(o => { if (!o.isInstancedMesh) A.stoKleisto(o, () => omaliSkiasi(o.geometry)); });
  const f = fontoErgasion({ ftiaxe: () => ergatis() }), q = ouraOmalisFonto(b.rec.meshes, { fonto: f, energo: o => energa.push(o) });
  assert.equal(await q.telos, true); assert.equal(q.allages, 1); assert.deepEqual(energa, [b.rec.meshes[KOLONA]]);
  assert.equal(b.rec.meshes[KOLONA].material.flatShading, false); assert.equal(b.rec.meshes[TOIXOS].material.flatShading, true);
  b.rec.meshes.forEach((o, i) => { assert.deepEqual(pinakes(o.geometry), pinakes(a.rec.meshes[i].geometry)); assert.deepEqual([...o.geometry.index.array], [...a.rec.meshes[i].geometry.index.array]); });
  const x = ouraOmalisFonto(orofos().rec.meshes, { fonto: f }); x.akyrosi(); assert.equal(await x.telos, false);
  f.katastrofi();
});

// --- (γ) αντίγραφο τομής
const orizontio = y => new THREE.Plane(new THREE.Vector3(0, -1, 0), y);
const kommena = rec => [...(rec.gemisma?.kommenaOla ?? [])].sort();
test('αντίγραφο τομής: κανένα στο άνοιγμα ή όπου η τομή δεν κόβει· στην πρώτη τομή ίδιο με του έτοιμου', () => {
  const { rec } = orofos(), g = gemisma(ctxNeo(rec, null)), et = orofos().rec, ge = gemisma(ctxNeo(et, null));
  ge.vale(et);
  g.kommena(rec, []); assert.equal(rec.gemisma, undefined, 'καμία τομή');
  g.kommena(rec, [orizontio(20)]); assert.equal(rec.gemisma, undefined, 'πάνω από τον όροφο: δεν κόβει τίποτα');
  for (const y of [0.7, 2.5]) {
    g.kommena(rec, [orizontio(y)]); ge.kommena(et, [orizontio(y)]);
    assert.ok(kommena(rec).length); assert.deepEqual(kommena(rec), kommena(et)); assert.equal(rec.gemisma.ola, et.gemisma.ola);
    assert.deepEqual([...rec.gemisma.geo.index.array], [...et.gemisma.geo.index.array]); assert.deepEqual(pinakes(rec.gemisma.geo), pinakes(et.gemisma.geo));
  }
  g.kommena(rec, []); assert.deepEqual(kommena(rec), []);
  g.katastrofi(); ge.katastrofi();
});

test('τομή που δεν έκοβε τίποτα, και μετά κινείται φυλλαράκι μέσα της: το αντίγραφο φτιάχνεται τότε', () => {
  const { rec, kin } = orofos(); rec.meshes = [rec.meshes[FYLLO]]; const g = gemisma(ctxNeo(rec, null));
  g.kommena(rec, [orizontio(1.7)]); assert.equal(rec.gemisma, undefined);
  assert.equal(g.ananeosi(rec), false, 'τίποτα δεν κινήθηκε');
  kin.thesi(0.5);
  assert.equal(g.ananeosi(rec), true); assert.deepEqual(kommena(rec), [FYLLO]);
  g.katastrofi();
});

test('πυρήνας: μετά από κίνηση οι ακμές ανανεώνονται σε κάθε όροφο, όχι μόνο όπου υπάρχει αντίγραφο τομής', () => {
  const k = readFileSync(new URL('../../public/v3/pyrinas.js', import.meta.url), 'utf8'), g = k.split('\n').find(x => x.includes('ctx.emfanisi.ananeosi(rec)'));
  assert.ok(g && !/if \(rec\.gemisma\)/.test(g), g);
});

test('shaders: οι ακμές φαίνονται μόνο αφού ετοιμαστούν, μαζί με του περάσματος ταυτότητας, στον σωστό στόχο', async () => {
  const { rec } = orofos(), ctx = ctxNeo(rec, fontoErgasion({ ftiaxe: () => ergatis() })), zitithikan = [], programs = [];
  let stoxos = 'οθόνη', rotiseis = 0, simata = 0, anamones = 0;
  const gl = { SYNC_GPU_COMMANDS_COMPLETE: 1, TIMEOUT_EXPIRED: 2, flush() {}, deleteSync() { simata--; }, fenceSync() { assert.ok(programs.every(p => p.n > 2), 'πρώτα οι shaders'); simata++; return { n: 0 }; }, clientWaitSync(s, _f, xronos) { assert.equal(xronos, 0, 'ποτέ δεν σταματά η σελίδα'); anamones++; return ++s.n > 2 ? 3 : 2; } };
  const renderer = { getRenderTarget: () => stoxos, setRenderTarget(x) { stoxos = x; }, info: { programs }, getContext: () => gl,
    compile(o) { zitithikan.push([o, stoxos]); assert.equal(rec.akmes, undefined, 'πριν φανούν'); programs.push({ n: 0, isReady() { rotiseis++; return ++this.n > 2; } }); } };
  Object.assign(ctx, { SEIRA: ['0'], scene: new THREE.Scene() }); ctx.idAkmon = idAkmon(ctx);
  ctx.shaderEtoimoi = shaderEtoimoi({ renderer, scene: ctx.scene, camera: ctx.camera, parametroi: { elegxosMs: 1 } });
  ctx.emfanisi.efarmogi(); await ctx.emfanisi.akmesEtoimes();
  assert.equal(zitithikan[0][0], rec.akmes, 'το ίδιο αντικείμενο που μπαίνει στη σκηνή'); assert.ok(rec.akmes.visible);
  assert.deepEqual(zitithikan.map(([o, s]) => [!!o.isLineSegments, !!o.isInstancedMesh, s === ctx.idAkmon.rt]), [[true, false, false], [false, false, true], [false, true, true]]);
  assert.ok(rotiseis > 6); assert.equal(anamones, 9, 'τρεις ερωτήσεις ανά σήμα'); assert.equal(simata, 0, 'κανένα σήμα δεν μένει'); assert.equal(stoxos, 'οθόνη', 'ο στόχος γυρίζει');
  const prin = anamones; renderer.compile = () => {}; assert.equal(await ctx.shaderEtoimoi({}), true); assert.equal(anamones, prin, 'ίδιοι shaders: καμία αναμονή');
  ctx.fonto.katastrofi(); ctx.idAkmon.katastrofi();
});

test('φόρτωση: ο όροφος δημοσιεύεται ολόκληρος, χωρίς καμία αναμονή ανάμεσα στα στοιχεία του και στο τέλος της φόρτωσης', () => {
  const k = readFileSync(new URL('../../public/v3/pyrinas.js', import.meta.url), 'utf8'), a = k.indexOf('function fortoseOrofo(id)'), sima = k.indexOf('Object.assign(rec, n);', a), telos = k.indexOf('return rec;', sima);
  assert.ok(a > 0 && sima > a && telos > sima);
  assert.ok(!/\brec\.(feats|kat|meshes|rola)\b/.test(k.slice(a, sima)), 'τίποτα δεν δημοσιεύεται νωρίτερα');
  assert.ok(!/\bawait\b/.test(k.slice(sima, telos)));
});

test('shaders που δεν τελειώνουν ποτέ: προχωρά στο όριο· viewer που έκλεισε: σταματά', async () => {
  let klisto = false; const renderer = { getRenderTarget: () => null, setRenderTarget() {}, compile() {}, info: { programs: [{ isReady: () => false }] } };
  const f = shaderEtoimoi({ renderer, parametroi: { elegxosMs: 1, orioMs: 20 } }, () => klisto);
  assert.equal(await f({}), false);
  const p = shaderEtoimoi({ renderer, parametroi: { elegxosMs: 1 } }, () => klisto)({}); klisto = true; assert.equal(await p, false);
});
