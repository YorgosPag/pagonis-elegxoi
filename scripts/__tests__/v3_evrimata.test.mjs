// ΣΥΝ-01 (#56), φάση 4: σοβαρότητα και υπεύθυνος ανά εύρημα της σελίδας ελέγχων → θέμα BCF 3.0.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SOVAROTITA_KATASTASIS, YPEFTHYNOS_PROEPILOGI, sovarotitaApoKatastasi, themaApoElegxo, ypefthynosElegxou } from '../../public/v3/evrimata.js';
import { EIDIKOTITES, SOVAROTITES, markupXml } from '../../public/v3/themata.js';

const GUID = '3f2b8c1e-5d4a-4b6f-9a7e-0c1d2e3f4a5b';
const vasi = (allo = {}) => ({
  elegxos: { id: 'nok', arthro: 'ΝΟΚ (ν. 4067/2012) άρθρο 11', eidikotita: 'Α' },
  katastasi: 'fail', titlos: 'Υπέρβαση κάλυψης', syggrafeas: 'Έλεγχος ΝΟΚ', guid: GUID, dimiourgia: '2026-12-20T10:00:00.000Z', ...allo,
});

test('κατάσταση → σοβαρότητα: σταθερή, μόνο fail / warn είναι ευρήματα', () => {
  assert.deepEqual(SOVAROTITA_KATASTASIS, { fail: 'Κρίσιμο', warn: 'Σημαντικό' });
  assert.ok(Object.isFrozen(SOVAROTITA_KATASTASIS));
  assert.equal(sovarotitaApoKatastasi('fail'), 'Κρίσιμο');
  assert.equal(sovarotitaApoKatastasi('warn'), 'Σημαντικό');
  for (const st of ['ok', 'info', 'na', 'FAIL', 'αποτυχία', '', null, undefined, 3, 'toString', '__proto__']) assert.equal(sovarotitaApoKatastasi(st), null, String(st));
  for (const s of Object.values(SOVAROTITA_KATASTASIS)) assert.ok(SOVAROTITES.includes(s));
});

test('υπεύθυνος: η ειδικότητα του ελέγχου, αλλιώς ο αρχιτέκτονας (Α)', () => {
  assert.equal(YPEFTHYNOS_PROEPILOGI, 'Α');
  assert.ok(EIDIKOTITES.includes(YPEFTHYNOS_PROEPILOGI));
  for (const e of EIDIKOTITES) assert.equal(ypefthynosElegxou({ eidikotita: e }), e);
  assert.equal(ypefthynosElegxou({ eidikotita: ' S ' }), 'S');
  for (const e of [undefined, null, '', 'Χ', 'Η', 's', 5]) assert.equal(ypefthynosElegxou({ eidikotita: e }), 'Α', String(e));
  assert.equal(ypefthynosElegxou(null), 'Α');
});

test('θέμα από έλεγχο: έγκυρο BCF, τύπος «Έλεγχος», «Ανοιχτό», κανόνας = κωδικός + άρθρο', () => {
  const t = themaApoElegxo(vasi({ elegxos: { id: 'dom', arthro: 'ΝΟΚ άρθρο 12', eidikotita: 'S', syndesmoi: ['https://www.et.gr/'] } }));
  assert.equal(t.typos, 'Έλεγχος');
  assert.equal(t.katastasi, 'Ανοιχτό');
  assert.equal(t.sovarotita, 'Κρίσιμο');
  assert.equal(t.ypefthynos, 'S');
  assert.deepEqual(t.kanonas, { kodikos: 'dom', arthro: 'ΝΟΚ άρθρο 12', syndesmoi: ['https://www.et.gr/'] });
  const x = markupXml(t);
  assert.match(x, /<Topic Guid="3f2b8c1e-[^"]+" TopicType="Έλεγχος" TopicStatus="Ανοιχτό">/);
  assert.match(x, /<Priority>Κρίσιμο<\/Priority>/);
  assert.match(x, /<AssignedTo>S<\/AssignedTo>/);
  assert.equal(themaApoElegxo(vasi({ katastasi: 'warn' })).sovarotita, 'Σημαντικό');
  assert.equal(themaApoElegxo(vasi({ elegxos: { id: 'nok', arthro: 'ΝΟΚ άρθρο 11' } })).ypefthynos, 'Α');
});

test('κανένα θέμα: όχι εύρημα, άγνωστη κατάσταση, χωρίς κανόνα ή άρθρο', () => {
  for (const katastasi of ['ok', 'info', 'na', 'άγνωστη', undefined]) assert.equal(themaApoElegxo(vasi({ katastasi })), null, String(katastasi));
  assert.equal(themaApoElegxo(vasi({ elegxos: null })), null);
  assert.equal(themaApoElegxo(vasi({ elegxos: { id: 'nok' } })), null, 'χωρίς άρθρο');
  assert.equal(themaApoElegxo(vasi({ elegxos: { id: '', arthro: 'ΝΟΚ άρθρο 11' } })), null, 'χωρίς κωδικό');
  assert.equal(themaApoElegxo(vasi({ elegxos: { id: 'nok', arthro: 'x', syndesmoi: ['javascript:alert(1)'] } })), null, 'άκυρος σύνδεσμος');
  assert.equal(themaApoElegxo(vasi({ titlos: ' ' })), null, 'χωρίς τίτλο');
});
