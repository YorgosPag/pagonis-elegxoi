// ΕΠΙΛ-02 (#134): σύνολο και μέρη — κλικ = σύνολο, Tab/διπλό κλικ = ένα επίπεδο μέσα, Esc = ένα πίσω. Ψεύτικα δεδομένα.
import test from 'node:test';
import assert from 'node:assert/strict';
import { synola, synoloStoixeiou, rizaStoixeiou, olaTou, klik, katevasma, piso, dentroMeron } from '../../public/v3/meri.js';

// 0 τοίχος (μόνος) · 1 κάγκελο (κεφαλή K1) · 2,3,4 ράβδοι του K1 · 5 πλάκα · 6,7 μάρμαρα του M1 (χωρίς κεφαλή)
const feats = [
  { n: 'Τοίχος', gid: 'W1' },
  { n: 'Κάγκελο Β1', kod: 'ΚΓ-01', gid: 'K1' },
  { n: 'Ράβδος', gid: 'R1', goneas: 'K1' },
  { n: 'Ράβδος', gid: 'R2', goneas: 'K1' },
  { n: 'Κουπαστή', gid: 'R3', goneas: 'K1' },
  { n: 'Πλάκα', gid: 'S1' },
  { n: 'Μάρμαρο α', gid: 'M1a', goneas: 'M1' },
  { n: 'Μάρμαρο β', gid: 'M1b', goneas: 'M1' },
];
const s = synola(feats);

// Δύο επίπεδα: σκάλα Σ (κεφαλή 0) → σκαλοπάτι 1, κάγκελο Κ (κεφαλή 2, μέρος της Σ) → ράβδοι 3, 4 · σκαλοπάτι 5 · 6 μόνο
const f2 = [
  { n: 'Σκάλα', kod: 'ΣΚ-01', gid: 'Σ' },
  { n: 'Σκαλοπάτι 1', gid: 'a', goneas: 'Σ' },
  { n: 'Κάγκελο', kod: 'ΚΓ-02', gid: 'Κ', goneas: 'Σ' },
  { n: 'Ράβδος', gid: 'r1', goneas: 'Κ' },
  { n: 'Ράβδος', gid: 'r2', goneas: 'Κ' },
  { n: 'Σκαλοπάτι 2', gid: 'b', goneas: 'Σ' },
  { n: 'Τοίχος', gid: 'w' },
];
const s2 = synola(f2);

test('synola: κεφαλή + άμεσα παιδιά με σειρά, σύνολο χωρίς κεφαλή, μόνα στοιχεία απ\' έξω', () => {
  assert.deepEqual([...s.keys()], ['K1', 'M1']);
  assert.deepEqual(s.get('K1'), { kleidi: 'K1', kefali: 1, goneas: null, paidia: [2, 3, 4] });
  assert.deepEqual(s.get('M1'), { kleidi: 'M1', kefali: null, goneas: null, paidia: [6, 7] });
  assert.equal(synoloStoixeiou(s, 0), null);
  assert.equal(synoloStoixeiou(s, 1).kleidi, 'K1');
  assert.equal(synoloStoixeiou(s, 7).kleidi, 'M1');
  assert.equal(synola(null).size, 0);
  // κεφαλή που δείχνει στον εαυτό της δεν γίνεται μέρος της
  assert.deepEqual(synola([{ gid: 'A', goneas: 'A' }, { gid: 'B', goneas: 'A' }]).get('A').paidia, [1]);
});

test('synola: ΕΝΑ πεδίο γονέα (goneas)· άλλο μόνο αν το δώσει ο καλών· τίποτα από το όνομα', () => {
  assert.equal(synola([{ n: 'x', synolo: 'G' }, { n: 'y', synolo: 'G' }]).size, 0, 'το παλιό synolo δεν διαβάζεται πια');
  assert.deepEqual(synola([{ n: 'x', s: 'G' }, { n: 'y', s: 'G' }], f => f.s ?? null).get('G').paidia, [0, 1]);
  assert.equal(synola([{ n: 'Ράβδος κάγκελου' }, { n: 'Ράβδος κάγκελου' }]).size, 0);
  assert.equal(synola([{ goneas: '' }, { goneas: 7 }]).size, 0, 'κενό ή μη κείμενο = χωρίς γονέα');
  // το `p` είναι η διαδρομή της σκηνής (kpath), όχι γονέας: στοιχεία με ίδιο `p` και χωρίς `goneas` ΔΕΝ ομαδοποιούνται
  assert.equal(synola([{ gid: 'a', p: 'ΟΡΟΦΟΣ_1/ΚΑΓΚΕΛΑ' }, { gid: 'b', p: 'ΟΡΟΦΟΣ_1/ΚΑΓΚΕΛΑ' }, { gid: 'c', p: 'a' }]).size, 0);
});

test('πολλά επίπεδα: υπο-σύνολο στη θέση της κεφαλής του, ρίζα, όλοι οι απόγονοι μία φορά', () => {
  assert.deepEqual(s2.get('Σ').paidia, [1, 'Κ', 5]);
  assert.deepEqual(s2.get('Κ'), { kleidi: 'Κ', kefali: 2, goneas: 'Σ', paidia: [3, 4] });
  assert.equal(synoloStoixeiou(s2, 3).kleidi, 'Κ');
  assert.equal(synoloStoixeiou(s2, 2).kleidi, 'Κ', 'η κεφαλή ανήκει στο δικό της σύνολο');
  assert.equal(rizaStoixeiou(s2, 3).kleidi, 'Σ');
  assert.equal(rizaStoixeiou(s2, 6), null);
  assert.deepEqual(olaTou(s2, 'Σ').sort(), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(olaTou(s2, 'Κ'), [2, 3, 4]);
  assert.deepEqual(olaTou(s2, 'κανένα'), []);
});

test('κύκλος A → B → A: κανένα σύνολο δεν χάνεται, τίποτα δεν κολλά, τίποτα διπλό', () => {
  const fk = [{ gid: 'A', goneas: 'B' }, { gid: 'B', goneas: 'A' }, { gid: 'x', goneas: 'A' }, { gid: 'y', goneas: 'B' }];
  const sk = synola(fk);
  assert.deepEqual([...sk.keys()].sort(), ['A', 'B']);
  const r = rizaStoixeiou(sk, 2).kleidi;
  assert.equal(rizaStoixeiou(sk, 3).kleidi, r, 'μία ρίζα για όλα');
  assert.deepEqual(olaTou(sk, r).sort(), [0, 1, 2, 3]);
  assert.deepEqual(klik(sk, 2).ids.sort(), [0, 1, 2, 3]);
  const d = dentroMeron(fk, sk);
  assert.equal(d.length, 1);
  const metra = []; const pare = n => { metra.push(n.eidos === 'synolo' ? n.kleidi : n.id); (n.paidia || []).forEach(pare); };
  d.forEach(pare);
  assert.deepEqual(metra.filter(x => typeof x === 'string').sort(), ['A', 'B']);
  assert.deepEqual(metra.filter(x => typeof x === 'number').sort(), [2, 3]);
  // ως και κύκλος τριών και αυτοαναφορά: τερματίζει
  const f3 = [{ gid: 'A', goneas: 'C' }, { gid: 'B', goneas: 'A' }, { gid: 'C', goneas: 'B' }];
  assert.deepEqual(olaTou(synola(f3), rizaStoixeiou(synola(f3), 0).kleidi).sort(), [0, 1, 2]);
});

test('klik: σε μέρος ή κεφαλή → το ΕΞΩΤΕΡΙΚΟ σύνολο· σε μόνο στοιχείο → μόνο αυτό· άκυρο → τίποτα', () => {
  assert.deepEqual(klik(s, 3), { ids: [1, 2, 3, 4], synolo: 'K1', meros: null });
  assert.deepEqual(klik(s, 1), { ids: [1, 2, 3, 4], synolo: 'K1', meros: null });
  assert.deepEqual(klik(s, 6), { ids: [6, 7], synolo: 'M1', meros: null });
  assert.deepEqual(klik(s, 0), { ids: [0], synolo: null, meros: null });
  assert.equal(klik(s2, 4).synolo, 'Σ');
  for (const x of [-1, 1.5, 99, null, '2']) assert.equal(klik(s, x), null, String(x));
});

test('katevasma: διπλό κλικ → ένα επίπεδο μέσα· Tab κυκλικά, Shift+Tab ανάποδα', () => {
  const k = klik(s, 3);
  assert.deepEqual(katevasma(s, k, { id: 3 }), { ids: [3], synolo: 'K1', meros: 3 });
  let t = katevasma(s, k);
  assert.equal(t.meros, 2);
  t = katevasma(s, t); assert.equal(t.meros, 3);
  t = katevasma(s, t); assert.equal(t.meros, 4);
  t = katevasma(s, t); assert.equal(t.meros, 2);
  assert.equal(katevasma(s, k, { vima: -1 }).meros, 4);
  assert.deepEqual(katevasma(s, null, { id: 7 }), { ids: [7], synolo: 'M1', meros: 7 }, 'χωρίς επιλογή: κλικ + ένα επίπεδο');
  assert.equal(katevasma(s, k, { id: 1 }).meros, 2, 'στην κεφαλή: πρώτο μέρος');
  assert.deepEqual(katevasma(s, k, { id: 6 }), { ids: [6], synolo: 'M1', meros: 6 }, 'μέρος ΑΛΛΟΥ συνόλου');
  assert.equal(katevasma(s, katevasma(s, k, { id: 3 }), { id: 4 }).meros, 4, 'αδελφό μέρος');
});

test('katevasma σε δύο επίπεδα: σκάλα → κάγκελο → ράβδος, Tab στα άμεσα παιδιά, Enter μέσα', () => {
  const k = klik(s2, 4);
  const t1 = katevasma(s2, k, { id: 4 });
  assert.deepEqual(t1, { ids: [2, 3, 4], synolo: 'Σ', meros: 'Κ' }, 'πρώτα το κάγκελο ολόκληρο');
  const t2 = katevasma(s2, t1, { id: 4 });
  assert.deepEqual(t2, { ids: [4], synolo: 'Κ', meros: 4 }, 'μετά η ράβδος');
  assert.deepEqual(katevasma(s2, t2, { id: 4 }), t2, 'πιο μέσα δεν πάει');
  assert.deepEqual([1, 2, 3].map((_, i, a) => (a.t = katevasma(s2, a.t ?? k)).meros), [1, 'Κ', 5]);
  assert.deepEqual(katevasma(s2, t1, { mesa: true }), { ids: [3], synolo: 'Κ', meros: 3 });
  const t5 = katevasma(s2, k, { id: 5 });
  assert.deepEqual(katevasma(s2, t5, { mesa: true }), t5, 'Enter σε στοιχείο: τίποτα');
  assert.equal(katevasma(s2, t1, { id: 5 }).meros, 5, 'από το κάγκελο σε σκαλοπάτι της ίδιας σκάλας');
});

test('katevasma: άκυρο id → η επιλογή ΜΕΝΕΙ· μόνο στοιχείο ή τίποτα → δεν αλλάζει', () => {
  const k = katevasma(s, klik(s, 3), { id: 3 });
  for (const x of [-1, 99, 2.5, '3']) assert.equal(katevasma(s, k, { id: x }), k, String(x));
  assert.equal(katevasma(s, null, { id: 99 }), null);
  const m = klik(s, 0);
  assert.deepEqual(katevasma(s, m), m);
  assert.deepEqual(katevasma(s, null, { id: 5 }), { ids: [5], synolo: null, meros: null });
  assert.equal(katevasma(s, null), null);
});

test('σύνολο με ένα μόνο μέρος: κλικ = και τα δύο, Tab μένει στο ίδιο', () => {
  const s1 = synola([{ gid: 'G', n: 'Κεφαλή' }, { gid: 'g', goneas: 'G' }]);
  const k = klik(s1, 1);
  assert.deepEqual(k.ids, [0, 1]);
  const t = katevasma(s1, k);
  assert.equal(t.meros, 1);
  assert.equal(katevasma(s1, t).meros, 1);
});

test('piso (Esc): ένα επίπεδο πίσω ως το εξωτερικό σύνολο, μετά τίποτα', () => {
  const m = katevasma(s, klik(s, 2), { id: 4 });
  const sy = piso(s, m);
  assert.deepEqual(sy, { ids: [1, 2, 3, 4], synolo: 'K1', meros: null });
  assert.equal(piso(s, sy), null);
  assert.equal(piso(s, klik(s, 0)), null);
  assert.equal(piso(s, null), null);
  const r = katevasma(s2, katevasma(s2, klik(s2, 3), { id: 3 }), { id: 3 });
  const p1 = piso(s2, r);
  assert.deepEqual(p1, { ids: [2, 3, 4], synolo: 'Σ', meros: 'Κ' }, 'ράβδος → κάγκελο');
  assert.deepEqual(piso(s2, p1), { ids: olaTou(s2, 'Σ'), synolo: 'Σ', meros: null }, 'κάγκελο → σκάλα');
});

test('dentroMeron: εμφωλευμένο, στη θέση του πρώτου στοιχείου, χωρίς διπλά, ουδέτερο όνομα χωρίς κεφαλή', () => {
  assert.deepEqual(dentroMeron(feats, s), [
    { eidos: 'stoixeio', id: 0 },
    { eidos: 'synolo', kleidi: 'K1', kefali: 1, onoma: 'ΚΓ-01', paidia: [2, 3, 4].map(id => ({ eidos: 'stoixeio', id })) },
    { eidos: 'stoixeio', id: 5 },
    { eidos: 'synolo', kleidi: 'M1', kefali: null, onoma: 'Σύνολο (2 μέρη)', paidia: [6, 7].map(id => ({ eidos: 'stoixeio', id })) },
  ]);
  const d2 = dentroMeron(f2, s2);
  assert.equal(d2.length, 2);
  assert.deepEqual(d2[0].paidia.map(n => n.kleidi ?? n.id), [1, 'Κ', 5]);
  assert.deepEqual(d2[0].paidia[1].paidia.map(n => n.id), [3, 4]);
  assert.deepEqual(d2[1], { eidos: 'stoixeio', id: 6 });
  assert.equal(dentroMeron(feats, s, n => `Ομάδα ${n}`)[3].onoma, 'Ομάδα 2');
  assert.deepEqual(dentroMeron(null, s), []);
});

test('απόδοση: 20.000 στοιχεία σε 2.000 σύνολα τριών επιπέδων, γρήγορα (ευρετήριο, όχι γραμμική αναζήτηση)', () => {
  const N = 20000, f = [];
  for (let i = 0; i < N; i++) {
    const g = Math.floor(i / 10);
    f.push(i % 10 === 0 ? { gid: `S${g}`, goneas: g % 2 ? `S${g - 1}` : undefined } : { gid: `e${i}`, goneas: `S${g}` });
  }
  const t0 = performance.now();
  const sp = synola(f);
  let n = 0;
  for (let i = 0; i < N; i++) n += klik(sp, i).ids.length;
  dentroMeron(f, sp);
  const ms = performance.now() - t0;
  assert.equal(sp.size, 2000);
  assert.equal(n, N * 20);
  assert.ok(ms < 1500, `${ms.toFixed(0)} ms`);
});
