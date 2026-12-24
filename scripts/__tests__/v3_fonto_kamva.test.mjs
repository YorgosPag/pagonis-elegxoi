// ADR-0017, σημείο 12: ένα φόντο καμβά, ίδιο με το --panel του koino.css· κανένα άλλο γραμμένο φόντο στα αρχεία του 3D.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { FONTO_KAMVA, FONTO_KAMVA_SKOTEINO } from '../../public/v3/fonto_kamva.js';

const PUBLIC = new URL('../../public/', import.meta.url);

test('ADR-0017 (12): το φόντο του καμβά είναι το --panel του koino.css, σε ανοιχτό και σκοτεινό θέμα', () => {
  const m = /--panel:light-dark\((#[0-9a-f]{6}),(#[0-9a-f]{6})\)/.exec(readFileSync(new URL('koino.css', PUBLIC), 'utf8'));
  assert.deepEqual([FONTO_KAMVA, FONTO_KAMVA_SKOTEINO], [m[1], m[2]]);
});

test('ADR-0017 (12): κανένα αρχείο του v3 δεν γράφει δικό του φόντο καμβά (εκτός από τη «Νύχτα» του ilios.js)', () => {
  // klimaka_katopsis.js: το άδειο τμήμα της ράβδου κλίμακας (ISO 5455), όχι φόντο καμβά
  const V3 = new URL('v3/', PUBLIC), re = /\bfonto\s*(?::|=|\|\|)[^,;}]*?['"]#[0-9a-f]{3,8}['"]/gi;
  const vrethikan = readdirSync(V3).filter(f => f.endsWith('.js'))
    .flatMap(f => (readFileSync(new URL(f, V3), 'utf8').match(re) ?? []).map(x => `${f}: ${x}`));
  assert.deepEqual(vrethikan, ["ilios.js: fonto: '#0b1020'", "klimaka_katopsis.js: fonto = '#ffffff'"]);
  for (const f of ['pyrinas.js', 'tomes.js', 'parathyro_apomonosis.js', 'kanavos.js', 'klimaka_3d.js', 'dokimi.js']) {
    assert.doesNotMatch(readFileSync(new URL(f, V3), 'utf8'), /f4f1ea/i, `${f}: το παλιό μπεζ φόντο`);
  }
});
