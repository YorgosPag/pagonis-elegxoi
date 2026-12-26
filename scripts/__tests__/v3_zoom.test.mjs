// κοντινό ζουμ. Η κάμερα πλησιάζει την επιφάνεια κάτω από τον δείκτη χωρίς να την περνά, το κοντινό
// επίπεδο δεν την κόβει, η ορθογραφική φτάνει ως 1 cm ύψος εικόνας και το F εστιάζει.
// Τα ΙΔΙΑ modules της σελίδας (ploigisi.js + OrbitControls του vendor), χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const THREE = await import('three');
const { kameres, valeAnalogia, misoYpsos } = await import('../../public/v3/kamera.js');
const { ploigisi, nearGiaApostasi, ELAXISTI_APOSTASI } = await import('../../public/v3/ploigisi.js');

const W = 800, H = 600;
const TOIXOS = new THREE.Plane(new THREE.Vector3(0, 0, 1), -2);   // τοίχος στο z = 2, ανάμεσα στην κάμερα και στο κέντρο του κτιρίου

function neosViewer(provoli, epilogi) {
  const ak = new AbortController(), kam = kameres();
  valeAnalogia(kam, W / H);
  const canvas = Object.assign(new EventTarget(), { style: {}, clientWidth: W, clientHeight: H, getRootNode() { return this; }, setPointerCapture() {}, releasePointerCapture() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: W, height: H }) });
  const oria = () => new THREE.Box3(new THREE.Vector3(-20, 0, -40), new THREE.Vector3(20, 15, 2));
  const ndc = (x, y) => new THREE.Vector2((x / W) * 2 - 1, -(y / H) * 2 + 1);
  const ctx = { THREE, canvas, kameres: kam, camera: kam.orthografiki, scene: new THREE.Scene(), signal: ak.signal, xromaEpilogis: { value: new THREE.Color() }, ev: { emit() {} },
    SEIRA: ['0'], proSxediasi: [], metaSxediasi: [], zitaSxediasi() {}, ndc, oria, r: {}, epilogi };
  // ακτίνα από την ενεργή κάμερα προς τον τοίχο (ό,τι κάνει το ctx.aktina της σελίδας με τη γεωμετρία)
  ctx.aktina = n => {
    ctx.camera.updateMatrixWorld();
    const r = new THREE.Raycaster(); r.setFromCamera(n, ctx.camera);
    const p = r.ray.intersectPlane(TOIXOS, new THREE.Vector3());
    return p ? [{ simeio: p }] : [];
  };
  ctx.ploigisi = ploigisi(ctx);
  // κάμερα στο z = 10, στόχος στο κέντρο του κτιρίου (z = −20), πίσω από τον τοίχο: η περίπτωση του εξώστη
  ctx.ploigisi.orise({ thesi: [0, 5, 10], stoxos: [0, 5, -20], provoli }, false);
  return { ctx, canvas, katastrofi: () => { ctx.ploigisi.katastrofi(); ak.abort(); } };
}

const rodela = (x, y, deltaY) => Object.assign(new Event('wheel', { cancelable: true }), { clientX: x, clientY: y, deltaY, deltaMode: 0, ctrlKey: false });

/** Απόσταση της κάμερας από τον τοίχο κατά την ακτίνα του pixel (x, y), και βάθος του τοίχου κατά τον άξονα της κάμερας. */
function protonTixo(ctx, x, y) {
  const h = ctx.aktina(ctx.ndc(x, y))[0];
  if (!h) return { apostasi: -Infinity, vathos: -Infinity };
  const f = ctx.camera.getWorldDirection(new THREE.Vector3());
  return { apostasi: h.simeio.distanceTo(ctx.camera.position), vathos: h.simeio.clone().sub(ctx.camera.position).dot(f) };
}

test('nearGiaApostasi: πάντα μικρότερο από την απόσταση, από το ελάχιστο ως πολύ μακριά', () => {
  for (const d of [ELAXISTI_APOSTASI, 0.1, 0.5, 1, 3, 10, 50, 200, 2000]) {
    const n = nearGiaApostasi(d);
    assert.ok(n > 0 && n < d / 10, `d = ${d}: near = ${n}`);
  }
  assert.equal(nearGiaApostasi(1e4), 1, 'όριο 1 μ. για ακρίβεια βάθους');
});

for (const [x, y] of [[400, 300], [620, 140]]) {
  test(`προοπτική, ροδέλα στο pixel (${x}, ${y}): πλησιάζει τον τοίχο, δεν τον περνά ποτέ, το near δεν τον κόβει`, () => {
    const v = neosViewer('prooptiki');
    try {
      const arxi = protonTixo(v.ctx, x, y).apostasi;
      for (let i = 0; i < 120; i++) {
        v.canvas.dispatchEvent(rodela(x, y, -100));
        v.ctx.ploigisi.kontaMakria();
        const { apostasi, vathos } = protonTixo(v.ctx, x, y);
        assert.ok(v.ctx.camera.position.z > 2, `βήμα ${i}: η κάμερα πέρασε τον τοίχο (z = ${v.ctx.camera.position.z.toFixed(3)})`);
        assert.ok(apostasi >= ELAXISTI_APOSTASI * 0.999, `βήμα ${i}: απόσταση ${apostasi}`);
        assert.ok(v.ctx.camera.near < vathos, `βήμα ${i}: near ${v.ctx.camera.near} ≥ βάθος του τοίχου ${vathos}`);
      }
      const telos = protonTixo(v.ctx, x, y).apostasi;
      assert.ok(telos < 0.2 && telos < arxi / 20, `έφτασε κοντά: από ${arxi.toFixed(2)} σε ${telos.toFixed(3)} μ.`);
      // και πίσω: η ροδέλα προς τα έξω απομακρύνει, με το ίδιο γεωμετρικό βήμα (10 βήματα ≈ ×1,6)
      for (let i = 0; i < 10; i++) v.canvas.dispatchEvent(rodela(x, y, 100));
      assert.ok(protonTixo(v.ctx, x, y).apostasi > telos * 1.5, 'απομακρύνεται');
    } finally { v.katastrofi(); }
  });
}

test('προοπτική, ροδέλα σε κενό (καμία επιφάνεια κάτω από τον δείκτη): το ζουμ του OrbitControls όπως πριν', () => {
  const v = neosViewer('prooptiki');
  try {
    v.ctx.aktina = () => [];
    const prin = v.ctx.camera.position.distanceTo(v.ctx.controls.target);
    v.canvas.dispatchEvent(rodela(400, 300, -100));
    const meta = v.ctx.camera.position.distanceTo(v.ctx.controls.target);
    assert.ok(meta < prin && meta > prin * 0.8, `${prin} → ${meta}`);
    assert.equal(v.ctx.controls.target.z, -20, 'ο στόχος δεν μετακινήθηκε');
  } finally { v.katastrofi(); }
});

test('ορθογραφική: η ροδέλα φτάνει ως ύψος εικόνας 1 cm (όχι 4 cm όπως πριν)', () => {
  const v = neosViewer('orthografiki');
  try {
    for (let i = 0; i < 400; i++) { v.canvas.dispatchEvent(rodela(400, 300, -100)); v.ctx.ploigisi.kontaMakria(); }
    const ypsos = 2 * misoYpsos(v.ctx.camera, v.ctx.controls.target);
    assert.ok(ypsos <= 0.0101, `ύψος εικόνας ${ypsos.toFixed(4)} μ.`);
    assert.ok(ypsos >= 0.0099, 'και όχι κάτω από 1 cm');
  } finally { v.katastrofi(); }
});

test('F: εστίαση στην επιλογή· χωρίς επιλογή σε όλο το μοντέλο· Ctrl+F μένει στον browser', () => {
  let klisis = 0, apantisi = true;
  const v = neosViewer('prooptiki', { api: { estiasi: () => { klisis++; return apantisi; } } });
  try {
    const plikro = (key, ctrlKey = false) => { const e = Object.assign(new Event('keydown', { cancelable: true }), { key, ctrlKey, metaKey: false, altKey: false }); v.canvas.dispatchEvent(e); return e; };
    assert.ok(plikro('f').defaultPrevented);
    assert.equal(klisis, 1);
    plikro('F');
    assert.equal(klisis, 2);
    assert.ok(!plikro('f', true).defaultPrevented);
    assert.equal(klisis, 2, 'Ctrl+F δεν εστιάζει');
    // χωρίς επιλογή: εστίαση σε όλο το μοντέλο (ο στόχος πάει στο κέντρο των ορίων)
    apantisi = false;
    v.ctx.ploigisi.orise({ thesi: [30, 5, 30], stoxos: [25, 5, 25] }, false);
    plikro('f');
    assert.equal(klisis, 3);
    for (let t = 0; t <= 1000; t += 16) for (const f of v.ctx.proSxediasi) f(t);
    assert.deepEqual(v.ctx.controls.target.toArray().map(a => Math.round(a)), [0, 8, -19]);
  } finally { v.katastrofi(); }
});

for (const provoli of ['prooptiki', 'orthografiki']) {
  test(`πλήκτρα + / −, ${provoli}: βήμα ίσο με μία θέση της ροδέλας, προς το κέντρο της περιστροφής, μέσα στα όρια`, () => {
    const v = neosViewer(provoli), { ctx } = v, { ploigisi: p, controls } = ctx;
    try {
      const ypsos = () => misoYpsos(ctx.camera, controls.target), konta = (a, b) => assert.ok(Math.abs(a / b - 1) < 1e-6, `${a} ≠ ${b}`);
      const stoxos = controls.target.toArray(), arxi = ypsos();
      // η ροδέλα του ίδιου OrbitControls, χωρίς επιφάνεια κάτω από τον δείκτη: ο λόγος ενός βήματος
      ctx.aktina = () => [];
      v.canvas.dispatchEvent(rodela(W / 2, H / 2, -100));
      const logos = ypsos() / arxi;
      assert.ok(logos < 1);
      p.orise({ thesi: [0, 5, 10], stoxos: [0, 5, -20], provoli }, false);
      const prin = ypsos();
      p.zoomVima(1);
      konta(ypsos() / prin, logos);
      p.zoomVima(-1);
      konta(ypsos(), prin);
      controls.target.toArray().forEach((x, i) => assert.ok(Math.abs(x - stoxos[i]) < 1e-6, 'ο στόχος δεν κουνήθηκε'));
      assert.equal(controls.zoomToCursor, true, 'η ροδέλα συνεχίζει προς τον δείκτη');
      for (let i = 0; i < 600; i++) p.zoomVima(1);
      if (provoli === 'prooptiki') konta(ctx.camera.position.distanceTo(controls.target), controls.minDistance);
      else konta(ctx.camera.zoom, controls.maxZoom);
      controls.enabled = false;
      assert.equal(p.zoomVima(-1), false, 'κλειστά χειριστήρια: τίποτα');
    } finally { v.katastrofi(); }
  });
}
