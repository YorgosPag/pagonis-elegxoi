// ΕΠΙΛ-02 (#134), φάση 2: σύνδεση του meri.js στην επιλογή του 3D (epilogi.js). Κλικ = όλο το σύνολο, Tab / Shift+Tab = μέρος,
// Enter = μέσα στο υπο-σύνολο, Esc = ένα επίπεδο πίσω, διπλό κλικ = ένα επίπεδο μέσα. Ψεύτικα δεδομένα, χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const { synola, klik, pliktroMeri, diloseGoneis } = await import('../../public/v3/meri.js');
const { epilogi } = await import('../../public/v3/epilogi.js');
const { KANALI } = await import('../../public/v3/ylika.js');

// σκάλα Σ (κεφαλή 0) → σκαλοπάτι 1, κάγκελο Κ (κεφαλή 2, μέρος της Σ) → ράβδοι 3, 4 · σκαλοπάτι 5 · 6 τοίχος μόνος
const feats = () => [
  { n: 'Σκάλα', kod: 'ΣΚ-01', gid: 'Σ' },
  { n: 'Σκαλοπάτι 1', gid: 'a', goneas: 'Σ' },
  { n: 'Κάγκελο', kod: 'ΚΓ-02', gid: 'Κ', goneas: 'Σ' },
  { n: 'Ράβδος', gid: 'r1', goneas: 'Κ' },
  { n: 'Ράβδος', gid: 'r2', goneas: 'Κ' },
  { n: 'Σκαλοπάτι 2', gid: 'b', goneas: 'Σ' },
  { n: 'Τοίχος', gid: 'w' },
];

test('pliktroMeri: Tab / Shift+Tab κυκλικά, Enter μέσα σε υπο-σύνολο, Esc πίσω· ό,τι δεν αφορά τα μέρη → undefined', () => {
  const s = synola(feats());
  const k0 = klik(s, 3);
  assert.deepEqual(k0, { ids: [0, 1, 2, 3, 4, 5], synolo: 'Σ', meros: null });
  const t1 = pliktroMeri(s, k0, { key: 'Tab' });
  assert.deepEqual(t1, { ids: [1], synolo: 'Σ', meros: 1 });
  const t2 = pliktroMeri(s, t1, { key: 'Tab' });
  assert.deepEqual(t2, { ids: [2, 3, 4], synolo: 'Σ', meros: 'Κ' });
  assert.deepEqual(pliktroMeri(s, t1, { key: 'Tab', shiftKey: true }).meros, 5, 'Shift+Tab από το πρώτο → το τελευταίο');
  const m = pliktroMeri(s, t2, { key: 'Enter' });
  assert.deepEqual(m, { ids: [3], synolo: 'Κ', meros: 3 });
  assert.equal(pliktroMeri(s, t1, { key: 'Enter' }), undefined, 'Enter σε απλό μέρος: δεν το παίρνουμε');
  assert.deepEqual(pliktroMeri(s, m, { key: 'Escape' }), t2, 'Esc: πίσω στο κάγκελο ως μέρος της σκάλας');
  assert.deepEqual(pliktroMeri(s, t2, { key: 'Escape' }), k0, 'Esc: όλη η σκάλα');
  assert.equal(pliktroMeri(s, k0, { key: 'Escape' }), undefined, 'Esc στο εξωτερικό σύνολο: μένει της σελίδας');
  assert.equal(pliktroMeri(s, k0, { key: 'Tab', ctrlKey: true }), undefined);
  assert.equal(pliktroMeri(s, k0, { key: 'Tab', altKey: true }), undefined);
  assert.equal(pliktroMeri(s, k0, { key: 'a' }), undefined);
  assert.equal(pliktroMeri(s, { ids: [6], synolo: null, meros: null }, { key: 'Tab' }), undefined, 'στοιχείο χωρίς σύνολο');
  assert.equal(pliktroMeri(s, null, { key: 'Tab' }), undefined);
});

// --- epilogi.js με ψεύτικο ctx
function neoCtx(fs = feats()) {
  const ak = new AbortController(), gegonota = [];
  const egg = Object.assign(new EventTarget(), { activeElement: null });
  const canvas = Object.assign(new EventTarget(), { ownerDocument: egg, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) });
  const kat = new Map();
  const r = { id: '1', feats: fs, group: { visible: true }, kat: { get: (id, c) => !!kat.get(`${id}|${c}`), set: (id, c, v) => kat.set(`${id}|${c}`, !!v) } };
  let xtypimata = [];
  const ctx = {
    canvas, signal: ak.signal, r: {}, FL: new Map([['1', r]]), orofos: '1',
    ev: { emit: (t, x) => gegonota.push([t, x]), on: () => () => {} },
    flo: id => ({ id, onoma: `Όροφος ${id}` }), zitaSxediasi() {}, ndc: () => null, aktina: () => xtypimata,
    oratoi: () => ['1'],
  };
  const e = epilogi(ctx);
  const deikti = ids => { xtypimata = ids.map(id => ({ k: `1#${id}`, orofos: '1', id, simeio: null })); };
  const pointer = (t, x = 10, y = 10, mod = {}) => canvas.dispatchEvent(Object.assign(new Event(t), { isPrimary: true, button: 0, clientX: x, clientY: y, ...mod }));
  const klikSto = (ids, x, y, mod) => { deikti(ids); pointer('pointerdown', x, y, mod); pointer('pointerup', x, y, mod); };
  const pliktro = (key, mod = {}) => { const ev = Object.assign(new Event('keydown', { cancelable: true }), { key, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, ...mod }); egg.dispatchEvent(ev); return ev; };
  const epilegmena = () => e.api.epilegmena().map(x => x.id);
  const teleytaio = () => gegonota.filter(([t]) => t === 'epilogi').at(-1)?.[1];
  return { ctx, e, r, kat, canvas, egg, ak, klikSto, pointer, pliktro, epilegmena, teleytaio };
}

test('κλικ σε μέρος = όλο το εξωτερικό σύνολο, τρέχον η κεφαλή· στοιχείο χωρίς σύνολο = μόνο του', () => {
  const t = neoCtx();
  t.klikSto([4]);
  assert.deepEqual(t.epilegmena(), [0, 1, 2, 3, 4, 5]);
  assert.equal(t.e.trexousa.id, 0, 'τρέχον = η κεφαλή (σκάλα)');
  assert.deepEqual(t.teleytaio().meri, { synolo: 'Σ', meros: null });
  assert.deepEqual(t.e.api.meri(), { orofos: '1', synolo: 'Σ', meros: null, ids: [0, 1, 2, 3, 4, 5] });
  t.klikSto([6], 300, 300);
  assert.deepEqual(t.epilegmena(), [6]);
  assert.equal(t.e.api.meri(), null);
  assert.equal('meri' in t.teleytaio(), false, 'χωρίς σύνολο το γεγονός μένει όπως ήταν');
  t.ak.abort();
});

const tik = () => new Promise(r => setTimeout(r, 5));
test('Tab / Shift+Tab / Enter / Esc με τον δείκτη στο 3D· χωρίς δείκτη ή σε πεδίο κειμένου μένουν της σελίδας', async () => {
  const t = neoCtx();
  t.klikSto([4]);
  let ev = t.pliktro('Tab');
  assert.equal(ev.defaultPrevented, false, 'ο δείκτης δεν είναι πάνω στο 3D');
  t.pointer('pointerenter');
  ev = t.pliktro('Tab');
  assert.equal(ev.defaultPrevented, true);
  assert.deepEqual(t.epilegmena(), [1]);
  t.pliktro('Tab');
  assert.deepEqual(t.epilegmena(), [2, 3, 4], 'το κάγκελο ως ένα μέρος της σκάλας');
  assert.equal(t.e.trexousa.id, 2);
  t.pliktro('Enter');
  assert.deepEqual(t.epilegmena(), [3]);
  assert.deepEqual(t.e.api.meri(), { orofos: '1', synolo: 'Κ', meros: 3, ids: [3] });
  t.pliktro('Tab', { shiftKey: true });
  assert.deepEqual(t.epilegmena(), [4]);
  ev = t.pliktro('Escape');
  assert.equal(ev.defaultPrevented, false, 'το Esc των μερών δεν «καταναλώνει» το γεγονός');
  assert.deepEqual(t.epilegmena(), [4], 'εφαρμόζεται ΜΕΤΑ από τους άλλους ακροατές');
  await tik();
  assert.deepEqual(t.epilegmena(), [2, 3, 4]);
  t.pliktro('Escape'); await tik();
  assert.deepEqual(t.epilegmena(), [0, 1, 2, 3, 4, 5]);
  ev = t.pliktro('Escape'); await tik();
  assert.equal(ev.defaultPrevented, false, 'στο εξωτερικό σύνολο το Esc μένει της σελίδας');
  assert.deepEqual(t.epilegmena(), [0, 1, 2, 3, 4, 5]);
  t.egg.activeElement = { closest: s => (s.includes('input') ? {} : null) };
  assert.equal(t.pliktro('Tab').defaultPrevented, false, 'σε πεδίο κειμένου το Tab μένει του πεδίου');
  t.ak.abort();
});

test('Esc που το πήρε άλλος (σύρσιμο / ζουμ του plaisio, ετικέτα του perasma, «Μπες μέσα»): τα μέρη δεν αλλάζουν', async () => {
  const t = neoCtx();
  t.klikSto([4]); t.pointer('pointerenter');
  t.pliktro('Tab'); t.pliktro('Tab');
  assert.deepEqual(t.epilegmena(), [2, 3, 4]);
  // ακροατές που γράφτηκαν ΜΕΤΑ το epilogi (όπως plaisio / perasma στο document) και στο «window» (mesa.js)
  let piaseTo = true;
  t.egg.addEventListener('keydown', e => { if (e.key === 'Escape' && piaseTo) e.preventDefault(); });
  t.pliktro('Escape'); await tik();
  assert.deepEqual(t.epilegmena(), [2, 3, 4], 'ο άλλος ακροατής το πήρε: η επιλογή μένει');
  piaseTo = false;
  let eftase = false;
  t.egg.addEventListener('keydown', e => { if (e.key === 'Escape') eftase = true; });
  t.pliktro('Escape');
  assert.equal(eftase, true, 'το Esc φτάνει και στους επόμενους ακροατές (καμία stopImmediatePropagation)');
  await tik();
  assert.deepEqual(t.epilegmena(), [0, 1, 2, 3, 4, 5]);
  t.ak.abort();
});

test('κρατημένο Esc (e.repeat): οι επαναλήψεις δεν ανεβαίνουν επίπεδα στα μέρη', async () => {
  const t = neoCtx();
  t.klikSto([4]); t.pointer('pointerenter');
  t.pliktro('Tab'); t.pliktro('Tab'); t.pliktro('Enter');
  assert.deepEqual(t.epilegmena(), [3]);
  t.pliktro('Escape'); await tik();
  assert.deepEqual(t.epilegmena(), [2, 3, 4], 'το πρώτο πάτημα ανεβαίνει ένα επίπεδο');
  const ev = t.pliktro('Escape', { repeat: true }); await tik();
  assert.equal(ev.defaultPrevented, false, 'η επανάληψη δεν καταναλώνεται');
  assert.deepEqual(t.epilegmena(), [2, 3, 4], 'η επανάληψη δεν ανεβαίνει άλλο επίπεδο');
  t.pliktro('Escape'); await tik();
  assert.deepEqual(t.epilegmena(), [0, 1, 2, 3, 4, 5], 'νέο πάτημα: ένα επίπεδο ακόμη');
  t.ak.abort();
});

test('Tab προσπερνά κρυφά μέρη· κρυφά μέρη δεν επιλέγονται με το κλικ', () => {
  const t = neoCtx();
  t.r.kat.set(1, KANALI.kryfo, true);
  t.klikSto([4]);
  assert.deepEqual(t.epilegmena(), [0, 2, 3, 4, 5]);
  assert.equal(t.e.api.meriPliktro('Tab'), true);
  assert.deepEqual(t.epilegmena(), [2, 3, 4], 'το κρυφό σκαλοπάτι 1 προσπεράστηκε');
  t.ak.abort();
});

test('διπλό κλικ = ένα επίπεδο μέσα προς το στοιχείο του πρώτου κλικ, ακόμη κι αν το δεύτερο κλικ προχώρησε τον κύκλο', () => {
  const t = neoCtx();
  t.klikSto([4, 6]);            // πρώτο κλικ: ράβδος 4 μπροστά, τοίχος πίσω → όλη η σκάλα
  t.klikSto([4, 6]);            // δεύτερο κλικ στο ίδιο σημείο: ο κύκλος σε βάθος πάει στον τοίχο
  assert.deepEqual(t.epilegmena(), [6]);
  t.pointer('dblclick');
  assert.deepEqual(t.epilegmena(), [2, 3, 4], 'σκάλα → κάγκελο (το μέρος που περιέχει τη ράβδο)');
  assert.deepEqual(t.e.api.meri(), { orofos: '1', synolo: 'Σ', meros: 'Κ', ids: [2, 3, 4] });
  assert.equal(t.e.api.meriMesa('1', 4), true, 'ξανά: κάγκελο → ράβδος');
  assert.deepEqual(t.epilegmena(), [4]);
  assert.equal(t.e.api.meriMesa('1', 6), false, 'στοιχείο χωρίς σύνολο: τίποτα');
  t.ak.abort();
});

test('Ctrl+κλικ βάζει / βγάζει όλο το σύνολο· ανάλυση «Ομάδα» / «Όροφος» και επιλογή από έξω δεν αλλάζουν', () => {
  const t = neoCtx();
  t.klikSto([6]);
  t.klikSto([3], 200, 200, { ctrlKey: true });
  assert.deepEqual(t.epilegmena().sort(), [0, 1, 2, 3, 4, 5, 6]);
  assert.equal(t.e.api.meri(), null, 'με Ctrl δεν υπάρχει κατάσταση μερών');
  t.klikSto([3], 400, 400, { ctrlKey: true });
  assert.deepEqual(t.epilegmena(), [6]);
  t.e.api.analysi('omada');
  t.klikSto([3], 500, 500);
  assert.deepEqual(t.epilegmena(), [3, 4], 'Ομάδα = ίδιος γονέας p (ΕΠΙΛ-01)');
  // ΕΠΙΛ-03: ίδια στοιχεία, αλλά με κατάσταση μερών του ΑΜΕΣΟΥ συνόλου (Κ), ώστε το Tab να βγάζει τα μέρη του (πριν: τίποτα)
  assert.deepEqual([t.e.api.meri().synolo, t.e.api.meri().meros], ['Κ', null]);
  t.e.api.analysi('stoixeio');
  t.klikSto([3], 100, 500);
  assert.equal(t.e.api.meri().synolo, 'Σ');
  t.e.api.polla([{ orofos: '1', id: 4 }]);
  assert.deepEqual(t.epilegmena(), [4]);
  assert.equal(t.e.api.meri(), null, 'επιλογή από έξω (δέντρο, πίνακας): καμία κατάσταση μερών');
  assert.equal(t.e.api.meriPliktro('Tab'), false);
  t.ak.abort();
});

// --- #732: ρολό με κόμβο κουρτίνας ΧΩΡΙΣ γεωμετρία. Παράθυρο Π → ρολό Ρ → κουρτίνα Κρ → φυλλαράκια· κάσα στο Π.
const ftRolou = () => [
  { n: 'Οδηγός', gid: 'o', ifc: 'IfcShadingDevice.USERDEFINED', goneas: 'Ρ' },
  { n: 'Φυλλαράκι 1', gid: 'f1', ifc: 'IfcShadingDevice.USERDEFINED', goneas: 'Κρ' },
  { n: 'Φυλλαράκι 2', gid: 'f2', ifc: 'IfcShadingDevice.USERDEFINED', goneas: 'Κρ' },
  { n: 'Κουτί', gid: 'k', ifc: 'IfcShadingDevice.USERDEFINED', goneas: 'Ρ' },
  { n: 'Κάσα', gid: 'ks', ifc: 'IfcMember', goneas: 'Π' },
];
const goneisRolou = () => [
  { gid: 'Π', ifc: 'IfcWindow', goneas: null },
  { gid: 'Ρ', ifc: 'IfcShadingDevice.SHUTTER', goneas: 'Π' },
  { gid: 'Κρ', ifc: 'IfcShadingDevice.USERDEFINED', goneas: 'Ρ' },
];
const rolo = goneis => { const f = ftRolou(); diloseGoneis(f, goneis); return f; };

test('#732: κλικ σε φυλλαράκι, κουτί ή οδηγό = όλο το ρολό· η κάσα και το παράθυρο έξω', () => {
  for (const id of [0, 1, 2, 3]) {
    const t = neoCtx(rolo(goneisRolou()));
    t.klikSto([id]);
    assert.deepEqual(t.epilegmena().toSorted(), [0, 1, 2, 3], `κλικ στο ${id}`);
    assert.equal(t.e.api.meri().synolo, 'Ρ');
    t.ak.abort();
  }
  const t = neoCtx(rolo(goneisRolou()));
  t.klikSto([4]);
  assert.deepEqual(t.epilegmena(), [4]);
  t.ak.abort();
});

test('#732: τα μέρη του ρολού με Tab: οδηγός, κουρτίνα (όλα τα φυλλαράκια μαζί), κουτί', () => {
  const s = synola(rolo(goneisRolou()));
  assert.deepEqual(s.get('Ρ').paidia, [0, 'Κρ', 3]);
  assert.deepEqual([s.get('Κρ').goneas, s.get('Ρ').goneas, s.get('Π').paidia], ['Ρ', null, [4]]);
});

test('#732: παλιό ευρετήριο (χωρίς goneas ή χωρίς goneis) = όπως πριν', () => {
  const prin = [...synola(ftRolou())];
  for (const g of [undefined, null, [], goneisRolou().map(({ goneas, ...x }) => x), [null, { gid: 7 }]]) assert.deepEqual([...synola(rolo(g))], prin);
  assert.deepEqual(klik(synola(rolo(undefined)), 1).ids, [1, 2]);
});

test('#732: κύκλος στην αλυσίδα του ευρετηρίου: μένει μία ρίζα και κανένα μέρος δεν χάνεται', () => {
  const g = goneisRolou(); g[1].goneas = 'Κρ';
  const s = synola(rolo(g));
  assert.equal([...s.values()].filter(x => x.goneas == null).length, 2, 'το παράθυρο και ΜΙΑ ρίζα για το ρολό');
  for (const id of [0, 1, 2, 3]) assert.deepEqual(klik(s, id).ids.toSorted(), [0, 1, 2, 3]);
  g[1].goneas = 'Ρ';   // γονέας του εαυτού του
  assert.deepEqual(klik(synola(rolo(g)), 1).ids.toSorted(), [0, 1, 2, 3]);
});

test('#732: ενδιάμεσος γονέας χωρίς δικά του μέρη στον όροφο: η αλυσίδα ανεβαίνει ως την κορυφή', () => {
  const g = goneisRolou(); g[2].goneas = 'Μ'; g.push({ gid: 'Μ', ifc: 'IfcShadingDevice.USERDEFINED', goneas: 'Ρ' });
  assert.deepEqual(klik(synola(rolo(g)), 1), { ids: [0, 1, 2, 3], synolo: 'Ρ', meros: null });
});
