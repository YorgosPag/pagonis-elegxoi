// ID buffer των ακμών (public/v3/akmes_id.js). Η ανοχή βάθους της ακμής (ylika.METATOPISI_AKMON) ισχύει ΜΟΝΟ πάνω σε
// όψη του δικού της στοιχείου (fid ή fid2)· πάνω σε ξένο στοιχείο το depth test είναι αυστηρό. Συνθετικά, με την κάμερα του
// viewer (kamera.js: FOV 38°, near 0.1, far 2000), βάθος 24 bit και τη ραστεροποίηση γραμμής του OpenGL ES 3.0 §3.5.1 (±½ px).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';
const THREE = await import('three');
const { KatastasiStoixeion, meKatastasi, metatopisiAkmis } = await import('../../public/v3/ylika.js');
const A = await import('../../public/v3/akmes_id.js');

const n = 0.1, f = 2000, H = 900, fov = 38 * Math.PI / 180;
const mAnaPx = d => d * 2 * Math.tan(fov / 2) / H;
const rad = t => t * Math.PI / 180;
/** Βάθος παραθύρου σημείου σε απόσταση d κατά τον άξονα της προοπτικής κάμερας (z/w της προβολής του three). */
const vathos = d => {
  const z = -d, zc = -(f + n) / (f - n) * z - 2 * f * n / (f - n), w = d;
  return A.vathosParathyrou(zc, w);
};
/** Κβάντωση 24 bit, όπως ο DEPTH_COMPONENT24 του ID buffer. */
const q24 = x => Math.round(x * (2 ** 24 - 1)) / (2 ** 24 - 1);

/**
 * Όψη του στοιχείου B σε απόσταση d, με γωνία θ ως προς την ακτίνα· ακμή του Α δ μ. πίσω της, κατά την ακτίνα.
 * Γειτονιά 3×3: το βάθος της όψης στα κέντρα των pixel (η κλίση της αλλάζει το βάθος κατά tanθ·m/px ανά pixel).
 */
function senario({ d, theta, delta, geitonas = 'B' }) {
  const px = mAnaPx(d), klisi = Math.tan(theta) * px;
  const geitonia = [], vathi = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    geitonia.push(geitonas === 'B' ? { fid: 7, orofos: 2 } : geitonas(i, j));
    vathi.push(q24(vathos(d + i * klisi)));
  }
  return { geitonia, vathosOpsis: vathi[4], vathosAkmis: vathos(d + delta), px };
}

test('ακμή του Α 2 εκ. πίσω από λοξή όψη του Β (20 μ., 80°): η παλιά μετατόπιση την περνούσε, το ID buffer την κρύβει', () => {
  const d = 20, theta = rad(80), delta = 0.02;
  const s = senario({ d, theta, delta });
  assert.ok(metatopisiAkmis(Math.cos(theta), s.px) >= delta, 'πριν: η μετατόπιση (≥ 2 εκ.) έφερνε την ακμή μπροστά από την όψη');
  assert.ok(!A.akmiOrati({ fid: 3, fid2: -1, orofos: 2 }, s.geitonia, s.vathosOpsis, s.vathosAkmis), 'τώρα: ξένο στοιχείο ⇒ αυστηρό βάθος ⇒ κρύβεται');
  // και σε όλο το εύρος: κανένα ξένο στοιχείο ≥ 2 εκ. μπροστά δεν αφήνει την ακμή να περάσει. Ως 50 μ. τα 2 εκ. είναι ≥ 10
  // κβάντα του βάθους 24 bit· πιο μακριά πέφτουν κάτω από ένα κβάντο, όπου ούτε το κανονικό depth test του καμβά τα ξεχωρίζει.
  for (const dd of [2, 5, 10, 20, 50]) for (const t of [0, 30, 60, 80, 85, 89]) {
    const x = senario({ d: dd, theta: rad(t), delta: 0.02 });
    assert.ok(!A.akmiOrati({ fid: 3, fid2: -1, orofos: 2 }, x.geitonia, x.vathosOpsis, x.vathosAkmis), `d ${dd}, θ ${t}°`);
  }
});

test('ίδιο fid σε άλλο όροφο είναι ξένο στοιχείο', () => {
  const s = senario({ d: 10, theta: rad(60), delta: 0.02, geitonas: () => ({ fid: 3, orofos: 5 }) });
  assert.ok(!A.akmiOrati({ fid: 3, fid2: -1, orofos: 2 }, s.geitonia, s.vathosOpsis, s.vathosAkmis));
});

test('ακμή πάνω στη δική της λοξή όψη δεν σβήνει (ούτε όταν η όψη είναι μπροστά της στη γειτονιά)', () => {
  for (const dd of [2, 10, 50]) for (const t of [0, 45, 80, 89]) {
    // η ακμή στην όψη του Α: δ = 0· στο pixel της η όψη μπορεί να είναι ως μισό pixel κλίσης πιο κοντά
    const s = senario({ d: dd, theta: rad(t), delta: 0, geitonas: () => ({ fid: 3, orofos: 2 }) });
    const opsiMprosta = q24(vathos(dd - 0.5 * Math.tan(rad(t)) * s.px));
    assert.ok(A.akmiOrati({ fid: 3, fid2: -1, orofos: 2 }, s.geitonia, opsiMprosta, s.vathosAkmis), `d ${dd}, θ ${t}°`);
  }
});

test('ακμή που μοιράζονται δύο στοιχεία (fid2) μένει πάνω στην όψη του δεύτερου', () => {
  const s = senario({ d: 10, theta: rad(80), delta: 0.01 });   // όψη του fid 7
  assert.ok(A.akmiOrati({ fid: 3, fid2: 7, orofos: 2 }, s.geitonia, s.vathosOpsis, s.vathosAkmis));
});

test('η ακμή στο περίγραμμα: το δικό της στοιχείο σε ένα μόνο pixel της γειτονιάς 3×3 αρκεί (±½ px ραστεροποίησης)', () => {
  const s = senario({ d: 10, theta: rad(70), delta: 0.05, geitonas: (i, j) => (i === 1 && j === 1 ? { fid: 3, orofos: 2 } : { fid: 7, orofos: 2 }) });
  assert.ok(A.akmiOrati({ fid: 3, fid2: -1, orofos: 2 }, s.geitonia, s.vathosOpsis, s.vathosAkmis));
});

test('φόντο ή στοιχείο πίσω από την ακμή: η ακμή μένει· το φόντο δεν ταιριάζει με fid2 = −1', () => {
  const fonto = Array(9).fill(A.apokodikopoiisi([0, 0, 0, 0]));
  assert.equal(fonto[0].fid, -1);
  assert.ok(A.akmiOrati({ fid: 3, fid2: -1, orofos: 2 }, fonto, 1, vathos(10)));
  const piso = senario({ d: 10, theta: 0, delta: -0.05 });   // η όψη του Β 5 εκ. ΠΙΣΩ από την ακμή
  assert.ok(A.akmiOrati({ fid: 3, fid2: -1, orofos: 2 }, piso.geitonia, piso.vathosOpsis, piso.vathosAkmis));
});

test('κωδικοποίηση RGBA: fid ως 2^24 − 2 και όροφος 1…255, αντιστρέψιμη', () => {
  for (const [fid, o] of [[0, 1], [1, 2], [255, 3], [256, 4], [65535, 200], [2 ** 24 - 2, 255]]) {
    const k = A.kodikos(fid, o);
    assert.ok(k.every(x => Number.isInteger(x) && x >= 0 && x <= 255));
    assert.deepEqual(A.apokodikopoiisi(k), { fid, orofos: o });
  }
});

function ylikoAkmis(idAkmon) {
  const kat = new KatastasiStoixeion(4);
  const m = meKatastasi(new THREE.LineBasicMaterial({ transparent: true, depthWrite: false }), kat, new THREE.Color(1, 0, 0), { uPx: { value: 1 }, idAkmon });
  const sh = { uniforms: {}, vertexShader: '#include <common>\nvoid main() {\n#include <project_vertex>\n}', fragmentShader: '#include <common>\nvoid main() {\n#include <dithering_fragment>\n}' };
  m.onBeforeCompile(sh);
  return { m, sh };
}

test('shader της ακμής: το βάθος χωρίς μετατόπιση κρατιέται πριν από τη μετατόπιση· discard μόνο πάνω σε ξένο στοιχείο', () => {
  const id = A.idAkmon({ FL: new Map(), SEIRA: ['1', '2'], scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera() });
  const { m, sh } = ylikoAkmis(id.akmes('2'));
  const v = sh.vertexShader;
  assert.ok(v.includes('vAkmiZw = gl_Position.zw;'));
  assert.ok(v.indexOf('vAkmiZw = gl_Position.zw;') < v.indexOf('akmiMv'), 'vAkmiZw πριν από τη μετατόπιση');
  assert.ok(sh.fragmentShader.includes('texelFetch(uIdTex'));
  assert.ok(sh.fragmentShader.includes('discard'));
  assert.equal(sh.uniforms.uIdOrofos.value, 2);
  assert.equal(sh.uniforms.uIdTex.value, id.rt.texture);
  assert.equal(sh.uniforms.uIdVathos.value, id.rt.depthTexture);
  assert.match(m.customProgramCacheKey(), /-id/);
  const xoris = ylikoAkmis(null);
  assert.ok(!xoris.sh.fragmentShader.includes('uIdTex'), 'χωρίς idAkmon: κανένα ID buffer');
  assert.doesNotMatch(xoris.m.customProgramCacheKey(), /-id/);
  assert.throws(() => meKatastasi(new THREE.MeshBasicMaterial(), new KatastasiStoixeion(1), new THREE.Color(), { idAkmon: id.akmes('1') }));
  id.katastrofi();
});

function pseytikosRenderer() {
  const k = { rt: null, alpha: 1, xroma: new THREE.Color(0.2, 0.3, 0.4), autoClear: false, renders: [] };
  return Object.assign(k, {
    getDrawingBufferSize: v => v.set(640, 480), getRenderTarget: () => k.rt, setRenderTarget: t => { k.rt = t; },
    getClearAlpha: () => k.alpha, getClearColor: c => c.copy(k.xroma), setClearColor: (c, a) => { k.xroma = new THREE.Color(c); k.alpha = a; },
    render(scene, cam) { k.renders.push({ rt: k.rt, override: scene.overrideMaterial, maska: cam.layers.mask, fonto: scene.background }); },
  });
}

test('το πέρασμα ταυτότητας: μόνο όταν φαίνονται ακμές, μόνο αδιαφανή, και ο renderer επιστρέφει όπως ήταν', () => {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), fonto = new THREE.Color(1, 1, 1);
  scene.background = fonto;
  const tixos = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial());
  const tzami = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false }));
  const rec = { meshes: [tixos, tzami], group: new THREE.Group(), akmes: { visible: false }, kat: null };
  const id = A.idAkmon({ FL: new Map([['1', rec]]), SEIRA: ['1'], scene, camera });
  const r = pseytikosRenderer(), maska = camera.layers.mask;

  assert.equal(id.sxediase(r), false, 'χωρίς ορατές ακμές: κανένα πέρασμα (realistiki, ακμές κλειστές)');
  assert.equal(r.renders.length, 0);
  assert.equal(id.energo.value, 0, 'και ο shader της ακμής δεν διαβάζει το ID buffer');

  rec.akmes.visible = true;
  assert.equal(id.sxediase(r), true);
  assert.equal(id.energo.value, 1);
  assert.ok(tixos.layers.isEnabled(A.STROSI_ID) && !tzami.layers.isEnabled(A.STROSI_ID), 'γυαλί / x-ray δεν γράφουν ταυτότητα');
  const [p] = r.renders;
  assert.equal(p.rt, id.rt); assert.equal(p.override, id.yliko); assert.equal(p.fonto, null);
  assert.equal(p.maska, 1 << A.STROSI_ID);
  assert.equal(id.rt.width, 640); assert.equal(id.rt.height, 480);
  assert.equal(r.rt, null); assert.equal(r.autoClear, false); assert.equal(r.alpha, 1);
  assert.ok(r.xroma.equals(new THREE.Color(0.2, 0.3, 0.4)));
  assert.equal(scene.overrideMaterial, null); assert.equal(scene.background, fonto); assert.equal(camera.layers.mask, maska);

  rec.group.visible = false;
  assert.equal(id.sxediase(r), false, 'κρυφός όροφος: οι ακμές του δεν μετράνε');
  id.katastrofi();
});

test('ανά αντικείμενο: κατάσταση και αριθμός ορόφου, σταθερό id κοντινού κουφώματος, polygonOffset του υλικού του', () => {
  const kat = new KatastasiStoixeion(4);
  const rec = { meshes: [], group: new THREE.Group(), kat };
  const id = A.idAkmon({ FL: new Map([['B1', rec]]), SEIRA: ['A0', 'B1'], scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera() });
  const konta = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial({ polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4 }));
  konta.userData = { orofos: 'B1', idStathero: 12 };
  id.yliko.onBeforeRender(null, null, null, null, konta, null);
  const u = id.yliko.uniforms;
  assert.equal(u.uOrofos.value, 2); assert.equal(u.uStathero.value, 12); assert.equal(u.uKat.value, kat.tex);
  assert.equal(id.yliko.polygonOffset, true); assert.equal(id.yliko.polygonOffsetUnits, -4);
  const orofou = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial());
  orofou.userData = { orofos: 'B1' };
  id.yliko.onBeforeRender(null, null, null, null, orofou, null);
  assert.equal(u.uStathero.value, -1); assert.equal(id.yliko.polygonOffset, false);
  id.katastrofi();
});

test('στρώσεις άλλης πηγής (μελέτη): τα αδιαφανή τους γράφουν «ξένο» (όροφος 0) και κρύβουν αυστηρά τις ακμές του IFC', () => {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
  const rec = { meshes: [], group: new THREE.Group(), akmes: { visible: true }, kat: new KatastasiStoixeion(4) };
  const id = A.idAkmon({ FL: new Map([['1', rec]]), SEIRA: ['1'], scene, camera });
  const omada = new THREE.Group();
  const epiplo = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial());
  const zoni = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.35 }));
  const akmiMeletis = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial());
  omada.add(epiplo, zoni, akmiMeletis);
  const afairesi = id.xena(omada);
  id.sxediase(pseytikosRenderer());
  assert.ok(epiplo.layers.isEnabled(A.STROSI_ID), 'αδιαφανές έπιπλο: γράφει');
  assert.ok(!zoni.layers.isEnabled(A.STROSI_ID) && !akmiMeletis.layers.isEnabled(A.STROSI_ID), 'ημιδιάφανη ζώνη, γραμμές: όχι');
  id.yliko.onBeforeRender(null, null, null, null, epiplo, null);
  const u = id.yliko.uniforms;
  assert.equal(u.uOrofos.value, 0); assert.equal(u.uStathero.value, 0);
  assert.ok(u.uKat.value?.isDataTexture, 'χωρίς κατάσταση ορόφου: κανένα κρυφό, όχι null');
  // στη γειτονιά μόνο το έπιπλο (fid 0, όροφος 0), 5 χλστ. μπροστά από τον τοίχο του οποίου η ακμή είναι πίσω του
  const s = senario({ d: 3, theta: rad(40), delta: 0.005, geitonas: () => A.apokodikopoiisi(A.kodikos(0, 0)) });
  assert.ok(!A.akmiOrati({ fid: 0, fid2: -1, orofos: 1 }, s.geitonia, s.vathosOpsis, s.vathosAkmis));
  afairesi();
  assert.ok(!epiplo.layers.isEnabled(A.STROSI_ID), 'μετά την αφαίρεση δεν γράφει πια');
  id.katastrofi();
});

test('φινίρισμα: ο shader δεν το σβήνει ανάλογα με την απόσταση, άρα η επιφάνεια έχει το ίδιο χρώμα από παντού', async () => {
  const Y = await import('../../public/v3/ylika.js'), L = await import('../../public/v3/logiki.js');
  const kodikas = y => { const m = Y.meKatastasi(new THREE.MeshLambertMaterial(L.offsetStrosis(y)), new Y.KatastasiStoixeion(1), { value: new THREE.Color() });
    const sh = { uniforms: {}, vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader }; m.onBeforeCompile(sh); return sh; };
  const f = kodikas('ΔΑΠ_ΠΛΑΚΑΚΙ'), v = kodikas('ΦΕΡ_ΣΚΥΡΟΔΕΜΑ');
  assert.equal(f.fragmentShader, v.fragmentShader); assert.equal(f.vertexShader, v.vertexShader);
  assert.equal(f.fragmentShader.match(/\bdiscard\b/g).length, 1, 'μόνο τα κρυφά στοιχεία');
});
