// 3D-ZOOM-01 (#47, κατόψεις 2D): κοινό ζουμ των κατόψεων SVG (public/v3/zoom_katopsis.js), χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RODELA, ORIA_ZOOM_2D, PARATHYRO_PX, syntelestisRodelas, zoomSeSimeio, parathyroZoom, einaiParathyro, estiasiSeKouti, PERITHORIO_ESTIASIS } from '../../public/v3/zoom_katopsis.js';

const konta = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const thesiOthonis = (vb, p) => [(p[0] - vb[0]) / vb[2], (p[1] - vb[1]) / vb[3]];   // κλάσμα της οθόνης όπου φαίνεται το p

test('προεπιλογές: παράμετροι με τιμές, παγωμένες', () => {
  assert.deepEqual({ ...RODELA }, { vima: 0.15, anaDonti: 100, megistaDontia: 1 });
  assert.deepEqual({ ...ORIA_ZOOM_2D }, { elaxisto: 0.1, megisto: 5000 });
  assert.equal(PARATHYRO_PX, 6);
  assert.ok(Object.isFrozen(RODELA) && Object.isFrozen(ORIA_ZOOM_2D));
});

test('ροδέλα: βήμα ανάλογο του deltaY, κομμένο σε ένα δόντι, συμμετρικό', () => {
  assert.equal(syntelestisRodelas(0), 1);
  assert.equal(syntelestisRodelas(NaN), 1);
  konta(syntelestisRodelas(100), Math.exp(0.15));
  konta(syntelestisRodelas(-100), Math.exp(-0.15));
  konta(syntelestisRodelas(100) * syntelestisRodelas(-100), 1);   // μέσα + έξω = ίδια όψη
  konta(syntelestisRodelas(-10), Math.exp(-0.015));               // touchpad: μικρό βήμα
  konta(syntelestisRodelas(-1000), Math.exp(-0.15));              // όχι άλμα
  konta(syntelestisRodelas(-3, 1), Math.exp(-0.15 * 0.99));       // deltaMode γραμμές
  konta(syntelestisRodelas(1, 2), Math.exp(0.15));                // deltaMode σελίδες
  konta(syntelestisRodelas(-100, 0, { vima: 0.3, anaDonti: 50, megistaDontia: 2 }), Math.exp(-0.6));
  assert.ok(syntelestisRodelas(-100) < 1 && syntelestisRodelas(100) > 1);
});

test('ζουμ προς σημείο: το σημείο μένει στην ίδια θέση της οθόνης', () => {
  const vb = [0, -20, 40, 30], p = [10, -5];
  const n = zoomSeSimeio(vb, p, 0.5);
  assert.deepEqual(thesiOthonis(n, p), thesiOthonis(vb, p));
  konta(n[2], 20); konta(n[3], 15);
  // χωρίς σημείο: γύρω από το κέντρο
  const c = zoomSeSimeio(vb, null, 2);
  konta(c[0] + c[2] / 2, 20); konta(c[1] + c[3] / 2, -5);
});

test('συνεχές ζουμ προς σημείο: πλησιάζει ομαλά ως το όριο, χωρίς άλμα, και σταματά εκεί', () => {
  let vb = [0, 0, 100, 60]; const p = [33, 21];
  let proigoumeno = vb[2];
  for (let i = 0; i < 200; i++) {
    vb = zoomSeSimeio(vb, p, syntelestisRodelas(-100));
    assert.ok(vb[2] <= proigoumeno && vb[2] >= ORIA_ZOOM_2D.elaxisto - 1e-12, `βήμα ${i}: ${vb[2]}`);
    assert.ok(vb[2] >= proigoumeno * Math.exp(-0.15) - 1e-12, 'κανένα βήμα μεγαλύτερο από ένα δόντι');
    konta(thesiOthonis(vb, p)[0], 0.33, 1e-9);
    proigoumeno = vb[2];
  }
  konta(vb[2], ORIA_ZOOM_2D.elaxisto, 1e-12);
  assert.deepEqual(zoomSeSimeio(vb, p, 0.5), vb);   // στο όριο: καμία αλλαγή
  assert.ok(zoomSeSimeio(vb, p, 2)[2] > vb[2]);      // προς τα έξω: ελεύθερα
});

test('όριο μακρινού ζουμ και όρια ως παράμετροι (μονάδες της σελίδας)', () => {
  const vb = [0, 0, 4000, 3000];
  const n = zoomSeSimeio(vb, [0, 0], 2);
  konta(n[2], 5000);
  assert.deepEqual(zoomSeSimeio(n, [0, 0], 2), n);
  const melEk = { elaxisto: 80, megisto: 2400 };   // η «Κάτοψη μελέτης» σε εκ.
  konta(zoomSeSimeio([0, 0, 100, 90], [50, 45], 0.5, melEk)[2], 80);
  konta(zoomSeSimeio([0, 0, 2000, 1800], [0, 0], 2, melEk)[2], 2400);
  // ήδη έξω από τα όρια (π.χ. «Όλο» σε τεράστιο οικόπεδο): δεν πηδά πίσω· απλώς δεν πάει πιο έξω
  assert.deepEqual(zoomSeSimeio([0, 0, 9000, 9000], [0, 0], 1.2), [0, 0, 9000, 9000]);
  assert.ok(zoomSeSimeio([0, 0, 9000, 9000], [0, 0], 0.8)[2] < 9000);
});

test('ζουμ προς σημείο: άκυρη είσοδος', () => {
  assert.equal(zoomSeSimeio(null, [0, 0], 0.5), null);
  assert.deepEqual(zoomSeSimeio([0, 0, 0, 1], [0, 0], 0.5), [0, 0, 0, 1]);
  assert.deepEqual(zoomSeSimeio([0, 0, 10, 10], [0, 0], 0), [0, 0, 10, 10]);
  assert.deepEqual(zoomSeSimeio([0, 0, 10, 10], [0, 0], NaN), [0, 0, 10, 10]);
});

test('παράθυρο ζουμ: ίδιο κέντρο, χωρά ολόκληρο, με την αναλογία της οθόνης', () => {
  // φαρδύ ορθογώνιο σε οθόνη 2:1
  let n = parathyroZoom([0, 0], [10, 2], 2);
  assert.deepEqual(n, [0, -1.5, 10, 5]);
  // ψηλό ορθογώνιο, γωνίες ανάποδα
  n = parathyroZoom([4, 10], [2, 0], 2);
  konta(n[2], 20); konta(n[3], 10); konta(n[0] + n[2] / 2, 3); konta(n[1] + n[3] / 2, 5);
  assert.ok(n[0] <= 2 && n[0] + n[2] >= 4 && n[1] <= 0 && n[1] + n[3] >= 10);
  // πολύ μικρό: τηρεί το ελάχιστο πλάτος
  n = parathyroZoom([1, 1], [1.01, 1.01], 1);
  konta(n[2], ORIA_ZOOM_2D.elaxisto); konta(n[0] + n[2] / 2, 1.005);
  // άκυρα
  assert.equal(parathyroZoom([0, 0], [1, 1], 0), null);
  assert.equal(parathyroZoom([0, 0], [1, NaN], 1), null);
  assert.equal(parathyroZoom(null, [1, 1], 1), null);
});

test('παράθυρο ή κλικ', () => {
  assert.equal(einaiParathyro(7, 7), true);
  assert.equal(einaiParathyro(-7, 20), true);
  assert.equal(einaiParathyro(6, 50), false);
  assert.equal(einaiParathyro(50, 3), false);
  assert.equal(einaiParathyro(3, 3, 2), true);
});

test('«Εστίαση» (F) στο επιλεγμένο: γεμίζει την προβολή με περιθώριο, ίδιο κέντρο, μέσα στα όρια', () => {
  assert.equal(PERITHORIO_ESTIASIS, 0.15);
  // εξώστης 4 × 1 μ. σε οθόνη 2:1: πλάτος 4 + 2·0,6 = 5,2 (το ύψος 1,3·2 = 2,6 χωρά)
  let n = estiasiSeKouti([10, 20, 4, 1], 2);
  konta(n[2], 5.2); konta(n[3], 2.6); konta(n[0] + n[2] / 2, 12); konta(n[1] + n[3] / 2, 20.5);
  assert.ok(n[0] < 10 && n[0] + n[2] > 14 && n[1] < 20 && n[1] + n[3] > 21);   // όλο το στοιχείο μέσα, με αέρα
  // ψηλός χώρος σε φαρδιά οθόνη: κρατά το ύψος
  n = estiasiSeKouti([0, 0, 2, 10], 2, 0);
  konta(n[3], 10); konta(n[2], 20);
  // σημείο (w = h = 0): το ελάχιστο πλάτος, όχι άπειρο ζουμ
  n = estiasiSeKouti([5, 5, 0, 0], 1);
  konta(n[2], ORIA_ZOOM_2D.elaxisto); konta(n[0] + n[2] / 2, 5);
  // τεράστιο: κόβεται στο μέγιστο
  n = estiasiSeKouti([0, 0, 1e6, 1e6], 1);
  konta(n[2], ORIA_ZOOM_2D.megisto);
  // άκυρα
  assert.equal(estiasiSeKouti(null, 1), null);
  assert.equal(estiasiSeKouti([0, 0, -1, 1], 1), null);
  assert.equal(estiasiSeKouti([0, 0, 1, NaN], 1), null);
  assert.equal(estiasiSeKouti([0, 0, 1, 1], 0), null);
});
