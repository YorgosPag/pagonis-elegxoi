// Οι ομάδες της σελίδας «3D Κατασκευής» (omades_kataskevis.js): κάθε είδος του λεξικού μία φορά, για όλα τα κτίρια και τις στηρίξεις.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AGNOSTA, eidosKataskevis, omadesKataskevis } from '../../public/v3/omades_kataskevis.js';
import { PROTHEMATA } from '../../public/v3/prothemata_epipedon.js';

const eidi = p => Object.keys(PROTHEMATA.find(x => x.prothema === p).eidi), KTIRIA = ['Α', 'Β'];
const epipeda = p => eidi(p).flatMap(e => KTIRIA.map(k => `${p}${e}_${k}`));
const LATAKIA = epipeda('ΚΑΛΟΥΠΙ_'), METALLIKA = epipeda('ΚΑΛΟΥΠΙ_ΜΕΤΑΛΛΙΚΑ_'), OPSEIS = epipeda('ΔΙΑΚΟΣΜΗΤΙΚΑ_');
const titloi = l => omadesKataskevis(l, KTIRIA).map(o => o.titlos);

test('κάθε είδος σε μία ομάδα, μία γραμμή για κτίριο Α και Β, με το όνομά του χωρίς κτίριο', () => {
  const ola = [...LATAKIA, ...METALLIKA, ...OPSEIS, 'ΦΕΡΩΝ', 'ΣΚΑΛΕΣ', 'ΕΡΚΕΡ'], l = omadesKataskevis(ola, KTIRIA), grammes = l.flatMap(o => o.grammes);
  assert.deepEqual(l.map(o => o.titlos), ['Στηρίγματα', 'Ξύλα', 'Πλακάζ', 'Καλούπι δοκαριών', 'Καλούπι κολονών και τοιχίων', 'Αντηρίδες και ντίζες', 'Δέσιμο και σφήνες', 'Να οριστεί', 'Σκυρόδεμα', 'Διακοσμητικά όψεων']);
  assert.equal(grammes.length, eidi('ΚΑΛΟΥΠΙ_').length + eidi('ΔΙΑΚΟΣΜΗΤΙΚΑ_').length + 1);
  assert.deepEqual(grammes.flatMap(g => g.epipeda).sort(), [...ola].sort(), 'κανένα επίπεδο δεν χάθηκε ούτε μπήκε δύο φορές');
  for (const x of [grammes.map(g => g.id), grammes.map(g => g.onoma)]) assert.equal(new Set(x).size, x.length);
  assert.ok(!grammes.some(g => /Κτίριο|μεταλλικά/.test(g.onoma)));
  assert.deepEqual(l.at(-1).grammes.map(g => g.onoma), ['Σκελετός', 'Δοκαράκια (πρόταση)', 'Αγκύρια', 'Τσιμεντοσανίδα', 'Τελική επιφάνεια'], 'από μέσα προς τα έξω');
});

test('τα στηρίγματα λένε με τι είναι, όταν είναι όλα από το ίδιο', () => {
  assert.deepEqual([titloi(LATAKIA)[0], titloi(METALLIKA)[0]], ['Στηρίγματα (λατάκια)', 'Στηρίγματα (μεταλλικά)']);
});

test('άγνωστο είδος καλουπιού: δική του ομάδα και όχι η πιο κοντινή· άγνωστη στρώση όψης μένει στα διακοσμητικά', () => {
  const l = omadesKataskevis(['ΚΑΛΟΥΠΙ_ΠΛΑΚΑΖ_ΔΟΚΙΜΗ_Α', 'ΚΑΛΟΥΠΙ_ΠΛΑΚΑΖ_Α', 'ΔΙΑΚΟΣΜΗΤΙΚΑ_ΔΟΚΙΜΗ_Α'], KTIRIA);
  assert.deepEqual(l.map(o => [o.id, o.epipeda]), [['K-plakaz', ['ΚΑΛΟΥΠΙ_ΠΛΑΚΑΖ_Α']], [AGNOSTA.id, ['ΚΑΛΟΥΠΙ_ΠΛΑΚΑΖ_ΔΟΚΙΜΗ_Α']], ['M', ['ΔΙΑΚΟΣΜΗΤΙΚΑ_ΔΟΚΙΜΗ_Α']]]);
});

test('ίδιο είδος σε άλλο κτίριο ή στήριξη = ίδιο κλειδί, και με όνομα κτιρίου που δεν είναι ένα γράμμα', () => {
  assert.deepEqual(['ΚΑΛΟΥΠΙ_ΠΛΑΚΑΖ_Α', 'ΚΑΛΟΥΠΙ_ΜΕΤΑΛΛΙΚΑ_ΠΛΑΚΑΖ_Β', 'ΚΑΛΟΥΠΙ_ΠΛΑΚΑΖ_T1', 'ΚΑΛΟΥΠΙ_ΠΛΑΚΑΖ'].map(ly => eidosKataskevis(ly, ['T1', 'T2']).id), Array(4).fill('ΚΑΛΟΥΠΙ_ΠΛΑΚΑΖ'));
  assert.deepEqual(['ΦΕΡΩΝ', 'ΕΡΚΕΡ'].map(ly => eidosKataskevis(ly).id), ['A', 'A']);
});
