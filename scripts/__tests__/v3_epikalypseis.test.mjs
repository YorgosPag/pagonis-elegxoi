// ΕΠΙΚ-ΜΕΛ-02: ετικέτες χωρίς επικάλυψη, μοναδικά στοιχεία στο hover, γραμμή επιλογής κάτω από την προειδοποίηση.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  apofygiEtiketon3d, apofygiGrammis, epikalyptontai, gidTou, kleidi, monadikaXtypimata, topothetisiEtiketon,
} from '../../public/v3/epikalypseis.js';

const kanena = (apot, et) => {
  const r = et.filter(e => apot.get(e.id).orati).map(e => { const p = apot.get(e.id); return { x: p.x - e.w / 2, y: p.y - e.h / 2, w: e.w, h: e.h }; });
  for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) assert.equal(epikalyptontai(r[i], r[j]), false, `${i}↔${j}`);
};

test('ορθογώνια: επικάλυψη, όχι όταν ακουμπούν', () => {
  assert.equal(epikalyptontai({ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: 5, w: 10, h: 10 }), true);
  assert.equal(epikalyptontai({ x: 0, y: 0, w: 10, h: 10 }, { x: 10, y: 0, w: 10, h: 10 }), false, 'ακουμπούν');
  assert.equal(epikalyptontai({ x: 0, y: 0, w: 10, h: 10 }, { x: 11, y: 0, w: 10, h: 10 }, 2), true, 'με περιθώριο');
});

test('ετικέτες: «1,10» πάνω στο «0,55» ⇒ η μικρότερη μετακινείται· καμία επικάλυψη στο τέλος', () => {
  const et = [
    { id: '0,55', x: 100, y: 100, w: 30, h: 14, simasia: 0.55 },
    { id: '1,10', x: 104, y: 102, w: 30, h: 14, simasia: 1.10 },
  ];
  const a = topothetisiEtiketon(et);
  assert.deepEqual(a.get('1,10'), { x: 104, y: 102, orati: true }, 'η πιο σημαντική μένει στη θέση της');
  assert.equal(a.get('0,55').orati, true);
  assert.notDeepEqual([a.get('0,55').x, a.get('0,55').y], [100, 100], 'μετακινήθηκε');
  kanena(a, et);
});

test('ετικέτες: στοίβα στο ίδιο σημείο (0,30 · 0,15 · 0,55 · …) ⇒ όσες δεν χωρούν κρύβονται, οι πιο σημαντικές μένουν', () => {
  const et = Array.from({ length: 9 }, (_, i) => ({ id: `e${i}`, x: 50, y: 50, w: 30, h: 14, simasia: i }));
  const a = topothetisiEtiketon(et);
  const orates = et.filter(e => a.get(e.id).orati).map(e => e.id);
  assert.equal(orates.length, 5, 'κέντρο + 4 θέσεις γύρω');
  assert.deepEqual(orates.sort(), ['e4', 'e5', 'e6', 'e7', 'e8']);
  kanena(a, et);
  assert.deepEqual(topothetisiEtiketon(et), a, 'ντετερμινιστικό');
});

test('ετικέτες: όρια οθόνης — καμία θέση έξω από το πλαίσιο', () => {
  const et = [{ id: 'a', x: 15, y: 7, w: 30, h: 14 }, { id: 'b', x: 15, y: 7, w: 30, h: 14 }];
  const a = topothetisiEtiketon(et, { oria: { x: 0, y: 0, w: 200, h: 100 } });
  assert.equal(a.get('a').orati, true);
  assert.equal(a.get('b').orati, true);
  assert.ok(a.get('b').y > 7 || a.get('b').x > 15, 'κάτω ή δεξιά, όχι πάνω / αριστερά έξω από την οθόνη');
});

test('hover: 40 χτυπήματα από 3 στοιχεία ⇒ 3 μοναδικά, με διάγνωση των αντιγράφων', () => {
  const xt = [];
  for (let i = 0; i < 38; i++) xt.push({ apostasi: i, f: { gid: 'ETICS_EPS_10_1.26' } });
  xt.push({ apostasi: 39, f: { gid: 'W2' } }, { apostasi: 40, f: { id: 'xoris-gid' } });
  const { monadika, diplotypa } = monadikaXtypimata(xt, h => h.f);
  assert.deepEqual(monadika.map(h => h.apostasi), [0, 39, 40], 'κρατά το πλησιέστερο');
  assert.deepEqual([...diplotypa], [['ETICS_EPS_10_1.26', 38]]);
  assert.equal(kleidi({ GlobalId: 'X', id: 3 }), 'X');
  assert.equal(kleidi({ gid: ['', 'G1', 'G2'], id: 3 }), 'G1', 'gid λίστα');
  assert.equal(gidTou({ gid: '' }), null);
});

// three.js ψεύτικο: ορθογραφική προβολή x, y / 100 → NDC, κάμερα στο (0, 0, 100) χωρίς περιστροφή
class V { constructor(x = 0, y = 0, z = 0) { Object.assign(this, { x, y, z }); }
  copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; } clone() { return new V(this.x, this.y, this.z); }
  addScaledVector(v, k) { this.x += v.x * k; this.y += v.y * k; this.z += v.z * k; return this; }
  applyQuaternion() { return this; } project() { this.x /= 100; this.y /= 100; this.z = 0; return this; }
  distanceTo(v) { return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z); } }
const THREE = { Vector3: V };
const sprite = (x, y, z, l = 'ypsi3d') => ({ isSprite: true, visible: true, parent: null, userData: { l }, material: { opacity: 1 },
  getWorldPosition: v => v.copy(new V(x, y, z)), getWorldScale: v => v.copy(new V(22, 9, 1)) });
const riza = paidia => { const r = { visible: true, parent: null, traverse(f) { f(r); paidia.forEach(f); } }; paidia.forEach(p => { p.parent ??= r; }); return r; };
const camera = { quaternion: {}, getWorldPosition: v => v.copy(new V(0, 0, 100)) };

test('3D: δύο ετικέτες στο ίδιο σημείο ⇒ η πιο κοντινή μένει, η άλλη opacity 0· το visible δεν αλλάζει', () => {
  const kontini = sprite(0, 0, 50), makrini = sprite(2, 1, 0), mono = sprite(60, 60, 0), alli = sprite(0, 0, 50, 'allo');
  const r = riza([makrini, kontini, mono, alli]);
  assert.deepEqual(apofygiEtiketon3d({ THREE, camera, riza: r, platos: 1000, ypsos: 1000 }), { synolo: 3, krymmenes: 1 });
  assert.equal(kontini.material.opacity, 1);
  assert.equal(makrini.material.opacity, 0);
  assert.equal(mono.material.opacity, 1);
  assert.equal(makrini.visible, true, 'τη στρώση την ορίζει η σελίδα');
  // η κάμερα «απομακρύνθηκε»: χωριστές θέσεις ⇒ ξαναφαίνεται
  makrini.getWorldPosition = v => v.copy(new V(-60, -60, 0));
  apofygiEtiketon3d({ THREE, camera, riza: r, platos: 1000, ypsos: 1000 });
  assert.equal(makrini.material.opacity, 1);
});

test('3D: κρυμμένη στρώση (ή γονέας) δεν μετρά· χωρίς κάμερα τίποτα', () => {
  const a = sprite(0, 0, 50), b = sprite(0, 0, 0); b.visible = false;
  const r = riza([a, b]);
  assert.deepEqual(apofygiEtiketon3d({ THREE, camera, riza: r, platos: 1000, ypsos: 1000 }), { synolo: 1, krymmenes: 0 });
  r.visible = false;
  assert.equal(apofygiEtiketon3d({ THREE, camera, riza: r, platos: 1000, ypsos: 1000 }).synolo, 0);
  assert.equal(apofygiEtiketon3d({ THREE, camera: null, riza: r, platos: 1000, ypsos: 1000 }).synolo, 0);
});

test('γραμμή επιλογής: κατεβαίνει κάτω από την κίτρινη προειδοποίηση (2 γραμμές), ποτέ πάνω από 48 px', () => {
  const g = { style: {} }, goneas = { querySelector: q => (q === '.v3-grammi-epilogis' ? g : null) };
  assert.equal(apofygiGrammis(goneas, { hidden: false, offsetTop: 12, offsetHeight: 54 }), 74);
  assert.equal(g.style.top, '74px');
  assert.equal(apofygiGrammis(goneas, { hidden: false, offsetTop: 12, offsetHeight: 20 }), 48);
  assert.equal(apofygiGrammis(goneas, { hidden: true, offsetTop: 12, offsetHeight: 80 }), 48);
  assert.equal(apofygiGrammis({ querySelector: () => null }, null), null);
});

test('σελίδα: deseApofygiEtiketon τρέχει μετά την κίνηση της κάμερας και ζητά καρέ· η αποσύνδεση σταματά τα πάντα', async () => {
  const { deseApofygiEtiketon, ETIKETES_MS } = await import('../../public/v3/meleti3d_selida.js');
  const akr = new Map(), goneas = { addEventListener: (t, f, { signal }) => { akr.set(t, f); signal.addEventListener('abort', () => akr.delete(t)); } };
  const cv = { parentElement: goneas, ownerDocument: {}, getBoundingClientRect: () => ({ width: 1000, height: 1000 }) };
  const kontini = sprite(0, 0, 50), makrini = sprite(2, 1, 0);
  let kinisi = null, kare = 0;
  const v3 = { eswteriko: { camera }, sxediase: () => { kare++; }, on: (t, f) => { kinisi = f; return () => { kinisi = null; }; } };
  const xe = deseApofygiEtiketon(cv, THREE, riza([kontini, makrini]), v3);
  const perimene = () => new Promise(r => setTimeout(r, ETIKETES_MS + 30));
  await perimene();
  assert.equal(makrini.material.opacity, 0, 'αρχική εκτέλεση');
  assert.equal(kare, 1);
  assert.deepEqual([...akr.keys()].sort(), ['keyup', 'pointerup', 'wheel']);
  makrini.material.opacity = 1; kinisi(false); await perimene();
  assert.equal(makrini.material.opacity, 0, 'τέλος περιστροφής');
  xe();
  assert.equal(akr.size, 0); assert.equal(kinisi, null);
});

test('μήνυμα πάνω αριστερά: δίπλα στα κουμπιά όσο χωρά, αλλιώς κάτω τους· η γραμμή κάτω από όλα', async () => {
  const { thesiMinimatos } = await import('../../public/v3/epikalypseis.js');
  assert.deepEqual(thesiMinimatos({ koumpia: 440, kato: 86 }), { dipla: true, top: 12, platos: 420 });
  assert.deepEqual(thesiMinimatos({ koumpia: 200, kato: 86 }), { dipla: false, top: 94, platos: null });
  assert.equal(thesiMinimatos({ koumpia: 240, kato: 86 }).dipla, true, 'ακριβώς στο ελάχιστο πλάτος');
  const g = { style: {} }, goneas = { querySelector: () => g };
  assert.equal(apofygiGrammis(goneas, [{ offsetTop: 12, offsetHeight: 20 }, { offsetTop: 12, offsetHeight: 74 }]), 94, 'σύντομο μήνυμα: κάτω από τα κουμπιά');
});

test('KATO_KYVOU_PX: ίδιο με το κάτω άκρο του κύβου πλοήγησης (kyvos.js)', async () => {
  const { readFile } = await import('node:fs/promises');
  const { KATO_KYVOU_PX } = await import('../../public/v3/fylla_kinitou.js');
  const [, megethos, perithorio] = /const MEGETHOS = (\d+), PERITHORIO = (\d+);/.exec(await readFile(new URL('../../public/v3/kyvos.js', import.meta.url), 'utf8'));
  assert.equal(KATO_KYVOU_PX, Number(megethos) + Number(perithorio));
});
