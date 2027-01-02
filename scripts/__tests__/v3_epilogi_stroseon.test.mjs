// ΜΕΛ-ΕΠΙΛ-02: τα στοιχεία των στρώσεων της μελέτης (έπιπλα, φύλλα, σημεία Η/Μ) στην ΙΔΙΑ επιλογή με του IFC.
// Πραγματικό three και πραγματικά modules του πυρήνα (epilogi.js, oratotita.js), ψεύτικος καμβάς: χωρίς WebGL, χωρίς browser.
// Συνθετική μελέτη. Η αληθινή σελίδα ελέγχεται στο selida_meleti_epilogi.test.mjs.
import './v3_three.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const THREE = await import('three');
const { eggrafiStroseon, OROFOS_STROSEON } = await import('../../public/v3/eggrafi_stroseon.js');
const { perigrafeasMeletis, keimenoDiastaseon } = await import('../../public/v3/stoixeia_meletis.js');
const { epilogi } = await import('../../public/v3/epilogi.js');
const { oratotita } = await import('../../public/v3/oratotita.js');
const { KANALI } = await import('../../public/v3/ylika.js');
const { keimenoPerasmatos } = await import('../../public/v3/logiki.js');
const { skiniApomonosis } = await import('../../public/v3/parathyro_apomonosis.js');
const { seiraMeStroseis, ANOXI_EPAFIS } = await import('../../public/v3/epilogi_stroseon.js');
const { OrbitControls } = await import('three/addons/controls/OrbitControls.js');
const { plaisioMeleti3d } = await import('../../public/v3/meleti3d_selida.js');

const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const D = {
  rooms: [],
  epipla: [
    { kwd: 'Ε1', n: 'ΤΡΑΠΕΖΙ', perigrafh: 'Τραπέζι', p: R(0, 0, 120, 80), y0: 0, y1: 75 },
    { kwd: 'Κ1', n: 'ΚΟΥΖΙΝΑ', perigrafh: 'Ντουλάπι βάσης', p: R(300, 0, 360, 60), y0: 0, y1: 90 },
    { kwd: 'Κ1', n: 'ΚΟΥΖΙΝΑ', perigrafh: 'Ντουλάπι βάσης', p: R(600, 0, 660, 60), y0: 0, y1: 90 },
  ],
  metopes: [
    { kwd: 'Κ1', n: 'ΚΟΥΖΙΝΑ', per: 'φύλλο', t: 'door', l: 'fylla_ntoul', ax: 'y', fc: 60, a0: 300, a1: 360, out: 1, y0: 0, y1: 90 },
    { kwd: 'Κ1', n: 'ΚΟΥΖΙΝΑ', per: 'συρτάρι', t: 'drawer', l: 'syrtaria', ax: 'y', fc: 60, a0: 600, a1: 660, out: 1, pull: 45, y0: 0, y1: 90 },
  ],
};

/** Στρώσεις όπως της σελίδας: εκ., z = −y, κλίμακα 1/100· κάθε κουτί με τις ακμές του αμέσως μετά. */
function stroseis() {
  const riza = new THREE.Group(), m = {};
  const kouti = (onoma, i, l, x0, x1, y0, y1, h0, h1, yliko = new THREE.MeshLambertMaterial({ color: '#c8b49a' }), gon = riza) => {
    const g = new THREE.BoxGeometry(x1 - x0, h1 - h0, y1 - y0), o = new THREE.Mesh(g, yliko);
    o.position.set((x0 + x1) / 2, (h0 + h1) / 2, -(y0 + y1) / 2); o.userData = { l, ...(i == null ? {} : { i }) };
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial()); e.position.copy(o.position); e.userData.l = l;
    gon.add(o, e); m[onoma] = o; m[`${onoma}_akmes`] = e; return o;
  };
  const f = new THREE.Group(), s = new THREE.Group(); riza.add(f, s);
  kouti('fyllo', 20, 'fylla_ntoul', 300.3, 359.7, 60, 62, 0, 90, undefined, f);
  kouti('syrtari', 21, 'syrtaria', 600.3, 659.7, 17, 62, 0.5, 89.5, undefined, s);
  kouti('trapezi', 10, 'epipla_e', 0, 120, 0, 80, 0, 75);
  kouti('ntoulapi', 11, 'exopl_k', 300, 360, 0, 60, 0, 90, new THREE.MeshLambertMaterial({ color: '#e8e2d6', transparent: true, opacity: 0.8 }));
  kouti('ntoulapi2', 12, 'exopl_k', 600, 660, 0, 60, 0, 90);
  kouti('diadromi', null, 'diadromh', 0, 900, 100, 170, 0, 0.6);
  const p = new THREE.Mesh(new THREE.SphereGeometry(4), new THREE.MeshBasicMaterial({ color: '#c62828' }));
  p.position.set(800, 30, -20); p.userData = { i: 30, l: 'prizes' }; riza.add(p); m.priza = p;
  const et = new THREE.Sprite(new THREE.SpriteMaterial()); et.position.set(800, 42, -20); et.scale.set(22, 9, 1); et.userData = { l: 'ypsi3d' }; riza.add(et); m.etiketa = et;
  riza.scale.setScalar(0.01);
  return { riza, m, syrtari: s, fyllo: f };
}
const eggrafi = () => { const s = stroseis(); return { ...s, rec: eggrafiStroseon(s.riza, { perigrapse: perigrafeasMeletis(D) }) }; };
const idTou = (rec, i) => rec.feats.findIndex(f => f.i === i);

/** Ο πυρήνας όσο χρειάζεται η επιλογή: ένας όροφος IFC με έναν τοίχο (id 0) και οι στρώσεις στο ctx.xena. */
function pyrinas(rec) {
  const akroates = {}, gegonota = {}, estiaseis = [];
  const kat = () => { const d = new Map(); return { get: (i, k) => !!d.get(`${i}/${k}`), set: (i, k, t) => d.set(`${i}/${k}`, !!t), ola(k, t) { this.set(0, k, t); }, plithosMe(k) { return +this.get(0, k); }, kryfoXristi(i) { return this.get(i, 0); } }; };
  const toixos = { id: '1', group: { visible: true }, meshes: [], kat: kat(), feats: [{ n: 'ΤΟΙΧΟΣ', ly: 'ΤΟΙΧΟΙ', gid: 'g', ifc: 'IfcWall', bb: [0, 0, -9, 9, 3, -8] }] };
  const canvas = { addEventListener: (t, f) => { (akroates[t] ??= []).push(f); }, ownerDocument: { addEventListener() {} }, getBoundingClientRect: () => ({ left: 0, top: 0, width: 200, height: 100 }) };
  const ctx = {
    canvas, THREE, r: {}, FL: new Map([['1', toixos]]), xena: new Map([[rec.id, rec]]), orofos: '1', oratoi: () => ['1'], SEIRA: ['1'], flo: () => null, anaFortosi: [],
    ev: { on: (t, f) => { (gegonota[t] ??= []).push(f); return () => {}; }, emit: (t, p) => (gegonota[t] || []).forEach(f => f(p)) },
    zitaSxediasi() {}, fortoseOrofo: async o => { if (o !== '1') throw new Error('άγνωστος όροφος'); }, ploigisi: { estiasi: (...x) => estiaseis.push(x) }, ndc: () => null, xtypimata: [], aktina: () => ctx.xtypimata,
  };
  ctx.oratotita = oratotita(ctx); ctx.epilogi = epilogi(ctx);
  const klik = (h, plikra = {}) => { ctx.xtypimata = h; const e = { isPrimary: true, button: 0, clientX: 50 + 20 * (klik.n = (klik.n || 0) + 1), clientY: 50, ...plikra }; for (const t of ['pointerdown', 'pointerup']) akroates[t].forEach(f => f(e)); };
  return { ctx, klik, estiaseis, api: ctx.epilogi.api, toixos };
}
const xt = (rec, id) => ({ orofos: rec.id, id, k: `${rec.id}#${id}`, simeio: new THREE.Vector3() });
const aktina = (rec, apo, pros = [0, -1, 0]) => { const r = new THREE.Raycaster(new THREE.Vector3(...apo), new THREE.Vector3(...pros)); r.camera = new THREE.PerspectiveCamera(); return rec.xtypimata(r); };

test('εγγραφή: κάθε έπιπλο με κωδικό, είδος, διαστάσεις και στρώση· το ίδιο κείμενο υπόδειξης με του IFC', () => {
  const { rec } = eggrafi(), f = rec.feats[idTou(rec, 10)];
  assert.equal(keimenoPerasmatos(f, rec.onoma), 'Ε1 — Τραπέζι · Έπιπλα · 120 × 80 × 75 εκ. · Μελέτη');
  assert.ok(rec.feats.every(x => x.gid === undefined), 'κανένα επινοημένο GlobalId');
  assert.equal(keimenoDiastaseon([0, 0, 9, 9, 0, 40], [[0, 0], [30, 40], [-10, 70], [-40, 30]]), '50 × 50 × 40 εκ.', 'λοξό: οι πλευρές του, όχι το ορθογώνιο γύρω του');
});

test('κοινή γεωμετρία: κάθε έπιπλο κρατά το δικό του fid σε όλες τις κορυφές, και κρύβεται μόνο του', () => {
  const g = new THREE.BoxGeometry(60, 90, 60), yliko = new THREE.MeshLambertMaterial(), riza = new THREE.Group();
  const [a, b] = [40, 41].map((i, n) => { const o = new THREE.Mesh(g, yliko); o.position.x = 100 * n; o.userData = { i, l: 'epipla_e' }; riza.add(o); return o; });
  const rec = eggrafiStroseon(riza), fid = o => [...new Set(o.geometry.getAttribute('fid').array)];
  assert.notEqual(rec.idTou(a), rec.idTou(b));
  for (const o of [a, b]) {
    assert.deepEqual(fid(o), [rec.idTou(o)]);
    assert.equal(o.geometry.getAttribute('fid').count, o.geometry.getAttribute('position').count);
  }
  rec.kat.set(rec.idTou(a), KANALI.kryfo, true);
  assert.deepEqual([a, b].map(o => rec.kat.get(fid(o)[0], KANALI.kryfo)), [true, false]);
});

test('φύλλα και συρτάρια: μέρη του ΔΙΚΟΥ τους επίπλου, και όταν ο κωδικός επαναλαμβάνεται', () => {
  const { rec } = eggrafi(), f = i => rec.feats[idTou(rec, i)];
  assert.equal(f(20).n, 'Κ1 — φύλλο');
  assert.equal(f(20).goneas, f(11).kleidi);
  assert.equal(f(21).goneas, f(12).kleidi);
  assert.notEqual(f(11).kleidi, f(12).kleidi);
});

test('ακμές ανήκουν στο έπιπλό τους· η διαδρομή δεν επιλέγεται, αλλά κρύβεται στην απομόνωση', () => {
  const { rec, m } = eggrafi();
  assert.equal(rec.idTou(m.trapezi_akmes), idTou(rec, 10));
  assert.equal(m.trapezi_akmes.geometry.getAttribute('fid').getX(0), idTou(rec, 10));
  const d = rec.idTou(m.diadromi);
  assert.equal(rec.feats[d].mono, 'orato');
  assert.equal(rec.koutia()[d], null);
  assert.deepEqual(aktina(rec, [4, 5, -1.3]), []);
});

test('ακτίνα: το έπιπλο από κάτω· κρυφό από φίλτρο στρώσης ή από απομόνωση δεν χτυπιέται· η ετικέτα ύψους μετρά ως το σημείο της', () => {
  const { rec, m } = eggrafi(), id = idTou(rec, 10);
  assert.equal(aktina(rec, [0.6, 5, -0.4])[0].id, id);
  m.trapezi.visible = false;
  assert.deepEqual(aktina(rec, [0.6, 5, -0.4]), []);
  assert.equal(rec.koutia()[id], null);
  m.trapezi.visible = true; rec.kat.set(id, KANALI.kryfo, true);
  assert.deepEqual(aktina(rec, [0.6, 5, -0.4]), []);
  const h = aktina(rec, [8, 0.42, 5], [0, 0, -1]);
  assert.equal(h[0].id, idTou(rec, 30)); assert.equal(h[0].etiketa, true);
  rec.kat.set(idTou(rec, 30), KANALI.kryfo, true);
  assert.equal(m.etiketa.layers.isEnabled(0), false, 'η ετικέτα κρύβεται μαζί με το σημείο της');
  rec.kat.ola(KANALI.kryfo, false);
  assert.equal(m.etiketa.layers.isEnabled(0), true);
});

test('κουτί: ακολουθεί το συρτάρι που άνοιξε', () => {
  const { rec, syrtari } = eggrafi(), id = idTou(rec, 21), prin = rec.koutia()[id];
  syrtari.position.z = -45;
  assert.ok(Math.abs(rec.koutia()[id][2] - (prin[2] - 0.45)) < 1e-6);
});

test('επιλογή: κλικ σε έπιπλο → epilegmena(), στο ίδιο κανάλι με το IFC· Ctrl μαζί με τοίχο· καθαρισμός (Escape)', () => {
  const { rec } = eggrafi(), { klik, api, toixos } = pyrinas(rec), id = idTou(rec, 10), T = { orofos: '1', id: 0, k: '1#0', simeio: new THREE.Vector3() };
  klik([xt(rec, id)]);
  assert.deepEqual(api.epilegmena(), [{ orofos: OROFOS_STROSEON, id }]);
  assert.equal(rec.kat.get(id, KANALI.epilogi), true);
  klik([T], { ctrlKey: true });
  assert.deepEqual(api.epilegmena(), [{ orofos: '1', id: 0 }, { orofos: OROFOS_STROSEON, id }], 'τρέχον = το τελευταίο κλικ');
  api.katharise();   // ό,τι κάνει το Escape (pliktra.js)
  assert.deepEqual(api.epilegmena(), []);
  assert.equal(rec.kat.get(id, KANALI.epilogi), false);
  klik([T, xt(rec, id)]);   // ο τοίχος μπροστά
  assert.deepEqual(api.epilegmena(), [{ orofos: '1', id: 0 }]);
  assert.equal(toixos.kat.get(0, KANALI.epilogi), true);
});

test('σύνολο: κλικ στο φύλλο = όλο το ντουλάπι με τρέχον το έπιπλο· ένα επίπεδο μέσα = μόνο το φύλλο· Esc = πάλι όλο', async () => {
  const { rec } = eggrafi(), { klik, api } = pyrinas(rec), f = idTou(rec, 20), k = idTou(rec, 11);
  klik([xt(rec, f)]);
  assert.deepEqual(api.epilegmena().map(x => x.id), [k, f]);
  assert.equal(api.trexousa().stoixeio.i, 11);
  assert.equal(api.meriMesa(OROFOS_STROSEON, f), true);
  assert.deepEqual(api.epilegmena().map(x => x.id), [f]);
  api.meriPliktro('Escape');
  assert.deepEqual(api.epilegmena().map(x => x.id), [k, f]);
  await api.stoixeio(OROFOS_STROSEON, f);
  assert.deepEqual(api.epilegmena().map(x => x.id), [f], 'από έξω: χωρίς φόρτωση ορόφου');
});

test('Μόνο αυτό, Όμοια, Εστίαση, παράθυρο απομόνωσης: και με έπιπλα', () => {
  const { rec } = eggrafi(), { ctx, klik, api, estiaseis, toixos } = pyrinas(rec), id = idTou(rec, 10), kr = i => rec.kat.get(idTou(rec, i), KANALI.kryfo);
  klik([xt(rec, id)]);
  api.monoAuto();
  assert.deepEqual([kr(10), kr(11), kr(21), kr(30), toixos.kat.get(0, KANALI.kryfo)], [false, true, true, true, true]);
  api.deixeOla();
  assert.deepEqual([kr(11), toixos.kat.get(0, KANALI.kryfo)], [false, false]);
  assert.equal(api.estiasi(), true);
  assert.ok(estiaseis[0][2].containsPoint(new THREE.Vector3(0.6, 0.3, -0.4)));
  const s = skiniApomonosis({ get: o => ctx.FL.get(o) ?? ctx.xena.get(o) }, api.epilegmena());
  assert.equal(s.plithos, 1);
  assert.ok(Math.abs(s.kouti[3] - 1.2) < 1e-6 && Math.abs(s.kouti[4] - 0.75) < 1e-6);
  klik([xt(rec, idTou(rec, 11))], { altKey: false });
  assert.equal(api.omoia('ola'), 2, 'τα δύο ίδια ντουλάπια βάσης');
});

test('σελίδα: το τρέχον της κοινής επιλογής δίνει τον δείκτη πληροφορίας (otanEpilogi)· στοιχείο του IFC όχι· deixe(false) κρύβει το πλαίσιο', async () => {
  const ftiaxe = tag => ({ tag, children: [], hidden: false, style: {}, attrs: {}, textContent: '', dataset: {}, append(...x) { this.children.push(...x); }, setAttribute(k, v) { this.attrs[k] = v; } });
  const doc = { createElement: ftiaxe }, goneas = ftiaxe('div'), lista = [], akro = {}, { riza } = stroseis(); let epil = null;
  const v3 = { styl: s => s, tomi: {}, on: (t, f) => { (akro[t] ??= []).push(f); return () => {}; }, stroseis: { vale: (o, e) => { epil = e; return () => {}; } }, eswteriko: { renderer: {} } };
  const p = plaisioMeleti3d(doc, { goneas, kwd: 'X', mnimi: null, meleti: D, plaisio: { x0: 0, y0: 0, ana_metro: 100, stathmi: 0 }, three: async () => THREE,
    stroseis: () => riza, otanEpilogi: i => lista.push(i), perigrafi: i => (i === 10 ? ['Τίτλος σελίδας', []] : null), anoixe: async () => ({ ok: true, v3, xoroiFeats: [], euretirio: {} }) });
  await p.deixe(true);
  for (const e of [{ orofos: OROFOS_STROSEON, id: 4, stoixeio: { i: 7 } }, { orofos: '1', id: 7, stoixeio: { i: 9 } }, null]) akro.epilogi.forEach(f => f(e));
  assert.deepEqual(lista, [7]);
  assert.equal(epil.perigrapse({ i: 10, o: null, l: 'epipla_e', kouti: [0, 0, 120, 80, 1, 76] }).n, 'Τίτλος σελίδας');
  p.deixe(false); assert.equal(goneas.children[0].hidden, true, 'Αναπτύγματα: ο v3 κρύβεται');
  p.deixe(true); assert.equal(goneas.children[0].hidden, false, 'ξανά 3D: χωρίς δεύτερο άνοιγμα');
});

test('σειρά: τοίχος μπροστά κρύβει το έπιπλο, τζάμι μπροστά όχι· επαφή με τοίχο μέσα στην ανοχή· η ετικέτα πρώτη', () => {
  const h = (k, apostasi, x = {}) => ({ k, apostasi, ...x }), seira = (ifc, st) => seiraMeStroseis(ifc, st).map(x => x.k).join();
  const E = h('epiplo', 3), T = h('toixos', 2), D = h('dapedo', 4), G = h('tzami', 1, { tzami: true });
  assert.equal(seira([T, D], [E]), 'toixos,epiplo,dapedo');
  assert.equal(seira([G, D], [E]), 'epiplo,tzami,dapedo', 'μέσα από το τζάμι το κλικ πιάνει το έπιπλο');
  assert.equal(seira([G, T], [E]), 'tzami,toixos,epiplo', 'τζάμι και μετά τοίχος: το έπιπλο μένει πίσω');
  assert.equal(seira([h('toixos', 3 - ANOXI_EPAFIS / 2)], [E]), 'epiplo,toixos', 'έπιπλο που ακουμπά στον τοίχο');
  assert.equal(seira([h('toixos', 3 - ANOXI_EPAFIS * 2)], [E]), 'toixos,epiplo');
  assert.equal(seira([T], [E, h('etiketa', 9, { etiketa: true })]), 'etiketa,toixos,epiplo');
  assert.equal(seira([G, D], []), 'tzami,dapedo', 'χωρίς έπιπλο η σειρά του IFC δεν αλλάζει');
});

test('μία επιλογή: κλικ σε IFC ή στο κενό σβήνει το έπιπλο και αντίστροφα, κάθε φορά με το ίδιο συμβάν «epilogi»', () => {
  const { rec } = eggrafi(), { ctx, klik, api, toixos } = pyrinas(rec), id = idTou(rec, 10), T = { orofos: '1', id: 0, k: '1#0', simeio: new THREE.Vector3() }, plithi = [];
  ctx.ev.on('epilogi', p => plithi.push(p?.plithos ?? 0));
  const epil = () => [rec.kat.get(id, KANALI.epilogi), toixos.kat.get(0, KANALI.epilogi)];
  klik([xt(rec, id)]); assert.deepEqual(epil(), [true, false]);
  klik([T]); assert.deepEqual(epil(), [false, true]);
  klik([xt(rec, id)]); assert.deepEqual(epil(), [true, false]);
  klik([T], { ctrlKey: true }); assert.deepEqual(epil(), [true, true]);
  klik([], { ctrlKey: true }); assert.deepEqual(epil(), [true, true], 'Ctrl στο κενό: τίποτα');
  klik([]); assert.deepEqual(epil(), [false, false]);
  assert.deepEqual(plithi, [1, 1, 1, 2, 0]);
});

test('Απομόνωση: ίδιο χρώμα με το κύριο 3D, χωρίς να αγγίξει τη γεωμετρία ή το υλικό του επίπλου', () => {
  const { rec, m } = eggrafi(), { ctx } = pyrinas(rec), geo = m.trapezi.geometry, yliko = m.trapezi.material;
  const s = skiniApomonosis({ get: o => ctx.FL.get(o) ?? ctx.xena.get(o) }, [{ orofos: OROFOS_STROSEON, id: idTou(rec, 10) }]);
  const meli = s.scene.children.filter(o => o.isMesh);
  assert.equal(meli.length, 1);
  assert.notEqual(meli[0].geometry, geo);
  assert.equal(meli[0].material.color.getHexString(), yliko.color.getHexString());
  s.apothesi();
  assert.ok(geo.getAttribute('position'));
  assert.equal(m.trapezi.geometry, geo); assert.equal(m.trapezi.material, yliko);
});

test('κλικ σε έπιπλο: το pointerup φτάνει στο πραγματικό OrbitControls· η επόμενη μετακίνηση με δεξί σύρσιμο δεν χάνεται', () => {
  const { rec } = eggrafi(), { ctx } = pyrinas(rec), id = idTou(rec, 10);
  const cv = Object.assign(new EventTarget(), { style: {}, clientWidth: 200, clientHeight: 100, ownerDocument: { addEventListener() {} }, getRootNode() { return this; },
    setPointerCapture() {}, releasePointerCapture() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 200, height: 100 }) });
  ctx.canvas = cv; ctx.xtypimata = [xt(rec, id)];
  const { api } = epilogi(ctx), camera = new THREE.PerspectiveCamera(50, 2, 0.1, 100);
  camera.position.set(0, 6, 0.01);
  const oc = new OrbitControls(camera, cv); oc.target.set(0, 0.5, 0); oc.update();
  const steile = (t, e) => cv.dispatchEvent(Object.assign(new Event(t), { pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: 0, ctrlKey: false, metaKey: false, shiftKey: false, clientX: 100, clientY: 50, ...e }));
  steile('pointerdown', { buttons: 1 }); steile('pointerup', {});
  assert.deepEqual(api.epilegmena(), [{ orofos: OROFOS_STROSEON, id }]);
  assert.equal(oc._pointers.length, 0, 'το OrbitControls έκλεισε το πάτημα');
  const prin = oc.target.clone();
  steile('pointerdown', { pointerId: 2, button: 2, buttons: 2 });
  steile('pointermove', { pointerId: 2, button: -1, buttons: 2, clientX: 140 });
  assert.ok(oc.target.distanceTo(prin) > 1e-6, 'η πρώτη μετακίνηση κινεί την κάμερα');
  steile('pointerup', { pointerId: 2, button: 2, clientX: 140 });
  assert.equal(api.epilegmena().length, 1, 'το δεξί σύρσιμο δεν αλλάζει την επιλογή');
  oc.dispose();
});
