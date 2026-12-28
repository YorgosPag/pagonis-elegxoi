// ADR-0029: σύνδεσμος προς το 3D με θέση μέσα στο στοιχείο, και τομή που κάνει στην άκρη για να φανεί ό,τι ζητήθηκε.
// Τα ίδια τα modules στη node (v3_three.mjs), χωρίς WebGL· το hash στην αληθινή σελίδα ελέγχεται στο selida_stoxos3d.test.mjs.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';
import { diavaseThesi3d, meThesi3d, seAxones3d, thesiTouHash } from '../../public/v3/thesi_syndesmou.js';
import { Gegonota } from '../../public/v3/gegonota.js';

const THREE = await import('three');
const { tomes, PROEPILOGES_TOMON } = await import('../../public/v3/tomes.js');
const { stoxos3d, PROEPILOGES_STOXOU } = await import('../../public/v3/stoxos3d.js');
const { kameres, valeAnalogia } = await import('../../public/v3/kamera.js');

class Canvas extends EventTarget {
  style = {}; clientWidth = 800; clientHeight = 600;
  ownerDocument = { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => {} }) }) };
  getRootNode() { return this; }
  getBoundingClientRect() { return { left: 0, top: 0, width: 800, height: 600 }; }
}
const box = b => new THREE.Box3(new THREE.Vector3(...b.slice(0, 3)), new THREE.Vector3(...b.slice(3)));
const kontaSe = (a, b, ti) => assert.ok(a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < 1e-6), `${ti ?? ''} ${a} ≠ ${b}`);

/** Δύο όροφοι 10 × 3 × 10 μ. (άξονες 3D: x −5..5, z −10..0), και μια επιλογή με δοσμένο κουτί. */
function neo(epilogi = null, parametroi = {}) {
  const orofoi = [0, 1].map(i => ({ id: String(i + 1), stathmes: { L: i * 3, tomi: i * 3 + 1 }, bbox: [-5, i * 3, -10, 5, i * 3 + 3, 0] }));
  const kam = kameres(), camera = kam.orthografiki; valeAnalogia(kam, 4 / 3);
  camera.position.set(20, 20, 20); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
  const ev = new Gegonota(), estiaseis = [];
  const ctx = {
    THREE, parametroi, canvas: new Canvas(), camera, kameres: kam, scene: new THREE.Scene(), renderer: { clippingPlanes: [] }, signal: new AbortController().signal, ev, SEIRA: ['1', '2'],
    flo: id => orofoi.find(o => o.id === String(id)), FL: new Map(), orofos: '1', leitourgia: 'all',
    metaSxediasi: [], anaFortosi: [], zitaSxediasi() {}, ndc: () => new THREE.Vector2(), aktina: () => [], gemisma: { kommena() {} },
    oratoi: () => ['1', '2'], oria: () => box([-5, 0, -10, 5, 6, 0]), xromata: () => ({ melani: '#111111', fonto: '#ffffff' }),
    ploigisi: { estiasi: (apo, omala, b) => estiaseis.push([...b.min.toArray(), ...b.max.toArray()]) },
    epilogi: { api: { kouti: () => epilogi, estiasi: () => estiaseis.push('epilogi') } },
  };
  ctx.tomes = tomes(ctx);
  ctx.stoxos = stoxos3d(ctx);
  const t = ctx.tomes.api;
  const vale = o => { t.orise({ orizontia: false, ypsos: null, katheti: null, metra: null, anapodi: false, anapodiOrizontias: false, kouti: null, ...o }); return JSON.stringify(t.katastasi()); };
  /** Φαίνεται ολόκληρο; Όλες οι γωνίες στη σωστή πλευρά κάθε επιπέδου που πάει στην κάρτα γραφικών. */
  const fainetai = b => ctx.renderer.clippingPlanes.every(p => [0, 3].every(x => [1, 4].every(y => [2, 5].every(z => p.distanceToPoint(new THREE.Vector3(b[x], b[y], b[z])) >= -1e-6))));
  return { ctx, t, ev, estiaseis, vale, fainetai, s: ctx.stoxos.api, tora: () => JSON.stringify(t.katastasi()) };
}

test('θέση: σημείο ή κουτί, κενά ή κόμματα, ανάποδες γωνίες· ό,τι άλλο δεν είναι θέση', () => {
  assert.deepEqual(diavaseThesi3d(' 1.5 -2 3 '), [1.5, -2, 3, 1.5, -2, 3]);
  assert.deepEqual(diavaseThesi3d('4,5,6, 1, 7,.5'), [1, 5, 0.5, 4, 7, 6]);
  for (const k of [null, undefined, 7, '', '1 2', '1 2 3 4', '1 2 x', '1 2 1e3', '1 2 NaN', '1 2 Infinity', '1,,2,3', '1 2 99999999', '1,5 2,0 3,0 4']) assert.equal(diavaseThesi3d(k), null, String(k));
});

test('θέση στον σύνδεσμο: πηγαίνει και ξαναδιαβάζεται· χωρίς θέση ο σύνδεσμος δεν αλλάζει', () => {
  const href = '/?ergo=dokimi&provoli=3d#stoixeio=x', t = diavaseThesi3d('1.23456 -0.0001 3 4 5 6');
  assert.equal(meThesi3d(href, null), href);
  assert.equal(meThesi3d(null, t), null);
  assert.equal(meThesi3d(href, t), `${href}&kouti=1.235,0,3,4,5,6`);
  assert.deepEqual(thesiTouHash(new URL(meThesi3d(href, t), 'https://paradeigma.example').hash), [1.235, 0, 3, 4, 5, 6]);
  for (const h of [null, undefined, '', '#stoixeio=x', '#kouti=1,2']) assert.equal(thesiTouHash(h), null);
  assert.deepEqual(seAxones3d([1, 2, 3, 4, 5, 6]), [1, 3, -5, 4, 6, -2], 'Z του IFC προς τα πάνω γίνεται Y, και το y του IFC γίνεται −z');
});

const B = [1, 2, -4, 2, 2.5, -3];
const TOMES = {
  'οριζόντια, μένει το κάτω': { orizontia: true, ypsos: 1 },
  'οριζόντια, μένει το πάνω': { orizontia: true, ypsos: 2.8, anapodiOrizontias: true },
  'κατακόρυφη x': { katheti: 'x', metra: 1.5 },
  'κατακόρυφη x ανάποδα': { katheti: 'x', metra: 1.5, anapodi: true },
  'κατακόρυφη y': { katheti: 'y', metra: 3.5 },
  'κατακόρυφη y ανάποδα': { katheti: 'y', metra: 3.5, anapodi: true },
  'κουτί': { kouti: { min: [1.5, 0, -9], max: [4, 2.2, -3.5] } },
  'όλες μαζί': { orizontia: true, ypsos: 1, katheti: 'x', metra: 3, kouti: { min: [-4, 0, -9], max: [0, 1, -5] } },
};
for (const [onoma, o] of Object.entries(TOMES)) {
  test(`τομή που κόβει το στοιχείο (${onoma}): κάνει στην άκρη με το περιθώριο και γυρίζει ακριβώς όπου ήταν`, () => {
    const { t, vale, fainetai, tora } = neo(), prin = vale(o);
    assert.equal(fainetai(B), false, 'το σενάριο κόβει');
    assert.equal(t.deixe(box(B)), true);
    assert.equal(fainetai(B), true);
    assert.equal(t.epistrofi(), true);
    assert.equal(tora(), prin);
    assert.equal(t.epistrofi(), false, 'μία φορά');
  });
}

test('μετακίνηση όσο χρειάζεται: το περιθώριο είναι παράμετρος, και τομή που δεν κόβει δεν κουνιέται', () => {
  const a = neo(); a.vale({ orizontia: true, ypsos: 1 });
  a.t.deixe(box(B));
  assert.ok(Math.abs(a.t.katastasi().ypsos.sxetiko - (2.5 + PROEPILOGES_TOMON.perithorioDeixe)) < 1e-9);
  const b = neo(null, { perithorioDeixe: 0.4 }); b.vale({ orizontia: true, ypsos: 1 });
  b.t.deixe(box(B));
  assert.ok(Math.abs(b.t.katastasi().ypsos.sxetiko - 2.9) < 1e-9);
  const c = neo(), prin = c.vale({ orizontia: true, ypsos: 2.7, katheti: 'x', metra: 0.5 });
  assert.equal(c.t.deixe(box(B)), false);
  assert.equal(c.tora(), prin);
  assert.equal(c.t.deixe(new THREE.Box3()), false, 'κενό κουτί');
});

test('τομή που δεν φτάνει ως το στοιχείο μέσα στα όριά της κλείνει, και ξανανοίγει', () => {
  const { t, vale, fainetai, tora } = neo(), prin = vale({ orizontia: true, ypsos: 1 }), psila = [0, 4, -4, 1, 6.5, -3];   // πιο ψηλά από κάθε θέση της τομής
  t.deixe(box(psila));
  assert.equal(fainetai(psila), true);
  assert.equal(t.katastasi().orizontia, false);
  t.epistrofi();
  assert.equal(tora(), prin);
});

test('ό,τι άλλαξε στο μεταξύ ο χρήστης μένει· το άλλο επίπεδο γυρίζει', () => {
  const { t, vale } = neo(); vale({ orizontia: true, ypsos: 1, katheti: 'x', metra: 3 });
  t.deixe(box(B));
  assert.equal(t.ypsos(2.9).ok, true);
  t.epistrofi();
  const k = t.katastasi();
  assert.ok(Math.abs(k.ypsos.sxetiko - 2.9) < 1e-9, 'η οριζόντια είναι του χρήστη');
  assert.ok(Math.abs(k.metra.timi - 3) < 1e-9, 'η κατακόρυφη γύρισε');
});

test('δεύτερος στόχος πριν κλείσει ο πρώτος: επιστροφή στη θέση του χρήστη, όχι του πρώτου στόχου', () => {
  const { t, vale, tora } = neo(), prin = vale({ orizontia: true, ypsos: 1 });
  t.deixe(box(B)); t.deixe(box([0, 1, -4, 1, 1.5, -3]));
  t.epistrofi();
  assert.equal(tora(), prin);
});

const SKELOS = [0, 0, -4, 4, 2.8, -3];
test('στόχος με θέση: η κάμερα πάει στο σκαλί, αυτό σημαδεύεται, και η τομή αφήνει ολόκληρο το σκέλος', () => {
  const { s, vale, fainetai, estiaseis, ev, tora } = neo(SKELOS), prin = vale({ orizontia: true, ypsos: 1 });
  assert.deepEqual(s.syndesmos('#stoixeio=x&kouti=1,3,1,1.3,4,1.2'), { simadi: true, ektos: false });
  kontaSe(s.simadi, [1, 1, -4, 1.3, 1.2, -3]);
  const p = PROEPILOGES_STOXOU.perithorioStoxou;
  kontaSe(estiaseis[0], [1 - p, 1 - p, -4 - p, 1.3 + p, 1.2 + p, -3 + p]);
  assert.equal(fainetai(SKELOS), true);
  ev.emit('oratotita', { mono: {} });
  assert.ok(s.simadi, 'όσο μένει απομονωμένο');
  ev.emit('oratotita', { mono: null });
  assert.equal(s.simadi, null);
  assert.equal(tora(), prin);
});

test('σημείο γίνεται μικρό κουτί· το σημάδι σβήνει και όταν φύγει η επιλογή, όχι όταν γίνει νέα', () => {
  const { s, ev } = neo(SKELOS), m = PROEPILOGES_STOXOU.misoSimeiou;
  s.deixe([1, 3.5, 1, 1, 3.5, 1]);
  kontaSe(s.simadi, [1 - m, 1 - m, -3.5 - m, 1 + m, 1 + m, -3.5 + m]);
  ev.emit('epilogi', { id: 1 });
  assert.ok(s.simadi);
  ev.emit('epilogi', null);
  assert.equal(s.simadi, null);
});

test('ιδιοκτησία χωρίς επιλογή: η τομή κάνει στην άκρη, και μόνο το «Δείξε όλα» τη γυρίζει', () => {
  const { s, vale, fainetai, estiaseis, ev, tora } = neo(), prin = vale({ orizontia: true, ypsos: 1, katheti: 'x', metra: 1 });
  s.deixeKouti(SKELOS);
  assert.equal(fainetai(SKELOS), true);
  assert.equal(estiaseis.length, 1);
  assert.equal(s.simadi, null);
  ev.emit('epilogi', null);
  assert.equal(fainetai(SKELOS), true, 'κλικ στο κενό: η απομόνωση μένει, άρα και η τομή');
  ev.emit('oratotita', { mono: null });
  assert.equal(tora(), prin);
  s.deixeKouti(SKELOS, { simadi: true });
  kontaSe(s.simadi, SKELOS);
});

test('χωρίς θέση, ή με θέση μακριά από το στοιχείο: όπως πριν, εστίαση σε όλο το στοιχείο και κανένα σημάδι', () => {
  const { s, estiaseis } = neo(SKELOS);
  assert.deepEqual(s.syndesmos('#stoixeio=x'), { simadi: false, ektos: false });
  assert.deepEqual(s.deixe([50, 50, 0, 51, 51, 1]), { simadi: false, ektos: true });
  assert.deepEqual(estiaseis, ['epilogi', 'epilogi']);
  assert.equal(s.simadi, null);
  assert.equal(neo(null).s.deixe(), null, 'χωρίς επιλογή');
});

test('το σημάδι ζωγραφίζεται χωρίς τα επίπεδα της τομής, και τα αφήνει όπως τα βρήκε', () => {
  const { ctx, s, vale } = neo(SKELOS); vale({ orizontia: true, ypsos: 1 });
  let telefteo = null;
  const klisi = [], epipeda = [1], rr = { clippingPlanes: epipeda, autoClear: true, render(skini) { klisi.push([this.clippingPlanes.length, this.autoClear, skini.children.length]); telefteo = skini; } };
  const sxediase = () => { klisi.length = 0; for (const f of ctx.metaSxediasi) f(rr); return klisi.filter(k => k[2] === 3); };
  assert.equal(sxediase().length, 0, 'χωρίς στόχο δεν κοστίζει τίποτα');
  s.deixe([1, 3, 1, 1.3, 4, 1.2]);
  assert.deepEqual(sxediase(), [[0, false, 3]]);   // γέμισμα, φωτοστέφανο, γραμμή
  const [gemisma, , grammi] = telefteo.children;
  for (const o of [gemisma, grammi]) { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; kontaSe([...b.min.toArray(), ...b.max.toArray()].map(v => +v.toFixed(5)), s.simadi); }
  assert.deepEqual([gemisma.geometry.index.count, grammi.geometry.index.count], [36, 12 * 36], 'ένα κουτί, και μία ράβδος για κάθε ακμή του');
  assert.ok(grammi.material.uniforms.paxos.value > 0);
  assert.equal(rr.clippingPlanes, epipeda);
  assert.equal(rr.autoClear, true);
});
