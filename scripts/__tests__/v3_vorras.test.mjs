// ΚΑΤ-ΒΟΡ / ΑΞ-01: ο βορράς της μελέτης, ο κύβος και το σύμβολο αξόνων στη node, με τα ΙΔΙΑ modules του πακέτου.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const THREE = await import('three');
const { gwniaVorra } = await import('../../public/arxeia.js');
const { seIfc } = await import('../../public/v3/logiki.js');
const { kyvos, MEGETHOS_KYVOU, PERITHORIO_KYVOU, PYXIDA, simeiaPyxidas } = await import('../../public/v3/kyvos.js');
const { axones } = await import('../../public/v3/axones.js');

const RAD = Math.PI / 180;
/** Ανεξάρτητα από τη μελέτη: IfcMapConversion (XAxisAbscissa / Ordinate, EPSG:2100) + σύγκλιση μεσημβρινών ΤΜ87 στη θέση του έργου. */
export function vorrasApoIfc() {
  const XA = 0.9999939239743115, XO = -0.0034859739612870424, lat = 40.6834313 * RAD, dlon = (22.9111928 - 24) * RAD;
  const gridAz = Math.atan2(-XO, XA) / RAD;                       // αζιμούθιο του +y του έργου ως προς τον βορρά του καννάβου
  const alithes = gridAz + Math.atan(Math.tan(dlon) * Math.sin(lat)) / RAD;
  return -alithes;                                                 // ο βορράς από το +y, δεξιόστροφα (= γωνία του TrueNorth)
}

class Canvas extends EventTarget {
  style = {}; clientWidth = 800; clientHeight = 600; grammata = [];
  ownerDocument = { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: (o, k) => o[k] ?? (() => {}), set: (o, k, v) => { o[k] = v; if (k === 'strokeStyle' || k === 'fillStyle') this.grammata.push([k, v]); return true; } }) }) };
  setPointerCapture() {}
  getBoundingClientRect() { return { left: 0, top: 0, width: 800, height: 600 }; }
}
function neo(vorras_deg) {
  const canvas = new Canvas(), camera = new THREE.OrthographicCamera();
  const ctx = { canvas, camera, signal: new AbortController().signal, r: { vorras_deg }, metaSxediasi: [], kare: 0, zitaSxediasi() { ctx.kare++; }, ploigisi: { pros: null, apoKateythynsi(d) { this.pros = d; } } };
  return ctx;
}
/** Ψεύτικος renderer: κρατά τι σχεδιάστηκε, πού και με ποια κάμερα. */
function sxediastis() {
  const k = [];
  let vp = null, clip = null;
  const rr = { clippingPlanes: ['tomi'], autoClear: true, k, setScissorTest(v) { rr.scissor = v; }, setScissor() {}, clearDepth() {},
    setViewport(...a) { vp = a; rr.vp = a; }, render(skini, kam) { clip = rr.clippingPlanes; skini.updateMatrixWorld(true); kam.updateMatrixWorld(true); k.push({ skini, kam, vp, clip }); } };
  return rr;
}
function kitaxe(camera, apo, pano = [0, 1, 0]) { camera.up.set(...pano); camera.position.set(...apo); camera.lookAt(0, 0, 0); camera.updateMatrixWorld(true); }

test('ΚΑΤ-ΒΟΡ η τιμή της μελέτης → γωνία βορρά = TrueNorth του IFC (0,1°), με σωστό πρόσημο· χωρίς τιμή → null', () => {
  const g = gwniaVorra({ vorras_deg: -0.5101 });
  assert.ok(Math.abs(g - vorrasApoIfc()) < 0.1, `${g} ≠ ${vorrasApoIfc()}`);
  assert.ok(g > 0.4, 'αριστερόστροφο σχέδιο ⇒ βορράς δεξιόστροφα');
  for (const geo of [undefined, null, {}, { vorras_deg: null }, { vorras_deg: '0' }, { vorras_deg: NaN }]) assert.equal(gwniaVorra(geo), null);
  assert.equal(Object.is(gwniaVorra({ vorras_deg: 0 }), 0), true);
});

test('ΚΑΤ-ΒΟΡ κύβος: κλικ στις έδρες ΒΟΡΡΑΣ / ΑΝΑΤΟΛΗ / ΝΟΤΟΣ / ΔΥΣΗ → όψη στην πραγματική κατεύθυνση, και μετά από αλλαγή βορρά', () => {
  for (const deg of [0, 0.5101, 30, -75]) {
    for (const tropos of ['rythmisi', 'argotera']) {
      const ctx = neo(tropos === 'rythmisi' ? deg : 0), k = kyvos(ctx);
      if (tropos === 'argotera') k.api.vorras(deg);
      assert.equal(k.api.vorras(), deg);
      for (const [onoma, az] of [['ΒΟΡΡΑΣ', 0], ['ΑΝΑΤΟΛΗ', 90], ['ΝΟΤΟΣ', 180], ['ΔΥΣΗ', 270]]) {
        const a = (az + deg) * RAD, x = Math.sin(a), y = Math.cos(a);   // κάτοψη: δεξιόστροφα από το +y
        kitaxe(ctx.camera, [x * 10, 0, -y * 10]);                        // κοιτάζω την έδρα κατάματα
        const rr = sxediastis(); ctx.metaSxediasi.forEach(f => f(rr));
        const b = { clientX: 800 - PERITHORIO_KYVOU - MEGETHOS_KYVOU / 2, clientY: PERITHORIO_KYVOU + MEGETHOS_KYVOU / 2, pointerId: 1 };   // κέντρο του κύβου
        for (const t of ['pointerdown', 'pointerup']) ctx.canvas.dispatchEvent(Object.assign(new Event(t, { cancelable: true }), b));
        const d = ctx.ploigisi.pros;
        assert.ok(d && Math.abs(d[0] - x) < 1e-6 && Math.abs(d[1]) < 1e-6 && Math.abs(-d[2] - y) < 1e-6, `${onoma} με βορρά ${deg}°: ${d}`);
      }
    }
  }
});

test('ΚΑΤ-ΕΡΓ-01 πυξίδα του κύβου (όπως ViewCube): Β / Α / Ν / Δ γύρω από τη βάση, το Β δείχνει τον βορρά της κάτοψης', () => {
  assert.deepEqual(simeiaPyxidas(1, 0).map(s => [s.gramma, s.thesi.map(v => v + 0)]), [['Β', [0, 0, -1]], ['Α', [1, 0, 0]], ['Ν', [0, 0, 1]], ['Δ', [-1, 0, 0]]]);
  assert.equal(PYXIDA.xromaVorra, '#e65100', 'ίδιο πορτοκαλί με τη μύτη του βέλους βορρά της κάτοψης');
  for (const deg of [0, 0.5101, 30, -75]) {
    for (const tropos of ['rythmisi', 'argotera']) {
      const ctx = neo(tropos === 'rythmisi' ? deg : 0), k = kyvos(ctx);
      if (tropos === 'argotera') k.api.vorras(deg);
      kitaxe(ctx.camera, [3, 4, 5]);
      const rr = sxediastis(); ctx.metaSxediasi.forEach(f => f(rr));
      const skini = rr.k.at(-1).skini;
      for (const [g, az] of [['Β', 0], ['Α', 90], ['Ν', 180], ['Δ', 270]]) {
        const o = skini.getObjectByName(`pyxida-${g}`);
        assert.ok(o && o.isSprite, g);
        const p = new THREE.Vector3(); o.getWorldPosition(p);
        const plan = [p.x, -p.z], a = (az + deg) * RAD;   // κάτοψη: δεξιόστροφα από το +y
        assert.ok(Math.abs(plan[0] / Math.hypot(...plan) - Math.sin(a)) < 1e-6 && Math.abs(plan[1] / Math.hypot(...plan) - Math.cos(a)) < 1e-6, `${g} με βορρά ${deg}°`);
        assert.ok(p.y < -0.5, 'κάτω από τη βάση του κύβου');
      }
      // όλη η πυξίδα χωρά στο τετράγωνο του κύβου (ορθογραφική ±1,2) από κάθε κατεύθυνση
      for (const apo of [[0, 10, 0], [10, 0, 0], [5, 4, -6], [-4, 3, 4]]) {
        kitaxe(ctx.camera, apo); const r2 = sxediastis(); ctx.metaSxediasi.forEach(f => f(r2));
        r2.k.at(-1).skini.getObjectByName('pyxida').traverse(o => {
          if (!o.isSprite) return;
          const q = new THREE.Vector3(); o.getWorldPosition(q); q.project(r2.k.at(-1).kam);
          assert.ok(Math.abs(q.x) <= 0.92 && Math.abs(q.y) <= 0.92, `${o.name} μέσα στο τετράγωνο από ${apo}: ${q.x}, ${q.y}`);
        });
      }
      k.katastrofi();
    }
  }
});

test('ΑΞ-01 σύμβολο αξόνων: X, Y, Z του έργου (IFC, Z πάνω), κάτω αριστερά, χωρίς τομές, αφήνει τον renderer όπως ήταν', () => {
  const ctx = neo(0.5101), a = axones(ctx), rr = sxediastis();
  /** Κέντρο του γράμματος: οι τελευταίες 3 × 4 κορυφές, X, Y, Z. */
  const kentro = onoma => {
    const at = rr.k.at(-1).skini.children[0].geometry.getAttribute('position'), c = new THREE.Vector3(), i0 = at.count - 12 + 'XYZ'.indexOf(onoma) * 4;
    for (let j = 0; j < 4; j++) c.add(new THREE.Vector3().fromBufferAttribute(at, i0 + j));
    return c.multiplyScalar(0.25);
  };
  const thesi = onoma => kentro(onoma).project(rr.k.at(-1).kam);
  // από πάνω: X δεξιά, Y πάνω, Z προς τον θεατή
  kitaxe(ctx.camera, [0, 10, 0], [0, 0, -1]); ctx.metaSxediasi[0](rr);
  let [x, y, z] = ['X', 'Y', 'Z'].map(thesi);
  assert.ok(x.x > 0.5 && Math.abs(x.y) < 1e-6 && y.y > 0.5 && Math.abs(y.x) < 1e-6 && Math.hypot(z.x, z.y) < 1e-6 && z.z < x.z);
  // από τον νότο (πρόσοψη): X δεξιά, Z πάνω, Y προς τα μέσα
  kitaxe(ctx.camera, [0, 0, 10]); ctx.metaSxediasi[0](rr);
  [x, y, z] = ['X', 'Y', 'Z'].map(thesi);
  assert.ok(x.x > 0.5 && z.y > 0.5 && Math.hypot(y.x, y.y) < 1e-6 && y.z > x.z);
  const { skini, vp, clip } = rr.k[0], pros = new THREE.Vector3(0, 0, 2).applyQuaternion(ctx.camera.quaternion);
  for (const [onoma, ifc] of [['X', [1, 0, 0]], ['Y', [0, 1, 0]], ['Z', [0, 0, 1]]]) {
    const p = seIfc(kentro(onoma).sub(pros).normalize().toArray());
    assert.deepEqual([p.x, p.y, p.z].map(v => Math.round(v * 1e6) / 1e6 + 0), ifc, onoma);
  }
  assert.deepEqual(vp, [8, 8, 84, 84], 'WebGL: αρχή κάτω αριστερά');
  assert.deepEqual(clip, []);
  assert.deepEqual([rr.clippingPlanes, rr.autoClear, rr.scissor, rr.vp], [['tomi'], true, false, [0, 0, 800, 600]]);
  assert.equal(skini.children.length, 1, 'μία κλήση σχεδίασης');
  ctx.canvas.clientWidth = 200; const prin = rr.k.length; ctx.metaSxediasi[0](rr);
  assert.equal(rr.k.length, prin, 'πολύ μικρός canvas: χωρίς σύμβολο');
  // θέμα: μελάνι με περίγραμμα φόντου
  a.thema({ melani: 'M', fonto: 'F' });
  assert.deepEqual(ctx.canvas.grammata.slice(-2), [['strokeStyle', 'F'], ['fillStyle', 'M']]);
  a.katastrofi();
});

test('ΑΞ-01 τα χρώματα των αξόνων ξεχωρίζουν (≥ 3:1) στο φωτεινό και στο σκοτεινό φόντο της σελίδας', () => {
  const ctx = neo(0); axones(ctx);
  const rr = sxediastis(); kitaxe(ctx.camera, [5, 5, 5]); ctx.metaSxediasi[0](rr);
  const L = c => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;   // THREE.Color: γραμμικό
  const at = rr.k[0].skini.children[0].geometry.getAttribute('color'), xr = new Set();
  for (let i = 0; i < at.count - 12; i++) xr.add([at.getX(i), at.getY(i), at.getZ(i)].join());
  assert.equal(xr.size, 3);
  for (const x of xr) for (const f of ['#ffffff', '#0b1d30']) {
    const [r, g, b] = x.split(',').map(Number), l = [L({ r, g, b }), L(new THREE.Color(f))].sort((p, q) => q - p);
    assert.ok((l[0] + 0.05) / (l[1] + 0.05) >= 3, `${x} σε ${f}`);
  }
});
