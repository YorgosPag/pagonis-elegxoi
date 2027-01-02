// ADR-0023: στην ΑΛΗΘΙΝΗ meleti.html, μεζονέτα δύο επιπέδων (συνθετική): το 3D δείχνει και τα δύο ή ένα, και στην κάτοψη
// ο επιλογέας ανοίγει τη μελέτη του άλλου επιπέδου. Μονώροφο ακίνητο: κανένας επιλογέας.
// ADR-0024: μαζί με κάθε επίπεδο φαίνονται τα έπιπλα και τα Η/Μ του· ο χρόνος που χτίζονται γράφεται στο αποτέλεσμα.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { anoixeMeleti, EKTHESE_V3, EPILOGES } from './selida_meleti_ypodoxi.mjs';

const plaisio = { x0: -14.6, y0: -19.8, ana_metro: 100 };
const R = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
/** Πλήθη όπως μιας τυπικής μελέτης (24 έπιπλα, 68 σημεία, 21 μετώπες), ώστε ο χρόνος να λέει κάτι. */
const stroseis = n => ({
  epipla: Array.from({ length: 24 }, (_, i) => ({ kwd: `Ε${n}${i}`, n: 'ΤΡΑΠΕΖΙ', perigrafh: 'Τραπέζι', xwros: 'Σ', tag: [], p: R(1010 + 60 * (i % 12), 2020 + 100 * (i >> 3), 50, 50), y0: 0, y1: 75 })),
  symvola: Array.from({ length: 68 }, (_, i) => ({ t: 'switch', x: 1010 + 11 * i, z: 2390 })),
  metopes: Array.from({ length: 21 }, (_, i) => ({ t: 'door', l: 'fylla_ntoul', n: 'ΚΟΥΖΙΝΑ', kwd: `Κ${n}${i}`, per: 'Ντουλάπι', plan: true, ax: 'y', fc: 2010, a0: 1010 + 40 * i, a1: 1048 + 40 * i, y0: 10, y1: 80, out: 1, hg: 0 })),
});
const epipedo = (D, n, orofos) => ({ ...D, ...stroseis(n), arithmos: `Σ-ΚΜ-0${n}`, hier: D.hier.map(([k, v]) => [k, k === 'ΟΡΟΦΟΣ' ? `${n}ος · στάθμη +9,99` : v]), paragogi: { orofos, plaisio } });
const mezoneta = D => ({
  ...epipedo(D, 1, '01'),
  epipeda: [{ orofos: '01', onoma: '1ος', stathmi_m: 0 }, { orofos: '02', onoma: '2ος', stathmi_m: 3, meleti: epipedo(D, 2, '02') }],
});
/** EKTHESE_V3 + ο χρόνος (ms) που χτίζονται και γράφονται στην επιλογή οι στρώσεις της μελέτης. */
const METRISI = (p, k) => {
  const n = EKTHESE_V3(p, k);
  if (p !== '/v3/meleti3d_selida.js') return n;
  const [a, b] = ['    const omada = stroseis({', 'apot.stroseis = omada;'];
  if (n.split(a).length !== 2 || n.split(b).length !== 2) throw new Error('άλλαξε το valeStroseis');
  return n.replace(a, `    const t0 = performance.now();\n${a}`).replace(b, `${b} doc.defaultView.__msStroseon = performance.now() - t0;`);
};
const xronos = async (t, s, ti) => {
  await s.perimene('window.__msStroseon != null', 'οι στρώσεις μπήκαν');
  t.diagnostic(`${ti}: στρώσεις σε ${Math.round(await s.trexe('return window.__msStroseon;'))} ms · ${Math.round(await s.trexe('return performance.now();'))} ms από το άνοιγμα της σελίδας`);
};
/** Τα επίπεδα (από το όνομα του επίπλου: Ε1…, Ε2…) που έχουν έπιπλα ορατά και επιλέξιμα. */
const epiplaSe = `const r = __v3.eswteriko.rec('meleti'), k = r.koutia();
  return [...new Set(r.feats.flatMap((f, i) => (k[i] && /^Ε\\d/.test(f.n ?? '') ? [f.n[1] + '@' + Math.round(k[i][1])] : [])))].sort().join();`;
const orofoi3d = 'return window.__v3.oratoiOrofoi();';
const OMADA3D = '.meleti-v3-epipeda', KATOPSI = '#menu .meleti-epipeda';
const fainetai = sel => `const e = document.querySelector('${sel}'); return !!e && getComputedStyle(e).display !== 'none';`;

test('μεζονέτα: 3D με όλα ή ένα επίπεδο, κάτοψη ανά επίπεδο', EPILOGES, async t => {
  const s = await anoixeMeleti(1200, mezoneta, METRISI, { orofoi: [1, 2] });
  try {
    await s.perimene(`document.querySelector('${OMADA3D}')`, 'η επιλογή επιπέδων στο 3D');
    assert.deepEqual(await s.trexe(orofoi3d), ['1', '2'], 'όλο το ακίνητο από την αρχή');
    await xronos(t, s, 'μεζονέτα');
    const stathmes = await s.trexe(epiplaSe);
    assert.match(stathmes, /^1@-?\d+,2@-?\d+$/, 'έπιπλα και στα δύο επίπεδα');
    const [kato, pano] = stathmes.split(',').map(x => Number(x.split('@')[1]));
    assert.equal(pano - kato, 3, 'το καθένα στη στάθμη του');
    assert.equal(await s.trexe(fainetai(KATOPSI)), false, 'στο 3D ο επιλογέας της κάτοψης κρύβεται');
    await s.klik(`${OMADA3D} [data-epipedo="2"]`);
    await s.perimene(`document.querySelector('${OMADA3D} [data-epipedo="2"]').getAttribute('aria-pressed') === 'true'`, 'μόνο το πάνω επίπεδο');
    assert.deepEqual(await s.trexe(orofoi3d), ['2']);
    await s.perimene(`(() => { ${epiplaSe} })() === '2@${pano}'`, 'μόνο τα έπιπλα του πάνω επιπέδου');
    await s.klik('#v2');
    assert.equal(await s.trexe(fainetai(KATOPSI)), true);
    assert.match(await s.trexe(`return document.getElementById('hierx').textContent;`), /1ος/);
    await s.klik(`${KATOPSI} [data-epipedo="02"]`);
    await s.perimene(`new URLSearchParams(location.search).get('epipedo') === '02' && document.getElementById('hierx')?.textContent.includes('2ος')`, 'η μελέτη του πάνω επιπέδου');
    assert.equal(await s.trexe(`return document.querySelector('${KATOPSI} [aria-pressed="true"]').textContent;`), '2ος');
  } finally { await s.kleise(); }
});

test('μονώροφο ακίνητο: κανένας επιλογέας επιπέδου', EPILOGES, async t => {
  const s = await anoixeMeleti(1200, D => epipedo(D, 1, '02'), METRISI);
  try {
    await xronos(t, s, 'μονώροφο');
    assert.equal(await s.trexe(`return document.querySelectorAll('${OMADA3D}, ${KATOPSI}').length;`), 0);
  } finally { await s.kleise(); }
});

test('χαλασμένο epipeda στη μελέτη: η σελίδα και το 3D ανοίγουν, χωρίς επιλογέα στην κάτοψη', EPILOGES, async t => {
  const s = await anoixeMeleti(1200, D => ({ ...epipedo(D, 1, '02'), epipeda: [null, { orofos: '03' }] }), METRISI);
  try {
    await xronos(t, s, 'χαλασμένο epipeda');
    assert.equal(await s.trexe(`return document.querySelectorAll('${OMADA3D}, ${KATOPSI}').length;`), 0);
  } finally { await s.kleise(); }
});
