// 3D-ΦΙΝ-01 (#123): το φινίρισμα σβήνει από μακριά μόνο όταν από κάτω/πίσω του υπάρχει βάση.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { kalymmenaFinirismata, KALYPSI_FINIRISMATOS } from '../../public/v3/logiki.js';

// y = ύψος. Δάπεδο μπαλκονιού 3×2 μ., πάχους 2 εκ., στο ύψος 3,00.
const dapedo = (extra = {}) => ({ id: 1, bb: [0, 3, 0, 3, 3.02, 2], finirisma: true, vasi: false, ...extra });
const plaka = (extra = {}) => ({ id: 2, bb: [0, 2.8, 0, 3, 3, 2], finirisma: false, vasi: true, ...extra });

test('δάπεδο με πλάκα από κάτω ⇒ σβήνει από μακριά', () => {
  assert.deepEqual([...kalymmenaFinirismata([dapedo(), plaka()])], [1]);
});

test('δάπεδο χωρίς πλάκα (μπαλκόνι διάφανο) ⇒ μένει πάντα ορατό', () => {
  assert.deepEqual([...kalymmenaFinirismata([dapedo()])], []);
});

test('πλάκα που καλύπτει λιγότερο από 80 % ⇒ μένει ορατό· ακριβώς 80 % ⇒ σβήνει', () => {
  assert.equal(kalymmenaFinirismata([dapedo(), plaka({ bb: [0, 2.8, 0, 3, 3, 1.5] })]).has(1), false);   // 75 %
  assert.equal(kalymmenaFinirismata([dapedo(), plaka({ bb: [0, 2.8, 0, 3, 3, 1.6] })]).has(1), true);    // 80 %
});

test('πλάκα πιο μακριά από 0,30 μ. κάθετα ⇒ δεν καλύπτει· στα 0,30 ⇒ καλύπτει', () => {
  assert.equal(kalymmenaFinirismata([dapedo(), plaka({ bb: [0, 2.3, 0, 3, 2.69, 2] })]).has(1), false);   // κενό 0,31
  assert.equal(kalymmenaFinirismata([dapedo(), plaka({ bb: [0, 2.3, 0, 3, 2.7, 2] })]).has(1), true);     // κενό 0,30
});

test('άλλο φινίρισμα (όχι βάση) από κάτω δεν καλύπτει', () => {
  assert.equal(kalymmenaFinirismata([dapedo(), plaka({ vasi: false, finirisma: true })]).has(1), false);
});

test('το ίδιο στοιχείο με στρώση βάσης (τοίχος με σοβά) ⇒ σβήνει', () => {
  assert.equal(kalymmenaFinirismata([dapedo({ vasi: true })]).has(1), true);
});

test('κατακόρυφο φινίρισμα (σοβάς τοίχου) καλύπτεται από τον τοίχο πίσω του, όχι από πλάκα που το αγγίζει στην άκρη', () => {
  const soba = { id: 5, bb: [0, 0, 0, 4, 3, 0.02], finirisma: true, vasi: false };
  const toixos = { id: 6, bb: [0, 0, -0.2, 4, 3, 0], finirisma: false, vasi: true };
  assert.equal(kalymmenaFinirismata([soba, toixos]).has(5), true);
  const plakaSteAkri = { id: 7, bb: [0, 2.8, 0, 4, 3, 2], finirisma: false, vasi: true };   // ακουμπά μόνο στην πάνω ακμή
  assert.equal(kalymmenaFinirismata([soba, plakaSteAkri]).has(5), false);
});

test('άκυρο κουτί ⇒ ποτέ δεν σβήνει (το μόνο ασφαλές)', () => {
  assert.equal(kalymmenaFinirismata([dapedo({ bb: null }), plaka()]).has(1), false);
  assert.equal(kalymmenaFinirismata([dapedo({ bb: [0, 3, 0, NaN, 3.02, 2] }), plaka()]).has(1), false);
});

test('οι προεπιλογές είναι 80 % και 0,30 μ.', () => {
  assert.deepEqual({ ...KALYPSI_FINIRISMATOS }, { epikalypsi: 0.8, apostasi: 0.30 });
});
