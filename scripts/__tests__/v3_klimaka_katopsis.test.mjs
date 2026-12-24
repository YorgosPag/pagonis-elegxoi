// ΚΑΤ-ΚΛΙΜ (Γιώργος 22/12/2026): κλίμακα της κάτοψης κατά το ζουμ — γραφική, ονομαστική «≈ 1:100», κούμπωμα ISO 5455,
// βαθμονόμηση οθόνης. Καθαρή λογική, χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ISO_5455, KOUMPIA, PX_ANA_MM_CSS, paronomastis, kontinoteriIso, strogylos, endeixi, mAnaPxGia, syntelestisGia, einaiSti,
  morfiMikous, rabdos, svgRabdou, vathmonomisi, kleidiOthonis, diavaseVathmonomisi, grapseVathmonomisi,
} from '../../public/v3/klimaka_katopsis.js';

const m100 = 100 / (1000 * PX_ANA_MM_CSS);   // μ. ανά px στο 1:100 χωρίς βαθμονόμηση (≈ 0,02646)

test('ΚΑΤ-ΚΛΙΜ ISO 5455: οι τυπικές κλίμακες και τα κουμπιά 1:20 · 1:50 · 1:100 · 1:200 · 1:500', () => {
  assert.deepEqual(ISO_5455, [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000]);
  assert.deepEqual(KOUMPIA, [20, 50, 100, 200, 500]);
  assert.ok(KOUMPIA.every(k => ISO_5455.includes(k)));
  assert.ok(Math.abs(PX_ANA_MM_CSS - 3.7795) < 1e-4, '96 px ανά ίντσα της CSS');
});

test('ΚΑΤ-ΚΛΙΜ ονομαστική: 1:N από μ. ανά px, με ή χωρίς βαθμονόμηση', () => {
  assert.ok(Math.abs(paronomastis(m100) - 100) < 1e-9);
  assert.ok(Math.abs(paronomastis(m100, PX_ANA_MM_CSS * 1.5) - 150) < 1e-9, 'πυκνότερη οθόνη ⇒ το ίδιο ζουμ είναι μικρότερη κλίμακα');
  for (const x of [0, -1, NaN, Infinity, null, undefined, '0.02']) assert.equal(paronomastis(x), null);
  assert.equal(paronomastis(m100, 0), null);
});

test('ΚΑΤ-ΚΛΙΜ ένδειξη: «≈ 1:100», κούμπωμα σε τυπική κλίμακα ως 2 %, αλλιώς 2 σημαντικά ψηφία', () => {
  assert.equal(endeixi(m100), '≈ 1:100');
  assert.equal(endeixi(m100 * 1.019), '≈ 1:100', '1:101,9 → 1:100');
  assert.equal(endeixi(m100 * 0.97), '≈ 1:97');
  assert.equal(endeixi(m100 * 1.5), '≈ 1:150');
  assert.equal(endeixi(m100 * 12.34), '≈ 1:1200');
  assert.equal(endeixi(m100 * 0.5), '≈ 1:50');
  assert.equal(endeixi(m100 / 200), '≈ 2:1', 'μεγέθυνση πέρα από το 1:1');
  assert.equal(endeixi(m100, { vathmonomeni: true }), '1:100', 'με βαθμονόμηση: χωρίς «≈»');
  assert.equal(endeixi(0), '');
  assert.equal(kontinoteriIso(141), 100, 'λογαριθμικά: το όριο 100 / 200 είναι το √20000 ≈ 141,4');
  assert.equal(kontinoteriIso(142), 200);
  assert.equal(kontinoteriIso(150), 200);
  assert.equal(kontinoteriIso(30000), 10000);
  assert.equal(kontinoteriIso(-3), null);
  assert.equal(strogylos(1234), 1200);
  assert.equal(strogylos(1.3), 1.3);
});

test('ΚΑΤ-ΚΛΙΜ κούμπωμα: ο συντελεστής του zoomAt πάει την κάτοψη ακριβώς στο 1:N', () => {
  for (const N of KOUMPIA) {
    const tora = 0.0731, k = syntelestisGia(N, tora);
    assert.ok(Math.abs(paronomastis(tora * k) - N) < 1e-9, `1:${N}`);
    assert.ok(einaiSti(N, tora * k));
    assert.ok(!einaiSti(N, tora * k * 1.01));
  }
  const p = PX_ANA_MM_CSS * 1.25;   // βαθμονομημένη οθόνη
  assert.ok(Math.abs(paronomastis(mAnaPxGia(100, p), p) - 100) < 1e-9);
  assert.equal(syntelestisGia(100, 0), null);
  assert.equal(mAnaPxGia(0), null);
  assert.equal(einaiSti(100, NaN), false);
});

test('ΚΑΤ-ΚΛΙΜ γραφική: στρογγυλό μήκος (1-2-5) που χωρά στα 120 px, σωστά px και τμήματα', () => {
  const r = rabdos(m100);   // 120 px ≈ 3,17 μ.
  assert.deepEqual({ ...r, px: +r.px.toFixed(3) }, { metra: 2, px: +(2 / m100).toFixed(3), tmimata: 2, etiketa: '2 μ.' });
  assert.ok(r.px <= 120 && r.px > 120 / 2.5);
  assert.equal(rabdos(m100 * 2).metra, 5);
  assert.equal(rabdos(m100 * 2).tmimata, 5);
  assert.equal(rabdos(m100 * 4).metra, 10);
  assert.equal(rabdos(0.25 / 120).metra, 0.2, 'ακριβώς στο όριο');
  assert.equal(rabdos(0.003).etiketa, '20 εκ.');
  assert.equal(rabdos(0.1).etiketa, '10 μ.');
  assert.equal(rabdos(30).etiketa, '2 χλμ.');
  for (let m = 1e-4; m < 100; m *= 1.37) {
    const x = rabdos(m);
    assert.ok(x.px <= 120 + 1e-6 && x.px > 120 / 2.5 - 1e-6, `${m}: ${x.px}`);
    assert.ok([1, 2, 5].includes(+String(x.metra).replace(/[0.]/g, '')[0]), `${x.metra}`);
  }
  assert.equal(rabdos(0), null);
  assert.equal(rabdos(m100, 0), null);
});

test('ΚΑΤ-ΚΛΙΜ μήκη στα ελληνικά', () => {
  assert.equal(morfiMikous(0.5), '50 εκ.');
  assert.equal(morfiMikous(0.005), '5 χιλ.');
  assert.equal(morfiMikous(1), '1 μ.');
  assert.equal(morfiMikous(2.5), '2,5 μ.');
  assert.equal(morfiMikous(1500), '1,5 χλμ.');
  assert.equal(morfiMikous(0.3), '30 εκ.', 'όχι 30.000000000000004');
  assert.equal(morfiMikous(-1), '');
});

test('ΚΑΤ-ΚΛΙΜ SVG ράβδου: εναλλάξ γεμάτα / άδεια τμήματα, «0» αριστερά, μήκος δεξιά', () => {
  const r = { metra: 5, px: 100, tmimata: 5, etiketa: '5 μ.' };
  const s = svgRabdou(r);
  assert.equal((s.match(/<rect /g) || []).length, 5);
  assert.equal((s.match(/fill="#0a2540" stroke/g) || []).length, 3);
  assert.equal((s.match(/fill="#ffffff" stroke/g) || []).length, 2);
  assert.match(s, /<text x="8"[^>]*>0<\/text>/);
  assert.match(s, /<text x="108"[^>]*text-anchor="end"[^>]*>5 μ\.<\/text>/);
  assert.equal(svgRabdou(null), '');
});

test('ΚΑΤ-ΚΛΙΜ βαθμονόμηση: μία ανά οθόνη, παράλογες τιμές απορρίπτονται, αποθήκευση / σβήσιμο', () => {
  assert.ok(Math.abs(vathmonomisi(120, 30) - 4) < 1e-12, '120 px της CSS = 30 mm στον χάρακα');
  assert.equal(vathmonomisi(120, 0), null);
  assert.equal(vathmonomisi(120, 1), null, '120 px/mm: παράλογο');
  assert.equal(vathmonomisi(120, 1000), null);
  assert.equal(kleidiOthonis({ width: 1920, height: 1080 }, 1.25), '1920x1080@1.25');
  assert.equal(kleidiOthonis(null, undefined), '0x0@1');
  const mnimi = new Map(), ap = { getItem: k => (mnimi.has(k) ? mnimi.get(k) : null), setItem: (k, v) => mnimi.set(k, String(v)) };
  assert.equal(diavaseVathmonomisi(ap, 'A'), null);
  assert.equal(grapseVathmonomisi(ap, 'A', 4), true);
  assert.equal(grapseVathmonomisi(ap, 'B', 3.5), true);
  assert.equal(diavaseVathmonomisi(ap, 'A'), 4);
  assert.equal(diavaseVathmonomisi(ap, 'B'), 3.5);
  assert.equal(grapseVathmonomisi(ap, 'A', 500), false, 'παράλογο: δεν γράφεται');
  assert.equal(diavaseVathmonomisi(ap, 'A'), 4);
  assert.equal(grapseVathmonomisi(ap, 'A', null), true);
  assert.equal(diavaseVathmonomisi(ap, 'A'), null);
  assert.equal(diavaseVathmonomisi(ap, 'B'), 3.5, 'η άλλη οθόνη μένει');
  mnimi.set('kat-klim:vathmonomisi', '{χαλασμένο');
  assert.equal(diavaseVathmonomisi(ap, 'B'), null);
  assert.equal(grapseVathmonomisi(ap, 'C', 4), true, 'χαλασμένο JSON: ξαναγράφεται');
  assert.equal(diavaseVathmonomisi(null, 'A'), null);
  assert.equal(grapseVathmonomisi(null, 'A', 4), false);
  const kleisto = { getItem() { throw new Error('ιδιωτική περιήγηση'); }, setItem() { throw new Error('γεμάτο'); } };
  assert.equal(diavaseVathmonomisi(kleisto, 'A'), null);
  assert.equal(grapseVathmonomisi(kleisto, 'A', 4), false);
});
