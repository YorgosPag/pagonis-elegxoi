import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const S = JSON.parse(readFileSync(join(import.meta.dirname, '..', '..', '.claude', 'settings.json'), 'utf8'));

test('ΡΟΗ-05 κανόνας 11: καμία κατανάλωση στο παρασκήνιο', () => {
  assert.equal(S.awaySummaryEnabled, false);
  assert.equal(S.promptSuggestionEnabled, false);
});

test('οι ρυθμίσεις οικονομίας που υπάρχουν ήδη δεν χάθηκαν', () => {
  assert.equal(S.model, 'sonnet');
  assert.equal(S.effortLevel, 'medium');
  assert.equal(typeof S.autoCompactWindow, 'number');
});
