// ΚΑΤ-ΚΛΙΜ (#434): κλίμακα της κάτοψης κατά το ζουμ — γραφική κλίμακα, «≈ 1:100», τυπικές ISO 5455.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ISO5455, MM_ANA_PX, RAVDOS_MAX_PX, RAVDOS_MIN_PX, akrivis, endeixi, etiketaMikous, koubomaIso, metraAnaPxGia, morfiParonomasti,
  paronomastis, ravdos, svgRavdou, vbGiaKlimaka,
} from '../../public/v3/klimaka_katopsis.js';

const kontá = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e * Math.max(1, Math.abs(b)), `${a} ≉ ${b}`);

test('ISO 5455: οι τυπικές κλίμακες σμίκρυνσης 1-2-5 από 1:1 ως 1:10000', () => {
  assert.deepEqual([...ISO5455], [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000]);
  assert.ok(Object.isFrozen(ISO5455));
  kontá(MM_ANA_PX, 0.2645833333);
});

test('παρονομαστής: 1 CSS px = 26,46 mm πραγματικά ⇔ 1:100· αντίστροφο ακριβές', () => {
  kontá(paronomastis(0.026458333333), 100, 1e-6);
  kontá(paronomastis(metraAnaPxGia(50)), 50);
  kontá(metraAnaPxGia(paronomastis(0.0123)), 0.0123);
  for (const v of [0, -1, NaN, Infinity, null, undefined, '1']) assert.equal(paronomastis(v), 0, String(v));
  for (const v of [0, -5, NaN, null]) assert.equal(metraAnaPxGia(v), 0, String(v));
});

test('κούμπωμα: πλησιέστερη τυπική σε λογαριθμική απόσταση', () => {
  assert.equal(koubomaIso(100), 100);
  assert.equal(koubomaIso(70), 50);
  assert.equal(koubomaIso(71), 100, '√5000 ≈ 70,7 είναι το όριο 1:50 / 1:100');
  assert.equal(koubomaIso(140), 100);
  assert.equal(koubomaIso(150), 200, '√20000 ≈ 141,4');
  assert.equal(koubomaIso(0.3), 1, 'κάτω από 1:1 μένει 1:1');
  assert.equal(koubomaIso(1e6), 10000, 'πάνω από 1:10000 μένει 1:10000');
  assert.equal(koubomaIso(33, [20, 50]), 50, 'άλλη λίστα');
  for (const v of [0, -3, NaN, null]) assert.equal(koubomaIso(v), 0, String(v));
  assert.equal(koubomaIso(100, []), 0);
});

test('ένδειξη: «≈ 1:N» με ελληνικό διαχωριστικό χιλιάδων· «1:N» όταν είναι ακριβής· κενό χωρίς κλίμακα', () => {
  assert.equal(endeixi(metraAnaPxGia(100)), '1:100', 'ακριβώς 1:100 (π.χ. μετά από επιλογή στη λίστα)');
  assert.equal(endeixi(metraAnaPxGia(100.4)), '1:100', 'μέσα στην ανοχή στρογγυλέματος');
  assert.equal(endeixi(metraAnaPxGia(101)), '≈ 1:100');
  assert.equal(endeixi(metraAnaPxGia(87)), '≈ 1:100');
  assert.equal(endeixi(metraAnaPxGia(60)), '≈ 1:50');
  assert.equal(endeixi(metraAnaPxGia(1200)), '≈ 1:1.000');
  assert.equal(endeixi(metraAnaPxGia(12000)), '≈ 1:10.000');
  assert.equal(akrivis(metraAnaPxGia(50), 50), true);
  assert.equal(akrivis(metraAnaPxGia(52), 50), false);
  assert.equal(akrivis(0, 50), false);
  assert.equal(akrivis(metraAnaPxGia(50), 0), false);
  assert.equal(endeixi(0), '');
  assert.equal(morfiParonomasti(2000), '2.000');
  assert.equal(morfiParonomasti(20), '20');
});

test('ετικέτα μήκους: cm / m / km με δεκαδικό κόμμα', () => {
  assert.equal(etiketaMikous(0.5), '50 cm');
  assert.equal(etiketaMikous(0.02), '2 cm');
  assert.equal(etiketaMikous(1), '1 m');
  assert.equal(etiketaMikous(20), '20 m');
  assert.equal(etiketaMikous(2000), '2 km');
  assert.equal(etiketaMikous(0), '');
  assert.equal(etiketaMikous(NaN), '');
});

test('ράβδος: στρογγυλό μήκος 1-2-5 × 10ⁿ, μέσα στα όρια px, σε κάθε ζουμ', () => {
  for (let mpp = 1e-4; mpp < 50; mpp *= 1.07) {
    const r = ravdos(mpp);
    assert.ok(r, String(mpp));
    assert.ok(r.px <= RAVDOS_MAX_PX + 1e-6, `${mpp}: ${r.px}`);
    assert.ok(r.px >= RAVDOS_MAX_PX / 2.5 - 1e-6 && r.px >= RAVDOS_MIN_PX - 1e-6, `${mpp}: ${r.px} px`);
    const m = r.metra / 10 ** Math.floor(Math.log10(r.metra) + 1e-12);
    assert.ok([1, 2, 5].some(p => Math.abs(m - p) < 1e-9), `${r.metra}`);
    kontá(r.px, r.metra / mpp);
    assert.equal(r.mikri, false);
  }
});

test('ράβδος: τμήματα και ετικέτα ανά μήκος', () => {
  const r1 = ravdos(0.1);   // 15 m χωρούν σε 150 px → 10 m
  assert.deepEqual([r1.metra, r1.tmimata, r1.etiketa], [10, 5, '10 m']);
  kontá(r1.px, 100);
  const r2 = ravdos(0.04);  // 6 m → 5 m
  assert.deepEqual([r2.metra, r2.tmimata, r2.etiketa], [5, 5, '5 m']);
  const r3 = ravdos(0.015); // 2,25 m → 2 m
  assert.deepEqual([r3.metra, r3.tmimata, r3.etiketa], [2, 4, '2 m']);
  const r4 = ravdos(0.003); // 0,45 m → 20 cm
  assert.deepEqual([r4.metra, r4.etiketa], [0.2, '20 cm']);
  assert.equal(ravdos(0.1, { maxPx: 100 }).metra, 10, 'ακριβώς στο όριο');
  assert.equal(ravdos(0.1, { minPx: 120 }).mikri, true);
  for (const v of [0, -1, NaN, null]) assert.equal(ravdos(v), null, String(v));
  assert.equal(ravdos(0.1, { maxPx: 0 }), null);
});

test('SVG της ράβδου: εναλλάξ τμήματα, «0» και ετικέτα', () => {
  const s = svgRavdou(ravdos(0.1));
  assert.match(s, /^<svg [^>]*aria-hidden="true">/);
  assert.equal((s.match(/<rect /g) || []).length, 5);
  assert.equal((s.match(/fill="#0a2540" stroke/g) || []).length, 3);
  assert.match(s, />0<\/text>/);
  assert.match(s, />10 m<\/text>/);
  assert.equal(svgRavdou(null), '');
});

test('ζουμ σε κλίμακα: ίδιο κέντρο, ίδιος λόγος, ακριβής κλίμακα με preserveAspectRatio meet', () => {
  const vb = [10, -40, 40, 20], pxW = 800, pxH = 600;
  const n = vbGiaKlimaka(vb, pxW, pxH, 100);
  kontá(n[0] + n[2] / 2, 30); kontá(n[1] + n[3] / 2, -30);
  kontá(n[2] / n[3], 2);
  kontá(paronomastis(Math.max(n[2] / pxW, n[3] / pxH)), 100);
  const ps = vbGiaKlimaka([0, 0, 10, 30], 800, 600, 50);   // ψηλό vb: δεσμεύει το ύψος
  kontá(paronomastis(Math.max(ps[2] / 800, ps[3] / 600)), 50);
  assert.equal(vbGiaKlimaka(vb, 0, 600, 100), null);
  assert.equal(vbGiaKlimaka(vb, 800, 600, 0), null);
  assert.equal(vbGiaKlimaka([0, 0, 0, 1], 800, 600, 100), null);
  assert.equal(vbGiaKlimaka([0, 0, NaN, 1], 800, 600, 100), null);
  assert.equal(vbGiaKlimaka(null, 800, 600, 100), null);
});
