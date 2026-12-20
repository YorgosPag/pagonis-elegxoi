// ΣΥΝ-01 φάση 2 (#56): άνοιγμα θέματος BCF στο 3D (όψη + επιλογή των IfcGuid), με ψεύτικο viewer. Η λίστα στη σελίδα: selida_themata.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { anoixeThema, stoixeiaThematos } from '../../public/v3/lista_thematon.js';
import { themaApoEvrima } from '../../public/v3/themata.js';

const G1 = '0123456789abcdefABCDEF', G2 = '1123456789abcdefABCD_$', G3 = '2123456789abcdefABCDEF';
const thema = (stoixeia = [G1, G2]) => themaApoEvrima({
  eidos: 'ΣΥΓΚΡΟΥΣΗ', titlos: 'Δοκός σε αγωγό', kanonas: { kodikos: 'ΣΥΓΚ-01', arthro: 'ΕΛΟΤ ΕΝ 1992' }, ypefthynos: 'S', syggrafeas: 'Έλεγχος ΣΥΝ-01',
  stoixeia, guid: '3f2b8c1e-4a5d-4e6f-8a7b-9c0d1e2f3a4b', dimiourgia: '2026-12-20T10:00:00+02:00',
});

/** Ψεύτικος viewer: καταγράφει τη σειρά των κλήσεων. stoixeia: IfcGuid → [{orofos, id}]. */
function pseytikos({ stoixeia = {}, opsi = { ok: true } } = {}) {
  const kliseis = [];
  return {
    kliseis,
    opsi: { anoixe: async o => { kliseis.push(['opsi', o.onoma]); return opsi; } },
    epilogi: {
      vres: g => { kliseis.push(['vres', g]); return stoixeia[g] || []; },
      polla: (lista, tropos, apo) => kliseis.push(['polla', lista, tropos, apo]),
    },
  };
}

test('stoixeiaThematos: όσα IfcGuid βρίσκονται και όσα λείπουν (ένα IfcGuid μπορεί να είναι πολλά κομμάτια)', () => {
  const v3 = pseytikos({ stoixeia: { [G1]: [{ orofos: '1', id: 4 }, { orofos: '2', id: 0 }] } });
  assert.deepEqual(stoixeiaThematos(v3, thema([G1, G2])), { vrethikan: [{ orofos: '1', id: 4 }, { orofos: '2', id: 0 }], leipoun: [G2] });
});

test('anoixeThema: ΠΡΩΤΑ η όψη, ΜΕΤΑ η αναζήτηση και η επιλογή (στοιχεία ορόφου που φόρτωσε η όψη)', async () => {
  const v3 = pseytikos({ stoixeia: { [G1]: [{ orofos: '3', id: 7 }] } });
  const r = await anoixeThema(v3, thema([G1, G2]), { onoma: 'Θέμα 1' });
  assert.deepEqual(v3.kliseis.map(k => k[0]), ['opsi', 'vres', 'vres', 'polla']);
  assert.deepEqual(v3.kliseis.at(-1), ['polla', [{ orofos: '3', id: 7 }], 'nea', 'themata'], 'νέα επιλογή, όχι πρόσθεση');
  assert.deepEqual(r, { ok: true, minima: null, epilegmena: 1, leipoun: [G2] });
});

test('anoixeThema: χωρίς όψη μόνο επιλογή · χωρίς στοιχεία = άδεια επιλογή (καθαρίζει την προηγούμενη)', async () => {
  let v3 = pseytikos({ stoixeia: { [G3]: [{ orofos: '1', id: 1 }] } });
  assert.equal((await anoixeThema(v3, thema([G3]))).epilegmena, 1);
  assert.ok(!v3.kliseis.some(k => k[0] === 'opsi'));
  v3 = pseytikos();
  const r = await anoixeThema(v3, thema([]));
  assert.deepEqual(v3.kliseis, [['polla', [], 'nea', 'themata']]);
  assert.deepEqual(r.leipoun, []);
});

test('anoixeThema: όψη που δεν ανοίγει = μήνυμα, αλλά τα στοιχεία επιλέγονται · όψη που ακυρώθηκε = τίποτε άλλο', async () => {
  let v3 = pseytikos({ stoixeia: { [G1]: [{ orofos: '1', id: 0 }] }, opsi: { ok: false, minima: 'Η όψη δεν διαβάζεται.' } });
  let r = await anoixeThema(v3, thema([G1]), { onoma: 'Χ' });
  assert.deepEqual(r, { ok: false, minima: 'Η όψη δεν διαβάζεται.', epilegmena: 1, leipoun: [] });
  v3 = pseytikos({ opsi: { ok: true, akyri: true } });
  r = await anoixeThema(v3, thema([G1]), { onoma: 'Χ' });
  assert.deepEqual(r, { ok: true, akyri: true });
  assert.deepEqual(v3.kliseis.map(k => k[0]), ['opsi'], 'δεν αλλάζει την επιλογή της όψης που ισχύει');
});

test('anoixeThema: άκυρο θέμα (χωρίς κανόνα) δεν αγγίζει τον viewer', async () => {
  const v3 = pseytikos();
  const t = { ...thema(), kanonas: null };
  assert.deepEqual(await anoixeThema(v3, t, { onoma: 'Χ' }), { ok: false, minima: 'Το θέμα δεν διαβάζεται.' });
  assert.deepEqual(v3.kliseis, []);
});

test('package.json και index.js: το module εξάγεται', async () => {
  const pk = JSON.parse(readFileSync(new URL('../../public/v3/package.json', import.meta.url), 'utf8'));
  assert.equal(pk.exports['./lista_thematon'], './lista_thematon.js');
  assert.ok(pk.files.includes('lista_thematon.js'));
  const idx = readFileSync(new URL('../../public/v3/index.js', import.meta.url), 'utf8');
  assert.match(idx, /export \{ anoixeThema, listaThematonUI, stoixeiaThematos \} from '\.\/lista_thematon\.js';/);
});
