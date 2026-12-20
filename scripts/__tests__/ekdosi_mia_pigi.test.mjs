import { test } from 'node:test';
import assert from 'node:assert/strict';
import { miaPigiEkdosis, ORIO_ISTORIKOU, SIMA_ASYMFONIAS } from '../ekdosi_mia_pigi.mjs';

const e = v => ({ v, t: 't', s: 's', tags: [] });

test('ΕΚΔΟΣΕΙΣ 45.8.0 + ergo.js 45.7.0 ⇒ η σελίδα δείχνει 45.8.0 και καταγράφεται η ασυμφωνία', () => {
  const timi = { id: 'x', arxeia: ['a.js'], ekdosi: e('45.7.0'), ekdoseis: [e('45.7.0')] };
  const r = miaPigiEkdosis(timi, [e('45.8.0'), e('45.7.0')]);
  assert.equal(r.timi.ekdosi.v, '45.8.0');
  assert.deepEqual(r.timi.ekdoseis.map(x => x.v), ['45.8.0', '45.7.0']);
  assert.match(r.asymfonia, new RegExp(SIMA_ASYMFONIAS));
  assert.match(r.asymfonia, /45\.7\.0.*45\.8\.0/);
  assert.equal(timi.ekdosi.v, '45.7.0', 'το αρχικό αντικείμενο δεν αλλάζει');
  assert.equal(r.timi.id, 'x');
});

test('ίδια έκδοση ⇒ καμία ασυμφωνία, το ιστορικό ακολουθεί το ΕΚΔΟΣΕΙΣ', () => {
  const r = miaPigiEkdosis({ ekdosi: e('45.8.0') }, [e('45.8.0')]);
  assert.equal(r.asymfonia, null);
  assert.equal(r.timi.ekdosi.v, '45.8.0');
});

test('χωρίς ΕΚΔΟΣΕΙΣ ⇒ τίποτα δεν αλλάζει', () => {
  const timi = { ekdosi: e('45.7.0') };
  assert.deepEqual(miaPigiEkdosis(timi, []), { timi, asymfonia: null });
  assert.equal(miaPigiEkdosis(timi, undefined).timi, timi);
});

test('ιστορικό κομμένο στο όριο· ergo.js χωρίς ekdosi ⇒ παίρνει την έκδοση, χωρίς ασυμφωνία', () => {
  const r = miaPigiEkdosis({}, Array.from({ length: ORIO_ISTORIKOU + 5 }, (_, i) => e(`45.${99 - i}.0`)));
  assert.equal(r.timi.ekdoseis.length, ORIO_ISTORIKOU);
  assert.equal(r.asymfonia, null);
  assert.equal(r.timi.ekdosi.v, `45.99.0`);
});
