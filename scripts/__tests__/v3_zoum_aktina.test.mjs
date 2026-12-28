// 3D-ΕΛΑΦ-02 (ADR-0036): το ζουμ δεν κολλάει. (α) Ευρετήριο ακτίνας: ίδια χτυπήματα με το three.js, με λίγα τρίγωνα. (β) Μία ακτίνα ανά
// σειρά βημάτων, η πλήρης εικόνα μία φορά μετά από παύση. (γ) Φωτισμένο στοιχείο: κανένα πέρασμα ταυτότητας. (δ) Εκτός οθόνης: δεν σχεδιάζεται.
// Συνθετικό κτίριο, χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const THREE = await import('three');
const { valeEvretirio, evretirio, etoimoEvretirio, proetoimaseEvretiria, PROEPILOGES_EVRETIRIOU } = await import('../../public/v3/evretirio_aktinas.js');
const { perikopiOthonis } = await import('../../public/v3/perikopi_othonis.js');
const { seiraZoum, PROEPILOGES_ZOUM } = await import('../../public/v3/seira_zoum.js');
const { elegktisKinisis, elegktisStoivas } = await import('../../public/v3/arthroseis.js');
const { KatastasiStoixeion, KANALI, omaliSkiasi } = await import('../../public/v3/ylika.js');
const { idAkmon } = await import('../../public/v3/akmes_id.js');
const { ploigisi } = await import('../../public/v3/ploigisi.js');
const { apodosi } = await import('../../public/v3/apodosi.js');
const { Gegonota } = await import('../../public/v3/gegonota.js');
const { kameres, valeAnalogia } = await import('../../public/v3/kamera.js');

/** Τυχαίοι αλλά πάντα οι ίδιοι (Park, Miller). */
const tyxaioi = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

/** Ένα πλέγμα με πολλά στοιχεία, όπως βγαίνει από το GLB: δείκτες συνεχόμενοι ανά στοιχείο, κβαντισμένες θέσεις αν ζητηθεί. */
function plegma(geometries, ids, { kvantismeno = false } = {}) {
  const pos = [], fid = [], ix = [];
  geometries.forEach((g, i) => { const a = fid.length, p = g.getAttribute('position'); pos.push(...p.array); for (let k = 0; k < p.count; k++) fid.push(ids[i]); for (const k of g.index.array) ix.push(a + k); });
  const g = new THREE.BufferGeometry(), M = 60;
  g.setAttribute('position', kvantismeno ? new THREE.BufferAttribute(Int16Array.from(pos, x => Math.round(x / M * 32767)), 3, true) : new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('_feature_id_0', new THREE.Float32BufferAttribute(fid, 1)); g.setAttribute('fid', g.getAttribute('_feature_id_0'));
  g.setIndex(ix);
  const o = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }));
  if (kvantismeno) o.scale.setScalar(M);
  o.updateMatrixWorld(true);
  return o;
}
/** Κτίριο: 3 όροφοι × 2 πλέγματα (τοίχοι, κουφώματα με λεπτομέρεια). */
function ktirio({ kvantismeno = false } = {}) {
  const plegmata = [];
  for (let f = 0; f < 3; f++) {
    const T = [], K = [];
    for (let i = 0; i < 60; i++) {
      const x = (i % 10) * 3 - 15, z = Math.floor(i / 10) * 3 - 9;
      T.push(new THREE.BoxGeometry(2, 3, 0.2).translate(x, f * 3 + 1.5, z));
      K.push(new THREE.TorusGeometry(0.6, 0.05, 8, 40).toNonIndexed().translate(x, f * 3 + 1.5, z + 0.3));
    }
    for (const g of K) g.setIndex(Array.from({ length: g.getAttribute('position').count }, (_, i) => i));
    plegmata.push(plegma(T, T.map((_, i) => i), { kvantismeno }), plegma(K, K.map((_, i) => 60 + i), { kvantismeno }));
  }
  return plegmata;
}
function kamera(orthi, r, stoxos = new THREE.Vector3(0, 4, 0), apostasi = 45) {
  const c = orthi ? new THREE.OrthographicCamera(-16, 16, 10, -10, 0.1, 500) : new THREE.PerspectiveCamera(38, 1.6, 0.1, 500);
  c.position.set(r() - 0.5, r() * 0.8, r() - 0.5).normalize().multiplyScalar(apostasi).add(stoxos); c.lookAt(stoxos); c.updateMatrixWorld(); c.updateProjectionMatrix();
  return c;
}
const morfi = l => l.map(h => [h.object.id, h.faceIndex, h.instanceId ?? '', h.face.a, h.distance, ...h.point.toArray(), ...h.face.normal.toArray()].join());
/** Η ίδια ακτίνα με το three.js και με το ευρετήριο. */
function dyo(rc, plegmata) {
  const nea = rc.intersectObjects(plegmata, false), dika = plegmata.map(o => o._computeIntersections);
  plegmata.forEach(o => { delete o._computeIntersections; });
  const palia = rc.intersectObjects(plegmata, false);
  plegmata.forEach((o, i) => { if (Object.getPrototypeOf(o)._computeIntersections !== dika[i]) o._computeIntersections = dika[i]; });
  return [morfi(palia), morfi(nea)];
}
function sygkrine(plegmata, spora, n = 60, elaxista = n) {
  const r = tyxaioi(spora), rc = new THREE.Raycaster(); let xtypimata = 0;
  for (const orthi of [false, true]) for (let i = 0; i < n; i++) {
    if (i % 10 === 9) rc.set(new THREE.Vector3(r() * 30 - 15, 40, r() * 18 - 9), new THREE.Vector3(0, -1, 0));   // κάτοψη: ακριβώς κατακόρυφη
    else rc.setFromCamera(new THREE.Vector2(r() * 1.4 - 0.7, r() * 1.4 - 0.7), kamera(orthi, r));
    const [palia, nea] = dyo(rc, plegmata);
    assert.deepEqual(nea, palia, `ακτίνα ${i}, ${orthi ? 'ορθογραφική' : 'προοπτική'}`);
    xtypimata += palia.length;
  }
  assert.ok(xtypimata >= elaxista, `οι ακτίνες χτυπούν κάτι (${xtypimata})`);
}

// --- (α) ευρετήριο
for (const kvantismeno of [false, true]) test(`ακτίνα: ίδια χτυπήματα, ίδια σειρά με το three.js${kvantismeno ? ', κβαντισμένες θέσεις' : ''}`, () => {
  const P = ktirio({ kvantismeno });
  P.forEach(o => assert.ok(valeEvretirio(o)));
  sygkrine(P, 7);
  P[0].material.side = THREE.FrontSide; P[2].material.side = THREE.BackSide;   // X-ray με τομή: μονόπλευρα
  sygkrine(P, 11, 25);
  assert.ok(P.every(o => o.geometry.drawRange.start === 0 && o.geometry.drawRange.count === Infinity), 'η σχεδίαση δεν επηρεάζεται');
});

test('ακτίνα μετά από κίνηση φύλλου και ρολού, και μετά την ομαλή σκίαση: το ευρετήριο ακολουθεί', () => {
  const P = ktirio({ kvantismeno: true });
  P.forEach(o => valeEvretirio(o));
  sygkrine(P, 3, 12);
  const fyllo = { typos: 'peristrofi', gid: 'F', axonas: { simeio: [-16, 1.5, -9], katefthynsi: [0, 1, 0] }, oria: { kato: 0, pano: 1.5 } };
  const rolo = { typos: 'tyligma', gid: 'R', axonas: { simeio: [-12, 3, -9], katefthynsi: [0, 1, 0] }, oria: { kato: 0, pano: 2 } };
  const k = elegktisKinisis({ THREE, meshes: P, kinita: [{ index: 60, arthrosi: fyllo }, { index: 61, arthrosi: rolo }] });
  for (const [t, akrives] of [[0.3, false], [0.7, false], [1, true], [0, true]]) { k.thesi(t, { akrives }); sygkrine(P, 5, 12); }
  k.thesi(0.5);
  for (const o of P) omaliSkiasi(o.geometry);
  sygkrine(P, 13, 12);
  k.thesi(1); sygkrine(P, 17, 12);
});

test('στοίβα ρολού (InstancedMesh): μένει στον δρόμο του three.js, σε κάθε θέση', () => {
  const s = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 0.1, 0.02).translate(0, 3, 5), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), 20);
  s.updateMatrixWorld(true);
  assert.equal(valeEvretirio(s), false);
  const e = elegktisStoivas({ THREE, mesh: s, vima: 0.1, arthrosi: { typos: 'tyligma', axonas: { simeio: [0, 3, 5], katefthynsi: [0, 1, 0] }, oria: { kato: 0, pano: 2 } } });
  const P = ktirio(); P.forEach(o => valeEvretirio(o));
  for (const t of [0, 0.5, 1]) { e.thesi(t); sygkrine([...P, s], 19, 12); }
});

test('στοιχείο με τρίγωνα σε δύο μέρη, πλέγμα χωρίς δείκτες, ξένο drawRange: ίδια χτυπήματα', () => {
  const kouti = x => new THREE.BoxGeometry(3, 3, 3).translate(x, 4, 0);
  const o = plegma([kouti(-6), kouti(0), kouti(6)], [1, 2, 1]);
  valeEvretirio(o); assert.equal(evretirio(o.geometry).n, 3);
  sygkrine([o], 23, 200, 40);
  const x = new THREE.Mesh(o.geometry.toNonIndexed(), o.material); valeEvretirio(x); x.updateMatrixWorld(true);
  sygkrine([x], 29, 200, 40);
  o.geometry.setDrawRange(0, 36); sygkrine([o], 31, 200, 10);
});

test('ακτίνα: τουλάχιστον 20 φορές λιγότερα τρίγωνα, και τα ευρετήρια χτίζονται σε αδρανή διαστήματα', t => {
  const P = ktirio(), metritis = { trigwna: 0 }, ola = P.reduce((s, o) => s + o.geometry.index.count / 3, 0), oura = [];
  P.forEach(o => valeEvretirio(o, PROEPILOGES_EVRETIRIOU, metritis));
  proetoimaseEvretiria(P, f => oura.push(f));
  assert.ok(P.every(o => !etoimoEvretirio(o.geometry)), 'όχι στη φόρτωση');
  while (oura.length) oura.shift()();
  assert.ok(P.every(o => etoimoEvretirio(o.geometry)));
  const r = tyxaioi(41), rc = new THREE.Raycaster(), n = 40, c = kamera(false, r);
  const xronos = () => { const t0 = performance.now(); const q = tyxaioi(43); for (let i = 0; i < n; i++) { rc.setFromCamera(new THREE.Vector2(q() - 0.5, q() - 0.5), c); rc.intersectObjects(P, false); } return (performance.now() - t0) / n; };
  const meta = xronos(), trigwna = metritis.trigwna / n;
  P.forEach(o => { delete o._computeIntersections; });
  t.diagnostic(`τρίγωνα ανά ακτίνα: ${ola} → ${Math.round(trigwna)} · ms: ${xronos().toFixed(2)} → ${meta.toFixed(2)}`);
  assert.ok(trigwna * 20 < ola, `${trigwna} από ${ola}`);
});

// --- (β) σειρά ζουμ
const W = 800, H = 600;
function viewer(t) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let ora = 1000; t.mock.method(performance, 'now', () => ora);
  const ak = new AbortController(), kam = kameres(), ev = new Gegonota(), toixos = new THREE.Plane(new THREE.Vector3(0, 0, 1), -2); valeAnalogia(kam, W / H);
  const canvas = Object.assign(new EventTarget(), { style: {}, clientWidth: W, clientHeight: H, getRootNode() { return this; }, setPointerCapture() {}, releasePointerCapture() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: W, height: H }) });
  const v = { aktines: 0, plires: 0, elafria: 0, ekkremei: false, canvas };
  const ctx = v.ctx = {
    THREE, canvas, kameres: kam, camera: kam.prooptiki, scene: new THREE.Scene(), signal: ak.signal, ev, SEIRA: ['0'], orofos: '0', leitourgia: 'all', proSxediasi: [], anaFortosi: [], r: {}, info: { calls: 1, triangles: 3 },
    renderer: { getContext: () => ({}), getPixelRatio: () => 1 }, emfanisi: { efarmogi() {}, api: () => 'skiasi' }, oratotitaEpipedon() {}, megethos() {}, perimeneiKare: () => v.ekkremei, zitaSxediasi() { v.ekkremei = true; },
    ndc: (x, y) => new THREE.Vector2((x / W) * 2 - 1, -(y / H) * 2 + 1), oria: () => new THREE.Box3(new THREE.Vector3(-20, 0, -40), new THREE.Vector3(20, 15, 2)),
    aktina(n) { v.aktines++; ctx.camera.updateMatrixWorld(); const r = new THREE.Raycaster(); r.setFromCamera(n, ctx.camera); const p = v.keno ? null : r.ray.intersectPlane(toixos, new THREE.Vector3()); return p ? [{ simeio: p }] : []; },
  };
  ctx.ploigisi = ploigisi(ctx); ctx.apodosi = apodosi(ctx);
  ctx.ploigisi.orise({ thesi: [0, 5, 40], stoxos: [0, 5, -20], provoli: 'prooptiki' }, false); v.ekkremei = false;
  v.kare = ms => {   // ένα καρέ που κρατά ms, όπως το kare του πυρήνα
    ctx.apodosi.prinTiSxediasi(); v.ekkremei = false;
    for (const f of ctx.proSxediasi) f(ora);
    if (ctx.elafry && ctx.xorisAkmes) v.elafria++; else v.plires++;
    ctx.apodosi.katagrafi(ora, 5);
    const zita = v.ekkremei; v.ekkremei = true; v.perna(ms, false); v.ekkremei = zita;
    if (!zita) ctx.apodosi.sfygmos(ora);
  };
  v.perna = (ms, kare = true) => { for (let m = 0; m < ms; m += 10) { ora += 10; t.mock.timers.tick(10); if (kare && v.ekkremei) v.kare(10); } };
  v.rodela = (x = 400, y = 300, deltaY = -100) => canvas.dispatchEvent(Object.assign(new Event('wheel', { cancelable: true }), { clientX: x, clientY: y, deltaY, deltaMode: 0, ctrlKey: false }));
  v.deiktis = (typos, x, y, r = {}) => canvas.dispatchEvent(Object.assign(new Event(typos), { pointerId: 1, pointerType: 'mouse', button: 0, buttons: 1, clientX: x, clientY: y, pageX: x, pageY: y, ...r }));
  /** Ο όροφος αποδείχτηκε αργός: η εικόνα είναι γνωστή ως βαριά. */
  v.argos = () => { for (let i = 0; i < 6; i++) { v.rodela(); v.kare(200); } v.perna(1500); assert.ok(!ctx.elafry, 'σταμάτησε: πλήρης'); v.aktines = v.plires = v.elafria = 0; };
  t.after(() => { ctx.apodosi.katastrofi(); ctx.ploigisi.katastrofi(); ak.abort(); });
  return v;
}

test('δέκα βήματα της ροδέλας: μία ακτίνα, και η κάμερα στην ίδια θέση όπως με μία ακτίνα ανά βήμα', t => {
  const theseis = [false, true].map(kathe => {
    const v = viewer(t);
    for (let i = 0; i < 10; i++) { if (kathe) v.ctx.ev.emit('orofoi', {}); v.rodela(620, 140); v.ctx.ploigisi.kontaMakria(); }
    assert.equal(v.aktines, kathe ? 10 : 1);
    t.mock.timers.reset(); t.mock.restoreAll();
    return v.ctx.camera.position.toArray();
  });
  theseis[0].forEach((x, i) => assert.ok(Math.abs(x - theseis[1][i]) < 1e-9, `${theseis}`));
});

test('νέα ακτίνα: άλλο σημείο του δείκτη, παύση, περιστροφή στο μεταξύ, και όταν η απόσταση πέσει στο 1/4', t => {
  const v = viewer(t), n = f => { const p = v.aktines; f(); return v.aktines - p; };
  assert.equal(n(() => v.rodela()), 1);
  assert.equal(n(() => v.rodela(402, 301)), 0, 'ο δείκτης τρέμει');
  assert.equal(n(() => v.rodela(500, 300)), 1, 'άλλο σημείο');
  v.perna(PROEPILOGES_ZOUM.pausiZoumMs + 10);
  assert.equal(n(() => v.rodela(500, 300)), 1, 'μετά από παύση');
  v.ctx.camera.rotateY(0.1); v.ctx.camera.updateMatrixWorld();
  assert.equal(n(() => v.rodela(500, 300)), 1, 'η κάμερα γύρισε');
  const ola = n(() => { for (let i = 0; i < 80; i++) v.rodela(500, 300); });
  assert.ok(ola >= 2 && ola <= 5, `80 βήματα ως την επιφάνεια: ${ola} ακτίνες`);
  assert.ok(v.ctx.camera.position.z > 2, 'δεν πέρασε τον τοίχο');
  v.perna(1000); v.keno = true;
  assert.equal(n(() => { for (let i = 0; i < 8; i++) v.rodela(300, 200); }), 1, 'κενό κάτω από τον δείκτη: επίσης μία');
});

for (const [onoma, vima] of [['ροδέλα', v => v.rodela()], ['πλήκτρο +', v => v.ctx.ploigisi.zoomVima(1)]]) {
  test(`${onoma}, βήμα κάθε 400 ms σε αργή εικόνα: όλα τα καρέ ελαφριά, η πλήρης μία φορά στο τέλος`, t => {
    const v = viewer(t); v.argos();
    const allages = []; v.ctx.ev.on('elafry', on => allages.push(on));
    for (let i = 0; i < 6; i++) { vima(v); v.kare(100); v.perna(300); }
    assert.equal(v.plires, 0, 'κανένα πλήρες καρέ ανάμεσα στα βήματα, ούτε το πρώτο'); assert.ok(v.elafria >= 6);
    assert.deepEqual(allages, [true]);
    v.perna(PROEPILOGES_ZOUM.pausiZoumMs + 100);
    assert.deepEqual(allages, [true, false]); assert.equal(v.plires, 1);
  });
}

test('τσίμπημα με δύο δάχτυλα: ελαφριά όσο κρατά, πλήρης μετά', t => {
  const v = viewer(t); v.argos();
  const allages = []; v.ctx.ev.on('elafry', on => allages.push(on));
  const a = (typos, id, x) => v.deiktis(typos, x, 300, { pointerId: id, pointerType: 'touch' });
  a('pointerdown', 1, 300); a('pointerdown', 2, 500);
  for (let i = 1; i < 6; i++) { a('pointermove', 1, 300 - i * 10); a('pointermove', 2, 500 + i * 10); v.kare(100); v.perna(300); }
  assert.equal(v.plires, 0);
  a('pointerup', 1, 250); a('pointerup', 2, 550);
  v.perna(1200);
  assert.deepEqual(allages, [true, false], 'μία φορά'); assert.ok(v.plires >= 1 && v.plires <= 2, 'το πολύ ένα καρέ ακόμη, για το υπόλοιπο της απόσβεσης της μετακίνησης');
});

for (const ms of [130, 500]) test(`σύρσιμο με ακίνητο καρέ ανάμεσα σε δύο κινήσεις (${ms} ms): η προστασία ανάβει, και μετά πέφτει η ανάλυση`, t => {
  const v = viewer(t), klimakes = new Set(); let prwto = 0;
  v.deiktis('pointerdown', 400, 360);
  for (let i = 1; i <= 30; i++) {
    v.deiktis('pointermove', 400 + 60 * Math.sin(i / 5), 360);
    for (let n = 0; n < 2; n++) v.kare(ms * (v.ctx.klimakaKinisis ?? 1) ** 2);   // δεύτερο καρέ χωρίς νέα θέση του δείκτη
    if (v.ctx.elafry) { prwto ||= i; klimakes.add(v.ctx.klimakaKinisis ?? 1); }
  }
  assert.ok(prwto >= 1 && prwto <= 3, `στην κίνηση ${prwto}`);
  assert.deepEqual([...klimakes], ms === 500 ? [1, 0.66, 0.5] : [1, 0.66], '130 ms στο 0,66 γίνονται 60: φτάνουν');
});

test('νέο βήμα πριν σχεδιαστεί η πλήρης εικόνα: ακυρώνεται, χωρίς κανένα βαρύ καρέ', t => {
  const v = viewer(t); v.argos();
  v.rodela(); v.kare(100);
  v.perna(PROEPILOGES_ZOUM.pausiZoumMs + 100, false);   // ο χρονοδιακόπτης τη ζήτησε, το καρέ της δεν ήρθε ακόμη
  assert.ok(!v.ctx.elafry && v.ekkremei);
  v.rodela(); v.kare(100);
  assert.ok(v.ctx.elafry && v.ctx.xorisAkmes); assert.equal(v.plires, 0);
});

test('γρήγορο μηχάνημα: το ζουμ δεν κρύβει ποτέ τίποτα', t => {
  const v = viewer(t);
  for (let i = 0; i < 40; i++) { v.rodela(400, 300, i % 2 ? 100 : -100); v.kare(10); v.perna(90); }
  assert.equal(v.elafria, 0);
});

// --- (γ) πέρασμα ταυτότητας
test('φωτισμένο στοιχείο με ακίνητη κάμερα: κανένα πέρασμα ταυτότητας· κάθε αλλαγή που το αφορά το ξανατρέχει', () => {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), kat = new KatastasiStoixeion(200), [o] = ktirio();
  o.userData.orofos = '1'; const group = new THREE.Group(); group.add(o); scene.add(group);
  const lod = { uPx: { value: 1 }, uLod: { value: new THREE.Vector2(1, 2) } };
  const id = idAkmon({ FL: new Map([['1', { meshes: [o], group, akmes: { visible: true }, kat }]]), SEIRA: ['1'], scene, camera, lod });
  let perasmata = 0, w = 640; const domElement = new EventTarget();
  const r = { domElement, clippingPlanes: [], autoClear: true, getDrawingBufferSize: v => v.set(w, 480), getRenderTarget: () => null, setRenderTarget() {}, getClearAlpha: () => 1, getClearColor: c => c, setClearColor() {}, render() { perasmata++; } };
  const trexei = f => { f(); const p = perasmata; assert.equal(id.sxediase(r), true); return perasmata - p; };
  assert.equal(trexei(() => {}), 1);
  assert.equal(trexei(() => kat.set(3, KANALI.perasma, true)), 0, 'πέρασμα του ποντικιού');
  assert.equal(trexei(() => kat.valeXroma(3, 2)), 0, 'χρώμα κανόνα');
  assert.equal(trexei(() => { camera.position.x += 9e-16; camera.position.z -= 9e-16; }), 0, 'στρογγύλευση του OrbitControls');
  for (const [ti, f] of Object.entries({
    κρυφό: () => kat.set(3, KANALI.kryfo, true), επιλογή: () => kat.set(3, KANALI.epilogi, true), 'όλα ορατά': () => kat.ola(KANALI.kryfo, false),
    κάμερα: () => { camera.position.x += 1; }, 'φακός': () => { camera.fov = 20; camera.updateProjectionMatrix(); }, μέγεθος: () => { w = 800; },
    τομή: () => { r.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, -1, 0), 4)]; }, 'θέση τομής': () => { r.clippingPlanes[0].constant = 3; },
    'θέση φύλλου': () => { o.geometry.getAttribute('position').needsUpdate = true; }, 'νέα γεωμετρία': () => { omaliSkiasi(ktirio()[1].geometry); o.geometry.setAttribute('position', o.geometry.getAttribute('position').clone()); },
    μετακίνηση: () => { o.position.x = 1; }, 'κλίμακα φινιρίσματος': () => { lod.uPx.value = 2; }, 'χαμένο context': () => domElement.dispatchEvent(new Event('webglcontextrestored')),
    'κρυφό πλέγμα': () => { o.visible = false; },
  })) { assert.equal(trexei(f), 1, ti); assert.equal(trexei(() => {}), 0, `${ti}: μία φορά`); }
  id.katastrofi();
});

// --- (δ) εκτός οθόνης
test('από κοντά: σχεδιάζονται όλα όσα φαίνονται, λίγα από τα υπόλοιπα, και η γεωμετρία επιστρέφει ολόκληρη', t => {
  const P = ktirio({ kvantismeno: true }), FL = new Map([['1', { meshes: P, group: { visible: true } }]]), renderer = { shadowMap: { enabled: false } };
  const perikopse = perikopiOthonis({ FL, renderer }), r = tyxaioi(47), v = new THREE.Vector3();
  const ola = P.reduce((s, o) => s + o.geometry.index.count, 0), plithos = () => P.reduce((s, o) => s + Math.min(o.geometry.index.count, o.geometry.drawRange.count), 0);
  perikopse(kamera(false, r, new THREE.Vector3(0, 4, -9), 4))(); assert.equal(plithos(), ola, 'χωρίς έτοιμο ευρετήριο: ολόκληρα');
  P.forEach(o => evretirio(o.geometry));
  let sxediasmena = 0; const n = 40;
  for (let i = 0; i < n; i++) {
    const c = kamera(i % 4 === 3, r, new THREE.Vector3(r() * 24 - 12, r() * 8, r() * 12 - 6), 1 + r() * 5);
    if (c.isOrthographicCamera) { c.zoom = 6; c.updateProjectionMatrix(); }
    const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse));
    const epanafora = perikopse(c); sxediasmena += plithos();
    for (const o of P) {
      const { start, count } = o.geometry.drawRange, ix = o.geometry.index, pos = o.geometry.getAttribute('position');
      for (let k = 0; k < ix.count; k++) if ((k < start || k >= start + count) && fr.containsPoint(v.fromBufferAttribute(pos, ix.getX(k)).applyMatrix4(o.matrixWorld))) assert.fail(`όψη ${i}: λείπει ορατό σημείο`);
    }
    epanafora(); assert.equal(plithos(), ola);
  }
  t.diagnostic(`τρίγωνα στη στάση από κοντά: ${ola / 3} → ${Math.round(sxediasmena / n / 3)}`);
  assert.ok(sxediasmena / n < ola * 0.6);
  perikopse(kamera(false, r, new THREE.Vector3(0, 4, 0), 90)); assert.equal(plithos(), ola, 'από μακριά: όλα');
  renderer.shadowMap.enabled = true;
  perikopse(kamera(false, r, new THREE.Vector3(0, 4, -9), 3)); assert.equal(plithos(), ola, 'με σκιές: ολόκληρα');
});
