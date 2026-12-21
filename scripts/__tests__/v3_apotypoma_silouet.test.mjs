// ΑΠΟΤ-02 (21/12/2026): σιλουέτα του επιλεγμένου στοιχείου 3D στην κάτοψη, όπως Revit / ArchiCAD: περίγραμμα της ΕΝΩΣΗΣ της
// οριζόντιας προβολής, ομοιόμορφο γέμισμα (fill-rule nonzero), χωρίς εσωτερικές ακμές τριγωνισμού. Συνθετικά πλέγματα, χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { trigonaStoixeion, enosiTrigonon, apotypomaStoixeiou, svgApotypomaton, ORIO_STOIXEION } from '../../public/v3/apotypoma_3d.js';

const attr = (arr, size) => ({ count: arr.length / size, getX: i => arr[i * size], getY: i => arr[i * size + 1], getZ: i => arr[i * size + 2] });
const plegma = (...k) => ({ position: attr(k.flatMap(x => x.pos), 3), fid: attr(k.flatMap(x => x.fid), 1), index: null, matrix: null });

/**
 * Πρίσμα πάνω σε πολύγωνο της ΚΑΤΟΨΗΣ (x, y), κυρτό, αριστερόστροφο. 3D: x = x, z = −y, ύψος Y από `kato(p)` ως `pano`.
 * kato = αριθμός ή συνάρτηση του σημείου (λοξή κάτω όψη, όπως το σκαλί με την πλάκα από κάτω). anapoda = όλα τα τρίγωνα ανάποδα.
 */
function prisma(poly, kato, pano, fid, { anapoda = false, xorisPanoKato = false } = {}) {
  const h = typeof kato === 'function' ? kato : () => kato;
  const P = (p, y) => [p[0], y, -p[1]], tr = [];
  if (!xorisPanoKato) for (let i = 1; i + 1 < poly.length; i++) {
    tr.push([P(poly[0], pano), P(poly[i + 1], pano), P(poly[i], pano)]);            // πάνω (κάθετο +Y)
    tr.push([P(poly[0], h(poly[0])), P(poly[i], h(poly[i])), P(poly[i + 1], h(poly[i + 1]))]);   // κάτω
  }
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    tr.push([P(a, h(a)), P(b, h(b)), P(b, pano)], [P(a, h(a)), P(b, pano), P(a, pano)]);
  }
  const t = anapoda ? tr.map(x => [...x].reverse()) : tr;
  const pos = t.flat(2);
  return { pos, fid: new Array(pos.length / 3).fill(fid) };
}

/** Αριθμός περιέλιξης του σημείου ως προς τους βρόχους (όπως το fill-rule nonzero). */
function perielixi(p, vroxoi) {
  let w = 0;
  for (const v of vroxoi) for (let i = 0; i < v.length; i++) {
    const a = v[i], b = v[(i + 1) % v.length], c = (b[0] - a[0]) * (p[1] - a[1]) - (p[0] - a[0]) * (b[1] - a[1]);
    if (a[1] <= p[1]) { if (b[1] > p[1] && c > 0) w++; } else if (b[1] <= p[1] && c < 0) w--;
  }
  return w;
}
const emvado = v => v.reduce((s, a, i) => { const b = v[(i + 1) % v.length]; return s + (a[0] * b[1] - b[0] * a[1]) / 2; }, 0);
const mikos = akmes => akmes.reduce((s, e) => s + Math.hypot(e[2] - e[0], e[3] - e[1]), 0);
const konta = (a, b, e = 1e-6) => Math.abs(a - b) < e;

test('ΑΠΟΤ-02 σκάλα με σφήνες: σκαλί (λοξή κάτω όψη) + πάτημα (ανάποδη φορά) → γεμάτα, όχι «άδεια» σκαλοπάτια ή τρίγωνα', () => {
  // σφήνα (τραπέζιο στην κάτοψη, φαρδαίνει προς τα έξω), όπως ΣΚΑΛΙ_5_04: σκυρόδεμα με λοξή κάτω όψη και πάτημα 3 εκ. με μύτη 2 εκ.
  const sfina = [[0, 0], [1.2, 0], [1.2, 0.5], [0, 0.12]];
  const mytI = [[-0.02, 0], [1.2, 0], [1.2, 0.52], [-0.02, 0.12]];
  const skali = prisma(sfina, p => 12.45 + 0.2 * p[1], 12.82, 1);
  const patima = prisma(mytI, 12.82, 12.85, 2, { anapoda: true });
  const rixti = prisma([[0, 0], [1.2, 0], [1.2, 0.02], [0, 0.02]], 12.66, 12.82, 3);
  const tr = trigonaStoixeion([plegma(skali, patima, rixti)], [1, 2, 3]);
  const ap = [1, 2, 3].map(id => apotypomaStoixeiou(tr.get(id)));
  for (const a of ap) {
    assert.equal(a.pigi, 'geometria');
    assert.equal(a.gemisma.length, 1, 'ένας βρόχος ανά στοιχείο');
    assert.ok(emvado(a.gemisma[0]) > 0, 'ο βρόχος είναι αριστερόστροφος, ό,τι κι αν είναι η φορά των τριγώνων');
    assert.equal(a.akmes.length, 4, 'μόνο το περίγραμμα: καμία διαγώνιος τριγωνισμού');
  }
  assert.ok(konta(emvado(ap[0].gemisma[0]), emvado(sfina)), 'εμβαδό σκαλιού = εμβαδό σφήνας');
  // το κοινό path (όλα τα στοιχεία μαζί): σε κάθε σημείο του σκαλοπατιού η περιέλιξη είναι ≥ 1 → γεμάτο
  const ola = ap.flatMap(a => a.gemisma);
  for (const p of [[0.6, 0.15], [1.1, 0.45], [0.05, 0.06], [0.6, 0.01]]) assert.ok(perielixi(p, ola) >= 1, `γεμάτο στο ${p}`);
  assert.equal(perielixi([0.1, 0.4], ola), 0, 'έξω από τη σφήνα: κενό');
});

test('ΑΠΟΤ-02 πλάκα με τρύπα (κορυφές «Τ»): εξωτερικό αριστερόστροφα + τρύπα δεξιόστροφα, η τρύπα μένει κενή', () => {
  // πλάκα 10 × 8 με άνοιγμα 2 × 2, από 4 ορθογώνια: τα κάτω/πάνω «περνούν» κάτω από τις κορυφές των πλαϊνών (σημεία Τ)
  const k = [[[0, 0], [10, 0], [10, 3], [0, 3]], [[0, 5], [10, 5], [10, 8], [0, 8]], [[0, 3], [4, 3], [4, 5], [0, 5]], [[6, 3], [10, 3], [10, 5], [6, 5]]];
  const m = plegma(...k.map(p => prisma(p, -0.25, 0, 7)));
  const a = apotypomaStoixeiou(trigonaStoixeion([m], [7]).get(7));
  assert.equal(a.pigi, 'geometria');
  assert.equal(a.gemisma.length, 2, 'εξωτερικό + τρύπα');
  const E = a.gemisma.map(emvado).sort((x, y) => x - y);
  assert.ok(konta(E[0], -4) && konta(E[1], 80), `εμβαδά ${E}`);
  assert.equal(perielixi([5, 4], a.gemisma), 0, 'η τρύπα κενή (nonzero)');
  assert.equal(perielixi([2, 4], a.gemisma), 1, 'η πλάκα γεμάτη, χωρίς ραφές');
  assert.ok(konta(mikos(a.akmes), 36 + 8), `μήκος περιγράμματος ${mikos(a.akmes)} (36 + 8)`);
  assert.equal(a.akmes.length, 8, 'οι ακμές της ίδιας ευθείας ενώνονται');
  const s = svgApotypomaton([a]);
  assert.equal((s.gemisma.match(/M/g) || []).length, 2);
  assert.equal((s.akmes.match(/M/g) || []).length, 8);
});

test('ΑΠΟΤ-02 κατακόρυφος τοίχος: λεπτό περίγραμμα, όχι κενό· χωρίς πάνω/κάτω όψη → κυρτό περίβλημα (λεπτό)', () => {
  const toixos = prisma([[0, 0], [4, 0], [4, 0.1], [0, 0.1]], 0, 3, 5);
  const a = apotypomaStoixeiou(trigonaStoixeion([plegma(toixos)], [5]).get(5));
  assert.equal(a.pigi, 'geometria');
  assert.equal(a.akmes.length, 4);
  assert.ok(konta(emvado(a.gemisma[0]), 0.4), 'εμβαδό 4 × 0,10');
  // μόνο πλευρικές (κατακόρυφες) όψεις: μηδενικό εμβαδό στην κάτοψη → τα κατακόρυφα τρίγωνα πέφτουν, μένει το κυρτό περίβλημα
  const kelyfos = prisma([[0, 0], [4, 0], [4, 0.1], [0, 0.1]], 0, 3, 6, { xorisPanoKato: true });
  const tr = trigonaStoixeion([plegma(kelyfos)], [6]).get(6);
  assert.equal(tr.trigona.length, 0, 'κατακόρυφα τρίγωνα: κανένα');
  const b = apotypomaStoixeiou(tr);
  assert.equal(b.pigi, 'kyrto');
  assert.ok(b.akmes.length >= 4 && konta(mikos(b.akmes), 8.2), `λεπτό ορθογώνιο, μήκος ${mikos(b.akmes)}`);
});

test('ΑΠΟΤ-02 ένωση: επικαλυπτόμενα τρίγωνα, ίδιο τρίγωνο δύο φορές, εκφυλισμένα, σχήμα Γ', () => {
  // δύο τετράγωνα που επικαλύπτονται κατά το μισό → ένα περίγραμμα 3 × 2 (μήκος 10)
  const q = (x0, y0, x1, y1) => [[[x0, y0], [x1, y0], [x1, y1]], [[x0, y0], [x1, y1], [x0, y1]]];
  const e = enosiTrigonon([...q(0, 0, 2, 2), ...q(1, 0, 3, 2), ...q(1, 0, 3, 2), [[0, 0], [1, 0], [2, 0]]]);
  assert.equal(e.vroxoi.length, 1);
  assert.ok(konta(emvado(e.vroxoi[0]), 6));
  assert.equal(e.akmes.length, 4);
  assert.ok(konta(mikos(e.akmes), 10));
  // Γ: 3 τετράγωνα → 6 ακμές
  const g = enosiTrigonon([...q(0, 0, 1, 1), ...q(1, 0, 2, 1), ...q(0, 1, 1, 2)]);
  assert.equal(g.akmes.length, 6);
  assert.ok(konta(emvado(g.vroxoi[0]), 3));
  assert.deepEqual(enosiTrigonon([]), { vroxoi: [], akmes: [] });
  assert.deepEqual(enosiTrigonon([[[0, 0], [1, 1], [2, 2]]]), { vroxoi: [], akmes: [] });
});

test(`ΑΠΟΤ-02 ταχύτητα: ${ORIO_STOIXEION} στοιχεία × 100 τρίγωνα σε λίγο χρόνο`, () => {
  const k = [];
  for (let i = 0; i < ORIO_STOIXEION; i++) {
    const n = 16, poly = Array.from({ length: n }, (_, j) => [i % 20 + 0.4 * Math.cos(2 * Math.PI * j / n), Math.floor(i / 20) + 0.4 * Math.sin(2 * Math.PI * j / n)]);
    k.push(prisma(poly, 0, 3, i), prisma(poly.map(p => [p[0] + 0.1, p[1]]), 0, 1, i));
  }
  const t0 = performance.now();
  const tr = trigonaStoixeion([plegma(...k)], Array.from({ length: ORIO_STOIXEION }, (_, i) => i));
  const ap = [...tr.values()].map(x => apotypomaStoixeiou(x));
  const ms = performance.now() - t0;
  assert.equal(ap.length, ORIO_STOIXEION);
  assert.ok(ap.every(a => a.pigi === 'geometria' && a.gemisma.length === 1), 'ένας βρόχος ανά στοιχείο');
  assert.ok(ms < 3000, `${ms.toFixed(0)} ms`);
});
