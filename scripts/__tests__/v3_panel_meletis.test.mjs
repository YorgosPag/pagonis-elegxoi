// Το κάτω πάνελ του 3D της μελέτης με ανοιχτή λίστα: όρια, θέση, ελεύθερο μέρος και εστίαση μέσα σε αυτό.
// Συνθετικά ορθογώνια και κουτιά (ADR-0007)· η αληθινή σελίδα δοκιμάζεται στο selida_meleti_panel.test.mjs.
import './v3_three.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
const THREE = await import('three');
const { cssPanel, perithoriaApo, PROEPILOGES_PANEL, syndesePanel, thesiListas } = await import('../../public/v3/panel_meletis.js');
const { FOV, misoGiaKouti, apostasiGiaMiso, opsiMePerithoria } = await import('../../public/v3/kamera.js');
const { pigaineSe } = await import('../../public/v3/pigaine_se.js');

const R = (left, top, width, height) => ({ left, top, width, height, right: left + width, bottom: top + height });
const PLAISIO = R(100, 50, 1000, 600), P = PROEPILOGES_PANEL;

test('θέση λίστας: πάνω από το πάνελ, κάτω από τα όρια ύψους και πλάτους, αριστερά στοιχισμένη', () => {
  const t = thesiListas(PLAISIO, R(110, 450, 700, 100), 800);
  assert.deepEqual(t, { exo: true, ypsos: 180, x: 110, kato: 800 - 450 + P.kenoPx, platos: P.platosListasPx });
});

test('θέση λίστας: με λίγο χώρο μικραίνει, με ελάχιστο μένει στη ροή', () => {
  const ligo = thesiListas(PLAISIO, R(110, 200, 700, 300), 800);
  assert.equal(ligo.exo, true);
  assert.equal(ligo.ypsos, 150 - 2 * P.kenoPx);
  const katholou = thesiListas(PLAISIO, R(110, 120, 700, 400), 800);
  assert.equal(katholou.exo, false);
  assert.equal(katholou.ypsos, 180);
});

test('θέση λίστας: οι παράμετροι αλλάζουν τα όρια· το πλάτος δεν βγαίνει από το 3D', () => {
  const t = thesiListas(PLAISIO, R(900, 450, 150, 100), 800, { ...P, ypsosListas: 0.2 });
  assert.equal(t.ypsos, 120);
  assert.equal(t.platos, 200 - P.kenoPx);
});

test('ελεύθερο μέρος: δεξιά από τη λίστα ή πάνω από το πάνελ, ό,τι είναι μεγαλύτερο', () => {
  assert.equal(perithoriaApo(PLAISIO, []), null);
  assert.equal(perithoriaApo(PLAISIO, [R(0, 0, 0, 0)]), null);
  assert.deepEqual(perithoriaApo(PLAISIO, [R(100, 350, 250, 300)]), { aristera: 0.25, kato: 0 });
  assert.deepEqual(perithoriaApo(PLAISIO, [R(100, 500, 900, 150)]), { aristera: 0, kato: 0.25 });
});

/** Τα όρια του κουτιού στην οθόνη (0–1, από πάνω αριστερά), με την κάμερα στην όψη που δίνει η opsiMePerithoria. */
function stinOthoni(camera, kouti, u, per) {
  const o = opsiMePerithoria(camera, { stoxos: kouti.getCenter(new THREE.Vector3()), u, miso: misoGiaKouti(camera, kouti, u) }, per);
  if (camera.isOrthographicCamera) camera.zoom = camera.top / o.miso;
  camera.position.copy(o.stoxos).addScaledVector(u, camera.isOrthographicCamera ? 100 : apostasiGiaMiso(o.miso));
  camera.lookAt(o.stoxos); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  const l = [0, 1, 2, 3, 4, 5, 6, 7].map(i => new THREE.Vector3(i & 1 ? kouti.max.x : kouti.min.x, i & 2 ? kouti.max.y : kouti.min.y, i & 4 ? kouti.max.z : kouti.min.z).project(camera));
  const x = l.map(p => (p.x + 1) / 2), y = l.map(p => (1 - p.y) / 2);
  return { x0: Math.min(...x), x1: Math.max(...x), y0: Math.min(...y), y1: Math.max(...y) };
}
const KAMERES = {
  prooptiki: a => new THREE.PerspectiveCamera(FOV, a, 0.01, 1000),
  orthografiki: a => new THREE.OrthographicCamera(-a, a, 1, -1, 0.01, 1000),
};
for (const [onoma, kamera] of Object.entries(KAMERES)) for (const a of [1.7, 0.6]) {
  test(`εστίαση (${onoma}, αναλογία ${a}): το στοιχείο φαίνεται ολόκληρο έξω από το σκεπασμένο μέρος`, () => {
    const kouti = new THREE.Box3(new THREE.Vector3(4, 1, -3), new THREE.Vector3(5.2, 3, -2.8)), u = new THREE.Vector3(1, 0.8, 1.3).normalize();
    for (const per of [{ aristera: 0.4, kato: 0 }, { aristera: 0, kato: 0.55 }]) {
      const o = stinOthoni(kamera(a), kouti, u, per);
      assert.ok(o.x0 >= per.aristera && o.x1 <= 1 && o.y0 >= 0 && o.y1 <= 1 - per.kato, JSON.stringify({ per, o }));
    }
  });
}

test('εστίαση χωρίς περιθώρια: ίδια όψη με πριν', () => {
  const v = { stoxos: new THREE.Vector3(1, 2, 3), u: new THREE.Vector3(0, 0, 1), miso: 4 };
  assert.deepEqual(opsiMePerithoria(KAMERES.prooptiki(1), v, null), v);
});

test('css: το ζεύγος της σελίδας κρύβεται μόνο με Ήλιο στο 3D, η λίστα κυλά, χρώματα από tokens', () => {
  const css = cssPanel();
  assert.match(css, /^\.meleti-v3\[data-exei-ilio\] \.v3-gonia-elegxon #sun\{display:none!important\}/);
  assert.match(css, /overflow:auto/);
  assert.match(css, /:focus-visible/);
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|rgba?\(/i);
  assert.match(cssPanel({ diplo: '#allo' }), /#allo\{display:none/);
});

test('όριο ύψους του πάνελ: παράμετρος, μόνο σε φαρδιά οθόνη· μαζί με τη λίστα κάτω από το μισό 3D', () => {
  const css = cssPanel(), stenou = css.indexOf('@media not all'), orio = css.indexOf('max-height:max(30%,120px)!important');
  assert.ok(stenou > 0 && orio > stenou, 'το όριο ισχύει μόνο έξω από το στενό πλάτος');
  assert.match(cssPanel({ ypsosPanel: 0.25, elaxistoYpsosPx: 90 }), /max-height:max\(25%,90px\)!important/);
  assert.match(css, /\[data-kyla\]\{pointer-events:auto!important/);
  // οδηγία και μήνυμα κολλημένα κάτω όσο κυλά το πάνελ, και το ύψος τους έξω από την περιοχή της εστίασης
  const kollimena = css.indexOf('>#hint{position:sticky!important');
  assert.ok(kollimena > stenou && css.includes('>.meleti-v3-minima,'));
  assert.match(css, /scroll-padding:6px 6px calc\(var\(--v3-stathera-ypsos,0px\) \+ 6px\)/);
  assert.match(css, />#hint\{position:sticky!important;bottom:0;z-index:3\}/, 'πάνω από το #ctl3 της σελίδας (z-index 2)');
  assert.match(css, />#hint\{inset:auto auto var\(--v3-minima-ypsos,0px\) auto/, 'τα top / left που έχει η οδηγία στη σελίδα δεν μπαίνουν στο sticky');
  assert.match(cssPanel({ odigia: '#alli' }), />#alli\{position:sticky!important/);
  // 3D πλάτους 635 px (παράθυρο 1200 px): πάνελ σε όλο το πλάτος, λίστα στο όριό της
  assert.ok(P.ypsosPanel + P.ypsosListas * P.platosListasPx / 635 < 0.5);
});

test('πλαίσιο χωρίς πλήρες DOM: καμία ενέργεια', () => {
  const p = syndesePanel({});
  p.exeiIlio(true); p.katastrofi();
  assert.equal(p.perithoria(), null);
});

test('από γραμμή στο 3D: επιλογή και εστίαση σε αυτήν· χωρίς κουτί επιλογής όλα τα ορατά', async () => {
  const k = [], v3 = ok => ({ epilogi: { polla: (...a) => k.push(['polla', ...a]), estiasi: () => { k.push(['epilogi']); return ok; } }, kamera: { estiasi: () => k.push(['ola']) } });
  await pigaineSe(v3(true), [{ orofos: 'Ο1', id: 3 }], 'x');
  assert.deepEqual(k, [['polla', [{ orofos: 'Ο1', id: 3 }], 'nea', 'x'], ['epilogi']]);
  k.length = 0;
  await pigaineSe(v3(false), [], 'x');
  assert.deepEqual(k.map(x => x[0]), ['polla', 'epilogi', 'ola']);
});
