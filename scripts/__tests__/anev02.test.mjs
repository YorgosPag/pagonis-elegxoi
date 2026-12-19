import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { leipoun, elegxeKaiPeta, fortose } from '../viewer_filakas.mjs';
import { paragomenaXorisAdeia } from '../elegxos_paragogo.mjs';

const DOM = new URL('../../public/v3/apaitoumena_dom.json', import.meta.url);
const INDEX = readFileSync(new URL('../../public/index.html', import.meta.url), 'utf8');

test('φύλακας: το public/index.html του repository έχει όλα όσα χρειάζεται ο viewer', () => {
  assert.deepEqual(leipoun(INDEX, fortose(DOM)), []);
});

test('φύλακας: ΕΛΕΓΧΟΙ.html χωρίς το κουμπί «Ρεαλιστική» ⇒ σταματά με σαφές μήνυμα', () => {
  const xoris = INDEX.replace(/<button data-e="realistiki"[^>]*>[^<]*<\/button>/, '');
  assert.deepEqual(leipoun(xoris, fortose(DOM)), ['data-e="realistiki"']);
  assert.throws(() => elegxeKaiPeta(xoris, fortose(DOM)), /η σελίδα δεν ανέβηκε: λείπει το data-e="realistiki"/);
});

test('φύλακας: χωρίς το δοχείο της εργαλειοθήκης ⇒ σταματά', () => {
  assert.throws(() => elegxeKaiPeta(INDEX.replace('id="v3emf"', 'id="x"'), fortose(DOM)), /id="v3emf"/);
});

test('CI: αλλαγή του index.html χωρίς «paragogi» αποτυγχάνει, με την ετικέτα περνά', () => {
  assert.deepEqual(paragomenaXorisAdeia(['public/index.html', 'README.md'], ['selida']), ['public/index.html']);
  assert.deepEqual(paragomenaXorisAdeia(['public/meleti.html'], []), ['public/meleti.html']);
  assert.deepEqual(paragomenaXorisAdeia(['public/index.html'], ['selida', 'paragogi']), []);
  assert.deepEqual(paragomenaXorisAdeia(['public/v3/emfanisi.js'], []), []);
});
