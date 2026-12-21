// ΕΠΙΛ-01 (#87) / 3D-ΔΕΝΤΡΟ-02 (#80): Shift + κλικ στο δέντρο = εύρος από την άγκυρα. Καθαρή λογική, χωρίς DOM.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';
const { evrosGrammon } = await import('../../public/v3/dentro.js');

const L = ['1#0', '1#1', '1#2', '2#0', '2#1'];

test('evrosGrammon: από την άγκυρα ως τη γραμμή, προς τα κάτω και προς τα πάνω, με τη γραμμή του κλικ πρώτη', () => {
  assert.deepEqual(evrosGrammon(L, '1#1', '2#0'), ['2#0', '1#1', '1#2'], 'προς τα κάτω, και πέρα από τον όροφο');
  assert.deepEqual(evrosGrammon(L, '2#1', '1#2'), ['1#2', '2#0', '2#1'], 'προς τα πάνω');
  assert.deepEqual(evrosGrammon(L, '1#2', '1#2'), ['1#2'], 'ίδια γραμμή');
  assert.deepEqual(evrosGrammon(L, '1#0', '2#1'), ['2#1', '1#0', '1#1', '1#2', '2#0'], 'όλο το εύρος, χωρίς διπλά');
});

test('evrosGrammon: άγκυρα που λείπει ή δεν φαίνεται = μόνο η γραμμή· γραμμή που δεν φαίνεται = τίποτα', () => {
  assert.deepEqual(evrosGrammon(L, null, '1#1'), ['1#1']);
  assert.deepEqual(evrosGrammon(L, '9#9', '1#1'), ['1#1'], 'άγκυρα σε κλειστό γονέα ή εκτός αναζήτησης');
  assert.deepEqual(evrosGrammon(L, '1#0', '9#9'), []);
  assert.deepEqual(evrosGrammon([], '1#0', '1#0'), []);
});
