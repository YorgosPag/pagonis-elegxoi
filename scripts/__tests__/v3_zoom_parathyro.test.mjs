// 3D-ZOOM-01 (#47) φάση 2: παράθυρο ζουμ (AutoCAD «ZOOM Window», Revit «Zoom in Region») και κουτί τομής γύρω από ΟΛΗ
// την επιλογή. Τα ΙΔΙΑ modules του πακέτου στη node (v3_three.mjs), χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const THREE = await import('three');
const { opsiParathyrou, MEGISTO_ZOOM } = await import('../../public/v3/ploigisi.js');
const { kameres, valeAnalogia, misoYpsos } = await import('../../public/v3/kamera.js');
const { plaisio } = await import('../../public/v3/plaisio.js');

const B = { left: 0, top: 0, width: 800, height: 600 };
const kontaIso = (a, b, e = 1e-6, m = '') => assert.ok(Math.abs(a - b) <= e, `${m} ${a} ≠ ${b}`);
function kamera(eidos) {
  const k = kameres(); valeAnalogia(k, B.width / B.height);
  const c = k[eidos];
  c.position.set(0, 0, 10); c.lookAt(0, 0, 0); c.updateMatrixWorld();
  if (c.isOrthographicCamera) { c.zoom = 0.1; c.updateProjectionMatrix(); }
  return c;
}
/** Πού πέφτει ένα σημείο στην οθόνη (client px) αν η κάμερα μπει στην όψη `o` (όπως το topothetise του ploigisi.js). */
function meta(c, o) {
  const n = c.clone();
  n.position.copy(o.stoxos).addScaledVector(o.u, c.isOrthographicCamera ? 20 : o.miso / Math.tan(THREE.MathUtils.degToRad(c.fov / 2)));
  if (n.isOrthographicCamera) { n.zoom = n.top / o.miso; n.updateProjectionMatrix(); }
  n.lookAt(o.stoxos); n.updateMatrixWorld();
  return p => { const v = p.clone().project(n); return { x: (v.x + 1) / 2 * B.width, y: (1 - v.y) / 2 * B.height }; };
}

for (const eidos of ['prooptiki', 'orthografiki']) {
  test(`${eidos}: όλη η προβολή = ίδια όψη · ορθογώνιο ¼ → το κέντρο του στο κέντρο, κλίμακα ×¼, ίδια διεύθυνση`, () => {
    const c = kamera(eidos), stoxos = new THREE.Vector3();
    const o0 = opsiParathyrou(c, stoxos, { x0: 0, y0: 0, x1: 800, y1: 600 }, B);
    assert.ok(o0.stoxos.distanceTo(stoxos) < 1e-6);
    kontaIso(o0.miso, misoYpsos(c, stoxos), 1e-6, 'miso');
    assert.deepEqual(o0.u.toArray().map(x => Math.round(x * 1e6) / 1e6), [0, 0, 1]);

    const rect = { x0: 500, y0: 75, x1: 700, y1: 225 };   // 200 × 150 = ¼ σε κάθε διάσταση, πάνω δεξιά
    const o = opsiParathyrou(c, stoxos, rect, B);
    kontaIso(o.miso, misoYpsos(c, stoxos) / 4, 1e-3, 'κλίμακα ¼ (στο βάθος του στόχου)');
    kontaIso(o.stoxos.clone().sub(c.position).dot(new THREE.Vector3(0, 0, -1)), 10, 1e-9, 'ίδιο βάθος με τον στόχο');
    const proOthoni = meta(c, o);
    // οι γωνίες του ορθογωνίου (σημεία στο βάθος του στόχου) πάνε στις γωνίες της προβολής
    const sto = (x, y) => { const v = new THREE.Vector3((x / B.width) * 2 - 1, -(y / B.height) * 2 + 1, 0.5).unproject(c); const d = v.sub(c.position); return c.isOrthographicCamera ? new THREE.Vector3(...v.add(c.position).toArray().slice(0, 2), 0) : c.position.clone().addScaledVector(d, 10 / -d.z); };
    for (const [x, y, X, Y] of [[500, 75, 0, 0], [700, 225, 800, 600], [600, 150, 400, 300]]) {
      const p = proOthoni(sto(x, y));
      kontaIso(p.x, X, 0.5, `x της (${x}, ${y})`); kontaIso(p.y, Y, 0.5, `y της (${x}, ${y})`);
    }
  });
}

test('προοπτική: με σημείο της γεωμετρίας στο κέντρο, ο νέος στόχος είναι στο βάθος του (όχι πίσω από την επιφάνεια)', () => {
  const c = kamera('prooptiki');
  const o = opsiParathyrou(c, new THREE.Vector3(0, 0, -50), { x0: 300, y0: 200, x1: 500, y1: 400 }, B, new THREE.Vector3(0, 0, 6));
  assert.ok(o.stoxos.distanceTo(new THREE.Vector3(0, 0, 6)) < 1e-9);
  kontaIso(o.miso, 4 * Math.tan(THREE.MathUtils.degToRad(c.fov / 2)) / 3, 1e-9, 'ύψος 200/600 στο βάθος 4');
  // σημείο πίσω από την κάμερα: αγνοείται, μένει το βάθος του στόχου
  const o2 = opsiParathyrou(c, new THREE.Vector3(), { x0: 300, y0: 200, x1: 500, y1: 400 }, B, new THREE.Vector3(0, 0, 20));
  kontaIso(o2.stoxos.z, 0, 1e-9);
  assert.equal(opsiParathyrou(c, new THREE.Vector3(0, 0, 20), { x0: 300, y0: 200, x1: 500, y1: 400 }, B), null, 'στόχος πίσω από την κάμερα');
});

test('ορθογώνιο ≤ 5 px = κλικ (τίποτα)· πολύ μικρό ορθογώνιο σταματά στα όρια του κοντινού ζουμ', () => {
  const c = kamera('orthografiki');
  assert.equal(opsiParathyrou(c, new THREE.Vector3(), { x0: 10, y0: 10, x1: 15, y1: 300 }, B), null);
  assert.equal(opsiParathyrou(c, new THREE.Vector3(), { x0: 10, y0: 10, x1: 300, y1: 12 }, B), null);
  assert.equal(opsiParathyrou(c, new THREE.Vector3(), { x0: 0, y0: 0, x1: 100, y1: 100 }, { ...B, width: 0 }), null);
  c.zoom = 150; c.updateProjectionMatrix();
  const o = opsiParathyrou(c, new THREE.Vector3(), { x0: 10, y0: 10, x1: 17, y1: 17 }, B);
  kontaIso(o.miso, c.top / MEGISTO_ZOOM, 1e-12, 'ως MEGISTO_ZOOM');
  const p = kamera('prooptiki');
  const op = opsiParathyrou(p, new THREE.Vector3(0, 0, 9.9), { x0: 10, y0: 10, x1: 17, y1: 17 }, B);
  assert.ok(op.miso / Math.tan(THREE.MathUtils.degToRad(p.fov / 2)) >= 0.05 - 1e-12, 'η προοπτική όχι πιο κοντά από ELAXISTI_APOSTASI');
});

// --- εργαλείο στο plaisio.js
function neoPlaisio() {
  const ak = new AbortController(), gegonota = [], kliseis = [];
  const egg = new EventTarget();
  const canvas = Object.assign(new EventTarget(), { ownerDocument: egg, parentElement: null, style: {}, setPointerCapture() {} });
  const ctx = { canvas, signal: ak.signal, ev: { emit: (t, x) => gegonota.push([t, x]) },
    ploigisi: { zoomParathyro: r => { kliseis.push(r); return true; } }, epilogi: { parathyro: () => { kliseis.push('epilogi'); return 0; } } };
  const p = plaisio(ctx);
  const ptr = (t, x, y, mod = {}) => canvas.dispatchEvent(Object.assign(new Event(t), { isPrimary: true, button: 0, pointerType: 'mouse', pointerId: 1, clientX: x, clientY: y, stopImmediatePropagation() {}, ...mod }));
  const syre = (a, b, mod) => { ptr('pointerdown', ...a, mod); ptr('pointermove', ...b, mod); ptr('pointerup', ...b, mod); };
  return { p, ak, egg, canvas, gegonota, kliseis, syre, ptr };
}

test('plaisio: «Ζουμ παράθυρο» = σύρσιμο → zoomParathyro με το ορθογώνιο, μία χρήση· αποκλείει το «Παράθυρο»', () => {
  const t = neoPlaisio();
  t.syre([100, 100], [300, 250]);
  assert.deepEqual(t.kliseis, [], 'χωρίς εργαλείο: περιστροφή, όχι ζουμ');
  assert.equal(t.p.zoom(true), true);
  assert.equal(t.canvas.style.cursor, 'zoom-in');
  t.syre([300, 250], [100, 100]);
  assert.deepEqual(t.kliseis, [{ x0: 100, y0: 100, x1: 300, y1: 250 }], 'και από δεξιά προς αριστερά: το ίδιο ορθογώνιο');
  assert.equal(t.p.zoom(), false, 'κλείνει μετά το ζουμ');
  assert.equal(t.canvas.style.cursor, '');
  assert.deepEqual(t.gegonota.filter(([e]) => e === 'zoomParathyro').map(([, x]) => x), [{ egine: true }]);

  t.p.zoom(true);
  t.ptr('pointerdown', 50, 50); t.ptr('pointerup', 52, 51);
  assert.equal(t.kliseis.length, 1, 'κλικ (≤ 5 px): κανένα ζουμ');
  assert.equal(t.p.zoom(), true, 'το εργαλείο μένει μετά από κλικ');

  t.p.ergaleio(true);
  assert.equal(t.p.zoom(), false, 'το «Παράθυρο» κλείνει το ζουμ');
  t.p.zoom(true);
  assert.equal(t.p.ergaleio(), false, 'και αντίστροφα');
  assert.deepEqual(t.gegonota.filter(([e]) => e === 'ergaleio').at(-1)[1], { parathyro: false, zoom: true });

  const esc = Object.assign(new Event('keydown', { cancelable: true }), { key: 'Escape' });
  t.egg.dispatchEvent(esc);
  assert.equal(t.p.zoom(), false, 'Esc κλείνει το εργαλείο');
  assert.equal(esc.defaultPrevented, true);
  const esc2 = Object.assign(new Event('keydown', { cancelable: true }), { key: 'Escape' });
  t.egg.dispatchEvent(esc2);
  assert.equal(esc2.defaultPrevented, false, 'χωρίς εργαλείο το Esc μένει της σελίδας');
  t.ak.abort();
});
