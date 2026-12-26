// Η ορατότητα μιας ακμής δεν εξαρτάται από το μήκος της: ίδιο φυλλαράκι ρολού σε δύο πλάτη δίνει τις ίδιες ακμές και την ίδια πυκνότητα.
import assert from 'node:assert/strict';
import { test } from 'node:test';

const { akmesStoixeion, PYKNOTITA_MAX } = await import('../../public/v3/akmes.js');

/**
 * Φυλλαράκι ρολού κατά x, μήκους L: σκαλωτό προφίλ στο yz (βήματα 2 mm, γωνίες 90° ⇒ κάθε σκαλί είναι ακμή, πυκνές παράλληλες).
 * Η πάνω ακμή πάει 1,4 mm πιο έξω στο ένα άκρο (όπως στο μοντέλο): λοξή πλευρά με ίδια πλευρική απόκλιση σε κάθε μήκος.
 */
function fyllaraki(L, x0 = 0) {
  const prof = [];
  for (let i = 0; i <= 6; i++) { prof.push([i * 0.002, i * 0.002]); if (i < 6) prof.push([i * 0.002, (i + 1) * 0.002]); }
  const thesi = [], deiktes = [];
  for (const [i, [y, z]] of prof.entries()) {
    const lox = i === prof.length - 1 ? 0.0014 : 0;
    thesi.push(x0, y, z, x0 + L, y + lox, z);
  }
  for (let i = 0; i + 1 < prof.length; i++) { const a = i * 2, b = a + 1, c = a + 2, d = a + 3; deiktes.push(a, c, d, a, d, b); }
  return { thesi: Float32Array.from(thesi), deiktes: Uint32Array.from(deiktes), fid: new Float32Array(thesi.length / 3).fill(1) };
}

/** Οι ακμές κατά x (κατά μήκος του φυλλαρακιού): πόσες, και πόσες χωρίς πυκνές παράλληλες (pyknotita = ανώτατη = πάντα ορατές). */
function akmesKataX(L) {
  const { thesi, deiktes, fid } = fyllaraki(L), a = akmesStoixeion(thesi, deiktes, fid);
  let oles = 0, aratees = 0;
  for (let i = 0; i < a.fid.length; i += 2) {
    if (Math.abs(a.thesi[i * 3 + 3] - a.thesi[i * 3]) < L / 2) continue;
    oles++; if (a.pyknotita[i] >= PYKNOTITA_MAX) aratees++;
  }
  return { oles, aratees };
}

test('ίδιο φυλλαράκι στα 0,74 μ. και στα 1,52 μ.: ίδιες ακμές και ίδιες αραιές (πάντα ορατές) ακμές', () => {
  const steno = akmesKataX(0.74), fardy = akmesKataX(1.52);
  assert.ok(steno.oles > 5, `το σκαλωτό προφίλ δίνει ακμές κατά x (${steno.oles})`);
  assert.deepEqual(fardy, steno);
});

test('η λοξή πλευρά (1,4 mm σε όλο το μήκος) μένει χωριστή ευθεία σε κάθε μήκος ως 3 μ.', () => {
  for (const L of [0.5, 0.74, 1.0, 1.52, 3]) assert.equal(akmesKataX(L).aratees, 1, `μήκος ${L} μ.`);
});
