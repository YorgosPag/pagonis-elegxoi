// ΘΕΜ-01 (#61) σημείο 21: σύνδεσμος θέματος — καθαρή λογική.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { diavaseSyndesmo, ftiaxeSyndesmo } from '../../public/v3/syndesmos_thematos.js';

const GUID = '3f2b8c1e-5d4a-4b6f-9a7e-0c1d2e3f4a5b';
const SEL = 'https://pagonis-elegxoi.web.app/index.html';

test('ο σύνδεσμος πηγαίνει και ξαναδιαβάζεται', () => {
  const s = ftiaxeSyndesmo(SEL, GUID);
  assert.equal(s, `${SEL}#thema=${GUID}`);
  assert.equal(diavaseSyndesmo(new URL(s).hash), GUID);
});

test('το guid κανονικοποιείται σε πεζά και αντικαθιστά παλιό hash και κρατά την ερώτηση', () => {
  const s = ftiaxeSyndesmo(`${SEL}?ergo=A#kati`, GUID.toUpperCase());
  assert.equal(s, `${SEL}?ergo=A#thema=${GUID}`);
  assert.equal(diavaseSyndesmo('#thema=' + GUID.toUpperCase()), GUID);
});

test('άκυρες είσοδοι δίνουν null (guid, href, πρωτόκολλο)', () => {
  for (const g of [null, undefined, '', 'x', GUID + 'a', `${GUID}"><script>`, 5]) assert.equal(ftiaxeSyndesmo(SEL, g), null);
  for (const h of ['', 'όχι url', 'javascript:alert(1)', 'file:///c:/x']) assert.equal(ftiaxeSyndesmo(h, GUID), null);
  for (const h of [null, '', '#', '#thema=', '#thema=xyz', `#thema=${GUID};drop`, `#allo=${GUID}`]) assert.equal(diavaseSyndesmo(h), null);
});

test('άλλες παράμετροι στο hash δεν εμποδίζουν', () => {
  assert.equal(diavaseSyndesmo(`#orofos=2&thema=${GUID}`), GUID);
});

test('η λίστα θεμάτων έχει κουμπί αντιγραφής συνδέσμου και ανοίγει θέμα με guid', async () => {
  const { readFileSync } = await import('node:fs');
  const k = readFileSync(new URL('../../public/v3/lista_thematon.js', import.meta.url), 'utf8');
  assert.match(k, /from '\.\/syndesmos_thematos\.js'/);
  assert.match(k, /v3-themata-syndesmos/);
  assert.match(k, /async anoixe\(guid\)/);
});
