// 3D-ΔΕΝΤΡΟ-02 (#80), τα υπόλοιπα: κουμπιά «Μόνο αυτό / Κρύψε / Δείξε όλα» της κάρτας (karta.js), «N στοιχεία» με κοινές
// τιμές, Ctrl+H και «Πολλαπλή επιλογή» για την αφή (epilogi.js). Ψεύτικα δεδομένα και ψεύτικο έγγραφο, χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const { koinesTimes, titlosPollon, energeiesEpilogis, POIKILEI } = await import('../../public/v3/karta.js');
const { epilogi } = await import('../../public/v3/epilogi.js');
const { KANALI } = await import('../../public/v3/ylika.js');

test('κοινές τιμές: κοινή τιμή, «ποικίλει», πεδίο που δεν το έχει κανένα λείπει· λίστα κλάσεων IFC ως κείμενο', () => {
  const ap = koinesTimes([
    { ly: 'ΦΕΡΩΝ', mat: 'C25/30', ifc: 'IfcColumn' },
    { ly: 'ΦΕΡΩΝ', mat: 'C30/37', ifc: 'IfcColumn', typos: '' },
    null,
  ]);
  assert.deepEqual(ap, [
    { pedio: 'ly', onoma: 'Επίπεδο', timi: 'ΦΕΡΩΝ' },
    { pedio: 'mat', onoma: 'Υλικό', timi: POIKILEI },
    { pedio: 'ifc', onoma: 'Κλάση IFC', timi: 'IfcColumn' },
  ]);
  assert.deepEqual(koinesTimes([{ ly: 'Α' }, { ly: 'Α', mat: 'Μ' }]).at(-1), { pedio: 'mat', onoma: 'Υλικό', timi: POIKILEI }, 'λείπει από ένα = διαφέρει');
  assert.equal(koinesTimes([{ ifc: ['IfcWall', 'IfcSlab'] }])[0].timi, 'IfcWall, IfcSlab');
  assert.deepEqual(koinesTimes([]), []);
  assert.deepEqual(koinesTimes(null), []);
});

test('τίτλος: «N στοιχεία», και σε πόσους ορόφους όταν είναι πάνω από έναν', () => {
  assert.equal(titlosPollon([{ orofos: '1', id: 0 }]), '1 στοιχείο');
  assert.equal(titlosPollon([{ orofos: '1', id: 0 }, { orofos: '1', id: 3 }]), '2 στοιχεία');
  assert.equal(titlosPollon([{ orofos: '1', id: 0 }, { orofos: '2', id: 3 }, { orofos: '2', id: 4 }]), '3 στοιχεία σε 2 ορόφους');
  assert.equal(titlosPollon(null), '0 στοιχεία');
});

// --- ψεύτικο έγγραφο: όσο χρειάζεται για κουμπιά
function eggrafo(xondro = false) {
  const doc = { defaultView: { matchMedia: () => ({ matches: xondro }) } };
  doc.createElement = tag => {
    const e = new EventTarget();
    Object.assign(e, { tagName: tag.toUpperCase(), style: {}, dataset: {}, attrs: {}, paidia: [], goneas: null, disabled: false, textContent: '', title: '', type: '' });
    e.setAttribute = (k, v) => { e.attrs[k] = String(v); };
    e.getAttribute = k => e.attrs[k] ?? null;
    e.append = (...p) => { for (const x of p) { x.goneas = e; e.paidia.push(x); } };
    e.remove = () => { if (e.goneas) e.goneas.paidia = e.goneas.paidia.filter(x => x !== e); e.goneas = null; };
    Object.defineProperty(e, 'isConnected', { get: () => !!e.goneas && (e.goneas.riza || e.goneas.isConnected) });
    e.ownerDocument = doc;
    return e;
  };
  const doxeio = doc.createElement('div'); doxeio.riza = true;
  return { doc, doxeio };
}
function v3Psefti() {
  const kliseis = [], akroates = new Map();
  let kryfa = 0, ep = { orofos: '1', id: 2 };
  const v3 = {
    epilogi: { monoAuto: () => kliseis.push('mono'), krypse: () => kliseis.push('krypse'), deixeOla: () => kliseis.push('ola'), trexousa: () => ep, kryfa: () => kryfa },
    on: (t, f) => { akroates.set(t, f); return () => akroates.delete(t); },
  };
  return { v3, kliseis, akroates, orise: (k, e) => { kryfa = k; ep = e; akroates.get('oratotita')?.(); } };
}
const koumpi = (o, e) => o.paidia.find(b => b.dataset.e === e);
const klik = b => b.dispatchEvent(Object.assign(new Event('click'), { stopPropagation() {} }));

test('κουμπιά επιλογής: καλούν monoAuto / krypse / deixeOla· «Δείξε όλα» μόνο όταν κάτι είναι κρυφό· αποσύνδεση', () => {
  const { doxeio } = eggrafo(), p = v3Psefti();
  const k = energeiesEpilogis(doxeio, p.v3);
  assert.equal(doxeio.paidia[0], k.stoixeio);
  assert.equal(k.stoixeio.getAttribute('role'), 'group');
  assert.deepEqual(k.stoixeio.paidia.map(b => b.textContent), ['Μόνο αυτό', 'Κρύψε', 'Δείξε όλα']);
  assert.equal(koumpi(k.stoixeio, 'krypse').getAttribute('aria-keyshortcuts'), 'H Control+H');
  assert.equal(koumpi(k.stoixeio, 'ola').disabled, true, 'τίποτα κρυφό');
  klik(koumpi(k.stoixeio, 'mono')); klik(koumpi(k.stoixeio, 'krypse'));
  assert.deepEqual(p.kliseis, ['mono', 'krypse']);
  p.orise(3, null);
  assert.equal(koumpi(k.stoixeio, 'ola').disabled, false);
  assert.equal(koumpi(k.stoixeio, 'mono').disabled, true, 'χωρίς επιλογή');
  klik(koumpi(k.stoixeio, 'ola'));
  assert.deepEqual(p.kliseis, ['mono', 'krypse', 'ola']);
  assert.equal(koumpi(k.stoixeio, 'mono').style.minHeight, '28px');
  k.stoixeio.remove();   // η σελίδα ξαναγράφει την κάρτα
  p.orise(0, { orofos: '1', id: 1 });
  assert.equal(p.akroates.has('oratotita'), false, 'ο ακροατής φεύγει μόλις η κάρτα δεν είναι στη σελίδα');
  const { doxeio: d2 } = eggrafo(true);
  assert.equal(koumpi(energeiesEpilogis(d2, v3Psefti().v3).stoixeio, 'ola').style.minHeight, '44px', 'αφή: στόχος 44 px');
});

// --- epilogi.js: Ctrl+H και «Πολλαπλή»
function neoCtx() {
  const ak = new AbortController(), gegonota = [], kryfes = [];
  const egg = Object.assign(new EventTarget(), { activeElement: null });
  const canvas = Object.assign(new EventTarget(), { ownerDocument: egg });
  const kat = new Map();
  const r = { id: '1', feats: [{ n: 'Α' }, { n: 'Β' }, { n: 'Γ' }], kat: { get: (id, c) => !!kat.get(`${id}|${c}`), set: (id, c, v) => kat.set(`${id}|${c}`, !!v) } };
  let xtypimata = [];
  const ctx = {
    canvas, signal: ak.signal, r: {}, FL: new Map([['1', r]]), orofos: '1',
    ev: { emit: (t, x) => gegonota.push([t, x]), on: () => () => {} },
    flo: id => ({ id, onoma: `Όροφος ${id}` }), zitaSxediasi() {}, ndc: () => null, aktina: () => xtypimata,
    oratotita: { vale: (k, nai) => kryfes.push([k, nai]) },
  };
  const e = epilogi(ctx);
  const ptr = (t, x, y, mod = {}) => canvas.dispatchEvent(Object.assign(new Event(t), { isPrimary: true, button: 0, clientX: x, clientY: y, ...mod }));
  const klikSto = (id, x) => { xtypimata = [{ k: `1#${id}`, orofos: '1', id, simeio: null }]; ptr('pointerdown', x, x); ptr('pointerup', x, x); };
  const ctrlH = (mod = {}) => { const ev = Object.assign(new Event('keydown', { cancelable: true }), { key: 'h', code: 'KeyH', ctrlKey: true, shiftKey: false, altKey: false, metaKey: false, ...mod }); egg.dispatchEvent(ev); return ev; };
  return { e, ak, egg, canvas, ptr, klikSto, ctrlH, kryfes, gegonota, epilegmena: () => e.api.epilegmena().map(x => x.id) };
}

test('Ctrl+H κρύβει την επιλογή μόνο με τον δείκτη / την εστίαση στο 3D ή στο δέντρο· αλλιώς μένει του browser', () => {
  const t = neoCtx();
  assert.equal(t.ctrlH().defaultPrevented, false, 'χωρίς επιλογή');
  t.klikSto(1, 10);
  assert.equal(t.ctrlH().defaultPrevented, false, 'ο δείκτης δεν είναι στο 3D');
  assert.deepEqual(t.kryfes, []);
  t.ptr('pointerenter', 0, 0);
  assert.equal(t.ctrlH({ key: 'η' , code: 'KeyH' }).defaultPrevented, true, 'και με ελληνικό πληκτρολόγιο');
  assert.deepEqual(t.kryfes, [[{ orofos: '1', id: 1 }, false]]);
  assert.equal(t.ctrlH({ shiftKey: true }).defaultPrevented, false, 'Ctrl+Shift+H: όχι');
  assert.equal(t.ctrlH({ metaKey: true, ctrlKey: false }).defaultPrevented, false, '⌘H είναι του λειτουργικού');
  t.ptr('pointerleave', 0, 0);
  t.egg.activeElement = { closest: s => (s === '[role=tree]' ? {} : null) };
  assert.equal(t.ctrlH().defaultPrevented, true, 'εστίαση στο δέντρο');
  t.egg.activeElement = { closest: s => (s.includes('input') ? {} : null) };
  assert.equal(t.ctrlH().defaultPrevented, false, 'πεδίο κειμένου');
  t.ak.abort();
});

test('«Πολλαπλή επιλογή»: κάθε κλικ βάζει / βγάζει χωρίς Ctrl· κλείνει → πάλι αντικατάσταση', () => {
  const t = neoCtx();
  assert.equal(t.e.api.pollapli(), false);
  assert.equal(t.e.api.pollapli(true), true);
  assert.deepEqual(t.gegonota.filter(([g]) => g === 'pollapli').map(([, x]) => x), [true]);
  t.klikSto(0, 10); t.klikSto(2, 100);
  assert.deepEqual(t.epilegmena(), [2, 0], 'και τα δύο· τρέχον = το τελευταίο κλικ');
  t.klikSto(0, 200);
  assert.deepEqual(t.epilegmena(), [2], 'ξανά στο ίδιο: βγαίνει');
  t.e.api.pollapli(false);
  t.klikSto(1, 300);
  assert.deepEqual(t.epilegmena(), [1]);
  t.ak.abort();
});
