// ADR-01 σημείο 5, ομάδα «χρόνοι / κίνηση»: οι προεπιλογές χρόνου και κατωφλίων κίνησης του public/v3 είναι ΜΙΑ παγωμένη
// πηγή ανά module (PROEPILOGES_…), οι παλιές σταθερές μένουν ψευδώνυμα, και κάθε παράμετρος αλλάζει πράγματι τη συμπεριφορά.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';
const THREE = await import('three');
const { metrisi3d, PROEPILOGES_METRISIS_3D } = await import('../../public/v3/metrisi3d.js');
const { syrseLavida, PROEPILOGES_TOMON } = await import('../../public/v3/tomes.js');
const AF = await import('../../public/v3/anoigma_fyllon.js');
const SK = await import('../../public/v3/skiastra_ifc.js');
const MN = await import('../../public/v3/minima_3d.js');

const konta = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, `${msg ?? ''} ${a} ≠ ${b}`);

test('προεπιλογές: παγωμένες, ίδιες τιμές με πριν, οι παλιές σταθερές = ψευδώνυμα', () => {
  for (const p of [PROEPILOGES_METRISIS_3D, PROEPILOGES_TOMON, AF.PROEPILOGES_ANOIGMATOS, SK.PROEPILOGES_SKIASTRON, MN.PROEPILOGES_MINIMATOS]) {
    assert.ok(Object.isFrozen(p));
  }
  assert.deepEqual({ ...PROEPILOGES_METRISIS_3D }, { diploMs: 500, klikPx: 5 });
  assert.deepEqual({ ...PROEPILOGES_TOMON }, { elaxisto: 0.1, perithorioDeixe: 0.1 });
  assert.deepEqual({ ...AF.PROEPILOGES_ANOIGMATOS }, { diarkeia: 480, kareMs: 1000 / 60, megistoBimaMs: 100 });
  assert.deepEqual({ ...SK.PROEPILOGES_SKIASTRON }, { diarkeia: 1500, kareMs: 1000 / 60, megistoBimaMs: 100 });
  assert.deepEqual({ ...MN.PROEPILOGES_MINIMATOS }, { xronos: 4000 });
  assert.equal(AF.DIARKEIA_MS, AF.PROEPILOGES_ANOIGMATOS.diarkeia);
  assert.equal(SK.DIARKEIA_MS, SK.PROEPILOGES_SKIASTRON.diarkeia);
  assert.equal(MN.XRONOS_MINIMATOS, MN.PROEPILOGES_MINIMATOS.xronos);
});

// ─── metrisi3d: ψεύτικο canvas, κάμερα από πάνω, ακτίνα που χτυπά κουτί 2 × 2 × 2 στο (x, 2, z) ───
function plegma(id = 7) {
  const g = new THREE.BoxGeometry(2, 2, 2);
  g.translate(1, 1, 1);
  g.setAttribute('fid', new THREE.Float32BufferAttribute(new Float32Array(g.getAttribute('position').count).fill(id), 1));
  const o = new THREE.Mesh(g); o.updateMatrixWorld(true);
  return o;
}
function stisi(parametroi) {
  const akroates = [];
  const canvas = {
    style: {}, ownerDocument: null, parentElement: null,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 200, height: 200 }),
    addEventListener: (t, f) => akroates.push({ t, f }),
  };
  const camera = new THREE.OrthographicCamera(-2, 2, 2, -2, 0.1, 100);
  camera.position.set(1, 10, 1); camera.lookAt(1, 0, 1); camera.updateMatrixWorld(true);
  const ctx = {
    THREE, canvas, camera, signal: null, FL: new Map([['1', { id: '1', meshes: [plegma(7)] }]]), r: {}, idx: {}, orofos: '1',
    flo: () => ({ stathmes: { L: 0 } }), metaSxediasi: [], zitaSxediasi: () => {}, ev: { emit() {}, on() {} },
    ndc: (x, y) => new THREE.Vector2(x / 100 - 1, 1 - y / 100),
    aktina: ndc => {
      const x = ndc.x * 2 + 1, z = 1 - ndc.y * 2;
      return x >= 0 && x <= 2 && z >= 0 && z <= 2 ? [{ orofos: '1', id: 7, simeio: new THREE.Vector3(x, 2, z) }] : [];
    },
    ...(parametroi ? { parametroi } : {}),
  };
  const t = metrisi3d(ctx);
  const steile = (tipos, e) => {
    const ev = { pointerId: 1, isPrimary: true, button: 0, buttons: 0, pointerType: 'mouse', preventDefault() {}, stopImmediatePropagation() {}, ...e };
    for (const a of akroates.filter(a => a.t === tipos)) a.f(ev);
  };
  t.api.ergaleio('apostasi');
  return { t, steile };
}
const simeia = t => (t.api.trexousa()?.simeia.length ?? 0) + 2 * t.api.metriseis().length;

test('metrisi3d: το όριο διπλού κλικ (diploMs) έρχεται από το ctx.parametroi', () => {
  const dyoKlik = parametroi => {
    const { t, steile } = stisi(parametroi);
    for (const timeStamp of [1000, 1200]) { steile('pointerdown', { clientX: 60, clientY: 60 }); steile('pointerup', { clientX: 60, clientY: 60, timeStamp }); }
    return simeia(t);
  };
  assert.equal(dyoKlik(), 1, 'προεπιλογή 500 ms: 200 ms = διπλό κλικ, ένα σημείο');
  assert.equal(dyoKlik({ diploMs: 100 }), 2, 'όριο 100 ms: δύο χωριστά κλικ');
});

test('metrisi3d: το κατώφλι κλικ / σύρσιμο (klikPx) έρχεται από το ctx.parametroi', () => {
  const metakinisi = parametroi => {
    const { t, steile } = stisi(parametroi);
    steile('pointerdown', { clientX: 60, clientY: 60 }); steile('pointerup', { clientX: 68, clientY: 60, timeStamp: 1000 });
    return simeia(t);
  };
  assert.equal(metakinisi(), 0, 'προεπιλογή 5 px: 8 px = σύρσιμο, κανένα σημείο');
  assert.equal(metakinisi({ klikPx: 10 }), 1, 'κατώφλι 10 px: 8 px = κλικ');
});

test('tomes: η λαβή κρατά ελάχιστο πλάτος (elaxisto) και από τις δύο πλευρές', () => {
  const kouti = () => new THREE.Box3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 1, 1));
  konta(syrseLavida(kouti(), 0, 0, 0.95).min.x, 0.9, 'λαβή στο min: ως 0,10 μ. από το max');
  konta(syrseLavida(kouti(), 0, 0, 0.95, { elaxisto: 0.01 }).min.x, 0.95);
  konta(syrseLavida(kouti(), 1, 0, 0.05).max.x, 0.1, 'λαβή στο max: ως 0,10 μ. από το min');
  konta(syrseLavida(kouti(), 1, 0, 0.05, { elaxisto: 0.01 }).max.x, 0.05);
  konta(syrseLavida(kouti(), 0, 0, 0.3).min.x, 0.3, 'μακριά από το όριο: η τιμή του χρήστη');
});

test('anoigma_fyllon: πρώτο βήμα (kareMs) και μέγιστο βήμα (megistoBimaMs) ως επιλογές', () => {
  const proodos = (epiloges, xronoi) => { const e = AF.elegktisAnoigmatos(epiloges); e.enallagi(); for (const t of xronoi) e.vima(t); return e.proodos; };
  konta(proodos({}, [0]), (1000 / 60) / 480, 'προεπιλογή: ένα καρέ των 60 fps');
  konta(proodos({ kareMs: 48 }, [0]), 0.1);
  konta(proodos({}, [0, 1000]), (1000 / 60 + 100) / 480, 'καρτέλα στο παρασκήνιο: ως 100 ms');
  konta(proodos({ megistoBimaMs: 200 }, [0, 1000]), (1000 / 60 + 200) / 480);
});

test('skiastra_ifc metavasi: πρώτο βήμα (kareMs) και μέγιστο βήμα (megistoBimaMs) ως επιλογές', () => {
  const proodos = (epiloges, xronoi) => { const m = SK.metavasi(epiloges); m.stoxos(1); for (const t of xronoi) m.vima(t); return m.timi; };
  konta(proodos({}, [0]), AF.omalo((1000 / 60) / 1500));
  konta(proodos({ kareMs: 150 }, [0]), AF.omalo(0.1));
  konta(proodos({}, [0, 1000]), AF.omalo((1000 / 60 + 100) / 1500));
  konta(proodos({ megistoBimaMs: 300 }, [0, 1000]), AF.omalo((1000 / 60 + 300) / 1500));
});
