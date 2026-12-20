// 3D-ΦΙΝ-01 (#123): το φινίρισμα σβήνει από μακριά μόνο όταν από κάτω/πίσω του υπάρχει βάση.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { kalymmenaFinirismata, KALYPSI_FINIRISMATOS, emvadaOpseon } from '../../public/v3/logiki.js';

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

// #123, πραγματική περίπτωση (ΠΛΑΚΑ_ΕΞΩΣΤΗ_2_04): η φέρουσα πλάκα δεν έχει κάτω όψη· την κάτω όψη την έχει μόνο το χρώμα
// ΤΟΙΧ_ΧΡΩΜΑ_ΕΞΩΣΤΩΝ (φινίρισμα). Εμβαδά όψεων [−x,+x,−y,+y,−z,+z] όπως μετρήθηκαν στο montelo_3d_2.glb.
test('εξώστης χωρίς κάτω όψη στην πλάκα ⇒ το χρώμα από κάτω ΔΕΝ σβήνει (μένει η μόνη κάτω επιφάνεια)', () => {
  const xroma = { id: 146, bb: [-43.972, 2.745, 37.006, -38.762, 3.1, 39.011], finirisma: true, vasi: false, ep: [4, 4, 11.29, 11.29, 5, 5] };
  const plaka04 = { id: 142, bb: [-43.967, 2.85, 37.006, -38.767, 3, 39.006], finirisma: false, vasi: true, ep: [0.5, 0.5, 20.78, 0, 0.5, 0.5] };   // κάτω = 0
  const kremasi = { id: 143, bb: [-43.967, 2.75, 37.006, -38.767, 2.85, 39.006], finirisma: false, vasi: true, ep: [1, 1, 0.9, 0.9, 1, 1] };
  assert.equal(kalymmenaFinirismata([xroma, plaka04, kremasi]).has(146), false);
});

test('εξώστης με πλάκα που έχει και κάτω όψη (π.χ. με τζάμι, ΠΛΑΚΑ_ΕΞΩΣΤΗ_2_11) ⇒ το χρώμα σβήνει από μακριά', () => {
  const xroma = { id: 181, bb: [-35.217, 2.745, 26.501, -29.562, 3.1, 27.806], finirisma: true, vasi: false, ep: [1, 1, 8.16, 8.16, 2, 2] };
  const plaka11 = { id: 177, bb: [-35.217, 2.85, 26.506, -29.567, 3, 27.806], finirisma: false, vasi: true, ep: [0.5, 0.5, 7.33, 7.33, 0.5, 0.5] };
  assert.equal(kalymmenaFinirismata([xroma, plaka11]).has(181), true);
});

test('χωρίς εμβαδά όψεων (παλιά δεδομένα) η συμπεριφορά μένει ίδια', () => {
  assert.equal(kalymmenaFinirismata([dapedo(), plaka()]).has(1), true);
});

test('emvadaOpseon: κύβος 2×2×2 ⇒ 4 m² σε κάθε όψη, ανά id στοιχείου', () => {
  // 8 κορυφές, 12 τρίγωνα (έξω-προς-τα-έξω), όλες με id 7
  const V = [[0,0,0],[2,0,0],[2,2,0],[0,2,0],[0,0,2],[2,0,2],[2,2,2],[0,2,2]];
  const T = [0,2,1, 0,3,2, 4,5,6, 4,6,7, 0,1,5, 0,5,4, 3,6,2, 3,7,6, 0,4,7, 0,7,3, 1,2,6, 1,6,5];
  const pos = { count: 8, getX: k => V[k][0], getY: k => V[k][1], getZ: k => V[k][2] };
  const fid = { getX: () => 7 }, index = { count: T.length, getX: i => T[i] };
  const I = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
  const e = emvadaOpseon(pos, fid, index, I).get(7);
  assert.equal(e.length, 6);
  for (const a of e) assert.ok(Math.abs(a - 4) < 1e-9, `όψη ${a}`);
});
