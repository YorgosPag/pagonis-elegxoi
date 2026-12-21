// 3D-ZOOM-01 (#47) στην αληθινή σελίδα, σε Chromium, με ψεύτικα δεδομένα: συνεχής ροδέλα προς ένα στοιχείο, με
// πραγματικά γεγονότα ροδέλας (CDP), σε προοπτική και ορθογραφική. Μετά από κάθε βήμα: το στοιχείο κάτω από τον δείκτη
// ΦΑΙΝΕΤΑΙ ακόμη (η ακτίνα το βρίσκει, μέσα στα όρια near / far), η κάμερα δεν το έχει περάσει, και στο τέλος έχει φτάσει
// πολύ κοντά (προοπτική: < 0,5 μ.· ορθογραφική: ύψος εικόνας 1 cm). Τα v3_zoom*.test.mjs ελέγχουν τη λογική χωρίς browser.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 240_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const FORTOSE = `window.__v3 && document.querySelector('#v3msg').hidden && __v3.oratoiOrofoi().length`;
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
const VIMATA = 120;

// Μετρήσεις μέσα στη σελίδα, με το ΙΔΙΟ three.js της σελίδας (import map): πρώτο ορατό στοιχείο του μοντέλου στην ακτίνα
// του pixel (x, y), βάθος του κατά τον άξονα της κάμερας, near / far, απόσταση από τον στόχο, μισό ύψος εικόνας.
const VOITHOI = `
  const THREE = await import('three');
  window.__metra = (x, y) => {
    const { camera, renderer, FL } = __v3.eswteriko, b = renderer.domElement.getBoundingClientRect();
    camera.updateMatrixWorld();
    const rc = new THREE.Raycaster();
    rc.setFromCamera(new THREE.Vector2((x - b.left) / b.width * 2 - 1, -((y - b.top) / b.height) * 2 + 1), camera);
    const objs = [];
    for (const rec of FL.values()) if (rec.group.visible) for (const o of rec.meshes) if (o.visible) objs.push(o);
    const h = rc.intersectObjects(objs, false)[0];
    const f = camera.getWorldDirection(new THREE.Vector3()), k = __v3.kamera.katastasi();
    return {
      typos: camera.type, near: camera.near, far: camera.far,
      vathos: h ? h.point.clone().sub(camera.position).dot(f) : null,
      apostasi: h ? h.point.distanceTo(camera.position) : null,
      stoxos: new THREE.Vector3(...k.stoxos).distanceTo(camera.position),
      miso: camera.isOrthographicCamera ? camera.top / camera.zoom : null,
    };
  };
  window.__kare = () => new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok)));`;

async function anoixe() {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), query: '?provoli=3d', allagi });
  await s.perimene(FORTOSE);
  // χωρίς οριζόντια τομή (όπως τα άλλα τεστ 3D): οι μετρήσεις εδώ δεν λογαριάζουν τα επίπεδα τομής
  if (await s.trexe('return __v3.eswteriko.renderer.clippingPlanes.length;')) await s.klik('#v3cuts [data-c=h]');
  await s.perimene('__v3.eswteriko.renderer.clippingPlanes.length === 0', 'η οριζόντια τομή έκλεισε');
  await s.trexe(VOITHOI);
  return s;
}

/** Κάμερα μπροστά από τον 1ο όροφο (x −5…5, z −10…0), στόχος στο κέντρο του, ΠΙΣΩ από την μπροστινή πλευρά: η περίπτωση
 *  του εξώστη. Επιστρέφει το κέντρο του canvas (client px), εκεί όπου προβάλλεται ο στόχος. */
async function topothetise(s, provoli) {
  return s.trexe(`__v3.kamera.orise({ thesi: [0.3, 1.4, 9], stoxos: [0.3, 1.4, -5], provoli: '${provoli}' }, false);
    await __kare();
    const c = __v3.eswteriko.renderer.domElement; c.scrollIntoView({ block: 'center' }); await __kare();
    const b = c.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, u = document.elementFromPoint(x, y);
    return { x, y, canvas: u === c };`);
}

for (const provoli of ['prooptiki', 'orthografiki']) {
  test(`3D-ZOOM-01 ${provoli}: ${VIMATA} βήματα ροδέλας προς στοιχείο → δεν εξαφανίζεται, δεν το περνά, φτάνει πολύ κοντά`, EPILOGES, async () => {
    const s = await anoixe();
    try {
      const { x, y, canvas } = await topothetise(s, provoli);
      assert.ok(canvas, 'το κέντρο του 3D δεν το σκεπάζει άλλο στοιχείο');
      const arxi = await s.trexe(`return __metra(${x}, ${y});`);
      assert.equal(arxi.typos, provoli === 'prooptiki' ? 'PerspectiveCamera' : 'OrthographicCamera');
      assert.ok(arxi.vathos > 1, `στην αρχή η ακτίνα βρίσκει στοιχείο μπροστά: ${JSON.stringify(arxi)}`);
      let m = arxi;
      for (let i = 0; i < VIMATA; i++) {
        await s.cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY: -300 });
        m = await s.trexe(`await __kare(); return __metra(${x}, ${y});`);
        const pou = `βήμα ${i + 1}: ${JSON.stringify(m)}`;
        assert.notEqual(m.vathos, null, `το στοιχείο εξαφανίστηκε (η κάμερα το πέρασε) — ${pou}`);
        assert.ok(m.vathos > m.near, `το κοντινό επίπεδο κόβει το στοιχείο — ${pou}`);
        assert.ok(m.vathos < m.far, `το μακρινό επίπεδο κόβει το στοιχείο — ${pou}`);
        if (provoli === 'prooptiki') assert.ok(m.apostasi >= 0.05 - 1e-3, `η κάμερα πλησίασε κάτω από 5 cm — ${pou}`);
      }
      if (provoli === 'prooptiki') assert.ok(m.apostasi < 0.5, `μετά από ${VIMATA} βήματα η κάμερα είναι κοντά: ${JSON.stringify(m)}`);
      else assert.ok(m.miso <= 0.0051, `μετά από ${VIMATA} βήματα το ύψος εικόνας είναι ~1 cm: ${JSON.stringify(m)}`);
      // και πίσω: η ροδέλα προς τα έξω απομακρύνει, το στοιχείο μένει ορατό
      for (let i = 0; i < 20; i++) await s.cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY: 100 });
      const piso = await s.trexe(`await __kare(); return __metra(${x}, ${y});`);
      const makria = provoli === 'prooptiki' ? piso.apostasi > m.apostasi : piso.miso > m.miso;
      assert.ok(makria && piso.vathos > piso.near && piso.vathos < piso.far, `η ροδέλα προς τα έξω απομακρύνει: ${JSON.stringify(piso)}`);
      assert.deepEqual(s.konsola, [], 'καθαρή κονσόλα');
    } finally { await s.kleise(); }
  });
}
