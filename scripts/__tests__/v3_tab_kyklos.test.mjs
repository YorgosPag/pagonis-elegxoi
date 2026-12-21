// ΕΠΙΛ-03 (Tab όπως το Revit, απόφαση Γιώργου 21/12/2026): με τον δείκτη πάνω σε στοιχείο συνόλου το Tab κυκλώνει
// σύνολο → κάθε μέρος → το επόμενο στοιχείο που επικαλύπτεται, με «Tab: επόμενο (2/7)»· το κλικ επιλέγει ό,τι φωτίζεται·
// μετά το κλικ Tab / Shift+Tab στα μέρη με ένδειξη· Esc πίσω στο σύνολο. Ψεύτικα δεδομένα, χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const { synola, klik, ypopsifioi, keimenoMeron } = await import('../../public/v3/meri.js');
const { epilogi } = await import('../../public/v3/epilogi.js');
const { perasma, keimenoYpopsifiou } = await import('../../public/v3/perasma.js');
const { KANALI } = await import('../../public/v3/ylika.js');

// σκάλα Σ (κεφαλή 0) → σκαλοπάτι 1, κάγκελο Κ (κεφαλή 2, μέρος της Σ) → ράβδοι 3, 4 · σκαλοπάτι 5 · 6 τοίχος μόνος ·
// 7 κολώνα, μόνη της σε σύνολο ΣΥΝ χωρίς κεφαλή (όπως στο selida_pseytika.mjs)
const feats = () => [
  { n: 'Σκάλα', kod: 'ΣΚ-01', gid: 'Σ' },
  { n: 'Σκαλοπάτι 1', gid: 'a', goneas: 'Σ' },
  { n: 'Κάγκελο', kod: 'ΚΓ-02', gid: 'Κ', goneas: 'Σ' },
  { n: 'Ράβδος', gid: 'r1', goneas: 'Κ' },
  { n: 'Ράβδος', gid: 'r2', goneas: 'Κ' },
  { n: 'Σκαλοπάτι 2', gid: 'b', goneas: 'Σ' },
  { n: 'Τοίχος', kod: 'Τ1', gid: 'w' },
  { n: 'Κολώνα', kod: 'K1.1', gid: 'c', goneas: 'ΣΥΝ' },
];
const xt = ids => ids.map(id => ({ k: `1#${id}`, orofos: '1', id, simeio: null }));

test('υποψήφιοι: σύνολο → κάθε άμεσο μέρος → επόμενο στοιχείο· χωρίς διπλά, χωρίς κρυφά μέρη', () => {
  const s = synola(feats()), gia = () => s;
  const y = ypopsifioi(xt([3, 4, 6]), gia);
  assert.deepEqual(y.map(h => [h.k, h.ids, h.meri?.synolo ?? null, h.meri?.meros ?? null]), [
    ['1#ΣΣ', [0, 1, 2, 3, 4, 5], 'Σ', null],   // όλη η σκάλα (το 4, ίδιο σύνολο, δεν ξαναμπαίνει)
    ['1#1', [1], 'Σ', 1],
    ['1#ΣΚ', [2, 3, 4], 'Σ', 'Κ'],             // υπο-σύνολο = ένα μέρος
    ['1#5', [5], 'Σ', 5],
    ['1#6', [6], null, null],                  // ο τοίχος πίσω
  ]);
  assert.equal(y[0].id, 3, 'αντιπρόσωπος = ό,τι χτυπήθηκε');
  assert.equal(y[0].kefali, 0);
  assert.equal(y[2].kefali, 2);
  // κολώνα μόνη σε σύνολο χωρίς κεφαλή: ΕΝΑΣ υποψήφιος, με το κλειδί του χτυπήματος (το ξανά-κλικ συνεχίζει τον κύκλο)
  assert.deepEqual(ypopsifioi(xt([7, 6]), gia).map(h => [h.k, h.ids, h.meri?.synolo ?? null]), [['1#7', [7], 'ΣΥΝ'], ['1#6', [6], null]]);
  // κρυφό μέρος: δεν μπαίνει
  assert.deepEqual(ypopsifioi(xt([1]), gia, (o, i) => i === 5).map(h => h.k), ['1#ΣΣ', '1#1', '1#ΣΚ']);
  // χωρίς σύνολα (π.χ. άλλη ανάλυση): ένα ανά χτύπημα
  assert.deepEqual(ypopsifioi(xt([3, 6]), () => null).map(h => h.k), ['1#3', '1#6']);
  assert.deepEqual(ypopsifioi(null, gia), []);
});

test('κείμενα: «Tab: επόμενο (2/7)» στο πέρασμα και μετά το κλικ', () => {
  const s = synola(feats()), y = ypopsifioi(xt([3, 6]), () => s), f = feats();
  assert.equal(keimenoYpopsifiou(y[0], f, 0, y.length), 'Σύνολο ΣΚ-01 (6) · Tab: επόμενο (1/5)');
  assert.equal(keimenoYpopsifiou(y[2], f, 2, y.length), 'Μέρος ΚΓ-02 (3) · Tab: επόμενο (3/5)');
  assert.equal(keimenoYpopsifiou(y[4], f, 4, y.length), 'Τ1 · Tab: επόμενο (5/5)');
  assert.equal(keimenoYpopsifiou(y[4], f, 0, 1), 'Τ1', 'ένας υποψήφιος: χωρίς Tab');
  assert.equal(keimenoMeron(s, klik(s, 3)), 'Tab: επόμενο (0/3)');
  assert.equal(keimenoMeron(s, { ids: [2, 3, 4], synolo: 'Σ', meros: 'Κ' }), 'Tab: επόμενο (2/3) · Esc: όλο το σύνολο');
  assert.equal(keimenoMeron(s, klik(s, 7)), '', 'σύνολο ενός μέρους: καμία ένδειξη');
  assert.equal(keimenoMeron(s, { ids: [6], synolo: null, meros: null }), '');
});

// --- epilogi.js + perasma.js με ψεύτικο ctx και ελάχιστο ψεύτικο DOM
function neoCtx() {
  const ak = new AbortController(), gegonota = [], akroates = new Map();
  const stoixeio = () => Object.assign(new EventTarget(), {
    hidden: false, textContent: '', className: '', style: {}, attrs: {}, paidia: [],
    setAttribute(k, v) { this.attrs[k] = String(v); }, append(...c) { this.paidia.push(...c); }, remove() { this.svistike = true; },
  });
  const egg = Object.assign(new EventTarget(), { activeElement: null, createElement: stoixeio });
  const goneas = stoixeio();
  const canvas = Object.assign(new EventTarget(), { ownerDocument: egg, parentElement: goneas, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) });
  const kat = new Map();
  const r = { id: '1', feats: feats(), group: { visible: true }, kat: { get: (id, c) => !!kat.get(`${id}|${c}`), set: (id, c, v) => kat.set(`${id}|${c}`, !!v) } };
  let xtypimata = [];
  const ev = {
    emit: (t, x) => { gegonota.push([t, x]); for (const f of akroates.get(t) || []) f(x); },
    on: (t, f) => { akroates.set(t, [...(akroates.get(t) || []), f]); return () => akroates.set(t, akroates.get(t).filter(g => g !== f)); },
  };
  const ctx = {
    canvas, signal: ak.signal, r: {}, FL: new Map([['1', r]]), orofos: '1', ev,
    flo: id => ({ id, onoma: `Όροφος ${id}` }), zitaSxediasi() {}, ndc: () => null, aktina: () => xtypimata, oratoi: () => ['1'],
  };
  ctx.epilogi = epilogi(ctx);
  ctx.perasma = perasma(ctx);
  const deikti = ids => { xtypimata = xt(ids); };
  const pointer = (t, x = 10, y = 10, mod = {}) => canvas.dispatchEvent(Object.assign(new Event(t), { isPrimary: true, pointerId: 1, button: 0, buttons: 0, pointerType: 'mouse', clientX: x, clientY: y, ...mod }));
  const pliktro = (key, mod = {}) => { const e = Object.assign(new Event('keydown', { cancelable: true }), { key, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, ...mod }); egg.dispatchEvent(e); return e; };
  const fotismena = () => r.feats.map((_, i) => i).filter(i => r.kat.get(i, KANALI.perasma));
  const epilegmena = () => ctx.epilogi.api.epilegmena().map(x => x.id);
  const endeixi = () => goneas.paidia.find(p => p.className === 'v3-meri-endeixi');
  return { ctx, r, ak, egg, canvas, deikti, pointer, pliktro, fotismena, epilegmena, endeixi, gegonota };
}
const yp = ms => new Promise(r => setTimeout(r, ms));

test('πέρασμα πάνω σε μέρος συνόλου: φωτίζεται όλο το σύνολο· Tab → κάθε μέρος → ο τοίχος πίσω· κλικ = ό,τι φωτίζεται', async () => {
  const t = neoCtx();
  t.deikti([3, 6]);
  t.pointer('pointerenter'); t.pointer('pointermove', 10, 10); await yp(80);
  assert.deepEqual(t.fotismena(), [0, 1, 2, 3, 4, 5], 'πρώτα όλη η σκάλα');
  let e = t.pliktro('Tab');
  assert.equal(e.defaultPrevented, true, 'το Tab το πήρε το 3D (όχι μετακίνηση εστίασης)');
  assert.deepEqual(t.fotismena(), [1]);
  t.pliktro('Tab');
  assert.deepEqual(t.fotismena(), [2, 3, 4], 'το κάγκελο ως ένα μέρος');
  t.pliktro('Tab'); t.pliktro('Tab');
  assert.deepEqual(t.fotismena(), [6], 'μετά τα μέρη: το επόμενο στοιχείο πίσω');
  t.pliktro('Tab', { shiftKey: true }); t.pliktro('Tab', { shiftKey: true });
  assert.deepEqual(t.fotismena(), [2, 3, 4], 'Shift+Tab πίσω');
  // κλικ: επιλέγεται το κάγκελο ως μέρος της σκάλας· το Tab συνεχίζει στα μέρη της σκάλας
  t.pointer('pointerdown'); t.pointer('pointerup');
  assert.deepEqual(t.epilegmena(), [2, 3, 4]);
  assert.deepEqual(t.ctx.epilogi.api.meri(), { orofos: '1', synolo: 'Σ', meros: 'Κ', ids: [2, 3, 4] });
  assert.equal(t.endeixi().hidden, false);
  assert.equal(t.endeixi().textContent, 'Tab: επόμενο (2/3) · Esc: όλο το σύνολο');
  assert.equal(t.endeixi().attrs.role, 'status');
  e = t.pliktro('Tab');
  assert.equal(e.defaultPrevented, true);
  assert.deepEqual(t.epilegmena(), [5]);
  assert.equal(t.endeixi().textContent, 'Tab: επόμενο (3/3) · Esc: όλο το σύνολο');
  // Esc: πίσω σε όλο το σύνολο (μετά από τους άλλους ακροατές)
  t.pliktro('Escape'); await yp(5);
  assert.deepEqual(t.epilegmena(), [0, 1, 2, 3, 4, 5]);
  assert.equal(t.endeixi().textContent, 'Tab: επόμενο (0/3)');
  // συγχρονισμός με την κάτοψη: το γεγονός «epilogi» έχει όλα τα στοιχεία (syndesi_opseon)
  const g = t.gegonota.filter(([x]) => x === 'epilogi').at(-1)[1];
  assert.deepEqual(g.ola.map(x => x.id), [0, 1, 2, 3, 4, 5]);
  // κλικ σε στοιχείο χωρίς σύνολο: η ένδειξη κρύβεται
  t.deikti([6]); t.pointer('pointerdown', 300, 300); t.pointer('pointerup', 300, 300);
  assert.deepEqual(t.epilegmena(), [6]);
  assert.equal(t.endeixi().hidden, true);
  t.ctx.epilogi.katastrofi(); t.ctx.perasma.katastrofi();
  assert.equal(t.endeixi().svistike, true);
  t.ak.abort();
});

test('Tab: σε πεδίο κειμένου ή χωρίς τον δείκτη στο 3D μένει της σελίδας', async () => {
  const t = neoCtx();
  t.deikti([3]);
  t.pointer('pointerenter'); t.pointer('pointermove'); await yp(80);
  t.egg.activeElement = { closest: s => (s.includes('input') ? {} : null) };
  assert.equal(t.pliktro('Tab').defaultPrevented, false, 'πεδίο κειμένου');
  assert.deepEqual(t.fotismena(), [0, 1, 2, 3, 4, 5]);
  t.egg.activeElement = null;
  t.pointer('pointerleave');
  assert.equal(t.pliktro('Tab').defaultPrevented, false, 'ο δείκτης έφυγε από το 3D');
  assert.deepEqual(t.fotismena(), []);
  t.ak.abort();
});

test('ανάλυση «Ομάδα»: ένας υποψήφιος ανά στοιχείο (όπως πριν)· μετά το κλικ το Tab βγάζει τα μέρη του άμεσου συνόλου', async () => {
  const t = neoCtx();
  t.ctx.epilogi.api.analysi('omada');
  assert.deepEqual(t.ctx.epilogi.ypopsifioi(xt([3, 6])).map(h => h.k), ['1#3', '1#6']);
  t.deikti([3]); t.pointer('pointerenter'); t.pointer('pointerdown'); t.pointer('pointerup');
  assert.deepEqual(t.epilegmena(), [3, 4]);
  assert.equal(t.pliktro('Tab').defaultPrevented, true);
  assert.deepEqual(t.epilegmena(), [3]);
  t.pliktro('Tab');
  assert.deepEqual(t.epilegmena(), [4]);
  t.ak.abort();
});

test('κλικ στο σύνολο που διάλεξε το Tab: όλο το σύνολο, με την κατάσταση των μερών· Ctrl+κλικ σε μέρος = μόνο το μέρος', async () => {
  const t = neoCtx();
  t.deikti([6]);
  t.pointer('pointerdown', 300, 300); t.pointer('pointerup', 300, 300);   // πρώτα ο τοίχος
  t.deikti([3]); t.pointer('pointerenter'); t.pointer('pointermove', 20, 20); await yp(80);
  t.pliktro('Tab');   // → σκαλοπάτι 1
  t.pointer('pointerdown', 20, 20, { ctrlKey: true }); t.pointer('pointerup', 20, 20, { ctrlKey: true });
  assert.deepEqual(t.epilegmena().sort(), [1, 6], 'Ctrl+κλικ: μπαίνει μόνο το μέρος');
  t.ak.abort();
});
