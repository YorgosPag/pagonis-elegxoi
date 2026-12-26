// ADR-0023: στην ΑΛΗΘΙΝΗ meleti.html, μεζονέτα δύο επιπέδων (συνθετική): το 3D δείχνει και τα δύο ή ένα, και στην κάτοψη
// ο επιλογέας ανοίγει τη μελέτη του άλλου επιπέδου. Μονώροφο ακίνητο: κανένας επιλογέας.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { anoixeMeleti, EKTHESE_V3, EPILOGES } from './selida_meleti_ypodoxi.mjs';

const plaisio = { x0: 0, y0: 0, ana_metro: 100 };
const epipedo = (D, n, orofos) => ({ ...D, arithmos: `Σ-ΚΜ-0${n}`, hier: D.hier.map(([k, v]) => [k, k === 'ΟΡΟΦΟΣ' ? `${n}ος · στάθμη +9,99` : v]), paragogi: { orofos, plaisio } });
const mezoneta = D => ({
  ...epipedo(D, 1, '01'),
  epipeda: [{ orofos: '01', onoma: '1ος', stathmi_m: 0 }, { orofos: '02', onoma: '2ος', stathmi_m: 3, meleti: epipedo(D, 2, '02') }],
});
const orofoi3d = 'return window.__v3.oratoiOrofoi();';
const OMADA3D = '.meleti-v3-epipeda', KATOPSI = '#menu .meleti-epipeda';
const fainetai = sel => `const e = document.querySelector('${sel}'); return !!e && getComputedStyle(e).display !== 'none';`;

test('μεζονέτα: 3D με όλα ή ένα επίπεδο, κάτοψη ανά επίπεδο', EPILOGES, async () => {
  const s = await anoixeMeleti(1200, mezoneta, EKTHESE_V3, { orofoi: [1, 2] });
  try {
    await s.perimene(`document.querySelector('${OMADA3D}')`, 'η επιλογή επιπέδων στο 3D');
    assert.deepEqual(await s.trexe(orofoi3d), ['1', '2'], 'όλο το ακίνητο από την αρχή');
    assert.equal(await s.trexe(fainetai(KATOPSI)), false, 'στο 3D ο επιλογέας της κάτοψης κρύβεται');
    await s.klik(`${OMADA3D} [data-epipedo="2"]`);
    await s.perimene(`document.querySelector('${OMADA3D} [data-epipedo="2"]').getAttribute('aria-pressed') === 'true'`, 'μόνο το πάνω επίπεδο');
    assert.deepEqual(await s.trexe(orofoi3d), ['2']);
    await s.klik('#v2');
    assert.equal(await s.trexe(fainetai(KATOPSI)), true);
    assert.match(await s.trexe(`return document.getElementById('hierx').textContent;`), /1ος/);
    await s.klik(`${KATOPSI} [data-epipedo="02"]`);
    await s.perimene(`new URLSearchParams(location.search).get('epipedo') === '02' && document.getElementById('hierx')?.textContent.includes('2ος')`, 'η μελέτη του πάνω επιπέδου');
    assert.equal(await s.trexe(`return document.querySelector('${KATOPSI} [aria-pressed="true"]').textContent;`), '2ος');
  } finally { await s.kleise(); }
});

test('μονώροφο ακίνητο: κανένας επιλογέας επιπέδου', EPILOGES, async () => {
  const s = await anoixeMeleti(1200, {}, EKTHESE_V3);
  try {
    await s.perimene('window.__v3', 'το 3D άνοιξε');
    assert.equal(await s.trexe(`return document.querySelectorAll('${OMADA3D}, ${KATOPSI}').length;`), 0);
  } finally { await s.kleise(); }
});
