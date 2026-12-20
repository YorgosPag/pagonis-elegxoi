// ΕΠΙΛ-02 (#134): σύνολο και μέρη — κλικ = σύνολο, Tab/διπλό κλικ = μέρος, Esc = πίσω. Ψεύτικα δεδομένα (κάγκελο, μάρμαρο).
import test from 'node:test';
import assert from 'node:assert/strict';
import { synola, synoloStoixeiou, klik, katevasma, piso, dentroMeron } from '../../public/v3/meri.js';

// 0 τοίχος (μόνος) · 1 κάγκελο (κεφαλή, gid K1) · 2,3,4 ράβδοι του K1 · 5 πλάκα · 6,7 μάρμαρα συνόλου M1 χωρίς κεφαλή
const feats = [
  { n: 'Τοίχος', gid: 'W1' },
  { n: 'Κάγκελο Β1', kod: 'ΚΓ-01', gid: 'K1' },
  { n: 'Ράβδος', gid: 'R1', synolo: 'K1' },
  { n: 'Ράβδος', gid: 'R2', synolo: 'K1' },
  { n: 'Κουπαστή', gid: 'R3', synolo: 'K1' },
  { n: 'Πλάκα', gid: 'S1' },
  { n: 'Μάρμαρο α', gid: 'M1a', synolo: 'M1' },
  { n: 'Μάρμαρο β', gid: 'M1b', synolo: 'M1' },
];
const s = synola(feats);

test('synola: κεφαλή + μέρη με σειρά, σύνολο χωρίς κεφαλή, μόνα στοιχεία απ\' έξω', () => {
  assert.deepEqual([...s.keys()], ['K1', 'M1']);
  assert.deepEqual(s.get('K1'), { kleidi: 'K1', kefali: 1, meri: [2, 3, 4] });
  assert.deepEqual(s.get('M1'), { kleidi: 'M1', kefali: null, meri: [6, 7] });
  assert.equal(synoloStoixeiou(s, 0), null);
  assert.equal(synoloStoixeiou(s, 1).kleidi, 'K1');
  assert.equal(synoloStoixeiou(s, 7).kleidi, 'M1');
  assert.equal(synola(null).size, 0);
  // κεφαλή που δείχνει στον εαυτό της δεν γίνεται μέρος της
  assert.deepEqual(synola([{ gid: 'A', synolo: 'A' }, { gid: 'B', synolo: 'A' }]).get('A').meri, [1]);
});

test('synola: το πεδίο του γονέα το δίνει ο καλών (τίποτα από το όνομα)', () => {
  const s2 = synola([{ n: 'x', p: 'G' }, { n: 'y', p: 'G' }, { n: 'Ράβδος' }], f => f.p ?? null);
  assert.deepEqual(s2.get('G').meri, [0, 1]);
  assert.equal(synola([{ n: 'Ράβδος κάγκελου' }, { n: 'Ράβδος κάγκελου' }]).size, 0);
});

test('klik: σε μέρος ή κεφαλή → όλο το σύνολο· σε μόνο στοιχείο → μόνο αυτό', () => {
  assert.deepEqual(klik(s, 3), { ids: [1, 2, 3, 4], synolo: 'K1', meros: null });
  assert.deepEqual(klik(s, 1), { ids: [1, 2, 3, 4], synolo: 'K1', meros: null });
  assert.deepEqual(klik(s, 6), { ids: [6, 7], synolo: 'M1', meros: null });
  assert.deepEqual(klik(s, 0), { ids: [0], synolo: null, meros: null });
  assert.equal(klik(s, -1), null);
  assert.equal(klik(s, 1.5), null);
});

test('katevasma: διπλό κλικ πάνω σε μέρος → αυτό το μέρος· Tab κυκλικά, Shift+Tab ανάποδα', () => {
  const k = klik(s, 3);
  assert.deepEqual(katevasma(s, k, { id: 3 }), { ids: [3], synolo: 'K1', meros: 3 });
  let t = katevasma(s, k);
  assert.equal(t.meros, 2);
  t = katevasma(s, t); assert.equal(t.meros, 3);
  t = katevasma(s, t); assert.equal(t.meros, 4);
  t = katevasma(s, t); assert.equal(t.meros, 2);
  assert.equal(katevasma(s, k, { vima: -1 }).meros, 4);
  // διπλό κλικ σε μέρος χωρίς προηγούμενη επιλογή: κατεβαίνει κατευθείαν
  assert.deepEqual(katevasma(s, null, { id: 7 }), { ids: [7], synolo: 'M1', meros: 7 });
  // διπλό κλικ στην κεφαλή: πρώτο μέρος
  assert.equal(katevasma(s, k, { id: 1 }).meros, 2);
  // διπλό κλικ σε μέρος ΑΛΛΟΥ συνόλου: πάει σε εκείνο
  assert.deepEqual(katevasma(s, k, { id: 6 }), { ids: [6], synolo: 'M1', meros: 6 });
});

test('katevasma: μόνο στοιχείο ή τίποτα → δεν αλλάζει', () => {
  const k = klik(s, 0);
  assert.deepEqual(katevasma(s, k), k);
  assert.deepEqual(katevasma(s, null, { id: 5 }), { ids: [5], synolo: null, meros: null });
  assert.equal(katevasma(s, null), null);
});

test('piso (Esc): μέρος → σύνολο → τίποτα', () => {
  const m = katevasma(s, klik(s, 2), { id: 4 });
  const sy = piso(s, m);
  assert.deepEqual(sy, { ids: [1, 2, 3, 4], synolo: 'K1', meros: null });
  assert.equal(piso(s, sy), null);
  assert.equal(piso(s, klik(s, 0)), null);
  assert.equal(piso(s, null), null);
});

test('dentroMeron: το σύνολο ως κόμβος με τα μέρη από κάτω, στη θέση του πρώτου του', () => {
  assert.deepEqual(dentroMeron(feats, s), [
    { eidos: 'stoixeio', id: 0 },
    { eidos: 'synolo', kleidi: 'K1', kefali: 1, onoma: 'ΚΓ-01', meri: [2, 3, 4] },
    { eidos: 'stoixeio', id: 5 },
    { eidos: 'synolo', kleidi: 'M1', kefali: null, onoma: 'M1', meri: [6, 7] },
  ]);
  assert.deepEqual(dentroMeron(null, s), []);
});
