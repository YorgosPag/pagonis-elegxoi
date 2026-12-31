// ΣΗΜΕΙΑ-ΕΤΙΚ-02: ετικέτες ύψους στο 3D της μελέτης (κρύβονται με το σημείο τους, όνομα, σταθερό μέγεθος, μία για το
// πέρασμα) και κάμερα μέσα σε συμπαγές στοιχείο. Πραγματικό three, ψεύτικος καμβάς· συνθετική σκηνή, χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const THREE = await import('three');
const E = await import('../../public/v3/etiketes_ypsous.js');
const K = await import('../../public/v3/kamera_se_stereo.js');
const { apofygiEtiketon3d } = await import('../../public/v3/epikalypseis.js');
const { eggrafiStroseon, OROFOS_STROSEON } = await import('../../public/v3/eggrafi_stroseon.js');
const { KANALI } = await import('../../public/v3/ylika.js');
const { deseApofygiEtiketon, ETIKETES_MS, plaisioMeleti3d } = await import('../../public/v3/meleti3d_selida.js');

const YPSOS = 400, PLATOS = 800;
const keimena = [];
const doc = { createElement: () => { const c = { width: 0, height: 0 }; c.getContext = () => ({ measureText: s => ({ width: s.length * 10 }), fillRect() {}, strokeRect() {}, fillText: s => keimena.push(s) }); return c; } };

function simeio(riza, i, [x, y, z], xroma = '#c62828', l = 'prizes') {
  const m = new THREE.Mesh(new THREE.SphereGeometry(4, 12, 8), new THREE.MeshBasicMaterial({ color: xroma }));
  m.position.set(x, y, z); m.userData = { i, l }; riza.add(m);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false }));
  sp.scale.set(22, 9, 1); sp.position.set(x, y + 12, z); sp.userData = { l: 'ypsi3d', req: l }; riza.add(sp);
  return { m, sp };
}
/** Δύο πρίζες στο z = 0· τοίχος του IFC στο z = 1 μόνο μπροστά στη δεύτερη. Κάμερα στο z = 5. */
function skini({ diafanes = false, plana = [], tzami = false } = {}) {
  const riza = new THREE.Group(); riza.scale.setScalar(0.01);
  const fanera = simeio(riza, 1, [-100, 30, 0]), piso = simeio(riza, 2, [100, 30, 0]);
  riza.updateMatrixWorld(true);
  const toixos = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3, 0.2), new THREE.MeshBasicMaterial());
  toixos.position.set(1, 0.3, 1); toixos.updateMatrixWorld(true);
  const camera = new THREE.PerspectiveCamera(40, PLATOS / YPSOS, 0.01, 100);
  camera.position.set(0, 0.3, 5); camera.updateMatrixWorld(true);
  const rc = new THREE.Raycaster();
  const aktina = ndc => { rc.setFromCamera(ndc, camera); return rc.intersectObject(toixos).map(h => ({ simeio: h.point, apostasi: h.distance, tzami })); };
  const k = { camera, aktina, plana, diafanes, ypsosPx: YPSOS };
  let zitiseis = 0;
  const et = E.ntyseEtiketes({ THREE, doc, riza, katastasi: () => k, zita: () => { zitiseis++; } });
  const elegxos = () => { et.protoElegxou(); return apofygiEtiketon3d({ THREE, camera, riza, platos: PLATOS, ypsos: YPSOS, krymmeno: et.krymmeno }); };
  return { riza, fanera, piso, camera, k, et, elegxos, get zitiseis() { return zitiseis; } };
}
const monadikes = s => { const l = []; s.riza.traverse(o => { if (o.userData.monadiki && o.visible) l.push(o); }); return l; };

test('σημείο πίσω από τοίχο: η ετικέτα του δεν σχεδιάζεται και δεν πιάνει κλικ· του άλλου μένει', () => {
  const s = skini(); s.elegxos();
  assert.equal(s.fanera.sp.material.opacity, 1);
  assert.equal(s.piso.sp.material.opacity, 0);
  const rec = eggrafiStroseon(s.riza), rc = new THREE.Raycaster();
  const klik = o => { const p = o.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.05, 0)).project(s.camera); rc.setFromCamera(new THREE.Vector2(p.x, p.y), s.camera); return rec.xtypimata(rc).filter(h => h.etiketa).length; };
  assert.equal(klik(s.fanera.sp), 1, 'η ορατή ετικέτα επιλέγει το σημείο της');
  assert.equal(klik(s.piso.sp), 0, 'η κρυμμένη όχι');
});
test('φάντασμα και τζάμι δεν κρύβουν· το σημείο που κόβει η τομή παίρνει μαζί του την ετικέτα', () => {
  for (const a of [{ diafanes: true }, { tzami: true }]) { const s = skini(a); s.elegxos(); assert.equal(s.piso.sp.material.opacity, 1, JSON.stringify(a)); }
  const s = skini({ plana: [new THREE.Plane(new THREE.Vector3(1, 0, 0), 0)], diafanes: true }); s.elegxos();
  assert.equal(s.fanera.sp.material.opacity, 0, 'x < 0 κομμένο'); assert.equal(s.piso.sp.material.opacity, 1);
});
test('έπιπλο της μελέτης μπροστά κρύβει την ετικέτα· το διάφανο όχι· ο τοίχος μέσα στη σφαίρα όχι', () => {
  const s = skini();
  const ep = new THREE.Mesh(new THREE.BoxGeometry(80, 80, 10), new THREE.MeshBasicMaterial()); ep.position.set(-80, 30, 100); s.riza.add(ep);
  s.elegxos(); assert.equal(s.fanera.sp.material.opacity, 0);
  ep.material.transparent = true; ep.material.opacity = 0.3; s.elegxos(); assert.equal(s.fanera.sp.material.opacity, 1);
  ep.material.transparent = false; ep.position.set(-100, 30, -3); s.elegxos(); assert.equal(s.fanera.sp.material.opacity, 1, 'όψη τοίχου 2 εκ. μπροστά από το κέντρο');
});
/** Η πραγματική εγγραφή των στρώσεων στην κατάσταση του v3, όπως τη δίνει το eswteriko.rec. */
function meEggrafi(s) {
  const r = eggrafiStroseon(s.riza);
  Object.assign(s.k, { rec: id => (id === OROFOS_STROSEON ? r : null), kryfo: KANALI.kryfo });
  return (o, nai) => r.kat.set(r.idTou(o), KANALI.kryfo, nai);
}
test('«Κρύψε» σε έπιπλο μπροστά από το σημείο: δεν είναι πια εμπόδιο· «Δείξε»: ξανά', () => {
  const s = skini();
  const ep = new THREE.Mesh(new THREE.BoxGeometry(80, 80, 10), new THREE.MeshBasicMaterial()); ep.position.set(-80, 30, 100); ep.userData = { i: 9, l: 'epipla_e' }; s.riza.add(ep);
  const krypse = meEggrafi(s);
  s.elegxos(); assert.equal(s.fanera.sp.material.opacity, 0, 'το έπιπλο κρύβει');
  krypse(ep, true); s.elegxos(); assert.equal(ep.visible, true); assert.equal(s.fanera.sp.material.opacity, 1, 'κρυμμένο έπιπλο');
  krypse(ep, false); s.elegxos(); assert.equal(s.fanera.sp.material.opacity, 0);
});
test('«Κρύψε» στο σημείο: κρύβεται η ετικέτα του και η μοναδική του περάσματος· με «Δείξε» γυρίζει', () => {
  const s = skini(), krypse = meEggrafi(s);
  krypse(s.fanera.m, true); s.elegxos(); assert.equal(s.fanera.sp.material.opacity, 0);
  s.fanera.sp.visible = false; s.et.deixe('perasma', 1); s.elegxos();
  const [m] = monadikes(s); assert.equal(m.material.opacity, 0);
  krypse(s.fanera.m, false); s.elegxos();
  assert.equal(m.material.opacity, 1); assert.ok(m.layers.isEnabled(0), 'η κάμερα τη βλέπει');
});
test('κείμενο: σύντομο είδος και ύψος με πρόσημο· άγνωστο χρώμα = τίτλος της σελίδας ως την παύλα', () => {
  const r = new THREE.Group(), a = simeio(r, 1, [0, 30, 0]).m, b = simeio(r, 2, [0, -5, 0], '#123456').m;
  assert.equal(E.keimenoEtiketas(a), 'Πρίζα +0,30 μ.');
  assert.match(E.keimenoEtiketas(b, { perigrafi: () => ['Διακόπτης — σαλόνι', []] }), /^Διακόπτης [-−]0,05 μ\.$/);
  assert.ok(keimena.includes('Πρίζα +0,30 μ.'), 'το κείμενο γράφεται στον καμβά');
});
test('χρώματα: ο καμβάς παίρνει λυμένο rgb και ποτέ light-dark(), που το αγνοεί και μένει μαύρος', () => {
  const TOKENS = { '--card': ['light-dark(#ffffff,#0d2238)', 'rgb(255, 255, 255)'], '--mute': ['light-dark(#4d6275,#9fb3c4)', 'rgb(77, 98, 117)'], '--ink': ['light-dark(#0d1b2a,#e8f1f8)', 'rgb(13, 27, 42)'] };
  const gemismata = [], perigrammata = [], grammata = [], paidia = new Set();
  const kamvas = () => {
    let f = '#000000', st = '#000000';
    const dekto = v => !/light-dark|var\(/.test(v);   // όπως ο browser: άκυρη τιμή δεν αλλάζει το χρώμα
    return {
      set fillStyle(v) { if (dekto(v)) f = v; }, get fillStyle() { return f; }, set strokeStyle(v) { if (dekto(v)) st = v; }, get strokeStyle() { return st; },
      measureText: s => ({ width: s.length * 10 }), fillRect() { gemismata.push(f); }, strokeRect() { perigrammata.push(st); }, fillText() { grammata.push(f); },
    };
  };
  const riza = { append: d => paidia.add(d) };
  const selida = {
    documentElement: riza,
    createElement: t => (t === 'canvas' ? { width: 0, height: 0, getContext: kamvas } : { style: {}, remove() { paidia.delete(this); } }),
    defaultView: { getComputedStyle: o => (o === riza ? { getPropertyValue: t => TOKENS[t]?.[0] ?? '' } : { color: paidia.has(o) ? TOKENS[/var\((--[a-z]+)/.exec(o.style.color)[1]][1] : '' }) },
  };
  const r = new THREE.Group(); simeio(r, 1, [0, 30, 0]);
  E.ntyseEtiketes({ THREE, doc: selida, riza: r, katastasi: () => null });
  assert.deepEqual([gemismata, perigrammata, grammata], [['rgb(255, 255, 255)'], ['rgb(77, 98, 117)'], ['rgb(13, 27, 42)']]);
  assert.equal(paidia.size, 0, 'τα προσωρινά στοιχεία φεύγουν');
  assert.equal(E.xromaKamva({}, '--card', 'white'), 'white', 'χωρίς CSS: το εφεδρικό');
});
test('σταθερό μέγεθος: ίδια px από κοντά, από μακριά και στην ορθογραφική', () => {
  const s = skini(), o = s.fanera.sp;
  const px = c => { s.k.camera = c; c.updateMatrixWorld(true); o.onBeforeRender(); const w = o.getWorldPosition(new THREE.Vector3()); return o.getWorldScale(new THREE.Vector3()).y / E.metraAnaPx(c, w, YPSOS); };
  const ypsosNdc = c => { const w = o.getWorldPosition(new THREE.Vector3()), h = o.getWorldScale(new THREE.Vector3()).y; return (w.clone().add(new THREE.Vector3(0, h, 0)).project(c).y - w.clone().project(c).y) * YPSOS / 2; };
  const makria = s.camera.clone(); makria.position.z = 20;
  const ortho = new THREE.OrthographicCamera(-4, 4, 2, -2, 0.1, 100); ortho.position.set(0, 0.3, 5); ortho.zoom = 2; ortho.updateProjectionMatrix();
  for (const c of [s.camera, makria, ortho]) { px(c); assert.ok(Math.abs(ypsosNdc(c) - E.PROEPILOGES_ETIKETAS.YPSOS_PX) < 0.01, String(ypsosNdc(c))); }
});
test('κλειστή στρώση: μόνο το σημείο του περάσματος δείχνει ετικέτα· με ανοιχτή στρώση δεν διπλασιάζεται', () => {
  const s = skini(); s.fanera.sp.visible = s.piso.sp.visible = false;
  s.elegxos(); assert.equal(monadikes(s).length, 0);
  s.et.deixe('perasma', 1); s.elegxos();
  assert.equal(monadikes(s).length, 1); assert.equal(monadikes(s)[0].material.opacity, 1);
  s.et.deixe('epilogi', 1); s.elegxos();
  assert.equal(monadikes(s).filter(o => o.material.opacity === 1).length, 1, 'πέρασμα και επιλογή στο ίδιο σημείο = μία');
  s.et.deixe('perasma', null); s.fanera.sp.visible = true; s.elegxos();
  assert.equal(monadikes(s)[0].material.opacity, 0); assert.equal(s.fanera.sp.material.opacity, 1);
  assert.equal(s.piso.sp.visible, false, 'το visible μένει της σελίδας');
});
test('νέος έλεγχος ζητιέται όταν άλλαξε η κάμερα, και σταματά όταν δεν άλλαξε τίποτα', () => {
  const s = skini(); s.elegxos(); s.fanera.sp.onBeforeRender(); assert.equal(s.zitiseis, 0);
  s.k.plana = [new THREE.Plane(new THREE.Vector3(1, 0, 0), 9)]; s.fanera.sp.onBeforeRender(); assert.equal(s.zitiseis, 0, 'επίπεδα που αλλάζουν μέσα στο καρέ');
  s.camera.position.x = 1; s.camera.updateMatrixWorld(true); s.fanera.sp.onBeforeRender(); assert.equal(s.zitiseis, 1);
  s.elegxos(); s.fanera.sp.onBeforeRender(); assert.equal(s.zitiseis, 1);
});
test('σελίδα: όσο κινείται η κάμερα καμία ακτίνα· ένας έλεγχος μετά τη στάση· μετά τίποτα', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const s = skini(), akroates = {};
  let aktines = 0, kare = 0;
  const v3 = { eswteriko: { camera: s.camera, renderer: {}, aktina: n => { aktines++; return s.k.aktina(n); } }, sxediase: () => { kare++; }, on: (g, f) => { akroates[g] = f; } };
  const cv = { getBoundingClientRect: () => ({ width: PLATOS, height: YPSOS }) };
  const xe = deseApofygiEtiketon(cv, THREE, s.riza, v3, { doc });
  const sxediase = () => { for (const { sp } of [s.fanera, s.piso]) sp.onBeforeRender(); };
  t.mock.timers.tick(ETIKETES_MS); sxediase(); t.mock.timers.tick(ETIKETES_MS);
  assert.equal(aktines, 2, 'στο άνοιγμα: μία ακτίνα ανά σημείο'); assert.equal(kare, 1);
  const vima = ETIKETES_MS / 4;
  for (let i = 0; i < 20; i++) { s.camera.position.x += 0.01; s.camera.updateMatrixWorld(true); sxediase(); t.mock.timers.tick(vima); }
  assert.equal(aktines, 2, 'ροδέλα, αδράνεια, μετάβαση: η κάμερα αλλάζει σε κάθε καρέ');
  for (let i = 0; i < 20; i++) { akroates.kinisi(true); t.mock.timers.tick(vima); }
  assert.equal(aktines, 2, 'περιστροφή ανάμεσα σε δύο αργά καρέ');
  for (let i = 0; i < 20; i++) { sxediase(); t.mock.timers.tick(vima); }
  assert.equal(aktines, 4, 'μετά τη στάση ένας έλεγχος, και με καρέ που συνεχίζουν χωρίς αλλαγή'); assert.equal(kare, 2);
  xe();
});

/** Η σελίδα της μελέτης με ψεύτικο DOM και v3, πάνω στην ίδια σκηνή· κλειστή στρώση ετικετών. */
async function selida() {
  const s = skini(), akroates = {}, akrCv = {};
  s.fanera.sp.visible = s.piso.sp.visible = false;
  const ftiaxe = tag => ({ ...(tag === 'canvas' ? doc.createElement() : {}), tag, children: [], hidden: false, style: { setProperty() {} }, dataset: {}, textContent: '', className: '', append(...x) { this.children.push(...x); }, setAttribute() {}, addEventListener() {}, removeEventListener() {}, remove() {} });
  const dom = { createElement: ftiaxe, createTextNode: x => x, addEventListener() {}, removeEventListener() {} }, goneas = ftiaxe('div');
  const cv = { ownerDocument: dom, parentElement: ftiaxe('div'), style: {}, addEventListener: (g, f) => { akrCv[g] = f; }, removeEventListener() {}, dispatchEvent() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: PLATOS, height: YPSOS }) };
  let rec = null;
  const es = { camera: s.camera, renderer: { domElement: cv }, FL: new Map(), aktina: s.k.aktina, rec: () => rec, kryfo: KANALI.kryfo };
  const v3 = { styl: x => x, tomi: {}, sxediase() {}, on: (g, f) => { (akroates[g] ??= []).push(f); return () => {}; }, stroseis: { vale: (o, e) => { rec = eggrafiStroseon(o, e); return () => {}; } }, eswteriko: es };
  const p = plaisioMeleti3d(dom, { goneas, kwd: 'X', meleti: { rooms: [], epipla: [], metopes: [] }, plaisio: { x0: 0, y0: 0, ana_metro: 100, stathmi: 0 }, three: async () => THREE,
    stroseis: () => s.riza, anoixe: async () => ({ ok: true, v3, xoroiFeats: [], euretirio: {} }) });
  await p.deixe(true);
  s.riza.updateMatrixWorld(true);
  return { ...s, es, goneas, steile: (g, e) => akroates[g].forEach(f => f(e)), perase: e => akrCv.pointermove({ pointerType: 'mouse', buttons: 0, stopImmediatePropagation() {}, ...e }) };
}
test('σελίδα: επιλογή σημείου → η ετικέτα του· στοιχείο του IFC ή κενό → καμία', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const s = await selida(), etiketa = () => { t.mock.timers.tick(ETIKETES_MS); return monadikes(s).filter(o => o.material.opacity === 1).map(o => o.position.x); };
  const epilogi = e => { s.steile('epilogi', e); for (const o of monadikes(s)) o.onBeforeRender(); return etiketa(); };
  const simeio = { orofos: OROFOS_STROSEON, id: 0, stoixeio: { i: 1 } };
  assert.deepEqual(epilogi(simeio), [-100]);
  assert.deepEqual(epilogi({ orofos: '1', id: 7, stoixeio: { i: 1 } }), [], 'IFC');
  assert.deepEqual(epilogi(simeio), [-100]);
  assert.deepEqual(epilogi(null), [], 'κενό');
  epilogi(simeio); const r = s.es.rec();
  r.kat.set(r.idTou(s.fanera.m), KANALI.kryfo, true); s.steile('oratotita', {});
  assert.deepEqual(etiketa(), [], '«Κρύψε» στο επιλεγμένο σημείο');
});
test('σελίδα: πέρασμα πάνω από σημείο → η ετικέτα του', async () => {
  const s = await selida(), p = s.fanera.m.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0.01, 0.01, 0)).project(s.camera);   // όχι πάνω σε ακμή της σφαίρας
  s.perase({ clientX: (p.x + 1) * PLATOS / 2, clientY: (1 - p.y) * YPSOS / 2 });
  assert.deepEqual(monadikes(s).map(o => o.position.x), [-100]);
});
test('σελίδα: κάμερα κολλημένη σε στοιχείο μετά την κίνηση → το μήνυμα με το «Γενική»', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const s = await selida(), minima = s.goneas.children[0].children.find(x => x.className === 'meleti-v3-stereo');
  assert.equal(minima?.hidden, true);
  s.es.aktina = () => [{ apostasi: 0.05, tzami: false, simeio: new THREE.Vector3() }];
  s.steile('kinisi', false); t.mock.timers.tick(ETIKETES_MS);
  assert.equal(minima.hidden, false);
});

/** Τοίχος 2 × 3 × 0,5 μ. γύρω από την αρχή, ως όροφος του v3. */
function orofos({ kryfo = 0, side = THREE.FrontSide } = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 3, 0.5), new THREE.MeshBasicMaterial({ side })); mesh.updateMatrixWorld(true);
  return { mesh, fl: new Map([['0', { id: '0', group: { visible: true }, meshes: [mesh], kat: { get: () => kryfo } }]]) };
}
const kam = (x, y, z) => { const c = new THREE.PerspectiveCamera(50, 2, 0.01, 100); c.position.set(x, y, z); c.updateMatrixWorld(true); return c; };
const keno = () => [];
test('κάμερα μέσα στον τοίχο: χωρίς εικόνα· έξω, σε κρυφό τοίχο, κομμένο ή ημιδιάφανο: με εικόνα', () => {
  const { fl, mesh } = orofos(), x = (camera, a = {}) => K.xorisEikona({ THREE, camera, fl, aktina: keno, ...a });
  assert.equal(x(kam(0, 0, 0)), true);
  assert.equal(mesh.material.side, THREE.FrontSide, 'το υλικό επανέρχεται');
  assert.equal(x(kam(0, 0, 2)), false);
  assert.equal(x(kam(0, 0, 0), { diafanes: true }), false);
  assert.equal(x(kam(0, 0, 0), { plana: [new THREE.Plane(new THREE.Vector3(0, -1, 0), -1)] }), false);
  assert.equal(x(kam(0, 0, 0), { fl: orofos({ kryfo: 1 }).fl }), false);
  assert.equal(x(new THREE.OrthographicCamera()), false);
});
test('δωμάτιο: κάμερα ανάμεσα σε δύο τοίχους δεν είναι μέσα σε στοιχείο· κολλημένη σε τοίχο = χωρίς εικόνα', () => {
  const { fl } = orofos(), b = new THREE.Mesh(new THREE.BoxGeometry(2, 3, 0.5), new THREE.MeshBasicMaterial());
  b.position.z = 3; b.updateMatrixWorld(true); fl.set('1', { id: '1', group: { visible: true }, meshes: [b], kat: { get: () => 0 } });
  const akt = apostasi => () => [{ apostasi, tzami: false }];
  assert.equal(K.xorisEikona({ THREE, camera: kam(0, 0, 1.5), fl, aktina: akt(1) }), false);
  assert.equal(K.xorisEikona({ THREE, camera: kam(0, 0, 1.5), fl, aktina: akt(0.05) }), true);
  assert.equal(K.kollimeni({ THREE, aktina: n => n.x > 0 ? [] : akt(0.05)() }), false, 'μία γωνία βλέπει μακριά');
});
test('το μήνυμα: κρυφό στην αρχή, το κουμπί «Γενική» καλεί τη γενική όψη και κλείνει', () => {
  const el = () => ({ style: {}, paidia: [], setAttribute() {}, append(...p) { this.paidia.push(...p); }, remove() {} });
  let fores = 0; const m = K.minimaStereou({ createElement: el }, el(), { keimeno: 'μέσα', koumpi: 'Γενική', geniki: () => fores++ });
  assert.equal(m.stoixeio.hidden, true); m.deixe(true); assert.equal(m.stoixeio.hidden, false);
  m.stoixeio.paidia[1].onclick(); assert.equal(fores, 1); assert.equal(m.stoixeio.hidden, true);
});
