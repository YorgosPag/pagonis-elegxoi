// ΤΟΜΗ-ISO-01: τομή επιπέδου με τρίγωνα, βρόχοι, πολύγωνα με τρύπες (tomi_iso.js) και η σύνδεση στο gemisma.js
// (περίγραμμα σε κάθε κομμένο στοιχείο, και στα ανοιχτά· γέμισμα των κλειστών βρόχων τους· χρώμα τομής ή υλικού).
// Η σχεδίαση (WebGL, shaders) ελέγχεται στον browser· εδώ η γεωμετρία και τα αντικείμενα που φτιάχνονται.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const THREE = await import('three');
const iso = await import('../../public/v3/tomi_iso.js');
const { tomiEpipedou, syndeseVroxous, euthygramma, provoli2d, emvado2d, omadesVroxon, einaiOgkos, PLATOS_AKMON, PLATOS_PERIGRAMMATOS } = iso;
const { geometriaGrammon, trigonaVroxon } = await import('../../public/v3/perigramma_tomis.js');
const { gemisma, xromaYlikou } = await import('../../public/v3/gemisma.js');
const { KatastasiStoixeion } = await import('../../public/v3/ylika.js');

/** Θέσεις και δείκτες τριγώνων μιας γεωμετρίας three (χωρίς τις όψεις που λείπουν: xoris = δείκτες ομάδων του BoxGeometry). */
function plegma(geo, xoris = []) {
  const thesi = Array.from(geo.getAttribute('position').array), ix = Array.from(geo.index.array), trigona = [];
  geo.groups.forEach((g, i) => { if (!xoris.includes(i)) trigona.push(...ix.slice(g.start, g.start + g.count)); });
  return { thesi, trigona };
}
const orizontio = y => new THREE.Plane(new THREE.Vector3(0, -1, 0), y);   // κρατά ό,τι είναι κάτω από y
const katakoryfo = x => new THREE.Plane(new THREE.Vector3(-1, 0, 0), x);
const KATO = 3;   // BoxGeometry: +x, −x, +y, −y, +z, −z

test('ΤΟΜΗ-ISO-01 κλειστό κουτί, οριζόντια τομή: ένας κλειστός βρόχος με εμβαδό π × β', () => {
  const { thesi, trigona } = plegma(new THREE.BoxGeometry(4, 3, 2));
  const t = tomiEpipedou(thesi, trigona, orizontio(0.5));
  assert.equal(t.length % 6, 0);
  const v = syndeseVroxous(t);
  assert.equal(v.length, 1);
  assert.ok(v[0].kleistos);
  for (const p of v[0].simeia) assert.ok(Math.abs(p[1] - 0.5) < 1e-6);
  assert.ok(Math.abs(Math.abs(emvado2d(provoli2d(v[0].simeia, { x: 0, y: -1, z: 0 }))) - 8) < 1e-6);
});

test('ΤΟΜΗ-ISO-01 ανοιχτό κουτί (χωρίς κάτω όψη): οριζόντια τομή κλείνει, κατακόρυφη μένει ανοιχτή', () => {
  const { thesi, trigona } = plegma(new THREE.BoxGeometry(4, 3, 2), [KATO]);
  const h = syndeseVroxous(tomiEpipedou(thesi, trigona, orizontio(0)));
  assert.equal(h.length, 1);
  assert.ok(h[0].kleistos, 'οι πλευρικές όψεις κλείνουν τον βρόχο');
  const k = syndeseVroxous(tomiEpipedou(thesi, trigona, katakoryfo(0)));
  assert.equal(k.length, 1);
  assert.equal(k[0].kleistos, false, 'λείπει η κάτω πλευρά: μένει μόνο το περίγραμμα');
  assert.equal(k[0].simeia.length, 4);   // κάτω-πλάι → πάνω-πλάι → πάνω-πλάι → κάτω-πλάι
});

test('ΤΟΜΗ-ISO-01 λεπτή πλάκα (5 cm), κατακόρυφη τομή: κλειστός βρόχος με εμβαδό μήκος × πάχος', () => {
  const { thesi, trigona } = plegma(new THREE.BoxGeometry(6, 0.05, 2));
  const v = syndeseVroxous(tomiEpipedou(thesi, trigona, katakoryfo(1.2)));
  assert.equal(v.length, 1);
  assert.ok(v[0].kleistos);
  assert.ok(Math.abs(Math.abs(emvado2d(provoli2d(v[0].simeia, { x: -1, y: 0, z: 0 }))) - 2 * 0.05) < 1e-6);
});

test('ΤΟΜΗ-ISO-01 επίπεδο πάνω σε όψη: ένας βρόχος, χωρίς διπλά τμήματα', () => {
  const { thesi, trigona } = plegma(new THREE.BoxGeometry(4, 3, 2));
  assert.deepEqual(tomiEpipedou(thesi, trigona, orizontio(1.5)), [], 'όλο στην ορατή πλευρά, ακουμπά μόνο: δεν κόβεται');
  const t = tomiEpipedou(thesi, trigona, new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.5));   // η πάνω όψη, από την κομμένη πλευρά
  const v = syndeseVroxous(t);
  assert.equal(v.length, 1);
  assert.ok(v[0].kleistos);
  assert.equal(v[0].simeia.length, 4);
  // ακμή στο επίπεδο: μόνο τα τρίγωνα της αρνητικής πλευράς τη δίνουν, μία φορά ανά τρίγωνο (2 ανά πλευρά, ίδια)
  assert.ok(Math.abs(Math.abs(emvado2d(provoli2d(v[0].simeia, { x: 0, y: -1, z: 0 }))) - 8) < 1e-6);
});

test('ΤΟΜΗ-ISO-01 σημεία στην ίδια ευθεία φεύγουν· τα άκρα ανοιχτού βρόχου μένουν', () => {
  assert.deepEqual(euthygramma([[0, 0, 0], [1, 0, 0], [2, 0, 0], [2, 1, 0], [0, 1, 0]], true), [[0, 0, 0], [2, 0, 0], [2, 1, 0], [0, 1, 0]]);
  assert.deepEqual(euthygramma([[0, 0, 0], [1, 0, 0], [2, 0, 0]], false), [[0, 0, 0], [2, 0, 0]]);
});

test('ΤΟΜΗ-ISO-01 το επίπεδο δεν αγγίζει το στοιχείο: τίποτα', () => {
  const { thesi, trigona } = plegma(new THREE.BoxGeometry(4, 3, 2));
  assert.deepEqual(tomiEpipedou(thesi, trigona, orizontio(5)), []);
  assert.deepEqual(syndeseVroxous([]), []);
});

test('ΤΟΜΗ-ISO-01 ανάποδα τρίγωνα (καθρεφτισμένο κομμάτι): ο βρόχος κλείνει πάλι', () => {
  const { thesi, trigona } = plegma(new THREE.BoxGeometry(4, 3, 2));
  for (let t = 0; t < trigona.length; t += 6) [trigona[t + 1], trigona[t + 2]] = [trigona[t + 2], trigona[t + 1]];
  const v = syndeseVroxous(tomiEpipedou(thesi, trigona, orizontio(0)));
  assert.equal(v.length, 1);
  assert.ok(v[0].kleistos);
});

test('ΤΟΜΗ-ISO-01 πολύγωνα με τρύπες: τετράγωνο με φωταγωγό, και νησίδα μέσα στον φωταγωγό', () => {
  const tetr = (a, x = 0, y = 0) => [[x - a, y - a], [x + a, y - a], [x + a, y + a], [x - a, y + a]];
  const o = omadesVroxon([tetr(1), tetr(5), tetr(0.5), tetr(1, 20, 0)]);
  const exo = new Map(o.map(x => [x.exo, x.trypes]));
  assert.deepEqual([...exo.keys()].sort(), [1, 2, 3]);
  assert.deepEqual(exo.get(1), [0]);
  assert.deepEqual(exo.get(2), []);
  assert.deepEqual(exo.get(3), []);
});

test('ΤΟΜΗ-ISO-01 γέμισμα κλειστού βρόχου (τρίγωνα), όχι ανοιχτού', () => {
  const { thesi, trigona } = plegma(new THREE.BoxGeometry(4, 3, 2), [KATO]);
  const tr = trigonaVroxon(tomiEpipedou(thesi, trigona, orizontio(0)), new THREE.Vector3(0, -1, 0));
  assert.equal(tr.length, 2 * 9);   // ορθογώνιο = 2 τρίγωνα
  let e = 0;
  for (let i = 0; i < tr.length; i += 9) {
    const a = new THREE.Vector3(...tr.slice(i, i + 3)), b = new THREE.Vector3(...tr.slice(i + 3, i + 6)), c = new THREE.Vector3(...tr.slice(i + 6, i + 9));
    e += b.sub(a).cross(c.sub(a)).length() / 2;
  }
  assert.ok(Math.abs(e - 8) < 1e-6);
  assert.deepEqual(trigonaVroxon(tomiEpipedou(thesi, trigona, katakoryfo(0)), new THREE.Vector3(-1, 0, 0)), []);
});

test('ΤΟΜΗ-ISO-01 πλάτη: περίγραμμα ≥ 2× ακμές (ISO 128-23/-24)· όγκος ή φύλλο', () => {
  assert.ok(PLATOS_PERIGRAMMATOS >= 2 * PLATOS_AKMON);
  assert.equal(einaiOgkos([0, 0, 0, 1, 0.2, 1]), true);
  assert.equal(einaiOgkos([0, 0, 0, 1, 0, 1]), false);
  assert.equal(einaiOgkos({ min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 0.001, z: 1 } }), false);
  assert.equal(einaiOgkos(null), false);
});

test('ΤΟΜΗ-ISO-01 πλατιά γραμμή: 4 σημεία και 2 τρίγωνα ανά τμήμα, με στοιχείο και «ελαφρύ»', () => {
  const geo = geometriaGrammon([{ id: 7, thesi: [0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 1, 0], elafry: true }]);
  assert.equal(geo.getAttribute('a').count, 8);
  assert.equal(geo.index.count, 12);
  assert.deepEqual(Array.from(geo.getAttribute('fid').array), Array(8).fill(7));
  assert.deepEqual(Array.from(geo.getAttribute('el').array), Array(8).fill(1));
  assert.deepEqual(Array.from(geo.getAttribute('pleura').array.slice(0, 4)), [-1, 1, -1, 1]);
  assert.deepEqual(Array.from(geo.getAttribute('akro').array.slice(0, 4)), [0, 0, 1, 1]);
});

// --- σύνδεση στο gemisma.js, με τα ίδια modules του πακέτου (χωρίς WebGL)
function mesh(geo, id, yliko_rgb) {
  const o = new THREE.Mesh(geo, new THREE.MeshLambertMaterial());
  o.userData = { kleisto: true, orofos: '0', ids: [id], vasiko: { userData: { yliko_rgb } } };
  o.geometry.setAttribute('fid', new THREE.BufferAttribute(new Float32Array(geo.getAttribute('position').count).fill(id), 1));
  o.updateMatrixWorld(true);
  return o;
}
function neoGemisma() {
  const kleisto = new THREE.BoxGeometry(4, 3, 4).translate(-5, 1.5, 0);
  const anoixto = new THREE.BoxGeometry(4, 0.2, 4).translate(5, 1.5, 0);
  anoixto.groups.splice(KATO, 1);   // πλάκα εξώστη χωρίς κάτω όψη
  const rec = {
    id: '0', group: new THREE.Group(), meshes: [mesh(kleisto, 0, '#cc0000'), mesh(anoixto, 1, '#00cc00')], kat: new KatastasiStoixeion(2),
    feats: [{ bb: [-7, 0, -2, -3, 3, 2] }, { bb: [3, 1.4, -2, 7, 1.6, 2] }],
  };
  // αφαίρεση της κάτω όψης από τους δείκτες (το simeiaKosmou διαβάζει όλο το index)
  const ix = Array.from(anoixto.index.array);
  anoixto.setIndex([...ix.slice(0, 18), ...ix.slice(24)]);
  const ctx = { r: {}, xromaEpilogis: { value: new THREE.Color('#ff8800') }, camera: new THREE.OrthographicCamera(), emfanisi: { api: () => 'skiasi' } };
  const g = gemisma(ctx);
  g.vale(rec);
  return { g, rec };
}

test('ΤΟΜΗ-ISO-01 gemisma: το ανοιχτό μένει έξω από το stencil, αλλά παίρνει περίγραμμα και γέμισμα, όλα πάνω στο επίπεδο', () => {
  const { g, rec } = neoGemisma();
  assert.ok(rec.gemisma.anoixta.has(1));
  assert.ok(!rec.gemisma.anoixta.has(0));
  g.kommena(rec, [orizontio(1.5)]);
  assert.deepEqual([...rec.gemisma.kommena], [0]);
  assert.deepEqual([...rec.gemisma.kommenaOla].sort(), [0, 1]);
  const [x] = rec.perigramma.ana;
  assert.ok(x.grammes, 'περίγραμμα');
  assert.deepEqual([...new Set(x.grammes.geometry.getAttribute('fid').array)].sort(), [0, 1]);
  assert.ok(x.gemisma, 'γέμισμα του ανοιχτού');
  assert.deepEqual([...new Set(x.gemisma.geometry.getAttribute('fid').array)], [1]);
  const y = x.gemisma.geometry.getAttribute('position');
  for (let i = 0; i < y.count; i++) assert.ok(Math.abs(y.getY(i) - 1.5) < 1e-6, 'ποτέ έξω από το επίπεδο');
  g.kommena(rec, []);
  assert.equal(rec.perigramma.ana.length, 0);
  g.katastrofi();
});

test('ΤΟΜΗ-ISO-01 χρώμα τομής: ενιαίο (προεπιλογή) ή του υλικού, χωρίς χειροποίητο αρχείο (Κ-099)', () => {
  const { g, rec } = neoGemisma();
  assert.equal(xromaYlikou(rec.meshes[0]), '#cc0000');
  assert.equal(xromaYlikou({ userData: {} }), '#999999');
  assert.equal(g.xromaTomis(), 'poche');
  g.kommena(rec, [orizontio(1.5)]);
  assert.deepEqual(rec.gemisma.xromataKommenon, []);
  const ola = rec.gemisma.ola;
  assert.equal(g.xromaTomis('yliko'), 'yliko');
  assert.deepEqual(rec.gemisma.xromataKommenon.map(x => x.hex), ['#cc0000']);
  assert.equal(rec.gemisma.ola, ola, 'ίδια τρίγωνα, άλλη σειρά');
  const c = new THREE.Color('#00cc00'), xr = rec.gemisma.geo.getAttribute('xr');
  const i = Array.from(rec.gemisma.geo.getAttribute('fid').array).indexOf(1);
  assert.ok(Math.abs(xr.getX(i) - c.r) < 1e-6 && Math.abs(xr.getY(i) - c.g) < 1e-6);
  assert.equal(g.xromaTomis('kati'), 'poche');
  g.katastrofi();
});
