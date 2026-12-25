// ΡΟΛΟ-ΠΑΡ-04: κάθε ρολό ξεκινά στο DefaultValue του μοντέλου. Συνθετικός όροφος (ADR-0007), πραγματικό three, χωρίς browser.
import './v3_three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';

const THREE = await import('three');
const A = await import('../../public/v3/arthroseis.js');
const R = await import('../../public/v3/rolo_parametriko.js');
const S = await import('../../public/v3/skiastra_ifc.js');
const Y = await import('../../public/v3/ylika.js');
const { emfanisi } = await import('../../public/v3/emfanisi.js');
const { gemisma } = await import('../../public/v3/gemisma.js');
const { koutiStoixeion } = await import('../../public/v3/koutia_thesis.js');
const { geometriaStoixeiou } = await import('../../public/v3/metrisi3d.js');

const H = 2, FYLLA = 4, IFC = 'IfcShadingDevice.SHUTTER';
const PAR = { SlatHeight: 0.05, SlatThickness: 0.01, SlatPitch: 0.05, GuideWidth: 0.06, DepthDirection: [0, 0, 1], SlatProfile: [[0, 0], [0.01, 0], [0.01, 0.05], [0, 0.05]] };
const konta = (a, b, m = '') => assert.ok(Math.abs(a - b) < 2e-3, `${m} ${a} αντί για ${b}`);

/** Ένα ρολό στο x0: ρολό, δύο οδηγοί, φυλλαράκια με άρθρωση. `arxiki` undefined = χωρίς DefaultValue. */
function rolo(gid, x0, { arxiki, stoiva = false } = {}) {
  const arth = [{ JointType: 'ROLL', AxisLocation: [x0, H, 0.1], AxisDirection: [0, 1, 0], LowerLimit: 0, UpperLimit: H, Mode: 'ANOIGMA', ParentGlobalId: gid, ...(arxiki !== undefined && { DefaultValue: arxiki }) }];
  return [
    { n: `ΡΟΛΟ ${gid}`, gid, ifc: IFC, ...(stoiva && { rolo: PAR }) },
    { n: 'ΟΔΗΓΟΣ_1', gid: `${gid}-OD1`, ifc: IFC, goneas: gid, bb: [x0, 0, 0.08, x0 + 0.05, H, 0.12] },
    { n: 'ΟΔΗΓΟΣ_2', gid: `${gid}-OD2`, ifc: IFC, goneas: gid, bb: [x0 + 0.95, 0, 0.08, x0 + 1, H, 0.12] },
    ...Array.from({ length: FYLLA }, (_, k) => ({ n: `ΦΥΛΛΑΡΑΚΙ_${k}`, gid: `${gid}-F${k}`, ifc: IFC, goneas: gid, arth, bb: [x0 + 0.05, k * 0.5, 0.095, x0 + 0.95, (k + 1) * 0.5, 0.105] })),
  ];
}
function plegma(f, ids) {
  const pos = [], nor = [], fid = [], idx = [];
  for (const i of ids) {
    const b = f[i].bb; if (!b) continue;
    const g = new THREE.BoxGeometry(b[3] - b[0], b[4] - b[1], b[5] - b[2]).translate((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2), arxi = fid.length;
    pos.push(...g.getAttribute('position').array); nor.push(...g.getAttribute('normal').array);
    for (let k = 0; k < 24; k++) fid.push(i);
    for (const k of g.index.array) idx.push(arxi + k);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('_feature_id_0', new THREE.Float32BufferAttribute(fid, 1));
  g.setIndex(idx);
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial());
}
function orofos(id, rola) {
  const f = rola.flatMap((r, i) => rolo(`${id}-R${i}`, i * 2, r)), skini = new THREE.Group();
  const kinita = f.map((_, i) => i).filter(i => f[i].arth), lista = [plegma(f, kinita), plegma(f, f.map((_, i) => i).filter(i => !f[i].arth))];
  for (const o of lista) { o.material.userData = { yliko: 'ΑΛΟΥΜΙΝΙΟ', layer: 'ΚΟΥΦΩΜΑΤΑ' }; skini.add(o); }
  skini.updateMatrixWorld(true);
  const rolaO = R.rolaOrofou({ THREE, feats: f, lista, skini });
  for (const o of lista) {
    Y.psevdonymoFid(o.geometry);
    const f = o.geometry.getAttribute('fid');
    Object.assign(o.userData, { kleisto: true, orofos: id, ids: [...new Set(Array.from({ length: f.count }, (_, k) => f.getX(k)))], vasiko: { userData: { yliko_rgb: '#cc0000' } } });
  }
  return { id, feats: f, meshes: lista, rola: rolaO, group: new THREE.Group(), kat: new Y.KatastasiStoixeion(f.length) };
}
const kourtina = (rec, i) => rec.feats.map((_, k) => k).filter(k => rec.feats[k].arth && rec.feats[k].goneas === `${rec.id}-R${i}`);
const ctxNeo = FL => ({ FL, r: {}, xromaEpilogis: { value: new THREE.Color('#ff8800') }, camera: new THREE.OrthographicCamera(), canvas: { clientHeight: 600 }, oratotita: { apomonosi: false }, ev: { emit() {} }, emfanisi: { api: () => 'skiasi' }, zitaSxediasi() {} });
const v3Me = (...orofoi) => ({ eswteriko: { FL: new Map(orofoi.map(o => [o.id, o])) }, sxedia: 0, sxediase() { this.sxedia++; } });
/** Κάτω άκρο της κουρτίνας του ρολού i, από τα τρίγωνα που σχεδιάζονται τώρα. H = όλα τυλιγμένα. */
function kato(rec, i) {
  let y = Infinity;
  for (const o of rec.meshes) {
    const s = Y.simeiaKosmou(o);
    for (const k of s.deiktes) if (rec.feats[s.fid[k]]?.arth && rec.feats[s.fid[k]].goneas === `${rec.id}-R${i}`) y = Math.min(y, s.thesi[k * 3 + 1]);
  }
  return y;
}
const rafPseftiko = () => {
  const oura = []; let t = 0;
  return { raf: f => oura.push(f), kare: (n = 1e4) => { let k = 0; while (oura.length && k < n) { t += 16; oura.shift()(t); k++; } return k; } };
};

for (const stoiva of [false, true]) {
  const eidos = stoiva ? 'παραμετρικό ρολό' : 'φυλλαράκια του μοντέλου';
  const TRIA = [{ arxiki: 0.25, stoiva }, { arxiki: 0.75, stoiva }, { stoiva }];

  test(`${eidos}: κάθε ρολό ξεκινά στο δικό του DefaultValue, χωρίς τιμή μένει κλειστό`, () => {
    const o = orofos('1', TRIA), c = S.skiastraOrofon({ THREE, v3: v3Me(o) });
    if (stoiva) assert.equal(o.rola.stoives.length, 3);
    c.metaXtisimo();
    [0.5, 1.5, 0].forEach((y, i) => konta(kato(o, i), y, `ρολό ${i}`));
    assert.equal(c.timi(), null); assert.equal(c.stoxos(), null);
    const e = c.evros(); assert.deepEqual([e.min, e.max], [0, 0.75]); konta(e.mesi, 1 / 3, 'μέση');
    assert.equal(c.exeiArxiki(), true); assert.equal(c.stinArxiki(), true);
  });

  test(`${eidos}: η εντολή υπερισχύει σε όροφο που φορτώνει μετά, και το 0 % είναι εντολή`, () => {
    for (const t of [0, 0.5, 1]) {
      const o1 = orofos('1', TRIA), v3 = v3Me(o1), c = S.skiastraOrofon({ THREE, v3 });
      c.metaXtisimo(); c.thesiTimi(t);
      const o2 = orofos('2', TRIA); v3.eswteriko.FL.set('2', o2); c.metaXtisimo();
      for (const o of [o1, o2]) for (const i of [0, 1, 2]) {
        const y = kato(o, i);
        if (t === 1) assert.ok(y === Infinity || y > H - 1e-3, `όροφος ${o.id}, ρολό ${i}: ${y}`); else konta(y, t * H, `όροφος ${o.id}, ρολό ${i}`);
      }
      assert.equal(c.timi(), t);
    }
  });

  test(`${eidos}: χωρίς εντολή, ο όροφος που φορτώνει μετά ξεκινά στο δικό του DefaultValue`, () => {
    const o1 = orofos('1', TRIA), v3 = v3Me(o1), c = S.skiastraOrofon({ THREE, v3 });
    c.metaXtisimo();
    const o2 = orofos('2', [{ arxiki: 0.5, stoiva }]); v3.eswteriko.FL.set('2', o2); c.metaXtisimo();
    konta(kato(o2, 0), 1); konta(kato(o1, 0), 0.5, 'ο πρώτος όροφος μένει');
  });

  test(`${eidos}: επιστροφή στην αρχική θέση, και στη μέση κίνησης χωρίς πήδημα`, () => {
    const o = orofos('1', TRIA), r = rafPseftiko(), c = S.skiastraOrofon({ THREE, v3: v3Me(o), raf: r.raf, diarkeia: 400 });
    c.metaXtisimo();
    c.pros(1); r.kare(12);
    const mesi = [0, 1, 2].map(i => kato(o, i));
    assert.ok(mesi[0] > 0.5 && mesi[0] < H, `στη μέση ${mesi[0]}`);
    c.arxiki(); r.kare(1);
    [0, 1, 2].forEach(i => { if (Number.isFinite(mesi[i])) assert.ok(Math.abs(kato(o, i) - mesi[i]) < 0.12, `πήδημα στο ρολό ${i}: ${mesi[i]} → ${kato(o, i)}`); });
    r.kare();
    [0.5, 1.5, 0].forEach((y, i) => konta(kato(o, i), y, `ρολό ${i}`));
    assert.equal(c.stinArxiki(), true); assert.equal(c.kineitai(), false);
  });

  for (const prota of [true, false]) test(`${eidos}: ακμές, τομή, κουτί και μέτρηση ακολουθούν την αρχική θέση (χτισμένες ${prota ? 'πριν' : 'μετά'})`, () => {
    const o = orofos('1', TRIA), v3 = v3Me(o), c = S.skiastraOrofon({ THREE, v3 }), ctx = ctxNeo(v3.eswteriko.FL);
    const e = ctx.emfanisi = emfanisi(ctx), g = gemisma(ctx), ids = kourtina(o, 1);
    if (!prota) c.metaXtisimo();
    e.efarmogi(); g.vale(o);
    if (prota) g.kommena(o, [new THREE.Plane(new THREE.Vector3(0, -1, 0), 1.2)]);   // η σελίδα έχει ήδη τομή όταν δένεται η κίνηση
    if (prota) { c.metaXtisimo(); assert.equal(e.ananeosi(o), true); assert.equal(g.ananeosi(o), true); }
    const p = o.akmes.geometry.getAttribute('position'), f = o.akmes.geometry.getAttribute('fid');
    let akmi = Infinity; for (let k = 0; k < f.count; k++) if (ids.includes(f.getX(k))) akmi = Math.min(akmi, p.getY(k));
    konta(akmi, 1.5, 'ακμές');
    const kommena = y => { g.kommena(o, [new THREE.Plane(new THREE.Vector3(0, -1, 0), y)]); return ids.some(id => o.gemisma.kommenaOla.has(id)); };
    assert.equal(kommena(1.2), false, 'τομή κάτω από την κουρτίνα'); assert.equal(kommena(1.72), true, 'τομή στην κουρτίνα');
    konta(koutiStoixeion(ids.map(id => ({ rec: o, id })))[1], 1.5, 'κουτί');
    const ys = ids.flatMap(id => Array.from(geometriaStoixeiou(o, id).trigona).filter((_, j) => j % 3 === 1));
    konta(Math.min(...ys), 1.5, 'μέτρηση');
    g.katastrofi();
  });
}

test('ομαλή σκίαση μετά την αρχική θέση: το 0 % δίνει πάλι ολόκληρη την κουρτίνα', async () => {
  const o = orofos('1', [{ arxiki: 0.75 }]), m = o.meshes[0];
  // Καμπύλα φυλλαράκια: κύλινδροι στη θέση των κουτιών, ώστε η ομαλή σκίαση να αλλάξει τη γεωμετρία.
  const pos = [], fid = [], idx = [];
  for (const id of kourtina(o, 0)) {
    const b = o.feats[id].bb, g = new THREE.CylinderGeometry(0.25, 0.25, 0.9, 16).rotateZ(Math.PI / 2).translate(0.5, (b[1] + b[4]) / 2, 0.1), arxi = fid.length;
    pos.push(...g.getAttribute('position').array); for (let k = 0; k < g.getAttribute('position').count; k++) fid.push(id);
    for (const k of g.index.array) idx.push(arxi + k);
  }
  m.geometry = new THREE.BufferGeometry();
  m.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  m.geometry.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3));
  m.geometry.setAttribute('_feature_id_0', new THREE.Float32BufferAttribute(fid, 1));
  m.geometry.setIndex(idx); Y.psevdonymoFid(m.geometry);
  const ektasi = () => { const s = Y.simeiaKosmou(m); let a = Infinity, b = -Infinity; for (const k of s.deiktes) { a = Math.min(a, s.thesi[k * 3 + 1]); b = Math.max(b, s.thesi[k * 3 + 1]); } return [a, b]; };
  const kleisti = ektasi(), c = S.skiastraOrofon({ THREE, v3: v3Me(o) });
  c.metaXtisimo();
  const arxiki = ektasi(); assert.ok(arxiki[0] > 1.4, `αρχική ${arxiki}`);
  const oura = Y.ouraOmalis([m], { idle: f => f() });
  await oura.telos; assert.equal(oura.allages, 1, 'η σκίαση άλλαξε τη γεωμετρία');
  ektasi().forEach((y, i) => konta(y, arxiki[i], 'η θέση δεν άλλαξε με τη σκίαση'));
  c.thesiTimi(0); ektasi().forEach((y, i) => konta(y, kleisti[i], 'κλειστό'));
  c.arxiki(); ektasi().forEach((y, i) => konta(y, arxiki[i], 'ξανά αρχική'));
});

test('arxikiThesi: τιμή του μοντέλου μέσα στο 0..1, αλλιώς κλειστό', () => {
  assert.deepEqual([{ timi: 0.4 }, { timi: 3 }, { timi: -1 }, { timi: null }, {}, null].map(A.arxikiThesi), [0.4, 1, 0, 0, 0, 0]);
});
