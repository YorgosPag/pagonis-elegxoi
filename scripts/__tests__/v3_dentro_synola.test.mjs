// ΕΠΙΛ-02 (#134), φάση 3: σύνολα (IfcRelAggregates, πεδίο `goneas` του glb-klasi) ως κόμβοι του δέντρου με τα μέρη από κάτω.
// Ψεύτικα δεδομένα με `goneas`· χωρίς `goneas` το δέντρο μένει ακριβώς όπως πριν (το `p` = διαδρομή σκηνής δεν μετρά).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';
const { synolaDentrou, dentroDedomena } = await import('../../public/v3/dentro.js');
const { oratotita } = await import('../../public/v3/oratotita.js');
const { KatastasiStoixeion, KANALI } = await import('../../public/v3/ylika.js');

// σκάλα Σ (κεφαλή 0, ΣΚΑΛΕΣ) → σκαλοπάτι 1, κάγκελο Κ (κεφαλή 2, ΚΑΓΚΕΛΑ) → ράβδοι 3, 4 (ΚΑΓΚΕΛΑ) · σκαλοπάτι 5 ·
// 6 τοίχος μόνος · 7, 8 μάρμαρα του Μ (χωρίς κεφαλή, ΜΑΡΜΑΡΑ)
const F = [
  { n: 'Σκάλα', kod: 'ΣΚ-01', gid: 'Σ', ly: 'ΣΚΑΛΕΣ' },
  { n: 'Σκαλοπάτι 1', gid: 'a', goneas: 'Σ', ly: 'ΣΚΑΛΕΣ' },
  { n: 'Κάγκελο', kod: 'ΚΓ-02', gid: 'Κ', goneas: 'Σ', ly: 'ΚΑΓΚΕΛΑ' },
  { n: 'Ράβδος 2', gid: 'r2', goneas: 'Κ', ly: 'ΚΑΓΚΕΛΑ' },
  { n: 'Ράβδος 1', gid: 'r1', goneas: 'Κ', ly: 'ΚΑΓΚΕΛΑ' },
  { n: 'Σκαλοπάτι 2', gid: 'b', goneas: 'Σ', ly: 'ΣΚΑΛΕΣ' },
  { n: 'Τοίχος', gid: 'w', ly: 'ΤΟΙΧΟΙ' },
  { n: 'Μάρμαρο β', gid: 'm2', goneas: 'Μ', ly: 'ΜΑΡΜΑΡΑ' },
  { n: 'Μάρμαρο α', gid: 'm1', goneas: 'Μ', ly: 'ΜΑΡΜΑΡΑ' },
];
const stoixeioTou = id => ({ id, etiketa: F[id].kod || F[id].n });
const v3Me = feats => ({ euretirio: { orofoi: [{ id: '1', onoma: '1ος' }], layers: {} }, oratoiOrofoi: () => ['1'], stoixeia: () => feats });
/** Το δέντρο ως κείμενο: «Σ(…)» για σύνολο, ετικέτα για στοιχείο. */
const morfi = l => l.map(n => (n.synolo ? `${n.synolo}[${n.meli.length}](${morfi(n.paidia)})` : n.etiketa)).join(' ');

test('synolaDentrou: εμφωλευμένα σύνολα, κεφαλή πρώτη, μέρη ταξινομημένα, όλα τα μέλη στο επίπεδο του πρώτου στοιχείου', () => {
  const { ana, thesi } = synolaDentrou(F, stoixeioTou);
  assert.deepEqual([...ana.keys()].sort(), ['ΜΑΡΜΑΡΑ', 'ΣΚΑΛΕΣ', 'ΤΟΙΧΟΙ'], 'το ΚΑΓΚΕΛΑ δεν έχει δικό του κόμβο: το κάγκελο είναι μέρος της σκάλας');
  assert.equal(morfi(ana.get('ΣΚΑΛΕΣ')), 'Σ[6](ΣΚ-01 Κ[3](ΚΓ-02 Ράβδος 1 Ράβδος 2) Σκαλοπάτι 1 Σκαλοπάτι 2)');
  assert.equal(morfi(ana.get('ΜΑΡΜΑΡΑ')), 'Μ[2](Μάρμαρο α Μάρμαρο β)', 'σύνολο χωρίς κεφαλή');
  assert.equal(morfi(ana.get('ΤΟΙΧΟΙ')), 'Τοίχος');
  assert.equal(ana.get('ΣΚΑΛΕΣ')[0].onoma, 'ΣΚ-01', 'όνομα από την κεφαλή');
  assert.match(ana.get('ΜΑΡΜΑΡΑ')[0].onoma, /2 μέρη/, 'χωρίς κεφαλή: όχι ωμό GlobalId');
  assert.deepEqual(ana.get('ΣΚΑΛΕΣ')[0].meli.sort((a, b) => a - b), [0, 1, 2, 3, 4, 5], 'κάθε μέλος μία φορά');
  assert.deepEqual(thesi.get(3), { ly: 'ΣΚΑΛΕΣ', synola: ['Σ', 'Κ'] }, 'ράβδος: από έξω προς τα μέσα');
  assert.deepEqual(thesi.get(2), { ly: 'ΣΚΑΛΕΣ', synola: ['Σ', 'Κ'] }, 'κεφαλή του Κ: μέσα στον κόμβο του Κ');
  assert.deepEqual(thesi.get(0), { ly: 'ΣΚΑΛΕΣ', synola: ['Σ'] });
  assert.equal(thesi.has(6), false, 'μόνο στοιχείο: καμία θέση, ισχύει το δικό του επίπεδο');
});

test('χωρίς `goneas`: κανένα σύνολο → null, και το dentroDedomena δεν αλλάζει μορφή (ενεργοποιείται μόνο του με το `goneas`)', () => {
  const xoris = F.map(({ goneas, ...f }) => f);
  assert.equal(synolaDentrou(xoris, stoixeioTou), null);
  const [o] = dentroDedomena(v3Me(xoris));
  assert.equal(o.thesi, undefined);
  assert.ok(o.epipeda.every(e => !('dentro' in e)));
  assert.deepEqual(o.epipeda.map(e => [e.ly, e.stoixeia.map(s => s.id)]),
    [['ΣΚΑΛΕΣ', [0, 1, 5]], ['ΚΑΓΚΕΛΑ', [2, 4, 3]], ['ΜΑΡΜΑΡΑ', [8, 7]], ['ΤΟΙΧΟΙ', [6]]], 'σειρά: ομάδες του #45, «Λοιπά» τελευταία');
  assert.deepEqual(Object.keys(o.epipeda[0].stoixeia[0]), ['id', 'etiketa', 'onoma', 'kod', 'pgh']);
});

test('dentroDedomena με `goneas`: επίπεδα με dentro + όλα τα μέλη στο stoixeia (αναζήτηση, πλήθος), thesi για το άνοιγμα', () => {
  const [o] = dentroDedomena(v3Me(F));
  assert.deepEqual(o.epipeda.map(e => e.ly), ['ΣΚΑΛΕΣ', 'ΜΑΡΜΑΡΑ', 'ΤΟΙΧΟΙ']);
  const sk = o.epipeda[0];
  assert.equal(sk.stoixeia.length, 6, 'το πλήθος του επιπέδου μετρά όλα τα μέλη');
  assert.deepEqual(sk.stoixeia.map(s => s.etiketa), ['ΚΓ-02', 'Ράβδος 1', 'Ράβδος 2', 'ΣΚ-01', 'Σκαλοπάτι 1', 'Σκαλοπάτι 2']);
  assert.equal(sk.dentro.length, 1);
  assert.equal(o.epipeda.reduce((s, e) => s + e.stoixeia.length, 0), F.length, 'κανένα στοιχείο δεν χάνεται ή διπλασιάζεται');
  assert.deepEqual(o.thesi.get(4), { ly: 'ΣΚΑΛΕΣ', synola: ['Σ', 'Κ'] });
});

test('oratotita.komvos με λίστα: η κατάσταση του κουτακιού ενός συνόλου (ναι / όχι / μερικώς)', () => {
  const r = { id: '1', feats: F, kat: new KatastasiStoixeion(F.length), meshes: [] };
  const ctx = { SEIRA: ['1'], anaFortosi: [], FL: new Map([['1', r]]), oratoi: () => ['1'], zitaSxediasi() {}, ev: { emit() {} } };
  const { api } = oratotita(ctx);
  const meli = [3, 4, 2].map(id => ({ orofos: '1', id }));
  assert.equal(api.komvos(meli), 'true');
  r.kat.set(3, KANALI.kryfo, true);
  assert.equal(api.komvos(meli), 'mixed');
  api.vale(meli, false);
  assert.equal(api.komvos(meli), 'false');
  assert.equal(api.komvos({ orofos: '1', id: 6 }), 'true', 'τα άλλα στοιχεία δεν άλλαξαν');
  assert.equal(api.komvos([]), null);
});

test('«σύνολο» ενός μέλους δεν γίνεται κόμβος (γονέας χωρίς κεφαλή με ένα μόνο μέρος)', () => {
  const mono = [{ n: 'ΚΟΛΩΝΑ', kod: 'K2.1', goneas: 'ΣΥΝ-1', ly: 'ΦΕΡΩΝ' }, { n: 'ΤΟΙΧΟΣ', ly: 'ΦΕΡΩΝ' }];
  assert.equal(synolaDentrou(mono, id => ({ id, etiketa: mono[id].kod || mono[id].n })), null);
  const [o] = dentroDedomena(v3Me(mono));
  assert.equal(o.thesi, undefined);
  assert.ok(o.epipeda.every(e => !('dentro' in e)));
  // δίπλα σε κανονικό σύνολο: τα σύνολα ενός μέλους (Χ, Υ) μένουν απλά στοιχεία, χωρίς θέση
  const f = [{ n: 'Σκάλα', gid: 'Σ', ly: 'Σ' }, { n: 'Κάγκελο', gid: 'Κ', goneas: 'Σ', ly: 'Σ' }, { n: 'Ράβδος', gid: 'r', goneas: 'Χ', ly: 'Σ' },
    { n: 'Σκαλοπάτι', gid: 'a', goneas: 'Σ', ly: 'Σ' }, { n: 'Μόνη', gid: 'm', goneas: 'Υ', ly: 'Σ' }];
  const { ana, thesi } = synolaDentrou(f, id => ({ id, etiketa: f[id].n }));
  assert.equal(morfi(ana.get('Σ')), 'Σ[3](Σκάλα Κάγκελο Σκαλοπάτι) Ράβδος Μόνη');
  assert.equal(thesi.has(4) || thesi.has(2), false);
  assert.deepEqual(thesi.get(1), { ly: 'Σ', synola: ['Σ'] });
});

test('μόνο `p` (διαδρομή σκηνής / kpath), χωρίς `goneas`: ΚΑΝΕΝΑ σύνολο, ούτε στο δέντρο ούτε στην «Ομάδα»', async () => {
  const { omadaStoixeiou, analysiEpilogis } = await import('../../public/v3/logiki.js');
  const mePath = F.map(({ goneas, ...f }) => ({ ...f, p: `ΟΡΟΦΟΣ_1/${f.ly}` }));
  assert.equal(synolaDentrou(mePath, stoixeioTou), null);
  assert.ok(dentroDedomena(v3Me(mePath))[0].epipeda.every(e => !('dentro' in e)));
  assert.equal(omadaStoixeiou(mePath[1]), 'a', 'η ομάδα είναι το ίδιο το στοιχείο, όχι η διαδρομή ούτε το επίπεδο (#281)');
  assert.equal(omadaStoixeiou(F[1]), 'Σ', 'με goneas: το σύνολο');
  assert.deepEqual(analysiEpilogis(mePath, 3, 'omada'), [3], 'μόνο το ίδιο, όχι όλο το επίπεδο ΚΑΓΚΕΛΑ (#281)');
});
