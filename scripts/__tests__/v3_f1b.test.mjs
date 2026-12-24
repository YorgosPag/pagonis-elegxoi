// Viewer 3D v3 — Φ1β: poche μόνο όπου κόβει (1), καθαρή καταστροφή (2), GlobalId (3).
// Τα ΙΔΙΑ τα modules του πακέτου στη node (v3_three.mjs). Το WebGL (context, σχεδίαση) ελέγχεται στον browser.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { V3 } from './v3_three.mjs';

const THREE = await import('three');
const { pocheOrato, epipedaKoutiou } = await import('../../public/v3/logiki.js');
const { tomes } = await import('../../public/v3/tomes.js');
const { ploigisi } = await import('../../public/v3/ploigisi.js');
const { epilogi } = await import('../../public/v3/epilogi.js');
const { kyvos } = await import('../../public/v3/kyvos.js');
const { axones } = await import('../../public/v3/axones.js');
const { apodosi } = await import('../../public/v3/apodosi.js');
const { gemisma } = await import('../../public/v3/gemisma.js');
const { kameres, valeAnalogia } = await import('../../public/v3/kamera.js');
const { KatastasiStoixeion } = await import('../../public/v3/ylika.js');

/** Canvas χωρίς browser: μετρά τους ενεργούς ακροατές (removeEventListener ή abort του signal τους βγάζει). */
class Canvas extends EventTarget {
  energoi = 0;
  style = {};
  clientWidth = 800;
  clientHeight = 600;
  ownerDocument = { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => {} }) }) };
  #kleidia = new Map();
  addEventListener(t, f, o) {
    const k = `${t}|${!!(o === true || o?.capture)}`;
    const set = this.#kleidia.get(k) || new Set();
    if (set.has(f) || o?.signal?.aborted) return;
    set.add(f); this.#kleidia.set(k, set); this.energoi++;
    o?.signal?.addEventListener('abort', () => this.removeEventListener(t, f, o), { once: true });
    super.addEventListener(t, f, o);
  }
  removeEventListener(t, f, o) {
    const k = `${t}|${!!(o === true || o?.capture)}`;
    if (this.#kleidia.get(k)?.delete(f)) this.energoi--;
    super.removeEventListener(t, f, o);
  }
  getRootNode() { return this; }
  setPointerCapture() {}
  getBoundingClientRect() { return { left: 0, top: 0, width: this.clientWidth, height: this.clientHeight }; }
}

/** Ένας όροφος με ένα κλειστό στερεό (κουτί ύψους 0..3 + z0), όπως τον φτιάχνει ο πυρήνας. */
function stereo(id, z0) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(10, 3, 10).translate(0, z0 + 1.5, 0), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }));
  o.updateMatrixWorld(true);
  o.geometry.setAttribute('fid', new THREE.BufferAttribute(new Float32Array(24), 1));
  o.userData = { kleisto: true, orofos: id, ids: [0] };
  return { id, group: new THREE.Group(), meshes: [o], feats: [{ bb: [-5, z0, -5, 5, z0 + 3, 5] }], kat: new KatastasiStoixeion(1) };
}

function neoCtx(canvas = new Canvas()) {
  const ak = new AbortController();
  const euretirio = { orofoi: [0, 1, 2].map(i => ({ id: String(i), stathmes: { tomi: i * 3 + 1 }, bbox: [-5, i * 3, -5, 5, i * 3 + 3, 5] })) };
  const kam = kameres(), camera = kam.orthografiki; valeAnalogia(kam, 4 / 3);
  camera.position.set(20, 20, 20); camera.lookAt(0, 0, 0);
  const ctx = {
    THREE, canvas, camera, kameres: kam, xromaEpilogis: { value: new THREE.Color() }, emfanisi: { efarmogi() {}, api: () => 'skiasi' }, scene: new THREE.Scene(), renderer: { clippingPlanes: [], getContext: () => ({}) },
    signal: ak.signal, ev: { emit() {}, on: () => () => {} }, r: {}, idx: euretirio, SEIRA: ['0', '1', '2'],
    flo: id => euretirio.orofoi.find(o => o.id === String(id)),
    FL: new Map(), orofos: '1', leitourgia: 'all',
    proSxediasi: [], metaSxediasi: [], anaFortosi: [],
    zitaSxediasi() {}, ndc: () => new THREE.Vector2(), aktina: () => [],
    oria(ids = ['0', '1', '2']) { const b = new THREE.Box3(); for (const i of ids) { const o = this.flo(i); b.union(new THREE.Box3(new THREE.Vector3(...o.bbox.slice(0, 3)), new THREE.Vector3(...o.bbox.slice(3)))); } return b; },
  };
  ctx.gemisma = gemisma(ctx);
  for (let i = 0; i < 3; i++) { const r = stereo(String(i), i * 3); ctx.gemisma.vale(r); ctx.FL.set(String(i), r); }
  return { ctx, ak };
}
const oratoPoche = ctx => [...ctx.FL.values()].filter(r => r.gemisma.ola > 0).map(r => r.id);

// --- (1) poche μόνο όπου κόβει
test('Φ1β-1 pocheOrato = Plane.intersectsBox: κουτί που κόβεται → ναι· ολόκληρο από τη μία μεριά → όχι', () => {
  const kouti = new THREE.Box3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(2, 3, 2));
  const plH = h => new THREE.Plane(new THREE.Vector3(0, -1, 0), h);
  assert.equal(pocheOrato(kouti, [plH(1)]), true, 'οριζόντια στο +1,00 μέσα στο ύψος');
  assert.equal(pocheOrato(kouti, [plH(5)]), false, 'πάνω από το στερεό');
  assert.equal(pocheOrato(kouti, [plH(-1)]), false, 'κάτω από το στερεό');
  assert.equal(pocheOrato(kouti, []), false, 'χωρίς επίπεδα');
  assert.equal(pocheOrato(null, [plH(1)]), false, 'χωρίς κουτί');
  assert.equal(pocheOrato(kouti, [plH(5), new THREE.Plane(new THREE.Vector3(1, 0, 0), -1)]), true, 'φτάνει ΕΝΑ επίπεδο');
  const plB = epipedaKoutiou([0.5, -1, 0.5], [1.5, 4, 1.5]).map(p => new THREE.Plane(new THREE.Vector3(...p.n), p.c));
  assert.equal(pocheOrato(kouti, plB), true, 'κουτί τομής μέσα στο στερεό');
  const plMakria = epipedaKoutiou([10, 10, 10], [12, 12, 12]).map(p => new THREE.Plane(new THREE.Vector3(...p.n), p.c));
  assert.equal(pocheOrato(kouti, plMakria), false, 'κουτί τομής μακριά: κανένα επίπεδο δεν περνά από το στερεό');
});

test('Φ1β-1 tomes.js: poche μόνο στους ορόφους που τέμνει ενεργό επίπεδο (οριζόντια, κατακόρυφη, κουτί)', tc => {
  // ΤΟΜΗ-DEB-01 (#585): το gemisma.kommena ενημερώνεται πλέον 100 ms μετά (ριπή γεγονότων)· προχωράμε τον πλασματικό
  // χρόνο μετά από κάθε αλλαγή, πριν δούμε το αποτέλεσμα στο oratoPoche.
  tc.mock.timers.enable({ apis: ['setTimeout'] });
  const { ctx } = neoCtx();
  const t = tomes(ctx); ctx.tomes = t;
  ctx.epilogi = { trexousa: null };
  // οριζόντια (ενεργή από προεπιλογή): ύψος τομής ορόφου 1 = 4,00 → κόβει ΜΟΝΟ τον όροφο 1 (3..6)
  t.efarmogi();
  tc.mock.timers.tick(100);
  assert.deepEqual(oratoPoche(ctx), ['1']);
  // με τομή οι όψεις μένουν διπλές: ανάποδα τρίγωνα (καθρεφτισμένα κομμάτια) δεν πετιούνται, κανένα κούφωμα μέσα από τοίχο
  for (const r of ctx.FL.values()) assert.equal(r.meshes[0].material.side, THREE.DoubleSide, `όροφος ${r.id} με τομή`);
  // χωρίς τομή: κανένα poche, και οι δύο όψεις
  t.api.orizontia(false);
  tc.mock.timers.tick(100);
  assert.deepEqual(oratoPoche(ctx), []);
  assert.equal(ctx.FL.get('1').meshes[0].material.side, THREE.DoubleSide);
  // κατακόρυφη στη μέση: περνά από όλους
  t.api.katheti('x'); t.api.thesi(0.5);
  tc.mock.timers.tick(100);
  assert.deepEqual(oratoPoche(ctx), ['0', '1', '2']);
  t.api.katheti('y');
  tc.mock.timers.tick(100);
  assert.deepEqual(oratoPoche(ctx), ['0', '1', '2']);
  t.api.katheti(null);
  // κατακόρυφη μόνη της, σε στερεό που δεν τη φτάνει: μετακινώ τον όροφο 2 έξω από το επίπεδο x = 0
  const k2 = ctx.FL.get('2').gemisma.koutia[0];
  k2.min.x = 1; k2.max.x = 4;
  t.api.orizontia(false); t.api.katheti('x'); t.api.thesi(0.5);
  tc.mock.timers.tick(100);
  assert.deepEqual(oratoPoche(ctx), ['0', '1']);
  t.api.katheti(null);
  k2.min.x = -5; k2.max.x = 5;
  // (η οριζόντια μένει κλειστή: μετρά μόνο το κουτί)
  // κουτί πλατύτερο από τα στερεά, ύψος 1..2: τα 4 κατακόρυφα επίπεδα δεν περνούν από κανένα, τα 2 οριζόντια μόνο από τον 0
  t.api.kouti(true, { min: [-6, 1, -6], max: [6, 2, 6] });
  tc.mock.timers.tick(100);
  assert.deepEqual(oratoPoche(ctx), ['0']);
  // στενό κουτί: τα κατακόρυφα επίπεδά του είναι άπειρα (Plane.intersectsBox) και «τέμνουν» και τους ορόφους 1, 2·
  // όμως αυτοί είναι ολόκληρα πάνω από το πάνω επίπεδο (y ≤ 2) ⇒ δεν φαίνονται καθόλου ⇒ ούτε poche (Φ1γ)
  t.api.kouti(true, { min: [-2, 1, -2], max: [2, 2, 2] });
  tc.mock.timers.tick(100);
  assert.deepEqual(oratoPoche(ctx), ['0']);
  // κουτί που περικλείει ολόκληρο τον όροφο 2 και κόβει τον 1 στο κάτω επίπεδό του
  t.api.kouti(true, { min: [-6, 5, -6], max: [6, 10, 6] });
  tc.mock.timers.tick(100);
  assert.deepEqual(oratoPoche(ctx), ['1']);
  t.api.kouti(false);
  tc.mock.timers.tick(100);
  assert.deepEqual(oratoPoche(ctx), []);
});

// --- Φ1γ: ο γενικός κανόνας — στερεό ολόκληρο στην κομμένη πλευρά ΕΝΟΣ ενεργού επιπέδου δεν φαίνεται ⇒ ούτε poche
test('Φ1γ pocheOrato: στερεό έξω από στενό κουτί → όχι · οριζόντια + κατακόρυφη → μόνο ό,τι κόβεται ΚΑΙ φαίνεται', () => {
  const kouti = new THREE.Box3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(2, 3, 2));
  const pl = (n, c) => new THREE.Plane(new THREE.Vector3(...n), c);
  const plB = (min, max) => epipedaKoutiou(min, max).map(p => pl(p.n, p.c));
  // στενό κουτί τομής ΠΑΝΩ από το στερεό: τα 4 κατακόρυφα επίπεδα το «τέμνουν» (άπειρα), το κάτω το αφήνει όλο απ' έξω
  assert.equal(pocheOrato(kouti, plB([0.5, 5, 0.5], [1.5, 6, 1.5])), false, 'στερεό έξω από στενό κουτί');
  assert.equal(pocheOrato(kouti, plB([0.5, 1, 0.5], [1.5, 2, 1.5])), true, 'στενό κουτί μέσα στο ύψος του στερεού');
  assert.equal(pocheOrato(kouti, plB([-1, 1, 5], [3, 2, 6])), false, 'κουτί δίπλα (κατά z): έξω από το επίπεδο z ≥ 5');
  const plH = pl([0, -1, 0], 1);   // κρατά y ≤ 1: κόβει το στερεό
  assert.equal(pocheOrato(kouti, [plH, pl([1, 0, 0], -1)]), true, 'οριζόντια + κατακόρυφη που κόβουν και οι δύο');
  assert.equal(pocheOrato(kouti, [plH, pl([1, 0, 0], 5)]), true, 'κατακόρυφη που το κρατά ολόκληρο (x ≥ −5)');
  assert.equal(pocheOrato(kouti, [plH, pl([1, 0, 0], -5)]), false, 'κατακόρυφη που το κόβει ολόκληρο (x ≥ 5)');
  assert.equal(pocheOrato(kouti, [pl([0, -1, 0], -5), pl([1, 0, 0], -1)]), false, 'κατακόρυφη κόβει, οριζόντια το κόβει όλο (y ≤ −5)');
});

test('Φ1γ tomes.js: οριζόντια + κατακόρυφη — poche μόνο στους ορόφους που κόβονται ΚΑΙ φαίνονται', tc => {
  // ΤΟΜΗ-DEB-01 (#585): βλ. σχόλιο στο προηγούμενο τεστ για τον πλασματικό χρόνο.
  tc.mock.timers.enable({ apis: ['setTimeout'] });
  const { ctx } = neoCtx();
  const t = tomes(ctx); ctx.tomes = t;
  ctx.epilogi = { trexousa: null };
  const k1 = ctx.FL.get('1').gemisma.koutia[0];
  k1.min.x = 1; k1.max.x = 4;   // όροφος 1 ολόκληρα στο x > 0
  t.efarmogi();                 // οριζόντια του ορόφου 1 (y ≤ 4): κόβει τον 1, κρατά τον 0, αφήνει τον 2 όλο απ' έξω
  tc.mock.timers.tick(100);
  assert.deepEqual(oratoPoche(ctx), ['1']);
  t.api.katheti('x'); t.api.thesi(0.5);   // x ≥ 0: κόβει τους 0 και 2, κρατά ολόκληρο τον 1
  tc.mock.timers.tick(100);
  assert.deepEqual(oratoPoche(ctx), ['0', '1'], 'ο 2 «τέμνεται» από την κατακόρυφη αλλά είναι όλος πάνω από την οριζόντια');
  t.api.anapodi();                        // x ≤ 0: ο 1 ολόκληρος στην κομμένη πλευρά
  tc.mock.timers.tick(100);
  assert.deepEqual(oratoPoche(ctx), ['0']);
});

test('#47 tomes.api.kouti(): κουτί τομής γύρω από ΟΛΗ την επιλογή (+1 μ.)· χωρίς επιλογή γύρω από ό,τι φαίνεται', () => {
  const { ctx } = neoCtx();
  const t = tomes(ctx); ctx.tomes = t;
  ctx.FL.get('1').feats = [{ bb: [0, 3, 0, 1, 4, 1] }, { bb: [2, 3.5, -2, 3, 5, -1] }, {}];
  ctx.FL.get('2').feats = [{ bb: [-4, 6, 3, -3, 7, 4] }];
  ctx.epilogi = { trexousa: { orofos: '1', id: 0 }, api: { epilegmena: () => [{ orofos: '1', id: 0 }, { orofos: '1', id: 1 }, { orofos: '1', id: 2 }, { orofos: '2', id: 0 }] } };
  assert.equal(t.api.kouti(true), true);
  assert.deepEqual(t.api.katastasi().kouti, { min: [-5, 2, -3], max: [4, 8, 5] });
  ctx.epilogi = { trexousa: { orofos: '1', id: 0 } };   // χωρίς api: όπως πριν, μόνο το τρέχον
  t.api.kouti(true);
  assert.deepEqual(t.api.katastasi().kouti, { min: [-1, 2, -1], max: [2, 5, 2] });
  ctx.epilogi = { trexousa: null, api: { epilegmena: () => [] } };
  t.api.kouti(true);
  assert.deepEqual(t.api.katastasi().kouti.min.map(x => Math.round(x * 100) / 100), [-5.05, -0.05, -5.05]);
});

// --- (2) καθαρή καταστροφή
function ergaleia(ctx) {
  ctx.ploigisi = ploigisi(ctx);
  ctx.epilogi = epilogi(ctx);
  ctx.tomes = tomes(ctx);
  ctx.kyvos = kyvos(ctx);
  ctx.axones = axones(ctx);
  ctx.apodosi = apodosi(ctx);
}
function katastrofi(ctx, ak) {   // η ίδια σειρά με την katastrofi() του πυρήνα
  ak.abort();
  ctx.apodosi.katastrofi();
  ctx.ploigisi.katastrofi(); ctx.epilogi.katastrofi(); ctx.tomes.katastrofi(); ctx.kyvos.katastrofi(); ctx.axones.katastrofi();
}

test('Φ1β-2 δημιουργία → καταστροφή ×20 στον ΙΔΙΟ canvas: μετά από κάθε καταστροφή 0 ακροατές, ζωντανός = πάντα ο ίδιος αριθμός', () => {
  const canvas = new Canvas();
  let ana = null;
  for (let i = 0; i < 20; i++) {
    const { ctx, ak } = neoCtx(canvas);
    ergaleia(ctx);
    if (ana == null) ana = canvas.energoi;
    assert.equal(canvas.energoi, ana, `γύρος ${i + 1}: ακροατές όσο ζει ο viewer`);
    katastrofi(ctx, ak);
    assert.equal(canvas.energoi, 0, `γύρος ${i + 1}: έμειναν ακροατές μετά την καταστροφή`);
  }
  assert.ok(ana >= 15, `αναμενόταν να μετρηθούν όλοι οι ακροατές (${ana})`);
  assert.equal(canvas.style.cursor, '', 'ο κύβος επαναφέρει τον δείκτη');
});

test('Φ1β-2 apodosi.katastrofi(): ο χρονοδιακόπτης «σταμάτησε η κίνηση» δεν τρέχει μετά την καταστροφή', async () => {
  const { ctx, ak } = neoCtx();
  ergaleia(ctx);
  let kliseis = 0;
  ctx.megethos = () => { kliseis++; }; ctx.oratotitaEpipedon = () => {};
  ctx.elafry = true;                         // ο χρονοδιακόπτης θα έβγαζε την ελαφριά λειτουργία (→ megethos)
  ctx.apodosi.katagrafi(1000, 1); ctx.apodosi.katagrafi(1016, 1);
  katastrofi(ctx, ak);
  await new Promise(r => setTimeout(r, 400));   // > STOP_MS (300)
  assert.equal(kliseis, 0);
});

test('Φ1β-2 κάθε addEventListener σε canvas στα modules του πακέτου περνά το signal του viewer', async () => {
  const { readFileSync } = await import('node:fs');
  for (const f of ['ploigisi.js', 'epilogi.js', 'tomes.js', 'kyvos.js', 'axones.js', 'gwnia.js', 'pyrinas.js', 'apodosi.js', 'emfanisi.js', 'gemisma.js', 'kamera.js']) {
    const k = readFileSync(join(V3, f), 'utf8');
    const kliseis = [...k.matchAll(/canvas\.addEventListener\(/g)].length;
    const meSima = [...k.matchAll(/canvas\.addEventListener\([\s\S]*?\{[^{}]*\bsignal\b[^{}]*\}\);/g)].length;
    assert.equal(meSima, kliseis, `${f}: ${kliseis - meSima} ακροατές χωρίς signal`);
  }
  const p = readFileSync(join(V3, 'pyrinas.js'), 'utf8');
  for (const s of ['new AbortController()', 'ak.abort()', 'if (!canvas.isConnected) { renderer.forceContextLoss()', 'ctx.apodosi.katastrofi()', 'cancelAnimationFrame(raf)']) assert.ok(p.includes(s), s);
});

// --- (3) GlobalId
test('Φ1β-3 epilogi.api.vres: με GlobalId (gid) ή PGH_ID· κενό → τίποτα', () => {
  const { ctx } = neoCtx();
  ctx.FL.get('1').feats = [{ gid: '1$upML6X1SPwymr9THtbt8', ud: { PGH_ID: 'PGH-212' } }, { gid: '0abc', ud: {} }, { ud: { PGH_ID: 'PGH-9' } }];
  ctx.FL.get('2').feats = [{ gid: '0abc' }];
  const e = epilogi(ctx);
  assert.deepEqual(e.api.vres('1$upML6X1SPwymr9THtbt8'), [{ orofos: '1', id: 0 }]);
  assert.deepEqual(e.api.vres('PGH-212'), [{ orofos: '1', id: 0 }]);
  assert.deepEqual(e.api.vres('0abc'), [{ orofos: '1', id: 1 }, { orofos: '2', id: 0 }]);
  assert.deepEqual(e.api.vres('PGH-9'), [{ orofos: '1', id: 2 }]);
  assert.deepEqual(e.api.vres(''), []);
  assert.deepEqual(e.api.vres(undefined), []);
  // #46: στοιχείο με gid = λίστα GlobalId (ενωμένα κομμάτια) βρίσκεται από οποιοδήποτε GUID του
  ctx.FL.get('2').feats = [{ gid: ['3hUQ', '2WIX'] }];
  assert.deepEqual(e.api.vres('2WIX'), [{ orofos: '2', id: 0 }]);
});
