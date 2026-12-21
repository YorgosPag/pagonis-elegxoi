// ΘΕΜ-ΠΙΝΕΖΑ (#231), wiring11: οι κλήσεις που κάνει η πηγή ΕΛΕΓΧΟΙ.html στην κάτοψη της «Κάτοψη + 3D».
// Shift+σύρσιμο = v3.epilogi.parathyroKatopsis(logiki.orthogonio(A, B) με y = −y του SVG, eidosParathyrou, 'prosthesi' | 'enallagi')·
// Ctrl+κλικ = v3.epilogi.apoKatopsi(x, y, undefined, {tropos: 'enallagi'}). Ψεύτικο ctx, χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const { epilogi } = await import('../../public/v3/epilogi.js');
const { orthogonio, eidosParathyrou } = await import('../../public/v3/logiki.js');
const { keimenoStoixeion } = await import('../../public/v3/grigoro_thema.js');

// bb = [x0, y0, z0, x1, y1, z1] (3D)· στην κάτοψη x = x, y = −z, άρα στο SVG της σελίδας y = z
const feats = () => [
  { n: 'Κολώνα Α', gid: 'A', bb: [1, 0, 3, 2, 3, 4] },
  { n: 'Κολώνα Β', gid: 'B', bb: [5, 0, 3, 6, 3, 4] },
  { n: 'Δοκάρι ψηλά', gid: 'C', bb: [1, 2.5, 3, 6, 3, 4] },   // αρχίζει πάνω από το ύψος τομής 1,2: δεν πιάνεται
];

function neoCtx() {
  const ak = new AbortController(), gegonota = [];
  const egg = Object.assign(new EventTarget(), { activeElement: null });
  const canvas = Object.assign(new EventTarget(), { ownerDocument: egg, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) });
  const kat = new Map(), fs = feats();
  const r = { id: '1', feats: fs, group: { visible: true }, kat: { get: (id, c) => !!kat.get(`${id}|${c}`), set: (id, c, v) => kat.set(`${id}|${c}`, !!v) } };
  let ktypimata = [];
  const ctx = {
    canvas, signal: ak.signal, r: {}, FL: new Map([['1', r]]), orofos: '1',
    ev: { emit: (t, x) => gegonota.push([t, x]), on: () => () => {} },
    flo: id => ({ id, onoma: `Όροφος ${id}`, stathmes: { tomi: 1.2 } }), zitaSxediasi() {}, ndc: () => null,
    aktina: () => ktypimata, oratoi: () => ['1'],
  };
  const e = epilogi(ctx);
  return { e, ctx, gegonota, ktypa: id => { ktypimata = id == null ? [] : [{ k: `1#${id}`, orofos: '1', id, simeio: null }]; } };
}

// το SVG της σελίδας (toSvg) → μ. κάτοψης, όπως η καλωδίωση: {x, y: −y}
const parathyro = (A, B, aClientX, bClientX) => [orthogonio({ x: A.x, y: -A.y }, { x: B.x, y: -B.y }), eidosParathyrou(aClientX, bClientX)];
const epilegmena = g => g.filter(([t]) => t === 'epilogi').at(-1)?.[1];
const F = feats(), gids = p => (p?.ola || []).map(x => F[x.id].gid).sort();   // ola = [{orofos, id}] όλης της επιλογής

test('Shift+σύρσιμο αριστερά→δεξιά (window): μόνο ό,τι είναι ΟΛΟ μέσα, κάτω από το ύψος τομής', () => {
  const { e, gegonota } = neoCtx();
  const [rect, eidos] = parathyro({ x: 0.5, y: 2.5 }, { x: 2.5, y: 4.5 }, 100, 300);
  assert.equal(eidos, 'window');
  assert.equal(e.api.parathyroKatopsis(rect, eidos, 'prosthesi', '1'), 1);
  assert.deepEqual(gids(epilegmena(gegonota)), ['A']);
});

test('Shift+σύρσιμο δεξιά→αριστερά (crossing): ό,τι ακουμπά· το «prosthesi» κρατά την προηγούμενη επιλογή', () => {
  const { e, gegonota } = neoCtx();
  e.api.parathyroKatopsis(...parathyro({ x: 0.5, y: 2.5 }, { x: 2.5, y: 4.5 }, 100, 300), 'prosthesi', '1');
  const [rect, eidos] = parathyro({ x: 5.5, y: 3.5 }, { x: 4.5, y: 2.5 }, 300, 100);
  assert.equal(eidos, 'crossing');
  e.api.parathyroKatopsis(rect, eidos, 'prosthesi', '1');
  assert.deepEqual(gids(epilegmena(gegonota)), ['A', 'B']);
  assert.equal(epilegmena(gegonota).apo, 'parathyro', 'όχι «katopsi»: η σελίδα ενημερώνει κάτοψη και 3D από το συμβάν');
});

test('Ctrl+Shift+σύρσιμο (enallagi): ό,τι πιάνεται ξανά βγαίνει', () => {
  const { e, gegonota } = neoCtx();
  const AB = parathyro({ x: 0, y: 2 }, { x: 7, y: 5 }, 100, 300);
  e.api.parathyroKatopsis(...AB, 'prosthesi', '1');
  assert.deepEqual(gids(epilegmena(gegonota)), ['A', 'B']);
  e.api.parathyroKatopsis(...parathyro({ x: 0.5, y: 2.5 }, { x: 2.5, y: 4.5 }, 100, 300), 'enallagi', '1');
  assert.deepEqual(gids(epilegmena(gegonota)), ['B']);
});

test('Ctrl+κλικ στην κάτοψη (apoKatopsi, tropos enallagi): μπαίνει / βγαίνει, κλικ στο κενό δεν αδειάζει· απλό κλικ = νέα', () => {
  const { e, gegonota, ktypa } = neoCtx();
  ktypa(0); e.api.apoKatopsi(1.5, -3.5);
  ktypa(1); e.api.apoKatopsi(5.5, -3.5, undefined, { tropos: 'enallagi' });
  assert.deepEqual(gids(epilegmena(gegonota)), ['A', 'B']);
  ktypa(null); e.api.apoKatopsi(9, -9, undefined, { tropos: 'enallagi' });
  assert.deepEqual(gids(epilegmena(gegonota)), ['A', 'B'], 'Ctrl+κλικ στο κενό: τίποτα δεν αλλάζει');
  ktypa(0); e.api.apoKatopsi(1.5, -3.5, undefined, { tropos: 'enallagi' });
  assert.deepEqual(gids(epilegmena(gegonota)), ['B']);
  ktypa(0); e.api.apoKatopsi(1.5, -3.5);
  assert.deepEqual(gids(epilegmena(gegonota)), ['A'], 'απλό κλικ: νέα επιλογή');
});

test('#263: η επιστροφή του apoKatopsi φέρνει ΟΛΗ την επιλογή (ola, plithos), όπως το συμβάν — η κάτοψη ζωγραφίζει απ’ αυτήν', () => {
  const { e, gegonota, ktypa } = neoCtx();
  ktypa(0); const p1 = e.api.apoKatopsi(1.5, -3.5);
  assert.deepEqual(gids(p1), ['A']);
  ktypa(1); const p2 = e.api.apoKatopsi(5.5, -3.5, undefined, { tropos: 'enallagi' });
  assert.deepEqual(gids(p2), ['A', 'B'], 'Ctrl+κλικ: και τα δύο, όχι μόνο το τελευταίο');
  assert.equal(p2.plithos, 2);
  assert.deepEqual(p2, epilegmena(gegonota), 'ίδιο αντικείμενο με το συμβάν «epilogi»');
  ktypa(1); const p3 = e.api.apoKatopsi(5.5, -3.5, undefined, { tropos: 'enallagi' });
  assert.deepEqual(gids(p3), ['A'], 'Ctrl+κλικ ξανά: βγαίνει, μένει το άλλο');
  ktypa(0); assert.equal(e.api.apoKatopsi(1.5, -3.5, undefined, { tropos: 'enallagi' }), null, 'άδειασε: null, όπως το συμβάν');
});

test('φόρμα θέματος από την κάτοψη: «N στοιχεία» από τα GlobalId της επιλογής, κενό → κείμενο της σελίδας', () => {
  assert.equal(keimenoStoixeion(['A', 'B', 'A']), '2 στοιχεία');
  assert.equal(keimenoStoixeion([]) || 'κανένα στοιχείο 3D: μπαίνει μόνο το σημείο', 'κανένα στοιχείο 3D: μπαίνει μόνο το σημείο');
});

// ΘΕΜ-ΠΙΝΕΖΑ: «Το θέμα «…» έκλεισε — Αναίρεση» (καθαρή λογική της lista_thematon.js)
import { kleinei, minimaKleisimatos, XRONOS_ANAIRESIS } from '../../public/v3/lista_thematon.js';

test('kleinei: μόνο η μετάβαση σε «Κλειστό» από άλλη κατάσταση', () => {
  assert.equal(kleinei({ katastasi: 'Ανοιχτό' }, { katastasi: 'Κλειστό' }), true);
  assert.equal(kleinei({ katastasi: 'Προς έλεγχο' }, { katastasi: 'Κλειστό' }), true);
  assert.equal(kleinei({ katastasi: 'Κλειστό' }, { katastasi: 'Κλειστό' }), false);
  assert.equal(kleinei({ katastasi: 'Κλειστό' }, { katastasi: 'Ανοιχτό' }), false);
  assert.equal(kleinei({ katastasi: 'Ανοιχτό' }, { katastasi: 'Σε εξέλιξη' }), false);
  assert.equal(kleinei(null, { katastasi: 'Κλειστό' }), false);
});

test('minimaKleisimatos: τίτλος στο μήνυμα, κομμένος στους 60 χαρακτήρες', () => {
  assert.equal(minimaKleisimatos({ titlos: 'Ύψος στηθαίου' }), 'Το θέμα «Ύψος στηθαίου» έκλεισε.');
  assert.equal(minimaKleisimatos({ titlos: '' }), 'Το θέμα έκλεισε.');
  const m = minimaKleisimatos({ titlos: 'α'.repeat(100) });
  assert.ok(m.includes('α'.repeat(59) + '…') && !m.includes('α'.repeat(60)));
  assert.equal(XRONOS_ANAIRESIS, 10000);
});
