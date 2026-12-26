// ΣΗΜΕΙΑ-ΕΤΙΚ-02: ετικέτες ύψους στο 3D της μελέτης (κρύβονται με το σημείο τους, όνομα, σταθερό μέγεθος, μία για το
// πέρασμα) και κάμερα μέσα σε συμπαγές στοιχείο. Πραγματικό three, ψεύτικος καμβάς· συνθετική σκηνή, χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const THREE = await import('three');
const E = await import('../../public/v3/etiketes_ypsous.js');
const K = await import('../../public/v3/kamera_se_stereo.js');
const { apofygiEtiketon3d } = await import('../../public/v3/epikalypseis.js');
const { eggrafiStroseon } = await import('../../public/v3/eggrafi_stroseon.js');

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
test('κείμενο: σύντομο είδος και ύψος με πρόσημο· άγνωστο χρώμα = τίτλος της σελίδας ως την παύλα', () => {
  const r = new THREE.Group(), a = simeio(r, 1, [0, 30, 0]).m, b = simeio(r, 2, [0, -5, 0], '#123456').m;
  assert.equal(E.keimenoEtiketas(a), 'Πρίζα +0,30 μ.');
  assert.match(E.keimenoEtiketas(b, { perigrafi: () => ['Διακόπτης — σαλόνι', []] }), /^Διακόπτης [-−]0,05 μ\.$/);
  assert.ok(keimena.includes('Πρίζα +0,30 μ.'), 'το κείμενο γράφεται στον καμβά');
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
