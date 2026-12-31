// Αναζήτηση επιπέδου: τι ταιριάζει, χωρίς browser. Η σελίδα: selida_anazitisi_epipedon.test.mjs.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { KEIMENA, grammesPouMenoun, katharo, oroi, plithos, tairiazei } from '../../public/v3/anazitisi_epipedon.js';
import { OMADES, onomaEpipedou } from '../../public/v3/taxinomisi_epipedon.js';

const EPIPEDA = [...OMADES.flatMap(o => o.epipeda), 'ΗΜ_ΙΣΧΥΡΑ_ΠΡΙΖΕΣ', 'ΗΜ_ΙΣΧΥΡΑ_ΚΑΛΩΔΙΑ', 'ΗΜ_ΑΣΘΕΝΗ_ΚΑΛΩΔΙΑ', 'ΗΜ_ΥΔΡΕΥΣΗ_ΚΡΥΟ', 'ΗΜ_ΘΕΡΜΑΝΣΗ_ΣΩΛΗΝΕΣ', 'ΚΑΛΟΥΠΙ_ΣΤΗΡΙΓΜΑΤΑ_ΠΛΑΚΑΣ_Β', 'ΔΙΑΚΟΣΜΗΤΙΚΑ_ΣΟΒΑΣ_Β'];
const vres = q => EPIPEDA.filter(ly => tairiazei(oroi(q), `${onomaEpipedou(ly)} ${ly}`));

test('χωρίς τόνους, κεφαλαία και τελικό σίγμα, και με κομμάτι λέξης', () => {
  assert.equal(katharo('  ΗΜ_ΙΣΧΥΡΑ_ΠΡΙΖΕΣ · Πρίζες'), 'ημ ισχυρα πριζεσ πριζεσ');
  for (const q of ['πρίζες', 'ΠΡΙΖΕΣ', 'πριζεσ', 'ρίζε', ' ισχυρά   πρίζ ']) assert.deepEqual(vres(q), ['ΗΜ_ΙΣΧΥΡΑ_ΠΡΙΖΕΣ'], q);
  assert.deepEqual(vres('ανύπαρκτο'), []);
  assert.deepEqual([oroi(''), oroi(' · ')], [[], []]);
  assert.deepEqual(vres('β').slice(-2), ['ΚΑΛΟΥΠΙ_ΣΤΗΡΙΓΜΑΤΑ_ΠΛΑΚΑΣ_Β', 'ΔΙΑΚΟΣΜΗΤΙΚΑ_ΣΟΒΑΣ_Β'], 'ένα γράμμα: μόνο αρχή λέξης');
});

test('συνώνυμα: η λέξη που λέει ο κόσμος βρίσκει το επίπεδο, και καθώς γράφεται', () => {
  for (const [q, ly] of [['ρεύμα', 'ΗΜ_ΙΣΧΥΡΑ_ΠΡΙΖΕΣ'], ['ηλεκτρολογικά', 'ΗΜ_ΑΣΘΕΝΗ_ΚΑΛΩΔΙΑ'], ['μπετό', 'ΦΕΡΩΝ'], ['μπετ', 'ΦΕΡΩΝ'], ['καλώδιο', 'ΗΜ_ΙΣΧΥΡΑ_ΚΑΛΩΔΙΑ'], ['σωλήνες', 'ΗΜ_ΥΔΡΕΥΣΗ_ΚΡΥΟ'], ['πρίζα', 'ΗΜ_ΙΣΧΥΡΑ_ΠΡΙΖΕΣ'],
    ['κολόνες', 'ΥΠΟΣΤΥΛΩΜΑΤΑ'], ['παράθυρα', 'ΚΟΥΦΩΜΑΤΑ'], ['μπαλκόνι', 'ΕΞΩΣΤΕΣ'], ['λατάκια', 'ΚΑΛΟΥΠΙ_ΣΤΗΡΙΓΜΑΤΑ_ΠΛΑΚΑΣ_Β'], ['σοβάς', 'ΔΙΑΚΟΣΜΗΤΙΚΑ_ΣΟΒΑΣ_Β']]) assert.ok(vres(q).includes(ly), `${q} → ${vres(q)}`);
  assert.ok(!vres('πρίζα').includes('ΦΕΡΩΝ') && !vres('μπετό').includes('ΗΜ_ΙΣΧΥΡΑ_ΠΡΙΖΕΣ'));
});

test('ομάδα που ταιριάζει δείχνει όλα της· αλλιώς μόνο ό,τι ταιριάζει, και μαζί με το όνομά της', () => {
  const g = ['Πρίζες', 'Καλώδια'], m = q => grammesPouMenoun(oroi(q), 'Ισχυρά ρεύματα', g);
  assert.deepEqual([m('ισχυρά'), m('ρευμ'), m('πριζ'), m('ισχυρά πρίζες'), m('νερό')], [[true, true], [true, true], [true, false], [true, false], [false, false]]);
  assert.deepEqual([0, 1, 5].map(plithos), [KEIMENA.kanena, '1 επίπεδο', '5 επίπεδα']);
});
