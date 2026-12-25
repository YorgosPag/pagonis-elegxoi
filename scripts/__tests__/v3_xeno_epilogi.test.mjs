// ΜΕΛ-ΕΠΙΛ-03: μία επιλογή για έπιπλα της μελέτης και στοιχεία IFC. Το έπιπλο μπαίνει ως «ξένο» επιλεγμένο στην επιλογή
// του v3 (epilogi.js): Esc, Εστίαση και Απομόνωση το βλέπουν, το κλικ σε IFC το σβήνει και αντίστροφα, ό,τι είναι πίσω από
// τοίχο δεν πιάνεται. Πραγματικό three, ψεύτικος ctx / καμβάς: χωρίς WebGL, χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const THREE = await import('three');
const { epilogi } = await import('../../public/v3/epilogi.js');
const { skiniApomonosis, apomonoseEpilogis, idiaXena } = await import('../../public/v3/parathyro_apomonosis.js');
const { deseEpilogiStroseon, piastikeApoStroseis } = await import('../../public/v3/epilogi_stroseon.js');
const { OrbitControls } = await import('three/addons/controls/OrbitControls.js');
const { plegmataStoixeiou, titlosStoixeiou } = await import('../../public/v3/meleti3d_selida.js');

function neoCtx() {
  const ak = new AbortController(), gegonota = [];
  const egg = Object.assign(new EventTarget(), { activeElement: null });
  const canvas = Object.assign(new EventTarget(), { ownerDocument: egg, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) });
  const kat = new Map();
  const r = { id: '1', feats: [{ n: 'Τοίχος', gid: 'w1' }, { n: 'Δάπεδο', gid: 'd1' }], group: { visible: true }, meshes: [],
    kat: { get: (id, c) => !!kat.get(`${id}|${c}`), set: (id, c, v) => kat.set(`${id}|${c}`, !!v) } };
  let xtypimata = [];
  const ctx = {
    canvas, signal: ak.signal, r: {}, FL: new Map([['1', r]]), orofos: '1',
    ev: { emit: (t, x) => gegonota.push([t, x]), on: () => () => {} },
    flo: id => ({ id, onoma: `Όροφος ${id}` }), zitaSxediasi() {}, ndc: () => null, aktina: () => xtypimata,
    oratoi: () => ['1'], ploigisi: { estiasi: (...a) => { ctx.estiasi = a; } },
  };
  const e = epilogi(ctx);
  const klikSto = (ids, x = 10, y = 10) => {
    xtypimata = ids.map(id => ({ k: `1#${id}`, orofos: '1', id, simeio: null, apostasi: 3, tzami: id === 9 }));
    for (const t of ['pointerdown', 'pointerup']) canvas.dispatchEvent(Object.assign(new Event(t), { isPrimary: true, button: 0, clientX: x, clientY: y }));
  };
  const deikti = h => { xtypimata = h; };
  return { e, ctx, gegonota, klikSto, deikti, ak };
}

/** Έπιπλο όπως των στρώσεων: κουτί 100 εκ. σε ομάδα με κλίμακα 1/100 (κόσμος σε μ.). */
function epiplo(x = 200) {
  const riza = new THREE.Group();
  const m = new THREE.Mesh(new THREE.BoxGeometry(100, 100, 100), new THREE.MeshLambertMaterial({ color: '#c8b49a' }));
  m.position.set(x, 50, 0); m.userData.i = 7; m.name = 'Τραπέζι'; riza.add(m);
  riza.scale.setScalar(0.01); riza.updateMatrixWorld(true);
  return { riza, m };
}

test('ξένο: μπαίνει στην επιλογή, σβήνει την επιλογή IFC, το συμβόλαιο {orofos, id} μένει ίδιο', () => {
  const { e, gegonota, klikSto } = neoCtx(), { m } = epiplo();
  klikSto([0]);
  assert.deepEqual(e.api.epilegmena(), [{ orofos: '1', id: 0 }]);
  const p = e.api.xeno({ kleidi: 'meleti#7', titlos: 'Τραπέζι', objs: [m] });
  assert.deepEqual(p, { kleidi: 'meleti#7', titlos: 'Τραπέζι', plithos: 1, apo: 'xeno' });
  assert.deepEqual(e.api.epilegmena(), [], 'μία επιλογή: το IFC έφυγε');
  assert.equal(e.trexousa, null);
  assert.deepEqual(e.api.xeno(), p);
  assert.deepEqual(e.api.xena(), [m]);
  const ola = e.api.epilegmena({ xena: true });
  assert.equal(ola.length, 1);
  assert.equal(ola[0].xeno, 'meleti#7');
  assert.deepEqual(ola[0].objs, [m]);
  // πρώτα «epilogi» null (το IFC έφυγε), μετά «xeno» με το έπιπλο: η γραμμή επιλογής δείχνει 1
  const t = gegonota.map(([x]) => x);
  assert.ok(t.lastIndexOf('epilogi') < t.lastIndexOf('xeno'));
  assert.equal(gegonota.filter(([x]) => x === 'epilogi').at(-1)[1], null);
  // άκυρο ξένο (χωρίς Object3D) = κανένα
  assert.equal(e.api.xeno({ kleidi: 'x', objs: [] }), null);
  assert.equal(e.api.xeno(), null);
});

test('κλικ σε IFC σβήνει το ξένο (και τον τονισμό του με το δικό του katharise)· Esc / katharise επίσης', () => {
  const { e, gegonota, klikSto } = neoCtx(), { m } = epiplo();
  let sviseis = 0;
  const x = { kleidi: 'meleti#7', objs: [m], katharise: () => { sviseis++; } };
  e.api.xeno(x);
  klikSto([1]);
  assert.equal(sviseis, 1);
  assert.equal(e.api.xeno(), null);
  assert.deepEqual(e.api.epilegmena(), [{ orofos: '1', id: 1 }]);
  assert.equal(gegonota.filter(([t]) => t === 'xeno').at(-1)[1], null);
  // κλικ στο κενό με ξένο επιλεγμένο: καμία επιλογή
  e.api.xeno(x);
  klikSto([]);
  assert.equal(sviseis, 2);
  assert.equal(e.api.xeno(), null);
  // το Esc του 3D καταλήγει στο api.katharise
  e.api.xeno(x);
  e.api.katharise();
  assert.equal(sviseis, 3);
  assert.equal(e.api.xeno(), null);
  // xeno(null): μόνο το ξένο· η επιλογή IFC μένει
  klikSto([0]);
  e.api.xeno(null);
  assert.deepEqual(e.api.epilegmena(), [{ orofos: '1', id: 0 }]);
  // άλλο ξένο: το προηγούμενο σβήνει, το ίδιο κλειδί όχι
  const y = { ...x, kleidi: 'meleti#8' };
  e.api.xeno(x); e.api.xeno(x);
  assert.equal(sviseis, 3, 'ίδιο κλειδί: ο τονισμός μένει');
  e.api.xeno(y);
  assert.equal(sviseis, 4);
});

test('Εστίαση: το κουτί της επιλογής είναι το κουτί του επίπλου στον κόσμο (με την κλίμακα της ομάδας)', () => {
  const { e, ctx } = neoCtx(), { m } = epiplo(200);
  assert.equal(e.api.kouti(), null);
  assert.equal(e.api.estiasi(), false, 'χωρίς επιλογή: τίποτα');
  e.api.xeno({ kleidi: 'meleti#7', objs: [m] });
  const b = e.api.kouti().map(v => Math.round(v * 1000) / 1000);
  assert.deepEqual(b, [1.5, 0, -0.5, 2.5, 1, 0.5]);
  assert.equal(e.api.estiasi(), true);
  assert.equal(ctx.estiasi[0], 'tora');
});

test('Απομόνωση: η σκηνή δείχνει μόνο το έπιπλο, σε κόσμο, χωρίς να αγγίξει τη γεωμετρία ή το υλικό του', () => {
  const { m } = epiplo(200), geo = m.geometry, yliko = m.material;
  const s = skiniApomonosis(new Map(), [], { xena: [m] });
  assert.equal(s.plithos, 1);
  assert.equal(s.trigona, 12);
  assert.deepEqual(s.kouti.map(v => Math.round(v * 1000) / 1000), [1.5, 0, -0.5, 2.5, 1, 0.5]);
  const meli = s.scene.children.filter(o => o.isMesh);
  assert.equal(meli.length, 1);
  assert.notEqual(meli[0].geometry, geo);
  assert.equal(meli[0].material.color.getHexString(), yliko.color.getHexString(), 'ίδιο χρώμα με το κύριο 3D');
  s.apothesi();
  assert.ok(geo.getAttribute('position'), 'η γεωμετρία του επίπλου μένει');
  assert.equal(m.geometry, geo); assert.equal(m.material, yliko);
});

test('apomonoseEpilogis: με μόνο ξένο ανοίγει το παράθυρο· χωρίς τίποτα το μήνυμα· idiaXena', () => {
  const { m } = epiplo(), kliseis = [], minimata = [];
  const parathyro = () => ({ anoixe: (l, x) => { kliseis.push([l, x]); return 1; }, kleise() {} });
  const minima = { deixe: t => minimata.push(t), krypse() {} };
  assert.equal(apomonoseEpilogis([], { parathyro, minima, xena: [m] }), 1);
  assert.deepEqual(kliseis, [[[], [m]]]);
  assert.equal(apomonoseEpilogis([], { parathyro, minima }), 0);
  assert.equal(minimata.length, 1);
  assert.ok(idiaXena([m], [m]));
  assert.ok(!idiaXena([m], []));
});

/** Ψεύτικος καμβάς με σειρά ακροατών: πρώτα της σύλληψης, μετά οι άλλοι (όπως στο στοιχείο-στόχο του browser). */
function kamvas() {
  const ak = [];
  return {
    ak,
    addEventListener: (t, f, c) => ak.push({ t, f, c: !!c }),
    removeEventListener: (t, f) => { const i = ak.findIndex(x => x.t === t && x.f === f); if (i >= 0) ak.splice(i, 1); },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 200, height: 100 }),
    steile(t, e) {
      let stop = false;
      const ev = { isPrimary: true, button: 0, buttons: 0, pointerType: 'mouse', ...e, stopImmediatePropagation: () => { stop = true; } };
      for (const x of [...ak.filter(a => a.t === t && a.c), ...ak.filter(a => a.t === t && !a.c)]) { if (stop) break; x.f(ev); }
    },
  };
}
function kamera() {
  const c = new THREE.PerspectiveCamera(50, 2, 0.1, 100);
  c.position.set(0, 6, 0.01); c.lookAt(0, 0.5, 0); c.updateMatrixWorld(true);
  return c;
}

test('κλικ σε έπιπλο: δεν φτάνει στο IFC από πίσω (stamata)· πίσω από τοίχο δεν πιάνεται, ούτε στο πέρασμα', () => {
  const { riza } = epiplo(0), camera = kamera(), cv = kamvas(), epilogi = [], ifc = [];
  let empodio = null;
  const des = deseEpilogiStroseon(cv, { pare: () => ({ THREE, camera, riza }), otan: i => epilogi.push(i), empodio: () => empodio, stamata: true });
  cv.addEventListener('pointerup', e => { if (!piastikeApoStroseis(e)) ifc.push('ifc'); });   // όπως η επιλογή του IFC (epilogi.js)
  const klik = () => { cv.steile('pointerdown', { clientX: 100, clientY: 50 }); cv.steile('pointerup', { clientX: 100, clientY: 50 }); };
  empodio = 5.5;   // δάπεδο πίσω από το έπιπλο (η κορυφή του είναι ~5 μ. από την κάμερα)
  klik();
  assert.deepEqual(epilogi, [7]);
  assert.deepEqual(ifc, [], 'το IFC δεν πήρε το κλικ');
  assert.equal(des.epilegmeno(), 7);
  des.katharise();
  empodio = 3;     // τοίχος μπροστά
  klik();
  assert.deepEqual(epilogi, [7], 'πίσω από τοίχο: όχι επιλογή');
  assert.deepEqual(ifc, ['ifc'], 'το κλικ πάει στο IFC (ο τοίχος)');
  cv.steile('pointermove', { clientX: 100, clientY: 50 });
  assert.equal(riza.children[0].material.emissive.getHex(), 0, 'ούτε πέρασμα πίσω από τοίχο');
  des();
});

test('σελίδα μελέτης: τα πλέγματα και ο τίτλος ενός στοιχείου των στρώσεων', () => {
  const { riza, m } = epiplo();
  const per = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)); per.userData = { i: 7, perigramma: true }; riza.add(per);
  assert.deepEqual(plegmataStoixeiou(riza, 7), [m]);
  assert.deepEqual(plegmataStoixeiou(riza, 99), []);
  assert.equal(titlosStoixeiou(riza, 7), 'Τραπέζι');
  assert.equal(titlosStoixeiou(riza, 99), 'Στοιχείο μελέτης 99');
});

test('κλικ σε έπιπλο: το pointerup φτάνει στο πραγματικό OrbitControls· η επόμενη κίνηση της κάμερας με δεξί κλικ δεν χάνεται', () => {
  const { riza } = epiplo(0), camera = kamera(), epilogi = [];
  const cv = Object.assign(new EventTarget(), { style: {}, clientWidth: 200, clientHeight: 100, getRootNode() { return this; },
    setPointerCapture() {}, releasePointerCapture() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 200, height: 100 }) });
  const des = deseEpilogiStroseon(cv, { pare: () => ({ THREE, camera, riza }), otan: i => epilogi.push(i), stamata: true });
  const oc = new OrbitControls(camera, cv);
  oc.target.set(0, 0.5, 0); oc.update();
  const steile = (t, e) => cv.dispatchEvent(Object.assign(new Event(t), { pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: 0, ctrlKey: false, metaKey: false, shiftKey: false, ...e }));
  steile('pointerdown', { clientX: 100, clientY: 50, buttons: 1 });
  steile('pointerup', { clientX: 100, clientY: 50 });
  assert.deepEqual(epilogi, [7], 'το έπιπλο επιλέχθηκε');
  assert.equal(oc._pointers.length, 0, 'το OrbitControls έκλεισε το πάτημα');
  const prin = oc.target.clone();
  steile('pointerdown', { pointerId: 2, button: 2, buttons: 2, clientX: 100, clientY: 50 });
  steile('pointermove', { pointerId: 2, button: -1, buttons: 2, clientX: 140, clientY: 50 });
  assert.ok(oc.target.distanceTo(prin) > 1e-6, 'η πρώτη μετακίνηση με δεξί κλικ κινεί την κάμερα (pan)');
  steile('pointerup', { pointerId: 2, button: 2, clientX: 140, clientY: 50 });
  oc.dispose(); des();
});

test('μόνο η επιλογή του IFC (epilogi.js) αγνοεί το σημαδεμένο κλικ· η επιλογή στρώσεων δεν κόβει το συμβάν', async () => {
  const { readFileSync } = await import('node:fs');
  const ep = readFileSync(new URL('../../public/v3/epilogi.js', import.meta.url), 'utf8');
  const es = readFileSync(new URL('../../public/v3/epilogi_stroseon.js', import.meta.url), 'utf8');
  const up = ep.slice(ep.indexOf("canvas.addEventListener('pointerup'"));
  assert.ok(up.indexOf('if (piastikeApoStroseis(e)) return;') > 0 && up.indexOf('if (piastikeApoStroseis(e)) return;') < up.indexOf('prinKlik ='),
    'ο έλεγχος πριν από την επιλογή του IFC');
  assert.equal(es.includes('stopImmediatePropagation'), false);
});
