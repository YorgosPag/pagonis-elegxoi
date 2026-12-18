// Ζουμ με δύο δάχτυλα (κινητό): το σημείο ανάμεσα στα δάχτυλα μένει κάτω από τα δάχτυλα, και όταν η σελίδα έχει κυλήσει.
// Τα ΙΔΙΑ modules της σελίδας (ploigisi.js + OrbitControls του vendor), χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const THREE = await import('three');
const { kameres, valeAnalogia } = await import('../../public/v3/kamera.js');
const { ploigisi } = await import('../../public/v3/ploigisi.js');

const W = 800, H = 600;

function neosViewer(provoli) {
  const ak = new AbortController(), kam = kameres();
  valeAnalogia(kam, W / H);
  const canvas = Object.assign(new EventTarget(), { style: {}, clientWidth: W, clientHeight: H, getRootNode() { return this; }, setPointerCapture() {}, releasePointerCapture() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: W, height: H }) });
  const oria = () => new THREE.Box3(new THREE.Vector3(-10, 0, -8), new THREE.Vector3(6, 15, 12));
  const ctx = { THREE, canvas, kameres: kam, camera: kam.orthografiki, scene: new THREE.Scene(), signal: ak.signal, xromaEpilogis: { value: new THREE.Color() }, ev: { emit() {} },
    SEIRA: ['0'], proSxediasi: [], metaSxediasi: [], zitaSxediasi() {}, ndc: () => new THREE.Vector2(), aktina: () => [], oria, r: {} };
  ctx.ploigisi = ploigisi(ctx);
  ctx.ploigisi.api.provoli(provoli);
  ctx.ploigisi.estiasi('pano', false);
  return { ctx, canvas, katastrofi: () => { ctx.ploigisi.katastrofi(); ak.abort(); } };
}

/** Γεγονός αφής· η σελίδα έχει κυλήσει κατά kylisi px (pageY = clientY + kylisi), όπως η σελίδα ελέγχων στο κινητό. */
function afi(typos, pointerId, x, y, kylisi) {
  return Object.assign(new Event(typos), { pointerId, pointerType: 'touch', button: 0, isPrimary: pointerId === 1, clientX: x, clientY: y, pageX: x, pageY: y + kylisi });
}

/** Σημείο του επιπέδου y = 0 (κάτοψη) κάτω από ένα pixel του canvas. */
function simeioKato(camera, x, y) {
  camera.updateMatrixWorld();
  const r = new THREE.Raycaster();
  r.setFromCamera(new THREE.Vector2((x / W) * 2 - 1, -(y / H) * 2 + 1), camera);
  return r.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
}

/** Τσίμπημα (άνοιγμα των δαχτύλων) γύρω από το (cx, cy) του canvas, με τη σελίδα κυλημένη κατά kylisi. */
function tsimpima({ canvas, ctx }, cx, cy, kylisi) {
  canvas.dispatchEvent(afi('pointerdown', 1, cx - 40, cy, kylisi));
  canvas.dispatchEvent(afi('pointerdown', 2, cx + 40, cy, kylisi));
  for (let d = 50; d <= 160; d += 10) {
    canvas.dispatchEvent(afi('pointermove', 1, cx - d, cy, kylisi));
    canvas.dispatchEvent(afi('pointermove', 2, cx + d, cy, kylisi));
    ctx.controls.update();
  }
  canvas.dispatchEvent(afi('pointerup', 1, cx - 160, cy, kylisi));
  canvas.dispatchEvent(afi('pointerup', 2, cx + 160, cy, kylisi));
  for (let i = 0; i < 60; i++) ctx.controls.update();   // απόσβεση ως το τέλος
}

for (const provoli of ['orthografiki', 'prooptiki']) {
  for (const kylisi of [0, 700]) {
    test(`τσίμπημα (${provoli}, κύλιση σελίδας ${kylisi} px): μεγεθύνει και το σημείο κάτω από τα δάχτυλα δεν φεύγει`, () => {
      const v = neosViewer(provoli);
      try {
        const cx = 560, cy = 220;   // όχι στο κέντρο, για να φαίνεται αν το ζουμ πάει αλλού
        const prin = simeioKato(v.ctx.camera, cx, cy), aristera = simeioKato(v.ctx.camera, 0, cy);
        tsimpima(v, cx, cy, kylisi);
        const meta = simeioKato(v.ctx.camera, cx, cy), aristeraMeta = simeioKato(v.ctx.camera, 0, cy);
        assert.ok(prin.distanceTo(aristera) / meta.distanceTo(aristeraMeta) > 1.5, 'έγινε μεγέθυνση');
        assert.ok(prin.distanceTo(meta) < 0.05, `το σημείο κάτω από τα δάχτυλα μετακινήθηκε ${prin.distanceTo(meta).toFixed(3)} m`);
      } finally { v.katastrofi(); }
    });
  }
}
