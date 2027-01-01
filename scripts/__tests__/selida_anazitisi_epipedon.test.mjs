// Αναζήτηση επιπέδου στην αληθινή σελίδα ελέγχων (Chromium, φανταστικά δεδομένα): φιλτράρει μόνο τη λίστα, ανοίγει και ξανακλείνει τις ομάδες,
// πληκτρολόγιο, άλλος όροφος, Κάτοψη ↔ 3D, και μένει στην κορυφή όταν κυλά η λίστα.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { PROEPILOGI } from '../../public/proepilogi.js';
import { KEIMENA } from '../../public/v3/anazitisi_epipedon.js';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
const KODIKOI = { Enter: 13, Escape: 27, ArrowUp: 38, ArrowDown: 40 };
const ETOIMO = `window.__v3 && document.querySelector('#v3msg').hidden && document.querySelector('#v3layers [data-l3]') && document.querySelector('.ep-anaz input')`;

/** Κενά επίπεδα στην ομάδα «Κέλυφος», ώστε η αναζήτηση να πιάνει μέρος της· extra: πολλά, για να κυλά η λίστα. */
function vasi(extra = 0) {
  const v = pseytikiVasi(), kl = `montela/${PROEPILOGI}/index`, ix = JSON.parse(v[kl]);
  for (const layer of ['ΚΑΓΚΕΛΑ', 'ΣΤΕΓΗ', ...Array.from({ length: extra }, (_, i) => `ΗΜ_ΙΣΧΥΡΑ_ΔΟΚΙΜΗ${i}`)]) { ix.materials.push({ ...ix.materials[0], layer }); ix.layers[layer] = '#888888'; }
  v[kl] = JSON.stringify(ix);
  return v;
}
const ergaleia = s => ({
  grapse: q => s.trexe(`const i = document.querySelector('.ep-anaz input'); i.focus(); i.value = ${JSON.stringify(q)}; i.dispatchEvent(new Event('input', { bubbles: true }));`),
  pliktro: async key => { for (const type of ['rawKeyDown', ...(key === 'Enter' ? ['char'] : []), 'keyUp']) await s.cdp('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode: KODIKOI[key], ...(type === 'char' ? { text: '\r' } : {}) }); },
  eikona: () => s.trexe(`const fain = q => [...document.querySelectorAll(q)].filter(b => b.getClientRects().length);
    return { epipeda: fain('#lyp [data-l3], #lyp [data-ep-k]').map(b => b.dataset.l3 ?? b.dataset.epK), omades: fain('#v3layers .k-ep-omada').map(o => o.dataset.omada), keimeno: document.querySelector('.ep-anaz [role=status]').textContent,
      estiasi: document.activeElement.dataset.l3 ?? document.activeElement.type };`),
  orata: () => s.trexe(`return JSON.stringify(__v3.epipedaPouXrisimopoiountai().map(ly => [ly, __v3.oratotita.komvos({ ly })]));`),
});

test('3D: φιλτράρει τη λίστα και όχι το μοντέλο· κλειστή ομάδα ανοίγει και ξανακλείνει· τα μαζικά κουμπιά εξηγούν γιατί περιμένουν', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: vasi(), query: '?provoli=3d', allagi }), { grapse, pliktro, eikona, orata } = ergaleia(s);
  try {
    await s.perimene(ETOIMO, 'το 3D και το πεδίο');
    await s.klik('#v3layers [data-omada="B"] .k-ep-velos');   // κλειστή από τον χρήστη
    const arxi = await eikona(), prin = await orata();
    assert.ok(!arxi.epipeda.includes('ΚΟΥΦΩΜΑΤΑ') && arxi.keimeno === '');
    await grapse('παράθυρα');
    assert.deepEqual(await eikona(), { epipeda: ['ΚΟΥΦΩΜΑΤΑ'], omades: ['B'], keimeno: '1 επίπεδο', estiasi: 'search' });
    assert.equal(await orata(), prin, 'το 3D δεν άλλαξε');
    for (const q of ['[data-ep="kanena"]', '[data-omada-ck="B"]']) {
      await s.klik(`#v3layers ${q}`);
      assert.deepEqual([await orata(), (await eikona()).keimeno], [prin, KEIMENA.anenergo], q);
    }
    // ομάδα: όλη, και τα κουμπιά της δουλεύουν
    await grapse('ΚΕΛΥΦΟΣ');
    assert.deepEqual((await eikona()).epipeda, ['ΚΟΥΦΩΜΑΤΑ', 'ΚΑΓΚΕΛΑ', 'ΣΤΕΓΗ']);
    await s.klik('#v3layers [data-omada-ck="B"]');
    assert.equal(await s.trexe(`return __v3.oratotita.komvos({ ly: 'ΚΟΥΦΩΜΑΤΑ' });`), 'false');
    await s.klik('#v3layers [data-omada-ck="B"]');
    // νέος όροφος ξαναχτίζει τη λίστα: το φίλτρο μένει
    await grapse('κουφωμ');
    await s.trexe(`await __v3.orofos('2', 'one');`);
    assert.deepEqual((await eikona()).epipeda, ['ΚΟΥΦΩΜΑΤΑ']);
    await grapse('τίποτα τέτοιο');
    assert.deepEqual([(await eikona()).epipeda, (await eikona()).keimeno], [[], KEIMENA.kanena]);
    // πληκτρολόγιο: κάτω, Enter σβήνει το επίπεδο, Esc καθαρίζει και η ομάδα ξανακλείνει
    await grapse('κουφωμ');
    await pliktro('ArrowDown');
    assert.equal((await eikona()).estiasi, 'ΚΟΥΦΩΜΑΤΑ');
    await pliktro('Enter');
    assert.equal(await s.trexe(`return __v3.oratotita.komvos({ ly: 'ΚΟΥΦΩΜΑΤΑ' });`), 'false');
    await pliktro('Enter');
    await pliktro('ArrowUp');
    assert.equal((await eikona()).estiasi, 'search');
    await pliktro('Escape');
    const telos = await eikona();
    assert.deepEqual([telos.epipeda, telos.omades, telos.keimeno, telos.estiasi], [arxi.epipeda, arxi.omades, '', 'search']);
    assert.equal(await s.trexe(`return document.querySelectorAll('.ep-anaz-x, [data-anaz-titlos], .ep-kryfo').length;`), 0);
    await s.klik('#v3layers [data-ep="kanena"]');
    assert.equal(await s.trexe(`return __v3.oratotita.komvos({ ly: 'ΦΕΡΩΝ' });`), 'false', 'το «Κανένα» δουλεύει ξανά');
  } finally { await s.kleise(); }
});

test('κάτοψη: ίδιο πεδίο πριν ανοίξει το 3D, και το κείμενο ισχύει στη λίστα που φαίνεται', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: vasi(), allagi }), { grapse, eikona } = ergaleia(s);
  try {
    await s.perimene(`document.querySelector('.ep-anaz input') && document.querySelector('#layers [data-ep-k]') && !document.querySelector('#prov').hidden`, 'η κάτοψη');
    assert.ok(!s.zitithikan.some(p => /three\.module|epipeda_ui/.test(p)), 'το 3D δεν φόρτωσε');
    await grapse('δομηση');
    assert.deepEqual([(await eikona()).epipeda, (await eikona()).keimeno], [['dom'], '1 επίπεδο']);
    await grapse('κουφωμ');
    assert.equal((await eikona()).keimeno, KEIMENA.kanena);
    await s.klik('#prov [data-p="3d"]');
    await s.perimene(ETOIMO, 'το 3D');
    await s.perimene(`document.querySelector('.ep-anaz [role=status]').textContent === '1 επίπεδο'`, 'το φίλτρο πέρασε στη λίστα του 3D');
    await s.klik('.ep-anaz-x');
    assert.ok((await eikona()).epipeda.length > 1);
  } finally { await s.kleise(); }
});

for (const [platos, ypsos] of [[1400, 700], [390, 700]]) {
  test(`πλάτος ${platos}: το πεδίο μένει στην οθόνη όσο κυλά η λίστα`, EPILOGES, async () => {
    const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: vasi(40), query: '?provoli=3d', platos, ypsos, allagi });
    try {
      await s.perimene(ETOIMO, 'το 3D και το πεδίο');
      if (platos < 700) await s.klik('#lyt');   // στο κινητό το μενού ανοίγει κλειστό
      const m = await s.trexe(`const l = [...document.querySelectorAll('#v3layers [data-l3]')].at(-1); l.scrollIntoView({ block: 'end', behavior: 'instant' });
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const i = document.querySelector('.ep-anaz input'), b = i.getBoundingClientRect(), p = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
        return { kylise: scrollY + document.querySelector('#lyp').scrollTop, pano: b.top, kato: b.bottom, epano: p === i, dexia: b.right <= innerWidth, platos: b.width };`);
      assert.ok(m.kylise > 100 && m.pano >= 0 && m.kato <= ypsos && m.epano && m.dexia && m.platos > 150, JSON.stringify(m));
    } finally { await s.kleise(); }
  });
}
