// ADR-0022 (ΡΟΗ-13): ο κανόνας «ένα εισιτήριο τη φορά» υπάρχει στο docs/lorides.md, με την εξαίρεση του ανοιχτού PR, και δείχνει το ADR.
// Τη συμπεριφορά της pare την ελέγχει το lorides_pare.test.mjs. Μόνο ανάγνωση αρχείων.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const ADR = '0022-ena-eisitirio-ti-fora.md';
const diavase = p => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

/** Τι λείπει από την ενότητα ΡΟΗ-13 (κενή λίστα = σωστή). */
export function elegxosRoi13(lorides) {
  const enotita = /^## [^\n]*\(ΡΟΗ-13[\s\S]*?(?=^## |$(?![\s\S]))/m.exec(lorides)?.[0];
  if (!enotita) return ['λείπει η ενότητα ΡΟΗ-13'];
  return Object.entries({
    'σύνδεσμος στο ADR': `](adr/${ADR})`, 'η άρνηση της pare': 'lorides.mjs pare', 'ο λόγος που σταμάτησε': 'Αφήνω το #n',
    'η εξαίρεση του ανοιχτού PR': 'περιμένει μόνο CI ή έγκριση', 'το σημείωμα συνέχειας': 'Σημείωμα συνέχειας', 'ο έλεγχος πριν από το ΔΕΚΤΟ': 'τελικό sha',
  }).filter(([, k]) => !enotita.includes(k)).map(([onoma]) => `λείπει: ${onoma}`);
}

test('ΡΟΗ-13: ο κανόνας είναι πλήρης στο docs/lorides.md', () => {
  assert.deepEqual(elegxosRoi13(diavase('docs/lorides.md')), []);
});

test('πιάνει σβησμένη ενότητα και σβησμένη εξαίρεση', () => {
  const md = diavase('docs/lorides.md');
  assert.deepEqual(elegxosRoi13(md.replace('(ΡΟΗ-13,', '(')), ['λείπει η ενότητα ΡΟΗ-13']);
  assert.deepEqual(elegxosRoi13(md.replace('περιμένει μόνο CI ή έγκριση', '')), ['λείπει: η εξαίρεση του ανοιχτού PR']);
});
